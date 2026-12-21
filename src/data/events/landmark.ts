import type { GameEvent } from '../../types';

/**
 * 30 条地点特殊递进事件：固定地标人物 × 跨月偶遇 × 加权随机 × 领地持续状态。
 * 高校 9 条 + 沿河桥洞 5 条 + 其余 6 类微领地共 16 条，猫狗按真实生态分轨。
 * 每一条均为逐字手写，禁止任何模板拼接。
 */
export const LANDMARK_EVENTS: GameEvent[] = [
  /* ================= A. 高校园区（campus）9 条 ================= */
  {
    id: 'ev-lm-campus-cat-tnr',
    category: 'territory',
    title: '教学楼花坛边的诱捕笼',
    body:
      '花坛边放着一个铁丝笼子，里面有一碟{{human:罐头|很香很软的东西}}，笼门用一根细木条虚掩着。穿马甲的学生蹲在几米外，压低声音商量着什么。你闻得到那碟罐头，也闻得到笼子上的消毒水味。',
    footnote: '高校动物保护社团的 TNR 行动通常在期末前集中开展：诱捕、绝育、剪耳标记后放回原地，是校园猫数量控制的主流做法。',
    choices: [
      {
        id: 'slip-in',
        label: '钻进去吃那碟罐头',
        outcome: '你吃完了整碟罐头。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'tnr-smooth',
            weight: 75,
            outcome: '笼门落下的时候你还没吃完。再醒来时，耳边多了一圈消毒水味，左耳缺了一个小角，肚子上一道缝线有点痒。有人把你放回花坛边，轻声说了句「回去吧」。',
            effects: { neutered: true, health: -4, trust: 6, adoptionDelta: 0.04, energy: -6 },
            footnote: '剪耳是国际通用的绝育标记，左耳平剪一角，让管理者在远处就能识别这只猫已经被处理过，避免二次诱捕。',
          },
          {
            id: 'tnr-heavy',
            weight: 25,
            outcome: '麻药对你反应很重。你在社团的纸箱里缓了两天，吐过一次，水碗一直凑在你鼻子边。放你出来的时候，那个学生摸了摸你的左耳——缺了一个小角。',
            effects: { neutered: true, health: -10, energy: -8, trust: 3 },
            footnote: '个体对麻醉的耐受差异很大，体弱或年幼的猫术后恢复期更长，负责任的社团会留观到能自主进食再放归。',
          },
        ],
      },
      {
        id: 'keep-away',
        label: '绕开铁丝网，从草坪另一头走',
        outcome: '你贴着地皮从草坪另一头绕了过去。身后的商量声没有停，但你已经走出它们的抛物线。',
        effects: { socialDelta: -6, enforcementHeat: -2, energy: -3 },
      },
    ],
    weight: 11,
    conditions: { species: 'cat', territories: ['campus'], forbidFlag: 'neutered', minAgeMonths: 6 },
    oncePerLife: true,
  },
  {
    id: 'ev-lm-campus-cat-feeder',
    category: 'territory',
    title: '宿舍楼下的固定猫碗',
    body:
      '五号楼下的自行车棚角放着两只碗，一只是陶瓷的，一只是塑料的，塑料碗底压着一张手写排班表。下课铃响起来的时候，有人会准时走过来，弯腰把碗里的旧粮倒掉、换上新粮。',
    footnote: '校园定点投喂点多由社团排班维护，碗的位置和补粮时间高度固定；这也是流浪猫在学期内能稳定摄入营养的原因。',
    choices: [
      {
        id: 'queue-at-bell',
        label: '踩着下课铃声去蹲碗',
        outcome: '你在铃声落地前赶到了碗边。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'first-scoop',
            weight: 100,
            when: { maxEncounter: { key: 'campus-feeder', count: 1 } },
            outcome: '换粮的女生看见你，放慢了动作，把新粮倒得很满。她退开两步，蹲下来看你吃，没有伸手摸。',
            effects: { hunger: 16, trust: 5, mood: 5, incrementEncounter: { key: 'campus-feeder' } },
          },
          {
            id: 'regular-bowl',
            weight: 100,
            when: { minEncounter: { key: 'campus-feeder', count: 2 } },
            outcome: '你已经认得这一趟的脚步声，她也认得你的花色。排班表上多了一行小字——你成了这个投喂点的编制成员，碗不再只是碰运气。',
            effects: {
              hunger: 18,
              trust: 7,
              mood: 7,
              familiarityDelta: 5,
              incrementEncounter: { key: 'campus-feeder' },
              grantTerritoryPerk: { perk: 'campus-feeding' },
            },
            footnote: '被排班表记录意味着稳定供给的开始；对校园猫来说，一张表比一句口头的喜欢可靠得多。',
          },
        ],
      },
      {
        id: 'lick-leftovers',
        label: '等没人时再过来舔碗底',
        outcome: '你等到脚步声走远，才从车棚阴影里出来，把碗底剩下的粮末舔干净。',
        effects: { hunger: 6, socialDelta: -4, enforcementHeat: -1, energy: -2 },
      },
    ],
    weight: 11,
    conditions: { species: 'cat', territories: ['campus'], months: [3, 4, 5, 6, 9, 10, 11, 12] },
  },
  {
    id: 'ev-lm-campus-cat-photo',
    category: 'territory',
    title: '图书馆台阶上的手机镜头',
    body:
      '你趴在图书馆正门的台阶上晒太阳。一个背着帆布包的学生在你面前蹲下来，举着手机，镜头对准你，迟迟没有按下去，嘴里念着「别动别动，就这个角度」。',
    footnote: '校园动物的影像传播速度极快，一张照片从朋友圈到校园墙往往只需要几分钟，而动物对走红这件事毫无准备。',
    choices: [
      {
        id: 'stay-still',
        label: '趴着不动，任由对方拍',
        outcome: '你把下巴搁在爪子上，尾巴尖轻轻晃。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'souvenir',
            weight: 45,
            outcome: '她拍完发了条朋友圈，配文只有两个字「期末」。起身前从帆布包里拆了条猫条，撕开摆在台阶上。',
            effects: { hunger: 10, trust: 5, mood: 6, energy: -1 },
          },
          {
            id: 'gone-viral',
            weight: 30,
            when: { forbidFlag: 'internetFamous' },
            outcome: '照片当晚被转上校园墙和短视频平台，配文是「图书馆学长又来监考了」。第二天开始，台阶边多出好几个不同的饭碗，也有人隔着三米举着手机等你抬头。',
            effects: {
              addFlag: 'internetFamous',
              gainName: { name: '图书馆学长', giver: '举手机的学生' },
              adoptionDelta: 0.05,
              trust: 8,
              enforcementHeat: 6,
              mood: 5,
            },
            footnote: '校园网红猫的走红几乎都始于一张随手拍；关注转化为领养的同时，也带来了围观与打扰。',
          },
          {
            id: 'pass-by-shots',
            weight: 25,
            outcome: '她连拍几张说「发给室友看看」，摸了摸你的下巴就走了。台阶重新安静下来。',
            effects: { mood: 4, trust: 2 },
          },
        ],
      },
      {
        id: 'turn-back',
        label: '转过身，只留一个背影',
        outcome: '你把头转开，只给她一个圆滚滚的后脑勺。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'quiet-sun',
            weight: 80,
            outcome: '她笑着收起手机。你把这一段太阳安安静静晒完了。',
            effects: { energy: 6, mood: 4 },
          },
          {
            id: 'cold-face-viral',
            weight: 20,
            when: { forbidFlag: 'internetFamous' },
            outcome: '那个背影当晚出现在校园墙上，标题叫「高冷学长拒绝营业」。评论区吵着要给它续费阳光位。',
            effects: {
              addFlag: 'internetFamous',
              gainName: { name: '冷面学长', giver: '发帖的学生' },
              adoptionDelta: 0.03,
              socialDelta: -5,
              enforcementHeat: 3,
            },
            footnote: '「高冷」人设在传播里比亲人更吃香，但被围观的是动物自己，它只是不想被打扰而已。',
          },
        ],
      },
    ],
    weight: 10,
    conditions: { species: 'cat', territories: ['campus'] },
  },
  {
    id: 'ev-lm-campus-dog-guard',
    category: 'territory',
    title: '东门岗亭与巡逻电瓶车',
    body:
      '东门岗亭里的老保安有一支哨子，岗亭外停着两辆巡逻电瓶车。你要进教学区，必须从这道门旁边的视野里走过去。',
    footnote: '高校对流浪犬的管理远比对猫严格：登记、驱赶乃至集中收容都更常见，能否被个别保安默许，往往取决于长期表现。',
    choices: [
      {
        id: 'walk-past',
        label: '贴着围栏从东门走',
        outcome: '你压低身体，贴着围栏的阴影走。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'shooed-out',
            weight: 55,
            when: { maxEncounter: { key: 'campus-dog-guard', count: 1 } },
            outcome: '哨子响了。年轻的保安挥着手把你往外赶，你从侧门退出去，围栏外是另一条更吵的路。',
            effects: { energy: -6, enforcementHeat: 4, mood: -2, incrementEncounter: { key: 'campus-dog-guard' } },
          },
          {
            id: 'whistle-only',
            weight: 45,
            when: { maxEncounter: { key: 'campus-dog-guard', count: 1 } },
            outcome: '老保安吹了一声哨，但没起身。他看了你一眼，又低头看他的收音机。你放慢脚步，从电瓶车后面绕了过去。',
            effects: { energy: -3, mood: -1, incrementEncounter: { key: 'campus-dog-guard' } },
          },
          {
            id: 'recognized',
            weight: 100,
            when: { minEncounter: { key: 'campus-dog-guard', count: 2 } },
            outcome: '老保安认出你了——不咬人，不追电瓶车，也不朝学生叫。他朝岗亭外那只遮雨棚抬了抬下巴，默许你趴在那里。偶尔夜班，他会掰半个冷馒头放在棚柱下。',
            effects: { hunger: 10, enforcementHeat: -6, familiarityDelta: 6, trust: 5, mood: 5, incrementEncounter: { key: 'campus-dog-guard' } },
            footnote: '保安的默许是高校流浪犬最现实的生存许可；它不是制度，是某个具体的人记住了一只具体的狗。',
          },
        ],
      },
      {
        id: 'use-west-gate',
        label: '多绕一段，从人流少的侧门走',
        outcome: '你多走了一刻钟，从没什么人的侧门进去。哨子声没响，但这段路并不轻松。',
        effects: { energy: -8, familiarityDelta: -2 },
      },
    ],
    weight: 11,
    conditions: { species: 'dog', territories: ['campus'] },
  },
  {
    id: 'ev-lm-campus-dog-runner',
    category: 'territory',
    title: '操场外围夜跑者的半根烤肠',
    body:
      '晚上十点，操场外围的跑道灯只开一半。夜跑的人一拨一拨过去，车棚角放着一个塑料水盆——不知道是谁放的，但一直有水。食堂后门的方向，偶尔飘出包子的味道。',
    footnote: '高校周边对流浪狗的零散投喂往往来自夜跑学生与食堂后门员工，供给不稳定，但胜在常年有人经过。',
    choices: [
      {
        id: 'wait-two-meters',
        label: '摇着尾巴，隔两米等',
        outcome: '你在跑道边的安全距离外坐好，尾巴扫着地面。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'runner-sausage',
            weight: 60,
            when: { maxEncounter: { key: 'campus-dog-feeder', count: 1 } },
            outcome: '一个夜跑的学生停下来，把手里没吃完的半根淀粉肠丢给你，喘着气说「慢点吃」。你三口吞完，他跑远了。',
            effects: { hunger: 12, trust: 4, mood: 4, incrementEncounter: { key: 'campus-dog-feeder' } },
          },
          {
            id: 'canteen-bun',
            weight: 40,
            when: { maxEncounter: { key: 'campus-dog-feeder', count: 1 } },
            outcome: '食堂后门的阿姨拎着垃圾袋出来，看见你，转身回去拿了个包子，掰开凉在台阶上才走。',
            effects: { hunger: 13, trust: 5, mood: 4, incrementEncounter: { key: 'campus-dog-feeder' } },
          },
          {
            id: 'regular-post',
            weight: 100,
            when: { minEncounter: { key: 'campus-dog-feeder', count: 2 } },
            outcome: '车棚角多了半袋狗粮和一块垫子。水盆每天有人换水——夜跑的和后门的默契地接了力。你在这里有了一个没人签字的编制。',
            effects: {
              hunger: 16,
              trust: 8,
              mood: 6,
              familiarityDelta: 5,
              incrementEncounter: { key: 'campus-dog-feeder' },
              grantTerritoryPerk: { perk: 'campus-feeding' },
            },
            footnote: '多个零散投喂者无组织的接力，常常比单一投喂点更抗风险：一个人毕业了，还有下一个。',
          },
        ],
      },
      {
        id: 'check-water',
        label: '自己去车棚角找水盆',
        outcome: '你凑到水盆边喝了个够。水有点树叶味，但是活的、凉的水。',
        effects: { energy: 2, hunger: 3, familiarityDelta: 2 },
      },
    ],
    weight: 11,
    conditions: { species: 'dog', territories: ['campus'], months: [3, 4, 5, 6, 9, 10, 11, 12] },
  },
  {
    id: 'ev-lm-campus-dog-viral',
    category: 'territory',
    title: '蹭课听完一节大课，上了表白墙',
    body:
      '阶梯教室后门没关严，暖气从门缝里涌出来。你溜进去趴在最后一排的暖气片旁，听完了一整节高数课。下课铃响时，前排有个学生回过头举起了手机。',
    footnote: '狗进入教学楼的容忍度远低于猫，一旦被影像记录并传播，关注很快会转化为保卫处的排查压力。',
    choices: [
      {
        id: 'look-then-sleep',
        label: '抬头看一眼镜头，再睡',
        outcome: '你抬起头看了那个镜头一眼，又把下巴放回爪子上。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'wall-famous',
            weight: 60,
            outcome: '照片当晚冲上校园表白墙和同城热榜：「高数教室惊现编外学委，听懂了但不说话」。第二天教学楼门口多了两倍的人举着手机，保卫处的电瓶车也开始在后门停留。',
            effects: {
              addFlag: 'internetFamous',
              gainName: { name: '高数大黄', giver: '蹭课的学生' },
              adoptionDelta: 0.05,
              enforcementHeat: 12,
              trust: 6,
              mood: 4,
            },
            footnote: '流浪犬的曝光是双刃剑：热度的另一面是管理压力，高校保卫部门对「网红狗」的处置通常比对猫快得多。',
          },
          {
            id: 'quiet-exit',
            weight: 40,
            outcome: '课间，一个学生蹲下来塞给你半根火腿肠，把你从后门轻轻送了出去，顺手带上了门。没有拍照，没有闹大。',
            effects: { hunger: 10, trust: 4, mood: 4, energy: -2 },
          },
        ],
      },
      {
        id: 'leave-before-bell',
        label: '趁下课人潮前先溜走',
        outcome: '你在铃声响起前从后门退了出去。暖气留在身后，教室里那一节的困意也留在身后。',
        effects: { energy: -4, enforcementHeat: -2 },
      },
    ],
    weight: 9,
    conditions: { species: 'dog', territories: ['campus'], forbidFlag: 'internetFamous', minAgeMonths: 8 },
  },
  {
    id: 'ev-lm-campus-viral-fans',
    category: 'territory',
    title: '慕名而来的手机与罐头',
    body:
      '自从那张照片传开之后，你常趴着的地方总有人「顺路」经过。有人举着手机小声直播，有人拎着袋子在几步外踌躇。今天，一共有四拨人在你附近停下。',
    footnote: '网红动物的围观流量会自我强化：越多人拍，越多人来拍。应激反应在这种持续注视下缓慢累积，几乎不可逆。',
    choices: [
      {
        id: 'greet-fans',
        label: '走近，配合营业',
        outcome: '你站起来，朝最近的人走过去。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'true-fan-cat',
            weight: 55,
            when: { species: 'cat' },
            outcome: '一个女生单膝蹲下来，从保温袋里拿出一罐主食罐和一袋冻干，摆在纸碟上。她说自己是看了帖子来的，问身边的人「能领养吗，流程是什么」。你吃得很慢，听得半懂。',
            effects: { hunger: 20, trust: 10, mood: 8, adoptionDelta: 0.04, enforcementHeat: 2 },
            footnote: '网红猫获得领养咨询的概率显著升高，但线下「探望」与真实领养之间，还隔着宿舍规定与毕业季。',
          },
          {
            id: 'true-fan-dog',
            weight: 55,
            when: { species: 'dog' },
            outcome: '一个男生拎着鸡胸肉和牵引绳来了。他把肉撕成小块喂你，蹲在地上问了很多人一句话：「这狗有人管吗？没人管我登记试试。」你摇着尾巴把肉吃完了。',
            effects: { hunger: 20, trust: 10, mood: 8, adoptionDelta: 0.04, enforcementHeat: 2 },
            footnote: '对流浪犬而言，领养意向出现得快，卡在审批和管理规定上的概率也更高。',
          },
          {
            id: 'flash-crowd',
            weight: 45,
            outcome: '人越聚越多。闪光灯在你脸上炸开，有人伸手把你整个抱离地面摆姿势，你挣脱的时候爪子打滑，撞在台阶角上。人群发出笑声，没有人意识到出了问题。',
            effects: { mood: -12, energy: -10, health: -4, trust: -5, enforcementHeat: 4 },
            risk: { chance: 0.25, healthLoss: 8, message: '那一撞让你瘸了两天。', injury: true },
            footnote: '强行抱起与闪光灯是网红动物应激与外伤的第一来源，「喜欢」不等于「会相处」。',
          },
        ],
      },
      {
        id: 'hide-bush',
        label: '钻进灌木丛，今天不见客',
        outcome: '你从灌木缝隙里看着人群等了一会儿，散了。树叶上有昨夜的雨水，凉得很舒服。你保全了今天的心情，也保全了爪子。',
        effects: { mood: 3, enforcementHeat: -3, energy: -2 },
      },
    ],
    weight: 9,
    conditions: { territories: ['campus'], requiredFlag: 'internetFamous' },
  },
  {
    id: 'ev-lm-campus-viral-crackdown',
    category: 'territory',
    title: '公告栏新贴的《清理通知》',
    body:
      '公告栏上贴了一张盖章的纸：「近期校园内流浪动物聚集、投喂点卫生问题突出……将组织集中清理」。纸边还压着四个图钉。投喂点的碗今天没出现，风把一张传单吹到你脚边。',
    footnote: '网红聚集效应带来的垃圾与投诉，是校园清理行动最常见的触发条件；通知贴出后，留给动物的窗口通常只有几天。',
    choices: [
      {
        id: 'move-out',
        label: '趁天黑搬去附近街区避风头',
        outcome: '你连夜翻过围栏，搬到了墙外的街区。风头最紧的那几天，你睡在陌生的屋檐下，但岗亭的哨声再也没有追过来。',
        effects: { changeTerritory: 'random-adjacent', enforcementHeat: -18, energy: -8, mood: -3 },
        footnote: '清理行动前主动转移，是流浪动物最常见的应对方式；代价是放弃所有积累的熟悉度。',
      },
      {
        id: 'hold-ground',
        label: '死守老地盘，躲着巡逻队',
        outcome: '你白天躲进配电房后面，夜里才出来喝水。巡逻队的电瓶车一天过四趟。第七天，投喂点的碗被收走了，垫子也没了——这里的位置，暂时不再属于你。',
        effects: { revokeTerritoryPerk: { perk: 'campus-feeding' }, enforcementHeat: 10, health: -6, mood: -6, hunger: -6 },
        footnote: '清理通常先收投喂容器、再处理动物；碗被收走意味着定点供给被切断，而不是那个人不再来了。',
      },
    ],
    weight: 8,
    conditions: { territories: ['campus'], requiredFlag: 'internetFamous', minEnforcementHeat: 35 },
    oncePerLife: true,
  },
  {
    id: 'ev-lm-campus-vacation-drought',
    category: 'territory',
    title: '拉上卷帘门的食堂与积灰饭盆',
    body:
      '放假了。食堂卷帘门拉到底，宿舍楼下的碗三天没人动，粮面上落了一层杨絮。排班表还贴在车棚柱子上，被风掀起一角，又落下。',
    footnote: '高校定点投喂随校历起落：寒暑假断供期是校园动物体重与免疫的低谷，也是它们向校外扩散的高峰。',
    choices: [
      {
        id: 'search-water',
        label: '去翻找留校保安、宿管留下的水盆',
        outcome: '你沿着熟悉的路线把所有可能出水的地方闻了一遍。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'left-behind',
            weight: 45,
            outcome: '实验楼后门遇到一个留校备考的学生。他看见你，回宿舍倒了满满一捧粮下来，蹲在旁边看你吃完才走。「就当替它们值班了。」他说。',
            effects: { hunger: 14, trust: 3, mood: 4 },
          },
          {
            id: 'muddy-water',
            weight: 55,
            outcome: '只有水盆底剩了小半碗浑水，水面浮着两层灰。你喝了，肚子还是空的。',
            effects: { hunger: 2, mood: -2, health: -1 },
          },
        ],
      },
      {
        id: 'leave-campus',
        label: '不等开学了，往校外挪一挪',
        outcome: '你翻出围墙，沿着放暑假的街道往人声走。这个饭盆留在原地积灰——但你知道开学它会再满起来，位置你记得牢牢的。',
        effects: { changeTerritory: 'random-adjacent', energy: -6, mood: -2 },
        footnote: '假期向校外扩散的动物大多在开学后回流；投喂点的记忆能跨越整整一个假期。',
      },
    ],
    weight: 10,
    conditions: { territories: ['campus'], months: [1, 2, 7, 8], requiredPerk: 'campus-feeding' },
  },

  /* ================= B. 沿河桥洞 / 绿道（riverbank-bridge）5 条 ================= */
  {
    id: 'ev-lm-river-angler-early',
    category: 'territory',
    title: '夜钓灯下的塑料钓箱',
    body:
      '桥墩下支着一盏蓝白色的夜钓灯，灯下的塑料钓箱上坐着一个人，烟头在脚边攒了七八个。水面上的浮漂一动不动，你和浮漂一起盯着它。',
    footnote: '夜钓集中在城市河段的桥洞与绿道，钓获的稳定性极低；对桥区动物来说，钓鱼佬是随机但反复出现的蛋白来源。',
    choices: [
      {
        id: 'watch-float',
        label: '蹲在钓箱边，安静盯浮漂',
        outcome: '你在钓箱另一侧卧下来，学着他的样子盯着水面。时间在浮漂上变得很慢。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'big-fish',
            weight: 25,
            outcome: '浮漂猛地沉下去。他起竿、收线，一条巴掌大的鲫鱼在灯下拍打。他乐呵呵地摘下一段鱼腹肉甩给你：「今天你比我有口福。」',
            effects: { hunger: 22, health: 4, mood: 8, trust: 6, incrementEncounter: { key: 'river-angler' } },
          },
          {
            id: 'small-fish',
            weight: 45,
            outcome: '收竿时桶里只有几条小麦穗和白条。他挑了两条小的丢在石板上给你，自己叹着气收家伙。刺多，但你吃得仔细。',
            effects: { hunger: 12, trust: 4, mood: 4, incrementEncounter: { key: 'river-angler' } },
          },
          {
            id: 'no-fish',
            weight: 30,
            outcome: '一整晚，浮漂像钉在水面上。收竿时他哭笑不得地叹了口气，伸手摸了摸你的脑袋，又把保温杯盖里的凉白开倒在你面前：「兄弟，今天都别指望了。」',
            effects: { hunger: 2, trust: 5, mood: 3, incrementEncounter: { key: 'river-angler' } },
            footnote: '空军（钓不到鱼）在野钓中是常态；固定守钓位的动物，往往比钓鱼佬本人更早接受这个事实。',
          },
        ],
      },
      {
        id: 'snatch-run',
        label: '趁他上饵，猛叼一条就跑',
        outcome: '你从鱼护里叼了一条就窜。身后抄网杆砸在石板上，骂声追出去很远。鱼是好鱼，这顿吃得不太体面。',
        effects: { hunger: 14, trust: -10, socialDelta: -6, mood: 3 },
        risk: { chance: 0.2, healthLoss: 9, message: '抄网杆扫到你的后腰，你疼得跑歪了两步。', injury: true },
      },
    ],
    weight: 11,
    conditions: { territories: ['riverbank-bridge'], maxEncounter: { key: 'river-angler', count: 2 } },
  },
  {
    id: 'ev-lm-river-angler-cat-kibble',
    category: 'territory',
    title: '钓箱夹层里多出的那袋猫粮',
    body:
      '你又来了，他也来了。这一次，钓箱夹层里露出一角花花绿绿的袋子——他开始夜钓时随身带一袋猫粮和一个小铁碗。渔获靠天，他不打算让你也靠天。',
    footnote: '长期喂固定流浪猫的人会自发调整策略：从「碰运气分渔获」变成「自备口粮」，这是投喂关系稳定化的标志。',
    choices: [
      {
        id: 'sit-by-chair',
        label: '蹭蹭他的折叠椅，坐下等',
        outcome: '你用侧脸蹭了蹭他的折叠椅腿，然后在他脚边卧下。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'bond-first',
            weight: 100,
            when: { maxEncounter: { key: 'river-angler', count: 3 } },
            outcome: '他低头看了你一眼，把铁碗摆在钓箱旁，倒了小半碗粮。「以后我夜钓，你监工。」折叠椅旁边，从今晚起有了你的位置。',
            effects: {
              hunger: 20,
              mood: 8,
              trust: 6,
              adoptionDelta: 0.025,
              incrementEncounter: { key: 'river-angler' },
              grantTerritoryPerk: { perk: 'river-angler-bond' },
              gainName: { name: '护竿员', giver: '夜钓的老周' },
            },
            footnote: '给流浪猫起名字的人，持续投喂率远高于不起名的；名字是关系被记住的形式。',
          },
          {
            id: 'kibble-full',
            weight: 50,
            when: { minEncounter: { key: 'river-angler', count: 4 } },
            outcome: '今晚又是空军。他叹着气把整碗猫粮倒满，推到你面前：「亏得带了粮，不然咱俩今天都得喝西北风。」',
            effects: { hunger: 20, mood: 8, trust: 6, adoptionDelta: 0.025, incrementEncounter: { key: 'river-angler' } },
          },
          {
            id: 'fish-and-kibble',
            weight: 35,
            when: { minEncounter: { key: 'river-angler', count: 4 } },
            outcome: '今晚钓了两条鲫鱼。他把鱼腹最嫩的那段挑出来，拌进猫粮里。铁碗里油亮亮的，是双拼大餐。',
            effects: { hunger: 26, health: 5, mood: 12, trust: 7, incrementEncounter: { key: 'river-angler' } },
          },
          {
            id: 'churu-chat',
            weight: 15,
            when: { minEncounter: { key: 'river-angler', count: 4 } },
            outcome: '他除了粮还带了两根猫条。挤猫条的时候他絮絮叨叨说起家里的事——儿子不爱跟他说话，鱼也没咬钩。「就你陪我坐着。」你把猫条吃得很慢。',
            effects: { hunger: 16, mood: 14, trust: 10, adoptionDelta: 0.04, incrementEncounter: { key: 'river-angler' } },
          },
        ],
      },
    ],
    weight: 10,
    conditions: { species: 'cat', territories: ['riverbank-bridge'], minEncounter: { key: 'river-angler', count: 3 } },
  },
  {
    id: 'ev-lm-river-angler-dog-treat',
    category: 'territory',
    title: '折叠椅旁的火腿肠与分装狗粮',
    body:
      '他知道小鱼刺会卡嗓子。今晚的钓箱旁边多了个布袋：镇口小卖部的火腿肠、两个馒头、一袋按顿分装好的狗粮。他拍拍身边的水泥地，示意你卧在他身后。',
    footnote: '给流浪狗备粮的人常会避免喂带刺渔获；犬类被鱼刺卡喉后自愈率低，熟人投喂者大多知道这一点。',
    choices: [
      {
        id: 'watch-his-back',
        label: '趴在他脚边，替他看夜',
        outcome: '你转了一圈，卧在他身后、面朝堤岸的方向。装备箱交给你了。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'bond-first',
            weight: 100,
            when: { maxEncounter: { key: 'river-angler', count: 3 } },
            outcome: '他撕开一根火腿肠整根递给你，又把分装狗粮倒进随行的塑料碗里。「行，夜钓保镖，就这么定了。」从今晚起，这个钓位有你一个岗。',
            effects: {
              hunger: 20,
              mood: 8,
              trust: 6,
              adoptionDelta: 0.025,
              incrementEncounter: { key: 'river-angler' },
              grantTerritoryPerk: { perk: 'river-angler-bond' },
              gainName: { name: '夜钓保镖', giver: '夜钓的老周' },
            },
            footnote: '让狗「上岗」是犬类建立关系的方式：有职责的狗，比被单纯投喂的狗更稳定地留在一个地方。',
          },
          {
            id: 'kibble-set',
            weight: 50,
            when: { minEncounter: { key: 'river-angler', count: 4 } },
            outcome: '分装狗粮倒得满满的，配半个热馒头。他空军了，但你没有。',
            effects: { hunger: 20, mood: 8, trust: 6, adoptionDelta: 0.025, incrementEncounter: { key: 'river-angler' } },
          },
          {
            id: 'sausage-feast',
            weight: 35,
            when: { minEncounter: { key: 'river-angler', count: 4 } },
            outcome: '他剥了两根火腿肠切进馒头片里，蹲在炉子架上烤得冒油。河边夜风都是香的。',
            effects: { hunger: 26, health: 5, mood: 12, trust: 7, incrementEncounter: { key: 'river-angler' } },
          },
          {
            id: 'boneless-fish',
            weight: 15,
            when: { minEncounter: { key: 'river-angler', count: 4 } },
            outcome: '今晚中了条大鲈鱼。他把刺一根根剔干净，把整块蒜瓣肉推到你面前，自己就着咸菜啃馒头。',
            effects: { hunger: 16, mood: 14, trust: 10, adoptionDelta: 0.04, incrementEncounter: { key: 'river-angler' } },
          },
        ],
      },
    ],
    weight: 10,
    conditions: { species: 'dog', territories: ['riverbank-bridge'], minEncounter: { key: 'river-angler', count: 3 } },
  },
  {
    id: 'ev-lm-river-angler-flood',
    category: 'territory',
    title: '涨水后的空钓位与塑料袋干粮',
    body:
      '汛期的河水浑黄，漫过了他常坐的第三级石阶。钓位空着，只有水面上漂着的枯枝。你在桥墩高处闻到一点不一样的东西——一块干砖下面，压着一个系紧的塑料袋。',
    footnote: '汛期河段禁止垂钓，熟悉水情的钓鱼佬会提前转移；给定点投喂的动物留粮，是这段关系里最像「家人」的部分。',
    choices: [
      {
        id: 'check-high-brick',
        label: '去桥墩高处找他留的干粮',
        outcome: '你跳上桥墩高处的干砖，把塑料袋拖出来撕开。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'cat-pack',
            weight: 100,
            when: { species: 'cat' },
            outcome: '袋子里是一袋真空装的猫粮，还有一张揉皱的纸条：「涨水别下来。」他在汛期前就来留过粮了。',
            effects: { hunger: 18, mood: 8, trust: 4 },
          },
          {
            id: 'dog-pack',
            weight: 100,
            when: { species: 'dog' },
            outcome: '袋子里是分装的狗粮、两根火腿肠，还有一张揉皱的纸条：「涨水别下来，往堤上走。」他在汛期前就来留过粮了。',
            effects: { hunger: 18, mood: 8, trust: 4 },
          },
        ],
      },
      {
        id: 'leave-river',
        label: '趁水没漫上来，先搬到高处街巷',
        outcome: '你沿着堤顶往城区方向走，在一处市场的后巷安顿下来。河让你先欠着，等水退了再回来。',
        effects: { changeTerritory: 'random-adjacent', energy: -6, mood: -2 },
      },
    ],
    weight: 9,
    conditions: { territories: ['riverbank-bridge'], requiredPerk: 'river-angler-bond', months: [6, 7, 8] },
  },
  {
    id: 'ev-lm-river-angler-photo',
    category: 'territory',
    title: '「钓鱼佬的监工」上了同城短视频',
    body:
      '旁边钓位的钓友举着手机，拍你一本正经盯着浮漂的背影，配乐配了字幕。他念给你听：「比我都上心。」然后按了发布。',
    footnote: '「宠物监督人类」类短视频是同城流量的常青题材；钓点动物的走红大多始于这类偶然的侧拍。',
    choices: [
      {
        id: 'keep-staring',
        label: '继续端坐，盯你的漂',
        outcome: '你没有理会镜头，浮漂动了没有，比镜头重要。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'local-fame',
            weight: 55,
            outcome: '视频只在本地钓友群里传开了。接下来半个月，好几个陌生钓位的人看见你都招呼一声「监工来了」，顺手分你一口鱼或者半根火腿肠。',
            effects: { hunger: 12, trust: 6, familiarityDelta: 8 },
          },
          {
            id: 'break-out',
            weight: 45,
            outcome: '视频被同城号转发，冲上了热榜。评论区在猜你到底是哪座桥的，有人已经按图索骥来桥洞找你合影。老周把你的名字喊得越来越顺口——「浮漂监工」。',
            effects: {
              addFlag: 'internetFamous',
              gainName: { name: '浮漂监工', giver: '拍视频的钓友' },
              adoptionDelta: 0.04,
              enforcementHeat: 5,
              mood: 5,
            },
            footnote: '桥区走红比校园温和：围观密度低、管理介入少，但领养咨询也更少——流量到这里就停了。',
          },
        ],
      },
      {
        id: 'duck-under-box',
        label: '躲到钓箱后面，不接这个戏',
        outcome: '你绕到钓箱后面趴下。镜头拍到的只剩一个背影和一双耳朵。钓友笑了笑，收了手机。',
        effects: { mood: -1, trust: -2 },
      },
    ],
    weight: 8,
    conditions: { territories: ['riverbank-bridge'], minEncounter: { key: 'river-angler', count: 2 }, forbidFlag: 'internetFamous' },
    oncePerLife: true,
  },

  /* ================= C1. 老小区墙根（old-compound）3 条 ================= */
  {
    id: 'ev-lm-compound-auntie-early',
    category: 'territory',
    title: '单元门口拎布袋的阿姨',
    body:
      '傍晚六点半，一个拎着布袋的阿姨在单元门口停了脚。布袋里有铁盆碰撞的声音。她在台阶下站定，朝阴影里看了一眼，把手里的东西倒了一半在墙根。',
    footnote: '老小区的零散投喂者以中老年住户为主，时间高度规律；她们的投喂行为常在邻里注视之下，公开而脆弱。',
    choices: [
      {
        id: 'follow-smell',
        label: '跟着饭味凑过去',
        outcome: '你从阴影里出来，脚步放得很轻。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'soup-rice',
            weight: 50,
            outcome: '是温热的肉汤拌饭，还冒着一点热气。阿姨蹲在旁边看着你吃，嘴里念叨「慢点，没人跟你抢」。三楼有扇窗开了，有人朝下喊了句什么，阿姨没理。',
            effects: { hunger: 16, trust: 5, mood: 5, incrementEncounter: { key: 'compound-auntie' } },
          },
          {
            id: 'dry-food',
            weight: 30,
            outcome: '今天布袋里只有一把干粮。阿姨把粮纸垫在台阶上倒好，说了句「今天就这些啊」，拍了拍手走了。',
            effects: { hunger: 9, trust: 3, incrementEncounter: { key: 'compound-auntie' } },
          },
          {
            id: 'shouted-down',
            weight: 20,
            outcome: '饭刚落地，三楼的窗户「哐」一声推开：「又喂！楼下全是味儿！」阿姨把盆往花坛里挪了挪，饭还是让你吃了，只是吃得很紧张。',
            effects: { hunger: 4, enforcementHeat: 5, mood: -3, incrementEncounter: { key: 'compound-auntie' } },
          },
        ],
      },
      {
        id: 'keep-distance',
        label: '躲在自行车棚里，只看',
        outcome: '你在车棚的暗处看着她倒饭、看四周、离开。你数清了她张望的方向——一共三处。',
        effects: { trust: 1, mood: 1 },
      },
    ],
    weight: 11,
    conditions: { territories: ['old-compound'], maxEncounter: { key: 'compound-auntie', count: 1 } },
  },
  {
    id: 'ev-lm-compound-auntie-spot',
    category: 'territory',
    title: '一楼暖气片下的固定饭碗',
    body:
      '阿姨在一楼楼道口收拾出一个角落。她拍了拍手上的灰，朝你招了招手——这次不是倒完就走，是给你安家。',
    footnote: '从零散投喂到固定食盆，意味着投喂者愿意承担更长期的邻里压力；这个角落从此有了归属。',
    choices: [
      {
        id: 'claim-spot',
        label: '走过去，在那个角落卧下来',
        outcome: '你走过去，把那个角落认了下来。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'cat-corner',
            weight: 100,
            when: { species: 'cat' },
            outcome: '暖气片下垫了个旧纸箱，箱里是叠好的旧毛衣，旁边一只缺口的碗盛着猫粮。阿姨把碗往你面前推了推：「以后这个点儿，你就搁这儿等。」',
            effects: { hunger: 12, mood: 8, health: 2, familiarityDelta: 5, grantTerritoryPerk: { perk: 'compound-auntie-bowl' } },
          },
          {
            id: 'dog-corner',
            weight: 100,
            when: { species: 'dog' },
            outcome: '单元门外面的屋檐下铺了一块干草垫，草垫边一只旧饭盆，里面是排骨汤泡饭。阿姨拿脚把垫子踩平整：「下雨你搁棚底下吃，别淋着。」',
            effects: { hunger: 14, mood: 8, familiarityDelta: 5, grantTerritoryPerk: { perk: 'compound-auntie-bowl' } },
          },
        ],
      },
      {
        id: 'wary-first',
        label: '先闻三天再说',
        outcome: '你绕着那个角落闻了三天，第四天才第一次把爪子踏进去。阿姨不急，碗每天都满着。',
        effects: { familiarityDelta: 3, trust: 2, mood: 1 },
      },
    ],
    weight: 10,
    conditions: { territories: ['old-compound'], minEncounter: { key: 'compound-auntie', count: 2 }, forbidPerk: 'compound-auntie-bowl' },
  },
  {
    id: 'ev-lm-compound-neighbor-dispute',
    category: 'territory',
    title: '业主群里的投诉与消失的饭盆',
    body:
      '业主群的聊天记录被打印出来贴在单元门口：「流浪猫狗聚集，投喂者私设食盆，物业请回应」。当天晚上，暖气片下的碗第一次没有满。阿姨在楼道里跟人说话，声音压得很低。',
    footnote: '小区投喂冲突的核心从来不是动物，而是公共空间的使用权；一个食盆被移走，往往意味着投喂者被迫让步。',
    choices: [
      {
        id: 'move-back-wall',
        label: '跟着阿姨，转移到偏僻的后墙花坛',
        outcome: '阿姨把碗挪到了小区最里面的后墙花坛，还要绕过一整排垃圾桶才到。位置差了很多，但碗每天照旧满着——只是你得重新认一遍这条路。',
        effects: { familiarityDelta: -10, enforcementHeat: -6, mood: -2 },
        footnote: '把投喂点移到视觉死角是投喂者应对投诉的标准做法；对动物来说，饭菜没变，路线变了。',
      },
      {
        id: 'wait-at-door',
        label: '留在单元门口，硬等饭点',
        outcome: '你照旧在老地方等。物业的人来过两次，阿姨端出来的碗被当着面收走了。角落空了，投诉栏那张纸还贴着。',
        effects: { revokeTerritoryPerk: { perk: 'compound-auntie-bowl' }, enforcementHeat: 10, mood: -6, hunger: -4 },
      },
    ],
    weight: 8,
    conditions: { territories: ['old-compound'], requiredPerk: 'compound-auntie-bowl' },
    oncePerLife: true,
  },

  /* ================= C2. 菜市场 / 夜市后巷（wet-market）3 条 ================= */
  {
    id: 'ev-lm-market-stall-early',
    category: 'territory',
    title: '收摊前的水产摊与卤味后门',
    body:
      '晚上八点半，市场的灯灭了一半。水产摊的老板娘开始往桶里倒冰水，卤味后门的卷帘门拉了一半，案板还没收。你趴在灭火器箱后面，等那个熟悉的时点。',
    footnote: '市场收摊前后是边角料最集中的半小时，摊主对熟脸动物的态度差异极大：从主动投喂到挥扫帚都有。',
    choices: [
      {
        id: 'patrol-closes',
        label: '收摊前绕到摊位后面',
        outcome: '你贴着摊台底下绕到后门，在案板阴影里坐好。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'fish-frames',
            weight: 45,
            outcome: '老板娘收拾鱼头时看见你，把两个鱼头和一个鸡架丢在泡沫箱盖上：「趁热。」今晚的收成很好。',
            effects: { hunger: 18, mood: 5, trust: 3, incrementEncounter: { key: 'market-stall' } },
          },
          {
            id: 'cold-scrap',
            weight: 35,
            outcome: '只有冰水冲下来的冷菜渣和几片烂菜叶。你捡着能吃的吃了，肚子垫了个底。',
            effects: { hunger: 8, health: -1, incrementEncounter: { key: 'market-stall' } },
          },
          {
            id: 'broom-wave',
            weight: 20,
            outcome: '换班的老板看见了，抓起扫帚挥过来：「去去去，卫生检查呢！」你从卷帘门缝里钻出去，什么也没吃到。',
            effects: { energy: -5, mood: -3, enforcementHeat: 3, incrementEncounter: { key: 'market-stall' } },
          },
        ],
      },
      {
        id: 'too-crowded',
        label: '人多，先退开',
        outcome: '今晚夜市人多，你在市场口坐了一会儿就走了。有些时候，不出现就是最好的策略。',
        effects: { energy: -1 },
      },
    ],
    weight: 11,
    conditions: { territories: ['wet-market'], maxEncounter: { key: 'market-stall', count: 1 } },
  },
  {
    id: 'ev-lm-market-stall-helper',
    category: 'territory',
    title: '后巷里的默契交易',
    body:
      '摊主们开始认识你了。今天下午，水产摊的老板朝你招手，指了指粮袋边上窜过的一个灰影子——有人在他存粮的麻袋后面安了家，啃得袋角都破了。',
    footnote: '市场生态里，捕鼠的猫与警戒的狗都有「岗位价值」；被需要，是流浪动物在人类功能空间里获得许可的真实路径。',
    choices: [
      {
        id: 'earn-keep',
        label: '干点活，让他记住你',
        outcome: '你明白了他的意思，开始干活。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'cat-accountant',
            weight: 100,
            when: { species: 'cat' },
            outcome: '你在麻袋后面守了一下午，扑到那只啃粮袋的老鼠，叼着从后巷走过。老板看得直拍腿，从冰柜里翻出一条小黄鱼赏你。从此收摊的案板底下，总有你一份边角料——摊主们叫你「花斑账房」。',
            effects: { hunger: 10, mood: 8, trust: 6, familiarityDelta: 5, grantTerritoryPerk: { perk: 'market-stall-scrap' }, gainName: { name: '花斑账房', giver: '水产摊老板' } },
            footnote: '市场里的捕鼠猫自带工钱：摊主默许其驻场，用边角料结算。这份默契比任何登记都牢固。',
          },
          {
            id: 'dog-butcher',
            weight: 100,
            when: { species: 'dog' },
            outcome: '傍晚一个醉汉撞翻了卤味摊的货筐，你冲出去吼了两声，站在筐前没退。老板赶过来把人劝走，回头扔给你一整根大棒骨：「肉摊大黑，以后这片你罩着。」',
            effects: { hunger: 12, mood: 8, trust: 6, familiarityDelta: 5, grantTerritoryPerk: { perk: 'market-stall-scrap' }, gainName: { name: '肉摊大黑', giver: '卤味后门的老板' } },
            footnote: '市场摊贩对警戒犬的依赖是真实的：货筐、冷库门、醉汉与偷货的，狗在场的摊位丢货率明显更低。',
          },
        ],
      },
      {
        id: 'just-watch',
        label: '只在旁边看着，不揽活',
        outcome: '你趴在后巷口看着老板收拾麻袋。活可以以后再干，脸先混熟了。',
        effects: { mood: 2, familiarityDelta: 2 },
      },
    ],
    weight: 10,
    conditions: { territories: ['wet-market'], minEncounter: { key: 'market-stall', count: 2 }, forbidPerk: 'market-stall-scrap' },
  },
  {
    id: 'ev-lm-market-inspection',
    category: 'territory',
    title: '创卫突击检查的清晨',
    body:
      '天没亮，市场门口挂起了红色横幅，穿制服的人拿着本子逐摊检查。水管冲地的水漫过你的爪印。老板们一个个神色紧张——今天连边角料都不会落在地上。',
    footnote: '卫生城市复查期间，市场会突击清理所有卫生死角，动物的日常食源在检查期会整体断档数天。',
    choices: [
      {
        id: 'hide-cold-room',
        label: '钻进冷库后面的纸箱堆，熬一天',
        outcome: '你在冷库后面的纸箱堆里趴了一整天，听着外面的脚步声和水声。饿，但安全。傍晚检查队走了，老板来纸箱缝里塞了半个馒头。',
        effects: { hunger: -6, energy: -4, enforcementHeat: -8, mood: -3 },
        footnote: '检查期主动「消失」的动物存续率更高；摊主风险最小的一句关心，是塞在角落里的半个馒头。',
      },
      {
        id: 'move-away',
        label: '趁乱搬去别的街区',
        outcome: '你趁运货三轮来回的空当，从后巷溜了出去。市场让你先欠着，等横幅摘了再说。',
        effects: { changeTerritory: 'random-adjacent', energy: -8, mood: -2 },
      },
    ],
    weight: 8,
    conditions: { territories: ['wet-market'], requiredPerk: 'market-stall-scrap' },
  },

  /* ================= C3. 商街便利店门廊（commercial-street）3 条 ================= */
  {
    id: 'ev-lm-store-clerk-early',
    category: 'territory',
    title: '凌晨三点的自动玻璃门',
    body:
      '凌晨三点，整条街只剩这家便利店亮着。夜班店员在货架间补货，自动门每隔一会儿开合一次，吐出一阵暖气。你趴在门侧的感应区外，等一个「顺手的时刻」。',
    footnote: '24 小时便利店是城市深夜唯一稳定的人类活动点；夜班店员对门口动物的态度，往往决定这条街深夜的规则。',
    choices: [
      {
        id: 'wait-at-door',
        label: '在自动门感应区外蹲好',
        outcome: '你在感应区外一步的地方坐正，尾巴收好，不挡门。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'cat-strip',
            weight: 60,
            when: { species: 'cat' },
            outcome: '店员补完货出来倒垃圾，看见你，回身从收银台底下摸出一根猫条和一块关东煮萝卜。「偷吃被店长发现过一次，」他撕开包装，「你小点声。」',
            effects: { hunger: 14, trust: 5, mood: 5, incrementEncounter: { key: 'store-clerk' } },
          },
          {
            id: 'cat-broth',
            weight: 40,
            when: { species: 'cat' },
            outcome: '今天关东煮的萝卜卖完了，汤底剩在小锅里。店员倒了小半碗汤汤水水给你，烫，你吹了很久才吃。',
            effects: { hunger: 6, trust: 2, incrementEncounter: { key: 'store-clerk' } },
          },
          {
            id: 'dog-sausage',
            weight: 60,
            when: { species: 'dog' },
            outcome: '店员拆了一根临期烤肠递给你，自己在门边蹲着抽了根烟。「店长不让喂，」他把肠子掰成两半，「但店长三点半才来。」',
            effects: { hunger: 14, trust: 5, mood: 5, incrementEncounter: { key: 'store-clerk' } },
          },
          {
            id: 'dog-broth',
            weight: 40,
            when: { species: 'dog' },
            outcome: '今天只有关东煮的萝卜汤。店员把汤底倒进门边的纸碗里，你喝了个底朝天。肚子还是空的，但夜里不冷了。',
            effects: { hunger: 6, trust: 2, incrementEncounter: { key: 'store-clerk' } },
          },
        ],
      },
      {
        id: 'window-watch',
        label: '隔着玻璃看看就走',
        outcome: '你隔着玻璃看了会儿货架间的灯光，然后回到自己的墙角。今天只借了一点暖。',
        effects: { mood: 1, energy: 1 },
      },
    ],
    weight: 11,
    conditions: { territories: ['commercial-street'], maxEncounter: { key: 'store-clerk', count: 1 } },
  },
  {
    id: 'ev-lm-store-clerk-regular',
    category: 'territory',
    title: '收银台玻璃上的「求领养」便签',
    body:
      '店员在收银台的玻璃上贴了张手写便签，画了只歪歪扭扭的动物头像，写着你常出现的时间。便签下面压着一行小字：「可领养，身体好，亲人」。从今天起，他每晚下班前都会留一份「下班餐」在台阶上。',
    footnote: '店员自发张贴的领养便签是最小单位的领养通道；写明时间和性格的便签，转化率远高于随意一提。',
    choices: [
      {
        id: 'show-up',
        label: '每晚准时出现在玻璃前',
        outcome: '你把便签上的时间活成了自己的时间。下班餐一天没落过，问询的人也一天比一天多——他们蹲下来念便签，然后看你。',
        effects: { hunger: 12, trust: 8, mood: 8, familiarityDelta: 4, adoptionDelta: 0.01, grantTerritoryPerk: { perk: 'store-clerk-night' } },
        footnote: '稳定的出现时间会让「偶遇」变成「探望」；领养故事里的那一眼，大多发生在某个按时的晚上。',
      },
      {
        id: 'still-shy',
        label: '还是躲在花坛后面',
        outcome: '你只在便签照不到的暗处看着。下班餐每晚都有，但你现在还不敢在陌生人面前吃饭。',
        effects: { trust: 2, mood: 2, hunger: 3 },
      },
    ],
    weight: 10,
    conditions: { territories: ['commercial-street'], minEncounter: { key: 'store-clerk', count: 2 }, forbidPerk: 'store-clerk-night' },
  },
  {
    id: 'ev-lm-store-window-viral',
    category: 'territory',
    title: '灯箱下路过的探店博主',
    body:
      '一个举着云台的博主在拍探店视频，走到门口时补光灯扫过来，正好照亮了趴在灯箱下的你。他停下来，镜头慢慢推近：「家人们，看看这家店的编外员工。」',
    footnote: '探店类短视频常把门店动物当作「氛围彩蛋」，账号粉丝越多，动物被带火的概率越高——而动物对镜头毫无知情同意。',
    choices: [
      {
        id: 'look-at-light',
        label: '抬头看一眼补光灯',
        outcome: '你抬起头，眯着眼看了看那盏很亮的灯。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'store-viral',
            weight: 45,
            outcome: '视频当晚爆了。「便利店站长营业中」的切片被转了几万次，第二天店门口排起打卡的人，店长索性在玻璃上贴了张手写告示：「它先来的，我们是租客」。',
            effects: {
              addFlag: 'internetFamous',
              gainName: { name: '便利店站长', giver: '探店博主' },
              adoptionDelta: 0.05,
              enforcementHeat: 8,
              trust: 5,
              mood: 4,
            },
            footnote: '门店动物的走红常反哺生意，店长态度因此转暖；但打卡人流的长期压力，最终仍由动物自己消化。',
          },
          {
            id: 'one-sausage',
            weight: 55,
            outcome: '博主随手买了根烤肠喂你，拍了两句口播就消失在夜色里。视频没火，肠子是真肠子。',
            effects: { hunger: 10, mood: 5, trust: 3 },
          },
        ],
      },
      {
        id: 'stay-dark',
        label: '待在灯箱照不到的角落',
        outcome: '补光灯扫过来时你已经退到了货架投下的影子里。视频里没有你，今晚很安静。',
        effects: { enforcementHeat: -2, mood: 1 },
      },
    ],
    weight: 8,
    conditions: { territories: ['commercial-street'], forbidFlag: 'internetFamous', minFamiliarity: 25 },
    oncePerLife: true,
  },

  /* ================= C4. 城郊汽修厂 / 物流园（industrial-yard）3 条 ================= */
  {
    id: 'ev-lm-yard-mechanic-early',
    category: 'territory',
    title: '机油味里的午休盒饭盖',
    body:
      '中午十二点半，汽修师傅们蹲在卷帘门阴影里吃盒饭。饭盒盖掀开的瞬间，热气混进机油味里。有人注意到了轮胎堆后面的你。',
    footnote: '厂区工人的剩饭投喂随机而慷慨，油脂含量高；对体力消耗大的厂区动物，这是重要的热量补充。',
    choices: [
      {
        id: 'wait-by-tire',
        label: '趴在轮胎堆后面等',
        outcome: '你把下巴搁在轮胎上，等那顿饭吃完。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'pork-rice',
            weight: 45,
            outcome: '年纪最大的那个师傅把你叫过去，把盒饭里的扣肉和半盒冷饭全倒在铁皮板上：「吃吧，我血脂高。」',
            effects: { hunger: 18, trust: 4, mood: 5, incrementEncounter: { key: 'yard-mechanic' } },
          },
          {
            id: 'half-egg',
            weight: 35,
            outcome: '今天只有半个卤蛋和几口米饭。师傅把蛋捏碎拌在饭里递过来，自己啃着馒头看你吃完。',
            effects: { hunger: 10, trust: 2, incrementEncounter: { key: 'yard-mechanic' } },
          },
          {
            id: 'oil-paper',
            weight: 20,
            outcome: '今天大家吃得干净，你只舔到了油纸上的油星和几粒米。师傅摊了摊手，明天再说的意思。',
            effects: { hunger: 3, mood: -2, incrementEncounter: { key: 'yard-mechanic' } },
          },
        ],
      },
      {
        id: 'keep-out',
        label: '机油味太冲，绕开工棚走',
        outcome: '你从工棚外围绕过去，宁可去翻那堆旧纸箱。有些味道，闻久了头疼。',
        effects: { energy: -2 },
      },
    ],
    weight: 11,
    conditions: { territories: ['industrial-yard'], maxEncounter: { key: 'yard-mechanic', count: 1 } },
  },
  {
    id: 'ev-lm-yard-dog-guard',
    category: 'territory',
    title: '大铁门旁的铁碗与旧棉被',
    body:
      '师傅观察你有些日子了：不偷零件，不追叉车，有生人靠近装卸区会抬头看一眼。今天他把一个铁碗和叠好的旧棉被放在了大铁门旁的雨棚下。',
    footnote: '厂区犬的「编制」来自实际表现；一个固定饭碗加一个窝位，是工人对一只狗全部的认可形式。',
    choices: [
      {
        id: 'take-the-post',
        label: '走过去，接受这个岗',
        outcome: '你走进雨棚，在棉被上转了两圈卧下。师傅拍了拍你的背：「碗我每天放，门你帮我看着。」铁碗落地的声音，从此是你的饭点。',
        effects: { hunger: 14, trust: 10, mood: 8, familiarityDelta: 6, enforcementHeat: -4, grantTerritoryPerk: { perk: 'yard-watch-meal' } },
        footnote: '看门犬的意外风险显著低于游荡犬：固定岗位减少了穿越车道的次数，饭碗是岗位，也是安全带。',
      },
      {
        id: 'still-wild',
        label: '还不习惯被拴在一个地方',
        outcome: '你在雨棚边闻了闻棉被，转身离开。碗留在原地——师傅说，什么时候想回来都行。',
        effects: { trust: 3, mood: 2, socialDelta: -4 },
      },
    ],
    weight: 10,
    conditions: { species: 'dog', territories: ['industrial-yard'], minEncounter: { key: 'yard-mechanic', count: 2 }, forbidPerk: 'yard-watch-meal' },
  },
  {
    id: 'ev-lm-yard-cat-heater',
    category: 'territory',
    title: '工具柜顶的「机修捉鼠猫」',
    body:
      '师傅的工具柜顶上，最近总有几串牙印——咬断车底线束的老鼠是从配件库那边来的。今天他蹲在柜子前对你说了句人话：「帮我管管那帮东西，管饭。」',
    footnote: '线束被鼠类咬断是厂区车辆故障的常见原因；汽修厂对捉鼠猫的需求真实存在，岗位报酬是饭碗与暖气。',
    choices: [
      {
        id: 'hunt-mice',
        label: '接下这单，清掉咬线的老鼠',
        outcome: '你用三个晚上清了配件库的鼠窝。师傅把一个纸箱窝放在工具柜顶上，挨着他冬天烤手的小太阳。「以后天冷，这儿归你。」从此工棚的饭点有你，暖气片也有你。',
        effects: { hunger: 12, trust: 8, mood: 8, familiarityDelta: 5, health: 2, grantTerritoryPerk: { perk: 'yard-watch-meal' } },
        footnote: '厂区猫的越冬存活率高度依赖「编制」：烤着小太阳的捉鼠猫，能比游荡猫多活过不止一个冬天。',
      },
      {
        id: 'heater-only',
        label: '只蹭小太阳，不接活',
        outcome: '你趁师傅吃饭的时候溜上工具柜顶，在小太阳边上烤了二十分钟爪子，然后翻窗走了。活另说，暖先蹭了。',
        effects: { energy: 8, mood: 4, trust: 1 },
      },
    ],
    weight: 10,
    conditions: { species: 'cat', territories: ['industrial-yard'], minEncounter: { key: 'yard-mechanic', count: 2 }, forbidPerk: 'yard-watch-meal' },
  },

  /* ================= C5. 县城老街巷（town-alley）2 条 ================= */
  {
    id: 'ev-lm-alley-breakfast-early',
    category: 'territory',
    title: '五点半的油条锅与蒸汽',
    body:
      '五点半，巷口的煤炉生起来了，油锅的响声比闹钟准时。蒸汽把半条巷子糊成白色，你在雾里蹲了三个早晨，摸清了这口锅的脾气。',
    footnote: '县城早餐铺的营业节奏与老街动物的作息高度同步；炉边的位置是这片街区最暖的一席。',
    choices: [
      {
        id: 'sit-by-stove',
        label: '蹲在煤炉边上等',
        outcome: '你在离油锅两步远的地方坐好，等蒸汽散开。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'baozi-crumbs',
            weight: 50,
            outcome: '老板娘把笼屉里破皮的肉包单独捡出来，掰碎了摆在煤炉边的砖上。「破相的卖不了，正好。」包子皮软，肉馅烫，你吃得很小心。',
            effects: { hunger: 14, trust: 4, mood: 4, incrementEncounter: { key: 'alley-breakfast' } },
          },
          {
            id: 'warm-water',
            weight: 30,
            outcome: '今天没有破皮的。老板娘倒了碟刷锅的温水在砖上：「水是热的，将就喝。」你舔完水，看油条出锅看了个饱。',
            effects: { hunger: 2, mood: 3, trust: 2, incrementEncounter: { key: 'alley-breakfast' } },
          },
          {
            id: 'kids-chase',
            weight: 20,
            outcome: '几个赶早自习的孩子看见你，追着喊「打怪兽」。你从晾衣绳底下钻出去，绕了两条巷子才甩掉脚步声。蒸汽白闻了。',
            effects: { energy: -8, mood: -4, enforcementHeat: 3, incrementEncounter: { key: 'alley-breakfast' } },
          },
        ],
      },
      {
        id: 'steam-only',
        label: '只蹭蒸汽，暖一会儿爪子',
        outcome: '你趴在煤炉的砖墙上，让蒸汽把爪垫焐软。不吃饭，也不惹事。',
        effects: { energy: 3 },
      },
    ],
    weight: 11,
    conditions: { territories: ['town-alley'], maxEncounter: { key: 'alley-breakfast', count: 1 } },
  },
  {
    id: 'ev-lm-alley-breakfast-regular',
    category: 'territory',
    title: '煤炉旁固定留给你的搪瓷碟',
    body:
      '第三个早晨，煤炉边多了一只掉瓷的搪瓷碟。老板娘拿锅铲敲了敲碟沿：「以后这个碟是你的，别处吃去，别上案板。」整条巷子的人从这天起，都知道这铺子养了只不干活的。',
    footnote: '老街熟脸动物常被起成食物外号；外号被叫开，意味着整条街默认了它的存在——这是县城式的社会登记。',
    choices: [
      {
        id: 'answer-the-name',
        label: '听见外号，就应一声',
        outcome: '老板娘喊了声「油条」，你从蒸汽里应声走出来。搪瓷碟里是豆腐脑和掰碎的油条段。从此早高峰再挤，那只碟子也稳稳当当地摆在炉边。',
        effects: { hunger: 14, mood: 8, trust: 6, familiarityDelta: 4, grantTerritoryPerk: { perk: 'alley-breakfast-regular' }, gainName: { name: '油条', giver: '早餐铺老板娘' } },
        footnote: '被起外号并应名，是流浪动物在熟人社会拿到长期饭票的仪式；名字比项圈管用。',
      },
      {
        id: 'back-door-first',
        label: '早高峰太挤，先从后门混个脸熟',
        outcome: '你从后门进去，在泔水桶边守了几个早晨。老板娘记住了你的脸，但案板那边，你还是个外人。',
        effects: { hunger: 4, familiarityDelta: 2 },
      },
    ],
    weight: 10,
    conditions: { territories: ['town-alley'], minEncounter: { key: 'alley-breakfast', count: 2 }, forbidPerk: 'alley-breakfast-regular' },
  },

  /* ================= C6. 乡村院坝 / 田埂（rural-field）2 条 ================= */
  {
    id: 'ev-lm-rural-granny-early',
    category: 'territory',
    title: '菜地田埂边择菜的阿婆',
    body:
      '傍晚，阿婆坐在田埂边择菜，脚边一只竹篮。她择菜的动作很慢，慢到每一片烂叶子掉在地上的声音你都听得见。她注意到了田埂那头的你，但没停下手里的活。',
    footnote: '乡村投喂几乎不使用商品粮，剩饭与厨余是绝对主流；热饭上的猪油，是乡村动物无法拒绝的信号。',
    choices: [
      {
        id: 'approach-slow',
        label: '慢慢凑到竹篮边',
        outcome: '你压低身子，一步一步挪过去，尾巴摆成一条友好的弧线。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'lard-rice',
            weight: 50,
            outcome: '阿婆从篮底摸出一个手帕包，里面是一团猪油拌的热饭。「灶上刚舀的。」她把饭放在田埂的石头上，继续择她的菜，好像只是顺手。',
            effects: { hunger: 16, trust: 5, mood: 6, incrementEncounter: { key: 'rural-granny' } },
          },
          {
            id: 'sweet-potato',
            weight: 30,
            outcome: '今天只有几块蒸红薯皮。阿婆把皮掰成小块摆开：「甜的，败火。」你把每块都舔干净了。',
            effects: { hunger: 8, trust: 3, incrementEncounter: { key: 'rural-granny' } },
          },
          {
            id: 'neighbor-dog',
            weight: 20,
            outcome: '饭刚落地，邻家的大黄狗从院坝里冲过来，一嘴把饭抢了。阿婆拿树枝把它赶开，又回灶上给你重新舀了一小团——但今晚这顿，你吃得提心吊胆。',
            effects: { hunger: 4, mood: -4, socialDelta: -4, energy: -3, incrementEncounter: { key: 'rural-granny' } },
          },
        ],
      },
      {
        id: 'watch-from-field',
        label: '在田埂那头远远看着',
        outcome: '你坐在田埂那头，看她把一整篮菜择完。她起身时朝你这边扬了扬手，像是打招呼，又像是明天见。',
        effects: { mood: 2 },
      },
    ],
    weight: 11,
    conditions: { territories: ['rural-field'], maxEncounter: { key: 'rural-granny', count: 1 } },
  },
  {
    id: 'ev-lm-rural-granny-hearth',
    category: 'territory',
    title: '院坝台阶下的缺口搪瓷盆',
    body:
      '阿婆在院坝台阶下放了一只缺口的搪瓷盆，盆边压着半块砖，防止被风掀翻。她朝你招手，指了指盆：「来嘛，以后搁这儿吃。」',
    footnote: '乡村的固定食盆绑定的是一户人家的灶；春节返城、走亲戚的空窗期，搪瓷盆会短暂地凉下来。',
    choices: [
      {
        id: 'settle-in',
        label: '把窝安在台阶下',
        outcome: '你在台阶下安顿下来。',
        effects: {},
        weightedOutcomes: [
          {
            id: 'cat-mouser',
            weight: 100,
            when: { species: 'cat' },
            outcome: '你把院坝里的鼠洞挨个巡了一遍，第三天叼了只田鼠摆在盆边——按乡下的规矩，这叫上供。阿婆笑得直不起腰，往盆里添了一大勺猪油饭：「只管吃，鼠你随便抓。」',
            effects: { hunger: 12, mood: 8, trust: 6, familiarityDelta: 5, grantTerritoryPerk: { perk: 'rural-granny-hearth' } },
            footnote: '乡村猫的饭碗与捕鼠职责自古绑定；搪瓷盆在，岗位就在——除非灶膛冷了。',
          },
          {
            id: 'dog-guard-garden',
            weight: 100,
            when: { species: 'dog' },
            outcome: '你替阿婆看了三天菜园，赶走了两只偷啄菜苗的野鸡。阿婆往盆里倒了半碗带油花的剩饭，又往台阶下垫了块旧门板：「睡这儿，夜里有风。」',
            effects: { hunger: 14, mood: 8, trust: 6, familiarityDelta: 5, grantTerritoryPerk: { perk: 'rural-granny-hearth' } },
            footnote: '看菜园是乡村犬的经典岗位；阿婆家的门板窝，是这片田埂上最稳的过冬地址。',
          },
        ],
      },
      {
        id: 'not-yet',
        label: '再野一阵子，先不落窝',
        outcome: '你绕着院坝走了一圈，没有进去。搪瓷盆留在台阶下，风刮不翻它，它等得起。',
        effects: { socialDelta: -5, mood: 1 },
      },
    ],
    weight: 10,
    conditions: { territories: ['rural-field'], minEncounter: { key: 'rural-granny', count: 2 }, forbidPerk: 'rural-granny-hearth' },
  },
];
