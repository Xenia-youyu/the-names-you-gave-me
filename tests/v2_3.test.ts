import { describe, expect, it } from 'vitest';
import type { GameState, SiblingState } from '../src/types';
import {
  changeTerritory,
  chooseAction,
  createBirthState,
  migrateProvince,
  mulberry32,
  previewWarnings,
  resolveEventChoice,
  revealSiblings,
} from '../src/engine';
import { EVENT_MAP, isEventEligible, type EventContext } from '../src/data/events';
import { SIBLING_EVENTS } from '../src/data/events/sibling';
import {
  CAT_MARKS,
  DOG_MARKS,
  FADED_MARKS,
  SCENT_CLUES,
  TEMPERAMENT_META,
  backfillAlteredMilestones,
} from '../src/data/siblings';
import { adjacentTerritories, TERRITORY_IDS } from '../src/data/territories';
import { normalizeGameState } from '../src/storage/persistence';
import { resolveEchoText } from '../src/sensory/codec';
import { adoptionProbability } from '../src/engine/adoption';
import { killState } from '../src/engine/state';
import { finalizeLife } from '../src/engine/finalize';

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

const NODE_AGES = [4, 6, 12, 18, 24, 36];

describe('V2.3 · 同窝生成无重复与猫狗分轨', () => {
  it('连续 50 局猫 + 50 局狗：特征与性格互不重复、同月龄零撞句、物种特征词不串', () => {
    for (let seed = 1; seed <= 50; seed += 1) {
      const cat = createBirthState(seed * 7 + 1, { species: 'cat', breedId: 'cat-lihua' });
      const dog = createBirthState(seed * 7 + 2, { species: 'dog', breedId: 'dog-tianyuan' });
      for (const state of [cat, dog]) {
        expect(state.litter).toHaveLength(3);
        const marks = state.litter.map((s) => s.mark);
        expect(new Set(marks).size).toBe(3);
        const tempers = state.litter.map((s) => s.temperament);
        expect(new Set(tempers).size).toBe(3);

        // 同一月龄档位暗记文案零撞句
        for (const age of NODE_AGES) {
          const texts = state.litter
            .map((s) => s.milestones.find((m) => m.ageMonths === age)?.text)
            .filter(Boolean) as string[];
          expect(new Set(texts).size).toBe(texts.length);
        }

        // 领地互不相同，且至少 1 只落在主角初始领地的相邻领地
        const territories = state.litter.map((s) => s.territory);
        expect(new Set(territories).size).toBe(3);
        const adjacent = adjacentTerritories(state.territory);
        expect(territories.some((t) => adjacent.includes(t))).toBe(true);

        // 6 月龄节点：正常存活时固定为落脚领地的感官线索；早逝（survivedMonths 4~5）时该节点即为断讯
        for (const sib of state.litter) {
          const scent = sib.milestones.find((m) => m.ageMonths === 6);
          if (scent && scent.kind !== 'faded') {
            expect(scent.text).toBe(SCENT_CLUES[sib.territory]);
            expect(scent.kind).toBe('scent');
          }
          if (scent?.kind === 'faded') {
            expect(['dead', 'lost']).toContain(sib.fateType);
            expect(sib.survivedMonths).toBeLessThan(6);
            expect(sib.survivedMonths).toBeGreaterThanOrEqual(4);
          }
        }
      }
      // 猫局不含狗特征、狗局不含猫特征
      const catText = cat.litter.map((s) => s.mark).join('|');
      const dogText = dog.litter.map((s) => s.mark).join('|');
      for (const dogMark of DOG_MARKS) expect(catText).not.toContain(dogMark);
      for (const catMark of CAT_MARKS) expect(dogText).not.toContain(catMark);
    }
  });

  it('早逝 / 走失时间线不穿帮：survivedMonths 之后至多 1 条断讯，绝无更晚的存活暗记', () => {
    for (let seed = 0; seed < 300; seed += 1) {
      const state = createBirthState(seed);
      for (const sib of state.litter) {
        if (sib.fateType === 'dead' || sib.fateType === 'lost') {
          const after = sib.milestones.filter((m) => m.ageMonths > sib.survivedMonths);
          for (const m of after) {
            expect(m.kind).toBe('faded');
            expect(FADED_MARKS).toContain(m.text);
          }
          expect(after.length).toBeLessThanOrEqual(1);
        } else {
          for (const m of sib.milestones) {
            expect(m.ageMonths).toBeLessThanOrEqual(sib.survivedMonths);
          }
        }
        // 所有节点都在 6 节点档位内
        for (const m of sib.milestones) expect(NODE_AGES).toContain(m.ageMonths);
      }
    }
  });

  it('dead 且 survivedMonths < 12 的同窝绝不出现 18/24/36 月龄存活记录', () => {
    let checked = 0;
    for (let seed = 0; seed < 400 && checked < 30; seed += 1) {
      const state = createBirthState(seed);
      for (const sib of state.litter) {
        if (sib.fateType === 'dead' && sib.survivedMonths < 12) {
          checked += 1;
          for (const m of sib.milestones) {
            if ([18, 24, 36].includes(m.ageMonths)) {
              expect(m.kind).toBe('faded');
            }
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});

describe('V2.3 · 感官线索揭晓与跨省隔离', () => {
  it('6 月龄感官线索揭晓后 unseen → scented', () => {
    const state = { ...stray(11), ageMonths: 6 };
    expect(state.litter.every((s) => s.relation === 'unseen')).toBe(true);
    const revealed = revealSiblings(state);
    const scented = revealed.litter.filter((s) => s.relation === 'scented');
    expect(scented.length).toBeGreaterThan(0);
  });

  it('断讯节点揭晓后 relation → parted', () => {
    for (let seed = 0; seed < 300; seed += 1) {
      const state = createBirthState(seed);
      for (const sib of state.litter) {
        const faded = sib.milestones.find((m) => m.kind === 'faded');
        if (faded) {
          const aged = { ...state, ageMonths: Math.max(state.ageMonths, faded.ageMonths) };
          const revealed = revealSiblings(aged);
          const target = revealed.litter.find((s) => s.id === sib.id);
          expect(target?.relation).toBe('parted');
          return;
        }
      }
    }
  });

  it('跨省后 sameCity 同窝线下重逢事件不再命中', () => {
    const coldSave = EVENT_MAP['ev-sib-reunite-cold-save'];
    expect(coldSave).toBeDefined();
    const litter: SiblingState[] = stray(9).litter.map((s, i) => ({
      ...s,
      fateType: i === 0 ? 'dead' : s.fateType,
      survivedMonths: i === 0 ? 60 : s.survivedMonths,
      relation: 'unseen' as const,
    }));
    const base = {
      litter,
      territory: litter[0].territory,
      ageMonths: 20,
      companionSiblingId: null,
    };
    // 未跨省 → 命中（冬季月份 + 未跨省）
    const before = isEventEligible(coldSave, ctx({ ...base, flags: {}, month: 12 }));
    expect(before).toBe(true);
    // 跨省后 → 一律不命中
    const after = isEventEligible(
      coldSave,
      ctx({ ...base, flags: { truckMigrated: true }, month: 12 }),
    );
    expect(after).toBe(false);
  });

  it('主角身处同窝所在领地时重逢事件获得 ×2.5 倾斜（比异地候选更易抽中）', () => {
    const meet = EVENT_MAP['ev-sib-reunite-territory-meet'];
    expect(meet).toBeDefined();
    const inTown = isEventEligible(
      meet,
      ctx({
        litter: [
          { ...stray(4).litter[0], fateType: 'stray', relation: 'scented', survivedMonths: 60, territory: 'old-compound' },
        ],
        ageMonths: 10,
        territory: 'old-compound',
        flags: {},
      }),
    );
    const elsewhere = isEventEligible(
      meet,
      ctx({
        litter: [
          { ...stray(4).litter[0], fateType: 'stray', relation: 'scented', survivedMonths: 60, territory: 'wet-market' },
        ],
        ageMonths: 10,
        territory: 'old-compound',
        flags: {},
      }),
    );
    expect(inTown).toBe(true);
    expect(elsewhere).toBe(false);
  });
});

describe('V2.3 · 一念改命全链路', () => {
  function coldSaveState(): GameState {
    const base = stray(21);
    const sib = base.litter[0];
    const litter = base.litter.map((s, i) =>
      i === 0
        ? { ...s, fateType: 'dead' as const, survivedMonths: 26, relation: 'unseen' as const }
        : s,
    );
    return {
      ...base,
      month: 12,
      ageMonths: 10,
      phase: 'event',
      pendingEventId: 'ev-sib-reunite-cold-save',
      activeSiblingId: sib.id,
      litter,
    };
  }

  it('寒夜分食：fateType dead → stray、alteredByPlayer 置真、时间线补齐不穿帮', () => {
    const state = coldSaveState();
    const result = resolveEventChoice(state, 'share-half-meal', mulberry32(5));
    expect(result.died).toBe(false);
    const sib = result.state.litter.find((s) => s.id === state.activeSiblingId) as SiblingState;
    expect(sib.fateType).toBe('stray');
    expect(sib.alteredByPlayer).toBe(true);
    expect(sib.alteredNote).toBe('寒夜分食，拉它熬过了那个冬天');
    expect(sib.survivedMonths).toBeGreaterThanOrEqual(48);
    expect(sib.relation).toBe('altered');
    // 时间线补齐：无未揭晓断讯；存活节点覆盖到 min(survivedMonths, 36)
    expect(sib.milestones.some((m) => m.kind === 'faded' && !m.revealed)).toBe(false);
    const aliveAges = sib.milestones.filter((m) => m.kind !== 'faded').map((m) => m.ageMonths);
    for (const age of NODE_AGES) {
      if (age <= sib.survivedMonths) expect(aliveAges).toContain(age);
    }
    // 焦点同窝结算后清空
    expect(result.state.activeSiblingId).toBeNull();
    // 代价生效
    expect(result.state.stats.hunger).toBeLessThanOrEqual(state.stats.hunger);
  });

  it('退半步让收养：stray → indoor 且 36M 后正向收养修正被封顶、负向仍生效', () => {
    const base = stray(33);
    const sib = base.litter[1];
    const litter = base.litter.map((s, i) =>
      i === 1 ? { ...s, fateType: 'stray' as const, survivedMonths: 120 } : s,
    );
    const state: GameState = {
      ...base,
      ageMonths: 40,
      adoptionCeilingAt36: 0.05,
      adoptionModifier: 0,
      phase: 'event',
      pendingEventId: 'ev-sib-reunite-yield-adoption',
      activeSiblingId: sib.id,
      litter,
    };
    // 正向 +0.025（自己先蹭罐头）在 36M 后应被丢弃
    const positive = resolveEventChoice(state, 'step-up-first', mulberry32(2));
    expect(positive.state.adoptionModifier).toBe(0);
    expect(adoptionProbability(positive.state)).toBeLessThanOrEqual(0.05 + 1e-9);
    // 负向 -0.02（退半步）不受封顶影响，随时生效
    const negative = resolveEventChoice(state, 'step-back-yield', mulberry32(2));
    const altered = negative.state.litter.find((s) => s.id === sib.id) as SiblingState;
    expect(altered.fateType).toBe('indoor');
    expect(altered.alteredNote).toBe('巷口让步，把进屋的机会留给了它');
    expect(negative.state.adoptionModifier).toBeCloseTo(-0.02, 6);
  });
});

describe('V2.3 · 短暂结伴', () => {
  it('结伴月度被动：寒夜失温扣血减少且心情恰好 +2（同种子对照）', () => {
    // 找一个下月有寒潮预警的种子（严寒省份 + 冬季目标月）
    let found: GameState | null = null;
    for (let seed = 0; seed < 60 && !found; seed += 1) {
      const base = { ...createBirthState(seed, { provinceCode: 'HLJ' }), phase: 'stray' as const, month: 11 };
      if (previewWarnings(base).some((w) => w.effects.coldStress > 0)) found = base;
    }
    expect(found).not.toBeNull();
    const solo = found as GameState;
    const withCompanion: GameState = { ...companionFrom(solo) };
    // 先过白天（切到夜晚），夜晚行动才推进月份并触发月度 bleed
    const pairNight = chooseAction(withCompanion, 'rest', mulberry32(9)).state;
    const soloNight = chooseAction(solo, 'rest', mulberry32(9)).state;
    const nightSolo = chooseAction(soloNight, 'scavenge', mulberry32(10));
    const nightPair = chooseAction(pairNight, 'scavenge', mulberry32(10));
    expect(nightPair.state.stats.mood).toBe(nightSolo.state.stats.mood + 2);
    expect(nightPair.state.stats.health).toBeGreaterThanOrEqual(nightSolo.state.stats.health);
    // 结伴期倒计时递减
    expect(nightPair.state.companionMonthsLeft).toBe(withCompanion.companionMonthsLeft - 1);
  });

  it('同城搬离温柔散场：清空结伴、关系回 reunited、写路口目送暗记', () => {
    const state = companionState();
    const sibId = state.companionSiblingId as string;
    const target = adjacentTerritories(state.territory)[0];
    const moved = changeTerritory(state, target);
    expect(moved.companionSiblingId).toBeNull();
    expect(moved.companionMonthsLeft).toBe(0);
    const sib = moved.litter.find((s) => s.id === sibId) as SiblingState;
    expect(sib.relation).toBe('reunited');
    const last = sib.milestones[sib.milestones.length - 1];
    expect(last.text).toContain('路口');
    expect(last.revealed).toBe(true);
  });

  it('跨省迁徙散场：关系置 parted 且此后 sameCity 重逢不再命中', () => {
    const state = companionState();
    const sibId = state.companionSiblingId as string;
    const moved = migrateProvince(state, mulberry32(4));
    expect(moved.flags.truckMigrated).toBe(true);
    expect(moved.companionSiblingId).toBeNull();
    const sib = moved.litter.find((s) => s.id === sibId) as SiblingState;
    expect(sib.relation).toBe('parted');
    const meet = EVENT_MAP['ev-sib-reunite-territory-meet'];
    const eligible = isEventEligible(
      meet,
      ctx({
        litter: moved.litter,
        ageMonths: moved.ageMonths,
        territory: moved.territory,
        flags: { truckMigrated: true },
      }),
    );
    expect(eligible).toBe(false);
  });

  it('改命补齐：backfillAlteredMilestones 与同窝其他成员零撞句', () => {
    const litter = stray(27).litter;
    const target = { ...litter[0], fateType: 'stray' as const, survivedMonths: 48 };
    const draft = [target, litter[1], litter[2]];
    const milestones = backfillAlteredMilestones(draft, target.id, mulberry32(3));
    const othersAt = (age: number) =>
      [litter[1], litter[2]].map((s) => s.milestones.find((m) => m.ageMonths === age)?.text);
    for (const m of milestones) {
      const occupied = othersAt(m.ageMonths);
      if (occupied.every(Boolean)) {
        expect(occupied).not.toContain(m.text);
      }
    }
  });
});

/** 从任一流浪态构造同种子结伴态（仅改结伴字段，其余完全一致） */
function companionFrom(solo: GameState): GameState {
  const sib: SiblingState = {
    ...solo.litter[0],
    relation: 'companion',
    fateType: 'stray',
    survivedMonths: Math.max(solo.litter[0].survivedMonths, solo.ageMonths + 12),
  };
  const litter = solo.litter.map((s) => (s.id === sib.id ? sib : s));
  return { ...solo, litter, companionSiblingId: sib.id, companionMonthsLeft: 4 };
}

/** 构造一个正处于短暂结伴状态的流浪态 */
function companionState(): GameState {
  return companionFrom(stray(15));
}

describe('V2.3 · 事件库与占位符', () => {
  it('SIBLING_EVENTS ≥ 14 条、ID 唯一、正文含 {{sibling}} 且解析后零残留', () => {
    expect(SIBLING_EVENTS.length).toBeGreaterThanOrEqual(14);
    const ids = SIBLING_EVENTS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const event of SIBLING_EVENTS) {
      const resolved = resolveEchoText(event.body, null, '白袜子的老大');
      expect(resolved).not.toContain('{{');
      expect(resolved).not.toContain('白袜子的老大原型');
      for (const choice of event.choices) {
        const outcome = resolveEchoText(choice.outcome, null, '白袜子的老大');
        expect(outcome).not.toContain('{{');
      }
    }
    expect(ids).toContain('ev-sib-infant-huddle');
    expect(ids).toContain('ev-sib-comp-part-adopt');
    expect(ids).toContain('ev-sib-comp-part-drift');
  });

  it('结伴日常事件需要 isCompanion，散场事件仅在期满强制触发（不进随机池）', () => {
    const warmth = EVENT_MAP['ev-sib-comp-warmth'];
    const partAdopt = EVENT_MAP['ev-sib-comp-part-adopt'];
    expect(warmth).toBeDefined();
    expect(partAdopt).toBeDefined();
    const litter = [companionState().litter[0]];
    const companionId = litter[0].id;
    // 结伴中 → warmth 命中
    expect(
      isEventEligible(
        warmth,
        ctx({ litter, companionSiblingId: companionId, ageMonths: 12, territory: litter[0].territory, flags: {} }),
      ),
    ).toBe(true);
    // 非结伴 → warmth 不命中
    expect(
      isEventEligible(warmth, ctx({ litter, companionSiblingId: null, ageMonths: 12, territory: litter[0].territory, flags: {} })),
    ).toBe(false);
    // 散场事件带 requiredFlag 门，永不进随机池（由引擎期满强制触发）
    expect(partAdopt.conditions?.requiredFlag).toBeTruthy();
  });
});

describe('V2.3 · 旧存档兼容', () => {
  it('normalizeGameState 无损补齐 temperament / territory / relation / 结伴字段', () => {
    const base = stray(19);
    const legacy = {
      ...base,
      companionSiblingId: undefined,
      companionMonthsLeft: undefined,
      activeSiblingId: undefined,
      litter: base.litter.map((s) => ({
        ...s,
        temperament: undefined,
        territory: undefined,
        relation: undefined,
        alteredByPlayer: undefined,
        alteredNote: undefined,
        milestones: s.milestones.map((m) => ({ ageMonths: m.ageMonths, text: m.text, revealed: m.revealed })),
      })),
    } as unknown as GameState;
    const normalized = normalizeGameState(legacy);
    expect(normalized.companionSiblingId).toBeNull();
    expect(normalized.companionMonthsLeft).toBe(0);
    expect(normalized.activeSiblingId).toBeNull();
    normalized.litter.forEach((sib, i) => {
      expect(sib.temperament).toBeTruthy();
      expect(TEMPERAMENT_META[sib.temperament]).toBeDefined();
      expect(sib.territory).toBe(base.territory);
      expect(sib.relation).toBe('unseen');
      expect(sib.alteredByPlayer).toBe(false);
      expect(sib.alteredNote).toBeNull();
      expect(sib.milestones.length).toBeGreaterThan(0);
      expect(i).toBeLessThan(4);
    });
  });

  it('终局档案：alteredByPlayer 同窝在档案中保留改写标记', () => {
    const base = stray(23);
    const litter = base.litter.map((s, i) =>
      i === 0
        ? {
            ...s,
            alteredByPlayer: true,
            alteredNote: '寒夜分食，拉它熬过了那个冬天',
            fateType: 'stray' as const,
            relation: 'altered' as const,
          }
        : s,
    );
    const dying = killState({ ...base, litter }, '测试收尾', false);
    const archive = finalizeLife(dying, {}, 0, 0).archive;
    const altered = archive.siblings[0];
    expect(altered.alteredByPlayer).toBe(true);
    expect(altered.alteredNote).toBe('寒夜分食，拉它熬过了那个冬天');
  });
});

describe('V2.3 · 事件资格上下文完整性', () => {
  it('全部 TERRITORY_IDS × 全部同窝领地组合下 matchSiblings 不抛错', () => {
    const litter = stray(5).litter;
    for (const territory of TERRITORY_IDS) {
      for (const event of SIBLING_EVENTS) {
        if (!event.conditions?.siblingMatch) continue;
        expect(() =>
          isEventEligible(
            event,
            ctx({ litter, territory, ageMonths: 10, flags: {}, companionSiblingId: null }),
          ),
        ).not.toThrow();
      }
    }
  });
});
