# Omni Ch.37 · VoxCPM: text to streamed PCM

## 2026-12-22 Author review · Step 1

Scope: Step 1 and the Ch.36 Step 7→Ch.37 Step 1 handoff. The chapter remains `ready:false`. These are author and independent-reviewer scores, not a coordinator verdict.

2026-12-22 correction review: the reader rejected the earlier wording and source alignment. The revision separates `T` from the request default, describes only the 898-patch truncation, replaces unexplained `fixture` and `checkpoint` on the opening stage, splits budget sources from patch-shape sources, cites `audio_vae.py:682,792`, and narrows Ch.36's closing to its chapter and part. A fresh independent reviewer returned **scoped GO at 12/12 and 24/24 with zero holes of all three types**. The regenerated transcript and strict phone control widths **335.0125 / 365.0125 / 405.0125 px** pass; the audit still has **13 entries, 156 stage states, eight deep entries and `failures=[]`**.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Intermediate-display holes | Date |
|---|---|---:|---:|---:|---:|---:|---|
| 1 | One model step writes bundles of numbers. Two limits cap how many bundles it can write, and the smaller limit wins. | 12 | 24 | 0 | 0 | 0 | 2026-12-22 |
| Ch.36→37 | Ming closes its part; the new VoxCPM part opens with its own public cap fixture. | 12 | 24 | 0 | 0 | 0 | 2026-12-22 |

- The independent general reviewer returned **scoped GO: 12/12 readability and 24/24 original criteria, with zero content, final-display and intermediate-display holes**. The first two reviews found missing motivation, an abstract patch gloss, prewritten result reveals, phone omissions and a dangling colour legend; the final source and DOM evidence closed them. No real child cold read ran.
- DOM audit `.bot/out/omni37-audit/report-s1.json`: **13 entries, 156 stage states including two reduced-motion states, eight deep entries, `failures=[]`**. It covers direct and Ch.36 previous-chapter entries, English and Chinese desktop, English and Chinese 360/390/430 px, all 14 phases, bilingual four-width native-modal drawers, ARIA, focus entry and return, formula/table bounds and phone controls. Minimum desktop and phone fonts are 11.000006 and 10.760417 CSS px; maximum phone controls bottom is 838.59375 px.
- Each public fixture row changes through input, derived bound and selected cap. `.bot/out/omni37-negative/report-s1.json` catches a metadata mismatch. `.bot/out/omni37-negative-render/report-s1.json` catches eight independently injected rendered-cap mismatches.
- Gates: final `ready:false` build **155 pages**; transcript one step and no flags; readability zero mechanical problems; deep-check one step; English chapter and Chinese Step 1 mobile at 360/390/430 px; zh-check clear; `git diff --check` passes. Temporary `ready:true` flags and the transcript index were restored.
- Screenshots are under `.bot/out/omni37-audit/`. This model and the reviewer cannot read PNG input, so neither claims visual inspection. Real child cold reads, public Python tests, checkpoint, server, GPU, synthesis, audio, assistive-technology checks and full-site regression were not run.
