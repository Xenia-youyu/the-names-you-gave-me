import { describe, expect, it } from 'vitest';
import type { GameState, TerritoryId } from '../src/types';
import {
  adoptionProbability,
  applyEffects,
  changeTerritory,
  chooseAction,
  createBirthState,
  freezeAdoptionCeiling,
  migrateProvince,
  mulberry32,
  resolveEventChoice,
} from '../src/engine';
import { EVENT_MAP, isEventEligible, type EventContext } from '../src/data/events';
import { LANDMARK_EVENTS } from '../src/data/events/landmark';
import { pickWeightedOutcome } from '../src/data/events';
import { isPerkActive, perkAccidentMul, perkHungerDecayMul, ownedPerksOf } from '../src/data/perks';
import { normalizeGameState } from '../src/storage/persistence';
import { decodeToPlainText, resolveEchoText } from '../src/sensory/codec';

function stray(seed = 3): GameState {
  return { ...createBirthState(seed), phase: 'stray', timeOfDay: 'night' };
}

function ctx(over: Partial<EventContext> = {}): EventContext {
  return {
    species: 'cat',
    breedId: 'cat-lihua',
    provinceCode: 'BJ',
    climateZone: 'cold-temperate',
    urban: 'suburban-old',
    role: 'stray',
    month: 5,
    ageMonths: 12,
    trust: 60,
    enforcementHeat: 0,
    shelterLevel: 0,
    flags: {},
    usedOnce: [],
    legacyEchoId: null,
    territory: 'riverbank-bridge',
    familiarity: 30,
    socialHabit: 'fluid',
    timeOfDay: 'night',
    encounterCounts: {},
    activePerks: [],
    recentEventIds: [],
    ...over,
  };
}

/** 用同一份随机序列跑一个夜晚，返回完整结算结果（用于同种子对照实验） */
function nightRun(state: GameState, seed: number) {
  return chooseAction(state, 'rest', mulberry32(seed));
}

function eventState(base: GameState, eventId: string): GameState {
  return { ...base, phase: 'event', pendingEventId: eventId };
}

describe('V2.1 · 偶遇计数', () => {
  it('incrementEncounter 按 delta 累进，且结算摘要不泄露内部英文 key', () => {
    let state = stray(5);
    const first = applyEffects(state, { incrementEncounter: { key: 'river-angler' } }, mulberry32(1));
    state = first.state;
    expect(state.encounterCounts['river-angler']).toBe(1);
    expect(first.summaries.some((s) => s.includes('河边钓鱼佬'))).toBe(true);
    expect(first.summaries.some((s) => /[a-z]+-[a-z]+/.test(s))).toBe(false);
    state = applyEffects(state, { incrementEncounter: { key: 'river-angler' } }, mulberry32(1)).state;
    expect(state.encounterCounts['river-angler']).toBe(2);
    state = applyEffects(state, { incrementEncounter: { key: 'river-angler', delta: 5 } }, mulberry32(1)).state;
    expect(state.encounterCounts['river-angler']).toBe(7);
  });

  it('河边钓鱼佬熟人质变首次结算递增至 4，后续可进入全部 3 档随机重复分支（猫/狗）', () => {
    const catBase: GameState = {
      ...stray(15),
      species: 'cat',
      territory: 'riverbank-bridge',
      encounterCounts: { 'river-angler': 3 },
    };
    const catBond = resolveEventChoice(eventState(catBase, 'ev-lm-river-angler-cat-kibble'), 'sit-by-chair', mulberry32(1));
    expect(catBond.state.encounterCounts['river-angler']).toBe(4);
    expect(ownedPerksOf(catBond.state)).toContain('river-angler-bond');
    const catSeen = new Set<string>();
    for (let seed = 1; seed <= 400 && catSeen.size < 3; seed += 1) {
      const next = resolveEventChoice(eventState(catBond.state, 'ev-lm-river-angler-cat-kibble'), 'sit-by-chair', mulberry32(seed));
      if (next.outcome.includes('喝西北风')) catSeen.add('kibble');
      if (next.outcome.includes('双拼大餐')) catSeen.add('double');
      if (next.outcome.includes('猫条')) catSeen.add('churu');
    }
    expect([...catSeen].sort()).toEqual(['churu', 'double', 'kibble']);

    const dogBase: GameState = {
      ...stray(16),
      species: 'dog',
      territory: 'riverbank-bridge',
      encounterCounts: { 'river-angler': 3 },
    };
    const dogBond = resolveEventChoice(eventState(dogBase, 'ev-lm-river-angler-dog-treat'), 'watch-his-back', mulberry32(1));
    expect(dogBond.state.encounterCounts['river-angler']).toBe(4);
    expect(ownedPerksOf(dogBond.state)).toContain('river-angler-bond');
    const dogSeen = new Set<string>();
    for (let seed = 1; seed <= 400 && dogSeen.size < 3; seed += 1) {
      const next = resolveEventChoice(eventState(dogBond.state, 'ev-lm-river-angler-dog-treat'), 'watch-his-back', mulberry32(seed));
      if (next.outcome.includes('分装狗粮')) dogSeen.add('kibble');
      if (next.outcome.includes('火腿肠')) dogSeen.add('sausage');
      if (next.outcome.includes('鲈鱼')) dogSeen.add('fish');
    }
    expect([...dogSeen].sort()).toEqual(['fish', 'kibble', 'sausage']);
  });

  it('minEncounter / maxEncounter 条件门槛准确生效', () => {
    const early = EVENT_MAP['ev-lm-river-angler-early'];
    expect(isEventEligible(early, ctx({ encounterCounts: { 'river-angler': 0 } }))).toBe(true);
    expect(isEventEligible(early, ctx({ encounterCounts: { 'river-angler': 2 } }))).toBe(true);
    expect(isEventEligible(early, ctx({ encounterCounts: { 'river-angler': 3 } }))).toBe(false);

    const bond = EVENT_MAP['ev-lm-river-angler-cat-kibble'];
    expect(isEventEligible(bond, ctx({ encounterCounts: { 'river-angler': 2 } }))).toBe(false);
    expect(isEventEligible(bond, ctx({ encounterCounts: { 'river-angler': 3 } }))).toBe(true);
  });

  it('加权随机分支按偶遇计数推进：蹲碗两次后转为编制成员', () => {
    const base = stray(7);
    const first = resolveEventChoice(eventState(base, 'ev-lm-campus-cat-feeder'), 'queue-at-bell', mulberry32(2));
    expect(first.state.encounterCounts['campus-feeder']).toBe(1);
    expect(first.outcome).toContain('放慢了动作');
    expect(ownedPerksOf(first.state)).not.toContain('campus-feeding');

    const second = resolveEventChoice(eventState(first.state, 'ev-lm-campus-cat-feeder'), 'queue-at-bell', mulberry32(3));
    expect(second.state.encounterCounts['campus-feeder']).toBe(2);
    expect(ownedPerksOf(second.state)).not.toContain('campus-feeding');

    // 前两次已把计数推到 2：第三次无论 rng 如何都命中唯一候选「编制成员」
    const fed = { ...base, encounterCounts: { 'campus-feeder': 2 } };
    const third = resolveEventChoice(eventState(fed, 'ev-lm-campus-cat-feeder'), 'queue-at-bell', mulberry32(9));
    expect(third.outcome).toContain('排班表');
    expect(ownedPerksOf(third.state)).toContain('campus-feeding');
    expect(third.state.encounterCounts['campus-feeder']).toBe(3);
  });
});

describe('V2.1 · 加权随机分支', () => {
  it('同 seed 结果完全一致', () => {
    const base = stray(11);
    const a = resolveEventChoice(eventState(base, 'ev-lm-river-angler-early'), 'watch-float', mulberry32(21));
    const b = resolveEventChoice(eventState(base, 'ev-lm-river-angler-early'), 'watch-float', mulberry32(21));
    expect(a.outcome).toBe(b.outcome);
  });

  it('多种子遍历覆盖钓鱼佬大鱼 / 小杂鱼 / 空军全部分支', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 400 && seen.size < 3; seed += 1) {
      const result = resolveEventChoice(eventState(stray(seed), 'ev-lm-river-angler-early'), 'watch-float', mulberry32(seed));
      if (result.outcome.includes('巴掌大的鲫鱼')) seen.add('big');
      if (result.outcome.includes('小麦穗')) seen.add('small');
      if (result.outcome.includes('凉白开')) seen.add('none');
    }
    expect([...seen].sort()).toEqual(['big', 'none', 'small']);
  });

  it('多种子遍历覆盖高校拍照留念 / 走红 / 连拍全部分支', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 500 && seen.size < 3; seed += 1) {
      const result = resolveEventChoice(eventState(stray(seed), 'ev-lm-campus-cat-photo'), 'stay-still', mulberry32(seed));
      if (result.outcome.includes('猫条')) seen.add('souvenir');
      if (result.outcome.includes('图书馆学长')) seen.add('viral');
      if (result.outcome.includes('室友')) seen.add('passby');
    }
    expect([...seen].sort()).toEqual(['passby', 'souvenir', 'viral']);
    const viral = [...seen].includes('viral');
    expect(viral).toBe(true);
  });

  it('when.forbidFlag 过滤：已走红不再触发走红分支', () => {
    const base = stray(13);
    const famous = { ...base, flags: { ...base.flags, internetFamous: true } };
    for (let seed = 1; seed <= 300; seed += 1) {
      const result = resolveEventChoice(eventState(famous, 'ev-lm-campus-cat-photo'), 'stay-still', mulberry32(seed));
      expect(result.outcome.includes('图书馆学长')).toBe(false);
    }
  });

  it('when.species 过滤：涨水干粮按物种分轨', () => {
    const choice = EVENT_MAP['ev-lm-river-angler-flood'].choices.find((c) => c.id === 'check-high-brick');
    expect(choice).toBeTruthy();
    const envCtx = {
      territory: 'riverbank-bridge' as TerritoryId,
      climateZone: 'cold-temperate' as const,
      urban: 'county-town' as const,
      season: 'summer' as const,
      socialHabit: 'fluid' as const,
      familiarity: 40,
      species: 'cat' as const,
      encounterCounts: {},
      flags: {},
    };
    const catResult = pickWeightedOutcome(choice!, envCtx, mulberry32(5));
    expect(catResult?.outcome).toContain('猫粮');
    expect(catResult?.outcome).not.toContain('狗粮');

    const dogResult = pickWeightedOutcome(choice!, { ...envCtx, species: 'dog' }, mulberry32(5));
    expect(dogResult?.outcome).toContain('狗粮');
    expect(dogResult?.outcome).not.toContain('猫粮');
  });

  it('resolveEventChoice 结束时记录最近 2 条事件', () => {
    let state = stray(17);
    state = resolveEventChoice(eventState(state, 'ev-lm-river-angler-early'), 'watch-float', mulberry32(3)).state;
    expect(state.recentEventIds).toEqual(['ev-lm-river-angler-early']);
    state = resolveEventChoice(eventState(state, 'ev-lm-river-angler-early'), 'watch-float', mulberry32(3)).state;
    expect(state.recentEventIds).toEqual(['ev-lm-river-angler-early', 'ev-lm-river-angler-early']);
    state = resolveEventChoice(eventState(state, 'ev-lm-compound-auntie-early'), 'follow-smell', mulberry32(4)).state;
    expect(state.recentEventIds).toEqual(['ev-lm-river-angler-early', 'ev-lm-compound-auntie-early']);
  });
});

describe('V2.1 · 领地持续状态生命周期', () => {
  it('授予后当前领地生效', () => {
    let state = stray(19);
    state.month = 5;
    state = applyEffects(state, { grantTerritoryPerk: { perk: 'campus-feeding' } }, mulberry32(1)).state;
    expect(state.territoryPerks[state.territory]).toContain('campus-feeding');
    expect(isPerkActive('campus-feeding', state)).toBe(true);
  });

  it('同城搬离挂起、搬回恢复，偶遇计数延续', () => {
    let state = stray(23);
    state.territory = 'old-compound';
    state = applyEffects(
      state,
      { grantTerritoryPerk: { perk: 'river-angler-bond' }, incrementEncounter: { key: 'river-angler', delta: 3 } },
      mulberry32(1),
    ).state;
    expect(state.encounterCounts['river-angler']).toBe(3);
    expect(isPerkActive('river-angler-bond', state)).toBe(true);

    const originTerritory = state.territory;
    const moved = changeTerritory(state, 'wet-market');
    expect(ownedPerksOf(moved)).not.toContain('river-angler-bond');
    expect(isPerkActive('river-angler-bond', moved)).toBe(false);
    // 挂起而非失去：原领地的记录仍在
    expect(moved.territoryPerks[originTerritory]).toContain('river-angler-bond');
    expect(moved.encounterCounts['river-angler']).toBe(3);

    const returned = changeTerritory(moved, originTerritory);
    expect(isPerkActive('river-angler-bond', returned)).toBe(true);
    expect(returned.encounterCounts['river-angler']).toBe(3);
  });

  it('跨省货车迁徙清空持续状态与偶遇计数', () => {
    let state = stray(29);
    state = applyEffects(
      state,
      { grantTerritoryPerk: { perk: 'river-angler-bond' }, incrementEncounter: { key: 'river-angler', delta: 4 } },
      mulberry32(1),
    ).state;
    const migrated = migrateProvince(state, mulberry32(2));
    expect(migrated.territoryPerks).toEqual({});
    expect(migrated.encounterCounts).toEqual({});
    // 个体印记保留
    expect(migrated.flags.internetFamous).toBe(state.flags.internetFamous);
  });
});

describe('V2.1 · 持续状态月度公式与季节断档', () => {
  it('高校定点投喂学期内降低饥饿损耗', () => {
    const base = stray(31);
    base.month = 5;
    const withPerk = applyEffects({ ...base }, { grantTerritoryPerk: { perk: 'campus-feeding' } }, mulberry32(1)).state;
    const after = nightRun({ ...withPerk, stats: { ...withPerk.stats, hunger: 80 } }, 41).state;
    const before = nightRun({ ...base, stats: { ...base.stats, hunger: 80 } }, 41).state;
    expect(after.stats.hunger).toBeGreaterThan(before.stats.hunger);
  });

  it('1 / 2 / 7 / 8 月寒暑假自动断档，损耗回到无 perk 水平', () => {
    const base = stray(37);
    base.month = 7;
    const withPerk = applyEffects({ ...base }, { grantTerritoryPerk: { perk: 'campus-feeding' } }, mulberry32(1)).state;
    expect(isPerkActive('campus-feeding', withPerk)).toBe(false);
    const after = nightRun({ ...withPerk, stats: { ...withPerk.stats, hunger: 80 } }, 41).state;
    const before = nightRun({ ...base, stats: { ...base.stats, hunger: 80 } }, 41).state;
    expect(after.stats.hunger).toBe(before.stats.hunger);
    for (const month of [1, 2, 8]) {
      expect(isPerkActive('campus-feeding', { ...withPerk, month })).toBe(false);
    }
    for (const month of [3, 4, 5, 6, 9, 10, 11, 12]) {
      expect(isPerkActive('campus-feeding', { ...withPerk, month })).toBe(true);
    }
  });

  it('rural-granny-hearth 春节走亲戚断档', () => {
    const base = stray(39);
    const withPerk = applyEffects({ ...base }, { grantTerritoryPerk: { perk: 'rural-granny-hearth' } }, mulberry32(1)).state;
    expect(isPerkActive('rural-granny-hearth', { ...withPerk, month: 1 })).toBe(false);
    expect(isPerkActive('rural-granny-hearth', { ...withPerk, month: 2 })).toBe(false);
    expect(isPerkActive('rural-granny-hearth', { ...withPerk, month: 5 })).toBe(true);
  });

  it('绝育剪耳的月度心情 +1（同种子对照）', () => {
    const base = stray(43);
    const neutered = { ...base, flags: { ...base.flags, neutered: true } };
    for (let seed = 1; seed <= 60; seed += 1) {
      const a = nightRun({ ...base, stats: { ...base.stats, mood: 60 } }, seed);
      const b = nightRun({ ...neutered, stats: { ...neutered.stats, mood: 60 } }, seed);
      if (
        !a.state.flags.sick &&
        !a.state.flags.injured &&
        !b.state.flags.sick &&
        !b.state.flags.injured &&
        !a.died
      ) {
        expect(b.state.stats.mood - a.state.stats.mood).toBeCloseTo(1, 6);
        return;
      }
    }
    throw new Error('未找到干净对照种子');
  });

  it('绝育剪耳降低月度意外概率：存在只有未绝育触发意外的种子', () => {
    const base = stray(47);
    base.ageMonths = 12;
    base.stats.enforcementHeat = 96;
    const neutered = { ...base, flags: { ...base.flags, neutered: true } };
    let found = false;
    for (let seed = 1; seed <= 4000 && !found; seed += 1) {
      const a = nightRun(base, seed);
      const b = nightRun(neutered, seed);
      if (a.state.flags.injured && !a.died && !b.state.flags.injured && !b.died) found = true;
    }
    expect(found).toBe(true);
  });

  it('perkAccidentMul 与 perkHungerDecayMul 数值正确', () => {
    expect(perkHungerDecayMul(['campus-feeding'])).toBeCloseTo(0.76, 6);
    // 两项叠乘 0.608 触发下限保护
    expect(perkHungerDecayMul(['campus-feeding', 'river-angler-bond'])).toBeCloseTo(0.65, 6);
    expect(perkHungerDecayMul(['river-angler-bond', 'store-clerk-night'])).toBeCloseTo(0.8 * 0.85, 6);
    expect(perkHungerDecayMul(Array(4).fill('campus-feeding'))).toBe(0.65);
    expect(perkAccidentMul(['yard-watch-meal'])).toBeCloseTo(0.85, 6);
    expect(perkAccidentMul([])).toBe(1);
  });
});

describe('V2.1 · 网红双刃剑与收养红线', () => {
  function windowState(seed: number): GameState {
    const base = stray(seed);
    return {
      ...base,
      ageMonths: 20,
      stats: { hunger: 80, health: 90, energy: 70, trust: 100, mood: 80, enforcementHeat: 0 },
      lastActionId: null,
    };
  }

  it('10–36 月龄内走红提升收养概率', () => {
    const plain = windowState(51);
    const famous = { ...plain, flags: { ...plain.flags, internetFamous: true } };
    expect(adoptionProbability(famous)).toBeGreaterThan(adoptionProbability(plain));
  });

  it('36 月龄后即使新走红也绝不突破冻结上限', () => {
    const plain = windowState(53);
    const frozen = freezeAdoptionCeiling({ ...plain, ageMonths: 36 });
    const base48 = adoptionProbability({ ...frozen, ageMonths: 48 });
    const famous48 = adoptionProbability({
      ...frozen,
      ageMonths: 48,
      flags: { ...frozen.flags, internetFamous: true },
    });
    expect(famous48).toBeLessThanOrEqual(base48 + 1e-9);
    expect(famous48).toBeLessThanOrEqual((frozen.adoptionCeilingAt36 ?? 0) + 1e-9);
  });

  it('人流密集领地的网红月度警戒 +1.2，桥洞不增加', () => {
    const campus = stray(57);
    campus.territory = 'campus';
    campus.month = 5;
    const plain = nightRun({ ...campus, stats: { ...campus.stats, enforcementHeat: 20 } }, 61).state;
    const famous = nightRun(
      { ...campus, stats: { ...campus.stats, enforcementHeat: 20 }, flags: { ...campus.flags, internetFamous: true } },
      61,
    ).state;
    expect(famous.stats.enforcementHeat - plain.stats.enforcementHeat).toBeCloseTo(1.2, 6);

    const bridge = stray(59);
    bridge.territory = 'riverbank-bridge';
    bridge.month = 5;
    const plainBridge = nightRun({ ...bridge, stats: { ...bridge.stats, enforcementHeat: 20 } }, 61).state;
    const famousBridge = nightRun(
      { ...bridge, stats: { ...bridge.stats, enforcementHeat: 20 }, flags: { ...bridge.flags, internetFamous: true } },
      61,
    ).state;
    expect(famousBridge.stats.enforcementHeat).toBe(plainBridge.stats.enforcementHeat);
  });

  it('forbidFlag: neutered 阻止绝育个体重复触发 TNR', () => {
    const tnr = EVENT_MAP['ev-lm-campus-cat-tnr'];
    expect(isEventEligible(tnr, ctx({ territory: 'campus', species: 'cat', flags: { neutered: false } }))).toBe(true);
    expect(isEventEligible(tnr, ctx({ territory: 'campus', species: 'cat', flags: { neutered: true } }))).toBe(false);
  });
});

describe('V2.1 · 30 条地点事件纯手写校验', () => {
  const PLACEHOLDERS = ['TODO', 'FIXME', '待补充', '占位', 'placeholder', 'Lorem'];

  function textsOf(event: (typeof LANDMARK_EVENTS)[number]): string[] {
    const texts: string[] = [event.title, event.body, event.footnote];
    for (const choice of event.choices) {
      texts.push(choice.label, choice.outcome);
      if (choice.footnote) texts.push(choice.footnote);
      for (const env of choice.envOutcomes ?? []) {
        texts.push(env.outcome, env.footnote ?? '');
      }
      for (const weighted of choice.weightedOutcomes ?? []) {
        texts.push(weighted.outcome, weighted.footnote ?? '');
      }
    }
    return texts.filter((t) => t.length > 0);
  }

  it('共 30 条且 ID 全局唯一、标题正文无机械重复', () => {
    expect(LANDMARK_EVENTS).toHaveLength(30);
    const ids = new Set<string>();
    const titles = new Set<string>();
    const bodies = new Set<string>();
    const footnotes = new Set<string>();
    for (const event of LANDMARK_EVENTS) {
      expect(ids.has(event.id), `重复 ID：${event.id}`).toBe(false);
      expect(titles.has(event.title), `重复标题：${event.title}`).toBe(false);
      expect(bodies.has(event.body), `重复正文：${event.id}`).toBe(false);
      expect(footnotes.has(event.footnote), `重复注脚：${event.id}`).toBe(false);
      ids.add(event.id);
      titles.add(event.title);
      bodies.add(event.body);
      footnotes.add(event.footnote);
      expect(event.category).toBe('territory');
    }
    for (const id of ids) expect(EVENT_MAP[id]).toBeTruthy();
  });

  it('8 类微领地分布符合规格（高校 9 / 桥洞 5 / 其余 16）', () => {
    const byTerritory = (territory: TerritoryId) =>
      LANDMARK_EVENTS.filter((e) => e.conditions?.territories?.includes(territory));
    expect(byTerritory('campus')).toHaveLength(9);
    expect(byTerritory('riverbank-bridge')).toHaveLength(5);
    expect(byTerritory('old-compound')).toHaveLength(3);
    expect(byTerritory('wet-market')).toHaveLength(3);
    expect(byTerritory('commercial-street')).toHaveLength(3);
    expect(byTerritory('industrial-yard')).toHaveLength(3);
    expect(byTerritory('town-alley')).toHaveLength(2);
    expect(byTerritory('rural-field')).toHaveLength(2);
  });

  it('文案无占位词、无残留解码标记', () => {
    for (const event of LANDMARK_EVENTS) {
      for (const text of textsOf(event)) {
        for (const word of PLACEHOLDERS) {
          expect(text.includes(word), `${event.id} 含占位词 ${word}`).toBe(false);
        }
      }
      for (const level of [0, 1, 2, 3] as const) {
        const decoded = decodeToPlainText(resolveEchoText(event.body, null), level);
        expect(decoded.includes('{{'), `${event.id} 正文残留解码标记`).toBe(false);
      }
      for (const choice of event.choices) {
        for (const weighted of choice.weightedOutcomes ?? []) {
          for (const level of [0, 3] as const) {
            expect(
              decodeToPlainText(resolveEchoText(weighted.outcome, null), level).includes('{{'),
            ).toBe(false);
          }
        }
      }
    }
  });

  it('猫狗分轨无违和：狗事件无猫粮，猫事件无狗粮', () => {
    for (const event of LANDMARK_EVENTS) {
      const species = event.conditions?.species;
      if (species === 'dog') {
        for (const text of textsOf(event)) {
          expect(text.includes('猫粮'), `${event.id} 狗事件出现猫粮`).toBe(false);
        }
      }
      if (species === 'cat') {
        for (const text of textsOf(event)) {
          expect(text.includes('狗粮'), `${event.id} 猫事件出现狗粮`).toBe(false);
        }
      }
      // 通用事件的物种分轨分支同样不得违和
      for (const choice of event.choices) {
        for (const weighted of choice.weightedOutcomes ?? []) {
          const whenSpecies = weighted.when?.species;
          if (whenSpecies === 'dog') {
            expect(weighted.outcome.includes('猫粮'), `${event.id}/${weighted.id} 狗分支出现猫粮`).toBe(false);
          }
          if (whenSpecies === 'cat') {
            expect(weighted.outcome.includes('狗粮'), `${event.id}/${weighted.id} 猫分支出现狗粮`).toBe(false);
          }
        }
        for (const env of choice.envOutcomes ?? []) {
          expect(env.outcome.includes('狗粮喂') || env.outcome.includes('猫粮喂')).toBe(false);
        }
      }
    }
  });

  it('weightedOutcomes 权重为正数且各事件选项均有出口', () => {
    for (const event of LANDMARK_EVENTS) {
      expect(event.choices.length).toBeGreaterThan(0);
      for (const choice of event.choices) {
        for (const weighted of choice.weightedOutcomes ?? []) {
          expect(weighted.weight).toBeGreaterThan(0);
        }
        const totalWeight = (choice.weightedOutcomes ?? []).reduce((sum, o) => sum + o.weight, 0);
        if ((choice.weightedOutcomes ?? []).length > 0) expect(totalWeight).toBeGreaterThan(0);
      }
    }
  });
});

describe('V2.1 · 旧存档兼容', () => {
  it('normalizeGameState 补全 V2.1 新字段', () => {
    const base = stray(61);
    const legacy = { ...base } as Record<string, unknown>;
    delete legacy.encounterCounts;
    delete legacy.territoryPerks;
    delete legacy.recentEventIds;
    const flags = { ...(base.flags as unknown as Record<string, unknown>) };
    delete flags.internetFamous;
    legacy.flags = flags;

    const normalized = normalizeGameState(legacy as unknown as GameState);
    expect(normalized.encounterCounts).toEqual({});
    expect(normalized.territoryPerks).toEqual({});
    expect(normalized.recentEventIds).toEqual([]);
    expect(normalized.flags.internetFamous).toBe(false);
  });

  it('超额的 recentEventIds 被截断到最近 2 条', () => {
    const base = stray(63);
    const normalized = normalizeGameState({
      ...base,
      recentEventIds: ['a', 'b', 'c', 'd'],
    });
    expect(normalized.recentEventIds).toEqual(['c', 'd']);
  });
});
