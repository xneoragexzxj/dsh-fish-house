// 终极物品掉率定标：重度用户（6x）完成 20 档后，每件拿 ~65%（100 片制）
// 用当前正式规则（受伤率 12%/10%、扣血 20~50% 满血、成长权重、生命力→战斗次数）
const rand = (a, b) => a + Math.random() * (b - a)
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const D = [13, 81, 150, 220, 304, 399, 495, 595, 709, 830, 958, 1096, 1249, 1409, 1583, 1767, 1965, 2180, 2408, 2651]
const KIDS = [
  { id: 'warrior', name: '畅畅', p: 12, d: 12, v: 100, w: [0.2, 0.45, 0.35] },
  { id: 'mage', name: '雯雯', p: 15, d: 5, v: 100, w: [0.6, 0.1, 0.3] },
  { id: 'ranger', name: '湘湘', p: 11, d: 8, v: 100, w: [0.35, 0.3, 0.35] }
]
const pHurt = (d, power) => clamp(0.12 + 0.35 * (d / power - 1), 0.1, 0.9)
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

for (const mult of [4, 5, 6]) {
  const N = 40
  let totalFights = 0
  for (let run = 0; run < N; run += 1) {
    const kids = KIDS.map((k) => ({ ...k }))
    for (let tier = 1; tier <= 20; tier += 1) {
      for (let i = 0; i < 3; i += 1) {
        const r = simKid(kids[i], D[tier - 1], (48 / mult) * 60)
        totalFights += r.fights / N
        kids[i] = { ...kids[i], p: r.power, d: r.def, v: r.maxHp }
      }
    }
  }
  const target = 260 // 4 件 × 65 片
  console.log(
    `倍率 ${mult}x → 20 档三只合计 ~${totalFights.toFixed(0)} 场战斗 → 每场掉终极碎片概率 ` +
      `${((target / totalFights) * 100).toFixed(2)}%（拿到 ~${target / 4} 片/件）`
  )
}
