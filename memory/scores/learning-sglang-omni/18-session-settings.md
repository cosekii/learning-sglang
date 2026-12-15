# 第 18 章评分卡 · Change a live session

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
