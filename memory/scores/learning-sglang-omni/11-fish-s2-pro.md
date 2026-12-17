# 第 11 章评分卡 · Fish S2 Pro: Dual-AR in practice

## 2026-12-17 协调固定复审 · Omni-160

- 固定 `a49621d802a3f760a88a25f0aa6e5c7c976a5d2c`，只审 Step 5 与 Step 4→5→6 接缝，不扩其他步、后续提交或全章。
- **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO，Omni-160 关闭。** Slow 反馈／采样先于 Fast 重置、四类复用和 `CACHED → EVICTED → RECOMPUTED` 保留；RADIX 主文、对象图例、Slow／codes 颜色与 Fast KV 转变均通过。
- scoped 审计 **8 entries、22 states、failures=[]**；controls 最大底边 **843.390625 < 844**，caption 最大底边 **767.015625**，最低可见 SVG 字 **10.7604167 CSS px**。目标 readability／deep-check／mobile 通过，中英代表图已目检。
- 独立 coordination reviewer 因 API key 未授权未运行；真实儿童冷读、实时动画 pacing 和真实模型／GPU 验证未运行。证据 `state/coord-1217-0640-review/fixed-review.md`。

## 2026-12-16 作者修复 · Omni-160 Step 5 手机纵向布局与三项跟进

**首轮 geometry-only scoped GO 被后续发现的三项缺陷否决。修复后 general reviewer 跟进终审 scoped GO：Step 5 与 Step 4→5→6 接缝易读 12/12、原十二项 24/24、0 内容洞、0 个已观察最终显示洞（DOM／计算样式／几何）。** 这是作者材料，不是协调 verdict；Omni-160 保持开放。

| 步／接缝 | 易读 /12 | 原十二项 /24 | 内容洞 / 最终显示洞 | R1 小学生复述 |
|---|---:|---:|---:|---|
| 5（含 Step 4→5→6 接缝） | 12 | 24 | 0 / 0 | Slow 把上一帧的 raw 和十行 codes 送进下一帧再选择；Fast 随后清空本帧的小记录，再补九个细节 codes。 |

- 手机舞台从 790 缩到 309 个 viewBox 单位，桌面不变。四类复用、Slow 采样后 Fast 重置、构造 A/B 和 `CACHED → EVICTED → RECOMPUTED` 均保留，手机焦点框随新布局移动。
- **三项跟进**：RADIX 主文改用本地 10px、`fill:var(--fg)` 的 `radix-text`，不再使用灰色 `.tag`；codes 卡恢复蓝色、Slow KV 卡恢复橙色，图例补回 `orange／橙 Slow KV`；Fast KV 在相位 0–1 显示 old=1／fresh=0.08，相位 2–7 变为 old=0.25／fresh=1，直接和前步入口都保留同一变化顺序。
- 加强后的 `.bot/out/omni160-161-phone-audit.mjs` 先复现灰色主文、无对象图例、静态 Fast KV 和缺失图例文字，再验证修复。最终 `.bot/out/omni160-after/report.json` 为 **8 entries、22 states、failures=[]**，覆盖英中三宽、direct／previous 和 reduced motion；controls 最大底边 **843.390625 < 844**，caption 最大底边 **767.015625**，最低可见 SVG 字 **10.7604166667 CSS px**。修复前中文 390×844 的 controls bottom 为 **1343.875**、caption bottom 为 **1267.5**。
- 硬门：build **139 页**；Ch.11 transcript 连跑同 SHA-256 `c1d2109d848e9fc51e612cff48004ecccfce350090e9225945e6e52be4175708`、10 steps、0 flags；Step 5 readability **0 mechanical problems**；deep-check 10 steps；英文全章 mobile、中文 Step 5 mobile、zh-check 和 `git diff --check` 全过。
- 代表图 `.bot/out/omni160-after/s5-zh-390-direct-final.png`。当前模型和 reviewer 均未读取 PNG，未目检或声称视觉通过；真实儿童冷读、真实模型／GPU、辅助技术和全站回归未运行。

## 2026-12-16 作者修复 · Omni-140 Step 10 的 D/H 位置与 Ch.11→12 接缝

**general reviewer 终审 GO：Step 10 易读 12/12、原十二项 24/24、0 内容洞、0 个已观察显示洞（DOM 几何）。** 这是作者材料，不是协调 verdict；Omni-140 保持开放。

| 步／接缝 | 易读 /12 | 原十二项 /24 | 内容洞 / 显示洞 | R1 小学生复述 |
|---|---:|---:|---:|---|
| 10（含 Step 9→10 与 Ch.11→12 接缝） | 12 | 24 | 0 / 0 | model 做出 2.5 秒声音，只播放了 1.2 秒；0.5 秒还在服务器，0.8 秒已在客户端但没播放。 |

- 同一构造旧回答在 Step 10 与 Ch.12 Step 1 保持 `G=2.5 s`、`D=2.0 s`、`H=1.2 s`，并明确独立于 Step 9 R 的 4.18 秒。三根条共用一把尺，`G−D=0.5 s` 是服务器队列，`D−H=0.8 s` 是客户端未播放。
- 中文手机保留 `已生成／已交付／已播放`。焦点改为中性描边，图例改为 `loops · frame = current`，红色只表示客户端未播放，不再一色两义。
- 定向审计 `STEP=10 TOTAL=10 node scripts/omni140-residual-audit.mjs`：**18 entries、82 stage states（含 2 reduced）＋8 deep states、M=1／S=0／F=0／X=0、failures=[]**。最低可见 SVG 字为桌面 **10.629098 CSS px**、手机 **11.2984375 CSS px**，手机 controls 最大底边 **839.453125 < 844**。Step 9 以 `TOTAL=10` 回归同为 **82＋8、failures=[]**。
- 硬门：build **137 页**；Ch.11 **10 steps**、Ch.12 **9 steps**，transcript 双跑 SHA-256 分别为 `c1d2109d848e9fc51e612cff48004ecccfce350090e9225945e6e52be4175708`、`8ed9903d103124f3b87f34d8bfa063f274441621e3c5966673ca14f32e8e3a9a`，均 0 flags；Step 10 与 Ch.12 Step 1 readability 均 **0 mechanical problems**；两章 deep-check、zh-check、英中三宽 mobile 全过；`git diff --check` 通过。
- 代表图 `.bot/out/omni140-step10/zh-390-direct-p4.png`。当前模型和 reviewer 均未读取 PNG，未目检或声称视觉通过；真实儿童冷读、真实模型／GPU、辅助技术和全站回归未运行。

## 2026-12-16 作者修复 · Omni-140 Step 9 与 Ch.11→12 接缝

**general reviewer 终审 GO：Step 9 易读 12/12、原十二项 24/24、0 内容洞、0 个已观察显示洞（DOM 几何）。** 这是作者材料，不是协调 verdict；Omni-140 保持开放。

| 步／接缝 | 易读 /12 | 原十二项 /24 | 内容洞 / 显示洞 | R1 小学生复述 |
|---|---:|---:|---:|---|
| 9（含 Step 8→9 与 Ch.11→12 接缝） | 12 | 24 | 0 / 0 | 三段声音按窗口顺序先离开，最终结果随后离开；结果总有输出种类和采样率，可能还有计数和结束原因。 |

- 结果卡区分必有的 `modality = audio (output kind)`、`sample_rate` 与可选的 `usage?`、`finish_reason?`，并用 `? = if present` 标明条件。outbox、result、usage 和 modality 都在首次出现处有白话定义。
- Step 8 的双语 deep 改画实际存在的流式窗口交棒。Ch.12 Step 1 的引用改为 Ch.11 Step 9，并明确另起一段 2.5 秒构造旧回答，不再把 R 的 4.18 秒当成同一回答。
- 定向审计 `scripts/omni140-residual-audit.mjs`：**18 entries、82 stage states（含 2 reduced）＋8 deep states、M=1／S=0／F=0／X=0、failures=[]**。覆盖英中桌面与 360／390／430 px、direct／previous 和双语抽屉；最低可见 SVG 字为桌面 **10.80625 CSS px**、手机 **11.2984375 CSS px**，手机 controls 最大底边 **842.078125 < 844**。
- 硬门：build **137 页**；Ch.11／12 transcript 均 **9 steps、0 flags**，双跑 SHA-256 分别为 `566fb287bf872e0eca3f8395d656dee0923cc9d0b5a51588cf40adca01cedb58`、`3e2f92eb5767af1869856f03cfb81c3b125ae20bfea866c769dd56d435a39ae1`；Step 9 与 Ch.12 Step 1 readability 均 **0 mechanical problems**；两章 deep-check、zh-check、英中三宽 mobile 全过；`git diff --check` 通过。
- 代表图 `.bot/out/omni140-step9/zh-390-direct-p4.png`。当前模型和 reviewer 均未读取 PNG，未目检或声称视觉通过；真实儿童冷读、真实 Fish／SGLang-Omni、网络、模型、GPU、辅助技术和全站回归未运行。

## 2026-12-15 协调固定复审 `aa983299` · Omni-141 Steps 5–7

**Omni-141 关闭。Steps 5／6／7、Step 3→4→5 接缝及相邻接缝各 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** 不扩全章，后续提交不继承本 verdict。

| 步 | 易读 /12 | 原十二项 /24 | 内容洞 / 最终显示洞 | R1 小学生复述 |
|---|---:|---:|---:|---|
| 5（含 Step 3→4→5 接缝） | 12 | 24 | 0 / 0 | 上一帧的 raw 和十行 codes 进入下一次 Slow 输入；Slow 采样后，Fast 第 0 次重置，再补九行。 |
| 6 | 12 | 24 | 0 / 0 | 生成上限取三者最小值；结束、达到上限和中止分别处理已接受、未接受和待交付的帧。 |
| 7 | 12 | 24 | 0 / 0 | 旧尾巴淡出，新声音淡入，接起来的声音不会重复播放。 |

- 固定 build **137 页**；Steps 5／6／7 readability 各 **0 mechanical problems**，deep-check **ok（8 steps）**。
- 协调相位审计 **12 reports、68 states、56/56 changed transitions**，overlaps／overflow／tailOverflow 均为 **0**，最低可见字 **10.72 CSS px**。修正过期 expected-text 断言后的双语 deep 审计通过；旧断言失败不记为教程缺陷。
- 主线程复核 caption、deep、MDX 出处、diff、作者报告和代表截图，未新增视觉阻断项。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1200-review/fixed-review.md`。

## 2026-12-15 协调固定复审 `10afc601` · Omni-140 Steps 6–8

**Omni-140 的 Steps 6–8 及相邻接缝各 scoped GO，易读 12/12、原十二项 24/24、内容洞 0、最终显示洞 0；finding 保持开放，只余 Steps 9–10。** 并发／逐请求 KV 边界、abort 回收、no-ACK／`task.cancel` 范围和 vocoder 批次已闭合。本 verdict 不改变 Omni-138 的关闭范围、Omni-139 的 Step 5 内容范围或 Omni-160 的手机纵向问题。

| 步／接缝 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 6（含 Step 5→6→7 接缝） | 12 | 每个请求只读自己的 KV；并发不共享另一请求的上下文，abort 要回到 request 起点回收。 | 24 | 0 / 0 |
| 7（含 Step 7→8 接缝） | 12 | 没有 ACK 不等于可以无限等待；`task.cancel` 只取消本请求范围内的任务。 | 24 | 0 / 0 |
| 8 | 12 | 两个请求补成一次 vocoder 调用，再各自去掉 padding；同一帧的 codes 和 KV 规则不变。 | 24 | 0 / 0 |

- 固定 build **137 页**。采用 opacity 修正后重跑的 `omni-audit/report.json`：**27 rows、54 stage states、9 deep states、`failures=[]`**；抽查 Step 6 各相无 overlaps、无 out-of-SVG。先前超时运行和 0 字节 `omni138-pinned-report.json` 不作为 verdict 证据。
- 本 verdict 不扩成 Omni-140 整项关闭或全章 GO；后续 Omni-141～143 提交和活跃 dirty 不继承。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1010-review/fixed-review.md`、`omni-audit/report.json`。

## 2026-12-15 协调固定复审 `112e83af` · Omni-138 与 Step 5 手机纵向预算

**Omni-138 的原内容范围关闭：Steps 1–4、Step 4→5 接缝和 Step 8 各 scoped GO，易读 12/12、原十二项 24/24、内容洞 0、最终显示洞 0。Step 5 中文手机另为 scoped NO-GO：12/12、23/24、内容洞 0、最终显示洞 1，新增 Omni-160（P2）。** AR／frame／code、两类 codebooks、Slow／Fast 分工、raw→c0 生产者链、参考帧与生成帧、strides 推导和 vocoder 批次已闭合；机制通过不覆盖手机 caption／controls 出首屏的问题。

| 步／接缝 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 1 | 12 | Slow 先选 raw，engine 得到 c0，Fast 再补九个残差 codes。 | 24 | 0 / 0 |
| 2 | 12 | 参考 DAC 把录音切成参考帧；padding 只填满帧，不增加录音。 | 24 | 0 / 0 |
| 3 | 12 | Slow 读文字和参考 codes，为第一帧选 raw；engine 下一步得到 c0。 | 24 | 0 / 0 |
| 4（含 Step 4→5 接缝） | 12 | 上一帧 codes 进入下一次 Slow；Slow 采样后，Fast 才重置并补残差 codes。 | 24 | 0 / 0 |
| 8 | 12 | 两个请求补成一次 vocoder 调用，再各自去掉 padding；同一帧的 codes 和 KV 规则不变。 | 24 | 0 / 0 |
| 5 | 12 | Slow 的反馈和采样排在 Fast 重置之前；但手机上看完图还要下滚才能读 caption 和步进。 | 23 | 0 / 1 |

- 固定 build **137 页**；协调采用修正后的 `report.json`：**48 stage entries、210 stage states、12 reduced states、48 deep entries、72 phone states，census M:6/S:0/F:0/X:0**。Step 5 中文 390 px 的 controls bottom **1343.875**、caption top **1267.5**、document height **1395**，视口高 **844**。
- `omni138-audit.log` 的 **40 entries／178 states、M:5** 和 `843.03125 < 844` 已由本轮修正结果取代。修正报告仍有六条 Step 1 精确字符串断言，属 stale 或 mis-scoped，不构成内容洞；其余 **21 条**失败行均归属 Step 5 同一手机纵向根因。
- 本 verdict 不扩成全章 GO；后续 Omni-139／140／141 提交和活跃 dirty 不继承。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-0750-review/fixed-review.md`。

日期：2026-11-27；Omni-138 作者复评：2026-12-14；Omni-139 作者复评：2026-12-15；Omni-140 作者复评：2026-12-15；Omni-141 作者复评：2026-12-15。

## Omni-141 作者修复，待协调固定复审

范围是 Steps 5–7、Step 3→4→5 接缝和章级出处。Step 5 在同一舞台上给出 `frame f raw + 10 codes → frame f+1 Slow input + forward → Slow samples raw → Fast call 0 reset + Slow hidden state → engine c0 → Fast calls 1–9`，并解释 radix prefix KV 与 `extra_key`。C/D 改用 shared prefix，不再与 Step 6 的 prompt token 数 `P` 同名。Step 6 在首次使用处解释 `M`、`P`、4,096-token 上下文、一个 token 空位、`abort_state`、本地 cleanup 和 ACK；Step 7 在窗口算式前定义 `F` 和 20 帧重读上下文，caption 先解释 crossfade 是旧尾巴淡出、重算声音淡入。章级 prose 只保留出处、算例范围和未覆盖项，机制讲解留在各步舞台和 deep。

| 步 | 易读 /12 | 原十二项 /24 | 内容洞 | 最终显示洞 | R1 小学生复述 |
|---|---:|---:|---:|---:|---|
| 5 | 12 | 24 | 0 | 0 | 上一帧的 raw 和十行 codes 进入下一次 Slow 输入；Slow 采样后，Fast 第 0 次重置，再补九行。 |
| 6 | 12 | 24 | 0 | 0 | 生成上限取三者最小值；结束、达到上限和中止分别处理已接受、未接受和待交付的帧。 |
| 7 | 12 | 24 | 0 | 0 | 旧尾巴淡出，新声音淡入，接起来的声音不会重复播放。 |

独立 reviewer 首轮判 **NO-GO**，指出 radix 词汇、同名 `P`、上下文空位和 abort 简写四个内容洞；复审又指出 caption 主体、首次解释顺序和 `F`／20 帧定义后置。全部修复后，同一 reviewer 只看当前 transcript 的 caption 与 On-stage、明确不读章级 prose 或 deep，终审 **GO**，三步均 **12/12、24/24、0 内容洞**；终相显示洞无法由 transcript 推导。这里的 0 最终显示洞来自下方 DOM 几何检查，不来自 PNG 目检。这是作者材料，不转成协调 verdict；Omni-141 保持开放。

- 定向证据：`.bot/out/omni141-audit/report.json` 为 **24 个舞台入口、54 个状态、6 个抽屉状态，M=3／S=0／F=0／X=0，failures=[]**。覆盖 Steps 5–7 的英中桌面、中文 390 px、direct／previous、reduced motion 和双语抽屉；最低可见 SVG 字 **10.72048611111111 CSS px**。
- 硬门：build **137 页**；transcript 连跑均 **8 steps、0 flags**，SHA-256 同为 `3a16f7c33b5314aff103afcafafcb81fb68b16dfb62cf132d8314b5f1888dfbf`；八步 readability 均 **0 mechanical problems**；deep-check **ok（8 steps）**；zh-check **all clear**；本章英文、中文及 Steps 5–7 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- 代表图：`.bot/out/omni141-audit/s5-zh-390-direct-final.png`，同目录另有 Steps 6／7 英中末相图。当前模型不能读取 PNG，未目检或声称视觉通过；真实儿童冷读、真实模型／GPU／部署、辅助技术和全站回归未运行。

## Omni-140 作者修复，待协调固定复审

范围是 Steps 6–8 和 Step 5→6→7→8→Ch.12 接缝。Step 6 台上给出 `min(1,024,2,048,max(4,096−1−P,1))` 和 `P=1,000` 代入，三条独立分支都经过 `Slow → Fast → collector`，accepted 只指 collector 追加的非结束帧。abort 走到 `requested → abort_state + clear → cleanup returned`，并保留本地无 ACK／`task.cancel` 的范围；同时触发时不声明 EOS 与长度的最终状态优先级。Step 7 用新构造请求的 W0／W1／W2 分开 decode input、旧尾巴、重算重叠、实际交付和丢弃声音，512 只作交叉混合输入。Step 8 在 `[2,10,90]` 前解释 raw 删除和 `[batch, code rows, frames]`，收尾画出 `server queue → D delivered → client buffer → H heard`。

| 步 | 易读 /12 | 原十二项 /24 | 内容洞 | 最终显示洞 | R1 小学生复述 |
|---|---:|---:|---:|---:|---|
| 6 | 12 | 24 | 0 | 0 | 上限取最小值。三个独立运行展示 collector 留下哪些帧；中止会清理本地工作，但不收回已交付声音。 |
| 7 | 12 | 24 | 0 | 0 | 每个窗口留一段声音尾巴和下一窗混合，重读的旧声音不会播放两遍。 |
| 8 | 12 | 24 | 0 | 0 | 去掉 raw 后，两个请求补成同长一起解码，再各自裁切；交付的声音还要等客户端播放。 |

独立 reviewer 首轮指出十项问题，包括分支缺 Slow／Fast、abort 没有 cleanup、边界例缺失、手机标题碰撞、纵向阅读断裂、构造请求断链、颜色图例无对象和中文未翻译。修复后第二轮只剩末相 abort 回收缺 request 起点和 no-ACK／`task.cancel` 范围；补回桌面和手机末相后，同一 reviewer 终审 **GO**，三步均 **12/12、24/24、0＋0 洞**，接缝 0 洞。这是作者材料，不转成协调 verdict；Omni-140 保持开放。

- 定向证据：**24 个常规动画场景＋24 个 reduced／drawer 场景**通过，随后 abort 末相 **16/16** 英中桌面与三宽普通／reduced 场景通过。最低可见 SVG 字 **10.64 CSS px（桌面）／10.76 CSS px（手机）**；最终复核最低为 **10.72 CSS px（英文桌面）／11.00 CSS px（其他）**。Steps 6／7 手机纵向跨度为 **641.56／681.56／734.91 px**，均小于 844 px。
- 硬门：build **137 页**；transcript 连跑均 **8 steps、0 flags**，SHA-256 同为 `492433059c38372a244ebe5a5129c9cb2d6dcca075cc02f8f6ab469fb55495dd`；八步 readability 均 **0 mechanical problems**；deep-check **ok（8 steps）**；zh-check **all clear**；本章英文及 Steps 6–8 中文 360／390／430 px mobile 均 **no layout breaks**；真实 numbers 模块断言通过 cap 和 streaming 总数；`git diff --check` 通过，第 1 本受保护路径零 diff。
- 代表图：`.bot/out/omni140-step6/s6-zh-390.png`。当前模型和 reviewer 均未读取 PNG，未目检或声称视觉通过；真实儿童冷读、真实模型／GPU／部署、辅助技术和全站回归未运行。

## Omni-139 作者修复，待协调固定复审

范围是 Steps 3–5 和 Step 2→3→4→5→6 接缝。Step 3 在同一参考位置合并一份文字 embedding 和十份 codec embeddings，台上解释 embedding、Σ、`x_j` 与 `÷√11`。Step 4 用构造的 raw 151,680 推出 `sem_id = c0 = 151,680 − 151,678 = 2`，并标明 151,678 是这个 checkpoint 的首个语义 ID。Step 5 分开本帧 Fast KV、跨帧 Slow KV、跨请求 radix 前缀 KV 和 CPU 参考成品缓存；A/B 共享 c0 但残差行不同，因此 `extra_key` 不同且不共享前缀。C/D 的同一前缀 P 依次经历 `CACHED → EVICTED → RECOMPUTED`。

后续 `fe9b4db9` 按复审补上桌面 Step 4 的 `Constructed raw 151,680` 和 Step 5 的 `constructed A/B`，并删除不可达的第二套手机布局。build、transcript、Steps 4／5 readability 和英中 mobile 复验通过。

| 步 | 易读 /12 | 原十二项 /24 | 内容洞 | 最终显示洞 | R1 小学生复述 |
|---|---:|---:|---:|---:|---|
| 3 | 12 | 24 | 0 | 0 | Slow 在一个位置把一份文字数列和十份 codec 数列合成输入，再选出下一个 raw。 |
| 4 | 12 | 24 | 0 | 0 | engine 用 raw 减去这个模型的首个语义 ID 得到 c0 = 2，Fast 再补九个 codes，vocoder 读取这十个。 |
| 5（含 Step 5→6 接缝） | 12 | 24 | 0 | 0 | Slow 记住之前的帧，Fast 每帧重来；CPU 给出参考 code 副本，前缀被逐出后就重算。 |

独立 reviewer 首轮指出八项问题，包括公式缺白话、checkpoint 数字无来源、prefix KV 与 CPU 缓存不分、A/B 没有消费结果、deep 图外声明、逐出只有静态文字、中文未翻译和手机标题碰撞。修复后第二轮只剩英文 360／390 px 标题与 loops 标签碰撞；英文手机标题改为 `Reuse map` 后，同一 reviewer 终审 **GO**，三步均 **12/12、24/24、0＋0 洞**，接缝 0 洞。这是作者材料，不转成协调 verdict；Omni-139 保持开放。

- 定向证据：reviewer 的 **18 个语言／视口／入口场景**全相通过，最低可见 SVG 字为英文桌面 **10.81 CSS px**、中文 **11.00 CSS px**；C/D 同一 DOM 节点的状态变化在 **6/6** 组合中依次呈现 `CACHED → EVICTED → RECOMPUTED`。双语抽屉 **9/9** 通过身份、焦点和溢出检查。英文手机末相标题与 loops 的交叠在 360／390／430 px 均为 **0**，水平间距分别为 **30.10／42.65／59.45 px**。
- 硬门：build **137 页**；transcript 连跑均 **8 steps、0 flags**，SHA-256 同为 `76d26d7f852420d91cdc20b750d5e6041339b8c896cd64a7afe822bd2f8bb1c8`；八步 readability 均 **0 mechanical problems**；deep-check **ok（8 steps）**；zh-check **all clear**；本章英文及 Steps 3–5 中文 360／390／430 px mobile 均 **no layout breaks**；真实 numbers 模块断言通过 raw→c0 与 A/B 规则；`git diff --check` 通过，第 1 本受保护路径零 diff。
- 代表图：`.bot/out/omni139/s5-zh-390.png`。当前模型和 reviewer 均未读取 PNG，未目检或声称视觉通过；真实儿童冷读、真实模型／GPU／部署、辅助技术和全站回归未运行。

## Omni-138 作者修复，待协调固定复审

范围是 Steps 1–4、Step 4→5 接缝和 Step 8。开场先定义 AR、frame、code、两类 codebooks 和 Slow／Fast 职责，再数 22 个非结束接受帧的工作。参考声音的 22 帧与生成声音的 22 帧明确分开。Step 4 交代 call 0 接收投影后的 Slow hidden state 且不选 code；Step 5 把反馈和 Slow 采样排在 Fast 重置之前；Step 8 回收同一帧的生产者、调用、行数和 KV。`2 × 4 × 8 × 8` 来自 encoder strides，`2 × 2` 来自 quantizer strides，合计每帧 2,048 个声音采样点。参考 DAC、vocoder DAC、padding、波形和采样点都在台上解释。未解释 Qwen-state 的对照已删除。

| 步 | 易读 /12 | 原十二项 /24 | 内容洞 | 最终显示洞 | R1 小学生复述 |
|---|---:|---:|---:|---:|---|
| 1 | 12 | 24 | 0 | 0 | 一帧有一个语义 code 和九个残差 codes。Slow 先选 raw，engine 得到 c0，Fast 补其余九个。 |
| 2 | 12 | 24 | 0 | 0 | 参考 DAC 把一秒录音切成 22 个参考帧；补位只填满帧，不增加录音。 |
| 3 | 12 | 24 | 0 | 0 | Slow 读文字和参考 codes，为第一帧选出 raw；engine 下一步得到 c0。 |
| 4（含 Step 4→5 接缝） | 12 | 24 | 0 | 0 | 上一帧的 codes 进入下一次 Slow 输入；Slow 采样后，Fast 才重置并补九个残差 codes。 |
| 8 | 12 | 24 | 0 | 0 | 两个完成的请求补成一次 vocoder 调用，再各自裁掉补位；同一帧的 raw、c0、残差 codes 和 KV 规则不变。 |

独立 reviewer 两轮指出七个问题，均已修复：Step 1 的 raw→c0 生产者链和终相、手机非结束帧边界、Step 3 的缩放求和误称平均、Step 5 文案与动画的重置顺序、Step 8 的十一行归属和 call 0 角色。终审 **GO**，五个 scoped 单元均 **12/12、24/24、0＋0 洞**。这是作者材料，不转成协调 verdict；Omni-138 保持开放。

- 硬门：build **137 页**；transcript 连跑均 **8 steps、0 flags**，SHA-256 同为 `92c9fbda84c11bd6c983d018cf06f7c44be9820e9f3ec7e6776e2b8ac9a6c87f`；八步 readability 均 **0 mechanical problems**；deep-check **ok（8 steps）**；zh-check **all clear**；本章英文及 Steps 1–5、8 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- 定向矩阵：`.bot/out/omni138/report.json` 为 **40 stage entries、178 states（含 10 reduced）、40 drawer states，M=5／S=0／F=0／X=0，failures=[]**。覆盖英中桌面、中文 390 px、direct／previous、reduced motion 和英中三宽抽屉；最低桌面字 **10.6425 CSS px**，最低手机字 **11.0 CSS px**，手机 controls 最大底边 **843.03125 < 844**。
- 代表图：`.bot/out/omni138/s1-zh-390-direct-p4.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过；真实儿童冷读、真实模型／GPU／部署、辅助技术和全站回归未运行。

## 协调基线，不由本轮改写

固定 `ef82fe9` 的完整 EVAL 为 **NO-GO**：R1–R5 **80/80**、机制 R6 **16/16**、原十个非视觉项 **158/160**、原 #4/#5 **32/32**、原十二项 **190/192**。Step 1 的 #1 和 #10 各为 1 分，对应 Omni-67 和 Omni-48；Omni-66 同时开放。Omni-46 已关闭。后续作者提交不继承这个 verdict，也不自行核销 finding。

## 本轮作者修复，待协调固定复审

- `6f53cbc`：修正 Steps 4–5 的 Fast AR 时序。
- `9ae66a2`：修正 Step 1 时序，补请求路线 locator 和生成规模算例。该提交由 `6216582` rebase 到 `04be539` 后得到。
- 范围只有 Omni 11 Steps 1、4、5，对应双语 deep、MDX 出处、数字常量、生成 transcript 和定向证据。Steps 7–8、Ch.12、Omni 13／14／15、其他书和第 1 本受保护英文原文未改。

| 步 | 作者 R1–R5 /10 | 作者机制 R6 /2 | 作者原十个非视觉项 /20 | R1 小学生复述 | 未决非视觉洞 | 待评 |
|---|---:|---:|---:|---|---:|---|
| 1 | 10 | 2 | 20 | Slow 先采样；Fast 第 0 次重置后得到 c0，再选 c1–c9。22 个生成帧约 1.022 秒，要 220 次 Fast 调用。 | 0 | 原 #4/#5、协调复审、PNG 目视 |
| 4 | 10 | 2 | 20 | Slow 先采样，Fast 第 0 次重置并传数，再出现 c0 和另外九个 codes。 | 0 | 原 #4/#5、协调复审、PNG 目视 |
| 5 | 10 | 2 | 20 | Fast 先清空内层 KV，再进入下一次 Slow 输入；Slow 仍保留之前的工作。 | 0 | 原 #4/#5、协调复审、PNG 目视 |

这些分数是作者复评，不是协调新增分。两个独立只读复审分别对 Step 1 和 Steps 4–5 给出 **PASS、0 非视觉洞**，并复核了移动 deep 排版调整后的出处完整性。当前模型不能读取 PNG，原 #4/#5、原十二项新总分和整章 GO 不由本轮自行判定。

## 修复内容

- **Omni-48：** Steps 1、4 统一为 Slow sample → reset＋Fast call 0 → `sem_id/c0` → Fast calls 1–9。Step 1 保留独立的 `c0` 和 `c1–c9` 相位。Step 5 先重置 Fast KV，再进入下一次 Slow 输入。十次 Fast 调用、十一行存储和十行送 vocoder 保持不变。
- **Omni-66：** Step 1 顶部显示 `preprocessing → tts_engine → vocoder`，标明本章位于 `tts_engine`，并说明 vocoder 把 codes 变成声音。
- **Omni-67：** 新增构造的 22 个非结束接受帧：`22 × 2,048 = 45,056` 个采样点，约 1.022 秒，对应 22 次 Slow 采样和 220 次 Fast 调用。图上给出 `2 × 4 × 8 × 8 × 4 = 2,048`，脚注排除结束工作并声明不是实测延迟。该算例独立于参考声音的 22 帧补位例子，没有搬入 Step 7 的 40 帧开窗。

## 硬门与证据

- `npm run build`：60 页通过。全章八步 `readability`：0 机械问题。`deep-check 11`、`zh-check`、英中全章 360／390／430 px `mobile`、`git diff --check` 均通过。
- transcript 连续两次 SHA-256 相同：`c92cdd4d4679c2a6314da1845e013ff063f36f7d88c9d67d73374fc4e984eed9`，共 **2,313 词**。无 caption、文字出界、重叠或文本规则报告。
- 动画矩阵覆盖 Steps 1／4／5 × 英文桌面／中文桌面／中文 390 px × 直接 URL／前步入口，共 **18 个组合、132 个状态、114/114 个机制转变**。最低 **10.806 CSS px**，重叠和 SVG 出界均为 0。报告在 `.bot/out/omni48-s1-*`、`omni48-s4-*`、`omni48-s5-*`。
- Steps 1／4／5 的双语 deep 在 1440 和 390 px 共 **12 个打开抽屉视图**全部通过：counter 和 `aria-expanded=true` 正确，页面和抽屉横溢、KaTeX error、raw math、缺失目标文本均为 0。报告在 `.bot/out/omni48-deep-1440/` 和 `.bot/out/omni48-deep-390/`。
- 代表截图：`.bot/out/omni48-s1-en/s1-p3.png`。未声称看过 PNG 或视觉通过。未跑全站回归、真实 Fish／SGLang-Omni、模型、GPU、音频质量评测或主人最终验收。

## 剩余

Omni-48／66／67 等协调固定复审，不自行销项。原 #4/#5、图像能力复审、整章 verdict 和主人最终视觉验收仍待。按 direction 停下，不提前处理 Omni-49～65，不开第 16／17 章。

## 2026-12-17 · Omni-74 徽标范围（lane k1）

- Steps 1／2／3／6／8／9／10 只有渐亮或焦点回顾，Step 7 只渐亮固定窗口卡，不再显示 `loops／循环`；Steps 4／5 的机制对象保留徽标，十步在 reduced-motion 下都隐藏徽标。底层演示未改。
- general reviewer 给第 7–12 章 **scoped GO**。本组审计 **100 entries**，本章占 **20 entries**，`failures=[]`；build 139 页、transcript、readability、deep-check、zh-check、英中目标 mobile 全过。
- 这是徽标归属修复，不把上述静态结果或焦点回顾重新记为机制动画满分；原评分不变。PNG 目检、真实儿童冷读和全站回归未运行。Omni-74 全书范围保持开放。
