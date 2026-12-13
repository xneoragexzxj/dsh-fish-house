import { rmSync, existsSync, readFileSync, writeFileSync } from 'node:fs'

const DIR = 'D:/dsh-work/.fish-house-test/fish-home'
const FILE = `${DIR}/state.json`
process.env.DSH_HOME = 'D:/dsh-work/.fish-house-test'

if (existsSync(FILE)) rmSync(FILE)

const { apply } = await import('../index.js')
const cmds = {}
const ctx = {
  commands: { register: (d) => { cmds[d.name] = d } },
  on: () => () => {},
  effect: (fn) => { fn(); return () => {} },
  agents: { list: () => [] },
  get: () => undefined,
  inject: (deps, fn) => fn({
    effect: (f) => { f(); return () => {} },
    webServer: { register: () => () => {} }
  })
}
apply(ctx, {})
cmds['fish-home'].handler({}) // 初始化

// 模拟「DSH 关了 10 分钟」
const state = JSON.parse(readFileSync(FILE, 'utf8'))
state.lastSettledAt = Date.now() - 10 * 60 * 1000
writeFileSync(FILE, JSON.stringify(state, null, 2))

const out = cmds['fish-home'].handler({}).text
console.log('=== 关掉 10 分钟后重新打开 ===')
console.log(out.split('\n').slice(0, 6).join('\n'))
const probe = JSON.parse(readFileSync(`${DIR}/boot.json`, 'utf8'))
console.log('')
console.log('探针:', probe.build)
