import type { SocialHabit } from '../types';

/**
 * 独行 / 游离 / 群居三态习性光谱。
 * 先天倾向写在品种映射里，后天由事件与夜间巡视偏移。
 */

export const SOCIAL_MIN = -100;
export const SOCIAL_MAX = 100;

/** 24 品种的先天社交倾向（兼容历史旧键名） */
export const BREED_SOCIAL_INIT: Record<string, number> = {
  'cat-lihua': -30,
  'cat-calico': -22,
  'cat-sanhua': -22,
  'cat-black': -28,
  'cat-tuxedo': 8,
  'cat-white': -15,
  'cat-sphynx': -5,
  'cat-bsh': 0,
  'cat-british': 0,
  'cat-ragdoll': 10,
  'cat-fold': 6,
  'cat-garfield': 4,
  'cat-siamese': 14,
  'cat-orange': 18,
  'dog-tugou': 24,
  'dog-tianyuan': 24,
  'dog-black-tugou': 12,
  'dog-mixed-pup': 14,
  'dog-shiba': -18,
  'dog-poodle': 28,
  'dog-teddy': 28,
  'dog-corgi': 20,
  'dog-frenchie': 26,
  'dog-border': 18,
  'dog-golden': 35,
  'dog-husky': 32,
  'dog-samoyed': 36,
  'dog-restricted': -18,
  'dog-rottweiler': -18,
};

export function initialSocialScore(breedId: string): number {
  return BREED_SOCIAL_INIT[breedId] ?? 0;
}

export function socialHabitOf(score: number): SocialHabit {
  if (score <= -25) return 'solitary';
  if (score >= 25) return 'colony';
  return 'fluid';
}

export interface SocialHabitMeta {
  habit: SocialHabit;
  name: string;
  tagline: string;
  description: string;
  /** 执法警戒增速倍率 */
  enforcementMul: number;
  /** 传染病触发倍率 */
  diseaseMul: number;
  /** 严寒 / 失温扣血倍率 */
  coldLossMul: number;
  /** 纯随机意外倍率 */
  accidentMul: number;
  /** 独自觅食收益倍率 */
  forageMul: number;
  /** 每月饱腹消耗倍率 */
  hungerDecayMul: number;
  /** 收养概率固定修正 */
  adoptionDelta: number;
}

export const SOCIAL_HABIT_META: Record<SocialHabit, SocialHabitMeta> = {
  solitary: {
    habit: 'solitary',
    name: '独行者',
    tagline: '宁可饿着，也不挤进那个圈',
    description: '你走自己的路线，吃自己找到的东西。人少的地方你更自在，冷的时候也更难熬。',
    enforcementMul: 0.82,
    diseaseMul: 0.65,
    coldLossMul: 1.15,
    accidentMul: 1.08,
    forageMul: 1.08,
    hungerDecayMul: 1,
    adoptionDelta: -0.04,
  },
  fluid: {
    habit: 'fluid',
    name: '游离者',
    tagline: '来去都行，谁也别管我',
    description: '你在群体边上待一会儿，又自己走开。没有谁是必须的，也没有哪条路是固定的。',
    enforcementMul: 1,
    diseaseMul: 1,
    coldLossMul: 1,
    accidentMul: 1,
    forageMul: 1,
    hungerDecayMul: 1,
    adoptionDelta: 0,
  },
  colony: {
    habit: 'colony',
    name: '群居者',
    tagline: '井盖再凉，也有别的体温',
    description: '你记得每一只同类的气味，也记得谁先吃、谁殿后。冬天靠在一起，病也一起得。',
    enforcementMul: 1.22,
    diseaseMul: 1.35,
    coldLossMul: 0.8,
    accidentMul: 0.7,
    forageMul: 1,
    hungerDecayMul: 1.06,
    adoptionDelta: 0,
  },
};

export function socialMetaOf(score: number): SocialHabitMeta {
  return SOCIAL_HABIT_META[socialHabitOf(score)];
}

export function clampSocial(score: number): number {
  return Math.max(SOCIAL_MIN, Math.min(SOCIAL_MAX, score));
}
