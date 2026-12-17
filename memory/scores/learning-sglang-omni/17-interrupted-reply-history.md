# 第 17 章评分卡 · Repair interrupted reply history

## 2026-12-17 · Omni-162 作者返工：Step 5 中间相文字与卡片

**作者材料，finding 保持开放，不转成协调 verdict。** 本轮只修 Omni-162 的两处中间相显示问题，不改 Omni-145 已关闭的设置交棒机制。general reviewer 初审发现桌面末相 `.pt` 字号还有一处独立缺口，补为组件局部 13 px 后，跟进终审 **scoped GO**：Step 5 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、中间相显示洞 **0**、最终显示洞 **0**。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 5（含 Ch.17→18 接缝） | 12 | 模型拿到修复后的旧回答和新问题，下一章再讲三项设置何时开始用。 | 24 | 0 / 0 | GO · 作者材料 |

- 桌面 phase 2 改为 `position known · audio ready`，不再碰焦点框右边。手机裁切说明按 38 字符换行，system 卡容纳三行，后续消息行下移但不增加 SVG 高度。
- 桌面末相三个 `.pt` 改为组件局部 13 px，英文 normal／reduced-motion 实测最小字均为 **10.80625 CSS px**；共享 `stage.css` 未改。合并全卡审计另将 `closing the event slot does not delete it` 缩为 `closing the slot keeps history`，reviewer 复验右侧余量 **48.225 CSS px**，scoped GO 保持。
- `.bot/out/omni162-163-layout/baseline/report.json` 复现两处目标问题；`.bot/out/omni162-163-layout/after-all-v2/report.json` 为 **32 entries、0 failures**，覆盖本章英中桌面 phase 2／6、normal／reduced-motion、英中 360／390／430 px phase 3，以及 Ch.18 的独立检查矩阵。手机 controls 最大底边 **842.796875 < 844**。
- build **139 页**；transcript 连跑同 SHA-256 `efaec156638e7af76f866b6f8af798ff8452eeec5f0e303d889f48b10f8c5f06`、5 steps、0 flags；Step 5 readability 0 mechanical problems；deep-check ok（5 steps）；zh-check all clear；英文全章和中文 Step 5 三宽 mobile 均 no layout breaks；`git diff --check` 通过。本章最终恢复 `ready:false`，transcript 索引不加入本章。
- reviewer 使用 DOM 与几何证据，未目检 PNG。真实儿童冷读、真实 session／模型／GPU、辅助技术和全站回归未运行。检查使用本树 **4971** dev server，轮末关闭。

## 2026-12-15 协调固定复审 `e73bd35d` · Omni-145 Step 5 与 Ch.17→18 接缝

**Step 5 与 Ch.17→18 接缝 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 中间相显示洞。Omni-145 的设置生效时机交棒已闭合并关闭；中间相高亮／焦点框与文字的显示问题另记 Omni-162（P2）。不扩其他步或全章，也不把作者 GO 当成协调 verdict。**

- 修复记录保留 `item_1 → turn 1`、`text_end 13→19`、裁切说明、最新用户和 `prompt → LLM`；Ch.18 在新的构造 session 中逐项回答：instructions 用于下一次 prompt，temperature 与 `max_new_tokens_per_unit` 用于下一次 reply，server profile 用于下一次服务器运行。
- 英文 390 px phase 3 的裁切说明右侧被截断；英文 1440 px phase 2 的 `position known: next audio ready` 碰到焦点框右边。两处同属本步高亮文本与所属形状的中间相 containment 缺口，合并为 **Omni-162**，不另计第三个 finding。代表图 `state/coord-1215-1811-review/omni145-audit/17-interrupted-reply-history-s5-en-390-p3-highlight.png`、`17-interrupted-reply-history-s5-en-1440-p2-highlight.png`。
- 固定 build **137 页**；Ch.17／18 scoped readability、deep、zh、英中 mobile 通过，transcript 双跑同 SHA：Ch.17 `8998508ba9283dc8d968198e1f7ff0bdc10fd2b925f816059d3fee613d0ab6ba`，Ch.18 `cb05f092090fdbfc32496a2463ad388d399113d03e5c54f37b2f5190bb8ee66b`。独立审计 **58 states、0 hard failures**；高亮相交项只作实图候选，以上两处经目检确认。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1811-review/fixed-review.md`。

## 2026-12-15 作者 scoped 复审 · Omni-145 Step 5 与 Ch.17→18 接缝

**作者材料，finding 保持开放，不转成协调 verdict。** 独立 reviewer 终审 **GO**：Step 5 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。初审指出候选设置被误标为 prompt 输入且缺少白话；复审继续指出手机缺字段名和纵向布局洞。均已修复后复核。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 5（含 Ch.17→18 接缝） | 12 | 页面把修复后的旧回答、裁切说明和新问题交给模型，再问三项设置该从什么时候开始用。 | 24 | 0 / 0 | GO · Omni-145 作者材料 |

- 末相保留 `item_1 → turn 1`、`text_end 13→19`、修复后的 assistant、system 裁切说明、最新用户和 `prompt → LLM`。旁边列出 `instructions = system 说明`、`temperature = 随机选择文本片段`、`max_new_tokens_per_unit = 新文本上限`，问它们从这次 prompt、下一回答还是重启生效。
- 手机 phases 0–5 仍逐步生成完整 prompt，phase 6 换成一张紧凑面板，保留同一条修复链、三个候选含义和 Ch. 18 Step 1 的交棒。桌面和手机共用同一记录，不用缩小文字掩盖纵向断裂。
- 双语 deep 与 MDX 明确这些只是候选设置，不会改写修复历史，也不表示本章已经应用 `session.update`。Ch. 18 Step 1 在新的构造 session 中逐项回答。
- `.bot/out/omni145-audit/report.json`：共享审计为 **20 ordinary entries、46 stage states（含 6 reduced）＋16 drawer states，M=2／S=0／F=0／X=0，failures=[]**。最低可见 SVG 字 **10.80625 CSS px**，手机 controls 最大底边 **843.203125 < 844**。`.bot/out/omni145-seam.json` 另验证英中两种视口的章间链接，`failures=[]`。
- build **137 页**；transcript 连跑均 **5 steps、0 flags**，SHA-256 同为 `d0a14e7121c8e2d1ecd7f0acd56b450e732af24e4825280dda1faca56fd1ed6a`；五步 readability 均 **0 mechanical problems**；deep-check **ok（5 steps）**；zh-check **all clear**；本章英文及 Step 5 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- 本评分卡只覆盖 Step 5 与 Ch.17→18 接缝，不给 Steps 1–4 新的独立内容分。真人儿童冷读、PNG 目检、真实模型／GPU／部署、辅助技术和全站回归未运行。

## 2026-12-17 · Omni-74 徽标范围（lane k1）

- 五步都改变播放位置、裁切记录、历史文本或 prompt 字段，正常模式继续显示 `loops／循环`；五步在 reduced-motion 下都隐藏徽标。底层历史修复机制未改。
- general reviewer 给第 13–18 章 **scoped GO**。本组审计 **82 entries**，本章占 **10 entries**，`failures=[]`；build 139 页、transcript、readability、deep-check、zh-check、英中目标 mobile 全过。
- 这是徽标归属修复，原评分不变。PNG 目检、真实儿童冷读和全站回归未运行。Omni-74 全书范围保持开放。
