// 战斗难度 / 成长 / 掉率 定标模拟（2026-12-15）
// 规则：
//  - 综合战力 S = 战斗力 + 防御力 + 生命力上限
//  - 每档有难度 D(t)；受伤概率 p = clamp(P_BASE + K * (D/S - 1), P_MIN, P_MAX)
//  - 每场战斗：按 p 判定受伤（扣上限 1/3~100%），并随机一项数值 +1（无上限）
//  - 一次外出 = 生命(上限的 10%/分钟) 耗到 1；每次外出计划 2-3 场战斗
//  - 休息 = 每分钟回上限 10%
const rand = (a, b) => a + Math.random() * (b - a)
const P_BASE = 0.05
const K = 0.35
const P_MIN = 0.03
const P_MAX = 0.9

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const pHurt = (D, S) => clamp(P_BASE + K * (D / S - 1), P_MIN, P_MAX)

const KIDS0 = [
  { id: 'warrior', power: 12, defense: 12, vitality: 100 },
  { id: 'mage', power: 15, defense: 5, vitality: 100 },
  { id: 'ranger', power: 11, defense: 8, vitality: 100 }
]

// 模拟一只小朋友在一档时间内（minutes）的经历
function simKid(kid, D, minutes) {
  let { power, defense } = kid
  let maxHp = kid.vitality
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
    const n = 2 + Math.floor(Math.random() * 2)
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
        const S = power + defense + maxHp
        if (Math.random() < pHurt(D, S)) hp -= maxHp * rand(1 / 3, 1)
        const roll = Math.floor(Math.random() * 3)
        if (roll === 0) power += 1
        else if (roll === 1) defense += 1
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
  return { power, defense, vitality: maxHp, fights }
}

// 1) 反复迭代难度表：D(t) = 中等玩家(2x)进入第 t 档时的平均综合战力
const N = 60
const mult = 2.0
const tierMin = (48 / mult) * 60 // 1440 分钟

let D = Array.from({ length: 21 }, (_, t) => (t === 0 ? 0 : 124 + 171 * (t - 1)))
let mediumResult = null

for (let iter = 0; iter < 12; iter += 1) {
  const Ssum = Array.from({ length: 21 }, () => 0)
  const Fsum = Array.from({ length: 21 }, () => 0)
  for (let run = 0; run < N; run += 1) {
    const kids = KIDS0.map((k) => ({ ...k }))
    for (let tier = 1; tier <= 20; tier += 1) {
      // 进入这一档时的平均战力
      const S = (kids[0].power + kids[0].defense + kids[0].vitality +
        kids[1].power + kids[1].defense + kids[1].vitality +
        kids[2].power + kids[2].defense + kids[2].vitality) / 3
      Ssum[tier] += S
      for (let i = 0; i < 3; i += 1) {
        const r = simKid(kids[i], D[tier], tierMin)
        kids[i] = { id: kids[i].id, power: r.power, defense: r.defense, vitality: r.vitality }
        if (i === 0) Fsum[tier] += r.fights
      }
    }
  }
  const newD = Array.from({ length: 21 }, (_, t) => (t === 0 ? 0 : Ssum[t] / N))
  mediumResult = { D: newD, fightsPerKid: Fsum.map((v) => v / N) }
  D = newD.map((v) => Math.round(v))
}
// 上面 Fsum 只算了第一只（warrior）的战斗场数，用作每只参考

console.log('=== 中等用户(2x) 难度表（每档进入时的综合战力 S）===')
for (const t of [1, 2, 3, 5, 10, 15, 20]) {
  console.log(`  第 ${t} 档：D = ${D[t]}，每只每档约 ${mediumResult.fightsPerKid[t].toFixed(0)} 场战斗`)
}

// 2) 掉率：一档 3 只 × 每只战斗场数 → 21 碎片
const f1 = mediumResult.fightsPerKid[1]
console.log('')
console.log(`第 1 档：每只 ${f1.toFixed(0)} 场 → 三只合计 ${(f1 * 3).toFixed(0)} 场 → 21 碎片需每场掉率 ${(21 / (f1 * 3) * 100).toFixed(1)}%`)

// 3) 快玩家（3x / 6x）：难度不变，看他们会不会受伤率飙升
for (const m of [3.0, 6.0]) {
  console.log(`\n=== 快玩家 ${m}x（每档 ${(48 / m).toFixed(1)} 小时）===`)
  let maxTierP = []
  const kids = KIDS0.map((k) => ({ ...k }))
  for (let tier = 1; tier <= 20; tier += 1) {
    const S = (kids[0].power + kids[0].defense + kids[0].vitality +
      kids[1].power + kids[1].defense + kids[1].vitality +
      kids[2].power + kids[2].defense + kids[2].vitality) / 3
    maxTierP.push({ tier, p: pHurt(D[tier], S), S: Math.round(S), D: D[tier] })
    for (let i = 0; i < 3; i += 1) {
      const r = simKid(kids[i], D[tier], (48 / m) * 60)
      kids[i] = { id: kids[i].id, power: r.power, defense: r.defense, vitality: r.vitality }
    }
  }
  for (const x of maxTierP) {
    if ([1, 2, 3, 5, 10, 15, 20].includes(x.tier)) {
      console.log(`  第 ${x.tier} 档：S=${x.S} vs D=${x.D} → 进入时受伤率 ${(x.p * 100).toFixed(0)}%`)
    }
  }
}
