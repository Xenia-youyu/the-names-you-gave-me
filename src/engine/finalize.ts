import type {
  AchievementMap,
  ChallengeMap,
  CodexProgressMap,
  GameState,
  LegacyEcho,
  LifeArchive,
} from '../types';
import { getProvince } from '../data/regions';
import { ACHIEVEMENTS } from '../data/achievements';
import { CODEX_ENTRIES } from '../data/codex';
import { displayNameOf } from '../sensory/codec';
import { evaluateAchievements, evaluateRunCodex, syncBadgesIntoCodex } from './codex';
import { archiveFromState, computeChallengeIds } from './state';

export interface LifeResult {
  archive: LifeArchive;
  echo: LegacyEcho;
  unlockedChallengeIds: string[];
  codex: CodexProgressMap;
  achievements: AchievementMap;
  newCodexIds: string[];
  newAchievementIds: string[];
  seenRunIds: string[];
}

export interface FinalizeLifeOptions {
  codex?: CodexProgressMap;
  achievements?: AchievementMap;
  archives?: LifeArchive[];
  seenRunIds?: string[];
  now?: string;
}

function boonFor(state: GameState): LegacyEcho['boonType'] {
  if (
    state.death?.endingType === 'indoor-natural' ||
    state.death?.endingType === 'reunited-home' ||
    state.death?.endingType === 'sanctuary-natural'
  ) {
    return 'feeding-spot';
  }
  if (state.death?.endingType === 'stray-accident' || state.death?.endingType === 're-abandoned') {
    return 'danger-warning';
  }
  return 'warm-shelter';
}

/** 终局收口：生命档案 + 前世爪印 + 图鉴与成就增量（纯函数，持久化由 UI 层调用 storage） */
export function finalizeLife(
  state: GameState,
  challengeState: ChallengeMap,
  archiveCount: number,
  siblingsSeen: number,
  options: FinalizeLifeOptions = {},
): LifeResult {
  const now = options.now ?? new Date().toISOString();
  const prevCodex = options.codex ?? {};
  const prevAchievements = options.achievements ?? {};
  const prevSeenRunIds = Array.isArray(options.seenRunIds) ? options.seenRunIds : [];
  const wasRunSeen = Boolean(state.id && prevSeenRunIds.includes(state.id));

  const province = getProvince(state.provinceCode);
  const unlockedChallengeIds = computeChallengeIds(state, archiveCount, siblingsSeen, challengeState);
  const baseArchive = archiveFromState(state, unlockedChallengeIds);

  const codexStep1 = evaluateRunCodex(state, prevCodex, {
    now,
    countRun: true,
    seenRunIds: prevSeenRunIds,
    death: state.death,
  });

  const otherArchives = (options.archives ?? []).filter((a) => a.id !== baseArchive.id);
  const achResult = evaluateAchievements({
    state,
    archives: [baseArchive, ...otherArchives],
    codex: codexStep1.codex,
    prevAchievements,
    runId: state.id,
    now,
  });

  const badgeSynced = syncBadgesIntoCodex(codexStep1.codex, achResult.achievements, {
    runId: state.id,
    countRun: true,
    wasRunSeen,
    now,
  });

  const finalCodex = badgeSynced.codex;
  const finalAchievements = achResult.achievements;

  const newCodexIds = CODEX_ENTRIES.map((entry) => entry.id).filter((id) => {
    const entry = finalCodex[id];
    if (!entry?.unlocked) return false;
    return Boolean((state.id && entry.firstRunId === state.id) || !prevCodex[id]?.unlocked);
  });

  const newAchievementIds = ACHIEVEMENTS.map((ach) => ach.id).filter((id) => {
    const ach = finalAchievements[id];
    if (!ach?.unlocked) return false;
    return Boolean((state.id && ach.firstRunId === state.id) || !prevAchievements[id]?.unlocked);
  });

  const archive: LifeArchive = {
    ...baseArchive,
    newCodexIds,
    newAchievementIds,
  };

  const echo: LegacyEcho = {
    id: `echo-${state.id}`,
    provinceCode: state.provinceCode,
    city: state.city,
    climateZone: province.climateZone,
    species: state.species,
    displayName: displayNameOf(state, getBreedShortName(state)),
    survivedMonths: state.ageMonths,
    endingType: state.death?.endingType ?? 'stray-natural',
    boonType: boonFor(state),
    epitaph: state.death?.epitaph ?? '它来过。',
  };

  return {
    archive,
    echo,
    unlockedChallengeIds,
    codex: finalCodex,
    achievements: finalAchievements,
    newCodexIds,
    newAchievementIds,
    seenRunIds: codexStep1.seenRunIds,
  };
}

function getBreedShortName(state: GameState): string {
  const map: Record<string, string> = {
    cat: '一只猫',
    dog: '一只狗',
  };
  return map[state.species] ?? '无名';
}
