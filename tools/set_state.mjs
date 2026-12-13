import { writeFileSync, renameSync, readFileSync } from 'node:fs'

const TARGET = 'D:/dsh-home/fish-home/state.json'
const TMP = TARGET + '.tmp'

const tier = Number(process.argv[2] ?? 1)
const coins = Number(process.argv[3] ?? 0)

writeFileSync(
  TMP,
  JSON.stringify(
    {
      version: 1,
      itemsPerTier: 6,
      tier,
      itemIndex: 0,
      itemProgress: 0,
      pool: 0,
      coins,
      capped: false,
      lastSettledAt: Date.now(),
      lastInjectAt: 0
    },
    null,
    2
  ),
  'utf8'
)
renameSync(TMP, TARGET)

// 读回确认
const back = JSON.parse(readFileSync(TARGET, 'utf8'))
console.log('wrote tier=' + tier + ', read back tier=' + back.tier + ', coins=' + back.coins)
