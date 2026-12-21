import type { GameEvent } from '../../types';

/** 24 品种 × 3 条专属事件（品种天赋与差异的具象化，含 V3.1 与 V3.3 全量扩充） */
export const BREED_EVENTS: GameEvent[] = [
  // ---------------------- 狸花 ----------------------
  {
    id: 'breed-lihua-night-hunt',
    category: 'breed',
    title: '夜里的小动静',
    body:
      '墙根有细碎的{{human:老鼠|会跑的小黑影}}。你的身体先于念头压低了，尾巴一下一下地摆。',
    footnote: '狸花猫的捕猎驱动与抗病能力，是在城市缝隙里存活下来的重要资本。',
    choices: [
      {
        id: 'hunt',
        label: '伏低，扑过去',
        outcome: '一口咬住，热的东西在你嘴里挣扎了两下就不动了。今晚不饿。',
        effects: { hunger: 16, energy: -5, mood: 6 },
      },
      {
        id: 'watch',
        label: '只是看着它跑掉',
        outcome: '你看着它钻回洞里，忽然觉得这条巷子也有自己的秩序。',
        effects: { mood: 2 },
      },
    ],
    weight: 10,
    conditions: { breedIds: ['cat-lihua'], minAgeMonths: 4 },
    oncePerLife: true,
  },
  {
    id: 'breed-lihua-orange-invader',
    category: 'breed',
    title: '闯进来的橘色大猫',
    body:
      '一只比你大一圈的{{human:橘猫|橘色的圆影子}}踩进了你的地盘，尾巴高高竖着，像在宣示什么。',
    footnote: '流浪猫的领地重叠很常见，冲突多以威慑、追逐代替真正的撕咬。',
    choices: [
      {
        id: 'fight',
        label: '弓背，正面顶上去',
        outcome: '你们对峙了很久，它先移开了视线。地盘保住了，你掉了一撮毛。',
        effects: { health: -5, mood: 8, energy: -6 },
      },
      {
        id: 'share',
        label: '让开半步，允许它留下',
        outcome: '它没有赶你走。后来你们常常隔着半米一起晒太阳。',
        effects: { mood: 4, hunger: 2 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['cat-lihua'], minAgeMonths: 8 },
    oncePerLife: true,
  },
  {
    id: 'breed-lihua-slow-feeder',
    category: 'breed',
    title: '慢慢来的那个人',
    body:
      '她每天同一时间来，放下碗就退到三米外坐着，不看你，也不叫你。第七天，你终于往前挪了一步。',
    footnote: '对警觉性高的猫，最有效的靠近方式是「忽视」——把选择权交还给动物。',
    choices: [
      {
        id: 'approach',
        label: '走过去，在她脚边吃',
        outcome: '她一动不动，只是呼吸变轻了。你吃完了整碗。',
        effects: { hunger: 14, trust: 14, mood: 6 },
      },
      {
        id: 'wait',
        label: '等她走了再吃',
        outcome: '饭还是热的。你吃着，忽然有点想知道她明天还来不来。',
        effects: { hunger: 10, trust: 6 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['cat-lihua'] },
    oncePerLife: true,
  },

  // ---------------------- 橘猫 ----------------------
  {
    id: 'breed-orange-canteen-pork',
    category: 'breed',
    title: '食堂后门的红烧肉',
    body:
      '后门开着一条缝，{{human:红烧肉|油亮的、甜咸的方块}}的味道涌出来。里面有人在喊，锅铲敲得很响。',
    footnote: '高校与单位食堂后门是流浪猫最稳定的高热量食源，也最容易形成固定聚集。',
    choices: [
      {
        id: 'slip-in',
        label: '贴着墙根溜进去',
        outcome: '你叼起一块就退出来，没人发现。这是本月最好的一顿。',
        effects: { hunger: 24, mood: 10, enforcementHeat: 3 },
      },
      {
        id: 'wait-outside',
        label: '在门外等着',
        outcome: '一个洗碗的阿姨出来倒水，看见你，回去拿了半个馒头。',
        effects: { hunger: 12, trust: 6 },
      },
    ],
    weight: 10,
    conditions: { breedIds: ['cat-orange'], minAgeMonths: 5 },
    oncePerLife: true,
  },
  {
    id: 'breed-orange-fence-stuck',
    category: 'breed',
    title: '卡住的肚子',
    body:
      '你想从铁栅栏中间挤过去，前半身过去了，后半身停住了。你听见{{human:笑声|一阵一阵的震动}}。',
    footnote: '肥胖与体型是流浪猫被卡、被困的常见原因，脱困失败可导致脱水与挤压伤。',
    choices: [
      {
        id: 'push',
        label: '拼命往前挤',
        outcome: '你硬生生挤了过去，肋下留了一道红印，喘了很久。',
        effects: { health: -7, energy: -8, mood: -3 },
      },
      {
        id: 'back',
        label: '慢慢往后退',
        outcome: '你退了出来，绕了很远的路，但一根毛也没少。',
        effects: { energy: -6, mood: 2 },
      },
      {
        id: 'meow',
        label: '大声叫，让人来帮你',
        outcome: '有人过来把你托了过去，还顺手摸了摸你的头。',
        effects: { health: -2, trust: 10, mood: 5 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['cat-orange'], minAgeMonths: 6 },
    oncePerLife: true,
  },
  {
    id: 'breed-orange-campus-wall',
    category: 'breed',
    title: '被拍上校园墙',
    body:
      '一个学生蹲下来对着你举着{{human:手机|会发光的薄片}}。第二天，你的照片出现在很多人都在看的{{human:校园墙|一块贴满纸的墙}}上。',
    footnote: '社交平台的曝光能显著提高领养率，也让「网红流浪猫」承受更多投喂与围观压力。',
    choices: [
      {
        id: 'pose',
        label: '坐着不动，让她拍',
        outcome: '评论里有人说「想接它回家」。三天后真的有人来找你。',
        effects: { trust: 12, mood: 8 },
        requires: { species: 'cat' },
      },
      {
        id: 'leave',
        label: '转身走开',
        outcome: '照片只拍到你的尾巴。你照旧在食堂后门等饭。',
        effects: { mood: 2 },
      },
    ],
    weight: 7,
    conditions: { breedIds: ['cat-orange'], minAgeMonths: 6 },
    oncePerLife: true,
  },

  // ---------------------- 三花 ----------------------
  {
    id: 'breed-calico-storm-move',
    category: 'breed',
    title: '雨还没落下',
    body:
      '空气里有{{human:雷雨|远处的低鸣}}。别的猫还在睡，你已经站起来，开始找更高的地方。',
    footnote: '气压与湿度变化会先于降雨出现，部分动物能提前感知并迁移。',
    choices: [
      {
        id: 'move',
        label: '立刻往高处搬',
        outcome: '后半夜暴雨灌进了旧窝，你在车棚顶上看着水漫过去。',
        effects: { energy: -10, mood: 8, health: 2, shelterLevel: 1 },
      },
      {
        id: 'ignore',
        label: '大概不会下吧',
        outcome: '雨还是来了，比你想的更大。',
        effects: { health: -10, energy: -6, mood: -6 },
      },
    ],
    weight: 9,
    conditions: { breedIds: ['cat-calico'] },
    oncePerLife: true,
  },
  {
    id: 'breed-calico-old-balcony',
    category: 'breed',
    title: '老楼二层的阳台',
    body:
      '阳台边放着一只旧碗，碗底有干掉的{{human:猫粮|硬硬的小颗粒}}。窗里有个老人朝你招手，动作很慢。',
    footnote: '老旧小区的高龄独居者与流浪猫之间，常形成长期而安静的互助关系。',
    choices: [
      {
        id: 'jump',
        label: '跳上去',
        outcome: '你吃到了一把有点潮的猫粮。老人坐在窗边看着你，一句话也没说。',
        effects: { hunger: 16, trust: 8, mood: 6 },
      },
      {
        id: 'wait',
        label: '在楼下叫两声',
        outcome: '老人端了碗下来，放在台阶上，又慢慢走回去。',
        effects: { hunger: 10, trust: 5 },
      },
    ],
    weight: 7,
    conditions: { breedIds: ['cat-calico'], urbanTiers: ['suburban-old', 'county-town'] },
    oncePerLife: true,
  },
  {
    id: 'breed-calico-net-dodge',
    category: 'breed',
    title: '背后的网兜',
    body:
      '你听见身后有一种很轻的、布擦过空气的声音。回来的路上，你已经拐进了岔口。',
    footnote: '救助与捕捉有时使用网兜，警觉性高的个体更难被捕获，也更难获得救治机会。',
    choices: [
      {
        id: 'dodge',
        label: '加速，钻进管道',
        outcome: '网兜扑空。你在管道里等到天黑，才敢出来。',
        effects: { energy: -8, mood: 4, enforcementHeat: 2 },
      },
      {
        id: 'allow',
        label: '停下来，让他们靠近',
        outcome: '他们把你装进笼子，带去做了绝育和驱虫，又放回原地。',
        effects: { health: 10, neutered: true, trust: 8, mood: -2, energy: -6 },
      },
    ],
    weight: 6,
    conditions: { breedIds: ['cat-calico'], minAgeMonths: 8 },
    oncePerLife: true,
  },

  // ---------------------- 纯白 ----------------------
  {
    id: 'breed-white-coal-dust',
    category: 'breed',
    title: '煤堆里的白猫',
    body:
      '你钻进煤堆躲风，出来时成了灰的。有人看见你，笑了一下，说了一句{{human:这只猫怎么这么脏|一串轻快的音节}}。',
    footnote: '浅色毛发的流浪动物更容易被注意，也更容易被误认为「刚走失的家猫」。',
    choices: [
      {
        id: 'clean',
        label: '花很久舔干净',
        outcome: '你舔到舌头麻木，毛只白回来一半，心情更差了。',
        effects: { mood: -6, energy: -8, health: -2 },
      },
      {
        id: 'accept',
        label: '就这样吧',
        outcome: '灰毛反而让你在夜里不那么显眼，你睡得很好。',
        effects: { mood: 2, energy: 6 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['cat-white'] },
    oncePerLife: true,
  },
  {
    id: 'breed-white-mistaken-pet',
    category: 'breed',
    title: '「你家的猫跑出来了吧」',
    body:
      '一个女孩把你抱起来，左右看了看，对旁边的人说了这句话。她的手很暖，你听见{{human:寻猫启事|贴在墙上的纸}}。',
    footnote: '外观接近家猫的流浪个体，更容易被误认、被临时收留，也更容易被真正的主人错过。',
    choices: [
      {
        id: 'purr',
        label: '往她怀里缩，发出呼噜声',
        outcome: '她把你抱回家，给了你一个纸箱和一碗水，说先帮你找主人。',
        effects: { hunger: 14, trust: 14, mood: 8, energy: 8 },
      },
      {
        id: 'struggle',
        label: '挣脱，跳下去',
        outcome: '你落在地上就跑，她在后面喊了两声。你回到了自己的巷子。',
        effects: { energy: -8, trust: -4, mood: -2 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['cat-white'], urbanTiers: ['metro-core', 'suburban-old'] },
    oncePerLife: true,
  },
  {
    id: 'breed-white-scooter-behind',
    category: 'breed',
    title: '身后的电动车',
    body:
      '夜里你走在路灯下，白毛被照得很亮。身后有一种{{human:电动车|没有声音的滑行}}正在靠近。',
    footnote: '夜间白色毛发反光明显，却无法替代对车辆声音的警觉；静音电动车是新的城市风险。',
    choices: [
      {
        id: 'leap',
        label: '突然往侧面跳',
        outcome: '车轮擦着你的尾巴过去，骑车的人骂了一句。',
        effects: { energy: -6, mood: -2 },
        risk: { chance: 0.12, healthLoss: 20, message: '你被车把带倒，在地上滚了两圈。', injury: true },
      },
      {
        id: 'walk',
        label: '照原路慢慢走',
        outcome: '车从你身边绕了过去。你甚至没抬头。',
        effects: { mood: 1 },
        risk: { chance: 0.1, healthLoss: 24, message: '车没有绕。你的后腿被压了一下。', injury: true },
      },
    ],
    weight: 6,
    conditions: { breedIds: ['cat-white'], urbanTiers: ['metro-core', 'suburban-old'] },
  },

  // ---------------------- 英短 ----------------------
  {
    id: 'breed-bsh-leftover-gastritis',
    category: 'breed',
    title: '剩饭的代价',
    body:
      '你吃了巷口那盆混着辣椒油的剩饭。半夜，{{human:胃|肚子里的一只手}}开始拧，你吐在墙角，站都站不稳。',
    footnote: '长期家养的品种猫肠道菌群更适应商品粮，突然进食高油高盐人类食物易诱发急性胃肠炎。',
    choices: [
      {
        id: 'endure',
        label: '缩起来，硬扛过去',
        outcome: '你疼了一整夜，天亮时才勉强能走。',
        effects: { health: -14, hunger: -8, sick: true, mood: -6 },
      },
      {
        id: 'seek-help',
        label: '去那个总喂猫的门口叫',
        outcome: '门开了，有人看了一眼你的样子，把你装进笼子带去了医院。',
        effects: { health: 6, trust: 12, mood: 2, energy: -6 },
        requires: { trust: 25 },
      },
    ],
    weight: 9,
    conditions: { breedIds: ['cat-bsh'], minAgeMonths: 6 },
    oncePerLife: true,
  },
  {
    id: 'breed-bsh-recognized',
    category: 'breed',
    title: '「这是英短吧？」',
    body:
      '两个人停下来，其中一个指着你说了一句{{human:这是英短吧，怎么会在这儿|一长串惊讶的音节}}。他们开始打电话。',
    footnote: '品种猫在街头的存活率未必更高，但因辨识度高，被救助与领养的概率显著上升。',
    choices: [
      {
        id: 'stay',
        label: '坐着让他们看',
        outcome: '半小时后，一个愿意接手的人来了，带了航空箱。',
        effects: { trust: 12, mood: 6, energy: 4 },
      },
      {
        id: 'flee',
        label: '钻到车底',
        outcome: '他们在车边等了很久，最后走了。你等到路灯灭了才出来。',
        effects: { energy: -6, trust: -4, mood: -2 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['cat-bsh'] },
    oncePerLife: true,
  },
  {
    id: 'breed-bsh-dealer-watch',
    category: 'breed',
    title: '笼子里的同类',
    body:
      '一辆面包车停在路边，后备箱开着，里面叠着几只铁笼。笼子里有和你毛色很像的猫，眼睛都看着外面。',
    footnote: '非法繁殖与倒卖常使用无标识车辆与叠放铁笼；品种猫是主要目标。',
    choices: [
      {
        id: 'hide',
        label: '压低身体，绕开',
        outcome: '你贴着墙根走远，回头看了一眼，笼子已经被盖上布。',
        effects: { mood: -8, energy: -4, enforcementHeat: 2 },
      },
      {
        id: 'watch',
        label: '躲在远处盯着',
        outcome: '你记住了车牌的一角。后来有志愿者在那片区域蹲守了很多天。',
        effects: { mood: -4, trust: 3 },
      },
    ],
    weight: 5,
    conditions: { breedIds: ['cat-bsh'], urbanTiers: ['metro-core', 'suburban-old'] },
    oncePerLife: true,
  },

  // ---------------------- 布偶 ----------------------
  {
    id: 'breed-ragdoll-matted-fur',
    category: 'breed',
    title: '打结的长毛',
    body:
      '你的后腿内侧结成了硬块，每走一步都扯着皮。好心人拿剪刀过来，你听见{{human:别动，我给你剪开|一串很轻的声音}}。',
    footnote: '长毛猫在野外无法完成自我清洁，毛结会导致皮肤缺血、感染与行动受限。',
    choices: [
      {
        id: 'trust',
        label: '趴下，让他剪',
        outcome: '剪刀很凉，但他的手很稳。剪完之后，你第一次觉得走路这么轻。',
        effects: { health: 10, trust: 14, mood: 8 },
      },
      {
        id: 'resist',
        label: '挣扎着跑开',
        outcome: '毛结还在，皮肤更红了。你在角落里舔了很久，越舔越糟。',
        effects: { health: -8, trust: -4, sick: true },
      },
    ],
    weight: 10,
    conditions: { breedIds: ['cat-ragdoll'], minAgeMonths: 6 },
    oncePerLife: true,
  },
  {
    id: 'breed-ragdoll-trust-stranger',
    category: 'breed',
    title: '不会躲的本能',
    body:
      '一只手伸过来，你没有躲。它把你整个抱起来，你的身体软软地垂着，像一件被捡起的衣服。',
    footnote: '布偶猫以温顺、低防御著称，这在街头反而是致命弱点。',
    choices: [
      {
        id: 'limp',
        label: '就这样被抱着',
        outcome: '抱着你的人愣了一下，说「怎么这么乖」，然后把你带回了家。',
        effects: { trust: 16, mood: 8, hunger: 8 },
      },
      {
        id: 'tense',
        label: '突然绷紧，挣脱',
        outcome: '你落地时崴了一下，但保住了自由。',
        effects: { health: -4, energy: -6, trust: -5 },
      },
    ],
    weight: 9,
    conditions: { breedIds: ['cat-ragdoll'] },
    oncePerLife: true,
  },
  {
    id: 'breed-ragdoll-urgent-post',
    category: 'breed',
    title: '紧急寻领养',
    body:
      '有人给你拍了照，写了一行{{human:布偶，疑似弃养，急寻领养|很多字的方块}}。照片里的你，比你以为的还要瘦。',
    footnote: '品种猫的领养帖传播速度快，但「急寻」也可能带来不合适的接手者。',
    choices: [
      {
        id: 'hope',
        label: '在约定的地方等',
        outcome: '第二天来了两个人，一个带了笼子，一个带了毯子。',
        effects: { trust: 10, mood: 8, energy: 4 },
      },
      {
        id: 'hide',
        label: '不出现',
        outcome: '他们在那里等了两个小时。你在远处看着，没有过去。',
        effects: { mood: -4, trust: -6 },
      },
    ],
    weight: 7,
    conditions: { breedIds: ['cat-ragdoll'], minAgeMonths: 8 },
    oncePerLife: true,
  },

  // ---------------------- 无毛猫 ----------------------
  {
    id: 'breed-sphynx-tea-shop-vent',
    category: 'breed',
    title: '奶茶店的热风口',
    body:
      '店门口的风是热的，带着甜味。你把整个身体贴在出风口上，{{human:店员|在里面走动的人}}看见了你，笑了一下。',
    footnote: '无毛猫缺乏被毛保温，冬季必须依赖外部热源，否则失温速度极快。',
    choices: [
      {
        id: 'stay',
        label: '一整天都不离开',
        outcome: '店员没赶你，还放了一杯温水在旁边。你活过了这个寒潮。',
        effects: { health: 8, energy: 10, mood: 8, trust: 6 },
      },
      {
        id: 'peek',
        label: '趁门开时溜进店里',
        outcome: '店里的暖气让你昏昏欲睡，然后你被抱了出去，放在门内的纸箱里。',
        effects: { health: 6, energy: 6, trust: 10, hunger: 6 },
      },
    ],
    weight: 12,
    conditions: { breedIds: ['cat-sphynx'], months: [11, 12, 1, 2, 3] },
    oncePerLife: true,
  },
  {
    id: 'breed-sphynx-sunburn',
    category: 'breed',
    title: '晒伤的背',
    body:
      '你找到一块正午的阳光，趴了下去。醒来时，背上像被{{human:火|看不见的针}}扎过，一碰就疼。',
    footnote: '无毛猫皮肤缺乏毛发保护，长时间直射日光可造成严重晒伤，甚至增加皮肤病变风险。',
    choices: [
      {
        id: 'shade',
        label: '立刻挪到阴影里',
        outcome: '你在阴凉处趴了两天，背上的红慢慢退成褐色。',
        effects: { health: -6, energy: 4, mood: -2 },
      },
      {
        id: 'cool',
        label: '去湿地上打滚',
        outcome: '泥土糊住了背，疼是轻了，但皮肤开始发炎。',
        effects: { health: -9, sick: true, mood: -2 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['cat-sphynx'], months: [6, 7, 8] },
    oncePerLife: true,
  },
  {
    id: 'breed-sphynx-alien-cat',
    category: 'breed',
    title: '「这什么外星猫」',
    body:
      '一群人围过来，有人蹲下，有人举着{{human:手机|发光的薄片}}。一个小声说：{{human:它是不是生病了|一串犹豫的音节}}。',
    footnote: '无毛猫外观特殊，容易被误认为患病或野生动物，从而获得额外关注与救助机会。',
    choices: [
      {
        id: 'allow',
        label: '让他们看清你',
        outcome: '有人把你抱去了附近的宠物医院，医生给你做了检查，还给你盖了毯子。',
        effects: { health: 10, trust: 12, mood: 6, hunger: 8 },
      },
      {
        id: 'hide',
        label: '从人群缝隙里钻走',
        outcome: '你回到自己的角落。人群散了，没有人跟来。',
        effects: { energy: -6, mood: -4 },
      },
    ],
    weight: 7,
    conditions: { breedIds: ['cat-sphynx'] },
    oncePerLife: true,
  },

  // ---------------------- 大黄 ----------------------
  {
    id: 'breed-tugou-old-yard',
    category: 'breed',
    title: '守着的旧院子',
    body:
      '院墙塌了一角，里面长满草。你从小在这里长大，每块砖都有你的气味。拆迁的红字已经刷到了门口。',
    footnote: '拆迁区域的流浪犬常因「守家」而拒绝离开，随施工推进面临断粮与围挡困住。',
    choices: [
      {
        id: 'stay',
        label: '继续守着',
        outcome: '你照旧在门口趴了一夜。第二天，推土机的声音更近了。',
        effects: { mood: 4, hunger: -6, energy: -4 },
      },
      {
        id: 'mark',
        label: '把气味重新标一遍',
        outcome: '你沿着院墙走了一圈，把每根柱子都蹭了一遍。这像是一种告别。',
        effects: { mood: 8, energy: -8, hunger: -4 },
      },
    ],
    weight: 9,
    conditions: { breedIds: ['dog-tugou'], urbanTiers: ['suburban-old', 'county-town', 'rural-village'] },
    oncePerLife: true,
  },
  {
    id: 'breed-tugou-hardware-shop',
    category: 'breed',
    title: '五金店门口的铝盆',
    body:
      '铝盆里有半盆拌了汤的饭。老板坐在门口抽烟，看见你，用下巴指了指盆，说了一句{{human:吃吧|两个短促的音节}}。',
    footnote: '城郊与县城的五金店、汽修铺常自发投喂，是「厂区看门狗」分支最常见的入口。',
    choices: [
      {
        id: 'eat',
        label: '低头吃完',
        outcome: '你吃得很干净。老板又点了一支烟，说「以后就在这儿待着吧」。',
        effects: { hunger: 20, trust: 12, mood: 8 },
      },
      {
        id: 'guard',
        label: '吃完后在门口趴下',
        outcome: '那一夜有个陌生人靠近卷帘门，你叫了两声。老板第二天给你加了肉。',
        effects: { hunger: 16, trust: 16, mood: 10, energy: -4 },
      },
    ],
    weight: 10,
    conditions: { breedIds: ['dog-tugou'], urbanTiers: ['suburban-old', 'county-town'], minAgeMonths: 8 },
    oncePerLife: true,
  },
  {
    id: 'breed-tugou-height-check',
    category: 'breed',
    title: '拿尺子的人',
    body:
      '两个穿制服的人站在巷口，其中一个手里有一把{{human:卷尺|会缩回去的软尺}}。他们看向你的肩背。',
    footnote: '部分重点管理区以肩高作为限养参考，超标的中华田园犬处境往往比烈性犬更尴尬。',
    choices: [
      {
        id: 'freeze',
        label: '站着别动，让他们量',
        outcome: '尺子在你肩上方停了一下。他们说了几句，最后只是记录了地址。',
        effects: { enforcementHeat: 8, mood: -4, trust: -2 },
      },
      {
        id: 'slip',
        label: '慢慢退进院子里',
        outcome: '你退到门后，等他们走远。院子暂时还是安全的。',
        effects: { enforcementHeat: -4, energy: -4, mood: -2 },
      },
    ],
    weight: 7,
    conditions: { breedIds: ['dog-tugou'], urbanTiers: ['metro-core', 'suburban-old'] },
    oncePerLife: true,
  },

  // ---------------------- 串串 ----------------------
  {
    id: 'breed-mixed-market-rain',
    category: 'breed',
    title: '菜场摊底',
    body:
      '雨把菜场门口冲得很脏，你钻进摊底，头顶是塑料布，脚边是掉落的{{human:菜叶|湿软的绿片}}。',
    footnote: '菜场、早市是流浪犬稳定的低热量食源，也常因卫生问题成为驱赶重点。',
    choices: [
      {
        id: 'stay',
        label: '在摊底等到雨停',
        outcome: '摊主踢了你一脚，不重，只是让你往里面挪。你睡了整个下午。',
        effects: { energy: 12, health: 2, mood: 4 },
      },
      {
        id: 'root',
        label: '翻找能吃的',
        outcome: '你找到半块豆腐和一点肉皮，勉强吃饱。',
        effects: { hunger: 12, energy: -4, health: -2 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['dog-mixed-pup'] },
    oncePerLife: true,
  },
  {
    id: 'breed-mixed-walk-group',
    category: 'breed',
    title: '混进遛狗队伍',
    body:
      '傍晚，一群有绳子的狗从河边走过。你犹豫了一下，跟在了队伍最后。没有人赶你。',
    footnote: '流浪犬混入遛狗群体可短暂获得社交与食源，但也增加冲突与疾病传播风险。',
    choices: [
      {
        id: 'join',
        label: '一直跟着走',
        outcome: '有个主人多带了一根火腿肠，分给了你半根。你第一次被当成「谁家的狗」。',
        effects: { hunger: 12, mood: 10, trust: 8, enforcementHeat: 2 },
      },
      {
        id: 'leave',
        label: '跟一段就离开',
        outcome: '你在岔路口停下，看着他们走远。',
        effects: { mood: 4, energy: -2 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['dog-mixed-pup'], minAgeMonths: 8 },
    oncePerLife: true,
  },
  {
    id: 'breed-mixed-ad-poster',
    category: 'breed',
    title: '无人问津的领养海报',
    body:
      '墙上贴着一张纸，照片里是你，下面写着{{human:串串，性格温顺，求领养|密集的方块字}}。纸角已经卷了。',
    footnote: '混血犬的领养转化率普遍低于品种犬，「不够好看」是收容所里最沉默的淘汰理由。',
    choices: [
      {
        id: 'wait',
        label: '在海报下面趴着',
        outcome: '很多人拍照，没人停下。一个女孩蹲下来摸了摸你，说「我记住你了」。',
        effects: { mood: -2, trust: 6 },
      },
      {
        id: 'tear',
        label: '把海报蹭掉',
        outcome: '纸落在地上，被雨泡烂。你反而轻松了一点。',
        effects: { mood: 4, energy: -2 },
      },
    ],
    weight: 7,
    conditions: { breedIds: ['dog-mixed-pup'], minAgeMonths: 10 },
    oncePerLife: true,
  },

  // ---------------------- 泰迪 ----------------------
  {
    id: 'breed-poodle-mop-dog',
    category: 'breed',
    title: '变成拖把',
    body:
      '雨水把你的毛压成一缕一缕，走路时在地上拖。有小孩指着你笑，说{{human:好像拖把|一串清脆的音节}}。',
    footnote: '长毛小型犬在街头极易毛发缠结，失去保温能力，同时外观也会降低领养意愿。',
    choices: [
      {
        id: 'shake',
        label: '拼命甩，甩掉水',
        outcome: '水甩掉一些，毛还是结着，但你没那么冷了。',
        effects: { health: -2, mood: 2, energy: -2 },
      },
      {
        id: 'hide',
        label: '找地方躲雨',
        outcome: '你缩在空调外机后面，听见雨下了一整夜。',
        effects: { energy: 6, health: -4, mood: -4 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['dog-poodle'], months: [3, 4, 5, 6, 7, 8] },
    oncePerLife: true,
  },
  {
    id: 'breed-poodle-food-robbed',
    category: 'breed',
    title: '大狗走过来了',
    body:
      '你刚在墙角找到一点吃的，一只比你大三倍的狗已经站到了面前，喉咙里有低低的{{human:低吼|闷雷一样的震动}}。',
    footnote: '体型差异决定街头资源的分配，小型犬在食物冲突中几乎总是退让的一方。',
    choices: [
      {
        id: 'yield',
        label: '让开',
        outcome: '它吃了那点东西，你退到两米外，等它走。',
        effects: { hunger: -6, mood: -4 },
      },
      {
        id: 'bark',
        label: '竖起毛，叫回去',
        outcome: '它愣了一下，居然退了半步，你抢回了一半。',
        effects: { hunger: 4, health: -6, mood: 6 },
        risk: { chance: 0.22, healthLoss: 14, message: '它扑上来咬住你的后颈，甩了两下才松口。', injury: true },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['dog-poodle'] },
    oncePerLife: true,
  },
  {
    id: 'breed-poodle-mom-bath',
    category: 'breed',
    title: '「先带回去洗个澡」',
    body:
      '一个抱着孩子的女人停下来，看了看你，又看了看孩子。她说{{human:先带回去洗个澡吧|一段很长的音节}}。',
    footnote: '小型、亲人的弃养犬最容易被临时收留，但「先洗澡」之后是否留下，取决于家庭共识。',
    choices: [
      {
        id: 'follow',
        label: '跟着她走',
        outcome: '热水、泡沫、吹风机。你抖了一路，最后在她家的地毯上睡着了。',
        effects: { health: 8, trust: 16, mood: 10, hunger: 10 },
      },
      {
        id: 'fear',
        label: '害怕吹风机，躲到沙发下',
        outcome: '她没有勉强你，放了一碗饭就去忙了。你在沙发下待到半夜。',
        effects: { trust: 6, mood: 2, energy: 4 },
      },
    ],
    weight: 7,
    conditions: { breedIds: ['dog-poodle'], minAgeMonths: 8 },
    oncePerLife: true,
  },

  // ---------------------- 柯基 ----------------------
  {
    id: 'breed-corgi-flood-belly',
    category: 'breed',
    title: '积水淹到肚皮',
    body:
      '暴雨后的路口积了一大片水。别的狗趟过去只湿了脚，你的肚皮已经贴在水面上。',
    footnote: '短腿犬种涉水深度阈值低，城市内涝时更容易被困或失温。',
    choices: [
      {
        id: 'swim',
        label: '硬着头皮游过去',
        outcome: '你游得很难看，但到了对岸，抖了半天的水。',
        effects: { energy: -10, health: -4, mood: 2 },
      },
      {
        id: 'detour',
        label: '绕远路走天桥',
        outcome: '你多走了两公里，脚掌磨得发烫，但身上是干的。',
        effects: { energy: -12, health: -2 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['dog-corgi'], months: [6, 7, 8, 9] },
    oncePerLife: true,
  },
  {
    id: 'breed-corgi-lost-poster',
    category: 'breed',
    title: '电线杆上的照片',
    body:
      '电线杆上贴着一张纸，上面有一只和你很像的狗，下面写着{{human:重金寻狗|几个很大的字}}。照片里的它，戴着蓝色项圈。',
    footnote: '走失犬的寻回率与品种辨识度高度相关；悬赏启事常吸引大量误认与冒领。',
    choices: [
      {
        id: 'wait',
        label: '在电线杆下等',
        outcome: '第二天，一个哭着的人跑过来抱住你。你闻到了熟悉的味道。',
        effects: { trust: 18, mood: 14, hunger: 14, energy: 8 },
      },
      {
        id: 'avoid',
        label: '不喜欢被围观的记忆，走开',
        outcome: '你走开了。那张纸在雨里泡烂，慢慢没人再看。',
        effects: { mood: -4, trust: -6 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['dog-corgi'], minAgeMonths: 8 },
    oncePerLife: true,
  },
  {
    id: 'breed-corgi-high-step',
    category: 'breed',
    title: '爬不上的台阶',
    body:
      '台阶只有三级，对你来说每一级都到胸口。你试了两次，第二次滑了下来，{{human:腰|后背上的一小块}}抽了一下。',
    footnote: '短腿长背的体型使椎间盘负荷更大，跳跃与攀爬是常见的腰伤诱因。',
    choices: [
      {
        id: 'try',
        label: '再试一次',
        outcome: '你爬上去了，后腿抖了很久才站稳。',
        effects: { energy: -8, health: -4, mood: 4 },
      },
      {
        id: 'around',
        label: '找斜坡绕上去',
        outcome: '你绕了很远，从一个缓坡上去了。台阶上的东西已经被别的狗吃了。',
        effects: { energy: -6, hunger: -2 },
      },
    ],
    weight: 6,
    conditions: { breedIds: ['dog-corgi'] },
    oncePerLife: true,
  },

  // ---------------------- 金毛 ----------------------
  {
    id: 'breed-golden-bottle',
    category: 'breed',
    title: '叼着瓶子讨好',
    body:
      '你叼起一个空瓶子，走到路人脚边坐下，尾巴扫着地。它看了看你，绕开了。',
    footnote: '家养犬习得的「讨好行为」在街头并不生效，反而可能被误读为纠缠。',
    choices: [
      {
        id: 'keep',
        label: '继续叼着，等下一个人',
        outcome: '第三个人停下来，把瓶子接过去，又摸了摸你的头。',
        effects: { trust: 8, mood: 4, energy: -4 },
      },
      {
        id: 'drop',
        label: '把瓶子放下，趴着',
        outcome: '瓶子滚到路边。你趴了很久，看着人来人往。',
        effects: { mood: -2, energy: 4 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['dog-golden'] },
    oncePerLife: true,
  },
  {
    id: 'breed-golden-rent-reject',
    category: 'breed',
    title: '「这狗太大了」',
    body:
      '一对情侣在你面前停下，女孩蹲下来摸你，男孩在旁边低声说{{human:房东不会同意养这么大的狗|很长的一段话}}。',
    footnote: '大型犬在租房市场的受限程度远高于小型犬，住房条件是弃养的高频诱因。',
    choices: [
      {
        id: 'sit',
        label: '坐得更端正一点',
        outcome: '女孩看了你很久，最后还是站起来走了。你听见她说「对不起」。',
        effects: { mood: -6, trust: 4 },
      },
      {
        id: 'lean',
        label: '把头靠在她膝盖上',
        outcome: '她蹲下来抱住你，男孩叹了口气说「先带回去再说」。',
        effects: { trust: 14, mood: 10, hunger: 8 },
      },
    ],
    weight: 9,
    conditions: { breedIds: ['dog-golden'], minAgeMonths: 8 },
    oncePerLife: true,
  },
  {
    id: 'breed-golden-farm-transfer',
    category: 'breed',
    title: '郊区农场的车',
    body:
      '有人打开后备箱，里面铺着旧毯子。他说{{human:郊区有个农场，地方大|一串温和的音节}}，拍了拍车厢。',
    footnote: '重点管理区无法登记的大型犬，常被转介到城郊农场或厂区，命运因此彻底改道。',
    choices: [
      {
        id: 'jump',
        label: '跳上车',
        outcome: '车开了很久。到地方时，你看见一片很大的空地，还有两条不叫的狗。',
        effects: { mood: 8, energy: -6, hunger: 10, role: 'factory-dog' },
      },
      {
        id: 'refuse',
        label: '退开，不进车厢',
        outcome: '他等了十分钟，关上门走了。你留在了这条街。',
        effects: { mood: -2, energy: -4 },
      },
    ],
    weight: 7,
    conditions: { breedIds: ['dog-golden'], urbanTiers: ['metro-core', 'suburban-old'] },
    oncePerLife: true,
  },

  // ---------------------- 哈士奇 ----------------------
  {
    id: 'breed-husky-night-howl',
    category: 'breed',
    title: '半夜的那一声',
    body:
      '月亮很亮，你忽然仰起头，喉咙里冲出一声长长的{{human:狼嚎|能把楼震醒的声音}}。楼上的灯一盏盏亮了。',
    footnote: '哈士奇的嚎叫是典型社群沟通行为，在住宅密集区极易触发投诉与驱赶。',
    choices: [
      {
        id: 'stop',
        label: '立刻收声，钻进角落',
        outcome: '有人开窗骂了很久。你缩在垃圾房后面，一夜没再出声。',
        effects: { enforcementHeat: 6, mood: -4, energy: -2 },
      },
      {
        id: 'again',
        label: '再嚎一声',
        outcome: '整栋楼都醒了。半小时后，物业拿着手电筒出来了。',
        effects: { enforcementHeat: 14, mood: 6, energy: -6 },
        risk: { chance: 0.18, healthLoss: 10, message: '一只手电筒直射过来，你被追了两条街。' },
      },
    ],
    weight: 9,
    conditions: { breedIds: ['dog-husky'], urbanTiers: ['metro-core', 'suburban-old'] },
    oncePerLife: true,
  },
  {
    id: 'breed-husky-cool-vent',
    category: 'breed',
    title: '便利店门口的冷气',
    body:
      '门一开，冷气就涌出来。你把整个身体贴在门缝边，店员每进出一趟，你就往后挪一点。',
    footnote: '极地犬种被毛厚、散热差，夏季对高温的耐受远低于本土犬。',
    choices: [
      {
        id: 'stay',
        label: '守着这个门缝',
        outcome: '店员最后拿了个纸杯，倒了水放在门外，没有赶你。',
        effects: { health: 6, energy: 8, mood: 6, trust: 4 },
      },
      {
        id: 'enter',
        label: '趁门开溜进去',
        outcome: '你在货架间趴下，凉快了三分钟，然后被抱了出去。',
        effects: { health: 4, mood: 4, enforcementHeat: 3 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['dog-husky'], months: [6, 7, 8, 9] },
    oncePerLife: true,
  },
  {
    id: 'breed-husky-city-dash',
    category: 'breed',
    title: '往城外跑',
    body:
      '你忽然开始跑，不是为了追什么，只是脚停不下来。城市在身后变矮，{{human:环城路|一条灰色的带子}}在前面。',
    footnote: '雪橇犬种的奔跑需求与出走倾向都很强，走失后活动半径常远超普通家犬。',
    choices: [
      {
        id: 'run',
        label: '继续跑',
        outcome: '你跑到了城郊的荒地，风很干净，但这里没有任何饭味。',
        effects: { energy: -18, mood: 10, hunger: -8, role: 'stray' },
      },
      {
        id: 'turn',
        label: '停下来，回头',
        outcome: '你站在路口喘气，最后慢慢走回了熟悉的垃圾站。',
        effects: { energy: -10, mood: -2 },
      },
    ],
    weight: 7,
    conditions: { breedIds: ['dog-husky'], minAgeMonths: 10 },
    oncePerLife: true,
  },

  // ---------------------- 禁养烈性 ----------------------
  {
    id: 'breed-restricted-hide',
    category: 'breed',
    title: '车底的白天',
    body:
      '白天你不敢出来。车底很闷，油味呛人，但只有这里没有人会用{{human:异样的眼神|一种发紧的安静}}看你。',
    footnote: '禁养名录犬种在重点管理区几乎无法合法登记，饲主与救助者都面临现实压力。',
    choices: [
      {
        id: 'wait',
        label: '等到夜深再动',
        outcome: '凌晨两点你才出来，吃了点东西，又在天亮前回到车底。',
        effects: { hunger: 6, energy: -6, mood: -4 },
      },
      {
        id: 'move-out',
        label: '趁夜往城郊走',
        outcome: '你走了整夜，天亮时看见了大片工地和铁皮房。',
        effects: { energy: -16, mood: 4, hunger: -6 },
      },
    ],
    weight: 10,
    conditions: { breedIds: ['dog-restricted'], urbanTiers: ['metro-core', 'suburban-old'] },
    oncePerLife: true,
  },
  {
    id: 'breed-restricted-thief',
    category: 'breed',
    title: '翻墙的人',
    body:
      '半夜，有人翻进了{{human:汽修厂|堆满铁皮的院子}}。你站起来，喉咙里的声音比你以为的更低。',
    footnote: '大型犬的威慑力常被厂区与工地主动利用，这也是「看门狗」身份的现实起点。',
    choices: [
      {
        id: 'bark',
        label: '冲上去，吠退他',
        outcome: '那人翻墙跑了。第二天，老板给你加了一整盆肉汤拌饭，还系了根红绳。',
        effects: { hunger: 18, trust: 16, mood: 12, role: 'factory-dog' },
      },
      {
        id: 'watch',
        label: '站起来，盯着不动',
        outcome: '那人犹豫了一下，还是走了。你没有受伤，也没有得到奖励。',
        effects: { enforcementHeat: 4, mood: 4, energy: -4 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['dog-restricted'], urbanTiers: ['suburban-old', 'county-town'] },
    oncePerLife: true,
  },
  {
    id: 'breed-restricted-site-guard',
    category: 'breed',
    title: '工地的守护犬',
    body:
      '工头把一只旧碗放在集装箱边，说{{human:晚上看着点|四个很硬的音节}}，然后丢过来一块带肉的骨头。',
    footnote: '建筑工地的临时看护犬流动性极高，工程结束后被遗弃的情况并不罕见。',
    choices: [
      {
        id: 'accept',
        label: '趴下来，接受这份工作',
        outcome: '你有了一个能遮雨的集装箱角落，和每天固定的一盆饭。',
        effects: { hunger: 20, shelterLevel: 2, trust: 12, mood: 10, role: 'factory-dog' },
      },
      {
        id: 'free',
        label: '吃完就走',
        outcome: '骨头很香，但你不想再被一根绳子决定去哪里。',
        effects: { hunger: 10, mood: 2 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['dog-restricted'], urbanTiers: ['suburban-old', 'county-town', 'rural-village'] },
    oncePerLife: true,
  },

  // ---------------------- V3.1 玄猫（黑猫） ----------------------
  {
    id: 'breed-black-shadow-headlight',
    category: 'breed',
    title: '车灯里的半截影子',
    body:
      '夜里的巷口打过两道白光，你缩在黑漆漆的电表箱下。车轮压着积水过去，{{human:司机|铁壳里的人}}连刹车灯都没亮一下——他根本没看见你。',
    footnote: '纯黑毛色在夜间拥有天然保护色，既能避开恶意与驱赶，也提高了夜间过街时的漏视风险。',
    choices: [
      {
        id: 'stay-still',
        label: '贴着墙影，一动不动',
        outcome: '车灯扫过你的眼睛，闪过一点暗金。你稳稳隐在夜里，街上没人注意到你。',
        effects: { enforcementHeat: -6, mood: 4, familiarityDelta: 6 },
      },
      {
        id: 'dart-across',
        label: '趁灯灭前的空隙冲过巷口',
        outcome: '你压低身子掠过柏油路，风掀动胡须，对面后巷有一包刚倒出来的剩饭。',
        effects: { hunger: 12, energy: -5 },
        risk: { chance: 0.24, healthLoss: 9, message: '电瓶车拐弯太急，车踏板擦过了你的后腿。', injury: true },
      },
    ],
    weight: 10,
    conditions: { breedIds: ['cat-black'], minAgeMonths: 4 },
    oncePerLife: true,
  },
  {
    id: 'breed-black-taboo-feeder',
    category: 'breed',
    title: '绕道走与蹲下来的人',
    body:
      '楼下单元门前，穿碎花袄的阿婆看见你后赶紧往旁边跨了一步，嘴里念叨着{{human:晦气|一串发急的低音}}。可不到两分钟，一个背帆布包的年轻姑娘专门折回来，蹲下把整盒罐头推到你鼻尖。',
    footnote: '在国内流浪猫领养统计中，纯黑猫常因老旧偏见遭遇「黑猫综合征」，停留待领养时间显著高于橘猫与三花。',
    choices: [
      {
        id: 'lean-girl',
        label: '走过去，把额头抵在姑娘手背上',
        outcome: '她笑了一声，轻声说「黑猫最招财了」。罐头很香，你还被认真记住了样子。',
        effects: { hunger: 15, trust: 14, mood: 8, adoptionDelta: 0.04 },
      },
      {
        id: 'keep-distance',
        label: '等阿婆走远、姑娘起身后再吃',
        outcome: '你习惯了站在影子边缘。罐头吃得干干净净，心里没起波澜。',
        effects: { hunger: 14, mood: 3, trust: 4 },
      },
    ],
    weight: 9,
    conditions: { breedIds: ['cat-black'], minAgeMonths: 6 },
    oncePerLife: true,
  },
  {
    id: 'breed-black-old-house',
    category: 'breed',
    title: '老宅门墩上的夜巡',
    body:
      '老街尽头那间修钟表的小铺子近来闹鼠患。天擦黑时，戴老花镜的店主在门槛外放了一碟小鱼干，朝黑夜里喊了一声{{human:黑将军|三个带着笑意的重音}}。',
    footnote: '中国传统民俗中黑猫本被视作「玄猫镇宅」，不少老街商户至今仍欢迎黑猫在铺口抓鼠。',
    choices: [
      {
        id: 'guard-shop',
        label: '帮他盯一整夜墙缝，守住这口饭',
        outcome: '半夜你逮住一只大老鼠放在门槛边。天亮后，碟子里多了一块温热的猪肝。',
        effects: { hunger: 18, energy: -7, trust: 10, mood: 9, familiarityDelta: 10 },
      },
      {
        id: 'take-fish',
        label: '吃掉小鱼干就退回屋檐',
        outcome: '咸香的小鱼干垫饱了肚子，你跳上瓦檐，继续做这条街无人管束的影子。',
        effects: { hunger: 10, mood: 4 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['cat-black'], minAgeMonths: 8 },
    oncePerLife: true,
  },

  // ---------------------- V3.1 弃养苏格兰折耳猫 ----------------------
  {
    id: 'breed-fold-human-sit',
    category: 'breed',
    title: '像人一样的坐姿',
    body:
      '后腿和尾椎一阵发紧，你只能把两条后腿往前伸直，靠屁股撑在冰凉的台阶上。几个路人举起{{human:手机|会发亮的方块}}惊呼可爱，却没人听出你呼吸里的发沉。',
    footnote: '折耳猫标志性的「大叔坐」并非卖萌，而是先天软骨骨质发育异常（SFOCD）引发疼痛时的代偿减压姿势。',
    choices: [
      {
        id: 'endure-pose',
        label: '忍着酸痛不动，看看他们会不会留下吃的',
        outcome: '有人丢下两根火腿肠拍完照就走了；最后一位女孩蹲下来摸到你僵硬的尾巴，眉头皱了起来。',
        effects: { hunger: 10, health: -4, trust: 10, adoptionDelta: 0.04 },
      },
      {
        id: 'crawl-shade',
        label: '慢慢挪回纸箱里蜷起来',
        outcome: '你把发僵的后腿压在身下暖了一会儿，避开了那些喧闹的闪光灯。',
        effects: { energy: 6, mood: -2, health: 2 },
      },
    ],
    weight: 10,
    conditions: { breedIds: ['cat-fold'], minAgeMonths: 6 },
    oncePerLife: true,
  },
  {
    id: 'breed-fold-damp-joint',
    category: 'breed',
    title: '回南与阴雨的骨缝',
    body:
      '连下了三天毛毛雨，空气沉得像拧不出水的棉被。你刚想跳上平时一跃就到的窗台，后脚蹬空，整只猫滑了下来，关节里像卡进了碎沙。',
    footnote: '湿冷天气会显著加重软骨病折耳猫的关节炎症，流落街头缺乏保温与止痛护理时极易丧失攀爬避险能力。',
    choices: [
      {
        id: 'seek-warm-duct',
        label: '放弃高处，拖着步子去找热风口',
        outcome: '你在面包店后的排气扇下趴了半夜，热风把骨缝里的寒气慢慢烘散了一点。',
        effects: { energy: -6, health: 4, mood: 3, shelterLevel: 1 },
      },
      {
        id: 'mew-help',
        label: '贴着便利店玻璃门轻声叫',
        outcome: '夜班店员拿了一条旧围裙垫在门口纸箱里，又倒了一小杯温水。',
        effects: { health: 5, trust: 12, mood: 6, hunger: 6 },
      },
    ],
    weight: 9,
    conditions: { breedIds: ['cat-fold'], minAgeMonths: 8 },
    oncePerLife: true,
  },
  {
    id: 'breed-fold-vet-rescue',
    category: 'breed',
    title: '认出折耳的兽医助理',
    body:
      '一个刚下班、白大褂还没脱干净的年轻人停住了脚。他没有急着抱你，只是看着你贴在头顶的两只小折耳，叹了口气说{{human:怎么连你也丢出来了|一串压得很低、发抖的音节}}。',
    footnote: '许多折耳猫在发病期因医疗开支高昂而被弃养；具备兽医常识的救助人往往会优先将其转入室内安宁照护。',
    choices: [
      {
        id: 'enter-bag',
        label: '顺着他伸出的手，把头埋进他的袖口',
        outcome: '他从包里掏出营养膏挤在指尖，又打了一通电话联系寄养家庭。那一刻你觉得身上没那么疼了。',
        effects: { hunger: 12, health: 8, trust: 18, mood: 10, adoptionDelta: 0.08 },
      },
      {
        id: 'eat-and-stay',
        label: '舔完营养膏，退回墙角',
        outcome: '他没勉强，把剩下的半管留在砖头上，说下周换班再来看你。',
        effects: { hunger: 12, health: 5, trust: 8, mood: 4 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['cat-fold'], minAgeMonths: 10 },
    oncePerLife: true,
  },

  // ---------------------- V3.1 弃养法斗 / 巴哥 ----------------------
  {
    id: 'breed-frenchie-ac-door',
    category: 'breed',
    title: '玻璃门缝里的冷气',
    body:
      '柏油路晒得发软，你的短鼻子每吸一口气都带着拉风箱似的呼哧声，舌头越伸越长。前方{{human:便利店|会自己滑开的冰凉门}}每打开一次，就涌出一股救命的凉风。',
    footnote: '法斗、巴哥等短头颅犬种散热效率极低，气温超过 30℃ 时极易发生致命性中暑与喉头水肿。',
    choices: [
      {
        id: 'lie-at-door',
        label: '贴在门缝瓷砖上大口喘气',
        outcome: '店员看见你紫红的舌头吓了一跳，端来一盆凉水拍在你肚皮上，让你在门口凉快了一下午。',
        effects: { health: 6, energy: 8, trust: 12, mood: 8, adoptionDelta: 0.04 },
      },
      {
        id: 'hide-bush',
        label: '怕被赶走，钻进发闷的灌木丛',
        outcome: '树荫下还是像蒸笼，你喘到眼前发黑，直到天黑降温才缓过一口气。',
        effects: { health: -10, energy: -8, mood: -5 },
      },
    ],
    weight: 10,
    conditions: { breedIds: ['dog-frenchie'], months: [5, 6, 7, 8, 9] },
    oncePerLife: true,
  },
  {
    id: 'breed-frenchie-snore-box',
    category: 'breed',
    title: '藏不住的呼噜声',
    body:
      '你找了个干爽的快递纸箱躲雨，可刚睡熟，短鼻子里就响起一阵震天响的呼噜。路过打伞的保安循着声音照过来一束{{human:强光手电|刺眼的白柱子}}。',
    footnote: '扁脸犬极易出现睡眠呼吸鼾声，在野外几乎无法像田园犬一样悄无声息地隐蔽过夜。',
    choices: [
      {
        id: 'wag-stub',
        label: '摇摇小短尾巴，发出委屈的哼唧',
        outcome: '保安愣了一下，嘀咕「谁家小胖狗跑出来了」，把纸箱往雨棚里推了半米。',
        effects: { trust: 8, mood: 6, enforcementHeat: -3, shelterLevel: 1 },
      },
      {
        id: 'scramble-out',
        label: '慌张钻出纸箱往雨里跑',
        outcome: '短腿踩进水坑，雨水灌进鼻孔呛得你连打喷嚏，喘了半条街才停下。',
        effects: { health: -8, energy: -9, mood: -4, enforcementHeat: 3 },
      },
    ],
    weight: 9,
    conditions: { breedIds: ['dog-frenchie'], minAgeMonths: 4 },
    oncePerLife: true,
  },
  {
    id: 'breed-frenchie-owner-group',
    category: 'breed',
    title: '业主群里的辨认接龙',
    body:
      '你蹲在小区门岗外喘气，保安大叔举着手机对着你连拍三张。很快，几个穿拖鞋的住户陆续走出来围着你看，议论着{{human:是不是三栋走丢的|一连串又轻又急的问句}}。',
    footnote: '高辨识度、不触碰禁养肩高的小型品种犬在社区极易引发业主群转发接力，是其逃离街头的重要转机。',
    choices: [
      {
        id: 'sit-politely',
        label: '乖乖坐下，抬起一只前爪',
        outcome: '虽然不是三栋那只，但人群里有人立刻联系了同城领养群，还拎来一袋狗粮和折叠碗。',
        effects: { hunger: 16, trust: 16, mood: 10, adoptionDelta: 0.08 },
      },
      {
        id: 'back-away',
        label: '人太多喘不过气，慢慢退回树后',
        outcome: '有人把半瓶矿泉水和肉干放在石阶上，没有追过来。',
        effects: { hunger: 10, trust: 4, mood: 2 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['dog-frenchie'], minAgeMonths: 6 },
    oncePerLife: true,
  },

  // ---------------------- V3.1 弃养边境牧羊犬 ----------------------
  {
    id: 'breed-border-crosswalk',
    category: 'breed',
    title: '绿灯亮起的那一秒',
    body:
      '十字路口车流如织。你没有像别的狗那样乱冲，而是盯着行人的脚踝和头顶由红转绿的{{human:信号灯|高处变色的圆灯}}——人群刚迈步，你也贴着最外侧稳稳走了过去。',
    footnote: '边境牧羊犬具备极高的观察与规则模仿能力，能迅速通过人类动线判断街区安全窗口。',
    choices: [
      {
        id: 'map-route',
        label: '顺手记住沿街三处饭点和退路',
        outcome: '半个钟头不到，你已经把这片街区的红绿灯、保安换班和后厨位置全装进了脑子。',
        effects: { familiarityDelta: 18, mood: 6, energy: -5 },
      },
      {
        id: 'follow-commuter',
        label: '跟住那个回头夸你的上班族',
        outcome: '他惊叹于你会看红绿灯，一路在路口早餐铺给你买了两个肉包，眼神里满是动容。',
        effects: { hunger: 14, trust: 14, mood: 8, adoptionDelta: 0.05 },
      },
    ],
    weight: 10,
    conditions: { breedIds: ['dog-border'], minAgeMonths: 4 },
    oncePerLife: true,
  },
  {
    id: 'breed-border-bag-trade',
    category: 'breed',
    title: '塑料袋换肉骨头',
    body:
      '夜市收摊时，摊主随手把空饮料瓶踢到一边。你记得以前被夸奖过的游戏——只要把地上的东西叼回人脚边，对方脸上的线条就会松下来。',
    footnote: '高度依赖指令与正向反馈的牧羊犬，在街头往往会自发用「叼物互动」向人类换取食物与关注。',
    choices: [
      {
        id: 'fetch-bottle',
        label: '叼起空瓶轻轻放在摊主脚边，歪头看他',
        outcome: '摊主愣了两秒，笑骂了句「成精了」，挑出两块带筋的骨头递给你，还记住了你的花色。',
        effects: { hunger: 16, trust: 14, mood: 10, energy: -4, familiarityDelta: 8 },
      },
      {
        id: 'save-energy',
        label: '今天太累了，只在远处等他倒剩汤',
        outcome: '你安静趴着省下力气，收摊后喝到半碗微温的汤底。',
        effects: { hunger: 10, energy: 4, mood: -2 },
      },
    ],
    weight: 9,
    conditions: { breedIds: ['dog-border'], minAgeMonths: 6 },
    oncePerLife: true,
  },
  {
    id: 'breed-border-herd-pups',
    category: 'breed',
    title: '本能里的放牧圈',
    body:
      '拆迁空地边，三只刚断奶的串串幼犬正晃晃悠悠往马路牙子爬。你的身体几乎不受控制地压低肩线、绕着外圈轻跑，把它们一只只顶回了安全的草坪里。',
    footnote: '边牧的围拢与驱赶本能深植基因，但在缺乏同类陪伴或工作目标的流浪生活里，高精力与孤独感极易引发焦虑。',
    choices: [
      {
        id: 'stay-watch',
        label: '留下来替它们盯到天黑',
        outcome: '你累得直喘气，胸口却久违地涌起一种「有用」的踏实感；旁边的护林员远远冲你吹了声口哨。',
        effects: { energy: -10, mood: 14, socialDelta: 10, trust: 6 },
      },
      {
        id: 'leave-after-safe',
        label: '把它们赶回草坪就转身离开',
        outcome: '幼犬们安全了。你甩甩尾巴，继续按自己的节奏巡视街角。',
        effects: { energy: -4, mood: 6, familiarityDelta: 6 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['dog-border'], minAgeMonths: 8 },
    oncePerLife: true,
  },

  // ---------------------- V3.3 奶牛猫 ----------------------
  {
    id: 'breed-tuxedo-shelf-crash',
    category: 'breed',
    title: '追塑料袋撞翻的货架',
    body:
      '夜风卷着一只发亮的透明塑料袋在便利店门廊打转。你脑子一热高高跃起，前爪没抓到袋子，倒把门口码好的{{human:饮料箱|一堆哗啦乱响的纸盒}}撞散了半排。',
    footnote: '黑白花色田园猫常因精力充沛、好奇心强表现出极高的探索欲，在街头更容易遇奇遇也更容易磕碰。',
    choices: [
      {
        id: 'act-innocent',
        label: '就地坐下舔爪子，假装一切与你无关',
        outcome: '店员哭笑不得地把箱子码回去，看你一脸理直气壮，顺手丢来半根鱼肠让你走远点玩。',
        effects: { hunger: 12, mood: 9, trust: 6, enforcementHeat: 2 },
      },
      {
        id: 'bolt-alley',
        label: '顺势一溜烟窜进黑巷子',
        outcome: '你跑得比风还快，一转眼就跳上了二楼雨棚，心跳咚咚响着却痛快极了。',
        effects: { energy: -4, mood: 7, enforcementHeat: -3 },
        risk: { chance: 0.16, healthLoss: 7, message: '落脚太急擦到了生锈铁皮，前爪划出一道血口。', injury: true },
      },
    ],
    weight: 10,
    conditions: { breedIds: ['cat-tuxedo'], minAgeMonths: 4 },
    oncePerLife: true,
  },
  {
    id: 'breed-tuxedo-bluff-dogs',
    category: 'breed',
    title: '对着狗群虚张声势',
    body:
      '垃圾站旁两条土狗正低头翻骨头。换作别的猫早绕道了，你却拱起背炸成一只黑白毛球，大步走过去对着比你重三倍的对手哈了一大口气。',
    footnote: '高胆量的城市流浪猫偶尔会靠夸张的威慑姿态吓退未建立攻击意图的犬只。',
    choices: [
      {
        id: 'stand-ground',
        label: '炸着尾巴再往前迈半步',
        outcome: '两条狗被你这股不要命的架势唬愣了，竟齐刷刷往后退开两步，让你叼走了最香那块肉。',
        effects: { hunger: 16, mood: 12, familiarityDelta: 8 },
        risk: { chance: 0.2, healthLoss: 10, message: '大狗反应过来低吼着反扑，你狼狈爬上墙头，尾巴挨了一口。', injury: true },
      },
      {
        id: 'retreat-wall',
        label: '见好就收，跳上矮墙冲它们摇尾巴',
        outcome: '你在高处俯视着两条狗，心里美滋滋的，一根毛也没伤着。',
        effects: { energy: 4, mood: 6 },
      },
    ],
    weight: 9,
    conditions: { breedIds: ['cat-tuxedo'], minAgeMonths: 6 },
    oncePerLife: true,
  },
  {
    id: 'breed-tuxedo-rooftop-parkour',
    category: 'breed',
    title: '午夜楼顶的黑白跑酷',
    body:
      '月色太亮，你浑身有使不完的劲儿，顺着空调外机连跳三层楼顶。三楼窗帘哗啦拉开，探出一个睡眼惺忪的脑袋，手里举着{{human:手电和香肠|一根晃动的白光与肉味}}。',
    footnote: '夜间高活跃期的流浪猫极易在居民楼外机间穿梭，既可能招来嫌吵驱赶，也可能撞上夜猫子投喂人。',
    choices: [
      {
        id: 'catch-treat',
        label: '停在外机顶上歪头看他',
        outcome: '那位熬夜画图的年轻人被你逗乐了，剥开火腿肠顺着纱窗缝推了出来，还给你起了个名。',
        effects: { hunger: 13, mood: 9, trust: 8, gainName: { name: '黑警长', giver: '熬夜住户' } },
      },
      {
        id: 'keep-running',
        label: '踩着瓦片一口气跑完整排楼顶',
        outcome: '风从耳边呼呼掠过，整片街区的屋檐路线全记在了爪底。',
        effects: { energy: -5, mood: 10, familiarityDelta: 10 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['cat-tuxedo'], minAgeMonths: 8 },
    oncePerLife: true,
  },

  // ---------------------- V3.3 弃养加菲 / 波斯扁脸猫 ----------------------
  {
    id: 'breed-garfield-summer-water',
    category: 'breed',
    title: '树荫下呼哧喘气的扁脸',
    body:
      '盛夏热风扑在脸上，你的短鼻梁几乎吸不进凉气，眼角积满干结的泪痕。一个路过的姑娘看见你大口喘着气，急得赶紧拧开{{human:冰矿泉水|清凉透明的水瓶}}倒进树坑塑料盖里。',
    footnote: '异国短毛猫与波斯猫鼻腔狭窄、泪腺易堵，野外高温与脱水对其生存构成极大威胁。',
    choices: [
      {
        id: 'drink-and-lean',
        label: '把脸埋进水盖里急喝，再蹭蹭她湿凉的手指',
        outcome: '凉水顺着喉咙滑下去，她又掏出纸巾轻轻擦掉你眼角的糊痂，心疼得直打救助电话。',
        effects: { health: 7, energy: 8, trust: 16, mood: 10, adoptionDelta: 0.08 },
      },
      {
        id: 'drink-only',
        label: '匆匆舔完水就缩回背阴石缝',
        outcome: '暑气退下去一点，你在石缝里慢慢把急促的呼吸平复下来。',
        effects: { health: 4, energy: 6, mood: 3 },
      },
    ],
    weight: 10,
    conditions: { breedIds: ['cat-garfield'], months: [5, 6, 7, 8, 9] },
    oncePerLife: true,
  },
  {
    id: 'breed-garfield-oil-face',
    category: 'breed',
    title: '糊满油渍的扁平小脸',
    body:
      '你学着田园猫去翻后巷的塑料袋，可扁平的口鼻根本够不到袋底，反倒把一整脸厚毛蹭满了冷油和酱汁，眼睛被油丝糊得只剩一条缝。',
    footnote: '扁脸结构与浓密绒毛让加菲猫极难像中华田园猫一样高效觅食与自我清洁。',
    choices: [
      {
        id: 'clean-slowly',
        label: '找块干净草叶蹭脸，再慢慢舔干净前爪',
        outcome: '折腾了半个下午才看清路，肚子还是空着，好在没吃坏肠胃。',
        effects: { hunger: 4, energy: -6, mood: -3, familiarityDelta: 5 },
      },
      {
        id: 'eat-anyway',
        label: '顾不上脏毛，直接把油汤底舔干净',
        outcome: '高热量让你暂时不饿了，可当晚胃里翻江倒海，眼眶又红肿了一圈。',
        effects: { hunger: 14, health: -8, mood: -4, sick: true },
      },
    ],
    weight: 9,
    conditions: { breedIds: ['cat-garfield'], minAgeMonths: 4 },
    oncePerLife: true,
  },
  {
    id: 'breed-garfield-groomer-sign',
    category: 'breed',
    title: '宠物店玻璃前的领养牌',
    body:
      '街角宠物美容店的老板娘下班锁门时一眼认出了你。她蹲下来摸摸你打结的厚毛，轻声说「怎么瘦成这样」，随即端出一碗泡软的罐头和干净温水。',
    footnote: '高辨识度长毛品种猫在商业街与宠物店附近极易被店主收留中转，从而获得极高的领养机会。',
    choices: [
      {
        id: 'let-wipe',
        label: '乖乖仰起圆脸，任她用温毛巾擦净泪痕',
        outcome: '擦干净脸的那一刻，你在橱窗倒影里重新认出了自己。老板娘在门口挂出了一块手写领养牌。',
        effects: { hunger: 16, health: 6, trust: 18, mood: 12, adoptionDelta: 0.1 },
      },
      {
        id: 'eat-and-go',
        label: '舔光泡软的罐头，退回花坛阴影',
        outcome: '温柔的食物抚平了娇贵的肠胃，老板娘叹了口气，把碗留在了门阶外。',
        effects: { hunger: 15, health: 4, trust: 8, mood: 6 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['cat-garfield'], minAgeMonths: 6 },
    oncePerLife: true,
  },

  // ---------------------- V3.3 弃养暹罗猫 ----------------------
  {
    id: 'breed-siamese-dawn-chorus',
    category: 'breed',
    title: '凌晨楼下的沙哑大嗓门',
    body:
      '天还没亮，饿意顶上来，你本能地仰起黑脸扯开嗓子连叫了七八声。低沉沙哑的猫叫在楼道里嗡嗡回荡，二楼和四楼的灯几乎同时{{human:啪地亮起|两格刺眼的暖黄}}。',
    footnote: '暹罗猫发声欲极强且音色穿透力高，在夜间街头极易同时招来投诉驱赶与热心投喂。',
    choices: [
      {
        id: 'keep-calling',
        label: '迎着亮起的窗口再软声叫两句',
        outcome: '四楼探出头骂了一句吵死人，可二楼的小夫妻却笑出声来，下楼给你端了半碗温牛奶和肉干。',
        effects: {
          hunger: 15,
          trust: 12,
          mood: 8,
          enforcementHeat: 7,
          gainName: { name: '黑煤炭', giver: '二楼小夫妻' },
        },
      },
      {
        id: 'zip-quiet',
        label: '立刻闭嘴，缩进楼梯口暗影',
        outcome: '楼上的灯很快灭了。你学会了在凌晨把大嗓门收进喉咙里。',
        effects: { enforcementHeat: -5, familiarityDelta: 6, mood: 2 },
      },
    ],
    weight: 10,
    conditions: { breedIds: ['cat-siamese'], minAgeMonths: 4 },
    oncePerLife: true,
  },
  {
    id: 'breed-siamese-winter-dark',
    category: 'breed',
    title: '冻得发黑的鼻尖与耳廓',
    body:
      '一场冷空气过境，你发现水洼里的自己整张脸和四只爪子又深了一圈，薄短毛完全挡不住穿堂风。熟悉你的投喂人差点没认出你，惊呼「怎么冻糊成小煤球了」。',
    footnote: '暹罗猫体表温度决定重点色深浅，低温环境会使其毛色变深，也直观反映出它极易失温的体质弱点。',
    choices: [
      {
        id: 'rub-scarf',
        label: '抖着身子往投喂人裤腿里钻',
        outcome: '他吓了一跳，赶紧把旧羊毛围巾铺进避风纸箱里，又买来热乎乎的烤鸡胸拆丝喂你。',
        effects: { hunger: 14, health: 5, energy: 8, trust: 14, shelterLevel: 1, adoptionDelta: 0.05 },
      },
      {
        id: 'find-boiler',
        label: '忍着冷风自己去找发烫的暖气排风口',
        outcome: '你在铁皮风口旁蜷了一整夜，保住了体温，毛色却更深了几分。',
        effects: { energy: 4, health: -3, mood: 2, familiarityDelta: 6 },
      },
    ],
    weight: 9,
    conditions: { breedIds: ['cat-siamese'], months: [11, 12, 1, 2, 3] },
    oncePerLife: true,
  },
  {
    id: 'breed-siamese-follow-student',
    category: 'breed',
    title: '像小狗一样跟完三条街',
    body:
      '那个背吉他包的年轻人只蹲下来挠了你两下下巴，你就认准了他的气味。他过斑马线，你也紧跟在脚后跟三步外，一路像小狗似的一步没落下。',
    footnote: '暹罗猫常被称为「猫中之狗」，情感依恋强烈，一旦认准固定人类会展现出极强的追随行为。',
    choices: [
      {
        id: 'follow-to-door',
        label: '一直跟着走到他家单元门前，轻声叫住他',
        outcome: '他在门禁前停了很久，最后蹲下来把你连同旧帆布包一起搂住，轻声说「以后叫你小蓝眼吧」。',
        effects: {
          trust: 18,
          mood: 14,
          hunger: 10,
          adoptionDelta: 0.09,
          gainName: { name: '小蓝眼', giver: '吉他包年轻人' },
        },
      },
      {
        id: 'stop-corner',
        label: '送到马路对面便停步目送',
        outcome: '他回头冲你挥了挥手，把兜里最后一包冻干全留在了树根边。',
        effects: { hunger: 12, trust: 10, mood: 8 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['cat-siamese'], minAgeMonths: 6 },
    oncePerLife: true,
  },

  // ---------------------- V3.3 中华田园犬 · 四眼铁包金 ----------------------
  {
    id: 'breed-blackdog-scare-thief',
    category: 'breed',
    title: '寒夜五金店门前的低吼',
    body:
      '后半夜巷子断了路灯，一个戴鸭舌帽的男人正拿铁钳别五金店的卷帘门锁。你从暗处站起身，眉心两块黄毛在月光下像睁开的第二双眼睛，喉咙里滚出一声极沉的警告。',
    footnote: '四眼铁包金田园犬极具领地与护院意识，夜间惊人的警觉性使其深受乡镇与老街商户信赖。',
    choices: [
      {
        id: 'charge-bark',
        label: '踏前两步爆出一声闷雷般的狂吠',
        outcome: '那人吓得丢下铁钳翻墙就跑。天亮后五金店老板看了监控，拎出一大锅骨头汤，还把店后屋檐腾给你住。',
        effects: {
          hunger: 20,
          mood: 14,
          trust: 14,
          shelterLevel: 2,
          familiarityDelta: 12,
          role: 'factory-dog',
          gainName: { name: '四眼黑虎', giver: '五金店老板' },
        },
      },
      {
        id: 'stare-silent',
        label: '站在阴影里死死盯住他不动',
        outcome: '那人被夜色里亮晶晶的双眼盯得发毛，咒骂两声收起工具走了。',
        effects: { mood: 8, familiarityDelta: 8, enforcementHeat: -3 },
      },
    ],
    weight: 10,
    conditions: { breedIds: ['dog-black-tugou'], minAgeMonths: 8 },
    oncePerLife: true,
  },
  {
    id: 'breed-blackdog-van-snare',
    category: 'breed',
    title: '低速滑行的无牌面包车',
    body:
      '清晨薄雾里，一辆拉紧黑膜的旧面包车贴着路牙慢慢滑行。副驾车窗摇下一半，有人扔出一块香味刺鼻的熟肉，铁丝套索的冷光藏在车门阴影里。',
    footnote: '体格健壮的黑犬与中大型田园犬在城郊与乡村常成为非法盗狗团伙的重点目标。',
    choices: [
      {
        id: 'bolt-alley',
        label: '识破那股怪味，头也不回钻进车开不进的窄巷',
        outcome: '面包车猛轰一脚油门走了。你喘着粗气站在窄巷深处，把这辆车的引擎声刻进了骨子里。',
        effects: { energy: -8, mood: 6, familiarityDelta: 10, enforcementHeat: -4 },
      },
      {
        id: 'bark-warn',
        label: '隔着十米冲村口和街坊拼命狂吠示警',
        outcome: '早起买菜的大叔推门出来喝了一声，面包车仓皇加速逃窜。你保住了自己，也惊醒了巷里别的狗。',
        effects: { energy: -6, mood: 10, socialDelta: 10, trust: 6 },
        risk: { chance: 0.16, healthLoss: 12, message: '车窗里射出一支麻药针擦过你的肩头，你昏沉着跑出两条街才甩掉药劲。', injury: true },
      },
    ],
    weight: 9,
    conditions: { breedIds: ['dog-black-tugou'], minAgeMonths: 6 },
    oncePerLife: true,
  },
  {
    id: 'breed-blackdog-grandpa-soup',
    category: 'breed',
    title: '老阿公的腊肉汤泡饭',
    body:
      '雨天街上没人，老街口修鞋的老阿公瞧见你浑身乌黑、眉心两点金黄，笑呵呵地说{{human:四眼狗镇宅，福气大|一串暖烘烘的乡音}}，转身端出一大碗冒热气的腊肉汤泡饭。',
    footnote: '在民间传统观念中，眉心带金斑的「四眼铁包金」常被视作忠勇护宅的吉犬，与城市里的黑犬偏见形成鲜明对照。',
    choices: [
      {
        id: 'enjoy-meal',
        label: '大口吃光热饭，乖乖趴在修鞋摊边陪他避雨',
        outcome: '热汤把雨水逼出了骨头，阿公顺手拿块干抹布擦干你的脊背，从那天起老街多了个认得你的人。',
        effects: { hunger: 20, health: 5, mood: 12, trust: 14, familiarityDelta: 8 },
      },
      {
        id: 'eat-half',
        label: '吃完一半，留点警觉蹲在屋檐外',
        outcome: '阿公懂你的分寸，没强行栓你，只说下雨了随时来屋檐下躲。',
        effects: { hunger: 14, health: 3, mood: 6, trust: 6 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['dog-black-tugou'], minAgeMonths: 4 },
    oncePerLife: true,
  },

  // ---------------------- V3.3 走失 / 弃养柴犬 ----------------------
  {
    id: 'breed-shiba-refuse-leash',
    category: 'breed',
    title: '原地趴平的倔强泥塑',
    body:
      '热心路人看见你干净的赤色卷尾，以为你是刚跑丢的宠物狗，掏出一根临时麻绳想套住你带去物业。可绳子刚挨到脖颈，你四条腿一僵，整只狗死死吸在了地砖上。',
    footnote: '柴犬素以独立固执闻名，在面对陌生人强行牵引或诱捕时常表现出极强的抗拒反应。',
    choices: [
      {
        id: 'refuse-firm',
        label: '低头顶住脖子绝不挪步，自己决定去留',
        outcome: '路人拽了两下哭笑不得，只好松开绳子把手里狗粮倒在地上。你昂着头吃完，按自己的步子离开。',
        effects: { hunger: 10, mood: 10, socialDelta: -6, trust: -2, familiarityDelta: 6 },
      },
      {
        id: 'accept-gentle',
        label: '嗅出他掌心没有恶意，慢吞吞跟着走几步',
        outcome: '他把你领到阴凉处喂了清水，还认真拍下你侧脸发上了同城走失互助群。',
        effects: { hunger: 12, trust: 14, mood: 8, adoptionDelta: 0.06 },
      },
    ],
    weight: 10,
    conditions: { breedIds: ['dog-shiba'], minAgeMonths: 4 },
    oncePerLife: true,
  },
  {
    id: 'breed-shiba-ten-km-home',
    category: 'breed',
    title: '顺着十公里外的旧气味',
    body:
      '起风了，空气里忽然掠过一丝极像旧小区楼下桂花树和狗粮桶的味道。你耳朵瞬间竖直，方向感像被一根无形的线猛地绷紧。',
    footnote: '部分犬只具备极强的空间定向记忆，走失后常会沿着熟悉气味廊道跨区跋涉寻找旧居。',
    choices: [
      {
        id: 'track-scent',
        label: '循着风向一路小跑穿过两条大马路',
        outcome: '跑得脚垫发烫，虽然只是一片相似的桂花树，却让你彻底摸清了周边街区的捷径与饭点。',
        effects: { energy: -10, familiarityDelta: 18, mood: 8 },
      },
      {
        id: 'stay-calm',
        label: '对着风口多闻两下，冷静留在熟悉的街角',
        outcome: '你知道盲目狂奔只会把自己丢得更远。你在路口坐了一会儿，继续守好眼前的日子。',
        effects: { energy: 4, mood: 4, familiarityDelta: 6 },
      },
    ],
    weight: 9,
    conditions: { breedIds: ['dog-shiba'], minAgeMonths: 6 },
    oncePerLife: true,
  },
  {
    id: 'breed-shiba-park-poster',
    category: 'breed',
    title: '电线杆上发白的寻狗启事',
    body:
      '路口电线杆上贴着一张被雨淋出褶皱的彩印纸，上面印着一只和你一模一样的赤色圆脸，下方写着一串被扯走好几张的{{human:电话撕条|摇摇晃晃的小白纸脚}}。',
    footnote: '高辨识度柴犬走失后，主人在社区与公园密集张贴启事往往能显著提高失主重逢概率。',
    choices: [
      {
        id: 'wait-by-pole',
        label: '蹲在启事下面等路过的人抬头辨认',
        outcome: '很快就有两位晨跑市民停下来反复比对照片，立刻拨通了纸上的号码，顺手买来两根烤肠稳住你。',
        effects: { hunger: 14, trust: 14, mood: 10, adoptionDelta: 0.08 },
      },
      {
        id: 'sniff-and-go',
        label: '在电线杆下留个气味记号便继续独行',
        outcome: '你用自己的方式留下了行踪，脚步依然骄傲而克制。',
        effects: { mood: 6, familiarityDelta: 8 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['dog-shiba'], minAgeMonths: 8 },
    oncePerLife: true,
  },

  // ---------------------- V3.3 弃养萨摩耶 ----------------------
  {
    id: 'breed-samoyed-mud-bear',
    category: 'breed',
    title: '雨后泥坑里的「大黑熊」',
    body:
      '一场大雨过后，你原本雪白蓬松的长毛吸饱了泥水，沉甸甸贴在身上，整只狗活像一只刚爬出泥塘的灰熊。放学路过的小朋友指着你哈哈大笑，你还是习惯性地咧开嘴角摇尾巴。',
    footnote: '双层白毛的雪橇犬一旦流落街头极易沾泥打结并诱发湿疹皮肤病，高体量与显眼外貌也使其处境艰难。',
    choices: [
      {
        id: 'shake-and-smile',
        label: '甩开泥水，冲蹲下来看你的家长露出招牌微笑',
        outcome: '小朋友的妈妈看清你是个落难的萨摩耶，鼻子一酸，赶紧买来大瓶矿泉水和面包，还拍照发进了救助群。',
        effects: {
          hunger: 16,
          trust: 16,
          mood: 10,
          health: -3,
          adoptionDelta: 0.08,
          addFlag: 'samoyedMuddy',
        },
      },
      {
        id: 'hide-dry',
        label: '找处避风墙角拼命甩水晾干厚毛',
        outcome: '泥巴干成硬块挂在肚皮下，挠得又痒又难受，好在没受寒感冒。',
        effects: { energy: -6, mood: -3, addFlag: 'samoyedMuddy' },
      },
    ],
    weight: 10,
    conditions: { breedIds: ['dog-samoyed'], minAgeMonths: 4 },
    oncePerLife: true,
  },
  {
    id: 'breed-samoyed-subway-tile',
    category: 'breed',
    title: '地铁口冰凉的大理石地砖',
    body:
      '三十五度的正午，你厚重的双层雪原长毛像披着两床棉被。地铁站出入口吹出的冷气把浅色瓷砖烘得凉丝丝的，你四肢摊平趴上去就不想动了，引来保安犹豫的目光。',
    footnote: '高寒雪橇犬在湿热夏季极易中暑，且因超肩高限养政策，在城市中心区往往进退两难。',
    choices: [
      {
        id: 'stay-cool-tile',
        label: '翻出肚皮贴紧凉砖，用湿润的黑眼睛望着保安',
        outcome: '保安看你喘得实在可怜，没狠心轰你走，只挪了个锥桶挡在旁边让你多吹半小时冷气。',
        effects: { health: 6, energy: 10, trust: 10, mood: 8, enforcementHeat: 4 },
      },
      {
        id: 'move-shade',
        label: '怕惹麻烦，拖着厚毛退回桥荫下喘气',
        outcome: '桥下还是闷热，你大口吐着舌头熬到了太阳落山。',
        effects: { health: -6, energy: -6, enforcementHeat: -4 },
      },
    ],
    weight: 9,
    conditions: { breedIds: ['dog-samoyed'], months: [6, 7, 8, 9] },
    oncePerLife: true,
  },
  {
    id: 'breed-samoyed-rescue-relay',
    category: 'breed',
    title: '「微笑天使」的全城接力',
    body:
      '你蹲在车库坡道外等吃的，尽管瘦得摸得到肋骨、毛发发灰，看见人还是忍不住扬起嘴角。两个下班的白领认出你在本地群里被转发过三次，拎着折叠水盆和一大袋狗粮朝你跑来。',
    footnote: '萨摩耶极高的亲和力与悲惨落差往往能迅速触发城市民间救助群的跨区接力，是大型弃养犬摆脱街头的重要生机。',
    choices: [
      {
        id: 'greet-rescuers',
        label: '大步迎上去，把毛茸茸的脑袋埋进他们掌心',
        outcome: '他们红着眼眶喂你吃饱，约定明天联系郊区带院子的领养家庭来接你。你终于不用再一个人扛着厚毛过夏。',
        effects: {
          hunger: 20,
          health: 6,
          trust: 18,
          mood: 14,
          adoptionDelta: 0.12,
          gainName: { name: '雪球', giver: '救助群志愿者' },
        },
      },
      {
        id: 'eat-cautious',
        label: '吃完狗粮喝饱水，摇着尾巴退回暗影',
        outcome: '他们没有强行套绳，把剩下的半袋粮留在干爽石阶上，说还会再来看你。',
        effects: { hunger: 18, trust: 8, mood: 8 },
      },
    ],
    weight: 8,
    conditions: { breedIds: ['dog-samoyed'], minAgeMonths: 6 },
    oncePerLife: true,
  },
];
