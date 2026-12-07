## Step 1 · The helper picks one input

> **In one line:** The helper tries the microphones in the user's order, then the system default, and no words are heard until the first audio arrives 200–400 ms after the request.

### On the stage

- `INPUTS · YOUR ORDER` lists the USB microphone, AirPods, then the default input. That order is `audio.devices`, the preferred list (`Voxt/docs/settings.md:140`).
- The helper tries each in turn; the first one that starts becomes `CHOSEN INPUT`. Here it is the USB microphone, and `fellBack` is no.
- The timeline starts at the request (`t = 0`). `capture.started` and the first audio arrive at 200–400 ms; that is when words are heard.
- Past 400 ms the overlay says "Starting the microphone…". A footnote shows the worst start seen on record, 5.9 s, while three models loaded.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 200–400 ms | request to first audio in the normal case (`startMs`) |
| 400 ms | when the overlay's "Starting the microphone…" appears (`session.WaitMic`) |
| 5.9 s | the worst start seen: the first session after the app started, three models loading, the swap 90% full |

### In code

`capture.start` takes `devices`, Core Audio UIDs in the user's order, and tries them in turn before the default input (`Voxt/docs/helper-protocol.md` §capture.start). When it falls back, `capture.started` says so with `fellBack` and `fallbackReason` (`helper-protocol.md` §4). No input starting is `device_unavailable`; the microphone not allowed is `permission_denied`, and if macOS has not asked yet the job waits for the answer (`helper-protocol.md` §capture.start, §2). `capture.started` is sent with the first audio, 200–400 ms after the request, and the app logs `firstFrameMs`, warns past 1 s and shows the overlay notice past 0.4 s (`helper-protocol.md` §capture.start). The preferred list is `audio.devices` defaulting to `[]`, the system input (`settings.md:140`).

### Next

Once the input is chosen, what happens to the engine when a recording stops?

## Step 2 · A stopped engine stays ready

> **In one line:** A stop closes the input and leaves the engine prepared, so the next recording on the same input starts it in about 280 ms instead of building one for 370–450 ms.

### On the stage

- After a stop, the engine card says "engine stopped and prepared", the input is closed, and the microphone light is off.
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

A recording that stops or is cancelled leaves its engine stopped and prepared, not running (`helper-protocol.md` §capture.start). That closes the input and turns the microphone indicator off. The next `capture.start` on the same input, bound the same way, starts that engine: about 280 ms to the first buffer instead of 370–450 ms for a new one. A configuration change drops the engine, and one that fails to start is replaced by a new engine (`helper-protocol.md` §capture.start).

### Next

A Bluetooth headset can go to sleep between recordings. How does Voxt keep it awake?

## Step 3 · Keeping a Bluetooth input awake

> **In one line:** With a hold, one IOProc keeps a fast Bluetooth input running with every stream switched off, so the next recording does not begin with the headset's silence.

### On the stage

- Without a hold, the AirPods Pro example shows the first 100 ms of voice, then 500 ms of zeros.
- With a hold, the same input stays running, every stream is off, no audio is read, and the microphone is not in use.
- The hold rule: the input runs at 44.1 kHz or more; a dictation asks for 20 s; the demo draws 15 s.
- The hold ends on expiry, an input failure, sleep or helper exit.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 44.1 kHz | the smallest sample rate the hold covers |
| 100 ms | voice at the start of the bad AirPods recording, before the zeros |
| 500 ms | the zeros that follow without a hold |
| 20 s | the hold a dictation asks for; the demo is 15 s |

### In code

With a positive `holdSeconds`, a stop also holds a Bluetooth input that runs at 44.1 kHz or more (`helper-protocol.md` §capture.start). `InputHold` keeps one IOProc on the input with every stream switched off through `kAudioDevicePropertyIOProcStreamUsage`, started before the engine stops. The device keeps running while no audio is read and the microphone is not in use. On AirPods Pro, a recording 5 s or 15 s after another began with the first 100 ms, then about half a second of zeros (#4909). An IOProc whose streams cannot all be switched off is not started, because it would keep the microphone on. Go sends 20 for a dictation and omits the field for a meeting; the hold also ends on expiry, an input failure, sleep or helper exit (`helper-protocol.md` §capture.start). The 15 s drawn here is a constructed demo, not a default.

### Next

What if the input stops giving audio, or the device disappears?

## Step 4 · Silence and a lost device

> **In one line:** A watchdog rebuilds a silent input after 1.2 s, the second silent engine moves to the default input, a third ends the job, and a lost device moves to the next one.

### On the stage

- Three try cards: rebuild #1, rebuild #2 moves to the default input, the third silence ends the recording.
- The ending depends on whether audio ever came: `device_unavailable` if none did, otherwise the recording so far with reason `noCallback`.
- The lost-device row: the next connected device in the list, else the default input, else the recording ends with reason `deviceLost`.
- Two rules: a recording on the default follows a new default; a recording on a chosen input stays there while it is connected.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 1.2 s | no audio after which the watchdog rebuilds the engine |
| 2 | the second silent engine is replaced with one on the default input |
| 3 | the third silence ends the job |

### In code

A watchdog rebuilds an engine that gives no audio within 1.2 s (`helper-protocol.md` §capture.start). Each rebuild before the first buffer counts as a silent engine, and receiving audio resets the count. The second consecutive silent engine is replaced with one on the default input. A third silence ends the job: `device_unavailable` when no audio came at all, else the recording so far with reason `noCallback`. A device that goes away moves the recording to the next connected device in `devices`, else the default input, and none starting ends it with reason `deviceLost` (`capture.restarted` with reason `deviceLost`, then the pill says so). Recording from the default input follows a new default; a recording on an explicitly selected device stays there while it is available (`helper-protocol.md` §capture.start).

### Next

This is the last appendix: the sound now has a microphone, and the rest of the book follows it to text.
