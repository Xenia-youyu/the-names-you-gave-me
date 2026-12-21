import type { StatDelta } from '../types';

export interface IndoorChoiceDefinition {
  id: string;
  label: string;
  detail: string;
  outcome: string;
  bond: number;
  effects?: StatDelta;
  /** 本幕额外二次弃养风险（仅在第 3 章终幕叠加在低羁绊概率上） */
  abandonRisk?: number;
}

export interface IndoorSceneDefinition {
  id: string;
  title: string;
  subtitle: string;
  body: string;
  footnote: string;
  /** 本幕跨越的月数区间 */
  timespan: [number, number];
  choices: IndoorChoiceDefinition[];
}

export interface IndoorChapterDefinition {
  chapter: 1 | 2 | 3 | 4 | 5;
  title: string;
  subtitle: string;
  body: string;
  footnote: string;
  /** 本章总跨越月数参考区间 */
  timespan: [number, number];
  /** 默认首幕选项（保持兼容） */
  choices: IndoorChoiceDefinition[];
  /** 本章包含的连续子幕（第 1–4 章各 3 幕，共 12 幕；第 5 章直接进入最后一天） */
  scenes: IndoorSceneDefinition[];
}

const CHAPTER_1_SCENES: IndoorSceneDefinition[] = [
  {
    id: 'ch1-first-night',
    title: '第一晚',
    subtitle: '初入屋檐 · 第 1 幕',
    body:
      '地板是温的，空气里有{{human:新家|一种没有别人气味的空间}}的味道，还有一只嗡嗡作响的{{human:吹风机|会喷热风的怪物}}。你贴着墙走，最后停在沙发和墙之间那条缝里。',
    footnote: '新环境的头 72 小时是应激高峰，提供可躲藏的封闭空间比强行接触更有效。',
    timespan: [0, 1],
    choices: [
      {
        id: 'under-sofa',
        label: '整晚躲在沙发底',
        detail: '先看清这个家，再决定要不要出来。',
        outcome: '你在沙发底待了一整夜。凌晨时，一只手把水碗推到了缝口，没有伸进来。',
        bond: 6,
        effects: { mood: 4, energy: 6, trust: 4 },
      },
      {
        id: 'bed-foot',
        label: '试探着跳上床尾',
        detail: '只占一点点位置。',
        outcome: '你跳上去，床垫陷下去一小块。他没有动，只是把被子往你那边拉了拉。',
        bond: 12,
        effects: { mood: 8, energy: 8, trust: 8 },
      },
      {
        id: 'door',
        label: '守在门口，随时准备走',
        detail: '你还不能确定这是不是暂住。',
        outcome: '你在玄关趴到天亮，钥匙一响就站起来。他蹲下来，和你平视了很久。',
        bond: 3,
        effects: { mood: -2, energy: 2 },
      },
    ],
  },
  {
    id: 'ch1-clinic-bath',
    title: '白大褂与一盆温水',
    subtitle: '初入屋檐 · 第 2 幕',
    body:
      '你再次被装进箱子，但这一次门开在满是{{human:消毒水|刺鼻却干净的气味}}的桌子上。回家后还有一盆冒热气的温水，毛巾把你整个裹成一团。',
    footnote: '新领养动物的驱虫、疫苗与基础体检往往在首月完成，短期应激后换来长期健康保障。',
    timespan: [1, 1],
    choices: [
      {
        id: 'lean-arm',
        label: '把头埋进他的臂弯里忍过去',
        detail: '虽然发抖，但你没有亮爪子。',
        outcome: '他一只手按住你的肩，另一只手一直轻拍你。回到家，你得到了人生第一根营养膏。',
        bond: 10,
        effects: { health: 10, trust: 8, mood: 4 },
      },
      {
        id: 'towel-wrap',
        label: '挣扎着溅湿他一身，再被毛巾卷起来',
        detail: '你还是讨厌水，但没有逃跑。',
        outcome: '他满脸水珠地笑了一声，把吹风机开到最小档，一点一点把你烘暖。',
        bond: 7,
        effects: { health: 8, mood: 6, energy: -4 },
      },
      {
        id: 'hide-after',
        label: '吹干后钻回纸箱，生了半天气',
        detail: '需要一点时间原谅这件事。',
        outcome: '你背对着客厅趴了一下午。晚饭时他把碗放在箱口，你闻了闻，还是吃光了。',
        bond: 3,
        effects: { health: 8, mood: -2, hunger: 6 },
      },
    ],
  },
  {
    id: 'ch1-first-call',
    title: '第一次回头',
    subtitle: '初入屋檐 · 第 3 幕',
    body:
      '傍晚的客厅亮着暖黄的灯。他在厨房喊了一声你的{{human:名字|那个专属于你的音节}}。这一次，你没有先看门，而是先转过头看他。',
    footnote: '当动物开始稳定回应固定呼唤并主动靠近，意味着它已把新环境视作安全领地。',
    timespan: [1, 2],
    choices: [
      {
        id: 'run-over',
        label: '踩着拖鞋的节奏小跑过去',
        detail: '尾巴竖起来，像一面小小的旗子。',
        outcome: '你跑到他脚边蹭了一圈。他愣了一下，蹲下来把你抱起来转了半圈。',
        bond: 12,
        effects: { mood: 10, trust: 10, energy: 4 },
      },
      {
        id: 'slow-tail',
        label: '躺在原地，慢悠悠晃两下尾巴',
        detail: '听见了，但要保持一点矜持。',
        outcome: '他走过来揉了揉你的耳朵，说「原来你真听得懂」。屋子里很暖。',
        bond: 8,
        effects: { mood: 8, trust: 6, energy: 6 },
      },
      {
        id: 'bring-toy',
        label: '叼来一只旧袜子，放在他脚边',
        detail: '这是你在屋子里找到的猎物。',
        outcome: '他哭笑不得地接过袜子，又从抽屉里拿出一条真正属于你的小毯子。',
        bond: 10,
        effects: { mood: 10, trust: 8 },
      },
    ],
  },
];

const CHAPTER_2_SCENES: IndoorSceneDefinition[] = [
  {
    id: 'ch2-footsteps',
    title: '玄关的三十秒',
    subtitle: '四季安稳 · 第 1 幕',
    body:
      '你学会了在{{human:防盗门钥匙|一串金属的响动}}响起前三十秒守到玄关。楼梯间的回声里，你能准确分辨哪一双鞋属于这间屋子。',
    footnote: '规律的生活节奏与可预测的互动，是家养动物安全感的核心来源。',
    timespan: [8, 12],
    choices: [
      {
        id: 'wait-door',
        label: '每天在玄关等他回来',
        detail: '钥匙声一响，尾巴先动。',
        outcome: '他一开门就被你撞了个满怀。这个动作重复了很多年，从没腻过。',
        bond: 12,
        effects: { mood: 8, trust: 8, energy: 4 },
      },
      {
        id: 'windowsill',
        label: '窝在窗台，俯瞰楼下那条巷子',
        detail: '你曾经在那里找过饭。',
        outcome: '你看着楼下有人放下一只碗。你没有下去，只是把下巴搁在窗台上。',
        bond: 8,
        effects: { mood: 10, energy: 6 },
      },
      {
        id: 'heating',
        label: '整个冬天占住暖气片',
        detail: '这是你应得的。',
        outcome: '你把暖气片前的位置睡出了一个凹形。他给你铺了一块旧毛巾。',
        bond: 10,
        effects: { mood: 8, health: 6, energy: 8 },
      },
    ],
  },
  {
    id: 'ch2-spring-festival',
    title: '屋檐下的春节',
    subtitle: '四季安稳 · 第 2 幕',
    body:
      '窗外炸开一串{{human:烟花|又亮又响的火球}}，玻璃轻轻发抖。但屋子里亮着灯，电视很吵，你的碗里多了一块没放盐的{{human:水煮鸡胸|热腾腾的白肉}}。街上不再是空城。',
    footnote: '春节的鞭炮声对听觉敏感的犬猫极易造成惊吓，室内拉窗帘与陪伴可明显降低走失与应激风险。',
    timespan: [8, 12],
    choices: [
      {
        id: 'curl-lap',
        label: '钻进他怀里，把耳朵贴在他胸口',
        detail: '心跳声比窗外的响声更稳。',
        outcome: '他拉上厚窗帘，把你整只揽在毯子里。外面炸了一夜，你睡得很安稳。',
        bond: 12,
        effects: { mood: 10, trust: 8, energy: 6 },
      },
      {
        id: 'watch-fireworks',
        label: '隔着玻璃看远处的亮光',
        detail: '今年你不用找纸箱躲起来了。',
        outcome: '远处的烟花映在窗玻璃上，也映在你眼睛里。他端着水杯站在你身旁。',
        bond: 8,
        effects: { mood: 8, trust: 4 },
      },
      {
        id: 'guard-bowl',
        label: '守在餐桌旁，等那块专属的年夜饭',
        detail: '仪式感很重要。',
        outcome: '碗刚放下你就埋头吃了个干干净净。他笑着说，今年又胖了半斤。',
        bond: 10,
        effects: { hunger: 12, mood: 10, health: 4 },
      },
    ],
  },
  {
    id: 'ch2-summer-box',
    title: '快递纸箱与夏夜空调',
    subtitle: '四季安稳 · 第 3 幕',
    body:
      '盛夏的柏油路一定很烫，但屋里的{{human:空调|头顶吹下凉风的机器}}一直嗡嗡响着。他拆完快递，总是把空纸箱留到你睡腻为止。',
    footnote: '稳定的室内温湿度与环境丰容，使家养犬猫的平均寿命远高于户外流浪群体。',
    timespan: [8, 12],
    choices: [
      {
        id: 'claim-box',
        label: '第一时间跳进新拆的纸箱',
        detail: '哪怕它比你小了一圈。',
        outcome: '你把自己硬生生塞进纸箱，露出一截尾巴。他拍了十几张照片。',
        bond: 8,
        effects: { mood: 10, energy: 6 },
      },
      {
        id: 'late-desk',
        label: '趴在书桌角，陪他加班到深夜',
        detail: '键盘很吵，但台灯很暖。',
        outcome: '凌晨一点他合上电脑，发现你把下巴垫在他手腕边睡着了。',
        bond: 12,
        effects: { mood: 8, trust: 10, energy: 2 },
      },
      {
        id: 'balcony-breeze',
        label: '趴在封闭阳台的纱窗边吹晚风',
        detail: '闻一闻雨后潮湿的草木味。',
        outcome: '楼下传来夜市和蝉鸣，你打了个哈欠，转身走回铺着凉席的客厅。',
        bond: 8,
        effects: { mood: 10, health: 4, energy: 6 },
      },
    ],
  },
];

const CHAPTER_3_SCENES: IndoorSceneDefinition[] = [
  {
    id: 'ch3-tension',
    title: '空气变紧的那一周',
    subtitle: '家庭风浪 · 第 1 幕',
    body:
      '这个家突然安静得让人不安。电话变多了，{{human:房东的微信|屏幕里冰冷的字}}、亲戚的劝说，或者餐桌上那一叠{{human:化验单|印着密密麻麻数字的纸}}，让他的肩膀一直塌着。',
    footnote: '住房变动、家庭成员过敏或高额医疗账单，是现实中家养动物面临的最大不确定性。',
    timespan: [10, 14],
    choices: [
      {
        id: 'quiet-lean',
        label: '走过去，轻轻把头搁在他脚背上',
        detail: '你不懂数字，但你知道他很难过。',
        outcome: '他弯腰摸了摸你的背，长长呼出一口气，说「再想想办法」。',
        bond: 12,
        effects: { mood: 4, trust: 8 },
      },
      {
        id: 'act-normal',
        label: '像往常一样，到点就在玄关迎他',
        detail: '把日常留住，也许风浪就会过去。',
        outcome: '门开了，他疲惫的脸上还是挤出一个笑，照旧先给你换了水。',
        bond: 8,
        effects: { mood: 2, energy: 4 },
      },
      {
        id: 'under-bed',
        label: '敏感地钻回床底，竖起耳朵听',
        detail: '屋里的气味变得像离开前那样。',
        outcome: '你一整天没有出来。他趴在床边叫了你好几声，语气里多了几分无力。',
        bond: -6,
        effects: { mood: -8, trust: -4 },
      },
    ],
  },
  {
    id: 'ch3-bills',
    title: '搬家纸箱与账单',
    subtitle: '家庭风浪 · 第 2 幕',
    body:
      '客厅堆起了半人高的{{human:纸箱|装满衣服和书的方盒子}}。有人在电话那头说「{{human:送走算了|把它放回外面}}」，你听得清清楚楚，每一个字都不再失真。',
    footnote: '在换房、添丁或经济承压阶段，是否愿意为伴侣动物多走一步，往往决定了它后半生的走向。',
    timespan: [10, 14],
    choices: [
      {
        id: 'nuzzle-hand',
        label: '跳上沙发，把额头抵住他握手机的手',
        detail: '提醒他，你还在这里。',
        outcome: '他挂断了电话，把脸埋在你脖子后面待了很久。第二天，他开始看更远的房子。',
        bond: 12,
        effects: { mood: 6, trust: 10, energy: -4 },
      },
      {
        id: 'stay-small',
        label: '把自己缩在角落，不叫也不掉毛',
        detail: '只要足够乖，也许就不会被算作麻烦。',
        outcome: '你连吃饭都放轻了声音。他看见你缩成一团的样子，眼眶有点红。',
        bond: 2,
        effects: { mood: -6, energy: 2 },
      },
      {
        id: 'scratch-door',
        label: '焦躁地在门口来回踱步、抓挠门框',
        detail: '不安正在把你推回从前的习惯。',
        outcome: '门框多了几道抓痕，屋里的争吵声也大了一些。空气绷到了极点。',
        bond: -10,
        effects: { mood: -10, trust: -8, energy: -6 },
      },
    ],
  },
  {
    id: 'ch3-decision',
    title: '留下，还是那只箱子',
    subtitle: '家庭风浪 · 第 3 幕',
    body:
      '最难的那个晚上终于来了。柜顶那只曾经带你回家的{{human:航空箱|漆黑的塑料方盒}}被擦干净放在客厅中央。屋子里只剩时钟走动的声音。',
    footnote: '住房限制、家庭成员过敏与高额医疗费，是中国家庭弃养最现实的三大诱因之一。',
    timespan: [10, 14],
    choices: [
      {
        id: 'stand',
        label: '把头靠在他膝盖上，什么都不做',
        detail: '你只能陪着。',
        outcome:
          '他打了很久的电话，最后说「那我换房子」。航空箱被用来装你去新家——那里远一点，但窗台照样有太阳。',
        bond: 16,
        effects: { mood: 12, trust: 12, energy: -4 },
        abandonRisk: 0.01,
      },
      {
        id: 'good',
        label: '尽量不添麻烦，安静待着',
        detail: '不叫、不闹、不占地方。',
        outcome:
          '你把自己缩得很小。风浪过去了一部分，但家里的空气一直很紧。他偶尔会在深夜摸摸你的头，说对不起。',
        bond: 4,
        effects: { mood: -4, trust: 4, energy: 4 },
        abandonRisk: 0.14,
      },
      {
        id: 'escape',
        label: '察觉到熟悉的紧张，先躲起来',
        detail: '你记得这种气氛的结局。',
        outcome: '你躲在床底三天。第四天，那只熟悉的箱子被从柜顶拿了下来。',
        bond: -12,
        effects: { mood: -12, trust: -8, energy: -6 },
        abandonRisk: 0.32,
      },
    ],
  },
];

const CHAPTER_4_SCENES: IndoorSceneDefinition[] = [
  {
    id: 'ch4-sill',
    title: '跳不上的窗台',
    subtitle: '白须岁月 · 第 1 幕',
    body:
      '你的胡须开始泛白。某天下午，你在那个曾经轻松一跃的{{human:窗台|看得到楼下巷子的高处}}前停了两秒，后腿发了两次力，还是落回了地上。第二天，窗台下多了一只包着旧布的小木凳。',
    footnote: '犬猫 7 岁后进入老年期，关节退化往往从“起跳前犹豫”开始，低矮台阶能显著减轻负担。',
    timespan: [16, 24],
    choices: [
      {
        id: 'use-stool',
        label: '踩着小木凳上去，继续看楼下的云',
        detail: '慢一点，但风景还是一样的。',
        outcome: '你先踩上木凳，再迈上窗台。他在身后轻轻托了一下，像怕你摔着。',
        bond: 12,
        effects: { mood: 10, health: 4, energy: 4 },
      },
      {
        id: 'floor-sun',
        label: '不再执着高处，改睡地板上那块光',
        detail: '光落到哪，哪里就是好地方。',
        outcome: '他把你的软垫搬到了阳光正中央。你趴下时，骨头松快了不少。',
        bond: 10,
        effects: { mood: 8, health: 6, energy: 6 },
      },
      {
        id: 'ask-lift',
        label: '回头看他一眼，等他把你抱上去',
        detail: '老了以后，撒娇变得理直气壮。',
        outcome: '他立刻懂了，弯腰稳稳把你抱上窗台，还顺手给你理了理泛白的胡须。',
        bond: 14,
        effects: { mood: 12, trust: 8 },
      },
    ],
  },
  {
    id: 'ch4-slow-steps',
    title: '变慢的脚步与泡软的粮',
    subtitle: '白须岁月 · 第 2 幕',
    body:
      '你的牙口松了，碗里的干粮换成了温水泡软的{{human:罐头拌饭|软绵绵带热气的食物}}。以前他总要追着你跑，现在每走几步，他都会停下来回头等你。',
    footnote: '高龄犬猫常见牙周退化与听力下降，温和饮食与降低生活节奏能显著提升晚年舒适度。',
    timespan: [16, 24],
    choices: [
      {
        id: 'follow',
        label: '他走到哪，你就慢慢跟到哪',
        detail: '哪怕只是去厨房倒一杯水。',
        outcome: '你跟着他走，每一步都慢。他会停下来等你，从不等得不耐烦。',
        bond: 14,
        effects: { mood: 10, trust: 10, energy: -4 },
      },
      {
        id: 'slow-meal',
        label: '慢慢把碗里每一口都吃完',
        detail: '你不想让他看着空不掉的碗发愁。',
        outcome: '你花比以前久三倍的时间吃光了饭。他松了一口气，摸了摸你的下巴。',
        bond: 10,
        effects: { hunger: 10, health: 6, mood: 8 },
      },
      {
        id: 'sofa-nap',
        label: '靠在沙发边听他说话，听着听着就打盹',
        detail: '声音有点远了，但温度还在。',
        outcome: '他把电视调小了声，顺手把一条薄毯盖在你身上。',
        bond: 10,
        effects: { mood: 8, energy: 10 },
      },
    ],
  },
  {
    id: 'ch4-moving-light',
    title: '守着那块移动的光',
    subtitle: '白须岁月 · 第 3 幕',
    body:
      '你不再需要算计食物、天气或者街上的车灯。日子只剩下晒太阳、等他回家，和在他脚边睡着。你睡的时间越来越长，梦里偶尔还会闪过很多年前那条巷子。',
    footnote: '被温柔照护到生命末期的动物，往往会用最安静的贴近表达告别前的信任。',
    timespan: [16, 24],
    choices: [
      {
        id: 'sun',
        label: '每天挪到那块光里',
        detail: '光会移动，你会跟着挪。',
        outcome: '你在那块光里睡了很多个下午。他给你加了一块软垫，说「慢点走」。',
        bond: 12,
        effects: { mood: 12, health: 4, energy: 6 },
      },
      {
        id: 'lick-hand',
        label: '趁清醒时，认真舔一舔他的手背',
        detail: '像当年第一次嗅他掌心那样。',
        outcome: '你的舌头有点干，他没有躲，只是把另一只手也覆了上来，轻轻捂着你。',
        bond: 14,
        effects: { mood: 12, trust: 10 },
      },
      {
        id: 'sleep',
        label: '睡得更久，不再勉强起身',
        detail: '身体在提醒你。',
        outcome: '你睡的时间越来越长。醒来时，他常坐在旁边看着你，手放在你背上。',
        bond: 10,
        effects: { mood: 8, health: 2, energy: 8 },
      },
    ],
  },
];

/** 5 大章（第 1–4 章各含 3 幕共 12 幕 + 第 5 章最后一天告别仪式） */
export const INDOOR_CHAPTERS: IndoorChapterDefinition[] = [
  {
    chapter: 1,
    title: '第一晚',
    subtitle: '初入屋檐',
    body: CHAPTER_1_SCENES[0].body,
    footnote: CHAPTER_1_SCENES[0].footnote,
    timespan: [2, 4],
    choices: CHAPTER_1_SCENES[0].choices,
    scenes: CHAPTER_1_SCENES,
  },
  {
    chapter: 2,
    title: '四季安稳',
    subtitle: '听懂脚步声',
    body: CHAPTER_2_SCENES[0].body,
    footnote: CHAPTER_2_SCENES[0].footnote,
    timespan: [24, 36],
    choices: CHAPTER_2_SCENES[0].choices,
    scenes: CHAPTER_2_SCENES,
  },
  {
    chapter: 3,
    title: '家庭风浪',
    subtitle: '现实考验',
    body: CHAPTER_3_SCENES[2].body,
    footnote: CHAPTER_3_SCENES[2].footnote,
    timespan: [30, 42],
    choices: CHAPTER_3_SCENES[2].choices,
    scenes: CHAPTER_3_SCENES,
  },
  {
    chapter: 4,
    title: '白须岁月',
    subtitle: '慢慢变老',
    body: CHAPTER_4_SCENES[0].body,
    footnote: CHAPTER_4_SCENES[0].footnote,
    timespan: [48, 72],
    choices: CHAPTER_4_SCENES[0].choices,
    scenes: CHAPTER_4_SCENES,
  },
  {
    chapter: 5,
    title: '最后一天',
    subtitle: '告别仪式',
    body:
      '你比平时更早醒来。阳光落到地板上，慢慢挪向沙发角。你的身体很轻，也很累，体力只够再做两件小事。',
    footnote: '高龄动物的自然离世常伴随食欲下降与长时间睡眠；安静的陪伴比抢救更符合动物福利。',
    timespan: [0, 0],
    choices: [],
    scenes: [],
  },
];

export const TOTAL_INDOOR_SCENES = INDOOR_CHAPTERS.reduce((sum, ch) => sum + ch.scenes.length, 0);

export function getIndoorChapter(chapter: number): IndoorChapterDefinition {
  const found = INDOOR_CHAPTERS.find((c) => c.chapter === chapter);
  if (!found) throw new Error(`未知家养章节：${chapter}`);
  return found;
}

export function getIndoorScene(chapter: number, sceneIndex = 0): IndoorSceneDefinition {
  const chapterDef = getIndoorChapter(chapter);
  if (chapterDef.scenes.length === 0) {
    throw new Error(`家养第 ${chapter} 章没有子幕`);
  }
  const safeIndex = Math.max(0, Math.min(sceneIndex, chapterDef.scenes.length - 1));
  return chapterDef.scenes[safeIndex];
}
