# Omni Ch.27 · FireRedTTS3: interleave text and latent patches

## 2026-12-19 协调固定复审：`c5be5f228f`，Step 4 与相邻接缝

- 固定 `c5be5f228f9d9cfa43c9dee0381de836740e5c9e`，只审 **Step 4 与 Step 3→4→5 相邻接缝**；不扩更晚提交、其他步或全章，Ch.27 保持 `ready:false`。
- **Step 4 与相邻接缝各：易读 12/12；原十二项 24/24；0 内容洞、0 最终显示洞；scoped GO。** 本轮新增／关闭 finding **0／0**；Omni-198、Omni-199 保持已关闭，不重复累计。草案 Omni-200／201 未采用、未分配。
- 固定 build **142 页**，目标 readability、deep-check、zh-check 与英中三宽 mobile 全过；transcript 两次同 SHA-256 `098715495ad31f633df12c756cbe4a832e1011d4ad5a5fd39924e71df567e135`。
- 干净 scoped 审计 **13 stage entries、55 stage states、7 reduced states、8 deep entries，failures=[]**；census **M1／S0／F0／X5**；最低字 **11.836458 CSS px**，手机 controls 最大底边 **837.734375 < 844 CSS px**。中文 390 px 终相与 deep 代表图已目检。
- 主线程按 `sglang-omni origin/main@be1c84958d0435a590f742febc883c4c51fb2d3e` 核对 vocoder 即时输出、PatchEncoder 反馈与下一 feed 的机制；构造记录不冒充真实 FireRedTTS3／模型／vocoder／GPU 运行。
- 独立 cold/source 子复核因 API key 未授权未运行；真实儿童冷读、真实模型／vocoder／GPU、辅助技术和全站回归未运行。证据 `state/coord-1219-1940-review/fixed-review.md`、`k1-audit/report.json`。

## 2026-12-19 Author chapter review · six-step draft

Scope: all six steps, their adjacent seams, the Ch.26→27 new-part opening, and the FireRed part closure. The chapter remains `ready:false`. The example is a constructed FireRedTTS3 Speaker request with `dual_stream=true` and `stream=true`, pinned to `sglang-omni origin/main@be1c84958d0435a590f742febc883c4c51fb2d3e`.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Date |
|---|---|---:|---:|---:|---:|---|
| 1 | Ten changes turn noise into one 160 ms patch; two patches are 320 ms. | 12 | 24 | 0 | 0 | 2026-12-19 |
| 2 | Two text feeds and one patch feed repeat, making two patches in seven feeds. | 12 | 24 | 0 | 0 | 2026-12-19 |
| 3 | Mixing two change amounts over ten updates makes one patch. | 12 | 24 | 0 | 0 | 2026-12-19 |
| 4 | One patch becomes sound and helps make the next patch. | 12 | 24 | 0 | 0 | 2026-12-19 |
| 5 | The second patch exists before the stop rule checks its score and count. | 12 | 24 | 0 | 0 | 2026-12-19 |
| 6 | Replaying old feeds resumes P or stops on C without making either patch again. | 12 | 24 | 0 | 0 | 2026-12-19 |

- Independent reviewer final verdict: **scoped GO**, 12/12 readability and 24/24 original criteria on every step, zero content holes and zero final-display holes, no must-fix findings. Two earlier NO-GO rounds led to the stop-token, replay-case, streaming-flag, source-range, colour and first-use-term repairs.
- Source fidelity: Step 5 derives its per-phase counts and returns C at decode 6. Step 6 separates no-stop-predicted case A (resume P) from stop-predicted case B (return C), keeps six feeds and two patches, and does not claim an interrupted-feedback requeue. Step 4 scopes immediate output to `stream=true`.
- Animation census: M=6, S=0, F=0, X=0. Every step changes a domain object or record. All 12 reduced-motion final captures have the expected counter and final phase. Screenshots are under `.bot/out/ch27-final/`; this model and the reviewer cannot read PNG input, so neither claims visual inspection.
- Gates: build 142 pages; English and Chinese mobile at 360/390/430 px; transcript twice at SHA-256 `098715495ad31f633df12c756cbe4a832e1011d4ad5a5fd39924e71df567e135`, six steps and no flags; deep-check six steps; zh-check clear; all six readability checks report zero mechanical problems; `git diff --check` passes.
- A real child cold read, real FireRedTTS3/model/vocoder/GPU execution, assistive-technology checks, and a full-site regression were not run. The cookbook source moved after the pin; this chapter deliberately keeps and verifies the pinned implementation rather than silently changing its facts.

## 2026-12-19 Author follow-up · Step 4 phone layout

Scope: the unreviewed Step 4 phone title and LoopProgress collision, plus the phone reading budget found during verification. The chapter remains `ready:false`. Desktop content, captions, deep dives, source facts, and the other five steps are unchanged.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Date |
|---|---|---:|---:|---:|---:|---|
| 4 | One patch makes sound now and also supplies input for the next patch. | 12 | 24 | 0 | 0 | 2026-12-19 |

- Before the fix, the English phone title overlapped `loops` by 28.406235 × 12.767700 CSS px in phases 0–5, including phases 3–4, for direct and previous entries. The phone stage also put the controls below the 844 px viewport, reaching 955.578125 px at 430 px.
- The phone title is now `PATCH → 2 USES`. The phone stage uses H=300 instead of 390. Compact consumer cards retain every record and phase. In phase 7, the next-step question replaces the next-feed line in the same box. English phone PatchEncoder labels now retain `256` and the queue count without crossing the card.
- The final audit covers English 360/390/430 px and Chinese 390 px, direct and previous entries, phases 0–7, and card containment. It reports `failures=[]`, minimum rendered SVG text 10.999994 CSS px, minimum card text padding 4.608398 CSS px, and maximum controls bottom 837.734375 px. Evidence: `.bot/out/ch27-step4-title-audit.json`.
- The general reviewer first returned NO-GO for two PatchEncoder card labels and insufficient bottom padding. After those fixes, the same reviewer returned scoped GO with 12/12 readability, 24/24 original criteria, and zero content or final-display holes.
- Gates: build 142 pages; transcript twice at SHA-256 `098715495ad31f633df12c756cbe4a832e1011d4ad5a5fd39924e71df567e135`, six steps and no flags; English full-chapter mobile and Chinese Step 4 mobile pass; Step 4 readability has zero mechanical problems; deep-check and zh-check pass; `git diff --check` passes.
- Screenshots are under `.bot/out/ch27-step4-after/`. Neither the author nor the reviewer can read PNG input, so neither claims visual inspection. A real child cold read and real model, vocoder, GPU, and assistive-technology checks were not run.
