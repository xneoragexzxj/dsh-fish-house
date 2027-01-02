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

const seedCoins = (coins) =>
  seed({ version: 1, itemsPerTier: 6, tier: 1, itemIndex: 0, itemProgress: 0, pool: 0, coins, capped: false, lastSettledAt: Date.now() })

seedCoins(100)
check('非法档位被拒', call('bet=2&move=rock').error !== undefined)
check('非法手势被拒', call('bet=1&move=gun').error !== undefined)
check('非法角色被拒', call('who=cat&bet=1&move=rock').error !== undefined)

// 解锁门槛：金币达到 at 才解锁对应档位
const LOCKS = [
  [1, 10], [3, 50], [5, 100], [20, 500], [50, 1000], [100, 3000],
  [200, 5000], [500, 10000], [1000, 20000]
]
let locksOk = true
for (const [bet, at] of LOCKS) {
  seedCoins(bet)
  if (call('bet=' + bet + '&move=rock').error !== 'bet locked') locksOk = false
  seedCoins(at)
  if (!call('bet=' + bet + '&move=rock').ok) locksOk = false
}
check('9 个档位的解锁门槛全部正确（未到锁定 / 到达解锁）', locksOk)

seedCoins(100)
const w = call('who=warrior&bet=1&move=rock')
check('可以和三小只猜拳', w.ok === true && w.who === 'warrior')

seedCoins(1000000)
let allGood = true
let saw = { win: false, lose: false, tie: false }
const betList = LOCKS.map((l) => l[0])
for (let i = 0; i < 300; i += 1) {
  const before = read().coins
  const r = call('bet=' + betList[i % betList.length] + '&move=' + ['rock', 'scissors', 'paper'][i % 3])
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

// 余额不足：只有 1 金（< 10 门槛）时第一档也锁着
seedCoins(1)
const poor = call('bet=1&move=rock')
check('金币不到 10 → 第一档也锁着', poor.error === 'bet locked')
check('被拒时金币不变', read().coins === 1)

// 猜拳输掉金币不会把「特殊换装」的解锁锁回去（解锁看历史最高金币 maxCoins）
seed({ version: 1, itemsPerTier: 6, tier: 1, itemIndex: 0, itemProgress: 0, pool: 0, coins: 100, maxCoins: 160000, capped: false, lastSettledAt: Date.now() })
let outfitsOut = ''
routes['/fish-house/outfits'].handler(
  { url: '/fish-house/outfits', headers: {} },
  { writeHead: () => {}, end: (s) => { outfitsOut = s } }
)
const gold = JSON.parse(outfitsOut).outfits.find((o) => o.id === 'gold')
check('金币掉到门槛下 → 特殊换装仍解锁（按历史最高）', gold && gold.unlocked === true)

let wearOut = ''
routes['/fish-house/wardrobe'].handler(
  { url: '/fish-house/wardrobe?tier=gold', headers: {} },
  { writeHead: () => {}, end: (s) => { wearOut = s } }
)
const wearRes = JSON.parse(wearOut)
check('金币掉到门槛下 → 仍能穿黄金圣衣', wearRes.ok === true && wearRes.wear === 'gold')

if (existsSync(FILE)) rmSync(FILE)
console.log(ok ? '\n猜拳测试通过' : '\n猜拳测试失败')
process.exit(ok ? 0 : 1)
