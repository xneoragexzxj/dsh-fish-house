import { readFileSync, writeFileSync, mkdirSync, renameSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))

/** 20 档数据：data/tiers.json（数组 + tier 字段）。 */
const TIER_DATA = JSON.parse(readFileSync(join(HERE, 'data', 'tiers.json'), 'utf8'))
const CATEGORIES = TIER_DATA.categories
const TIER_LIST = TIER_DATA.tiers

/** 正式参数：每件 8 小时。测试时临时改成 180。 */
const DEFAULTS = {
  // 正式 28800（8 小时/件）；测试可临时改 180
  secondsPerItem: 28800,
  maxMultiplier: 6,
  poolMax: 100,
  // 加速池按「池子的比例」衰减：每秒扣掉 0.56%，半衰期约 2 分钟。
  // 早期用固定 0.25 点/秒，导致 80 秒成了悬崖——聊得比 80 秒密就顶满 5.8x，
  // 一旦超过就掉到 1.2x，中间没有过渡。改成比例衰减后倍率是平滑变化的。
  poolDecayRate: 0.0056,
  poolPerTurn: 20,
  // 顾客基准间隔（秒）：加速池为空时多久来一位客人，实际间隔 = 基准 / 当前倍率
  customerBaseSeconds: 185,
  maxSettleSteps: 200000,
  // 调试命令（/fish-upgrade jump N、coins N）默认关闭，避免玩家一键跳到最后一档。
  // 开发/验收时设环境变量 DSH_FISH_DEBUG=1 启动即可打开。
  debugCommands: false,
  // 常驻心跳间隔：DSH 开着时每隔这么久推进一次
  tickMs: 5000,
  // 单次最多补算多久。超过这个间隔视为「没开着」，直接丢弃，
  // 这样关掉 DSH、合盖睡眠的时间都不计入进度。
  maxIdleGapMs: 60000
}

const STATE_VERSION = 1
/** 每档的家具件数由数据决定（当前 6 件：货架 / 床 / 取暖 / 水 / 装饰 / 工具）。 */
const ITEMS_PER_TIER = TIER_DATA.itemsPerTier ?? 6

/** 三小只：一起住的小朋友（1.1.0 新玩法，出去游历战斗会涨属性）。
 *  三项分工：战斗力→受伤概率，防御力→受伤减伤，生命力上限→血量池/每次外出的战斗次数。
 *  weights 是每场战斗成长 +1 点落到三项上的概率（职业权重）。 */
const KIDS = [
  { id: 'warrior', name: '畅畅', power: 12, defense: 12, vitality: 100, weights: { power: 0.2, defense: 0.45, vitality: 0.35 } },
  { id: 'mage', name: '雯雯', power: 15, defense: 5, vitality: 100, weights: { power: 0.6, defense: 0.1, vitality: 0.3 } },
  { id: 'ranger', name: '湘湘', power: 11, defense: 8, vitality: 100, weights: { power: 0.35, defense: 0.3, vitality: 0.35 } }
]

/** 每档难度（index 0 = 第 1 档）：取自 2x 中等用户的模拟定标 D(t) */
const KID_DIFFICULTY = [
  13, 81, 150, 220, 304, 399, 495, 595, 709, 830,
  958, 1096, 1249, 1409, 1583, 1767, 1965, 2180, 2408, 2651
]

/** 每档基础掉率（index 0 = 第 1 档）：中等用户每档 210 碎片（该档 300 碎片的 70%）定标。
 *  100 片制：比原来 10 片制的概率 ×10，整体获取节奏不变。 */
const KID_DROP_RATE = [
  0.389, 0.39, 0.39, 0.323, 0.28, 0.281, 0.268, 0.238, 0.221, 0.207,
  0.195, 0.176, 0.168, 0.154, 0.145, 0.135, 0.125, 0.117, 0.11, 0.102
]

function freshKids() {
  const out = {}
  for (const k of KIDS) {
    out[k.id] = {
      power: k.power,
      defense: k.defense,
      vitality: k.vitality, // 生命力上限
      hp: k.vitality, // 当前生命值
      tier: 'current', // 'current' | 'random' | 数字
      tierNow: 1, // 这一趟实际去的档位
      mode: 'adv', // 'adv' 冒险中 | 'rest' 休息中
      advElapsed: 0,
      plan: null, // null = 还没排班；数组 = 本趟剩余的战斗时间点（秒）
      returnedAt: 0 // 上次「被打回来 / 生命耗尽回来」的时刻（前端播互动动画用）
    }
  }
  return out
}

/** 战利品：围绕房间一圈的 60 件（20 档 × 3）。先放第 1 档（原始山洞）的 3 件，
 *  其余档位以后补；顺序即沿圈顺序（顶部左→右、右边上→下、底部右→左、左边下→上）。 */
const LOOT = [
  // 第 1 档 · 原始山洞
  { id: 't1-1', tier: 1, name: '猛犸牙坠', desc: '用远古猛犸象牙雕成的护符，铜环间还嵌着一颗苔藓绿珠。' },
  { id: 't1-2', tier: 1, name: '先祖鱼骨', desc: '鱼骨上刻满泛蓝光的古老符文，据说是洞中先民的信物。' },
  { id: 't1-3', tier: 1, name: '古洞晶簇', desc: '从深穴里挖出的琥珀晶簇，岩座上还留着古老的刻纹。' },
  // 第 2 档 · 简陋石穴
  { id: 't2-1', tier: 2, name: '火塘陶罐', desc: '在火塘边烤成的第一只陶罐，罐口镶着一颗被火磨圆的红石。' },
  { id: 't2-2', tier: 2, name: '兽牙链', desc: '三颗磨尖的兽牙穿在皮绳上，石穴里最神气的装饰。' },
  { id: 't2-3', tier: 2, name: '磨光石斧', desc: '刃口被反复打磨得发亮，是穴里最好的石匠做的。' },
  // 第 3 档 · 木骨窝棚
  { id: 't3-1', tier: 3, name: '彩羽头冠', desc: '七种鸟羽编成的头冠，窝棚里最亮的那一抹颜色。' },
  { id: 't3-2', tier: 3, name: '骨雕鱼钩', desc: '兽骨磨成的鱼钩，钩尖还刻着一条小小的鱼。' },
  { id: 't3-3', tier: 3, name: '桦皮水桶', desc: '桦树皮卷成的水桶，接缝用松脂封得严丝合缝。' },
  // 第 4 档 · 泥坯小屋
  { id: 't4-1', tier: 4, name: '三足陶鼎', desc: '泥坯屋里烧出的三足陶器，鼎身压着浅浅的绳纹。' },
  { id: 't4-2', tier: 4, name: '石磨盘', desc: '盘面磨得光滑如镜，磨出的粉比别家细一倍。' },
  { id: 't4-3', tier: 4, name: '彩绘陶罐', desc: '罐身上画着泥色的云纹，是这屋里第一件“装饰”。' },
  // 第 5 档 · 竹木屋
  { id: 't5-1', tier: 5, name: '青竹笛', desc: '一截青竹，吹起来有风声，屋里的孩子都认这个调。' },
  { id: 't5-2', tier: 5, name: '竹编灯笼', desc: '细竹篾编成的灯罩，点起来满屋都是温柔的影子。' },
  { id: 't5-3', tier: 5, name: '鲁班墨斗', desc: '木工留下的墨斗，线一拉直就是一条准绳。' },
  // 第 6 档 · 石砌小屋
  { id: 't6-1', tier: 6, name: '铁匠风箱', desc: '一拉一推炉火就旺，是铁匠最宝贝的家伙什。' },
  { id: 't6-2', tier: 6, name: '织纹挂毯', desc: '挂毯上织着一条大鱼，线色是海里捞来的蓝。' },
  { id: 't6-3', tier: 6, name: '雕花门环', desc: '铁门上第一对门环，环身刻着卷草和浪花。' },
  // 第 7 档 · 瓦房
  { id: 't7-1', tier: 7, name: '青瓷瓶', desc: '白底青花的瓷瓶，瓶口一点釉光，能照见人影。' },
  { id: 't7-2', tier: 7, name: '檐下铜铃', desc: '瓦檐下的铜铃，风一吹就叮当响个不停。' },
  { id: 't7-3', tier: 7, name: '云锦梭', desc: '织布用的梭子，穿的是带云纹的锦。' },
  // 第 8 档 · 四合院
  { id: 't8-1', tier: 8, name: '鱼池锦鲤', desc: '院里那口石缸鱼池中最漂亮的一尾锦鲤。' },
  { id: 't8-2', tier: 8, name: '字画挂轴', desc: '一幅远山立轴，墨色淡了，落款已看不清。' },
  { id: 't8-3', tier: 8, name: '雕花屏风', desc: '八格木雕屏风，每一格都藏着一段故事。' },
  // 第 9 档 · 砖瓦房
  { id: 't9-1', tier: 9, name: '金框油画', desc: '画着雨后的长街，镀金画框在灯下微微发亮。' },
  { id: 't9-2', tier: 9, name: '铜制水嘴', desc: '铜水管上那只水嘴，拧开就有清脆的水声。' },
  { id: 't9-3', tier: 9, name: '壁炉座钟', desc: '壁炉台上的老座钟，整点会敲一下。' },
  // 第 10 档 · 砖石洋楼
  { id: 't10-1', tier: 10, name: '水晶吊灯', desc: '吊灯上的水晶坠子，每一颗都带着一小片彩虹。' },
  { id: 't10-2', tier: 10, name: '留声机', desc: '胡桃木柜上的留声机，转起来就会唱歌。' },
  { id: 't10-3', tier: 10, name: '黄铜怀表', desc: '表盖内侧刻着洋楼的徽记，走时还很准。' },
  // 第 11 档 · 水泥小楼
  { id: 't11-1', tier: 11, name: '霓虹灯泡', desc: '第一只亮起来的灯泡，玻璃壳里灯丝细细的。' },
  { id: 't11-2', tier: 11, name: '镀铬镜', desc: '镀铬的镜框，照出来的东西都亮亮堂堂。' },
  { id: 't11-3', tier: 11, name: '手提收音机', desc: '水泥墙里第一次响起的歌，来自这只小方盒。' },
  // 第 12 档 · 联排别墅
  { id: 't12-1', tier: 12, name: '雪花电视', desc: '一台小黑白电视，屏幕里永远在下雪。' },
  { id: 't12-2', tier: 12, name: '黑胶唱片', desc: '在二楼转了一整个夏天的唱片，封面有点磨了。' },
  { id: 't12-3', tier: 12, name: '阳台风铃', desc: '联排小阳台上的风铃，傍晚总是响。' },
  // 第 13 档 · 庭院别墅
  { id: 't13-1', tier: 13, name: '喷泉小像', desc: '院子喷泉中央的小石像，被水磨得温润。' },
  { id: 't13-2', tier: 13, name: '银质餐具', desc: '一整套银刀叉，叠起来能映出人影。' },
  { id: 't13-3', tier: 13, name: '车库钥匙', desc: '车库里那辆老爷车的黄铜钥匙，还留着油味。' },
  // 第 14 档 · 现代公寓
  { id: 't14-1', tier: 14, name: '城市明信片', desc: '落地窗外的夜景，被印成一张小小的明信片。' },
  { id: 't14-2', tier: 14, name: '迷你主机', desc: '电脑桌上那台小主机，指示灯还会亮。' },
  { id: 't14-3', tier: 14, name: '暖光落地灯', desc: '极简落地灯，夜里一开就是一片暖。' },
  // 第 15 档 · 复式公寓
  { id: 't15-1', tier: 15, name: '抽象雕塑', desc: '会转的金属雕塑，光一照就投出流动的影子。' },
  { id: 't15-2', tier: 15, name: '旋转楼梯模型', desc: '复式那道旋转楼梯的缩微模型，扶手一圈金。' },
  { id: 't15-3', tier: 15, name: '香薰蜡烛', desc: '工作室角落的香薰蜡烛，烧到一半还留着味道。' },
  // 第 16 档 · 智能住宅
  { id: 't16-1', tier: 16, name: '全息核心', desc: '悬浮在全息投影里的光球，里面藏着一颗芯片。' },
  { id: 't16-2', tier: 16, name: '温控腕表', desc: '温控系统的腕表，屏上一条小曲线在跳。' },
  { id: 't16-3', tier: 16, name: '机械臂手环', desc: '机械臂的关节环，戴上会微微震动。' },
  // 第 17 档 · 太空舱
  { id: 't17-1', tier: 17, name: '星窗徽章', desc: '舷窗上刻的星空徽章，涂层会随光变色。' },
  { id: 't17-2', tier: 17, name: '太空罐头', desc: '早期的太空食品罐，标签上印着蓝蓝的地球。' },
  { id: 't17-3', tier: 17, name: '维修扳手', desc: '宇航员留下的多功能扳手，握柄磨得发亮。' },
  // 第 18 档 · 月球基地
  { id: 't18-1', tier: 18, name: '月岩标本', desc: '一块灰白的月岩，表面布满细小的坑。' },
  { id: 't18-2', tier: 18, name: '迷你核电池', desc: '巴掌大的核电池，指示灯是幽幽的蓝。' },
  { id: 't18-3', tier: 18, name: '月面车钥匙', desc: '月面车的钥匙，上面还沾着一层月尘。' },
  // 第 19 档 · 轨道空间站
  { id: 't19-1', tier: 19, name: '环形模型', desc: '轨道空间站的缩微模型，环会缓缓地转。' },
  { id: 't19-2', tier: 19, name: '太阳能翼片', desc: '从阵列上取下的翼片，表面是细密的纹路。' },
  { id: 't19-3', tier: 19, name: '地球玻璃球', desc: '窗外那颗地球被做成了一个玻璃球，云还在飘。' },
  // 第 20 档 · 星际宫殿
  { id: 't20-1', tier: 20, name: '恒星核心', desc: '封在水晶里的恒星核心，暖光永远不灭。' },
  { id: 't20-2', tier: 20, name: '星图穹顶', desc: '穹顶上的一块星图碎片，转动时会变换星座。' },
  { id: 't20-3', tier: 20, name: '量子水滴', desc: '一滴永远不干的水，折射出整条星河。' }
]

/** 每件战利品需要的碎片数（100 片制；原来是 10 片制，整体节奏不变） */
const LOOT_SHARD_MAX = 100

/** 终极物品：四个角内侧的 4 件，每件 100 片；任一档的战斗都可能掉（概率极小）。 */
const RELICS = [
  { id: 'relic-tl', name: '大海的拥抱' },
  { id: 'relic-tr', name: '渴望与索取' },
  { id: 'relic-bl', name: '抹去的伤痕' },
  { id: 'relic-br', name: '颠覆的梦境' }
]

/** 每场战斗掉终极碎片的概率（重度 6x 用户 20 档 ≈ 每件 65/100 片） */
const RELIC_DROP_RATE = 0.067

/** 特殊换装（累计金币解锁；解锁前只显示名字+条件，不显示缩略图） */
const SPECIAL_OUTFITS = [
  { id: 'gold', name: '黄金圣衣', cost: 150000 },
  { id: 'mecha', name: '机甲少女', cost: 250000 },
  { id: 'eva', name: '紫绿驾驶服', cost: 350000 }
]

/** 猜拳：押注档位 + 解锁门槛（金币达到 at 才解锁该档）；三种出拳 */
const RPS_BETS = [
  { bet: 1, at: 10 },
  { bet: 3, at: 50 },
  { bet: 5, at: 100 },
  { bet: 20, at: 500 },
  { bet: 50, at: 1000 },
  { bet: 100, at: 3000 },
  { bet: 200, at: 5000 },
  { bet: 500, at: 10000 },
  { bet: 1000, at: 20000 }
]
const RPS_MOVES = ['rock', 'scissors', 'paper']

/** a 是否赢 b（石头 > 剪刀 > 布 > 石头） */
function rpsBeats(a, b) {
  return (
    (a === 'rock' && b === 'scissors') ||
    (a === 'scissors' && b === 'paper') ||
    (a === 'paper' && b === 'rock')
  )
}

export const name = 'fish-house'
export const inject = ['commands', 'agents']

/* ------------------------------ 存档 ------------------------------ */

function stateDir() {
  const home = (process.env.DSH_HOME || '').trim() || join(homedir(), '.dsh')
  return join(home, 'fish-home')
}

function statePath() {
  return join(stateDir(), 'state.json')
}

function freshState() {
  return {
    version: STATE_VERSION,
    itemsPerTier: ITEMS_PER_TIER,
    tier: TIER_LIST[0].tier,
    itemIndex: 0,
    itemProgress: 0,
    pool: 0,
    coins: 0,
    // 历史最高金币：顾客 / 特殊换装的解锁按「到过的最高金币」算（猜拳输掉不会掉解锁）
    maxCoins: 0,
    capped: false,
    // 三小只的属性（战斗力 / 防御力 / 生命力），由「游历战斗」往上加
    kids: freshKids(),
    // 战利品碎片：loot id → 0..LOOT_SHARD_MAX（100 片合成一件）
    lootShards: Object.fromEntries([...LOOT, ...RELICS].map((x) => [x.id, 0])),
    shardMax: LOOT_SHARD_MAX,
    // 换装：wear = 正在穿的档位造型（null = 跟随当前档位，换档自动换造型）
    wardrobe: { wear: null },
    // 顾客访客（2026-12-15 移到 host 端结算）：
    // visitorProgress 是「下一位客人还差多少」的累加器，lastVisitor 给前端做动画
    visitorProgress: 0,
    lastVisitor: null,
    lastSettledAt: Date.now()
  }
}

/**
 * 读存档 + 迁移。
 * 原则：能保留的一律保留（档位 / 第几件 / 这件做了多少 / 金币 / 加速池），
 * 只有「存档来自更新版本的插件」或「文件损坏」才重置——
 * 这样以后加档位、改每档件数，玩家都能接着原来的进度玩。
 */
function loadState() {
  const file = statePath()
  if (!existsSync(file)) return freshState()
  try {
    const raw = JSON.parse(readFileSync(file, 'utf8'))
    if (!raw || typeof raw !== 'object') return freshState()

    // 存档版本比当前代码新 → 旧逻辑可能读不懂新结构，重置更安全
    if (typeof raw.version === 'number' && raw.version > STATE_VERSION) return freshState()

    const state = {
      ...freshState(),
      ...raw,
      version: STATE_VERSION,
      itemsPerTier: ITEMS_PER_TIER
    }

    // 档位不在数据里（改过档位编号）→ 回退到第一档，但金币等保留
    if (!findTier(state.tier)) {
      state.tier = TIER_LIST[0].tier
      state.itemIndex = 0
      state.itemProgress = 0
      state.capped = false
    }

    state.itemIndex = Math.max(0, Math.floor(Number(state.itemIndex) || 0))
    state.itemProgress = Math.max(0, Math.min(1, Number(state.itemProgress) || 0))
    state.pool = Math.max(0, Number(state.pool) || 0)
    state.coins = Math.max(0, Math.floor(Number(state.coins) || 0))
    // 历史最高金币（老存档没有该字段 → 先用当前金币补上）
    state.maxCoins = Math.max(state.coins, Math.floor(Number(state.maxCoins) || 0))
    const numOr = (v, fallback) => {
      const n = Number(v)
      return Number.isFinite(n) ? Math.max(0, n) : fallback
    }
    const rawKids = state.kids && typeof state.kids === 'object' ? state.kids : {}
    const kids = {}
    for (const k of KIDS) {
      const cur = rawKids[k.id] && typeof rawKids[k.id] === 'object' ? rawKids[k.id] : {}
      const legacy = cur.hp === undefined
      const vitality = legacy ? k.vitality : Math.max(1, numOr(cur.vitality, k.vitality))
      let tierChoice = cur.tier
      if (tierChoice !== 'current' && tierChoice !== 'random') {
        const n = Number(tierChoice)
        tierChoice = Number.isFinite(n) && findTier(n) ? Math.floor(n) : 'current'
      }
      let tierNow = Math.floor(Number(cur.tierNow))
      if (!Number.isFinite(tierNow) || !findTier(tierNow)) tierNow = state.tier
      const plan = Array.isArray(cur.plan)
        ? cur.plan
            .map((v) => Number(v))
            .filter((v) => Number.isFinite(v) && v >= 0)
            .sort((a, b) => a - b)
        : null
      kids[k.id] = {
        power: legacy ? k.power : numOr(cur.power, k.power),
        defense: legacy ? k.defense : numOr(cur.defense, k.defense),
        vitality,
        hp: legacy ? vitality : Math.max(1, Math.min(vitality, numOr(cur.hp, vitality))),
        tier: tierChoice,
        tierNow,
        mode: cur.mode === 'rest' ? 'rest' : 'adv',
        advElapsed: legacy ? 0 : Math.max(0, Number(cur.advElapsed) || 0),
        plan,
        returnedAt: legacy ? 0 : Math.max(0, Number(cur.returnedAt) || 0)
      }
    }
    state.kids = kids

    const rawShards = state.lootShards && typeof state.lootShards === 'object' ? state.lootShards : {}
    // 旧存档（没有 shardMax 字段）是 10 片制 → 迁移到 100 片制：数量 ×10，进度等价
    const rawShardMax = Number(raw.shardMax)
    const shardMaxPrev = Number.isFinite(rawShardMax) && rawShardMax > 0 ? rawShardMax : 10
    const shardScale = LOOT_SHARD_MAX / shardMaxPrev
    const shards = {}
    for (const item of [...LOOT, ...RELICS]) {
      const v = Math.floor(Number(rawShards[item.id]) || 0)
      shards[item.id] = Math.max(0, Math.min(LOOT_SHARD_MAX, Math.round(v * shardScale)))
    }
    state.lootShards = shards
    state.shardMax = LOOT_SHARD_MAX

    // 换装：wear = 正在穿的档位造型（数字）或特殊换装（字符串 id）；null = 跟随当前档位
    const rawWear = state.wardrobe && typeof state.wardrobe === 'object' ? state.wardrobe.wear : null
    let wear = null
    if (typeof rawWear === 'string') {
      const o = SPECIAL_OUTFITS.find((x) => x.id === rawWear)
      if (o && state.maxCoins >= o.cost) wear = rawWear
    } else {
      const wearNum = Number(rawWear)
      if (Number.isInteger(wearNum) && wearNum >= 1 && findTier(wearNum) && wearNum <= state.tier) {
        wear = wearNum
      }
    }
    state.wardrobe = { wear }

    state.visitorProgress = Math.max(0, Number(state.visitorProgress) || 0)
    if (!state.lastVisitor || typeof state.lastVisitor !== 'object' || typeof state.lastVisitor.key !== 'string') {
      state.lastVisitor = null
    }
    state.lastSettledAt = Number(state.lastSettledAt) || Date.now()

    // 满级存档遇到「新增了后续档位」→ 自动续上，别让老玩家卡在终点
    if (state.capped) {
      const next = nextTier(state.tier)
      if (next) {
        state.tier = next.tier
        state.itemIndex = 0
        state.itemProgress = 0
        state.capped = false
      }
    }

    // 每档件数变少导致 itemIndex 越界 → 把多做出来的件数进位到档位，而不是清零
    while (state.itemIndex >= ITEMS_PER_TIER) {
      const next = nextTier(state.tier)
      if (!next) {
        state.itemIndex = ITEMS_PER_TIER
        state.itemProgress = 0
        state.capped = true
        break
      }
      state.tier = next.tier
      state.itemIndex -= ITEMS_PER_TIER
    }

    return state
  } catch {
    return freshState()
  }
}

function saveState(state) {
  // 每次保存都把历史最高金币刷新到不低于当前金币（所有加金币的路径都经过这里）
  state.maxCoins = Math.max(state.maxCoins || 0, state.coins || 0)
  const dir = stateDir()
  mkdirSync(dir, { recursive: true })
  const file = statePath()
  const tmp = `${file}.tmp`
  writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8')
  renameSync(tmp, file)
}

/* ---------------------------- 档位工具 ---------------------------- */

function findTier(tierNumber) {
  return TIER_LIST.find((t) => t.tier === tierNumber) ?? null
}

function nextTier(tierNumber) {
  return TIER_LIST.find((t) => t.tier > tierNumber) ?? null
}

function currentTierInfo(state) {
  return findTier(state.tier) ?? TIER_LIST[0]
}

/** 总档位号，用于「档位 5/20」这类展示。 */
const TOTAL_TIERS = TIER_LIST.length

/* ------------------------------ 结算 ------------------------------ */

/* 顾客：2026-12-15 从 client.js 挪到 host 端结算。
 * 以前是前端定时器，页面关着/切走就不来客人；现在跟着 tick 走，和家具进度一样。 */

/** 解锁门槛：必须与 client.js 的 CUSTOMER_UNLOCKS 一致 */
const CUSTOMER_UNLOCKS = [
  { at: 0, key: 'bakery' },
  { at: 0, key: 'mail' },
  { at: 0, key: 'collector' },
  { at: 200, key: 'dessert' },
  { at: 500, key: 'florist' },
  { at: 1000, key: 'bookworm' },
  { at: 3000, key: 'alien' },
  { at: 5000, key: 'cthulhu' },
  { at: 15000, key: 'cyborg' },
  { at: 45000, key: 'hologram' },
  { at: 75000, key: 'traveler' }
]

/** 金额倍率：必须与 client.js 的 CUSTOMER_PAY 一致 */
const CUSTOMER_PAY = {
  bakery: 1,
  mail: 1,
  collector: 1.5,
  dessert: 1.2,
  florist: 1.2,
  bookworm: 1.5,
  alien: 1.5,
  cthulhu: 2,
  cyborg: 2,
  hologram: 2.5,
  traveler: 4
}

function rollCoins(visitor) {
  let amount = 2 + Math.floor(Math.random() * 3)
  amount = Math.max(1, Math.round(amount * (CUSTOMER_PAY[visitor] || 1)))
  if (Math.random() < 0.1) amount *= 2
  return amount
}

/** 来一位客人：直接入账，并返回一条访客记录给前端播动画 */
function spawnVisitor(state) {
  const pool = CUSTOMER_UNLOCKS.filter((c) => (state.maxCoins ?? state.coins) >= c.at).map((c) => c.key)
  if (!pool.length) return null
  const key = pool[Math.floor(Math.random() * pool.length)]
  const amount = rollCoins(key)
  state.coins += amount
  return { key, amount, at: Date.now() }
}

/* ------------------------------ 三小只冒险 ------------------------------ */

function clampRange(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v))
}

/** 解析小朋友这一趟要去的档位：当前档 / 随机未集齐的档 / 指定档 */
function resolveKidTier(state, kid) {
  if (kid.tier === 'random') {
    const candidates = []
    for (const t of TIER_LIST) {
      if (t.tier > state.tier) break
      const hasLoot = LOOT.some((l) => l.tier === t.tier && (state.lootShards[l.id] || 0) < LOOT_SHARD_MAX)
      if (hasLoot) candidates.push(t.tier)
    }
    if (candidates.length) return candidates[Math.floor(Math.random() * candidates.length)]
    return state.tier
  }
  if (typeof kid.tier === 'number' && kid.tier <= state.tier && findTier(kid.tier)) return kid.tier
  return state.tier
}

/** 出门：回满生命，按生命力上限排这一趟的战斗时间点 */
function startKidAdventure(state, kid) {
  kid.hp = kid.vitality
  kid.mode = 'adv'
  kid.advElapsed = 0
  kid.tierNow = resolveKidTier(state, kid)
  const n = 2 + Math.floor(Math.random() * 2) + Math.floor(kid.vitality / 300)
  const plan = []
  for (let i = 0; i < n; i += 1) plan.push(30 + Math.random() * 540) // 0.5~9.5 分钟
  plan.sort((a, b) => a - b)
  kid.plan = plan
}

/** 一场战斗：受伤判定 + 成长 + 掉碎片 */
function kidFight(state, kid, kidDef) {
  const tier = kid.tierNow
  const D = KID_DIFFICULTY[tier - 1] ?? 13
  // 受伤率：基础 12% + 35%×(难度/战斗力−1)，下限 10%、上限 90%
  const pHurt = clampRange(0.12 + 0.35 * (D / Math.max(1, kid.power) - 1), 0.1, 0.9)
  if (Math.random() < pHurt) {
    const reduction = 1 - kid.defense / (kid.defense + D)
    // 受伤扣血：满生命的 20%~50%（再按防御减伤）→ 血量才有意义
    kid.hp -= kid.vitality * (0.2 + Math.random() * 0.3) * reduction
  }

  // 成长：按职业权重三项之一 +1
  const w = kidDef.weights
  const roll = Math.random()
  if (roll < w.power) kid.power += 1
  else if (roll < w.power + w.defense) kid.defense += 1
  else kid.vitality += 1

  // 战利品碎片：只掉该档还没集齐的
  const loots = LOOT.filter((l) => l.tier === tier && (state.lootShards[l.id] || 0) < LOOT_SHARD_MAX)
  if (loots.length) {
    const base = KID_DROP_RATE[tier - 1] ?? 0.03
    const mult = clampRange(kid.power / D, 0.5, 1.5)
    if (Math.random() < base * mult) {
      const pick = loots[Math.floor(Math.random() * loots.length)]
      state.lootShards[pick.id] = Math.min(LOOT_SHARD_MAX, (state.lootShards[pick.id] || 0) + 1)
    }
  }

  // 终极碎片：任一档的战斗都可能掉（概率极小），随机一件还没集齐的
  if (Math.random() < RELIC_DROP_RATE) {
    const candidates = RELICS.filter((r) => (state.lootShards[r.id] || 0) < LOOT_SHARD_MAX)
    if (candidates.length) {
      const pick = candidates[Math.floor(Math.random() * candidates.length)]
      state.lootShards[pick.id] = Math.min(LOOT_SHARD_MAX, (state.lootShards[pick.id] || 0) + 1)
    }
  }
}

/** 推进三小只 dt 秒 */
function stepKids(state, dtSec, now = Date.now()) {
  const dtMin = dtSec / 60
  for (const def of KIDS) {
    const kid = state.kids[def.id]
    if (!kid) continue
    if (kid.mode === 'adv') {
      kid.hp -= kid.vitality * 0.1 * dtMin
      kid.advElapsed += dtSec
      if (Array.isArray(kid.plan)) {
        while (kid.plan.length && kid.advElapsed >= kid.plan[0]) {
          kid.plan.shift()
          kidFight(state, kid, def)
        }
      }
      if (kid.hp <= 1) {
        kid.hp = 1
        kid.mode = 'rest'
        kid.advElapsed = 0
        kid.plan = []
        kid.returnedAt = now
      }
    } else {
      kid.hp = Math.min(kid.vitality, kid.hp + kid.vitality * 0.1 * dtMin)
      if (kid.hp >= kid.vitality) startKidAdventure(state, kid)
    }
  }
}

function multiplierOf(pool, cfg) {
  const ratio = Math.max(0, Math.min(1, pool / cfg.poolMax))
  return 1 + (cfg.maxMultiplier - 1) * ratio
}

/**
 * 惰性结算：按「上次结算到现在」的时间差推进进度与加速池。
 * 进度与池子都随时间连续变化，所以用等步长积分，离线也能算准。
 */
function settle(state, cfg, now = Date.now()) {
  const rawMs = Math.max(0, now - (state.lastSettledAt || now))
  // 只认「最近一次心跳之后」的时间：关掉 DSH 或睡眠期间的时间不计入
  const elapsedMs = Math.min(rawMs, cfg.maxIdleGapMs)

  // 三小只：还没排班（新存档 / 老存档）的直接出门——放在提前返回之前，
  // 这样即使间隔很短，第一次请求也会把这一趟排好
  for (const def of KIDS) {
    const kid = state.kids[def.id]
    if (kid && kid.mode === 'adv' && kid.plan === null) startKidAdventure(state, kid)
  }

  if (elapsedMs < 500) {
    state.lastSettledAt = now
    return state
  }

  const elapsedSec = elapsedMs / 1000
  const steps = Math.max(1, Math.min(Math.ceil(elapsedSec), cfg.maxSettleSteps))
  const dt = elapsedSec / steps

  // 比例衰减系数（每步固定，提到循环外算一次）
  const decay = Math.exp(-cfg.poolDecayRate * dt)

  for (let i = 0; i < steps; i += 1) {
    const mult = multiplierOf(state.pool, cfg)
    state.pool = state.pool * decay

    if (!state.capped) {
      // 满速时每件只需「纯挂机时长 / 最大倍率」秒
      const secondsForThisItem = cfg.secondsPerItem / mult
      state.itemProgress += dt / secondsForThisItem

      while (state.itemProgress >= 1 && !state.capped) {
        state.itemProgress -= 1
        advanceItem(state)
      }
    }

    // 顾客：货架（第一件）完成后才会来；倍率越高来客越勤。
    // 在 host 端结算，所以页面关着 / 切到别的标签也会继续来客人。
    if (state.capped || state.itemIndex >= 1) {
      state.visitorProgress += (dt * mult) / cfg.customerBaseSeconds
      while (state.visitorProgress >= 1) {
        state.visitorProgress -= 1
        const v = spawnVisitor(state)
        if (v) state.lastVisitor = v
      }
    }

    // 三小只冒险：生命消耗/恢复、战斗、成长、掉碎片
    stepKids(state, dt, now)
  }

  state.lastSettledAt = now
  return state
}

function advanceItem(state) {
  state.itemIndex += 1
  if (state.itemIndex < ITEMS_PER_TIER) return

  const next = nextTier(state.tier)
  if (next) {
    // 保留 itemProgress 里跨档的余数，不归零，否则每次升档都吃掉一点时间
    state.tier = next.tier
    state.itemIndex = 0
    return
  }

  // 已经是最后一档：封顶，等后续版本再加新档
  state.itemIndex = ITEMS_PER_TIER
  state.itemProgress = 0
  state.capped = true
}

/* ------------------------------ 渲染 ------------------------------ */

function bar(ratio, width = 12) {
  const r = Math.max(0, Math.min(1, ratio))
  const filled = Math.round(r * width)
  return '█'.repeat(filled) + '░'.repeat(width - filled)
}

/** 中文按全角补位，让物品列表对得齐。 */
function pad(text, width) {
  const len = [...String(text)].length
  return String(text) + '\u3000'.repeat(Math.max(0, width - len))
}

function percent(ratio) {
  return `${Math.floor(Math.max(0, Math.min(1, ratio)) * 100)}%`
}

function renderHome(state, cfg) {
  const tier = currentTierInfo(state)
  const done = state.capped ? ITEMS_PER_TIER : state.itemIndex
  const overall = (done + (state.capped ? 0 : Math.min(1, state.itemProgress))) / ITEMS_PER_TIER
  const mult = multiplierOf(state.pool, cfg)

  const lines = []
  // 第一行放最关键的：档位 + 本档进度 + 总进度（GUI 里换行会被压平，所以先说重点）
  lines.push(
    `🏠 大肥鱼的小窝 · ${state.tier}/${TOTAL_TIERS} ${tier.name} · 本档 ${done}/${ITEMS_PER_TIER} 件`
  )
  // 第二行放速度与倍率
  lines.push(
    `⚙️ ${cfg.secondsPerItem} 秒/件（${cfg.maxMultiplier}x 时 ${(cfg.secondsPerItem / cfg.maxMultiplier).toFixed(0)} 秒）` +
      ` · 加速池 ${Math.round(state.pool)}/${cfg.poolMax} 当前 ${mult.toFixed(1)}x（每轮 +${cfg.poolPerTurn}）`
  )
  if (tier.desc) lines.push(`　${tier.desc}`)
  lines.push('')
  lines.push(`本档进度 ${bar(overall)} ${percent(overall)}`)

  tier.items.forEach((item, i) => {
    const label = `${i + 1}. ${pad(item.name, 6)}`
    if (state.capped || i < state.itemIndex) {
      lines.push(`　${label} ✔ 已替换`)
    } else if (i === state.itemIndex) {
      lines.push(`　${label} ◐ ${percent(state.itemProgress)}　${bar(state.itemProgress, 8)}`)
    } else {
      lines.push(`　${label} · 待替换`)
    }
  })

  if (state.capped) {
    lines.push('')
    lines.push(`✨ 二十档全部换完了，${tier.name}已经是这条路的终点。`)
  }

  return lines.join('\n')
}

function renderUpgrade(state, cfg) {
  const tier = currentTierInfo(state)
  const next = nextTier(state.tier)
  const lines = []

  lines.push('🔨 升级状态')
  lines.push(`当前：第 ${state.tier} 档 · ${tier.name}`)
  if (next) {
    lines.push(`下一档：第 ${next.tier} 档 · ${next.name}`)
  } else {
    lines.push(`下一档：没有啦，${tier.name}就是最后一档`)
  }
  lines.push('')

  if (state.capped) {
    lines.push('二十档全部换完了，这条养成线已经走完。')
  } else {
    const remainItems = ITEMS_PER_TIER - state.itemIndex
    const remain = Math.max(0, remainItems - state.itemProgress)
    const mult = multiplierOf(state.pool, cfg)
    const remainSec = (remain * cfg.secondsPerItem) / mult
    lines.push(`剩余 ${Math.ceil(remain)} 件未完成`)
    lines.push(`按当前 ${mult.toFixed(1)}x 估算，约 ${formatDuration(remainSec)} 后升档`)
    lines.push('')
    lines.push(`正在替换：第 ${state.itemIndex + 1} 件 · ${tier.items[state.itemIndex].name} ${percent(state.itemProgress)}`)
  }

  return lines.join('\n')
}

function formatDuration(seconds) {
  const s = Math.max(0, Math.round(seconds))
  if (s < 60) return `${s} 秒`
  if (s < 3600) return `${Math.floor(s / 60)} 分 ${s % 60} 秒`
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return `${h} 小时 ${m} 分`
}

/* ------------------------------ 命令 ------------------------------ */

function withState(cfg, fn) {
  const state = settle(loadState(), cfg)
  const result = fn(state)
  saveState(state)
  return result
}

/**
 * 往加速池注入加速值。互动（每轮对话）走这里，
 * 池子满则封顶，不会无限堆。
 */
function injectPool(amount, cfg) {
  const state = settle(loadState(), cfg)
  if (!state.capped) {
    state.pool = Math.min(cfg.poolMax, state.pool + amount)
  }
  state.lastInjectAt = Date.now()
  saveState(state)
  return state.pool
}

function cmdHome(ctx, cfg) {
  return () => {
    try {
      return withState(cfg, (state) => ({ kind: 'success', text: renderHome(state, cfg) }))
    } catch (error) {
      return { kind: 'error', text: `小窝出了点问题：${error?.message ?? error}` }
    }
  }
}

function cmdUpgrade(ctx, cfg) {
  const debugOn = cfg.debugCommands === true || process.env.DSH_FISH_DEBUG === '1'
  const debugOffText = {
    kind: 'error',
    text: '调试命令已关闭。要跳档/改金币，请用 DSH_FISH_DEBUG=1 启动 DSH。'
  }

  return ({ rawInput }) => {
    try {
      const arg = String(rawInput ?? '').trim().toLowerCase()

      if (arg === 'reset') {
        const fresh = freshState()
        saveState(fresh)
        return { kind: 'success', text: '存档已重置回第 1 档 · 原始山洞。' }
      }

      // 调试用：/fish-upgrade jump 5
      if (arg.startsWith('jump')) {
        if (!debugOn) return debugOffText
        const target = Number(arg.split(/\s+/)[1])
        const hit = TIER_LIST.find((t) => t.tier === target)
        if (!hit) {
          return {
            kind: 'error',
            text: `没有第 ${arg.split(/\s+/)[1]} 档（现在是第 1–${TIER_LIST.length} 档）`
          }
        }
        const state = loadState()
        state.tier = hit.tier
        state.itemIndex = 0
        state.itemProgress = 0
        state.capped = false
        state.lastSettledAt = Date.now()
        saveState(state)
        return { kind: 'success', text: `已跳到第 ${hit.tier} 档 · ${hit.name}。` }
      }

      // 调试用：/fish-upgrade coins 5000（直接把金币设为指定值）
      if (arg.startsWith('coins')) {
        if (!debugOn) return debugOffText
        const amount = Number(arg.split(/\s+/)[1])
        if (!Number.isFinite(amount) || amount < 0) {
          return { kind: 'error', text: '用法：/fish-upgrade coins 5000' }
        }
        const state = loadState()
        state.coins = Math.floor(amount)
        saveState(state)
        const unlocked = state.coins >= 50000
          ? '全部 11 位顾客'
          : state.coins >= 30000
            ? '全息投影客及之前的顾客'
            : state.coins >= 10000
              ? '机械改造人及之前的顾客'
              : state.coins >= 5000
                ? '克苏鲁触手客及之前的顾客'
                : state.coins >= 3000
                  ? '外星商人及之前的顾客'
                  : state.coins >= 1000
                    ? '书虫猫娘及之前的顾客'
                    : state.coins >= 500
                      ? '花店猫娘及之前的顾客'
                      : state.coins >= 200
                        ? '甜点店猫娘及之前的顾客'
                        : '基础 3 位顾客'
        return { kind: 'success', text: `金币已设为 ${state.coins}，当前可出现：${unlocked}。` }
      }

      return withState(cfg, (state) => ({ kind: 'success', text: renderUpgrade(state, cfg) }))
    } catch (error) {
      return { kind: 'error', text: `升级状态读不出来：${error?.message ?? error}` }
    }
  }
}

export function apply(ctx, config = {}) {
  const cfg = { ...DEFAULTS, ...(config ?? {}) }

  // 启动探针 + 结算基准重置：只有 DSH 运行期间的时间才计入进度
  try {
    const dir = stateDir()
    mkdirSync(dir, { recursive: true })
    writeFileSync(
      join(dir, 'boot.json'),
      JSON.stringify({ at: Date.now(), build: 'v3-online-only', agents: ctx.get('agents')?.list?.()?.length ?? 'n/a' }, null, 2),
      'utf8'
    )
    const boot = loadState()
    boot.lastSettledAt = Date.now()
    saveState(boot)
  } catch {
    /* 探针失败不影响插件 */
  }

  ctx.commands.register({
    name: 'fish-home',
    description: `看看大肥鱼的小窝：当前档位与 ${ITEMS_PER_TIER} 件家具进度`,
    handler: cmdHome(ctx, cfg)
  })

  ctx.commands.register({
    name: 'fish-upgrade',
    description: '查看升级进度；/fish-upgrade reset 重置存档',
    input: { hint: '[reset]' },
    handler: cmdUpgrade(ctx, cfg),
    recordInput: false
  })

  // 互动即加速：每轮对话结束前把加速值注入池子。
  // 每个 agent 的监听注册在 agent.ctx 上，随 agent 销毁自动移除。
  const unsubscribers = new Map()
  const watchAgent = (payload) => {
    const agent = payload?.agent ?? payload
    if (!agent?.ctx?.on) return
    if (unsubscribers.has(agent)) return
    try {
      const off = agent.ctx.on('agent/turn-stopping', () => {
        try {
          injectPool(cfg.poolPerTurn, cfg)
        } catch {
          /* 结算失败不能影响正常对话 */
        }
      })
      unsubscribers.set(agent, off)
    } catch {
      /* 老版本没有这个事件名时静默跳过 */
    }
  }

  ctx.on('agent/created', watchAgent)
  ctx.on('agent/disposed', (payload) => {
    const agent = payload?.agent ?? payload
    const off = unsubscribers.get(agent)
    if (off) {
      try { off() } catch { /* ignore */ }
      unsubscribers.delete(agent)
    }
  })

  // 插件加载时已经存在的 agent 也要挂上，否则要等新会话才生效
  try {
    const existing = ctx.agents?.list?.() ?? []
    for (const agent of existing) watchAgent(agent)
  } catch {
    /* agents 服务不可用时跳过 */
  }

  // 给右侧栏界面用的数据接口
  ctx.inject(['webServer'], (webCtx) => {
    const assetCache = new Map()

    // DSH 路由准入：Web 宿主里由 connection 服务做 Host/Origin 校验 + 浏览器会话认证
    // （和 /api、插件 bundle 一样的检查）。没有该服务的宿主（命令行/测试等）保持旧行为。
    const rejected = (req, res) => {
      let connection
      try {
        connection = Reflect.get(webCtx, 'connection') || ctx.get?.('connection')
      } catch {
        connection = undefined
      }
      if (!connection || typeof connection.requestRejection !== 'function') return false
      let rejection
      try {
        rejection = connection.requestRejection(req)
      } catch {
        rejection = 401
      }
      if (rejection === undefined) return false
      res.statusCode = rejection
      res.end()
      return true
    }

    const readWebp = (file) => {
      try {
        if (!existsSync(file)) return null
        return 'data:image/webp;base64,' + readFileSync(file).toString('base64')
      } catch {
        return null
      }
    }

    const loadTierAssets = (tierNumber) => {
      const key = `t${tierNumber}`
      if (assetCache.has(key)) return assetCache.get(key)
      const dir = join(HERE, 'assets', key)
      if (!existsSync(dir)) return null
      const out = {}
      for (const name of ['background', 'house', 'bed', 'fire', 'water', 'shelf', 'decor', 'tools']) {
        const data = readWebp(join(dir, `${name}.webp`))
        if (data) out[name] = data
      }
      assetCache.set(key, out)
      return out
    }

    const loadShared = (tierNumber) => {
      const key = `__shared_${tierNumber}`
      if (assetCache.has(key)) return assetCache.get(key)
      const out = { hero: {}, customers: {}, fx: {}, kids: {}, kidsRest: {}, loot: {}, relics: {}, rps: {} }
      // 角色按档存放：assets/hero/t1、t5、t12
      const heroDir = join(HERE, 'assets', 'hero', `t${tierNumber}`)
      const heroDirFallback = join(HERE, 'assets', 'hero', 't1')
      const useDir = existsSync(heroDir) ? heroDir : heroDirFallback
      for (const name of ['idle', 'work', 'work2', 'hold', 'rest', 'welcome']) {
        const data = readWebp(join(useDir, `${name}.webp`))
        if (data) out.hero[name] = data
      }
      for (const name of [
        'bakery', 'mail', 'collector',
        'dessert', 'florist', 'bookworm',
        'alien', 'cthulhu', 'cyborg', 'hologram', 'traveler'
      ]) {
        const data = readWebp(join(HERE, 'assets', 'customers', `${name}.webp`))
        if (data) out.customers[name] = data
      }
      const coin = readWebp(join(HERE, 'assets', 'fx', 'coin.webp'))
      if (coin) out.fx.coin = coin
      for (const k of KIDS) {
        const data = readWebp(join(HERE, 'assets', 'kids', `${k.id}.webp`))
        if (data) out.kids[k.id] = data
        const rest = readWebp(join(HERE, 'assets', 'kids', `rest-${k.id}.webp`))
        if (rest) out.kidsRest[k.id] = rest
      }
      for (const item of LOOT) {
        const data = readWebp(join(HERE, 'assets', 'loot', `${item.id}.webp`))
        if (data) out.loot[item.id] = data
      }
      for (const r of RELICS) {
        const data = readWebp(join(HERE, 'assets', 'relics', `${r.id}.webp`))
        if (data) out.relics[r.id] = data
      }
      // 猜拳头像：四个角色的小头像 + 大肥鱼输赢反应头像 + 猜拳入口图标
      for (const [avatarKey, file] of [
        ['heroWin', 'hero-win'],
        ['heroLose', 'hero-lose'],
        ['heroTie', 'hero-tie'],
        ['hero', 'hero'],
        ['warrior', 'warrior'],
        ['mage', 'mage'],
        ['ranger', 'ranger'],
        ['warriorWin', 'warrior-win'],
        ['warriorLose', 'warrior-lose'],
        ['warriorTie', 'warrior-tie'],
        ['mageWin', 'mage-win'],
        ['mageLose', 'mage-lose'],
        ['mageTie', 'mage-tie'],
        ['rangerWin', 'ranger-win'],
        ['rangerLose', 'ranger-lose'],
        ['rangerTie', 'ranger-tie'],
        ['icon', 'icon']
      ]) {
        const data = readWebp(join(HERE, 'assets', 'rps', `${file}.webp`))
        if (data) out.rps[avatarKey] = data
      }
      assetCache.set(key, out)
      return out
    }

    const loadOutfitHero = (outfitId) => {
      const key = `__outfit_${outfitId}`
      if (assetCache.has(key)) return assetCache.get(key)
      const dir = join(HERE, 'assets', 'outfits', outfitId)
      const out = {}
      for (const name of ['idle', 'work', 'work2', 'hold', 'rest', 'welcome']) {
        const data = readWebp(join(dir, `${name}.webp`))
        if (data) out[name] = data
      }
      assetCache.set(key, out)
      return out
    }

    const json = (res, code, payload) => {
      res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify(payload))
    }

    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: '/fish-house/state',
      handler: (req, res) => {
        if (rejected(req, res)) return
        try {
          const state = settle(loadState(), cfg)
          saveState(state)
          const tier = currentTierInfo(state)
          json(res, 200, {
            state,
            loot: LOOT,
            relics: RELICS,
            tiers: TIER_LIST.map((t) => ({ tier: t.tier, name: t.name })),
            tierName: tier.name,
            tierDesc: tier.desc ?? '',
            tierHouse: tier.house ?? '',
            tierInterior: tier.interior ?? '',
            items: tier.items,
            categories: CATEGORIES,
            totalTiers: TOTAL_TIERS,
            itemsPerTier: ITEMS_PER_TIER,
            hasAssets: existsSync(join(HERE, 'assets', `t${state.tier}`, 'background.webp')),
            config: {
              secondsPerItem: cfg.secondsPerItem,
              maxMultiplier: cfg.maxMultiplier,
              poolMax: cfg.poolMax,
              poolPerTurn: cfg.poolPerTurn
            }
          })
        } catch (error) {
          json(res, 500, { error: String(error?.message ?? error) })
        }
      }
    }), 'dsh-fish-house: state route')

    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: '/fish-house/assets',      handler: (req, res) => {
        if (rejected(req, res)) return
        try {
          const url = new URL(req.url ?? '/', 'http://127.0.0.1')
          const tierNumber = Number(url.searchParams.get('tier') ?? '0')
          const state = loadState()
          const tier = Number.isFinite(tierNumber) && tierNumber > 0 ? tierNumber : state.tier
          // hero 可选：换装时角色立绘用选的造型（档位数字 或 特殊换装 id），房间素材仍用当前档位
          const heroRaw = String(url.searchParams.get('hero') ?? '')
          const outfit = SPECIAL_OUTFITS.find((o) => o.id === heroRaw)
          // 没解锁的换装不给立绘（防止直接改 URL 看）；按历史最高金币判定解锁
          const outfitAllowed = outfit && state.maxCoins >= outfit.cost
          let heroTier = tier
          let shared
          if (outfitAllowed) {
            shared = { ...loadShared(tier), hero: loadOutfitHero(outfit.id) }
          } else {
            const heroNumber = Number(heroRaw || '0')
            heroTier = Number.isFinite(heroNumber) && heroNumber > 0 && findTier(heroNumber) ? heroNumber : tier
            shared = loadShared(heroTier)
          }
          json(res, 200, {
            tier,
            heroTier,
            tierAssets: loadTierAssets(tier),
            shared
          })
        } catch (error) {
          json(res, 500, { error: String(error?.message ?? error) })
        }
      }
    }), 'dsh-fish-house: assets route')

    // 成交入账：/fish-house/coins?add=7
    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: '/fish-house/coins',
      handler: (req, res) => {
        if (rejected(req, res)) return
        try {
          const url = new URL(req.url ?? '/', 'http://127.0.0.1')
          const amount = Math.floor(Number(url.searchParams.get('add') ?? '0'))
          const state = loadState()
          if (Number.isFinite(amount) && amount > 0) {
            state.coins = (state.coins || 0) + Math.min(amount, 100)
            saveState(state)
          }
          json(res, 200, { coins: state.coins || 0 })
        } catch (error) {
          json(res, 500, { error: String(error?.message ?? error) })
        }
      }
    }), 'dsh-fish-house: coins route')

    // 给小朋友选冒险档位：/fish-house/kid-tier?kid=warrior&tier=3 | random | current
    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: '/fish-house/kid-tier',
      handler: (req, res) => {
        if (rejected(req, res)) return
        try {
          const url = new URL(req.url ?? '/', 'http://127.0.0.1')
          const kidId = String(url.searchParams.get('kid') ?? '')
          const def = KIDS.find((k) => k.id === kidId)
          if (!def) return json(res, 400, { error: 'unknown kid' })
          const raw = String(url.searchParams.get('tier') ?? '').trim()
          const state = settle(loadState(), cfg)
          const kid = state.kids[kidId]
          if (!kid) return json(res, 400, { error: 'unknown kid' })
          if (raw === 'current' || raw === 'random') {
            kid.tier = raw
          } else {
            const n = Math.floor(Number(raw))
            if (!Number.isFinite(n) || !findTier(n)) return json(res, 400, { error: 'bad tier' })
            if (n > state.tier) return json(res, 400, { error: 'tier not unlocked' })
            kid.tier = n
          }
          startKidAdventure(state, kid)
          saveState(state)
          json(res, 200, { ok: true, kid: kidId, choice: kid.tier, tier: kid.tierNow })
        } catch (error) {
          json(res, 500, { error: String(error?.message ?? error) })
        }
      }
    }), 'dsh-fish-house: kid tier route')

    // 衣柜用的全部造型：20 档的 idle 立绘
    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: '/fish-house/heroes',
      handler: (req, res) => {
        if (rejected(req, res)) return
        try {
          const fallback = readWebp(join(HERE, 'assets', 'hero', 't1', 'idle.webp'))
          const heroes = TIER_LIST.map((t) => ({
            tier: t.tier,
            name: t.name,
            idle: readWebp(join(HERE, 'assets', 'hero', `t${t.tier}`, 'idle.webp')) || fallback
          }))
          json(res, 200, { heroes })
        } catch (error) {
          json(res, 500, { error: String(error?.message ?? error) })
        }
      }
    }), 'dsh-fish-house: heroes route')

    // 换装：/fish-house/wardrobe?tier=3（空 / 0 / follow = 跟随当前档位）
    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: '/fish-house/wardrobe',
      handler: (req, res) => {
        if (rejected(req, res)) return
        try {
          const url = new URL(req.url ?? '/', 'http://127.0.0.1')
          const raw = String(url.searchParams.get('tier') ?? '').trim()
          const state = settle(loadState(), cfg)
          if (!raw || raw === '0' || raw === 'follow') {
            state.wardrobe = { wear: null }
          } else if (SPECIAL_OUTFITS.some((o) => o.id === raw)) {
            const o = SPECIAL_OUTFITS.find((x) => x.id === raw)
            if (state.maxCoins < o.cost) return json(res, 400, { error: 'not enough coins' })
            state.wardrobe = { wear: raw }
          } else {
            const n = Math.floor(Number(raw))
            if (!Number.isFinite(n) || !findTier(n)) return json(res, 400, { error: 'bad tier' })
            if (n > state.tier) return json(res, 400, { error: 'tier not unlocked' })
            state.wardrobe = { wear: n }
          }
          saveState(state)
          json(res, 200, { ok: true, wear: state.wardrobe.wear })
        } catch (error) {
          json(res, 500, { error: String(error?.message ?? error) })
        }
      }
    }), 'dsh-fish-house: wardrobe route')

    // 特殊换装列表：未解锁只有名字+解锁条件（不给缩略图，保留神秘感）
    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: '/fish-house/outfits',
      handler: (req, res) => {
        if (rejected(req, res)) return
        try {
          const state = loadState()
          const coins = state.coins || 0
          const unlockedMax = Math.max(state.maxCoins || 0, coins)
          const outfits = SPECIAL_OUTFITS.map((o) => {
            const unlocked = unlockedMax >= o.cost
            return {
              id: o.id,
              name: o.name,
              cost: o.cost,
              unlocked,
              idle: unlocked ? loadOutfitHero(o.id).idle || null : null
            }
          })
          json(res, 200, { outfits, coins })
        } catch (error) {
          json(res, 500, { error: String(error?.message ?? error) })
        }
      }
    }), 'dsh-fish-house: outfits route')

    // 猜拳（大肥鱼 / 三小只）：/fish-house/rps?who=hero&bet=1&move=rock|scissors|paper
    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: '/fish-house/rps',
      handler: (req, res) => {
        if (rejected(req, res)) return
        try {
          const url = new URL(req.url ?? '/', 'http://127.0.0.1')
          const who = String(url.searchParams.get('who') ?? 'hero')
          const bet = Math.floor(Number(url.searchParams.get('bet') ?? '0'))
          const move = String(url.searchParams.get('move') ?? '')
          if (!['hero', ...KIDS.map((k) => k.id)].includes(who)) return json(res, 400, { error: 'bad who' })
          const betEntry = RPS_BETS.find((b) => b.bet === bet)
          if (!betEntry) return json(res, 400, { error: 'bad bet' })
          if (!RPS_MOVES.includes(move)) return json(res, 400, { error: 'bad move' })
          const state = settle(loadState(), cfg)
          if ((state.coins || 0) < betEntry.at) return json(res, 400, { error: 'bet locked' })
          if ((state.coins || 0) < bet) return json(res, 400, { error: 'not enough coins' })
          const ai = RPS_MOVES[Math.floor(Math.random() * RPS_MOVES.length)]
          let result = 'tie'
          if (rpsBeats(move, ai)) result = 'win'
          else if (rpsBeats(ai, move)) result = 'lose'
          const delta = result === 'win' ? bet : result === 'lose' ? -bet : 0
          state.coins = (state.coins || 0) + delta
          saveState(state)
          json(res, 200, { ok: true, who, bet, move, ai, result, delta, coins: state.coins })
        } catch (error) {
          json(res, 500, { error: String(error?.message ?? error) })
        }
      }
    }), 'dsh-fish-house: rps route')
  })

  // 常驻心跳：DSH 开着就每 tickMs 推进一次；关掉 DSH 后心跳停止，
  // 重开时启动重置把中断期间的时间丢掉，所以进度只在「开着」时增长。
  ctx.effect(() => {
    const timer = setInterval(() => {
      try {
        const state = settle(loadState(), cfg)
        saveState(state)
      } catch {
        /* 心跳失败不打断主进程 */
      }
    }, cfg.tickMs)
    timer.unref?.()
    return () => clearInterval(timer)
  })

  ctx.effect(() => () => {
    for (const off of unsubscribers.values()) {
      try { off() } catch { /* ignore */ }
    }
    unsubscribers.clear()
  })
}
