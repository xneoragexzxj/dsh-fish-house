// 用 data/layout.json 生成 client.js 的 LAYOUT 常量。
// 用法：
//   node tools/apply_layout.mjs          只看有没有漂移
//   node tools/apply_layout.mjs --write  写回 client.js
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')
const CLIENT = join(ROOT, 'client.js')

const layout = JSON.parse(readFileSync(join(ROOT, 'data', 'layout.json'), 'utf8'))

const num = (v) => (Number.isInteger(v) ? String(v) : Number(v).toFixed(2))

function renderBlock() {
  const tiers = Object.keys(layout).sort((a, b) => Number(a) - Number(b))
  const body = tiers
    .map((tier) => {
      const slots = Object.entries(layout[tier]).map(
        ([key, v]) => `        ${key}: [${num(v[0])}, ${num(v[1])}, ${num(v[2])}]`
      )
      return `      ${tier}: {\n${slots.join(',\n')}\n      }`
    })
    .join(',\n')
  return `    const LAYOUT = {\n${body}\n    }`
}

function findBlock(src) {
  const start = src.indexOf('    const LAYOUT = {')
  if (start < 0) throw new Error('client.js 里没找到 LAYOUT')
  let depth = 0
  for (let i = src.indexOf('{', start); i < src.length; i += 1) {
    if (src[i] === '{') depth += 1
    else if (src[i] === '}') {
      depth -= 1
      if (depth === 0) return { start, end: i + 1, text: src.slice(start, i + 1) }
    }
  }
  throw new Error('LAYOUT 括号没闭合')
}

function sameLayout(a, b) {
  const ka = Object.keys(a).sort()
  const kb = Object.keys(b).sort()
  if (ka.join() !== kb.join()) return false
  for (const tier of ka) {
    const sa = a[tier]
    const sb = b[tier]
    if (!sb) return false
    const sk = Object.keys(sa)
    if (sk.join() !== Object.keys(sb).join()) return false
    for (const key of sk) {
      const va = sa[key]
      const vb = sb[key]
      for (let i = 0; i < 3; i += 1) if (Number(va[i]) !== Number(vb[i])) return false
    }
  }
  return true
}

const src = readFileSync(CLIENT, 'utf8')
const block = findBlock(src)
const current = new Function('return ' + block.text.slice(block.text.indexOf('{')))()
const wanted = renderBlock()

if (sameLayout(current, layout)) {
  console.log('client.js 的 LAYOUT 和 data/layout.json 一致（数值层面）。')
} else {
  console.log('⚠️  client.js 的 LAYOUT 和 data/layout.json 不一致：')
  for (const tier of Object.keys(layout)) {
    const a = current[tier] || {}
    const b = layout[tier]
    for (const key of Object.keys(b)) {
      const va = (a[key] || []).map(Number)
      const vb = b[key]
      if (va.join() !== vb.join()) {
        console.log(`  t${tier}.${key}: client=${JSON.stringify(a[key])} layout.json=${JSON.stringify(vb)}`)
      }
    }
  }
}

if (process.argv.includes('--write')) {
  if (block.text === wanted) {
    console.log('文本已是目标形态，无需写入。')
  } else {
    writeFileSync(CLIENT, src.slice(0, block.start) + wanted + src.slice(block.end), 'utf8')
    console.log('已写回 client.js 的 LAYOUT。')
  }
}
