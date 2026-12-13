// 用假的浏览器模块加载器验证 client.js 能被解析、factory 能执行、注册能走通
let captured = null
globalThis.window = {
  __ModuleLoader__: {
    load(def) {
      captured = def
    }
  }
}

await import('../client.js')

if (!captured) throw new Error('client.js 没有调用 __ModuleLoader__.load')
console.log('bundle id:', captured.id)

const fakeReact = {
  createElement: () => null,
  useState: () => [null, () => {}],
  useEffect: () => {}
}

const mod = captured.factory(() => fakeReact)
console.log('factory 返回:', Object.keys(mod).join(', '))
console.log('inject:', mod.inject)

const registered = []
const slotCtx = {
  slots: {
    inject: (name, fn) => {
      fn()
    },
    register: (opts) => {
      registered.push(opts)
      return () => {}
    }
  }
}

let tabRegistered = null
let injectedDeps = null

const ctx = {
  ...slotCtx,
  inject: (deps, fn) => {
    injectedDeps = deps
    fn({
      get: (name) => (name === 'sidebarRightTabs' ? { register: (opts) => { tabRegistered = opts; return () => {} } } : undefined),
      effect: (f) => f(),
      slots: slotCtx.slots
    })
  }
}

mod.apply(ctx)
console.log('inject 请求的依赖:', injectedDeps)
console.log('slot 注册:', JSON.stringify(registered))
console.log('tab 注册:', tabRegistered ? JSON.stringify({ id: tabRegistered.id, kind: tabRegistered.kind, guide: tabRegistered.guide?.length }) : '(未注册)')
