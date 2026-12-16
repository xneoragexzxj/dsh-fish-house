// 路由准入测试：有 connection 服务时，没带凭证的请求应被拒绝；带了凭证正常返回
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'

const HOME = 'D:/dsh-work/.fish-house-test'
process.env.DSH_HOME = HOME
const DIR = HOME + '/fish-home'
const FILE = DIR + '/state.json'
if (existsSync(FILE)) rmSync(FILE)

const { apply } = await import('../index.js')
const cmds = {}
const routes = {}
// 模拟 DSH 的 connection 服务：只有带 cookie 的请求放行，其余 401
const connection = {
  requestRejection: (req) => (req.headers && req.headers.cookie === 'dsh=ok' ? undefined : 401)
}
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
        webServer: { register: (r) => { routes[r.path] = r; return () => {} } },
        get connection() { return connection }
      })
  },
  { maxIdleGapMs: 0 }
)
mkdirSync(DIR, { recursive: true })
writeFileSync(FILE, JSON.stringify({ version: 1, itemsPerTier: 6, tier: 1, itemIndex: 0, itemProgress: 0, pool: 0, coins: 0, capped: false, lastSettledAt: Date.now() }, null, 2))

let ok = true
const check = (label, cond, extra = '') => {
  if (!cond) ok = false
  console.log(`${cond ? '✓' : '✗'} ${label}${extra ? '（' + extra + '）' : ''}`)
}

// 不带 cookie → 401，handler 不执行
{
  let body = ''
  const res = {
    statusCode: 200,
    writeHead: () => {},
    end: (s) => { if (s) body += s }
  }
  routes['/fish-house/state'].handler({ url: '/fish-house/state', headers: {} }, res)
  check('没带凭证 → 401', res.statusCode === 401, 'statusCode=' + res.statusCode)
  check('被拒时没有返回存档数据', body === '', body.slice(0, 40))
}

// 带 cookie → 200，正常返回
{
  let body = ''
  const res = {
    statusCode: 200,
    writeHead: (code) => { res.statusCode = code },
    end: (s) => { if (s) body += s }
  }
  routes['/fish-house/state'].handler({ url: '/fish-house/state', headers: { cookie: 'dsh=ok' } }, res)
  check('带了凭证 → 200', res.statusCode === 200, 'statusCode=' + res.statusCode)
  let hasState = false
  try { hasState = !!JSON.parse(body).state } catch {}
  check('返回了正常数据', hasState)
}

// 所有 7 个路由都做了准入检查
{
  const all = ['state', 'assets', 'coins', 'kid-tier', 'heroes', 'wardrobe', 'outfits'].every((name) => routes['/fish-house/' + name])
  check('7 个路由都注册了', all)
  check('全部被拒', ['state', 'assets', 'coins', 'kid-tier', 'heroes', 'wardrobe', 'outfits'].every((name) => {
    const res = { statusCode: 200, writeHead: () => {}, end: () => {} }
    routes['/fish-house/' + name].handler({ url: '/fish-house/' + name, headers: {} }, res)
    return res.statusCode === 401
  }))
}

if (existsSync(FILE)) rmSync(FILE)
console.log(ok ? '\n路由准入测试通过' : '\n路由准入测试失败')
process.exit(ok ? 0 : 1)
