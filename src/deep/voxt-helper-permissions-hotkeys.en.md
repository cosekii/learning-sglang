## Step 1 · A key becomes a message

> **In one line:** The Swift helper recognizes the default Right Option shortcut and emits one `hotkey.event` JSON message. With no dictation running, the Go app routes it to start Transcribe.

### On the stage

- The picture builds in phases: the tap appears first, then the helper, then the message box, whose three field rows arrive one at a time; the Go app then appears `idle`, and the arriving message switches it to `START`. Blue marks only the message and its route.
- You tap `Right ⌥`: Right Option, the default Transcribe shortcut. Left Option does not match this default binding.
- Swift helper: the companion program that listens for the key. It recognizes this tap and does not capture audio in this step.
- One JSON message: JSON gives each fact a name and a matching value. The stage reads three fields on separate rows with plain-language meanings, while the transport still uses one line. The blue box and arrows show the message moving from the helper to the Go app.
- `hotkey.event`: the value of `method`, identifying this as a hotkey message.
- `transcribe/0`: the value of `binding`, identifying Transcribe binding number 0, the default dictation key in this example. Binding IDs start at 0, so number 0 is the first.
- `trigger`: the value of `phase`, meaning the tap has fired rather than the down or up phase of a long press.
- Go app: the main program. `Transcribe` means dictation. No dictation was running in this example, so the route produces `Start Transcribe`.

### The mapping

$$
K \xrightarrow{H} M \xrightarrow{R} A
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $K$ | One Right Option tap | This step's constructed input |
| $H$ | Hotkey recognition in the Swift helper | `HotkeyTap.decide` |
| $M$ | One `hotkey.event` message | The notification written by the helper |
| $R$ | Hotkey routing in the Go app | `hotkey.Route` |
| $A$ | The action that starts Transcribe | The route result for `trigger` while idle |

### The numbers on the stage

One key press crosses two programs as one hotkey message and produces one start action. These counts describe this step's constructed route, not performance measurements. A key press does not start a dictation in every application state.

### What else the message carries

Each line the helper writes to stdout contains one JSON message. `hotkey.event` is a notification: it reports an event and needs no answer from the app. The stage extracts three fields to explain the route. A real event also carries `behavior` and `t` on the helper's monotonic clock, and can carry `heldMs`, the front app and the configuration `generation`. A public fixture contains the same three shown values and `behavior: tap`.

This step assumes the required permission already works and draws only the successful route. Permission retries, the Carbon fallback for plain key combinations and why another tap during recording stops rather than starts belong to later steps. After the Go app starts Transcribe, the session enters `Recording` and sends `capture.start` to the helper. Microphone audio therefore follows the start action; it is not inside this hotkey message.

### Next

The tap started dictation because no session was running. The next step keeps the same key but changes the session's state, and the route changes with it.

### Source

Public baseline: <code>sglang-omni@<wbr>52aab78e85f15da0e85d<wbr>1dbdee3bfe6ffc7cbc84</code>. Paths are relative to that repository.

- Default Transcribe shortcut `RightOption` with tap behavior: <code>Voxt/internal/settings/<wbr>settings.go:357,<wbr>379</code>; binding ID construction: <code>Voxt/internal/hotkey/<wbr>hotkey.go:282,<wbr>304</code>.
- The helper recognizes events and emits `hotkey.event`: <code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Hotkey.swift:240-250,<wbr>269-274</code>.
- One JSON message per line, helper to app over stdout: <code>Voxt/docs/<wbr>helper-protocol.md:9-13</code>; notifications have no `id`: lines 18-24; event fields: lines 88-97.
- Go event structure: <code>Voxt/internal/helper/<wbr>proto/hotkey.go:113-127</code>; app notification receiver: `Voxt/helperlink.go:140-152`.
- `trigger` while idle returns `Start`: <code>Voxt/internal/hotkey/<wbr>route.go:114-121</code>; its test: <code>Voxt/internal/hotkey/<wbr>hotkey_test.go:419</code>.
- Transcribe starts in `Recording`: <code>Voxt/internal/session/<wbr>run.go:192-202</code>; `capture.start` goes to the helper: <code>Voxt/internal/session/<wbr>helperio.go:20-35</code>.
- A public fixture of the same event type: <code>Voxt/helper/Fixtures/<wbr>hotkey.jsonl:3</code>.

## Step 2 · One key, four session states

> **In one line:** The Go app reads where the session is before it acts, so the same dictation key starts a session when idle, stops the recording while recording, waits while busy, and starts another session while an answer is still streaming.

### On the stage

- Four rows are the four states the router knows: `IDLE`, `RECORDING`, `BUSY` and `COMPOSING`. The table fills one row per phase, and the row that just arrived has the blue border. Two columns are the two keys: a dictation key and the cancel key.
- `IDLE`: no session, or one that already ended. A dictation key opens a session (`START`). The cancel key does nothing here; those keys go to the app in front.
- `RECORDING`: the microphone is on. With Strict shortcuts off (the default), any dictation binding stops it (`STOP`) and the session goes on to recognition. The cancel key drops the whole session. Step 3 shows what Strict shortcuts changes.
- `BUSY`: the app is recognising or delivering. A dictation key waits; only the cancel key acts.
- `COMPOSING`: an answer card is still streaming. A dictation key opens a new session, and the old answer finishes in the background. The cancel key drops the streaming session.
- Start, stop and cancel are the three actions in this table. Each cell also says what the action does in plain words.

### The mapping

$$
A=\mathrm{Route}(E,P,H,S,F)
$$

| Symbol | What it is | Where it comes from |
|---|---|---|
| $E$ | The key event: a binding and a phase (`trigger`, `down` or `up`) | `hotkey.event` from the helper |
| $P$ | The session phase: `Idle`, `Recording`, `Busy` or `Composing` | The Go session |
| $H$ | The binding whose long press started this session (`""`: none) | The session |
| $S$ | The feature that started this session with Strict shortcuts on (`""`: off) | Settings |
| $F$ | Whether Return finishing is live for this recording | The recording plan |
| $A$ | `start`, `stop`, `cancel` or nothing | Route's `Decision.Action` |

### The numbers on the stage

Four session states and two keys make eight cells in the table.

| $P$: session state | Dictation key tap | Cancel key tap |
|---|---|---|
| `IDLE` | `start` | nothing; keys pass through |
| `RECORDING` | `stop` | `cancel` |
| `BUSY` | nothing yet | `cancel` |
| `COMPOSING` | `start` | `cancel` |

The counts describe this constructed table, not how often each state occurs. The same tap is one event; only the session state changes the answer.

### The source checks and omissions

`Route` checks the special keys before the table. Return finishing is bound to a finish id and only stops a `Recording` when Return finishing is live; `Paste last` pastes in `Idle`, and while recording it only stops when its own chord is Return and Return finishing is live, otherwise it waits. Step 4 draws those four special-key routes. The cancel key cancels whenever the phase is not `Idle`. A session slot's key starts or switches that slot in `Idle` or `Composing`. A note key starts a note.

The table also hides parts of the common stop. A tap, a double tap and a long press can all start under `Idle` and `Composing`; a long press starts on `down` and stops on its own `up`. While `Recording`, Strict shortcuts narrow the stop to the feature that started the session; Step 3 compares that setting off and on. Those rules change which binding fires, not how the four rows read, so the stage keeps the two common keys.

Without `active` (nothing recording or showing), the helper does not judge the cancel binding at all, so the cancel key reaches the app in front. That is the `idle` cell's "keys pass through".

### Next

The table treats every dictation key alike while recording. One setting, Strict shortcuts, narrows the stop to the feature that started the session. The next step compares the same recording with it off and on.

### Source

Public baseline: <code>sglang-omni@<wbr>52aab78e85f15da0e85d<wbr>1dbdee3bfe6ffc7cbc84</code>. Paths are relative to that repository.

- The four routing phases and the actions: <code>Voxt/internal/hotkey/<wbr>route.go:5-35</code>.
- The routing rules in words: <code>Voxt/internal/hotkey/<wbr>route.go:58-77</code>; the table itself: <code>Voxt/internal/hotkey/<wbr>route.go:83-135</code>.
- Event phases `trigger`, `down` and `up`: <code>Voxt/internal/helper/<wbr>proto/hotkey.go:44-50</code>.
- Table tests: <code>Voxt/internal/hotkey/<wbr>hotkey_test.go:426,<wbr>476,<wbr>500,<wbr>606</code>.
- The cancel binding is not judged without `active`: <code>Voxt/docs/<wbr>helper-protocol.md:115</code>.

## Step 3 · Strict shortcuts let only the starting feature's bindings stop a recording

> **In one line:** With Strict shortcuts off, another feature's dictation key stops a recording; with it on, that key does nothing and only bindings of the feature that started the session stop it. Either way the session keeps its feature and the same result reaches the cursor.

### On the stage

- Both panels show the same constructed Transcribe recording: the status bar reads `Transcribe · RECORDING · mic on`. The two bindings are `transcribe/0`, Transcribe's own default dictation key, and `rewrite/0`, a dictation key of another feature, Rewrite, which rewrites what you say. Both panels differ only in the setting `Strict shortcuts`, which is off by default.
- Left, `STRICT SHORTCUTS: OFF (default)`: the `Rewrite key · rewrite/0` row arrives under `PRESS · other feature's key (Rewrite = rewrite text)`. The route answers `route: stop`, with the rule line `other feature · any dictation key stops`. The status bar changes to `Transcribe · recording ended`, and the result box `AT CURSOR: “See you at noon.”` appears.
- Right, `STRICT SHORTCUTS: ON`: the same `Rewrite key · rewrite/0` row arrives; the route answers `route: none`, with `other feature · does nothing; no stop`, and the bar still reads `Transcribe · RECORDING · mic on`. Then `Transcribe key · transcribe/0` arrives under `PRESS · the starting feature's key (Transcribe)`; the route answers `route: stop`, with `starting feature · only its bindings stop`; the bar changes to `Transcribe · recording ended`, and the same `AT CURSOR: “See you at noon.”` appears.
- Both panels end with the same Transcribe result at the cursor. A stop only ends the recording; the session stays Transcribe in both panels, so the result that lands is the Transcribe answer, not a Rewrite answer.
- Blue marks the stop path and its result; red marks the key that does nothing.
- On the phone the same two panels stack under one shared status bar. The status reads `Transcribe · RECORDING · mic on` while both record, `OFF ended · ON still recording` after the left recording ends, and `Transcribe · recording ended` when the right one ends. Each event is a two-line row in the same order (key and route, then the rule); the desktop-only `PRESS · ...` line is omitted, and one footnote keeps both notes.

### The mapping

$$
A=\mathrm{Route}(E,P,H,S,F)
$$

$$
\begin{gathered}
\mathrm{Route}(\texttt{rewrite/0},\mathrm{Recording},\texttt{""},\texttt{""},F)=\mathrm{stop}\\
\mathrm{Route}(\texttt{rewrite/0},\mathrm{Recording},\texttt{""},\texttt{transcribe},F)=\mathrm{none}\\
\mathrm{Route}(\texttt{transcribe/0},\mathrm{Recording},\texttt{""},\texttt{transcribe},F)=\mathrm{stop}\\
\mathrm{Route}(\texttt{transcribe/1},\mathrm{Recording},\texttt{""},\texttt{transcribe},F)=\mathrm{stop}\quad\text{(derived, not drawn)}
\end{gathered}
$$

| Symbol | What it is | Where it comes from |
|---|---|---|
| $E$ | The key event: binding `rewrite/0` or `transcribe/0` (the drawn rows), phase `trigger`; the last formula substitutes `transcribe/1` as a derived counterexample | The helper's `hotkey.event` for a tap |
| $P$ | Session phase: `Recording` in both panels | The recording started from Step 1's idle route |
| $H$ | The long-press binding that started this session: `""` (a tap started it) | The session |
| $S$ | The feature that started this session when Strict shortcuts is on: `""` (off) or `transcribe` (on) | Settings and the session |
| $F$ | Whether Return finishing is live | This key is not Return, so the answer does not depend on it |
| $A$ | `stop` or `none` (an empty decision) | `Route`'s `Decision.Action` |

### The numbers on the stage

The same recording receives one added key in the left panel and two in the right.

| Strict shortcuts | Key pressed while recording | $S$ | Route answer | Recording | Result at cursor |
|---|---|---|---|---|---|
| OFF (default) | `rewrite/0` | `""` | `stop` | ends | Transcribe result |
| ON | `rewrite/0` | `transcribe` | `none` (no action) | keeps going | — |
| ON | `transcribe/0` | `transcribe` | `stop` | ends | the same Transcribe result |

The derived last formula is not a drawn row: `transcribe/1` is a second binding of the same feature, so it follows the same feature rule and also returns `stop`. These counts describe this constructed comparison, not key frequency or speed. `“See you at noon.”` is a constructed dictation result, not a measured model output.

### The source checks and omissions

`Route` checks the finish binding and the cancel binding before the Strict rule. In `Recording`, with Strict shortcuts on, `strict` is the session's feature (`strictFeature`: `note`, `translate`, `rewrite` or `transcribe`); with the setting off it is `""`. The filter uses the feature parsed from the binding ID, not the exact binding: `strict != "" && feature != strict` returns an empty decision before the stop branch (`Voxt/internal/hotkey/route.go:122-134`). Thus `transcribe/0`, `transcribe/1` and any other binding of Transcribe stop under Strict, while `rewrite/0` and every Rewrite binding return nothing. `TestRouteStrict` loops every feature against every other feature and expects `transcribe/1` (its `/0`, `/1` and `/3` down cases) to stop under its own feature while another feature's `/0`, `/1` and `/3` return an empty decision (`Voxt/internal/hotkey/hotkey_test.go:477-535`, especially 495-501). The stage draws one binding per feature, `rewrite/0` and `transcribe/0`; its rule line says `starting feature · only its bindings stop`, not that the exact starting key is the only key that can stop.

With the setting off, a tap of either dictation key returns `stop`. The helper still recognizes the chord and sends its `hotkey.event`; the router's empty decision leaves the session recording and its feature unchanged. The default Transcribe and Rewrite shortcuts are modifier-only chords, and modifier-only chords are never swallowed (`Voxt/docs/helper-protocol.md:115`; `HotkeyRecognizer.swift:11-18`); the stage says the key does nothing instead of claiming the keystroke is blocked.

Retained special keys are drawn in Step 4, not here: Return finishing (`FinishID`) and `Paste last` with Return finishing live return `stop` before the Strict rule; cancel returns `cancel` in every non-idle phase under either setting. Double tap and long press follow the same feature rule; under Strict only the starting hold's `up` stops. Step 2's deep dive lists those bindings. After a stop the session goes on to recognition, clean-up and delivery (Chapter 4 onwards); this step ends at the delivered result without drawing those stages. The example assumes the delivery checks pass and the result reaches the cursor; Chapter 7 draws the checks and the result-card fallback. The recording and answer are constructed: the public end-to-end test `TestStrictShortcuts` uses a Rewrite session and a fake model, not this stage's Transcribe text.

Checked against current `origin/main@46d06d76`: Strict routing is unchanged. The Strict filter is at `Voxt/internal/hotkey/route.go:133-136`; the session helpers and the end-to-end `TestStrictShortcuts` now live at `Voxt/app/session_hotkeys.go:47-61` and `Voxt/app/session_e2e_rewrite_test.go:67-107`. The line numbers above for `hotkey_test.go`, `features.go`, `settings_test.go`, `helper-protocol.md` and `HotkeyRecognizer.swift` remain the pinned baseline's; their behavior matches current main.

### Next

The table treats every dictation binding alike, and Strict narrows the stop to the starting feature. Two other keys, Return finishing and Paste last, have their own routes checked before that table. The next step compares those four cases.

### Source

Public baseline: <code>sglang-omni@<wbr>52aab78e85f15da0e85d<wbr>1dbdee3bfe6ffc7cbc84</code>. Paths are relative to that repository unless marked current.

- Strict shortcuts setting, default off: <code>Voxt/internal/settings/<wbr>features.go:31-34</code>; default and round-trip tests: <code>Voxt/internal/settings/<wbr>settings_test.go:731-745</code>.
- The strict feature for the current session: pinned <code>Voxt/session_hotkeys.go:47-61</code>; current <code>Voxt/app/session_hotkeys.go:47-61</code>.
- The Strict filter and the stop branch: pinned <code>Voxt/internal/hotkey/<wbr>route.go:83-135</code>, especially 122-134; current <code>Voxt/internal/hotkey/<wbr>route.go:133-136</code>.
- Strict routing tests across features, bindings and taps (same feature `/1` stops): <code>Voxt/internal/hotkey/<wbr>hotkey_test.go:477-535</code>, especially 495-501; current <code>hotkey_test.go:501-559</code>.
- The end-to-end comparison of a Rewrite recording stopped by the Transcribe key off and on: pinned <code>Voxt/session_e2e_rewrite_test.go:65-105</code>; current <code>Voxt/app/session_e2e_rewrite_test.go:67-107</code>.
- Modifier-only chords are not swallowed: <code>Voxt/docs/<wbr>helper-protocol.md:115</code>; <code>Voxt/helper/Sources/<wbr>VoxtNewHelperKit/<wbr>HotkeyRecognizer.swift:11-18</code>.

## Step 4 · Two special keys are checked before the common table

> **In one line:** Before the common dictation and cancel rules, `Route` checks the Return finish binding and Paste last: Return stops a recording only when Return finishing is on for it, while Paste last pastes the saved result in `Idle` and stops the recording only when its own chord is Return and Return finishing is on.

### On the stage

- The four rows reuse Step 3's constructed Transcribe recording, `RECORDING · mic on`, and its result card `AT CURSOR: “See you at noon.”`. The table fills one row per phase; the newest row gets the blue border. Blue marks a stop or paste that gives a result card; red marks no action.
- Row 1: `finish · trigger` is the Return finish binding's event while recording with `finish=true` (the recording is not a note and Return finishing is live). Route answers `route: stop`; the recording ends and the result card appears at the cursor.
- Row 2: the same `finish · trigger` event while recording with `finish=false` answers `route: none`. Nothing happens; the recording continues and no result card appears.
- Row 3: `paste-last · trigger` while `IDLE` answers `route: paste` and puts the previous result card at the cursor. Idle does not check `finish`, so the stage shows `finish —`.
- Row 4: `paste-last · trigger` while `RECORDING` with `finish=true` answers `route: stop`; the recording ends and the result card appears at the cursor. Here `finish=true` is what the app passes: Return finishing is live and Paste last's own chord is Return (see below).
- On the phone each row is a card: the first line is the key and session state; the second is `finish` and the route answer; the third carries the outcome, such as `recording ends → AT CURSOR: “See you at noon.”` or `does nothing · still recording, no result card`. The compact legend reads `stop/paste → result` in blue and `none → still recording` in red; the same two footnotes appear below.
- `AT CURSOR: “See you at noon.”` is the same constructed text as Step 3. In rows 1 and 4 it is the finished recording's result card; in row 3 it is the previous saved result card pasted again.

### The mapping

$$
\begin{gathered}
\mathrm{Route}(\texttt{finish},\mathrm{Recording},F{=}\mathrm{true})=\mathrm{stop}\\
\mathrm{Route}(\texttt{finish},\mathrm{Recording},F{=}\mathrm{false})=\mathrm{none}\\
\mathrm{Route}(\texttt{paste-last},\mathrm{Idle},F)=\mathrm{paste}\\
\mathrm{Route}(\texttt{paste-last},\mathrm{Recording},F{=}\mathrm{true})=\mathrm{stop}
\end{gathered}
$$

Every drawn event has phase `trigger`; other phases return `none` for these two bindings.

| Symbol | What it is | Where it comes from |
|---|---|---|
| $F$ | `finish`: whether Return finishing is live for this recording; for Paste last the app also requires its own chord to be Return | `returnFinishes()` and the PasteLast chord check in `session_hotkeys.go` |
| `finish` | `FinishID`, the binding id of the fixed Return finish key | `hotkey.go` |
| `paste-last` | `PasteLast`, the binding id of the Paste last shortcut | `hotkey.go` |
| $\mathrm{Recording}/\mathrm{Idle}$ | Session phase | The same four phases as Step 2 |
| $\mathrm{stop}/\mathrm{none}/\mathrm{paste}$ | Route's answer | `Decision.Action` |

### The numbers on the stage

Four rows, one event per row, all phase `trigger`:

| Row | Binding | Session phase | $F$ (`finish`) | Route answer | Outcome |
|---|---|---|---|---|---|
| 1 | `finish` | `Recording` | true | `stop` | recording ends; result card |
| 2 | `finish` | `Recording` | false | `none` | no action; recording continues |
| 3 | `paste-last` | `Idle` | not checked | `paste` | previous result card pasted |
| 4 | `paste-last` | `Recording` | true | `stop` | recording ends; result card |

No row measures time or frequency. $F$ for row 3 is shown as `—` because the `Idle` branch returns `paste` before looking at it. Derived, not drawn: `finish` in `Idle` or `Busy` returns `none` for either value of $F$; a `paste-last` non-`trigger` event returns `none`; and `paste-last` in `Recording` with $F{=}\mathrm{false}$ also returns `none` (it waits). Strict shortcuts does not change these rows because both bindings return before the Strict filter.

### The source checks and omissions

`Route` checks the `FinishID` binding first: with phase `Recording`, event phase `trigger` and `finish` true it returns `Stop`; otherwise it returns an empty decision (`Voxt/internal/hotkey/route.go:84-89`). `PasteLast` is parsed from the binding id and checked before the feature table: a non-`trigger` event returns nothing; in `Idle` it returns `Paste`; in `Recording` with `finish` true it returns `Stop`; every other case falls through to an empty decision (`route.go:100-112`). The comment explains why: Paste last's own Return may be the finish the plan dropped for it.

The `finish` passed to `Route` is not the raw setting alone. `returnFinishes()` is true only while a recording is live, it is not a note, and Return finishing is switched on (`Voxt/session_hotkeys.go:230-236`, current `Voxt/app/session_hotkeys.go:276-282`). For a `PasteLast` event with `finish` true, the caller also parses Paste last's configured keys and keeps `finish` only when they equal Return (`Voxt/session_hotkeys.go:149-154`, current `Voxt/app/session_hotkeys.go:158-163`); that is why row 4 needs Paste last's own chord to be Return. `hotkey.Build` binds `FinishID` to Return only when it is enabled and no earlier binding already covers it (`Voxt/internal/hotkey/hotkey.go:437-457`); the dedup rule uses the same routing answer, so a Paste last assigned Return covers Finish. The stage does not draw Note, Translate or Rewrite sessions; the same rule applies to any non-note recording when the setting is on.

Tests pin the four rows: `TestRouteFinish` expects `stop` only for `Recording` with `finish` true and nothing in `Idle` or `Busy` (`Voxt/internal/hotkey/hotkey_test.go:450-475`); `TestRoute` expects `paste` in `Idle` and nothing for `paste-last` in `Recording` with `finish` false and in `Composing` (lines 433, 438-439); `TestRoutePasteLastRoute` checks all four `PasteLast` cases including `Busy` (lines 583-601); `TestRouteStrict` checks that Paste last stops under Strict when `finish` is true (line 521).

This step stops at the result card, like Step 3: after a stop the session continues to recognition, clean-up and delivery (Chapter 4 onwards), and assumes the finished result reaches the cursor (Chapter 7 draws the checks and fallback). Row 2's continued recording has no result card yet. What happens when the last result no longer exists, or where paste goes, is not drawn here; the stage uses the same constructed text and cursor as Step 3. Rows 1 and 4 show the finished recording's result; row 3 shows the saved previous result.

Checked against current `origin/main@46d06d76`: the four rows' behavior is unchanged. `route.go` has the same branches at lines 86-90 and 111-124; `TestRoutePasteLastRoute` is at `hotkey_test.go:641-655`.

### Next

The router has answered for the keys the helper receives. Before any key arrives here, the Mac must let the helper see keys typed in other apps. Step 5 is that gate.

### Source

Public baseline: <code>sglang-omni@<wbr>52aab78e85f15da0e85d<wbr>1dbdee3bfe6ffc7cbc84</code>. Paths are relative to that repository unless marked current.

- `Route` checks `FinishID` first, then cancel, then `PasteLast`: <code>Voxt/internal/hotkey/<wbr>route.go:84-112</code>; current <code>route.go:86-124</code>.
- Binding ids `finish` and `paste-last`: <code>Voxt/internal/hotkey/<wbr>hotkey.go:285-292,<wbr>306-330</code>.
- `returnFinishes` and the Paste last Return-chord check: pinned <code>Voxt/session_hotkeys.go:149-154,<wbr>230-236</code>; current <code>Voxt/app/session_hotkeys.go:158-163,<wbr>276-282</code>.
- Finish binding built from Return, only when enabled and not covered: <code>Voxt/internal/hotkey/<wbr>hotkey.go:437-457</code>.
- Return finishing setting, default on: <code>Voxt/internal/settings/<wbr>features.go:25-34</code>; <code>Voxt/internal/settings/<wbr>settings.go:383</code>.
- Tests: <code>Voxt/internal/hotkey/<wbr>hotkey_test.go:433,<wbr>438-439,<wbr>450-475,<wbr>516-523,<wbr>583-601</code>; current <code>hotkey_test.go:641-655</code>.

## Step 5 · Accessibility decides whether the key route can start

> **In one line:** Accessibility is a Mac setting. Without it, the helper cannot receive global keys. With permission and successful key reception, the same Right Option tap follows Step 1's route as one message.

### On the stage

- Both panels appear with their titles first. The OFF panel then plays the blocked route in phases: the tap, the tap reaching a neutral Mac setting, the `OFF` answer landing on the setting, the onward route turning red with a cross, zero messages. The ON panel plays the same tap, the `ON` answer, the route turning blue into the helper and the delivery after it.
- Both panels use the same `Right ⌥ Option` tap, and both Go apps start idle. Only Accessibility changes.
- Accessibility: the Mac permission that lets the helper see keys you press in other apps. It is not microphone permission.
- Left, `OFF`: without this permission, the helper's global key listener is not installed. It cannot see this tap, emits **0** `hotkey.event` messages, and leaves the Go app idle. The red cross marks the broken route.
- Right, `ON`: key reception works in this example. The helper sees the same tap, emits **1** `hotkey.event`, and the Go app starts Transcribe under Step 1's routing rule. The blue arrow shows message delivery.
- Both panels place the key, Mac setting and helper in matching positions. Grey is reserved for ordinary boxes and the key arrow.

### The relationship

$$
(M,G)=
\begin{cases}
(0,\mathrm{idle}), & A=\mathrm{off}\\
(1,\mathrm{start}), & A=\mathrm{on}
\end{cases}
$$

| Symbol | What it is | Where it comes from |
|---|---|---|
| $A$ | Whether Accessibility is allowed | The only setting changed in this step |
| $M$ | Number of `hotkey.event` messages reaching Go | Whether the helper receives and recognizes this tap |
| $G$ | The Go app's routing result | Step 1's routing rule for an idle app |

### The numbers on the stage

| Accessibility | Same key | $M$: messages reaching Go | $G$: Go result |
|---|---|---:|---|
| OFF | 1 tap | 0 | Stays idle |
| ON, with key reception working | 1 tap | 1 | Starts Transcribe |

These counts describe a constructed comparison, not permission success rates or performance. Turning the setting on does not start dictation; you still press the shortcut.

### The source checks and omissions

The helper reads Accessibility with `AXIsProcessTrusted()`. macOS checks it against the responsible process, `VoxtNew.app`, so System Settings names VoxtNew. Without permission, or if macOS strips keyboard events, the helper does not count the listener as installed and retries every 2 seconds. Granting permission does not require a helper restart.

Only Accessibility changes here, and the right panel assumes every other condition succeeds. Input Monitoring, other permissions, permission prompts and listener failures are not drawn. The picture does not claim that Accessibility alone guarantees success.

### Next

Accessibility alone does not prove the listener works: macOS can create the tap and still strip ordinary keys. The next step reads back the events the system actually granted.

### Source

Public baseline: <code>sglang-omni@<wbr>52aab78e85f15da0e85d<wbr>1dbdee3bfe6ffc7cbc84</code>. Paths are relative to that repository.

- Accessibility status and the responsible-process explanation: <code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Permissions.swift:7-9,<wbr>40-46</code>.
- No installed listener without permission, a retry every 2 seconds, and no restart after granting it: <code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Hotkey.swift:6-19,<wbr>76-89,<wbr>155-169</code>.
- Listener creation and verification of the keyboard events actually granted: <code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Hotkey.swift:113-151</code>.
- Recognition and `hotkey.event` delivery: <code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Hotkey.swift:240-250,<wbr>269-274</code>.
- `trigger` while idle returns `Start`: <code>Voxt/internal/hotkey/<wbr>route.go:114-121</code>.

## Step 6 · A created tap is not a working tap

> **In one line:** macOS can hand the helper a tap object and still drop the ordinary keys, so the helper reads back the events it actually got and counts the tap as installed only when every asked event is there.

### On the stage

- Two panels show the same created tap. Accessibility is on in both; only Input Monitoring differs. The first row in each panel says the system created a tap object, which by itself proves nothing.
- The second row is the check: `asked: keys + clicks + modifiers` is the event mask the helper requested. The left panel reads back `granted: modifiers only`: modifier flags still arrive, ordinary keys never do. The right panel reads back `granted: everything asked`.
- The left verdict is `NOT INSTALLED`: the helper throws the tap away and retries every 2 s, and **0** key messages reach the Go app.
- The right verdict is `INSTALLED`: every asked event arrives, and **1** key message reaches the Go app (the same start route as Step 1).
- Red marks the refused check; blue marks a check that kept every asked event. Both panels describe the same helper; the Mac setting is the only difference.

### The mapping

$$
\begin{gathered}
\#\mathrm{candidates}=1\\
\mathrm{granted}\ \&\ \mathrm{asked}=\mathrm{asked}
\end{gathered}
$$

| Symbol | What it is | Where it comes from |
|---|---|---|
| $asked$ | The events the helper asks for: keys, clicks, modifier changes | The requested mask |
| $granted$ | The events the new tap actually kept | Read back from the system |
| $candidates$ | New taps of this process at this tap location | The tap list before and after |
| $\mathrm{installed}$ | The tap counts, so no retry runs | `hotkey.status` |

### The numbers on the stage

Two panels compare the same tap. The left panel reports **0** key messages; the right panel reports **1**. A failed check retries every **2 s**.

### The source checks and omissions

`CGEvent.tapCreate` can return a nonnull tap while macOS strips the keyboard events the app may not see; this is Voxt issue #2996. A created tap is therefore not proof of a working one.

Before creating its tap, the helper reads the system's tap list with `CGGetEventTapList`. Reading the list needs no permission and installs no monitor. It remembers the existing tap ids, creates the tap disabled, then reads the list again and accepts the tap only when exactly one new tap of this process sits at `.cgSessionEventTap`, uses `.defaultTap`, and kept every requested event (`eventsOfInterest & mask == mask`). Another process's tap, another location, a listen-only tap, a tap that was already there, missing metadata or more than one candidate all fail the check.

A failed check invalidates the port, records an error that names Input Monitoring, and retries every 2 s. A verified tap is enabled after the check. The status field `installed` is simply whether a verified tap exists.

The check does not read an Input Monitoring permission; it trusts the granted event mask. Input Monitoring is the authorization whose absence produces the stripped tap. Accessibility is still needed to create the tap at all, which is Step 5's gate.

### Next

The helper can now see keys. Sound is a separate gate: Step 7 sends `capture.start` and compares Microphone permission off and on.

### Source

Public baseline: <code>sglang-omni@<wbr>52aab78e85f15da0e85d<wbr>1dbdee3bfe6ffc7cbc84</code>. Paths are relative to that repository.

- A created tap may lack its keyboard events; the check reads the granted mask and refuses a partial tap: <code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Hotkey.swift:3-19,<wbr>113-152</code>.
- The requested event mask: <code>Voxt/helper/Sources/<wbr>VoxtNewHelperKit/<wbr>HotkeyTapEvents.swift:9-12</code>.
- The tap list read, candidate filter and mask comparison: <code>Voxt/helper/Sources/<wbr>VoxtNewHelperKit/<wbr>EventTapValidation.swift:12-41</code>.
- The tap is enabled only after the check: <code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Hotkey.swift:86-94</code>; the 2 s retry: lines 155-169.
- The same rule in the protocol notes: <code>Voxt/docs/<wbr>helper-protocol.md:115</code>.

## Step 7 · Microphone permission decides whether sound can enter

> **In one line:** Both panels send the same `capture.start` after the hotkey. If Microphone permission is denied, the helper returns an error. With permission and a working input, sound returns to the Go app.

### On the stage

- Both panels appear with their titles first. The OFF panel then plays the refused request in phases: the request, the request reaching a neutral microphone, the blocked answer landing on it with `permission_denied`. The ON panel plays the same request, the allowed answer, and the sound returning to the Go app.
- Accessibility stays on in both panels, so the helper can see keys. Only Microphone permission changes here.
- `capture.start`: the request from the Go app to the helper, meaning "please start recording." The blue arrow shows that request.
- Left, Microphone permission is off: macOS blocks sound, the helper returns `permission_denied`, meaning "permission was refused," and recording does not start.
- Right, Microphone permission is on and the microphone works: sound passes through the helper to the Go app, and recording starts.
- Red marks only the permission block; blue marks a connected request or sound route. The panels measure no latency and record no real audio.

### The relationship

$$
\begin{gathered}
P=\mathrm{off}\ \Longrightarrow\ R=\mathrm{permission\_denied}\\
P=\mathrm{on}\ \land\ D=\mathrm{works}\ \Longrightarrow\ R=\mathrm{recording}
\end{gathered}
$$

| Symbol | What it is | Where it comes from |
|---|---|---|
| $P$ | Whether Microphone permission is allowed | The only permission changed in this step |
| $D$ | Whether the input device works | The right panel's explicit assumption |
| $R$ | Result of the same `capture.start` | The helper's permission check and capture route |

### The two cases on the stage

Both cases send the same `capture.start` after the hotkey.

| $P$: Microphone permission | $D$: input device | $R$: result |
|---|---|---|
| Off | Device startup is not reached | <code>permission_<wbr>denied</code>; no recording |
| On | Working | Sound reaches the Go app; recording starts |

### The source checks and omissions

The helper reads Microphone permission with `AVCaptureDevice.authorizationStatus(for: .audio)`. If macOS has never asked, it shows the prompt and waits for an answer. The left panel constructs an already denied or restricted state; it does not treat "not determined" as an immediate failure.

After permission succeeds, the helper must still start an input. An unavailable device, missing audio callbacks or an existing capture of the same kind can produce other errors; this comparison omits them. After audio arrives, the helper sends `capture.started`, then ongoing sound data in `capture.pcm`. The stage calls these messages "sound"; the next chapter explains their format.

### Next

Keys and sound are two of the gates. Mac has three more permissions for reading speech, one window picture and the Mac's own sound. The next step maps them.

### Source

Public baseline: <code>sglang-omni@<wbr>52aab78e85f15da0e85d<wbr>1dbdee3bfe6ffc7cbc84</code>. Paths are relative to that repository.

- Four Microphone permission states: <code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Permissions.swift:11-18</code>; the first permission request: lines 53-58.
- `capture.start` checks permission before creating its capture job and returns Microphone `permission_denied` on refusal: <code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Capture.swift:53-79</code>.
- The request method, permission error and wait when permission is undetermined: <code>Voxt/docs/<wbr>helper-protocol.md:32-37,<wbr>63,<wbr>107</code>.
- A failed start sends no `capture.started`: <code>Voxt/internal/helper/<wbr>proto/capture.go:20-25</code>; first audio and subsequent `capture.pcm`: lines 56-72 and 82-90.
- The Go session classifies this permission error as `ProblemMicrophone`: <code>Voxt/internal/session/<wbr>session.go:464-483</code>.

## Step 8 · Three more permission doors

> **In one line:** Besides seeing keys and hearing the microphone, the helper has three more permission gates: reading your speech on this Mac, taking one picture of the app window, and recording the sound the Mac plays.

### On the stage

- Three cards arrive one at a time; the newest card has the blue border. Each card names one permission, the helper method that asks for it, and what it opens.
- `SPEECH RECOGNITION` with `speech.recognize`: macOS's own speech recognition, with the audio kept on this Mac. System dictation asks for it; a Retry asks only when its speech route is System dictation, because Retry resolves its services from the current settings (`Voxt/internal/session/retry.go:141-143`). A Retry on local Omni or an ASR API reads the file without this permission (Ch. 4).
- `SCREEN RECORDING` with `screen.window`: one picture of the app's front window. The app asks at a session's start only when "Send the window to the language model" is on.
- `SYSTEM AUDIO` with `capture.system`: a Core Audio tap on the default output, the sound the Mac plays. Meetings and live captions use it; the user still hears the sound, and the helper gets a private copy.
- The closing line says `status reads 4 permissions; System Audio has no read.` The status call covers microphone, accessibility, speech recognition and screen recording; system audio can only be requested, not read.

### The mapping

$$
P_{\mathrm{read}}=P_{\mathrm{request}}\setminus\{\mathrm{systemAudio}\},\qquad |P_{\mathrm{read}}|=4
$$

| Symbol | What it is | Where it comes from |
|---|---|---|
| $P_{\mathrm{read}}$ | The four permissions the status call reports | <code>Permissions.<wbr>status</code> |
| $P_{\mathrm{request}}$ | The five names the app can request | <code>Permissions.<wbr>request</code> |
| $\mathrm{speech}$ | Speech Recognition, read on this Mac | The speech framework |
| $\mathrm{screen}$ | Screen Recording, one window picture | The screen preflight check |

### The numbers on the stage

Three permissions appear on the stage, and the status call reads four: those three minus System Audio, plus the microphone and Accessibility from earlier steps.

| Permission | Asked by | What it opens |
|---|---|---|
| Speech Recognition | <code>speech.<wbr>recognize</code> | reading your recording on this Mac |
| Screen Recording | <code>screen.<wbr>window</code> | one picture of the app window |
| System Audio | <code>capture.<wbr>system</code> | the sound the Mac itself plays |

### The source checks and omissions

`Permissions.status()` returns the microphone, Accessibility, Speech Recognition and Screen Recording. Speech Recognition uses the same four state names as the microphone; Screen Recording is absent while it is not allowed. There is no read call for System Audio, so the status answer never includes it.

`Permissions.request()` asks each one differently. The microphone waits for the user's answer when macOS has not asked. Accessibility opens the system prompt and adds Voxt to the list. Speech Recognition waits for its prompt. Screen Recording calls `CGRequestScreenCaptureAccess`, asks once, adds Voxt to the list and answers at once. System Audio starts a short tap on the default output, reads nothing, stops the tap and answers; macOS lists Voxt under System Audio Recording after that first tap. With no default output the request is `device_unavailable`.

The helper never asks on its own. The app calls `permissions.request`, either when a feature first needs one or from the Permissions page in Settings. `speech.recognize` asks for Speech Recognition when macOS has not asked and returns `permission_denied` when it is not allowed; it also fails `unsupported` when no on-device model exists for the language. `screen.window` returns `permission_denied` without Screen Recording. `capture.system` makes macOS ask on its first tap.

This step leaves out what happens after each door opens. Screen Recording's picture details belong to Chapter 11, the recognizer's language choice and restarts to Chapter 4, and the meeting capture modes to Chapter 12. They change the contents, not which gate opens.

### Next

Every permission in this chapter opens a door into the helper. What comes through the sound door is a continuous stream of values, not one message. Chapter 3 Step 1 receives the same sound as rows of numbers, one per channel, and averages them into one row before cutting the stream into frames.

### Source

Public baseline: <code>sglang-omni@<wbr>52aab78e85f15da0e85d<wbr>1dbdee3bfe6ffc7cbc84</code>. Paths are relative to that repository.

- The four permissions the status call reads: <code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Permissions.swift:40-47</code>; the result fields: <code>Voxt/helper/Sources/<wbr>VoxtNewHelperKit/<wbr>WireTypes.swift:73-85</code>.
- How each request asks: <code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Permissions.swift:49-79</code>.
- The permission names and their request notes: <code>Voxt/internal/helper/<wbr>proto/apps.go:33-42</code>; the protocol rows: <code>Voxt/docs/<wbr>helper-protocol.md:60-61</code>.
- System Audio records the Mac's playback and asks on its first tap: <code>Voxt/docs/<wbr>helper-protocol.md:111</code>; the request starts a short tap and reads nothing: same lines.
- Screen Recording and `screen.window`: <code>Voxt/docs/<wbr>helper-protocol.md:121</code>.
- Speech Recognition and `speech.recognize`: <code>Voxt/docs/<wbr>helper-protocol.md:135</code>.
