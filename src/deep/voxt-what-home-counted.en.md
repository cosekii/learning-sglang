## Step 1 · Looking back: one square a day

> **In one line:** Home's Looking back draws one square for each day, and the square's shade is how many finished results that day had; beside it are three numbers drawn from the same counts.

### On the stage

- **The calendar** is 22 weeks of squares, one square a day (about five months), on a Sunday-based week. Today is 2026-12-01, a Tuesday: its square sits on row 2 of the last week, drawn with a darker edge, and the four squares after it (Wed–Sat) are dotted because those days are not here yet.
- **The shade** has four steps: no result is the empty square; 1–2 results is the lightest shade; 3–5 is next; 6–10 is darker; more is the darkest.
- **The three numbers** are today's characters (3,200), the 30 days ending today (13,100) and characters a minute of speech (144).
- A note says the card's fourth number, latency, comes from the usage log, not this document.

### In code

`homeActivityWeeks = 22` sets the page (`home_activity_view_state.go:13`). A day's shade is `activity.Level(count)` with `Levels = 4` (`internal/activity/activity.go:106-120`; `home_activity_view_state.go:73`). The card's numbers are `TodayChars`, `MonthChars`, the speech rate and a latency from `usage` (`home_activity_view_state.go:127-139`). The stage's 3,200 / 13,100 / 144 are this chapter's constructed log, derived in `src/components/voxt/WhatHomeCounted.svelte` from `src/voxt/numbers.ts`.

### Next

The square needs a count, and the count comes from finished results. Step 2 shows what one adds.

## Step 2 · One finished result adds four counts

> **In one line:** A finished result adds one result, its characters, the characters you said and the speech time to the day it started.

### On the stage

- A finished result, "Send it to Priya.", shows 14 characters, 14 spoken characters and 5.0 seconds of speech. The sentence is 17 runes with 3 spaces, and `countChars` drops spaces, so 14.
- The result adds four counts to today's square, one at a time: `count + 1`, characters `+14`, spoken `+14`, audio `+5,000 ms`.
- A dashed box lists what adds nothing: a Try, an empty result, or history off.
- The four counts are added on the day the result **started**, not the day it ended.

### In code

`recordActivity` returns before counting when the snapshot is a Try, is not `session.Done`, has an empty result, or `KeepHistory` is off (`home_activity_controller.go:119`). Otherwise it builds `activity.Result{Chars, Spoken, Audio}` from the result and the raw text and adds it at `StartedAt` (`home_activity_controller.go:116-134`). `activity.Add` adds one to `Count` and sums `Chars`, `Spoken` and `AudioMS` (`internal/activity/activity.go:42-55`). `countChars` counts the runes that are not spaces, so the sentence's 3 spaces are not counted (`home_view_state.go:130-137`). The 14 characters and 5,000 ms are this chapter's constructed result.

### Next

Where do those four counts go? Step 3 shows the document that holds them.

## Step 3 · Its own document: activity:days

> **In one line:** The counts live in a document of their own, keyed by the date your Mac's clock shows (its local date), so the history's clean-up does not take the older days with it.

### On the stage

- Two shelves: the **history** (past dictations) keeps each result's full text; the **activity:days** document keeps the counts.
- The recording is not with every entry. It is kept only when `KeepAudio` is on, or as a retry copy for 7 days after a failure or cancel (Ch. 9 Step 5).
- The document shows one entry wrapped in a `days` map, `{"days": {"2026-12-01": {"count": 4, "chars": 3200, "spoken": 3600, "audio_ms": 1500000}}}`, and a line that it holds no words. The stage reads 1,500,000 ms as 25 minutes of speech, and only a day with results gets an entry.
- A last line says Clear history keeps this document and Erase everything removes it on its success path. The document is a slot in the database file `voxtnew.db`, not a file of its own. A legend at the foot reads blue for the counts document and a red outline for the current focus.

### In code

The document's key is `"activity:days"` (`internal/activity/activity.go:14`), stored through `store.Documents`, not in the history table; it is a row in the `documents` table of `voxtnew.db` (`internal/store/sqlitestore/sqlitestore.go:45-46`, and `documents.go`'s `documentRepo.Put`), not a separate file. `Log.Marshal` is `json.Marshal` on a `Log` whose `Days` map is tagged `days`, so the stored form is an object under the `days` key; a `Day` holds `count`, `chars`, `spoken` and `audio_ms` (`activity.go:19-25`, `:34-35`, `:97`). The package comment says the document is separate so the history's clean-up keeps the older days (`activity.go:1-5`), and Step 6 shows the two actions that touch it. Audio is a separate setting: `KeepAudio` defaults to off, and a failed or cancelled dictation keeps its recording as a retry copy for 7 days (Ch. 9 Step 5; `internal/session/run.go:553`, `:583`).

### Next

A store can open with no document at all. Step 4 shows what Voxt counts then.

## Step 4 · First open: count the history once

> **In one line:** With no document yet, Voxt counts the finished history it already has, and a result that lands during that read waits so it is not counted twice.

### On the stage

- Four history entries are read. The failed one and the empty one are skipped; the two finished entries with text are counted into a new document, "Send it to Priya." (14) plus "Thursday plan" (12) = 26 characters. Each is counted on its own local day (the date the Mac's clock shows), and a day can hold many.
- The new document reads `2026-12-01: {count: 2, chars: 26}`.
- A dashed box: a result that lands during the read, id `7f2a`, waits in `pending`; `seen` remembers the entries created in the last two days by ID, so a pending result already in `seen` (here `7f2a`) is skipped and not counted twice. "Last two days" is a rolling window from now back two days, not two calendar days.

### In code

`readActivity` returns the stored document when it exists; otherwise it walks the history and counts every entry whose status is `StatusDone` and whose result text is not empty, on `CreatedAt.Local()` (`home_activity_controller.go:84-111`). It puts entries whose `CreatedAt` is after `now.AddDate(0, 0, -2)` into `seen`, by ID (`:107`); it does not record every entry it read, only those two days back. `loadActivity` then adds a `pending` result only when its ID is not in `seen` (`:70`), so a result that finished during the read and the history already counted is not counted twice.

### Next

The counts become numbers. Step 5 shows the three formulas.

## Step 5 · The three numbers

> **In one line:** Today is that day's characters, 30 days adds the 30 natural days ending today, and the speed is spoken characters a minute over every day in the log.

### On the stage

- `TODAY`: today's day entry's characters, 3,200.
- `30 DAYS`: one segmented bar; each segment is a day with results, labelled with its characters. The running sum shows its work: `3,200 + 2,100 = 5,300`, then `+ 2,800 + 1,600 = 9,700`, then `+ 3,400 = 13,100`. That 13,100 is the 30 natural days ending today, today included; it is a calendar window, not the last 30 entries and not the last 30 active days.
- `SPEED`: spoken characters × 60,000 ÷ speech milliseconds = 28,000 × 60,000 ÷ 11,630,000 ms ≈ 144. It sums every day in the log, so it is not limited to the 30-day window or the 22 visible weeks. Before any speech was timed, it shows —.
- A note: latency, the fourth number, comes from the usage log, not this document.

### In code

`Stats` sums `TodayChars` from today's entry, `MonthChars` over `for ago := range 30` (today, then one to 29 days back), and `Chars` over every day; `PerMinute` sums `spoken` and `ms` over all of `l.Days` and is `int(spoken*60000/ms)`, 0 when no speech was timed (`internal/activity/activity.go:67-91`). The card shows `TodayChars`, `MonthChars` and the speed; `Latency` is passed into the card separately (`home_activity_view_state.go:127-139`). The stage's inputs (28,000 spoken characters and 11,630,000 ms) are the constructed log's sums.

### Next

What removes the counts? Step 6 shows the three actions.

## Step 6 · What clears what

> **In one line:** Clear history removes the words and keeps the counts; Erase everything removes both on its success path, or keeps what it cannot delete; with history off, nothing new is counted.

### On the stage

- The same starting pair of boxes: **history** (the words) and **activity:days** (the counts).
- **Clear history**: the words are struck and marked removed; the counts stay kept.
- **Erase everything** (success path): both are struck and marked gone, because the data folder goes. A file that will not delete stays; if it is the database `voxtnew.db`, the counts stay with it (`activity:days` is a key in its `documents` table, not a file).
- **History off**: a new result is not counted at all.
- **Closing band**: the route from Ch. 1 replays — you press, helper, sound to words, tidy words, you see text, save text — and shows what each finished result feeds, not what survives: the result, character, spoken and time counts. It is the book's recap and does not depend on whether the erase above removed the counts.

### In code

Clear the history calls `History().DeleteAll(ctx, "")`, which deletes the history rows and their recordings, not the documents (`settings_privacy_controller.go:65-84`). Erase everything removes the data folder itself (`internal/datadir/datadir.go:417-433`, `RemoveAll(loc.Dir)`), which holds the store's documents, so the counts go too. `recordActivity` returns early when `KeepHistory` is off (`home_activity_controller.go:119`). The stage shows the success path: the erase code keeps a file it cannot delete and logs it, and Clear history can report an error, so nothing is promised to vanish unconditionally. If the file kept is `voxtnew.db`, the counts stay; `activity:days` is a key in its `documents` table, not a separate file. Clear history is a success path too: a failed delete can leave some rows behind.

### Next

The counts only ever describe text that was delivered. So this page covers the counts, not the share cards built from history — those, and latency from the usage log, are not expanded here. The story chapters end here; the route from Ch. 1's one sentence is complete. The next page looks at the pill on screen while you speak, then the settings page behind every switch.
