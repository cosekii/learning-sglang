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

## 2026-12-22 Author review · Step 2

Scope: Step 2 and the Step 1→2 handoff. The chapter remains `ready:false`. These are author and independent-reviewer scores, not a coordinator verdict.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Intermediate-display holes | Date |
|---|---|---:|---:|---:|---:|---:|---|
| 2 | Three model versions use the same two boxes: one prepares the request, and the other makes patches and turns them into sound. | 12 | 24 | 0 | 0 | 0 | 2026-12-22 |
| Step 1→2 | Step 1 asks which versions decode patches; Step 2 names all three and shows their shared two-stage layout and decoders. | 12 | 24 | 0 | 0 | 0 | 2026-12-22 |

- The independent content reviewer returned **scoped GO: 12/12 readability and 24/24 original criteria, with zero holes of all three types** for Step 2 and the seam. Earlier reviews found route-instance wording, undefined `1.x`, untranslated cap text, a voice-input gloss, deep field mismatches and phase-order wording. The final text uses the same two-stage layout, explicit 1.0/1.5 and 2.0 decoder mappings, and implementation-only names only in `Route boundary`.
- The independent presentation reviewer found **zero product display holes** after the audit added descendant card bounds, connector/text collisions, previous-final captures, drawer panel bounds and forward/backward focus checks. Contrast and full accessibility-tree behavior remain untested; no reviewer inspected PNG input.
- Step 2 audit `.bot/out/omni37-audit/report-s2.json`: **13 entries, 79 stage states including two reduced-motion states, eight deep entries, `failures=[]`**. It covers English and Chinese desktop, English and Chinese 360/390/430 px, direct and previous entry, all seven phases, and bilingual four-width drawers. Previous entries capture Step 1 at its final phase before advancing. Minimum desktop and phone fonts are 11.000006 and 10.222396 CSS px; maximum phone controls bottom is 838.59375 px.
- Step 1 regression `.bot/out/omni37-audit/report-s1.json`: **13 entries, 156 stage states, eight deep entries, `failures=[]`**, including the actual Ch.36 final-to-Ch.37 link transition.
- `.bot/out/omni37-negative/report-s2.json` catches one injected metadata mismatch. `.bot/out/omni37-negative-render/report-s2.json` catches **11** independently injected rendered-cap mismatches. Both negative runs exit 1 as expected.
- Gates: final `ready:false` build **155 pages**; transcript **two steps, zero flags**, two runs with SHA-256 `04fb62ef5e79faf8b73cbe5cd113b9c18de06d2e655e09dfae24d5d23c5b55e8`; readability zero mechanical problems; deep-check two steps; English chapter and Chinese Step 2 mobile at 360/390/430 px; zh-check clear; `git diff --check` passes. Temporary `ready:true` and the transcript index row were restored with zero remaining diff.
- Representative captures are `.bot/out/omni37-audit/s2-zh-390-direct-p4.png`, `s2-zh-390-direct-final.png` and `s2-deep-zh-390.png`. The model and reviewers cannot read PNG input, so presentation claims use DOM, phase and geometry evidence instead. Real child cold reads, public Python tests, model files, server, GPU, audio, contrast measurements, assistive technology and full-site regression were not run.
- P2 follow-up: the bilingual `On the stage` bullets now name the desktop patch icons and the phone inline alternative explicitly. The component and scores did not change. Build, deep-check, zh-check, readability and **79 stage + eight deep states** pass; two transcript runs retain SHA-256 `04fb62ef5e79faf8b73cbe5cd113b9c18de06d2e655e09dfae24d5d23c5b55e8`.

## 2026-12-22 Author review · Step 3

Scope: Step 3 and the Step 2→3 handoff. The chapter remains `ready:false`. These are author and independent-reviewer scores, not a coordinator verdict.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Intermediate-display holes | Date |
|---|---|---:|---:|---:|---:|---:|---|
| 3 | With no transcript, VoxCPM2 keeps the recording separate. With any transcript, even an empty one, it continues from that recording. | 12 | 24 | 0 | 0 | 0 | 2026-12-22 |
| Step 2→3 | Step 2 asks how a recording changes the layout; Step 3 answers with `None` versus a transcript. | 12 | 24 | 0 | 0 | 0 | 2026-12-22 |

- The independent content reviewer returned **scoped GO: 12/12 readability and 24/24 original criteria, with zero holes of all three types** for Step 3 and the seam. Pinned checks cover `None`, `""`, whitespace and non-empty transcripts, preprocessing versus engine placement, prompt order, the verbatim trailing space, and VoxCPM2-only scope.
- The independent presentation reviewer initially found a phone-only disclosure omission. After adding localized constructed/no-model-run and dual/history labels to every phone state, it returned **GO for intermediate and final display with zero holes**. All 43 phone states contain both disclosures; contrast and full accessibility-tree behavior remain untested.
- Step 3 audit `.bot/out/omni37-audit/report-s3.json`: **13 entries, 68 stage states including two reduced-motion states, eight deep entries, `failures=[]`**. It covers English and Chinese desktop, English and Chinese 360/390/430 px, direct and previous entry, all six phases, and bilingual four-width drawers. Previous entries capture Step 2's final voice-recording question before advancing. Minimum desktop and phone fonts are 10.806250 and 10.222396 CSS px; maximum phone controls bottom is 838.59375 px.
- Regressions keep Step 1 at **156 stage states** and Step 2 at **79 stage states**, each with eight deep entries and `failures=[]`. `.bot/out/omni37-negative/report-s3.json` catches one metadata mismatch; `.bot/out/omni37-negative-render/report-s3.json` catches **11** rendered `g1_A` mismatches. Both negative runs exit 1 as expected.
- Gates: final `ready:false` build **155 pages**; transcript **three steps, zero flags**, two runs with SHA-256 `0485207619c913cb7c1bbcf8708ee1b6db9d6b0e40b9870b3f054e8abdb39b68`; readability zero mechanical problems; deep-check three steps; English chapter and Chinese Step 3 mobile at 360/390/430 px; zh-check clear; `git diff --check` passes. Temporary `ready:true` and the transcript index row were restored with zero remaining diff.
- Representative captures are `.bot/out/omni37-audit/s3-zh-390-direct-p3.png`, `s3-zh-390-direct-final.png` and `s3-deep-zh-390.png`. The model and reviewers cannot read PNG input, so presentation claims use DOM, phase and geometry evidence instead. Real child cold reads, public Python tests, model files, server, GPU, audio, contrast measurements, assistive technology and full-site regression were not run.

## 2026-12-22 Author review · Step 4

Scope: Step 4 and the Step 3→4 handoff. The chapter remains `ready:false`. These are author and independent-reviewer scores, not a coordinator verdict.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Intermediate-display holes | Date |
|---|---|---:|---:|---:|---:|---:|---|
| 4 | The next pass uses one saved patch for two jobs and does not encode that patch again. | 12 | 24 | 0 | 0 | 0 | 2026-12-22 |
| Step 3→4 | Step 3 asks how `g1` feeds the next pass; Step 4 opens a new request C and shows the saved patch and feedback being reused. | 12 | 24 | 0 | 0 | 0 | 2026-12-22 |

- The first independent review returned **NO-GO: 9/12 and 18/24 with six content holes**. It found an overfull vocabulary, an invented numeric encoder pair, an unscoped V2 factor, off-stage details in `On the stage`, a phone/deep mismatch and a stale transcript. The correction presents one saved patch with two reuses, separates the production `F = encode(g)` rule from independent test assignments, labels `VoxCPM2 TEST` and learned production fusion, moves implementation details into the boundary and regenerates the transcript.
- The same independent reviewer then returned **scoped GO: 12/12 readability and 24/24 original criteria, with zero content, final-display and intermediate-display holes** for Step 4 and the seam. The Step 3→4 identity boundary is explicit: C is separate from A and B. The all-9 patch and `[1,2,3,4]` feedback remain independent fixture assignments; the four-times residual belongs only to the public test's `[1,3]` fusion weights.
- Step 4 audit `.bot/out/omni37-audit/report-s4.json`: **13 entries, 79 stage states including two reduced-motion states, eight deep entries, `failures=[]`**. It covers English and Chinese desktop, English and Chinese 360/390/430 px, direct and previous entry, all seven phases and bilingual four-width drawers. Previous entries capture Step 3's `g1` question before advancing. Minimum desktop and phone fonts are **11.000006 and 10.760417 CSS px**; maximum phone controls bottom is **838.59375 px**. The final and reduced states retain the production rule, independent assignment, saved row, both model-part inputs, next-patch path and stopping question.
- Step 3 regression `.bot/out/omni37-audit/report-s3.json`: **13 entries, 68 stage states including two reduced-motion states, eight deep entries, `failures=[]`**. `.bot/out/omni37-negative/report-s4.json` catches one injected metadata mismatch; `.bot/out/omni37-negative-render/report-s4.json` catches **33** independently injected rendered-feedback mismatches. Both negative runs exit 1 as expected.
- Gates: final `ready:false` build **155 pages**; transcript **four steps, zero flags**, two runs with SHA-256 `03b35cfb647c06342a1fd7896b014f55719d16d9483e31af9914a4fa9eb1e4df`; readability zero mechanical problems; deep-check four steps; English chapter and Chinese Step 4 mobile at 360/390/430 px; zh-check clear; `git diff --check` passes. Temporary `ready:true` and the transcript index row were restored with zero remaining diff.
- Representative captures are `.bot/out/omni37-audit/s4-zh-390-direct-p4.png`, `s4-zh-390-direct-final.png` and `s4-deep-zh-390.png`. This model and the reviewers cannot read PNG input, so neither claims visual inspection; presentation claims use DOM, phase and geometry evidence. Real child cold reads, public Python tests, model files, server, GPU, audio, contrast measurements, assistive technology and full-site regression were not run. The stopping question is the planned Step 5 handoff, not a readiness claim.
