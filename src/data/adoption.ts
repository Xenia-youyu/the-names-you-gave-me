import type { StatDelta } from '../types';

export interface AdoptionChoiceDefinition {
  id: string;
  label: string;
  detail: string;
  hearts: number;
  outcome: string;
  /** flee 结束剧场回到街头；commit 进入定名仪式 */
  ending?: 'flee' | 'commit';
  effects: StatDelta;
}

export interface AdoptionStepDefinition {
  step: 1 | 2 | 3;
  title: string;
  body: string;
  footnote: string;
  sensoryHint: string;
  choices: AdoptionChoiceDefinition[];
}

/** 航空箱 3 步心跳试探 */
export const ADOPTION_STEPS: AdoptionStepDefinition[] = [
  {
    step: 1,
    title: '伸出的掌心',
    body:
      '一只手在你面前停下来，掌心朝上。空气里有{{human:洗衣液|一点干净的花香}}和{{human:火腿肠|咸香的软东西}}的味道。它没有靠近，也没有催你。',
    footnote: '把选择权交给动物，是建立信任最快的方式；强行抚摸会让应激反应加倍。',
    sensoryHint: '心跳：96 bpm',
    choices: [
      {
        id: 'sniff',
        label: '走过去，嗅一嗅那只手',
        detail: '把鼻子贴上去，只碰一下就好。',
        hearts: 1,
        outcome: '掌心是温的。它轻微地抖了一下，但没有合拢。你把额头抵了上去。',
        effects: { trust: 10, mood: 8, energy: -2 },
      },
      {
        id: 'hiss',
        label: '压低身体，哈气退开',
        detail: '先保护自己，永远是对的。',
        hearts: -1,
        outcome: '手收了回去。对方没有生气，只是把手放在膝盖上，安静地坐着。',
        effects: { trust: -6, energy: -2, mood: -4 },
      },
      {
        id: 'stay-street',
        label: '转身走回巷子，我还不想离开这条街',
        detail: '暂时不进任何屋檐，以后或许还会再见。',
        hearts: 0,
        outcome: '你回头看了一眼那只空着的掌心，然后轻快地钻回了熟悉的巷口。他没有追上来。',
        ending: 'flee',
        effects: { trust: -2, mood: 2 },
      },
    ],
  },
  {
    step: 2,
    title: '笼口深处的诱惑',
    body:
      '一只漆黑的塑料方盒子摆在地上，最里面放着一罐从没闻过的{{human:香浓罐头|浓郁得发甜的味道}}。盒子有一道窄窄的口，只能一个一个地进去。',
    footnote: '航空箱、诱捕笼是救助与转运的标准工具；进箱意味着失去退路，也意味着被带离危险。',
    sensoryHint: '心跳：104 bpm',
    choices: [
      {
        id: 'enter',
        label: '迈步走进去，吃那罐东西',
        detail: '如果这是陷阱，至少这一口是真的香。',
        hearts: 1,
        outcome: '你走了进去。罐头比想象中咸一点，你的尾巴不自觉地左右扫了一下。',
        effects: { hunger: 12, trust: 6, energy: 4 },
      },
      {
        id: 'edge',
        label: '只把嘴探进去，叼边缘的一块',
        detail: '吃到，但随时可以退。',
        hearts: 0,
        outcome: '你叼到一小块，退出来三步才咽下去。对方没有关门，也没有靠近。',
        effects: { hunger: 8, trust: 2 },
      },
      {
        id: 'refuse',
        label: '不吃，绕着盒子走一圈',
        detail: '先看清它是做什么的。',
        hearts: 0,
        outcome: '你闻遍了每一面，箱子里只有罐头和一点塑料味。对方一直蹲在原地等。',
        effects: { trust: 2, hunger: -4 },
      },
    ],
  },
  {
    step: 3,
    title: '落锁的一瞬',
    body:
      '铁门被轻轻合上，发出{{human:咔哒|一声很轻、很硬的声音}}。整只盒子晃了一下，被抬离地面。外面的街开始后退。',
    footnote: '关闭箱门是应激峰值点，多数伤害发生在这几十秒内；稳定的搬运与遮布可显著缓解。',
    sensoryHint: '心跳：128 bpm',
    choices: [
      {
        id: 'commit',
        label: '微微颤抖着蜷缩下来',
        detail: '把命交给这个人，赌一个家。',
        hearts: 1,
        outcome: '你把自己缩成最小的一团，前爪还抵着箱壁。晃动的节奏慢慢变稳，像谁在轻轻拍你。',
        ending: 'commit',
        effects: { trust: 16, mood: 10, energy: -6 },
      },
      {
        id: 'escape',
        label: '发疯一样撞笼，逃回街头',
        detail: '自由是你唯一确定的东西。',
        hearts: -2,
        outcome: '你撞开了未扣紧的插销，摔在地上，一路跑进了巷子。身后有人在喊，但没有追。',
        ending: 'flee',
        effects: { health: -6, energy: -12, trust: -10, mood: -8 },
      },
    ],
  },
];

/** 定名备选（本土化命名） */
export const NAMING_CANDIDATES = ['汤圆', '小满', '阿福', '年糕', '毛豆', '雪球', '可乐', '来福'];

export interface FinalDayItem {
  id: string;
  label: string;
  description: string;
  outcome: string;
}

/** 最后一天：体力只够做 2 件小事 */
export const FINAL_DAY_ITEMS: FinalDayItem[] = [
  {
    id: 'balcony-sun',
    label: '挪到阳台，再晒一次中午的太阳',
    description: '地板会有一块光，正好够你躺下。',
    outcome: '你挪到那块光里。它和十几年前第一次落进来的那块，温度一模一样。',
  },
  {
    id: 'chin-on-hand',
    label: '慢吞吞走过去，把下巴搁在主人手背上',
    description: '那只手，曾经在巷子里朝你摊开。',
    outcome: '你走过去，把下巴搁上去。他的手翻过来，托住了你的头。',
  },
  {
    id: 'hear-name',
    label: '竖起耳朵，再听他轻声叫一遍你的名字',
    description: '这一次，你完全听得懂。',
    outcome: '他叫了你的名字。你努力抬起耳朵，尾巴尖动了一下。',
  },
  {
    id: 'old-box',
    label: '钻进那只留了十年的旧纸箱，不想让他看着难过',
    description: '纸箱够旧，也够软。',
    outcome: '你钻进纸箱，把身体蜷好。箱子挡住了一点光，你不想让他看着难过。',
  },
];
