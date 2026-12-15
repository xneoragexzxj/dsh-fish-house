// 三小只冒险结算测试：生命中消耗/恢复、成长、碎片、档位选择接口
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

const HOME = 'D:/dsh-work/.fish-house-test'
process.env.DSH_HOME = HOME
const DIR = HOME + '/fish-home'
const FILE = DIR + '/state.json'
const MIN = 60 * 1000

// 清掉上次测试留下的状态
if (existsSync(FILE)) rmSync(FILE)

const { apply } = await import('../index.js')

const cmds = {}
const routes = {}
const ctx = {
  commands: { register: (d) => { cmds[d.name] = d } },
  on: () => () => {},
  effect: (fn) => { fn(); return () => {} },
  agents: { list: () => [] },
  get: () => undefined,
  inject: (deps, fn) =>
    fn({
      effect: (f) => { f(); return () => {} },
      webServer: { register: (r) => { routes[r.path] = r; return () => {} } }
    })
}

apply(ctx, { maxIdleGapMs: 30 * MIN, secondsPerItem: 28800 })

const read = () => JSON.parse(readFileSync(FILE, 'utf8'))
const settleNow = () => { cmds['fish-home'].handler({}); return read() }
const backdate = (minutes) => {
  const s = read()
  s.lastSettledAt = Date.now() - minutes * MIN
  writeFileSync(FILE, JSON.stringify(s, null, 2))
}

let ok = true
const check = (label, cond, extra = '') => {
  if (!cond) ok = false
  console.log(`${cond ? '✓' : '✗'} ${label}${extra ? '（' + extra + '）' : ''}`)
}

// 1) 初始状态
let s = settleNow()
const k0 = s.kids.warrior
check('初始 畅畅 生命力 100/100', k0.hp === 100 && k0.vitality === 100, `${k0.hp}/${k0.vitality}`)
check('初始 mode = adv', k0.mode === 'adv')
check('初始 plan 已排班', Array.isArray(k0.plan), `plan 长度 ${k0.plan?.length}`)

// 2) 挂机 20 分钟 → 应该打过架（成长涨、生命在动）
const before = JSON.stringify(s.kids)
backdate(20)
s = settleNow()
const k1 = s.kids.warrior
const grew = k1.power + k1.defense + k1.vitality > k0.power + k0.defense + k0.vitality
check('20 分钟后 畅畅 有成长', grew, `总属性 ${k0.power + k0.defense + k0.vitality} → ${k1.power + k1.defense + k1.vitality}`)

// 3) 反复挂机 → 应该能拿到碎片、三只都能成长
for (let i = 0; i < 150; i += 1) {
  backdate(20)
  settleNow()
}
s = read()
const shardTotal = Object.values(s.lootShards).reduce((a, b) => a + b, 0)
check('长时间挂机后有战利品碎片', shardTotal > 0, `共 ${shardTotal} 片`)
const totalStats = ['warrior', 'mage', 'ranger'].map((id) => {
  const k = s.kids[id]
  return k.power + k.defense + k.vitality
})
check('三只都成长了', totalStats.every((v) => v > 124), JSON.stringify(totalStats))

// 4) 档位选择接口：把雯雯切去随机
let out = ''
routes['/fish-house/kid-tier'].handler(
  { url: '/fish-house/kid-tier?kid=mage&tier=random' },
  { writeHead: () => {}, end: (x) => { out = x } }
)
let payload = JSON.parse(out)
check('kid-tier 接口返回 ok', payload.ok === true, out.slice(0, 80))
s = read()
check('雯雯 的选择已存为 random', s.kids.mage.tier === 'random')

// 5) 非法 kid / 未解锁档位 → 报错
out = ''
routes['/fish-house/kid-tier'].handler(
  { url: '/fish-house/kid-tier?kid=nobody&tier=1' },
  { writeHead: () => {}, end: (x) => { out = x } }
)
check('未知小朋友报错', JSON.parse(out).error !== undefined)

if (ok) console.log('\n冒险测试通过')
else console.log('\n冒险测试失败')
process.exit(ok ? 0 : 1)
