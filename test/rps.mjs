// 猜拳测试：档位校验、金币结算、平局不赚不赔、余额不足拒绝
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

const HOME = 'D:/dsh-work/.fish-house-test'
process.env.DSH_HOME = HOME
const DIR = HOME + '/fish-home'
const FILE = DIR + '/state.json'
if (existsSync(FILE)) rmSync(FILE)

const { apply } = await import('../index.js')
const cmds = {}
const routes = {}
apply(
  {
    commands: { register: (d) => { cmds[d.name] = d } },
    on: () => () => {},
    effect: (f) => { f(); return () => {} },
    agents: { list: () => [] },
    get: () => undefined,
    inject: (deps, fn) =>
      fn({
        effect: (f) => { f(); return () => {} },
        webServer: { register: (r) => { routes[r.path] = r; return () => {} } }
      })
  },
  { maxIdleGapMs: 0 }
)
mkdirSync(DIR, { recursive: true })
const seed = (obj) => writeFileSync(FILE, JSON.stringify(obj, null, 2))
const read = () => JSON.parse(readFileSync(FILE, 'utf8'))
const call = (q) => {
  let out = ''
  routes['/fish-house/rps'].handler({ url: '/fish-house/rps?' + q, headers: {} }, {
    writeHead: () => {},
    end: (s) => { out = s }
  })
  return JSON.parse(out)
}

let ok = true
const check = (label, cond, extra = '') => {
  if (!cond) ok = false
  console.log(`${cond ? '✓' : '✗'} ${label}${extra ? '（' + extra + '）' : ''}`)
}

seed({ version: 1, itemsPerTier: 6, tier: 1, itemIndex: 0, itemProgress: 0, pool: 0, coins: 100, capped: false, lastSettledAt: Date.now() })

check('非法档位被拒', call('bet=2&move=rock').error !== undefined)
check('非法手势被拒', call('bet=1&move=gun').error !== undefined)
check('非法角色被拒', call('who=cat&bet=1&move=rock').error !== undefined)
seed({ version: 1, itemsPerTier: 6, tier: 1, itemIndex: 0, itemProgress: 0, pool: 0, coins: 100, capped: false, lastSettledAt: Date.now() })
const w = call('who=warrior&bet=1&move=rock')
check('可以和三小只猜拳', w.ok === true && w.who === 'warrior')
seed({ version: 1, itemsPerTier: 6, tier: 1, itemIndex: 0, itemProgress: 0, pool: 0, coins: 100, capped: false, lastSettledAt: Date.now() })

let allGood = true
let saw = { win: false, lose: false, tie: false }
for (let i = 0; i < 300; i += 1) {
  const before = read().coins
  const r = call('bet=' + [1, 3, 5][i % 3] + '&move=' + ['rock', 'scissors', 'paper'][i % 3])
  if (!r.ok) { allGood = false; break }
  if (!['win', 'lose', 'tie'].includes(r.result)) allGood = false
  if (r.result === 'win' && r.delta !== r.bet) allGood = false
  if (r.result === 'lose' && r.delta !== -r.bet) allGood = false
  if (r.result === 'tie' && r.delta !== 0) allGood = false
  if (read().coins !== before + r.delta) allGood = false
  if (read().coins < 0) allGood = false
  saw[r.result] = true
}
check('300 局结算规则全部正确（赢 +bet / 输 -bet / 平 0）', allGood)
check('赢/输/平都出现过', saw.win && saw.lose && saw.tie)

// 余额不足：只剩 1 金时押 5 金被拒
seed({ version: 1, itemsPerTier: 6, tier: 1, itemIndex: 0, itemProgress: 0, pool: 0, coins: 1, capped: false, lastSettledAt: Date.now() })
const poor = call('bet=5&move=rock')
check('余额不足 → 拒绝', poor.error === 'not enough coins')
check('被拒时金币不变', read().coins === 1)

if (existsSync(FILE)) rmSync(FILE)
console.log(ok ? '\n猜拳测试通过' : '\n猜拳测试失败')
process.exit(ok ? 0 : 1)
