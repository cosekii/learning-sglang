# Omni Ch.26 · Hy-SimulMT: translate while listening

## 2026-12-18 协调固定复审 · 六步手机布局

固定 `67a0641b5c5eef6bf53298bf44516692251156c8`，只审 Steps 1–6、各自相邻接缝和 Ch.25→26 接缝，不扩后续提交或全章。六步易读均 **12/12**、原十二项均 **23/24**、内容洞 **0**；每步各有 **1 组最终显示洞**，均为 scoped **NO-GO**，章保持 `ready:false`。

| 范围 | 协调 verdict | 内容洞 | 最终显示洞 | 最大手机 controls 底边（844 上限） |
|---|---|---:|---:|---:|
| Steps 1–6 与相邻接缝 | 各 scoped NO-GO | 各 0 | 各 1 组 | 960.640625 / 1052.296875 / 1026.109375 / 1033.953125 / 1091.578125 / 1117.765625 |

- **Omni-198（P2）**：英中 360／390／430 px 六步的 direct／previous 入口都出现 controls 越出首屏，舞台→caption→controls 的纵向阅读断裂；新审计 Steps 1–6 分别 **42／48／48／48／48／48** 条 scoped failure。
- **Omni-199（P2）**：英文手机各步 `loops` 与标题／步骤徽标碰撞，Steps 1–6 分别 **12／21／15／21／10／21** 条 overlap；Step 1 另有 2 条图例与标题碰撞。代表图 `state/coord-1218-2050-review/omni-audit-v2/s1-en-360-direct-p4.png`。
- Step 4 的 `mechanism changes` 和 `expected phases 0–6, got 0,1,2,3,4,6` 是 audit 探针 artifact，不记产品缺陷。首轮机制、英中三宽 mobile、readability、deep-check 与双语层门全过，transcript 两次同 SHA；固定 build **141 页**。
- 独立子评审因 API key 未授权未运行；真实儿童冷读和真实 Hy-SimulMT／模型／GPU／部署／辅助技术验证未运行。

## 2026-12-18 作者逐步复审

Draft chapter remains `ready:false`. Rows cover each named step and its adjacent handoff after the scoped author checks.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Weakest criteria | Date |
|---|---|---:|---:|---:|---|---|---|---|
| 1 | The first translation attempt can start after half the audio instead of waiting for the whole segment. | 12 | 24 | 0 | 0 | PNG visual inspection unavailable | 2026-12-18 |
| 2 | One 1.6-second turn becomes 21 encoder frames, then 11 sound slots after pairing. | 12 | 24 | 0 | 0 | PNG visual inspection unavailable | 2026-12-18 |
| 3 | A successful empty partial still saves its audio boundary, so the next request can remember the turn. | 12 | 24 | 0 | 0 | PNG visual inspection unavailable | 2026-12-18 |
| 4 | The second request sends both halves again, including the empty turn, so two 11-slot turns make 22. | 12 | 24 | 0 | 0 | PNG visual inspection unavailable | 2026-12-18 |
| 5 | The final drops history and reads one even chain, so the same sound needs 21 slots instead of 22. | 12 | 24 | 0 | 0 | PNG visual inspection unavailable | 2026-12-18 |
| 6 | The client replaces the partial text with the final segment and completes with that final text. | 12 | 24 | 0 | 0 | PNG visual inspection unavailable | 2026-12-18 |

Step 1 evidence: the whole-chapter review moved the shipped partial route before the final-only counterfactual, added the new-example label and model-to-client locator, and translated request states. `npm run build` built 141 pages. The six-step transcript has no flags; Step 1 readability has zero mechanical problems; deep-check and zh-check pass; the English chapter and Chinese Step 1 mobile checks pass at 360/390/430 px against the local 4324 server. Screenshots are under `.bot/out/ch26-review-step1/`. The current model cannot read PNG input, so no visual-pass claim is made.

Step 2 evidence: the phone now shows convolution in phase 2 and the encoder total in phase 3, matches the desktop order, colors only the padded frame orange, and documents its smaller formula panel. `npm run build` built 141 pages. The six-step transcript has no flags; Step 2 readability has zero mechanical problems; deep-check and zh-check pass; English and Chinese Step 2 mobile checks pass at 360/390/430 px. Phase-2 and final screenshots are under `.bot/out/ch26-review-step2/`. The same PNG inspection limitation applies.

Step 3 evidence: the caption now scopes history append to a successful empty partial, the request no longer uses Step 4's cumulative-resubmission term early, and `generated_text` changes from `waiting` to `""`. `npm run build` built 141 pages. The six-step transcript has no flags; Step 3 readability has zero mechanical problems; deep-check and zh-check pass; English and Chinese Step 3 mobile checks pass at 360/390/430 px. Initial and final screenshots are under `.bot/out/ch26-review-step3/`. The same PNG inspection limitation applies.

Step 4 evidence: Hy-SimulMT is now visible as the producer of the constructed second result, including on phones; EOT and history-boundary explanations have Chinese text. `npm run build` built 141 pages. The six-step transcript has no flags; Step 4 readability has zero mechanical problems; deep-check and zh-check pass; English and Chinese Step 4 mobile checks pass at 360/390/430 px. Initial and final screenshots are under `.bot/out/ch26-review-step4/`. The same PNG inspection limitation applies.

Step 5 evidence: phones retain the simultaneous-instruction label, Hy-SimulMT is visible as the final producer, and `39 + 3 = 42` is marked as an off-stage derivation rather than a stage input. `npm run build` built 141 pages. The six-step transcript has no flags; Step 5 readability has zero mechanical problems; deep-check and zh-check pass; English and Chinese Step 5 mobile checks pass at 360/390/430 px. Initial and final screenshots are under `.bot/out/ch26-review-step5/`. The same PNG inspection limitation applies.

Step 6 evidence: the blue legend without a matching domain object is gone; `transcription.segment`, the commit receipt and retained completion records now have plain-language labels beside their event names. `npm run build` built 141 pages. The six-step transcript has no flags; Step 6 readability has zero mechanical problems; deep-check and zh-check pass; English and Chinese Step 6 mobile checks pass at 360/390/430 px. Initial and final screenshots are under `.bot/out/ch26-review-step6/`. The same PNG inspection limitation applies.
