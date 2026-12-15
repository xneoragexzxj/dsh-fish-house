// 模拟三小只的冒险循环，给「战斗频率 / 战利品掉率」定标。
// 用法：node tools/sim_adventure.mjs
const rand = (a, b) => a + Math.random() * (b - a)

/**
 * 一个循环 = 冒险（生命 100→1，途中 2-3 场战斗，可能受伤）→ 休息（每分钟回 10% 满值）
 * pHurt 每次战斗的受伤概率
 */
function simPeriod(pHurt, maxHp = 100, drain = 10, recover = 0.1) {
  let hp = maxHp
  let t = 0
  let fights = 0
  const nFights = 2 + Math.floor(Math.random() * 2) // 2-3 场
  const spread = []
  for (let i = 0; i < nFights; i += 1) spread.push(rand(0.5, 9.5))
  spread.sort((a, b) => a - b)
  let nextIdx = 0
  while (hp > 1 && t < 30) {
    t += 1
    hp -= drain
    while (nextIdx < spread.length && t >= spread[nextIdx]) {
      nextIdx += 1
      fights += 1
      if (Math.random() < pHurt) {
        const dmg = maxHp * rand(1 / 3, 1) // 每场受伤扣 1/3 ~ 100% 满值
        hp -= dmg
      }
    }
    if (hp <= 1) {
      hp = 1
      break
    }
  }
  while (hp < maxHp) {
    t += 1
    hp = Math.min(maxHp, hp + maxHp * recover)
  }
  return { t, fights }
}

function stats(pHurt, N = 30000) {
  let T = 0
  let F = 0
  for (let i = 0; i < N; i += 1) {
    const r = simPeriod(pHurt)
    T += r.t
    F += r.fights
  }
  return { cycleMin: T / N, fights: F / N }
}

console.log('一个冒险循环（受伤概率 → 循环时长 / 其中战斗场数）:')
for (const pHurt of [0.2, 0.3, 0.4, 0.5]) {
  const s = stats(pHurt)
  console.log(`  受伤概率 ${(pHurt * 100).toFixed(0)}%  循环 ${s.cycleMin.toFixed(1)} 分钟  战斗 ${s.fights.toFixed(2)} 场`)
}

console.log('')
console.log('一档时间内能打多少场（受伤概率 30%）:')
const base = stats(0.3)
for (const mult of [1.3, 2.0, 2.5]) {
  const hours = 48 / mult
  const cycles = (hours * 60) / base.cycleMin
  const fights = cycles * base.fights
  // 目标：一档 30 个碎片拿 70% = 21 个
  const perFight = 21 / fights
  console.log(
    `  倍率 ${mult}x → 一档 ${hours.toFixed(1)} 小时 → ${cycles.toFixed(0)} 个循环 → ${fights.toFixed(0)} 场战斗` +
      ` → 每场掉碎片概率 ${(perFight * 100).toFixed(1)}%`
  )
}
