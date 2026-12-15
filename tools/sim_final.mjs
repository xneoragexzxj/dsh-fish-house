// 最终定标：B（战斗力→掉率）+ C（生命力→每次外出战斗次数）
// 规则：
//  - 每次外出战斗次数 = 2-3 + floor(生命力上限 / 300)
//  - 战斗力 → 受伤率 p = clamp(0.05 + 0.35*(D/战斗力 - 1), 0.03, 0.9)
//  - 防御力 → 减伤 1 - 防御/(防御+D)
//  - 生命力上限 → 血量池；每分钟消耗/恢复 10% 上限
//  - 每场战斗：成长 +1（职业权重）；掉碎片概率 = BASE * clamp(战斗力/D, 0.5, 1.5)
const rand = (a, b) => a + Math.random() * (b - a)
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const KIDS = [
  { id: 'warrior', name: '畅畅', p: 12, d: 12, v: 100, w: [0.2, 0.45, 0.35] },
  { id: 'mage', name: '雯雯', p: 15, d: 5, v: 100, w: [0.6, 0.1, 0.3] },
  { id: 'ranger', name: '湘湘', p: 11, d: 8, v: 100, w: [0.35, 0.3, 0.35] }
]
const powHurt = (D, power) => clamp(0.05 + 0.35 * (D / power - 1), 0.03, 0.9)
const dmgFactor = (def, D) => 1 - def / (def + D)

function simKid(kid, D, minutes) {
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
        if (Math.random() < powHurt(D, power)) hp -= D * rand(0.3, 1) * dmgFactor(def, D)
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

const TIER_MIN = (48 / 2) * 60
const N = 40
let D = Array.from({ length: 21 }, (_, t) => (t === 0 ? 0 : 14))

// 迭代难度表：D(t) = 中等用户(2x)进入第 t 档时的三只平均战斗力
for (let iter = 0; iter < 16; iter += 1) {
  const acc = Array.from({ length: 21 }, () => ({ power: 0, def: 0, hp: 0, fights: 0 }))
  for (let run = 0; run < N; run += 1) {
    const kids = KIDS.map((k) => ({ ...k }))
    for (let tier = 1; tier <= 20; tier += 1) {
      for (let i = 0; i < 3; i += 1) {
        acc[tier].power += kids[i].p / 3 / N
        acc[tier].def += kids[i].d / 3 / N
        acc[tier].hp += kids[i].v / 3 / N
        const r = simKid(kids[i], D[tier], TIER_MIN)
        acc[tier].fights += r.fights / 3 / N
        kids[i] = { ...kids[i], p: r.power, d: r.def, v: r.maxHp }
      }
    }
  }
  const nd = Array.from({ length: 21 }, (_, t) => (t === 0 ? 0 : acc[t].power))
  const changed = nd.some((v, i) => i > 0 && Math.abs(v - D[i]) > 0.5)
  D = nd
  if (!changed) break
}

console.log('=== 难度表 D(t)（2x 中等用户）===')
for (const t of [1, 2, 3, 5, 10, 15, 20]) console.log(`  第 ${t} 档：D = ${D[t].toFixed(0)}`)
console.log('D_JSON=' + JSON.stringify(D.slice(1).map((v) => Math.round(v))))

// 三职业逐档数值 + 战斗场数
console.log('\n=== 三职业逐档（2x 每档 24h）===')
const perKid = {}
for (const k of KIDS) {
  const Nk = 200
  const acc = Array.from({ length: 21 }, () => ({ p: 0, d: 0, v: 0, fights: 0, mult: 0 }))
  for (let run = 0; run < Nk; run += 1) {
    let kid = { ...k }
    for (let tier = 1; tier <= 20; tier += 1) {
      const startP = kid.p
      acc[tier].p += startP / Nk
      acc[tier].d += kid.d / Nk
      acc[tier].v += kid.v / Nk
      acc[tier].mult += clamp(startP / D[tier], 0.5, 1.5) / Nk
      const r = simKid(kid, D[tier], TIER_MIN)
      acc[tier].fights += r.fights / Nk
      kid = { ...kid, p: r.power, d: r.def, v: r.maxHp }
    }
  }
  perKid[k.id] = acc
}

for (const tier of [1, 5, 10, 15, 20]) {
  console.log(`-- 第 ${tier} 档 D=${D[tier].toFixed(0)}`)
  for (const k of KIDS) {
    const a = perKid[k.id][tier]
    console.log(
      `  ${k.name}: 战斗力=${a.p.toFixed(0)}(${(a.p / D[tier]).toFixed(2)}×D) 防御力=${a.d.toFixed(0)}` +
        ` 生命力=${a.v.toFixed(0)} 每档战斗=${a.fights.toFixed(0)}场 受伤率=${(powHurt(D[tier], a.p) * 100).toFixed(0)}%`
    )
  }
}

console.log('\n=== 掉率定标（每档 21 碎片 = 70%）===')
const drops = []
for (const tier of [1, 5, 10, 15, 20]) {
  let weighted = 0
  let fights = 0
  for (const k of KIDS) {
    weighted += perKid[k.id][tier].fights * perKid[k.id][tier].mult
    fights += perKid[k.id][tier].fights
  }
  console.log(
    `第 ${tier} 档：三只合计 ${fights.toFixed(0)} 场（战斗力加权 ${weighted.toFixed(0)}）→ 基础掉率 ${((21 / weighted) * 100).toFixed(2)}%`
  )
}
for (let tier = 1; tier <= 20; tier += 1) {
  let weighted = 0
  for (const k of KIDS) weighted += perKid[k.id][tier].fights * perKid[k.id][tier].mult
  drops.push(Number(((21 / weighted) * 100).toFixed(2)))
}
console.log('DROP_JSON=' + JSON.stringify(drops))
