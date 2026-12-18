# 第 19 章评分卡 · Change one session’s node

## 2026-12-17 · Omni-171 作者返工：Step 4 英文手机收尾问题

**作者材料，finding 保持开放，不转成协调 verdict。** 英文手机末相把 `realtime close returns what?` 缩为 `realtime close result?`。桌面英文、中文、`pending 600 → active 600`、`adopt` 的 `None → "Chinese"` 动画和节点替换机制均未改。general reviewer 终审 **scoped GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**，must-fix 0。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 4（含 Step 3→4→Ch.20 Step 1 接缝） | 12 | 新 TTS 记住中文，仍用 600 ms 停顿；下一步要问关闭 realtime session 会返回什么结果。 | 24 | 0 / 0 | GO · 作者材料 |

- 基线 `.bot/out/omni171-before-geometry-v2/report.json` 为 **6 entries、36 states、6 个末相溢出**。英文 430 px direct／previous 的左右溢出均为 **1.03125 CSS px**。修复后 `.bot/out/omni171-reviewer/report.json` 为同矩阵 **failures=[]**；430 px 两侧余量均为 **23.3828125 CSS px**，最低可见字 **10.99999390625 CSS px**，controls 底边 **842.796875 < 844**。
- Step 3 仍问 `adopt(previous)` 复制什么，Step 4 回答只复制 `session_language`。Ch.20 Step 1 用三组未决结果回答关闭问题：回答文本和状态、`session.closed` 或清理错误、WebSocket 关闭消息。双语 deep 的 `Next` 仍指向同一个 `/v1/realtime` 新例。
- 最终 build **139 页**；transcript 连跑同 SHA-256 `8ccbb0b61598f3bf71e8c712a2172da2b7fc9db4ce062c9605e8c4f81952462f`、4 steps、0 flags；Step 4 readability **0 mechanical problems**；deep-check **ok（4 steps）**；zh-check **all clear**；本章英文及 Step 4 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过。本章只在 scoped 检查时临时 `ready:true`，最终恢复 `ready:false`。
- 代表图 `.bot/out/omni171-reviewer/en-430-direct-p5.png` 和 `en-430-previous-p5.png`。主模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 realtime session／服务器／模型／GPU、辅助技术和全站回归未运行。检查使用本树 **4327** dev server，轮末关闭。

## 2026-12-18 协调质量复核 · Omni-214～217

- **Omni-214（P1，候选 19）**：Step 1 的流关闭须由关闭事件中的目标 session ID 定位，而不是另给关闭器传 ID；公开来源 `session_manager.py:192-202,369-372`、`magenta_protocol.py:110-113`。
- **Omni-215（P1，候选 20）**：Step 2 补请求先进入 session 队列、处理循环取事件、normalizer 产生命令、按 ID 替换节点、命令 join 后结果返回等待调用方的完整链；公开来源 `session_manager.py:108-148,342-372`。
- **Omni-216（P1，候选 21）**：Step 3 的占位失败场景须明确标为构造，不把尚未接入路由的 `SessionPlaceholderFailedError` 说成当前 live path；公开来源 `session_manager.py:398-422`、`session_routes.py:24-170`。
- **Omni-217（P1，候选 25）**：Step 4 须使用公开实现中的 `session.replaced`，不能写成 `node.replaced`；同时更新深层解释、transcript 和事件断言；公开来源 `session_manager.py:342-372`、`magenta_protocol.py:110-113`。
- 这些是独立源码复核后的可执行 finding，不继承质量报告的作者分数、P0、截图、动画 census 或 EVAL 提议。证据 `state/coord-1217-1541-review/quality-intake.md`。

## 2026-12-17 · Omni-170 作者返工：Step 1 与 Ch.18→19 手机首屏

**作者材料，finding 保持开放，不转成协调 verdict。** Step 1 手机图由 310 缩到 **298 units**，open patch 卡由 58 缩到 54 units，recap 与脚注上移，字段和动画不变。general reviewer 终审 **scoped GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 1（含 Ch.18→19 接缝） | 12 | 回到 S 创建时，open 把它的发声停顿设为 400 ms；服务器 profile 仍是 200 ms，不用重启。 | 24 | 0 / 0 | GO · 作者材料 |

- 基线在英文 direct／previous 和中文 direct／previous 的 360×800 都复现 controls 底边 **810.8125 > 800**。最终 `.bot/out/omni170-final/report.json` 为 **16 entries、64 stage states、failures=[]**；360×800 最大底边 **797.90625 < 800**，其余手机最大 **827.078125 < 844**，最低可见字约 **11 CSS px**。
- reviewer 独立复跑同一矩阵，并检查 normal／reduced-motion、章间链接与首末机制状态。S 的 open、profile 200 ms、session 400 ms 和不重启边界均保留。`.bot/out/omni170-after-seam.json` 另有 **8 entries、failures=[]**，双语抽屉通过。
- 最终 build **139 页**；Ch.19 transcript 连跑同 SHA-256 `8ccbb0b61598f3bf71e8c712a2172da2b7fc9db4ce062c9605e8c4f81952462f`，Ch.18 为 `9ef98cabcff12d3f22496164d0869deef3bcb11fdc09b12f6db3474d98e2604f`；目标 readability、deep-check、两章 zh-check、英文章级与目标中文三宽 mobile 均通过。两章最终恢复 `ready:false`。
- 代表图 `.bot/out/omni170-final/zh-390x844-direct-ch19.png`。当前模型与 reviewer 均不能读取 PNG，未目检。真实儿童冷读、真实 session／服务器／模型／GPU、辅助技术和全站回归未运行。检查使用本树 **4325** dev server，轮末关闭。

## 2026-12-17 作者 scoped 复审 · Omni-74（4/4）

**general reviewer scoped GO，must-fix 0；只审徽标与 reduced-motion，原内容分不变，Omni-74 保持开放。** Steps 1–4 的 session、pending、TTS 与语言字段都随相位变化，四个徽标保留；reduced-motion 下全部隐藏。全批审计 **104 entries、128 states、failures=[]**，build **139 页**，六章目标硬门通过。

## 2026-12-16 协调固定复审 `48496f8f` · Omni-156 后续 Steps 1–4

**Steps 1／2／3 与 Ch.18→19 接缝各 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。Step 4 与 Step 3→4 接缝 scoped NO-GO：12/12、23/24、0 内容洞、1 最终显示洞。** Omni-156 原机制范围保持已关闭，不重复计数；新增 **Omni-171（P2）** 只记录 Step 4 英文 430 px 终相长句左右各越界约 **1.03125 CSS px**。不扩其他步、后续提交或全章。

- Steps 1–3 固定审计覆盖 session 创建、400 ms override、服务器 profile 与节点替换交棒，接缝和 deep 均为 `failures=[]`。Step 4 审计 **13 entries、68 stage states（含 2 reduced）＋8 deep states**，最低可见字约 **11 CSS px**，手机 controls 最大底边 **842.796875 < 844**；唯一失败为 `en-430-direct` phase 5 的 `pending 600 → active 600 · realtime close returns what?` 出界。
- 固定 build **137 页**；目标 readability／deep／zh／英中三宽 mobile 通过，transcript 双跑同 SHA。主线程已目检 Step 4 英文 430 px 终相图；真实儿童冷读、实时动画 pacing、真实 session／模型／GPU／部署／辅助技术验证未运行。
- 证据 `state/coord-1216-0900-review/k1/`、固定树 `.bot/out/omni19-audit/report-s4.json`；代表图 `state/coord-1216-0900-review/k1/s4-en430-direct-final.png`。

## 2026-12-16 作者跟进复审 · EVAL:127 引用与时间顺序

**作者材料，Omni-156 保持开放。** general reviewer 跟进终审 **GO，无剩余 must-fix**：Step 1 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 1（含 Ch.18→19 接缝） | 12 | 回到 S 创建时，open 把它的发声停顿设为 400 ms；服务器 profile 仍是 200 ms，不用重启。 | 24 | 0 / 0 | GO · 作者材料 |

- 舞台、双语 deep 和 MDX 都明确 Ch.18 的 session 更新在第 2–3 步，Ch.19 回到第 4 步重启之前，第 4 步修改服务器 profile 而不是 S。旧句 `Ch. 18 Step 4 showed later updates`、MDX 的 `before that chapter's later updates` 及中文对应句已删除。Ch.18 的 closing question 改用 `when it is created`，不再提前使用未定义的 `at open`。
- `.bot/out/omni156-seam-report.json`：**8 entries、failures=[]**。探针现在要求正确的 restart 指代、拒绝旧句，并逐步测量两边 drawer 的焦点、`.deep-body` 和 document overflow；英中桌面与 360／390／430 px 的两项 overflow 均为 **0**。
- build **137 页**；Ch.19 transcript 双跑同 SHA-256 `8ccbb0b61598f3bf71e8c712a2172da2b7fc9db4ce062c9605e8c4f81952462f`，Ch.18 为 `00ef8157615b35a89e8aff02ba9b36a759e3884111ba0094327e63902525dff2`；两章 readability、deep-check、zh-check、英中三宽 mobile 全过。`.bot/out/omni19-audit/report-s1.json` 保持 **42 stage states＋8 deep states、failures=[]**。最终两章恢复 `ready:false`。
- 真实儿童冷读、PNG 目检、真实 session／服务器／模型／GPU、辅助技术和全站回归未运行。

## 2026-12-16 作者 scoped 复审 · Omni-156 Step 1 与 Ch.18→19 接缝

**作者材料，Omni-156 保持开放，不转成协调 verdict。** general reviewer 终审 **GO**：Step 1 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 1（含 Ch.18→19 接缝） | 12 | 回到 S 创建时，open 把它的发声停顿设为 400 ms；服务器 profile 仍是 200 ms，不用重启。 | 24 | 0 / 0 | GO · 作者材料 |

- 台上明写回到 Ch.18 Step 4 重启之前的 S 创建时。Ch.18 的 session 更新在第 2–3 步，第 4 步修改服务器 profile。open 前没有 200 ms 的 S 记录；open 直接创建 400 ms 的 S，launch profile 不变。节点选项不需要重启，服务器 profile 修改仍到下一次服务器运行才生效。
- `.bot/out/omni19-audit/report-s1.json`：**10 stage entries、42 stage states（含 2 reduced）＋8 deep states，M=1／S=0／F=0／X=0，failures=[]**。最低可见 SVG 字桌面 **11.000004 CSS px**、手机 **10.999994 CSS px**，手机 controls 最大底边 **842.796875 < 844**。逐相核对 open patch、S 创建、200／400 ms、无重启边界、ARIA、文字几何和 drawer。
- `.bot/out/omni156-seam-report.json`：**8 entries、failures=[]**，核对英中桌面与三宽手机的实际章间链接、双语 deep `Next`、S 的时间顺序、可见文本碰撞和 controls 首屏几何。
- build **137 页**；transcript 双跑同 SHA-256 `7d357964358220d5bad834b50ba1e6be9c6cfa3968f758a314fe778ef36e2a50`；readability、deep-check、zh-check、英中三宽 mobile 均通过。本章仅在 scoped 检查时临时 `ready:true`，最终恢复 `ready:false`。
- pstack-reviewer 因配置模型不存在未运行，改用 general reviewer。真实儿童冷读、PNG 目检、真实 session／服务器／模型／GPU、辅助技术和全站回归未运行。
