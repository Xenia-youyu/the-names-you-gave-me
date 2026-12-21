import type { GameEvent } from '../../types';

/** 通用街头事件：构成流浪期日常的主体事件池 */
export const GENERIC_EVENTS: GameEvent[] = [
  {
    id: 'ev-generic-kind-auntie',
    category: 'generic',
    title: '拎着塑料袋的阿姨',
    body:
      '她每天这个点经过，袋子里有{{human:猫粮|硬硬的小颗粒}}。看见你，她停下来，把东西倒在墙角的砖上。',
    footnote: '固定投喂者往往是流浪动物最稳定的生存支撑，也承担着邻里投诉的主要压力。',
    choices: [
      {
        id: 'approach',
        label: '走过去，在她脚边吃',
        outcome: '她小声说了句什么，你没有听懂，但语气是软的。',
        effects: { hunger: 16, trust: 10, mood: 6, gainName: { name: '咪咪', giver: '固定投喂的阿姨' } },
        envOutcomes: [
          {
            when: { territories: ['campus'] },
            outcome: '她其实不是阿姨，是背着书包的学生。她把猫粮倒在台阶上，蹲着看你吃完，才小跑着去上课。',
            effects: { hunger: 16, trust: 12, mood: 7, adoptionDelta: 0.015, gainName: { name: '小满', giver: '每天绕路的女生' } },
            footnote: '高校学生的投喂往往随学期起落，毕业季是校园动物最容易断粮的节点。',
          },
          {
            when: { territories: ['rural-field'] },
            outcome: '她把半碗剩饭倒进院坝的石槽里，顺手摸了摸你的后颈。屋里有人喊她，她应了一声才走。',
            effects: { hunger: 17, trust: 9, mood: 6, familiarityDelta: 4 },
          },
        ],
      },
      {
        id: 'wait',
        label: '等她走远再吃',
        outcome: '饭还是热的。你吃完后，在砖上留下了自己的气味。',
        effects: { hunger: 12, trust: 4 },
      },
    ],
    weight: 12,
    conditions: { minAgeMonths: 5 },
  },
  {
    id: 'ev-generic-boy-stone',
    category: 'generic',
    title: '一颗飞来的石子',
    body:
      '几个孩子站在十米外，其中一个弯腰捡起了什么。你听见{{human:笑声|尖锐的、往上扬的声音}}。',
    footnote: '未成年人针对流浪动物的骚扰多出于好奇与模仿，缺乏成年人引导时会反复发生。',
    choices: [
      {
        id: 'dodge',
        label: '立刻躲到车后',
        outcome: '石子打在铁皮上，声音很响。你等到他们走了才出来。',
        effects: { energy: -6, mood: -5, trust: -4 },
      },
      {
        id: 'face',
        label: '站着不动，看着他们',
        outcome: '他们对视了一下，石子没扔出来，转身跑了。',
        effects: { mood: 2, trust: -2, enforcementHeat: 2 },
        risk: { chance: 0.25, healthLoss: 10, message: '石子打在你的肋骨上，你疼得缩成一团。' },
      },
    ],
    weight: 8,
  },
  {
    id: 'ev-generic-dog-chase',
    category: 'generic',
    title: '有绳子的和没绳子的',
    body:
      '一只没拴绳的狗从街对面冲过来，主人在后面喊。它的牙齿离你的后腿只有半个身位。',
    footnote: '未拴绳犬只的追逐是流浪动物外伤与应激的常见来源，也常引发连锁投诉。',
    choices: [
      {
        id: 'climb',
        label: '跳上围墙',
        outcome: '你爬上了墙头，它在下面对着墙叫了很久。',
        effects: { energy: -10, health: -2, mood: -4 },
        requires: { species: 'cat' },
      },
      {
        id: 'run',
        label: '贴着车流跑',
        outcome: '你钻进两辆停着的车之间，它被主人叫住了。',
        effects: { energy: -14, health: -4 },
        risk: { chance: 0.15, healthLoss: 16, message: '你被扑倒，肩胛上被咬穿了一个小孔。', injury: true },
      },
      {
        id: 'stand',
        label: '转身，压低身体',
        outcome: '它在你面前刹住，犹豫了一下，被主人拉走了。',
        effects: { mood: 4, energy: -4, health: -2 },
        requires: { species: 'dog' },
      },
    ],
    weight: 9,
  },
  {
    id: 'ev-generic-fish-head',
    category: 'generic',
    title: '鱼摊边的东西',
    body:
      '鱼摊收摊后，地上留着几个{{human:鱼头|腥味很重的东西}}和一堆鳞片。老板正在冲水。',
    footnote: '水产摊位是优质蛋白来源，但鱼刺与腐败同样带来消化道与中毒风险。',
    choices: [
      {
        id: 'grab',
        label: '叼一个就跑',
        outcome: '你在墙角把鱼头啃得很干净，刺扎了嘴，但很值。',
        effects: { hunger: 14, health: -3, mood: 4 },
        envOutcomes: [
          {
            when: { territories: ['wet-market'] },
            outcome: '案板下还有一整条被剔剩的鱼骨。你在排水沟边啃了很久，连腮边的碎肉都没放过。',
            effects: { hunger: 20, health: -2, mood: 6, familiarityDelta: 3 },
            footnote: '水产摊位的边角料在收摊后一小时内科可供多只动物取食，是市场生态链的底端资源。',
          },
          {
            when: { territories: ['town-alley'] },
            outcome: '你叼着鱼头跑进老街的骑楼下。一个晒菜的老人看了你一眼，把脚边的小板凳往里挪了挪。',
            effects: { hunger: 13, health: -2, mood: 5, trust: 3 },
          },
        ],
      },
      {
        id: 'wait',
        label: '等他冲完水再过去',
        outcome: '水把大部分都冲走了，你只捡到一点碎肉。',
        effects: { hunger: 6, energy: -2 },
      },
    ],
    weight: 8,
  },
  {
    id: 'ev-generic-supermarket-back',
    category: 'generic',
    title: '超市后门的纸箱',
    body:
      '后门堆着刚拆的纸箱，有的还带着{{human:熟食|油润的香气}}。一个穿围裙的人正在抽烟。',
    footnote: '大型商超后门的临期食品与包装残余，是城市流浪动物热量最集中的来源之一。',
    choices: [
      {
        id: 'search',
        label: '翻纸箱',
        outcome: '你翻到半只烤鸡架，还有一盒被压扁的蛋糕。',
        effects: { hunger: 20, mood: 8, energy: -4 },
        envOutcomes: [
          {
            when: { territories: ['commercial-street'] },
            outcome: '纸箱里是刚下架的临期便当，塑封还没破。你咬开一个，米饭还是软的。',
            effects: { hunger: 24, mood: 9, energy: -3, health: 1 },
            footnote: '商超临期食品下架后会集中丢弃，塑封完好时是相对安全的食物来源。',
          },
          {
            when: { territories: ['old-compound'] },
            outcome: '纸箱是住户搬家剩下的，里面只有旧衣服和一个空的饼干盒。你趴在衣服上睡了一会儿。',
            effects: { hunger: 5, mood: 4, energy: 2, shelterLevel: 1 },
          },
        ],
      },
      {
        id: 'beg',
        label: '坐在他面前',
        outcome: '他看了你一会儿，从袋子里拿出一个还热的包子。',
        effects: { hunger: 12, trust: 8, mood: 4 },
      },
    ],
    weight: 9,
  },
  {
    id: 'ev-generic-car-hood',
    category: 'generic',
    title: '车顶的太阳',
    body:
      '一辆停了很久的车，引擎盖被晒得温热。你跳上去，把身体摊开，{{human:太阳|一团贴在毛上的暖}}把眼睛压得睁不开。',
    footnote: '车辆顶部与引擎盖是常见的晒太阳位置，车主的容忍度决定了这种休息能否重复。',
    choices: [
      {
        id: 'nap',
        label: '睡一觉',
        outcome: '你睡到太阳偏西。醒来时，车主站在旁边看着你，没有赶。',
        effects: { energy: 14, mood: 8, health: 3 },
        envOutcomes: [
          {
            when: { territories: ['industrial-yard'] },
            outcome: '货车车厢的铁皮被晒了一整天，暖得像炕。你睡到有人来装货，才从缝隙里跳下去。',
            effects: { energy: 16, mood: 9, health: 4, familiarityDelta: 3 },
          },
          {
            when: { territories: ['rural-field'] },
            outcome: '你跳上的是一辆农用三轮的车斗。太阳把铁皮晒得刚好，稻草的味道混在里面。',
            effects: { energy: 15, mood: 8, health: 4 },
          },
        ],
      },
      {
        id: 'leave',
        label: '听到脚步就下来',
        outcome: '你提前跳下车，车主甚至没发现你来过。',
        effects: { energy: 6, mood: 3 },
      },
    ],
    weight: 7,
  },
  {
    id: 'ev-generic-pigeon',
    category: 'generic',
    title: '一群会飞的东西',
    body:
      '广场上落着一群{{human:鸽子|灰色的、会突然飞起来的鸟}}。它们低头啄食，离你只有几步。',
    footnote: '城市鸟类与流浪猫的捕食关系，是生态与动物福利讨论中常见的争议点。',
    choices: [
      {
        id: 'hunt',
        label: '伏低，慢慢靠近',
        outcome: '你扑空了，但它们飞起来时掉了两根羽毛，也够你玩一会儿。',
        effects: { energy: -6, hunger: 2, mood: 4 },
        requires: { species: 'cat' },
      },
      {
        id: 'watch',
        label: '趴在一边看',
        outcome: '你看了很久，最后睡着了。',
        effects: { energy: 4, mood: 2 },
      },
    ],
    weight: 6,
  },
  {
    id: 'ev-generic-rain-shelter',
    category: 'generic',
    title: '屋檐下的两个人',
    body:
      '雨下大了，屋檐下站着两个人。其中一个低头看见你，往旁边挪了挪，让出了一小块干地。',
    footnote: '这种微小的让位，是城市里最常见也最不被记录的善意。',
    choices: [
      {
        id: 'share',
        label: '走过去，蹲在那块干地上',
        outcome: '你们三个一起等雨停，谁也没有说话。',
        effects: { energy: 8, mood: 8, trust: 6, health: 2 },
        envOutcomes: [
          {
            when: { territories: ['commercial-street'] },
            outcome: '屋檐其实是便利店的灯箱下面。门一开，暖气混着雨汽扑出来，你们一起往里挪了半步。',
            effects: { energy: 10, mood: 9, trust: 8, health: 3, adoptionDelta: 0.01 },
          },
          {
            when: { territories: ['old-compound'] },
            outcome: '这是单元门的雨棚下。有人上楼时顺手把门带开了一点，让楼道里的暖气漏出来。',
            effects: { energy: 9, mood: 7, trust: 7, health: 2, familiarityDelta: 3 },
            footnote: '老小区单元门的门缝是雨夜最容易被忽视的庇护所，也常是邻里态度最直接的体现。',
          },
        ],
      },
      {
        id: 'leave',
        label: '冒雨走开',
        outcome: '你淋着雨回到自己的窝，抖了很久。',
        effects: { health: -4, energy: -4, mood: -2 },
      },
    ],
    weight: 8,
  },
  {
    id: 'ev-generic-night-market',
    category: 'generic',
    title: '夜市的脚边',
    body:
      '油锅响得厉害，{{human:烤串|焦香的、带辣的}}的味道一层压一层。有人把一颗掉在地上的丸子踢到你面前。',
    footnote: '夜市食源密集但高盐高油，长期以此为主食的流浪动物肠胃问题更常见。',
    choices: [
      {
        id: 'eat',
        label: '吃掉',
        outcome: '丸子还很烫，你一边哈气一边吃完了。',
        effects: { hunger: 12, health: -3, mood: 6 },
        envOutcomes: [
          {
            when: { territories: ['wet-market'] },
            outcome: '卖鱼丸的摊主直接把漏勺里剩下的几颗倒在你面前的纸上，说「凉了没人要」。',
            effects: { hunger: 18, health: -1, mood: 8, trust: 4 },
            footnote: '夜市收摊前的边角料往往被直接倒给附近的动物，这种默契比正式投喂更稳定。',
          },
          {
            when: { territories: ['commercial-street'] },
            outcome: '你刚把丸子叼起来，就听见有人喊「别在这儿」。你叼着它跑到马路对面的绿化带才吃完。',
            effects: { hunger: 10, health: -2, mood: 2, enforcementHeat: 4 },
          },
        ],
      },
      {
        id: 'more',
        label: '继续在桌间穿行',
        outcome: '你又被踢了两颗，还被一个醉汉摸了一把。',
        effects: { hunger: 18, mood: 4, enforcementHeat: 3 },
      },
    ],
    weight: 9,
    conditions: { urbanTiers: ['metro-core', 'suburban-old', 'county-town'] },
  },
  {
    id: 'ev-generic-tourist-photo',
    category: 'generic',
    title: '举起手机的人',
    body:
      '有人蹲下来对着你拍，嘴里说着{{human:好可爱|两个上扬的音节}}。你只是坐在原地，看她的镜头。',
    footnote: '被拍摄与被观看，是流浪动物与城市之间最常见的单向关系。',
    choices: [
      {
        id: 'pose',
        label: '坐正，让她拍',
        outcome: '她拍了很多张，走的时候放下一小袋饼干。',
        effects: { hunger: 8, mood: 6, trust: 4 },
      },
      {
        id: 'turn',
        label: '转过头',
        outcome: '照片里只有你的背影。她笑着说了句什么，走了。',
        effects: { mood: 1 },
      },
    ],
    weight: 6,
  },
  {
    id: 'ev-generic-lost-toy',
    category: 'generic',
    title: '被丢掉的玩偶',
    body:
      '垃圾桶边躺着一只旧玩偶，绒毛已经结块。你闻了闻，有别人的味道，也有{{human:一个小孩|小小的、甜甜的气味}}。',
    footnote: '气味是动物理解世界的主要方式，也是它们与人类记忆之间最直接的连接。',
    choices: [
      {
        id: 'keep',
        label: '把它拖回窝里',
        outcome: '你叼着它走了很久。它躺在你的窝边，像另一个不会动的同伴。',
        effects: { mood: 8, energy: -4 },
      },
      {
        id: 'leave',
        label: '闻一下就走',
        outcome: '你很快失去了兴趣，继续往有饭味的地方去。',
        effects: { mood: 1 },
      },
    ],
    weight: 5,
  },
  {
    id: 'ev-generic-construction',
    category: 'generic',
    title: '围挡里的空地',
    body:
      '工地围挡有一处缺口，里面是刚挖开的土和{{human:钢筋|一根根生锈的骨头}}。很安静，也没人管。',
    footnote: '在建工地的空隙既是庇护所，也布满钢筋、深坑与施工机械带来的风险。',
    choices: [
      {
        id: 'enter',
        label: '钻进去占个角落',
        outcome: '你在水泥管里睡了一整天，没有人来打扰。',
        effects: { energy: 14, shelterLevel: 2, mood: 6 },
        risk: { chance: 0.12, healthLoss: 14, message: '你被一根翘起的钢筋划开前腿，血把土染黑了。', injury: true },
      },
      {
        id: 'avoid',
        label: '不进去',
        outcome: '你绕开围挡，继续在街上找。',
        effects: { energy: -2 },
      },
    ],
    weight: 7,
  },
  {
    id: 'ev-generic-vet-clinic',
    category: 'generic',
    title: '玻璃门里的白大褂',
    body:
      '门里飘出{{human:消毒水|冷冷的、干净的味道}}。一个穿白大褂的人看见你，推开门，蹲了下来。',
    footnote: '部分宠物医院会为流浪动物提供低价或公益诊疗，但资源与床位长期紧张。',
    choices: [
      {
        id: 'enter',
        label: '让他抱进去',
        outcome: '他检查了你的牙、耳朵和肚子，剪了耳标，还给你打了针。',
        effects: { health: 16, neutered: true, trust: 10, mood: 2, energy: -4 },
      },
      {
        id: 'flee',
        label: '闻到味道就退开',
        outcome: '你退到街对面。门关上了。',
        effects: { trust: -4, energy: -2 },
      },
    ],
    weight: 6,
    conditions: { minAgeMonths: 8 },
    oncePerLife: true,
  },
  {
    id: 'ev-generic-trash-sorter',
    category: 'generic',
    title: '垃圾分类督导员',
    body:
      '垃圾桶旁站着戴红袖章的人，手里有一根{{human:夹子|长长的、会开合的东西}}。他看了你一眼，敲了敲桶盖。',
    footnote: '垃圾分类点位的人流与开放时间稳定，构成了流浪动物可预测的觅食时钟。',
    choices: [
      {
        id: 'wait',
        label: '等他把桶盖打开',
        outcome: '他掀开盖子，从里面挑出几块骨头丢在地上，又盖上了。',
        effects: { hunger: 14, trust: 6, enforcementHeat: 2 },
      },
      {
        id: 'leave',
        label: '走开，不想被注意',
        outcome: '你转身离开，去别的点位碰运气。',
        effects: { mood: -1, energy: -4 },
      },
    ],
    weight: 7,
    conditions: { urbanTiers: ['metro-core', 'suburban-old', 'county-town'] },
  },
  {
    id: 'ev-generic-security-guard',
    category: 'generic',
    title: '岗亭里的保安',
    body:
      '他坐在岗亭里，脚边有一个饭盒。你蹲在门外，只是看着，没有叫。',
    footnote: '小区与园区保安是流浪动物日常接触最频繁的「制度性人类」之一。',
    choices: [
      {
        id: 'sit',
        label: '安静地坐着',
        outcome: '他吃了一半，把剩下的连同饭盒一起推到你面前。',
        effects: { hunger: 16, trust: 8, mood: 4 },
      },
      {
        id: 'call',
        label: '轻轻叫一声',
        outcome: '他抬头看了你一会儿，叹了口气，还是把饭盒推了出来。',
        effects: { hunger: 12, trust: 5, enforcementHeat: 2 },
      },
    ],
    weight: 8,
  },
  {
    id: 'ev-generic-other-stray',
    category: 'generic',
    title: '一只很老的同类',
    body:
      '它的毛很脏，走路很慢，眼睛上有一层白。它没有看你，只是在你常走的墙根坐下。',
    footnote: '老年流浪动物往往被族群排斥，也常是传染病与寄生虫的集中个体。',
    choices: [
      {
        id: 'share',
        label: '让出一半食物',
        outcome: '它吃了很久，最后把头靠在自己的爪子上睡着了。',
        effects: { hunger: -8, mood: 12, trust: 4 },
      },
      {
        id: 'chase',
        label: '低吼，让它离开',
        outcome: '它慢慢站起来，走了。第二天，同一个位置空了。',
        effects: { hunger: 4, mood: -6 },
      },
      {
        id: 'stay',
        label: '在它旁边趴下',
        outcome: '你们隔着一米，一起晒了一下午太阳。',
        effects: { mood: 8, energy: 6, health: 2 },
      },
    ],
    weight: 8,
  },
  {
    id: 'ev-generic-food-bowl',
    category: 'generic',
    title: '门口的猫粮碗',
    body:
      '一户人家的门口放着一只浅口碗，里面有{{human:猫粮|干燥的小圆粒}}和清水。门缝里透出电视的声音。',
    footnote: '「门口放碗」是城市居民参与流浪动物救助最普遍、也最隐蔽的方式。',
    choices: [
      {
        id: 'eat',
        label: '吃完，快点离开',
        outcome: '你吃得很急，水也喝够了。走时把碗碰得响了一声。',
        effects: { hunger: 18, trust: 4, enforcementHeat: 3 },
      },
      {
        id: 'wait',
        label: '先在附近等一会',
        outcome: '门开了，一个老人出来添了一勺，看见你，说「吃吧」。',
        effects: { hunger: 16, trust: 10, mood: 5, gainName: { name: '咪咪', giver: '门口放碗的老人' } },
      },
    ],
    weight: 9,
    conditions: { urbanTiers: ['metro-core', 'suburban-old', 'county-town'] },
  },
  {
    id: 'ev-generic-thunder',
    category: 'generic',
    title: '雷声滚过来',
    body:
      '第一声雷落下时，你的身体先动了。你钻进一处没窗的地下室，里面全是{{human:旧家具|散发霉味的木头}}。',
    footnote: '雷暴期间动物应激反应强烈，躲入陌生空间后走失的概率上升。',
    choices: [
      {
        id: 'hide',
        label: '缩在旧沙发后面',
        outcome: '雷声一阵一阵。你抖到后半夜，雨停后才敢出去。',
        effects: { energy: 6, mood: -6, health: -2 },
      },
      {
        id: 'back',
        label: '冒雨回自己的窝',
        outcome: '你凭着记忆摸回去，浑身湿透，但睡在了熟悉的气味里。',
        effects: { health: -6, mood: 4, energy: -6 },
      },
    ],
    weight: 7,
  },
  {
    id: 'ev-generic-scooter',
    category: 'generic',
    title: '外卖车的踏板',
    body:
      '骑手把车停在楼下，踏板很宽。他上楼送单前，看了你一眼，没有赶你。',
    footnote: '外卖骑手的高流动性使其成为城市流浪动物最常遇见的群体之一，投喂也最随机。',
    choices: [
      {
        id: 'jump',
        label: '跳上踏板趴着',
        outcome: '他下来时愣了一下，笑出声，把你抱下去，塞了一根火腿肠。',
        effects: { hunger: 10, trust: 8, mood: 6, energy: 4 },
      },
      {
        id: 'avoid',
        label: '不靠近',
        outcome: '车开走了。你继续在楼道口等。',
        effects: { mood: 0 },
      },
    ],
    weight: 6,
  },
  {
    id: 'ev-generic-school-kids',
    category: 'generic',
    title: '放学的声音',
    body:
      '铁门开了，一大群小人涌出来，鞋底拍在地上像下雨。有几个朝你跑过来。',
    footnote: '放学时段的校门口人流与零食残余，是流浪动物固定的食源与社交场景。',
    choices: [
      {
        id: 'stay',
        label: '坐着等他们摸',
        outcome: '你被摸了十几下，收获半包饼干和一根被踩碎的辣条。',
        effects: { hunger: 10, trust: 8, mood: 6, energy: -4 },
      },
      {
        id: 'hide',
        label: '躲到传达室后面',
        outcome: '人潮过去后，你在空地上找到一包没开封的饼干。',
        effects: { hunger: 12, energy: -2 },
      },
    ],
    weight: 7,
  },
  {
    id: 'ev-generic-milk-tea',
    category: 'generic',
    title: '打翻的奶茶',
    body:
      '一杯没喝完的奶茶倒在地上，甜味很浓。你舔了一口，凉、甜，还有一种说不出的黏。',
    footnote: '高糖饮品对动物没有营养价值，部分含咖啡因或木糖醇的饮品甚至具有毒性。',
    choices: [
      {
        id: 'lick',
        label: '多舔几口',
        outcome: '甜味让你心情好了一点，但胃里有点翻。',
        effects: { hunger: 4, mood: 6, health: -3 },
      },
      {
        id: 'skip',
        label: '算了，去找正经食物',
        outcome: '你转身走向那条有饭味的巷子。',
        effects: { mood: -1 },
      },
    ],
    weight: 5,
  },
  {
    id: 'ev-generic-old-man',
    category: 'generic',
    title: '下棋的老人',
    body:
      '树下摆着棋盘，几个老人围坐着。其中一个把带来的馒头掰了一半，放在脚边，没有说话。',
    footnote: '公园与街角的固定人群，构成了流浪动物时间表里最稳定的节点之一。',
    choices: [
      {
        id: 'eat',
        label: '过去吃',
        outcome: '馒头很干，但你吃得很安心。老人继续下棋，没有再看你。',
        effects: { hunger: 12, trust: 6, mood: 6 },
      },
      {
        id: 'sit',
        label: '先在他脚边坐一会儿',
        outcome: '他输了棋，骂了一句，顺手摸了摸你的头。',
        effects: { mood: 8, trust: 8, hunger: 8 },
      },
    ],
    weight: 7,
  },
  {
    id: 'ev-generic-catcher-van',
    category: 'generic',
    title: '白色的车厢',
    body:
      '一辆白色的车慢慢开过，车速比别的车都慢。车厢里传出{{human:同类的声音|被压住的呜咽}}。',
    footnote: '集中收容与转运车辆经过时，街区内的流浪动物常出现短期集体消失。',
    choices: [
      {
        id: 'hide',
        label: '立刻找地方躲',
        outcome: '你在垃圾房后面躲到深夜。那条街再没有出现那些声音。',
        effects: { energy: -6, mood: -10, enforcementHeat: -10 },
      },
      {
        id: 'watch',
        label: '远远跟着看',
        outcome: '车在一栋楼前停下，装走了两只。你没有靠近。',
        effects: { mood: -8, energy: -8, enforcementHeat: 4 },
      },
    ],
    weight: 5,
    conditions: { urbanTiers: ['metro-core', 'suburban-old'] },
  },
  {
    id: 'ev-generic-adoption-fair',
    category: 'generic',
    title: '广场上的领养日',
    body:
      '广场上搭了棚子，笼子里全是同类，笼子前挂着{{human:领养代替购买|一行很大的字}}。有人在发传单。',
    footnote: '线下领养活动能提高曝光与转化，但也让不合适的冲动领养与二次弃养风险上升。',
    choices: [
      {
        id: 'approach',
        label: '走到棚子前面',
        outcome: '有人给你拍了照，写上编号，挂到了最外面那一排。',
        effects: { trust: 12, mood: 6, energy: 4, hunger: 8 },
      },
      {
        id: 'leave',
        label: '不喜欢笼子的味道',
        outcome: '你走开了。笼子里的同类看着你，你回头看了一眼。',
        effects: { mood: -2 },
      },
    ],
    weight: 6,
    conditions: { urbanTiers: ['metro-core', 'suburban-old', 'county-town'], minAgeMonths: 10 },
    oncePerLife: true,
  },
  {
    id: 'ev-stage-first-crossing',
    category: 'generic',
    title: '第一次独自过马路',
    body:
      '马路对面飘来烤红薯的味道，但中间是川流不息的{{human:车灯|刺眼得像白昼的光束}}。母亲不再走在前面替你探路了。',
    footnote: '3–6 月龄是流浪幼崽脱离母体、独立面对城市交通的高危成长期。',
    choices: [
      {
        id: 'wait-red',
        label: '趴在绿化带边，等车流停住再冲过去',
        outcome: '你学会了盯着红灯下停住的轮胎。冲到对面时心跳如鼓，但一根没受伤。',
        effects: { energy: -4, mood: 8, hunger: 8 },
      },
      {
        id: 'drain-pipe',
        label: '绕远路，从路边雨水沟下面钻过去',
        outcome: '爪子沾满泥水，但头顶的车声伤不到你。你多记住了一条安全的暗道。',
        effects: { energy: -8, mood: 4, health: 2 },
      },
    ],
    weight: 11,
    conditions: { minAgeMonths: 3, maxAgeMonths: 6 },
    oncePerLife: true,
  },
  {
    id: 'ev-stage-box-gone',
    category: 'generic',
    title: '纸箱被收走的那天',
    body:
      '保洁阿姨把你睡熟的旧纸箱踩扁，放上了三轮车。墙角一下子空得发白，只剩下{{human:水泥地|冷冰冰的灰色平面}}。',
    footnote: '城市环卫清理常在无意中移除流浪动物的临时窝点，迫使它们不断寻找更隐蔽的夹层。',
    choices: [
      {
        id: 'new-corner',
        label: '沿着暖气管往楼栋深处找新角落',
        outcome: '你在地下车库通风口旁找到了一块干爽的角落，比纸箱更结实。',
        effects: { energy: -6, mood: 4, shelterLevel: 1 },
      },
      {
        id: 'watch-cart',
        label: '远远跟着三轮车走了两条街',
        outcome: '纸箱混在一堆废纸里再也认不出来。你转身回去，开始真正学会不依赖一个角落。',
        effects: { energy: -8, mood: -4, trust: 2 },
      },
    ],
    weight: 10,
    conditions: { minAgeMonths: 4, maxAgeMonths: 8 },
    oncePerLife: true,
  },
  {
    id: 'ev-stage-seven-thirty',
    category: 'generic',
    title: '每天七点半的脚步声',
    body:
      '每到天刚擦黑，都有一双熟悉的运动鞋在巷口停下。塑料袋哗啦一响，他总会蹲下来叫你{{human:小家伙|两个很轻很软的音节}}，再等你吃完才走。',
    footnote: '固定时间与固定投喂者能大幅降低流浪动物的戒备心，是许多领养故事真正开始的前奏。',
    choices: [
      {
        id: 'walk-close',
        label: '向前多走两步，让他看清你的脸',
        outcome: '他惊喜地放轻了声音，又多撕了一袋肉条。你把他的气味牢牢存进了记忆里。',
        effects: { hunger: 16, trust: 14, mood: 10, gainName: { name: '小七', giver: '七点半下班的人' } },
      },
      {
        id: 'keep-distance',
        label: '隔着三步远吃完，冲他缓慢眨一下眼',
        outcome: '他好像看懂了这个动作，也冲你眨了眨眼，轻手轻脚地离开了。',
        effects: { hunger: 14, trust: 8, mood: 8 },
      },
    ],
    weight: 11,
    conditions: { minAgeMonths: 8, minTrust: 30 },
    oncePerLife: true,
  },
  {
    id: 'ev-stage-hallway-coat',
    category: 'generic',
    title: '楼道里多出来的旧棉袄',
    body:
      '寒风灌进单元门。不知谁把一件洗得发白的{{human:旧棉袄|蓬松又带着皂香的布团}}叠在楼梯拐角，还压了两块砖防止被风吹走。',
    footnote: '老旧小区居民在寒潮前默默放置的旧衣物与泡沫箱，往往决定了一整片街区流浪动物能否过冬。',
    choices: [
      {
        id: 'nest-in',
        label: '钻进袖口和夹层里睡上一觉',
        outcome: '棉袄里还留着一点洗衣粉的味道。醒来时寒潮过去了大半，你居然没有发抖。',
        effects: { health: 8, energy: 14, mood: 12, shelterLevel: 2 },
      },
      {
        id: 'share-coat',
        label: '叫来附近发抖的一只同类一起挤着',
        outcome: '两团体温把旧棉袄捂得暖烘烘的。天亮前你们各自散开，像什么都没发生。',
        effects: { health: 6, energy: 10, mood: 14, trust: 4 },
      },
    ],
    weight: 10,
    conditions: { minAgeMonths: 9, months: [11, 12, 1, 2] },
    oncePerLife: true,
  },
  {
    id: 'ev-stage-convenience-door',
    category: 'generic',
    title: '雨夜便利店的玻璃门',
    body:
      '凌晨两点的雨下得像帘子。24 小时便利店的自动门每次打开，都会漏出一阵带着{{human:关东煮|热腾腾、咸香的蒸汽}}的暖风。',
    footnote: '夜间营业的便利店门廊是城市流浪动物躲避骤雨的常见去处，也考验店员的包容度。',
    choices: [
      {
        id: 'sit-mat',
        label: '规规矩矩坐在门外屋檐最边上',
        outcome: '店员隔着玻璃看了你一会儿，拿出一根临期的火腿肠放在门口，没有赶你走。',
        effects: { hunger: 12, energy: 8, trust: 8, mood: 8 },
      },
      {
        id: 'slip-inside',
        label: '趁人进门时溜到货架底下避雨',
        outcome: '暖气把你淋湿的毛吹干了一半，但值班经理很快拿着扫把把你请了出去。',
        effects: { energy: 4, mood: -4, enforcementHeat: 6 },
      },
    ],
    weight: 9,
    conditions: { minAgeMonths: 11, urbanTiers: ['metro-core', 'suburban-old', 'county-town'] },
    oncePerLife: true,
  },
  {
    id: 'ev-stage-low-wall',
    category: 'generic',
    title: '跳不上的那堵矮墙',
    body:
      '那堵你跳过几百次的红砖矮墙，今天起跳时后腿突然慢了半拍。你扒住墙沿喘了两口气，才勉强翻上去。',
    footnote: '长期营养不均与风湿磨损，让户外流浪动物往往在 3 岁前后就开始显现关节退化。',
    choices: [
      {
        id: 'find-ramp',
        label: '以后改走旁边堆着旧木箱的斜坡',
        outcome: '慢了一点，但不再伤膝盖。你开始像真正的老居民一样精打细算每一点力气。',
        effects: { health: 4, energy: 6, mood: 4 },
      },
      {
        id: 'jump-again',
        label: '不服气，休息一会儿再跳一次',
        outcome: '这次你稳稳落在了墙头上，俯瞰着整条巷子。只是落地后膝盖隐隐作痛。',
        effects: { mood: 8, energy: -8, health: -4 },
      },
    ],
    weight: 10,
    conditions: { minAgeMonths: 30 },
    oncePerLife: true,
  },
  {
    id: 'ev-stage-silent-ebike',
    category: 'generic',
    title: '越来越轻的电动车声',
    body:
      '傍晚穿巷子时，一辆{{human:电动车|几乎没有声音的铁轮子}}擦着你的尾巴掠过去。不是它变快了，是你的耳朵不如前年灵了。',
    footnote: '听力与反应速度下降是高龄流浪动物遭遇交通事故的重要原因之一。',
    choices: [
      {
        id: 'stick-wall',
        label: '从此只贴着墙根和花坛走，绝不走中路',
        outcome: '路绕远了一倍，但再没有车灯突然贴到你脸上。活得久本身就是一种本事。',
        effects: { energy: -4, health: 4, mood: 4, enforcementHeat: -6 },
      },
      {
        id: 'night-only',
        label: '改成等深夜巷子安静了再出来觅食',
        outcome: '夜里的街只剩风声和路灯。你走得很慢，但整条街都让着你。',
        effects: { energy: -6, mood: 6, hunger: 4, enforcementHeat: -8 },
      },
    ],
    weight: 10,
    conditions: { minAgeMonths: 36 },
    oncePerLife: true,
  },
  {
    id: 'ev-stage-warm-steps',
    category: 'generic',
    title: '太阳晒透的老台阶',
    body:
      '小卖部前的石台阶晒了一整个上午，暖得像一块刚出炉的饼。街上换了好几批租客，但老板娘一看见你，还是会顺口叫你一声{{human:老伙计|一个熟透了的称呼}}。',
    footnote: '能在同一片街区活过三四年以上的流浪动物极少，它们常成为整条街共同的记忆坐标。',
    choices: [
      {
        id: 'nap-steps',
        label: '把下巴枕在爪子上，晒完这一下午',
        outcome: '阳光穿过你泛白的毛，骨头缝里的寒气散了一半。这一刻，这条街也算你的家。',
        effects: { health: 8, energy: 14, mood: 16, gainName: { name: '老伙计', giver: '小卖部老板娘' } },
      },
      {
        id: 'walk-alley',
        label: '沿着老路线慢慢走完一遍街区',
        outcome: '每一个垃圾站、每一道墙缝、每一扇曾给你放过碗的门，你都还记得。',
        effects: { mood: 14, energy: -4, trust: 6 },
      },
    ],
    weight: 11,
    conditions: { minAgeMonths: 42 },
    oncePerLife: true,
  },
];
