# Omni Ch.35 · Voxtral TTS: text to streamed PCM

## 2026-12-22 Author closeout · all eight steps

Scope: Steps 1–8 and the Step 1→2→3→4→5→6→7→8 seams. The chapter closes its part and remains `ready:false`. These are author and independent-reviewer scores, not a coordinator verdict.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Intermediate-display holes | Date |
|---|---|---:|---:|---:|---:|---:|---|
| 1 | Four frames wait; the fifth carries 185 codes representing 400 ms, not a latency measurement. | 12 | 24 | 0 | 0 | 0 | 2026-12-22 |
| 2 | The same IDs get different voice vectors and different cache keys when the voice changes. | 12 | 24 | 0 | 0 | 0 | 2026-12-22 |
| 3 | One hidden state makes one semantic code and 36 acoustic codes, totaling 37. | 12 | 24 | 0 | 0 | 0 | 2026-12-22 |
| 4 | Active A keeps output and feedback; B stops at EOS and C is retracted, so they contribute nothing. | 12 | 24 | 0 | 0 | 0 | 2026-12-22 |
| 5 | Four rows wait, five rows send, and the finish flush sends the two-row tail once. | 12 | 24 | 0 | 0 | 0 | 2026-12-22 |
| 6 | Each window rereads context but commits only new frames, advancing 0→10→20 without repeats. | 12 | 24 | 0 | 0 | 0 | 2026-12-22 |
| 7 | The 12-, 15- and 3-sample chunks contain the same pre-fade y sequence as full decode. | 12 | 24 | 0 | 0 | 0 | 2026-12-22 |
| 8 | One second is 48,000 raw PCM bytes, or 48,044 bytes with this writer's 44-byte WAV header. | 12 | 24 | 0 | 0 | 0 | 2026-12-22 |
| Seams | Each question opens the next labelled fixture, and the last step closes with the caller's byte checks. | 12 | 24 | 0 | 0 | 0 | 2026-12-22 |

- The pstack reviewer role was unavailable because its configured model does not exist. Independent general reviewers found the initial phone clipping, unit and identity errors, deep/stage mismatches, a static Step 6 reveal, missing fake-fade scope and source-of-truth duplicates. After fixes, the content reviewer returned **scoped GO for all eight steps and seams at 12/12 readability and 24/24 original criteria, with zero content, final-display and intermediate-display holes**. The presentation reviewer found no remaining must-fix. No real child cold read ran.
- DOM audits `.bot/out/omni35-audit/report-s1.json` through `report-s8.json`: **101 stage entries, 518 stage states including 16 reduced-motion states, 64 deep entries, `failures=[]`**. They cover direct and previous entries, English and Chinese desktop, English and Chinese 360/390/430 px, every phase, reduced motion, bilingual four-width drawers, ARIA, focus entry and return, KaTeX/table bounds and phone controls. The scoped animation census is M8/S0/F0/X0. Minimum desktop and phone fonts are 11.000006 and 10.760081 CSS px; maximum phone controls bottom is 820.265625 px.
- Step 6 records change from waiting to their actual members while `emitted` advances 0→10→20. `.bot/out/omni35-negative/report-s6.json` deliberately expects `10-negative` and catches one failure. A separate simulated media-change probe moved Step 3 from phase 1 to final phase 6 without the loop badge, then back to phase 0 with the loop badge restored; this tests the component's listener path, not an OS settings action.
- Gates: final `ready:false` build **153 pages**; transcript twice at SHA-256 `34486f2fb9011d00b40bca4e22186f1bea533afc0e8d54939effc6c4c61686f5`, eight steps and no flags; all eight readability checks have zero mechanical problems; deep-check eight steps; zh-check clear; English chapter and every Chinese step pass mobile at 360/390/430 px; `git diff --check` passes. Temporary `ready:true` and the transcript index row were restored.
- Screenshots are under `.bot/out/omni35-audit/`. This model and the reviewers cannot read PNG input, so neither claims visual inspection. Real child cold reads, public Python tests, checkpoint, server, GPU, synthesis, audio, assistive-technology checks and full-site regression were not run.
