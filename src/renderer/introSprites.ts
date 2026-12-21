/**
 * Handcrafted pixel-art animal sprites for the two 100% original opening intro scenes:
 *   1) 「序幕 · 墙根纸箱」: 狸花母猫 (AC unit) + 小黑猫 / 三花小猫 / 小橘猫 / 小狸花 + 前景搭沿猫爪
 *   2) 「序幕 · 乡道黄昏」: 大黄 (趴路打盹) + 四眼铁包金 (摇尾吐舌) + 串串小狗 (起跳/腾空追蝶)
 *
 * Supports subtle archive memory easter eggs (warm collar or TNR ear-notch from past lives).
 */

import { drawPixelSprite, type PixelSurface } from './introSurface';

export interface IntroMemoryMark {
  hasNewCollar: boolean;
  hasFadedCollar: boolean;
  hasEarNotch: boolean;
}

/* ========================================================================== */
/* SCENE 1: FIVE HANDCRAFTED CATS                                             */
/* ========================================================================== */

const MOM_TABBY_PAL: Record<string, number> = {
  h: 0xc9b493,
  l: 0xa69176,
  m: 0x7d6b58,
  d: 0x594a3d,
  s: 0x2c2422,
  w: 0xe6dac4,
  c: 0xc4b59d,
  p: 0xd48e88,
  e: 0x9ed968,
  g: 0x629642,
  k: 0x1a1617,
  x: 0xfff8e8,
};

const MOM_TABBY_OPEN = [
  '.......h..............h.....................',
  '......hlh............hlh....................',
  '.....hlphh..........hlphh...................',
  '.....hlpms..hhhhhh..hspmh...................',
  '....hlmmshhhlmlmlmhhhsmml...................',
  '....hllmsllmmsslmsmmlllmll..................',
  '....llmmllllmmlllmllmmllmmll................',
  '...hllmmlllmmllllmmllmmllmmll...............',
  '...hllmmkexgmmllmmllsmmllmmllh..............',
  '...llmmkegemmmmmlllsmmmllmmllhh.............',
  '..hllmmwkkmwmmllmmssmmllllmmlllhh...........',
  '..hllmpwwwwmmlmmmsmmmllllmmllllmllh.........',
  '...lllwwwwwmmmmmssmmlllssmmlllsmmllh........',
  '....ccwwwwwmdmmmssmmmllsmmmlllsmmmllh.......',
  '.....ccwwwddmmmmssmmlllssmmllssmmmlllh......',
  '......ddddmmmmmmssmmlllsmmmllsmmmmmlld......',
  '.......ddmmmmmmmsmmmlllssmmllssmmmmmlld.....',
  '......ddmmmmmmmmssmmlllsmmmllsmmmmmmmld.....',
  '.....ddmmmmmmmmmssmmlllssmmllssmmmmmmld.....',
  '....ddmmmmmddddmmmmllllsmmmlssmmmmmmmdld....',
  '...dwwwmmddddmmmmmmllldsmmmddsmmmmmmddld....',
  '..dwwwwcdddwwwwmmddlllddmmdddsmmmmmdddsd....',
  '..cwwwwccdcwwwwcddddddddddddddddddddsssd....',
  '..ccwwccccccwwwccccccccddddddddddddssss.....',
];

const MOM_TABBY_BLINK = [
  '.......h..............h.....................',
  '......hlh............hlh....................',
  '.....hlphh..........hlphh...................',
  '.....hlpms..hhhhhh..hspmh...................',
  '....hlmmshhhlmlmlmhhhsmml...................',
  '....hllmsllmmsslmsmmlllmll..................',
  '....llmmllllmmlllmllmmllmmll................',
  '...hllmmlllmmllllmmllmmllmmll...............',
  '...hllmmlllmmmllmmllsmmllmmllh..............',
  '...llmmkkkkmmmmlllsmmmllmmllhh..............',
  '..hllmmwwwwmmllmmssmmllllmmlllhh............',
  '..hllmpwwwwmmlmmmsmmmllllmmllllmllh.........',
  '...lllwwwwwmmmmmssmmlllssmmlllsmmllh........',
  '....ccwwwwwmdmmmssmmmllsmmmlllsmmmllh.......',
  '.....ccwwwddmmmmssmmlllssmmllssmmmlllh......',
  '......ddddmmmmmmssmmlllsmmmllsmmmmmlld......',
  '.......ddmmmmmmmsmmmlllssmmllssmmmmmlld.....',
  '......ddmmmmmmmmssmmlllsmmmllsmmmmmmmld.....',
  '.....ddmmmmmmmmmssmmlllssmmllssmmmmmmld.....',
  '....ddmmmmmddddmmmmllllsmmmlssmmmmmmmdld....',
  '...dwwwmmddddmmmmmmllldsmmmddsmmmmmmddld....',
  '..dwwwwcdddwwwwmmddlllddmmdddsmmmmmdddsd....',
  '..cwwwwccdcwwwwcddddddddddddddddddddsssd....',
  '..ccwwccccccwwwccccccccddddddddddddssss.....',
];

export function drawMomTabby(
  surface: PixelSurface,
  x: number,
  y: number,
  elapsedMs: number,
  memory?: IntroMemoryMark,
): void {
  const blink = elapsedMs % 3800 > 3560;
  const bob = Math.round(Math.sin(elapsedMs / 950) * 0.55);
  const sway = Math.sin(elapsedMs / 620) * 5.2;
  const tailBaseX = x + 39;
  const tailBaseY = y + 18;
  for (let i = 0; i <= 26; i += 1) {
    const t = i / 26;
    const tx = tailBaseX + Math.sin(t * Math.PI * 0.85) * 3 + sway * t * t;
    const ty = tailBaseY + i;
    const r = 2.6 - t * 0.65;
    const isRing = i % 6 === 2 || i % 6 === 3 || i >= 24;
    const isLit = !isRing && i % 6 === 0;
    surface.ellipse(tx, ty, r + 0.6, r + 0.4, 0x26201f);
    surface.ellipse(
      tx - 0.3,
      ty,
      r - 0.1,
      r - 0.2,
      isRing ? 0x332926 : isLit ? 0xa38e73 : 0x7a6855,
    );
  }

  drawPixelSprite(surface, x, y + bob, blink ? MOM_TABBY_BLINK : MOM_TABBY_OPEN, MOM_TABBY_PAL, {
    selout: {
      topLit: 0x6e5c4e,
      sideMid: 0x3d332f,
      botDark: 0x1e191a,
      lightDir: 'top-left',
    },
  });

  // 往生记忆彩蛋：若曾有被收养/弃养/绝育的猫咪档案，为母猫颈侧添一抹细小项圈或剪耳印记
  if (memory?.hasNewCollar || memory?.hasFadedCollar) {
    const collarCol = memory.hasNewCollar ? 0xc95244 : 0x8c635c;
    surface.line(x + 9, y + bob + 15, x + 15, y + bob + 14, collarCol);
    surface.line(x + 9, y + bob + 16, x + 15, y + bob + 15, collarCol);
    if (memory.hasNewCollar) {
      surface.set(x + 11, y + bob + 17, 0xf2c96b);
    }
  }
  if (memory?.hasEarNotch) {
    surface.rect(x + 7, y + bob, 2, 2, 0x3b3536);
  }
}

const BLACK_KIT_PAL: Record<string, number> = {
  r: 0x5f5b78,
  h: 0x3f3c52,
  m: 0x242230,
  d: 0x15141d,
  p: 0x664552,
  g: 0xf7cf59,
  a: 0xc98f2e,
  k: 0x0e0d12,
  x: 0xfffbe6,
  n: 0x855864,
};

const BLACK_KIT_OPEN = [
  '....r................r....',
  '...rhr..............rhr...',
  '...rhhr............rhhr...',
  '..rhpmhr..........rhpmhr..',
  '..rhpmmhr..rrrr..rhmmphr..',
  '..rhpmmmhhhhhhhhhhmmmphr..',
  '..rhmmmmhmmmmmmmmhmmmmhr..',
  '..rmmmmmmmmmmmmmmmmmmmmr..',
  '.rhmmmmmmmmmmmmmmmmmmmmhr.',
  '.rhmmmkkmmmmmmmmmmkkmmmhr.',
  '.rmmmkxgkmmmmmmmmkxgkmmmr.',
  'rhmmmkxgakmmmmmmkxgakmmmhr',
  'rmmmmkaagkmmnnmmkaagkmmmmr',
  '.rmmmmkkkmmmnnmmmkkkmmmmr.',
  '.rdmmmmmmmmmdmmmmmmmmmmdr.',
  '..dmmmmmmmmmmmmmmmmmmmmd..',
  '..ddmmmmmmmmmmmmmmmmmmdd..',
  '...ddmmmmmmmmmmmmmmmmdd...',
  '...ddmmmmmmmmmmmmmmmmdd...',
  '...ddmmmmmmmmmmmmmmmmdd...',
];

const BLACK_KIT_BLINK = [
  '....r................r....',
  '...rhr..............rhr...',
  '...rhhr............rhhr...',
  '..rhpmhr..........rhpmhr..',
  '..rhpmmhr..rrrr..rhmmphr..',
  '..rhpmmmhhhhhhhhhhmmmphr..',
  '..rhmmmmhmmmmmmmmhmmmmhr..',
  '..rmmmmmmmmmmmmmmmmmmmmr..',
  '.rhmmmmmmmmmmmmmmmmmmmmhr.',
  '.rhmmmmmmmmmmmmmmmmmmmmhr.',
  '.rmmmmmmmmmmmmmmmmmmmmmmr.',
  'rhmmmggggmmmmmmmmggggmmmhr',
  'rmmmmkaakmmmnnmmmkaakmmmmr',
  '.rmmmmmmmmmmnnmmmmmmmmmmr.',
  '.rdmmmmmmmmmdmmmmmmmmmmdr.',
  '..dmmmmmmmmmmmmmmmmmmmmd..',
  '..ddmmmmmmmmmmmmmmmmmmdd..',
  '...ddmmmmmmmmmmmmmmmmdd...',
  '...ddmmmmmmmmmmmmmmmmdd...',
  '...ddmmmmmmmmmmmmmmmmdd...',
];

export function drawBlackKitten(
  surface: PixelSurface,
  x: number,
  y: number,
  elapsedMs: number,
): void {
  const blink = elapsedMs % 3300 > 3120;
  const bob = Math.round(Math.sin(elapsedMs / 740) * 0.6);
  drawPixelSprite(surface, x, y + bob, blink ? BLACK_KIT_BLINK : BLACK_KIT_OPEN, BLACK_KIT_PAL, {
    selout: {
      topLit: 0x6b647d,
      sideMid: 0x1a1824,
      botDark: 0x0d0c12,
      lightDir: 'top',
    },
  });
}

const CALICO_PAL: Record<string, number> = {
  w: 0xf7f0e4,
  c: 0xe0d2bf,
  s: 0xbfb09e,
  b: 0x2b272d,
  B: 0x45404a,
  o: 0xde8237,
  O: 0xf2a95c,
  r: 0xa85523,
  p: 0xe89c98,
  P: 0xf5b8b4,
  m: 0x853038,
  e: 0x6ec7b0,
  g: 0x3b8072,
  k: 0x1c171a,
  x: 0xffffff,
};

const CALICO_IDLE = [
  '....B..................O....',
  '...BBb................oOO...',
  '...Bbbp..............poOO...',
  '..Bbbppb............ppooO...',
  '..BbppbbB..wwwwww..OoopoO...',
  '..BbbpbbbBBwwwwwwOOooopoO...',
  '..BbbbbbbbbwwwwwwOooooooO...',
  '..BbbbbbbbwwwwwwwwroooooO...',
  '.BBbbbbbbwwwwwwwwwwrooooOO..',
  '.BbbbbbwwwwwwwwwwwwwrooooO..',
  'wBbbbwwkkwwwwwwwwkkwwwrooOw.',
  'wwbbwwkxekwwwwwwkxekwwwooww.',
  'wwwwwwkeegwwwwwwkeegwwwwwww.',
  '.wwwwwkggkwwppwwkggkwwwwww..',
  '.cwwwwwwwwwwppwwwwwwwwwwwc..',
  '..cwwwwwwwwcwccwwwwwwwwwc...',
  '..ccwwwwwwwccwcwwwwwwwwcc...',
  '...sswwwwwwwwwwwwwwwwwss....',
  '....sswwwwwwwwwwwwwwwss.....',
  '....cccwwwwwwwwwwwwwccc.....',
  '....cccwwwwwwwwwwwwwccc.....',
];

const CALICO_YAWN = [
  '..B......................O..',
  '..BBb..................oOO..',
  '..Bbbp................poOO..',
  '.Bbbppb....wwwwww....ppooO..',
  '.BbppbbbBBwwwwwwwwOOooopoO..',
  '..BbbbbbbbbwwwwwwOooooooO...',
  '..BbbbbbbbwwwwwwwwroooooO...',
  '.BBbbbbbbwwwwwwwwwwrooooOO..',
  '.BbbbbbwwwwwwwwwwwwwrooooO..',
  'wBbbbwwwwwwwwwwwwwwwwwrooOw.',
  'wwbbwwkkkwwwwwwwwkkkwwwooww.',
  'wwwwwkwwwkwwppwwkwwwkwwwwww.',
  '.wwwwwwwwwwwppwwwwwwwwwwww..',
  '.cwwwwwwwwwkmmkwwwwwwwwwwc..',
  '..cwwwwwwwkxmmxkwwwwwwwwc...',
  '..ccwwwwwwkmPPmkwwwwwwwcc...',
  '...sswwwwwkmPPmkwwwwwwss....',
  '...csswwwwwkPPkwwwwwwssc....',
  '....cccwwwwwwwwwwwwwccc.....',
  '....cccwwwwwwwwwwwwwccc.....',
  '....cccwwwwwwwwwwwwwccc.....',
];

export function drawCalicoKitten(
  surface: PixelSurface,
  x: number,
  y: number,
  elapsedMs: number,
): void {
  const phase = (elapsedMs % 3400) / 3400;
  const yawning = phase > 0.28 && phase < 0.72;
  const lift = yawning ? -1 : 0;
  drawPixelSprite(surface, x, y + lift, yawning ? CALICO_YAWN : CALICO_IDLE, CALICO_PAL, {
    selout: {
      topLit: 0xa68972,
      sideMid: 0x5c4a41,
      botDark: 0x2e2321,
      lightDir: 'top',
    },
  });
}

const ORANGE_KIT_PAL: Record<string, number> = {
  h: 0xfad287,
  l: 0xf0a654,
  m: 0xde8238,
  d: 0xb55924,
  s: 0x7d351c,
  w: 0xfaf0dc,
  c: 0xdec8a9,
  p: 0xe89490,
  e: 0x9ed96a,
  g: 0x4f873a,
  k: 0x1a1516,
  x: 0xfffef0,
};

const ORANGE_KIT_REACH_A = [
  '.........h..............h.....',
  '........hlh............hlh....',
  '.......hlphh..........hhplh...',
  '.......hlpmh..hdsdh...hmplh...',
  '..www..hlmmlhlmsmsmlhlmmlh....',
  '.wwpww.hllmmllmmsmmllmmllh....',
  '.wpppw.hllmmlllllmllllmllh....',
  '.wwwww.llmmllmmmmmmmllmlll....',
  '..wccw.lmmkkmmmmmmmmmkkmml....',
  '..lmmd.lmkxekmmmmmmmkxekmlh...',
  '..lmmmdlmkeegmmwwwmmkeegmlh...',
  '...lmmddmkggkmwwppwmkkggml....',
  '...dlmmmddmmwwwwppwwwwmml.....',
  '....dlmmmmmwwwwwwwwwwwmmd.....',
  '.....dmmmmmmcccwwwcccmmd......',
  '......dmmmmllwwwwwwwllmd......',
  '.......ddmllwwwwwwwwwlmd......',
  '........ddmmwwwwwwwwwmdd......',
  '........ddmmmwwwwwwwmmdd......',
  '........ddmmmwwwwwwwmmdd......',
];

const ORANGE_KIT_REACH_B = [
  '..www....h..............h.....',
  '.wwpww..hlh............hlh....',
  '.wpppw.hlphh..........hhplh...',
  '.wwwww.hlpmh..hdsdh...hmplh...',
  '..wccw.hlmmlhlmsmsmlhlmmlh....',
  '..lmmd.hllmmllmmsmmllmmllh....',
  '..lmmmdhllmmlllllmllllmllh....',
  '...lmmmdlmmllmmmmmmmllmlll....',
  '...dlmmdlmmkkmmmmmmmmmkkmml...',
  '....dlmmlmkxekmmmmmmmkxekmlh..',
  '.....dlmlmkeegmmwwwmmkeegmlh..',
  '......dlmmkggkmwwppwmkkggml...',
  '.......dmmmmwwwwppwwwwmml.....',
  '.......dlmmmwwwwwwwwwwwmmd....',
  '........dmmmmcccwwwcccmmd.....',
  '........ddmllwwwwwwwllmd......',
  '........ddmllwwwwwwwwwlmd.....',
  '........ddmmwwwwwwwwwmdd......',
  '........ddmmmwwwwwwwmmdd......',
  '........ddmmmwwwwwwwmmdd......',
];

export function drawOrangeKitten(
  surface: PixelSurface,
  x: number,
  y: number,
  elapsedMs: number,
): void {
  const reachUp = Math.sin(elapsedMs / 360) > 0.1;
  drawPixelSprite(
    surface,
    x,
    y + (reachUp ? -1 : 0),
    reachUp ? ORANGE_KIT_REACH_B : ORANGE_KIT_REACH_A,
    ORANGE_KIT_PAL,
    {
      selout: {
        topLit: 0xb86d35,
        sideMid: 0x733820,
        botDark: 0x3b1c14,
        lightDir: 'top',
      },
    },
  );
}

const TABBY_KIT_PAL: Record<string, number> = {
  h: 0xc4b093,
  l: 0x9c8870,
  m: 0x786653,
  d: 0x544639,
  s: 0x2a2220,
  w: 0xeae0cc,
  c: 0xc4b59e,
  p: 0xc97e78,
  e: 0xa2db69,
  g: 0x5b8f3e,
  k: 0x191516,
  x: 0xfff8e8,
};

const TABBY_KIT_ALERT = [
  '....h..................h....',
  '...hlh................hlh...',
  '...hlph..............hplh...',
  '..hlpmh...hhssshh....hmplh..',
  '..hlmmhlhhlsmsmslhhhlmmlh...',
  '..hlmmlllmllsmsmllmllmmlh...',
  '..hllmmlllllmllmlllllmmlh...',
  '.hhllmmllllmmmmmmllllmmlhh..',
  '.hllmmskkmmmmmmmmmmkksmmlh..',
  '.hllmmkxgkmmmmmmmmkxgkmmlh..',
  'hllmmskeekmmwwwwmmkeeksmmlh.',
  'hllmmmkkkmmwwppwwmmkkkmmmlh.',
  '.hllmmmmmwwwppppwwwmmmmmlh..',
  '.dllmmmmmwwwwwwwwwwmmmmmlld.',
  '..dllmmmmmccwwwwccmmmmmlld..',
  '...ddmmmmmmccccccmmmmmmdd...',
  '....ddmmlllwwwwwwlllmmdd....',
  '....ddmmllwwwwwwwwllmmdd....',
  '....ddmmllwwwwwwwwllmmdd....',
  '....ddmmllwwwwwwwwllmmdd....',
];

const TABBY_KIT_TWITCH = [
  '....h.......................',
  '...hlh................hh....',
  '...hlph..............hplh...',
  '..hlpmh...hhssshh...hhmplh..',
  '..hlmmhlhhlsmsmslhhhlmmlh...',
  '..hlmmlllmllsmsmllmllmmlh...',
  '..hllmmlllllmllmlllllmmlh...',
  '.hhllmmllllmmmmmmllllmmlhh..',
  '.hllmmskkmmmmmmmmmmkksmmlh..',
  '.hllmmkxgkmmmmmmmmkxgkmmlh..',
  'hllmmskeekmmwwwwmmkeeksmmlh.',
  'hllmmmkkkmmwwppwwmmkkkmmmlh.',
  '.hllmmmmmwwwppppwwwmmmmmlh..',
  '.dllmmmmmwwwwwwwwwwmmmmmlld.',
  '..dllmmmmmccwwwwccmmmmmlld..',
  '...ddmmmmmmccccccmmmmmmdd...',
  '....ddmmlllwwwwwwlllmmdd....',
  '....ddmmllwwwwwwwwllmmdd....',
  '....ddmmllwwwwwwwwllmmdd....',
  '....ddmmllwwwwwwwwllmmdd....',
];

export function drawTabbyKitten(
  surface: PixelSurface,
  x: number,
  y: number,
  elapsedMs: number,
): void {
  const twitch = elapsedMs % 2900 > 2680;
  drawPixelSprite(surface, x, y, twitch ? TABBY_KIT_TWITCH : TABBY_KIT_ALERT, TABBY_KIT_PAL, {
    selout: {
      topLit: 0xb09b7e,
      sideMid: 0x453931,
      botDark: 0x211a18,
      lightDir: 'top',
    },
  });
}

const RIM_PAW_TABBY = [
  '.mllmm...mllmm.',
  'mwwwwm...mwwwwm',
  'wccwww...wccwww',
  '.cccc.....cccc.',
];
const RIM_PAW_TABBY_PAL: Record<string, number> = {
  m: 0x786653,
  l: 0x9c8870,
  w: 0xeae0cc,
  c: 0xbca991,
};

const RIM_PAW_BLACK = [
  '.hmmm.....hmmm.',
  'hmmkmm...hmmkmm',
  '.dddd.....dddd.',
];
const RIM_PAW_BLACK_PAL: Record<string, number> = {
  h: 0x454157,
  m: 0x242230,
  k: 0x111018,
  d: 0x17151f,
};

export function drawBoxRimPaws(surface: PixelSurface, boxTop: number): void {
  surface.rectAlpha(124, boxTop + 4, 15, 2, 0x261214, 0.5);
  drawPixelSprite(surface, 124, boxTop + 1, RIM_PAW_BLACK, RIM_PAW_BLACK_PAL, {
    selout: { topLit: 0x59536b, sideMid: 0x16141d, botDark: 0x0d0c12, lightDir: 'top' },
  });
  surface.rectAlpha(213, boxTop + 5, 17, 2, 0x3b261a, 0.58);
  drawPixelSprite(surface, 213, boxTop + 1, RIM_PAW_TABBY, RIM_PAW_TABBY_PAL, {
    selout: { topLit: 0x9c8870, sideMid: 0x4a3d32, botDark: 0x261d19, lightDir: 'top' },
  });
}

/* ========================================================================== */
/* SCENE 2: THREE HANDCRAFTED COUNTRYSIDE DOGS                                */
/* ========================================================================== */

const BIG_YELLOW_PAL: Record<string, number> = {
  r: 0xfae196,
  h: 0xebb965,
  m: 0xcf8e42,
  d: 0xa36429,
  s: 0x6b3a1d,
  e: 0x8f5425,
  E: 0x733e1b,
  w: 0xf5e5c6,
  c: 0xd9bf96,
  n: 0x1c1514,
  x: 0xfff8e6,
};

const BIG_YELLOW_REST = [
  '............rrrrrr..................................',
  '..........rrhhhhhhhr................................',
  '.........rhhmmmmmmhhhr..............................',
  '........rhhmmmmmeeemhhrrrrrrr.......................',
  '.......rhhmmmmmeeeeemhrrrrrrrrrrr...................',
  '......rhhmmmmmmeeeeemhhhhhhhhhhhhhrr................',
  '...rrrrhhmmmmmmmeeeemhhhhhmmmmhhhhhhhr..............',
  '..rhhhhhmmmwnnmmmeeeemmmmmmmmmmmmmmhhhr.............',
  '.rxnhhhmmmmwwnnmmeeeemmmmmmmmmmmmmmmhhhr............',
  'xnnnhhhmwwwwwwwwmeEEemmmmmmmmmmmmmmmmhhr............',
  'nnnnwwwwwwwwwwwwmEEeemmmmmmmmmmmmmmmmmhr............',
  '.nnnwwwwwwwwwwwwdEEemmmmmmmmmmmmmmmmmmmhr...........',
  '..cccwwwwwwwwccdddeemmmmmmmmmmmmddmmmmmmr...........',
  '...ddddccccccddddmmmmmmmmmmmmmmddmmmmmmmmd..........',
  '..dwwwwccddddmmmmmmmmmmmmmmmmmddmmmmmmmmmd..........',
  '.dwwwwwwwcdddmmmmmmmmmmmmmmmmmdmmmmmmmddmmd.........',
  'dwwwwwwwwwcdddmmmmmmmmmmmmmmmmdmmmmmmdddmmd.........',
  'cwwwcwwwcccdddmmmmmmmmmmmmmmmddmmmmmddddmmdsd.......',
  '.ccccccccccsdddmmmmmmmmmmmmmdddmmmmdddddmddsd.......',
  '...ssssssssssdddddddddddddddddddddddddddddssd.......',
  '..............sssssssssssssssssssssssssssss.........',
];

const BIG_YELLOW_BREATHE = [
  '............rrrrrr..................................',
  '..........rrhhhhhhhr................................',
  '.........rhhmmmmmmhhrrrrrrrr........................',
  '........rhhmmmmmeeemhrrrrrrrrrrrr...................',
  '.......rhhmmmmmeeeeemhhhhhhhhhhhhhrr................',
  '......rhhmmmmmmeeeeemhhhhmmmmmmhhhhhhr..............',
  '...rrrrhhmmmmmmmeeeemhhhmmmmmmmmmmmhhhr.............',
  '..rhhhhhmmmwnnmmmeeeemmmmmmmmmmmmmmmhhhr............',
  '.rxnhhhmmmmwwnnmmeeeemmmmmmmmmmmmmmmmhhr............',
  'xnnnhhhmwwwwwwwwmeEEemmmmmmmmmmmmmmmmmhr............',
  'nnnnwwwwwwwwwwwwmEEeemmmmmmmmmmmmmmmmmmhr...........',
  '.nnnwwwwwwwwwwwwdEEemmmmmmmmmmmmmmmmmmmhr...........',
  '..cccwwwwwwwwccdddeemmmmmmmmmmmmddmmmmmmr...........',
  '...ddddccccccddddmmmmmmmmmmmmmmddmmmmmmmmd..........',
  '..dwwwwccddddmmmmmmmmmmmmmmmmmddmmmmmmmmmd..........',
  '.dwwwwwwwcdddmmmmmmmmmmmmmmmmmdmmmmmmmddmmd.........',
  'dwwwwwwwwwcdddmmmmmmmmmmmmmmmmdmmmmmmdddmmd.........',
  'cwwwcwwwcccdddmmmmmmmmmmmmmmmddmmmmmddddmmdsd.......',
  '.ccccccccccsdddmmmmmmmmmmmmmdddmmmmdddddmddsd.......',
  '...ssssssssssdddddddddddddddddddddddddddddssd.......',
  '..............sssssssssssssssssssssssssssss.........',
];

export function drawBigYellowDog(
  surface: PixelSurface,
  x: number,
  y: number,
  elapsedMs: number,
): void {
  const breatheIn = Math.sin(elapsedMs / 920) > 0.2;
  const thumpCycle = (elapsedMs % 2800) / 2800;
  const thump =
    thumpCycle > 0.55 && thumpCycle < 0.78
      ? Math.abs(Math.sin(((thumpCycle - 0.55) / 0.23) * Math.PI * 2)) * 6.5
      : 0;
  const tbX = x + 43;
  const tbY = y + 17;
  for (let i = 0; i <= 14; i += 1) {
    const t = i / 14;
    const tx = tbX + i * 1.1;
    const ty = tbY - Math.sin(t * Math.PI) * 2.5 - thump * t + t * 2.2;
    const r = 2.6 - t * 1.0;
    surface.ellipse(tx, ty + 0.6, r + 0.5, r + 0.5, 0x6b3a1d);
    surface.ellipse(tx, ty, r, r * 0.85, t > 0.72 ? 0xf5e5c6 : t > 0.35 ? 0xebb965 : 0xcf8e42);
  }

  drawPixelSprite(surface, x, y, breatheIn ? BIG_YELLOW_BREATHE : BIG_YELLOW_REST, BIG_YELLOW_PAL, {
    selout: {
      topLit: 0xb87534,
      sideMid: 0x6b3d20,
      botDark: 0x3b2016,
      lightDir: 'top',
    },
  });
}

const BLACK_TAN_PAL: Record<string, number> = {
  r: 0x736163,
  h: 0x45404d,
  b: 0x222029,
  s: 0x131117,
  l: 0xf7bd6a,
  t: 0xd4883d,
  d: 0x9c5a22,
  p: 0xe08084,
  e: 0x996132,
  x: 0xfff8e6,
};

const BLACK_TAN_IDLE = [
  '.....................r.......r................',
  '....................rhr.....rhr...............',
  '...................rhtb.....rbtb..............',
  '...................rhtb....rrbtb..............',
  '..................rhtbbhhhbbbtbb..............',
  '..................rhbbbbbbbbbbbb..............',
  '..................rbbbbllbbbllbb..............',
  '.................rbbbbbbexbbexbbh.............',
  '.................rbbbbbbtbbbbbbthhh...........',
  '.................rbbbbbttttttbbbbbtxs.........',
  '.................rbbbbbtttttttttttsss.........',
  '.................rhbbbbtttttttttddss..........',
  '.................rhbbbbttdddddd...............',
  '.......rrrrrrrrrrhhbbbtttt....................',
  '.....rrhhhhhhhhhhbbbbbtttt....................',
  '....rhhbbbbbbbbbbbbbbbtttt....................',
  '...rhbbbbbbbbbbbbbbbbbbttt....................',
  '..rhbbbbbbbbbbbbbbbbbbbtttt...................',
  '.rhbbbbbbbbbbbbbbbbbbbbbttt...................',
  '.rbbbbbbbbbbbbbbbbbbbbbbttd...................',
  '.rbbbbbbbsbbbbbbbbbbbbbttdd...................',
  '.rbbbbbssbbbbbbbbbbbbbbttd....................',
  '..rbbbbssbbbbbbbbbbbbbttdd....................',
  '..rbbbbssbbbbbbbbbbbbttdd.....................',
  '...rbbbssbbssssssssbttdd......................',
  '...rbbbssb........sbtdd.......................',
  '...sbbbss.........sbtdd.......................',
  '...sbddsb.........sbdtd.......................',
  '....sdttb.........sdttd.......................',
  '....stttd.........sdttd.......................',
  '....stttd.........sdttd.......................',
  '...ddtttd.........sdttd.......................',
  '...dtttdd.........sdtttd......................',
  '...lltlld.........dlltlld.....................',
];

const BLACK_TAN_PANT = [
  '.....................r.......r................',
  '....................rhr.....rhr...............',
  '...................rhtb.....rbtb..............',
  '...................rhtb....rrbtb..............',
  '..................rhtbbhhhbbbtbb..............',
  '..................rhbbbbbbbbbbbb..............',
  '..................rbbbbllbbbllbb..............',
  '.................rbbbbbbexbbexbbh.............',
  '.................rbbbbbbtbbbbbbthhh...........',
  '.................rbbbbbttttttbbbbbtxs.........',
  '.................rbbbbbtttttttttttsss.........',
  '.................rhbbbbtttttttttppps..........',
  '.................rhbbbbttdddddpppp............',
  '.......rrrrrrrrrrhhbbbtttt....................',
  '.....rrhhhhhhhhhhbbbbbtttt....................',
  '....rhhbbbbbbbbbbbbbbbtttt....................',
  '...rhbbbbbbbbbbbbbbbbbbttt....................',
  '..rhbbbbbbbbbbbbbbbbbbbtttt...................',
  '.rhbbbbbbbbbbbbbbbbbbbbbttt...................',
  '.rbbbbbbbbbbbbbbbbbbbbbbttd...................',
  '.rbbbbbbbsbbbbbbbbbbbbbttdd...................',
  '.rbbbbbssbbbbbbbbbbbbbbttd....................',
  '..rbbbbssbbbbbbbbbbbbbttdd....................',
  '..rbbbbssbbbbbbbbbbbbttdd.....................',
  '...rbbbssbbssssssssbttdd......................',
  '...rbbbssb........sbtdd.......................',
  '...sbbbss.........sbtdd.......................',
  '...sbddsb.........sbdtd.......................',
  '....sdttb.........sdttd.......................',
  '....stttd.........sdttd.......................',
  '....stttd.........sdttd.......................',
  '...ddtttd.........sdttd.......................',
  '...dtttdd.........sdtttd......................',
  '...lltlld.........dlltlld.....................',
];

export function drawBlackTanDog(
  surface: PixelSurface,
  x: number,
  y: number,
  elapsedMs: number,
  memory?: IntroMemoryMark,
): void {
  const pant = Math.sin(elapsedMs / 240) > 0;
  const wag = Math.sin(elapsedMs / 180) * 5.2;
  const tbX = x + 3;
  const tbY = y + 17;
  for (let i = 0; i <= 15; i += 1) {
    const t = i / 15;
    const tx = tbX - t * 6.5 - Math.sin(t * Math.PI) * 3.5 + wag * t * t;
    const ty = tbY - t * 14.5;
    const r = 2.4 - t * 0.9;
    surface.ellipse(tx, ty, r + 0.5, r + 0.5, 0x131117);
    surface.ellipse(tx + 0.4, ty - 0.3, r, r * 0.85, i > 10 ? 0x574d59 : 0x24222c);
  }

  drawPixelSprite(surface, x, y, pant ? BLACK_TAN_PANT : BLACK_TAN_IDLE, BLACK_TAN_PAL, {
    selout: {
      topLit: 0x6b585c,
      sideMid: 0x26222c,
      botDark: 0x121016,
      lightDir: 'top',
    },
  });

  // 往生记忆彩蛋：为四眼铁包金颈部挂上细小红/旧项圈与小铜牌
  if (memory?.hasNewCollar || memory?.hasFadedCollar) {
    const collarCol = memory.hasNewCollar ? 0xc94e40 : 0x8f6760;
    surface.line(x + 17, y + 14, x + 25, y + 15, collarCol);
    surface.line(x + 17, y + 15, x + 25, y + 16, collarCol);
    if (memory.hasNewCollar) {
      surface.rect(x + 24, y + 16, 2, 2, 0xf5cc6c);
    }
  }
}

const PUPPY_PAL: Record<string, number> = {
  r: 0xfcf2dc,
  w: 0xf0e0c4,
  c: 0xd4be9b,
  h: 0xd9b584,
  m: 0xba9160,
  d: 0x8f6940,
  p: 0x66452d,
  s: 0x422a1c,
  n: 0x1c1514,
  k: 0xe38484,
  x: 0xffffff,
};

const PUPPY_SPRING = [
  '.................p....................',
  '................pph...................',
  '...............pphh...................',
  '...............pphh....hh.............',
  '...............pphhrrrhddh............',
  '..............pphhhmmhddddp...........',
  '.............pphmmmmmrhpppd...........',
  '.............phmmmmmmppnxnpwwr........',
  '.............hmmmmmmmppnnppwwwxn......',
  '.............hmmmmmmmmppppwwwwwsn.....',
  '.............hmmmmmmmmmwwwkkwwwc......',
  '............hhmmmmmmmmmwwwwwwwcc......',
  '.....rrr...hhmmmmmmmmmmwwwwwwcc.......',
  '...rrhhhhhhhmmpppphmmmmwwwwwc.........',
  '..rhmmmmmmmmppppppphmmmwwwwwc.........',
  '.rhmmmmmmmmpppppppphmmmmwwwwc.........',
  '.hmmmmmmmmmppppppphmmmmmwwwwwr........',
  '.hmmmmmmmmmppppphmmmmmmmwwwwwwr.......',
  '.dmmmmmmmmmmmmmmmmmmmmmmwwccwwwr......',
  '..dmmmmmmmmmmmmmmmmmmmmcc..cwwwc......',
  '..dmmmmddddmmmmmmmddmmdd....ccc.......',
  '..dmmdd....dddddd...dmd...............',
  '.dmmdd..............dmd...............',
  '.dmdd...............dwwd..............',
  'dwwd................cwwc..............',
  'cwwc..................................',
];

const PUPPY_POUNCE = [
  '..................p...................',
  '.................pph..................',
  '................pphh..................',
  '................pphh.....hh...........',
  '................pphhrrr.hddh..........',
  '...............pphhhmmh.ddddp.........',
  '..............pphmmmmmrhpppd..........',
  '..............phmmmmmmppnxnpwwr.......',
  '..............hmmmmmmmppnnppwwwxn.....',
  '..............hmmmmmmmmppppwwwwwsn....',
  '..............hmmmmmmmmmwwwkkwwwc.....',
  '.............hhmmmmmmmmmwwwwwwwcc.....',
  '......rrr...hhmmmmmmmmmmwwwwwwcc......',
  '....rrhhhhhhhmmpppphmmmmwwwwwc........',
  '...rhmmmmmmmmppppppphmmmwwwwwcwwr.....',
  '..rhmmmmmmmmpppppppphmmmmwwwwwwwwr....',
  '..hmmmmmmmmmppppppphmmmmmwwwwcwwwc....',
  '..hmmmmmmmmmppppphmmmmmmmwwwc.ccc.....',
  '..dmmmmmmmmmmmmmmmmmmmmmwwcc..........',
  '.dmmmmmmmmmddddmmmmmmmddcc............',
  'dmmmmmdddd......dddddd................',
  'dmmmdd................................',
  'dmmdd.................................',
  'dwwd..................................',
  'cwwc..................................',
  '......................................',
];

export function drawMottledPuppy(
  surface: PixelSurface,
  x: number,
  y: number,
  elapsedMs: number,
): void {
  const hopPhase = (elapsedMs % 680) / 680;
  const air = Math.sin(hopPhase * Math.PI);
  const lift = Math.round(air * 6);
  const pouncing = air > 0.42;

  const wag = Math.sin(elapsedMs / 120) * 3.5;
  const tx0 = x + 3;
  const ty0 = y - lift + 14;
  for (let i = 0; i <= 7; i += 1) {
    const t = i / 7;
    const tx = tx0 - i * 0.9 + wag * t;
    const ty = ty0 - i * 1.1;
    surface.ellipse(tx, ty, 1.9 - t * 0.5, 1.8 - t * 0.5, 0x422a1c);
    surface.ellipse(tx + 0.3, ty - 0.2, 1.4 - t * 0.4, 1.3 - t * 0.4, i > 4 ? 0xf0e0c4 : 0x8f6940);
  }

  drawPixelSprite(surface, x, y - lift, pouncing ? PUPPY_POUNCE : PUPPY_SPRING, PUPPY_PAL, {
    selout: {
      topLit: 0x997349,
      sideMid: 0x523826,
      botDark: 0x2b1b14,
      lightDir: 'top',
    },
  });
}
