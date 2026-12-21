import type { ActionFeedbackCondition, ActionFeedbackEntry, ActionId, GameState, TerritoryId } from '../types';
import type { Rng } from '../engine/rng';

/**
 * 纯手写四维状态驱动的日常即时短剧场（100 条）。
 * 全部逐字手写，严禁模板拼接，猫/狗条目严格生态分轨。
 * 优先级设计：危急求生(30) > 特色四维组合(20) > 领地常态生态(10)
 */

const CAMPUS = 'campus' as TerritoryId;
const RIVER = 'riverbank-bridge' as TerritoryId;
const MARKET = 'wet-market' as TerritoryId;
const COMPOUND = 'old-compound' as TerritoryId;
const STORE = 'commercial-street' as TerritoryId;
const YARD = 'industrial-yard' as TerritoryId;
const ALLEY = 'town-alley' as TerritoryId;
const RURAL = 'rural-field' as TerritoryId;
const PARK = 'city-park' as TerritoryId;
const VILLAGE = 'urban-village' as TerritoryId;
const HOSPITAL = 'hospital-yard' as TerritoryId;
const TEMPLE = 'temple-hill' as TerritoryId;
const HUB = 'transit-hub' as TerritoryId;
const GARAGE = 'underground-garage' as TerritoryId;

const VACATION = [1, 2, 7, 8];
const NOT_VACATION = [3, 4, 5, 6, 9, 10, 11, 12];

/** 条件匹配：全部可选项命中才返回 true */
export function feedbackConditionHit(
  when: ActionFeedbackCondition,
  state: GameState,
  actionId: ActionId,
): boolean {
  if (when.territories && !when.territories.includes(state.territory)) return false;
  if (when.actions && !when.actions.includes(actionId)) return false;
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

/* ===== 危急求生态（priority 30，共 10 条）===== */

const CRITICAL: ActionFeedbackEntry[] = [
  {
    id: 'cr-starve-campus-cat',
    priority: 30, weight: 3,
    when: { territories: [CAMPUS], species: 'cat', maxHunger: 28, actions: ['scavenge', 'beg'] },
    text: '你饿得肋骨发紧，冲到花坛投喂点时顾不上打量周围，把碗底黏着的最后一点粮末舔得发亮，喉咙干得直咽气。',
    shortNote: '饿急了，舔净投喂点碗底',
    bonusDelta: { hunger: 3, mood: -1 },
  },
  {
    id: 'cr-starve-campus-dog',
    priority: 30, weight: 3,
    when: { territories: [CAMPUS], species: 'dog', maxHunger: 28, actions: ['scavenge', 'beg'] },
    text: '肚子抽着疼，你顾不上躲食堂后门的拖把，冲上去三两口吞完半个冷馒头，呛得咳嗽了两声才缓过来。',
    shortNote: '饿极了，狼吞冷馒头',
    bonusDelta: { hunger: 4, mood: -2 },
  },
  {
    id: 'cr-starve-market',
    priority: 30, weight: 3,
    when: { territories: [MARKET], maxHunger: 28, actions: ['scavenge', 'beg'] },
    text: '水产摊洗鱼桶边滚出一截带血丝的鱼边角，你顾不上老板就在两步外，叼起来就往泡沫箱后窜，嚼得飞快。',
    shortNote: '饿急了，抢叼鱼边角',
    bonusDelta: { hunger: 4, trust: -1 },
  },
  {
    id: 'cr-starve-river',
    priority: 30, weight: 3,
    when: { territories: [RIVER], maxHunger: 28, actions: ['scavenge', 'beg'] },
    text: '胃里空得发烧，你在堤石缝里刨出半团泡发的饵料和几粒碎饼干，连着泥沙一起吞了下去。',
    shortNote: '饿急了，吞下堤缝饵料',
    bonusDelta: { hunger: 3, mood: -1 },
  },
  {
    id: 'cr-starve-rural',
    priority: 30, weight: 3,
    when: { territories: [RURAL], maxHunger: 28, actions: ['scavenge'] },
    text: '田埂草丛里窜出一只行动迟缓的田鼠，你饿得眼发直，一口咬住嚼完，味道有些发苦，但肚子终于不再绞着疼。',
    shortNote: '饿极了，田埂捉鼠充饥',
    bonusDelta: { hunger: 3, health: -1 },
  },
  {
    id: 'cr-starve-generic',
    priority: 30, weight: 2,
    when: { maxHunger: 28, actions: ['scavenge', 'beg'] },
    text: '肚子里一阵一阵地发空，你顾不上体面与试探，一嗅到食物味就埋头猛吞，吃完才想起抬头看看四周。',
    shortNote: '饿急了，埋头猛吞',
    bonusDelta: { hunger: 3, mood: -1 },
  },
  {
    id: 'cr-injured-limp',
    priority: 30, weight: 3,
    when: { injured: true, maxHealth: 48, actions: ['scavenge', 'beg', 'build-shelter', 'patrol', 'follow-human'] },
    text: '伤处每迈一步都在扯着疼，你走得很慢，半路上不得不伏在墙根喘了半晌，连抢食的力气都比平时少了一半。',
    shortNote: '拖着伤腿勉强走完',
    bonusDelta: { energy: -1, mood: -1 },
  },
  {
    id: 'cr-sick-campus-water',
    priority: 30, weight: 3,
    when: { territories: [CAMPUS], sick: true, maxHealth: 48 },
    text: '你烧得发蔫，趴在花坛边抬不起头。路过的同学看你呼吸沉，特意拧开矿泉水在旁边的纸碗里倒了满碗清水。',
    shortNote: '生病发蔫，同学倒了清水',
    bonusDelta: { health: 2, trust: 2, mood: 1 },
  },
  {
    id: 'cr-sick-fever',
    priority: 30, weight: 3,
    when: { sick: true, maxHealth: 45 },
    text: '身子一阵阵发烫，你躲进背风的阴影里大口喘气。有路过的好心人放慢脚步，轻轻在几步外放下一碗凉白开。',
    shortNote: '发烧喘气，有人留了清水',
    bonusDelta: { health: 2, trust: 2 },
  },
  {
    id: 'cr-health-low',
    priority: 30, weight: 2,
    when: { maxHealth: 35, actions: ['scavenge', 'beg', 'rest'] },
    text: '身体发虚，走不出十几步就得趴下来缓口气。你只挑离窝最近的角落草草应付完，尽量把力气留给今晚。',
    shortNote: '体虚气短，就近应付',
    bonusDelta: { energy: 2, mood: -1 },
  },
];

/* ===== 特色四维组合态（priority 20，共 22 条）===== */

const HIGHLIGHT: ActionFeedbackEntry[] = [
  {
    id: 'hl-campus-cat-rub',
    priority: 20, weight: 3,
    when: { territories: [CAMPUS], species: 'cat', timeOfDay: 'day', actions: ['beg', 'scavenge'], months: NOT_VACATION, minTrust: 55, minMood: 55, minHealth: 50 },
    text: '穿卫衣的同学正蹲在花坛边往猫碗里倒新粮，你慢悠悠凑过去蹭了蹭她裤脚。她笑出声，顺手又拆了半条猫条挤在碗边。',
    shortNote: '投喂点蹭裤脚得半条猫条',
    bonusDelta: { hunger: 3, trust: 2, mood: 3 },
    adoptionDelta: 0.008,
  },
  {
    id: 'hl-campus-cat-bellyup',
    priority: 20, weight: 3,
    when: { territories: [CAMPUS], species: 'cat', timeOfDay: 'day', actions: ['beg', 'scavenge'], months: NOT_VACATION, minTrust: 65, minMood: 62 },
    text: '来补粮的学生刚放下袋子，你就顺势往地上一倒，把软乎乎的肚皮朝天摊开。对方小声惊呼了一句，往碗里多加了小半勺冻干。',
    shortNote: '投喂点翻肚皮得冻干',
    bonusDelta: { hunger: 3, mood: 3, trust: 2 },
    adoptionDelta: 0.008,
  },
  {
    id: 'hl-campus-dog-wagsit',
    priority: 20, weight: 3,
    when: { territories: [CAMPUS], species: 'dog', timeOfDay: 'day', actions: ['beg', 'scavenge'], months: NOT_VACATION, minTrust: 55, minMood: 50 },
    text: '食堂后门拎塑料袋的阿姨刚推开门，你就端端正正坐好把尾巴摇得啪啪响。她忍俊不禁，把袋里留出的鸡架和半个馒头倒在你面前。',
    shortNote: '食堂后门摇尾得鸡架',
    bonusDelta: { hunger: 4, trust: 2, mood: 2 },
    adoptionDelta: 0.006,
  },
  {
    id: 'hl-campus-cat-night-study',
    priority: 20, weight: 3,
    when: { territories: [CAMPUS], species: 'cat', timeOfDay: 'night', actions: ['beg', 'follow-human'], months: NOT_VACATION, minTrust: 55, minMood: 50 },
    text: '十一点半的自习室门口，晚归的男生看见你一路小跑迎上来，蹲下挠了挠你的下巴，把书包里常备的小袋猫粮全倒在了石阶上。',
    shortNote: '夜归学生倒了一小袋粮',
    bonusDelta: { hunger: 3, trust: 2, mood: 3 },
    adoptionDelta: 0.006,
  },
  {
    id: 'hl-campus-dog-night-patrol',
    priority: 20, weight: 2,
    when: { territories: [CAMPUS], species: 'dog', timeOfDay: 'night', actions: ['follow-human', 'beg'], minTrust: 50, minMood: 50 },
    text: '夜班保安骑电瓶车慢慢滑过主干道，你隔着两米稳稳小跑伴了一段。他在岗亭前停下，掰了半根火腿肠丢在地上。',
    shortNote: '陪保安巡夜得半根烤肠',
    bonusDelta: { hunger: 3, trust: 2, enforcementHeat: -2 },
  },
  {
    id: 'hl-river-angler-friendly',
    priority: 20, weight: 3,
    when: { territories: [RIVER], actions: ['scavenge', 'beg'], minTrust: 52, minMood: 52 },
    text: '桥墩边垂钓的大爷见你规矩蹲在钓箱两步外，既不乱拱饵料也不吓鱼，乐呵呵挑了两条巴掌大的小杂鱼甩到石板上给你。',
    shortNote: '安静陪钓得两条小鱼',
    bonusDelta: { hunger: 4, trust: 2, mood: 2 },
  },
  {
    id: 'hl-river-runner-water',
    priority: 20, weight: 2,
    when: { territories: [RIVER], actions: ['beg', 'rest', 'follow-human'], minTrust: 50, minHealth: 50 },
    text: '绿道长椅边歇脚的跑者拧开矿泉水瓶，见你盯着瓶口，特意弯腰把干净的瓶盖注满凉水推过来，等你喝完才接着跑。',
    shortNote: '绿道跑者倒满瓶盖凉水',
    bonusDelta: { health: 1, trust: 2, mood: 2 },
  },
  {
    id: 'hl-market-boss-wink',
    priority: 20, weight: 3,
    when: { territories: [MARKET], actions: ['scavenge', 'beg'], minTrust: 52, minMood: 50 },
    text: '卤味后门腾着热气，你老实蹲在过道边不挡推车。老板娘扫了你一眼，把案板边切下的碎肉块铲进纸盘推到墙角。',
    shortNote: '熟脸不挡路得一盘碎肉',
    bonusDelta: { hunger: 3, trust: 2, mood: 2 },
    familiarityDelta: 3,
  },
  {
    id: 'hl-compound-auntie-happy',
    priority: 20, weight: 3,
    when: { territories: [COMPOUND], actions: ['scavenge', 'beg'], minTrust: 55, minMood: 55 },
    text: '单元门口拎布袋的阿姨一喊你，你就翘着尾巴小跑迎上去转了两圈。她笑着多舀了一勺温热的肉汤浇在饭上。',
    shortNote: '迎上去蹭阿姨多浇一勺汤',
    bonusDelta: { hunger: 3, trust: 2, mood: 3 },
    adoptionDelta: 0.006,
  },
  {
    id: 'hl-store-cat-clerk',
    priority: 20, weight: 3,
    when: { territories: [STORE], species: 'cat', actions: ['beg', 'rest', 'scavenge'], minTrust: 48, minMood: 50 },
    text: '便利店自动门滑开，你把前爪乖乖收在门垫外抬头看柜台。店员隔着玻璃朝你招招手，出来放下小半碗清水和半条猫条。',
    shortNote: '门垫外乖蹲得猫条与水',
    bonusDelta: { hunger: 2, trust: 2, mood: 3 },
    adoptionDelta: 0.006,
  },
  {
    id: 'hl-store-dog-clerk',
    priority: 20, weight: 3,
    when: { territories: [STORE], species: 'dog', actions: ['beg', 'rest', 'scavenge'], minTrust: 48, minMood: 50 },
    text: '你乖乖伏在便利店玻璃门外一米处，不扑人也不挡路。店员趁店里空档推门出来，把一根快到期的温热烤肠掰成三段放你面前。',
    shortNote: '门外乖伏得一根温热烤肠',
    bonusDelta: { hunger: 3, trust: 2, mood: 3 },
    adoptionDelta: 0.006,
  },
  {
    id: 'hl-yard-apprentice',
    priority: 20, weight: 3,
    when: { territories: [YARD], actions: ['beg', 'scavenge'], minTrust: 42, minMood: 48 },
    text: '午休蹲在轮胎旁扒盒饭的小学徒看见你摇晃着凑过来，笑骂一句「鼻子真灵」，把盒里最后一块卤肉和两口米饭全拨给了你。',
    shortNote: '汽修学徒分了卤肉米饭',
    bonusDelta: { hunger: 3, trust: 2, mood: 2 },
  },
  {
    id: 'hl-alley-breakfast',
    priority: 20, weight: 3,
    when: { territories: [ALLEY], actions: ['beg', 'scavenge'], minTrust: 42, minMood: 48 },
    text: '油条锅的白雾散开时，你照旧蹲在煤炉两步外的老砖头上。老板娘顺手挑出个破了皮的肉包掰碎递过来，热气直往鼻尖钻。',
    shortNote: '早餐铺老板娘分了破皮肉包',
    bonusDelta: { hunger: 3, trust: 2, mood: 2 },
  },
  {
    id: 'hl-rural-granny',
    priority: 20, weight: 3,
    when: { territories: [RURAL], actions: ['beg', 'scavenge'], minTrust: 42, minMood: 48 },
    text: '院坝土灶刚起炊烟，你在矮门槛外坐直身子轻叫一声。阿婆端着饭盆出来笑了，往你面前的缺口瓦片上舀了满满半勺猪油热饭。',
    shortNote: '阿婆舀了半勺猪油热饭',
    bonusDelta: { hunger: 3, trust: 3, mood: 2 },
    adoptionDelta: 0.005,
  },
  {
    id: 'hl-wary-campus',
    priority: 20, weight: 3,
    when: { territories: [CAMPUS], maxTrust: 32, actions: ['scavenge', 'beg'] },
    text: '投喂点旁站着两个聊天的学生，你压低耳朵缩在冬青丛影子里死死盯着，足足等他们走远十来米才箭步窜出去叼了两口。',
    shortNote: '躲在冬青后等人走远才吃',
    bonusDelta: { mood: -1, enforcementHeat: -1 },
    socialDelta: -2,
  },
  {
    id: 'hl-wary-lowtrust',
    priority: 20, weight: 2,
    when: { maxTrust: 30, actions: ['beg', 'scavenge'] },
    text: '你把身子压得很低，隔着三四米盯紧每个路人的脚尖，一有弯腰的动作就先退半步，直到对方彻底走远才敢叼走地上的吃食。',
    shortNote: '压低耳朵戒备观望',
    bonusDelta: { mood: -1, enforcementHeat: -1 },
    socialDelta: -2,
  },
  {
    id: 'hl-lowmood-fright',
    priority: 20, weight: 2,
    when: { maxMood: 32, maxTrust: 40 },
    text: '风里忽然卷过一阵刺耳的刹车声，你浑身毛一炸往墙缝里退了两步，心口突突跳了半天才勉强定下神。',
    shortNote: '受惊炸毛退回墙缝',
    bonusDelta: { mood: -1, enforcementHeat: -1 },
  },
  {
    id: 'hl-campus-sun-lawn',
    priority: 20, weight: 3,
    when: { territories: [CAMPUS], minHunger: 70, minMood: 60, timeOfDay: 'day', actions: ['rest'] },
    text: '肚子饱着，图书馆草坪的梧桐影正好盖住半边身子。你侧躺着把爪子伸直，晒了一上午暖融融的太阳，连下课铃听着都很远。',
    shortNote: '饱腹躺草坪晒暖阳',
    bonusDelta: { energy: 3, mood: 3, health: 1 },
  },
  {
    id: 'hl-river-sun-dock',
    priority: 20, weight: 3,
    when: { territories: [RIVER], minHunger: 70, minMood: 60, timeOfDay: 'day', actions: ['rest'] },
    text: '不急着找吃的，你爬上晒得温热的桥墩高台把毛摊开晒，河风带着水汽吹过胡须，一下午过得又慢又松快。',
    shortNote: '饱腹卧桥墩吹河风',
    bonusDelta: { energy: 3, mood: 3 },
  },
  {
    id: 'hl-sunny-bath',
    priority: 20, weight: 2,
    when: { minHunger: 72, minMood: 60, timeOfDay: 'day', actions: ['rest'] },
    text: '今天不愁下一顿，你挑了块晒得发烫的台阶慢慢理顺每一撮毛，打了个长长的哈欠，整副身子都松了下来。',
    shortNote: '饱腹晒太阳慢理毛',
    bonusDelta: { energy: 3, mood: 3 },
  },
  {
    id: 'hl-night-quiet-trust',
    priority: 20, weight: 2,
    when: { timeOfDay: 'night', actions: ['follow-human'], minTrust: 60, minMood: 55 },
    text: '晚归人的影子被路灯拉得很长，你不紧不慢跟在他脚边半步处。他在路口停下回头唤了你两声，语气软得像在叫熟人。',
    shortNote: '夜色里被晚归人轻声唤住',
    bonusDelta: { trust: 2, mood: 3 },
    adoptionDelta: 0.008,
  },
  {
    id: 'hl-patrol-confident',
    priority: 20, weight: 2,
    when: { timeOfDay: 'night', actions: ['patrol'], minHealth: 65, minMood: 60 },
    text: '今晚状态正足，你把这片领地的每个拐角和气味桩都稳稳压了一遍，路过的陌生同类远远停住脚步，自动给你让开了路。',
    shortNote: '气势十足巡完领地',
    bonusDelta: { mood: 2 },
    familiarityDelta: 3,
  },
];

/* ===== 领地常态生态（priority 10，共 68 条：覆盖全 8 领地 × 昼夜 × 核心行动 × 猫狗/寒暑假）===== */

const ECO: ActionFeedbackEntry[] = [
  /* —— 1. 高校园区（14 条，绝无后巷垃圾站错位文案）—— */
  {
    id: 'ec-campus-cat-scavenge-day',
    priority: 10, weight: 4,
    when: { territories: [CAMPUS], species: 'cat', timeOfDay: 'day', actions: ['scavenge'], months: NOT_VACATION },
    text: '你绕着宿舍车棚和图书馆花坛的几个固定投喂点巡了一圈，社团上午刚添过粮，你在干净的陶瓷碗里吃了个半饱。',
    shortNote: '巡视校园投喂点吃猫碗',
  },
  {
    id: 'ec-campus-cat-scavenge-vac',
    priority: 10, weight: 4,
    when: { territories: [CAMPUS], species: 'cat', timeOfDay: 'day', actions: ['scavenge'], months: VACATION },
    text: '放假后车棚里的猫碗全落了灰，你沿着空荡的留校宿舍楼道找了一圈，在二楼水房外捡到半袋留校生留下的干粮。',
    shortNote: '假期空碗，宿舍楼道寻食',
  },
  {
    id: 'ec-campus-cat-scavenge-night',
    priority: 10, weight: 4,
    when: { territories: [CAMPUS], species: 'cat', timeOfDay: 'night', actions: ['scavenge'] },
    text: '熄灯后的教学楼花坛边格外安静，你挨个闻过排班投喂点，把晚上社团补进去的新粮慢慢啃了个干净。',
    shortNote: '夜巡校园花坛投喂点',
  },
  {
    id: 'ec-campus-dog-scavenge-day',
    priority: 10, weight: 4,
    when: { territories: [CAMPUS], species: 'dog', timeOfDay: 'day', actions: ['scavenge'], months: NOT_VACATION },
    text: '你在食堂后门和操场外围绕了一圈，收餐车旁边落着两个没沾油的包子皮，你叼起来退到树荫下吃了个干净。',
    shortNote: '食堂后门寻得包子皮',
  },
  {
    id: 'ec-campus-dog-scavenge-vac',
    priority: 10, weight: 4,
    when: { territories: [CAMPUS], species: 'dog', timeOfDay: 'day', actions: ['scavenge'], months: VACATION },
    text: '假期食堂拉上了卷帘门，你绕到北门值班室和快递站外围，从外卖员落下的餐盒里扒出了半份凉米饭。',
    shortNote: '假期北门外围扒得凉饭',
  },
  {
    id: 'ec-campus-dog-scavenge-night',
    priority: 10, weight: 4,
    when: { territories: [CAMPUS], species: 'dog', timeOfDay: 'night', actions: ['scavenge'] },
    text: '篮球场散场后灯灭了一半，你沿着看台台阶嗅过去，找到几块学生打完球落下的面包边和半根淀粉肠。',
    shortNote: '夜寻操场看台散落吃食',
  },
  {
    id: 'ec-campus-beg-day',
    priority: 10, weight: 3,
    when: { territories: [CAMPUS], timeOfDay: 'day', actions: ['beg'], months: NOT_VACATION },
    text: '下课铃一响，教学楼台阶上人流涌出来。你安静蹲在梧桐树根下，很快有路过的同学停步分了你一点随身零食。',
    shortNote: '教学楼台阶等下课投喂',
  },
  {
    id: 'ec-campus-beg-vac',
    priority: 10, weight: 3,
    when: { territories: [CAMPUS], timeOfDay: 'day', actions: ['beg'], months: VACATION },
    text: '假期校园空旷得能听见回声，你在留校宿舍楼前轻叫了两声，有个下楼取快递的学生顺手塞了你半块面包。',
    shortNote: '假期宿舍楼前遇留校生',
  },
  {
    id: 'ec-campus-beg-night',
    priority: 10, weight: 3,
    when: { territories: [CAMPUS], timeOfDay: 'night', actions: ['beg'] },
    text: '自习室与图书馆闭馆的灯一盏盏暗下来，你守在路灯影子里，等到了晚归学生随手放下的夜宵边角。',
    shortNote: '守自习室门口等晚归投喂',
  },
  {
    id: 'ec-campus-cat-shelter',
    priority: 10, weight: 3,
    when: { territories: [CAMPUS], species: 'cat', actions: ['build-shelter'] },
    text: '你钻进车棚最深处检查了避风角，把旧纸箱往暖气窗台下挪了半寸，又扒来几片干梧桐叶垫稳。',
    shortNote: '车棚深处整理避风窝',
  },
  {
    id: 'ec-campus-dog-shelter',
    priority: 10, weight: 3,
    when: { territories: [CAMPUS], species: 'dog', actions: ['build-shelter'] },
    text: '配电房后面的铁皮棚避风又干燥，你绕着围墙根转了两圈，把一块旧硬纸板拖进棚底铺成了睡位。',
    shortNote: '配电房铁皮棚下铺窝',
  },
  {
    id: 'ec-campus-cat-rest',
    priority: 10, weight: 3,
    when: { territories: [CAMPUS], species: 'cat', actions: ['rest'] },
    text: '你钻进灌木丛里社团搭的防雨猫屋，耳边只剩远处操场隐约的脚步声，一觉睡得很沉。',
    shortNote: '灌木猫屋里安静歇脚',
  },
  {
    id: 'ec-campus-dog-rest',
    priority: 10, weight: 3,
    when: { territories: [CAMPUS], species: 'dog', actions: ['rest'] },
    text: '东门岗亭旁的遮雨棚下干爽安静，你把脑袋搁在前爪上，听着保安收音机里的低声广播打了个长盹。',
    shortNote: '东门棚下听着广播打盹',
  },
  {
    id: 'ec-campus-patrol-night',
    priority: 10, weight: 3,
    when: { territories: [CAMPUS], timeOfDay: 'night', actions: ['patrol'] },
    text: '夜里的林荫道只剩路灯和虫鸣，你沿着花坛、车棚与食堂拐角重新留下气味，把校园这一片稳稳记在爪下。',
    shortNote: '夜巡林荫道与车棚立界',
  },

  /* —— 2. 沿河桥洞 / 绿道（8 条）—— */
  {
    id: 'ec-river-scavenge-day',
    priority: 10, weight: 4,
    when: { territories: [RIVER], timeOfDay: 'day', actions: ['scavenge'] },
    text: '你顺着青石堤岸慢慢嗅过去，在野餐草坡边捡到半块掉在地上的面包，又在退水石缝里叼了条晒干的小白条。',
    shortNote: '堤岸草坡寻得面包与小鱼',
  },
  {
    id: 'ec-river-scavenge-night',
    priority: 10, weight: 4,
    when: { territories: [RIVER], timeOfDay: 'night', actions: ['scavenge'] },
    text: '桥墩下的夜钓位刚散了一拨人，石阶上还散着几团拉丝饵和半盒没吃完的卤味花生，你挑着能吃的垫了肚子。',
    shortNote: '夜钓位石阶捡漏垫腹',
  },
  {
    id: 'ec-river-beg-day',
    priority: 10, weight: 3,
    when: { territories: [RIVER], timeOfDay: 'day', actions: ['beg'] },
    text: '绿道上散步的老人走得很慢，你隔着两步跟了一段，对方笑着从口袋里掰出半块干烧饼丢给你。',
    shortNote: '绿道遇散步老人分烧饼',
  },
  {
    id: 'ec-river-beg-night',
    priority: 10, weight: 3,
    when: { territories: [RIVER], timeOfDay: 'night', actions: ['beg'] },
    text: '蓝白色的夜钓灯照亮了一小块水面，你端坐在钓箱外侧不吵不闹，等到了钓友随手丢来的一条小杂鱼。',
    shortNote: '夜钓灯箱旁等来一条小鱼',
  },
  {
    id: 'ec-river-shelter',
    priority: 10, weight: 3,
    when: { territories: [RIVER], actions: ['build-shelter'] },
    text: '你在高架桥墩背风的高处扯来一抱干芦苇草，把潮气隔在下面，踩实出一块离水面够远的干爽窝位。',
    shortNote: '桥墩高处铺干芦苇窝',
  },
  {
    id: 'ec-river-rest-day',
    priority: 10, weight: 3,
    when: { territories: [RIVER], timeOfDay: 'day', actions: ['rest'] },
    text: '正午的桥墩水泥面晒得温热，河风从桥拱下穿堂而过，你眯起眼睛听着水声打了个安稳的盹。',
    shortNote: '桥墩背风处听水声打盹',
  },
  {
    id: 'ec-river-rest-night',
    priority: 10, weight: 3,
    when: { territories: [RIVER], timeOfDay: 'night', actions: ['rest'] },
    text: '桥洞深处挡住了夜风，头顶桥面的车声压成低沉的嗡鸣，你缩在干草里沉沉睡到了天亮。',
    shortNote: '桥洞深处听车鸣深眠',
  },
  {
    id: 'ec-river-patrol-night',
    priority: 10, weight: 3,
    when: { territories: [RIVER], timeOfDay: 'night', actions: ['patrol'] },
    text: '你沿着河堤石阶、桥墩柱脚和芦苇丛走完一圈，记清了今晚水位线的高低，也重新标好了自己的地盘。',
    shortNote: '沿河堤桥墩巡视标界',
  },

  /* —— 3. 菜市场 / 夜市后巷（8 条）—— */
  {
    id: 'ec-market-scavenge-day',
    priority: 10, weight: 4,
    when: { territories: [MARKET], timeOfDay: 'day', actions: ['scavenge'] },
    text: '水产摊和肉案后门湿漉漉的，你趁送货三轮错车的空当，从泡沫箱边叼走了几段鱼尾和碎肉筋。',
    shortNote: '水产摊后叼走鱼尾边角',
  },
  {
    id: 'ec-market-scavenge-night',
    priority: 10, weight: 4,
    when: { territories: [MARKET], timeOfDay: 'night', actions: ['scavenge'] },
    text: '夜市收摊后地上淌着洗锅水，你在推车轮子旁翻出半盒没卖完的炒粉和两块凉鸡架，吃得满嘴油星。',
    shortNote: '夜市收摊后翻得残餐',
  },
  {
    id: 'ec-market-beg-day',
    priority: 10, weight: 3,
    when: { territories: [MARKET], timeOfDay: 'day', actions: ['beg'] },
    text: '熟食摊前人来人往，你蹲在排水沟外侧不往案板凑，老板娘顺手丢过来两块切剩的卤鸡皮。',
    shortNote: '熟食摊前讨得两块鸡皮',
  },
  {
    id: 'ec-market-beg-night',
    priority: 10, weight: 3,
    when: { territories: [MARKET], timeOfDay: 'night', actions: ['beg'] },
    text: '烧烤摊拉下灯牌收炭火时，你蹲在墙根静静等着，摊主把签子上剩下的几块冷肉串撸在纸板上推给了你。',
    shortNote: '夜市收炭时等来冷肉串',
  },
  {
    id: 'ec-market-shelter',
    priority: 10, weight: 3,
    when: { territories: [MARKET], actions: ['build-shelter'] },
    text: '菜摊换下来的厚泡沫箱叠在卷帘门后，你钻进最靠里的一只干燥箱子里，扯了块防雨布角挡住风口。',
    shortNote: '卷帘门后泡沫箱搭窝',
  },
  {
    id: 'ec-market-rest-day',
    priority: 10, weight: 3,
    when: { territories: [MARKET], timeOfDay: 'day', actions: ['rest'] },
    text: '午后市场歇市，遮雨棚底下比外面凉快好几度，你缩在菜筐后面的阴影里避过了最吵的早高峰。',
    shortNote: '遮雨棚下菜筐后打盹',
  },
  {
    id: 'ec-market-rest-night',
    priority: 10, weight: 3,
    when: { territories: [MARKET], timeOfDay: 'night', actions: ['rest'] },
    text: '卷帘门底下那条窄缝刚好挡住夜风，市场灯一盏盏熄灭后，油烟味散开，你安心蜷着睡到天亮。',
    shortNote: '卷帘门缝后深眠一夜',
  },
  {
    id: 'ec-market-patrol-night',
    priority: 10, weight: 3,
    when: { territories: [MARKET], timeOfDay: 'night', actions: ['patrol'] },
    text: '空荡的市场里只剩冷库压缩机低低作响，你在水产巷、熟食门和冷库墙角挨个巡了一遍，稳住了这一片。',
    shortNote: '夜巡市场各摊位立界',
  },

  /* —— 4. 老小区墙根（8 条）—— */
  {
    id: 'ec-compound-scavenge-day',
    priority: 10, weight: 4,
    when: { territories: [COMPOUND], timeOfDay: 'day', actions: ['scavenge'] },
    text: '你沿着老楼单元门墙根挨个嗅过去，三号楼花坛后藏着住户放的塑料碗，里面还留着半碗拌了肉汤的米饭。',
    shortNote: '老楼花坛寻得半碗拌饭',
  },
  {
    id: 'ec-compound-scavenge-night',
    priority: 10, weight: 4,
    when: { territories: [COMPOUND], timeOfDay: 'night', actions: ['scavenge'] },
    text: '晚饭后垃圾分类点刚换过桶，你等倒垃圾的住户关上单元门，从敞口的厨余袋边捡出几块排骨边肉。',
    shortNote: '夜寻分类点厨余排骨边',
  },
  {
    id: 'ec-compound-beg-day',
    priority: 10, weight: 3,
    when: { territories: [COMPOUND], timeOfDay: 'day', actions: ['beg'] },
    text: '单元门口拎菜篮回家的住户停下脚看了看你，转身从门厅里端出半碟凉馒头渣倒在台阶角。',
    shortNote: '单元门口遇住户分食',
  },
  {
    id: 'ec-compound-beg-night',
    priority: 10, weight: 3,
    when: { territories: [COMPOUND], timeOfDay: 'night', actions: ['beg'] },
    text: '声控灯啪地亮起，晚归的住户拎着夜宵袋上楼，见你蹲在信报箱旁，弯腰把袋里多出的半根肠留给了你。',
    shortNote: '声控灯下等来晚归夜宵',
  },
  {
    id: 'ec-compound-shelter',
    priority: 10, weight: 3,
    when: { territories: [COMPOUND], actions: ['build-shelter'] },
    text: '老楼地下室采光井旁的暖气管道夹层又干又暖，你扒来几张旧报纸压平，把入口的气味重新蹭匀。',
    shortNote: '暖气管道夹层压实窝位',
  },
  {
    id: 'ec-compound-rest-day',
    priority: 10, weight: 3,
    when: { territories: [COMPOUND], timeOfDay: 'day', actions: ['rest'] },
    text: '午后老小区安静得只剩院里晾衣绳晃动的声音，你卧在空调外机旁的阴凉砖台上闭眼养足了神。',
    shortNote: '老楼砖台阴凉处打盹',
  },
  {
    id: 'ec-compound-rest-night',
    priority: 10, weight: 3,
    when: { territories: [COMPOUND], timeOfDay: 'night', actions: ['rest'] },
    text: '暖气管壁透过水泥传出一丝沉稳的温热，你把身子贴上去缩紧，在熟悉的单元楼下睡了一整个安稳觉。',
    shortNote: '贴着暖气管道深眠一夜',
  },
  {
    id: 'ec-compound-patrol-night',
    priority: 10, weight: 3,
    when: { territories: [COMPOUND], timeOfDay: 'night', actions: ['patrol'] },
    text: '你绕着六栋老楼的墙根、车棚和铁艺大门巡完一圈，确认每处拐角都还留着你的气味。',
    shortNote: '沿老小区墙根巡视立界',
  },

  /* —— 5. 商街便利店门廊（9 条，猫狗夜班投喂分轨）—— */
  {
    id: 'ec-store-scavenge-day',
    priority: 10, weight: 4,
    when: { territories: [STORE], timeOfDay: 'day', actions: ['scavenge'] },
    text: '商街快餐店后门和花箱背后藏着午高峰剩下的半盒炸鸡边角与饭团，你趁保洁推车走开赶紧吃了个底朝天。',
    shortNote: '商街后门寻得半盒快餐',
  },
  {
    id: 'ec-store-scavenge-night',
    priority: 10, weight: 4,
    when: { territories: [STORE], timeOfDay: 'night', actions: ['scavenge'] },
    text: '凌晨的便利店门廊还亮着白灯，垃圾桶旁放着有人没吃完的半盒便当，米饭还留着一点温热。',
    shortNote: '便利店门廊寻得温热便当',
  },
  {
    id: 'ec-store-beg-day',
    priority: 10, weight: 3,
    when: { territories: [STORE], timeOfDay: 'day', actions: ['beg'] },
    text: '奶茶店和便利店门口人流不断，你坐在落地窗外一米处抬头望进去，很快有刚结完账的年轻人出来分了你半块面包。',
    shortNote: '便利店落地窗外讨得面包',
  },
  {
    id: 'ec-store-cat-beg-night',
    priority: 10, weight: 3,
    when: { territories: [STORE], species: 'cat', timeOfDay: 'night', actions: ['beg'] },
    text: '夜班店员推开玻璃门透气，见你乖乖蹲在灯箱影子里，回身端出一纸杯温水，又在杯边倒了一小撮猫粮。',
    shortNote: '夜班店员倒水留猫粮',
  },
  {
    id: 'ec-store-dog-beg-night',
    priority: 10, weight: 3,
    when: { territories: [STORE], species: 'dog', timeOfDay: 'night', actions: ['beg'] },
    text: '夜班店员趁凌晨无人开门通风，见你摇着尾巴退在门垫外，顺手把临期柜里剩下的关东煮萝卜和半根烤肠放在了纸盒上。',
    shortNote: '夜班店员分了关东煮烤肠',
  },
  {
    id: 'ec-store-shelter',
    priority: 10, weight: 3,
    when: { territories: [STORE], actions: ['build-shelter'] },
    text: '便利店侧墙的花箱与配电箱之间留出一道背风窄槽，你把折平的快递纸箱垫进去，刚好隔开冰冷的地砖。',
    shortNote: '商街花箱背风缝铺纸箱窝',
  },
  {
    id: 'ec-store-rest-day',
    priority: 10, weight: 3,
    when: { territories: [STORE], timeOfDay: 'day', actions: ['rest'] },
    text: '玻璃门廊的阴影避开了最烈的日头，自动门每开一次都有一丝凉风溢出来，你蜷在角落里舒舒服服打了盹。',
    shortNote: '门廊阴影蹭风打盹',
  },
  {
    id: 'ec-store-rest-night',
    priority: 10, weight: 3,
    when: { territories: [STORE], timeOfDay: 'night', actions: ['rest'] },
    text: '商街深夜的车流终于稀了，只有便利店灯箱嗡嗡亮着。你伏在玻璃侧墙的避风角里，安安静静睡到微明。',
    shortNote: '便利店灯箱下深眠',
  },
  {
    id: 'ec-store-patrol-night',
    priority: 10, weight: 3,
    when: { territories: [STORE], timeOfDay: 'night', actions: ['patrol'] },
    text: '你沿着霓虹灯箱、花箱和自动玻璃门一路巡下来，把整条商街夜里的气味边界重新画清。',
    shortNote: '夜巡商街门廊立界',
  },

  /* —— 6. 城郊汽修厂 / 物流园（7 条）—— */
  {
    id: 'ec-yard-scavenge-day',
    priority: 10, weight: 4,
    when: { territories: [YARD], timeOfDay: 'day', actions: ['scavenge'] },
    text: '你在旧轮胎堆与修理工棚边转了一圈，找到工人午休落下的半盒青椒炒肉和几块碎饼干，吃得踏实。',
    shortNote: '轮胎堆与工棚边寻得剩饭',
  },
  {
    id: 'ec-yard-scavenge-night',
    priority: 10, weight: 4,
    when: { territories: [YARD], timeOfDay: 'night', actions: ['scavenge'] },
    text: '物流卸货台灯下静悄悄的，你在破损的打包箱旁翻出几块掉出来的干粮饼干和半瓶矿泉水。',
    shortNote: '卸货台纸箱旁翻得干粮',
  },
  {
    id: 'ec-yard-beg',
    priority: 10, weight: 3,
    when: { territories: [YARD], actions: ['beg'] },
    text: '机油味飘过卷帘门，你蹲在修车师傅工具车外两步处安静看着。他抽空掰了半个卤蛋和一口馒头丢在你脚前。',
    shortNote: '工棚前向师傅讨得卤蛋',
  },
  {
    id: 'ec-yard-shelter',
    priority: 10, weight: 3,
    when: { territories: [YARD], actions: ['build-shelter'] },
    text: '刚卸完货的厚瓦楞纸箱堆在铁皮棚深处，你钻进去扒平几张防潮牛皮纸，外面的穿堂风半点吹不进来。',
    shortNote: '铁皮棚厚纸箱里搭稳窝',
  },
  {
    id: 'ec-yard-rest-day',
    priority: 10, weight: 3,
    when: { territories: [YARD], timeOfDay: 'day', actions: ['rest'] },
    text: '铁皮工棚的阴影厚实宽敞，你躲开叉车进出的主车道，趴在晒暖的纸箱垛后稳稳补了一觉。',
    shortNote: '工棚纸箱垛后避车打盹',
  },
  {
    id: 'ec-yard-rest-night',
    priority: 10, weight: 3,
    when: { territories: [YARD], timeOfDay: 'night', actions: ['rest'] },
    text: '大铁门落锁后，厂区只剩门卫室一盏黄灯。你缩在配件库背风角里，一整夜都没被惊动。',
    shortNote: '配件库背风角深眠',
  },
  {
    id: 'ec-yard-patrol-night',
    priority: 10, weight: 3,
    when: { territories: [YARD], timeOfDay: 'night', actions: ['patrol'] },
    text: '你绕着铁皮厂房、轮胎墙和装卸平台巡完一圈，把厂区每个风口与缺口都重新标上了气味。',
    shortNote: '夜巡厂区围墙与装卸台',
  },

  /* —— 7. 县城老街巷（7 条）—— */
  {
    id: 'ec-alley-scavenge-day',
    priority: 10, weight: 4,
    when: { territories: [ALLEY], timeOfDay: 'day', actions: ['scavenge'] },
    text: '早餐铺后门的青石板上落着几个掉碎的肉包皮和一截油条边，你趁收摊空档叼起来吃了个干净。',
    shortNote: '早餐铺后门寻得油条包皮',
  },
  {
    id: 'ec-alley-scavenge-night',
    priority: 10, weight: 4,
    when: { territories: [ALLEY], timeOfDay: 'night', actions: ['scavenge'] },
    text: '巷口夜宵排档刚撤走折叠桌，你在砖缝和炭炉旁捡到两块落下的烤馒头片和一点肉渣。',
    shortNote: '排档砖缝寻得烤馒头肉渣',
  },
  {
    id: 'ec-alley-beg',
    priority: 10, weight: 3,
    when: { territories: [ALLEY], actions: ['beg'] },
    text: '老街铺面门敞着，热腾腾的豆浆香飘到巷心。你老实蹲在门槛外，老板顺手丢了半根还温着的油条。',
    shortNote: '老街铺口讨得半根油条',
  },
  {
    id: 'ec-alley-shelter',
    priority: 10, weight: 3,
    when: { territories: [ALLEY], actions: ['build-shelter'] },
    text: '老土坯墙拐角有个干爽的矮砖洞，你叼来一缕干稻草和碎布垫在里面，风吹进来全被老墙挡住了。',
    shortNote: '老街砖洞垫干草筑窝',
  },
  {
    id: 'ec-alley-rest-day',
    priority: 10, weight: 3,
    when: { territories: [ALLEY], timeOfDay: 'day', actions: ['rest'] },
    text: '老街屋檐宽得能遮住半边石阶，午后人声散去，你卧在温热的青砖台阶上安安稳稳打了个盹。',
    shortNote: '老街屋檐石阶打盹',
  },
  {
    id: 'ec-alley-rest-night',
    priority: 10, weight: 3,
    when: { territories: [ALLEY], timeOfDay: 'night', actions: ['rest'] },
    text: '巷尾柴火垛底层干燥又藏风，你钻进去团成一个紧实的球，听着老街远处的犬吠睡着了。',
    shortNote: '巷尾柴火垛下深眠',
  },
  {
    id: 'ec-alley-patrol-night',
    priority: 10, weight: 3,
    when: { territories: [ALLEY], timeOfDay: 'night', actions: ['patrol'] },
    text: '老街的路灯隔得很远，你沿着青石巷、电线杆和早餐铺门墩一路巡完，记清了每一道熟门熟户的气味。',
    shortNote: '夜巡县城老街巷口立界',
  },

  /* —— 8. 乡村院坝 / 田埂（7 条）—— */
  {
    id: 'ec-rural-scavenge-day',
    priority: 10, weight: 4,
    when: { territories: [RURAL], timeOfDay: 'day', actions: ['scavenge'] },
    text: '刚浇过水的菜畦边泥土松软，你顺着田埂扑了两只肥虫，又在院墙外捡到半块晒蔫的蒸红薯。',
    shortNote: '田埂菜地捕虫寻得红薯',
  },
  {
    id: 'ec-rural-scavenge-night',
    priority: 10, weight: 4,
    when: { territories: [RURAL], timeOfDay: 'night', actions: ['scavenge'] },
    text: '农家灶房外墙下的大石板上刮着晚饭剩下的锅巴和菜汤饭，你等屋里熄了灯才轻轻走过去舔干净。',
    shortNote: '灶房外石板寻得锅巴剩饭',
  },
  {
    id: 'ec-rural-beg',
    priority: 10, weight: 3,
    when: { territories: [RURAL], actions: ['beg'] },
    text: '你规矩地坐在矮院门外的青石上望向灶间，屋里择菜的老人抬头看见你，顺手端出来半碗温热拌饭。',
    shortNote: '院坝门槛外讨得半碗拌饭',
  },
  {
    id: 'ec-rural-shelter',
    priority: 10, weight: 3,
    when: { territories: [RURAL], actions: ['build-shelter'] },
    text: '你在院坝角落的柴火垛与干稻草堆下掏出一个深深的暖窝，松软的干草把夜里的露水隔得严严实实。',
    shortNote: '柴火垛干草堆下掏暖窝',
  },
  {
    id: 'ec-rural-rest-day',
    priority: 10, weight: 3,
    when: { territories: [RURAL], timeOfDay: 'day', actions: ['rest'] },
    text: '土墙根下晒着向阳坡的暖日头，风吹过菜叶沙沙作响，你把身子摊在干土上舒舒服服打了个盹。',
    shortNote: '田埂土墙根向阳打盹',
  },
  {
    id: 'ec-rural-rest-night',
    priority: 10, weight: 3,
    when: { territories: [RURAL], timeOfDay: 'night', actions: ['rest'] },
    text: '乡下的夜静得能听见草叶落露，你深埋进干燥蓬松的稻草堆里，暖烘烘地一觉睡到鸡鸣。',
    shortNote: '干稻草堆里深眠至鸡鸣',
  },
  {
    id: 'ec-rural-patrol-night',
    priority: 10, weight: 3,
    when: { territories: [RURAL], timeOfDay: 'night', actions: ['patrol'] },
    text: '月光铺在田埂与院坝上，你沿着菜畦边、柴垛和水渠一路巡过，确认今晚没有外来的野物越界。',
    shortNote: '月夜巡视田埂与院坝',
  },

  /* —— 兜底常规跟随/夜间巡视（3 条）—— */
  {
    id: 'ec-follow-day-general',
    priority: 10, weight: 2,
    when: { timeOfDay: 'day', actions: ['follow-human'], minTrust: 35 },
    text: '你与那个人始终隔着三步远近，他走快你便小跑两步，他停下你便原地坐正，一路上谁也没赶你离开。',
    shortNote: '隔三步安稳跟随路人',
  },
  {
    id: 'ec-follow-night-general',
    priority: 10, weight: 2,
    when: { timeOfDay: 'night', actions: ['follow-human'], minTrust: 35 },
    text: '路灯把晚归人的影子拉得很长，你踩着影子边沿安静跟着，一直走到他停下脚步回头看你的那盏灯下。',
    shortNote: '踩着路灯影尾随晚归人',
  },
  {
    id: 'ec-patrol-day-general',
    priority: 10, weight: 2,
    when: { timeOfDay: 'day', actions: ['patrol'] },
    text: '你顺着相邻的路口把风向、气味与落脚点都细细闻了一遍，心里盘算着要不要换一处地盘。',
    shortNote: '白天探路记下相邻路口',
  },

  /* ===== V3.2 新增 6 类领地手写即时短剧场（18 条）===== */
  {
    id: 'ec-park-feeder-happy',
    priority: 20, weight: 3,
    when: { territories: [PARK], actions: ['scavenge', 'beg'], minTrust: 45 },
    text: '垂柳底下，晨练归来的阿姨看见你摇晃着走出来，笑眯眯地从环保袋里多倒了一把粮在干净盒子里。',
    shortNote: '柳下晨练阿姨多添一把粮',
    bonusDelta: { hunger: 3, mood: 2, trust: 1 },
  },
  {
    id: 'ec-park-lake-rest',
    priority: 10, weight: 2,
    when: { territories: [PARK], actions: ['rest'] },
    text: '湖面吹来带着水草味的凉风，游人的谈笑声隔着一片绿荫变得很远，你在石阶上舒舒服服地眯了一觉。',
    shortNote: '湖畔石阶听风打盹',
    bonusDelta: { mood: 2 },
  },
  {
    id: 'ec-park-colony-patrol',
    priority: 10, weight: 2,
    when: { territories: [PARK], timeOfDay: 'night', actions: ['patrol'] },
    text: '闭园后的木栈道静悄悄的，你和两只常在柳树下碰面的同类隔着草坪互相闻了闻，默契地划好各自的地界。',
    shortNote: '闭园夜巡与湖畔同类打招呼',
    socialDelta: 2,
    familiarityDelta: 2,
  },
  {
    id: 'ec-village-stall-rich',
    priority: 20, weight: 3,
    when: { territories: [VILLAGE], timeOfDay: 'night', actions: ['scavenge', 'beg'] },
    text: '握手楼下的大排档热气腾腾，塑料凳底下滚着烤串残骨和半盒炒粉，你挑出没沾辣油的肉块吃了个半饱。',
    shortNote: '握手楼夜宵摊挑净肉块',
    bonusDelta: { hunger: 4 },
  },
  {
    id: 'ec-village-ruin-shelter',
    priority: 10, weight: 2,
    when: { territories: [VILLAGE], actions: ['build-shelter', 'rest'] },
    text: '空置出租屋的门板虚掩着，屋角堆着搬家留下的旧棉垫，避开了窄巷里往来的电瓶车和喧闹。',
    shortNote: '空出租屋棉垫避风歇脚',
    bonusDelta: { energy: 2, mood: 1 },
  },
  {
    id: 'ec-village-starve-critical',
    priority: 30, weight: 3,
    when: { territories: [VILLAGE], maxHunger: 28, actions: ['scavenge', 'beg'] },
    text: '肚子饿得直发慌，你钻过拆迁围挡后的窄缝，总算在收摊铁盆边找到几口还没凉透的碎肉汤。',
    shortNote: '饿极钻窄巷喝到残汤',
    bonusDelta: { hunger: 4, mood: -1 },
  },
  {
    id: 'ec-hospital-bench-calm',
    priority: 20, weight: 3,
    when: { territories: [HOSPITAL], actions: ['beg', 'follow-human'], minTrust: 45 },
    text: '紫藤架下的石凳上，老人慢慢伸出手摸了摸你的背，轻声念叨着听不清的往事，连消毒水的味道都显得温和了。',
    shortNote: '陪后院石凳老人静晒太阳',
    bonusDelta: { mood: 4, trust: 2 },
    adoptionDelta: 0.006,
  },
  {
    id: 'ec-hospital-quiet-rest',
    priority: 10, weight: 2,
    when: { territories: [HOSPITAL], actions: ['rest', 'build-shelter'] },
    text: '后院连廊干净安静，没人高声喊叫也没同类抢地盘，你蜷在花箱背风处踏踏实实睡到交班铃响。',
    shortNote: '医院后院连廊安稳歇脚',
    bonusDelta: { health: 1, mood: 2 },
  },
  {
    id: 'ec-hospital-careful-scavenge',
    priority: 10, weight: 2,
    when: { territories: [HOSPITAL], actions: ['scavenge'] },
    text: '你远远绕开墙角刺鼻的黄色垃圾桶，只在陪护长椅旁找到半个干干净净的温热包子。',
    shortNote: '避开医废区捡到干净包子',
    bonusDelta: { hunger: 2 },
  },
  {
    id: 'ec-temple-bell-rest',
    priority: 20, weight: 3,
    when: { territories: [TEMPLE], actions: ['rest', 'build-shelter'] },
    text: '松风拂过红墙飞檐，一声悠长的晚钟落下来。你卧在柴房干爽的稻草垛里，觉得满身戒备都轻了下来。',
    shortNote: '古寺稻草垛伴钟声安眠',
    bonusDelta: { mood: 4, health: 1, enforcementHeat: -2 },
  },
  {
    id: 'ec-temple-bowl-eat',
    priority: 10, weight: 2,
    when: { territories: [TEMPLE], actions: ['scavenge', 'beg'] },
    text: '斋堂后阶角放着一只粗陶浅碗，里面的素面拌着一点香油和豆腐渣，清淡温热，吃下后胃里很稳。',
    shortNote: '斋堂石阶吃到温热素饭',
    bonusDelta: { hunger: 2, health: 1, mood: 2 },
  },
  {
    id: 'ec-temple-patrol-serene',
    priority: 10, weight: 2,
    when: { territories: [TEMPLE], timeOfDay: 'night', actions: ['patrol'] },
    text: '山门合拢后整座院子只剩松涛和灯笼微光，你沿着青石板慢慢走完一圈，没有一只同类来争抢。',
    shortNote: '月夜漫步古寺青石院墙',
    bonusDelta: { mood: 2, enforcementHeat: -2 },
    familiarityDelta: 3,
  },
  {
    id: 'ec-hub-vent-warm',
    priority: 20, weight: 3,
    when: { territories: [HUB], actions: ['build-shelter', 'rest'] },
    text: '地下通道尽头的排风口嗡嗡吐着热气，头顶列车进站的震动像低低的摇篮曲，替你隔开了外头的冷风。',
    shortNote: '客运通道暖风口躲寒休整',
    bonusDelta: { energy: 3, enforcementHeat: -2 },
  },
  {
    id: 'ec-hub-traveler-food',
    priority: 10, weight: 2,
    when: { territories: [HUB], actions: ['scavenge', 'beg'] },
    text: '赶车的旅客匆匆丢下半袋没吃完的饼干和烤肠，你躲过滚轮迅速叼回柱子阴影里，很快垫饱了肚子。',
    shortNote: '站前阴影捡到旅客余粮',
    bonusDelta: { hunger: 3 },
  },
  {
    id: 'ec-hub-crowd-alert',
    priority: 10, weight: 2,
    when: { territories: [HUB], timeOfDay: 'night', actions: ['patrol', 'follow-human'] },
    text: '广场巡逻车的蓝光在远处一晃而过，你熟门熟路地贴着隔离栏暗影绕开，把出站口的新动线记在心里。',
    shortNote: '绕开站前巡逻记清暗道',
    familiarityDelta: 3,
  },
  {
    id: 'ec-garage-constant-temp',
    priority: 20, weight: 3,
    when: { territories: [GARAGE], actions: ['rest', 'build-shelter'] },
    text: '地库里冬暖夏凉，没有风吹雨打。你避开所有停着的车底，在承重柱后的干燥角落安稳舒展了四肢。',
    shortNote: '恒温地库柱后避开车底安眠',
    bonusDelta: { energy: 3, health: 1 },
  },
  {
    id: 'ec-garage-elevator-beg',
    priority: 20, weight: 3,
    when: { territories: [GARAGE], actions: ['beg', 'follow-human'], minTrust: 45 },
    text: '电梯门一开，提着菜篮的业主一眼看见蹲在门外的你，笑着折回后备箱拿出一小包肉干放在地坪上。',
    shortNote: '地库电梯口获业主分肉干',
    bonusDelta: { hunger: 3, trust: 2, mood: 2 },
    adoptionDelta: 0.008,
  },
  {
    id: 'ec-garage-scarce-scavenge',
    priority: 10, weight: 2,
    when: { territories: [GARAGE], actions: ['scavenge'] },
    text: '高端地库的垃圾箱全扣得严严实实，你绕到坡道外侧的快递架边才勉强找到几颗散落的干粮。',
    shortNote: '地库密封严，绕坡外寻到散粮',
    bonusDelta: { mood: -1 },
  },
];

/** 全部反馈池（共 118 条纯手写，含 V3.2 新增 6 领地 18 条） */
export const ACTION_FEEDBACKS: ActionFeedbackEntry[] = [
  ...CRITICAL,
  ...HIGHLIGHT,
  ...ECO,
];

export const _VACATION_MONTHS = VACATION;
export const _NOT_VACATION_MONTHS = NOT_VACATION;

/**
 * 按四维状态 + 领地 + 行动 + 物种 + 昼夜 + 月份 精准匹配一条即时反馈。
 * 取命中条目中最高 priority 档位，再按 weight 用确定性 rng 抽取 1 条。
 */
export function pickActionFeedback(
  state: GameState,
  actionId: ActionId,
  rng: Rng,
): ActionFeedbackEntry | null {
  const hit = ACTION_FEEDBACKS.filter((f) => feedbackConditionHit(f.when, state, actionId));
  if (hit.length === 0) return null;
  const maxP = Math.max(...hit.map((f) => f.priority));
  const pool = hit.filter((f) => f.priority === maxP);
  const totalWeight = pool.reduce((sum, f) => sum + f.weight, 0);
  if (totalWeight <= 0) return null;
  let roll = rng() * totalWeight;
  for (const f of pool) {
    roll -= f.weight;
    if (roll <= 0) return f;
  }
  return pool[pool.length - 1];
}
