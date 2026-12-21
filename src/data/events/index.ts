import type {
  ClimateZone,
  EventChoice,
  EventEnvOutcome,
  EventWeightedOutcome,
  GameEvent,
  LifeRole,
  SiblingMatchCondition,
  SiblingState,
  SocialHabit,
  Species,
  TerritoryId,
  TerritoryPerkId,
  TimeOfDay,
  UrbanTier,
} from '../../types';
import { INFANT_EVENTS } from './infant';
import { SEASON_EVENTS } from './season';
import { BREED_EVENTS } from './breed';
import { REGULATION_EVENTS } from './regulation';
import { BRANCH_EVENTS } from './branch';
import { GENERIC_EVENTS } from './generic';
import { LEGACY_EVENTS } from './legacy';
import { TERRITORY_EVENTS } from './territory';
import { SOCIAL_EVENTS } from './social';
import { ADOPTION_ARC_EVENTS } from './adoptionArc';
import { LANDMARK_EVENTS } from './landmark';
import { SIBLING_EVENTS } from './sibling';

export const ALL_EVENTS: GameEvent[] = [
  ...INFANT_EVENTS,
  ...SEASON_EVENTS,
  ...BREED_EVENTS,
  ...REGULATION_EVENTS,
  ...BRANCH_EVENTS,
  ...GENERIC_EVENTS,
  ...LEGACY_EVENTS,
  ...TERRITORY_EVENTS,
  ...SOCIAL_EVENTS,
  ...ADOPTION_ARC_EVENTS,
  ...LANDMARK_EVENTS,
  ...SIBLING_EVENTS,
];

export const EVENT_MAP: Record<string, GameEvent> = Object.fromEntries(
  ALL_EVENTS.map((e) => [e.id, e]),
);

export function getEvent(id: string): GameEvent {
  const event = EVENT_MAP[id];
  if (!event) throw new Error(`未知事件：${id}`);
  return event;
}

export interface EventContext {
  species: Species;
  breedId: string;
  provinceCode: string;
  climateZone: ClimateZone;
  urban: UrbanTier;
  role: LifeRole;
  month: number;
  ageMonths: number;
  trust: number;
  enforcementHeat: number;
  shelterLevel: number;
  flags: Record<string, boolean>;
  usedOnce: string[];
  /** 本地是否存在可用的前世爪印 */
  legacyEchoId: string | null;
  territory: TerritoryId;
  familiarity: number;
  socialHabit: SocialHabit;
  timeOfDay: TimeOfDay;
  /** 地点/人物偶遇计数 */
  encounterCounts: Record<string, number>;
  /** 当前领地已拥有的持续状态（含寒暑假断档中的） */
  activePerks: TerritoryPerkId[];
  /** 最近触发的 2 条事件 ID */
  recentEventIds: string[];
  /** V2.3：同窝名单与当前结伴 ID，供 siblingMatch 资格判定（旧测试手搭上下文可省略） */
  litter?: SiblingState[];
  companionSiblingId?: string | null;
}

/** 同窝匹配的运行时上下文 */
export interface SiblingMatchContext {
  territory: TerritoryId;
  ageMonths: number;
  truckMigrated: boolean;
  companionSiblingId: string | null;
}

/**
 * 从同窝名单中筛选符合 siblingMatch 条件的候选。
 * sameCity 为真且主角已跨省（truckMigrated）时直接返回空——不再线下重逢。
 */
export function matchSiblings(
  litter: SiblingState[],
  match: SiblingMatchCondition,
  ctx: SiblingMatchContext,
): SiblingState[] {
  if (match.sameCity && ctx.truckMigrated) return [];
  return litter.filter((sib) => {
    if (match.relation && !match.relation.includes(sib.relation)) return false;
    if (match.fateTypes && !match.fateTypes.includes(sib.fateType)) return false;
    if (match.temperaments && !match.temperaments.includes(sib.temperament)) return false;
    if (match.sameTerritory && sib.territory !== ctx.territory) return false;
    if (match.aliveAtCurrentAge && ctx.ageMonths > sib.survivedMonths) return false;
    if (match.isCompanion && sib.id !== ctx.companionSiblingId) return false;
    return true;
  });
}

/** 逐笔判断环境条件分支时的上下文 */
export interface EventEnvContext {
  territory: TerritoryId;
  climateZone: ClimateZone;
  urban: UrbanTier;
  season: 'spring' | 'summer' | 'autumn' | 'winter';
  socialHabit: SocialHabit;
  familiarity: number;
  species: Species;
  encounterCounts: Record<string, number>;
  flags: Record<string, boolean>;
}

export function seasonOfMonthNumber(month: number): EventEnvContext['season'] {
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

function envMatches(env: EventEnvOutcome, ctx: EventEnvContext): boolean {
  const when = env.when;
  if (when.territories && !when.territories.includes(ctx.territory)) return false;
  if (when.climateZones && !when.climateZones.includes(ctx.climateZone)) return false;
  if (when.urbanTiers && !when.urbanTiers.includes(ctx.urban)) return false;
  if (when.seasons && !when.seasons.includes(ctx.season)) return false;
  if (when.socialHabits && !when.socialHabits.includes(ctx.socialHabit)) return false;
  if (when.minFamiliarity !== undefined && ctx.familiarity < when.minFamiliarity) return false;
  return true;
}

/** 取第一个命中的环境分支；未命中返回 null，由调用方回落到选项默认值 */
export function pickEnvOutcome(
  choice: EventChoice,
  ctx: EventEnvContext,
): EventEnvOutcome | null {
  if (!choice.envOutcomes || choice.envOutcomes.length === 0) return null;
  for (const env of choice.envOutcomes) {
    if (envMatches(env, ctx)) return env;
  }
  return null;
}

function encounterOf(counts: Record<string, number>, key: string): number {
  return counts?.[key] ?? 0;
}

function weightedMatches(
  outcome: EventWeightedOutcome,
  ctx: EventEnvContext,
): boolean {
  const when = outcome.when;
  if (!when) return true;
  if (when.territories && !when.territories.includes(ctx.territory)) return false;
  if (when.climateZones && !when.climateZones.includes(ctx.climateZone)) return false;
  if (when.urbanTiers && !when.urbanTiers.includes(ctx.urban)) return false;
  if (when.seasons && !when.seasons.includes(ctx.season)) return false;
  if (when.socialHabits && !when.socialHabits.includes(ctx.socialHabit)) return false;
  if (when.minFamiliarity !== undefined && ctx.familiarity < when.minFamiliarity) return false;
  if (when.species && when.species !== ctx.species) return false;
  if (when.requiredFlag && !ctx.flags[when.requiredFlag]) return false;
  if (when.forbidFlag && ctx.flags[when.forbidFlag]) return false;
  if (when.minEncounter && encounterOf(ctx.encounterCounts, when.minEncounter.key) < when.minEncounter.count) {
    return false;
  }
  if (when.maxEncounter && encounterOf(ctx.encounterCounts, when.maxEncounter.key) > when.maxEncounter.count) {
    return false;
  }
  return true;
}

/**
 * 加权随机分支：过滤 when（省略即满足）且 weight > 0 的候选，
 * 按权重占比用引擎传入的确定性 rng 抽取；无候选返回 null。
 */
export function pickWeightedOutcome(
  choice: EventChoice,
  ctx: EventEnvContext,
  rng: () => number,
): EventWeightedOutcome | null {
  const pool = (choice.weightedOutcomes ?? []).filter(
    (o) => o.weight > 0 && weightedMatches(o, ctx),
  );
  if (pool.length === 0) return null;
  const total = pool.reduce((sum, o) => sum + o.weight, 0);
  let roll = rng() * total;
  for (const outcome of pool) {
    roll -= outcome.weight;
    if (roll <= 0) return outcome;
  }
  return pool[pool.length - 1];
}

export function isEventEligible(event: GameEvent, ctx: EventContext): boolean {
  if (event.oncePerLife && ctx.usedOnce.includes(event.id)) return false;
  const c = event.conditions;
  if (!c) return true;

  if (c.legacyOnly && !ctx.legacyEchoId) return false;
  if (c.species && c.species !== ctx.species) return false;
  if (c.breedIds && !c.breedIds.includes(ctx.breedId)) return false;
  if (c.roles && !c.roles.includes(ctx.role)) return false;
  if (c.months && !c.months.includes(ctx.month)) return false;
  if (c.climateZones && !c.climateZones.includes(ctx.climateZone)) return false;
  if (c.urbanTiers && !c.urbanTiers.includes(ctx.urban)) return false;
  if (c.provinceCodes && !c.provinceCodes.includes(ctx.provinceCode)) return false;
  if (c.minAgeMonths !== undefined && ctx.ageMonths < c.minAgeMonths) return false;
  if (c.maxAgeMonths !== undefined && ctx.ageMonths > c.maxAgeMonths) return false;
  if (c.minTrust !== undefined && ctx.trust < c.minTrust) return false;
  if (c.minEnforcementHeat !== undefined && ctx.enforcementHeat < c.minEnforcementHeat) return false;
  if (c.minShelterLevel !== undefined && ctx.shelterLevel < c.minShelterLevel) return false;
  if (c.maxShelterLevel !== undefined && ctx.shelterLevel > c.maxShelterLevel) return false;
  if (c.requiredFlag && !ctx.flags[c.requiredFlag]) return false;
  if (c.forbidFlag && ctx.flags[c.forbidFlag]) return false;
  if (c.territories && !c.territories.includes(ctx.territory)) return false;
  if (c.socialHabits && !c.socialHabits.includes(ctx.socialHabit)) return false;
  if (c.minFamiliarity !== undefined && ctx.familiarity < c.minFamiliarity) return false;
  if (c.maxFamiliarity !== undefined && ctx.familiarity > c.maxFamiliarity) return false;
  if (c.minEncounter && encounterOf(ctx.encounterCounts, c.minEncounter.key) < c.minEncounter.count) return false;
  if (c.maxEncounter && encounterOf(ctx.encounterCounts, c.maxEncounter.key) > c.maxEncounter.count) return false;
  if (c.requiredPerk && !ctx.activePerks.includes(c.requiredPerk)) return false;
  if (c.forbidPerk && ctx.activePerks.includes(c.forbidPerk)) return false;
  if (c.siblingMatch) {
    const candidates = matchSiblings(ctx.litter ?? [], c.siblingMatch, {
      territory: ctx.territory,
      ageMonths: ctx.ageMonths,
      truckMigrated: Boolean(ctx.flags.truckMigrated),
      companionSiblingId: ctx.companionSiblingId ?? null,
    });
    if (candidates.length === 0) return false;
  }
  return true;
}

export function getEligibleEvents(ctx: EventContext): GameEvent[] {
  return ALL_EVENTS.filter((e) => isEventEligible(e, ctx));
}

function effectiveWeight(event: GameEvent, ctx: EventContext): number {
  let weight = event.weight;
  // 激活中的身份分支事件获得更高权重，让分支剧情成为真正的连续故事线而非大海捞针
  if (
    event.conditions?.roles &&
    ctx.role !== 'stray' &&
    ctx.role !== 'indoor' &&
    event.conditions.roles.includes(ctx.role)
  ) {
    weight *= 2.4;
  }
  if (event.conditions?.requiredFlag === 'truck-migrated' && ctx.flags['truck-migrated']) {
    weight *= 2.4;
  }
  // 领地 / 习性专属事件：命中即抬权，让本土生态成为主角而不是彩蛋
  if (event.conditions?.territories && event.conditions.territories.includes(ctx.territory)) {
    weight *= 2.2;
  }
  if (event.conditions?.socialHabits && event.conditions.socialHabits.includes(ctx.socialHabit)) {
    weight *= 1.8;
  }
  if (event.conditions?.minFamiliarity !== undefined && ctx.familiarity >= event.conditions.minFamiliarity) {
    weight *= 1.5;
  }
  // 递进续集倾斜：阶段解锁 / 持续状态 / 网红后续事件，命中即抬权
  if (
    event.conditions?.minEncounter ||
    event.conditions?.requiredPerk ||
    event.conditions?.requiredFlag === 'internetFamous'
  ) {
    weight *= 2.0;
  }
  // V2.3：主角身处某同窝所在领地且未跨省时，重逢事件获得 ×2.5 倾斜——
  // 让玩家看懂感官线索并主动「探路迁移」过去真的有正向回报
  if (event.conditions?.siblingMatch) {
    const candidates = matchSiblings(ctx.litter ?? [], event.conditions.siblingMatch, {
      territory: ctx.territory,
      ageMonths: ctx.ageMonths,
      truckMigrated: Boolean(ctx.flags.truckMigrated),
      companionSiblingId: ctx.companionSiblingId ?? null,
    });
    if (candidates.some((sib) => sib.territory === ctx.territory)) {
      weight *= 2.5;
    }
  }
  // 反连续刷屏：可重复事件刚出现过则权重压到极低（oncePerLife 不需要）
  if (!event.oncePerLife && ctx.recentEventIds.includes(event.id)) {
    weight *= 0.06;
  }
  // 流浪满 8 月龄后适度提高四大分支入口事件的曝光率
  if (
    event.category === 'branch' &&
    ctx.role === 'stray' &&
    ctx.ageMonths >= 8 &&
    !event.conditions?.roles &&
    !event.conditions?.requiredFlag
  ) {
    weight *= 1.5;
  }
  // 单条事件总倍率封顶，防止递进事件彻底淹没季节与通用事件
  return Math.min(weight, event.weight * 6);
}

export function pickWeightedEvent(ctx: EventContext, rng: () => number): GameEvent | null {
  const pool = getEligibleEvents(ctx);
  if (pool.length === 0) return null;
  const weights = pool.map((e) => effectiveWeight(e, ctx));
  const total = weights.reduce((sum, w) => sum + w, 0);
  let roll = rng() * total;
  for (let i = 0; i < pool.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export {
  INFANT_EVENTS,
  SEASON_EVENTS,
  BREED_EVENTS,
  REGULATION_EVENTS,
  BRANCH_EVENTS,
  GENERIC_EVENTS,
  LEGACY_EVENTS,
  TERRITORY_EVENTS,
  SOCIAL_EVENTS,
  ADOPTION_ARC_EVENTS,
  LANDMARK_EVENTS,
  SIBLING_EVENTS,
};
