import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { ChallengeMap, GameState, LegacyEcho, LifeArchive } from '../src/types';
import { createBirthState } from '../src/engine/birth';
import { finalizeLife } from '../src/engine/finalize';
import { killState } from '../src/engine/state';
import { migrateLegacyData, normalizeArchive, normalizeGameState } from '../src/storage/migration';
import {
  KEY_ACHIEVEMENTS,
  KEY_CODEX,
  finalizeRunPersistence,
  loadAchievements,
  loadArchives,
  loadChallenges,
  loadCodex,
  loadCodexStore,
  loadGame,
  saveGame,
  syncRunProgress,
} from '../src/storage/persistence';
import { applySnapshot, importSnapshotFile, parseSnapshot } from '../src/storage/portable';

class MemoryStorage {
  private map = new Map<string, string>();

  getItem(key: string): string | null {
    return this.map.has(key) ? (this.map.get(key) as string) : null;
  }

  setItem(key: string, value: string): void {
    this.map.set(key, String(value));
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }

  clear(): void {
    this.map.clear();
  }
}

const storage = new MemoryStorage();

const KEY_ARCHIVES = 'stray_life_archives_v1';
const KEY_CHALLENGES = 'stray_life_challenges_v1';
const KEY_SAVE = 'stray_life_save_v1';

function legacyArchive(overrides: Partial<LifeArchive> = {}): LifeArchive {
  return {
    id: 'legacy-life-1',
    breedId: 'cat-orange',
    breedName: '橘猫',
    species: 'cat',
    provinceName: '北京市',
    city: '北京城区',
    urban: 'metro-core',
    bornAt: '2026 年',
    diedAt: '2029 年 4 月',
    survivedMonths: 38,
    avgWildLifeMonths: 30,
    endingType: 'indoor-natural',
    cause: '在熟悉的屋檐下睡着了',
    names: [
      { id: 'n1', name: '胖橘', giver: '保安', ageMonths: 5, year: 2026, month: 8, city: '北京城区' },
      { id: 'n2', name: '橘座', giver: '家人', ageMonths: 14, year: 2027, month: 5, city: '北京城区', isTrueName: true },
    ],
    months: [
      { ageMonths: 6, year: 2026, month: 9, phase: 'stray', mood: 65, health: 80, kind: 'milestone', note: '筑起了遮风稳窝' },
      { ageMonths: 10, year: 2027, month: 1, phase: 'stray', mood: 72, health: 78, kind: 'boon', note: '成为高校编制猫' },
    ],
    siblings: [],
    challenges: ['spring-festival', 'campus-cat', 'through-iron-door', 'white-beard'],
    texture: 'warm-brick',
    hex: '#E9B872',
    trueName: '橘座',
    epitaph: '被认真记住过。',
    highlights: ['10 月龄 · 成为高校编制猫'],
    ...overrides,
  };
}

function legacyEcho(overrides: Partial<LegacyEcho> = {}): LegacyEcho {
  return {
    id: 'echo-legacy-1',
    provinceCode: 'BJ',
    city: '北京城区',
    climateZone: 'cold-temperate',
    species: 'cat',
    displayName: '橘座',
    survivedMonths: 38,
    endingType: 'indoor-natural',
    boonType: 'feeding-spot',
    epitaph: '被认真记住过。',
    ...overrides,
  };
}

beforeAll(() => {
  Object.defineProperty(globalThis, 'window', {
    value: { localStorage: storage },
    configurable: true,
    writable: true,
  });
});

afterAll(() => {
  Object.defineProperty(globalThis, 'window', { value: undefined, configurable: true });
});

beforeEach(() => {
  storage.clear();
});

describe('V3 无损迁移与幂等性（migrateLegacyData）', () => {
  it('旧版 ChallengeMap 与 LifeArchive[] 无损回填图鉴/成就，保留最早 unlockedAt 且二次迁移幂等', () => {
    const legacyChallenges: ChallengeMap = {
      'spring-festival': { unlocked: true, unlockedAt: '2026-02-01T10:00:00.000Z' },
      'campus-cat': { unlocked: true, unlockedAt: '2026-03-15T12:30:00.000Z' },
    };
    const archives = [legacyArchive()];
    const now = '2026-12-15T00:00:00.000Z';

    const first = migrateLegacyData({
      legacyChallenges,
      archives,
      now,
    });

    expect(first.seenRunIds).toEqual(['legacy-life-1']);
    expect(first.migratedCount).toBeGreaterThan(0);

    // 保留旧徽章最早时间戳并双向同步至 achievements 与 badge:*
    expect(first.achievements['spring-festival']).toMatchObject({
      unlocked: true,
      unlockedAt: '2026-02-01T10:00:00.000Z',
    });
    expect(first.achievements['campus-cat']).toMatchObject({
      unlocked: true,
      unlockedAt: '2026-03-15T12:30:00.000Z',
    });
    expect(first.codex['badge:spring-festival']).toMatchObject({
      unlocked: true,
      unlockedAt: '2026-02-01T10:00:00.000Z',
      count: 1,
    });

    // 从旧档案无损推导品种、结局、轨迹、里程碑与生涯成就
    expect(first.codex['breed:cat-orange']).toMatchObject({ unlocked: true, count: 1, bestMonths: 38 });
    expect(first.codex['ending:indoor-natural']).toMatchObject({ unlocked: true, count: 1, bestMonths: 38 });
    expect(first.codex['ending:traj-campus-cat']?.unlocked).toBe(true);
    expect(first.codex['milestone:age-6']?.unlocked).toBe(true);
    expect(first.codex['milestone:age-36']?.unlocked).toBe(true);
    expect(first.codex['milestone:first-name']?.unlocked).toBe(true);
    expect(first.codex['milestone:steady-shelter']?.unlocked).toBe(true);
    expect(first.codex['milestone:adoption-gate']?.unlocked).toBe(true);
    expect(first.codex['milestone:language-lv3']?.unlocked).toBe(true);
    expect(first.codex['milestone:final-day']?.unlocked).toBe(true);
    expect(first.achievements['first-life']?.unlocked).toBe(true);
    expect(first.syncedChallenges['through-iron-door']?.unlocked).toBe(true);
    expect(first.syncedChallenges['white-beard']?.unlocked).toBe(true);

    // 再次调用 migrateLegacyData 必须 100% 幂等（migratedCount=0、count 不递增、seenRunIds 不重复）
    const second = migrateLegacyData({
      existingCodex: { version: 1, entries: first.codex, seenRunIds: first.seenRunIds },
      existingAchievements: first.achievements,
      legacyChallenges: first.syncedChallenges,
      archives,
      now: '2026-12-20T00:00:00.000Z',
    });

    expect(second.migratedCount).toBe(0);
    expect(second.seenRunIds).toEqual(['legacy-life-1']);
    expect(second.codex['breed:cat-orange'].count).toBe(1);
    expect(second.codex['ending:indoor-natural'].count).toBe(1);
    expect(second.codex['badge:spring-festival'].count).toBe(1);
    expect(second.achievements['spring-festival'].unlockedAt).toBe('2026-02-01T10:00:00.000Z');
  });

  it('localStorage 仅含旧版 archives/challenges 时，loadCodex/loadAchievements 自动迁移并落盘', () => {
    storage.setItem(KEY_ARCHIVES, JSON.stringify([legacyArchive()]));
    storage.setItem(
      KEY_CHALLENGES,
      JSON.stringify({
        'spring-festival': { unlocked: true, unlockedAt: '2026-02-01T00:00:00.000Z' },
      }),
    );

    expect(storage.getItem(KEY_CODEX)).toBeNull();
    expect(storage.getItem(KEY_ACHIEVEMENTS)).toBeNull();

    const codex = loadCodex();
    const achievements = loadAchievements();
    expect(codex['breed:cat-orange']?.unlocked).toBe(true);
    expect(codex['badge:spring-festival']?.unlocked).toBe(true);
    expect(achievements['first-life']?.unlocked).toBe(true);
    expect(storage.getItem(KEY_CODEX)).not.toBeNull();
    expect(storage.getItem(KEY_ACHIEVEMENTS)).not.toBeNull();
  });
});

describe('异常、损坏、未知 ID 与重复档案容错', () => {
  it('空值/非法类型、缺字段损坏档案、未知 ID 与重复 archive.id 不抛错且不膨胀计数', () => {
    expect(() =>
      migrateLegacyData({
        existingCodex: ['broken'] as unknown,
        existingAchievements: null,
        legacyChallenges: 'invalid',
        archives: { bad: true } as unknown,
        seenRunIds: 123 as unknown,
        activeSave: null,
      }),
    ).not.toThrow();

    expect(normalizeArchive(null)).toBeNull();
    expect(normalizeArchive({ id: 'missing-breed' })).toBeNull();

    const partialArchive = {
      id: 'dup-arch-1',
      breedId: 'dog-tugou',
      survivedMonths: 14,
      endingType: 'unknown-ending',
      // 故意缺失 names / months / siblings / challenges / highlights
    };

    const result = migrateLegacyData({
      existingCodex: {
        version: 1,
        entries: {
          'breed:deleted': { unlocked: true, unlockedAt: '2026-01-01T00:00:00.000Z', count: 5 },
          'territory:mars': { unlocked: true, unlockedAt: null, count: 2 },
          'breed:dog-tugou': { unlocked: true, unlockedAt: '2026-01-02T00:00:00.000Z', count: 1 },
        },
        seenRunIds: ['dup-arch-1', 'dup-arch-1', '', 42 as unknown as string],
      },
      existingAchievements: {
        'not-a-challenge': { unlocked: true, unlockedAt: '2026-01-01T00:00:00.000Z' },
        'first-life': { unlocked: true, unlockedAt: '2026-01-03T00:00:00.000Z' },
      },
      legacyChallenges: {
        'not-a-challenge': { unlocked: true, unlockedAt: '2026-01-01T00:00:00.000Z' },
      },
      archives: [
        partialArchive,
        { ...partialArchive }, // 批内重复 ID
        { id: '', breedId: 'cat-lihua' }, // 无效条目
        { id: 'only-id' }, // 缺少 breedId
      ],
    });

    expect(result.codex['breed:deleted']).toBeUndefined();
    expect(result.codex['territory:mars']).toBeUndefined();
    expect(result.achievements['not-a-challenge']).toBeUndefined();
    expect(result.syncedChallenges['not-a-challenge']).toBeUndefined();

    // dup-arch-1 已在 seenRunIds 中，即使批次内重复出现 2 次，count 仍保持 1
    expect(result.seenRunIds).toEqual(['dup-arch-1']);
    expect(result.codex['breed:dog-tugou'].count).toBe(1);
    expect(result.codex['ending:stray-natural']?.unlocked).toBe(true);
  });
});

describe('旧版 GameState 规范化、局内同步与终局结算增量', () => {
  it('normalizeGameState 从旧存档补全 visitedTerritories / maxFamiliarity / unlockedPerkIds', () => {
    const base = createBirthState(77, { breedId: 'cat-calico', provinceCode: 'SH', city: '上海城区' });
    const legacySave = {
      ...base,
      territory: 'wet-market',
      territoryFamiliarity: 68,
      territoryPerks: {
        campus: ['campus-feeding'],
        'wet-market': ['market-stall-scrap'],
      },
    } as Record<string, unknown>;
    delete legacySave.visitedTerritories;
    delete legacySave.maxFamiliarity;
    delete legacySave.unlockedPerkIds;
    delete legacySave.pendingMicroEventId;
    delete legacySave.dayActionEffects;

    const normalized = normalizeGameState(legacySave as unknown as GameState);
    expect(normalized.visitedTerritories).toEqual(expect.arrayContaining(['wet-market', 'campus']));
    expect(normalized.visitedTerritories).toHaveLength(2);
    expect(normalized.maxFamiliarity).toBe(68);
    expect(normalized.unlockedPerkIds).toEqual(
      expect.arrayContaining(['campus-feeding', 'market-stall-scrap']),
    );
    expect(normalized.unlockedPerkIds).toHaveLength(2);
    expect(normalized.pendingMicroEventId).toBeNull();
    expect(normalized.dayActionEffects).toEqual([]);

    // 通过 localStorage KEY_SAVE 读取旧存档时，loadGame() 同样自动完成规范化补全
    storage.setItem(KEY_SAVE, JSON.stringify(legacySave));
    const loadedFromStorage = loadGame();
    expect(loadedFromStorage?.visitedTerritories).toEqual(
      expect.arrayContaining(['wet-market', 'campus']),
    );
    expect(loadedFromStorage?.maxFamiliarity).toBe(68);
    expect(loadedFromStorage?.unlockedPerkIds).toEqual(
      expect.arrayContaining(['campus-feeding', 'market-stall-scrap']),
    );
  });

  it('syncRunProgress 仅解锁不加 count，终局 finalizeLife + finalizeRunPersistence 精确统计单局增量', () => {
    // 第一局：先局内同步，再死亡结算
    const run1Base = createBirthState(202, {
      species: 'cat',
      breedId: 'cat-lihua',
      provinceCode: 'BJ',
      city: '北京城区',
    });
    const run1Mid: GameState = {
      ...run1Base,
      id: 'run-flow-1',
      phase: 'stray',
      territory: 'campus',
      visitedTerritories: ['old-compound', 'campus'],
      territoryFamiliarity: 88,
      maxFamiliarity: 88,
      ageMonths: 13,
      unlockedPerkIds: ['campus-feeding'],
    };

    saveGame(run1Mid);
    const synced = syncRunProgress(run1Mid);
    expect(synced.codex['breed:cat-lihua']).toMatchObject({
      unlocked: true,
      count: 0,
      firstRunId: 'run-flow-1',
    });
    expect(synced.codex['territory:campus'].maxFamiliarity).toBe(88);
    expect(loadCodexStore().seenRunIds).toEqual([]);

    // 终局结算：run-flow-1 中途解锁过 firstRunId === 'run-flow-1' 的条目仍应进入 newCodexIds
    const deadRun1 = killState(run1Mid, '寒夜意外', true);
    const storeBefore = loadCodexStore();
    const achBefore = loadAchievements();
    const result1 = finalizeLife(deadRun1, loadChallenges(), 0, 0, {
      codex: storeBefore.entries,
      achievements: achBefore,
      archives: loadArchives(),
      seenRunIds: storeBefore.seenRunIds,
    });

    expect(result1.seenRunIds).toEqual(['run-flow-1']);
    expect(result1.codex['breed:cat-lihua'].count).toBe(1);
    expect(result1.archive.newCodexIds).toContain('breed:cat-lihua');
    expect(result1.archive.newCodexIds).toContain('ending:stray-accident');
    expect(result1.archive.newAchievementIds).toContain('first-life');
    expect(result1.archive.newAchievementIds).toContain('territory-master-85');

    const persisted1 = finalizeRunPersistence(deadRun1, result1);
    expect(persisted1.archives).toHaveLength(1);
    expect(loadGame()).toBeNull();

    // 第二局：同品种 cat-lihua，不同品种或新结局；已由 run-flow-1 解锁的条目不应再进 newCodexIds，但 count 会增至 2
    const run2Base = createBirthState(303, {
      species: 'cat',
      breedId: 'cat-lihua',
      provinceCode: 'BJ',
      city: '北京城区',
    });
    const run2Dead = killState(
      {
        ...run2Base,
        id: 'run-flow-2',
        phase: 'stray',
        territory: 'old-compound',
        visitedTerritories: ['old-compound'],
        ageMonths: 26,
      },
      '年老离世',
      false,
    );
    const store2 = loadCodexStore();
    const result2 = finalizeLife(run2Dead, loadChallenges(), 1, run1Mid.litter.length, {
      codex: store2.entries,
      achievements: loadAchievements(),
      archives: loadArchives(),
      seenRunIds: store2.seenRunIds,
    });

    expect(result2.seenRunIds).toEqual(['run-flow-1', 'run-flow-2']);
    expect(result2.codex['breed:cat-lihua'].count).toBe(2);
    expect(result2.archive.newCodexIds).not.toContain('breed:cat-lihua');
    expect(result2.archive.newCodexIds).toContain('ending:stray-natural');
    expect(result2.archive.newCodexIds).toContain('milestone:age-24');
    expect(result2.archive.newAchievementIds).not.toContain('first-life');
  });
});

describe('旧版 v1 PortableSnapshot 兼容导入（portable.ts）', () => {
  it('导入不含 codex/achievements 的旧版 v1 JSON 快照，正确合并并回填图鉴与成就', async () => {
    const legacyJson = JSON.stringify({
      format: 'the-names-you-gave-me',
      version: 1,
      exportedAt: '2026-10-01T00:00:00.000Z',
      archives: [legacyArchive()],
      echoes: [legacyEcho()],
      challenges: {
        'spring-festival': { unlocked: true, unlockedAt: '2026-02-05T00:00:00.000Z' },
      },
      save: null,
    });

    const parsed = parseSnapshot(legacyJson);
    expect(parsed.codex).toBeUndefined();
    expect(parsed.achievements).toBeUndefined();

    const result = await importSnapshotFile(new File([legacyJson], 'legacy-v1.json', { type: 'application/json' }));
    expect(result).toEqual({
      archives: 1,
      echoes: 1,
      badges: 1,
      restoredRun: false,
    });

    const codex = loadCodex();
    const achievements = loadAchievements();
    expect(codex['breed:cat-orange']?.unlocked).toBe(true);
    expect(codex['badge:spring-festival']).toMatchObject({
      unlocked: true,
      unlockedAt: '2026-02-05T00:00:00.000Z',
    });
    expect(achievements['first-life']?.unlocked).toBe(true);
    expect(achievements['campus-cat']?.unlocked).toBe(true);
  });

  it('本地已有进行中存档时，导入快照中的外部 save 不会覆盖本地局，也不会误解锁外部 save 的图鉴', () => {
    const localBase = createBirthState(11, { breedId: 'cat-lihua', provinceCode: 'BJ', city: '北京城区' });
    const localSave: GameState = {
      ...localBase,
      id: 'run-local',
      phase: 'stray',
      territory: 'old-compound',
      visitedTerritories: ['old-compound'],
    };
    saveGame(localSave);

    const foreignBase = createBirthState(22, { breedId: 'cat-sphynx', provinceCode: 'BJ', city: '北京城区' });
    const foreignSave: GameState = {
      ...foreignBase,
      id: 'run-foreign',
      phase: 'stray',
      territory: 'campus',
      visitedTerritories: ['campus'],
      stats: { ...foreignBase.stats, health: 80 },
    };

    const result = applySnapshot({
      format: 'the-names-you-gave-me',
      version: 1,
      exportedAt: '2026-12-01T00:00:00.000Z',
      archives: [],
      echoes: [],
      challenges: {},
      save: foreignSave,
    });

    expect(result.restoredRun).toBe(false);
    expect(loadGame()?.id).toBe('run-local');

    const codex = loadCodex();
    expect(codex['breed:cat-lihua']?.unlocked).toBe(true);
    expect(codex['breed:cat-sphynx']).toBeUndefined();
    expect(codex['territory:campus']).toBeUndefined();
  });
});
