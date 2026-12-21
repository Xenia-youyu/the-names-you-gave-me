import type {
  BreedDefinition,
  GameState,
  OriginBackground,
  StatDelta,
  TerritoryId,
} from '../types';
import { getBreed } from '../data/breeds';
import { pickWeighted, type Rng } from './rng';

/** 单次街头事件/行动负向损耗的防秒杀硬上限 */
export const MAX_SINGLE_EVENT_HEALTH_LOSS = -24;
export const MAX_SINGLE_EVENT_HUNGER_LOSS = -22;
export const MAX_SINGLE_EVENT_ENERGY_LOSS = -22;

/** 野外适应性缓慢野化的目标基线 */
const HARDENED_TARGET = 0.88;

const ORIGIN_ADAPTABILITY_MOD: Record<OriginBackground, number> = {
  'born-outdoors': 0.08,
  lost: -0.08,
  abandoned: -0.12,
  'breeder-reject': -0.15,
};

const TERRITORY_VOLATILITY_MUL: Record<TerritoryId, number> = {
  'old-compound': 1.0,
  'wet-market': 1.0,
  'commercial-street': 1.0,
  campus: 0.92,
  'industrial-yard': 1.08,
  'riverbank-bridge': 1.08,
  'town-alley': 1.0,
  'rural-field': 1.0,
  'city-park': 0.92,
  'urban-village': 1.08,
  'hospital-yard': 0.92,
  'temple-hill': 0.92,
  'transit-hub': 1.08,
  'underground-garage': 1.0,
};

function clampRange(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** 出身背景对初期野外适应性的修正值 */
export function originAdaptabilityMod(origin: OriginBackground): number {
  return ORIGIN_ADAPTABILITY_MOD[origin] ?? 0;
}

/** 宿命降生：按品种真实出身权重抽取出身背景 */
export function pickDefaultOriginForBreed(breed: BreedDefinition, rng: Rng): OriginBackground {
  const entries = Object.entries(breed.defaultOriginWeights ?? {}).filter(
    (entry): entry is [OriginBackground, number] => typeof entry[1] === 'number' && entry[1] > 0,
  );
  if (entries.length === 0) return 'born-outdoors';
  return pickWeighted(
    entries.map(([id, weight]) => ({ id, weight })),
    rng,
  ).id;
}

/** 自由设定切品种时的默认建议出身（取权重最高项） */
export function primaryOriginForBreed(breed: BreedDefinition): OriginBackground {
  const entries = Object.entries(breed.defaultOriginWeights ?? {}).filter(
    (entry): entry is [OriginBackground, number] => typeof entry[1] === 'number' && entry[1] > 0,
  );
  if (entries.length === 0) return 'born-outdoors';
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][0];
}

/** 品种 × 出身决定的初期野外适应性（0.30–1.20） */
export function initialWildAdaptability(breed: BreedDefinition, origin: OriginBackground): number {
  return clampRange(breed.wildAdaptability + originAdaptabilityMod(origin), 0.3, 1.2);
}

/** 是否属于「低适应性精品/娇弱开局」（用于荒野脱娇者轨迹与成就） */
export function isFragileOriginStart(breed: BreedDefinition, origin: OriginBackground): boolean {
  return initialWildAdaptability(breed, origin) <= 0.55;
}

/**
 * 当前有效野外适应性（0.30–1.20）：
 * 初期娇弱个体随街头存活月龄与领地熟悉度逐步向街头成熟线靠拢，
 * 但仍受 breed.maxHardenedAdaptability 先天生理上限约束。
 */
export function effectiveWildAdaptability(
  state: Pick<GameState, 'breedId' | 'origin' | 'ageMonths' | 'territoryFamiliarity'>,
): number {
  const breed = getBreed(state.breedId);
  const base = initialWildAdaptability(breed, state.origin);
  const target = Math.min(HARDENED_TARGET, breed.maxHardenedAdaptability ?? 0.9);
  if (base >= target) return base;

  const strayMonths = Math.max(0, state.ageMonths - 2);
  const monthProgress = Math.min(1, strayMonths / 15);
  const famProgress = Math.min(1, Math.max(0, state.territoryFamiliarity ?? 0) / 100) * 0.12;
  const blend = Math.min(1, monthProgress * 0.88 + famProgress);
  return clampRange(base + (target - base) * blend, 0.3, 1.2);
}

/** 领地环境波动系数：高压/恶劣街区放大负面损耗，温和街区略作缓冲 */
export function territoryVolatilityMul(territory: TerritoryId): number {
  return TERRITORY_VOLATILITY_MUL[territory] ?? 1.0;
}

/**
 * 街头生存类负面损耗综合倍率（0.82–1.50）：
 * - 适应性 0.40 的初期精品宠约 1.42×（在恶劣领地最高封顶 1.50×）
 * - 适应性 1.15 的田园老手约 0.90×（在温和领地最低 0.82×）
 */
export function streetHazardLossMultiplier(
  state: Pick<GameState, 'breedId' | 'origin' | 'ageMonths' | 'territoryFamiliarity' | 'territory'>,
): number {
  const effective = effectiveWildAdaptability(state);
  const adaptLossMul = clampRange(1 + (1 - effective) * 0.7, 0.88, 1.45);
  return clampRange(adaptLossMul * territoryVolatilityMul(state.territory), 0.82, 1.5);
}

/** 高收养吸引力品种的人际亲和增益系数（1.00–1.25） */
export function humanTrustGainMultiplier(breed: BreedDefinition): number {
  if (breed.baseStats.adoptionAppeal <= 1) return 1;
  return clampRange(1 + (breed.baseStats.adoptionAppeal - 1) * 0.25, 1, 1.25);
}

function scaleNegative(value: number, mul: number, cap: number): number {
  if (value >= 0) return value;
  const scaled = Math.min(-1, Math.round(value * mul));
  return Math.max(cap, scaled);
}

/**
 * 缩放街头事件/行动的数值变化：
 * - 仅放大/缓冲生存类负面损耗（hunger / health / energy < 0），并施加防秒杀硬上限；
 * - 精品高吸引力品种在正向 trust 上获得克制的人际补偿（最高 1.25×）；
 * - 正向恢复（补血/饱腹/精力）与心情/警戒原样保留。
 */
export function scaleStreetStatDelta(
  delta: StatDelta,
  state: Pick<GameState, 'breedId' | 'origin' | 'ageMonths' | 'territoryFamiliarity' | 'territory'>,
): StatDelta {
  const lossMul = streetHazardLossMultiplier(state);
  const breed = getBreed(state.breedId);
  const trustMul = humanTrustGainMultiplier(breed);

  const next: StatDelta = { ...delta };
  if (typeof next.hunger === 'number' && next.hunger < 0) {
    next.hunger = scaleNegative(next.hunger, lossMul, MAX_SINGLE_EVENT_HUNGER_LOSS);
  }
  if (typeof next.health === 'number' && next.health < 0) {
    next.health = scaleNegative(next.health, lossMul, MAX_SINGLE_EVENT_HEALTH_LOSS);
  }
  if (typeof next.energy === 'number' && next.energy < 0) {
    next.energy = scaleNegative(next.energy, lossMul, MAX_SINGLE_EVENT_ENERGY_LOSS);
  }
  if (typeof next.trust === 'number' && next.trust > 0 && trustMul > 1) {
    next.trust = Math.max(1, Math.round(next.trust * trustMul));
  }
  return next;
}

export interface AdaptabilityStageInfo {
  label: string;
  shortLabel: string;
  tone: 'amber' | 'gold' | 'muted';
  initial: number;
  effective: number;
}

/** 面向玩家的自然中文适应态描述（不暴露冰冷百分比公式） */
export function adaptabilityStageOf(
  state: Pick<GameState, 'breedId' | 'origin' | 'ageMonths' | 'territoryFamiliarity' | 'flags'>,
): AdaptabilityStageInfo {
  const breed = getBreed(state.breedId);
  const initial = initialWildAdaptability(breed, state.origin);
  const effective = effectiveWildAdaptability(state);
  if (state.flags?.wildHardened) {
    return { label: '脱娇野化 · 已惯风雪', shortLabel: '脱娇野化', tone: 'gold', initial, effective };
  }
  if (effective < 0.56) {
    return { label: '初离温室 · 野外脆弱', shortLabel: '野外脆弱', tone: 'amber', initial, effective };
  }
  if (effective < 0.78) {
    return { label: '渐识街巷 · 仍在适应', shortLabel: '渐识街巷', tone: 'muted', initial, effective };
  }
  return { label: '适应街头 · 皮实耐造', shortLabel: '适应街头', tone: 'muted', initial, effective };
}
