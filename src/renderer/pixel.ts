import type { BreedDefinition, BreedPalette } from '../types';
import { getLoadedPetActionSheet, getLoadedPetSprite } from './pixelAssets';

/**
 * 32×32 高辨识度程序化像素立绘（24 品种独立解剖剪影与花色 + 呼吸/眨眼/摆尾/轻触动效）。
 * 纯 Canvas 2D 整数像素网格合成，零外部图片依赖，离线单文件构建友好。
 */

export const PET_GRID = 32;

export interface PetLook {
  /** 剪耳缺口（TNR 标记） */
  earNotch?: boolean;
  /** 厂区红绳 */
  redRope?: boolean;
  /** 家养新项圈 */
  newCollar?: boolean;
  /** 二次弃养后的褪色旧项圈 */
  fadedCollar?: boolean;
  /** 老年白须 */
  whiteBeard?: boolean;
  /** 外伤 */
  injured?: boolean;
  /** 生病（降低毛色饱和度） */
  sick?: boolean;
}

export type PetPose = 'idle' | 'walkA' | 'walkB' | 'sleep' | 'happy';
export type PetBubble = 'heart' | 'zzz' | 'note' | 'alert' | 'sparkle';

export interface DrawPetOptions {
  look?: PetLook;
  /** 逻辑像素放大倍数（默认 4，即 128×128 物理像素） */
  scale?: number;
  /** 是否绘制地面投影 */
  shadow?: boolean;
  /** 动画时间戳（毫秒）；缺省或 0 时输出确定性静态关键帧 */
  timeMs?: number;
  /** 轻触互动进度（0~1，>0 时眯眼欢快摆尾并浮起暖色像素心） */
  petReaction?: number;
  /** 当前姿态（默认 idle；在有动作精灵表时支持真实换帧） */
  pose?: PetPose;
  /** 朝向（默认 right；left 时水平像素镜像） */
  facing?: 'right' | 'left';
  /** 头顶情绪/动作像素气泡 */
  bubble?: PetBubble;
  /** 气泡动效进度（0~1） */
  bubbleProgress?: number;
  /** 额外垂直跳跃偏移（逻辑像素，负值向上） */
  hopPx?: number;
}

function clamp255(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return [120, 120, 120];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function toHex(rgb: [number, number, number]): string {
  return `#${rgb.map((v) => clamp255(v).toString(16).padStart(2, '0')).join('')}`;
}

/** amount 为 -1~1，负值压暗、正值提亮 */
export function shade(hex: string, amount: number): string {
  const [r, g, b] = parseHex(hex);
  if (amount >= 0) {
    return toHex([r + (255 - r) * amount, g + (255 - g) * amount, b + (255 - b) * amount]);
  }
  const k = 1 + amount;
  return toHex([r * k, g * k, b * k]);
}

export function desaturate(hex: string, amount: number): string {
  const [r, g, b] = parseHex(hex);
  const gray = r * 0.3 + g * 0.59 + b * 0.11;
  return toHex([r + (gray - r) * amount, g + (gray - g) * amount, b + (gray - b) * amount]);
}

function luminanceOf(hex: string): number {
  const [r, g, b] = parseHex(hex);
  return r * 0.299 + g * 0.587 + b * 0.114;
}

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

interface Pen {
  ctx: CanvasRenderingContext2D;
  scale: number;
}

function rect(pen: Pen, x: number, y: number, w: number, h: number, color: string): void {
  if (w <= 0 || h <= 0) return;
  pen.ctx.fillStyle = color;
  pen.ctx.fillRect(
    Math.round(x) * pen.scale,
    Math.round(y) * pen.scale,
    Math.round(w) * pen.scale,
    Math.round(h) * pen.scale,
  );
}

function cut(pen: Pen, x: number, y: number, w: number, h: number): void {
  if (w <= 0 || h <= 0) return;
  pen.ctx.clearRect(
    Math.round(x) * pen.scale,
    Math.round(y) * pen.scale,
    Math.round(w) * pen.scale,
    Math.round(h) * pen.scale,
  );
}

/** 绘制带 1px 描边的圆角矩形块（切除四角使立绘彻底摆脱生硬方盒感） */
function roundedBox(
  pen: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  outline: string,
  fill: string,
  topRim?: string,
): void {
  rect(pen, x + 1, y, w - 2, h, outline);
  rect(pen, x, y + 1, w, h - 2, outline);
  rect(pen, x + 1, y + 1, w - 2, h - 2, fill);
  if (topRim && w > 4) {
    rect(pen, x + 2, y + 1, w - 4, 1, topRim);
  }
}

interface Shades {
  outline: string;
  dark: string;
  base: string;
  light: string;
  rim: string;
  accent: string;
  accentShade: string;
  secondary: string;
  eye: string;
  nose: string;
  pink: string;
}

function shadesOf(palette: BreedPalette, sick: boolean): Shades {
  const primary = sick ? desaturate(palette.primary, 0.35) : palette.primary;
  const secondary = sick ? desaturate(palette.secondary, 0.35) : palette.secondary;
  const accent = sick ? desaturate(palette.accent, 0.25) : palette.accent;
  const darkCoat = luminanceOf(primary) < 62;
  return {
    outline: darkCoat ? '#111014' : shade(secondary, -0.48),
    dark: darkCoat ? shade(primary, -0.25) : shade(primary, -0.18),
    base: primary,
    light: darkCoat ? shade(primary, 0.16) : shade(primary, 0.2),
    rim: darkCoat ? '#4F4C57' : shade(primary, 0.26),
    accent,
    accentShade: shade(accent, -0.14),
    secondary,
    eye: sick ? desaturate(palette.eye, 0.28) : palette.eye,
    nose: darkCoat ? '#1A1718' : shade(secondary, -0.28),
    pink: sick ? '#C59C98' : '#E29E9C',
  };
}

interface AnimFrame {
  /** 头部与上身呼吸位移（0 或 1） */
  bob: number;
  /** 是否眨眼闭合 */
  blink: boolean;
  /** 轻触欢快眯眼 */
  happy: boolean;
  /** 尾巴摆动偏移（-1, 0, 1） */
  tailShift: number;
  /** 耳尖微动（0 或 1） */
  earTwitch: number;
  /** 轻触跳跃偏移（0 或 -1） */
  hop: number;
  /** 互动进度 0~1 */
  reaction: number;
}

function computeAnim(breed: BreedDefinition, timeMs?: number, petReaction?: number): AnimFrame {
  const reaction = Math.max(0, Math.min(1, petReaction ?? 0));
  const happy = reaction > 0.02;
  if (!timeMs || timeMs <= 0) {
    return {
      bob: 0,
      blink: false,
      happy,
      tailShift: happy ? 1 : 0,
      earTwitch: 0,
      hop: reaction > 0.65 ? -1 : 0,
      reaction,
    };
  }
  const offset = (hashId(breed.id) % 3700) + 180;
  const t = timeMs + offset;
  const breathPhase = (t % 2600) / 2600;
  const bob = breathPhase > 0.52 && breathPhase < 0.88 ? 1 : 0;

  const blinkCycle = t % 4300;
  const blink = !happy && blinkCycle > 3980 && blinkCycle < 4150;

  const earCycle = (t + 900) % 5600;
  const earTwitch = earCycle > 5220 && earCycle < 5400 ? 1 : 0;

  let tailShift = 0;
  if (happy) {
    const fast = Math.floor(timeMs / 125) % 4;
    tailShift = fast === 0 ? -1 : fast === 2 ? 1 : 0;
  } else if (breed.species === 'dog') {
    const wag = Math.floor(t / 320) % 4;
    tailShift = wag === 1 ? 1 : wag === 3 ? -1 : 0;
  } else {
    const flick = (t % 3200) / 3200;
    tailShift = flick > 0.72 && flick < 0.86 ? 1 : flick >= 0.86 && flick < 0.96 ? -1 : 0;
  }

  const hop = reaction > 0.68 ? -1 : 0;
  return { bob, blink, happy, tailShift, earTwitch, hop, reaction };
}

interface AnchorLayout {
  neckX: number;
  neckY: number;
  neckW: number;
  headTopY: number;
  injureX: number;
  injureY: number;
}

/* ================================================================== */
/* 猫咪通用部件工具                                                     */
/* ================================================================== */

function drawCatEyes(
  pen: Pen,
  leftX: number,
  rightX: number,
  y: number,
  leftColor: string,
  rightColor: string,
  s: Shades,
  anim: AnimFrame,
  bigRound = false,
): void {
  if (anim.happy) {
    // 欢快弯弯眯眼 ^ ^
    rect(pen, leftX, y + 1, 1, 1, s.outline);
    rect(pen, leftX + 1, y, 1, 1, s.outline);
    rect(pen, leftX + 2, y + 1, 1, 1, s.outline);
    rect(pen, rightX, y + 1, 1, 1, s.outline);
    rect(pen, rightX + 1, y, 1, 1, s.outline);
    rect(pen, rightX + 2, y + 1, 1, 1, s.outline);
    return;
  }
  if (anim.blink) {
    const w = bigRound ? 3 : 2;
    rect(pen, leftX, y + 1, w, 1, s.outline);
    rect(pen, rightX, y + 1, w, 1, s.outline);
    return;
  }
  if (bigRound) {
    rect(pen, leftX, y, 3, 3, s.outline);
    rect(pen, rightX, y, 3, 3, s.outline);
    rect(pen, leftX, y, 2, 2, leftColor);
    rect(pen, rightX + 1, y, 2, 2, rightColor);
    rect(pen, leftX + 1, y + 1, 1, 1, '#151316');
    rect(pen, rightX + 1, y + 1, 1, 1, '#151316');
    rect(pen, leftX, y, 1, 1, '#FFF9E8');
    rect(pen, rightX + 2, y, 1, 1, '#FFF9E8');
  } else {
    rect(pen, leftX, y, 3, 2, leftColor);
    rect(pen, rightX, y, 3, 2, rightColor);
    rect(pen, leftX + 1, y, 1, 2, '#1A181B');
    rect(pen, rightX + 1, y, 1, 2, '#1A181B');
    rect(pen, leftX, y, 1, 1, '#FFF9E6');
    rect(pen, rightX + 2, y, 1, 1, '#FFF9E6');
  }
}

function drawPointedCatEars(
  pen: Pen,
  leftX: number,
  rightX: number,
  topY: number,
  leftFill: string,
  rightFill: string,
  innerColor: string,
  s: Shades,
  earNotch: boolean | undefined,
  twitch: number,
): void {
  // 左耳（阶梯尖三角 5×5）
  rect(pen, leftX + 1, topY, 2, 1, s.outline);
  rect(pen, leftX, topY + 1, 4, 1, s.outline);
  rect(pen, leftX, topY + 2, 5, 3, s.outline);
  rect(pen, leftX + 1, topY + 1, 2, 1, leftFill);
  rect(pen, leftX + 1, topY + 2, 3, 3, leftFill);
  rect(pen, leftX + 2, topY + 3, 1, 2, innerColor);

  // 右耳（支持耳尖微动）
  const ry = topY + twitch;
  rect(pen, rightX + 2, ry, 2, 1, s.outline);
  rect(pen, rightX + 1, ry + 1, 4, 1, s.outline);
  rect(pen, rightX, topY + 2, 5, 3, s.outline);
  rect(pen, rightX + 2, ry + 1, 2, 1, rightFill);
  rect(pen, rightX + 1, topY + 2, 3, 3, rightFill);
  rect(pen, rightX + 2, topY + 3, 1, 2, innerColor);

  if (earNotch) {
    // TNR 平剪左耳尖
    cut(pen, leftX, topY, 4, 2);
    rect(pen, leftX, topY + 1, 4, 1, s.outline);
  }
}

function drawCurvedCatTail(
  pen: Pen,
  baseX: number,
  baseY: number,
  fill: string,
  tipColor: string,
  s: Shades,
  shift: number,
  ringColor?: string,
  thick = false,
): void {
  const tipX = baseX + 4 + shift;
  const w = thick ? 4 : 3;
  rect(pen, baseX, baseY, 4, 3, s.outline);
  rect(pen, baseX + 2, baseY - 3, w, 4, s.outline);
  rect(pen, baseX + 3 + Math.max(0, shift), baseY - 6, w, 4, s.outline);
  rect(pen, tipX - 1, baseY - 8, w, 3, s.outline);

  rect(pen, baseX + 1, baseY + 1, 2, 1, fill);
  rect(pen, baseX + 3, baseY - 2, thick ? 2 : 1, 3, ringColor ?? fill);
  rect(pen, baseX + 4 + Math.max(0, shift), baseY - 5, thick ? 2 : 1, 3, fill);
  rect(pen, tipX, baseY - 7, thick ? 2 : 1, 2, tipColor);
}

/* ================================================================== */
/* 12 种猫独立绘制                                                      */
/* ================================================================== */

function drawCatBreed(
  pen: Pen,
  breed: BreedDefinition,
  s: Shades,
  look: PetLook,
  anim: AnimFrame,
): AnchorLayout {
  const hy = anim.bob + anim.hop;
  const by = anim.hop;

  switch (breed.id) {
    /* 1. 狸花猫：经典野性虎斑、额头 M 纹、眼线纹、环纹尾 */
    case 'cat-lihua': {
      drawCurvedCatTail(pen, 21, 22 + by, s.base, s.outline, s, anim.tailShift, s.secondary);
      // 矫健躯干
      roundedBox(pen, 9, 17 + by, 14, 10, s.outline, s.base);
      // 虎斑侧肋条纹 + 浅色胸腹
      rect(pen, 13, 19 + by, 6, 6, s.accent);
      rect(pen, 10, 19 + by, 2, 1, s.secondary);
      rect(pen, 10, 22 + by, 3, 1, s.secondary);
      rect(pen, 20, 19 + by, 2, 1, s.secondary);
      rect(pen, 19, 22 + by, 3, 1, s.secondary);
      // 四肢与白爪尖
      rect(pen, 10, 26 + by, 4, 3, s.outline);
      rect(pen, 18, 26 + by, 4, 3, s.outline);
      rect(pen, 11, 26 + by, 2, 2, s.base);
      rect(pen, 19, 26 + by, 2, 2, s.base);
      rect(pen, 11, 28 + by, 2, 1, s.accent);
      rect(pen, 19, 28 + by, 2, 1, s.accent);

      drawPointedCatEars(pen, 8, 19, 4 + hy, s.base, s.base, s.accent, s, look.earNotch, anim.earTwitch);
      roundedBox(pen, 8, 8 + hy, 16, 10, s.outline, s.base, s.light);
      // 标志性额头 M 虎斑纹 + 颊侧双眼线
      rect(pen, 13, 9 + hy, 1, 3, s.secondary);
      rect(pen, 15, 10 + hy, 2, 2, s.secondary);
      rect(pen, 18, 9 + hy, 1, 3, s.secondary);
      rect(pen, 14, 9 + hy, 4, 1, s.secondary);
      rect(pen, 9, 13 + hy, 2, 1, s.secondary);
      rect(pen, 9, 15 + hy, 2, 1, s.secondary);
      rect(pen, 21, 13 + hy, 2, 1, s.secondary);
      rect(pen, 21, 15 + hy, 2, 1, s.secondary);

      drawCatEyes(pen, 10, 19, 12 + hy, s.eye, s.eye, s, anim);
      rect(pen, 13, 14 + hy, 6, 3, s.accent);
      rect(pen, 15, 14 + hy, 2, 1, '#C77A6E');
      return { neckX: 10, neckY: 17 + by, neckW: 12, headTopY: 4 + hy, injureX: 18, injureY: 21 + by };
    }

    /* 2. 橘猫：「十橘九胖」梨形圆肚、宽腮、白围兜与白手套、粗橘环尾 */
    case 'cat-orange': {
      drawCurvedCatTail(pen, 22, 22 + by, s.base, s.accent, s, anim.tailShift, s.secondary, true);
      // 胖梨形下宽躯干（上窄 16，下宽 18）
      roundedBox(pen, 8, 17 + by, 16, 10, s.outline, s.base);
      roundedBox(pen, 7, 20 + by, 18, 7, s.outline, s.base);
      // 橘虎斑纹 + 大块奶白圆肚围兜
      rect(pen, 12, 18 + by, 8, 2, s.accent);
      rect(pen, 11, 20 + by, 10, 6, s.accent);
      rect(pen, 8, 21 + by, 3, 1, s.secondary);
      rect(pen, 8, 23 + by, 2, 1, s.secondary);
      rect(pen, 21, 21 + by, 3, 1, s.secondary);
      rect(pen, 22, 23 + by, 2, 1, s.secondary);
      // 敦实白爪
      rect(pen, 9, 26 + by, 4, 3, s.outline);
      rect(pen, 19, 26 + by, 4, 3, s.outline);
      rect(pen, 10, 27 + by, 2, 2, s.accent);
      rect(pen, 20, 27 + by, 2, 2, s.accent);

      drawPointedCatEars(pen, 8, 19, 5 + hy, s.base, s.base, s.pink, s, look.earNotch, anim.earTwitch);
      // 发腮圆润橘猫脸（宽 18）
      roundedBox(pen, 7, 8 + hy, 18, 10, s.outline, s.base, s.light);
      // 额头橘纹 + 奶白口鼻倒三角
      rect(pen, 13, 9 + hy, 1, 2, s.secondary);
      rect(pen, 15, 9 + hy, 2, 3, s.secondary);
      rect(pen, 18, 9 + hy, 1, 2, s.secondary);
      rect(pen, 13, 13 + hy, 6, 4, s.accent);
      rect(pen, 12, 15 + hy, 8, 2, s.accent);
      drawCatEyes(pen, 10, 19, 12 + hy, s.eye, s.eye, s, anim);
      rect(pen, 15, 14 + hy, 2, 1, s.pink);
      return { neckX: 9, neckY: 17 + by, neckW: 14, headTopY: 5 + hy, injureX: 19, injureY: 21 + by };
    }

    /* 3. 三花 / 玳瑁：纤巧体态 + 鲜明不对称黑/橘/白拼块（灰度下仍具三阶明度对比） */
    case 'cat-calico': {
      // 双色拼接灵巧S尾
      drawCurvedCatTail(pen, 20, 22 + by, s.secondary, s.accent, s, anim.tailShift, s.secondary);
      // 纤细躯干（宽 12）
      roundedBox(pen, 10, 17 + by, 12, 10, s.outline, s.base);
      // 背部不对称大块黑斑 + 橘斑
      rect(pen, 11, 18 + by, 4, 4, s.secondary);
      rect(pen, 17, 20 + by, 4, 4, s.accent);
      // 纤巧四肢
      rect(pen, 10, 26 + by, 4, 3, s.outline);
      rect(pen, 18, 26 + by, 4, 3, s.outline);
      rect(pen, 11, 27 + by, 2, 2, s.base);
      rect(pen, 19, 27 + by, 2, 2, s.accent);

      // 左耳墨黑，右耳暖橘
      drawPointedCatEars(pen, 8, 19, 4 + hy, s.secondary, s.accent, s.pink, s, look.earNotch, anim.earTwitch);
      roundedBox(pen, 8, 8 + hy, 16, 10, s.outline, s.base);
      // 左额黑海盗斑 + 右额橘色花斑
      rect(pen, 9, 9 + hy, 6, 5, s.secondary);
      rect(pen, 17, 9 + hy, 6, 4, s.accent);
      rect(pen, 18, 13 + hy, 4, 2, s.accent);
      drawCatEyes(pen, 10, 19, 12 + hy, s.eye, s.eye, s, anim);
      rect(pen, 15, 14 + hy, 2, 1, s.pink);
      rect(pen, 15, 15 + hy, 2, 1, '#C5A996');
      return { neckX: 11, neckY: 17 + by, neckW: 10, headTopY: 4 + hy, injureX: 16, injureY: 21 + by };
    }

    /* 4. 玄猫：修长端坐黑豹剪影、高耸尖耳、幽亮金瞳、修长问号鞭尾 + 月光冷边高光 */
    case 'cat-black': {
      // 高挑弯曲长鞭尾
      const ts = anim.tailShift;
      rect(pen, 20, 23 + by, 4, 3, s.outline);
      rect(pen, 22, 18 + by, 3, 6, s.outline);
      rect(pen, 23 + ts, 13 + by, 3, 6, s.outline);
      rect(pen, 21 + ts, 11 + by, 4, 3, s.outline);
      rect(pen, 21, 24 + by, 2, 1, s.base);
      rect(pen, 23, 19 + by, 1, 4, s.base);
      rect(pen, 24 + ts, 14 + by, 1, 4, s.rim);
      rect(pen, 22 + ts, 12 + by, 2, 1, s.rim);

      // 修长高挑坐姿躯干（窄 10，高 13）
      roundedBox(pen, 11, 15 + by, 10, 12, s.outline, s.base, s.rim);
      rect(pen, 12, 16 + by, 1, 9, s.rim);
      // 并拢修长前肢
      rect(pen, 11, 26 + by, 4, 3, s.outline);
      rect(pen, 17, 26 + by, 4, 3, s.outline);
      rect(pen, 12, 26 + by, 2, 2, s.base);
      rect(pen, 18, 26 + by, 2, 2, s.base);
      rect(pen, 12, 28 + by, 2, 1, s.rim);
      rect(pen, 18, 28 + by, 2, 1, s.rim);

      // 高耸修长黑猫尖耳
      drawPointedCatEars(pen, 9, 18, 2 + hy, s.base, s.base, s.accent, s, look.earNotch, anim.earTwitch);
      rect(pen, 10, 3 + hy, 1, 2, s.rim);
      rect(pen, 21, 3 + hy, 1, 2, s.rim);
      // 清瘦楔形黑猫头
      roundedBox(pen, 9, 6 + hy, 14, 10, s.outline, s.base, s.rim);
      // 醒目满月金瞳
      drawCatEyes(pen, 10, 19, 10 + hy, '#F0C04A', '#F0C04A', s, anim);
      rect(pen, 15, 13 + hy, 2, 1, s.rim);
      return { neckX: 11, neckY: 15 + by, neckW: 10, headTopY: 2 + hy, injureX: 16, injureY: 20 + by };
    }

    /* 5. 奶牛猫：燕尾服黑白礼服、闪电白鼻梁、白领结胸衣、四只白手套、白灯笼尾尖 */
    case 'cat-tuxedo': {
      // 高翘警长尾（尾尖雪白）
      drawCurvedCatTail(pen, 21, 22 + by, s.base, s.accent, s, anim.tailShift);
      roundedBox(pen, 9, 17 + by, 14, 10, s.outline, s.base, s.rim);
      // 燕尾服白色V字礼服胸衬
      rect(pen, 13, 18 + by, 6, 2, s.accent);
      rect(pen, 14, 20 + by, 4, 5, s.accent);
      // 四只醒目白手套
      rect(pen, 10, 26 + by, 4, 3, s.outline);
      rect(pen, 18, 26 + by, 4, 3, s.outline);
      rect(pen, 11, 27 + by, 2, 2, s.accent);
      rect(pen, 19, 27 + by, 2, 2, s.accent);

      drawPointedCatEars(pen, 8, 19, 4 + hy, s.base, s.base, '#5B4B52', s, look.earNotch, anim.earTwitch);
      roundedBox(pen, 8, 8 + hy, 16, 10, s.outline, s.base, s.rim);
      // 黑侠面罩 + 俏皮偏斜白色倒V闪电鼻梁与白下巴
      rect(pen, 15, 11 + hy, 2, 3, s.accent);
      rect(pen, 13, 14 + hy, 6, 3, s.accent);
      rect(pen, 11, 15 + hy, 10, 2, s.accent);
      drawCatEyes(pen, 10, 19, 12 + hy, s.eye, s.eye, s, anim);
      rect(pen, 15, 14 + hy, 2, 1, s.pink);
      // 黑下巴小美人痣
      rect(pen, 16, 16 + hy, 1, 1, s.base);
      return { neckX: 10, neckY: 17 + by, neckW: 12, headTopY: 4 + hy, injureX: 18, injureY: 21 + by };
    }

    /* 6. 纯白 / 异瞳：优雅雪白长绒尾、透粉耳廓、左冰蓝右琥珀金鸳鸯异瞳 */
    case 'cat-white': {
      // 蓬松柔顺白羽尾
      drawCurvedCatTail(pen, 21, 22 + by, s.base, '#FFFFFF', s, anim.tailShift, s.secondary, true);
      roundedBox(pen, 9, 17 + by, 14, 10, s.outline, s.base, '#FFFFFF');
      // 柔和银灰立体阴影与胸前绒毛褶
      rect(pen, 10, 23 + by, 12, 3, s.secondary);
      rect(pen, 12, 18 + by, 8, 5, '#FFFFFF');
      rect(pen, 14, 19 + by, 1, 2, s.secondary);
      rect(pen, 17, 19 + by, 1, 2, s.secondary);

      rect(pen, 10, 26 + by, 4, 3, s.outline);
      rect(pen, 18, 26 + by, 4, 3, s.outline);
      rect(pen, 11, 27 + by, 2, 2, '#FFFFFF');
      rect(pen, 19, 27 + by, 2, 2, '#FFFFFF');

      drawPointedCatEars(pen, 8, 19, 4 + hy, s.base, s.base, s.pink, s, look.earNotch, anim.earTwitch);
      roundedBox(pen, 8, 8 + hy, 16, 10, s.outline, s.base, '#FFFFFF');
      // 脸颊两侧灵动小绒毛尖
      rect(pen, 7, 13 + hy, 1, 2, s.outline);
      rect(pen, 24, 13 + hy, 1, 2, s.outline);
      rect(pen, 8, 13 + hy, 1, 2, '#FFFFFF');
      rect(pen, 23, 13 + hy, 1, 2, '#FFFFFF');
      // 真·鸳鸯异瞳（左冰蓝 #58A8EA，右琥珀金 #E8B145）
      drawCatEyes(pen, 10, 19, 12 + hy, '#58A8EA', '#E8B145', s, anim, true);
      rect(pen, 15, 15 + hy, 2, 1, s.pink);
      return { neckX: 10, neckY: 17 + by, neckW: 12, headTopY: 4 + hy, injureX: 18, injureY: 21 + by };
    }

    /* 7. 英短 / 美短：超宽发腮苹果圆包子脸（宽 20）、宽距小圆耳、短粗壮实矮胖身与粗圆尾 */
    case 'cat-bsh': {
      // 粗圆短毛棒槌尾
      drawCurvedCatTail(pen, 22, 23 + by, s.base, s.dark, s, anim.tailShift, undefined, true);
      // 矮壮敦实宽胸躯干（宽 18）
      roundedBox(pen, 7, 18 + by, 18, 9, s.outline, s.base, s.light);
      rect(pen, 11, 20 + by, 10, 5, s.accent);
      // 粗壮短柱腿
      rect(pen, 9, 26 + by, 5, 3, s.outline);
      rect(pen, 18, 26 + by, 5, 3, s.outline);
      rect(pen, 10, 27 + by, 3, 2, s.base);
      rect(pen, 19, 27 + by, 3, 2, s.base);

      // 宽距小圆耳（矮圆弧而非尖三角）
      rect(pen, 6, 5 + hy, 4, 4, s.outline);
      rect(pen, 22, 5 + hy + anim.earTwitch, 4, 4, s.outline);
      rect(pen, 7, 6 + hy, 2, 2, s.base);
      rect(pen, 23, 6 + hy + anim.earTwitch, 2, 2, s.base);
      if (look.earNotch) {
        cut(pen, 6, 5 + hy, 3, 1);
      }

      // 超宽圆鼓鼓发腮大圆头（宽 20！）
      roundedBox(pen, 6, 8 + hy, 20, 11, s.outline, s.base, s.light);
      // 鼓鼓腮帮圆弧加深 + 饱满花生须垫
      rect(pen, 5, 13 + hy, 2, 4, s.outline);
      rect(pen, 25, 13 + hy, 2, 4, s.outline);
      rect(pen, 6, 13 + hy, 2, 3, s.base);
      rect(pen, 24, 13 + hy, 2, 3, s.base);
      rect(pen, 12, 15 + hy, 8, 2, s.accent);

      // 铜金色大圆眼
      drawCatEyes(pen, 9, 20, 11 + hy, s.eye, s.eye, s, anim, true);
      rect(pen, 15, 14 + hy, 2, 1, '#585E70');
      return { neckX: 8, neckY: 18 + by, neckW: 16, headTopY: 5 + hy, injureX: 19, injureY: 22 + by };
    }

    /* 8. 布偶猫：炸毛长颊边鬓毛、雪白大围脖胸毛、深摩卡倒 V 开脸面罩、松鼠般蓬松大羽尾 */
    case 'cat-ragdoll': {
      // 超大蓬松松鼠羽尾（宽 6）
      const ts = anim.tailShift;
      roundedBox(pen, 21, 13 + by, 7, 13, s.outline, s.secondary);
      rect(pen, 22 + Math.max(0, ts), 14 + by, 4, 10, s.secondary);
      rect(pen, 23 + Math.max(0, ts), 15 + by, 2, 6, shade(s.secondary, 0.16));

      // 长毛蓬松躯干 + 摩卡背鞍 + 雪白蓬松狮鬃胸围脖
      roundedBox(pen, 8, 17 + by, 16, 10, s.outline, s.base);
      rect(pen, 9, 19 + by, 3, 6, s.secondary);
      rect(pen, 20, 19 + by, 3, 6, s.secondary);
      // 胸前大围脖锯齿绒毛
      rect(pen, 10, 17 + by, 12, 5, '#FAF7F2');
      rect(pen, 9, 18 + by, 14, 3, '#FAF7F2');
      rect(pen, 12, 22 + by, 8, 3, '#FAF7F2');

      rect(pen, 10, 26 + by, 4, 3, s.outline);
      rect(pen, 18, 26 + by, 4, 3, s.outline);
      rect(pen, 11, 27 + by, 2, 2, '#FAF7F2');
      rect(pen, 19, 27 + by, 2, 2, '#FAF7F2');

      // 深摩卡色耳 + 耳内白簇毛
      drawPointedCatEars(pen, 8, 19, 4 + hy, s.secondary, s.secondary, '#FAF7F2', s, look.earNotch, anim.earTwitch);
      roundedBox(pen, 8, 8 + hy, 16, 10, s.outline, s.secondary);
      // 脸颊两侧向外炸开的长毛鬓角簇
      rect(pen, 5, 12 + hy, 3, 2, s.outline);
      rect(pen, 6, 14 + hy, 2, 2, s.outline);
      rect(pen, 24, 12 + hy, 3, 2, s.outline);
      rect(pen, 24, 14 + hy, 2, 2, s.outline);
      rect(pen, 6, 13 + hy, 3, 2, '#FAF7F2');
      rect(pen, 23, 13 + hy, 3, 2, '#FAF7F2');

      // 经典正开脸对称白色倒 V 面罩
      rect(pen, 15, 10 + hy, 2, 2, '#FAF7F2');
      rect(pen, 14, 12 + hy, 4, 2, '#FAF7F2');
      rect(pen, 12, 14 + hy, 8, 3, '#FAF7F2');
      rect(pen, 10, 15 + hy, 12, 2, '#FAF7F2');

      drawCatEyes(pen, 10, 19, 11 + hy, s.eye, s.eye, s, anim, true);
      rect(pen, 15, 14 + hy, 2, 1, s.pink);
      return { neckX: 9, neckY: 17 + by, neckW: 14, headTopY: 4 + hy, injureX: 19, injureY: 22 + by };
    }

    /* 9. 斯芬克斯无毛猫：超大斜展精灵蝙蝠耳、耳廓横褶、窄尖下巴楔形头、额头/肚皮皮肤褶皱、细长鼠尾 */
    case 'cat-sphynx': {
      // 1px 极细卷曲无毛鼠尾
      const ts = anim.tailShift;
      rect(pen, 21, 24 + by, 4, 2, s.outline);
      rect(pen, 24, 19 + by, 2, 6, s.outline);
      rect(pen, 23 + ts, 16 + by, 3, 3, s.outline);
      rect(pen, 21, 24 + by, 3, 1, s.secondary);
      rect(pen, 24, 19 + by, 1, 5, s.secondary);

      // 瘦削收腰无毛躯干（宽 12）+ 腹部皮肤褶纹
      roundedBox(pen, 10, 17 + by, 12, 10, s.outline, s.base);
      rect(pen, 13, 19 + by, 6, 6, s.accent);
      rect(pen, 12, 18 + by, 8, 1, s.secondary);
      rect(pen, 13, 21 + by, 6, 1, s.secondary);
      rect(pen, 14, 23 + by, 4, 1, s.secondary);

      // 细长骨骼感四肢
      rect(pen, 10, 25 + by, 3, 4, s.outline);
      rect(pen, 19, 25 + by, 3, 4, s.outline);
      rect(pen, 11, 25 + by, 1, 3, s.base);
      rect(pen, 20, 25 + by, 1, 3, s.base);

      // 巨型外展蝙蝠精灵耳（7×7，带耳内横褶纹！）
      rect(pen, 4, 2 + hy, 5, 2, s.outline);
      rect(pen, 4, 4 + hy, 6, 6, s.outline);
      rect(pen, 5, 3 + hy, 3, 6, s.accent);
      rect(pen, 6, 5 + hy, 2, 1, s.secondary);
      rect(pen, 6, 7 + hy, 2, 1, s.secondary);

      const ry = 2 + hy + anim.earTwitch;
      rect(pen, 23, ry, 5, 2, s.outline);
      rect(pen, 22, ry + 2, 6, 6, s.outline);
      rect(pen, 24, ry + 1, 3, 6, s.accent);
      rect(pen, 24, ry + 3, 2, 1, s.secondary);
      rect(pen, 24, ry + 5, 2, 1, s.secondary);
      if (look.earNotch) {
        cut(pen, 4, 2 + hy, 4, 2);
        rect(pen, 4, 3 + hy, 4, 1, s.outline);
      }

      // 上宽下窄倒梯形精灵楔形脸
      roundedBox(pen, 9, 7 + hy, 14, 7, s.outline, s.base);
      roundedBox(pen, 11, 12 + hy, 10, 6, s.outline, s.base);
      rect(pen, 10, 8 + hy, 12, 6, s.base);
      // 额头三道清晰皮肤抬头纹
      rect(pen, 13, 8 + hy, 6, 1, s.secondary);
      rect(pen, 14, 10 + hy, 4, 1, s.secondary);
      drawCatEyes(pen, 10, 19, 11 + hy, s.eye, s.eye, s, anim);
      rect(pen, 15, 14 + hy, 2, 1, s.secondary);
      return { neckX: 11, neckY: 17 + by, neckW: 10, headTopY: 2 + hy, injureX: 17, injureY: 21 + by };
    }

    /* 10. 苏格兰折耳猫：浑圆猫头鹰穹顶头（完全无竖立尖耳，双耳贴头下折）、揣手团坐圆身、无辜大圆眼 */
    case 'cat-fold': {
      drawCurvedCatTail(pen, 21, 23 + by, s.base, s.secondary, s, anim.tailShift, undefined, true);
      // 团坐圆润身躯
      roundedBox(pen, 8, 17 + by, 16, 11, s.outline, s.base, s.light);
      rect(pen, 12, 19 + by, 8, 7, s.accent);
      // 团在身前的圆爪
      rect(pen, 10, 26 + by, 5, 3, s.outline);
      rect(pen, 17, 26 + by, 5, 3, s.outline);
      rect(pen, 11, 27 + by, 3, 2, s.accent);
      rect(pen, 18, 27 + by, 3, 2, s.accent);

      // 浑圆无尖角猫头鹰圆顶头
      roundedBox(pen, 8, 7 + hy, 16, 11, s.outline, s.base, s.light);
      rect(pen, 11, 6 + hy, 10, 2, s.outline);
      rect(pen, 12, 7 + hy, 8, 2, s.light);

      // 紧贴脑侧向下折叠的小折耳盖（绝不向上凸起！）
      rect(pen, 6, 8 + hy, 4, 3, s.outline);
      rect(pen, 7, 9 + hy, 2, 1, s.secondary);
      rect(pen, 22, 8 + hy + anim.earTwitch, 4, 3, s.outline);
      rect(pen, 23, 9 + hy + anim.earTwitch, 2, 1, s.secondary);
      if (look.earNotch) {
        cut(pen, 6, 8 + hy, 2, 2);
      }

      // 大圆无辜琥珀眼 + 软白嘴垫
      drawCatEyes(pen, 10, 19, 11 + hy, s.eye, s.eye, s, anim, true);
      rect(pen, 13, 15 + hy, 6, 2, s.accent);
      rect(pen, 15, 14 + hy, 2, 1, s.pink);
      return { neckX: 9, neckY: 17 + by, neckW: 14, headTopY: 6 + hy, injureX: 18, injureY: 22 + by };
    }

    /* 11. 加菲 / 波斯扁脸猫：扁宽方圆大脸、波斯蓬松腮毛、鼻头挤在两眼正中、委屈八字嘴褶与泪痕线 */
    case 'cat-garfield': {
      // 低垂蓬松粗大波斯尾
      roundedBox(pen, 22, 20 + by, 6, 8, s.outline, s.base);
      rect(pen, 24 + Math.max(0, anim.tailShift), 21 + by, 3, 5, s.secondary);

      // 矮胖宽阔波斯长毛躯干（宽 18）
      roundedBox(pen, 7, 18 + by, 18, 10, s.outline, s.base, s.light);
      rect(pen, 11, 20 + by, 10, 6, s.accent);
      rect(pen, 9, 20 + by, 2, 1, s.secondary);
      rect(pen, 21, 20 + by, 2, 1, s.secondary);

      rect(pen, 9, 26 + by, 5, 3, s.outline);
      rect(pen, 18, 26 + by, 5, 3, s.outline);
      rect(pen, 10, 27 + by, 3, 2, s.accent);
      rect(pen, 19, 27 + by, 3, 2, s.accent);

      // 极宽距低矮小圆耳
      rect(pen, 6, 6 + hy, 4, 3, s.outline);
      rect(pen, 22, 6 + hy + anim.earTwitch, 4, 3, s.outline);
      rect(pen, 7, 7 + hy, 2, 1, s.secondary);
      rect(pen, 23, 7 + hy + anim.earTwitch, 2, 1, s.secondary);
      if (look.earNotch) cut(pen, 6, 6 + hy, 2, 2);

      // 扁平宽阔方圆加菲头（宽 20，高 10）+ 腮边蓬松毛簇
      roundedBox(pen, 6, 8 + hy, 20, 10, s.outline, s.base, s.light);
      rect(pen, 5, 13 + hy, 2, 3, s.outline);
      rect(pen, 25, 13 + hy, 2, 3, s.outline);
      rect(pen, 6, 13 + hy, 2, 2, s.accent);
      rect(pen, 24, 13 + hy, 2, 2, s.accent);

      // 宽距圆眼
      drawCatEyes(pen, 8, 21, 11 + hy, s.eye, s.eye, s, anim, true);
      // 标志性朝天扁鼻（直接推高到两眼水平线 y=12！）+ 倒八字委屈包子嘴褶 + 泪沟线
      rect(pen, 12, 13 + hy, 8, 4, s.accent);
      rect(pen, 15, 12 + hy, 2, 1, '#B35D56');
      rect(pen, 14, 14 + hy, 1, 1, s.secondary);
      rect(pen, 17, 14 + hy, 1, 1, s.secondary);
      rect(pen, 13, 15 + hy, 1, 1, s.secondary);
      rect(pen, 18, 15 + hy, 1, 1, s.secondary);
      rect(pen, 11, 14 + hy, 1, 2, s.secondary);
      rect(pen, 20, 14 + hy, 1, 2, s.secondary);
      return { neckX: 8, neckY: 18 + by, neckW: 16, headTopY: 6 + hy, injureX: 19, injureY: 22 + by };
    }

    /* 12. 暹罗猫：修长高腿芭蕾体态、大外展尖耳、倒三角东方楔形脸、海豹重点色黑脸/黑耳/黑长靴/黑细尾 */
    default: {
      // 修长海豹深褐细鞭尾
      drawCurvedCatTail(pen, 20, 21 + by, s.accent, s.accent, s, anim.tailShift);

      // 纤瘦高挑象牙米白躯干 + 修长深色长靴四肢（腿高 6px！）
      roundedBox(pen, 10, 15 + by, 12, 9, s.outline, s.base, s.light);
      rect(pen, 11, 23 + by, 3, 6, s.outline);
      rect(pen, 18, 23 + by, 3, 6, s.outline);
      rect(pen, 12, 23 + by, 1, 2, s.base);
      rect(pen, 19, 23 + by, 1, 2, s.base);
      // 重点色深巧克力长靴爪
      rect(pen, 12, 25 + by, 1, 4, s.accent);
      rect(pen, 19, 25 + by, 1, 4, s.accent);

      // 大号外展海豹深色尖耳
      drawPointedCatEars(pen, 7, 20, 3 + hy, s.accent, s.accent, s.secondary, s, look.earNotch, anim.earTwitch);

      // 倒三角东方尖脸（上宽 16，下收窄 12）
      roundedBox(pen, 8, 7 + hy, 16, 6, s.outline, s.base, s.light);
      roundedBox(pen, 10, 11 + hy, 12, 6, s.outline, s.base);
      rect(pen, 9, 8 + hy, 14, 5, s.base);
      // 浓郁海豹重点色菱形黑脸面罩
      rect(pen, 11, 9 + hy, 10, 6, s.accent);
      rect(pen, 13, 8 + hy, 6, 8, s.accent);
      // 清澈宝石蓝眼
      drawCatEyes(pen, 10, 19, 10 + hy, s.eye, s.eye, s, anim);
      rect(pen, 15, 13 + hy, 2, 1, '#1E1510');
      return { neckX: 11, neckY: 15 + by, neckW: 10, headTopY: 3 + hy, injureX: 16, injureY: 19 + by };
    }
  }
}

/* ================================================================== */
/* 狗狗通用部件工具                                                     */
/* ================================================================== */

function drawDogEyes(
  pen: Pen,
  leftX: number,
  rightX: number,
  y: number,
  eyeColor: string,
  s: Shades,
  anim: AnimFrame,
): void {
  if (anim.happy) {
    rect(pen, leftX, y + 1, 1, 1, s.outline);
    rect(pen, leftX + 1, y, 1, 1, s.outline);
    rect(pen, leftX + 2, y + 1, 1, 1, s.outline);
    rect(pen, rightX, y + 1, 1, 1, s.outline);
    rect(pen, rightX + 1, y, 1, 1, s.outline);
    rect(pen, rightX + 2, y + 1, 1, 1, s.outline);
    return;
  }
  if (anim.blink) {
    rect(pen, leftX, y + 1, 2, 1, s.outline);
    rect(pen, rightX, y + 1, 2, 1, s.outline);
    return;
  }
  rect(pen, leftX, y, 2, 2, eyeColor);
  rect(pen, rightX, y, 2, 2, eyeColor);
  rect(pen, leftX, y, 1, 1, '#FFF9E8');
  rect(pen, rightX + 1, y, 1, 1, '#FFF9E8');
}

function drawSickleDogTail(
  pen: Pen,
  baseX: number,
  baseY: number,
  outerColor: string,
  innerColor: string,
  s: Shades,
  shift: number,
): void {
  // 中华田园犬标志性高翘镰刀金钱尾
  rect(pen, baseX, baseY, 4, 3, s.outline);
  rect(pen, baseX + 2, baseY - 4, 3, 5, s.outline);
  rect(pen, baseX + 1 + shift, baseY - 6, 4, 3, s.outline);
  rect(pen, baseX + 1, baseY + 1, 2, 1, outerColor);
  rect(pen, baseX + 3, baseY - 3, 1, 4, outerColor);
  rect(pen, baseX + 2, baseY - 3, 1, 3, innerColor);
  rect(pen, baseX + 2 + shift, baseY - 5, 2, 1, outerColor);
}

/* ================================================================== */
/* 12 种狗独立绘制                                                      */
/* ================================================================== */

function drawDogBreed(
  pen: Pen,
  breed: BreedDefinition,
  s: Shades,
  look: PetLook,
  anim: AnimFrame,
): AnchorLayout {
  const hy = anim.bob + anim.hop;
  const by = anim.hop;

  switch (breed.id) {
    /* 1. 中华田园犬 · 大黄：半立外展元宝耳、黄背白肚白下颌、高翘镰刀尾 */
    case 'dog-tugou': {
      drawSickleDogTail(pen, 22, 19 + by, s.base, s.accent, s, anim.tailShift);
      roundedBox(pen, 8, 16 + by, 16, 10, s.outline, s.base, s.light);
      rect(pen, 11, 18 + by, 10, 6, s.accent);
      rect(pen, 9, 25 + by, 4, 4, s.outline);
      rect(pen, 19, 25 + by, 4, 4, s.outline);
      rect(pen, 10, 25 + by, 2, 3, s.base);
      rect(pen, 20, 25 + by, 2, 3, s.base);
      rect(pen, 10, 28 + by, 2, 1, s.accent);
      rect(pen, 20, 28 + by, 2, 1, s.accent);

      // 半折外撇田园元宝耳
      rect(pen, 6, 5 + hy, 5, 4, s.outline);
      rect(pen, 5, 6 + hy, 2, 3, s.outline);
      rect(pen, 7, 6 + hy, 3, 2, s.secondary);
      rect(pen, 21, 5 + hy + anim.earTwitch, 5, 4, s.outline);
      rect(pen, 25, 6 + hy + anim.earTwitch, 2, 3, s.outline);
      rect(pen, 22, 6 + hy + anim.earTwitch, 3, 2, s.secondary);
      if (look.earNotch) cut(pen, 5, 5 + hy, 3, 2);

      roundedBox(pen, 8, 7 + hy, 16, 10, s.outline, s.base, s.light);
      // 浅色眉弓 + 凸出立体口吻
      rect(pen, 10, 9 + hy, 3, 1, s.accent);
      rect(pen, 19, 9 + hy, 3, 1, s.accent);
      drawDogEyes(pen, 10, 20, 10 + hy, s.eye, s, anim);
      roundedBox(pen, 11, 12 + hy, 10, 5, s.outline, s.accent);
      rect(pen, 14, 12 + hy, 4, 2, '#231C18');
      if (anim.happy) rect(pen, 15, 16 + hy, 2, 2, s.pink);
      return { neckX: 9, neckY: 16 + by, neckW: 14, headTopY: 5 + hy, injureX: 18, injureY: 20 + by };
    }

    /* 2. 中华田园犬 · 四眼铁包金：劲健立耳黑犬、醒目双金黄圆眉点（四眼）、铁锈金吻颊与四蹄 */
    case 'dog-black-tugou': {
      drawSickleDogTail(pen, 22, 19 + by, s.base, s.accent, s, anim.tailShift);
      roundedBox(pen, 8, 16 + by, 16, 10, s.outline, s.base, s.rim);
      // 铁包金胸前金棕元宝甲
      rect(pen, 11, 18 + by, 4, 4, s.accent);
      rect(pen, 17, 18 + by, 4, 4, s.accent);
      rect(pen, 14, 19 + by, 4, 3, s.accent);
      // 铁锈金四肢小腿（铁包金标志）
      rect(pen, 9, 25 + by, 4, 4, s.outline);
      rect(pen, 19, 25 + by, 4, 4, s.outline);
      rect(pen, 10, 25 + by, 2, 1, s.base);
      rect(pen, 20, 25 + by, 2, 1, s.base);
      rect(pen, 10, 26 + by, 2, 3, s.accent);
      rect(pen, 20, 26 + by, 2, 3, s.accent);

      // 警觉竖立尖三角耳
      drawPointedCatEars(pen, 8, 19, 3 + hy, s.base, s.base, s.accent, s, look.earNotch, anim.earTwitch);
      roundedBox(pen, 8, 7 + hy, 16, 10, s.outline, s.base, s.rim);
      // 标志性「四眼」双金豆眉点！
      rect(pen, 11, 8 + hy, 2, 2, s.accent);
      rect(pen, 19, 8 + hy, 2, 2, s.accent);
      // 脸颊金棕包边与口吻
      rect(pen, 9, 13 + hy, 3, 3, s.accent);
      rect(pen, 20, 13 + hy, 3, 3, s.accent);
      drawDogEyes(pen, 10, 20, 10 + hy, '#D89B48', s, anim);
      roundedBox(pen, 11, 12 + hy, 10, 5, s.outline, s.accent);
      rect(pen, 13, 12 + hy, 6, 2, '#141214');
      if (anim.happy) rect(pen, 15, 16 + hy, 2, 2, s.pink);
      return { neckX: 9, neckY: 16 + by, neckW: 14, headTopY: 3 + hy, injureX: 18, injureY: 20 + by };
    }

    /* 3. 混血串串小土狗：左立右垂不对称阴阳耳、独眼海盗深褐眼圈斑、杂毛碎须、花背斑与单只白袜爪 */
    case 'dog-mixed-pup': {
      // 俏皮摇摆小短弯尾
      rect(pen, 21, 20 + by, 4, 3, s.outline);
      rect(pen, 23 + anim.tailShift, 18 + by, 3, 3, s.outline);
      rect(pen, 22, 21 + by, 2, 1, s.secondary);
      rect(pen, 24 + anim.tailShift, 19 + by, 1, 1, s.accent);

      // 小巧躯干 + 背部不对称花斑
      roundedBox(pen, 9, 18 + by, 14, 8, s.outline, s.base, s.light);
      rect(pen, 11, 19 + by, 5, 4, s.secondary);
      rect(pen, 13, 21 + by, 6, 4, s.accent);
      // 左白袜爪 + 右褐爪
      rect(pen, 10, 25 + by, 4, 4, s.outline);
      rect(pen, 18, 25 + by, 4, 4, s.outline);
      rect(pen, 11, 26 + by, 2, 3, s.accent);
      rect(pen, 19, 26 + by, 2, 3, s.base);

      // 左耳精神竖立，右耳软萌前折下垂（一目了然的串串特征！）
      rect(pen, 9, 5 + hy, 4, 4, s.outline);
      rect(pen, 10, 6 + hy, 2, 3, s.secondary);
      rect(pen, 21, 8 + hy + anim.earTwitch, 5, 6, s.outline);
      rect(pen, 22, 9 + hy + anim.earTwitch, 3, 4, s.secondary);
      if (look.earNotch) cut(pen, 9, 5 + hy, 2, 2);

      roundedBox(pen, 8, 8 + hy, 15, 10, s.outline, s.base, s.light);
      // 嘴边杂毛小乱须 + 左眼海盗深色圆斑
      rect(pen, 7, 13 + hy, 1, 2, s.outline);
      rect(pen, 23, 13 + hy, 1, 2, s.outline);
      rect(pen, 9, 10 + hy, 5, 5, s.secondary);

      drawDogEyes(pen, 10, 19, 11 + hy, s.eye, s, anim);
      roundedBox(pen, 11, 13 + hy, 9, 5, s.outline, s.accent);
      rect(pen, 14, 13 + hy, 3, 2, '#2B211A');
      if (anim.happy) rect(pen, 15, 17 + hy, 2, 2, s.pink);
      return { neckX: 10, neckY: 18 + by, neckW: 12, headTopY: 5 + hy, injureX: 17, injureY: 21 + by };
    }

    /* 4. 弃养泰迪 / 比熊：娇小云朵卷毛球剪影、圆蓬蘑菇头冠、厚卷毛垂耳、小圆球尾 */
    case 'dog-poodle': {
      // 圆球蓬蓬小绒尾
      roundedBox(pen, 21 + Math.max(0, anim.tailShift), 19 + by, 5, 5, s.outline, s.light);

      // 娇小卷毛云朵身躯
      roundedBox(pen, 10, 19 + by, 12, 7, s.outline, s.base, s.light);
      rect(pen, 12, 20 + by, 8, 4, s.accent);
      // 蓬松喇叭小短腿
      rect(pen, 10, 25 + by, 4, 4, s.outline);
      rect(pen, 18, 25 + by, 4, 4, s.outline);
      rect(pen, 11, 26 + by, 2, 2, s.light);
      rect(pen, 19, 26 + by, 2, 2, s.light);

      // 两侧蓬松波浪大垂耳
      roundedBox(pen, 5, 10 + hy, 5, 9, s.outline, s.secondary);
      roundedBox(pen, 22, 10 + hy + anim.earTwitch, 5, 9, s.outline, s.secondary);
      rect(pen, 6, 12 + hy, 2, 5, s.base);
      rect(pen, 24, 12 + hy + anim.earTwitch, 2, 5, s.base);

      // 圆蓬松爆炸泰迪头冠（顶部云朵凹凸像素）
      roundedBox(pen, 9, 6 + hy, 14, 5, s.outline, s.light);
      rect(pen, 11, 5 + hy, 4, 2, s.outline);
      rect(pen, 17, 5 + hy, 4, 2, s.outline);
      rect(pen, 12, 6 + hy, 3, 2, s.light);
      rect(pen, 17, 6 + hy, 3, 2, s.light);
      roundedBox(pen, 8, 8 + hy, 16, 11, s.outline, s.base, s.light);
      if (look.earNotch) cut(pen, 5, 11 + hy, 2, 2);

      // 圆豆眼 + 泰迪圆毛球嘴套
      drawDogEyes(pen, 11, 19, 11 + hy, '#241B14', s, anim);
      roundedBox(pen, 11, 13 + hy, 10, 5, s.outline, s.accent);
      rect(pen, 15, 14 + hy, 2, 2, '#241B14');
      if (anim.happy) rect(pen, 15, 17 + hy, 2, 1, s.pink);
      return { neckX: 10, neckY: 19 + by, neckW: 12, headTopY: 5 + hy, injureX: 17, injureY: 22 + by };
    }

    /* 5. 柯基：超大招风狐狸耳、额中白通天纹、雪白披肩围脖、超长低底盘腊肠躯干 + 2px 小短腿 + 无尾蜜桃面包臀 */
    case 'dog-corgi': {
      // 蜜桃圆润短尾面包臀（绝无长竖尾！）
      roundedBox(pen, 23, 20 + by + Math.max(0, anim.tailShift), 4, 5, s.outline, s.accent);
      rect(pen, 24, 21 + by, 1, 3, '#FFFFFF');

      // 超长低底盘身躯（宽 20！贴地 y=19..27）
      roundedBox(pen, 6, 19 + by, 19, 8, s.outline, s.base, s.light);
      // 经典白色马鞍披肩围脖与白肚皮
      rect(pen, 8, 19 + by, 7, 7, s.accent);
      rect(pen, 9, 24 + by, 13, 2, s.accent);
      // 标志性 2px 萌短腿
      rect(pen, 8, 26 + by, 4, 3, s.outline);
      rect(pen, 19, 26 + by, 4, 3, s.outline);
      rect(pen, 9, 27 + by, 2, 2, s.accent);
      rect(pen, 20, 27 + by, 2, 2, s.accent);

      // 巨型招风直立大狐耳（高 6）
      rect(pen, 7, 3 + hy, 4, 2, s.outline);
      rect(pen, 6, 5 + hy, 6, 5, s.outline);
      rect(pen, 8, 4 + hy, 2, 5, s.base);
      rect(pen, 9, 6 + hy, 2, 3, s.pink);

      const ry = 3 + hy + anim.earTwitch;
      rect(pen, 19, ry, 4, 2, s.outline);
      rect(pen, 18, ry + 2, 6, 5, s.outline);
      rect(pen, 20, ry + 1, 2, 5, s.base);
      rect(pen, 19, ry + 3, 2, 3, s.pink);
      if (look.earNotch) {
        cut(pen, 7, 3 + hy, 3, 2);
        rect(pen, 7, 4 + hy, 3, 1, s.outline);
      }

      roundedBox(pen, 7, 8 + hy, 16, 11, s.outline, s.base, s.light);
      // 额中白色通天鼻线 + 白吻部
      rect(pen, 14, 9 + hy, 2, 4, s.accent);
      drawDogEyes(pen, 10, 18, 11 + hy, s.eye, s, anim);
      roundedBox(pen, 10, 13 + hy, 10, 5, s.outline, s.accent);
      rect(pen, 14, 13 + hy, 2, 2, '#231A16');
      rect(pen, 14, 16 + hy, 2, 2, s.pink);
      return { neckX: 8, neckY: 19 + by, neckW: 14, headTopY: 3 + hy, injureX: 18, injureY: 22 + by };
    }

    /* 6. 柴犬：厚实三角飞机立耳、饱满圆白腮（裏白 urajiro）+ 白豆眉、背上标志性厚实甜甜圈卷尾 */
    case 'dog-shiba': {
      // 背部厚实甜甜圈螺旋卷尾（盘在后背上方！）
      const ts = anim.tailShift;
      roundedBox(pen, 20 + Math.max(0, ts), 13 + by, 7, 7, s.outline, s.base);
      rect(pen, 22 + Math.max(0, ts), 15 + by, 3, 3, s.accent);
      rect(pen, 23 + Math.max(0, ts), 16 + by, 1, 1, s.outline);

      roundedBox(pen, 8, 17 + by, 15, 9, s.outline, s.base, s.light);
      // 胸前白领结蝴蝶胸毛
      rect(pen, 10, 19 + by, 4, 3, s.accent);
      rect(pen, 16, 19 + by, 4, 3, s.accent);
      rect(pen, 12, 20 + by, 6, 5, s.accent);

      rect(pen, 9, 25 + by, 4, 4, s.outline);
      rect(pen, 18, 25 + by, 4, 4, s.outline);
      rect(pen, 10, 25 + by, 2, 2, s.base);
      rect(pen, 19, 25 + by, 2, 2, s.base);
      rect(pen, 10, 27 + by, 2, 2, s.accent);
      rect(pen, 19, 27 + by, 2, 2, s.accent);

      // 厚实外张三角柴犬耳
      drawPointedCatEars(pen, 7, 18, 4 + hy, s.base, s.base, s.accent, s, look.earNotch, anim.earTwitch);
      // 圆鼓鼓大饼柴犬脸
      roundedBox(pen, 7, 8 + hy, 17, 10, s.outline, s.base, s.light);
      // 经典柴犬「裏白」饱满双白腮 + 双白豆眉
      rect(pen, 11, 9 + hy, 2, 1, s.accent);
      rect(pen, 18, 9 + hy, 2, 1, s.accent);
      rect(pen, 8, 13 + hy, 5, 4, s.accent);
      rect(pen, 18, 13 + hy, 5, 4, s.accent);
      rect(pen, 11, 13 + hy, 9, 4, s.accent);

      drawDogEyes(pen, 10, 19, 11 + hy, s.eye, s, anim);
      rect(pen, 14, 13 + hy, 3, 2, '#1F1814');
      rect(pen, 13, 15 + hy, 5, 1, s.outline);
      return { neckX: 9, neckY: 17 + by, neckW: 13, headTopY: 4 + hy, injureX: 17, injureY: 21 + by };
    }

    /* 7. 法斗 / 巴哥：硕大圆顶蝙蝠耳、宽方额头皱纹、深炭黑扁吻垂腮面罩、宽胸罗圈壮腿、螺旋小短尾 */
    case 'dog-frenchie': {
      // 螺旋小短桩尾
      rect(pen, 22, 21 + by, 3, 3, s.outline);
      rect(pen, 23, 22 + by, 1, 1, s.base);

      // 宽胸小坦克敦实身躯 + 外扩罗圈前腿
      roundedBox(pen, 8, 17 + by, 16, 9, s.outline, s.base, s.light);
      rect(pen, 11, 19 + by, 10, 6, s.accent);
      rect(pen, 7, 24 + by, 5, 5, s.outline);
      rect(pen, 20, 24 + by, 5, 5, s.outline);
      rect(pen, 8, 25 + by, 3, 3, s.base);
      rect(pen, 21, 25 + by, 3, 3, s.base);

      // 硕大圆顶蝙蝠耳（5×7 圆顶！）
      roundedBox(pen, 5, 2 + hy, 6, 8, s.outline, s.base);
      roundedBox(pen, 21, 2 + hy + anim.earTwitch, 6, 8, s.outline, s.base);
      rect(pen, 7, 4 + hy, 2, 4, s.pink);
      rect(pen, 23, 4 + hy + anim.earTwitch, 2, 4, s.pink);
      if (look.earNotch) {
        cut(pen, 5, 2 + hy, 4, 2);
        rect(pen, 5, 3 + hy, 4, 1, s.outline);
      }

      // 宽方重骨感斗牛犬头
      roundedBox(pen, 6, 7 + hy, 20, 11, s.outline, s.base, s.light);
      // 额头皱褶纹
      rect(pen, 12, 9 + hy, 8, 1, s.secondary);
      rect(pen, 13, 10 + hy, 6, 1, s.accent);
      // 宽距黑亮大圆眼
      drawDogEyes(pen, 9, 21, 11 + hy, s.eye, s, anim);
      // 浓郁深色扁平面罩 + 下垂狗腮肉（巴哥/法斗标志）
      roundedBox(pen, 10, 12 + hy, 12, 6, s.outline, s.secondary);
      rect(pen, 10, 16 + hy, 3, 2, s.secondary);
      rect(pen, 19, 16 + hy, 3, 2, s.secondary);
      rect(pen, 14, 12 + hy, 4, 2, '#141110');
      rect(pen, 13, 15 + hy, 6, 1, '#141110');
      return { neckX: 9, neckY: 17 + by, neckW: 14, headTopY: 2 + hy, injureX: 18, injureY: 21 + by };
    }

    /* 8. 边境牧羊犬：半折耳尖飞机牧羊耳、中分黑白头罩、雪白大狮鬃围脖、白手套与白毛笔尾尖 */
    case 'dog-border': {
      // 低垂飘逸牧羊刷尾（尾尖雪白毛笔头！）
      const ts = anim.tailShift;
      rect(pen, 22, 20 + by, 4, 3, s.outline);
      rect(pen, 24, 21 + by + ts, 4, 4, s.outline);
      rect(pen, 26, 22 + by + ts, 4, 4, s.outline);
      rect(pen, 23, 21 + by, 2, 1, s.base);
      rect(pen, 25, 22 + by + ts, 2, 2, s.base);
      rect(pen, 27, 23 + by + ts, 2, 2, s.accent);

      roundedBox(pen, 8, 16 + by, 16, 10, s.outline, s.base, s.rim);
      // 蓬松雪白大围脖披肩与胸毛
      rect(pen, 8, 16 + by, 16, 4, s.accent);
      rect(pen, 7, 17 + by, 18, 2, s.accent);
      rect(pen, 11, 20 + by, 10, 5, s.accent);
      // 雪白前袜爪
      rect(pen, 9, 25 + by, 4, 4, s.outline);
      rect(pen, 19, 25 + by, 4, 4, s.outline);
      rect(pen, 10, 26 + by, 2, 3, s.accent);
      rect(pen, 20, 26 + by, 2, 3, s.accent);

      // 半立折尖牧羊耳（根部竖立、耳尖向外折垂！）
      rect(pen, 7, 4 + hy, 4, 5, s.outline);
      rect(pen, 5, 5 + hy, 3, 3, s.outline);
      rect(pen, 8, 5 + hy, 2, 3, s.base);
      rect(pen, 6, 6 + hy, 2, 1, s.base);

      const ry = 4 + hy + anim.earTwitch;
      rect(pen, 21, ry, 4, 5, s.outline);
      rect(pen, 24, ry + 1, 3, 3, s.outline);
      rect(pen, 22, ry + 1, 2, 3, s.base);
      rect(pen, 24, ry + 2, 2, 1, s.base);
      if (look.earNotch) cut(pen, 5, 5 + hy, 2, 2);

      // 聪慧中分黑白脸 + 通天白鼻梁连接白口吻
      roundedBox(pen, 8, 7 + hy, 16, 10, s.outline, s.base, s.rim);
      rect(pen, 15, 8 + hy, 2, 5, s.accent);
      rect(pen, 14, 11 + hy, 4, 3, s.accent);
      drawDogEyes(pen, 10, 20, 10 + hy, s.eye, s, anim);
      roundedBox(pen, 11, 12 + hy, 10, 5, s.outline, s.accent);
      rect(pen, 14, 12 + hy, 4, 2, '#18171A');
      if (anim.happy) rect(pen, 15, 16 + hy, 2, 2, s.pink);
      return { neckX: 8, neckY: 16 + by, neckW: 16, headTopY: 4 + hy, injureX: 18, injureY: 21 + by };
    }

    /* 9. 金毛 / 拉布拉多：大型温厚体魄、紧贴脸侧三角垂耳、饱满胸前金色羽饰毛与飘逸羽状长尾 */
    case 'dog-golden': {
      // 飘逸金色流苏羽毛尾
      const ts = anim.tailShift;
      rect(pen, 22, 18 + by, 5, 4, s.outline);
      rect(pen, 25, 19 + by + ts, 5, 5, s.outline);
      rect(pen, 23, 19 + by, 3, 2, s.base);
      rect(pen, 26, 20 + by + ts, 3, 2, s.base);
      rect(pen, 25, 22 + by + ts, 3, 1, s.accent);

      // 大型宽厚身躯 + 胸前浅金羽状饰毛
      roundedBox(pen, 7, 15 + by, 18, 11, s.outline, s.base, s.light);
      rect(pen, 10, 16 + by, 12, 4, s.accent);
      rect(pen, 9, 18 + by, 14, 2, s.accent);
      rect(pen, 12, 20 + by, 8, 4, s.accent);

      rect(pen, 8, 25 + by, 5, 4, s.outline);
      rect(pen, 19, 25 + by, 5, 4, s.outline);
      rect(pen, 9, 25 + by, 3, 4, s.base);
      rect(pen, 20, 25 + by, 3, 4, s.base);

      // 温顺贴颊三角大垂耳
      roundedBox(pen, 5, 7 + hy, 5, 8, s.outline, s.secondary);
      roundedBox(pen, 22, 7 + hy + anim.earTwitch, 5, 8, s.outline, s.secondary);
      if (look.earNotch) cut(pen, 5, 8 + hy, 2, 2);

      // 宽额温柔大头 + 饱满方口吻
      roundedBox(pen, 8, 5 + hy, 16, 11, s.outline, s.base, s.light);
      rect(pen, 10, 8 + hy, 3, 1, s.accent);
      rect(pen, 19, 8 + hy, 3, 1, s.accent);
      drawDogEyes(pen, 10, 20, 9 + hy, s.eye, s, anim);
      roundedBox(pen, 11, 11 + hy, 10, 6, s.outline, s.accent);
      rect(pen, 14, 11 + hy, 4, 2, '#281F19');
      rect(pen, 15, 15 + hy, 2, 2, s.pink);
      return { neckX: 8, neckY: 15 + by, neckW: 16, headTopY: 5 + hy, injureX: 19, injureY: 20 + by };
    }

    /* 10. 哈士奇：紧凑厚毛狼立耳、经典额头「三把火」白纹面具、冰蓝狼瞳、灰白双层毛与粗狼尾 */
    case 'dog-husky': {
      // 粗壮灰白狼刷尾
      const ts = anim.tailShift;
      roundedBox(pen, 22, 16 + by + ts, 6, 9, s.outline, s.base);
      rect(pen, 24, 17 + by + ts, 3, 6, s.accent);

      // 大型雪橇犬深胸躯干
      roundedBox(pen, 7, 15 + by, 18, 11, s.outline, s.base, s.secondary);
      rect(pen, 10, 17 + by, 12, 8, s.accent);
      rect(pen, 8, 25 + by, 5, 4, s.outline);
      rect(pen, 19, 25 + by, 5, 4, s.outline);
      rect(pen, 9, 25 + by, 3, 4, s.accent);
      rect(pen, 20, 25 + by, 3, 4, s.accent);

      // 靠拢厚毛直立狼耳
      drawPointedCatEars(pen, 8, 19, 2 + hy, s.secondary, s.secondary, s.accent, s, look.earNotch, anim.earTwitch);
      roundedBox(pen, 8, 6 + hy, 16, 10, s.outline, s.secondary);

      // 哈士奇灵魂标志：额头「三把火」+ 白色眼眶护目镜面罩！
      rect(pen, 15, 7 + hy, 2, 4, s.accent); // 中火
      rect(pen, 11, 8 + hy, 2, 2, s.accent); // 左火
      rect(pen, 19, 8 + hy, 2, 2, s.accent); // 右火
      rect(pen, 9, 10 + hy, 5, 5, s.accent);
      rect(pen, 18, 10 + hy, 5, 5, s.accent);
      rect(pen, 12, 12 + hy, 8, 4, s.accent);

      // 锐利冰蓝瞳
      drawDogEyes(pen, 10, 20, 10 + hy, '#65B4EE', s, anim);
      roundedBox(pen, 11, 12 + hy, 10, 5, s.outline, s.accent);
      rect(pen, 14, 12 + hy, 4, 2, '#1E2228');
      if (anim.happy) rect(pen, 15, 16 + hy, 2, 2, s.pink);
      return { neckX: 8, neckY: 15 + by, neckW: 16, headTopY: 2 + hy, injureX: 19, injureY: 20 + by };
    }

    /* 11. 萨摩耶：巨型蓬松雪云狮鬃剪影、毛茸茸小三角耳、上扬「萨摩耶微笑」嘴角、背上雪白大羽尾 */
    case 'dog-samoyed': {
      // 翻卷在背上的超大雪白羽毛尾
      const ts = anim.tailShift;
      roundedBox(pen, 20 + Math.max(0, ts), 12 + by, 8, 9, s.outline, '#FFFFFF');
      rect(pen, 21 + Math.max(0, ts), 18 + by, 6, 2, s.secondary);

      // 大团雪云炸毛身躯 + 波浪边缘大围脖
      roundedBox(pen, 6, 15 + by, 20, 11, s.outline, s.base, '#FFFFFF');
      rect(pen, 5, 16 + by, 2, 6, s.outline);
      rect(pen, 25, 16 + by, 2, 6, s.outline);
      rect(pen, 6, 16 + by, 2, 5, '#FFFFFF');
      rect(pen, 24, 16 + by, 2, 5, '#FFFFFF');
      rect(pen, 9, 16 + by, 14, 7, '#FFFFFF');
      rect(pen, 8, 23 + by, 16, 2, s.secondary);

      // 毛茸茸雪白粗柱腿
      rect(pen, 8, 25 + by, 5, 4, s.outline);
      rect(pen, 19, 25 + by, 5, 4, s.outline);
      rect(pen, 9, 25 + by, 3, 4, '#FFFFFF');
      rect(pen, 20, 25 + by, 3, 4, '#FFFFFF');

      // 埋在蓬松绒毛里的圆润三角立耳
      drawPointedCatEars(pen, 8, 19, 3 + hy, s.base, s.base, s.secondary, s, look.earNotch, anim.earTwitch);
      // 蓬松大云朵脸（两侧炸毛簇）
      roundedBox(pen, 7, 6 + hy, 18, 11, s.outline, '#FFFFFF');
      rect(pen, 5, 10 + hy, 2, 5, s.outline);
      rect(pen, 25, 10 + hy, 2, 5, s.outline);
      rect(pen, 6, 10 + hy, 2, 4, '#FFFFFF');
      rect(pen, 24, 10 + hy, 2, 4, '#FFFFFF');

      // 黑亮杏仁眼 + 「微笑天使」标志性上扬弯嘴角！
      drawDogEyes(pen, 10, 20, 9 + hy, s.eye, s, anim);
      rect(pen, 15, 12 + hy, 2, 2, '#1D1918');
      rect(pen, 13, 14 + hy, 6, 1, '#26201E');
      rect(pen, 12, 13 + hy, 1, 1, '#26201E');
      rect(pen, 19, 13 + hy, 1, 1, '#26201E');
      rect(pen, 15, 15 + hy, 2, 2, s.pink);
      return { neckX: 7, neckY: 15 + by, neckW: 18, headTopY: 3 + hy, injureX: 19, injureY: 20 + by };
    }

    /* 12. 德牧 / 马犬（禁养烈性代表）：高耸雷达大立耳、前高后低倾斜背线、经典黄棕底+黑背鞍+黑口罩、低垂军刀尾 */
    default: {
      // 低垂厚实军刀尾
      const ts = anim.tailShift;
      rect(pen, 23, 19 + by, 4, 4, s.outline);
      rect(pen, 25, 22 + by + ts, 4, 5, s.outline);
      rect(pen, 24, 20 + by, 2, 2, s.secondary);
      rect(pen, 26, 23 + by + ts, 2, 3, s.secondary);

      // 威猛前胸高、后臀微倾的德牧躯干 + 黄黑分明「黑背」鞍斑
      roundedBox(pen, 7, 14 + by, 11, 12, s.outline, s.accent, s.accent);
      roundedBox(pen, 13, 16 + by, 12, 10, s.outline, s.accent);
      rect(pen, 8, 15 + by, 15, 10, s.accent);
      // 厚重黑色背鞍毯
      rect(pen, 12, 16 + by, 12, 6, s.secondary);
      rect(pen, 9, 15 + by, 5, 4, s.base);

      // 强健高挑黄棕四肢
      rect(pen, 8, 24 + by, 4, 5, s.outline);
      rect(pen, 19, 25 + by, 4, 4, s.outline);
      rect(pen, 9, 24 + by, 2, 4, s.accent);
      rect(pen, 20, 25 + by, 2, 3, s.accent);

      // 最高耸雷达尖立耳（高 7px！）
      rect(pen, 9, 1 + hy, 2, 2, s.outline);
      rect(pen, 8, 3 + hy, 4, 5, s.outline);
      rect(pen, 9, 3 + hy, 2, 4, s.secondary);
      rect(pen, 10, 4 + hy, 1, 3, s.accent);

      const ry = 1 + hy + anim.earTwitch;
      rect(pen, 21, ry, 2, 2, s.outline);
      rect(pen, 20, ry + 2, 4, 5, s.outline);
      rect(pen, 21, ry + 2, 2, 4, s.secondary);
      rect(pen, 21, ry + 3, 1, 3, s.accent);
      if (look.earNotch) {
        cut(pen, 8, 1 + hy, 3, 2);
        rect(pen, 8, 2 + hy, 3, 1, s.outline);
      }

      // 威严狼犬头 + 经典「黑口罩」深黑长吻
      roundedBox(pen, 8, 6 + hy, 16, 10, s.outline, s.accent);
      rect(pen, 12, 7 + hy, 8, 3, s.base);
      drawDogEyes(pen, 10, 20, 9 + hy, '#C98A3C', s, anim);
      roundedBox(pen, 10, 11 + hy, 12, 6, s.outline, s.secondary);
      rect(pen, 14, 11 + hy, 4, 2, '#111012');
      rect(pen, 13, 14 + hy, 6, 1, '#111012');
      return { neckX: 8, neckY: 15 + by, neckW: 13, headTopY: 1 + hy, injureX: 17, injureY: 20 + by };
    }
  }
}

/* ================================================================== */
/* 状态装饰层（项圈 / 红绳 / 白须 / 外伤 / 轻触像素心）                  */
/* ================================================================== */

function drawDecorations(
  pen: Pen,
  layout: AnchorLayout,
  look: PetLook,
  s: Shades,
  anim: AnimFrame,
): void {
  const { neckX, neckY, neckW, headTopY, injureX, injureY } = layout;

  if (look.whiteBeard) {
    rect(pen, 12, neckY - 2, 2, 1, '#E6EDF3');
    rect(pen, 18, neckY - 2, 2, 1, '#E6EDF3');
    rect(pen, 13, neckY - 1, 1, 1, '#DCE6EF');
    rect(pen, 18, neckY - 1, 1, 1, '#DCE6EF');
    rect(pen, 10, neckY - 7, 2, 1, '#E6EDF3');
    rect(pen, 20, neckY - 7, 2, 1, '#E6EDF3');
  }

  if (look.injured) {
    // 像素纱布创可贴装饰
    rect(pen, injureX, injureY, 4, 3, '#E8DFD1');
    rect(pen, injureX + 1, injureY + 1, 2, 1, '#C2594B');
  }

  if (look.redRope) {
    rect(pen, neckX + 1, neckY, neckW - 2, 1, '#B8432E');
    rect(pen, neckX + Math.floor(neckW / 2), neckY + 1, 1, 2, '#D4573F');
  }
  if (look.newCollar) {
    rect(pen, neckX, neckY, neckW, 2, '#C0553F');
    rect(pen, neckX + Math.floor(neckW / 2) - 1, neckY + 1, 2, 2, '#E9B872');
    rect(pen, neckX + Math.floor(neckW / 2), neckY + 1, 1, 1, s.accent);
  }
  if (look.fadedCollar) {
    rect(pen, neckX + 1, neckY, neckW - 2, 1, '#8B6A4A');
    rect(pen, neckX + Math.floor(neckW / 2), neckY + 1, 1, 1, '#A89179');
  }

  // 轻触互动：头顶缓缓浮起的暖琥珀像素小心心
  if (anim.reaction > 0.04) {
    const lift = Math.round((1 - anim.reaction) * 3);
    const hx = 23;
    const hy = Math.max(1, headTopY - 1 - lift);
    pen.ctx.save();
    pen.ctx.globalAlpha = Math.min(1, anim.reaction * 1.35);
    rect(pen, hx, hy, 2, 1, '#E9B872');
    rect(pen, hx + 3, hy, 2, 1, '#E9B872');
    rect(pen, hx - 1, hy + 1, 7, 2, '#D97B48');
    rect(pen, hx, hy + 1, 2, 1, '#F3D9B0');
    rect(pen, hx, hy + 3, 5, 1, '#D97B48');
    rect(pen, hx + 1, hy + 4, 3, 1, '#C0553F');
    rect(pen, hx + 2, hy + 5, 1, 1, '#C0553F');
    pen.ctx.restore();
  }
}

const ACTION_FRAME_INDEX: Record<Exclude<PetPose, 'idle'>, number> = {
  walkA: 0,
  walkB: 1,
  sleep: 2,
  happy: 3,
};

/** 64×64 真像素精灵坐标系下的单像素块绘制（精确对齐 64×64 像素颗粒） */
function srect(
  ctx: CanvasRenderingContext2D,
  unit: number,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  alpha = 1,
): void {
  if (w <= 0 || h <= 0 || alpha <= 0) return;
  const prev = ctx.globalAlpha;
  if (alpha < 1) ctx.globalAlpha = prev * alpha;
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x * unit), Math.round(y * unit), Math.round(w * unit), Math.round(h * unit));
  if (alpha < 1) ctx.globalAlpha = prev;
}

/** 在 64×64 真像素立绘上叠加 PetLook 状态饰物（项圈 / 红绳 / 外伤绷带 / 老年白须 / 剪耳印记） */
function drawSpriteLookOverlays(
  ctx: CanvasRenderingContext2D,
  unit: number,
  breed: BreedDefinition,
  look: PetLook,
  pose: PetPose,
  offsetYUnits: number,
): void {
  const isCat = breed.species === 'cat';

  // 1. 项圈 / 厂区红绳（随姿态微调颈部锚点）
  if (pose !== 'sleep' && (look.newCollar || look.fadedCollar || look.redRope)) {
    let nx = 26;
    let ny = 31;
    let nw = 11;
    if (pose === 'walkA' || pose === 'walkB') {
      nx = isCat ? 35 : 34;
      ny = isCat ? 31 : 30;
      nw = 9;
    } else if (pose === 'happy') {
      nx = isCat ? 34 : 33;
      ny = isCat ? 26 : 25;
      nw = 9;
    } else {
      nx = isCat ? 28 : 27;
      ny = isCat ? 31 : 30;
      nw = 11;
    }
    const cy = ny + offsetYUnits;
    if (look.newCollar) {
      srect(ctx, unit, nx, cy, nw, 2, '#B8332B');
      srect(ctx, unit, nx + 1, cy, nw - 2, 1, '#E85A4B');
      // 金色小铃铛 / 吊牌
      srect(ctx, unit, nx + Math.floor(nw / 2) - 1, cy + 2, 2, 2, '#F2CA58');
      srect(ctx, unit, nx + Math.floor(nw / 2) - 1, cy + 2, 1, 1, '#FFF1B8');
    } else if (look.fadedCollar) {
      srect(ctx, unit, nx, cy, nw, 2, '#87574D');
      srect(ctx, unit, nx + 2, cy + 1, 3, 1, '#5E3A33');
    } else if (look.redRope) {
      srect(ctx, unit, nx, cy, nw, 1, '#C9342B');
      srect(ctx, unit, nx + Math.floor(nw / 2), cy + 1, 2, 2, '#A3251E');
    }
  }

  // 2. 外伤像素创可贴 / 小绷带
  if (look.injured) {
    const bx = pose === 'sleep' ? 25 : pose === 'idle' ? 24 : 26;
    const by = (pose === 'sleep' ? 46 : pose === 'happy' ? 35 : 38) + offsetYUnits;
    srect(ctx, unit, bx, by, 7, 3, '#2B2420');
    srect(ctx, unit, bx + 1, by, 5, 3, '#EFE7D8');
    srect(ctx, unit, bx + 3, by, 1, 3, '#D66754');
    srect(ctx, unit, bx + 2, by + 1, 3, 1, '#D66754');
  }

  // 3. 老年白须 / 霜白吻部点缀
  if (look.whiteBeard && pose !== 'sleep') {
    const wx = pose === 'idle' ? 39 : 48;
    const wy = (pose === 'idle' ? 25 : pose === 'happy' ? 22 : 27) + offsetYUnits;
    srect(ctx, unit, wx, wy, 2, 1, '#ECEFF4', 0.9);
    srect(ctx, unit, wx + 1, wy + 2, 2, 1, '#DCE2EC', 0.85);
  }

  // 4. TNR 绝育剪耳微印（仅猫科，轻巧耳尖微记号）
  if (look.earNotch && isCat && pose !== 'sleep') {
    const ex = pose === 'idle' ? 28 : 42;
    const ey = (pose === 'idle' ? 8 : pose === 'happy' ? 10 : 15) + offsetYUnits;
    srect(ctx, unit, ex, ey, 2, 2, '#F2C97D', 0.88);
    srect(ctx, unit, ex + 1, ey + 1, 1, 1, '#523C24', 0.85);
  }
}

/** 绘制头顶像素情绪 / 动作气泡（爱心 / 打盹 Zzz / 音符 / 警觉 ! / 闪烁星芒） */
function drawPetBubble(
  ctx: CanvasRenderingContext2D,
  unit: number,
  bubble: PetBubble,
  progress: number,
  pose: PetPose,
): void {
  const p = Math.max(0, Math.min(1, progress));
  const baseY = pose === 'sleep' ? 24 : 5;

  if (bubble === 'heart') {
    const lift = Math.round((1 - p) * 6);
    const hx = 46;
    const hy = Math.max(1, baseY - lift);
    const alpha = Math.min(1, p * 1.4);
    srect(ctx, unit, hx + 1, hy, 2, 1, '#E9B872', alpha);
    srect(ctx, unit, hx + 5, hy, 2, 1, '#E9B872', alpha);
    srect(ctx, unit, hx, hy + 1, 8, 2, '#D97B48', alpha);
    srect(ctx, unit, hx + 1, hy + 1, 2, 1, '#F8E3BE', alpha);
    srect(ctx, unit, hx + 1, hy + 3, 6, 1, '#D97B48', alpha);
    srect(ctx, unit, hx + 2, hy + 4, 4, 1, '#C0553F', alpha);
    srect(ctx, unit, hx + 3, hy + 5, 2, 1, '#C0553F', alpha);
    return;
  }

  if (bubble === 'zzz') {
    // 两枚错峰缓升的像素 Zzz
    for (let i = 0; i < 2; i += 1) {
      const cycle = (p + i * 0.5) % 1;
      const zx = 43 + i * 6 + Math.round(cycle * 5);
      const zy = baseY + 8 - Math.round(cycle * 14);
      const alpha = Math.sin(cycle * Math.PI) * 0.9;
      if (alpha < 0.08) continue;
      const col = i === 0 ? '#DCE8F5' : '#F3DFB8';
      // 4×5 像素 Z
      srect(ctx, unit, zx, zy, 4, 1, col, alpha);
      srect(ctx, unit, zx + 2, zy + 1, 1, 1, col, alpha);
      srect(ctx, unit, zx + 1, zy + 2, 1, 1, col, alpha);
      srect(ctx, unit, zx, zy + 3, 4, 1, col, alpha);
    }
    return;
  }

  if (bubble === 'note') {
    const lift = Math.round(Math.sin(p * Math.PI) * 5);
    const nx = 46 + Math.round(Math.sin(p * Math.PI * 2) * 2);
    const ny = Math.max(2, baseY + 2 - lift);
    const alpha = Math.min(1, Math.sin(p * Math.PI) * 1.4);
    srect(ctx, unit, nx + 2, ny, 3, 1, '#F2CA68', alpha);
    srect(ctx, unit, nx + 2, ny + 1, 1, 4, '#F2CA68', alpha);
    srect(ctx, unit, nx, ny + 4, 3, 2, '#E9A84C', alpha);
    return;
  }

  if (bubble === 'alert') {
    const pop = Math.round(Math.sin(p * Math.PI) * 3);
    const ax = 30;
    const ay = Math.max(1, baseY - pop);
    const alpha = Math.min(1, p < 0.85 ? 1 : (1 - p) * 6);
    srect(ctx, unit, ax - 1, ay - 1, 4, 9, '#231D1A', alpha * 0.65);
    srect(ctx, unit, ax, ay, 2, 5, '#FFE08A', alpha);
    srect(ctx, unit, ax, ay + 6, 2, 2, '#F29F4B', alpha);
    return;
  }

  if (bubble === 'sparkle') {
    const sx = 46;
    const sy = baseY + 2 - Math.round((1 - p) * 4);
    const alpha = Math.sin(p * Math.PI);
    srect(ctx, unit, sx, sy - 2, 1, 5, '#FFF2C2', alpha);
    srect(ctx, unit, sx - 2, sy, 5, 1, '#FFF2C2', alpha);
    srect(ctx, unit, sx, sy, 1, 1, '#FFFFFF', alpha);
  }
}

/**
 * 在给定 canvas 上绘制 32×32 个性化像素立绘。
 * 调用方需保证 canvas 尺寸 ≥ PET_GRID × scale。
 */
export function drawPet(
  ctx: CanvasRenderingContext2D,
  breed: BreedDefinition,
  options: DrawPetOptions = {},
): void {
  const scale = Math.max(1, Math.round(options.scale ?? 4));
  const look = options.look ?? {};
  const pen: Pen = { ctx, scale };
  const s = shadesOf(breed.palette, Boolean(look.sick));
  const anim = computeAnim(breed, options.timeMs, options.petReaction);
  const facing = options.facing ?? 'right';
  const hopPx = options.hopPx ?? 0;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  const sprite = getLoadedPetSprite(breed.id);
  const actionSheet = sprite ? getLoadedPetActionSheet(breed.id) : null;
  const resolvedPose: PetPose =
    options.pose ?? (anim.reaction > 0.16 && actionSheet ? 'happy' : 'idle');

  if (options.shadow !== false) {
    const wide =
      resolvedPose === 'sleep' ||
      breed.id === 'dog-corgi' ||
      breed.id === 'cat-bsh' ||
      breed.id === 'cat-orange' ||
      breed.id === 'cat-garfield' ||
      breed.bodySize === 'large';
    const liftShrink = Math.min(4, Math.max(0, Math.round((-hopPx - anim.hop) * 0.7)));
    const sx = (wide ? 5 : 8) + Math.floor(liftShrink / 2);
    const sw = Math.max(8, (wide ? 22 : 16) - liftShrink);
    const shadowAlpha = Math.max(0.14, 0.34 - liftShrink * 0.04);
    ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha.toFixed(2)})`;
    ctx.fillRect(sx * scale, 29 * scale, sw * scale, 2 * scale);
    ctx.fillStyle = `rgba(0, 0, 0, ${(shadowAlpha * 0.55).toFixed(2)})`;
    ctx.fillRect((sx - 1) * scale, 29.5 * scale, (sw + 2) * scale, 1 * scale);
  }

  if (sprite && typeof ctx.drawImage === 'function') {
    const size = PET_GRID * scale;
    const unit = size / 64; // 64×64 像素精灵的单像素物理宽度
    const hopOffset = Math.round(((anim.hop + hopPx) * scale) / unit) * unit;
    const sleepBreath =
      resolvedPose === 'sleep'
        ? Math.sin((options.timeMs ?? 0) / 760) > 0.35
          ? Math.max(1, Math.round(unit))
          : 0
        : anim.bob
          ? Math.max(1, Math.round(scale * 0.25))
          : 0;
    const sickShiver =
      look.sick && (options.timeMs ?? 0) > 0 && Math.floor((options.timeMs ?? 0) / 140) % 7 === 0
        ? Math.round(unit)
        : 0;

    ctx.save();
    if (facing === 'left') {
      ctx.translate(size, 0);
      ctx.scale(-1, 1);
    }
    if (look.sick) {
      ctx.filter = 'saturate(0.55) brightness(0.92)';
    }

    if (resolvedPose !== 'idle' && actionSheet) {
      const frameIdx = ACTION_FRAME_INDEX[resolvedPose];
      ctx.drawImage(
        actionSheet,
        frameIdx * 64,
        0,
        64,
        64,
        sickShiver,
        hopOffset + sleepBreath,
        size,
        size - sleepBreath,
      );
    } else {
      ctx.drawImage(
        sprite,
        sickShiver,
        hopOffset + sleepBreath,
        size,
        size - sleepBreath,
      );
    }

    ctx.filter = 'none';
    drawSpriteLookOverlays(ctx, unit, breed, look, resolvedPose, (hopOffset + sleepBreath) / unit);
    ctx.restore();

    // 绘制头顶像素情绪气泡（不受水平镜像影响，确保 Zzz / 音符 / ! 永远正向清晰）
    if (options.bubble) {
      drawPetBubble(ctx, unit, options.bubble, options.bubbleProgress ?? 0.65, resolvedPose);
    } else if (anim.reaction > 0.04) {
      drawPetBubble(ctx, unit, 'heart', anim.reaction, resolvedPose);
    }

    ctx.restore();
    return;
  }

  const layout =
    breed.species === 'cat'
      ? drawCatBreed(pen, breed, s, look, anim)
      : drawDogBreed(pen, breed, s, look, anim);

  drawDecorations(pen, layout, look, s, anim);
  ctx.restore();
}

/** 依据游戏状态推导立绘装饰 */
export function lookFromFlags(flags: {
  neutered: boolean;
  injured: boolean;
  sick: boolean;
  hasFadedCollar: boolean;
}): PetLook {
  return {
    earNotch: flags.neutered,
    injured: flags.injured,
    sick: flags.sick,
    fadedCollar: flags.hasFadedCollar,
  };
}
