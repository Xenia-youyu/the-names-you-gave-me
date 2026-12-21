import type {
  ChallengeMap,
  DeathRecord,
  EndingType,
  EventChoiceEffect,
  GameFlags,
  GameState,
  LifeArchive,
  LifeTexture,
  LogEntry,
  MonthKind,
  MonthRecord,
  ProvinceDefinition,
  SiblingState,
  StatDelta,
} from '../types';
import { getBreed } from '../data/breeds';
import { PROVINCES, URBAN_MAP, getProvince } from '../data/regions';
import { LIFE_TEXTURES, TEXTURE_MAP, URBAN_TEXTURE } from '../data/meta';
import { TERRITORY_MAP, adjacentTerritories, defaultTerritoryForUrban } from '../data/territories';
import { ENCOUNTER_LABELS, TERRITORY_PERKS, encounterLabel } from '../data/perks';
import { SOCIAL_HABIT_META, socialHabitOf } from '../data/social';
import { backfillAlteredMilestones } from '../data/siblings';
import { appendName, makeNameEntry, resolveEchoText } from '../sensory/codec';
import { clamp, makeId, pickOne, pickWeighted, randInt, type Rng } from './rng';
import { getIndoorChapter } from '../data/indoor';
import { getUnlockedPerkIds, getVisitedTerritories } from './codex';
import { scaleStreetStatDelta } from './adaptability';

const STAT_LABELS: Record<string, string> = {
  hunger: '饱腹',
  health: '健康',
  energy: '精力',
  trust: '亲人度',
  mood: '心情',
  enforcementHeat: '执法警戒',
};

export function addLog(state: GameState, text: string, kind: LogEntry['kind'] = 'system'): GameState {
  const entry: LogEntry = {
    id: makeId('log'),
    ageMonths: state.ageMonths,
    year: state.year,
    month: state.month,
    text,
    kind,
  };
  return { ...state, log: [...state.log, entry].slice(-60) };
}

export function statDeltaSummary(delta: StatDelta): string[] {
  const parts: string[] = [];
  (Object.keys(STAT_LABELS) as (keyof StatDelta)[]).forEach((key) => {
    const value = delta[key];
    if (typeof value === 'number' && value !== 0) {
      parts.push(`${STAT_LABELS[key]} ${value > 0 ? '+' : ''}${value}`);
    }
  });
  return parts;
}

export function applyStatDelta(stats: GameState['stats'], delta: StatDelta): GameState['stats'] {
  return {
    hunger: clamp(stats.hunger + (delta.hunger ?? 0)),
    health: clamp(stats.health + (delta.health ?? 0)),
    energy: clamp(stats.energy + (delta.energy ?? 0)),
    trust: clamp(stats.trust + (delta.trust ?? 0)),
    mood: clamp(stats.mood + (delta.mood ?? 0)),
    enforcementHeat: clamp(stats.enforcementHeat + (delta.enforcementHeat ?? 0)),
  };
}

export const ADOPTION_MOD_MIN = -0.18;
export const ADOPTION_MOD_MAX = 0.2;

/** 收养累积修正：36 月龄之后正向增量一律忽略，负向照常生效 */
export function applyAdoptionModifier(state: GameState, delta: number): GameState {
  if (delta === 0) return state;
  if (state.ageMonths >= 36 && delta > 0) return state;
  const value = Math.max(ADOPTION_MOD_MIN, Math.min(ADOPTION_MOD_MAX, state.adoptionModifier + delta));
  return value === state.adoptionModifier ? state : { ...state, adoptionModifier: value };
}

export function applyFamiliarity(state: GameState, delta: number): GameState {
  if (delta === 0) return state;
  // V3.1 边牧「过人眼色」：认路与领地熟悉度增速 +35%
  const adjustedDelta =
    delta > 0 && state.breedId === 'dog-border'
      ? Math.max(delta + 1, Math.round(delta * 1.35))
      : delta;
  const territoryFamiliarity = clamp(state.territoryFamiliarity + adjustedDelta, 0, 100);
  const maxFamiliarity = Math.max(
    state.maxFamiliarity ?? 0,
    state.territoryFamiliarity ?? 0,
    territoryFamiliarity,
  );
  if (
    territoryFamiliarity === state.territoryFamiliarity &&
    maxFamiliarity === state.maxFamiliarity
  ) {
    return state;
  }
  return { ...state, territoryFamiliarity, maxFamiliarity };
}

export function applySocialDelta(state: GameState, delta: number): GameState {
  if (delta === 0) return state;
  return { ...state, socialScore: Math.max(-100, Math.min(100, state.socialScore + delta)) };
}

/**
 * V2.3：搬离当前领地时温柔结束结伴——原结伴同窝记一条路口目送的暗记，关系回到「重逢过」。
 * 被同城 changeTerritory 与 resolveMigration 搬家分支共同调用。
 */
export function partCompanionOnTerritoryChange(state: GameState): GameState {
  if (!state.companionSiblingId) return state;
  const idx = state.litter.findIndex((s) => s.id === state.companionSiblingId);
  const note = '你搬去别的街区那天，它站在路口看了你一会儿，转身回了自己的老窝。';
  if (idx < 0) return { ...state, companionSiblingId: null, companionMonthsLeft: 0 };
  const sib = state.litter[idx];
  const updated: SiblingState = {
    ...sib,
    relation: 'reunited',
    milestones: [
      ...sib.milestones,
      { ageMonths: state.ageMonths, text: note, revealed: true, kind: 'encounter' },
    ],
  };
  const litter = [...state.litter];
  litter[idx] = updated;
  const next: GameState = { ...state, litter, companionSiblingId: null, companionMonthsLeft: 0 };
  return addLog(next, note, 'system');
}

/**
 * V2.3：跨省迁徙温柔结束结伴——关系置为「气息渐远」，此后不再触发原城同窝的线下重逢。
 */
export function partCompanionOnProvinceLeave(state: GameState): GameState {
  if (!state.companionSiblingId) return state;
  const idx = state.litter.findIndex((s) => s.id === state.companionSiblingId);
  const note = '货车开动那天，它站在原地目送你离开——从此隔着好几个省的风。';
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
  return addLog(next, '货车开动那天，它站在原地目送你离开。', 'system');
}

/** 换到另一个微领地：熟悉度与庇护所归零，这是「领地重置」的唯一入口 */
export function changeTerritory(state: GameState, territory: GameState['territory']): GameState {
  if (territory === state.territory) return state;
  const def = TERRITORY_MAP[territory];
  const baseVisited = Array.isArray(state.visitedTerritories) ? state.visitedTerritories : [];
  const withCurrent = baseVisited.includes(state.territory)
    ? baseVisited
    : [...baseVisited, state.territory];
  const visitedTerritories = withCurrent.includes(territory)
    ? withCurrent
    : [...withCurrent, territory];
  const next: GameState = {
    ...state,
    territory,
    territoryFamiliarity: 5,
    visitedTerritories,
    maxFamiliarity: Math.max(state.maxFamiliarity ?? 0, state.territoryFamiliarity ?? 0),
    shelterLevel: 0,
  };
  const parted = partCompanionOnTerritoryChange(next);
  return addLog(parted, `你搬到了${def.name}。${def.sensory}`, 'system');
}

export function pickAdjacentTerritory(state: GameState, rng: Rng): GameState['territory'] {
  const pool = adjacentTerritories(state.territory);
  return pickOne(pool, rng);
}

const COLD_ZONES = ['severe-cold', 'cold-temperate', 'arid'];
const WARM_ZONES = ['humid-subtropical', 'hot-summer-cold-winter', 'mild-plateau'];

/** 跨省货车迁徙：从寒冷带优先迁向温暖带 */
export function migrateProvince(state: GameState, rng: Rng): GameState {
  // V2.3：跨省前温柔结束结伴（清空结伴字段并写暗记），后续 litter / flags 沿用
  const parted = partCompanionOnProvinceLeave(state);
  const current = getProvince(state.provinceCode);
  const fromCold = COLD_ZONES.includes(current.climateZone);
  const candidates = PROVINCES.filter((p) => {
    if (p.code === state.provinceCode) return false;
    if (fromCold) return WARM_ZONES.includes(p.climateZone);
    return p.climateZone !== current.climateZone;
  });
  const pool = candidates.length > 0 ? candidates : PROVINCES.filter((p) => p.code !== state.provinceCode);
  const target: ProvinceDefinition = pickWeighted(
    pool.map((p) => ({ ...p, weight: p.originWeight })),
    rng,
  );
  const city = pickWeighted(
    target.cities.map((c) => ({ ...c, weight: c.weight })),
    rng,
  ).name;
  const movedSouth = fromCold && !COLD_ZONES.includes(target.climateZone);
  const destTerritory = defaultTerritoryForUrban(state.urban, rng());
  const baseVisited = Array.isArray(parted.visitedTerritories) ? parted.visitedTerritories : [];
  const withCurrent = baseVisited.includes(state.territory)
    ? baseVisited
    : [...baseVisited, state.territory];
  const visitedTerritories = withCurrent.includes(destTerritory)
    ? withCurrent
    : [...withCurrent, destTerritory];
  const next: GameState = {
    ...parted,
    provinceCode: target.code,
    city,
    territory: destTerritory,
    territoryFamiliarity: 5,
    visitedTerritories,
    maxFamiliarity: Math.max(parted.maxFamiliarity ?? 0, parted.territoryFamiliarity ?? 0),
    unlockedPerkIds: Array.isArray(parted.unlockedPerkIds) ? parted.unlockedPerkIds : [],
    // 已离开原城市：领地绑定状态与偶遇计数全部清空（保留个体印记如绝育、网红）
    territoryPerks: {},
    encounterCounts: {},
    flags: {
      ...state.flags,
      truckMigrated: true,
      movedSouth: state.flags.movedSouth || movedSouth,
    },
    stats: { ...state.stats, enforcementHeat: 8, energy: clamp(state.stats.energy - 8) },
    shelterLevel: 0,
    lifeRole: 'stray',
    months: [
      ...state.months,
      {
        ageMonths: state.ageMonths,
        year: state.year,
        month: state.month,
        phase: 'stray',
        mood: state.stats.mood,
        health: state.stats.health,
        kind: 'milestone',
        note: `货车把你带到了${target.shortName}·${city}`,
      },
    ],
  };
  return addLog(next, `你在一辆货车的车厢里睡了一觉，醒来时，已经到了${target.shortName}。`, 'system');
}

export interface AppliedEffects {
  state: GameState;
  summaries: string[];
}

/** 统一结算事件/选择的效果（含名字、身份、受伤、迁徙与 V3.1 野外适应性缩放） */
export function applyEffects(state: GameState, effects: EventChoiceEffect, rng: Rng): AppliedEffects {
  const summaries: string[] = [];
  const effectiveStatsDelta =
    state.phase === 'indoor' ? effects : scaleStreetStatDelta(effects, state);
  let next: GameState = {
    ...state,
    stats: applyStatDelta(state.stats, effectiveStatsDelta),
    flags: { ...state.flags },
  };

  const deltaSummary = statDeltaSummary(effectiveStatsDelta);
  if (deltaSummary.length > 0) summaries.push(deltaSummary.join(' · '));

  if (effects.injured) {
    next.flags.injured = true;
    summaries.push('受伤');
  }
  if (effects.sick) {
    next.flags.sick = true;
    summaries.push('生病');
  }
  if (effects.neutered) {
    next.flags.neutered = true;
    summaries.push('已绝育 / TNR');
  }
  if (effects.shelterLevel !== undefined) {
    next.shelterLevel = effects.shelterLevel;
    summaries.push(`庇护所 ${['露宿', '简易', '稳窝'][effects.shelterLevel]}`);
  }
  if (effects.socialDelta) {
    const before = socialHabitOf(next.socialScore);
    next = applySocialDelta(next, effects.socialDelta);
    const after = socialHabitOf(next.socialScore);
    summaries.push(`习性 ${effects.socialDelta > 0 ? '+' : ''}${effects.socialDelta}`);
    if (before !== after) summaries.push(`转为${SOCIAL_HABIT_META[after].name}`);
  }
  if (effects.adoptionDelta) {
    const before = next.adoptionModifier;
    next = applyAdoptionModifier(next, effects.adoptionDelta);
    if (next.adoptionModifier !== before) {
      summaries.push(`收养机缘 ${effects.adoptionDelta > 0 ? '+' : ''}${Math.round(effects.adoptionDelta * 100)}%`);
    } else if (effects.adoptionDelta > 0) {
      summaries.push('年龄已过收养黄金窗口，正向机缘无法再累积');
    }
  }
  if (effects.familiarityDelta) {
    next = applyFamiliarity(next, effects.familiarityDelta);
    summaries.push(`领地熟悉度 ${effects.familiarityDelta > 0 ? '+' : ''}${effects.familiarityDelta}`);
  }
  if (effects.incrementEncounter) {
    const key = effects.incrementEncounter.key;
    const delta = effects.incrementEncounter.delta ?? 1;
    next.encounterCounts = {
      ...next.encounterCounts,
      [key]: (next.encounterCounts[key] ?? 0) + delta,
    };
    if (delta > 0) {
      const label = ENCOUNTER_LABELS[key] ? encounterLabel(key) : '偶遇熟人';
      summaries.push(`熟络 · ${label} +${delta}`);
    }
  }
  // 领地持续状态在 changeTerritory 之前结算，避免「被驱离老领地」把状态误写进新领地
  if (effects.grantTerritoryPerk) {
    const tid = effects.grantTerritoryPerk.territory ?? next.territory;
    const perk = effects.grantTerritoryPerk.perk;
    const owned = next.territoryPerks[tid] ?? [];
    if (!owned.includes(perk)) {
      next.territoryPerks = { ...next.territoryPerks, [tid]: [...owned, perk] };
      summaries.push(TERRITORY_PERKS[perk].grantLabel);
    }
    const prevPerks = Array.isArray(next.unlockedPerkIds) ? next.unlockedPerkIds : [];
    if (!prevPerks.includes(perk)) {
      next.unlockedPerkIds = [...prevPerks, perk];
    }
  }
  if (effects.revokeTerritoryPerk) {
    const tid = effects.revokeTerritoryPerk.territory ?? next.territory;
    const perk = effects.revokeTerritoryPerk.perk;
    const owned = next.territoryPerks[tid] ?? [];
    if (owned.includes(perk)) {
      const rest = owned.filter((p) => p !== perk);
      next.territoryPerks = { ...next.territoryPerks, [tid]: rest };
      summaries.push(`失去「${TERRITORY_PERKS[perk].label}」`);
    }
  }
  if (effects.changeTerritory) {
    const target =
      effects.changeTerritory === 'random-adjacent'
        ? pickAdjacentTerritory(next, rng)
        : effects.changeTerritory;
    next = changeTerritory(next, target);
    summaries.push(`领地迁往${TERRITORY_MAP[target].name}`);
  }
  if (effects.role) {
    next.lifeRole = effects.role;
    if (effects.role === 'campus-cat') summaries.push('成为高校编制猫');
    if (effects.role === 'factory-dog') summaries.push('成为厂区看门狗');
    if (effects.role === 'street-boss') summaries.push('成为片区老大');
    if (effects.role === 'temple-resident') summaries.push('成为古寺长住客');
  }
  if (effects.addFlag) {
    const flags = next.flags as unknown as Record<string, boolean>;
    flags[effects.addFlag] = true;
  }
  if (effects.gainName) {
    const entry = makeNameEntry(effects.gainName.name, effects.gainName.giver, next);
    next.names = appendName(next.names, entry);
    summaries.push(`获得名字「${effects.gainName.name}」`);
  }
  if (effects.triggerEnding) {
    const { endingType, cause, trueName } = effects.triggerEnding;
    if (trueName && !next.truename) {
      next.truename = trueName;
      next.names = appendName(
        next.names,
        makeNameEntry(trueName, endingType === 'reunited-home' ? '旧日主人' : '救助小院', next, true),
      );
    }
    const death = buildSpecialEndingRecord(next, endingType, cause);
    next = {
      ...next,
      death,
      phase: 'slideshow',
    };
    summaries.push(endingType === 'reunited-home' ? '重返旧日怀抱' : '前往安宁小院');
  }
  if (effects.migrate) {
    next = migrateProvince(next, rng);
  }
  // V2.3 同窝写回：改命 / 结伴 / 散场 / 亲历暗记，精准作用于 activeSiblingId 指向的同窝
  if (effects.siblingAction) {
    next = applySiblingAction(next, effects.siblingAction, rng, summaries);
  }
  return { state: next, summaries };
}

/** 结算 siblingAction：更新焦点同窝的关系 / 命运 / 结伴状态与暗记，随后清空 activeSiblingId */
function applySiblingAction(
  state: GameState,
  action: NonNullable<EventChoiceEffect['siblingAction']>,
  rng: Rng,
  summaries: string[],
): GameState {
  let next = state;
  const sibId = next.activeSiblingId;
  if (!sibId) return next;
  const idx = next.litter.findIndex((s) => s.id === sibId);
  if (idx < 0) return { ...next, activeSiblingId: null };
  const sib = next.litter[idx];
  let updated: SiblingState = { ...sib };

  if (action.setRelation) {
    updated.relation = action.setRelation;
  }
  if (action.alterFate) {
    updated.fateType = action.alterFate.fateType;
    updated.fate = action.alterFate.fate;
    updated.survivedMonths = Math.max(
      sib.survivedMonths,
      action.alterFate.minSurvivedMonths ?? sib.survivedMonths,
    );
    updated.alteredByPlayer = true;
    updated.alteredNote = action.alterFate.alteredNote;
    updated.relation = 'altered';
    summaries.push('它的命运，因你的选择改写了');
  }
  if (action.startCompanion && !next.companionSiblingId && updated.relation !== 'companion') {
    next = {
      ...next,
      companionSiblingId: sib.id,
      companionMonthsLeft: Math.max(1, Math.round(action.startCompanion.months)),
    };
    updated.relation = 'companion';
    summaries.push(`与「${sib.mark}」短暂结伴`);
  }
  if (action.endCompanion) {
    next = { ...next, companionSiblingId: null, companionMonthsLeft: 0 };
    updated.relation = action.endCompanion.relation ?? 'parted';
    summaries.push(action.endCompanion.note);
  }
  if (action.appendMilestone) {
    const text = resolveEchoText(action.appendMilestone.text, null, sib.mark);
    updated.milestones = [
      ...updated.milestones,
      {
        ageMonths: next.ageMonths,
        text,
        revealed: true,
        kind: action.appendMilestone.kind ?? 'encounter',
      },
    ];
  }
  // 改命后补齐时间线：移除未揭晓断讯节点，按新 survivedMonths 补齐后续存活暗记
  if (action.alterFate) {
    const litterDraft = [...next.litter];
    litterDraft[idx] = updated;
    updated = { ...updated, milestones: backfillAlteredMilestones(litterDraft, sib.id, rng) };
  }

  const litter = [...next.litter];
  litter[idx] = updated;
  return { ...next, litter, activeSiblingId: null };
}

export function addMonthRecord(
  state: GameState,
  kind: MonthKind,
  note: string,
): GameState {
  const record: MonthRecord = {
    ageMonths: state.ageMonths,
    year: state.year,
    month: state.month,
    phase: state.lifeRole === 'indoor' ? 'indoor' : 'stray',
    mood: Math.round(state.stats.mood),
    health: Math.round(state.stats.health),
    kind,
    note,
  };
  return { ...state, months: [...state.months, record] };
}

export function advanceMonth(state: GameState): GameState {
  const month = state.month === 12 ? 1 : state.month + 1;
  const year = state.month === 12 ? state.year + 1 : state.year;
  return { ...state, month, year, ageMonths: state.ageMonths + 1 };
}

export function ageLabel(ageMonths: number): string {
  if (ageMonths < 12) return `${ageMonths} 月龄`;
  const years = Math.floor(ageMonths / 12);
  const rest = ageMonths % 12;
  return rest === 0 ? `${years} 岁` : `${years} 岁 ${rest} 个月`;
}

/** 生命纹理：16 型之一 */
export function pickTexture(state: GameState): LifeTexture {
  if (state.lifeRole === 'indoor' || state.flags.adoptedOnce) return TEXTURE_MAP['warm-gold'];
  if (state.flags.reAbandoned) return TEXTURE_MAP['old-collar'];
  const province = getProvince(state.provinceCode);
  if (province.climateZone === 'severe-cold') return TEXTURE_MAP['snow-line'];
  if (province.climateZone === 'humid-subtropical') return TEXTURE_MAP['typhoon-ink'];
  if (province.climateZone === 'mild-plateau') return TEXTURE_MAP['plateau-blue'];
  if (province.climateZone === 'arid') return TEXTURE_MAP['riverbank'];
  if (state.stats.mood >= 70) return TEXTURE_MAP['warm-tile'];
  return TEXTURE_MAP[URBAN_TEXTURE[state.urban]] ?? LIFE_TEXTURES[15];
}

const EPITAPHS: Record<EndingType, string[]> = {
  'indoor-natural': [
    '它在有名字的屋子里，把一生过完了。',
    '最后一次晒太阳的时候，它的尾巴还在轻轻动。',
    '它没有走失。它是被看着离开的。',
  ],
  'stray-natural': [
    '没有屋檐，但它活到了自己身体的尽头。',
    '它把这条街记住了，这条街未必记得它。',
    '它没有被谁收养，但它有过自己的地盘和名字。',
  ],
  'stray-accident': [
    '一瞬的白光，然后是整条街的安静。',
    '它没有等到那个愿意慢下来的人。',
    '世界太快了，它太小了。',
  ],
  're-abandoned': [
    '它戴着褪色的项圈，又学会了一次怎么活。',
    '它记得那个名字，也记得那只把它放下的手。',
    '它回到街上，但这次它听得懂每一句话。',
  ],
  'reunited-home': [
    '它没有白等。那个声音终于穿过整座城，把它叫回了家。',
    '风雪走了那么远，好在最后认出了彼此的气味。',
    '原来那条断掉的回家的路，真的还能重新接上。',
  ],
  'sanctuary-natural': [
    '没有门牌号，但整座院子的钟声与饭碗都认得它。',
    '它被一群素不相识的人温柔托住了余生。',
    '在有热饭和同伴的一方院落里，它安安静静地睡着了。',
  ],
};

export function decideEnding(state: GameState, accident: boolean): EndingType {
  if (state.lifeRole === 'indoor') return 'indoor-natural';
  if (state.flags.reAbandoned) return 're-abandoned';
  if (
    !accident &&
    (state.lifeRole === 'temple-resident' ||
      ((state.lifeRole === 'campus-cat' || state.lifeRole === 'factory-dog' || state.flags.hospitalCompanion) &&
        Math.max(state.maxFamiliarity ?? 0, state.territoryFamiliarity ?? 0) >= 85))
  ) {
    return 'sanctuary-natural';
  }
  return accident ? 'stray-accident' : 'stray-natural';
}

export function buildSpecialEndingRecord(
  state: GameState,
  endingType: 'reunited-home' | 'sanctuary-natural',
  cause: string,
): DeathRecord {
  const texture = pickTexture(state);
  const pool = EPITAPHS[endingType];
  const epitaph = pool[Math.abs(state.seed + state.ageMonths) % pool.length];
  return {
    cause,
    endingType,
    ageMonths: state.ageMonths,
    epitaph,
    texture: endingType === 'reunited-home' ? 'warm-gold' : texture.id,
    hex: endingType === 'reunited-home' ? '#E9B872' : '#C9A227',
  };
}

export function buildDeathRecord(
  state: GameState,
  cause: string,
  accident: boolean,
): DeathRecord {
  const endingType = decideEnding(state, accident);
  const texture = pickTexture(state);
  const epitaph = EPITAPHS[endingType][randInt(Math.random, 0, 1)];
  return {
    cause,
    endingType,
    ageMonths: state.ageMonths,
    epitaph,
    texture: texture.id,
    hex:
      endingType === 'indoor-natural' || endingType === 'reunited-home'
        ? '#E9B872'
        : endingType === 'sanctuary-natural'
          ? '#C9A227'
          : endingType === 're-abandoned'
            ? '#8B6A4A'
            : texture.hex,
  };
}

export function killState(state: GameState, cause: string, accident: boolean): GameState {
  const death = buildDeathRecord(state, cause, accident);
  const next: GameState = {
    ...state,
    death,
    phase: 'slideshow',
    stats: { ...state.stats, health: 0 },
    month: state.month,
    year: state.year,
  };
  return addLog(next, `你倒下了。${cause}`, 'system');
}

/** 冲突：同窝与名字账本的终局补齐 */
export function finalizeArchiveSiblings(siblings: SiblingState[]): SiblingState[] {
  return siblings.map((s) => ({
    ...s,
    milestones: s.milestones.map((m) => ({ ...m, revealed: true })),
  }));
}

export function archiveFromState(
  state: GameState,
  challengeIds: string[],
): LifeArchive {
  const breed = getBreed(state.breedId);
  const province = getProvince(state.provinceCode);
  const death = state.death;
  const highlights = state.months
    .filter((m) => m.kind !== 'normal')
    .slice(-5)
    .map((m) => `${m.ageMonths} 月龄 · ${m.note}`);
  const pushHighlight = (text: string) => {
    if (!highlights.includes(text)) highlights.push(text);
  };
  if (state.flags.internetFamous) {
    pushHighlight('你的照片曾被传到互联网上，短暂被很多人记住过');
  }
  if (state.flags.neutered) {
    pushHighlight('曾做过 TNR 绝育，耳尖留下小小的缺口');
  }
  if (state.shelterLevel === 2) {
    pushHighlight('在街角筑起过一处遮风挡雨的稳窝');
  }
  if (state.legacyEcho !== null || state.usedOnceEvents.some((id) => id.startsWith('ev-legacy-'))) {
    pushHighlight('街巷里曾拂过前世爪印的回响');
  }
  if (state.flags.languageLocked || state.lifeRole === 'indoor' || state.stats.trust >= 70) {
    pushHighlight('后来真的听懂了人间话里的善意');
  }
  return {
    id: state.id,
    breedId: state.breedId,
    breedName: breed.name,
    species: state.species,
    provinceName: province.name,
    city: state.city,
    urban: state.urban,
    bornAt: `${state.year - Math.floor(state.ageMonths / 12)} 年`,
    diedAt: `${state.year} 年 ${state.month} 月`,
    survivedMonths: state.ageMonths,
    avgWildLifeMonths: 30,
    endingType: death?.endingType ?? 'stray-natural',
    cause: death?.cause ?? '不明原因',
    names: state.names,
    months: state.months,
    siblings: finalizeArchiveSiblings(state.litter),
    challenges: challengeIds,
    texture: death?.texture ?? 'unnamed',
    hex: death?.hex ?? '#8B949E',
    trueName: state.truename,
    epitaph: death?.epitaph ?? '它来过。',
    highlights: highlights.length > 0 ? highlights : ['它安静地活过一段日子。'],
    visitedTerritories: getVisitedTerritories(state),
    maxFamiliarity: Math.max(state.maxFamiliarity ?? 0, state.territoryFamiliarity ?? 0),
    unlockedPerks: getUnlockedPerkIds(state),
    origin: state.origin,
    wildHardened: Boolean(state.flags.wildHardened),
    summerSurvived: Boolean(state.flags.summerSurvived),
    demolitionSurvived: Boolean(state.flags.demolitionSurvived),
    hospitalCompanion: Boolean(state.flags.hospitalCompanion),
    parkColonyBonded: Boolean(state.flags.parkColonyBonded),
    garageEngineDodged: Boolean(state.flags.garageEngineDodged),
    garageWinterSurvived: Boolean(state.flags.garageWinterSurvived),
    hubMigrated: Boolean(state.flags.hubMigrated),
    templeResident: state.lifeRole === 'temple-resident',
    impoundEscaped: Boolean(state.flags.impoundEscaped),
    samoyedMuddy: Boolean(state.flags.samoyedMuddy),
  };
}

export function urbanName(id: GameState['urban']): string {
  return URBAN_MAP[id]?.name ?? id;
}

export function indoorChapterTitle(chapter: number): string {
  if (chapter >= 6) return '已走完';
  return `第 ${chapter} 章 · ${getIndoorChapter(chapter).title}`;
}

/** 挑战解锁判定（纯函数，便于单测） */
export function computeChallengeIds(
  state: GameState,
  archiveCount: number,
  siblingsSeen: number,
  challengeState: ChallengeMap,
): string[] {
  const ids: string[] = [];
  const push = (id: string, condition: boolean) => {
    if (condition) ids.push(id);
  };
  const breed = getBreed(state.breedId);
  const province = getProvince(state.provinceCode);
  const tierMax = Math.max(...province.cities.map((c) => c.regulationTier));

  push('spring-festival', state.flags.springFestivalSurvived);
  push(
    'bare-winter',
    breed.id === 'cat-sphynx' &&
      ['severe-cold', 'cold-temperate'].includes(province.climateZone) &&
      state.flags.survivedSevereWinter,
  );
  push(
    'iron-ban-home',
    (breed.shoulderHeightCm >= 50 || breed.isRestrictedBreed) &&
      tierMax >= 3 &&
      (state.ageMonths >= 24 || state.flags.adoptedOnce),
  );
  push('five-names', new Set(state.names.map((n) => n.name)).size >= 5);
  push('campus-cat', state.lifeRole === 'campus-cat');
  push('factory-dog', state.lifeRole === 'factory-dog');
  push('street-boss', state.lifeRole === 'street-boss');
  push('southbound', state.flags.truckMigrated && state.flags.movedSouth);
  push('through-iron-door', state.flags.adoptedOnce);
  push('white-beard', state.flags.finishedIndoor);
  push(
    'old-collar',
    state.flags.reAbandoned &&
      state.reAbandonedAtMonth !== null &&
      state.ageMonths - state.reAbandonedAtMonth >= 6,
  );
  push('litter-glimmer', archiveCount + 1 >= 5 && siblingsSeen + state.litter.length >= 20);

  // 已解锁的徽章保持解锁
  const merged = new Set(ids);
  Object.entries(challengeState).forEach(([id, value]) => {
    if (value.unlocked) merged.add(id);
  });
  return Array.from(merged);
}

/** 按月着色生命网格需要的色阶 */
export function moodColor(mood: number): string {
  if (mood >= 80) return '#E9B872';
  if (mood >= 60) return '#C9A227';
  if (mood >= 40) return '#8B7A6B';
  if (mood >= 20) return '#5A6572';
  return '#3A3F47';
}

export function flagsOf(state: GameState): GameFlags {
  return state.flags;
}
