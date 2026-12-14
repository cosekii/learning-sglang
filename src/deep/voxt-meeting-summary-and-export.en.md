## Step 1 · After the meeting: the chain

> **In one line:** The labeled transcript is stored but can still mishear a name and has no summary yet; when the final pass ends with the auto switch on, correct and summarize run by themselves in that order, while ask and export wait for a click — and a failed correction still leads to a summary on the recognised text.

### On the stage

- The top panel is **the stored transcript**. It is a new constructed Thursday-plan meeting — constructed meaning invented for this chapter, not recorded from a real meeting — not Ch. 14's budget example: five lines, each with a time and a speaker tag — `Me` (grey, you on the mic) and `Speaker 1` (amber, the other side). A line under the rows says it can still mishear a name and has no title or summary yet, which is why the two jobs run.
- Two boxes appear one at a time, with no click: **CORRECT · runs by itself** (fixes misheard words) and **SUMMARIZE · runs by itself** (writes a title and to-dos).
- Two more appear below, only when you click: **ASK** (questions about the meeting) and **EXPORT** (clipboard or file); on phones they share one line, `ASK · EXPORT · only when you click`.
- The chain line: `transcript → correct → summary · runs by itself (no click)`, and the boundary: a failed correction still leads to a summary — it reads the recognised text. Phones omit this boundary line to keep the stage on one screen.
- Two lines: the chain starts after the final pass only if the auto-summary switch is on; the chapter map — the chain (1), correct (2), overlap (3), summarize (4–6), ask (7), export (8), the evidence question (9). Phones omit the chapter map; the reason, the correct and summarize boxes and the trigger stay.

### The chain, in code

When the final pass finishes and `NoAutoSummary` is off, `runFinalize` launches `correctAndSummarize` in the background (`manager_finalize.go:53-99`). That helper corrects the transcript first and summarizes second (`manager_finalize.go:121-133`). Each step only logs a warning on failure: a correction that fails leaves the summary to run on the text as recognised — the same per-part fallback dictation uses (behavior.md 5.31a, Ch. 6). The switch is a meeting setting (`settings/meeting.go:14`); both jobs can also be re-run by hand from the meeting page (`meeting_link.go:247`, `meetings_detail_controller.go:214`).

A **track** is one audio source's recording: the microphone and the system audio are recorded as two tracks. **Speculative overlap** means correcting the first track while the second track is still transcribing (`manager_finalize.go:63-75`, `correct_overlap.go`). Step 3 draws it: the mic track's finished batches run under the system track's transcription and are reused by the correction that follows.

### Next

Correction first: Step 2 shows how the lines reach the language model, and what happens to a line the answer skips.

## Step 2 · Correct: in batches

> **In one line:** The lines go to the language model as a JSON list, up to 250 lines or 20,000 runes a request (one longer line goes alone); a line the answer skips keeps its recognised text, and only words ever change.

### On the stage

- **The stored transcript** (constructed): five lines, line 1 with the mishearing `can Preeya join Thursday`.
- **One batch holds** up to 250 lines and 20,000 runes: the stage's `LINES` row reads `5 ≤ 250`, and its `RUNES` row reads `24 + 28 + 21 + 12 + 21 = 106 ≤ 20,000`, so one request. A single line longer than 20,000 runes goes alone in one over-cap request, because `correctionBatches` only splits when the batch is non-empty.
- **The request · one list** (JSON): `[{"i":1,"text":"can Preeya join Thursday"}, …]`, with the dictionary riding along (Ch. 8): Preeya → Priya.
- **The answer → stored**: line 1 comes back as `can Priya join Thursday` (fixed); the top panel is labelled `STORED · BEFORE CORRECTION` and stays as recognised, the answer box is labelled `AFTER CORRECTION → STORED`, so the one changed word is visible on both sides; line 4 is missing from the answer and stays as recognised; times, speakers and order never change — only words.
- One boundary line: a failed batch keeps its lines; the rest land in one save (Ch. 6's per-part fallback).

### Formula

$$
\begin{aligned}
\text{batches} &= \text{split at } 250 \text{ lines}\\
&\quad \text{or } 20{,}000 \text{ runes,}\\
&\quad \text{whichever comes first}
\end{aligned}
$$

<div style="overflow-x:auto">

| Symbol | What it is | Size | From |
|---|---|---|---|
| 250 lines | the most lines a batch carries before it splits | 250 | `correct.go:31-34` (`correctBatchLines`) |
| 20,000 runes | the most text a batch carries before it splits; a single longer line goes alone | 20,000 | `correct.go:31-34` (`correctBatchRunes`) |
| 106 runes | the five lines' text, labels excluded | 24 + 28 + 21 + 12 + 21 | counted on the stage's lines, as `correctionBatches` counts |

</div>

A rune is one character; a space or a punctuation mark is one rune too. The stage says this beside the batch limit, since this is where `runes` first appears.

### The numbers on the stage

<div style="overflow-x:auto">

| Quantity | Arithmetic | Result |
|---|---|---|
| lines in the batch | the five stored lines | 5 ≤ 250 ✓ |
| runes in the batch | 24 + 28 + 21 + 12 + 21 | 106 ≤ 20,000 ✓ |
| requests for this meeting | one batch | 1 |

</div>

### Code constants · not measured model limits

The five caps in this chapter are app-set caps: sizes chosen in the app's code, not measured from the model. None is read from the model — not its context window, not a timeout, not a price. Only the first two are on this step's stage; the other three are shown on their own steps (4, 5 and 7) and named here so the whole set is in one place.

<div style="overflow-x:auto">

| Constant | What one request or window holds | Its job | From |
|---|---|---|---|
| `correctBatchLines` | 250 lines | the most lines a batch carries before it splits | `correct.go:31-34` |
| `correctBatchRunes` | 20,000 runes | the most text a batch carries before it splits; a single longer line goes alone | `correct.go:31-34` |
| `summaryWindowMax` | 12,000 runes | one summary window (Step 4) | `summary.go:15-17` |
| intermediate answer | 4,000 runes | each window answer is trimmed here before the next summary round (Step 5) | `summary.go` `GenerateSummary` |
| `FollowUpWindowMax` | 6,000 runes | one follow-up window, and the joined context of the top three (Step 7) | `followup.go:11-14` |

</div>

A following line starts a new batch when the current batch already holds 250 lines, or when adding it would pass 20,000 runes (`correct.go:131-153`). Because `correctionBatches` splits only when the batch is non-empty (`len(cur) > 0`), a first line longer than 20,000 runes is appended and sent alone in one over-cap request; the cap bounds a batch's text only when it has room to split. The code's own reason is round trips, not a model window: "every extra request is another full round trip of queueing on the language model" (`correct.go:27-34`). So read 250 and 20,000 as this app's batch size; 12,000 (Step 4), 4,000 (Step 5) and 6,000 (Step 7) are the same kind of app-set size, not the model's context, a time limit or a cost.

### What lands and what stays

`CorrectTranscript` walks the batches; the answer is a JSON array of `{"i", "text"}` pairs, parsed between its first `[` and last `]`, and a pair whose `i` was not asked or whose text is empty corrects nothing (`correct.go:160-183`). A line the answer leaves out stays as recognised; a batch whose request fails keeps all its lines, and the other batches still land — in one atomic `UpdateSegmentTexts` save, so a failed save lands nothing (`correct.go:60-105`). Times, speakers and order are not part of the request at all. The system prompt carries the rules (fix mishearings, drop stutters, change nothing else), the speech context, the dictionary terms that match this text and the dictionary notes (`correct.go:36-58`, `138-158`) — Ch. 8's `Preeya = Priya` pair is how the stage's fix is spelled right.

### Next

The corrected transcript is stored. Step 3 shows how one track's correction can run while the other track still transcribes.

### Public meeting-proofreading evidence

Proofreading once waited for the meeting to end, and each recognition chunk was its own request; each entry keeps its PR and status. The chain reduces requests, overlaps recognition with proofreading and bounds reasoning; its numbers apply only to the meeting samples and measurement heads they were taken on.

- [PR #4539](https://github.com/sgl-project/sglang-omni/pull/4539) (closed, not merged): proofread a whole meeting in one language-model request when it fits.
- [PR #4541](https://github.com/sgl-project/sglang-omni/pull/4541) (closed, not merged): send up to a minute of continuous speech per meeting recognition request.
- [PR #4640](https://github.com/sgl-project/sglang-omni/pull/4640) (closed, not merged): proofread the meeting while the system track still transcribes.
- [PR #4644](https://github.com/sgl-project/sglang-omni/pull/4644) (open): proofread system tracks between MTD chunks.
- [PR #4645](https://github.com/sgl-project/sglang-omni/pull/4645) (closed, not merged): bound the reasoning of meeting proofreading requests.
- [PR #4573](https://github.com/sgl-project/sglang-omni/pull/4573) (open): keeps the meeting tail wait, voiceless-piece skipping and detector scheduling; it has not been converted into a user-latency gain.
- The closed-unmerged entries are kept as unlanded branches, not current paths; the open ones are not shipped results.

## Step 3 · Correct: overlap with the other track

> **In one line:** The mic track finishes transcribing first, so its correction runs while the system track still transcribes; at the final pass a 250-line mic batch is reused and a 1-line system batch is asked again.

### On the stage

- **A new constructed example**: 250 short mic lines on track 1 and 1 system line on track 2. It is separate from Step 2's five-line meeting; these numbers are constructed to cross the 250-line batch boundary.
- **Two tracks**: the microphone and the system audio are each one **track**, one audio source's recording. That is the plain meaning the stage uses; a track is not a speaker and not a whole meeting.
- **Speculative overlap** is correcting track 1 while track 2 still transcribes. It runs only when more than one track has to be finalized and a remote language model is configured.
- Track 1 (**mic**, 250 lines) finishes first. Its lines fill one correction batch; the next line starts a new batch because the current one already holds 250 (`correctionBatches`, `len(cur) == correctBatchLines`). That batch starts while track 2 still shows `transcribing`. One request is in flight at a time (`reqMu`), so a second batch would wait for the first.
- The finished batch is kept in a map from recognised line text to corrected text. Echo dropping only removes whole mic lines and never rewrites a line, so a line that survives keeps its speculative fix; a dropped line's fix is dropped with it.
- When track 2 is done, the final correction makes `[250 mic]` and `[1 system]`. `speculativelyCorrected` returns true only when every line of a batch is in that map; the 250 mic lines are, so that batch is reused and not asked again. The system line is not in the mic-only map, so `[1 system]` is asked. A batch that failed during the overlap is also asked again here.
- Then the summary re-reads the stored transcript, corrected where the correction landed and recognised where it failed — the same store read Step 4 shows.
- A language model served on this Mac does not overlap: it shares the GPU and memory with recognition. The stage says so in a footnote.

### The numbers on the stage

<div style="overflow-x:auto">

| Quantity | Value | Where it comes from |
|---|---|---|
| mic lines | 250 | new constructed example |
| system lines | 1 | new constructed example |
| early batch | `[250 mic]` | `correctionBatches`; the system line starts a new batch because the mic batch already holds 250 |
| reused | 250 mic lines | `speculativelyCorrected` is true for that batch |
| asked again | 1 system line | the mic-only map has no system line |

</div>

### The overlap, in code

`runFinalize` arms the overlap before the final pass (`manager_finalize.go:60-75`). `startCorrectOverlap` returns nil when there is no language model, or when the model is local (`correct_overlap.go` `startCorrectOverlap`). `speculate` takes the first track's final segments and runs `correctionBatches` on them in the background; that splitter starts a new batch when the current one already holds 250 lines. `correctBatch` holds `reqMu` so only one request is out at a time; two batches never race for the same language model. A batch whose request fails is skipped. `take` waits for the background work and returns the corrected text keyed by recognised line text. After echo dropping, `CorrectTranscript` runs `correctionBatches` over every stored line; the store keeps the mic track first, so the example gives `[250 mic]` then `[1 system]`. It checks `speculativelyCorrected` per batch; a fully covered batch is reused, and any other batch is sent again (`correct.go` `CorrectTranscript`, `speculativelyCorrected`). `dropCorrectOverlap` cancels and clears the overlap when the final pass fails, so a later correction asks afresh (`manager_finalize.go` `dropCorrectOverlap`).

### Not a measured speedup

The release 2.1.4 changelog lists "Meetings are proofread sooner" and the code is in `correct_overlap.go` at this chapter's pin, so the stage draws that shipped path. Two related proposals stay outside the picture: **#4640** (closed, not merged) and **#4644** (open). Neither is drawn, and the stage reports no measured speedup — only that the work that would otherwise wait for the second track now runs beside it.

### Next

The corrected transcript is stored. Step 4 shows what the summary reads — and what it reads when correction failed.

## Step 4 · Summarize: read in windows

> **In one line:** The summary re-reads the stored transcript — corrected text if correction landed, recognised text if it failed — in windows of 12,000 runes, so a short meeting is one window and a long one is many.

### On the stage

- **The summary re-reads the store**: the transcript as `Speaker：text` record lines — `Me：can Priya join Thursday`, `Speaker 1：she reviews the budget first`, and three more.
- `26 + 38 + 31 + 15 + 31 + 4 line breaks = 145 ≤ 12,000 runes → 1 window`: the sum is the five record lines' characters plus the four line breaks between them, so the 145 is checkable on the stage.
- **A window** is one chunk the app sends at a time, set to 12,000 runes. The same call at full length (constructed, about three hours) is `100,000 runes`; one bar draws it, then splits into `⌈100,000 / 12,000⌉ = 9` window boxes. This constructed input's cuts land at the 12,000-rune cap; `SummaryWindows` also cuts at sentence boundaries, so arbitrary text may not give exactly 9.

### Formula

$$
\left\lceil \frac{100{,}000}{12{,}000} \right\rceil = 9 \text{ windows, for this constructed input whose cuts land at the cap}
$$

<div style="overflow-x:auto">

| Symbol | What it is | Size | From |
|---|---|---|---|
| 12,000 runes | one summary window | 12,000 | `summary.go:15-17` (`summaryWindowMax`) |
| 145 runes | the five record lines plus their line breaks | 26 + 38 + 31 + 15 + 31 + 4 | counted on the stage's lines |
| 100,000 runes | the constructed full-length call | 100,000 | invented for this stage |

</div>

### The numbers on the stage

<div style="overflow-x:auto">

| Quantity | Arithmetic | Result |
|---|---|---|
| windows for the five-line meeting | 145 ≤ 12,000 | 1 |
| windows for the full-length call | ⌈100,000 / 12,000⌉ | 9 |

</div>

### The re-read, in code

`GenerateMeetingSummary` loads the meeting and its segments from the store *after* correction, so it sees whatever text is stored — corrected when correction landed, recognised when it failed (`manager_summary.go:23-31`). The record is one `Speaker：text` line per segment with a fullwidth colon (`summary.go:111-125`); labels come from `SpeakerLabel`: `me` is Me, `s1` is Speaker 1 or the name the user gave it (`summary.go:96-109`). A transcript is read in windows of `summaryWindowMax = 12,000` runes (`summary.go:15-17`). It is a code constant, not the model's context, a timeout or a cost — see Step 2's constants table.

### Not expanded in this deep dive

What the answer holds, how each answer is capped and regrouped, and which language it is written in are Steps 5 and 6.

### Next

Nine windows still have to become one answer. Step 5 shows how the window answers are summarized again.

## Step 5 · Summarize: summarize again

> **In one line:** Each window answer is cut to 4,000 runes, and the answers are summarized again until one remains; `groupSummaryUnits` puts two line-break runes between units, so three cap-length answers do not fit one 12,000-rune window — the stage uses 3,998-rune answers to show 9 → 3 → 1.

### On the stage

- Nine window answers of `3,998` runes each appear.
- Three answers plus the two line breaks between them are `3 × 3,998 + 2 × 2 = 11,998 ≤ 12,000`, so three answers fit one group. The count reads `9 → 3 → 1`.
- The cap case is different: three answers of the full `4,000` are `3 × 4,000 + 2 × 2 = 12,004 > 12,000`, so a cap-length run regroups `9 → 5 → 3 → 2 → 1`.

### Formula

$$
\begin{aligned}
\text{constructed (3,998):}\quad &3 \times 3{,}998 + 2 \times 2 = 11{,}998 \le 12{,}000 \;\to\; 9 \to 3 \to 1\\
\text{cap case (4,000):}\quad &3 \times 4{,}000 + 2 \times 2 = 12{,}004 > 12{,}000 \;\to\; 9 \to 5 \to 3 \to 2 \to 1
\end{aligned}
$$

<div style="overflow-x:auto">

| Symbol | What it is | Size | From |
|---|---|---|---|
| 4,000 runes | the cap on each intermediate answer | 4,000 | `summary.go` (`GenerateSummary`) |
| 2 line-break runes | the separator `groupSummaryUnits` puts between units | 2 | `summary.go` (`groupSummaryUnits`) |
| 3,998 runes | the constructed answer size that lets three fit | 3,998 | invented for this stage |
| 9 → 3 → 1 | constructed answers regrouped until one | 9, 3, 1 | `summary.go:15-17` plus the separator |
| 9 → 5 → 3 → 2 → 1 | cap-length answers regrouped until one | 9, 5, 3, 2, 1 | `summary.go:15-17` plus the separator |

</div>

### The numbers on the stage

<div style="overflow-x:auto">

| Quantity | Arithmetic | Result |
|---|---|---|
| constructed group | 3 × 3,998 + 2 × 2 = 11,998 ≤ 12,000 | 3 |
| constructed second round | 3 answers of 3,998 → one group | 1 |
| cap-case group | 3 × 4,000 + 2 × 2 = 12,004 > 12,000 | 2 per group, so 9 → 5 → 3 → 2 → 1 |

</div>

### The recursion, in code

A transcript longer than one window is summarised hierarchically: each window's answer is trimmed to 4,000 runes and the answers are grouped and summarised again until one remains (`summary.go:15-17`, `GenerateSummary`). `groupSummaryUnits` joins units with two newline runes, so the grouping is by the joined rune count, not by the number of answers. The 4,000 trim is a code constant in `GenerateSummary`, not the model's context, a timeout or a cost — see Step 2's constants table.

### Next

The one remaining answer is a JSON object. Step 6 shows its fields.

## Step 6 · Summarize: the answer

> **In one line:** The final answer is one JSON object with two top-level keys — `transcript_summary` (holding `title` and `content`) and `todo_list`; the row stores the title in its own column and the rest as one summary JSON object with the keys `title`, `body`, `todos` and `generated_at`, in your main language.

### On the stage

- **The answer · one valid JSON object**: the empty `{ }` fills in — first `"transcript_summary": {`, then its leaves `"title": "Thursday plan"` and `"content": "Priya joins; budget first…"`, then `"todo_list": ["send the file Friday"]` and the closing `}`. The final object is valid JSON.
- The answer has **2 top-level keys** (`transcript_summary`, `todo_list`) and **3 leaf values** (`title`, `content`, the one to-do). That is the model's answer, not yet the stored form.
- **Saved on the meeting row · title column + summary column**: the answer becomes two stored things. The title lands in `meetings.title`, its own column; one `meetings.summary` column holds one JSON object with the keys `title`, `body`, `todos` and `generated_at` (the stage names these keys). The title is stored in the column and repeated inside the summary; `content` becomes `body`, `todo_list` becomes `todos`, and the save time becomes `generated_at`. The summary is written in your main language.

### Formula

$$
\text{one answer} = \{\,\text{transcript\_summary}: \{\text{title},\ \text{content}\},\ \text{todo\_list}\,\}
$$

<div style="overflow-x:auto">

| Key | What it holds | From |
|---|---|---|
| transcript_summary | a nested object with `title` and `content` | `summary.go:20-90` |
| todo_list | the to-dos it found | `summary.go:20-90` |

</div>

### The numbers on the stage

<div style="overflow-x:auto">

| Quantity | Value |
|---|---|
| top-level keys in the answer | 2 (`transcript_summary`, `todo_list`) |
| leaf values | 3 (`title`, `content`, one to-do) |
| meeting rows written | 1 |

</div>

### The answer, in code

`DefaultSummaryPrompt` asks for one JSON object with two top-level keys, `transcript_summary` and `todo_list`, where `transcript_summary` nests `title` and `content` (`summary.go:20-90`). `GenerateMeetingSummary` then writes the answer back as `mt.Title = sum.Title` and `mt.Summary = sum.EncodeJSON()` (`manager_summary.go:55-66`). `EncodeJSON` marshals an object with the keys `title`, `body`, `todos` and `generated_at`, so the stored summary repeats the title and turns `content` into `body`, `todo_list` into `todos`, and the save time into `generated_at` (`summary.go:92-109`; `store.go:320-326`). Everything is written in the user's main language, or the transcript's majority language when that is unset (`manager_summary.go:84-92`, `summary.go:148-152`).

### Next

The summary is one compressed reading of the transcript. Step 7 shows what a question about the meeting reads.

## Step 7 · Ask: picking windows

> **In one line:** Three ways pick the windows: all of them when the transcript fits, the first and last for a whole-meeting question, otherwise the top three by how often the question's words appear (a tie goes to the earlier window), joined under 6,000 runes; the transcript outranks the summary.

### On the stage

- **PICK WINDOWS · three rules**: ① fits (≤ 3 windows, ≤ 6,000 runes) → all · ② whole meeting → first + last · ③ else → score, tie → earlier, top 3. This fixture takes ③.
- A **pre-windowed fixture** (constructed): six windows, and each window is exactly one displayed line. This fixture shows ranking and joining only; how `SummaryWindows` cuts a raw transcript into 6,000-rune chunks (`summary.go:15-17`) is not exercised here.
- **The question** `who will send the file?` splits into its words of two or more letters: who · will · send · the · file. The first question has no earlier Q&A; later questions carry the stored chat.
- The scores appear **one window at a time**: w1 `0`, then w2 `2`, w3 `4`, w4 `1`, w5 `4`, w6 `3`.
- Then the top windows fill **one at a time**: w3 at `4`; w5 also scores `4` but the earlier w3 wins; w6 at `3` makes the top three w3 · w5 · w6.
- **A CJK (Chinese, Japanese, Korean) question** also contributes its two-character runs: 发送文件 becomes the whole word plus 发送 · 送文 · 文件, so a window holding it once scores `1 + 1 + 1 + 1 = 4`.
- **The budget** joins the three in order: w3 is 35 runes, + 2 and w5 26 gives 63, + 2 and w6 25 gives 90, so `35 + 26 + 25 + 2 + 2 = 90`, under 6,000. Each `+ 2` is the blank line between two windows that the join adds: `strings.Join(parts, "\n\n")`, two newline runes. A rune is one character, so a space or a punctuation mark also counts as one; the three window texts are 35, 26 and 25 runes.
- **The request carries** the question, the earlier Q&A (none on the first question), the summary and w3 · w5 · w6; the transcript outranks the summary, and the answer "Speaker 1, on Friday" is read from w3.
- A whole-meeting question ("overall", "总结", …) skips scoring and takes the first and last window; if the transcript does not mention the answer, the model says so.

### Formula

$$
\begin{aligned}
\mathrm{score}(w) &= \sum_{t \in \text{terms}} \mathrm{count}(t \text{ in } \mathrm{lower}(w))\\
\text{rank} &= \text{score high→low, tie } \to \text{ earlier window}\\
\text{context} &= \text{top } \min(3,n) \text{ windows, joined} \le 6{,}000
\end{aligned}
$$

<div style="overflow-x:auto">

| Symbol | What it is | Size | From |
|---|---|---|---|
| 6,000 runes | one follow-up window, and the whole context budget | 6,000 | `followup.go:11-14` (`FollowUpWindowMax`) |
| 3 | the most windows one question carries | 3 | `followup.go:12-13` (`followUpMaxWindows`) |
| terms | every word of two letters or more, plus CJK bigrams | who · will · send · the · file | `followup.go:178-208` (`followUpSearchTerms`) |

</div>

### The numbers on the stage

<div style="overflow-x:auto">

| Window | The line (the whole window) | Length | Words it contains | Score |
|---|---|---|---|---|
| w1 | calm opening, no questions | 26 | — | 0 |
| w2 | Priya will review the budget | 28 | will, the | 2 |
| w3 | Speaker 1 will send the file Friday | 35 | will, send, the, file | 4 |
| w4 | the budget goes out today | 25 | the | 1 |
| w5 | the file: will you send it | 26 | will, send, the, file | 4 |
| w6 | send the plan to the team | 25 | send, the ×2 | 3 |
| top three | w3, w5, w6 | — | w3 before w5: 4 = 4, earlier wins | 4, 4, 3 |
| join order | w3 35 → (+2 + 26) 63 → (+2 + 25) 90 | — | 35 + 26 + 25 + 2 + 2 | 90 ≤ 6,000 |

</div>

### The picking, in code

`RelevantFollowUpContext` takes the transcript, cuts it into 6,000-rune windows with `SummaryWindows` (`followup.go:85`), and returns them whole if there are three or fewer and they fit 6,000 runes (`followup.go:90-92`). Otherwise the question becomes terms — every word of two letters or more, plus CJK bigrams (`followup.go:178-208`) — and a whole-meeting question ("overall", "entire", "总结", …) takes the first and last window instead (`followup.go:94-97`, `210-226`). Each window is scored by summing `strings.Count` of each term over the lower-cased text (`followup.go:98-106`); because it is a substring count, "the" also matches inside "then", which the fixture lines avoid. Windows are sorted score-high-to-low, and an equal score keeps the earlier window first (`followup.go:107-120`); the top three are selected (`followup.go:121-128`). An empty transcript returns nothing, and a question with no usable words falls back to the first and last window, the same as a whole-meeting question (`followup.go:86-97`). `joinFollowUpSelectedWindows` re-sorts the same way and adds windows in order while the joined text stays within 6,000 runes (`followup.go:132-176`).

**Derived · not drawn (the over-budget path):** if the middle window in the fixture were a full 6,000 runes instead of w5's 26, the join would take w3 (35), then find 35 + 2 + 6,000 > 6,000, so it would append the 6,000-rune window's first `6,000 − 35 − 2 = 5,963` runes and stop; w6 would get no room. The stage fixture never overflows, so it only shows the fitting path.

The system prompt names the transcript the primary source and the summary and chat only compressed context, and asks the model to say when the transcript does not answer (`followup.go:22-38`); the question and answer are appended to the meeting's stored chat (`manager_followup.go:38-63`). On the first question `ParseChatMessages` returns no history, so only the question is appended after the system message; later questions replay the stored chat (`followup.go:255-266`). The chapter pins `a6e2fc6d…`; the 6,000 cap and the join count runes at that revision, and every number on the stage follows it. `FollowUpWindowMax` sets both the single window and the joined budget from one code constant, not the model's context, a timeout or a cost — see Step 2's constants table.

### Next

Everything so far stays inside the app. Step 8 takes the transcript out: copy and export.


## Step 8 · Export: txt or Markdown

> **In one line:** Copy puts the plain-text version on the clipboard; Save… writes a .txt or .md file through a file dialog — both from the same stored lines.

### On the stage

- **The stored lines · two buttons**: `00:05 · Me · can Priya join Thursday`, `00:40 · Speaker 1 · she reviews the budget first · +3 more`, with **Copy** and **Save…**.
- **Copy → the clipboard · plain text**: `00:05 Me can Priya join Thursday`, `00:40 Speaker 1 she reviews the budget first`, `01:10 Speaker 1 then we send the file` — time · name · text, one line each.
- **Save… → a file dialog writes** `Thursday plan.txt`.
- **The .md variant**: `# Thursday plan`, then `**00:05** Me can Priya join Thursday`.
- **A constructed translation** rides right after its line: the txt export writes `-> Priya 周四能来吗` on the next line, the md export writes `> Priya 周四能来吗` on the next line.
- One line: labels — `me → Me`, `s1 → Speaker 1`; the same stored translation takes the `-> ` (txt) or `> ` (md) line.

### Formula

$$
\begin{aligned}
\text{txt line} &= \texttt{mm:ss}\ \text{Name}\ \text{text}\\
\text{md line} &= \texttt{**mm:ss**}\ \text{Name}\ \text{text}
\end{aligned}
$$

<div style="overflow-x:auto">

| Symbol | What it is | Size | From |
|---|---|---|---|
| `mm:ss` | the line's start, rounded to the second; hours appear past 1 h | 00:05 | `export.go:62-75` (`formatExportTime`) |
| Name | the stored speaker as a label | Me, Speaker 1 | `summary.go:96-109` (`SpeakerLabel`) |
| `-> ` / `> ` | where a translated line rides | per line | `export.go:44-52`, `33-42` |

</div>

### The two buttons, in code

Copy builds the plain-text export from the stored segments and writes it to the clipboard (`meetings_detail_controller.go:246-254`, `export.go:17-31`). Save… builds the same lines as `.txt` or the Markdown variant as `.md`, names the file from the meeting's title with `/` and `:` replaced, and writes it where the file dialog says (`meetings_detail_controller.go:256-289`, `export.go:33-42`). A segment with a non-empty stored translation gets one extra line right after it — `-> ` in txt, `> ` in md (`export.go:33-52`); the stage's Chinese translation is constructed and no model or export was run. Empty lines are skipped in both formats (`export.go:17-52`). The export reads the same stored rows the summary read — corrected text when correction landed — and labels each line from its stored speaker (`summary.go:96-109`).

### Next

Four jobs, one stored meeting. Step 9 lines them up: what each reads, what each writes.

## Step 9 · One meeting row, four jobs

> **In one line:** Correct, summarize, ask and export all read the same meeting row; the chain is done — which of these claims have tests or evaluation evidence?

### On the stage

- Four rows appear one at a time:
  - **correct** — reads: stored lines + your dictionary; writes: rewrites words only — times, speakers, order stay.
  - **summarize** — reads: the stored transcript, corrected or not; writes: the title in its own title column and one summary JSON holding the title, body and to-dos.
  - **ask** — reads: picked windows + summary + earlier Q&A; writes: appends the answer to the chat.
  - **export** — reads: the stored lines and the title column (for the file name); writes: the clipboard or a file.
- The closing question: the chain is done — which of these claims have tests or evaluation evidence?

### The map, in code

Every job in this chapter starts from the same place: `Store.Meeting`, the stored row and its segments (`correct.go:60-66`, `manager_summary.go:23-31`, `manager_followup.go:16-24`, `meetings_detail_controller.go:246-289`). Correction writes segment texts back (`correct.go:99-105`), the summary writes the title and summary columns (`manager_summary.go:55-66`), a follow-up appends to the chat column (`manager_followup.go:52-63`), and export writes nothing — it reads. Three of the four jobs call the language model; export is the only one that cannot fail for lack of one.

### Next

Chapter 16 puts a magnifying glass on the whole book: which claims carry code tests, sample evaluations or real-device checks, and what stays unproven.
