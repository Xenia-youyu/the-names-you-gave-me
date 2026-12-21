import type { GameEvent } from '../../types';

/**
 * 前世爪印回响：只有本地存档里存在同一城市（或同一气候带）的先辈记忆时才会出现。
 * 正文中的 {{echo}} 会被替换成先辈最著名的名字。
 */
export const LEGACY_EVENTS: GameEvent[] = [
  {
    id: 'ev-legacy-warm-shelter',
    category: 'legacy',
    title: '一处被留好的窝',
    body:
      '你在一处墙根闻到一种很旧、很淡的气味，像同类，又比同类更熟悉。气味尽头是一个被压平的纸箱，里面还留着几根毛。你忽然想起一个不属于你的名字——{{echo}}。',
    footnote: '动物依靠气味识别个体与路径；同一城市的老窝点常被后来的流浪动物反复接管。',
    choices: [
      {
        id: 'settle',
        label: '钻进去，把身体放平',
        outcome: '纸箱比看上去更暖。那一夜没有风，你梦见一条没走过的街。',
        effects: { energy: 18, health: 6, mood: 12, shelterLevel: 2 },
      },
      {
        id: 'leave-mark',
        label: '在箱边留下自己的气味，再走',
        outcome: '你在箱角蹭了蹭。从此这处窝点有了两个名字。',
        effects: { mood: 8, trust: 4, energy: 4 },
      },
    ],
    weight: 30,
    conditions: { legacyOnly: true },
    oncePerLife: true,
  },
  {
    id: 'ev-legacy-feeding-spot',
    category: 'legacy',
    title: '还有人记得那个碗',
    body:
      '一位老人照旧在固定时间端出一碗饭，放在墙根。他放下时轻声念了一个名字——{{echo}}。那不是我，但你也可以吃。',
    footnote: '投喂者对已故流浪动物的记忆，常转化为对后来者的持续照护。',
    choices: [
      {
        id: 'eat',
        label: '安静地吃完',
        outcome: '饭还是温的。老人看着你吃完，才把碗收走。',
        effects: { hunger: 24, mood: 10, trust: 12 },
      },
      {
        id: 'rub',
        label: '吃完后用头蹭一下他的裤脚',
        outcome: '他愣了一下，蹲下来摸了摸你，说了一句你听不懂的话。',
        effects: { hunger: 16, trust: 18, mood: 12 },
      },
    ],
    weight: 30,
    conditions: { legacyOnly: true },
    oncePerLife: true,
  },
  {
    id: 'ev-legacy-danger-warning',
    category: 'legacy',
    title: '墙上的旧抓痕',
    body:
      '你在巷口闻到一股熟悉又危险的味道，墙根有几道很深的旧抓痕，和一小片被蹭掉的毛。这里曾经出过事——{{echo}}记得，你也开始记得。',
    footnote: '同类留下的警戒信息素会让后来的个体避开高风险位置，这是一种跨个体的经验传递。',
    choices: [
      {
        id: 'avoid',
        label: '绕开这条路',
        outcome: '你多走了两公里，但避开了那几块颜色不正常的肉。',
        effects: { enforcementHeat: -12, energy: -8, mood: -4, health: 4 },
      },
      {
        id: 'bury',
        label: '用土把那几块东西盖住',
        outcome: '你刨了很久，把气味压到土下。爪子磨破了，但这条巷子干净了一点。',
        effects: { health: -4, mood: 10, energy: -8 },
      },
    ],
    weight: 30,
    conditions: { legacyOnly: true },
    oncePerLife: true,
  },
];
