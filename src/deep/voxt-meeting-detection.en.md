## Step 1 · Who is on the microphone

> **In one line:** Voxt asks which apps are recording from the microphone, keeps the meeting apps among them, and reads a browser's front tab; it does not read the sound, the microphone check needs no permission, and the browser tab is read with Accessibility.

### On the stage

- Five processes, each resolved one at a time with an `asks` or `no` chip.
- `Zoom` with meeting process `aomhost` running: **asks**.
- `Zoom · mic test` with no meeting process: **no**.
- `Chrome` whose front tab is `meet.google.com`: **asks**.
- `Chrome` whose front tab is a document: **no**.
- `WeChat`: **no**, it is not a meeting app.
- The subtitle says the microphone check reads no audio and needs no permission, and a browser's front tab is read with Accessibility.

### In code

Native meeting apps are matched by bundle id; the list includes Zoom, Teams, Tencent Meeting, Feishu, DingTalk, WeCom, Slack, Discord and Webex (`Voxt/internal/meetdetect/meetdetect.go:21-44`). A browser is a candidate only when its front-tab host is a meeting site, matched against `web` (`meetdetect.go:49-60,178-200`). Zoom records for a meeting only while one of its meeting processes (`aomhost`, `CptHost`) runs, which also rules out its settings microphone test (`meetdetect.go:62-89`); Voxt treats those process names as a meeting clue, not proof of the meeting itself, and offers to record once the check passes. WeChat is left out of the native list on purpose, because it sends voice messages and each one would ask (`meetdetect.go:38-39`). The recording list comes from the helper's `mic.watch`; the app passes the names of the Zoom processes to look for (`Voxt/meeting_detect.go:102-118`). No audio is read, so the microphone check needs no microphone or screen permission. A browser's front tab is read with Accessibility (`browser.url`, `Voxt/docs/helper-protocol.md` §4); when Accessibility is not granted yet, the tab read fails and the browser is retried while it records rather than asked (`Voxt/meeting_detect.go:235-239`).

### Next

Once a process is a meeting candidate, the card asks whether to start. Step 2 shows that card.

## Step 2 · The card asks once

> **In one line:** A card on the left asks once without taking focus, shrinks to one line after eight seconds, and uses a two-minute quiet gap before it can ask the same app again.

### On the stage

- The card appears inside the screen, on the left, without taking focus.
- Expanded it names the app and offers `Start recording`; the menu lists ask again in 2 min, start automatically, do not ask again, and detection settings.
- After 8 s with no pointer it becomes a single 40 px line naming the app; hovering expands it again.
- The cross closes only this meeting.
- A decided app is not asked again until it has been off the microphone for 2 min.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 8 s | `meetingAskRest`: time without the pointer before the card compacts |
| 2 min | `meetingAskLater`: "Ask again in 2 minutes" |
| 2 min | `Quiet`: time off the microphone before the same app can ask again |
| 40 px | the compact row's height |

### In code

The card's times are `meetingAskRest` = 8 s and `meetingAskLater` = 2 min (`Voxt/meeting_detect.go:28-34`); `restMeetingAsk` makes it compact after the rest (`meeting_detect.go:327-333`). The compact height is 40 (`Voxt/meeting_ask_view.go:15-18`). `Detector.Settle` records that the user decided, and the app is a candidate again only after `Quiet` = 2 min off the microphone (`internal/meetdetect/meetdetect.go:99-101,312-321`). The menu items and the "close only this meeting" cross are described in `Voxt/docs/behavior.md` §9.27.

### Next

A meeting app or a browser is a candidate, but not every candidate asks at once. Step 3 shows the wait for each kind of app.

## Step 3 · Waiting by app

> **In one line:** Zoom with its meeting process asks at once, other meeting apps wait one second, and chat apps wait two minutes of microphone time.

### On the stage

- Three lanes fill at different rates.
- `Zoom · meeting process`: asks at once, the bar is already full.
- `Teams · Webex`: fills across one second.
- `Feishu · Slack · Discord`: counts only while it is on the microphone. 30 s on fills a quarter; 45 s off holds it at 30 s; on again carries it to 120 s.
- After 2 min or more off the microphone the chat count resets to 0 s; chat apps never start a meeting automatically.
- The wait was 3 s until 11-25.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 0 s | a confirmed Zoom meeting process skips the wait |
| 1 s | `Hold`: how long another meeting app must record before it is a candidate |
| 2 min | `ChatHold`: microphone time a chat app must accumulate |
| 2 min | `Quiet`: time off the microphone that resets a chat app |
| 30 s | constructed: chat time on the microphone in the sample |
| 45 s | constructed: shorter than `Quiet`, so the 30 s is held |
| 120 s | `ChatHold` is a real threshold; the constructed sample reaches it |

### In code

`Hold` is 1 s; the comment records that it was 3 s until 11-25 (`internal/meetdetect/meetdetect.go:105`). A confirmed meeting process clears the hold (`meetdetect.go:232,291-293`). For chat apps the hold is `ChatHold` = 2 min, counted from their own microphone time, and the detector keeps that time across mute gaps shorter than `Quiet` = 2 min; once a chat app has been away for `Quiet` or more, its used time is deleted and the count starts again at 0 (`meetdetect.go:111-118,222-306`). `IsChat` lists Feishu, DingTalk, WeCom, Slack and Discord (`meetdetect.go:114-118`). Chat apps never auto-start a meeting, so a long voice message cannot start one (`behavior.md` §9.27).

### Next

Once a meeting is recording, Voxt also has to tell when it is over. Step 4 shows which speech detector decides the quiet clock.

## Step 4 · Which detector decides speech

> **In one line:** Silero scores 512-sample chunks while Speech pushes 10 ms frames (160 samples); a frame that completes no chunk holds the previous speech verdict. Speech frames reset `Quiet` to 0 through `noteSpeech()`; without a Silero stream, Step 5's room-floor rule decides.

### On the stage

- The top panel `WITH SILERO STREAM` shows eight 10 ms analysis frames, labelled `1` to `8` (desktop also shows `10 ms` to `80 ms`), and the meeting quiet clock. Desktop states each frame is 160 samples, a Silero chunk is 512 samples (32 ms), and probability (0–1) ≥ 0.5 is speech; the phone line shortens this to `10ms frame = 160 · chunk 512 = 32ms · probability ≥ 0.5`.
- Frame cells fill in order: blue is speech (probability ≥ 0.5), grey is not speech. Below a frame, a closed chunk shows its probability (`0.64` on frame 4, `0.09` on frame 7); a frame with no new probability shows `hold`. The legend says `hold = no new probability, last verdict stays` (phone: `held verdict`).
- Frame 4 closes the first chunk at 40 ms (640 samples, 128 left), so speech starts. Frames 5–6 hold speech. Frame 7 closes the second chunk at 70 ms (608 samples, 96 left), so speech stops. Frames 1–3 and 8 hold not speech.
- The meeting quiet clock reads `quiet 10 ms`, `20 ms`, `30 ms` on frames 1–3, `0 ms` on speech frames 4–6, then `10 ms` on frame 7 and `20 ms` on frame 8. Desktop labels it `MEETING QUIET · time since speech` and gives `quiet time = now − last speech`; the phone labels it `MEETING QUIET` with `now − last speech`.
- Every speech verdict on a frame, new or held, resets quiet to 0; a not-speech verdict lets it grow. At 80 ms, quiet = 80 − 60 = 20 ms, because frame 6 at 60 ms was the last speech frame.
- The lower panel shows the no-Silero stream: desktop reads `NO SILERO STREAM`, `two checks: live speech → energy VAD (Ch. 3 Step 8) · meeting quiet → room-floor rule (Step 5)`, and `with a Silero stream, both use Silero instead`; the phone panel keeps `live speech → energy VAD · meeting quiet → room floor (Step 5)` without the count of checks or chapter reference.
- Desktop also lists two sample-arithmetic bullets (frame 4: `4 × 160 = 640`, leaving 128; frame 7: `128 + 3 × 160 = 608`, leaving 96), the hold rule, and the reset/20 ms line; the phone keeps the frame cells, `hold` labels, quiet clock and `80 − 60 = 20 ms` but omits those bullets.
- Footnote: the timeline is constructed (one 10 ms frame per update) and desktop adds that Silero is the speech detector model from Ch. 11; the phone keeps the shorter constructed line; sources are `speech.go`, `speech_test.go`, `track_transcribe.go` and `manager.go`.

### Formula

$$ \text{frame samples} = 16{,}000 \times 0.01 = 160 $$
$$ \text{one chunk} = 512\text{ samples} = 32\text{ ms of audio} $$
$$ \text{chunk closes when accumulated samples} \ge 512 $$
$$ \text{speech}(c) \iff p(c) \ge 0.5 $$
$$ \text{verdict}(f) = \begin{cases}\text{speech}(c) & \text{if frame } f \text{ closes a chunk } c \\ \text{verdict}(f-1) & \text{otherwise (hold)}\end{cases} $$
$$ \text{Quiet}(t) = \max(\text{Elapsed}(t) - \text{heard},\ 0),\quad \text{heard} = \text{Elapsed on a speech frame} $$

### The numbers on the stage

| Symbol | Value | Where it comes from |
|---|---|---|
| frame | 10 ms = 160 samples | `speechFrame = 10 ms` (`internal/meeting/speech.go:9`); 16,000 × 0.01 = 160 |
| chunk $c$ | 512 samples = 32 ms | `VADTuning{Chunk: 512}` (`internal/omni/models.go:288`); 512 ÷ 16,000 = 32 ms |
| threshold | 0.5 | `VADTuning{Threshold: 0.5}` (`models.go:288`) |
| $p(c)$ | chunk probability | 0.64 on chunk 1, 0.09 on chunk 2 (constructed); `speech.go:85-95` |
| $\text{verdict}(f)$ | speech or not speech on frame $f$ | 1–3 quiet, 4–6 speech, 7–8 quiet; hold on frames 1–3, 5–6, 8 (`speech.go:76-102`) |
| $\text{speech}(c)$ | chunk $c$ counts as speech | $p(c) \ge 0.5$; `speech.go:85-95` |
| $\text{Elapsed}(t)$ | frame-end time | 10, 20, …, 80 ms for frames 1–8 (`speech_test.go:97-107` constructed frame-by-frame example) |
| $\text{heard}$ | last speech frame end | reset by `noteSpeech()` on speech frames 4–6 (`track_transcribe.go:134-136`; `manager.go:523-528`) |
| quiet readings | 10, 20, 30, 0, 0, 0, 10, 20 ms | frame end minus last speech frame; `track.go:109-112` |
| quiet to ask | 5 min = 300 s | `meetingQuietAsk` (`Voxt/meeting_detect_end.go:16-18`) |

### In code

`Speech.Push` cuts audio into 10 ms frames (`speechFrame = 10 ms`, `internal/meeting/speech.go:9,48-74`). In `frameSpeaking`, a Silero stream's `Feed` returns probabilities only for completed 512-sample chunks (`speech.go:76-102`; `Chunk: 512`, `Threshold: 0.5` in `VADTuning`, `internal/omni/models.go:141-152,288`). When `Feed` returns no probability, `frameSpeaking` returns the previous `s.modelSpeaking` unchanged; `TestSpeechModelHoldsStateAcrossSubChunkFrames` requires that hold (`speech_test.go:91-114`). From an empty stream the first 512-sample chunk closes on the fourth 10 ms frame: 4 × 160 = 640 samples, 40 ms, 128 left (`speech_test.go:97-101`). When `Feed` returns a probability, any `p >= Threshold()` sets `s.modelSpeaking` for that frame (`speech.go:85-95`). In `onPCM`, `tr.live.spoke()` is checked before and after `Push`; when `tr.silero` is true and speech changed, `noteSpeech()` sets `heard = m.timeline.Elapsed()` (`track_transcribe.go:127-136`; `manager.go:523-528`). `track.go:109-112` runs `floor.heard` only when `!tr.silero` and recomputes `Quiet = max(Elapsed - heard, 0)`. The stage feeds one 10 ms frame per update, as the public test does; a real helper PCM chunk can carry several frames, so in the app `noteSpeech()` runs after that `Push`. If a `Feed` call fails, `frameSpeaking` marks `modelBroken` and uses the energy detector (not drawn here).

### Next

A track that did not open a Silero stream takes the fallback. Step 5 shows the room-floor rule for `Quiet` and the `Detect meetings` switch.

## Step 5 · Five quiet minutes (no-Silero fallback)

> **In one line:** Without a Silero stream, speech means a level 8 dB over the room's 30 s floor for 0.25 s; five quiet minutes then ask whether the meeting ended.

### On the stage

- The title names the fallback, `NO SILERO · FIVE QUIET MINUTES`, so this rule is the no-Silero path; Step 4 is the path when a Silero stream is open.
- A constructed volume trace is revealed as a cursor crosses it, under two lines: the room floor and `floor + 8 dB`.
- A level is one 100 ms loudness reading; each track has its own room-floor tracker. The floor is recomputed at every sample as the lowest 20% (20th percentile) of the last 30 s of levels. This constructed window assumes the 30 s before it were a quiet room at 0 dB, so the floor is 0 dB and the line is 8 dB; the footnote says the stage assumes 30 s prior quiet and the app uses levels received so far. Each bar is one 100 ms level.
- Speech = 8 dB over the floor for 250 ms; the first over-line bar starts the count, the 4th bar reaches 250 ms, and dips of up to 300 ms keep the run. A single over-line bar does not count and never is speech.
- The trace is 24 bars of 100 ms, so it covers 2.4 s. The last speech sample is index 7 (the 8th bar), so when the cursor reaches the end the visible quiet is 16 bars × 100 ms = 1.6 s, shown as `quiet so far: 1.6 s = 16 × 100 ms` (phone: `quiet 1.6 s = 16 × 100 ms`). The stage then makes an explicit time jump, not to scale, to the five-minute state.
- The isolated spike before the run, and the one during the quiet, are loud but not speech.
- At 5 minutes the separate `meeting.end` card (not the Step 2 ask card) asks whether the meeting ended and offers `Stop recording` (`meeting_detect_end.go:20-22,61-62`).
- The stage also writes: the microphone alone sits at −32 to −42 dBFS; false detections per 1000 minutes are 352 at 6 dB and 7 at 8 dB; 1200 simulated 5-minute runs had no false positive and 15 dB over noise was heard within 5 s.
- A settings slot `Detect meetings` is drawn with its toggle on; desktop shows `features.meeting.noDetect = false`, `false = on · end card asks only if on` (false means detection is on) and the question `Where does the Detect meetings switch live?`, while the phone chip says `Detect meetings · on` and asks `where does this switch live?`. The next chapter, `settings-page`, answers it.

### Formula

$$ \text{floor}(t) = \text{20th percentile of the levels in } [t-30\text{s}, t] $$
$$ \text{speech}(t) \iff \text{level} \ge \text{floor} + 8\text{ dB for } 0.25\text{ s, through gaps} \le 0.3\text{ s} $$
$$ 3 \times 100\text{ ms} = 300\text{ ms (grid)} \ge 250\text{ ms (hold)} $$
$$ \text{ask ended} \iff \text{no speech detected for } 300\text{ s} $$

### The numbers on the stage

| Symbol | Value | Where it comes from |
|---|---|---|
| floor window | 30 s | `quietFloorWindow` |
| floor percentile | 20th | `quietFloorPct` |
| over floor | 8 dB | `SpeechOverFloorDB` |
| speech hold | 250 ms | `speechHoldMin` |
| gap allowed | 300 ms | `speechGapMax` |
| quiet to ask | 5 min | `meetingQuietAsk` |
| sample spacing | 100 ms | constructed for this stage |
| trace length | 24 × 100 ms = 2.4 s | constructed for this stage |
| last speech sample | index 7 (the 8th bar) | this trace |
| visible quiet | 16 × 100 ms = 1.6 s | cursor end minus index 7 |
| time jump | 1.6 s → 5 min, not to scale | drawn explicitly on the stage |
| prior quiet | 30 s at 0 dB | constructed assumption; the floor is recomputed, not fixed |

### In code

On a track without a Silero stream (`tr.silero = false`), `followRecordedMeeting` asks when `meetSnap.Quiet` reaches `meetingQuietAsk` = 5 min (`Voxt/meeting_detect_end.go:16-18,46-62`). `Speech` is built with `model == nil`, so live speech falls back to the energy detector `vad.NewDetector` (`internal/meeting/speech.go:27-37,76-102`), and `track.go:109-112` runs `roomFloor.heard`, which keeps the last 30 s of levels and recomputes their 20th percentile as the floor at every sample; the first level over `floor + 8 dB` only arms it, later levels add their time until the total reaches 250 ms, and gaps up to 300 ms do not reset it (`internal/meeting/quiet.go:26-79`). The stage ports that whole call, including the floor recompute, and seeds 30 s of 0 dB before the window as a declared teaching assumption; the helper replays this at 50 ms levels (`quiet.go:21-25`). The stage's 2.4 s trace is not a five-minute replay: the five-minute state is a separate, explicit time jump, and the stage never turns bar position into minutes. The 8 dB choice comes from replays on the helper's 50 ms levels: at 10 dB soft speech about 7 dB over −35 dBFS noise went unheard up to 8.5 s, and false detections were 352 per 1000 minutes at 6 dB and 7 at 8 dB (`quiet.go:21-25`). The 1200-run simulation and the 15 dB case are in `behavior.md` §9.27. With a Silero stream, `noteSpeech` sets `heard` from live speech instead (Step 4), so `track.go:109-112` skips `roomFloor.heard`. The `Detect meetings` switch drawn on this step is `features.meeting.noDetect` (`Voxt/internal/settings/meeting.go:25-27`, `Voxt/docs/settings.md:249`): the switch is on while `noDetect` is false, and it is one slot on the settings page that the next chapter, `settings-page`, draws (`settings:app`). The meeting quiet time here is `meetSnap.Quiet`; the `Quiet` = 2 min in Step 3 is the detector's app-off reset constant, a different value. These are two separate speech checks in the no-Silero path: live caption `Speech` uses the 10 dB / 60 ms energy VAD (`speech.go:27-37,76-102`), while meeting quiet uses `roomFloor.heard` (8 dB over the 30 s floor for 250 ms). The floor is a low percentile rather than the quietest level so pauses keep it at room noise without sinking with jitter (`quiet.go:12-15`); a false detection means noise alone was called speech. The 352 at 6 dB and 7 at 8 dB replay a −38 dBFS noise jittering 3 dB per level on the helper's 50 ms levels (`quiet.go:21-25`); the 1200 simulated 5-minute runs are a separate test in `behavior.md` §9.27. With fewer than 30 s of levels, `roomFloor.heard` computes the percentile from the levels received so far; the stage's 30 s of prior quiet is a declared teaching assumption. `followRecordedMeeting` asks only while `detectMeetings()` is true (`meeting_detect_end.go:58`), and `detectMeetings()` is false when `features.meeting.noDetect` is true or Meetings is hidden (`meeting_detect.go:80-84`).

### Next

The `Detect meetings` switch on this stage is one slot on the settings page. Chapter 26 (`settings-page`) opens the page behind every switch, `settings:app`, and shows what one wrong type does to it.
