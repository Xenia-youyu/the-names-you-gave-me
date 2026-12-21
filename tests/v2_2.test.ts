import { describe, expect, it } from 'vitest';
import type { GameState, TerritoryId } from '../src/types';
import {
  adoptionProbability,
  chooseAction,
  chooseMicroChoice,
  createBirthState,
  freezeAdoptionCeiling,
  mulberry32,
} from '../src/engine';
import { resolveActionCopy } from '../src/data/actionContext';
import { ACTION_FEEDBACKS, pickActionFeedback } from '../src/data/actionFeedback';
import { ACTION_MICRO_EVENTS, ACTION_MICRO_EVENT_MAP } from '../src/data/actionMicroEvents';
import { TERRITORY_IDS } from '../src/data/territories';
import { normalizeGameState } from '../src/storage/persistence';

function makeState(over: Partial<GameState> = {}): GameState {
  const base = createBirthState(2026);
  return {
    ...base,
    phase: 'stray',
    species: 'cat',
    breedId: 'cat-lihua',
    territory: 'campus',
    timeOfDay: 'day',
    month: 5,
    ageMonths: 14,
    stats: {
      hunger: 60,
      health: 80,
      energy: 75,
      trust: 50,
      mood: 60,
      enforcementHeat: 10,
    },
    ...over,
  };
}

describe('V2.2 · 8 类微领地动态行动语境', () => {
  it('高校园区学期内猫觅食显示投喂点语境，绝不出现垃圾站或后巷', () => {
    const campusCat = resolveActionCopy('scavenge', {
      territory: 'campus',
      timeOfDay: 'day',
      species: 'cat',
      month: 5,
    });
    expect(campusCat.label).toContain('投喂点');
    expect(`${campusCat.label}${campusCat.description}`).not.toContain('垃圾站');
    expect(`${campusCat.label}${campusCat.description}`).not.toContain('后巷');

    const campusDog = resolveActionCopy('scavenge', {
      territory: 'campus',
      timeOfDay: 'day',
      species: 'dog',
      month: 5,
    });
    expect(campusDog.label).toContain('食堂后门');
    expect(`${campusDog.label}${campusDog.description}`).not.toContain('猫碗');
  });

  it('高校寒暑假（1/2/7/8 月）自动切换为空碗假期语境', () => {
    for (const month of [1, 2, 7, 8]) {
      const vac = resolveActionCopy('scavenge', {
        territory: 'campus',
        timeOfDay: 'day',
        species: 'cat',
        month,
      });
      expect(vac.label).not.toContain('巡视投喂点');
      expect(vac.description).toContain('放假');
    }
  });

  it('8 类微领地的白天 scavenge 文案互不雷同', () => {
    const labels = new Set<string>();
    const descs = new Set<string>();
    for (const territory of TERRITORY_IDS) {
      const copy = resolveActionCopy('scavenge', {
        territory,
        timeOfDay: 'day',
        species: 'cat',
        month: 5,
      });
      labels.add(copy.label);
      descs.add(copy.description);
    }
    expect(labels.size).toBe(TERRITORY_IDS.length);
    expect(descs.size).toBe(TERRITORY_IDS.length);
  });
});

describe('V2.2 · 四维状态驱动日常短剧场', () => {
  it('高校学期内同一 scavenge 在四组典型状态下产出截然不同的反馈，且绝不回落垃圾站后巷', () => {
    const warm = pickActionFeedback(
      makeState({ stats: { hunger: 55, health: 80, energy: 70, trust: 72, mood: 72, enforcementHeat: 5 } }),
      'scavenge',
      mulberry32(7),
    );
    const starving = pickActionFeedback(
      makeState({ stats: { hunger: 18, health: 75, energy: 70, trust: 72, mood: 72, enforcementHeat: 5 } }),
      'scavenge',
      mulberry32(7),
    );
    const sick = pickActionFeedback(
      makeState({
        flags: { ...makeState().flags, sick: true },
        stats: { hunger: 55, health: 32, energy: 60, trust: 50, mood: 50, enforcementHeat: 5 },
      }),
      'scavenge',
      mulberry32(7),
    );
    const wary = pickActionFeedback(
      makeState({ stats: { hunger: 55, health: 80, energy: 70, trust: 20, mood: 45, enforcementHeat: 5 } }),
      'scavenge',
      mulberry32(7),
    );

    expect(warm && starving && sick && wary).toBeTruthy();
    const texts = [warm!.text, starving!.text, sick!.text, wary!.text];
    expect(new Set(texts).size).toBe(4);
    for (const text of texts) {
      expect(text).not.toContain('在垃圾站与后巷翻找了一阵');
    }
  });

  it('resolveDayAction 按行动前极饿状态触发危急反馈，且不因负向微反馈直接致死', () => {
    const starvingRural = makeState({
      territory: 'rural-field',
      stats: { hunger: 15, health: 1, energy: 60, trust: 50, mood: 50, enforcementHeat: 5 },
    });
    let verified = false;
    for (let seed = 1; seed <= 80; seed += 1) {
      const res = chooseAction(starvingRural, 'scavenge', mulberry32(seed));
      if (!res.state.flags.sick && res.state.dayActionNote?.includes('田鼠')) {
        expect(res.died).toBe(false);
        expect(res.state.stats.health).toBe(1);
        expect(res.state.dayActionNote).not.toContain('在垃圾站与后巷翻找了一阵');
        verified = true;
        break;
      }
    }
    expect(verified).toBe(true);
  });

  it('resolveNightAction 同样使用地点差异化短剧场而非通用后巷文案', () => {
    const nightCampus = makeState({
      territory: 'campus',
      timeOfDay: 'night',
      stats: { hunger: 55, health: 80, energy: 75, trust: 45, mood: 50, enforcementHeat: 5 },
    });
    const res = chooseAction(nightCampus, 'scavenge', mulberry32(9));
    const latestMonth = res.state.months[res.state.months.length - 1];
    expect(latestMonth.note).not.toContain('在夜里的巷子和后厨之间翻找');
    expect(res.logs.join('')).toContain('花坛');
  });

  it('同种子抽取结果完全确定', () => {
    const st = makeState();
    const a = pickActionFeedback(st, 'scavenge', mulberry32(42));
    const b = pickActionFeedback(st, 'scavenge', mulberry32(42));
    expect(a?.id).toBe(b?.id);
  });
});

describe('V2.2 · 白天内嵌 2 选 1 微抉择与不变量', () => {
  it('白天非迁徙行动以合理概率挂起微抉择，且 timeOfDay 立即切为 night', () => {
    let hits = 0;
    const total = 200;
    for (let seed = 1; seed <= total; seed += 1) {
      const res = chooseAction(makeState(), 'scavenge', mulberry32(seed));
      expect(res.state.timeOfDay).toBe('night');
      if (res.state.pendingMicroEventId) hits += 1;
    }
    expect(hits).toBeGreaterThan(20);
    expect(hits).toBeLessThan(120);
  });

  it('chooseMicroChoice 严格过滤不满足四维条件的 outcomes（低亲人绝不命中高亲人分支）', () => {
    const lowTrustState = makeState({
      timeOfDay: 'night',
      pendingMicroEventId: 'me-campus-cat-refill',
      stats: { hunger: 60, health: 80, energy: 70, trust: 20, mood: 30, enforcementHeat: 5 },
    });
    for (let seed = 1; seed <= 120; seed += 1) {
      const res = chooseMicroChoice(lowTrustState, 'refill-cat-a', mulberry32(seed));
      expect(res.state.pendingMicroEventId).toBeNull();
      expect(res.state.dayActionNote).not.toContain('多拆了半条猫条');
      expect(res.state.dayActionNote).toContain('把猫碗加满');
    }

    const highTrustState = makeState({
      timeOfDay: 'night',
      pendingMicroEventId: 'me-campus-cat-refill',
      stats: { hunger: 60, health: 80, energy: 70, trust: 75, mood: 75, enforcementHeat: 5 },
    });
    let hitPet = false;
    for (let seed = 1; seed <= 60; seed += 1) {
      const res = chooseMicroChoice(highTrustState, 'refill-cat-a', mulberry32(seed));
      if (res.state.dayActionNote?.includes('多拆了半条猫条')) {
        hitPet = true;
        expect(res.state.dayActionEffects.length).toBeGreaterThan(0);
        break;
      }
    }
    expect(hitPet).toBe(true);
  });

  it('防死锁：挂起微抉择时直接执行夜间行动会自动清空 pendingMicroEventId', () => {
    const stuck = makeState({
      timeOfDay: 'night',
      pendingMicroEventId: 'me-campus-cat-refill',
      dayActionEffects: ['饱腹 +3'],
    });
    const res = chooseAction(stuck, 'rest', mulberry32(3));
    expect(res.state.pendingMicroEventId).toBeNull();
    expect(res.state.dayActionEffects).toEqual([]);
  });

  it('36 月龄之后微反馈与微抉择的正向 adoptionDelta 绝不突破冻结上限', () => {
    const base = makeState({
      ageMonths: 36,
      stats: { hunger: 60, health: 85, energy: 75, trust: 85, mood: 85, enforcementHeat: 0 },
    });
    const frozen = freezeAdoptionCeiling(base);
    const over36: GameState = {
      ...frozen,
      ageMonths: 44,
      timeOfDay: 'night',
      pendingMicroEventId: 'me-campus-cat-refill',
    };
    const beforeProb = adoptionProbability(over36);
    const after = chooseMicroChoice(over36, 'refill-cat-a', mulberry32(2)).state;
    expect(adoptionProbability(after)).toBeLessThanOrEqual(beforeProb + 1e-9);
    expect(adoptionProbability(after)).toBeLessThanOrEqual((frozen.adoptionCeilingAt36 ?? 0) + 1e-9);
  });
});

describe('V2.2 · 纯手写体量、猫狗分轨防违和与旧档兼容', () => {
  const PLACEHOLDERS = ['TODO', 'FIXME', '待补充', '占位', 'placeholder', 'Lorem'];

  it('ACTION_FEEDBACKS >= 96 条且 ID/正文全局唯一、无占位词', () => {
    expect(ACTION_FEEDBACKS.length).toBeGreaterThanOrEqual(96);
    const ids = new Set<string>();
    const texts = new Set<string>();
    for (const item of ACTION_FEEDBACKS) {
      expect(ids.has(item.id), `重复 feedback ID: ${item.id}`).toBe(false);
      expect(texts.has(item.text), `重复 feedback 正文: ${item.id}`).toBe(false);
      ids.add(item.id);
      texts.add(item.text);
      for (const word of PLACEHOLDERS) {
        expect(item.text.includes(word)).toBe(false);
      }
    }
  });

  it('ACTION_MICRO_EVENTS >= 16 条，覆盖全部 8 类领地且无草稿斜杠/物种违和词', () => {
    expect(ACTION_MICRO_EVENTS.length).toBeGreaterThanOrEqual(16);
    const covered = new Set<TerritoryId>();
    const ids = new Set<string>();
    for (const ev of ACTION_MICRO_EVENTS) {
      expect(ids.has(ev.id), `重复 micro ID: ${ev.id}`).toBe(false);
      ids.add(ev.id);
      expect(ACTION_MICRO_EVENT_MAP[ev.id]).toBeTruthy();
      for (const t of ev.when.territories ?? []) covered.add(t);
      expect(ev.choices).toHaveLength(2);
      for (const choice of ev.choices) {
        expect(choice.label).not.toContain('猫：');
        expect(choice.label).not.toContain('狗：');
        expect(choice.label).not.toContain('竖尾/摇尾');
        expect(choice.label).not.toContain('摇尾/竖尾');
        for (const out of choice.outcomes) {
          const effectiveSpecies = out.when?.species ?? ev.when.species;
          if (effectiveSpecies !== 'cat') {
            expect(out.text.includes('猫粮'), `${ev.id}/${out.id} 非猫专属分支出现猫粮`).toBe(false);
          }
          if (effectiveSpecies !== 'dog') {
            expect(out.text.includes('狗粮'), `${ev.id}/${out.id} 非狗专属分支出现狗粮`).toBe(false);
          }
        }
      }
    }
    expect(covered.size).toBe(TERRITORY_IDS.length);
  });

  it('ACTION_FEEDBACKS 严格猫狗分轨：非猫专属不含猫粮/猫屋，非狗专属不含狗粮', () => {
    for (const item of ACTION_FEEDBACKS) {
      if (item.when.species !== 'cat') {
        expect(item.text.includes('猫粮'), `${item.id} 非猫专属含猫粮`).toBe(false);
        expect(item.text.includes('猫屋'), `${item.id} 非猫专属含猫屋`).toBe(false);
      }
      if (item.when.species !== 'dog') {
        expect(item.text.includes('狗粮'), `${item.id} 非狗专属含狗粮`).toBe(false);
      }
    }
  });

  it('normalizeGameState 补齐 V2.2 新字段', () => {
    const legacy = { ...makeState() } as Record<string, unknown>;
    delete legacy.pendingMicroEventId;
    delete legacy.dayActionEffects;
    const normalized = normalizeGameState(legacy as unknown as GameState);
    expect(normalized.pendingMicroEventId).toBeNull();
    expect(normalized.dayActionEffects).toEqual([]);
  });
});
