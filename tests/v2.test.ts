import { describe, expect, it } from 'vitest';
import type { GameState, SocialHabit, TerritoryId } from '../src/types';
import {
  applyEffects,
  chooseAction,
  chooseMigration,
  createBirthState,
  freezeAdoptionCeiling,
  mulberry32,
  adoptionProbability,
  resolveEventChoice,
} from '../src/engine';
import { ALL_EVENTS, EVENT_MAP, isEventEligible, type EventContext } from '../src/data/events';
import { TERRITORY_EVENTS } from '../src/data/events/territory';
import { SOCIAL_EVENTS } from '../src/data/events/social';
import { ADOPTION_ARC_EVENTS } from '../src/data/events/adoptionArc';
import { TERRITORY_IDS, TERRITORY_MAP, familiarityStage } from '../src/data/territories';
import { BREED_SOCIAL_INIT, socialHabitOf } from '../src/data/social';
import { BREEDS } from '../src/data/breeds';
import { normalizeGameState } from '../src/storage/persistence';
import { decodeToPlainText, resolveEchoText } from '../src/sensory/codec';

function stray(seed = 3): GameState {
  return { ...createBirthState(seed), phase: 'stray' };
}

function ctx(over: Partial<EventContext> = {}): EventContext {
  const base: EventContext = {
    species: 'cat',
    breedId: 'cat-lihua',
    provinceCode: 'BJ',
    climateZone: 'cold-temperate',
    urban: 'metro-core',
    role: 'stray',
    month: 5,
    ageMonths: 12,
    trust: 60,
    enforcementHeat: 0,
    shelterLevel: 0,
    flags: {},
    usedOnce: [],
    legacyEchoId: null,
    territory: 'old-compound',
    familiarity: 30,
    socialHabit: 'fluid',
    timeOfDay: 'night',
    encounterCounts: {},
    activePerks: [],
    recentEventIds: [],
  };
  return { ...base, ...over };
}

describe('V2 · 昼夜双时段', () => {
  it('白天只切时段，不推进月份、不抽事件', () => {
    const base = stray();
    const day = chooseAction(base, 'scavenge', mulberry32(1));
    expect(day.state.timeOfDay).toBe('night');
    expect(day.state.ageMonths).toBe(base.ageMonths);
    expect(day.state.month).toBe(base.month);
    expect(day.event).toBeNull();
    expect(day.state.dayActionNote).toBeTruthy();
    expect(day.state.phase).toBe('stray');
  });

  it('夜晚结算后推进一个月并回到白天，同时抽当月事件', () => {
    const base = stray();
    const day = chooseAction(base, 'scavenge', mulberry32(1));
    const night = chooseAction(day.state, 'rest', mulberry32(2));
    expect(night.state.ageMonths).toBe(base.ageMonths + 1);
    expect(night.state.timeOfDay).toBe('day');
    expect(night.state.months).toHaveLength(1);
    expect(['event', 'stray']).toContain(night.state.phase);
    if (night.event) expect(night.state.pendingEventId).toBe(night.event.id);
  });

  it('白天巡视会展开 2–3 个相邻领地候选，且不推进月份', () => {
    const base = stray();
    const planned = chooseAction(base, 'patrol', mulberry32(5));
    expect(planned.state.migrationOptions).not.toBeNull();
    const options = planned.state.migrationOptions as TerritoryId[];
    expect(options.length).toBeGreaterThanOrEqual(2);
    expect(options.length).toBeLessThanOrEqual(3);
    for (const option of options) {
      expect(TERRITORY_MAP[planned.state.territory].neighbors).toContain(option);
    }
    expect(planned.state.timeOfDay).toBe('day');
    expect(planned.state.ageMonths).toBe(base.ageMonths);
  });

  it('搬家重置熟悉度与庇护所，留在原地小幅提升熟悉度', () => {
    const base = stray();
    const planned = chooseAction(base, 'patrol', mulberry32(9));
    const target = (planned.state.migrationOptions as TerritoryId[])[0];
    const rich: GameState = { ...planned.state, territoryFamiliarity: 70, shelterLevel: 2 };
    const moved = chooseMigration(rich, target);
    expect(moved.state.territory).toBe(target);
    expect(moved.state.territoryFamiliarity).toBe(5);
    expect(moved.state.shelterLevel).toBe(0);
    expect(moved.state.timeOfDay).toBe('night');
    expect(moved.state.migrationOptions).toBeNull();

    const stayed = chooseMigration(rich, 'stay');
    expect(stayed.state.territory).toBe(rich.territory);
    expect(stayed.state.territoryFamiliarity).toBeGreaterThan(70);
    expect(stayed.state.shelterLevel).toBe(2);
    expect(stayed.state.timeOfDay).toBe('night');
  });

  it('领地熟悉度按月增长，四档标签稳定', () => {
    const base = stray();
    const day = chooseAction(base, 'rest', mulberry32(3));
    const night = chooseAction(day.state, 'rest', mulberry32(4));
    expect(night.state.territoryFamiliarity).toBe(Math.min(100, base.territoryFamiliarity + 6));
    expect(familiarityStage(0).label).toBe('初来乍到');
    expect(familiarityStage(30).label).toBe('认清路线');
    expect(familiarityStage(60).label).toBe('熟门熟路');
    expect(familiarityStage(90).label).toBe('街区老客');
  });
});

describe('V2 · 收养曲线', () => {
  function atAge(ageMonths: number, extra: Partial<GameState> = {}): GameState {
    const base = stray(11);
    return {
      ...base,
      ageMonths,
      adoptionCeilingAt36: null,
      stats: { hunger: 80, health: 90, energy: 70, trust: 100, mood: 80, enforcementHeat: 0 },
      ...extra,
    };
  }

  it('36 月龄后概率单调非增，且不超过 36 月龄冻结值', () => {
    const s36 = atAge(36);
    const frozen = freezeAdoptionCeiling(s36);
    expect(frozen.adoptionCeilingAt36).not.toBeNull();
    const p36 = adoptionProbability(frozen);
    const p48 = adoptionProbability({ ...frozen, ageMonths: 48 });
    const p60 = adoptionProbability({ ...frozen, ageMonths: 60 });
    const p84 = adoptionProbability({ ...frozen, ageMonths: 84 });
    expect(p36).toBeGreaterThan(0);
    expect(p36).toBeLessThanOrEqual(0.28);
    expect(p48).toBeLessThanOrEqual(p36 + 1e-9);
    expect(p60).toBeLessThanOrEqual(p48 + 1e-9);
    expect(p84).toBeLessThanOrEqual(p60 + 1e-9);
  });

  it('36 月龄后提高亲人度与心情不会让概率上升', () => {
    const frozen = freezeAdoptionCeiling(atAge(36));
    const s48 = { ...frozen, ageMonths: 48 };
    const before = adoptionProbability(s48);
    const boosted = adoptionProbability({
      ...s48,
      stats: { ...s48.stats, trust: 100, mood: 100 },
    });
    expect(boosted).toBeLessThanOrEqual(before + 1e-9);
  });

  it('36 月龄后正向收养修正被忽略，负向照常生效', () => {
    const frozen = freezeAdoptionCeiling(atAge(36));
    const s48: GameState = { ...frozen, ageMonths: 48 };
    const up = applyEffects(s48, { adoptionDelta: 0.05 }, mulberry32(1));
    expect(up.state.adoptionModifier).toBe(s48.adoptionModifier);
    const down = applyEffects(s48, { adoptionDelta: -0.05 }, mulberry32(1));
    expect(down.state.adoptionModifier).toBeCloseTo(s48.adoptionModifier - 0.05, 6);
  });

  it('10–36 月龄窗口内概率被限制在 1%–28%，低于 10 月龄为 0', () => {
    const base = atAge(20);
    const low = { ...base, stats: { ...base.stats, trust: 58, mood: 0, health: 60 } };
    expect(adoptionProbability(low)).toBeGreaterThanOrEqual(0.01);
    expect(adoptionProbability(base)).toBeLessThanOrEqual(0.28);
    expect(adoptionProbability({ ...base, ageMonths: 9 })).toBe(0);
    expect(adoptionProbability({ ...base, stats: { ...base.stats, trust: 20 } })).toBe(0);
  });
});

describe('V2 · 环境强依赖结局分支', () => {
  function eventState(territory: TerritoryId, socialScore = 0): GameState {
    return {
      ...stray(13),
      phase: 'event',
      pendingEventId: 'ev-generic-kind-auntie',
      territory,
      socialScore,
      stats: { hunger: 50, health: 80, energy: 60, trust: 60, mood: 60, enforcementHeat: 0 },
    };
  }

  it('同一选项在高校与老小区给出不同结局与注脚', () => {
    const campus = resolveEventChoice(eventState('campus'), 'approach', mulberry32(1));
    expect(campus.outcome).toContain('学生');
    expect(campus.footnote).toContain('学期');

    const compound = resolveEventChoice(eventState('old-compound'), 'approach', mulberry32(1));
    expect(compound.outcome).toContain('语气是软的');
    expect(compound.footnote).toContain('固定投喂者');
  });

  it('环境分支按顺序取第一个命中，未命中回落到默认结局', () => {
    const colonyState: GameState = {
      ...stray(17),
      phase: 'event',
      pendingEventId: 'ev-cold-heating-pipe',
      territory: 'old-compound',
      socialScore: 60,
    };
    const grouped = resolveEventChoice(colonyState, 'enter', mulberry32(2));
    expect(grouped.outcome).toContain('三只同类');

    const alone = resolveEventChoice({ ...colonyState, socialScore: -80 }, 'enter', mulberry32(2));
    expect(alone.outcome).toContain('老猫');
  });
});

describe('V2 · 8 类领地与 3 态习性事件', () => {
  it('新增事件数达标且逐条手写（正文与标题不重复）', () => {
    expect(TERRITORY_EVENTS).toHaveLength(TERRITORY_IDS.length * 3);
    expect(SOCIAL_EVENTS).toHaveLength(12);
    expect(ADOPTION_ARC_EVENTS).toHaveLength(10);
    const fresh = [...TERRITORY_EVENTS, ...SOCIAL_EVENTS, ...ADOPTION_ARC_EVENTS];
    expect(ALL_EVENTS.length).toBeGreaterThanOrEqual(166);

    const titles = new Set<string>();
    const bodies = new Set<string>();
    for (const event of fresh) {
      expect(titles.has(event.title), `重复标题：${event.title}`).toBe(false);
      expect(bodies.has(event.body), `重复正文：${event.id}`).toBe(false);
      titles.add(event.title);
      bodies.add(event.body);
      expect(event.category === 'territory' || event.category === 'social' || event.category === 'adoption').toBe(true);
    }
  });

  it('8 类领地各 3 条，且只在对应领地进入事件池', () => {
    for (const id of TERRITORY_IDS) {
      const own = TERRITORY_EVENTS.filter((event) => event.conditions?.territories?.includes(id));
      expect(own, id).toHaveLength(3);
    }
    const ice = EVENT_MAP['ev-terr-wet-market-ice'];
    expect(isEventEligible(ice, ctx({ territory: 'wet-market' }))).toBe(true);
    expect(isEventEligible(ice, ctx({ territory: 'campus' }))).toBe(false);
  });

  it('高熟悉度专属事件需要熟悉度 ≥ 55 才会出现', () => {
    const bowls = EVENT_MAP['ev-terr-old-compound-bowls'];
    expect(isEventEligible(bowls, ctx({ territory: 'old-compound', familiarity: 20 }))).toBe(false);
    expect(isEventEligible(bowls, ctx({ territory: 'old-compound', familiarity: 60 }))).toBe(true);
  });

  it('习性事件只对独行 / 群居开放', () => {
    const solitary = EVENT_MAP['ev-social-solitary-vent'];
    expect(isEventEligible(solitary, ctx({ socialHabit: 'solitary' }))).toBe(true);
    expect(isEventEligible(solitary, ctx({ socialHabit: 'colony' }))).toBe(false);
    const colony = EVENT_MAP['ev-social-colony-manhole'];
    expect(isEventEligible(colony, ctx({ socialHabit: 'colony' }))).toBe(true);
    expect(isEventEligible(colony, ctx({ socialHabit: 'fluid' }))).toBe(false);
  });

  it('收养窗口事件只落在 10–36 月龄', () => {
    for (const event of ADOPTION_ARC_EVENTS) {
      expect(event.conditions?.minAgeMonths).toBeGreaterThanOrEqual(10);
      expect(event.conditions?.minAgeMonths).toBeLessThanOrEqual(36);
      expect(event.conditions?.maxAgeMonths).toBe(36);
    }
  });

  it('新事件与 envOutcomes 文案无占位词、无残留解码标记', () => {
    const placeholders = ['TODO', 'FIXME', '待补充', '占位', 'placeholder', 'Lorem'];
    for (const event of [...TERRITORY_EVENTS, ...SOCIAL_EVENTS, ...ADOPTION_ARC_EVENTS]) {
      for (const level of [0, 1, 2, 3] as const) {
        expect(decodeToPlainText(resolveEchoText(event.body, '某只'), level).includes('{{')).toBe(false);
      }
      for (const choice of event.choices) {
        for (const env of choice.envOutcomes ?? []) {
          expect(decodeToPlainText(resolveEchoText(env.outcome, '某只'), 3).includes('{{')).toBe(false);
        }
        const corpus = `${event.title}${event.body}${event.footnote}${choice.label}${choice.outcome}`;
        for (const word of placeholders) expect(corpus.includes(word), `${event.id} 含 ${word}`).toBe(false);
      }
    }
  });

  it('旧事件已升级为多环境差异化结局（≥16 条）', () => {
    const legacyFiles = ALL_EVENTS.filter(
      (event) => !TERRITORY_EVENTS.includes(event) && !SOCIAL_EVENTS.includes(event) && !ADOPTION_ARC_EVENTS.includes(event),
    );
    const upgraded = legacyFiles.filter((event) => event.choices.some((choice) => (choice.envOutcomes?.length ?? 0) > 0));
    expect(upgraded.length).toBeGreaterThanOrEqual(16);
  });
});

describe('V2 · 习性光谱与旧存档兼容', () => {
  it('全部品种均有初始习性倾向，且三态阈值正确', () => {
    for (const breed of BREEDS) {
      expect(typeof BREED_SOCIAL_INIT[breed.id], `${breed.id} 缺少先天习性`).toBe('number');
    }
    expect(socialHabitOf(-30)).toBe('solitary');
    expect(socialHabitOf(-24)).toBe('fluid');
    expect(socialHabitOf(0)).toBe('fluid');
    expect(socialHabitOf(24)).toBe('fluid');
    expect(socialHabitOf(25)).toBe('colony');
  });

  it('旧存档缺失的 V2 字段会被补成安全默认值', () => {
    const base = stray(21);
    const legacy = { ...base } as Record<string, unknown>;
    delete legacy.timeOfDay;
    delete legacy.dayActionNote;
    delete legacy.territory;
    delete legacy.territoryFamiliarity;
    delete legacy.socialScore;
    delete legacy.adoptionModifier;
    delete legacy.adoptionCeilingAt36;
    delete legacy.migrationOptions;
    const normalized = normalizeGameState(legacy as unknown as GameState);
    expect(normalized.timeOfDay).toBe('day');
    expect(normalized.dayActionNote).toBeNull();
    expect(TERRITORY_IDS).toContain(normalized.territory);
    expect(normalized.territoryFamiliarity).toBe(20);
    expect(normalized.socialScore).toBe(BREED_SOCIAL_INIT[normalized.breedId]);
    expect(normalized.adoptionModifier).toBe(0);
    expect(normalized.adoptionCeilingAt36).toBeNull();
    expect(normalized.migrationOptions).toBeNull();
  });

  it('习性偏移会改变光谱归属', () => {
    const base = stray(23);
    const shifted = applyEffects({ ...base, socialScore: 0 }, { socialDelta: 40 }, mulberry32(1));
    expect(shifted.state.socialScore).toBe(40);
    expect(socialHabitOf(shifted.state.socialScore)).toBe<SocialHabit>('colony');
  });
});
