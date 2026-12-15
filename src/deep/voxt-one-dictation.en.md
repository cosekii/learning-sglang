## Step 1 · A new tag for each dictation

> **In one line:** Each successfully started dictation gets a new session ID, giving its work a shared identity.

### On the stage

- The picture builds in order: dictation 1 appears, then its tag `session ID = A`, then its results; dictation 2, `session ID = B` and results 2 follow, and `A ≠ B` closes the lap.
- Two dictations: the first and the second.
- Two blue tags: `session ID = A` and `session ID = B`.
- Two result boxes: results 1 follow A, and results 2 follow B.
- `A ≠ B`: a new dictation does not reuse the previous dictation's session ID.
- A and B are teaching stand-ins; the app generates string session IDs.

### The mapping

$$
D_1 \rightarrow S_A,\qquad D_2 \rightarrow S_B,\qquad S_A \neq S_B
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $D_1$ | The first dictation | This step's constructed example |
| $D_2$ | The second dictation | This step's constructed example |
| $S_A$ | The first dictation's session ID, shortened to A | Generated when this dictation starts |
| $S_B$ | The second dictation's session ID, shortened to B | Generated when this dictation starts |

### The numbers on the stage

Two dictations map to two different session IDs. The picture therefore has two tags, not one tag shared by both dictations. Two is a constructed teaching count, not an app limit.

### How the tag works in the source

The teaching picture draws identity as a tag. The source uses two routing mechanisms:

- Recording jobs use the session ID.
- ASR (speech recognition) and LLM (language model) streaming callbacks bind to their own `run`, the object for one dictation. `Manager.update` checks that this run is still current or registered in the background, and has not ended. It does not merely compare a string attached to a result.

Under the current rule, only a Rewrite or Translate answer that is composing can register in the background and keep writing its own card and history; an arbitrary composing old session cannot, and a Transcribe cannot move back (Step 3). “Every old result is discarded” would therefore still be wrong for those answers. Later steps will draw the late-result gate; this step only establishes that each successful start gets a new tag.

### Next

Put one tagged dictation on the full route: hotkey, helper, speech recognition, cleanup, delivery and history.

### Source

Public baseline: <code>sglang-omni@<wbr>34961b7df8fbd050d8e1<wbr>e1bc9d82fbd165eb8566</code>. Paths are relative to that repository.

- Every successful `Manager.Start` calls `NewID()` and creates a new run: <code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:193-215</code>.
- Production uses `core.NewID(time.Now())`: <code>Voxt/<wbr>session_link.go:232-237</code>; real IDs are ULID strings: <code>Voxt/<wbr>internal/<wbr>core/<wbr>ids.go:12-21</code>.
- ASR callbacks bind to a run: <code>Voxt/<wbr>internal/<wbr>session/<wbr>run_audio.go:190-201</code>; LLM callbacks: <code>Voxt/<wbr>internal/<wbr>session/<wbr>cleanup.go:133-139,<wbr>194-203</code>.
- `Manager.update` checks identity and completion: <code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:341-367</code>; the background exception: <code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:238-253</code>.

## Step 2 · Put the tag on the full route

> **In one line:** For one successful Transcribe with clean-up and history enabled, the hotkey starts session A, then the sentence passes through the helper, recognition, clean-up, delivery and history.

### On the stage

- The blue A tag walks the six stops in order; each stop, with its name and product, appears as the tag arrives and stays. No stop gets a new tag.
- You press: one key press starts this dictation through the hotkey route.
- Helper: the program that brings the key event and microphone sound into the app, so it comes before sound becomes words.
- Sound → words: recognition produces the original words, such as “um, hi”, and the run records them as `RawText`.
- Tidy words: the constructed example `um, hi → Hi!` shows removal of a spoken hesitation, and the run records this as `Result`. The actual output depends on the language and clean-up settings; these exact words are not guaranteed.
- You see text: the result can appear at the cursor or wait on the answer card, called the “result window” on this stage. You can choose the card, and Voxt also uses it when insertion fails.
- Save text: the history entry stores both the recognized `RawText` and the cleaned `Result`. This picture does not expand recordings or the other fields.
- Blue A: the session ID from Step 1. Every stop after the start uses the same identity; no stop gets a new tag.
- One run, two texts: the blue A tag is one run, the object for this one dictation. The speech stop writes its `RawText`, the clean-up stop writes its `Result`, and no stop opens a second run.

### The route and its symbols

$$
K \rightarrow P \rightarrow R \rightarrow C \rightarrow D \rightarrow S
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $K$ | One hotkey input | This step's constructed dictation |
| $P$ | The helper stop | The public architecture's Swift helper |
| $R$ | The recognition stop | `run.listen` returns recognized text |
| $C$ | The clean-up stop | The Transcribe clean-up path |
| $D$ | The delivery stop | Cursor insertion or the answer card |
| $S$ | The history stop | One entry written by `keep`, containing the original and cleaned text |

### The numbers on the stage

This picture has no timing or performance numbers, and it does not give the stops equal durations. A remains the teaching stand-in from Step 1; the real session ID is a string generated by the app.

### What this step leaves out

This step shows one successful Transcribe with clean-up and history enabled. When clean-up is off, skipped or fails, Transcribe can continue with the recognized text. When delivery fails, the text can stay on the answer card. Permissions, microphone internals, recognition services and late-result checks belong to later steps.

### Next

Follow this route to the late-result gate: which check stops an old session from writing into the new session's current card?

### Source

Public baseline: <code>sglang-omni@<wbr>14014b833299c6158a5d<wbr>aa88e1e0740cf7efe606</code>. Paths are relative to that repository.

- The helper process and its hotkey, capture and text-I/O duties: <code>Voxt/<wbr>docs/<wbr>architecture.md:226-239</code>.
- The full route from hotkey through recognition, clean-up, delivery and history: <code>Voxt/<wbr>docs/<wbr>architecture.md:245-277</code>.
- Starting creates a run with a new ID: <code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:193-235</code>.
- `run.main` joins recording, recognition, clean-up and delivery: <code>Voxt/<wbr>internal/<wbr>session/<wbr>run.go:174-176,<wbr>235-258</code>.
- The history entry uses this run's ID, and its delivery field distinguishes insertion from the answer card: <code>Voxt/<wbr>internal/<wbr>session/<wbr>run.go:446-460,<wbr>476-484</code>.

## Step 3 · Late A does not write into B

> **In one line:** Late A, a rewrite answer that stepped back while composing, appears in its own result window and is saved; it does not write into B's result.

### On the stage

- This is a new constructed example, not Step 2's Transcribe. A is a Rewrite or Translate answer still composing, so it may move to the background; B is a new dictation. Step 2's A already finished as a Transcribe, and `Manager.Background` accepts only Rewrite and Translate.
- The picture builds in order: the setup (A steps back while composing; B starts later; A's result arrives late), late A's box, the same-session check showing only its question, the answer `A ≠ B` landing on it (no) and the block with A's own route, then B's result, the same check unanswered, the answer `B = B` landing (yes) and the write into B.
- Time order: A steps back to the background while still composing, B starts later, and A's result arrives late. The stage says the model was still writing A; the code calls this state `Composing`.
- Amber marks the accepted result: session B's boxes turn amber when its check answers, together with `B = B` and the write into B. Blue only highlights the box that appears in the current phase.
- First row: `A ≠ B`, so A does not write into B. A appears in its own result window and its saved results.
- Second row: `B = B`, so B writes into its own result.
- Both rows show B's result on the right. You can choose the result window. Text also stays there if insertion where you type fails.
- In this example, clean-up succeeds and saving is on. “Saved results” are the history you can view later.

### The check

$$
\operatorname{write}(r,c) \iff r=c \ \land\ \lnot\operatorname{ended}(r)
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $r$ | The `run` carrying this result, the object for one request (here A's rewrite answer) | The result's session |
| $c$ | The `run` that owns this dictation's result now | B in this step |
| $\operatorname{ended}(r)$ | The result's `run` has already ended | The current path's completion check |
| $\operatorname{write}(r,c)$ | Whether the result can update B's result | The current path's identity check |

Equality means the same `run`, not merely the same string attached to a result, and that `run` must not have ended.

### The numbers on the stage

| Result's $r$ | Current $c$ | Same? | B's result |
|---|---|---|---|
| A | B | No | Do not write A |
| B | B | Yes | Write B |

A and B remain teaching stand-ins; here A is a rewrite answer and B a new dictation. The picture has no timing or performance numbers; its arrows show only a constructed arrival order.

### The check in the source

“B's result” is the teaching name for the current session's result, represented by the foreground snapshot. `Manager.update` receives the result's `run`. The current path requires `m.cur == r` and an unfinished run before updating and publishing the foreground snapshot. Otherwise it returns `false` without changing B's result. `Manager.end` performs the corresponding current-or-background identity check.

At the Step 3 baseline (`sglang-omni@72b14280de`), `Manager.Background` accepts only a Rewrite or Translate answer in `Composing` (`Voxt/internal/session/manager.go:247-262`). This guard is newer than Step 4's baseline. At `48ee40b2`, the same method checked only identity, `Composing` and an empty background slot (`manager.go:244-253`), so a Transcribe could background then; commit `2659ce5b5f` added the Rewrite/Translate check (`manager.go:244-258`). Step 3 follows the current rule, so its A is a rewrite answer and Step 2's finished Transcribe cannot move back. A updates its own `r.own` and publishes through `backgroundPub`, not B's foreground snapshot. Its history also uses A's own run ID. This example assumes clean-up succeeds and history is on. Late A therefore appears in its own result window and is saved rather than discarded.

### Next

Next is another new example: A is a Transcribe again. What happens if you cancel it during recognition or clean-up?

### Source

Public baseline: <code>sglang-omni@<wbr>72b14280de</code>. Paths are relative to that repository.

- A new session becomes the current run: <code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:202-250</code>.
- Registering current and background runs, with the Rewrite/Translate guard: <code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:247-262</code>.
- `Manager.update` identity checks, completion checks and publication paths: <code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:371-415</code>.
- The corresponding checks in `Manager.end`: <code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:420-457</code>.
- History uses this run's ID: <code>Voxt/<wbr>internal/<wbr>session/<wbr>run.go:515-530</code>.

## Step 4 · Cancellation keeps late results undelivered

> **In one line:** In a new example, A is a Transcribe again. Cancel it during recognition or clean-up; its late result does not appear where you type or in the result window, and its saved record says cancelled with an empty `Result`.

### On the stage

- This is another new constructed example: A is a Transcribe, not Step 3's rewrite answer. A Transcribe has the recognition and clean-up stops this step cancels.
- The picture builds in order: you press cancel, A is marked cancelled, then each possible late result arrives in turn — the recognized words, then the cleaned words — its card travels on, the cancelled mark lands on its path, and it is not delivered; the screen shows nothing, and the saved record writes `cancelled` with an empty result.
- You cancel A: this step covers cancellation only during recognition or clean-up.
- The two late results are alternatives, not two events in one run: the stage says only one of the two arrives late, and the cases play in turn and then stay side by side for comparison — a late recognition result, then a late clean-up result. Each meets its own check — two separate checks, not one shared one.
- The red box marks A cancelled before any late result arrives; every late result checks this flag first.
- Not delivered means no insertion and nothing in the result window; the late result is still checked, and the cancellation is still recorded.
- On the right, no late A result appears where you type or in the result window.
- The saved record marks A cancelled and leaves `Result`, the final-result field, empty. `RawText` differs by case: a cancel during recognition saved nothing, so `RawText` is empty; a cancel during clean-up came after recognition, so `RawText` already holds “um, hi”. This example has history on and a recording long enough to keep.

### The result after cancellation

$$
\begin{gathered}
C_A=\mathrm{true}\ \Longrightarrow\ D_A=\mathrm{undelivered},\\
R_A=\mathrm{empty}
\end{gathered}
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $C_A$ | A's cancellation flag | `Manager.Cancel` sets `r.cancelled` |
| $D_A$ | Delivery of the late result | The cancellation check after recognition or clean-up returns |
| $R_A$ | `Result` in the saved record | The snapshot when cancellation ends the run |
| $\mathrm{undelivered}$ | No insertion and no final result in the result window | The outcome this step explains |
| $\mathrm{empty}$ | The empty string; it says nothing about the recognized original text | No final result has been delivered in this example |

### The two cases on the stage

| What arrives late | What the code checks after it returns | Show A's final result | Saved `RawText` | Saved `Result` |
|---|---|---|---|---|
| Recognized “um, hi” | `r.cancelled` | No | Empty | Empty |
| Cleaned “Hi!” | `r.cancelled` | No | “um, hi” | Empty |

The picture has no timing or performance numbers. Both texts are constructed examples showing that recognition and clean-up check the cancellation flag after they return.

### The two checks in the source

`Manager.Cancel` finds the live A, sets `r.cancelled`, and cancels its context. After recognition returns, `run.listen` checks that flag. A cancelled run calls `endCancelled` and returns before storing the recognized text or entering clean-up. After clean-up returns, `transcribe` checks the same flag. A cancelled run ends before passing the cleaned result to `finish` for delivery.

`endCancelled` uses `Manager.end` to set the state to `Cancelled`. With history on and a recording that meets the minimum length, `keep` writes an entry with status `cancelled`, copying the snapshot's `Raw` into `RawText` and its `Result`. Nothing sets `Result` before delivery, so it stays empty in both cases; `Raw` was written when recognition returned, so it is empty only in the recognition case. Empty result text therefore does not mean empty recognized text. This step does not cover whether the recording is retained or for how long.

### Next

Name the state the session is in at each stop, and the three ways it can end.

### Source

Public baseline: <code>sglang-omni@<wbr>48ee40b2563492de95ef<wbr>c952a0c7470db087d8a9</code>. Paths are relative to that repository.

- Cancelling a live current or background session: <code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:256-289</code>.
- The post-recognition cancellation check before storing recognized text: <code>Voxt/<wbr>internal/<wbr>session/<wbr>run_listen.go:397-417</code>.
- The post-clean-up cancellation check before delivery: <code>Voxt/<wbr>internal/<wbr>session/<wbr>cleanup.go:35-77</code>.
- Cancellation, minimum recording length and history writes: <code>Voxt/<wbr>internal/<wbr>session/<wbr>run.go:398-414,<wbr>446-460,<wbr>510-529</code>.
- Tests cover cancellation while recording, recognizing and composing. Nothing is pasted; a long enough recording leaves a cancelled entry, while a shorter one leaves none: <code>Voxt/<wbr>internal/<wbr>session/<wbr>session_test.go:294-344</code>.

## Step 5 · The session's name at each stop

> **In one line:** One dictation is one session; it carries a state name at each stop, and it ends as done, cancelled or failed.

### On the stage

- Six boxes appear in order: `idle`, `recording`, `recognizing`, `composing`, `delivering`, `done`.
- Each box carries the state name, what the session is doing, and the Step 2 stop it belongs to. The session ID stays A; what changes from box to box is the name of its state.
- `idle` is the state before a key press, when no session exists yet.
- The blue highlight moves box by box; an arrow appears with the box it enters.
- Below the chain, two red boxes appear: `cancelled` (you press cancel while the session is live) and `failed` (an error ends it).
- The stages of the chain are the successful path. `done`, `cancelled` and `failed` are the three endings; one session reaches exactly one of them.

### The chain

$$
\mathrm{idle} \rightarrow \mathrm{recording} \rightarrow \mathrm{recognizing} \rightarrow \mathrm{composing} \rightarrow \mathrm{delivering} \rightarrow \mathrm{done}
$$

| Name | What it means on this stage | Step 2 stop |
|---|---|---|
| `idle` | No session exists yet | Before a key |
| `recording` | The microphone sound is coming in | Key press and helper |
| `recognizing` | Sound is becoming words | Speech model |
| `composing` | The recognized words are being tidied | Clean-up |
| `delivering` | The text is being put at the cursor or on the card | You see text |
| `done` | The session finished | History when saving is on |
| `cancelled` | You stopped a live session | Not on the successful path |
| `failed` | An error ended the session | Not on the successful path |

### The numbers on the stage

Six names on the successful path and two other endings. These are the source's own state names, not a constructed count. The stage shows no timings and no durations; the arrows only show order.

`done` only means the session finished. Whether an entry is saved depends on settings and on how the session started: this chapter's example has saving on, while a `Try` keeps nothing and a session with history off adds no entry.

### The states in the source

`State` is a string type with nine constants: `idle`, `reading`, `recording`, `recognizing`, `composing`, `delivering`, `done`, `cancelled`, `failed`. `Live()` is true for `reading`, `recording`, `recognizing`, `composing` and `delivering`. `Ended()` is true for `done`, `cancelled` and `failed`.

`reading` is not on the dictation path. It is the state a Translate session enters while it reads your selected text, before it records. The stage's footnote says so, and the dictation chain leaves it out.

The state is part of the session's snapshot: `Snapshot.State` is set when the session starts and updated as the session moves. This step draws the names; Step 3's identity check and Step 4's cancellation check read the same snapshot.

### Next

What happens when a new `Start` request arrives while a session is still live, or while a background answer is still composing?

### Source

Public baseline: <code>sglang-omni@<wbr>7b2818129760a5cb105b2f<wbr>f5f7ec64220675b0a1</code>. Paths are relative to that repository.

- The nine state constants: <code>Voxt/<wbr>internal/<wbr>session/<wbr>session.go:63-72</code>.
- `Live()` and `Ended()`: <code>Voxt/<wbr>internal/<wbr>session/<wbr>session.go:74-85</code>.
- `reading` belongs to Translate: <code>Voxt/<wbr>internal/<wbr>session/<wbr>session.go:64-65</code>.
- The state travels in the snapshot: <code>Voxt/<wbr>internal/<wbr>session/<wbr>session.go:154-160</code>.

## Step 6 · One live session gates a new start

> **In one line:** While a session is live, `Start` returns `ErrBusy` and starts nothing; beside a stepped-back answer, only a start that needs no card of its own goes through.

### On the stage

- Four start requests, each with its own id (S1–S4) and fixed inputs; the gate answers each one in turn, so each answer goes from `checking…` to a result.
- `S1 · A FOREGROUND SESSION IS RUNNING`: foreground `live`, no answer in the back, any start; the gate answers `refused · ErrBusy`, nothing starts and no new ID is made.
- `S2 · ANSWER IN BACK · NO CARD`: foreground `free`, an answer writing in the back, this start needs no card — a plain dictation, or a Translate with its card off. The gate answers `starts B`.
- `S3 · ANSWER IN BACK · OWN CARD`: foreground `free`, an answer writing in the back, this start needs its own answer card — a Try, a rewrite, a Translate with its card on, or a retry. The gate answers `refused · ErrBusy`.
- `S4 · NOTHING LIVE`: foreground `free`, no answer in the back; the gate answers `starts`.
- The footnote defines two names: a card is the answer card where a result waits (Step 2's result window); `ErrBusy` means nothing starts.
- The four requests share one gate; their inputs stay fixed while each request's own answer changes. The app wrapper is a different layer: the shortcut backgrounds a card-free answer, then calls `Manager.Start` (`app/session_control.go:89-134`), and `leavesCard` is where a start without a card is decided (`app/session_control.go:255`). The stage draws the `Manager` gate, not the wrapper's branches.

### The gate

| Situation | New `Start` result |
|---|---|
| A foreground session is live, with or without a background answer | `ErrBusy`, nothing starts |
| No foreground session; a background answer is live; a no-card start — a plain Transcribe, or a Translate with its card off — and not a `Try` | starts |
| No foreground session; a background answer is live; an own-card start — `Try`, Rewrite, Translate with its card on, or a retry | `ErrBusy`, nothing starts |
| No foreground session and no background answer | starts |

The gate is the same one that Step 1 used when it said each successful start gets a new tag: a start that returns `ErrBusy` is not a successful start and gets no session ID.

`Try` is a start from a page's Try area: the result stays there, nothing is inserted and nothing is kept. It is not a retry. A retry from the answer card passes `Text` and is a Rewrite or Translate, so the needs-its-own-card clause already refuses it while a background answer is live.

This table is `Manager.Start`'s own check. The app wrapper can refuse a `Try` earlier, before `Manager.Start`, while a session is live (`app/session_control.go:105-114`). The rows are therefore `Manager.Start`'s gate, not a Try route.

### The numbers on the stage

At most one foreground session and at most one background answer. `ErrBusy` is a returned error, not a wait or a queue; nothing is remembered for later. The stage has no timing numbers.

### The gate in the source

The checked source is current main `0dbcbd88e`. `Start` checks two things before it creates a run. If a current session is live, it returns `ErrBusy` (`manager.go:211`). If a background answer is live and the new request is not card-free, or carries `Try`, it also returns `ErrBusy` (`manager.go:206-208`); card-free here is a Transcribe, or a Translate whose `ShowCard` setting is off. Otherwise it creates the new run and makes it the current session.

Version bridge. The earlier pinned `7b2818129` did not have that exception: its background check read `req.Kind != KindTranscribe || req.Try` (`manager.go:204` there), so only a plain Transcribe ran beside a live background answer. Current main `0dbcbd88e` added the card-free rule `cardless := Transcribe || Translate && !ShowCard` (`manager.go:206`). The difference is one case, a Translate with its card off; the stage draws the current rule. The rest of the gate is unchanged.

`Background` only succeeds for the current session, only while it is `composing`, and only when there is no background answer yet (`manager.go:254-268`). It moves the run to the background slot and clears the current slot, so `Start` no longer sees a live foreground session. At the current source, `Background` accepts a Rewrite or Translate answer; Transcribe cannot move back, because its clean-up and delivery still own the foreground.

`SkipLLM` and `Rethink` can end or restart a composing dictation's language-model step. `StopLLM` is only for eligible non-Transcribe answer cards: `CanStop` requires a different kind, a composing answer on a card, no `Try`, and a non-empty draft, because stopping a dictation's clean-up would lose the rest of what was said. None of the three is a new session; the chapter's leaves-out note lists them.

### Next

Which checks held A's result with A? Collect the chapter's four checks into one picture.

### Source

Public baseline: <code>sglang-omni@<wbr>0dbcbd88e41487468cd087<wbr>b77093fc34f1cc0d5b</code> (current main). The version bridge above also cites <code>7b2818129760a5cb<wbr>105b2ff5f7ec64220675b0a1</code> for the earlier rule. Paths are relative to the repositories.

- `Start`'s two `ErrBusy` checks and the card-free test: <code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:204-214</code>.
- `ErrBusy` itself: <code>Voxt/<wbr>internal/<wbr>session/<wbr>session.go:348-349</code>.
- `Background` moves a composing answer back: <code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:254-268</code>.
- The app wrapper's `startSessionID` and its background check: <code>Voxt/<wbr>app/<wbr>session_control.go:89-134</code>; it calls `Manager.Start` at <code>:129</code>.
- `leavesCard` decides a start without a card: <code>Voxt/<wbr>app/<wbr>session_control.go:255</code>.
- `answerBackgroundable` and `backgroundAnswer`: <code>Voxt/<wbr>app/<wbr>session_background.go:22,33</code>.
- `SkipLLM`, `StopLLM` and `Rethink`: <code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:320,334,350</code>.
- `StopLLM`'s eligibility (`CanStop`): <code>Voxt/<wbr>internal/<wbr>session/<wbr>session.go:272</code>.
- Background tests: a second start gets `ErrBusy`, a plain Transcribe starts, and `StopLLM` still reaches the backgrounded answer: <code>Voxt/<wbr>internal/<wbr>session/<wbr>background_test.go:26-71,<wbr>77-111</code>.

## Step 7 · Why A's result stays with A

> **In one line:** The chapter's checks act on two events: a Start arrives (a new tag, and the one-live gate) and a result arrives (the same-run check, and the cancel check). They are not one pipeline a late result runs through.

### On the stage

- Four checks, each on the event it actually acts on, and each answer goes from checking to a result.
- When a Start arrives: `NEW TAG` makes a new session ID (A ≠ B); `ONE LIVE?` refuses immediately while a session is live (`refused · ErrBusy`).
- When a result arrives: `SAME RUN?` lets a late result write only into its own run (into A, not B); `CANCELLED?` delivers nothing for a cancelled run (`nothing delivered · Result empty`).
- The group headers say which event each pair acts on. A band closes: A's text stays in A; B's text stays in B, which answers the opening question, how two dictations keep their results apart.
- The footnote asks the next chapter's question: one key becomes a message the Go app reads.

### The four checks

| Event | Check | Which step | Result |
|---|---|---|---|
| A Start arrives | A new tag | Step 1 | a new dictation gets a new ID (A ≠ B) |
| A Start arrives | One live? | Step 6 | a second start is refused at once (`ErrBusy`) |
| A result arrives | Same run? | Step 3 | a late result writes into its own run (A), not B |
| A result arrives | Cancelled? | Step 4 | a cancelled result is not delivered (`Result` empty) |

### The numbers on the stage

The values are the same A and B teaching stand-ins from Step 1, not real session IDs. The stage has no timings; each row shows one event, one check and the value it produces.

### What this recap uses in the source

This step adds no new mechanism. The new tag is Step 1's `Manager.Start` and `NewID`. The one-live gate is Step 6's two `ErrBusy` checks. The same-run check is `Manager.update` in Step 3. The cancel check is `Manager.Cancel` and the cancelled record in Step 4. A late result does not pass through the new-tag or start-gate checks; those act when a Start arrives. `ErrBusy` returns at once; it is not a wait or a queue.

### Next

The key and the cancel key both arrive from another program. How does one key become a message the Go app reads, and where are permissions checked?

### Source

No new source lines: this recap reuses Steps 1, 3, 4 and 6 above. Their pinned baselines are listed in those sections.
