## Step 1 · One dictation leaves one row

> **In one line:** A finished dictation writes one history row with its kind, app and final text, and it may also keep a recording of the voice.

### On the stage

- The picture builds in order: the empty history-row box appears first, then kind and app fill in, then the text, then the recording field, and finally the row count and the dashed no-clock box.
- The wide blue box is one **history row**: `kind = transcribe`, `app = Mail`, `text = "send it to Priya."`.
- The orange field `audio.wav` is the recording; it is there only when you keep recordings, or when recognition failed or the user cancelled.
- The lower line is a constructed example: ten dictations a day for 90 days make 900 rows.
- The dashed box says the chapter has not added a clock yet; both the row and the recording stay.

### What is inside a row

`store.Entry` is one finished session; the struct starts at <code>Voxt/<wbr>internal/<wbr>store/<wbr>store.go:69</code>. The fields this chapter needs:

| Field | Meaning |
|---|---|
| `Kind` | `transcribe`, `translate` or `rewrite` |
| `CreatedAt` | the shortcut time; `keep()` copies `s.StartedAt` into it |
| `Status` | `done`, `failed` or `cancelled` |
| `RawText`, `Result` | what recognition heard, what was delivered |
| `Audio` | the recording's file name in the history's audio folder; `""` for none |
| `AudioUntil` | for a recording kept only for a retry, the time it goes |

Source for each field:
- `Kind` → <code>store.go:71</code>
- `CreatedAt` → <code>store.go:72</code>, <code>run.go:512</code>
- `Status` → <code>store.go:73</code>
- `RawText`, `Result` → <code>store.go:90</code>, <code>store.go:94</code>
- `Audio` → <code>store.go:133</code>
- `AudioUntil` → <code>store.go:138</code>

`session/run.go`'s `keep()` writes the row only when history is on (`inHistory`, `run.go:572`). It writes the WAV when `KeepAudio` is on, or when the recognition failed or the session was cancelled (`keepsRecording`, `run.go:583`).

$$ \text{row} = \{\text{kind},\ \text{app},\ \text{text},\ \text{audio}?\} $$

### Plugging in the stage's numbers

| Symbol | Value on the stage | Where it comes from |
|---|---|---|
| dictations a day | 10 | constructed example |
| keep days | 90 | this chapter's default clock, Step 2 |
| rows | $10 \times 90 = 900$ | the stage's own arithmetic |

### Why start here

The row is the thing that has to expire, and its recording is a second thing with its own lifetime. Without a clock, both stay on this Mac for as long as the data folder exists. Step 2 puts the two lifetimes on one picture.

### Next

The row and the recording expire on separate clocks. Step 2 draws both.

## Step 2 · Two clocks

> **In one line:** The history row lasts 90 days by default and its clock starts at the shortcut; a recording kept for a retry lasts 7 days and its clock starts when the retry recording is saved.

### On the stage

- The picture builds in order: the history-row ruler and its blue bar, then the retry-recording ruler on the same scale, its short 7-day bar with the expiry tick and the 83-day line, and finally the condition box.
- The upper blue bar is the **history row**. Its start is labelled **shortcut**; its end is day 90.
- The lower orange bar is the **retry recording**. Its start is labelled **retry recording saved**, and it is drawn on the same 90-day ruler, so its 7 days look short: $90 - 7 = 83$ days shorter.
- The condition box says when a retry recording exists: recognition failed or the user cancelled, and keep recordings is off.

### The two defaults and their start events

`settings.History.Days()` returns 90 for the default document, where `KeepDays` is 0 or a value outside the choices (`Voxt/internal/settings/history.go:39`). `DefaultKeepDays = 90` (`history.go:28`); the other choices are 365, 180, 90, 30 and 7 days (`history.go:34`).

A recording kept only for a retry gets `AudioUntil = now + Config.AudioRetention`, and `AudioRetention` defaults to `7 * 24h` (`Voxt/internal/session/session.go:355`; applied in `manager.go:133`).

The two clocks do not start at the same event. `keep()` stores `CreatedAt: s.StartedAt` (`Voxt/internal/session/run.go:512`), and `StartedAt` is the shortcut (`session.go:169`). `keep()` writes the WAV and sets `AudioUntil` (`run.go:550-554`); `History.Put` writes the row afterwards (`run.go:561-564`). So the recording clock starts when the retry copy is saved, not when the row is written. The chart draws both bars from the same left edge so their lengths compare; the labels name the different start events.

$$ T_{\text{row}} = 90\ \text{days},\qquad T_{\text{retry}} = 7\ \text{days} = 7 \times 24 = 168\ \text{hours} $$

| Symbol | Meaning |
|---|---|
| $T_{\text{row}}$ | how long a row is kept by age |
| $T_{\text{retry}}$ | how long a retry-only recording is kept |
| start of the row clock | `Entry.CreatedAt`, copied from `s.StartedAt` (the shortcut) |
| start of the recording clock | when the retry recording is saved, before the row is written |

Source for each symbol:
- $T_{\text{row}}$ → <code>settings/<wbr>history.go:28</code>
- $T_{\text{retry}}$ → <code>session/<wbr>session.go:355</code>
- start of the row clock → <code>run.go:512</code>, <code>session.go:169</code>
- start of the recording clock → <code>run.go:550-554</code>, <code>run.go:561-564</code>

### Plugging in the stage's numbers

| Bar | Length on the same ruler | Why |
|---|---|---|
| history row | the full 600 px bar | 90 days |
| retry recording | $600 \times 7 / 90 \approx 47$ px | 7 days |
| difference | $90 - 7 = 83$ days | the two bars' lengths |

### Why the clocks differ

The row is searchable text; the retry copy is a second chance at recognition. The public code sets both defaults but does not state why 90 and 7 days were chosen, so this chapter does not supply that rationale.

### Next

Clock 1 has two rules. Step 3 takes the age rule.

## Step 3 · Clock 1: age

> **In one line:** The automatic clean-up deletes every row older than today minus the keep days, together with its recording.

### On the stage

- The picture builds in order: the cutoff equation and line, the older and newer cards, then the older card moves out of the picture and leaves a dashed outline (its recording goes with it), then the cutoff line steps one day later, and finally the clean-up and keep-days lines.
- The equation reads `today 2026-11-26 − 90 days = cutoff 2026-08-28`.
- The red card is a row from 2026-08-27, 91 days old: it is older than the cutoff, so it goes.
- The blue card is a row from 2026-08-29, 89 days old: it is newer, so it stays.
- The lower line says when the clean-up runs: at start, after each new row, and when the setting changes.

### The cutoff and the delete

`History.Cutoff(now)` returns `now.AddDate(0, 0, -h.Days())`, or the zero time when `CleanupOff` is set (<code>Voxt/<wbr>internal/<wbr>settings/<wbr>history.go:61</code>). `pruneWhere` turns that into `created_at < cutoff` (<code>Voxt/<wbr>internal/<wbr>store/<wbr>sqlitestore/<wbr>history_retention.go:123</code>), and `Prune` runs one `DELETE … RETURNING audio` and then removes the files (`history_retention.go:135`).

$$ \text{cutoff} = \text{now} - 90\ \text{days},\qquad \text{delete row} \iff \text{created\_at} < \text{cutoff} $$

| Symbol | Meaning |
|---|---|
| `now` | the moment the clean-up runs |
| 90 days | `History.Days()` |
| `created_at` | the row's `CreatedAt`, the shortcut time |
| `Prune` | deletes the rows and their audio |

Source for each symbol:
- `now` → <code>history_settings_ops.go:69</code>
- 90 days → <code>settings/<wbr>history.go:39</code>
- `created_at` → <code>store.go:72</code>, <code>run.go:512</code>
- `Prune` → <code>history_retention.go:135</code>

### Plugging in the stage's numbers

| Row | Age | Compared with the cutoff | Result |
|---|---|---|---|
| 2026-08-27 | 91 days | older | deleted, with its recording |
| 2026-08-28 | 90 days | at the cutoff | deleted at the next cleanup run |
| 2026-08-29 | 89 days | newer | stays |

The stage uses 91 and 89 so neither card sits exactly on the boundary. The cutoff is a threshold, not a timer: a row past it is deleted at the next cleanup run, which happens at start, after each new row, or when the setting changes (`history_settings_ops.go:8-10`).

### When it runs

`history_settings_ops.go` says the clean-up runs at the start, after each change of the history (a new entry), and when its setting changes (`history_settings_ops.go:7-10`). `pruneHistory` runs one job at a time and once more if asked while it runs (`history_settings_ops.go:69`).

### Boundary

Turning automatic clean-up off (`history.cleanupOff`) makes `Cutoff` return the zero time, so this rule stops. The count rule in Step 4 stops too, because `PerKind` returns 0 when the clean-up is off (`settings/history.go:70`).

### Next

The clean-up can also delete rows that are young but past a count. Step 4 draws that rule.

## Step 4 · Clock 1: count per kind

> **In one line:** The same clean-up keeps at most N rows of each kind, counting transcribe, translate and rewrite separately; zero means no limit.

### On the stage

- The picture builds in order: the full 102-row bar, its split into the blue newest 100 and the red oldest 2 with the `102 − 100 = 2` arithmetic, then the translate and rewrite boxes, and finally N's choices and the combined-rule line.
- The wide bar is the constructed example for `transcribe`: 102 rows in all, drawn to scale. The blue part is the newest 100 rows; the thin red part is the oldest 2.
- The label says `102 − 100 = 2`, and the bar's note says blue is 100/102 and red is 2/102.
- The two lower boxes say `translate` and `rewrite` follow the same rule with their own newest N; they do not share a count.
- The bottom lines give N's choices and say the age and count rules run together.

### How the count is applied

`History.PerKind()` returns `Count()` unless the clean-up is off (`Voxt/internal/settings/history.go:70`). `Count()` returns 0 for a value outside the choices, which means no limit (`history.go:50`). `pruneWhere` adds a window function:

$$ \text{delete row} \iff \text{row} \in \{\, \text{rows with } \mathrm{rank}_{\text{kind}} > N \,\} $$

`ROW_NUMBER() OVER (PARTITION BY kind ORDER BY created_at DESC, id DESC)` numbers each kind's rows newest first; every row with `n > N` is deleted (`history_retention.go:129`).

| Symbol | Meaning |
|---|---|
| `kind` | transcribe, translate or rewrite |
| $N$ | rows to keep per kind |
| `n > N` | rows past the newest N of their kind |
| 0 | no limit, the default |

Source for each symbol:
- `kind` → <code>store.go:71</code>
- $N$ → <code>settings/<wbr>history.go:50</code>
- `n > N` → <code>history_retention.go:129</code>
- 0 → <code>settings/<wbr>history.go:19</code>

### Plugging in the stage's numbers

| Quantity | Value | Where it comes from |
|---|---|---|
| rows of one kind | 102 | constructed example |
| N | 100 | one of the settings choices |
| deleted | $102 - 100 = 2$ | the oldest two of that kind |
| blue share of the bar | $100 / 102 \approx 98\%$ | the stage's scale |
| red share of the bar | $2 / 102 \approx 2\%$ | the stage's scale |

### Both rules, one delete

`pruneWhere` joins the two conditions with `OR` when both are set (`history_retention.go:119-132`). A row goes if it is too old **or** past its kind's count. The clean-up does not need both to fail.

### Boundary

Count is per kind, not across all history. 100 transcribe rows and 100 translate rows can coexist. The default is 0, so a fresh install deletes nothing by count.

### Next

Clock 1 is done. Step 5 takes the shorter clock and the recording it holds.

## Step 5 · Clock 2: the retry recording

> **In one line:** A recording kept for a retry has a 7-day lifetime, is checked by an hourly sweep, and a successful retry deletes it at once.

### On the stage

- The picture builds in order: the failed-transcribe card, the 90-day row bar, the 7-day retry bar with its tick, the `7 × 24 = 168` hours and hourly-sweep lines, and finally the strike through `audio.wav` for a successful retry with the recordings-on lines.
- The orange card is a failed transcribe row written on 2026-11-26, with `audio.wav`.
- The upper bar is the history row: 90 days. The lower bar is the retry recording: 7 days, with a line at day 7.
- The lower text says the copy is kept even when keep recordings is off, because a retry can still run from it.
- The bottom lines separate two numbers: the retry clock lasts `7 × 24 = 168` hours, and the sweep checks every 1 hour.

### When the copy exists

`keepsRecording` returns true when `KeepAudio` is on, or the recognition failed, or the session was cancelled (`Voxt/internal/session/run.go:583`). When the recording is kept only for a retry, `keep()` sets `AudioUntil = now + cfg.AudioRetention` (`run.go:552`). `KeepAudio` defaults to off, so a failed or cancelled dictation leaves the WAV for 7 days and the row has no permanent audio.

$$ \text{AudioUntil} = t_{\text{fail}} + 7\ \text{days} $$

| Symbol | Meaning |
|---|---|
| $t_{\text{fail}}$ | when the retry recording is saved |
| `AudioRetention` | 7 days by default |
| `AudioUntil` | the time the retry copy goes |

Source for each symbol:
- $t_{\text{fail}}$ → <code>run.go:553</code>
- `AudioRetention` → <code>session/<wbr>session.go:355</code>
- `AudioUntil` → <code>store.go:138</code>

### The sweep and the guarded delete

`expireRecordings` starts at app launch and calls `History.ExpireAudio` once immediately, then sleeps one hour before each later call, only while the app runs (`Voxt/history_retry.go:89`, `history_retry.go:91-107`). Expiry is not deletion: the recording goes at the first sweep after `AudioUntil`. The query selects rows with `audio != '' AND audio_until > 0 AND audio_until <= now`; each delete is guarded by `WHERE seq = ? AND audio = ? AND audio_until > 0`, so a row retried meanwhile is not cleared (<code>Voxt/<wbr>internal/<wbr>store/<wbr>sqlitestore/<wbr>history.go</code>, `ExpireAudio`). The files are removed after the rows are updated.

### Plugging in the stage's numbers

| Quantity | Value | Where it comes from |
|---|---|---|
| retry lifetime | 7 days = $7 \times 24 = 168$ hours | `DefaultAudioRetention` |
| sweep interval | 1 hour | `recordingSweep` |
| actual number of sweeps | not fixed: one at launch, then one per hour while the app runs | `history_retry.go:91-107` |

### A success deletes it early, recordings on ties it to the row

A successful retry clears `AudioUntil`; when `KeepAudio` is off it also removes the file and sets `Audio = ""` (`Voxt/internal/session/retry.go:82-88`). With `KeepAudio` on, `AudioUntil` was never set, so the recording lives with the row for the row's 90 days.

### Boundary

The retry clock only starts for a failed or cancelled recognition with recordings off. A successful dictation whose recording is off keeps no audio at all. The code defines the 7-day default; it does not record why that value was chosen.

### Next

Step 6 shows what the retry copy is for.

## Step 6 · Retry uses the recording

> **In one line:** Retry recognizes the whole kept recording again, updates the same row without inserting anything, and runs the language-model step only when the feature has one and the early exits do not apply.

### On the stage

- The picture builds in order: the row box, then read the file, recognize and run the settings one at a time, then the update box strikes the old text and the new text flies in, and finally the inserts-nothing lines.
- The orange box is the row with `audio.wav`.
- The arrows go through **read the file**, **recognize the whole recording**, and **run the current settings**.
- The blue box at the end says the same row is updated: old text becomes new text.
- The lower lines say nothing is inserted, only rows with a kept recording can retry, and a missing file gives "the recording is gone".

### What Retry reads and writes

`Manager.Retry` reads the entry's WAV (`Voxt/internal/session/retry.go:54`) and rejects a missing recording or a file that is not 16 kHz mono (`retry.go:52`, `retry.go:60`). It recognizes the whole file (`retry.go:157`, `retry.go:175`), then runs the feature's language-model step with the settings as they are now: cleanup for Transcribe, the entry's target for Translate, the entry's selection for Rewrite (`retry.go:38-39`). It writes the same entry back with `History.Put` (`retry.go:93`).

Not every Transcribe retry reaches a language model. After recognition, a whole-text snippet sets `e.Result` to the snippet's configured replacement or expanded text and returns (`retry.go:196-200`). With Transcribe cleanup off or no LLM, it sets `e.Result` to the expanded snippets and returns (`retry.go:201-204`). Otherwise the later cleanup, Translate or Rewrite step can overwrite `e.Result` (`retry.go:210-225`). Translate and Rewrite do need a model.

$$ \text{row}' = \mathrm{retry}(\text{audio.wav},\ \text{settings now}),\qquad \text{row}'.id = \text{row}.id $$

| Symbol | Meaning | Source |
|---|---|---|
| `audio.wav` | the kept recording named in `Entry.Audio` | `store.go:133` |
| settings now | the current cleanup and model choices, when a model is used | `retry.go:37-38`, `retry.go:196-204` |
| same row | the entry's ID is unchanged | `retry.go:93` |
| no insert | Retry never calls the delivery path | `retry.go:38-39` |

### Plugging in the stage's numbers

| Item | Value on the stage | Why |
|---|---|---|
| file format | 16 kHz mono WAV | `retry.go:60` |
| text before | failed, no result | the failed row from Step 5 |
| text after | the recognition result, then a snippet replacement, cleanup, or rewrite/translate output | `retry.go:195-204`, `retry.go:210-225` |
| inserted text | none | `retry.go:38-39` |

### Why it runs beside a session

The Retry comment says it runs beside any live session and never takes the Manager's session, and that it blocks on its own goroutine (`retry.go:43-44`). So a retry does not stop a new dictation, and the new dictation does not overwrite the retried row.

### Boundary

Retry uses the current settings, not the settings from the day of the failure. A row whose recording is gone cannot be retried; the app says "the recording is gone" (`retry.go:52`). A row with no kept recording never had a retry path.

### Next

The row and the recording have their clocks. Step 7 shows what leaves the Mac when a program exports the history.

## Step 7 · JSONL export: one object a line

> **In one line:** The JSONL export writes one JSON object per line, oldest first; it supports the whole `Row` schema but leaves out empty optional fields.

### On the stage

- The picture builds in order: the field header, then the fields group by group — `id`/`created_at`/`kind`, then `app`/`text`/`heard`, then `instruction`/`target_lang`, then `selection`/`typed` — while one JSON object below the table grows key by key. The example object is a Transcribe row with `app = Mail`.
- The rows are the ten fields of `historyapi.Row`; the right column says when each one is in the object.
- `id`, `created_at`, `kind`, `text` and `heard` are always keys. `heard` can hold an empty string: a Rewrite with a spoken instruction clears it (`row.go:39-41`).
- `app` is there when the app is known, `instruction` when the row's `PromptText` is not empty, and `target_lang` when `TargetLang` is not empty. `FromEntry` copies all three without reading `kind` (`row.go:42-43`); a normal session fills `PromptText` only for a Rewrite (`run.go:519-521`) and `TargetLang` only for a Translate (`write.go:191-192`). `selection` only with include selected text on and text actually selected. `typed` needs that setting, a Rewrite, an instruction, and typed text.
- The object stops growing at six keys: this row has none of `instruction`, `target_lang`, `selection` or `typed`. The note under it says the file holds the object on one line.

### The object and its fields

`historyapi.Row` is the schema; the struct starts at `Voxt/internal/historyapi/row.go:22`. The `omitempty` tags are on `app`, `instruction`, `target_lang`, `selection` and `typed` (`row.go:26`, `row.go:29-32`). The JSONL renderer encodes the whole row (`render.go:38-42`), so an empty optional field produces no key.

`heard` is the text recognition wrote; `text` is what was delivered, after the dictionary and cleanup. `FromEntry` clears `heard` only when the row is a Rewrite **and** its `PromptText` is not empty (`row.go:39-41`), so a Rewrite with a spoken instruction exports an empty `heard` and the key stays, because `heard` has no `omitempty`. The second half of that guard matters for older rows: a rewrite row with an empty `PromptText` keeps its `RawText` in `heard`, the case `TestRowRewriteTypedFollowsSelection` pins with `legacy.RawText = "legacy answer"` and `row.Heard == "legacy answer"` (`row_test.go`).

$$
\begin{aligned}
\text{object} = \{\, & \text{id},\ \text{created\_at},\ \text{kind},\\
& \text{app}?,\ \text{text},\ \text{heard},\ \text{instruction}?,\\
& \text{target\_lang}?,\ \text{selection}?,\ \text{typed}? \}
\end{aligned}
$$

| Field | When it is in the object |
|---|---|
| `id` | always |
| `created_at` | always |
| `kind` | always |
| `app` | when the app is known (`omitempty`) |
| `text` | always |
| `heard` | always |
| `instruction` | when `PromptText` is not empty (`omitempty`) |
| `target_lang` | when `TargetLang` is not empty (`omitempty`) |
| `selection` | include selected text on, and text selected (`omitempty`) |
| `typed` | that setting, a Rewrite, an instruction, and typed text (`omitempty`) |

Source for each field:
- `id` → <code>row.go:23</code>
- `created_at` → <code>row.go:24</code>
- `kind` → <code>row.go:25</code>
- `app` → <code>row.go:26</code>
- `text` → <code>row.go:27</code>
- `heard` → <code>row.go:28</code>
- `instruction` → <code>row.go:29</code>, <code>row.go:42-43</code>
- `target_lang` → <code>row.go:30</code>, <code>row.go:42-43</code>
- `selection` → <code>row.go:31</code>, <code>row.go:44-45</code>
- `typed` → <code>row.go:32</code>, <code>row.go:46-48</code>

### Plugging in the stage's numbers

| Row (a normal session write; selection off unless it says text selected) | Keys in the object |
|---|---|
| Transcribe, unknown app | 5 of 10: `id`, `created_at`, `kind`, `text`, `heard` |
| Transcribe, Mail | 6 of 10: adds `app` |
| Translate, Mail, spoken text | 7 of 10: adds `target_lang`; no `instruction` |
| Translate, Mail, text selected | 8 of 10: adds `selection` |
| Rewrite, Mail, no spoken instruction (an older row) | 6 of 10: no `instruction`; `heard` keeps its `RawText` |
| Rewrite, Mail, spoken instruction | 7 of 10: adds `instruction`; `heard` is an empty string |
| Rewrite, Mail, spoken instruction + typed text, text selected | 9 of 10: adds `instruction`, `selection`, `typed`; no `target_lang` |

These counts rely on the writer, not on `FromEntry`: the exporter copies `instruction` and `target_lang` whatever the kind. `TestRowFields` builds a Translate with both `PromptText: "the instruction"` and `TargetLang: "zh"`, and expects `instruction` and `target_lang` in the exported keys (`row_test.go`), so a hand-built row can carry all ten. For rows a session writes, `instruction` comes only from a Rewrite and `target_lang` only from a Translate, and the most is nine.

### Flags and ranges

`--format jsonl` writes one JSON object a line (`render.go:38-42`). `--day YYYY-MM-DD` takes the local calendar day, 23 or 25 hours long when the clocks change; `--since T` and an optional `--until T` take RFC 3339 times or dates. A range includes its start and excludes its end (`Voxt/docs/history-access.md`). `--kind` takes `transcribe`, `translate` or `rewrite`.

### Boundary

JSONL supports the whole `Row` schema, not every key on every row. Recordings, web addresses, errors, rule/model names and timings are not in `Row`, so no format writes them. The export command needs the access switch in Step 9; the History page's **Export text…** does not.

### Next

The next step shows the other export format, which writes far fewer fields.

## Step 8 · Markdown export: a day section

> **In one line:** The Markdown export groups rows by local day and writes only a time, the app when known, and the delivered text on each line.

### On the stage

- The picture builds in order: the empty document box, the `## 2026-11-26` heading, the first line grows in place from its time to its app to its full text, the other two lines arrive, and finally the never-written lines.
- The code card shows a `## 2026-11-26` day heading and three lines.
- Each line is `- HH:MM · App: text`; when the app is unknown it is just `- HH:MM ·: text`.
- The lower lines list what a Markdown file does not contain: `id`, `kind`, `heard`, `instruction`, `target_lang`, `selection`, `typed`. Neither format contains recordings, web addresses, errors, internal names or timings.

### The Markdown line

The renderer groups by the row's own local day (`render.go:45-57`), then writes one line (`render.go:59-65`):

$$ \text{line} = \texttt{"- "} + \text{HH:MM} + (\text{" · "} + \text{app} + \text{":"})? + \text{" "} + \text{text} $$

| Symbol | Meaning | Source |
|---|---|---|
| `## YYYY-MM-DD` | one section per local day | `render.go:48-57` |
| `HH:MM` | the row's local time | `render.go:59` |
| `app` | the app name, omitted when empty | `render.go:60-64` |
| `text` | the delivered text | `render.go:65` |

### Plugging in the stage's numbers

| Row | Markdown line | Fields dropped |
|---|---|---|
| Transcribe, Mail, 09:14 | `- 09:14 · Mail: send it to Priya.` | id, kind, heard, instruction, target_lang, selection, typed |
| Transcribe, unknown app | `- 09:20 ·: no app name` | the same, plus app |
| Rewrite with spoken words | `- 09:31 · Notes: buy milk` | instruction and the rest |

### Flags and ranges

`--format md` writes a `## YYYY-MM-DD` section a day with only time, app and text (`render.go:47-65`). The range flags are the same as Step 7: `--day`, `--since` with an optional `--until`, and `--kind`. The exported file is yours; the automatic clean-up and Clear the history do not touch it.

### Boundary

Markdown is lossy on purpose: it is for reading and notes, not for a complete copy. Use JSONL when you need `id`, `kind`, the recognized text, the instruction or the selected text.

### Next

Both formats need the access switch for the command. Step 9 first shows what Clear history does to the rows and the file; Step 10 then shows what the access switch does and does not protect.

## Step 9 · Clear history: delete, then rewrite

> **In one line:** Clear history deletes every row, then rewrites the file and removes the recordings. A failed rewrite is only logged; a recording that cannot be removed stays and shows the error toast.

### On the stage

- The picture builds in order: three history rows and a `Clear history…` button; a `Clear history?` confirmation with `Cancel` and `Delete history`; the rows become dashed outlines.
- `voxtnew.db` is one file; the recordings are separate files in an audio folder, so the stage draws them apart. The recordings stay until after the rewrite.
- The `DELETE` frees pages but leaves the deleted text in a freed page and in the change log (the write-ahead log). The stage shows `deleted text` inside both boxes.
- Three actions then run: merge the search index, rewrite the file and drop empty pages, empty the change log. Both boxes become `empty`, so no deleted text is left in the file.
- The success phase ends with all three recordings removed and a `Deleted 3 entries` toast.
- The separate failure branch keeps the rows deleted and the file compacted, but one recording cannot be removed: it stays and the toast becomes `Could not clear the history: …`. A failed rewrite is only logged, not shown as a toast, so the picture does not attach it to this error. The stage uses three rows, three recordings and one failure as constructed examples.

### What clear does

The button opens the confirmation; `Delete history` calls `clearHistory`, which runs in the background (<code>Voxt/<wbr>settings_privacy_controller.go:64-82</code>). `DeleteAll(ctx, "")` first deletes every row across every kind with `DELETE … RETURNING audio` and collects each row's recording name (<code>Voxt/<wbr>internal/<wbr>store/<wbr>sqlitestore/<wbr>history.go:216-224</code>).

A `DELETE` only frees pages. The deleted text can stay in the file and in the write-ahead log until they are rewritten, and the full-text search index keeps its trigrams of it until it is merged (`history.go:225-236`). So after a non-empty delete, `DeleteAll` runs three compaction statements in order: `INSERT INTO history_fts(history_fts) VALUES('optimize')` merges the search index, `VACUUM` rewrites the file and drops the freed pages, and `PRAGMA wal_checkpoint(TRUNCATE)` empties the change log (<code>history.go:230-236,241-243</code>). These are the three actions on the stage.

Compaction is best effort. If a statement fails, the loop logs the error and stops; the rows are already gone, so the failure is logged, not returned (`history.go:230-236`). A failed compaction can leave deleted text in the file or the WAL. It does not undo the row deletion.

Only after the compaction loop does `DeleteAll` call `removeAudios(rows)` and return its first error (`history.go:238`). Recordings live in the audio folders, not inside `voxtnew.db` (<code>history_retention.go:43-52</code>). `removeAudio` tries the folder in use and the store's own folder; a missing file is fine, but any other removal error is returned (<code>history_retention.go:55-80</code>). The controller then shows `Could not clear the history: …` and does not end the other sessions; a successful run refreshes the history page, ends the other sessions and shows `Deleted N entries` (`settings_privacy_controller.go:69-80`; `session_keep.go:187-189`).

| Case | What remains |
|---|---|
| compaction ok, removal ok | rows gone, file rewritten, recordings removed |
| compaction fails | rows gone; deleted text can stay in the file or the WAL |
| a recording cannot be removed | rows gone; that recording stays; an error toast appears |

### The numbers on the stage

| Quantity | Value | Arithmetic |
|---|---|---|
| rows deleted | 3 | one per dashed row on the stage |
| recordings | 3 | three `clip-N.wav` in the separate folder |
| text carriers | 2 | the freed page and the change log inside `voxtnew.db` |
| failure example | 1 | one recording kept in the failure branch |

### Not expanded in this deep dive

The activity calendar's per-day counts are a separate store; the history delete and Clear history leave them, and only Erase everything removes them (<code>Voxt/<wbr>docs/<wbr>architecture.md:199</code>; Ch. 22). Chapter 22 records the same boundary in its In code section: a file that will not delete stays, and a failed delete can leave some rows behind. That is outside this step.

### Next

The rows are gone and the file is as clean as the rewrite allows. Step 10 asks what the access switch opens, and what it does not protect.

## Step 10 · The switch does not protect the database

> **In one line:** The switch opens one logged command for other programs; a program running as the same user can still read the database file directly, whether the switch is on or off.

### On the stage

- The picture builds in order: the documented-way panel with the toggle off and a crossed-out `history.sock`, the toggle flips on and the socket opens, one audit line appears for a read, the notice line and the line saying there is no dedicated history-text field, then the direct panel and its boundary lines, and finally the next-chapter box.
- The left blue box is the documented way: switch off, the command gets no answer (exit 3); switch on, each read logs time, count, program and the name the client picks, a new name raises a notice, and there is no dedicated history-text field.
- The right grey box is the direct path: `voxtnew.db`, the one file that holds the history, read by a program running as the user, not logged, and the switch does not change it.
- The bottom line says other accounts cannot open the channel (mode 0600 inside `~/Library`) and there is no network port.
- The dashed box hands the next-chapter question to the stage.

### What the switch does

`privacy.historyAccess` is off by default and asks once before it turns on. With it off the socket does not exist, so `Voxt history` fails with exit 3 (`Voxt/docs/history-access.md`; `history_access_controller.go:78`, `syncHistoryAccess`). With it on, a valid export or status request reaches the audit hook and logs `At`, `Op`, `Count`, `Program` and `As`; malformed or unsupported requests return before it (`server.go:151-159`), so they are not logged. The record type is `Read` (`historyapi/server.go:63-70`), and the call is at `server.go:167-169`. It has no dedicated history-text field; the client's own name `As` is free text, so it can hold any words a client puts there (chapter 33 steps through that field). `Listen` creates the socket with mode `0600` (`server.go:101`, the chmod at `server.go:111`), inside `~/Library`, and no port is opened.

$$ \text{answer} = \begin{cases} \text{logged read}, & \text{switch on} \\ \text{exit 3}, & \text{switch off} \end{cases} $$

| Symbol | Meaning |
|---|---|
| `historyAccess` | the switch, default off |
| exit 3 | no answer: app not running or switch off |
| audit row | time, op, count, program, free-text name |
| mode 0600 | only this account can open the socket |

Source for each symbol:
- `historyAccess` → <code>settings.md</code> Privacy table
- exit 3 → <code>history_cli.go:27</code>
- audit row → <code>historyapi/<wbr>server.go:63-70</code>
- mode 0600 → <code>server.go:101</code>, <code>server.go:111</code>

### Plugging in the stage's numbers

| Path | What happens |
|---|---|
| `Voxt history` command | switch off: exit 3; switch on: works and logs the read |
| `voxtnew.db` by the same user | readable either way, not logged |
| another macOS account | cannot reach the socket, either way |
| a web page or another device | no port, either way |

### Why it does not protect the database

Voxt is not sandboxed and keeps its data in `~/Library/Application Support/VoxtNew`. Any non-sandboxed program running under the same account can open `voxtnew.db` directly, and that read is not logged (`Voxt/docs/history-access.md`). The switch makes the documented way opt-in and visible; it does not protect the history from software already running as you. Program names in the log are best effort and can be forged.

### Next

The switch opens one logged command and does not stop a program running as you from reading the file. The next chapter asks how an audio file you already have becomes SRT or TXT. Chapter 10's file transcription reuses the recognition route and writes a file instead of text at a cursor.
