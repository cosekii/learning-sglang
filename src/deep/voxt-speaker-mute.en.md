## Step 1 · The speakers reach the microphone

> **In one line:** A recording carries the microphone's sound, so a video playing on the speakers would be written into the text too; one switch mutes the Mac's default output while the recording runs.

### On the stage

- Left panel, `SWITCH OFF`: a speaker plays a video, a microphone hears the room, and the recognizer writes `the room and the video`.
- The sound leaves the speaker as three waves and reaches the microphone.
- Right panel, `SWITCH ON`: the speaker is crossed out and marked `muted`, the waves are gone, and the recognizer writes `only your voice`.
- On the phone the same two states share one column: the waves appear, then the switch says `ON`, the waves go, and the last line changes.
- A line on the stage defines the default output: the device the Mac plays sound through now.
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

> **In one line:** The start sound plays first, the mute follows its audible part, and on stop the output and a 300 ms timer race to play the stop sound.

### On the stage

- The `start sound` bar is 400 ms of audible sound; a lighter bar adds the 150 ms margin, and the wait ends at 550 ms.
- `output` turns blue (`MUTED`) at that point and stays blue through the recording.
- At `unmute` the blue band ends; the `stop sound` bar appears when the output returns or after 300 ms, whichever comes first.
- The microphone is already recording while the start cue plays; in a 48-dictation test that mixed in the cue, the recognized words did not change.
- On the desktop a grey dashed cursor moves left to right: the cue, the wait, the recording, the stop.
- On the phone the same bars stack vertically, and all three use one scale: 400 ms is 120 units, 150 ms is 45, and 300 ms is 90.
- The footnote: the start sound waits at most 1 s, and the microphone does not wait for it.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 400 ms | the constructed start cue's audible part |
| 150 ms | the margin added after the audible part |
| 550 ms | 400 + 150, the constructed wait |
| 1000 ms | the cap on the wait for a sound of unknown length |
| 300 ms | the most the stop sound waits for the output to return |
| 120 : 45 : 90 | the phone bars, from one scale of 0.3 units per ms |

### In code

A session's snapshots say when the recording starts and stops. Entering the recording starts the cue; the mute waits `min(audible part + 150 ms, 1 s)` (`Voxt/mute_link.go:66-76`, with the margin at `Voxt/settings_sounds_controller.go:152-154`). Leaving the recording releases the output and starts a 300 ms timer for the stop cue; the cue plays when the output is back or when the timer fires, whichever comes first (`Voxt/mute_link.go:54-64,154-163`). The tests pin the order: the recorded cue log is `pebble:audible, nib:audible`, so neither cue plays while the speakers are muted (`Voxt/mute_link_test.go:85-103`). The start cue also reaches the microphone, because capture is already running: Voxt mixed the cue into 48 dictations (192 segments) at voice level and ran Whisper Turbo, and the recognized text matched the recordings without the cue, because in that test the cue is a musical tone rather than speech (`Voxt/docs/behavior.md` §9.2). The 400 ms cue and 550 ms wait are constructed; the 1 s and 300 ms limits are the code's. The desktop and phone bars each derive from one unit-per-ms scale, so their lengths stay in the same ratio as the times.

### Next

Who actually writes the mute, and what happens if a process dies?

## Step 3 · Go decides, the helper claims

> **In one line:** Go decides when to mute; the helper writes a claim to a journal before it mutes. A live helper undoes its own claim; only a dead helper's claim waits for the next helper.

### On the stage

- `APP · GO` sends `Engage` to the `HELPER`, and the helper sends `mute` to the `OUTPUT`.
- A `JOURNAL` card appears at `output-mute/4012.json` while the output is still `unmuted`: the claim is written before the mute.
- Then the output reads `muted`, with a blue dot.
- Case 1: the app goes away. The helper is still alive, unmutes its own claim, and the file is struck through as `deleted`; the output reads `unmuted`.
- A new session writes a new claim and mutes again, labelled `new session`.
- Case 2: the helper dies. The file is kept, and the output stays `muted`.
- The last phase: a `NEXT HELPER` reads the kept file, recovers the dead claim, deletes the file, and the output reads `unmuted`.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 4012 | the constructed helper pid in the file name |
| 2 s | the timeout on one helper call |
| 2 cases | the app dies, or the helper dies |

### In code

The controller queues every call on one goroutine so a release cannot overtake the mute it undoes; session ids stop a late Engage (`Voxt/internal/outmute/outmute.go:29-33,91-159,299-318,320-345`). The helper keeps its claims and writes each to `<dir>/<pid>.json` before it sets the mute; a journal write failure means nothing is muted (`VoxtNewHelperKit/OutputMute.swift:65-95,176-193`). When the app goes away, the helper is still alive and undoes its own claims on stdin closing, `helper.shutdown`, SIGTERM/SIGINT/SIGHUP, and before sleep (`VoxtNewHelper/Output.swift:30-64`). A helper that dies leaves its file and leaves the output muted; after `hello`, the app asks the new helper to `output.recover`, which unmutes a dead helper's claim only if the device is still muted, keeps a failed one for the next recovery, deletes the file when nothing is left, and skips a helper whose pid still runs (`OutputMute.swift:131-161`; `Voxt/internal/outmute/outmute.go:188-224`; `Voxt/internal/helper/proto/output.go:76-87`). Each call has a 2 s timeout (`outmute.go:71-73`). The pid and the file name are a constructed example.

### Next

While one recording runs, the default output can change, the user can unmute, and the Mac can sleep. What does the claim do?

## Step 4 · Following the output

> **In one line:** The claim follows the default device; the user's unmute wins for the rest of the recording, and sleep hands every claim back.

### On the stage

- Output A holds the claim and carries the `default` marker.
- A new default moves the claim to output B, gives A back, and the `default` marker moves to B.
- When the user unmutes, the claim is marked `yours`: it is not muted again and no other device is taken.
- Before sleep, both outputs show `back` and the stage says `Mac asleep: every claim given back`.
- The stage defines UID as the device's stable identity: a number can be reused and changes when a device reconnects.

### The numbers on the stage

| Value | Meaning |
|---|---|
| A, B | two constructed output devices |
| 1 claim | one device is muted at a time |

### In code

A device is identified by its UID: an id can be reused by another device, and it changes when a device is reconnected (`Voxt/internal/helper/proto/output.go:16-23`; `VoxtNewHelper/Output.swift:143-178`). On an `output.changed` notice the controller reads the state again, so an old notice cannot look like a user unmute; a different device gives the old one back and adopts the new one (`outmute.go:433-453`). A device that reads as unmuted by the user is released without unmuting, marked yielded, and neither muted again nor replaced for the rest of the session (`outmute.go:455-468`). Before sleep the helper releases every claim and sends `output.released`; the controller then treats the session's output as settled (`Output.swift:48-57`; `outmute.go:252-270`). The two device names are constructed.

### Next

Some failures leave the output alone, some show a note, and one leaves an uncertain claim. Which is which?

## Step 5 · When it cannot mute

> **In one line:** An old helper and a timed-out call leave the recording alone without a pill; a missing or refused mute, or a journal that cannot be written, shows the 3 s note.

### On the stage

- Row 1, `OLD HELPER`: no output methods; the output is left alone, one log line is written, and no pill appears.
- Row 2, `NO SETTABLE MUTE, REFUSED, OR NO JOURNAL`: the recording continues and the pill shows `This output device cannot be muted. Recording continues.` for 3 s.
- After the 3 s the pill note is gone and the pill returns to its normal size; the recording still runs.
- Row 3, `NO ANSWER`: the claim is marked uncertain, the release still goes at the end, and no pill appears.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 3 s | how long the pill's note stays |
| 2 s | the timeout on one helper call |
| 3 cases | old helper; missing, refused, or unjournalable mute; no answer |

### In code

An old helper without `output.mute` is detected at `HelperReady`, where the controller sets `Supported` false and returns at once; it logs one line and never calls `OnUnmutable` (`Voxt/internal/outmute/outmute.go:188-197,328-333`). An output that has no readable or settable mute calls `unmutable` from `adopt` (`:350-364`); a refused mute (`CodeUnsupported`) or a journal-write failure (`CodeInternal`) also calls it from `take` (`:384-391`). Those are the paths that show the note; it uses the exact translated text for `pillNoteTime` = 3 s, only while that session records, and a try page is skipped (`Voxt/mute_link.go:213-221,257-275`). A call with no answer keeps the claim but marks it `Uncertain` and does not call `OnUnmutable`; at release the helper undoes only a mute it made (`outmute.go:392-417`). A failed `Watch` at the start only logs (`:337-342`). The log line uses the device's numeric id because a Bluetooth name can contain a person's name (`outmute.go:61-62`; `mute_link.go:107-110`). Deliberately not expanded here: when another app is in a call, the same pill asks the user to switch to Meetings (`mute_link.go:231-255`); Chapter 12 shows how Meetings records the Mac's sound.

### Next

The recording can end in more than one way. Do all of them put the sound back?

## Step 6 · How the recording ends

> **In one line:** Stopping, cancelling, failing, a new session, and turning the switch off all give the output back at once; only a normal stop plays the stop sound.

### On the stage

- Four rows: `STOP`, `CANCEL`, `FAILURE`, `SWITCH OFF · IN SETTINGS`.
- One row at a time turns its output chip from `muted` to `output back`.
- Only the `STOP` row says `stop sound plays`; the other three say `no stop sound`.
- By the last phase all four rows show `output back`.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 4 endings | stop, cancel, failure, switch off |
| 1 stop sound | only the normal stop plays it |
| 300 ms | the most the stop sound waits for the output |

### In code

Leaving the recording releases the output at once; the release is `disengage`, which calls `giveBack(true)` (`Voxt/internal/outmute/outmute.go:420-431`). The app releases on any change out of `session.Recording` for the same session, or when a new session starts: stop, cancel, failure and a missed end all take this path (`Voxt/mute_link.go:147-164`). Turning `Audio.MuteOutput` off during a recording calls `muteSettingChanged(false)`, which releases immediately (`:194-202`). The stop cue is played only when `recordingCue` says the stop cue, and the release is given the cue to run after the output is back, or after 300 ms at most (`:54-64,154-163`). The tests exercise cancel and failure as well as stop (`Voxt/mute_link_test.go:104-113`). The four rows and their order are the chapter's constructed example; the release and cue rules are the code's.

### Next

This ends the appendix, and the book.
