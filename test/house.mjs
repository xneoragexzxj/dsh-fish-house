process.env.DSH_HOME = 'D:/dsh-work/.fish-house-test'

const { apply } = await import('../index.js')

const routes = {}
const ctx = {
  commands: { register: () => {} },
  on: () => () => {},
  effect: (fn) => { fn(); return () => {} },
  agents: { list: () => [] },
  get: () => undefined,
  inject: (deps, fn) => {
    fn({
      effect: (f) => f(),
      webServer: { register: (route) => { routes[route.path] = route; return () => {} } }
    })
  }
}

apply(ctx, {})

for (const t of [1, 12, 13]) {
  let body = ''
  routes['/fish-house/assets'].handler(
    { url: '/fish-house/assets?tier=' + t },
    { writeHead: () => {}, end: (s) => { body = s } }
  )
  const p = JSON.parse(body)
  const keys = Object.keys(p.tierAssets || {})
  console.log('tier ' + t + ' | 档位素材: ' + keys.join(','))
  console.log('       | 有 house: ' + (keys.includes('house') ? 'YES' : 'NO'))
}

let st = ''
routes['/fish-house/state'].handler({ url: '/fish-house/state' }, { writeHead: () => {}, end: (s) => { st = s } })
const sd = JSON.parse(st)
console.log('state 路由 tierHouse: ' + JSON.stringify(sd.tierHouse ?? '(无此字段)'))
