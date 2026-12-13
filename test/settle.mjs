import { rmSync, existsSync, readFileSync, writeFileSync } from 'node:fs'

const seconds = Number(process.argv[2] ?? 60)
const FILE = 'D:/dsh-work/.fish-house-test/fish-home/state.json'
process.env.DSH_HOME = 'D:/dsh-work/.fish-house-test'

// 每次都从第 1 档干净开局
if (existsSync(FILE)) rmSync(FILE)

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
cmds['fish-home'].handler({}) // 第一次访问会初始化存档

const state = JSON.parse(readFileSync(FILE, 'utf8'))
state.lastSettledAt = Date.now() - seconds * 1000
writeFileSync(FILE, JSON.stringify(state, null, 2))

const out = cmds['fish-home'].handler({}).text
console.log(`=== 模拟挂机 ${seconds} 秒 ===`)
console.log(out)
