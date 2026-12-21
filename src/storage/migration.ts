import type {
  AchievementMap,
  ChallengeMap,
  CodexEntryState,
  CodexProgressMap,
  EndingType,
  GameState,
  LifeArchive,
  MonthKind,
  MonthRecord,
  NameEntry,
  SiblingMilestone,
  SiblingRelation,
  SiblingState,
  TerritoryId,
  TerritoryPerkId,
  UrbanTier,
} from '../types';
import type { MigrationResult } from '../types';
import { BREED_MAP } from '../data/breeds';
import { CHALLENGES } from '../data/challenges';
import { ACHIEVEMENT_MAP } from '../data/achievements';
import { CODEX_ENTRY_MAP } from '../data/codex';
import { TERRITORY_PERKS } from '../data/perks';
import { TEMPERAMENT_ORDER } from '../data/siblings';
import { initialSocialScore } from '../data/social';
import {
  FAMILIARITY_ON_BIRTH,
  TERRITORY_MAP,
  defaultTerritoryForUrban,
} from '../data/territories';
import {
  evaluateAchievements,
  evaluateRunCodex,
  hasSiblingBondOrAlter,
  syncBadgesIntoCodex,
  syncChallengesFromAchievements,
} from '../engine/codex';

const VALID_ENDINGS = new Set<EndingType>([
  'indoor-natural',
  'stray-natural',
  'stray-accident',
  're-abandoned',
  'reunited-home',
  'sanctuary-natural',
]);

const VALID_URBAN = new Set<UrbanTier>([
  'metro-core',
  'suburban-old',
  'county-town',
  'rural-village',
]);

const VALID_MONTH_KINDS = new Set<MonthKind>([
  'normal',
  'crisis',
  'boon',
  'milestone',
  'indoor',
  'indoor-gold',
]);

const VALID_RELATIONS = new Set<SiblingRelation>([
  'unseen',
  'scented',
  'reunited',
  'companion',
  'parted',
  'altered',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function earlierIso(a: string | null | undefined, b: string | null | undefined): string | null {
  if (!a) return b ?? null;
  if (!b) return a;
  return a <= b ? a : b;
}

function sanitizeSeenRunIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item === 'string' && item.length > 0) {
      seen.add(item);
    }
  }
  return Array.from(seen);
}

/** 规范化单条生命档案，安全兼容缺字段/旧版/损坏条目；缺少 id 或非法 breedId 返回 null */
export function normalizeArchive(raw: unknown): LifeArchive | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== 'string' || !raw.id) return null;
  if (
    typeof raw.breedId !== 'string' ||
    !Object.prototype.hasOwnProperty.call(BREED_MAP, raw.breedId)
  ) {
    return null;
  }

  const breed = BREED_MAP[raw.breedId];
  const species =
    raw.species === 'cat' || raw.species === 'dog'
      ? raw.species
      : (breed?.species ?? 'cat');
  const urban: UrbanTier =
    typeof raw.urban === 'string' && VALID_URBAN.has(raw.urban as UrbanTier)
      ? (raw.urban as UrbanTier)
      : 'metro-core';
  const endingType: EndingType =
    typeof raw.endingType === 'string' && VALID_ENDINGS.has(raw.endingType as EndingType)
      ? (raw.endingType as EndingType)
      : 'stray-natural';

  const names: NameEntry[] = Array.isArray(raw.names)
    ? raw.names
        .filter((item): item is Record<string, unknown> => isRecord(item) && typeof item.name === 'string' && item.name.length > 0)
        .map((item, idx) => ({
          id: typeof item.id === 'string' ? item.id : `name-${idx}`,
          name: item.name as string,
          giver: typeof item.giver === 'string' ? item.giver : '路人',
          ageMonths: typeof item.ageMonths === 'number' && Number.isFinite(item.ageMonths) ? item.ageMonths : 0,
          year: typeof item.year === 'number' && Number.isFinite(item.year) ? item.year : 2026,
          month: typeof item.month === 'number' && Number.isFinite(item.month) ? item.month : 1,
          city: typeof item.city === 'string' ? item.city : '',
          ...(typeof item.isTrueName === 'boolean' ? { isTrueName: item.isTrueName } : {}),
        }))
    : [];

  const months: MonthRecord[] = Array.isArray(raw.months)
    ? raw.months
        .filter((item): item is Record<string, unknown> => isRecord(item))
        .map((item, idx) => ({
          ageMonths: typeof item.ageMonths === 'number' && Number.isFinite(item.ageMonths) ? item.ageMonths : idx + 2,
          year: typeof item.year === 'number' && Number.isFinite(item.year) ? item.year : 2026,
          month: typeof item.month === 'number' && Number.isFinite(item.month) ? item.month : 1,
          phase: item.phase === 'indoor' ? 'indoor' : 'stray',
          mood: typeof item.mood === 'number' && Number.isFinite(item.mood) ? item.mood : 50,
          health: typeof item.health === 'number' && Number.isFinite(item.health) ? item.health : 50,
          kind:
            typeof item.kind === 'string' && VALID_MONTH_KINDS.has(item.kind as MonthKind)
              ? (item.kind as MonthKind)
              : 'normal',
          note: typeof item.note === 'string' ? item.note : '',
        }))
    : [];

  const siblings: SiblingState[] = Array.isArray(raw.siblings)
    ? raw.siblings
        .filter((item): item is Record<string, unknown> => isRecord(item))
        .map((item, idx) => {
          const milestones: SiblingMilestone[] = Array.isArray(item.milestones)
            ? item.milestones
                .filter((m): m is Record<string, unknown> => isRecord(m) && typeof m.text === 'string')
                .map((m) => ({
                  ageMonths:
                    typeof m.ageMonths === 'number' && Number.isFinite(m.ageMonths) ? m.ageMonths : 0,
                  text: m.text as string,
                  revealed: Boolean(m.revealed),
                  ...(m.kind === 'scent' || m.kind === 'encounter' || m.kind === 'altered' || m.kind === 'faded'
                    ? { kind: m.kind }
                    : {}),
                }))
            : [];
          const sibTerritory: TerritoryId =
            typeof item.territory === 'string' && item.territory in TERRITORY_MAP
              ? (item.territory as TerritoryId)
              : 'old-compound';
          const relation: SiblingRelation =
            typeof item.relation === 'string' && VALID_RELATIONS.has(item.relation as SiblingRelation)
              ? (item.relation as SiblingRelation)
              : 'unseen';
          const fateType =
            item.fateType === 'indoor' ||
            item.fateType === 'stray' ||
            item.fateType === 'lost' ||
            item.fateType === 'dead'
              ? item.fateType
              : 'stray';
          return {
            id: typeof item.id === 'string' ? item.id : `sib-${idx}`,
            name: typeof item.name === 'string' ? item.name : `同窝 ${idx + 1}`,
            mark: typeof item.mark === 'string' ? item.mark : '同窝手足',
            species: item.species === 'cat' || item.species === 'dog' ? item.species : species,
            breedId: typeof item.breedId === 'string' ? item.breedId : raw.breedId as string,
            temperament:
              item.temperament === 'bold' ||
              item.temperament === 'clingy' ||
              item.temperament === 'wary' ||
              item.temperament === 'fragile'
                ? item.temperament
                : TEMPERAMENT_ORDER[idx % TEMPERAMENT_ORDER.length],
            territory: sibTerritory,
            relation,
            fateType,
            fate: typeof item.fate === 'string' ? item.fate : '',
            survivedMonths:
              typeof item.survivedMonths === 'number' && Number.isFinite(item.survivedMonths)
                ? item.survivedMonths
                : 0,
            alteredByPlayer: Boolean(item.alteredByPlayer),
            alteredNote: typeof item.alteredNote === 'string' ? item.alteredNote : null,
            milestones,
          };
        })
    : [];

  const challenges = Array.isArray(raw.challenges)
    ? raw.challenges.filter((c): c is string => typeof c === 'string' && c.length > 0)
    : [];

  const highlights = Array.isArray(raw.highlights)
    ? raw.highlights.filter((h): h is string => typeof h === 'string')
    : [];

  const archive: LifeArchive = {
    id: raw.id,
    breedId: raw.breedId,
    breedName:
      typeof raw.breedName === 'string' && raw.breedName
        ? raw.breedName
        : (breed?.name ?? raw.breedId),
    species,
    provinceName: typeof raw.provinceName === 'string' ? raw.provinceName : '',
    city: typeof raw.city === 'string' ? raw.city : '',
    urban,
    bornAt: typeof raw.bornAt === 'string' ? raw.bornAt : '',
    diedAt: typeof raw.diedAt === 'string' ? raw.diedAt : '',
    survivedMonths:
      typeof raw.survivedMonths === 'number' && Number.isFinite(raw.survivedMonths)
        ? raw.survivedMonths
        : 0,
    avgWildLifeMonths:
      typeof raw.avgWildLifeMonths === 'number' && Number.isFinite(raw.avgWildLifeMonths)
        ? raw.avgWildLifeMonths
        : 30,
    endingType,
    cause: typeof raw.cause === 'string' ? raw.cause : '不明原因',
    names,
    months,
    siblings,
    challenges,
    texture: typeof raw.texture === 'string' ? raw.texture : 'unnamed',
    hex: typeof raw.hex === 'string' ? raw.hex : '#8B949E',
    trueName: typeof raw.trueName === 'string' ? raw.trueName : null,
    epitaph: typeof raw.epitaph === 'string' ? raw.epitaph : '它来过。',
    highlights,
  };

  if (Array.isArray(raw.visitedTerritories)) {
    const valid = Array.from(
      new Set(
        raw.visitedTerritories.filter(
          (t): t is TerritoryId => typeof t === 'string' && t in TERRITORY_MAP,
        ),
      ),
    );
    archive.visitedTerritories = valid;
  }
  if (typeof raw.maxFamiliarity === 'number' && Number.isFinite(raw.maxFamiliarity)) {
    archive.maxFamiliarity = raw.maxFamiliarity;
  }
  if (Array.isArray(raw.unlockedPerks)) {
    const validPerks = Array.from(
      new Set(
        raw.unlockedPerks.filter(
          (p): p is TerritoryPerkId => typeof p === 'string' && p in TERRITORY_PERKS,
        ),
      ),
    );
    archive.unlockedPerks = validPerks;
  }
  // 旧版档案未记录 newCodexIds / newAchievementIds 时保留为 undefined，供 UI 区分显示
  if (Array.isArray(raw.newCodexIds)) {
    archive.newCodexIds = raw.newCodexIds.filter((id): id is string => typeof id === 'string');
  }
  if (Array.isArray(raw.newAchievementIds)) {
    archive.newAchievementIds = raw.newAchievementIds.filter((id): id is string => typeof id === 'string');
  }
  if (
    raw.origin === 'born-outdoors' ||
    raw.origin === 'abandoned' ||
    raw.origin === 'lost' ||
    raw.origin === 'breeder-reject'
  ) {
    archive.origin = raw.origin;
  }
  if (typeof raw.wildHardened === 'boolean') {
    archive.wildHardened = raw.wildHardened;
  }
  if (typeof raw.summerSurvived === 'boolean') {
    archive.summerSurvived = raw.summerSurvived;
  }
  if (typeof raw.demolitionSurvived === 'boolean') {
    archive.demolitionSurvived = raw.demolitionSurvived;
  }
  if (typeof raw.hospitalCompanion === 'boolean') {
    archive.hospitalCompanion = raw.hospitalCompanion;
  }
  if (typeof raw.parkColonyBonded === 'boolean') {
    archive.parkColonyBonded = raw.parkColonyBonded;
  }
  if (typeof raw.garageEngineDodged === 'boolean') {
    archive.garageEngineDodged = raw.garageEngineDodged;
  }
  if (typeof raw.garageWinterSurvived === 'boolean') {
    archive.garageWinterSurvived = raw.garageWinterSurvived;
  }
  if (typeof raw.hubMigrated === 'boolean') {
    archive.hubMigrated = raw.hubMigrated;
  }
  if (typeof raw.templeResident === 'boolean') {
    archive.templeResident = raw.templeResident;
  }
  if (typeof raw.impoundEscaped === 'boolean') {
    archive.impoundEscaped = raw.impoundEscaped;
  }
  if (typeof raw.samoyedMuddy === 'boolean') {
    archive.samoyedMuddy = raw.samoyedMuddy;
  }

  return archive;
}

/** 旧存档补默认值：昼夜 / 领地 / 习性 / 收养字段 / V2.1-V2.3 生态字段 / V3 图鉴追踪字段 */
export function normalizeGameState(raw: GameState): GameState {
  const state = { ...raw } as GameState;
  if (state.timeOfDay !== 'day' && state.timeOfDay !== 'night') state.timeOfDay = 'day';
  if (typeof state.dayActionNote !== 'string') state.dayActionNote = null;
  if (!state.territory || !TERRITORY_MAP[state.territory as TerritoryId]) {
    state.territory = defaultTerritoryForUrban(state.urban ?? 'metro-core', 0.25);
  }
  if (typeof state.territoryFamiliarity !== 'number') {
    state.territoryFamiliarity = FAMILIARITY_ON_BIRTH;
  }
  if (typeof state.socialScore !== 'number') state.socialScore = initialSocialScore(state.breedId);
  if (typeof state.adoptionModifier !== 'number') state.adoptionModifier = 0;
  if (state.adoptionCeilingAt36 === undefined) state.adoptionCeilingAt36 = null;
  if (state.migrationOptions === undefined) state.migrationOptions = null;
  state.flags = {
    ...state.flags,
    internetFamous: Boolean(state.flags?.internetFamous),
    wildHardened: Boolean(state.flags?.wildHardened),
    summerSurvived: Boolean(state.flags?.summerSurvived),
    borderPolyglot: Boolean(state.flags?.borderPolyglot),
  };
  state.encounterCounts =
    state.encounterCounts &&
    typeof state.encounterCounts === 'object' &&
    !Array.isArray(state.encounterCounts)
      ? { ...state.encounterCounts }
      : {};
  state.territoryPerks =
    state.territoryPerks &&
    typeof state.territoryPerks === 'object' &&
    !Array.isArray(state.territoryPerks)
      ? { ...state.territoryPerks }
      : {};
  state.recentEventIds = Array.isArray(state.recentEventIds)
    ? state.recentEventIds.slice(-2)
    : [];
  // V2.2 新增：内嵌微抉择挂起 ID 与白天微变动摘要
  if (typeof state.pendingMicroEventId !== 'string') state.pendingMicroEventId = null;
  if (!Array.isArray(state.dayActionEffects)) state.dayActionEffects = [];
  // V2.3 新增：活同窝字段与结伴状态
  if (typeof state.companionSiblingId !== 'string') state.companionSiblingId = null;
  if (typeof state.companionMonthsLeft !== 'number') state.companionMonthsLeft = 0;
  if (typeof state.activeSiblingId !== 'string') state.activeSiblingId = null;
  if (Array.isArray(state.litter)) {
    state.litter = state.litter.map((sib, index): SiblingState => {
      const rawSib = sib ?? ({} as SiblingState);
      const milestones = Array.isArray(rawSib.milestones)
        ? rawSib.milestones.filter((m) => m && typeof m.text === 'string')
        : [];
      return {
        ...rawSib,
        temperament: rawSib.temperament ?? TEMPERAMENT_ORDER[index % TEMPERAMENT_ORDER.length],
        territory:
          rawSib.territory && TERRITORY_MAP[rawSib.territory as TerritoryId]
            ? rawSib.territory
            : state.territory,
        relation: rawSib.relation ?? 'unseen',
        alteredByPlayer: Boolean(rawSib.alteredByPlayer),
        alteredNote: rawSib.alteredNote ?? null,
        milestones,
      };
    });
  }

  // V3 图鉴与生涯追踪字段回填
  const rawVisited = Array.isArray(raw.visitedTerritories) ? raw.visitedTerritories : [];
  const visitedSet = new Set<TerritoryId>();
  for (const tid of [...rawVisited, state.territory, ...Object.keys(state.territoryPerks)]) {
    if (typeof tid === 'string' && tid in TERRITORY_MAP) {
      visitedSet.add(tid as TerritoryId);
    }
  }
  state.visitedTerritories = Array.from(visitedSet);

  const rawMaxFam =
    typeof raw.maxFamiliarity === 'number' && Number.isFinite(raw.maxFamiliarity)
      ? raw.maxFamiliarity
      : 0;
  state.maxFamiliarity = Math.max(rawMaxFam, state.territoryFamiliarity);

  const rawPerks = Array.isArray(raw.unlockedPerkIds) ? raw.unlockedPerkIds : [];
  const perkValues = Object.values(state.territoryPerks).flat();
  const perkSet = new Set<TerritoryPerkId>();
  for (const pid of [...rawPerks, ...perkValues]) {
    if (typeof pid === 'string' && pid in TERRITORY_PERKS) {
      perkSet.add(pid as TerritoryPerkId);
    }
  }
  state.unlockedPerkIds = Array.from(perkSet);

  return state;
}

function sanitizeCodexInput(raw: unknown): {
  entries: CodexProgressMap;
  seenRunIds: string[];
} {
  if (!isRecord(raw)) return { entries: {}, seenRunIds: [] };

  let rawEntries: Record<string, unknown> = raw;
  let seenRunIds: string[] = [];

  if ('entries' in raw && isRecord(raw.entries) && !CODEX_ENTRY_MAP['entries']) {
    rawEntries = raw.entries;
    seenRunIds = sanitizeSeenRunIds(raw.seenRunIds);
  }

  const entries: CodexProgressMap = {};
  for (const [id, value] of Object.entries(rawEntries)) {
    if (!CODEX_ENTRY_MAP[id] || !isRecord(value)) continue;
    const count =
      typeof value.count === 'number' && Number.isFinite(value.count) && value.count >= 0
        ? Math.floor(value.count)
        : 0;
    const entry: CodexEntryState = {
      unlocked: Boolean(value.unlocked),
      unlockedAt: typeof value.unlockedAt === 'string' ? value.unlockedAt : null,
      count,
    };
    if (value.firstRunId !== undefined) {
      entry.firstRunId = typeof value.firstRunId === 'string' ? value.firstRunId : null;
    }
    if (typeof value.bestMonths === 'number' && Number.isFinite(value.bestMonths)) {
      entry.bestMonths = value.bestMonths;
    }
    if (typeof value.maxFamiliarity === 'number' && Number.isFinite(value.maxFamiliarity)) {
      entry.maxFamiliarity = value.maxFamiliarity;
    }
    entries[id] = entry;
  }

  return { entries, seenRunIds };
}

function sanitizeAchievementsInput(raw: unknown): AchievementMap {
  if (!isRecord(raw)) return {};
  const rawEntries =
    'entries' in raw && isRecord(raw.entries) && !ACHIEVEMENT_MAP['entries']
      ? raw.entries
      : raw;

  const map: AchievementMap = {};
  for (const [id, value] of Object.entries(rawEntries)) {
    if (!ACHIEVEMENT_MAP[id] || !isRecord(value)) continue;
    if (!value.unlocked) continue;
    map[id] = {
      unlocked: true,
      unlockedAt: typeof value.unlockedAt === 'string' ? value.unlockedAt : null,
      ...(value.firstRunId !== undefined
        ? { firstRunId: typeof value.firstRunId === 'string' ? value.firstRunId : null }
        : {}),
    };
  }
  return map;
}

function sanitizeChallengesInput(raw: unknown): ChallengeMap {
  const map: ChallengeMap = {};
  if (!isRecord(raw)) return map;
  for (const challenge of CHALLENGES) {
    const item = raw[challenge.id];
    if (isRecord(item) && item.unlocked === true) {
      map[challenge.id] = {
        unlocked: true,
        unlockedAt: typeof item.unlockedAt === 'string' ? item.unlockedAt : null,
      };
    }
  }
  return map;
}

function isUsableActiveSave(raw: unknown): raw is GameState {
  if (!isRecord(raw)) return false;
  return (
    typeof raw.id === 'string' &&
    raw.id.length > 0 &&
    typeof raw.breedId === 'string' &&
    raw.breedId.length > 0 &&
    isRecord(raw.stats)
  );
}

/**
 * 纯无损迁移函数：从旧版 `challenges`、`archives`、`activeSave` 与已有 `codex`/`achievements`
 * 合并重建完整图鉴进度与 24 项成就图谱。
 * - 重复调用完全幂等：已记录在 `seenRunIds` 中的 `archive.id` 不会重复累加 `count`。
 * - 损坏/缺字段/未知 ID 会安全忽略或规范化，绝不抛错。
 */
export function migrateLegacyData(input: {
  existingCodex?: unknown;
  existingAchievements?: unknown;
  legacyChallenges?: unknown;
  archives?: unknown;
  seenRunIds?: unknown;
  activeSave?: GameState | null;
  now?: string;
} = {}): MigrationResult {
  const safeInput = isRecord(input) ? input : {};
  const now =
    typeof safeInput.now === 'string' && safeInput.now
      ? safeInput.now
      : new Date().toISOString();

  const parsedCodex = sanitizeCodexInput(safeInput.existingCodex);
  const initialCodex: CodexProgressMap = {};
  for (const [id, entry] of Object.entries(parsedCodex.entries)) {
    initialCodex[id] = { ...entry };
  }

  const codex: CodexProgressMap = {};
  for (const [id, entry] of Object.entries(parsedCodex.entries)) {
    codex[id] = { ...entry };
  }

  const seenSet = new Set<string>([
    ...parsedCodex.seenRunIds,
    ...sanitizeSeenRunIds(safeInput.seenRunIds),
  ]);
  const initialSeenCount = seenSet.size;

  const initialAchievements = sanitizeAchievementsInput(safeInput.existingAchievements);
  const achievements: AchievementMap = {};
  for (const [id, ach] of Object.entries(initialAchievements)) {
    achievements[id] = { ...ach };
  }

  // 1. 保留并回填旧版经典「命运见证录」徽章
  const sanitizedLegacyChallenges = sanitizeChallengesInput(safeInput.legacyChallenges);
  for (const [id, item] of Object.entries(sanitizedLegacyChallenges)) {
    if (!item?.unlocked || !ACHIEVEMENT_MAP[id]) continue;
    const prev = achievements[id];
    achievements[id] = {
      unlocked: true,
      unlockedAt: earlierIso(prev?.unlockedAt, item.unlockedAt),
      ...(prev?.firstRunId !== undefined ? { firstRunId: prev.firstRunId } : {}),
    };
  }

  // 2. 规范化并按 id 去重历史档案
  const archives: LifeArchive[] = [];
  const archiveIdsInBatch = new Set<string>();
  if (Array.isArray(safeInput.archives)) {
    for (const rawArchive of safeInput.archives) {
      const normalized = normalizeArchive(rawArchive);
      if (!normalized || archiveIdsInBatch.has(normalized.id)) continue;
      archiveIdsInBatch.add(normalized.id);
      archives.push(normalized);
    }
  }

  // 3. 回放每条历史档案，幂等回填图鉴条目与档案携带徽章
  for (const archive of archives) {
    const isNewRun = !seenSet.has(archive.id);
    const triggered = new Set<string>();

    if (CODEX_ENTRY_MAP[`breed:${archive.breedId}`]) {
      triggered.add(`breed:${archive.breedId}`);
    }
    if (CODEX_ENTRY_MAP[`ending:${archive.endingType}`]) {
      triggered.add(`ending:${archive.endingType}`);
    }

    // 保守、可靠地从历史档案回填 8 条核心人生轨迹
    if (
      archive.endingType === 're-abandoned' ||
      archive.challenges.includes('old-collar')
    ) {
      triggered.add('ending:traj-re-abandoned-return');
    }
    if (
      archive.challenges.includes('campus-cat') ||
      archive.highlights.some((h) => h.includes('高校编制猫')) ||
      archive.months.some((m) => m.note.includes('高校编制猫'))
    ) {
      triggered.add('ending:traj-campus-cat');
    }
    if (
      archive.challenges.includes('factory-dog') ||
      archive.highlights.some((h) => h.includes('厂区看门狗')) ||
      archive.months.some((m) => m.note.includes('厂区看门狗'))
    ) {
      triggered.add('ending:traj-factory-dog');
    }
    if (
      archive.challenges.includes('street-boss') ||
      archive.highlights.some((h) => h.includes('片区老大')) ||
      archive.months.some((m) => m.note.includes('片区老大') || m.note.includes('你说了算'))
    ) {
      triggered.add('ending:traj-street-boss');
    }
    if (
      archive.challenges.includes('southbound') ||
      archive.highlights.some((h) => h.includes('货车')) ||
      archive.months.some((m) => m.note.includes('货车'))
    ) {
      triggered.add('ending:traj-truck-migrated');
    }
    if (
      archive.highlights.some((h) => h.includes('互联网') || h.includes('网红')) ||
      archive.months.some((m) => m.note.includes('互联网') || m.note.includes('网红'))
    ) {
      triggered.add('ending:traj-internet-famous');
    }
    if (
      archive.highlights.some((h) => h.includes('绝育') || h.includes('TNR') || h.includes('剪耳')) ||
      archive.months.some((m) => m.note.includes('绝育') || m.note.includes('TNR') || m.note.includes('剪耳'))
    ) {
      triggered.add('ending:traj-tnr-ear');
    }
    if (hasSiblingBondOrAlter(archive.siblings)) {
      triggered.add('ending:traj-sibling-bond');
    }
    if (archive.wildHardened) {
      triggered.add('ending:traj-wild-hardened');
      triggered.add('milestone:wild-hardened');
    }
    if (
      archive.summerSurvived ||
      (archive.months.some((m) => m.month === 8) && archive.months.some((m) => m.month === 9))
    ) {
      triggered.add('milestone:first-summer');
    }
    if (archive.templeResident) triggered.add('ending:traj-temple-resident');
    if (archive.demolitionSurvived) triggered.add('ending:traj-demolition-survivor');
    if (archive.hospitalCompanion || (archive.unlockedPerks ?? []).includes('hospital-bench-elder')) {
      triggered.add('ending:traj-hospital-companion');
    }
    if (archive.parkColonyBonded) triggered.add('ending:traj-park-colony');
    if ((archive.visitedTerritories?.length ?? 0) >= 4) triggered.add('milestone:six-territories');
    if (archive.garageEngineDodged) triggered.add('milestone:garage-engine-dodge');
    if (archive.impoundEscaped) triggered.add('ending:traj-impound-escape');
    if (archive.survivedMonths >= 180) triggered.add('milestone:elder-180');
    if (archive.endingType === 'reunited-home' || archive.endingType === 'sanctuary-natural') {
      triggered.add('milestone:second-chance');
    }
    for (const perkId of archive.unlockedPerks ?? []) {
      if (CODEX_ENTRY_MAP[`perk:${perkId}`]) triggered.add(`perk:${perkId}`);
    }

    // 里程碑回填
    if (archive.survivedMonths >= 6) triggered.add('milestone:age-6');
    if (archive.survivedMonths >= 12) triggered.add('milestone:age-12');
    if (archive.survivedMonths >= 18) triggered.add('milestone:age-18');
    if (archive.survivedMonths >= 24) triggered.add('milestone:age-24');
    if (archive.survivedMonths >= 36) triggered.add('milestone:age-36');
    if (archive.survivedMonths >= 60) triggered.add('milestone:age-60');
    if (archive.survivedMonths >= 120) triggered.add('milestone:elder-120');
    if (archive.names.length >= 1) triggered.add('milestone:first-name');
    const adoptedOrIndoor =
      archive.trueName !== null ||
      archive.endingType === 'indoor-natural' ||
      archive.endingType === 're-abandoned' ||
      archive.challenges.includes('through-iron-door') ||
      archive.challenges.includes('old-collar');
    if (adoptedOrIndoor) {
      triggered.add('milestone:adoption-gate');
    }
    if (
      adoptedOrIndoor ||
      archive.highlights.some((h) => h.includes('听懂') && h.includes('人间话'))
    ) {
      triggered.add('milestone:language-lv3');
    }
    if ((archive.maxFamiliarity ?? 0) >= 85) {
      triggered.add('milestone:territory-master');
    }
    if (
      archive.months.some((m) => m.note.includes('稳窝')) ||
      archive.highlights.some((h) => h.includes('稳窝'))
    ) {
      triggered.add('milestone:steady-shelter');
    }
    if (
      archive.endingType === 'indoor-natural' ||
      archive.challenges.includes('white-beard')
    ) {
      triggered.add('milestone:final-day');
    }
    if (
      archive.highlights.some((h) => h.includes('前世') || h.includes('爪印')) ||
      archive.months.some((m) => m.note.includes('前世') || m.note.includes('旧爪印'))
    ) {
      triggered.add('milestone:legacy-echo');
    }

    // 领地回填（仅当旧档案或新版档案显式记录 visitedTerritories 时）
    if (Array.isArray(archive.visitedTerritories)) {
      for (const tid of archive.visitedTerritories) {
        if (CODEX_ENTRY_MAP[`territory:${tid}`]) {
          triggered.add(`territory:${tid}`);
        }
      }
    }

    // 档案附带的挑战徽章回填到成就
    for (const cid of archive.challenges) {
      if (!ACHIEVEMENT_MAP[cid]) continue;
      const prev = achievements[cid];
      achievements[cid] = {
        unlocked: true,
        unlockedAt: prev?.unlockedAt ?? now,
        firstRunId: prev?.unlocked ? (prev.firstRunId ?? null) : archive.id,
      };
    }

    for (const id of triggered) {
      const existing = codex[id];
      const wasUnlocked = Boolean(existing?.unlocked);
      const updated: CodexEntryState = {
        unlocked: true,
        unlockedAt: existing?.unlockedAt ?? now,
        count: (existing?.count ?? 0) + (isNewRun ? 1 : 0),
        firstRunId: wasUnlocked ? (existing?.firstRunId ?? null) : archive.id,
      };
      if (id.startsWith('breed:') || id.startsWith('ending:')) {
        updated.bestMonths = Math.max(existing?.bestMonths ?? 0, archive.survivedMonths);
      } else if (existing?.bestMonths !== undefined) {
        updated.bestMonths = existing.bestMonths;
      }
      if (
        id.startsWith('territory:') &&
        typeof archive.maxFamiliarity === 'number' &&
        (archive.visitedTerritories?.length ?? 0) <= 1
      ) {
        updated.maxFamiliarity = Math.max(existing?.maxFamiliarity ?? 0, archive.maxFamiliarity);
      } else if (existing?.maxFamiliarity !== undefined) {
        updated.maxFamiliarity = existing.maxFamiliarity;
      }
      codex[id] = updated;
    }

    if (isNewRun) {
      seenSet.add(archive.id);
    }
  }

  // 4. 先基于历史档案与旧挑战评估成就并同步 badge count（避免进行中的 activeSave 误计入 count）
  const hasHistoricalSource =
    archives.length > 0 || Object.keys(achievements).length > 0;
  const achFromHistory = evaluateAchievements({
    state: null,
    archives,
    codex,
    prevAchievements: achievements,
    runId: null,
    now,
  });

  const codexWithHistoryBadges = syncBadgesIntoCodex(codex, achFromHistory.achievements, {
    now,
    countRun: hasHistoricalSource,
    wasRunSeen: false,
  }).codex;

  // 5. 再对进行中的存档做只解锁、不加 count、不写入 seenRunIds 的合并
  let finalCodex = codexWithHistoryBadges;
  let finalAchievements = achFromHistory.achievements;
  const seenRunIds = Array.from(seenSet);

  if (isUsableActiveSave(safeInput.activeSave)) {
    const normalizedSave = normalizeGameState(safeInput.activeSave);
    const activeCodexRes = evaluateRunCodex(normalizedSave, finalCodex, {
      now,
      countRun: false,
      seenRunIds,
      death: normalizedSave.death,
    });
    const activeAchRes = evaluateAchievements({
      state: normalizedSave,
      archives,
      codex: activeCodexRes.codex,
      prevAchievements: finalAchievements,
      runId: normalizedSave.id,
      now,
    });
    finalCodex = syncBadgesIntoCodex(activeCodexRes.codex, activeAchRes.achievements, {
      runId: normalizedSave.id,
      countRun: false,
      now,
    }).codex;
    finalAchievements = activeAchRes.achievements;
  }

  // 6. 同步 12 项经典挑战徽章
  const syncedChallenges = syncChallengesFromAchievements(
    finalAchievements,
    sanitizedLegacyChallenges,
  );

  // 统计本次迁移实际产生的新增项（二次幂等调用应为 0）
  let newlyUnlockedCount = 0;
  for (const [id, entry] of Object.entries(finalCodex)) {
    if (entry?.unlocked && !initialCodex[id]?.unlocked) {
      newlyUnlockedCount += 1;
    }
  }
  for (const [id, ach] of Object.entries(finalAchievements)) {
    if (ach?.unlocked && !initialAchievements[id]?.unlocked) {
      newlyUnlockedCount += 1;
    }
  }
  const newlySeenRuns = Math.max(0, seenRunIds.length - initialSeenCount);
  const migratedCount = newlyUnlockedCount + newlySeenRuns;

  return {
    codex: finalCodex,
    achievements: finalAchievements,
    syncedChallenges,
    seenRunIds,
    migratedCount,
  };
}
