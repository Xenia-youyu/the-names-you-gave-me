/**
 * High-craft animated pixel-art animal actors for the `768×320` multi-layer parallax stage.
 *
 * Uses 5-tone hue-shifted palettes + clean 1px light-aware Selout, pre-rendered to tiny
 * offscreen canvases (or drawn via pixel spans in headless tests) for crisp 60 FPS motion.
 */

import type { ParallaxTheme } from './parallax';

interface ActorSpriteFrame {
  rows: readonly string[];
  palette: Readonly<Record<string, number>>;
  selout: { topLit: number; sideMid: number; botDark: number };
}

function rgbToHex(rgb: number): string {
  return `#${(rgb & 0xffffff).toString(16).padStart(6, '0')}`;
}

function renderSpriteFrameToCanvas(frame: ActorSpriteFrame): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const h = frame.rows.length;
  const w = frame.rows[0].length;
  const cw = w + 2;
  const ch = h + 2;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const filled = new Uint8Array(w * h);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const chKey = frame.rows[y][x];
      if (chKey && chKey !== '.' && chKey !== ' ' && frame.palette[chKey] !== undefined) {
        filled[y * w + x] = 1;
      }
    }
  }

  // 1px light-aware Selout contour
  for (let y = -1; y <= h; y += 1) {
    for (let x = -1; x <= w; x += 1) {
      if (x >= 0 && x < w && y >= 0 && y < h && filled[y * w + x] === 1) continue;
      const above = y > 0 && x >= 0 && x < w && filled[(y - 1) * w + x] === 1;
      const below = y + 1 < h && x >= 0 && x < w && filled[(y + 1) * w + x] === 1;
      const left = x > 0 && y >= 0 && y < h && filled[y * w + (x - 1)] === 1;
      const right = x + 1 < w && y >= 0 && y < h && filled[y * w + (x + 1)] === 1;
      if (!above && !below && !left && !right) continue;
      const col =
        below && !above
          ? frame.selout.topLit
          : above && !below
            ? frame.selout.botDark
            : frame.selout.sideMid;
      ctx.fillStyle = rgbToHex(col);
      ctx.fillRect(x + 1, y + 1, 1, 1);
    }
  }

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const chKey = frame.rows[y][x];
      if (!chKey || chKey === '.' || chKey === ' ') continue;
      const col = frame.palette[chKey];
      if (col === undefined) continue;
      ctx.fillStyle = rgbToHex(col);
      ctx.fillRect(x + 1, y + 1, 1, 1);
    }
  }
  return canvas;
}

function drawFrameDirect(
  ctx: CanvasRenderingContext2D,
  frame: ActorSpriteFrame,
  dx: number,
  dy: number,
  scale: number,
  flipX: boolean,
): void {
  const h = frame.rows.length;
  const w = frame.rows[0].length;
  const s = Math.max(1, Math.round(scale));
  for (let y = 0; y < h; y += 1) {
    const row = frame.rows[y];
    for (let x = 0; x < w; x += 1) {
      const sx = flipX ? w - 1 - x : x;
      const chKey = row[sx];
      if (!chKey || chKey === '.' || chKey === ' ') continue;
      const col = frame.palette[chKey];
      if (col === undefined) continue;
      ctx.fillStyle = rgbToHex(col);
      ctx.fillRect(Math.round(dx + (x + 1) * scale), Math.round(dy + (y + 1) * scale), s, s);
    }
  }
}

/* ========================================================================== */
/* HANDCRAFTED CAT-BOX ALLEY ANIMAL FRAMES                                    */
/* ========================================================================== */

/** 1. 墙头漫步大橘猫（2 帧悠闲迈步，高翘长尾） */
const ORANGE_WALK_PAL: Record<string, number> = {
  h: 0xfad287,
  l: 0xf0a654,
  m: 0xde8238,
  d: 0xb05324,
  w: 0xfaf0dc,
  p: 0xe69490,
  e: 0x9ed96a,
  k: 0x1a1516,
};
const ORANGE_WALK_A: ActorSpriteFrame = {
  palette: ORANGE_WALK_PAL,
  selout: { topLit: 0xb86d35, sideMid: 0x6b341e, botDark: 0x331812 },
  rows: [
    '..hh......................',
    '.hlm................h..h..',
    '.hlm...............hlhhlh.',
    '..lmh..............hlplph.',
    '..lmh.............hlmmmmlh',
    '...lmh..hhhhhhh..hlmmddmml',
    '...lmhhhlllllllhhhlmmkewml',
    '...llmmllmdllmdlllmmmkwwmp',
    '....lmmmlmdllmdllmmmmwwwm.',
    '....dmmmmmmmmmmmmmmwwwww..',
    '....ddmmmmmmmmmmmmmmwww...',
    '.....dmmmddddddddmmmd.....',
    '....dmmd..........dmm.....',
    '...dmmd............dmd....',
    '...wwd..............wwd...',
  ],
};
const ORANGE_WALK_B: ActorSpriteFrame = {
  palette: ORANGE_WALK_PAL,
  selout: { topLit: 0xb86d35, sideMid: 0x6b341e, botDark: 0x331812 },
  rows: [
    '...hh.....................',
    '..hlm...............h..h..',
    '..hlm..............hlhhlh.',
    '..lmh..............hlplph.',
    '...lmh............hlmmmmlh',
    '...lmh..hhhhhhh..hlmmddmml',
    '...lmhhhlllllllhhhlmmkewml',
    '...llmmllmdllmdlllmmmkwwmp',
    '....lmmmlmdllmdllmmmmwwwm.',
    '....dmmmmmmmmmmmmmmwwwww..',
    '....ddmmmmmmmmmmmmmmwww...',
    '.....dmmmddddddddmmmd.....',
    '.....dmmd........dmd......',
    '......dmmd......dmd.......',
    '......wwd.......wwd.......',
  ],
};

/** 2. 路灯暖光下盘卷打盹的三花猫（2 帧呼吸起伏） */
const CALICO_SLEEP_PAL: Record<string, number> = {
  w: 0xf7f0e4,
  c: 0xd9cbb8,
  b: 0x2b272d,
  B: 0x45404a,
  o: 0xde8237,
  O: 0xf2a95c,
  p: 0xe69c98,
  k: 0x1c171a,
};
const CALICO_SLEEP_A: ActorSpriteFrame = {
  palette: CALICO_SLEEP_PAL,
  selout: { topLit: 0x997c68, sideMid: 0x4d3d38, botDark: 0x241b1b },
  rows: [
    '....B..O..................',
    '...Bbp.oO...OOOOOO........',
    '...BbBwoO..OOooooBBb......',
    '..BBbwwwO.OoooooBBBBb.....',
    '..BwwkwwkOoooooBBBBbbw....',
    '..wwwwwpwoooooBBBBbbwww...',
    '..cwwwwwwwoooBBBBbbwwwwc..',
    '...ccwwwwwwwwwwwwwwwwwcc..',
    '....ccccccccwwwwwwccccc...',
  ],
};
const CALICO_SLEEP_B: ActorSpriteFrame = {
  palette: CALICO_SLEEP_PAL,
  selout: { topLit: 0x997c68, sideMid: 0x4d3d38, botDark: 0x241b1b },
  rows: [
    '....B..O....OOOOOO........',
    '...Bbp.oO..OOooooBBb......',
    '...BbBwoO.OoooooBBBBb.....',
    '..BBbwwwOOoooooBBBBbbw....',
    '..BwwkwwkoooooBBBBbbwww...',
    '..wwwwwpwooooBBBBbbwwww...',
    '..cwwwwwwwoooBBBBbbwwwwc..',
    '...ccwwwwwwwwwwwwwwwwwcc..',
    '....ccccccccwwwwwwccccc...',
  ],
};

/** 3. 仰望弯月的奶牛猫（坐姿 + 眨眼/摇尾 2 帧） */
const COW_SIT_PAL: Record<string, number> = {
  h: 0x4c485c,
  b: 0x201e29,
  d: 0x14121a,
  w: 0xf2ece2,
  c: 0xcfc4b8,
  g: 0xf2c95c,
  k: 0x121016,
  p: 0xd98f8c,
};
const COW_SIT_A: ActorSpriteFrame = {
  palette: COW_SIT_PAL,
  selout: { topLit: 0x6b647d, sideMid: 0x262330, botDark: 0x121017 },
  rows: [
    '..h.....h.............',
    '.hbh...hbh............',
    '.hbbhhhbbh............',
    '.hbbbbbbbh............',
    '.hbkgwkgbh............',
    '.hbbwwwbbh............',
    '..bwwpwwb.............',
    '..bbwwwbb.............',
    '..bwwwwwbb............',
    '.bbwwwwwbbb...........',
    '.bbwwwwwbbbb..........',
    '.bbwwwwwbbbbb......h..',
    '.bbwwwwwbbbbbb....hbh.',
    '..bwwwwwbbbbbb...hbb..',
    '..cwwwwwccbbbbbhbbb...',
    '..ccwwcc..ccbbbbbd....',
  ],
};
const COW_SIT_B: ActorSpriteFrame = {
  palette: COW_SIT_PAL,
  selout: { topLit: 0x6b647d, sideMid: 0x262330, botDark: 0x121017 },
  rows: [
    '..h.....h.............',
    '.hbh...hbh............',
    '.hbbhhhbbh............',
    '.hbbbbbbbh............',
    '.hbkkwkkbh............',
    '.hbbwwwbbh............',
    '..bwwpwwb.............',
    '..bbwwwbb.............',
    '..bwwwwwbb............',
    '.bbwwwwwbbb...........',
    '.bbwwwwwbbbb..........',
    '.bbwwwwwbbbbb....h....',
    '.bbwwwwwbbbbbb..hbh...',
    '..bwwwwwbbbbbb.hbb....',
    '..cwwwwwccbbbbbbb.....',
    '..ccwwcc..ccbbbbd.....',
  ],
};

/** 4. 空调外机/矮檐上的狸花母猫（垂尾轻晃） */
const PERCH_TABBY_PAL: Record<string, number> = {
  h: 0xc9b493,
  l: 0xa69176,
  m: 0x7d6b58,
  d: 0x524438,
  s: 0x2b2321,
  w: 0xe6dac4,
  e: 0x9ed968,
  k: 0x1a1617,
};
const PERCH_TABBY_A: ActorSpriteFrame = {
  palette: PERCH_TABBY_PAL,
  selout: { topLit: 0x877460, sideMid: 0x3d332f, botDark: 0x1c1718 },
  rows: [
    '...h....h.................',
    '..hlh..hlh................',
    '..hlmhhlmh..hhhhhh........',
    '.hlmllmlmhhhlmsmslh.......',
    '.hlmkelmmllmmmsmsmmh......',
    '.lmwwmmmmmllmmmsmmmlh.....',
    '..cwwwmmmllssmmlsmmld.....',
    '...ddmmmmllsmmmlsmmld.....',
    '..dwwwdddmmmmmmmdddld.....',
    '..cwwccddddddddddddsd.....',
    '...................ms.....',
    '....................lm....',
    '....................ms....',
    '...................lm.....',
    '...................ds.....',
  ],
};
const PERCH_TABBY_B: ActorSpriteFrame = {
  palette: PERCH_TABBY_PAL,
  selout: { topLit: 0x877460, sideMid: 0x3d332f, botDark: 0x1c1718 },
  rows: [
    '...h....h.................',
    '..hlh..hlh................',
    '..hlmhhlmh..hhhhhh........',
    '.hlmllmlmhhhlmsmslh.......',
    '.hlmkkmmmllmmmsmsmmh......',
    '.lmwwmmmmmllmmmsmmmlh.....',
    '..cwwwmmmllssmmlsmmld.....',
    '...ddmmmmllsmmmlsmmld.....',
    '..dwwwdddmmmmmmmdddld.....',
    '..cwwccddddddddddddsd.....',
    '....................ms....',
    '.....................lm...',
    '.....................ms...',
    '....................lm....',
    '....................ds....',
  ],
};

/** 5. 低头干饭的小黑猫（头轻点） */
const EAT_BLACK_PAL: Record<string, number> = {
  r: 0x5c5873,
  h: 0x3b384d,
  m: 0x22202e,
  d: 0x14131c,
  g: 0xf2c852,
  b: 0x96a6ad,
  f: 0x8a5632,
};
const EAT_BLACK_A: ActorSpriteFrame = {
  palette: EAT_BLACK_PAL,
  selout: { topLit: 0x625d78, sideMid: 0x1b1924, botDark: 0x0e0d12 },
  rows: [
    '...............rr.........',
    '.............rrhhhr.......',
    '............rhhmmmmhr.....',
    '...........rhmmmmmmmmr....',
    '......r..r.rhmmmmmmmmmhr..',
    '.....rhrhhrrmmmmmmmmmmmhr.',
    '.....rhmmhrmmmmmmmmmmmmmhr',
    '.....rmgmmrmmmmmmmmmmmmmr.',
    '.....rmmmmdmmmmmmmmmmmmd..',
    '..ff..dmmmddmmmmmmmmmdd...',
    '.bfffb.dmmddmmmmmmmddd....',
    '..bbbb..dd..dddd..ddd.....',
  ],
};
const EAT_BLACK_B: ActorSpriteFrame = {
  palette: EAT_BLACK_PAL,
  selout: { topLit: 0x625d78, sideMid: 0x1b1924, botDark: 0x0e0d12 },
  rows: [
    '...............rr.........',
    '.............rrhhhr.......',
    '............rhhmmmmhr.....',
    '...........rhmmmmmmmmr....',
    '...........rhmmmmmmmmmhr..',
    '.....r..r..rmmmmmmmmmmmhr.',
    '....rhrhhr.rmmmmmmmmmmmmhr',
    '....rhmmhhrmmmmmmmmmmmmmr.',
    '....rmmmmmdmmmmmmmmmmmmd..',
    '..ff.dmmmmddmmmmmmmmmdd...',
    '.bfffbdmmmddmmmmmmmddd....',
    '..bbbb..dd..dddd..ddd.....',
  ],
};

/* ========================================================================== */
/* HANDCRAFTED RURAL SUNSET DOG ANIMAL FRAMES                                 */
/* ========================================================================== */

/** 6. 乡道打盹大黄（水平伸吻枕爪 + 呼吸背脊 + 拍尾） */
const YELLOW_DOZE_PAL: Record<string, number> = {
  r: 0xfae196,
  h: 0xebb965,
  m: 0xcf8e42,
  d: 0x9e5f27,
  s: 0x66371c,
  e: 0x8a5023,
  w: 0xf5e5c6,
  c: 0xd4ba92,
  n: 0x1c1514,
  x: 0xfff8e6,
};
const YELLOW_DOZE_A: ActorSpriteFrame = {
  palette: YELLOW_DOZE_PAL,
  selout: { topLit: 0xb87534, sideMid: 0x6b3d20, botDark: 0x3b2016 },
  rows: [
    '.........rrrrr........................',
    '.......rrhhhhhhr......................',
    '......rhhmmmeemhrrrrrrr...............',
    '....rrhhmmmeeeemhhhhhhhhhrr...........',
    '..rxnhhmmwneeeemhhhmmmmmhhhhr.........',
    '.nnnwwwwwwmeeeemmmmmmmmmmmhhhr........',
    '..nnwwwwwwmeeeemmmmmmmmmmmmmhhr....hr.',
    '...cwwwwwcddeemmmmmmmmddmmmmmhr..hhmw.',
    '..dwwwwccddmmmmmmmmmmddmmmmmmmmdhmmm..',
    '.dwwwwwwccddmmmmmmmmmdmmmmmddmmddmm...',
    '.cwwcwwwccsdddddddddddddddddddssdd....',
  ],
};
const YELLOW_DOZE_B: ActorSpriteFrame = {
  palette: YELLOW_DOZE_PAL,
  selout: { topLit: 0xb87534, sideMid: 0x6b3d20, botDark: 0x3b2016 },
  rows: [
    '.........rrrrr........................',
    '.......rrhhhhhhrrrrrrrr...............',
    '......rhhmmmeemhhhhhhhhhhrr...........',
    '....rrhhmmmeeeemhhhmmmmmhhhhr.....hw..',
    '..rxnhhmmwneeeemmmmmmmmmmmhhhr...hhm..',
    '.nnnwwwwwwmeeeemmmmmmmmmmmmmhhr.hmm...',
    '..nnwwwwwwmeeeemmmmmmmmmmmmmmmhrmm....',
    '...cwwwwwcddeemmmmmmmmddmmmmmmhmd.....',
    '..dwwwwccddmmmmmmmmmmddmmmmmmmmmd.....',
    '.dwwwwwwccddmmmmmmmmmdmmmmmddmmdd.....',
    '.cwwcwwwccsdddddddddddddddddddssd.....',
  ],
};

/** 7. 乡道欢快慢跑的小黄土狗（2 帧奔跑步态 + 翘尾） */
const RURAL_TROT_PAL: Record<string, number> = {
  r: 0xfce39c,
  h: 0xebb763,
  m: 0xc9883e,
  d: 0x945824,
  w: 0xf7ead0,
  n: 0x1c1514,
  p: 0xe38484,
};
const RURAL_TROT_A: ActorSpriteFrame = {
  palette: RURAL_TROT_PAL,
  selout: { topLit: 0xb87534, sideMid: 0x663a1e, botDark: 0x331c12 },
  rows: [
    '.......................r..r.....',
    '.rw...................rhhrh.....',
    '..rm..................rhhhh.....',
    '..rmh................rhmmnhr....',
    '...rmh....rrrrrrrr...rhmmmmmhn..',
    '...rmmhhhhhhhhhhhhhhhmmmmwwwmn..',
    '....rmmmmmmmmmmmmmmmmmmmwwppw...',
    '....hmmmmmmmmmmmmmmmmmmmwww.....',
    '.....dmmmmmmmmmmmmmmmmmwww......',
    '.....dmmmddddddddddmmmdww.......',
    '....dmmd............dmmd........',
    '...dmmd..............dmd........',
    '..dwwd................dww.......',
  ],
};
const RURAL_TROT_B: ActorSpriteFrame = {
  palette: RURAL_TROT_PAL,
  selout: { topLit: 0xb87534, sideMid: 0x663a1e, botDark: 0x331c12 },
  rows: [
    '.......................r..r.....',
    '..rw..................rhhrh.....',
    '...rm.................rhhhh.....',
    '...rmh...............rhmmnhr....',
    '...rmh....rrrrrrrr...rhmmmmmhn..',
    '...rmmhhhhhhhhhhhhhhhmmmmwwwmn..',
    '....rmmmmmmmmmmmmmmmmmmmwwppw...',
    '....hmmmmmmmmmmmmmmmmmmmwww.....',
    '.....dmmmmmmmmmmmmmmmmmwww......',
    '.....dmmmddddddddddmmmdww.......',
    '......dmmd........dmmd..........',
    '.......dmd........dmd...........',
    '.......dww........dww...........',
  ],
};

/** 8. 村口四眼铁包金（挺拔立身 + 吐舌摇尾 2 帧） */
const GUARD_BT_PAL: Record<string, number> = {
  r: 0x736163,
  h: 0x45404d,
  b: 0x222029,
  s: 0x131117,
  l: 0xf7bd6a,
  t: 0xd4883d,
  d: 0x9c5a22,
  p: 0xe08084,
  x: 0xfff8e6,
};
const GUARD_BT_A: ActorSpriteFrame = {
  palette: GUARD_BT_PAL,
  selout: { topLit: 0x6b585c, sideMid: 0x26222c, botDark: 0x121016 },
  rows: [
    '................r...r.........',
    '...............rhr.rhr........',
    '.h.............rtbhrbt........',
    '.hb...........rbbllbbll.......',
    '.hb...........rbbbxbbxbh......',
    '..bb..........rbbttttbbtxs....',
    '..bbh..rrrrrrrbbbtttttppps....',
    '...bbhhhhhhhhhbbbbttttppp.....',
    '...hbbbbbbbbbbbbbbbttt........',
    '...rbbbbbbbbbbbbbbbbttd.......',
    '....rbbbssbbbbbbbbbttd........',
    '....rbbbssbssssssbtdd.........',
    '....sbddsb.......sbtd.........',
    '.....stttd.......sdtd.........',
    '....dttdd........sdttd........',
    '....lltl.........dlltl........',
  ],
};
const GUARD_BT_B: ActorSpriteFrame = {
  palette: GUARD_BT_PAL,
  selout: { topLit: 0x6b585c, sideMid: 0x26222c, botDark: 0x121016 },
  rows: [
    '................r...r.........',
    '...............rhr.rhr........',
    '..h............rtbhrbt........',
    '..hb..........rbbllbbll.......',
    '..hb..........rbbbxbbxbh......',
    '..bb..........rbbttttbbtxs....',
    '...bb..rrrrrrrbbbttttttdds....',
    '...bbhhhhhhhhhbbbbtttt........',
    '...hbbbbbbbbbbbbbbbttt........',
    '...rbbbbbbbbbbbbbbbbttd.......',
    '....rbbbssbbbbbbbbbttd........',
    '....rbbbssbssssssbtdd.........',
    '....sbddsb.......sbtd.........',
    '.....stttd.......sdtd.........',
    '....dttdd........sdttd........',
    '....lltl.........dlltl........',
  ],
};

/** 9. 蹦跳追蝶花斑小串串（2 帧腾跃） */
const PUPPY_PAL: Record<string, number> = {
  r: 0xfcf2dc,
  w: 0xf0e0c4,
  c: 0xd4be9b,
  h: 0xd9b584,
  m: 0xba9160,
  d: 0x8f6940,
  p: 0x66452d,
  n: 0x1c1514,
  k: 0xe38484,
  x: 0xffffff,
};
const PUPPY_A: ActorSpriteFrame = {
  palette: PUPPY_PAL,
  selout: { topLit: 0x997349, sideMid: 0x523826, botDark: 0x2b1b14 },
  rows: [
    '...........p.............',
    '..........pph..hh........',
    '.........pphrrhddp.......',
    '.w......phmmppnxnwwr.....',
    '..m.....hmmmppnnwwwxn....',
    '..mm..rrhmmmmmppwwwkww...',
    '...mhhmmmmppphmmwwwwwc...',
    '...hmmmmmmpppphmmwwwwr...',
    '...dmmmmmmppphmmmmwwwr...',
    '....dmmddddmmmddmd.cc....',
    '...dmd.........dmd.......',
    '..dwwd.........cww.......',
  ],
};
const PUPPY_B: ActorSpriteFrame = {
  palette: PUPPY_PAL,
  selout: { topLit: 0x997349, sideMid: 0x523826, botDark: 0x2b1b14 },
  rows: [
    '............p............',
    '...........pph..hh.......',
    '..........pphrrhddp......',
    '..w......phmmppnxnwwr....',
    '..m......hmmmppnnwwwxn...',
    '...m..rrhmmmmmppwwwkww...',
    '...mhhmmmmppphmmwwwwwcww.',
    '...hmmmmmmpppphmmwwwwwww.',
    '....dmmmmmppphmmmmwwcc...',
    '...dmmmddddmmmddcc.......',
    '..dmd....................',
    '.dwwd....................',
  ],
};

/** 10. 草垛旁小土白狗（耳尖轻动） */
const HAY_WHITE_PAL: Record<string, number> = {
  r: 0xfff8eb,
  w: 0xf0e5d1,
  c: 0xd1c1a7,
  d: 0xa6947b,
  e: 0xc29e74,
  n: 0x1c1514,
};
const HAY_WHITE_A: ActorSpriteFrame = {
  palette: HAY_WHITE_PAL,
  selout: { topLit: 0xb8a48c, sideMid: 0x6b5c4d, botDark: 0x3b3029 },
  rows: [
    '....ee..ee................',
    '...ewwrrwwe...............',
    '...ewnwwnwe...rrrrrr......',
    '..rwwwwwwwe.rrwwwwwwrr....',
    '..nwwwwwwwrrwwwwwwwwwwr...',
    '...cwwwwwwwwwwwwwwwwwwwc..',
    '...ccwwwwwwwwwwwwwwwwwcc..',
    '....ddddccwwwwwwwwccdddd..',
  ],
};
const HAY_WHITE_B: ActorSpriteFrame = {
  palette: HAY_WHITE_PAL,
  selout: { topLit: 0xb8a48c, sideMid: 0x6b5c4d, botDark: 0x3b3029 },
  rows: [
    '....ee....................',
    '...ewwrrwee...............',
    '...ewnwwnwe...rrrrrr......',
    '..rwwwwwwwe.rrwwwwwwrr....',
    '..nwwwwwwwrrwwwwwwwwwwr...',
    '...cwwwwwwwwwwwwwwwwwwwc..',
    '...ccwwwwwwwwwwwwwwwwwcc..',
    '....ddddccwwwwwwwwccdddd..',
  ],
};

export interface ParallaxActorCache {
  theme: ParallaxTheme;
  frames: Record<string, HTMLCanvasElement | null>;
}

const FRAME_BANK: Record<string, ActorSpriteFrame> = {
  orangeWalkA: ORANGE_WALK_A,
  orangeWalkB: ORANGE_WALK_B,
  calicoSleepA: CALICO_SLEEP_A,
  calicoSleepB: CALICO_SLEEP_B,
  cowSitA: COW_SIT_A,
  cowSitB: COW_SIT_B,
  perchTabbyA: PERCH_TABBY_A,
  perchTabbyB: PERCH_TABBY_B,
  eatBlackA: EAT_BLACK_A,
  eatBlackB: EAT_BLACK_B,
  yellowDozeA: YELLOW_DOZE_A,
  yellowDozeB: YELLOW_DOZE_B,
  ruralTrotA: RURAL_TROT_A,
  ruralTrotB: RURAL_TROT_B,
  guardBtA: GUARD_BT_A,
  guardBtB: GUARD_BT_B,
  puppyA: PUPPY_A,
  puppyB: PUPPY_B,
  hayWhiteA: HAY_WHITE_A,
  hayWhiteB: HAY_WHITE_B,
};

export function createActorCache(theme: ParallaxTheme): ParallaxActorCache {
  const keys =
    theme === 'cat-box'
      ? [
          'orangeWalkA',
          'orangeWalkB',
          'calicoSleepA',
          'calicoSleepB',
          'cowSitA',
          'cowSitB',
          'perchTabbyA',
          'perchTabbyB',
          'eatBlackA',
          'eatBlackB',
        ]
      : [
          'yellowDozeA',
          'yellowDozeB',
          'ruralTrotA',
          'ruralTrotB',
          'guardBtA',
          'guardBtB',
          'puppyA',
          'puppyB',
          'hayWhiteA',
          'hayWhiteB',
        ];
  const frames: Record<string, HTMLCanvasElement | null> = {};
  for (const key of keys) {
    frames[key] = renderSpriteFrameToCanvas(FRAME_BANK[key]);
  }
  return { theme, frames };
}

function blitActor(
  ctx: CanvasRenderingContext2D,
  cache: ParallaxActorCache | undefined,
  key: string,
  worldX: number,
  worldY: number,
  layerOffsetX: number,
  layerOffsetY: number,
  tileW: number,
  scale: number,
  cw: number,
  flipX = false,
): void {
  const frame = FRAME_BANK[key];
  const off = cache?.frames[key] ?? null;
  const spriteW = (frame.rows[0].length + 2) * scale;
  const spriteH = (frame.rows.length + 2) * scale;
  const relX = (((worldX - layerOffsetX) % tileW) + tileW) % tileW;
  const tileScreenW = tileW * scale;

  for (let base = relX * scale - tileScreenW; base < cw + spriteW; base += tileScreenW) {
    if (base + spriteW < 0 || base > cw) continue;
    const dx = Math.round(base);
    const dy = Math.round((worldY + layerOffsetY) * scale);
    if (off && typeof ctx.drawImage === 'function') {
      if (flipX) {
        ctx.save();
        ctx.translate(dx + Math.ceil(spriteW), dy);
        ctx.scale(-1, 1);
        ctx.drawImage(off, 0, 0, Math.ceil(spriteW), Math.ceil(spriteH));
        ctx.restore();
      } else {
        ctx.drawImage(off, dx, dy, Math.ceil(spriteW), Math.ceil(spriteH));
      }
    } else {
      drawFrameDirect(ctx, frame, dx, dy, scale, flipX);
    }
  }
}

/**
 * Draw all live animated animals for the given parallax depth band (`mid` or `near`).
 * Keeps animals positioned cleanly above the bottom-left HUD card so every cat & dog shines!
 */
export function drawParallaxActors(
  ctx: CanvasRenderingContext2D,
  opts: {
    theme: ParallaxTheme;
    band: 'mid' | 'near';
    cache?: ParallaxActorCache;
    layerOffsetX: number;
    layerOffsetY: number;
    tileW: number;
    scale: number;
    cw: number;
    elapsedMs: number;
  },
): void {
  const { theme, band, cache, layerOffsetX, layerOffsetY, tileW, scale, cw, elapsedMs } = opts;

  if (theme === 'cat-box') {
    if (band === 'mid') {
      // 空调外机顶上的狸花母猫（精准落在 3 台老楼外机顶面 y = acY - 10，环纹尾垂过外机侧边！）
      const momKey = elapsedMs % 3600 > 3350 ? 'perchTabbyB' : 'perchTabbyA';
      blitActor(ctx, cache, momKey, 138, 176, layerOffsetX, layerOffsetY, tileW, scale, cw, false);
      blitActor(ctx, cache, momKey, 318, 186, layerOffsetX, layerOffsetY, tileW, scale, cw, true);
      blitActor(ctx, cache, momKey, 492, 168, layerOffsetX, layerOffsetY, tileW, scale, cw, false);
      return;
    }

    // Near band (`speedX = 0.85`): 墙头漫步双橘猫、望月奶牛猫、灯下三花睡猫、纸箱旁干饭小黑猫！
    // 1) 墙头悠闲漫步的大橘猫（2 只相隔半幅无缝巡游，随时能在左侧视窗看见漫步猫咪）
    const walkKey = Math.floor(elapsedMs / 320) % 2 === 0 ? 'orangeWalkA' : 'orangeWalkB';
    const walkX1 = (72 + elapsedMs * 0.014) % tileW;
    const walkX2 = (456 + elapsedMs * 0.014) % tileW;
    blitActor(ctx, cache, walkKey, walkX1, 206, layerOffsetX, layerOffsetY, tileW, scale, cw, false);
    blitActor(ctx, cache, walkKey, walkX2, 206, layerOffsetX, layerOffsetY, tileW, scale, cw, false);

    // 2) 墙头望月奶牛猫（精准落于砖墙顶沿 y = 220）
    const cowKey = elapsedMs % 3200 > 2960 ? 'cowSitB' : 'cowSitA';
    blitActor(ctx, cache, cowKey, 336, 204, layerOffsetX, layerOffsetY, tileW, scale, cw, false);
    blitActor(ctx, cache, cowKey, 668, 204, layerOffsetX, layerOffsetY, tileW, scale, cw, true);

    // 3) 路灯与小店暖光下盘卷打盹的三花猫（避开树干，舒展趴在石板人行道上）
    const calicoKey = Math.sin(elapsedMs / 950) > 0.15 ? 'calicoSleepB' : 'calicoSleepA';
    blitActor(ctx, cache, calicoKey, 212, 255, layerOffsetX, layerOffsetY, tileW, scale, cw, false);
    blitActor(ctx, cache, calicoKey, 608, 255, layerOffsetX, layerOffsetY, tileW, scale, cw, true);

    // 4) 墙根纸箱与食盆旁低头干饭的小黑猫（精准落于纸箱旁路面）
    const eatKey = Math.floor(elapsedMs / 480) % 2 === 0 ? 'eatBlackA' : 'eatBlackB';
    blitActor(ctx, cache, eatKey, 452, 253, layerOffsetX, layerOffsetY, tileW, scale, cw, false);
    blitActor(ctx, cache, eatKey, 108, 253, layerOffsetX, layerOffsetY, tileW, scale, cw, true);
    return;
  }

  // `rural-dogs` theme
  if (band === 'mid') {
    // 远空归巢暮鸟剪影（3 只一组随晚霞缓飞）
    const px = Math.max(1, Math.round(scale));
    ctx.fillStyle = '#3b2b38';
    for (let b = 0; b < 5; b += 1) {
      const bxWorld = (140 + b * 115 + elapsedMs * 0.018) % tileW;
      const relX = (((bxWorld - layerOffsetX) % tileW) + tileW) % tileW;
      const wingUp = Math.floor(elapsedMs / 210 + b) % 2 === 0;
      const sy = Math.round((78 + (b % 3) * 14 + Math.sin(elapsedMs / 600 + b) * 3 + layerOffsetY) * scale);
      const sx = Math.round(relX * scale);
      if (sx >= 0 && sx < cw) {
        ctx.fillRect(sx, sy, px * 2, px);
        ctx.fillRect(sx - px * 2, sy + (wingUp ? -px : px), px * 2, px);
        ctx.fillRect(sx + px * 2, sy + (wingUp ? -px : px), px * 2, px);
      }
    }

    // 草垛旁晒夕阳的小白狗
    const whiteKey = elapsedMs % 2800 > 2580 ? 'hayWhiteB' : 'hayWhiteA';
    blitActor(ctx, cache, whiteKey, 152, 214, layerOffsetX, layerOffsetY, tileW, scale, cw, false);
    blitActor(ctx, cache, whiteKey, 542, 212, layerOffsetX, layerOffsetY, tileW, scale, cw, true);
    return;
  }

  // Near road band (`speedX = 0.86`): 大黄、四眼铁包金、欢快慢跑土狗、蹦跳追蝶花斑小串串！
  const dozeKey = Math.sin(elapsedMs / 920) > 0.2 ? 'yellowDozeB' : 'yellowDozeA';
  blitActor(ctx, cache, dozeKey, 86, 244, layerOffsetX, layerOffsetY, tileW, scale, cw, false);

  const guardKey = Math.sin(elapsedMs / 260) > 0 ? 'guardBtA' : 'guardBtB';
  blitActor(ctx, cache, guardKey, 232, 236, layerOffsetX, layerOffsetY, tileW, scale, cw, false);
  blitActor(ctx, cache, guardKey, 616, 236, layerOffsetX, layerOffsetY, tileW, scale, cw, true);

  // 欢快慢跑的小黄狗沿水泥路向前奔跑
  const trotKey = Math.floor(elapsedMs / 200) % 2 === 0 ? 'ruralTrotA' : 'ruralTrotB';
  const trotX = (420 + elapsedMs * 0.028) % tileW;
  blitActor(ctx, cache, trotKey, trotX, 242, layerOffsetX, layerOffsetY, tileW, scale, cw, false);

  // 蹦跳追白蝴蝶的花斑小串串 + 前上方翩跹白蝴蝶
  const hopPhase = (elapsedMs % 680) / 680;
  const hopAir = Math.sin(hopPhase * Math.PI);
  const puppyKey = hopAir > 0.42 ? 'puppyB' : 'puppyA';
  const puppyX = 324 + Math.sin(elapsedMs / 820) * 8;
  const puppyY = 243 - Math.round(hopAir * 5);
  blitActor(ctx, cache, puppyKey, puppyX, puppyY, layerOffsetX, layerOffsetY, tileW, scale, cw, false);

  // 小白蝴蝶伴飞在串串前上方
  const bfWorldX = puppyX + 26 + Math.sin(elapsedMs / 360) * 5;
  const bfRelX = (((bfWorldX - layerOffsetX) % tileW) + tileW) % tileW;
  const bfY = Math.round((puppyY - 9 + Math.cos(elapsedMs / 280) * 3 + layerOffsetY) * scale);
  const px = Math.max(1, Math.round(scale));
  const wingOpen = Math.floor(elapsedMs / 95) % 2 === 0;
  for (let base = bfRelX * scale - tileW * scale; base < cw + 20; base += tileW * scale) {
    if (base < -10 || base > cw + 10) continue;
    const bx = Math.round(base);
    ctx.fillStyle = '#fffdf5';
    if (wingOpen) {
      ctx.fillRect(bx - px * 2, bfY - px, px * 2, px * 2);
      ctx.fillRect(bx + px, bfY - px, px * 2, px * 2);
    } else {
      ctx.fillRect(bx - px, bfY - px * 2, px * 2, px * 2);
    }
    ctx.fillStyle = '#453833';
    ctx.fillRect(bx, bfY, px, px);
  }
}
