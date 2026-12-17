# 第 16 章评分卡 · Recover a false barge-in

## 2026-12-17 作者 scoped 复审 · Omni-192 Step 3 与相邻接缝

**general reviewer 跟进终审 scoped GO，must-fix 0；Omni-192 留给协调固定复审。** Step 3 与 Step 2→3→4 接缝易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。R1 小学生复述：暂存的回答等两次语音开始都没有识别出话，再重新播放。

- Step 2 准入的生效识别器类型是 `openai_transcription`；恢复检查读取另一组身份：S1、S2 这些语音开始 ID 的 final 和 `active_reply_turn = 1`。S1、S2 不是识别器 ID。手机保留准入类型、turn 1、恢复读取和 `no earlier group (None)`，事件卡继续展示输入组。
- 恢复条件不变：等待集合为空、没有非空 final、同一 active turn、没有更新的已确认输入；origin 仍不做相等比较。成功路径没有 fence 或取消，Step 4 才进入非空 final 的删除和取消分支。
- 初审发现中文 deep 写「用对号」而中文手机实际写「通过」；改为「手机标出准入类型已通过」后复审通过。build **139 页**；transcript **5 steps、0 flags**；Step 3 英中三宽 mobile、readability、deep-check 全过。截图在 `.bot/out/omni192-step3/`；当前模型和 reviewer 均不能读取 PNG，未声称视觉通过。真实儿童冷读、真实 session／ASR／模型／GPU、辅助技术和全站回归未运行。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 3 | 12 | 暂存的回答等两次语音开始都没有识别出话，再重新播放。 | 24 | 0 / 0 | GO · Omni-192 作者材料 |

## 2026-12-17 作者 scoped 复审 · Omni-192 Step 1 与 Step 1→2 接缝

**general reviewer 跟进终审 scoped GO，must-fix 0；Omni-192 留给协调固定复审。** Step 1 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。R1 小学生复述：咳嗽让回答 A 的声音停止，两段没听的声音被丢弃，已听的一段保留，空识别不启动新回答。

- 事件链现在分开：Dialog 发出 `interrupt[A]`，graph/pacer 在交付控制前 fence A3，Dialog 请求取消对应的本地 LLM/TTS task，设备停止 A 的播放并丢弃未播放的 A2，已听 A1 保留。取消只写 `cancel requested`，不展示完成、资源释放或新的模型历史提交。
- 初审发现手机红色 `drop / stop / cancel request` 与 `delivery≠play` 碰撞。删除重复的底部交付标签，保留完整红色含义；A2 的 `delivered` 和 A3 的 `unsent` 卡继续区分交付与播放，双语 deep 同步说明。
- build **139 页**；transcript **5 steps、0 flags**；Step 1 英中三宽 mobile、readability、deep-check、`WAIT=23000` zh-check 与 `git diff --check` 全过。截图在 `.bot/out/omni192-step1-final/`；当前模型和 reviewer 均不能读取 PNG，未声称视觉通过。真实儿童冷读、真实 session／ASR／模型／GPU、辅助技术和全站回归未运行。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 1 | 12 | 咳嗽让回答 A 的声音停止，两段没听的声音被丢弃，已听的一段保留，空识别不启动新回答。 | 24 | 0 / 0 | GO · Omni-192 作者材料 |

## 2026-12-17 作者 scoped 复审 · Omni-185 Step 3 与相邻接缝

**general reviewer 跟进终审 scoped GO，must-fix 0；Omni-185 留给协调固定复审。** Step 3 与 Step 2→3→4 接缝易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。R1 小学生复述：两次语音开始都没有识别出话，所以暂存的两段回答声音重新播放。

- `reply context` 现在直接说明「A 是当前回答，没有更早语音组」，桌面保留 `active_reply_turn=1` 和 `active_reply_origin_group_id=None`。手机写 `no earlier group (None)`，例句行保留 turn 1。恢复仍要求等待集合为空、没有非空 final、同一 active turn 且没有更新的已确认输入；origin 不做相等比较。
- 初审指出 `origin` 和 `None` 在手机上仍无白话；修正后复审通过。Step 2 的 Run S、request R、两段暂存和 Step 4 的非空 final 接缝不变，没有改回已关闭的 Omni-183 机制。
- build **139 页**；transcript 连跑同 SHA-256 `0c5a6e9fd38c8b3a4dcbe0ab96caf77212058f64edcb9a4e624962615d3e3d7f`、**5 steps、0 flags**；全章英文 mobile、Step 3 中文三宽 mobile、readability、deep-check、`WAIT=23000` zh-check 与 `git diff --check` 全过。截图在 `.bot/out/omni185-step3-final/`；当前模型和 reviewer 均不能读取 PNG，未声称视觉通过。真实儿童冷读、真实 session／ASR／模型／GPU、辅助技术和全站回归未运行。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 3 | 12 | 两次语音开始都没有识别出话，所以暂存的两段回答声音重新播放。 | 24 | 0 / 0 | GO · Omni-185 作者材料 |

## 2026-12-17 作者 scoped 复审 · Omni-185 Step 2 与相邻接缝

**general reviewer scoped GO，must-fix 0；Omni-185 留给协调固定复审。** Step 2 与 Step 1→2→3 接缝易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。R1 小学生复述：一种方式让回答等待并留下两段声音，另一种让回答停止并丢掉那两段声音。

- `policy` 改为用咳嗽的开始和 final 事件解释：它让回答 A 等待、恢复或停止，同时给语音开始分组并跟踪回答 turn。桌面和手机保留同一决定集合，`yield_output` 仍只暂停声音，不取消模型工作。
- Run S 的生效组件契约、sources、policy 和两段暂存不变；Run U 的替换 kind 仍走普通 `INTERRUPT`。没有改回已关闭的 Omni-183 机制，也没有改 Steps 4–5。
- build **139 页**；transcript **5 steps、0 flags**；Step 2 英中三宽 mobile、readability、deep-check、`WAIT=23000` zh-check 与 `git diff --check` 全过。截图在 `.bot/out/omni185-step2/`；当前模型和 reviewer 均不能读取 PNG，未声称视觉通过。真实儿童冷读、真实 session／ASR／模型／GPU、辅助技术和全站回归未运行。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 2 | 12 | 一种方式让回答等待并留下两段声音，另一种让回答停止并丢掉那两段。 | 24 | 0 / 0 | GO · Omni-185 作者材料 |

## 2026-12-17 作者 scoped 复审 · Omni-185 Step 1 与 Step 1→2 接缝

**general reviewer 跟进终审 scoped GO，must-fix 0；Omni-185 留给协调固定复审。** Step 1 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。R1 小学生复述：咳嗽让回答 A 停下。咳嗽没有识别出话，所以没有新回答，A 剩下的两段声音也没有播出。

- 开场先写「回答 A 播放时咳嗽」和 A1/A2/A3 的位置。桌面先显示角色的白话工作，事件到达时才出现 VAD、ASR、Dialog、LLM/TTS 等缩写；手机也保留这些紧凑定义。ASR 明确是 `segment → final text`，Dialog 是 reply owner，fence 是交付前丢弃输出。
- 初审指出具体咳嗽晚于抽象角色、ASR 文字模糊 partial/final、手机与 reduced-motion 终态漏定义；逐项修正后复审通过。手机保留 final=完成文字、Dialog 管 A、LLM 写文字、TTS 生成声音、未交付的 A3 被丢弃、无 prompt 或新工作。
- build **139 页**；transcript **5 steps、0 flags**；Step 1 英中三宽 mobile、readability、deep-check、`WAIT=23000` zh-check 与 `git diff --check` 全过。截图在 `.bot/out/omni185-step1-final/`；当前模型和 reviewer 均不能读取 PNG，未声称视觉通过。真实儿童冷读、真实 session／ASR／模型／GPU、辅助技术和全站回归未运行。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 1 | 12 | 咳嗽让回答 A 停下；没有识别出话，所以两段声音没播，也没有新回答。 | 24 | 0 / 0 | GO · Omni-185 作者材料 |

## 2026-12-17 协调固定复审 `93121db174` · Omni-184 Step 5

**Step 5 与 Step 4→5→Ch.17 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞；Omni-184 的已审 ASR 失败清理范围关闭。** 不扩其他步、后续提交或全章，Omni-195～197 保持开放。

- 同一 S2 请求沿 ASR HTTP 500、finished task 保存 error、output read 失败、取消 ASR task 与 `client.aclose()`、node close、output-routing error 到 graph close；S2 不清 `active_reply_turn`，不调用 reply-finish，A 不恢复。
- 固定 build **139 页**；目标 readability／deep／zh／英中三宽 mobile 与 transcript 检查完成。协调审计 **12 entries、102 stage states、12 deep states、failures=[]**，最低可见字 **10.130859375 CSS px**，手机 controls 最大底边 **843.203125 px**，代表实图已目检。
- 独立只读子代理因 API key 未授权未运行；真实儿童冷读、实时动画 pacing、真实 SGLang Omni／模型／GPU／session 与辅助技术验证未运行。证据 `state/coord-1217-1320-review/fixed-review.md`。

## 2026-12-17 协调固定复审 `836a3bea4d` · Omni-183 Steps 2／3

**Steps 2／3 与 Step 1→2→3→4 接缝各 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞；Omni-183 关闭。** 本范围只确认 recovery 身份、替换后的 recognizer／stream 归属及取消清理因果链，不扩其他步、后续提交或全章。

- Step 2 把 recovery 后的新回答与原有 pending turn 绑定讲清：替换 recognizer 不等于另起一个无主的回答；Step 3 接着展示新 stream 的归属、旧工作的取消及完成条件，读者能沿同一请求身份走完恢复路径。
- 固定 build **139 页**；transcript 双跑同 SHA-256 `63489eb945e35da634592cc00c0350120e9d89dae031584747f9b271ee4aee09`，目标 readability／deep／zh／英中三宽 mobile 通过。协调审计覆盖英中桌面、中文手机 direct／previous、reduced-motion 与双语抽屉；代表实图已目检。k1 当前审计的 10 个失败逐条核对为旧文案或旧探针断言，未形成内容洞。
- 独立只读子代理因 API key 未授权未运行；真实儿童冷读、实时动画 pacing、真实 SGLang Omni／模型／GPU／session 与辅助技术验证未运行。证据 `state/coord-1217-1240-review/fixed-review.md`。

## 2026-12-17 作者 scoped 复审 · Omni-191 Step 1 与相邻接缝

**general reviewer 终审 scoped GO，must-fix 0；finding 留给协调固定复审。** Step 1 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、显示洞 **0**。Ch.15 Step 9→Step 1 和 Step 1→2 的对象、计数与路线连续。R1 小学生复述：恢复关闭时，咳嗽让回答 A 停下。空识别先让输入等待，但没有新 prompt，A 不恢复；「停止」则让回答 B 开始。

- 普通路径先演 VAD 的 `speech.started` 直达 Dialog，PCM 同时进入 VAD 和 ASR，ASR final 再进入 Dialog。Dialog 打断 A 后，graph 先删除 A3，再取消对应的本地 LLM/TTS task；浏览器丢弃已交付但未播放的 A2，A1 保持已播放。
- 成功的空 final 依次产生 `turn.queued` 和 `turn.empty`，没有模型历史用户消息或新 prompt。独立的非空 final「停止」创建回答 B。末相和 reduced-motion 保留打断、A3 删除、task 取消、A2 丢弃、final 和 queued/empty 的完整链。
- 十相依次改变角色、A2/A3、颜色、定义与分支。橙色的等待对象只在前五相存在，红色的丢弃／取消对象从第 3 相出现；色块同步显示。PCM、三个逻辑声音段和 `3−1=2` 都有白话或算式。双语 deep 与 MDX 对齐 pinned 源码和独立对照。
- `.bot/out/omni191-audit/report.json`：**22 entries、94 stage states、8 deep states、`failures=[]`**。覆盖英中桌面 direct／previous、英中 390 px direct／previous、英中 360／390／430 px reduced-motion 和双语抽屉。探针逐相检查对象状态、色块、ARIA、now／branch 卡片包含、CTM 实际字号和手机 controls；负控能检出错误的 A2 状态。最低可见字 **10.578407 CSS px**，手机 controls 最大底边 **843.203125 < 844**。
- build **139 页**；transcript 连跑同 SHA-256 `33c40ffa9be9d3d3b571bbcb491612b32ef73130c1810089df5847181e643d3e`、5 steps、0 flags；Step 1 readability、deep-check、英文全章 mobile、中文 Step 1 三宽 mobile、`WAIT=23000` zh-check 和 `git diff --check` 全过。真实儿童冷读、真实 session／ASR／模型／GPU、辅助技术和全站回归未运行；当前模型不能读取 PNG，未声称视觉通过。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 1 | 12 | 恢复关闭时，咳嗽让回答 A 停下。空识别先让输入等待，但没有新 prompt，A 不恢复；「停止」则让回答 B 开始。 | 24 | 0 / 0 | GO · Omni-191 作者材料 |

## 2026-12-17 作者 scoped 复审 · Omni-184 Step 5 与 Step 4→5 接缝

**general reviewer 终审 scoped GO，must-fix 0；finding 留给协调固定复审。** Step 5 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、显示洞 **0**。R1 小学生复述：第二段语音识别失败后，程序先关掉识别器，再关掉整个对话；两段暂存声音没有播出，旧回答也没有被标成完成。

- 另起失败分支，回到 Step 4 起初的暂存回答。S1 的 final ID 记录从 `—` 变为 S1，S2 的 HTTP 500 不产生 final。read 请求被取消并拒绝，不是回答 A 的 turn 取消。
- ASR node 先取消 task 并执行 `client.aclose()`，再关闭 node；router 随后才读到错误并开始 graph close。其余本地 task 随后取消，A2／A3 被丢弃，`held_turn=None`，graph 在 A 未完成的绑定状态下被移除。
- 手机用四条紧凑记录保留同一顺序和相位变化，红色表示关闭及被删输出或工作，橙色只表示暂存输出。没有虚构迟到的 S2 final；只声明 task 取消和输出清理，没有 ASR 专用的关闭后游标检查。
- `.bot/out/omni184-audit/report.json`：**12 entries、102 stage states、12 deep states、`failures=[]`**。覆盖英中桌面 direct／previous、中文 390 px direct／previous、英中 360／390／430 px reduced-motion 和双语抽屉。最低可见字 **10.130859375 CSS px**，手机 controls 最大底边 **843.203125 < 844**。
- build **139 页**；transcript 为 **5 steps、0 flags**；Step 5 readability、deep-check、英文全章 mobile、中文 Step 5 三宽 mobile、`WAIT=23000` zh-check 和 `git diff --check` 全过。真实儿童冷读、真实 session／模型／GPU、辅助技术和全站回归未运行；当前模型不能读取 PNG，未声称视觉通过。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 5 | 12 | 识别器出错后，程序先关识别器，再关整个对话；两段声音没播出，回答也没被标成完成。 | 24 | 0 / 0 | GO · Omni-184 作者材料 |

## 2026-12-15 作者 scoped 复审 · Omni-144 Step 2 与 Step 1→2→3 接缝

**作者材料，finding 保持开放，不转成协调 verdict。** 独立 reviewer 终审 **GO**：Step 2 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**，Step 1→2→3 接缝通过。初审与后续复审曾指出 unsupported 输入、来源范围、手机身份、A1 状态回退、术语负荷、输出焦点和色块缺口；均已修复后复核。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 2 | 12 | 一种语音转文字方式让回答等着，还留下两段声音；另一种让回答停下，丢掉那两段。 | 24 | 0 / 0 | GO · Omni-144 作者材料 |

- 同一构造请求 R 进入独立运行 S／U。两者都开启内部选项、使用自动 turn detection 并保留 `reply_owner = Dialog`。S 使用整段结束后返回 final 的 `openai_transcription`，创建 sources 和 policy，再由 `speech.started[S1]` 触发 `yield_output`，A1 已听完，A2／A3 暂存，模型工作继续。U 使用固定测试里的 `streaming_transcription` 替代品，ASR predicate 失败，没有 sources 或 policy，走普通 `INTERRUPT`，A2／A3 没听到并请求取消旧工作。
- Step 3 保留 Run S、request R 和 S1，phase 0 即为 A1 已听完、A2／A3 暂存，不再把 A1 回退成播放中。手机保留同一身份和结果，A2／A3 仅在状态相同处合行。
- 图、policy、Dialog、整段 ASR、turn detection 和 `yield_output` 均在首次使用处用大白话解释。输出相高亮跟随变化的运行，蓝／橙／红三色各有独立色块。剩余 resolver predicate 明确标为舞台不展开，并列出 `overflow = "block"`、改道事件、`SESSION_CONTROL_INTERNAL` 和 `SEGMENTATION_MODE` 的出处。
- `.bot/out/omni144-audit/report.json`：**31 entries、91 stage states、3 reduced、4 seam、8 drawer states，72/72 mechanism changes，M=1／S=0／F=0／X=0，failures=[]**。最低可见 SVG 字 **10.80625 CSS px**；67 个手机状态最低字 **11.83646 CSS px**，controls 最大底边 **841.890625 < 844**。抽屉焦点、展开、document／drawer／KaTeX／table 横溢检查全过。
- build **137 页**；transcript 连跑均 **5 steps、0 flags**，SHA-256 同为 `6f013b8baa3fe5573f2ec96ac5017f3084af47e632642fbcba1d95bd77646bcf`；五步 readability 均 **0 mechanical problems**；deep-check **ok（5 steps）**；zh-check **all clear**；本章英文、中文及 Step 2 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- 本评分卡只覆盖 Step 2 与相邻接缝，不给 Steps 1、3、4、5 新的独立内容分。真人儿童冷读、PNG 目检、真实模型／GPU／部署、辅助技术和全站回归未运行。

## 2026-12-15 协调固定复审 `75813951` · Omni-144 Step 2

**Omni-144 关闭。Step 2 与 Step 1→2→3 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** 不扩全章，后续提交不继承本 verdict。

- 协调主线程核对同一请求 R 的独立 S／U 运行、准入条件与 `E=O∧A∧G`：支持图创建 sources／policy 并走 `yield_output`，不支持图走普通 `INTERRUPT`；Step 3 保留 R、S1 与 A1 已听完的身份和状态。
- 固定 build **137 页**；readability、deep-check、zh-check、英中目标 mobile 通过；transcript 双跑同 SHA-256 `6f013b8baa3fe5573f2ec96ac5017f3084af47e632642fbcba1d95bd77646bcf`。
- 协调审计 **13 stage entries、101 stage states、8 deep entries、failures=[]**；最低可见 SVG 字 **10.80625 CSS px**，手机 controls 最大底边 **841.890625 < 844**。
- 主线程实读中文手机 Step 2 与英文桌面 Step 3 代表图，未见文字碰撞、出界或纵向阅读断裂。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。

## 2026-12-17 · Omni-74 徽标范围（lane k1）

- 五步都改变回答声音、policy、识别组或模型工作的状态，正常模式继续显示 `loops／循环`；五步在 reduced-motion 下都隐藏徽标。底层恢复机制未改。
- general reviewer 给第 13–18 章 **scoped GO**。本组审计 **82 entries**，本章占 **10 entries**，`failures=[]`；build 139 页、transcript、readability、deep-check、zh-check、英中目标 mobile 全过。
- 这是徽标归属修复，原评分不变。PNG 目检、真实儿童冷读和全站回归未运行。Omni-74 全书范围保持开放。
