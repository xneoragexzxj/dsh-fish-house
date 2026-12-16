// 存档迁移测试：模拟「升级插件后老存档能不能接着玩」的几种情况。
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

const DIR = 'D:/dsh-work/.fish-house-test/fish-home'
const FILE = `${DIR}/state.json`
process.env.DSH_HOME = 'D:/dsh-work/.fish-house-test'

const { apply } = await import('../index.js')
const cmds = {}
apply(
  {
    commands: { register: (d) => { cmds[d.name] = d } },
    on: () => () => {},
    effect: (f) => { f(); return () => {} },
    agents: { list: () => [] },
    get: () => undefined,
    inject: (deps, fn) =>
      fn({ effect: (f) => { f(); return () => {} }, webServer: { register: () => () => {} } })
  },
  { maxIdleGapMs: 0 }
)

const seed = (obj) => {
  mkdirSync(DIR, { recursive: true })
  writeFileSync(FILE, JSON.stringify(obj, null, 2))
}
const load = () => JSON.parse(readFileSync(FILE, 'utf8'))
const readState = () => {
  cmds['fish-home'].handler({})
  return load()
}

let ok = true
const check = (label, actual, expected) => {
  const pass = JSON.stringify(actual) === JSON.stringify(expected)
  if (!pass) ok = false
  console.log(`${pass ? '✓' : '✗'} ${label}: ${JSON.stringify(actual)}（期望 ${JSON.stringify(expected)}）`)
}

// 1) 正常老存档：第 16 档、第 4 件做到 50%、金币 3000
seed({ version: 1, itemsPerTier: 6, tier: 16, itemIndex: 3, itemProgress: 0.5, pool: 40, coins: 3000, capped: false, lastSettledAt: Date.now() })
let s = readState()
check('老存档 → 档位/件号/进度', [s.tier, s.itemIndex, Math.round(s.itemProgress * 100)], [16, 3, 50])
check('老存档 → 金币/进度池保留', [s.coins, Math.round(s.pool)], [3000, 40])

// 2) 旧版每档 7 件、玩家做到第 8 件；新版改回 6 件 → 多出来的件数进位到档位，不清零
seed({ version: 1, itemsPerTier: 7, tier: 16, itemIndex: 7, itemProgress: 0.5, pool: 0, coins: 800, capped: false, lastSettledAt: Date.now() })
s = readState()
check('件数变少 → 金币保留', s.coins, 800)
check('件数变少 → 档位进位', [s.tier, s.itemIndex], [17, 1])

// 3) 满级存档 + 数据里还有下一档 → 自动续上（这里用 jump 造一个满级存档再读）
seed({ version: 1, itemsPerTier: 6, tier: 19, itemIndex: 6, itemProgress: 0, pool: 0, coins: 50000, capped: true, lastSettledAt: Date.now() })
s = readState()
check('满级存档遇到下一档 → 解除封顶', [s.capped, s.tier], [false, 20])

// 4) 存档版本比代码新 → 重置（避免旧代码读不懂新结构）
seed({ version: 99, tier: 16, itemIndex: 3, itemProgress: 0.5, coins: 3000 })
s = readState()
check('更高版本的存档 → 重置', [s.tier, s.coins], [1, 0])

// 4b) 旧的 10 片制存档 → 迁移到 100 片制（×10，进度等价）
seed({ version: 1, itemsPerTier: 6, tier: 1, itemIndex: 1, itemProgress: 0, pool: 0, coins: 0, capped: false, lootShards: { 't1-1': 3, 't1-2': 10 }, lastSettledAt: Date.now() })
s = readState()
check('旧 10 片制 → 碎片 ×10', [s.lootShards['t1-1'], s.lootShards['t1-2'], s.shardMax], [30, 100, 100])

// 4c) 新的 100 片制存档 → 原样保留
seed({ version: 1, itemsPerTier: 6, tier: 1, itemIndex: 1, itemProgress: 0, pool: 0, coins: 0, capped: false, shardMax: 100, lootShards: { 't1-1': 42 }, lastSettledAt: Date.now() })
s = readState()
check('新 100 片制 → 原样保留', [s.lootShards['t1-1'], s.shardMax], [42, 100])

// 5) 损坏文件 → 重置不崩
writeFileSync(FILE, '{ not json')
s = readState()
check('损坏存档 → 重置', s.tier, 1)

if (existsSync(FILE)) rmSync(FILE)
console.log(ok ? '\n迁移测试通过' : '\n迁移测试失败')
process.exit(ok ? 0 : 1)
