# Omni Ch.26 · Hy-SimulMT: translate while listening

## 2026-12-18 作者逐步复审

Draft chapter remains `ready:false`. Rows cover each named step and its adjacent handoff after the scoped author checks.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Weakest criteria | Date |
|---|---|---:|---:|---:|---|---|---|---|
| 1 | The first translation attempt can start after half the audio instead of waiting for the whole segment. | 12 | 24 | 0 | 0 | PNG visual inspection unavailable | 2026-12-18 |
| 2 | One 1.6-second turn becomes 21 encoder frames, then 11 sound slots after pairing. | 12 | 24 | 0 | 0 | PNG visual inspection unavailable | 2026-12-18 |
| 3 | Even an empty answer leaves a note with its audio boundary, so the next request can remember the turn. | 12 | 24 | 0 | 0 | PNG visual inspection unavailable | 2026-12-18 |
| 4 | The second request sends both halves again, including the empty turn, so two 11-slot turns make 22. | 12 | 24 | 0 | 0 | PNG visual inspection unavailable | 2026-12-18 |
| 5 | The final drops history and reads one even chain, so the same sound needs 21 slots instead of 22. | 12 | 24 | 0 | 0 | PNG visual inspection unavailable | 2026-12-18 |
| 6 | The client replaces the partial text with the final segment and completes with that final text. | 12 | 24 | 0 | 0 | PNG visual inspection unavailable | 2026-12-18 |

Step 1 evidence: `npm run build` built 141 pages. Scoped transcript has one step and no flags after the footnote spacing fix; readability has zero mechanical problems; deep-check and zh-check pass; English and Chinese Step 1 mobile checks pass at 360/390/430 px against the local 4324 server. Screenshots: `.bot/out/ch26-step1/s1-en.png` and `s1-zh.png`. The current model cannot read PNG input, so no visual-pass claim is made.

Step 2 evidence: `npm run build` built 141 pages. Scoped transcript has two steps and no flags; Step 2 readability has zero mechanical problems; deep-check and zh-check pass; English chapter and Chinese Step 2 mobile checks pass at 360/390/430 px. Two mechanism states and the final state are saved under `.bot/out/ch26-step2/`. The same PNG inspection limitation applies.

Step 3 evidence: `npm run build` built 141 pages. Scoped transcript has three steps and no flags; Step 3 readability has zero mechanical problems; deep-check and zh-check pass; English chapter and Chinese Step 3 mobile checks pass at 360/390/430 px. Two mechanism states and the final state are saved under `.bot/out/ch26-step3/`. The same PNG inspection limitation applies.

Step 4 evidence: `npm run build` built 141 pages. Scoped transcript has four steps and no flags; Step 4 readability has zero mechanical problems; deep-check and zh-check pass; English chapter and Chinese Step 4 mobile checks pass at 360/390/430 px. Two mechanism states and the final state are saved under `.bot/out/ch26-step4/`. The same PNG inspection limitation applies.

Step 5 evidence: `npm run build` built 141 pages. Scoped transcript has five steps and no flags; Step 5 readability has zero mechanical problems; deep-check and zh-check pass; English chapter and Chinese Step 5 mobile checks pass at 360/390/430 px. Two mechanism states and the final state are saved under `.bot/out/ch26-step5/`. The same PNG inspection limitation applies.

Step 6 evidence: `npm run build` built 141 pages. Scoped transcript has six steps and no flags after the English caption removed fixture Han characters; Step 6 readability has zero mechanical problems; deep-check and zh-check pass; English chapter and Chinese Step 6 mobile checks pass at 360/390/430 px. Two mechanism states and the final state are saved under `.bot/out/ch26-step6/`. The same PNG inspection limitation applies.
