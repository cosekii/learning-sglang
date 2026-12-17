# Voxt-194 Step 1 independent elementary-reader review

Scope: `sequential: all previous ready chapters + current transcript`.

Evidence used: transcript Step 1 (English and Chinese captions/prose), `src/deep/voxt-floating-pill.en.md` and `.zh.md` Step 1, and `.bot/out/voxt194-audit/report.json` mechanism states and DOM/geometry measurements (8 views × 5 phases, phone vertical budgets, deep drawer results, NOTICE gaps, negative control). No image input was available; no visual pass is claimed. Readability and picture/colour/animation scores below rest on text, DOM text, geometry and state-transition evidence only.

## R1 retelling (grade 5–6 wording)

One small box on the screen shows five different things one at a time: nothing, recording, working, a one-line warning, or the answer card. When the answer card stays open and a new recording starts, the new recording box gets its own second small window.

## Readability R1–R6

- R1 = 2: the retelling uses only box, recording, working, warning, answer card, all named on stage.
- R2 = 1: introduces the shared overlay, the five modes, and the second-window rule together.
- R3 = 1: `overlay`, `kept card` and `pill` get no plain-language gloss on the step; `mode` is anchored only by the drawn list.
- R4 = 2: English sentences are 12 and 12 words; Chinese about 21 and 15 characters; two sentences, no stacked causals.
- R5 = 2: only small counts (five modes, second window), all enumerated on stage.
- R6 = 1: report states show one window changing per phase (p0 dashed/empty; p1 icon+waveform+`Good morning`; p2 icon+5 dots; p3 `!`+label; p4 card+second window), mode line and list highlight follow, loops with reduced-motion at p4. But p4 adds card and second window in one phase, and the changed window content is not itself highlighted (only the list row is).

Readability total: 9/12.

## 12-item scorecard

1. Motivation first = 1: opens a new part with a map; no cost, problem or checkable number.
2. No assumed terms = 1: `overlay` and `kept` unexplained; `Transcribe` / `answer card` / `pill` appear earlier in Ch. 19 but are not re-grounded here.
3. Numbers have sources = 2: `five modes` and `2nd window` are named on stage and cited (`overlay.go:15-22`, `session_overlay_window.go:145-165`).
4. Picture speaks = 2: title, subtitle, mode line, five-row list and drawn states carry the point without the caption (DOM text only, no image claim).
5. One colour one meaning = 1: markup shows accent for pill, gen/amber for card, eos for notice, muted for dots; no legend, and accent-soft highlights the current row while accent draws the pill.
6. Before/after = 1: inputs (kept card, new pill) and output (second window) appear only together in p4; no phase shows the card alone first.
7. Step chains = 2: new-part opener; deep `Next` hands to Step 2's smallest face.
8. No rhetoric = 2: all stage lines are names or states.
9. Depth note = 1: no not-expanded note; `overlayModeNow` priority order and what `kept` means are left implicit.
10. Facts = 1: claims cite files/lines, but `check the shortcut` is neither sourced nor listed among constructed parts.
11. Chinese plain speech = 1: caption and deep read naturally; stage list descriptions stay English and `浮窗` names both pill and overlay.
12. Deep complete = 2: one line, on the stage, in code, Next; all identifiers cited; matches DOM.

24-point total: 17/24.

## Content holes (5)

1. `overlay` (English caption/title): what is an overlay? Missing in caption, stage and deep.
2. `kept answer card`: what makes a card kept — left open, not closed? Missing in caption, stage and deep.
3. `pill`: why is this box called a pill? Never defined; Ch. 19 only uses `recording pill` / `录音浮窗`.
4. `check the shortcut` (NOTICE p3): what shortcut, and where does this notice text come from? Not in deep, not marked constructed.
5. Second window reason: why a new window instead of drawing the pill over the card? Deep states the rule, not the why.

## Non-hole nits

- Chinese snapshots keep English mode-list descriptions (`nothing`, `icon + waveform + live line`, …) because of `t(what, what)` in the list.
- Chinese title `共用一块浮窗` uses `浮窗` for the shared overlay, while caption uses `窗口` and the second window uses `浮窗` for pill.
- p3 list row says `its own one-line view` but the drawing is only a `!` + label; `one-line view` is abstract.
- No colour swatches; notice colour is `--eos`.
- Geometry passes: 0 audit failures; NOTICE gap 17.47 px EN / 18.28 px ZH desktop; min visible font 11.00 CSS px desktop and 10.76 CSS px phone; phone caption tops 594.23–637.89 px and controls bottoms 792.41–836.06 px, all within 844 px.

## English/Chinese discrepancies

- Mode-list descriptions untranslated in Chinese.
- English caption/title says `overlay`; Chinese says `窗口`/`浮窗`, never introducing an overlay term.
- Chinese caption adds `when` (`答案卡留着时`); English says `A kept answer card opens…`; same rule, slightly different phrasing.
