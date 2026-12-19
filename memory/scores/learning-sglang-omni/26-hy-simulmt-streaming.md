# Omni Ch.26 · Hy-SimulMT: translate while listening

## 2026-12-18 Author rework · Omni-198/199 phone display

Scope: Steps 1–6 and their adjacent in-chapter seams. The chapter stays `ready:false`; captions, desktop scenes, phase order, deep dives, and source claims stay unchanged. These are author scores for the two display findings, not coordinator closure.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Date |
|---|---|---:|---:|---:|---:|---|
| 1 | The model can try halfway and at the end; final-only waits for the end. | 12 | 24 | 0 | 0 | 2026-12-18 |
| 2 | One 1.6-second turn changes from 160 mel frames to 21 condensed frames, then pairing makes 11 sound slots. | 12 | 24 | 0 | 0 | 2026-12-18 |
| 3 | An empty answer still saves where its sound ended for the next request. | 12 | 24 | 0 | 0 | 2026-12-18 |
| 4 | Request 2 sends both halves and the empty turn, so two 11-slot turns make 22. | 12 | 24 | 0 | 0 | 2026-12-18 |
| 5 | The final drops history and reads one even chain, so the same sound needs 21 slots instead of 22. | 12 | 24 | 0 | 0 | 2026-12-18 |
| 6 | The client replaces the partial text with the final and completes with that final text. | 12 | 24 | 0 | 0 | 2026-12-18 |

- **Omni-198:** compact phone scenes and a four-line caption floor reduced the maximum controls bottom from `1117.765625` to `839.375` CSS px. The full matrix has 66 direct/previous entries and 438 phase states across English and Chinese at 360/390/430 px, with zero scoped failures.
- **Omni-199:** shorter English phone titles and the Step 1 tick/legend reflow removed every text and `loops` collision in the same matrix. The minimum rendered SVG font is `10.999992` CSS px.
- The independent reviewer first rejected Step 2 because compaction dropped the encoder gloss. The follow-up restored `condensed features` / `压缩后的声音特征` beside the total; a 12-entry, 84-state Step 2 rerun found it in all 48 phase 3–6 states. Final reviewer verdict: scoped GO, 12/12 and 24/24 on every step, zero content and final-display holes.
- Gates: build 141 pages; transcript twice at SHA-256 `8ed2954d0568959631c31fd37cf4ade3dab075d2cce365e8cf2276c1065f0660`, six steps and no flags; English and Chinese mobile at all three widths; readability, deep-check, zh-check, and `git diff --check` all pass.
- Screenshots: `.bot/out/omni199-after/`. This model and the reviewer cannot read PNG input, so neither claims a visual pass. A real child cold read, real Hy-SimulMT/model/GPU runs, and assistive-technology checks were not run.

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

## 2026-12-19 协调固定复审：`ad17a1d7c8`，六步及相邻接缝，Ch.26

- 固定范围包含队列中的连续六提交 `296004c538 1ad6cb15b3 f3af8f0488 8867ba40e1 829c271358 ad17a1d7c8`，在 `ad17a1d7c8842bbbd1aaf3d46c9c02b764cc3594` 审 **Steps 1–6、每步相邻接缝及 Ch.25→26 入口**；不扩更晚的 `32ed963380`、其他章或全章，公开 `ready:false` 不变。
- **Steps 1／2／3／4／5／6 各：易读 12/12；原十二项 23/24；0 内容洞、1 最终显示洞组；scoped NO-GO。** 共享手机 controls／纵向阅读断裂继续归 **Omni-198（P2，保持开放）**；固定版标题／loops／图例最终相无交叠，**Omni-199 的本轮已审范围关闭**，不据此宣称其他提交或其他页面通过。
- 固定树独立 build 两次均 **141 页**；目标 readability、`deep-check ONLY=omni26`、`zh-check ONLY=omni26`、英中三宽 mobile 均通过；transcript 两次生成一致，SHA-256 均为 `8ed2954d0568959631c31fd37cf4ade3dab075d2cce365e8cf2276c1065f0660`。临时 `ready:true` 只为 scoped 工具选页，复审后不发布。
- 最终 v4 探针覆盖 **78 stage entries、276 stage states、42 reduced states、48 deep entries**；机制变更 census **M6／S0／F0／X0**，只作证据不作失败门。最终失败 **114 条，全部 controls-bottom／纵向预算**；按步 **16／20／16／20／20／22**，按入口去重各 **8 个根因**，跨入口最大 bottom **1052.296875／1052.296875／1026.109375／1075.859375／1091.578125／1117.765625 CSS px**。**非纵向失败 0，标题／loops／图例交叠 0。** 最低正文字号 **11.836129610655737 CSS px**。
- 逐项目检 **108 张 v4 PNG** 的 14 张 contact sheets：双语六步 direct／previous／reduced 相位、英中三宽代表终相、Ch.25→26 中文入口及六组双语 deep drawer；另逐张打开中文 390 px 六步手机终相，标题、图例、返回 chip、caption 均完整可读，唯 controls 落在首屏之外。
- 主线程按当前章节、组件、双语 deep 和 pin `sglang-omni@1501ae488bb694b5ae4631bb7d631648bc649f3e` 的实现／测试／文档逐项核对：partial 计数、第二次 partial 追加、final 替换、文本到 speech 队列、明确结束不回填文本、旧结果隔离六条机制链均有来源且图／文／相位一致，故 **0 内容洞**。先前 missing-text、same-chapter previous 与 Ch.25→26 语言入口失败均为探针断言／导航 artifact，已修正后消失，不计产品缺陷。
- 本轮 **新增 finding 0／关闭 1（Omni-199 已审范围）**；下一 ID 仍 **Omni-200、ML-243、Voxt-269**。独立 cold/source 子复核因 API key 未授权未运行，真实儿童冷读和真实指令／模型／GPU／realtime session 验证未运行；证据 `state/coord-1219-0130-review/fixed-review.md`、`omni26-audit-v4/`、`contact/`。

## 2026-12-19 协调固定复审：`121a66609a`，Omni-198／199 跟进

- 固定 `121a66609ac38f48639903aad0a9bedb4d9ccc7b`（含 `9596618b9b 32ed963380`），审 **Steps 1–6、各相邻接缝及 Ch.25→26 入口**；不扩更晚 `41d3cb48c5`、其他章或全章，Ch.26 保持 `ready:false`。
- **Steps 1／2／3／4／5／6 各：易读 12/12；原十二项 23/24；0 内容洞、1 最终显示洞组；scoped NO-GO。** **Omni-198 保持开放**；**Omni-199 已审范围保持关闭**，不重开。
- 固定 build **141 页**，目标 readability、deep-check、zh-check 与英中三宽 mobile 全过；transcript 两次同 SHA-256 `8ed2954d0568959631c31fd37cf4ade3dab075d2cce365e8cf2276c1065f0660`。
- v6 审计 **78 stage entries、276 stage states、42 reduced states、48 deep entries**，census **M6／S0／F0／X0**，最低可见字 **11.836177147239264 CSS px**；生成 108 张 PNG，要求的中文手机终相与代表图已目检。
- 仍有 **18 条 direct reduced-entry 手机纵向预算失败**，每步 3 条，落在英文 390／430 px 与中文 430 px；最大 controls bottom **863.734375 > 844 CSS px**。这就是各步唯一的一组最终显示洞。
- 主线程按 pinned `sglang-omni@1501ae488bb694b5ae4631bb7d631648bc649f3e` 核对六条机制链，Step 2 的 encoder 白话解释仍在，故 **0 内容洞**。独立 cold/source 子复核因 API key 未授权未运行；真实儿童冷读和真实指令／模型／GPU／realtime session 验证未运行。证据 `state/coord-1219-0230-review/fixed-review.md`、`omni26-audit-v6/`。

## 2026-12-19 Author follow-up · Omni-198 production CSS order

Scope: the 18 remaining production direct reduced-entry failures on Steps 1–6. One selector changes from `.controls .caption` to `.viz > .controls .caption`; the four-line value, caption text, SVG, phases, and records stay unchanged. Ch.26 stays `ready:false`, Omni-199 stays closed, and the coordinator finding stays open.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes |
|---|---|---:|---:|---:|---:|
| 1 | The model can try halfway and at the end; final-only waits for the end. | 12 | 23 | 0 | 0 |
| 2 | One 1.6-second turn changes from 160 mel frames to 21 condensed frames, then pairing makes 11 sound slots. | 12 | 23 | 0 | 0 |
| 3 | An empty answer still saves where its sound ended for the next request. | 12 | 23 | 0 | 0 |
| 4 | Request 2 sends both halves and the empty turn, so two 11-slot turns make 22. | 12 | 23 | 0 | 0 |
| 5 | The final drops history and reads one even chain, so the same sound needs 21 slots instead of 22. | 12 | 23 | 0 | 0 |
| 6 | The client replaces the partial text with the final and completes with that final text. | 12 | 23 | 0 | 0 |

- Production loaded StepControls' equally specific five-line rule after the chapter rule. The stronger chapter selector restores the intended four-line floor. It does not hide text or shrink fonts.
- The production matrix went from 18 failures and a maximum controls bottom of `863.734375` to 36 entries with no failures and a maximum of `839.375`. The minimum font is `11.836177147239264` CSS px.
- Independent reviewer verdict: scoped GO, 12/12 readability and 23/24 original on every step, zero content and final-display holes. The reviewer report and author report have the same SHA-256, `e9881e83a42c6ffce247db2e445e4696a144fcf999d8f36887130f85b71bfd75`. A live CSSOM negative control restored the old selector and the `863.734375` failure.
- Gates: build 141 pages; transcript twice at SHA-256 `8ed2954d0568959631c31fd37cf4ade3dab075d2cce365e8cf2276c1065f0660`, six steps and no flags; readability, deep-check, zh-check, English and Chinese mobile, and `git diff --check` all pass.
- Screenshots: `.bot/out/omni198-after/`. This model and the reviewer cannot read PNG input, so neither claims a visual pass. A real child cold read, real Hy-SimulMT/model/GPU runs, assistive-technology checks, and a new full previous-entry/all-phase matrix were not run.

## 2026-12-19 协调固定复审：`7b57044766`，Omni-198 生产 CSS 跟进

- 固定 `7b5704476647a8b27f4a1eceeb7dd61f823a7b15`，只审 **Steps 1–6、各相邻接缝及 Ch.25→26 入口**；不扩更晚 `c5a6bfff37`、`3776385b11`、其他章或全章，Ch.26 保持 `ready:false`。
- **Steps 1／2／3／4／5／6 与上述接缝各：易读 12/12；原十二项 24/24；0 内容洞、0 最终显示洞；scoped GO。** **Omni-198 的本次已审范围关闭**；**Omni-199 已审范围保持关闭**，不重开。
- 固定树独立 build 两次均 **141 页**，目标 readability、deep-check、zh-check、英中三宽 mobile 全过；transcript 两次同 SHA-256 `8ed2954d0568959631c31fd37cf4ade3dab075d2cce365e8cf2276c1065f0660`。临时 ready 只用于 scoped 工具选页和导航检查，未进入提交。
- 最终审计 **78 stage entries、276 stage states、42 reduced states、48 deep entries**，census **M6／S0／F0／X0**，`failures=[]`；最低可见字 **11.836177147239264 CSS px**，最大手机 controls bottom **839.375 < 844 CSS px**。上一轮 18 条 direct reduced-entry 手机纵向预算失败本轮为 0，代表图已目检。
- 旧探针三条 Ch.25→26 timeout 是未 ready 章没有下一章链接的 artifact；临时 ready 后实际导航到 Ch.26 `01 / 06`，不记产品缺陷。
- 本轮 **新增 finding 0／关闭 1（Omni-198 已审范围）**；下一 ID 仍 **Omni-200、ML-243、Voxt-269**。独立 cold/source 子复核因 API key 未授权未运行；真实儿童冷读和真实指令／模型／GPU／realtime session 验证未运行。证据 `state/coord-1219-0430-review/`。
