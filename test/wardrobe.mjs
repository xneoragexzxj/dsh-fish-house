// 换装（衣柜）测试：解锁（到过的档）、切换、跟随、造型列表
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

const seed = (obj) => {
  mkdirSync(DIR, { recursive: true })
  writeFileSync(FILE, JSON.stringify(obj, null, 2))
}
const read = () => JSON.parse(readFileSync(FILE, 'utf8'))
const call = (path) => {
  let out = ''
  routes[path.split('?')[0]].handler({ url: path }, { writeHead: () => {}, end: (s) => { out = s } })
  return JSON.parse(out)
}

let ok = true
const check = (label, actual, expected) => {
  const pass = JSON.stringify(actual) === JSON.stringify(expected)
  if (!pass) ok = false
  console.log(`${pass ? '✓' : '✗'} ${label}: ${JSON.stringify(actual)}（期望 ${JSON.stringify(expected)}）`)
}

// 当前档位 5 → 1..5 档造型已解锁
seed({ version: 1, itemsPerTier: 6, tier: 5, itemIndex: 0, itemProgress: 0, pool: 0, coins: 0, capped: false, lastSettledAt: Date.now() })

let r = call('/fish-house/wardrobe?tier=3')
check('穿第 3 档造型', [r.ok, r.wear], [true, 3])
check('存档里 wardrobe.wear = 3', read().wardrobe.wear, 3)

r = call('/fish-house/wardrobe?tier=9')
check('未解锁档位 → 报错', r.error !== undefined, true)
check('wear 保持 3', read().wardrobe.wear, 3)

r = call('/fish-house/wardrobe?tier=follow')
check('跟随档位 → wear null', [r.ok, r.wear], [true, null])
check('存档里 wardrobe.wear = null', read().wardrobe.wear, null)

r = call('/fish-house/heroes')
check('造型列表 20 个', r.heroes.length, 20)
check('每个造型都有 idle 图', r.heroes.every((h) => h.idle && h.tier && h.name), true)

// 老存档（没有 wardrobe 字段）→ 自动补 null
seed({ version: 1, itemsPerTier: 6, tier: 4, itemIndex: 0, itemProgress: 0, pool: 0, coins: 0, capped: false, lastSettledAt: Date.now() })
cmds['fish-home'].handler({})
check('老存档 → wardrobe.wear = null', read().wardrobe.wear, null)

// 存档里 wear 比当前档位高（不该发生）→ 回退 null
seed({ version: 1, itemsPerTier: 6, tier: 2, itemIndex: 0, itemProgress: 0, pool: 0, coins: 0, capped: false, wardrobe: { wear: 5 }, lastSettledAt: Date.now() })
cmds['fish-home'].handler({})
check('wear 超过档位 → 回退 null', read().wardrobe.wear, null)

// 特殊换装（累计金币解锁）：15 万 / 25 万 / 35 万
seed({ version: 1, itemsPerTier: 6, tier: 1, itemIndex: 0, itemProgress: 0, pool: 0, coins: 160000, capped: false, lastSettledAt: Date.now() })
r = call('/fish-house/wardrobe?tier=gold')
check('金币够 → 可穿黄金圣衣', [r.ok, r.wear], [true, 'gold'])
r = call('/fish-house/wardrobe?tier=eva')
check('金币不够 → 报错', r.error !== undefined, true)
check('wear 仍是 gold', read().wardrobe.wear, 'gold')
r = call('/fish-house/outfits')
check(' outfits 3 套', r.outfits.length, 3)
check('已解锁 → 带缩略图', [r.outfits[0].unlocked, !!r.outfits[0].idle], [true, true])
check('未解锁 → 不给缩略图', [r.outfits[1].unlocked, r.outfits[1].idle], [false, null])

if (existsSync(FILE)) rmSync(FILE)
console.log(ok ? '\n衣柜测试通过' : '\n衣柜测试失败')
process.exit(ok ? 0 : 1)
