import { describe, expect, it } from 'vitest';
import { BREEDS } from '../src/data/breeds';
import { PROVINCES } from '../src/data/regions';
import { ALL_EVENTS } from '../src/data/events';
import { ACTIONS } from '../src/data/meta';
import { createBirthState } from '../src/engine/birth';

/**
 * 合规回归：禁止任何形式的中国版图 / 省界 / 点阵地图绘制与坐标数据，
 * 同时把「星座式」的品种权重与省份规模钉死，避免后续改动悄悄跑偏。
 */

const SOURCES = import.meta.glob('../src/**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const FORBIDDEN_TOKENS = [
  'CHINA_OUTLINE',
  'mapPoint',
  'outlinePath',
  'ChinaMap',
  '点阵地图',
  '省界',
  '省级边界',
  'geoJSON',
  'topojson',
  'd3-geo',
  'provincePolygon',
];

describe('合规：无版图图形与地图坐标', () => {
  it('源码中不存在地图轮廓 / 省界 / 点阵地图相关标识', () => {
    const hits: string[] = [];
    for (const [file, content] of Object.entries(SOURCES)) {
      for (const token of FORBIDDEN_TOKENS) {
        if (content.includes(token)) hits.push(`${file} → ${token}`);
      }
    }
    expect(hits).toEqual([]);
  });

  it('省级数据不再携带任何坐标字段', () => {
    for (const province of PROVINCES) {
      expect('mapPoint' in province).toBe(false);
      expect('center' in province).toBe(false);
      expect('polygon' in province).toBe(false);
    }
  });

  it('地图渲染文件已移除', () => {
    const keys = Object.keys(SOURCES).join('|');
    expect(keys.includes('renderer/map')).toBe(false);
    expect(keys.includes('components/ChinaMap')).toBe(false);
  });

  it('降生仪式使用翻牌刻度盘与抽象天际线', () => {
    const birthCard = SOURCES['../src/components/BirthCard.tsx'] ?? '';
    expect(birthCard).toContain('FlapBoard');
    expect(birthCard).toContain('SceneCanvas');
    expect(birthCard.includes('ChinaMap')).toBe(false);
  });
});

describe('数据校准：24 品种权重与 31 省规模', () => {
  it('猫 12 种权重与规格一致', () => {
    const cats = BREEDS.filter((breed) => breed.species === 'cat').map((breed) => breed.originWeight);
    expect(cats).toEqual([34, 28, 20, 16, 18, 8, 4, 2, 2, 2, 2, 3]);
  });

  it('狗 12 种权重与规格一致', () => {
    const dogs = BREEDS.filter((breed) => breed.species === 'dog').map((breed) => breed.originWeight);
    expect(dogs).toEqual([40, 20, 22, 12, 7, 5, 2, 4, 6, 5, 3, 4]);
  });

  it('31 省，每省 2–4 个代表城市，城乡 4 级', () => {
    expect(PROVINCES).toHaveLength(31);
    for (const province of PROVINCES) {
      expect(province.cities.length).toBeGreaterThanOrEqual(2);
      expect(province.cities.length).toBeLessThanOrEqual(4);
      expect(province.regulationNote.length).toBeGreaterThan(8);
      expect(province.climateNote.length).toBeGreaterThan(8);
      expect(province.heightLimitCm).toBeGreaterThan(0);
    }
    expect(new Set(PROVINCES.map((province) => province.climateZone)).size).toBe(6);
  });

  it('出生落地只依赖文字名称与参数，不依赖任何坐标', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const state = createBirthState(seed);
      expect(typeof state.provinceCode).toBe('string');
      expect(typeof state.city).toBe('string');
      expect(state.city.length).toBeGreaterThan(0);
      expect(Number.isFinite(state.stats.health)).toBe(true);
    }
  });
});

describe('内容完整性：无占位文案、交互克制', () => {
  it('120+ 事件且标题 / 正文 / 选项 / 注脚无占位词', () => {
    expect(ALL_EVENTS.length).toBeGreaterThanOrEqual(120);
    const placeholders = ['TODO', 'FIXME', '待补充', '占位', 'placeholder', 'Lorem'];
    for (const event of ALL_EVENTS) {
      const corpus = [event.title, event.body, event.footnote, ...event.choices.map((choice) => `${choice.label}${choice.outcome}`)].join('');
      for (const word of placeholders) {
        expect(corpus.includes(word), `${event.id} 含 ${word}`).toBe(false);
      }
    }
  });

  it('流浪期保持 6 选 1，数值面板为 5 项正向数值 + 执法警戒', () => {
    expect(ACTIONS).toHaveLength(6);
    const state = createBirthState(1);
    expect(Object.keys(state.stats).sort()).toEqual(
      ['energy', 'enforcementHeat', 'health', 'hunger', 'mood', 'trust'].sort(),
    );
  });
});
