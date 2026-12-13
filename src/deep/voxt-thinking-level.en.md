## Step 1 · The small label on the pill

> **In one line:** While the model tidies your words, the pill shows how hard it is thinking, and that level comes from the service setting.

### On the stage

- `LANGUAGE MODELS · THINKING` is the service's own setting. This example's service is set to `Medium (default)`, used unless a request picks another level.
- The pill below it holds a small label at the end of its row: `Thinking level: Medium (default)`. Before phase 1 the phone draws a dashed outline reading `the small label appears here`; in the final phase the capsule is the only text in the pill.
- At the end of the pill's row a small label appears: `Thinking level: Medium (default)`. It repeats the setting; it is not a separate place to store a level.
- A dashed line joins the small label to the settings card, because the small label shows that same value.
- At the bottom, a small level chip labelled `the level` and a dashed line sample labelled `same setting` are the legend: accent marks the level and the line that shows the same setting.

### The numbers on the stage

| Value | Meaning |
|---|---|
| Medium (default) | the service's setting, used by every request until one picks another |
| one small label | the pill has one labelled level at the end of its row |

**Changing a running request (not drawn here):** the caption's count uses the same constants as Steps 3–4: `VOXT_THINK_REQUESTS = 2` and `VOXT_THINK_PASTES = 1` (`numbers.ts:1199-1201`). A level change stops the running request (its answer is discarded) and sends the whole text again: 2 requests − 1 pasted answer = 1 discarded answer.

### In code

`pillThinks` returns true only while the session is `Composing`, its kind is Transcribe, Translate or Rewrite, and `llmThinkLevels` returns more than one level (`Voxt/session_overlay_menu_state.go:141-145`). `thinkButtonText` writes `Thinking level: %s (default)` when the request has no level of its own, reading the name from the provider's `Generation` (`:212-223`); that is why the Language models page and the small label cannot disagree. `thinkLevels` builds the rows from `providers.Capabilities(provider).ThinkModes` and returns nil when the service offers none (`:97-118`). The Medium example is constructed; the source of the name and the visibility rule are the code's.

### Next

What is in the menu that the small label opens?

## Step 2 · The menu, default first

> **In one line:** The menu's first row puts this request on the service default; the rows below the divider override it with a level chosen for this request.

### On the stage

- The pill sits at the bottom of the screen, so the menu opens above it, right edges lined up.
- The first row is `Medium (default)`, marked `current`; its second line reads `use the service default`, so picking it puts this request back on the service default.
- A divider, then `Low`, `Medium`, `High`; the note under them reads `another level for this request`, and each one overrides the default for this request only.
- A service that takes tokens instead would show budget rows; a service that takes efforts would show its effort names.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 1 default row | puts this request on the service's own level |
| 3 override levels | Low, Medium, High in this constructed service |
| 4 rows | the default plus the three overrides |

### In code

`thinkLevels` prepends a nil level (`session_overlay_menu_state.go:97-118`). `sessionThinkingValueOf(nil)` is the zero value and `thinking()` turns it back into nil (`:84-92`), so the first row means "no override". `chooseThinking` passes a row's level to `Rethink` when it differs from the session's thinking (`:271-291`); for the first row that call is `Rethink(id, nil)`, which returns this request to the service default. `buildSessionMenuViewState` marks the row equal to the request's current level as selected (`:64-77`), so with no override the first row is the marked one. `thinkLevelTitle` names the nil row from `settingLevel(generation)`, giving `High (default)` rather than `As in settings` (`:164-189`). `togglePillThinkMenu` opens the menu above the pill at the bottom and below it at the top (`session_e2e_pill_think_test.go:16-93`). The default row's second line and the note under the override rows are this chapter's; the flat row list and its names are the code's.

### Next

What happens to the request that is already running?

## Step 3 · Stop, clear, ask again

> **In one line:** Picking a level cancels the running request, drops its partial answer, and sends the same whole text again at the chosen level.

### On the stage

- The left card holds the same whole dictation text: `send the report to Priya on Thursday, and the…`. It is sent in full, not just the rest of it.
- Request 1 runs at the service default. Its bar stops part way, turns grey, and a line crosses it: `stopped · answer thrown away`.
- The pill first writes a partial answer (`Send the report to…`); picking Low drops it, the pill line now reads `“Send the report to” dropped`, and the small label reads `Thinking level: Low`.
- Request 2 starts from the beginning with the same whole text, at `Low`.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 2 requests | the cancelled one and the one at the chosen level |
| same whole text | both requests carry the whole dictation, not a remainder |
| 1 cleared answer | the stopped answer is cleared; it is never pasted or kept |

### In code

`chooseThinking` closes the menu, then calls `Manager.Rethink(sessionID, level)` when the menu came from the pill and the level differs from the current one (`Voxt/session_overlay_menu_state.go:271-291`). `Rethink` checks the kind and state (Transcribe, Translate or Rewrite, `Composing`), that the session was not skipped or stopped, and that the clean-up choice is still open; it then stores the level on the snapshot and the run, clears `Draft` and `Title`, cancels the current request, and wakes the clean-up loop (`internal/session/manager.go:343-371`). `Draft` is the text the pill had written so far; `Title` is its first line. `takeRethink` hands the loop the new request with the same generation context, and `cleanTranscribe` asks again from the start of the whole text (`internal/session/cleanup.go:249-285,543-565`). A segmented long text also starts again at the first piece (`Voxt/docs/behavior.md` §5.27b). The two bars are constructed; the stop and the restart-from-the-start are the code's.

### Next

Which of the two answers reaches your app?

## Step 4 · Only the new answer lands

> **In one line:** The second answer is pasted once and kept as one history record; the service's setting still holds the old level.

### On the stage

- The pill shows the tidied text: `“Send the report to Priya on Thursday.”`, with the small label reading `Thinking level: Low` still on it.
- One arrow points to the app at the cursor and says `paste 1 ×`: one insert, from the second request.
- The history card (the list of past answers) shows `1 record · done` holding this answer. The stopped request's answer never arrives.
- The Language models card still reads `Medium (default)`, marked `unchanged`. The level chosen for this request is not saved back.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 1 paste | only the second answer is inserted |
| 1 history record | one done record, holding that answer |
| Medium (default) | the service setting, still the default for the next request |

### In code

The end-to-end test shows the first request with no `thinking` field and the second with the chosen `off`, one paste, one done history entry, and `Snapshot.Thinking` holding the chosen level (`Voxt/session_e2e_pill_think_test.go:94-149`). `Rethink` never writes to the provider's `Generation`; it sets the session snapshot and the run's request, which `run.thinking` returns for the request (`internal/session/manager.go:343-371`; `internal/session/cleanup.go:574-580`). The one paste and one record in the picture are that test's shape; the words are a constructed dictation.

### Next

When does the small label appear at all, and what closes the menu?

## Step 5 · One menu, one request, one pill

> **In one line:** Escape closes the open menu without touching the request, a same-level pick sends no new request, and a local model has no small label.

### On the stage

- Phase 0: the first example's menu is open above its pill. Its request runs at Medium, with the bar filled to 40 percent of its track, and its pill carries the small label reading Medium.
- Phase 1: Escape. The menu frame and its rows leave; the same request stays at 40 percent and says `still running · unchanged`.
- Phase 2: the small label is clicked again and the menu returns, with the current `Medium (default)` row ringed and marked `current`.
- Phase 3: that row is picked. The menu closes, the request bar has not moved, and the note says `0 new requests`.
- Phase 4: a separately labelled new constructed example appears below. It has its own request on a local model; that model offers no levels, so its pill has no small label. The first example is not changed into it.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 40% | the first example's fill, as a share of its own track, in phases 0–3 |
| 0 new requests | a same-level pick asks nothing again |
| 1 new example | the local-model case is its own request, not the first one |

### In code

`pillThinks` lists Transcribe, Translate and Rewrite and requires `len(llmThinkLevels) > 1`, so a local model with no levels draws no small label (`session_overlay_menu_state.go:141-145`). In the end-to-end test, Escape on the open menu leaves the session composing and sends no new request (`session_e2e_pill_think_test.go:94-149`). `chooseThinking` closes the menu and returns without calling `Rethink` when `sameThinking` is true, so the request is not restarted (`session_overlay_menu_state.go:225-231,271-291`). Rewrite and translation answer cards use their own thinking button and menu (`Voxt/docs/behavior.md` §5.27a). The phases are constructed from these behaviours; the example service and the separate local-model example are constructed too.
