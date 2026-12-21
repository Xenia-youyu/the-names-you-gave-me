import type { GameState, TerritoryPerkId } from '../types';

/**
 * 14 项领地绑定持续状态（V3.2 扩展 +6 项）：定点投喂、熟人饭点绑定到具体微领地。
 * 留在原地生效、搬离挂起、搬回续上、跨省迁徙清空。
 * 高校定点投喂在寒暑假自动断档；乡村阿婆灶盆在春节走亲戚季断档。
 */

export interface TerritoryPerkMeta {
  id: TerritoryPerkId;
  /** UI 胶囊标签（长） */
  label: string;
  /** UI 胶囊标签（紧凑态，首屏一行放得下） */
  shortLabel: string;
  /** 授予时的可读提示 */
  grantLabel: string;
  /** 生效时的状态说明 */
  benefit: string;
  /** 饥饿损耗倍率 */
  hungerDecayMul: number;
  /** 月度心情微调 */
  moodDelta: number;
  /** 月度亲人度微调 */
  trustDelta: number;
  /** 月度警戒微调 */
  enforcementDelta: number;
  /** 纯随机意外概率倍率 */
  accidentMul: number;
  /** 季节断档时的 UI 标签；无断档为 null */
  pauseLabel: string | null;
}

export const TERRITORY_PERKS: Record<TerritoryPerkId, TerritoryPerkMeta> = {
  'campus-feeding': {
    id: 'campus-feeding',
    label: '高校定点投喂',
    shortLabel: '高校投喂',
    grantLabel: '建立了高校定点投喂点',
    benefit: '下课铃一响就有人来，碗从来不会空太久',
    hungerDecayMul: 0.76,
    moodDelta: 2,
    trustDelta: 0,
    enforcementDelta: 0,
    accidentMul: 1,
    pauseLabel: '寒暑假断档',
  },
  'river-angler-bond': {
    id: 'river-angler-bond',
    label: '钓鱼佬熟人饭点',
    shortLabel: '熟人饭点',
    grantLabel: '钓鱼佬成了你的熟人饭点',
    benefit: '他有没有钓到鱼，都不会让你饿着',
    hungerDecayMul: 0.8,
    moodDelta: 0,
    trustDelta: 1,
    enforcementDelta: 0,
    accidentMul: 1,
    pauseLabel: null,
  },
  'compound-auntie-bowl': {
    id: 'compound-auntie-bowl',
    label: '阿姨固定饭碗',
    shortLabel: '阿姨饭碗',
    grantLabel: '阿姨的固定饭碗立起来了',
    benefit: '一楼暖气片下永远有你的位置',
    hungerDecayMul: 0.82,
    moodDelta: 1.5,
    trustDelta: 0,
    enforcementDelta: 0,
    accidentMul: 1,
    pauseLabel: null,
  },
  'market-stall-scrap': {
    id: 'market-stall-scrap',
    label: '摊主熟脸边角料',
    shortLabel: '摊主边角',
    grantLabel: '摊主记住了你的脸',
    benefit: '收摊前的边角料会往你这边扫',
    hungerDecayMul: 0.8,
    moodDelta: 0,
    trustDelta: 0,
    enforcementDelta: 0.6,
    accidentMul: 1,
    pauseLabel: null,
  },
  'store-clerk-night': {
    id: 'store-clerk-night',
    label: '夜班店员投喂',
    shortLabel: '夜班投喂',
    grantLabel: '夜班店员开始留「下班餐」',
    benefit: '凌晨的自动门为你开过很多次',
    hungerDecayMul: 0.85,
    moodDelta: 0,
    trustDelta: 1,
    enforcementDelta: 0,
    accidentMul: 1,
    pauseLabel: null,
  },
  'yard-watch-meal': {
    id: 'yard-watch-meal',
    label: '厂区固定剩饭',
    shortLabel: '厂区饭碗',
    grantLabel: '厂区有了你的固定饭碗',
    benefit: '守好这个院子，饭就稳了',
    hungerDecayMul: 0.82,
    moodDelta: 0,
    trustDelta: 0,
    enforcementDelta: 0,
    accidentMul: 0.85,
    pauseLabel: null,
  },
  'alley-breakfast-regular': {
    id: 'alley-breakfast-regular',
    label: '早餐铺熟脸',
    shortLabel: '早餐熟脸',
    grantLabel: '成了早餐铺熟脸',
    benefit: '蒸汽后面那双手认得你',
    hungerDecayMul: 0.84,
    moodDelta: 1.5,
    trustDelta: 0,
    enforcementDelta: 0,
    accidentMul: 1,
    pauseLabel: null,
  },
  'rural-granny-hearth': {
    id: 'rural-granny-hearth',
    label: '阿婆院坝搪瓷盆',
    shortLabel: '阿婆灶盆',
    grantLabel: '阿婆的搪瓷盆有了你的份',
    benefit: '灶膛边的位置一直给你留着',
    hungerDecayMul: 0.8,
    moodDelta: 1,
    trustDelta: 0,
    enforcementDelta: 0,
    accidentMul: 1,
    pauseLabel: '节期走亲戚断档',
  },
  'park-feeder-group': {
    id: 'park-feeder-group',
    label: '公园晨练固定投喂点',
    shortLabel: '晨练投喂',
    grantLabel: '入了公园晨练队的固定饭点',
    benefit: '每天清晨柳树下总有干净的粮盒与伴侣',
    hungerDecayMul: 0.8,
    moodDelta: 2,
    trustDelta: 0.5,
    enforcementDelta: 0,
    accidentMul: 0.92,
    pauseLabel: null,
  },
  'village-stall-night': {
    id: 'village-stall-night',
    label: '握手楼大排档夜宵摊',
    shortLabel: '夜宵熟摊',
    grantLabel: '城中村夜宵摊认下了你',
    benefit: '收摊时的铁盆里总留着温热肉沫和汤底',
    hungerDecayMul: 0.78,
    moodDelta: 0.5,
    trustDelta: 0,
    enforcementDelta: 0.3,
    accidentMul: 1,
    pauseLabel: null,
  },
  'hospital-bench-elder': {
    id: 'hospital-bench-elder',
    label: '后院石凳老人伴食',
    shortLabel: '石凳老伴',
    grantLabel: '后院石凳的老人每天都等你',
    benefit: '安静晒太阳的半小时，比什么药都暖胃安神',
    hungerDecayMul: 0.86,
    moodDelta: 3,
    trustDelta: 1.5,
    enforcementDelta: -0.4,
    accidentMul: 0.9,
    pauseLabel: null,
  },
  'temple-vegetarian-bowl': {
    id: 'temple-vegetarian-bowl',
    label: '古寺斋堂余饭',
    shortLabel: '斋堂余饭',
    grantLabel: '古寺斋堂台阶多了你的那只碗',
    benefit: '清淡安稳的一碗素饭，伴着钟声再无纷争',
    hungerDecayMul: 0.84,
    moodDelta: 3,
    trustDelta: 0.5,
    enforcementDelta: -0.8,
    accidentMul: 0.8,
    pauseLabel: null,
  },
  'hub-vent-shelter': {
    id: 'hub-vent-shelter',
    label: '地下通道暖风口据点',
    shortLabel: '通道暖风',
    grantLabel: '摸熟了客运通道的暖风死角',
    benefit: '寒夜有恒温排风，也躲开了站前巡查的强光',
    hungerDecayMul: 0.92,
    moodDelta: 1,
    trustDelta: 0,
    enforcementDelta: -0.8,
    accidentMul: 0.85,
    pauseLabel: null,
  },
  'garage-guard-corner': {
    id: 'garage-guard-corner',
    label: '门岗保安默许角落',
    shortLabel: '门岗暖角',
    grantLabel: '车库门岗替你留了暖风机旁的旧纸板',
    benefit: '不必再冒险钻车底引擎盖，也能稳稳熬过严冬',
    hungerDecayMul: 0.9,
    moodDelta: 1.5,
    trustDelta: 1,
    enforcementDelta: -0.6,
    accidentMul: 0.78,
    pauseLabel: null,
  },
};

export const PERK_IDS = Object.keys(TERRITORY_PERKS) as TerritoryPerkId[];

/** 偶遇计数 key 的中文展示名，避免向玩家露出内部英文标识 */
export const ENCOUNTER_LABELS: Record<string, string> = {
  'campus-feeder': '校园定点投喂',
  'campus-dog-guard': '东门老保安',
  'campus-dog-feeder': '操场夜跑熟人',
  'river-angler': '河边钓鱼佬',
  'compound-auntie': '楼下阿姨',
  'market-stall': '市场摊主',
  'store-clerk': '夜班店员',
  'yard-mechanic': '汽修师傅',
  'alley-breakfast': '早餐铺熟脸',
  'rural-granny': '菜地阿婆',
  'park-feeder': '公园晨练投喂人',
  'village-stall': '大排档夜宵老板',
  'hospital-elder': '后院石凳老人',
  'temple-monk': '斋堂师父',
  'hub-cleaner': '枢纽夜班保洁',
  'garage-guard': '车库门岗保安',
};

export function encounterLabel(key: string): string {
  return ENCOUNTER_LABELS[key] ?? '熟人';
}

/** 当前领地已拥有的持续状态（含季节断档中的，断档只是「不生效」而非「失去」） */
export function ownedPerksOf(state: GameState): TerritoryPerkId[] {
  return state.territoryPerks?.[state.territory] ?? [];
}

/** 当前领地内实际生效的持续状态（已排除寒暑假 / 春节断档） */
export function activePerksOf(state: GameState): TerritoryPerkId[] {
  return ownedPerksOf(state).filter((perk) => isPerkActive(perk, state));
}

/**
 * 季节波动判定：前置条件是当前身处拥有该状态的领地（搬离即挂起）。
 * campus-feeding：1 / 2 / 7 / 8 月寒暑假断档；
 * rural-granny-hearth：1 / 2 月春节返城断档；
 * 其余常年生效。
 */
export function isPerkActive(perk: TerritoryPerkId, state: GameState): boolean {
  if (!ownedPerksOf(state).includes(perk)) return false;
  if (perk === 'campus-feeding') return ![1, 2, 7, 8].includes(state.month);
  if (perk === 'rural-granny-hearth') return ![1, 2].includes(state.month);
  return true;
}

/** 月度饥饿损耗的持续状态乘积（下限保护 0.65） */
export function perkHungerDecayMul(activePerks: TerritoryPerkId[]): number {
  const product = activePerks.reduce(
    (mul, perk) => mul * TERRITORY_PERKS[perk].hungerDecayMul,
    1,
  );
  return Math.max(0.65, product);
}

/** 月度纯随机意外的持续状态乘积 */
export function perkAccidentMul(activePerks: TerritoryPerkId[]): number {
  return activePerks.reduce((mul, perk) => mul * TERRITORY_PERKS[perk].accidentMul, 1);
}
