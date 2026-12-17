# Omni Ch.24 · Magenta RT3: reuse a released row

## 2026-12-17 作者 scoped 复审 · Omni-74（4/4）

**general reviewer scoped GO，must-fix 0；只审徽标归属，原内容分不变，Omni-74 保持开放。** Steps 1–7 的行、缓存、mask、codes、decode 与计数器都随相位变化，七个徽标保留。全批审计 **104 entries、128 states、failures=[]**，build **139 页**，六章目标硬门通过。

Scoped author reviews on 2026-12-16. Each score covers the named step and its adjacent handoff, not the whole chapter.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Display holes | Weakest criteria | Date |
|---|---|---:|---:|---:|---:|---|---|
| 1 | The computer marks row 4 free for B, but five boxes of A’s old numbers are still stored. | 12 | 24 | 0 | 0 | none after review | 2026-12-16 |
| 2 | B takes A’s old row; the engine replaces A’s inputs with B’s, but A’s old K/V and codes stay in memory. | 12 | 24 | 0 | 0 | none after review | 2026-12-16 |
| 3 | B’s first input warms up the sound reader. The engine counts it, but no music is decoded and the model stays at frame 0. | 12 | 24 | 0 | 0 | draft-only GO; Step 4 deferred | 2026-12-16 |
| 4 | B puts its new music numbers in slot 0; the old A numbers stay in their cells, but attention can read only B0. | 12 | 24 | 0 | 0 | draft-only GO; Step 5 deferred | 2026-12-16 |
| 5 | B replaces A’s saved entries one by one, and each entry reads only itself and earlier entries. | 12 | 24 | 0 | 0 | scoped GO | 2026-12-16 |
| 6 | B turns its twelve new codes into frames, but a first-time switch multiplies them by zero, so no sound comes out; the switch then turns off. | 12 | 24 | 0 | 0 | scoped GO | 2026-12-16 |
| 7 | B uses only its own two pieces of music, its next try to make sound is not muted, and it keeps two pieces of output after returning the row. | 12 | 24 | 0 | 0 | scoped GO | 2026-12-16 |

Step 1 evidence: `.bot/out/omni24-s1-audit-v3/report-s1.json` — 10 stage entries, 42 states, 8 deep entries, M=1/S=F=X=0, failures=[]; independent general reviewer scoped GO.

Step 2 evidence: `.bot/out/omni24-s2-audit-v3/report-s2.json` — 13 stage entries, 68 states, 8 deep entries, M=1/S=F=X=0, failures=[]; independent general reviewer scoped GO.

Step 3 evidence: `.bot/out/omni24-s3-audit-v2/report-s3.json` — 13 stage entries, 57 states, 8 deep entries, M=1/S=F=X=0, failures=[]; independent general reviewer draft-scoped GO with `ready:false` restored before commit.

Step 4 evidence: `.bot/out/omni24-s4-audit-v2/report-s4.json` — 13 stage entries, 57 states, 8 deep entries, M=1/S=F=X=0, failures=[]; Step 3 regression also failures=[]; independent general reviewer scoped GO.

Step 5 evidence: `.bot/out/omni24-s5-audit-v4/report-s5.json` — 13 stage entries, 288 states, 8 deep entries, M=1/S=F=X=0, failures=[]; independent general reviewer draft-scoped GO after the operation-order, reduced-state, numeric-example and source-scope fixes; `ready:false` restored before commit.

Step 6 evidence: `.bot/out/omni24-s6-audit-v2/report-s6.json` — 13 stage entries, 57 states, 8 deep entries, M=1/S=F=X=0, failures=[]; Step 5 seam audit has 288 states and failures=[]; independent general reviewer draft-scoped GO after the deferral and deep/stage alignment fixes; `ready:false` restored before commit.

Step 7 evidence: `.bot/out/omni24-s7-audit-v2/report-s7.json` — 13 stage entries, 90 states, 8 deep entries, M=1/S=F=X=0, failures=[]; Step 6 seam audit has 57 states and failures=[]; independent general reviewer scoped GO after the alignment and publication fixes; `ready:false` restored before commit.
