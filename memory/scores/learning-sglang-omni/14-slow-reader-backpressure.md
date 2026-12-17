# 第 14 章评分卡 · When the client reads too slowly

## 2026-12-17 协调固定复审 `4cb7528ba9` · Omni-182 Step 4

**Step 4 与 Step 3→4→5 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞，Omni-182 关闭。** 固定 clean detached `4cb7528ba98ce72a6d99b0ef0f5d065319d031fc`，不扩其他步、后续提交或全章。

- 英中 `previous` 入口的 phase 0→1 真实过渡已分别采样，旧／新读出卡不再叠字；中文静态标签交叠也已消除。稳定帧、过渡帧与代表截图共同支持本次显示结论，不再以稳定帧代替过渡验证。
- 固定 build **139 页**；目标 readability、英中 360／390／430 px mobile 与 `git diff --check` 通过。协调审计 **10 个 previous-entry 过渡样本、8 个稳定状态，`overlaps=[]`**；Steps 4／5 不显示 `loops／循环`，其余正常机制步及 reduced-motion 的徽标规则保持。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读、实时动画 pacing 和真实连接／模型／GPU／辅助技术验证未运行。证据 `state/coord-1217-1520-review/fixed-review.md`、`k1-audit/`。

## Omni-58 作者返工（2026-12-16）

本单元只改 Step 7 的协议归属、响应时点和手机布局，以及相邻接缝。`partial_audio=true` 和 `action=discard` 现在只出现在 HTTP SSE 卡；Speech WebSocket 单独演 `error → audio.done(error=true)`，不共享 SSE 字段。首段 HTTP 503、SSE error、raw 提前结束和 WebSocket 完成消息按 `request accepted → first audio ready → HTTP response starts` 排清。舞台、双语 deep 和 MDX 也说明 admission 拒绝与交付上限淘汰共用 `The request queue is full.`，不能只凭这句话分辨哪个队列。

**general reviewer 首轮 NO-GO（12/12、21/24、1 内容洞），指出响应边界、中文量词、opacity 探针和报告元数据问题；全部修正后，跟进终审 scoped GO：Step 7 与 Step 6→7→8 接缝易读 12/12、原十二项 24/24、0 内容洞、0 个已观察最终显示洞（DOM／几何）。** 这是作者材料，不是协调 verdict；Omni-58 保持开放。

| 步／接缝 | R1 小学生复述 | 易读 /12 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---|---:|---:|---:|
| 7（含 Step 6→7→8 接缝） | HTTP 响应还没开始时，读者收到 503；声音已经发出后，SSE 让读者丢掉它，raw 提前结束，WebSocket 先发 error 再发完成消息。 | 12 | 24 | 0 / 0 |

- 六相依次展示 HTTP 503、SSE error、仅 SSE 字段、WebSocket error、`audio.done(error=true)` 和 raw 提前结束。手机使用同一顺序的 292-unit 紧凑舞台，direct／previous／reduced 都保留完整协议归属。
- 最终 `.bot/out/omni172-delivery-chain/report-omni58-final.json` 的元数据为 `finding: Omni-58`，内容是 **18 stage entries、98 states（含 direct／previous／reduced）＋8 deep states、failures=[]**。最低桌面／手机字 **10.890967／10.760381 CSS px**，手机 controls 最大底边 **843.203125 < 844**。opacity 使用 `getComputedStyle` 逐相核验。
- 硬门：build **139 页**；Ch.14 transcript 连跑同 SHA-256 `a6be80d4306c550fbe20219508a5ac0d7782cdd1a89a298cc0877db84afeb117`、8 steps、0 flags；Step 7 readability **0 mechanical problems**；deep-check 8 steps；英文全章 mobile、中文 Step 7 mobile、zh-check 和 `git diff --check` 全过。
- 代表图 `.bot/out/omni172-delivery-chain/omni58-final-s7-zh-390-direct-p5.png`。当前模型和 reviewer 均未读取 PNG，未目检或声称视觉通过；真实儿童冷读、真实 SSE／WebSocket／raw 连接、模型、GPU、辅助技术和全站回归未运行。

日期：2026-11-27。

## 协调基线与本轮边界

协调人对 `5e92976…6e190ef` 的内容结论是：R1–R5 **80/80**，原十个非视觉项 **160/160**，静态原 #4/#5 **32/32**，原十二项 **192/192**。当时八步都没有机制动画，机制 R6 为 **0/16**。

协调人随后复审 `d1a9278…cbdb0f5`，把机制 R6 改为 **14/16**。`58c960c…955e518` 关闭第 1 步的开场状态矛盾和八处 transcript 差异后，机制 R6 升为 **15/16**。

协调人复审 `bfc6517…0f4cba0`，确认第 6 步失败框已从 `12 B queued audio` 改为 `12 B → 0 B`，并保留两种条件中止路径。机制 R6 保持 **16/16**，八步均 **2/2**；R1–R5 **80/80**、原十个非视觉项 **160/160**、静态原 #4/#5 **32/32**、原十二项 **192/192** 只作历史基线。

**固定 `968eb98` 的协调 verdict：桌面字号返工 GO，完整 EVAL 仍 NO-GO。** R1–R5 **80/80**、机制 R6 **16/16**、原十个非视觉项 **160/160**、原 #4/#5 **31/32**、原十二项 **191/192**。Omni-02 的本章部分已关闭；Omni-37 使 Step 7 原 #4 保持 **1/2**、原十二项保持 **23/24**。

本轮只返工 Step 7 的 Omni-37。SSE error 出现后，下一相在同一个 reader／stream 下补出 `partial_audio=true · audio sent` 与 `action=discard · reader drops it`，随后才展示 raw 响应流提前结束。caption 和双语 deep 使用同一字段与含义，其余七步未改。作者复评 Step 7 为 R1–R5 **10/10**、机制 R6 **2/2**、原十二项 **24/24**、内容洞 **0**，但这是待固定复审的作者结果，不自行关闭 Omni-37 或把全章记成协调 GO。

## 逐步评分

| 步 | R1 小学生复述 | 固定协调 R1–R5 /10 | 协调机制 R6 /2 | 固定 `968eb98` 协调原分 /24 | 未决内容洞 |
|---|---|---:|---:|---:|---:|
| 1 | 生成比播放快，读者取走 4 秒后，6 秒未读声音还留在 API 进程。 | 10 | 2 | 24 | 0 |
| 2 | 一个 API 进程把各流的消息字节加在一起限额，文字不计入。 | 10 | 2 | 24 | 0 |
| 3 | 读者取走消息会把空闲钟归零，生成新消息不会。 | 10 | 2 | 24 | 0 |
| 4 | 总量超限后，最久没读的流先失败，不是积压最大的流先失败。 | 10 | 2 | 24 | 0 |
| 5 | 两路老流依次失败，总量才回到上限以内。 | 10 | 2 | 24 | 0 |
| 6 | 超过上限会让整条流失败，只有还在生成时才中止生成。 | 10 | 2 | 24 | 0 |
| 7 | 首音前 HTTP 返回 JSON 503；发出声音后，SSE error 告诉读者声音已发并让其丢弃，raw 响应流提前结束。 | 10 | 2 | 23 | Omni-37，作者已返工待审 |
| 8 | 关闭会清掉队列和积压，但 abort 消息没送到时，工作记录可能继续占住流 ID。 | 10 | 2 | 24 | 0 |
| 合计 |  | **80/80** | **16/16** | **191/192** | **1 个既有项待固定复审** |

本轮 Step 7 作者复评的原 #4/#5 为 **4/4**，依据是双语逐相 DOM、counter／phase 身份、文字重叠和 SVG 出界检查；当前模型不能读取 PNG，不能把这项作者复评称为图像验收或协调核销。

第 1／6 步的 R6 未决项均已由协调人读取相位实图后关闭。

## 八步动画

- 第 1 步：10 秒声音先全部等待；读者取走 4 秒后，条形图留下 6 秒，再显示标签和 `576,000 B` 算式。卡片和条形图使用同一相位，标签在缩放结束后出现。
- 第 2 步：流 A 的 6 B、流 B 的 10 B 依次计入共享总量；灰色文字不计入。
- 第 3 步：左图读取后变成 4 B、idle 0 s；右图新增后变成 12 B、idle 仍为 2 s。
- 第 4 步：先新增 4 B 超过 12 B 上限，再让最久没读的 `req-idle` 失败，扣掉 4 B 后回到 12 B。
- 第 5 步：三幅面板依次显示 16 B、14 B、10 B；`req-oldest` 和 `req-older` 依次失败，最后显示两个失败流。
- 第 6 步：运行中面板先把排队声音从 12 B 清为 0 B，再显示 abort；已完成面板随后发生同一失败，显示没有生成器可中止。
- 第 7 步：首音前 JSON 503 保持在舞台上，随后依次出现 SSE error、同一 reader／stream 的 `partial_audio=true` 与 `action=discard` 及白话解释，最后出现 raw 响应流提前结束。
- 第 8 步：提前关闭先把 12 B 清为 0 B，再显示 ID 可能保留；上限失败案例随后释放错误队列，也显示 ID 可能保留。

每步循环播放并在末相位停留。`prefers-reduced-motion: reduce` 直接显示完成场景；切换步骤会取消旧的 `requestAnimationFrame`。

## 验证记录

- `npx astro --config .astro/local.config.mjs build`：60 页，通过。
- `WAIT=6000 BOOK=omni ONLY=14 npm run transcript -- http://localhost:4325/learning-sglang`：8 步，无布局问题；生成文件已提交。
- `BOOK=omni ONLY=14 npm run readability`：8 步，0 机械问题。
- `BOOK=omni ONLY=14 npm run mobile -- http://localhost:4325/learning-sglang`：英文全章在 360、390、430 px 通过。
- `BOOK=omni ONLY=14 STEP=1 LANG=zh npm run mobile -- http://localhost:4325/learning-sglang` 和 `STEP=6`：360、390、430 px 的布局和字号门均通过。
- `WAIT=6000 BASE=http://localhost:4325/learning-sglang BOOK=omni ONLY=14 node scripts/zh-check.mjs .bot/out/omni14-review/zh-check`：8 步通过。
- `BOOK=omni node scripts/deep-check.mjs 14`：通过。
- `node .astro/check-omni14.mjs`：第 1 步依次显示 10 秒等待、4 秒已读／6 秒等待、标签和算式；第 6 步依次显示两个 12 B 初始框、运行中面板 `12 B → 0 B`、两个清零框和两种条件中止。结果在 `.bot/out/omni14-review/phase-check.json`。
- 独立只读冷读：第 1／6 步没有剩余文本或 DOM 事实阻塞。协调人随后在 `bfc6517…0f4cba0` 的相位实图中确认两项修复，机制 R6 为 **16/16**。
- 协调人在固定 `0f4cba0` 快照完成 60 页 `build`、8 步 `readability`、`deep-check 14`、pinned-identical `transcript`、英中全章 360/390/430 px `mobile`、中文第 1／6 步字号门和 `zh-check`，全部通过；另读取英文第 6 步五个相位及中文手机第 1／2／4 相位，共 8 张新 PNG。
- `git diff --check`：通过。
- 本轮最终 `npm run build`：60 页通过；八步 `readability` 为 0 机械问题；英中全章 360／390／430 px `mobile`、中文逐步字号门、`deep-check 14`、`zh-check` 和 `git diff --check` 均通过。
- 默认 transcript 连续两次逐字一致并与 pinned 无差异：**2,302 词**，SHA-256 `070b24bc84a94f1c76e362db7d4f3f16e0b49b9ba1f95876f3dc98e897c458ba`。
- 可重跑脚本 `.bot/out/omni14-phase-audit.mjs` 覆盖 **34 个桌面相位**，报告为 `.bot/out/omni14-phase-audit/report.json`，代表图为 `.bot/out/omni14-phase-audit/s2-p3.png`。当前模型不能读取 PNG，未声称已看图或视觉通过；协调实图复审和主人最终验收另计。
- Omni-37 返工后的最终 `npm run build`：**60 页**通过；八步 `readability`：**0 机械问题**；`deep-check 14`、`zh-check` 和 `git diff --check` 均通过。transcript 连续两次逐字一致：**2,306 词**，SHA-256 `0474b93abf85f061903eedd474b37fe0f75ec398d1386c05615c51a7e6b2e4c3`。
- 英中全章及中文 Step 7 的 360／390／430 px `mobile` 均通过。英中 Step 7 各有 **4 个桌面相位、3/3 个机制转变**，最低字号分别为 **10.891／12.207 CSS px**，重叠与 SVG 出界均为 **0**；报告在 `.bot/out/omni37-step7-audit/report.json` 和 `.bot/out/omni37-step7-audit-zh/report.json`。
- Step 7 英中 deep 在 1440／360／390／430 px 共 **8 个打开抽屉的视图**全部通过 counter、`aria-expanded=true`、字段与白话存在、无页面或抽屉横溢、无 KaTeX／raw-math 错误；报告在 `.bot/out/omni37-deep-audit/report.json`。

本地截图在 `.bot/out/omni14-review/`。协调评审证据目录为 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-omni14-0f4.WHQpnJ/`。本卡采用协调人已读实图的评分，不代替主人最终验收。

未跑全站回归、真实 SSE／WebSocket／raw-PCM 连接、模型或 GPU benchmark。代码出处仍固定到 `sglang-omni origin/main@9725235249df851281d4dc62a04b2d34b02ac0fe`。

动画源码提交：`6b2e42a…cbdb0f5`；第 1 步相位修正：`58c960c`；生成 transcript：`03f9b8d`；第 6 步失败状态修复：`bfc6517`。均已推送到 `origin/tutorials`。

## Omni-172 作者返工（2026-12-16）

本单元只改 Steps 1／3／5 的交付链和相邻接缝。三步骤都持续显示 `generator → coordinator queue（API 进程内、计入） → Coordinator.stream(): queue.get() → HTTP runtime/socket（不计入） → client`。Step 1 把 `10−4=6 s` 留在 coordinator 队列，Step 3 高亮读取面板并分开读取与新增，Step 5 保留两路失败和 `16→14→10 B` 的完整扣账。交付不等于播放。finding 不自行关闭，等协调固定复审。

| 步 | R1 小学生复述 | 作者易读分 /12 | 作者原十二项 /24 | 内容洞 | 已观察显示洞 | 最差两条 |
|---|---|---:|---:|---:|---:|---|
| 1 | 生成器做出 10 秒声音，读者取走 4 秒，还有 6 秒留在 coordinator 队列；交付不等于播放。 | 12 | 24 | 0 | 0 | #4 图自己说话 2/2；#5 颜色一个意思 2/2 |
| 3 | 读者取走 4 B，没读取的计时变 0；生成器新增 4 B，计时仍是 2 秒。 | 12 | 24 | 0 | 0 | #4 图自己说话 2/2；#5 颜色一个意思 2/2 |
| 5 | 最久没读的两路依次失败，总量从 16 B 变 14 B 再变 10 B，终于不超过 12 B。 | 12 | 24 | 0 | 0 | #4 图自己说话 2/2；#5 颜色一个意思 2/2 |

- 独立 general reviewer 初审只因 transcript 的旧 `client.py:206-220` 出处判 NO-GO；重生成后同一 reviewer 终审 **GO**。以上分数来自该 scoped 终审。
- 定向审计：46 个舞台入口、166 个舞台状态（含 reduced motion）、24 个双语 deep 状态，`failures=[]`。最低桌面字 10.629963 CSS px，最低手机字 10.760237 CSS px，手机 controls 最大底边 840.59375 < 844。
- build 137 页；transcript 连跑同 SHA-256 `98aa6d055a5719044f6786fe4a9e0d47d982fe5d200c8854ad556e8598c2daed`，8 步无 flag；readability、deep-check、zh-check、英中本章 mobile 和 Steps 1／3／5 中文字号门全过。
- 当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实连接、模型、GPU、辅助技术和全站回归未运行。

### Omni-172 跟进：容器、色块与阶段内边界

- 跟进 reviewer 终审 **GO**。桌面嵌套卡标签逐行显示，所有 `g[data-card]` 内可见文字都留在自己的卡片矩形内；Step 1 手机恢复等待／已读色块，Step 3 手机恢复排队声音色块。Steps 3／5 在台上补齐 API 进程位置和 `delivery is not playback`。
- `report-before-followup.json` 复现 **325 个失败**；`report-after-followup.json` 为 **46 个舞台入口、166 个舞台状态、24 个 deep 状态，`failures=[]`**。强制长标签负控在 Step 5 产生 **4 条 containment failures**，不声称该负控覆盖 Steps 1／3。
- 跟进 transcript 连跑同 SHA-256 `57537670e92930c4e5668972193e6475ce7d5aaf900a3baba39dbabe30176f45`，8 步无 flag。build、readability、deep-check、zh-check、英中 mobile 和 Steps 1／3／5 中文字号门全过。评分表 worst-two 均为 #4／#5 的 2/2，没有更低项；显示洞仅指 DOM／几何审计，不包括 PNG 目检。

## Omni-173 作者返工（2026-12-16）

本单元只改 Step 2 的字节口径和容量例。舞台写出 `COUNT = every top-level bytes value · key name irrelevant · nested values excluded`，手机保留同义短句。流 A 的顶层 `audio_waveform: 6 B` 计入，100 个字符与 `nested.audio_waveform: 6 B` 都计 0；流 B 用 `other_binary: 10 B` 证明键名无关，最终为 `6 + 0 + 0 + 10 = 16 B`。动画依次形成 `0 B → 6 B → 16 B`，再高亮共享总量。速率行补出 `96,000 B/s = 24,000 samples/s × 4 B/sample`。3.1 小时只描述合计未读内部声音：一路约 3.1 小时，N 路相等流每路约 `3.1/N` 小时，不是请求截止时间。双语 deep 另列独立的 N=2 平分例和 N=0 边界，不把不等的 A/B 当成平分例。finding 不自行关闭，等协调固定复审。

| 步 | R1 小学生复述 | 作者易读分 /12 | 作者原十二项 /24 | 内容洞 | 已观察显示洞 | 最差两条 |
|---|---|---:|---:|---:|---:|---|
| 2 | 一个服务程序只数消息顶层的二进制字节，文字和嵌套值不数；这些流共用约 3.1 小时未读声音的空间。 | 12 | 24 | 0 | 0 | R3 新词白话 2/2；#2 不假设 2/2 |

- 独立 general reviewer scoped **GO**，冷读范围为 sequential: all previous ready chapters + current transcript。上述分数来自该终审；内容洞为 0，显示洞只指 DOM／几何证据，不包括 PNG 目检。
- 基线 `report-before.json` 为 **300 failures**；最终 `report-after-final.json` 为 **18 stage entries、66 stage states（含 reduced motion）、8 deep states、`failures=[]`**。负控 `report-negative.json` 检出 **12 failures**，包括删除嵌套例和文字出框。最低桌面／手机字 **10.32625／10.760416666666666 CSS px**，手机 controls 最大底边 **814.40625 < 844**。
- build **138 页**；transcript 连跑同 SHA-256 `0804176098f2e64ef038ca8a50a80d5aa7245cb5024cae51f94595dd0e03b9b4`，8 步无 flag；readability 8 步 0 机械问题；deep-check、zh-check、英中本章 mobile 与 Step 2 中文字号门均通过；`git diff --check` 通过。
- 当前模型不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、外部 pinned source checkout 的独立复核、真实连接、模型、GPU、辅助技术和全站回归未运行。下一合格 P1 为 **Omni-174**。

## Omni-174 作者返工（2026-12-16）

本单元只改 Step 3 的 chunk 身份、读取空闲钟和相邻接缝。两图从 `old-1 = old-2 = 4 B` 开始。左图高亮的 `queue.get()` 取走 `old-1`，只剩 `old-2`，上次读取变成 2 秒，空闲归零。右图 `new-3` 带来 4 B 顶层 bytes，`old-1` 和 `old-2` 仍在队列，所以总量变成 12 B，上次读取和空闲钟不变。chunk 到来不能证明旧消息已读，交付不等于播放。蓝色只表示排队声音，读取动作改用中性描边、下划线和粗体。finding 不自行关闭，等协调固定复审。

| 步 | R1 小学生复述 | 作者易读分 /12 | 作者原十二项 /24 | 内容洞 | 已观察显示洞 | 最差两条 |
|---|---|---:|---:|---:|---:|---|
| 3 | 取走 old-1 会让等待时钟重新归零；新增 new-3 时 old-1 和 old-2 还在等待，所以时钟继续走。 | 12 | 24 | 0 | 0 | #3 数字来源 2/2；#5 颜色一个意思 2/2 |

- 独立 general reviewer 初审为 scoped GO，但 #3／#5 各 1/2，指出 `old-2` 大小只在 deep、蓝色同时表示排队和读取。补出两条旧消息的大小并改用中性读取提示后，reviewer 复评 live step 为 12/12、24/24，只剩生成 transcript 过旧。重生成后同一 reviewer 终审 **scoped GO**：12/12、24/24、内容洞 0、DOM／几何显示洞 0。真实儿童冷读未运行。
- 加强审计在初版前复现 **173 failures**，跟进项修复前另复现 **34 failures**。最终 `report-after-omni174-final.json` 为 **18 stage entries、66 stage states（含 reduced motion）、8 deep states、`failures=[]`**，覆盖英中、桌面／360／390／430、direct／previous 和抽屉。最低桌面／手机字 **10.825907／10.760237 CSS px**，手机 controls 最大底边 **840.59375 < 844**。
- build **138 页**；transcript 连跑同 SHA-256 `99a0cc6654cd7dbf8a88075bc9b48b5c46f6baf8bf4afe3308410e6916898cd8`，8 步无 flag；readability 8 步 0 机械问题；deep-check、zh-check、英中本章 mobile 与 Step 3 中文字号门均通过；`git diff --check` 通过。
- 当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、上游测试执行、真实连接、模型、GPU、辅助技术和全站回归未运行。下一合格 P1 为 **Omni-175**。

## Omni-175 作者返工（2026-12-16）

本单元只改 Step 8 的请求记录与 ID 占用生命周期。桌面和手机都让同一个 `[data-record="req-1"]` 经过八个状态：创建时 `PENDING→RUNNING`，有结果等待 future 和输出队列映射，`partial_results` 不存在、queue 为 0 B、delivered 为 0 B；一个 terminal 的结果和后续 chunks 之后才有 output 和 12 B 未读；上限失败后 `FAILED + 12→0 B + future 删除`，但 queue 注册和 output 仍在；首次 abort 广播失败后才清空 `partial_results`；读者清理再次 abort 失败并删除 `stream_queues[req-1]`；同名 `req-1` 被拒；外部代码选择 `await abort("req-1")` 或停止 coordinator；最后四类持有者都为空，ID 才释放。transport 不可用只是本例首次失败原因。台上注明 `completion_futures = 结果等待记录`、`stream_queues = 输出队列映射`，deep 只把 Ch. 3 Step 3 写成 requests 和 completion_futures 的出处。手机末相和 reduced-motion 也保留完整账。finding 不自行关闭，等协调固定复审。

| 步 | R1 小学生复述 | 作者易读分 /12 | 作者原十二项 /24 | 内容洞 | 已观察显示洞 | 最差两条 |
|---|---|---:|---:|---:|---:|---|
| 8 | 关闭读者会删掉队列，但旧请求的名字仍被占用；有人清掉旧记录后，这个名字才能再用。 | 12 | 24 | 0 | 0 | #4 图自己说话 2/2；#12 深入讲解完整 2/2 |

- 独立 general reviewer 初审 **NO-GO**：11/12、18/24，指出 queue 注册未清、`partial_results` 清理顺序反了、桌面不是同一记录变化。后续独立缺陷复核又指出 CREATE 虚构 output／12 B 和 Ch. 3 出处错误；本轮改成真实创建与后续部分结果两个状态，并把创建出处定为 `coordinator.py:628-708`。最终 reviewer **scoped GO**：12/12、24/24、内容洞 0、DOM／几何显示洞 0。真实儿童冷读未运行。
- 加强审计在初版前复现 **383 failures**，创建纠错前另复现 **728 failures**。最终 `report-after-omni175-create-fix-final.json` 为 **18 stage entries、130 stage states（含 reduced motion）、8 deep states、`failures=[]`**，覆盖英中、桌面／360／390／430、direct／previous 和抽屉。审计逐相断言同一个 `req-1` 元素，拒绝创建时凭空出现 output／12 B、提前清空 `partial_results` 或在读者清理前释放 ID。最低桌面／手机字 **10.231803／10.760237 CSS px**，手机 controls 最大底边 **840.59375 < 844**。
- 共享 Steps 1／2／3／5 回归为 **64 entries、232 stage states、32 deep states、`failures=[]`**。build **138 页**；transcript 连跑同 SHA-256 `14070c248533ea05d9c7db726a952f47fe168df2bbea11100afa260586f1e46d`，8 步无 flag；Step 8 readability 0 机械问题；deep-check、zh-check、英中 Step 8 mobile 均通过；`git diff --check` 通过。
- 当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、上游测试执行、真实连接、模型、GPU、辅助技术和全站回归未运行。下一合格 P1 为 **Omni-176**。

## Omni-176 作者返工（2026-12-16）

本单元只改 Step 4 的触发者与淘汰选择规则及相邻接缝。`req-behind` 新增 4 B，让总量从 12 B 变成 16 B；舞台新增独立的 SELECT 相，只比较仍有未读字节的两路，用 `100 s > 2 s` 选出等待最久的 `req-idle`，再减去它的 4 B 回到 12 B。触发身份和积压大小都不决定谁失败。`req-behind` 因读取较新而保留，不是因为触发者有豁免；如果触发者的读取时刻也最老，同一条规则也会选它。双语 deep 给出 `argmin`、空候选集边界、并列时字典插入顺序和不保证更广公平性的边界。手机改成单面板动画加两行回顾，末相和 reduced-motion 都保留触发、选择与扣账。finding 不自行关闭，等协调固定复审。

| 步 | R1 小学生复述 | 作者易读分 /12 | 作者原十二项 /24 | 内容洞 | 已观察显示洞 | 最差两条 |
|---|---|---:|---:|---:|---:|---|
| 4 | `req-behind` 新增 4 字节，让总量超过 12；`req-idle` 因读者等待最久而失败，总量又回到 12。 | 12 | 24 | 0 | 0 | R2 一步一件新事 2/2；R3 新词白话 2/2 |

- 独立 general reviewer 初审 **NO-GO**：10/12、22/24，指出 `positive-backlog`、`queue-read timestamp`、`exemption` 和 `selection key` 同相堆叠且缺少白话。舞台改成「只有未读字节的流候选、等待最久者失败、触发者也会失败、触发身份和积压大小不决定选谁」后，同一 reviewer 终审 **scoped GO**：12/12、24/24、内容洞 0、DOM／几何显示洞 0。真实儿童冷读未运行。
- 基线 `report-before.json` 为 **332 failures**，包含缺少 SELECT 相、触发者规则不明和手机 controls 越出首屏。最终 `report-after-plain-final.json` 为 **18 stage entries、66 stage states（含 reduced motion）、8 deep states、`failures=[]`**，覆盖英中、桌面／360／390／430、direct／previous 和抽屉。最低桌面／手机字 **10.560938／10.760237 CSS px**，手机 controls 最大底边 **840.59375 < 844**。
- 共享 Steps 1／2／3／5 回归为 **64 entries、232 stage states、32 deep states、`failures=[]`**。build **138 页**；transcript 连跑同 SHA-256 `f0e7c184276d5bcd5a0d13cad190b005a0241da885ae1e87c050b9ead000606e`，8 步无 flag；Step 4 readability 0 mechanical problems；deep-check 8 steps；zh-check all clear；英中全章 mobile 与改动步复测均 no layout breaks；`git diff --check` 通过。
- 当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、上游测试执行、真实连接、模型、GPU、辅助技术和全站回归未运行。下一合格 P1 为 **Omni-177**。

## Omni-177 作者返工（2026-12-16）

本单元只改 Step 6 的 abort 对象、后续作用和相邻接缝。两幅图保留运行中／已完成两栏，并明确生成器是为 `req-1` 产生声音的 stages。上限失败先把 12 B 排队声音清成 0 B；运行中分支广播 `abort(req-1)` 到所有 stage，未完成 stage 停止 `req-1` 的未来工作；已完成分支没有未完成的 `req-1` 工作可停止。两位读者都收到流失败。手机按分支播放同一面板，末相保留运行中回顾和两位读者的失败。finding 不自行关闭，等协调固定复审。

台上和双语出处都标明 `req-1 + 12 B` 是构造复合算例。运行中／已完成规则和 10 B 上限来自 `test_coordinator.py:1465-1505`，该测试实际使用 `req-stalled` 的 8 B 与 `req-reading` 新增的 4 B；另一个 `req-1 / 12 B` 测试只覆盖已完成分支。双语 deep 均补齐公式、符号表、代入数字和分支结果。

| 步 | R1 小学生复述 | 作者易读分 /12 | 作者原十二项 /24 | 内容洞 | 已观察显示洞 | 最差两条 |
|---|---|---:|---:|---:|---:|---|
| 6 | 排队声音太多时会清掉；还在做声音的小组收到停工通知，已经做完的不用停，读者都会知道这条流失败了。 | 12 | 24 | 0 | 0 | #4 图自己说话 2/2；#11 中文说人话 2/2 |

- pstack-reviewer 因配置模型不存在未运行。独立 general reviewer 初审 **NO-GO**：12/12、21/24，指出把运行中 `req-1 / 12 B` 错归给单元测试，以及 deep 缺公式和符号表。改成构造复合算例并补齐双语公式后，同一 reviewer 终审 **scoped GO**：12/12、24/24、内容洞 0、DOM／几何显示洞 0。真实儿童冷读未运行。
- 基线 `report-before-omni177.json` 为 **17 failures**。最终 `report-after-omni177-attribution.json` 为 **18 stage entries、82 stage states（含 reduced motion）、8 deep states、`failures=[]`**，覆盖英中、桌面／360／390／430、direct／previous 和抽屉。最低桌面／手机字 **10.580174／10.760381 CSS px**，手机 controls 最大底边 **843.203125 < 844**。
- 共享 Step 5 回归为 **18 entries、66 stage states、8 deep states、`failures=[]`**。build **138 页**；transcript 连跑同 SHA-256 `c09b98d21ab5d0ec33fff71a01883dd098d0b6699d63a01132df1ee48200a5b6`，8 步无 flag；Step 6 readability 0 机械问题；deep-check 8 steps；`WAIT=6000` zh-check all clear；英文全章 mobile 与 Step 6 中文 mobile／字号门均 no layout breaks；`git diff --check` 通过。
- 代表图 `.bot/out/omni177-shot/s6.png` 和 `.bot/out/omni172-delivery-chain/after-omni177-attribution-s6-zh-390-direct-p4.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、上游测试执行、真实连接、模型、GPU、辅助技术和全站回归未运行。下一合格 P1 为 **Omni-178**。

## Omni-178 作者返工（2026-12-16）

本单元只改 Step 8 的两种外部释放路径及相邻接缝。第 7 格明确 `await abort("req-1") · this request only` 只处理这个请求；`stop coordinator` 是关闭路径，让 coordinator 仍持有的每个请求失败，不只 `req-1`，并清空 `requests + partial_results`。桌面末相保留 request-only abort、shutdown、全部持有请求失败、两本 map 清空和没有后台释放；手机末相保留 `ABORT req-1 / STOP ALL` 与 `stop=shutdown · requests = {} · partial_results = {}`，reduced-motion 也能复述完整区别。finding 不自行关闭，等协调固定复审。

同一返工把 `partial_results[req-1] → {}` 改为 `removed`，因为实现删除的是这个 entry，不是留下空对象；最后的 `partial_results = {}` 仍表示整本 map 为空。`terminal = stage finished`、transport 消息通道和占住 ID 的记录／任务都在首次出现处解释。Step 8 改为每相 1.8 秒，让第 7 格的六行可读。双语 deep 与出处同步这些范围和删除语义。

| 步 | R1 小学生复述 | 作者易读分 /12 | 作者原十二项 /24 | 内容洞 | 已观察显示洞 | 最差两条 |
|---|---|---:|---:|---:|---:|---|
| 8 | req-1 的停止消息没送到，旧记录就占着它的名字；abort 只清这个请求，stop 会关闭 coordinator，让它手里的请求都失败，并清掉请求记录和暂存结果。 | 12 | 24 | 0 | 0 | R2 一步一件新事 2/2；R6 动画跟得上 2/2 |

- pstack-reviewer 的配置模型此前不可用，本轮使用独立 general reviewer。初审 **NO-GO**：9/12、20/24，指出末相和 reduced-motion 丢失释放范围、`partial_results[req-1] → {}` 错把删除画成空对象，以及 terminal／transport／owners 缺少白话。补齐终态范围、删除语义、术语解释和 1.8 秒相位后，同一 reviewer 终审 **scoped GO**：12/12、24/24、内容洞 0、DOM／几何显示洞 0。真实儿童冷读未运行。
- 初版基线 `report-before-omni178.json` 为 **5 failures**；加强终态检查后 `report-before-omni178-final-chain.json` 另复现 **7 failures**。最终 `report-after-omni178-chain2.json` 为 **18 stage entries、130 stage states（含 reduced motion）、8 deep states、`failures=[]`**，覆盖英中、桌面／360／390／430、direct／previous 和抽屉。最低桌面／手机字 **10.231803／10.760237 CSS px**，手机 controls 最大底边 **840.59375 < 844**。
- build **138 页**；transcript 连跑同 SHA-256 `ebb3ca70a8ae56ade656e76df74c494ea55b46a7bf2ba844200f088b494f4084`，8 步无 flag；Step 8 readability 0 机械问题；deep-check 8 steps；`WAIT=18000` zh-check all clear；英文全章 mobile 与 Step 8 中文 mobile／字号门均 no layout breaks；`git diff --check` 通过。
- 代表图 `.bot/out/omni178-shot/s8.png` 和 `.bot/out/omni172-delivery-chain/after-omni178-chain2-s8-zh-390-direct-p7.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、上游测试执行、真实连接、模型、GPU、辅助技术和全站回归未运行。下一合格 P1 为 **Omni-179**。

## 2026-12-16 协调固定复审 · Omni-173

- 固定 `60dbb8b849b68b2ab454854c8c4afcb0403ed3da`，只审 Step 2 与 Step 1→2→3 接缝：**scoped GO，易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞，Omni-173 关闭**。不扩其他步、后续提交或全章。
- 顶层 `bytes` 计数、键名无关、文字与嵌套值排除、`6 + 0 + 0 + 10 = 16 B`、`96,000 B/s` 量纲和约 3.1 小时的合计语义均闭合。
- 协调审计 **46 stage entries、166 stage states、24 deep entries、failures=[]**。审计元数据误写 `finding: Omni-172`、`label: coord-steps123`，已存证；实际 Omni-173 scoped entries 无失败，不据此虚构回归。
- 代表英中桌面／手机图已目检；transcript 连跑同 SHA-256 `0804176098f2e64ef038ca8a50a80d5aa7245cb5024cae51f94595dd0e03b9b4`，目标硬门通过。首次并行 build 的 Vite `ENOTEMPTY` 保留原日志，单独重跑 **138 页**成功。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读、实时动画 pacing 和真实连接／模型／GPU／辅助技术验证未运行。证据 `state/coord-1216-2040-review/fixed-review.md`、`k1-auditreport-coord-steps123.json`。

## 2026-12-16 协调固定复审 · Omni-176 Step 4

- **范围与 verdict：** 固定 `df7c1afd25526dddca72ac8d1df04cbdbd9168b4`，只审 Step 4 与 Step 3→4→5 接缝，不扩其他步、后续提交或全章。**12/12、23/24、0 内容洞、1 最终显示洞，scoped NO-GO。** 淘汰规则已明确选择 positive-backlog streams 中 queue-read timestamp 最旧者，且不淘汰触发者；**Omni-176 的已审机制范围关闭**。
- **新显示缺口：Omni-182（P2）。** 英中 `previous` 入口在 phase 0→1 的真实过渡中，旧读出卡与新读出卡重叠；中文静态检查另有七处 Step 4 标签交叠。稳定 1440 px 的 phase 0–3 截图 `overlaps=[]` 只说明稳定帧无碰撞，不能推翻定时过渡证据。中文 `KEPT` 断言误报不采用，因为页面显示「保留」。Omni-149 只覆盖 Ch.13 的共享 `loops／循环`，不承担本章缺口。
- **固定证据：** build **138 页**；目标 readability／deep／英中三宽 mobile 通过，`zh-check` 因上述七处交叠失败；两次 transcript 同 SHA-256 `f0e7c184276d5bcd5a0d13cad190b005a0241da885ae1e87c050b9ead000606e`。浏览器审计 **11 entries、41 states、6 seams、56 failures**；真实定时碰撞归 Omni-182，过期文本断言不另立项。独立 reviewer 因 API key 未授权未运行；真实儿童冷读、实时 pacing 和真实 realtime session／模型／GPU 验证未运行。证据 `state/coord-1216-2150-review/fixed-review.md`。

## 2026-12-17 · Omni-74 徽标与 Omni-182 过渡（lane k1）

- Steps 4／5 只渐亮固定的淘汰结果，不再显示 `loops／循环`；其余正常机制步保留，八步在 reduced-motion 下都隐藏徽标。Step 4 的手机每相只显示 BEFORE、TRIGGER、SELECT、AFTER 中的一张主卡，桌面保留 BEFORE 和 TRIGGER，SELECT 到 AFTER 不再叠字。
- general reviewer 对两项均给 **scoped GO**。徽标审计 **82 entries**，本章占 **16 entries**，`failures=[]`；过渡审计从 **62 collisions** 降为 **32 entries、0 collisions**，覆盖英中、桌面／390 px、direct／previous 和全部相位。build 139 页、transcript、readability、deep-check、zh-check、英中目标 mobile 全过。
- 这是徽标归属和显示顺序修复，原评分不变。PNG 目检、真实儿童冷读和全站回归未运行。Omni-74 与 Omni-182 保持开放，等协调固定复审。

## 2026-12-17 协调固定复审 · Omni-58（09:00 轮）

- **Step 7 与 Step 6→7→8 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞，Omni-58 关闭。** 固定 clean detached `e78e9ddd6c`，不扩其他步、后续提交或全章。
- 四类交付失败各归各协议，SSE 专属字段不再跨协议混用；五类队列共享文案不冒充来源。手机直达／前步入场／reduced 均保留错误分类、首次声音与响应边界。Hydrated 审计 **46 stage entries、166 stage states、24 deep entries、failures=[]**，最低可见字 **10.629963235294117／10.760237068965516 CSS px**；代表图 `state/coord-1217-0900-review/omni58/coord0900-hydrated-s7-zh-390-direct-p5.png`。
- build **139 页**；Step 7 readability **0 mechanical problems**；deep-check **6 steps**；transcript 双跑同 SHA-256 `bb8ad1a0b3b273d4b8b438b072a5396086a0a32b7db530ac8685bdff35f0d7c1`。协调证据 `state/coord-1217-0900-review/fixed-review.md`。
