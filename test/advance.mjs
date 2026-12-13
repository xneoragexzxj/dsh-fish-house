import { readFileSync, writeFileSync } from 'node:fs'

const FILE = 'D:/dsh-work/.fish-house-test/fish-home/state.json'
process.env.DSH_HOME = 'D:/dsh-work/.fish-house-test'

const { apply } = await import('../index.js')
const cmds = {}
apply({
  commands: { register: (d) => { cmds[d.name] = d } },
  on: () => () => {},
  effect: (fn) => { fn(); return () => {} },
  agents: { list: () => [] },
  get: () => undefined,
  inject: (deps, fn) => fn({
    effect: (f) => { f(); return () => {} },
    webServer: { register: () => () => {} }
  })
}, {})

// 第一次访问会建好存档
cmds['fish-home'].handler({})

// 把「上次结算时间」往前拨 60 秒，模拟已经挂机 1 分钟
const state = JSON.parse(readFileSync(FILE, 'utf8'))
state.lastSettledAt = Date.now() - 60_000
writeFileSync(FILE, JSON.stringify(state, null, 2))

console.log('--- 模拟挂机 60 秒后 ---')
console.log(cmds['fish-home'].handler({}).text)
console.log('')
console.log('--- 升级状态 ---')
console.log(cmds['fish-upgrade'].handler({ rawInput: '' }).text)
