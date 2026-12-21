import type { ActionFeedbackCondition, ActionId, ActionMicroEvent, GameState } from '../types';

/**
 * 白天行动后 2 选 1 内嵌微抉择事件（17 条）。
 * 全部逐字纯手写，覆盖 8 类领地，严格猫狗生态分轨，无草稿斜杠或物种违和词。
 * 每条均配受四维状态（饱腹 / 亲人度 / 健康 / 心情）驱动的差异化 outcomes。
 */

const CAMPUS = 'campus';
const RIVER = 'riverbank-bridge';
const MARKET = 'wet-market';
const COMPOUND = 'old-compound';
const STORE = 'commercial-street';
const YARD = 'industrial-yard';
const ALLEY = 'town-alley';
const RURAL = 'rural-field';
const PARK = 'city-park';
const VILLAGE = 'urban-village';
const HOSPITAL = 'hospital-yard';
const TEMPLE = 'temple-hill';
const HUB = 'transit-hub';
const GARAGE = 'underground-garage';
const VACATION = [1, 2, 7, 8];
const NOT_VACATION = [3, 4, 5, 6, 9, 10, 11, 12];

export const ACTION_MICRO_EVENTS: ActionMicroEvent[] = [
  /* ===== 高校园区（4 条）===== */
  {
    id: 'me-campus-cat-refill',
    weight: 4,
    when: { territories: [CAMPUS], species: 'cat', timeOfDay: 'day', actions: ['scavenge', 'beg'], months: NOT_VACATION },
    eyebrow: '投喂点 · 顺手一刻',
    title: '正在补粮的学生',
    body: '穿卫衣的同学正蹲在花坛边往猫碗里倒新粮，袋口沙沙作响，还没注意到你就在一步之外。',
    choices: [
      {
        id: 'refill-cat-a',
        label: '过去蹭他裤脚',
        detail: '放轻脚步，用侧脸贴一贴他的裤管。',
        outcomes: [
          {
            id: 'affectionate-pet', weight: 3,
            when: { minTrust: 55, minMood: 55, minHealth: 40 },
            text: '他笑出声来，专门从兜里多拆了半条猫条挤到你嘴边，还轻轻挠了挠你的下巴。',
            effects: { hunger: 4, trust: 3, mood: 3 },
            adoptionDelta: 0.008,
          },
          {
            id: 'faint-affection', weight: 2,
            when: { maxHunger: 30 },
            text: '你饿得步子发虚，蹭得没多少力气。他一眼看出你瘦，特意又倒了半盒温水摆在碗旁。',
            effects: { hunger: 3, health: 2, trust: 1 },
          },
          {
            id: 'neutral', weight: 1,
            text: '他低头看了你一眼，没伸手打扰你，把猫碗加满便起身走开了。',
            effects: { hunger: 2, trust: 1 },
          },
        ],
      },
      {
        id: 'refill-cat-b',
        label: '就地躺下露肚皮',
        detail: '顺势翻过身，把最软的地方亮给他看。',
        outcomes: [
          {
            id: 'belly-up', weight: 3,
            when: { minTrust: 65, minMood: 60 },
            text: '他小声夸了一句「太会撒娇了」，顺手往你的猫碗里又多添了小半勺冻干。',
            effects: { hunger: 4, mood: 3, trust: 2 },
            adoptionDelta: 0.008,
          },
          {
            id: 'half-belly', weight: 2,
            when: { maxTrust: 35 },
            text: '翻到一半你还是警惕地收紧了爪子，没敢真让他摸，只等他起身退开后才埋头吃新粮。',
            effects: { hunger: 2, mood: -1 },
            socialDelta: -2,
          },
          {
            id: 'neutral-b', weight: 1,
            text: '他蹲着多看了你两眼，笑着拍拍手里的粮袋，倒完粮便轻手轻脚走了。',
            effects: { hunger: 2, mood: 1 },
          },
        ],
      },
    ],
  },

  {
    id: 'me-campus-dog-canteen',
    weight: 4,
    when: { territories: [CAMPUS], species: 'dog', timeOfDay: 'day', actions: ['scavenge', 'beg'], months: NOT_VACATION },
    eyebrow: '食堂后门 · 拎袋阿姨',
    title: '拎着大塑料袋的阿姨',
    body: '食堂后门刚推开，一位拎着鼓囊囊塑料袋的阿姨走了出来，风里飘着鸡架和热馒头的香味。',
    choices: [
      {
        id: 'canteen-dog-a',
        label: '原地坐端正摇尾巴',
        detail: '不往前扑，用最规矩的坐姿等她看你。',
        outcomes: [
          {
            id: 'wag-sit', weight: 3,
            when: { minTrust: 50, minMood: 50 },
            text: '阿姨忍不住笑起来，解开袋口把留出来的鸡架和半个馒头倒在干净的石阶上给你。',
            effects: { hunger: 5, trust: 2, mood: 2 },
            adoptionDelta: 0.006,
          },
          {
            id: 'quiet-wag', weight: 2,
            when: { maxTrust: 35 },
            text: '你尾巴摇得有些拘谨，阿姨还是停下脚，掰了一小块馒头皮轻轻丢过来。',
            effects: { hunger: 3, trust: 1 },
          },
          {
            id: 'neutral', weight: 1,
            text: '她回头看了你一眼，像是怕保安看见，快步绕过墙角把袋子放到了垃圾站边。',
            effects: { hunger: 1 },
          },
        ],
      },
      {
        id: 'canteen-dog-b',
        label: '隔两米轻呜一声',
        detail: '保持礼貌距离，小声提醒她你在这儿。',
        outcomes: [
          {
            id: 'soft-whine', weight: 3,
            when: { minTrust: 40 },
            text: '阿姨听见动静停下步子，往你脚边多倒了半勺温热菜汤拌饭。',
            effects: { hunger: 4, trust: 2, mood: 1 },
          },
          {
            id: 'ignore', weight: 1,
            text: '风把声音吹散了，她没听清，拎着袋子径直走了过去。',
            effects: {},
          },
        ],
      },
    ],
  },

  {
    id: 'me-campus-vacation-dorm',
    weight: 3,
    when: { territories: [CAMPUS], timeOfDay: 'day', actions: ['scavenge'], months: VACATION },
    eyebrow: '假期校园 · 留校生',
    title: '空荡宿舍楼下的脚步声',
    body: '放假后的宿舍楼静得发空，只有一个楼道口传来下楼倒垃圾的脚步声。',
    choices: [
      {
        id: 'vacation-dorm-a',
        label: '轻步跟到水房门口',
        detail: '不挡他路，只让他知道你还守在这栋楼下。',
        outcomes: [
          {
            id: 'follow-to-room-cat', weight: 3,
            when: { species: 'cat', minTrust: 45 },
            text: '留校生看见你跟着，回宿舍抓了半盒留存的猫粮倒在水房外台阶上，顺手换了碗清水。',
            effects: { hunger: 4, trust: 2, mood: 2 },
          },
          {
            id: 'follow-to-room-dog', weight: 3,
            when: { species: 'dog', minTrust: 45 },
            text: '留校生认出你是熟面孔，折回屋拿了半根火腿肠和两片面包放在台阶上，还给你倒了碗清水。',
            effects: { hunger: 4, trust: 2, mood: 2 },
          },
          {
            id: 'lost-track', weight: 1,
            text: '防盗门咔哒一声合上，脚步声消失在楼梯深处，你在门口转了两圈便离开了。',
            effects: { mood: -1 },
          },
        ],
      },
      {
        id: 'vacation-dorm-b',
        label: '在台阶下安静抬头看着',
        detail: '不出声，把瘦下来的身形露在日光里。',
        outcomes: [
          {
            id: 'gentle-look', weight: 3,
            when: { minMood: 45 },
            text: '他扔完垃圾特意停住脚步，把兜里剩下的半袋饼干全拆开摆在台阶角给你。',
            effects: { hunger: 3, trust: 1, mood: 2 },
          },
          {
            id: 'no-notice', weight: 1,
            text: '他戴着耳机低头看手机，放完垃圾便直接上楼了。',
            effects: {},
          },
        ],
      },
    ],
  },

  {
    id: 'me-campus-lawn-nap',
    weight: 3,
    when: { territories: [CAMPUS], timeOfDay: 'day', actions: ['rest', 'beg'] },
    eyebrow: '草坪午后 · 帆布包',
    title: '草坪旁晒太阳的同学',
    body: '午后的草坪晒得发暖，一位戴着耳机的同学靠在树下看书，身旁的帆布包敞着口。',
    choices: [
      {
        id: 'lawn-a',
        label: '把下巴轻轻搭在对方鞋边',
        detail: '慢慢靠过去，别吓着专心看书的人。',
        outcomes: [
          {
            id: 'gentle-head', weight: 3,
            when: { minTrust: 55, minMood: 55 },
            text: '他摘下一边耳机笑起来，把包里的半块苏打饼干掰碎喂给你，又轻轻顺了顺你的背毛。',
            effects: { hunger: 2, trust: 2, mood: 3 },
          },
          {
            id: 'shifted', weight: 2,
            text: '他轻轻挪了一下鞋尖，没有赶你走，让你靠在树影里安安静静眯了一会儿。',
            effects: { mood: 1, energy: 2 },
          },
        ],
      },
      {
        id: 'lawn-b',
        label: '在半米外团起身子打盹',
        detail: '安静陪着晒一段太阳。',
        outcomes: [
          {
            id: 'bag-owner-cat', weight: 2,
            when: { species: 'cat', minTrust: 45 },
            text: '他起身收书时，从帆布包夹层掏出一小袋猫粮撒在草坪边，轻声说了句「拜拜」。',
            effects: { hunger: 3, mood: 2 },
          },
          {
            id: 'bag-owner-dog', weight: 2,
            when: { species: 'dog', minTrust: 45 },
            text: '他合上书起身前，从帆布包里翻出半块鸡肉面包撕成小块留在草边给你。',
            effects: { hunger: 3, mood: 2 },
          },
          {
            id: 'sleep-nearby', weight: 2,
            text: '树影缓缓挪过草地，谁也没打扰谁，你们一起把这半小时太阳晒完了。',
            effects: { energy: 2, mood: 1 },
          },
        ],
      },
    ],
  },

  /* ===== 沿河桥洞（3 条）===== */
  {
    id: 'me-river-angler-bait',
    weight: 4,
    when: { territories: [RIVER], timeOfDay: 'day', actions: ['scavenge', 'beg'] },
    eyebrow: '桥墩水边 · 钓鱼老人',
    title: '刚支好钓竿的老人',
    body: '桥墩石阶边有位老人刚支起钓竿，脚旁摆着半盆搓好的饵料，正低头挂钩。',
    choices: [
      {
        id: 'angler-a',
        label: '凑近轻轻闻他的饵料盆',
        detail: '收住爪子，千万别拱翻盆沿。',
        outcomes: [
          {
            id: 'curious-sniff', weight: 3,
            when: { minTrust: 45 },
            text: '老人被你认真的样子逗乐了，捏了一小团面饵丢在干净石板上给你解馋。',
            effects: { hunger: 2, trust: 2, mood: 1 },
          },
          {
            id: 'grumpy-old', weight: 1,
            text: '他怕你碰撒饵料，挥了挥手把你赶远了两步。',
            effects: { mood: -1, trust: -1 },
          },
        ],
      },
      {
        id: 'angler-b',
        label: '退后一步端坐盯水面',
        detail: '像个老练的监工一样安静守着。',
        outcomes: [
          {
            id: 'quiet-watch', weight: 3,
            when: { minTrust: 40 },
            text: '没多久浮漂一沉，他提上来一条指头长的小杂鱼，顺手往你面前一甩。',
            effects: { hunger: 3, mood: 2, trust: 1 },
          },
          {
            id: 'no-attention', weight: 1,
            text: '水面半天没动静，他专注盯着浮漂，从头到尾没顾上理你。',
            effects: { mood: 1 },
          },
        ],
      },
    ],
  },

  {
    id: 'me-river-runner-water',
    weight: 3,
    when: { territories: [RIVER], timeOfDay: 'day', actions: ['rest', 'follow-human'] },
    eyebrow: '绿道长椅 · 歇脚跑者',
    title: '拧开矿泉水瓶的跑者',
    body: '绿道长椅边有位晨跑的人停下来喘气，拧开矿泉水瓶喝了两口，瓶口沾着水珠。',
    choices: [
      {
        id: 'runner-a',
        label: '等他放下瓶子后凑近讨水',
        detail: '站在两步外抬头看着水瓶。',
        outcomes: [
          {
            id: 'drink-remains', weight: 3,
            when: { minTrust: 45 },
            text: '他看懂了你的眼神，弯腰把瓶里剩下的清水缓缓倒进石阶凹处，等你舔了个干干净净。',
            effects: { health: 2, trust: 2, mood: 1 },
          },
          {
            id: 'early-approach', weight: 1,
            text: '你凑得有点急，他下意识往后退了一步，拧紧瓶盖便继续往前跑了。',
            effects: { trust: -1 },
          },
        ],
      },
      {
        id: 'runner-b',
        label: '绕到长椅阴影下歇着',
        detail: '不打扰人，只借一点河边树荫。',
        outcomes: [
          {
            id: 'water-split', weight: 2,
            when: { minMood: 50 },
            text: '他起身前特意往长椅旁的干石板上倒了小半瓶水，回头对你扬了扬手。',
            effects: { health: 1, mood: 2 },
          },
          {
            id: 'shadow-rest', weight: 2,
            text: '长椅阴影下凉爽安静，他歇完脚便跑远了，把整阵河风留给了你。',
            effects: { energy: 2 },
          },
        ],
      },
    ],
  },

  {
    id: 'me-river-reed-nest',
    weight: 3,
    when: { territories: [RIVER], timeOfDay: 'day', actions: ['build-shelter'] },
    eyebrow: '桥墩风口 · 旧防潮垫',
    title: '被风吹落的半张防潮垫',
    body: '桥墩风口处卡着半张露营人落下的旧防潮垫，锡箔面还完好，能隔湿气。',
    choices: [
      {
        id: 'reed-a',
        label: '拖到高处石台铺平',
        detail: '高处干燥，涨水也不容易漫上来。',
        outcomes: [
          {
            id: 'high-nest-strong', weight: 2,
            when: { minHealth: 50 },
            text: '你咬住边角费力拖上高台铺平整，踩上去隔凉又厚实，心里踏实了不少。',
            effects: { mood: 2, energy: -1 },
            familiarityDelta: 2,
          },
          {
            id: 'high-nest', weight: 2,
            text: '你一点点把垫子挪到石台边压好，虽然偏了一角，但今晚总算不用直接贴冷水泥了。',
            effects: { mood: 1 },
          },
        ],
      },
      {
        id: 'reed-b',
        label: '先叼进桥缝藏起来',
        detail: '桥缝隐蔽，不会被保洁收走。',
        outcomes: [
          {
            id: 'hidden-nest', weight: 2,
            text: '你把它塞进最深的一道桥缝里，里面又暗又避风，刚好够蜷成一团睡个好觉。',
            effects: { energy: 2, mood: 1 },
          },
        ],
      },
    ],
  },

  /* ===== 老小区（3 条：含猫狗独立分轨晒太阳）===== */
  {
    id: 'me-compound-auntie-bag',
    weight: 4,
    when: { territories: [COMPOUND], timeOfDay: 'day', actions: ['scavenge', 'beg'] },
    eyebrow: '单元门口 · 拎袋阿姨',
    title: '刚拎垃圾袋下楼的阿姨',
    body: '单元防盗门一开，有位阿姨拎着两只塑料袋走出来，其中一只隐约透出肉汤饭的热气。',
    choices: [
      {
        id: 'compound-a',
        label: '轻声叫一声蹭过去',
        detail: '放柔声音，别挡住她下台阶的脚。',
        outcomes: [
          {
            id: 'soft-call', weight: 3,
            when: { minTrust: 45 },
            text: '阿姨低头看见你笑开了，把手里专门留出的半盒拌饭倒在花坛砖沿上，叮嘱你慢慢吃。',
            effects: { hunger: 4, trust: 2, mood: 2 },
          },
          {
            id: 'ignored', weight: 1,
            text: '楼道里正好有人喊她，她急着应声，没留意到墙根的你便匆匆走过去了。',
            effects: {},
          },
        ],
      },
      {
        id: 'compound-b',
        label: '在花坛边端坐等她回来',
        detail: '安安静静守在老位置。',
        outcomes: [
          {
            id: 'quiet-wait', weight: 3,
            when: { minTrust: 50 },
            text: '她倒完垃圾折返时一眼看见你，特意回楼道口拿了点留下的剩肉放在你面前。',
            effects: { hunger: 3, trust: 2, mood: 1 },
          },
          {
            id: 'gone', weight: 1,
            text: '她倒完垃圾顺路去了小区门外买菜，没有立刻回来。',
            effects: {},
          },
        ],
      },
    ],
  },

  {
    id: 'me-compound-cat-car',
    weight: 3,
    when: { territories: [COMPOUND], species: 'cat', timeOfDay: 'day', actions: ['rest', 'build-shelter'] },
    eyebrow: '老楼院里 · 午后暖阳',
    title: '晒得发暖的引擎盖与石阶',
    body: '正午日头把单元门旁一辆刚停稳的轿车引擎盖烘得暖烘烘，旁边矮石阶也亮堂堂的。',
    choices: [
      {
        id: 'cat-car-a',
        label: '轻轻跳上引擎盖摊开',
        detail: '车头余温最足，晒着最舒服。',
        outcomes: [
          {
            id: 'engine-warm', weight: 3,
            when: { minMood: 45 },
            text: '铁皮暖得恰到好处，你把四只爪子全揣进肚子底下，呼噜声轻得只有自己听见。',
            effects: { energy: 2, mood: 3 },
          },
          {
            id: 'car-alarm', weight: 1,
            text: '车身轻轻一晃响起了警报，车主隔着窗户拍了拍玻璃，你赶紧一跃跳回了花坛。',
            effects: { mood: -2, energy: -1 },
          },
        ],
      },
      {
        id: 'cat-car-b',
        label: '趴在单元门矮石阶上晒',
        detail: '踏实安稳，不怕惊动车主。',
        outcomes: [
          {
            id: 'steps-sun', weight: 2,
            text: '矮石阶被太阳晒透了，暖意顺着毛钻进骨缝，踏实又安稳。',
            effects: { energy: 2, mood: 1 },
          },
        ],
      },
    ],
  },

  {
    id: 'me-compound-dog-eaves',
    weight: 3,
    when: { territories: [COMPOUND], species: 'dog', timeOfDay: 'day', actions: ['rest', 'build-shelter'] },
    eyebrow: '老楼院里 · 屋檐午后',
    title: '单元门屋檐与花坛干土',
    body: '老楼单元门外有一块晒不到直射太阳的屋檐阴凉，旁边花坛里是一片松软干土。',
    choices: [
      {
        id: 'dog-eaves-a',
        label: '缩进单元门屋檐下伏好',
        detail: '既挡日头又能看清院里动静。',
        outcomes: [
          {
            id: 'eaves-shadow', weight: 3,
            text: '屋檐下穿堂风凉丝丝的，进出买菜的邻居也没赶你，你安安稳稳补了一觉。',
            effects: { energy: 3, mood: 2 },
          },
        ],
      },
      {
        id: 'dog-eaves-b',
        label: '在花坛干土里刨个浅窝',
        detail: '贴着泥土凉快又解乏。',
        outcomes: [
          {
            id: 'dirt-cool', weight: 2,
            text: '你把表层晒热的浮土拨开，肚皮贴在下面微凉的土里，长长舒出一口气。',
            effects: { energy: 2, mood: 2, health: 1 },
          },
        ],
      },
    ],
  },

  /* ===== 菜市场（2 条）===== */
  {
    id: 'me-market-fish-bucket',
    weight: 4,
    when: { territories: [MARKET], timeOfDay: 'day', actions: ['scavenge'] },
    eyebrow: '水产摊边 · 滚落鱼尾',
    title: '洗鱼桶边滚出一截鱼尾',
    body: '水产摊老板正低头刮鳞，一截新鲜鱼尾顺着塑料盆滑落到青石砖上。',
    choices: [
      {
        id: 'fish-a',
        label: '趁老板低头叼了就退',
        detail: '动作要快，别在案板前逗留。',
        outcomes: [
          {
            id: 'quick-grab', weight: 3,
            when: { maxHunger: 45 },
            text: '你饿得眼疾口快，一口叼住鱼尾就退到菜筐后，老板回头瞥了一眼，见你没碰货箱便没追究。',
            effects: { hunger: 4, mood: 1 },
          },
          {
            id: 'quick-grab-norm', weight: 2,
            text: '你动作麻利地叼起鱼尾退开两步，老板忙着招呼顾客，压根没顾上管你。',
            effects: { hunger: 3, mood: 1 },
          },
          {
            id: 'scolded', weight: 1,
            text: '老板眼尖吼了一嗓子，你吓得松口退到巷口，白跑了一趟。',
            effects: { mood: -2, trust: -1 },
          },
        ],
      },
      {
        id: 'fish-b',
        label: '蹲在泡沫箱旁等老板发话',
        detail: '不抢不闹，守着摊头规矩。',
        outcomes: [
          {
            id: 'wait-approval', weight: 3,
            when: { minTrust: 48 },
            text: '老板见你懂规矩没乱扑，顺脚把鱼尾连带一小块鱼腹推到了你面前的排水盖旁。',
            effects: { hunger: 4, trust: 2, mood: 2 },
            familiarityDelta: 2,
          },
          {
            id: 'chased', weight: 1,
            text: '老板正忙着称秤，顺手拿扫帚虚挥了一下示意你让开。',
            effects: { trust: -1 },
          },
        ],
      },
    ],
  },

  {
    id: 'me-market-butcher-glance',
    weight: 3,
    when: { territories: [MARKET], timeOfDay: 'day', actions: ['beg', 'follow-human'] },
    eyebrow: '卤味后门 · 热气腾腾',
    title: '后门飘出的卤香',
    body: '卤味店后门半敞，老汤的热气混着八角香涌出来，店主正把刚捞出的卤货摊凉。',
    choices: [
      {
        id: 'butcher-a',
        label: '凑到门框外轻轻示好',
        detail: '贴着门边停住，绝不跨进门槛。',
        outcomes: [
          {
            id: 'friendly-rub', weight: 3,
            when: { minTrust: 48 },
            text: '店主回头瞧见你守在门外，夹了块不带辣味的边角瘦肉放在纸壳上推了出来。',
            effects: { hunger: 3, trust: 2, mood: 2 },
          },
          {
            id: 'swatted', weight: 1,
            text: '店里正忙着出货，店主挥了挥抹布让你离后厨远一点。',
            effects: { trust: -1, mood: -1 },
          },
        ],
      },
      {
        id: 'butcher-b',
        label: '远远蹲在过道外侧等着',
        detail: '留出整条运货的通道。',
        outcomes: [
          {
            id: 'polite-wait', weight: 2,
            text: '店主出来倒水时看见你老老实实不挡路，顺手扔给你一块凉透的肉筋。',
            effects: { hunger: 3, mood: 1, trust: 1 },
          },
        ],
      },
    ],
  },

  /* ===== 商街便利店（2 条）===== */
  {
    id: 'me-store-door-warmth',
    weight: 3,
    when: { territories: [STORE], timeOfDay: 'day', actions: ['beg', 'rest'] },
    eyebrow: '便利店 · 自动玻璃门',
    title: '自动门滑开时的风',
    body: '顾客推门进出，便利店自动门一开一合，屋里舒适的空调风顺着门缝拂到你的鼻尖。',
    choices: [
      {
        id: 'store-door-a',
        label: '把前爪搭在门垫边看店员',
        detail: '停在感应线外，试探着看一眼收银台。',
        outcomes: [
          {
            id: 'paw-mat', weight: 3,
            when: { minTrust: 42 },
            text: '店员隔着玻璃认出你，趁空档端出一纸杯清水摆在墙角，还对你轻轻点了点头。',
            effects: { health: 2, trust: 2, mood: 2 },
          },
          {
            id: 'door-close', weight: 1,
            text: '门叮咚一声合上，柜台前排着队，店员忙着扫码没顾上看见你。',
            effects: {},
          },
        ],
      },
      {
        id: 'store-door-b',
        label: '退回玻璃外侧安静伏好',
        detail: '不挡进出脚步，守在灯箱阴影下。',
        outcomes: [
          {
            id: 'glass-sit-cat', weight: 3,
            when: { species: 'cat', minTrust: 45 },
            text: '店员出来理门口促销架时，顺手在角落纸碗里倒了一小撮猫粮推给你。',
            effects: { hunger: 3, trust: 2, mood: 1 },
          },
          {
            id: 'glass-sit-dog', weight: 3,
            when: { species: 'dog', minTrust: 45 },
            text: '店员出来收门口纸箱时，顺手把半根温热的临期烤肠放到了你面前的纸垫上。',
            effects: { hunger: 3, trust: 2, mood: 1 },
          },
          {
            id: 'no-notice', weight: 1,
            text: '店员一直在货架深处补货，你借着门廊阴影歇了半晌。',
            effects: { energy: 1 },
          },
        ],
      },
    ],
  },

  {
    id: 'me-store-passerby-sausage',
    weight: 3,
    when: { territories: [STORE], timeOfDay: 'day', actions: ['scavenge', 'follow-human'] },
    eyebrow: '商街路口 · 午休路人',
    title: '刚拆开烤肠袋的上班族',
    body: '便利店门口走出一位刚买完烤肠的上班族，正低头撕开油纸包装。',
    choices: [
      {
        id: 'sausage-a',
        label: '跟走两步抬头看他',
        detail: '保持半步安全距离，别挡住他走路。',
        outcomes: [
          {
            id: 'follow-sausage', weight: 3,
            when: { minTrust: 45 },
            text: '他走两步忽然注意到脚边的小影子，笑着掰下烤肠尖丢在了干净地砖上。',
            effects: { hunger: 3, trust: 2, mood: 1 },
          },
          {
            id: 'ignored-walk', weight: 1,
            text: '他一边回消息一边过斑马线，完全没察觉身后跟着谁。',
            effects: {},
          },
        ],
      },
      {
        id: 'sausage-b',
        label: '原地坐定轻轻蹭他裤脚',
        detail: '只在红灯停步的那两秒轻贴一下。',
        outcomes: [
          {
            id: 'gentle-rub', weight: 3,
            when: { minTrust: 50, minMood: 50 },
            text: '他愣了一下随即笑出声，把剩下半根烤肠全剥好放在路边花台沿上给你。',
            effects: { hunger: 4, trust: 2, mood: 2 },
            adoptionDelta: 0.005,
          },
          {
            id: 'startled', weight: 1,
            text: '他被突然蹭到裤管吓了一跳，快步迈开走了。',
            effects: { trust: -1, mood: -1 },
          },
        ],
      },
    ],
  },

  /* ===== 城郊厂区（2 条）===== */
  {
    id: 'me-yard-lunchbox',
    weight: 4,
    when: { territories: [YARD], timeOfDay: 'day', actions: ['scavenge', 'beg'] },
    eyebrow: '厂区午休 · 轮胎旁',
    title: '蹲着扒盒饭的小学徒',
    body: '修车工棚边，一个沾着机油的小学徒蹲在旧轮胎旁大口扒盒饭，饭盒盖上扣着两块红肠。',
    choices: [
      {
        id: 'yard-lunch-a',
        label: '凑到他脚边安静卧下',
        detail: '不抢饭盒，只让他看见你也在等午饭。',
        outcomes: [
          {
            id: 'sit-near', weight: 3,
            when: { minTrust: 40 },
            text: '他犹豫了两秒，把盒里那块最大的红肠连着一口米饭拨在纸板上推到你面前。',
            effects: { hunger: 4, trust: 2, mood: 2 },
          },
          {
            id: 'chased', weight: 1,
            text: '车间里师傅喊他递扳手，他手忙脚乱让你先走开一点。',
            effects: { trust: -1 },
          },
        ],
      },
      {
        id: 'yard-lunch-b',
        label: '隔着两个轮胎远远盯着',
        detail: '保持距离等他吃完收拾。',
        outcomes: [
          {
            id: 'distance-wait', weight: 2,
            text: '他扒完饭特意留了两口带肉汁的米饭，把饭盒放在轮胎脚下才起身回工位。',
            effects: { hunger: 3, mood: 1 },
          },
        ],
      },
    ],
  },

  {
    id: 'me-yard-sun-cardboard',
    weight: 3,
    when: { territories: [YARD], timeOfDay: 'day', actions: ['build-shelter', 'rest'] },
    eyebrow: '卸货台 · 瓦楞纸箱',
    title: '刚拆完货的厚纸箱垛',
    body: '卸货台边码着一摞刚拆空的双层厚瓦楞纸箱，里面干爽暖和，还没被收废品的拉走。',
    choices: [
      {
        id: 'cardboard-a',
        label: '钻进最里面的干燥深箱',
        detail: '里层风吹不透，也最隐蔽。',
        outcomes: [
          {
            id: 'deep-box', weight: 2,
            text: '最里头那只箱子严丝合缝，你把里面的牛皮纸扒匀铺平，舒舒服服团了进去。',
            effects: { mood: 2, energy: 2 },
          },
        ],
      },
      {
        id: 'cardboard-b',
        label: '叼两张厚纸板垫到铁皮棚下',
        detail: '带回自己的稳妥角落用。',
        outcomes: [
          {
            id: 'shredded-nest', weight: 2,
            text: '你把两张厚纸板拖回铁皮棚下压实，冰凉的水泥地总算垫出了一层暖意。',
            effects: { energy: 1, mood: 1 },
            familiarityDelta: 2,
          },
        ],
      },
    ],
  },

  /* ===== 县城老街巷（1 条）===== */
  {
    id: 'me-alley-steamer',
    weight: 4,
    when: { territories: [ALLEY], timeOfDay: 'day', actions: ['scavenge', 'beg'] },
    eyebrow: '老街晨雾 · 早餐铺',
    title: '揭开笼屉的白雾',
    body: '巷口早餐铺刚揭开竹笼屉，滚烫白雾漫到青石板上，肉包与豆浆的香气直往鼻子里钻。',
    choices: [
      {
        id: 'steamer-a',
        label: '蹭到煤炉砖边规矩坐好',
        detail: '暖和又显眼，离顾客脚边留半步。',
        outcomes: [
          {
            id: 'stove-near', weight: 3,
            when: { minTrust: 42 },
            text: '老板娘一低头看见你，挑出个粘了笼布的肉包掰开晾了晾，轻轻摆在炉边砖头上。',
            effects: { hunger: 4, mood: 2, trust: 2 },
          },
          {
            id: 'chased', weight: 1,
            text: '正赶上买早点的高峰，老板拿火钳敲了敲炉沿让你先避一避。',
            effects: { mood: -1 },
          },
        ],
      },
      {
        id: 'steamer-b',
        label: '绕到后门等掉渣',
        detail: '后门清静，不怕撞着赶路人。',
        outcomes: [
          {
            id: 'backdoor-wait', weight: 2,
            text: '你守在后门没一会儿，伙计出来倒蒸笼水，顺手把几块切掉的油条边丢在了台阶上。',
            effects: { hunger: 3, mood: 1 },
          },
        ],
      },
    ],
  },

  /* ===== 乡村院坝（1 条）===== */
  {
    id: 'me-rural-kitchen-smoke',
    weight: 4,
    when: { territories: [RURAL], timeOfDay: 'day', actions: ['scavenge', 'beg'] },
    eyebrow: '乡村院坝 · 土灶炊烟',
    title: '刚飘起炊烟的矮院门',
    body: '矮土墙后飘起一缕柴火炊烟，屋里传来铁锅翻炒和舀汤的清脆声响。',
    choices: [
      {
        id: 'kitchen-a',
        label: '在门槛外轻轻唤一声',
        detail: '守在院门外，不贸然跨进去。',
        outcomes: [
          {
            id: 'soft-call', weight: 3,
            when: { minTrust: 40 },
            text: '灶前的阿婆端着碗探出头来笑了，往门槛外那块干净青砖上倒了半勺热粥拌菜。',
            effects: { hunger: 4, trust: 2, mood: 2 },
            adoptionDelta: 0.005,
          },
          {
            id: 'dismissed', weight: 1,
            text: '阿婆正忙着看灶火，隔着门挥了挥蒲扇让你先在院外等着。',
            effects: { mood: -1 },
          },
        ],
      },
      {
        id: 'kitchen-b',
        label: '蹲在菜畦田埂边远远看着',
        detail: '不惊动院里，远远候着饭味。',
        outcomes: [
          {
            id: 'far-watch', weight: 3,
            when: { minTrust: 45 },
            text: '阿婆端水出来浇菜时一眼瞧见你守在田埂边，特意回灶间舀了一口剩饭搁在石头上。',
            effects: { hunger: 3, mood: 2, trust: 1 },
          },
          {
            id: 'ignored', weight: 1,
            text: '炊烟渐渐散去，院门一直半掩着，没人出来。',
            effects: {},
          },
        ],
      },
    ],
  },

  /* ===== V3.2 新增 6 类领地白天微抉择（每类 1 条，共 6 条）===== */
  {
    id: 'me-park-morning-tea',
    weight: 4,
    when: { territories: [PARK], timeOfDay: 'day', actions: ['scavenge', 'beg', 'follow-human'] },
    eyebrow: '湖畔垂柳 · 晨练一刻',
    title: '石桌边掰包子的老人',
    body: '晨练散场后，穿白汗衫的大爷坐在湖边石桌前喝茶，手里那半个肉包子正冒着白气，旁边已经蹲着一只眼熟的同类。',
    choices: [
      {
        id: 'park-tea-a',
        label: '和同类并排蹲好，轻轻晃尾巴',
        detail: '不抢不闹，安静等老人分一口。',
        outcomes: [
          {
            id: 'shared-bun', weight: 3,
            when: { minTrust: 45 },
            text: '大爷乐呵呵地把包子撕成两份，你和旁边的同类一人一半，吃得客客气气。',
            effects: { hunger: 4, mood: 3, trust: 2 },
            socialDelta: 4,
          },
          {
            id: 'small-piece', weight: 1,
            text: '大爷丢过来一小块包子皮，另一只同类也没跟你抢。',
            effects: { hunger: 2, mood: 1 },
            socialDelta: 2,
          },
        ],
      },
      {
        id: 'park-tea-b',
        label: '抢先一步凑到老人脚边',
        detail: '趁同类还没动身，先把最好的位置占下。',
        outcomes: [
          {
            id: 'grab-meat', weight: 2,
            when: { maxHunger: 35 },
            text: '你抢到了带肉馅的那半块，只是旁边的同类低哼了一声扭头走开了。',
            effects: { hunger: 5, mood: 1 },
            socialDelta: -3,
          },
          {
            id: 'scolded', weight: 1,
            text: '大爷拍了拍石桌让你别急，最后只分到一小撮碎皮。',
            effects: { hunger: 2, trust: -1 },
          },
        ],
      },
    ],
  },
  {
    id: 'me-village-moving-box',
    weight: 4,
    when: { territories: [VILLAGE], timeOfDay: 'day', actions: ['scavenge', 'build-shelter', 'rest'] },
    eyebrow: '握手楼窄巷 · 搬迁一刻',
    title: '三轮车旁落下的纸箱',
    body: '楼上租客正在往三轮车上搬行李，一只塞着旧毛衣的纸箱从车斗边滑落下来，车夫正忙着捆绳子没顾上看。',
    choices: [
      {
        id: 'village-box-a',
        label: '等车开远后把旧毛衣拖进暗角',
        detail: '给自己添一件挡风的软垫。',
        outcomes: [
          {
            id: 'warm-sweater', weight: 3,
            text: '租客本来就打算丢掉这件旧毛衣。你把它拖回墙角铺平，今晚的窝一下子暖和了不少。',
            effects: { mood: 3, energy: 2 },
            familiarityDelta: 3,
          },
          {
            id: 'taken-back', weight: 1,
            text: '三轮车开出去几米又倒回来把箱子拾走了，你只白跑一趟。',
            effects: { energy: -1 },
          },
        ],
      },
      {
        id: 'village-box-b',
        label: '蹲在巷口看着，等租客顺手处理剩食',
        detail: '搬家的人常会把冰箱里带不走的吃的清出来。',
        outcomes: [
          {
            id: 'fridge-clear', weight: 3,
            text: '年轻人临走前真从塑料袋里倒出半袋没吃完的火腿肠，轻声说了句「以后照顾好自己」。',
            effects: { hunger: 5, trust: 2, mood: 2 },
          },
          {
            id: 'dust-only', weight: 1,
            text: '门砰地锁上了，只剩一地灰尘和几张旧报纸。',
            effects: { mood: -1 },
          },
        ],
      },
    ],
  },
  {
    id: 'me-hospital-sun-bench',
    weight: 4,
    when: { territories: [HOSPITAL], timeOfDay: 'day', actions: ['beg', 'rest', 'follow-human'] },
    eyebrow: '后院紫藤架 · 午后一刻',
    title: '独自发呆的陪护家属',
    body: '穿灰外套的中年人坐在石凳上盯着手机屏幕出神，手里的塑料盒打开一半忘了吃，眼眶底下泛着熬夜的青灰。',
    choices: [
      {
        id: 'hosp-bench-a',
        label: '安静趴在他鞋尖旁，不催也不叫',
        detail: '只把一点温热的呼吸留在这张安静的石凳边。',
        outcomes: [
          {
            id: 'quiet-comfort', weight: 3,
            when: { minTrust: 45 },
            text: '他愣了愣，长长吐出一口气，把盒里的鸡腿肉挑出来摆在干净纸巾上推给你，嘴角松了下来。',
            effects: { hunger: 4, mood: 4, trust: 3 },
            adoptionDelta: 0.008,
          },
          {
            id: 'gentle-pat', weight: 1,
            text: '他轻轻摸了一下你的背，分了你两口白米饭便起身回病房去了。',
            effects: { hunger: 2, mood: 2, trust: 1 },
          },
        ],
      },
      {
        id: 'hosp-bench-b',
        label: '隔两步绕开，不打扰他的难过',
        detail: '退回花坛晒太阳，各自安静待一会儿。',
        outcomes: [
          {
            id: 'peaceful-sun', weight: 2,
            text: '风吹过紫藤叶沙沙作响，你在温暖的石砖上养足了神。',
            effects: { energy: 3, mood: 2 },
          },
        ],
      },
    ],
  },
  {
    id: 'me-temple-sweep-monk',
    weight: 4,
    when: { territories: [TEMPLE], timeOfDay: 'day', actions: ['scavenge', 'beg', 'rest', 'follow-human'] },
    eyebrow: '山脚古寺 · 扫叶一刻',
    title: '竹扫帚与落叶堆',
    body: '老僧正拿着长柄竹扫帚把银杏叶扫成一堆，落叶沙沙作响，他看见你便放慢了手里的动作。',
    choices: [
      {
        id: 'temple-monk-a',
        label: '钻进松软的落叶堆里打个滚',
        detail: '阳光正好，连叶子的香气都暖烘烘的。',
        outcomes: [
          {
            id: 'monk-smile', weight: 3,
            text: '老僧笑着绕开你那一堆，回身从廊下端来一小碟温热的馒头碎，院里静得听得见鸟鸣。',
            effects: { hunger: 3, mood: 4, trust: 2 },
            familiarityDelta: 3,
          },
          {
            id: 'leaf-nap', weight: 1,
            text: '落叶又软又暖，你伸了个大懒腰，满身紧绷一下子全散了。',
            effects: { energy: 3, mood: 3 },
          },
        ],
      },
      {
        id: 'temple-monk-b',
        label: '安静跟在扫帚后面走完半个院子',
        detail: '不远不近地陪着那阵沙沙的节奏。',
        outcomes: [
          {
            id: 'calm-walk', weight: 3,
            text: '走到斋堂门前时，他顺手把早课剩的半个素包掰碎放在石阶上。',
            effects: { hunger: 4, health: 1, mood: 3, trust: 2 },
          },
        ],
      },
    ],
  },
  {
    id: 'me-hub-waiting-bread',
    weight: 4,
    when: { territories: [HUB], timeOfDay: 'day', actions: ['scavenge', 'beg', 'follow-human'] },
    eyebrow: '客运广场 · 候车一刻',
    title: '检票口外歇脚的返乡人',
    body: '离发车还有二十分钟，一个背编织袋的大哥蹲在花坛边啃大饼，脚边还放着一瓶拧开盖的矿泉水。',
    choices: [
      {
        id: 'hub-bread-a',
        label: '眼巴巴看着他手里的大饼轻叫一声',
        detail: '广场人多声杂，得让他先注意到你。',
        outcomes: [
          {
            id: 'shared-cake', weight: 3,
            text: '大哥咧嘴一笑，掰下厚厚一角大饼递给你，还往地砖凹坑里倒了一小洼干净水。',
            effects: { hunger: 5, health: 1, mood: 2, trust: 2 },
          },
          {
            id: 'hurried-away', weight: 1,
            text: '检票广播正好响起，大哥拎起袋子匆匆跑进闸口，只掉下几粒芝麻碎。',
            effects: { hunger: 1 },
          },
        ],
      },
      {
        id: 'hub-bread-b',
        label: '留意旁边经过的保安，先缩回阴影里',
        detail: '客运枢纽管得严，保住低警戒比一口饼更稳妥。',
        outcomes: [
          {
            id: 'low-profile', weight: 3,
            text: '保安扫视一圈径直走开了。你在阴影里记清了巡查路线，心情踏实不少。',
            effects: { enforcementHeat: -3 },
            familiarityDelta: 3,
          },
        ],
      },
    ],
  },
  {
    id: 'me-garage-trunk-unload',
    weight: 4,
    when: { territories: [GARAGE], timeOfDay: 'day', actions: ['scavenge', 'beg', 'follow-human'] },
    eyebrow: '地下车库 · 卸货一刻',
    title: '刚停稳的后备箱',
    body: '一辆家用车刚停进车位，车主打开后备箱往外搬超市购物袋，散出一股生鲜熟食的香味，引擎已经彻底熄了火。',
    choices: [
      {
        id: 'garage-trunk-a',
        label: '站在三步外明亮处轻叫一声',
        detail: '绝不靠近车轮，大大方方让车主看见你。',
        outcomes: [
          {
            id: 'owner-treat', weight: 3,
            when: { minTrust: 45 },
            text: '车主看见你懂事地守在安全距离外，特意拆开刚买的鸡胸肉干分了你好几片，还记住了你常待的柱子。',
            effects: { hunger: 4, trust: 3, mood: 3 },
            adoptionDelta: 0.008,
          },
          {
            id: 'owner-nod', weight: 1,
            text: '车主笑着让你小心车辆，放下两块饼干便进了电梯。',
            effects: { hunger: 3, trust: 1 },
          },
        ],
      },
      {
        id: 'garage-trunk-b',
        label: '缩回通风井台子，等车库彻底安静',
        detail: '多留一份警惕，远离一切随时可能移动的铁壳。',
        outcomes: [
          {
            id: 'safe-corner', weight: 3,
            text: '电梯门合上后，地库恢复了恒温与安静，你的警戒度慢慢降了下来。',
            effects: { enforcementHeat: -3, energy: 2 },
            familiarityDelta: 2,
          },
        ],
      },
    ],
  },
];

/** 全部微抉择事件 map */
export const ACTION_MICRO_EVENT_MAP: Record<string, ActionMicroEvent> = Object.fromEntries(
  ACTION_MICRO_EVENTS.map((e) => [e.id, e]),
);

/** 触发条件匹配 */
export function microConditionHit(
  when: ActionFeedbackCondition,
  state: GameState,
  actionId?: ActionId,
): boolean {
  if (when.territories && !when.territories.includes(state.territory)) return false;
  if (actionId && when.actions && !when.actions.includes(actionId)) return false;
  if (when.timeOfDay && when.timeOfDay !== state.timeOfDay) return false;
  if (when.species && when.species !== state.species) return false;
  if (when.months && !when.months.includes(state.month)) return false;
  if (when.minHunger !== undefined && state.stats.hunger < when.minHunger) return false;
  if (when.maxHunger !== undefined && state.stats.hunger > when.maxHunger) return false;
  if (when.minTrust !== undefined && state.stats.trust < when.minTrust) return false;
  if (when.maxTrust !== undefined && state.stats.trust > when.maxTrust) return false;
  if (when.minHealth !== undefined && state.stats.health < when.minHealth) return false;
  if (when.maxHealth !== undefined && state.stats.health > when.maxHealth) return false;
  if (when.minMood !== undefined && state.stats.mood < when.minMood) return false;
  if (when.maxMood !== undefined && state.stats.mood > when.maxMood) return false;
  if (when.injured !== undefined && when.injured !== state.flags.injured) return false;
  if (when.sick !== undefined && when.sick !== state.flags.sick) return false;
  if (when.requiredPerk) {
    const owns = (state.territoryPerks[state.territory] ?? []).includes(when.requiredPerk);
    if (!owns) return false;
  }
  return true;
}

/**
 * 白天行动后挂起一个内嵌微抉择（确定性 rng 抽取）。
 * 触发率受高光四维状态影响：基础 30%，高光态（高亲人/极饿/低落）34%–36%。
 */
export function pickMicroEvent(
  state: GameState,
  actionId: ActionId,
  rng: () => number,
): string | null {
  let probability = 0.30;
  if (state.stats.trust >= 55 || state.stats.hunger <= 28) probability = 0.36;
  else if (state.stats.mood < 30) probability = 0.34;

  if (rng() > probability) return null;

  const pool = ACTION_MICRO_EVENTS.filter((e) => microConditionHit(e.when, state, actionId));
  if (pool.length === 0) return null;

  const totalWeight = pool.reduce((s, e) => s + e.weight, 0);
  if (totalWeight <= 0) return null;
  let roll = rng() * totalWeight;
  for (const e of pool) {
    roll -= e.weight;
    if (roll <= 0) return e.id;
  }
  return pool[pool.length - 1].id;
}
