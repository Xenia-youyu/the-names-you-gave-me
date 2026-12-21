/**
 * 全局领域类型：状态机 / 品种 / 省市 / 事件 / 家养章节 / 跨局回响 / 挑战徽章
 * 单向无环依赖的根节点，不 import 任何运行时模块。
 */

export type Species = 'cat' | 'dog';
export type BodySize = 'tiny' | 'small' | 'medium' | 'large';
export type CoatType = 'hairless' | 'short' | 'medium' | 'long';

/** 6 大气候带 */
export type ClimateZone =
  | 'severe-cold'
  | 'cold-temperate'
  | 'hot-summer-cold-winter'
  | 'humid-subtropical'
  | 'mild-plateau'
  | 'arid';

/** 城乡 4 级梯度 */
export type UrbanTier = 'metro-core' | 'suburban-old' | 'county-town' | 'rural-village';

/** 昼 / 夜双时段决策 */
export type TimeOfDay = 'day' | 'night';

/** 14 类中国本土微领地（V3.2 扩展 +6 类） */
export type TerritoryId =
  | 'old-compound'
  | 'wet-market'
  | 'commercial-street'
  | 'campus'
  | 'industrial-yard'
  | 'riverbank-bridge'
  | 'town-alley'
  | 'rural-field'
  | 'city-park'
  | 'urban-village'
  | 'hospital-yard'
  | 'temple-hill'
  | 'transit-hub'
  | 'underground-garage';

/** 独行 / 游离 / 群居三态习性 */
export type SocialHabit = 'solitary' | 'fluid' | 'colony';

/** 领地绑定持续状态：留在原地生效、搬离挂起、搬回续上、跨省清空 */
export type TerritoryPerkId =
  | 'campus-feeding'
  | 'river-angler-bond'
  | 'compound-auntie-bowl'
  | 'market-stall-scrap'
  | 'store-clerk-night'
  | 'yard-watch-meal'
  | 'alley-breakfast-regular'
  | 'rural-granny-hearth'
  | 'park-feeder-group'
  | 'village-stall-night'
  | 'hospital-bench-elder'
  | 'temple-vegetarian-bowl'
  | 'hub-vent-shelter'
  | 'garage-guard-corner';

/* ------------------------------------------------------------------ */
/* V2.2 四维状态微反馈与内嵌微抉择                                        */
/* ------------------------------------------------------------------ */

/** 四维状态触发条件（用于日常反馈与内嵌微抉择） */
export interface ActionFeedbackCondition {
  territories?: TerritoryId[];
  actions?: ActionId[];
  timeOfDay?: TimeOfDay;
  species?: Species;
  /** 指定月份（例如高校寒暑假 [1, 2, 7, 8] 或学期月） */
  months?: number[];
  /** 四维状态门槛（闭区间） */
  minHunger?: number;
  maxHunger?: number;
  minTrust?: number;
  maxTrust?: number;
  minHealth?: number;
  maxHealth?: number;
  minMood?: number;
  maxMood?: number;
  /** 可选附加状态 */
  injured?: boolean;
  sick?: boolean;
  requiredPerk?: TerritoryPerkId;
}

/** 日常即时状态反馈条目 */
export interface ActionFeedbackEntry {
  id: string;
  /** 优先级：危急求生态（30） > 特色四维组合态（20） > 常规地点生态态（10） */
  priority: number;
  weight: number;
  when: ActionFeedbackCondition;
  /** 2–3 句有画面的完整回响 */
  text: string;
  /** 写入生命网格月记的精炼短注（8–18 字） */
  shortNote: string;
  /** 克制微数值联动（单次绝不超过 ±6） */
  bonusDelta?: StatDelta;
  /** 可选微收养铺垫（仅 10–36M 由 applyAdoptionModifier 生效，幅度 <= 0.01） */
  adoptionDelta?: number;
  /** 可选习性微调（幅度 ±2 ~ ±4） */
  socialDelta?: number;
  /** 可选熟悉度微调（幅度 ±2 ~ ±4） */
  familiarityDelta?: number;
}

/** 白天内嵌微抉择的选项结果分支 */
export interface ActionMicroChoiceOutcome {
  id: string;
  weight: number;
  when?: ActionFeedbackCondition;
  text: string;
  effects: StatDelta;
  adoptionDelta?: number;
  socialDelta?: number;
  familiarityDelta?: number;
}

/** 白天内嵌微抉择的单个选项 */
export interface ActionMicroChoice {
  id: string;
  label: string;
  detail: string;
  /** 按四维状态/物种可设软门槛（全部不满足时引擎兜底放开） */
  requires?: {
    minTrust?: number;
    minHealth?: number;
    minMood?: number;
    maxHunger?: number;
    species?: Species;
  };
  /** 确定性 rng 抽取，优先命中符合四维条件的分支 */
  outcomes: ActionMicroChoiceOutcome[];
}

/** 白天内嵌微抉择事件 */
export interface ActionMicroEvent {
  id: string;
  /** 触发条件（如高校 + scavenge + 学期内） */
  when: ActionFeedbackCondition;
  weight: number;
  /** 轻量眉题 */
  eyebrow: string;
  title: string;
  /** 2–3 句简练情境描述 */
  body: string;
  choices: [ActionMicroChoice, ActionMicroChoice];
}

/** 偶遇计数门槛 */
export interface EncounterGate {
  key: string;
  count: number;
}

/** 公开地方管理条例抽象等级：4 最严，1 最松 */
export type RegulationTier = 1 | 2 | 3 | 4;

/** 身份标签 */
export type LifeRole =
  | 'stray'
  | 'campus-cat'
  | 'factory-dog'
  | 'street-boss'
  | 'temple-resident'
  | 'indoor';

/** 出身背景 */
export type OriginBackground = 'born-outdoors' | 'abandoned' | 'lost' | 'breeder-reject';

export type StatKey = 'hunger' | 'health' | 'energy' | 'trust' | 'mood' | 'enforcementHeat';

export interface CoreStats {
  /** 饱腹 0–100 */
  hunger: number;
  /** 健康 0–100，归零离世 */
  health: number;
  /** 精力 0–100 */
  energy: number;
  /** 亲人度 0–100 */
  trust: number;
  /** 心情 0–100，决定生命网格色阶 */
  mood: number;
  /** 执法警戒度 0–100，仅流浪期生效 */
  enforcementHeat: number;
}

export interface StatDelta {
  hunger?: number;
  health?: number;
  energy?: number;
  trust?: number;
  mood?: number;
  enforcementHeat?: number;
}

export interface BreedTrait {
  name: string;
  description: string;
  effectKey: string;
}

export interface BreedBaseStats {
  hungerDecayMod: number;
  coldResist: number;
  heatResist: number;
  diseaseResist: number;
  foragingBonus: number;
  adoptionAppeal: number;
  initialTrust: number;
  combatPower: number;
}

export interface BreedPalette {
  primary: string;
  secondary: string;
  accent: string;
  eye: string;
}

export interface BreedDefinition {
  id: string;
  species: Species;
  name: string;
  shortTag: string;
  originWeight: number;
  difficultyTier: 1 | 2 | 3 | 4 | 5;
  bodySize: BodySize;
  /** 犬类直接联动各地禁养肩高门槛；猫类填 0 */
  shoulderHeightCm: number;
  isRestrictedBreed: boolean;
  coatType: CoatType;
  palette: BreedPalette;
  baseStats: BreedBaseStats;
  passiveTrait: BreedTrait;
  exclusiveEventIds: string[];
  maxNaturalAgeMonths: number;
  /** V3.1：品种基础野外适应性（0.35–1.15，越高越耐造；精品弃养宠偏低） */
  wildAdaptability: number;
  /** V3.1：经历街头磨砺后的适应性天花板（先天生理限制保留上限差异） */
  maxHardenedAdaptability: number;
  /** V3.1：宿命降生时的真实出身权重分布 */
  defaultOriginWeights: Partial<Record<OriginBackground, number>>;
}

export interface CityEntry {
  name: string;
  regulationTier: RegulationTier;
  /** 省内城市摇号权重 */
  weight: number;
}

export interface ProvinceDefinition {
  /** 两位字母代码，如 BJ / GD */
  code: string;
  name: string;
  shortName: string;
  /** 大区，用于文案与注脚 */
  region: string;
  climateZone: ClimateZone;
  cities: CityEntry[];
  winterAvgC: number;
  summerAvgC: number;
  /** 重点管理区参考肩高门槛 (cm) */
  heightLimitCm: number;
  /** 0–1 TNR / 救助密度 */
  tnrActivity: number;
  /** 0–1 领养风气 */
  adoptionCulture: number;
  regulationNote: string;
  climateNote: string;
  /** 出生分布权重 */
  originWeight: number;
}

/* ------------------------------------------------------------------ */
/* 街头日历                                                             */
/* ------------------------------------------------------------------ */

export type CalendarHazardType =
  | 'spring-festival'
  | 'extreme-cold'
  | 'extreme-heat'
  | 'plum-rain'
  | 'typhoon'
  | 'enforcement-sweep'
  | 'campus-vacation'
  | 'none';

export interface CalendarEffects {
  /** 食源倍率，1 为正常 */
  foodMultiplier: number;
  /** 每月额外失温/中暑扣血 */
  coldStress: number;
  heatStress: number;
  /** 患病风险加成 0–1 */
  diseaseRisk: number;
  /** 执法警戒增速倍率 */
  enforcementMultiplier: number;
  moodDelta: number;
  note: string;
}

export interface CalendarWarning {
  type: CalendarHazardType;
  title: string;
  /** 动物感官预警短语 */
  sensory: string;
  /** 人类视角影响说明 */
  detail: string;
  /** 目标月份 1–12 */
  month: number;
  severity: number;
  effects: CalendarEffects;
}

/* ------------------------------------------------------------------ */
/* 事件                                                                */
/* ------------------------------------------------------------------ */

export type EventCategory =
  | 'infant'
  | 'season'
  | 'breed'
  | 'regulation'
  | 'branch'
  | 'adoption'
  | 'indoor'
  | 'legacy'
  | 'territory'
  | 'social'
  | 'generic';

export interface EventChoiceRequirement {
  trust?: number;
  role?: LifeRole;
  species?: Species;
  minShelterLevel?: number;
  healthy?: boolean;
}

export interface EventChoiceEffect extends StatDelta {
  /** 习性光谱偏移，正数更群居，负数更独行 */
  socialDelta?: number;
  /** 收养概率累积修正（10–36 月龄可正可负，>36 月龄正向增量被引擎忽略） */
  adoptionDelta?: number;
  /** 领地熟悉度变化 */
  familiarityDelta?: number;
  /** 切换领地；'random-adjacent' 由引擎在相邻领地中抽取 */
  changeTerritory?: TerritoryId | 'random-adjacent';
  /** 地点/人物偶遇计数累计；delta 缺省为 1 */
  incrementEncounter?: { key: string; delta?: number };
  /** 授予领地持续状态；territory 缺省取当前领地，去重写入 */
  grantTerritoryPerk?: { territory?: TerritoryId; perk: TerritoryPerkId };
  /** 移除领地持续状态；territory 缺省取当前领地 */
  revokeTerritoryPerk?: { territory?: TerritoryId; perk: TerritoryPerkId };
  /** 直接设置庇护所等级 */
  shelterLevel?: 0 | 1 | 2;
  injured?: boolean;
  sick?: boolean;
  neutered?: boolean;
  /** 获得新名字 */
  gainName?: { name: string; giver: string };
  /** 打上标记（用于挑战/分支判定） */
  addFlag?: string;
  /** 切换身份 */
  role?: LifeRole;
  /** 触发跨省迁徙，切到另一气候带 */
  migrate?: boolean;
  /** 立即触发收养剧场 */
  triggerAdoption?: boolean;
  /** V3.3：直接达成特殊善终真终局（失主寻回 / 救助小院善终） */
  triggerEnding?: {
    endingType: 'reunited-home' | 'sanctuary-natural';
    cause: string;
    trueName?: string;
  };
  /** 额外存活一个月（不进事件池） */
  extraMonth?: boolean;
  /** V2.3 同窝写回：改命 / 结伴 / 散场 / 亲历暗记，作用于 activeSiblingId 指向的同窝 */
  siblingAction?: SiblingAction;
}

export interface EventRisk {
  chance: number;
  healthLoss: number;
  message: string;
  injury?: boolean;
}

export interface EventChoice {
  id: string;
  label: string;
  detail?: string;
  requires?: EventChoiceRequirement;
  outcome: string;
  effects: EventChoiceEffect;
  risk?: EventRisk;
  /** 覆写该选项的现实注脚；优先级低于分支级 footnote */
  footnote?: string;
  /** 环境条件分支：按顺序取第一个命中的条目，未命中则回落到默认 outcome / effects / risk */
  envOutcomes?: EventEnvOutcome[];
  /** 加权随机分支：结算优先级高于 envOutcomes，由引擎用确定性 rng 抽取 */
  weightedOutcomes?: EventWeightedOutcome[];
  /** V2.3 同窝写回（选项级糖）：结算时合并进 effects.siblingAction 交给引擎统一处理 */
  siblingAction?: SiblingAction;
}

export interface EventEnvCondition {
  territories?: TerritoryId[];
  climateZones?: ClimateZone[];
  urbanTiers?: UrbanTier[];
  seasons?: ('spring' | 'summer' | 'autumn' | 'winter')[];
  socialHabits?: SocialHabit[];
  minFamiliarity?: number;
}

/** 环境强依赖的差异化结局分支 */
export interface EventEnvOutcome {
  when: EventEnvCondition;
  outcome: string;
  effects: EventChoiceEffect;
  risk?: EventRisk;
  /** 覆写该环境下的现实注脚 */
  footnote?: string;
}

/** 加权随机分支的命中条件（在环境条件之上叠加物种 / 偶遇 / 标记） */
export interface EventWeightedCondition extends EventEnvCondition {
  species?: Species;
  minEncounter?: EncounterGate;
  maxEncounter?: EncounterGate;
  requiredFlag?: string;
  forbidFlag?: string;
}

/** 同一选项的加权随机结果（如钓鱼佬大鱼 / 小杂鱼 / 空军） */
export interface EventWeightedOutcome {
  id: string;
  weight: number;
  when?: EventWeightedCondition;
  outcome: string;
  effects: EventChoiceEffect;
  risk?: EventRisk;
  footnote?: string;
}

/** 同窝匹配条件：引擎从 state.litter 中筛选符合的同窝候选 */
export interface SiblingMatchCondition {
  relation?: SiblingRelation[];
  fateTypes?: SiblingFateType[];
  sameTerritory?: boolean;
  /** 要求仍在原城市：主角已跨省（truckMigrated）则一律不命中 */
  sameCity?: boolean;
  /** 该同窝当前月龄仍然活着（ageMonths <= survivedMonths） */
  aliveAtCurrentAge?: boolean;
  /** 要求主角正处于与该同窝的短暂结伴状态 */
  isCompanion?: boolean;
  temperaments?: SiblingTemperament[];
}

/** 同窝事件抉择对焦点同窝的写回动作 */
export interface SiblingAction {
  setRelation?: SiblingRelation;
  alterFate?: {
    fateType: SiblingFateType;
    fate: string;
    minSurvivedMonths?: number;
    alteredNote: string;
  };
  startCompanion?: { months: number };
  endCompanion?: { relation?: SiblingRelation; note: string };
  appendMilestone?: { text: string; kind?: SiblingMilestone['kind'] };
}

export interface EventConditions {
  species?: Species;
  breedIds?: string[];
  roles?: LifeRole[];
  months?: number[];
  climateZones?: ClimateZone[];
  urbanTiers?: UrbanTier[];
  provinceCodes?: string[];
  minAgeMonths?: number;
  maxAgeMonths?: number;
  minTrust?: number;
  minEnforcementHeat?: number;
  minShelterLevel?: number;
  maxShelterLevel?: number;
  requiredFlag?: string;
  legacyOnly?: boolean;
  territories?: TerritoryId[];
  socialHabits?: SocialHabit[];
  minFamiliarity?: number;
  maxFamiliarity?: number;
  /** 禁止触发：例如已绝育不再刷 TNR、已走红不再触发首次走红 */
  forbidFlag?: string;
  /** 偶遇计数下限 */
  minEncounter?: EncounterGate;
  /** 偶遇计数上限 */
  maxEncounter?: EncounterGate;
  /** 要求当前领地已拥有该持续状态 */
  requiredPerk?: TerritoryPerkId;
  /** 要求当前领地尚未拥有该持续状态 */
  forbidPerk?: TerritoryPerkId;
  /** 同窝候选匹配：无候选则事件整体不触发 */
  siblingMatch?: SiblingMatchCondition;
}

export interface GameEvent {
  id: string;
  category: EventCategory;
  title: string;
  /** 支持 {{human:原始词|失真词}} 标记 */
  body: string;
  /** 灰色等宽人类真相注脚 */
  footnote: string;
  choices: EventChoice[];
  weight: number;
  conditions?: EventConditions;
  oncePerLife?: boolean;
}

/* ------------------------------------------------------------------ */
/* 同窝                                                                */
/* ------------------------------------------------------------------ */

export type SiblingFateType = 'indoor' | 'stray' | 'lost' | 'dead';

/** 同窝性格印象 */
export type SiblingTemperament = 'bold' | 'clingy' | 'wary' | 'fragile';

/** 当前与主角的关系态 */
export type SiblingRelation =
  | 'unseen'       // 未再见
  | 'scented'      // 闻过气味（揭晓领地感官线索）
  | 'reunited'     // 重逢过
  | 'companion'    // 正在作伴
  | 'parted'       // 散场 / 气息渐远（不再线下相见）
  | 'altered';     // 命运曾因你改写（终局高亮）

export interface SiblingMilestone {
  ageMonths: number;
  text: string;
  revealed: boolean;
  /** 标记是否为重逢 / 改命 / 散场等亲历动态写入的记录 */
  kind?: 'scent' | 'encounter' | 'altered' | 'faded';
}

export interface SiblingState {
  id: string;
  name: string;
  /** 如「白袜子的老大」 */
  mark: string;
  species: Species;
  breedId: string;
  /** 同窝性格印象 */
  temperament: SiblingTemperament;
  /** 该同窝在原城市落脚的主要微领地（局内不直给地名，以感官线索暗示） */
  territory: TerritoryId;
  /** 当前与主角的关系态 */
  relation: SiblingRelation;
  fateType: SiblingFateType;
  fate: string;
  survivedMonths: number;
  /** 命运是否被主角的抉择真实改写过，以及改写前后的写实对照说明 */
  alteredByPlayer?: boolean;
  alteredNote?: string | null;
  milestones: SiblingMilestone[];
}

/* ------------------------------------------------------------------ */
/* 名字账本 / 生命网格                                                   */
/* ------------------------------------------------------------------ */

export interface NameEntry {
  id: string;
  name: string;
  giver: string;
  ageMonths: number;
  year: number;
  month: number;
  city: string;
  isTrueName?: boolean;
}

export type MonthKind = 'normal' | 'crisis' | 'boon' | 'milestone' | 'indoor' | 'indoor-gold';

export interface MonthRecord {
  ageMonths: number;
  year: number;
  month: number;
  phase: 'stray' | 'indoor';
  mood: number;
  health: number;
  kind: MonthKind;
  note: string;
}

/* ------------------------------------------------------------------ */
/* 养成进度                                                            */
/* ------------------------------------------------------------------ */

export interface AdoptionStepRecord {
  step: number;
  chose: string;
  text: string;
}

export interface AdoptionProgress {
  /** 1–3 */
  step: number;
  /** 心跳信任点数 */
  hearts: number;
  candidateNames: string[];
  steps: AdoptionStepRecord[];
}

export interface IndoorChapterRecord {
  chapter: number;
  scene?: number;
  title: string;
  text: string;
}

export interface IndoorOutcomeFeedback {
  title: string;
  text: string;
  footnote: string;
  bondDelta: number;
}

export interface IndoorProgress {
  /** 1–5 */
  chapter: number;
  /** 本章内当前子幕索引（0-based，兼容旧存档默认 0） */
  sceneIndex?: number;
  homeBond: number;
  trueName: string;
  log: IndoorChapterRecord[];
  /** 每章/幕已选择的选项 */
  lastChoice: string | null;
  /** 上一幕选择后的回响文案 */
  lastOutcome?: IndoorOutcomeFeedback | null;
  reAbandonRisk: number;
}

/* ------------------------------------------------------------------ */
/* 死亡与结局                                                          */
/* ------------------------------------------------------------------ */

export type EndingType =
  | 'indoor-natural'
  | 'stray-natural'
  | 'stray-accident'
  | 're-abandoned'
  | 'reunited-home'
  | 'sanctuary-natural';

export interface DeathRecord {
  cause: string;
  endingType: EndingType;
  ageMonths: number;
  epitaph: string;
  /** 16 型生命纹理之一 */
  texture: string;
  hex: string;
}

/* ------------------------------------------------------------------ */
/* 主状态                                                              */
/* ------------------------------------------------------------------ */

export type GamePhase =
  | 'landing'
  | 'custom-setup'
  | 'birth-card'
  | 'stray'
  | 'event'
  | 'milestone'
  | 'adoption'
  | 'indoor'
  | 'final-day'
  | 'slideshow'
  | 'archive';

export interface GameFlags {
  neutered: boolean;
  injured: boolean;
  sick: boolean;
  hasFadedCollar: boolean;
  adoptedOnce: boolean;
  reAbandoned: boolean;
  escapedAdoption: boolean;
  /** 挺过春节空城 */
  springFestivalSurvived: boolean;
  /** 在严寒/寒冷省份度过冬季 */
  survivedSevereWinter: boolean;
  /** 跨省货车迁徙成功 */
  truckMigrated: boolean;
  /** 从寒冷气候带迁往温暖气候带 */
  movedSouth: boolean;
  /** 语言理解力被锁定为 Lv.3（二次弃养保留真名与理解力） */
  languageLocked: boolean;
  /** 走完全部 5 章家养 */
  finishedIndoor: boolean;
  /** 照片被传上互联网，成了小有名气的街头网红 */
  internetFamous: boolean;
  /** V3.1：低适应性精品宠在街头熬过 12 个月完成脱娇野化 */
  wildHardened?: boolean;
  /** V3.1：完整熬过至少一个盛夏三伏（7–8 月） */
  summerSurvived?: boolean;
  /** V3.1：边牧在 10 月龄前同时达成熟悉度 >= 75 与听懂人话 Lv.3 */
  borderPolyglot?: boolean;
  /** V3.2：经历城中村拆迁清场并成功迁徙存活 */
  demolitionSurvived?: boolean;
  /** V3.2：在医院/养老院后院成为病房守望者 */
  hospitalCompanion?: boolean;
  /** V3.2：在城市公园以群居习性建立长期群伴互助 */
  parkColonyBonded?: boolean;
  /** V3.2：识破寒冬热车引擎盖陷阱 */
  garageEngineDodged?: boolean;
  /** V3.2：在地下车库平安熬过冬季且未触车底事故 */
  garageWinterSurvived?: boolean;
  /** V3.2：经由客运枢纽触发跨省迁徙 */
  hubMigrated?: boolean;
  /** V3.2：在古寺长住身份下度过完整四季 */
  templeFourSeasons?: boolean;
  /** V3.3：在高警戒收容清查中成功脱身逃离 */
  impoundEscaped?: boolean;
  /** V3.3：萨摩耶在雨泥中脏成泥球留痕 */
  samoyedMuddy?: boolean;
}

export interface LogEntry {
  id: string;
  ageMonths: number;
  year: number;
  month: number;
  text: string;
  kind: 'action' | 'event' | 'warning' | 'system' | 'indoor';
}

export interface GameState {
  id: string;
  seed: number;
  phase: GamePhase;
  species: Species;
  breedId: string;
  provinceCode: string;
  city: string;
  urban: UrbanTier;
  origin: OriginBackground;
  sex: 'male' | 'female';
  ageMonths: number;
  year: number;
  month: number;
  stats: CoreStats;
  flags: GameFlags;
  shelterLevel: 0 | 1 | 2;
  lifeRole: LifeRole;
  names: NameEntry[];
  months: MonthRecord[];
  litter: SiblingState[];
  pendingEventId: string | null;
  /** 当前事件的选择结果待展示 */
  lastOutcome: { text: string; footnote: string; effects: string[] } | null;
  milestoneText: string | null;
  adoption: AdoptionProgress | null;
  indoor: IndoorProgress | null;
  finalDayChosen: string[];
  death: DeathRecord | null;
  truename: string | null;
  log: LogEntry[];
  usedOnceEvents: string[];
  /** 本地祖先爪印加成剩余次数 */
  legacyBoonsLeft: number;
  /** 本局可用的前世爪印（同城优先，其次同气候带） */
  legacyEcho: {
    name: string;
    boonType: 'warm-shelter' | 'feeding-spot' | 'danger-warning';
    city: string;
    provinceCode: string;
  } | null;
  /** 二次弃养发生时的月龄 */
  reAbandonedAtMonth: number | null;
  /** 月份收益快照，用于生命网格与走马灯 */
  lastActionId: string | null;
  /** 当前时段：白天轻结算后切到夜晚，夜晚结算后推进月份并回到白天 */
  timeOfDay: TimeOfDay;
  /** 本月白天行动的轻结算回响，仅夜晚界面展示一行 */
  dayActionNote: string | null;
  /** 当前微领地 */
  territory: TerritoryId;
  /** 领地熟悉度 0–100 */
  territoryFamiliarity: number;
  /** 社交习性光谱 -100..+100 */
  socialScore: number;
  /** 收养概率事件累积修正 -0.18..+0.20 */
  adoptionModifier: number;
  /** 36 月龄冻结的收养概率上限（null 表示尚未到达 36 月龄） */
  adoptionCeilingAt36: number | null;
  /** 白天「探路迁移」展开的同城相邻领地候选；非 null 时行动网格暂停 */
  migrationOptions: TerritoryId[] | null;
  /** 地点/人物偶遇计数，例如 'river-angler': 3 */
  encounterCounts: Record<string, number>;
  /** 领地绑定持续状态：同城搬家保留（挂起），跨省迁徙清空 */
  territoryPerks: Partial<Record<TerritoryId, TerritoryPerkId[]>>;
  /** 最近触发的 2 条事件 ID，用于抑制同一事件连续刷屏 */
  recentEventIds: string[];
  /** 白天非迁徙行动后挂起的内嵌微抉择；非 null 时在 StrayView 行动区上方渲染微抉择卡片 */
  pendingMicroEventId: string | null;
  /** 白天行动 + 微反馈/微抉择产生的可读微变动摘要，夜晚推进月份后清空 */
  dayActionEffects: string[];
  /** V2.3：当前正在同领地短暂结伴的同窝 ID */
  companionSiblingId: string | null;
  /** V2.3：结伴剩余月数（3–6），归零触发温柔散场 */
  companionMonthsLeft: number;
  /** V2.3：当前待结算同窝事件的焦点同窝 ID，结算后重置为 null */
  activeSiblingId: string | null;
  /** V3 图鉴与生涯追踪：本局踏足过的领地集合 */
  visitedTerritories?: TerritoryId[];
  /** V3 图鉴与生涯追踪：本局达到过的最高领地熟悉度 */
  maxFamiliarity?: number;
  /** V3 图鉴与生涯追踪：本局解锁过的领地持续状态 */
  unlockedPerkIds?: TerritoryPerkId[];
}

/* ------------------------------------------------------------------ */
/* 跨局与档案                                                          */
/* ------------------------------------------------------------------ */

export interface LegacyEcho {
  id: string;
  provinceCode: string;
  city: string;
  climateZone: ClimateZone;
  species: Species;
  displayName: string;
  survivedMonths: number;
  endingType: EndingType;
  boonType: 'warm-shelter' | 'feeding-spot' | 'danger-warning';
  epitaph: string;
}

export interface LifeArchive {
  id: string;
  breedId: string;
  breedName: string;
  species: Species;
  provinceName: string;
  city: string;
  urban: UrbanTier;
  bornAt: string;
  diedAt: string;
  survivedMonths: number;
  avgWildLifeMonths: number;
  endingType: EndingType;
  cause: string;
  names: NameEntry[];
  months: MonthRecord[];
  siblings: SiblingState[];
  challenges: string[];
  texture: string;
  hex: string;
  trueName: string | null;
  epitaph: string;
  highlights: string[];
  /** V3 图鉴与生涯追踪（向后兼容旧档案） */
  visitedTerritories?: TerritoryId[];
  maxFamiliarity?: number;
  unlockedPerks?: TerritoryPerkId[];
  newCodexIds?: string[];
  newAchievementIds?: string[];
  /** V3.1 出身与适应性成长留痕（向后兼容旧档案） */
  origin?: OriginBackground;
  wildHardened?: boolean;
  summerSurvived?: boolean;
  /** V3.2 领地生态轨迹留痕（向后兼容旧档案） */
  demolitionSurvived?: boolean;
  hospitalCompanion?: boolean;
  parkColonyBonded?: boolean;
  garageEngineDodged?: boolean;
  garageWinterSurvived?: boolean;
  hubMigrated?: boolean;
  templeResident?: boolean;
  /** V3.3 收官留痕（向后兼容旧档案） */
  impoundEscaped?: boolean;
  samoyedMuddy?: boolean;
}

export interface ChallengeDefinition {
  id: string;
  name: string;
  description: string;
  hint: string;
  /** 像素徽章图案 key */
  glyph: string;
}

export interface ChallengeState {
  unlocked: boolean;
  unlockedAt: string | null;
}

export type ChallengeMap = Record<string, ChallengeState>;

/* ------------------------------------------------------------------ */
/* 行动与回合                                                          */
/* ------------------------------------------------------------------ */

export type ActionId =
  | 'scavenge'
  | 'beg'
  | 'build-shelter'
  | 'patrol'
  | 'rest'
  | 'follow-human';

export interface ActionDefinition {
  id: ActionId;
  name: string;
  glyph: string;
  description: string;
  /** 夜晚语义文案，白天沿用 name / description */
  nightName?: string;
  nightDescription?: string;
  /** 解锁条件说明 */
  lockedHint?: string;
  requiresTrust?: number;
}

export interface ActionResolution {
  state: GameState;
  logs: string[];
  /** 是否触发死亡 */
  died: boolean;
}

export interface EventResolution {
  state: GameState;
  outcome: string;
  footnote: string;
  died: boolean;
  triggeredAdoption: boolean;
}

export interface TurnPreview {
  warnings: CalendarWarning[];
  season: 'spring' | 'summer' | 'autumn' | 'winter';
  ageLabel: string;
}

/* ------------------------------------------------------------------ */
/* 生命纹理（16 型）                                                    */
/* ------------------------------------------------------------------ */

export interface LifeTexture {
  id: string;
  name: string;
  description: string;
  hex: string;
}

/* ------------------------------------------------------------------ */
/* V3 图鉴、成就与生涯回顾                                               */
/* ------------------------------------------------------------------ */

export type CodexCategory = 'breed' | 'territory' | 'ending' | 'milestone' | 'badge';
export type CodexRarity = 'common' | 'uncommon' | 'rare';

export interface CodexEntryDefinition {
  id: string;
  category: CodexCategory;
  refId: string;
  title: string;
  subtitle: string;
  description: string;
  unlockHint: string;
  footnote?: string;
  rarity: CodexRarity;
  glyph: string;
  sortOrder: number;
}

export interface CodexEntryState {
  unlocked: boolean;
  unlockedAt: string | null;
  count: number;
  firstRunId?: string | null;
  bestMonths?: number;
  maxFamiliarity?: number;
}

export type CodexProgressMap = Record<string, CodexEntryState>;

export interface CodexStore {
  version: 1;
  entries: CodexProgressMap;
  seenRunIds: string[];
}

export type AchievementGroup = 'witness' | 'career';

export interface AchievementDefinition {
  id: string;
  group: AchievementGroup;
  name: string;
  description: string;
  hint: string;
  glyph: string;
  rarity: CodexRarity;
}

export interface AchievementState extends ChallengeState {
  firstRunId?: string | null;
}

export type AchievementMap = Record<string, AchievementState>;

export interface AchievementStore {
  version: 1;
  entries: AchievementMap;
}

export interface MigrationResult {
  codex: CodexProgressMap;
  achievements: AchievementMap;
  syncedChallenges: ChallengeMap;
  seenRunIds: string[];
  migratedCount: number;
}

export interface CareerStats {
  totalLives: number;
  catLives: number;
  dogLives: number;
  totalMonthsLived: number;
  longestMonths: number;
  longestLifeName: string | null;
  totalNamesCount: number;
  uniqueNamesCount: number;
  totalSiblingsWitnessed: number;
  siblingsAlteredCount: number;
  adoptedLivesCount: number;
  endingCounts: Record<EndingType, number>;
}

export interface CategoryProgress {
  category: CodexCategory;
  total: number;
  unlocked: number;
  percent: number;
}

export interface CodexSummary {
  total: number;
  unlocked: number;
  percent: number;
  byCategory: Record<CodexCategory, CategoryProgress>;
}

export interface RunCareerDelta {
  newCodexIds: string[];
  newAchievementIds: string[];
  codexSummary: CodexSummary;
  achievementsUnlocked: number;
  achievementsTotal: number;
}
