# Omni Ch.27 · FireRedTTS3: interleave text and latent patches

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
