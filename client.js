window.__ModuleLoader__.load({
  // 模块 id 必须等于 package.json 的 name（DSH 靠它把浏览器模块和包对应起来）
  id: 'dsh-bigfish-house',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const TAB_ID = 'dsh-fish-house'
    const TAB_KIND = 'fish-house:home'
    const STATE_URL = '/fish-house/state'
    const ASSET_URL = '/fish-house/assets'
    const REFRESH_MS = 2000

    /** 物品顺序与 tiers.json 一致：货架 / 床 / 取暖 / 水 / 装饰 / 工具 */
    const ITEM_ORDER = ['shelf', 'bed', 'fire', 'water', 'decor', 'tools']

    /** 每档的房间摆位：x%, y%, 宽度占房间比（等轴坐标） */
    const LAYOUT = {
      1: {
        bed: [38, 55, 0.17],
        fire: [72, 57, 0.13],
        water: [20, 65, 0.10],
        decor: [72, 33, 0.12],
        tools: [68, 77, 0.10],
        shelf: [29, 76, 0.14],
        hero: [52, 64, 0.19]
      },
      2: {
        bed: [38, 55, 0.17],
        fire: [72, 57, 0.13],
        water: [20, 65, 0.10],
        decor: [72, 33, 0.12],
        tools: [68, 77, 0.10],
        shelf: [29, 76, 0.14],
        hero: [52, 64, 0.19]
      },
      3: {
        bed: [38, 55, 0.17],
        fire: [72, 57, 0.13],
        water: [20, 65, 0.11],
        decor: [72, 33, 0.12],
        tools: [67, 71, 0.11],
        shelf: [34, 72, 0.14],
        hero: [52, 64, 0.19]
      },
      4: {
        bed: [38, 55, 0.17],
        fire: [72, 57, 0.13],
        water: [20, 65, 0.11],
        decor: [72, 33, 0.12],
        tools: [67, 71, 0.12],
        shelf: [34, 72, 0.14],
        hero: [52, 64, 0.19]
      },
      5: {
        bed: [38, 55, 0.18],
        fire: [72, 57, 0.12],
        water: [20, 65, 0.15],
        decor: [72, 33, 0.11],
        tools: [67, 71, 0.11],
        shelf: [34, 72, 0.13],
        hero: [52, 64, 0.19]
      },
      6: {
        bed: [38, 55, 0.18],
        fire: [72, 57, 0.13],
        water: [20, 65, 0.11],
        decor: [72, 33, 0.12],
        tools: [67, 71, 0.12],
        shelf: [34, 72, 0.14],
        hero: [52, 64, 0.19]
      },
      7: {
        bed: [38, 55, 0.18],
        fire: [72, 57, 0.13],
        water: [20, 65, 0.11],
        decor: [72, 36, 0.13],
        tools: [67, 71, 0.12],
        shelf: [34, 75, 0.14],
        hero: [52, 64, 0.19]
      },
      8: {
        bed: [43, 56, 0.18],
        fire: [72, 68, 0.13],
        water: [21, 68, 0.12],
        decor: [72, 44, 0.06],
        tools: [68, 77, 0.12],
        shelf: [31, 76, 0.14],
        hero: [52, 64, 0.19]
      },
      9: {
        bed: [43, 61, 0.18],
        fire: [77, 69, 0.13],
        water: [20, 66, 0.11],
        decor: [80, 44, 0.07],
        tools: [67, 77, 0.11],
        shelf: [32, 74, 0.15],
        hero: [52, 64, 0.19]
      },
      10: {
        bed: [43, 61, 0.18],
        fire: [81, 69, 0.14],
        water: [20, 68, 0.12],
        decor: [72, 30, 0.11],
        tools: [73, 80, 0.12],
        shelf: [32, 77, 0.12],
        hero: [52, 64, 0.19]
      },
      11: {
        bed: [38, 55, 0.18],
        fire: [77, 60, 0.12],
        water: [25, 63, 0.11],
        decor: [66, 51, 0.10],
        tools: [66, 76, 0.11],
        shelf: [32, 74, 0.14],
        hero: [52, 64, 0.19]
      },
      12: {
        bed: [38, 55, 0.18],
        fire: [30, 34, 0.11],
        water: [17, 57, 0.10],
        decor: [72, 14, 0.13],
        tools: [68, 75, 0.12],
        shelf: [32, 74, 0.13],
        hero: [52, 64, 0.19]
      },
      13: {
        bed: [38, 55, 0.18],
        fire: [20, 45, 0.10],
        water: [20, 68, 0.13],
        decor: [80, 70, 0.12],
        tools: [69, 78, 0.11],
        shelf: [32, 74, 0.13],
        hero: [52, 64, 0.19]
      },
      14: {
        bed: [38, 56, 0.18],
        fire: [44, 9, 0.15],
        water: [18, 48, 0.07],
        decor: [87, 81, 0.09],
        tools: [69, 78, 0.13],
        shelf: [31, 78, 0.12],
        hero: [52, 64, 0.19]
      },
      15: {
        bed: [17, 49, 0.19],
        fire: [56, 43, 0.13],
        water: [11, 73, 0.12],
        decor: [78, 62, 0.10],
        tools: [72, 84, 0.12],
        shelf: [35, 79, 0.12],
        hero: [52, 64, 0.19]
      },
      16: {
        bed: [30, 57, 0.19],
        fire: [60, 32, 0.10],
        water: [78, 63, 0.11],
        decor: [16, 61, 0.11],
        tools: [66, 80, 0.12],
        shelf: [37, 75, 0.11],
        hero: [52, 64, 0.19]
      },
      17: {
        bed: [31, 66, 0.17],
        fire: [26, 54, 0.10],
        water: [78, 72, 0.10],
        decor: [89, 45, 0.07],
        tools: [68, 80, 0.11],
        shelf: [34, 83, 0.11],
        hero: [52, 64, 0.19]
      },
      18: {
        bed: [64, 58, 0.14],
        fire: [34, 72, 0.08],
        water: [75, 64, 0.09],
        decor: [42, 74, 0.08],
        tools: [68, 79, 0.10],
        shelf: [61, 74, 0.09],
        hero: [51, 56, 0.16]
      },
      19: {
        bed: [34, 72, 0.16],
        fire: [12, 66, 0.10],
        water: [78, 74, 0.10],
        decor: [80, 87, 0.09],
        tools: [68, 80, 0.10],
        shelf: [17, 80, 0.13],
        hero: [52, 64, 0.19]
      },
      20: {
        bed: [26, 58, 0.16],
        fire: [10, 70, 0.11],
        water: [74, 68, 0.10],
        decor: [83, 78, 0.10],
        tools: [66, 84, 0.11],
        shelf: [31, 86, 0.12],
        hero: [52, 68, 0.19]
      }
    }

    const FALLBACK_LAYOUT = {
      bed: [38, 55, 0.17],
      fire: [72, 57, 0.13],
      water: [20, 65, 0.11],
      decor: [72, 33, 0.11],
      tools: [69, 78, 0.11],
      shelf: [32, 74, 0.13],
      hero: [52, 64, 0.19]
    }

    /** 不同动作的内容高度不同，蹲坐类要往下补一点，免得脚悬空 */
    const ACTION_Y_OFFSET = {
      work: 0.06,
      rest: 0.06
    }

    /** 个别档位再单独补一点（档号 → 动作 → 额外偏移），因为各档角色立绘高度不同 */
    const ACTION_Y_TIER_BONUS = {
      20: { work: 0.035, work2: 0.035, rest: 0.02 }
    }

    const actionOffset = (tier, action) =>
      (ACTION_Y_OFFSET[action] || 0) + ((ACTION_Y_TIER_BONUS[tier] || {})[action] || 0)

    const layoutFor = (tier) => LAYOUT[tier] || FALLBACK_LAYOUT

    /** 预置台词（不调用模型，不烧 token） */
    const TALK = {
      click: [
        '嗯？怎么啦',
        '你回来啦',
        '我在想今天做点什么好',
        '这件快换好了，再等等',
        '累是累，不过还挺开心的',
        '要不要看看我的货架？',
        '外面风大，进来坐吧'
      ],
      done: [
        '做好啦！',
        '又换了一件新的',
        '你看这个怎么样',
        '这件我很满意的',
        '再加把劲，整间屋子就换完了'
      ],
      rest: ['呼…有点困了', '让我靠一会儿'],
      tier1: [
        '洞里有点潮，但比外面暖和',
        '这块燧石还挺好用',
        '鱼骨串起来还挺好看的嘛'
      ],
      tier2: [
        '石板床比苔藓扎实多了',
        '火塘吊着的罐子，煮东西可快了',
        '石斧打好了，能卖个好价钱'
      ],
      tier3: [
        '窝棚会漏风，但这是我第一个屋顶',
        '羽毛是昨天打猎时捡的',
        '骨针缝兽皮，比用牙咬强多了'
      ],
      tier4: [
        '泥墙挡风，陶罐装水，日子好过多了',
        '石磨磨出来的粉，细得很',
        '这些陶罐可都是我亲手捏的'
      ],
      tier6: [
        '铁锅炖的汤，比陶罐香多了',
        '窗户能透光，白天都不用点火',
        '我打的第一把刀，还算趁手'
      ],
      tier7: [
        '火炕烧起来，一整晚都不冷',
        '这窑砖我自己烧的，结实得很',
        '织布机一响，就知道今天有活干'
      ],
      tier8: [
        '青砖灰瓦，这才叫正经房子',
        '院子里的鱼，是我从小养大的',
        '这幅山水，是拿两匹布换来的'
      ],
      tier9: [
        '两层楼，我上上下下跑了好几趟',
        '壁炉的火，比灶膛温顺多了',
        '铜门把手，我擦得能照出影子'
      ],
      tier10: [
        '壁炉烧起来，整间屋子都暖了',
        '这感觉，比石屋讲究多了',
        '玻璃柜里摆的都是我的得意之作'
      ],
      tier11: [
        '玻璃窗一擦，屋里亮堂堂的',
        '暖气片烤着，冬天也不怕',
        '电钻一响，隔壁就敲墙'
      ],
      tier12: [
        '阳台虽小，晒被子够了',
        '空调一开，四季都随我',
        '这盏吊灯，我攒了很久才买'
      ],
      tier13: [
        '院子里的喷泉，晚上听着睡觉',
        '浴缸放满水，能泡一下午',
        '车库那套工具，终于有了去处'
      ],
      tier14: [
        '落地窗外的夜景，看一晚上都不腻',
        '中央空调比壁炉省心多了',
        '智能床会记住我喜欢的软硬'
      ],
      tier15: [
        '楼梯是玻璃的，走上去有点慌',
        '挑高的客厅，回声都变大了',
        '那尊雕塑，是我自己捏的'
      ],
      tier16: [
        '灯自己亮了，吓我一跳',
        '床会飘着，睡得特别香',
        '全息投影里，能看到整个星系'
      ],
      tier17: [
        '外面全是星星，一颗都不认识',
        '睡眠舱一关，安静得能听见心跳',
        '水要循环着用，一滴都不能浪费'
      ],
      tier18: [
        '地球挂在天上，蓝得晃眼',
        '月面车开出去，轮子扬起灰',
        '核电池的声音，像在哼歌'
      ],
      tier19: [
        '转一圈，地球就从窗下走过',
        '环形舱走久了，腿有点飘',
        '外面的机械臂，比我的手还灵活'
      ],
      tier20: [
        '水晶墙会跟着星光变色',
        '能量茧里，做的梦都是亮的',
        '这里已经不是房子了，是我的宇宙'
      ],
      tier5: [
        '竹床睡着凉凉的，很舒服',
        '竹筒里的水是甜的',
        '木工活我最拿手了'
      ]
    }

    const pick = (list) => list[Math.floor(Math.random() * list.length)]

    /** 顾客解锁表：累计金币达到 at 才可能出现 */
    // 后 3 位门槛抬高了（10000→15000、30000→45000、50000→75000）：
    // 现在高级顾客出手更阔气，门槛不动的话第 12 档就把 11 位全认完了。
    // 抬完大约第 18 档前后解锁完，和家具进度基本同步。
    const CUSTOMER_UNLOCKS = [
      { at: 0, key: 'bakery' },
      { at: 0, key: 'mail' },
      { at: 0, key: 'collector' },
      { at: 200, key: 'dessert' },
      { at: 500, key: 'florist' },
      { at: 1000, key: 'bookworm' },
      { at: 3000, key: 'alien' },
      { at: 5000, key: 'cthulhu' },
      { at: 15000, key: 'cyborg' },
      { at: 45000, key: 'hologram' },
      { at: 75000, key: 'traveler' }
    ]

    /** 顾客名字（用于「下一位解锁」提示） */
    const CUSTOMER_NAMES = {
      bakery: '面包店猫娘',
      mail: '邮差猫娘',
      collector: '收藏家猫娘',
      dessert: '甜点店猫娘',
      florist: '花店猫娘',
      bookworm: '书虫猫娘',
      alien: '外星商人',
      cthulhu: '克苏鲁触手客',
      cyborg: '机械改造人',
      hologram: '全息投影客',
      traveler: '时空旅者'
    }
    /** 顾客显示尺寸倍率：越高级的顾客越大 */
    const CUSTOMER_SCALE = {
      bakery: 1,
      mail: 1,
      collector: 1,
      dessert: 1.05,
      florist: 1.05,
      bookworm: 1.1,
      alien: 1.25,
      cthulhu: 1.3,
      cyborg: 1.4,
      hologram: 1.5,
      traveler: 1.5
    }

    /** 三小只：一起住的小朋友（属性来自 host 的 state.kids） */
    const KIDS = [
      { id: 'warrior', name: '畅畅' },
      { id: 'mage', name: '雯雯' },
      { id: 'ranger', name: '湘湘' }
    ]
    /** 战利品兜底数据（正常情况下来自 host 的 state 接口里的 loot 列表） */
    const LOOT = [
      { id: 't1-1', name: '猛犸牙坠', desc: '用远古猛犸象牙雕成的护符，铜环间还嵌着一颗苔藓绿珠。' },
      { id: 't1-2', name: '先祖鱼骨', desc: '鱼骨上刻满泛蓝光的古老符文，据说是洞中先民的信物。' },
      { id: 't1-3', name: '古洞晶簇', desc: '从深穴里挖出的琥珀晶簇，岩座上还留着古老的刻纹。' }
    ]

    /** 每件战利品需要的碎片数（100 片制，和 index.js 的 LOOT_SHARD_MAX 一致） */
    const LOOT_SHARD_MAX = 100

    /** 战利品沿画面四周一圈排列：顶→右→底→左（顺时针）。
     *  不足一圈（≤15 件）时先横向排在顶部，方便先看效果。
     *  上下两排左右内缩 LOOT_INSET_X%、左右两列上下内缩 LOOT_INSET_Y%：
     *  上下排缩一点让开角落；左右列内缩少一点，竖向间距才能大于图标高度、不挤在一起。 */
    const LOOT_INSET_X = 10
    const LOOT_INSET_Y = 4
    /** 终极物品：四个角内侧（战利品环的夹角里） */
    const RELIC_POS = {
      'relic-tl': { x: 15, y: 15 },
      'relic-tr': { x: 85, y: 15 },
      'relic-bl': { x: 15, y: 85 },
      'relic-br': { x: 85, y: 85 }
    }
    const lootPosition = (index, total) => {
      if (total <= 15) return { x: ((index + 0.5) / total) * 100, y: 5.5 }
      const perSide = Math.ceil(total / 4)
      const side = Math.floor(index / perSide)
      const k = index % perSide
      const f = (k + 0.5) / perSide
      const alongX = LOOT_INSET_X + f * (100 - LOOT_INSET_X * 2)
      const alongY = LOOT_INSET_Y + f * (100 - LOOT_INSET_Y * 2)
      if (side === 0) return { x: alongX, y: 5.5 }
      if (side === 1) return { x: 94.5, y: alongY }
      if (side === 2) return { x: 100 - alongX, y: 94.5 }
      return { x: 5.5, y: 100 - alongY }
    }

    /** 角色待机时的呼吸浮动 + 气泡弹出 */
    const KEYFRAMES = `
@keyframes fish-house-breath {
  0%, 100% { transform: translate(-50%,-50%) scale(1); }
  50% { transform: translate(-50%,-52.2%) scale(1.012); }
}
@keyframes fish-house-pop {
  from { opacity: 0; transform: translate(-50%,-86%) scale(0.94); }
  to { opacity: 1; transform: translate(-50%,-100%) scale(1); }
}
@keyframes fish-house-hammer {
  0%, 100% { transform: translate(-50%,-50%); }
  28% { transform: translate(-50%,-46.5%); }
  52% { transform: translate(-50%,-51.2%); }
}
@keyframes fish-house-visitor {
  0% { transform: translate(-190%,-50%); opacity: 0; }
  12% { transform: translate(-50%,-50%); opacity: 1; }
  82% { transform: translate(-50%,-50%); opacity: 1; }
  100% { transform: translate(-190%,-50%); opacity: 0; }
}
@keyframes fish-house-coin {
  0% { opacity: 0; transform: translate(-50%,-50%) scale(.5); }
  25% { opacity: 1; transform: translate(-50%,-72%) scale(1.12); }
  100% { opacity: 0; transform: translate(-50%,-135%) scale(.9); }
}
@keyframes fish-house-tier {
  0% { opacity: 0; transform: translateY(-42%) scale(.92); }
  10% { opacity: 1; transform: translateY(-50%) scale(1.05); }
  20% { transform: translateY(-50%) scale(1); }
  82% { opacity: 1; }
  100% { opacity: 0; transform: translateY(-52%) scale(1.02); }
}
@keyframes fish-house-return {
  0% { opacity: 0; transform: translate(-190%,-50%); }
  12% { opacity: 1; transform: translate(-50%,-50%); }
  26% { transform: translate(-50%,-58%); }
  40% { transform: translate(-50%,-50%); }
  80% { opacity: 1; transform: translate(-50%,-50%); }
  100% { opacity: 0; transform: translate(-50%,-62%); }
}
`

    /* ---------------------------- 小部件 ---------------------------- */

    function ProgressBar({ ratio, color, height }) {
      const pct = Math.max(0, Math.min(1, ratio || 0)) * 100
      return h(
        'div',
        {
          style: {
            height: height || 6,
            borderRadius: 999,
            background: 'rgba(127,127,127,0.25)',
            overflow: 'hidden',
            width: '100%'
          }
        },
        h('div', {
          style: {
            height: '100%',
            width: pct + '%',
            borderRadius: 999,
            background: color || '#3b9ad9',
            transition: 'width 600ms linear'
          }
        })
      )
    }

    /* ---------------------------- 房间 ---------------------------- */

    function Room({ state, items, assets, layout, action, bubble, onHeroClick, config, celebrate, loot, returning, tiers, relics }) {
      const tierAssets = assets?.tierAssets || {}
      const hero = assets?.shared?.hero || {}
      const bg = tierAssets.background
      const lootList = loot && loot.length ? loot : LOOT
      const lootShards = state?.lootShards || {}
      const relicList = relics && relics.length ? relics : []

      // 敲打动作两帧交替（有第二帧才启用）
      const [frame2, setFrame2] = React.useState(false)
      React.useEffect(() => {
        if (action !== 'work' || !hero.work2) {
          setFrame2(false)
          return
        }
        const timer = setInterval(() => setFrame2((v) => !v), 340)
        return () => clearInterval(timer)
      }, [action, hero.work2])

      const heroSrc = action === 'work' && frame2 && hero.work2 ? hero.work2 : hero[action] || hero.idle

      // 顾客来访 + 金币成交 —— 现在由 host 端结算（见 index.js 的 settle），
      // 页面关着/切走也会来客人；这里只负责：轮询到新的 lastVisitor 时播一遍动画
      const [visitor, setVisitor] = React.useState(null)
      const [visitorStamp, setVisitorStamp] = React.useState(0)
      const [showCoin, setShowCoin] = React.useState(false)
      // 战利品悬停提示：用自定义 tooltip（原生 title 属性有 ~1 秒延迟）
      const [hoverLoot, setHoverLoot] = React.useState(null)
      // 终极物品悬停（只显示名字）
      const [hoverRelic, setHoverRelic] = React.useState(null)
      // 家具悬停（只显示名字）
      const [hoverItem, setHoverItem] = React.useState(null)
      const seenVisitor = React.useRef(null)
      const visitorTimers = React.useRef([])

      React.useEffect(() => {
        const lv = state?.lastVisitor
        if (!lv || !lv.key) return
        const stamp = `${lv.at}|${lv.key}|${lv.amount}`
        if (seenVisitor.current === stamp) return
        seenVisitor.current = stamp
        // 只播刚发生的来访：页面刚打开时不要把上次的旧访客重播一遍
        if (Date.now() - (lv.at || 0) > 20000) return
        for (const t of visitorTimers.current) clearTimeout(t)
        setVisitor(lv.key)
        setVisitorStamp(lv.at || Date.now())
        setShowCoin(false)
        const t1 = setTimeout(() => setShowCoin(true), 800)
        const t2 = setTimeout(() => setShowCoin(false), 5000)
        const t3 = setTimeout(() => setVisitor(null), 6200)
        visitorTimers.current = [t1, t2, t3]
      }, [state?.lastVisitor])

      // 只在卸载时清定时器：轮询会让 state 每次都是新对象，
      // 如果按依赖清理定时器，动画的收尾定时器会被轮询清掉
      React.useEffect(
        () => () => {
          for (const t of visitorTimers.current) clearTimeout(t)
        },
        []
      )

      return h(
        'div',
        {
          style: {
            position: 'relative',
            width: '100%',
            aspectRatio: '5 / 4',
            borderRadius: 12,
            overflow: 'hidden',
            border: '1px solid rgba(127,127,127,0.2)',
            background: bg
              ? 'url(' + bg + ') center / cover no-repeat'
              : 'linear-gradient(180deg, rgba(24,28,38,0.95) 0%, rgba(24,28,38,0.95) 58%, rgba(60,49,35,0.95) 58%, rgba(60,49,35,0.95) 100%)'
          }
        },

        h('style', null, KEYFRAMES),

        // 换档时的庆祝横幅（3.6 秒后由上层清掉）
        celebrate
          ? h(
              'div',
              {
                style: {
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  textAlign: 'center',
                  pointerEvents: 'none',
                  zIndex: 20,
                  animation: 'fish-house-tier 3.6s ease-out forwards'
                }
              },
              h(
                'div',
                {
                  style: {
                    fontSize: 11,
                    letterSpacing: 3,
                    color: '#f0a63c',
                    textShadow: '0 2px 8px rgba(0,0,0,0.95)',
                    marginBottom: 2
                  }
                },
                '新的一段生活'
              ),
              h(
                'div',
                {
                  style: {
                    fontSize: 20,
                    fontWeight: 800,
                    color: '#fff',
                    textShadow: '0 2px 14px rgba(0,0,0,0.95), 0 0 26px rgba(87,182,240,0.85)'
                  }
                },
                `第 ${celebrate.tier} 档 · ${celebrate.name}`
              )
            )
          : null,

        // 台词气泡
        bubble
          ? h(
              'div',
              {
                style: {
                  position: 'absolute',
                  left: layout.hero[0] + '%',
                  top: 'calc(' + layout.hero[1] + '% - 12%)',
                  transform: 'translate(-50%,-100%)',
                  maxWidth: '70%',
                  padding: '5px 10px',
                  borderRadius: 10,
                  background: 'rgba(20,22,28,0.86)',
                  color: '#fff',
                  fontSize: 11,
                  lineHeight: 1.45,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  pointerEvents: 'none',
                  zIndex: 5,
                  animation: 'fish-house-pop 180ms ease-out'
                }
              },
              bubble
            )
          : null,

        // 角色
        h('img', {
          src: heroSrc,
          alt: '',
          onClick: onHeroClick,
          style: {
            position: 'absolute',
            left: layout.hero[0] + '%',
            top: (layout.hero[1] + actionOffset(state.tier, action)) + '%',
            width: layout.hero[2] * 100 + '%',
            transform: 'translate(-50%,-50%)',
            animation:
              action === 'idle' ? 'fish-house-breath 3.2s ease-in-out infinite' : 'none',
            filter: 'drop-shadow(0 6px 8px rgba(0,0,0,0.45))',
            cursor: 'pointer',
            display: heroSrc ? 'block' : 'none',
            zIndex: 3
          }
        }),

        // 小朋友被打回家：在画面里跑到大肥鱼身边打个招呼，然后淡出
        returning
          ? h('img', {
              key: 'return-' + returning.at,
              src: (assets?.shared?.kids || {})[returning.kidId],
              alt: '',
              style: {
                position: 'absolute',
                left: Math.max(10, Math.min(90, layout.hero[0] - 34)) + '%',
                top: layout.hero[1] + 2 + '%',
                width: '11%',
                transform: 'translate(-50%,-50%)',
                animation: 'fish-house-return 3.6s ease-in-out forwards',
                filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.5))',
                pointerEvents: 'none',
                zIndex: 4
              }
            })
          : null,

        // 6 件家具
        (items || []).map((item, i) => {
          const key = ITEM_ORDER[i]
          const slot = layout[key] || FALLBACK_LAYOUT[key]
          const src = tierAssets[key]
          const done = state.capped || i < state.itemIndex
          const active = !state.capped && i === state.itemIndex

          return h(
            'div',
            {
              key,
              onMouseEnter: item?.name
                ? () => setHoverItem({ name: item.name, x: slot[0], y: slot[1] })
                : undefined,
              onMouseLeave: item?.name ? () => setHoverItem(null) : undefined,
              style: {
                position: 'absolute',
                left: slot[0] + '%',
                top: slot[1] + '%',
                width: slot[2] * 100 + '%',
                transform: 'translate(-50%,-50%)',
                opacity: done || active ? 1 : 0.42,
                transition: 'opacity 400ms ease'
              }
            },
            h('img', {
              src,
              alt: item?.name || '',
              style: {
                width: '100%',
                display: src ? 'block' : 'none',
                filter: active
                  ? 'drop-shadow(0 0 8px rgba(87,182,240,0.85)) drop-shadow(0 5px 6px rgba(0,0,0,0.5))'
                  : 'drop-shadow(0 5px 6px rgba(0,0,0,0.45))'
              }
            }),
            // 没有素材时的占位
            !src
              ? h(
                  'div',
                  {
                    style: {
                      width: '100%',
                      aspectRatio: '1 / 1',
                      borderRadius: 8,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 13,
                      color: '#fff',
                      background: done ? 'rgba(78,201,160,0.5)' : 'rgba(87,182,240,0.35)'
                    }
                  },
                  String(i + 1)
                )
              : null,
            // 进行中的物品：一条细进度 + 右侧「第几件/共几件」，
            // 免得和面板里的「整档百分比」看混（这条只表示当前这一件）
            active
              ? h(
                  'div',
                  {
                    style: {
                      width: '88%',
                      margin: '4px auto 0',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4
                    }
                  },
                  h(ProgressBar, { ratio: state.itemProgress, color: '#57b6f0', height: 3 }),
                  h(
                    'span',
                    {
                      style: {
                        fontSize: 8,
                        opacity: 0.85,
                        whiteSpace: 'nowrap',
                        color: '#cfe6ff',
                        textShadow: '0 1px 2px rgba(0,0,0,0.9)'
                      }
                    },
                    `${i + 1}/${(items || []).length}`
                  )
                )
              : null
          )
        }),

        // 来访的猫娘顾客
        visitor
          ? h('img', {
              key: 'visitor-' + visitorStamp,
              src: (assets?.shared?.customers || {})[visitor],
              alt: '',
              style: {
                position: 'absolute',
                left: '19%',
                top: '71%',
                height: 29 * (CUSTOMER_SCALE[visitor] || 1) + '%',
                width: 'auto',
                transform: 'translate(-50%,-50%)',
                animation: 'fish-house-visitor 6s ease-in-out forwards',
                filter: 'drop-shadow(0 5px 7px rgba(0,0,0,0.45))',
                pointerEvents: 'none',
                zIndex: 4
              }
            })
          : null,

        // 成交金币
        showCoin
          ? h('img', {
              key: 'coin-' + visitorStamp,
              src: (assets?.shared?.fx || {}).coin,
              alt: '',
              style: {
                position: 'absolute',
                left: '34%',
                top: '64%',
                width: '11%',
                transform: 'translate(-50%,-50%)',
                animation: 'fish-house-coin 2.2s ease-out forwards',
                pointerEvents: 'none',
                zIndex: 6
              }
            })
          : null,

        // 战利品：沿画面四周一圈（顶部左→右、右边上→下、底部右→左、左边下→上）
        // 没集齐的显示成半透明影子（跟房间里没换的家具一样），集齐（10 碎片）才是原图
        h(
          'div',
          { style: { position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 5 } },
          lootList.map((item, i) => {
            const pos = lootPosition(i, lootList.length)
            const shards = Math.min(LOOT_SHARD_MAX, Math.max(0, lootShards[item.id] || 0))
            const owned = shards >= LOOT_SHARD_MAX
            return h('img', {
              key: item.id,
              src: (assets?.shared?.loot || {})[item.id],
              alt: item.name,
              onMouseEnter: () => setHoverLoot(i),
              onMouseLeave: () => setHoverLoot(null),
              style: {
                position: 'absolute',
                left: pos.x + '%',
                top: pos.y + '%',
                width: 'auto',
                height: '5.5%',
                transform: 'translate(-50%,-50%)',
                pointerEvents: 'auto',
                cursor: 'default',
                display: 'block',
                opacity: owned ? 1 : 0.8,
                filter: owned
                  ? 'drop-shadow(0 2px 3px rgba(0,0,0,0.55))'
                  : 'grayscale(1) brightness(1.45) contrast(1.05) drop-shadow(0 1px 2px rgba(0,0,0,0.6)) drop-shadow(0 0 2px rgba(255,255,255,0.55))'
              }
            })
          })
        ),

        // 终极物品：四个角内侧，2 倍大小（未获得也是半透明影子）
        relicList.map((rel) => {
          const pos = RELIC_POS[rel.id] || { x: 15, y: 15 }
          const shards = Math.min(LOOT_SHARD_MAX, Math.max(0, lootShards[rel.id] || 0))
          const owned = shards >= LOOT_SHARD_MAX
          return h('img', {
            key: rel.id,
            src: (assets?.shared?.relics || {})[rel.id],
            alt: rel.name,
            onMouseEnter: () => setHoverRelic(rel),
            onMouseLeave: () => setHoverRelic(null),
            style: {
              position: 'absolute',
              left: pos.x + '%',
              top: pos.y + '%',
              height: '11%',
              width: 'auto',
              transform: 'translate(-50%,-50%)',
              pointerEvents: 'auto',
              cursor: 'default',
              display: 'block',
              opacity: owned ? 1 : 0.8,
              filter: owned
                ? 'drop-shadow(0 3px 5px rgba(0,0,0,0.6))'
                : 'grayscale(1) brightness(1.45) contrast(1.05) drop-shadow(0 1px 2px rgba(0,0,0,0.6)) drop-shadow(0 0 2px rgba(255,255,255,0.55))',
              zIndex: 5
            }
          })
        }),

        // 终极物品悬停提示：名字 + 碎片进度
        hoverRelic
          ? (() => {
              const pos = RELIC_POS[hoverRelic.id] || { x: 15, y: 15 }
              const above = pos.y >= 50
              const x = Math.max(26, Math.min(74, pos.x))
              const shards = Math.min(LOOT_SHARD_MAX, Math.max(0, lootShards[hoverRelic.id] || 0))
              return h(
                'div',
                {
                  style: {
                    position: 'absolute',
                    left: x + '%',
                    top: above ? undefined : `calc(${pos.y}% + 8%)`,
                    bottom: above ? `calc(${100 - pos.y}% + 8%)` : undefined,
                    transform: 'translateX(-50%)',
                    padding: '5px 10px',
                    borderRadius: 8,
                    background: 'rgba(15,17,24,0.93)',
                    border: '1px solid rgba(255,255,255,0.18)',
                    color: '#fff',
                    fontSize: 10,
                    lineHeight: 1.5,
                    textAlign: 'center',
                    maxWidth: '46%',
                    pointerEvents: 'none',
                    zIndex: 8,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.45)'
                  }
                },
                hoverRelic.name,
                h(
                  'div',
                  { style: { fontSize: 9, opacity: 0.75 } },
                  `碎片 ${shards}/${LOOT_SHARD_MAX}`
                )
              )
            })()
          : null,

        // 家具悬停提示：只显示名字
        hoverItem
          ? (() => {
              const above = hoverItem.y >= 50
              const x = Math.max(26, Math.min(74, hoverItem.x))
              return h(
                'div',
                {
                  style: {
                    position: 'absolute',
                    left: x + '%',
                    top: above ? undefined : `calc(${hoverItem.y}% + 6%)`,
                    bottom: above ? `calc(${100 - hoverItem.y}% + 6%)` : undefined,
                    transform: 'translateX(-50%)',
                    padding: '5px 10px',
                    borderRadius: 8,
                    background: 'rgba(15,17,24,0.93)',
                    border: '1px solid rgba(255,255,255,0.18)',
                    color: '#fff',
                    fontSize: 10,
                    lineHeight: 1.5,
                    textAlign: 'center',
                    maxWidth: '46%',
                    pointerEvents: 'none',
                    zIndex: 8,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.45)'
                  }
                },
                hoverItem.name
              )
            })()
          : null,

        // 战利品悬停提示：跟随被指向的图标（顶部那排显示在下方，底部那排显示在上方）
        hoverLoot !== null && lootList[hoverLoot]
          ? (() => {
              const item = lootList[hoverLoot]
              const shards = Math.min(LOOT_SHARD_MAX, Math.max(0, lootShards[item.id] || 0))
              const pos = lootPosition(hoverLoot, lootList.length)
              const above = pos.y >= 50
              const x = Math.max(26, Math.min(74, pos.x))
              return h(
                'div',
                {
                  style: {
                    position: 'absolute',
                    left: x + '%',
                    top: above ? undefined : `calc(${pos.y}% + 5%)`,
                    bottom: above ? `calc(${100 - pos.y}% + 5%)` : undefined,
                    transform: 'translateX(-50%)',
                    padding: '5px 10px',
                    borderRadius: 8,
                    background: 'rgba(15,17,24,0.93)',
                    border: '1px solid rgba(255,255,255,0.18)',
                    color: '#fff',
                    fontSize: 10,
                    lineHeight: 1.5,
                    textAlign: 'center',
                    maxWidth: '46%',
                    pointerEvents: 'none',
                    zIndex: 8,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.45)'
                  }
                },
                `${(tiers || []).find((t) => t.tier === item.tier)
                  ? `第 ${item.tier} 档 · ${(tiers || []).find((t) => t.tier === item.tier).name}｜`
                  : `第 ${item.tier} 档｜`}${item.name} — ${item.desc} · 碎片 ${shards}/${LOOT_SHARD_MAX}`
              )
            })()
          : null
      )
    }

    /* ---------------------------- 主视图 ---------------------------- */

    /** 猜拳小按钮的统一样式 */
    const RPS_BTN_STYLE = {
      padding: '6px 12px',
      borderRadius: 8,
      cursor: 'pointer',
      border: '1px solid rgba(255,255,255,0.2)',
      background: 'rgba(255,255,255,0.08)',
      color: 'inherit',
      fontSize: 11
    }

    /** 标题栏小入口按钮（猜拳 / 衣柜）的样式 */
    const HDR_BTN_STYLE = {
      fontSize: 13,
      padding: '4px 10px',
      borderRadius: 8,
      background: 'rgba(255,255,255,0.08)',
      border: '1px solid rgba(255,255,255,0.15)',
      color: 'inherit',
      cursor: 'pointer'
    }

    /** 猜拳可选角色（顺序：大肥鱼、畅畅、雯雯、湘湘） */
    const RPS_CAST = [
      { id: 'hero', name: '大肥鱼' },
      { id: 'warrior', name: '畅畅' },
      { id: 'mage', name: '雯雯' },
      { id: 'ranger', name: '湘湘' }
    ]

    /** 猜拳押注档位与解锁门槛（金币达到 at 解锁该档，和 index.js 的 RPS_BETS 一致） */
    const RPS_BETS = [
      { bet: 1, at: 10 },
      { bet: 3, at: 50 },
      { bet: 5, at: 100 },
      { bet: 20, at: 500 },
      { bet: 50, at: 1000 },
      { bet: 100, at: 3000 },
      { bet: 200, at: 5000 },
      { bet: 500, at: 10000 },
      { bet: 1000, at: 20000 }
    ]
    /** 某档位的解锁门槛（未知档位给 Infinity） */
    const rpsBetAt = (bet) => {
      const entry = RPS_BETS.find((b) => b.bet === bet)
      return entry ? entry.at : Infinity
    }

    function HouseView() {
      const [data, setData] = React.useState(null)
      const [error, setError] = React.useState(null)
      const [assets, setAssets] = React.useState(null)
      const [assetsTier, setAssetsTier] = React.useState(null)
      // 三小只：点一下选冒险档位；reloadKey 用来手动触发一次重新拉数据
      const [kidPicker, setKidPicker] = React.useState(null)
      const [reloadKey, setReloadKey] = React.useState(0)
      // 换装：衣柜面板是否打开 + 20 档造型缩略图列表
      const [wardrobeOpen, setWardrobeOpen] = React.useState(false)
      const [heroes, setHeroes] = React.useState(null)
      const [outfits, setOutfits] = React.useState(null)
      // 猜拳：null=没打开；{ bet, result, busy, error }
      const [rps, setRps] = React.useState(null)

      React.useEffect(() => {
        let alive = true
        const load = async () => {
          try {
            const res = await fetch(STATE_URL, { cache: 'no-store' })
            if (!res.ok) throw new Error('HTTP ' + res.status)
            const json = await res.json()
            if (alive) {
              setData(json)
              setError(null)
            }
          } catch (err) {
            if (alive) setError(String(err?.message || err))
          }
        }
        load()
        const timer = setInterval(load, REFRESH_MS)
        return () => {
          alive = false
          clearInterval(timer)
        }
      }, [reloadKey])

      // 档位/换装变化时拉一次素材（Host 侧有缓存）
      React.useEffect(() => {
        const tier = data?.state?.tier
        if (!tier) return
        const wear = data?.state?.wardrobe?.wear || 0
        const key = tier + '|' + wear
        if (assetsTier === key) return
        let alive = true
        fetch(ASSET_URL + '?tier=' + tier + (wear ? '&hero=' + wear : ''), { cache: 'no-store' })
          .then((r) => r.json())
          .then((j) => {
            if (alive) {
              setAssets(j)
              setAssetsTier(key)
            }
          })
          .catch(() => {})
        return () => {
          alive = false
        }
      }, [data?.state?.tier, data?.state?.wardrobe?.wear, assetsTier])

      // 角色动作与台词
      const [action, setAction] = React.useState('idle')
      const [bubble, setBubble] = React.useState('')
      const actionTimer = React.useRef(null)
      const bubbleTimer = React.useRef(null)
      const prevItem = React.useRef(null)
      const actionRef = React.useRef('idle')
      const lastTouch = React.useRef(Date.now())

      const setAct = (name) => {
        actionRef.current = name
        setAction(name)
      }

      const playAction = (name, ms = 1800) => {
        setAct(name)
        if (actionTimer.current) clearTimeout(actionTimer.current)
        actionTimer.current = setTimeout(() => setAct('idle'), ms)
      }

      const say = (text, ms = 3000) => {
        setBubble(text)
        if (bubbleTimer.current) clearTimeout(bubbleTimer.current)
        bubbleTimer.current = setTimeout(() => setBubble(''), ms)
      }

      // 换完一件 → 欢呼 + 台词
      React.useEffect(() => {
        const idx = data?.state?.itemIndex
        if (prevItem.current !== null && idx !== undefined && idx !== prevItem.current && idx > 0) {
          lastTouch.current = Date.now()
          playAction('hold', 2200)
          say(pick(TALK.done), 2800)
        }
        prevItem.current = idx ?? null
      }, [data?.state?.itemIndex])

      // 升档 → 房间中央弹一次庆祝横幅（3.6 秒后自动消失）
      const [celebrate, setCelebrate] = React.useState(null)
      const prevTier = React.useRef(null)
      React.useEffect(() => {
        const tier = data?.state?.tier
        if (tier === undefined) return
        if (prevTier.current !== null && tier !== prevTier.current && tier > prevTier.current) {
          setCelebrate({ tier, name: data.tierName || `第 ${tier} 档` })
          lastTouch.current = Date.now()
          const timer = setTimeout(() => setCelebrate(null), 3800)
          prevTier.current = tier
          return () => clearTimeout(timer)
        }
        prevTier.current = tier
      }, [data?.state?.tier])

      // 小朋友被打回家 → 房间里互动一下（大肥鱼招手 + 说话），然后淡去
      const [returning, setReturning] = React.useState(null)
      const prevReturns = React.useRef({})
      const primedReturns = React.useRef(false)
      React.useEffect(() => {
        const kids = data?.state?.kids
        if (!kids) return
        if (!primedReturns.current) {
          primedReturns.current = true
          for (const id of ['warrior', 'mage', 'ranger']) {
            prevReturns.current[id] = (kids[id] && kids[id].returnedAt) || 0
          }
          return
        }
        for (const id of ['warrior', 'mage', 'ranger']) {
          const r = (kids[id] && kids[id].returnedAt) || 0
          if (r && r !== prevReturns.current[id]) {
            prevReturns.current[id] = r
            setReturning({ kidId: id, at: r })
          } else if (!r) {
            prevReturns.current[id] = 0
          }
        }
      }, [data?.state?.kids])

      React.useEffect(() => {
        if (!returning) return
        lastTouch.current = Date.now()
        playAction('welcome', 1600)
        say(pick(TALK.click), 2600)
        const timer = setTimeout(() => setReturning(null), 3600)
        return () => clearTimeout(timer)
      }, [returning])

      // 随机"干点活"：每 15 秒检查，40% 概率蹲下来敲一会儿
      React.useEffect(() => {
        const timer = setInterval(() => {
          if (actionRef.current !== 'idle') return
          if (Math.random() < 0.4) {
            setAct('work')
            setTimeout(() => {
              if (actionRef.current === 'work') setAct('idle')
            }, 60000)
          }
        }, 15000)
        return () => clearInterval(timer)
      }, [])

      // 10 分钟没人理 → 坐下打盹
      React.useEffect(() => {
        const timer = setInterval(() => {
          if (actionRef.current === 'idle' && Date.now() - lastTouch.current > 10 * 60 * 1000) {
            setAct('rest')
          }
        }, 30000)
        return () => clearInterval(timer)
      }, [])

      // 当前金币下最低的可押档位（全都未解锁时给最小档，界面会提示）
      const defaultBet = () => {
        const coins = data?.state?.coins || 0
        const found = RPS_BETS.find((b) => coins >= b.at)
        return found ? found.bet : RPS_BETS[0].bet
      }

      // 点击角色 → 招手 + 台词 + 打开猜拳
      const onHeroClick = () => {
        lastTouch.current = Date.now()
        const tier = data?.state?.tier
        const tierLines = TALK['tier' + tier] || []
        const pool = Math.random() < 0.4 && tierLines.length ? tierLines : TALK.click
        playAction('welcome', 1600)
        say(pick(pool))
        setRps((v) =>
          v ? { ...v, who: 'hero', result: null, error: '' } : { who: 'hero', bet: defaultBet(), result: null, busy: false, error: '' }
        )
      }

      // 给小朋友选冒险档位（tierArg: 'current' | 'random' | 数字）
      const pickTier = async (tierArg) => {
        const kidId = kidPicker
        setKidPicker(null)
        if (!kidId) return
        try {
          await fetch(
            `/fish-house/kid-tier?kid=${encodeURIComponent(kidId)}&tier=${encodeURIComponent(tierArg)}`,
            { cache: 'no-store' }
          )
        } catch {
          /* 失败就等下一次轮询 */
        }
        setReloadKey((v) => v + 1)
      }

      // 衣柜：20 档造型缩略图只拉一次；特殊换装列表每次打开都刷新（解锁状态会随金币变）
      const openWardrobe = async () => {
        setWardrobeOpen((v) => !v)
        if (!heroes) {
          try {
            const j = await (await fetch('/fish-house/heroes', { cache: 'no-store' })).json()
            setHeroes(Array.isArray(j.heroes) ? j.heroes : [])
          } catch {
            setHeroes([])
          }
        }
        try {
          const j2 = await (await fetch('/fish-house/outfits', { cache: 'no-store' })).json()
          setOutfits(Array.isArray(j2.outfits) ? j2.outfits : [])
        } catch {
          setOutfits((v) => v || [])
        }
      }
      const chooseWear = async (tierArg) => {
        try {
          await fetch('/fish-house/wardrobe?tier=' + encodeURIComponent(tierArg), { cache: 'no-store' })
        } catch {
          /* 失败就等下一次轮询 */
        }
        setWardrobeOpen(false)
        setReloadKey((v) => v + 1)
      }

      // 猜拳入口（标题栏）：打开后先选和谁猜
      const openRps = () => {
        setRps((v) => v || { who: null, bet: defaultBet(), result: null, busy: false, error: '' })
      }

      // 猜拳：出拳 → 服务端结算金币
      const playRps = async (move) => {
        if (!rps || rps.busy || !rps.who) return
        const bet = rps.bet
        const who = rps.who
        setRps((v) => (v ? { ...v, busy: true, error: '' } : v))
        try {
          const res = await fetch(`/fish-house/rps?who=${encodeURIComponent(who)}&bet=${bet}&move=${encodeURIComponent(move)}`, {
            cache: 'no-store'
          })
          const j = await res.json()
          if (j.ok) {
            setRps((v) => (v ? { ...v, busy: false, result: j } : v))
            setReloadKey((k) => k + 1)
          } else {
            setRps((v) =>
              v ? { ...v, busy: false, error: j.error === 'not enough coins' ? '金币不够啦～' : '出拳失败啦' } : v
            )
          }
        } catch {
          setRps((v) => (v ? { ...v, busy: false, error: '网络出错啦' } : v))
        }
      }

      if (error) {
        return h('div', { style: { padding: 16, fontSize: 13, opacity: 0.8 } }, '小窝的门打不开了：' + error)
      }
      if (!data) {
        return h('div', { style: { padding: 16, fontSize: 13, opacity: 0.6 } }, '推开门中…')
      }

      const { state, tierName, tierDesc, items, totalTiers, itemsPerTier, config } = data
      const done = state.capped ? itemsPerTier : state.itemIndex
      const overall = (done + (state.capped ? 0 : Math.min(1, state.itemProgress || 0))) / itemsPerTier
      const poolRatio = (state.pool || 0) / (config?.poolMax || 100)
      const mult = 1 + ((config?.maxMultiplier || 6) - 1) * Math.max(0, Math.min(1, poolRatio))
      const layout = layoutFor(state.tier)
      const coinsNow = state.coins || 0
      // 顾客解锁看「到过的最高金币」（猜拳输掉不会把顾客锁回去）
      const maxCoinsNow = Math.max(state.maxCoins || 0, coinsNow)
      const nextUnlock = CUSTOMER_UNLOCKS.find((c) => c.at > maxCoinsNow)

      return h(
        'div',
        {
          style: {
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            padding: 14,
            height: '100%',
            boxSizing: 'border-box',
            overflowY: 'auto'
          }
        },
        h(
          'div',
          null,
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: 8 } },
            h('div', { style: { fontSize: 16, fontWeight: 700 } }, tierName),
            h('div', { style: { fontSize: 10, opacity: 0.5 } }, `第 ${state.tier}/${totalTiers} 档`),
            h(
              'button',
              {
                onClick: openRps,
                title: '猜拳',
                style: { ...HDR_BTN_STYLE, marginLeft: 'auto' }
              },
              (assets?.shared?.rps || {}).icon
                ? h('img', {
                    src: assets.shared.rps.icon,
                    alt: '',
                    style: { width: 17, height: 17, display: 'block', objectFit: 'contain' }
                  })
                : h(
                    'span',
                    {
                      style: {
                        position: 'relative',
                        display: 'inline-block',
                        width: 19,
                        height: 19,
                        lineHeight: 1,
                        verticalAlign: 'middle'
                      }
                    },
                    h(
                      'span',
                      { style: { position: 'absolute', left: '50%', top: 0, transform: 'translateX(-50%)', fontSize: 10, lineHeight: 1 } },
                      '✊'
                    ),
                    h(
                      'span',
                      { style: { position: 'absolute', left: 0, bottom: 0, fontSize: 10, lineHeight: 1 } },
                      '✌️'
                    ),
                    h(
                      'span',
                      { style: { position: 'absolute', right: 0, bottom: 0, fontSize: 10, lineHeight: 1 } },
                      '✋'
                    )
                  )
            ),
            h(
              'button',
              {
                onClick: openWardrobe,
                title: '衣柜',
                style: HDR_BTN_STYLE
              },
              h('span', { style: { fontSize: 17, lineHeight: 1 } }, '👗')
            )
          ),
          tierDesc
            ? h('div', { style: { fontSize: 11, opacity: 0.55, marginTop: 3, lineHeight: 1.5 } }, tierDesc)
            : null
        ),

        // 衣柜面板：20 档造型（到过就解锁，永久穿）；「跟随档位」是默认
        wardrobeOpen
          ? h(
              'div',
              {
                style: {
                  padding: 8,
                  borderRadius: 10,
                  background: 'rgba(127,127,127,0.12)',
                  fontSize: 10
                }
              },
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 } },
                h('span', { style: { fontWeight: 600 } }, '衣柜'),
                h(
                  'button',
                  {
                    onClick: () => setWardrobeOpen(false),
                    style: {
                      background: 'none',
                      border: 'none',
                      color: 'inherit',
                      opacity: 0.6,
                      cursor: 'pointer',
                      fontSize: 12
                    }
                  },
                  '✕'
                )
              ),
              h(
                'div',
                { style: { fontSize: 9, opacity: 0.6, marginBottom: 6 } },
                (() => {
                  const w = state.wardrobe && state.wardrobe.wear
                  if (!w) return '当前穿着：跟随档位'
                  if (typeof w === 'string') {
                    const o = (outfits || []).find((x) => x.id === w)
                    return `当前穿着：${o ? o.name : w}（已解锁，永久穿）`
                  }
                  return `当前穿着：第 ${w} 档造型（升档后保持）`
                })()
              ),
              h(
                'div',
                { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } },
                h(
                  'button',
                  {
                    onClick: () => chooseWear('follow'),
                    style: {
                      width: 54,
                      height: 84,
                      borderRadius: 8,
                      cursor: 'pointer',
                      border:
                        state.wardrobe && state.wardrobe.wear
                          ? '1px solid rgba(255,255,255,0.15)'
                          : '1px solid rgba(140,200,255,0.9)',
                      background: 'rgba(255,255,255,0.05)',
                      color: 'inherit',
                      fontSize: 9,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 4
                    }
                  },
                  h('span', { style: { fontSize: 18 } }, '🔄'),
                  '跟随档位'
                ),
                (heroes || []).map((hero) => {
                  const locked = hero.tier > state.tier
                  const active = state.wardrobe && state.wardrobe.wear === hero.tier
                  return h(
                    'button',
                    {
                      key: 'w' + hero.tier,
                      disabled: locked,
                      onClick: () => {
                        if (!locked) chooseWear(hero.tier)
                      },
                      title: hero.name,
                      style: {
                        width: 54,
                        height: 84,
                        padding: 2,
                        borderRadius: 8,
                        cursor: locked ? 'default' : 'pointer',
                        border: active ? '1px solid rgba(140,200,255,0.9)' : '1px solid rgba(255,255,255,0.15)',
                        background: 'rgba(255,255,255,0.05)',
                        color: 'inherit',
                        fontSize: 8,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }
                    },
                    h('img', {
                      src: hero.idle,
                      alt: '',
                      style: {
                        width: '100%',
                        height: 58,
                        objectFit: 'contain',
                        opacity: locked ? 0.22 : 1,
                        display: 'block'
                      }
                    }),
                    h('span', { style: { opacity: locked ? 0.5 : 0.8 } }, locked ? '🔒' : String(hero.tier))
                  )
                }),
                // 三套特殊换装：解锁前只有名字 + 条件（无缩略图），解锁后显示可穿
                (outfits || []).map((o) => {
                  const active = state.wardrobe && state.wardrobe.wear === o.id
                  if (!o.unlocked) {
                    return h(
                      'div',
                      {
                        key: 'o' + o.id,
                        title: `${o.name} — 累计 ${o.cost} 金解锁`,
                        style: {
                          width: 66,
                          height: 84,
                          padding: 2,
                          borderRadius: 8,
                          border: '1px solid rgba(255,255,255,0.15)',
                          background: 'rgba(255,255,255,0.03)',
                          color: 'inherit',
                          fontSize: 8,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 3,
                          opacity: 0.8,
                          textAlign: 'center'
                        }
                      },
                      h('span', { style: { fontSize: 16 } }, '🔒'),
                      h('span', { style: { lineHeight: 1.2 } }, o.name),
                      h('span', { style: { opacity: 0.65 } }, `${Math.round(o.cost / 10000)} 万`)
                    )
                  }
                  return h(
                    'button',
                    {
                      key: 'o' + o.id,
                      onClick: () => chooseWear(o.id),
                      title: o.name,
                      style: {
                        width: 66,
                        height: 84,
                        padding: 2,
                        borderRadius: 8,
                        cursor: 'pointer',
                        border: active ? '1px solid rgba(140,200,255,0.9)' : '1px solid rgba(255,255,255,0.15)',
                        background: 'rgba(255,255,255,0.05)',
                        color: 'inherit',
                        fontSize: 8,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }
                    },
                    h('img', {
                      src: o.idle,
                      alt: o.name,
                      style: { width: '100%', height: 58, objectFit: 'contain', display: 'block' }
                    }),
                    h('span', { style: { opacity: 0.85, lineHeight: 1.2 } }, o.name)
                  )
                })
              )
            )
          : null,

        // 猜拳面板：先选和谁猜 → 再选档位/出拳；标题处的小头像可点着换人
        rps
          ? h(
              'div',
              {
                style: {
                  padding: 10,
                  borderRadius: 12,
                  background: 'rgba(127,127,127,0.14)',
                  fontSize: 11,
                  marginTop: 8
                }
              },
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 } },
                rps.who
                  ? h(
                      'button',
                      {
                        onClick: () => setRps((v) => (v ? { ...v, who: null, result: null, busy: false, error: '' } : v)),
                        disabled: rps.busy,
                        title: '换人',
                        style: {
                          padding: 0,
                          border: '1px solid rgba(255,255,255,0.2)',
                          borderRadius: 8,
                          background: 'none',
                          cursor: rps.busy ? 'default' : 'pointer',
                          opacity: rps.busy ? 0.5 : 1,
                          overflow: 'hidden'
                        }
                      },
                      h('img', {
                        src: (assets?.shared?.rps || {})[rps.who],
                        alt: '换人',
                        style: { width: 28, height: 28, objectFit: 'contain', display: 'block' }
                      })
                    )
                  : h('span', { style: { fontWeight: 700 } }, '和谁猜拳？'),
                h(
                  'button',
                  {
                    onClick: () => setRps(null),
                    style: { background: 'none', border: 'none', color: 'inherit', opacity: 0.6, cursor: 'pointer', fontSize: 13 }
                  },
                  '✕'
                )
              ),
              !rps.who
                ? h(
                    'div',
                    null,
                    h(
                      'div',
                      { style: { display: 'flex', gap: 8, justifyContent: 'center' } },
                      RPS_CAST.map((c) => {
                        const av = (assets?.shared?.rps || {})[c.id]
                        return h(
                          'button',
                          {
                            key: 'who' + c.id,
                            onClick: () => setRps((v) => (v ? { ...v, who: c.id, result: null, busy: false, error: '' } : v)),
                            title: c.name,
                            style: {
                              flex: 1,
                              padding: '4px 2px',
                              borderRadius: 8,
                              cursor: 'pointer',
                              border: '1px solid rgba(255,255,255,0.15)',
                              background: 'rgba(255,255,255,0.05)',
                              color: 'inherit',
                              fontSize: 8,
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: 2
                            }
                          },
                          av
                            ? h('img', { src: av, alt: c.name, style: { width: 46, height: 46, objectFit: 'contain', display: 'block' } })
                            : h('span', { style: { fontSize: 26, lineHeight: '46px' } }, '🐟'),
                          c.name
                        )
                      })
                    )
                  )
                : rps.result
                  ? (() => {
                      const r = rps.result
                      const whoId = r.who || rps.who
                      const cast = RPS_CAST.find((c) => c.id === whoId)
                      const name = cast ? cast.name : whoId
                      const rpsAssets = assets?.shared?.rps || {}
                      const reaction =
                        r.result === 'win'
                          ? rpsAssets[whoId + 'Lose']
                          : r.result === 'lose'
                            ? rpsAssets[whoId + 'Win']
                            : rpsAssets[whoId + 'Tie']
                      const avatar = reaction || (r.result === 'tie' ? null : rpsAssets[whoId])
                      const caption =
                        r.result === 'win'
                          ? `你赢了！+${r.delta} 金币`
                          : r.result === 'lose'
                            ? `你输了！${r.delta} 金币`
                            : '平局！不赚不赔'
                      const whoText = r.result === 'win' ? `${name}输了` : r.result === 'lose' ? `${name}赢了` : ''
                      const moveName = { rock: '石头', scissors: '剪刀', paper: '布' }
                      return h(
                        'div',
                        { style: { textAlign: 'center' } },
                        avatar
                          ? h('img', {
                              src: avatar,
                              alt: whoText,
                              style: { width: 150, height: 150, objectFit: 'contain', display: 'block', margin: '0 auto' }
                            })
                          : null,
                        h('div', { style: { fontSize: 14, fontWeight: 700, marginTop: 4 } }, caption),
                        h(
                          'div',
                          { style: { opacity: 0.75, marginTop: 2 } },
                          `你出${moveName[r.move] || r.move}，${name}出${moveName[r.ai] || r.ai}${whoText ? ' · ' + whoText : ''}`
                        ),
                        h(
                          'div',
                          { style: { display: 'flex', gap: 8, marginTop: 8, justifyContent: 'center' } },
                          h(
                            'button',
                            {
                              onClick: () => setRps((v) => (v ? { ...v, result: null, busy: false, error: '' } : v)),
                              style: RPS_BTN_STYLE
                            },
                            '再来一局'
                          ),
                          h('button', { onClick: () => setRps(null), style: RPS_BTN_STYLE }, '收手')
                        )
                      )
                    })()
                  : h(
                      'div',
                      null,
                      h('div', { style: { opacity: 0.7, marginBottom: 6 } }, `选个档位（当前 ${state.coins || 0} 金）：`),
                      h(
                        'div',
                        { style: { display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 } },
                        RPS_BETS.map((entry) => {
                          const unlocked = (state.coins || 0) >= entry.at
                          return h(
                            'button',
                            {
                              key: 'bet' + entry.bet,
                              disabled: !unlocked,
                              title: unlocked ? `押 ${entry.bet} 金币` : `金币达到 ${entry.at} 解锁`,
                              onClick: () => setRps((v) => (v ? { ...v, bet: entry.bet, error: '' } : v)),
                              style: {
                                flex: '1 1 27%',
                                padding: '6px 0',
                                borderRadius: 8,
                                cursor: unlocked ? 'pointer' : 'default',
                                border:
                                  rps.bet === entry.bet
                                    ? '1px solid rgba(140,200,255,0.9)'
                                    : '1px solid rgba(255,255,255,0.15)',
                                background: 'rgba(255,255,255,0.05)',
                                color: 'inherit',
                                fontSize: 11,
                                opacity: unlocked ? 1 : 0.35
                              }
                            },
                            unlocked ? `${entry.bet}` : `🔒${entry.bet}`
                          )
                        })
                      ),
                      (state.coins || 0) < rpsBetAt(rps.bet)
                        ? h('div', { style: { color: '#ffb86b', marginBottom: 6 } }, `金币达到 ${rpsBetAt(rps.bet)} 解锁这一档～`)
                        : null,
                      h(
                        'div',
                        { style: { display: 'flex', gap: 6 } },
                        [
                          ['rock', '✊ 石头'],
                          ['scissors', '✌️ 剪刀'],
                          ['paper', '🖐 布']
                        ].map(([m, label]) =>
                          h(
                            'button',
                            {
                              key: m,
                              disabled: rps.busy || (state.coins || 0) < rpsBetAt(rps.bet),
                              onClick: () => playRps(m),
                              style: {
                                flex: 1,
                                padding: '10px 0',
                                borderRadius: 8,
                                cursor: rps.busy || (state.coins || 0) < rpsBetAt(rps.bet) ? 'default' : 'pointer',
                                border: '1px solid rgba(255,255,255,0.2)',
                                background: 'rgba(255,255,255,0.08)',
                                color: 'inherit',
                                fontSize: 12,
                                opacity: rps.busy || (state.coins || 0) < rpsBetAt(rps.bet) ? 0.5 : 1
                              }
                            },
                            label
                          )
                        )
                      ),
                      rps.error ? h('div', { style: { color: '#ff8080', marginTop: 6 } }, rps.error) : null
                    )
            )
          : null,

        h(Room, { state, items, assets, layout, action, bubble, onHeroClick, config, celebrate, loot: data.loot, returning, tiers: data.tiers, relics: data.relics }),

        // 新玩家引导：早期档位、还没换完第一件时，说清楚"家具会自己变"
        state.tier <= 3 && !state.capped && state.itemIndex === 0
          ? h(
              'div',
              {
                style: {
                  fontSize: 10,
                  opacity: 0.5,
                  textAlign: 'center',
                  lineHeight: 1.6,
                  marginTop: -2
                }
              },
              '家具会自己慢慢换好，不用管她 —— 每件约 8 小时，聊天攒加速能更快'
            )
          : null,

        // 进度：紧贴房间图下方
        h(
          'div',
          null,
          h(
            'div',
            {
              style: {
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 10,
                opacity: 0.65,
                marginBottom: 4
              }
            },
            h('span', null, `已完成 ${done}/${itemsPerTier} 件`),
            h('span', null, `${Math.floor(overall * 100)}%`)
          ),
          h(ProgressBar, { ratio: overall, height: 7 })
        ),

        // 房子外观：大图 + 下方说明
        h(
          'div',
          { style: { marginTop: 2 } },
          assets?.tierAssets?.house
            ? h('img', {
                src: assets.tierAssets.house,
                alt: '',
                style: {
                  width: '32%',
                  display: 'block',
                  margin: '0 auto',
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.035)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.35))'
                }
              })
            : h(
                'div',
                {
                  style: {
                    width: '32%',
                    margin: '0 auto',
                    aspectRatio: '4 / 3',
                    borderRadius: 10,
                    background: 'rgba(255,255,255,0.04)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 20,
                    opacity: 0.3
                  }
                },
                '🏠'
              ),
          h(
            'div',
            { style: { marginTop: 8 } },
            h('div', { style: { fontSize: 11, fontWeight: 600, marginBottom: 3 } }, '从外面看'),
            h(
              'div',
              { style: { fontSize: 10, lineHeight: 1.55, opacity: 0.55 } },
              data.tierHouse || tierDesc || '这栋房子的样子，还在路上'
            )
          )
        ),

        // 三小只：图标 + 三项属性；生命力显示「当前/上限」；点一下可选冒险档位
        h(
          'div',
          { style: { marginTop: 2 } },
          h('div', { style: { fontSize: 11, fontWeight: 600, marginBottom: 6 } }, '三小只'),
          h(
            'div',
            { style: { display: 'flex', gap: 10 } },
            KIDS.map((kid) => {
              const k = (state.kids && state.kids[kid.id]) || {}
              const hp = k.hp ?? k.vitality ?? 0
              const vital = k.vitality ?? 0
              const resting = k.mode === 'rest'
              const justBack = returning && returning.kidId === kid.id
              const restingNow = resting && !justBack
              const lowHp = vital > 0 && hp / vital < 0.2
              const tierNow = k.tierNow || state.tier
              const picked = kidPicker === kid.id
              return h(
                'div',
                {
                  key: kid.id,
                  onClick: () => setKidPicker(picked ? null : kid.id),
                  style: {
                    flex: 1,
                    minWidth: 0,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    cursor: 'pointer',
                    padding: 2,
                    borderRadius: 6,
                    background: picked ? 'rgba(127,127,127,0.16)' : 'transparent'
                  }
                },
                h('img', {
                  src:
                    (restingNow && (assets?.shared?.kidsRest || {})[kid.id]) ||
                    (assets?.shared?.kids || {})[kid.id],
                  alt: kid.name,
                  style: {
                    width: '38%',
                    maxWidth: 64,
                    flexShrink: 0,
                    display: 'block',
                    opacity: restingNow ? 0.8 : 1,
                    filter: lowHp
                      ? 'drop-shadow(0 0 5px rgba(255,70,70,0.85)) saturate(1.4) hue-rotate(-10deg)'
                      : 'none'
                  }
                }),
                h(
                  'div',
                  { style: { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 } },
                  h(
                    'div',
                    { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 4 } },
                    h('span', { style: { fontSize: 9, fontWeight: 600, opacity: 0.85 } }, lowHp ? kid.name + ' 🩹' : kid.name),
                    h(
                      'span',
                      { style: { fontSize: 8, opacity: 0.55, whiteSpace: 'nowrap' } },
                      `${restingNow ? '休息' : '冒险'} · 第${tierNow}档`
                    )
                  ),
                  h(
                    'div',
                    { style: { display: 'flex', justifyContent: 'space-between', fontSize: 9 } },
                    h('span', { style: { opacity: 0.6 } }, '战斗力'),
                    h('span', { style: { fontWeight: 600, fontVariantNumeric: 'tabular-nums' } }, String(k.power ?? 0))
                  ),
                  h(
                    'div',
                    { style: { display: 'flex', justifyContent: 'space-between', fontSize: 9 } },
                    h('span', { style: { opacity: 0.6 } }, '防御力'),
                    h('span', { style: { fontWeight: 600, fontVariantNumeric: 'tabular-nums' } }, String(k.defense ?? 0))
                  ),
                  h(
                    'div',
                    { style: { display: 'flex', justifyContent: 'space-between', fontSize: 9 } },
                    h('span', { style: { opacity: 0.6 } }, '生命力'),
                    h(
                      'span',
                      { style: { fontWeight: 600, fontVariantNumeric: 'tabular-nums' } },
                      `${Math.floor(hp)}/${vital}`
                    )
                  )
                )
              )
            })
          ),
          // 点小朋友 → 弹出档位选择
          kidPicker
            ? h(
                'div',
                {
                  style: {
                    marginTop: 6,
                    padding: 6,
                    borderRadius: 8,
                    background: 'rgba(127,127,127,0.12)',
                    fontSize: 9
                  }
                },
                h('div', { style: { opacity: 0.7, marginBottom: 4 } }, '去哪里冒险？'),
                h(
                  'div',
                  { style: { display: 'flex', flexWrap: 'wrap', gap: 4 } },
                  [
                    { key: 'current', label: `当前档（第${state.tier}档）` },
                    { key: 'random', label: '随机（未集齐）' }
                  ].map((opt) =>
                    h(
                      'button',
                      {
                        key: opt.key,
                        onClick: () => pickTier(opt.key),
                        style: {
                          fontSize: 9,
                          padding: '2px 6px',
                          borderRadius: 6,
                          background: 'rgba(255,255,255,0.08)',
                          border: '1px solid rgba(255,255,255,0.15)',
                          color: 'inherit',
                          cursor: 'pointer'
                        }
                      },
                      opt.label
                    )
                  ),
                  Array.from({ length: state.tier }, (_, i) => i + 1).map((n) =>
                    h(
                      'button',
                      {
                        key: 't' + n,
                        onClick: () => pickTier(String(n)),
                        style: {
                          fontSize: 9,
                          padding: '2px 6px',
                          borderRadius: 6,
                          background: 'rgba(255,255,255,0.08)',
                          border: '1px solid rgba(255,255,255,0.15)',
                          color: 'inherit',
                          cursor: 'pointer'
                        }
                      },
                      `第${n}档`
                    )
                  )
                )
              )
            : null
        ),

        h(
          'div',
          { style: { marginTop: 'auto', paddingTop: 6 } },
          h(
            'div',
            {
              style: {
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 10,
                opacity: 0.7,
                marginBottom: 4
              }
            },
            h(
              'span',
              { title: '当前金币可用于猜拳；累计金币（历史最高）用于解锁顾客和特殊换装' },
              `💰 金币 ${state.coins || 0} · 累计 ${maxCoinsNow} 金`
            ),
            h('span', { style: { opacity: 0.7 } }, '做点小生意')
          ),
          h(
            'div',
            { style: { fontSize: 9, opacity: 0.5, marginBottom: 6, lineHeight: 1.4 } },
            // 货柜（第一件）还没换完时，客人不会上门——先说清楚，免得玩家等着
            !(state.capped || state.itemIndex >= 1)
              ? h(
                  'div',
                  { style: { color: '#f0a63c', opacity: 1, marginBottom: 2 } },
                  '货柜完成后才有顾客来哦！'
                )
              : null,
            nextUnlock
              ? `下一位顾客：${CUSTOMER_NAMES[nextUnlock.key] || nextUnlock.key}（累计再攒 ${Math.max(0, nextUnlock.at - maxCoinsNow)} 金）`
              : '全部 11 位顾客都认识啦'
          ),
          h(
            'div',
            {
              style: {
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 10,
                opacity: 0.7,
                marginBottom: 4
              }
            },
            h('span', null, `加速池 ${Math.round(state.pool || 0)}/${config?.poolMax || 100}`),
            h('span', { style: { color: '#f0a63c' } }, `${mult.toFixed(1)}x`)
          ),
          h(ProgressBar, { ratio: poolRatio, color: '#f0a63c', height: 5 }),
          h(
            'div',
            { style: { fontSize: 9, opacity: 0.45, lineHeight: 1.6, marginTop: 3 } },
            `聊一句 +${config?.poolPerTurn || 20}　·　${config?.secondsPerItem || 12} 秒/件`
          )
        ),

        state.capped
          ? h(
              'div',
              { style: { fontSize: 10, opacity: 0.55, textAlign: 'center', paddingBottom: 2 } },
              '二十档全都换完了，她现在住得可舒服了。'
            )
          : null
      )
    }

    /* ---------------------------- 注册 ---------------------------- */

    return {
      inject: ['slots'],
      apply(ctx) {
        try {
          ctx.slots.inject('sidebar.right.pane.tab', () =>
            ctx.slots.register({ name: 'sidebar.right.pane.tab', key: TAB_ID }, HouseView)
          )
        } catch (error) {
          console.error('[dsh-fish-house] 房间界面注册失败', error)
        }

        try {
          ctx.inject(['sidebarRightTabs'], (owner) => {
            const sidebarTabs = owner.get ? owner.get('sidebarRightTabs') : undefined
            if (!sidebarTabs || typeof sidebarTabs.register !== 'function') return
            owner.effect(() =>
              sidebarTabs.register({
                id: TAB_ID,
                kind: TAB_KIND,
                priority: 'extension',
                title: () => '大肥鱼的小窝',
                guide: [
                  {
                    id: 'home',
                    order: 120,
                    title: () => '大肥鱼的小窝',
                    description: () => '看看她今天过得怎么样'
                  }
                ]
              })
            )
          })
        } catch (error) {
          console.error('[dsh-fish-house] tab 类型注册失败', error)
        }
      }
    }
  }
})
