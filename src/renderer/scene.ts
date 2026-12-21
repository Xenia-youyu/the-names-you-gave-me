import type { ClimateZone, TerritoryId, TimeOfDay, UrbanTier } from '../types';
import { getLoadedSceneImage, resolveSceneArtKey } from './pixelAssets';

/**
 * 320×144 高细节程序化像素舞台（640×288 画布下精确 2× 整数像素放大）：
 * 城乡 × 四季 × 气候带 × 14 类微领地 × 昼/夜 × 室内五章 + 环境微动效。
 * 全部由整数像素块与确定性伪随机合成，零外部图片资源、零版图图形。
 */

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export interface SceneOptions {
  urban: UrbanTier;
  month: number;
  climateZone: ClimateZone;
  indoor?: boolean;
  indoorChapter?: number;
  shelterLevel?: 0 | 1 | 2;
  seed?: number;
  /** 微领地：决定前景建筑与生态细节 */
  territory?: TerritoryId;
  /** 时段：决定天色、灯火与微光 */
  timeOfDay?: TimeOfDay;
  /** 动画时间戳（毫秒）；缺省或 0 时绘制确定性静态首帧 */
  timeMs?: number;
}

const WIDTH = 320;
const HEIGHT = 144;
/** 地平线 / 人行道上沿 */
const BASE_Y = 112;

export function seasonOfMonth(month: number): Season {
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

function makeRng(seed: number): () => number {
  let state = (seed || 1) >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

interface Palette {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  cloud: string;
  far: string;
  near: string;
  ground: string;
  groundDeep: string;
  groundLine: string;
  window: string;
  windowDim: string;
  lamp: string;
  wall: string;
  wallLight: string;
  wallDark: string;
  foliage: string;
  foliageLight: string;
  foliageDark: string;
}

function paletteOf(season: Season, zone: ClimateZone, night: boolean): Palette {
  const snowy = zone === 'severe-cold' || zone === 'cold-temperate';
  if (night) {
    switch (season) {
      case 'spring':
        return {
          skyTop: '#101924',
          skyMid: '#1B2835',
          skyBottom: '#2B3B47',
          cloud: '#243340',
          far: '#16212B',
          near: '#0F171F',
          ground: '#26292D',
          groundDeep: '#1D2024',
          groundLine: '#363A40',
          window: '#E9B872',
          windowDim: '#8E6D43',
          lamp: '#F2C57C',
          wall: '#2D353E',
          wallLight: '#39434E',
          wallDark: '#1C232A',
          foliage: '#24382B',
          foliageLight: '#314A38',
          foliageDark: '#17261D',
        };
      case 'summer':
        return {
          skyTop: '#0E1824',
          skyMid: '#1A2B3A',
          skyBottom: snowy ? '#2C3C48' : '#31444E',
          cloud: '#253844',
          far: '#15202A',
          near: '#0D151C',
          ground: '#272A2F',
          groundDeep: '#1E2126',
          groundLine: '#383C43',
          window: '#ECD07D',
          windowDim: '#8F7B48',
          lamp: '#F5D18B',
          wall: '#2F3841',
          wallLight: '#3C4752',
          wallDark: '#1D242C',
          foliage: '#1F372A',
          foliageLight: '#2E4C3A',
          foliageDark: '#14251C',
        };
      case 'autumn':
        return {
          skyTop: '#15141D',
          skyMid: '#23202B',
          skyBottom: '#352D35',
          cloud: '#2A2530',
          far: '#1B1922',
          near: '#121118',
          ground: '#282522',
          groundDeep: '#1E1C1A',
          groundLine: '#3A3530',
          window: '#E9B872',
          windowDim: '#916E42',
          lamp: '#EEBF75',
          wall: '#302D32',
          wallLight: '#3E3A40',
          wallDark: '#1D1B20',
          foliage: '#3B2F22',
          foliageLight: '#52402C',
          foliageDark: '#261E16',
        };
      default:
        return {
          skyTop: '#09111B',
          skyMid: '#14202D',
          skyBottom: snowy ? '#243543' : '#1E2C37',
          cloud: '#1D2C38',
          far: '#131C25',
          near: '#0B1118',
          ground: '#20242A',
          groundDeep: '#171B20',
          groundLine: '#313740',
          window: '#E9B872',
          windowDim: '#8A6B42',
          lamp: '#F0C580',
          wall: '#27313B',
          wallLight: '#34404C',
          wallDark: '#171E26',
          foliage: '#1E2C28',
          foliageLight: '#2B3D38',
          foliageDark: '#141E1B',
        };
    }
  }

  switch (season) {
    case 'spring':
      return {
        skyTop: '#566E84',
        skyMid: '#768EA1',
        skyBottom: '#A6B7C3',
        cloud: '#C5D0D6',
        far: '#4E5F6E',
        near: '#3B4956',
        ground: '#525356',
        groundDeep: '#434447',
        groundLine: '#686A6F',
        window: '#F4E5C6',
        windowDim: '#5B6B77',
        lamp: '#F6D89E',
        wall: '#796F64',
        wallLight: '#8B8175',
        wallDark: '#585047',
        foliage: '#436243',
        foliageLight: '#587A54',
        foliageDark: '#2F4730',
      };
    case 'summer':
      return {
        skyTop: '#5E8096',
        skyMid: '#85A2B3',
        skyBottom: '#BCCCD3',
        cloud: '#D8E1E3',
        far: '#546872',
        near: '#3E515A',
        ground: '#555658',
        groundDeep: '#454649',
        groundLine: '#6C6E72',
        window: '#F8E9C8',
        windowDim: '#596C76',
        lamp: '#F8DFA8',
        wall: '#807263',
        wallLight: '#938474',
        wallDark: '#5D5247',
        foliage: '#3B5E40',
        foliageLight: '#507853',
        foliageDark: '#29442D',
      };
    case 'autumn':
      return {
        skyTop: '#665D56',
        skyMid: '#887B6D',
        skyBottom: '#B5A48E',
        cloud: '#CEC1AE',
        far: '#594F45',
        near: '#413932',
        ground: '#514C46',
        groundDeep: '#413D38',
        groundLine: '#686158',
        window: '#F4DFB7',
        windowDim: '#5D564E',
        lamp: '#F2CF95',
        wall: '#766654',
        wallLight: '#897764',
        wallDark: '#55493B',
        foliage: '#7C5A34',
        foliageLight: '#9B7242',
        foliageDark: '#573E23',
      };
    default:
      return {
        skyTop: '#556778',
        skyMid: '#758797',
        skyBottom: snowy ? '#C2D0DA' : '#9AAAB7',
        cloud: '#CBD5DC',
        far: '#4B5B68',
        near: '#374450',
        ground: '#4E5358',
        groundDeep: '#3F4449',
        groundLine: '#646970',
        window: '#F2E4C6',
        windowDim: '#566470',
        lamp: '#F3D59D',
        wall: '#706A63',
        wallLight: '#827C74',
        wallDark: '#514C46',
        foliage: '#3D5047',
        foliageLight: '#4F665B',
        foliageDark: '#2B3A33',
      };
  }
}

function shadeLocal(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const num = Number.parseInt(clean, 16);
  if (Number.isNaN(num)) return hex;
  const channels = [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  const out = channels.map((v) => {
    const next = amount < 0 ? v * (1 + amount) : v + (255 - v) * amount;
    return Math.max(0, Math.min(255, Math.round(next)));
  });
  return `#${out.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function mixHex(a: string, b: string, t: number): string {
  const pa = Number.parseInt(a.replace('#', ''), 16);
  const pb = Number.parseInt(b.replace('#', ''), 16);
  if (Number.isNaN(pa) || Number.isNaN(pb)) return a;
  const ca = [(pa >> 16) & 255, (pa >> 8) & 255, pa & 255];
  const cb = [(pb >> 16) & 255, (pb >> 8) & 255, pb & 255];
  const out = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `#${out.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function fillRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  scale: number,
): void {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(
    Math.round(x) * scale,
    Math.round(y) * scale,
    Math.round(w) * scale,
    Math.round(h) * scale,
  );
}

function glow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  alpha: number,
  scale: number,
): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  fillRect(ctx, x, y, w, h, color, scale);
  ctx.restore();
}

/** 像素圆盘（用于自然圆形日月、庭院球灯与树冠团块，告别方形瓶状太阳） */
function pixelDisc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  scale: number,
): void {
  for (let dy = -radius; dy <= radius; dy += 1) {
    const span = Math.floor(Math.sqrt(radius * radius - dy * dy + 0.35));
    fillRect(ctx, cx - span, cy + dy, span * 2 + 1, 1, color, scale);
  }
}

/** 平底蓬松像素云朵 */
function drawPixelCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  color: string,
  shadowColor: string,
  scale: number,
  alpha: number,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  fillRect(ctx, x + 4, y + 3, w - 8, 3, color, scale);
  fillRect(ctx, x + Math.floor(w * 0.22), y + 1, Math.floor(w * 0.32), 3, color, scale);
  fillRect(ctx, x + Math.floor(w * 0.45), y, Math.floor(w * 0.28), 4, color, scale);
  fillRect(ctx, x + 2, y + 5, w - 4, 2, shadowColor, scale);
  ctx.restore();
}

/** 精致带窗台与高光的窗户单元 */
function drawWindowPane(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  lit: boolean,
  litColor: string,
  unlitColor: string,
  frameColor: string,
  sillColor: string,
  scale: number,
  mullion = true,
): void {
  fillRect(ctx, x, y, w, h, frameColor, scale);
  const glass = lit ? litColor : unlitColor;
  fillRect(ctx, x + 1, y + 1, w - 2, h - 2, glass, scale);
  if (lit) {
    fillRect(ctx, x + 1, y + 1, Math.max(1, Math.floor((w - 2) / 2)), 1, shadeLocal(litColor, 0.25), scale);
  } else {
    fillRect(ctx, x + 1, y + 1, 2, 1, shadeLocal(unlitColor, 0.16), scale);
  }
  if (mullion && w >= 7) {
    fillRect(ctx, x + Math.floor(w / 2), y + 1, 1, h - 2, frameColor, scale);
  }
  fillRect(ctx, x - 1, y + h, w + 2, 1, sillColor, scale);
}

/** 层次树冠（带树干分枝、暗部底叶、主叶冠与高光叶簇 + 微风轻摆） */
function drawLayeredTree(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  height: number,
  canopyRadius: number,
  palette: Palette,
  scale: number,
  sway = 0,
): void {
  const trunkTop = baseY - Math.floor(height * 0.58);
  fillRect(ctx, cx - 2, trunkTop, 4, baseY - trunkTop, '#4A3B2E', scale);
  fillRect(ctx, cx - 1, trunkTop, 1, baseY - trunkTop, '#5F4C3C', scale);
  // 树根小护围
  fillRect(ctx, cx - 5, baseY - 1, 10, 1, palette.groundLine, scale);

  const cy = baseY - height + canopyRadius;
  pixelDisc(ctx, cx + sway, cy + 2, canopyRadius, palette.foliageDark, scale);
  pixelDisc(ctx, cx - Math.floor(canopyRadius * 0.45) + sway, cy + 3, Math.floor(canopyRadius * 0.72), palette.foliage, scale);
  pixelDisc(ctx, cx + Math.floor(canopyRadius * 0.48) + sway, cy + 3, Math.floor(canopyRadius * 0.7), palette.foliage, scale);
  pixelDisc(ctx, cx + sway, cy, canopyRadius - 1, palette.foliage, scale);
  pixelDisc(ctx, cx - 2 + sway, cy - 2, Math.max(3, Math.floor(canopyRadius * 0.55)), palette.foliageLight, scale);
}

/* ================================================================== */
/* 天空、日月星云与远近天际线                                           */
/* ================================================================== */

function drawSkyAndCelestial(
  ctx: CanvasRenderingContext2D,
  season: Season,
  palette: Palette,
  scale: number,
  rng: () => number,
  night: boolean,
  timeMs: number,
): void {
  // 细腻 2px 像素渐变天幕 + 交界微抖动点阵
  for (let y = 0; y < BASE_Y; y += 2) {
    const t = y / BASE_Y;
    const color =
      t < 0.52
        ? mixHex(palette.skyTop, palette.skyMid, t / 0.52)
        : mixHex(palette.skyMid, palette.skyBottom, (t - 0.52) / 0.48);
    fillRect(ctx, 0, y, WIDTH, 2, color, scale);
  }
  // 地平线暖雾薄层
  glow(ctx, 0, BASE_Y - 22, WIDTH, 22, night ? palette.lamp : '#F5E6C8', night ? 0.04 : 0.08, scale);

  const pulse = timeMs > 0 ? Math.sin(timeMs / 1100) * 0.03 : 0;

  if (night) {
    // 闪烁星群
    for (let i = 0; i < 24; i += 1) {
      const sx = Math.floor(rng() * (WIDTH - 8)) + 4;
      const sy = Math.floor(rng() * 54) + 4;
      const twinkle = timeMs > 0 ? 0.45 + 0.35 * Math.sin(timeMs / 550 + i * 1.9) : 0.55;
      glow(ctx, sx, sy, 1, 1, '#E5EEF5', twinkle, scale);
      if (i % 6 === 0 && twinkle > 0.62) {
        glow(ctx, sx - 1, sy, 3, 1, '#E5EEF5', 0.18, scale);
        glow(ctx, sx, sy - 1, 1, 3, '#E5EEF5', 0.18, scale);
      }
    }
    // 像素弯月与银色月晕
    const mx = 248;
    const my = 22;
    ctx.save();
    ctx.globalAlpha = 0.09 + pulse;
    pixelDisc(ctx, mx, my, 15, '#DCE6EF', scale);
    ctx.globalAlpha = 0.14 + pulse;
    pixelDisc(ctx, mx, my, 10, '#DCE6EF', scale);
    ctx.restore();
    pixelDisc(ctx, mx, my, 6, '#E4ECF2', scale);
    pixelDisc(ctx, mx + 3, my - 1, 5, mixHex(palette.skyTop, palette.skyMid, 0.38), scale);
  } else {
    // 像素圆日（彻底告别旧版方块瓶子太阳）
    const sx = 246;
    const sy = 23;
    const sunCore = season === 'winter' ? '#EFEAD8' : '#F6E3AF';
    const sunHalo = season === 'winter' ? '#E8E0C8' : '#F2D28B';
    ctx.save();
    ctx.globalAlpha = 0.08 + pulse;
    pixelDisc(ctx, sx, sy, 19, sunHalo, scale);
    ctx.globalAlpha = 0.15 + pulse;
    pixelDisc(ctx, sx, sy, 12, sunHalo, scale);
    ctx.restore();
    pixelDisc(ctx, sx, sy, 6, sunCore, scale);
    pixelDisc(ctx, sx - 1, sy - 1, 3, '#FFF8E3', scale);
  }

  // 缓缓漂移的双层像素云
  const drift1 = timeMs > 0 ? Math.floor(timeMs / 320) : 0;
  const drift2 = timeMs > 0 ? Math.floor(timeMs / 480) : 0;
  const cloudShadow = mixHex(palette.cloud, palette.skyMid, 0.45);
  const clouds = [
    { base: 26, y: 16, w: 46, d: drift1, a: night ? 0.24 : 0.42 },
    { base: 138, y: 28, w: 58, d: drift2, a: night ? 0.2 : 0.36 },
    { base: 262, y: 36, w: 42, d: drift1, a: night ? 0.18 : 0.32 },
  ];
  for (const c of clouds) {
    const cx = ((c.base + c.d) % (WIDTH + 70)) - 35;
    drawPixelCloud(ctx, cx, c.y, c.w, palette.cloud, cloudShadow, scale, c.a);
  }
}

function drawSkyline(
  ctx: CanvasRenderingContext2D,
  opts: SceneOptions,
  palette: Palette,
  scale: number,
  rng: () => number,
  night: boolean,
  timeMs: number,
): void {
  if (opts.urban === 'rural-village') {
    // 乡村远山层峦剪影
    for (let x = 0; x < WIDTH; x += 2) {
      const ridge1 = 16 + Math.round(Math.sin(x * 0.025) * 7 + Math.cos(x * 0.06) * 3);
      const ridge2 = 10 + Math.round(Math.cos(x * 0.035 + 1.2) * 4);
      fillRect(ctx, x, BASE_Y - ridge1, 2, ridge1, palette.far, scale);
      fillRect(ctx, x, BASE_Y - ridge2, 2, ridge2, palette.near, scale);
    }
    return;
  }

  const dense =
    opts.urban === 'metro-core' ? 24 : opts.urban === 'suburban-old' ? 17 : 12;

  // 远景建筑天际线（含水箱、女儿墙、信号塔）
  for (let i = 0; i < dense; i += 1) {
    const w = 11 + Math.floor(rng() * 14);
    const h = 24 + Math.floor(rng() * 44);
    const x = Math.floor(i * (WIDTH / dense) + rng() * 4);
    fillRect(ctx, x, BASE_Y - h, w, h, palette.far, scale);
    // 楼顶水箱或阶梯机房
    if (i % 3 === 0 && w >= 14) {
      fillRect(ctx, x + 3, BASE_Y - h - 4, 6, 4, palette.far, scale);
    } else if (i % 5 === 1) {
      fillRect(ctx, x + Math.floor(w / 2), BASE_Y - h - 7, 1, 7, palette.far, scale);
      if (night && opts.urban === 'metro-core') {
        const blinkOn = timeMs <= 0 || Math.floor(timeMs / 900 + i) % 2 === 0;
        if (blinkOn) fillRect(ctx, x + Math.floor(w / 2), BASE_Y - h - 8, 1, 1, '#D25244', scale);
      }
    }
    // 远楼零星灯窗
    const cols = Math.max(1, Math.floor((w - 4) / 4));
    const rows = Math.max(1, Math.floor((h - 8) / 5));
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (rng() > (night ? 0.34 : 0.1)) continue;
        fillRect(
          ctx,
          x + 2 + c * 4,
          BASE_Y - h + 4 + r * 5,
          2,
          2,
          rng() > 0.35 ? palette.window : palette.windowDim,
          scale,
        );
      }
    }
  }

  // 中景低矮建筑与林冠过渡带
  const midCount = Math.max(6, Math.floor(dense * 0.65));
  for (let i = 0; i < midCount; i += 1) {
    const w = 16 + Math.floor(rng() * 18);
    const h = 12 + Math.floor(rng() * 24);
    const x = Math.floor(rng() * (WIDTH - w));
    fillRect(ctx, x, BASE_Y - h, w, h, palette.near, scale);
    if (opts.urban === 'county-town' && i % 2 === 0) {
      fillRect(ctx, x + 2, BASE_Y - h - 2, w - 4, 2, palette.near, scale);
    }
  }
}

/* ================================================================== */
/* 14 类微领地高细节前景                                                */
/* ================================================================== */

/** 1. 老式居民小区：六层砖混老楼 + 阳台花盆晾衣 + 防盗窗 + 空调外机 + 单元门暖灯与信报箱 */
function drawOldCompound(
  ctx: CanvasRenderingContext2D,
  palette: Palette,
  scale: number,
  rng: () => number,
  night: boolean,
  timeMs: number,
): void {
  const blocks = [
    { x: 10, w: 106, h: 86 },
    { x: 198, w: 110, h: 82 },
  ];
  blocks.forEach((b, bIdx) => {
    const top = BASE_Y - b.h;
    fillRect(ctx, b.x, top, b.w, b.h, palette.wall, scale);
    // 屋檐压顶线与侧面阴影
    fillRect(ctx, b.x - 2, top - 2, b.w + 4, 3, palette.wallDark, scale);
    fillRect(ctx, b.x, top + 1, b.w, 1, palette.wallLight, scale);
    fillRect(ctx, b.x + b.w - 4, top, 4, b.h, palette.wallDark, scale);

    for (let row = 0; row < 5; row += 1) {
      // 楼层腰线
      fillRect(ctx, b.x, top + 16 + row * 14, b.w - 4, 1, shadeLocal(palette.wall, -0.12), scale);
      for (let col = 0; col < 4; col += 1) {
        const wx = b.x + 7 + col * 24;
        const wy = top + 6 + row * 14;
        const baseLit = night ? rng() > 0.44 : rng() > 0.82;
        const tvFlicker =
          night && timeMs > 0 && row === 2 && col === 1 && bIdx === 0
            ? Math.floor(timeMs / 380) % 3 === 0
            : false;
        const litColor = tvFlicker ? '#9AC6D8' : palette.window;
        drawWindowPane(
          ctx,
          wx,
          wy,
          14,
          9,
          baseLit || tvFlicker,
          litColor,
          palette.windowDim,
          palette.wallDark,
          palette.wallLight,
          scale,
        );
        // 老式防盗网横格与窗台小花盆
        fillRect(ctx, wx - 1, wy + 6, 16, 1, palette.wallDark, scale);
        if ((row + col + bIdx) % 3 === 0) {
          fillRect(ctx, wx + 2, wy + 8, 3, 2, '#8A4F3C', scale);
          fillRect(ctx, wx + 2, wy + 6, 3, 2, palette.foliageLight, scale);
        }
        // 空调外机
        if ((row + col) % 4 === 1 && row < 4) {
          fillRect(ctx, wx + 15, wy + 3, 6, 5, '#687078', scale);
          pixelDisc(ctx, wx + 17, wy + 5, 1, '#32383E', scale);
        }
      }
    }
  });

  // 左侧老楼单元防盗铁门、雨搭与暖光门灯、邮政绿信报箱
  fillRect(ctx, 118, BASE_Y - 38, 26, 38, palette.wallDark, scale);
  fillRect(ctx, 114, BASE_Y - 40, 34, 3, '#4B535C', scale);
  fillRect(ctx, 122, BASE_Y - 32, 18, 32, night ? '#3E2F21' : '#35322E', scale);
  fillRect(ctx, 125, BASE_Y - 29, 12, 8, night ? palette.window : palette.windowDim, scale);
  // 绿信报箱与公告黑板
  fillRect(ctx, 74, BASE_Y - 22, 14, 10, '#365446', scale);
  fillRect(ctx, 75, BASE_Y - 21, 12, 8, '#283E34', scale);
  // 保温暖气管与绿化灌木
  fillRect(ctx, 0, BASE_Y - 14, 34, 3, '#6F6153', scale);
  fillRect(ctx, 32, BASE_Y - 14, 3, 14, '#6F6153', scale);
  drawLayeredTree(ctx, 186, BASE_Y, 46, 14, palette, scale, timeMs > 0 ? Math.round(Math.sin(timeMs / 1300)) : 0);

  // 阳台轻晃晾晒衣物
  const sway = timeMs > 0 && Math.floor(timeMs / 800) % 2 === 0 ? 1 : 0;
  fillRect(ctx, 214, BASE_Y - 46, 18, 1, '#4A4E54', scale);
  fillRect(ctx, 216 + sway, BASE_Y - 45, 5, 7, '#A85C52', scale);
  fillRect(ctx, 224 + sway, BASE_Y - 45, 5, 6, '#5D7A8C', scale);

  if (night) {
    fillRect(ctx, 129, BASE_Y - 37, 4, 2, palette.lamp, scale);
    glow(ctx, 114, BASE_Y - 42, 34, 38, palette.lamp, 0.14, scale);
  }
}

/** 2. 菜市场后巷：红蓝条纹遮雨棚 + 瓷砖肉菜案台 + 摇曳红罩吊灯 + 泡沫水产箱与排水篦子 */
function drawWetMarket(
  ctx: CanvasRenderingContext2D,
  palette: Palette,
  scale: number,
  rng: () => number,
  night: boolean,
  timeMs: number,
): void {
  // 后巷砖墙底背景
  fillRect(ctx, 4, 34, 312, 78, shadeLocal(palette.wallDark, -0.1), scale);

  for (let i = 0; i < 5; i += 1) {
    const x = 8 + i * 62;
    const mainAwning = i % 2 === 0 ? '#8E4A43' : '#3B5C74';
    const stripeAwning = i % 2 === 0 ? '#C9B59C' : '#B7C6CE';
    // 条纹斜坡雨棚与荷叶垂边
    for (let s = 0; s < 7; s += 1) {
      fillRect(ctx, x + s * 8, 40, 8, 10, s % 2 === 0 ? mainAwning : stripeAwning, scale);
      fillRect(ctx, x + s * 8 + 1, 50, 6, 2, shadeLocal(mainAwning, -0.28), scale);
    }
    // 铁管立柱
    fillRect(ctx, x + 2, 52, 2, 60, '#464E56', scale);
    fillRect(ctx, x + 52, 52, 2, 60, '#464E56', scale);

    // 留出正中巷口通道（i === 2 为卷帘半掩过道，便于动物站位）
    if (i === 2) {
      fillRect(ctx, x + 8, 56, 40, 56, '#1B2026', scale);
      for (let r = 0; r < 10; r += 1) {
        fillRect(ctx, x + 8, 56 + r * 3, 40, 2, r % 2 === 0 ? '#3E464E' : '#30373E', scale);
      }
      continue;
    }

    // 瓷砖摊位台与案板
    fillRect(ctx, x + 6, 78, 44, 22, '#6E757A', scale);
    fillRect(ctx, x + 6, 76, 44, 3, '#9BA2A6', scale);
    for (let tx = 0; tx < 8; tx += 1) {
      fillRect(ctx, x + 8 + tx * 5, 80, 4, 8, '#5B6368', scale);
    }
    // 泡沫鱼箱 + 塑料周转菜筐
    const foamX = x + 8 + (i % 2) * 20;
    fillRect(ctx, foamX, 98, 15, 14, night ? '#8E99A2' : '#D5DDE2', scale);
    fillRect(ctx, foamX, 100, 15, 2, '#4A6E82', scale);
    const crateX = x + 26 - (i % 2) * 14;
    fillRect(ctx, crateX, 101, 14, 11, rng() > 0.5 ? '#3B6252' : '#855E3B', scale);
    fillRect(ctx, crateX + 2, 103, 10, 2, palette.wallDark, scale);
  }

  // 市场生鲜红罩吊灯（随微风轻晃与暖光呼吸）
  const lampSway = timeMs > 0 ? Math.round(Math.sin(timeMs / 700)) : 0;
  for (let i = 0; i < 6; i += 1) {
    const lx = 26 + i * 52 + (i % 2 === 0 ? lampSway : 0);
    fillRect(ctx, lx, 30, 1, 16, '#2A2F35', scale);
    fillRect(ctx, lx - 3, 45, 7, 3, '#A2433A', scale);
    fillRect(ctx, lx - 1, 48, 3, 2, night ? palette.lamp : '#D8C79E', scale);
    if (night) {
      const flicker = timeMs > 0 && i === 3 && Math.floor(timeMs / 250) % 7 === 0 ? 0.04 : 0.11;
      glow(ctx, lx - 12, 42, 25, 24, palette.lamp, flicker, scale);
    }
  }

  // 地面铸铁排水沟篦子
  for (let gx = 20; gx < 300; gx += 76) {
    fillRect(ctx, gx, BASE_Y + 3, 22, 4, '#23282D', scale);
    for (let slot = 0; slot < 5; slot += 1) {
      fillRect(ctx, gx + 2 + slot * 4, BASE_Y + 4, 2, 2, '#4A5158', scale);
    }
  }
}

/** 3. 商业街 / 外卖餐饮带：24h 三色灯箱便利店 + 店内货架冷柜 + 外卖保温箱电动车 + 餐饮雨棚与路灯 */
function drawCommercialStreet(
  ctx: CanvasRenderingContext2D,
  palette: Palette,
  scale: number,
  _rng: () => number,
  night: boolean,
  timeMs: number,
): void {
  // 左侧 24h 便利店外墙与发光三色门头
  fillRect(ctx, 6, 42, 124, 70, palette.wall, scale);
  fillRect(ctx, 4, 40, 128, 3, palette.wallDark, scale);
  // 便利店标志性暖白+琥珀+青绿三色横招灯箱
  fillRect(ctx, 8, 45, 120, 11, night ? '#F2EAD4' : '#DCE2E4', scale);
  fillRect(ctx, 8, 46, 120, 3, '#D47B3E', scale);
  fillRect(ctx, 8, 52, 120, 3, '#3D8A78', scale);
  // 落地玻璃橱窗与店内货架、饮料冰柜
  fillRect(ctx, 14, 60, 108, 52, '#2B333A', scale);
  fillRect(ctx, 16, 62, 74, 46, night ? '#F4ECD0' : '#CFD8DC', scale);
  fillRect(ctx, 94, 62, 26, 50, night ? '#E5DEC2' : '#BCC7CC', scale); // 玻璃自动门
  // 店内商品货架像素剪影
  for (let shelf = 0; shelf < 3; shelf += 1) {
    const sx = 22 + shelf * 22;
    fillRect(ctx, sx, 72, 16, 32, night ? '#C9BE9C' : '#9EABB2', scale);
    fillRect(ctx, sx + 2, 75, 12, 3, '#C76A4B', scale);
    fillRect(ctx, sx + 2, 82, 12, 3, '#4E867B', scale);
    fillRect(ctx, sx + 2, 89, 12, 3, '#C99B49', scale);
  }
  if (night) {
    const hum = timeMs > 0 ? 0.13 + 0.02 * Math.sin(timeMs / 600) : 0.14;
    glow(ctx, 4, 44, 128, 72, '#F6EFD2', hum, scale);
    // 地面便利店暖光投射梯形
    glow(ctx, 12, BASE_Y, 114, 12, '#F6EFD2', 0.15, scale);
  }

  // 右侧夜间面馆/茶饮铺与遮阳棚、立式菜单牌
  fillRect(ctx, 198, 48, 114, 64, palette.wallDark, scale);
  fillRect(ctx, 202, 52, 106, 60, shadeLocal(palette.wall, -0.08), scale);
  fillRect(ctx, 200, 62, 110, 8, '#7A3E38', scale);
  fillRect(ctx, 200, 70, 110, 2, '#582B27', scale);
  drawWindowPane(
    ctx,
    212,
    76,
    46,
    24,
    night,
    palette.window,
    palette.windowDim,
    palette.wallDark,
    palette.wallLight,
    scale,
  );
  // 店门暖帘（日式/中式布帘分片）
  for (let c = 0; c < 3; c += 1) {
    fillRect(ctx, 268 + c * 10, 76, 8, 14, '#9E4B3B', scale);
  }
  fillRect(ctx, 268, 90, 28, 22, night ? '#3E2E22' : '#2D2722', scale);
  // 街边 A 字小黑板菜单牌
  fillRect(ctx, 192, 99, 9, 13, '#4A3B2E', scale);
  fillRect(ctx, 193, 101, 7, 8, '#23282C', scale);

  // 停靠的外卖电动车（带后置方保温配送箱！）
  const bx = 136;
  fillRect(ctx, bx + 4, 102, 16, 6, '#343C44', scale);
  fillRect(ctx, bx + 16, 95, 3, 9, '#46505A', scale);
  fillRect(ctx, bx + 2, 94, 9, 8, '#D49A3E', scale); // 外卖保温箱
  pixelDisc(ctx, bx + 5, 109, 3, '#1E2328', scale);
  pixelDisc(ctx, bx + 19, 109, 3, '#1E2328', scale);
  if (night && (timeMs <= 0 || Math.floor(timeMs / 650) % 2 === 0)) {
    fillRect(ctx, bx + 20, 97, 2, 1, '#E28A3B', scale);
  }

  // 鹅颈弯臂街道路灯 + 斑马线
  fillRect(ctx, 182, 34, 3, 78, '#464F57', scale);
  fillRect(ctx, 170, 32, 15, 3, '#464F57', scale);
  fillRect(ctx, 170, 35, 8, 2, night ? palette.lamp : '#9DA6AD', scale);
  if (night) glow(ctx, 156, 34, 36, 42, palette.lamp, 0.13, scale);

  for (let i = 0; i < 8; i += 1) {
    fillRect(ctx, 12 + i * 39, 128, 18, 5, palette.groundLine, scale);
  }
}

/** 4. 高校园区：钟楼红砖教学楼 + 拱门门廊 + 四株法国梧桐 + 校园公告栏与爱心木屋投喂点 */
function drawCampus(
  ctx: CanvasRenderingContext2D,
  palette: Palette,
  scale: number,
  rng: () => number,
  night: boolean,
  timeMs: number,
): void {
  const brick = night ? '#3F2D2B' : '#7E544A';
  const stone = night ? '#3B4148' : '#9BA09E';

  // 对称学院派红砖主楼 + 中央钟楼山墙
  fillRect(ctx, 36, 38, 248, 74, brick, scale);
  fillRect(ctx, 34, 35, 252, 4, stone, scale);
  fillRect(ctx, 36, 98, 248, 14, stone, scale);
  // 中央凸出钟楼山墙与圆形像素校钟
  fillRect(ctx, 134, 24, 52, 88, shadeLocal(brick, 0.06), scale);
  fillRect(ctx, 130, 22, 60, 3, stone, scale);
  fillRect(ctx, 140, 18, 40, 4, stone, scale);
  fillRect(ctx, 150, 15, 20, 3, stone, scale);
  pixelDisc(ctx, 160, 31, 6, night ? '#E8DEC3' : '#EFECE2', scale);
  fillRect(ctx, 160, 27, 1, 5, '#2A2E33', scale);
  fillRect(ctx, 160, 31, 4, 1, '#2A2E33', scale);

  // 中央三联拱门门廊
  for (const ax of [142, 156, 170]) {
    fillRect(ctx, ax, 88, 9, 24, night ? '#26201C' : '#3A3532', scale);
    if (night) fillRect(ctx, ax + 2, 90, 5, 6, palette.windowDim, scale);
  }

  // 两翼教学楼多格长窗
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      if (col === 3 || col === 4) continue;
      const wx = 46 + col * 29;
      const wy = 45 + row * 17;
      const lit = night ? rng() > 0.48 : rng() > 0.85;
      drawWindowPane(ctx, wx, wy, 16, 11, lit, palette.window, palette.windowDim, stone, stone, scale);
    }
  }

  // 梧桐林荫大道（微风轻拂树冠与飘落梧桐叶）
  const sway = timeMs > 0 ? Math.round(Math.sin(timeMs / 1200)) : 0;
  for (const tx of [22, 96, 224, 298]) {
    drawLayeredTree(ctx, tx, BASE_Y, 58, 17, palette, scale, sway);
  }

  // 学生自发搭建的防雨小木屋投喂站 + 双色猫粮水碗
  fillRect(ctx, 108, 96, 24, 16, '#6E553D', scale);
  fillRect(ctx, 105, 93, 30, 3, '#884B3E', scale);
  fillRect(ctx, 109, 90, 22, 3, '#9B5849', scale);
  fillRect(ctx, 115, 101, 10, 11, '#271E16', scale);
  // 食碗与水碗
  fillRect(ctx, 134, 109, 6, 3, '#D49B4B', scale);
  fillRect(ctx, 142, 109, 6, 3, '#5C93B0', scale);

  // 校园球形路灯
  fillRect(ctx, 258, 60, 2, 52, '#3D454D', scale);
  pixelDisc(ctx, 259, 57, 4, night ? palette.lamp : '#E2DED2', scale);
  if (night) glow(ctx, 243, 46, 32, 34, palette.lamp, 0.13, scale);
}

/** 5. 城郊工业园 / 物流厂区：锯齿天窗铁皮厂房 + 烟囱 + 月台黄黑防撞卷帘门 + 托盘油桶 + 厢式大货车 */
function drawIndustrialYard(
  ctx: CanvasRenderingContext2D,
  palette: Palette,
  scale: number,
  rng: () => number,
  night: boolean,
  timeMs: number,
): void {
  // 远处工业高烟囱与微弱白烟
  fillRect(ctx, 168, 22, 10, 90, night ? '#2C333A' : '#5E646B', scale);
  fillRect(ctx, 167, 26, 12, 3, '#9E473B', scale);
  fillRect(ctx, 167, 33, 12, 3, '#D2CFC6', scale);
  const puff = timeMs > 0 ? Math.floor(timeMs / 420) % 10 : 2;
  glow(ctx, 170 + Math.floor(puff / 2), 14 - Math.floor(puff / 2), 9, 4, '#C8D0D4', 0.22, scale);

  // 锯齿状彩钢瓦厂房与采光带
  for (let i = 0; i < 5; i += 1) {
    const x = 6 + i * 34;
    const top = 46 + (i % 2) * 8;
    const bodyColor = i % 2 === 0 ? '#4B5760' : '#414D56';
    fillRect(ctx, x, top, 34, BASE_Y - top, bodyColor, scale);
    fillRect(ctx, x, top, 34, 3, '#63717B', scale);
    // 彩钢竖向压纹与高窗
    for (let rib = 4; rib < 32; rib += 6) {
      fillRect(ctx, x + rib, top + 3, 1, BASE_Y - top - 3, shadeLocal(bodyColor, -0.14), scale);
    }
    fillRect(ctx, x + 5, top + 8, 24, 6, night ? '#6D8591' : '#8BA0AC', scale);
  }

  // 装卸月台卷帘门与黄黑警示立柱
  fillRect(ctx, 32, 74, 52, 38, '#2F373E', scale);
  for (let r = 0; r < 11; r += 1) {
    fillRect(ctx, 35, 76 + r * 3, 46, 2, r % 2 === 0 ? '#4A545D' : '#3B444C', scale);
  }
  for (let s = 0; s < 6; s += 1) {
    const c = s % 2 === 0 ? '#C99B3B' : '#1E2226';
    fillRect(ctx, 32, 86 + s * 4, 3, 4, c, scale);
    fillRect(ctx, 81, 86 + s * 4, 3, 4, c, scale);
  }

  // 木托盘与蓝色铁皮桶
  fillRect(ctx, 94, 106, 22, 6, '#7A5E42', scale);
  fillRect(ctx, 118, 94, 11, 18, '#365A78', scale);
  fillRect(ctx, 118, 99, 11, 2, '#517A9C', scale);

  // 右侧停靠大型厢式物流货车
  fillRect(ctx, 194, 58, 86, 46, night ? '#515A63' : '#7B848D', scale);
  fillRect(ctx, 194, 58, 86, 4, night ? '#68737E' : '#96A0A8', scale);
  for (let rib = 12; rib < 80; rib += 14) {
    fillRect(ctx, 194 + rib, 62, 1, 40, night ? '#3F474F' : '#656E77', scale);
  }
  // 货车驾驶室与车窗、车轮
  fillRect(ctx, 280, 72, 28, 32, night ? '#3E4954' : '#5B6A78', scale);
  fillRect(ctx, 288, 76, 17, 11, night ? '#26333E' : '#8BA4B5', scale);
  fillRect(ctx, 305, 94, 3, 5, night ? palette.lamp : '#E8DEC0', scale);
  fillRect(ctx, 194, 104, 114, 3, '#252A30', scale);
  pixelDisc(ctx, 212, 108, 5, '#1D2126', scale);
  pixelDisc(ctx, 226, 108, 5, '#1D2126', scale);
  pixelDisc(ctx, 292, 108, 5, '#1D2126', scale);
  pixelDisc(ctx, 212, 108, 2, '#5B636B', scale);
  pixelDisc(ctx, 292, 108, 2, '#5B636B', scale);

  // 月台警示红灯脉冲闪烁
  const beaconOn = timeMs <= 0 || Math.floor(timeMs / 520) % 2 === 0;
  fillRect(ctx, 86, 70, 4, 3, beaconOn ? '#D94E3F' : '#6E2A23', scale);
  if (night && beaconOn) {
    glow(ctx, 76, 62, 24, 20, '#D94E3F', 0.14, scale);
  }

  // 地面机油斑
  for (let i = 0; i < 6; i += 1) {
    fillRect(ctx, 20 + Math.floor(rng() * 260), 118 + Math.floor(rng() * 18), 8 + Math.floor(rng() * 8), 2, '#202428', scale);
  }
}

/** 6. 河岸绿化带与高架桥底：高架防撞栏与驶过车灯 + 巨型混凝土拱墩 + 波光河水 + 摇曳芦苇与钓桶 */
function drawRiverbankBridge(
  ctx: CanvasRenderingContext2D,
  palette: Palette,
  scale: number,
  rng: () => number,
  night: boolean,
  timeMs: number,
): void {
  // 高架桥上桥面护栏与桥上路灯
  for (let i = 0; i < 4; i += 1) {
    const lx = 38 + i * 82;
    fillRect(ctx, lx, 8, 2, 12, '#4A535C', scale);
    fillRect(ctx, lx - 3, 7, 8, 2, night ? palette.lamp : '#8B949C', scale);
    if (night) glow(ctx, lx - 12, 6, 26, 20, palette.lamp, 0.11, scale);
  }

  // 桥面上缓缓驶过的远车灯光轨迹
  const carX = timeMs > 0 ? ((Math.floor(timeMs / 45) % 380) - 40) : 196;
  fillRect(ctx, carX, 16, 14, 4, night ? '#262F38' : '#4E5B66', scale);
  fillRect(ctx, carX + 13, 17, 4, 2, '#F6E3B4', scale);
  fillRect(ctx, carX - 2, 17, 2, 2, '#D24F40', scale);
  if (night) glow(ctx, carX + 14, 15, 18, 6, '#F6E3B4', 0.18, scale);

  // 横贯高架混凝土箱梁
  fillRect(ctx, 0, 20, WIDTH, 14, '#3F4851', scale);
  fillRect(ctx, 0, 20, WIDTH, 2, '#56616B', scale);
  fillRect(ctx, 0, 34, WIDTH, 4, '#2B333B', scale);
  for (let seam = 32; seam < WIDTH; seam += 64) {
    fillRect(ctx, seam, 20, 1, 18, '#283038', scale);
  }

  // 桥墩与拱洞纵深阴影（刻意错开中心动物站位 x=160）
  for (const px of [28, 114, 200, 286]) {
    fillRect(ctx, px - 10, 38, 20, 62, '#343D46', scale);
    fillRect(ctx, px - 10, 38, 3, 62, '#45505A', scale);
    fillRect(ctx, px - 14, 92, 28, 8, '#2A323A', scale);
  }

  // 宽阔河面与动态微波粼粼反光
  fillRect(ctx, 0, 96, WIDTH, 16, night ? '#172936' : '#3B5868', scale);
  fillRect(ctx, 0, 96, WIDTH, 2, night ? '#233A4B' : '#537384', scale);
  const wavePhase = timeMs > 0 ? Math.floor(timeMs / 280) : 0;
  for (let i = 0; i < 22; i += 1) {
    const wx = (Math.floor(rng() * WIDTH) + (i % 2 === 0 ? wavePhase : -wavePhase) + WIDTH) % WIDTH;
    const wy = 99 + (i % 4) * 3;
    const ww = 6 + (i % 5) * 3;
    fillRect(ctx, wx, wy, ww, 1, night ? '#3A5F73' : '#7DA2B3', scale);
  }
  if (night) {
    // 桥灯在河面的金色碎影
    for (let i = 0; i < 4; i += 1) {
      const rx = 36 + i * 82 + ((wavePhase + i) % 3) - 1;
      glow(ctx, rx, 100, 6, 9, palette.lamp, 0.16, scale);
    }
  }

  // 河岸乱石护坡、夜钓蓝桶与随风摇曳芦苇荡
  const reedSway = timeMs > 0 ? Math.round(Math.sin(timeMs / 850)) : 0;
  for (let i = 0; i < 16; i += 1) {
    const rx = 8 + i * 20;
    if (rx > 136 && rx < 184) continue;
    fillRect(ctx, rx, 88, 1, 24, night ? '#374832' : '#687844', scale);
    fillRect(ctx, rx + 2 + reedSway, 85, 1, 27, night ? '#41543A' : '#788950', scale);
    fillRect(ctx, rx + 1 + reedSway, 82, 3, 4, night ? '#69624E' : '#B5A882', scale);
  }
  // 钓鱼佬留下的塑料鱼桶与小马扎
  fillRect(ctx, 244, 103, 9, 9, '#3A6280', scale);
  fillRect(ctx, 244, 103, 9, 1, '#6C94B2', scale);
  fillRect(ctx, 256, 106, 8, 6, '#5A4A3A', scale);
}

/** 7. 县城老街巷：青瓦坡顶老铺 + 早餐铺竹蒸笼升腾白雾 + 水泥线杆斜拉线 + 晾衣竹竿 */
function drawTownAlley(
  ctx: CanvasRenderingContext2D,
  palette: Palette,
  scale: number,
  _rng: () => number,
  night: boolean,
  timeMs: number,
): void {
  const houses = [
    { x: 6, w: 74, h: 48 },
    { x: 84, w: 68, h: 42 },
    { x: 174, w: 72, h: 46 },
    { x: 250, w: 64, h: 40 },
  ];
  houses.forEach((h, idx) => {
    const top = BASE_Y - h.h;
    fillRect(ctx, h.x, top, h.w, h.h, idx % 2 === 0 ? palette.wall : shadeLocal(palette.wall, -0.07), scale);
    // 层叠青瓦斜坡屋顶与滴水檐
    fillRect(ctx, h.x - 4, top - 4, h.w + 8, 4, '#473D35', scale);
    fillRect(ctx, h.x, top - 8, h.w, 4, '#564A40', scale);
    fillRect(ctx, h.x + 6, top - 11, h.w - 12, 3, '#63564B', scale);
    for (let tx = h.x - 2; tx < h.x + h.w + 2; tx += 4) {
      fillRect(ctx, tx, top - 4, 2, 4, '#3A322B', scale);
    }

    // 木门与木格花窗
    fillRect(ctx, h.x + 10, BASE_Y - 26, 18, 26, palette.wallDark, scale);
    fillRect(ctx, h.x + 19, BASE_Y - 26, 1, 26, '#1E1915', scale);
    const lit = night ? idx !== 3 : idx === 0;
    drawWindowPane(
      ctx,
      h.x + h.w - 28,
      top + 12,
      18,
      13,
      lit,
      palette.window,
      palette.windowDim,
      palette.wallDark,
      palette.wallLight,
      scale,
    );
    if (night && lit) {
      glow(ctx, h.x + h.w - 34, top + 8, 30, 24, palette.lamp, 0.09, scale);
    }
  });

  // 左铺门前早餐摊：叠放竹蒸笼 + 袅袅上升热蒸汽动效！
  for (let tier = 0; tier < 4; tier += 1) {
    fillRect(ctx, 34, 96 - tier * 4, 14, 3, '#B28C5A', scale);
    fillRect(ctx, 34, 99 - tier * 4, 14, 1, '#7D5F3A', scale);
  }
  fillRect(ctx, 32, 100, 18, 12, '#5C4F43', scale);
  const steamStep = timeMs > 0 ? Math.floor(timeMs / 240) : 0;
  for (let s = 0; s < 5; s += 1) {
    const progress = (steamStep + s * 3) % 15;
    const sy = 80 - progress;
    const sx = 38 + ((s + Math.floor(progress / 4)) % 3) * 2;
    const alpha = Math.max(0.08, (1 - progress / 15) * (night ? 0.28 : 0.48));
    glow(ctx, sx, sy, 4, 2, '#E6ECEC', alpha, scale);
  }

  // 水泥电线杆、变压器横担与垂弧架空电线
  fillRect(ctx, 158, 16, 4, 96, '#434B52', scale);
  fillRect(ctx, 148, 24, 24, 2, '#434B52', scale);
  fillRect(ctx, 150, 30, 20, 2, '#434B52', scale);
  ctx.save();
  ctx.strokeStyle = '#2B3137';
  ctx.lineWidth = Math.max(1, scale);
  ctx.beginPath();
  ctx.moveTo(0, 22 * scale);
  ctx.quadraticCurveTo(80 * scale, 32 * scale, 158 * scale, 25 * scale);
  ctx.quadraticCurveTo(238 * scale, 33 * scale, WIDTH * scale, 21 * scale);
  ctx.stroke();
  ctx.restore();

  // 巷间晾衣绳与轻晃衣衫
  const sway = timeMs > 0 && Math.floor(timeMs / 780) % 2 === 0 ? 1 : 0;
  fillRect(ctx, 96, 66, 62, 1, '#585047', scale);
  for (let i = 0; i < 4; i += 1) {
    fillRect(ctx, 104 + i * 13 + sway, 67, 8, 10, i % 2 === 0 ? '#8C6252' : '#566E7A', scale);
  }
}

/** 8. 村落与田野：土坯青瓦农舍 + 红春联木门 + 袅袅炊烟 + 圆顶稻草垛 + 田垄木篱与夏夜萤火虫 */
function drawRuralField(
  ctx: CanvasRenderingContext2D,
  palette: Palette,
  scale: number,
  rng: () => number,
  night: boolean,
  timeMs: number,
): void {
  // 远村白杨树林带
  for (let i = 0; i < 9; i += 1) {
    const tx = 14 + i * 36;
    fillRect(ctx, tx, 66, 3, 46, '#3F3A30', scale);
    pixelDisc(ctx, tx + 1, 62, 8, palette.foliageDark, scale);
    pixelDisc(ctx, tx + 1, 56, 6, palette.foliage, scale);
  }

  // 农家土坯青瓦院屋 + 砖烟囱炊烟
  fillRect(ctx, 16, 68, 92, 44, night ? '#4F4336' : '#7D6A54', scale);
  fillRect(ctx, 10, 62, 104, 6, '#483E35', scale);
  fillRect(ctx, 18, 57, 88, 5, '#594D42', scale);
  fillRect(ctx, 28, 54, 68, 3, '#685A4D', scale);
  // 烟囱与袅袅炊烟
  fillRect(ctx, 88, 44, 8, 14, '#5E4B3E', scale);
  const smokeTick = timeMs > 0 ? Math.floor(timeMs / 320) : 0;
  for (let k = 0; k < 5; k += 1) {
    const step = (smokeTick + k * 3) % 15;
    glow(
      ctx,
      90 + Math.floor(step * 0.7),
      41 - step,
      5 + Math.floor(step / 4),
      3,
      '#CFD6D8',
      Math.max(0.06, (1 - step / 15) * (night ? 0.22 : 0.38)),
      scale,
    );
  }

  // 贴着褪色红春联的农家木门 + 暖黄纸窗 + 檐下挂玉米串
  fillRect(ctx, 32, 84, 22, 28, '#3A2E24', scale);
  fillRect(ctx, 30, 86, 2, 16, '#9B3E34', scale); // 左春联
  fillRect(ctx, 54, 86, 2, 16, '#9B3E34', scale); // 右春联
  fillRect(ctx, 36, 82, 14, 2, '#9B3E34', scale); // 横批
  drawWindowPane(ctx, 68, 80, 24, 15, true, palette.window, palette.windowDim, '#3A2E24', '#5C4D3E', scale);
  if (night) glow(ctx, 60, 74, 40, 28, palette.lamp, 0.12, scale);
  // 檐下金黄玉米串
  fillRect(ctx, 62, 69, 2, 9, '#C99846', scale);
  fillRect(ctx, 98, 69, 2, 8, '#C99846', scale);

  // 夯土矮院墙与木栅栏
  fillRect(ctx, 108, 92, 34, 20, night ? '#443A2E' : '#6A5946', scale);
  fillRect(ctx, 108, 90, 34, 3, '#53473B', scale);

  // 右侧两座饱满金黄圆顶稻草垛
  const stacks = [
    { x: 214, w: 38, h: 30 },
    { x: 262, w: 44, h: 36 },
  ];
  for (const st of stacks) {
    const hayBase = night ? '#5E4F33' : '#A98F55';
    const hayLight = night ? '#705F3E' : '#C2A665';
    fillRect(ctx, st.x, BASE_Y - st.h + 10, st.w, st.h - 10, hayBase, scale);
    fillRect(ctx, st.x + 4, BASE_Y - st.h + 4, st.w - 8, 8, hayLight, scale);
    fillRect(ctx, st.x + 10, BASE_Y - st.h, st.w - 20, 5, hayLight, scale);
    fillRect(ctx, st.x + 2, BASE_Y - 4, st.w - 4, 4, shadeLocal(hayBase, -0.22), scale);
  }

  // 夏秋之夜田野漂浮萤火虫微光
  if (night) {
    for (let f = 0; f < 6; f += 1) {
      const fx = 140 + f * 28 + (timeMs > 0 ? Math.round(Math.sin(timeMs / 600 + f) * 3) : 0);
      const fy = 86 + (f % 3) * 7 + (timeMs > 0 ? Math.round(Math.cos(timeMs / 500 + f) * 2) : 0);
      const fa = timeMs > 0 ? 0.35 + 0.45 * Math.abs(Math.sin(timeMs / 480 + f * 1.3)) : 0.65;
      glow(ctx, fx, fy, 2, 2, '#D8E87A', fa, scale);
    }
  } else {
    rng();
  }
}

/** 9. 城市公园 / 湖畔树林：青石湖栏 + 湖心亭飞檐 + 涟漪荷叶湖面 + 随风轻摆垂柳 + 木长椅与庭院球灯 */
function drawCityPark(
  ctx: CanvasRenderingContext2D,
  palette: Palette,
  scale: number,
  _rng: () => number,
  night: boolean,
  timeMs: number,
): void {
  // 远岸湖心亭飞檐剪影
  fillRect(ctx, 244, 72, 26, 4, palette.near, scale);
  fillRect(ctx, 248, 69, 18, 3, palette.near, scale);
  fillRect(ctx, 254, 66, 6, 3, palette.near, scale);
  fillRect(ctx, 249, 76, 2, 12, palette.near, scale);
  fillRect(ctx, 263, 76, 2, 12, palette.near, scale);

  // 湖面与动态波光、睡莲荷叶
  fillRect(ctx, 168, 88, 152, 24, night ? '#152834' : '#466C80', scale);
  fillRect(ctx, 168, 88, 152, 2, night ? '#233D4D' : '#648B9E', scale);
  const ripple = timeMs > 0 ? Math.floor(timeMs / 300) % 12 : 0;
  for (let i = 0; i < 9; i += 1) {
    const rx = 176 + ((i * 17 + ripple) % 136);
    const ry = 92 + (i % 4) * 4;
    fillRect(ctx, rx, ry, 9, 1, night ? '#486F84' : '#8EB7CA', scale);
  }
  // 湖畔睡莲叶
  fillRect(ctx, 192, 103, 9, 3, palette.foliage, scale);
  fillRect(ctx, 206, 106, 7, 2, palette.foliageLight, scale);

  // 湖岸青石栏杆
  fillRect(ctx, 166, 98, 154, 2, night ? '#4C545C' : '#9DA5AA', scale);
  for (let bx = 170; bx < WIDTH; bx += 16) {
    fillRect(ctx, bx, 96, 3, 16, night ? '#3E464E' : '#889096', scale);
  }

  // 随风轻摆的湖畔垂柳（柳丝随正弦摇曳）
  const willowSway = timeMs > 0 ? Math.round(Math.sin(timeMs / 750) * 1.4) : 0;
  for (const wx of [34, 102, 286]) {
    fillRect(ctx, wx - 2, 58, 5, 54, night ? '#2C231C' : '#534132', scale);
    pixelDisc(ctx, wx, 48, 20, palette.foliageDark, scale);
    pixelDisc(ctx, wx, 45, 17, palette.foliage, scale);
    pixelDisc(ctx, wx - 3, 41, 10, palette.foliageLight, scale);
    for (let s = -4; s <= 4; s += 1) {
      const len = 18 + (Math.abs(s) % 3) * 5;
      const sx = wx + s * 4 + willowSway;
      fillRect(ctx, sx, 56, 1, Math.floor(len * 0.55), palette.foliage, scale);
      fillRect(ctx, sx + willowSway, 56 + Math.floor(len * 0.55), 1, Math.ceil(len * 0.45), palette.foliageLight, scale);
    }
  }

  // 铸铁扶手木条公园长椅
  fillRect(ctx, 54, 96, 40, 3, night ? '#5A4330' : '#8D6747', scale);
  fillRect(ctx, 54, 100, 40, 2, night ? '#4E3928' : '#7A583B', scale);
  fillRect(ctx, 52, 103, 44, 3, night ? '#684E38' : '#9E7552', scale);
  fillRect(ctx, 56, 101, 2, 11, '#262A2E', scale);
  fillRect(ctx, 90, 101, 2, 11, '#262A2E', scale);

  // 欧式庭院圆球灯柱
  fillRect(ctx, 134, 62, 3, 50, '#2B3036', scale);
  pixelDisc(ctx, 135, 58, 5, night ? palette.lamp : '#E4E0D4', scale);
  if (night) {
    glow(ctx, 118, 46, 36, 46, palette.lamp, 0.15, scale);
    glow(ctx, 184, 94, 18, 14, palette.lamp, 0.12, scale);
  }
}

/** 10. 城中村 / 待拆旧改区：高耸马赛克握手楼夹巷 + 蛛网飞线 + 红圈拆字印记 + 大排档夜宵摊烟火 */
function drawUrbanVillage(
  ctx: CanvasRenderingContext2D,
  palette: Palette,
  scale: number,
  _rng: () => number,
  night: boolean,
  timeMs: number,
): void {
  // 左右逼仄对峙的马赛克握手楼（仅留中央一线天窄巷）
  fillRect(ctx, 4, 16, 104, 96, palette.wallDark, scale);
  fillRect(ctx, 8, 20, 96, 92, palette.wall, scale);
  fillRect(ctx, 210, 12, 106, 100, palette.wallDark, scale);
  fillRect(ctx, 214, 16, 98, 96, shadeLocal(palette.wall, -0.05), scale);

  // 外挑铁笼阳台与密集出租屋灯窗
  const leftWins: [number, number, boolean][] = [
    [18, 28, true],
    [56, 28, false],
    [18, 50, false],
    [56, 50, true],
    [18, 72, true],
  ];
  for (const [wx, wy, on] of leftWins) {
    drawWindowPane(ctx, wx, wy, 24, 14, night && on, palette.window, palette.windowDim, palette.wallDark, palette.wallLight, scale);
    fillRect(ctx, wx - 2, wy + 10, 28, 1, '#262C32', scale);
  }
  const rightWins: [number, number, boolean][] = [
    [226, 24, true],
    [268, 24, true],
    [226, 48, false],
    [268, 48, true],
    [226, 72, true],
    [268, 72, false],
  ];
  for (const [wx, wy, on] of rightWins) {
    drawWindowPane(ctx, wx, wy, 24, 14, night && on, palette.window, palette.windowDim, palette.wallDark, palette.wallLight, scale);
    fillRect(ctx, wx - 2, wy + 10, 28, 1, '#262C32', scale);
  }

  // 斑驳墙面醒目红漆圆圈「拆」意象涂印
  pixelDisc(ctx, 50, 94, 10, '#8A2B23', scale);
  pixelDisc(ctx, 50, 94, 8, palette.wall, scale);
  fillRect(ctx, 46, 91, 8, 2, '#9E3229', scale);
  fillRect(ctx, 49, 89, 2, 10, '#9E3229', scale);
  fillRect(ctx, 46, 96, 8, 2, '#9E3229', scale);

  // 横跨一线天巷口的杂乱飞线束
  for (const wy of [34, 39, 46, 53]) {
    fillRect(ctx, 102, wy, 114, 1, '#16191E', scale);
  }

  // 巷口大排档蓝白条纹帐篷、折叠桌凳、发光霓虹小牌与炒锅热气
  for (let s = 0; s < 8; s += 1) {
    fillRect(ctx, 112 + s * 12, 74, 12, 8, s % 2 === 0 ? '#2E5678' : '#C8CFD4', scale);
  }
  fillRect(ctx, 112, 82, 96, 2, '#1E384F', scale);
  fillRect(ctx, 115, 84, 2, 28, '#3D434A', scale);
  fillRect(ctx, 203, 84, 2, 28, '#3D434A', scale);

  // 闪烁夜宵灯牌与串灯
  const neonBlink = timeMs <= 0 || Math.floor(timeMs / 340) % 6 !== 0;
  fillRect(ctx, 120, 65, 24, 7, '#22262C', scale);
  fillRect(ctx, 122, 67, 20, 3, neonBlink ? '#D86A48' : '#6A3526', scale);
  for (let b = 0; b < 4; b += 1) {
    fillRect(ctx, 126 + b * 22, 84, 4, 3, night ? palette.lamp : '#E4DAC0', scale);
  }
  // 折叠小方桌与红色塑料圆凳
  fillRect(ctx, 124, 102, 18, 2, '#8A6B4A', scale);
  fillRect(ctx, 127, 104, 2, 8, '#464C52', scale);
  fillRect(ctx, 137, 104, 2, 8, '#464C52', scale);
  fillRect(ctx, 118, 106, 5, 6, '#9E3E36', scale);
  fillRect(ctx, 145, 106, 5, 6, '#9E3E36', scale);

  // 锅气白烟上升
  const wokTick = timeMs > 0 ? Math.floor(timeMs / 260) : 0;
  for (let w = 0; w < 4; w += 1) {
    const p = (wokTick + w * 3) % 12;
    glow(ctx, 188 + (w % 2) * 3, 98 - p, 5, 2, '#E2E8EA', (1 - p / 12) * 0.3, scale);
  }

  if (night) {
    glow(ctx, 114, 80, 92, 32, palette.lamp, 0.16, scale);
  }
}

/** 11. 医院 / 养老院后院：阶梯女儿墙住院部主楼 + 竖向壁柱与百叶窗台 + 玻璃雨棚门厅 + 红十字徽标 + 康养花园大树长椅 */
function drawHospitalYard(
  ctx: CanvasRenderingContext2D,
  palette: Palette,
  scale: number,
  _rng: () => number,
  night: boolean,
  timeMs: number,
): void {
  const facade = night ? '#2E3942' : '#9AA5AC';
  const facadeLight = night ? '#3A4752' : '#B2BCC2';
  const trim = night ? '#212A31' : '#737F87';
  const plinth = night ? '#252E35' : '#7E8890';

  // 住院部主楼建筑体（带顶部女儿墙压檐、基座裙墙与竖向结构壁柱）
  fillRect(ctx, 16, 30, 198, 82, trim, scale);
  fillRect(ctx, 18, 33, 194, 79, facade, scale);
  fillRect(ctx, 14, 28, 202, 4, facadeLight, scale);
  fillRect(ctx, 14, 32, 202, 2, trim, scale);
  // 屋顶设备间与阶梯门头细节
  fillRect(ctx, 42, 21, 46, 7, trim, scale);
  fillRect(ctx, 44, 23, 42, 5, facade, scale);
  fillRect(ctx, 18, 96, 194, 16, plinth, scale);
  fillRect(ctx, 18, 95, 194, 1, facadeLight, scale);

  // 竖向建筑壁柱分隔（消除整块灰墙平板感）
  for (let c = 0; c < 6; c += 1) {
    fillRect(ctx, 26 + c * 28, 34, 2, 61, facadeLight, scale);
  }

  // 两排病房长窗（含窗框、百叶横格、窗台与柔和薄荷暖光）
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      const wx = 32 + col * 28;
      const wy = 41 + row * 24;
      const wardLit = night ? (col + row) % 2 === 0 || col === 2 : col === 1 && row === 0;
      const wardColor = (col + row) % 3 === 0 ? palette.window : '#CFE5DF';
      drawWindowPane(
        ctx,
        wx,
        wy,
        20,
        13,
        wardLit,
        wardColor,
        night ? '#1D272E' : '#566A75',
        trim,
        facadeLight,
        scale,
      );
      // 病房窗帘/百叶细节
      if (!night) {
        fillRect(ctx, wx + 2, wy + 2, 7, 3, '#AFC0C7', scale);
      }
    }
  }

  // 右上白底圆角牌匾与精细红十字院徽
  fillRect(ctx, 184, 38, 18, 18, trim, scale);
  fillRect(ctx, 185, 39, 16, 16, night ? '#CFD8DC' : '#ECEFF1', scale);
  fillRect(ctx, 191, 42, 4, 10, '#B54A4A', scale);
  fillRect(ctx, 188, 45, 10, 4, '#B54A4A', scale);

  // 一层无障碍玻璃门厅与雨棚走廊暖光
  fillRect(ctx, 84, 88, 52, 4, '#4C6472', scale);
  fillRect(ctx, 88, 92, 44, 20, trim, scale);
  fillRect(ctx, 92, 94, 17, 18, night ? '#D4E6E0' : '#748E99', scale);
  fillRect(ctx, 111, 94, 17, 18, night ? '#D4E6E0' : '#748E99', scale);
  if (night) {
    glow(ctx, 80, 88, 60, 26, '#D4E6E0', 0.14, scale);
  }

  // 右侧后院康养花园：大樟树、修剪冬青绿篱、木条靠背休闲长椅与草坪矮灯
  const sway = timeMs > 0 ? Math.round(Math.sin(timeMs / 1250)) : 0;
  drawLayeredTree(ctx, 278, BASE_Y, 64, 21, palette, scale, sway);

  // 双层立体修剪绿篱与点缀小花
  fillRect(ctx, 214, 92, 98, 20, palette.foliageDark, scale);
  fillRect(ctx, 216, 90, 94, 14, palette.foliage, scale);
  fillRect(ctx, 220, 88, 86, 4, palette.foliageLight, scale);
  for (let fx = 224; fx < 302; fx += 14) {
    fillRect(ctx, fx, 94, 2, 2, '#E8C574', scale);
  }

  // 精致靠背木石长椅（告别单调灰白长条块）
  fillRect(ctx, 228, 97, 38, 3, night ? '#6D5845' : '#A88664', scale);
  fillRect(ctx, 228, 101, 38, 2, night ? '#5C4939' : '#917253', scale);
  fillRect(ctx, 226, 104, 42, 3, night ? '#7A634E' : '#BA9570', scale);
  fillRect(ctx, 231, 107, 4, 5, '#4A5258', scale);
  fillRect(ctx, 259, 107, 4, 5, '#4A5258', scale);

  // 院落步道草坪矮灯
  fillRect(ctx, 218, 101, 3, 11, '#3B434A', scale);
  fillRect(ctx, 217, 99, 5, 3, night ? '#E8DEC0' : '#D5DADF', scale);
  if (night) glow(ctx, 210, 94, 20, 18, palette.lamp, 0.14, scale);
}

/** 12. 古寺 / 山脚院落：朱红院墙 + 灰瓦飞檐翘角 + 抱鼓石山门 + 宫灯 + 石香炉袅袅檀烟 + 苍劲古松 */
function drawTempleHill(
  ctx: CanvasRenderingContext2D,
  palette: Palette,
  scale: number,
  _rng: () => number,
  night: boolean,
  timeMs: number,
): void {
  const redWall = night ? '#572B23' : '#92473A';
  const tile = night ? '#242930' : '#464D56';
  const tileLight = night ? '#323942' : '#5D6670';

  // 朱红山门院墙与石砌须弥座墙基
  fillRect(ctx, 22, 58, 196, 54, redWall, scale);
  fillRect(ctx, 22, 102, 196, 10, night ? '#363A3F' : '#7A7E82', scale);
  fillRect(ctx, 22, 58, 196, 3, shadeLocal(redWall, -0.28), scale);

  // 筒瓦屋脊与双层飞檐翘角
  fillRect(ctx, 14, 50, 212, 8, tile, scale);
  fillRect(ctx, 20, 46, 200, 4, tileLight, scale);
  // 左右上挑飞檐翘角
  fillRect(ctx, 8, 46, 10, 5, tile, scale);
  fillRect(ctx, 4, 43, 6, 4, tileLight, scale);
  fillRect(ctx, 222, 46, 10, 5, tile, scale);
  fillRect(ctx, 230, 43, 6, 4, tileLight, scale);
  // 瓦当滴水纹理
  for (let tx = 18; tx < 222; tx += 6) {
    fillRect(ctx, tx, 56, 3, 2, tileLight, scale);
  }

  // 山门木匾、铺首门钉双扇木门与门前石抱鼓
  fillRect(ctx, 106, 52, 28, 8, '#2C211B', scale);
  fillRect(ctx, 108, 54, 24, 4, '#B9924E', scale);
  fillRect(ctx, 96, 68, 48, 44, night ? '#2E1B15' : '#563227', scale);
  fillRect(ctx, 119, 68, 2, 44, '#1B100D', scale);
  // 金色门钉与铜门环
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      fillRect(ctx, 101 + col * 5, 73 + row * 5, 1, 1, '#C9A054', scale);
      fillRect(ctx, 125 + col * 5, 73 + row * 5, 1, 1, '#C9A054', scale);
    }
  }
  pixelDisc(ctx, 114, 92, 2, '#C9A054', scale);
  pixelDisc(ctx, 126, 92, 2, '#C9A054', scale);
  // 门前青石抱鼓石与石阶
  pixelDisc(ctx, 91, 107, 4, night ? '#484D52' : '#8E9396', scale);
  pixelDisc(ctx, 149, 107, 4, night ? '#484D52' : '#8E9396', scale);

  // 檐下双红宫灯（微风轻摆）
  const sway = timeMs > 0 ? Math.round(Math.sin(timeMs / 950)) : 0;
  for (const lx of [74, 162]) {
    fillRect(ctx, lx + 3, 58, 1, 5, '#261E1A', scale);
    fillRect(ctx, lx + sway, 63, 7, 10, night ? '#DF7D46' : '#B85B35', scale);
    fillRect(ctx, lx + 1 + sway, 62, 5, 1, '#2C221E', scale);
    fillRect(ctx, lx + 1 + sway, 73, 5, 1, '#2C221E', scale);
    fillRect(ctx, lx + 3 + sway, 74, 1, 4, '#C99848', scale);
    if (night) glow(ctx, lx - 10, 58, 28, 26, palette.lamp, 0.16, scale);
  }

  // 院前青石三足香炉与袅袅上升檀香轻烟
  fillRect(ctx, 46, 98, 16, 8, night ? '#464B52' : '#7B8288', scale);
  fillRect(ctx, 44, 96, 20, 2, night ? '#596068' : '#949BA1', scale);
  fillRect(ctx, 48, 106, 3, 6, night ? '#383C42' : '#636970', scale);
  fillRect(ctx, 57, 106, 3, 6, night ? '#383C42' : '#636970', scale);
  const incenseTick = timeMs > 0 ? Math.floor(timeMs / 280) : 0;
  for (let s = 0; s < 6; s += 1) {
    const p = (incenseTick + s * 3) % 18;
    const ix = 53 + Math.round(Math.sin((p + s) * 0.5) * 2);
    glow(ctx, ix, 93 - p, 3, 2, '#DCE4E6', Math.max(0.06, (1 - p / 18) * 0.36), scale);
  }

  // 右侧苍劲迎客古松（盘曲枝干与层叠松针团）
  fillRect(ctx, 262, 54, 7, 58, night ? '#2C221B' : '#523F31', scale);
  fillRect(ctx, 246, 62, 18, 4, night ? '#2C221B' : '#523F31', scale);
  fillRect(ctx, 268, 48, 20, 4, night ? '#2C221B' : '#523F31', scale);
  const pads: [number, number, number][] = [
    [244, 58, 16],
    [266, 38, 22],
    [286, 46, 17],
  ];
  for (const [px, py, pw] of pads) {
    fillRect(ctx, px, py, pw * 2, 7, palette.foliageDark, scale);
    fillRect(ctx, px + 3, py - 4, pw * 2 - 6, 6, palette.foliage, scale);
    fillRect(ctx, px + 8, py - 6, pw * 2 - 16, 3, palette.foliageLight, scale);
  }
}

/** 13. 火车站 / 客运枢纽：悬挑钢构大棚 + 站房玻璃幕墙与钟徽 + 动态列车时刻屏 + 地下通道暖风口 */
function drawTransitHub(
  ctx: CanvasRenderingContext2D,
  palette: Palette,
  scale: number,
  _rng: () => number,
  night: boolean,
  timeMs: number,
): void {
  // 大跨度悬挑钢桁架站房雨棚
  fillRect(ctx, 10, 34, 212, 8, night ? '#2D3844' : '#60707E', scale);
  fillRect(ctx, 6, 32, 220, 3, night ? '#3E4C5B' : '#7D8E9C', scale);
  for (let tx = 20; tx < 214; tx += 28) {
    fillRect(ctx, tx, 42, 4, 70, night ? '#222B34' : '#4C5A67', scale);
  }

  // 站顶红色霓虹站徽灯箱与圆形站钟
  fillRect(ctx, 82, 22, 68, 10, '#242A30', scale);
  fillRect(ctx, 86, 24, 60, 6, night ? '#D45E44' : '#A44936', scale);
  pixelDisc(ctx, 116, 27, 4, night ? '#F2E7C8' : '#EAE6DA', scale);
  if (night) glow(ctx, 74, 18, 84, 18, '#E07856', 0.16, scale);

  // 候车大厅挑高玻璃幕墙与室内暖光立柱
  fillRect(ctx, 24, 42, 184, 70, night ? '#1B242D' : '#586977', scale);
  for (let bay = 0; bay < 6; bay += 1) {
    const bx = 28 + bay * 30;
    fillRect(ctx, bx, 46, 22, 62, night ? '#32485A' : '#89A1B2', scale);
    fillRect(ctx, bx, 74, 22, 2, night ? '#1B242D' : '#586977', scale);
    if (night) {
      fillRect(ctx, bx + 4, 82, 14, 26, 'rgba(233, 184, 114, 0.22)', scale);
    }
  }

  // 进站口上方电子车次点阵屏（带动态滚动光点）
  fillRect(ctx, 74, 46, 84, 9, '#12161A', scale);
  const scroll = timeMs > 0 ? Math.floor(timeMs / 220) % 10 : 0;
  for (let row = 0; row < 2; row += 1) {
    for (let dot = 0; dot < 12; dot += 1) {
      const active = (dot + scroll + row * 3) % 4 !== 0;
      if (active) {
        fillRect(ctx, 78 + dot * 6, 48 + row * 3, 4, 1, row === 0 ? '#E29A46' : '#6CC29A', scale);
      }
    }
  }

  // 广场防撞石球柱
  for (const bx of [22, 46, 70, 196, 216]) {
    fillRect(ctx, bx, 106, 4, 6, night ? '#4C545C' : '#969FA6', scale);
  }

  // 右侧地下通道入口玻璃雨亭与暖风排风百叶格栅
  fillRect(ctx, 236, 68, 74, 44, palette.wallDark, scale);
  fillRect(ctx, 232, 65, 82, 4, '#4B5966', scale);
  fillRect(ctx, 244, 76, 58, 36, '#12171D', scale);
  // 下行阶梯与暖光灯带
  for (let step = 0; step < 4; step += 1) {
    fillRect(ctx, 248 + step * 3, 98 + step * 3, 36 - step * 3, 2, '#2B333C', scale);
  }
  fillRect(ctx, 250, 80, 44, 4, night ? palette.lamp : '#CFC8B6', scale);
  // 暖风排风格栅热气微光
  const ventPulse = timeMs > 0 ? 0.1 + 0.04 * Math.sin(timeMs / 500) : 0.12;
  glow(ctx, 240, 78, 66, 32, palette.lamp, night ? ventPulse + 0.04 : 0.06, scale);
}

/** 14. 地下车库 / 高端小区外围：井字梁管线顶棚 + LED灯管微闪 + 黄黑斜纹防撞柱 + 轿车与保安岗亭 */
function drawUndergroundGarage(
  ctx: CanvasRenderingContext2D,
  palette: Palette,
  scale: number,
  _rng: () => number,
  night: boolean,
  timeMs: number,
): void {
  // 地下车库深沉环氧空间背景墙与顶板横梁
  fillRect(ctx, 0, 14, WIDTH, 98, night ? '#171B20' : '#282E35', scale);
  fillRect(ctx, 0, 14, WIDTH, 18, night ? '#21262D' : '#3A4149', scale);
  for (let bx = 0; bx < WIDTH; bx += 40) {
    fillRect(ctx, bx, 14, 6, 20, night ? '#191D23' : '#2F353C', scale);
  }
  // 消防红管与镀锌通风风道
  fillRect(ctx, 0, 26, WIDTH, 2, '#8E3830', scale);
  fillRect(ctx, 0, 20, WIDTH, 4, '#4B545E', scale);

  // 吊装 LED 长条荧光灯管（右侧灯管偶发真实微闪）
  const lamps = [44, 142, 238];
  lamps.forEach((lx, idx) => {
    const dim = idx === 2 && timeMs > 0 && Math.floor(timeMs / 180) % 19 === 0;
    fillRect(ctx, lx, 31, 36, 3, dim ? '#7D888E' : '#DCE6EA', scale);
    if (!dim) {
      glow(ctx, lx - 10, 34, 56, 38, '#DCE6EA', night ? 0.09 : 0.06, scale);
    }
  });

  // 粗壮钢筋混凝土承重方柱 + 黄黑警示护角条纹
  for (const px of [28, 206]) {
    fillRect(ctx, px, 32, 24, 80, night ? '#30363E' : '#586069', scale);
    fillRect(ctx, px, 32, 3, 80, night ? '#3E4650' : '#6B747E', scale);
    for (let s = 0; s < 6; s += 1) {
      fillRect(ctx, px, 82 + s * 4, 24, 2, '#C89B3B', scale);
      fillRect(ctx, px, 84 + s * 4, 24, 2, '#1B1D21', scale);
    }
  }
  // 绿色安全出口微标
  fillRect(ctx, 32, 46, 16, 6, '#2D7A58', scale);
  fillRect(ctx, 35, 48, 10, 2, '#CFECE0', scale);

  // 车位停靠轿车（流线车顶、玻璃反光、轮毂与防盗红点慢闪）
  fillRect(ctx, 68, 86, 72, 20, night ? '#2A333E' : '#4C5866', scale);
  fillRect(ctx, 80, 75, 46, 13, night ? '#222A34' : '#3E4956', scale);
  fillRect(ctx, 84, 78, 18, 9, night ? '#3A4D5E' : '#7C94A6', scale);
  fillRect(ctx, 105, 78, 17, 9, night ? '#3A4D5E' : '#7C94A6', scale);
  pixelDisc(ctx, 84, 107, 5, '#15181C', scale);
  pixelDisc(ctx, 124, 107, 5, '#15181C', scale);
  pixelDisc(ctx, 84, 107, 2, '#626B75', scale);
  pixelDisc(ctx, 124, 107, 2, '#626B75', scale);
  // 车头余温微光与车内防盗指示灯
  fillRect(ctx, 67, 94, 4, 4, palette.lamp, scale);
  if (night) glow(ctx, 52, 90, 20, 14, palette.lamp, 0.14, scale);
  if (timeMs <= 0 || Math.floor(timeMs / 950) % 2 === 0) {
    fillRect(ctx, 98, 85, 2, 1, '#D64C42', scale);
  }

  // 右侧出口坡道保安岗亭与红白道闸杆
  fillRect(ctx, 258, 60, 48, 52, palette.wallDark, scale);
  fillRect(ctx, 254, 57, 56, 4, '#48525C', scale);
  drawWindowPane(ctx, 264, 68, 36, 20, true, palette.window, '#7A909E', '#222830', '#48525C', scale);
  for (let b = 0; b < 5; b += 1) {
    fillRect(ctx, 232 + b * 5, 96, 5, 2, b % 2 === 0 ? '#C24B40' : '#E6E9EC', scale);
  }
}

function drawTerritoryFront(
  ctx: CanvasRenderingContext2D,
  opts: SceneOptions,
  palette: Palette,
  scale: number,
  rng: () => number,
  night: boolean,
  timeMs: number,
): void {
  switch (opts.territory) {
    case 'old-compound':
      drawOldCompound(ctx, palette, scale, rng, night, timeMs);
      break;
    case 'wet-market':
      drawWetMarket(ctx, palette, scale, rng, night, timeMs);
      break;
    case 'commercial-street':
      drawCommercialStreet(ctx, palette, scale, rng, night, timeMs);
      break;
    case 'campus':
      drawCampus(ctx, palette, scale, rng, night, timeMs);
      break;
    case 'industrial-yard':
      drawIndustrialYard(ctx, palette, scale, rng, night, timeMs);
      break;
    case 'riverbank-bridge':
      drawRiverbankBridge(ctx, palette, scale, rng, night, timeMs);
      break;
    case 'town-alley':
      drawTownAlley(ctx, palette, scale, rng, night, timeMs);
      break;
    case 'rural-field':
      drawRuralField(ctx, palette, scale, rng, night, timeMs);
      break;
    case 'city-park':
      drawCityPark(ctx, palette, scale, rng, night, timeMs);
      break;
    case 'urban-village':
      drawUrbanVillage(ctx, palette, scale, rng, night, timeMs);
      break;
    case 'hospital-yard':
      drawHospitalYard(ctx, palette, scale, rng, night, timeMs);
      break;
    case 'temple-hill':
      drawTempleHill(ctx, palette, scale, rng, night, timeMs);
      break;
    case 'transit-hub':
      drawTransitHub(ctx, palette, scale, rng, night, timeMs);
      break;
    case 'underground-garage':
      drawUndergroundGarage(ctx, palette, scale, rng, night, timeMs);
      break;
    default:
      drawOldCompound(ctx, palette, scale, rng, night, timeMs);
      break;
  }
}

/* ================================================================== */
/* 立体地面肌理、庇护纸箱窝与动态雨雪天气                               */
/* ================================================================== */

function drawGroundLayer(
  ctx: CanvasRenderingContext2D,
  opts: SceneOptions,
  season: Season,
  palette: Palette,
  scale: number,
  rng: () => number,
  night: boolean,
): void {
  const naturalGround =
    opts.territory === 'rural-field' ||
    opts.territory === 'city-park' ||
    opts.territory === 'temple-hill';
  const isGarage = opts.territory === 'underground-garage';

  if (isGarage) {
    // 环氧地坪漆与停车位黄白标线
    fillRect(ctx, 0, BASE_Y, WIDTH, HEIGHT - BASE_Y, night ? '#20262D' : '#39424B', scale);
    fillRect(ctx, 0, BASE_Y, WIDTH, 2, night ? '#313A44' : '#525E69', scale);
    for (let x = 24; x < WIDTH; x += 64) {
      fillRect(ctx, x, BASE_Y + 4, 18, 2, '#B59645', scale);
    }
    return;
  }

  if (naturalGround) {
    const soil = opts.territory === 'temple-hill'
      ? (night ? '#2A2D31' : '#5E6266')
      : (night ? '#282A24' : '#5A5848');
    const soilDeep = shadeLocal(soil, -0.18);
    fillRect(ctx, 0, BASE_Y, WIDTH, HEIGHT - BASE_Y, soil, scale);
    fillRect(ctx, 0, BASE_Y + 12, WIDTH, HEIGHT - BASE_Y - 12, soilDeep, scale);
    fillRect(ctx, 0, BASE_Y, WIDTH, 2, shadeLocal(soil, 0.16), scale);
    // 青石板/田垄与草簇纹理
    for (let i = 0; i < 26; i += 1) {
      const gx = Math.floor(rng() * (WIDTH - 12));
      const gy = BASE_Y + 3 + Math.floor(rng() * 25);
      fillRect(ctx, gx, gy, 5 + Math.floor(rng() * 8), 1, shadeLocal(soil, i % 2 === 0 ? 0.14 : -0.22), scale);
    }
    if (season !== 'winter') {
      for (let c = 8; c < WIDTH; c += 26) {
        if (c > 134 && c < 186) continue;
        fillRect(ctx, c, BASE_Y - 2, 3, 2, palette.foliage, scale);
        fillRect(ctx, c + 1, BASE_Y - 3, 1, 1, palette.foliageLight, scale);
      }
    }
  } else {
    // 城市人行道步砖层（y=112..123）+ 路缘石高光暗缝 + 沥青路面（y=124..144）
    const sidewalk = shadeLocal(palette.ground, 0.08);
    fillRect(ctx, 0, BASE_Y, WIDTH, 11, sidewalk, scale);
    fillRect(ctx, 0, BASE_Y, WIDTH, 1, palette.groundLine, scale);
    // 人行道砖缝
    for (let sx = 0; sx < WIDTH; sx += 16) {
      fillRect(ctx, sx, BASE_Y + 1, 1, 10, palette.ground, scale);
    }
    fillRect(ctx, 0, BASE_Y + 6, WIDTH, 1, shadeLocal(sidewalk, -0.08), scale);
    // 路缘石立面与阴影线
    fillRect(ctx, 0, BASE_Y + 11, WIDTH, 2, palette.groundLine, scale);
    for (let cx = 10; cx < WIDTH; cx += 24) {
      fillRect(ctx, cx, BASE_Y + 11, 1, 2, palette.groundDeep, scale);
    }
    fillRect(ctx, 0, BASE_Y + 13, WIDTH, 1, '#191B1E', scale);
    // 下方街巷沥青质感
    fillRect(ctx, 0, BASE_Y + 14, WIDTH, HEIGHT - BASE_Y - 14, palette.groundDeep, scale);
    for (let i = 0; i < 24; i += 1) {
      fillRect(
        ctx,
        Math.floor(rng() * (WIDTH - 10)),
        BASE_Y + 16 + Math.floor(rng() * 13),
        3 + Math.floor(rng() * 6),
        1,
        palette.ground,
        scale,
      );
    }
  }

  // 秋季散落银杏/梧桐落叶，春季微花点
  if (season === 'autumn') {
    for (let l = 0; l < 14; l += 1) {
      const lx = (l * 23 + 11) % (WIDTH - 6);
      const ly = BASE_Y + 2 + ((l * 7) % 10);
      fillRect(ctx, lx, ly, 3, 1, l % 2 === 0 ? '#C68C3E' : '#9B5336', scale);
    }
  } else if (season === 'spring' && naturalGround) {
    for (let f = 0; f < 10; f += 1) {
      fillRect(ctx, (f * 31 + 15) % (WIDTH - 6), BASE_Y + 2 + (f % 5), 2, 1, '#E5C67B', scale);
    }
  }
}

function drawShelterProp(
  ctx: CanvasRenderingContext2D,
  level: 0 | 1 | 2,
  scale: number,
): void {
  if (level <= 0) return;
  const x = 90;
  const y = BASE_Y - 11;
  // 瓦楞纸箱窝立体前侧与折翼、封箱胶带、拱形黑洞与暖布垫
  fillRect(ctx, x, y + 2, 30, 14, '#5A4633', scale);
  fillRect(ctx, x + 28, y + 3, 4, 12, '#443425', scale);
  fillRect(ctx, x - 2, y, 32, 3, '#725941', scale);
  fillRect(ctx, x + 8, y, 12, 2, '#A88C64', scale); // 胶带条
  fillRect(ctx, x + 8, y + 6, 13, 10, '#221A13', scale);
  fillRect(ctx, x + 9, y + 13, 11, 2, '#9C5E49', scale); // 窝内旧毛巾垫

  if (level === 2) {
    // 加固窝：防雨蓝灰彩钢盖板 + 两块压风红砖 + 侧边小食盆
    fillRect(ctx, x - 5, y - 2, 40, 2, '#5F7180', scale);
    fillRect(ctx, x - 4, y - 3, 38, 1, '#7D92A3', scale);
    fillRect(ctx, x + 1, y - 5, 6, 2, '#8F4A3C', scale);
    fillRect(ctx, x + 22, y - 5, 6, 2, '#8F4A3C', scale);
    fillRect(ctx, x - 8, y + 13, 6, 3, '#B98C48', scale);
  }
}

function drawWeather(
  ctx: CanvasRenderingContext2D,
  opts: SceneOptions,
  season: Season,
  scale: number,
  rng: () => number,
  timeMs: number,
): void {
  if (opts.territory === 'underground-garage') return;

  const zone: ClimateZone = opts.climateZone;
  const snowy =
    (zone === 'severe-cold' || zone === 'cold-temperate' || zone === 'arid') &&
    season === 'winter';
  const rainy =
    (zone === 'humid-subtropical' && (season === 'spring' || season === 'summer')) ||
    (zone === 'hot-summer-cold-winter' && opts.month >= 3 && opts.month <= 4);

  if (snowy) {
    const fall = timeMs > 0 ? Math.floor(timeMs / 130) : 0;
    for (let i = 0; i < 110; i += 1) {
      const baseX = Math.floor(rng() * WIDTH);
      const baseY = Math.floor(rng() * HEIGHT);
      const sway = timeMs > 0 ? Math.round(Math.sin(timeMs / 800 + i) * 2) : 0;
      const x = (baseX + sway + WIDTH) % WIDTH;
      const y = (baseY + fall * (1 + (i % 2))) % HEIGHT;
      const bright = i % 3 !== 0 ? '#E2ECF4' : '#95A9BA';
      fillRect(ctx, x, y, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1, bright, scale);
    }
    // 路缘积雪层
    fillRect(ctx, 0, BASE_Y - 1, WIDTH, 3, '#C7D4DF', scale);
    fillRect(ctx, 0, BASE_Y + 2, WIDTH, 1, '#8796A3', scale);
  } else if (rainy) {
    const rainShift = timeMs > 0 ? Math.floor(timeMs / 85) : 0;
    for (let i = 0; i < 85; i += 1) {
      const rx = (Math.floor(rng() * WIDTH) - rainShift * 2 + WIDTH * 4) % WIDTH;
      const ry = (Math.floor(rng() * (HEIGHT - 12)) + rainShift * 5) % (HEIGHT - 10);
      fillRect(ctx, rx, ry, 1, 5, 'rgba(158, 198, 218, 0.44)', scale);
    }
    // 雨后积水洼与动态涟漪圈
    const puddles = [
      { x: 34, y: 130, w: 30 },
      { x: 204, y: 133, w: 38 },
    ];
    const ringPhase = timeMs > 0 ? Math.floor(timeMs / 240) % 4 : 1;
    puddles.forEach((p, idx) => {
      fillRect(ctx, p.x, p.y, p.w, 3, '#30434E', scale);
      fillRect(ctx, p.x + 4, p.y + 1, p.w - 8, 1, '#4C6878', scale);
      const rp = (ringPhase + idx * 2) % 4;
      const rw = 4 + rp * 3;
      glow(ctx, p.x + Math.floor(p.w / 2) - Math.floor(rw / 2), p.y + 1, rw, 1, '#9CC2D4', 0.45 - rp * 0.09, scale);
    });
  } else if (season === 'summer') {
    // 盛夏空气微尘浮光
    const floatShift = timeMs > 0 ? Math.floor(timeMs / 400) : 0;
    for (let i = 0; i < 20; i += 1) {
      const mx = (Math.floor(rng() * WIDTH) + (i % 2 === 0 ? floatShift : -floatShift) + WIDTH) % WIDTH;
      const my = 32 + ((Math.floor(rng() * 70) - Math.floor(floatShift / 2) + 70) % 70);
      fillRect(ctx, mx, my, 1, 1, 'rgba(233, 184, 114, 0.34)', scale);
    }
  }
}

/** 街头场景主渲染 */
function drawOutdoor(ctx: CanvasRenderingContext2D, opts: SceneOptions, scale: number): void {
  const season = seasonOfMonth(opts.month);
  const night = opts.timeOfDay === 'night';
  const palette = paletteOf(season, opts.climateZone, night);
  const rng = makeRng(opts.seed ?? 7);
  const timeMs = opts.timeMs ?? 0;

  drawSkyAndCelestial(ctx, season, palette, scale, rng, night, timeMs);
  drawSkyline(ctx, opts, palette, scale, rng, night, timeMs);
  drawTerritoryFront(ctx, opts, palette, scale, rng, night, timeMs);
  drawGroundLayer(ctx, opts, season, palette, scale, rng, night);
  drawShelterProp(ctx, opts.shelterLevel ?? 0, scale);
  drawWeather(ctx, opts, season, scale, rng, timeMs);

  if (night) {
    glow(ctx, 0, 0, WIDTH, HEIGHT, '#0A1018', 0.12, scale);
  } else {
    glow(ctx, 0, 0, WIDTH, 44, '#F5ECD4', 0.04, scale);
  }
}

/* ================================================================== */
/* 家养五章高细节室内舞台 + 浮尘阳光动效                                */
/* ================================================================== */

function drawIndoor(ctx: CanvasRenderingContext2D, opts: SceneOptions, scale: number): void {
  const chapter = opts.indoorChapter ?? 1;
  const warm = chapter >= 3;
  const goldenHour = chapter >= 5;
  const timeMs = opts.timeMs ?? 0;

  const wall = warm ? '#2D2722' : '#232B35';
  const wallLower = warm ? '#25201B' : '#1D242D';
  const floor = warm ? '#47372A' : '#382D23';
  const baseboard = warm ? '#5A4635' : '#46392E';

  // 墙面、护墙腰线与踢脚线
  fillRect(ctx, 0, 0, WIDTH, 108, wall, scale);
  fillRect(ctx, 0, 76, WIDTH, 32, wallLower, scale);
  fillRect(ctx, 0, 75, WIDTH, 2, shadeLocal(wall, 0.12), scale);
  fillRect(ctx, 0, 105, WIDTH, 3, baseboard, scale);

  // 木地板拼接纹与中央编织暖地毯
  fillRect(ctx, 0, 108, WIDTH, HEIGHT - 108, floor, scale);
  for (let row = 0; row < 4; row += 1) {
    const fy = 108 + row * 9;
    fillRect(ctx, 0, fy, WIDTH, 1, shadeLocal(floor, -0.18), scale);
    for (let col = (row % 2) * 14; col < WIDTH; col += 28) {
      fillRect(ctx, col, fy, 1, 9, shadeLocal(floor, -0.16), scale);
    }
  }
  // 动物脚下的编织地毯与流苏边
  fillRect(ctx, 114, 116, 92, 16, warm ? '#6D4838' : '#3E4D58', scale);
  fillRect(ctx, 118, 118, 84, 12, warm ? '#865B47' : '#4E606D', scale);
  for (let f = 0; f < 6; f += 1) {
    fillRect(ctx, 111, 117 + f * 2, 3, 1, '#C9B89A', scale);
    fillRect(ctx, 206, 117 + f * 2, 3, 1, '#C9B89A', scale);
  }

  // 墙面相框与左侧木书架（摆满书籍与垂吊绿萝）
  fillRect(ctx, 64, 24, 24, 18, '#5C4836', scale);
  fillRect(ctx, 66, 26, 20, 14, '#D4C5A9', scale);
  fillRect(ctx, 70, 31, 12, 6, warm ? '#B97848' : '#587488', scale);

  fillRect(ctx, 14, 34, 38, 72, '#3D2F24', scale);
  for (let shelf = 0; shelf < 3; shelf += 1) {
    const sy = 50 + shelf * 18;
    fillRect(ctx, 16, sy, 34, 2, '#574334', scale);
    fillRect(ctx, 18, sy - 11, 4, 11, '#8C4E42', scale);
    fillRect(ctx, 23, sy - 9, 3, 9, '#4D7286', scale);
    fillRect(ctx, 27, sy - 12, 5, 12, '#B88F4A', scale);
    fillRect(ctx, 33, sy - 10, 4, 10, '#4E7058', scale);
  }

  // 暖气片与温馨热意微光
  fillRect(ctx, 56, 78, 38, 26, '#464F59', scale);
  for (let i = 0; i < 7; i += 1) {
    fillRect(ctx, 59 + i * 5, 81, 3, 20, '#5B6673', scale);
  }
  glow(ctx, 54, 72, 42, 8, '#E9B872', 0.08, scale);

  // 布艺双人沙发、靠垫与搭毯
  fillRect(ctx, 98, 76, 86, 30, '#33424E', scale);
  fillRect(ctx, 102, 70, 78, 14, '#415362', scale);
  fillRect(ctx, 96, 80, 10, 26, '#2B3842', scale);
  fillRect(ctx, 176, 80, 10, 26, '#2B3842', scale);
  fillRect(ctx, 106, 86, 70, 14, '#293640', scale);
  // 暖橘色抱枕
  fillRect(ctx, 110, 76, 14, 11, '#B86A48', scale);
  fillRect(ctx, 160, 78, 12, 9, '#C99B52', scale);

  // 右侧大景观窗、窗外远城暮色/夜景、窗台绿植与厚窗帘
  fillRect(ctx, 206, 18, 86, 66, '#141920', scale);
  const winTop = goldenHour ? '#D98E4E' : warm ? '#384D5E' : '#1E2D3B';
  const winBot = goldenHour ? '#F3CE84' : warm ? '#6D7A78' : '#2F4354';
  for (let wy = 21; wy < 81; wy += 2) {
    fillRect(ctx, 210, wy, 78, 2, mixHex(winTop, winBot, (wy - 21) / 60), scale);
  }
  // 窗外远楼剪影与灯火
  for (let b = 0; b < 5; b += 1) {
    const bh = 14 + (b % 3) * 8;
    fillRect(ctx, 212 + b * 15, 81 - bh, 12, bh, goldenHour ? '#5E463A' : '#18222C', scale);
    fillRect(ctx, 216 + b * 15, 85 - bh, 2, 2, '#E9B872', scale);
  }
  // 十字窗棂与窗台、窗台小盆栽
  fillRect(ctx, 248, 20, 3, 62, '#141920', scale);
  fillRect(ctx, 208, 50, 82, 3, '#141920', scale);
  fillRect(ctx, 202, 83, 94, 3, '#5C4A3A', scale);
  fillRect(ctx, 268, 76, 8, 7, '#9C5842', scale);
  const leafSway = timeMs > 0 && Math.floor(timeMs / 1000) % 2 === 0 ? 1 : 0;
  fillRect(ctx, 266 + leafSway, 70, 12, 6, '#4B7252', scale);
  // 左右垂坠布窗帘
  fillRect(ctx, 196, 14, 12, 74, '#4B3942', scale);
  fillRect(ctx, 290, 14, 12, 74, '#4B3942', scale);
  fillRect(ctx, 194, 13, 110, 2, '#6A5442', scale);

  // 猫爬架 / 宠物软窝与陶瓷食水碗（随章节丰富）
  fillRect(ctx, 296, 68, 20, 4, '#7C644B', scale);
  fillRect(ctx, 303, 72, 6, 40, '#9B8262', scale);
  fillRect(ctx, 292, 110, 24, 4, '#68523D', scale);
  fillRect(ctx, 226, 114, 10, 4, '#D9C8A9', scale);
  fillRect(ctx, 240, 114, 10, 4, '#7BA3B8', scale);
  if (chapter >= 4) {
    // 熟悉的旧纸箱被留在了温暖客厅角落
    fillRect(ctx, 56, 116, 28, 16, '#5C4936', scale);
    fillRect(ctx, 58, 113, 24, 3, '#735C45', scale);
  }

  // 斜洒在木地板上的温暖窗光光斑
  glow(ctx, 186, 110, 86, 22, '#E9B872', goldenHour ? 0.2 : warm ? 0.13 : 0.07, scale);
  glow(ctx, 198, 84, 76, 26, '#E9B872', goldenHour ? 0.09 : 0.04, scale);

  // 阳光光束中缓慢浮动的金色微尘
  const rng = makeRng((opts.seed ?? 3) + chapter * 17);
  const drift = timeMs > 0 ? timeMs / 520 : 0;
  for (let i = 0; i < 22; i += 1) {
    const bx = 178 + Math.floor(rng() * 116);
    const by = 22 + Math.floor(rng() * 102);
    const mx = bx + (timeMs > 0 ? Math.round(Math.sin(drift + i) * 3) : 0);
    const my = 20 + (((by - Math.floor(drift * 1.2) + i * 5) % 104 + 104) % 104);
    const alpha = timeMs > 0 ? 0.24 + 0.22 * Math.abs(Math.sin(drift * 0.8 + i)) : 0.36;
    glow(ctx, mx, my, 1, 1, '#F2CE85', alpha, scale);
  }
}

function drawSceneArtBackdrop(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  options: SceneOptions,
  scale: number,
): void {
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;
  const season = seasonOfMonth(options.month);
  const night = options.timeOfDay === 'night';
  const timeMs = options.timeMs ?? 0;
  const px = Math.max(1, Math.round(scale));

  // 1. 精确 2× 整数像素铺满 320×144 真像素底图
  ctx.drawImage(img, 0, 0, cw, ch);

  // 2. 四季 / 昼夜 / 室内篇章氛围调色层（保持像素质感，不做模糊滤镜）
  if (options.indoor) {
    const chapter = options.indoorChapter ?? 1;
    if (chapter <= 2) {
      ctx.fillStyle = 'rgba(20, 32, 48, 0.20)';
      ctx.fillRect(0, 0, cw, ch);
    } else if (chapter >= 5) {
      ctx.fillStyle = 'rgba(242, 190, 108, 0.10)';
      ctx.fillRect(0, 0, cw, ch);
    }
  } else {
    if (night) {
      ctx.fillStyle = 'rgba(10, 18, 36, 0.48)';
      ctx.fillRect(0, 0, cw, ch);
      // 柔和地面暖光微晕（贴合路灯/橱窗氛围）
      if (typeof ctx.createRadialGradient === 'function') {
        const grad = ctx.createRadialGradient(cw * 0.5, ch * 0.72, ch * 0.06, cw * 0.5, ch * 0.72, ch * 0.65);
        grad.addColorStop(0, 'rgba(245, 196, 118, 0.14)');
        grad.addColorStop(1, 'rgba(10, 18, 36, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, cw, ch);
      }
    } else if (season === 'winter') {
      ctx.fillStyle = 'rgba(175, 205, 232, 0.15)';
      ctx.fillRect(0, 0, cw, ch);
    } else if (season === 'autumn') {
      ctx.fillStyle = 'rgba(218, 146, 72, 0.11)';
      ctx.fillRect(0, 0, cw, ch);
    } else if (season === 'spring') {
      ctx.fillStyle = 'rgba(130, 185, 150, 0.06)';
      ctx.fillRect(0, 0, cw, ch);
    }
  }

  // 3. 轻量动态像素环境粒子（微尘 / 飘雪 / 落叶 / 夜色暖尘）
  const rng = makeRng((options.seed ?? 7) + options.month * 31);
  const t = timeMs > 0 ? timeMs / 1000 : 0;

  if (options.indoor) {
    for (let i = 0; i < 16; i += 1) {
      const bx = 0.48 * cw + rng() * (0.48 * cw);
      const by = 0.14 * ch + rng() * (0.72 * ch);
      const x = Math.round(bx + Math.sin(t * 0.7 + i) * 4 * px);
      const y = Math.round(((by - t * 6 * px + i * 11) % (ch * 0.85) + ch * 0.85) % (ch * 0.85));
      ctx.fillStyle = `rgba(246, 214, 142, ${(0.22 + 0.22 * Math.abs(Math.sin(t + i))).toFixed(2)})`;
      ctx.fillRect(x, y, px, px);
    }
  } else if (
    season === 'winter' &&
    (options.climateZone === 'severe-cold' || options.climateZone === 'cold-temperate' || (options.seed ?? 0) % 2 === 0)
  ) {
    for (let i = 0; i < 24; i += 1) {
      const sx = rng() * cw;
      const sy = rng() * ch;
      const speed = 12 + (i % 4) * 5;
      const x = Math.round(((sx + Math.sin(t * 1.1 + i) * 6 * px + t * 5 * px) % cw + cw) % cw);
      const y = Math.round(((sy + t * speed * px) % ch + ch) % ch);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(240, 248, 255, 0.85)' : 'rgba(215, 232, 248, 0.6)';
      ctx.fillRect(x, y, px, px);
    }
  } else if (season === 'autumn') {
    for (let i = 0; i < 12; i += 1) {
      const sx = rng() * cw;
      const sy = rng() * ch;
      const x = Math.round(((sx + t * 10 * px + Math.sin(t * 1.8 + i) * 8 * px) % cw + cw) % cw);
      const y = Math.round(((sy + t * (9 + (i % 3) * 4) * px) % ch + ch) % ch);
      ctx.fillStyle = i % 2 === 0 ? '#E3A449' : '#C96F3A';
      ctx.fillRect(x, y, px * 2, px);
    }
  } else if (night) {
    for (let i = 0; i < 12; i += 1) {
      const sx = rng() * cw;
      const sy = 0.25 * ch + rng() * 0.6 * ch;
      const x = Math.round(sx + Math.sin(t * 0.9 + i * 2) * 5 * px);
      const y = Math.round(sy + Math.cos(t * 0.7 + i) * 3 * px);
      ctx.fillStyle = `rgba(250, 224, 160, ${(0.18 + 0.32 * Math.abs(Math.sin(t * 1.3 + i))).toFixed(2)})`;
      ctx.fillRect(x, y, px, px);
    }
  }
}

/** 在给定 canvas 上绘制场景（逻辑分辨率 320×144，640×288 画布下精确 2× 像素） */
export function drawScene(ctx: CanvasRenderingContext2D, options: SceneOptions): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const scale = Math.max(1, ctx.canvas.width / WIDTH);
  const sceneImg = getLoadedSceneImage(resolveSceneArtKey(options));
  if (sceneImg && typeof ctx.drawImage === 'function') {
    drawSceneArtBackdrop(ctx, sceneImg, options, scale);
    ctx.restore();
    return;
  }
  if (options.indoor) {
    drawIndoor(ctx, options, scale);
  } else {
    drawOutdoor(ctx, options, scale);
  }
  ctx.restore();
}

export const SCENE_WIDTH = WIDTH;
export const SCENE_HEIGHT = HEIGHT;
