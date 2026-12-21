import type { GameState } from '../types';
import { getIndoorChapter, getIndoorScene } from '../data/indoor';
import { FINAL_DAY_ITEMS } from '../data/adoption';
import { addLog, addMonthRecord, advanceMonth, applyEffects, applyStatDelta, killState } from './state';
import { revealSiblings } from './birth';
import { chance, clamp, randInt, type Rng } from './rng';

/** 家养章节子幕结算：推进岁月 + 记录上幕回响 + 第 3 章终幕低羁绊二次弃养判定 */
export function resolveIndoorChapter(state: GameState, choiceId: string, rng: Rng): GameState {
  if (!state.indoor) return state;
  const chapterDef = getIndoorChapter(state.indoor.chapter);
  const sceneIndex = Math.max(0, Math.min(state.indoor.sceneIndex ?? 0, Math.max(0, chapterDef.scenes.length - 1)));
  const sceneDef = getIndoorScene(state.indoor.chapter, sceneIndex);
  const choice = sceneDef.choices.find((c) => c.id === choiceId);
  if (!choice) return state;

  const applied = applyEffects(state, choice.effects ?? {}, rng);
  let next: GameState = applied.state;
  const homeBond = clamp(state.indoor.homeBond + choice.bond);
  const isLastScene = sceneIndex >= chapterDef.scenes.length - 1;

  next = {
    ...next,
    indoor: {
      ...state.indoor,
      sceneIndex,
      homeBond,
      lastChoice: choice.id,
      lastOutcome: {
        title: sceneDef.title,
        text: choice.outcome,
        footnote: sceneDef.footnote,
        bondDelta: choice.bond,
      },
      log: [
        ...state.indoor.log,
        {
          chapter: chapterDef.chapter,
          scene: sceneIndex + 1,
          title: sceneDef.title,
          text: choice.outcome,
        },
      ],
    },
  };
  next = addLog(next, choice.outcome, 'indoor');

  // 按当前子幕推进岁月（自动填充暖金方格，不让玩家重复空点）
  const span = sceneDef.timespan;
  const months = span[1] > 0 ? randInt(rng, span[0], span[1]) : 0;
  for (let i = 0; i < months; i += 1) {
    next = advanceMonth(next);
    next = {
      ...next,
      stats: {
        ...next.stats,
        health: clamp(next.stats.health - (next.ageMonths > 120 ? 0.6 : 0)),
        mood: clamp(next.stats.mood + 0.2),
      },
    };
    next = addMonthRecord(next, 'indoor-gold', `在${next.city}的屋子里，${sceneDef.title}`);
    next = revealSiblings(next);
  }

  // 第三章终幕的现实风浪：低羁绊 + 严峻风浪才会触发极低概率反转
  if (chapterDef.chapter === 3 && isLastScene) {
    const base = choice.abandonRisk ?? 0.02;
    const risk = clamp(base * (1 - homeBond / 100) * 0.95, 0, 0.26);
    if (chance(rng, risk)) {
      return reAbandon(next, rng);
    }
  }

  if (!isLastScene) {
    return {
      ...next,
      phase: 'indoor',
      indoor: {
        ...next.indoor!,
        sceneIndex: sceneIndex + 1,
        reAbandonRisk: 0,
      },
    };
  }

  const nextChapter = chapterDef.chapter + 1;
  next = {
    ...next,
    indoor: {
      ...next.indoor!,
      reAbandonRisk: 0,
      chapter: nextChapter,
      sceneIndex: 0,
    },
  };

  if (nextChapter >= 5) {
    return {
      ...next,
      phase: 'final-day',
      finalDayChosen: [],
    };
  }
  return { ...next, phase: 'indoor' };
}

/** 戴上褪色项圈，回到街头（保留真名与 Lv.3 语言理解力） */
export function reAbandon(state: GameState, rng: Rng): GameState {
  const next: GameState = {
    ...state,
    phase: 'stray',
    lifeRole: 'stray',
    indoor: null,
    adoption: null,
    urban: 'suburban-old',
    shelterLevel: 0,
    flags: {
      ...state.flags,
      reAbandoned: true,
      hasFadedCollar: true,
      languageLocked: true,
      adoptedOnce: true,
    },
    reAbandonedAtMonth: state.ageMonths,
    stats: {
      hunger: 46,
      health: 60,
      energy: 52,
      trust: 40,
      mood: 26,
      enforcementHeat: 18,
    },
    lastActionId: null,
  };
  let result = addMonthRecord(next, 'crisis', '被塞进熟悉的航空箱，带到陌生的郊区放下');
  result = addLog(
    result,
    `车门关上时，你听见他叫了一声「${state.truename ?? '你的名字'}」。项圈还在脖子上，颜色已经褪了。`,
    'system',
  );
  void rng;
  return result;
}

/** 最后一天：4 选 2 件小事 */
export function chooseFinalDayItem(state: GameState, itemId: string): GameState {
  if (state.phase !== 'final-day') return state;
  if (state.finalDayChosen.includes(itemId) || state.finalDayChosen.length >= 2) return state;
  const item = FINAL_DAY_ITEMS.find((i) => i.id === itemId);
  if (!item) return state;

  let next: GameState = {
    ...state,
    finalDayChosen: [...state.finalDayChosen, itemId],
  };
  next = addMonthRecord(next, 'indoor-gold', item.label);
  next = addLog(next, item.outcome, 'indoor');

  if (next.finalDayChosen.length >= 2) {
    next = {
      ...next,
      flags: { ...next.flags, finishedIndoor: true },
      stats: applyStatDelta(next.stats, { mood: 10, energy: -20 }),
    };
    return killState(next, '在有人轻声叫它名字的屋子里，安静地睡着了', false);
  }
  return next;
}

const ROLE_SLIDE_TEXT: Partial<Record<GameState['lifeRole'], string>> = {
  'campus-cat': '你在校园里有了自己的编号和固定饭点，学生换了一届又一届。',
  'factory-dog': '一根红绳和一只铁盆，让你替那座厂区守过了无数个夜班。',
  'street-boss': '这条街的气味写上了你的名字，同类经过时都会让开半步。',
};

/** 生命终点回望：走马灯需要的 5–8 个高光片段 */
export function buildSlideshowFrames(state: GameState): { title: string; text: string }[] {
  const frames: { title: string; text: string }[] = [];
  const firstMonth = state.months[0];
  frames.push({
    title: '出生',
    text: firstMonth ? `${firstMonth.ageMonths} 月龄，${state.city}。${firstMonth.note}` : '你在这条巷子里睁开眼。',
  });

  const crisis = state.months.find((m) => m.kind === 'crisis');
  if (crisis) frames.push({ title: '难关', text: `${crisis.ageMonths} 月龄：${crisis.note}` });

  const roleText = ROLE_SLIDE_TEXT[state.lifeRole];
  if (roleText) {
    frames.push({ title: '立身', text: roleText });
  } else if (state.flags.truckMigrated) {
    frames.push({ title: '远行', text: `你钻进长途货车，一路来到${state.city}，重新记住了另一座城市的风向。` });
  }

  const boon = state.months.find((m) => m.kind === 'boon');
  if (boon) frames.push({ title: '一点好事', text: `${boon.ageMonths} 月龄：${boon.note}` });

  if (state.names.length > 0) {
    const last = state.names[state.names.length - 1];
    frames.push({ title: '名字', text: `${last.ageMonths} 月龄，${last.giver}叫你「${last.name}」。` });
  }

  if (state.flags.adoptedOnce) {
    frames.push({ title: '屋檐', text: `你跨过了那扇铁门，在${state.city}的一间屋子里，有了固定的碗。` });
  }

  if (state.flags.reAbandoned) {
    frames.push({ title: '褪色项圈', text: '箱门再次打开在陌生街口。你留住了真名，也听得懂每一句话。' });
  } else if (state.indoor && state.indoor.log.length > 0) {
    const mid = state.indoor.log[Math.floor(state.indoor.log.length / 2)];
    frames.push({ title: '岁月', text: mid.text });
  }

  const lastMonth = state.months[state.months.length - 1];
  frames.push({
    title: '最后',
    text: lastMonth ? `${lastMonth.ageMonths} 月龄：${lastMonth.note}` : state.death?.epitaph ?? '它来过。',
  });

  return frames.slice(0, 8);
}
