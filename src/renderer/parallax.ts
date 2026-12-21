/**
 * High-craft 5-layer seamless-tiling pixel-art parallax stage (`768×320` tile strip per layer).
 *
 * Upgrades:
 *  - True 8-bit alpha channel (`0xAARRGGBB`) for silky volumetric amber streetlamp cones,
 *    window light spill, and twilight atmospheric glow (zero dotted glitter artifacts)
 *  - Wide `768×320` panorama so widescreen monitors show rich non-repetitive Chinese streetscapes
 *  - Non-repeating celestial anchor (single crescent moon / sunset sun on the open left sky)
 *  - Rich live animated pixel-art cats & dogs across midground and foreground depth planes
 */

import type { IntroVariant } from './intro';
import { lerpRgb } from './introSurface';
import {
  createActorCache,
  drawParallaxActors,
  type ParallaxActorCache,
} from './parallaxActors';
import { getLoadedBackdropImage } from './pixelAssets';

export const PARALLAX_TILE_W = 768;
export const PARALLAX_H = 320;

export type ParallaxTheme = IntroVariant;

export { createActorCache, type ParallaxActorCache };

/** Stores `0xAARRGGBB` (unsigned 32-bit); alpha 0 = fully transparent */
export class AlphaPixelSurface {
  readonly w: number;
  readonly h: number;
  readonly data: Uint32Array;

  constructor(w: number, h: number, bgRgb?: number) {
    this.w = w;
    this.h = h;
    this.data = new Uint32Array(w * h);
    if (bgRgb !== undefined) {
      this.data.fill((0xff000000 | (bgRgb & 0xffffff)) >>> 0);
    }
  }

  private wrapX(x: number): number {
    const ix = Math.round(x);
    return ((ix % this.w) + this.w) % this.w;
  }

  set(x: number, y: number, rgb: number, alpha = 1): void {
    if (alpha <= 0) return;
    const iy = Math.round(y);
    if (iy < 0 || iy >= this.h) return;
    const ix = this.wrapX(x);
    const a = Math.max(0, Math.min(255, Math.round(alpha * 255)));
    this.data[iy * this.w + ix] = (((a << 24) | (rgb & 0xffffff)) >>> 0);
  }

  /** True Porter-Duff source-over alpha blend into the 8-bit alpha pixel buffer */
  blend(x: number, y: number, rgb: number, alpha: number): void {
    if (alpha <= 0) return;
    const iy = Math.round(y);
    if (iy < 0 || iy >= this.h) return;
    const ix = this.wrapX(x);
    const idx = iy * this.w + ix;
    const dst = this.data[idx];
    const da = (dst >>> 24) / 255;
    const sa = alpha >= 1 ? 1 : alpha;

    if (da <= 0.001) {
      const a = Math.min(255, Math.round(sa * 255));
      this.data[idx] = (((a << 24) | (rgb & 0xffffff)) >>> 0);
      return;
    }

    const outA = sa + da * (1 - sa);
    if (outA <= 0.001) return;
    const sr = (rgb >> 16) & 255;
    const sg = (rgb >> 8) & 255;
    const sb = rgb & 255;
    const dr = (dst >> 16) & 255;
    const dg = (dst >> 8) & 255;
    const db = dst & 255;

    const r = Math.round((sr * sa + dr * da * (1 - sa)) / outA);
    const g = Math.round((sg * sa + dg * da * (1 - sa)) / outA);
    const b = Math.round((sb * sa + db * da * (1 - sa)) / outA);
    const a = Math.min(255, Math.round(outA * 255));
    this.data[idx] = (((a << 24) | (r << 16) | (g << 8) | b) >>> 0);
  }

  rect(x: number, y: number, w: number, h: number, rgb: number, alpha = 1): void {
    if (alpha <= 0) return;
    const x0 = Math.round(x);
    const y0 = Math.max(0, Math.round(y));
    const y1 = Math.min(this.h, Math.round(y + h));
    const iw = Math.round(w);
    if (alpha >= 1) {
      const val = ((0xff000000 | (rgb & 0xffffff)) >>> 0);
      for (let py = y0; py < y1; py += 1) {
        const row = py * this.w;
        for (let dx = 0; dx < iw; dx += 1) {
          this.data[row + this.wrapX(x0 + dx)] = val;
        }
      }
      return;
    }
    for (let py = y0; py < y1; py += 1) {
      for (let dx = 0; dx < iw; dx += 1) {
        this.blend(x0 + dx, py, rgb, alpha);
      }
    }
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, rgb: number, alpha = 1): void {
    if (rx <= 0 || ry <= 0 || alpha <= 0) return;
    const boundX = Math.ceil(rx) + 1;
    const boundY = Math.ceil(ry) + 1;
    const y0 = Math.max(0, Math.floor(cy - boundY));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + boundY));
    const invRx2 = 1 / (rx * rx);
    const invRy2 = 1 / (ry * ry);
    for (let py = y0; py <= y1; py += 1) {
      const dy = py - cy;
      for (let dx = -boundX; dx <= boundX; dx += 1) {
        if (dx * dx * invRx2 + dy * dy * invRy2 <= 1.02) {
          if (alpha >= 1) this.set(cx + dx, py, rgb);
          else this.blend(cx + dx, py, rgb, alpha);
        }
      }
    }
  }

  poly(points: ReadonlyArray<readonly [number, number]>, rgb: number, alpha = 1): void {
    if (points.length < 3 || alpha <= 0) return;
    let minY = this.h;
    let maxY = 0;
    for (const [, y] of points) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const y0 = Math.max(0, Math.floor(minY));
    const y1 = Math.min(this.h - 1, Math.ceil(maxY));
    for (let py = y0; py <= y1; py += 1) {
      const sy = py + 0.5;
      const nodes: number[] = [];
      for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
        const [xi, yi] = points[i];
        const [xj, yj] = points[j];
        if ((yi < sy && yj >= sy) || (yj < sy && yi >= sy)) {
          nodes.push(xi + ((sy - yi) / (yj - yi)) * (xj - xi));
        }
      }
      nodes.sort((a, b) => a - b);
      for (let k = 0; k + 1 < nodes.length; k += 2) {
        const x0 = Math.ceil(nodes[k] - 0.5);
        const x1 = Math.floor(nodes[k + 1] - 0.5);
        for (let px = x0; px <= x1; px += 1) {
          if (alpha >= 1) this.set(px, py, rgb);
          else this.blend(px, py, rgb, alpha);
        }
      }
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, rgb: number, alpha = 1): void {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;
    for (let guard = 0; guard < 1600; guard += 1) {
      if (alpha >= 1) this.set(ix0, iy0, rgb);
      else this.blend(ix0, iy0, rgb, alpha);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }

  curve(
    x0: number,
    y0: number,
    cx: number,
    cy: number,
    x1: number,
    y1: number,
    rgb: number,
    thickness = 1,
  ): void {
    const steps = Math.max(20, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.4));
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const mt = 1 - t;
      const px = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
      const py = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
      if (thickness <= 1) this.set(px, py, rgb);
      else this.ellipse(px, py, thickness * 0.55, thickness * 0.55, rgb);
    }
  }
}

export interface ParallaxLayerSpec {
  id: string;
  speedX: number;
  depthY: number;
  surface: AlphaPixelSurface;
}

/** 柔和半透明阶梯暖光锥（真 8-bit alpha，彻底告别刺眼黄色噪点三角！） */
function drawSoftLampCone(s: AlphaPixelSurface, cx: number, topY: number, botY: number): void {
  const h = Math.max(1, botY - topY);
  // 灯泡柔光晕
  s.ellipse(cx, topY + 1, 14, 9, 0xf7cf84, 0.14);
  s.ellipse(cx, topY + 1, 7, 5, 0xfae1a2, 0.28);
  // 柔和像素阶梯光柱
  for (let py = topY + 2; py <= botY; py += 1) {
    const ty = (py - topY) / h;
    const halfW = 5 + ty * 34;
    const col = lerpRgb(0xf7d288, 0xd69349, ty);
    for (let dx = -Math.ceil(halfW); dx <= Math.ceil(halfW); dx += 1) {
      const dist = Math.abs(dx) / halfW;
      if (dist >= 1) continue;
      const softEdge = Math.pow(1 - dist, 1.45);
      const a = softEdge * (1 - ty * 0.62) * 0.22;
      if (a > 0.015) s.blend(cx + dx, py, col, a);
    }
  }
  // 地面暖光倒影椭圆
  s.ellipse(cx, botY + 2, 34, 6, 0xe8a85c, 0.14);
  s.ellipse(cx, botY + 2, 18, 3.5, 0xf5c878, 0.2);
}

/** 有机锯齿像素树冠叶簇（告别圆球树冠！） */
function drawTreeCanopy(
  s: AlphaPixelSurface,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  cDark: number,
  cMid: number,
  cLit: number,
  seed: number,
): void {
  const puffs: ReadonlyArray<readonly [number, number, number]> = [
    [-0.58, 0.16, 0.44],
    [0.54, 0.14, 0.42],
    [-0.22, -0.34, 0.48],
    [0.24, -0.28, 0.46],
    [0.0, 0.18, 0.5],
    [-0.82, 0.24, 0.28],
    [0.78, 0.22, 0.28],
  ];
  for (const [ox, oy, sc] of puffs) {
    s.ellipse(cx + ox * rx, cy + oy * ry + 2, rx * sc, ry * sc, cDark);
  }
  for (const [ox, oy, sc] of puffs) {
    s.ellipse(cx + ox * rx, cy + oy * ry, rx * sc * 0.88, ry * sc * 0.85, cMid);
  }
  for (let i = 0; i < 7; i += 1) {
    const lx = cx + Math.sin(seed * 3.1 + i * 2.1) * rx * 0.72;
    const ly = cy - ry * 0.26 + Math.cos(seed + i * 1.7) * ry * 0.3;
    s.ellipse(lx, ly, 3.2, 2.0, cLit);
  }
}

/** 逼真乡土圆锥草垛（顶心木桩 + 挑檐草帽 + 夕阳受光稻草束） */
function drawHaystackTile(
  s: AlphaPixelSurface,
  cx: number,
  baseY: number,
  w: number,
  h: number,
): void {
  s.ellipse(cx + 4, baseY + 1, w * 0.72, 3.5, 0x45331b, 0.58);
  s.rect(cx - 1, baseY - h - 5, 2, 6, 0x4a3524);
  s.poly(
    [
      [cx - w * 0.56, baseY],
      [cx + w * 0.56, baseY],
      [cx + w * 0.46, baseY - h * 0.58],
      [cx - w * 0.46, baseY - h * 0.58],
    ],
    0x7c5925,
  );
  s.poly(
    [
      [cx - w * 0.56, baseY],
      [cx + w * 0.08, baseY],
      [cx + w * 0.04, baseY - h * 0.58],
      [cx - w * 0.46, baseY - h * 0.58],
    ],
    0xa87c35,
  );
  s.poly(
    [
      [cx, baseY - h - 1],
      [cx + w * 0.54, baseY - h * 0.52],
      [cx - w * 0.54, baseY - h * 0.52],
    ],
    0x8f672b,
  );
  s.poly(
    [
      [cx, baseY - h - 1],
      [cx + w * 0.08, baseY - h * 0.52],
      [cx - w * 0.54, baseY - h * 0.52],
    ],
    0xcfa04c,
  );
  s.line(cx, baseY - h - 1, cx - w * 0.54, baseY - h * 0.52, 0xf7d27e);
  for (let i = -3; i <= 3; i += 1) {
    const sx = cx + i * Math.round(w * 0.13);
    s.line(sx, baseY - h * 0.52, sx + (i < 0 ? -1 : 1), baseY - 1, i <= 0 ? 0xc2923c : 0x66481c);
  }
}

/** 老式透明辐条单车（用于夜巷院墙旁） */
function drawAlleyBike(s: AlphaPixelSurface, bx: number, groundY: number): void {
  const wheel = (wx: number, wy: number, r: number) => {
    for (let a = 0; a < 4; a += 1) {
      const ang = (a * Math.PI) / 4;
      s.line(wx - Math.cos(ang) * (r - 1.5), wy - Math.sin(ang) * (r - 1.5), wx + Math.cos(ang) * (r - 1.5), wy + Math.sin(ang) * (r - 1.5), 0x57545c);
    }
    for (let dy = -r - 1; dy <= r + 1; dy += 1) {
      for (let dx = -r - 1; dx <= r + 1; dx += 1) {
        const d = Math.hypot(dx, dy);
        if (d >= r - 1.2 && d <= r + 0.5) s.set(wx + dx, wy + dy, 0x15141a);
        else if (d >= r - 2.1 && d < r - 1.2) s.set(wx + dx, wy + dy, 0x7d7a82);
      }
    }
  };
  wheel(bx, groundY - 9, 9);
  wheel(bx + 32, groundY - 9, 9);
  s.line(bx, groundY - 9, bx + 12, groundY - 22, 0x2a3f38);
  s.line(bx + 12, groundY - 22, bx + 27, groundY - 22, 0x2a3f38);
  s.line(bx + 14, groundY - 9, bx + 27, groundY - 22, 0x2a3f38);
  s.line(bx + 12, groundY - 22, bx + 14, groundY - 9, 0x2a3f38);
  s.line(bx + 26, groundY - 28, bx + 32, groundY - 9, 0x2a3f38);
  s.rect(bx + 9, groundY - 24, 7, 2, 0x52372c);
  s.line(bx + 23, groundY - 28, bx + 29, groundY - 27, 0x8c888c);
  s.rect(bx + 28, groundY - 25, 9, 8, 0x2b2b33, 0.75);
  s.line(bx + 28, groundY - 25, bx + 37, groundY - 25, 0x6e6c73);
}

/* ========================================================================== */
/* THEME 1: 老小区秋夜街巷 (cat-box) — 768×320 Ultra-Detailed Strips           */
/* ========================================================================== */

function buildCatBoxParallaxLayers(): ParallaxLayerSpec[] {
  const W = PARALLAX_TILE_W;
  const H = PARALLAX_H;

  // Layer 0: 暮色繁星与慢行柔云（弯月单独固定渲染，绝不重复双月！）
  const sky = new AlphaPixelSurface(W, H, 0x11111a);
  for (let y = 0; y < H; y += 2) {
    const t = y / H;
    const col =
      t < 0.45
        ? lerpRgb(0x10111f, 0x232034, t / 0.45)
        : t < 0.78
          ? lerpRgb(0x232034, 0x4b3640, (t - 0.45) / 0.33)
          : lerpRgb(0x4b3640, 0x252026, (t - 0.78) / 0.22);
    sky.rect(0, y, W, 2, col);
  }
  for (let i = 0; i < 68; i += 1) {
    const sx = (i * 79 + 23) % W;
    const sy = 10 + ((i * 41 + 11) % 98);
    sky.set(sx, sy, i % 5 === 0 ? 0xfae9c3 : i % 3 === 0 ? 0xaab4cf : 0x6d7591);
  }
  for (const [cx, cy, rw, rh] of [
    [96, 66, 56, 5.5],
    [282, 48, 68, 6.5],
    [474, 72, 62, 5.5],
    [662, 54, 58, 6],
  ]) {
    sky.ellipse(cx, cy, rw, rh, 0x2c2538, 0.72);
    sky.ellipse(cx + 6, cy + 2.5, rw * 0.82, rh * 0.48, 0x4c3944, 0.55);
  }

  // Layer 1: 远景城市老楼天际线 + 水塔 + 太阳能 + 零星暖灯与电视微蓝窗
  const farCity = new AlphaPixelSurface(W, H);
  const skyline: ReadonlyArray<readonly [number, number, number]> = [
    [0, 128, 52], [50, 146, 42], [90, 114, 58], [146, 138, 48], [192, 122, 60],
    [250, 148, 46], [294, 108, 62], [354, 136, 50], [402, 120, 56], [456, 144, 46],
    [500, 116, 64], [562, 134, 48], [608, 124, 58], [664, 142, 46], [708, 118, 62],
  ];
  for (const [bx, topY, bw] of skyline) {
    farCity.rect(bx, topY, bw, H - topY, 0x1a1824);
    farCity.rect(bx, topY, bw, 2, 0x2c2838);
    // 屋顶阶梯女儿墙、水塔与天线
    farCity.rect(bx + 6, topY - 4, bw - 12, 4, 0x1e1c29);
    if (bw >= 56) {
      farCity.rect(bx + 12, topY - 13, 12, 9, 0x171521);
      farCity.rect(bx + 11, topY - 14, 14, 2, 0x2b2736);
      farCity.line(bx + bw - 14, topY - 4, bx + bw - 14, topY - 19, 0x2d2938);
      if (bx % 3 === 0) farCity.set(bx + bw - 14, topY - 20, 0xc7524a);
    }
    for (let wy = topY + 9; wy < 236; wy += 11) {
      for (let wx = bx + 6; wx < bx + bw - 8; wx += 10) {
        const h = Math.abs((wx * 23 + wy * 41) ^ (bx * 11));
        if (h % 6 === 0) {
          farCity.rect(wx, wy, 5, 6, h % 18 === 0 ? 0x5c7794 : 0xc78e4a);
        } else if (h % 11 === 0) {
          farCity.rect(wx, wy, 5, 6, 0xe8b96c);
        }
      }
    }
  }

  // Layer 2: 中景中国老小区六层板楼（太阳能热水器、晾衣杆、暖窗防盗网、空调外机、深夜小卖部、柔和暖光路灯）
  const midBlock = new AlphaPixelSurface(W, H);
  const compounds: ReadonlyArray<readonly [number, number, number, boolean]> = [
    [16, 134, 124, false],
    [186, 144, 134, true],  // 带深夜暖光小卖部/面馆雨棚
    [366, 126, 128, false],
    [544, 138, 136, true],  // 第二处深夜小店暖光
  ];
  for (const [bx, topY, bw, hasShop] of compounds) {
    midBlock.rect(bx, topY, bw, H - topY, 0x292429);
    midBlock.rect(bx, topY, bw, 3, 0x453b3d);
    midBlock.rect(bx, topY, 3, H - topY, 0x3b3336);
    // 水平楼层腰线
    midBlock.rect(bx, topY + 42, bw, 2, 0x383135);
    midBlock.rect(bx, topY + 84, bw, 2, 0x383135);

    // 屋顶经典中国老小区「太阳能热水器」
    for (const sx of [bx + 18, bx + bw - 38]) {
      midBlock.line(sx, topY, sx + 14, topY - 12, 0x3f3c47);
      midBlock.line(sx + 14, topY, sx + 14, topY - 12, 0x3f3c47);
      midBlock.poly([[sx + 2, topY - 1], [sx + 13, topY - 10], [sx + 16, topY - 8], [sx + 5, topY + 1]], 0x2b3342);
      midBlock.ellipse(sx + 13, topY - 13, 6, 2.6, 0x8f8c94);
      midBlock.ellipse(sx + 13, topY - 14, 5, 1.3, 0xb8b5bd);
    }

    // 多格暖窗 + 防盗网 + 窗帘 + 空调外机 + 晾衣杆
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 4; col += 1) {
        const wx = bx + 11 + col * 29;
        const wy = topY + 11 + row * 40;
        const lit = (bx + row * 5 + col * 3) % 3 !== 1;
        midBlock.rect(wx - 1, wy - 1, 18, 22, 0x1c191f);
        midBlock.rect(wx, wy, 16, 20, lit ? 0xde9f52 : 0x201e26);
        if (lit) {
          midBlock.rect(wx + 1, wy + 1, 14, 7, 0xf5cf86);
          midBlock.rect(wx + 11, wy + 1, 4, 18, 0xc28044); // 窗帘一角
          midBlock.rect(wx + 8, wy, 1, 20, 0x2c2426);
          midBlock.rect(wx, wy + 10, 16, 1, 0x2c2426);
          // 柔和暖窗外溢光晕
          midBlock.ellipse(wx + 8, wy + 10, 14, 12, 0xe8a85c, 0.08);
        }
        // 细铁防盗网下沿与小花盆
        midBlock.rect(wx - 2, wy + 20, 20, 2, 0x3b3438);
        if (lit && col === 1) {
          midBlock.rect(wx + 3, wy + 17, 4, 3, 0x8a4d3a);
          midBlock.ellipse(wx + 5, wy + 15, 2.5, 1.8, 0x4a6b3e);
        }
      }
    }

    // 外挂空调外机（刚好托住 mid 层的狸花母猫！）
    const acX = bx + bw + 2;
    const acY = topY + 52;
    midBlock.rect(acX, acY, 24, 15, 0x66646b);
    midBlock.rect(acX + 1, acY + 1, 22, 13, 0x7d7b82);
    midBlock.rect(acX + 1, acY + 1, 22, 2, 0x9e9b9e);
    midBlock.ellipse(acX + 8, acY + 8, 5, 5, 0x24252c);
    for (let ly = acY + 4; ly <= acY + 12; ly += 2) midBlock.rect(acX + 15, ly, 6, 1, 0x4f4e54);

    // 深夜温暖小卖部 / 面馆卷帘灯箱（柔和暖光洒到街巷）
    if (hasShop) {
      const sx = bx + 20;
      const sy = topY + 94;
      midBlock.rect(sx - 2, sy - 4, 62, 6, 0x8c3a32);
      for (let st = 0; st < 6; st += 1) {
        midBlock.rect(sx + st * 10, sy - 4, 5, 6, 0xd9cbb8);
      }
      midBlock.rect(sx, sy + 2, 58, 30, 0xe8b264);
      midBlock.rect(sx + 3, sy + 5, 52, 18, 0xf7d694);
      midBlock.rect(sx + 28, sy + 2, 2, 30, 0x3b2c26);
      midBlock.ellipse(sx + 29, sy + 28, 42, 14, 0xf2b866, 0.14);
    }
  }

  // 4 盏纤细弯脖老街路灯 + 柔和真透明暖光锥
  for (const lx of [158, 344, 522, 718]) {
    drawSoftLampCone(midBlock, lx + 12, 142, 266);
    midBlock.rect(lx, 144, 3, 128, 0x1f1e26);
    midBlock.line(lx + 1, 144, lx + 12, 139, 0x1f1e26);
    midBlock.line(lx + 1, 145, lx + 12, 140, 0x2f2d38);
    midBlock.rect(lx + 9, 139, 7, 3, 0xfae1a2);
  }

  // Layer 3: 近景砖砌院墙、藤蔓、秋树叶簇、老单车、敞口小纸箱（给墙头/路面猫群提供丰满舞台！）
  const nearWall = new AlphaPixelSurface(W, H);
  // 石板人行道与路缘石
  nearWall.rect(0, 266, W, 54, 0x1d1a1f);
  nearWall.rect(0, 264, W, 3, 0x3c3539);
  for (let gx = 20; gx < W; gx += 48) {
    nearWall.line(gx, 267, gx - 18, 319, 0x141217);
  }
  nearWall.line(0, 286, W, 286, 0x161419);

  // 砖砌院墙段落（y = 222..265，上方给大橘漫步和奶牛猫端坐！）
  const wallSegs: ReadonlyArray<readonly [number, number]> = [
    [0, 224],
    [282, 168],
    [504, 212],
  ];
  for (const [wx, ww] of wallSegs) {
    nearWall.rect(wx, 223, ww, 42, 0x2b2427);
    nearWall.rect(wx - 2, 220, ww + 4, 4, 0x4d4243);
    nearWall.rect(wx - 2, 220, ww + 4, 1, 0x695b59);
    // 墙垛立柱
    nearWall.rect(wx + 6, 217, 14, 48, 0x342c30);
    nearWall.rect(wx + 5, 216, 16, 3, 0x594d4d);
    for (let by = 229; by < 263; by += 7) {
      nearWall.line(wx, by, wx + ww - 1, by, 0x1f1a1d);
    }
    // 垂落深秋藤蔓
    for (let v = 0; v < 3; v += 1) {
      const vx = wx + 36 + v * 52;
      if (vx < wx + ww - 16) {
        nearWall.curve(vx, 224, vx + 3, 236, vx - 2, 246, 0x2e452b, 1);
        nearWall.ellipse(vx + 2, 234, 2.2, 1.5, 0x3f5c38);
        nearWall.ellipse(vx - 2, 243, 2.2, 1.5, 0x4c6b40);
      }
    }
  }

  // 有机叶簇深秋行道树（3 棵错落分布，绝不遮挡墙头猫群）
  for (const [tx, seed] of [
    [254, 1],
    [478, 2],
    [742, 3],
  ]) {
    nearWall.rect(tx - 4, 174, 8, 94, 0x1a161b);
    nearWall.line(tx + 4, 174, tx + 4, 266, 0x3b2f30);
    nearWall.curve(tx, 194, tx - 18, 178, tx - 30, 170, 0x1a161b, 2.4);
    nearWall.curve(tx, 190, tx + 18, 174, tx + 32, 168, 0x1a161b, 2.4);
    drawTreeCanopy(nearWall, tx, 166, 34, 18, 0x1a161e, 0x2b2228, 0x523934, seed);
    drawTreeCanopy(nearWall, tx - 22, 174, 20, 12, 0x18141c, 0x261e24, 0x45312e, seed + 4);
    drawTreeCanopy(nearWall, tx + 22, 172, 22, 12, 0x18141c, 0x292026, 0x573b34, seed + 8);
  }

  // 老式单车 & 敞口暖心纸箱窝（含红毛衣边与两只探头小猫像素）
  drawAlleyBike(nearWall, 146, 268);
  drawAlleyBike(nearWall, 540, 268);

  // 墙根纸箱窝（x=414..450，旁边正是干饭小黑猫！）
  nearWall.rect(414, 249, 36, 17, 0x785640);
  nearWall.rect(414, 249, 36, 2, 0x9e7558);
  nearWall.rect(417, 249, 9, 6, 0xa83e36); // 红毛衣一角
  // 两颗圆圆小猫头探出箱沿
  nearWall.ellipse(425, 246, 4.2, 3.6, 0xde8438);
  nearWall.set(423, 245, 0x9ed96a);
  nearWall.set(427, 245, 0x9ed96a);
  nearWall.ellipse(438, 246, 4.4, 3.6, 0xf5efe6);
  nearWall.set(436, 243, 0x2b272d);
  nearWall.set(440, 243, 0xde8237);
  nearWall.set(436, 246, 0x5db8a0);
  nearWall.set(440, 246, 0x5db8a0);

  return [
    { id: 'sky', speedX: 0.04, depthY: 0.14, surface: sky },
    { id: 'far', speedX: 0.16, depthY: 0.32, surface: farCity },
    { id: 'mid', speedX: 0.42, depthY: 0.62, surface: midBlock },
    { id: 'near', speedX: 0.85, depthY: 1.0, surface: nearWall },
  ];
}

/* ========================================================================== */
/* THEME 2: 乡道日落晚霞 (rural-dogs) — 768×320 Ultra-Detailed Strips          */
/* ========================================================================== */

function buildRuralDogsParallaxLayers(): ParallaxLayerSpec[] {
  const W = PARALLAX_TILE_W;
  const H = PARALLAX_H;
  const horizonY = 158;

  // Layer 0: 晚霞渐层天空 + 暮云（落日单独锚定在左空，绝不重复双日！）
  const sky = new AlphaPixelSurface(W, H, 0x2d283f);
  for (let y = 0; y < H; y += 2) {
    const t = Math.min(1, y / horizonY);
    const col =
      y > horizonY
        ? lerpRgb(0x73572c, 0x3d2e1e, (y - horizonY) / (H - horizonY))
        : t < 0.4
          ? lerpRgb(0x25233c, 0x734252, t / 0.4)
          : t < 0.76
            ? lerpRgb(0x734252, 0xc96e44, (t - 0.4) / 0.36)
            : lerpRgb(0xc96e44, 0xf5c172, (t - 0.76) / 0.24);
    sky.rect(0, y, W, 2, col);
  }
  for (const [cx, cy, rw, rh] of [
    [98, 48, 56, 6],
    [264, 36, 72, 7],
    [438, 62, 58, 5.5],
    [618, 42, 68, 6.5],
    [186, 78, 46, 4.5],
    [532, 82, 48, 4.5],
  ]) {
    sky.ellipse(cx, cy, rw, rh, 0x5c3c4f, 0.65);
    sky.ellipse(cx + 6, cy + 2.5, rw * 0.84, rh * 0.5, 0xe38f5b, 0.76);
  }

  // Layer 1: 三重雾岚远山 + 村落白墙黛瓦农舍与袅袅炊烟 + 溪上拱桥
  const farHills = new AlphaPixelSurface(W, H);
  for (let x = 0; x < W; x += 2) {
    const a = (x / W) * Math.PI * 2;
    const h1 = Math.round(32 + Math.sin(a * 2) * 14 + Math.cos(a * 3 + 0.5) * 9);
    farHills.rect(x, horizonY - h1, 2, h1 + 12, 0x5c4554);
    const h2 = Math.round(20 + Math.cos(a * 2 + 1.3) * 9 + Math.sin(a * 4) * 4);
    farHills.rect(x, horizonY - h2, 2, h2 + 12, 0x473645);
    const h3 = Math.round(11 + Math.sin(a * 3 + 2.1) * 5);
    farHills.rect(x, horizonY - h3, 2, h3 + 12, 0x362936);
  }
  // 两处依山白墙黛瓦村落（屋檐出挑、暖灯窗、木门、矮院墙与炊烟）
  const villages: ReadonlyArray<readonly [number, number, number, number]> = [
    [118, 138, 30, 17],
    [152, 142, 24, 13],
    [180, 144, 20, 11],
    [496, 139, 32, 16],
    [532, 143, 22, 12],
  ];
  for (const [hx, hy, hw, hh] of villages) {
    farHills.rect(hx, hy, hw, hh, 0xb8a290);
    farHills.rect(hx + hw - 5, hy, 5, hh, 0x948072);
    farHills.poly([[hx - 5, hy + 1], [hx + hw / 2, hy - 8], [hx + hw + 5, hy + 1]], 0x332c38);
    farHills.line(hx - 5, hy + 1, hx + hw / 2, hy - 8, 0x6b5a5f);
    farHills.rect(hx + 5, hy + 5, 5, 5, 0xf5c46c);
    farHills.rect(hx + 15, hy + hh - 7, 5, 7, 0x4a3934);
    // 袅袅炊烟
    farHills.rect(hx + hw - 9, hy - 11, 3, 7, 0x4f403f);
    farHills.ellipse(hx + hw - 7, hy - 16, 3.5, 2.2, 0xebdace, 0.34);
    farHills.ellipse(hx + hw - 2, hy - 23, 5, 2.8, 0xebdace, 0.24);
    farHills.ellipse(hx + hw + 5, hy - 31, 6.5, 3.2, 0xebdace, 0.16);
  }
  // 远村小石拱桥与晚霞溪水倒影
  farHills.rect(318, 155, 78, 8, 0xd48e59, 0.72);
  farHills.rect(330, 157, 46, 2, 0xf7cf86, 0.75);
  farHills.poly([[336, 155], [357, 145], [378, 155]], 0x665959);
  farHills.ellipse(357, 155, 11, 6, 0xd48e59);

  // Layer 2: 中景金黄风吹稻田 + 6 座圆锥草垛 + 6 根连续乡道电线杆与双股下垂电线
  const midField = new AlphaPixelSurface(W, H);
  for (let y = horizonY; y < 262; y += 2) {
    const t = (y - horizonY) / (262 - horizonY);
    midField.rect(0, y, W, 2, lerpRgb(0x7c602c, 0xb88938, t));
  }
  // 错落自然稻浪与沉甸甸金稻穗
  for (let row = 0; row < 13; row += 1) {
    const frac = (row + 0.5) / 13;
    const baseRy = Math.round(horizonY + 6 + Math.pow(frac, 1.18) * (256 - horizonY));
    const stepX = Math.max(6, Math.round(6 + frac * 6));
    const stalkH = Math.max(3, Math.round(3 + frac * 5));
    for (let rx = (row * 13) % stepX; rx < W; rx += stepX) {
      const h = (rx * 37 + row * 71) ^ (rx * 13);
      const sx = rx + ((Math.abs(h) % 5) - 2);
      const sy = baseRy + ((Math.abs(h >> 3) % 3) - 1);
      const tone = Math.abs(h) % 3 === 0 ? 0xe5b755 : Math.abs(h) % 3 === 1 ? 0xa1762d : 0x755726;
      midField.line(sx, sy, sx + 2, sy - stalkH, tone);
      if (frac > 0.35 && Math.abs(h >> 2) % 2 === 0) {
        midField.set(sx + 3, sy - stalkH, 0xf5ce74);
      }
    }
  }
  // 青绿斜向田埂
  midField.line(0, 196, 384, 214, 0x544a2c);
  midField.line(384, 214, 768, 196, 0x544a2c);

  // 6 座中国乡土圆锥草垛
  for (const [hx, hy, hw, hh] of [
    [98, 216, 28, 25],
    [136, 224, 34, 30],
    [320, 210, 26, 23],
    [496, 218, 30, 27],
    [536, 226, 36, 32],
    [688, 214, 28, 24],
  ]) {
    drawHaystackTile(midField, hx, hy, hw, hh);
  }

  // 6 根等距水泥电线杆（间距 128px，768 整除，首尾电线无缝相连！）
  const poleSpacing = 128;
  for (let i = 0; i < 6; i += 1) {
    const px1 = i * poleSpacing + 44;
    const px2 = (i + 1) * poleSpacing + 44;
    const midX = (px1 + px2) / 2;
    midField.curve(px1 - 8, 96, midX - 6, 118, px2 - 8, 96, 0x2b2530, 1);
    midField.curve(px1 + 8, 96, midX + 6, 122, px2 + 8, 96, 0x2b2530, 1);
    midField.rect(px1 - 2, 86, 4, 146, 0x3b333b);
    midField.line(px1 - 2, 86, px1 - 2, 232, 0x735b58);
    midField.rect(px1 - 10, 94, 21, 3, 0x3b333b);
    midField.set(px1 - 8, 93, 0xc7bfb8);
    midField.set(px1 + 8, 93, 0xc7bfb8);
  }

  // Layer 3: 近景乡下水泥路 + 伸缩缝 + 木护桩 + 野草 + 挂满橘红柿子的老柿子树
  const nearRoad = new AlphaPixelSurface(W, H);
  // 草地路肩与水泥路面
  nearRoad.rect(0, 248, W, 10, 0x4f472d);
  nearRoad.rect(0, 256, W, 64, 0x7d6d64);
  nearRoad.rect(0, 256, W, 3, 0xa89486);
  nearRoad.rect(0, 270, W, 22, 0x8f7d72, 0.45);
  // 水泥路横向伸缩缝与裂纹
  for (let sx = 24; sx < W; sx += 96) {
    nearRoad.line(sx, 258, sx - 20, 319, 0x524642);
    nearRoad.line(sx + 1, 258, sx - 19, 319, 0xa39084);
  }
  // 零星矮木桩与乡野小草
  for (let fx = 36; fx < W; fx += 72) {
    nearRoad.rect(fx, 238, 4, 14, 0x4a3529);
    nearRoad.line(fx, 238, fx, 252, 0x7a5942);
    nearRoad.line(fx + 2, 243, fx + 72, 243, 0x4a3529);
  }
  for (let gx = 18; gx < W; gx += 46) {
    nearRoad.line(gx, 254, gx - 3, 247, 0x3d5c33);
    nearRoad.line(gx, 254, gx + 3, 246, 0x4e733e);
    nearRoad.line(gx + 2, 254, gx + 6, 249, 0x628a48);
  }

  // 3 棵左/中/右老柿子树（挂满夕阳红灯笼柿子，枝头高悬不遮路面小狗！）
  for (const [tx, seed] of [
    [22, 1],
    [392, 2],
    [682, 3],
  ]) {
    nearRoad.poly([[tx - 7, 260], [tx + 7, 260], [tx + 10, 146], [tx - 4, 126]], 0x261a1c);
    nearRoad.line(tx + 7, 260, tx + 10, 146, 0x7a4d40);
    nearRoad.curve(tx + 4, 152, tx + 36, 130, tx + 76, 118, 0x261a1c, 4.2);
    nearRoad.curve(tx + 2, 134, tx + 32, 114, tx + 64, 102, 0x261a1c, 3.2);
    nearRoad.curve(tx + 2, 148, tx - 24, 132, tx - 44, 122, 0x261a1c, 3.0);

    drawTreeCanopy(nearRoad, tx + 24, 116, 28, 13, 0x362222, 0x523229, 0x804c34, seed);
    drawTreeCanopy(nearRoad, tx + 58, 112, 24, 12, 0x362222, 0x523229, 0x804c34, seed + 2);
    drawTreeCanopy(nearRoad, tx - 18, 124, 22, 11, 0x362222, 0x4f3028, 0x7a4832, seed + 5);

    for (const [ox, oy] of [
      [-26, 126], [-8, 118], [14, 122], [28, 110], [42, 120],
      [56, 106], [70, 116], [20, 130], [50, 124],
    ]) {
      nearRoad.ellipse(tx + ox, oy, 3.6, 3.1, 0xb8411f);
      nearRoad.ellipse(tx + ox + 0.5, oy - 0.5, 2.8, 2.4, 0xeb6726);
      nearRoad.set(tx + ox + 1.5, oy - 1.5, 0xfdd582);
      nearRoad.rect(tx + ox - 1, oy - 4, 3, 1, 0x344a2a);
    }
  }

  return [
    { id: 'sky', speedX: 0.04, depthY: 0.14, surface: sky },
    { id: 'far', speedX: 0.15, depthY: 0.34, surface: farHills },
    { id: 'mid', speedX: 0.42, depthY: 0.65, surface: midField },
    { id: 'near', speedX: 0.86, depthY: 1.0, surface: nearRoad },
  ];
}

export function buildParallaxLayers(theme: ParallaxTheme): ParallaxLayerSpec[] {
  return theme === 'cat-box' ? buildCatBoxParallaxLayers() : buildRuralDogsParallaxLayers();
}

export function surfaceToOffscreenCanvas(surface: AlphaPixelSurface): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = surface.w;
  canvas.height = surface.h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(surface.w, surface.h);
  const out = img.data;
  const src = surface.data;
  for (let i = 0; i < src.length; i += 1) {
    const v = src[i];
    const a = v >>> 24;
    if (a === 0) continue;
    const p = i * 4;
    out[p] = (v >> 16) & 255;
    out[p + 1] = (v >> 8) & 255;
    out[p + 2] = v & 255;
    out[p + 3] = a;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function rgbToHex(rgb: number): string {
  return `#${rgb.toString(16).padStart(6, '0')}`;
}

/** Headless/mock-canvas fallback span renderer for unit tests */
function flushAlphaSurfaceFallback(
  ctx: CanvasRenderingContext2D,
  surface: AlphaPixelSurface,
  offsetX: number,
  offsetY: number,
  scale: number,
  viewW: number,
): void {
  let lastColor = -1;
  const wrapX = ((Math.round(offsetX) % surface.w) + surface.w) % surface.w;
  const oy = Math.round(offsetY);
  const cols = Math.ceil(viewW / scale);
  for (let y = 0; y < surface.h; y += 1) {
    const py = y + oy;
    const row = y * surface.w;
    let x = 0;
    while (x < cols) {
      const sx = (x + wrapX) % surface.w;
      const v = surface.data[row + sx];
      const a = v >>> 24;
      if (a < 64) {
        x += 1;
        continue;
      }
      const rgb = v & 0xffffff;
      let end = x + 1;
      while (end < cols) {
        const nsx = (end + wrapX) % surface.w;
        const nv = surface.data[row + nsx];
        if ((nv >>> 24) < 64 || (nv & 0xffffff) !== rgb) break;
        end += 1;
      }
      if (rgb !== lastColor) {
        ctx.fillStyle = rgbToHex(rgb);
        lastColor = rgb;
      }
      ctx.fillRect(x * scale, py * scale, (end - x) * scale, scale);
      x = end;
    }
  }
}

/** 绘制固定锚点的唯一明月或落日（纯像素阶梯柔晕，杜绝双月/双日重复！） */
function drawPixelHalo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  alpha: number,
  scale: number,
): void {
  const s = Math.max(1, Math.round(scale));
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  for (let dy = -radius; dy <= radius; dy += 2) {
    const span = Math.floor(Math.sqrt(Math.max(0, radius * radius - dy * dy)));
    ctx.fillRect(
      Math.round(cx - span * scale),
      Math.round(cy + dy * scale),
      Math.round((span * 2 + 1) * scale),
      s * 2,
    );
  }
  ctx.globalAlpha = 1;
}

function drawCelestialAnchor(
  ctx: CanvasRenderingContext2D,
  theme: ParallaxTheme,
  cw: number,
  scale: number,
  cameraX: number,
  cameraY: number,
): void {
  const px = Math.max(1, Math.round(scale));
  if (theme === 'cat-box') {
    const mx = Math.round(cw * 0.24 - Math.sin(cameraX * 0.002) * 8 * scale);
    const my = Math.round((50 + cameraY * 0.08) * scale);
    drawPixelHalo(ctx, mx, my, 34, '#e8bc7a', 0.06, scale);
    drawPixelHalo(ctx, mx, my, 20, '#f2cf94', 0.11, scale);

    const r = 11;
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        const inMoon = dx * dx + dy * dy <= r * r;
        const inCut = (dx - 4.4) * (dx - 4.4) + (dy + 1.8) * (dy + 1.8) <= 9.6 * 9.6;
        if (inMoon && !inCut) {
          ctx.fillStyle = dy < -3 ? '#fff3d1' : '#f5deaa';
          ctx.fillRect(Math.round(mx + dx * scale), Math.round(my + dy * scale), px, px);
        }
      }
    }
    return;
  }

  const sx = Math.round(cw * 0.28 - Math.sin(cameraX * 0.0018) * 10 * scale);
  const sy = Math.round((144 + cameraY * 0.08) * scale);
  drawPixelHalo(ctx, sx, sy, 64, '#f5be72', 0.12, scale);
  drawPixelHalo(ctx, sx, sy, 36, '#fad388', 0.22, scale);

  const r = 17;
  for (let dy = -r; dy <= r; dy += 1) {
    for (let dx = -r; dx <= r; dx += 1) {
      const d2 = dx * dx + dy * dy;
      if (d2 <= r * r) {
        ctx.fillStyle = d2 <= 11 * 11 ? '#fff7dc' : '#fce4a4';
        ctx.fillRect(Math.round(sx + dx * scale), Math.round(sy + dy * scale), px, px);
      }
    }
  }
}

export interface ParallaxRenderOptions {
  layers: ParallaxLayerSpec[];
  offscreens?: Array<HTMLCanvasElement | null>;
  actorCache?: ParallaxActorCache;
  theme: ParallaxTheme;
  cameraX: number;
  cameraY: number;
  elapsedMs: number;
}

/**
 * Composite all 4 seamless `768×320` pixel strips + unique celestial anchor +
 * animated mid/near pixel animals + Layer 5 foreground drifting leaves/fireflies.
 */
export function drawParallaxFrame(
  ctx: CanvasRenderingContext2D,
  opts: ParallaxRenderOptions,
): void {
  const { layers, offscreens, actorCache, theme, cameraX, cameraY, elapsedMs } = opts;
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;
  if (cw <= 0 || ch <= 0) return;

  const scale = Math.max(1, ch / PARALLAX_H);
  const tileScreenW = PARALLAX_TILE_W * scale;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = theme === 'cat-box' ? '#11111a' : '#2d283f';
  ctx.fillRect(0, 0, cw, ch);

  const artBackdrop = getLoadedBackdropImage(theme);
  if (artBackdrop && typeof ctx.drawImage === 'function') {
    // 使用真像素无缝场景图：按高度精确对齐并保留鼠标/滚轮横向巡游与轻微垂直景深
    const imgW = artBackdrop.naturalWidth;
    const imgH = artBackdrop.naturalHeight;
    const bgScale = ch / imgH;
    const drawW = Math.ceil(imgW * bgScale);
    const padY = Math.ceil(12 * bgScale);
    const drawH = ch + padY * 2;
    const scrollPx = (((cameraX * 0.48 * bgScale) % drawW) + drawW) % drawW;
    const startX = -Math.round(scrollPx);
    const offsetY = Math.max(-padY, Math.min(padY, Math.round(cameraY * 0.75 * bgScale))) - padY;

    for (let x = startX; x < cw; x += drawW) {
      ctx.drawImage(artBackdrop, x, offsetY, drawW + 1, drawH);
    }
  } else {
    for (let i = 0; i < layers.length; i += 1) {
      const layer = layers[i];
      const layerOffsetX = cameraX * layer.speedX;
      const layerOffsetY = Math.round(cameraY * layer.depthY);
      const offscreen = offscreens?.[i] ?? null;

      if (offscreen && typeof ctx.drawImage === 'function') {
        const rawScroll = ((layerOffsetX % PARALLAX_TILE_W) + PARALLAX_TILE_W) % PARALLAX_TILE_W;
        const startX = -Math.round(rawScroll * scale);
        const drawY = Math.round(layerOffsetY * scale);
        for (let x = startX; x < cw; x += Math.round(tileScreenW)) {
          ctx.drawImage(
            offscreen,
            x,
            drawY,
            Math.ceil(tileScreenW) + 1,
            Math.ceil(PARALLAX_H * scale) + 1,
          );
        }
      } else {
        flushAlphaSurfaceFallback(ctx, layer.surface, layerOffsetX, layerOffsetY, Math.round(scale), cw);
      }

      // 在天空层之后、远山/城市之前绘制唯一明月或落日（不被重复平铺，又被建筑与山峦自然遮挡！）
      if (layer.id === 'sky') {
        drawCelestialAnchor(ctx, theme, cw, scale, cameraX, cameraY);
      }

      // 在中景与近景层上实时绘制精绘动态猫狗群像！
      if (layer.id === 'mid' || layer.id === 'near') {
        drawParallaxActors(ctx, {
          theme,
          band: layer.id,
          cache: actorCache,
          layerOffsetX,
          layerOffsetY,
          tileW: PARALLAX_TILE_W,
          scale,
          cw,
          elapsedMs,
        });
      }
    }
  }

  // Layer 5 (1.22× foreground speed): 飘落金秋树叶 / 暖光微尘 / 晚霞流萤
  const fgShift = cameraX * 1.22;
  const pxSize = Math.max(2, Math.round(scale));
  for (let m = 0; m < 22; m += 1) {
    const seed = m * 83 + 17;
    const fall = (elapsedMs / (4800 + (m % 5) * 950) + m * 0.11) % 1;
    const worldX = seed * 23 - fgShift + Math.sin(fall * Math.PI * 3 + m) * 16;
    const wrapPx = ((worldX % PARALLAX_TILE_W) + PARALLAX_TILE_W) % PARALLAX_TILE_W;
    const sx = Math.round((wrapPx / PARALLAX_TILE_W) * cw);
    const sy = Math.round((fall * (PARALLAX_H + 18) - 9 + cameraY * 1.2) * scale);

    if (theme === 'cat-box') {
      if (m % 3 === 0) {
        ctx.fillStyle = m % 6 === 0 ? '#d98a38' : '#c46b33';
        ctx.fillRect(sx, sy, pxSize * 2, pxSize);
        ctx.fillStyle = '#f2bf66';
        ctx.fillRect(sx, sy, pxSize, pxSize);
      } else {
        ctx.globalAlpha = 0.22 + Math.sin(fall * Math.PI) * 0.42;
        ctx.fillStyle = '#fae4b4';
        ctx.fillRect(sx, sy, pxSize, pxSize);
        ctx.globalAlpha = 1;
      }
    } else {
      ctx.globalAlpha = 0.22 + Math.sin(fall * Math.PI) * 0.48;
      ctx.fillStyle = m % 4 === 0 ? '#fff5d4' : '#fce3a2';
      ctx.fillRect(sx, sy, pxSize, pxSize);
      ctx.globalAlpha = 1;
    }
  }

  ctx.restore();
}
