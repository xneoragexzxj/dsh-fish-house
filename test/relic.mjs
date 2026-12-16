// 终极物品掉落测试：挂机一段时间后，4 件终极物品应该都开始有碎片（每场 6.7%）
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

const HOME = 'D:/dsh-work/.fish-house-test'
process.env.DSH_HOME = HOME
const DIR = HOME + '/fish-home'
const FILE = DIR + '/state.json'
const MIN = 60 * 1000
if (existsSync(FILE)) rmSync(FILE)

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
  { maxIdleGapMs: 30 * MIN, secondsPerItem: 28800 }
)

const seed = (obj) => {
  mkdirSync(DIR, { recursive: true })
  writeFileSync(FILE, JSON.stringify(obj, null, 2))
}
const read = () => JSON.parse(readFileSync(FILE, 'utf8'))

// 从第 1 档开始挂机：反复把 lastSettledAt 往回拨 20 分钟，让它一直结算
seed({ version: 1, itemsPerTier: 6, tier: 1, itemIndex: 1, itemProgress: 0, pool: 0, coins: 0, capped: false, lastSettledAt: Date.now() })
for (let i = 0; i < 200; i += 1) {
  const s = read()
  s.lastSettledAt = Date.now() - 20 * MIN
  writeFileSync(FILE, JSON.stringify(s, null, 2))
  cmds['fish-home'].handler({})
}
const s = read()
const relics = ['relic-tl', 'relic-tr', 'relic-bl', 'relic-br']
const relicTotal = relics.reduce((a, id) => a + (s.lootShards[id] || 0), 0)
let ok = true
const check = (label, cond, extra = '') => {
  if (!cond) ok = false
  console.log(`${cond ? '✓' : '✗'} ${label}${extra ? '（' + extra + '）' : ''}`)
}
check('挂机后终极碎片 > 0', relicTotal > 0, `共 ${relicTotal} 片`)
check('每件终极碎片 ≤ 100', relics.every((id) => (s.lootShards[id] || 0) <= 100))
check('所有战利品也都在 0..100 内', Object.values(s.lootShards).every((v) => v >= 0 && v <= 100))
if (existsSync(FILE)) rmSync(FILE)
console.log(ok ? '\n终极物品测试通过' : '\n终极物品测试失败')
process.exit(ok ? 0 : 1)
