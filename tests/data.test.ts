import { describe, expect, it } from 'vitest';
import { BREEDS, CAT_BREEDS, DOG_BREEDS, getBreed } from '../src/data/breeds';
import { PROVINCES, URBAN_TIERS, getProvince } from '../src/data/regions';
import { ACTIONS, LIFE_TEXTURES, ORIGINS } from '../src/data/meta';
import { CHALLENGES } from '../src/data/challenges';
import { INDOOR_CHAPTERS, TOTAL_INDOOR_SCENES, getIndoorChapter } from '../src/data/indoor';
import { ADOPTION_STEPS, FINAL_DAY_ITEMS, NAMING_CANDIDATES } from '../src/data/adoption';
import { ALL_EVENTS, EVENT_MAP } from '../src/data/events';
import { decodeToPlainText, resolveEchoText } from '../src/sensory/codec';
import type { CalendarHazardType, ClimateZone, UrbanTier } from '../src/types';

const CLIMATE_ZONES: ClimateZone[] = [
  'severe-cold',
  'cold-temperate',
  'hot-summer-cold-winter',
  'humid-subtropical',
  'mild-plateau',
  'arid',
];

const HAZARD_TYPES: CalendarHazardType[] = [
  'spring-festival',
  'extreme-cold',
  'extreme-heat',
  'plum-rain',
  'typhoon',
  'enforcement-sweep',
  'campus-vacation',
  'none',
];

const HEX = /^#[0-9a-fA-F]{6}$/;

describe('world-data · 品种', () => {
  it('V3.3 全量 24 品种，12 猫 12 狗', () => {
    expect(BREEDS).toHaveLength(24);
    expect(CAT_BREEDS).toHaveLength(12);
    expect(DOG_BREEDS).toHaveLength(12);
  });

  it('品种字段完整且数值合法', () => {
    const ids = new Set<string>();
    for (const breed of BREEDS) {
      expect(ids.has(breed.id)).toBe(false);
      ids.add(breed.id);

      expect(breed.name.length).toBeGreaterThan(0);
      expect(breed.originWeight).toBeGreaterThan(0);
      expect(breed.difficultyTier).toBeGreaterThanOrEqual(1);
      expect(breed.difficultyTier).toBeLessThanOrEqual(5);
      expect(breed.passiveTrait.name.length).toBeGreaterThan(0);
      expect(breed.maxNaturalAgeMonths).toBeGreaterThan(120);
      for (const color of Object.values(breed.palette)) {
        expect(color).toMatch(HEX);
      }
      expect(breed.baseStats.hungerDecayMod).toBeGreaterThan(0);
      expect(breed.baseStats.adoptionAppeal).toBeGreaterThan(0);
    }
  });

  it('犬类肩高与禁养标记自洽', () => {
    for (const dog of DOG_BREEDS) {
      expect(dog.shoulderHeightCm).toBeGreaterThan(0);
    }
    for (const cat of CAT_BREEDS) {
      expect(cat.shoulderHeightCm).toBe(0);
      expect(cat.isRestrictedBreed).toBe(false);
    }
  });

  it('专属事件 ID 全部存在于事件库', () => {
    for (const breed of BREEDS) {
      expect(breed.exclusiveEventIds.length).toBeGreaterThan(0);
      for (const id of breed.exclusiveEventIds) {
        expect(EVENT_MAP[id], `${breed.id} → ${id}`).toBeDefined();
      }
    }
  });

  it('getBreed 对未知 ID 抛错', () => {
    expect(() => getBreed('cat-unknown')).toThrow();
  });
});

describe('world-data · 省市', () => {
  it('覆盖 31 个省级行政区与 4 级城乡', () => {
    expect(PROVINCES).toHaveLength(31);
    expect(URBAN_TIERS).toHaveLength(4);
  });

  it('省级字段完整、气候带与参数合法', () => {
    const codes = new Set<string>();
    for (const province of PROVINCES) {
      expect(codes.has(province.code)).toBe(false);
      codes.add(province.code);
      expect(province.cities.length).toBeGreaterThanOrEqual(2);
      expect(CLIMATE_ZONES).toContain(province.climateZone);
      expect(province.originWeight).toBeGreaterThan(0);
      expect(province.regulationNote.length).toBeGreaterThan(8);
      expect(province.climateNote.length).toBeGreaterThan(8);
      for (const city of province.cities) {
        expect(city.weight).toBeGreaterThan(0);
        expect([1, 2, 3, 4]).toContain(city.regulationTier);
      }
    }
  });

  it('getProvince 对未知编码抛错', () => {
    expect(() => getProvince('XX')).toThrow();
  });
});

describe('event-catalog · 120+ 双层事件', () => {
  it('事件数量、ID 唯一、正文与注脚完整', () => {
    expect(ALL_EVENTS.length).toBeGreaterThanOrEqual(120);
    const ids = new Set<string>();
    for (const event of ALL_EVENTS) {
      expect(ids.has(event.id), `重复事件 ID：${event.id}`).toBe(false);
      ids.add(event.id);
      expect(event.title.length).toBeGreaterThan(0);
      expect(event.body.length).toBeGreaterThan(10);
      expect(event.footnote.length).toBeGreaterThan(8);
      expect(event.weight).toBeGreaterThan(0);
      expect(event.choices.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('选项 ID 在单条事件内唯一，且效果/风险结构合法', () => {
    for (const event of ALL_EVENTS) {
      const choiceIds = new Set<string>();
      for (const choice of event.choices) {
        expect(choiceIds.has(choice.id), `${event.id} → ${choice.id}`).toBe(false);
        choiceIds.add(choice.id);
        expect(choice.label.length).toBeGreaterThan(0);
        expect(choice.outcome.length).toBeGreaterThan(4);
        if (choice.risk) {
          expect(choice.risk.chance).toBeGreaterThanOrEqual(0);
          expect(choice.risk.chance).toBeLessThanOrEqual(1);
          expect(choice.risk.healthLoss).toBeGreaterThanOrEqual(0);
        }
        if (choice.effects.gainName) {
          expect(choice.effects.gainName.name.length).toBeGreaterThan(0);
          expect(choice.effects.gainName.giver.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('条件里引用的品种 / 身份 / 城乡 / 气候带均存在', () => {
    const breedIds = new Set(BREEDS.map((b) => b.id));
    const provinceCodes = new Set(PROVINCES.map((p) => p.code));
    const roles = new Set(['stray', 'campus-cat', 'factory-dog', 'street-boss', 'indoor']);
    const urbanIds = new Set<UrbanTier>(URBAN_TIERS.map((u) => u.id));

    for (const event of ALL_EVENTS) {
      const conditions = event.conditions;
      if (!conditions) continue;
      conditions.breedIds?.forEach((id) => expect(breedIds.has(id), `${event.id} → ${id}`).toBe(true));
      conditions.provinceCodes?.forEach((code) => expect(provinceCodes.has(code), `${event.id} → ${code}`).toBe(true));
      conditions.roles?.forEach((role) => expect(roles.has(role), `${event.id} → ${role}`).toBe(true));
      conditions.urbanTiers?.forEach((tier) => expect(urbanIds.has(tier)).toBe(true));
      conditions.climateZones?.forEach((zone) => expect(CLIMATE_ZONES).toContain(zone));
    }
  });

  it('所有 {{human:原词|失真词}} 标记可被完整解码', () => {
    for (const level of [0, 1, 2, 3] as const) {
      for (const event of ALL_EVENTS) {
        const text = decodeToPlainText(resolveEchoText(event.body, '某只'), level);
        expect(text.includes('{{'), `${event.id} 在 Lv.${level} 残留标记`).toBe(false);
      }
    }
    for (const chapter of INDOOR_CHAPTERS) {
      expect(decodeToPlainText(chapter.body, 3).includes('{{')).toBe(false);
      for (const scene of chapter.scenes) {
        expect(decodeToPlainText(scene.body, 0).includes('{{')).toBe(false);
        expect(decodeToPlainText(scene.body, 3).includes('{{')).toBe(false);
      }
    }
    for (const step of ADOPTION_STEPS) {
      expect(decodeToPlainText(step.body, 3).includes('{{')).toBe(false);
    }
  });

  it('四类大考事件均有覆盖（春节 / 严寒 / 高温 / 整治）', () => {
    const categories = new Set(ALL_EVENTS.map((e) => e.category));
    expect(categories.has('season')).toBe(true);
    expect(categories.has('regulation')).toBe(true);
    expect(categories.has('branch')).toBe(true);
    expect(categories.has('breed')).toBe(true);
    expect(categories.has('legacy')).toBe(true);
  });
});

describe('养成与挑战数据', () => {
  it('6 个策略行动、4 种出身、16 型生命纹理、12 项挑战', () => {
    expect(ACTIONS).toHaveLength(6);
    expect(new Set(ACTIONS.map((a) => a.id)).size).toBe(6);
    expect(ORIGINS).toHaveLength(4);
    expect(LIFE_TEXTURES).toHaveLength(16);
    expect(CHALLENGES).toHaveLength(12);
  });

  it('挑战 ID 与引擎判定集合一致', () => {
    const expected = [
      'spring-festival',
      'bare-winter',
      'iron-ban-home',
      'five-names',
      'campus-cat',
      'factory-dog',
      'street-boss',
      'southbound',
      'through-iron-door',
      'white-beard',
      'old-collar',
      'litter-glimmer',
    ];
    expect(CHALLENGES.map((c) => c.id).sort()).toEqual([...expected].sort());
    for (const challenge of CHALLENGES) {
      expect(challenge.name.length).toBeGreaterThan(0);
      expect(challenge.hint.length).toBeGreaterThan(0);
      expect(challenge.glyph.length).toBeGreaterThan(0);
    }
  });

  it('收养 3 步 / 家养 5 章 / 最后一天 4 选 2', () => {
    expect(ADOPTION_STEPS).toHaveLength(3);
    for (const step of ADOPTION_STEPS) {
      expect(step.choices.length).toBeGreaterThanOrEqual(2);
      expect(step.footnote.length).toBeGreaterThan(8);
    }
    expect(INDOOR_CHAPTERS).toHaveLength(5);
    expect(TOTAL_INDOOR_SCENES).toBe(12);
    for (let ch = 1; ch <= 4; ch += 1) {
      const chapter = getIndoorChapter(ch);
      expect(chapter.scenes).toHaveLength(3);
      for (const scene of chapter.scenes) {
        expect(scene.choices.length).toBeGreaterThanOrEqual(3);
        expect(scene.footnote.length).toBeGreaterThan(8);
      }
    }
    expect(getIndoorChapter(3).choices.length).toBeGreaterThanOrEqual(3);
    expect(FINAL_DAY_ITEMS).toHaveLength(4);
    expect(NAMING_CANDIDATES.length).toBeGreaterThanOrEqual(3);
  });

  it('危害类型枚举稳定（预警与测试基线）', () => {
    expect(HAZARD_TYPES).toHaveLength(8);
  });
});
