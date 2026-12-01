## Step 1 · Looking back: one square a day

> **In one line:** Home's Looking back draws one square for each day, and the square's shade is how many finished results that day had; beside it are three numbers drawn from the same counts.

### On the stage

- **The calendar** is 22 weeks of squares, one square a day (about five months). The last square has a red edge and is today.
- **The shade** has four steps: no result is the empty square; 1–2 results is the lightest shade; 3–5 is next; 6–10 is darker; more is the darkest.
- **The three numbers** are today's characters (3,200), the last 30 days' characters (13,100) and characters a minute of speech (144).
- A note says the card's fourth number, latency, comes from the usage log, not this document.

### In code

`homeActivityWeeks = 22` sets the page (`home_activity_view_state.go:13`). A day's shade is `activity.Level(count)` with `Levels = 4` (`internal/activity/activity.go:106-120`; `home_activity_view_state.go:73`). The card's numbers are `TodayChars`, `MonthChars`, the speech rate and a latency from `usage` (`home_activity_view_state.go:127-139`). The stage's 3,200 / 13,100 / 144 are this chapter's constructed log, derived in `src/components/voxt/WhatHomeCounted.svelte` from `src/voxt/numbers.ts`.

### Next

The square needs a count, and the count comes from finished results. Step 2 shows what one adds.

## Step 2 · One finished result adds four counts

> **In one line:** A finished result adds one result, its characters, the characters you said and the speech time to the day it started.

### On the stage

- A finished result, "Send it to Priya.", shows 17 characters, 17 spoken characters and 5.0 seconds of speech.
- The result adds four counts to today's square: `count + 1`, characters `+17`, spoken `+17`, audio `+5,000 ms`.
- A dashed box lists what adds nothing: a Try, an empty result, or history off.
- The four counts are added on the day the result **started**, not the day it ended.

### In code

`recordActivity` returns before counting when the snapshot is a Try, is not `session.Done`, has an empty result, or `KeepHistory` is off (`home_activity_controller.go:119`). Otherwise it builds `activity.Result{Chars, Spoken, Audio}` from the result and the raw text and adds it at `StartedAt` (`home_activity_controller.go:116-134`). `activity.Add` adds one to `Count` and sums `Chars`, `Spoken` and `AudioMS` (`internal/activity/activity.go:42-55`). The 17 characters and 5,000 ms are this chapter's constructed result.

### Next

Where do those four counts go? Step 3 shows the document that holds them.

## Step 3 · Its own document: activity:days

> **In one line:** The counts live in a document of their own, keyed by local date, so the history's clean-up does not take the older days with it.

### On the stage

- Two shelves: the **history** keeps each result's full text and audio; the **activity:days** document keeps the counts.
- The document shows one entry, `2026-12-01: {count: 4, chars: 3200, spoken: 3600, audio_ms: 1500000}`, and a line that it holds no words.
- A last line says Clear history keeps this document and Erase everything removes it.

### In code

The document's key is `"activity:days"` (`internal/activity/activity.go:14`), stored through `store.Documents`, not in the history table. A `Day` holds `count`, `chars`, `spoken` and `audio_ms` (`activity.go:19-25`). The package comment says the document is separate so the history's clean-up keeps the older days (`activity.go:1-5`), and Step 6 shows the two actions that touch it.

### Next

A store can open with no document at all. Step 4 shows what Voxt counts then.

## Step 4 · First open: count the history once

> **In one line:** With no document yet, Voxt counts the finished history it already has, and a result that lands during that read waits so it is not counted twice.

### On the stage

- Four history entries are read. The failed one and the empty one are skipped; the two finished entries with text are counted into a new document.
- The new document reads `2026-12-01: {count: 2, chars: 3400}`, and each entry is counted on its own day.
- A dashed box: a result that lands during the read waits in `pending`; if it was already counted, `seen` skips it.

### In code

`readActivity` returns the stored document when it exists; otherwise it walks the history and counts every entry whose status is `StatusDone` and whose result text is not empty, on `CreatedAt.Local()` (`home_activity_controller.go:84-111`). It reports the entries of the last two days in `seen`, by ID (`:107`). `loadActivity` then adds any `pending` result only when its ID is not in `seen` (`:70`), so a result that finished during the read is counted once.

### Next

The counts become numbers. Step 5 shows the three formulas.

## Step 5 · The three numbers

> **In one line:** Today is that day's characters, 30 days adds the last 30 days, and the speed is spoken characters a minute; all three read the same day entries.

### On the stage

- `TODAY`: today's day entry's characters, 3,200.
- `30 DAYS`: the last 30 day entries added up, 13,100.
- `SPEED`: spoken characters × 60,000 ÷ speech milliseconds = 28,000 × 60,000 ÷ 11,630,000 ms ≈ 144. Before any speech was timed, it shows —.
- A note: latency, the fourth number, comes from the usage log, not this document.

### In code

`Stats` sums `TodayChars` from today's entry, `MonthChars` over the 30-day window ending today, and `Chars` over every day; `PerMinute` is `spoken × 60000 / ms` and is 0 when no speech was timed (`internal/activity/activity.go:67-95`). The card shows `TodayChars`, `MonthChars` and the speed; `Latency` is passed into the card separately (`home_activity_view_state.go:127-139`). The stage's inputs (28,000 spoken characters and 11,630,000 ms) are the constructed log's sums.

### Next

What removes the counts? Step 6 shows the three actions.

## Step 6 · What clears what

> **In one line:** Clear history removes the words and keeps the counts; Erase everything removes both; with history off, nothing new is counted.

### On the stage

- Two boxes: **history** (the words) and **activity:days** (the counts).
- **Clear history** strikes the words and leaves the counts.
- **Erase everything** removes the data folder, so both boxes go.
- **History off**: a new result is not counted at all.

### In code

Clear the history calls `History().DeleteAll(ctx, "")`, which deletes the history rows and their recordings, not the documents (`settings_privacy_controller.go:65-84`). Erase everything removes the data folder itself (`internal/datadir/datadir.go:417-433`, `RemoveAll(loc.Dir)`), which holds the store's documents, so the counts go too. `recordActivity` returns early when `KeepHistory` is off (`home_activity_controller.go:119`).

### Next

The counts only ever describe text that was delivered. So this page covers the counts, not the share cards built from history — those, and latency from the usage log, are not expanded here. This is the last chapter; the route from Ch. 1's one sentence is complete.
