## Step 1 · The helper picks one input

> **In one line:** The helper tries the microphones in the user's order and stops at the first one that starts; only if none starts does it try the system default. No words are heard until the first audio arrives 200–400 ms after the request.

### On the stage

- The subtitle states the rule: `first input that starts = chosen · order, default last`.
- `TRY IN THIS ORDER` lists `1 USB microphone`, `2 AirPods`, then `3 default input (last)`. The first two are `audio.devices`, the preferred list (`Voxt/docs/settings.md:140`); the default input is tried only if none of the first two starts.
- The helper tries each in turn and stops at the first one that starts; that one becomes `CHOSEN INPUT`. Here the USB microphone starts first, so its card appears with `fellBack: no · your first choice` and says `starting…`.
- The timeline starts at the request (`t = 0`). At 200–400 ms the first audio arrives: the card changes to `started: first audio`, and the timeline shows `first audio` and `200–400 ms · words heard`.
- The footnote notes a slow start: past 400 ms the overlay says "Starting the microphone…"; the worst seen was 5900 ms while three models loaded.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 200–400 ms | request to first audio in the normal case (`startMs`) |
| 400 ms | when the overlay's "Starting the microphone…" appears on a slow start (`session.WaitMic`) |
| 5.9 s (5900 ms) | the worst start seen: the first session after the app started, three models loading, the swap 90% full |

### In code

`capture.start` takes `devices`, Core Audio UIDs in the user's order, and tries them in turn, stopping at the first that starts; only if none starts does it try the default input (`Voxt/docs/helper-protocol.md` §capture.start). When it falls back, `capture.started` says so with `fellBack` and `fallbackReason` (`helper-protocol.md` §4). No input starting is `device_unavailable`; the microphone not allowed is `permission_denied`, and if macOS has not asked yet the job waits for the answer (`helper-protocol.md` §capture.start, §2). `capture.started` is sent with the first audio, 200–400 ms after the request, so before it the user's words are not heard. The app logs `firstFrameMs`, warns past 1 s and shows the overlay notice past 0.4 s (`helper-protocol.md` §capture.start). Once it took 5.9 s: the first session after the app started, while three models loaded (`helper-protocol.md` §capture.start). The preferred list is `audio.devices` defaulting to `[]`, the system input (`settings.md:140`).

### Next

Once the input is chosen, what happens to the engine when a recording stops?

## Step 2 · A stopped engine stays ready

> **In one line:** A stop closes the input and leaves the engine prepared, so the next recording on the same input starts it in about 280 ms instead of building one for 370–450 ms.

### On the stage

- While a recording runs, the engine card says "engine is recording", the input is open, and the microphone light is on.
- After a stop, the card says "engine stopped and prepared", the input is closed, and the microphone light is off.
- The next recording on the same input, bound the same way, starts the same engine: the stopped-engine bar is about 280 ms.
- A new engine takes 370–450 ms; the bar appears beside it for comparison.
- A configuration change drops the prepared engine, so the reuse is not a promise.

### The numbers on the stage

| Value | Meaning |
|---|---|
| about 280 ms | stopped engine to first buffer |
| 370–450 ms | a newly built engine to first buffer |
| 1 input | the stopped engine is reused only on the same input with the same binding |

### In code

While a recording runs, the input is open and the microphone indicator is on. A recording that stops or is cancelled leaves its engine stopped and prepared, not running (`helper-protocol.md` §capture.start). That closes the input and turns the microphone indicator off. The next `capture.start` on the same input, bound the same way, starts that engine: about 280 ms to the first buffer instead of 370–450 ms for a new one. A configuration change drops the engine, and one that fails to start is replaced by a new engine (`helper-protocol.md` §capture.start).

### Next

A Bluetooth headset can go to sleep between recordings. How does Voxt keep it awake?

## Step 3 · Keeping a Bluetooth input awake

> **In one line:** With a hold, a stop keeps a Bluetooth input that runs at 44.1 kHz or more on with its sound off, so the next recording within that hold starts with voice and speech, not about 500 ms of zeros.

### On the stage

- `WITHOUT HOLD · AIRPODS PRO`: a recording 5 or 15 s later shows `100 ms voice → about 500 ms zeros → speech`. The stage glosses zeros as `zeros = silence (zero samples)`: the zeros are the headset's silence.
- `WITH HOLD · BLUETOOTH ≥ 44.1 kHz`: `hold = input stays on, sound off`. While the hold runs, the hold bar shows the input kept on: `device running · no audio read · mic not in use`. The subtitle reads `hold 20 s for a dictation · sound off`.
- A dictation asks 20 s; the demo draws 15 s.
- A recording within the hold claims the hold and reads the input directly with the microphone in use: the subtitle changes to `recording started · reads input directly`, the definition line changes to `recording claims hold → sound on, mic in use`, the status changes to `reads input directly · no engine starts`, and the recording bar shows `voice from start → speech, no zeros`.
- The hold rule is `input rate ≥ 44.1 kHz (44,100 samples/s)`, Bluetooth inputs only. The rule card states `hold ends: time runs out · input error · sleep · helper exit`; the recording shown stays active at the end.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 44.1 kHz | the smallest input sample rate the hold covers: 44,100 samples a second |
| 100 ms | voice at the start of the bad AirPods recording, before the zeros |
| about 500 ms | the zeros that follow without a hold (about half a second, #4909) |
| 20 s | the hold a dictation asks for; the demo draws 15 s |

### In code

With a positive `holdSeconds`, a stop also holds a Bluetooth input that runs at 44.1 kHz or more (`helper-protocol.md` §capture.start). `InputHold` keeps one IOProc on the input with every stream switched off through `kAudioDevicePropertyIOProcStreamUsage`, started before the engine stops. The device keeps running while no audio is read and the microphone is not in use. It is there so that a recording within that time does not begin with the headset's silence: on AirPods Pro, a recording 5 s or 15 s after another began with the first 100 ms, then about 500 ms of zeros (#4909; the protocol calls it about half a second). An IOProc whose streams cannot all be switched off is not started, because it would keep the microphone on, and the stop is as without `holdSeconds`. A new recording on the held input claims the hold if the input still qualifies: `InputHold.claim` clears the deadline (`Voxt/helper/Sources/VoxtNewHelperKit/InputHold.swift:70-84`), and the recording reads the input directly through an IOProc of its own (`DirectInputTap.swift:6-10`), so the microphone is in use and no engine has to start. Go sends 20 for a dictation and omits the field for a meeting; the hold also ends on expiry, an input failure, sleep or helper exit (`helper-protocol.md` §capture.start). The 15 s drawn here is a constructed demo, not a default.

### Next

What if the input stops giving audio, or the device disappears?

## Step 4 · Silence and a lost device

> **In one line:** One recording's `silentEngines` count walks 0→1→2→3: rebuild, then the default input, then end. A separate recording whose USB device goes away tries the next listed device, then the default, and ends with `deviceLost` when none starts.

### On the stage

- Run A is one recording on the USB microphone. Its record shows `silentEngines`, `input`, and `outcome`: `0 · USB · recording` → `1 · USB · rebuild #1` → `2 · default · rebuild #2` → `3 · — · end`.
- After 1.2 s with no audio the watchdog steps `silentEngines` up by one. At 1 it rebuilds on USB; at 2 it uses the default input; at 3 it ends the job. Audio arriving resets the count to 0.
- The ending depends on whether audio ever came: `device_unavailable` if none did, otherwise the recording so far with reason `noCallback`.
- Run B is a separate recording on the USB microphone. When USB goes away its device record walks `USB gone → next in list (AirPods, did not start) → default (did not start) → end: deviceLost`.
- Two rules: a recording on the default follows a new default; a recording on a chosen input stays there while it is connected.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 1.2 s | no audio after which the watchdog rebuilds the engine |
| 0→1→2→3 | `silentEngines` across three silent engines in Run A |
| 1 | first silent engine: rebuilt on the inputs of the user's order, here USB |
| 2 | second silent engine: replaced with one on the default input |
| 3 | third silence: the job ends |

### In code

A watchdog rebuilds an engine that gives no audio within 1.2 s (`helper-protocol.md` §capture.start). `NoAudioEscalation.silentEngine()` increments `silentEngines` and returns `.order` at 1, `.default` at 2, and `.end` above 2; `engineHeard()` resets it to 0 (`Voxt/helper/Sources/VoxtNewHelperKit/CaptureSource.swift:151-178`; `Voxt/helper/Tests/VoxtNewHelperKitTests/NoAudioEscalationTests.swift:10-28`). Each rebuild before the first buffer counts as a silent engine, and receiving audio resets the count. At `.end`, `restart` ends the job: `device_unavailable` when no audio came at all, else the recording so far with reason `noCallback` (`Voxt/helper/Sources/VoxtNewHelper/Capture.swift:586-591`; `helper-protocol.md` §capture.start).

Run B is a separate recording whose engine had already delivered audio, so its lost-device restart is not counted as a silent engine. When the device in use goes away, `restartOrder(devices, current, gone: true)` drops the gone current device and lists the rest of `devices` in the user's order, then the default input (`CaptureSource.swift:94-99`). The restart loop tries each in turn; if none starts and the device was gone, the recording ends with reason `deviceLost` (`Capture.swift:597-622`), and `capture.restarted` names the `deviceLost` reason when a replacement does start (`helper-protocol.md` §capture.start). In the constructed example the next listed device is AirPods and both it and the default fail to start, so the chain ends `deviceLost`. An explicitly selected device that disappears counts the same way; a recording on the default input follows a new default, while one on a chosen input stays there while it is available.

### Next

This is the last appendix: the sound now has a microphone, and the rest of the book follows it to text.
