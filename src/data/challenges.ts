import type { ChallengeDefinition } from '../types';

/** 12 项「命运见证录」隐藏挑战徽章 */
export const CHALLENGES: ChallengeDefinition[] = [
  {
    id: 'spring-festival',
    name: '活过第一个春节',
    description: '挺过一次「春节空城」大考。',
    hint: '在 1–2 月的城/镇/高校里，靠提前囤满饱腹与稳窝熬过去。',
    glyph: 'spring',
  },
  {
    id: 'bare-winter',
    name: '赤裸过严冬',
    description: '用斯芬克斯无毛猫，在严寒或寒冷省份熬过整个冬天。',
    hint: '无毛猫的冬季掉血是别人的两倍，先找热源再谈明天。',
    glyph: 'snow',
  },
  {
    id: 'iron-ban-home',
    name: '铁腕下的归宿',
    description: '用超肩高大型犬或禁养烈性犬，在重点严管省份活过 2 岁，或找到归宿。',
    hint: '核心城区不是唯一的路，厂区与城郊也能给你一个屋檐。',
    glyph: 'shield',
  },
  {
    id: 'five-names',
    name: '人间五名',
    description: '一生在名字账本中集齐至少 5 个不同人类给予的名字。',
    hint: '「咪咪」「大黄」「小白」「汤圆」……每一个都是真的叫过你。',
    glyph: 'names',
  },
  {
    id: 'campus-cat',
    name: '大学编外生',
    description: '解锁并体验「高校编制猫」分支。',
    hint: '在高校密集的城区多巡视，会有人替你登记在册。',
    glyph: 'campus',
  },
  {
    id: 'factory-dog',
    name: '大厂红绳',
    description: '解锁并体验「厂区看门狗」分支。',
    hint: '狗在城郊老区的五金店、汽修厂附近最容易遇到红绳。',
    glyph: 'factory',
  },
  {
    id: 'street-boss',
    name: '整条街的王',
    description: '解锁并体验「片区老大」分支。',
    hint: '反复巡视扩地，直到这条街的气味都写上你的名字。',
    glyph: 'crown',
  },
  {
    id: 'southbound',
    name: '一路向南',
    description: '通过「跨省货车迁徙」，从寒冷省份来到温暖省份。',
    hint: '寒潮或整治月里，货车车厢缝隙是通往第二幕的门。',
    glyph: 'truck',
  },
  {
    id: 'through-iron-door',
    name: '跨越那扇铁门',
    description: '在航空箱 3 步试探中交付信任，并被收养定名。',
    hint: '第三步的「咔哒」声之后，发抖也可以是一种勇敢。',
    glyph: 'door',
  },
  {
    id: 'white-beard',
    name: '白须终老',
    description: '在家养阶段走完 5 章节，并完成「最后一天」告别仪式。',
    hint: '能安稳地老去，本身就是极小概率的幸运。',
    glyph: 'beard',
  },
  {
    id: 'old-collar',
    name: '带着旧项圈',
    description: '经历「二次弃养」重返街头后，依然顽强活过至少 6 个月。',
    hint: '褪色的项圈不会说话，但它记得那个名字。',
    glyph: 'collar',
  },
  {
    id: 'litter-glimmer',
    name: '同窝微光',
    description: '累计完成 5 段完整人生，见证至少 20 只幼崽的命运轨迹。',
    hint: '你记住的每一只，都让它们不算真的消失。',
    glyph: 'litter',
  },
];

export const CHALLENGE_MAP: Record<string, ChallengeDefinition> = Object.fromEntries(
  CHALLENGES.map((c) => [c.id, c]),
);
