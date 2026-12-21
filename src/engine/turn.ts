import type {
  ActionId,
  CalendarWarning,
  EventChoiceEffect,
  EventResolution,
  GameEvent,
  GameState,
  MonthKind,
  SiblingState,
  TerritoryId,
} from '../types';
import { getBreed } from '../data/breeds';
import { URBAN_MAP, getProvince } from '../data/regions';
import {
  computeWarnings,
  combineHazardEffects,
  nextMonth,
  type WarningContext,
} from './calendar';
import { ACTION_MAP } from '../data/meta';
import {
  EVENT_MAP,
  getEvent,
  matchSiblings,
  pickEnvOutcome,
  pickWeightedEvent,
  pickWeightedOutcome,
  seasonOfMonthNumber,
  type EventContext,
  type EventEnvContext,
} from '../data/events';
import { TERRITORY_MAP, familiarityAccidentFactor } from '../data/territories';
import {
  activePerksOf,
  ownedPerksOf,
  perkAccidentMul,
  perkHungerDecayMul,
  TERRITORY_PERKS,
} from '../data/perks';
import { socialHabitOf, SOCIAL_HABIT_META } from '../data/social';
import { planMigration, resolveAction, resolveMigration } from './actions';
import {
  addLog,
  addMonthRecord,
  advanceMonth,
  applyAdoptionModifier,
  applyEffects,
  applyFamiliarity,
  applySocialDelta,
  applyStatDelta,
  killState,
} from './state';
import { revealSiblings, cityTierOf } from './birth';
import { chance, clamp, pickOne, type Rng } from './rng';
import { freezeAdoptionCeiling, offerAdoption } from './adoption';
import {
  isFragileOriginStart,
  MAX_SINGLE_EVENT_HEALTH_LOSS,
  streetHazardLossMultiplier,
} from './adaptability';
import { pickActionFeedback } from '../data/actionFeedback';
import { ACTION_MICRO_EVENT_MAP, microConditionHit, pickMicroEvent } from '../data/actionMicroEvents';
import { resolveEchoText } from '../sensory/codec';

const LEGACY_BY_BOON: Record<string, string> = {
  'warm-shelter': 'ev-legacy-warm-shelter',
  'feeding-spot': 'ev-legacy-feeding-spot',
  'danger-warning': 'ev-legacy-danger-warning',
};

const MILESTONES: Record<number, string> = {
  6: '半年了。你从纸箱里爬出来，第一次意识到这条巷子有多大。',
  12: '一岁。你活过了第一个完整的四季，胡须上还留着冬天的白霜。',
  18: '一岁半。你知道哪扇门后常有饭碗，也知道哪条路天黑后不能走。',
  24: '两岁。你在街头真正立住了脚，街上新来的幼崽开始躲着你走。',
  36: '三岁。街上的同类换了一批又一批，你还在。',
  60: '五岁。你已经比大多数同类活得久，走路开始有点慢。',
};

export interface StrayActInfo {
  act: 1 | 2 | 3 | 4 | 5;
  name: string;
  subtitle: string;
}

/** 流浪期 5 幕阶段划分，用于顶部进度与叙事节奏感 */
export function strayActOf(ageMonths: number): StrayActInfo {
  if (ageMonths < 6) return { act: 1, name: '第 1 幕 · 睁眼摸索', subtitle: '幼崽学步期' };
  if (ageMonths < 12) return { act: 2, name: '第 2 幕 · 首冬试炼', subtitle: '走过第一个四季' };
  if (ageMonths < 24) return { act: 3, name: '第 3 幕 · 街头立身', subtitle: '寻找身份与去处' };
  if (ageMonths < 48) return { act: 4, name: '第 4 幕 · 盛年风云', subtitle: '熟知这条街的规矩' };
  return { act: 5, name: '第 5 幕 · 漫长暮色', subtitle: '胡须泛白的老居民' };
}

export function warningContext(state: GameState): WarningContext {
  return {
    provinceCode: state.provinceCode,
    urban: state.urban,
    lifeRole: state.lifeRole,
    seed: state.seed,
    ageMonths: state.ageMonths,
  };
}

/** 下月街头日历预警（提前 1 个月） */
export function previewWarnings(state: GameState): CalendarWarning[] {
  return computeWarnings(warningContext(state), nextMonth(state.month), state.ageMonths + 1);
}

export function eventContext(state: GameState): EventContext {
  const province = getProvince(state.provinceCode);
  return {
    species: state.species,
    breedId: state.breedId,
    provinceCode: state.provinceCode,
    climateZone: province.climateZone,
    urban: state.urban,
    role: state.lifeRole,
    month: state.month,
    ageMonths: state.ageMonths,
    trust: state.stats.trust,
    enforcementHeat: state.stats.enforcementHeat,
    shelterLevel: state.shelterLevel,
    flags: state.flags as unknown as Record<string, boolean>,
    usedOnce: state.usedOnceEvents,
    legacyEchoId: state.legacyEcho ? 'available' : null,
    territory: state.territory,
    familiarity: state.territoryFamiliarity,
    socialHabit: socialHabitOf(state.socialScore),
    timeOfDay: state.timeOfDay,
    encounterCounts: state.encounterCounts,
    activePerks: ownedPerksOf(state),
    recentEventIds: state.recentEventIds,
    litter: state.litter,
    companionSiblingId: state.companionSiblingId,
  };
}

export interface PickedEvent {
  event: GameEvent | null;
  /** siblingMatch 事件绑定的焦点同窝 ID（写入 activeSiblingId） */
  siblingId: string | null;
}

/** 结伴期满散场事件 ID（引擎强制触发，不进随机池） */
const PART_EVENT_IDS = ['ev-sib-comp-part-adopt', 'ev-sib-comp-part-drift'];

/**
 * 抽取当月深度事件并为 siblingMatch 事件绑定焦点同窝：
 * - isCompanion 直接取当前结伴同窝；
 * - 其余从候选中确定性抽取一只。
 */
export function pickEventWithSibling(state: GameState, rng: Rng): PickedEvent {
  if (state.legacyEcho && state.legacyBoonsLeft > 0) {
    const id = LEGACY_BY_BOON[state.legacyEcho.boonType];
    if (id && EVENT_MAP[id] && !state.usedOnceEvents.includes(id)) {
      return { event: EVENT_MAP[id], siblingId: null };
    }
  }
  const event = pickWeightedEvent(eventContext(state), rng);
  if (!event?.conditions?.siblingMatch) return { event, siblingId: null };
  const match = event.conditions.siblingMatch;
  if (match.isCompanion && state.companionSiblingId) {
    return { event, siblingId: state.companionSiblingId };
  }
  const candidates = matchSiblings(state.litter, match, {
    territory: state.territory,
    ageMonths: state.ageMonths,
    truckMigrated: state.flags.truckMigrated,
    companionSiblingId: state.companionSiblingId,
  });
  if (candidates.length === 0) return { event, siblingId: null };
  return { event, siblingId: pickOne(candidates, rng).id };
}

/** 兼容旧调用：只取事件本体 */
export function pickEventForState(state: GameState, rng: Rng): GameEvent | null {
  return pickEventWithSibling(state, rng).event;
}

/**
 * 结伴期满散场事件：黏人 / 瘦弱的同窝更可能被投喂人接走，
 * 胆大 / 警觉的更可能在雨里走散。已用过的退选另一条，都用过返回 null（走自动散场）。
 */
function pickPartEventForCompanion(state: GameState): GameEvent | null {
  const companion = state.litter.find((s) => s.id === state.companionSiblingId);
  if (!companion) return null;
  const preferAdopt = companion.temperament === 'clingy' || companion.temperament === 'fragile';
  const ordered = preferAdopt ? PART_EVENT_IDS : [...PART_EVENT_IDS].reverse();
  for (const id of ordered) {
    const ev = EVENT_MAP[id];
    if (ev && !state.usedOnceEvents.includes(id)) return ev;
  }
  return null;
}

/** 散场事件均已用过时的兜底：自动温柔散场并写暗记 */
function autoPartCompanion(state: GameState): GameState {
  const idx = state.litter.findIndex((s) => s.id === state.companionSiblingId);
  const note = '你们在某个普通的清晨各自走散，没有告别。';
  if (idx < 0) return { ...state, companionSiblingId: null, companionMonthsLeft: 0 };
  const sib = state.litter[idx];
  const updated: SiblingState = {
    ...sib,
    relation: 'parted',
    milestones: [
      ...sib.milestones,
      { ageMonths: state.ageMonths, text: note, revealed: true, kind: 'encounter' },
    ],
  };
  const litter = [...state.litter];
  litter[idx] = updated;
  const next: GameState = { ...state, litter, companionSiblingId: null, companionMonthsLeft: 0 };
  return addLog(next, '作伴的日子到了头，你们在某个普通的清晨各自走散。', 'system');
}

export interface TurnResult {
  state: GameState;
  logs: string[];
  event: GameEvent | null;
  warnings: CalendarWarning[];
  died: boolean;
}

interface BleedResult {
  state: GameState;
  died: boolean;
  cause: string;
  accident: boolean;
  hp: number;
  note: string;
}

function applyMonthlyBleed(
  state: GameState,
  warnings: CalendarWarning[],
  rng: Rng,
): BleedResult {
  const breed = getBreed(state.breedId);
  const province = getProvince(state.provinceCode);
  const urban = URBAN_MAP[state.urban];
  const hazard = combineHazardEffects(warnings);
  const tier = cityTierOf(state);
  const territory = TERRITORY_MAP[state.territory];
  const social = SOCIAL_HABIT_META[socialHabitOf(state.socialScore)];
  const shelter = state.shelterLevel;
  const shelterBonus = Math.max(0, shelter + territory.shelterMod * 0.5);
  const foodMultiplier = hazard.foodMultiplier * territory.foodMultiplier;
  // 领地持续状态：仅统计当前领地内实际生效（排除寒暑假 / 春节断档）的条目
  const activePerks = activePerksOf(state);
  const perkHunger = perkHungerDecayMul(activePerks);
  const perkAccident = perkAccidentMul(activePerks);
  const perkMood = activePerks.reduce((sum, perk) => sum + TERRITORY_PERKS[perk].moodDelta, 0);
  const perkTrust = activePerks.reduce((sum, perk) => sum + TERRITORY_PERKS[perk].trustDelta, 0);
  const perkEnforcement = activePerks.reduce(
    (sum, perk) => sum + TERRITORY_PERKS[perk].enforcementDelta,
    0,
  );
  const famous = state.flags.internetFamous;
  // 网红的管理压力只落在人流密集领地：搬去桥洞 / 乡村 / 厂区即摆脱
  const famousCrowd =
    famous && ['campus', 'commercial-street', 'old-compound'].includes(state.territory) ? 1.2 : 0;
  // V2.3 结伴被动：背靠背取暖，寒意失温 ×0.85；月度心情 +2（严守 36M+ 收养封顶红线，不碰收养）
  const companionWarm = state.companionSiblingId !== null;
  const companionColdStress = hazard.coldStress * (companionWarm ? 0.85 : 1);
  let stats = { ...state.stats };

  const hungerDecay = Math.round(
    11 *
      breed.baseStats.hungerDecayMod *
      social.hungerDecayMul *
      perkHunger *
      (1.6 - foodMultiplier * 0.6) *
      (shelter === 2 ? 0.92 : 1),
  );
  stats.hunger = clamp(stats.hunger - hungerDecay);
  const keenEnergyDrain = breed.passiveTrait.effectKey === 'keen-mind' ? 2 : 0;
  stats.energy = clamp(stats.energy - (6 + keenEnergyDrain + (hazard.coldStress > 0 ? 3 : 0)));

  let hp = 0;
  if (stats.hunger < 15) hp -= 6;
  if (stats.energy < 15) hp -= 3;
  hp -=
    companionColdStress *
    (1 - breed.baseStats.coldResist) *
    (1 - shelterBonus * 0.24) *
    social.coldLossMul;
  hp -= hazard.heatStress * (1 - breed.baseStats.heatResist) * (1 - shelterBonus * 0.16);
  // V3.1 折耳猫「软骨隐痛」：一岁后关节慢性负荷（有稳窝时可明显缓解）
  if (breed.passiveTrait.effectKey === 'cartilage-ache' && state.ageMonths >= 12) {
    hp -= shelter === 2 ? 0.6 : hazard.coldStress > 0 ? 1.6 : 1.0;
  }
  if (state.flags.sick) hp -= 3.5;
  if (state.flags.injured) hp -= 2.5;
  if (state.ageMonths > 108) hp -= 1.5 + (state.ageMonths - 108) * 0.25;
  if (stats.hunger > 65 && !state.flags.sick && state.ageMonths <= 120) hp += 2.5;
  stats.health = clamp(stats.health + hp);

  const keenLonelyDip =
    breed.passiveTrait.effectKey === 'keen-mind' &&
    socialHabitOf(state.socialScore) === 'solitary' &&
    stats.trust < 40
      ? -2
      : 0;
  stats.mood = clamp(
    stats.mood +
      hazard.moodDelta +
      perkMood +
      keenLonelyDip +
      (companionWarm ? 2 : 0) +
      (state.flags.neutered ? 1 : 0) +
      (stats.hunger > 60 ? 2 : -2.5),
  );
  stats.trust = clamp(stats.trust + perkTrust);
  const nightShadowHeatMul = breed.passiveTrait.effectKey === 'night-shadow' ? 0.85 : 1;
  stats.enforcementHeat = clamp(
    stats.enforcementHeat +
      2.0 *
        urban.enforcementMultiplier *
        territory.enforcementMultiplier *
        social.enforcementMul *
        hazard.enforcementMultiplier *
        nightShadowHeatMul *
        (0.7 + tier * 0.1) +
      perkEnforcement +
      famousCrowd -
      2,
  );

  const moisture = province.climateZone === 'humid-subtropical' ? 0.05 : 0.018;
  // 绝育剪耳：发情期争斗减少、体质更稳，患病概率下降
  const diseaseChance =
    (hazard.diseaseRisk + moisture * 0.4) * social.diseaseMul * (state.flags.neutered ? 0.85 : 1);
  if (chance(rng, diseaseChance) && !state.flags.sick) {
    stats.health = clamp(stats.health - 5);
    state = { ...state, flags: { ...state.flags, sick: true } };
  }
  if (stats.hunger < 12 && chance(rng, 0.14)) {
    stats.health = clamp(stats.health - 7);
  }

  let next: GameState = { ...state, stats };
  let died = false;
  let cause = '';
  let accident = false;

  // 随机意外：前 6 个月免于纯随机暴毙，让玩家有完整空间经历四季与身份分支
  const accidentChance =
    (0.0045 + stats.enforcementHeat * 0.0001 + (state.urban === 'metro-core' ? 0.002 : 0)) *
    social.accidentMul *
    perkAccident *
    (state.flags.neutered ? 0.78 : 1) *
    (breed.passiveTrait.effectKey === 'night-shadow' || breed.passiveTrait.effectKey === 'four-eye-guard'
      ? 0.78
      : breed.passiveTrait.effectKey === 'tuxedo-chaos'
        ? 1.12
        : 1) *
    familiarityAccidentFactor(state.territoryFamiliarity);
  if (next.ageMonths > 6 && chance(rng, accidentChance)) {
    const loss = 18 + Math.floor(rng() * 20);
    next = {
      ...next,
      stats: applyStatDelta(next.stats, { health: -loss, mood: -6, energy: -6 }),
      flags: { ...next.flags, injured: true },
    };
    accident = true;
    cause = state.urban === 'metro-core' ? '在环城路与车流之间，被车灯照住的那一瞬' : '一场没有预兆的意外';
  }

  if (next.stats.health <= 0) {
    died = true;
    accident = accident || hazard.heatStress > hazard.coldStress * 1.2;
    cause =
      cause ||
      (state.ageMonths > 108
        ? '漫长的街头岁月走到尽头，你在一个安静的角落闭上了眼睛'
        : hazard.coldStress > 1
          ? '一个寒冷的夜里，你没有再醒来'
          : hazard.heatStress > 1
            ? '高温与脱水，把你留在了正午的柏油路上'
            : stats.hunger < 12
              ? '长期的饥饿耗尽了最后一点力气'
              : '身体里的病，终于赢了');
  }

  return { state: next, died, cause, accident, hp: Math.round(hp), note: hazard.note };
}

function marksSeasonProgress(state: GameState): GameState {
  const province = getProvince(state.provinceCode);
  const breed = getBreed(state.breedId);
  const flags = { ...state.flags };
  let changed = false;
  if ((state.month === 1 || state.month === 2) && state.urban !== 'rural-village' && !flags.springFestivalSurvived) {
    flags.springFestivalSurvived = true;
    changed = true;
  }
  if (
    [12, 1, 2].includes(state.month) &&
    ['severe-cold', 'cold-temperate'].includes(province.climateZone) &&
    !flags.survivedSevereWinter
  ) {
    flags.survivedSevereWinter = true;
    changed = true;
  }
  // V3.1：完整熬过 7–8 月三伏盛夏（推进至 9 月且存活至少 5 个月龄）
  if (state.month === 9 && state.ageMonths >= 5 && !flags.summerSurvived) {
    flags.summerSurvived = true;
    changed = true;
  }
  // V3.1：低适应性精品/娇弱开局在街头硬熬满 12 个月完成脱娇野化
  if (
    !flags.wildHardened &&
    !flags.adoptedOnce &&
    state.ageMonths >= 12 &&
    isFragileOriginStart(breed, state.origin)
  ) {
    flags.wildHardened = true;
    changed = true;
  }
  // V3.1：边牧在 10 月龄前同时达成熟悉度 >= 75 与听懂人话 Lv.3
  if (
    !flags.borderPolyglot &&
    state.breedId === 'dog-border' &&
    state.ageMonths <= 10 &&
    Math.max(state.maxFamiliarity ?? 0, state.territoryFamiliarity) >= 75 &&
    (state.stats.trust >= 70 || flags.languageLocked)
  ) {
    flags.borderPolyglot = true;
    changed = true;
  }
  // V3.2：地下车库平安熬过寒冬（进入 3 月且无外伤）
  if (
    !flags.garageWinterSurvived &&
    state.territory === 'underground-garage' &&
    state.month === 3 &&
    state.ageMonths >= 4 &&
    !flags.injured
  ) {
    flags.garageWinterSurvived = true;
    changed = true;
  }
  // V3.2：古寺长住客在院落度过完整四季
  if (
    !flags.templeFourSeasons &&
    state.lifeRole === 'temple-resident' &&
    state.territory === 'temple-hill' &&
    state.months.length >= 12
  ) {
    flags.templeFourSeasons = true;
    changed = true;
  }
  return changed ? { ...state, flags } : state;
}

const STAT_LABELS: Record<string, string> = {
  hunger: '饱腹',
  health: '健康',
  energy: '精力',
  trust: '亲人度',
  mood: '心情',
  enforcementHeat: '警戒',
};

/** 叠加日常微反馈的克制微数值（含防暴毙健康保护与 36M+ 收养封顶） */
function applyFeedbackEffects(
  state: GameState,
  feedback: NonNullable<ReturnType<typeof pickActionFeedback>>,
): { state: GameState; effectsLog: string[] } {
  let next = state;
  const effectsLog: string[] = [];
  if (feedback.bonusDelta) {
    const protectedDelta = { ...feedback.bonusDelta };
    if (protectedDelta.health !== undefined && protectedDelta.health < 0) {
      protectedDelta.health = Math.max(protectedDelta.health, 1 - next.stats.health);
    }
    next = { ...next, stats: applyStatDelta(next.stats, protectedDelta) };
    for (const [k, v] of Object.entries(protectedDelta)) {
      if (typeof v === 'number' && v !== 0) {
        effectsLog.push(`${STAT_LABELS[k] ?? k} ${v > 0 ? '+' : ''}${v}`);
      }
    }
  }
  if (feedback.adoptionDelta) {
    const before = next.adoptionModifier;
    next = applyAdoptionModifier(next, feedback.adoptionDelta);
    if (next.adoptionModifier !== before) {
      effectsLog.push(`收养机缘 ${feedback.adoptionDelta > 0 ? '+' : ''}${Math.round(feedback.adoptionDelta * 100)}%`);
    }
  }
  if (feedback.socialDelta) {
    next = applySocialDelta(next, feedback.socialDelta);
    effectsLog.push(`习性 ${feedback.socialDelta > 0 ? '+' : ''}${feedback.socialDelta}`);
  }
  if (feedback.familiarityDelta) {
    next = applyFamiliarity(next, feedback.familiarityDelta);
    effectsLog.push(`熟悉度 ${feedback.familiarityDelta > 0 ? '+' : ''}${feedback.familiarityDelta}`);
  }
  return { state: next, effectsLog };
}

/**
 * 白天：轻结算，只切到夜晚，不推进月份、不抽事件。
 * 接入 V2.2：按行动前四维状态匹配短剧场反馈 + 克制微数值 + 25–35% 概率挂起内嵌微抉择。
 * 白天「探路迁移」会先展开同城相邻领地面板，等玩家选定后才进入夜晚。
 *
 * 重要：无论是否挂起微抉择，timeOfDay 必须立即切为 'night'，
 * 保证既有 tests/v2.test.ts 的 `expect(day.state.timeOfDay).toBe('night')` 不变量 100% 绿。
 */
function resolveDayAction(state: GameState, actionId: ActionId, rng: Rng): TurnResult {
  const logs: string[] = [];
  const action = ACTION_MAP[actionId];
  // 按行动前的真实四维状态（饱腹/亲人度/健康/心情）匹配短剧场，避免加完饱腹后极饿分支失效
  const feedback = pickActionFeedback(state, actionId, rng);
  const outcome = resolveAction(state, actionId, rng);
  let next: GameState = {
    ...outcome.state,
    lastActionId: actionId,
    dayActionNote: outcome.note,
    dayActionEffects: [],
  };

  let effectsLog: string[] = [];
  if (feedback) {
    next = { ...next, dayActionNote: feedback.text };
    logs.push(feedback.text);
    next = addLog(next, feedback.text, 'action');
    const applied = applyFeedbackEffects(next, feedback);
    next = applied.state;
    effectsLog = applied.effectsLog;
  } else {
    if (outcome.log) logs.push(outcome.log);
    next = addLog(next, outcome.log || `你选择了「${action.name}」。`, 'action');
  }
  next = { ...next, dayActionEffects: effectsLog };

  if (next.stats.health <= 0) {
    next = killState(next, '白天的那一下，它没能缓过来', true);
    return { state: next, logs, event: null, warnings: [], died: true };
  }

  if (actionId === 'patrol' && next.migrationOptions === null) {
    next = { ...next, migrationOptions: planMigration(next, rng) };
    return { state: next, logs, event: null, warnings: [], died: false };
  }

  /* ===== V2.2：白天内嵌微抉择挂起（25–35% 概率，基础 30%，高光态 36%）===== */
  let pendingMicroEventId: string | null = null;
  if (actionId !== 'patrol') {
    pendingMicroEventId = pickMicroEvent(state, actionId, rng);
  }

  return {
    state: { ...next, timeOfDay: 'night', migrationOptions: null, pendingMicroEventId },
    logs,
    event: null,
    warnings: [],
    died: false,
  };
}

/** 白天探路后的落地选择：搬家或留在原地，然后进入夜晚 */
export function chooseMigration(
  state: GameState,
  target: TerritoryId | 'stay',
): TurnResult {
  const result = resolveMigration(state, target);
  let next: GameState = {
    ...result.state,
    lastActionId: 'patrol',
    dayActionNote: result.note,
    timeOfDay: 'night',
    migrationOptions: null,
    pendingMicroEventId: null,
    dayActionEffects: [],
  };
  next = addLog(next, result.log, 'action');
  if (next.stats.health <= 0) {
    next = killState(next, '搬迁途中，它倒在了陌生的路口', true);
    return { state: next, logs: [result.log], event: null, warnings: [], died: true };
  }
  return { state: next, logs: [result.log], event: null, warnings: [], died: false };
}

/**
 * 玩家选定白天行动后，在 2 选 1 微抉择中选一项。
 * 用确定性 rng 优先匹配符合当前四维状态的 outcomes 分支。
 * 结算后保持 timeOfDay='night'，让玩家紧接着选择夜间 6 格行动。
 */
export function chooseMicroChoice(
  state: GameState,
  choiceId: string,
  rng: Rng,
): TurnResult {
  if (!state.pendingMicroEventId) {
    return { state, logs: [], event: null, warnings: [], died: false };
  }
  const micro = ACTION_MICRO_EVENT_MAP[state.pendingMicroEventId];
  if (!micro) {
    return {
      state: { ...state, pendingMicroEventId: null, dayActionEffects: [] },
      logs: [],
      event: null,
      warnings: [],
      died: false,
    };
  }
  const choice = micro.choices.find((c) => c.id === choiceId) ?? micro.choices[0];

  // 严格过滤符合当前四维状态与物种条件的 outcomes，仅在合法候选池内按权重抽取
  const eligible = choice.outcomes.filter((o) => !o.when || microConditionHit(o.when, state));
  const pool =
    eligible.length > 0
      ? eligible
      : choice.outcomes.filter((o) => !o.when).length > 0
        ? choice.outcomes.filter((o) => !o.when)
        : [choice.outcomes[choice.outcomes.length - 1]];
  const totalWeight = pool.reduce((s, o) => s + o.weight, 0);
  let roll = rng() * totalWeight;
  let selected = pool[pool.length - 1];
  for (const o of pool) {
    roll -= o.weight;
    if (roll <= 0) {
      selected = o;
      break;
    }
  }

  // 结算微数值
  let next: GameState = {
    ...state,
    stats: applyStatDelta(state.stats, selected.effects),
  };
  const effectsLog: string[] = [];
  for (const [k, v] of Object.entries(selected.effects)) {
    if (typeof v === 'number' && v !== 0) {
      effectsLog.push(`${STAT_LABELS[k] ?? k} ${v > 0 ? '+' : ''}${v}`);
    }
  }
  if (selected.adoptionDelta) {
    const before = next.adoptionModifier;
    next = applyAdoptionModifier(next, selected.adoptionDelta);
    if (next.adoptionModifier !== before) {
      effectsLog.push(`收养机缘 ${selected.adoptionDelta > 0 ? '+' : ''}${Math.round(selected.adoptionDelta * 100)}%`);
    }
  }
  if (selected.socialDelta) {
    next = applySocialDelta(next, selected.socialDelta);
    effectsLog.push(`习性 ${selected.socialDelta > 0 ? '+' : ''}${selected.socialDelta}`);
  }
  if (selected.familiarityDelta) {
    next = applyFamiliarity(next, selected.familiarityDelta);
    effectsLog.push(`熟悉度 ${selected.familiarityDelta > 0 ? '+' : ''}${selected.familiarityDelta}`);
  }

  // 健康保护：微抉择不直接致死
  if (next.stats.health <= 0) {
    next = { ...next, stats: { ...next.stats, health: 1 } };
  }

  // 清空挂起 + 更新回响 + 追加日志
  next = {
    ...next,
    pendingMicroEventId: null,
    dayActionNote: selected.text,
    dayActionEffects: effectsLog,
    timeOfDay: 'night',
  };
  next = addLog(next, selected.text, 'action');

  const logs = [selected.text];
  return { state: next, logs, event: null, warnings: [], died: false };
}

/**
 * 夜晚：结算行动（含 V2.2 夜间地点差异化短剧场）→ 推进月份 → 月度消耗 → 抽当月深度事件。
 * 开头自动清空 pendingMicroEventId / dayActionEffects 防死锁。
 */
function resolveNightAction(state: GameState, actionId: ActionId, rng: Rng): TurnResult {
  const logs: string[] = [];
  const action = ACTION_MAP[actionId];
  const feedback = pickActionFeedback(state, actionId, rng);
  const outcome = resolveAction(state, actionId, rng);
  let next: GameState = {
    ...outcome.state,
    lastActionId: actionId,
    dayActionNote: null,
    migrationOptions: null,
    // V2.2 防死锁兜底：无论白天是否挂了微抉择，夜晚开始自动清空
    pendingMicroEventId: null,
    dayActionEffects: [],
  };
  if (feedback) {
    const applied = applyFeedbackEffects(next, feedback);
    next = applied.state;
    logs.push(feedback.text);
  } else if (outcome.log) {
    logs.push(outcome.log);
  }

  const targetMonth = nextMonth(state.month);
  const targetAge = state.ageMonths + 1;
  const warnings = computeWarnings(warningContext(state), targetMonth, targetAge);

  next = advanceMonth(next);
  next = { ...next, timeOfDay: 'day' };
  next = marksSeasonProgress(next);
  next = applyFamiliarity(next, 6);
  next = freezeAdoptionCeiling(next);

  const bleed = applyMonthlyBleed(next, warnings, rng);
  next = bleed.state;
  if (bleed.hp !== 0) {
    logs.push(`这个月身体${bleed.hp > 0 ? `恢复 ${bleed.hp}` : `损耗 ${Math.abs(bleed.hp)}`}。`);
  }

  const kind: MonthKind = bleed.died ? 'crisis' : outcome.kind;
  next = addMonthRecord(next, kind, feedback?.shortNote || outcome.note || bleed.note || action.name);
  next = revealSiblings(next);
  next = addLog(next, feedback?.text || outcome.log || `你选择了「${action.nightName ?? action.name}」。`, 'action');

  if (bleed.died) {
    next = killState(next, bleed.cause, bleed.accident);
    return { state: next, logs, event: null, warnings, died: true };
  }

  // V2.3 结伴倒计时：每月夜晚推进后递减
  if (next.companionSiblingId) {
    next = { ...next, companionMonthsLeft: Math.max(0, (next.companionMonthsLeft ?? 0) - 1) };
  }

  // V2.3 结伴期满：优先触发散场事件，均已用过则自动温柔散场
  let forcedPartEvent: GameEvent | null = null;
  if (next.companionSiblingId && next.companionMonthsLeft === 0) {
    forcedPartEvent = pickPartEventForCompanion(next);
    if (!forcedPartEvent) {
      next = autoPartCompanion(next);
    }
  }

  const picked = forcedPartEvent
    ? { event: forcedPartEvent, siblingId: next.companionSiblingId }
    : pickEventWithSibling(next, rng);
  if (picked.event) {
    next = {
      ...next,
      pendingEventId: picked.event.id,
      phase: 'event',
      lastOutcome: null,
      activeSiblingId: picked.siblingId,
    };
  } else {
    next = { ...next, phase: 'stray', lastOutcome: null, activeSiblingId: null };
  }
  return { state: next, logs, event: picked.event, warnings, died: false };
}

/** 玩家选定 6 选 1 行动：白天只切时段，夜晚推进月份并抽事件 */
export function chooseAction(state: GameState, actionId: ActionId, rng: Rng): TurnResult {
  if (state.timeOfDay === 'day') return resolveDayAction(state, actionId, rng);
  return resolveNightAction(state, actionId, rng);
}

/** 结算事件选项，结果先展示，玩家确认后再推进（推进见 dismissOutcome） */
export function resolveEventChoice(
  state: GameState,
  choiceId: string,
  rng: Rng,
): EventResolution {
  if (!state.pendingEventId) {
    return { state, outcome: '', footnote: '', died: false, triggeredAdoption: false };
  }
  const event = getEvent(state.pendingEventId);
  const choice = event.choices.find((c) => c.id === choiceId);
  if (!choice) {
    return { state, outcome: '', footnote: '', died: false, triggeredAdoption: false };
  }

  // 环境与物种上下文：供加权随机分支与环境分支共用
  const envCtx: EventEnvContext = {
    territory: state.territory,
    climateZone: getProvince(state.provinceCode).climateZone,
    urban: state.urban,
    season: seasonOfMonthNumber(state.month),
    socialHabit: socialHabitOf(state.socialScore),
    familiarity: state.territoryFamiliarity,
    species: state.species,
    encounterCounts: state.encounterCounts,
    flags: state.flags as unknown as Record<string, boolean>,
  };
  // 结算优先级：加权随机 > 环境分支 > 选项默认
  const weighted = pickWeightedOutcome(choice, envCtx, rng);
  const env = weighted ? null : pickEnvOutcome(choice, envCtx);
  // V2.3：焦点同窝特征注入 {{sibling}}（在引擎侧完成解析，日志与档案零残留）
  const siblingMark = state.litter.find((s) => s.id === state.activeSiblingId)?.mark ?? null;
  const outcomeText = resolveEchoText(
    weighted?.outcome ?? env?.outcome ?? choice.outcome,
    state.legacyEcho?.name,
    siblingMark,
  );
  // 选项级 siblingAction 合并进 effectSpec，交由 applyEffects 统一写回焦点同窝
  const baseEffects = weighted?.effects ?? env?.effects ?? choice.effects;
  const effectSpec: EventChoiceEffect = choice.siblingAction
    ? { ...baseEffects, siblingAction: choice.siblingAction }
    : baseEffects;
  const riskSpec = weighted?.risk ?? env?.risk ?? choice.risk;
  const footnoteText = resolveEchoText(
    weighted?.footnote ?? env?.footnote ?? choice.footnote ?? event.footnote,
    state.legacyEcho?.name,
    siblingMark,
  );

  let next: GameState = {
    ...state,
    pendingEventId: null,
    phase: 'stray',
    usedOnceEvents: state.usedOnceEvents.includes(event.id)
      ? state.usedOnceEvents
      : [...state.usedOnceEvents, event.id],
    // 记录最近 2 条事件，抑制同一可重复事件连续两个月刷屏
    recentEventIds: [...state.recentEventIds, event.id].slice(-2),
  };
  if (event.category === 'legacy') {
    next = { ...next, legacyBoonsLeft: Math.max(0, next.legacyBoonsLeft - 1) };
  }

  const applied = applyEffects(next, effectSpec, rng);
  next = applied.state;
  const summaries = [...applied.summaries];

  // V2.3：同窝事件结算完毕后确保焦点同窝清空（无 siblingAction 的事件也清理）
  if (event.conditions?.siblingMatch && next.activeSiblingId !== null) {
    next = { ...next, activeSiblingId: null };
  }

  // V3.3：若事件直接达成特殊真终局（失主寻回 / 救助小院善终），跳过风险并直达走马灯
  if (next.phase === 'slideshow' && next.death) {
    next = addLog(next, outcomeText, 'event');
    return {
      state: next,
      outcome: outcomeText,
      footnote: footnoteText,
      died: true,
      triggeredAdoption: false,
    };
  }

  if (riskSpec && chance(rng, riskSpec.chance)) {
    const scaledLoss = Math.min(
      Math.abs(MAX_SINGLE_EVENT_HEALTH_LOSS),
      Math.max(1, Math.round(riskSpec.healthLoss * streetHazardLossMultiplier(next))),
    );
    next = {
      ...next,
      stats: applyStatDelta(next.stats, { health: -scaledLoss }),
      flags: riskSpec.injury ? { ...next.flags, injured: true } : next.flags,
    };
    summaries.push(riskSpec.message);
  }
  next = marksSeasonProgress(next);

  next = addLog(next, outcomeText, 'event');
  next = {
    ...next,
    lastOutcome: {
      text: outcomeText,
      footnote: footnoteText,
      effects: summaries,
    },
  };

  if (next.stats.health <= 0) {
    const cause = riskSpec?.message ?? '事件之后，它没有撑过那一夜';
    next = killState(next, cause, true);
    return { state: next, outcome: outcomeText, footnote: footnoteText, died: true, triggeredAdoption: false };
  }

  return {
    state: next,
    outcome: outcomeText,
    footnote: footnoteText,
    died: false,
    triggeredAdoption: false,
  };
}

/** 玩家确认事件结果后推进：月龄里程碑 / 收养剧场 */
export function dismissOutcome(state: GameState, rng: Rng): GameState {
  let next: GameState = { ...state, lastOutcome: null };

  const milestone = MILESTONES[next.ageMonths];
  const milestoneKey = `ms-${next.ageMonths}`;
  if (milestone && !next.usedOnceEvents.includes(milestoneKey)) {
    next = {
      ...next,
      usedOnceEvents: [...next.usedOnceEvents, milestoneKey],
      milestoneText: milestone,
      phase: 'milestone',
    };
    return next;
  }

  next = offerAdoption(next, rng);
  return next.phase === 'adoption' ? next : { ...next, phase: 'stray' };
}

export function acknowledgeMilestone(state: GameState, rng: Rng): GameState {
  const next: GameState = { ...state, milestoneText: null, phase: 'stray' };
  return offerAdoption(next, rng);
}
