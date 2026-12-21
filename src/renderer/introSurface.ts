/**
 * Pure integer pixel-buffer rasterizer for high-craft `320×180` opening intro scenes.
 * Zero anti-aliasing blur, 4×4 Bayer dithering, light-aware Selout sprite blitting,
 * and fast horizontal RLE span flushing to Canvas2D.
 */

const BAYER4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

export function bayerThreshold(x: number, y: number): number {
  return (BAYER4[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
}

export function lerpRgb(c1: number, c2: number, t: number): number {
  const k = t <= 0 ? 0 : t >= 1 ? 1 : t;
  const r1 = (c1 >> 16) & 255;
  const g1 = (c1 >> 8) & 255;
  const b1 = c1 & 255;
  const r2 = (c2 >> 16) & 255;
  const g2 = (c2 >> 8) & 255;
  const b2 = c2 & 255;
  const r = Math.round(r1 + (r2 - r1) * k);
  const g = Math.round(g1 + (g2 - g1) * k);
  const b = Math.round(b1 + (b2 - b1) * k);
  return (r << 16) | (g << 8) | b;
}

function rgbToHex(rgb: number): string {
  return `#${rgb.toString(16).padStart(6, '0')}`;
}

export interface DiagonalLightShaftOpts {
  minY: number;
  maxY: number;
  topLeft: number;
  topRight: number;
  botLeft: number;
  botRight: number;
  intensity: number;
  tint: number;
}

export class PixelSurface {
  readonly w: number;
  readonly h: number;
  readonly data: Uint32Array;

  constructor(w: number, h: number, bgRgb: number) {
    this.w = w;
    this.h = h;
    this.data = new Uint32Array(w * h);
    this.data.fill(bgRgb & 0xffffff);
  }

  set(x: number, y: number, rgb: number): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
    this.data[iy * this.w + ix] = rgb & 0xffffff;
  }

  blend(x: number, y: number, rgb: number, alpha: number): void {
    if (alpha <= 0) return;
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
    const idx = iy * this.w + ix;
    this.data[idx] = alpha >= 1 ? (rgb & 0xffffff) : lerpRgb(this.data[idx], rgb, alpha);
  }

  rect(x: number, y: number, w: number, h: number, rgb: number): void {
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.w, Math.round(x + w));
    const y1 = Math.min(this.h, Math.round(y + h));
    const c = rgb & 0xffffff;
    for (let py = y0; py < y1; py += 1) {
      const row = py * this.w;
      for (let px = x0; px < x1; px += 1) {
        this.data[row + px] = c;
      }
    }
  }

  rectAlpha(x: number, y: number, w: number, h: number, rgb: number, alpha: number): void {
    if (alpha <= 0) return;
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.w, Math.round(x + w));
    const y1 = Math.min(this.h, Math.round(y + h));
    for (let py = y0; py < y1; py += 1) {
      const row = py * this.w;
      for (let px = x0; px < x1; px += 1) {
        this.data[row + px] = lerpRgb(this.data[row + px], rgb, alpha);
      }
    }
  }

  roundRect(x: number, y: number, w: number, h: number, r: number, rgb: number): void {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    const iw = Math.round(w);
    const ih = Math.round(h);
    const ir = Math.max(0, Math.min(Math.floor(Math.min(iw, ih) / 2), Math.round(r)));
    for (let dy = 0; dy < ih; dy += 1) {
      let inset = 0;
      if (dy < ir) {
        const d = ir - dy - 0.35;
        inset = ir - Math.floor(Math.sqrt(Math.max(0, ir * ir - d * d)));
      } else if (dy >= ih - ir) {
        const d = dy - (ih - ir - 1) - 0.35;
        inset = ir - Math.floor(Math.sqrt(Math.max(0, ir * ir - d * d)));
      }
      this.rect(x0 + inset, y0 + dy, iw - inset * 2, 1, rgb);
    }
  }

  ellipse(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    rgb: number,
    angleRad = 0,
    alpha = 1,
  ): void {
    if (rx <= 0 || ry <= 0 || alpha <= 0) return;
    const cos = Math.cos(-angleRad);
    const sin = Math.sin(-angleRad);
    const bound = Math.ceil(Math.max(rx, ry)) + 1;
    const x0 = Math.max(0, Math.floor(cx - bound));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + bound));
    const y0 = Math.max(0, Math.floor(cy - bound));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + bound));
    const invRx2 = 1 / (rx * rx);
    const invRy2 = 1 / (ry * ry);
    const c = rgb & 0xffffff;
    for (let py = y0; py <= y1; py += 1) {
      const dy = py - cy;
      const row = py * this.w;
      for (let px = x0; px <= x1; px += 1) {
        const dx = px - cx;
        const lx = dx * cos - dy * sin;
        const ly = dx * sin + dy * cos;
        if (lx * lx * invRx2 + ly * ly * invRy2 <= 1.02) {
          this.data[row + px] = alpha >= 1 ? c : lerpRgb(this.data[row + px], c, alpha);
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
    const c = rgb & 0xffffff;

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
      const row = py * this.w;
      for (let k = 0; k + 1 < nodes.length; k += 2) {
        const x0 = Math.max(0, Math.ceil(nodes[k] - 0.5));
        const x1 = Math.min(this.w - 1, Math.floor(nodes[k + 1] - 0.5));
        for (let px = x0; px <= x1; px += 1) {
          this.data[row + px] = alpha >= 1 ? c : lerpRgb(this.data[row + px], c, alpha);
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
    for (let guard = 0; guard < 1000; guard += 1) {
      this.blend(ix0, iy0, rgb, alpha);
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

  taperedCurve(
    x0: number,
    y0: number,
    cx: number,
    cy: number,
    x1: number,
    y1: number,
    rStart: number,
    rEnd: number,
    rgb: number,
    alpha = 1,
  ): void {
    const steps = Math.max(18, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.4));
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const mt = 1 - t;
      const px = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
      const py = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
      const r = rStart + (rEnd - rStart) * t;
      this.ellipse(px, py, r, r, rgb, 0, alpha);
    }
  }

  applyDiagonalLightShaft(opts: DiagonalLightShaftOpts): void {
    const { minY, maxY, topLeft, topRight, botLeft, botRight, intensity, tint } = opts;
    const y0 = Math.max(0, Math.round(minY));
    const y1 = Math.min(this.h - 1, Math.round(maxY));
    const denom = Math.max(1, y1 - y0);
    for (let py = y0; py <= y1; py += 1) {
      const ty = (py - y0) / denom;
      const left = topLeft + (botLeft - topLeft) * ty;
      const right = topRight + (botRight - topRight) * ty;
      const row = py * this.w;
      const xStart = Math.max(0, Math.floor(left - 8));
      const xEnd = Math.min(this.w - 1, Math.ceil(right + 8));
      for (let px = xStart; px <= xEnd; px += 1) {
        let edgeMask = 1;
        if (px < left) edgeMask = Math.max(0, 1 - (left - px) / 8);
        else if (px > right) edgeMask = Math.max(0, 1 - (px - right) / 8);
        if (edgeMask <= 0) continue;
        if (edgeMask < 1 && bayerThreshold(px, py) > edgeMask) continue;
        const boost = intensity * (1 - ty * 0.28);
        this.data[row + px] = lerpRgb(this.data[row + px], tint, boost);
      }
    }
  }

  /**
   * Flush integer pixel buffer onto Canvas2D using horizontal RLE span merging.
   * Works smoothly in browsers and headless mock canvases alike.
   */
  flush(ctx: CanvasRenderingContext2D, scale: number): void {
    const s = Math.max(1, Math.round(scale));
    let lastColor = -1;
    for (let y = 0; y < this.h; y += 1) {
      const row = y * this.w;
      let x = 0;
      while (x < this.w) {
        const col = this.data[row + x];
        let runEnd = x + 1;
        while (runEnd < this.w && this.data[row + runEnd] === col) {
          runEnd += 1;
        }
        if (col !== lastColor) {
          ctx.fillStyle = rgbToHex(col);
          lastColor = col;
        }
        ctx.fillRect(x * s, y * s, (runEnd - x) * s, s);
        x = runEnd;
      }
    }
  }
}

export interface SpriteSelout {
  topLit: number;
  sideMid: number;
  botDark: number;
  lightDir?: 'top' | 'top-left' | 'top-right';
}

export function drawPixelSprite(
  surface: PixelSurface,
  ox: number,
  oy: number,
  rows: readonly string[],
  palette: Readonly<Record<string, number>>,
  opts: { flipX?: boolean; selout?: SpriteSelout } = {},
): void {
  const h = rows.length;
  if (h === 0) return;
  const w = rows[0].length;
  const flipX = Boolean(opts.flipX);
  const rx0 = Math.round(ox);
  const ry0 = Math.round(oy);

  const filled = new Uint8Array(w * h);
  for (let y = 0; y < h; y += 1) {
    const row = rows[y];
    for (let x = 0; x < w; x += 1) {
      const sx = flipX ? w - 1 - x : x;
      const ch = row[sx];
      if (ch && ch !== '.' && ch !== ' ' && palette[ch] !== undefined) {
        filled[y * w + x] = 1;
      }
    }
  }

  if (opts.selout) {
    const { topLit, sideMid, botDark, lightDir = 'top' } = opts.selout;
    for (let y = -1; y <= h; y += 1) {
      for (let x = -1; x <= w; x += 1) {
        const inside = x >= 0 && x < w && y >= 0 && y < h && filled[y * w + x] === 1;
        if (inside) continue;

        const hasAbove = y > 0 && x >= 0 && x < w && filled[(y - 1) * w + x] === 1;
        const hasBelow = y + 1 < h && x >= 0 && x < w && filled[(y + 1) * w + x] === 1;
        const hasLeft = x > 0 && y >= 0 && y < h && filled[y * w + (x - 1)] === 1;
        const hasRight = x + 1 < w && y >= 0 && y < h && filled[y * w + (x + 1)] === 1;
        if (!hasAbove && !hasBelow && !hasLeft && !hasRight) continue;

        let outCol = sideMid;
        if (hasBelow && !hasAbove) {
          outCol = topLit;
        } else if (hasAbove && !hasBelow) {
          outCol = botDark;
        } else if (lightDir === 'top-left' && hasRight && !hasLeft) {
          outCol = lerpRgb(topLit, sideMid, 0.35);
        } else if (lightDir === 'top-right' && hasLeft && !hasRight) {
          outCol = lerpRgb(topLit, sideMid, 0.35);
        } else if (hasLeft && !hasRight && lightDir === 'top-left') {
          outCol = lerpRgb(sideMid, botDark, 0.5);
        }
        surface.set(rx0 + x, ry0 + y, outCol);
      }
    }
  }

  for (let y = 0; y < h; y += 1) {
    const row = rows[y];
    for (let x = 0; x < w; x += 1) {
      const sx = flipX ? w - 1 - x : x;
      const ch = row[sx];
      if (!ch || ch === '.' || ch === ' ') continue;
      const col = palette[ch];
      if (col !== undefined) {
        surface.set(rx0 + x, ry0 + y, col);
      }
    }
  }
}

export function drawBrickCluster(
  s: PixelSurface,
  x: number,
  y: number,
  rows: number,
  cols: number,
  brickRgb: number,
  litRgb: number,
  mortarRgb: number,
): void {
  const bw = 11;
  const bh = 5;
  for (let r = 0; r < rows; r += 1) {
    const offset = r % 2 === 1 ? 5 : 0;
    for (let c = 0; c < cols; c += 1) {
      if ((r + c) % 3 === 2 && rows > 1 && c === cols - 1) continue;
      const bx = x + c * (bw + 2) + offset;
      const by = y + r * (bh + 2);
      s.rect(bx - 1, by - 1, bw + 2, bh + 2, mortarRgb);
      s.rect(bx, by, bw, bh, brickRgb);
      s.rect(bx, by, bw, 1, litRgb);
      s.rect(bx, by, 1, bh, litRgb);
    }
  }
}

export function drawGroundWeed(
  s: PixelSurface,
  x: number,
  y: number,
  sway: number,
  scale = 1,
): void {
  const tipX = Math.round(sway * 1.4);
  s.taperedCurve(x, y, x - 3 * scale, y - 5 * scale, x - 6 * scale + tipX, y - 9 * scale, 1.3 * scale, 0.7 * scale, 0x385233);
  s.taperedCurve(x, y, x + 2 * scale, y - 6 * scale, x + 5 * scale + tipX, y - 10 * scale, 1.3 * scale, 0.7 * scale, 0x45633a);
  s.ellipse(x - 6 * scale + tipX, y - 9 * scale, 2.3 * scale, 1.4 * scale, 0x567a44, -0.4);
  s.ellipse(x + 5 * scale + tipX, y - 10 * scale, 2.4 * scale, 1.5 * scale, 0x628a4d, 0.4);
  s.ellipse(x + tipX * 0.5, y - 6 * scale, 1.8 * scale, 2.2 * scale, 0x4c6e3f, 0);
}

export function drawSparkleMote(s: PixelSurface, x: number, y: number, alpha: number): void {
  if (alpha <= 0.08) return;
  const ix = Math.round(x);
  const iy = Math.round(y);
  s.blend(ix, iy, 0xfcf0cf, alpha);
  s.blend(ix - 1, iy, 0xe8c78a, alpha * 0.45);
  s.blend(ix + 1, iy, 0xe8c78a, alpha * 0.45);
  s.blend(ix, iy - 1, 0xe8c78a, alpha * 0.45);
  s.blend(ix, iy + 1, 0xe8c78a, alpha * 0.45);
}
