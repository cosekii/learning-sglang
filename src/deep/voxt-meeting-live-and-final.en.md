## Step 1 · One meeting, live then final

> **In one line:** While a meeting records, each track's live pass puts words on screen as you talk; after it ends, the final pass re-reads both WAVs and writes the transcript that stays.

### On the stage

- The dashed strip at the top is the question Ch. 12 Step 7 closed with: "live words ? · the final transcript ?". This step answers it.
- The grey bar is one recording meeting with its two files from Ch. 12: `mic.wav` (blue) and `system.wav` (amber).
- Two panels fill in: **LIVE PASS · WHILE RECORDING** — words on screen as you talk, and a saved line does not change, Ch. 4 Step 3's streaming route; **FINAL PASS · AFTER THE END** — the whole file re-read after the end, speech only, Ch. 4 Step 2's file route.
- The same 00:21 line stops at “the next release” in the live panel, because the later sound has not arrived; the final panel shows “the next release is Friday”, the whole sentence from the saved file.
- Two lines: live answers now, the final pass writes the transcript that stays; the chapter's order is live (Step 2), then the final pass's tracks, cut, replace, failure and echo (Steps 3–7). The phone keeps both lines but shortens the second one to `live (Step 2) · final pass (Steps 3–7)`.

### Why two passes at all

The live pass cannot wait: its words should land while the sentence is still being said, so it uses a streaming model that answers on partial sound (Ch. 4 Step 3). That speed is exactly why a second read helps: after the meeting, the whole WAV is on disk (Ch. 12 Step 3), and Ch. 4 Step 2's file route can hear each sentence with its full context. Every PCM chunk already went to both the archive and the recognizer during recording (`track.go:62-74`), so the two passes read the same sound. While a meeting records, each track runs its live recognition (`track_transcribe.go:52-72`, `101-113`); when it ends, `FinalizePass` re-reads the archived WAVs and replaces the live segments (`finalize.go:28-46`).

The live pass pays for immediacy by committing without later sound, so a saved line is not rewritten. The final pass pays for another recognition pass over the saved files after the meeting; in return, it hears each sentence with its full context (`chunks.go:91-115`). The automatic pass runs at the end, and reprocessing a failed meeting calls it again (`manager_finalize.go:15-53`). The live lines are the draft you watch; the final lines are the transcript that stays. Neither is an original: both read the same recording.

### Next

Step 2 zooms into the live pass: how one line rewrites itself and then commits.

## Step 2 · The live line: rewrite, then commit

> **In one line:** The streaming model's working line rewrites itself as you speak; 0.75 s of quiet commits it into the stored list with its timestamps, a shorter 0.3 s pause is enough once the phrase has run 4 s, and one line never exceeds 8 s.

### On the stage

- Blue squares at the top: PCM frames arriving (Ch. 3).
- The subtitle defines **commit**: a line is stored from the audio heard so far, not from a sentence that has finished.
- The dashed blue box is the **WORKING LINE**: empty at first ("listening"), then the partial grows — "the next" → "the next release" → "the next release is Friday".
- The working line has now run from 00:21 to 00:25, 4 s, so the **quiet 0.3 s** tag appears: at 4 s or more the pause it needs drops from 0.75 s to 0.3 s. The line moves into the solid **STORED** box as `00:21–00:25 · the next release is Friday`, and the working line starts empty again.
- A time bar under the store draws the three commit rules: a line under 4 s commits at 0.75 s of quiet, a line at 4 s or more commits at 0.3 s, and 8 s is a hard cut.
- A **ROTATION** box: a stream turns over at 10 min, or when sound is arriving and 30 s pass since its last partial (or since it opened). The old stream ends, a new one opens where it stopped, and a failed open retries on the next audio push.

### Formula

$$ \text{commit when}\ \text{silence} \ge 0.75\ \text{s} \quad (\ge 0.3\ \text{s once the phrase reaches}\ 4\ \text{s}), \qquad \text{segment} \le 8\ \text{s} $$

The time bar shows all three rules: a line under 4 s needs 0.75 s of quiet, a line at 4 s or more needs only 0.3 s, and at 8 s the line is cut. The ROTATION box states the turn-over rule and the swap in plain words.

| Symbol | What it is | Size |
|---|---|---|
| silence | quiet since the last sound | seconds |
| 0.75 s | the pause that commits a phrase under 4 s | 750 ms |
| 4 s | a long phrase, which commits at a shorter 0.3 s pause | 4 s |
| 0.3 s | the shorter pause once the phrase reaches 4 s | 300 ms |
| 8 s | the longest one live segment runs | 8 s |

Sources: <code>committer.go:11</code>, <code>committer.go:13-14</code>, <code>committer.go:15</code>; the speech detector is the track's own.

### The numbers on the stage

| Quantity | Arithmetic | Result |
|---|---|---|
| this line's length | $25\ \text{s} - 21\ \text{s}$ | 4 s ≥ 4 s → commits at 0.3 s |
| short-phrase pause | $750\ \text{ms} \div 1000$ | 0.75 s |
| long-phrase pause | $300\ \text{ms} \div 1000$ | 0.3 s |
| long-phrase threshold | given on the bar | 4 s |
| longest segment | given on the bar | 8 s |

### Committer turns partials into sentences

The streaming model sends a cumulative hypothesis that keeps rewriting itself; the `Committer` keeps the uncommitted tail as the working line (`committer.go:28-38`, `91-107`). `Tick` commits the tail at a 750 ms pause, at a 300 ms pause once the phrase reaches 4 s, or when the phrase hits 8 s — mid-sentence commits drop the model's full stop (`committer.go:40-66`, `10-15`). Each committed segment carries its start and end on the meeting timeline and is stored right away (`track_transcribe.go:141-149`, `221-267`). A stream rotates when it reaches 10 minutes of age, or when the current audio push carries speech and 30 s have passed since the last partial — or since the stream opened if no partial has arrived (`live.go:12-13`, `105`, `195-206`). Rotation finishes the old stream — its Final text is committed unless the model looped — then opens a new one where it stopped; the next audio push waits meanwhile, so no sound is lost. A failed open is retried on the next audio push (`live.go:36-37`, `63`, `75`, `153-172`). The new stream uses the request's language hint, or the language the last Final heard only when an earlier Final set one (`live.go:55-61`). The ROTATION box on the stage states this condition and the swap. The live text on screen is the overlay the working line feeds (`track_transcribe.go:106-108`, `209-220`). A committed line is fixed: the store appends it and the streaming model moves on (`track_transcribe.go:221-267`), so the final pass re-reads the archived WAV instead of editing the live text.

### Why the live line stays a draft

A pause closes the line, the store appends it, and the streaming model moves on to the next line (`track_transcribe.go:221-267`). No live step edits that stored row afterwards. A word the streaming model heard wrong stays on screen, because the live pass cannot replay the sound. The final pass re-reads the saved WAV to fix that (Step 3). These are the same two routes Ch. 4 compares: streaming on partial sound (Ch. 4 Step 3) and a file read after the end (Ch. 4 Step 2).

### Next

The meeting ends; Step 3 runs the final pass over both WAVs.

## Step 3 · The final pass, one track at a time

> **In one line:** After the meeting ends, the final pass re-reads each track one at a time; a track that fails keeps its error and the pass still runs the next, and only tracks that finished are written back. The constructed example has mic fail first, so system's lines swap and mic keeps its live lines.

### On the stage

- This is a **constructed case**: the mic track's re-read fails first, so the failure and the continue are both visible.
- **The live lines are only a first draft.** Both transcript versions come from the same recording: the live pass streams the sound while recording, and the final pass re-reads the saved WAV and, at write-back, replaces the live rows in the same store rather than transcribing the live text. It does not replace some earlier "original" transcript.
- On desktop a pill walks "the meeting has ended" → "FINAL PASS · track 1 of 2" → "track 2 of 2" → "write-back". The phone has no pill: the highlighted active track row (mic, then system) and its chunk boxes carry the same order, then the write-back store change.
- **mic.wav** (blue): read → find speech → chunks → transcribe; chunk 2 fails (✗), chunk 3 never runs, and the error is kept (`error kept · this track stops`). Its **mic store stays "live lines"** the whole time. The `read → … → transcribe` pipeline line is desktop-only; the phone shows the same three chunk boxes without it.
- The pass continues to **system.wav** (amber): its chunks appear and it is collected as `done ✓`. Both stores still show live lines.
- Only at **write-back** does **system's store** become `final ✓ swapped`; mic's live lines are not touched.
- Four summary lines: mic failed first and its error is kept; the live lines are the draft you watch and the final re-read of the saved WAV is the transcript that stays; done means finished tracks and write-back swaps their lines after all reads; i is the track order (mic 0, system 1), p is this track's read progress. Then the substitution: system starts at (1 + 0) ÷ 2 = 0.5 even though mic failed. The general formula is in the Formula section below.

### Formula

$$ \text{progress} = \frac{i + p}{\text{trackN}}, \quad i = \text{the track-order index (mic 0, system 1)},\ p = \text{this track's chunk progress},\ \text{trackN} = 2 $$

| Symbol | What it is | From |
|---|---|---|
| $i$ | the track's zero-based source index: mic is 0, system is 1 (the loop index, not a success count) | `finalize.go:50`, `finalize.go:56` |
| $p$ | the current track's chunk progress, 0 → 1 | `finalize.go:57-61` |
| trackN | the mode's track count (2) | `finalize.go:48` |

### The numbers on the stage

| Quantity | Arithmetic | Result |
|---|---|---|
| start of mic (i=0, p=0) | $(0 + 0) \div 2$ | 0 |
| start of system (i=1, p=0) | $(1 + 0) \div 2$ | 0.5 — even though mic failed, because i is the index |
| all-success example, both finish (derived, not this slide) | $(1 + 1) \div 2$ | 1 |

### Per track, and only finished tracks are written back

`FinalizePass` walks the mode's sources in order — mic, then system — and calls `finalizeTrack` on each with `base = i/trackN`, reporting `base + p/trackN` (`finalize.go:48-61`). If a track's transcribe fails, the pass records the first error and `continue`s to the next track (`finalize.go:62-66`), so mic failing does not stop system. Segments of finished tracks go into `done` (`finalize.go:68-69`). **Only after the loop** does a second loop write the `done` tracks back, each through `ReplaceSegments` for its own source; a track missing from `done` is skipped (`finalize.go:83-95`). Echo dropping compares the mic and system finals before the write (`finalize.go:78-82`). A track with no file or no audio returns nothing to replace (`finalize.go:111-118`, `126-128`); a track with audio but no words still replaces with an empty set (`finalize.go:167-168`). With the first error kept, the meeting is marked failed after the write loop (`finalize.go:96-99`; Step 6 shows the meeting-level result). The WAVs stay because the meeting kept them, or is still holding them until the pass decides (Ch. 12 Step 6).

### What each pass is for

The live pass and the final pass read the same recording and fill the same store. The live pass is the draft you watch while you talk: it commits at your pauses, from the sound heard so far (Step 2). The final pass is the transcript that stays: it runs after the end, reads the archived WAV, keeps only the speech the VAD found (`finalize.go:122`), and hears each sentence with its full context before it replaces the live rows. It re-reads instead of editing the live text because a committed live line is fixed. So the live rows answer what was said so far, and the final rows answer what the saved recording says.

### Next

Step 4 shows how the re-read cuts the WAV.

## Step 4 · How the re-read plans and cuts the WAV

> **In one line:** The file read joins speech runs at most 850 ms apart into one request, so two waits become one; a long run is cut at 60 s or a smaller remote limit, and each chunk is a half-open sample range.

### On the stage

- **EXAMPLE A · TWO SPEECH RUNS**: two runs, labelled `speech 0–8 s` and `speech 8.5–16 s`, on a 0–16 s timeline. The stage also shows `8.5 − 8 = 0.5 s = 500 ms ≤ 850 ms`, so the gap is at most 850 ms.
- Phase 1: two requests cover the two runs, each with its own `wait` mark — two requests, two waits.
- Phase 2: one request covers both runs and the gap, with one `wait` mark — one request, one wait. From phase 3 the top-right count belongs to Example B, and a compact line keeps Example A: `0–8 s, 8.5–16 s · 2 requests / 2 waits → 1 request / 1 wait`.
- **EXAMPLE B · ONE 60 s WAV**: a separate constructed 60 s WAV. One chunk covers a long run up to the 60 s cap, or a smaller remote limit.
- **Remote limit 40 s**: no 850 ms pause appears before 40 s, so the cut is hard at 40 s; the next planned span starts 1 s earlier, at 39 s. The two planned spans read `0–40 s` and `39–60 s`; they are two chunks, so two requests with two waits.
- **ONE CHUNK IN SAMPLES**: `[100, 160)` covers samples 100–159; 160 is not in this chunk.
- Footnote: the extra 120 ms at each end and the 1.24 s hard-cut overlap are not drawn on the stage.

### Worked numbers behind the stage

| Quantity | Arithmetic | Result |
|---|---|---|
| example A runs | given on the stage | 0–8 s and 8.5–16 s |
| gap between them | 8.5 s − 8 s | 0.5 s ≤ 850 ms → join |
| requests before join | given on the stage | 2 |
| waits before join | one per request | 2 |
| requests after join | given on the stage | 1 |
| waits after join | one per request | 1 |
| default planned span | `MaxDur` | 60 s |
| smaller remote limit | `min(60 s, 40 s)` | 40 s (example B) |
| hard-cut restart | `40 s − 1 s` | 39 s |
| example B chunks under 40 s cap | `0–40 s` and `39–60 s` | 2 |
| example B requests / waits | one per chunk | 2 / 2 |
| padding per chunk | 120 ms at each end | `2 × 120 ms = 240 ms` |
| overlap after a normal cut | both neighbours pad into the gap | `2 × 120 ms = 240 ms` |
| overlap after a hard cut | 1 s rewind + both pads | `1 s + 2 × 120 ms = 1.24 s` |

The join rows and the first three rows of example B are drawn on the stage. The padding and overlap rows are worked numbers behind the stage, not drawn.

### Join first, then cut, then pad

`PlanChunks` works on the speech regions the VAD found, not on fixed time slots (`chunks.go:91-115`). Example A is constructed: two speech runs with a 0.5 s gap; the stage shows `8.5 − 8 = 0.5 s = 500 ms ≤ 850 ms`. The gap is at most 850 ms, so the planner puts both runs in one span; the request that covers the span pays one wait instead of two. The wait is the fixed cost of one request, its own delay before the answer comes back (`chunks.go:30-32`); it is not time spent waiting for more speech, because the final pass already has the whole WAV. The stage counts requests and waits, and does not measure wall-clock latency. `DefaultChunkParams` sets the 60 s cap because every request has a waiting cost even when it is short; packing more speech into each request means fewer requests (`chunks.go:26-37`). Inside a span, the planner looks for a gap of at least 850 ms before the limit and cuts in the middle of that gap; if there is none, it cuts hard at the limit (`chunks.go:117-162`). `MaxDur` limits the planned span, not every emitted chunk: the default is 60 s, and when the remote ASR reports a smaller per-request limit, `min(MaxDur, CapMaxDur)` wins (`chunks.go:26-57`). A `Chunk` stores `Start` and `End` as half-open sample indices, so sample `End` is not part of this chunk; the next chunk may begin at `End` or later, and a span or file boundary can end the run (`chunks.go:10-13`). `clampChunk` then adds 120 ms of padding at both ends, so an emitted chunk can be longer than the planned span (`chunks.go:164-172`). After a hard cut the planner rewinds 1 s, and both neighbours then pad outward: the emitted ranges overlap by 1 s + 2 × 120 ms = 1.24 s. At an ordinary internal cut both neighbours still pad into the gap, so they overlap by 2 × 120 ms = 240 ms (`chunks.go:133-137`). After the first, a chunk shorter than 600 ms merges into the previous one (`chunks.go:174-202`).

Example A shows the join. Example B is a separate constructed 60 s WAV and the hard-cut branch: no qualifying gap before 40 s, so the planner cuts at the limit and rewinds 1 s, making the next planned span 39–60 s. Its two chunks are two requests, so two waits. The drawn `0–40 s` and `39–60 s` are planned spans; padding comes after, so the emitted ranges can start before 39 s and end after 40 s.

### Where the two passes spend their time

The live pass sends while you talk, so its words appear as each line commits; it cannot wait for the whole sentence. The final pass starts after the meeting ends, and a failed meeting that is reprocessed runs it again; each run can plan over the whole saved WAV: keep only the speech the VAD marked, join speech at most 850 ms apart, and send fewer, longer requests up to the cap. The stage shows the same input twice: two short requests pay two waits; after joining, one longer request pays one wait. Example B's 40 s split makes two chunks and therefore two requests with two waits. That is a count of requests and waits, not a measured time; the wait is the request's own delay before its answer, not time spent waiting for more speech (`chunks.go:30-32`). The price is that the final words arrive only after the meeting ends. This chapter does not measure either pass, so it claims no speed number; the difference it shows is when the words arrive, and that the final pass packs speech into fewer, longer requests.

### Next

Step 5 opens a separate constructed track and shows what its chunks do to the stored live lines.

## Step 5 · Replace, not append

> **In one line:** A track that re-reads well deletes its stored live lines and inserts the final ones in one transaction — the example goes from four live lines to three final lines, and a track with audio but no words re-read replaces with an empty set too.

### On the stage

- **BEFORE · the store**: the four lines from the live pass — `hi`, `everyone`, `sounds good`, `the next release is Friday` (Step 2's commit rule split "hi" and "everyone" at your pause).
- **THE CHUNKS · a separate constructed track**: this is not Example A or B from Step 4; it is a separate constructed track with four live lines and three chunks, and those three chunks are transcribed into the final lines.
- The **REPLACE** arrow: delete these, insert the re-read.
- **AFTER · the store**: the three final lines — the file read hears "hi everyone" as one sentence.
- The count: 4 lines out · 3 lines in.
- The empty-set rule: a track with audio but no words re-reads to an empty set, so its live lines go too.

### The numbers on the stage

| Quantity | Arithmetic | Result |
|---|---|---|
| lines deleted | given on stage | 4 (live) |
| lines inserted | given on stage | 3 (final) |

The counts differ because the two passes segment differently (Step 2's pause rule against whole speech regions), not because lines were lost: replace is delete-then-insert, and any count is a valid result.

### One transaction per track

`ReplaceSegments` deletes every stored line of that meeting and source, then inserts the new set, in one transaction (`sqlitestore/meetings.go:165-194`). The replacement rows are marked `Final: true`, and the mic ones keep their `me` speaker (`finalize.go:396-406`). The new set is whatever the re-read heard — including nothing, so a silent track's live text still goes (`finalize.go:168`). Only tracks that finished the pass reach this point; Step 6 covers a track that did not.

### Next

Step 6 shows the failure path: a track whose re-read stops mid-way.

## Step 6 · A failed re-read keeps the live lines

> **In one line:** In a second constructed case, system's re-read fails mid-track: its live lines stay in the store, the meeting is marked interrupted, and the recording waits seven days for a reprocess; a meeting that kept no recording cannot be reprocessed.

### On the stage

- This is a **second constructed case**, separate from Step 3's mic failure: here mic (track 1) already succeeded and was written first, so **THE STORE** holds the mic track's final lines ✓.
- **SYSTEM TRACK · re-reading**: chunk 1 ✓, chunk 2 ✗ in red, chunk 3 greyed as "never ran"; the pass stops mid-track.
- The meeting pill turns red: **INTERRUPTED**.
- Lines: the mic track was replaced first, so it keeps its final lines; the failed system track keeps its live lines — nothing is lost; the recording waits 7 days for a reprocess (Ch. 12 Step 6's clock); no recording kept → no reprocess, the transcript stays.

### Failure skips the track, keeps the live text

Inside the pass, a failing track is skipped — its error is remembered and the loop continues (`finalize.go:62-66`). Here system is the last track, so the loop then ends; the failed track never reaches the write-back loop, so its live lines stay exactly as they were (`finalize.go:83-95`). The first error then marks the meeting interrupted and, with keep-audio off, sets the recording's deadline to now + 7 days (`finalize.go:96-99`, `467-478`), the same clock and hourly sweep as Ch. 12 Step 6. `ErrFinalizeRetry` names this state: the final pass stopped mid-track, live segments stay (`finalize.go:24-25`). `Reprocess` reruns the whole pass on the kept recording (`manager_finalize.go:15-53`); a done meeting that kept no recording returns `ErrNoRecording` and its transcript stays as it is (`manager_finalize.go:11-12`, `26`).

### Next

One more cleanup belongs to both passes: the microphone also heard the speakers. Step 7 drops those echo lines.

## Step 7 · The mic heard the speakers too

> **In one line:** A mic line is an echo when at least half its words sit in 3-word runs shared with the system lines that overlap the mic line widened by ±2 s. The whole line is dropped, never rewritten — checked live, and again after the final pass.

### On the stage

- **SYSTEM TRACK** (amber): `00:18–00:20 · we should ship`.
- **MIC TRACK** (blue): `00:14–00:16 · sounds good` and `00:21–00:25 · we should ship Friday` — the speakers' words, picked up by your microphone.
- **THE WINDOW**: the mic line is `[21, 25]`; move both ends out 2 s and the window is `[19, 27]`. The 18–20 s system line crosses 19 s, so it is inside the window even though it ends before the mic line starts at 21 s.
- The shared run "we should ship" covers 3 of the mic line's 4 words, so the count reads $3 \ge 0.5 \times 4 = 2$ → **ECHO · dropped whole**, the mic copy struck through.
- Lines: the check is 3 words in a row, at least half the mic line, from system lines in the window; `sounds good` shares no run, so it stays, and a dropped line is never rewritten; the check runs live (an echo never lands) and again after the final pass.
- The closing line: the words are final — but how does a finished system line get a speaker label?

### Formula

$$ \text{echo}(m) \iff \frac{\#\{\text{words of } m \text{ in shared 3-word runs}\}}{\#\text{words}(m)} \ge \tfrac{1}{2} $$

The system text comes from every system line that overlaps the mic line widened by 2 s at each end.

| Symbol | What it is | Size | From |
|---|---|---|---|
| 3-word run | consecutive words shared with the system text | 3 words | `echo.go:18` |
| union | a mic word covered by two runs counts once | — | `echo.go:38-49` |
| ½ | the share of the line that must be in such runs | 0.5 | `echo.go:23` |
| ±2 s | how far the mic line is widened each way; any system line overlapping that window counts | 2 s | `echo.go:15`, `84-92` |

### The numbers on the stage

| Quantity | Arithmetic | Result |
|---|---|---|
| mic line | `00:21–00:25` | start 21, end 25 |
| window | 21−2 = 19, 25+2 = 27 | `[19, 27]` |
| system line | `00:18–00:20` | start 18, end 20 |
| window predicate | 20 ≥ 19 ✓, 18 ≤ 27 ✓ | counted |
| mic span alone | 18 < 21 | would skip it |
| shared run | "we should ship" | 3 words |
| verdict | $3 \ge 0.5 \times 4 = 2$ | echo → dropped |
| sounds good | 2 words, no shared run | $0 < 0.5 \times 2$ → stays |

### The check runs twice

Speech from the speakers reaches the microphone, so the mic track can hold the other side's words (#3982). `isEcho` splits both texts into words, collects every system line whose span overlaps the mic line widened by 2 s at each end (`s.End >= start-2 s && s.Start <= end+2 s`, `echo.go:84-92`), and builds that text's 3-word runs. It marks each mic word covered by any matching run — a word covered by two runs counts once — and calls the line an echo when the marked words reach at least half the line (`echo.go:38-49`). Lines shorter than 3 words are never called echoes (`echo.go:30-32`). Live, a mic echo is never committed — checked against what the system track has said so far, including its working line (`track_transcribe.go:235-241`). After the final pass, the two final texts are compared and whole mic lines are dropped (`finalize.go:77-81`, `echo.go:96-102`). The check only ever drops whole lines; it never edits a line's words. In the 20-minute call of #3982, 180 of 274 mic lines reached the threshold against their own time's system speech, and 0–8 against system speech moved one to three minutes away (`echo.go:19-22`).

### Next

The transcript's words are final. What it still does not say is how a finished system line gets a speaker label — Chapter 14 shows how.
