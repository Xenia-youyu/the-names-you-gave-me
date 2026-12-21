import { describe, expect, it } from 'vitest';
import { BREEDS } from '../src/data/breeds';
import { TERRITORIES } from '../src/data/territories';
import { drawPet, PET_GRID } from '../src/renderer/pixel';
import { defaultLook } from '../src/renderer/look';
import { drawScene, SCENE_HEIGHT, SCENE_WIDTH } from '../src/renderer/scene';
import {
  drawIntroFrame,
  INTRO_HEIGHT,
  INTRO_WIDTH,
  pickIntroConfig,
} from '../src/renderer/intro';
import {
  buildParallaxLayers,
  drawParallaxFrame,
  PARALLAX_H,
  PARALLAX_TILE_W,
  type ParallaxTheme,
} from '../src/renderer/parallax';
import { PetStageAgent } from '../src/renderer/petStageAgent';
import { resolveSceneArtKey } from '../src/renderer/pixelAssets';
import type { ClimateZone, EndingType, LifeArchive } from '../src/types';

interface RecordedOp {
  kind: 'fill' | 'clear';
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  alpha: number;
}

function createMockCanvas(width: number, height: number) {
  const ops: RecordedOp[] = [];
  const stack: Array<{ fillStyle: string; globalAlpha: number }> = [];
  let fillStyle = '#000000';
  let globalAlpha = 1;

  const ctx = {
    canvas: { width, height },
    imageSmoothingEnabled: true,
    get fillStyle() {
      return fillStyle;
    },
    set fillStyle(val: string) {
      fillStyle = String(val);
    },
    get globalAlpha() {
      return globalAlpha;
    },
    set globalAlpha(val: number) {
      globalAlpha = Number(val);
    },
    strokeStyle: '#000000',
    lineWidth: 1,
    save() {
      stack.push({ fillStyle, globalAlpha });
    },
    restore() {
      const prev = stack.pop();
      if (prev) {
        fillStyle = prev.fillStyle;
        globalAlpha = prev.globalAlpha;
      }
    },
    fillRect(x: number, y: number, w: number, h: number) {
      ops.push({ kind: 'fill', x, y, w, h, color: fillStyle, alpha: globalAlpha });
    },
    clearRect(x: number, y: number, w: number, h: number) {
      ops.push({ kind: 'clear', x, y, w, h, color: '', alpha: 1 });
    },
    beginPath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    arc() {},
    stroke() {},
    translate() {},
  } as unknown as CanvasRenderingContext2D;

  return { ctx, ops };
}

function hexLuminanceBucket(color: string): number {
  const clean = color.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return 128;
  const num = Number.parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  // 量化为 16 阶灰阶明度，检验未解锁 grayscale 模式下的视觉区分度
  return Math.round((r * 0.3 + g * 0.59 + b * 0.11) / 16);
}

describe('32×32 个性化宠物品种像素立绘与动效', () => {
  it('24 个品种拥有各自独立的纯几何结构签名（不依赖配色换皮）', () => {
    expect(PET_GRID).toBe(32);
    expect(BREEDS).toHaveLength(24);

    const geometrySignatures = new Map<string, string>();
    const grayscaleBuffers = new Map<string, string>();

    for (const breed of BREEDS) {
      const { ctx, ops } = createMockCanvas(PET_GRID, PET_GRID);
      drawPet(ctx, breed, { scale: 1, shadow: false });

      // 1) 所有像素均落在 32×32 网格内
      for (const op of ops) {
        expect(op.x).toBeGreaterThanOrEqual(0);
        expect(op.y).toBeGreaterThanOrEqual(0);
        expect(op.x + op.w).toBeLessThanOrEqual(PET_GRID);
        expect(op.y + op.h).toBeLessThanOrEqual(PET_GRID);
      }

      // 2) 纯几何签名（完全剥离颜色值，只看矩形块位置与尺寸序列）
      const geomSig = ops.map((op) => `${op.kind}:${op.x},${op.y},${op.w},${op.h}`).join('|');
      const dupGeom = geometrySignatures.get(geomSig);
      expect(dupGeom, `${breed.id} 与 ${dupGeom} 几何结构完全雷同`).toBeUndefined();
      geometrySignatures.set(geomSig, breed.id);

      // 3) 光栅化为 32×32 灰阶明度矩阵，确保图鉴「未解锁」灰阶态下 24 品种依然两两可辨
      const grid = new Int16Array(PET_GRID * PET_GRID).fill(-1);
      for (const op of ops) {
        const val = op.kind === 'clear' ? -1 : hexLuminanceBucket(op.color);
        for (let py = op.y; py < op.y + op.h; py += 1) {
          for (let px = op.x; px < op.x + op.w; px += 1) {
            if (px >= 0 && px < PET_GRID && py >= 0 && py < PET_GRID) {
              grid[py * PET_GRID + px] = val;
            }
          }
        }
      }
      const graySig = Array.from(grid).join(',');
      const dupGray = grayscaleBuffers.get(graySig);
      expect(dupGray, `${breed.id} 与 ${dupGray} 灰阶像素图完全相同`).toBeUndefined();
      grayscaleBuffers.set(graySig, breed.id);
    }

    expect(geometrySignatures.size).toBe(24);
    expect(grayscaleBuffers.size).toBe(24);
  });

  it('缺省 timeMs 输出确定性静态帧；传入 timeMs 与 petReaction 触发呼吸/眨眼/摆尾/浮心动效', () => {
    for (const breed of BREEDS) {
      const a = createMockCanvas(64, 64);
      const b = createMockCanvas(64, 64);
      drawPet(a.ctx, breed, { scale: 2 });
      drawPet(b.ctx, breed, { scale: 2, timeMs: 0 });
      expect(a.ops).toEqual(b.ops);

      // 采样一组时间点，确保每个品种在周期内确实发生动画帧变化
      const baseJson = JSON.stringify(a.ops);
      let changedFrames = 0;
      for (let t = 250; t <= 4500; t += 250) {
        const frame = createMockCanvas(64, 64);
        drawPet(frame.ctx, breed, { scale: 2, timeMs: t });
        if (JSON.stringify(frame.ops) !== baseJson) {
          changedFrames += 1;
        }
      }
      expect(changedFrames, `${breed.id} 未产生任何闲置动画帧变化`).toBeGreaterThan(0);

      // 轻触互动反应绘制暖色浮心与眯眼
      const reacted = createMockCanvas(64, 64);
      drawPet(reacted.ctx, breed, { scale: 2, timeMs: 500, petReaction: 0.75 });
      expect(reacted.ops.length).toBeGreaterThan(a.ops.length);
      expect(reacted.ops.some((op) => op.color.toUpperCase() === '#D97B48')).toBe(true);
    }
  });

  it('6 种结局默认装饰与 TNR 剪耳、伤病状态层正常叠加且不越界', () => {
    const endings: EndingType[] = [
      'indoor-natural',
      'stray-natural',
      'stray-accident',
      're-abandoned',
      'reunited-home',
      'sanctuary-natural',
    ];
    for (const ending of endings) {
      const look = defaultLook(ending);
      const { ctx, ops } = createMockCanvas(96, 96);
      drawPet(ctx, BREEDS[0], {
        scale: 3,
        look: { ...look, earNotch: true, injured: true, sick: true, redRope: true },
      });
      expect(ops.length).toBeGreaterThan(25);
      for (const op of ops) {
        expect(op.x + op.w).toBeLessThanOrEqual(96);
        expect(op.y + op.h).toBeLessThanOrEqual(96);
      }
    }
  });
});

describe('320×144 高细节场景与环境微动效', () => {
  it('14 处微领地昼夜与四季渲染细节充沛且互相区分，动效帧平滑推进', () => {
    expect(SCENE_WIDTH).toBe(320);
    expect(SCENE_HEIGHT).toBe(144);

    const territorySignatures = new Set<string>();
    const zones: ClimateZone[] = [
      'severe-cold',
      'cold-temperate',
      'hot-summer-cold-winter',
      'humid-subtropical',
      'arid',
      'mild-plateau',
    ];

    TERRITORIES.forEach((territory, idx) => {
      const day = createMockCanvas(640, 288);
      drawScene(day.ctx, {
        urban: territory.urbanTiers[0] ?? 'suburban-old',
        territory: territory.id,
        month: ((idx * 3) % 12) + 1,
        climateZone: zones[idx % zones.length],
        timeOfDay: 'day',
        shelterLevel: (idx % 3) as 0 | 1 | 2,
        seed: 101,
      });
      expect(day.ops.length, `${territory.id} 场景像素细节不足`).toBeGreaterThan(120);

      // 校验同参数不同领地前景各不相同
      const normalized = createMockCanvas(640, 288);
      drawScene(normalized.ctx, {
        urban: 'suburban-old',
        territory: territory.id,
        month: 5,
        climateZone: 'hot-summer-cold-winter',
        timeOfDay: 'night',
        shelterLevel: 1,
        seed: 77,
      });
      const sig = normalized.ops.map((o) => `${o.x},${o.y},${o.w},${o.h},${o.color}`).join('|');
      territorySignatures.add(sig);

      // 校验动画时间推进后场景产生环境动态变化（云移/波光/蒸汽/车灯/雨雪/灯闪）
      const animated = createMockCanvas(640, 288);
      drawScene(animated.ctx, {
        urban: 'suburban-old',
        territory: territory.id,
        month: 5,
        climateZone: 'hot-summer-cold-winter',
        timeOfDay: 'night',
        shelterLevel: 1,
        seed: 77,
        timeMs: 1800,
      });
      const animSig = animated.ops.map((o) => `${o.x},${o.y},${o.w},${o.h},${o.color}`).join('|');
      expect(animSig).not.toBe(sig);
    });

    expect(territorySignatures.size).toBe(14);
  });

  it('家养室内 1~5 章渲染完整且光束微尘随时间浮动', () => {
    for (let chapter = 1; chapter <= 5; chapter += 1) {
      const f0 = createMockCanvas(640, 288);
      const f1 = createMockCanvas(640, 288);
      drawScene(f0.ctx, {
        urban: 'metro-core',
        month: 10,
        climateZone: 'cold-temperate',
        indoor: true,
        indoorChapter: chapter,
        seed: 42,
      });
      drawScene(f1.ctx, {
        urban: 'metro-core',
        month: 10,
        climateZone: 'cold-temperate',
        indoor: true,
        indoorChapter: chapter,
        seed: 42,
        timeMs: 1500,
      });
      expect(f0.ops.length).toBeGreaterThan(80);
      expect(JSON.stringify(f1.ops)).not.toBe(JSON.stringify(f0.ops));
    }
  });
});

describe('320×180 原创手绘像素片头动画（墙根纸箱 / 乡道黄昏）', () => {
  it('双版本随机抽取、历史档案记忆联动与逐帧动态推进正常', () => {
    expect(INTRO_WIDTH).toBe(320);
    expect(INTRO_HEIGHT).toBe(180);

    const dogDefault = pickIntroConfig([], 0.15);
    expect(dogDefault.variant).toBe('rural-dogs');
    expect(dogDefault.breed.id).toBe('dog-tugou');
    expect(dogDefault.memoryName).toBeNull();

    const catDefault = pickIntroConfig([], 0.65);
    expect(catDefault.variant).toBe('cat-box');
    expect(catDefault.breed.species).toBe('cat');

    const mockDogArchive = {
      id: 'arch-dog-1',
      species: 'dog',
      breedId: 'dog-husky',
      breedName: '走失哈士奇',
      endingType: 'reunited-home',
      trueName: '雪球',
      names: [],
    } as unknown as LifeArchive;

    const dogMemory = pickIntroConfig([mockDogArchive], 0.25);
    expect(dogMemory.variant).toBe('rural-dogs');
    expect(dogMemory.breed.id).toBe('dog-husky');
    expect(dogMemory.hasNewCollar).toBe(true);
    expect(dogMemory.memoryName).toBe('雪球');

    for (const cfg of [dogMemory, catDefault]) {
      const early = createMockCanvas(INTRO_WIDTH * 3, INTRO_HEIGHT * 3);
      const mid = createMockCanvas(INTRO_WIDTH * 3, INTRO_HEIGHT * 3);
      const late = createMockCanvas(INTRO_WIDTH * 3, INTRO_HEIGHT * 3);
      drawIntroFrame(early.ctx, cfg, 550);
      drawIntroFrame(mid.ctx, cfg, 1700);
      drawIntroFrame(late.ctx, cfg, 2850);

      expect(early.ops.length).toBeGreaterThan(800);
      expect(mid.ops.length).toBeGreaterThan(800);
      expect(JSON.stringify(mid.ops)).not.toBe(JSON.stringify(early.ops));
      expect(JSON.stringify(late.ops)).not.toBe(JSON.stringify(mid.ops));
    }
  });
});

describe('五层无缝平铺像素视差封面舞台（夜巷秋夜 / 乡道黄昏 · 768×320 精细版）', () => {
  it('双主题四层像素切片、景深速率严格递增，相机横移与动态猫狗群像均产生帧差', () => {
    expect(PARALLAX_TILE_W).toBe(768);
    expect(PARALLAX_H).toBe(320);

    const themes: ParallaxTheme[] = ['cat-box', 'rural-dogs'];
    const signatures: string[] = [];

    for (const theme of themes) {
      const layers = buildParallaxLayers(theme);
      expect(layers).toHaveLength(4);
      for (let i = 1; i < layers.length; i += 1) {
        expect(layers[i].speedX).toBeGreaterThan(layers[i - 1].speedX);
        expect(layers[i].depthY).toBeGreaterThan(layers[i - 1].depthY);
      }

      const f0 = createMockCanvas(384, 320);
      const fMoved = createMockCanvas(384, 320);
      drawParallaxFrame(f0.ctx, {
        layers,
        theme,
        cameraX: 0,
        cameraY: 0,
        elapsedMs: 400,
      });
      drawParallaxFrame(fMoved.ctx, {
        layers,
        theme,
        cameraX: 96,
        cameraY: -4,
        elapsedMs: 1800,
      });

      expect(f0.ops.length).toBeGreaterThan(2500);
      const sig0 = JSON.stringify(f0.ops);
      const sigMoved = JSON.stringify(fMoved.ops);
      expect(sigMoved).not.toBe(sig0);
      signatures.push(sig0);
    }

    expect(signatures[0]).not.toBe(signatures[1]);
  });
});

describe('PetStageAgent 自主漫步/抚摸/抛物追逐状态机与真像素底图路由', () => {
  it('14 类微领地与室内态全部稳定映射到 6 套核心真像素舞台底图', () => {
    expect(resolveSceneArtKey({ indoor: true, territory: 'old-compound' })).toBe('indoor');
    expect(resolveSceneArtKey({ urban: 'rural-village' })).toBe('rural');
    const mapped = new Set(TERRITORIES.map((t) => resolveSceneArtKey({ territory: t.id })));
    expect(mapped).toEqual(new Set(['compound', 'market', 'industrial', 'park', 'rural']));
  });

  it('reset 后立即投喂/抛物不卡在 alert 2.6s：260ms 后准时进入 chase 并跑至目标欢呼，道具与粒子正常绘制', () => {
    const agent = new PetStageAgent(2026);
    agent.reset(99);

    // 静态第 0 帧确定性居中
    const frame0 = agent.step({ timeMs: 0, species: 'cat', indoor: false, night: false });
    expect(frame0.leftX).toBe(256);
    expect(frame0.pose).toBe('idle');
    expect(agent.isHitPet(320, 200, false)).toBe(true);
    expect(agent.isHitPet(100, 200, false)).toBe(false);

    // 刚复位尚未步进时立即向右侧空地投下小鱼干：应在 t=1000 进入 alert，t=1320（>260ms）立刻切入 chase 向右奔跑
    agent.dropTreatOrToy(500, false, 'cat', 1000);
    const alertFrame = agent.step({ timeMs: 1120, species: 'cat', indoor: false, night: false });
    expect(alertFrame.bubble).toBe('alert');
    expect(alertFrame.facing).toBe('right');

    const chaseStart = agent.step({ timeMs: 1320, species: 'cat', indoor: false, night: false });
    expect(['walkA', 'walkB']).toContain(chaseStart.pose);

    // 持续推进直到抵达目标并触发欢呼（happy + heart 气泡）
    let arrivedHappy = false;
    let lastX = chaseStart.leftX;
    for (let t = 1400; t <= 4200; t += 100) {
      const s = agent.step({ timeMs: t, species: 'cat', indoor: false, night: false });
      lastX = s.leftX;
      if (s.pose === 'happy') {
        arrivedHappy = true;
        expect(s.bubble).toBe('heart');
        break;
      }
    }
    expect(arrivedHappy).toBe(true);
    expect(lastX).toBeGreaterThan(400);

    // 绘制连击抚摸与狗骨头/弹球道具与粒子均不抛异常
    agent.dropTreatOrToy(140, true, 'dog', 4300);
    agent.triggerPet(4350);
    agent.triggerPet(4500);
    const comboState = agent.step({ timeMs: 5200, species: 'dog', indoor: true, night: true });
    expect(['happy', 'idle']).toContain(comboState.pose);

    const mock = createMockCanvas(640, 288);
    agent.drawPropsAndParticles(mock.ctx, 4550);
    expect(mock.ops.length).toBeGreaterThan(5);
  });
});
