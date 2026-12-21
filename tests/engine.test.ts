import { describe, expect, it } from 'vitest';
import type { GameState } from '../src/types';
import { createBirthState, cityTierOf } from '../src/engine/birth';
import { combineHazardEffects, computeWarnings, isEnforcementSweepMonth } from '../src/engine/calendar';
import { adoptionProbability, confirmTrueName, offerAdoption, resolveAdoptionStep } from '../src/engine/adoption';
import { chooseFinalDayItem, resolveIndoorChapter } from '../src/engine/indoor';
import { dismissOutcome } from '../src/engine/turn';
import { finalizeLife } from '../src/engine/finalize';
import { computeChallengeIds, killState } from '../src/engine/state';
import { mulberry32 } from '../src/engine/rng';
import { getIndoorChapter, getIndoorScene } from '../src/data/indoor';
import { getProvince } from '../src/data/regions';
import { appendName, decodeText, decodeToPlainText, distinctNameCount, getSensoryLevel, makeNameEntry, resolveEchoText } from '../src/sensory/codec';
import { loadArchives, loadEchoes, pushEcho } from '../src/storage/persistence';

function ready(seed: number): GameState {
  const base = createBirthState(seed);
  return {
    ...base,
    phase: 'stray',
    ageMonths: 24,
    stats: { hunger: 80, health: 90, energy: 60, trust: 100, mood: 70, enforcementHeat: 0 },
  };
}

function indoorReady(seed: number, chapter: number, homeBond: number, sceneIndex = 0): GameState {
  const base = ready(seed);
  return {
    ...base,
    phase: 'indoor',
    lifeRole: 'indoor',
    truename: '汤圆',
    indoor: {
      chapter,
      sceneIndex,
      homeBond,
      trueName: '汤圆',
      log: [],
      lastChoice: null,
      lastOutcome: null,
      reAbandonRisk: 0,
    },
  };
}

describe('出生摇号', () => {
  it('同一种子产生同一只动物（ID 除外）', () => {
    const a = createBirthState(12345);
    const b = createBirthState(12345);
    expect(a.breedId).toBe(b.breedId);
    expect(a.provinceCode).toBe(b.provinceCode);
    expect(a.city).toBe(b.city);
    expect(a.urban).toBe(b.urban);
    expect(a.sex).toBe(b.sex);
    expect(a.stats).toEqual(b.stats);
    expect(a.litter.map((s) => s.fateType)).toEqual(b.litter.map((s) => s.fateType));
  });

  it('自由设定可锁定品种 / 省市 / 城乡 / 出身', () => {
    const state = createBirthState(999, {
      breedId: 'cat-sphynx',
      provinceCode: 'BJ',
      urban: 'rural-village',
      origin: 'abandoned',
    });
    expect(state.breedId).toBe('cat-sphynx');
    expect(state.provinceCode).toBe('BJ');
    expect(state.urban).toBe('rural-village');
    expect(state.origin).toBe('abandoned');
    const province = getProvince('BJ');
    expect(province.cities.some((c) => c.name === state.city)).toBe(true);
    expect(cityTierOf(state)).toBeGreaterThanOrEqual(1);
  });

  it('同窝始终为 3 只兄弟姐妹，且命运节点初始未揭晓', () => {
    const state = createBirthState(7);
    expect(state.litter).toHaveLength(3);
    for (const sib of state.litter) {
      expect(sib.milestones.length).toBeGreaterThan(0);
      expect(sib.milestones.every((m) => !m.revealed)).toBe(true);
    }
  });

  it('所有统计值在 0–100 之间且无 NaN', () => {
    for (let seed = 0; seed < 200; seed += 1) {
      const state = createBirthState(seed);
      for (const value of Object.values(state.stats)) {
        expect(Number.isFinite(value)).toBe(true);
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(100);
      }
    }
  });
});

describe('街头日历预警', () => {
  const ctx = (provinceCode: string) => ({
    provinceCode,
    urban: 'metro-core' as const,
    lifeRole: 'stray' as const,
    seed: 42,
    ageMonths: 10,
  });

  it('北京 1 月触发春节空城与严寒', () => {
    const warnings = computeWarnings(ctx('BJ'), 1, 11);
    const types = warnings.map((w) => w.type);
    expect(types).toContain('spring-festival');
    expect(types).toContain('extreme-cold');
  });

  it('广州 7 月触发三伏酷暑与台风', () => {
    const types = computeWarnings(ctx('GD'), 8, 11).map((w) => w.type);
    expect(types).toContain('extreme-heat');
    expect(types).toContain('typhoon');
  });

  it('高校编制猫在 1 月额外触发断粮预警', () => {
    const warnings = computeWarnings({ ...ctx('BJ'), lifeRole: 'campus-cat' }, 1, 11);
    expect(warnings.map((w) => w.type)).toContain('campus-vacation');
  });

  it('合并危害后食源倍率与执法倍率保持在合理区间', () => {
    const warnings = computeWarnings(ctx('BJ'), 1, 11);
    const combined = combineHazardEffects(warnings);
    expect(combined.foodMultiplier).toBeGreaterThanOrEqual(0.2);
    expect(combined.foodMultiplier).toBeLessThanOrEqual(1.6);
    expect(combined.enforcementMultiplier).toBeGreaterThanOrEqual(0.3);
    expect(Number.isFinite(combined.coldStress)).toBe(true);
  });

  it('专项整治月按种子确定性推导', () => {
    const context = ctx('BJ');
    const first = isEnforcementSweepMonth(context, 20);
    const second = isEnforcementSweepMonth(context, 20);
    expect(first).toBe(second);
  });
});

describe('收养剧场 → 家养 → 告别', () => {
  it('高亲人度成年个体可以进入航空箱剧场', () => {
    let entered = false;
    for (let seed = 0; seed < 60 && !entered; seed += 1) {
      const state = ready(seed);
      expect(adoptionProbability(state)).toBeGreaterThan(0);
      const offered = offerAdoption(state, mulberry32(seed + 977));
      if (offered.phase === 'adoption') entered = true;
    }
    expect(entered).toBe(true);
  });

  it('3 步全部交付信任后进入定名仪式，定名后升 Lv.3', () => {
    let state: GameState | null = null;
    for (let seed = 0; seed < 80 && !state; seed += 1) {
      const offered = offerAdoption(ready(seed), mulberry32(seed + 31));
      if (offered.phase === 'adoption') state = offered;
    }
    expect(state).not.toBeNull();
    const start = state as GameState;

    let next = resolveAdoptionStep(start, 'sniff', mulberry32(1));
    next = resolveAdoptionStep(next, 'enter', mulberry32(2));
    next = resolveAdoptionStep(next, 'commit', mulberry32(3));
    expect(next.phase).toBe('adoption');
    expect(next.adoption?.step).toBe(4);

    const named = confirmTrueName(next, '汤圆');
    expect(named.phase).toBe('indoor');
    expect(named.lifeRole).toBe('indoor');
    expect(named.truename).toBe('汤圆');
    expect(named.names.some((n) => n.name === '汤圆' && n.isTrueName)).toBe(true);
    expect(getSensoryLevel(named)).toBe(3);
    expect(named.indoor?.chapter).toBe(1);
  });

  it('第三步撞笼逃离后回到街头，并标记害怕收养', () => {
    let state: GameState | null = null;
    for (let seed = 0; seed < 80 && !state; seed += 1) {
      const offered = offerAdoption(ready(seed), mulberry32(seed + 71));
      if (offered.phase === 'adoption') state = offered;
    }
    expect(state).not.toBeNull();
    let next = resolveAdoptionStep(state as GameState, 'sniff', mulberry32(11));
    next = resolveAdoptionStep(next, 'enter', mulberry32(12));
    next = resolveAdoptionStep(next, 'escape', mulberry32(13));
    expect(next.phase).toBe('stray');
    expect(next.adoption).toBeNull();
    expect(next.flags.escapedAdoption).toBe(true);
  });

  it('10 月龄前不提前触发收养，保留四季与分支体验窗口', () => {
    const young = { ...ready(3), ageMonths: 8 };
    expect(adoptionProbability(young)).toBe(0);
    expect(adoptionProbability(ready(3))).toBeGreaterThan(0);
  });

  it('第 1 步主动选择留在街上会平静返回街头，不标记害怕收养', () => {
    let state: GameState | null = null;
    for (let seed = 0; seed < 80 && !state; seed += 1) {
      const offered = offerAdoption(ready(seed), mulberry32(seed + 41));
      if (offered.phase === 'adoption') state = offered;
    }
    expect(state).not.toBeNull();
    const stayed = resolveAdoptionStep(state as GameState, 'stay-street', mulberry32(19));
    expect(stayed.phase).toBe('stray');
    expect(stayed.adoption).toBeNull();
    expect(stayed.flags.escapedAdoption).toBe(false);
  });

  it('第四章全部 3 幕之后进入最后一天，选满 2 件小事走向走马灯', () => {
    let state = indoorReady(2024, 4, 90, 0);
    const chapter = getIndoorChapter(4);
    expect(chapter.scenes).toHaveLength(3);
    for (let i = 0; i < chapter.scenes.length; i += 1) {
      const scene = getIndoorScene(4, i);
      state = resolveIndoorChapter(state, scene.choices[0].id, mulberry32(5 + i));
      if (i < chapter.scenes.length - 1) {
        expect(state.phase).toBe('indoor');
        expect(state.indoor?.sceneIndex).toBe(i + 1);
        expect(state.indoor?.lastOutcome?.title).toBe(scene.title);
      }
    }
    expect(state.phase).toBe('final-day');

    const first = chooseFinalDayItem(state, 'balcony-sun');
    expect(first.finalDayChosen).toEqual(['balcony-sun']);
    const second = chooseFinalDayItem(first, 'chin-on-hand');
    expect(second.phase).toBe('slideshow');
    expect(second.death).not.toBeNull();
    expect(second.flags.finishedIndoor).toBe(true);
    expect(second.death?.ageMonths).toBe(second.ageMonths);
  });

  it('低羁绊 + 家庭风浪终幕可触发二次弃养（概率存在但极低）', () => {
    let abandoned: GameState | null = null;
    for (let seed = 0; seed < 300 && !abandoned; seed += 1) {
      const state = indoorReady(seed, 3, 0, 2);
      const next = resolveIndoorChapter(state, 'escape', mulberry32(seed * 13 + 7));
      if (next.flags.reAbandoned) abandoned = next;
    }
    expect(abandoned).not.toBeNull();
    const result = abandoned as GameState;
    expect(result.phase).toBe('stray');
    expect(result.flags.hasFadedCollar).toBe(true);
    expect(result.indoor).toBeNull();
    expect(result.truename).toBe('汤圆');
    expect(result.reAbandonedAtMonth).not.toBeNull();
    expect(getSensoryLevel(result)).toBe(3);
  });

  it('事件结算后 dismissOutcome 会推进到里程碑或收养', () => {
    const state = ready(555);
    const withOutcome: GameState = {
      ...state,
      phase: 'stray',
      ageMonths: 6,
      lastOutcome: { text: '测试', footnote: '测试注脚', effects: [] },
    };
    const next = dismissOutcome(withOutcome, mulberry32(1));
    expect(['milestone', 'adoption', 'stray']).toContain(next.phase);
    expect(next.lastOutcome).toBeNull();
  });
});

describe('终局收口与挑战判定', () => {
  it('生命档案字段完整，并生成前世爪印', () => {
    const dead = killState(ready(2025), '一个寒冷的夜里，你没有再醒来', false);
    const result = finalizeLife(dead, {}, 0, 0);
    expect(result.archive.id).toBe(dead.id);
    expect(result.archive.survivedMonths).toBeGreaterThan(0);
    expect(result.archive.months.length).toBeGreaterThanOrEqual(0);
    expect(result.archive.texture.length).toBeGreaterThan(0);
    expect(result.archive.epitaph.length).toBeGreaterThan(0);
    expect(result.echo.displayName.length).toBeGreaterThan(0);
    expect(['warm-shelter', 'feeding-spot', 'danger-warning']).toContain(result.echo.boonType);
    expect(Array.isArray(result.unlockedChallengeIds)).toBe(true);
  });

  it('挑战判定覆盖春节、五名、身份分支、南迁、旧项圈与同窝微光', () => {
    const base = ready(77);
    const names = ['咪咪', '大黄', '小白', '汤圆', '球球'].map((name, index) =>
      makeNameEntry(name, `路人${index}`, { ...base, ageMonths: index + 3 }, index === 4),
    );
    const state: GameState = {
      ...base,
      ageMonths: 30,
      lifeRole: 'campus-cat',
      names,
      flags: {
        ...base.flags,
        springFestivalSurvived: true,
        adoptedOnce: true,
        reAbandoned: true,
        finishedIndoor: true,
        truckMigrated: true,
        movedSouth: true,
      },
      reAbandonedAtMonth: 20,
    };
    const ids = computeChallengeIds(state, 4, 20, {});
    expect(ids).toEqual(
      expect.arrayContaining([
        'spring-festival',
        'five-names',
        'campus-cat',
        'southbound',
        'through-iron-door',
        'white-beard',
        'old-collar',
        'litter-glimmer',
      ]),
    );
  });

  it('已解锁徽章在重算时保持解锁', () => {
    const ids = computeChallengeIds(ready(9), 0, 0, {
      'street-boss': { unlocked: true, unlockedAt: '2026-01-01T00:00:00.000Z' },
    });
    expect(ids).toContain('street-boss');
  });
});

describe('感官解码与名字账本', () => {
  it('Lv.0 只听到失真词，Lv.3 完全听清', () => {
    const text = '门后传来{{human:新家|奇怪的味道}}的声音';
    const low = decodeText(text, 0);
    expect(low.segments.some((s) => s.kind === 'distorted')).toBe(true);
    expect(low.segments.every((s) => s.text !== '新家')).toBe(true);
    const high = decodeText(text, 3);
    expect(high.segments.some((s) => s.kind === 'distorted')).toBe(false);
    expect(decodeToPlainText(text, 3)).toBe('门后传来新家的声音');
  });

  it('感官等级随亲人度与家养阶段提升', () => {
    const base = ready(1);
    expect(getSensoryLevel({ ...base, stats: { ...base.stats, trust: 10 } })).toBe(0);
    expect(getSensoryLevel({ ...base, stats: { ...base.stats, trust: 50 } })).toBe(2);
    expect(getSensoryLevel({ ...base, stats: { ...base.stats, trust: 90 } })).toBe(3);
    expect(getSensoryLevel({ ...base, lifeRole: 'indoor' })).toBe(3);
  });

  it('前世爪印名字可注入事件文本', () => {
    expect(resolveEchoText('墙上有{{echo}}留下的气味', '西门07')).toBe('墙上有西门07留下的气味');
    expect(resolveEchoText('墙上有{{echo}}留下的气味', null)).toContain('那只先来的同类');
  });

  it('名字账本去重与计数', () => {
    const base = ready(2);
    const one = makeNameEntry('咪咪', '阿姨', base);
    const same = makeNameEntry('咪咪', '阿姨', base);
    const other = makeNameEntry('咪咪', '学生', base);
    const ledger = appendName(appendName([], one), same);
    expect(ledger).toHaveLength(1);
    const more = appendName(ledger, other);
    expect(more).toHaveLength(2);
    expect(distinctNameCount(more)).toBe(1);
  });
});

describe('本地存储降级', () => {
  it('无 window 环境下读写不抛错（Node 单测环境）', () => {
    expect(loadEchoes()).toEqual([]);
    expect(loadArchives()).toEqual([]);
    const echo = {
      id: 'echo-test',
      provinceCode: 'BJ',
      city: '北京城区',
      climateZone: 'cold-temperate' as const,
      species: 'cat' as const,
      displayName: '汤圆',
      survivedMonths: 24,
      endingType: 'stray-natural' as const,
      boonType: 'warm-shelter' as const,
      epitaph: '它来过。',
    };
    expect(pushEcho(echo).length).toBe(1);
  });
});
