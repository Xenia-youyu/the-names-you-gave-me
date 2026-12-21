import type { GameEvent } from '../../types';

/**
 * 14 类微领地专属事件（每类 3 条，共 42 条，V3.2 扩展 +6 类）。
 * 全部逐条手写：具体的中国街头细节、感官失真标记与写实注脚。
 */
export const TERRITORY_EVENTS: GameEvent[] = [
  /* ---------------- 老小区墙根 ---------------- */
  {
    id: 'ev-terr-old-compound-pipe',
    category: 'territory',
    title: '单元门下的地下管道井',
    body:
      '井盖缺了一角，里面的暖气管道正往外渗着热气。你探头闻了闻，是{{human:铁锈和灰尘|一股又暖又涩的味}}。楼上有人在阳台上抖拖把，水珠落在你背上。',
    footnote: '老小区的地下管道层常年恒温，是北方城市流浪猫越冬最常见的藏身处，也常因检修突然被封死。',
    choices: [
      {
        id: 'slip-in',
        label: '钻进井盖缺口，在里面趴下',
        outcome: '管道壁是温的。你把整个身体贴上去，第一次觉得冬天没有那么长。',
        effects: { energy: 10, health: 4, mood: 5, shelterLevel: 1, familiarityDelta: 4 },
        risk: { chance: 0.12, healthLoss: 8, message: '你被卡在弯道里挣扎了很久，肩胛磨破了皮。', injury: true },
      },
      {
        id: 'wait-top',
        label: '趴在井盖上，只借那一点热',
        outcome: '热从铁盖传上来，你眯了一会儿。有人走过，脚步在你旁边停了一下，又走了。',
        effects: { energy: 5, mood: 2, enforcementHeat: 1 },
      },
    ],
    weight: 10,
    conditions: { territories: ['old-compound'], minAgeMonths: 4 },
  },
  {
    id: 'ev-terr-old-compound-notice',
    category: 'territory',
    title: '楼上飘落的投诉通知',
    body:
      '一张纸从四楼飘下来，贴在你常睡的花坛边。上面有密密麻麻的字，还有{{human:一张猫的照片|一个灰白的方框}}。第二天，物业的人拿着手电筒在楼下照来照去。',
    footnote: '社区投诉往往以「投喂导致聚集」为由推动清理，实际处理方式取决于物业与属地管理的态度，动物本身几乎无法影响结果。',
    choices: [
      {
        id: 'hide',
        label: '白天不再出现，等风头过去',
        outcome: '你在配电房后面躲了三天。第四天，花坛边的碗不见了，纸也不见了。',
        effects: { energy: -5, hunger: -8, enforcementHeat: -10, mood: -4 },
      },
      {
        id: 'move-corner',
        label: '把睡觉的地方挪到更里面的墙根',
        outcome: '你沿着墙根一路往后走，找到一处被垃圾桶挡住的死角。纸贴不到那里。',
        effects: { energy: -4, enforcementHeat: -4, familiarityDelta: -3, shelterLevel: 0 },
      },
      {
        id: 'stare',
        label: '就趴在纸旁边，看着他们',
        outcome: '手电筒的光扫过来，又移开了。有人说了句什么，语气不像要赶你。',
        effects: { enforcementHeat: 6, mood: 3, trust: 2 },
        risk: { chance: 0.18, healthLoss: 9, message: '一根长杆伸过来捅在你腰上，你尖叫着跑开了。' },
      },
    ],
    weight: 9,
    conditions: { territories: ['old-compound'], maxFamiliarity: 54 },
  },
  {
    id: 'ev-terr-old-compound-bowls',
    category: 'territory',
    title: '深夜喂猫群的塑料碗',
    body:
      '夜里十一点，三号楼下的墙根排开七个塑料碗，有一个碗底还压着{{human:一张便签|一片有字的白色薄片}}。阿姨提着水壶来回换水，嘴里念着每一只的名字——包括你。',
    footnote: '固定投喂点通常由一到两位居民长期维持，碗的数量与位置几乎固定；这也是社区猫群能被统计与绝育的基础。',
    choices: [
      {
        id: 'join-group',
        label: '挤进碗边，和它们一起吃',
        outcome: '有只三花用肩膀撞了你一下，但没有真的咬。你们头挨着头，把两个碗吃空了。',
        effects: { hunger: 18, trust: 6, mood: 6, socialDelta: 12, familiarityDelta: 6 },
      },
      {
        id: 'wait-last',
        label: '等它们吃完，再舔剩下的碗底',
        outcome: '碗底还有一层油。阿姨收碗时看见你，又单独倒了一小把。',
        effects: { hunger: 11, trust: 8, mood: 3, socialDelta: -6, familiarityDelta: 4 },
      },
      {
        id: 'lead-away',
        label: '把一只瘦小的幼崽带到旁边的碗',
        outcome: '它犹豫了一下，跟着你走了两步。阿姨在背后轻轻笑了一声。',
        effects: { hunger: 6, trust: 5, mood: 8, socialDelta: 15, adoptionDelta: 0.01 },
      },
    ],
    weight: 11,
    conditions: { territories: ['old-compound'], minFamiliarity: 55, minAgeMonths: 6 },
  },

  /* ---------------- 菜市场 / 夜市后巷 ---------------- */
  {
    id: 'ev-terr-wet-market-ice',
    category: 'territory',
    title: '凌晨四点的水产摊冰水',
    body:
      '水产摊刚卸完货，碎冰混着鱼鳞在地上化成一条冷河。老板把一筐{{human:小杂鱼|银灰色的一堆东西}}倒进盆里，几条掉到地上，谁也没捡。',
    footnote: '水产批发时段集中在凌晨三到五点，散落的杂鱼是市场周边流浪动物蛋白摄入的主要来源，但低温与鱼刺同样危险。',
    choices: [
      {
        id: 'snatch',
        label: '冲过去叼一条就走',
        outcome: '冰水没过爪子，你叼着鱼窜到排水沟边，三口就吞了。',
        effects: { hunger: 15, energy: -5, mood: 4, health: -2 },
      },
      {
        id: 'lick-water',
        label: '先舔那滩冰水',
        outcome: '水是腥的，但比旱了一整天的嗓子舒服。你等老板转身，才慢慢走近鱼盆。',
        effects: { hunger: 7, health: -1, energy: -2 },
        risk: { chance: 0.15, healthLoss: 10, message: '冰水里有清洗剂，你的胃绞了一下，吐了出来。', injury: false },
      },
      {
        id: 'watch',
        label: '蹲在案板下，等收摊',
        outcome: '收摊时老板把案板上的碎料扫到地上，用脚往你这边推了推。',
        effects: { hunger: 10, trust: 4, energy: -3 },
      },
    ],
    weight: 10,
    conditions: { territories: ['wet-market'], minAgeMonths: 4 },
  },
  {
    id: 'ev-terr-wet-market-skewers',
    category: 'territory',
    title: '烧烤摊收摊后的竹签堆',
    body:
      '凌晨一点，最后一批客人走了。桌下的竹签堆成小山，签子上还挂着{{human:一点肉|焦黑的、油亮的东西}}。老板娘把炭灰往路边一倒，火星子飞了一下就灭了。',
    footnote: '烧烤竹签与炭灰是夜市后巷的常见垃圾，签尖与调料残留容易造成口腔与消化道损伤，也常引来同类争抢。',
    choices: [
      {
        id: 'dig',
        label: '在签堆里挑还能吃的',
        outcome: '你舔到几块边缘的肉，舌头被签尖划了一下，血混着油的味道。',
        effects: { hunger: 12, health: -3, mood: 3 },
      },
      {
        id: 'beg-boss',
        label: '蹲到老板娘脚边，看着她',
        outcome: '她低头看了你一眼，把一串没动过的鸡心丢在纸板上。',
        effects: { hunger: 14, trust: 6, mood: 5, enforcementHeat: 2 },
      },
      {
        id: 'guard-pile',
        label: '守着这堆签子，不许别的同类靠近',
        outcome: '一只黑猫凑过来，你压低声吼了一下，它退了两步，绕到另一头去了。',
        effects: { hunger: 9, mood: 4, energy: -4, socialDelta: -12, familiarityDelta: 5 },
        risk: { chance: 0.2, healthLoss: 8, message: '它没有退，反而扑了上来，你们在油污里滚成一团。', injury: true },
      },
    ],
    weight: 9,
    conditions: { territories: ['wet-market'], maxFamiliarity: 54 },
  },
  {
    id: 'ev-terr-wet-market-washdown',
    category: 'territory',
    title: '市场大扫除与高压水枪',
    body:
      '每月一次的大扫除。穿雨靴的人拖着水管，白花花的水柱把地缝里的菜叶、鱼鳞和气味一起冲走。你的窝就在排水口旁边。',
    footnote: '农贸市场的大扫除通常使用高压水枪加含氯消毒剂，对地面气味标记的清除极为彻底，动物需要重新划分活动范围。',
    choices: [
      {
        id: 'flee-early',
        label: '提前半小时就挪到高处',
        outcome: '你蹲在卷帘门顶上，看着水柱从下面推过去，把整个夏天的气味都带走了。',
        effects: { energy: -4, mood: -2, familiarityDelta: -6 },
      },
      {
        id: 'hold',
        label: '死死守着窝，直到水冲到脚边',
        outcome: '水混着消毒水漫过来，你跳开时后腿已经湿透。窝塌成一团纸浆。',
        effects: { health: -6, energy: -8, mood: -6, shelterLevel: 0, familiarityDelta: -10 },
        risk: { chance: 0.2, healthLoss: 10, message: '水柱扫到你身上，你被冲得撞在铁筐上。', injury: true },
      },
      {
        id: 'salvage',
        label: '抢在被冲之前，把铺窝的布叼走',
        outcome: '你叼着那块旧布跑到巷子另一头。它湿了一角，但还能用。新窝要重新找了。',
        effects: { energy: -6, mood: 2, shelterLevel: 1, familiarityDelta: -4 },
      },
    ],
    weight: 8,
    conditions: { territories: ['wet-market'], minFamiliarity: 55 },
  },

  /* ---------------- 商街便利店门廊 ---------------- */
  {
    id: 'ev-terr-commercial-glass',
    category: 'territory',
    title: '落地玻璃里的暖气与霓虹',
    body:
      '便利店的落地玻璃隔开两个世界。里面暖气开得很足，关东煮的锅一直在冒白气。你贴着玻璃坐下，玻璃是温的。一个店员在里面看了你一眼。',
    footnote: '连锁便利店门口的温差与灯光对流浪动物有强烈吸引力，但门廊属于高频人流区，长期停留会增加被驱赶与投诉的概率。',
    choices: [
      {
        id: 'press',
        label: '整个人贴上去，一动不动',
        outcome: '暖意从玻璃透过来，你的毛一点点蓬起来。有人拍照，你没有动。',
        effects: { energy: 8, mood: 5, health: 2, enforcementHeat: 3 },
      },
      {
        id: 'act-cute',
        label: '坐正，看着里面的人',
        outcome: '店员推开门，把一根关东煮的肠放在台阶上，然后很快关上门。',
        effects: { hunger: 12, trust: 6, mood: 6, enforcementHeat: 2 },
      },
      {
        id: 'leave',
        label: '待一会儿就走，别太显眼',
        outcome: '你只借了十分钟的暖，然后回到后面巷子的阴影里。街上没人记得你来过。',
        effects: { energy: 4, mood: 1, enforcementHeat: -3, familiarityDelta: 2 },
      },
    ],
    weight: 10,
    conditions: { territories: ['commercial-street'], minAgeMonths: 4 },
  },
  {
    id: 'ev-terr-commercial-brake',
    category: 'territory',
    title: '晚高峰斑马线的急刹车',
    body:
      '六点半，整条街的车灯连成一串。你要到对面去，中间隔着两条单行道。一辆电动车的刹车在你耳朵边拉出{{human:尖锐的摩擦声|一条很长的、撕裂的响}}。',
    footnote: '晚高峰的城市道路是流浪动物外伤与死亡最集中的场景，电动车与右转机动车因视野盲区尤其危险。',
    choices: [
      {
        id: 'dash',
        label: '趁车流的间隙直接冲过去',
        outcome: '你贴着前轮窜过去，尾巴被风带了一下。到对面时，心跳快得听不见别的声音。',
        effects: { energy: -9, mood: -3, enforcementHeat: 2 },
        risk: { chance: 0.22, healthLoss: 22, message: '车牌擦过你的后腿，你被撞得滚了两圈，才爬进绿化带。', injury: true },
      },
      {
        id: 'wait-light',
        label: '等人行绿灯，跟着人群走',
        outcome: '你混在一群下班的人腿中间过了马路，没有人低头看你。',
        effects: { energy: -3, trust: 2, mood: 2, familiarityDelta: 4 },
      },
      {
        id: 'underpass',
        label: '绕远走地下通道',
        outcome: '通道里有回声，有尿味，还有一只不欢迎你的同类。但你是安全的。',
        effects: { energy: -11, hunger: -4, mood: 1, socialDelta: -4 },
      },
    ],
    weight: 9,
    conditions: { territories: ['commercial-street'], maxFamiliarity: 54 },
  },
  {
    id: 'ev-terr-commercial-riders',
    category: 'territory',
    title: '外卖骑手群里的合照',
    body:
      '晚上九点，六七个骑手把车停在便利店门口等单。有人把头盔摘下来放在你旁边，掏出手机说「来，看这里」。闪光灯亮了一下。',
    footnote: '外卖骑手是城市夜间最常与流浪动物互动的群体之一，短暂的食物分享与拍照传播有时会带来真实的领养线索。',
    choices: [
      {
        id: 'pose',
        label: '抬头看着镜头',
        outcome: '他们笑了，有人从保温箱里拿出半个鸡腿。照片被发到了一个你看不见的地方。',
        effects: { hunger: 12, trust: 8, mood: 8, adoptionDelta: 0.02, socialDelta: 6 },
      },
      {
        id: 'sniff-helmet',
        label: '把鼻子伸进那头盔里',
        outcome: '里全是汗味和风的味道。他们笑得更厉害，有个人说「这猫认车」。',
        effects: { hunger: 5, trust: 5, mood: 5, energy: 2 },
      },
      {
        id: 'back-off',
        label: '退到卷帘门后面',
        outcome: '闪光灯还是亮了一下。你看着他们，直到车一辆辆开走。',
        effects: { mood: -1, trust: 1, enforcementHeat: -2 },
      },
    ],
    weight: 8,
    conditions: { territories: ['commercial-street'], minFamiliarity: 55 },
  },

  /* ---------------- 高校园区 ---------------- */
  {
    id: 'ev-terr-campus-lecture',
    category: 'territory',
    title: '图书馆草坪的午后讲座',
    body:
      '草坪上坐了三十几个人，有人站在中间讲话，声音被风切成一段一段。你从他们背后的灌木里出来，在最后一排的包旁边卧下。',
    footnote: '高校草坪上的公开讲座、社团活动常伴随零食与长时间静坐，对校园动物是低风险的热量与安全窗口。',
    choices: [
      {
        id: 'listen',
        label: '在最后排卧着，不动',
        outcome: '没有听懂任何一句。但有个人把手里吃剩的半个面包，悄悄推到了你面前。',
        effects: { hunger: 12, mood: 5, trust: 4, energy: 4 },
      },
      {
        id: 'walk-through',
        label: '从人群中间穿过去',
        outcome: '讲话的人停了一下，笑着说「它才是这里的常驻」。所有人都在看你。',
        effects: { trust: 7, mood: 8, enforcementHeat: 2, adoptionDelta: 0.005 },
      },
      {
        id: 'steal-snack',
        label: '叼走最近的薯片袋',
        outcome: '袋子发出很大的声音。有人回头，你已经跑出了草坪。',
        effects: { hunger: 8, mood: -2, enforcementHeat: 4 },
        risk: { chance: 0.12, healthLoss: 6, message: '袋子里的东西太咸，你喝完了一整滩积水还是渴。' },
      },
    ],
    weight: 10,
    conditions: { territories: ['campus'], minAgeMonths: 4 },
  },
  {
    id: 'ev-terr-campus-fund-box',
    category: 'territory',
    title: '宿舍楼下的猫粮众筹箱',
    body:
      '五号楼下放着一个塑料箱，上面贴着手写的{{human:猫粮众筹|一排歪歪扭扭的字}}。箱子里永远有半袋粮，也永远有别的同类先到。',
    footnote: '高校学生自发的众筹投喂点流动性极大，寒暑假会突然断供，是校园猫「学期肥、假期瘦」的根本原因。',
    choices: [
      {
        id: 'queue',
        label: '在箱子旁边等，排在后面',
        outcome: '前面那只橘猫吃得很慢。它走后，箱子里还剩一层粮底。',
        effects: { hunger: 14, mood: 3, socialDelta: 8, familiarityDelta: 5 },
      },
      {
        id: 'chase-off',
        label: '把守箱子的同类赶走',
        outcome: '它退了两步，又回来了。你们僵持了很久，最后各吃各的。',
        effects: { hunger: 16, mood: 2, energy: -6, socialDelta: -14, enforcementHeat: 2 },
        risk: { chance: 0.25, healthLoss: 7, message: '它抓了你的脸，血从耳朵边流下来。', injury: true },
      },
      {
        id: 'guard',
        label: '守在箱子边，谁来都拦',
        outcome: '那一晚没有别的同类靠近。你吃得很饱，也第一次觉得这条楼下安静得过分。',
        effects: { hunger: 17, mood: -3, energy: -4, socialDelta: -16, familiarityDelta: 6 },
      },
    ],
    weight: 9,
    conditions: { territories: ['campus'], maxFamiliarity: 54 },
  },
  {
    id: 'ev-terr-campus-drill',
    category: 'territory',
    title: '新生军训场的正步声',
    body:
      '操场上几百双鞋同时落地，声音像一下一下的闷雷。你趴在看台下面，每次落地，地面都轻轻震一下。人群散开时，有人把没喝完的矿泉水放在了台阶上。',
    footnote: '九月开学季的高校人流骤增，动物应激与走失同时上升；军训场地的噪音强度常超过动物舒适阈值。',
    choices: [
      {
        id: 'endure',
        label: '趴着不动，等他们散场',
        outcome: '声音停了一个小时之后，你的耳朵还在响。那天你吃到了三瓶剩下的水。',
        effects: { energy: -6, mood: -4, hunger: 8, health: -2 },
      },
      {
        id: 'flee',
        label: '躲到最远的实验楼后面',
        outcome: '那边很安静，只有一个打扫的人。你在他脚边的拖把桶旁睡了半天。',
        effects: { energy: 5, mood: 2, familiarityDelta: -5 },
      },
      {
        id: 'follow-crowd',
        label: '跟着解散的人流去食堂',
        outcome: '食堂后门的泔水桶边挤满了同类。你挤进去，吃到了不少东西。',
        effects: { hunger: 16, energy: -5, socialDelta: 6, familiarityDelta: -3 },
      },
    ],
    weight: 8,
    conditions: { territories: ['campus'], minFamiliarity: 55, months: [9, 10] },
  },

  /* ---------------- 城郊汽修厂 / 物流园 ---------------- */
  {
    id: 'ev-terr-industrial-jack',
    category: 'territory',
    title: '千斤顶下的机油味',
    body:
      '一辆车被千斤顶顶起来，底盘下面滴着黑色的油。修车的人躺在滑板上滑进去，脚边放着一个搪瓷缸。你从轮胎后面探出头。',
    footnote: '汽修厂地面常有机油、防冻液与碎玻璃，动物舔舐防冻液会因乙二醇中毒迅速肾衰，是厂区最常见的急性死亡原因之一。',
    choices: [
      {
        id: 'lap',
        label: '舔地上的那摊液体',
        outcome: '是甜的。你又舔了两口，舌根发麻。',
        effects: { hunger: 3, health: -12, mood: -3 },
        risk: { chance: 0.3, healthLoss: 14, message: '半夜你开始呕吐，四肢发软，蜷在墙角抖了很久。' },
      },
      {
        id: 'watch-hands',
        label: '蹲在旁边看他的手',
        outcome: '他从滑板上出来，看了你一眼，把搪瓷缸里的剩饭倒在地上。',
        effects: { hunger: 11, trust: 5, energy: 2 },
      },
      {
        id: 'sleep-pit',
        label: '钻进旁边的地沟里睡',
        outcome: '地沟里避风，也避人。就是油味太重，梦里都在打滑。',
        effects: { energy: 9, health: -2, shelterLevel: 1, familiarityDelta: 4 },
      },
    ],
    weight: 10,
    conditions: { territories: ['industrial-yard'], minAgeMonths: 4 },
  },
  {
    id: 'ev-terr-industrial-forklift',
    category: 'territory',
    title: '午夜装卸区的叉车灯',
    body:
      '凌晨两点，装卸区的白灯全开着。叉车来回穿梭，货叉上摞着纸箱，箱角被压得发皱。有一箱破了，掉出几包{{human:火腿肠|红色的塑料小包}}。',
    footnote: '物流园夜间作业区域的叉车盲区极大，动物穿行事故率高；同时破损货物提供了高热量、高盐分的食物来源。',
    choices: [
      {
        id: 'grab-pack',
        label: '趁叉车掉头，叼走一包',
        outcome: '你在轮胎后面咬开塑料，咸得舌头发麻，但你吃完了。',
        effects: { hunger: 15, health: -3, energy: -3 },
      },
      {
        id: 'wait-shift',
        label: '等换班的十分钟再进去',
        outcome: '换班时灯灭了一半。你在纸箱堆里找到半袋被压碎的饼干。',
        effects: { hunger: 12, energy: -2, familiarityDelta: 5 },
      },
      {
        id: 'hide-under-pallet',
        label: '钻进货板底下躲着',
        outcome: '货板被抬起的时候你差点被压住。你从缝隙里挤出去，心跳久久不落。',
        effects: { energy: -8, mood: -4, health: -3 },
        risk: { chance: 0.2, healthLoss: 18, message: '货板压到了你的尾巴根，你惨叫了一声，被甩到墙边。', injury: true },
      },
    ],
    weight: 9,
    conditions: { territories: ['industrial-yard'], maxFamiliarity: 54 },
  },
  {
    id: 'ev-terr-industrial-lunchbox',
    category: 'territory',
    title: '厂区门卫换班的旧饭盒',
    body:
      '门卫交接的时候，老门卫把铝饭盒放在窗台上，说是留给夜班。饭盒没盖严，里面是半盒土豆炖肉。他回头看了你一眼，把饭盒往窗台外挪了挪。',
    footnote: '厂区门卫与食堂是流浪动物最稳定的食物来源之一，但剩饭高盐高油，长期食用会加重肾脏负担。',
    choices: [
      {
        id: 'eat-box',
        label: '把整个饭盒舔干净',
        outcome: '土豆炖得很烂，肉只有两小块。你把盒底舔得发亮，门卫在窗户里笑了一下。',
        effects: { hunger: 19, trust: 7, mood: 6, health: -1, familiarityDelta: 5 },
      },
      {
        id: 'share-pup',
        label: '让旁边那只瘦狗先吃',
        outcome: '它吃得很快，吃完抬头看你，尾巴摇了两下。此后它总在你附近出现。',
        effects: { hunger: 8, mood: 7, socialDelta: 14, trust: 3 },
      },
      {
        id: 'take-away',
        label: '叼走一块肉，藏到砖堆后面',
        outcome: '你把肉藏在砖缝里，第二天再回去时，只剩一点油印。',
        effects: { hunger: 12, energy: -3, mood: 2 },
      },
    ],
    weight: 8,
    conditions: { territories: ['industrial-yard'], minFamiliarity: 55 },
  },

  /* ---------------- 沿河桥洞 / 绿道 ---------------- */
  {
    id: 'ev-terr-river-echo',
    category: 'territory',
    title: '高架桥墩上的回声',
    body:
      '你在桥墩下叫了一声，声音被水泥壁弹回来，变成另一个你在叫。桥面上的车一直在过，每隔十几秒就有一阵风压下来。',
    footnote: '高架桥下的回声与低频振动会让动物长时间处于警觉状态，这种慢性应激往往表现为食欲下降与过度理毛。',
    choices: [
      {
        id: 'call-back',
        label: '再叫几声，听那个回声',
        outcome: '你叫了七次，回声也叫了七次。最后你停下来，它才停。',
        effects: { mood: 4, energy: -3, trust: 1 },
      },
      {
        id: 'sleep-pier',
        label: '贴着桥墩睡，借它的挡风',
        outcome: '风被挡住了大半。你睡得很浅，每过一辆重车就醒一次。',
        effects: { energy: 7, health: 1, mood: -2, shelterLevel: 1, familiarityDelta: 4 },
      },
      {
        id: 'leave-quiet',
        label: '离开这里，找更安静的地方',
        outcome: '你沿着河走了一公里，找到一处没有回声的草坡，才终于睡着。',
        effects: { energy: -6, mood: 3, familiarityDelta: -4 },
      },
    ],
    weight: 9,
    conditions: { territories: ['riverbank-bridge'], minAgeMonths: 4 },
  },
  {
    id: 'ev-terr-river-flood',
    category: 'territory',
    title: '暴雨夜涨上护坡的浑水',
    body:
      '雨下了一整夜，河水变成土黄色，一点点漫上护坡。你睡觉的那块台阶下面已经全是水，浮着一层泡沫和树枝。',
    footnote: '城市河道在强降雨时水位上涨极快，桥洞与护坡是洪水最直接冲击的区域，动物往往来不及撤离。',
    choices: [
      {
        id: 'climb-high',
        label: '立刻往高处的绿道跑',
        outcome: '水在你身后追上来，又停在台阶第三级。你在雨里抖了一整夜。',
        effects: { energy: -10, health: -4, mood: -4, shelterLevel: 0, familiarityDelta: -3 },
      },
      {
        id: 'shelter-bridge',
        label: '钻进桥墩和护墙之间的夹缝',
        outcome: '水从缝隙外流过，没有漫进来。你听着水声，一直到天亮。',
        effects: { energy: 2, mood: -2, health: -2 },
        risk: { chance: 0.18, healthLoss: 14, message: '水还是漫了进来，你呛了几口，撞在水泥壁上。', injury: true },
      },
      {
        id: 'follow-cat',
        label: '跟着一只往堤上走的同类',
        outcome: '它走得很快，你跟得吃力。最后你们一起蹲在堤顶的变压器箱下面。',
        effects: { energy: -7, mood: 3, socialDelta: 8, familiarityDelta: 2 },
      },
    ],
    weight: 8,
    conditions: { territories: ['riverbank-bridge'], maxFamiliarity: 54 },
  },
  {
    id: 'ev-terr-river-runner',
    category: 'territory',
    title: '夜跑者落下的半瓶水',
    body:
      '绿道的路灯隔五十米一盏，一个跑步的人把半瓶水放在护栏上，做完拉伸就走了。瓶子还在轻轻晃。你渴了一整天。',
    footnote: '绿道夜跑者留下的水瓶常成为动物饮水来源，但瓶盖塑料碎片与运动饮料的糖分同样带来风险。',
    choices: [
      {
        id: 'knock',
        label: '用爪子把瓶子推倒',
        outcome: '水洒在石板上，你低头舔了很久，直到只剩一层湿印。',
        effects: { hunger: 5, health: 2, mood: 3, energy: -2 },
      },
      {
        id: 'chew-cap',
        label: '咬瓶盖，想把它咬开',
        outcome: '塑料在你嘴里发出很脆的声音。瓶盖开了，你的牙龈也破了。',
        effects: { hunger: 7, health: -3, mood: 2 },
        risk: { chance: 0.15, healthLoss: 8, message: '一块塑料卡在牙缝里，你用舌头弄了很久才弄掉。' },
      },
      {
        id: 'wait-runner',
        label: '等他跑回来',
        outcome: '他回来时看见你守着瓶子，愣了一下，把剩下的水倒在你面前的石缝里。',
        effects: { hunger: 6, trust: 7, mood: 6, adoptionDelta: 0.005, familiarityDelta: 3 },
      },
    ],
    weight: 8,
    conditions: { territories: ['riverbank-bridge'], minFamiliarity: 55 },
  },

  /* ---------------- 县城老街巷 ---------------- */
  {
    id: 'ev-terr-town-baozi',
    category: 'territory',
    title: '早点铺蒸汽里的肉包',
    body:
      '早上六点，巷口的早点铺把第一屉包子掀开，白汽冲上屋檐，把整条巷子糊成一片。老板娘用铁夹敲了敲蒸笼边，声音很脆。',
    footnote: '县城早点铺的营业时段与居民作息高度重合，包子皮与肉馅残余是周边动物最稳定的晨间热量来源。',
    choices: [
      {
        id: 'sit-front',
        label: '坐在铺子正前方，等她看见',
        outcome: '她夹了一个破了皮的包子，放在台阶边的纸上，说了句「烫」。',
        effects: { hunger: 16, trust: 7, mood: 6, enforcementHeat: 1 },
      },
      {
        id: 'back-door',
        label: '绕到后门，找倒掉的',
        outcome: '后门的泔水桶里有几个完整的包子，只是泡在汤里。',
        effects: { hunger: 13, health: -2, mood: 1 },
      },
      {
        id: 'sniff-steam',
        label: '只站在蒸汽里，暖一会儿',
        outcome: '蒸汽把毛打湿了，但骨头里的凉意散了一些。你没吃到东西。',
        effects: { energy: 5, hunger: -3, mood: 2 },
      },
    ],
    weight: 10,
    conditions: { territories: ['town-alley'], minAgeMonths: 4 },
  },
  {
    id: 'ev-terr-town-olddog',
    category: 'territory',
    title: '骑楼下晒太阳的老狗',
    body:
      '骑楼的水泥地上，一条老狗把它自己铺成一张皮。它抬眼看了你一下，没有叫，也没有让位置。阳光正好到它的前爪。',
    footnote: '老街散养或半散养的老年犬通常不具攻击性，但领地意识仍在；跨物种的短暂共处多见于固定活动范围重叠的区域。',
    choices: [
      {
        id: 'share-sun',
        label: '在它旁边半米处卧下',
        outcome: '它没有说话。你们两个把那一小块太阳分成了两半。',
        effects: { energy: 8, mood: 6, socialDelta: 10, health: 1 },
        risk: { chance: 0.12, healthLoss: 8, message: '它突然低吼着咬过来，你翻滚着躲开，后腿被牙齿刮到。', injury: true },
      },
      {
        id: 'pass-by',
        label: '贴着墙根绕过去',
        outcome: '你从它背后走过，它连头都没抬。',
        effects: { energy: 1, mood: 1, familiarityDelta: 2 },
      },
      {
        id: 'bring-food',
        label: '把嘴里叼着的东西放在它面前',
        outcome: '它闻了闻，吃了。从那天起，你路过时它不再抬头，也不再低吼。',
        effects: { hunger: -5, mood: 5, trust: 4, socialDelta: 12, familiarityDelta: 4 },
      },
    ],
    weight: 9,
    conditions: { territories: ['town-alley'], maxFamiliarity: 54 },
  },
  {
    id: 'ev-terr-town-market-day',
    category: 'territory',
    title: '赶集日喧闹的三轮车阵',
    body:
      '农历逢五，巷子被三轮车、菜筐和吆喝塞得走不动。你被人流推着往前，脚下全是烂菜叶和捆菜的草绳。有人在你背上拍了一下。',
    footnote: '县城赶集日人流密度极高，动物被踩踏、走失与误食的概率显著上升，也是走失动物被带离原活动范围的高发场景。',
    choices: [
      {
        id: 'slip-alley',
        label: '钻到车底，从缝隙里穿过去',
        outcome: '车底的阴影很凉快。你从三轮车阵里钻出去时，身上沾了一层机油。',
        effects: { energy: -6, health: -2, mood: 1, familiarityDelta: 3 },
        risk: { chance: 0.15, healthLoss: 10, message: '一只车轮压到了你的爪子，你叫了一声，被人踢开。', injury: true },
      },
      {
        id: 'eat-ground',
        label: '就地吃地上的菜叶和碎肉',
        outcome: '你吃得很饱，也很脏。有人嫌你挡路，用扫帚把你赶开。',
        effects: { hunger: 14, health: -3, mood: -2, enforcementHeat: 3 },
      },
      {
        id: 'ride-cart',
        label: '跳上一辆停着的三轮车踏板',
        outcome: '车主回来发动车子时你跳了下来。差一点，你就被带出这条巷子。',
        effects: { energy: 4, mood: -3, changeTerritory: 'random-adjacent' },
      },
    ],
    weight: 8,
    conditions: { territories: ['town-alley'], minFamiliarity: 55 },
  },

  /* ---------------- 乡村院坝 / 田埂 ---------------- */
  {
    id: 'ev-terr-rural-haystack',
    category: 'territory',
    title: '秋收后的温暖稻草垛',
    body:
      '院坝边堆着三个稻草垛，太阳晒了一整天，靠近时能闻到干草被烤过的甜味。草垛底部被谁掏出一个洞，洞口有细碎的爪印。',
    footnote: '稻草垛是乡村动物最理想的越冬窝，保温性好且隐蔽，但也是老鼠、蛇与寄生虫的聚集地。',
    choices: [
      {
        id: 'dig-in',
        label: '把洞掏大一点，钻进去',
        outcome: '草秆扎在身上有点痒。里面很暖，你把身体团成一个圈，睡到太阳偏西。',
        effects: { energy: 12, health: 3, mood: 6, shelterLevel: 1, familiarityDelta: 5 },
        risk: { chance: 0.1, healthLoss: 6, message: '草垛里有只老鼠咬了你的鼻子，你惊醒了。' },
      },
      {
        id: 'patrol-edge',
        label: '绕着草垛走一圈，留下气味',
        outcome: '你在三个草垛的转角都留了标记。这个院坝，从今天起有你一份。',
        effects: { energy: -3, mood: 4, familiarityDelta: 7 },
      },
      {
        id: 'eat-grain',
        label: '在草垛下找散落的谷粒',
        outcome: '你舔到几粒谷子和一只干瘪的虫子。不多，但也算一顿。',
        effects: { hunger: 8, mood: 1, energy: -1 },
      },
    ],
    weight: 10,
    conditions: { territories: ['rural-field'], minAgeMonths: 4 },
  },
  {
    id: 'ev-terr-rural-bacon',
    category: 'territory',
    title: '田埂边可疑的咸肉块',
    body:
      '田埂上有人放着一小块咸肉，颜色深得发黑，周围撒了一层白色粉末。没有碗，也没有脚印。风把肉的味道吹到你鼻子里，很冲。',
    footnote: '农村与城郊常见的投毒方式是把鼠药或农药拌入肉类放置在田埂、院坝边缘，误食后多在数小时内出现抽搐与出血。',
    choices: [
      {
        id: 'eat',
        label: '吃掉那块肉',
        outcome: '很咸，也很香。你吃完之后，喉咙开始发干。',
        effects: { hunger: 16, health: -20, mood: -4 },
        risk: { chance: 0.45, healthLoss: 22, message: '半夜你开始抽搐，嘴角流出带泡沫的涎水，几乎没能爬起来。', injury: false },
      },
      {
        id: 'circle',
        label: '绕开它，记住这个位置',
        outcome: '你退到上风口，把那个位置的气味记牢。以后走到这里，你会绕路。',
        effects: { mood: -2, familiarityDelta: 5, energy: -2 },
      },
      {
        id: 'bury',
        label: '用爪子把它刨土盖住',
        outcome: '你刨了很久，把肉和那层白粉一起埋进土里。爪缝里全是泥。',
        effects: { energy: -7, mood: 3, socialDelta: 4, familiarityDelta: 4 },
      },
    ],
    weight: 9,
    conditions: { territories: ['rural-field'], maxFamiliarity: 54 },
  },
  {
    id: 'ev-terr-rural-guard-dog',
    category: 'territory',
    title: '村口没拴绳的看门大狗',
    body:
      '村口那户人家的院门开着，一条大狗站在门内，没有拴绳，也没有叫。它的项圈上挂着一块牌子，随着呼吸轻轻碰在一起。你要去的地方，必须经过这扇门。',
    footnote: '乡村看门犬多为半散养，领地边界以院门为界；跨物种冲突在农村是动物外伤的主要来源之一。',
    choices: [
      {
        id: 'go-around',
        label: '绕到屋后的田埂上过去',
        outcome: '多走了很远，裤脚沾满露水（你并没有裤脚）。但那条狗始终没有动。',
        effects: { energy: -8, health: -1, mood: 1, familiarityDelta: 3 },
      },
      {
        id: 'greet',
        label: '压低身体，慢慢靠近它',
        outcome: '它闻了闻你的头，尾巴摆了一下。你从它身边走过去，它没有拦。',
        effects: { energy: -3, mood: 6, socialDelta: 12, trust: 3, familiarityDelta: 5 },
        risk: { chance: 0.2, healthLoss: 16, message: '它突然把你按在地上，牙齿在你肩上合了一下，主人在屋里喊了一声它才松口。', injury: true },
      },
      {
        id: 'wait-night',
        label: '退回田里，等天黑再走',
        outcome: '天黑之后，院门关上了。你从门前的空地轻轻走过去，没有发出声音。',
        effects: { energy: -4, hunger: -3, mood: 3, familiarityDelta: 4 },
      },
    ],
    weight: 8,
    conditions: { territories: ['rural-field'], minFamiliarity: 55 },
  },

  /* ---------------- V3.2 城市公园 / 湖畔树林 ---------------- */
  {
    id: 'ev-terr-park-morning-bowls',
    category: 'territory',
    title: '柳树下的清晨粮盒',
    body:
      '天刚蒙蒙亮，打完太极的几位阿姨从布袋里掏出洗净的饭盒，在垂柳底下排成一溜。{{human:广播声|盒子里飘出的慢节奏人声}}还在湖面荡着，几只熟悉的同类已经围了过去。',
    footnote: '城市公园的晨练群体常自发形成稳定投喂轮班，也容易在树林间聚起温和的流浪动物群落。',
    choices: [
      {
        id: 'join-line',
        label: '跟着同类排在最边上吃',
        outcome: '阿姨记住了你的毛色，往你面前多拨了半勺湿粮。湖风吹着，肚子和心里都暖了起来。',
        effects: {
          hunger: 15,
          mood: 7,
          trust: 8,
          socialDelta: 10,
          familiarityDelta: 8,
          incrementEncounter: { key: 'park-feeder' },
          grantTerritoryPerk: { perk: 'park-feeder-group' },
        },
      },
      {
        id: 'wait-last',
        label: '等大伙散开再去舔底',
        outcome: '剩下的不多，但很干净。阿姨远远冲你招了招手，没有走近吓你。',
        effects: { hunger: 9, mood: 3, trust: 4, familiarityDelta: 5 },
      },
    ],
    weight: 10,
    conditions: { territories: ['city-park'], minAgeMonths: 4 },
  },
  {
    id: 'ev-terr-park-colony-warmth',
    category: 'territory',
    title: '假山背后的群伴夜话',
    body:
      '闭园后的湖面起了一层冷雾。假山背风的石洞里挤着三四只常在柳树下碰面的同类，最年长的那只朝你挪开半个身位，喉咙里发出极轻的安抚声。',
    footnote: '公园等半开放绿地中的群居流浪动物会通过轮流警戒与挤靠取暖显著提升过冬存活率。',
    choices: [
      {
        id: 'huddle-in',
        label: '钻进去，和它们背靠背挨到天亮',
        outcome: '几具温热的身体靠在一起，湖风被挡在了洞外。从这一夜起，你在湖畔有了照应的同伴。',
        effects: {
          energy: 12,
          health: 4,
          mood: 10,
          socialDelta: 12,
          familiarityDelta: 10,
          addFlag: 'parkColonyBonded',
        },
      },
      {
        id: 'guard-outside',
        label: '卧在洞口青石上替它们望风',
        outcome: '你习惯了留一条退路，但也听着身后的呼吸声安稳熬过了半夜。',
        effects: { energy: 4, mood: 5, familiarityDelta: 6 },
      },
    ],
    weight: 9,
    conditions: { territories: ['city-park'], minFamiliarity: 55 },
  },
  {
    id: 'ev-terr-park-weekend-stroller',
    category: 'territory',
    title: '石桥头的周末童车与志愿者',
    body:
      '周末的石桥挤满了人。推婴儿车的年轻父母停下来指给你看，旁边背着{{human:救助包|印着爪印的大布袋}}的志愿者顺手拿出折纸碗和剪耳登记本。',
    footnote: '高人流公园既是领养曝光高地，也是民间 TNR 志愿者最常开展登记与免疫的公共空间。',
    choices: [
      {
        id: 'approach-volunteer',
        label: '走到志愿者脚边轻嗅那只碗',
        outcome: '她把你的花色记进本子，又拍了一张清楚的正面照发到领养群里。',
        effects: { hunger: 12, trust: 12, mood: 6, adoptionDelta: 0.05 },
      },
      {
        id: 'slip-willow',
        label: '人声太吵，钻回湖边柳荫',
        outcome: '小孩的笑声落在身后，你躲进无人的草丛慢慢理毛。',
        effects: { energy: 4, enforcementHeat: -4, mood: 2 },
      },
    ],
    weight: 8,
    conditions: { territories: ['city-park'], maxFamiliarity: 54 },
  },

  /* ---------------- V3.2 城中村 / 待拆旧改区 ---------------- */
  {
    id: 'ev-terr-village-night-stall',
    category: 'territory',
    title: '握手楼下的铁盆夜宵',
    body:
      '凌晨一点，大排档刚送走最后一桌穿工服的熟客。老板把没卖完的猪肺和肉末连汤倒进墙角那只磕掉漆的铁盆，朝黑漆漆的窄巷吹了声口哨。',
    footnote: '城中村高频运转的夜间餐饮为流浪猫狗提供了极高热量的食物来源，也让许多动物长期滞留于旧改巷道。',
    choices: [
      {
        id: 'eat-bowl',
        label: '大口吃个痛快，记住这口铁盆',
        outcome: '滚烫的肉汤滑进胃里，老板收桌子时瞄了你一眼，笑着嘟囔明天还给你留。',
        effects: {
          hunger: 20,
          mood: 7,
          trust: 6,
          familiarityDelta: 8,
          incrementEncounter: { key: 'village-stall' },
          grantTerritoryPerk: { perk: 'village-stall-night' },
        },
      },
      {
        id: 'pick-meat',
        label: '挑两块不咸的碎肉叼回暗巷',
        outcome: '避开了重油重辣的汤底，虽然少吃几口，肠胃却稳当得多。',
        effects: { hunger: 13, health: 2, mood: 3, familiarityDelta: 4 },
      },
    ],
    weight: 10,
    conditions: { territories: ['urban-village'], minAgeMonths: 4 },
  },
  {
    id: 'ev-terr-village-red-paint',
    category: 'territory',
    title: '红圈「拆」字与进巷的履带',
    body:
      '墙上那个醒目的红圈终于不再只是漆味。天亮时，巷口拉起了蓝铁皮围挡，{{human:挖掘机|会喘粗气的黄色大铁兽}}震得窗玻璃嗡嗡直响，整片握手楼都在往外搬空。',
    footnote: '城中村拆迁与旧改清场往往会在数周内彻底切断区域食源与庇护所，未及时撤离的动物极易被困在废墟中。',
    choices: [
      {
        id: 'evacuate-now',
        label: '趁围挡还留着缺口，立刻迁往相邻街区',
        outcome: '你在烟尘扬起前翻出铁皮缝隙，回头看了一眼塌了半边的雨棚。活着离开，比守着旧窝重要。',
        effects: {
          energy: -8,
          mood: 4,
          enforcementHeat: -4,
          addFlag: 'demolitionSurvived',
          changeTerritory: 'random-adjacent',
        },
      },
      {
        id: 'linger-ruins',
        label: '舍不得熟门熟路的饭点，在断墙后多熬一阵',
        outcome: '大排档已经撤了，碎砖块落了一地。你在粉尘里呛咳了几声，勉强保住了半个旧窝。',
        effects: { hunger: -10, health: -6, mood: -6, shelterLevel: 0 },
        risk: { chance: 0.25, healthLoss: 12, message: '倒塌的石棉瓦擦过你的背脊，留下一道血口。', injury: true },
      },
    ],
    weight: 9,
    conditions: { territories: ['urban-village'], minFamiliarity: 55 },
    oncePerLife: true,
  },
  {
    id: 'ev-terr-village-empty-sofa',
    category: 'territory',
    title: '搬家遗落的旧布沙发',
    body:
      '三楼租客连夜退房，楼梯口多出一张磨破扶手的旧布沙发。海绵垫还留着一点洗衣粉味，窄巷里没人管它，倒成了遮风挡雨的现成堡垒。',
    footnote: '旧改区高流动的租客遗留家具常为流浪动物提供临时庇护，但也容易在清运日突然消失。',
    choices: [
      {
        id: 'claim-sofa',
        label: '钻进沙发底下的弹簧空隙做稳窝',
        outcome: '厚厚的布垫挡住了整夜穿堂风，你第一次在水泥地上睡出了软乎乎的梦。',
        effects: { energy: 12, mood: 8, shelterLevel: 2, familiarityDelta: 6 },
      },
      {
        id: 'nap-top',
        label: '只在垫子上眯一会儿便警觉离开',
        outcome: '短暂歇脚让你缓过劲来，也没把全部退路押在一张随时会被拉走的沙发上。',
        effects: { energy: 8, mood: 4 },
      },
    ],
    weight: 8,
    conditions: { territories: ['urban-village'], maxFamiliarity: 54 },
  },

  /* ---------------- V3.2 医院 / 养老院后院 ---------------- */
  {
    id: 'ev-terr-hospital-stone-bench',
    category: 'territory',
    title: '后院石凳上晒太阳的老人',
    body:
      '穿灰棉袄的老人每天午饭后都被推到紫藤架下。他不怎么说话，只把兜里剥好的{{human:煮鸡蛋|热乎乎的白圆块}}掰成小丁摆在膝盖旁，眼睛安静地等你走近。',
    footnote: '在养老院与医院后院，流浪动物的陪伴常常成为高龄老人与陪护家属难得的情绪慰藉。',
    choices: [
      {
        id: 'sit-by-elder',
        label: '轻轻挨着轮椅脚踏趴下来陪他晒太阳',
        outcome: '他枯瘦的手轻轻落到你头顶，停了很久。你吃下温热的蛋黄，院子里的消毒水味也变得柔和起来。',
        effects: {
          hunger: 12,
          mood: 14,
          trust: 14,
          familiarityDelta: 10,
          adoptionDelta: 0.04,
          addFlag: 'hospitalCompanion',
          incrementEncounter: { key: 'hospital-elder' },
          grantTerritoryPerk: { perk: 'hospital-bench-elder' },
        },
      },
      {
        id: 'eat-quietly',
        label: '叼走两块蛋清，退回花坛边安静看着他',
        outcome: '他没勉强你，只笑着冲你点了点头。第二天午后，石凳边还是摆着同样的蛋丁。',
        effects: { hunger: 10, mood: 8, trust: 6, familiarityDelta: 6 },
      },
    ],
    weight: 10,
    conditions: { territories: ['hospital-yard'], minAgeMonths: 4 },
  },
  {
    id: 'ev-terr-hospital-yellow-bin',
    category: 'territory',
    title: '墙角刺鼻的黄色垃圾袋',
    body:
      '后院偏门外堆着几只印着奇怪黑标的{{human:医废黄袋|泛着刺鼻药味的黄袋子}}，旁边紧挨着一只没封口的普通饭盒。风一吹，药水味和鸡汤味混在了一起。',
    footnote: '医疗垃圾含有消毒剂、锐器与药物残留，在院区周边觅食的动物误触误食极易引发急性中毒或感染。',
    choices: [
      {
        id: 'avoid-yellow',
        label: '强忍香味绕开这片墙角，另寻干净去处',
        outcome: '你拧着鼻子退到花坛另一头，记牢了这个味道刺眼的角落，以后绝不再靠近。',
        effects: { hunger: -3, mood: 2, familiarityDelta: 8 },
      },
      {
        id: 'snatch-box',
        label: '小心避开黄袋，只叼走最外层的饭盒',
        outcome: '鸡汤还有一点温热，你很快吃完退开，但爪尖沾上了呛人的药水味。',
        effects: { hunger: 13, energy: -3 },
        risk: { chance: 0.28, healthLoss: 12, message: '饭盒边沾着泄漏的消毒液，你的胃绞痛了一整夜。' },
      },
    ],
    weight: 9,
    conditions: { territories: ['hospital-yard'], maxFamiliarity: 54 },
  },
  {
    id: 'ev-terr-hospital-night-nurse',
    category: 'territory',
    title: '急诊楼外的凌晨透气',
    body:
      '凌晨三点，一个穿着浅蓝护士服的姑娘蹲在花坛边默默擦眼泪。听见你的脚步声，她抬起发红的眼睛，从口袋里摸出一根压弯的火腿肠剥开递给你。',
    footnote: '高强度的夜间医疗值守里，院区偶遇的一只安静猫狗往往成了陌生人情绪崩溃时的短暂支点。',
    choices: [
      {
        id: 'lean-in',
        label: '蹭蹭她的手腕，静静陪她坐满五分钟',
        outcome: '她深吸一口气笑了出来，轻轻叫了你一声「小救星」。连廊的灯把你们的影子拉在一起。',
        effects: {
          hunger: 10,
          mood: 12,
          trust: 14,
          adoptionDelta: 0.05,
          gainName: { name: '小救星', giver: '急诊夜班护士' },
        },
      },
      {
        id: 'keep-watch',
        label: '吃完火腿肠，安静蹲在两步外看着她回楼',
        outcome: '她起身整理好口罩，回头冲你摆了摆手。夜风凉，心里却挺踏实。',
        effects: { hunger: 10, mood: 6, trust: 6 },
      },
    ],
    weight: 8,
    conditions: { territories: ['hospital-yard'], minFamiliarity: 55 },
  },

  /* ---------------- V3.2 古寺 / 山脚院落 ---------------- */
  {
    id: 'ev-terr-temple-vegetarian-step',
    category: 'territory',
    title: '斋堂青石阶上的素饭碗',
    body:
      '午后钟声刚落，斋堂后门吱呀推开。系着灰布围裙的师父在青石阶角放下一只粗陶碗，里面是拌了豆腐碎和一点油香的热米饭，旁边还有一碗山泉水。',
    footnote: '国内不少郊区与古镇寺院宽容接纳流浪猫狗，虽食源清淡少油水，但环境安全、驱赶与车祸风险极低。',
    choices: [
      {
        id: 'eat-vegetarian',
        label: '安安静静吃下这碗清淡热饭',
        outcome: '没有大鱼大肉的腥香，胃里却前所未有地舒服。师父双手合十看了你一眼，转身关上门。',
        effects: {
          hunger: 14,
          health: 4,
          mood: 10,
          enforcementHeat: -6,
          familiarityDelta: 8,
          incrementEncounter: { key: 'temple-monk' },
          grantTerritoryPerk: { perk: 'temple-vegetarian-bowl' },
        },
      },
      {
        id: 'drink-water',
        label: '只喝饱清冽山泉，留着肚子去松林捕猎',
        outcome: '山泉凉丝丝的，把满身燥气都洗净了。',
        effects: { health: 5, energy: 6, mood: 5, familiarityDelta: 4 },
      },
    ],
    weight: 10,
    conditions: { territories: ['temple-hill'], minAgeMonths: 4 },
  },
  {
    id: 'ev-terr-temple-resident-bell',
    category: 'territory',
    title: '晨钟暮鼓间的长住客',
    body:
      '不知不觉间，你连早课的木鱼声和扫叶的钟点都摸得一清二楚。扫地师父把柴房里最干爽的那捆稻草留给了你，轻声说{{human:既是有缘，就在院里住下吧|一串温吞而安定的长音}}。',
    footnote: '长期栖居寺院的「寺猫 / 寺犬」常形成独特的半托养生态：不入家宅、不拴铁链，却被整座院落默许长住。',
    choices: [
      {
        id: 'stay-temple',
        label: '在红墙暖角盘下身子，成为古寺长住客',
        outcome: '柴房干爽，钟声绵长。你不再急着四处躲藏，成了这座山脚院落里被香客念起的常住生灵。',
        effects: {
          mood: 14,
          health: 6,
          shelterLevel: 2,
          enforcementHeat: -12,
          familiarityDelta: 12,
          role: 'temple-resident',
        },
      },
      {
        id: 'stay-wanderer',
        label: '谢过这捆稻草，仍保留随时下山的自由',
        outcome: '你爱这片清净，也记得山下红尘里的味道。院门随时为你敞着。',
        effects: { mood: 8, energy: 8, familiarityDelta: 6 },
      },
    ],
    weight: 9,
    conditions: { territories: ['temple-hill'], minFamiliarity: 55, requiredPerk: 'temple-vegetarian-bowl' },
    oncePerLife: true,
  },
  {
    id: 'ev-terr-temple-incense-rain',
    category: 'territory',
    title: '山雨里的檐铃与香烟',
    body:
      '一场山雨来得急，游人全跑下山了。整座院落只剩雨打芭蕉和屋檐铜铃叮当响，檀香混着湿松针的味道慢悠悠地飘进回廊。',
    footnote: '远离城市噪声与交通压力的环境，可显著缓解流浪动物长期的应激反应。',
    choices: [
      {
        id: 'listen-rain',
        label: '蜷在红柱底下听完整场山雨',
        outcome: '心跳第一次慢得像睡熟了一样，身上的旧乏和惊惶一点点散进雨声里。',
        effects: { energy: 12, health: 4, mood: 10, enforcementHeat: -6 },
      },
      {
        id: 'check-steps',
        label: '雨稍小便去山门外看看香客落下的果子',
        outcome: '石阶边滚着半个甜脆的红苹果，淋湿了毛却垫了肚子。',
        effects: { hunger: 10, energy: -4, mood: 4 },
      },
    ],
    weight: 8,
    conditions: { territories: ['temple-hill'] },
  },

  /* ---------------- V3.2 火车站 / 客运枢纽 ---------------- */
  {
    id: 'ev-terr-hub-warm-vent',
    category: 'territory',
    title: '地下通道的恒温排风口',
    body:
      '站前广场冷风像刀子，巡逻灯一直在闪。顺着夜班保洁阿姨指的死角，你钻进地下通道尽头那排吐着热气的{{human:排风栅栏|嗡嗡作响的暖铁窗}}后面。',
    footnote: '大型交通枢纽地下通道虽人流喧嚣、巡查严密，但恒温排风井常成为流浪动物越冬的隐秘据点。',
    choices: [
      {
        id: 'settle-vent',
        label: '记牢这处暖风死角，避开巡查强光',
        outcome: '暖气烘得胡须发软，保洁阿姨路过时还悄悄往里塞了半块没拆封的面包。',
        effects: {
          hunger: 10,
          energy: 10,
          enforcementHeat: -8,
          shelterLevel: 1,
          familiarityDelta: 8,
          incrementEncounter: { key: 'hub-cleaner' },
          grantTerritoryPerk: { perk: 'hub-vent-shelter' },
        },
      },
      {
        id: 'stay-alert',
        label: '暖一暖脚掌便趁夜退回外围绿化带',
        outcome: '这里人声太密让你本能发紧，但你已经记住了寒潮夜里的救命退路。',
        effects: { energy: 6, enforcementHeat: -4, familiarityDelta: 5 },
      },
    ],
    weight: 10,
    conditions: { territories: ['transit-hub'], minAgeMonths: 4 },
  },
  {
    id: 'ev-terr-hub-long-bus',
    category: 'territory',
    title: '发往远方的长途行李舱',
    body:
      '凌晨发车区，一辆车身沾满泥点的跨省长途大巴正敞着底部的行李舱。里面堆着暖和的麻袋，{{human:广播|高处刺耳的铁喇叭}}正一遍遍催促旅客检票，再过两分钟就要关门。',
    footnote: '交通枢纽与货运中转站是流浪动物被动或主动跨省迁徙的重要节点。',
    choices: [
      {
        id: 'board-bus',
        label: '钻进麻袋缝隙，赌一场去往外省的重开',
        outcome: '行李舱轰地合上，引擎低鸣了一整夜。再次睁眼时，车外的风和口音都换成了另一座城。',
        effects: {
          energy: -6,
          mood: 6,
          addFlag: 'hubMigrated',
          migrate: true,
        },
      },
      {
        id: 'stay-station',
        label: '退回站台阴影，不去赌那道关上的铁门',
        outcome: '大巴开走了，尾气散在夜色里。路过的返乡旅客丢给你半块烧饼。',
        effects: { hunger: 11, mood: 3, familiarityDelta: 4 },
      },
    ],
    weight: 9,
    conditions: { territories: ['transit-hub'], minAgeMonths: 6 },
    oncePerLife: true,
  },
  {
    id: 'ev-terr-hub-lost-poster',
    category: 'territory',
    title: '立柱上的寻宠启事与强光手电',
    body:
      '广场大柱子上贴着一张被风吹卷角的彩色启事，几个背大包的旅客停下来对着你看。不远处，穿制服的巡逻队员正拿着手电往这边扫来。',
    footnote: '火车站周边流动人口多、管理秩序严格，流浪动物常在高曝光与高驱离风险之间走钢丝。',
    choices: [
      {
        id: 'approach-traveler',
        label: '趁巡逻还没走近，主动靠近那位盯着你看的旅客',
        outcome: '虽然不是启事上的那只，但他立刻蹲下给你喂了肉干，还拍了视频帮你在同城转发。',
        effects: { hunger: 12, trust: 10, mood: 6, adoptionDelta: 0.05, enforcementHeat: 4 },
      },
      {
        id: 'vanish-crowd',
        label: '立刻贴着拉杆箱丛钻进阴影避开巡查',
        outcome: '你在密集的脚踝间灵活穿行，手电光只在你尾巴尖后扫了个空。',
        effects: { energy: -5, enforcementHeat: -8, familiarityDelta: 6 },
      },
    ],
    weight: 8,
    conditions: { territories: ['transit-hub'] },
  },

  /* ---------------- V3.2 地下车库 / 高端小区外围 ---------------- */
  {
    id: 'ev-terr-garage-warm-hood',
    category: 'territory',
    title: '刚熄火的滚烫引擎盖',
    body:
      '外面刮着刺骨的冷风，一辆黑色轿车刚倒进车位熄火。底盘和轮毂上方散出让人几乎站不住脚的{{human:引擎余温|令人发困的滚烫暖浪}}，可你隐约听见车主提着袋子说「十分钟后还要出门」。',
    footnote: '冬季钻入热车发动机舱取暖是城市流浪猫最致命的隐形陷阱之一，车辆再次启动极易造成重伤或死亡。',
    choices: [
      {
        id: 'resist-hood',
        label: '强忍暖意退离车底，去通风井墙角蜷着',
        outcome: '不到十分钟，那辆车果然轰鸣着重新发动倒出车位。你抖着毛站在柱子后，庆幸自己没钻进去。',
        effects: {
          energy: -4,
          mood: 5,
          familiarityDelta: 10,
          addFlag: 'garageEngineDodged',
        },
      },
      {
        id: 'crawl-wheel',
        label: '实在太冷了，钻上温暖的轮胎顶眯一会儿',
        outcome: '滚烫的铁壳暖得骨头都松了，你在引擎声响起前的最后一秒惊醒跃下，吓得心跳发狂。',
        effects: { energy: 10, health: 3, mood: 4 },
        risk: {
          chance: 0.35,
          healthLoss: 18,
          message: '引擎突然轰鸣，皮带和车轮把你狠狠甩了出来，疼得几乎爬不起来。',
          injury: true,
        },
      },
    ],
    weight: 10,
    conditions: { territories: ['underground-garage'], months: [11, 12, 1, 2, 3] },
  },
  {
    id: 'ev-terr-garage-guard-box',
    category: 'territory',
    title: '门岗暖风机旁的旧纸板',
    body:
      '地库入口的保安亭亮着昏黄的小灯。夜班大叔见你蹲在柱子后发抖，没有拿棍子赶，反倒把快递站多出来的厚纸板折了个窝，推在岗亭背风的暖风口边。',
    footnote: '高管控社区中，一线物业与保安的默许照拂，往往是流浪动物在地下车库安全度冬的唯一合法缝隙。',
    choices: [
      {
        id: 'accept-corner',
        label: '轻轻走过去趴进纸板，记住这位大叔的脚步',
        outcome: '岗亭边听不见车轮紧逼的声音，大叔值班喝水时还顺手给你倒了一盖温水。',
        effects: {
          energy: 12,
          health: 4,
          trust: 10,
          mood: 8,
          enforcementHeat: -10,
          shelterLevel: 2,
          familiarityDelta: 8,
          incrementEncounter: { key: 'garage-guard' },
          grantTerritoryPerk: { perk: 'garage-guard-corner' },
        },
      },
      {
        id: 'stay-pillar',
        label: '不敢离岗亭太近，只在柱子后远远谢过',
        outcome: '大叔没强求，把纸板往你那边又踢近了两步，自己坐回亭子里看监控。',
        effects: { energy: 6, trust: 4, enforcementHeat: -5, familiarityDelta: 4 },
      },
    ],
    weight: 9,
    conditions: { territories: ['underground-garage'], minAgeMonths: 4 },
  },
  {
    id: 'ev-terr-garage-owner-chat',
    category: 'territory',
    title: '电梯厅外的业主群照片',
    body:
      '地库电梯门「叮」一声滑开，提着生鲜袋的年轻业主一眼看见缩在玻璃门外的你。他蹲下来轻声问你是不是哪家跑出来的，随即拍了张照片发进亮着红点的{{human:业主群|一串不断弹出的字框}}。',
    footnote: '封闭式高端社区业主群转发效率极高，一旦引发集体关注，常能在短时间内促成寻主或接力领养。',
    choices: [
      {
        id: 'show-gentle',
        label: '往前走两步，轻声叫唤让镜头看清你的眼神',
        outcome: '不到半小时，就有另一位住户提着口粮和旧毛巾下楼来找你，群里好几个人在问领养条件。',
        effects: { hunger: 14, trust: 14, mood: 8, adoptionDelta: 0.08, enforcementHeat: 2 },
      },
      {
        id: 'retreat-ramp',
        label: '怕招来物业驱赶，转身躲回坡道暗处',
        outcome: '那位业主把一盒熟肉留在电梯厅外才上楼，你等四周没人了才出来吃干净。',
        effects: { hunger: 12, enforcementHeat: -4, mood: 3 },
      },
    ],
    weight: 9,
    conditions: { territories: ['underground-garage'] },
  },
];
