import type { GameState, NameEntry, Species } from '../types';
import { NAME_POOLS } from '../data/meta';

export type DecodeLevel = 0 | 1 | 2 | 3;

export interface DecodedSegment {
  text: string;
  kind: 'raw' | 'distorted' | 'gloss';
}

export interface DecodedText {
  segments: DecodedSegment[];
  level: DecodeLevel;
}

const TOKEN = /\{\{human:([^|{}]+)\|([^{}]+)\}\}/g;

/** 根据亲人度 / 家养阶段推导感官解码等级 */
export function getSensoryLevel(state: Pick<GameState, 'stats' | 'flags' | 'lifeRole'>): DecodeLevel {
  if (state.flags.languageLocked || state.lifeRole === 'indoor') return 3;
  const trust = state.stats.trust;
  if (trust >= 70) return 3;
  if (trust >= 45) return 2;
  if (trust >= 20) return 1;
  return 0;
}

/**
 * 解码人类语言：
 * Lv.0 只听到失真词 → Lv.1 失真 + 模糊原词 → Lv.2 原词 + 残余失真 → Lv.3 完全听清。
 */
export function decodeText(text: string, level: DecodeLevel): DecodedText {
  const segments: DecodedSegment[] = [];
  let lastIndex = 0;
  TOKEN.lastIndex = 0;
  let match: RegExpExecArray | null = TOKEN.exec(text);
  while (match) {
    if (match.index > lastIndex) {
      segments.push({ text: text.slice(lastIndex, match.index), kind: 'raw' });
    }
    const raw = match[1].trim();
    const distorted = match[2].trim();
    if (level <= 0) {
      segments.push({ text: distorted, kind: 'distorted' });
    } else if (level === 1) {
      segments.push({ text: distorted, kind: 'distorted' });
      segments.push({ text: `（${raw}）`, kind: 'gloss' });
    } else if (level === 2) {
      segments.push({ text: raw, kind: 'raw' });
      segments.push({ text: `（${distorted}）`, kind: 'gloss' });
    } else {
      segments.push({ text: raw, kind: 'raw' });
    }
    lastIndex = match.index + match[0].length;
    match = TOKEN.exec(text);
  }
  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), kind: 'raw' });
  }
  return { segments, level };
}

/** 纯文本版本，供日志、Canvas 海报与存档使用 */
export function decodeToPlainText(text: string, level: DecodeLevel): string {
  return decodeText(text, level)
    .segments.map((s) => s.text)
    .join('');
}

/**
 * 把前世爪印的名字与焦点同窝特征注入事件文本。
 * siblingMark 缺省时 {{sibling}} 以中性指代兜底，保证 2 参数旧调用零残留。
 */
export function resolveEchoText(
  text: string,
  echoName: string | null | undefined,
  siblingMark?: string | null,
): string {
  let out = text.replace(
    /\{\{sibling\}\}/g,
    siblingMark ? siblingMark : '同窝的那只',
  );
  if (!echoName) return out.replace(/\{\{echo\}\}/g, '那只先来的同类');
  return out.replace(/\{\{echo\}\}/g, echoName);
}

/* ------------------------------------------------------------------ */
/* 名字账本                                                             */
/* ------------------------------------------------------------------ */

let nameCounter = 0;

export function makeNameEntry(
  name: string,
  giver: string,
  state: Pick<GameState, 'ageMonths' | 'year' | 'month' | 'city'>,
  isTrueName = false,
): NameEntry {
  nameCounter += 1;
  return {
    id: `name-${Date.now().toString(36)}-${nameCounter}`,
    name,
    giver,
    ageMonths: state.ageMonths,
    year: state.year,
    month: state.month,
    city: state.city,
    isTrueName,
  };
}

/** 写入名字账本：同名同源不重复记录 */
export function appendName(names: NameEntry[], entry: NameEntry): NameEntry[] {
  const duplicated = names.some((n) => n.name === entry.name && n.giver === entry.giver);
  return duplicated ? names : [...names, entry];
}

export function distinctNameCount(names: NameEntry[]): number {
  return new Set(names.map((n) => n.name)).size;
}

export function displayNameOf(state: Pick<GameState, 'names' | 'truename'>, fallback = '无名'): string {
  if (state.truename) return state.truename;
  if (state.names.length > 0) return state.names[state.names.length - 1].name;
  return fallback;
}

function hashString(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** 依据城市与物种挑选候选名字 */
export function pickCandidateNames(city: string, species: Species, count = 3): string[] {
  const seed = hashString(city + species);
  const pool = species === 'cat' ? NAME_POOLS.south : NAME_POOLS.north;
  const extra = NAME_POOLS.generic;
  const merged = [...pool, ...extra];
  const picked: string[] = [];
  for (let i = 0; i < merged.length && picked.length < count; i += 1) {
    const candidate = merged[(seed + i * 7) % merged.length];
    if (!picked.includes(candidate)) picked.push(candidate);
  }
  return picked;
}
