// B 方案定标：三项分项作用 + 三职业成长权重
// 规则：
//  - 战斗力 → 受伤概率：p = clamp(0.05 + 0.35*(D/战斗力 - 1), 0.03, 0.9)
//  - 防御力 → 减伤：受伤扣血 = D * rand(0.3,1) * (1 - 防御/(防御+D))
//  - 生命力上限 → 血量池；自然消耗 = 上限的 10%/分钟；休息 = 上限的 10%/分钟
//  - 每次外出计划 2-3 场战斗；每场成长 +1（按职业权重抽一项）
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
        if (Math.random() < powHurt(D, power)) {
          hp -= D * rand(0.3, 1) * dmgFactor(def, D)
        }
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

// 2x 中等用户：一档 24 小时 = 1440 分钟
const TIER_MIN = (48 / 2) * 60
const N = 40
// 初始难度猜测：用战斗力均值
let D = Array.from({ length: 21 }, (_, t) => (t === 0 ? 0 : 13))

function runMedium(Dtable) {
  const perTier = Array.from({ length: 21 }, () => ({ power: 0, def: 0, hp: 0, fights: 0 }))
  for (let run = 0; run < N; run += 1) {
    const kids = KIDS.map((k) => ({ ...k }))
    for (let tier = 1; tier <= 20; tier += 1) {
      for (let i = 0; i < 3; i += 1) {
        perTier[tier].power += kids[i].p / 3 / N
        perTier[tier].def += kids[i].d / 3 / N
        perTier[tier].hp += kids[i].v / 3 / N
        const r = simKid(kids[i], Dtable[tier], TIER_MIN)
        perTier[tier].fights += r.fights / 3 / N
        kids[i] = { ...kids[i], p: r.power, d: r.def, v: r.maxHp }
      }
    }
  }
  return perTier
}

// 迭代：D(t) = 中等用户进入该档时的三只战斗力平均值
let med
for (let iter = 0; iter < 15; iter += 1) {
  med = runMedium(D)
  const nd = Array.from({ length: 21 }, (_, t) => (t === 0 ? 0 : med[t].power))
  const changed = nd.some((v, i) => i > 0 && Math.abs(v - D[i]) > 0.5)
  D = nd
  if (!changed) break
}

console.log('=== 中等用户(2x) 各档：D、三只平均数值、平均每只战斗场数 ===')
for (const t of [1, 2, 3, 5, 10, 15, 20]) {
  console.log(
    `第 ${t} 档：D=${D[t].toFixed(0)}  战斗力=${med[t].power.toFixed(0)} 防御力=${med[t].def.toFixed(0)} 生命力=${med[t].hp.toFixed(0)}` +
      `  每只战斗=${med[t].fights.toFixed(0)} 场`
  )
}

// 三职业各自的数值与受伤率（进档时）
console.log('\n=== 进档时三只的数值（期望）与受伤率 ===')
for (const tier of [1, 5, 10, 15, 20]) {
  console.log(`-- 第 ${tier} 档  D=${D[tier].toFixed(0)}`)
  for (const k of KIDS) {
    const growth = 180 * (tier - 1)
    const p = k.p + k.w[0] * growth
    const d = k.d + k.w[1] * growth
    const v = k.v + k.w[2] * growth
    const ph = powHurt(D[tier], p)
    console.log(
      `   ${k.name}: 战斗力=${p.toFixed(0)} 防御力=${d.toFixed(0)} 生命力=${v.toFixed(0)}` +
        ` 受伤率=${(ph * 100).toFixed(0)}% 减伤=${(100 * k.w[1] * growth > 0 ? (100 * (1 - dmgFactor(d, D[tier]))).toFixed(0) : 0)}%`
    )
  }
}

// 掉率：三只合计战斗场数 → 21 碎片
const f = med[1].fights
console.log(`\n第 1 档三只合计战斗 ${(f * 3).toFixed(0)} 场 → 21 碎片需掉率 ${((21 / (f * 3)) * 100).toFixed(1)}%`)
