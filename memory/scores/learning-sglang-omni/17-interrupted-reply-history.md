# 第 17 章评分卡 · Repair interrupted reply history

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
