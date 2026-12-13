// 真渲染测试：用假的 React hooks 把房间面板跑一遍。
// 目的：捕获「渲染时才炸」的错误（比如引用了不存在的变量导致整个面板消失）。
const captured = []

globalThis.window = {
  __ModuleLoader__: { load(def) { captured.push(def) } }
}

// 假的定时器 / fetch，避免测试时真的调度和请求
globalThis.setTimeout = () => 0
globalThis.clearTimeout = () => {}
globalThis.setInterval = () => 0
globalThis.clearInterval = () => {}
globalThis.fetch = () => Promise.resolve({ json: async () => ({}), ok: true })

const fakeReact = {
  createElement: (type, props, ...children) => ({ type, props, children }),
  useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
  useEffect: (fn) => {
    // 真的执行一次，才能暴露 effect 里的引用错误
    fn()
  },
  useRef: (init) => ({ current: init }),
  useMemo: (fn) => fn(),
  useCallback: (fn) => fn,
  Fragment: 'Fragment'
}

await import('../client.js')
const def = captured[0]
const mod = def.factory(() => fakeReact)

let component = null
const ctx = {
  slots: {
    inject: (name, fn) => fn(),
    register: (opts, comp) => {
      if (comp) component = comp
      return () => {}
    }
  },
  on: () => () => {},
  inject: (deps, fn) => {
    fn({
      get: () => ({ register: () => () => {} }),
      effect: (f) => f(),
      slots: ctx.slots
    })
  },
  get: () => undefined
}

mod.apply(ctx)

if (!component) throw new Error('没拿到房间组件')

// 每件家具的名字按 tiers.json 的顺序占位
const items = ['货架', '床', '取暖', '水', '装饰', '工具'].map((name) => ({ name }))
const data = {
  state: { tier: 20, itemIndex: 2, itemProgress: 0.4, pool: 60, coins: 12000, capped: false },
  tierName: '星际宫殿',
  tierDesc: '测试用描述',
  items,
  totalTiers: 20,
  itemsPerTier: 6,
  config: { poolMax: 100, maxMultiplier: 6, poolPerTurn: 20, secondsPerItem: 180 },
  tierHouse: '测试房子描述'
}

const tree = component({ data })
if (!tree) throw new Error('组件返回空')

// 深层遍历一遍，确保没有 undefined 的节点类型
let nodes = 0
const walk = (node) => {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) {
    for (const n of node) walk(n)
    return
  }
  if (!node.type) throw new Error('出现了没有 type 的节点')
  nodes += 1
  // 函数组件也要真的调用一次，才能覆盖它内部的 effect
  if (typeof node.type === 'function') {
    walk(node.type(node.props || {}))
    return
  }
  for (const c of node.children || []) walk(c)
}
walk(tree)

console.log('渲染通过，节点数：', nodes)
console.log('顶层类型：', tree.type, '| style keys:', Object.keys(tree.props?.style || {}).length)
