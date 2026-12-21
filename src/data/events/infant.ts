import type { GameEvent } from '../../types';

/** 幼年（0–10 月龄）事件：建立对世界的第一印象 */
export const INFANT_EVENTS: GameEvent[] = [
  {
    id: 'ev-infant-open-eyes',
    category: 'infant',
    title: '第一场雨',
    body:
      '眼睛刚能对焦，水就从天上砸下来。纸箱的角已经软了，母亲用身体堵住破口，你能听见她胸腔里{{human:心跳|轰隆轰隆的闷响}}。',
    footnote: '幼崽出生后约 7–14 天睁眼。雨季的纸箱、管道与空调外机夹层，是最常见的「产房」。',
    choices: [
      {
        id: 'curl',
        label: '往母亲怀里再钻深一点',
        outcome: '你把自己塞进最暖的那块毛里，雨声变成很远的事。',
        effects: { mood: 6, energy: 4 },
      },
      {
        id: 'explore',
        label: '试着往箱口爬',
        outcome: '你把鼻子伸出箱口，一滴雨正中鼻尖，世界又冷又大。',
        effects: { energy: -3, mood: -2, health: -2 },
      },
    ],
    weight: 10,
    conditions: { maxAgeMonths: 3 },
    oncePerLife: true,
  },
  {
    id: 'ev-infant-sibling-push',
    category: 'infant',
    title: '抢奶',
    body:
      '同窝的四只挤成一团。最壮的那只总把你顶开，你听见{{human:母亲的低吼|胸腔里的警告}}。',
    footnote: '同窝竞争会直接影响幼崽成活率， weakest 个体常在断奶前掉队。',
    choices: [
      {
        id: 'push-back',
        label: '顶回去，抢回位置',
        outcome: '你用尽力气挤进去，抢到一口温热的。老大的耳朵被你咬出一个小缺口。',
        effects: { hunger: 8, energy: -4 },
      },
      {
        id: 'wait',
        label: '退到一边等它们吃完',
        outcome: '你等到最后，只剩一点点，但没挨打。',
        effects: { hunger: 3, mood: -3 },
      },
    ],
    weight: 8,
    conditions: { maxAgeMonths: 2 },
    oncePerLife: true,
  },
  {
    id: 'ev-infant-first-human',
    category: 'infant',
    title: '蹲下来的巨大影子',
    body:
      '一个{{human:人|会走路的影子}}蹲下来，影子把你们全罩住。空气里有{{human:火腿肠|咸香的软东西}}的味道。',
    footnote: '早期与人接触会显著影响幼崽的亲人度；这也是「社会化窗口期」的关键几周。',
    choices: [
      {
        id: 'sniff',
        label: '探出鼻子闻一闻',
        outcome: '你碰到一根温热的手指，它没有伤害你，还留下半根火腿肠。',
        effects: { hunger: 6, trust: 8, mood: 5 },
      },
      {
        id: 'hiss',
        label: '压低身体，哈气',
        outcome: '影子停了一下，把东西放在地上就走了。你等到它完全消失才敢过去。',
        effects: { hunger: 4, trust: -2, mood: -1 },
      },
      {
        id: 'hide',
        label: '缩进最深的缝里',
        outcome: '你什么也没得到，但确定了自己是安全的。',
        effects: { trust: -4, mood: -2 },
      },
    ],
    weight: 10,
    conditions: { maxAgeMonths: 4 },
    oncePerLife: true,
  },
  {
    id: 'ev-infant-fleas',
    category: 'infant',
    title: '甩不掉的小东西',
    body: '有什么在毛里爬，痒得你整夜打转。你听见自己{{human:抓挠|沙沙沙}}的声音。',
    footnote: '跳蚤与蜱虫是流浪幼崽最常见的寄生虫问题，可引发贫血与皮肤感染。',
    choices: [
      {
        id: 'scratch',
        label: '拼命抓挠、打滚',
        outcome: '你在土里滚了很久，痒暂时被压下去了，皮肤却擦破了。',
        effects: { health: -4, energy: -5, mood: 2 },
      },
      {
        id: 'dust',
        label: '钻进干燥的灰土里',
        outcome: '灰土裹住毛，痒轻了一点。你脏得像块抹布，但睡着了一会儿。',
        effects: { health: -1, mood: 3 },
      },
    ],
    weight: 7,
    conditions: { maxAgeMonths: 8 },
    oncePerLife: true,
  },
  {
    id: 'ev-infant-cold-floor',
    category: 'infant',
    title: '水泥地的温度',
    body:
      '地面凉得像铁。你换了三个角落，最后蜷进一辆{{human:电动车|蹲着的铁壳子}}的挡风被后面。',
    footnote: '电动车挡风被、地下室台阶与管道井，是城市流浪动物冬季最常见的临时避难点。',
    choices: [
      {
        id: 'stay',
        label: '就睡在这里',
        outcome: '挡风被挡住一点风，你睡到天快亮，被早起的车主赶走。',
        effects: { energy: 10, mood: 2 },
      },
      {
        id: 'move',
        label: '继续找更暖的地方',
        outcome: '你找到一处暖气管道井，手忙脚乱地钻进去，天亮也没人发现。',
        effects: { energy: 5, shelterLevel: 1, mood: 6 },
      },
    ],
    weight: 8,
    conditions: { maxAgeMonths: 6 },
    oncePerLife: true,
  },
  {
    id: 'ev-infant-traffic-noise',
    category: 'infant',
    title: '第一次听见车',
    body:
      '一阵{{human:汽车鸣笛|尖锐的长吼}}贴着耳朵过去，风把你推得站不稳。母亲叼着你的后颈往回拖。',
    footnote: '城市道路是流浪动物非自然死亡的首要来源之一；幼崽通常从母亲处习得避车行为。',
    choices: [
      {
        id: 'learn',
        label: '记住这个声音和那条线',
        outcome: '你学会了：会发光、会吼的东西，不能靠近。',
        effects: { mood: -3, trust: 0, health: 0, energy: 0 },
      },
      {
        id: 'bolt',
        label: '拼命往反方向跑',
        outcome: '你跑进一条没去过的巷子，迷路了半天才找回去。',
        effects: { energy: -8, mood: -4 },
      },
    ],
    weight: 6,
    conditions: { maxAgeMonths: 6 },
    oncePerLife: true,
  },
  {
    id: 'ev-infant-dumpster-smell',
    category: 'infant',
    title: '垃圾站的气味',
    body:
      '铁皮桶里有一层酸掉的{{human:剩饭|闷热的软泥}}。你刚探进头，一只大的影子就从桶后站起来。',
    footnote: '垃圾收运点既是食源，也是领地冲突与病原聚集地，夜间更为活跃。',
    choices: [
      {
        id: 'eat-fast',
        label: '抢一口就跑',
        outcome: '你叼到一块带油的饭，跑到墙后吃完，没有被追上。',
        effects: { hunger: 9, energy: -4 },
      },
      {
        id: 'retreat',
        label: '悄悄退开',
        outcome: '你退到远处看着它吃完，才敢回来舔桶底。',
        effects: { hunger: 3, mood: -3 },
      },
      {
        id: 'stand',
        label: '压低身体，弓起背',
        outcome: '大的影子打量你一会儿，让开了半步。你第一次知道自己也能争。',
        effects: { hunger: 6, health: -3, mood: 4 },
        risk: { chance: 0.25, healthLoss: 8, message: '它突然扑过来，在你肩上留下一道口子。', injury: true },
      },
    ],
    weight: 9,
    conditions: { maxAgeMonths: 8 },
    oncePerLife: true,
  },
  {
    id: 'ev-infant-child-grab',
    category: 'infant',
    title: '抓你的小孩',
    body:
      '一个{{human:小孩|只会尖叫的小人}}把你从纸箱里抱起来，抱得太紧。旁边的大人举着{{human:手机|会反光的方块}}。',
    footnote: '儿童与流浪动物的接触常缺乏分寸，被抓伤后动物往往承担「被处理」的后果。',
    choices: [
      {
        id: 'struggle',
        label: '挣扎、抓一下',
        outcome: '小孩松手尖叫，你落地就跑，小腿在台阶上磕破了。',
        effects: { health: -5, trust: -6, energy: -5, mood: -4 },
      },
      {
        id: 'freeze',
        label: '僵住不动，让他抱',
        outcome: '他抱了一会儿就腻了，把你放下。你获得了短暂的温饱与长久的警惕。',
        effects: { trust: 3, mood: -2, hunger: 3 },
      },
    ],
    weight: 7,
    conditions: { maxAgeMonths: 10 },
    oncePerLife: true,
  },
  {
    id: 'ev-infant-food-poison',
    category: 'infant',
    title: '香得不正常的香肠',
    body:
      '一段{{human:香肠|红得发亮的东西}}躺在墙根，香得发甜。母亲从不让你们碰这种味道。',
    footnote: '毒饵常以火腿肠、肉块为载体投放，误食后中毒症状出现得极快。',
    choices: [
      {
        id: 'eat',
        label: '先吃了再说',
        outcome: '你吃到一半，胃里翻起一阵尖锐的疼，吐了很久。',
        effects: { hunger: 6, health: -14, sick: true, mood: -8 },
        risk: { chance: 0.12, healthLoss: 30, message: '毒性发作，你抽搐着滚进排水沟，差点没爬起来。' },
      },
      {
        id: 'leave',
        label: '听母亲的话，绕开',
        outcome: '你绕了很远，饿着，但活着。第二天那里躺着一只不动的同类。',
        effects: { hunger: -5, mood: -5 },
      },
    ],
    weight: 6,
    conditions: { maxAgeMonths: 12 },
  },
  {
    id: 'ev-infant-rain-puddle',
    category: 'infant',
    title: '积水与倒影',
    body: '水洼里有一只和你一样湿的小东西，你伸出爪子，它就碎了。',
    footnote: '城市硬化地面排水不畅，短时强降雨即可形成对幼崽致命的积水。',
    choices: [
      {
        id: 'drink',
        label: '低头喝水',
        outcome: '水有铁锈味，但解了渴，也压住了一点饿。',
        effects: { hunger: 3, health: -2 },
      },
      {
        id: 'play',
        label: '拍水玩一会儿',
        outcome: '你玩得满身是水，被风一吹，冷得直发抖。',
        effects: { mood: 5, health: -4, energy: -3 },
      },
    ],
    weight: 5,
    conditions: { maxAgeMonths: 8 },
  },
  {
    id: 'ev-infant-kick',
    category: 'infant',
    title: '被踢了一脚',
    body:
      '你只是想靠近那双{{human:皮鞋|黑亮的硬壳}}，它突然抬起来。世界翻了个面。',
    footnote: '对流浪动物的驱赶常发生在楼道、店门口与公共座椅附近，幼崽受伤后极难自愈。',
    choices: [
      {
        id: 'run',
        label: '爬起来就跑',
        outcome: '你躲进车底，疼得直喘，一直等到天黑。',
        effects: { health: -8, mood: -8, energy: -5, trust: -5 },
      },
      {
        id: 'stay-down',
        label: '趴低，不动',
        outcome: '对方骂了一句就走了。你肋下疼了整整两天。',
        effects: { health: -5, mood: -5, trust: -8 },
      },
    ],
    weight: 6,
    conditions: { maxAgeMonths: 12 },
  },
  {
    id: 'ev-infant-first-name',
    category: 'infant',
    title: '第一次被叫',
    body:
      '有人朝你招手，嘴里发出一个重复的{{human:名字|好听的音节}}。你听不懂，但那声音是朝你来的。',
    footnote: '「咪咪」「大黄」这类通用称呼，是许多流浪动物一生中唯一被使用过的名字。',
    choices: [
      {
        id: 'respond',
        label: '走过去，蹭一下',
        outcome: '她笑了，蹲下来给你倒了半碗水泡饭，又把这个音节说了一遍。',
        effects: { hunger: 8, trust: 10, mood: 6, gainName: { name: '咪咪', giver: '巷口的阿姨' } },
      },
      {
        id: 'watch',
        label: '保持距离，看着她',
        outcome: '她把饭放下就走了。你等她走远才过去，记住了那个音节的形状。',
        effects: { hunger: 5, trust: 3, gainName: { name: '咪咪', giver: '巷口的阿姨' } },
      },
    ],
    weight: 9,
    conditions: { maxAgeMonths: 10 },
    oncePerLife: true,
  },
  {
    id: 'ev-infant-mother-gone',
    category: 'infant',
    title: '母亲没有回来',
    body:
      '你已经等了两次日落。窝里只剩你们几只，{{human:母亲的气味|熟悉的那团暖}}正在一点点变淡。',
    footnote: '城市流浪幼崽断奶前后的死亡率最高；母兽常因车祸、投毒或转移而不再返回。',
    choices: [
      {
        id: 'wait',
        label: '继续等',
        outcome: '你又等了一夜。天亮时，你饿得站不稳，但记住了这个窝。',
        effects: { hunger: -10, energy: -6, mood: -8 },
      },
      {
        id: 'lead',
        label: '带着同窝往有味道的地方走',
        outcome: '你们跌跌撞撞走进一条有饭味的巷子，活下来了。',
        effects: { hunger: 6, energy: -10, trust: 3, mood: -3 },
      },
    ],
    weight: 8,
    conditions: { minAgeMonths: 3, maxAgeMonths: 8 },
    oncePerLife: true,
  },
  {
    id: 'ev-infant-first-snow',
    category: 'infant',
    title: '第一次见到白色的东西',
    body:
      '天上落下来的东西是凉的，落在鼻尖就没了。整条巷子慢慢变成{{human:雪|一层会发光的白}}，也慢慢没有味道了。',
    footnote: '初雪会暂时抹去气味标记，让幼崽更容易迷路，也是失温风险骤升的节点。',
    choices: [
      {
        id: 'den',
        label: '回到熟悉的窝里',
        outcome: '你凭着记忆摸回去，蜷在兄弟姐妹中间，熬过了第一夜。',
        effects: { energy: 6, mood: 2 },
      },
      {
        id: 'wander',
        label: '在雪里走走看',
        outcome: '你走出很远，回头看时，脚印已经快被盖住了。',
        effects: { energy: -8, mood: 4, health: -4 },
      },
    ],
    weight: 6,
    conditions: { minAgeMonths: 3, maxAgeMonths: 14, climateZones: ['severe-cold', 'cold-temperate', 'arid'] },
    oncePerLife: true,
  },
];
