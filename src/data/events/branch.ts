import type { GameEvent } from '../../types';

/** 四大隐藏中国本土人生分支：高校编制猫 / 厂区看门狗 / 片区老大 / 跨省货车迁徙 */
export const BRANCH_EVENTS: GameEvent[] = [
  // ---------------------- 高校编制猫 ----------------------
  {
    id: 'ev-branch-campus-enroll',
    category: 'branch',
    title: '有人给你登记了一个编号',
    body:
      '一个戴眼镜的学生蹲下来，翻开本子，写下{{human:西门 07|三个音和两个数字}}。她说以后会有人轮流喂你，还指了指不远处的{{human:猫窝|一个垫了旧衣服的箱子}}。',
    footnote: '高校流浪猫的「编外管理」常由学生社团自发组织：登记、绝育、投喂与领养并行。',
    choices: [
      {
        id: 'accept',
        label: '走过去，让她记下你',
        outcome: '从这天起，你有了固定的饭点、一个编号，和一个冬天不会漏风的窝。',
        effects: {
          hunger: 18,
          trust: 16,
          mood: 12,
          shelterLevel: 2,
          role: 'campus-cat',
          addFlag: 'branch-campus',
          gainName: { name: '西门07', giver: '校园猫协' },
        },
      },
      {
        id: 'refuse',
        label: '退开，不想被登记',
        outcome: '她合上本子，把罐头放在原处。你等她走了才敢过去。',
        effects: { hunger: 8, trust: 4, mood: 2 },
      },
    ],
    weight: 14,
    conditions: {
      species: 'cat',
      urbanTiers: ['metro-core', 'suburban-old'],
      minAgeMonths: 8,
      minTrust: 30,
    },
    oncePerLife: true,
  },
  {
    id: 'ev-branch-campus-exam-week',
    category: 'branch',
    title: '通宵亮着的自习室',
    body:
      '整栋楼只有一扇窗亮着。里面的人趴在桌上，桌上有一袋没吃完的{{human:面包|软软的白块}}。门虚掩着。',
    footnote: '考试周的教学楼是校园猫额外的食源与庇护所，也带来被锁在楼内的风险。',
    choices: [
      {
        id: 'slip',
        label: '溜进去',
        outcome: '你吃掉了半袋面包，然后在暖气边睡到有人开门。',
        effects: { hunger: 16, energy: 12, mood: 6 },
        risk: { chance: 0.1, healthLoss: 6, message: '门在你身后被锁上，你在楼里困了一整夜，冻得发抖。' },
      },
      {
        id: 'wait',
        label: '在门口等',
        outcome: '天亮时，那个学生出来，看见你，把剩下的面包全倒在地上。',
        effects: { hunger: 12, trust: 8, energy: 4 },
      },
    ],
    weight: 8,
    conditions: { roles: ['campus-cat'], minAgeMonths: 10 },
    oncePerLife: true,
  },
  {
    id: 'ev-branch-campus-graduation',
    category: 'branch',
    title: '行李箱轮子的季节',
    body:
      '很多人穿着一样的衣服在拍照。一个熟悉的女生蹲下来，把额头贴在你的额头上，说{{human:我要走了，你要好好的|一长串很轻的音节}}。',
    footnote: '毕业季是校园猫投喂网络最脆弱的时候，负责的学生离开后，食源常出现断档。',
    choices: [
      {
        id: 'stay',
        label: '留在原地，看她走远',
        outcome: '她走了几步又回头，最后还是消失在人群里。你在台阶上坐到天黑。',
        effects: { mood: -10, trust: 4 },
      },
      {
        id: 'follow',
        label: '跟着她走到校门口',
        outcome: '她把你抱起来，交给了一个学妹，说「麻烦你了」。你被记在了本子的下一行。',
        effects: { mood: -2, trust: 10, hunger: 8, role: 'campus-cat' },
      },
    ],
    weight: 7,
    conditions: { roles: ['campus-cat'], months: [6, 7] },
    oncePerLife: true,
  },
  {
    id: 'ev-branch-campus-winter',
    category: 'branch',
    title: '宿管阿姨的纸箱',
    body:
      '宿管室的窗台上多了一个纸箱，里面铺着旧毛巾。阿姨看见你，说{{human:别在走廊拉屎|一句又凶又软的话}}，然后把门留了一条缝。',
    footnote: '宿舍楼与门卫室是校园猫越冬的关键庇护所，通常依赖个别工作人员长期默许。',
    choices: [
      {
        id: 'enter',
        label: '钻进纸箱',
        outcome: '暖气、旧毛巾、半碗温水。你在这里度过了整个寒潮。',
        effects: { energy: 16, health: 8, mood: 10, shelterLevel: 2, trust: 8 },
      },
      {
        id: 'proud',
        label: '在门外趴着',
        outcome: '风还是冷，但你保住了自己的地盘。',
        effects: { energy: 4, health: -4 },
      },
    ],
    weight: 8,
    conditions: { roles: ['campus-cat'], months: [11, 12, 1, 2] },
    oncePerLife: true,
  },
  {
    id: 'ev-branch-campus-tnr',
    category: 'branch',
    title: '社团绝育日与耳尖的记号',
    body:
      '熟悉的女生拿来一只裹着厚毛巾的箱子。醒来时你耳朵尖少了一个小小的{{human:平口|凉飕飕的缺口}}，伤口涂了药，旁边摆着一整盒罐头。',
    footnote: 'TNR（诱捕-绝育-放归）后的平口剪耳是国际通用标记，用来避免流浪猫被重复捕捉与手术。',
    choices: [
      {
        id: 'rest-box',
        label: '在社团的保温箱里睡满两天',
        outcome: '醒来后伤口不再疼了。你回到图书馆门口，再也不用每个春天被追着打架。',
        effects: { neutered: true, health: 8, mood: 8, trust: 10, energy: 8 },
      },
      {
        id: 'leave-early',
        label: '急着跑回操场边晒太阳',
        outcome: '风吹着耳朵有点凉，但阳光照在背上很踏实。社团的本子上替你划上了已绝育的勾。',
        effects: { neutered: true, health: 2, mood: 6, energy: -4, trust: 4 },
      },
    ],
    weight: 9,
    conditions: { roles: ['campus-cat'], minAgeMonths: 10 },
    oncePerLife: true,
  },
  {
    id: 'ev-branch-campus-vacation',
    category: 'branch',
    title: '寒暑假的空食堂',
    body:
      '食堂的卷帘门拉了一半，原本排长队的窗口全黑着。只有门卫室的大叔拎着一袋{{human:剩馒头和火腿|带着咸香的干粮}}走过来。',
    footnote: '高校寒暑假期间人流骤减，校园猫常面临阶段性断粮，往往靠留校学生与后勤人员轮班维持。',
    choices: [
      {
        id: 'follow-guard',
        label: '跟着保安大叔去门卫室',
        outcome: '他在台阶下倒了一盆温水和掰碎的馒头，说「开学前先跟着我混吧」。',
        effects: { hunger: 16, trust: 8, mood: 6, energy: 4, gainName: { name: '保安猫', giver: '门卫大叔' } },
      },
      {
        id: 'forage-outside',
        label: '钻过栅栏去校外小吃街找吃的',
        outcome: '校外人声吵闹，车也多。你叼回半块煎饼，耳朵一直在抖。',
        effects: { hunger: 12, energy: -8, enforcementHeat: 6, mood: -4 },
      },
    ],
    weight: 9,
    conditions: { roles: ['campus-cat'], months: [1, 2, 7, 8] },
    oncePerLife: true,
  },
  {
    id: 'ev-branch-campus-poster',
    category: 'branch',
    title: '招新海报上的老学长',
    body:
      '百团大战的广场上竖起一块展板，上面印着你蹲在石阶上打哈欠的样子，旁边写着{{human:西门驻校大使|一行被大家笑着念出来的字}}。',
    footnote: '高识别度的「明星校园猫」常能带动整个社团的募粮与领养关注，间接改善同片区其他猫的处境。',
    choices: [
      {
        id: 'sit-below',
        label: '干脆坐在展板底下打盹',
        outcome: '围过来拍照的新生越来越多，摊位上的募捐箱很快装满了一半。你分到了两根冻干。',
        effects: { hunger: 12, mood: 14, trust: 12, energy: 4 },
      },
      {
        id: 'patrol-crowd',
        label: '在人群脚边巡视一圈就走',
        outcome: '几个老生认出了你，大老远就喊你的编号。你甩了甩尾巴，继续去树荫下睡觉。',
        effects: { mood: 10, trust: 6, energy: -2 },
      },
    ],
    weight: 8,
    conditions: { roles: ['campus-cat'], minAgeMonths: 14 },
    oncePerLife: true,
  },

  // ---------------------- 厂区看门狗 ----------------------
  {
    id: 'ev-branch-factory-red-rope',
    category: 'branch',
    title: '一根红绳',
    body:
      '有人蹲下来，在你脖子上系了一根{{human:红绳|一圈温热的东西}}，然后拍了拍你的肩，说以后就在这儿待着。',
    footnote: '红绳、铁链与临时围栏，是厂区看护犬最常见的「身份证明」，成本极低，却意味着有了归处。',
    choices: [
      {
        id: 'accept',
        label: '让他系上',
        outcome: '红绳很松，一点也不勒。从这天起，你有了一个铁皮房和固定的铝盆。',
        effects: {
          hunger: 18,
          trust: 16,
          mood: 12,
          shelterLevel: 2,
          role: 'factory-dog',
          addFlag: 'branch-factory',
        },
      },
      {
        id: 'shake',
        label: '甩头，把绳子弄掉',
        outcome: '他笑了一下，没有勉强你。你把那圈红留在原地。',
        effects: { trust: -4, mood: -2 },
      },
    ],
    weight: 14,
    conditions: {
      species: 'dog',
      urbanTiers: ['suburban-old', 'county-town', 'rural-village'],
      minAgeMonths: 8,
    },
    oncePerLife: true,
  },
  {
    id: 'ev-branch-factory-night-shift',
    category: 'branch',
    title: '夜班的铁门',
    body:
      '夜班的人骑着车经过，朝你丢了一块饼。铁门里面堆着货，风一吹，{{human:铁皮|会响的墙}}就哗啦哗啦响。',
    footnote: '厂区看护犬的日常工作以夜间警戒为主，与人类的互动集中在交接班前后。',
    choices: [
      {
        id: 'guard',
        label: '沿围墙走一圈',
        outcome: '你走到了每一个角落。有个影子在墙外停了一下，看见你就走了。',
        effects: { hunger: 10, mood: 6, energy: -6, enforcementHeat: -8 },
      },
      {
        id: 'sleep',
        label: '在门口趴着睡',
        outcome: '你睡得很沉，直到清晨的货车把你吵醒。',
        effects: { energy: 14, hunger: 4 },
      },
    ],
    weight: 9,
    conditions: { roles: ['factory-dog'] },
  },
  {
    id: 'ev-branch-factory-owner-son',
    category: 'branch',
    title: '老板的儿子',
    body:
      '一个十几岁的男孩蹲在铁皮房边，把半个面包掰给你。他说{{human:我爸不让我进厂房，你陪我玩|一长串有点委屈的话}}。',
    footnote: '厂区犬与经营者家庭的私交，往往会为其带来额外照护，也带来不确定的依赖。',
    choices: [
      {
        id: 'play',
        label: '把下巴搁在他膝盖上',
        outcome: '他笑了，抱着你拍了照。第二天，他给你带了一个球。',
        effects: { mood: 12, trust: 12, hunger: 8, energy: -4 },
      },
      {
        id: 'duty',
        label: '走回自己的岗位',
        outcome: '你回到门口趴下。他坐在原地，抱着球看了一会儿。',
        effects: { mood: 4, trust: 4 },
      },
    ],
    weight: 7,
    conditions: { roles: ['factory-dog'] },
    oncePerLife: true,
  },
  {
    id: 'ev-branch-factory-dumplings',
    category: 'branch',
    title: '年终盘点与大锅饺子',
    body:
      '腊月里车间停了机器，门前支起一口大铁锅。工人们围着火盆吃{{human:肉馅饺子|冒着白气、油香四溢的面团}}，把带脆骨的骨头全挑进了你的铝盆。',
    footnote: '工业区与乡镇作坊在年关聚餐时常会给看护犬加餐，但节后放假期间也需面对数日无人看管的空窗。',
    choices: [
      {
        id: 'feast-and-hide',
        label: '吃个饱，把最大一根骨头埋在煤堆后',
        outcome: '你吃得肚皮发圆，还替冷清的春节留了一点存粮。工人们笑着摸了摸你脖子上的红绳。',
        effects: { hunger: 22, mood: 12, trust: 8, health: 4 },
      },
      {
        id: 'stay-fire',
        label: '趴在火盆边陪他们守到散场',
        outcome: '炭火把你的毛烤得发暖。大家散去后，老板顺手把值班室的旧棉被垫在了你窝里。',
        effects: { hunger: 14, energy: 14, mood: 14, shelterLevel: 2, trust: 10 },
      },
    ],
    weight: 9,
    conditions: { roles: ['factory-dog'], months: [12, 1, 2] },
    oncePerLife: true,
  },
  {
    id: 'ev-branch-factory-rain-guard',
    category: 'branch',
    title: '雨夜货车倒车镜',
    body:
      '暴雨砸得铁皮屋顶震天响。后墙缺口处传来撬动{{human:铜线|沉甸甸的金属捆}}的响动，一道手电光在雨幕里晃了一下。',
    footnote: '夜间警戒是厂区犬获得食物与庇护的隐形契约，但也让它们直面陌生人驱赶甚至投毒风险。',
    choices: [
      {
        id: 'bark-loud',
        label: '顶着雨冲到墙根大声狂吠',
        outcome: '值班室的灯立刻亮了，手电光慌张地翻墙逃走。第二天早上，老板多给你加了两个肉包。',
        effects: { hunger: 16, mood: 12, trust: 12, energy: -10, gainName: { name: '黑虎', giver: '汽修厂老板' } },
        risk: { chance: 0.14, healthLoss: 10, injury: true, message: '黑暗里飞来一块砖头擦过你的前腿，留下了一道青肿。' },
      },
      {
        id: 'alert-door',
        label: '跑到值班室门口挠门示警',
        outcome: '值班的大哥拎着铁棍出来巡了一圈，后墙的人影已经跑远。他拍拍你的脑袋说「机灵」。',
        effects: { hunger: 10, trust: 10, mood: 8, energy: -4 },
      },
    ],
    weight: 9,
    conditions: { roles: ['factory-dog'], minAgeMonths: 12 },
    oncePerLife: true,
  },
  {
    id: 'ev-branch-factory-demolition',
    category: 'branch',
    title: '厂房要拆了',
    body:
      '铁皮墙上刷了一个白圈，里面写着一个字。老板把铝盆收进车里，没有看你。',
    footnote: '工程结束、厂区搬迁后，看护犬被留下的情况并不少见；它们往往再次回到街头。',
    choices: [
      {
        id: 'follow',
        label: '跟着车走',
        outcome: '你追着车跑了很久，它越开越快。最后你站在一条没有饭味的路上。',
        effects: { mood: -12, role: 'stray', shelterLevel: 0, hunger: -8, energy: -10 },
      },
      {
        id: 'stay',
        label: '留在空厂房',
        outcome: '推土机来了三天。你一直躲在角落，直到这片地变成一片空地。',
        effects: { mood: -8, shelterLevel: 0, health: -8, hunger: -10 },
      },
    ],
    weight: 5,
    conditions: { roles: ['factory-dog'], minAgeMonths: 30 },
  },

  // ---------------------- 片区老大 ----------------------
  {
    id: 'ev-branch-boss-challenge',
    category: 'branch',
    title: '街口的那道影子',
    body:
      '一只身上有旧伤的同类站在街口，没有让路。它比你见过的任何一只都更安静。',
    footnote: '流浪动物群落的等级更替，通常由少数高战力个体之间的对峙决定，避免无谓消耗。',
    choices: [
      {
        id: 'fight',
        label: '迎上去',
        outcome: '你们缠斗了不到十秒，它先松了口，退进了巷子。街口归你了。',
        effects: { health: -10, mood: 12, energy: -10, role: 'street-boss', addFlag: 'branch-boss' },
        requires: { healthy: true },
      },
      {
        id: 'yield',
        label: '低头，让开',
        outcome: '它擦着你走过去，气味很重。你记住了这条街真正的顺序。',
        effects: { mood: -6, health: -2 },
      },
    ],
    weight: 10,
    conditions: { minAgeMonths: 14, minTrust: 0 },
    oncePerLife: true,
  },
  {
    id: 'ev-branch-boss-coronation',
    category: 'branch',
    title: '整条街的气味',
    body:
      '你沿着墙根走过去，所到之处，别的同类都往旁边让了半步。这条路，现在写的是你的名字。',
    footnote: '稳定的领地与食物分配秩序，能降低族群内部的打斗与疾病传播。',
    choices: [
      {
        id: 'rule',
        label: '维持这条街的秩序',
        outcome: '你允许几只瘦弱的同类留下来吃饭。冬天最冷的那几天，它们挤在你身边。',
        effects: { mood: 14, trust: 6, hunger: 6, role: 'street-boss' },
      },
      {
        id: 'alone',
        label: '谁也不许靠近',
        outcome: '这条街的东西都是你的。冬天也长得多。',
        effects: { hunger: 12, mood: 4, energy: -4 },
      },
    ],
    weight: 8,
    conditions: { roles: ['street-boss'] },
    oncePerLife: true,
  },
  {
    id: 'ev-branch-boss-duty',
    category: 'branch',
    title: '被围住的小东西',
    body:
      '三只年轻的同类把一只瘦小的幼崽堵在墙角。幼崽的叫声很细，{{human:像坏掉的玩具|一样细细的声音}}。',
    footnote: '群体内部的欺凌在资源紧张时更频繁，占优势个体的干预能显著提高幼崽存活。',
    choices: [
      {
        id: 'intervene',
        label: '走过去，把那三只赶开',
        outcome: '它们散了。幼崽跟着你走了一段，最后在距离你两米的地方睡下。',
        effects: { mood: 12, trust: 8, hunger: -4, energy: -6 },
      },
      {
        id: 'ignore',
        label: '当作没看见',
        outcome: '叫声后来停了。你继续巡视自己的街。',
        effects: { mood: -4 },
      },
    ],
    weight: 7,
    conditions: { roles: ['street-boss'] },
    oncePerLife: true,
  },
  {
    id: 'ev-branch-boss-outsiders',
    category: 'branch',
    title: '邻街来的试探者',
    body:
      '夜里垃圾站后面多了三双陌生的眼睛。邻街拆迁后，一批无处可去的同类顺着下水道摸到了你的{{human:地盘|写满你气味的街区}}。',
    footnote: '城市更新与老旧街区拆迁会迫使流浪群落迁徙，引发相邻街区的领地重叠与冲突。',
    choices: [
      {
        id: 'share-boundary',
        label: '划出巷尾那排垃圾桶给它们',
        outcome: '领头的那只低头嗅了嗅界线，没有越过半步。整条街安静了下来，冬天多了一群能互相放风的眼睛。',
        effects: { mood: 12, energy: -6, hunger: -4, enforcementHeat: -6 },
      },
      {
        id: 'drive-away',
        label: '弓起背发出低吼，把它们赶出街口',
        outcome: '你一步步逼近，它们退进了夜色里。垃圾站的食物保住了，你的后爪却被碎玻璃划了一道口子。',
        effects: { hunger: 10, energy: -10, mood: 4 },
        risk: { chance: 0.22, healthLoss: 12, injury: true, message: '混乱中你在巷口和领头者抓咬了一回合，肩膀挂了彩。' },
      },
    ],
    weight: 9,
    conditions: { roles: ['street-boss'], minAgeMonths: 18 },
    oncePerLife: true,
  },
  {
    id: 'ev-branch-boss-manhole',
    category: 'branch',
    title: '寒夜暖井盖的座次',
    body:
      '零下几度的风刮过空巷，只有热力管道上方那块{{human:铁井盖|微微发烫的圆铁盘}}冒着白气。五六只同类缩在旁边，都在等你先落脚。',
    footnote: '冬季热力井盖与暖气排风口是流浪群体最珍贵的微气候资源，群体挤卧可明显减少体温散失。',
    choices: [
      {
        id: 'huddle',
        label: '躺到中间，示意瘦弱的几只挤过来',
        outcome: '你们背靠着背围成一团，呼吸在冷空气里化成一团白雾。这一夜没有谁冻僵。',
        effects: { health: 8, energy: 10, mood: 14 },
      },
      {
        id: 'take-center',
        label: '独自占住最暖的那一块',
        outcome: '热气从肚皮透进骨头。外圈有几只发着抖挪去了别处，你闭上眼睛没有看。',
        effects: { health: 6, energy: 12, mood: -4 },
      },
    ],
    weight: 9,
    conditions: { roles: ['street-boss'], months: [11, 12, 1, 2] },
    oncePerLife: true,
  },
  {
    id: 'ev-branch-boss-successor',
    category: 'branch',
    title: '年轻的挑战者',
    body:
      '一只毛色发亮、跑起来像风一样的年轻同类站在了当年你站过的街口。它盯着你泛白的胡须，没有立刻退让。',
    footnote: '老年优势个体往往会通过主动让渡核心领地、退居边缘投喂点来避免致命争斗。',
    choices: [
      {
        id: 'stand-ground',
        label: '站直身体，再守一次自己的名字',
        outcome: '你没有扑上去，只是稳稳盯着它。三秒后它先移开了视线——你还是这条街的王，只是腿有点发酸。',
        effects: { mood: 12, energy: -10, health: -6 },
      },
      {
        id: 'pass-torch',
        label: '轻轻偏过头，把街口让给它',
        outcome: '它走过你身边时停了一瞬，没有攻击你。你退到安静的后巷，终于不用再整夜巡视了。',
        effects: { mood: 8, energy: 10, health: 4, role: 'stray' },
      },
    ],
    weight: 8,
    conditions: { roles: ['street-boss'], minAgeMonths: 36 },
    oncePerLife: true,
  },

  // ---------------------- 跨省货车 ----------------------
  {
    id: 'ev-branch-truck-chance',
    category: 'branch',
    title: '停着的长途货车',
    body:
      '一辆挂着外地牌照的货车停在路边，后厢门留着一道缝。里面堆着纸箱，还有一股{{human:柴油|辛辣的、会让人头晕的气息}}。',
    footnote: '寒潮与整治期，钻入长途货车车厢是流浪动物被动跨省迁移的现实路径之一。',
    choices: [
      {
        id: 'jump',
        label: '钻进去，藏在纸箱后面',
        outcome: '引擎响了。你从缝隙里看见熟悉的街口慢慢后退，最后完全消失。',
        effects: {
          migrate: true,
          energy: -12,
          mood: -6,
          hunger: -8,
          addFlag: 'truck-migrated',
          role: 'stray',
        },
      },
      {
        id: 'stay',
        label: '留在原地',
        outcome: '你从车边退开。第二天，那个位置换了一辆别的车。',
        effects: { mood: 2 },
      },
    ],
    weight: 10,
    conditions: {
      minAgeMonths: 10,
      climateZones: ['severe-cold', 'cold-temperate', 'arid'],
      months: [11, 12, 1, 2, 3],
    },
    oncePerLife: true,
  },
  {
    id: 'ev-branch-truck-city',
    category: 'branch',
    title: '城郊的货运场',
    body:
      '车在一处堆满集装箱的地方停下。空气里有{{human:南方的潮气|一种黏在皮肤上的暖}}，和完全陌生的树味。',
    footnote: '货运场、物流园是跨区域动物流动的隐形节点，也是动物流行病传播的潜在路径。',
    choices: [
      {
        id: 'get-off',
        label: '趁卸货时溜下车',
        outcome: '你落在一片完全陌生的地面上，第一件事是找一个能藏身的角落。',
        effects: { energy: -6, mood: 4, hunger: -6 },
      },
      {
        id: 'stay-truck',
        label: '躲在车厢里再等等',
        outcome: '车又开了半天。你饿得发晕，最后在一个红灯路口跳了下去。',
        effects: { energy: -14, hunger: -12, health: -4 },
      },
    ],
    weight: 10,
    conditions: { requiredFlag: 'truck-migrated', months: [11, 12, 1, 2, 3, 4] },
    oncePerLife: true,
  },
  {
    id: 'ev-branch-truck-arrive',
    category: 'branch',
    title: '新的气味',
    body:
      '这里的冬天不下雪。路边有从没见过的树，空气里有水汽和花香，连垃圾站的味道都不一样。',
    footnote: '跨气候带迁移会同时带来食源、病原与竞争者的全面重置，存活概率高度不确定。',
    choices: [
      {
        id: 'explore',
        label: '沿着有饭味的方向走',
        outcome: '你在一排小吃摊后面找到了新的食源，也遇到了新的同类。',
        effects: { hunger: 12, energy: -8, mood: 6, enforcementHeat: 0 },
      },
      {
        id: 'hide',
        label: '先在原地躲两天',
        outcome: '你躲在一辆废弃三轮车下面，观察这里的规矩。',
        effects: { energy: 8, hunger: -8, mood: 2 },
      },
    ],
    weight: 8,
    conditions: { requiredFlag: 'truck-migrated', months: [1, 2, 3, 4] },
    oncePerLife: true,
  },
  {
    id: 'ev-branch-truck-rest-stop',
    category: 'branch',
    title: '高速服务区的半小时',
    body:
      '货车熄了火，司机下车去接热水。车厢外飘来{{human:泡面与烤肠|滚烫又浓烈的香味}}，风已经不像出发那天那么割脸了。',
    footnote: '跨省物流车辆沿途经停的高速服务区，常留下迷路或中途跳车的流浪猫狗。',
    choices: [
      {
        id: 'sip-and-return',
        label: '飞快舔两口地上的雨水，立刻钻回车厢',
        outcome: '引擎再次轰鸣前你缩回了纸箱缝里。司机关门时嘀咕了一句「哪来的毛」，但车继续往南开了。',
        effects: { hunger: 6, energy: -4, mood: 6 },
      },
      {
        id: 'beg-driver',
        label: '站在车轮旁，抬头看刚回来的司机',
        outcome: '他吓了一跳，骂了句脏话，却还是把半截烤肠掰碎扔进了车厢角落。',
        effects: { hunger: 16, trust: 10, mood: 10 },
      },
    ],
    weight: 9,
    conditions: { requiredFlag: 'truck-migrated' },
    oncePerLife: true,
  },
  {
    id: 'ev-branch-truck-accent',
    category: 'branch',
    title: '异乡口音里的呼唤',
    body:
      '糖水铺的老板娘用你从没听过的{{human:南方口音|软绵绵带尾音的腔调}}叫了你两声，顺手把小碟里的鱼汤倒在树荫下。',
    footnote: '跨越气候带后，即便听不懂地方方言，动物仍能通过语调高低与肢体姿态迅速识别善意。',
    choices: [
      {
        id: 'answer-call',
        label: '走过去喝光鱼汤，冲她叫一声',
        outcome: '她笑眯眯地记住了你，说以后每天下午收摊都给你留一口。异乡的风忽然没那么陌生了。',
        effects: { hunger: 16, trust: 12, mood: 12, gainName: { name: '阿南', giver: '糖水铺老板娘' } },
      },
      {
        id: 'drink-quiet',
        label: '等她回屋后，安静把碗舔干净',
        outcome: '鱼汤很鲜，没有北方的冰碴。你把这家店的气味记在了新地图的第一个格子里。',
        effects: { hunger: 14, mood: 6, energy: 4 },
      },
    ],
    weight: 9,
    conditions: { requiredFlag: 'truck-migrated' },
    oncePerLife: true,
  },

  /* ---------------- V3.3 特殊善终与高警戒惊魂事件链 ---------------- */
  {
    id: 'ev-branch-reunited-home',
    category: 'branch',
    title: '扫响的那一声「滴」',
    body:
      '寻宠志愿者的便携扫描仪贴近你后颈时，忽然发出清脆的一声「滴」。不到一小时，一辆打着双闪的车急停在路边，车门甩开，那个你以为这辈子再也听不到的{{human:沙哑哭腔|熟悉得让喉咙发紧的呼唤}}冲着你喊出了旧名字。',
    footnote: '植入微芯片与同城寻宠启事接力，是走失宠物在漫长流浪后重返原主怀抱的最重要桥梁。',
    choices: [
      {
        id: 'run-to-owner',
        label: '拼命冲过去，一头扎进那双发抖的手臂里',
        outcome: '泪水滴在你的鼻尖上，还是记忆里那股淡淡的洗衣粉味。漫长的街头风雪，在这一秒真正结束了。',
        effects: {
          mood: 20,
          trust: 20,
          triggerEnding: {
            endingType: 'reunited-home',
            cause: '在无数次擦肩之后，原来的主人循着启事与芯片终于把你抱回了家',
            trueName: '归归',
          },
        },
      },
      {
        id: 'hesitate-street',
        label: '站在三步外多看了一眼，还是转身跑回熟悉的巷子',
        outcome: '你不确定自己还能不能适应那扇关上的门。身后那声呼唤在风里响了很久。',
        effects: { mood: -4, trust: 6, familiarityDelta: 8 },
      },
    ],
    weight: 7,
    conditions: {
      minAgeMonths: 6,
      minTrust: 45,
      territories: ['transit-hub', 'underground-garage', 'city-park', 'commercial-street'],
    },
    oncePerLife: true,
  },
  {
    id: 'ev-branch-rescue-sanctuary',
    category: 'branch',
    title: '城郊救助小院的来信',
    body:
      '常来喂你的救助阿姨这次开来一辆装满旧毯子的面包车。她轻声说，你已经熬过了太多个寒暑，大城里难找愿意接手的人家，但郊区有座民间救助小院，院里有大锅热饭、暖棚和几十只安安静静的老家伙。',
    footnote: '对于大龄、带慢性病或受限于禁养肩高条例的流浪猫狗，民间救助基地与安宁小院常是比街头更体面的终老去处。',
    choices: [
      {
        id: 'go-sanctuary',
        label: '慢慢走上航空箱，去那座有热饭的小院安度晚年',
        outcome: '郊区的风比城里清亮，铁盆每天准时盛满温热的肉粥。你晒着长长的冬日太阳，体面地走完了余生。',
        effects: {
          mood: 18,
          health: 10,
          triggerEnding: {
            endingType: 'sanctuary-natural',
            cause: '在城郊民间救助小院的暖棚与同伴之间，平静而体面地走完余生',
          },
        },
      },
      {
        id: 'stay-my-street',
        label: '摇摇头退回老墙根，守着这条自己认得的街',
        outcome: '阿姨没有强求，把半袋新粮留在窝边，说什么时候累了她再来接你。',
        effects: { hunger: 16, mood: 6, trust: 8 },
      },
    ],
    weight: 7,
    conditions: { minAgeMonths: 36, minTrust: 40 },
    oncePerLife: true,
  },
  {
    id: 'ev-branch-impound-escape',
    category: 'regulation',
    title: '合拢之前的铁网缺口',
    body:
      '整治警戒拉到最高的那晚，两辆白灯闪耀的执法车堵住了巷子两头。长柄捕网贴着地面压过来，退路只剩变电箱背后一道仅容半个身位钻过的{{human:生锈铁栅栏缝|锋利冰冷的窄口}}。',
    footnote: '高执法警戒区内的集中收容清查对流浪动物极具冲击，能在最后关头辨识逃生窄缝往往取决于对街区的熟悉度。',
    choices: [
      {
        id: 'squeeze-gap',
        label: '拼尽全力收紧肋骨，从生锈铁栅栏缝硬挤出去',
        outcome: '铁丝刮掉一撮背毛，可你终究在网口合拢前的半秒冲进了黑夜。你活下来了，警戒也被甩在了两条街外。',
        effects: {
          energy: -14,
          health: -6,
          enforcementHeat: -28,
          mood: 4,
          addFlag: 'impoundEscaped',
          changeTerritory: 'random-adjacent',
        },
      },
      {
        id: 'freeze-shadow',
        label: '死死压低身子贴进排水沟暗影赌一把',
        outcome: '强光手电从你背脊上方两寸扫过，靴子踩过水洼渐行渐远。你浑身僵冷，却逃过一劫。',
        effects: { energy: -8, enforcementHeat: -18, mood: -4, addFlag: 'impoundEscaped' },
        risk: { chance: 0.3, healthLoss: 16, message: '长杆终究还是勾到了你的后腿，你拼命挣脱时摔伤了脚踝。', injury: true },
      },
    ],
    weight: 12,
    conditions: { minEnforcementHeat: 75, minAgeMonths: 4 },
    oncePerLife: true,
  },
];
