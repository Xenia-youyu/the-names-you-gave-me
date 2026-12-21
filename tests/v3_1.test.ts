import { describe, expect, it } from 'vitest';
import type { ActionId, CodexProgressMap, GameState, LifeArchive } from '../src/types';
import { BREEDS, getBreed } from '../src/data/breeds';
import { EVENT_MAP } from '../src/data/events';
import { ACHIEVEMENTS } from '../src/data/achievements';
import { CODEX_ENTRIES } from '../src/data/codex';
import { ADOPTION_STEPS, FINAL_DAY_ITEMS } from '../src/data/adoption';
import { getIndoorScene } from '../src/data/indoor';
import {
  acknowledgeMilestone,
  adaptabilityStageOf,
  applyEffects,
  applyFamiliarity,
  chooseAction,
  chooseFinalDayItem,
  confirmTrueName,
  createBirthState,
  dismissOutcome,
  effectiveWildAdaptability,
  evaluateAchievements,
  evaluateRunCodex,
  initialWildAdaptability,
  isFragileOriginStart,
  MAX_SINGLE_EVENT_ENERGY_LOSS,
  MAX_SINGLE_EVENT_HEALTH_LOSS,
  MAX_SINGLE_EVENT_HUNGER_LOSS,
  mulberry32,
  previewWarnings,
  primaryOriginForBreed,
  resolveAdoptionStep,
  resolveEventChoice,
  resolveIndoorChapter,
  scaleStreetStatDelta,
  streetHazardLossMultiplier,
} from '../src/engine';
import { migrateLegacyData } from '../src/storage/migration';

const NEW_V3_1_BREED_IDS = ['cat-black', 'cat-fold', 'dog-frenchie', 'dog-border'];
const NEW_V3_1_ACHIEVEMENT_IDS = [
  'wild-hardened-12m',
  'black-cat-home',
  'fold-gentle-years',
  'frenchie-summer',
  'border-polyglot',
  'fragile-survivor',
  'cat-collector-half',
  'dog-collector-half',
];

function preparedAction(state: GameState): ActionId {
  const warnings = previewWarnings(state);
  const severe = warnings.some((warning) => warning.severity >= 0.6);
  if (state.stats.health < 35) return 'rest';
  if (state.flags.sick && state.stats.energy < 40) return 'rest';
  if (state.stats.enforcementHeat >= 55) return 'rest';
  if (severe && state.shelterLevel < 2 && state.stats.energy > 25) return 'build-shelter';
  if (state.stats.hunger < 55) return state.stats.energy > 22 ? 'scavenge' : 'beg';
  if (state.stats.trust < 42) return 'beg';
  if (state.stats.trust < 70) return 'follow-human';
  if (state.stats.energy < 45) return 'rest';
  return state.shelterLevel < 2 ? 'build-shelter' : 'patrol';
}

function simulateBreedRun(breedId: string, seed: number): GameState {
  const rng = mulberry32(seed * 9973 + 17);
  let state: GameState = { ...createBirthState(seed, { breedId }), phase: 'stray' };
  let guard = 0;

  while (state.phase !== 'slideshow' && guard < 2400) {
    guard += 1;
    switch (state.phase) {
      case 'stray': {
        state = chooseAction(state, preparedAction(state), rng).state;
        break;
      }
      case 'event': {
        const event = EVENT_MAP[state.pendingEventId as string];
        const choice = event.choices[0];
        state = resolveEventChoice(state, choice.id, rng).state;
        if (state.phase !== 'slideshow') state = dismissOutcome(state, rng);
        break;
      }
      case 'milestone': {
        state = acknowledgeMilestone(state, rng);
        break;
      }
      case 'adoption': {
        if (!state.adoption) {
          state = { ...state, phase: 'stray' };
          break;
        }
        if (state.adoption.step >= 4) {
          state = confirmTrueName(state, '汤圆');
          break;
        }
        const step = ADOPTION_STEPS[state.adoption.step - 1];
        state = resolveAdoptionStep(state, step.choices[0].id, rng);
        break;
      }
      case 'indoor': {
        const chapter = state.indoor?.chapter ?? 1;
        if (chapter > 4) {
          state = { ...state, phase: 'final-day' };
          break;
        }
        const scene = getIndoorScene(chapter, state.indoor?.sceneIndex ?? 0);
        state = resolveIndoorChapter(state, scene.choices[0].id, rng);
        break;
      }
      case 'final-day': {
        const item = FINAL_DAY_ITEMS.find((entry) => !state.finalDayChosen.includes(entry.id));
        if (!item) {
          state = { ...state, phase: 'slideshow' };
          break;
        }
        state = chooseFinalDayItem(state, item.id);
        break;
      }
      default:
        state = { ...state, phase: 'stray' };
        break;
    }
  }
  expect(guard, `${breedId} seed=${seed} 不应状态机死锁`).toBeLessThan(2400);
  return state;
}

describe('V3.1 · 首批 4 新品种与真实出身分布', () => {
  it('新增 4 品种字段完整、专属事件 12 条全部存在且不重复', () => {
    const seenEventIds = new Set<string>();
    for (const id of NEW_V3_1_BREED_IDS) {
      const breed = getBreed(id);
      expect(breed.exclusiveEventIds).toHaveLength(3);
      expect(breed.wildAdaptability).toBeGreaterThanOrEqual(0.35);
      expect(breed.wildAdaptability).toBeLessThanOrEqual(1.15);
      expect(breed.maxHardenedAdaptability).toBeGreaterThanOrEqual(breed.wildAdaptability);

      for (const eid of breed.exclusiveEventIds) {
        expect(seenEventIds.has(eid)).toBe(false);
        seenEventIds.add(eid);
        const ev = EVENT_MAP[eid];
        expect(ev, `缺少专属事件 ${eid}`).toBeDefined();
        expect(ev.conditions?.breedIds).toContain(id);
      }
    }
    expect(seenEventIds.size).toBe(12);
  });

  it('宿命降生中精品弃养宠严格匹配真实弃养/走失/繁殖场出身，且不落入 born-outdoors', () => {
    const fancyIds = ['cat-bsh', 'cat-ragdoll', 'cat-sphynx', 'cat-fold', 'dog-frenchie', 'dog-border'];
    for (const breedId of fancyIds) {
      expect(primaryOriginForBreed(getBreed(breedId))).not.toBe('born-outdoors');
      for (let seed = 1; seed <= 30; seed += 1) {
        const s = createBirthState(seed, { breedId });
        expect(['abandoned', 'lost', 'breeder-reject'], `${breedId} seed=${seed}`).toContain(s.origin);
      }
    }

    // 原生田园系多数为街头原生出生
    let outdoorsCount = 0;
    for (let seed = 1; seed <= 40; seed += 1) {
      if (createBirthState(seed, { breedId: 'cat-lihua' }).origin === 'born-outdoors') {
        outdoorsCount += 1;
      }
    }
    expect(outdoorsCount).toBeGreaterThanOrEqual(24);
  });
});

describe('V3.1 · 动态野外适应性缩放、慢野化与防秒杀护栏', () => {
  it('品种 × 出身双因子决定初期适应性，随街头月龄与熟悉度缓慢野化并受先天上限约束', () => {
    const fold = getBreed('cat-fold');
    const lihua = getBreed('cat-lihua');
    const foldAbandoned = initialWildAdaptability(fold, 'abandoned');
    const lihuaOutdoors = initialWildAdaptability(lihua, 'born-outdoors');

    expect(foldAbandoned).toBeLessThan(0.5);
    expect(isFragileOriginStart(fold, 'abandoned')).toBe(true);
    expect(lihuaOutdoors).toBeGreaterThan(1.0);
    expect(isFragileOriginStart(lihua, 'born-outdoors')).toBe(false);

    const earlyState = createBirthState(7, { breedId: 'cat-fold', origin: 'abandoned' });
    const midState: GameState = { ...earlyState, ageMonths: 10, territoryFamiliarity: 50 };
    const lateState: GameState = { ...earlyState, ageMonths: 24, territoryFamiliarity: 90 };

    const effEarly = effectiveWildAdaptability(earlyState);
    const effMid = effectiveWildAdaptability(midState);
    const effLate = effectiveWildAdaptability(lateState);

    expect(effMid).toBeGreaterThan(effEarly);
    expect(effLate).toBeGreaterThan(effMid);
    expect(effLate).toBeLessThanOrEqual(fold.maxHardenedAdaptability);
    expect(adaptabilityStageOf(earlyState).shortLabel).toBe('野外脆弱');
    expect(adaptabilityStageOf({ ...lateState, flags: { ...lateState.flags, wildHardened: true } }).shortLabel).toBe(
      '脱娇野化',
    );
  });

  it('事件负向生存损耗按适应性与领地放大，受防秒杀硬上限保护，且高吸引力品种获得人际亲和补偿', () => {
    const fragile = {
      ...createBirthState(11, { breedId: 'dog-frenchie', origin: 'breeder-reject' }),
      territory: 'riverbank-bridge' as const,
      ageMonths: 2,
      territoryFamiliarity: 5,
    };
    const native = {
      ...createBirthState(11, { breedId: 'cat-lihua', origin: 'born-outdoors' }),
      territory: 'campus' as const,
      ageMonths: 2,
      territoryFamiliarity: 80,
    };

    expect(streetHazardLossMultiplier(fragile)).toBeGreaterThan(1.35);
    expect(streetHazardLossMultiplier(fragile)).toBeLessThanOrEqual(1.5);
    expect(streetHazardLossMultiplier(native)).toBeLessThan(1.0);

    // 同一场负面事件，法斗掉血多于狸花
    const fragileHit = scaleStreetStatDelta({ health: -10, hunger: -8, trust: 10 }, fragile);
    const nativeHit = scaleStreetStatDelta({ health: -10, hunger: -8, trust: 10 }, native);
    expect(fragileHit.health!).toBeLessThan(nativeHit.health!);
    expect(fragileHit.hunger!).toBeLessThan(nativeHit.hunger!);
    // 法斗高吸引力获得正向 trust 补偿
    expect(fragileHit.trust!).toBeGreaterThan(nativeHit.trust!);

    // 超大负值受单次防秒杀硬上限截断
    const hugeHit = scaleStreetStatDelta({ health: -25, hunger: -25, energy: -25 }, fragile);
    expect(hugeHit.health).toBe(MAX_SINGLE_EVENT_HEALTH_LOSS);
    expect(hugeHit.hunger).toBe(MAX_SINGLE_EVENT_HUNGER_LOSS);
    expect(hugeHit.energy).toBe(MAX_SINGLE_EVENT_ENERGY_LOSS);

    // 实际走 applyEffects 时街头阶段自动套用缩放，家养阶段不缩放
    const rng = mulberry32(42);
    const strayApplied = applyEffects({ ...fragile, phase: 'stray' }, { health: -10 }, rng);
    const indoorApplied = applyEffects({ ...fragile, phase: 'indoor' }, { health: -10 }, rng);
    expect(strayApplied.state.stats.health).toBeLessThan(indoorApplied.state.stats.health);
  });

  it('边牧「过人眼色」获得 +35% 熟悉度增速', () => {
    const border = createBirthState(3, { breedId: 'dog-border' });
    const tugou = createBirthState(3, { breedId: 'dog-tugou' });
    const bAfter = applyFamiliarity(border, 10);
    const tAfter = applyFamiliarity(tugou, 10);
    expect(bAfter.territoryFamiliarity - border.territoryFamiliarity).toBe(14);
    expect(tAfter.territoryFamiliarity - tugou.territoryFamiliarity).toBe(10);
  });
});

describe('V3.1 · 8 项新成就、轨迹、里程碑与旧档无损兼容', () => {
  it('全部 8 项 V3.1 新成就精准触发且不误触发', () => {
    for (const id of NEW_V3_1_ACHIEVEMENT_IDS) {
      expect(ACHIEVEMENTS.some((a) => a.id === id)).toBe(true);
    }

    const base = createBirthState(9, { breedId: 'cat-fold', origin: 'abandoned' });
    // wild-hardened-12m + milestone:wild-hardened + ending:traj-wild-hardened
    const hardenedState: GameState = {
      ...base,
      ageMonths: 13,
      flags: { ...base.flags, wildHardened: true, summerSurvived: true },
    };
    const codexRes = evaluateRunCodex(hardenedState, {});
    expect(codexRes.codex['ending:traj-wild-hardened']?.unlocked).toBe(true);
    expect(codexRes.codex['milestone:wild-hardened']?.unlocked).toBe(true);
    expect(codexRes.codex['milestone:first-summer']?.unlocked).toBe(true);

    const achHardened = evaluateAchievements({
      state: hardenedState,
      archives: [],
      codex: codexRes.codex,
      prevAchievements: {},
    }).achievements;
    expect(achHardened['wild-hardened-12m']?.unlocked).toBe(true);
    expect(achHardened['fold-gentle-years']).toBeUndefined();

    // fold-gentle-years + fragile-survivor
    const foldOld: GameState = { ...base, ageMonths: 36 };
    const achFold = evaluateAchievements({
      state: foldOld,
      archives: [],
      codex: {},
      prevAchievements: {},
    }).achievements;
    expect(achFold['fold-gentle-years']?.unlocked).toBe(true);
    expect(achFold['fragile-survivor']?.unlocked).toBe(true);

    // black-cat-home
    const blackHome: GameState = {
      ...createBirthState(5, { breedId: 'cat-black' }),
      flags: { ...base.flags, finishedIndoor: true },
    };
    expect(
      evaluateAchievements({ state: blackHome, archives: [], codex: {}, prevAchievements: {} })
        .achievements['black-cat-home']?.unlocked,
    ).toBe(true);

    // frenchie-summer
    const frenchieSummer: GameState = {
      ...createBirthState(6, { breedId: 'dog-frenchie' }),
      flags: { ...base.flags, summerSurvived: true },
    };
    expect(
      evaluateAchievements({ state: frenchieSummer, archives: [], codex: {}, prevAchievements: {} })
        .achievements['frenchie-summer']?.unlocked,
    ).toBe(true);

    // border-polyglot
    const borderFast: GameState = {
      ...createBirthState(8, { breedId: 'dog-border' }),
      ageMonths: 9,
      territoryFamiliarity: 78,
      maxFamiliarity: 78,
      stats: { ...base.stats, trust: 72 },
    };
    expect(
      evaluateAchievements({ state: borderFast, archives: [], codex: {}, prevAchievements: {} })
        .achievements['border-polyglot']?.unlocked,
    ).toBe(true);

    // cat-collector-half & dog-collector-half (8+ unlocked per species)
    const eightCats: CodexProgressMap = Object.fromEntries(
      BREEDS.filter((b) => b.species === 'cat')
        .slice(0, 8)
        .map((b) => [`breed:${b.id}`, { unlocked: true, unlockedAt: '2026-06-01T00:00:00.000Z', count: 1 }]),
    );
    const eightDogs: CodexProgressMap = Object.fromEntries(
      BREEDS.filter((b) => b.species === 'dog')
        .slice(0, 8)
        .map((b) => [`breed:${b.id}`, { unlocked: true, unlockedAt: '2026-06-01T00:00:00.000Z', count: 1 }]),
    );
    expect(
      evaluateAchievements({ state: null, archives: [], codex: eightCats, prevAchievements: {} })
        .achievements['cat-collector-half']?.unlocked,
    ).toBe(true);
    expect(
      evaluateAchievements({ state: null, archives: [], codex: eightDogs, prevAchievements: {} })
        .achievements['dog-collector-half']?.unlocked,
    ).toBe(true);
  });

  it('旧版 V3.0 已解锁 codex-half 存档迁入 V3.1（87 条图鉴）后永不回退，且归档保留新字段', () => {
    const legacyArchive: LifeArchive = {
      id: 'legacy-v3-arch',
      breedId: 'cat-fold',
      breedName: '弃养苏格兰折耳猫',
      species: 'cat',
      provinceName: '北京',
      city: '北京城区',
      urban: 'metro-core',
      bornAt: '2026 年',
      diedAt: '2028 年 3 月',
      survivedMonths: 26,
      avgWildLifeMonths: 30,
      endingType: 'stray-natural',
      cause: '年老',
      names: [],
      months: [],
      siblings: [],
      challenges: [],
      texture: 'warm',
      hex: '#C9A227',
      trueName: null,
      epitaph: '熬过了风雪。',
      highlights: [],
      origin: 'abandoned',
      wildHardened: true,
      summerSurvived: true,
    };

    const migrated = migrateLegacyData({
      existingAchievements: {
        'codex-half': { unlocked: true, unlockedAt: '2026-05-01T00:00:00.000Z', firstRunId: 'old-run' },
      },
      archives: [legacyArchive],
    });
    expect(CODEX_ENTRIES.length).toBe(140);
    expect(migrated.achievements['codex-half']?.unlocked).toBe(true);
    expect(migrated.achievements['codex-half']?.unlockedAt).toBe('2026-05-01T00:00:00.000Z');
    expect(migrated.codex['ending:traj-wild-hardened']?.unlocked).toBe(true);
    expect(migrated.codex['milestone:wild-hardened']?.unlocked).toBe(true);
    expect(migrated.codex['milestone:first-summer']?.unlocked).toBe(true);
    expect(migrated.achievements['wild-hardened-12m']?.unlocked).toBe(true);
    expect(migrated.achievements['fragile-survivor']?.unlocked).toBe(true);
  });
});

describe('V3.1 · 平衡校准：精品脆皮生存难度高于田园原住民且保持可玩', () => {
  it('4 个新品种均能完整跑通终局无死锁，且 5 星精品宠（折耳/法斗）平均街头月龄低于 1 星狸花', () => {
    const lihuaRuns = Array.from({ length: 30 }, (_, i) => simulateBreedRun('cat-lihua', i + 10));
    const foldRuns = Array.from({ length: 30 }, (_, i) => simulateBreedRun('cat-fold', i + 10));
    const frenchieRuns = Array.from({ length: 30 }, (_, i) => simulateBreedRun('dog-frenchie', i + 10));
    const blackRuns = Array.from({ length: 10 }, (_, i) => simulateBreedRun('cat-black', i + 10));
    const borderRuns = Array.from({ length: 10 }, (_, i) => simulateBreedRun('dog-border', i + 10));

    const avgStray = (runs: GameState[]) => {
      const strayOnly = runs.filter((r) => !r.flags.adoptedOnce);
      const list = strayOnly.length > 0 ? strayOnly : runs;
      return list.reduce((sum, r) => sum + r.ageMonths, 0) / list.length;
    };

    const lihuaAvg = avgStray(lihuaRuns);
    const foldAvg = avgStray(foldRuns);
    const frenchieAvg = avgStray(frenchieRuns);

    // 精品 5 星宠野外生存显著更难，但并非不可玩（仍有人撑到 12 月龄或被收养）
    expect(foldAvg).toBeLessThan(lihuaAvg);
    expect(frenchieAvg).toBeLessThan(lihuaAvg);
    expect(foldRuns.some((r) => r.ageMonths >= 12 || r.flags.adoptedOnce)).toBe(true);
    expect(frenchieRuns.some((r) => r.ageMonths >= 12 || r.flags.adoptedOnce)).toBe(true);
    expect(blackRuns.every((r) => r.death !== null)).toBe(true);
    expect(borderRuns.every((r) => r.death !== null)).toBe(true);
  }, 15000);
});
