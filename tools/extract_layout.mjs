// 从 client.js 抽出 LAYOUT 常量 → data/layout.json（单一数据源）
// 用法：node tools/extract_layout.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')

const src = readFileSync(join(ROOT, 'client.js'), 'utf8')
const start = src.indexOf('const LAYOUT = {')
if (start < 0) throw new Error('LAYOUT 起点没找到')

let depth = 0
let end = -1
for (let i = src.indexOf('{', start); i < src.length; i += 1) {
  if (src[i] === '{') depth += 1
  else if (src[i] === '}') {
    depth -= 1
    if (depth === 0) { end = i + 1; break }
  }
}
if (end < 0) throw new Error('LAYOUT 终点没找到')

const literal = src.slice(src.indexOf('{', start), end)
const layout = new Function('return ' + literal)()

const rows = {}
for (const tier of Object.keys(layout).map(Number).sort((a, b) => a - b)) {
  rows[tier] = layout[tier]
}

writeFileSync(join(ROOT, 'data', 'layout.json'), JSON.stringify(rows, null, 2) + '\n', 'utf8')
console.log('wrote data/layout.json，档位：', Object.keys(rows).join(','))
