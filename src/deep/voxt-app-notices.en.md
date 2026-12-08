## Step 1 · One card, four parts

> **In one line:** A notice is one card at the foot of the sidebar: a severity icon, a title, up to three short lines, an action, and a dismiss ×; the newest card sits whole on top and up to two older cards peek under it.

- A card has a severity icon (info, success, warning or error), a title, up to three summary lines (or a three-line body), an optional action button, and a × at its top right.
- The newest card shows whole; up to two older cards show only their foot under it.
- The stack only appears when there is at least one notice; an empty centre draws nothing.

### What the card holds

`noticeCard` draws one notification as a column: a severity icon and colour (`icons.InfoCircle` / `DangerCircle` / `DangerTriangle` / `CheckCircle`), the title in at most two lines with an ellipsis, then either the `Summary` lines (an announcement) or the `Body` in at most three lines, then an action label when the notification has a link, and a × that calls `dismissNotice` (`Voxt/shell_notices.go:51-133`). The severity codes are `info`, `warning`, `error`, `success` (`Voxt/shell_notices_view_state.go:13-32`); the view maps each to an icon and colour.

`noticeStack` draws the newest card and up to `noticeLayers = 2` older cards as thin feet under it, each narrower and fainter, with a "N notifications" line and a Clear all when there is more than one (`Voxt/shell_notices.go:23-49`). With no notices the stack draws nothing (`:25-27`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| older cards peeking | 2 | `noticeLayers`, `shell_notices.go:14-16` |
| title lines | 2 | `MaxLines(2)` on the title, `shell_notices.go:71` |
| summary lines | 3 | `announcementSummaryLines`, `shell_notices_view_state.go:76-77` |
| body lines | 3 | `MaxLines(3)` on the body, `shell_notices.go:93` |

### Not on the stage

The stage does not draw the tooltip on the × ("Dismiss"), the hover states, or an announcement's full Markdown body; it shows one constructed download notice. The exact icon glyphs are simplified.

### Next

The centre does not keep every notice; Step 2 is the short list it keeps and what happens when the same problem arrives twice.

## Step 2 · Newest 200, the same problem once

> **In one line:** The centre keeps at most 200 notices, newest first; a full list drops its oldest when another arrives, and posting a notice with the same ID replaces that card instead of adding a second.

- The list holds at most 200; when a 201st is posted, the oldest drops off the bottom.
- Posting a notice whose ID already exists replaces that card and marks it unread, so a repeated problem shows once.
- The order is newest first, so the card on top is always the most recent.

### The list rule

`notify.Max = 200` bounds the centre (`Voxt/internal/notify/notify.go:34-40`). `Post` fills the ID and time, defaults the severity to info, sets `Read = false`, and replaces an existing notification with the same ID instead of appending a second (`notify.go:100-130`); the shell's `noticePosted` does the same on its snapshot so the sidebar updates at once (`Voxt/shell_notices_controller.go:51-59`). The stack renders the newest first, which is the slice order the centre keeps.

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| most kept | 200 | `Max`, `internal/notify/notify.go:34-40` |
| on a 201st | oldest drops | `Max` cap in `Post`, `notify.go:120-130` |
| same ID | replaces the card | `Post`/`noticePosted`, `notify.go:100-130`, `shell_notices_controller.go:51-59` |

### Not on the stage

The stage does not draw the actual 200 entries; it shows a four-card window and a counter. The "unread" flag is not drawn, because the rail dot in Step 4 counts notices, not unread ones.

### Next

A card lives or dies with the centre; Step 3 is which cards survive a restart.

## Step 3 · Saved, except errors

> **In one line:** Info, success and warning notices are written to the notifications document and reloaded at the next start; an error notice stays only in memory for its session and is filtered out before saving.

- Before the restart there are four cards: info, success, warning and error.
- On restart the first three come back; the error card does not.
- The reason is the save filter: a notification is kept unless its severity is error.

### The save filter and reload

`Open` reads the `notifications` document into the centre at start (`Voxt/internal/notify/notify.go:52-88`). `save` keeps only notifications whose severity is not error (`kept` at `notify.go:66-70`, used in `save` at `notify.go:73-96`) and writes them to `DocKey = "notifications"` (`notify.go:48`). An error notification therefore belongs to the session that posted it and is gone after a restart.

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| cards before restart | 4 (info, success, warning, error) | constructed example |
| cards after restart | 3 | the error is not `kept`, `notify.go:66-70` |
| document key | `notifications` | `DocKey`, `notify.go:48` |

### Not on the stage

The stage shows a restart arrow and the two lists but not the document's JSON or the background save goroutine; the four cards are one constructed example.

### Next

Step 4 is the dot that tells you notices are waiting, and the two ways to clear them.

## Step 4 · The dot, the × and Clear all

> **In one line:** The Settings icon shows a dot while any notice exists; clicking it opens the same stack in a popover with Settings under it, × removes one and Clear all empties the rest, and a request's own result is a separate answer card.

- A dot on the Settings icon means there is at least one notice; clicking the icon opens the stack (with Settings under it), not the Settings page.
- × removes one card and the next rises; Clear all appears when there is more than one and empties them, and the dot goes when the list is empty.
- Things that raise a card: a script reading the history under a new name (Ch. 33), a finished download or a ready update, a stopped helper. Each card carries its own action.

### The dot and the two ways to clear

`railItem` gives the Settings icon a dot labelled `notices` while `state.NoticesCount > 0`, and clicking it opens `noticePopover` instead of navigating (`Voxt/shell_nav.go:169-197`); the popover is the stack plus a Settings row (`Voxt/shell_notices.go:116-133`). `dismissNotice` removes one card (`Voxt/shell_notices_controller.go:66-77`); `clearNotices` removes them all and closes the popover (`:79-90`); Clear all shows only when there is more than one card (`shell_notices.go:30-45`).

A card's action comes from its link: `Restart helper`, `Restart Voxt`, `Open Speech models`, `Open Language models`, `Import`, `What's new`, `Download`, `Complete setup`, or `Open` (`Voxt/shell_notices_view_state.go:87-130`), and `cardAction` routes each (`Voxt/shell_notices_controller.go:194-224`). The history-door card for a first-seen script name is the one from Ch. 33; a finished download or update is Ch. 11; a stopped helper is Ch. 30. An answer card is a different thing: it belongs to one request and holds that request's result (Ch. 19), while a notice is app-wide and stays until it is dismissed or cleared.

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| dot condition | at least one notice | `NoticesCount > 0`, `shell_nav.go:182-190` |
| Clear all appears | more than one card | `len(notices) > 1`, `shell_notices.go:30-45` |
| action labels | 9 possible | `cardActionLabelFor`, `shell_notices_view_state.go:87-130` |

### Not on the stage

The stage does not draw the Settings page the popover's last row opens, nor every action label; it shows a settings icon with a dot, a three-card stack, and one constructed download notice with its Download action.

### Next

This is the last appendix; the book ends here.
