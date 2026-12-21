import type { GameEvent } from '../../types';

/**
 * 习性专属事件：独行者 6 条 + 群居者 6 条。
 * 每条都只在对应习性光谱下进入事件池。
 */
export const SOCIAL_EVENTS: GameEvent[] = [
  /* ---------------- 独行者 ---------------- */
  {
    id: 'ev-social-solitary-vent',
    category: 'social',
    title: '独自占领的暖气夹层',
    body:
      '你在一栋楼的外墙夹层里找到一块能躺下的平台，下面就是暖气主管道。这里只够一只猫转身，正因为如此，没有谁跟你抢。',
    footnote: '独居型流浪猫倾向选择只能容纳单只个体的狭小空间，这既降低冲突，也意味着一旦被封堵就无处可退。',
    choices: [
      {
        id: 'claim',
        label: '把入口的气味重新标一遍',
        outcome: '你在入口的两侧都蹭了一遍。这个地方从今天起只属于你。',
        effects: { energy: 9, health: 3, mood: 6, shelterLevel: 2, familiarityDelta: 6, socialDelta: -6 },
      },
      {
        id: 'stay-alert',
        label: '睡得很浅，留一只耳朵朝外',
        outcome: '你睡了四个小时，醒了七次。但没有任何东西靠近。',
        effects: { energy: 5, mood: 1, health: 1 },
      },
    ],
    weight: 10,
    conditions: { socialHabits: ['solitary'], minAgeMonths: 5 },
  },
  {
    id: 'ev-social-solitary-empty-alley',
    category: 'social',
    title: '孤影穿过空巷',
    body:
      '整条巷子只有你。路灯把影子拉得很长，你走一步，影子就走一步。远处有一群同类在叫，声音叠在一起，你没有过去。',
    footnote: '群体活动能提高觅食效率与预警能力，但独居个体往往以避开竞争的方式获得更稳定的低密度资源。',
    choices: [
      {
        id: 'keep-walking',
        label: '沿着自己的路线继续走',
        outcome: '你走完了整条巷子，在每一个熟悉的转角停了两秒。安静得像在点名。',
        effects: { mood: 5, energy: -3, familiarityDelta: 6 },
      },
      {
        id: 'approach-call',
        label: '朝那群叫声走几步',
        outcome: '你在巷口停住。它们没有发现你，你也没有再往前。',
        effects: { mood: 2, socialDelta: 6, energy: -2 },
      },
    ],
    weight: 9,
    conditions: { socialHabits: ['solitary'], minAgeMonths: 4 },
  },
  {
    id: 'ev-social-solitary-fish',
    category: 'social',
    title: '拒绝分享的半条鱼',
    body:
      '你叼着半条鱼回到台阶上。一只比你小一圈的同类从墙后出来，停在两米外，没有靠近，也没有走。它的肋骨看得很清楚。',
    footnote: '资源独占在食物匮乏时是理性策略；但幼体与亚成体的营养不良，往往就发生在这样的两米距离上。',
    choices: [
      {
        id: 'eat-all',
        label: '转过身，把鱼吃完',
        outcome: '你吃得很干净，连骨头都咬碎了。它在你背后站了很久，最后走了。',
        effects: { hunger: 18, mood: -3, socialDelta: -14 },
      },
      {
        id: 'leave-tail',
        label: '吃到一半，把尾巴那段留下',
        outcome: '你走开三步，它才敢上前。它吃的时候一直抬头看你。',
        effects: { hunger: 12, mood: 4, socialDelta: 10 },
      },
      {
        id: 'drive-off',
        label: '冲它低吼，把它赶走',
        outcome: '它退得很快，撞翻了一个空瓶子。你继续吃，但味道没有刚才好了。',
        effects: { hunger: 17, energy: -3, mood: -5, socialDelta: -18, enforcementHeat: 2 },
      },
    ],
    weight: 9,
    conditions: { socialHabits: ['solitary'], minAgeMonths: 6 },
  },
  {
    id: 'ev-social-solitary-wound',
    category: 'social',
    title: '独自舔舐的旧伤口',
    body:
      '后腿上那道伤一直没好。你自己舔得到的地方都舔过了，舔不到的地方开始发烫、发臭。没有谁会替你舔那里。',
    footnote: '猫科动物依靠舔舐清洁伤口，但无法处理背部与尾根；无人照料的伤口感染是流浪动物慢性死亡的重要路径。',
    choices: [
      {
        id: 'keep-licking',
        label: '继续舔，把结痂舔开',
        outcome: '你舔到伤口又渗出血来，疼得抖了一下，但还是继续。',
        effects: { health: -6, mood: -3, energy: -4 },
        risk: { chance: 0.2, healthLoss: 10, message: '伤口开始化脓，你整夜都在发烫。' },
      },
      {
        id: 'rest-heal',
        label: '什么都不做，只是趴着不动',
        outcome: '你趴了整整两天，只喝了一点积水。第三天，肿消了一些。',
        effects: { energy: 10, health: 5, hunger: -10, mood: 2 },
      },
      {
        id: 'seek-help',
        label: '往那个总给你饭的人门口挪',
        outcome: '你在他门口趴了很久。他开门看见你的腿，蹲下来，看了很久。',
        effects: { trust: 8, mood: 4, health: 2, adoptionDelta: 0.01 },
      },
    ],
    weight: 9,
    conditions: { socialHabits: ['solitary'], requiredFlag: 'injured' },
  },
  {
    id: 'ev-social-solitary-cry',
    category: 'social',
    title: '隔墙听见同类的呼救',
    body:
      '一墙之隔，有只同类在叫，声音又细又急，中间夹着金属碰撞的响动。你听得出来那是什么——但它不在你的地盘上。',
    footnote: '被困动物（管道、地下室、空调外机）的呼救可持续数日；同类的回应有时能引导人类注意，也可能只是徒劳。',
    choices: [
      {
        id: 'ignore',
        label: '转身走开',
        outcome: '你走远了，那个声音还在。你在自己的窝里睡了一夜，中间醒了三次。',
        effects: { mood: -6, energy: 3, socialDelta: -8 },
      },
      {
        id: 'call-back',
        label: '贴着墙叫，回应它',
        outcome: '你们两个隔着墙叫了很久。第二天，有人循着声音找了过来。',
        effects: { mood: 5, energy: -6, socialDelta: 14, trust: 3 },
      },
      {
        id: 'dig',
        label: '试着从墙根的缝里挖',
        outcome: '你挖到爪子出血，缝只大了一点点。但你听见里面的声音靠近了。',
        effects: { energy: -12, health: -4, mood: 6, socialDelta: 16 },
        risk: { chance: 0.15, healthLoss: 8, message: '砖缝里的铁丝划开了你的脚垫，你瘸了两天。', injury: true },
      },
    ],
    weight: 8,
    conditions: { socialHabits: ['solitary'], minAgeMonths: 8 },
  },
  {
    id: 'ev-social-solitary-forgotten',
    category: 'social',
    title: '不被记住的独行老客',
    body:
      '你在这条街上住了很多年。今天有个新搬来的人指着你问邻居「这是谁家的」。邻居看了你一眼，说「不知道，一直在」。',
    footnote: '长期独居的流浪动物即使在同一区域生活多年，也常常没有归属记录；这也是它们在失踪与死亡时最难被察觉的原因。',
    choices: [
      {
        id: 'accept',
        label: '继续趴着，让他们说',
        outcome: '他们说完了，各自回家。天黑之前，这条街又只剩你一个。',
        effects: { mood: -1, energy: 4, familiarityDelta: 5 },
      },
      {
        id: 'follow-neighbor',
        label: '跟着那个邻居走一段',
        outcome: '他走了十几米才发现你，停下来说了句「你怎么这么黏人」。语气不坏。',
        effects: { mood: 6, trust: 6, energy: -3, adoptionDelta: 0.01 },
      },
      {
        id: 'leave-mark',
        label: '在楼道口的墙角再留下一道爪痕',
        outcome: '多了一道痕。也许没有人会注意到，但这条街确实又多了一点你的东西。',
        effects: { mood: 3, energy: -4, familiarityDelta: 8 },
      },
    ],
    weight: 8,
    conditions: { socialHabits: ['solitary'], minAgeMonths: 30 },
  },

  /* ---------------- 群居者 ---------------- */
  {
    id: 'ev-social-colony-manhole',
    category: 'social',
    title: '暖井盖上的背靠背',
    body:
      '供暖井盖是整个冬天最贵的地皮。三只同类已经占住了中间，看见你来，最外面那只往里挪了挪，腾出一条刚好够你侧躺的缝。',
    footnote: '群体越冬时动物会通过相互贴靠减少体表散热，这种「背靠背」的姿势能把热量损失降到最低，也让传染病更容易传播。',
    choices: [
      {
        id: 'squeeze-in',
        label: '挤进那条缝里',
        outcome: '背贴着背，温度很快就上来了。你听见旁边那只的呼吸慢慢变长。',
        effects: { energy: 12, health: 4, mood: 8, socialDelta: 10 },
      },
      {
        id: 'outer-edge',
        label: '只在最外圈卧下',
        outcome: '外圈没那么暖，但也不冷。你至少不是一个人过这一夜。',
        effects: { energy: 7, mood: 4, socialDelta: 4 },
      },
      {
        id: 'take-center',
        label: '往中间挤，把它们拱开',
        outcome: '有两只退了出去，在井盖边缘重新卧下。中间很暖，但你听见了低低的喉音。',
        effects: { energy: 14, mood: -3, socialDelta: -10, health: 2 },
        risk: { chance: 0.22, healthLoss: 7, message: '最外面那只终于动手了，你的耳朵被咬出一个口子。', injury: true },
      },
    ],
    weight: 11,
    conditions: { socialHabits: ['colony'], minAgeMonths: 4 },
  },
  {
    id: 'ev-social-colony-order',
    category: 'social',
    title: '群落里的分食秩序',
    body:
      '投喂的人刚走，七八只同类围过去，却没有一只先动。最壮的那只慢慢上前，吃了三口，才退开。轮到你了，你排在中后段。',
    footnote: '稳定投喂点会形成固定的进食顺序，这种等级结构能减少冲突；但地位低的个体长期摄入不足。',
    choices: [
      {
        id: 'wait-turn',
        label: '按顺序等着',
        outcome: '等到你时，盆里只剩不到三分之一。你吃完了，还被允许留在原地。',
        effects: { hunger: 10, mood: 3, socialDelta: 6, familiarityDelta: 4 },
      },
      {
        id: 'jump-queue',
        label: '插到前面去',
        outcome: '最壮的那只挡在你面前。你们对峙了几秒，它让开了半步。',
        effects: { hunger: 15, mood: 4, socialDelta: -12, enforcementHeat: 2 },
        risk: { chance: 0.3, healthLoss: 9, message: '它没让。你被压在地上，肩膀被咬穿了一个小孔。', injury: true },
      },
      {
        id: 'give-up',
        label: '退出去，自己去找别的',
        outcome: '你转身走了。在另一条巷子里，你翻到了半只馒头。',
        effects: { hunger: 7, energy: -6, mood: -3, socialDelta: -4, familiarityDelta: -2 },
      },
    ],
    weight: 10,
    conditions: { socialHabits: ['colony'], minAgeMonths: 6 },
  },
  {
    id: 'ev-social-colony-newcomer',
    category: 'social',
    title: '猫群里的外来者',
    body:
      '一只不认识的同类出现在墙角，毛很脏，尾巴夹着。群里的几只已经压低了身体。它没有退，也没有进攻，只是站在那里。',
    footnote: '外来个体进入稳定群体时通常先经历数日的对峙与观察；群体的接纳程度决定了它能否分享食源与越冬位置。',
    choices: [
      {
        id: 'accept',
        label: '走过去，闻了闻它的鼻子',
        outcome: '它僵了一下，然后回闻了你。那天晚上，它睡在了最外圈。',
        effects: { mood: 8, socialDelta: 14, trust: 3, hunger: -3 },
      },
      {
        id: 'join-chase',
        label: '跟着群体一起把它赶出去',
        outcome: '它跑得很快，一次都没有回头。巷口恢复了原来的秩序。',
        effects: { mood: 2, energy: -4, socialDelta: 8, hunger: 0 },
        risk: { chance: 0.15, healthLoss: 6, message: '它临走前反手抓了你一下，你的鼻梁上留了一道细痕。' },
      },
      {
        id: 'share',
        label: '把自己那份推到它面前',
        outcome: '它吃得很急，边吃边看你。群里其他几只都不太高兴。',
        effects: { hunger: -8, mood: 6, socialDelta: 16, health: 1 },
      },
    ],
    weight: 9,
    conditions: { socialHabits: ['colony'], minAgeMonths: 8 },
  },
  {
    id: 'ev-social-colony-night-patrol',
    category: 'social',
    title: '一起放风的夜巡',
    body:
      '夜里，群里四五只一起沿着院墙走。走在前面的那只停下来，后面的就都停下。没有谁下令，也没有谁掉队。这是你第一次觉得自己不是一个人在走路。',
    footnote: '群体巡行能显著提高对捕食者、车辆与人的早期预警效率，这也是群居个体意外死亡率更低的主要原因。',
    choices: [
      {
        id: 'walk-mid',
        label: '走在队伍中间',
        outcome: '你跟着它们的节奏走完了整条院墙。夜里什么都没发生，这本身就是好结果。',
        effects: { energy: -4, mood: 7, socialDelta: 10, familiarityDelta: 6 },
      },
      {
        id: 'take-lead',
        label: '抢到最前面',
        outcome: '你走在最前面，第一个闻到岔路口的味道。后面的都跟着你拐了弯。',
        effects: { energy: -6, mood: 9, socialDelta: 6, familiarityDelta: 8, enforcementHeat: 2 },
      },
      {
        id: 'break-off',
        label: '在半路自己走开',
        outcome: '你拐进另一条巷子。身后的脚步声越来越远，最后只剩自己的。',
        effects: { energy: -2, mood: -4, socialDelta: -10 },
      },
    ],
    weight: 9,
    conditions: { socialHabits: ['colony'], minAgeMonths: 6 },
  },
  {
    id: 'ev-social-colony-outbreak',
    category: 'social',
    title: '传染病在群里传开',
    body:
      '最先是一只小猫开始打喷嚏，眼睛糊住睁不开。三天后，井盖边的三只都在流鼻涕。你们睡得太近，谁也没能躲开。',
    footnote: '猫鼻气管炎与杯状病毒在密集群体中传播极快，共用食盆与水碗会显著提高感染率；幼猫死亡率最高。',
    choices: [
      {
        id: 'stay',
        label: '继续和它们挤在一起',
        outcome: '你的眼睛也开始发涩。但你没有被赶走，也没有赶走谁。',
        effects: { health: -10, mood: 2, socialDelta: 12, sick: true },
        risk: { chance: 0.35, healthLoss: 12, message: '你发了两天烧，连水都喝不下去。' },
      },
      {
        id: 'isolate',
        label: '自己挪到远处的管道里',
        outcome: '你独自待了五天。鼻塞慢慢好了，但回去时，井盖边已经换了新的面孔。',
        effects: { health: -3, energy: 4, mood: -6, socialDelta: -12, familiarityDelta: -4 },
      },
      {
        id: 'guard-water',
        label: '把水碗挪开，不许共用',
        outcome: '你把碗一个个推到不同的墙角。没有谁明白你的意思，但感染确实慢了下来。',
        effects: { health: 2, energy: -6, mood: 4, socialDelta: 6 },
      },
    ],
    weight: 8,
    conditions: { socialHabits: ['colony'], minAgeMonths: 8 },
  },
  {
    id: 'ev-social-colony-retreat',
    category: 'social',
    title: '群体决策的撤退',
    body:
      '打狗队从街口进来了。群里没有谁叫，最年长的那只先转身，往巷子深处走。其他的陆续跟上。你站在中间，前面是陌生的后退方向，后面是熟悉的窝。',
    footnote: '群体在遭遇威胁时的集体撤离通常由经验个体率先启动，跟随行为能降低个体的判断成本，但也可能把整个群体带向死路。',
    choices: [
      {
        id: 'follow-group',
        label: '跟上它们',
        outcome: '你们从后墙的缺口钻出去，一直走到河边。没有谁掉队。',
        effects: { energy: -10, enforcementHeat: -12, mood: 4, socialDelta: 10, familiarityDelta: -8 },
      },
      {
        id: 'stay-behind',
        label: '留下来，钻回自己的窝',
        outcome: '你缩在窝里听着脚步声过去。它们没有再回来叫你。',
        effects: { enforcementHeat: 8, mood: -6, socialDelta: -14, energy: 2 },
        risk: { chance: 0.2, healthLoss: 12, message: '一只长杆探进窝里，你被捅了出来，摔在地上。', injury: true },
      },
      {
        id: 'lead-away',
        label: '跑到队伍最前面，带它们走另一条路',
        outcome: '你带着它们从菜市场的后门绕出去。那条路更远，但没有人在等。',
        effects: { energy: -12, enforcementHeat: -14, mood: 9, socialDelta: 16, familiarityDelta: -4 },
      },
    ],
    weight: 8,
    conditions: { socialHabits: ['colony'], minAgeMonths: 10 },
  },
];
