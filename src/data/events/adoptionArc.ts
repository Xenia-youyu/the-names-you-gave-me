import type { GameEvent } from '../../types';

/**
 * 10–36 月龄收养黄金窗口的专属事件（共 10 条）。
 * 它们通过 adoptionDelta 累积或消耗机缘，让收养成为被街头细节推着走的结果。
 */
export const ADOPTION_ARC_EVENTS: GameEvent[] = [
  {
    id: 'ev-adopt-window-umbrella',
    category: 'adoption',
    title: '雨里多出来的那把伞',
    body:
      '雨下得很大，你缩在店门外的台阶上。一个人撑着伞走过来，在你上方停住，伞沿把雨全挡住了。他自己半边肩膀湿透了，却没有催你走。',
    footnote: '愿意为动物停留的人往往也愿意承担后续成本，这类偶遇是城市领养最真实的入口之一。',
    choices: [
      {
        id: 'lean',
        label: '往他脚边靠一点',
        outcome: '他蹲下来，把手背伸到你鼻子前。你闻了很久，把下巴放了上去。',
        effects: { trust: 8, mood: 8, adoptionDelta: 0.05, energy: 3 },
      },
      {
        id: 'stare-rain',
        label: '不动，只看着雨',
        outcome: '伞在你头顶停了十分钟。他走的时候，把伞靠在了台阶上。',
        effects: { mood: 4, adoptionDelta: 0.02, energy: 2 },
      },
      {
        id: 'run-away',
        label: '突然站起来跑进雨里',
        outcome: '你在雨里跑了很远才停下来。回头看，那把伞还在原地。',
        effects: { mood: -3, energy: -6, adoptionDelta: -0.03, enforcementHeat: -2 },
      },
    ],
    weight: 10,
    conditions: { minAgeMonths: 10, maxAgeMonths: 36 },
  },
  {
    id: 'ev-adopt-window-carrier',
    category: 'adoption',
    title: '楼道里放着的航空箱',
    body:
      '二楼的楼道口放着一个塑料航空箱，门开着，里面铺了一块旧毛巾，还有一小碟粮。没有人看着，也没有人催你。箱子里的味道是干净的。',
    footnote: '诱捕笼与航空箱是 TNR 与救助的标准工具，敞开的箱子通常意味着有人在做长期准备，而不是临时起意。',
    choices: [
      {
        id: 'sniff-inside',
        label: '把头伸进去闻一闻',
        outcome: '毛巾上有洗衣粉的味道。你在门口趴了很久，没有进去。',
        effects: { trust: 4, mood: 4, adoptionDelta: 0.02, hunger: 6 },
      },
      {
        id: 'step-in',
        label: '走进去，在毛巾上趴下',
        outcome: '箱子里很安静。你听见楼上有人轻轻吸了一口气，然后脚步声往下走。',
        effects: { trust: 10, mood: 10, adoptionDelta: 0.08, energy: 6 },
      },
      {
        id: 'knock-food',
        label: '只把碟子拖出来吃',
        outcome: '你把碟子拖到楼道外面吃完了。箱子还在原处，明天也还在。',
        effects: { hunger: 12, trust: 2, adoptionDelta: 0.01 },
      },
    ],
    weight: 9,
    conditions: { minAgeMonths: 10, maxAgeMonths: 36 },
  },
  {
    id: 'ev-adopt-window-vet-van',
    category: 'adoption',
    title: '街口的白色面包车',
    body:
      '街口停着一辆白色面包车，后备箱开着，里面是笼子和{{human:手术器械|一堆亮闪闪的东西}}。几个穿蓝衣服的人在给一只同类剪耳。空气里有消毒水的味道。',
    footnote: '流动绝育车（TNR）会同时进行捕捉、绝育与剪耳标记；绝育后的个体更易被社区接受，也更容易被领养。',
    choices: [
      {
        id: 'walk-in',
        label: '自己走过去，在他们脚边停下',
        outcome: '有人把你抱起来，动作很稳。醒来时，你的耳朵少了一个角，但你身上是干净的。',
        effects: { health: 6, neutered: true, trust: 8, adoptionDelta: 0.05, energy: -8 },
      },
      {
        id: 'watch',
        label: '在远处看着，不靠近',
        outcome: '你看完了整个过程。笼子里的那只被放回来时，走路有点晃。',
        effects: { mood: -2, trust: 2, energy: 2, adoptionDelta: 0.01 },
      },
      {
        id: 'hide',
        label: '转身钻进巷子里',
        outcome: '你跑得很快，一直跑到听不见那里的声音。',
        effects: { energy: -8, enforcementHeat: -4, adoptionDelta: -0.02 },
      },
    ],
    weight: 8,
    conditions: { minAgeMonths: 10, maxAgeMonths: 36 },
  },
  {
    id: 'ev-adopt-window-child',
    category: 'adoption',
    title: '蹲下来与你平视的孩子',
    body:
      '一个孩子在你面前蹲下来，把脸放到和你一样的高度。他伸出手，掌心朝上，一动不动。他的母亲站在三步之外，没有拉他，也没有说话。',
    footnote: '成人的默许往往比孩子的接近更关键；家庭领养决策通常在这一刻被真正触发。',
    choices: [
      {
        id: 'touch-palm',
        label: '把头放进他的手心',
        outcome: '他的手很热，也很轻。他回头喊了一声「妈妈」，声音在发抖。',
        effects: { trust: 12, mood: 10, adoptionDelta: 0.09 },
      },
      {
        id: 'sniff-only',
        label: '只闻了闻他的手指',
        outcome: '他笑了，把手收回去又伸出来。你这次没有再退。',
        effects: { trust: 6, mood: 6, adoptionDelta: 0.03 },
      },
      {
        id: 'back-away',
        label: '后退两步，钻进车底',
        outcome: '他一直蹲在那里，直到母亲把他拉走。',
        effects: { mood: -2, trust: -2, adoptionDelta: -0.02 },
      },
    ],
    weight: 9,
    conditions: { minAgeMonths: 10, maxAgeMonths: 36 },
  },
  {
    id: 'ev-adopt-window-photo',
    category: 'adoption',
    title: '被拍下的那张照片',
    body:
      '有人蹲在你对面，举着手机，一直没有按。你听见他在跟另一个人说话，语气里带着商量。最后他按了快门，然后翻过来给你看了一眼——屏幕里那只猫脏得很体面。',
    footnote: '领养信息的传播高度依赖一张清晰的照片；照片里的姿态、环境与体型，往往比品种更影响咨询量。',
    choices: [
      {
        id: 'look-lens',
        label: '抬头看着镜头',
        outcome: '他又拍了几张。你说不清那是好事还是坏事，但他的语气变轻了。',
        effects: { mood: 6, trust: 4, adoptionDelta: 0.06 },
      },
      {
        id: 'turn-back',
        label: '转身，只留一个背影',
        outcome: '他等了一会儿，收起了手机。',
        effects: { mood: 1, adoptionDelta: 0.01 },
      },
      {
        id: 'rub-leg',
        label: '走过去蹭他的裤腿',
        outcome: '他愣了一下，然后笑出声，把手机收进口袋，蹲下来摸你的头。',
        effects: { trust: 8, mood: 9, adoptionDelta: 0.07, energy: -2 },
      },
    ],
    weight: 8,
    conditions: { minAgeMonths: 10, maxAgeMonths: 36 },
  },
  {
    id: 'ev-adopt-window-second-thought',
    category: 'adoption',
    title: '说到一半又停下的对话',
    body:
      '两个人在你旁边站着说话。一个说「要不带回去」，另一个沉默了几秒，说「先看看房东怎么说」。他们说得不轻不重，但你听得出那句话里的重量。',
    footnote: '租房限制、家庭成员反对与经济压力是领养搁置的三大原因，多数意向在这一步流失而非在决定本身。',
    choices: [
      {
        id: 'wait-quiet',
        label: '安静地坐着，不打扰他们',
        outcome: '他们最后说「再想想」。走的时候，其中一个回头看了你一眼。',
        effects: { mood: -1, adoptionDelta: 0.01, energy: 1 },
      },
      {
        id: 'interrupt',
        label: '走过去，坐在说话那人的鞋边',
        outcome: '他低头看你，那句「再想想」没有说完。他蹲下来，摸了摸你的下巴。',
        effects: { trust: 6, mood: 5, adoptionDelta: 0.05 },
      },
      {
        id: 'leave',
        label: '自己走开，不听了',
        outcome: '你回到窝里，把身体团起来。他们的话还在你耳朵里绕。',
        effects: { mood: -5, adoptionDelta: -0.03, energy: 3 },
      },
    ],
    weight: 9,
    conditions: { minAgeMonths: 12, maxAgeMonths: 36 },
  },
  {
    id: 'ev-adopt-window-two-cats',
    category: 'adoption',
    title: '他们手里已经有了一只',
    body:
      '来的人带着一个航空箱，箱子里已经有了一只同类。它在里面看着你，没有敌意。那人蹲下来，把两个箱门对着，让你们互相闻。',
    footnote: '已有宠物的家庭在引入新成员时需要进行气味交换与隔离过渡，这一步做得好不好，直接决定领养能否稳定。',
    choices: [
      {
        id: 'nose-touch',
        label: '把鼻子贴过去',
        outcome: '隔着两道网，你们的鼻尖碰到了一起。它在里面轻轻叫了一声。',
        effects: { trust: 6, mood: 7, socialDelta: 12, adoptionDelta: 0.07 },
      },
      {
        id: 'hiss',
        label: '压低身体，发出警告',
        outcome: '箱子里那只退了回去。来的人叹了口气，把箱门关上了。',
        effects: { socialDelta: -10, mood: -3, adoptionDelta: -0.04 },
      },
      {
        id: 'ignore-other',
        label: '不看它，只看那个人',
        outcome: '你一直看着那个人。他最后把手伸过来说「那就试试」。',
        effects: { trust: 8, adoptionDelta: 0.04, socialDelta: -2 },
      },
    ],
    weight: 8,
    conditions: { minAgeMonths: 14, maxAgeMonths: 36 },
  },
  {
    id: 'ev-adopt-window-health-check',
    category: 'adoption',
    title: '被翻开的嘴和耳朵',
    body:
      '有人把你抱起来，翻开你的耳朵，又看了看你的牙。他的动作不算温柔，但很稳。他说了一句你听不懂的话，然后从包里拿出一个小本子。',
    footnote: '领养前的体检（耳螨、口腔、传染病快筛）是负责任领养的必要环节，检查发现的问题常被作为暂缓理由。',
    choices: [
      {
        id: 'stay-still',
        label: '忍着不动，让他检查完',
        outcome: '他把本子合上，摸了摸你的头，说「还行」。',
        effects: { trust: 7, health: 3, adoptionDelta: 0.06, energy: -3 },
      },
      {
        id: 'struggle',
        label: '挣扎着跳下去',
        outcome: '你落地时打了个滑。他没有再追，只是站在原地看你。',
        effects: { energy: -5, trust: -3, adoptionDelta: -0.05 },
      },
      {
        id: 'bite',
        label: '回头咬他的手指',
        outcome: '他缩回手，指尖渗出血珠。他看了你很久，然后转身走了。',
        effects: { trust: -8, mood: -4, adoptionDelta: -0.08 },
      },
    ],
    weight: 8,
    conditions: { minAgeMonths: 12, maxAgeMonths: 36 },
  },
  {
    id: 'ev-adopt-window-already-named',
    category: 'adoption',
    title: '他们已经给你起好了名字',
    body:
      '有人在楼下喊一个名字，喊了三遍。你本来不该有反应，但你的耳朵动了。他看见了，笑起来，又喊了一遍，声音比刚才软。',
    footnote: '名字的建立是领养关系里最早也最牢固的一环；动物对固定音节的反应，往往比食物更能预测归属。',
    choices: [
      {
        id: 'walk-over',
        label: '朝他走过去',
        outcome: '他蹲下来接住你，说「你听得懂啊」。他没有再放你走。',
        effects: { trust: 10, mood: 10, adoptionDelta: 0.09, gainName: { name: '小满', giver: '楼下喊你名字的人' } },
      },
      {
        id: 'ear-only',
        label: '只动耳朵，不回头',
        outcome: '他又喊了两遍，声音低下去，最后走了。',
        effects: { mood: 3, adoptionDelta: 0.02 },
      },
      {
        id: 'run',
        label: '从另一个方向跑开',
        outcome: '你跑到巷子尽头才停下来。那个名字还在风里，但你已经不在了。',
        effects: { energy: -7, mood: -4, adoptionDelta: -0.04 },
      },
    ],
    weight: 9,
    conditions: { minAgeMonths: 16, maxAgeMonths: 36 },
  },
  {
    id: 'ev-adopt-window-too-late-hour',
    category: 'adoption',
    title: '太晚的那一个小时',
    body:
      '晚上十点半，街上已经没什么人。一对年轻人路过，看见你，停下，商量了很久。最后其中一个说「明天再来吧」。第二天，那个位置换了一只新的同类。',
    footnote: '领养意向的转化窗口往往极短；一晚的犹豫，通常意味着这只动物错过了它最接近家的时刻。',
    choices: [
      {
        id: 'follow-them',
        label: '跟在他们后面走一段',
        outcome: '他们走了半条街才发现你。其中一个蹲下来，说「算了，带走吧」。',
        effects: { trust: 8, energy: -5, adoptionDelta: 0.1, mood: 8 },
      },
      {
        id: 'stay-put',
        label: '留在原地，等明天',
        outcome: '第二天下了一整天的雨。没有人来。',
        effects: { mood: -6, adoptionDelta: -0.05, energy: 2 },
      },
      {
        id: 'mark-spot',
        label: '在他们站过的地方留下气味',
        outcome: '你蹭了很久。那块砖上现在有你的味道，也有他们鞋底带走的灰。',
        effects: { mood: 2, familiarityDelta: 5, adoptionDelta: 0.01 },
      },
    ],
    weight: 8,
    conditions: { minAgeMonths: 18, maxAgeMonths: 36 },
  },
];
