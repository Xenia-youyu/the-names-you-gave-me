import type { GameEvent } from '../../types';

/** 地方管理条例、专项整治与城市执法相关事件（抽象、克制、不指向任何真实城市） */
export const REGULATION_EVENTS: GameEvent[] = [
  {
    id: 'ev-reg-sweep-notice',
    category: 'regulation',
    title: '电线杆上的新纸',
    body:
      '一根电线杆上贴了新的纸，墨味很冲。街角出现{{human:穿制服的人|两脚兽里的另一种}}，还有{{human:消毒水|刺鼻的凉味}}。',
    footnote: '重点管理区的专项整治通常提前张贴告知，集中处理无主流浪犬只与未登记犬只。',
    choices: [
      {
        id: 'hide',
        label: '立刻缩回熟悉的缝隙',
        outcome: '你在管道里待了两天，靠之前存下的食物撑过去。',
        effects: { energy: 4, enforcementHeat: -6, hunger: -6 },
        requires: { minShelterLevel: 1 },
      },
      {
        id: 'move',
        label: '趁夜往城郊方向挪',
        outcome: '你走了很久，天亮时闻到的空气里已经没有消毒水。',
        effects: { energy: -14, enforcementHeat: -12, hunger: -4 },
        envOutcomes: [
          {
            when: { territories: ['wet-market'] },
            outcome: '你顺着市场后巷一路往外走，绕过垃圾转运站，天亮时已经到了城郊的物流园。空气里只有机油。',
            effects: { energy: -12, enforcementHeat: -14, hunger: -4, changeTerritory: 'random-adjacent' },
            footnote: '市场后巷与物流园之间的通道是动物自然迁移的常用路径，也是它们躲避整治的缓冲带。',
          },
          {
            when: { territories: ['rural-field'] },
            outcome: '你沿着田埂往更偏的地方走，走到连路灯都没有。这里没有人来查，也没有人喂。',
            effects: { energy: -10, enforcementHeat: -16, hunger: -8, mood: -2, familiarityDelta: -6 },
          },
        ],
      },
      {
        id: 'ignore',
        label: '照常出去找食',
        outcome: '你刚走到街口，就听见了铁钳碰撞的声音，转身就跑。',
        effects: { enforcementHeat: 12, energy: -8, mood: -4 },
      },
    ],
    weight: 12,
    conditions: { urbanTiers: ['metro-core', 'suburban-old'] },
  },
  {
    id: 'ev-reg-net-catch',
    category: 'regulation',
    title: '铁钳与网',
    body:
      '一辆白色的车停在巷口，后厢打开着。有人拿着{{human:捕犬网|一个张开的圆}}朝这边走，脚步很稳。',
    footnote: '集中整治常使用捕犬网与铁钳，未登记犬只与禁养名录犬只是主要目标。',
    choices: [
      {
        id: 'bolt',
        label: '头也不回地跑',
        outcome: '你钻进两栋楼之间的窄缝，网兜在身后扫过。',
        effects: { energy: -16, health: -4, enforcementHeat: 8, mood: -6 },
        risk: { chance: 0.18, healthLoss: 18, message: '网兜擦过你的后腿，你被拖了半步才挣脱。', injury: true },
      },
      {
        id: 'freeze',
        label: '僵在墙根，不动',
        outcome: '那人看了你一眼，判断你没有登记价值，转身去追另一只。',
        effects: { energy: -4, mood: -8, enforcementHeat: 4 },
        risk: { chance: 0.2, healthLoss: 12, message: '铁钳夹住了你的后颈，你被拎起来，又在中途挣脱摔在地上。', injury: true },
      },
      {
        id: 'decoy',
        label: '往反方向弄出声响',
        outcome: '你撞翻了一个塑料桶，他们追过去，你从另一头走了。',
        effects: { energy: -12, mood: 6, enforcementHeat: -2 },
      },
    ],
    weight: 9,
    conditions: { urbanTiers: ['metro-core', 'suburban-old'], minEnforcementHeat: 30 },
  },
  {
    id: 'ev-reg-complaint',
    category: 'regulation',
    title: '楼上的窗户',
    body:
      '有人在楼上喊了几句，声音很尖。第二天，物业在墙角贴了一张纸，旁边多了一个{{human:监控|会转头的眼睛}}。',
    footnote: '居民投诉是日常执法最主要的触发方式，投喂点与固定休息点是投诉高发位置。',
    choices: [
      {
        id: 'move-spot',
        label: '换个地方吃饭',
        outcome: '你把固定的饭点挪到了两条街外，麻烦少了很多。',
        effects: { enforcementHeat: -10, hunger: -4, energy: -4 },
      },
      {
        id: 'stay',
        label: '舍不得这个位置',
        outcome: '你照旧来，只是每次都要先看那个会转头的眼睛。',
        effects: { enforcementHeat: 8, mood: -2 },
      },
    ],
    weight: 10,
    conditions: { urbanTiers: ['metro-core', 'suburban-old'] },
  },
  {
    id: 'ev-reg-vaccine-drive',
    category: 'regulation',
    title: '路边的长桌',
    body:
      '小区门口摆了一张长桌，上面有{{human:疫苗|凉凉的针}}和一堆笼子。穿马甲的人说今天免费，语气很轻。',
    footnote: '社区 TNR 与免费免疫活动能显著降低流浪动物繁殖率与狂犬病风险，是更人道的治理路径。',
    choices: [
      {
        id: 'accept',
        label: '让他们给你做检查',
        outcome: '针扎进去时你抖了一下。醒来时耳朵被剪了一个小角，碗里有罐头。',
        effects: { health: 12, neutered: true, mood: -4, hunger: 10, trust: 8 },
      },
      {
        id: 'avoid',
        label: '绕开长桌',
        outcome: '你从绿化带后面穿过去，没有回头。',
        effects: { energy: -2, mood: 2 },
      },
    ],
    weight: 7,
    conditions: { urbanTiers: ['metro-core', 'suburban-old', 'county-town'], minAgeMonths: 6 },
    oncePerLife: true,
  },
  {
    id: 'ev-reg-height-check',
    category: 'regulation',
    title: '量一下肩高',
    body:
      '有人拿着{{human:卷尺|一条会缩回去的软带}}走过来，说要量一下。他身后停着一辆车，车厢是空的。',
    footnote: '以肩高与体高作为限养参考，是多个城市重点管理区的常见做法。',
    choices: [
      {
        id: 'comply',
        label: '站直，让他量',
        outcome: '尺子停在你肩上方。他皱了下眉，最后只是在本子上写了一行字。',
        effects: { enforcementHeat: 10, trust: -4, mood: -4 },
        requires: { species: 'dog' },
      },
      {
        id: 'run',
        label: '转身就跑',
        outcome: '你跑得很快，但这条街从此多了一个认得你的人。',
        effects: { enforcementHeat: 8, energy: -10 },
      },
    ],
    weight: 8,
    conditions: { urbanTiers: ['metro-core', 'suburban-old'], minAgeMonths: 8 },
  },
  {
    id: 'ev-reg-registration',
    category: 'regulation',
    title: '一张可以证明的纸',
    body:
      '有人问你有没有{{human:犬证|一张能证明的纸}}。你当然没有，你连名字都只是随口叫的。',
    footnote: '登记与免疫是合法养犬的基础，无主犬只因此长期处在制度之外。',
    choices: [
      {
        id: 'follow',
        label: '跟着那个人走',
        outcome: '他带你去了一个地方，拍了照、打了针，纸上写了你的名字。',
        effects: { trust: 14, health: 8, mood: 8, enforcementHeat: -12, hunger: 8 },
      },
      {
        id: 'refuse',
        label: '退进巷子深处',
        outcome: '他站在原地等了一会儿，把纸折起来放回口袋。',
        effects: { enforcementHeat: -2, mood: -2 },
      },
    ],
    weight: 6,
    conditions: { urbanTiers: ['metro-core', 'suburban-old'], minAgeMonths: 10 },
    oncePerLife: true,
  },
  {
    id: 'ev-reg-eviction',
    category: 'regulation',
    title: '卷帘门上的通知',
    body:
      '常给你留饭的那家小店，卷帘门上贴了{{human:停业整顿|一张白纸}}。门口的铝盆不见了。',
    footnote: '小商户停业、搬迁会让依赖单一投喂点的流浪动物迅速失去食源。',
    choices: [
      {
        id: 'search',
        label: '去别处重新找饭',
        outcome: '你走了很多路，终于在一家面馆后门找到新的落脚点。',
        effects: { hunger: 6, energy: -12, enforcementHeat: 2 },
        envOutcomes: [
          {
            when: { territories: ['old-compound'] },
            outcome: '你在隔壁单元的一楼窗台下找到了新的碗。还是同一个人放的，只是换了个地方。',
            effects: { hunger: 12, energy: -6, trust: 6, familiarityDelta: 4 },
            footnote: '固定投喂者在店铺停业后常把投喂点转移到住宅楼下，动物需要重新学习这条路线。',
          },
          {
            when: { territories: ['commercial-street'] },
            outcome: '你沿着商街一家一家地闻，最后在连锁便利店后门的垃圾桶边停下。那里的味道是新的。',
            effects: { hunger: 8, energy: -10, enforcementHeat: 2, familiarityDelta: -3 },
          },
        ],
      },
      {
        id: 'wait',
        label: '在门口等几天',
        outcome: '卷帘门一直没开。你饿了两天，才不得不离开。',
        effects: { hunger: -12, mood: -6, energy: -4 },
      },
    ],
    weight: 8,
    conditions: { urbanTiers: ['metro-core', 'suburban-old', 'county-town'] },
  },
  {
    id: 'ev-reg-boots',
    category: 'regulation',
    title: '陌生的橡胶靴',
    body:
      '空气里有一股新的味道：{{human:橡胶靴|一种又硬又冷的皮}}混着消毒水。这条巷子平时没有这种味道。',
    footnote: '集中清理前常出现陌生人员与器械气味，动物的回避行为往往比人类公告更早。',
    choices: [
      {
        id: 'vanish',
        label: '消失一整天',
        outcome: '你躲在废弃管道里，听见外面有铁器拖地的声音。',
        effects: { hunger: -8, energy: 6, enforcementHeat: -14 },
      },
      {
        id: 'peek',
        label: '探头看一眼',
        outcome: '你看见几只同类被装进车里。你退回黑暗里，很久没有动。',
        effects: { mood: -12, enforcementHeat: 6, energy: -4 },
      },
    ],
    weight: 8,
    conditions: { urbanTiers: ['metro-core', 'suburban-old'], minEnforcementHeat: 25 },
  },
  {
    id: 'ev-reg-bait',
    category: 'regulation',
    title: '墙角的新肉块',
    body:
      '墙角放着几块切得很整齐的肉，旁边没有任何人。{{human:肉|红色的软块}}的颜色比平时鲜艳。',
    footnote: '毒饵投放常出现在整治期与居民投诉集中区域，对流浪动物与散养宠物都是直接威胁。',
    choices: [
      {
        id: 'avoid',
        label: '记住位置，再也不靠近',
        outcome: '第二天，你在同一位置看见一只不再动弹的同类。',
        effects: { hunger: -6, mood: -8, health: 2 },
      },
      {
        id: 'eat',
        label: '太香了，先吃一口',
        outcome: '不到半小时，你的胃开始抽搐，嘴里全是苦味。',
        effects: { health: -18, sick: true, hunger: 4, mood: -10 },
        risk: { chance: 0.2, healthLoss: 35, message: '你吐着白沫在墙根打滚，靠拼命喝水才熬到天亮。' },
      },
    ],
    weight: 6,
    conditions: { urbanTiers: ['metro-core', 'suburban-old', 'county-town', 'rural-village'] },
  },
  {
    id: 'ev-reg-snare',
    category: 'regulation',
    title: '草丛里的细线',
    body:
      '你的前脚被一根几乎看不见的{{human:铁丝|细而硬的东西}}绊住，越挣越紧。',
    footnote: '私设捕兽夹与钢丝套属违法行为，但在部分城乡结合部仍时有发生。',
    choices: [
      {
        id: 'chew',
        label: '低头咬断它',
        outcome: '你的牙磨出了血，线终于断了。脚腕上留了一圈红。',
        effects: { health: -8, energy: -8, mood: -4 },
      },
      {
        id: 'cry',
        label: '大声叫，等人来',
        outcome: '一个遛狗的人听见了，蹲下来帮你解开，还检查了你的脚。',
        effects: { health: -4, trust: 12, mood: 4 },
        risk: { chance: 0.12, healthLoss: 10, message: '线勒得太深，解开时带掉了一块皮。' },
      },
    ],
    weight: 5,
    conditions: { urbanTiers: ['suburban-old', 'county-town', 'rural-village'] },
  },
  {
    id: 'ev-reg-quarantine',
    category: 'regulation',
    title: '临时收容点',
    body:
      '你被带进一个有铁栏的地方，地上有消毒水，碗是新的。有人说七天后没人来领，就要{{human:处理|一个很轻的词}}。',
    footnote: '各地收容与认领期限不同，超过期限的处置方式也存在差异；芯片与登记是提高认领率的关键。',
    choices: [
      {
        id: 'charm',
        label: '对每个经过的人摇尾巴',
        outcome: '第三天，有人在栏外蹲了很久，然后填了一张表。',
        effects: { trust: 18, mood: 8, hunger: 12, energy: 4 },
      },
      {
        id: 'shrink',
        label: '缩在最里面的角落',
        outcome: '没有人注意到你。第七天早上，门开了，你被放回了原来的街区。',
        effects: { mood: -10, energy: 4, enforcementHeat: -8 },
      },
    ],
    weight: 4,
    conditions: { minEnforcementHeat: 55, species: 'dog' },
    oncePerLife: true,
  },
];
