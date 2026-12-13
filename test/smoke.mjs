process.env.DSH_HOME = 'D:/dsh-work/.fish-house-test'

const { apply } = await import('../index.js')

const cmds = {}
const registered = []
const handlers = {}
const offs = []

const fakeAgent = {
  ctx: { on: (name, fn) => { handlers[name] = fn; return () => {} } }
}

const ctx = {
  commands: { register: (d) => { cmds[d.name] = d } },
  on: (name, fn) => { offs.push({ name, fn }); return () => {} },
  effect: (fn) => { fn(); return () => {} },
  agents: { list: () => [fakeAgent] },
  get: () => undefined,
  inject: (deps, fn) => {
    fn({
      effect: (f) => f(),
      webServer: { register: (route) => { registered.push(route); return () => {} } }
    })
  }
}

apply(ctx, {})
console.log('命令:', Object.keys(cmds).join(', '))
console.log('HTTP 路由:', registered.map((r) => r.path).join(', ') || '(无)')
console.log('agent 监听:', Object.keys(handlers).join(', '))

if (registered[0]) {
  let captured = ''
  registered[0].handler({}, { writeHead: () => {}, end: (s) => { captured = s } })
  const payload = JSON.parse(captured)
  console.log('路由返回档位:', payload.tierName, '| 物品数:', payload.items.length)
}
