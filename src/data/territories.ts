import type { TerritoryId, UrbanTier } from '../types';

/**
 * 14 类中国本土微领地：在 4 级城乡梯度之下再切一层具象街区（V3.2 扩展 +6 类）。
 * 全部为文字与数值参数，不含任何地图、边界或坐标元素。
 */

export interface TerritoryDefinition {
  id: TerritoryId;
  name: string;
  short: string;
  /** 典型城乡 */
  urbanTiers: UrbanTier[];
  /** 食源倍率 */
  foodMultiplier: number;
  /** 庇护修正：正数挡风保暖，负数漏风潮湿 */
  shelterMod: number;
  /** 执法警戒增速倍率 */
  enforcementMultiplier: number;
  /** 领养曝光修正 */
  adoptionBias: number;
  /** 相邻可迁移领地 */
  neighbors: TerritoryId[];
  /** 动物感官第一印象 */
  sensory: string;
  /** 高熟悉度（>=55）才有的事件钩子说明 */
  highFamiliarityNote: string;
}

export const TERRITORIES: TerritoryDefinition[] = [
  {
    id: 'old-compound',
    name: '老小区墙根',
    short: '老小区',
    urbanTiers: ['metro-core', 'suburban-old'],
    foodMultiplier: 1.05,
    shelterMod: 1,
    enforcementMultiplier: 1,
    adoptionBias: 0.02,
    neighbors: ['wet-market', 'commercial-street', 'campus', 'city-park', 'hospital-yard', 'underground-garage'],
    sensory: '楼道口有一股暖气管道烘过的灰尘味，单元门里透出电视机的声音。',
    highFamiliarityNote: '熟门熟路之后，你会知道哪三户人家晚上七点准时开门倒厨余。',
  },
  {
    id: 'wet-market',
    name: '菜市场 / 夜市后巷',
    short: '菜市场',
    urbanTiers: ['metro-core', 'suburban-old', 'county-town'],
    foodMultiplier: 1.28,
    shelterMod: 0,
    enforcementMultiplier: 1.15,
    adoptionBias: 0,
    neighbors: ['old-compound', 'commercial-street', 'town-alley', 'urban-village', 'industrial-yard'],
    sensory: '凌晨三点，水产摊的冰水顺着地缝流过来，混着葱和铁锈的味道。',
    highFamiliarityNote: '熟客会被收摊的老板用脚背轻轻拨开，而不是用水枪赶。',
  },
  {
    id: 'commercial-street',
    name: '商街便利店门廊',
    short: '商街',
    urbanTiers: ['metro-core', 'county-town'],
    foodMultiplier: 1,
    shelterMod: -0.5,
    enforcementMultiplier: 1.3,
    adoptionBias: 0.04,
    neighbors: ['old-compound', 'wet-market', 'campus', 'hospital-yard', 'transit-hub', 'underground-garage'],
    sensory: '落地玻璃里一直在换颜色，门一开，冷气把地上的塑料袋吹得直打转。',
    highFamiliarityNote: '你会记住哪家店的灯箱底下最暖，也记住哪家的保安换班最松。',
  },
  {
    id: 'campus',
    name: '高校园区',
    short: '高校',
    urbanTiers: ['metro-core', 'suburban-old'],
    foodMultiplier: 1.12,
    shelterMod: 1,
    enforcementMultiplier: 0.7,
    adoptionBias: 0.03,
    neighbors: ['old-compound', 'commercial-street', 'riverbank-bridge', 'city-park'],
    sensory: '梧桐叶子落在地上被人踩碎，空气里有食堂飘出来的油烟和书页的霉味。',
    highFamiliarityNote: '熟悉之后，你能听出哪一栋宿舍楼周末会有人偷偷放粮。',
  },
  {
    id: 'industrial-yard',
    name: '城郊汽修厂 / 物流园',
    short: '厂区',
    urbanTiers: ['suburban-old', 'county-town'],
    foodMultiplier: 0.95,
    shelterMod: 0.5,
    enforcementMultiplier: 0.85,
    adoptionBias: -0.03,
    neighbors: ['riverbank-bridge', 'wet-market', 'rural-field', 'urban-village', 'transit-hub', 'town-alley'],
    sensory: '机油、铁屑、被太阳晒热的轮胎，还有叉车倒车时那种尖细的提示音。',
    highFamiliarityNote: '熟悉之后，门卫换班的那十分钟足够你穿过整个装卸区。',
  },
  {
    id: 'riverbank-bridge',
    name: '沿河桥洞 / 绿道',
    short: '桥洞',
    urbanTiers: ['suburban-old', 'county-town', 'rural-village'],
    foodMultiplier: 0.8,
    shelterMod: 0.5,
    enforcementMultiplier: 0.55,
    adoptionBias: -0.04,
    neighbors: ['industrial-yard', 'campus', 'rural-field', 'city-park', 'temple-hill'],
    sensory: '桥墩把车流的声音压成一条低低的嗡鸣，河面上有反光，风比岸上凉。',
    highFamiliarityNote: '你能提前半天闻出水要涨，知道哪块护坡不能睡。',
  },
  {
    id: 'town-alley',
    name: '县城老街巷',
    short: '老街',
    urbanTiers: ['county-town', 'suburban-old'],
    foodMultiplier: 1.05,
    shelterMod: 0.5,
    enforcementMultiplier: 0.8,
    adoptionBias: -0.01,
    neighbors: ['wet-market', 'industrial-yard', 'rural-field', 'urban-village'],
    sensory: '坡屋顶下晾着咸菜，早点铺的蒸汽把整条巷子糊成一片白。',
    highFamiliarityNote: '住久了，谁家孩子怕狗、谁家老人会留一口饭，你全都清楚。',
  },
  {
    id: 'rural-field',
    name: '乡村院坝 / 田埂',
    short: '乡下',
    urbanTiers: ['rural-village', 'county-town'],
    foodMultiplier: 0.9,
    shelterMod: 0,
    enforcementMultiplier: 0.4,
    adoptionBias: -0.05,
    neighbors: ['town-alley', 'riverbank-bridge', 'industrial-yard', 'temple-hill'],
    sensory: '稻草和泥土的味道很重，远处有鸡叫，也有没拴绳的狗在低声警告。',
    highFamiliarityNote: '熟悉之后，田埂上哪一段能抓到田鼠，哪一段有夹子，你都记得。',
  },
  {
    id: 'city-park',
    name: '城市公园 / 湖畔树林',
    short: '公园',
    urbanTiers: ['metro-core', 'suburban-old'],
    foodMultiplier: 1.08,
    shelterMod: -0.5,
    enforcementMultiplier: 0.75,
    adoptionBias: 0.04,
    neighbors: ['old-compound', 'riverbank-bridge', 'campus', 'hospital-yard', 'temple-hill'],
    sensory: '清晨有太极拳的收音机声和潮湿的青草味，湖边石阶上总晒着三两只懒洋洋的同类。',
    highFamiliarityNote: '熟悉之后，你能记住哪棵柳树底下每天早上六点半会准时摆出一排塑料盒。',
  },
  {
    id: 'urban-village',
    name: '城中村 / 待拆旧改区',
    short: '城中村',
    urbanTiers: ['suburban-old', 'county-town'],
    foodMultiplier: 1.22,
    shelterMod: 1,
    enforcementMultiplier: 0.5,
    adoptionBias: -0.04,
    neighbors: ['wet-market', 'industrial-yard', 'town-alley', 'transit-hub'],
    sensory: '握手楼挤得只剩一线天，夜宵摊的辣油味混着潮湿电线和红漆粉尘飘在窄巷里。',
    highFamiliarityNote: '熟悉之后，你知道哪几间搬空的出租屋还能遮雨，也能先一步听出挖机开进巷口的声音。',
  },
  {
    id: 'hospital-yard',
    name: '医院 / 养老院后院',
    short: '医院后院',
    urbanTiers: ['metro-core', 'suburban-old', 'county-town'],
    foodMultiplier: 0.92,
    shelterMod: 0.5,
    enforcementMultiplier: 0.9,
    adoptionBias: 0.03,
    neighbors: ['old-compound', 'commercial-street', 'city-park'],
    sensory: '空气里浮着淡淡的消毒水与中药味，长椅上常坐着不说话、只静静看树影的老人。',
    highFamiliarityNote: '熟悉之后，你知道住院楼玻璃门绝不能硬闯，而花坛石凳旁总有人愿意多坐十分钟。',
  },
  {
    id: 'temple-hill',
    name: '古寺 / 山脚院落',
    short: '古寺',
    urbanTiers: ['suburban-old', 'county-town', 'rural-village'],
    foodMultiplier: 0.88,
    shelterMod: 1,
    enforcementMultiplier: 0.25,
    adoptionBias: -0.02,
    neighbors: ['rural-field', 'riverbank-bridge', 'city-park'],
    sensory: '松针、檀香和晒暖的青石板味沉在院里，早晚钟声落下来时连风都慢了半拍。',
    highFamiliarityNote: '熟悉之后，斋堂后窗每天晌午多盛出来的那半勺素饭，都会默契地留在台阶边。',
  },
  {
    id: 'transit-hub',
    name: '火车站 / 客运枢纽',
    short: '客运枢纽',
    urbanTiers: ['metro-core', 'suburban-old', 'county-town'],
    foodMultiplier: 1.15,
    shelterMod: 0.5,
    enforcementMultiplier: 1.45,
    adoptionBias: 0.02,
    neighbors: ['commercial-street', 'industrial-yard', 'urban-village', 'underground-garage'],
    sensory: '拉杆箱滚过地砖的闷响彻夜不停，地下通道排风口吹着混有泡面和柴油味的热风。',
    highFamiliarityNote: '熟悉之后，你摸透了巡逻队的换班路线，也认得出哪排发往外省的长途车厢门缝最宽。',
  },
  {
    id: 'underground-garage',
    name: '地下车库 / 高端小区外围',
    short: '地下车库',
    urbanTiers: ['metro-core', 'suburban-old'],
    foodMultiplier: 0.78,
    shelterMod: 1.5,
    enforcementMultiplier: 1.35,
    adoptionBias: 0.06,
    neighbors: ['old-compound', 'commercial-street', 'transit-hub'],
    sensory: '环氧地坪凉得像水，刚熄火的车头散着诱人的暖气，远处偶有电梯门叮一声滑开。',
    highFamiliarityNote: '熟悉之后，你绝不碰还没凉透的引擎盖，只守在门岗暖风口与业主常走的电梯厅外。',
  },
];

export const TERRITORY_MAP: Record<TerritoryId, TerritoryDefinition> = Object.fromEntries(
  TERRITORIES.map((t) => [t.id, t]),
) as Record<TerritoryId, TerritoryDefinition>;

export const TERRITORY_IDS: TerritoryId[] = TERRITORIES.map((t) => t.id);

const URBAN_TERRITORY_TABLE: Record<UrbanTier, { id: TerritoryId; weight: number }[]> = {
  'metro-core': [
    { id: 'old-compound', weight: 22 },
    { id: 'commercial-street', weight: 18 },
    { id: 'wet-market', weight: 14 },
    { id: 'campus', weight: 12 },
    { id: 'city-park', weight: 12 },
    { id: 'hospital-yard', weight: 8 },
    { id: 'transit-hub', weight: 7 },
    { id: 'underground-garage', weight: 7 },
  ],
  'suburban-old': [
    { id: 'old-compound', weight: 16 },
    { id: 'wet-market', weight: 14 },
    { id: 'industrial-yard', weight: 12 },
    { id: 'urban-village', weight: 14 },
    { id: 'campus', weight: 9 },
    { id: 'riverbank-bridge', weight: 9 },
    { id: 'city-park', weight: 8 },
    { id: 'hospital-yard', weight: 6 },
    { id: 'temple-hill', weight: 4 },
    { id: 'transit-hub', weight: 4 },
    { id: 'underground-garage', weight: 4 },
  ],
  'county-town': [
    { id: 'town-alley', weight: 22 },
    { id: 'wet-market', weight: 18 },
    { id: 'urban-village', weight: 14 },
    { id: 'industrial-yard', weight: 12 },
    { id: 'riverbank-bridge', weight: 10 },
    { id: 'commercial-street', weight: 8 },
    { id: 'hospital-yard', weight: 6 },
    { id: 'temple-hill', weight: 5 },
    { id: 'transit-hub', weight: 5 },
  ],
  'rural-village': [
    { id: 'rural-field', weight: 44 },
    { id: 'town-alley', weight: 20 },
    { id: 'riverbank-bridge', weight: 20 },
    { id: 'temple-hill', weight: 16 },
  ],
};

/** 按城乡权重取一个初始领地；roll 由调用方传入以保持确定性 */
export function defaultTerritoryForUrban(urban: UrbanTier, roll: number): TerritoryId {
  const table = URBAN_TERRITORY_TABLE[urban];
  const total = table.reduce((sum, item) => sum + item.weight, 0);
  let ticket = roll * total;
  for (const item of table) {
    ticket -= item.weight;
    if (ticket <= 0) return item.id;
  }
  return table[table.length - 1].id;
}

export function adjacentTerritories(id: TerritoryId): TerritoryId[] {
  return TERRITORY_MAP[id].neighbors;
}

/** 白天「探路迁移」的 2–3 个候选：相邻领地中随机取 3 个以内 */
export function migrationCandidates(id: TerritoryId, rng: () => number): TerritoryId[] {
  const pool = [...adjacentTerritories(id)];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3);
}

export interface FamiliarityStage {
  stage: 0 | 1 | 2 | 3;
  label: string;
  hint: string;
}

const FAMILIARITY_STAGES: FamiliarityStage[] = [
  { stage: 0, label: '初来乍到', hint: '每条巷子都要重新闻一遍，风声里全是陌生。' },
  { stage: 1, label: '认清路线', hint: '你已经知道哪条路能绕开人和车。' },
  { stage: 2, label: '熟门熟路', hint: '这一步该踩在哪里，不用想。' },
  { stage: 3, label: '街区老客', hint: '这条街的气味里，有一部分是你留下的。' },
];

export function familiarityStage(familiarity: number): FamiliarityStage {
  if (familiarity >= 85) return FAMILIARITY_STAGES[3];
  if (familiarity >= 55) return FAMILIARITY_STAGES[2];
  if (familiarity >= 25) return FAMILIARITY_STAGES[1];
  return FAMILIARITY_STAGES[0];
}

/** 觅食效率系数：熟悉之后明显更好找食 */
export function familiarityForageFactor(familiarity: number): number {
  return 0.88 + (Math.max(0, Math.min(100, familiarity)) / 100) * 0.28;
}

/** 纯随机意外风险系数：初到陌生领地更容易踩坑 */
export function familiarityAccidentFactor(familiarity: number): number {
  return 1.25 - (Math.max(0, Math.min(100, familiarity)) / 100) * 0.55;
}

/** 领地庇护修正折算进月度失温 / 中暑的有效庇护层级 */
export function territoryShelterBonus(id: TerritoryId): number {
  return TERRITORY_MAP[id].shelterMod;
}

/** 到达新领地时统一的搬家收尾 */
export const FAMILIARITY_ON_BIRTH = 20;
export const FAMILIARITY_ON_MOVE = 5;
