## Step 1 · One key, one session

> **In one line:** A single tap of right ⌘ starts a note: a normal Transcribe session with a note flag, so it uses the same microphone and cleanup as a dictation.

- The note shortcut defaults to a single tap of right ⌘, not a chord.
- In an older settings document that already used right ⌘ for another shortcut, the note key starts off; the Notes page offers Off, presets and Custom.
- While a session is recording, the note key does not start a second note; it is an ordinary stop (with Strict shortcuts on, only the recording session's own key stops).

### What the stage shows

The stage draws one large right ⌘ key. The first tap highlights it and opens a card labelled `NOTE SESSION`, with the same microphone and the same cleanup as a dictation and the flag `note: true`. A second tap of the same key stops it, because the recording session's own key is always a stop. A side card shows the upgrade case: an older settings document that already used right ⌘ for another shortcut leaves the note key empty, and the Notes page says how to set one.

### Where the code does it

`Features.Note` is a `Hotkey`; its default is `DefaultNote = "RightCommand"` with `TriggerTap` (`Voxt/internal/settings/settings.go:396-398,416`). The trigger is fixed to a single tap: the behaviour note calls it `单按` and says an empty key means off (`Voxt/docs/behavior.md` §5.33). A document from before the note key gets that default; `migrateNoteKeys` blanks it when an old shortcut already taps right ⌘ (`settings.go:545-560`). A current document's conflict is only reported by `hotkey.Check`, not blanked here.

`Route` decides what a press does by the session phase (`Voxt/internal/hotkey/route.go:58-84,125-145`): in Idle or Composing a tap starts the feature's session; in Recording a binding becomes `Stop`, and with Strict shortcuts on only the recording session's own feature does. The hotkey handler turns a note start into `session.StartRequest{Kind: store.KindTranscribe, Note: true}` and starts it directly; a note is never a Try (`Voxt/session_hotkeys.go:202-214`). The Notes page's shortcut row lists presets, Off and Custom, and writes "Set a shortcut to record notes." when the key is empty (`Voxt/notes_page.go:105-148`; `Voxt/notes_view_state.go:112-140`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| default key | `RightCommand` | `DefaultNote`, `settings.go:396-398` |
| conflict blanking | older documents only | `migrateNoteKeys`, `settings.go:545-560` |
| trigger | one tap | `TriggerTap`, `settings.go:416`; `behavior.md` §5.33 |
| taps to start | 1 | constructed example following `Route` |
| taps to stop | 1 | the session's own key in Recording, `route.go:133-145` |

### Not expanded in this deep dive

The stage does not list every preset, the custom key recorder, or the "other ActNow app uses this key" warning; those live on the Notes page and in `hotkey.Check`. It does not draw the recording overlay.

### Next

The session is the same as a dictation. Step 2 is the one place where it differs: where the finished words go.

## Step 2 · Saves instead of typing

> **In one line:** A finished dictation types its words where the cursor is; a finished note is written as one row in the notes table instead, and that row leaves no History entry and no recording.

- One spoken sentence, `buy oat milk`, has two destinations.
- Transcribe puts the text at the cursor in the app you are using.
- A note writes one row with `id`, `text`, `created_at` and `app_name`; the notes page reloads and the overlay says "Saved to Notes".

### What the stage shows

The same sentence sits at the top. The left branch, Transcribe, shows the text in a field with the caret at its end, labelled "typed where the cursor is". The right branch, Save a note, shows one notes row: `id`, `text`, `when` and `from` (the code calls the last two `created_at` and `app_name`). A line under it says `no History row · no recording`; the History panel is not drawn on this branch, because nothing goes into it.

### Where the code does it

`finish` branches on the request (`Voxt/internal/session/run.go:348-362`): an empty result or a Try ends; a note calls `saveNote`; everything else goes to delivery. `saveNote` writes `store.Note{ID: r.id, Text: result, CreatedAt: the session's start, AppName: the target app's name}` to the notes store with a ten-second timeout (`run.go:503-510`). The store trims the text and rejects an empty note (`Voxt/internal/store/sqlitestore/notes.go:17-31`).

`inHistory` returns false for a note whose status is Done and whose recognition did not fail; `keepsRecording` then also says false, because it first needs an entry (`run.go:577-596`). So a saved note writes no History row and keeps no WAV. When the session ends the shell reloads the Notes page and shows the green "Saved to Notes" notice (`Voxt/session_link.go:399-401,426-427`). If `saveNote` fails, `finish` sets a degraded problem, the result goes to an answer card instead, and the success notice is not shown (`run.go:356-362`; `session_link.go:402-427`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| fields in a note row | 4: `id`, `text`, `created_at`, `app_name` | `store.Note`, `sqlitestore/notes.go:17-31` |
| History rows written | 0 | `inHistory` for a saved note, `run.go:577-586` |
| recordings kept | 0 | `keepsRecording`, `run.go:588-596` |
| save timeout | 10 s | `saveNote`, `run.go:508` |

### Not expanded in this deep dive

The stage does not draw the SQL statement or the answer card a failed save falls back to. It does not show the note's raw audio, because a saved note keeps none.

### Next

A saved note is the clean path. Step 3 is the other one: recognition fails or you cancel.

## Step 3 · Failure leaves a History row

> **In one line:** A note that is cancelled or whose recognition fails is not saved as a note; it becomes one History row with its recording, so Retry can run it again and update that row only.

- The SAVED panel is the success path: one note row appears, History is empty, no recording is kept.
- The FAILED OR CANCELLED panel is a separate example: the note stays absent, one History row appears with its recording, and that row carries Retry.
- Retry updates the History row; it never writes to the notes table. Clearing History deletes History rows only, so notes stay.

### What the stage shows

Two labelled panels, each with its own ending. `SAVED` shows the note row and, under it, an empty History with a dashed "no recording kept". `FAILED OR CANCELLED` shows the note as a dashed outline (not saved) and one History row with a small "recording kept for retry"; the Retry line appears on that same row. A footnote says clearing History keeps notes.

### Where the code does it

`inHistory` keeps the entry when the status is not Done or when recognition failed; `keepsRecording` keeps the WAV when recognition failed or the user cancelled (`Voxt/internal/session/run.go:577-596`). `keep` writes that entry, including `RawText`, `Result`, the app and the timings, and copies the PCM to a history WAV (`run.go:513-575`). The History row's Retry action calls `manager.Retry` on that entry (`Voxt/session_link.go:416-418`; `Voxt/history_retry.go:27-59`), and the retry runs a `historyRetry` session that owns the entry (`run.go:72-74`). The notes writer runs only for `req.Note` (`run.go:356-362`), so Retry never reaches the notes table.

Clearing History runs `DELETE FROM history` (optionally by kind) and returns the audio names it removed (`Voxt/internal/store/sqlitestore/history.go:216-230`). Notes are in their own `notes` table (`Voxt/internal/store/sqlitestore/notes.go`), so clearing History keeps them, as the changelog says (`Voxt/CHANGELOG.md`, the Notes entry).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| note rows added on failure | 0 | no `saveNote` on this path, `run.go:348-362` |
| History rows on failure | 1 | `inHistory` + `keep`, `run.go:577-586,513-575` |
| recordings kept on failure | 1 | `keepsRecording`, `run.go:588-596` |
| Retry target | the History row | `history_retry.go:27-59` |

### Not expanded in this deep dive

The stage does not draw the seven-day retry retention, the cancel button, or the History page's other actions; those are Ch. 9. It does not draw the case where the Final fails but live text exists; that note can still be saved, and the failed Final also leaves a History row with the recording (`behavior.md` §5.33).

### Next

Step 4 is the page those saved rows appear on.

## Step 4 · The Notes page

> **In one line:** The Notes page lists notes newest first with their time and source app; Copy, Edit and Delete act on one row, and Edit writes back into the same note without changing its time or app.

- Three notes appear, newest first; each shows its text, `2 min ago · Notes`, and Copy, Edit and Delete.
- Edit opens the row in place; Save changes only the text and writes back the same note; Cancel changes nothing.
- Delete removes one note: the count drops from 3 to 2. Clearing History elsewhere leaves these notes.

### What the stage shows

A page header `NOTES · 3`, the shortcut line `Shortcut: right ⌘`, and three rows. The first row opens a text box with Save and Cancel; after Save it shows `buy oat milk soon` with the same time and source app. The second row is deleted, and a line says `one note deleted: 2 notes left`.

### Where the code does it

`List` orders by `created_at DESC, id DESC` (`Voxt/internal/store/sqlitestore/notes.go:34-43`). The view state builds each row from the note's text, `uitext.TimeAgoFor`, and `AppName`, and adds the Copy/Edit/Delete labels (`Voxt/notes_view_state.go:95-110`). `noteRow` draws the text, the time and app, and the three buttons; Edit opens a 2–8 line text area with Save and Cancel (`Voxt/notes_page.go:57-103`). `saveNoteEdit` finds the stored note, changes only its text, and writes it back, so the time and app are unchanged (`Voxt/notes_controller.go:115-142`). Delete calls the same notes store and shows a confirmation notice (`notes_controller.go:144-163`). With no notes the page says `No notes yet` and how to record; when the key is off it says to set one (`notes_page.go:45-47`; `notes_view_state.go:128-140`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| notes listed | 3 | constructed example |
| notes after one delete | 2 | `Delete`, `notes_controller.go:144-163` |
| rows edited in place | 1 | `noteRow`, `notes_page.go:57-103` |
| fields kept on edit | time and source app | `saveNoteEdit` reuses the note, `notes_controller.go:115-142` |

### Not expanded in this deep dive

The stage does not draw the empty state, the shortcut editor, the source app icon, or the toast after a delete. It also leaves out the full 1.x note system (titles, status, priority, Obsidian and Reminders export), which this build does not have.

### Next

This is the last appendix; the book ends here.
