import type {
  AchievementMap,
  ChallengeMap,
  CodexEntryState,
  CodexProgressMap,
  CodexStore,
  GameState,
  LegacyEcho,
  LifeArchive,
} from '../types';
import { CHALLENGES } from '../data/challenges';
import { ACHIEVEMENT_MAP } from '../data/achievements';
import { CODEX_ENTRY_MAP } from '../data/codex';
import { migrateLegacyData } from './migration';
import {
  loadAchievements,
  loadArchives,
  loadChallenges,
  loadCodexStore,
  loadEchoes,
  loadGame,
  mergeArchives,
  mergeChallenges,
  mergeEchoes,
  restoreGameIfEmpty,
  saveAchievements,
  saveCodexStore,
} from './persistence';

/**
 * 便携存档：把「档案 / 前世爪印 / 命运见证录 / 图鉴与成就」打包成一个 JSON 文件。
 *
 * 背景：浏览器对 file:// 页面按文件路径隔离 LocalStorage，移动或改名 index.html
 * 后会读不到旧数据，不同设备之间也无法共享。Web 端没有任何 API 能跨这种隔离
 * 自动同步，因此提供显式的导出 / 导入，作为可靠的迁移手段。
 */

const FORMAT = 'the-names-you-gave-me';
const VERSION = 1;

export interface PortableSnapshot {
  format: typeof FORMAT;
  version: typeof VERSION;
  exportedAt: string;
  archives: LifeArchive[];
  echoes: LegacyEcho[];
  challenges: ChallengeMap;
  /** 进行中的这一局（可选） */
  save: GameState | null;
  /** V3 图鉴进度（可选，向后兼容旧版 v1 备份） */
  codex?: CodexStore | CodexProgressMap;
  /** V3 体系成就（可选，向后兼容旧版 v1 备份） */
  achievements?: AchievementMap;
}

export interface ImportResult {
  archives: number;
  echoes: number;
  badges: number;
  /** 是否恢复了进行中的存档（仅当本地没有存档时） */
  restoredRun: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function earlierIso(a: string | null | undefined, b: string | null | undefined): string | null {
  if (!a) return b ?? null;
  if (!b) return a;
  return a <= b ? a : b;
}

function isArchive(value: unknown): value is LifeArchive {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.breedId === 'string' &&
    typeof value.survivedMonths === 'number' &&
    typeof value.endingType === 'string' &&
    typeof value.epitaph === 'string' &&
    Array.isArray(value.months) &&
    Array.isArray(value.names) &&
    Array.isArray(value.siblings)
  );
}

function isEcho(value: unknown): value is LegacyEcho {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.city === 'string' &&
    typeof value.provinceCode === 'string' &&
    typeof value.displayName === 'string' &&
    typeof value.boonType === 'string'
  );
}

function isGameState(value: unknown): value is GameState {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.breedId === 'string' &&
    typeof value.phase === 'string' &&
    typeof value.ageMonths === 'number' &&
    isRecord(value.stats) &&
    typeof (value.stats as Record<string, unknown>).health === 'number'
  );
}

function sanitizeChallenges(value: unknown): ChallengeMap {
  const map: ChallengeMap = {};
  if (!isRecord(value)) return map;
  for (const challenge of CHALLENGES) {
    const item = value[challenge.id];
    if (isRecord(item) && item.unlocked === true) {
      map[challenge.id] = {
        unlocked: true,
        unlockedAt: typeof item.unlockedAt === 'string' ? item.unlockedAt : null,
      };
    }
  }
  return map;
}

function sanitizeCodexEntries(raw: Record<string, unknown>): CodexProgressMap {
  const entries: CodexProgressMap = {};
  for (const [id, value] of Object.entries(raw)) {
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
  return entries;
}

function sanitizeCodexSnapshot(value: unknown): CodexStore | CodexProgressMap | undefined {
  if (!isRecord(value)) return undefined;
  if ('entries' in value && isRecord(value.entries) && !CODEX_ENTRY_MAP['entries']) {
    const seenRunIds = Array.isArray(value.seenRunIds)
      ? Array.from(
          new Set(
            value.seenRunIds.filter((id): id is string => typeof id === 'string' && id.length > 0),
          ),
        )
      : [];
    return {
      version: 1,
      entries: sanitizeCodexEntries(value.entries),
      seenRunIds,
    };
  }
  return sanitizeCodexEntries(value);
}

function sanitizeAchievementsSnapshot(value: unknown): AchievementMap | undefined {
  if (!isRecord(value)) return undefined;
  const source =
    'entries' in value && isRecord(value.entries) && !ACHIEVEMENT_MAP['entries']
      ? value.entries
      : value;
  const map: AchievementMap = {};
  for (const [id, item] of Object.entries(source)) {
    if (!ACHIEVEMENT_MAP[id] || !isRecord(item) || item.unlocked !== true) continue;
    map[id] = {
      unlocked: true,
      unlockedAt: typeof item.unlockedAt === 'string' ? item.unlockedAt : null,
      ...(item.firstRunId !== undefined
        ? { firstRunId: typeof item.firstRunId === 'string' ? item.firstRunId : null }
        : {}),
    };
  }
  return map;
}

function mergeCodexStores(
  localStore: CodexStore,
  incoming: CodexStore | CodexProgressMap | undefined,
  unseenArchives: LifeArchive[],
  unseenCodex: CodexProgressMap,
): CodexStore {
  if (!incoming) return localStore;
  const incomingEntries =
    'entries' in incoming && isRecord(incoming.entries) && !CODEX_ENTRY_MAP['entries']
      ? incoming.entries
      : (incoming as CodexProgressMap);
  const incomingSeen =
    'seenRunIds' in incoming && Array.isArray(incoming.seenRunIds) ? incoming.seenRunIds : [];

  const localEmpty =
    localStore.seenRunIds.length === 0 &&
    Object.keys(localStore.entries).length === 0 &&
    incomingSeen.length > 0;
  if (localEmpty) {
    return {
      version: 1,
      entries: { ...incomingEntries },
      seenRunIds: [...incomingSeen],
    };
  }

  const unseenArchiveIds = new Set(unseenArchives.map((a) => a.id));
  const mergedSeen = new Set(localStore.seenRunIds);
  for (const id of incomingSeen) {
    if (!unseenArchiveIds.has(id)) {
      mergedSeen.add(id);
    }
  }

  const entries: CodexProgressMap = { ...localStore.entries };
  for (const [id, inc] of Object.entries(incomingEntries)) {
    if (!CODEX_ENTRY_MAP[id] || !inc) continue;
    const prev = entries[id];
    if (!prev || !prev.unlocked) {
      if (inc.unlocked) {
        // 仅扣除将在后续 migrateLegacyData 中按 unseenArchives 补计的次数，完整保留超出 50 条被裁剪档案的历史 count
        entries[id] = {
          unlocked: true,
          unlockedAt: inc.unlockedAt ?? null,
          count: Math.max(0, inc.count - (unseenCodex[id]?.count ?? 0)),
          ...(inc.firstRunId !== undefined ? { firstRunId: inc.firstRunId } : {}),
          ...(inc.bestMonths !== undefined ? { bestMonths: inc.bestMonths } : {}),
          ...(inc.maxFamiliarity !== undefined ? { maxFamiliarity: inc.maxFamiliarity } : {}),
        };
      }
      continue;
    }

    entries[id] = {
      ...prev,
      unlocked: true,
      unlockedAt: earlierIso(prev.unlockedAt, inc.unlockedAt),
      ...(prev.bestMonths !== undefined || inc.bestMonths !== undefined
        ? { bestMonths: Math.max(prev.bestMonths ?? 0, inc.bestMonths ?? 0) }
        : {}),
      ...(prev.maxFamiliarity !== undefined || inc.maxFamiliarity !== undefined
        ? { maxFamiliarity: Math.max(prev.maxFamiliarity ?? 0, inc.maxFamiliarity ?? 0) }
        : {}),
    };
  }

  return {
    version: 1,
    entries,
    seenRunIds: Array.from(mergedSeen),
  };
}

function mergeAchievementMaps(
  localMap: AchievementMap,
  incoming: AchievementMap | undefined,
): AchievementMap {
  if (!incoming) return localMap;
  const merged: AchievementMap = { ...localMap };
  for (const [id, inc] of Object.entries(incoming)) {
    if (!ACHIEVEMENT_MAP[id] || !inc?.unlocked) continue;
    const prev = merged[id];
    merged[id] = {
      unlocked: true,
      unlockedAt: earlierIso(prev?.unlockedAt, inc.unlockedAt),
      firstRunId: prev?.unlocked ? (prev.firstRunId ?? null) : (inc.firstRunId ?? null),
    };
  }
  return merged;
}

/** 读取当前浏览器里的全部持久数据 */
export function buildSnapshot(): PortableSnapshot {
  return {
    format: FORMAT,
    version: VERSION,
    exportedAt: new Date().toISOString(),
    archives: loadArchives(),
    echoes: loadEchoes(),
    challenges: loadChallenges(),
    save: loadGame(),
    codex: loadCodexStore(),
    achievements: loadAchievements(),
  };
}

export function snapshotToJSON(snapshot: PortableSnapshot = buildSnapshot()): string {
  return JSON.stringify(snapshot, null, 2);
}

/** 解析并校验存档文本；格式不符会抛出可读错误 */
export function parseSnapshot(raw: string): PortableSnapshot {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error('不是有效的 JSON 文件');
  }
  if (!isRecord(data) || data.format !== FORMAT || data.version !== VERSION) {
    throw new Error('不是《人间曾叫我》的存档文件');
  }
  const codex = sanitizeCodexSnapshot(data.codex);
  const achievements = sanitizeAchievementsSnapshot(data.achievements);
  return {
    format: FORMAT,
    version: VERSION,
    exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : new Date().toISOString(),
    archives: Array.isArray(data.archives) ? data.archives.filter(isArchive) : [],
    echoes: Array.isArray(data.echoes) ? data.echoes.filter(isEcho) : [],
    challenges: sanitizeChallenges(data.challenges),
    save: isGameState(data.save) ? data.save : null,
    ...(codex !== undefined ? { codex } : {}),
    ...(achievements !== undefined ? { achievements } : {}),
  };
}

/** 把存档合并进当前浏览器（只增不减，按 id 去重，并无损回填图鉴与成就） */
export function applySnapshot(snapshot: PortableSnapshot): ImportResult {
  const archives = snapshot.archives.filter(isArchive);
  const echoes = snapshot.echoes.filter(isEcho);
  const localCodexBefore = loadCodexStore();
  const localAchievementsBefore = loadAchievements();

  const mergedArchives = mergeArchives(archives);
  mergeEchoes(echoes);
  mergeChallenges(snapshot.challenges);
  const restoredRun = isGameState(snapshot.save) ? restoreGameIfEmpty(snapshot.save) : false;

  const unseenArchives = mergedArchives.filter(
    (a) => !localCodexBefore.seenRunIds.includes(a.id),
  );
  const unseenCodex =
    unseenArchives.length > 0 ? migrateLegacyData({ archives: unseenArchives }).codex : {};
  const mergedCodex = mergeCodexStores(
    localCodexBefore,
    snapshot.codex,
    unseenArchives,
    unseenCodex,
  );
  const mergedAchievements = mergeAchievementMaps(localAchievementsBefore, snapshot.achievements);

  // 注意：activeSave 必须取 loadGame()（而非 snapshot.save），避免本地已有进行中存档时误解锁未应用的外部存档
  const migrated = migrateLegacyData({
    existingCodex: mergedCodex,
    existingAchievements: mergedAchievements,
    legacyChallenges: loadChallenges(),
    archives: mergedArchives,
    activeSave: loadGame(),
  });

  saveCodexStore({
    version: 1,
    entries: migrated.codex,
    seenRunIds: migrated.seenRunIds,
  });
  saveAchievements(migrated.achievements);
  mergeChallenges(migrated.syncedChallenges);

  return {
    archives: archives.length,
    echoes: echoes.length,
    badges: Object.values(snapshot.challenges).filter((item) => item?.unlocked).length,
    restoredRun,
  };
}

function stamp(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
}

/** 触发浏览器下载（file:// 下同样可用） */
export function downloadSnapshot(): string {
  const filename = `人间曾叫我-存档-${stamp()}.json`;
  const blob = new Blob([snapshotToJSON()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return filename;
}

/** 读取用户选择的 JSON 文件并合并，返回导入数量 */
export async function importSnapshotFile(file: File): Promise<ImportResult> {
  const text = await file.text();
  return applySnapshot(parseSnapshot(text));
}
