import { describe, expect, it } from 'vitest';
import type { CodexProgressMap, EndingType, GameState, LifeArchive, TerritoryId } from '../src/types';
import { BREEDS, getBreed } from '../src/data/breeds';
import { TERRITORIES, TERRITORY_IDS, TERRITORY_MAP } from '../src/data/territories';
import { PERK_IDS, TERRITORY_PERKS } from '../src/data/perks';
import { EVENT_MAP } from '../src/data/events';
import { ACHIEVEMENTS } from '../src/data/achievements';
import { CODEX_ENTRIES } from '../src/data/codex';
import { ENDING_LABELS } from '../src/data/meta';
import {
  computeCareerStats,
  createBirthState,
  decideEnding,
  evaluateAchievements,
  evaluateRunCodex,
  finalizeLife,
  killState,
  mulberry32,
  resolveEventChoice,
} from '../src/engine';
import { migrateLegacyData } from '../src/storage/migration';

const NEW_TERRITORIES: TerritoryId[] = [
  'city-park',
  'urban-village',
  'hospital-yard',
  'temple-hill',
  'transit-hub',
  'underground-garage',
];

const V3_3_BREED_IDS = [
  'cat-tuxedo',
  'cat-garfield',
  'cat-siamese',
  'dog-black-tugou',
  'dog-shiba',
  'dog-samoyed',
];

describe('V3.2 · 14 类微领地连通图、14 项生态印记与差异化事件', () => {
  it('14 类微领地相邻图全连通、双向合法、无孤岛且 14 项生态印记齐备', () => {
    expect(TERRITORIES).toHaveLength(14);
    expect(PERK_IDS).toHaveLength(14);

    // 双向合法
    for (const t of TERRITORIES) {
      expect(t.neighbors.length).toBeGreaterThanOrEqual(3);
      for (const nid of t.neighbors) {
        expect(TERRITORY_MAP[nid], `${t.id} 引用未知相邻领地 ${nid}`).toBeDefined();
        expect(TERRITORY_MAP[nid].neighbors, `${t.id} <-> ${nid} 应双向连通`).toContain(t.id);
      }
    }

    // BFS 校验全图强连通（从 old-compound 可抵达全部 14 领地）
    const visited = new Set<TerritoryId>(['old-compound']);
    const queue: TerritoryId[] = ['old-compound'];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const nxt of TERRITORY_MAP[cur].neighbors) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }
    expect(visited.size).toBe(14);
    for (const id of TERRITORY_IDS) {
      expect(visited.has(id)).toBe(true);
    }

    for (const perkId of PERK_IDS) {
      expect(TERRITORY_PERKS[perkId].label.length).toBeGreaterThan(0);
    }
  });

  it('城中村拆迁撤离、地下车库识破热车、古寺长住与公园群伴事件可正常结算并写回图鉴/成就', () => {
    const rng = mulberry32(2026);
    const base = createBirthState(77, { breedId: 'cat-lihua' });

    // 1. 城中村拆迁撤离
    const demoState: GameState = {
      ...base,
      phase: 'event',
      territory: 'urban-village',
      territoryFamiliarity: 65,
      pendingEventId: 'ev-terr-village-red-paint',
    };
    const afterDemo = resolveEventChoice(demoState, 'evacuate-now', rng).state;
    expect(afterDemo.flags.demolitionSurvived).toBe(true);
    expect(afterDemo.territory).not.toBe('urban-village');

    // 2. 地下车库识破热车引擎盖
    const garageState: GameState = {
      ...afterDemo,
      phase: 'event',
      territory: 'underground-garage',
      month: 1,
      pendingEventId: 'ev-terr-garage-warm-hood',
    };
    const afterGarage = resolveEventChoice(garageState, 'resist-hood', rng).state;
    expect(afterGarage.flags.garageEngineDodged).toBe(true);

    // 3. 古寺长住客
    const templeState: GameState = {
      ...afterGarage,
      phase: 'event',
      territory: 'temple-hill',
      territoryFamiliarity: 75,
      pendingEventId: 'ev-terr-temple-resident-bell',
    };
    const afterTemple = resolveEventChoice(templeState, 'stay-temple', rng).state;
    expect(afterTemple.lifeRole).toBe('temple-resident');

    // 4. 公园群伴
    const parkState: GameState = {
      ...afterTemple,
      phase: 'event',
      territory: 'city-park',
      territoryFamiliarity: 65,
      pendingEventId: 'ev-terr-park-colony-warmth',
    };
    const afterPark = resolveEventChoice(parkState, 'huddle-in', rng).state;
    expect(afterPark.flags.parkColonyBonded).toBe(true);

    const codex = evaluateRunCodex(afterPark, {}).codex;
    expect(codex['ending:traj-demolition-survivor']?.unlocked).toBe(true);
    expect(codex['ending:traj-temple-resident']?.unlocked).toBe(true);
    expect(codex['ending:traj-park-colony']?.unlocked).toBe(true);
    expect(codex['milestone:garage-engine-dodge']?.unlocked).toBe(true);
    expect(codex['milestone:six-territories']?.unlocked).toBe(true);

    const ach = evaluateAchievements({ state: afterPark, archives: [], codex, prevAchievements: {} }).achievements;
    expect(ach['demolition-escaped']?.unlocked).toBe(true);
    expect(ach['garage-warm-winter']?.unlocked).toBe(true);
    expect(ach['temple-bell']?.unlocked).toBe(true);
    expect(ach['park-family']?.unlocked).toBe(true);

    // 所有 6 个新领地都存在对应图鉴
    for (const tid of NEW_TERRITORIES) {
      expect(CODEX_ENTRIES.some((e) => e.id === `territory:${tid}`)).toBe(true);
    }
  });
});

describe('V3.3 · 剩余 6 品种、2 大新真终局、140 图鉴与 48 项成就收官', () => {
  it('6 个三期新品种字段与 18 条专属事件全部完整且不重复', () => {
    expect(BREEDS).toHaveLength(24);
    const seen = new Set<string>();
    for (const id of V3_3_BREED_IDS) {
      const breed = getBreed(id);
      expect(breed.exclusiveEventIds).toHaveLength(3);
      for (const eid of breed.exclusiveEventIds) {
        expect(seen.has(eid)).toBe(false);
        seen.add(eid);
        expect(EVENT_MAP[eid]).toBeDefined();
        expect(EVENT_MAP[eid].conditions?.breedIds).toContain(id);
      }
    }
    expect(seen.size).toBe(18);
  });

  it('新真终局「失主寻回」与「一方院落 / 救助小院善终」可正常触发、归档并解锁收官成就', () => {
    expect(ENDING_LABELS['reunited-home']).toBeDefined();
    expect(ENDING_LABELS['sanctuary-natural']).toBeDefined();

    const rng = mulberry32(909);
    // 路径 A：通过事件直接触发「失主寻回」
    const lostShiba: GameState = {
      ...createBirthState(12, { breedId: 'dog-shiba', origin: 'lost' }),
      phase: 'event',
      territory: 'transit-hub',
      ageMonths: 14,
      pendingEventId: 'ev-branch-reunited-home',
    };
    const reunited = resolveEventChoice(lostShiba, 'run-to-owner', rng);
    expect(reunited.died).toBe(true);
    expect(reunited.state.phase).toBe('slideshow');
    expect(reunited.state.death?.endingType).toBe('reunited-home');

    const reunitedSettled = finalizeLife(reunited.state, {}, 0, 0);
    expect(reunitedSettled.archive.endingType).toBe('reunited-home');
    expect(reunitedSettled.codex['ending:reunited-home']?.unlocked).toBe(true);
    expect(reunitedSettled.codex['milestone:second-chance']?.unlocked).toBe(true);
    expect(reunitedSettled.achievements['reunited-at-last']?.unlocked).toBe(true);

    // 路径 B：古寺长住客自然善终自动判定为「一方院落善终」
    const templeElder: GameState = {
      ...createBirthState(15, { breedId: 'cat-tuxedo' }),
      lifeRole: 'temple-resident',
      territory: 'temple-hill',
      ageMonths: 180,
      territoryFamiliarity: 90,
      maxFamiliarity: 90,
    };
    expect(decideEnding(templeElder, false)).toBe('sanctuary-natural');
    const sanctuaryDead = killState(templeElder, '在古寺钟声里安静睡去', false);
    const sanctuarySettled = finalizeLife(sanctuaryDead, {}, 1, 3);
    expect(sanctuarySettled.archive.endingType).toBe('sanctuary-natural');
    expect(sanctuarySettled.codex['ending:sanctuary-natural']?.unlocked).toBe(true);
    expect(sanctuarySettled.codex['milestone:elder-180']?.unlocked).toBe(true);
    expect(sanctuarySettled.achievements['sanctuary-peace']?.unlocked).toBe(true);

    // 生涯统计正确统计新终局
    const career = computeCareerStats([reunitedSettled.archive, sanctuarySettled.archive]);
    expect(career.endingCounts['reunited-home']).toBe(1);
    expect(career.endingCounts['sanctuary-natural']).toBe(1);
  });

  it('铁网惊魂、柴犬倔强 60M、萨摩耶洗净泥球、暹罗五名、全六终局、全 24 品种与百页人间志均准确触发', () => {
    expect(CODEX_ENTRIES).toHaveLength(140);
    expect(ACHIEVEMENTS).toHaveLength(48);

    const rng = mulberry32(404);
    const highHeat: GameState = {
      ...createBirthState(22, { breedId: 'dog-black-tugou' }),
      phase: 'event',
      pendingEventId: 'ev-branch-impound-escape',
      stats: { hunger: 70, health: 90, energy: 80, trust: 40, mood: 60, enforcementHeat: 85 },
    };
    const escaped = resolveEventChoice(highHeat, 'squeeze-gap', rng).state;
    expect(escaped.flags.impoundEscaped).toBe(true);
    expect(evaluateRunCodex(escaped, {}).codex['ending:traj-impound-escape']?.unlocked).toBe(true);

    // shiba-stubborn
    const shiba60: GameState = {
      ...createBirthState(31, { breedId: 'dog-shiba' }),
      ageMonths: 60,
    };
    expect(
      evaluateAchievements({ state: shiba60, archives: [], codex: {}, prevAchievements: {} })
        .achievements['shiba-stubborn']?.unlocked,
    ).toBe(true);

    // samoyed-clean-home
    const samoyedHome: GameState = {
      ...createBirthState(32, { breedId: 'dog-samoyed' }),
      flags: { ...createBirthState(32, { breedId: 'dog-samoyed' }).flags, samoyedMuddy: true, adoptedOnce: true },
    };
    expect(
      evaluateAchievements({ state: samoyedHome, archives: [], codex: {}, prevAchievements: {} })
        .achievements['samoyed-clean-home']?.unlocked,
    ).toBe(true);

    // siamese-chorus
    const siamese5: GameState = {
      ...createBirthState(33, { breedId: 'cat-siamese' }),
      names: ['一', '二', '三', '四', '五'].map((name, i) => ({
        id: `n-${i}`,
        name,
        giver: '路人',
        ageMonths: i + 3,
        year: 2026,
        month: i + 3,
        city: '北京城区',
      })),
    };
    expect(
      evaluateAchievements({ state: siamese5, archives: [], codex: {}, prevAchievements: {} })
        .achievements['siamese-chorus']?.unlocked,
    ).toBe(true);

    // all-six-endings + all-breeds-24 + all-territories-14 + perk-master-5 + codex-master-100
    const sixEndings: EndingType[] = [
      'indoor-natural',
      'stray-natural',
      'stray-accident',
      're-abandoned',
      'reunited-home',
      'sanctuary-natural',
    ];
    const archives6: LifeArchive[] = sixEndings.map((et, i) => ({
      id: `six-${i}`,
      breedId: 'cat-lihua',
      breedName: '狸花',
      species: 'cat',
      provinceName: '北京',
      city: '北京城区',
      urban: 'metro-core',
      bornAt: '2026 年',
      diedAt: '2028 年 3 月',
      survivedMonths: 24,
      avgWildLifeMonths: 30,
      endingType: et,
      cause: '终局',
      names: [],
      months: [],
      siblings: [],
      challenges: [],
      texture: 'warm',
      hex: '#C9A227',
      trueName: null,
      epitaph: '来过。',
      highlights: [],
      unlockedPerks: PERK_IDS.slice(0, 8),
    }));

    const richCodex: CodexProgressMap = Object.fromEntries(
      CODEX_ENTRIES.slice(0, 102).map((e) => [
        e.id,
        { unlocked: true, unlockedAt: '2026-06-01T00:00:00.000Z', count: 1 },
      ]),
    );
    const fullAch = evaluateAchievements({
      state: null,
      archives: archives6,
      codex: richCodex,
      prevAchievements: {},
    }).achievements;

    expect(fullAch['all-six-endings']?.unlocked).toBe(true);
    expect(fullAch['all-breeds-24']?.unlocked).toBe(true);
    expect(fullAch['all-territories-14']?.unlocked).toBe(true);
    expect(fullAch['perk-master-5']?.unlocked).toBe(true);
    expect(fullAch['codex-master-100']?.unlocked).toBe(true);

    // 迁移回放验证新终局和生态印记无损重建
    const migrated = migrateLegacyData({ archives: archives6 });
    expect(migrated.codex['ending:reunited-home']?.unlocked).toBe(true);
    expect(migrated.codex['ending:sanctuary-natural']?.unlocked).toBe(true);
    expect(migrated.codex['perk:campus-feeding']?.unlocked).toBe(true);
    expect(migrated.achievements['all-six-endings']?.unlocked).toBe(true);
  });
});
