import type {
  CalendarEffects,
  CalendarHazardType,
  CalendarWarning,
  ClimateZone,
  GameState,
  UrbanTier,
} from '../types';
import { getProvince } from '../data/regions';

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export function seasonOf(month: number): Season {
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

export function nextMonth(month: number): number {
  return month === 12 ? 1 : month + 1;
}

export function monthLabel(month: number): string {
  return `${month} 月`;
}

export function seasonLabel(season: Season): string {
  return { spring: '春', summer: '夏', autumn: '秋', winter: '冬' }[season];
}

export interface WarningContext {
  provinceCode: string;
  urban: UrbanTier;
  lifeRole: GameState['lifeRole'];
  seed: number;
  ageMonths: number;
}

const SEVERE_WINTER_ZONES: ClimateZone[] = ['severe-cold', 'cold-temperate', 'arid'];
const HOT_ZONES: ClimateZone[] = ['hot-summer-cold-winter', 'humid-subtropical'];

/** 专项整治月：每 8–12 个月一次，按种子确定性推导，便于复现与测试 */
export function isEnforcementSweepMonth(ctx: WarningContext, targetAgeMonths: number): boolean {
  const province = getProvince(ctx.provinceCode);
  if (province.cities.every((c) => c.regulationTier < 3)) return false;
  if (ctx.urban !== 'metro-core' && ctx.urban !== 'suburban-old') return false;
  const cycle = 8 + (ctx.seed % 5);
  const phase = (ctx.seed >>> 5) % cycle;
  return targetAgeMonths % cycle === phase;
}

function coldSeverity(zone: ClimateZone): number {
  switch (zone) {
    case 'severe-cold':
      return 1;
    case 'cold-temperate':
      return 0.78;
    case 'arid':
      return 0.7;
    case 'mild-plateau':
      return 0.45;
    default:
      return 0.3;
  }
}

export function computeWarnings(ctx: WarningContext, targetMonth: number, targetAgeMonths: number): CalendarWarning[] {
  const province = getProvince(ctx.provinceCode);
  const zone = province.climateZone;
  const warnings: CalendarWarning[] = [];

  // 春节空城
  if ((targetMonth === 1 || targetMonth === 2) && ctx.urban !== 'rural-village') {
    warnings.push({
      type: 'spring-festival',
      title: '春节空城',
      month: targetMonth,
      severity: targetMonth === 1 ? 0.95 : 0.7,
      sensory: '拖箱子的轮子声响成一片，整条巷子的灯正在一盏盏熄灭。',
      detail: '投喂与垃圾站食源骤降约 65%，必须在 12 月前囤满饱腹与稳窝。',
      effects: {
        foodMultiplier: 0.35,
        coldStress: 2,
        heatStress: 0,
        diseaseRisk: 0.04,
        enforcementMultiplier: 1.15,
        moodDelta: -4,
        note: '人流返乡，城市食源进入一年最低点。',
      },
    });
  }

  // 地域极端节气
  if (SEVERE_WINTER_ZONES.includes(zone) && (targetMonth === 12 || targetMonth === 1)) {
    const severity = coldSeverity(zone);
    warnings.push({
      type: 'extreme-cold',
      title: zone === 'severe-cold' ? '大寒暴雪' : '严寒寒潮',
      month: targetMonth,
      severity,
      sensory: '北风里夹着铁锈似的冷意，水面开始结出硬壳。',
      detail: '失温消耗大幅上升，无毛/短毛与幼老个体风险最高；提前寻觅避风窝可削减大半。',
      effects: {
        foodMultiplier: 0.75,
        coldStress: 9 * severity,
        heatStress: 0,
        diseaseRisk: 0.06,
        enforcementMultiplier: 0.8,
        moodDelta: -3,
        note: '严寒是流浪动物冬季最主要的自然死亡原因。',
      },
    });
  }

  if (HOT_ZONES.includes(zone) && (targetMonth === 7 || targetMonth === 8)) {
    warnings.push({
      type: 'extreme-heat',
      title: '三伏酷暑',
      month: targetMonth,
      severity: zone === 'humid-subtropical' ? 0.9 : 0.8,
      sensory: '柏油路软得能陷下爪子，舌头一直垂在外面。',
      detail: '中暑与脱水风险上升，正午地面温度远高于气温。',
      effects: {
        foodMultiplier: 0.8,
        coldStress: 0,
        heatStress: 7,
        diseaseRisk: 0.08,
        enforcementMultiplier: 0.9,
        moodDelta: -3,
        note: '高温时段应减少活动，寻找阴凉与稳定水源。',
      },
    });
  }

  if (HOT_ZONES.includes(zone) && (targetMonth === 3 || targetMonth === 4)) {
    warnings.push({
      type: 'plum-rain',
      title: '回南天 / 梅雨',
      month: targetMonth,
      severity: 0.65,
      sensory: '毛永远干不了，墙在渗水，连气味都发霉了。',
      detail: '皮肤病与呼吸道问题高发，窝点容易被积水倒灌。',
      effects: {
        foodMultiplier: 0.9,
        coldStress: 1,
        heatStress: 0,
        diseaseRisk: 0.14,
        enforcementMultiplier: 1,
        moodDelta: -3,
        note: '长期潮湿是皮肤病最直接的诱因。',
      },
    });
  }

  if (zone === 'humid-subtropical' && (targetMonth === 8 || targetMonth === 9)) {
    warnings.push({
      type: 'typhoon',
      title: '台风过境',
      month: targetMonth,
      severity: 0.85,
      sensory: '风把所有气味都刮走了，天是灰绿色的。',
      detail: '高空坠物与积水风险陡增，需提前进入地下或坚固遮蔽。',
      effects: {
        foodMultiplier: 0.6,
        coldStress: 1,
        heatStress: 0,
        diseaseRisk: 0.05,
        enforcementMultiplier: 0.6,
        moodDelta: -4,
        note: '台风期间应避免在广告牌、树下与临时搭建物附近停留。',
      },
    });
  }

  // 重点区专项整治月
  if (isEnforcementSweepMonth(ctx, targetAgeMonths)) {
    const maxTier = Math.max(...province.cities.map((c) => c.regulationTier));
    warnings.push({
      type: 'enforcement-sweep',
      title: '重点区专项整治月',
      month: targetMonth,
      severity: maxTier >= 4 ? 0.9 : 0.6,
      sensory: '电线杆贴了刺鼻的新纸，街角出现了陌生橡胶靴和消毒水的味道。',
      detail: '本月执法警戒增速翻倍，超肩高与禁养名录犬只极易遇到网捕。',
      effects: {
        foodMultiplier: 0.95,
        coldStress: 0,
        heatStress: 0,
        diseaseRisk: 0,
        enforcementMultiplier: 2,
        moodDelta: -6,
        note: '提前「隐蔽休养」压低警戒，或寻找厂区与跨省货车脱困。',
      },
    });
  }

  // 高校寒暑假断粮
  if (ctx.lifeRole === 'campus-cat' && (targetMonth === 1 || targetMonth === 2 || targetMonth === 7 || targetMonth === 8)) {
    warnings.push({
      type: 'campus-vacation',
      title: '高校寒暑假断粮',
      month: targetMonth,
      severity: 0.8,
      sensory: '背大书包的两脚兽越来越少，食堂门口的香飘味淡了下来。',
      detail: '校园猫平时躺赢的食源骤减，考验是否提前与门卫、留校生建立兜底。',
      effects: {
        foodMultiplier: 0.45,
        coldStress: 0,
        heatStress: 0,
        diseaseRisk: 0.03,
        enforcementMultiplier: 0.7,
        moodDelta: -3,
        note: '假期前建立备用投喂点，是校园猫最有效的自救。',
      },
    });
  }

  return warnings;
}

/** 合并多个大考的影响（食源相乘、消耗相加、风险取最大） */
export function combineHazardEffects(warnings: CalendarWarning[]): CalendarEffects {
  const base: CalendarEffects = {
    foodMultiplier: 1,
    coldStress: 0,
    heatStress: 0,
    diseaseRisk: 0,
    enforcementMultiplier: 1,
    moodDelta: 0,
    note: '',
  };
  for (const w of warnings) {
    base.foodMultiplier *= w.effects.foodMultiplier;
    base.coldStress += w.effects.coldStress;
    base.heatStress += w.effects.heatStress;
    base.diseaseRisk = Math.max(base.diseaseRisk, w.effects.diseaseRisk);
    base.enforcementMultiplier *= w.effects.enforcementMultiplier;
    base.moodDelta += w.effects.moodDelta;
  }
  base.foodMultiplier = Math.max(0.2, Math.min(1.6, base.foodMultiplier));
  base.enforcementMultiplier = Math.max(0.3, Math.min(4, base.enforcementMultiplier));
  base.note = warnings.map((w) => w.title).join(' · ');
  return base;
}

export function hazardTypesOf(warnings: CalendarWarning[]): CalendarHazardType[] {
  return warnings.map((w) => w.type);
}
