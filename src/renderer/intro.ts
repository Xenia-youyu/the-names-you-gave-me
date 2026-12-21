import type { BreedDefinition, LifeArchive } from '../types';
import { BREED_MAP, getBreed } from '../data/breeds';
import {
  getLoadedIntroCatBoxAssets,
  getLoadedIntroRuralDogsAssets,
  type LoadedIntroCatBoxAssets,
  type LoadedIntroRuralDogsAssets,
} from './pixelAssets';
import {
  PixelSurface,
  bayerThreshold,
  drawBrickCluster,
  drawGroundWeed,
  drawSparkleMote,
  lerpRgb,
} from './introSurface';
import {
  drawBigYellowDog,
  drawBlackKitten,
  drawBlackTanDog,
  drawBoxRimPaws,
  drawCalicoKitten,
  drawMomTabby,
  drawMottledPuppy,
  drawOrangeKitten,
  drawTabbyKitten,
  type IntroMemoryMark,
} from './introSprites';

export const INTRO_WIDTH = 320;
export const INTRO_HEIGHT = 180;
export const INTRO_DURATION_MS = 4200;

export type IntroVariant = 'rural-dogs' | 'cat-box';

export interface IntroConfig {
  variant: IntroVariant;
  breed: BreedDefinition;
  hasNewCollar: boolean;
  hasFadedCollar: boolean;
  hasEarNotch: boolean;
  memoryName: string | null;
}

export function pickIntroConfig(
  archives: LifeArchive[],
  randomValue = Math.random(),
  forcedVariant?: IntroVariant,
): IntroConfig {
  const variant: IntroVariant = forcedVariant ?? (randomValue < 0.5 ? 'rural-dogs' : 'cat-box');
  const targetSpecies = variant === 'rural-dogs' ? 'dog' : 'cat';

  const matchingArchives = archives.filter(
    (item) => item.species === targetSpecies && Boolean(BREED_MAP[item.breedId]),
  );

  if (matchingArchives.length > 0) {
    const idx = Math.min(
      matchingArchives.length - 1,
      Math.floor(((randomValue * 9973) % 1) * matchingArchives.length),
    );
    const chosen = matchingArchives[idx];
    const breed =
      BREED_MAP[chosen.breedId] ?? getBreed(targetSpecies === 'dog' ? 'dog-tugou' : 'cat-orange');
    const memoryName = chosen.trueName ?? chosen.names[chosen.names.length - 1]?.name ?? null;
    return {
      variant,
      breed,
      hasNewCollar: chosen.endingType === 'indoor-natural' || chosen.endingType === 'reunited-home',
      hasFadedCollar: chosen.endingType === 're-abandoned',
      hasEarNotch: chosen.endingType === 'sanctuary-natural',
      memoryName,
    };
  }

  const fallbackBreedId =
    variant === 'rural-dogs' ? 'dog-tugou' : randomValue > 0.75 ? 'cat-lihua' : 'cat-orange';

  return {
    variant,
    breed: getBreed(fallbackBreedId),
    hasNewCollar: false,
    hasFadedCollar: false,
    hasEarNotch: false,
    memoryName: null,
  };
}

/** 透明像素圆环（老单车辐条与后方墙裙/砖缝自然透视） */
function drawWheel(s: PixelSurface, wx: number, wy: number, rOuter: number): void {
  for (let a = 0; a < 4; a += 1) {
    const ang = (a * Math.PI) / 4;
    s.line(
      wx - Math.cos(ang) * (rOuter - 2.5),
      wy - Math.sin(ang) * (rOuter - 2.5),
      wx + Math.cos(ang) * (rOuter - 2.5),
      wy + Math.sin(ang) * (rOuter - 2.5),
      0x68656c,
    );
  }
  for (let py = wy - rOuter - 1; py <= wy + rOuter + 1; py += 1) {
    for (let px = wx - rOuter - 1; px <= wx + rOuter + 1; px += 1) {
      const d = Math.hypot(px - wx, py - wy);
      if (d >= rOuter - 1.5 && d <= rOuter + 0.6) {
        s.set(px, py, 0x16151a);
      } else if (d >= rOuter - 2.6 && d < rOuter - 1.5) {
        s.set(px, py, 0x8b888d);
      }
    }
  }
  s.ellipse(wx, wy, 2.3, 2.3, 0x999598);
  s.set(wx, wy, 0x3b383d);
}

/** 树冠有机像素叶簇 */
function drawLeafCluster(
  s: PixelSurface,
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
    [-0.55, 0.15, 0.45],
    [0.52, 0.12, 0.42],
    [-0.2, -0.35, 0.48],
    [0.24, -0.28, 0.46],
    [0.0, 0.18, 0.5],
    [-0.78, 0.25, 0.3],
    [0.75, 0.22, 0.28],
  ];
  for (const [ox, oy, sc] of puffs) {
    s.ellipse(cx + ox * rx, cy + oy * ry + 1.5, rx * sc, ry * sc, cDark);
  }
  for (const [ox, oy, sc] of puffs) {
    s.ellipse(cx + ox * rx, cy + oy * ry, rx * sc * 0.9, ry * sc * 0.85, cMid);
  }
  for (let i = 0; i < 6; i += 1) {
    const lx = cx + Math.sin(seed * 3.1 + i * 2.1) * rx * 0.72;
    const ly = cy - ry * 0.28 + Math.cos(seed + i * 1.7) * ry * 0.32;
    s.ellipse(lx, ly, 2.6, 1.8, cLit);
  }
}

/** 中国乡土圆锥草垛 */
function drawHaystack(s: PixelSurface, cx: number, baseY: number, w: number, h: number): void {
  s.ellipse(cx + 3, baseY + 1, w * 0.75, 3.2, 0x4d3a1f, 0, 0.72);
  s.rect(cx - 1, baseY - h - 4, 2, 5, 0x4a3524);
  s.poly(
    [
      [cx - w * 0.56, baseY],
      [cx + w * 0.56, baseY],
      [cx + w * 0.46, baseY - h * 0.58],
      [cx - w * 0.46, baseY - h * 0.58],
    ],
    0x8a6428,
  );
  s.poly(
    [
      [cx - w * 0.56, baseY],
      [cx + w * 0.08, baseY],
      [cx + w * 0.04, baseY - h * 0.58],
      [cx - w * 0.46, baseY - h * 0.58],
    ],
    0xb58638,
  );
  s.poly(
    [
      [cx, baseY - h - 1],
      [cx + w * 0.54, baseY - h * 0.52],
      [cx - w * 0.54, baseY - h * 0.52],
    ],
    0x9c722e,
  );
  s.poly(
    [
      [cx, baseY - h - 1],
      [cx + w * 0.08, baseY - h * 0.52],
      [cx - w * 0.54, baseY - h * 0.52],
    ],
    0xd4a24a,
  );
  s.line(cx, baseY - h - 1, cx - w * 0.54, baseY - h * 0.52, 0xf5ce78);
  for (let i = -3; i <= 3; i += 1) {
    const sx = cx + i * Math.round(w * 0.13);
    s.line(
      sx,
      baseY - h * 0.52,
      sx + (i < 0 ? -1 : 1),
      baseY - 1,
      i <= 0 ? 0xc79640 : 0x70501e,
    );
  }
}

/** 序幕一：墙根纸箱（老小区深秋傍晚 · 暖窗防盗网 + 空调外机狸花母猫 + 纸箱四小猫 + 老单车） */
function renderCatBox(s: PixelSurface, elapsedMs: number, memory: IntroMemoryMark): void {
  const breeze = Math.sin(elapsedMs / 820);

  /* 1. 深秋暮色天空 + 邻楼暖窗 + 老小区斑驳外墙 */
  for (let y = 0; y < 110; y += 2) {
    const t = y / 110;
    const sky =
      t < 0.55
        ? lerpRgb(0x272d44, 0x624c59, t / 0.55)
        : lerpRgb(0x624c59, 0xb07c60, (t - 0.55) / 0.45);
    s.rect(0, y, 40, 2, sky);
  }
  s.rect(0, 48, 34, 104, 0x1c1b27);
  s.rect(6, 58, 5, 4, 0xdead5e);
  s.rect(19, 70, 5, 4, 0xc98d4b);
  s.rect(9, 84, 5, 4, 0x292736);

  s.rect(36, 0, 284, 154, 0x3b3536);
  s.rect(36, 0, 2, 154, 0x574c4a);
  for (let band = 0; band < 8; band += 1) {
    s.rect(38, band * 16, 282, 7, band % 2 === 0 ? 0x40393a : 0x383233);
  }
  s.rect(36, 124, 284, 30, 0x2a272a);
  s.rect(36, 123, 284, 2, 0x4d4546);
  drawBrickCluster(s, 52, 40, 2, 3, 0x4c3c3a, 0x5f4c48, 0x292324);
  drawBrickCluster(s, 270, 102, 2, 2, 0x473837, 0x5a4745, 0x282223);

  s.rect(308, 0, 7, 154, 0x2d2b31);
  s.rect(309, 0, 2, 154, 0x47444c);
  for (const ry of [28, 86, 134]) s.rect(307, ry, 9, 2, 0x1e1c21);

  s.rect(50, 16, 22, 10, 0x302b2d);
  s.rect(52, 18, 18, 6, 0x4b4241);

  s.rect(0, 154, INTRO_WIDTH, 26, 0x2c292c);
  s.rect(0, 154, INTRO_WIDTH, 2, 0x453f40);
  for (let gx = 16; gx < INTRO_WIDTH; gx += 32) s.line(gx, 156, gx - 10, 179, 0x201d21);
  s.line(0, 168, INTRO_WIDTH, 168, 0x221f23);

  /* 2. 一楼暖灯防盗窗 + Bayer 柔暖外溢光晕 + 盆栽 */
  for (let py = 0; py <= 88; py += 1) {
    const ny = (py - 38) / 48;
    for (let px = 86; px <= 238; px += 1) {
      const nx = (px - 162) / 76;
      const d = Math.sqrt(nx * nx + ny * ny);
      if (d < 1.0) {
        const falloff = 1 - d;
        if (bayerThreshold(px, py) < falloff * 1.18) {
          s.blend(px, py, 0xe8a85c, 0.16 * Math.min(1, falloff * 1.5));
        }
      }
    }
  }
  s.rect(116, 8, 92, 56, 0x262123);
  s.rect(120, 12, 84, 48, 0xeab666);
  s.rect(120, 12, 84, 17, 0xf7d18b);
  s.rect(130, 22, 46, 25, 0xfde4ad);
  s.poly(
    [
      [182, 12],
      [204, 12],
      [204, 60],
      [188, 60],
    ],
    0xc98b4e,
  );
  s.line(190, 12, 194, 60, 0xb0733d);
  s.rect(160, 12, 4, 48, 0x3b2f2b);
  s.rect(120, 36, 84, 3, 0x3b2f2b);

  s.rect(113, 8, 98, 2, 0x232126);
  s.rect(113, 62, 98, 3, 0x232126);
  s.rect(113, 61, 98, 1, 0x615758);
  for (let bx = 115; bx <= 209; bx += 9) s.rect(bx, 10, 1, 52, 0x222026);
  s.rect(114, 24, 96, 1, 0x222026);
  s.rect(114, 48, 96, 1, 0x222026);
  s.poly(
    [
      [126, 53],
      [136, 53],
      [134, 61],
      [128, 61],
    ],
    0x8a4d3a,
  );
  drawGroundWeed(s, 131, 53, breeze * 0.3, 0.75);
  s.poly(
    [
      [190, 55],
      [198, 55],
      [197, 61],
      [191, 61],
    ],
    0x734b3c,
  );
  s.ellipse(194, 52, 4.5, 3.2, 0x45633c);

  /* 3. 暖窗斜光柔和洒向墙根纸箱 */
  s.applyDiagonalLightShaft({
    minY: 64,
    maxY: 166,
    topLeft: 114,
    topRight: 208,
    botLeft: 96,
    botRight: 266,
    intensity: 0.24,
    tint: 0xf7cf8a,
  });

  /* 4. 空调外机 + 精绘狸花母猫 */
  s.rect(236, 86, 3, 12, 0x2c2c34);
  s.rect(282, 86, 3, 12, 0x2c2c34);
  s.line(238, 96, 250, 86, 0x3b3b45);
  s.line(283, 96, 272, 86, 0x3b3b45);
  s.roundRect(230, 52, 62, 34, 2, 0x616066);
  s.roundRect(231, 53, 60, 32, 2, 0x7d7b80);
  s.rect(231, 53, 60, 3, 0x9c9899);
  s.rect(231, 83, 60, 2, 0x4a484e);
  s.ellipse(250, 70, 13, 12, 0x2b2c32);
  s.ellipse(250, 70, 10.5, 9.5, 0x1d1e24);
  for (let gy = 60; gy <= 80; gy += 3) s.line(240, gy, 260, gy, 0x3d3e45);
  for (let ly = 59; ly <= 78; ly += 3) s.rect(270, ly, 16, 1, 0x525157);
  s.taperedCurve(292, 74, 301, 75, 306, 62, 2.8, 2.4, 0x454348);

  s.ellipse(257, 54, 19, 2.2, 0x4a484e, 0, 0.72);
  drawMomTabby(s, 236, 31, elapsedMs, memory);

  /* 5. 老式墨绿旧自行车（透明辐条轮 + 车篮旧报） */
  const bikeDark = 0x1b2723;
  const bikeMid = 0x2d423b;
  s.ellipse(54, 162, 42, 4, 0x151317, 0, 0.78);
  drawWheel(s, 30, 146, 15);
  drawWheel(s, 84, 147, 15);
  s.taperedCurve(30, 146, 44, 132, 50, 116, 1.4, 1.4, bikeMid);
  s.taperedCurve(30, 146, 42, 146, 54, 146, 1.4, 1.4, bikeDark);
  s.taperedCurve(50, 116, 62, 116, 75, 116, 1.6, 1.6, bikeMid);
  s.taperedCurve(54, 146, 64, 132, 75, 116, 1.6, 1.6, bikeMid);
  s.taperedCurve(50, 116, 52, 131, 54, 146, 1.5, 1.5, bikeMid);
  s.taperedCurve(75, 106, 80, 126, 84, 147, 1.5, 1.4, bikeMid);
  s.rect(18, 126, 27, 2, 0x45444a);
  s.line(22, 128, 30, 146, 0x45444a);
  s.ellipse(48, 113, 6.8, 2.6, 0x54382c);
  s.taperedCurve(69, 104, 75, 102, 82, 105, 1.3, 1.3, 0x999596);
  s.poly(
    [
      [81, 102],
      [91, 100],
      [93, 116],
      [83, 117],
    ],
    0xd9d0be,
  );
  s.line(84, 105, 90, 104, 0x7d766b);
  s.line(84, 108, 90, 107, 0x7d766b);
  s.poly(
    [
      [89, 104],
      [97, 103],
      [96, 116],
      [89, 116],
    ],
    0xc7bea9,
  );
  s.poly(
    [
      [79, 110],
      [100, 110],
      [97, 125],
      [81, 125],
    ],
    0x2d2d33,
    0.72,
  );
  s.line(79, 110, 100, 110, 0x75747a);
  s.line(81, 125, 97, 125, 0x5c5b61);
  for (let bx = 83; bx <= 97; bx += 4) s.line(bx, 110, bx - 1, 125, 0x5c5b61);
  s.line(80, 117, 98, 117, 0x5c5b61);

  /* 6. 敞口纸箱 + 旧红毛衣内垫 + 四只高精逐像素小猫 */
  const boxL = 114;
  const boxR = 242;
  const boxTop = 123;
  const boxBot = 162;

  s.ellipse(178, 164, 72, 5.5, 0x141114, 0, 0.88);
  s.rect(boxL, boxTop - 4, boxR - boxL, 20, 0x453026);
  s.poly(
    [
      [boxL - 12, boxTop + 5],
      [boxL, boxTop - 2],
      [boxL + 2, boxTop + 14],
      [boxL - 10, boxTop + 18],
    ],
    0x7a5743,
  );
  s.poly(
    [
      [boxR, boxTop - 2],
      [boxR + 13, boxTop + 4],
      [boxR + 11, boxTop + 18],
      [boxR - 1, boxTop + 14],
    ],
    0x6b4b39,
  );

  s.ellipse(142, boxTop + 2, 22, 7.5, 0x8f332d);
  s.ellipse(178, boxTop + 3, 28, 8.5, 0xa83e36);
  s.ellipse(216, boxTop + 2, 22, 7.5, 0x8f332d);

  drawBlackKitten(s, 119, 105, elapsedMs);
  drawCalicoKitten(s, 147, 104, elapsedMs);
  drawOrangeKitten(s, 174, 104, elapsedMs);
  drawTabbyKitten(s, 207, 105, elapsedMs);

  // 纸箱前立面 + 耷拉盖板 + 搭出箱沿旧红毛衣角 + 手写纸条 + 前景搭沿小爪
  s.rect(boxL, boxTop, boxR - boxL, boxBot - boxTop, 0x825e46);
  s.rect(boxL, boxTop, boxR - boxL, 2, 0xa87e5e);
  s.rect(boxL, boxBot - 3, boxR - boxL, 3, 0x5c4030);
  for (let vx = boxL + 7; vx < boxR - 5; vx += 11) s.line(vx, boxTop + 3, vx, boxBot - 4, 0x75543e);

  s.poly(
    [
      [boxL + 4, boxTop + 2],
      [boxR - 6, boxTop + 2],
      [boxR - 10, boxTop + 20],
      [boxL + 8, boxTop + 20],
    ],
    0x5c3f2e,
    0.72,
  );
  s.poly(
    [
      [boxL + 2, boxTop + 1],
      [boxR - 4, boxTop + 1],
      [boxR - 8, boxTop + 18],
      [boxL + 6, boxTop + 18],
    ],
    0x966e52,
  );
  s.line(boxL + 6, boxTop + 18, boxR - 8, boxTop + 18, 0xb88c6c);

  s.poly(
    [
      [boxL + 1, boxTop - 1],
      [boxL + 21, boxTop],
      [boxL + 18, boxTop + 12],
      [boxL + 3, boxTop + 14],
    ],
    0x9c3731,
  );
  s.poly(
    [
      [boxL + 3, boxTop],
      [boxL + 19, boxTop + 1],
      [boxL + 16, boxTop + 10],
      [boxL + 5, boxTop + 11],
    ],
    0xb8463e,
  );
  for (let ky = boxTop + 2; ky < boxTop + 11; ky += 3) {
    s.line(boxL + 5, ky, boxL + 16, ky, 0x7d2925);
  }

  s.poly(
    [
      [196, 136],
      [224, 135],
      [226, 160],
      [194, 160],
    ],
    0xe3dac6,
  );
  s.poly(
    [
      [220, 135],
      [224, 135],
      [224, 140],
    ],
    0xc2b69f,
  );
  s.rect(205, 133, 8, 3, 0xc9b289);
  s.line(199, 142, 219, 141, 0x45413e);
  s.line(199, 146, 221, 146, 0x45413e);
  s.line(200, 150, 217, 150, 0x45413e);
  s.line(199, 154, 212, 154, 0x5c5650);

  drawBoxRimPaws(s, boxTop);

  /* 7. 猫粮碗与塑料瓶水碗 */
  s.ellipse(262, 162, 10, 3.5, 0x161418, 0, 0.7);
  s.poly(
    [
      [253, 155],
      [271, 155],
      [269, 162],
      [255, 162],
    ],
    0x7d8a8f,
  );
  s.ellipse(262, 155, 9, 2.8, 0xa8b5ba);
  s.ellipse(262, 154, 7.2, 2.4, 0x734a2d);
  for (const [kx, ky] of [
    [258, 153],
    [261, 152],
    [264, 153],
    [266, 154],
    [260, 154],
  ]) {
    s.set(kx, ky, 0x9c6841);
  }

  s.ellipse(285, 163, 9, 3.2, 0x161418, 0, 0.65);
  s.roundRect(277, 152, 16, 11, 3, 0x4b6a7d);
  s.rect(278, 156, 14, 6, 0x6d99b3);
  s.ellipse(285, 156, 6.8, 1.8, 0x9ac7e0);
  s.line(278, 152, 292, 152, 0xb8dce8);
  s.line(279, 153, 279, 161, 0x9ac7e0);

  /* 8. 飘落秋叶、地面金叶与微尘 */
  const leafCycle = (elapsedMs % 3200) / 3200;
  const leafX = 174 + Math.sin(leafCycle * Math.PI * 3) * 12 + leafCycle * 8;
  const leafY = 68 + leafCycle * 30;
  s.ellipse(leafX, leafY, 3.2, 1.8, 0xd98a38, leafCycle * 5);
  s.set(leafX - 1, leafY, 0xf2bf66);
  const l2 = ((elapsedMs + 1400) % 3800) / 3800;
  s.ellipse(98 + Math.sin(l2 * 8) * 10, 34 + l2 * 116, 2.6, 1.4, 0xc46d33, l2 * 6);

  for (const [fx, fy, fc] of [
    [104, 165, 0xc97b38],
    [142, 170, 0xd69642],
    [244, 168, 0xb55e31],
    [298, 164, 0xd69642],
    [272, 173, 0xc97b38],
  ]) {
    s.ellipse(fx, fy, 2.8, 1.2, fc, 0.2);
  }
  drawGroundWeed(s, 304, 156, breeze * 0.7, 0.9);
  drawGroundWeed(s, 102, 155, breeze * 0.5, 0.7);

  for (let m = 0; m < 8; m += 1) {
    const p = (elapsedMs / 3400 + m * 0.17) % 1;
    drawSparkleMote(
      s,
      128 + m * 15 + Math.sin(p * 6) * 4,
      70 + p * 34,
      Math.sin(p * Math.PI) * 0.55,
    );
  }

  s.rectAlpha(0, 0, INTRO_WIDTH, 3, 0x09080d, 0.5);
  s.rectAlpha(0, INTRO_HEIGHT - 3, INTRO_WIDTH, 3, 0x09080d, 0.55);
}

/** 序幕二：乡道黄昏（乡下水泥路 · 日落炊烟 + 金黄稻田草垛 + 老柿子树 + 三只成群乡下小狗） */
function renderRuralDogs(s: PixelSurface, elapsedMs: number, memory: IntroMemoryMark): void {
  const breeze = Math.sin(elapsedMs / 780);
  const horizonY = 84;

  /* 1. 晚霞夕阳天空 */
  for (let y = 0; y < horizonY; y += 2) {
    const t = y / horizonY;
    let col: number;
    if (t < 0.42) col = lerpRgb(0x363352, 0x8f505c, t / 0.42);
    else if (t < 0.76) col = lerpRgb(0x8f505c, 0xd97a4c, (t - 0.42) / 0.34);
    else col = lerpRgb(0xd97a4c, 0xf6c97a, (t - 0.76) / 0.24);
    s.rect(0, y, INTRO_WIDTH, 2, col);
  }

  const sunX = 156;
  const sunY = 76;
  s.ellipse(sunX, sunY, 46, 25, 0xf5be72, 0, 0.24);
  s.ellipse(sunX, sunY, 27, 16, 0xfad388, 0, 0.42);
  s.ellipse(sunX, sunY, 13, 12, 0xfce6a8);
  s.ellipse(sunX, sunY, 9, 8.5, 0xfff7dc);

  const cDrift = (elapsedMs / 480) % 42;
  for (const [bx, by, rw, rh] of [
    [96, 22, 34, 4.5],
    [228, 28, 42, 5.5],
    [148, 42, 28, 3.5],
  ]) {
    const cx = bx + cDrift * 0.3;
    s.ellipse(cx, by, rw, rh, 0x684357, 0, 0.62);
    s.ellipse(cx + 3, by + 2, rw * 0.88, rh * 0.52, 0xeb9863, 0, 0.8);
  }

  /* 2. 远山层峦 + 山坡白墙黛瓦农舍与袅袅炊烟 */
  for (let x = 0; x < INTRO_WIDTH; x += 2) {
    const h1 = Math.round(14 + Math.sin(x * 0.022) * 8 + Math.cos(x * 0.05) * 4);
    s.rect(x, horizonY - h1, 2, h1, 0x5c4654);
    const h2 = Math.round(8 + Math.cos(x * 0.03 + 1.3) * 5);
    s.rect(x, horizonY - h2, 2, h2, 0x453642);
  }

  s.rect(192, 66, 2, 18, 0x3b3036);
  s.ellipse(193, 64, 5, 7, 0x3b3536);
  for (const [hx, hy, hw, hh] of [
    [198, 70, 24, 13],
    [225, 73, 19, 10],
  ]) {
    s.rect(hx, hy, hw, hh, 0xbda794);
    s.rect(hx + hw - 4, hy, 4, hh, 0x998475);
    s.poly(
      [
        [hx - 4, hy + 1],
        [hx + hw / 2, hy - 6],
        [hx + hw + 4, hy + 1],
      ],
      0x38323e,
    );
    s.line(hx - 4, hy + 1, hx + hw / 2, hy - 6, 0x69595e);
    s.rect(hx + 4, hy + 4, 4, 4, 0xf5c46c);
    s.rect(hx + 12, hy + hh - 6, 4, 6, 0x4d3c36);
  }
  s.rect(195, 80, 52, 3, 0x7d6b5e);
  s.rect(215, 63, 3, 6, 0x544442);
  const smokeTick = elapsedMs / 280;
  for (let k = 0; k < 7; k += 1) {
    const prog = ((smokeTick + k * 2.1) % 14) / 14;
    const sx = 216 + prog * 18 + Math.sin(prog * 6 + k) * 2;
    const sy = 62 - prog * 28;
    s.ellipse(sx, sy, 2.2 + prog * 3.2, 1.5 + prog * 1.6, 0xebdace, 0, (1 - prog) * 0.44);
  }

  /* 3. 金黄成熟稻田 + 田埂 + 圆锥草垛 */
  for (let y = horizonY; y < INTRO_HEIGHT; y += 2) {
    const t = (y - horizonY) / (INTRO_HEIGHT - horizonY);
    s.rect(0, y, INTRO_WIDTH, 2, lerpRgb(0x8a6c34, 0xc2923c, t));
  }
  for (let row = 0; row < 15; row += 1) {
    const frac = (row + 0.5) / 15;
    const baseRy = Math.round(horizonY + 3 + Math.pow(frac, 1.25) * (INTRO_HEIGHT - horizonY - 6));
    const stepX = Math.max(5, Math.round(5 + frac * 7));
    const stalkH = Math.max(2, Math.round(2 + frac * 4.5));
    const wave = Math.sin(elapsedMs / 460 + row * 0.7) * (1.2 + frac * 1.8);
    for (let rx = (row * 7) % stepX; rx < INTRO_WIDTH; rx += stepX) {
      const h = (rx * 37 + row * 71) ^ (rx * 13);
      const sx = rx + ((Math.abs(h) % 5) - 2);
      const sy = baseRy + ((Math.abs(h >> 3) % 3) - 1);
      const tone =
        Math.abs(h) % 3 === 0 ? 0xe5b755 : Math.abs(h) % 3 === 1 ? 0xa3782f : 0x7a5c28;
      s.line(sx, sy, sx + Math.round(wave), sy - stalkH, tone);
      if (frac > 0.35 && Math.abs(h >> 2) % 2 === 0) {
        s.set(sx + Math.round(wave) + 1, sy - stalkH, 0xf2ca6e);
      }
    }
  }
  s.taperedCurve(0, 118, 68, 109, 134, 100, 1.4, 0.8, 0x564c2e);
  s.taperedCurve(188, 100, 254, 110, 320, 122, 0.8, 1.6, 0x564c2e);
  drawHaystack(s, 262, 108, 20, 18);
  drawHaystack(s, 296, 120, 28, 25);

  /* 4. 透视乡下水泥路 + 伸缩缝与裂纹 */
  s.poly(
    [
      [154, horizonY],
      [182, horizonY],
      [302, INTRO_HEIGHT],
      [10, INTRO_HEIGHT],
    ],
    0x544d33,
  );
  s.poly(
    [
      [158, horizonY],
      [178, horizonY],
      [286, INTRO_HEIGHT],
      [24, INTRO_HEIGHT],
    ],
    0x917f74,
  );
  s.poly(
    [
      [163, horizonY],
      [173, horizonY],
      [234, INTRO_HEIGHT],
      [82, INTRO_HEIGHT],
    ],
    0xab9585,
    0.52,
  );

  for (const frac of [0.08, 0.19, 0.34, 0.54, 0.78]) {
    const y = Math.round(horizonY + (INTRO_HEIGHT - horizonY) * frac);
    const leftX = Math.round(158 + (24 - 158) * frac);
    const rightX = Math.round(178 + (286 - 178) * frac);
    s.line(leftX, y, rightX, y, 0x594d48);
    s.line(leftX + 1, y + 1, rightX - 1, y + 1, 0xab988b);
  }
  s.line(118, 126, 134, 131, 0x594d48);
  s.line(134, 131, 142, 128, 0x594d48);
  s.line(214, 158, 230, 165, 0x594d48);
  s.line(222, 162, 218, 170, 0x594d48);

  drawGroundWeed(s, 62, 150, breeze * 0.7, 0.9);
  drawGroundWeed(s, 266, 150, breeze * 0.8, 1.0);
  drawGroundWeed(s, 288, 168, breeze * 0.9, 1.15);

  /* 5. 右侧透视电线杆与下垂电线 */
  const poles = [
    { x: 252, bot: 138, top: 24, w: 4, arm: 18 },
    { x: 218, bot: 112, top: 42, w: 3, arm: 13 },
    { x: 196, bot: 98, top: 56, w: 2, arm: 9 },
    { x: 182, bot: 90, top: 66, w: 1, arm: 6 },
  ];
  for (let i = 0; i + 1 < poles.length; i += 1) {
    const p1 = poles[i];
    const p2 = poles[i + 1];
    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.top + p2.top) / 2 + 5;
    s.taperedCurve(
      p1.x - p1.arm * 0.45,
      p1.top + 4,
      midX - 4,
      midY + 4,
      p2.x - p2.arm * 0.45,
      p2.top + 3,
      0.6,
      0.5,
      0x2c2633,
    );
    s.taperedCurve(
      p1.x + p1.arm * 0.45,
      p1.top + 4,
      midX + 4,
      midY + 4,
      p2.x + p2.arm * 0.45,
      p2.top + 3,
      0.6,
      0.5,
      0x2c2633,
    );
  }
  s.taperedCurve(252 - 8, 28, 290, 20, 320, 12, 0.7, 0.6, 0x2c2633);
  s.taperedCurve(252 + 8, 28, 290, 24, 320, 18, 0.7, 0.6, 0x2c2633);
  for (const p of poles) {
    s.rect(p.x - Math.floor(p.w / 2), p.top, p.w, p.bot - p.top, 0x3b343d);
    s.line(p.x - Math.floor(p.w / 2), p.top, p.x - Math.floor(p.w / 2), p.bot, 0x735d5c);
    s.rect(p.x - Math.floor(p.arm / 2), p.top + 4, p.arm, 2, 0x3b343d);
  }

  /* 6. 三只手工逐像素乡下小狗 + 夕阳拉长斜影 */
  const d1x = 80;
  const d1y = 140;
  s.poly(
    [
      [d1x + 2, d1y + 19],
      [d1x + 48, d1y + 20],
      [d1x + 34, d1y + 29],
      [d1x - 16, d1y + 27],
    ],
    0x5c4a49,
    0.74,
  );
  drawBigYellowDog(s, d1x, d1y, elapsedMs);

  const d2x = 158;
  const d2y = 114;
  s.poly(
    [
      [d2x + 3, d2y + 33],
      [d2x + 31, d2y + 33],
      [d2x + 44, d2y + 41],
      [d2x + 14, d2y + 41],
    ],
    0x5c4a49,
    0.7,
  );
  drawBlackTanDog(s, d2x, d2y, elapsedMs, memory);

  const d3x = 212 + Math.round(Math.sin(elapsedMs / 750) * 3);
  const d3y = 128;
  const hopAir = Math.sin(((elapsedMs % 680) / 680) * Math.PI);
  s.ellipse(d3x + 16, d3y + 27, 15 - hopAir * 4, 3.5, 0x5c4a49, 0, 0.72 - hopAir * 0.25);
  drawMottledPuppy(s, d3x, d3y, elapsedMs);

  // 高清白蝴蝶
  const bfT = elapsedMs / 420;
  const bfx = d3x + 32 + Math.sin(bfT * 1.4) * 5;
  const bfy = d3y - 12 - Math.round(hopAir * 4) + Math.cos(bfT * 2.2) * 3.5;
  const wingOpen = Math.floor(elapsedMs / 95) % 2 === 0;
  s.set(bfx, bfy, 0x3b2f2c);
  if (wingOpen) {
    s.ellipse(bfx - 3, bfy - 1.5, 2.8, 2.0, 0xfffdf5, -0.4);
    s.ellipse(bfx + 3, bfy - 1.5, 2.8, 2.0, 0xfffdf5, 0.4);
    s.ellipse(bfx - 2, bfy + 1, 1.8, 1.3, 0xe8dfd0, 0.3);
    s.ellipse(bfx + 2, bfy + 1, 1.8, 1.3, 0xe8dfd0, -0.3);
  } else {
    s.ellipse(bfx - 1, bfy - 2.5, 1.6, 2.8, 0xfffdf5);
    s.ellipse(bfx + 1, bfy - 2.5, 1.6, 2.8, 0xe8dfd0);
  }

  /* 7. 左前景：有机叶簇老柿子树 + 13 颗夕阳橘红柿子 */
  const barkDark = 0x261a1c;
  const barkMid = 0x3b2829;
  const barkRim = 0x7a4d40;
  s.poly(
    [
      [0, 174],
      [24, 174],
      [28, 72],
      [12, 46],
      [0, 46],
    ],
    barkDark,
  );
  s.poly(
    [
      [16, 174],
      [24, 174],
      [28, 72],
      [20, 72],
    ],
    barkMid,
  );
  s.line(24, 174, 28, 72, barkRim);
  s.taperedCurve(18, 76, 48, 56, 86, 44, 5.5, 1.6, barkDark);
  s.taperedCurve(18, 75, 48, 55, 86, 43, 3.0, 1.0, barkMid);
  s.taperedCurve(12, 50, 44, 30, 96, 18, 5.0, 1.4, barkDark);
  s.taperedCurve(40, 34, 62, 34, 78, 28, 2.4, 1.0, barkDark);
  s.taperedCurve(36, 62, 54, 64, 68, 58, 2.2, 1.0, barkDark);

  for (const [fx, fy, rx, ry, seed] of [
    [22, 24, 18, 10, 1],
    [48, 18, 20, 10, 2],
    [76, 15, 17, 9, 3],
    [54, 46, 18, 9, 4],
    [82, 41, 14, 8, 5],
    [34, 58, 13, 8, 6],
  ]) {
    drawLeafCluster(s, fx + breeze * 0.7, fy, rx, ry, 0x362222, 0x523229, 0x804c34, seed);
  }
  for (const [px, py] of [
    [14, 36],
    [30, 24],
    [40, 38],
    [52, 26],
    [64, 32],
    [76, 22],
    [88, 20],
    [44, 54],
    [58, 50],
    [68, 58],
    [82, 46],
    [28, 64],
    [94, 38],
  ]) {
    const sx = px + breeze * 0.7;
    s.ellipse(sx, py, 3.8, 3.3, 0xb8411f);
    s.ellipse(sx + 0.5, py - 0.5, 3.0, 2.6, 0xeb6726);
    s.set(sx + 1.5, py - 1.5, 0xfdd582);
    s.rect(sx - 1, py - 4, 3, 1, 0x344a2a);
  }

  for (let m = 0; m < 12; m += 1) {
    const p = (elapsedMs / 3600 + m * 0.16) % 1;
    const mx = Math.round(90 + ((m * 29 + elapsedMs * 0.012) % 190));
    const my = Math.round(90 + Math.sin(p * 6 + m) * 24);
    drawSparkleMote(s, mx, my, Math.sin(p * Math.PI) * 0.55);
  }

  s.rectAlpha(0, 0, INTRO_WIDTH, 3, 0x09080d, 0.45);
  s.rectAlpha(0, INTRO_HEIGHT - 3, INTRO_WIDTH, 3, 0x09080d, 0.55);
}

/** 严格对齐 320×180 像素网格的矩形绘制助手 */
function pxRect(
  ctx: CanvasRenderingContext2D,
  scale: number,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  alpha = 1,
): void {
  if (alpha <= 0) return;
  const prevAlpha = ctx.globalAlpha;
  if (alpha < 1) ctx.globalAlpha = prevAlpha * alpha;
  ctx.fillStyle = fill;
  ctx.fillRect(Math.round(x) * scale, Math.round(y) * scale, Math.round(w) * scale, Math.round(h) * scale);
  if (alpha < 1) ctx.globalAlpha = prevAlpha;
}

/** 像素闪耀光尘粒子（1~3px 十字微光） */
function drawLayeredMote(
  ctx: CanvasRenderingContext2D,
  scale: number,
  x: number,
  y: number,
  alpha: number,
  coreColor = '#fff2cc',
  haloColor = '#f5c77a',
): void {
  if (alpha <= 0.04) return;
  const rx = Math.round(x);
  const ry = Math.round(y);
  pxRect(ctx, scale, rx, ry, 1, 1, coreColor, Math.min(1, alpha));
  if (alpha > 0.28) {
    const halo = alpha * 0.42;
    pxRect(ctx, scale, rx - 1, ry, 1, 1, haloColor, halo);
    pxRect(ctx, scale, rx + 1, ry, 1, 1, haloColor, halo);
    pxRect(ctx, scale, rx, ry - 1, 1, 1, haloColor, halo);
    pxRect(ctx, scale, rx, ry + 1, 1, 1, haloColor, halo);
  }
}

/** 序幕一（精绘像素分层版）：墙根纸箱 + 空调外机狸花母猫 + 四只探头小猫 + 暖窗光尘与秋叶 */
function renderCatBoxLayered(
  ctx: CanvasRenderingContext2D,
  scale: number,
  assets: LoadedIntroCatBoxAssets,
  elapsedMs: number,
  memory: IntroMemoryMark,
): void {
  // 1. 高精像素底图
  ctx.drawImage(assets.bg, 0, 0, INTRO_WIDTH * scale, INTRO_HEIGHT * scale);

  // 2. 暖窗玻璃轻柔呼吸微光
  const windowPulse = 0.03 + 0.035 * (0.5 + 0.5 * Math.sin(elapsedMs / 920));
  pxRect(ctx, scale, 120, 34, 68, 56, '#ffd88a', windowPulse);

  // 3. 空调外机顶部接触影 + 精绘狸花母猫（落爪贴合呼吸 + 眨眼 + 档案记忆印记）
  const mx = 238;
  const my = 3;
  const momBreath = Math.sin(elapsedMs / 680) > 0.45 ? -1 : 0;
  pxRect(ctx, scale, 241, 32, 38, 2, '#18141c', 0.42);
  // 底部四爪固定贴合空调外机，上半身随呼吸轻柔起伏 1px
  ctx.drawImage(
    assets.momTabby,
    0,
    23,
    46,
    7,
    mx * scale,
    (my + 23) * scale,
    46 * scale,
    7 * scale,
  );
  ctx.drawImage(
    assets.momTabby,
    0,
    0,
    46,
    25,
    mx * scale,
    (my + momBreath) * scale,
    46 * scale,
    25 * scale,
  );

  // 母猫自然眨眼
  if (elapsedMs % 2700 > 2480) {
    pxRect(ctx, scale, mx + 5, my + momBreath + 12, 2, 1, '#5c5042');
    pxRect(ctx, scale, mx + 9, my + momBreath + 12, 2, 1, '#5c5042');
  }

  // 档案记忆印记：绝育剪耳 / 新红项圈与铃铛 / 褪色旧项圈
  if (memory.hasEarNotch) {
    pxRect(ctx, scale, mx + 2, my + momBreath + 2, 2, 2, '#594d46');
  }
  if (memory.hasNewCollar) {
    pxRect(ctx, scale, mx + 6, my + momBreath + 19, 10, 2, '#c9382e');
    pxRect(ctx, scale, mx + 7, my + momBreath + 19, 6, 1, '#eb5c4d');
    pxRect(ctx, scale, mx + 9, my + momBreath + 21, 2, 2, '#f2cb57');
  } else if (memory.hasFadedCollar) {
    pxRect(ctx, scale, mx + 6, my + momBreath + 19, 10, 2, '#8f5b52');
    pxRect(ctx, scale, mx + 10, my + momBreath + 20, 2, 1, '#66403a');
  }

  // 4. 纸箱四只探头小猫（沿箱口 y=145 裁剪，探头起伏与错峰眨眼）
  const kittenSpecs: ReadonlyArray<{
    x: number;
    baseY: number;
    phase: number;
    blinkMod: number;
    blinkStart: number;
    lidColor: string;
    eyes: ReadonlyArray<readonly [number, number, number, number]>;
  }> = [
    {
      x: 149,
      baseY: 123,
      phase: 0.0,
      blinkMod: 2400,
      blinkStart: 2210,
      lidColor: '#282a38',
      eyes: [
        [6, 12, 2, 1],
        [13, 12, 2, 1],
      ],
    },
    {
      x: 164,
      baseY: 124,
      phase: 1.7,
      blinkMod: 2950,
      blinkStart: 2740,
      lidColor: '#c99870',
      eyes: [
        [6, 15, 2, 1],
        [13, 15, 2, 1],
      ],
    },
    {
      x: 179,
      baseY: 123,
      phase: 3.1,
      blinkMod: 2150,
      blinkStart: 1960,
      lidColor: '#d47f3d',
      eyes: [
        [6, 12, 3, 2],
        [13, 12, 3, 2],
      ],
    },
    {
      x: 194,
      baseY: 124,
      phase: 4.6,
      blinkMod: 2600,
      blinkStart: 2390,
      lidColor: '#9c927f',
      eyes: [
        [7, 11, 2, 2],
        [13, 11, 2, 2],
      ],
    },
  ];

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, INTRO_WIDTH * scale, 145 * scale);
  ctx.clip();
  for (let i = 0; i < kittenSpecs.length; i += 1) {
    const spec = kittenSpecs[i];
    const img = assets.kittens[i];
    const bob = Math.round(Math.sin(elapsedMs / 560 + spec.phase) * 1.25);
    const ky = spec.baseY + bob;
    ctx.drawImage(img, spec.x * scale, ky * scale, 22 * scale, 22 * scale);

    if (elapsedMs % spec.blinkMod > spec.blinkStart) {
      for (const [ex, ey, ew, eh] of spec.eyes) {
        pxRect(ctx, scale, spec.x + ex, ky + ey, ew, eh, spec.lidColor);
        pxRect(ctx, scale, spec.x + ex, ky + ey + eh - 1, ew, 1, '#201b24');
      }
    }
  }
  ctx.restore();

  // 5. 飘落秋叶（2 片错峰翻卷）
  const leaf1 = (elapsedMs % 3200) / 3200;
  const l1x = 176 + Math.sin(leaf1 * Math.PI * 3) * 12 + leaf1 * 10;
  const l1y = 64 + leaf1 * 56;
  const l1Flip = Math.floor(elapsedMs / 240) % 2 === 0;
  pxRect(ctx, scale, l1x, l1y, l1Flip ? 4 : 3, 2, '#d98a38');
  pxRect(ctx, scale, l1x + 1, l1y, 2, 1, '#f5c76e');

  const leaf2 = ((elapsedMs + 1450) % 3800) / 3800;
  const l2x = 96 + Math.sin(leaf2 * 7.5) * 11;
  const l2y = 30 + leaf2 * 122;
  pxRect(ctx, scale, l2x, l2y, 3, 2, '#c46d33');
  pxRect(ctx, scale, l2x, l2y, 1, 1, '#e89c4d');

  // 6. 暖窗斜光里的悬浮微尘
  for (let m = 0; m < 8; m += 1) {
    const p = (elapsedMs / 3400 + m * 0.17) % 1;
    const dustX = 128 + m * 13 + Math.sin(p * 6 + m) * 4;
    const dustY = 66 + p * 54;
    drawLayeredMote(ctx, scale, dustX, dustY, Math.sin(p * Math.PI) * 0.62);
  }

  // 7. 电影上下黑边压暗条
  pxRect(ctx, scale, 0, 0, INTRO_WIDTH, 3, '#09080d', 0.5);
  pxRect(ctx, scale, 0, INTRO_HEIGHT - 3, INTRO_WIDTH, 3, '#09080d', 0.55);
}

/** 序幕二（精绘像素分层版）：乡道黄昏 + 袅袅炊烟 + 三只小狗 + 扑翼白蝴蝶 + 晚霞光尘 */
function renderRuralDogsLayered(
  ctx: CanvasRenderingContext2D,
  scale: number,
  assets: LoadedIntroRuralDogsAssets,
  elapsedMs: number,
  memory: IntroMemoryMark,
): void {
  // 1. 高精像素底图
  ctx.drawImage(assets.bg, 0, 0, INTRO_WIDTH * scale, INTRO_HEIGHT * scale);

  // 2. 高空缓行晚霞薄云带
  const cloudShift = (elapsedMs / 520) % 28;
  pxRect(ctx, scale, 108 + cloudShift * 0.45, 24, 24, 2, '#f2aa72', 0.22);
  pxRect(ctx, scale, 212 + cloudShift * 0.35, 32, 30, 2, '#f7bc7e', 0.2);

  // 3. 农舍屋脊袅袅炊烟（自右后农舍屋顶向右上缓缓散开）
  const smokeTick = elapsedMs / 300;
  for (let k = 0; k < 7; k += 1) {
    const prog = ((smokeTick + k * 2.0) % 14) / 14;
    const sx = 280 + prog * 17 + Math.sin(prog * 6 + k) * 2;
    const sy = 77 - prog * 28;
    const sw = Math.max(2, Math.round(2.5 + prog * 4.5));
    const sh = Math.max(2, Math.round(2 + prog * 2.5));
    pxRect(ctx, scale, sx, sy, sw, sh, '#f2e4d8', (1 - prog) * 0.42);
  }

  // 4. 三只乡下小狗 + 夕阳暖紫斜影 + 独立微动画
  // 4a. 大黄狗（左侧伏地打盹 · 慢呼吸 + 慵懒闭眼）
  const d1x = 76;
  const d1y = 134;
  const d1Breath = Math.sin(elapsedMs / 820) > 0.35 ? -1 : 0;
  pxRect(ctx, scale, d1x - 4, d1y + 31, 56, 4, '#4e3b42', 0.46);
  pxRect(ctx, scale, d1x + 2, d1y + 30, 48, 3, '#3b2c33', 0.36);
  ctx.drawImage(
    assets.yellowDog,
    0,
    25,
    52,
    9,
    d1x * scale,
    (d1y + 25) * scale,
    52 * scale,
    9 * scale,
  );
  ctx.drawImage(
    assets.yellowDog,
    0,
    0,
    52,
    26,
    d1x * scale,
    (d1y + d1Breath) * scale,
    52 * scale,
    26 * scale,
  );
  if (elapsedMs % 3100 > 2400) {
    pxRect(ctx, scale, d1x + 39, d1y + d1Breath + 11, 2, 1, '#e3ba76');
    pxRect(ctx, scale, d1x + 39, d1y + d1Breath + 12, 2, 1, '#5e4228');
  }

  // 4b. 四眼黑黄土狗（路中端坐远眺 · 呼吸 + 眨眼 + 档案项圈印记）
  const d2x = 148;
  const d2y = 115;
  const d2Breath = Math.sin(elapsedMs / 640 + 1.2) > 0.45 ? -1 : 0;
  pxRect(ctx, scale, d2x + 1, d2y + 39, 34, 4, '#4e3b42', 0.46);
  pxRect(ctx, scale, d2x + 5, d2y + 38, 25, 3, '#3b2c33', 0.34);
  ctx.drawImage(
    assets.blackTanDog,
    0,
    33,
    34,
    9,
    d2x * scale,
    (d2y + 33) * scale,
    34 * scale,
    9 * scale,
  );
  ctx.drawImage(
    assets.blackTanDog,
    0,
    0,
    34,
    34,
    d2x * scale,
    (d2y + d2Breath) * scale,
    34 * scale,
    34 * scale,
  );
  if (elapsedMs % 2500 > 2320) {
    pxRect(ctx, scale, d2x + 5, d2y + d2Breath + 9, 2, 1, '#2b2e38');
    pxRect(ctx, scale, d2x + 10, d2y + d2Breath + 9, 2, 1, '#2b2e38');
  }
  if (memory.hasNewCollar) {
    pxRect(ctx, scale, d2x + 5, d2y + d2Breath + 17, 11, 2, '#c9382e');
    pxRect(ctx, scale, d2x + 6, d2y + d2Breath + 17, 7, 1, '#eb5c4d');
    pxRect(ctx, scale, d2x + 8, d2y + d2Breath + 19, 2, 2, '#f2cb57');
  } else if (memory.hasFadedCollar) {
    pxRect(ctx, scale, d2x + 5, d2y + d2Breath + 17, 11, 2, '#8f5b52');
    pxRect(ctx, scale, d2x + 9, d2y + d2Breath + 18, 2, 1, '#66403a');
  }

  // 4c. 扑蝶花斑小狗（左右轻移 + 跳跃抛物线 + 随高度缩放的地面影）
  const d3x = 198 + Math.round(Math.sin(elapsedMs / 750) * 3);
  const hopAir = Math.sin(((elapsedMs % 680) / 680) * Math.PI);
  const hopY = Math.round(hopAir * 5);
  const d3y = 126 - hopY;
  const shadowW = Math.round(24 - hopAir * 7);
  const shadowX = d3x + 16 - Math.floor(shadowW / 2);
  pxRect(ctx, scale, shadowX, 158, shadowW, 3, '#4e3b42', 0.48 - hopAir * 0.2);
  ctx.drawImage(assets.mottledPup, d3x * scale, d3y * scale, 34 * scale, 34 * scale);

  // 5. 扑翼白蝴蝶
  const bfT = elapsedMs / 420;
  const bfx = Math.round(d3x + 33 + Math.sin(bfT * 1.4) * 5);
  const bfy = Math.round(118 - Math.round(hopAir * 3) + Math.cos(bfT * 2.2) * 3.5);
  const wingOpen = Math.floor(elapsedMs / 95) % 2 === 0;
  pxRect(ctx, scale, bfx, bfy, 1, 2, '#3b2f2c');
  if (wingOpen) {
    pxRect(ctx, scale, bfx - 3, bfy - 2, 3, 2, '#fffdf5');
    pxRect(ctx, scale, bfx + 1, bfy - 2, 3, 2, '#fffdf5');
    pxRect(ctx, scale, bfx - 2, bfy, 2, 2, '#e8dfd0');
    pxRect(ctx, scale, bfx + 1, bfy, 2, 2, '#e8dfd0');
  } else {
    pxRect(ctx, scale, bfx - 1, bfy - 3, 1, 3, '#fffdf5');
    pxRect(ctx, scale, bfx + 1, bfy - 3, 1, 3, '#e8dfd0');
  }

  // 6. 稻田与路面的夕阳微尘光点
  for (let m = 0; m < 10; m += 1) {
    const p = (elapsedMs / 3600 + m * 0.16) % 1;
    const mx = 88 + ((m * 29 + elapsedMs * 0.012) % 192);
    const my = 92 + Math.sin(p * 6 + m) * 24;
    drawLayeredMote(ctx, scale, mx, my, Math.sin(p * Math.PI) * 0.56);
  }

  // 7. 电影上下黑边压暗条
  pxRect(ctx, scale, 0, 0, INTRO_WIDTH, 3, '#09080d', 0.45);
  pxRect(ctx, scale, 0, INTRO_HEIGHT - 3, INTRO_WIDTH, 3, '#09080d', 0.55);
}

export function drawIntroFrame(
  ctx: CanvasRenderingContext2D,
  config: IntroConfig,
  elapsedMs: number,
): void {
  const clamped = Math.max(0, Math.min(INTRO_DURATION_MS, elapsedMs));
  const scale = Math.max(1, Math.round(ctx.canvas.width / INTRO_WIDTH));
  const memory: IntroMemoryMark = {
    hasNewCollar: config.hasNewCollar,
    hasFadedCollar: config.hasFadedCollar,
    hasEarNotch: config.hasEarNotch,
  };

  // 优先使用已解码的高精真像素分层素材（保留全部动态与记忆印记）；未就绪或无 Image 环境时自动回退程序化绘制
  if (typeof ctx.drawImage === 'function') {
    if (config.variant === 'cat-box') {
      const assets = getLoadedIntroCatBoxAssets();
      if (assets) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        renderCatBoxLayered(ctx, scale, assets, clamped, memory);
        if (clamped < 360) {
          const darkness = 1 - clamped / 360;
          pxRect(ctx, scale, 0, 0, INTRO_WIDTH, INTRO_HEIGHT, '#0b0a0d', darkness * 0.85);
        }
        ctx.restore();
        return;
      }
    } else {
      const assets = getLoadedIntroRuralDogsAssets();
      if (assets) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        renderRuralDogsLayered(ctx, scale, assets, clamped, memory);
        if (clamped < 360) {
          const darkness = 1 - clamped / 360;
          pxRect(ctx, scale, 0, 0, INTRO_WIDTH, INTRO_HEIGHT, '#0b0a0d', darkness * 0.85);
        }
        ctx.restore();
        return;
      }
    }
  }

  const surface = new PixelSurface(
    INTRO_WIDTH,
    INTRO_HEIGHT,
    config.variant === 'cat-box' ? 0x201d28 : 0x3b354d,
  );

  if (config.variant === 'cat-box') {
    renderCatBox(surface, clamped, memory);
  } else {
    renderRuralDogs(surface, clamped, memory);
  }

  // 电影渐入暗场过渡（0~360ms 温柔亮起）
  if (clamped < 360) {
    const darkness = 1 - clamped / 360;
    surface.rectAlpha(0, 0, INTRO_WIDTH, INTRO_HEIGHT, 0x0b0a0d, darkness * 0.85);
  }

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  surface.flush(ctx, scale);
  ctx.restore();
}
