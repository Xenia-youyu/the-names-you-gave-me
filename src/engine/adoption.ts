import type { GameState } from '../types';
import { getBreed } from '../data/breeds';
import { getProvince } from '../data/regions';
import { TERRITORY_MAP } from '../data/territories';
import { isPerkActive } from '../data/perks';
import { socialHabitOf } from '../data/social';
import { ADOPTION_STEPS, NAMING_CANDIDATES } from '../data/adoption';
import { appendName, makeNameEntry, pickCandidateNames } from '../sensory/codec';
import { applyEffects, applyStatDelta, addLog, addMonthRecord, killState } from './state';
import { chance, clamp, type Rng } from './rng';

/** 收养基础概率：低基数，让 10–36 月龄成为被多维条件拉扯的黄金窗口 */
const BASE_PROBABILITY = 0.02;

/** 10–36 月龄动态概率（与月龄无关，月龄门槛由外层判断） */
function dynamicProbability(state: GameState): number {
  const breed = getBreed(state.breedId);
  const province = getProvince(state.provinceCode);
  const territory = TERRITORY_MAP[state.territory];
  const habit = socialHabitOf(state.socialScore);

  let probability = BASE_PROBABILITY;
  probability += ((state.stats.trust - 58) / 42) * 0.11;
  probability += (breed.baseStats.adoptionAppeal - 1) * 0.06;
  probability += (province.adoptionCulture - 0.5) * 0.05;
  probability += territory.adoptionBias;

  if (state.flags.neutered) probability += 0.025;
  // 网红曝光：照片传上互联网后 10–36 月龄领养关注显著提升
  if (state.flags.internetFamous) probability += 0.045;
  // 夜班店员的「求领养」便签带来的稳定曝光
  if (isPerkActive('store-clerk-night', state)) probability += 0.015;
  if (state.stats.health >= 75) probability += 0.015;
  if (state.stats.mood >= 70) probability += 0.015;
  if (state.lastActionId === 'follow-human') probability += 0.06;

  if (state.flags.sick) probability -= 0.07;
  if (state.flags.injured) probability -= 0.06;
  if (state.stats.enforcementHeat >= 60) probability -= 0.04;
  if (habit === 'solitary') probability -= 0.04;
  if (state.flags.escapedAdoption) probability -= 0.12;

  probability += state.adoptionModifier;
  return probability;
}

/**
 * 收养概率：
 * - 10–36 月龄：clamp(dynamic, 0.01, 0.28)
 * - 36 月龄之后：以 36 月龄冻结值封顶，随年龄温和衰减，正向变量不再起作用
 */
export function adoptionProbability(state: GameState): number {
  if (state.lifeRole === 'indoor') return 0;
  if (state.flags.adoptedOnce && !state.flags.reAbandoned) return 0;
  if (state.ageMonths < 10) return 0;
  if (state.stats.health < 30) return 0;
  if (state.stats.trust < 58) return 0;

  if (state.ageMonths <= 36) {
    return clamp(dynamicProbability(state), 0.01, 0.28);
  }

  const ceiling = state.adoptionCeilingAt36 ?? clamp(dynamicProbability(state), 0.01, 0.28);
  const yearsOver36 = (state.ageMonths - 36) / 12;
  const ageDecay = yearsOver36 * 0.025;
  let negative = 0;
  if (state.flags.sick) negative += 0.07;
  if (state.flags.injured) negative += 0.06;
  if (state.flags.escapedAdoption) negative += 0.12;
  const floor = negative > 0 ? 0.005 : 0.015;
  return Math.min(ceiling, Math.max(floor, ceiling - negative - ageDecay));
}

/** 首次到达 36 月龄时冻结正向概率上限（旧存档直接 >36 月龄则按 36 月龄基准补快照） */
export function freezeAdoptionCeiling(state: GameState): GameState {
  if (state.adoptionCeilingAt36 !== null) return state;
  if (state.ageMonths < 36) return state;
  return {
    ...state,
    adoptionCeilingAt36: clamp(dynamicProbability(state), 0.01, 0.28),
  };
}

function buildCandidateNames(state: GameState): string[] {
  const base = pickCandidateNames(state.city, state.species, 3);
  const extra = NAMING_CANDIDATES.filter((n) => !base.includes(n)).slice(0, 2);
  return [...new Set([...base, ...extra])].slice(0, 4);
}

/** 满足条件时开启航空箱 3 步剧场 */
export function offerAdoption(state: GameState, rng: Rng): GameState {
  if (state.phase === 'adoption' || state.phase === 'indoor') return state;
  const probability = adoptionProbability(state);
  if (probability <= 0 || !chance(rng, probability)) return state;
  return {
    ...state,
    phase: 'adoption',
    adoption: {
      step: 1,
      hearts: 0,
      candidateNames: buildCandidateNames(state),
      steps: [],
    },
  };
}

/** 强制进入剧场（供事件/调试使用） */
export function startAdoption(state: GameState): GameState {
  return {
    ...state,
    phase: 'adoption',
    adoption: {
      step: 1,
      hearts: 0,
      candidateNames: buildCandidateNames(state),
      steps: [],
    },
  };
}

/** 剧场中的一步选择 */
export function resolveAdoptionStep(state: GameState, choiceId: string, rng: Rng): GameState {
  if (!state.adoption) return state;
  const stepDef = ADOPTION_STEPS[state.adoption.step - 1];
  if (!stepDef) return state;
  const choice = stepDef.choices.find((c) => c.id === choiceId);
  if (!choice) return state;

  const hearts = clamp(state.adoption.hearts + choice.hearts, 0, 4);
  const applied = applyEffects(state, choice.effects, rng);
  let next: GameState = {
    ...applied.state,
    adoption: {
      ...state.adoption,
      hearts,
      steps: [...state.adoption.steps, { step: state.adoption.step, chose: choice.label, text: choice.outcome }],
    },
    lastOutcome: {
      text: choice.outcome,
      footnote: stepDef.footnote,
      effects: applied.summaries,
    },
  };
  next = addLog(next, choice.outcome, 'event');

  if (next.stats.health <= 0) {
    const died = killState(next, '在剧烈应激中，它的心脏没能撑住', true);
    return { ...died, adoption: null };
  }

  if (choice.ending === 'flee') {
    const panicEscape = stepDef.step === 3;
    next = {
      ...next,
      phase: 'stray',
      adoption: null,
      flags: panicEscape ? { ...next.flags, escapedAdoption: true } : next.flags,
      stats: panicEscape ? applyStatDelta(next.stats, { trust: -6, mood: -4 }) : next.stats,
      shelterLevel: panicEscape ? 0 : next.shelterLevel,
    };
    next = addLog(
      next,
      panicEscape ? '你撞开了未扣紧的插销，跑回了熟悉的街头。' : '你转身走回巷子，还想再把这条街走完。',
      'system',
    );
    return next;
  }

  if (choice.ending === 'commit' || stepDef.step === 3) {
    return {
      ...next,
      phase: 'adoption',
      adoption: next.adoption ? { ...next.adoption, step: 4 } : null,
      lastOutcome: null,
    };
  }

  return {
    ...next,
    adoption: next.adoption ? { ...next.adoption, step: next.adoption.step + 1 } : null,
    lastOutcome: null,
  };
}

/** 定名仪式：写入真名，进入家养第 1 章 */
export function confirmTrueName(state: GameState, rawName: string): GameState {
  const name = rawName.trim().slice(0, 12) || '无名';
  const entry = makeNameEntry(name, '新主人', state, true);
  const homeBond = clamp(45 + (state.adoption?.hearts ?? 0) * 8);

  let next: GameState = {
    ...state,
    truename: name,
    names: appendName(state.names, entry),
    lifeRole: 'indoor',
    phase: 'indoor',
    adoption: null,
    flags: {
      ...state.flags,
      adoptedOnce: true,
      languageLocked: true,
    },
    stats: {
      hunger: Math.max(state.stats.hunger, 82),
      health: Math.max(state.stats.health, 72),
      energy: Math.max(state.stats.energy, 78),
      trust: clamp(state.stats.trust + 20),
      mood: Math.max(state.stats.mood, 82),
      enforcementHeat: 0,
    },
    indoor: {
      chapter: 1,
      sceneIndex: 0,
      homeBond,
      trueName: name,
      log: [],
      lastChoice: null,
      lastOutcome: null,
      reAbandonRisk: 0,
    },
  };
  next = addMonthRecord(next, 'indoor-gold', `第一次在屋子里醒来，它叫「${name}」`);
  next = addLog(next, `他把这个名字轻轻叫了三遍，你蹭了过去。`, 'indoor');
  return next;
}
