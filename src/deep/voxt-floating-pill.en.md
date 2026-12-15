## Step 1 · One overlay window, five modes

> **In one line:** While a session runs, one overlay window draws one of five modes: hidden, recording, working, a notice, or the answer card.

### On the stage

- **The window** at the top is the same box in every phase; only what it draws changes.
- **Hidden** draws nothing. **Recording** draws the feature's icon, the waveform and one line of live text. **Working** replaces the waveform with five loading dots.
- **Notice** draws its own one-line view (`overlayNotice`), not the recording pill. **Answer** draws the answer card in the same window; by default the pill and the card share this overlay window.
- **A second small window** appears only when a kept answer card holds the main window and a new Transcribe pill runs: that pill shows in the second window, and the card is never moved.
- The list under the window names the five modes and highlights the current one.

### In code

The mode is one field, `overlayMode`, with five values: `ovHidden`, `ovRecording`, `ovWorking`, `ovNotice` and `ovAnswer` (`Voxt/overlay.go:15-22`). The choice among them comes from the session snapshot in `overlayModeNow` (a card, a notice, a live recording, a live other state, or hidden; `Voxt/session_overlay_window.go:104-132`). Drawing dispatches on the mode: `ovNotice` draws `overlayNotice`, `ovAnswer` draws `overlayCard`, and the rest draw `overlayPill` (`overlay.go:119-140`). The pill and the card share one overlay window by default, which is why `sessionOverlayWindowOptions` leaves `StateKey` empty. A kept answer card can stay in that window while a new Transcribe run opens; its pill then shows in a second small window (`pillModeNow`, `session_overlay_window.go:145-165`; `session_pill_window.go`).

### Next

The pill is smallest when it has no text and the setting keeps live text on one line. Step 2 adds up that face.

## Step 2 · The empty single-line pill is 148 × 48

> **In one line:** With the single-line setting and no title, time or app name, the empty pill is 148 wide and 48 tall.

### On the stage

- **This face is a special case.** It needs `Overlay.LiveLines` off (single-line), no live text, and a minimal row: no feature title, no time, no app name, no capsules.
- **The row** is the icon slot (16), the gap (10) and the waveform slot (94): 16 + 10 + 94 = 120.
- **The padding** is 14 on each side: 120 + 14 + 14 = 148 wide. **The height** is the row (28) plus 10 above and 10 below: 28 + 10 + 10 = 48.
- The default setting is not this shape; Step 3 shows the multi-line default.

### In code

The geometry is in `Voxt/internal/overlay/layout/layout.go`: `IconSlot = 16`, `Gap = 10`, `WaveSlotW = 94`, `RowH = 28`, `PillPadX = 14`, `PillPadY = 10` (`:41-50`), and `PillW = RowW + 2*PillPadX`, `PillH = RowH + 2*PillPadY` (`:51-52`). This is the single-line branch with no text: `model.Width = row + 2*PillPadX`, `model.Height = PillH` (`Voxt/overlay_size.go:180-183`). The row is not always 120: `recordingPillRow` adds the feature title, the time, the app name (`SceneText`) and capsules (`overlay_size.go:45-83`), and the live width uses the wider of the row and the text (`LiveWidth`, at most `LiveTextW = 260` for the text) plus 40, so it is not capped at 300 when the row is wider (`layout.go:129-141`, `overlay_size.go:192-207`). The default `Overlay.LiveLines` is true (`Voxt/internal/settings/settings.go:386`), so the multi-line face below is what most users see.

### Next

The default reserves a line before any word. Step 3 shows that face and how it grows.

## Step 3 · The default multi-line face: 520 × 76, then grows

> **In one line:** With the default multi-line setting the pill is 520 wide and 76 tall before words, and grows 16 a line up to ten lines.

### On the stage

- **Before any word** the face is already 520 wide and 76 tall; it reserves one line so the first word does not resize it.
- **Each added line** adds 16: 76 for one line, 108 for three, 220 for ten.
- **Past ten lines** the box stops growing and the text scrolls inside it; Step 4 draws that.
- **Single line instead:** the width is the wider of the row and the text (at most 260) plus 40; the row can add title, time and app name.

### In code

With `Overlay.LiveLines` true, `overlay_size.go:170-185` sets `model.Width = layout.LinesW` (`LinesTextW = 480` plus two `LivePadX = 20`, so 520) and `model.Height = layout.LinesHeight(textHeight)`; with no text or a hint it uses `LinesHeight(0)`, which is `RowH + LiveGap + max(0, LineH) + 2*LivePadY = 76` (`Voxt/internal/overlay/layout/layout.go:143-148`). `LinesMax = 10` (`:70-72`). Text past ten lines does not make it taller; it scrolls inside the box (Step 4). The single-line branch uses `LiveWidth(row, text) = max(row, min(text, LiveTextW)) + 2*LivePadX` (`layout.go:134-140`).

### Next

Past ten lines the text scrolls and follows the newest words. Step 4 shows scrolling up to earlier lines.

## Step 4 · Past ten lines the box scrolls

> **In one line:** The face grows 16 a line up to ten lines, 220 tall. Past that it keeps all the text in a scroll view, follows the newest words, and scrolls up to read earlier lines.

### On the stage

- **Eight lines** make the box 188 tall: 28 + 8 + 8 × 16 + 12 + 12.
- **Ten lines** make it 220: 28 + 8 + 10 × 16 + 12 + 12. This is the tallest it gets.
- **While following** the newest words sit at the bottom, so the visible window is the last ten; earlier lines are still there, above the window.
- **Scrolled up** the window shows earlier lines and the scrollbar thumb moves up.
- **New words while scrolled** keep arriving: the total rises from 12 to 13, but the window stays on lines 1–10, so the count below the window grows from 2 to 3.
- The number on each row is the line's place in the spoken text, so you can see the window move over the same lines.

### In code

`LinesHeight` caps the measured height at `LinesMax*LineH = 160` px: `lines := min(int(math.Ceil(float64(text))), LinesMax*LineH)`, then `RowH + LiveGap + max(lines, LineH) + 2*LivePadY`, so the box reaches `28 + 8 + 160 + 24 = 220` and stops (`Voxt/internal/overlay/layout/layout.go:143-148`; `LinesMax = 10` at `:69-72`). `liveLines` puts the full text in a `ui.Scroll` box with `MaxHeight = LinesMax * LineH`; it follows the newest words while `follow` is true, and `follow` is set from whether the last frame sat at the end (`l.follow = l.st.Y >= l.st.MaxY-1`), so a wheel up stops the follow and the text stays where you put it. Scrolling back to the end resumes it (`Voxt/overlay_face.go:198-229`). `TestLiveLinesScroll` scrolls up, adds new words and asserts the view did not move, then scrolls to the end and asserts it follows again (`Voxt/live_text_test.go:341-380`). `behavior.md §5.18g` describes the same: past ten lines the wheel scrolls up to earlier words. The pill stops letting the mouse through once the text overflows, so the wheel can reach it. This step does not expand how the scroll view clips the rows on screen or how wheel events are routed; it covers only the end-follow rule.

### Next

The box can be tall, but the words can arrive faster than a person reads. Step 5 shows the pace, including the tail after the model ends.

## Step 5 · The pace, and the tail after the model ends

> **In one line:** Live text moves at 30–160 characters a second; when the model ends, the rest shows at max(2 × left, 160) a second.

### On the stage

- **Live pace:** the rate is what is left over the catch-up second, clamped to 30–160, one frame every 33 ms. At 140 left that is 140 a second, about +5 a frame.
- **After the model ends** the rate is `max(2 × left, 160)`. At 140 left that is 280 a second, so the next frame adds 9: 200, 209, 218, and on.
- **This tail** (140 characters) finishes in 24 frames, about 0.79 s. The test allows up to 2.4 s for a long answer.

### In code

`Voxt/overlay_stream.go` sets `revealFrame = 33 ms`, `revealMin, revealMax = 30.0, 160.0`, `revealCatchUp = time.Second` (`:16-21`). `revealRunes` computes `rate = min(max(left/revealCatchUp, revealMin), revealMax)`; once the model is not live it uses `rate = max(2*left/revealCatchUp, revealMax)` and adds `round(rate*dt)` (`:27-35`). The driver calls it every `revealFrame` with the shown count (`Voxt/session_overlay_stream.go:72`). `overlay_stream_test.go:74-87` advances 2.4 s after the model ends and requires the whole long answer shown: the general tail allowance is 2.4 s, not one second. The pace arrived with #3836: a fast model's many chunks made the card jump.

### Next

Sometimes the pill waits before any words. Step 6 shows the two waits and the actual messages.

## Step 6 · What the pill waits for

> **In one line:** A wait note starts 0.4 s after the session starts; a microphone that has not started says “Starting the microphone…”, and a loading model shows only its icon.

### On the stage

- **0.4 s from the session start**: a short wait is not worth a word, so the pill shows its normal look.
- **WaitMic (phase 1)**: the pill line reads “Starting the microphone…”. It means capture has not started and no audio has arrived yet, so what you say now is lost. It does not mean measured silence.
- **WaitModel (phase 2)**: the pill line is empty; the starting icon is drawn, and its accessibility label is “Loading the speech model…”. The recording continues; the text comes once the model is ready.
- The two dashed boxes are explanation, not pill content.

### In code

`pillLineFor` puts the note in the pill line (`Voxt/session_overlay_state.go:231-248`); it shows `uitext.WaitTextFor` for `WaitMic` only. The texts are “Starting the microphone…” for `WaitMic` and “Loading the speech model…” for `WaitModel` (`Voxt/internal/uitext/session.go:102-115`); the model text is the starting icon's accessibility label, not a pill line. `WaitMic` is "the microphone has given no audio yet (`capture.started` has not come)", and `WaitModel` is "the speech model is still starting … the recording goes on and is sent to it once it is ready" (`Voxt/internal/session/wait.go:11-19`). The 400 ms delay is `Config.WaitNote` counted from the session start (`waitTimer`, `wait.go:58-66`; `DefaultWaitNote = 400 ms`, `session.go:373`); it is not restarted per later wait.

### Next

Near a limit the pill also speaks. Step 7 shows the three limit checks in order and the first one that wins.

## Step 7 · Limit notes: three checks, first match wins

> **In one line:** Only while recording, the pill runs three checks in order — length within 60 s, upload passed, upload within 30 s — and shows the first that is true.

### On the stage

- **The priority list**: three checks in this order. The first true one becomes the pill note; a later true check is skipped.
- **Case A (length only)**: a 10:00 length limit, no upload limit. In the last 60 s check 1 is true and the note counts down 0:42, 0:41, 0:40. Checks 2 and 3 are false because there is no upload limit.
- **Case B (upload near)**: no length limit, a 13:00 upload limit, now 12:40. Check 1 is false (no length limit), check 2 is false (not passed), check 3 is true (20 s left), so only check 3 wins and the note says the sound goes in pieces soon.
- **Case C (upload passed)**: no length limit, a 13:00 upload limit, now 13:05. Check 1 is false, check 2 is true, so the note says it is over and sent in pieces; check 3 is also true but skipped.
- **Case D (both near)**: both limits set to 13:00, now 12:30. Check 1 (0:30 left) and check 3 (30 s left) are both true, and check 1 wins. This is the pinned test's "both near" case.

### In code

`limitNoteFor` (`Voxt/session_overlay_state.go:251-269`, #3840) returns "" unless recording. Its `switch` checks in order: the length limit within 60 s (with the clock left), the upload size already passed, the upload size within 30 s; the first matching case returns, so the order is the priority. `overlay_limit_test.go:28-38` has the length-only case at 9:18 (`0:42`), an upload-only "near" at 12:40, an upload-only "past" at 40:00, and a "both near" case with both limits at 13:00 at 12:30 that returns the length note. The values (10:00, 9:18, 13:00, 12:40, 13:05, 12:30) are constructed and live in `src/voxt/numbers.ts`.

### Next

The next step shows the two ways to end the recording and what each does.

## Step 8 · Two keys end a recording: stop or cancel

> **In one line:** Stop finishes the recording and sends the words; cancel ends it and drops the words, but the audio stays in History so Retry can try again.

### On the stage

- **Stop**: while the pill is recording, any enabled dictation shortcut stops it and sends the words to the speech model, so the recognised text comes back. With Strict shortcuts on, only the shortcut that started this session stops it.
- **Cancel**: the cancel shortcut (Escape by default) also closes the pill, but the words are dropped; the recording remains in History with a Retry action.
- Two features set to the same keys and behaviour do not both fire. One press is one binding: the first one in settings order is sent and the later duplicate is dropped. The cancel shortcut is dropped the same way if an earlier tap binding already uses its keys.
- The pill's accessible name follows the current phase: recording, finishing, stop result, or the cancel result.

### In code

`hotkey.Build` turns the features' shortcuts into bindings in settings order (Transcribe, Translate, Rewrite, Paste last, Note, Sessions). It drops a later binding with the same keys and behaviour, and drops the cancel shortcut when an earlier binding already holds its keys (`Voxt/internal/hotkey/hotkey.go:416-448,495-506`). While recording, `hotkey.Route` turns any enabled dictation binding into Stop; with Strict shortcuts on it keeps only the feature that started the session (`Voxt/internal/hotkey/route.go:125-146`). The cancel binding becomes Cancel in every phase except `Idle` (`route.go:92-97`). `hotkey.Stop` (`Voxt/session_hotkeys.go:240-244`) calls `stopSession()` (or the answer box's send); `hotkey.Cancel` (`:246-255`) ends the session: it stops a writing answer and keeps it, uses the transcript while composing and skippable, otherwise calls `cancelSession()` → `mgr.Cancel` (`Voxt/session_control.go:151-155`). The Settings copy says a cancelled recording stays in History so you can retry (`Voxt/feature_keys.go:59`). This step follows the pinned Go source.

### Next

The next part looks at how Voxt notices a meeting.
