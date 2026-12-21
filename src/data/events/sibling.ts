import type { GameEvent } from '../../types';

/**
 * V2.3 活同窝事件库（14 条，逐字纯手写）：
 * A. 幼年离窝前立人设（2 条，3–5 月龄）
 * B. 领地重逢与「一念改命」（7 条，同城、未跨省）
 * C. 短暂结伴日常与温柔散场（5 条，需 companionSiblingId 非空）
 * 全部正文使用 {{sibling}} 占位符注入焦点同窝特征，经 resolveEchoText 解析。
 */

/** 结伴期满散场事件的旗标：由引擎在倒计时归零时写入 flags */
export const COMPANION_PARTING_DUE_FLAG = 'companion-parting-due';

export const SIBLING_EVENTS: GameEvent[] = [
  /* ---------------- A. 幼年离窝前立人设 ---------------- */
  {
    id: 'ev-sib-infant-huddle',
    category: 'social',
    title: '纸箱裂开前的最后一夜',
    body:
      '寒风从纸箱裂缝里灌进来，{{sibling}} 缩在你身侧发抖。箱底已经湿透了，最里面那一层还留着一点白天的余温。',
    footnote: '幼崽期的体温共享显著提高整窝存活率，但最暖的位置只有一个，先占者能省下更多热量。',
    choices: [
      {
        id: 'yield-warmth',
        label: '把最里面暖和的位置让给它',
        outcome: '你把身体往箱口挪了挪，把里层让了出来。{{sibling}} 迷迷糊糊地贴上来，这一夜你们挤得很紧。',
        effects: { hunger: -2, mood: 4, trust: 2 },
        siblingAction: {
          appendMilestone: {
            text: '纸箱裂开前那晚，你把最暖的位置让给了它。',
            kind: 'encounter',
          },
        },
      },
      {
        id: 'keep-warmth',
        label: '抢先挤进最里层保住体力',
        outcome: '你抢先钻进了最里层。{{sibling}} 在外面挨了一夜风，天亮时仍在，只是离你远了半个箱身。',
        effects: { hunger: 3, mood: -2 },
        siblingAction: {
          appendMilestone: {
            text: '纸箱裂开前那晚，最暖的位置被你先占了。',
            kind: 'encounter',
          },
        },
      },
    ],
    weight: 14,
    conditions: { minAgeMonths: 3, maxAgeMonths: 4, siblingMatch: {} },
    oncePerLife: true,
  },
  {
    id: 'ev-sib-infant-split',
    category: 'social',
    title: '路口散开的那一天',
    body:
      '洒水车的水柱扫过墙根，驱赶的脚步声把一窝冲散。{{sibling}} 朝另一条街口跑去，边跑边回头看了一眼。',
    footnote: '一窝幼崽在断奶后通常在数周内各自扩散，气味记忆是它们日后相认的唯一线索。',
    choices: [
      {
        id: 'remember-scent',
        label: '回头轻唤一声，记住它的气味',
        outcome: '你朝着它的背影轻唤了一声。{{sibling}} 的尾巴晃了一下，那股奶味混着尘土的气息，你记住了。',
        effects: { mood: 3 },
        siblingAction: {
          appendMilestone: {
            text: '散伙那天，你在路口记住了它跑远的气味。',
            kind: 'encounter',
          },
        },
      },
      {
        id: 'dash-into-shadow',
        label: '低头先往暗处钻',
        outcome: '你贴着排水管钻进了暗处。等水声停了，路口已经空了。',
        effects: { mood: -2, energy: 2 },
        siblingAction: {
          appendMilestone: {
            text: '散伙那天，你先顾着躲，没回头看。',
            kind: 'encounter',
          },
        },
      },
    ],
    weight: 14,
    conditions: { minAgeMonths: 4, maxAgeMonths: 5, siblingMatch: {} },
    oncePerLife: true,
  },

  /* ---------------- B. 领地重逢与「一念改命」 ---------------- */
  {
    id: 'ev-sib-reunite-cold-save',
    category: 'social',
    title: '寒夜墙根缩成一团的旧气味',
    body:
      '风把雪粒子吹进墙根，你循着一丝旧奶味找过去——是 {{sibling}}。它瘦得肋骨毕露，缩成一小团，鼻尖上挂着冰碴，眼看熬不过这个冬天。',
    footnote: '流浪个体在严寒期的死亡率与体况高度相关，一次外来补食足以扭转是否越过存活阈值。',
    choices: [
      {
        id: 'share-half-meal',
        label: '把刚攒下的力气与食源分它一半',
        outcome:
          '你把攒下的半顿饭推到它鼻子跟前，又挤在它外侧替它挡了半夜风。天亮时，{{sibling}} 的呼吸稳了下来。',
        effects: { hunger: -18, energy: -10 },
        siblingAction: {
          setRelation: 'altered',
          alterFate: {
            fateType: 'stray',
            fate: '那个差点冻僵的冬天，是你在墙根分了它半顿饭。它熬过了那场雪，成了这条街沉默的老居民。',
            minSurvivedMonths: 48,
            alteredNote: '寒夜分食，拉它熬过了那个冬天',
          },
          appendMilestone: {
            text: '寒夜墙根，你把半顿饭分给了它。',
            kind: 'altered',
          },
        },
      },
      {
        id: 'warm-then-leave',
        label: '贴着它暖了一会儿，天亮前各自离开',
        outcome: '你贴着它躺了一会儿，把彼此身上那点余温匀了匀。天亮前你先起身，它没有跟上来。',
        effects: { mood: -4 },
        siblingAction: {
          setRelation: 'reunited',
          appendMilestone: {
            text: '寒夜里你们贴着暖了一会儿，天亮各自离开。',
            kind: 'encounter',
          },
        },
      },
    ],
    weight: 12,
    conditions: {
      months: [11, 12, 1, 2],
      minAgeMonths: 6,
      siblingMatch: { fateTypes: ['dead'], aliveAtCurrentAge: true, sameCity: true },
    },
    oncePerLife: true,
  },
  {
    id: 'ev-sib-reunite-yield-adoption',
    category: 'social',
    title: '航空箱前的退后半步',
    body:
      '巷口来了一双蹲下的手和一只敞开的航空箱，罐头的香味漫出来。{{sibling}} 远远看着不敢上前。你比它更熟悉人类的路数——只差半步。',
    footnote: '救助投放的收容位有限，先靠近者先获得机会；一次退让即是一次彻底的命运交换。',
    choices: [
      {
        id: 'step-back-yield',
        label: '往阴影里退半步，让它先凑过去',
        outcome:
          '你退进阴影里。{{sibling}} 犹豫了很久，终于朝那双手挪了过去。箱门合上之前，它朝你的方向望了一眼。',
        effects: { adoptionDelta: -0.02, hunger: -5, mood: 6 },
        siblingAction: {
          setRelation: 'altered',
          alterFate: {
            fateType: 'indoor',
            fate: '你在巷口退后了半步，把那双伸过来的手让给了它。后来它有了固定的碗、干净的毛和响亮的新名字。',
            minSurvivedMonths: 96,
            alteredNote: '巷口让步，把进屋的机会留给了它',
          },
          appendMilestone: {
            text: '巷口航空箱前，你退了半步，把机会让给了它。',
            kind: 'altered',
          },
        },
      },
      {
        id: 'step-up-first',
        label: '自己先迎上去蹭罐头',
        outcome: '你先蹭上了那双手。罐头见了底，{{sibling}} 在巷口看了一会儿，退回了街角。',
        effects: { hunger: 12, trust: 6, adoptionDelta: 0.025 },
        siblingAction: {
          setRelation: 'reunited',
          appendMilestone: {
            text: '巷口那罐罐头，你先迎了上去。',
            kind: 'encounter',
          },
        },
      },
    ],
    weight: 12,
    conditions: {
      minAgeMonths: 10,
      maxAgeMonths: 36,
      siblingMatch: { fateTypes: ['stray'], aliveAtCurrentAge: true, sameCity: true },
    },
    oncePerLife: true,
  },
  {
    id: 'ev-sib-reunite-divert-chase',
    category: 'social',
    title: '胡同口的捕网与哨声',
    body:
      '巡查车堵住了窄巷两头，手电的光柱乱晃。{{sibling}} 被吓得僵在墙角，捕网已经张开了口。',
    footnote: '集中清捕行动对巷道内的个体几乎是单向风险，突围成功率取决于是否有人分担追逐压力。',
    choices: [
      {
        id: 'make-diversion',
        label: '冲出巷口故意制造动静引开他们',
        outcome:
          '你从巷口另一头窜出去，撞翻了一摞空筐。哨声和脚步全朝你来了。等你在瓦堆后喘匀了气，{{sibling}} 已经不见了——巷子里静得像什么都没发生过。',
        effects: { energy: -14, enforcementHeat: 12 },
        risk: { chance: 0.2, healthLoss: 8, message: '引开追赶时被扫了一下', injury: true },
        siblingAction: {
          setRelation: 'altered',
          alterFate: {
            fateType: 'stray',
            fate: '胡同口那次抓捕里，你把追赶的脚步全引去了另一头。它趁乱逃出包围，在城南安稳活了下来。',
            minSurvivedMonths: 54,
            alteredNote: '引开追赶，替它挡下一劫',
          },
          appendMilestone: {
            text: '胡同口捕网前，你替它引开了追赶。',
            kind: 'altered',
          },
        },
      },
      {
        id: 'hold-breath',
        label: '贴着排水管屏息不动',
        outcome:
          '你把自己贴成管道的一部分。光柱扫过去三次，脚步声近了又远了。{{sibling}} 慌乱中窜向另一个路口，消失了。',
        effects: { enforcementHeat: -4, mood: -5 },
        siblingAction: {
          setRelation: 'reunited',
          appendMilestone: {
            text: '捕网收拢的那晚，你屏住呼吸目送它窜向未知路口。',
            kind: 'encounter',
          },
        },
      },
    ],
    weight: 12,
    conditions: {
      minAgeMonths: 6,
      siblingMatch: { fateTypes: ['lost', 'dead'], aliveAtCurrentAge: true, sameCity: true },
    },
    oncePerLife: true,
  },
  {
    id: 'ev-sib-reunite-window-indoor',
    category: 'social',
    title: '一楼防盗窗后的熟悉眼神',
    body:
      '一楼窗台的暖气片旁趴着一只同类：毛色油亮，颈间挂着铃铛项圈。它隔着纱窗看向街面——那双眼睛你认得，是 {{sibling}}。',
    footnote: '被收养个体的活动范围收缩至室内窗台，与街头同窝的联系通常止于一次隔窗对望。',
    choices: [
      {
        id: 'nose-through-screen',
        label: '跳上窗台沿，隔着纱窗碰一碰鼻子',
        outcome:
          '你跳上窗台沿。纱窗两边，两个鼻尖隔着网眼碰了碰。{{sibling}} 的喉咙里滚出一声很轻的呼噜，屋里有橘黄色的灯。',
        effects: { mood: 10, trust: 5 },
        siblingAction: {
          setRelation: 'reunited',
          appendMilestone: {
            text: '它隔着一楼纱窗看了你很久，屋里有橘黄色的灯。',
            kind: 'encounter',
          },
        },
      },
      {
        id: 'stand-then-go',
        label: '在楼下站了一会儿，转身走回夜色里',
        outcome:
          '你在楼下站了一会儿。窗台上的身影一直望着你，你转身走进夜色，谁也没有出声。',
        effects: { mood: 3, socialDelta: -4 },
        siblingAction: {
          setRelation: 'reunited',
          appendMilestone: {
            text: '你在它窗下站了一会儿，转身走回夜色。',
            kind: 'encounter',
          },
        },
      },
    ],
    weight: 11,
    conditions: {
      minAgeMonths: 8,
      siblingMatch: { fateTypes: ['indoor'], aliveAtCurrentAge: true, sameCity: true },
    },
    oncePerLife: true,
  },
  {
    id: 'ev-sib-reunite-territory-meet',
    category: 'social',
    title: '熟地盘里的那股旧奶味',
    body:
      '你在自己的地盘巡到一半，忽然听见熟悉的动静——{{sibling}} 就在这里落了脚。隔着半条巷子，它也停下了脚步，鼻子朝你的方向抬了抬。',
    footnote: '同窝个体的气味记忆可持续数年，重叠领地内的重逢往往先于任何可见信号发生。',
    choices: [
      {
        id: 'start-companion',
        label: '凑过去互相闻一闻，这阵子结伴搭个伙',
        outcome:
          '你凑了过去。两个鼻尖碰了碰，旧奶味还在。{{sibling}} 没有躲，尾尖轻轻搭了一下你的前爪——这阵子，就一起过了。',
        effects: { mood: 8, socialDelta: 6 },
        siblingAction: {
          setRelation: 'reunited',
          startCompanion: { months: 4 },
          appendMilestone: {
            text: '你们在自己的地盘重逢，结伴搭了伙。',
            kind: 'encounter',
          },
        },
      },
      {
        id: 'nod-across-alley',
        label: '隔着半条巷子互相点个头，各守各的一边',
        outcome:
          '你们隔着半条巷子对望了一会儿，各自低头继续巡各自的那条线。此后常能在拐角碰见，谁也不越界。',
        effects: { familiarityDelta: 4, mood: 4 },
        siblingAction: {
          setRelation: 'reunited',
          appendMilestone: {
            text: '同一条巷子里，你们各自守着一边。',
            kind: 'encounter',
          },
        },
      },
    ],
    weight: 10,
    conditions: {
      minAgeMonths: 6,
      siblingMatch: {
        fateTypes: ['stray'],
        relation: ['unseen', 'scented', 'reunited'],
        sameTerritory: true,
        aliveAtCurrentAge: true,
        sameCity: true,
      },
    },
  },
  {
    id: 'ev-sib-reunite-food-share',
    category: 'social',
    title: '同一块纸板上的剩饭',
    body:
      '夜市收摊后的墙根铺着一张饭纸，剩了半盒炒面。你和 {{sibling}} 从两头同时停在了纸板边缘，谁也没有先动口。',
    footnote: '食物竞争是流浪个体关系走向的分水岭：分食建立联结，独占确立距离。',
    choices: [
      {
        id: 'share-the-cardboard',
        label: '让出大半边，并排一起吃',
        outcome:
          '你退开大半边纸板。{{sibling}} 迟疑了一下，凑过来并排吃了。吃得慢，但谁也没有催谁。',
        effects: { hunger: 8, mood: 8, socialDelta: 6 },
        siblingAction: {
          setRelation: 'reunited',
          startCompanion: { months: 4 },
          appendMilestone: {
            text: '同一块纸板上，你们并排吃过一顿饭。',
            kind: 'encounter',
          },
        },
      },
      {
        id: 'snatch-the-big-piece',
        label: '低吼一声先叼走最大块',
        outcome:
          '你低吼了一声，叼走最大的一块退到墙角。{{sibling}} 在纸板另一头吃了点剩下的，吃完就走了。',
        effects: { hunger: 18, socialDelta: -8, mood: -3 },
        siblingAction: {
          setRelation: 'reunited',
          appendMilestone: {
            text: '剩饭纸板前，你叼走了最大块。',
            kind: 'encounter',
          },
        },
      },
    ],
    weight: 11,
    conditions: {
      minAgeMonths: 6,
      siblingMatch: { fateTypes: ['stray'], sameCity: true, aliveAtCurrentAge: true },
    },
    oncePerLife: true,
  },
  {
    id: 'ev-sib-scent-faded-echo',
    category: 'social',
    title: '墙根底下快散尽的旧气味',
    body:
      '一处避风角里，你忽然闻到一丝极淡的、属于 {{sibling}} 的旧气味。你循着找了一圈，只有几枚被雨水泡软的旧爪印，再没有新鲜的。',
    footnote: '气味标记在自然条件下数周内衰减，无法溯源的旧气味通常意味着个体已长期离开该区域。',
    choices: [
      {
        id: 'sit-with-the-echo',
        label: '在避风角坐一会儿',
        outcome:
          '你在那枚旧爪印旁边坐了很久，风把那点气味一点一点带散。起身时，你把这里记进了巡街路线。',
        effects: { mood: -4, familiarityDelta: 3 },
        siblingAction: {
          appendMilestone: {
            text: '避风角的旧气味散尽前，你在旁边坐了很久。',
            kind: 'scent',
          },
        },
      },
    ],
    weight: 9,
    conditions: {
      minAgeMonths: 8,
      siblingMatch: { fateTypes: ['dead', 'lost'], relation: ['parted'], sameCity: true },
    },
    oncePerLife: true,
  },

  /* ---------------- C. 短暂结伴日常与温柔散场 ---------------- */
  {
    id: 'ev-sib-comp-warmth',
    category: 'social',
    title: '寒风夜里背靠背挤成一团',
    body:
      '避风窝里，你和 {{sibling}} 背靠着背挤成一团。它舔干了你后颈上没干透的毛，你把尾巴搭在它冻凉的爪子上。',
    footnote: '挤靠取暖可显著降低夜间个体失温速率，是结伴期最直接的生存收益。',
    choices: [
      {
        id: 'sleep-back-to-back',
        label: '就这么睡去',
        outcome: '风在窝外刮了一整夜。窝里两只，谁的背都没有凉下来。',
        effects: { health: 5, energy: 8, mood: 10 },
      },
    ],
    weight: 9,
    conditions: { siblingMatch: { isCompanion: true, sameTerritory: true } },
  },
  {
    id: 'ev-sib-comp-watch',
    category: 'social',
    title: '一个翻食、一个在路口望风',
    body:
      '垃圾清运点刚倒下新袋。{{sibling}} 低头翻找，你蹲在路口——不用商量，分工就自己长成了这样。',
    footnote: '轮流警戒显著提升觅食效率并降低被捕风险，是群居习性的核心收益结构。',
    choices: [
      {
        id: 'keep-the-shift',
        label: '守住这个默契',
        outcome: '它翻到什么，会先抬头看你一眼。这个晚上，巷子里没有一只手电筒照进来。',
        effects: { hunger: 14, enforcementHeat: -6, familiarityDelta: 6 },
      },
    ],
    weight: 9,
    conditions: { siblingMatch: { isCompanion: true, sameTerritory: true } },
    oncePerLife: true,
  },
  {
    id: 'ev-sib-comp-play',
    category: 'social',
    title: '午后空地的一片塑料袋',
    body:
      '一片被风卷着的塑料袋掠过空地，{{sibling}} 第一个扑了上去。你追着它扑，两个影子在空地上滚成一团。',
    footnote: '游戏行为在幼年期之后仍然保留于关系紧密的个体之间，具有维持联结与缓解压力的双重功能。',
    choices: [
      {
        id: 'chase-the-bag',
        label: '追着它扑那片袋子',
        outcome:
          '塑料袋最后挂在矮枝上，你们俩瘫在空地中央喘气。有那么十分钟，像回到还没离开纸箱的时候。',
        effects: { mood: 12, energy: -4, trust: 3 },
      },
    ],
    weight: 9,
    conditions: { siblingMatch: { isCompanion: true, sameTerritory: true } },
    oncePerLife: true,
  },
  {
    id: 'ev-sib-comp-part-adopt',
    category: 'social',
    title: '有人只带走了一个',
    body:
      '常来投喂的好心人蹲下来，轻轻地抱起了 {{sibling}}。它在你看得见的高度回头望了一眼，被裹进了一条干净的毛巾里。',
    footnote: '投喂人对个体的选择往往基于亲昵度，结伴中更亲近人的那只先获得进屋机会。',
    choices: [
      {
        id: 'watch-the-door',
        label: '在三步外目送车门合上',
        outcome:
          '你在三步外坐得端正。车门合上之前，{{sibling}} 的鼻子在玻璃上贴了一下。你朝那个方向望了很久。',
        effects: { mood: 2 },
        siblingAction: {
          endCompanion: {
            relation: 'altered',
            note: '投喂人抱走了它。你们作伴的日子，到车门合上为止。',
          },
          alterFate: {
            fateType: 'indoor',
            fate: '作伴的日子里，常来投喂的好心人看中了你这位伙伴。它被抱进了一条干净的毛巾里，从此有了屋檐和名字。',
            minSurvivedMonths: 72,
            alteredNote: '结伴期满，被投喂人接进了家门',
          },
          appendMilestone: {
            text: '有人只带走了它。你在三步外目送车门合上。',
            kind: 'altered',
          },
        },
      },
      {
        id: 'chase-the-tail',
        label: '跟着车尾跑过半条街',
        outcome:
          '你追着车尾跑过半条街，直到拐角把它甩出视线。回到老窝时天已经黑了，食盆边上空出一个位置。',
        effects: { mood: 4, energy: -4 },
        siblingAction: {
          endCompanion: {
            relation: 'altered',
            note: '它被带走那天，你追着车尾跑过半条街。',
          },
          alterFate: {
            fateType: 'indoor',
            fate: '常来投喂的好心人抱走了它。你追出半条街也没能追上车。后来它有了屋檐、名字和一扇看得见街的窗。',
            minSurvivedMonths: 72,
            alteredNote: '结伴期满，被投喂人接进了家门',
          },
          appendMilestone: {
            text: '它被带走那天，你追着车尾跑过半条街。',
            kind: 'altered',
          },
        },
      },
    ],
    weight: 10,
    conditions: {
      requiredFlag: COMPANION_PARTING_DUE_FLAG,
      siblingMatch: { isCompanion: true, sameTerritory: true },
    },
  },
  {
    id: 'ev-sib-comp-part-drift',
    category: 'social',
    title: '拐角之后，各自走上了不同的路',
    body:
      '一场傍晚的暴雨把你们隔开在马路两端。你躲进屋檐，看 {{sibling}} 在对面水幕里站了一会儿，然后低着头走进了雨里。',
    footnote: '结伴关系常因领地漂移或天气阻隔自然稀释，散场通常没有明确的告别时点。',
    choices: [
      {
        id: 'let-the-rain-decide',
        label: '望着空荡荡的街角',
        outcome:
          '雨停之后，你再回到那个街角，对面的屋檐下已经空了。你们没有约过什么，所以也谈不上失约。',
        effects: { mood: -4, familiarityDelta: 4 },
        siblingAction: {
          endCompanion: {
            relation: 'parted',
            note: '一场暴雨之后，你们各自走上了不同的路。',
          },
          appendMilestone: {
            text: '暴雨隔开你们那天，对面街角慢慢空了。',
            kind: 'encounter',
          },
        },
      },
    ],
    weight: 10,
    conditions: {
      requiredFlag: COMPANION_PARTING_DUE_FLAG,
      siblingMatch: { isCompanion: true, sameTerritory: true },
    },
  },
];
