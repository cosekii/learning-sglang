## Step 1 · One key, one session

> **In one line:** From idle, a single tap of right ⌘ opens a note: a normal Transcribe session with a note flag, using the same microphone and cleanup as a dictation; the same key then stops it.

- The note shortcut defaults to a single tap of right ⌘, not a chord.
- In an older settings document that already used right ⌘ for another shortcut, the upgraded note key starts off; the stored setting is not rewritten, but the runtime plan keeps the first binding and drops the later note one. `hotkey.Check` also reports the clash.
- A note starts from Idle. In Composing, `Route` would return `Start`, but the handler rejects Note before starting it, so no note session begins beside a streaming answer.

### What the stage shows

Phase 0 draws only the right ⌘ key. The first tap highlights the key and opens a panel labelled `NOTE SESSION`, with the same microphone and cleanup as a dictation and the flag `note: true`; the recording dot appears in the next phase. The second tap shows the same session as stopped and the recording dot is gone. A footnote carries the upgrade case: an older settings document that already used right ⌘ for another shortcut leaves no note key.

### Where the code does it

`Features.Note` is a `Hotkey`; its default is `DefaultNote = "RightCommand"` with `TriggerTap` (`Voxt/internal/settings/settings.go:396-398,416`). The trigger is fixed to a single tap; an empty key means off (`Voxt/docs/behavior.md` §5.33). A document from before the note key gets that default; `migrateNoteKeys` blanks it when an old shortcut already taps right ⌘ (`settings.go:545-560`).

The stored setting and the runtime plan differ on a current clash. `hotkey.Build` adds bindings in settings order and skips a later binding whose keys and behaviour already match an earlier one (`Voxt/internal/hotkey/hotkey.go:431-461`); the note binding can therefore be absent even though `Features.Note.Keys` still holds right ⌘. `hotkey.Check` reports that clash to the page.

`Route` starts a feature in Idle and also returns `Start` for Note in Composing (`Voxt/internal/hotkey/route.go:58-84,125-145`). The handler is what narrows it to Idle: in Composing it returns early for a Note request (`Voxt/session_hotkeys.go:179-181`). From Idle it turns a note start into `session.StartRequest{Kind: store.KindTranscribe, Note: true}` and starts it; a note is never a Try (`session_hotkeys.go:202-214`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| default key | `RightCommand` | `DefaultNote`, `settings.go:396-398` |
| trigger | one tap | `TriggerTap`, `settings.go:416`; `behavior.md` §5.33 |
| taps to start | 1 | Idle start, `session_hotkeys.go:202-214` |
| taps to stop | 1 | the session's own key in Recording, `route.go:133-145` |
| Composing note start | rejected | handler, `session_hotkeys.go:179-181` |

### Not expanded in this deep dive

The stage does not list every preset, the custom key recorder, or the "other ActNow app uses this key" warning. It does not draw the recording overlay or the Composing case.

### Next

The session is the same as a dictation. Step 2 is where the finished words go.

## Step 2 · Saves instead of typing

> **In one line:** One sentence is used in two separate runs; with History on (the default), a dictation types it at the cursor and writes a History row, while a clean note run (speech-to-text did not fail, though the text can still be wrong) saves it to the notes table and writes no History row and keeps no recording.

- The two runs are separate: one request is a Transcribe request that delivers, the other is a note request that saves. The same sentence is repeated only to compare the two destinations.
- The note row carries `id`, `text`, `created_at` and `app_name`. The stage writes `when` and `from` for the last two, names `id` as the note's unique name and `from` as the source app, and marks this run `CLEAN NOTE`.
- History is on by default (`Privacy{KeepHistory: true}`, `settings.go:407`). A delivered dictation is not a note, so `inHistory` keeps its entry and writes one row; with History off, neither run writes a row.
- A clean note means the speech-to-text did not fail; it is not a claim that the text is correct. A clean note writes no History row and keeps no WAV. Step 3 is the failed Final that does keep both.

### What the stage shows

The same sentence appears in both runs, and the caption carries the default: History is on. Phase 1 fills `RUN 1 · DICTATION (not a note)`: the text appears at the cursor and `History (past dictations): on → 1 row, off → none` appears. Phase 2 adds `RUN 2 · CLEAN NOTE`, with the visible gloss `clean = speech-to-text (voice→words) did not fail` and `the words may still be wrong`: the four-field row appears, with `id` glossed as the note's unique name and `from` as the source app. Phase 3 adds the ending lines `History · no row · no recording kept` and `the note itself is the copy`. A footnote says the two runs are separate and each takes one path.

### Where the code does it

`finish` branches on the request (`Voxt/internal/session/run.go:348-362`): an empty result or a Try ends; a note calls `saveNote`; everything else goes to delivery. `saveNote` writes `store.Note{ID: r.id, Text: result, CreatedAt: the session's start, AppName: the target app's name}` (`run.go:503-510`). The store trims the text and rejects an empty note (`Voxt/internal/store/sqlitestore/notes.go:17-31`).

`inHistory` returns false for a note whose status is Done and whose recognition did not fail; `keepsRecording` then also says false, because it first needs an entry (`run.go:577-596`). That is the clean path on the stage. With `Privacy.KeepHistory` off, `inHistory` returns false for either run, so the dictation writes no row either (`run.go:581-584`). A note whose Final failed is Step 3.

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| runs drawn | 2, separate | constructed example; `finish` chooses one branch, `run.go:348-362` |
| fields in a note row | 4: `id`, `text`, `created_at`, `app_name` | `store.Note`, `sqlitestore/notes.go:17-31` |
| History rows, dictation | 1 | `inHistory` (not a note, History on), `run.go:577-586` |
| History rows, either run with History off | 0 | `Privacy.KeepHistory` gate, `run.go:581-584` |
| History rows, clean note | 0 | `inHistory`, `run.go:577-586` |
| recordings, clean note | 0 | `keepsRecording`, `run.go:588-596` |

### Not expanded in this deep dive

`saveNote` runs with a ten-second timeout (`run.go:508`); no phase of this stage shows it. A failed save sets a degraded problem and the result goes to an answer card; the stage does not draw that fallback.

### Next

A clean note is the easy path. Step 3 is a Final that fails while live text is kept, and the History switch.

## Step 3 · Saved, and maybe in History

> **In one line:** A clean recognition saves a note with no History row; a Final that fails while live text is kept can still save that text as a note, and with History on it also leaves one History row and its recording, which Retry updates.

- `RUN 1` is a clean recognition: one note, History empty, no recording, and the "Saved to Notes" notice.
- `RUN 2` is a Final that failed but kept live text: the note is saved from that text, and one History row keeps the recording. Retry updates that row; the note stays as saved.
- The History switch gates the row and the recording. With History off, neither is written. The WAV is copied only when the recording is at least the minimum length. A cancelled note or one with no text saves no note; it leaves a History row only while History is on.
- Retry can fail again; the note does not change either way.

### What the stage shows

Two labelled runs with their own endings. `RUN 1 · CLEAN RECOGNITION` shows the note row, an empty History, a dashed "no recording kept", and the "Saved to Notes" notice with the page reload. `RUN 2 · FINAL FAILED, LIVE TEXT KEPT` shows the note saved from live text and one History row containing the recording; the Retry line sits inside that row and changes to "recognised again", while a line says the note stays as saved.

### Where the code does it

`finish` calls `saveNote` whenever the note's result is not empty (`Voxt/internal/session/run.go:348-362`), so a note can be saved even when `recognitionFailed` is true. `inHistory` then decides the History entry: it returns false for a Try, when History is off (`Privacy.KeepHistory`), or for a note whose status is Done and whose recognition did not fail; a failed Final or a cancel keeps the entry (`run.go:577-586`). `keepsRecording` keeps the WAV when the entry exists and recognition failed, the user cancelled, or KeepAudio is on (`run.go:588-596`). `keep` writes that entry and its WAV (`run.go:513-575`); the WAV is copied only when the end path saw audio at least `MinRecording` (`run.go:453-460,476-481`).

The History row's Retry calls `manager.Retry` on that entry (`Voxt/session_link.go:416-418`; `Voxt/history_retry.go:27-59`); the retry runs a `historyRetry` session that owns the entry (`run.go:72-74`). The note writer runs only for `req.Note`, so Retry updates the History row and never the notes table. Clearing History runs `DELETE FROM history` (`Voxt/internal/store/sqlitestore/history.go:216-230`); notes are in their own `notes` table (`sqlitestore/notes.go`), so clearing History keeps them.

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| note rows, clean recognition | 1 | `saveNote`, `run.go:356-362` |
| History rows, clean recognition | 0 | `inHistory`, `run.go:577-586` |
| note rows, failed Final with live text | 1 | same `saveNote`, `run.go:356-362` |
| History rows, failed Final with History on | 1 | `inHistory`, `run.go:577-586` |
| recordings, failed Final with History on | 1 | `keepsRecording`, `run.go:588-596` |
| History rows, History off | 0 | `Privacy.KeepHistory` gate, `run.go:581-584` |

### Not expanded in this deep dive

The stage does not draw the seven-day retry retention, the cancel button, or a failed Final with no live text (no note, one History row while History is on). It does not promise that Retry succeeds; the footnote says it can fail again.

### Next

Step 4 is the page those saved rows appear on.

## Step 4 · The Notes page

> **In one line:** The Notes page lists three notes newest first; Save changes only the edited row's text and marks it edited; Delete removes one row, the header counts the remaining two, the rows move up, and a struck line keeps the deleted text.

- Three notes appear, newest first. The first row shows `2 min ago · Notes`; the other two carry their own time and source app.
- Edit opens the first row in place; Save writes `buy oat milk soon` back into the same note and marks it edited; Cancel changes nothing.
- Delete removes `call the plumber`; the header goes from `NOTES · 3` to `NOTES · 2`, the remaining rows move up, and a struck `deleted · call the plumber` line keeps the removed identity.

### What the stage shows

A page header `NOTES · 3`, the shortcut line, and three rows. The first row opens a text box with Save and Cancel; after Save it shows `buy oat milk soon`, `2 min ago · Notes · edited`. Delete then removes the second row: the header becomes `NOTES · 2`, the third row moves up into its place, and the struck deleted line keeps the old text below the list. With reduced motion the final phase is this same state.

### Where the code does it

`List` orders by `created_at DESC, id DESC` (`Voxt/internal/store/sqlitestore/notes.go:34-43`). The view state builds each row from the note's text, `uitext.TimeAgoFor`, and `AppName`, and adds the Copy/Edit/Delete labels (`Voxt/notes_view_state.go:95-110`). `noteRow` draws the text, the time and app, and the three buttons; Edit opens a 2–8 line text area with Save and Cancel (`Voxt/notes_page.go:57-103`). `saveNoteEdit` finds the stored note, changes only its text, and writes it back, so the time and app are unchanged (`Voxt/notes_controller.go:115-142`). Delete calls the same notes store and shows a confirmation notice (`notes_controller.go:144-163`). With no notes the page says `No notes yet` and how to record; when the key is off it says to set one (`notes_page.go:45-47`; `notes_view_state.go:128-140`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| notes listed | 3 | constructed example |
| notes after one delete | 2 | `Delete`, `notes_controller.go:144-163` |
| rows edited in place | 1 | `noteRow`, `notes_page.go:57-103` |
| fields kept on edit | time and source app | `saveNoteEdit` reuses the note, `notes_controller.go:115-142` |
| deleted identity kept | `call the plumber` | struck line; no row in the list |

### Not expanded in this deep dive

The stage does not draw the empty state, the shortcut editor, the source app icon, or the toast after a delete. It also leaves out the full 1.x note system (titles, status, priority, Obsidian and Reminders export), which this build does not have.

### Next

The notes story ends here.
