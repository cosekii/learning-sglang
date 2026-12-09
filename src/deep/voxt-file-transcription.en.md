## Step 1 · Two routes

> **In one line:** A dictation puts text at the cursor; on the stage, a recording becomes a text file kept on disk. Both use Voxt and a speech model, but the file route does not open a dictation session.

### On the stage

- The left column is **dictation**: the microphone and helper send sound, one dictation session handles it, and the result appears at the cursor and may also be written to history.
- The right column is **file**: a meeting you recorded, marked "1 hour of sound · on disk", goes through `Voxt transcribe` and becomes text in a file kept on disk; Step 8 shows that file's two formats, SRT and TXT.
- An accent outline moves down the file column as the phase advances: first around the recorded file, then around the text-in-a-file box, so you can follow where the text goes. It marks the station the phase is talking about, not a second route.
- The lines below say: a one-hour meeting is 3,600 s of sound already in a file; decoded — unpacked into raw sound — that is 115.2 MB, about 29 phone photos, and Step 2 counts the bytes; both routes use Voxt and a speech model; the file route has no dictation session or history row.

### Why this needs its own route

The difference is where the result goes and what starts it. A dictation captures sound for the cursor; a recording already exists as a file, and the wanted result is text kept somewhere durable. The stage's example writes it as a file on disk; Step 9 shows the same text can go to standard output instead, creating no file. That file is then archived, played as subtitles, or fed to a script, so the file route writes no history entry and opens no dictation session.

Length does not force the split. The changelog removed the recording length limit (`Voxt/CHANGELOG.md:531`), and `audio.maxSeconds = 0` means no limit (`Voxt/docs/settings.md:150`). The stage's one-hour meeting (3,600 s) is a scale example, not a limit that dictation cannot reach.

### The one-hour cost

One number shows why a file is heavy before recognition sees it:

$$ B = T \times f_s \times b $$

| Symbol | What it is | Where it comes from |
|---|---|---|
| $T$ | audio length | 3,600 s, the stage's one-hour meeting |
| $f_s$ | samples a second | 16,000 per second, `asr.SampleRate`, `asr/asr.go:32` |
| $b$ | bytes per sample | 2 B, 16-bit PCM |
| $B$ | decoded bytes | this step's arithmetic |

### Plugging in the stage's numbers

| Quantity | Arithmetic | Result |
|---|---|---|
| one hour of decoded sound | $3{,}600 \times 16{,}000 \times 2$ | 115,200,000 B = 115.2 MB |

Step 2 repeats this arithmetic on a constructed eight-second file and adds the 44-byte WAV header.

### Worked numbers behind the stage · not drawn

| Quantity | Value | Arithmetic |
|---|---|---|
| phone photos at 4 MB each | 28.8 ≈ 29 | $115.2 \div 4$; the 4 MB per photo is Step 2's comparison, not drawn on this slide |

### The two routes in code

`runTranscribeCLI` passes the command's arguments, standard output, standard error, the socket path and a decode function to `transcribeCLI` (`Voxt/transcribe_cli.go:35-39`). The command itself does no dictation and touches no history. Dictation writes history only when `Privacy.KeepHistory` is enabled, which is the default; it writes none when the setting is off (`Voxt/internal/session/run.go:572-576`, `Voxt/internal/settings/settings.go:373-380`). On the app side, `fileRecognizer` calls `asr.Recognize` directly (`Voxt/transcribe_socket.go:84-87`); it does not go through the session's cleanup, delivery or history writing.

### Next

The file first has to become sound the speech model can read. Step 2 covers decoding.

## Step 2 · Decode to PCM

> **In one line:** The command asks macOS `afconvert` to turn the file into 16 kHz mono 16-bit PCM and holds it as a temporary WAV.

### On the stage

- The orange box on the left is the input `talk.m4a`, marked 8 seconds.
- The blue box in the middle is the Mac sound tool; the stage shows `16 kHz · mono · 16-bit`, and the exact command is below.
- The blue box on the right is the temporary file `audio.wav`.
- A thin bar under the Mac sound tool fills from half to full across the phases, showing the eight seconds being decoded before the temporary file is complete.
- The byte arithmetic is below it; the 8-second lines compare 256 KB to "smaller than one phone photo", and the two lines after that compute the one-hour size.

### The decode command and the bytes

`decodeAudio` checks the file, makes a temporary folder, and runs:

```sh
/usr/bin/afconvert -f WAVE -d LEI16@16000 \
  -c 1 talk.m4a audio.wav
```

Then it reads the WAV back and takes the PCM with `asr.ReadWAV` (`Voxt/transcribe_cli.go:111-139`). `LEI16` is little-endian 16-bit integers, `@16000` is 16 kHz, and `-c 1` is mono. `asr.SampleRate` is 16000 (`Voxt/internal/asr/asr.go:32`).

$$ \text{PCM bytes} = T \times f_s \times b,\qquad \text{WAV bytes} = \text{PCM bytes} + 44 $$

| Symbol | What it is | Size | Where it comes from |
|---|---|---|---|
| $T$ | audio length | 8 s | constructed example |
| $f_s$ | sample rate | 16,000 per second | `asr.go:32` |
| $b$ | bytes per sample | 2 B | 16-bit PCM |
| 44 | WAV header | 44 B | WAV format |

### Plugging in the stage's numbers

| Quantity | Arithmetic | Result |
|---|---|---|
| PCM | $8 \times 16{,}000 \times 2$ | 256,000 B |
| WAV | $256{,}000 + 44$ | 256,044 B |
| duration | $8 \times 16{,}000 \times 2 \div 32{,}000$ | 8 s (back to the original) |
| one-hour meeting | $3{,}600 \times 16{,}000 \times 2$ | 115,200,000 B = 115.2 MB |
| phone photos | $115.2 \div 4$ | about 29 |

`afconvert` also reads the sound of mp4 and mov videos, so a video needs no separate audio extraction. The comment on `decodeAudio` says so (`transcribe_cli.go:111-112`).

### Next

The PCM can go to the model now, but the model lives inside the running Voxt. Step 3 sends it there.

## Step 3 · Handoff over a local socket

> **In one line:** The command sends one JSON request line and the PCM to the running Voxt through the local `transcribe.sock`; it writes the PCM while it reads replies, so a reply can arrive before the last PCM byte.

### On the stage

- The top row is the command, `transcribe.sock` and the running Voxt. The socket says "your account only".
- The line above the dashed box is the default request: `{"op":"transcribe","bytes":256000}`.
- The upper lane is PCM moving right: a bar and a byte counter grow 64,000 → 128,000 → 192,000 → 256,000 as it uploads. The lower lane is replies coming back from the right; cue 1's reply arrives when 128,000 B have been sent — after two 64,000-byte reads — while later PCM is still uploading.
- The line below the dashed box names the reply fields: `op` is the action, `segment` is one cue, and `done` plus `count` is the finished reply and how many cues it holds.

### Request and replies

The request is **one JSON line**, followed directly by the PCM:

```json
{"op":"transcribe","bytes":256000}
```

`Request` has three fields (`Voxt/internal/fileasr/socket.go:34-39`), but `Lang` carries `json:"lang,omitempty"` (`socket.go:38`) and `Transcribe` marshals the struct directly (`socket.go:146`). With no `--lang`, the key is absent from the wire; after Unmarshal the field is `""`, which tells the app to use dictation's language hint (`transcribe_socket.go:77-79`). One request line is at most 4 KiB (`socket.go:25-29`).

`op` names the action, `transcribe`; `bytes` gives the PCM length. The reply is **one JSON line per cue**, ending with a `done` line:

```json
{"segment":{"start":0,"end":3350000000,"text":"Good morning."}}
{"segment":{"start":3400000000,"end":7850000000,"text":"See you at noon."}}
{"done":true,"count":2}
```

`segment` carries one cue's start, end and text; `done` says the reply stream ended; `count` says how many cues came back. `Segment` times are integer nanoseconds, because Go's `time.Duration` marshals as an integer number of nanoseconds (`Voxt/internal/fileasr/fileasr.go:26-31`).

### Why it does not wait for the whole upload

`Transcribe` uses a goroutine to write the request line and the whole PCM, while the main goroutine reads replies (`socket.go:168-176`). On the server side, after reading the request line (`socket.go:131-146`), `transcribe` hands the PCM to `fileasr.Run` through an `io.LimitReader`; `Run` reads 64,000 bytes at a time (2 seconds, `fileasr.go:36-37`) and cuts and recognizes as it goes. A cue's reply can therefore come back while later PCM is still uploading. The two arrows on the stage point in opposite directions for that reason.

$$ \text{reply}_i \text{ can arrive while } \text{uploaded} < \text{Request.Bytes} $$

| Symbol | What it is | Where it comes from |
|---|---|---|
| $\text{reply}_i$ | the reply for cue $i$ | `socket.go:41-46` |
| $\text{uploaded}$ | PCM bytes the app has received when $\text{reply}_i$ arrives | `socket.go:168-176`; from 0 up to `Request.Bytes` |
| Request.Bytes | the PCM's total byte count | `socket.go:35-39`, 256,000 here |
| 64,000 | bytes read at a time | `fileasr.go:36-37` |

### Plugging in the stage's numbers

| Quantity | Arithmetic | Result |
|---|---|---|
| `Request.Bytes` | $8 \times 16{,}000 \times 2$ | 256,000 B |
| one read | $64{,}000 \div 32{,}000$ | 2 s |
| uploaded bytes when cue 1's reply arrives | constructed: after two reads | 128,000 B (4 s), less than 256,000 B |
| request-line cap | $4 \times 1{,}024$ | 4,096 B |

### Where the socket lives, and who can open it

The socket is named `transcribe.sock` and sits in the app's data folder (`socket.go:16-17`). `historyapi.Listen` binds it and chmods it to `0600` (`historyapi/server.go:101-114`). It has no network port, and only your account can open it. The command reads none of your folders; it reads only the file you name.

### Next

The app cuts cues while the PCM arrives. Step 4 covers how a pause ends a cue.

## Step 4 · A pause ends a cue

> **In one line:** The cutter looks at 10 ms slices, and 450 ms of quiet ends a cue.

### On the stage

- The top rule is cue 1's range, 0.00–3.35 s; cue 2 opens at its speech (3.70 s) and closes at 7.85 s on this step.
- The waveform is blue for speech and grey for quiet.
- After cue 1's speech ends at 2.90 s, an orange bar grows with the quiet; at 450 ms it closes cue 1's right edge at 3.35 s. Cue 2 opens when its speech arrives at 3.70 s; its speech ends at 7.40 s and its right edge grows with its own quiet to close at 7.85 s. Step 5 explains the 300 ms backdated start at 3.40 s.
- The two lines below say: the cutter looks at 10 ms slices; the quiet at the end stays with the cue.

### The end condition and the slice

The constants are in `Voxt/internal/meeting/cutter.go:9-19`: `cutterFrame = 10 ms`, `cutterSilenceCut = 450 ms`. The end condition is `c.silence >= cutterSilenceCut` (`cutter.go:70-74`). The cutter's 10 ms slice is its own unit; the audio frame from chapter 3 is 100 ms.

$$ \text{cue end} = \text{last speech} + 450\ \text{ms} $$

| Symbol | What it is | Where it comes from |
|---|---|---|
| last speech | the last slice over the energy gate | `cutterSpeechRMS = 800`, `cutter.go:18` |
| 450 ms | quiet that ends a cue | `cutterSilenceCut`, `cutter.go:12` |
| cue end | the time the cue ends | `finalize`, `cutter.go:119-127`; 3.35 s here |
| 10 ms | one cutter slice | `cutterFrame`, `cutter.go:11` |

### Plugging in the stage's numbers

| Quantity | Value | Arithmetic |
|---|---|---|
| cue 1 speech ends | 2.90 s | constructed |
| cue 1 ends | 3.35 s | $2.90 + 0.45$ |
| cue 2 speech ends | 7.40 s | constructed |
| cue 2 ends | 7.85 s | $7.40 + 0.45$ |

### Why the quiet at the end stays

The `End` from `finalize` is the slice that triggered the end, and the buffer already holds those 450 ms (`cutter.go:119-127`). The chapter keeps them in the audio and in the SRT end time; what each provider does with trailing silence is outside this chapter.

### Next

The start of a cue has one more rule. Step 5 covers the 300 ms lead-in.

## Step 5 · Starting 300 ms early

> **In one line:** A new cue starts 300 ms before its speech, so the first consonant is not cut off; when a pause ends a cue, less than 350 ms of speech is dropped, while the last part at EOF is flushed without that check.

### On the stage

- The waveform is the same as Step 4: cue 1 0.00–3.35 s and cue 2 3.40–7.85 s. Cue 2's right end is only shown once the playhead reaches it; at phase 2 the bar is still open on the right, and the 3.40–7.85 s label and right cap appear at the last phase.
- A thin playhead sweeps left to right across the waveform as the phases advance, so the 300 ms lead-in can be seen before the speech.
- The blue block's right edge sits at cue 2's speech onset (3.70 s); it grows 300 ms leftward so the cue's left edge lands at 3.40 s. The boundary is the result of the lead-in, not a fixed line.
- The two lines below say: speech starts at 3.70 s, the cue starts at 3.40 s, and that keeps the first consonant.

### The start and the minimum

`pushFrame` adds the current frame to the ring before it calls `startUtterance` (`cutter.go:51-62`, `95-105`). `startUtterance` copies the whole ring into the cue buffer, then the loop appends the same first speech frame again (`cutter.go:62`). With a full 300 ms ring, the cue therefore holds 290 ms of earlier sound and the first 10 ms speech frame twice. The reported start is still `speech onset − 300 ms`.

The stage shows the cue ranges and the 300 ms lead-in. The 350 ms minimum, the 800 speech threshold (`cutterSpeechRMS`), and the 290 ms plus duplicated frame are **not drawn**.

A short cue is refused in `finalize(end, true)`: `voicedDur < cutterMinUtterance` (350 ms) returns `false` (`cutter.go:119-127`). This runs on the pause path. When the file ends, `fileasr.Run` calls `c.Flush()` (`fileasr.go:67-68`), and `Flush` emits the remaining buffer directly, without calling `finalize` and without the 350 ms check (`cutter.go:84-92`).

$$ \text{cue start} = \max(0,\ \text{speech onset} - 300\ \text{ms}),\qquad \text{keep}_{\text{pause}} \iff \text{voiced} \ge 350\ \text{ms} $$

| Symbol | What it is | Where it comes from |
|---|---|---|
| speech onset | the first voiced slice | `cutterSpeechRMS = 800` |
| 300 ms | lead-in at the start | `cutterPreRoll`, `cutter.go:15` |
| cue start | where the cue begins | $\max(0,\ \text{speech onset} - 300\ \text{ms})$ |
| voiced | total voiced time in the cue | `voicedDur`, `cutter.go:28` |
| 350 ms | the least speech a pause-ended cue needs | `cutterMinUtterance`, `cutter.go:13` |
| $\text{keep}_{\text{pause}}$ | whether the pause path keeps the cue | `finalize(end, true)`, `cutter.go:119-127` |

### Worked numbers behind the stage · not drawn

| Quantity | Value | Arithmetic |
|---|---|---|
| cue 2 speech starts | 3.70 s | constructed and drawn |
| cue 2 starts | 3.40 s | $3.70 - 0.30$, drawn |
| a pause-ended cue with 200 ms of speech | dropped | $200 < 350$, constructed, not drawn |
| the last 200 ms at EOF | kept | `Flush` skips the check, `cutter.go:84-92`, not drawn |

### Next

If someone keeps talking, the 450 ms rule never fires. Step 6 covers the 7-second cap.

## Step 6 · The 7-second cap

> **In one line:** When a cue reaches 7 s without a long pause, the cutter cuts inside the quietest 100 ms of the last second, and the rest continues as the next cue.

### On the stage

- The two blue rules are piece 1, 0–6.51 s, and piece 2, 6.51–9 s.
- Desktop prints the cue times, 0–6.51 s and 6.51–9 s. Phone labels the same two pieces CUE 1 and CUE 2 and leaves the numbers off; both go straight to the zoomed panel below.
- The panel zooms the 6.0–7.0 s search second into bars. On desktop one 100 ms window is 64 px wide; on the phone it is 26 px.
- Every frame outside the trough is at or above the 800 speech gate, so the constructed waveform never collects 450 ms of quiet and the 7 s cap still fires. Only 6.45–6.55 s is quiet.
- A blue window is held on a few representative 100 ms windows, one per phase: 6.10–6.20, 6.30–6.40, 6.45–6.55, 6.46–6.56 and 6.90–7.00 s. A line under it reads the window's RMS, the root-mean-square sample amplitude. The amber window holds the lowest RMS found so far: it moves to 6.30–6.40 and then to 6.45–6.55. The 6.46 s window has the same RMS as 6.45 s, and the strict `<` keeps the first, 6.45 s.
- The dashed grey line marks the 6.50 s midpoint of that quiet window; the solid line 10 ms later is the 6.51 s reported cut.
- The bottom lines say: 7 s arrived without a pause, hold a few windows and keep the lowest RMS, and the remaining 2.49 s becomes the next cue.

### Trigger and cut point

When `end - c.utterStart >= cutterMaxSegment` and the 450 ms rule did not fire, `pushFrame` calls `cutAtQuietest` (`cutter.go:75-78`). `cutterMaxSegment` is 7 seconds. `cutAtQuietest` searches `cutterQuietSearch = 1 s` with a `cutterQuietWindow = 100 ms` window (`cutter.go:16-17`, `cutter.go:130-147`). The constructed waveform keeps every non-trough frame at or above `cutterSpeechRMS = 800` (`cutter.go:18`), so a 450 ms quiet run never forms before 7 s and this cap is the rule that fires. In the code the candidate window steps one 10 ms frame at a time, and the strict `rms < best` keeps the first window that reaches the minimum (`cutter.go:189-199`); the stage holds five representative windows so each can be read.

$$ \text{search} = [\,7 - 1,\ 7\,]\ \text{s},\qquad w^* = \arg\min_{w \subset \text{search}} \mathrm{RMS}(w),\qquad \text{cut} = \text{mid}(w^*) $$

| Symbol | What it is | Where it comes from |
|---|---|---|
| 7 s | the length cap of one cue | `cutterMaxSegment`, `cutter.go:14` |
| search | the last second | `cutterQuietSearch`, `cutter.go:16` |
| $w$ | a 100 ms window | `cutterQuietWindow`, `cutter.go:17` |
| $w^*$ | the quietest window | `quietestCutOffset`, `cutter.go:189-199` |
| RMS | root-mean-square sample amplitude, $\sqrt{\mathrm{mean}(v^2)}$ | `frameRMS`, `cutter.go:165` |
| cut | the midpoint of $w^*$ in the buffer | `bestOff + winBytes/2`, `cutter.go:199`; 6.51 s here |

### Worked numbers behind the stage · not drawn

| Quantity | Value | Where it comes from |
|---|---|---|
| continuous speech | 9 s | constructed and drawn |
| search range | 6.0–7.0 s | $7 - 1$ to $7$, drawn |
| input quiet window | 6.45–6.55 s | constructed and drawn |
| reported cut | 6.51 s | drawn |
| piece 1 | 0–6.51 s | the cut, drawn |
| piece 2 | 6.51–9 s | $9 - 6.51 = 2.49$, drawn |
| buffer at 7 s | 701 frames | 700 input frames plus a second copy of the first speech frame, not drawn |
| search start in the buffer | frame 601 | $701 - 100$, not drawn |
| quiet frames in the buffer | 646–655 | input frames 645–654, shifted by the duplicate, not drawn |
| best offset | 45 frames | $646 - 601$, not drawn |
| cut arithmetic | $(601 + 45 + 5) \times 10$ ms | the buffer calculation, not drawn |

The first speech frame is stored twice. `pushFrame` adds it to the ring, `startUtterance` copies the whole ring (now holding that frame) into `c.buf`, and `pushFrame` then appends the same frame again (`cutter.go:51-62`). That extra frame shifts every later sample by 10 ms: the input quiet window at 6.45–6.55 s sits at buffer frames 646–655. The buffer holds 701 frames when input time reaches 7 s, so `quietestCutOffset` searches from buffer frame 601. The quiet window's offset is 45 frames, and the function adds half a window, 5 frames (`cutter.go:179-199`). The reported cut is therefore 6.51 s, one frame after the input window's 6.50 s midpoint. The next cue starts at that cut, so 2.49 s remains to 9 s.

The cut is not fixed at 6.51 s. The quiet window in this step is constructed, and the reported cut follows whichever 100 ms window is quietest in the last second. `cutAtQuietest` keeps the sound after the cut in `c.buf` and sets `utterStart` to the cut (`cutter.go:135-146`).

Cutting keeps each recognition request short because recognizing a long recording in one pass is slow and memory-heavy. Chapter 4's deep dive keeps the public segmented-recognition lineage and its measured numbers.

### Next

With the cues cut, the app sends each one to the model. Step 7 covers recognition.

## Step 7 · Recognize one cue at a time

> **In one line:** Voxt recognizes each cue with the speech model chosen for Transcribe, returns the cues in order, and drops a cue whose text is empty.

### On the stage

- The wide blue box on top is Transcribe's speech model, with a note that it is chosen in Settings → Speech models.
- While the model works on a cue its outline turns amber and thicker; when the answer comes back it returns to blue. A counter under the box climbs 0 → 1 → 2 as the two answers arrive.
- Two rows follow: the orange box on the left is a cue's time range, and the arrow points to the text in the neutral box on the right.
- The line at the bottom says an empty answer is left out.

### Where the recognizer comes from

`fileRecognizer` reads the Transcribe feature model on the main thread: `a.featureModel(local.ASR, hotkey.Transcribe)` (`Voxt/transcribe_socket.go:64-67`). If no model is installed, it returns an error and the command exits with code 4. The language hint is chosen like this:

```go
if languageTag == "" {
    languageTag = p.lang
}
```

`p.lang` comes from `session.SpeechLang(a.prefs, i18n.Locale())` (`transcribe_socket.go:77-79`). The language hint tells the model which language to expect; it is not the text to transcribe. Recognition itself is `asr.Recognize(ctx, prov, pcm, languageTag, nil, "", asr.Feed{})` (`transcribe_socket.go:84-87`).

$$ \text{segments} \le \text{cues} $$

$$ \text{segment only when } \mathrm{trim}(\text{text}) \ne "" $$

| Symbol | What it is | Where it comes from |
|---|---|---|
| cues | the cues handed out by the cutter | Steps 4–6 |
| `text` | the model's answer for one cue | `asr.Recognize` |
| `trim` | strips leading and trailing space | `fileasr.go:50` |
| segments | the cues sent back to the command | `fileasr.go:53-55` |

### Plugging in the stage's numbers

| Cue | Time | Model answer | Sent back? |
|---|---|---|---|
| 1 | 0.00–3.35 s | `Good morning.` | yes |
| 2 | 3.40–7.85 s | `See you at noon.` | yes |
| empty | — | `""` | no |

`fileasr.Run` calls `rec` once per `Utterance`, and `strings.TrimSpace` plus `continue` drops an empty answer (`fileasr.go:44-56`). It processes cues in cutter order, so replies come back in recording order; because the transfer is concurrent, cue 1's reply can arrive while cue 2's PCM is still uploading (Step 3).

### Next

Each cue now has its text and times. The command turns them into a file. Step 8 covers SRT and TXT.

## Step 8 · Write SRT or TXT

> **In one line:** The same cues can be numbered SRT with start and end times, or TXT with one line per cue.

### On the stage

- The blue box on the left is SRT: each cue has a number, an `HH:MM:SS,mmm` start and end, and its text.
- The orange box on the right is TXT: only the text, one line per cue.
- The two panels are **previews** of the same two cues in the two formats. The command writes only one chosen format per run (`FormatText` or `FormatSRT`), never both; Step 9 shows that single output write. A status line under the panels follows the preview from SRT cue 1 to SRT ready to TXT ready.

### The two formats

The loop in `Write` is at `Voxt/internal/fileasr/fileasr.go:84-99`:

- `FormatText`: `fmt.Fprintln(&b, text)`, one line per cue.
- `FormatSRT`: `fmt.Fprintf(&b, "%d\n%s --> %s\n%s\n", i+1, srtTime(s.Start), srtTime(s.End), text)`.
- SRT writes one extra blank line between cue 1 and cue 2 (the `\n` when `i > 0`).

$$ \text{srtTime}(d) = \text{HH}:\text{MM}:\text{SS},\text{mmm} $$

| Symbol | What it is | Where it comes from |
|---|---|---|
| $d$ | a `time.Duration` | `Segment.Start` / `End` |
| `HH` | hours | `d / 3,600,000 ms` |
| `MM` | minutes | `d / 60,000 ms mod 60` |
| `SS` | seconds | `d / 1,000 ms mod 60` |
| `mmm` | milliseconds | `d mod 1,000 ms` |

`srtTime` clamps a negative value to 0 (`fileasr.go:102-104`).

### Plugging in the stage's numbers

| Cue | Times | Text |
|---|---|---|
| 1 | `00:00:00,000 --> 00:00:03,350` | `Good morning.` |
| 2 | `00:00:03,400 --> 00:00:07,850` | `See you at noon.` |

TXT has two lines: `Good morning.` and `See you at noon.`.

### Next

The cues now have a format. Step 9 covers when the output file is opened.

## Step 9 · Open the output only after success

> **In one line:** The command recognizes every cue first; if any cue fails it opens no output, and after success it writes once.

### On the stage

- Each phase is a separate run of the same command, and every run starts from the same earlier one-cue `talk.srt`: `1`, `00:00:00,000 --> 00:00:02,000`, `Meeting at noon.` Each phase adds one run card and keeps the earlier ones, so the final phase shows all three results at once: run A, run B and run C.
- Run A fails recognition at cue one. The command never opens the file, so the card keeps that old cue.
- Run B succeeds and replaces the whole file with the two new cues in one write: `Good morning.` and `See you at noon.`, 96 bytes.
- Run C succeeds at recognition but the write fails partway. The card is dashed and shows the first 92 bytes of the same file, cut inside cue two.
- A shared record strip beneath the three cards names the record every run leaves: 0 history rows, no recording kept, and one log line each. Run A's line is at warning level because recognition fails; runs B and C write their lines at the normal level, because the disk-write failure in run C happens after that line was written.

### Why recognition failure creates or overwrites no output

The command builds the whole result in an in-memory `bytes.Buffer`. If recognition fails midway, `err != nil` and the function returns before opening the output, so it creates no new file and overwrites no old file (`Voxt/transcribe_cli.go:73-87`). With `-o -` or no `-o`, it writes the buffer to standard output and creates no file (`transcribe_cli.go:94-97`). With `-o FILE`, only after recognition succeeds does the command call `os.WriteFile` (`transcribe_cli.go:98-101`). That write is not atomic: a disk-write failure can truncate the old file or leave a partial new file, so the chapter does not promise that every failure leaves no partial file. The record comes from the socket server, which reports each request's end to `logFileTranscription`; when the socket request ends with an error it writes the same fields but marks the entry a warning and appends the error (`Voxt/transcribe_socket.go:90-98`, `Voxt/internal/fileasr/socket.go:98-101`). `os.WriteFile` runs after `fileasr.Transcribe` returns (`transcribe_cli.go:98-101`), so a disk-write failure never reaches this hook. In this step's tables, `cli.go` is `Voxt/transcribe_cli.go`.

$$ \text{output} = \begin{cases} \text{none} & \text{any cue fails} \\ \text{to stdout} & \text{success, no \texttt{-o} or \texttt{-o -}} \\ \text{WriteFile} & \text{success, \texttt{-o FILE}} \end{cases} $$

| Symbol | What it is | Where it comes from |
|---|---|---|
| cue | one recognized segment | Steps 7–8 |
| fail | a recognition error for one cue | `fileasr.go:44-56` |
| buffer | all cue text held in memory | `cli.go:92-93` |
| `-o` | where the result goes; the default is `-`, standard output | `cli.go:43` |
| WriteFile | the single non-atomic write, only with `-o FILE` | `cli.go:98-101` |
| stdout | standard output; the buffer goes there when `-o` is `-` | `cli.go:94-97` |
| output | none, standard output, or the file | `cli.go:73-101` |
| record | history rows, recording kept and the one log line | `socket.go:90-101` |

### Plugging in the stage's numbers

| Run | Cues | Failures | `talk.srt` | Record |
|---|---|---|---|---|
| run A | 2 | 1 (cue 1 fails) | unchanged: the earlier one-cue file, 49 B | 0 history rows, no recording, one log line at warning level |
| run B | 2 | 0 | the two new cues, written once, 96 B | 0 history rows, no recording, one log line at normal level |
| run C | 2 | 0 | cut short inside cue 2, a 92 B prefix | 0 history rows, no recording, one log line at normal level |
| run B with `-o -` or no `-o` | 2 | 0 | no file is created; the SRT text goes to standard output | same record as run B |

The phases are alternate outcomes of the same starting file, not one command's sequence: each run begins from the same 49-byte file and has its own record. An SRT cue is the number and its newline (2 bytes), the `HH:MM:SS,mmm --> HH:MM:SS,mmm` line (29 bytes) plus its newline, then the text plus its newline. A later cue also adds the blank separator line. Old file: $2 + 30 + 17 = 49$. New file: $(2 + 30 + 14) + 1 + (2 + 30 + 17) = 46 + 50 = 96$. Run C writes 92 bytes: the same text cut after `See you at no` drops `on.` and the final newline, $96 - 4 = 92$.

### Next

The output is done. Step 10 looks at what this route leaves on the Mac.

## Step 10 · No history, no recording

> **In one line:** The file route writes no history entry and keeps no recording; it writes one log line without the transcript.

### On the stage

- The left card is this run's record: `history rows 0`, `recording kept no`, `transcript in the log none`. Dictation may write history; this route does not.
- For a valid request that reaches the handler, the right card is the one thing it writes: a single log line, `transcribed a file for the command line: 8s of audio, 2 segments`.
- Two statement lines say the log holds the length and cue count, never the transcript, and that any error the transcription handler returns turns that same line into a warning; the history stays 0, and the later disk-write failure changes neither.

### How the code keeps it clean

Dictation writes history only when `Privacy.KeepHistory` is enabled, which is the default; it writes none when the setting is off (`Voxt/internal/session/run.go:572-576`, `Voxt/internal/settings/settings.go:373-380`). The file route's `fileRecognizer` calls `asr.Recognize` directly (`transcribe_socket.go:84-87`); it never calls the session's `keep()`, so it writes no history record and keeps no history WAV. The command does write a temporary `audio.wav` while decoding, and removes the temporary folder when it returns (`transcribe_cli.go:111-139`). For a request that parses, the completion hook builds one `core.LogEntry` whose message is `fmt.Sprintf("transcribed a file for the command line: %s of audio, %d segments", ...)` (`transcribe_socket.go:90-98`). That message contains no recognized text. This is the app's own diagnostic log, not chapter 9's access log; each segment is one cue. `Server.handle` calls `Done` for every request that parses (`Voxt/internal/fileasr/socket.go:92-101`) and passes it the error the handler returned. That error is not only a recognition failure: `fileRecognizer` returns one when no speech model is installed for Transcribe (`transcribe_socket.go:74-76`) or when its provider cannot start (`:80-83`), and `transcribe` also returns one when the upload ends early (`fileasr/socket.go:120-122`). Any of them marks the entry a warning and appends the error (`transcribe_socket.go:95-97`); the history row is still not written and no recording is kept. Two requests never reach `Done`: a malformed request returns at `fileasr/socket.go:92-96`, and a dial failure is rejected before any handler runs (`fileasr/socket.go:140-143`). The disk-write error happens after `fileasr.Transcribe` returns (`transcribe_cli.go:98-101`), so it cannot change the line.

Counterexamples: with Voxt closed, the command prints `Voxt is not running. Open Voxt, then run the command again.` and exits (`transcribe_cli.go:82-85`) before any request. With the Transcribe speech model missing, the request does reach the app and the one log line becomes a warning carrying the missing-model error even though recognition never started (`transcribe_socket.go:74-76`).

$$ \text{log} = \{\text{audio length},\ \text{segment count},\ \text{error?}\} $$

In this step's tables, `socket.go` is `Voxt/transcribe_socket.go`.

| Symbol | What it is | Where it comes from |
|---|---|---|
| $\text{log}$ | the one entry written to the app's log | `core.LogEntry`, `socket.go:90-98` |
| audio length | the duration computed from the PCM bytes | `req.Bytes/2/16000`, `socket.go:53-55` |
| segment count | the cues sent back to the command | `fileasr.go:53-55` |
| error | the failure text when there is one | `socket.go:95-97` |

### Plugging in the stage's numbers

| Quantity | Arithmetic | Result |
|---|---|---|
| audio length | $256{,}000 \div 2 \div 16{,}000$ | 8 s |
| segment count | the two cues' replies | 2 |
| log line | length rounded to the second, then the count | `transcribed a file for the command line: 8s of audio, 2 segments` |
| error | none on this run | absent |

### Next

Step 11 shows where the audio goes.

## Step 11 · Where the audio goes

> **In one line:** Each cue's audio goes to the model chosen for Transcribe, on this Mac or a remote service.

### On the stage

- The decoded audio box sends one arrow to the provider selected for Transcribe. A selector above it lists the two choices: the on-device model on this Mac, and the remote speech service.
- The selector first sits on the remote service: the arrow goes there and the on-device box is marked not selected. Then it moves to the on-device model: the arrow follows and the remote box is marked not selected. One setting at a time, so one run never sends the same cue to both.
- The last line asks how the on-device model files reach this Mac.

### The model

`fileRecognizer` reads the Transcribe feature model (`transcribe_socket.go:64-67`) and gets that model's provider with `a.local.ASR(ctx, p.id)` (`transcribe_socket.go:80`). The model can be installed on this Mac or configured as a remote service. The Privacy section of `docs/transcribe.md` says the audio goes where Transcribe's audio goes, the on-device model or the remote service, and Voxt keeps nothing of it.

$$ \text{provider} = \text{model}(\text{Transcribe}) $$

$$ \text{provider} \in \{\text{on this Mac},\ \text{remote}\} $$

| Symbol | What it is | Where it comes from |
|---|---|---|
| provider | where one cue's audio is recognized | `socket.go:64-80` |
| Transcribe | the feature whose model is chosen in Settings | `socket.go:64-67` |
| on this Mac | the model installed and run locally | this step's left box |
| remote | the service set for Transcribe | `transcribe.md` |
| audio | each cue's PCM bytes | Steps 2–7, 256,000 B for the constructed file |

### Plugging in the stage's numbers

| Run | Audio | Provider | Kept by Voxt |
|---|---|---|---|
| stage | 256,000 B, cut into 2 cues | one of the two boxes, chosen by Transcribe | nothing |

In this step's tables, `socket.go` is `Voxt/transcribe_socket.go` and `transcribe.md` is `Voxt/docs/transcribe.md`.

| Question | Answer | Source |
|---|---|---|
| Where does the audio go? | the model chosen for Transcribe | `socket.go:64-80` |
| On-device or remote? | whichever Transcribe is set to use | `transcribe.md` |

### The next question

The file route works, but it depends on an installed speech model and a running Voxt. How model files themselves reach this Mac is the next chapter's question.
