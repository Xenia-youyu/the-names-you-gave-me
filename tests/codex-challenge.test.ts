import React from 'react';
import { renderToString } from 'react-dom/server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type {
  ActionId,
  CoreStats,
  GameFlags,
  GameState,
  LegacyEcho,
  LifeArchive,
  TerritoryId,
} from '../src/types';
import { BREEDS } from '../src/data/breeds';
import { CHALLENGES } from '../src/data/challenges';
import { CODEX_ENTRIES } from '../src/data/codex';
import { PROVINCES } from '../src/data/regions';
import { getIndoorChapter, getIndoorScene } from '../src/data/indoor';
import {
  applyEffects,
  chooseAction,
  chooseFinalDayItem,
  chooseMicroChoice,
  chooseMigration,
  confirmTrueName,
  createBirthState,
  dismissOutcome,
  finalizeLife,
  mulberry32,
  resolveAdoptionStep,
  resolveEventChoice,
  resolveIndoorChapter,
  startAdoption,
} from '../src/engine';
import {
  computeCodexProgress,
  evaluateAchievements,
} from '../src/engine/codex';
import { computeChallengeIds, killState } from '../src/engine/state';
import { migrateLegacyData, normalizeArchive } from '../src/storage/migration';
import {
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
import { applySnapshot, buildSnapshot } from '../src/storage/portable';
import { ArchiveView } from '../src/components/ArchiveView';
import { CodexView } from '../src/components/CodexView';
import { Landing } from '../src/components/Landing';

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
const noop = () => undefined;

type StateOverrides = Omit<Partial<GameState>, 'flags' | 'stats'> & {
  flags?: Partial<GameFlags>;
  stats?: Partial<CoreStats>;
};

function makeState(overrides: StateOverrides = {}, seed = 2026): GameState {
  const base = createBirthState(seed, {
    species: overrides.species ?? 'cat',
    breedId: overrides.breedId ?? 'cat-lihua',
    provinceCode: overrides.provinceCode ?? 'BJ',
    city: overrides.city ?? '北京城区',
  });
  const { flags: flagOverrides, stats: statOverrides, ...rest } = overrides;
  return {
    ...base,
    id: 'probe-run-1',
    phase: 'stray',
    territory: 'old-compound',
    ...rest,
    flags: {
      ...base.flags,
      ...(flagOverrides ?? {}),
    },
    stats: {
      ...base.stats,
      ...(statOverrides ?? {}),
    },
  };
}

function makeArchive(overrides: Partial<LifeArchive> = {}): LifeArchive {
  return {
    id: 'arch-probe-1',
    breedId: 'cat-lihua',
    breedName: '中华田园猫 · 狸花',
    species: 'cat',
    provinceName: '北京市',
    city: '北京城区',
    urban: 'metro-core',
    bornAt: '2026 年',
    diedAt: '2028 年 3 月',
    survivedMonths: 24,
    avgWildLifeMonths: 30,
    endingType: 'stray-natural',
    cause: '年老离世',
    names: [],
    months: [],
    siblings: [],
    challenges: [],
    texture: 'warm-brick',
    hex: '#C9A227',
    trueName: null,
    epitaph: '它来过。',
    highlights: [],
    ...overrides,
  };
}

let prevWindow: unknown;

beforeAll(() => {
  prevWindow = (globalThis as { window?: unknown }).window;
  Object.defineProperty(globalThis, 'window', {
    value: {
      localStorage: storage,
      location: { protocol: 'https:' },
    },
    configurable: true,
    writable: true,
  });
});

afterAll(() => {
  Object.defineProperty(globalThis, 'window', {
    value: prevWindow,
    configurable: true,
    writable: true,
  });
});

beforeEach(() => {
  storage.clear();
});

describe('Probe 1: 端到端真实游玩 → 结算 → 持久化 → 导出 → 清库重导差分', () => {
  it('完整游玩周期（出生 → 巡视迁居 A->B->C → 跨省 → 领地Perk → 高熟悉度 → 同窝结伴/散场 → 收养 → 家养 → 最后一天）经快照重导前后完全一致', () => {
    const rng = mulberry32(8848);
    const echo: LegacyEcho = {
      id: 'echo-seed-1',
      provinceCode: 'HLJ',
      city: '哈尔滨',
      climateZone: 'severe-cold',
      species: 'cat',
      displayName: '雪团',
      survivedMonths: 30,
      endingType: 'stray-natural',
      boonType: 'warm-shelter',
      epitaph: '它熬过过冬天。',
    };

    let state = createBirthState(
      8848,
      { species: 'cat', breedId: 'cat-lihua', provinceCode: 'HLJ', city: '哈尔滨', urban: 'suburban-old' },
      echo,
    );
    state = { ...state, phase: 'stray' };
    const startTerritory = state.territory;
    syncRunProgress(state);

    // 1. 白天巡视并迁往相邻领地 B，再在夜晚推一个月，再迁往领地 C
    const patrol1 = chooseAction(state, 'patrol', rng);
    const targetB = (patrol1.state.migrationOptions as TerritoryId[])[0];
    state = chooseMigration(patrol1.state, targetB).state;
    syncRunProgress(state);

    const night1 = chooseAction(state, 'rest', rng);
    state = night1.state;
    if (state.phase === 'event' && state.pendingEventId) {
      state = resolveEventChoice(state, 'ignore', rng).state;
      if (state.phase !== 'slideshow') {
        state = dismissOutcome(state, rng);
      }
    }
    if (state.phase === 'milestone') {
      state = dismissOutcome(state, rng);
    }

    const patrol2 = chooseAction({ ...state, timeOfDay: 'day', phase: 'stray' }, 'patrol', rng);
    const options2 = patrol2.state.migrationOptions as TerritoryId[];
    const targetC = options2.find((t) => t !== startTerritory && t !== targetB) ?? options2[0];
    state = chooseMigration(patrol2.state, targetC).state;
    syncRunProgress(state);

    // 2. 跨省货车迁徙 + 获得 2 个不同领地 Perk + 拉高熟悉度至 90 + 筑稳窝 + 命名 + 绝育
    state = applyEffects(
      state,
      {
        grantTerritoryPerk: { territory: targetB, perk: 'campus-feeding' },
        shelterLevel: 2,
        neutered: true,
        gainName: { name: '小虎', giver: '门卫' },
      },
      rng,
    ).state;
    // 模拟 App.tsx shouldSyncProgress 在 shelterLevel / territoryPerks / flags 变化时触发的局内同步
    syncRunProgress(state);
    state = applyEffects(
      state,
      {
        migrate: true,
        grantTerritoryPerk: { territory: targetC, perk: 'market-stall-scrap' },
        familiarityDelta: 85,
      },
      rng,
    ).state;
    syncRunProgress(state);

    // 3. 同窝结伴与散场
    const sib0 = state.litter[0];
    state = { ...state, activeSiblingId: sib0.id };
    state = applyEffects(
      state,
      {
        siblingAction: {
          startCompanion: { months: 2 },
          appendMilestone: { text: '在老墙根背靠背取暖', kind: 'encounter' },
        },
      },
      rng,
    ).state;
    state = { ...state, activeSiblingId: sib0.id, ageMonths: Math.max(state.ageMonths, 12) };
    state = applyEffects(
      state,
      {
        siblingAction: {
          endCompanion: { relation: 'parted', note: '路口各自散场' },
          appendMilestone: { text: '天亮后各自往不同巷口走去', kind: 'encounter' },
        },
      },
      rng,
    ).state;

    // 4. 推进数个昼夜循环确保 months >= 6 且解锁若干图鉴
    for (let i = 0; i < 6; i += 1) {
      const actionId: ActionId = i % 2 === 0 ? 'scavenge' : 'rest';
      const dayRes = chooseAction({ ...state, phase: 'stray', timeOfDay: 'day' }, actionId, rng);
      state = dayRes.state;
      if (state.pendingMicroEventId) {
        state = chooseMicroChoice(state, 'c1', rng).state;
      }
      const nightRes = chooseAction(state, 'rest', rng);
      state = nightRes.state;
      if (state.phase === 'event' && state.pendingEventId) {
        state = resolveEventChoice(state, 'ignore', rng).state;
        state = dismissOutcome(state, rng);
      }
    }
    syncRunProgress(state);

    // 5. 进入收养剧场 → 定名 → 家养 1-4 章 → 最后一天 → 走马灯
    state = startAdoption({ ...state, ageMonths: Math.max(state.ageMonths, 14), stats: { ...state.stats, trust: 85, health: 90 } });
    state = resolveAdoptionStep(state, 'sniff', rng);
    state = resolveAdoptionStep(state, 'enter', rng);
    state = resolveAdoptionStep(state, 'commit', rng);
    expect(state.adoption?.step).toBe(4);
    state = confirmTrueName(state, '归灯');
    syncRunProgress(state);

    for (let ch = 1; ch <= 4; ch += 1) {
      const chapterDef = getIndoorChapter(ch);
      for (let s = 0; s < chapterDef.scenes.length; s += 1) {
        const scene = getIndoorScene(ch, s);
        state = resolveIndoorChapter(state, scene.choices[0].id, rng);
        if (state.flags.reAbandoned) break;
      }
      if (state.flags.reAbandoned) break;
    }
    expect(state.phase).toBe('final-day');
    state = chooseFinalDayItem(state, 'balcony-sun');
    state = chooseFinalDayItem(state, 'chin-on-hand');
    expect(state.phase).toBe('slideshow');
    expect(state.death?.endingType).toBe('indoor-natural');

    // 6. 终局结算与持久化
    const prevStore = loadCodexStore();
    const prevAch = loadAchievements();
    const prevArchives = loadArchives();
    const settled = finalizeLife(state, loadChallenges(), prevArchives.length, 0, {
      codex: prevStore.entries,
      achievements: prevAch,
      archives: prevArchives,
      seenRunIds: prevStore.seenRunIds,
    });
    const persisted = finalizeRunPersistence(state, settled);

    expect(settled.archive.visitedTerritories).toEqual(
      expect.arrayContaining([startTerritory, targetB, targetC, state.territory]),
    );
    expect(settled.archive.unlockedPerks).toEqual(
      expect.arrayContaining(['campus-feeding', 'market-stall-scrap']),
    );
    expect(settled.archive.maxFamiliarity).toBeGreaterThanOrEqual(85);
    expect(settled.codex['ending:indoor-natural']?.unlocked).toBe(true);
    expect(settled.codex['ending:traj-truck-migrated']?.unlocked).toBe(true);
    expect(settled.codex['ending:traj-tnr-ear']?.unlocked).toBe(true);
    expect(settled.codex['ending:traj-sibling-bond']?.unlocked).toBe(true);
    expect(settled.codex['milestone:steady-shelter']?.unlocked).toBe(true);
    expect(settled.codex['milestone:territory-master']?.unlocked).toBe(true);
    expect(settled.codex['milestone:adoption-gate']?.unlocked).toBe(true);
    expect(settled.codex['milestone:final-day']?.unlocked).toBe(true);
    expect(settled.codex['milestone:legacy-echo']?.unlocked).toBe(true);
    expect(settled.achievements['first-life']?.unlocked).toBe(true);
    expect(settled.achievements['territory-roamer']?.unlocked).toBe(true);
    expect(settled.achievements['territory-master-85']?.unlocked).toBe(true);
    expect(settled.achievements['perk-collector']?.unlocked).toBe(true);
    expect(settled.achievements['tnr-survivor']?.unlocked).toBe(true);
    expect(settled.achievements['sibling-fate-weaver']?.unlocked).toBe(true);
    expect(settled.achievements['through-iron-door']?.unlocked).toBe(true);
    expect(settled.achievements['white-beard']?.unlocked).toBe(true);

    // 7. 导出完整快照 → 清空存储 → 重新导入，必须与结算态一致
    const snapshot = buildSnapshot();
    storage.clear();
    expect(loadArchives()).toEqual([]);
    expect(loadCodex()).toEqual({});
    applySnapshot(snapshot);

    const reimportedCodex = loadCodex();
    const reimportedAch = loadAchievements();
    expect(computeCodexProgress(reimportedCodex).unlocked).toBe(
      computeCodexProgress(persisted.codex).unlocked,
    );
    for (const entry of CODEX_ENTRIES) {
      expect(Boolean(reimportedCodex[entry.id]?.unlocked), entry.id).toBe(
        Boolean(persisted.codex[entry.id]?.unlocked),
      );
      if (persisted.codex[entry.id]?.unlocked) {
        expect(reimportedCodex[entry.id]?.count, `count ${entry.id}`).toBe(
          persisted.codex[entry.id]?.count,
        );
      }
    }
    for (const achId of Object.keys(persisted.achievements)) {
      expect(reimportedAch[achId]?.unlocked, `ach ${achId}`).toBe(
        persisted.achievements[achId]?.unlocked,
      );
    }
  });

  it('档案回放差分（仅由 LifeArchive 经 migrateLegacyData 重建）：检验 TNR / 稳窝 / 前世爪印 / 语言Lv3 是否会在无 codex 快照时丢失', () => {
    const rng = mulberry32(991);
    const echo: LegacyEcho = {
      id: 'echo-replay',
      provinceCode: 'BJ',
      city: '北京城区',
      climateZone: 'cold-temperate',
      species: 'cat',
      displayName: '先来者',
      survivedMonths: 20,
      endingType: 'stray-natural',
      boonType: 'warm-shelter',
      epitaph: '来过。',
    };
    let state = createBirthState(
      991,
      { species: 'cat', breedId: 'cat-orange', provinceCode: 'BJ', city: '北京城区' },
      echo,
    );
    state = { ...state, phase: 'stray' };
    // 真实游玩中通过事件/行动取得：绝育(neutered)、稳窝(shelterLevel=2)、高亲人度(trust=75, 未收养)、前世爪印
    state = applyEffects(state, { neutered: true, shelterLevel: 2, trust: 40 }, rng).state;
    for (let i = 0; i < 6; i += 1) {
      state = chooseAction({ ...state, phase: 'stray', timeOfDay: 'day' }, 'build-shelter', rng).state;
      if (state.pendingMicroEventId) {
        state = chooseMicroChoice(state, 'c1', rng).state;
      }
      state = chooseAction(state, 'rest', rng).state;
      if (state.phase === 'event' && state.pendingEventId) {
        state = resolveEventChoice(state, 'ignore', rng).state;
        state = dismissOutcome(state, rng);
      }
    }
    const dead = killState({ ...state, stats: { ...state.stats, trust: 75 } }, '寒夜', false);
    const settled = finalizeLife(dead, {}, 0, 0);

    // 模拟：仅有 LifeArchive[]，丢失了 codex/achievements（如只保留旧版结构快照）时通过 migrateLegacyData 重建
    const replayed = migrateLegacyData({
      archives: [settled.archive],
      legacyChallenges: Object.fromEntries(
        settled.unlockedChallengeIds.map((id) => [id, { unlocked: true, unlockedAt: '2026-06-01T00:00:00.000Z' }]),
      ),
    });

    // 对比 live 结算与仅档案回放的结果
    const liveUnlockedCodex = Object.keys(settled.codex).filter((k) => settled.codex[k]?.unlocked);
    const missingInReplay = liveUnlockedCodex.filter((k) => !replayed.codex[k]?.unlocked);
    expect(missingInReplay).toEqual([]);
  });
});

describe('Probe 2: computeChallengeIds vs evaluateAchievements 多维边界差分（60+ 极端状态）', () => {
  it('60+ 种跨年龄、禁养犬种、城市等级、二次弃养、五名、身份、南迁组合下 12 项经典徽章严格一致', () => {
    const boundaryAges = [2, 5, 6, 12, 18, 23, 24, 36, 60, 120];
    const testBreeds = ['cat-lihua', 'cat-sphynx', 'dog-tugou', 'dog-golden', 'dog-husky', 'dog-restricted'];
    const testProvinces = ['BJ', 'SH', 'GD', 'HLJ', 'YN', 'XZ'];
    const roles: GameState['lifeRole'][] = ['stray', 'campus-cat', 'factory-dog', 'street-boss', 'indoor'];

    const cases: { label: string; state: GameState; archives: LifeArchive[] }[] = [];

    // 1) 年龄 × 品种 × 省份交叉矩阵（覆盖禁养高肩高犬种在 1/2/3 级城市及 23 vs 24 月龄边界）
    for (const age of boundaryAges) {
      const breedId = testBreeds[age % testBreeds.length];
      const provinceCode = testProvinces[age % testProvinces.length];
      const prov = PROVINCES.find((p) => p.code === provinceCode)!;
      const breed = BREEDS.find((b) => b.id === breedId)!;
      cases.push({
        label: `age=${age}-breed=${breedId}-prov=${provinceCode}`,
        state: killState(
          makeState({
            ageMonths: age,
            species: breed.species,
            breedId,
            provinceCode,
            city: prov.cities[0].name,
            flags: {
              survivedSevereWinter: age >= 12,
              springFestivalSurvived: age >= 12,
              adoptedOnce: age === 23 && breedId === 'dog-restricted',
            },
          }),
          '终局',
          false,
        ),
        archives: [],
      });
    }

    // 2) 全部 14 品种 × Tier3 (BJ) vs Tier1/2 (XZ) at age 23/24
    for (const breed of BREEDS) {
      for (const ageMonths of [23, 24]) {
        cases.push({
          label: `tier3-${breed.id}-${ageMonths}`,
          state: killState(
            makeState({
              species: breed.species,
              breedId: breed.id,
              provinceCode: 'BJ',
              city: '北京城区',
              ageMonths,
            }),
            '终局',
            false,
          ),
          archives: [],
        });
      }
    }

    // 3) 4 名 vs 4 去重名(5条含重复) vs 5 去重名
    const dup5Names = ['咪咪', '大黄', '小白', '汤圆', '咪咪'].map((name, i) => ({
      id: `n-${i}`,
      name,
      giver: `人${i}`,
      ageMonths: 3 + i,
      year: 2026,
      month: 5,
      city: '北京城区',
    }));
    const uniq5Names = ['咪咪', '大黄', '小白', '汤圆', '花卷'].map((name, i) => ({
      id: `u-${i}`,
      name,
      giver: `人${i}`,
      ageMonths: 3 + i,
      year: 2026,
      month: 5,
      city: '北京城区',
    }));
    cases.push({
      label: '5-entries-4-unique-names',
      state: killState(makeState({ names: dup5Names }), '终局', false),
      archives: [],
    });
    cases.push({
      label: '5-unique-names',
      state: killState(makeState({ names: uniq5Names }), '终局', false),
      archives: [],
    });

    // 4) 二次弃养边界: null / 5m (<6m) / 6m (>=6m) / 12m
    cases.push({
      label: 'reAbandoned-null-month',
      state: killState(makeState({ flags: { reAbandoned: true }, reAbandonedAtMonth: null, ageMonths: 30 }), '终局', false),
      archives: [],
    });
    cases.push({
      label: 'reAbandoned-5m',
      state: killState(makeState({ flags: { reAbandoned: true }, reAbandonedAtMonth: 10, ageMonths: 15 }), '终局', false),
      archives: [],
    });
    cases.push({
      label: 'reAbandoned-6m',
      state: killState(makeState({ flags: { reAbandoned: true }, reAbandonedAtMonth: 10, ageMonths: 16 }), '终局', false),
      archives: [],
    });

    // 5) 身份与南迁组合
    for (const role of roles) {
      cases.push({
        label: `role-${role}`,
        state: killState(
          makeState({
            lifeRole: role,
            flags: {
              finishedIndoor: role === 'indoor',
              adoptedOnce: role === 'indoor',
              truckMigrated: role === 'stray',
              movedSouth: false,
            },
          }),
          '终局',
          false,
        ),
        archives: [],
      });
    }
    cases.push({
      label: 'movedSouth-without-truck',
      state: killState(makeState({ flags: { truckMigrated: false, movedSouth: true } }), '终局', false),
      archives: [],
    });
    cases.push({
      label: 'truck-and-movedSouth',
      state: killState(makeState({ flags: { truckMigrated: true, movedSouth: true } }), '终局', false),
      archives: [],
    });

    // 6) 同窝微光边界: 4+19 vs 5+19 vs 5+20
    const mkSibs = (n: number, prefix: string) =>
      Array.from({ length: n }, (_, i) => ({
        id: `${prefix}-${i}`,
        name: `s${i}`,
        mark: '花',
        species: 'cat' as const,
        breedId: 'cat-lihua',
        temperament: 'bold' as const,
        territory: 'old-compound' as const,
        relation: 'unseen' as const,
        fateType: 'stray' as const,
        fate: '流浪',
        survivedMonths: 12,
        milestones: [],
      }));
    cases.push({
      label: 'litter-4lives-16sibs',
      state: killState(makeState({ litter: mkSibs(4, 'cur') }), '终局', false),
      archives: Array.from({ length: 3 }, (_, i) => makeArchive({ id: `a-${i}`, siblings: mkSibs(4, `a${i}`) })),
    });
    cases.push({
      label: 'litter-5lives-19sibs',
      state: killState(makeState({ litter: mkSibs(3, 'cur19') }), '终局', false),
      archives: Array.from({ length: 4 }, (_, i) => makeArchive({ id: `b-${i}`, siblings: mkSibs(4, `b${i}`) })),
    });
    cases.push({
      label: 'litter-5lives-20sibs',
      state: killState(makeState({ litter: mkSibs(4, 'cur20') }), '终局', false),
      archives: Array.from({ length: 4 }, (_, i) => makeArchive({ id: `c-${i}`, siblings: mkSibs(4, `c${i}`) })),
    });

    // 7) 无毛猫在 4 气候带组合
    for (const [provCode, city] of [
      ['HLJ', '哈尔滨'],
      ['BJ', '北京城区'],
      ['GD', '广州'],
      ['YN', '昆明'],
    ] as const) {
      cases.push({
        label: `sphynx-${provCode}`,
        state: killState(
          makeState({
            breedId: 'cat-sphynx',
            provinceCode: provCode,
            city,
            flags: { survivedSevereWinter: true },
          }),
          '终局',
          false,
        ),
        archives: [],
      });
    }

    expect(cases.length).toBeGreaterThanOrEqual(50);

    for (const tc of cases) {
      const siblingsSeen = tc.archives.reduce((s, a) => s + a.siblings.length, 0);
      const classicIds = new Set(computeChallengeIds(tc.state, tc.archives.length, siblingsSeen, {}));
      const { achievements } = evaluateAchievements({
        state: tc.state,
        archives: tc.archives,
        codex: {},
        prevAchievements: {},
      });
      for (const ch of CHALLENGES) {
        expect(Boolean(achievements[ch.id]?.unlocked), `${tc.label} :: ${ch.id}`).toBe(
          classicIds.has(ch.id),
        );
      }
    }
  });
});

describe('Probe 3: 边界条件、50 档案上限截断、局内刷新重载与 UI 极端态', () => {
  it('MAX_ARCHIVES = 50 截断：第 51 局挤出第 1 局档案后，第 1 局的图鉴、成就、count 与 seenRunIds 完整保留', () => {
    // 第 1 局使用稀缺品种 cat-sphynx + 唯一结局 indoor-natural
    const run1Base = createBirthState(1001, {
      species: 'cat',
      breedId: 'cat-sphynx',
      provinceCode: 'HLJ',
      city: '哈尔滨',
    });
    const run1Dead = killState(
      {
        ...run1Base,
        id: 'run-cap-1',
        phase: 'final-day',
        lifeRole: 'indoor',
        truename: '雪糕',
        territory: 'campus',
        visitedTerritories: ['campus'],
        flags: { ...run1Base.flags, adoptedOnce: true, finishedIndoor: true, survivedSevereWinter: true },
      },
      '家养终老',
      false,
    );
    let store = loadCodexStore();
    let ach = loadAchievements();
    const res1 = finalizeLife(run1Dead, loadChallenges(), 0, 0, {
      codex: store.entries,
      achievements: ach,
      archives: loadArchives(),
      seenRunIds: store.seenRunIds,
    });
    finalizeRunPersistence(run1Dead, res1);

    // 第 2..51 局全部为 dog-tugou（stray-natural），共 50 局，将第 1 局挤出 MAX_ARCHIVES=50
    for (let i = 2; i <= 51; i += 1) {
      const base = createBirthState(1000 + i, {
        species: 'dog',
        breedId: 'dog-tugou',
        provinceCode: 'GD',
        city: '广州',
      });
      const dead = killState(
        {
          ...base,
          id: `run-cap-${i}`,
          phase: 'stray',
          territory: 'old-compound',
          visitedTerritories: ['old-compound'],
          ageMonths: 18,
        },
        '年老',
        false,
      );
      store = loadCodexStore();
      ach = loadAchievements();
      const archives = loadArchives();
      const result = finalizeLife(dead, loadChallenges(), archives.length, 0, {
        codex: store.entries,
        achievements: ach,
        archives,
        seenRunIds: store.seenRunIds,
      });
      finalizeRunPersistence(dead, result);
    }

    const finalArchives = loadArchives();
    expect(finalArchives).toHaveLength(50);
    expect(finalArchives.some((a) => a.id === 'run-cap-1')).toBe(false);

    const finalStore = loadCodexStore();
    const finalAch = loadAchievements();
    expect(finalStore.seenRunIds).toHaveLength(51);
    expect(finalStore.seenRunIds).toContain('run-cap-1');
    expect(finalStore.entries['breed:cat-sphynx']?.unlocked).toBe(true);
    expect(finalStore.entries['breed:cat-sphynx']?.count).toBe(1);
    expect(finalStore.entries['ending:indoor-natural']?.unlocked).toBe(true);
    expect(finalStore.entries['territory:campus']?.unlocked).toBe(true);
    expect(finalAch['bare-winter']?.unlocked).toBe(true);
    expect(finalAch['species-both']?.unlocked).toBe(true);

    // 导出后再导入新存储，被挤出 50 档案上限的 run-cap-1 图鉴与 count 依然不能丢失
    const snap = buildSnapshot();
    storage.clear();
    applySnapshot(snap);
    expect(loadCodex()['breed:cat-sphynx']?.unlocked).toBe(true);
    expect(loadCodex()['breed:cat-sphynx']?.count).toBe(1);
    expect(loadAchievements()['bare-winter']?.unlocked).toBe(true);
  });

  it('局内 syncRunProgress → 页面重载 → 终局 finalizeLife：mid-run 解锁项仍进入 newCodexIds/newAchievementIds 且 count 严格为 1', () => {
    const base = createBirthState(5050, {
      species: 'cat',
      breedId: 'cat-ragdoll',
      provinceCode: 'SH',
      city: '上海城区',
    });
    const midRun: GameState = {
      ...base,
      id: 'run-mid-reload-1',
      phase: 'stray',
      territory: 'commercial-street',
      visitedTerritories: ['old-compound', 'wet-market', 'commercial-street'],
      territoryFamiliarity: 88,
      maxFamiliarity: 88,
      ageMonths: 12,
    };

    // 局内同步并保存进行中存档
    saveGame(midRun);
    syncRunProgress(midRun);
    expect(loadCodex()['breed:cat-ragdoll']?.count).toBe(0);
    expect(loadCodex()['badge:territory-roamer']?.count).toBe(0);
    expect(loadAchievements()['territory-roamer']?.firstRunId).toBe('run-mid-reload-1');

    // 模拟浏览器刷新重新加载
    const reloadedGame = loadGame()!;
    expect(reloadedGame.id).toBe('run-mid-reload-1');
    const reloadedStore = loadCodexStore();
    const reloadedAch = loadAchievements();
    expect(reloadedStore.seenRunIds).toEqual([]);
    expect(reloadedStore.entries['breed:cat-ragdoll']?.count).toBe(0);

    // 继续游玩并迎来终局
    const dead = killState(reloadedGame, '街头意外', true);
    const settled = finalizeLife(dead, loadChallenges(), loadArchives().length, 0, {
      codex: reloadedStore.entries,
      achievements: reloadedAch,
      archives: loadArchives(),
      seenRunIds: reloadedStore.seenRunIds,
    });
    finalizeRunPersistence(dead, settled);

    expect(settled.newCodexIds).toContain('breed:cat-ragdoll');
    expect(settled.newCodexIds).toContain('territory:commercial-street');
    expect(settled.newCodexIds).toContain('badge:territory-roamer');
    expect(settled.newAchievementIds).toContain('territory-roamer');
    expect(settled.newAchievementIds).toContain('territory-master-85');
    expect(settled.newAchievementIds).toContain('first-life');

    expect(loadCodex()['breed:cat-ragdoll']?.count).toBe(1);
    expect(loadCodex()['territory:commercial-street']?.count).toBe(1);
    expect(loadCodex()['badge:territory-roamer']?.count).toBe(1);
    expect(loadCodexStore().seenRunIds).toEqual(['run-mid-reload-1']);
  });

  it('跨端合并导入：本地已有 1 局存档，导入含未同步档案与已挤出档案解锁项的快照，被挤出条目 count 不应被归零', () => {
    // 本地有 1 局 run-local (cat-lihua)
    const localRun = killState(
      makeState({ id: 'run-local', breedId: 'cat-lihua', territory: 'old-compound' }),
      '年老',
      false,
    );
    const localRes = finalizeLife(localRun, {}, 0, 0);
    finalizeRunPersistence(localRun, localRes);

    // 外部快照包含：archives=[run-remote-new (dog-tugou)]，但 codex 中另有已挤出历史局解锁的 breed:cat-sphynx (count: 1)
    const result = applySnapshot({
      format: 'the-names-you-gave-me',
      version: 1,
      exportedAt: '2026-12-15T00:00:00.000Z',
      archives: [
        makeArchive({
          id: 'run-remote-new',
          breedId: 'dog-tugou',
          species: 'dog',
          visitedTerritories: ['wet-market'],
        }),
      ],
      echoes: [],
      challenges: {},
      save: null,
      codex: {
        version: 1,
        entries: {
          'breed:dog-tugou': { unlocked: true, unlockedAt: '2026-11-01T00:00:00.000Z', count: 1 },
          'breed:cat-sphynx': { unlocked: true, unlockedAt: '2026-10-01T00:00:00.000Z', count: 1, bestMonths: 19 },
        },
        seenRunIds: ['run-remote-evicted', 'run-remote-new'],
      },
      achievements: {},
    });

    expect(result.archives).toBe(1);
    const mergedCodex = loadCodex();
    expect(mergedCodex['breed:dog-tugou']?.count).toBe(1);
    expect(mergedCodex['breed:cat-sphynx']?.unlocked).toBe(true);
    expect(mergedCodex['breed:cat-sphynx']?.count).toBe(1);
  });

  it('UI SSR 边界渲染：CodexView 全未解锁/全解锁、ArchiveView 新旧档案混排、Landing 无回调降级不崩溃', () => {
    // 1. CodexView 全部未解锁
    const emptyCodexHtml = renderToString(
      React.createElement(CodexView, {
        codex: {},
        achievements: {},
        archives: [],
        onBack: noop,
      }),
    ).replace(/<!-- -->/g, '');
    expect(emptyCodexHtml).toContain(`0/${CODEX_ENTRIES.length}`);
    expect(emptyCodexHtml).toContain('未解锁');

    // 2. CodexView 全量解锁
    const allUnlockedCodex = Object.fromEntries(
      CODEX_ENTRIES.map((e) => [
        e.id,
        { unlocked: true, unlockedAt: '2026-06-01T00:00:00.000Z', count: 3, bestMonths: 48, maxFamiliarity: 90 },
      ]),
    );
    const fullCodexHtml = renderToString(
      React.createElement(CodexView, {
        codex: allUnlockedCodex,
        achievements: {},
        archives: [makeArchive({ id: 'a1' })],
        initialCategory: 'ending',
        onBack: noop,
      }),
    ).replace(/<!-- -->/g, '');
    expect(fullCodexHtml).toContain(`${CODEX_ENTRIES.length}/${CODEX_ENTRIES.length} · 100%`);
    expect(fullCodexHtml).toContain('已历 3 次');

    // 3. ArchiveView 混合旧版（newCodexIds=undefined）与新版（newCodexIds=[]）档案列表与单档渲染
    const legacyArch = makeArchive({ id: 'old-1', newCodexIds: undefined, newAchievementIds: undefined });
    const v3EmptyArch = makeArchive({ id: 'new-1', newCodexIds: [], newAchievementIds: [] });
    const mixedListHtml = renderToString(
      React.createElement(ArchiveView, {
        archives: [v3EmptyArch, legacyArch],
        archive: null,
        challenges: {},
        codex: allUnlockedCodex,
        achievements: {},
        onOpenArchive: noop,
        onBack: noop,
        onNewLife: noop,
        onChallenges: noop,
        onOpenCodex: noop,
      }),
    ).replace(/<!-- -->/g, '');
    expect(mixedListHtml).toContain('2 段');
    expect(mixedListHtml).toContain(`图鉴 ${CODEX_ENTRIES.length}/${CODEX_ENTRIES.length}`);

    const landingNoCodex = renderToString(
      React.createElement(Landing, {
        muted: false,
        onToggleAudio: noop,
        onFate: noop,
        onCustom: noop,
        onArchive: noop,
        onChallenges: noop,
        archiveCount: 0,
        unlockedChallenges: 0,
      }),
    );
    expect(landingNoCodex).toContain('disabled=""');
  });

  it('normalizeArchive 对未知 breedId 或原型链键返回 null，防止脏档案进入 ArchiveView', () => {
    expect(normalizeArchive({ id: 'bad-breed-1', breedId: 'cat-unknown' })).toBeNull();
    expect(normalizeArchive({ id: 'bad-breed-2', breedId: 'toString' })).toBeNull();
    expect(normalizeArchive({ id: 'ok-breed-1', breedId: 'cat-lihua' })?.breedId).toBe('cat-lihua');
  });
});
