## Step 1 · After the meeting: the chain

> **In one line:** The labeled transcript is stored; with the auto switch on, correct and summarize run by themselves in that order, while ask and export wait for a click — and a failed correction still leads to a summary on the recognised text.

### On the stage

- The top panel is **the stored transcript**. It is a new constructed Thursday-plan meeting, not Ch. 14's budget example: five lines, each with a time and a speaker tag — `Me` (grey, you on the mic) and `Speaker 1` (amber, the other side).
- Two boxes appear one at a time: **CORRECT · runs by itself** (fixes misheard words) and **SUMMARIZE · runs by itself** (writes a title and to-dos).
- Two more appear below, marked **you click**: **ASK** (questions about the meeting) and **EXPORT** (clipboard or file).
- The chain line: `transcript → correct → summary · runs by itself`, and the boundary: a failed correction still leads to a summary — it reads the recognised text.
- Two lines: a switch in settings turns the auto chain off; the chapter map — the chain (1), correct (2), summarize (3), ask (4), export (5), the evidence question (6).

### The chain, in code

When the final pass finishes and `NoAutoSummary` is off, `runFinalize` launches `correctAndSummarize` in the background (`manager_finalize.go:53-99`). That helper corrects the transcript first and summarizes second (`manager_finalize.go:121-133`). Each step only logs a warning on failure: a correction that fails leaves the summary to run on the text as recognised — the same per-part fallback dictation uses (behavior.md 5.31a, Ch. 6). The switch is a meeting setting (`settings/meeting.go:14`); both jobs can also be re-run by hand from the meeting page (`meeting_link.go:247`, `meetings_detail_controller.go:214`).

Not expanded in this deep dive: the speculative overlap that corrects the first track while the second track is still transcribing (`manager_finalize.go:63-75`, `correct_overlap.go`). Its finished batches are reused by the correction in Step 2; it changes no outcome this chapter shows.

### Next

Correction first: Step 2 shows how the lines reach the language model, and what happens to a line the answer skips.

## Step 2 · Correct: in batches

> **In one line:** The lines go to the language model as a JSON list, at most 250 lines or 20,000 runes a request; a line the answer skips keeps its recognised text, and only words ever change.

### On the stage

- **The stored transcript** (constructed): five lines, line 1 with the mishearing `can Preeya join Thursday`.
- **One batch holds** at most 250 lines and 20,000 runes: `5 ≤ 250 lines · 106 ≤ 20,000 runes → 1 request`.
- **The request · one JSON list**: `[{"i":1,"text":"can Preeya join Thursday"}, …]`, with the dictionary riding along (Ch. 8): Preeya → Priya.
- **The answer → stored**: line 1 comes back as `can Priya join Thursday` (fixed), and the stored line 1 on the panel switches to the corrected text in green; line 4 is missing from the answer and stays as recognised; times, speakers and order never change — only words.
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
| 250 lines | the most lines one correction request carries | 250 | `correct.go:31-34` (`correctBatchLines`) |
| 20,000 runes | the most text one request carries | 20,000 | `correct.go:31-34` (`correctBatchRunes`) |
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

### What lands and what stays

`CorrectTranscript` walks the batches; the answer is a JSON array of `{"i", "text"}` pairs, parsed between its first `[` and last `]`, and a pair whose `i` was not asked or whose text is empty corrects nothing (`correct.go:160-183`). A line the answer leaves out stays as recognised; a batch whose request fails keeps all its lines, and the other batches still land — in one atomic `UpdateSegmentTexts` save, so a failed save lands nothing (`correct.go:60-105`). Times, speakers and order are not part of the request at all. The system prompt carries the rules (fix mishearings, drop stutters, change nothing else), the speech context, the dictionary terms that match this text and the dictionary notes (`correct.go:36-58`, `138-158`) — Ch. 8's `Preeya = Priya` pair is how the stage's fix is spelled right.

### Next

The corrected transcript is stored. Step 3 shows what the summary reads — and what it reads when correction failed.

### Public meeting-proofreading evidence

Proofreading once waited for the meeting to end, and each recognition chunk was its own request; each entry keeps its PR and status. The chain reduces requests, overlaps recognition with proofreading and bounds reasoning; its numbers apply only to the meeting samples and measurement heads they were taken on.

- [PR #4539](https://github.com/sgl-project/sglang-omni/pull/4539) (closed, not merged): proofread a whole meeting in one language-model request when it fits.
- [PR #4541](https://github.com/sgl-project/sglang-omni/pull/4541) (closed, not merged): send up to a minute of continuous speech per meeting recognition request.
- [PR #4640](https://github.com/sgl-project/sglang-omni/pull/4640) (closed, not merged): proofread the meeting while the system track still transcribes.
- [PR #4644](https://github.com/sgl-project/sglang-omni/pull/4644) (open): proofread system tracks between MTD chunks.
- [PR #4645](https://github.com/sgl-project/sglang-omni/pull/4645) (closed, not merged): bound the reasoning of meeting proofreading requests.
- [PR #4573](https://github.com/sgl-project/sglang-omni/pull/4573) (open): keeps the meeting tail wait, voiceless-piece skipping and detector scheduling; it has not been converted into a user-latency gain.
- The closed-unmerged entries are kept as unlanded branches, not current paths; the open ones are not shipped results.

## Step 3 · Summarize: read in windows

> **In one line:** The summary re-reads the stored transcript — corrected text if correction landed, recognised text if it failed — in windows of 12,000 runes, so a short meeting is one window and a long one is many.

### On the stage

- **The summary re-reads the store**: the transcript as `Speaker：text` record lines — `Me：can Priya join Thursday`, `Speaker 1：she reviews the budget first`, and three more.
- `26 + 38 + 31 + 15 + 31 + 4 line breaks = 145 ≤ 12,000 runes → 1 window`: the sum is the five record lines' characters plus the four line breaks between them, so the 145 is checkable on the stage.
- **A window** is one chunk the model reads at a time. The same call at full length (constructed, about three hours) is `100,000 runes`; one bar draws it, then splits into `⌈100,000 / 12,000⌉ = 9` window boxes.

### Formula

$$
\left\lceil \frac{100{,}000}{12{,}000} \right\rceil = 9 \text{ windows}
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

`GenerateMeetingSummary` loads the meeting and its segments from the store *after* correction, so it sees whatever text is stored — corrected when correction landed, recognised when it failed (`manager_summary.go:23-31`). The record is one `Speaker：text` line per segment with a fullwidth colon (`summary.go:111-125`); labels come from `SpeakerLabel`: `me` is Me, `s1` is Speaker 1 or the name the user gave it (`summary.go:96-109`). A transcript is read in windows of `summaryWindowMax = 12,000` runes (`summary.go:15-17`).

### Not expanded in this deep dive

What the answer holds, how each answer is capped and regrouped, and which language it is written in are Steps 4 and 5.

### Next

Nine windows still have to become one answer. Step 4 shows how the window answers are summarized again.

## Step 4 · Summarize: summarize again

> **In one line:** Each window answer is cut to 4,000 runes, and the answers are summarized again until one remains: 9 answers become 3, then 1.

### On the stage

- Nine short window answers appear, each at most `4,000` runes.
- They merge into three, then into one: the count reads `9 → 3 → 1`. The one that remains is still at most 4,000 runes.

### Formula

$$
9 \text{ answers} \times 4{,}000 \le 36{,}000 \;\to\; \left\lceil \tfrac{36{,}000}{12{,}000} \right\rceil = 3 \;\to\; 1
$$

<div style="overflow-x:auto">

| Symbol | What it is | Size | From |
|---|---|---|---|
| 4,000 runes | the cap on each intermediate answer | 4,000 | `summary.go` (`GenerateSummary`) |
| 9 → 3 → 1 | answers regrouped by summarizing, each round capped, until one | 9, 3, 1 | constructed from `summary.go:15-17` |

</div>

### The numbers on the stage

<div style="overflow-x:auto">

| Quantity | Arithmetic | Result |
|---|---|---|
| second round | 9 answers ≤ 4,000 runes each, grouped at 12,000 | 3 |
| third round | 3 answers ≤ 4,000 runes, one group | 1 |

</div>

### The recursion, in code

A transcript longer than one window is summarised hierarchically: each window's answer is trimmed to 4,000 runes and the answers are grouped and summarised again until one remains (`summary.go:15-17`, `GenerateSummary`).

### Next

The one remaining answer is a JSON object. Step 5 shows its fields.

## Step 5 · Summarize: the answer

> **In one line:** The final answer is one JSON object — a title, a body and a to-do list — written on the meeting row in your main language.

### On the stage

- **The answer · one JSON object**: the empty `{ }` fills in field by field — `title · "Thursday plan"`, `content · "Priya joins Thursday; budget first, then the file…"`, `todo_list · ["Speaker 1 sends the file Friday"]`.
- It is stored on the meeting row as title + summary. The summary is written in your main language.

### Formula

$$
\text{one answer} = \{\text{title},\ \text{content},\ \text{todo\_list}\}
$$

<div style="overflow-x:auto">

| Field | What it holds | From |
|---|---|---|
| title | a short name for the meeting | `summary.go:20-90` |
| content | the body summary | `summary.go:20-90` |
| todo_list | the to-dos it found | `summary.go:20-90` |

</div>

### The numbers on the stage

<div style="overflow-x:auto">

| Quantity | Value |
|---|---|
| JSON fields in the answer | 3 |
| meeting rows written | 1 |

</div>

### The answer, in code

The final answer is one JSON object with `transcript_summary` (title, content) and `todo_list`; the title and the encoded summary are written on the meeting row (`summary.go:20-90`, `manager_summary.go:55-66`). Everything is written in the user's main language, or the transcript's majority language when that is unset (`manager_summary.go:84-92`, `summary.go:148-152`).

### Next

The summary is one compressed reading of the transcript. Step 6 shows what a question about the meeting reads.

## Step 6 · Ask: picking windows

> **In one line:** A question splits into its words, scores each window by how often they appear, keeps the top three — a tie goes to the earlier window — and joins them under 6,000 runes; the transcript outranks the summary.

### On the stage

- A **pre-windowed fixture** (constructed): six windows, and each window is exactly one displayed line. This fixture shows ranking and joining only; how `SummaryWindows` cuts a raw transcript into 6,000-rune chunks (`summary.go:15-17`) is not exercised here.
- **The question** `who will send the file?` splits into its words of two or more letters: who · will · send · the · file.
- The scores appear **one window at a time**: w1 `0`, then w2 `2`, w3 `4`, w4 `1`, w5 `4`, w6 `3`.
- Then the top windows fill **one at a time**: w3 at `4`; w5 also scores `4` but the earlier w3 wins; w6 at `3` makes the top three w3 · w5 · w6.
- **The budget** joins the three in order: w3 is 35 runes, + 2 and w5 26 gives 63, + 2 and w6 25 gives 90, so `35 + 26 + 25 + 2 + 2 = 90`, under 6,000. Each `+ 2` is the blank line between two windows that the join adds: `strings.Join(parts, "\n\n")`, two newline runes. A rune is one character, so a space or a punctuation mark also counts as one; the three window texts are 35, 26 and 25 runes.
- **The request carries** the question, the earlier Q&A, the summary and w3 · w5 · w6; the transcript outranks the summary, and the answer "Speaker 1, on Friday" is read from w3.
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

The system prompt names the transcript the primary source and the summary and chat only compressed context, and asks the model to say when the transcript does not answer (`followup.go:22-38`); the question and answer are appended to the meeting's stored chat (`manager_followup.go:38-63`). The `followup.go` line numbers here are identical at the chapter pin `a6e2fc6d…` and current `b8494adbe5`; the code matched at both revisions (fetched and compared).

### Next

Everything so far stays inside the app. Step 7 takes the transcript out: copy and export.


## Step 7 · Export: txt or Markdown

> **In one line:** Copy puts the plain-text version on the clipboard; Save… writes a .txt or .md file through a file dialog — both from the same stored lines.

### On the stage

- **The stored lines · two buttons**: `00:05 · Me · can Priya join Thursday`, `00:40 · Speaker 1 · she reviews the budget first · +3 more`, with **Copy** and **Save…**.
- **Copy → the clipboard · plain text**: `00:05 Me can Priya join Thursday`, `00:40 Speaker 1 she reviews the budget first`, `01:10 Speaker 1 then we send the file` — time · name · text, one line each.
- **Save… → a file dialog writes** `Thursday plan.txt`.
- **The .md variant**: `# Thursday plan`, then `**00:05** Me can Priya join Thursday`.
- One line: labels — `me → Me`, `s1 → Speaker 1`; a translated line rides as `-> ` (txt) or `> ` (md).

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

Copy builds the plain-text export from the stored segments and writes it to the clipboard (`meetings_detail_controller.go:246-254`, `export.go:17-31`). Save… builds the same lines as `.txt` or the Markdown variant as `.md`, names the file from the meeting's title with `/` and `:` replaced, and writes it where the file dialog says (`meetings_detail_controller.go:256-289`, `export.go:33-42`). Empty lines are skipped in both formats (`export.go:17-52`). The export reads the same stored rows the summary read — corrected text when correction landed — and labels each line from its stored speaker (`summary.go:96-109`).

### Next

Four jobs, one stored meeting. Step 8 lines them up: what each reads, what each writes.

## Step 8 · One meeting row, four jobs

> **In one line:** Correct, summarize, ask and export all read the same meeting row; the chain is done — which of these claims have tests or evaluation evidence?

### On the stage

- Four rows appear one at a time:
  - **correct** — reads: stored lines + your dictionary; writes: rewrites words only — times, speakers, order stay.
  - **summarize** — reads: the stored transcript, corrected or not; writes: title + summary + to-dos.
  - **ask** — reads: picked windows + summary + earlier Q&A; writes: appends the answer to the chat.
  - **export** — reads: the stored lines; writes: the clipboard or a file.
- The closing question: the chain is done — which of these claims have tests or evaluation evidence?

### The map, in code

Every job in this chapter starts from the same place: `Store.Meeting`, the stored row and its segments (`correct.go:60-66`, `manager_summary.go:23-31`, `manager_followup.go:16-24`, `meetings_detail_controller.go:246-289`). Correction writes segment texts back (`correct.go:99-105`), the summary writes the title and summary columns (`manager_summary.go:55-66`), a follow-up appends to the chat column (`manager_followup.go:52-63`), and export writes nothing — it reads. Three of the four jobs call the language model; export is the only one that cannot fail for lack of one.

### Next

Chapter 16 puts a magnifying glass on the whole book: which claims carry code tests, sample evaluations or real-device checks, and what stays unproven.
