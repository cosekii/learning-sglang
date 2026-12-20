# General reviewer output · Omni-201

## Scoped GO: Omni-201, Ch.19 Step 2

- **Readability:** **12/12**
- **Original twelve-item score:** **24/24**
- **Content holes:** **0**
- **Final display holes:** **0**
- **Must-fix items:** **None**

### Source and phase order

Pinned `sglang-omni@ef7d3106` matches the tutorial:

1. `ComponentSession.append` recognizes `CONFIGURE` and calls `configure`.
2. `configure` removes `type` from the payload, applies `nodes.tts.sentence_pause_ms=600`, stores the full candidate in `pending_settings`, and emits `CONFIGURED`.
3. While reply A remains active, `Replier.can_replace()` returns false. `apply_pending` therefore leaves the active component at 400 ms.
4. After `ComponentSession.append` returns, `ComponentHooks.append` sets `payload.data={"accepted":true}` and returns the payload.

All 11 non-reduced audit entries follow:

`append shown (phase 1) → pending 600 (2) → configured (3) → accepted (4) → recap (5)`

Reply A stays at 400 ms throughout. Neither response activates 600 ms. Both reduced-motion entries land directly on phase 5 with the complete recap and the same state.

### Presentation and alignment

- `SessionNodeReplacement.svelte:222-255` shows the client producer, both payload fields, `ComponentSession.configure` consumption, `configured`, then `ComponentHooks.append` and `accepted`.
- Desktop finals contain the explicit chain `append(configure) → pending 600 → configured → accepted`. Phone finals retain every producer, payload, consumer and value, with the `ComponentSession: pending 600 → configured` recap.
- English and Chinese captions match their ARIA labels in every recorded state. The bilingual MDX and deep panels give the same order and explicitly place `accepted` after `ComponentSession.append` returns.
- The generated transcript matches the component and prose.

### Evidence

`report-s2.json` contains **13 entries, 68 stage states including 2 reduced states, and 8 deep entries**, with `failures=[]` and **M1/S0/F0/X0**. Recorded gates show readability 0, deep-check/zh-check passing, English and Chinese Step 2 mobile passing at 360/390/430 px, and four transcript steps with zero flags.

### Child-level R1复述

“The client asks the session to save a 600 ms pause. `ComponentSession` saves it and says `configured`. Then `ComponentHooks.append` says `accepted`. Reply A keeps using 400 ms, because neither message turns on the new pause.”

Review boundary: no PNG inspection, file edits, or git mutations.

# General reviewer output · Omni-201 final-state follow-up

## Scoped GO: Omni-201 follow-up

- **Readability:** **12/12**
- **Original twelve-item score:** **24/24**
- **Content holes:** **0**
- **Final display holes:** **0**
- **Must-fix items:** **None**

The final-state gap is closed:

- Desktop keeps `ComponentSession → configured → session output reader` visible from phase 3 onward. From phase 4 onward, `ComponentHooks.append → accepted → client · not active` appears beneath it without replacing it (`SessionNodeReplacement.svelte:228-232`).
- Phone preserves both corresponding chains, `configured → output reader` and `accepted → client`, through the final phase (`SessionNodeReplacement.svelte:254-255`).
- Every final audit state, including both reduced-motion states, contains both producer→message→consumer chains. Reply A remains at 400 ms, and the pending value remains marked inactive.
- Bilingual deep panels and MDX name both consumers and state that both events remain visible in the final phase. The regenerated transcript matches the stage.

The regenerated audit confirms **13 entries, 68 stage states including 2 reduced states, plus 8 deep entries**, with `failures=[]` and **M1/S0/F0/X0**. My checks found no missing final consumers, active-value changes, caption/ARIA mismatches, overflow, overlaps, or controls outside the viewport. Readability, deep/zh, English and Chinese mobile gates pass, and the four-step transcript has zero flags.

No PNG inspection, file edits, or git mutations.
