// 模拟三小只的冒险循环（修正版：战斗时间相对「这一趟外出」的起点）
//  - 一次外出 = 生命从满值耗到 1（每分钟 -10），或受伤到 1 提前结束
//  - 每次外出遇 2-3 场战斗，均匀随机分布在这一趟外出的时间里
//  - 每场战斗 30% 受伤（扣 1/3 ~ 100% 满值），且 1/3 概率 +1 生命力上限
//  - 休息：每分钟回 10% 满值（约 10 分钟回满）
const rand = (a, b) => a + Math.random() * (b - a)

function simTier(maxHp, minutes) {
  let hp = maxHp
  let t = 0
  let fights = 0
  let state = 'adv'
  let advStart = 0
  let fightOffsets = []
  let nextIdx = 0

  const startAdv = () => {
    state = 'adv'
    advStart = t
    const n = 2 + Math.floor(Math.random() * 2)
    // 预估值：按当前 hp 从满耗到 1 的时长
    const est = Math.max(1, (hp - 1) / 10)
    fightOffsets = []
    for (let i = 0; i < n; i += 1) fightOffsets.push(rand(0.5, Math.max(0.6, est - 0.5)))
    fightOffsets.sort((a, b) => a - b)
    nextIdx = 0
  }
  startAdv()

  while (t < minutes) {
    t += 1
    if (state === 'adv') {
      hp -= 10
      while (nextIdx < fightOffsets.length && t - advStart >= fightOffsets[nextIdx]) {
        nextIdx += 1
        fights += 1
        if (Math.random() < 0.3) hp -= maxHp * rand(1 / 3, 1)
        if (Math.random() < 1 / 3) maxHp += 1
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
  return { fights, maxHp }
}

function run(mult, N = 200) {
  let maxHp = 100
  let totalFights = 0
  const rows = []
  for (let tier = 1; tier <= 20; tier += 1) {
    let F = 0
    let M = 0
    for (let i = 0; i < N; i += 1) {
      const r = simTier(maxHp, (48 / mult) * 60)
      F += r.fights
      M += r.maxHp
    }
    const f = F / N
    totalFights += f
    rows.push({ tier, hp: Math.round(maxHp), fights: f, rate: 21 / f })
    maxHp = M / N
  }
  console.log(`\n=== 倍率 ${mult}x（一档 ${(48 / mult).toFixed(1)} 小时）===`)
  for (const r of rows) {
    if ([1, 2, 3, 5, 10, 15, 20].includes(r.tier)) {
      console.log(
        `  第 ${r.tier} 档 上限~${r.hp} 战斗~${r.fights.toFixed(0)} 场 → 21 碎片需掉率 ${(r.rate * 100).toFixed(1)}%`
      )
    }
  }
  console.log(`  20 档合计战斗 ~${totalFights.toFixed(0)} 场，最终生命力上限 ~${Math.round(maxHp)}`)
}

for (const mult of [1.3, 2.0, 2.5]) run(mult)
