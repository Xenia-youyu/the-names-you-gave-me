import type {
  SiblingFateType,
  SiblingMilestone,
  SiblingState,
  SiblingTemperament,
  Species,
  TerritoryId,
} from '../types';
import { adjacentTerritories } from './territories';
import { pickWeighted, randInt, type Rng } from '../engine/rng';

/* ------------------------------------------------------------------ */
/* 外貌特征池：每窝 3 只无放回抽样，绝不重样                              */
/* ------------------------------------------------------------------ */

/** 猫专属特征池（12 个，逐字手写） */
export const CAT_MARKS: string[] = [
  '白袜子的老大',
  '耳尖带小缺口的老二',
  '尾巴折成小钩的那只',
  '鼻梁沾着一滴墨的老大',
  '胸口一撮白毛的老二',
  '最爱挤在纸箱底的小家伙',
  '额头有道歪M纹的老大',
  '右后爪一截雪白的老二',
  '嗓门总比身板大的老三',
  '毛色最浅总慢半拍的那只',
  '眼角拖着长眼线的老大',
  '下巴黑了一小块的小家伙',
];

/** 狗专属特征池（12 个，逐字手写） */
export const DOG_MARKS: string[] = [
  '眉心带两点黄毛的老大',
  '一只耳朵总立不起来的老二',
  '尾巴尖沾了点白的小家伙',
  '四只脚像踩了白霜的老大',
  '嘴筒子乌黑的老二',
  '步子总慢半拍的小家伙',
  '胸口挂着一抹白月牙的老大',
  '爱往人裤脚钻的老二',
  '背上一条深色脊线的小家伙',
  '脑门最宽总抢先吃的老大',
  '左前爪带着浅色斑的老二',
  '个头最小却爱汪一声的小家伙',
];

/* ------------------------------------------------------------------ */
/* 性格                                                                 */
/* ------------------------------------------------------------------ */

export const TEMPERAMENT_META: Record<
  SiblingTemperament,
  { label: string; hint: string }
> = {
  bold: { label: '胆大抢食', hint: '总是第一个探出纸箱头' },
  clingy: { label: '黏人亲近', hint: '听见脚步声就忍不住往前凑' },
  wary: { label: '孤僻警觉', hint: '有一点风吹草动就先缩回暗处' },
  fragile: { label: '瘦弱慢半拍', hint: '吃奶和走路都总比大家晚一步' },
};

/** 旧档兼容时的性格轮转顺序 */
export const TEMPERAMENT_ORDER: SiblingTemperament[] = ['bold', 'clingy', 'wary', 'fragile'];

export const RELATION_LABEL: Record<string, string> = {
  unseen: '未再见',
  scented: '闻过气味',
  reunited: '重逢过',
  companion: '正在作伴',
  parted: '气息渐远',
  altered: '命运曾因你改写',
};

/* ------------------------------------------------------------------ */
/* 6 月龄感官线索：不出现领地直白名称，只留气味与方向                     */
/* ------------------------------------------------------------------ */

export const SCENT_CLUES: Record<TerritoryId, string> = {
  'wet-market':
    '风里偶尔飘来鱼腥和冰水冲地的味道，它大概顺着那股味走了。',
  campus: '顺着下课铃声和梧桐叶的方向，有人见过一只和它很像的影子。',
  'riverbank-bridge': '潮湿的水腥气里留过它的爪印，它往河岸桥影那边去了。',
  'old-compound': '老楼暖气管与炒菜油烟那头，曾传来过一点熟悉气味。',
  'commercial-street': '亮着白灯的玻璃门廊那边，有人说它常在夜里蹲守。',
  'industrial-yard': '风带着机油和铁皮棚的味道吹过来，它大概落脚在城郊厂子边。',
  'town-alley': '清晨油条锅和煤炉烟火那条旧巷里，留下过它的气味。',
  'rural-field': '土灶柴烟和菜畦泥土的方向，风把它的气息带得很远。',
  'city-park': '湖边潮湿的青草与晨练收音机那头，曾有同类闻到过它的影子。',
  'urban-village': '握手楼窄巷和大排档辣油烟里，还沾着它跑过时的气息。',
  'hospital-yard': '淡淡的消毒水和晒暖石凳那头，有人说见过一只安静的同类。',
  'temple-hill': '山脚松针与檀香飘下来的院墙边，风里留过它的一点奶窝气味。',
  'transit-hub': '拉杆箱滚过的地下通道暖风口附近，它曾顺着人潮短暂停留过。',
  'underground-garage': '凉滑地坪和车库斜坡门岗那头，留着它蜷缩避雨的爪印。',
};

/* ------------------------------------------------------------------ */
/* 断讯暗记：早逝 / 走失之后的第一条克制记录（不剧透死因）                */
/* ------------------------------------------------------------------ */

export const FADED_MARKS: string[] = [
  '这座城的风里，好像再没带回过它的气味了。',
  '那个熟悉的路口静了很久，再没有重叠的爪印。',
  '墙根的老位置空了下来，冬天来的时候也没有再出现。',
  '有段时间总盼着巷口那点动静，后来就真的安静了。',
];

/* ------------------------------------------------------------------ */
/* 存活节点暗记池：同窝 3 只在同月龄档位无放回抽样，零撞句                */
/* ------------------------------------------------------------------ */

const ALIVE_NODE_POOLS: Record<number, string[]> = {
  12: [
    '有了一个固定睡觉的角落，谁也抢不走。',
    '在垃圾站和别的同类打过一架，赢了。',
    '被叫过一个名字，虽然没听懂。',
    '学会了在收摊前的十分钟里找到最厚的那块纸板。',
  ],
  18: [
    '身上多了一道旧伤，走路时看不太出来。',
    '成了某条巷子的常客，有人认得它。',
    '学会看人的脸色了，知道谁的手不该凑。',
    '在一个雨夜找到过一处整夜干燥的屋檐。',
  ],
  24: [
    '活过了一整年，膘长回来了一些。',
    '有了自己的巡街路线，雷打不动。',
    '冬天来之前囤好了三个能躲风的窝。',
    '见过太多新来的幼崽，开始学着让着它们。',
  ],
  36: [
    '三岁了，还在。这条街上不多见。',
    '成了别人口中「那只老住的」。',
    '胡须白了些，眼神还是那副模样。',
    '在同一个屋檐下度过了第三个冬天。',
  ],
};

/** 4 月龄幼年离窝暗记：按性格分轨（性格 4 选 3 不重复，池内各留 2 条） */
const AGE4_BY_TEMPERAMENT: Record<SiblingTemperament, string[]> = {
  bold: [
    '天不亮就第一个爬出纸箱，把巷子逛了个遍。',
    '抢在所有人前头啃完了那半块饼。',
  ],
  clingy: [
    '追着路人的鞋跟走了十几步，被轻轻挡了回来。',
    '总往人身边凑，挨了一记不重的水花也不改。',
  ],
  wary: [
    '一直缩在纸箱最里层，只在没人的时候出来。',
    '听见车轮声就先钻进墙缝，半天才肯露头。',
  ],
  fragile: [
    '走得最慢，但每次都跟上了队伍。',
    '吃奶总是最后一个，却把最瘦的劲儿留到了今天。',
  ],
};

/* ------------------------------------------------------------------ */
/* 时间线生成                                                           */
/* ------------------------------------------------------------------ */

const NODE_AGES = [4, 6, 12, 18, 24, 36];

const FATE_WEIGHTS: { id: SiblingFateType; weight: number }[] = [
  { id: 'indoor', weight: 26 },
  { id: 'stray', weight: 34 },
  { id: 'lost', weight: 18 },
  { id: 'dead', weight: 22 },
];

const FATE_TEXT: Record<SiblingFateType, string[]> = {
  indoor: [
    '在一场社区领养日被带走，此后有了固定的碗和名字。',
    '被楼下开店的夫妻收养，成了店里的活招牌。',
    '跟着一个学生回了老家，冬天再也不用睡水泥地。',
  ],
  stray: [
    '留在原来的街区，成了一个不算坏的流浪者。',
    '沿着铁路往南走了很远，再没有人见过它。',
    '熬过了几个冬天，最后成了那条街的常驻者。',
  ],
  lost: [
    '某天追着什么跑出去，就再也没有回来。',
    '被一辆白色的车带走，去向无人知晓。',
    '在一个暴雨夜里走散，之后再没有气味线索。',
  ],
  dead: [
    '在一个寒潮夜里没有醒来。',
    '在环城路上被车灯照住，来不及转身。',
    '误食了墙角的肉块，倒在离窝不远的地方。',
  ],
};

/** 从池里取一条未被 used 占用的文案；全占用时取池尾兜底 */
function dealText(pool: string[], used: string[], rng: Rng): string {
  const free = pool.filter((t) => !used.includes(t));
  const source = free.length > 0 ? free : pool;
  return source[randInt(rng, 0, source.length - 1)];
}

/** 无放回抽 n 个（部分 Fisher-Yates） */
function dealN<T>(pool: T[], n: number, rng: Rng): T[] {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randInt(rng, 0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}

interface SiblingSeed {
  mark: string;
  temperament: SiblingTemperament;
  territory: TerritoryId;
  fateType: SiblingFateType;
  fate: string;
  survivedMonths: number;
}

/** 生成单只同窝的 6 节点时间线：严格对照 survivedMonths，早逝后只留 1 条断讯 */
function buildTimeline(
  rng: Rng,
  seed: SiblingSeed,
  usedPerAge: Map<number, string[]>,
): SiblingMilestone[] {
  const milestones: SiblingMilestone[] = [];
  let fadedDone = false;
  for (const age of NODE_AGES) {
    const used = usedPerAge.get(age) ?? [];
    if (age <= seed.survivedMonths) {
      let text: string;
      let kind: SiblingMilestone['kind'];
      if (age === 6) {
        // 固定埋入落脚领地的模糊感官线索（领地互异 → 线索互异）
        text = SCENT_CLUES[seed.territory];
        kind = 'scent';
      } else if (age === 4) {
        text = dealText(AGE4_BY_TEMPERAMENT[seed.temperament], used, rng);
        kind = undefined;
      } else {
        text = dealText(ALIVE_NODE_POOLS[age], used, rng);
        kind = undefined;
      }
      used.push(text);
      usedPerAge.set(age, used);
      milestones.push({ ageMonths: age, text, revealed: false, kind });
    } else if (!fadedDone && (seed.fateType === 'dead' || seed.fateType === 'lost')) {
      // 早逝 / 走失后的第一个节点：1 条克制断讯，之后的节点全部裁掉
      const text = dealText(FADED_MARKS, used, rng);
      used.push(text);
      usedPerAge.set(age, used);
      milestones.push({ ageMonths: age, text, revealed: false, kind: 'faded' });
      fadedDone = true;
    }
    // 其余情况：不生成，时间线到此为止
  }
  return milestones;
}

/**
 * 生成一窝 3 只同窝：
 * - 外貌特征 3 选 3 无放回、性格 4 选 3 无放回；
 * - 落脚领地互不相同，且至少 1 只落在主角初始领地的相邻领地；
 * - 6 节点暗记（4/6/12/18/24/36 月龄）严格对照 survivedMonths，零撞句、不穿帮。
 */
export function buildLitter(
  rng: Rng,
  species: Species,
  breedId: string,
  playerTerritory: TerritoryId,
  startId: number,
): SiblingState[] {
  const markPool = species === 'cat' ? CAT_MARKS : DOG_MARKS;
  const marks = dealN(markPool, 3, rng);
  const temperaments = dealN(TEMPERAMENT_ORDER, 3, rng);

  // 领地：第一只落在相邻领地（方便循气味探路重逢），其余从剩余领地中无放回取
  const adjacent = adjacentTerritories(playerTerritory);
  const firstTerritory = adjacent[randInt(rng, 0, adjacent.length - 1)];
  const remaining = (Object.keys(SCENT_CLUES) as TerritoryId[]).filter(
    (t) => t !== playerTerritory && t !== firstTerritory,
  );
  const otherTerritories = dealN(remaining, 2, rng);
  const territories = [firstTerritory, otherTerritories[0], otherTerritories[1]];

  const usedPerAge = new Map<number, string[]>();
  return [0, 1, 2].map((i) => {
    const fateType = pickWeighted(FATE_WEIGHTS, rng).id;
    const fate = FATE_TEXT[fateType][randInt(rng, 0, FATE_TEXT[fateType].length - 1)];
    const survivedMonths =
      fateType === 'dead'
        ? randInt(rng, 3, 26)
        : fateType === 'lost'
          ? randInt(rng, 6, 60)
          : randInt(rng, 24, 150);
    const seed: SiblingSeed = {
      mark: marks[i],
      temperament: temperaments[i],
      territory: territories[i],
      fateType,
      fate,
      survivedMonths,
    };
    return {
      id: `sib-${startId}-${i}`,
      name: seed.mark,
      mark: seed.mark,
      species,
      breedId,
      temperament: seed.temperament,
      territory: seed.territory,
      relation: 'unseen' as const,
      fateType: seed.fateType,
      fate: seed.fate,
      survivedMonths: seed.survivedMonths,
      alteredByPlayer: false,
      alteredNote: null,
      milestones: buildTimeline(rng, seed, usedPerAge),
    };
  });
}

/**
 * 改命后补齐时间线：
 * - 移除未揭晓的断讯节点（命运已不再通往那里）；
 * - 在新 survivedMonths 范围内补齐缺失的存活节点（与同窝其他成员零撞句）；
 * - 已揭晓的历史记录绝不改写。
 */
export function backfillAlteredMilestones(
  litter: SiblingState[],
  siblingId: string,
  rng: Rng,
): SiblingMilestone[] {
  const sib = litter.find((s) => s.id === siblingId);
  if (!sib) return [];
  const usedPerAge = new Map<number, string[]>();
  for (const other of litter) {
    if (other.id === siblingId) continue;
    for (const m of other.milestones) {
      const used = usedPerAge.get(m.ageMonths) ?? [];
      used.push(m.text);
      usedPerAge.set(m.ageMonths, used);
    }
  }
  const kept = sib.milestones.filter((m) => !(m.kind === 'faded' && !m.revealed));
  const present = new Set(kept.map((m) => m.ageMonths));
  for (const age of [12, 18, 24, 36]) {
    if (age <= sib.survivedMonths && !present.has(age)) {
      const used = usedPerAge.get(age) ?? [];
      const text = dealText(ALIVE_NODE_POOLS[age], used, rng);
      used.push(text);
      usedPerAge.set(age, used);
      kept.push({
        ageMonths: age,
        text,
        revealed: false,
      });
    }
  }
  return kept.sort((a, b) => a.ageMonths - b.ageMonths);
}
