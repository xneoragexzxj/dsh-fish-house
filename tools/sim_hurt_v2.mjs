// 检查「受伤率提高」后的影响：用当前难度表跑 2x 中等用户，看每档战斗场数 & 需要的掉率
// 新公式：p = clamp(0.12 + 0.35*(D/战力 - 1), 0.10, 0.9)
const rand = (a, b) => a + Math.random() * (b - a)
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const D = [13, 81, 150, 220, 304, 399, 495, 595, 709, 830, 958, 1096, 1249, 1409, 1583, 1767, 1965, 2180, 2408, 2651]
const KIDS = [
  { id: 'warrior', name: '畅畅', p: 12, d: 12, v: 100, w: [0.2, 0.45, 0.35] },
  { id: 'mage', name: '雯雯', p: 15, d: 5, v: 100, w: [0.6, 0.1, 0.3] },
  { id: 'ranger', name: '湘湘', p: 11, d: 8, v: 100, w: [0.35, 0.3, 0.35] }
]
const pHurt = (d, power) => clamp(0.12 + 0.35 * (d / power - 1), 0.10, 0.9)
const dmgFactor = (def, d) => 1 - def / (def + d)

function simKid(kid, d, minutes) {
  let power = kid.p
  let def = kid.d
  let maxHp = kid.v
  let hp = maxHp
  let t = 0
  let fights = 0
  let state = 'adv'
  let advStart = 0
  let offs = []
  let idx = 0
  const startAdv = () => {
    state = 'adv'
    advStart = t
    const n = 2 + Math.floor(Math.random() * 2) + Math.floor(maxHp / 300)
    offs = []
    for (let i = 0; i < n; i += 1) offs.push(rand(0.5, 9.5))
    offs.sort((a, b) => a - b)
    idx = 0
  }
  startAdv()
  while (t < minutes) {
    t += 1
    if (state === 'adv') {
      hp -= maxHp * 0.1
      while (idx < offs.length && t - advStart >= offs[idx]) {
        idx += 1
        fights += 1
        if (Math.random() < pHurt(d, power)) hp -= maxHp * rand(0.2, 0.5) * dmgFactor(def, d)
        const r = Math.random()
        const w = kid.w
        if (r < w[0]) power += 1
        else if (r < w[0] + w[1]) def += 1
        else maxHp += 1
      }
      if (hp <= 1) {
        hp = 1
        state = 'rest'
      }
    } else {
      hp = Math.min(maxHp, hp + maxHp * 0.1)
      if (hp >= maxHp) startAdv()
    }
  }
  return { power, def, maxHp, fights }
}

const TIER_MIN = 1440
const N = 60
const acc = Array.from({ length: 21 }, () => Array.from({ length: 3 }, () => ({ p: 0, fights: 0, mult: 0 })))
for (let run = 0; run < N; run += 1) {
  const kids = KIDS.map((k) => ({ ...k }))
  for (let tier = 1; tier <= 20; tier += 1) {
    for (let i = 0; i < 3; i += 1) {
      const d = D[tier - 1]
      acc[tier][i].p += kids[i].p / N
      acc[tier][i].mult += clamp(kids[i].p / d, 0.5, 1.5) / N
      const r = simKid(kids[i], d, TIER_MIN)
      acc[tier][i].fights += r.fights / N
      kids[i] = { ...kids[i], p: r.power, d: r.def, v: r.maxHp }
    }
  }
}

console.log('档 | D | 畅畅战/伤率 | 雯雯战/伤率 | 湘湘战/伤率 | 三只合计场 | 需要基础掉率(210片) | 旧掉率 | 倍数')
const OLD = [0.389, 0.39, 0.39, 0.323, 0.28, 0.281, 0.268, 0.238, 0.221, 0.207, 0.195, 0.176, 0.168, 0.154, 0.145, 0.135, 0.125, 0.117, 0.11, 0.102]
for (let tier = 1; tier <= 20; tier += 1) {
  const d = D[tier - 1]
  const cells = []
  let weighted = 0
  let fights = 0
  for (let i = 0; i < 3; i += 1) {
    const a = acc[tier][i]
    cells.push(`${a.fights.toFixed(0)}/${(pHurt(d, a.p) * 100).toFixed(0)}%/(p=${a.p.toFixed(0)})`)
    weighted += a.fights * a.mult
    fights += a.fights
  }
  const need = 210 / weighted
  console.log(
    `${tier} | ${d} | ${cells.join(' | ')} | ${fights.toFixed(0)} | ${(need * 100).toFixed(1)}% | ${(OLD[tier - 1] * 100).toFixed(1)}% | ${(need / OLD[tier - 1]).toFixed(2)}x`
  )
}
