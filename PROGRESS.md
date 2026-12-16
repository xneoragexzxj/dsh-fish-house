# 大肥鱼的住所 · 开发交接

> 最后更新：1.1.0 开发完成（三小只 / 战利品 / 衣柜）；PR #22920 已合并进市场。

## 一句话现状

**1.1.0（dev/1.1 分支）开发完成**：三小只冒险战斗、60 件战利品 + 4 件终极物品、衣柜换装（20 档造型 + 三套特殊换装）都已实现并接入；测试全绿。

**市场**：PR #22920 已合并（2026-12-15），master 现在是 **1.0.2**（修了「只有金币没顾客」的顾客动画 bug）。1.1.0 待合并回 master 发布。
npm 因为 2FA 政策无法发布（不影响上架，市场走 GitHub 安装）。

## 目录

```
D:\dsh-work\dsh-fish-house\        插件本体
  index.js                          Host 入口（命令 / 路由 / 计时 / 存档）
  client.js                         客户端 bundle（房间渲染 / 顾客 / 金币 / LAYOUT）
  data\tiers.json                   20 档数据
  data\layout.json                  ★ 20 档家具摆位（唯一真源）
  assets\t1..t20\                   每档 background / house / 6 家具 webp
  assets\hero\t1..t20\              每档 idle/work/work2/hold/rest/welcome
  assets\customers\                 11 位顾客
  tools\                            出图与合成脚本
  test\                             7 个自检脚本（全部可跑）
  PROGRESS.md                       本文件
D:\dsh-home\fish-home\state.json    存档
```

## 20 档一览

| 档 | 名字 | 档 | 名字 |
|---|---|---|---|
| 1 | 原始山洞 | 11 | 水泥小楼 |
| 2 | 简陋石穴 | 12 | 联排别墅 |
| 3 | 木骨窝棚 | 13 | 庭院别墅 |
| 4 | 泥坯小屋 | 14 | 现代公寓 |
| 5 | 竹木屋 | 15 | 复式公寓 |
| 6 | 石砌小屋 | 16 | 智能住宅 |
| 7 | 瓦房 | 17 | 太空舱 |
| 8 | 四合院 | 18 | 月球基地 |
| 9 | 砖瓦房 | 19 | 轨道空间站 |
| 10 | 砖石洋楼 | 20 | 星际宫殿 |

家具顺序固定：**货架 → 床 → 取暖 → 水 → 装饰 → 工具**（也是绘制顺序，靠前的会被后面的盖住）。

## 摆位怎么改（新流程，别再手抄两份）

```
① 改 data/layout.json（或先用 preview_layout.py 试）
② python tools/preview_layout.py t17 --grid        ← 看预览（带网格 / 包围盒）
③ node tools/apply_layout.mjs --write              ← 写回 client.js 的 LAYOUT
④ 关标签重开界面（不用重启 DSH）
```

`iso_compose.py` 现在也会读 `data/layout.json` 覆盖 TIERS 里的坐标，所以**预览和游戏不会再打架**。
`node tools/apply_layout.mjs`（不带 --write）可以查 client.js 有没有漂移。

### 摆位工具

| 命令 | 作用 |
|---|---|
| `python tools/preview_layout.py tN --grid` | 按游戏画法合成预览，带 5% 网格、包围盒、中心十字 |
| `python tools/preview_layout.py tN --grid --set bed=34,72,0.16` | 试改某几件，不落盘 |
| `python tools/preview_layout.py tN --set ... --apply` | 试改并写回 `data/layout.json` |
| `python tools/preview_layout.py tN --no-items --no-hero --grid` | 只看背景（判断墙 / 地板的界线） |
| `python tools/item_sheet.py tN` | 该档 6 件家具的素材对照表（认形状用） |
| `python tools/iso_compose.py tN` | 生成 `assets/tN/background.png` + `preview.png`（会重算背景，慎用） |

## 各档摆位结果

10–15 档以前逐档手调过，16–20 档这次重排完毕。要点：

| 档 | 关键处理 |
|---|---|
| 8 | **挂轴重做**：新素材 `image-aed763e1.jpg`，整张（含透视）左右镜像后按右墙砖缝斜率 shear（`k=0.21`，注意 AFFINE 要写 **`d=-k`** 才是"向右下"；写成 `d=+k` 会变成向右上，看着像斜插进墙里），宽度 0.062（原来 0.11 太大、不像挂画），位置(72,44)；床(43,56)、火盆(72,68)、木工台(68,77)、货架(31,76)、水缸(21,68) |
| 9 | 床(43,61)、壁炉(77,69) 落地、工具箱(67,77)、货架(32,74)、水缸(20,66)；**油画重做**：按 t9 右墙墙脚线斜率 `k=0.46` 做 shear（`d=-k`，整张图跟着墙斜），宽度 0.074，位置(76,42)；原件在 `tools/sprite-source/t9-decor-orig.webp` |
| 10 | 床(43,61)、壁炉(81,69)、车床(73,80)、货柜(32,77)、吊灯(72,30)；货柜已镜像 |
| 11 | 暖气片(77,60)、镜子(66,51)、电钻(66,76)、货柜(32,74) 已镜像 |
| 12 | 空调(30,34) 已镜像、热水器(17,57)、吊灯(72,14)、工作台(68,75) |
| 13 | 货柜(32,74) 已镜像、地暖面板(20,45) 已镜像、喷泉(80,70)、浴缸(16,64) |
| 14 | **背景换成城市夜空**（`env` 用新增的 `night` 类型：深蓝黑底 + 90 颗稀疏星 + 地平线暖色光污染，原来是与水泥灰）——高层公寓，窗外是城市夜景；**中央空调改成贴天花板**（见下）、净水器(18,48) 已镜像、陈列架(26,75)、落地灯(87,81)、电脑(69,78)、床(38,56) |
| 15 | 工作角(16,82)、壁炉(22,56)、床(34,58)、浴缸(16,64)、雕塑(78,72)、艺术柜(30,76) |
| 16 | **房间重做（严格等轴 2:1）**，源图 `image-abc4455a.jpg`：高墙+嵌入式全息面板+竖向光条+菱形地板，墙脚线实测 −26.5°/+22.6°（和其他档一致）；**不抠图**（底色与背景同为浅灰，整图铺满画布）；家具：展示台(20,76)在顾客进门的左下、悬浮床(30,57)、温控屏(60,32)挂墙、全息投影(37,75)、机械臂工作台(66,80)、净水器(78,74) |
| 17 | 胶囊床(31,66)、储物舱(34,83)、控制屏挂左墙(26,54)、水箱下地(78,72→54)、机器人臂(68,80)、装饰圆窗挂右墙(89,45,0.07)；**背景改成星空**（`env` 用新增的 `space` 类型：深空渐变+星云+星星，替代原来的灰砖墙） |
| 18 | **房间重做**（源图 `image-23425395.jpg`）：白色穹顶基地，**玻璃穹顶里什么都没画**（只有金属骨架，背景深炭灰好抠图），玻璃用 `glass_translucent()` 压成半透明，星空从玻璃后面透出来；`env` 用 `space_moon`（星空 + 底部月面，月面从画布 64% 处开始：太低会让基地看着浮空，太高会顶到穹顶玻璃）；家具：胶囊床(64,58)、核电池(34,72)、净水器(75,64)、月岩展柜(42,74)、货舱(61,74)、漫游车(68,79) |
| 19 | 圆盘床下地(34,72)、环形货舱(17,80)、控制台放左侧台面(12,66)、水箱下地(78,74)、**星空穹顶挪到右下角(80,87)**——它原来和环形货舱叠在一起；**背景改成地板同色的浅灰**（原来用 `moon` 类型画了月面，轨道空间站不该有月面；但换纯黑会让房间底边的不规则边缘看着像"缺口"，所以取地板色 `(198,200,205)` 铺底，边缘就融进去了） |
| 20 | 能量茧(26,58)、恒星核心(10,70)、量子水源(74,68)、星图穹顶(83,78)、造物台(66,84)、水晶展示台(28,86)、角色(52,68)；**两侧灰墙已在出图时刷成近黑**（原图左右外缘是灰色外墙，和深空宫殿不搭；`iso_compose.py` 里对 t20 做了灰度替换，重跑会自动生效） |

摆位通病（下次调档先查这三条）：

1. **y 太大 → 飘在半墙高**：家具底边要落在墙脚线附近或更下（越靠前越下），别停在墙脚线上方。
2. **压住角色**：角色在 `hero:[52,64,0.19]`，横向大约占 42%–62%、纵向 40%–82%；家具画在角色上面，挡到就是硬伤。
3. **宽扁房间（t16/t17）左右两侧都很窄**：只能靠"前后错开"来排，不能指望左右并排。

## 调试命令

```
/fish-upgrade jump 12      → 跳档（需要调试开关）
/fish-upgrade coins 5000   → 设金币（需要调试开关）
/fish-upgrade reset        → 重置
```

**`jump` / `coins` 默认关闭**（`DEFAULTS.debugCommands: false`），否则玩家一键就能跳到第 20 档。
要用就在启动 DSH 前设环境变量 `DSH_FISH_DEBUG=1`，用完取消即可，**不需要改代码**：
跳档/改金币的能力还在，只是不对普通玩家开放。

改存档用 `node tools/set_state.mjs <tier> <coins>`（原子写，不能用 Set-Content）。

## 关键参数

| 项 | 正式值（已生效） | 想快速试玩时改成 | 改哪 |
|---|---|---|---|
| 每件耗时 | 28800（8 小时） | 180 | `index.js` `DEFAULTS.secondsPerItem` |
| 顾客**基准**间隔（池空时） | 185000（约 3 分钟） | 10000 | `client.js` 搜 `BASE_CUSTOMER_DELAY` |
| 单次成交金额 | 基础 2–4 金 × 顾客倍率（1.0 ~ 4.0） | 同 | `client.js` 的 `rollCoins` / `CUSTOMER_PAY` |
| 顾客解锁门槛 | 0/0/0/200/500/1000/3000/5000/**15000/45000/75000** | 同 | `client.js` 的 `CUSTOMER_UNLOCKS` |
| 加速池衰减 | 每秒 0.56%（比例衰减） | 同 | `index.js` `DEFAULTS.poolDecayRate` |

**已经是正式参数了**（2026-12-12 切换）。想自己快速试玩，把前两个数字临时改小即可，别忘改回来。

**加速池是按比例衰减的**（`pool *= exp(-0.0056 × dt)`，半衰期约 2 分钟）。
早期用的是「每秒固定扣 0.25 点」，导致 80 秒成了悬崖：聊得比 80 秒密就顶满 5.8x，
一旦超过就掉到 1.2x，中间没有过渡——已经改成比例衰减，倍率随聊天频率平滑变化。
实测平均倍率：30 秒/轮 → 5.6x，2 分钟 → 2.5x，5 分钟 → 1.6x，10 分钟 → 1.3x。

**顾客实际间隔 = 基准 / 当前倍率**（池子越满来得越勤）。这样金币速度和家具进度同比变化，
玩家大约在**第 18 档**解锁完最后一位顾客（时空旅者）。

**顾客出手是分级的**（2026-12-14 加的）：越往后解锁的客人给得越多，
基础 2–4 金再乘倍率——面包店/邮差 1.0x（每趟约 3.3 金）、收藏家/书虫/外星商人 1.5x、
克苏鲁/机械改造人 2.0x、全息投影客 2.5x、时空旅者 4.0x（每趟约 13 金）。

因为收入变高了，**后 3 位的门槛也跟着抬了**（10000→15000、30000→45000、50000→75000），
否则第 12 档就把 11 位全认完了。实测：攒到 75000 金需 793 小时（1x），
而家具到 18 档是 864 小时，比例 0.92 → 落在**第 18.4 档**，和原目标一致。
改这两个数任何一个都会挪动"第几档解锁完"。

**当前决定（2026-12-12）：先保持测试值，方便继续快进看效果。**

## 出图规格（所有档必须统一）

房间背景是**等轴 2:1 投影（isometric dimetric 2:1）**：

- 地板是 2:1 的菱形网格，相机俯角约 30°
- **墙脚线斜率 ≈ ±26.57°**（arctan 0.5），这是判断"立体感对不对"的硬指标
- 生成 prompt 里要明确写：`strict isometric 2:1 dimetric`、`wall base lines at ±26.57°`、
  `floor as a 2:1 diamond grid`、`30 degree top-down tilt`
- 校验：`python tools/measure_iso.py` 会量各档墙脚线角度，偏离 ±26.57° 太多就是视角不对

> 教训：t16 第一次重做时 prompt 没写规格，出来是接近平视（量出 −2°/+4.6°），
> 和其他档（t20 是 +27.9°/−32.3°）完全不是一套立体感。按规格重写后才对上（−26.5°/+22.6°）。

## 出图/改图流程

### 换背景图（四步缺一不可）

```
① 改 align_rooms.py 的 BACKGROUNDS + iso_compose.py 的 bg
② python tools/align_rooms.py        （抠图对齐 → assets/aligned/tN.png）
③ python tools/iso_compose.py tN     （→ assets/tN/background.png）
④ 把 background.png 转成 background.webp   ← 最容易漏
⑤ 重启 DSH
```

**t16 是特例：房间重做过，而且不抠图。**
新房间（`image-fed00e90.jpg`）是正方形高墙场景，墙和背景都是浅灰，一旦按颜色抠图就会把左墙抠穿。
所以 `align_rooms.py` 里 `NO_CUT = {"t16"}`：整张图缩放到 1000×1000 再居中裁成 1000×800，
靠 `iso_compose.py` 里 `t16` 的 `env = ("plain", (214,214,214), ...)`（与图片背景同色）做到无缝。
**这一档的家具坐标是按"房间占满画布"重新排的**，换房间尺寸就得重排。

### 换家具素材

1. 改 `tools/build_assets_iso.py` 的 `ITEMS`（**必须和 iso_compose.py 的源图一致**）
2. `python tools/build_assets_iso.py`
3. 重启 DSH

### 换角色

1. 改 `tools/build_hero_tier.py` 的 `SETS`
2. `python tools/build_hero_tier.py tN`
3. 重启 DSH

### 换房子外观

1. 改 `tools/build_houses.py` 的 `HOUSES`
2. `python tools/build_houses.py`
3. 重启 DSH

## 素材翻转（朝向不对时）

```powershell
# 直接翻转 webp（翻转后就永久变了，别再跑 build_assets_iso 覆盖）
python -c "from PIL import Image; p=r'...'; Image.open(p).convert('RGBA').transpose(Image.FLIP_LEFT_RIGHT).save(p,'WEBP',quality=90,method=6)"
```

已翻转的：`t10/shelf`、`t11/shelf`、`t12/fire`、`t13/shelf`、`t13/fire`、`t14/water`

## 天花板件怎么贴服帖（t14 中央空调）

**症状**：正视的家具素材直接放在斜天花板上，看起来像"坏了垂下来的一块板"。

**原因**：素材是正视角的长方形，而天花板平面在屏幕上是被压成平行四边形的——
两条边分别沿 +21.3°（t14 窗顶边实测）和 −25.8°（左墙顶边）。光转个角度救不了。

**做法**：按这两个方向做仿射映射，把素材压成平行四边形：

```
python tools/flatten_ceiling.py \
  --src tools/sprite-source/t14-fire-orig.webp \
  --dst assets/t14/fire.webp
```

默认参数就是 t14 那组（`--angle-u 21.3 --angle-v -25.8 --len-u 108 --len-v 74`）。
原始未变形素材留在 `tools/sprite-source/t14-fire-orig.webp`。

当前用法：`t14` 的 `fire` = `[44, 9, 0.15]`（宽 0.15 比原来的 0.10 大，因为压扁后面积变小）。

## 已知坑

1. **改素材（webp）必须重启 DSH**；改 client.js 只需关标签重开
2. **换背景必须四步走完**，只跑 ②③ 不跑 ④ 是最容易犯的错
3. **摆位只改 `data/layout.json`**，再 `node tools/apply_layout.mjs --write`；直接手改 client.js 会漂移（用 `node tools/apply_layout.mjs` 查）
4. 背景 prompt 必须强调「完全空的房间，没有任何家具」
5. 砖墙/石墙类背景，prompt 要写「每块砖大小一致、错缝整齐」
6. 像素缩放一律用 `Image.NEAREST`（LANCZOS 会把细纹糊成麻点）
7. 浅色地面/白墙的档位（t14/t16–t20）抠图容差用 18，其他用 64
8. 房间对齐：大多按高度（770），宽扁的图（t10、t16、t17）按宽度
9. **不要用 PowerShell 写含中文的源文件**（会乱码），用 write/edit 工具
10. 家具是**包围盒居中**摆的，不是按"脚"对齐；sprite 底部常带阴影，视觉底边比 bbox 底边高 10~20px
11. **`t14/fire` 已经被压成天花板透视（167×71），别再跑 `build_assets_iso.py`**，
    否则会被覆盖回原来的正视长方形。要重做就用 `flatten_ceiling.py`。

## 上架材料进度

- [x] README.md（20 档、6 件、玩法、命令、参数、开发）
- [x] LICENSE（MIT）
- [x] `docs/DETAIL.md` + `docs/DETAIL.zh.md`：**按 DSH 规范改成「一行图片」**（功能与用法移到 locale 的 `meta.description`）
- [x] `docs/preview.svg`：640×300 自包含详情图（内嵌 30KB WebP，无 `<text>`/`<style>`/`<script>`），`tools/build_detail_preview.py` 可重生成
- [x] locale/zh.json + en.json
- [x] 总览截图 `assets/showcase-20.png`（`python tools/build_showcase.py` 可重生成）
- [x] `.gitignore`（排除 `scratch/`、`node_modules/`）
- [x] ~~输入框上的 `🐟 小窝` 诊断探针~~：已确认不存在
- [x] **速度参数已切正式值**（2026-12-12）
- [x] **调试命令已封**（`jump` / `coins` 默认关闭，`DSH_FISH_DEBUG=1` 打开）
- [x] **assets 根目录的开发中间图已删除**（只留 `showcase-20.png`）
- [x] 计时/升档/离线：`test/timing.mjs` 等 9 个自检全过
- [x] `package.json` 升到 `version: 1.0.0`（`private: true` 保留，走本地/市场分发不需要 npm publish）
- [x] **GitHub 仓库已建好并推送**：https://github.com/xneoragexzxj/dsh-fish-house
- [x] **已向 awesome-dsh-plugin 提交 PR**：**#22920**（2026-12-14 13:27）
      https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/22920
      状态：Open · 2 commits · 1 file (+7) · **CI 已运行：`PR check` 没跑，`Repository config guard` 报 "No checks ran"（失败）**

> **当前卡点**：首次贡献者的 PR，GitHub 不会自动跑 Actions，需要维护者点批准。
> 已按 CI 的提示推了一个空行 commit 重试（head `48ef1ec`），仍然 0 个 check。
> 已在 PR 下留言请维护者批准/重跑 workflow（2026-12-14 21:xx）。
> 接下来只能等维护者：批准 CI → PR check 通过 → 人工审核代码 → 合并 → 市场收录。
> 期间**不要重复提 PR、不要催**；如果又改了代码，推到 GitHub 会自动出现在这个 PR 里。

## 上架前的最后两步

1. **真机抽查**：`DSH_FISH_DEBUG=1` 启动，用 `jump` 跳几档看摆位（t1 / t8 / t15 / t20 足够）
2. **重启 DSH**，确认 `/fish-home` 第二行显示 `28800 秒/件`

## 以后怎么加内容（都不影响老存档）

### 加档位（20 → 25 档）

1. `data/tiers.json` 的 `tiers` 数组追加新档（`tier` 号继续往后排）
2. 放素材：`assets/t21..t25/`（background / house / 6 件家具）
3. `assets/hero/t21..t25/`（6 个动作）
4. `data/layout.json` 加新档的摆位（用 `preview_layout.py` 调）
5. `TOTAL_TIERS` 会自动跟着 `TIER_LIST.length` 变，不用改

> 满级（`capped`）的老玩家打开新版会**自动进入下一档**继续，不用手动重置。

### 加顾客（11 → 更多）

1. `client.js` 的 `CUSTOMER_UNLOCKS` 加一行 `{ at: 80000, key: 'xxx' }`
2. 同一个文件的 `CUSTOMER_NAMES` 加名字、`CUSTOMER_SCALE` 加显示倍率
3. 放素材 `assets/customers/xxx.webp`

> 顾客不占存档（只存 `coins`，谁是"已认识"是每次用金币现算的），所以加顾客不影响老玩家。
> 新顾客的阈值定得比现有大额金币高，老玩家才会"继续攒"而不是立刻白拿。

## 升级版怎么兼容老存档

存档在 `$DSH_HOME/fish-home/state.json`，**不在插件目录里**，所以更新插件不会动它。
`loadState()` 的迁移规则（A 策略：能保留的一律保留）：

| 升级内容 | 老玩家会怎样 |
|---|---|
| 只加新档位（20 → 25 档） | 从原档位继续；换完 20 档自动进 21 档 |
| 改了每档件数 | 档位 / 第几件 / 金币全保留；多出来的件数**进位到下一档**，不清零 |
| 改了档位编号 | 旧档位找不到才回退第 1 档，金币保留 |
| 满级玩家遇到新档位 | `capped` 自动解除，进入下一档继续 |
| 存档来自**更新版本**的插件（`version` 更大） | 重置（旧代码读不懂新结构，避免错乱） |
| 存档损坏 | 重置，不崩 |

`test/migrate.mjs` 覆盖了上面这些情况（老存档、改件数、满级续档、高版本、损坏文件）。

> 真正改结构时才需要把 `STATE_VERSION` 加一；只加内容（档位/顾客/家具）**不用动版本号**，
> 老存档会自动带上默认值继续用。

## 本地出图链路（仅用于后续版本，1.0.0 不动）

另一条对话已经把本机 ComfyUI 跑通，**可替代付费的方舟/Seedream**。但这条链路**只给后续版本（1.1.0+）补内容用**，
1.0.0 的 20 档素材已经定稿，**不要因为折腾 ComfyUI 而动它**。

| 项 | 内容 |
|---|---|
| 服务 | `http://127.0.0.1:8188`（ComfyUI Desktop，RTX 5060 8GB） |
| 工作流 | **SDXL 像素风**（SDXL 1.0 + Pixel Art XL LoRA，768×768 约 40 秒）；DreamShaper 8（SD1.5，出不了等距像素物品，别用） |
| 模型目录 | `D:\Comfy-Desktop\ComfyUI-Shared\models\{checkpoints,loras}` |
| 提示词套路 | 物品描述 + `single item, isolated, plain white background`，等距物品加 `45 degree isometric view` |

**已知限制**：
1. 输出白底，做透明素材要抠图（`tools/pixelize.py --cut` 已支持）
2. 像素格大小要后处理统一，否则和 Seedream 的素材风格打架
3. ComfyUI 不接 Studio / 多模型对比

**风格问题（重要）**：现有素材是 Seedream 的「高细节伪像素」，而本机的 `pixel-art-xl`
出的是 GBA 那种「真像素」（官方要求 downscale 8 倍）。已下载 **HD Pixelized Art**
到 `D:\Comfy-Desktop\ComfyUI-Shared\models\loras\pixel-V2-xl1024-v5a-0__p1x3l.safetensors`
（217.9 MB，SHA256 校验通过）：SDXL，触发词 `p1x3l`，强度 0.7–1.4，CFG 3 / 20 步 / 无 refiner，
它做的是「高分辨率像素化」，更接近 Seedream 的效果（**还没实测过**，1.1.0 用之前先出几张对比）。
不管用哪个 LoRA，都要过同一套后处理管线才能风格统一：**降采样 → 限色 → 最近邻放大**
（已写好 `tools/pixelize.py`）。

## 上架到插件市场（dshmarket）的流程

市场是 **dshmarket**（12,000+ 插件）。**插件列表来自 GitHub 仓库 `awesome-dsh-plugin`**，
不是提交给市场本身——去那边提 PR 加一条，站点和市场会自动收录（通常一天内生效）。

1. **推到 GitHub 公开仓库**（市场靠它读 package.json 判断兼容、读 README 做详情页）
2. **（推荐）发 npm**：安装优先级是 `npm 包 > GitHub Release tarball > 整仓源码`，
   发 npm 用户几秒装好、更新检测也准
3. **去 `awesome-dsh-plugin` 提 PR** 加一条

### 上架前还缺的

| 项 | 现状 | 说明 |
|---|---|---|
| GitHub 仓库 | ✅ **已建好并推送** | https://github.com/xneoragexzxj/dsh-fish-house （public，master 分支，MIT） |
| npm 发布 | ❌ **放弃** | npm 2026 起发布强制 2FA，且新账号只能用 Security Key；本机 Windows Hello 无法作为 WebAuthn 安全密钥（Edge / Chrome 都只提示"插入 U 盘"），没有 YubiKey 就只能止步。**不影响上架**：市场会从 GitHub 直接安装。详见下面「npm 发布踩到的坑」 |
| `engines.dsh` | ✅ `>=0.2.1` | 当前 DSH 是 0.2.2-rc.3；市场按它判断兼容 |
| `keywords` | ✅ 已补 8 个 | npm 搜索用 |
| `repository`/`homepage`/`bugs` | ✅ 已填 | 指向 xneoragexzxj/dsh-fish-house |
| `meta.detail` | ✅ 已合规 | `docs/DETAIL.md`（英文）/ `docs/DETAIL.zh.md`（中文），都只有一行图片；功能和用法写在 `meta.description` 里 |

> 推送方式：本地改完后在 **GitHub Desktop** 点 `Push origin`（命令行 git 没有凭据，会报 `SEC_E_NO_CREDENTIALS`）。
> **注意：`private: false` 这个提交（b3bb4c8）还没推上去**，下次记得 Push。

### npm 环境（本机）

- Node 用的是免安装 zip 版：`D:\tools\node\`（`node.exe` v22.22.0 / `npm.cmd` 10.9.4）
  - **每开一个新 PowerShell 窗口都要先执行** `$env:Path = "D:\tools\node;$env:Path"`，
    或者直接用完整路径 `D:\tools\node\npm.cmd`
  - 运行 `.ps1` 会触发执行策略警告，按 `R` 即可；想彻底解决：`Unblock-File D:\tools\node\*`
- DSH 自带的 node **没有 npm**（只有 `node.exe`），不能拿它发布
- 包名 `dsh-fish-house` 在 npm 上**未被占用**（查过 registry 返回 404）

### npm 发布踩到的坑（2026-12-13 实测）

1. **`npm publish` 报 403，要求 2FA** —— npm 现在强制发布必须开 2FA。
2. **npm 已取消「验证器 App (TOTP)」的新增支持** —— 新开 2FA 只能选 **Security Key**
   （Windows Hello / Touch ID / 硬件密钥）。手机验证器 App 这条路已经不存在了。
3. **发布新包会走 Staged Publishing**：`npm publish` 先建一个公开的 `0.0.0-stage` 占位版本，
   真实版本进待审批队列，**必须用 2FA 在网页上 Approve** 才转正。
   带 bypass-2FA 的 token **不能**绕过审批环节的 2FA。
4. `npm unpublish dsh-fish-house@0.0.0-stage --force` **也会 403**（要 2FA），占位包删不掉。
5. 本机 Windows 账号原来**没有密码**，所以 PIN 不可用；后来**已设好 PIN**
   （设置 → 账户 → 登录选项），Windows Hello 状态正常。
6. **但 Edge 里选 Security Key 时只弹「插入 U 盘」**，不认 Windows Hello。
   普通 U 盘不行（必须是 YubiKey 这类 FIDO2 硬件密钥）。下一步打算换 **Chrome** 再试。

**如果 Chrome 也认不出 Windows Hello**，剩余选项：

- 走 GitHub 分发（市场支持整仓源码安装），但 npm 上那个 `0.0.0-stage` 空壳仍然占名，
  市场可能读到它 → 需要**改包名**（比如 `dsh-bigfish-house`）绕开
- 或配置 **Trusted Publishing（GitHub Actions OIDC）** 让 CI 代为发布，但配置入口通常也要先过 2FA

**结论（2026-12-13）：放弃 npm，走 GitHub 分发。**
Chrome 也试过了，同样只认硬件密钥；本机没有 YubiKey，这条路封死。
`package.json` 的 `private` 已改回 `true`（表明不发 npm），包名保持 `dsh-bigfish-house` 以免撞上 npm 上那个删不掉的空壳。

**如果以后想发 npm**，需要先满足其一：

- 买一个 FIDO2 硬件密钥（YubiKey 等）
- 换一台 Windows Hello 能被浏览器识别为平台认证器的机器
- 或在 npm 账号上配置 **Trusted Publishing（GitHub Actions OIDC）**，让 CI 代为发布（配置入口目前也要先过 2FA，所以仍需要上面的条件之一）

**2FA 搞定后的发布流程**（CLI 发不出 OTP，所以要多一步网页确认）：

1. `npx --yes npm@12 stage publish`（提交暂存，不需要验证码）
2. 网页 `https://www.npmjs.com/package/dsh-bigfish-house` → Staged → **Approve**
3. `npm view dsh-bigfish-house version` 确认变成 `1.0.0`

### 体积（已瘦身：67.5 MB → **11.6 MB**）

真正运行时需要的只有 `.webp`，之前的大头全是出图中间产物：

| 内容 | 瘦身前 | 现在 |
|---|---|---|
| `assets/aligned/`（对齐图层） | 13.35 MB | 已移到 `tools/aligned/`，打包时看不到 |
| `assets/t*/background.png` + `preview.png`（每档各 ~0.7–1.3 MB） | 约 39 MB | 保留在原地供出图用，但被 `files` 和 `.gitignore` 排除 |
| `assets/showcase-20.png` | — | 移到 `docs/showcase-20.png`（README 引用，但不进包） |
| **实际打包内容** | 67.5 MB | **11.6 MB / 308 个文件** |

- `package.json` 的 `files` 用 `!assets/t*/*.png` 排除中间图
- `.gitignore` 里也排除了它们（GitHub 整仓下载同样不含）
- `tools/aligned/` 移走后，`align_rooms.py` / `iso_compose.py` / `preview_layout.py` 的路径都改过了，出图流程照旧

## 包名为什么叫 dsh-bigfish-house（2026-12-13 改的）

第一次发布 npm 时 `npm publish` 触发了 npm 的 Staged Publishing：包名 `dsh-fish-house` 被一个
**公开的 `0.0.0-stage` 占位空包**占住了，真实版本卡在待审批队列；而删掉占位包
（`npm unpublish`）也要 2FA，走不通。

插件市场读插件时**优先用 npm 上的同名包**，所以如果继续用 `dsh-fish-house`，
市场会装到那个空壳。于是把包名改成 **`dsh-bigfish-house`**（npm 上无人占用）：

- 市场读 GitHub 上的 `package.json` → 发现 `dsh-bigfish-house` → npm 上没有 → **回退到 GitHub 源码安装** ✓
- 以后 npm 能用了，随时可以改回来再发

**只改了「npm 包名」相关的东西**，DSH 内部标识一律没动（避免存档/标签页状态错乱）：

| 改了的 | 没动的 |
|---|---|
| `package.json` 的 `name` | `index.js` / `client.js` 里的 `dsh-fish-house` 日志标签、route 描述 |
| `cordis.patch.yml` 的 `name` | `TAB_ID = 'dsh-fish-house'`（标签页 key）|
| **`client.js` 的 `id`**（必须等于包名，见下面这个坑） | patch 里的 `id: fish-house`（插件 id）|
| `README.md` 标题 | 存档 `$DSH_HOME/fish-home/state.json` |
| `profiles/desktop/package.json` 的依赖名 + bundles 列表 | |
| `profiles/desktop/node_modules/` 的目录链接 | |

### ⚠️ 改包名必须同步改 `client.js` 的模块 id

DSH 文档写明：**浏览器模块的 id 必须等于包名**（"registers a lazy factory whose id equals the package name"）。
只改 `package.json` 的 name 而不改 `client.js` 第 2 行的 `id`，现象是：
**侧栏标签还在，但面板显示「这类内容还没有可用的查看方式。」**——因为浏览器按旧 id 找不到模块。


## 提交到 awesome-dsh-plugin（最后一步）

市场列表来自 **`awesome-dsh-plugin/awesome-dsh-plugin`** 仓库，**不是改 README**——README 是脚本生成的。

**要做的**：在 `data/plugins/` 下加**一个 YAML 文件**，文件名固定为 `xneoragexzxj__dsh-fish-house.yml`：

```yaml
url: https://github.com/xneoragexzxj/dsh-fish-house
name: xneoragexzxj/dsh-fish-house
category: fun
description:
  en: 'An idle growth game in the right sidebar: ...（单行、句号结尾、必须准确）'
  zh: '右侧栏里的养成玩法：...'
```

草稿在 `scratch/awesome-submission.yml`（`scratch/` 被 gitignore，不会误提交）。

**格式硬要求（CI 自动查）**：

| 项 | 要求 |
|---|---|
| 文件名 | 必须等于 `url` 推出的 slug（`owner__repo.yml`） |
| `url` | 必须是 `https://github.com/owner/repo` 形式 |
| `category` | 必须是这些之一：`agent ui usage theme model identity session memory tools wsl browser vision voice docs skill workflow git notify dev security remote market fun` |
| `description.en` | **必填**，非空、单行、句号结尾 |
| `description.zh` | 可选 |
| `dsh.bundle` manifest | 仓库必须有（我们 `package.json` 里已有 `dsh.bundle.patch` ✓） |
| 一个 PR | 最多 3 条 |
| **仓库年龄** | **至少 1 天**（今天刚建的要等到明天才过 CI） |

**另外建议做**：

- 给 GitHub 仓库加 **`dsh-plugin`** topic（仓库页面右侧 About 里的齿轮 → Topics）
- 截图可以在**自己仓库**根目录放 `screenshots.json`（1–8 张图的相对路径），不用改这个 PR：
  ```json
  ["docs/showcase-20.webp"]
  ```
  市场会读它来展示轮播图

**注意**：描述会被维护者拿去**逐句对照代码**核对，写"46 个工具"就得真有 46 个工具。宁少勿多。

## 顾客结算已挪到 host 端（2026-12-15）

**问题**：以前顾客是 `client.js` 里的 `setTimeout` 定时器，**页面关着或切到别的标签就不来客人**。
家具进度是 host 按 tick 推进的（所以照涨），两边不一致 —— 有玩家看到「第 1 件都完成了，顾客一个没来」。

**现在**：顾客在 `index.js` 的 `settle()` 里跟家具进度一起结算（每秒累加 `visitorProgress`，
满了就 `spawnVisitor`）。所以：

- 页面关着、切走、DSH 开着 → **顾客照来，金币直接入账**
- 前端只负责「轮询 `/fish-house/state` 看到新的 `lastVisitor` 就播一遍动画」
- 存档多了两个字段：`visitorProgress`（累加器）、`lastVisitor`（{key, amount, at}，给前端用）
  → 老存档加载时自动补默认值 ✓ 兼容
- 基准间隔从 `client.js` 挪到了 `DEFAULTS.customerBaseSeconds: 185`；
  **顾客定义（门槛 / 倍率 / 金额）现在 host 端和 client.js 各有一份，改的时候两边要一起改**
- 前端删掉了 `availableCustomers` / `CUSTOMER_PAY` / `rollCoins`（host 才算钱）；
  前端仍保留 `CUSTOMER_UNLOCKS` / `CUSTOMER_NAMES` / `CUSTOMER_SCALE`（显示用）
- 新增 `test/visitor.mjs`：验证「20 分钟挂机 → 金币入账」「货架未完成不来」「满级也会来」
- `/fish-house/coins?add=N` 路由保留着（前端不再调用）

**改了 host（index.js）→ 需要重启 DSH**；client.js 也改了 → 重开标签。

## 1.1.0 开发中（分支 `dev/1.1`）

**冒险战斗系统（2026-12-16 实现）**

规则（B+C 方案，数值用 `tools/sim_final.mjs` 定标，2x 中等用户）：
- 三项分工：**战斗力 → 受伤概率** `p = clamp(5% + 35%×(D/战斗力 − 1), 3%, 90%)`；
  **防御力 → 减伤** `1 − 防御/(防御+D)`；**生命力上限 → 血量池 + 每趟战斗次数**
- 外出：生命每分钟 −10% 上限，耗到 1 回家；休息每分钟 +10% 上限，回满再出门
- 每趟战斗次数 = `2-3 + floor(生命力/300)`（随机分布在 9.5 分钟内）
- 每场战斗：成长 +1（职业权重：畅畅 20/45/35，雯雯 60/10/30，湘湘 35/30/35）
- 战利品：每件 10 片碎片；每场掉落概率 = `KID_DROP_RATE[档] × clamp(战斗力/D, 0.5, 1.5)`
- `KID_DIFFICULTY`（20 档难度）和 `KID_DROP_RATE`（20 档基础掉率）表在 `index.js` 顶部
- 档位选择：点小朋友 → 当前档 / 随机（还没集齐的档）/ 已解锁各档；接口 `/fish-house/kid-tier?kid=&tier=`
- state 新增：`kids[].hp / mode / tier / tierNow / advElapsed / plan`、`lootShards`
- 前端：生命力显示「当前/上限」；未集齐的战利品显示半透明影子；tooltip 显示 `碎片 x/10`
- 测试：`test/adventure.mjs`（初始状态、成长、碎片、档位接口）

**碎片 100 片制（2026-12-16）**
- 每件战利品 10 → **100 片**（`LOOT_SHARD_MAX`），`KID_DROP_RATE` ×10 → 整体获取节奏不变
- 存档加 `shardMax`：旧存档没有该字段 → 按 10 片制 ×10 迁移（进度等价）；`migrate.mjs` 加了两个测试
- 前端：`owned = shards >= LOOT_SHARD_MAX`，tooltip 显示 `碎片 x/100`

**受伤率提高（2026-12-16）**
- 公式改为 `p = clamp(12% + 35%×(D/战斗力 − 1), 10%, 90%)`（原来基础 5%、保底 3%）
- 第 1 档（初始数值）畅畅 15% / 雯雯 10% / 湘湘 18%；模拟确认每档场数、掉率节奏基本不变（540 vs 540）

**受伤扣血加大（2026-12-16）**
- 单次扣血从 `D × 0.3~1` 改成 **满生命的 20%~50%（× 防御减伤）** → 血量不再是“一点点”
- 例子（当前第 1 档）：畅畅 8~21 / 雯雯 12~31 / 湘湘 10~26
- 模拟：每档战斗场数基本不变（543 vs 540），掉率无需调整

**终极物品（2026-12-16）**
- 4 件：`relic-tl` 大海的拥抱（左上）/ `relic-tr` 渴望与索取（右上）/ `relic-bl` 抹去的伤痕（左下）/ `relic-br` 颠覆的梦境（右下）
- 素材：`assets/relics/*.webp`（320px 高 = 2× 战利品 160px），`tools/build_relics.py` 生成
- 位置：四角内侧（15%/85%），高度 11%（战利品 5.5% 的 2 倍）；tooltip 只显示名字五个字
- 碎片：复用 `lootShards`，每件 100 片；**每场战斗 6.7% 概率掉 1 片**（任一档都能掉，随机给没集齐的一件）
- 定标：重度 6x 用户 20 档约 3862 场战斗 → 每件约 65/100 片（60-70%）；`tools/sim_relic.mjs`

**换装（衣柜，2026-12-16）**
- 复用 20 档的大肥鱼立绘（`assets/hero/t1..t20`，每套 6 动作），**到过该档就免费解锁**
- 顶部标题栏 `👗 衣柜` 按钮 → 衣柜面板（20 档缩略图，未解锁 🔒 灰显；第一个「🔄 跟随档位」= 默认）
- `state.wardrobe = { wear: null | 档位 }`：null=跟随当前档位；选了某档就固定穿（升档保持）；**纯外观，不影响数值**
- 接口：`/fish-house/wardrobe?tier=N|follow`、`/fish-house/heroes`（20 个 idle 缩略图）
- `assets?tier=&hero=` 支持 hero 档位单独拉取（房间仍用当前档位）
- 测试：`test/wardrobe.mjs`

**路由准入（2026-12-16）**
- 全部 7 个 `/fish-house/*` 路由在 handler 开头调用 `connection.requestRejection(req)`（DSH 的 Host/Origin + 浏览器会话认证）；被拒返回 401/403
- 没有 `connection` 服务的宿主（测试等）保持旧行为；`test/admission.mjs` 验证

**三套特殊换装（2026-12-16）**
- `SPECIAL_OUTFITS`：gold 黄金圣衣 15 万 / mecha 机甲少女 25 万 / eva 紫绿驾驶服 35 万（**累计金币解锁**，不扣金币）
- 素材：`assets/outfits/{gold,mecha,eva}/idle.webp`（Seedream 图生图，400px 透明底；`tools/build_outfits.py`）
- 衣柜面板里**未解锁只显示 🔒 + 名字 + 解锁条件，不给缩略图**；解锁后才给缩略图/可穿
- `state.wardrobe.wear` 可以是数字（档位造型）或字符串（gold/mecha/eva）或 null
- 接口：`/fish-house/outfits`（解锁状态 + 已解锁才带 idle 图）、`wardrobe?tier=gold`；`assets?hero=gold`
- ⚠️ 目前每套只有 **idle** 一张，其他动作（work/work2/hold/rest/welcome）会回退到 idle

**休息表现（2026-12-16）**
- 休息立绘：`assets/kids/rest-{warrior,mage,ranger}.webp`（Seedream 生成，400px 透明底）
- 低血量（< 20%）图标泛红 + 🩹
- 被打回家（`kids[].returnedAt` 变更）→ 房间画面里小朋友跑到大肥鱼旁边互动（`fish-house-return` 动画 3.6s）→ 淡出，随后面板立绘换成休息图

## 三小只面板（2026-12-15 开始）

- `state.kids`：`warrior / mage / ranger` 各带 `power`（战斗力）/ `defense`（防御力）/ `vitality`（活力），初始值在 `index.js` 的 `KIDS`；老存档会补默认值
- 素材：`assets/kids/{warrior,mage,ranger}.webp`（400px 高、透明底，来自 Seedream 图，`tools/scale_kids.py` 已统一高度）
- 前端：`client.js` 的 `HouseView` 在「从外面看」和底部金币区之间加了一块「三小只」，横向三组（图标 + 名字 + 三项属性「数值 + 条形」，条形上限 `KID_STAT_MAX = 100`）
- **战斗 / 成长逻辑还没做**：数值目前是静态初始值，等规则定下来再往 `settle()` 里加

## 2026-12-14 这一版的收尾改动

发布前最后一天调的内容（都在 1.0.0 里，已推送）：

| 改动 | 说明 |
|---|---|
| **顾客分级给钱** | `CUSTOMER_PAY`：面包店/邮差 1.0x（约 3.3 金/趟）→ 时空旅者 4.0x（约 13 金/趟）。之前所有客人给得一样多，辛苦解锁的稀有客人没回报 |
| **后 3 位门槛抬高** | 10000→15000、30000→45000、50000→75000。因为收入涨了，不抬的话第 12 档就把 11 位全认完 |
| **升档庆祝横幅** | 房间中央弹「新的一段生活 / 第 N 档 · XXXX」，缩放淡入，3.6 秒自动消失 |
| **新手引导** | 前三档且还没换完第一件时，房间下方显示「家具会自己慢慢换好，不用管她 —— 每件约 8 小时，聊天攒加速能更快」 |
| **房间进度条标注** | 进度条右侧加 `2/6`，和面板里的整档百分比区分开（之前玩家以为两个数对不上） |
| **档位文案** | 「这一档 1/6 件」→「已完成 1/6 件」，避免和百分比混淆 |
| **货柜提示** | 货柜没换完时显示橙色「货柜完成后才有顾客来哦！」 |

节奏核对（模拟验证过）：攒到 75000 金 = 793 小时，家具到 18 档 = 864 小时，
比例 0.92 → 落在**第 18.4 档**，和原目标一致。

## 后续可选（2026-12-12 记录）

1. **GitHub 这步先跳过**（本机没装 git）：仓库建好后再 `git init` 推上去即可，
   `.gitignore` 已经排除了 `scratch/` 和 `node_modules/`。
2. **要发到 npm 时**才需要把 `package.json` 的 `private` 改成 `false`（现在 `true`，走本地/市场分发没问题）。
3. 想快速试玩时把 `secondsPerItem` 改成 `180`、`BASE_CUSTOMER_DELAY` 改成 `10000`，
   玩完记得改回 `28800` / `185000`。
4. **满级后的内容**（还没做）：目前 20 档全换完就只剩"金币一直涨、没有用途"。
   可选方向：满级后用金币换纪念品/皮肤、或者满级后停止顾客并收尾。


