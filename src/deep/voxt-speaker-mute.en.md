## Step 1 · The speakers reach the microphone

> **In one line:** A recording carries the microphone's sound, so a video playing on the speakers would be written into the text too; one switch mutes the Mac's default output while the recording runs.

### On the stage

- Left panel, `SWITCH OFF`: a speaker plays a video, a microphone hears the room, and the recognizer writes `the room and the video`.
- Middle: the sound leaves the speaker as three waves and reaches the microphone.
- Right panel, `SWITCH ON`: the speaker is crossed out and marked `muted`, the waves are gone, and the recognizer writes `only your voice`.
- The footnote says only the default output's mute changes; no sound is read, and no permission is needed.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 1 switch | Settings → Audio → Mute system audio while recording |
| 2 recognizer lines | what is written with the switch off, and with it on |

### In code

The setting is `Audio.MuteOutput`. While it is absent the answer is on, so a fresh install and an upgrade both mute; only an explicit off turns it off (`Voxt/internal/settings/settings.go:139-152,179-181`). The package comment states what changes: only the mute of the default output device, through the helper's `output.*` methods, and nothing of the system's sound is read, so no permission is needed (`Voxt/internal/outmute/outmute.go:1-6`; `Voxt/internal/helper/proto/output.go:5-14`). The video and the two recognizer lines are a constructed example.

### Next

If the sound must be heard at the start of the recording, when exactly does the mute happen?

## Step 2 · Sound first, then mute

> **In one line:** The start sound plays first, the mute follows its audible part, and on stop the output comes back before the stop sound plays.

### On the stage

- The `start sound` bar is 400 ms of audible sound; a lighter bar adds the 150 ms margin, and the wait ends at 550 ms.
- `output` turns blue (`MUTED`) at that point and stays blue through the recording.
- At `unmute` the blue band ends, and only then does the `stop sound` bar appear, no more than 300 ms later.
- A dashed cursor moves left to right: the cue, the wait, the recording, the stop.
- The footnote: the start sound waits at most 1 s, and the microphone does not wait for it.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 400 ms | the constructed start cue's audible part |
| 150 ms | the margin added after the audible part |
| 550 ms | 400 + 150, the constructed wait |
| 1000 ms | the cap on the wait for a sound of unknown length |
| 300 ms | the most the stop sound waits for the output to return |

### In code

A session's snapshots say when the recording starts and stops. Entering the recording starts the cue; the mute waits `min(audible part + 150 ms, 1 s)` (`Voxt/mute_link.go:66-76`, with the margin at `Voxt/settings_sounds_controller.go:152-154`). Leaving the recording releases the output at once and plays the stop cue after it, waiting at most 300 ms for the release (`Voxt/mute_link.go:54-64,154-163`). The tests pin the order: the recorded cue log is `pebble:audible, nib:audible`, so neither cue plays while the speakers are muted (`Voxt/mute_link_test.go:85-103`). The 400 ms cue and 550 ms wait are constructed; the 1 s and 300 ms limits are the code's.

### Next

Who actually writes the mute, and what happens if that process dies?

## Step 3 · Go decides, the helper claims

> **In one line:** Go decides when to mute; the helper writes a claim to a journal before it mutes, so a crash leaves a note the next helper can undo.

### On the stage

- `APP · GO` sends `Engage` to the `HELPER`, and the helper sends `mute` to the `OUTPUT`; the output gets a blue dot while it is muted.
- A `JOURNAL` card appears at `output-mute/4012.json`, written before the mute.
- Case 1: `app gone` paints the app red; the helper, still running, unmutes its own claim.
- Case 2: `helper gone` paints the helper red, the file stays, and a `NEXT HELPER` reads it and unmutes the device.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 4012 | the constructed helper pid in the file name |
| 2 s | the timeout on one helper call |
| 2 cases | the app dies, or the helper dies |

### In code

The controller queues every call on one goroutine so a release cannot overtake the mute it undoes; session ids stop a late Engage (`Voxt/internal/outmute/outmute.go:29-33,91-159,299-318,320-345`). The helper keeps its claims and writes each to `<dir>/<pid>.json` before it sets the mute; a journal write failure means nothing is muted (`VoxtNewHelperKit/OutputMute.swift:65-95,176-193`). Undo happens when the app goes away (stdin closing, `helper.shutdown`, SIGTERM/SIGINT/SIGHUP) and before sleep (`VoxtNewHelper/Output.swift:30-64`). After `hello`, the app asks the new helper to `output.recover`: it unmutes a dead helper's claim only if the device is still muted, keeps a failed one for the next recovery, and skips a helper whose pid still runs (`OutputMute.swift:131-161`; `Voxt/internal/outmute/outmute.go:188-213`; `Voxt/internal/helper/proto/output.go:76-87`). Each call has a 2 s timeout (`outmute.go:71-73`). The pid and the file name are a constructed example.

### Next

While one recording runs, the default output can change, the user can unmute, and the Mac can sleep. What does the claim do?

## Step 4 · Following the output

> **In one line:** The claim follows the default device; the user's unmute wins for the rest of the recording, and sleep hands every claim back.

### On the stage

- Output A holds the claim, marked as the default.
- A new default moves the claim to output B and gives A back.
- When the user unmutes, the claim is marked `yours`: it is not muted again and no other device is taken.
- Before sleep, all claims go back and the stage says `Mac asleep`.
- The footnote: devices are found by UID, not by a number that can be reused.

### The numbers on the stage

| Value | Meaning |
|---|---|
| A, B | two constructed output devices |
| 1 claim | one device is muted at a time |

### In code

A device is identified by its UID: an id can be reused by another device, and it changes when a device is reconnected (`Voxt/internal/helper/proto/output.go:16-23`; `VoxtNewHelper/Output.swift:143-178`). On an `output.changed` notice the controller reads the state again, so an old notice cannot look like a user unmute; a different device gives the old one back and adopts the new one (`outmute.go:433-453`). A device that reads as unmuted by the user is released without unmuting, marked yielded, and neither muted again nor replaced for the rest of the session (`outmute.go:455-468`). Before sleep the helper releases every claim and sends `output.released`; the controller then treats the session's output as settled (`Output.swift:48-57`; `outmute.go:252-270`). The two device names are constructed.

### Next

Some outputs have no mute at all, and an old helper may not have the method. What happens then?

## Step 5 · When it cannot mute

> **In one line:** If the output cannot be muted, the recording keeps going and the pill says so for 3 s; nothing about the recording stops.

### On the stage

- `OUTPUT DEVICE` shows the two causes: no mute it can set, or an older helper.
- The `PILL` shows the note on its live-text line: `This output device cannot be muted. Recording continues.` for 3 s.
- In the last phase the note is gone and the microphone still records.
- The footnote: a try page shows no pill, and the log keeps the device's number, not its name.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 3 s | how long the pill's note stays |
| 1 line | the note shares the live-text line |

### In code

An old helper without `output.mute` leaves the output alone (`outmute.go:328-333`). An output with no readable or settable mute, or a call that fails, calls `OnUnmutable` and the recording continues (`outmute.go:350-398`). The note uses the exact translated text and lasts `pillNoteTime` = 3 s; it is shown only while that session records, and a try page is skipped (`Voxt/mute_link.go:213-221,257-275`). The log line uses the device's numeric id because a Bluetooth name can contain a person's name (`outmute.go:61-62`; `mute_link.go:107-110`). Deliberately not expanded here: when another app is in a call, the same pill asks the user to switch to Meetings (`mute_link.go:231-255`); Chapter 12 shows how Meetings records the Mac's sound.

### Next

This ends the appendix, and the book.
