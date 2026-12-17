# 第 20 章评分卡 · Close a realtime session

## 2026-12-17 作者 scoped 复审 · Omni-74（4/4）

**general reviewer scoped GO，must-fix 0；只审徽标与 reduced-motion，原内容分不变，Omni-74 保持开放。** Steps 1–4 的关闭请求、pending 输入、清理状态和回执都随相位变化，四个徽标保留；reduced-motion 下全部隐藏。全批审计 **104 entries、128 states、failures=[]**，build **139 页**，六章目标硬门通过。

## 2026-12-17 协调固定复审 · Omni-161

- 固定 `a49621d802a3f760a88a25f0aa6e5c7c976a5d2c`，只审 Step 3 与 Step 2→3→4 接缝，不扩其他步、后续提交或全章；本章仍 `ready:false`。
- **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO，Omni-161 关闭。** 完整 `response.done · cancelled/client_closed` 留在所属卡片，queued→drain→WebSocket 1000 机制不变。
- scoped 审计 **13 stage entries、90 stage states（含 2 reduced）＋8 deep states、failures=[]**，SVG text→own-card containment 通过；最低桌面／手机字 **10.999962／10.999994 CSS px**，手机 controls 最大底边 **842.796875 < 844**，原中文 390 px 右侧越框 **6.208469 CSS px** 已归零。目标 readability／deep-check 通过，代表图已目检。
- 标准 mobile runner 的 `no ready chapters matched` 是未 ready 章选择器限制，不冒充通过。独立 coordination reviewer 因 API key 未授权未运行；真实儿童冷读、实时动画 pacing 和真实 realtime session／模型／GPU 验证未运行。证据 `state/coord-1217-0640-review/fixed-review.md`。

## 2026-12-16 作者修复 · Omni-161 Step 3 手机文本归属

**general reviewer 终审 scoped GO：Step 3 与 Step 2→3→4 接缝易读 12/12、原十二项 24/24、0 内容洞、0 个已观察最终显示洞（DOM 几何）。** 这是作者材料，不是协调 verdict；Omni-161 保持开放，本章保持 `ready:false`。

| 步／接缝 | 易读 /12 | 原十二项 /24 | 内容洞 / 最终显示洞 | R1 小学生复述 |
|---|---:|---:|---:|---|
| 3（含 Step 2→3→4 接缝） | 12 | 24 | 0 / 0 | 清理完成后，程序先结束回答文字，再标 cancelled，再发 session 关闭回执，最后用 1000 关闭连接。 |

- 手机 `response.done · cancelled/client_closed` 保留完整字段，只从较宽的 `result` 样式改为现有 `tag` 样式。桌面、协议字段和相位顺序不变。
- `scripts/omni20-step-audit.mjs` 新增 SVG text→own-card containment 门，并允许用 `OUT` 保存定向证据。基线 `.bot/out/omni161-before/report-s3.json` 复现 **57** 个越框失败；最终 `.bot/out/omni161-after/report-s3.json` 为 **13 stage entries、90 states（含 2 reduced）＋8 deep states、M=1／S=F=X=0、failures=[]**。
- 最终最低桌面／手机字 **10.999962／10.999994 CSS px**，手机 controls 最大底边 **842.796875 < 844**。中文 390 px 原 **6.208469 CSS px** 右侧越框已归零。
- 硬门：build **139 页**；Ch.20 transcript 连跑同 SHA-256 `ade7b1a67f2e70ccca6c8f145be3f71bbf73235cef73610ac176541d401b312f`、4 steps、0 flags；Step 3 readability **0 mechanical problems**；deep-check 4 steps；英文全章 mobile、中文 Step 3 mobile、zh-check 和 `git diff --check` 全过。临时 ready 只用于生成与检查，交付前已恢复 `ready:false`，`transcript/README.md` 不含临时行。
- 代表图 `.bot/out/omni161-after/s3-zh-390-direct-final.png`。当前模型和 reviewer 均未读取 PNG，未目检或声称视觉通过；真实儿童冷读、真实 Python 测试／socket／服务器／模型／GPU、辅助技术和全站回归未运行。

## 2026-12-15 协调固定复审 `8510a24c` · Omni-147 Step 4 与相邻接缝

**Step 4 与 Step 2→3→4 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞，Omni-147 关闭。本章保持 `ready:false`，不扩全章；后续 Omni-148 提交不继承本 verdict。**

- 卡住关闭、另一路独立清理、输出队列清空、fatal `cleanup_timeout`、无 `session.closed`、WebSocket 1011 的因果顺序完整；fake 标记、空 message、`reply=[]` 和 30 s 默认值均有解释。
- 固定 build **137 页**；目标 readability 通过。标准 scoped mobile／deep-check 因本章 `ready:false` 报 `no ready chapters matched`，不冒充通过；独立机制审计 **13 entries、101 stage states（含 2 reduced）＋8 deep states，failures=[]**。transcript 最终双跑同 SHA-256 `81e2dd474a6568d19c63b257d7f48d3f0f2de436bf2a634b68287d13b9f9ca8e80`。
- 中文 390×844 direct／previous 终相无文字碰撞、面板越界或控制出屏；代表图 `state/coord-1215-1600-review/screenshots/omni20-s4-zh-390-final.png`。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1600-review/fixed-review.md`。

## 2026-12-15 协调固定复审 `2de30098` · Omni-146 Step 3 与相邻接缝

**Step 3 与 Step 2→3→4 接缝 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞。原 queued→drain 机制缺口关闭，Omni-146 关闭；中文手机文本越框新增 Omni-161（P2）。本章保持 `ready:false`，不扩全章。**

- 三个终态事件分别在相位 4／5／6 发送，相位 7 才以 1000 关闭 WebSocket；同一成功例与下一步失败例的边界清楚。固定 build **137 页**，目标 readability／deep／zh／英中三宽 mobile 通过。
- 协调审计 **13 stage entries、90 stage states（含 2 reduced）＋8 deep states，M=1，failures=[]**。transcript 间歇性 `.counter` harness 失败经直接页面读取与两次完整重跑排除；最终双跑同 SHA-256 `615cfa49e10f59dffbc6b63f0e847405c8329fd7ce8036a4fe4c54c8d1775f64`。
- 中文 390×844 direct phase 5 的 `response.done · cancelled/client_closed` 右边越出所属卡片 **6.208459811056855 CSS px**，故最终显示洞为 1。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1452-review/fixed-review.md`、`omni-text-bounds.json`。

## 2026-12-15 作者 scoped 复审 · Omni-147 Step 4 与 Step 2→3→4 接缝

**作者材料，finding 保持开放，不转成协调 verdict。** 独立 reviewer 前两轮指出协议字段、fake 标记、相位合并、空 message、手机解释和中文默认值措辞问题；修复后终审 **GO**：Step 4 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0（DOM 几何）**。Step 2 保留成功等待，Step 3 机制不变，Step 4 明写另起的 source-derived client-close 变化例，接缝没有新增洞。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 4（含 Step 2→3→4 接缝） | 12 | adapter 清理卡住后，程序停止等待，完成另一路清理，发出错误而不是正常回执，再关闭连接。 | 24 | 0 / 0 | GO · Omni-147 作者材料 |

- `should_stall_close=true` 让 fake adapter 标记 `is_closed=true` 后无限等待。相位 1 显示卡住，相位 2 由 `wait_for` 超时并进入 `finally`；相位 3 本地清理完成，相位 4 清空旧输出，相位 5 让 fatal `cleanup_timeout` 入队并明确没有 `session.closed`，相位 6 runtime 变为 `CLOSED`，相位 7 发出 error，相位 8 才关闭 WebSocket 1011。
- 台上区分 `error.event_id` 与顶层 event id，说明 fake 标记不证明资源释放，并解释 `str(TimeoutError())=""`，所以 `message=""`。配置的 `close_error="release failed"` 不会执行。`30 ÷ 0.05 = 600×` 只比较配置，不充当机制验证。
- pinned `sglang-omni@5a31940561da1634de67d3bf60da6ce260ec2062` 的 `realtime_fakes.py:105-112`、`runtime.py:922-973`、`output_buffer.py:229-232`、`projection.py:343-354` 和 `protocol.py:113-160` 支持该顺序。公开 stalled 分支是 context-timeout；本步保留 client-close、event id 和 `reply=[]` 构造教学变化例，未运行 Python 测试或真实 socket。
- `.bot/out/omni20-audit/report-s4.json`：**13 stage entries、101 stage states（含 2 reduced）＋8 drawer states，M=1／S=0／F=0／X=0，failures=[]**。Step 2／3 复验分别为 **68／90 stage states**，各含 2 reduced 和 8 drawer states，均 `failures=[]`。最低可见 SVG 字约 **11 CSS px**，手机 controls 最大底边 **842.796875 < 844**。
- build **137 页**；transcript 连续两次成功生成均 **4 steps、0 flags**，SHA-256 同为 `ade7b1a67f2e70ccca6c8f145be3f71bbf73235cef73610ac176541d401b312f`；全章 readability **0 mechanical problems**；deep-check **ok（4 steps）**；zh-check **all clear**；本章英文及 Steps 2／4 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- 本章最终保持 `ready:false`；`ready:true` 只用于 scoped 检查，生成索引已恢复。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过；真人儿童冷读、真实 Python 测试／socket／服务器／模型／GPU、辅助技术和全站回归未运行。

## 2026-12-15 作者 scoped 复审 · Omni-146 Step 3 与相邻接缝

**作者材料，finding 保持开放，不转成协调 verdict。** 独立 reviewer 终审 **GO**：Step 3 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0（DOM 几何）**。Step 2→3 保持同一成功例，Step 3→4 明写另起失败例，接缝没有新增洞。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 3（含 Step 2→3→4 接缝） | 12 | 清理完成后，程序先发回答的最后文字，再发取消状态，再发 session 关闭回执，最后用 1000 关闭连接。 | 24 | 0 / 0 | GO · Omni-146 作者材料 |

- 相位 0–3 依次让 `response.output_text.done`、`response.done`、`session.closed` 入队；runtime 在第 3 相变为 `CLOSED`。相位 4、5、6 分别发送这三个终态，相位 7 才关闭 WebSocket 1000。桌面和手机都显示当前发送事件，并只高亮当前卡。
- 既有双语 deep 与 MDX 已正确描述 queue→CLOSED→按序 drain→socket 1000，本次让动画与这些出处一致。公开 pinned 实现 `sglang-omni@5a31940561da1634de67d3bf60da6ce260ec2062` 的 `runtime.py:950-973`、`output_buffer.py:336-429` 和 `protocol.py:113-160` 支持该顺序；没有运行 Python 测试或真实 socket。
- `.bot/out/omni20-audit/report-s3.json`：**13 stage entries、90 stage states（含 2 reduced）＋8 drawer states，M=1／S=0／F=0／X=0，failures=[]**。覆盖英中桌面、英中 360／390／430 px、direct／previous、reduced motion 和双语抽屉。最低可见 SVG 字为桌面 **10.999962 CSS px**、手机 **10.999994 CSS px**；手机 controls 最大底边 **842.796875 < 844**。审计分别断言相位 4–6 的可见 sender 文本，旧版同相全部 sent 会在机制、sender 文本和末相计数三处失败。
- build **137 页**；transcript 连跑均 **4 steps、0 flags**，SHA-256 同为 `615cfa49e10f59dffbc6b63f0e847405c8329fd7ce8036a4fe4c54c8d1775f64`；Step 3 readability **0 mechanical problems**；deep-check **ok（4 steps）**；zh-check **all clear**；本章英文及 Step 3 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- 本评分卡只覆盖 Step 3 与相邻接缝，不给 Step 4 或全章新的独立内容分，Omni-147 不在本单元。当前模型与 reviewer 均无图像输入，PNG 目检未运行；真人儿童冷读、真实 Python 测试／socket／服务器／模型／GPU、辅助技术和全站回归未运行。
