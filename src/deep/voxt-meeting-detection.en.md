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

> **In one line:** When the live transcriber opens a Silero stream, Silero's speech probabilities decide; each speech sets `heard` to the current time, so `Quiet` resets to 0. Without a Silero stream, Step 5's room-floor rule decides.

### On the stage

- The top panel `WITH SILERO STREAM · tr.silero = true` holds a live recognizer and the quiet clock.
- The live track pushes 10 ms frames; Silero gives one probability per 512-sample chunk (32 ms) and compares it with 0.5.
- The constructed bars are 0.07, 0.64, 0.88, 0.09 and 0.06; a bar at or over 0.5 is speech (blue), a lower bar is not (grey).
- The quiet clock reads `quiet 32 ms`, then `quiet 0 ms` after the first speech bar, `quiet 0 ms` after the second speech bar, then `quiet 32 ms` and `quiet 64 ms`.
- The formula is `Quiet = Elapsed − heard`; on speech `live.spoke()` changes, `noteSpeech()` sets `heard = Elapsed`, and `Quiet` becomes 0; the phone panel shortens this reset line to `noteSpeech() sets heard = Elapsed → Quiet 0`.
- The lower panel shows the no-Silero path: desktop reads `NO SILERO STREAM · tr.silero = false`, `Speech → energy VAD fallback (Ch. 3 Step 8)`, `Quiet → room-floor rule → Step 5`, and `track.go skips floor.heard when tr.silero is true`; the phone panel keeps the same path in shorter lines (`NO SILERO · tr.silero = false`, `Speech → energy VAD`, `Quiet → room floor (Step 5)`) without the chapter reference.
- At the explicit time jump the quiet clock reads `quiet 5 min = 300 s` and the card asks `The meeting ended?` on desktop (`Meeting ended?` on the phone) with `Stop recording`.
- Footnote: the probabilities are constructed; the 32 ms chunk is 512 samples ÷ 16,000/s.

### Formula

$$ \text{speech}(c) \iff p(c) \ge 0.5 $$
$$ \text{Quiet}(t) = \max(\text{Elapsed}(t) - \text{heard},\ 0) $$
$$ \text{heard} = \text{Elapsed} \quad \text{when speech is heard} $$
$$ 512 \div 16{,}000 = 0.032\text{ s} = 32\text{ ms} $$
$$ \text{ask ended} \iff \text{Quiet} \ge 300\text{ s} $$

### The numbers on the stage

| Symbol | Value | Where it comes from |
|---|---|---|
| $p(c)$ | speech probability for chunk $c$ | 0.07, 0.64, 0.88, 0.09, 0.06 (constructed) from the Silero stream; `speech.go:78-94` |
| $c$ | one 512-sample chunk | 512 samples = 32 ms; `VADTuning{Chunk: 512}` (`internal/omni/models.go:288`), 512 ÷ 16,000 = 32 ms |
| $\text{speech}(c)$ | whether chunk $c$ counts as speech | $p(c) \ge 0.5$; threshold from `VADTuning{Threshold: 0.5}` (`models.go:288`) |
| speech frame | 10 ms | `speechFrame` (`internal/meeting/speech.go:9`) |
| $\text{Quiet}(t)$ | quiet clock | $\max(\text{Elapsed}(t) - \text{heard}, 0)$; `track.go:109-112` |
| $\text{Elapsed}(t)$ | meeting timeline time | constructed chunk ends: 32, 64, 96, 128, 160 ms; `manager.go:523-528` |
| $\text{heard}$ | time of the last speech | set to $\text{Elapsed}$ by `noteSpeech()` (`track_transcribe.go:134-136`) |
| quiet after each bar | 32, 0, 0, 32, 64 ms | `(i + 1) × 32 ms − last speech end` on this trace |
| quiet to ask | 5 min = 300 s | `meetingQuietAsk` (`Voxt/meeting_detect_end.go:16-18`) |

### In code

`newTrackTranscriber` opens a Silero stream when it has a VAD model (`ta.VADModel`, else `m.cfg.VAD`) and sets `tr.silero = vadStream != nil`; it builds `Live.Speech = NewSpeech(asr.SampleRate, vadStream)` (`Voxt/internal/meeting/track_transcribe.go:65-78,92`). `Speech.Push` walks 10 ms frames (`speech.go:9,48-74`); in `frameSpeaking`, a Silero stream returns probabilities per 512-sample chunk, and any `p >= s.model.Threshold()` (0.5 in `VADTuning`, `Voxt/internal/omni/models.go:288`) marks the frame as speech (`speech.go:76-102`). In `onPCM`, `tr.live.spoke()` is checked before and after `Push`; when `tr.silero` is true and speech changed, `noteSpeech()` sets `heard = m.timeline.Elapsed()` (`track_transcribe.go:127-136`; `manager.go:523-528`). `track.go:109-112` runs `floor.heard` only when `!tr.silero` and recomputes `Quiet = max(Elapsed - heard, 0)`. `followRecordedMeeting` asks at 5 minutes (`meeting_detect_end.go:16-18,46-62`). The stage's bars and chunk-to-chunk quiet readings are constructed; if a `Feed` call fails, `frameSpeaking` marks `modelBroken` and uses the energy detector (not drawn here).

### Next

A track that did not open a Silero stream takes the fallback. Step 5 shows the room-floor rule for `Quiet`.

## Step 5 · Five quiet minutes (no-Silero fallback)

> **In one line:** Without a Silero stream, speech means a level 8 dB over the room's 30 s floor for 0.25 s; five quiet minutes then ask whether the meeting ended.

### On the stage

- The title names the fallback, `NO SILERO · FIVE QUIET MINUTES`, so this rule is the no-Silero path; Step 4 is the path when a Silero stream is open.
- A constructed volume trace is revealed as a cursor crosses it, under two lines: the room floor and `floor + 8 dB`.
- The floor is recomputed at every sample as the 20th percentile of the last 30 s (the low 20% mark). This constructed window assumes the 30 s before it were a quiet room at 0 dB, so the floor is 0 dB and the line is 8 dB. Each bar is one 100 ms level.
- The first over-line sample only arms the rule; the next three add 100 ms each, so the fourth bar passes the 250 ms hold with 300 ms of binned time at index 7 (the 8th bar) and is the only speech sample. A low sample returns false and never is speech.
- The trace is 24 bars of 100 ms, so it covers 2.4 s. The last speech sample is index 7 (the 8th bar), so when the cursor reaches the end the visible quiet is 16 bars × 100 ms = 1.6 s, shown as `quiet so far: 1.6 s`. The stage then makes an explicit time jump, not to scale, to the five-minute state.
- The isolated spike before the run, and the one during the quiet, are loud but not speech.
- At 5 minutes the card asks whether the meeting ended and offers `Stop recording`.
- The stage also writes: the microphone alone sits at −32 to −42 dBFS; false detections per 1000 minutes are 352 at 6 dB and 7 at 8 dB; 1200 simulated 5-minute runs had no false positive and 15 dB speech was heard within 5 s.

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

On a track without a Silero stream (`tr.silero = false`), `followRecordedMeeting` asks when `meetSnap.Quiet` reaches `meetingQuietAsk` = 5 min (`Voxt/meeting_detect_end.go:16-18,46-62`). `Speech` is built with `model == nil`, so live speech falls back to the energy detector `vad.NewDetector` (`internal/meeting/speech.go:27-37,76-102`), and `track.go:109-112` runs `roomFloor.heard`, which keeps the last 30 s of levels and recomputes their 20th percentile as the floor at every sample; the first level over `floor + 8 dB` only arms it, later levels add their time until the total reaches 250 ms, and gaps up to 300 ms do not reset it (`internal/meeting/quiet.go:26-79`). The stage ports that whole call, including the floor recompute, and seeds 30 s of 0 dB before the window as a declared teaching assumption; the helper replays this at 50 ms levels (`quiet.go:21-25`). The stage's 2.4 s trace is not a five-minute replay: the five-minute state is a separate, explicit time jump, and the stage never turns bar position into minutes. The 8 dB choice comes from replays on the helper's 50 ms levels: at 10 dB soft speech about 7 dB over −35 dBFS noise went unheard up to 8.5 s, and false detections were 352 per 1000 minutes at 6 dB and 7 at 8 dB (`quiet.go:21-25`). The 1200-run simulation and the 15 dB case are in `behavior.md` §9.27. With a Silero stream, `noteSpeech` sets `heard` from live speech instead (Step 4), so `track.go:109-112` skips `roomFloor.heard`.

### Next

This part ends here. Next: what leaves the Mac for the benchmark, starting with the three parts one item needs.
