import type { ActionId, GameState, TerritoryId } from '../types';

export interface ResolvedActionCopy {
  label: string;
  description: string;
}

/** 寒暑假月份 */
const VACATION_MONTHS = new Set([1, 2, 7, 8]);
function isVacation(month: number): boolean {
  return VACATION_MONTHS.has(month);
}

/**
 * 8 类领地 × 6 格行动的动态按钮语境。
 * 全部逐字纯手写，严禁模板拼接。
 * 彻底淘汰「在垃圾站与后巷翻找了一阵」这类错位生态文案。
 *
 * 数据结构：领地 → 行动 → 物种 × 时段 × 寒暑假 变体
 * key 格式：`{species}_{timeOfDay}` 或 `{species}_{timeOfDay}_vac`
 */

type SpeciesKey = 'cat' | 'dog';
type TimeKey = 'day' | 'night';
type ContextMap = Record<
  TerritoryId,
  Partial<Record<ActionId, Record<string, Record<string, ResolvedActionCopy>>>>
>;

const CONTEXT: ContextMap = {
  /* ===== 高校园区 ===== */
  campus: {
    scavenge: {
      cat: {
        cat_day: { label: '巡视投喂点', description: '去车棚与花坛边看看社团新换的猫碗。' },
        cat_day_vac: { label: '翻找空荡楼道', description: '放假碗空了，只能在留校宿舍与垃圾房碰运气。' },
        cat_night: { label: '夜巡食堂后巷', description: '深夜食堂后厨口通常还留着一点残羹。' },
        cat_night_vac: { label: '假期宿舍翻找', description: '留校生的阳台偶有泡面渣与没喝完的酸奶盒。' },
      },
      dog: {
        dog_day: { label: '绕食堂后门找食', description: '守着餐厨口与操场角，有人会丢包子皮。' },
        dog_day_vac: { label: '翻校园北门垃圾房', description: '放假人流断了，只能去北门垃圾房捡剩。' },
        dog_night: { label: '蹲训练馆侧门', description: '夜里有散伙夜宵盒，篮球馆门口常撒外卖残渣。' },
        dog_night_vac: { label: '假期操场翻找', description: '假期只剩零星留校生，操场边还有未清的零食袋。' },
      },
    },
    beg: {
      cat: {
        cat_day: { label: '蹲守教学楼台阶', description: '等下课人流递猫条或烤肠。' },
        cat_day_vac: { label: '在宿舍楼前叫一声', description: '假期人少，偶尔有留校生出来接水时顺手丢一点。' },
        cat_night: { label: '守自习室门口', description: '深夜自习室门口常有同学偷偷放猫粮。' },
        cat_night_vac: { label: '假期宿舍窗口望', description: '灯光亮的窗口也许会有开窗丢饭粒。' },
      },
      dog: {
        dog_day: { label: '守食堂大门', description: '饭点一到，排队的人里总会有人悄悄扔块肉。' },
        dog_day_vac: { label: '校园北门等外卖员', description: '假期只剩北门快递站，外卖员偶尔会掉一盒饭菜。' },
        dog_night: { label: '守图书馆后门', description: '闭馆后有同学出来吃夜宵，蹲在这里能等到投喂。' },
        dog_night_vac: { label: '假期车库门口等', description: '保安换岗时，偶尔会把门卫室的剩饭倒给你。' },
      },
    },
    'build-shelter': {
      cat: {
        cat_day: { label: '钻车棚搭窝', description: '车棚最里面有遮挡梧桐叶和雨水的角落。' },
        cat_day_vac: { label: '进留校宿舍楼道', description: '假期没人管，可以钻楼梯间和消防通道深处。' },
        cat_night: { label: '缩进暖气窗台', description: '老旧宿舍楼暖气外有窗台，夜里温暖且隐秘。' },
        cat_night_vac: { label: '假期猫屋深眠', description: '假期那只固定的猫屋空着，整夜安静。' },
      },
      dog: {
        dog_day: { label: '躲进配电房后棚', description: '配电房后面有铁皮棚子能挡风。' },
        dog_day_vac: { label: '校园围墙根挖浅坑', description: '找一棵梧桐在墙根刨个能卧的坑。' },
        dog_night: { label: '守传达室屋檐', description: '传达室屋檐下有暖气余温，保安偶尔不管。' },
        dog_night_vac: { label: '假期快递站角落', description: '放假快递站只有一个值班员，角落里能睡踏实。' },
      },
    },
    patrol: {
      cat: {
        cat_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        cat_day_vac: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        cat_night: { label: '巡视立界', description: '沿着车棚和花坛重标气味，这片区域暂时还是你的。' },
        cat_night_vac: { label: '巡视立界', description: '沿着车棚和花坛重标气味，这片区域暂时还是你的。' },
      },
      dog: {
        dog_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        dog_day_vac: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        dog_night: { label: '巡视立界', description: '沿着校园围墙和后门重标气味。' },
        dog_night_vac: { label: '巡视立界', description: '沿着校园围墙和后门重标气味。' },
      },
    },
    rest: {
      cat: {
        cat_day: { label: '图书馆草坪晒盹', description: '午后两点草坪上最暖，梧桐影刚好遮住脑袋。' },
        cat_day_vac: { label: '找留校生阳台晒太阳', description: '假期阳台没人管，铁栏杆上有正午的太阳。' },
        cat_night: { label: '猫屋深眠', description: '社团留的猫屋整夜安静，能睡到天亮。' },
        cat_night_vac: { label: '假期宿舍楼道深眠', description: '楼道最里面的角落没人打扰。' },
      },
      dog: {
        dog_day: { label: '树荫下打盹', description: '操场梧桐树下最凉快，有人走过也不赶你。' },
        dog_day_vac: { label: '传达室屋檐打盹', description: '假期传达室屋檐最安静。' },
        dog_night: { label: '保安亭旁深眠', description: '保安亭门口的水泥地被晒了一整天，夜里有余温。' },
        dog_night_vac: { label: '假期车库深眠', description: '假期车库几乎没人出入。' },
      },
    },
    'follow-human': {
      cat: {
        cat_day: { label: '跟随下课学生', description: '白天跟放学或下课的学生，不太远也不跟丢。' },
        cat_day_vac: { label: '跟随留校生', description: '假期偶尔有留校学生，跟着走能混一点吃的。' },
        cat_night: { label: '跟随夜归自习人', description: '深夜自习室出来的人通常走得慢，也不赶你。' },
        cat_night_vac: { label: '假期跟随值班员', description: '假期值班员夜间巡楼，跟着能蹭一口。' },
      },
      dog: {
        dog_day: { label: '跟随体育课老师', description: '体育课老师总会带点零食。' },
        dog_day_vac: { label: '跟随校园保安', description: '保安换岗交接班时脚步最慢，也最稳。' },
        dog_night: { label: '跟随夜归外卖员', description: '外卖员深夜回校的脚步稳，手里拎着袋子。' },
        dog_night_vac: { label: '假期跟随值班员', description: '假期值班员夜里巡校，脚步慢，走得稳。' },
      },
    },
  },

  /* ===== 沿河桥洞 / 绿道 ===== */
  'riverbank-bridge': {
    scavenge: {
      cat: {
        cat_day: { label: '岸边堤石寻食', description: '找野餐残渣、搁浅小鱼与钓鱼佬落下的饵料。' },
        cat_night: { label: '桥墩夜钓位捡漏', description: '夜钓人收杆时会剩一点饵料在岸边。' },
      },
      dog: {
        dog_day: { label: '河岸边叼东西', description: '河岸边有搁浅的小鱼干和被冲走的野餐盒。' },
        dog_night: { label: '桥墩夜钓位捡漏', description: '夜钓人收杆时会剩一点饵料在岸边。' },
      },
    },
    beg: {
      cat: {
        cat_day: { label: '凑近遛弯路人', description: '绿道遛弯的人手里常有空口袋或小零食。' },
        cat_night: { label: '蹲夜钓灯箱旁', description: '夜钓灯箱光暖，鱼篓边常撒出饲料。' },
      },
      dog: {
        dog_day: { label: '凑近遛弯路人', description: '绿道遛弯的人爱逗狗，也爱分一口零食。' },
        dog_night: { label: '蹲夜钓灯箱旁', description: '夜钓人身边常放着喝剩的水或零食袋。' },
      },
    },
    'build-shelter': {
      cat: {
        cat_day: { label: '寻干燥桥墩高处', description: '桥墩高处不会被涨水淹到，干燥凉爽。' },
        cat_night: { label: '芦苇堆铺窝', description: '桥墩下风处的芦苇干草软，能挡风。' },
      },
      dog: {
        dog_day: { label: '桥墩间挖沙坑', description: '桥墩间有细碎河沙，刨个坑能躲雨。' },
        dog_night: { label: '芦苇堆铺窝', description: '桥墩下风处的芦苇干草软，能挡风。' },
      },
    },
    patrol: {
      cat: {
        cat_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        cat_night: { label: '沿河标界', description: '沿桥墩和绿道台阶重标气味，涨水之前要记住位置。' },
      },
      dog: {
        dog_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        dog_night: { label: '沿河标界', description: '沿河堤和桥墩重标气味。' },
      },
    },
    rest: {
      cat: {
        cat_day: { label: '桥墩晒暖石', description: '正午桥墩晒得暖，水面反光晃眼但舒服。' },
        cat_night: { label: '桥洞深处打盹', description: '桥洞深处安静，车流声变成了低低的嗡鸣。' },
      },
      dog: {
        dog_day: { label: '树荫草坡卧倒', description: '河岸边有草坡能卧倒，树荫遮太阳。' },
        dog_night: { label: '桥洞深处打盹', description: '桥洞深处安静，夜里风也被桥墩挡住了。' },
      },
    },
    'follow-human': {
      cat: {
        cat_day: { label: '跟随绿道散步人', description: '绿道散步的人通常走得慢，不会赶猫。' },
        cat_night: { label: '跟随夜跑者', description: '夜跑者停下来喝水时，会多倒一点在地上。' },
      },
      dog: {
        dog_day: { label: '跟随绿道遛狗人', description: '遛狗人身边总有多余狗粮或零食。' },
        dog_night: { label: '跟随夜跑者', description: '夜跑者夜里会停下来喝水，顺手分一口。' },
      },
    },
  },

  /* ===== 菜市场 / 夜市后巷 ===== */
  'wet-market': {
    scavenge: {
      cat: {
        cat_day: { label: '水产摊捡边角料', description: '水产摊洗鱼桶边有滚出的虾皮和鱼尾。' },
        cat_night: { label: '夜市收摊后巷翻找', description: '收摊后泡沫箱里常留着半盒没卖完的菜。' },
      },
      dog: {
        dog_day: { label: '熟食摊后捡残食', description: '熟食摊后端清洗时，偶尔会丢一片边角。' },
        dog_night: { label: '夜市收摊后巷翻找', description: '收摊后夜市推车底下常留半串没卖完的烤串。' },
      },
    },
    beg: {
      cat: {
        cat_day: { label: '守熟食摊门边', description: '熟食摊门口的人常停下来看一眼。' },
        cat_night: { label: '等夜市收摊残餐', description: '收摊的人会把没吃完的串丢在地上。' },
      },
      dog: {
        dog_day: { label: '守卤味店门边', description: '卤味店人来人往，常有好心人扔下一块。' },
        dog_night: { label: '等夜市收摊残餐', description: '收摊的人会把没吃完的串丢在地上。' },
      },
    },
    'build-shelter': {
      cat: {
        cat_day: { label: '泡沫箱里做窝', description: '水产摊换下来的泡沫箱干燥，能挡风。' },
        cat_night: { label: '卷帘门后缝隙', description: '收摊卷帘门只拉一半，缝隙里能躲雨。' },
      },
      dog: {
        dog_day: { label: '塑料布下铺垫', description: '摊头盖菜的塑料布能遮一点太阳。' },
        dog_night: { label: '卷帘门后避风', description: '收摊卷帘门后最挡风。' },
      },
    },
    patrol: {
      cat: {
        cat_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        cat_night: { label: '摊位间巡视', description: '沿摊位之间的缝隙重标气味，别让同类抢食。' },
      },
      dog: {
        dog_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        dog_night: { label: '后巷巡视', description: '沿后巷和垃圾桶重标气味。' },
      },
    },
    rest: {
      cat: {
        cat_day: { label: '鱼摊后阴凉处', description: '水产摊后面喷水降温，阴凉潮湿。' },
        cat_night: { label: '卷帘门后打盹', description: '卷帘门缝隙里刚好能钻进去一点，夜里只有路灯。' },
      },
      dog: {
        dog_day: { label: '熟食摊后阴凉处', description: '熟食摊后面有遮阳棚，最凉快。' },
        dog_night: { label: '后巷打盹', description: '后巷夜里几乎没人。' },
      },
    },
    'follow-human': {
      cat: {
        cat_day: { label: '跟随买菜大妈', description: '买菜大妈手里拎着菜，偶尔会丢一片菜叶。' },
        cat_night: { label: '跟随夜市收摊人', description: '收摊人手里拎着垃圾袋，里面常有没吃完的。' },
      },
      dog: {
        dog_day: { label: '跟随买菜大妈', description: '买菜大妈手里偶尔有多余肉食。' },
        dog_night: { label: '跟随夜市收摊人', description: '收摊人手上沾着油渍，偶尔会摸一下你的头。' },
      },
    },
  },

  /* ===== 老小区墙根 ===== */
  'old-compound': {
    scavenge: {
      cat: {
        cat_day: { label: '沿单元楼寻碗', description: '单元楼下墙根常有住户放的剩饭碗。' },
        cat_night: { label: '翻垃圾分类点', description: '夜里垃圾分类点还有人出来倒厨余。' },
      },
      dog: {
        dog_day: { label: '沿单元楼寻食', description: '单元楼下常有住户偷偷放的剩食。' },
        dog_night: { label: '翻垃圾分类点', description: '夜里垃圾分类点还有人出来倒厨余。' },
      },
    },
    beg: {
      cat: {
        cat_day: { label: '守单元门口', description: '有人开门倒垃圾时，常会看一眼。' },
        cat_night: { label: '守楼道声控灯', description: '夜里楼道声控灯亮时，就会有人出来倒水。' },
      },
      dog: {
        dog_day: { label: '守单元门口', description: '有人进出时，偶尔会分给你一口。' },
        dog_night: { label: '守楼道口', description: '夜里楼道口总有晚归的人。' },
      },
    },
    'build-shelter': {
      cat: {
        cat_day: { label: '钻地下室管道缝', description: '管道缝窄而暖，外面有暖气管道。' },
        cat_night: { label: '守空调外机旁', description: '老小区空调外机多，夜里有余温。' },
      },
      dog: {
        dog_day: { label: '钻地下室楼道缝', description: '楼道最底层拐角能挡风。' },
        dog_night: { label: '守暖气管道口', description: '暖气管道口最暖，夜里能睡踏实。' },
      },
    },
    patrol: {
      cat: {
        cat_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        cat_night: { label: '沿墙根巡视', description: '沿围墙根和单元门重标气味。' },
      },
      dog: {
        dog_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        dog_night: { label: '沿小区围墙巡视', description: '沿小区围墙重标气味。' },
      },
    },
    rest: {
      cat: {
        cat_day: { label: '空调外机晒暖阳', description: '正午老小区空调外机晒得暖。' },
        cat_night: { label: '暖气管道旁深眠', description: '暖气管道口整夜温暖，连野猫都爱这一片。' },
      },
      dog: {
        dog_day: { label: '花坛干土卧倒', description: '花坛干土晒了一天，最适合打滚和乘凉。' },
        dog_night: { label: '楼道口深眠', description: '楼道口有人进进出出，反而安全。' },
      },
    },
    'follow-human': {
      cat: {
        cat_day: { label: '跟随买菜住户', description: '买菜回来的住户手里总提着菜，偶尔会分一点。' },
        cat_night: { label: '跟随晚归住户', description: '晚归住户脚步慢，手里拎着外卖。' },
      },
      dog: {
        dog_day: { label: '跟随散步老人', description: '小区里总有散步老人爱逗狗。' },
        dog_night: { label: '跟随晚归住户', description: '晚归住户手里拎着外卖，偶尔会分一点。' },
      },
    },
  },

  /* ===== 商街便利店门廊 ===== */
  'commercial-street': {
    scavenge: {
      cat: {
        cat_day: { label: '商街后厨翻找', description: '连锁快餐店后门常有倒掉的沙拉和炸鸡皮。' },
        cat_night: { label: '便利店门廊捡残食', description: '凌晨便利店门口常有人丢半盒便当。' },
      },
      dog: {
        dog_day: { label: '商街花箱翻找', description: '花箱后面常有人丢没喝完的奶茶和快餐盒。' },
        dog_night: { label: '便利店门廊捡残食', description: '凌晨便利店门口常有人丢半盒便当。' },
      },
    },
    beg: {
      cat: {
        cat_day: { label: '守奶茶店门口', description: '奶茶店门口人来人往，偶尔有人给一口。' },
        cat_night: { label: '等夜班店员开门', description: '凌晨夜班店员开门通风时，会倒一点剩奶。' },
      },
      dog: {
        dog_day: { label: '守便利店门口', description: '便利店门口有进出的人，偶尔分一口。' },
        dog_night: { label: '等夜班店员开门', description: '凌晨夜班店员开门通风时，偶尔会放一碗水。' },
      },
    },
    'build-shelter': {
      cat: {
        cat_day: { label: '玻璃门廊下找窝', description: '便利店门廊下的泡沫箱干燥又能挡风。' },
        cat_night: { label: '玻璃门暖气旁卧', description: '自动门一开一合，有暖气吹出来。' },
      },
      dog: {
        dog_day: { label: '花箱后找阴影', description: '商街花箱后面有阴影，白天晒不到。' },
        dog_night: { label: '玻璃门廊下卧', description: '自动门廊下整晚温暖。' },
      },
    },
    patrol: {
      cat: {
        cat_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        cat_night: { label: '商街灯箱下巡视', description: '沿商街灯箱和玻璃门重标气味。' },
      },
      dog: {
        dog_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        dog_night: { label: '商街巡视', description: '沿商街人行道和玻璃门重标气味。' },
      },
    },
    rest: {
      cat: {
        cat_day: { label: '便利店门廊下打盹', description: '便利店门廊阴影下凉快，有空调风出来。' },
        cat_night: { label: '玻璃门廊里深眠', description: '自动门一开一合，有暖气整夜吹。' },
      },
      dog: {
        dog_day: { label: '花箱后打盹', description: '花箱后面有阴影，白天晒不到。' },
        dog_night: { label: '商街长椅下深眠', description: '商街长椅下面夜里没人。' },
      },
    },
    'follow-human': {
      cat: {
        cat_day: { label: '跟随上班族脚步', description: '上班族午休时脚步慢，手里总拎着外卖。' },
        cat_night: { label: '跟随深夜回家的人', description: '深夜回家的人手里可能还有半袋零食。' },
      },
      dog: {
        dog_day: { label: '跟随通勤路人', description: '通勤路人脚步稳，偶尔会多扔一口。' },
        dog_night: { label: '跟随深夜回家的人', description: '深夜回家的人手里可能还有半袋零食。' },
      },
    },
  },

  /* ===== 城郊汽修厂 / 物流园 ===== */
  'industrial-yard': {
    scavenge: {
      cat: {
        cat_day: { label: '轮胎堆旁寻食', description: '轮胎堆后面有一包没吃完的饼干和矿泉水瓶。' },
        cat_night: { label: '货车卸货区翻找', description: '卸货区边上的包装箱堆里有掉出来的干货食品。' },
      },
      dog: {
        dog_day: { label: '工棚边寻食', description: '工棚边常有学徒吃完的快餐盒。' },
        dog_night: { label: '货车卸货区翻找', description: '卸货区边上的包装箱堆里有掉出来的干货食品。' },
      },
    },
    beg: {
      cat: {
        cat_day: { label: '蹲修车师傅脚边', description: '修车师傅手上油污，但常有人分一口。' },
        cat_night: { label: '蹲门卫室窗下', description: '夜里门卫室灯亮，偶尔会倒一口剩饭。' },
      },
      dog: {
        dog_day: { label: '蹲学徒脚边', description: '学徒手里抱着盒饭，偶尔会丢一根。' },
        dog_night: { label: '蹲门卫室窗下', description: '夜里门卫室灯亮，偶尔会倒一口剩饭。' },
      },
    },
    'build-shelter': {
      cat: {
        cat_day: { label: '钻废纸箱里', description: '刚卸完货的纸箱干燥又厚，能挡风。' },
        cat_night: { label: '钻配件库避风角', description: '配件库最里面有个避风角，没风。' },
      },
      dog: {
        dog_day: { label: '铁皮棚下卧', description: '铁皮棚最底下的阴影区，能遮阳能挡风。' },
        dog_night: { label: '配件库避风角卧', description: '配件库最里面避风，没人来。' },
      },
    },
    patrol: {
      cat: {
        cat_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        cat_night: { label: '沿围墙巡视', description: '沿厂区围墙和货物堆重标气味。' },
      },
      dog: {
        dog_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        dog_night: { label: '沿厂区围墙巡视', description: '沿厂区围墙和卸货区重标气味。' },
      },
    },
    rest: {
      cat: {
        cat_day: { label: '废纸箱上打盹', description: '刚卸完货的纸箱晒了一上午，刚好。' },
        cat_night: { label: '配件库深眠', description: '配件库最里面避风，夜里没人来。' },
      },
      dog: {
        dog_day: { label: '工棚下打盹', description: '工棚下有阴影，能遮正午的太阳。' },
        dog_night: { label: '门卫室后深眠', description: '门卫室后面夜里有暖气余温。' },
      },
    },
    'follow-human': {
      cat: {
        cat_day: { label: '跟随学徒脚步', description: '学徒脚步慢，手里总拎着盒饭。' },
        cat_night: { label: '跟随门卫巡夜', description: '门卫夜里巡厂区，脚步慢，偶尔会扔一口。' },
      },
      dog: {
        dog_day: { label: '跟随送货司机', description: '送货司机手里有香烟也有干粮。' },
        dog_night: { label: '跟随门卫巡夜', description: '门卫夜里巡厂区，脚步慢，偶尔会扔一口。' },
      },
    },
  },

  /* ===== 县城老街巷 ===== */
  'town-alley': {
    scavenge: {
      cat: {
        cat_day: { label: '早餐铺后门找食', description: '早餐铺后门地上掉了几个包子皮和一截油条。' },
        cat_night: { label: '夜宵排档砖缝翻找', description: '排档收摊后砖缝里常留一串没卖完的烤串。' },
      },
      dog: {
        dog_day: { label: '早餐铺后门找食', description: '早餐铺后门地上掉了几个包子皮和一截油条。' },
        dog_night: { label: '夜宵排档砖缝翻找', description: '排档收摊后砖缝里常留一串没卖完的烤串。' },
      },
    },
    beg: {
      cat: {
        cat_day: { label: '蹲早餐铺门口', description: '早餐铺门口人多，偶尔会扔一口。' },
        cat_night: { label: '等排档收摊', description: '排档收摊时老板会扫一遍，剩的都给你。' },
      },
      dog: {
        dog_day: { label: '蹲早餐铺门口', description: '早餐铺门口人多，偶尔会扔一口。' },
        dog_night: { label: '等排档收摊', description: '排档收摊时老板会扫一遍，剩的都给你。' },
      },
    },
    'build-shelter': {
      cat: {
        cat_day: { label: '土坯墙洞钻窝', description: '老街土坯墙有小洞，进去之后里面暖和。' },
        cat_night: { label: '柴火垛下卧', description: '柴火垛最底下能挡风，干燥又暖。' },
      },
      dog: {
        dog_day: { label: '柴火垛下钻窝', description: '柴火垛底下干燥又遮太阳。' },
        dog_night: { label: '屋檐下卧', description: '老街屋檐宽，能遮雨。' },
      },
    },
    patrol: {
      cat: {
        cat_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        cat_night: { label: '沿巷口巡视', description: '沿巷口和土坯墙重标气味。' },
      },
      dog: {
        dog_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        dog_night: { label: '沿老街巷巡视', description: '沿老街巷和排档重标气味。' },
      },
    },
    rest: {
      cat: {
        cat_day: { label: '早餐铺檐下晒', description: '早餐铺檐下正午晒得暖。' },
        cat_night: { label: '柴火垛下深眠', description: '柴火垛下整夜温暖，连风都吹不到。' },
      },
      dog: {
        dog_day: { label: '巷口石阶上打盹', description: '巷口石阶正午被晒得暖。' },
        dog_night: { label: '屋檐下深眠', description: '老街屋檐下整夜安静。' },
      },
    },
    'follow-human': {
      cat: {
        cat_day: { label: '跟随赶集路人', description: '赶集的人脚步慢，手里常拎着干粮。' },
        cat_night: { label: '跟随收摊老板', description: '收摊老板手里可能有剩的一串烤串。' },
      },
      dog: {
        dog_day: { label: '跟随赶集路人', description: '赶集的人脚步慢，手里常拎着干粮。' },
        dog_night: { label: '跟随收摊老板', description: '收摊老板手里可能有剩的一串烤串。' },
      },
    },
  },

  /* ===== 乡村院坝 / 田埂 ===== */
  'rural-field': {
    scavenge: {
      cat: {
        cat_day: { label: '田埂菜地捕虫', description: '菜地里有田鼠、虫子和掉下来的瓜果蔬皮。' },
        cat_night: { label: '院坝灶房外寻剩饭', description: '灶房外面常有刮出来的锅巴和剩饭。' },
      },
      dog: {
        dog_day: { label: '田埂菜地寻食', description: '菜地里有掉下来的瓜果蔬皮。' },
        dog_night: { label: '院坝灶房外寻剩饭', description: '灶房外面常有刮出来的锅巴和剩饭。' },
      },
    },
    beg: {
      cat: {
        cat_day: { label: '蹲院坝门槛外', description: '蹲在门槛外，做饭的人偶尔会扔一片菜叶。' },
        cat_night: { label: '等老人睡前喂鸡', description: '老人睡前喂鸡时，常多撒一把。' },
      },
      dog: {
        dog_day: { label: '摇尾蹲院坝外', description: '摇着尾巴蹲院坝外，偶尔能得一口。' },
        dog_night: { label: '等老人睡前喂鸡', description: '老人睡前喂鸡时，常多撒一把。' },
      },
    },
    'build-shelter': {
      cat: {
        cat_day: { label: '柴火垛下掏窝', description: '柴火垛下有个能钻进去的小洞，里面暖。' },
        cat_night: { label: '干草堆里铺窝', description: '干草堆柔软又能挡风。' },
      },
      dog: {
        dog_day: { label: '土墙根掏浅窝', description: '土墙根能挡风，刨个坑就能卧。' },
        dog_night: { label: '干草堆里铺窝', description: '干草堆柔软又能挡风。' },
      },
    },
    patrol: {
      cat: {
        cat_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        cat_night: { label: '沿田埂巡视', description: '沿田埂和院坝重标气味。' },
      },
      dog: {
        dog_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        dog_night: { label: '沿院坝巡视', description: '沿院坝和田埂重标气味。' },
      },
    },
    rest: {
      cat: {
        cat_day: { label: '田埂向阳坡晒', description: '田埂向阳坡正午晒得暖。' },
        cat_night: { label: '干草堆里深眠', description: '干草堆里整夜温暖。' },
      },
      dog: {
        dog_day: { label: '土墙根打盹', description: '土墙根正午有阴影，能遮太阳。' },
        dog_night: { label: '干草堆里深眠', description: '干草堆里整夜温暖。' },
      },
    },
    'follow-human': {
      cat: {
        cat_day: { label: '跟随田间锄草人', description: '锄草人歇脚时会抽烟，也会分一口馒头。' },
        cat_night: { label: '跟随回家的农人', description: '夜里回家的农人脚步稳，手里拎着锄头。' },
      },
      dog: {
        dog_day: { label: '跟随田间干活人', description: '田间干活的人歇脚时会抽烟，也会分一口。' },
        dog_night: { label: '跟随回家的农人', description: '夜里回家的农人脚步稳，手里拎着锄头。' },
      },
    },
  },

  /* ===== 城市公园 / 湖畔树林 ===== */
  'city-park': {
    scavenge: {
      cat: {
        cat_day: { label: '巡柳树下投喂盒', description: '去湖畔灌木丛边看看晨练阿姨换好的粮盒。' },
        cat_night: { label: '草坪长椅下寻剩', description: '傍晚野餐散场后，石阶边常有落下的香肠和鱼干。' },
      },
      dog: {
        dog_day: { label: '绕凉亭石桌找食', description: '凉亭石桌底下常有早茶大爷落下的包子皮和肉丁。' },
        dog_night: { label: '湖畔跑道边翻找', description: '夜里野餐袋还没收走，沿步道能捡到半块面包。' },
      },
    },
    beg: {
      cat: {
        cat_day: { label: '蹲石桥头等游人', description: '牵孩子的家长走过石桥，总爱停下来分点零食。' },
        cat_night: { label: '守广场舞边路灯', description: '跳完舞歇脚的大妈兜里常备着猫粮袋。' },
      },
      dog: {
        dog_day: { label: '凑近湖畔长椅', description: '晒太阳的老人最爱摸狗头，顺手掰半块饼干。' },
        dog_night: { label: '守公园南门广场', description: '晚饭后遛弯的人脚步慢，容易分到火腿肠。' },
      },
    },
    'build-shelter': {
      cat: {
        cat_day: { label: '灌木深处垫干叶', description: '冬青丛里落叶厚实，能遮住游人的视线。' },
        cat_night: { label: '钻假山石缝避风', description: '湖边假山背后背风干爽，夜里少有人走近。' },
      },
      dog: {
        dog_day: { label: '凉亭石阶下刨窝', description: '凉亭台基下方凹进去一块，能挡雨遮日。' },
        dog_night: { label: '器材棚后铺干草', description: '园艺工具棚屋檐宽，夜里风吹不进来。' },
      },
    },
    patrol: {
      cat: {
        cat_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        cat_night: { label: '湖岸树林立界', description: '沿柳树和木栈道留气味，和公园猫群划清招呼。' },
      },
      dog: {
        dog_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        dog_night: { label: '环湖跑道巡视', description: '沿着环湖跑道和南门草坡巡一圈，记清同类气味。' },
      },
    },
    rest: {
      cat: {
        cat_day: { label: '湖边青石晒盹', description: '太阳照在湖畔石阶上暖烘烘的，听着鸟叫打盹。' },
        cat_night: { label: '灌木丛深眠', description: '闭园之后整片树林安静下来，能睡个踏实觉。' },
      },
      dog: {
        dog_day: { label: '柳荫草坪小憩', description: '湖风吹过柳树荫凉快舒坦，游人也只远远看你。' },
        dog_night: { label: '假山背风处深眠', description: '闭园后路灯暗下去，整片草坪都归你安静歇着。' },
      },
    },
    'follow-human': {
      cat: {
        cat_day: { label: '跟随晨练投喂人', description: '拎着环保袋的晨练阿姨总是固定绕湖一圈。' },
        cat_night: { label: '跟随散步情侣', description: '夜里沿湖慢走的年轻人常会停下来轻声唤你。' },
      },
      dog: {
        dog_day: { label: '跟随遛狗市民', description: '带着牵引绳的遛狗人包里总装着多余狗粮。' },
        dog_night: { label: '跟随慢跑归人', description: '收步拉伸的夜跑者常在长椅边停下来分水。' },
      },
    },
  },

  /* ===== 城中村 / 待拆旧改区 ===== */
  'urban-village': {
    scavenge: {
      cat: {
        cat_day: { label: '翻窄巷外卖袋', description: '握手楼下的台阶常堆着出租屋留下的饭盒。' },
        cat_night: { label: '大排档后厨寻剩', description: '大排档铁棚后滴着汤汁的筐里总有鱼骨碎肉。' },
      },
      dog: {
        dog_day: { label: '巷口菜摊捡边角', description: '窄巷肉铺剁骨头时总有碎渣滚到墙根。' },
        dog_night: { label: '夜宵摊桌底捡漏', description: '塑料凳底下满是烤串残骨与半碗炒粉。' },
      },
    },
    beg: {
      cat: {
        cat_day: { label: '守出租屋防盗门', description: '下楼拿快递的打工年轻人偶尔会顺手分半根肠。' },
        cat_night: { label: '蹲烧烤摊灯下', description: '烟火气最旺的塑料桌边，总有喝高的食客丢肉。' },
      },
      dog: {
        dog_day: { label: '守五金杂货铺口', description: '坐门槛抽烟的老板不嫌弃土狗，常扔一块骨头。' },
        dog_night: { label: '守大排档收摊位', description: '老板冲地收摊前，会把剩菜拨进巷角铁盆。' },
      },
    },
    'build-shelter': {
      cat: {
        cat_day: { label: '钻空出租屋门洞', description: '贴了拆字的空屋门板虚掩，里面挡风又干燥。' },
        cat_night: { label: '窝进旧沙发废料堆', description: '搬家丢弃的旧棉垫堆在墙角，软得像一张床。' },
      },
      dog: {
        dog_day: { label: '废墟雨棚下筑窝', description: '半塌的石棉瓦棚下没人来赶，遮阳又避雨。' },
        dog_night: { label: '铁楼梯底铺纸板', description: '握手楼一楼的铁楼梯下最隐蔽，不漏夜风。' },
      },
    },
    patrol: {
      cat: {
        cat_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        cat_night: { label: '穿握手楼窄巷标界', description: '顺着电线杆和墙角摸清哪几条死胡同能撤退。' },
      },
      dog: {
        dog_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        dog_night: { label: '巡视拆迁围挡线', description: '沿着围挡和巷口重标气味，留意挖机新停的位置。' },
      },
    },
    rest: {
      cat: {
        cat_day: { label: '老电表箱顶打盹', description: '一楼走道上方凉快又安静，没人伸手够得着。' },
        cat_night: { label: '空屋墙角深眠', description: '远离大排档喧闹的空巷里，能安稳睡到天亮。' },
      },
      dog: {
        dog_day: { label: '巷尾砖墙荫下小憩', description: '握手楼挡住了毒太阳，砖墙根一整天都阴凉。' },
        dog_night: { label: '废料棚下深眠', description: '等大排档熄灯后，整条窄巷只剩风吹塑料袋声。' },
      },
    },
    'follow-human': {
      cat: {
        cat_day: { label: '跟随买饭租客', description: '拎着塑料袋回楼的年轻人常停下看你一眼。' },
        cat_night: { label: '跟随下晚班工厂人', description: '深夜走回窄巷的人脚步疲惫，却常轻声叫你。' },
      },
      dog: {
        dog_day: { label: '跟随收废品三轮车', description: '蹬三轮的大叔走得慢，偶尔顺手丢块干粮。' },
        dog_night: { label: '跟随大排档收摊人', description: '收完摊推车回家的人，车兜里还留着热汤味。' },
      },
    },
  },

  /* ===== 医院 / 养老院后院 ===== */
  'hospital-yard': {
    scavenge: {
      cat: {
        cat_day: { label: '花坛石凳旁找食', description: '避开黄色垃圾桶，只找探病家属留下的干净盒饭。' },
        cat_night: { label: '食堂后窗檐下寻食', description: '营养食堂傍晚收工后，窗台边偶有清淡白肉。' },
      },
      dog: {
        dog_day: { label: '陪护亭边捡干净剩饭', description: '远离医废区，在陪护长椅下找没吃完的包子鸡蛋。' },
        dog_night: { label: '后门保安亭外寻食', description: '夜班交接后，后门台阶偶有温热盒饭残余。' },
      },
    },
    beg: {
      cat: {
        cat_day: { label: '蹲养老院晒阳石凳', description: '坐轮椅晒太阳的老人看见你，眼里一下子有了光。' },
        cat_night: { label: '守急诊楼外花坛', description: '出来透气的家属蹲在花坛边，常会轻声和你说话。' },
      },
      dog: {
        dog_day: { label: '贴近后院散步老人', description: '放慢步子跟着拄拐老人，他会掰半个鸡蛋分你。' },
        dog_night: { label: '守值班室窗外草坪', description: '夜班护工出来透气时，常记得带一点吃的。' },
      },
    },
    'build-shelter': {
      cat: {
        cat_day: { label: '连廊花箱后筑窝', description: '后院连廊下干净无风，消毒水味隔开了不少蚊虫。' },
        cat_night: { label: '锅炉房暖墙角铺窝', description: '后院热水房外墙整夜温热，能稳稳挡住夜寒。' },
      },
      dog: {
        dog_day: { label: '紫藤架石凳下藏身', description: '后院花架荫凉安静，保安不常往最里头赶。' },
        dog_night: { label: '停车棚旧纸箱避风', description: '救护车棚外侧的干燥角落能安稳过夜。' },
      },
    },
    patrol: {
      cat: {
        cat_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        cat_night: { label: '绕后院小径巡视', description: '沿着花坛和石凳标界，记住住院楼禁入玻璃门。' },
      },
      dog: {
        dog_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        dog_night: { label: '巡视后院围墙角', description: '顺着后院围墙慢慢走一圈，避开亮灯的主楼大门。' },
      },
    },
    rest: {
      cat: {
        cat_day: { label: '石凳阳光里打盹', description: '院里没人喧哗，听着远处的脚步声慢慢合眼。' },
        cat_night: { label: '连廊暗角深眠', description: '柔和的廊灯亮到天明，空气干净得让人心安。' },
      },
      dog: {
        dog_day: { label: '花架树荫下安卧', description: '老人摇着蒲扇在旁边坐着，你也安心闭上眼睛。' },
        dog_night: { label: '热水房墙根深眠', description: '安静的后院几乎没有同类争斗，一觉睡到早班铃响。' },
      },
    },
    'follow-human': {
      cat: {
        cat_day: { label: '陪伴慢行老人', description: '和推轮椅的老人走一段石子路，彼此都不觉得孤单。' },
        cat_night: { label: '跟随下夜班护士', description: '走出后门的年轻护士脚步轻快，常停下来摸你。' },
      },
      dog: {
        dog_day: { label: '跟随晒太阳家属', description: '沉默的陪护家属走过小径时，会低头和你搭句话。' },
        dog_night: { label: '跟随晚归护工', description: '下班的护工拎着保温盒，总爱顺手分你一口热饭。' },
      },
    },
  },

  /* ===== 古寺 / 山脚院落 ===== */
  'temple-hill': {
    scavenge: {
      cat: {
        cat_day: { label: '斋堂后阶寻余饭', description: '晌午过后，斋堂青石阶边常留着一碟素面和豆腐。' },
        cat_night: { label: '松林石径捕虫寻食', description: '夜里山脚落叶间有甲虫和山鼠，也能找香客落下的点心。' },
      },
      dog: {
        dog_day: { label: '斋堂外灶棚找食', description: '灶棚石槽边常倒着没油盐的米汤与温热馒头。' },
        dog_night: { label: '山门台阶旁寻供果', description: '香客散去后，石阶角偶尔滚落半块素饼与苹果。' },
      },
    },
    beg: {
      cat: {
        cat_day: { label: '蹲山门石狮旁', description: '上香的游人看见寺院里的猫，总觉得有缘分。' },
        cat_night: { label: '守晚课廊檐下', description: '诵经声停下来时，扫地师父会顺手拿来半块饼。' },
      },
      dog: {
        dog_day: { label: '趴石阶旁迎香客', description: '不叫不扑，只摇着尾巴，爬山香客常分你半袋面包。' },
        dog_night: { label: '守斋堂灯窗外', description: '院里静极了，厨房留灯的窗口偶尔递出温饭。' },
      },
    },
    'build-shelter': {
      cat: {
        cat_day: { label: '柴房干草堆筑窝', description: '寺院后院柴垛干爽带松木香，谁也不会赶你走。' },
        cat_night: { label: '钻偏殿屋檐暖角', description: '红墙拐角背着山风，檐下瓦片替你挡住夜露。' },
      },
      dog: {
        dog_day: { label: '老柏树洞旁铺草', description: '粗壮柏树根下的凹坑被松针铺得又软又厚。' },
        dog_night: { label: '山门檐下避山风', description: '厚重木门背后挡住夜寒，整夜听着松涛入睡。' },
      },
    },
    patrol: {
      cat: {
        cat_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        cat_night: { label: '踏红墙瓦檐巡院', description: '沿着寺墙与老松走一圈，香火余味让你心境平和。' },
      },
      dog: {
        dog_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        dog_night: { label: '巡视山门石阶', description: '夜里替清净院落看看山门，没有城里的巡查惊扰。' },
      },
    },
    rest: {
      cat: {
        cat_day: { label: '功德碑旁晒太阳', description: '青石板晒得暖融融，听着木鱼和檐铃一觉到午后。' },
        cat_night: { label: '柴房草垛深眠', description: '山寺夜里万籁俱寂，没有车灯和驱赶，睡得最沉。' },
      },
      dog: {
        dog_day: { label: '老松荫下听钟打盹', description: '清风拂过香炉，你把下巴枕在前爪上安心打盹。' },
        dog_night: { label: '偏殿廊下深眠', description: '一盏昏黄廊灯陪着你直到晨钟敲响。' },
      },
    },
    'follow-human': {
      cat: {
        cat_day: { label: '跟随扫叶师父', description: '竹扫帚沙沙响，师父走得很慢，从不驱赶生灵。' },
        cat_night: { label: '跟随锁山门居士', description: '傍晚收香的居士常会在门边多停一会儿陪你。' },
      },
      dog: {
        dog_day: { label: '护送下山香客', description: '沿着青石阶送游人走到山脚，常换来一路温柔夸奖。' },
        dog_night: { label: '跟随提灯巡院师父', description: '提着灯笼关殿门的师父脚步安稳，常留你一口热食。' },
      },
    },
  },

  /* ===== 火车站 / 客运枢纽 ===== */
  'transit-hub': {
    scavenge: {
      cat: {
        cat_day: { label: '候车广场边捡剩餐', description: '快餐店外的垃圾桶旁常有旅客赶车丢下的半份汉堡。' },
        cat_night: { label: '夜班站台外围寻食', description: '深夜到站的人潮散去后，台阶边留下不少泡面盒。' },
      },
      dog: {
        dog_day: { label: '客运站小吃街寻食', description: '快餐铺外塑料袋极多，注意避开来往拉杆箱和保安。' },
        dog_night: { label: '长途车停车场捡漏', description: '大巴司机熄火吃夜宵的地方，常有剩下的肉包子。' },
      },
    },
    beg: {
      cat: {
        cat_day: { label: '蹲地下通道入口', description: '等换乘的旅客坐着发呆，有时会拆开火腿肠分你。' },
        cat_night: { label: '守通宵便利店外', description: '熬夜候车的异乡人眼睛发红，常会摸摸你叹口气。' },
      },
      dog: {
        dog_day: { label: '守广场花坛等旅客', description: '拎大包的返乡人坐下歇脚时，顺手掰半张大饼给你。' },
        dog_night: { label: '守出租车待客区', description: '等活的夜班司机靠在车门边吃盒饭，偶尔分你几口。' },
      },
    },
    'build-shelter': {
      cat: {
        cat_day: { label: '高架桥立柱背阴筑窝', description: '避开站前主广场，立柱后的缝隙能隔开喧嚣人流。' },
        cat_night: { label: '窝进地下通道暖风口', description: '通道拐角的排风口整夜吐着热气，最能扛住寒风。' },
      },
      dog: {
        dog_day: { label: '货运站台下避风', description: '站旁老旧货台底下的空隙能躲开巡逻保安视线。' },
        dog_night: { label: '大巴停泊区墙角铺窝', description: '远离车道的围墙死角有纸板挡风，还能听见远方汽笛。' },
      },
    },
    patrol: {
      cat: {
        cat_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        cat_night: { label: '穿地下通道巡视', description: '摸清巡逻队的换班盲区，顺便记住停靠外省的货运口。' },
      },
      dog: {
        dog_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        dog_night: { label: '绕站前广场外圈标界', description: '避开强光警灯，在人流边缘记住每一处安全出口。' },
      },
    },
    rest: {
      cat: {
        cat_day: { label: '通道阴影角打盹', description: '人声嘈杂却没人停步，缩在排风箱后能补一觉。' },
        cat_night: { label: '暖风栅栏后深眠', description: '听着头顶列车进站的轰鸣，借着暖风熬过长夜。' },
      },
      dog: {
        dog_day: { label: '绿化带深处避喧嚣', description: '躲开拉杆箱滚轮，趴在灌木阴影里把警戒压下去。' },
        dog_night: { label: '货台暗处深眠', description: '深夜班次稀少下来，终于能放松紧绷的神经。' },
      },
    },
    'follow-human': {
      cat: {
        cat_day: { label: '跟随背双肩包旅客', description: '提早到站的年轻人不赶时间，常蹲下来喂你两口。' },
        cat_night: { label: '跟随夜班保洁阿姨', description: '推垃圾车的保洁阿姨总知道哪袋里还有干净食物。' },
      },
      dog: {
        dog_day: { label: '跟随等车大叔', description: '坐在花坛边抽烟候车的人，常把手里干粮分你一半。' },
        dog_night: { label: '跟随长途客车司机', description: '跑长途的师傅走南闯北，对流浪狗多一分照应。' },
      },
    },
  },

  /* ===== 地下车库 / 高端小区外围 ===== */
  'underground-garage': {
    scavenge: {
      cat: {
        cat_day: { label: '地库垃圾分类点寻食', description: '密封垃圾桶不好翻，只能在物业清运前碰运气。' },
        cat_night: { label: '门岗旁快递驿站寻剩', description: '傍晚拆快递丢下的纸箱堆旁，偶有业主放的猫粮袋。' },
      },
      dog: {
        dog_day: { label: '小区外围商铺找食', description: '地库里几乎没有剩饭，得绕到出口外侧商铺边看看。' },
        dog_night: { label: '晚归外卖投放架下寻漏', description: '门岗外卖架下偶尔有被遗忘的半盒餐食。' },
      },
    },
    beg: {
      cat: {
        cat_day: { label: '守地库电梯厅玻璃门', description: '拎购物袋下楼的业主隔着玻璃一眼就能看见你。' },
        cat_night: { label: '蹲入口门岗暖光下', description: '夜班保安值守无聊，常从桌上分你一点火腿肠。' },
      },
      dog: {
        dog_day: { label: '守小区人行出口', description: '牵狗出门的业主容易对你动恻隐之心，甚至拍进业主群。' },
        dog_night: { label: '守地下车库缴费亭', description: '晚归车主摇下车窗时，偶有好心人停下递来零食。' },
      },
    },
    'build-shelter': {
      cat: {
        cat_day: { label: '通风井水泥台筑窝', description: '远离车轮和热车头，通风井旁冬暖夏凉又安全。' },
        cat_night: { label: '管道间旧纸箱铺窝', description: '地库恒温不淋雨，把旧纸箱塞进消防栓旁死角。' },
      },
      dog: {
        dog_day: { label: '斜坡绿化带下筑窝', description: '车库坡道外侧的矮墙后既挡风雨又避开物业巡查。' },
        dog_night: { label: '设备房门外干燥角落', description: '地库温度恒定，靠在配电房外墙一夜不受冻。' },
      },
    },
    patrol: {
      cat: {
        cat_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        cat_night: { label: '沿承重柱暗影巡视', description: '记住每个监控死角和减速带，绝不盲目横穿车道。' },
      },
      dog: {
        dog_day: { label: '探路迁移', description: '白天专属：探索同城相邻领地，决定是否搬家。' },
        dog_night: { label: '绕外围栏杆与坡道巡视', description: '记住保安巡逻车经过的钟点，提前避进阴影里。' },
      },
    },
    rest: {
      cat: {
        cat_day: { label: '恒温水泥台打盹', description: '外面酷暑或寒潮，地库里却始终凉爽干爽。' },
        cat_night: { label: '门岗旁纸箱深眠', description: '避开车底，在灯光柔和的角落安稳睡到早高峰前。' },
      },
      dog: {
        dog_day: { label: '坡道阴凉墙角小憩', description: '没有日晒雨淋，躲开来往车辆静静养神。' },
        dog_night: { label: '非机动车棚深眠', description: '夜深车流停歇，地库安静得能听见自己的呼吸。' },
      },
    },
    'follow-human': {
      cat: {
        cat_day: { label: '跟随提菜归家业主', description: '停好车的业主脚步放慢，很可能会回头对你说话。' },
        cat_night: { label: '跟随巡逻保安大叔', description: '面冷心软的夜班保安，走远后偶尔回头放块火腿。' },
      },
      dog: {
        dog_day: { label: '跟随晨起遛狗业主', description: '养宠业主最懂怎么看你的眼神，常把你发进救助群。' },
        dog_night: { label: '跟随深夜加班车主', description: '疲惫的车主关上车门，看见摇尾巴的你总会心软。' },
      },
    },
  },
};

/**
 * 解析当前行动的动态按钮语境。
 * 保持 ACTIONS 长度严格为 6，按 territory/timeOfDay/species/month 切换文案。
 */
export function resolveActionCopy(
  actionId: ActionId,
  state: Pick<GameState, 'territory' | 'timeOfDay' | 'species' | 'month'>,
): ResolvedActionCopy {
  const territory = CONTEXT[state.territory];
  if (!territory) return fallback(state, actionId);
  const action = territory[actionId];
  if (!action) return fallback(state, actionId);

  const timeKey: TimeKey = state.timeOfDay;
  const speciesKey: SpeciesKey = state.species;

  // 先取物种层（cat / dog）
  const speciesLayer = action[speciesKey];
  if (!speciesLayer) return fallback(state, actionId);

  // 优先匹配 物种_时段_寒暑假 变体
  const keyVac = `${speciesKey}_${timeKey}_vac` as string;
  const keyBase = `${speciesKey}_${timeKey}` as string;

  const match = isVacation(state.month)
    ? speciesLayer[keyVac] ?? speciesLayer[keyBase]
    : speciesLayer[keyBase] ?? speciesLayer[keyVac];
  return match ?? fallback(state, actionId);
}

/** 通用兜底——领地/行动未配置时使用 */
function fallback(
  state: Pick<GameState, 'territory' | 'timeOfDay' | 'species' | 'month'>,
  actionId: ActionId,
): ResolvedActionCopy {
  const territoryLabels: Record<TerritoryId, string> = {
    'old-compound': '老小区墙根',
    'wet-market': '菜市场',
    'commercial-street': '商街',
    campus: '高校园区',
    'industrial-yard': '城郊厂区',
    'riverbank-bridge': '沿河桥洞',
    'town-alley': '县城老街',
    'rural-field': '乡村院坝',
    'city-park': '城市公园',
    'urban-village': '城中村',
    'hospital-yard': '医院后院',
    'temple-hill': '古寺山脚',
    'transit-hub': '客运枢纽',
    'underground-garage': '地下车库',
  };
  const tName = territoryLabels[state.territory];
  const day = state.timeOfDay === 'day';
  const verbs: Record<ActionId, { label: string; desc: string }> = {
    scavenge: {
      label: day ? `${tName}寻食` : `${tName}夜间翻找`,
      desc: day ? `在${tName}附近看看有没有能吃的。` : `夜里${tName}附近还有一点残食。`,
    },
    beg: {
      label: day ? `${tName}守着讨食` : `${tName}夜间讨食`,
      desc: day ? `在${tName}附近蹲守一下，看看有没有人分一口。` : `夜里蹲在${tName}附近等人投喂。`,
    },
    'build-shelter': {
      label: day ? `${tName}找窝` : `${tName}夜间修整窝`,
      desc: day ? `在${tName}附近找个能搭窝的地方。` : `夜里把${tName}的窝再压实一下。`,
    },
    patrol: {
      label: day ? '探路迁移' : `${tName}夜间巡视`,
      desc: day ? '白天专属：探索同城相邻领地，决定是否搬家。' : `夜里沿${tName}重标气味。`,
    },
    rest: {
      label: day ? `${tName}阴凉处打盹` : `${tName}夜间深眠`,
      desc: day ? `在${tName}附近找个阴凉地方歇一歇。` : `夜里在${tName}找个最稳的地方睡一觉。`,
    },
    'follow-human': {
      label: day ? '跟随路人' : '跟随晚归脚步',
      desc: day ? '跟在一个路人后面走一段。' : '跟在晚归的人后面，不太远也不跟丢。',
    },
  };
  return { label: verbs[actionId].label, description: verbs[actionId].desc };
}
