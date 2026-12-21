import type { GameEvent } from '../../types';

/** 四季与街头日历大考事件：春节空城、寒潮、三伏、梅雨、台风、高校假期 */
export const SEASON_EVENTS: GameEvent[] = [
  // ------------------------- 春节空城 -------------------------
  {
    id: 'ev-spring-city-empty',
    category: 'season',
    title: '一盏盏熄灭的灯',
    body:
      '拖箱子的轮子声响了一整天。傍晚你回到熟悉的巷子，{{human:卷帘门|一排铁皮嘴}}全闭上了，连油烟味都淡了。',
    footnote: '春节前后大量流动人口返乡，依赖餐饮与外卖残余的城市食源会在一周内骤降。',
    choices: [
      {
        id: 'ration',
        label: '把之前埋起来的食物挖出来',
        outcome: '你记得墙角那块油纸，里面的东西还勉强能吃。你吃得很慢。',
        effects: { hunger: 14, mood: 2 },
        requires: { minShelterLevel: 1 },
      },
      {
        id: 'search',
        label: '走更远，去还亮着灯的店',
        outcome: '你走了很久，找到一家通宵便利店，后门的垃圾桶是满的。',
        effects: { hunger: 10, energy: -14 },
        envOutcomes: [
          {
            when: { territories: ['commercial-street'] },
            outcome: '你沿着商街一直走，亮着的灯箱像一排没睡的窗口。后门的垃圾桶是满的，里面还有半盒没吃完的关东煮。',
            effects: { hunger: 16, energy: -10, mood: 3 },
            footnote: '春节期间的连锁便利店是少数保持营业的食源点，也是空城期流浪动物最集中的去处。',
          },
          {
            when: { territories: ['wet-market'] },
            outcome: '菜市场所有卷帘门都关着，后巷的排水口结着一层白油。你舔到一点腥味，什么也没吃饱。',
            effects: { hunger: 4, energy: -12, mood: -3 },
          },
        ],
      },
      {
        id: 'sleep',
        label: '缩回窝里，少动少吃',
        outcome: '你把身体缩到最小，饿着，但把力气留到了年后。',
        effects: { hunger: -8, energy: 8, health: -3 },
      },
    ],
    weight: 14,
    conditions: { months: [1, 2], urbanTiers: ['metro-core', 'suburban-old', 'county-town'] },
  },
  {
    id: 'ev-spring-leftover-feast',
    category: 'season',
    title: '村口的席面',
    body:
      '院子里摆了十几张桌子，红塑料布上全是没吃完的肉。有人把整只鸡架踢到桌下，朝你抬了抬下巴。',
    footnote: '乡土地区的返乡宴席会在短期内显著增加可食残余，食源反而优于空城期的城市。',
    choices: [
      {
        id: 'eat',
        label: '钻到桌下吃个饱',
        outcome: '你吃到肚子发硬，还被一个小孩摸了摸头。这是少有的好日子。',
        effects: { hunger: 26, mood: 10, trust: 5 },
      },
      {
        id: 'wait',
        label: '等人散了再去',
        outcome: '你等到夜里，剩下的都被狗和猫分了，但也够你吃一顿。',
        effects: { hunger: 14, mood: 3 },
      },
    ],
    weight: 12,
    conditions: { months: [1, 2], urbanTiers: ['rural-village'] },
  },
  {
    id: 'ev-spring-firecracker',
    category: 'season',
    title: '红色的碎纸与炸响',
    body:
      '街口突然炸开一串{{human:鞭炮|会咬人的响声}}，你整个人弹起来，撞翻了身后的花盆。',
    footnote: '烟花爆竹对动物听觉刺激极强，春节期间走失与应激性逃跑案例明显增加。',
    choices: [
      {
        id: 'hide',
        label: '钻到最深的角落',
        outcome: '你在一辆车的底盘下躲到后半夜，耳朵一直贴着脑袋。',
        effects: { energy: -8, mood: -6, health: -2 },
      },
      {
        id: 'run',
        label: '往安静的方向狂奔',
        outcome: '你跑出了熟悉的地盘，天亮时才发现自己不认路了。',
        effects: { energy: -16, mood: -8, health: -4 },
      },
    ],
    weight: 8,
    conditions: { months: [1, 2] },
  },
  {
    id: 'ev-spring-returning-cars',
    category: 'season',
    title: '后备箱打开的一瞬',
    body:
      '一辆车停下来，后备箱里塞满了{{human:年货|带着别人家气味的袋子}}。有人看见你，犹豫了一下，把一根肉干丢在地上。',
    footnote: '节后返程车流的投喂与遗弃同时发生；被「带回去又带回来」的动物在春季明显增多。',
    choices: [
      {
        id: 'take',
        label: '叼起肉干就跑',
        outcome: '你跑到安全距离才吃，肉干很硬，但很香。',
        effects: { hunger: 9, mood: 3 },
      },
      {
        id: 'follow',
        label: '跟着他的裤脚走一段',
        outcome: '他蹲下来摸了摸你，又站起来走了。你停在原地，看了很久。',
        effects: { hunger: 6, trust: 6, mood: -2 },
      },
    ],
    weight: 7,
    conditions: { months: [2, 3] },
  },
  {
    id: 'ev-spring-empty-campus',
    category: 'season',
    title: '食堂门口的香味淡了',
    body:
      '背大书包的两脚兽越来越少。食堂门口那只浅口碗三天没人添过，你听见{{human:广播|挂在杆子上的声音}}一遍遍念着放假。',
    footnote: '高校寒暑假期间，依赖学生投喂的「编制猫」食源会骤降，是校园猫最主要的生存考验。',
    choices: [
      {
        id: 'guard',
        label: '去门卫室附近蹲着',
        outcome: '门卫大爷记得你，往铁盒里倒了一把猫粮：「就你会来。」',
        effects: { hunger: 12, trust: 8, mood: 4 },
        requires: { role: 'campus-cat' },
      },
      {
        id: 'hunt',
        label: '回教学区自己找',
        outcome: '你在空教室与绿化带之间转了一天，抓到一只虫，饿得发慌。',
        effects: { hunger: 4, energy: -10 },
        envOutcomes: [
          {
            when: { territories: ['campus'], socialHabits: ['colony'] },
            outcome: '空荡的教学区里还有一群同类。它们带你去了实验楼后面的垃圾桶，那里有人留下的整袋面包。',
            effects: { hunger: 15, energy: -6, mood: 5, socialDelta: 6 },
            footnote: '假期校园里的猫群会收缩活动范围，集中在少数仍有供给的垃圾桶与家属区。',
          },
          {
            when: { territories: ['campus'] },
            outcome: '你在空教室与绿化带之间转了一天，抓到一只虫。走廊里连回声都显得空。',
            effects: { hunger: 4, energy: -10, mood: -3 },
          },
        ],
      },
      {
        id: 'leave',
        label: '往校外居民区走',
        outcome: '你翻过围墙，进入一片陌生的居民区，那里还有饭味。',
        effects: { hunger: 8, energy: -12, mood: -2 },
      },
    ],
    weight: 12,
    conditions: { months: [1, 2, 7, 8] },
  },

  // ------------------------- 严寒 -------------------------
  {
    id: 'ev-cold-frozen-water',
    category: 'season',
    title: '水面结了硬壳',
    body:
      '你常喝水的那只塑料盆，今天敲上去是硬的。舌头贴上去的瞬间，{{human:冰|会咬舌头的玻璃}}带走了温度。',
    footnote: '室外饮水结冰后，流浪动物常以舔雪代替，进一步加剧失温与能量消耗。',
    choices: [
      {
        id: 'lick-snow',
        label: '舔墙角的雪',
        outcome: '凉意从舌头一直往下走，你的肚子更冷了。',
        effects: { hunger: 2, health: -3, energy: -2 },
      },
      {
        id: 'find-indoor-water',
        label: '去地下车库找水',
        outcome: '你在车库的排水口找到一汪不冻的水，还顺便在那儿睡了半天。',
        effects: { hunger: 2, energy: 6, mood: 3 },
        envOutcomes: [
          {
            when: { territories: ['old-compound', 'industrial-yard'] },
            outcome: '你顺着暖气管道摸进楼道底下的夹层，那里有一汪被管道烘温的水，水面还在轻轻冒气。',
            effects: { hunger: 4, energy: 10, mood: 6, health: 2, familiarityDelta: 4 },
            footnote: '老小区与厂房的管道夹层温度常高于室外十度以上，是寒潮期最稳定的水源与睡处。',
          },
          {
            when: { territories: ['riverbank-bridge'] },
            outcome: '河面已经结了整片硬冰，你沿着护坡走了很久，只在桥墩的裂缝里舔到一点渗水。',
            effects: { hunger: 1, energy: -6, mood: -3, health: -2 },
          },
        ],
      },
    ],
    weight: 9,
    conditions: { months: [12, 1, 2], climateZones: ['severe-cold', 'cold-temperate', 'arid'] },
  },
  {
    id: 'ev-cold-car-engine',
    category: 'season',
    title: '引擎盖里的暖',
    body:
      '一辆车的引擎盖还是温的，缝里往外冒热气。你钻进去，蜷在{{human:发动机|会呼吸的铁肚子}}旁边，很快就睡着了。',
    footnote: '冬季动物常钻入车底或引擎舱取暖。启动前敲击引擎盖、鸣笛，是成本最低的一次救命。',
    choices: [
      {
        id: 'sleep',
        label: '睡到天亮再说',
        outcome: '你睡得很沉。清晨有人走近，你听见脚步声，及时钻了出来。',
        effects: { energy: 16, mood: 6, health: 3 },
        risk: { chance: 0.12, healthLoss: 26, message: '钥匙拧动的一瞬你才惊醒，爪子被皮带卷了一下。', injury: true },
      },
      {
        id: 'leave',
        label: '暖和一点就离开',
        outcome: '你带着恢复的力气离开，钻回自己那个漏风的窝。',
        effects: { energy: 8, health: 2 },
      },
    ],
    weight: 10,
    conditions: { months: [11, 12, 1, 2], climateZones: ['severe-cold', 'cold-temperate'] },
  },
  {
    id: 'ev-cold-heating-pipe',
    category: 'season',
    title: '地下的热气管',
    body:
      '井盖缝里冒出的风是热的，带着一点{{human:煤灰|呛人的细尘}}味。里面很深，也很黑。',
    footnote: '北方供热管道井、地下管廊常成为流浪动物越冬地，也存在中毒与被困风险。',
    choices: [
      {
        id: 'enter',
        label: '钻进去，占住这块热',
        outcome: '你找到了整条街最暖的地方。里面已经有一只老猫，它只是往旁边挪了挪。',
        effects: { energy: 14, health: 4, mood: 8, shelterLevel: 2 },
        risk: { chance: 0.1, healthLoss: 12, message: '管道突然震动，你被烫了一下，仓皇爬出来。', injury: true },
        envOutcomes: [
          {
            when: { territories: ['old-compound'], socialHabits: ['colony'] },
            outcome: '井里已经挤了三只同类。它们往里挪出一块位置，热从你们贴着的背上传过来。',
            effects: { energy: 16, health: 6, mood: 10, shelterLevel: 2, socialDelta: 10 },
            risk: { chance: 0.08, healthLoss: 10, message: '管道突然震动，你们一起往外挤，你的爪子被烫了一下。', injury: true },
          },
          {
            when: { territories: ['industrial-yard'] },
            outcome: '厂房墙根的供热管比井盖里更粗。你贴着它趴下，铁皮房挡住了风，只剩机油味。',
            effects: { energy: 12, health: 3, mood: 6, shelterLevel: 1, familiarityDelta: 3 },
          },
          {
            when: { territories: ['old-compound'] },
            outcome: '你找到了整条街最暖的地方。里面已经有一只老猫，它只是往旁边挪了挪。',
            effects: { energy: 14, health: 4, mood: 8, shelterLevel: 2 },
          },
        ],
      },
      {
        id: 'above',
        label: '只趴在井盖上',
        outcome: '井盖有一点余温，你将就了一夜，胡须上结了白霜。',
        effects: { energy: 5, health: -2 },
      },
    ],
    weight: 9,
    conditions: { months: [11, 12, 1, 2], climateZones: ['severe-cold', 'cold-temperate'] },
  },
  {
    id: 'ev-cold-frostbite',
    category: 'season',
    title: '耳尖不再有感觉',
    body:
      '你舔了舔耳尖，那里没有温度，也没有痛。走路时，{{human:爪子|脚底的肉垫}}在冰上打滑。',
    footnote: '冻伤常见于耳尖、尾尖与脚垫；组织坏死不可逆，严重时需要截除。',
    choices: [
      {
        id: 'burrow',
        label: '立刻找背风的窝蜷起来',
        outcome: '你把耳朵压在爪子下面，用呼吸一点点把身体暖回来。',
        effects: { health: -5, energy: 8 },
      },
      {
        id: 'move',
        label: '不停走动，让血流动',
        outcome: '你在雪地里来回走，脚垫裂开，但耳朵保住了。',
        effects: { health: -8, energy: -10, mood: -4 },
      },
    ],
    weight: 8,
    conditions: { months: [12, 1, 2], climateZones: ['severe-cold'] },
  },
  {
    id: 'ev-cold-snow-hunger',
    category: 'season',
    title: '雪盖住了所有味道',
    body:
      '垃圾站的桶都盖上了雪，连酸味都冻住了。你走了三条街，只找到一块{{human:冻硬的面包|咬不动的石头}}。',
    footnote: '积雪长期覆盖会同时切断气味线索与食物来源，寒潮后一周是流浪动物的死亡高峰。',
    choices: [
      {
        id: 'chew',
        label: '用体温把面包焐软',
        outcome: '你趴在墙角，把面包压在肚皮下，等了很久才咬得动。',
        effects: { hunger: 8, health: -4, energy: -4 },
      },
      {
        id: 'beg',
        label: '去还亮灯的窗口下叫',
        outcome: '有扇窗开了，一袋剩饭落下来，砸在你面前。',
        effects: { hunger: 14, trust: 5, enforcementHeat: 2 },
      },
    ],
    weight: 10,
    conditions: { months: [12, 1, 2], climateZones: ['severe-cold', 'cold-temperate'] },
  },

  // ------------------------- 三伏酷暑 -------------------------
  {
    id: 'ev-heat-asphalt',
    category: 'season',
    title: '烫脚的中午',
    body:
      '柏油路软得能陷下爪子。你从阴影跳到阴影，舌头一直垂在外面，{{human:太阳|挂在天上的白光}}把整条街烤得没有声音。',
    footnote: '盛夏正午地表温度可远高于气温，肉垫烫伤与中暑是流浪动物夏季常见急诊原因。',
    choices: [
      {
        id: 'shade',
        label: '缩进树荫，不动',
        outcome: '你贴着墙根趴到太阳偏西，省下了最后一点力气。',
        effects: { energy: 8, hunger: -3, health: -2 },
        envOutcomes: [
          {
            when: { territories: ['campus'] },
            outcome: '梧桐的树冠把整段路盖住了。你趴在被晒得发白的草坪边，风从树影里穿过去。',
            effects: { energy: 12, hunger: -2, health: 1, mood: 4 },
            footnote: '高校绿化的连续树冠能显著降低地表温度，是夏季动物最有效的天然避暑带。',
          },
          {
            when: { territories: ['commercial-street'] },
            outcome: '商街的玻璃把阳光反回来，墙根的阴影里也是烫的。你只能贴着卷帘门的缝趴着。',
            effects: { energy: 3, hunger: -4, health: -4 },
          },
          {
            when: { territories: ['rural-field'] },
            outcome: '稻草垛的背阴面是凉的。你钻进去，草秆扎着肚皮，但比柏油路好受太多。',
            effects: { energy: 10, hunger: -2, health: 2, shelterLevel: 1 },
          },
        ],
      },
      {
        id: 'pant',
        label: '继续找食',
        outcome: '你在热浪里走了很远，找到半盒被晒热的牛奶。',
        effects: { hunger: 8, energy: -12, health: -5, sick: true },
      },
    ],
    weight: 9,
    conditions: { months: [7, 8], climateZones: ['hot-summer-cold-winter', 'humid-subtropical'] },
  },
  {
    id: 'ev-heat-under-car',
    category: 'season',
    title: '车底的阴凉',
    body:
      '车底有一块方形的影。你刚躺下，就听见{{human:脚步|越来越近的震动}}和钥匙碰撞的声音。',
    footnote: '夏季车底是重要的纳凉点，也是碾压事故高发位置；启动前绕车一周能避免多数悲剧。',
    choices: [
      {
        id: 'stay',
        label: '再躺一会儿，等车走',
        outcome: '车发动了，你被排气声惊得弹起来，擦着轮胎跑出去。',
        effects: { energy: 6, health: -3 },
        risk: { chance: 0.14, healthLoss: 30, message: '车轮压过你的后腿，你尖叫着拖行了一米。', injury: true },
      },
      {
        id: 'go',
        label: '听到脚步就换个地方',
        outcome: '你挪到旁边的绿化带，虽然热，但安全。',
        effects: { energy: -2, health: -1 },
        envOutcomes: [
          {
            when: { territories: ['industrial-yard'] },
            outcome: '你挪到货车车厢底下的阴影里。这里车更多，但司机上车前都会绕车一圈。',
            effects: { energy: 2, health: 1, familiarityDelta: 2 },
            footnote: '物流园与汽修厂的司机多有绕车检查习惯，厂区车底反而比街边车底更安全。',
          },
          {
            when: { territories: ['campus'] },
            outcome: '你挪到教学楼背面的台阶上。那里有穿堂风，还有学生放的一只水碗。',
            effects: { energy: 4, hunger: 3, health: 2, mood: 3 },
          },
        ],
      },
    ],
    weight: 10,
    conditions: { months: [6, 7, 8] },
  },
  {
    id: 'ev-heat-heatstroke',
    category: 'season',
    title: '呼吸越来越快',
    body:
      '你的心跳快得像被追赶，眼前发白。地面在晃，你想找个地方躺下，但每一块地都是烫的。',
    footnote: '中暑先表现为急促喘息与步态不稳，若不降温可在短时间内导致器官衰竭。',
    choices: [
      {
        id: 'wet',
        label: '往有积水的地方爬',
        outcome: '你把自己泡进排水沟残留的凉水里，慢慢缓了过来。',
        effects: { health: -8, energy: 6, mood: -3 },
      },
      {
        id: 'collapse',
        label: '就地趴下，不动',
        outcome: '你趴在墙角的凉影里，过了很久才重新站起来。',
        effects: { health: -14, energy: -4 },
      },
      {
        id: 'beg-water',
        label: '向路边的人叫',
        outcome: '一个外卖员停下，把矿泉水倒在你旁边的地上。',
        effects: { health: -4, trust: 8, hunger: 2 },
      },
    ],
    weight: 7,
    conditions: { months: [7, 8], climateZones: ['hot-summer-cold-winter', 'humid-subtropical'] },
  },
  {
    id: 'ev-heat-aircon-water',
    category: 'season',
    title: '空调外机的滴水',
    body:
      '一台外机在滴水，下面已经积了一小片湿。你走过去，把肚子贴上去，凉意从肚皮一直传到尾巴。',
    footnote: '空调冷凝水是夏季城市里最稳定的临时水源之一，也常是流浪猫的固定歇脚点。',
    choices: [
      {
        id: 'stay',
        label: '就在这里待一下午',
        outcome: '你睡了一个难得的好觉，直到有人开窗倒水赶你走。',
        effects: { energy: 12, health: 3, mood: 6 },
      },
      {
        id: 'drink',
        label: '喝一点，然后继续走',
        outcome: '水有一股铁味，但让你的舌头不再发干。',
        effects: { hunger: 3, health: 2, energy: 2 },
      },
    ],
    weight: 8,
    conditions: { months: [6, 7, 8] },
  },

  // ------------------------- 梅雨 / 回南天 -------------------------
  {
    id: 'ev-rain-mold',
    category: 'season',
    title: '永远干不了的毛',
    body:
      '雨下到第七天。你的毛贴着皮，散发出一股{{human:霉味|潮掉的旧布}}的味道，皮肤开始发红发痒。',
    footnote: '长江中下游梅雨季湿度长期接近饱和，真菌性皮肤病在流浪动物中极为常见。',
    choices: [
      {
        id: 'shelter',
        label: '找一处干燥的水泥台阶',
        outcome: '你在居民楼的楼道里躲了两天，毛终于干了一半。',
        effects: { health: -4, mood: 3, energy: 4 },
      },
      {
        id: 'lick',
        label: '不停舔毛，把水弄掉',
        outcome: '你舔到舌头酸，毛还是湿的，皮肤更痒了。',
        effects: { health: -8, energy: -6, sick: true },
      },
    ],
    weight: 9,
    conditions: { months: [3, 4], climateZones: ['hot-summer-cold-winter', 'humid-subtropical'] },
  },
  {
    id: 'ev-rain-flooded-den',
    category: 'season',
    title: '水漫进窝里',
    body:
      '半夜醒来，水已经漫到肚皮。你听见{{human:下水道|咕噜咕噜的喉咙}}在往外吐水，整条巷子都成了河。',
    footnote: '短时强降雨下，地下空间与低洼窝点会迅速进水，是雨季最主要的直接死亡原因之一。',
    choices: [
      {
        id: 'flee',
        label: '立刻往高处跑',
        outcome: '你爬上停车棚顶，看着自己住了几个月的地方变成一片黑水。',
        effects: { energy: -12, health: -4, mood: -6, shelterLevel: 0 },
        envOutcomes: [
          {
            when: { territories: ['riverbank-bridge'] },
            outcome: '水比你想的快得多。你冲到护坡第三级台阶时，浑水已经漫过脚背，桥墩上的回声被雨声吞掉了。',
            effects: { energy: -16, health: -8, mood: -8, shelterLevel: 0, familiarityDelta: -6 },
            footnote: '桥洞与护坡是洪水最先抵达的位置，动物往往只剩几分钟撤离时间。',
          },
          {
            when: { territories: ['old-compound'] },
            outcome: '你顺着楼梯一路往上，最后停在二楼的转角。楼下那间你自己搭的窝，被水整个泡掉了。',
            effects: { energy: -8, health: -2, mood: -4, shelterLevel: 0 },
          },
        ],
      },
      {
        id: 'rescue',
        label: '先去找同窝的那只',
        outcome: '你叼着它的后颈往外拖，两只都活着出来了。',
        effects: { energy: -18, health: -8, mood: 8, trust: 2 },
      },
    ],
    weight: 9,
    conditions: { months: [3, 4, 5, 6] },
  },
  {
    id: 'ev-rain-skin-disease',
    category: 'season',
    title: '脖子上的圈',
    body:
      '你不停挠脖子，那里掉了一圈毛，露出粉色的皮。戴{{human:伊丽莎白圈|一个能挡住视线的碗}}的狗从你身边走过，你下意识躲了躲。',
    footnote: '潮湿环境下的皮肤感染若未处理，会因抓挠破溃而继发细菌感染。',
    choices: [
      {
        id: 'scratch',
        label: '继续挠，挠到不痒为止',
        outcome: '你挠破了皮，血混着雨水，反而更痒。',
        effects: { health: -10, sick: true, mood: -5 },
      },
      {
        id: 'sun',
        label: '等一个晴天，去晒太阳',
        outcome: '三天后太阳出来了，你在墙根晒了一整个下午，痒轻了一点。',
        effects: { health: -3, mood: 5, energy: 4 },
      },
    ],
    weight: 7,
    conditions: { months: [4, 5], climateZones: ['hot-summer-cold-winter', 'humid-subtropical'] },
  },

  // ------------------------- 台风 -------------------------
  {
    id: 'ev-typhoon-hide',
    category: 'season',
    title: '风把所有气味都刮走了',
    body:
      '天是灰绿色的。风把塑料瓶和广告牌一起卷起来，{{human:台风|一只巨大的、看不见的兽}}正在经过。你贴着一堵墙，四只脚都在抖。',
    footnote: '台风过境期间，广告牌、树枝与高空坠物是流浪动物的主要外伤来源。',
    choices: [
      {
        id: 'garage',
        label: '钻进地下车库',
        outcome: '车库里有回声，也有别的动物。你们隔着两米，谁也没动。',
        effects: { energy: 10, health: 2, mood: 3, shelterLevel: 2 },
        envOutcomes: [
          {
            when: { territories: ['industrial-yard'] },
            outcome: '你钻进厂区最大的那间铁皮房。风把屋顶掀得直响，但没有一块铁皮飞进来。',
            effects: { energy: 8, health: 3, mood: 2, shelterLevel: 1, familiarityDelta: 4 },
          },
          {
            when: { territories: ['commercial-street'] },
            outcome: '便利店的卷帘门拉下来了，门缝里漏出一条光。你贴着门缝趴了一夜。',
            effects: { energy: 5, mood: 2, trust: 2 },
          },
        ],
      },
      {
        id: 'underpass',
        label: '躲进桥洞',
        outcome: '风小了一点，但水漫上来，你半身泡在水里过了一夜。',
        effects: { energy: -6, health: -8, mood: -4 },
      },
    ],
    weight: 9,
    conditions: { months: [7, 8, 9], climateZones: ['humid-subtropical'] },
  },
  {
    id: 'ev-typhoon-debris',
    category: 'season',
    title: '飞起来的铁皮',
    body:
      '一声巨响，你回头，看见一块{{human:广告牌|会飞的铁片}}正朝这边砸下来。',
    footnote: '台风季的城市坠物风险被严重低估，动物体型小、反应快，却也更难被提前发现。',
    choices: [
      {
        id: 'dodge',
        label: '往墙缝里一缩',
        outcome: '铁皮擦着你的尾巴砸在地上，你的心跳了很久才慢下来。',
        effects: { energy: -10, mood: -6 },
        risk: { chance: 0.16, healthLoss: 22, message: '你的后腿被划开一条口子，血混在雨水里。', injury: true },
      },
      {
        id: 'run',
        label: '冲过空地',
        outcome: '你跑得很快，但空地上什么遮挡都没有。',
        effects: { energy: -14, health: -2 },
        risk: { chance: 0.26, healthLoss: 34, message: '一块碎铁皮击中了你的侧腹，你滚进积水里。', injury: true },
      },
    ],
    weight: 7,
    conditions: { months: [8, 9], climateZones: ['humid-subtropical'] },
  },
  {
    id: 'ev-typhoon-after-storm',
    category: 'season',
    title: '风雨之后的安静',
    body:
      '雨停了，路面上全是碎叶和泡沫。你闻到很多陌生的味道，也闻到一点{{human:别人家的饭|混在泥水里的香}}。',
    footnote: '灾后清理期垃圾集中、道路湿滑，食源短暂增加，同时溺水与触电风险上升。',
    choices: [
      {
        id: 'feast',
        label: '在积水里翻找',
        outcome: '你翻出半袋泡烂的饼干，吃到肚子鼓起来。',
        effects: { hunger: 16, health: -3, mood: 4 },
      },
      {
        id: 'rest',
        label: '先找个高处睡觉',
        outcome: '你在干燥的台阶上睡了很久，醒来时，街已经被人扫干净了。',
        effects: { energy: 14, mood: 2 },
      },
    ],
    weight: 6,
    conditions: { months: [8, 9], climateZones: ['humid-subtropical'] },
  },
];
