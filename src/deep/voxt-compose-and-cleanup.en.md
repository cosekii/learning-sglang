## Step 1 · Choose a task after recognition

> **In one line:** Recognition can feed Transcribe, Translate or Rewrite; in Rewrite, the spoken words are an instruction rather than the content to rewrite.

### On the stage

- The stage builds in order: the recognition result appears first, the three task cards arrive one at a time, and the route count closes the step.
- The blue card holds one recognition result from Ch. 4 Step 9. Each run selects one of three task routes rather than executing all three.
- The `Transcribe` route treats words such as “Good morning.” as content to tidy. This chapter calls that job “tidy one dictation”.
- The `Translate` route treats recognized words as content to translate.
- The `Rewrite` route treats speech such as “Make it shorter.” as an instruction. Selected or typed text can supply the content to rewrite; writing from scratch has no such source text.
- These routes need different task instructions and input arrangements, so Voxt cannot send the same fixed prompt for every job.

### Formula

$$
C=R\times T
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $C$ | Number of route choices for one recognition result | Calculated in this step |
| $R$ | Number of results handed off by recognition | One result from Ch. 4 Step 9 |
| $T$ | Number of task routes listed here | `Transcribe`, `Translate` and `Rewrite`: 3 |

### The numbers on the stage

| Quantity | Arithmetic | Result |
|---|---|---:|
| Candidate task routes | $1\times3$ | 3 |

This counts alternative routes. Each run selects one. The constructed inputs differ across the cards to show what the words mean in each task.

### Input boundary

`Transcribe` and spoken `Translate` receive recognized text. In `Rewrite`, speech is an instruction, optionally followed by selected and typed text. Dictionary aliases are replaced before task routing, while history retains the recognized wording. The dictionary chapter will expand that detail.

### Next

The route is selected. The next step separates stable instructions from this run's changing input across `system`, `history` and `user` messages.

### Sources

Public baseline: `sglang-omni@3a31bd72e034db37ce5115a03dd4827b449683be`; paths are relative to that repository.

- Task values: `Voxt/internal/compose/compose.go:58-65`.
- Recognition passes through `spoken(raw)` before task routing: `Voxt/internal/session/run.go:250-327`.
- Translate and Rewrite input arrangements: `Voxt/internal/session/write.go:27-61`.
- Dictionary replacement versus history's recognized wording: `Voxt/internal/session/cleanup.go:64-77`.

## Step 2 · Separate stable instructions from this run's input

> **In one line:** A request orders messages as `system → history → user`, keeping stable instructions in `system` and this run's input in `user`.

### On the stage

- The stage builds one ordered `messages` list: `system` drops into slot 1, optional `history` fills slot 2, and `user` drops into slot 3. A second run then swaps only slot 3, so the order and the stable instructions stay in place.
- `system` carries reusable instructions for the model: role, task and output contract, plus cleanup rules when used. Its content and slot stay stable across runs.
- The dashed `history` slot is optional. It can hold examples or earlier conversation turns; a request omits it when none are needed.
- The blue `user` slot holds this run's input: recognized text, a selection, typed text or a Rewrite instruction. In the second run the same slot changes from “Good morning.” to “Meeting at noon.”; slots 1 and 2 keep their text.
- These labelled parcels form an ordered message list for Chapter 5's request route. “Stable” describes the content, not a latency or cache measurement.

### Why keep input out of the stable instructions

`compose.Build` validates the task and selects templates before constructing the system prefix, optional history and user message. A new dictation replaces its own input without rewriting the role and task instructions.

A small dictionary can remain in the stable system prefix. Above the public threshold, only matching terms enter a `<glossary>` block at the start of the user message, so each dictation does not change the system prompt. The main picture leaves the threshold and alias rules to the dictionary chapter.

### The input-wrapper boundary

Voxt wraps inputs in XML-shaped tags such as `<input>…</input>`. If user text contains the matching closing tag, the composer escapes it so the text cannot literally close its own wrapper. These tags are prompt conventions, not executable input.

### Next

The message positions are separated. The next step opens one Transcribe cleanup request and stacks its role, cleanup, task, input and output contract into a complete prompt.

### Sources

Public baseline: same as Step 1.

- Message order and system/user responsibilities: `Voxt/internal/compose/compose.go:260-309,394-444`.
- Stable dictionary prefix and the large-dictionary user block: `Voxt/internal/compose/compose.go:517-599`; `Voxt/internal/compose/dictionary.go:5-17`.
- Escaping matching closing tags: `Voxt/internal/compose/compose.go:361-378`.

## Step 3 · Five parts form a cleanup request

> **In one line:** A Transcribe prompt can be simplified into four system instruction layers and one user input: five functional parts in one prompt.

### On the stage

- The stage builds in order: the four layers stack into the system box one at a time, then the `USER` card joins, and the `4 + 1` count closes the step.
- `ROLE` tells the model which role should perform the work.
- `CLEANUP` describes fillers, repetitions and recognition artifacts to address. It guides the model rather than running a fixed text replacement.
- `TASK` names this job as tidying one dictation.
- `OUTPUT` asks the model to place its answer inside `<output>`, so the response cleaner knows which span to extract.
- The blue `USER` card wraps this run's recognized text, “Good morning.”, in `<input>`. The input value is constructed.
- This functional map omits input-form, `structure` or `form`, example, dictionary and scene layers. It is not the complete source `Layers` list.

### Formula

$$
L=I+U
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $L$ | Number of prompt parts drawn in this step | Calculated here |
| $I$ | Number of system instruction layers | Role, cleanup, task and output contract: 4 |
| $U$ | Number of user inputs | One constructed recognition result |

### The numbers on the stage

| Quantity | Arithmetic | Result |
|---|---|---:|
| Prompt parts in this picture | $4+1$ | 5 |

This counts parts in the teaching picture, not tokens, bytes or requests. All five parts belong to one model request.

### What full assembly can add

The public `Layers` list can include input form, optional `before`, basic cleanup, `structure` or `form`, task, shared dictionary material and the output contract. With cleanup enabled, the example is appended inside the system prompt rather than added as a history turn.

A nonblank `TaskPrompt` selects the full custom-prompt branch. It does not append one sentence to the built-in role and output contract; that branch explicitly decides which cleanup behavior to retain.

### Next

The Transcribe request is assembled. The next step compares all three tasks' input and output contracts to show why they cannot share one response-cleaning rule.

### Sources

Public baseline: same as Step 1.

- Transcribe layer assembly and output contract: `Voxt/internal/compose/compose.go:307-408`.
- Cleanup example inside the system prompt: `Voxt/internal/compose/example.go:9-45`.
- Full custom-prompt branch: `Voxt/internal/compose/compose_full.go:8-79`.
- Representative layer lists: `Voxt/internal/compose/compose_test.go:146-185`.

## Step 4 · Clean each answer by its contract

> **In one line:** The three tasks have different answer contracts: built-in Transcribe extracts `<output>`, Translate preserves tags in the text, and a first Rewrite from scratch reads a title and content.

### On the stage

- The stage builds one answer slot per task, one task at a time. Each slot first shows the model answer, then the same slot changes to the content Voxt keeps.
- Every answer value is constructed. The slot's text and its label change together, so the comparison happens on one object rather than in two separate boxes.
- Built-in `Transcribe` changes `<output>Hi.</output>` in its slot to `Hi.`, so the wrapper never reaches the result.
- `Translate` preserves `“<output>”` when those characters belong to the text, as they can in HTML.
- A first `Rewrite` from scratch reads the title and content from `{title, content}`. Follow-ups use plain text. Invalid or absent first-write JSON falls back to cleaned plain text.
- This picture shows built-in contracts. A custom `TaskPrompt` can define another output shape, so the built-in `<output>` rule does not apply.

### Formula

$$
A=T
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $A$ | Number of answer contracts shown | One for each of 3 tasks |
| $T$ | Number of tasks shown | The 3 routes from Step 1 |

### The numbers on the stage

| Quantity | Arithmetic | Result |
|---|---|---:|
| Tasks and answer contracts | $3\\rightarrow3$ | 3 tasks map to 3 contracts |

This compares cleaning rules, not model quality. The prompt asks for a shape and the cleaner processes the actual answer. A prompt cannot guarantee that every model answer follows it.

### Cleaning boundaries

Under the built-in contract, `Transcribe` extracts `<output>` and removes echoed control markup. Without tags, it can also look for the cleaned text span. `Translate` and ordinary `Rewrite` remove echoed input wrappers, outer quotes and control markup, but they do not treat `<output>` in the user's content as their own contract tag.

### Next

A short input can fit one request, but it is not always one request: a language change can split a mixed-language sentence into pieces at any length. A long dictation needs pieces, and their answers must return in the original speech order.

### Sources

Public baseline: same as Step 1.

- Built-in `<output>` extraction and preservation of tags in content: `Voxt/internal/compose/answer.go:372-449`.
- First-write JSON parsing and plain-text fallback: `Voxt/internal/compose/answer.go:463-483`; `Voxt/internal/session/write.go:341-415`.
- Transcribe pieces call `CleanOutput`: `Voxt/internal/session/cleanup.go:399-431`.

## Step 5 · Split long dictation and rejoin it in order

> **In one line:** Long dictation can become several requests that share system instructions, then their answers join in speech order as one result.

### On the stage

- The stage builds in order: one constructed long dictation appears, it splits into three whole sentences, the three pieces share one system and are asked together, piece answers come back, and the ordered result joins them in speech order.
- The long bar is a constructed dictation from Ch. 4 recognition: two Chinese sentences of 300 counted words each, then one English sentence of 20 words, 620 words in all.
- One cut is the 300-word soft cap: the 600-word Chinese stretch splits into its two 300-word sentences. Text still over 300 words is cut at clauses, then spaces, then anywhere (`hardCut`), with one exception below.
- The other cut is a whole-sentence language change: the English sentence starts its own piece, even though it is short. A foreign word inside a Chinese sentence does not split it.
- The three pieces share one `system` prompt and are asked at once because a remote service runs at most `4` at a time. On this stage pieces 3 and 2 answer before piece 1.
- The live text grows inside the first unfinished piece (a partial draft of it), so a later finished piece cannot appear before that one. After piece 1 finishes, every answer joins in speech order.
- The total label marks the example as constructed; the two footnotes give the cut order above 300 words and the snippet-mark exception. Only `Transcribe` splits; `Translate` and `Rewrite` each use one request.

### Formula

$$
D=J(p_1,p_2,p_3)
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $D$ | One dictation joined in speech order | The result on this stage |
| $p_i$ | Cleaned answer for piece $i$ | The three constructed requests |
| $J$ | Function that joins answers in piece order | `compose.JoinParts` |

### The numbers on the stage

| Quantity | Arithmetic | Result |
|---|---|---:|
| Piece words | $300 + 300 + 20$ | 620 |
| Pieces | two Chinese sentences over the 300-word soft cap, one English sentence after a whole-sentence language change | 3 |
| Asked at once | at most `partsTogether = 4` (unexported, `Voxt/internal/session/cleanup_together.go`) | 3 |
| Ordered results | $J(p_1,p_2,p_3)$ | 1 |

The join skips empty answers and uses the original spaces, line breaks or paragraph boundaries. Parallel work can change completion order, but it cannot change delivery order.

### Splitting and draft boundaries

Only `Transcribe` takes this route. A whole-sentence language change can create a piece at any length. A single sentence that keeps one language, even with a foreign word inside it, does not split there. Text over `LongWords = 300` also splits. An over-long sentence is cut at clauses, then spaces, then anywhere (`hardCut`); the test turns 700 `会` into three pieces (`pieces_test.go:23-63`). One exception: `hardCut` keeps a snippet trigger's mark `⟦…⟧` whole, so a piece that would cut through a mark can exceed 300 words (`pieces.go:278-309`).

An eligible remote path works on at most `partsTogether = 4` pieces concurrently. Drafts publish only through the first unfinished piece, at most once every `40ms`: the draft is the answered pieces before it plus a partial of that first unfinished piece. A later piece, even one already answered, cannot appear until that first unfinished piece finishes.

### Next

Splitting limits a failure to one piece. The next step shows how the other pieces and the full result continue when one request fails.

### Sources

Public baseline: same as Step 1.

- Only Transcribe splits, with a shared system prompt: <code>Voxt/<wbr>internal/<wbr>compose/<wbr>pieces.go:72-100</code>.
- Thresholds, language boundaries, ordered joins and the over-long cut order: <code>Voxt/<wbr>internal/<wbr>compose/<wbr>pieces.go:18-27,<wbr>137-146,<wbr>218-309</code>; the 700-word test at <code>pieces_test.go:23-63</code>.
- Up to four concurrent remote pieces and ordered drafts: <code>Voxt/<wbr>internal/<wbr>session/<wbr>cleanup_together.go:14-21,<wbr>42-103</code>.
- Streaming publication interval: <code>Voxt/<wbr>internal/<wbr>session/<wbr>write.go:17-18</code>; <code>Voxt/<wbr>internal/<wbr>session/<wbr>cleanup_together.go:67-74</code>.

The public records for this wait and piece splitting sit in this page's “What this chapter leaves out, and why”; this step stays on splitting and joining, and Step 9 draws when the cleanup runs.

## Step 6 · Keep recognized words when one piece fails

> **In one line:** If cleanup fails for one Transcribe piece, that piece keeps its recognized words while the other pieces can still be cleaned, and the dictation finishes degraded.

### On the stage

- The stage builds in order: each piece settles one at a time — piece 1 cleaned, piece 2 failed, piece 3 cleaned — then the join count and the end state.
- Blue pieces 1 and 3 succeed and keep `CLEANED 1` and `CLEANED 3`.
- Orange piece 2 fails and keeps `RECOGNIZED 2`. All three outputs still join in Step 5's order.
- `DONE` ends the session. `ProblemLLM` records the language-model failure, and `Degraded = true` says that recognized words remain in the result.
- The failure is constructed; no real model was called. A late answer cannot replace the chosen result.

### Formula

$$
D=J(c_1,r_2,c_3)
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $D$ | One result joined in order | This step's ordered result |
| $c_i$ | Cleaned answer for piece $i$ | Pieces 1 and 3 on this stage |
| $r_2$ | Recognized words retained for piece 2 | This step's constructed failure |
| $J$ | Function that joins answers in piece order | `compose.JoinParts` from Step 5 |

### The numbers on the stage

| Quantity | Arithmetic | Result |
|---|---|---:|
| Pieces joined | $2+1$ | 3 |
| Ordered results | $J(c_1,r_2,c_3)$ | 1 |

One failed piece does not turn successful pieces back into recognized text. The error still reaches the session, so the result is degraded `Done` with `ProblemLLM`, rather than success without a warning.

### Other recognized-text exits

Manual Skip or a configured soft deadline can select the whole recognized input. Those branches do not assign `ProblemLLM`. The soft deadline starts at Stop. A cleanup candidate wins only when both completion and publication happen strictly before that deadline. After Voxt chooses recognized text, a late candidate cannot replace it.

“Recognized text” here means the input to cleanup after applicable dictionary alias replacement. It can differ from the original `Raw` retained in history. Cancellation is a separate end state and does not deliver a late result.

### Next

Transcribe can finish with recognized pieces. Translate and Rewrite give their speech different roles, so the next step compares their retry and failure exits.

### Sources

Public baseline: same as Step 1.

- A failed piece retains its recognized text: `Voxt/internal/session/cleanup.go:399-431`; `Voxt/internal/session/cleanup_together.go:77-103`.
- Formation of `Done + ProblemLLM + Degraded`: `Voxt/internal/session/cleanup.go:204-224`.
- Skip, soft deadlines and the single choice point: `Voxt/internal/session/cleanup.go:162-224`; `Voxt/internal/session/cleanup_manager.go:29-45,47-132`.
- Recognized input versus dictionary replacement: `Voxt/internal/session/cleanup.go:64-77`.

## Step 7 · Retry Translate, never deliver a Rewrite instruction

> **In one line:** A suspected translation echo triggers one strict request, while an ordinary Rewrite failure never delivers the spoken instruction as the result.

### On the stage

- The stage builds in order on one answer slot per card: the Translate echo, the slot clearing while the strict retry runs, then two branch rows — the retry returns the same echo with wrong-language evidence, and the retry request fails and keeps the first answer. Both rows reach the same final echo-and-script check and `FAILED`. Then the Rewrite failure and its `FAILED` exit.
- The left card covers selected `Translate`. The answer slot first repeats “Good morning.”, so Voxt sends one `STRICT` request. The slot clears during that request. The card then shows the retry's two failure branches. In the returned-echo branch the new answer is still an echo; in the request-error branch the first answer is kept. Both carry into the same final check, and with positive wrong-language evidence both end `FAILED` without insertion. Keeping the first answer is not a separate terminal delivery.
- The right card covers an ordinary `Rewrite` request failure. “Make it shorter.” is an instruction rather than deliverable content, so the raw-speech fallback count is 0 and Voxt inserts nothing.
- Both paths are constructed. Spoken `Translate` has separate skip and timeout exits, so the left card does not describe every translation failure.

### Formula

$$
S=1,\qquad B=0
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $S$ | Strict requests added after one suspected echo | The Translate echo branch in `write`: 1 |
| $B$ | Ordinary Rewrite failures that deliver speech as the result | `keepSpeech` allows only spoken Translate: 0 |

### The numbers on the stage

| Quantity | Arithmetic | Result |
|---|---|---:|
| Strict retry for selected Translate | $S$ | 1 |
| Rewrite raw-speech fallbacks | $B$ | 0 |

These counts describe different mechanisms. Adding them would not produce a meaningful shared retry count.

### Echo detection is not a quality evaluation

`Untranslated` checks normalized source repetition, an unparenthesized whole source beside a translation, and script evidence. Parenthesized original names, language-neutral names, numbers and ambiguous Latin text have exceptions or insufficient evidence.

If the strict request itself fails, Voxt keeps the first answer; if it succeeds it replaces the answer. Either way the same final check runs. A hard `ErrNotTranslated` failure requires both a final suspected echo and positive evidence from `LanguageMismatch`, so for this Latin source into Chinese both branches fail. A retained first answer with no positive evidence would be accepted. This heuristic does not measure overall translation quality.

### Other failure exits

Manual Skip for spoken `Translate` finishes `Done` with recognized speech and no problem. A timeout also delivers recognized speech, but with degraded `ProblemLLM`. Selected Translate timeouts and other ordinary Translate failures end `Failed`, offer answer-card retry and insert nothing.

`Rewrite` uses `ProblemNoLLM` when no model is ready and `ProblemLLM` for an ordinary request failure. If the user stops a card-streaming answer, the draft remains in the card without insertion. That path does not deliver the instruction either.

### Next

A failure blocks delivery, but a successful response can still be incomplete. The next step shows why length truncation forces the answer card.

### Sources

Public baseline: same as Step 1.

- Strict echo retry, the two branches, and the shared final failure condition: `Voxt/internal/session/write.go:222-230,262-266`.
- Echo and language-mismatch heuristics: `Voxt/internal/compose/translate.go:40-79,136-187`.
- Spoken Translate skip, timeout and other write failures: `Voxt/internal/session/write.go:156-164,184-187,239-286,418-430`.

## Step 8 · A truncated answer goes only to the answer card

> **In one line:** When Translate or Rewrite reaches the model's length limit, the available text goes to the answer card for review instead of inserting or replacing unseen.

### On the stage

- The stage builds in order: the model card fills with the incomplete text, then the same answer text moves out of the model card into the answer card, and the end state and zero unseen inserts close the step.
- The left card holds the constructed Translate answer “大家早上…”. `finish_reason = “length”` means the model stopped at its length limit. The ellipsis marks possible incompleteness; it is not three literal dots in the answer.
- The right card is one answer card. It keeps the received text so the user can review it before choosing how to use it.
- The session is `Done` with `ProblemTruncated` and `Degraded = true`. It is not Step 7's request-failure state, `Failed`.
- There are zero unseen inserts. An incomplete answer can neither go straight into the app nor replace the original selection.

### Formula

$$
C=1,\qquad U=0
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $C$ | Answer cards receiving this incomplete answer | The truncation branch in `write` forces `ReasonCard`: 1 |
| $U$ | Unseen inserts or replacements of this truncated answer | The truncation branch blocks direct delivery: 0 |

### The numbers on the stage

| Quantity | Arithmetic | Result |
|---|---|---:|
| Destination of the incomplete answer | $C$ | 1 answer card |
| Unseen inserts | $U$ | 0 |

These are not word counts or a token limit. This chapter invents no model length setting. `length` is the finish reason returned by the model, and the code uses it to choose the safe exit.

### Why this is neither failure nor direct delivery

The request returned partial content successfully, so the final state is degraded `Done`, not `Failed`. But the model did not report normal completion, and a sentence can stop halfway. Direct insertion would put incomplete text into the active app; replacing a selection could also remove the complete source.

This rule lives in `write` and covers `Translate` and `Rewrite`. A disabled card preference or a directly replaceable selection cannot bypass the forced answer card after truncation. Step 7's failed request and this step's truncated response are different exits.

### Next

The answer card blocks unseen delivery. Step 9 zooms out to show when the cleanup runs, and chapter 7 then follows where the cleaned text lands.

### Sources

Public baseline: same as Step 1.

- Meaning of `length` and the truncation check: `Voxt/internal/llm/llm.go:130-136`; `Voxt/internal/session/write.go:341-345,397-415`.
- Forced answer card and `Done + ProblemTruncated + Degraded`: `Voxt/internal/session/write.go:276-286`; `Voxt/internal/session/session.go:119-122`.
- Public tests confirm no insertion or replacement and answer-card delivery: `Voxt/internal/session/write_test.go:123-134`.

## Step 9 · Cleanup starts before the stop

> **In one line:** For a long Transcribe with the head start on, each finished stretch is cleaned while you keep speaking, so the stop waits only for the last stretch.

### On the stage

- Two timelines share one scale. Grey blocks are speaking, blue blocks are cleaning, and the dark tick is the stop.
- **BEFORE** row: the spoken words `Good morning, all.` across three pieces, then the stop, then the three cleaning blocks one after another after the stop, then a `Good morning, all.` chip.
- **NOW** row: the same three speaking pieces. Cleaning for each piece starts right after that piece finishes and runs while you speak the next one. Its last cleaning block appears, then the stop appears while that block is still running with no text, then the `Good morning, all.` chip appears.
- Both rows end with the same cleaned `Good morning, all.`; the NOW chip appears earlier on the shared timeline.
- **WHEN THIS RUNS** lists the start gates that must all hold; its heading covers every gate, not one. **COUNTEREXAMPLE · 30 s** below it is one start gate off (too short), so no early cleaning happens and the whole text is cleaned at Stop. A separate line covers reuse: the Final must still match the early stretches, or those answers are dropped and the whole text is cleaned at Stop.
- The timeline is constructed and simplified: three pieces are a teaching example, and the real timing and concurrency are in this page's “What this chapter leaves out, and why”. On phones the `spoken:` labels are left out; the grey bars and the legend carry speaking.

### Eligibility

This is the early clean-up of a long dictation, and "long" plus "head start on" is not the whole gate. Early cleaning starts only when every start gate holds. `hearPiece` needs the request to be Transcribe, the clean-up on, the clean-up timing *while speaking* and not *after Stop* (the pinned build checks the `CleanAfterStop` flag; current public uses `CleanWhen() == CleanAhead`, the default), a resolved service, and the head start enabled. The head start itself needs a remote LLM service that is resolved and not resting, no window screenshot, and no image input (`headstart.go` `startHead`). The stretch events also need the head start enabled, no thinking-off fallback under it (`head.under == 0`), and LiveResult off; at the pinned build they also need glossary and hints within `GlossaryAllUpTo` (`earlyclean.go` `earlyPieces`). The recording must reach the early-clean threshold. Stretches that finish before it are held and cleaned once the recording passes it, and a recording that stays shorter is cleaned whole at Stop.

**Reuse, not start.** A second, separate check decides whether the early answers are used. If the Final text no longer extends the stretches already cleaned, those answers are dropped and the whole text is cleaned at Stop (`earlyclean.go` `fallback`). This Final-prefix compatibility does not decide whether early cleaning may start.

**Versions.** The build this chapter pins (`3a31bd72e`) uses `earlyCleanAfter = 60 s`, and its stretch events also require glossary and hints within `GlossaryAllUpTo`. The current public default (`dee007`, also on `origin/main`) is 45 s: `earlyCleanAfter = 45 s`, and `turnsAfter` takes `EarlyCleanAfterSec` when set (`tuning.go:55`), so treat 45 s as the default, not a fixed limit. Current public no longer caps the glossary: each stretch's request carries only the terms its own text mentions (`earlyclean.go`, `compose.Build`). The 45 s and 60 s come from two revisions; neither build carries both. A whole-text cleanup is not one request: `cleanUpOutput` calls `compose.BuildParts` and `cleanParts` runs every part, so the request count follows Step 5's splitting (`cleanup.go:381-404`). The public #4295 discussion records a 25.6 s input with no early request, which either threshold explains. `livepolish.go` is a different mechanism: it re-asks a growing open block as sentences arrive, and this stage does not draw it.

### Formula

$$ \text{pieces cleaned after the stop} = P - k, \quad P = 3 $$

| Symbol | Meaning |
|---|---|
| $P$ | speaking pieces in this constructed example: 3 |
| $k$ | pieces already cleaned before the stop |
| $P-k$ | pieces still cleaned after the stop |

### The numbers on the stage

| Quantity | Arithmetic | Result |
|---|---|---|
| pieces | the three grey blocks in each row | 3 |
| before · cleaned after the stop | $P - 0$ | 3 |
| now · cleaned before the stop | the first two pieces | 2 |
| now · cleaned after the stop | $P - 2$ | 1 |
| counterexample | one 30 s recording, below both thresholds | 0 cleaned early; whole text cleaned at Stop, request count from Step 5 |

### Why it matters

Cleaning used to start only after the user stopped, so a long recording piled all of it after the stop. Cleaning each finished stretch while the user keeps speaking moves most of that work before the stop, and the stop waits for the last piece. `earlyClean.add` queues each finished stretch and `earlyClean.work` cleans the queued stretches in order, one request at a time (`earlyclean.go:177-247`). Drafts publish only through the first unfinished piece, at most once every `40ms` (`write.go:17-18`, `cleanup_together.go:67-74`), and an eligible remote path runs at most four pieces at once (`cleanup_together.go:14-21,42-103`). This step draws one piece at a time so the timing contrast is visible; the concurrency is not drawn.

### Next

Step 10 follows what the stop still waits for before the cleaned text can land.

### Sources

Public baseline: same as Step 1, pinned at `3a31bd72e`, with the current-public default noted where it differs.

- Early clean-up of finalised stretches, the threshold and the enabled head start: `Voxt/internal/session/earlyclean.go:121-160`.
- Head-start eligibility (remote LLM, resolved, not resting, no screenshot, no images): `Voxt/internal/session/headstart.go:126-137`.
- Stretch-event eligibility (head start, no thinking-off fallback `head.under == 0`, LiveResult off; pinned build also caps glossary and hints): `Voxt/internal/session/earlyclean.go:149-155`.
- Whole-text cleanup splits with `compose.BuildParts` and runs every part, so it can take several requests: `Voxt/internal/session/cleanup.go:381-404`; splitting rules in Step 5.
- Current public default 45 s (`earlyCleanAfter = 45 s`), `EarlyCleanAfterSec` override and per-stretch terms for a large glossary: public `dee007`, `Voxt/internal/session/earlyclean.go:154-170`, `tuning.go:55`.
- Queued stretches cleaned in order, one request at a time: `earlyclean.go:177-247`.
- Draft publication interval and the first-unfinished-piece rule: `Voxt/internal/session/write.go:17-18`; `Voxt/internal/session/cleanup_together.go:67-74`.
- Up to four concurrent remote pieces: `Voxt/internal/session/cleanup_together.go:14-21,42-103`.
- The public #4295 record: a long input is cleaned while recording; a 25.6 s input gets no early request, matching either threshold. Its measurements stay in this page's “What this chapter leaves out, and why”.

## Step 10 · Insert waits for recognition and cleanup

> **In one line:** Recognition and cleanup can overlap, and cleanup can start before the stop; the insert starts only after both are done.

### On the stage

- Three lanes sit beside a Stop line. FINAL starts at the stop. CLEANUP starts left of it, because Step 9 already cleans the last finished piece while you speak. INSERT starts at the later end of the two bars.
- The phases reveal one thing at a time: CLEANUP, then FINAL, then INSERT, then the count, then the closing question. A dashed line at the later end marks where both waits have ended.
- The stop, labels and dashed line stay. The bar lengths are constructed, not measured. In this example cleanup ends after recognition; either wait may finish first.
- The text is not a token that travels through gates: the two waits run beside each other, and the insert is the first thing that needs both.

### Formula

$$ \text{insert start} = \max(\text{FINAL end},\ \text{CLEANUP end}) $$

| Symbol | Meaning |
|---|---|
| FINAL | the last words are recognised |
| CLEANUP | the last piece is cleaned and the remaining tail is assembled |
| INSERT | the finished text is delivered where you are typing |

### The numbers on the stage

| Quantity | Arithmetic | Result |
|---|---|---|
| waits before insert | FINAL and CLEANUP | 2 |
| cleanup starts before Stop | the CLEANUP bar begins left of the Stop line | yes |
| insert starts at | the later of the two bar ends | the max |
| inserts | the final count | 1 |

### Why it matters

`main` gets the recognized text from `listen` (`run.go:291`), then calls `transcribe` (`:305,312`), and `transcribe` ends by calling `finish` (`cleanup.go:224`); the insert therefore waits for both. But cleanup is not gated by the Final. Step 9's early clean-up sends each finished stretch while the user speaks (`earlyclean.go`), so the last piece's cleaning can start before Stop. After `listen` returns, `cleanUpFirstContext` drains the cleaned stretches and assembles the remaining tail (`cleanup.go:282-287`). In this example the Final arrives after Stop; an ASR Final that already arrived before the recording ended would finish the FINAL wait earlier (`run_listen.go:269-275,469-476`). With cleanup off, the CLEANUP wait is skipped (`cleanup.go:90-91`, `scene_cleanup.go:23`). This step follows the head-start case of Step 9; with clean-after-stop, CLEANUP starts at Stop and the whole cleanup waits for the Final, a different setting. This step follows the ordinary inserting run; a card, note or empty result can end without `deliver.Insert` (`cleanup.go:218`, `run.go:346-356`). Not drawn: the dictionary, snippet and scene data that resolve between `listen` and `transcribe` (`run.go:298`).

### Next

The text is ready to enter the app, but the insert is not automatic in every field. Ch. 7 Step 1 shows which app's focus receives it; its later steps add the password check, the paste confirmation and the clipboard restore.

### Sources

Public baseline: same as Step 1.

- The session's order: `listen` (`run.go:291`), cleanup readiness (`:305`), `transcribe` (`:312`), and the ordinary `finish` call (`cleanup.go:224`).
- Early clean-up of finished stretches while recording: `Voxt/internal/session/earlyclean.go:121-155,177-247`.
- The tail assembled after `listen` returns: `Voxt/internal/session/cleanup.go:282-287`.
- The Final, and an ASR Final that already arrived before the recording ended: `Voxt/internal/session/run_listen.go:269-275,469-476`.
- Cleanup can be off: `Voxt/internal/session/cleanup.go:90-91`; `Voxt/internal/session/scene_cleanup.go:23`.
- Delivery is `deliver.Insert` (`run.go:370-371`); an empty result ends without it (`cleanup.go:218`).
