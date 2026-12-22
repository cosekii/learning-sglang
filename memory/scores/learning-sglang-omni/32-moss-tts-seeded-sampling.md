# Omni Ch.32 · MOSS-TTS: repeat a sampling choice

## 2026-12-21 Author review · all five steps

Scope: Steps 1–5 and the Step 1→2→3→4→5 seams, including the actual Ch.31 Step 5→Ch.32 Step 1 link. The chapter remains `ready:false`. These are author scores, not a coordinator verdict.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Date |
|---|---|---:|---:|---:|---:|---|
| 1 | A has 33 choices alone or beside B; both requests together have 66. | 12 | 24 | 0 | 0 | 2026-12-21 |
| 2 | Public seed 7 becomes internal seed 1246815780, and B cannot change it. | 12 | 24 | 0 | 0 | 2026-12-21 |
| 3 | A moves to another storage row, but its draw inputs stay the same. | 12 | 24 | 0 | 0 | 2026-12-21 |
| 4 | ID 13 has the larger adjusted score, so A picks token 13 in both runs. | 12 | 24 | 0 | 0 | 2026-12-21 |
| 5 | Replay pads the unused row with zeros and returns A's token 13. | 12 | 24 | 0 | 0 | 2026-12-21 |

- The pstack implementer and reviewer roles were unavailable because their configured model does not exist. Two general design candidates supplied the arena. The independent general reviewer first returned NO-GO for wrong citation ranges, a missing all-active condition, an ambiguous Run 2 token label, reversed BLAKE2b wording, the wrong Step 2→3 question, two deep/slide mismatches, and reader overload. After fixes, its follow-up returned **scoped GO for every step at 12/12 readability and 24/24 original criteria, with zero content and final-display holes**.
- Numeric evidence: seed 7 hashes to digest `24 e6 50 ca 31 f1 33 15`, integer `0x1533f131ca50e624`, and internal seed `0x4a50e624 = 1246815780`. At `g=5`, text position is 165 and audio positions are 166–197. Candidate IDs 12 and 13 produce hashes 1661044230 and 1716934050, uniforms 0.386741997298 and 0.399754860066, and adjusted scores 0.051295944996 and 0.086752752713. Local column 1 therefore maps back to token 13. A local standard-library probe computed these values; no model, GPU or public test ran.
- Replay evidence: A alone writes seeds `[1246815780,0]` and steps `[5,0]`, so bucket 2 adds one zero row. B then A writes `[999,1246815780]` and `[5,5]`, so no row is padded. Both sliced outputs retain A's token 13. Whole-audio equality still needs identical prepared inputs and model scores; batch shape, device and kernels can change them. CPU fallback is not bit-exact with the GPU sampler.
- DOM audit `.bot/out/omni32-seed-audit/report.json`: 245 entries, 205 stage states and 40 deep states, M5/S0/F0/X0, `failures=[]`. It covers direct and previous entries, the actual Ch.31→32 link, all six phases, English and Chinese desktop, Chinese 390 px, reduced motion, bilingual four-width drawers, ARIA, focus trapping and return, KaTeX/table boundaries and phone vertical budget. Minimum rendered font is 10.61328125 CSS px; maximum phone controls bottom is 841.203125 px. The negative control expects token 12 and catches one intentional failure.
- Gates: final build 149 pages; transcript twice at SHA-256 `f75ade4aaa34a000aa9fcd72d105832ce46bfa900fcb9f47227187fc08720f48`, five steps and no flags; all five readability checks have zero mechanical problems; deep-check five steps; zh-check clear; English chapter and every Chinese step pass mobile at 360/390/430 px; `git diff --check` passes. Transcript has 1,811 words, below the 2,000-word warning line; omitted work is the actual CUDA/model/audio execution rather than filler.
- Screenshots are under `.bot/out/omni32-seed-audit/`. This model and the reviewer cannot read PNG input, so neither claims visual inspection. A real child cold read, public PyTorch tests, real model, GPU, audio session, assistive-technology checks and full-site regression were not run.
