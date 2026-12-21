import type {
  AchievementMap,
  CareerStats,
  CategoryProgress,
  ChallengeMap,
  CodexCategory,
  CodexEntryState,
  CodexProgressMap,
  CodexSummary,
  EndingType,
  GameState,
  LegacyEcho,
  LifeArchive,
  SiblingState,
  TerritoryId,
  TerritoryPerkId,
} from '../types';
import { BREED_MAP } from '../data/breeds';
import { PROVINCE_MAP } from '../data/regions';
import { TERRITORY_MAP } from '../data/territories';
import { TERRITORY_PERKS } from '../data/perks';
import { socialHabitOf } from '../data/social';
import { CHALLENGES } from '../data/challenges';
import { ACHIEVEMENTS, ACHIEVEMENT_MAP } from '../data/achievements';
import { CODEX_CATEGORIES, CODEX_ENTRIES, CODEX_ENTRY_MAP } from '../data/codex';

const CORE_FOUR_ENDINGS: EndingType[] = [
  'indoor-natural',
  'stray-natural',
  'stray-accident',
  're-abandoned',
];

const ALL_SIX_ENDINGS: EndingType[] = [
  'indoor-natural',
  'stray-natural',
  'stray-accident',
  're-abandoned',
  'reunited-home',
  'sanctuary-natural',
];

/**
 * 同窝羁绊判定（重逢、结伴、改命，或结伴后散场/搬家结束结伴）：
 * 排除 revealSiblings 仅因早逝写入 faded 而置为 parted 的个体。
 */
export function hasSiblingBondOrAlter(
  siblings: SiblingState[],
  companionSiblingId?: string | null,
): boolean {
  if (companionSiblingId) return true;
  if (!Array.isArray(siblings)) return false;
  return siblings.some(
    (s) =>
      Boolean(s.alteredByPlayer) ||
      s.relation === 'companion' ||
      s.relation === 'reunited' ||
      s.relation === 'altered' ||
      (s.relation === 'parted' &&
        Array.isArray(s.milestones) &&
        s.milestones.some(
          (m) => m.ageMonths >= 6 && (m.kind === 'encounter' || m.kind === 'altered'),
        )),
  );
}

/** 收集单局中踏足过的所有合法微领地（去重） */
export function getVisitedTerritories(state: GameState): TerritoryId[] {
  const raw = [
    ...(Array.isArray(state.visitedTerritories) ? state.visitedTerritories : []),
    state.territory,
    ...Object.keys(state.territoryPerks ?? {}),
  ];
  const seen = new Set<TerritoryId>();
  for (const item of raw) {
    if (item && item in TERRITORY_MAP) {
      seen.add(item as TerritoryId);
    }
  }
  return Array.from(seen);
}

/** 收集单局中获得过的所有合法领地持续状态（去重） */
export function getUnlockedPerkIds(state: GameState): TerritoryPerkId[] {
  const fromPerks = Object.values(state.territoryPerks ?? {}).flat();
  const raw = [
    ...(Array.isArray(state.unlockedPerkIds) ? state.unlockedPerkIds : []),
    ...fromPerks,
  ];
  const seen = new Set<TerritoryPerkId>();
  for (const item of raw) {
    if (item && item in TERRITORY_PERKS) {
      seen.add(item as TerritoryPerkId);
    }
  }
  return Array.from(seen);
}

function earlierIso(a: string | null | undefined, b: string | null | undefined): string | null {
  if (!a) return b ?? null;
  if (!b) return a;
  return a <= b ? a : b;
}

/**
 * 评估单局运行状态应解锁的图鉴条目（品种、领地、结局与轨迹、里程碑）。
 * - countRun=false（局内实时同步）：仅标记 unlocked / unlockedAt / firstRunId / maxFamiliarity，不增加 count，不写入 seenRunIds。
 * - countRun=true（终局结算）：每个唯一 state.id 最多增加一次 count 并写入 seenRunIds，同时更新 bestMonths / maxFamiliarity。
 */
export function evaluateRunCodex(
  state: GameState,
  prevCodex: CodexProgressMap,
  options: {
    now?: string;
    countRun?: boolean;
    seenRunIds?: string[];
    death?: GameState['death'];
  } = {},
): {
  codex: CodexProgressMap;
  seenRunIds: string[];
  newlyUnlockedIds: string[];
} {
  const now = options.now ?? new Date().toISOString();
  const countRun = Boolean(options.countRun);
  const seenRunIds = Array.isArray(options.seenRunIds) ? [...options.seenRunIds] : [];
  const death = options.death ?? state.death;
  const shouldIncrementCount = countRun && Boolean(state.id) && !seenRunIds.includes(state.id);

  const nextCodex: CodexProgressMap = {};
  for (const [id, entry] of Object.entries(prevCodex ?? {})) {
    if (CODEX_ENTRY_MAP[id] && entry) {
      nextCodex[id] = { ...entry };
    }
  }

  const visited = getVisitedTerritories(state);
  const triggered = new Set<string>();

  if (state.breedId && CODEX_ENTRY_MAP[`breed:${state.breedId}`]) {
    triggered.add(`breed:${state.breedId}`);
  }

  for (const tid of visited) {
    if (CODEX_ENTRY_MAP[`territory:${tid}`]) {
      triggered.add(`territory:${tid}`);
    }
  }
  for (const perkId of getUnlockedPerkIds(state)) {
    if (CODEX_ENTRY_MAP[`perk:${perkId}`]) {
      triggered.add(`perk:${perkId}`);
    }
  }

  if (death && CODEX_ENTRY_MAP[`ending:${death.endingType}`]) {
    triggered.add(`ending:${death.endingType}`);
  }

  if (state.lifeRole === 'campus-cat') triggered.add('ending:traj-campus-cat');
  if (state.lifeRole === 'factory-dog') triggered.add('ending:traj-factory-dog');
  if (state.lifeRole === 'street-boss') triggered.add('ending:traj-street-boss');
  if (state.flags?.truckMigrated) triggered.add('ending:traj-truck-migrated');
  if (state.flags?.internetFamous) triggered.add('ending:traj-internet-famous');
  if (state.flags?.reAbandoned || state.flags?.hasFadedCollar) {
    triggered.add('ending:traj-re-abandoned-return');
  }
  if (state.flags?.neutered) triggered.add('ending:traj-tnr-ear');
  if (hasSiblingBondOrAlter(state.litter ?? [], state.companionSiblingId)) {
    triggered.add('ending:traj-sibling-bond');
  }
  if (state.flags?.wildHardened) {
    triggered.add('ending:traj-wild-hardened');
  }
  if (state.lifeRole === 'temple-resident') {
    triggered.add('ending:traj-temple-resident');
  }
  if (state.flags?.demolitionSurvived) {
    triggered.add('ending:traj-demolition-survivor');
  }
  if (state.flags?.hospitalCompanion || getUnlockedPerkIds(state).includes('hospital-bench-elder')) {
    triggered.add('ending:traj-hospital-companion');
  }
  if (
    state.flags?.parkColonyBonded ||
    (state.territory === 'city-park' &&
      socialHabitOf(state.socialScore ?? 0) === 'colony' &&
      getUnlockedPerkIds(state).includes('park-feeder-group'))
  ) {
    triggered.add('ending:traj-park-colony');
  }
  if (state.flags?.impoundEscaped) {
    triggered.add('ending:traj-impound-escape');
  }

  const usedOnce = Array.isArray(state.usedOnceEvents) ? state.usedOnceEvents : [];
  if (state.ageMonths >= 6 || usedOnce.includes('ms-6')) triggered.add('milestone:age-6');
  if (state.ageMonths >= 12 || usedOnce.includes('ms-12')) triggered.add('milestone:age-12');
  if (state.ageMonths >= 18 || usedOnce.includes('ms-18')) triggered.add('milestone:age-18');
  if (state.ageMonths >= 24 || usedOnce.includes('ms-24')) triggered.add('milestone:age-24');
  if (state.ageMonths >= 36 || usedOnce.includes('ms-36')) triggered.add('milestone:age-36');
  if (state.ageMonths >= 60 || usedOnce.includes('ms-60')) triggered.add('milestone:age-60');
  if (state.ageMonths >= 120) triggered.add('milestone:elder-120');
  if ((state.names ?? []).length >= 1) triggered.add('milestone:first-name');
  if (state.flags?.languageLocked || state.lifeRole === 'indoor' || (state.stats?.trust ?? 0) >= 70) {
    triggered.add('milestone:language-lv3');
  }
  if (Math.max(state.maxFamiliarity ?? 0, state.territoryFamiliarity ?? 0) >= 85) {
    triggered.add('milestone:territory-master');
  }
  if (state.shelterLevel === 2) triggered.add('milestone:steady-shelter');
  if (state.flags?.adoptedOnce || state.truename !== null) triggered.add('milestone:adoption-gate');
  if (state.flags?.finishedIndoor) triggered.add('milestone:final-day');
  if (state.legacyEcho !== null || usedOnce.some((id) => id.startsWith('ev-legacy-'))) {
    triggered.add('milestone:legacy-echo');
  }
  if (state.flags?.wildHardened) {
    triggered.add('milestone:wild-hardened');
  }
  if (state.flags?.summerSurvived) {
    triggered.add('milestone:first-summer');
  }
  if (visited.length >= 4) {
    triggered.add('milestone:six-territories');
  }
  if (state.flags?.garageEngineDodged) {
    triggered.add('milestone:garage-engine-dodge');
  }
  if (state.ageMonths >= 180) {
    triggered.add('milestone:elder-180');
  }
  if (death?.endingType === 'reunited-home' || death?.endingType === 'sanctuary-natural') {
    triggered.add('milestone:second-chance');
  }

  const newlyUnlockedIds: string[] = [];

  for (const id of triggered) {
    const existing = nextCodex[id];
    const wasUnlocked = Boolean(existing?.unlocked);
    if (!wasUnlocked) {
      newlyUnlockedIds.push(id);
    }
    const updated: CodexEntryState = {
      unlocked: true,
      unlockedAt: existing?.unlockedAt ?? now,
      count: (existing?.count ?? 0) + (shouldIncrementCount ? 1 : 0),
      firstRunId: wasUnlocked ? (existing?.firstRunId ?? null) : (state.id || null),
    };

    if (id.startsWith('breed:') || id.startsWith('ending:')) {
      if (countRun) {
        updated.bestMonths = Math.max(existing?.bestMonths ?? 0, state.ageMonths);
      } else if (existing?.bestMonths !== undefined) {
        updated.bestMonths = existing.bestMonths;
      }
    }

    if (id.startsWith('territory:')) {
      const tid = id.slice('territory:'.length);
      const currentFam =
        tid === state.territory
          ? Math.max(
              state.territoryFamiliarity ?? 0,
              visited.length <= 1 ? (state.maxFamiliarity ?? 0) : 0,
            )
          : visited.length <= 1
            ? (state.maxFamiliarity ?? 0)
            : 0;
      const mergedFam = Math.max(existing?.maxFamiliarity ?? 0, currentFam);
      if (mergedFam > 0 || existing?.maxFamiliarity !== undefined) {
        updated.maxFamiliarity = mergedFam;
      }
    }

    if (existing?.bestMonths !== undefined && updated.bestMonths === undefined) {
      updated.bestMonths = existing.bestMonths;
    }
    if (existing?.maxFamiliarity !== undefined && updated.maxFamiliarity === undefined) {
      updated.maxFamiliarity = existing.maxFamiliarity;
    }

    nextCodex[id] = updated;
  }

  if (shouldIncrementCount) {
    seenRunIds.push(state.id);
  }

  return { codex: nextCodex, seenRunIds, newlyUnlockedIds };
}

/** 将已解锁的 24 项成就同步进图鉴 `badge:<id>` 分类 */
export function syncBadgesIntoCodex(
  codex: CodexProgressMap,
  achievements: AchievementMap,
  options: {
    runId?: string | null;
    countRun?: boolean;
    wasRunSeen?: boolean;
    now?: string;
  } = {},
): { codex: CodexProgressMap; newlyUnlockedIds: string[] } {
  const now = options.now ?? new Date().toISOString();
  const nextCodex: CodexProgressMap = {};
  for (const [id, entry] of Object.entries(codex ?? {})) {
    if (CODEX_ENTRY_MAP[id] && entry) {
      nextCodex[id] = { ...entry };
    }
  }
  const newlyUnlockedIds: string[] = [];

  for (const [achId, ach] of Object.entries(achievements ?? {})) {
    if (!ach?.unlocked || !ACHIEVEMENT_MAP[achId]) continue;
    const badgeId = `badge:${achId}`;
    if (!CODEX_ENTRY_MAP[badgeId]) continue;
    const existing = nextCodex[badgeId];
    const wasUnlocked = Boolean(existing?.unlocked);
    if (!wasUnlocked) {
      newlyUnlockedIds.push(badgeId);
    }
    const shouldCount = Boolean(options.countRun && !options.wasRunSeen);
    const nextCount =
      existing?.count && existing.count > 0
        ? existing.count
        : shouldCount
          ? 1
          : (existing?.count ?? 0);
    nextCodex[badgeId] = {
      unlocked: true,
      unlockedAt: earlierIso(existing?.unlockedAt, ach.unlockedAt) ?? now,
      count: nextCount,
      firstRunId: wasUnlocked
        ? (existing?.firstRunId ?? ach.firstRunId ?? null)
        : (ach.firstRunId ?? options.runId ?? null),
    };
  }

  return { codex: nextCodex, newlyUnlockedIds };
}

function countUnlockedByPrefix(codex: CodexProgressMap, prefix: string): number {
  let count = 0;
  for (const entry of CODEX_ENTRIES) {
    if (entry.id.startsWith(prefix) && codex[entry.id]?.unlocked) {
      count += 1;
    }
  }
  return count;
}

/** 评估全部 24 项成就（12 项经典命运见证录 + 12 项生涯与足迹） */
export function evaluateAchievements(input: {
  state?: GameState | null;
  archives: LifeArchive[];
  codex: CodexProgressMap;
  prevAchievements: AchievementMap;
  runId?: string | null;
  now?: string;
}): { achievements: AchievementMap; newlyUnlockedIds: string[] } {
  const { state, archives, codex, prevAchievements, runId } = input;
  const now = input.now ?? new Date().toISOString();

  const next: AchievementMap = {};
  for (const [id, ach] of Object.entries(prevAchievements ?? {})) {
    if (ACHIEVEMENT_MAP[id] && ach) {
      next[id] = { ...ach };
    }
  }

  const stateInArchives = Boolean(state && archives.some((a) => a.id === state.id));
  const otherArchives = state ? archives.filter((a) => a.id !== state.id) : archives;
  const stateCompleted = Boolean(
    state &&
      (state.death !== null ||
        state.phase === 'archive' ||
        state.phase === 'slideshow' ||
        stateInArchives),
  );
  const completedLives = otherArchives.length + (stateCompleted ? 1 : 0);
  const otherSiblings = otherArchives.reduce(
    (sum, a) => sum + (Array.isArray(a.siblings) ? a.siblings.length : 0),
    0,
  );
  const totalSiblings = otherSiblings + (stateCompleted ? (state?.litter?.length ?? 0) : 0);

  const triggered = new Set<string>();
  const mark = (id: string, condition: boolean) => {
    if (condition) triggered.add(id);
  };

  // --- Group A: 12 项经典「命运见证录」（与 computeChallengeIds 保持严格一致） ---
  if (state) {
    const breed = BREED_MAP[state.breedId];
    const province = PROVINCE_MAP[state.provinceCode];
    const tierMax = province
      ? Math.max(...province.cities.map((c) => c.regulationTier))
      : 1;

    mark('spring-festival', Boolean(state.flags?.springFestivalSurvived));
    mark(
      'bare-winter',
      Boolean(
        breed?.id === 'cat-sphynx' &&
          province &&
          ['severe-cold', 'cold-temperate'].includes(province.climateZone) &&
          state.flags?.survivedSevereWinter,
      ),
    );
    mark(
      'iron-ban-home',
      Boolean(
        breed &&
          (breed.shoulderHeightCm >= 50 || breed.isRestrictedBreed) &&
          tierMax >= 3 &&
          (state.ageMonths >= 24 || state.flags?.adoptedOnce),
      ),
    );
    mark('five-names', new Set((state.names ?? []).map((n) => n.name)).size >= 5);
    mark('campus-cat', state.lifeRole === 'campus-cat');
    mark('factory-dog', state.lifeRole === 'factory-dog');
    mark('street-boss', state.lifeRole === 'street-boss');
    mark('southbound', Boolean(state.flags?.truckMigrated && state.flags?.movedSouth));
    mark('through-iron-door', Boolean(state.flags?.adoptedOnce));
    mark('white-beard', Boolean(state.flags?.finishedIndoor));
    mark(
      'old-collar',
      Boolean(
        state.flags?.reAbandoned &&
          state.reAbandonedAtMonth !== null &&
          state.ageMonths - state.reAbandonedAtMonth >= 6,
      ),
    );
    mark(
      'litter-glimmer',
      stateCompleted &&
        otherArchives.length + 1 >= 5 &&
        otherSiblings + (state.litter?.length ?? 0) >= 20,
    );
  }

  for (const archive of archives) {
    for (const cid of archive.challenges ?? []) {
      if (ACHIEVEMENT_MAP[cid]) triggered.add(cid);
    }
    if (new Set((archive.names ?? []).map((n) => n.name)).size >= 5) {
      triggered.add('five-names');
    }
    if (
      archive.trueName !== null ||
      archive.endingType === 'indoor-natural' ||
      archive.endingType === 're-abandoned'
    ) {
      triggered.add('through-iron-door');
    }
    if (archive.endingType === 'indoor-natural') {
      triggered.add('white-beard');
    }
  }
  mark('litter-glimmer', completedLives >= 5 && totalSiblings >= 20);

  // --- Group B: 12 项「生涯与足迹」体系成就 ---
  mark('first-life', completedLives >= 1);
  mark('three-lives', completedLives >= 3);
  mark(
    'ten-years-stray',
    (state ? state.ageMonths >= 120 : false) ||
      archives.some((a) => a.survivedMonths >= 120),
  );
  mark(
    'territory-roamer',
    (state ? getVisitedTerritories(state).length >= 3 : false) ||
      archives.some((a) => (a.visitedTerritories?.length ?? 0) >= 3) ||
      countUnlockedByPrefix(codex, 'territory:') >= 8,
  );
  mark(
    'territory-master-85',
    (state ? Math.max(state.maxFamiliarity ?? 0, state.territoryFamiliarity ?? 0) >= 85 : false) ||
      archives.some((a) => (a.maxFamiliarity ?? 0) >= 85) ||
      Boolean(codex['milestone:territory-master']?.unlocked),
  );
  mark(
    'perk-collector',
    (state ? getUnlockedPerkIds(state).length >= 2 : false) ||
      archives.some((a) => (a.unlockedPerks?.length ?? 0) >= 2),
  );
  mark(
    'street-celebrity',
    Boolean(state?.flags?.internetFamous) ||
      Boolean(codex['ending:traj-internet-famous']?.unlocked) ||
      archives.some((a) =>
        (a.highlights ?? []).some((h) => h.includes('互联网') || h.includes('网红')),
      ),
  );
  mark(
    'tnr-survivor',
    Boolean(state && state.flags?.neutered && (state.months?.length ?? 0) >= 6) ||
      archives.some(
        (a) =>
          (a.months?.length ?? 0) >= 6 &&
          ((a.months ?? []).some(
            (m) => m.note.includes('绝育') || m.note.includes('TNR') || m.note.includes('剪耳'),
          ) ||
            (a.highlights ?? []).some(
              (h) => h.includes('绝育') || h.includes('TNR') || h.includes('剪耳'),
            )),
      ),
  );
  mark(
    'sibling-fate-weaver',
    (state ? hasSiblingBondOrAlter(state.litter ?? [], state.companionSiblingId) : false) ||
      archives.some((a) => hasSiblingBondOrAlter(a.siblings ?? [])) ||
      Boolean(codex['ending:traj-sibling-bond']?.unlocked),
  );
  mark(
    'all-endings',
    CORE_FOUR_ENDINGS.every(
      (et) =>
        Boolean(codex[`ending:${et}`]?.unlocked) ||
        archives.some((a) => a.endingType === et) ||
        state?.death?.endingType === et,
    ),
  );
  mark(
    'species-both',
    (archives.some((a) => a.species === 'cat') ||
      Boolean(stateCompleted && state?.species === 'cat')) &&
      (archives.some((a) => a.species === 'dog') ||
        Boolean(stateCompleted && state?.species === 'dog')),
  );

  // --- Group C: V3.1 新增 8 项资料片与品种成就 ---
  mark(
    'wild-hardened-12m',
    Boolean(state?.flags?.wildHardened) ||
      Boolean(codex['ending:traj-wild-hardened']?.unlocked) ||
      archives.some((a) => Boolean(a.wildHardened)),
  );
  mark(
    'black-cat-home',
    Boolean(state?.breedId === 'cat-black' && state.flags?.finishedIndoor) ||
      archives.some((a) => a.breedId === 'cat-black' && a.endingType === 'indoor-natural'),
  );
  mark(
    'fold-gentle-years',
    Boolean(
      state?.breedId === 'cat-fold' &&
        (state.flags?.adoptedOnce || state.ageMonths >= 36),
    ) ||
      archives.some(
        (a) =>
          a.breedId === 'cat-fold' &&
          (a.endingType === 'indoor-natural' || a.trueName !== null || a.survivedMonths >= 36),
      ),
  );
  mark(
    'frenchie-summer',
    Boolean(state?.breedId === 'dog-frenchie' && state.flags?.summerSurvived) ||
      archives.some(
        (a) =>
          a.breedId === 'dog-frenchie' &&
          (Boolean(a.summerSurvived) ||
            (a.months ?? []).some((m) => m.month === 8) && (a.months ?? []).some((m) => m.month === 9)),
      ),
  );
  mark(
    'border-polyglot',
    Boolean(state?.flags?.borderPolyglot) ||
      Boolean(
        state?.breedId === 'dog-border' &&
          state.ageMonths <= 10 &&
          Math.max(state.maxFamiliarity ?? 0, state.territoryFamiliarity ?? 0) >= 75 &&
          ((state.stats?.trust ?? 0) >= 70 || state.flags?.languageLocked),
      ),
  );
  mark(
    'fragile-survivor',
    Boolean(
      state &&
        BREED_MAP[state.breedId]?.difficultyTier === 5 &&
        state.ageMonths >= 24,
    ) ||
      archives.some(
        (a) => BREED_MAP[a.breedId]?.difficultyTier === 5 && a.survivedMonths >= 24,
      ),
  );
  const unlockedCatBreeds = Object.keys(codex).filter(
    (id) =>
      id.startsWith('breed:') &&
      codex[id]?.unlocked &&
      BREED_MAP[id.slice('breed:'.length)]?.species === 'cat',
  ).length;
  const unlockedDogBreeds = Object.keys(codex).filter(
    (id) =>
      id.startsWith('breed:') &&
      codex[id]?.unlocked &&
      BREED_MAP[id.slice('breed:'.length)]?.species === 'dog',
  ).length;
  mark('cat-collector-half', unlockedCatBreeds >= 8);
  mark('dog-collector-half', unlockedDogBreeds >= 8);

  // --- Group D: V3.2 二期新增 8 项领地生态成就 ---
  mark(
    'temple-bell',
    state?.lifeRole === 'temple-resident' ||
      Boolean(state?.flags?.templeFourSeasons) ||
      Boolean(codex['ending:traj-temple-resident']?.unlocked) ||
      archives.some((a) => Boolean(a.templeResident)),
  );
  mark(
    'demolition-escaped',
    Boolean(state?.flags?.demolitionSurvived) ||
      Boolean(codex['ending:traj-demolition-survivor']?.unlocked) ||
      archives.some((a) => Boolean(a.demolitionSurvived)),
  );
  mark(
    'hospital-warmth',
    Boolean(state?.flags?.hospitalCompanion) ||
      (state ? getUnlockedPerkIds(state).includes('hospital-bench-elder') : false) ||
      Boolean(codex['ending:traj-hospital-companion']?.unlocked) ||
      archives.some(
        (a) => Boolean(a.hospitalCompanion) || (a.unlockedPerks ?? []).includes('hospital-bench-elder'),
      ),
  );
  mark(
    'garage-warm-winter',
    Boolean(state?.flags?.garageEngineDodged || state?.flags?.garageWinterSurvived) ||
      Boolean(codex['milestone:garage-engine-dodge']?.unlocked) ||
      archives.some((a) => Boolean(a.garageEngineDodged || a.garageWinterSurvived)),
  );
  mark(
    'hub-wanderer',
    Boolean(state?.flags?.hubMigrated) ||
      archives.some((a) => Boolean(a.hubMigrated)),
  );
  mark(
    'park-family',
    Boolean(state?.flags?.parkColonyBonded) ||
      Boolean(
        state &&
          socialHabitOf(state.socialScore ?? 0) === 'colony' &&
          getUnlockedPerkIds(state).includes('park-feeder-group'),
      ) ||
      Boolean(codex['ending:traj-park-colony']?.unlocked) ||
      archives.some((a) => Boolean(a.parkColonyBonded)),
  );
  mark('all-territories-14', countUnlockedByPrefix(codex, 'territory:') >= 14);
  const allPerksSeen = new Set<TerritoryPerkId>();
  if (state) {
    for (const p of getUnlockedPerkIds(state)) allPerksSeen.add(p);
  }
  for (const a of archives) {
    for (const p of a.unlockedPerks ?? []) allPerksSeen.add(p);
  }
  for (const key of Object.keys(codex)) {
    if (key.startsWith('perk:') && codex[key]?.unlocked) {
      allPerksSeen.add(key.slice('perk:'.length) as TerritoryPerkId);
    }
  }
  mark('perk-master-5', allPerksSeen.size >= 8);

  // --- Group E: V3.3 三期收官 8 项成就 ---
  mark(
    'reunited-at-last',
    state?.death?.endingType === 'reunited-home' ||
      Boolean(codex['ending:reunited-home']?.unlocked) ||
      archives.some((a) => a.endingType === 'reunited-home'),
  );
  mark(
    'sanctuary-peace',
    state?.death?.endingType === 'sanctuary-natural' ||
      Boolean(codex['ending:sanctuary-natural']?.unlocked) ||
      archives.some((a) => a.endingType === 'sanctuary-natural'),
  );
  mark(
    'shiba-stubborn',
    Boolean(
      state?.breedId === 'dog-shiba' &&
        !state.flags?.adoptedOnce &&
        state.ageMonths >= 60,
    ) ||
      archives.some(
        (a) =>
          a.breedId === 'dog-shiba' &&
          a.trueName === null &&
          a.endingType !== 'indoor-natural' &&
          a.endingType !== 're-abandoned' &&
          a.survivedMonths >= 60,
      ),
  );
  mark(
    'samoyed-clean-home',
    Boolean(
      state?.breedId === 'dog-samoyed' &&
        state.flags?.samoyedMuddy &&
        (state.flags?.adoptedOnce ||
          state.flags?.finishedIndoor ||
          state.death?.endingType === 'reunited-home'),
    ) ||
      archives.some(
        (a) =>
          a.breedId === 'dog-samoyed' &&
          Boolean(a.samoyedMuddy) &&
          (a.endingType === 'indoor-natural' || a.endingType === 'reunited-home' || a.trueName !== null),
      ),
  );
  mark(
    'siamese-chorus',
    Boolean(
      state?.breedId === 'cat-siamese' &&
        new Set((state.names ?? []).map((n) => n.name)).size >= 5,
    ) ||
      archives.some(
        (a) =>
          a.breedId === 'cat-siamese' &&
          new Set((a.names ?? []).map((n) => n.name)).size >= 5,
      ),
  );
  mark(
    'all-six-endings',
    ALL_SIX_ENDINGS.every(
      (et) =>
        Boolean(codex[`ending:${et}`]?.unlocked) ||
        archives.some((a) => a.endingType === et) ||
        state?.death?.endingType === et,
    ),
  );
  mark('all-breeds-24', countUnlockedByPrefix(codex, 'breed:') >= 24);

  // codex-half & codex-master-100：计入当前 codex 已解锁数与本轮其他新解锁成就对应的 badge 条目
  const currentCodexUnlocked = computeCodexProgress(codex).unlocked;
  let extraBadgeUnlocks = 0;
  for (const id of triggered) {
    if (id !== 'codex-half' && id !== 'codex-master-100' && !codex[`badge:${id}`]?.unlocked) {
      extraBadgeUnlocks += 1;
    }
  }
  const projectedCodexUnlocked = currentCodexUnlocked + extraBadgeUnlocks;
  mark('codex-half', projectedCodexUnlocked >= Math.ceil(CODEX_ENTRIES.length / 2));
  mark('codex-master-100', projectedCodexUnlocked >= 100);

  const newlyUnlockedIds: string[] = [];
  const effectiveRunId = runId ?? state?.id ?? null;

  for (const id of triggered) {
    const existing = next[id];
    const wasUnlocked = Boolean(existing?.unlocked);
    if (!wasUnlocked) {
      newlyUnlockedIds.push(id);
    }
    next[id] = {
      unlocked: true,
      unlockedAt: existing?.unlockedAt ?? now,
      firstRunId: wasUnlocked ? (existing?.firstRunId ?? null) : effectiveRunId,
    };
  }

  return { achievements: next, newlyUnlockedIds };
}

/** 统计全局与分品类的图鉴完成度（自动忽略未知/历史废止 key） */
export function computeCodexProgress(codex: CodexProgressMap): CodexSummary {
  const byCategory = {} as Record<CodexCategory, CategoryProgress>;
  for (const meta of CODEX_CATEGORIES) {
    byCategory[meta.id] = {
      category: meta.id,
      total: meta.total,
      unlocked: 0,
      percent: 0,
    };
  }

  let totalUnlocked = 0;
  for (const entry of CODEX_ENTRIES) {
    if (codex?.[entry.id]?.unlocked) {
      totalUnlocked += 1;
      byCategory[entry.category].unlocked += 1;
    }
  }

  for (const meta of CODEX_CATEGORIES) {
    const bucket = byCategory[meta.id];
    bucket.percent = bucket.total > 0 ? Math.round((bucket.unlocked / bucket.total) * 100) : 0;
  }

  const total = CODEX_ENTRIES.length;
  return {
    total,
    unlocked: totalUnlocked,
    percent: total > 0 ? Math.round((totalUnlocked / total) * 100) : 0,
    byCategory,
  };
}

/** 从完整生命档案中汇总生涯回顾统计 */
export function computeCareerStats(
  archives: LifeArchive[],
  _echoes?: LegacyEcho[],
): CareerStats {
  const endingCounts: Record<EndingType, number> = {
    'indoor-natural': 0,
    'stray-natural': 0,
    'stray-accident': 0,
    're-abandoned': 0,
    'reunited-home': 0,
    'sanctuary-natural': 0,
  };

  let catLives = 0;
  let dogLives = 0;
  let totalMonthsLived = 0;
  let longestMonths = -1;
  let longestLifeName: string | null = null;
  let totalNamesCount = 0;
  const uniqueNames = new Set<string>();
  let totalSiblingsWitnessed = 0;
  let siblingsAlteredCount = 0;
  let adoptedLivesCount = 0;

  for (const archive of archives) {
    if (archive.species === 'cat') catLives += 1;
    if (archive.species === 'dog') dogLives += 1;

    const months = archive.survivedMonths ?? 0;
    totalMonthsLived += months;
    if (months > longestMonths) {
      longestMonths = months;
      const lastGivenName =
        Array.isArray(archive.names) && archive.names.length > 0
          ? archive.names[archive.names.length - 1]?.name
          : null;
      longestLifeName = archive.trueName ?? lastGivenName ?? archive.breedName ?? null;
    }

    const names = Array.isArray(archive.names) ? archive.names : [];
    totalNamesCount += names.length;
    for (const entry of names) {
      if (entry?.name) uniqueNames.add(entry.name);
    }

    const siblings = Array.isArray(archive.siblings) ? archive.siblings : [];
    totalSiblingsWitnessed += siblings.length;
    siblingsAlteredCount += siblings.filter(
      (s) => Boolean(s.alteredByPlayer) || s.relation === 'altered',
    ).length;

    if (
      archive.trueName !== null ||
      archive.endingType === 'indoor-natural' ||
      archive.endingType === 're-abandoned' ||
      (archive.challenges ?? []).includes('through-iron-door')
    ) {
      adoptedLivesCount += 1;
    }

    if (archive.endingType in endingCounts) {
      endingCounts[archive.endingType] += 1;
    }
  }

  return {
    totalLives: archives.length,
    catLives,
    dogLives,
    totalMonthsLived,
    longestMonths: longestMonths < 0 ? 0 : longestMonths,
    longestLifeName: archives.length === 0 ? null : longestLifeName,
    totalNamesCount,
    uniqueNamesCount: uniqueNames.size,
    totalSiblingsWitnessed,
    siblingsAlteredCount,
    adoptedLivesCount,
    endingCounts,
  };
}

/** 将成就图谱中的 12 项经典「命运见证录」同步回 ChallengeMap */
export function syncChallengesFromAchievements(
  achievements: AchievementMap,
  prevChallenges: ChallengeMap,
): ChallengeMap {
  const next: ChallengeMap = {};
  for (const [id, state] of Object.entries(prevChallenges ?? {})) {
    if (state) {
      next[id] = { unlocked: Boolean(state.unlocked), unlockedAt: state.unlockedAt ?? null };
    }
  }
  for (const challenge of CHALLENGES) {
    const ach = achievements?.[challenge.id];
    const prev = next[challenge.id];
    const unlocked = Boolean(ach?.unlocked || prev?.unlocked);
    const unlockedAt = unlocked ? earlierIso(prev?.unlockedAt, ach?.unlockedAt) : null;
    next[challenge.id] = { unlocked, unlockedAt };
  }
  return next;
}

export { ACHIEVEMENTS, CODEX_ENTRIES };
