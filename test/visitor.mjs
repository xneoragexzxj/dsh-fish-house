// 验证「顾客现在由 host 端结算」：
// 页面关着也会来客人、金币直接入账，而且「货架没完成前不来」的规则还在。
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

const DIR = 'D:/dsh-work/.fish-house-test/fish-home'
const FILE = `${DIR}/state.json`
process.env.DSH_HOME = 'D:/dsh-work/.fish-house-test'

const MIN = 60 * 1000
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
  { maxIdleGapMs: 40 * MIN, secondsPerItem: 28800 }
)

const seed = (obj) => {
  mkdirSync(DIR, { recursive: true })
  writeFileSync(FILE, JSON.stringify(obj, null, 2))
}
const read = () => JSON.parse(readFileSync(FILE, 'utf8'))
const readState = () => {
  cmds['fish-home'].handler({})
  return read()
}

let ok = true
const check = (label, actual, expected) => {
  const pass = expected instanceof Function ? expected(actual) : JSON.stringify(actual) === JSON.stringify(expected)
  if (!pass) ok = false
  console.log(`${pass ? '✓' : '✗'} ${label}: ${JSON.stringify(actual)}${expected instanceof Function ? '' : '（期望 ' + JSON.stringify(expected) + '）'}`)
}

// 1) 货架完成后挂机 20 分钟 → 应该来客人并加金币
seed({ version: 1, itemsPerTier: 6, tier: 1, itemIndex: 1, itemProgress: 0, pool: 0, coins: 0, capped: false, lastSettledAt: Date.now() - 20 * MIN })
let s = readState()
check('20 分钟后金币 > 0', s.coins, (v) => v > 0)
check('lastVisitor 带 key/amount/at', s.lastVisitor, (v) => v && typeof v.key === 'string' && v.amount > 0 && typeof v.at === 'number')

// 2) 货架没完成（itemIndex 0）→ 挂机 20 分钟也不来客人
seed({ version: 1, itemsPerTier: 6, tier: 1, itemIndex: 0, itemProgress: 0, pool: 0, coins: 0, capped: false, lastSettledAt: Date.now() - 20 * MIN })
s = readState()
check('货架未完成 → 金币仍是 0', s.coins, 0)
check('货架未完成 → 没有访客记录', s.lastVisitor, null)

// 3) 满级（capped）后客人照常来
seed({ version: 1, itemsPerTier: 6, tier: 20, itemIndex: 6, itemProgress: 0, pool: 0, coins: 75000, capped: true, lastSettledAt: Date.now() - 20 * MIN })
s = readState()
check('满级后 20 分钟 → 金币增加', s.coins, (v) => v > 75000)

if (ok) console.log('\n访客测试通过')
else console.log('\n访客测试失败')
process.exit(ok ? 0 : 1)
