# 第 15 章评分卡 · Choose a compatible worker

日期：2026-11-26。

## 2026-12-16 · Omni-159 作者材料：Step 6 与 Step 5→6→7 接缝（待协调复审）

- **范围**：只复审 Step 6 的 least-requests 并发选择及相邻接缝，不改下方既有协调 verdict。R1 和 R2 同时到达；R1 持锁读取 `[2,0,0]`，写入 B +1 和 recency 后释放；R2 等待后读取新的 `[2,1,0]`，再写入 C +1 和 recency。终相和 reduced-motion 仍保留这条顺序。锁只管 A、B、C 这组 worker 的选择，不是全局调度锁；蓝色只表示持锁及其写入。
- **独立冷审**：pstack-reviewer 因配置模型不存在未运行。general reviewer 初审 NO-GO，指出终相丢并发证据、相邻手机布局溢出、transcript 过期和术语／颜色缺口；逐项修复后，同一 reviewer 终审 **GO：易读 12/12、原十二项 24/24、0 内容洞、0 中间相显示洞、0 终相显示洞**。R1 为「router 让一个请求先选择并更新工作计数，下一个请求就会看到新数，而不是拿旧数再选。」这是作者材料，不转成协调 verdict；真实儿童冷读和 PNG 目检未运行。
- **动画与接缝证据**：`.bot/out/omni159-audit/report.json` 为 **24 entries、176 stage states＋8 deep states、160 mechanism transitions、failures=[]**，覆盖英中桌面与 360／390／430 px、direct／previous、全部 11 相和双语抽屉，最低可见 SVG 字 **10.235 CSS px**。`.bot/out/omni159-seam/report.json` 为 **32 entries、64 stage states、failures=[]**，覆盖 Steps 5／7 的英中四宽、两种入口和首末机制状态；手机 controls 最大底边 **839.28125 < 844**。Step 6 终相保留 R1 写入并释放、R2 随后读取新计数并写入后释放。
- **相位与图例跟进**：phases 5／6 现在分别演 R3 持锁读取 `[2,1,1]`、写 B +1 和 recency 后释放；phases 7／8 演 R4 持锁读取 `[2,2,1]`、写 C +1 和 recency 后释放。只有 phases 9–10 显示 R1／R2 的过去式 recap，不再写 `R2 waits`。锁框在 phases 1–8 始终蓝色，覆盖读取和写入，释放在各更新相末尾发生。phases 9–10 锁框变灰，既有写入仍保持蓝色。phase 0 没有蓝色对象或图例；phases 1–10 只要有蓝色对象就显示图例。审计逐相断言 lock line／detail、更新相仍持锁，以及图例与蓝色对象双向一致，160 次机制转变仍全过。
- **硬门**：build **137 页**；transcript 双跑同 SHA-256 `359ef7b442caf1b01452db3ce25f057f995f819c20fd29e5da2a896a999801fd`、**9 steps、0 flags**；全章 readability **0 mechanical problems**；deep-check **ok（9 steps）**；zh-check **all clear**；本章英文及 Steps 5／6／7 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过。真实 router、模型、GPU、辅助技术和全站回归未运行。Omni-159 保持开放，下一合格 P1 由 direction 决定。

## 最新九步树：协调 EVAL GO

固定 `ce5224f` 的最新九步树通过本轮协调 EVAL：R1–R5 **90/90**、原十个非视觉项 **180/180**、静态 R6 **18/18**、R1–R5＋静态 R6 **108/108**、原 #4/#5 **36/36**、原十二项 **216/216**、机制 R6 **18/18**，未决内容洞 **0**。九步逐步均为 R1–R5 **10/10**、机制 **2/2**、原十二项 **24/24**。

Omni-04／19／29 和 Omni-02 的第 15 章部分均关闭，不重做本章。此结论只表示 `complete-under-EVAL` 的协调判断；主人最终视觉与真实产品验收另计。

## 历史：原八步协调基线

- 协调对原八步的内容与已读静态视图 GO：R1–R5 **80/80**、原十个非视觉项 **160/160**、静态 R6 **16/16**、原 #4/#5 **32/32**、原十二项 **192/192**。
- 协调对原八步的机制 R6 为 **16/16**，八步均 **2/2**。`ed092b5` 已关闭第 1 步候选排除，`e128beb` 已关闭第 6 步并列选择、active 和 recency 更新。旧 **14/16** 和 **0/16** 不再作为当前基线。
- 后续新增第 8 步、修订第 9 步和全书收尾时的作者非视觉自查及待审记录只作历史，已由上述九步协调 verdict 覆盖。

## 逐步评分

「本轮非视觉复核」保留作者当时对源码、transcript 和 live DOM 的检查。协调分以最新九步树的复审为准。

| 步 | R1 小学生复述 | 协调 R1–R5 /10 | 协调机制 R6 /2 | 本轮非视觉复核 | 协调原分 /24 | 未决内容洞 |
|---|---|---:|---:|---|---:|---:|
| 1 | 先排除不能收图片的 A，再确认 B 能收，才把请求发给 B。 | 10 | 2 | 已关闭项，不重做 | 24 | 0 |
| 2 | worker 能力相同时可跳过请求体分类，不同则先读路由事实。 | 10 | 2 | 已关闭项，不重做 | 24 | 0 |
| 3 | 同一个 profile 行必须满足整个请求，不能跨行拼能力。 | 10 | 2 | 已关闭项，不重做 | 24 | 0 |
| 4 | 连续 2 次成功转为 healthy，连续 3 次失败转为 unhealthy。 | 10 | 2 | 已关闭项，不重做 | 24 | 0 |
| 5 | round robin 只按顺序轮换，不比较活跃请求数。 | 10 | 2 | 已关闭项，不重做 | 24 | 0 |
| 6 | 先找活跃数最少，并列时按顺序选，再把被选 worker 加一并移到队尾。 | 10 | 2 | 已关闭项，不重做 | 24 | 0 |
| 7 | RequestLease 持有活跃数 +1，响应结束、出错或取消时收回。 | 10 | 2 | 已关闭项，不重做 | 24 | 0 |
| 8 | A 活跃数更少但 session 已满，所以 router 改选还有空槽位的 B。 | 10 | 2 | R1–R5 10/10；机制 2/2；原非视觉项 20/20 | 24 | 0 |
| 9 | C 选中后故障，响应不转到 B；RESET 把 C 的活跃数从 2 降到 1。 | 10 | 2 | RESET 释放 2/2；收尾文本 10/10 | 24 | 0 |
| 九步合计 |  | **90/90** | **18/18** | 协调复审已完成 | **216/216** | **0** |

## 九步树已关闭的四组 review 项

- **RESET 后 lease 释放**：第 9 步新增第六相，显示 `RESET: lease released · active 2 → 1`。live DOM 在 phase 2 测得该文字 opacity `0.12`，phase 5 为 `1`，不再只写清理结论。
- **桌面小字**：`loops` 与脚注桌面字号提高到 13px，手机保持原字号。1440×900 下九步末相所有可见 SVG 文字均不低于 10 CSS px，全书最小值为第 6 步 **10.3295 CSS px**。
- **ServiceClass／固定 owner／session capacity**：新增第 8 步地图，覆盖四种普通 HTTP、两种 WebSocket session、uploaded-voice owner 和 pinned follow-up。构造例中 A 为 active 0、session 1/1，B 为 active 3、session 1/2；A 已满而跳过，B 被选中后变为 active 4、session 2/2。
- **15→16／17 断链**：`docs/plan-omni.md` 和 Omni roster 收束到第 15 章，删除未实现的第 16、17 章规划。第 9 步不再留下指向下一章的问题，收尾直接区分 RESET 清理和后续 health 资格。

## 已关闭且不重做的内容项

- 第 1 步候选排除、手机 dispatch 到 B，以及接受 B 后才显示 `1 compatible`。
- 第 6 步并列选择、active `before→after`、recency 更新、最终 `[2,2,2]` 和独立轮换并列由 C 获胜。
- 第 4 步 `2xx = HTTP status 200–299` 和 timeout 解释。
- 第 7 步 RequestLease 在响应结束、出错或取消时恰好释放一次。
- 英文手机 handoff 不回滚。

## 验证记录

- `npx astro --config .astro/local.config.mjs build`：60 页通过。忽略的本地配置只隔离 Vite cache，并允许当前目录和 shared `node_modules` 符号链接。
- 本章默认 `transcript` 连续两次生成一致：9 步，无 caption、出界、重叠或脚注问题。9 步 `readability` 为 0 机械问题；`deep-check 15` 和 `zh-check` 通过。
- 英中全章 `mobile` 在 360／390／430 px 均通过；中文第 8、9 步字号门通过。`git diff --check` 通过。
- 第 8 步 phase 2 显示 B 为 active 3、session 1/2；phase 4 显示 active 3→4、session 1/2→2/2。第 9 步 phase 2 的 RESET 释放文字 opacity 为 0.12，phase 5 为 1。
- 第 8、9 步英中深入讲解均实际打开，`aria-expanded=true`，预期文字存在，横向溢出为 0，KaTeX 错误为 0，无残留 `$$`。
- 截图在 `.bot/out/omni15-service-map/` 和 `.bot/out/omni15-final/`，深入讲解图在 `.bot/out/omni15-deep/`。当前模型不能读取这些 PNG，未声称已看图或视觉通过。

## 提交与剩余

- 教程提交：`26ef8df`（RESET 释放）、`6eb85dc`（桌面字号）、`cc75c74`（服务路由地图）、`ce5224f`（全书收尾）。均推送到 `origin/tutorials`；一次拒推后按要求 rebase 再推，没有 force-push。
- 最新九步树已通过本轮协调 EVAL，新增第 8 步、修订后的第 9 步和四组 P0 修复不再等待协调 verdict；主人最终视觉与真实产品验收另计。
- 不重做本章。按 direction 等 Omni 13 Step 9／10 后续树的固定复审，通过后依次处理 Omni 11 除 Step 7 tail 外的机制和 Omni 14 小字，不开新章。
- 未跑全站回归、真实 router、模型、GPU benchmark、故障注入或 reduced-motion 动态切换。代码出处固定到 `sglang-omni origin/main@3a31bd72e034db37ce5115a03dd4827b449683be`。

## 2026-12-16 · Omni-159 协调定点复审：Step 6 与 Step 5→6→7 接缝（固定 `ef999f26`）

- **范围与结论**：固定 k1 `ef999f269a61f16e2e3906c49d3a2e43470a2df1`（含 `29b3014c → 2f853cc4 → ef999f26`），只审 Step 6 及 Step 5→6→7 接缝。**定点 GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞；Omni-159 的机制范围关闭，不扩其他步、后续提交或全章。**
- **机制裁决**：R1 持 selector lock 读取 `[2,0,0]`，选择 B、写 active +1 与 recency 后释放；R2 随后读取新 `[2,1,0]`，选择 C 并同样更新后释放。R3／R4 继续读到前一请求留下的计数；recency 只在并列最少者中轮换，锁只管这组 worker 的选择，active 不是 GPU 用量或 worker 队列。对照固定公开实现 `3a31bd72` 的 `sglang_omni_router/src/worker_pool/mod.rs:565-617,1411-1474`，主链、来源和接缝一致。
- **独立证据**：固定 build **138 页**；目标 readability、deep、zh 及英中 360／390／430 px mobile 通过；两次九步 transcript 提取同 SHA-256 `359ef7b442caf1b01452db3ce25f057f995f819c20fd29e5da2a896a999801fd`。协调探针覆盖 **7 entries、6 个接缝状态**，代表实图已目检。57 条原始失败中，48 条 `loops／循环` 几何问题归既有共享 **Omni-149**（保持开放，不重复建 finding），8 条为可见同义新文案造成的过期 exact-text 断言，1 条为把固定尺寸 UI 徽标误当 reduced-motion 机制相的探针预期；均不是本步新的内容或最终显示洞。
- **证据边界**：作者引用的 `.bot/out/omni159-audit` 与 `.bot/out/omni159-seam` 未找到，作者 reviewer GO 和计数不继承。独立 source-check 因子代理 API key 未授权未运行；真实儿童冷读、实时动画 pacing 和真实 router／模型／GPU 验证未运行。证据存于 `state/coord-1216-1450-review/`。

## 2026-12-16 · Omni-179 作者返工：Ch.15→16 的咳嗽交棒

本单元只改 Ch.15 Step 9 的章位收尾、Ch.16 Step 1 交棒和相邻接缝。Ch.16 已在 ready roster 中，MDX 和双语 deep 不再把 Ch.15 称为本书最后一章，改为服务部分收尾。Step 9 保留 C 的选择、RESET 释放 lease 和后续 health 门槛，再提出 `If a cough produces no words, can the interrupted reply resume?`。中文统一为「咳嗽后一个字也没识别出来时，旧回答还能接着播放吗？」台上另标 `Ch. 16 Step 1 · reply A: 3 audio chunks`。点击真实 next link 后，Ch.16 Step 1 的 A1 已听、A2／A3 未听，原路径不恢复 A。finding 不自行关闭，等协调固定复审。

| 步 | R1 小学生复述 | 作者易读分 /12 | 作者原十二项 /24 | 内容洞 | 已观察显示洞 | 最差两条 |
|---|---|---:|---:|---:|---:|---|
| 9 | router 选了 C，但 C 断线，B 不接着完成；下一页咳嗽打断回答 A，三段声音只听到 A1。 | 12 | 24 | 0 | 0 | #4 图自己说话 2/2；#11 中文说人话 2/2 |

- 独立 general reviewer 初审 **NO-GO**：12/12、22/24，指出手机 response 文本压在面板底边上，以及「咳嗽没有话语时」翻译腔。标签改为面板内 `y=700`，中文改成「咳嗽后一个字也没识别出来时」后，同一 reviewer 终审 **scoped GO**：12/12、24/24、内容洞 0、显示洞 0。英中 × 360／390／430 × 正常／reduced-motion 共 12 个终态均无跨边框、文字重叠或 SVG 出界。真实儿童冷读未运行。
- `.bot/out/omni179-seam-report.json` 为 **4 entries、failures=[]**，覆盖英中、桌面／390、正常／reduced-motion，实际点击 next link 到 Ch.16 Step 1，并检查中文手机标签在面板内。build **138 页**；Ch.15 transcript 连跑同 SHA-256 `ea9b334ae9ee688d7d5ddeb894b622e15a1baed43ea9ea95177c405f9c23fff0`，9 步无 flag；Steps 9／1 readability 均 0 机械问题；两章 deep-check、`WAIT=9000` zh-check、英文 Ch.15 全章 mobile、中文 Step 9 和英中 Ch.16 Step 1 mobile 均通过；`git diff --check` 通过。
- 代表图 `.bot/out/omni179-shot/s9.png` 和 `.bot/out/omni179-shot/s1.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、上游测试执行、真实 router／session／模型／GPU、辅助技术和全站回归未运行。下一合格 P1 为 **Omni-180**。

## 2026-12-16 · Omni-180 作者返工：Step 7 图外 speech_batch 账目归位

本单元只改 Step 7 双语 deep 的内容归属，不改舞台机制。台上和 `On the stage` 继续只演普通请求的 `0→1→0`：选择时 active +1，响应结束、出错或取消时释放。三件 speech batch 的 `+3/-3` 不再写成图上内容，移到英文 `Source background · not drawn` 和中文 `源码背景 · 未画出`，明确这个三条目算例没有画出。finding 不自行关闭，等协调固定复审。

| 步 | R1 小学生复述 | 作者易读分 /12 | 作者原十二项 /24 | 内容洞 | 已观察显示洞 | 最差两条 |
|---|---|---:|---:|---:|---:|---|
| 7 | router 给选中的 worker 加一个忙碌标记，回答完成、出错或停止时再拿走。 | 12 | 24 | 0 | 0 | R6 动画跟得上 2/2；#4 图自己说话 2/2 |

- 独立 general reviewer 一次终审 **scoped GO**：12/12、24/24、内容洞 0、显示洞 0。英文 On the stage 只保留普通请求，双语背景段都包含三条目加减 3 和未画出声明；真实儿童冷读未运行。
- `.bot/out/omni180-deep-report.json` 为 **4 entries、failures=[]**，覆盖英文桌面／360 和中文 390／430 的抽屉打开、焦点、分节归属和横溢。build **138 页**；Ch.15 transcript 连跑同 SHA-256 `ea9b334ae9ee688d7d5ddeb894b622e15a1baed43ea9ea95177c405f9c23fff0`，9 步无 flag；Step 7 readability 0 机械问题；deep-check、`WAIT=9000` zh-check、英文全章 mobile 和中文 Step 7 mobile 均通过；`git diff --check` 通过。
- 代表图 `.bot/out/omni180-shot/s7.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、上游测试执行、真实 router／模型／GPU、辅助技术和全站回归未运行。下一合格 P1 为 **Omni-181**。

## 2026-12-17 · Omni-74 徽标范围（lane k1）

- Steps 2／3／4／5／7／9 只渐亮路由结果、探测结果或焦点卡，不再显示 `loops／循环`；Steps 1／6／8 的兼容状态、锁内计数和 session 槽位会变化，保留徽标。九步在 reduced-motion 下都隐藏徽标。
- general reviewer 给第 13–18 章 **scoped GO**。本组审计 **82 entries**，本章占 **18 entries**，`failures=[]`；build 139 页、transcript、readability、deep-check、zh-check、英中目标 mobile 全过。
- 这是徽标归属修复，不把静态结果重新记为机制动画满分；原评分不变。PNG 目检、真实儿童冷读和全站回归未运行。Omni-74 全书范围保持开放。
