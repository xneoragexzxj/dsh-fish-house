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

for (const t of [1, 5, 12]) {
  let body = ''
  routes['/fish-house/assets'].handler(
    { url: '/fish-house/assets?tier=' + t },
    { writeHead: () => {}, end: (s) => { body = s } }
  )
  const p = JSON.parse(body)
  console.log('tier', t, '| 档位素材:', Object.keys(p.tierAssets || {}).join(','))
  console.log('        | 顾客:', Object.keys(p.shared?.customers || {}).join(','))
  console.log('        | 角色:', Object.keys(p.shared?.hero || {}).join(','))
}
