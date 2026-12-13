## Step 1 · One card, four parts

> **In one line:** A notice is one card at the foot of the sidebar: a severity icon, a title, up to three short lines, an action, and a dismiss ×; the newest card sits whole on top and up to two older cards peek under it.

- A card has a severity icon, a title, up to three summary lines (or a three-line body), an optional action button, and a × at its top right.
- The newest card shows whole; up to two older cards show only their foot under it.
- The stack only appears when there is at least one notice; an empty centre draws nothing.

### What the card holds

`noticeCard` draws one notification as a column: a severity icon and colour (`icons.InfoCircle` / `DangerCircle` / `DangerTriangle` / `CheckCircle`), the title in at most two lines with an ellipsis, then either the `Summary` lines (an announcement) or the `Body` in at most three lines, then an action label when the notification has a link, and a × that calls `dismissNotice` (`Voxt/shell_notices.go:51-133`). The severity codes are `info`, `warning`, `error`, `success` (`Voxt/shell_notices_view_state.go:13-32`); the view maps each to an icon and colour.

`noticeStack` draws the newest card and up to `noticeLayers = 2` older cards as thin feet under it, each narrower and fainter, with a "N notifications" line and a Clear all when there is more than one (`Voxt/shell_notices.go:23-49`). With no notices the stack draws nothing (`:25-27`).

The example on the stage is a paused download: a warning icon, the title `Download paused`, the model `Qwen3-ASR 1.7B`, and a `Download` action that resumes it. That matches the fixture `Download paused` with a resume action for an available release (`Voxt/shell_fixture_test.go:71`; `Voxt/updates_github.go:65-69`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| older cards peeking | 2 | `noticeLayers`, `shell_notices.go:14-16` |
| title lines | 2 | `MaxLines(2)` on the title, `shell_notices.go:71` |
| summary lines | 3 | `announcementSummaryLines`, `shell_notices_view_state.go:76-77` |
| body lines | 3 | `MaxLines(3)` on the body, `shell_notices.go:93` |

### Not on the stage

The stage does not draw the tooltip on the × ("Dismiss"), the hover states, or an announcement's full Markdown body; the paused-download card is one constructed example.

### Next

The centre does not keep every notice; Step 2 is the short list it keeps and what happens when the same problem arrives twice.

## Step 2 · Newest 200, the same problem once

> **In one line:** The list keeps the newest 200 notifications; the three rows are a drawing of its top three. A 201st pushes #198 off those rows (it is fourth now, still stored) and cuts the true oldest, #1.

- Start at 198. #199 arrives, then #200, so the list holds 200.
- A 201st, #201, arrives. The list is full: it takes 201 for that step, then the trim cuts its oldest, #1, and it is back to 200.
- The drawing still shows three: #201 enters, and #198 drops to fourth place; it is not deleted.
- Posting #200 again moves that card back to newest and replaces its text; no second card.

### The drawn rows, and the list behind them

`notify.Max = 200` bounds the centre (`Voxt/internal/notify/notify.go:27`). `Post` removes any entry with the same ID, inserts the new one at the front, and when the slice is longer than `Max` keeps only `c.items[:Max]`, the newest-first prefix (`notify.go:121-126`). The entry it deletes is the oldest in the whole list, not the third row drawn on the stage. In the code the insert and the trim happen inside one locked `Post`, so no other reader ever sees 201; the stage splits them into two frames so you can see which operation removes what.

The three rows are a drawing, not the app's stack: they expand the newest three list entries to full rows so their IDs and order are readable. The app's stack draws only `notices[0]` as a full card and up to `noticeLayers = 2` entries as thin feet under it (`Voxt/shell_notices.go:28-29,49-58`). The popover calls the same `noticeStack` and then adds a Settings row (`Voxt/shell_notices.go:118-133`), so entries 4 to 200 stay in the centre's slice but are never drawn. A new card enters these rows and one leaves them, but leaving them does not delete anything.

The stage plays one explicit sequence: base 198, then `#199` (count 199), then `#200` (count 200), then `#201` (`#198` leaves the three rows for fourth place, count 201, one over), then the trim (the oldest `#1` is cut, count 200), then the same `#200` again (it moves back to newest and its card text changes, count still 200). The counter, the three rows, the cut row and the oldest row at the bottom are all read from that same sequence.

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| base count | 198 | constructed example |
| after `#199` | 199 | constructed example |
| after `#200` | 200 | 198 + 2, constructed example |
| after `#201` | 201, one over; `#198` now fourth | insert before the trim, `notify.go:122-123` |
| after the trim | 200; oldest `#1` cut | trim `c.items[:Max]`, `notify.go:124-126` |
| after `#200` again | 200; it moves to newest and its card is replaced | `Post`/`noticePosted`, `notify.go:110-132` |

### Not on the stage

The stage does not draw all 198 entries; it draws the newest three as full rows, the old bottom entry, and the counter. The popover belongs to Step 4 and is not drawn here; it opens that same stack, not entries 4 to 200. The "unread" flag is not drawn, because the rail dot in Step 4 counts notices, not unread ones.

### Next

A card lives or dies with the centre; Step 3 is which cards survive a restart.

## Step 3 · Saved, except errors

> **In one line:** Info, success and warning notices are written to the notifications document and reloaded at the next start; an error notice stays only in memory for its session and is filtered out before saving.

- Before the restart there are four cards in one list: info, success, warning and error.
- Saving happens before the restart: posting a notice whose severity is not error schedules a save. That save copies the current list, filters errors from the copy, and writes that filtered copy to the notifications file, so the file holds info, success and warning and leaves the error out; the in-memory list is not changed.
- On restart the file is read back: the first three come back; the error card does not.
- The reason is the save filter: a notification is kept unless its severity is error.

### The save filter and reload

`Open` reads the `notifications` document into the centre at start (`Voxt/internal/notify/notify.go:56-69`). `Post` calls `save` only for a kept notice, so an error post never schedules a write by itself (`notify.go:110-132`). `save` clones the current list and filters the clone (`slices.DeleteFunc(slices.Clone(c.items), … !kept)`, `notify.go:85-93`), then writes that filtered copy to `DocKey = "notifications"` (`notify.go:50`) in a background goroutine; the in-memory list itself is not changed. An error notification therefore belongs to the session that posted it and is gone after a restart.

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| cards before restart | 4 (info, success, warning, error) | constructed example |
| cards after restart | 3 | the error is not `kept`, `notify.go:72` |
| document key | `notifications` | `DocKey`, `notify.go:50` |

### Not on the stage

The stage shows the four before-restart cards, the saved file as three names, the restart reading that file, and then the text "3 came back"; it does not draw the document's JSON or the background save goroutine.

### Next

Step 4 is the dot that tells you notices are waiting, and the two ways to clear them.

## Step 4 · The dot, the × and Clear all

> **In one line:** The Settings icon shows a dot while any notice exists; clicking it opens the same stack, the newest card carries the × and removing it brings the next card up, and Clear all removes them all, closes the popover and the dot goes.

- With three notices the Settings icon shows a dot; clicking it opens the stack in a popover, and opening does not clear the dot.
- Only the newest card, A, carries the ×. Pressing it removes A, and B rises as the newest with its own ×; the count stays above zero, so the dot stays.
- Clear all (shown when there is more than one card) removes them all, closes the popover, and the dot goes when the list is empty.

### The dot, the × and Clear all

`railItem` gives the Settings icon a dot labelled `notices` while `state.NoticesCount > 0`, and clicking it opens `noticePopover` instead of navigating (`Voxt/shell_nav.go:169-197`); the popover is the stack plus a Settings row (`Voxt/shell_notices.go:116-133`). The stack draws only the newest card whole, with its ×, and the older cards as feet under it with no × (`noticeStack`, `shell_notices.go:23-49`; `noticeCard`, `:51-133`). Opening the popover only sets `noticesOpen`; it does not change the count, so the dot stays. Pressing the × calls `dismissNotice(n.ID)`, which removes that card by id (`Voxt/shell_notices_controller.go:66-77`); `clearNotices` removes them all, closes the popover (`a.noticesOpen = false`) and empties the list, so the dot goes (`:79-90`). Clear all shows only when there is more than one card (`shell_notices.go:30-45`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| dot condition | at least one notice | `NoticesCount > 0`, `shell_nav.go:182-190` |
| Clear all appears | more than one card | `len(notices) > 1`, `shell_notices.go:30-45` |
| popover after Clear all | closed | `noticesOpen = false`, `shell_notices_controller.go:79-90` |

### Not on the stage

The stage does not draw the Settings page the popover's last row opens, nor the tooltip on the ×. The app draws the older cards as feet under the newest, so they carry no ×; the stage draws A, B and C as labelled rows so the example stays readable, and only the newest row carries the ×. The three cards are one constructed example.

### Next

This is the last appendix; the book ends here.
