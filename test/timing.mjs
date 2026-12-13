// 验证正式参数下的计时：8 小时 = 1 件，48 小时 = 1 档（6 件）。
// 思路：把「上次结算时间」往回拨，并用超大的 maxIdleGapMs 允许一次补算这么长。
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

const FILE = 'D:/dsh-work/.fish-house-test/fish-home/state.json'
process.env.DSH_HOME = 'D:/dsh-work/.fish-house-test'

const HOUR = 3600 * 1000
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
  { maxIdleGapMs: 72 * HOUR, secondsPerItem: 28800 }
)

const read = () => JSON.parse(readFileSync(FILE, 'utf8'))
const rewind = (ms) => {
  const s = read()
  s.lastSettledAt = Date.now() - ms
  writeFileSync(FILE, JSON.stringify(s, null, 2))
}

cmds['fish-home'].handler({}) // 初始化存档

let ok = true
const check = (label, actual, expected, tol) => {
  const pass = Math.abs(actual - expected) <= tol
  if (!pass) ok = false
  console.log(`${pass ? '✓' : '✗'} ${label}: ${actual.toFixed(3)}（期望 ${expected} ± ${tol}）`)
}

rewind(8 * HOUR)
cmds['fish-home'].handler({})
let s = read()
check('挂机 8 小时 → 完成件数', s.itemIndex, 1, 0)
check('挂机 8 小时 → 余量', s.itemProgress, 0, 0.02)

rewind(4 * HOUR)
cmds['fish-home'].handler({})
s = read()
check('再挂 4 小时 → 完成件数', s.itemIndex, 1, 0)
check('再挂 4 小时 → 进度', s.itemProgress, 0.5, 0.02)

rewind(48 * HOUR)
cmds['fish-home'].handler({})
s = read()
console.log(`  再挂 48 小时：第 ${s.tier} 档 / 第 ${s.itemIndex + 1} 件 / ${(s.itemProgress * 100).toFixed(0)}%`)

console.log(ok ? '\n计时验证通过' : '\n计时验证失败')
process.exit(ok ? 0 : 1)
