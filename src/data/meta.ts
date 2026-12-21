import type {
  ActionDefinition,
  LifeTexture,
  OriginBackground,
  UrbanTier,
} from '../types';

/** 固定 6 选 1 策略行动（白天 / 夜晚同一套槽位，语义分化） */
export const ACTIONS: ActionDefinition[] = [
  {
    id: 'scavenge',
    name: '翻找食源',
    glyph: 'scavenge',
    description: '受领地食源与熟悉度影响，白天人多，偶尔被驱赶。',
    nightName: '夜巷翻找',
    nightDescription: '更隐蔽、警戒涨得慢；冬夜多耗一点体力与热量。',
  },
  {
    id: 'beg',
    name: '靠近人类讨食',
    glyph: 'beg',
    description: '白天人流旺，讨食与亲人度收益高，但更容易被注意。',
    nightName: '蹲守夜宵摊',
    nightDescription: '收益略低，却常遇到固定的晚归投喂人，警戒涨幅小。',
  },
  {
    id: 'build-shelter',
    name: '寻找避风角',
    glyph: 'shelter',
    description: '白天视野好，适合勘察地形并把临时窝搭起来。',
    nightName: '修整稳窝',
    nightDescription: '夜里把铺垫压实，睡眠与越冬质量都更好。',
  },
  {
    id: 'patrol',
    name: '探路迁移',
    glyph: 'patrol',
    description: '白天专属：探索同城相邻领地，决定是否搬家，或留下继续熟悉。',
    nightName: '巡视立界',
    nightDescription: '沿着墙根重新标记，大幅提升领地熟悉度，可冲击片区老大。',
  },
  {
    id: 'rest',
    name: '阴凉处打盹',
    glyph: 'rest',
    description: '回精力、降警戒，避开正午高温与最密的人流。',
    nightName: '深眠休养',
    nightDescription: '回精力与健康更多；有窝且吃得饱时，更容易把伤和病养好。',
  },
  {
    id: 'follow-human',
    name: '跟随路人',
    glyph: 'follow',
    description: '白天跟人更容易换来名字与亲密度，警戒略升。',
    nightName: '尾随晚归脚步',
    nightDescription: '更安静，容易累积固定投喂的羁绊，为收养铺路。',
    requiresTrust: 35,
  },
];

export const ACTION_MAP: Record<string, ActionDefinition> = Object.fromEntries(
  ACTIONS.map((a) => [a.id, a]),
);

export const ORIGINS: {
  id: OriginBackground;
  name: string;
  description: string;
  attributeHint: string;
  statMod: {
    hunger: number;
    health: number;
    energy: number;
    trust: number;
    mood: number;
  };
}[] = [
  {
    id: 'born-outdoors',
    name: '生于街头',
    description: '在纸箱与管道之间睁眼，母亲教过你哪条巷子能躲雨。',
    attributeHint: '体质更结实，但没见过人类的好意。',
    statMod: { hunger: 5, health: 5, energy: 0, trust: 0, mood: 0 },
  },
  {
    id: 'abandoned',
    name: '被弃养',
    description: '你记得沙发、食盆和一次没有回头的车门。',
    attributeHint: '亲人度更高，心情更低，野外觅食退化。',
    statMod: { hunger: -5, health: 0, energy: 0, trust: 15, mood: -15 },
  },
  {
    id: 'lost',
    name: '走失',
    description: '一次没牵绳的追逐，回头时熟悉的气味全断了。',
    attributeHint: '精力更足、认路更好，仍愿意相信人。',
    statMod: { hunger: 0, health: 0, energy: 10, trust: 8, mood: -5 },
  },
  {
    id: 'breeder-reject',
    name: '繁殖场淘汰',
    description: '笼子、编号、被挑剩的身体，和一辆开往城郊的车。',
    attributeHint: '健康与精力都更差，但对人类气味异常熟悉。',
    statMod: { hunger: -10, health: -10, energy: -5, trust: 5, mood: -8 },
  },
];

export const ORIGIN_MAP = Object.fromEntries(ORIGINS.map((o) => [o.id, o]));

/** 16 型生命纹理 */
export const LIFE_TEXTURES: LifeTexture[] = [
  { id: 'iron-alley', name: '铁灰色的巷', description: '在楼缝与空调外机之间学会的第一课。', hex: '#5A6572' },
  { id: 'snow-line', name: '雪线的白', description: '脚印一深一浅，走向还没熄灯的那扇窗。', hex: '#DCE6EF' },
  { id: 'warm-tile', name: '晒暖的瓦', description: '午后三点的屋顶，是整个世界的中心。', hex: '#C98A5B' },
  { id: 'after-rain', name: '雨后的青', description: '水洼映出你，脏得刚刚好。', hex: '#4F7A6A' },
  { id: 'old-collar', name: '旧项圈的褐', description: '有一圈毛被压出痕迹，一直没有长回来。', hex: '#8B6A4A' },
  { id: 'warm-gold', name: '暖金的屋', description: '地板上有一块光，正好够你躺下。', hex: '#E9B872' },
  { id: 'clinic-white', name: '医院的白', description: '消毒水味里，有人轻声说「没事了」。', hex: '#E6EDF3' },
  { id: 'site-yellow', name: '工地的黄', description: '红绳、铁皮房和永远有饭的铝盆。', hex: '#C9A227' },
  { id: 'night-market', name: '夜市的霓虹', description: '油烟、吆喝、脚边滚落的一颗鱼丸。', hex: '#B05C7C' },
  { id: 'headlight', name: '车灯的黄', description: '一瞬的白，然后是漫长的安静。', hex: '#E8D07A' },
  { id: 'locust-green', name: '槐树的绿', description: '树下有人放了一只浅口碗。', hex: '#6E8B57' },
  { id: 'riverbank', name: '河滩的灰', description: '水位涨落，写下又擦掉你的路线。', hex: '#7C8A94' },
  { id: 'wheat-gold', name: '麦田的金', description: '乡土收留不问品种，只问你会不会叫。', hex: '#D5B45A' },
  { id: 'plateau-blue', name: '高原的蓝', description: '天太近，呼吸太短，但阳光很公道。', hex: '#5C86B0' },
  { id: 'typhoon-ink', name: '台风的墨', description: '风把所有气味都刮走，只剩雨。', hex: '#3A4B5C' },
  { id: 'unnamed', name: '未命名', description: '没有名字的一生，也占过一块地面。', hex: '#8B949E' },
];

export const TEXTURE_MAP = Object.fromEntries(LIFE_TEXTURES.map((t) => [t.id, t]));

export const URBAN_TEXTURE: Record<UrbanTier, string> = {
  'metro-core': 'iron-alley',
  'suburban-old': 'site-yellow',
  'county-town': 'night-market',
  'rural-village': 'wheat-gold',
};

/** 常见人类会给的名字池（按地域气质粗分） */
export const NAME_POOLS: Record<string, string[]> = {
  north: ['大黄', '墩墩', '黑子', '虎子', '二丫', '毛豆', '来福', '雪球'],
  south: ['咪咪', '花花', '汤圆', '豆豆', '阿黄', '糯米', '小满', '阿福'],
  campus: ['西门07', '图书馆馆长', '教三常驻', '四号楼编外', '操场巡逻'],
  factory: ['厂花', '红绳', '铁蛋', '老黄', '门卫二号'],
  generic: ['咪咪', '大黄', '小白', '旺财', '球球', '芝麻', '可乐', '年糕', '小七', '阿灰'],
};

export const ENDING_LABELS: Record<string, { name: string; description: string }> = {
  'indoor-natural': {
    name: '家养终老',
    description: '在有人叫得出你名字的屋子里，慢慢老去。',
  },
  'stray-natural': {
    name: '街头终老',
    description: '没有屋檐，但也活到了自己身体的尽头。',
  },
  'stray-accident': {
    name: '街头意外',
    description: '一场来不及看懂的车灯、毒饵或寒潮。',
  },
  're-abandoned': {
    name: '旧项圈',
    description: '被带出去一次，又被留在原地；但你仍然认得回家的方向。',
  },
  'reunited-home': {
    name: '失主寻回',
    description: '跨越街头风雪与无数双擦肩而过的鞋，那个熟悉的声音终于把你重新抱回怀里。',
  },
  'sanctuary-natural': {
    name: '一方院落善终',
    description: '虽未走进一户寻常人家，却在古寺、小院或救助基地的热饭与同伴间体面老去。',
  },
};

export const AVERAGE_WILD_LIFE_MONTHS = 30;
