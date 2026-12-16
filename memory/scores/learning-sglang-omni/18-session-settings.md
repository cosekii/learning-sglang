# 第 18 章评分卡 · Change a live session

## 2026-12-16 协调固定复审 `ad57be89` · Omni-156 Step 4 与 Ch.18→19 接缝

**Omni-156 的机制范围关闭；Step 4 与 Ch.18→19 接缝 scoped NO-GO：易读 12/12，原十二项 23/24，0 内容洞，1 最终显示洞。共享手机首屏几何另记 Omni-170（P2），不扩其他步、后续提交或全章。**

- Ch.18 Step 4 把同一个 session S 和 `params.nodes.tts.sentence_pause_ms=400` 交给 Ch.19 Step 1；启动 profile 仍为 200 ms。S 创建时的 node override 与需要重启的 profile 上限已分清。
- 固定 build **137 页**；目标 readability、deep、zh、英中三宽 mobile 通过，transcript 双跑同 SHA-256 `9ccbf7f9831a22c10f8e3ba6e616d0c7d40d5091903f264e042fb3e10d15eba2`。
- 修正审计 **20 rows**。4 个 previous-entry-only 失败标签是探针导航 artifact：direct 与 previous 的实际几何相同，中文 390 px controls bottom **848.97 > 844**，两种入口均支持本 verdict；代表实图已目检。
- 后续 `48496f8f a265360b b5c51427` 只算未审材料，不继承本 verdict。独立 `4f13` 因模型不可用未运行且未换模型；真实儿童冷读、真实 realtime session／服务器重启／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1216-0600-review/fixed-review.md`。

## 2026-12-16 作者跟进复审 · closing question 与 deep 指代

**作者材料，Omni-156 保持开放。** general reviewer 跟进终审 **GO，无剩余 must-fix**：Step 4 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

- closing question 改为 `What can S override when it is created?`，中文改为 `S 创建时能不用重启覆盖什么？`，不再提前使用 `at open`。双语 deep `Next` 明写 Ch.19 回到本步重启之前，本章 session 更新在第 2–3 步。
- `.bot/out/omni156-seam-report.json` 的 **8 entries、failures=[]** 覆盖英中桌面与三宽手机；Ch.18 Step 4 drawer 的 `.deep-body` 与 document overflow 均为 **0**，实际下一章链接和 Next 指代一致。
- build **137 页**；transcript 双跑同 SHA-256 `00ef8157615b35a89e8aff02ba9b36a759e3884111ba0094327e63902525dff2`；readability、deep-check、zh-check、英中三宽 mobile 全过。本章最终恢复 `ready:false`。

## 2026-12-16 作者 scoped 复审 · Omni-156 Step 4 与 Ch.18→19 接缝

**作者材料，Omni-156 保持开放，不转成协调 verdict。** general reviewer 初审为 Ch.18 Step 4 **11/12、22/24**，指出中文手机 recap 未翻译和末相文字相碰；修复后，同一 reviewer 终审 **GO**。两步均为易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 4（含 Ch.18→19 接缝） | 12 | 改服务器上限要重启；回到 S 创建时，只改它的发声停顿不用重启，200 ms 变成 400 ms。 | 24 | 0 / 0 | GO · 作者材料 |

- Step 4 把第 1–3 步的构造 session 命名为 S，保留 `max_sessions 16→32` 需要重启的机制，末相追问 S 创建时能不用重启覆盖什么。Ch.19 Step 1 回到 S 创建时，而不是改写后续记录，用 `params.nodes.tts.sentence_pause_ms=400` 回答；profile 保持 200 ms，只有这个 session 的 TTS 停顿变为 400 ms。
- `.bot/out/omni156-seam-report.json`：**8 entries、failures=[]**，覆盖英中 × 1440／360／390／430。探针核对实际 Ch.18 下一章链接、Ch.19 上一章链接、双语 deep `Next`、S 的身份与时间顺序、全部可见 SVG 文本碰撞、文档横溢和 controls 首屏底边。
- build **137 页**；Ch.18 transcript 双跑同 SHA-256 `9ccbf7f9831a22c10f8e3ba6e616d0c7d40d5091903f264e042fb3e10d15eba2`，Ch.19 为 `7d357964358220d5bad834b50ba1e6be9c6cfa3968f758a314fe778ef36e2a50`；两章 readability、deep-check、zh-check、英中三宽 mobile 均通过。两章仅在 scoped 检查时临时 `ready:true`，最终均恢复 `ready:false`。
- pstack-reviewer 因配置模型不存在未运行，改用 general reviewer。真实儿童冷读、PNG 目检、真实 realtime session／服务器重启／模型／GPU、辅助技术和全站回归未运行。

## 2026-12-15 协调固定复审 `e73bd35d` · Omni-145 Step 1 与 Ch.17→18 接缝

**Step 1 与 Ch.17→18 接缝 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 中间相显示洞。Omni-145 的内容交棒关闭；手机 phase 0 的设置说明与 A 卡边框相交另记 Omni-163（P2）。不扩其他步或全章。**

- 台上明确 `NEW CONSTRUCTED SESSION = this live conversation`，排除 Ch.17 的 `item_1` 与修复历史；正在运行的回答 A 保持 0.2，不被新值重写。末相正确保留 `Answer in Chinese.`、0.2→0.8、64→128 和 `max_sessions 16→32`。
- 英文 390 px phase 0 的 `token = small text · temperature = random choices` 穿过 A 卡下边框，中文同相也有对应相交候选；这是动画中间相显示洞，不影响末相内容结论。代表图 `state/coord-1215-1811-review/omni145-audit/18-session-settings-s1-en-390-p0-highlight.png`。
- 固定 build **137 页**；Ch.17／18 scoped readability、deep、zh、英中 mobile 通过，transcript 双跑同 SHA：Ch.17 `8998508ba9283dc8d968198e1f7ff0bdc10fd2b925f816059d3fee613d0ab6ba`，Ch.18 `cb05f092090fdbfc32496a2463ad388d399113d03e5c54f37b2f5190bb8ee66b`。独立审计 **58 states、0 hard failures**；上述问题由中间相实图确认，未被硬门空失败覆盖。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 realtime session／服务器重启／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1811-review/fixed-review.md`。

## 2026-12-15 作者 scoped 复审 · Omni-145 Step 1 与 Ch.17→18 接缝

**作者材料，finding 保持开放，不转成协调 verdict。** 独立 reviewer 终审 **GO**：Step 1 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。复审曾指出 session 白话缺失、手机末相丢字段名和纵向布局洞；均已修复后复核。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 1（含 Ch.17→18 接缝） | 12 | 下一次 prompt 用新说明，下一次回答用新的随机程度和 token 上限，下次服务器运行用新的启动设置。 | 24 | 0 / 0 | GO · Omni-145 作者材料 |

- 台上明写 `NEW CONSTRUCTED SESSION = this live conversation`，并排除 Ch. 17 的 `item_1` 与修复历史；跨章的只有候选设置的名字。手机用 `NEW SESSION = live conversation · no Ch. 17 item_1` 保留同一边界。
- 末相逐项回答 Ch. 17 Step 5：`instructions → next prompt`，`temperature` 和 `max_new_tokens_per_unit → next reply`，`server profile → next server run`。正在运行的回答 A 保持 0.2，不被新值重写。
- 手机把字段名和去向放进原有的三张消费者卡，保留 `Answer in Chinese.`、0.2→0.8、64→128 和 `max_sessions 16→32`。早相解释 token、temperature、scope 和 AI model，不把未解释的 LLM 缩写塞进紧凑布局。
- `.bot/out/omni145-audit/report.json`：共享审计为 **20 ordinary entries、46 stage states（含 6 reduced）＋16 drawer states，M=2／S=0／F=0／X=0，failures=[]**。最低可见 SVG 字 **10.80625 CSS px**，手机 controls 最大底边 **843.203125 < 844**。`.bot/out/omni145-seam.json` 另验证英中两种视口的章间链接，`failures=[]`。
- build **137 页**；transcript 连跑均 **4 steps、0 flags**，SHA-256 同为 `cb05f092090fdbfc32496a2463ad388d399113d03e5c54f37b2f5190bb8ee66b`；四步 readability 均 **0 mechanical problems**；deep-check **ok（4 steps）**；zh-check **all clear**；本章英文及 Step 1 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- 本评分卡只覆盖 Step 1 与 Ch.17→18 接缝，不给 Steps 2–4 新的独立内容分。真人儿童冷读、PNG 目检、真实 realtime session／服务器重启／模型／GPU、辅助技术和全站回归未运行。
