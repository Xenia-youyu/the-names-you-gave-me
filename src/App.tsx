import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  AchievementMap,
  ActionId,
  ChallengeMap,
  CodexCategory,
  CodexProgressMap,
  GameState,
  LifeArchive,
  TerritoryId,
} from './types';
import {
  acknowledgeMilestone,
  ageLabel,
  chooseAction,
  chooseFinalDayItem,
  chooseMicroChoice,
  chooseMigration,
  computeCodexProgress,
  dismissOutcome,
  confirmTrueName,
  createBirthState,
  finalizeLife,
  hashSeed,
  mulberry32,
  resolveAdoptionStep,
  resolveEventChoice,
  resolveIndoorChapter,
  seasonOf,
  type BirthOptions,
} from './engine';
import { ACHIEVEMENTS } from './data/achievements';
import { getProvince } from './data/regions';
import {
  countSiblingsSeen,
  finalizeRunPersistence,
  findEchoFor,
  loadAchievements,
  loadArchives,
  loadChallenges,
  loadCodex,
  loadCodexStore,
  loadEchoes,
  loadGame,
  loadMuted,
  saveGame,
  saveMuted,
  syncRunProgress,
} from './storage/persistence';
import { audio } from './audio/engine';
import { AdoptionTheater } from './components/AdoptionTheater';
import { ArchiveView } from './components/ArchiveView';
import { BirthCard } from './components/BirthCard';
import { ChallengeRoom } from './components/ChallengeRoom';
import { CodexView } from './components/CodexView';
import { CustomSetup } from './components/CustomSetup';
import { IndoorView } from './components/IndoorView';
import { Landing } from './components/Landing';
import { MilestoneOverlay } from './components/MilestoneOverlay';
import { OpeningIntro } from './components/OpeningIntro';
import { Slideshow } from './components/Slideshow';
import { StrayView } from './components/StrayView';
import { pickIntroConfig, type IntroConfig } from './renderer/intro';

type View = 'landing' | 'setup' | 'game' | 'archive' | 'challenges' | 'codex';
type CodexReturnView = 'landing' | 'archive' | 'challenges';
type ChallengesReturnView = 'landing' | 'archive' | 'game';

function flagsChanged(a: GameState['flags'], b: GameState['flags']): boolean {
  return (
    a.neutered !== b.neutered ||
    a.adoptedOnce !== b.adoptedOnce ||
    a.reAbandoned !== b.reAbandoned ||
    a.hasFadedCollar !== b.hasFadedCollar ||
    a.springFestivalSurvived !== b.springFestivalSurvived ||
    a.survivedSevereWinter !== b.survivedSevereWinter ||
    a.truckMigrated !== b.truckMigrated ||
    a.movedSouth !== b.movedSouth ||
    a.languageLocked !== b.languageLocked ||
    a.finishedIndoor !== b.finishedIndoor ||
    a.internetFamous !== b.internetFamous
  );
}

function shouldSyncProgress(prev: GameState, next: GameState): boolean {
  if (next.phase === 'slideshow') return false;
  if (prev.phase !== next.phase) return true;
  if (prev.territory !== next.territory) return true;
  if (prev.lifeRole !== next.lifeRole) return true;
  if (prev.shelterLevel !== next.shelterLevel) return true;
  if (prev.names.length !== next.names.length || prev.truename !== next.truename) return true;
  if (prev.companionSiblingId !== next.companionSiblingId) return true;
  if (prev.usedOnceEvents.length !== next.usedOnceEvents.length) return true;
  if ((prev.stats.trust < 70 && next.stats.trust >= 70) || (prev.maxFamiliarity ?? 0) < 85 && (next.maxFamiliarity ?? 0) >= 85) {
    return true;
  }
  if (
    Object.values(prev.territoryPerks).flat().length !==
    Object.values(next.territoryPerks).flat().length
  ) {
    return true;
  }
  if (flagsChanged(prev.flags, next.flags)) return true;
  if (
    prev.litter.some(
      (s, i) =>
        s.relation !== next.litter[i]?.relation ||
        s.alteredByPlayer !== next.litter[i]?.alteredByPlayer,
    )
  ) {
    return true;
  }
  if (
    prev.ageMonths !== next.ageMonths &&
    [6, 12, 18, 24, 36, 60, 120].some((m) => prev.ageMonths < m && next.ageMonths >= m)
  ) {
    return true;
  }
  return false;
}

function rngFor(state: GameState, salt: number): () => number {
  const mixed = (state.seed ^ (state.ageMonths * 2654435761) ^ (state.log.length * 40503) ^ salt) >>> 0;
  return mulberry32(mixed);
}

export default function App() {
  const [view, setView] = useState<View>('landing');
  const [state, setState] = useState<GameState | null>(null);
  const [archives, setArchives] = useState<LifeArchive[]>(() => loadArchives());
  const [challenges, setChallenges] = useState<ChallengeMap>(() => loadChallenges());
  const [codex, setCodex] = useState<CodexProgressMap>(() => loadCodex());
  const [achievements, setAchievements] = useState<AchievementMap>(() => loadAchievements());
  const [selectedArchive, setSelectedArchive] = useState<LifeArchive | null>(null);
  const [codexReturnView, setCodexReturnView] = useState<CodexReturnView>('landing');
  const [codexInitialCategory, setCodexInitialCategory] = useState<CodexCategory | 'all'>('all');
  const [challengesReturnView, setChallengesReturnView] = useState<ChallengesReturnView>('landing');
  const [muted, setMuted] = useState<boolean>(() => loadMuted());
  const [introConfig, setIntroConfig] = useState<IntroConfig>(() =>
    pickIntroConfig(loadArchives()),
  );
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [introArrivalPulse, setIntroArrivalPulse] = useState(0);
  const finalizedRef = useRef<string | null>(null);

  const codexSummary = useMemo(() => {
    const progress = computeCodexProgress(codex);
    return { unlocked: progress.unlocked, total: progress.total };
  }, [codex]);

  const achievementSummary = useMemo(
    () => ({
      unlocked: ACHIEVEMENTS.filter((item) => achievements[item.id]?.unlocked).length,
      total: ACHIEVEMENTS.length,
    }),
    [achievements],
  );

  const openCodex = (from: CodexReturnView, category: CodexCategory | 'all' = 'all') => {
    setCodexReturnView(from);
    setCodexInitialCategory(category);
    setView('codex');
  };

  const openChallenges = (from: ChallengesReturnView) => {
    setChallengesReturnView(from);
    setView('challenges');
  };

  const syncProgress = (next: GameState) => {
    if (next.phase === 'slideshow') return;
    const synced = syncRunProgress(next);
    setCodex(synced.codex);
    setAchievements(synced.achievements);
    setChallenges(synced.challenges);
  };

  const applyTransition = (prev: GameState, next: GameState) => {
    setState(next);
    if (shouldSyncProgress(prev, next)) {
      syncProgress(next);
    }
  };

  const prime = () => {
    audio.init();
    audio.setMuted(muted);
  };

  const startWith = (options: BirthOptions) => {
    prime();
    audio.resetVolume();
    const seed = hashSeed(`${Date.now()}-${Math.round(Math.random() * 1e9)}`);
    let next = createBirthState(seed, options);
    const province = getProvince(next.provinceCode);
    const echo = findEchoFor(next.provinceCode, next.city, province.climateZone);
    if (echo) {
      next = {
        ...next,
        legacyEcho: {
          name: echo.displayName,
          boonType: echo.boonType,
          city: echo.city,
          provinceCode: echo.provinceCode,
        },
        legacyBoonsLeft: 1,
      };
    }
    finalizedRef.current = null;
    setSelectedArchive(null);
    setState(next);
    setView('game');
  };

  const startFate = () => startWith({});

  const resumeSaved = () => {
    const saved = loadGame();
    if (!saved || saved.phase === 'slideshow') return;
    prime();
    audio.resetVolume();
    finalizedRef.current = null;
    setSelectedArchive(null);
    setState(saved);
    setView('game');
  };

  const toggleAudio = () => {
    const next = !muted;
    setMuted(next);
    saveMuted(next);
    audio.init();
    audio.setMuted(next);
  };

  // 视图或生命阶段切换时回到页顶，避免残留上一段滚动位置
  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
  }, [view, state?.phase]);

  // 存档
  useEffect(() => {
    if (state && state.phase !== 'slideshow') saveGame(state);
  }, [state]);

  // 音效环境
  useEffect(() => {
    if (!state || view !== 'game') return;
    if (state.phase === 'adoption') {
      audio.stopAmbient(0.2);
      audio.heartbeat(true, 96 + (state.adoption?.step ?? 1) * 12);
      return () => audio.heartbeat(false);
    }
    audio.heartbeat(false);
    if (state.phase === 'indoor' || state.phase === 'final-day') {
      audio.startAmbient('indoor');
      return;
    }
    if (state.phase === 'slideshow') return;
    const province = getProvince(state.provinceCode);
    const season = seasonOf(state.month);
    const cold = province.climateZone === 'severe-cold' || province.climateZone === 'cold-temperate';
    if (cold && season === 'winter') {
      audio.startAmbient('snow');
    } else if (province.climateZone === 'humid-subtropical' && (season === 'spring' || season === 'summer')) {
      audio.startAmbient('rain');
    } else {
      audio.startAmbient('wind');
    }
  }, [state, view]);

  // 终局收口：档案 / 前世爪印 / 徽章 / 图鉴与成就
  useEffect(() => {
    if (!state || state.phase !== 'slideshow' || !state.death) return;
    if (finalizedRef.current === state.id) return;
    finalizedRef.current = state.id;

    const previous = loadArchives();
    const codexStore = loadCodexStore();
    const prevAchievements = loadAchievements();
    const result = finalizeLife(state, loadChallenges(), previous.length, countSiblingsSeen(), {
      codex: codexStore.entries,
      achievements: prevAchievements,
      archives: previous,
      seenRunIds: codexStore.seenRunIds,
    });
    const persisted = finalizeRunPersistence(state, result);
    setArchives(persisted.archives);
    setChallenges(persisted.challenges);
    setCodex(persisted.codex);
    setAchievements(persisted.achievements);
    setSelectedArchive(result.archive);
    audio.fadeToSilence(4);
  }, [state]);

  const handleAction = (actionId: ActionId) => {
    if (!state) return;
    prime();
    const result = chooseAction(state, actionId, rngFor(state, 1));
    applyTransition(state, result.state);
    if (result.died) audio.fadeToSilence(4);
  };

  const handleEventChoice = (choiceId: string) => {
    if (!state) return;
    const result = resolveEventChoice(state, choiceId, rngFor(state, 2));
    applyTransition(state, result.state);
    if (result.died) audio.fadeToSilence(4);
  };

  const handleMigration = (target: TerritoryId | 'stay') => {
    if (!state) return;
    const result = chooseMigration(state, target);
    applyTransition(state, result.state);
    if (result.died) audio.fadeToSilence(4);
  };

  const handleMicroChoice = (choiceId: string) => {
    if (!state) return;
    const result = chooseMicroChoice(state, choiceId, rngFor(state, 7));
    applyTransition(state, result.state);
    if (result.died) audio.fadeToSilence(4);
  };

  const handleDismiss = () => {
    if (!state) return;
    applyTransition(state, dismissOutcome(state, rngFor(state, 3)));
  };

  const handleMilestoneAck = () => {
    if (!state) return;
    applyTransition(state, acknowledgeMilestone(state, rngFor(state, 4)));
  };

  const handleAdoptionStep = (choiceId: string) => {
    if (!state) return;
    prime();
    applyTransition(state, resolveAdoptionStep(state, choiceId, rngFor(state, 5)));
  };

  const handleName = (name: string) => {
    if (!state) return;
    applyTransition(state, confirmTrueName(state, name));
    audio.purr(2.2);
  };

  const handleChapterChoice = (choiceId: string) => {
    if (!state) return;
    prime();
    applyTransition(state, resolveIndoorChapter(state, choiceId, rngFor(state, 6)));
  };

  const handleFinalItem = (itemId: string) => {
    if (!state) return;
    applyTransition(state, chooseFinalDayItem(state, itemId));
  };

  const handlePet = () => {
    prime();
    if (!state) return;
    if (state.species === 'cat') {
      audio.purr();
    } else {
      audio.breathing();
    }
  };

  if (view === 'setup') {
    return <CustomSetup onBack={() => setView('landing')} onStart={startWith} />;
  }

  if (view === 'codex') {
    return (
      <CodexView
        codex={codex}
        achievements={achievements}
        archives={archives}
        echoes={loadEchoes()}
        initialCategory={codexInitialCategory}
        onBack={() => setView(codexReturnView)}
      />
    );
  }

  if (view === 'challenges') {
    return (
      <ChallengeRoom
        challenges={challenges}
        onBack={() =>
          setView(
            challengesReturnView === 'game' && (!state || state.phase === 'slideshow')
              ? 'landing'
              : challengesReturnView,
          )
        }
        onOpenCodex={() => openCodex('challenges', 'all')}
      />
    );
  }

  if (view === 'archive') {
    return (
      <ArchiveView
        archives={archives}
        archive={selectedArchive}
        challenges={challenges}
        codex={codex}
        achievements={achievements}
        onOpenArchive={setSelectedArchive}
        onBack={() => {
          setSelectedArchive(null);
          setView('landing');
        }}
        onNewLife={startFate}
        onChallenges={() => openChallenges('archive')}
        onOpenCodex={(category) => openCodex('archive', category ?? 'all')}
      />
    );
  }

  if (view === 'game' && state) {
    switch (state.phase) {
      case 'birth-card':
        return (
          <BirthCard
            state={state}
            onBegin={() => {
              const next: GameState = { ...state, phase: 'stray' };
              setState(next);
              syncProgress(next);
            }}
          />
        );
      case 'adoption':
        return (
          <AdoptionTheater
            state={state}
            muted={muted}
            onToggleAudio={toggleAudio}
            onStep={handleAdoptionStep}
            onName={handleName}
          />
        );
      case 'indoor':
      case 'final-day':
        return (
          <IndoorView
            state={state}
            muted={muted}
            onToggleAudio={toggleAudio}
            onChapterChoice={handleChapterChoice}
            onFinalItem={handleFinalItem}
            onPet={handlePet}
          />
        );
      case 'slideshow':
        return <Slideshow state={state} onFinish={() => setView('archive')} />;
      default:
        return (
          <>
            <StrayView
              state={state}
              muted={muted}
              onToggleAudio={toggleAudio}
              onAction={handleAction}
              onMigrate={handleMigration}
              onMicroChoice={handleMicroChoice}
              onEventChoice={handleEventChoice}
              onDismiss={handleDismiss}
              onPet={handlePet}
            />
            {state.phase === 'milestone' && state.milestoneText && (
              <MilestoneOverlay text={state.milestoneText} onContinue={handleMilestoneAck} />
            )}
          </>
        );
    }
  }

  const savedGame = loadGame();
  const saveInfo =
    savedGame && savedGame.phase !== 'slideshow'
      ? { city: savedGame.city, ageLabel: ageLabel(savedGame.ageMonths) }
      : null;

  return (
    <>
      {showIntro && (
        <OpeningIntro
          config={introConfig}
          onFinish={() => {
            setShowIntro(false);
            setIntroArrivalPulse((n) => n + 1);
          }}
          onSwitchVariant={() => {
            const nextVariant = introConfig.variant === 'rural-dogs' ? 'cat-box' : 'rural-dogs';
            setIntroConfig(pickIntroConfig(archives, Math.random(), nextVariant));
          }}
        />
      )}
      <Landing
        muted={muted}
        onToggleAudio={toggleAudio}
        onFate={startFate}
        onCustom={() => {
          prime();
          setView('setup');
        }}
        onArchive={() => {
          setSelectedArchive(null);
          setView('archive');
        }}
        onChallenges={() => openChallenges('landing')}
        onCodex={() => openCodex('landing', 'all')}
        parallaxTheme={introConfig.variant}
        arrivalPulse={introArrivalPulse}
        introActive={showIntro}
        onToggleParallaxTheme={() => {
          const nextVariant = introConfig.variant === 'rural-dogs' ? 'cat-box' : 'rural-dogs';
          setIntroConfig(pickIntroConfig(archives, Math.random(), nextVariant));
        }}
        onReplayIntro={() => {
          const nextVariant = introConfig.variant === 'rural-dogs' ? 'cat-box' : 'rural-dogs';
          setIntroConfig(pickIntroConfig(archives, Math.random(), nextVariant));
          setShowIntro(true);
        }}
        archiveCount={archives.length}
        unlockedChallenges={Object.values(challenges).filter((item) => item.unlocked).length}
        codexSummary={codexSummary}
        achievementSummary={achievementSummary}
        saveInfo={saveInfo}
        onResume={resumeSaved}
        onImported={() => {
          setArchives(loadArchives());
          setChallenges(loadChallenges());
          setCodex(loadCodex());
          setAchievements(loadAchievements());
        }}
      />
    </>
  );
}
