## Step 1 · Two channels become one track

> **In one line:** A stereo mic sends the same sound twice, one row of numbers per channel; the helper averages the rows position by position into one track, which is the first thing the capture code does with a buffer.

### On the stage

- A channel is one signal path carrying the same sound, not a second microphone. A stereo mic has two, so two numbers describe each instant. The stage says this in plain words under the title.
- Each number is the wave's height at that instant, in the same −1…1 unit the float samples use. A positive number is a peak above the quiet centre line; a negative one is a trough below it.
- The two upper rows are channel A and channel B. Each column is one instant: at the first, A holds 0.12 and B holds 0.24.
- The helper averages each column, $(\text{A}+\text{B})/2$, and writes one number below: $(0.12+0.24)/2=0.18$.
- The bottom row is the one track every later step works on.
- Two rows at the example device rate of 48,000 numbers a second each make 96,000 numbers arrive each second; after the average one row carries 48,000. That average is the only step that can halve the count: two descriptions of one sound become one.
- The path under the rows names the capture chain from the microphone: mic (2 channels) → one track → 16 kHz → 100 ms frames, with the average marked as where this step stands. The stage names where the later boxes are shown: 16 kHz at Step 2, frames at Step 3, the two copies at Step 6. On a phone that four-node path is replaced by the same note as a footnote (`later: 16 kHz at Step 2 · copies at Step 6`), which preserves the destination without the desktop row.

### Formula

$$
m_i=\frac{1}{C}\sum_{c=1}^{C} x_{c,i}
$$

| Symbol | Meaning | Source |
|---|---|---|
| $x_{c,i}$ | Channel $c$'s number at instant $i$ | Example values on the stage |
| $C$ | Channel count | 2 on the stage; the device reports its own |
| $m_i$ | The one-track number at instant $i$ | Calculated here |

The stage draws the two-channel case, so the divisor is 2: $m_i=(a_i+b_i)/2$. The code divides by whatever count the buffer reports, so a mono input copies through unchanged.

### The numbers on the stage

| Instance | Channel A | Channel B | Average |
|---|---:|---:|---:|
| 1 | 0.12 | 0.24 | 0.18 |
| 2 | 0.20 | 0.40 | 0.30 |
| 3 | 0.28 | 0.56 | 0.42 |

| Quantity | Calculation | Result |
|---|---|---:|
| Numbers arriving each second (2 channels) | $2\times48{,}000$ | 96,000 |
| Numbers left in the one row each second | $96{,}000/2$ | 48,000 |

### Scope

The values are constructed to make the averaging visible; they are not a recording. The 48,000 is an example device rate: the helper reads the rate the input actually reports. The average is real per-column arithmetic on those numbers (`v / Float(channels)`), not a label.

### Next

Now there is one row, but still at the device's 48,000 numbers a second. Step 2 switches to a second constructed example, a 44,100-a-second mic, so output times fall between inputs; it resamples to 16,000, and Step 3 cuts the result into 100 ms frames.

### Sources

Public baseline: <code>sglang-omni@<wbr>91d06c70b00746c0<wbr>b2b84db12a318240db360f1d</code>; paths are relative to that repository.

- Downmixing any channel count to one track, `v / Float(channels)`: <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelperKit/<wbr>CaptureSource.swift:33-53</code>.
- The capture path's order, downmix then resample then framer: <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelperKit/<wbr>CaptureSource.swift:4-12</code>; the tap hands each buffer to the downmix at <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelper/<wbr>Capture.swift:703-716</code>.
- Default 16,000 Hz and 100 ms: <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelper/<wbr>Capture.swift:150-160,<wbr>267-268</code>.
- Emitted frames as `capture.pcm`: <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelper/<wbr>Capture.swift:506-515</code>; protocol defaults: <code>Voxt/<wbr>docs/<wbr>helper-protocol.md:105-107</code>.

## Step 2 · A second example: the row is resampled to 16,000 a second

> **In one line:** This step switches to a second constructed example — a 44,100-a-second mic, not Step 1's 48,000 row — so 16,000 output times fall between its inputs; the helper computes each output from the numbers around its time instead of keeping one input and dropping the rest.

### On the stage

- This is a new constructed example, labelled NEW EXAMPLE on the stage with the direction 44,100 in → 16,000 out: a 44,100-a-second mic, not Step 1's 48,000 row. The stage also says the sound and its length stay the same; only the sample times change. The time line holds its numbers; each blue dot is one number, and its height is the wave height then.
- Two amber diamonds mark output times at 16,000 a second. The first lands on the first input dot and is labelled output 0 = 0.10; the second lands between the third and fourth input dots and is labelled output 1 ≈ 0.35, so its value cannot be either of them.
- The two neighbours are labelled input 0.20 and input 0.40; their labels are blue like the input dots. The stage first writes the exact chain: $44{,}100\div16{,}000=2.75625$, then $2.75625-2=0.75625$, then $1-0.75625=0.24375$. It then blends the neighbours as $0.24375\times0.20+0.75625\times0.40\approx0.35$; the phone stage shows the same weights rounded to three decimals. The output marker and its 0.35 label are amber.
- The stage writes $2.75625$ is not a whole number of inputs per output, so there is no “every third input” to keep.
- A second line gives a 48,000-a-second mic: $48{,}000\div16{,}000=3$, so output times coincide with every third input time. Coinciding is not copying. At every output time, including the coinciding ones, the converter's filter combines nearby inputs; the stage's straight-line example is not that filter.
- The footnotes say the drawn blend is a straight line and the converter uses its own filter, and that 44,100 and 48,000 are example device rates.

### Formula

The output times are fixed by 16,000 a second:

$$
t_k=\frac{k}{16{,}000},\qquad p=t_k\cdot R_{\text{in}},\qquad i=\lfloor p\rfloor,\qquad f=p-i
$$

The drawn straight-line example computes each output from the two nearest inputs:

$$
y_k=(1-f)\,x_i+f\,x_{i+1}
$$

| Symbol | Meaning | Source |
|---|---|---|
| $k$ | Output number's index, from 0 | The first two are drawn on the stage |
| $t_k$ | The output's time in seconds | $k/16{,}000$ |
| $R_{\text{in}}$ | The device's numbers a second | 44,100 on the stage; the input reports its own |
| $p$ | The output time measured in input-number positions | $t_k\cdot R_{\text{in}}$ |
| $i$ | The input just before that position | $\lfloor p\rfloor$; the stage's second output gives 2 |
| $f$ | How far the output lies past that input | $p-i$; 0.75625 on the stage |
| $x_i,x_{i+1}$ | The two neighbour heights | 0.20 and 0.40 on the stage |
| $y_k$ | The output height | Calculated here |

The converter keeps the next input until it has both neighbours; the stage draws only output times with both neighbours present. At 48,000 every third output time coincides with an input. In the drawn straight-line example, $f=0$ would use $x_i$ alone; that is a property of the teaching line, not evidence that the converter copies $x_i$ and drops the other two. The real `AVAudioConverter` filters nearby inputs at every output time, including the coinciding ones, and that filter is outside this straight-line example.

### The numbers on the stage

| Quantity | Calculation | Result |
|---|---|---:|
| Input positions per output (44,100) | $44{,}100/16{,}000$ | 2.75625 |
| Blend fraction past the lower input | $2.75625-2$ | 0.75625 |
| Blend weight on the lower input | $1-0.75625$ | 0.24375 |
| Output 1 height | $0.24375\times0.20+0.75625\times0.40$ | 0.35125 ≈ 0.35 |
| Input positions per output (48,000) | $48{,}000/16{,}000$ | 3 |

### Scope

The straight-line blend is drawn to make the mechanism visible; the real converter is an `AVAudioConverter` at `AVAudioQuality.medium`, and this chapter does not draw its filter. This step's 44,100 row is a second constructed example, not Step 1's 48,000 row; the 48,000 line at the bottom is the counterexample that makes a whole spacing. The drawn weights come from the output time, not from that filter, so they illustrate “computed from the neighbours” without claiming the converter's exact coefficients. The values are constructed; they are not a recording. 44,100 and 48,000 are example device rates; the helper reads the rate the input actually reports.

### Next

This example's row now runs at 16,000 numbers a second, so 100 ms of sound holds 1,600 numbers. Step 3 cuts the row into the helper's 100 ms frames.

### Sources

Public baseline: <code>sglang-omni@<wbr>91d06c70b00746c0<wbr>b2b84db12a318240db360f1d</code>; paths are relative to that repository.

- One `AVAudioConverter` per input, mono in and mono out, `AVAudioQuality.medium`: <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelperKit/<wbr>CaptureSource.swift:13-30</code>.
- The converted buffer goes to the framer: <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelper/<wbr>Capture.swift:718-737</code>.
- Default capture rate 16,000: <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelper/<wbr>Capture.swift:150-160,<wbr>267-268</code>.

## Step 3 · Continuous sound becomes audio frames

> **In one line:** The helper cuts the 16,000-a-second row into 100 ms messages of 1,600 numbers; a live stream can take each message as it is cut, while a file transcriber waits for the whole recording and receives it after Stop.

### On the stage

- The blue waveform shows sound strength changing over time. The horizontal axis is time; distance from the quiet centre line is a stronger positive or negative measurement, not steadily increasing loudness.
- `ms` means milliseconds: 1,000 ms = 1 second, so 100 ms = 0.1 seconds.
- An audio frame is one short time slice of sound. Grey dashed lines mark the cuts; blue boxes show the ten resulting frames in order.
- `frame 0` through `frame 9` are sequence numbers, starting at zero. Frame 0 holds 0–100 ms, frame 1 holds 100–200 ms, and the last holds 900–1000 ms.
- Two equations: one second divides into ten 0.1-second slices, and 16,000 numbers a second times 0.1 seconds gives 1,600 numbers in each frame.
- The two closing lines name the consumers: a live stream takes each frame as it is cut; a file waits for the whole recording and receives it after Stop. The footnote says where the row and its rate came from (Steps 1 and 2) and that a frame is the helper's `capture.pcm` message.

### Formula

$$
K=\frac{D}{F}\qquad N=R\cdot F
$$

| Symbol | Meaning | Source |
|---|---|---|
| $K$ | Complete frames in this example | Calculated here from $D$ and $F$ |
| $D$ | Total sound duration | This step's constructed one-second example |
| $F$ | Duration of one frame | Helper default `frameMs = 100`, or 0.1 seconds |
| $R$ | The row's rate | 16,000 a second, from Step 2 |
| $N$ | Numbers in one full frame | Calculated here |

$D$ and $F$ must use the same time unit. Here both use seconds, so the units cancel and $K$ is a count of frames.

### The numbers on the stage

| Quantity | Calculation | Result |
|---|---|---:|
| 100 ms in seconds | $100/1000$ | 0.1 seconds |
| Numbers in one full frame | $16{,}000\times0.1$ | 1,600 |
| Complete frames in one second | $1/0.1$ | 10 |
| Start of frame 1 | $1\times100$ | 100 ms |
| End of the last frame | $10\times100$ | 1,000 ms = 1 second |

### Scope

The blue line sketches the shape rather than plotting every value; it does not draw each of the 1,600 numbers a default frame holds. `PCM16 LE`, how each number is stored as two bytes, is Step 4. Here an audio frame means the helper's 100 ms `capture.pcm` message, not the separate 20 ms analysis frame used later by voice detection.

### Next

The frames are the unit the rest of the chapter works on. Step 4 shows how each of the 1,600 numbers in a frame becomes two bytes.

### Sources

Public baseline: <code>sglang-omni@<wbr>91d06c70b00746c0<wbr>b2b84db12a318240db360f1d</code>; paths are relative to that repository.

- Frame-size calculation, zero-based sequence and sample offset: <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelperKit/<wbr>PCMFramer.swift:18-23,<wbr>33-37,<wbr>77-87</code>.
- Complete frames and a partial final frame at stop: <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelperKit/<wbr>PCMFramer.swift:59-72</code>; the public 3,300-value test: <code>Voxt/<wbr>helper/<wbr>Tests/<wbr>VoxtNewHelperKitTests/<wbr>HotkeyRecognizerTests.swift:474-488</code>.
- Frames emitted as `capture.pcm`, each when it fills: <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelper/<wbr>Capture.swift:506-515</code>; protocol defaults: <code>Voxt/<wbr>docs/<wbr>helper-protocol.md:105-107</code>.
- The separate 20 ms voice-detection analysis frame: <code>Voxt/<wbr>internal/<wbr>vad/<wbr>doc.go:7-10</code>.

## Step 4 · One sample becomes two bytes

> **In one line:** PCM16 converts each sound sample into an integer and stores it as two bytes, low byte first; a default full frame holds 1,600 samples, or 3,200 bytes.

### On the stage

- A **sample** is what the stage calls one sound measurement. The stage shows the whole-number form `16,383` together with the on-stage formula that produced it, $\operatorname{trunc}(0.5\times32{,}767)=16{,}383$, and then splits that integer into two bytes.
- A **byte** is a basic storage unit. This stage displays each byte as an unsigned value, so one box shows 0–255. Counting both endpoints gives 256 possible values, so the split uses groups of 256.
- The stage writes `16,383 ÷ 256 = 63 remainder 255`. Byte 1 holds remainder `255` and is called the **low byte** in this format; byte 2 holds `63` groups of 256 and is called the **high byte**. A line rebuilds the number, `255 + 63 × 256 = 16,383`, so the two bytes restore the whole. Another line names the order little-endian: the low byte `255` goes first, then the high byte `63`.
- This format is called `PCM16 LE`. `16` means 16 binary digits per sample, or two bytes. `LE` means little-endian: store the low byte first. Low and high name the byte jobs, not their number sizes; this example has `255 > 63`.

### Formula

The stage shows this conversion as an on-stage calculation: the public test's input `0.5`, the code's fixed multiplier `32,767`, and `Int16(...)` discarding the fraction toward zero, so `16,383.5` becomes `16,383` here. Input `0.5` is neither a volume percentage nor a height measured from the Step 3 waveform.

$$
N=\operatorname{trunc}(c\times32{,}767)
$$

For this example, $N\ge0$. Split the integer into two bytes:

$$
N=H\times256+L,\qquad 0\le L<256
$$

| Symbol | Meaning | Source |
|---|---|---|
| $c$ | Input sample clamped to $[-1,1]$ | `max(-1, min(1, v))` in `PCMFramer.push` |
| $N$ | Integer stored as PCM16 | `Int16(c * 32767)` in the code |
| $\operatorname{trunc}$ | Discard the fraction toward zero | Swift's `Int16` floating-point conversion |
| $L$ | Low byte: remainder after division by 256 | Integer split in this example |
| $H$ | High byte: groups of 256 | Integer split in this example |

### The numbers on the stage

| Quantity | Calculation | Result |
|---|---|---:|
| Integer | $\operatorname{trunc}(0.5\times32{,}767)$ | $16{,}383$ |
| Low byte | $16{,}383-63\times256$ | $255$ |
| High byte | $(16{,}383-255)/256$ | $63$ |
| Rebuild | $255+63\times256$ | $16{,}383$ |
| Storage order | Low byte, then high byte | `255 → 63` |

The public test checks these exact results.

### Derived · not drawn

- The 16,000-a-second stream from Step 2, cut into 100 ms frames at Step 3, gives 1,600 numbers per frame, so one full frame holds $1{,}600\times2=3{,}200$ bytes. This frame total stays off the stage.
- In hexadecimal, the test's stored bytes are `0xFF` then `0x3F` (`FF 3F`). The stage shows the decimal values only.

### Scope

The stage shows the conversion from input `0.5` and expands one non-negative sample, `16,383`. The code also accepts negative samples and first clamps every input to $[-1,1]$. Signed negative representation, partial final frames, sample offsets and network delivery come later. A frame here still means the helper's 100 ms `capture.pcm` data, not the separate 20 ms voice-detection analysis frame.

### Next

Each sample now has an ordered pair of bytes. Next, see what happens to the final slice when you stop the recording before it collects 1,600 samples.

### Sources

Public baseline: <code>sglang-omni@<wbr>f6827ed1907e392f<wbr>d67d5f13fa315c016e2056e8</code>; paths are relative to that repository.

- Default sample rate and samples per frame: <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelperKit/<wbr>PCMFramer.swift:33-37</code>.
- Input clamp, multiplication by 32,767 and `Int16` conversion: <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelperKit/<wbr>PCMFramer.swift:40-47</code>.
- Per-sample little-endian byte conversion: <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelperKit/<wbr>PCMFramer.swift:77-87</code>.
- Public test for `0.5 → 16383`, bytes `FF 3F` and 3,200 bytes per full frame: <code>Voxt/<wbr>helper/<wbr>Tests/<wbr>VoxtNewHelperKitTests/<wbr>HotkeyRecognizerTests.swift:474-488</code>.

## Step 5 · Stop emits the partial final frame

> **In one line:** Three thousand three hundred samples fill two 1,600-sample frames; at stop, `flush()` emits the remaining 100 samples as a 200-byte final frame without dropping or padding them.

### On the stage

- This example uses the public test's 3,300 samples. Each blue box holds 1,600 samples, or the 3,200 bytes derived in Step 4.
- Silence does not stop capture: while the room is quiet the framer keeps filling frames. Only the user's Stop reaches `flush()`, and the stage shows the final frame leaving along `flush → capture.pcm → session (this recording)`.
- The narrow amber box is the partial final frame. It uses the same horizontal scale as the full frames: 100 is one sixteenth of 1,600, so its width is one sixteenth of a blue box.
- Here, `flush` means emitting leftover samples when the user stops before they fill a frame. The final frame keeps its own sequence number, drawn as `FINAL FRAME 2`. Its sample offset is derived below, not drawn.
- The final frame holds only the 100 remaining samples. It adds no blank samples, so it occupies the drawn 200 bytes, and at 16,000 a second those 100 samples last $100/16{,}000=0.00625$ s, which is 6.25 ms; the stage shows `100 ÷ 16,000 = 0.00625 s`, then `= 6.25 ms · 100 × 2 = 200 B`.

### Formula

$$
F=\left\lfloor\frac{N}{S}\right\rfloor,\qquad R=N-F\times S,\qquad B=2R
$$

| Symbol | Meaning | Source |
|---|---|---|
| $N$ | Total input samples | The public test's 3,300 |
| $S$ | Samples in a full frame | Default 16,000 Hz × 100 ms = 1,600 |
| $F$ | Number of full frames | Calculated in this step |
| $R$ | Samples left at stop | Calculated in this step |
| $B$ | Bytes in the final frame | Two bytes per sample from Step 4 |

### The numbers on the stage

| Quantity | Calculation | Result |
|---|---|---:|
| Full frames | $\lfloor3{,}300/1{,}600\rfloor$ | 2 frames |
| Remaining samples | $3{,}300-2\times1{,}600$ | 100 samples |
| Final-frame bytes | $100\times2$ | 200 bytes |
| Final-frame duration | $100/16{,}000$ s $=0.00625$ s | 6.25 ms |

The public test checks these two full frames and the final 200 bytes.

### Derived · not drawn

- Final-frame start: $2\times1{,}600$ gives sample offset $3{,}200$ (public test; not drawn).
- If no samples remain at stop, `flush()` does not invent an empty frame (<code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelperKit/<wbr>PCMFramer.swift:70-87</code>; not drawn).

### Next

Every sample has now joined an ordered frame. Next, see how the same recording can stay unchanged for history while a separate copy changes for the speech model.

### Sources

Public baseline: <code>sglang-omni@<wbr>6d8ed2dcf70da1b0<wbr>21bb14b62239a3add428636c</code>; paths are relative to that repository.

- Full frames form at 1,600 samples: <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelperKit/<wbr>PCMFramer.swift:33-37,<wbr>59-61</code>.
- `flush()` emits only the leftovers; sequence numbers, sample offsets and byte generation: <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelperKit/<wbr>PCMFramer.swift:70-87</code>.
- Stop sends converted buffers and the partial final frame first: <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelper/<wbr>Capture.swift:552-568</code>.
- Public test for 3,300 samples, two full frames, a 200-byte tail and offset 3,200: <code>Voxt/<wbr>helper/<wbr>Tests/<wbr>VoxtNewHelperKitTests/<wbr>HotkeyRecognizerTests.swift:474-488</code>.

## Step 6 · Separate the original recording from the model copy

> **In one line:** With sound processing enabled, history keeps the incoming PCM unchanged while the speech model uses a separate copy that filtering, voice detection and level processing can change.

### On the stage

- The helper supplies ordered PCM frames at the top, drawn as `AUDIO FRAMES FROM HELPER` holding one recording.
- This is the last node of the capture path drawn in Step 1: the helper's 16 kHz sound (resampled at Step 2, cut into frames at Step 3, stored as PCM16 bytes at Step 4) reaches here and splits into the two copies.
- The amber path preserves the original recording, drawn as the `KEPT HISTORY` box marked `unchanged`. History writes a WAV only when audio keeping is enabled; this stage does not claim that every dictation keeps audio forever.
- The blue path supplies the speech model's copy, drawn as the `MODEL COPY` box marked `processing changes it`.
- “Same bytes as received” reuses Step 4's byte concept to stress that the original data stays unchanged. The stage introduces no new encoding format.

### Derived · not drawn

The code behind the two boxes is not drawn. The session appends the helper's bytes to its `pcmBuffer`, which later supplies the kept history recording (<code>Voxt/<wbr>internal/<wbr>session/<wbr>run_audio.go:66-72</code>, <code>Voxt/<wbr>internal/<wbr>session/<wbr>pcm.go:8-28</code>). Streaming first names the current bytes `raw`, then the high-pass and level stages return new slices; the original `pcm` used by history does not change with them (<code>Voxt/<wbr>internal/<wbr>session/<wbr>run_audio.go:122-150</code>).

### Scope

The stage shows processing enabled. Settings can turn off individual processing stages, so the picture does not imply that every configuration creates a different sound. Audio keeping is a separate setting, and its retention period is outside this chapter.

File and streaming recognition both preserve the original recording. Their send timing and silence removal differ; the voice-detection step and next chapter distinguish those routes.

### Next

The original recording stays on the amber path. Next, follow the blue copy to its first processing stage: a high-pass filter that reduces low hum.

### Sources

Public baseline: <code>sglang-omni@<wbr>6d8ed2dcf70da1b0<wbr>21bb14b62239a3add428636c</code>; paths are relative to that repository.

- Helper PCM appends to the session's original buffer: <code>Voxt/<wbr>internal/<wbr>session/<wbr>run_audio.go:66-72</code>; buffer append: <code>Voxt/<wbr>internal/<wbr>session/<wbr>pcm.go:8-28</code>.
- The streaming path preserves `raw`, sends processed copies: <code>Voxt/<wbr>internal/<wbr>session/<wbr>run_audio.go:122-150</code>.
- File processing leaves input `pcm` unchanged for history: <code>Voxt/<wbr>internal/<wbr>session/<wbr>run_audio.go:261-269</code>; implementation: <code>Voxt/<wbr>internal/<wbr>dsp/<wbr>level.go:125-169</code>.
- History WAV writes `r.pcm.bytes()`: <code>Voxt/<wbr>internal/<wbr>session/<wbr>run.go:545-554</code>.
- The public documentation describes the recording as the microphone signal before high-pass, gain and silence trimming: <code>Voxt/<wbr>docs/<wbr>dictation-collection.md:37-40</code>.

## Step 7 · High-pass reduces low hum

> **In one line:** The default high-pass reduces a 50 Hz hum in the model copy by about 16.4 dB while a 200 Hz sound stays almost unchanged; the original recording in history bypasses this change.

### On the stage

- `Hz` counts vibrations each second. A 50 Hz wave vibrates slowly and can represent mains hum. A 200 Hz wave vibrates faster.
- A high-pass does not delete every frequency below a hard boundary. It reduces slower vibrations by a frequency-dependent response. The stage names the default corner, 80 Hz at −3 dB, and the two waves' responses, 50 Hz at about −16.4 dB and 200 Hz near 0 dB.
- Before and after waves share the same time and amplitude scales. The 50 Hz after-wave starts as a copy at the input's height, then its height drops to about −16.4 dB of the input, shown as a label. The 200 Hz copy keeps the input's height because its response is close to 1.
- Both blue waves belong to Step 6's model copy. The amber history recording does not enter this processing path.

### Formula

The public test reports the amplitude change in decibels. Convert that change to an amplitude ratio:

$$
G=10^{D/20}
$$

| Symbol | Meaning | Source |
|---|---|---|
| $D$ | Response at one frequency, in decibels | Public <code>Test<wbr>High<wbr>Pass<wbr>Response</code> |
| $G$ | Output amplitude divided by input amplitude | Decibel conversion; the code's `Response` returns 1 for 0 dB |

### Derived · not drawn

The stage draws these responses as labels on the after-waves; the exact public-test values are collected here.

| Quantity | Calculation | Result |
|---|---|---:|
| Amplitude ratio at 50 Hz | $10^{-16.4/20}$ | About 0.151 |
| Relative output height | $1\times0.151$ | About 15.1% of the input |
| Response at 200 Hz | Public test range −0.05 to 0.01 dB | Close to 1; drawn unchanged |
| Response at the default 80 Hz corner | $10^{-3/20}$ | About −3 dB, or 0.708 |

The filter changes gradually rather than deleting everything below 80 Hz.

### Scope

The sine waves illustrate amplitude response. This step does not expand the fourth-order Butterworth design, biquads or initial 20 ms state. The implementation keeps filter state across streaming chunks so chunked output matches whole-recording processing.

### Next

After the low hum falls, VAD checks which 20 ms slices contain speech. Detection runs before gain so that gain cannot move its thresholds.

### Sources

Public baseline: <code>sglang-omni@<wbr>6d8ed2dcf70da1b0<wbr>21bb14b62239a3add428636c</code>; paths are relative to that repository.

- High-pass before detection, the default 80 Hz corner and frequency responses: <code>Voxt/<wbr>internal/<wbr>dsp/<wbr>doc.go:6-24</code>.
- Default corner: <code>Voxt/<wbr>internal/<wbr>dsp/<wbr>params.go:5-10,<wbr>41-50</code>.
- Fourth-order filter, response function and new-slice output: <code>Voxt/<wbr>internal/<wbr>dsp/<wbr>highpass.go:65-106</code>.
- Public test for about −16.4 dB at 50 Hz, −3 dB at 80 Hz and nearly unchanged 200 Hz audio: <code>Voxt/<wbr>internal/<wbr>dsp/<wbr>dsp_test.go:12-44</code>.

## Step 8 · Speech starts after 60 ms in a row

> **In one line:** The default energy VAD examines the copy in 20 ms slices and waits for three consecutive slices above its onset thresholds, so one 20 ms key click is not enough.

### On the stage

- These 20 ms analysis slices differ from the helper's 100 ms audio frames in Step 3. How many slices one audio frame yields is derived below.
- The dotted grey line is the room-noise estimate, which follows quiet slices. The dashed amber line is the level a slice must pass. The stage scans one panel at a time, in time order: a slice below the line turns faint and is skipped, a slice above it turns blue. A bracket over the consecutive loud slices shows the current run in a row.
- A slice that fails the line resets the run to zero, so the bracket clears when the next quiet slice arrives. That is why the one-click panel grows one 20 ms bracket and then loses it. The stage names both onset floors below the panels: 10 dB over the noise and an absolute −60 dBFS. The left example's current run ends at zero; its longest run was one 20 ms slice, and its verdict says “longest run 1 × 20 = 20 ms < 60 ms · not yet.” The right example reaches three loud slices in a row, and speech starts when the third arrives.

### Formula

The defaults give the samples per analysis frame and the consecutive frames needed for onset:

$$
S=r\times\frac{F}{1000},\qquad N=\frac{O}{F}
$$

| Symbol | Meaning | Source |
|---|---|---|
| $r$ | Samples per second | This chapter's 16,000 Hz |
| $F$ | VAD analysis-frame duration | Default 20 ms |
| $O$ | Consecutive duration needed to start speech | Default 60 ms |
| $S$ | Samples per analysis frame | Calculated in this step |
| $N$ | Consecutive frames needed to start speech | Calculated in this step |

The detector also converts each analysis frame to a level:

$$
L=10\log_{10}(\operatorname{mean}(x^2)),\qquad x\in[-1,1]
$$

### The numbers on the stage

| Quantity | Calculation | Result |
|---|---|---:|
| Consecutive onset frames | $60/20$ | 3 frames |
| Slices in one 100 ms frame | $100/20$ | 5 slices |
| Samples in one 20 ms slice | $16{,}000\times20/1{,}000$ | 320 samples |

### Derived · not drawn

- Step 3's 100 ms audio frame is not redrawn; the 5-slice split and 320 samples are labeled under the panels.
- The segment start moves back to the first of the three onset slices rather than the end of the third, so waiting for confirmation does not cut off the beginning of the speech (<code>Voxt/<wbr>internal/<wbr>vad/<wbr>vad.go:239-278</code>). The stage names the start backfill rather than drawing the segment geometry.
- By default, every onset frame must also satisfy both $L>\text{noise floor}+10\,\mathrm{dB}$ and $L>-60\,\mathrm{dBFS}$ (<code>Voxt/<wbr>internal/<wbr>vad/<wbr>vad.go:21-57</code>). The stage names both thresholds. The implementation uses strict comparisons; the documentation summarizes both as “above.”

### Scope

This stage covers only the default energy detector's onset condition. It does not expand model-assisted detection, noise-floor updates or the complete file-versus-stream sending routes. After onset, the continuation threshold falls to 6 dB above the noise floor. Speech ends after 300 ms below that threshold, with the segment end returning to the last frame that met it.

With high-pass enabled, detection also listens to the original recording. The file route merges speech found in either version, and the streaming gate can open from either one, backfilling the segment start. This conservative rule keeps speech found on either side instead of letting the filter cut an onset.

### Next

Detection finds the speech before level processing measures its strength. Gain follows speech frames rather than room noise, so silence does not drive the volume upward.

### Sources

Public baseline: <code>sglang-omni@<wbr>6d8ed2dcf70da1b0<wbr>21bb14b62239a3add428636c</code>; paths are relative to that repository.

- Twenty-millisecond analysis frames, the 60 ms onset, thresholds and 300 ms hangover: <code>Voxt/<wbr>internal/<wbr>vad/<wbr>vad.go:21-57</code>.
- Consecutive onset thresholds, a failed slice resetting the run to zero, and segment start at the first qualifying frame: <code>Voxt/<wbr>internal/<wbr>vad/<wbr>vad.go:239-278</code>.
- Level formula and conservative detection rationale: <code>Voxt/<wbr>internal/<wbr>vad/<wbr>doc.go:1-31</code>.
- Speech found in either original or filtered audio is kept: <code>Voxt/<wbr>internal/<wbr>vad/<wbr>doc.go:54-62</code>; streaming wiring: <code>Voxt/<wbr>internal/<wbr>session/<wbr>run_audio.go:128-145</code>; file merge: <code>Voxt/<wbr>internal/<wbr>dsp/<wbr>level.go:144-148</code>.

Public performance evidence (kept with its PR, measurement head, setup and boundary; not part of the pinned code baseline):

- [PR #2833](https://github.com/sgl-project/sglang-omni/pull/2833) (merged; verification head `fd29e6607a6b`, Apple Silicon, macOS 27.0): fixes native VAD session leaks that stalled live ASR — before the fix the 65th activation failed, after it 70 of 70 pass. This is a native VAD lifecycle regression check, not a model-inference benchmark, and it does not by itself give a Stop-to-insert gain.

## Step 9 · Gain raises quiet speech

> **In one line:** The public test's −30 dBFS quiet voice receives 7 dB of gain toward the −23 dBFS target, making the constructed wave about 2.24 times taller.

### On the stage

- The gain value comes from the public `TestGainFor` quiet case. The wave shapes are constructed to show that gain on the model copy; they are not a recorded test waveform.
- Before and after share one scale. Seven decibels means about 2.24 times the amplitude, so both peaks and troughs use that ratio; decibels are not linear wave height.
- The history recording from Step 6 is not redrawn. This stage changes only the model copy.

### Formula

The public quiet case supplies speech $S=-30$, noise floor $F=-65$ and speech peak $P=-12$, in dBFS or dB as applicable. Its gain is the smallest of four limits:

$$
g=\min(T-S,\ G_{\max},\ N-F,\ C+L-P)
$$

| Symbol | Meaning | Source |
|---|---|---|
| $T$ | Quiet-speech target | Default −23 dBFS |
| $S$ | Measured speech level | Public test −30 dBFS |
| $G_{\max}$ | Maximum boost | Default 12 dB |
| $N$ | Highest permitted noise floor after gain | Default −50 dBFS |
| $F$ | Current noise floor | Public test −65 dBFS |
| $C$ | Sample-peak ceiling | Default −1 dBFS |
| $L$ | Reduction the limiter may take from speech peaks | Default 6 dB |
| $P$ | Current speech peak | Public test −12 dBFS |

Convert gain to the amplitude ratio used by the stage:

$$
G=10^{g/20}
$$

### The numbers on the stage

| Quantity | Calculation | Result |
|---|---|---:|
| Final gain | Smallest of the four limits derived below | 7 dB |
| Wave-height ratio | $10^{7/20}$ | About 2.24× |

### Derived · not drawn

The public quiet case supplies speech $S=-30$, noise floor $F=-65$ and speech peak $P=-12$, against the defaults in the formula above. The stage names the four limits in one line; their arithmetic is below:

| Quantity | Calculation | Result |
|---|---|---:|
| Boost needed to reach the target | $-23-(-30)$ | 7 dB |
| Maximum-boost limit | Default | 12 dB |
| Boost allowed by the noise floor | $-50-(-65)$ | 15 dB |
| Boost allowed by limiter headroom | $-1+6-(-12)$ | 17 dB |
| Final gain | $\min(7,12,15,17)$ | 7 dB |

The four limits respectively protect the target, maximum gain, room noise and peak headroom. The target is strictest in this example, yielding 7 dB; not every recording receives that boost.

### Scope

This stage substitutes only the quiet case. Speech between the target and the −12 dBFS loud threshold stays unchanged, louder speech is reduced, and noise alone receives no gain when no speech is found. File recognition applies one gain to the whole recording. Streaming follows speech smoothly and holds gain through silence and pauses rather than pumping noise upward.

The last gain limit reserves headroom for the limiter. This stage does not show that limiter's per-sample behavior or recovery.

### Next

Gain can make a quiet voice easier to recognize, but it can also push a high sample too far. The next step shows how the limiter keeps every sample within its ceiling.

### Sources

Public baseline: <code>sglang-omni@<wbr>6d8ed2dcf70da1b0<wbr>21bb14b62239a3add428636c</code>; paths are relative to that repository.

- Default target, maximum gain, noise ceiling, sample ceiling and headroom: <code>Voxt/<wbr>internal/<wbr>dsp/<wbr>params.go:20-56</code>.
- Four quiet-gain limits and the loud-speech branch: <code>Voxt/<wbr>internal/<wbr>dsp/<wbr>params.go:95-119</code>.
- Public quiet-case inputs and 7 dB result: <code>Voxt/<wbr>internal/<wbr>dsp/<wbr>dsp_test.go:98-120</code>.
- File gain measurement and streaming behavior: <code>Voxt/<wbr>internal/<wbr>dsp/<wbr>level.go:125-169,<wbr>172-210</code>; silence receives no boost: <code>Voxt/<wbr>internal/<wbr>dsp/<wbr>dsp_test.go:172-212</code>.

## Step 10 · The limiter holds the peak ceiling

> **In one line:** After gain, the limiter reduces any sample that would cross the default −1 dBFS ceiling, so the constructed peak lands at about 0.891 of full scale rather than above it.

### On the stage

- The orange line is the sample-peak safety ceiling, not the target average speech level from Step 9. Zero dBFS is full scale; −1 dBFS is slightly below it.
- The isolated peak is constructed. Before and after share one scale: the left peak crosses the orange line, while the right peak touches it.
- The right peak remains pointed. The limiter reduces its multiplier rather than drawing a flat clip across the waveform top.
- This is still the model copy. The unchanged history recording from Step 6 is not redrawn.
- A closing line names the two consumers: the model copy goes to the speech model for a live stream or a file; the kept recording from Step 6 goes to Retry, which runs the recording again.

### Formula

Convert the ceiling $C$ from dBFS to PCM16 amplitude $A$:

$$
A=32{,}768\times10^{C/20}
$$

The limiter carries an amplitude multiplier $g$. Before each sample it moves $g$ back toward 1. If the gained input sample $x$ would cross the ceiling, it reduces the multiplier and emits $y$:

$$
g\leftarrow\frac{A}{|x|}\quad\text{when }|x|g>A,\qquad y=xg
$$

| Symbol | Meaning | Source |
|---|---|---|
| $C$ | Sample-peak ceiling | Default −1 dBFS |
| $A$ | Ceiling in PCM16 amplitude units | Calculated in this step |
| $x$ | Input sample after the level gain | Current model-copy sample |
| $g$ | Limiter's current amplitude multiplier | Starts at 1 and recovers toward 1 |
| $y$ | Limited output sample | Calculated in this step |

### The numbers on the stage

| Quantity | Calculation | Result |
|---|---|---:|
| Default ceiling | Public default | −1 dBFS |
| Ceiling as a fraction of full scale | $10^{-1/20}$ | About 0.891× |
| Marker drop at the crossing | Drawn peak 35 / 60 | About 0.58 |
| Recovery time | Public default | 50 ms |

### Derived · not drawn

- Ceiling in PCM16 amplitude units: $32{,}768\times10^{-1/20}\approx29{,}205$ (not drawn).
- Recovery time constant: 50 ms by default (<code>Voxt/<wbr>internal/<wbr>dsp/<wbr>params.go:30-38,<wbr>41-56</code>). The marker on the stage sits at about 0.58 at the crossing (drawn peak 35 / 60) and moves to 1 along the 50 ms strip; the ceiling in PCM16 units is not drawn.

The peak heights are illustrative, not measurements from a public audio fixture. The public tests separately verify that file and stream outputs stay within the ceiling for full-scale square waves and gained speech.

### Scope

The limiter has no look-ahead: it lowers the multiplier when a sample would cross, then recovers over the default 50 ms release. The marker on the stage sits at about 0.58 at the crossing (drawn peak 35 / 60) and moves to 1 along the 50 ms strip; the ceiling in PCM16 units is not drawn. File recognition applies its whole-recording gain and then limits each sample; streaming smooths its gain and applies the same per-sample ceiling.

### Next

The model copy has now passed high-pass, voice detection, gain and limiting, while the original recording remains on the history path. The next chapter follows file and streaming recognition as they receive this sound and turn it into text.

### Sources

Public baseline: <code>sglang-omni@<wbr>6d8ed2dcf70da1b0<wbr>21bb14b62239a3add428636c</code>; paths are relative to that repository.

- Default −1 dBFS ceiling and 50 ms release: <code>Voxt/<wbr>internal/<wbr>dsp/<wbr>params.go:30-38,<wbr>41-56</code>.
- Per-sample ceiling conversion, reduction and recovery: <code>Voxt/<wbr>internal/<wbr>dsp/<wbr>level.go:11-38</code>.
- File gain followed by limiting: <code>Voxt/<wbr>internal/<wbr>dsp/<wbr>level.go:125-169</code>; streaming gain followed by limiting: <code>Voxt/<wbr>internal/<wbr>dsp/<wbr>level.go:241-268</code>.
- File and stream peaks stay within the ceiling: <code>Voxt/<wbr>internal/<wbr>dsp/<wbr>dsp_test.go:248-287</code>.
