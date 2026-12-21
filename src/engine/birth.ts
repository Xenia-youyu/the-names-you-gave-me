import type {
  BreedDefinition,
  GameState,
  LegacyEcho,
  OriginBackground,
  SiblingState,
  Species,
  UrbanTier,
} from '../types';
import { BREEDS } from '../data/breeds';
import { PROVINCES, getProvince } from '../data/regions';import { ORIGIN_MAP } from '../data/meta';
import { FAMILIARITY_ON_BIRTH, defaultTerritoryForUrban } from '../data/territories';
import { initialSocialScore } from '../data/social';
import { buildLitter } from '../data/siblings';
import { pickDefaultOriginForBreed } from './adaptability';
import { clamp, makeId, mulberry32, pickWeighted, randInt, type Rng } from './rng';

export interface BirthOptions {
  species?: Species;
  breedId?: string;
  provinceCode?: string;
  city?: string;
  urban?: UrbanTier;
  origin?: OriginBackground;
}

const URBAN_WEIGHTS: { id: UrbanTier; weight: number }[] = [
  { id: 'metro-core', weight: 34 },
  { id: 'suburban-old', weight: 28 },
  { id: 'county-town', weight: 22 },
  { id: 'rural-village', weight: 16 },
];

function pickBreed(rng: Rng, species?: Species, breedId?: string): BreedDefinition {
  if (breedId) {
    const found = BREEDS.find((b) => b.id === breedId);
    if (found) return found;
  }
  const pool = species ? BREEDS.filter((b) => b.species === species) : BREEDS;
  return pickWeighted(pool.map((b) => ({ ...b, weight: b.originWeight })), rng);
}

function pickProvince(
  rng: Rng,
  provinceCode?: string,
  cityName?: string,
): { provinceCode: string; city: string } {
  const province = provinceCode
    ? PROVINCES.find((p) => p.code === provinceCode) ?? pickWeighted(PROVINCES.map((p) => ({ ...p, weight: p.originWeight })), rng)
    : pickWeighted(PROVINCES.map((p) => ({ ...p, weight: p.originWeight })), rng);
  const city =
    cityName && province.cities.some((c) => c.name === cityName)
      ? cityName
      : pickWeighted(province.cities.map((c) => ({ ...c, weight: c.weight })), rng).name;
  return { provinceCode: province.code, city };
}

export function createBirthState(
  seed: number,
  options: BirthOptions = {},
  legacyEcho: LegacyEcho | null = null,
): GameState {
  const rng = mulberry32(seed);
  const breed = pickBreed(rng, options.species, options.breedId);
  const { provinceCode, city } = pickProvince(rng, options.provinceCode, options.city);
  const province = getProvince(provinceCode);
  const urban = options.urban ?? pickWeighted(URBAN_WEIGHTS, rng).id;
  const origin = options.origin ?? pickDefaultOriginForBreed(breed, rng);
  const originMod = ORIGIN_MAP[origin].statMod;
  const month = randInt(rng, 3, 5);
  const id = makeId('life');
  // 主角初始领地先行确定，同窝至少 1 只落在其相邻领地（方便循气味探路重逢）
  const territory = defaultTerritoryForUrban(urban, rng());
  const litter = buildLitter(rng, breed.species, breed.id, territory, randInt(rng, 100, 999));

  return {
    id,
    seed,
    phase: 'birth-card',
    species: breed.species,
    breedId: breed.id,
    provinceCode,
    city,
    urban,
    origin,
    sex: rng() < 0.5 ? 'male' : 'female',
    ageMonths: 2,
    year: 2026,
    month,
    stats: {
      hunger: clamp(62 + originMod.hunger),
      health: clamp(84 + originMod.health),
      energy: clamp(72 + originMod.energy),
      trust: clamp(breed.baseStats.initialTrust + originMod.trust),
      mood: clamp(62 + originMod.mood),
      enforcementHeat: 0,
    },
    flags: {
      neutered: false,
      injured: false,
      sick: false,
      hasFadedCollar: false,
      adoptedOnce: false,
      reAbandoned: false,
      escapedAdoption: false,
      springFestivalSurvived: false,
      survivedSevereWinter: false,
      truckMigrated: false,
      movedSouth: false,
      languageLocked: false,
      finishedIndoor: false,
      internetFamous: false,
      wildHardened: false,
      summerSurvived: false,
      borderPolyglot: false,
    },
    shelterLevel: 0,
    lifeRole: 'stray',
    names: [],
    months: [],
    litter,
    pendingEventId: null,
    lastOutcome: null,
    milestoneText: null,
    adoption: null,
    indoor: null,
    finalDayChosen: [],
    death: null,
    truename: null,
    log: [
      {
        id: makeId('log'),
        ageMonths: 2,
        year: 2026,
        month,
        text: `你睁开眼，第一次看清这条巷子。${province.shortName}的空气里有一种陌生的味道。`,
        kind: 'system',
      },
    ],
    usedOnceEvents: [],
    legacyBoonsLeft: legacyEcho ? 1 : 0,
    legacyEcho: legacyEcho
      ? {
          name: legacyEcho.displayName,
          boonType: legacyEcho.boonType,
          city: legacyEcho.city,
          provinceCode: legacyEcho.provinceCode,
        }
      : null,
    reAbandonedAtMonth: null,
    lastActionId: null,
    timeOfDay: 'day',
    dayActionNote: null,
    territory,
    territoryFamiliarity: FAMILIARITY_ON_BIRTH,
    visitedTerritories: [territory],
    maxFamiliarity: FAMILIARITY_ON_BIRTH,
    unlockedPerkIds: [],
    socialScore: initialSocialScore(breed.id),
    adoptionModifier: 0,
    adoptionCeilingAt36: null,
    migrationOptions: null,
    encounterCounts: {},
    territoryPerks: {},
    recentEventIds: [],
    pendingMicroEventId: null,
    dayActionEffects: [],
    companionSiblingId: null,
    companionMonthsLeft: 0,
    activeSiblingId: null,
  };
}

/** 同窝命运节点按当前月龄逐步揭晓；6 月龄感官线索把 unseen 升为 scented，断讯揭晓置为 parted */
export function revealSiblings(state: GameState): GameState {
  let changed = false;
  const litter = state.litter.map((sib) => {
    let relation = sib.relation;
    const milestones = sib.milestones.map((m) => {
      if (!m.revealed && m.ageMonths <= state.ageMonths) {
        changed = true;
        if (m.kind === 'faded') {
          relation = 'parted';
        } else if (m.kind === 'scent' && relation === 'unseen') {
          relation = 'scented';
        }
        return { ...m, revealed: true };
      }
      return m;
    });
    if (milestones === sib.milestones && relation === sib.relation) return sib;
    return { ...sib, milestones, relation };
  });
  return changed ? { ...state, litter } : state;
}

/** 终局揭晓：补齐所有同窝命运 */
export function finalizeSiblings(state: GameState): SiblingState[] {
  return state.litter.map((sib) => ({
    ...sib,
    milestones: sib.milestones.map((m) => ({ ...m, revealed: true })),
  }));
}

export function provinceNameOf(code: string): string {
  return getProvince(code).name;
}

export function cityTierOf(state: Pick<GameState, 'provinceCode' | 'city'>): number {
  const province = getProvince(state.provinceCode);
  const city = province.cities.find((c) => c.name === state.city);
  return city?.regulationTier ?? 2;
}
