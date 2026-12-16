# 第 34 章评分卡

## 2026-12-16 手机颜色与章末收尾跟进（待协调固定复审）

- Step 4 手机 AFTER 的 SYS／A 已恢复蓝色 `var(--accent)` 描边。Step 6 手机以 H=278 同时保留完整存储地址／token position 定义和 `Close: only the shifted suffix needs new KV`；中文有对应句。原报告的 Step 1 caption 口径已纠正为仍保留 3.75 倍总结。
- 定向审计新增实际 `stroke` 与章末结论断言。`.bot/out/ml199-followup-s14/` 和 `ml199-followup-s56/` 合计 **166 stage＋24 deep states，failures=[]**；手机 controls 最大底边 **842.28125 < 844**。build 137、双跑 transcript 同 SHA、readability／deep／zh／英中 mobile 全过。
- general reviewer scoped **GO**：Step 4／6 均易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**。finding 保持开放；PNG 目检和真实儿童冷读未运行。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 4 | 12 | 蓝色卡没有移动，橙色卡向左移，颜色与图例一致。 | 24 | 0 | 0 |
| 6 | 12 | 没移动的 token 复用 KV，移动后缀需要新 KV；手机也显示这条收尾。 | 24 | 0 | 0 |

## 2026-12-16 ML-199／200／201／203／204／205 全章返工（待协调固定复审）

- **范围**：接续 `2bc91bda`、`64c9d0ac`、`cddd0024`、`b1184158`，修完六步的定义顺序、区域身份、RoPE 算例、存储地址和章节标题。冷审后补了 Step 1 手机标题与图例、Step 3 同一块后缀的移动、Step 5 固定 query 与同一个 key 的移动，并压缩 Steps 3–6 的手机布局。
- **独立冷审**：pstack-reviewer 因配置模型不存在未运行。general reviewer 初审 NO-GO，指出定义顺序、query 位置和机制动画缺口；复审又指出 Step 1 手机标题与图例顺序。修正后终审 **GO**：六步均易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**。真实儿童冷读未运行，finding 保持开放。
- **定向矩阵**：`.bot/out/ml199-audit-s14/` 与 `ml199-audit-s56/` 合计 **166 stage states＋24 deep states、119 mechanism transitions，failures=[]**。Step 1 最后跟进另有 **31 stage states＋4 deep states，failures=[]**。覆盖英中桌面、英文 390、中文 360／390／430、direct／previous、reduced motion 和双语抽屉。最低可见 SVG 字 **10.32625 CSS px**，手机 controls 最大底边 **832.875 < 844**。
- **硬门**：build **137 页**；transcript 连跑同 SHA-256 `656ce995049713d0f9d6d54769bb950169efbfd8440e59e58dc16b45edd583b7`，6 steps、0 flags；readability **0 mechanical problems**；deep-check **ok（6 steps）**；zh-check **all clear**；全章英中 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过。
- **边界**：代表图 `.bot/out/ml199-audit-s56/s5-zh-390-direct-p3.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实模型／GPU、辅助技术和全站回归未运行。下一合格 P1 为 ML-202，P2 未处理。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 1 | 12 | 裁剪后，移动的 token 要重做计算，接下来 32 轮的工作量是之前的 3.75 倍。 | 24 | 0 | 0 |
| 2 | 12 | 旧计算接着用，每轮只算新增的 3,000 个 token。 | 24 | 0 | 0 |
| 3 | 12 | 删除满窗口的四分之一后，空位够再装 32 轮。 | 24 | 0 | 0 |
| 4 | 12 | 拿走中间两张卡，后面的卡向左移，卡上的字不变。 | 24 | 0 | 0 |
| 5 | 12 | key 随位置改变，tool 移位后要重算并保存一对新的 K/V。 | 24 | 0 | 0 |
| 6 | 12 | 没移动的 token 复用 KV，移动的重算；只换存储槽不能修错位置的 key。 | 24 | 0 | 0 |

## 2026-12-16 协调固定复审 `54fb356f`（含 `41fbd0d8`）· ML-194 Steps 1–2

**ML-194 关闭；Steps 1／2 与 Step 1→2→3 接缝均 scoped GO：每步易读 12/12，原十二项 24/24，0 内容洞，0 最终显示洞。** 不扩其他步、后续提交或全章。

- 先给 `24,000 → +3,000×120 → 384,000 → 去 96,000 → 24,000 不动＋264,000 后移` 时间线，再读 `360,000` 与 `384,000 × 75% − 24,000 = 264,000`；首轮前说明构造的 24,000-token system prompt／tool guide 并定义 window。全部标为构造例，不当作线上测量。
- 固定 build **137 页**；目标 readability／deep／zh／英中三宽 mobile 通过；transcript 双跑同 SHA `27ba705e…a80d7a1`。
- 与 Ch.11 合计定向审计 **35 entries、123 stage states、24 deep states、88 mechanism transitions，failures=[]**，负控可检出；最低可见字 **11.298214285714286 CSS px**，手机 controls 最大底边 **841.046875 < 844**。
- 独立 `4f13` 冷读因本机无此模型且 LM Studio 端口未监听而未运行，未换模型；真实儿童冷读和真实模型／训练／GPU／辅助技术验证未运行。证据 `state/coord-1216-0500-review/fixed-review.md`。

## 2026-12-15 ML-194 Steps 1–2：先看构造时间线，再算重算成本（待协调固定复审）

- **范围**：只改 Steps 1–2 及相邻接缝。Step 1 先展示 `24,000 → +3,000×120 → 384,000 → 删除 96,000 → 24,000 不动＋264,000 左移`，再用同一 token 比例比较 96,000 与 360,000 个 prefill token。首轮前说明构造的 system prompt／工具指南前缀并定义 window。Step 2 沿用同一前缀，解释为什么普通追加轮只 prefill 3,000 个新 token。全部标为构造例，不当作线上测量。
- **冷审整改**：pstack-reviewer 因配置模型不存在未运行。general reviewer 首轮 **NO-GO**，指出中文方向误写、Step 1→2 问答错位、手机 controls 越界和标题碰撞。逐项修复后，同一 reviewer 终审 **GO**：两步各易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。这是作者材料，不转成协调 verdict；真人儿童冷读未运行。
- **定向矩阵**：`scripts/ml194-audit.mjs` 与 Ch.11 合计 **35 entries、123 stage states＋24 deep states、88 mechanism transitions、failures=[]**。覆盖英中桌面、英中 360／390／430、direct／previous、reduced motion 和双语抽屉；最低可见 SVG 字 **11.298214285714286 CSS px**，手机 controls 最大底边 **841.046875 < 844**，负控可检出小字。
- **硬门**：build **137 页**；transcript 连跑均 **6 steps、0 flags**，SHA-256 同为 `27ba705e6eb9a16e9a66075fd5bb77b8db7be0fb90f2fad6e03a61feaa80d7a1`；readability **0 mechanical problems**；deep-check **ok（6 steps）**；zh-check **all clear**；本章英文及 Steps 1／2 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过。
- **边界**：代表图 `.bot/out/ml194-audit/ml34-s1-en-390-direct-p4.png`、`ml34-s1-zh-390-direct-p4.png` 和 `ml34-s2-zh-390-direct-p3.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过；结论来自 pinned 来源、双语 transcript、真实 DOM、逐相几何和独立文本冷审。真实儿童冷读、真实模型／GPU、辅助技术和全站回归未运行。ML-194 保持开放，下一合格 P1 为 ML-195。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 1 | 12 | 删掉 96,000 个旧 token 后，264,000 个保留 token 左移要重算，32 轮总算 360,000，不是 96,000。 | 24 | 0 | 0 |
| 2 | 12 | 每轮多 3,000 个 token，旧部分的计算结果接着用，所以只算这 3,000 个。 | 24 | 0 | 0 |

## 2026-12-16 协调固定复审 `a6da577f` · ML-163 Ch.34↔36 ready 导航

**Ch.34 Step 2 的章末导航、Ch.34↔36 的 header／controls 双向链接 scoped GO：12/12、24/24、0 内容洞、0 最终显示洞。ML-163 保持已关闭，不重复计数；不重评 Ch.34 内容或其他步，不扩后续提交或全章。**

- ML 章头与 controls 都按最近 ready 章计算：Ch.34 末步到 Ch.36，Ch.36 首步回 Ch.34，未 ready 的 Ch.35 不再出现在这条导航链。
- 修正后的定向探针 **68 rows、failures=[]**；固定 build **137 页**，目标硬门与 transcript 双跑通过。真实儿童冷读和辅助技术验证未运行。
