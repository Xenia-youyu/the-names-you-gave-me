import { describe, expect, it } from 'vitest';
import type { ActionId, GameState } from '../src/types';
import {
  acknowledgeMilestone,
  chooseAction,
  chooseFinalDayItem,
  confirmTrueName,
  createBirthState,
  dismissOutcome,
  mulberry32,
  previewWarnings,
  resolveAdoptionStep,
  resolveEventChoice,
  resolveIndoorChapter,
} from '../src/engine';
import { BREEDS } from '../src/data/breeds';
import { getIndoorScene } from '../src/data/indoor';
import { ADOPTION_STEPS, FINAL_DAY_ITEMS } from '../src/data/adoption';
import { getEvent } from '../src/data/events';

type Mode = 'prepared' | 'random';

const ACTION_IDS: ActionId[] = ['scavenge', 'beg', 'build-shelter', 'patrol', 'rest', 'follow-human'];

function preparedAction(state: GameState): ActionId {
  const warnings = previewWarnings(state);
  const severe = warnings.some((warning) => warning.severity >= 0.6);
  if (state.stats.health < 35) return 'rest';
  if (state.flags.sick && state.stats.energy < 40) return 'rest';
  if (state.stats.enforcementHeat >= 55) return 'rest';
  if (severe && state.shelterLevel < 2 && state.stats.energy > 25) return 'build-shelter';
  if (state.stats.hunger < 55) return state.stats.energy > 22 ? 'scavenge' : 'beg';
  if (state.stats.trust < 42) return 'beg';
  if (state.stats.trust < 70) return 'follow-human';
  if (state.stats.energy < 45) return 'rest';
  return state.shelterLevel < 2 ? 'build-shelter' : 'patrol';
}

function assertStats(state: GameState, context: string): void {
  for (const [key, value] of Object.entries(state.stats)) {
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      throw new Error(`${context} 数值异常：${key}=${value}`);
    }
  }
}

function simulate(seed: number, mode: Mode): GameState {
  const rng = mulberry32(seed);
  let state = createBirthState(seed);
  state = { ...state, phase: 'stray' };
  let guard = 0;

  while (state.phase !== 'slideshow' && guard < 2400) {
    guard += 1;
    switch (state.phase) {
      case 'stray': {
        const action = mode === 'random' ? ACTION_IDS[Math.floor(rng() * ACTION_IDS.length)] : preparedAction(state);
        state = chooseAction(state, action, rng).state;
        break;
      }
      case 'event': {
        const event = getEvent(state.pendingEventId as string);
        const choice = event.choices[Math.floor(rng() * event.choices.length)];
        state = resolveEventChoice(state, choice.id, rng).state;
        if (state.phase !== 'slideshow') state = dismissOutcome(state, rng);
        break;
      }
      case 'milestone': {
        state = acknowledgeMilestone(state, rng);
        break;
      }
      case 'adoption': {
        if (!state.adoption) {
          state = { ...state, phase: 'stray' };
          break;
        }
        if (state.adoption.step >= 4) {
          state = confirmTrueName(state, '汤圆');
          break;
        }
        const step = ADOPTION_STEPS[state.adoption.step - 1];
        const choice = step.choices[0];
        state = resolveAdoptionStep(state, choice.id, rng);
        break;
      }
      case 'indoor': {
        const chapter = state.indoor?.chapter ?? 1;
        if (chapter > 4) {
          state = { ...state, phase: 'final-day' };
          break;
        }
        const scene = getIndoorScene(chapter, state.indoor?.sceneIndex ?? 0);
        state = resolveIndoorChapter(state, scene.choices[0].id, rng);
        break;
      }
      case 'final-day': {
        const item = FINAL_DAY_ITEMS.find((entry) => !state.finalDayChosen.includes(entry.id));
        if (!item) {
          state = { ...state, phase: 'slideshow' };
          break;
        }
        state = chooseFinalDayItem(state, item.id);
        break;
      }
      default:
        state = { ...state, phase: 'stray' };
        break;
    }
    assertStats(state, `seed ${seed}`);
  }

  if (guard >= 2400) throw new Error(`seed ${seed} 未在 2400 步内结束，疑似状态机死锁`);
  return state;
}

function runBatch(count: number, mode: Mode, options: { breedId?: string; provinceCode?: string } = {}): GameState[] {
  const results: GameState[] = [];
  for (let seed = 0; seed < count; seed += 1) {
    const base = createBirthState(seed, options);
    let state: GameState = { ...base, phase: 'stray' };
    // 复用 simulate 的逻辑，但保留自定义出生参数
    const rng = mulberry32(seed * 7919 + 13);
    let guard = 0;
    while (state.phase !== 'slideshow' && guard < 2400) {
      guard += 1;
      switch (state.phase) {
        case 'stray': {
          const action = mode === 'random' ? ACTION_IDS[Math.floor(rng() * ACTION_IDS.length)] : preparedAction(state);
          state = chooseAction(state, action, rng).state;
          break;
        }
        case 'event': {
          const event = getEvent(state.pendingEventId as string);
          const choice = event.choices[Math.floor(rng() * event.choices.length)];
          state = resolveEventChoice(state, choice.id, rng).state;
          if (state.phase !== 'slideshow') state = dismissOutcome(state, rng);
          break;
        }
        case 'milestone':
          state = acknowledgeMilestone(state, rng);
          break;
        case 'adoption': {
          if (!state.adoption) {
            state = { ...state, phase: 'stray' };
            break;
          }
          if (state.adoption.step >= 4) {
            state = confirmTrueName(state, '汤圆');
            break;
          }
          const step = ADOPTION_STEPS[state.adoption.step - 1];
          state = resolveAdoptionStep(state, step.choices[0].id, rng);
          break;
        }
        case 'indoor': {
          const chapter = state.indoor?.chapter ?? 1;
          if (chapter > 4) {
            state = { ...state, phase: 'final-day' };
            break;
          }
          const scene = getIndoorScene(chapter, state.indoor?.sceneIndex ?? 0);
          state = resolveIndoorChapter(state, scene.choices[0].id, rng);
          break;
        }
        case 'final-day': {
          const item = FINAL_DAY_ITEMS.find((entry) => !state.finalDayChosen.includes(entry.id));
          if (!item) {
            state = { ...state, phase: 'slideshow' };
            break;
          }
          state = chooseFinalDayItem(state, item.id);
          break;
        }
        default:
          state = { ...state, phase: 'stray' };
          break;
      }
      assertStats(state, `seed ${seed}`);
    }
    results.push(state);
  }
  return results;
}

function averageMonths(states: GameState[]): number {
  return states.reduce((sum, state) => sum + state.ageMonths, 0) / states.length;
}

describe('千局蒙特卡洛平衡性回归', () => {
  it('1000 局不崩溃、不出 NaN、全部走到死亡与档案', () => {
    const results: GameState[] = [];
    for (let seed = 0; seed < 1000; seed += 1) {
      results.push(simulate(seed * 104729 + 1, 'prepared'));
    }

    expect(results).toHaveLength(1000);
    for (const state of results) {
      expect(state.phase).toBe('slideshow');
      expect(state.death).not.toBeNull();
      expect(state.ageMonths).toBeGreaterThanOrEqual(2);
      expect(state.ageMonths).toBeLessThanOrEqual(260);
      expect(state.months.length).toBeGreaterThanOrEqual(1);
      expect(state.death?.texture.length).toBeGreaterThan(0);
    }

    const survived = results.filter((state) => state.ageMonths >= 12).length;
    const reachedIndoor = results.filter((state) => state.flags.adoptedOnce).length;
    expect(survived).toBeGreaterThan(300);
    expect(reachedIndoor).toBeGreaterThan(0);
  });

  it('提前看懂预警的备战策略显著优于随机行动', () => {
    const seeds = 300;
    const prepared = averageMonths(runBatch(seeds, 'prepared'));
    const random = averageMonths(runBatch(seeds, 'random'));
    expect(prepared).toBeGreaterThan(random);
  });

  it('品种难度梯度：严寒省份里无毛猫的月度失温高于狸花猫', () => {
    const measureLoss = (breedId: string) => {
      let loss = 0;
      for (let seed = 0; seed < 60; seed += 1) {
        const base = createBirthState(seed, { breedId, provinceCode: 'HLJ' });
        const state: GameState = {
          ...base,
          phase: 'stray',
          timeOfDay: 'night',
          month: 12,
          stats: { hunger: 85, health: 95, energy: 85, trust: 30, mood: 60, enforcementHeat: 0 },
        };
        const next = chooseAction(state, 'rest', mulberry32(seed + 77)).state;
        loss += 95 - next.stats.health;
      }
      return loss;
    };

    expect(measureLoss('cat-sphynx')).toBeGreaterThan(measureLoss('cat-lihua'));
  });

  it('14 品种均能完整走完一局，不出现状态机死锁', () => {
    for (const breed of BREEDS) {
      const results = runBatch(12, 'prepared', { breedId: breed.id });
      for (const state of results) {
        expect(state.phase).toBe('slideshow');
        expect(state.ageMonths).toBeGreaterThanOrEqual(2);
        expect(state.breedId).toBe(breed.id);
      }
    }
  });
});
