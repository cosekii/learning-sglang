# Omni Ch.28 · Higgs TTS: delay, restore and stream

## 2026-12-19 Author review · Step 2 draft

Scope: Step 2 and the Step 1→2 seam. The chapter remains `ready:false`; later steps are not included in this commit.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Date |
|---|---|---:|---:|---:|---:|---|
| 2 | Codebook 1 starts one row late and codebook 2 starts two rows late, so six frames become eight staggered rows. | 12 | 24 | 0 | 0 | 2026-12-19 |

- Independent reviewer verdict: **scoped GO**, 12/12 readability and 24/24 original criteria, zero content holes. The review closed sample-rate units and zero-based versus one-based row-number findings.
- The delayed grid contains `6 + 3 − 1 = 8` rows and `18 real + 3 B + 3 E = 24` cells. Every real code stays on its diagonal.
- DOM audit `.bot/out/ch28-audit-s2/report.json`: 20 entries, direct and previous entries, early and final states, reduced motion, deep drawers, geometry and ARIA checks, `failures=[]`.
- Gates: build 143 pages; English and Chinese mobile at 360/390/430 px; transcript twice at SHA-256 `1946567c0a560b32fdc1845587c7c1dd7cb3987816718602ba6593e67e2706a9`, two steps and no flags; deep-check two steps; zh-check clear; Step 2 readability zero mechanical problems; `git diff --check` passes.
- Screenshots are under `.bot/out/ch28-audit-s2/`. Neither this model nor the reviewer can read PNG input. A real child cold read, real model, vocoder, GPU, assistive-technology checks and full-site regression were not run.

## 2026-12-19 Author review · Step 1 draft

Scope: Step 1 as a self-contained draft and its media-unit foundation. The chapter remains `ready:false`; later steps are not included in this commit.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Date |
|---|---|---:|---:|---:|---:|---|
| 1 | Higgs writes 200 sound codes each second in eight tables; the small grid fills six time rows with 18 codes. | 12 | 24 | 0 | 0 | 2026-12-19 |

- Independent reviewer verdict: **scoped GO**, 12/12 readability and 24/24 original criteria, zero content holes. Earlier NO-GO rounds fixed the codebook definition, unexplained vocabulary, Chinese wording, and draft-local scope.
- The stage derives `8 × 25 = 200 codes / second`, `1 ÷ 25 = 40 ms`, and `24,000 ÷ 25 = 960 samples / frame`. The public test's `6 × 3` matrix is explicitly a teaching example, not the real model's eight-codebook shape.
- DOM audit `.bot/out/ch28-audit-s1/report.json`: 16 entries, early and final mechanism states, direct desktop and phone entries, reduced motion, deep drawers, geometry and ARIA checks, `failures=[]`. The negative control changed the expected final code count and was caught in all nine final states.
- Gates: build 143 pages; English and Chinese mobile at 360/390/430 px; transcript twice at SHA-256 `5ba4edf34cd1a15188625d1bf2fe214a3bca38a56866f3fcbadc1f4c92797bd4`, one step and no flags; deep-check one step; zh-check clear; Step 1 readability zero mechanical problems; `git diff --check` passes.
- Screenshots are under `.bot/out/ch28-audit-s1/`. This model and the reviewer cannot read PNG input, so neither claims visual inspection. A real child cold read, real Higgs model, vocoder, GPU, assistive-technology checks, and full-site regression were not run.
