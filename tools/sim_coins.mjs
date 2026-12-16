// 算「到 20 档」时累计能赚多少金币（顾客收入模型，确定性期望）
// 顾客：每 185s / 倍率 来一位；金额 = (2+rand0..2 平均3) × 档位pay × 10%大单翻倍 → 期望 3.3×pay
// 顾客门槛是累计金币解锁
const UNLOCKS = [
  { at: 0, key: 'bakery' }, { at: 0, key: 'mail' }, { at: 0, key: 'collector' },
  { at: 200, key: 'dessert' }, { at: 500, key: 'florist' }, { at: 1000, key: 'bookworm' },
  { at: 3000, key: 'alien' }, { at: 5000, key: 'cthulhu' }, { at: 15000, key: 'cyborg' },
  { at: 45000, key: 'hologram' }, { at: 75000, key: 'traveler' }
]
const PAY = { bakery: 1, mail: 1, collector: 1.5, dessert: 1.2, florist: 1.2, bookworm: 1.5, alien: 1.5, cthulhu: 2, cyborg: 2, hologram: 2.5, traveler: 4 }
const THRESH = [200, 500, 1000, 3000, 5000, 15000, 45000, 75000]

function sim(mult) {
  const totalSec = (960 * 3600) / mult // 20 档 × 48h ÷ 倍率
  const dt = 185 / mult
  let coins = 0
  let t = 0
  let visits = 0
  const ms = {}
  while (t < totalSec) {
    const pool = UNLOCKS.filter((c) => coins >= c.at)
    const avgPay = pool.reduce((s, c) => s + PAY[c.key], 0) / pool.length
    coins += 3.3 * avgPay
    visits += 1
    t += dt
    for (const th of THRESH) if (ms[th] === undefined && coins >= th) ms[th] = t / 3600
  }
  return { coins: Math.round(coins), visits, hours: totalSec / 3600, ms }
}

for (const m of [1, 1.5, 2, 3, 4, 5, 6]) {
  const r = sim(m)
  console.log(`倍率 ${m}x → 到 20 档约 ${r.hours.toFixed(0)} 小时, 顾客 ${r.visits} 位 → 累计 ${r.coins} 金`)
}
console.log('')
// 详细：6x 各门槛达成时间
for (const m of [2, 6]) {
  const r = sim(m)
  console.log(`=== ${m}x 门槛达成 ===`)
  for (const th of THRESH) {
    const h = r.ms[th]
    console.log(`  ${th} 金 → 第 ${h === undefined ? '?' : h.toFixed(1)} 小时 (${h === undefined ? '-' : (h / (48 / m)).toFixed(1) + ' 档'})`)
  }
}
