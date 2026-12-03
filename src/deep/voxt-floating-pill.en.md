## Step 1 · One window, five modes

> **In one line:** While a session runs, one floating window changes what it shows: hidden, recording, working, a notice, or an answer card.

### On the stage

- **The pill** at the top is the same box in every phase; only its contents change.
- **Hidden** shows nothing. **Recording** shows the feature's icon, the waveform and, once words arrive, one line of live text.
- **Working** replaces the waveform with five loading dots while the model thinks. **Notice** is the icon and one short line, such as a shortcut to fix.
- **Answer** is the answer card, the only mode that is a different, larger window (Ch. 19).
- The list under the pill names the five modes and highlights the current one.

### In code

The mode is one field, `overlayMode`, with five values: `ovHidden`, `ovRecording`, `ovWorking`, `ovNotice` and `ovAnswer` (`Voxt/overlay.go:15-22`). The window draws `overlayPill` for the first four and the card view for `ovAnswer`; the same session snapshot drives all five, so the pill does not rebuild on each change.

### Next

The pill is small when it has no text. Step 2 adds up its parts to the exact size.

## Step 2 · The compact pill is 148 × 48

> **In one line:** The pill without text is 148 wide and 48 tall, and every number comes from its parts.

### On the stage

- **The row** is the icon slot (16), the gap (10) and the waveform slot (94): 16 + 10 + 94 = 120.
- **The padding** is 14 on each side, so the pill is 120 + 14 + 14 = 148 wide.
- **The height** is the row (28) plus 10 above and 10 below: 28 + 10 + 10 = 48.
- **The waveform** is drawn inside its 94 slot; the icon inside its 16 slot.

### In code

The geometry lives in `Voxt/internal/overlay/layout/layout.go`: `IconSlot = 16`, `Gap = 10`, `WaveSlotW = 94`, `RowH = 28`, `PillPadX = 14`, `PillPadY = 10` (`:41-50`), and `PillW = RowW + 2*PillPadX`, `PillH = RowH + 2*PillPadY` (`:51-52`). The face is drawn as a border box, so the 1-unit hairline is subtracted from the padding (`:31-37`), which keeps the icon and waveform centred to within one unit (`docs/behavior.md` §5.18e).

### Next

When live words arrive the pill gets a second row. Step 3 shows the new height and width.

## Step 3 · Words make it 76 tall, up to 300 wide

> **In one line:** One line of text makes the pill 76 tall and as wide as the text, up to 300; the default wraps it in a 500-wide box up to ten lines.

### On the stage

- **Height** with one line: row 28 + gap 8 + line 16 + pad 12 + pad 12 = 76.
- **Width** follows the text: the text is at most 260 wide, plus pad 20 on each side, so at most 300.
- **The default** (`LiveLines`) wraps the text at 480 from the first word, in a 500-wide box, and grows by 16 a line up to ten lines; past ten it scrolls.
- Before the first word the multi-line box is already 500 wide, so the pill does not jump when text starts.

### In code

`LivePadX = 20`, `LivePadY = 12`, `LiveGap = 8`, `LineH = 16`, `LiveTextW = 260`, `LiveMaxW = LiveTextW + 2*LivePadX = 300`, `LiveH = RowH + LiveGap + LineH + 2*LivePadY = 76` (`Voxt/internal/overlay/layout/layout.go:57-65`). The multi-line face uses `LinesTextW = 480`, `LinesW = LinesTextW + 2*LivePadX = 500` and `LinesMax = 10` (`:70-72`). The view measures the real text and resizes the window on the next main-loop pass (`Voxt/overlay_size.go`), so the width fits the words instead of stepping in fixed sizes (`docs/behavior.md` §5.18e).

### Next

Text can arrive faster than a person reads. Step 4 shows the pace the card uses to show it.

## Step 4 · Drafts show at a steady pace

> **In one line:** The card shows a streaming answer at 30–160 characters a second, a frame every 33 ms, and catches up within about a second when the model ends.

### On the stage

- **Three numbers** for the constructed example: the model wrote 340 characters, the card shows 200, so 140 are left.
- **The rate** is what is left over the catch-up second, clamped to 30–160: 140 ÷ 1 s = 140 a second, inside the range.
- **Each frame** is 33 ms, so the next frame adds about 140 × 0.033 ≈ 5 characters.
- **When the model ends**, the rate becomes at least twice what is left (and at least 160), so the rest arrives in about a second instead of all at once.

### In code

`overlay_stream.go` sets `revealFrame = 33 * time.Millisecond`, `revealMin, revealMax = 30.0, 160.0` and `revealCatchUp = time.Second` (`:16-21`). `revealRunes` computes `rate = min(max(left/revealCatchUp, revealMin), revealMax)`; once the model is not live it uses `max(2*left/revealCatchUp, revealMax)` so the tail finishes in about a second (`:27-35`). This arrived with #3836: a fast model sent many chunks a second and the card jumped on every one.

### Next

Sometimes the pill waits before any words. Step 5 shows the two things it can wait for.

## Step 5 · What the pill waits for

> **In one line:** For the first 0.4 s the pill says nothing; then it tells a silent microphone that sound is not recorded, or a starting model that the text will come late.

### On the stage

- **The first 0.4 s**: a short wait is not worth a word, so the pill shows the normal recording look.
- **Mic silent** (`WaitMic`): the microphone has given no audio yet, so what you say now is not recorded; the pill warns to fix the microphone.
- **Model starting** (`WaitModel`): the speech model is still starting; the recording goes on and is sent once it is ready, so the live text comes late. There is nothing to fix.

### In code

`Voxt/internal/session/wait.go` defines `WaitMic` (`:14`) and `WaitModel` (`:19`); `waitOf` returns nothing before `Config.WaitNote` has passed, then `WaitMic` while recording with no audio (`s.HeardAt.IsZero()`), then `WaitModel` while the speech model is opening, during recording or recognizing (`:24-38`). `DefaultWaitNote = 400 * time.Millisecond` (`Voxt/internal/session/session.go:373`). The `wait.go` comment records that the microphone wait is normally 150–400 ms, and was 5.9 s once when three models loaded.

### Next

Near a limit the pill also speaks. Step 6 shows the length and upload-size warnings.

## Step 6 · Warnings before the limits

> **In one line:** In the last minute before the length limit the pill counts down, and from 30 s before the upload size it says the sound goes in pieces; the length limit is checked first.

### On the stage

- **Length**: at 9:18 of a 10:00 limit the pill says the recording stops in 0:42. The warning is the last 60 s, and the time left counts down.
- **Upload size**: from 30 s before the 13:00 limit it says the sound will be sent in pieces; after the limit passes it says it is over and still sent in pieces.
- **Order**: if both are near, the length limit's countdown shows, because it is checked first.
- **Only while recording**: once the recording stops, no limit note shows.

### In code

`limitNoteFor` (`Voxt/session_overlay_state.go:251-264`, #3840) returns "" unless the session is recording. It then checks, in order: the length limit within one minute, returning "The length limit stops the recording in <clock>"; the upload size already passed, returning "Over the upload size limit…"; the upload size within 30 s, returning "Near the upload size limit…". The pill takes the first non-empty note, so the length limit wins when both apply.

### Next

The pill shows what the recording is doing, and a few of its warnings come from the settings page. The next page opens the one page behind every switch.
