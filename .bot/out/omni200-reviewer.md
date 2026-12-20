# General reviewer output · Omni-200 corrections

## Scoped verdict: **GO** for the two corrections

- **Readability:** 12/12
- **Original:** 24/24
- **Content holes:** 0
- **Final-display holes:** 0
- **Must-fix items:** none

### Scope 1: Ch.18 creation wording

- The caption and desktop question use `when it is created`; the phone question uses `when created` (`src/components/omni/SessionSettings.svelte:63,396,416`).
- English deep and MDX use `when it was created` (`src/deep/omni-18-session-settings.en.md:161,170`; `src/pages/omni/ch/18-session-settings.mdx:24`). None uses `at open`.
- The seam audit checks the exact localized desktop/phone wording and rejects `at open` on the Ch.18 stage and in its deep drawer (`.bot/out/omni156-seam.mjs:102-106,118-120`).
- The generated report contains the corrected desktop and phone wording, with `failures=[]` across 8 entries (`.bot/out/omni200-seam-report.json:10-12,68-70,474`).

### Scope 2: Ch.19 Step 4 identities

- Desktop labels both nodes as S’s old/new TTS and keeps Reply A on the old card through closure (`src/components/omni/SessionNodeReplacement.svelte:338-348`). Phone does the same and explicitly retains `reply A done` (`:387-418`).
- English and Chinese deep files say that S and Reply A remain through the final phase (`src/deep/omni-19-session-node-replacement.en.md:154`; `.zh.md:154`). MDX makes the same claim in both languages (`src/pages/omni/ch/19-session-node-replacement.mdx:24,41`).
- The generated transcript preserves these identities (`transcript/omni/19-session-node-replacement.md:121-130,149`).
- Actual desktop, phone, and Chinese reduced-motion final states contain S’s old/new TTS and Reply A (`.bot/out/omni19-audit/report-s4.json:283-289,2819-2825,3577-3583`). The report has 13 entries, 68 stage states including 2 reduced, 8 deep entries, and `failures=[]` (`:2-16,3904`).

No new scoped content, caption/ARIA, deep, or DOM display hole appeared. No PNGs were inspected, and Omni-203 was not reviewed.
