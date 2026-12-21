import { describe, expect, it } from 'vitest';
import type {
  AchievementMap,
  CodexCategory,
  CodexProgressMap,
  CoreStats,
  EndingType,
  GameFlags,
  GameState,
  LifeArchive,
  SiblingState,
} from '../src/types';
import { BREEDS } from '../src/data/breeds';
import { CHALLENGES } from '../src/data/challenges';
import { TERRITORIES } from '../src/data/territories';
import { ACHIEVEMENT_MAP, ACHIEVEMENTS } from '../src/data/achievements';
import { CODEX_CATEGORIES, CODEX_ENTRIES, CODEX_ENTRY_MAP } from '../src/data/codex';
import { createBirthState } from '../src/engine/birth';
import { computeChallengeIds } from '../src/engine/state';
import {
  computeCareerStats,
  computeCodexProgress,
  evaluateAchievements,
  evaluateRunCodex,
  hasSiblingBondOrAlter,
  syncBadgesIntoCodex,
  syncChallengesFromAchievements,
} from '../src/engine/codex';

type StateOverrides = Omit<Partial<GameState>, 'flags' | 'stats'> & {
  flags?: Partial<GameFlags>;
  stats?: Partial<CoreStats>;
};

function makeState(overrides: StateOverrides = {}, seed = 101): GameState {
  const base = createBirthState(seed, {
    species: overrides.species ?? 'cat',
    breedId: overrides.breedId ?? 'cat-lihua',
    provinceCode: overrides.provinceCode ?? 'BJ',
    city: overrides.city ?? '北京城区',
  });
  const { flags: flagOverrides, stats: statOverrides, ...rest } = overrides;
  return {
    ...base,
    id: 'run-test-1',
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
    id: 'arch-1',
    breedId: 'cat-lihua',
    breedName: '中华田园猫',
    species: 'cat',
    provinceName: '北京',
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

function makeSibling(overrides: Partial<SiblingState> = {}): SiblingState {
  return {
    id: 'sib-1',
    name: '大花',
    mark: '白袜子',
    species: 'cat',
    breedId: 'cat-lihua',
    temperament: 'bold',
    territory: 'old-compound',
    relation: 'unseen',
    fateType: 'stray',
    fate: '仍在街巷之间',
    survivedMonths: 24,
    milestones: [],
    ...overrides,
  };
}

function makeMonths(count: number, note = '平静的夜晚'): GameState['months'] {
  return Array.from({ length: count }, (_, idx) => ({
    ageMonths: idx + 3,
    year: 2026 + Math.floor((idx + 3) / 12),
    month: ((idx + 3) % 12) + 1,
    phase: 'stray' as const,
    mood: 60,
    health: 75,
    kind: 'normal' as const,
    note,
  }));
}

describe('图鉴与成就目录完整性', () => {
  it('140 条图鉴条目 ID 唯一且分类数量精确匹配规范', () => {
    expect(CODEX_ENTRIES).toHaveLength(140);
    const ids = CODEX_ENTRIES.map((e) => e.id);
    expect(new Set(ids).size).toBe(140);
    expect(Object.keys(CODEX_ENTRY_MAP)).toHaveLength(140);

    const expectedCounts: Record<CodexCategory, number> = {
      breed: 24,
      territory: 28,
      ending: 20,
      milestone: 20,
      badge: 48,
    };

    for (const [category, expected] of Object.entries(expectedCounts) as [CodexCategory, number][]) {
      const items = CODEX_ENTRIES.filter((e) => e.category === category);
      expect(items).toHaveLength(expected);
      const catMeta = CODEX_CATEGORIES.find((c) => c.id === category);
      expect(catMeta?.total).toBe(expected);
    }

    for (const breed of BREEDS) {
      expect(CODEX_ENTRY_MAP[`breed:${breed.id}`]).toBeDefined();
    }
    for (const territory of TERRITORIES) {
      expect(CODEX_ENTRY_MAP[`territory:${territory.id}`]).toBeDefined();
    }
    for (const entry of CODEX_ENTRIES) {
      expect(entry.title.length).toBeGreaterThan(0);
      expect(entry.subtitle.length).toBeGreaterThan(0);
      expect(entry.description.length).toBeGreaterThan(0);
      expect(entry.unlockHint.length).toBeGreaterThan(0);
      expect(entry.glyph.length).toBeGreaterThan(0);
      expect(['common', 'uncommon', 'rare']).toContain(entry.rarity);
    }
  });

  it('ACHIEVEMENTS 包含 48 项（12 witness 对应 CHALLENGES + 36 career）并与 badge 图鉴 1:1 映射', () => {
    expect(ACHIEVEMENTS).toHaveLength(48);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(48);
    expect(Object.keys(ACHIEVEMENT_MAP)).toHaveLength(48);

    const witness = ACHIEVEMENTS.filter((a) => a.group === 'witness');
    const career = ACHIEVEMENTS.filter((a) => a.group === 'career');
    expect(witness.map((a) => a.id)).toEqual(CHALLENGES.map((c) => c.id));
    expect(career.map((a) => a.id)).toEqual([
      'first-life',
      'three-lives',
      'ten-years-stray',
      'territory-roamer',
      'territory-master-85',
      'perk-collector',
      'street-celebrity',
      'tnr-survivor',
      'sibling-fate-weaver',
      'all-endings',
      'species-both',
      'codex-half',
      'wild-hardened-12m',
      'black-cat-home',
      'fold-gentle-years',
      'frenchie-summer',
      'border-polyglot',
      'fragile-survivor',
      'cat-collector-half',
      'dog-collector-half',
      'temple-bell',
      'demolition-escaped',
      'hospital-warmth',
      'garage-warm-winter',
      'hub-wanderer',
      'park-family',
      'all-territories-14',
      'perk-master-5',
      'reunited-at-last',
      'sanctuary-peace',
      'shiba-stubborn',
      'samoyed-clean-home',
      'siamese-chorus',
      'all-six-endings',
      'all-breeds-24',
      'codex-master-100',
    ]);

    for (const ach of ACHIEVEMENTS) {
      expect(CODEX_ENTRY_MAP[`badge:${ach.id}`]?.refId).toBe(ach.id);
    }
  });
});

describe('图鉴进度统计与去重', () => {
  it('computeCodexProgress 忽略未知/损坏条目并精确计算各分类与总百分比', () => {
    const progressMap: CodexProgressMap = {
      'breed:cat-lihua': { unlocked: true, unlockedAt: '2026-06-01T00:00:00.000Z', count: 1 },
      'breed:dog-tugou': { unlocked: true, unlockedAt: '2026-06-02T00:00:00.000Z', count: 1 },
      'breed:cat-orange': { unlocked: false, unlockedAt: null, count: 0 },
      'territory:campus': { unlocked: true, unlockedAt: '2026-06-01T00:00:00.000Z', count: 1 },
      'ending:indoor-natural': { unlocked: true, unlockedAt: '2026-06-01T00:00:00.000Z', count: 1 },
      'milestone:age-6': { unlocked: true, unlockedAt: '2026-06-01T00:00:00.000Z', count: 1 },
      'badge:first-life': { unlocked: true, unlockedAt: '2026-06-01T00:00:00.000Z', count: 1 },
      'breed:deleted-legacy': { unlocked: true, unlockedAt: '2026-01-01T00:00:00.000Z', count: 9 },
      'unknown:foo': { unlocked: true, unlockedAt: '2026-01-01T00:00:00.000Z', count: 3 },
    };

    const summary = computeCodexProgress(progressMap);
    expect(summary.total).toBe(140);
    expect(summary.unlocked).toBe(6);
    expect(summary.percent).toBe(Math.round((6 / 140) * 100));

    expect(summary.byCategory.breed).toEqual({
      category: 'breed',
      total: 24,
      unlocked: 2,
      percent: Math.round((2 / 24) * 100),
    });
    expect(summary.byCategory.territory).toEqual({
      category: 'territory',
      total: 28,
      unlocked: 1,
      percent: Math.round((1 / 28) * 100),
    });
    expect(summary.byCategory.ending).toEqual({
      category: 'ending',
      total: 20,
      unlocked: 1,
      percent: Math.round((1 / 20) * 100),
    });
    expect(summary.byCategory.milestone).toEqual({
      category: 'milestone',
      total: 20,
      unlocked: 1,
      percent: Math.round((1 / 20) * 100),
    });
    expect(summary.byCategory.badge).toEqual({
      category: 'badge',
      total: 48,
      unlocked: 1,
      percent: Math.round((1 / 48) * 100),
    });
  });

  it('evaluateRunCodex 在 countRun=false 时仅解锁不计数，countRun=true 按 state.id 去重计数', () => {
    const state = makeState({
      id: 'run-dedup-1',
      breedId: 'cat-orange',
      territory: 'campus',
      territoryFamiliarity: 55,
      maxFamiliarity: 55,
      ageMonths: 8,
    });

    // 局内实时同步（countRun: false）
    const live = evaluateRunCodex(state, {}, { countRun: false, now: '2026-06-01T00:00:00.000Z' });
    expect(live.seenRunIds).toEqual([]);
    expect(live.codex['breed:cat-orange'].unlocked).toBe(true);
    expect(live.codex['breed:cat-orange'].count).toBe(0);
    expect(live.codex['breed:cat-orange'].firstRunId).toBe('run-dedup-1');
    expect(live.codex['territory:campus'].maxFamiliarity).toBe(55);
    expect(live.newlyUnlockedIds).toContain('breed:cat-orange');

    // 终局首次结算（countRun: true）
    const settled1 = evaluateRunCodex(
      {
        ...state,
        ageMonths: 32,
        death: {
          cause: '意外',
          endingType: 'stray-accident',
          ageMonths: 32,
          epitaph: '风停了。',
          texture: 'frost',
          hex: '#8FA3B5',
        },
      },
      live.codex,
      {
        countRun: true,
        seenRunIds: live.seenRunIds,
        now: '2026-07-01T00:00:00.000Z',
      },
    );
    expect(settled1.seenRunIds).toEqual(['run-dedup-1']);
    expect(settled1.codex['breed:cat-orange'].count).toBe(1);
    expect(settled1.codex['breed:cat-orange'].unlockedAt).toBe('2026-06-01T00:00:00.000Z');
    expect(settled1.codex['breed:cat-orange'].firstRunId).toBe('run-dedup-1');
    expect(settled1.codex['breed:cat-orange'].bestMonths).toBe(32);
    expect(settled1.codex['ending:stray-accident'].count).toBe(1);

    // 同一 state.id 重复结算不会重复递增 count 或 seenRunIds
    const settled2 = evaluateRunCodex(
      {
        ...state,
        ageMonths: 32,
        death: {
          cause: '意外',
          endingType: 'stray-accident',
          ageMonths: 32,
          epitaph: '风停了。',
          texture: 'frost',
          hex: '#8FA3B5',
        },
      },
      settled1.codex,
      {
        countRun: true,
        seenRunIds: settled1.seenRunIds,
        now: '2026-08-01T00:00:00.000Z',
      },
    );
    expect(settled2.seenRunIds).toEqual(['run-dedup-1']);
    expect(settled2.codex['breed:cat-orange'].count).toBe(1);
    expect(settled2.codex['ending:stray-accident'].count).toBe(1);

    // 另一局新 state.id 结算会正常 +1
    const secondRun = makeState({
      id: 'run-dedup-2',
      breedId: 'cat-orange',
      territory: 'campus',
      territoryFamiliarity: 88,
      maxFamiliarity: 88,
      ageMonths: 40,
      death: {
        cause: '善终',
        endingType: 'stray-natural',
        ageMonths: 40,
        epitaph: '安睡。',
        texture: 'frost',
        hex: '#8FA3B5',
      },
    });
    const settled3 = evaluateRunCodex(secondRun, settled2.codex, {
      countRun: true,
      seenRunIds: settled2.seenRunIds,
      now: '2026-09-01T00:00:00.000Z',
    });
    expect(settled3.seenRunIds).toEqual(['run-dedup-1', 'run-dedup-2']);
    expect(settled3.codex['breed:cat-orange'].count).toBe(2);
    expect(settled3.codex['breed:cat-orange'].bestMonths).toBe(40);
    expect(settled3.codex['territory:campus'].maxFamiliarity).toBe(88);
  });
});

describe('图鉴规则精确度（领地 / 里程碑 / 生命轨迹）', () => {
  it('领地访问合并 territory / visitedTerritories / territoryPerks，且 maxFamiliarity 单调不退化', () => {
    const state = makeState({
      territory: 'wet-market',
      territoryFamiliarity: 42,
      maxFamiliarity: 78,
      visitedTerritories: ['old-compound', 'wet-market'],
      territoryPerks: { campus: ['campus-feeding'] },
    });
    const res = evaluateRunCodex(state, {
      'territory:wet-market': {
        unlocked: true,
        unlockedAt: '2026-01-01T00:00:00.000Z',
        count: 1,
        maxFamiliarity: 90,
      },
    });
    expect(res.codex['territory:old-compound'].unlocked).toBe(true);
    expect(res.codex['territory:wet-market'].unlocked).toBe(true);
    expect(res.codex['territory:campus'].unlocked).toBe(true);
    expect(res.codex['territory:wet-market'].maxFamiliarity).toBe(90);
  });

  it('年龄与成长里程碑严格按条件触发且不误触发', () => {
    const minimal = makeState({
      ageMonths: 5,
      names: [],
      stats: { trust: 40 },
      territoryFamiliarity: 84,
      maxFamiliarity: 84,
      shelterLevel: 1,
      truename: null,
      legacyEcho: null,
      usedOnceEvents: [],
    });
    const minRes = evaluateRunCodex(minimal, {});
    const unlockedMilestones = Object.keys(minRes.codex).filter((id) => id.startsWith('milestone:'));
    expect(unlockedMilestones).toEqual([]);

    const full = makeState({
      ageMonths: 180,
      names: [{ id: 'n1', name: '小花', giver: '阿姨', ageMonths: 4, year: 2026, month: 6, city: '北京城区' }],
      stats: { trust: 70 },
      territoryFamiliarity: 60,
      maxFamiliarity: 85,
      visitedTerritories: ['old-compound', 'campus', 'city-park', 'temple-hill'],
      shelterLevel: 2,
      truename: '小花',
      death: {
        cause: '寻回',
        endingType: 'reunited-home',
        ageMonths: 180,
        epitaph: '回来了。',
        texture: 'warm-gold',
        hex: '#E9B872',
      },
      flags: {
        adoptedOnce: true,
        finishedIndoor: true,
        languageLocked: false,
        wildHardened: true,
        summerSurvived: true,
        garageEngineDodged: true,
      },
      legacyEcho: { name: '汤圆', boonType: 'warm-shelter', city: '北京城区', provinceCode: 'BJ' },
    });
    const fullRes = evaluateRunCodex(full, {});
    const expectedMilestones = CODEX_ENTRIES.filter((e) => e.category === 'milestone').map((e) => e.id);
    for (const mid of expectedMilestones) {
      expect(fullRes.codex[mid]?.unlocked, `应解锁 ${mid}`).toBe(true);
    }

    // 即使 ageMonths < 6，usedOnceEvents 包含 ms-6 也能解锁
    const viaUsedOnce = evaluateRunCodex(makeState({ ageMonths: 4, usedOnceEvents: ['ms-6', 'ev-legacy-1'] }), {});
    expect(viaUsedOnce.codex['milestone:age-6']?.unlocked).toBe(true);
    expect(viaUsedOnce.codex['milestone:legacy-echo']?.unlocked).toBe(true);
  });

  it('ending:traj-sibling-bond 覆盖 companion/reunited/altered 及 >=6m encounter parted，排除早逝 faded parted', () => {
    // 排除仅因早逝 faded 置为 parted 的同窝
    const fadedOnly = makeState({
      companionSiblingId: null,
      litter: [
        makeSibling({
          relation: 'parted',
          milestones: [{ ageMonths: 4, text: '冬夜断讯', revealed: true, kind: 'faded' }],
        }),
        makeSibling({
          id: 'sib-2',
          relation: 'scented',
          milestones: [{ ageMonths: 6, text: '风里有奶窝气味', revealed: true, kind: 'scent' }],
        }),
      ],
    });
    expect(hasSiblingBondOrAlter(fadedOnly.litter, fadedOnly.companionSiblingId)).toBe(false);
    expect(evaluateRunCodex(fadedOnly, {}).codex['ending:traj-sibling-bond']).toBeUndefined();

    // 正例：companion / reunited / altered / alteredByPlayer / >=6m encounter parted
    const positiveCases: { label: string; state: Partial<GameState> }[] = [
      { label: 'companionSiblingId 存在', state: { companionSiblingId: 'sib-1', litter: [] } },
      { label: 'relation=companion', state: { litter: [makeSibling({ relation: 'companion' })] } },
      { label: 'relation=reunited', state: { litter: [makeSibling({ relation: 'reunited' })] } },
      { label: 'relation=altered', state: { litter: [makeSibling({ relation: 'altered' })] } },
      { label: 'alteredByPlayer=true', state: { litter: [makeSibling({ relation: 'parted', alteredByPlayer: true })] } },
      {
        label: 'parted 且含 >=6m encounter 记录',
        state: {
          litter: [
            makeSibling({
              relation: 'parted',
              milestones: [{ ageMonths: 8, text: '结伴三个月后各自散去', revealed: true, kind: 'encounter' }],
            }),
          ],
        },
      },
    ];

    for (const tc of positiveCases) {
      const s = makeState(tc.state);
      expect(hasSiblingBondOrAlter(s.litter, s.companionSiblingId), tc.label).toBe(true);
      expect(evaluateRunCodex(s, {}).codex['ending:traj-sibling-bond']?.unlocked, tc.label).toBe(true);
    }
  });

  it('全部 8 条生命轨迹（ending:traj-*）均可准确触发', () => {
    const state = makeState({
      lifeRole: 'campus-cat',
      flags: {
        truckMigrated: true,
        internetFamous: true,
        reAbandoned: true,
        neutered: true,
      },
      litter: [makeSibling({ relation: 'reunited' })],
    });
    const res1 = evaluateRunCodex(state, {});
    expect(res1.codex['ending:traj-campus-cat']?.unlocked).toBe(true);
    expect(res1.codex['ending:traj-truck-migrated']?.unlocked).toBe(true);
    expect(res1.codex['ending:traj-internet-famous']?.unlocked).toBe(true);
    expect(res1.codex['ending:traj-re-abandoned-return']?.unlocked).toBe(true);
    expect(res1.codex['ending:traj-tnr-ear']?.unlocked).toBe(true);
    expect(res1.codex['ending:traj-sibling-bond']?.unlocked).toBe(true);

    const dogBoss = makeState({ species: 'dog', breedId: 'dog-tugou', lifeRole: 'factory-dog' });
    expect(evaluateRunCodex(dogBoss, {}).codex['ending:traj-factory-dog']?.unlocked).toBe(true);

    const boss = makeState({ lifeRole: 'street-boss', flags: { hasFadedCollar: true } });
    const resBoss = evaluateRunCodex(boss, {});
    expect(resBoss.codex['ending:traj-street-boss']?.unlocked).toBe(true);
    expect(resBoss.codex['ending:traj-re-abandoned-return']?.unlocked).toBe(true);
  });
});

describe('24 项成就判定与双向同步', () => {
  it('12 项经典 witness 成就与 computeChallengeIds 触发保持严格一致', () => {
    const witnessScenarios: { id: string; state: GameState; archives?: LifeArchive[]; shouldTrigger: boolean }[] = [
      {
        id: 'spring-festival',
        state: makeState({ flags: { springFestivalSurvived: true } }),
        shouldTrigger: true,
      },
      {
        id: 'bare-winter',
        state: makeState({
          breedId: 'cat-sphynx',
          provinceCode: 'HLJ',
          city: '哈尔滨',
          flags: { survivedSevereWinter: true },
        }),
        shouldTrigger: true,
      },
      {
        id: 'bare-winter',
        state: makeState({
          breedId: 'cat-sphynx',
          provinceCode: 'GD',
          city: '广州',
          flags: { survivedSevereWinter: true },
        }),
        shouldTrigger: false,
      },
      {
        id: 'iron-ban-home',
        state: makeState({
          species: 'dog',
          breedId: 'dog-restricted',
          provinceCode: 'BJ',
          city: '北京城区',
          ageMonths: 24,
        }),
        shouldTrigger: true,
      },
      {
        id: 'five-names',
        state: makeState({
          names: ['一', '二', '三', '四', '五'].map((name, i) => ({
            id: `n-${i}`,
            name,
            giver: '路人',
            ageMonths: 4 + i,
            year: 2026,
            month: 5,
            city: '北京城区',
          })),
        }),
        shouldTrigger: true,
      },
      { id: 'campus-cat', state: makeState({ lifeRole: 'campus-cat' }), shouldTrigger: true },
      { id: 'factory-dog', state: makeState({ species: 'dog', breedId: 'dog-tugou', lifeRole: 'factory-dog' }), shouldTrigger: true },
      { id: 'street-boss', state: makeState({ lifeRole: 'street-boss' }), shouldTrigger: true },
      { id: 'southbound', state: makeState({ flags: { truckMigrated: true, movedSouth: true } }), shouldTrigger: true },
      { id: 'through-iron-door', state: makeState({ flags: { adoptedOnce: true } }), shouldTrigger: true },
      { id: 'white-beard', state: makeState({ flags: { finishedIndoor: true } }), shouldTrigger: true },
      {
        id: 'old-collar',
        state: makeState({ flags: { reAbandoned: true }, reAbandonedAtMonth: 10, ageMonths: 16 }),
        shouldTrigger: true,
      },
      {
        id: 'old-collar',
        state: makeState({ flags: { reAbandoned: true }, reAbandonedAtMonth: 10, ageMonths: 15 }),
        shouldTrigger: false,
      },
      {
        id: 'litter-glimmer',
        state: makeState({
          phase: 'archive',
          litter: Array.from({ length: 4 }, (_, i) => makeSibling({ id: `s-${i}` })),
        }),
        archives: Array.from({ length: 4 }, (_, i) =>
          makeArchive({
            id: `a-${i}`,
            siblings: Array.from({ length: 4 }, (_, j) => makeSibling({ id: `a-${i}-s-${j}` })),
          }),
        ),
        shouldTrigger: true,
      },
    ];

    for (const sc of witnessScenarios) {
      const archives = sc.archives ?? [];
      const priorSiblings = archives.reduce((sum, a) => sum + a.siblings.length, 0);
      const expectedChallenges = computeChallengeIds(sc.state, archives.length, priorSiblings, {});
      expect(expectedChallenges.includes(sc.id), `computeChallengeIds ${sc.id}`).toBe(sc.shouldTrigger);

      const { achievements } = evaluateAchievements({
        state: sc.state,
        archives,
        codex: {},
        prevAchievements: {},
      });
      expect(Boolean(achievements[sc.id]?.unlocked), `evaluateAchievements ${sc.id}`).toBe(sc.shouldTrigger);
    }
  });

  it('12 项 career 成就达标触发、未达标不误触发', () => {
    // 1. first-life & 2. three-lives: 未死未归档不触发
    const ongoing = makeState({ phase: 'stray', death: null });
    expect(evaluateAchievements({ state: ongoing, archives: [], codex: {}, prevAchievements: {} }).achievements['first-life']).toBeUndefined();
    expect(
      evaluateAchievements({
        state: null,
        archives: [makeArchive({ id: 'a1' }), makeArchive({ id: 'a2' })],
        codex: {},
        prevAchievements: {},
      }).achievements['three-lives'],
    ).toBeUndefined();
    expect(
      evaluateAchievements({
        state: null,
        archives: [makeArchive({ id: 'a1' }), makeArchive({ id: 'a2' }), makeArchive({ id: 'a3' })],
        codex: {},
        prevAchievements: {},
      }).achievements['three-lives']?.unlocked,
    ).toBe(true);

    // 3. ten-years-stray
    expect(evaluateAchievements({ state: makeState({ ageMonths: 119 }), archives: [], codex: {}, prevAchievements: {} }).achievements['ten-years-stray']).toBeUndefined();
    expect(evaluateAchievements({ state: makeState({ ageMonths: 120 }), archives: [], codex: {}, prevAchievements: {} }).achievements['ten-years-stray']?.unlocked).toBe(true);

    // 4. territory-roamer (单局 >=3 领地 或 全局 8 领地)
    expect(
      evaluateAchievements({
        state: makeState({ visitedTerritories: ['old-compound', 'wet-market'] }),
        archives: [],
        codex: {},
        prevAchievements: {},
      }).achievements['territory-roamer'],
    ).toBeUndefined();
    expect(
      evaluateAchievements({
        state: makeState({ visitedTerritories: ['old-compound', 'wet-market', 'campus'] }),
        archives: [],
        codex: {},
        prevAchievements: {},
      }).achievements['territory-roamer']?.unlocked,
    ).toBe(true);
    const allTerritoriesCodex: CodexProgressMap = Object.fromEntries(
      TERRITORIES.map((t) => [`territory:${t.id}`, { unlocked: true, unlockedAt: '2026-01-01T00:00:00.000Z', count: 1 }]),
    );
    expect(
      evaluateAchievements({ state: null, archives: [], codex: allTerritoriesCodex, prevAchievements: {} }).achievements['territory-roamer']?.unlocked,
    ).toBe(true);

    // 5. territory-master-85
    expect(evaluateAchievements({ state: makeState({ territoryFamiliarity: 84, maxFamiliarity: 84 }), archives: [], codex: {}, prevAchievements: {} }).achievements['territory-master-85']).toBeUndefined();
    expect(evaluateAchievements({ state: makeState({ territoryFamiliarity: 60, maxFamiliarity: 85 }), archives: [], codex: {}, prevAchievements: {} }).achievements['territory-master-85']?.unlocked).toBe(true);

    // 6. perk-collector
    expect(evaluateAchievements({ state: makeState({ unlockedPerkIds: ['campus-feeding'] }), archives: [], codex: {}, prevAchievements: {} }).achievements['perk-collector']).toBeUndefined();
    expect(
      evaluateAchievements({
        state: makeState({ unlockedPerkIds: ['campus-feeding', 'market-stall-scrap'] }),
        archives: [],
        codex: {},
        prevAchievements: {},
      }).achievements['perk-collector']?.unlocked,
    ).toBe(true);

    // 7. street-celebrity
    expect(evaluateAchievements({ state: makeState({ flags: { internetFamous: false } }), archives: [], codex: {}, prevAchievements: {} }).achievements['street-celebrity']).toBeUndefined();
    expect(evaluateAchievements({ state: makeState({ flags: { internetFamous: true } }), archives: [], codex: {}, prevAchievements: {} }).achievements['street-celebrity']?.unlocked).toBe(true);

    // 8. tnr-survivor
    expect(
      evaluateAchievements({
        state: makeState({ flags: { neutered: true }, months: makeMonths(5) }),
        archives: [],
        codex: {},
        prevAchievements: {},
      }).achievements['tnr-survivor'],
    ).toBeUndefined();
    expect(
      evaluateAchievements({
        state: makeState({ flags: { neutered: true }, months: makeMonths(6) }),
        archives: [],
        codex: {},
        prevAchievements: {},
      }).achievements['tnr-survivor']?.unlocked,
    ).toBe(true);

    // 9. sibling-fate-weaver
    expect(
      evaluateAchievements({
        state: makeState({
          litter: [makeSibling({ relation: 'parted', milestones: [{ ageMonths: 3, text: '早逝', revealed: true, kind: 'faded' }] })],
        }),
        archives: [],
        codex: {},
        prevAchievements: {},
      }).achievements['sibling-fate-weaver'],
    ).toBeUndefined();
    expect(
      evaluateAchievements({
        state: makeState({ litter: [makeSibling({ relation: 'altered', alteredByPlayer: true })] }),
        archives: [],
        codex: {},
        prevAchievements: {},
      }).achievements['sibling-fate-weaver']?.unlocked,
    ).toBe(true);

    // 10. all-endings
    const threeEndings: LifeArchive[] = (['indoor-natural', 'stray-natural', 'stray-accident'] as EndingType[]).map(
      (et, idx) => makeArchive({ id: `e-${idx}`, endingType: et }),
    );
    expect(evaluateAchievements({ state: null, archives: threeEndings, codex: {}, prevAchievements: {} }).achievements['all-endings']).toBeUndefined();
    expect(
      evaluateAchievements({
        state: null,
        archives: [...threeEndings, makeArchive({ id: 'e-3', endingType: 're-abandoned' })],
        codex: {},
        prevAchievements: {},
      }).achievements['all-endings']?.unlocked,
    ).toBe(true);

    // 11. species-both (未完成的运行中异物种不算)
    expect(
      evaluateAchievements({
        state: makeState({ species: 'dog', breedId: 'dog-tugou', phase: 'stray', death: null }),
        archives: [makeArchive({ id: 'cat-1', species: 'cat' })],
        codex: {},
        prevAchievements: {},
      }).achievements['species-both'],
    ).toBeUndefined();
    expect(
      evaluateAchievements({
        state: null,
        archives: [makeArchive({ id: 'cat-1', species: 'cat' }), makeArchive({ id: 'dog-1', species: 'dog', breedId: 'dog-tugou' })],
        codex: {},
        prevAchievements: {},
      }).achievements['species-both']?.unlocked,
    ).toBe(true);

    // 12. codex-half（半数门槛：Math.ceil(CODEX_ENTRIES.length / 2) = 70 / 140）
    // 选取不会连带触发其它成就的条目（每物种最多 7 品种 + 7 领地 + 7 印记 + 非触发里程碑/终局 + 非触发徽章）
    const halfThreshold = Math.ceil(CODEX_ENTRIES.length / 2);
    const nonTriggerEntries = [
      ...CODEX_ENTRIES.filter((e) => e.category === 'breed' && e.glyph === 'cat').slice(0, 7),
      ...CODEX_ENTRIES.filter((e) => e.category === 'breed' && e.glyph === 'dog').slice(0, 7),
      ...CODEX_ENTRIES.filter((e) => e.id.startsWith('territory:')).slice(0, 7),
      ...CODEX_ENTRIES.filter((e) => e.id.startsWith('perk:')).slice(0, 7),
      ...CODEX_ENTRIES.filter(
        (e) =>
          e.category === 'milestone' &&
          e.id !== 'milestone:territory-master' &&
          e.id !== 'milestone:garage-engine-dodge',
      ),
      ...CODEX_ENTRIES.filter(
        (e) =>
          e.category === 'ending' &&
          ![
            'ending:re-abandoned',
            'ending:reunited-home',
            'ending:sanctuary-natural',
            'ending:traj-internet-famous',
            'ending:traj-sibling-bond',
            'ending:traj-wild-hardened',
            'ending:traj-temple-resident',
            'ending:traj-demolition-survivor',
            'ending:traj-hospital-companion',
            'ending:traj-park-colony',
          ].includes(e.id),
      ),
      ...CODEX_ENTRIES.filter((e) => e.category === 'badge' && e.id !== 'badge:codex-half'),
    ];
    const belowHalf = nonTriggerEntries.slice(0, halfThreshold - 1);
    expect(belowHalf).toHaveLength(halfThreshold - 1);
    const codexBelow: CodexProgressMap = Object.fromEntries(
      belowHalf.map((e) => [e.id, { unlocked: true, unlockedAt: '2026-01-01T00:00:00.000Z', count: 1 }]),
    );
    expect(evaluateAchievements({ state: null, archives: [], codex: codexBelow, prevAchievements: {} }).achievements['codex-half']).toBeUndefined();

    const atHalf = nonTriggerEntries.slice(0, halfThreshold);
    expect(atHalf).toHaveLength(halfThreshold);
    const codexAtHalf: CodexProgressMap = Object.fromEntries(
      atHalf.map((e) => [e.id, { unlocked: true, unlockedAt: '2026-01-01T00:00:00.000Z', count: 1 }]),
    );
    expect(evaluateAchievements({ state: null, archives: [], codex: codexAtHalf, prevAchievements: {} }).achievements['codex-half']?.unlocked).toBe(true);
  });

  it('syncBadgesIntoCodex 与 syncChallengesFromAchievements 双向保持一致且保留最早时间戳', () => {
    const achievements: AchievementMap = {
      'first-life': { unlocked: true, unlockedAt: '2026-03-01T00:00:00.000Z', firstRunId: 'run-1' },
      'spring-festival': { unlocked: true, unlockedAt: '2026-04-01T00:00:00.000Z', firstRunId: 'run-1' },
    };

    const synced = syncBadgesIntoCodex({}, achievements, {
      runId: 'run-1',
      countRun: true,
      wasRunSeen: false,
      now: '2026-05-01T00:00:00.000Z',
    });
    expect(synced.newlyUnlockedIds.sort()).toEqual(['badge:first-life', 'badge:spring-festival']);
    expect(synced.codex['badge:first-life']).toEqual({
      unlocked: true,
      unlockedAt: '2026-03-01T00:00:00.000Z',
      count: 1,
      firstRunId: 'run-1',
    });

    // 已见过同一局不再重复计 count
    const resynced = syncBadgesIntoCodex(synced.codex, achievements, {
      runId: 'run-1',
      countRun: true,
      wasRunSeen: true,
    });
    expect(resynced.newlyUnlockedIds).toEqual([]);
    expect(resynced.codex['badge:first-life'].count).toBe(1);

    // 反向同步回 ChallengeMap（保留旧的已解锁项，取较早时间戳）
    const challenges = syncChallengesFromAchievements(achievements, {
      'bare-winter': { unlocked: true, unlockedAt: '2026-02-01T00:00:00.000Z' },
      'spring-festival': { unlocked: true, unlockedAt: '2026-05-01T00:00:00.000Z' },
    });
    expect(Object.keys(challenges)).toHaveLength(12);
    expect(challenges['bare-winter'].unlocked).toBe(true);
    expect(challenges['spring-festival'].unlockedAt).toBe('2026-04-01T00:00:00.000Z');
    expect(challenges['campus-cat']).toEqual({ unlocked: false, unlockedAt: null });
  });
});

describe('生涯统计 computeCareerStats', () => {
  it('空档案返回全零且 longestLifeName 为 null', () => {
    expect(computeCareerStats([])).toEqual({
      totalLives: 0,
      catLives: 0,
      dogLives: 0,
      totalMonthsLived: 0,
      longestMonths: 0,
      longestLifeName: null,
      totalNamesCount: 0,
      uniqueNamesCount: 0,
      totalSiblingsWitnessed: 0,
      siblingsAlteredCount: 0,
      adoptedLivesCount: 0,
      endingCounts: {
        'indoor-natural': 0,
        'stray-natural': 0,
        'stray-accident': 0,
        're-abandoned': 0,
        'reunited-home': 0,
        'sanctuary-natural': 0,
      },
    });
  });

  it('多段生涯汇总精确统计猫狗次数、最长寿、名字去重、同窝改命、收养数与终局分布', () => {
    const archives: LifeArchive[] = [
      makeArchive({
        id: 'l-1',
        species: 'cat',
        breedId: 'cat-lihua',
        breedName: '中华田园猫',
        survivedMonths: 18,
        endingType: 'stray-accident',
        names: [
          { id: 'n1', name: '咪咪', giver: '路人', ageMonths: 4, year: 2026, month: 6, city: '北京城区' },
          { id: 'n2', name: '小花', giver: '摊主', ageMonths: 8, year: 2026, month: 10, city: '北京城区' },
        ],
        siblings: [makeSibling({ id: 's1' }), makeSibling({ id: 's2', alteredByPlayer: true, relation: 'altered' })],
      }),
      makeArchive({
        id: 'l-2',
        species: 'dog',
        breedId: 'dog-tugou',
        breedName: '中华田园犬',
        survivedMonths: 112,
        endingType: 'indoor-natural',
        trueName: '阿黄',
        names: [
          { id: 'n3', name: '小花', giver: '门卫', ageMonths: 6, year: 2026, month: 8, city: '北京城区' },
          { id: 'n4', name: '阿黄', giver: '家人', ageMonths: 14, year: 2027, month: 4, city: '北京城区', isTrueName: true },
        ],
        siblings: [
          makeSibling({ id: 's3', alteredByPlayer: true, relation: 'parted' }),
          makeSibling({ id: 's4', relation: 'reunited' }),
        ],
        challenges: ['through-iron-door'],
      }),
      makeArchive({
        id: 'l-3',
        species: 'cat',
        breedId: 'cat-calico',
        breedName: '三花猫',
        survivedMonths: 40,
        endingType: 're-abandoned',
        trueName: null,
        names: [{ id: 'n5', name: '咪咪', giver: '女生', ageMonths: 5, year: 2026, month: 7, city: '北京城区' }],
        siblings: [makeSibling({ id: 's5', relation: 'altered' })],
      }),
    ];

    const stats = computeCareerStats(archives);
    expect(stats).toEqual({
      totalLives: 3,
      catLives: 2,
      dogLives: 1,
      totalMonthsLived: 18 + 112 + 40,
      longestMonths: 112,
      longestLifeName: '阿黄',
      totalNamesCount: 5,
      uniqueNamesCount: 3, // 咪咪, 小花, 阿黄
      totalSiblingsWitnessed: 5,
      siblingsAlteredCount: 3, // s2 (alteredByPlayer+altered), s3 (alteredByPlayer), s5 (relation=altered)
      adoptedLivesCount: 2, // l-2 (indoor-natural + trueName) + l-3 (re-abandoned)
      endingCounts: {
        'indoor-natural': 1,
        'stray-natural': 0,
        'stray-accident': 1,
        're-abandoned': 1,
        'reunited-home': 0,
        'sanctuary-natural': 0,
      },
    });
  });
});
