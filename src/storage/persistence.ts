import type {
  AchievementMap,
  AchievementStore,
  ChallengeMap,
  CodexProgressMap,
  CodexStore,
  GameState,
  LegacyEcho,
  LifeArchive,
} from '../types';
import type { LifeResult } from '../engine/finalize';
import { CHALLENGES } from '../data/challenges';
import { ACHIEVEMENT_MAP } from '../data/achievements';
import { CODEX_ENTRY_MAP } from '../data/codex';
import {
  evaluateAchievements,
  evaluateRunCodex,
  syncBadgesIntoCodex,
  syncChallengesFromAchievements,
} from '../engine/codex';
import { migrateLegacyData, normalizeArchive, normalizeGameState } from './migration';

export { normalizeArchive, normalizeGameState };

const KEY_ECHOES = 'stray_life_echoes_v1';
const KEY_ARCHIVES = 'stray_life_archives_v1';
const KEY_CHALLENGES = 'stray_life_challenges_v1';
const KEY_SAVE = 'stray_life_save_v1';
const KEY_MUTED = 'stray_life_muted_v1';
export const KEY_CODEX = 'stray_life_codex_v1';
export const KEY_ACHIEVEMENTS = 'stray_life_achievements_v1';

const MAX_ECHOES = 30;
const MAX_ARCHIVES = 50;

function hasStorage(): boolean {
  try {
    return typeof window !== 'undefined' && !!window.localStorage;
  } catch {
    return false;
  }
}

function readJSON<T>(key: string, fallback: T): T {
  if (!hasStorage()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 存储满或被禁用时静默降级，不影响游戏进行 */
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/* ------------------------------------------------------------------ */
/* 前世爪印                                                             */
/* ------------------------------------------------------------------ */

export function loadEchoes(): LegacyEcho[] {
  const list = readJSON<LegacyEcho[]>(KEY_ECHOES, []);
  return Array.isArray(list) ? list : [];
}

export function pushEcho(echo: LegacyEcho): LegacyEcho[] {
  const list = [echo, ...loadEchoes()].slice(0, MAX_ECHOES);
  writeJSON(KEY_ECHOES, list);
  return list;
}

export function findEchoFor(
  provinceCode: string,
  city: string,
  climateZone: string,
): LegacyEcho | null {
  const list = loadEchoes();
  if (list.length === 0) return null;
  const sameCity = list.filter((e) => e.city === city && e.provinceCode === provinceCode);
  if (sameCity.length > 0) return sameCity[0];
  const sameClimate = list.filter((e) => e.climateZone === climateZone);
  if (sameClimate.length > 0) return sameClimate[0];
  return null;
}

/* ------------------------------------------------------------------ */
/* 生命档案                                                             */
/* ------------------------------------------------------------------ */

export function loadArchives(): LifeArchive[] {
  const list = readJSON<unknown[]>(KEY_ARCHIVES, []);
  if (!Array.isArray(list)) return [];
  const normalized: LifeArchive[] = [];
  for (const item of list) {
    const entry = normalizeArchive(item);
    if (entry) normalized.push(entry);
  }
  return normalized;
}

export function pushArchive(archive: LifeArchive): LifeArchive[] {
  const list = [archive, ...loadArchives()].slice(0, MAX_ARCHIVES);
  writeJSON(KEY_ARCHIVES, list);
  return list;
}

/** 合并导入的档案：按 id 去重，已有档案保持原顺序 */
export function mergeArchives(incoming: LifeArchive[]): LifeArchive[] {
  const current = loadArchives();
  const seen = new Set(current.map((item) => item.id));
  const merged = [...current];
  for (const rawArchive of incoming) {
    const archive = normalizeArchive(rawArchive);
    if (!archive || seen.has(archive.id)) continue;
    seen.add(archive.id);
    merged.push(archive);
  }
  const list = merged.slice(0, MAX_ARCHIVES);
  writeJSON(KEY_ARCHIVES, list);
  return list;
}

/** 合并导入的爪印：按 id 去重 */
export function mergeEchoes(incoming: LegacyEcho[]): LegacyEcho[] {
  const current = loadEchoes();
  const seen = new Set(current.map((item) => item.id));
  const merged = [...current];
  for (const echo of incoming) {
    if (!echo || seen.has(echo.id)) continue;
    seen.add(echo.id);
    merged.push(echo);
  }
  const list = merged.slice(0, MAX_ECHOES);
  writeJSON(KEY_ECHOES, list);
  return list;
}

/** 合并导入的徽章：只增不减，时间戳沿用导入值 */
export function mergeChallenges(incoming: ChallengeMap): ChallengeMap {
  const current = loadChallenges();
  let changed = false;
  for (const challenge of CHALLENGES) {
    const item = incoming[challenge.id];
    if (item?.unlocked && !current[challenge.id]?.unlocked) {
      current[challenge.id] = { unlocked: true, unlockedAt: item.unlockedAt ?? null };
      changed = true;
    }
  }
  if (changed) writeJSON(KEY_CHALLENGES, current);
  return current;
}

/* ------------------------------------------------------------------ */
/* 命运见证录                                                           */
/* ------------------------------------------------------------------ */

export function loadChallenges(): ChallengeMap {
  const stored = readJSON<ChallengeMap>(KEY_CHALLENGES, {});
  const map: ChallengeMap = {};
  for (const challenge of CHALLENGES) {
    const existing = stored?.[challenge.id];
    map[challenge.id] = existing?.unlocked
      ? { unlocked: true, unlockedAt: existing.unlockedAt ?? null }
      : { unlocked: false, unlockedAt: null };
  }
  return map;
}

export function unlockChallenges(ids: string[]): ChallengeMap {
  const current = loadChallenges();
  const now = new Date().toISOString();
  let changed = false;
  for (const id of ids) {
    if (current[id] && !current[id].unlocked) {
      current[id] = { unlocked: true, unlockedAt: now };
      changed = true;
    }
  }
  if (changed) writeJSON(KEY_CHALLENGES, current);
  return current;
}

export function countCompletedLives(): number {
  return loadArchives().length;
}

export function countSiblingsSeen(): number {
  return loadArchives().reduce((sum, a) => sum + (a.siblings?.length ?? 0), 0);
}

/* ------------------------------------------------------------------ */
/* 存档                                                                 */
/* ------------------------------------------------------------------ */

export function saveGame(state: GameState): void {
  writeJSON(KEY_SAVE, state);
}

export function loadGame(): GameState | null {
  const state = readJSON<GameState | null>(KEY_SAVE, null);
  if (!state || typeof state !== 'object') return null;
  if (!state.id || !state.breedId || !state.stats) return null;
  return normalizeGameState(state);
}

export function clearGame(): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.removeItem(KEY_SAVE);
  } catch {
    /* noop */
  }
}

/** 仅在本地没有进行中的存档时恢复，避免导入覆盖当前这一局 */
export function restoreGameIfEmpty(state: GameState): boolean {
  if (loadGame()) return false;
  writeJSON(KEY_SAVE, normalizeGameState(state));
  return true;
}

/* ------------------------------------------------------------------ */
/* V3 图鉴与体系成就存储                                                 */
/* ------------------------------------------------------------------ */

function parseRawCodexStore(raw: unknown): CodexStore | null {
  if (!isRecord(raw) || raw.version !== 1 || !isRecord(raw.entries)) return null;
  const entries: CodexProgressMap = {};
  for (const [id, value] of Object.entries(raw.entries)) {
    if (!CODEX_ENTRY_MAP[id] || !isRecord(value)) continue;
    entries[id] = {
      unlocked: Boolean(value.unlocked),
      unlockedAt: typeof value.unlockedAt === 'string' ? value.unlockedAt : null,
      count:
        typeof value.count === 'number' && Number.isFinite(value.count) && value.count >= 0
          ? Math.floor(value.count)
          : 0,
      ...(value.firstRunId !== undefined
        ? { firstRunId: typeof value.firstRunId === 'string' ? value.firstRunId : null }
        : {}),
      ...(typeof value.bestMonths === 'number' && Number.isFinite(value.bestMonths)
        ? { bestMonths: value.bestMonths }
        : {}),
      ...(typeof value.maxFamiliarity === 'number' && Number.isFinite(value.maxFamiliarity)
        ? { maxFamiliarity: value.maxFamiliarity }
        : {}),
    };
  }
  const seenRunIds = Array.isArray(raw.seenRunIds)
    ? Array.from(
        new Set(raw.seenRunIds.filter((id): id is string => typeof id === 'string' && id.length > 0)),
      )
    : [];
  return { version: 1, entries, seenRunIds };
}

function parseRawAchievements(raw: unknown): AchievementMap | null {
  if (!isRecord(raw)) return null;
  const source =
    'entries' in raw && isRecord(raw.entries) && !ACHIEVEMENT_MAP['entries'] ? raw.entries : raw;
  const map: AchievementMap = {};
  for (const [id, value] of Object.entries(source)) {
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

function needsMigration(
  rawCodex: CodexStore | null,
  rawAch: AchievementMap | null,
  archives: LifeArchive[],
  legacyChallenges: ChallengeMap,
  activeSave: GameState | null,
): boolean {
  if (!rawCodex || !rawAch) return true;
  const seenSet = new Set(rawCodex.seenRunIds);
  if (archives.some((archive) => !seenSet.has(archive.id))) return true;
  for (const challenge of CHALLENGES) {
    if (legacyChallenges[challenge.id]?.unlocked) {
      if (!rawAch[challenge.id]?.unlocked || !rawCodex.entries[`badge:${challenge.id}`]?.unlocked) {
        return true;
      }
    }
  }
  if (
    activeSave &&
    CODEX_ENTRY_MAP[`breed:${activeSave.breedId}`] &&
    !rawCodex.entries[`breed:${activeSave.breedId}`]?.unlocked
  ) {
    return true;
  }
  return false;
}

function ensureMigratedStores(): {
  codexStore: CodexStore;
  achievements: AchievementMap;
} {
  const rawCodexRaw = readJSON<unknown>(KEY_CODEX, null);
  const rawAchRaw = readJSON<unknown>(KEY_ACHIEVEMENTS, null);
  const rawCodex = parseRawCodexStore(rawCodexRaw);
  const rawAch = parseRawAchievements(rawAchRaw);
  const archives = loadArchives();
  const legacyChallenges = loadChallenges();
  const activeSave = loadGame();

  if (!needsMigration(rawCodex, rawAch, archives, legacyChallenges, activeSave)) {
    return {
      codexStore: rawCodex as CodexStore,
      achievements: rawAch as AchievementMap,
    };
  }

  const migrated = migrateLegacyData({
    existingCodex: rawCodexRaw,
    existingAchievements: rawAchRaw,
    legacyChallenges,
    archives,
    activeSave,
  });

  const codexStore: CodexStore = {
    version: 1,
    entries: migrated.codex,
    seenRunIds: migrated.seenRunIds,
  };

  if (
    hasStorage() &&
    (migrated.migratedCount > 0 ||
      rawCodexRaw !== null ||
      rawAchRaw !== null ||
      archives.length > 0 ||
      activeSave !== null)
  ) {
    writeJSON(KEY_CODEX, codexStore);
    const achStore: AchievementStore = { version: 1, entries: migrated.achievements };
    writeJSON(KEY_ACHIEVEMENTS, achStore);
    if (migrated.migratedCount > 0) {
      writeJSON(KEY_CHALLENGES, migrated.syncedChallenges);
    }
  }

  return { codexStore, achievements: migrated.achievements };
}

export function loadCodexStore(): CodexStore {
  return ensureMigratedStores().codexStore;
}

export function saveCodexStore(store: CodexStore): void {
  const seenRunIds = Array.from(
    new Set((store.seenRunIds ?? []).filter((id): id is string => typeof id === 'string' && id.length > 0)),
  );
  const entries: CodexProgressMap = {};
  for (const [id, value] of Object.entries(store.entries ?? {})) {
    if (CODEX_ENTRY_MAP[id] && value) {
      entries[id] = { ...value };
    }
  }
  writeJSON(KEY_CODEX, { version: 1, entries, seenRunIds } satisfies CodexStore);
}

export function loadCodex(): CodexProgressMap {
  return loadCodexStore().entries;
}

export function loadAchievements(): AchievementMap {
  return ensureMigratedStores().achievements;
}

export function saveAchievements(map: AchievementMap): void {
  const entries: AchievementMap = {};
  for (const [id, value] of Object.entries(map ?? {})) {
    if (ACHIEVEMENT_MAP[id] && value?.unlocked) {
      entries[id] = { ...value };
    }
  }
  writeJSON(KEY_ACHIEVEMENTS, { version: 1, entries } satisfies AchievementStore);
}

/** 局内只解锁同步（不递增 count、不写入 seenRunIds） */
export function syncRunProgress(state: GameState): {
  codex: CodexProgressMap;
  achievements: AchievementMap;
  challenges: ChallengeMap;
} {
  const now = new Date().toISOString();
  const codexStore = loadCodexStore();
  const prevAchievements = loadAchievements();
  const archives = loadArchives();

  const codexStep1 = evaluateRunCodex(state, codexStore.entries, {
    now,
    countRun: false,
    seenRunIds: codexStore.seenRunIds,
    death: state.death,
  });

  const achResult = evaluateAchievements({
    state,
    archives,
    codex: codexStep1.codex,
    prevAchievements,
    runId: state.id,
    now,
  });

  const badgeSynced = syncBadgesIntoCodex(codexStep1.codex, achResult.achievements, {
    runId: state.id,
    countRun: false,
    now,
  });

  const prevChallenges = loadChallenges();
  const syncedChallenges = syncChallengesFromAchievements(achResult.achievements, prevChallenges);

  saveCodexStore({
    version: 1,
    entries: badgeSynced.codex,
    seenRunIds: codexStore.seenRunIds,
  });
  saveAchievements(achResult.achievements);
  if (
    CHALLENGES.some(
      (c) => Boolean(syncedChallenges[c.id]?.unlocked) !== Boolean(prevChallenges[c.id]?.unlocked),
    )
  ) {
    writeJSON(KEY_CHALLENGES, syncedChallenges);
  }

  return {
    codex: badgeSynced.codex,
    achievements: achResult.achievements,
    challenges: syncedChallenges,
  };
}

/** 终局收口持久化：写入档案、爪印、挑战、图鉴（含 seenRunIds）、成就并清理进行中存档 */
export function finalizeRunPersistence(
  _state: GameState,
  result: LifeResult,
): {
  archives: LifeArchive[];
  echoes: LegacyEcho[];
  challenges: ChallengeMap;
  codex: CodexProgressMap;
  achievements: AchievementMap;
  seenRunIds: string[];
} {
  const existingArchives = loadArchives();
  const archives = existingArchives.some((item) => item.id === result.archive.id)
    ? existingArchives
    : pushArchive(result.archive);

  const existingEchoes = loadEchoes();
  const echoes = existingEchoes.some((item) => item.id === result.echo.id)
    ? existingEchoes
    : pushEcho(result.echo);

  const prevChallenges = loadChallenges();
  const challenges = syncChallengesFromAchievements(result.achievements, prevChallenges);
  const now = new Date().toISOString();
  for (const id of result.unlockedChallengeIds) {
    if (challenges[id] && !challenges[id].unlocked) {
      challenges[id] = { unlocked: true, unlockedAt: now };
    }
  }
  writeJSON(KEY_CHALLENGES, challenges);

  saveCodexStore({
    version: 1,
    entries: result.codex,
    seenRunIds: result.seenRunIds,
  });
  saveAchievements(result.achievements);
  clearGame();

  return {
    archives,
    echoes,
    challenges,
    codex: result.codex,
    achievements: result.achievements,
    seenRunIds: result.seenRunIds,
  };
}

/* ------------------------------------------------------------------ */
/* 静音偏好                                                             */
/* ------------------------------------------------------------------ */

export function loadMuted(): boolean {
  return readJSON<boolean>(KEY_MUTED, false);
}

export function saveMuted(muted: boolean): void {
  writeJSON(KEY_MUTED, muted);
}
