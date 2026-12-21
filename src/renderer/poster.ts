import type { LifeArchive, MonthRecord } from '../types';
import { BREED_MAP } from '../data/breeds';
import { ENDING_LABELS, TEXTURE_MAP } from '../data/meta';
import { defaultLook } from './look';
import { drawPet, PET_GRID } from './pixel';

/**
 * 客户端离屏 Canvas 海报生成：4:5 / 9:16，四款模板。
 * 全部离线渲染，可一键导出 PNG。
 */

export type PosterKind = 'archive' | 'litter' | 'names' | 'memories';
export type PosterRatio = '4:5' | '9:16';

export const POSTER_TEMPLATES: { id: PosterKind; name: string; description: string }[] = [
  { id: 'archive', name: '生命档案卡', description: '品种、城市、存活月数与生命纹理。' },
  { id: 'litter', name: '同窝对比卡', description: '同窝四只幼崽各自被写下的结局。' },
  { id: 'names', name: '名字账本卡', description: '这一生被人类叫过的每一个称呼。' },
  { id: 'memories', name: '四格回忆卡', description: '几个值得被记住的瞬间。' },
];

const BG = '#0D1117';
const CARD = '#161B22';
const LINE = '#262C36';
const FG = '#E6EDF3';
const MUTED = '#8B949E';
const FOOT = '#6E7681';
const AMBER = '#E87A5D';
const GOLD = '#E9B872';

const SERIF = '"Noto Serif SC", "Songti SC", "Source Han Serif SC", serif';
const MONO = 'ui-monospace, "SFMono-Regular", Consolas, monospace';

function moodHex(mood: number): string {
  if (mood >= 80) return '#E9B872';
  if (mood >= 60) return '#C9A227';
  if (mood >= 40) return '#8B7A6B';
  if (mood >= 20) return '#5A6572';
  return '#3A3F47';
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 6,
): number {
  const chars = Array.from(text);
  let line = '';
  let lines = 0;
  let cursorY = y;
  for (const char of chars) {
    const test = line + char;
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      ctx.fillText(line, x, cursorY);
      cursorY += lineHeight;
      lines += 1;
      line = char;
      if (lines >= maxLines - 1) break;
    } else {
      line = test;
    }
  }
  if (line.length > 0) {
    ctx.fillText(line, x, cursorY);
    cursorY += lineHeight;
  }
  return cursorY;
}

function drawChrome(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  subtitle: string,
  archive: LifeArchive,
): void {
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, width, height);

  const margin = 56;
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  roundRect(ctx, margin, margin, width - margin * 2, height - margin * 2, 26);
  ctx.stroke();

  ctx.fillStyle = CARD;
  roundRect(ctx, margin, margin, width - margin * 2, height - margin * 2, 26);
  ctx.fill();

  // 标题
  ctx.textAlign = 'left';
  ctx.fillStyle = FG;
  ctx.font = `600 54px ${SERIF}`;
  ctx.fillText('人间曾叫我', margin + 48, margin + 96);
  ctx.fillStyle = FOOT;
  ctx.font = `400 22px ${MONO}`;
  ctx.fillText('THE NAMES YOU GAVE ME', margin + 48, margin + 130);

  ctx.textAlign = 'right';
  ctx.fillStyle = AMBER;
  ctx.font = `500 26px ${SERIF}`;
  ctx.fillText(subtitle, width - margin - 48, margin + 92);
  ctx.fillStyle = FOOT;
  ctx.font = `400 20px ${MONO}`;
  ctx.fillText(`NO.${archive.id.slice(-6).toUpperCase()}`, width - margin - 48, margin + 122);

  // 底部
  ctx.textAlign = 'left';
  ctx.fillStyle = FOOT;
  ctx.font = `400 20px ${MONO}`;
  ctx.fillText(`${archive.provinceName} · ${archive.city} · ${archive.bornAt} — ${archive.diedAt}`, margin + 48, height - margin - 34);
  ctx.textAlign = 'right';
  ctx.fillText('THE NAMES YOU GAVE ME', width - margin - 48, height - margin - 34);
}

function drawPetArt(
  ctx: CanvasRenderingContext2D,
  archive: LifeArchive,
  centerX: number,
  topY: number,
  scale: number,
): void {
  const breed = BREED_MAP[archive.breedId];
  if (!breed) return;
  const petScale = Math.max(1, Math.round((24 * scale) / PET_GRID));
  const size = PET_GRID * petScale;
  ctx.save();
  roundRect(ctx, centerX - size / 2 - 18, topY - 12, size + 36, size + 28, 20);
  ctx.fillStyle = 'rgba(233, 184, 114, 0.06)';
  ctx.fill();
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.translate(centerX - size / 2, topY);
  drawPet(ctx, breed, {
    scale: petScale,
    look: defaultLook(archive.endingType),
  });
  ctx.restore();
}

interface MonthGridOptions {
  x: number;
  y: number;
  width: number;
  months: MonthRecord[];
  cell?: number;
  gap?: number;
}

function drawMonthGrid(ctx: CanvasRenderingContext2D, options: MonthGridOptions): number {
  const cell = options.cell ?? 15;
  const gap = options.gap ?? 5;
  const cols = Math.max(1, Math.floor((options.width + gap) / (cell + gap)));
  const rows = Math.ceil(Math.max(options.months.length, 1) / cols);
  options.months.forEach((month, index) => {
    const row = Math.floor(index / cols);
    const col = index % cols;
    const x = options.x + col * (cell + gap);
    const y = options.y + row * (cell + gap);
    ctx.fillStyle = month.phase === 'indoor' ? '#3A3325' : moodHex(month.mood);
    ctx.fillRect(x, y, cell, cell);
    if (month.phase === 'indoor') {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
    }
  });
  return options.y + rows * (cell + gap);
}

function drawArchivePoster(ctx: CanvasRenderingContext2D, width: number, height: number, archive: LifeArchive): void {
  drawChrome(ctx, width, height, '生命档案卡', archive);
  const margin = 56;
  const left = margin + 48;
  const contentWidth = width - margin * 2 - 96;

  drawPetArt(ctx, archive, width - margin - 190, margin + 190, 5);

  ctx.textAlign = 'left';
  ctx.fillStyle = FG;
  ctx.font = `600 40px ${SERIF}`;
  ctx.fillText(archive.trueName ? `「${archive.trueName}」` : archive.breedName, left, margin + 230);

  ctx.fillStyle = MUTED;
  ctx.font = `400 24px ${SERIF}`;
  ctx.fillText(`${archive.breedName} · ${archive.urban === 'metro-core' ? '核心城区' : archive.urban === 'suburban-old' ? '城郊老区' : archive.urban === 'county-town' ? '县城集镇' : '乡村田野'}`, left, margin + 268);

  const ending = ENDING_LABELS[archive.endingType] ?? { name: archive.endingType, description: '' };
  ctx.fillStyle = AMBER;
  ctx.font = `500 26px ${SERIF}`;
  ctx.fillText(`结局 · ${ending.name}`, left, margin + 318);

  ctx.fillStyle = MUTED;
  ctx.font = `400 22px ${SERIF}`;
  wrapText(ctx, archive.cause, left, margin + 352, contentWidth * 0.62, 32, 2);

  // 关键数据
  const statsY = margin + 420;
  const items = [
    { label: '存活月数', value: `${archive.survivedMonths} 个月` },
    { label: '野外均寿', value: `${archive.avgWildLifeMonths} 个月` },
    { label: '人类给过的名字', value: `${new Set(archive.names.map((n) => n.name)).size} 个` },
  ];
  items.forEach((item, index) => {
    const x = left + index * (contentWidth / 3);
    ctx.fillStyle = FOOT;
    ctx.font = `400 18px ${MONO}`;
    ctx.fillText(item.label, x, statsY);
    ctx.fillStyle = FG;
    ctx.font = `600 32px ${SERIF}`;
    ctx.fillText(item.value, x, statsY + 40);
  });

  // 生命网格
  const gridY = statsY + 100;
  ctx.fillStyle = FOOT;
  ctx.font = `400 18px ${MONO}`;
  ctx.fillText('生命网格 · 每一格是一个月', left, gridY - 16);
  const nextY = drawMonthGrid(ctx, {
    x: left,
    y: gridY,
    width: contentWidth,
    months: archive.months,
    cell: 15,
    gap: 5,
  });

  // 生命纹理
  const texture = TEXTURE_MAP[archive.texture];
  ctx.fillStyle = archive.hex;
  ctx.fillRect(left, nextY + 12, 40, 40);
  ctx.strokeStyle = LINE;
  ctx.strokeRect(left + 0.5, nextY + 12.5, 39, 39);
  ctx.fillStyle = MUTED;
  ctx.font = `500 24px ${SERIF}`;
  ctx.fillText(texture ? texture.name : '未命名', left + 60, nextY + 42);

  ctx.fillStyle = FOOT;
  ctx.font = `400 17px ${MONO}`;
  ctx.fillText(`TEXTURE · ${archive.texture.toUpperCase()} · ${archive.hex.toUpperCase()}`, left, nextY + 76);

  // 墓志铭
  ctx.fillStyle = GOLD;
  ctx.font = `400 26px ${SERIF}`;
  wrapText(ctx, archive.epitaph, left, height - margin - 150, contentWidth, 38, 2);
}

function drawLitterPoster(ctx: CanvasRenderingContext2D, width: number, height: number, archive: LifeArchive): void {
  drawChrome(ctx, width, height, '同窝对比卡', archive);
  const margin = 56;
  const left = margin + 48;
  const contentWidth = width - margin * 2 - 96;

  ctx.textAlign = 'left';
  ctx.fillStyle = FG;
  ctx.font = `600 36px ${SERIF}`;
  ctx.fillText('同一窝睁眼的四只', left, margin + 210);
  ctx.fillStyle = MUTED;
  ctx.font = `400 21px ${SERIF}`;
  ctx.fillText('它们后来被命运分到了不同的街上。', left, margin + 246);

  const cards = [
    {
      title: archive.trueName ? `你 · ${archive.trueName}` : '你',
      fate: `${archive.city} · ${archive.survivedMonths} 个月 · ${(ENDING_LABELS[archive.endingType] ?? { name: '' }).name}`,
      body: archive.epitaph,
      highlight: true,
    },
    ...archive.siblings.map((sib) => ({
      title: sib.mark,
      fate: `${sib.fateType === 'indoor' ? '进入家庭' : sib.fateType === 'stray' ? '留在街头' : sib.fateType === 'lost' ? '不知去向' : '没有活下来'} · ${sib.survivedMonths} 个月`,
      body: sib.fate,
      highlight: false,
    })),
  ];

  const startY = margin + 300;
  const cardH = (height - startY - margin - 80) / cards.length - 14;
  cards.forEach((card, index) => {
    const y = startY + index * (cardH + 14);
    roundRect(ctx, left, y, contentWidth, cardH, 16);
    ctx.fillStyle = card.highlight ? 'rgba(233, 184, 114, 0.08)' : 'rgba(255, 255, 255, 0.02)';
    ctx.fill();
    ctx.strokeStyle = card.highlight ? 'rgba(233, 184, 114, 0.4)' : LINE;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = card.highlight ? GOLD : FG;
    ctx.font = `600 27px ${SERIF}`;
    ctx.fillText(card.title, left + 26, y + 40);
    ctx.fillStyle = FOOT;
    ctx.font = `400 17px ${MONO}`;
    ctx.fillText(card.fate, left + 26, y + 68);
    ctx.fillStyle = MUTED;
    ctx.font = `400 20px ${SERIF}`;
    wrapText(ctx, card.body, left + 26, y + 100, contentWidth - 52, 28, 2);
  });
}

function drawNamesPoster(ctx: CanvasRenderingContext2D, width: number, height: number, archive: LifeArchive): void {
  drawChrome(ctx, width, height, '名字账本卡', archive);
  const margin = 56;
  const left = margin + 48;
  const contentWidth = width - margin * 2 - 96;

  ctx.textAlign = 'left';
  ctx.fillStyle = FG;
  ctx.font = `600 38px ${SERIF}`;
  ctx.fillText(`一生中，有人这样叫过它`, left, margin + 214);
  ctx.fillStyle = MUTED;
  ctx.font = `400 21px ${SERIF}`;
  ctx.fillText(`${archive.names.length} 次呼唤 · 来自 ${new Set(archive.names.map((n) => n.giver)).size} 个不同的人`, left, margin + 250);

  const entries = archive.names.slice(-7);
  if (entries.length === 0) {
    ctx.fillStyle = FOOT;
    ctx.font = `400 24px ${MONO}`;
    ctx.fillText('没有一个名字被留下。', left, margin + 330);
  }

  const startY = margin + 300;
  const step = Math.min(150, (height - startY - margin - 110) / Math.max(entries.length, 1));
  entries.forEach((entry, index) => {
    const y = startY + index * step;
    ctx.fillStyle = entry.isTrueName ? GOLD : FG;
    ctx.font = `600 ${entry.isTrueName ? 46 : 38}px ${SERIF}`;
    ctx.fillText(`「${entry.name}」`, left, y);

    ctx.fillStyle = FOOT;
    ctx.font = `400 18px ${MONO}`;
    ctx.fillText(`${entry.giver} · ${entry.city} · ${entry.ageMonths} 月龄 · ${entry.year}.${entry.month}`, left, y + 28);

    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, y + 48);
    ctx.lineTo(left + contentWidth, y + 48);
    ctx.stroke();
  });

  ctx.fillStyle = GOLD;
  ctx.font = `400 24px ${SERIF}`;
  wrapText(ctx, archive.epitaph, left, height - margin - 130, contentWidth, 36, 2);
}

function drawMemoriesPoster(ctx: CanvasRenderingContext2D, width: number, height: number, archive: LifeArchive): void {
  drawChrome(ctx, width, height, '四格回忆卡', archive);
  const margin = 56;
  const left = margin + 48;
  const contentWidth = width - margin * 2 - 96;

  ctx.textAlign = 'left';
  ctx.fillStyle = FG;
  ctx.font = `600 36px ${SERIF}`;
  ctx.fillText('它记得的几个瞬间', left, margin + 210);

  const highlights = archive.highlights.slice(0, 4);
  const startY = margin + 260;
  const cellH = (height - startY - margin - 110) / Math.max(highlights.length, 1) - 10;
  highlights.forEach((text, index) => {
    const y = startY + index * (cellH + 10);
    roundRect(ctx, left, y, contentWidth, cellH, 14);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
    ctx.fill();
    ctx.strokeStyle = LINE;
    ctx.stroke();

    ctx.fillStyle = index === 0 ? GOLD : AMBER;
    ctx.font = `500 18px ${MONO}`;
    ctx.fillText(`0${index + 1}`, left + 24, y + 34);
    ctx.fillStyle = MUTED;
    ctx.font = `400 22px ${SERIF}`;
    wrapText(ctx, text, left + 24, y + 72, contentWidth - 48, 32, 3);
  });

  ctx.fillStyle = GOLD;
  ctx.font = `400 25px ${SERIF}`;
  wrapText(ctx, archive.epitaph, left, height - margin - 120, contentWidth, 36, 2);
}

/** 同步生成海报 canvas（不自动下载），供预览与导出共用 */
export function renderPoster(kind: PosterKind, ratio: PosterRatio, archive: LifeArchive): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = ratio === '4:5' ? 1350 : 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.textBaseline = 'alphabetic';

  switch (kind) {
    case 'archive':
      drawArchivePoster(ctx, canvas.width, canvas.height, archive);
      break;
    case 'litter':
      drawLitterPoster(ctx, canvas.width, canvas.height, archive);
      break;
    case 'names':
      drawNamesPoster(ctx, canvas.width, canvas.height, archive);
      break;
    case 'memories':
      drawMemoriesPoster(ctx, canvas.width, canvas.height, archive);
      break;
  }
  return canvas;
}

/** 导出 PNG（客户端离线） */
export function downloadPoster(kind: PosterKind, ratio: PosterRatio, archive: LifeArchive): void {
  const canvas = renderPoster(kind, ratio, archive);
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `人间曾叫我-${kind}-${ratio.replace(':', 'x')}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }, 'image/png');
}
