import type { ActionId, GameState, MonthKind, Species, TerritoryId } from '../types';
import { getBreed } from '../data/breeds';
import { URBAN_MAP, getProvince } from '../data/regions';
import { NAME_POOLS } from '../data/meta';
import { TERRITORY_MAP, familiarityForageFactor, migrationCandidates } from '../data/territories';
import { socialMetaOf } from '../data/social';
import { appendName, makeNameEntry } from '../sensory/codec';
import { applyFamiliarity, applyStatDelta, partCompanionOnTerritoryChange } from './state';
import { scaleStreetStatDelta } from './adaptability';
import { chance, chance as roll, clamp, pickOne, type Rng } from './rng';
import { cityTierOf } from './birth';

export interface ActionOutcome {
  state: GameState;
  log: string;
  note: string;
  kind: MonthKind;
}

function nameFor(species: Species, rng: Rng): string {
  const pool = species === 'cat' ? [...NAME_POOLS.south, ...NAME_POOLS.generic] : [...NAME_POOLS.north, ...NAME_POOLS.generic];
  return pickOne(pool, rng);
}

function maybeName(state: GameState, rng: Rng, probability: number, giver: string): GameState {
  if (!roll(rng, probability)) return state;
  if (state.names.length >= 8) return state;
  const nickname = nameFor(state.species, rng);
  const entry = makeNameEntry(nickname, giver, state);
  return { ...state, names: appendName(state.names, entry) };
}

function withStats(state: GameState, delta: Parameters<typeof applyStatDelta>[1]): GameState {
  return { ...state, stats: applyStatDelta(state.stats, delta) };
}

/** 保暖季：12 / 1 / 2 月 */
function isColdSeason(month: number): boolean {
  return month === 12 || month === 1 || month === 2;
}

/** 盛夏三伏：6 / 7 / 8 月 */
function isHotSeason(month: number): boolean {
  return month === 6 || month === 7 || month === 8;
}

/** 固定 6 选 1 的策略结算（纯函数，按昼夜语义分化） */
export function resolveAction(state: GameState, actionId: ActionId, rng: Rng): ActionOutcome {
  const breed = getBreed(state.breedId);
  const urban = URBAN_MAP[state.urban];
  const province = getProvince(state.provinceCode);
  const tier = cityTierOf(state);
  const territory = TERRITORY_MAP[state.territory];
  const social = socialMetaOf(state.socialScore);
  const night = state.timeOfDay === 'night';
  const forageFactor = familiarityForageFactor(state.territoryFamiliarity);
  const isNightShadow = breed.passiveTrait.effectKey === 'night-shadow';
  const isCartilageAche = breed.passiveTrait.effectKey === 'cartilage-ache' && state.ageMonths >= 12;
  const isShortBreathHot =
    (breed.passiveTrait.effectKey === 'short-breath' || breed.passiveTrait.effectKey === 'flat-face-cat') &&
    isHotSeason(state.month);
  const isKeenMind = breed.passiveTrait.effectKey === 'keen-mind';
  const isTuxedo = breed.passiveTrait.effectKey === 'tuxedo-chaos';
  const isChattySiamese = breed.passiveTrait.effectKey === 'chatty-siamese';
  let next = state;
  let log = '';
  let note = '';
  let kind: MonthKind = 'normal';

  switch (actionId) {
    case 'scavenge': {
      const base = night ? 13 : 15;
      const gain = Math.round(
        base * territory.foodMultiplier * forageFactor * social.forageMul * (1 + breed.baseStats.foragingBonus),
      );
      const energyCost = (night ? (isColdSeason(state.month) ? 10 : 8) : 6) + (isShortBreathHot ? 2 : 0);
      next = withStats(next, {
        hunger: gain,
        energy: -energyCost,
        mood: 1,
        enforcementHeat: night ? (isNightShadow ? -4 : -2) : 0,
      });
      note = night ? '在夜里的巷子和后厨之间翻找' : '在垃圾站与后巷翻找了一阵';
      log = `你翻遍了几处角落，吃到一些能吃的（饱腹 +${gain}）。`;
      if (chance(rng, night ? 0.035 : 0.05)) {
        next = withStats(next, scaleStreetStatDelta({ health: -7, mood: -3 }, next));
        next = { ...next, flags: { ...next.flags, sick: true } };
        log += ' 有一块东西味道不对，你的胃开始翻。';
        kind = 'crisis';
      } else {
        kind = 'boon';
      }
      break;
    }
    case 'beg': {
      const rawHeat = Math.round(
        (night ? 3 : 6) *
          urban.enforcementMultiplier *
          territory.enforcementMultiplier *
          social.enforcementMul *
          (0.8 + tier * 0.08),
      );
      const heat =
        night && isNightShadow
          ? Math.max(0, Math.round(rawHeat * 0.6))
          : night && isChattySiamese
            ? rawHeat + 3
            : rawHeat;
      next = withStats(next, {
        hunger: night ? 10 : 13,
        trust: (night ? 6 : 5) + (isKeenMind ? 2 : 0) + (isChattySiamese ? 1 : 0),
        enforcementHeat: heat,
        mood: 2,
      });
      next = maybeName(
        next,
        rng,
        (night ? 0.14 : 0.18) + (isChattySiamese ? 0.08 : 0),
        night ? '晚归的投喂人' : '路过的陌生人',
      );
      if (night && chance(rng, 0.12)) {
        next = {
          ...next,
          adoptionModifier: clampModifier(next.adoptionModifier + 0.012),
        };
        log = '夜宵摊收摊时，那个总把剩饭倒在同一块砖上的人又来了。他蹲下来看了你很久。';
      } else {
        log = night
          ? '你蹲在卷帘门外的暗处，等来了半份没吃完的夜宵。'
          : '你蹲在人脚边，把身体压低，终于有人蹲下来给了你半份饭。';
      }
      note = night ? '在夜里蹲到了一顿剩饭' : '在人群边讨到了一点吃的';
      kind = 'boon';
      if (chance(rng, night ? 0.03 : 0.06)) {
        next = withStats(next, scaleStreetStatDelta({ health: -6, trust: -4, mood: -4 }, next));
        log += ' 也有人嫌你碍事，抬脚把你拨开。';
        kind = 'crisis';
      }
      break;
    }
    case 'build-shelter': {
      const jointCost = isCartilageAche ? 2 : 0;
      if (next.shelterLevel < 2) {
        next = { ...next, shelterLevel: (next.shelterLevel + 1) as 0 | 1 | 2 };
        next = withStats(
          next,
          night
            ? { energy: -(7 + jointCost), hunger: -3, mood: 4, health: 2 }
            : { energy: -(9 + jointCost), hunger: -3, mood: 3 },
        );
        note = night ? '趁夜把窝压实了一遍' : '重新找了一处避风的窝';
        log =
          next.shelterLevel === 1
            ? '你用旧纸板和塑料布围出一个勉强能挡风的角落。'
            : '你找到一处干燥的管道夹层，把气味标记在入口，这里成了稳窝。';
        kind = 'boon';
      } else if (night) {
        next = withStats(next, { energy: 8, health: 3, mood: 5, hunger: -2 });
        note = '在已经很好的窝里睡了一个整觉';
        log = '你把旧毛巾往中间扒了扒，身体陷进去，一觉睡到天快亮。';
        kind = 'boon';
      } else {
        next = withStats(next, { energy: 4, mood: 4 });
        note = '把一个已经很好的窝又检查了一遍';
        log = '窝已经足够好了。你绕着它走了一圈，确认没有别的气味。';
        kind = 'boon';
      }
      break;
    }
    case 'patrol': {
      const extraStrain = (isCartilageAche ? 2 : 0) + (isShortBreathHot ? 2 : 0);
      if (night) {
        next = withStats(next, {
          energy: -(8 + extraStrain),
          mood: 3,
          enforcementHeat: isNightShadow ? 0 : 2,
        });
        next = applyFamiliarity(next, 16);
        note = '沿墙根巡视，重新标记了自己的地盘';
        log = '你沿着墙根走了一圈，在每个拐角留下气味。这条街暂时还是你的。';
        const combat = breed.baseStats.combatPower + (province.originWeight > 4 ? 2 : 0);
        if (chance(rng, clamp(0.03 + combat / 1400, 0, 0.12)) && next.ageMonths >= 18 && next.lifeRole === 'stray') {
          next = { ...next, lifeRole: 'street-boss' };
          log += ' 街口那只同类让开半步——从今天起，你说了算。';
          kind = 'milestone';
        } else if (chance(rng, 0.16)) {
          next = withStats(next, scaleStreetStatDelta({ health: -5, mood: 5 }, next));
          log += ' 你在垃圾站后面和一只同类打了一架，赢了，也挂了彩。';
        }
      } else {
        next = withStats(next, { energy: -(8 + extraStrain), mood: 2 });
        note = '花了一个白天探路';
        log = '你沿着几条街走了一遍，把每个路口的味道都记下来。';
      }
      break;
    }
    case 'rest': {
      const restMoodBonus = breed.passiveTrait.effectKey === 'short-breath' ? 2 : 0;
      const tuxedoEnergyBonus = isTuxedo ? 4 : 0;
      if (night) {
        next = withStats(next, {
          energy: 24 + tuxedoEnergyBonus,
          health: 5,
          enforcementHeat: -14,
          hunger: -4,
          mood: 3 + restMoodBonus,
        });
        note = '在最深的缝里睡了一整夜';
        log = '你缩进最深的缝里，心跳慢慢平下来，街上的人彻底忘了你。';
      } else {
        next = withStats(next, {
          energy: 18 + tuxedoEnergyBonus,
          health: 3,
          enforcementHeat: -10,
          hunger: -4,
          mood: 2 + restMoodBonus,
        });
        note = '在阴凉处打了一整个白天的盹';
        log = '你挑了一处背光的台阶，把身体摊开，躲过了最热的那几个钟头。';
      }
      if (next.stats.hunger >= 40 && next.shelterLevel >= 1) {
        const healChance = (next.shelterLevel === 2 ? 0.55 : 0.35) * (night ? 1 : 0.7);
        if (next.flags.injured && chance(rng, healChance)) {
          next = { ...next, flags: { ...next.flags, injured: false } };
          log += ' 安静休养之后，身上的外伤结了痂。';
          kind = 'boon';
        } else if (next.flags.sick && chance(rng, healChance * 0.9)) {
          next = { ...next, flags: { ...next.flags, sick: false } };
          log += ' 在避风处睡足了觉，发烫的身体慢慢退了烧。';
          kind = 'boon';
        }
      }
      break;
    }
    case 'follow-human': {
      if (next.stats.trust < 35) {
        return {
          state,
          log: '你还不敢跟得太近。',
          note: '想靠近，又退开了',
          kind: 'normal',
        };
      }
      if (night) {
        next = withStats(next, {
          trust: 9 + (isKeenMind ? 2 : 0),
          hunger: 5,
          mood: 6,
          energy: -3,
          enforcementHeat: isNightShadow ? 0 : 1,
        });
        next = {
          ...next,
          adoptionModifier: clampModifier(next.adoptionModifier + 0.02),
        };
        next = maybeName(next, rng, 0.2, '深夜回家的人');
        note = '尾随一个晚归的人走了很长一段路';
        log = '路灯把他的影子拉得很长。你跟在影子里走，他一直没回头，也没赶你。';
      } else {
        next = withStats(next, {
          trust: 8 + (isKeenMind ? 2 : 0),
          hunger: 6,
          mood: 5,
          energy: -4,
          enforcementHeat: 3,
        });
        next = {
          ...next,
          adoptionModifier: clampModifier(next.adoptionModifier + 0.01),
        };
        next = maybeName(next, rng, 0.3, '愿意让你跟着的人');
        note = '白天跟着一个固定的人类走了一段路';
        log = '你和他保持三步的距离，一直走到他楼下。他回头看你，没有赶你走。';
      }
      kind = 'boon';
      break;
    }
    default:
      break;
  }

  return { state: next, log, note, kind };
}

function clampModifier(value: number): number {
  return Math.max(-0.18, Math.min(0.2, value));
}

export function actionEnabled(state: GameState, actionId: ActionId): boolean {
  if (actionId === 'follow-human') return state.stats.trust >= 35;
  return true;
}

export interface MigrationResult {
  state: GameState;
  log: string;
  note: string;
  moved: boolean;
}

/**
 * 白天「探路迁移」收尾：搬去某个相邻领地，或留在原地小幅提升熟悉度。
 * 搬家会重置熟悉度与庇护所，这是 V2 的核心博弈之一。
 */
export function resolveMigration(
  state: GameState,
  target: TerritoryId | 'stay',
): MigrationResult {
  if (target === 'stay') {
    const famState = applyFamiliarity(state, 8);
    const next: GameState = {
      ...famState,
      stats: applyStatDelta(famState.stats, { energy: -3, mood: 2 }),
      migrationOptions: null,
    };
    return {
      state: next,
      log: '你在路口站了很久，最后转身回到熟悉的墙根。这里的每一块砖你都认得。',
      note: '探路之后决定留下',
      moved: false,
    };
  }
  const territory = TERRITORY_MAP[target];
  // V2.3：同城搬离当前领地时，温柔结束与同窝的短暂结伴
  const parted = partCompanionOnTerritoryChange(state);
  const prevVisited = parted.visitedTerritories;
  let visitedTerritories: TerritoryId[];
  if (!Array.isArray(prevVisited)) {
    visitedTerritories = state.territory === target ? [target] : [state.territory, target];
  } else if (prevVisited.includes(target) && prevVisited.includes(state.territory)) {
    visitedTerritories = prevVisited;
  } else {
    const withCurrent = prevVisited.includes(state.territory)
      ? prevVisited
      : [...prevVisited, state.territory];
    visitedTerritories = withCurrent.includes(target) ? withCurrent : [...withCurrent, target];
  }
  const next: GameState = {
    ...parted,
    territory: target,
    territoryFamiliarity: 5,
    visitedTerritories,
    maxFamiliarity: Math.max(parted.maxFamiliarity ?? 0, parted.territoryFamiliarity ?? 0),
    shelterLevel: 0,
    stats: applyStatDelta(
      parted.stats,
      scaleStreetStatDelta(
        {
          energy: -(6 + (state.breedId === 'cat-fold' && state.ageMonths >= 12 ? 3 : 0)),
          mood: -2,
          enforcementHeat: 4,
        },
        parted,
      ),
    ),
    migrationOptions: null,
  };
  return {
    state: next,
    log: `你翻过两道围栏，搬到了${territory.name}。${territory.sensory}这里没有一寸地面是你的。`,
    note: `搬到了${territory.name}`,
    moved: true,
  };
}

/** 供 UI 展开迁移面板 */
export function planMigration(state: GameState, rng: Rng): TerritoryId[] {
  return migrationCandidates(state.territory, rng);
}
