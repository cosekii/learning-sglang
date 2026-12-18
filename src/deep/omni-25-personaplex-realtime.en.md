## Step 1 · One caller frame every 80 ms

> **In one line:** A caller supplies 1,920 samples every 80 ms, and the live route must keep the next reply playback window supplied.

### On the stage

- This is a new PersonaPlex realtime example. C0 means caller frame 0, an 80 ms slice of input sound. The yardstick is 12.5 frames in one second.
- Mimi codes are numbers that describe sound. The arithmetic card derives 1,920 samples and 80 ms for one frame. PCM16 bytes and the two output chunks wait for Step 4.
- Unit 0 is the work started by C0. The blue dot carries that work through four stages; it does not turn caller C0 itself into reply audio.
- The visible payload chain is `C0 sound in → C0 as eight caller codes → reply text and reply codes → reply sound out`. Preprocessing prepares C0 for Mimi encode, Mimi encode writes caller codes, the LM is the reply model that writes text and reply codes, and code2wav turns reply codes into sound. There is no separate text-decode box.
- On desktop and phone, the input line says C0 arrives at 0 ms and the next caller frame arrives at 80 ms. A separate reply deadline ruler has one window playing during 0–80 ms and needs the next reply during 80–160 ms. This constructed ruler is not the response built in this chapter and contributes none of the 240 ms total in Steps 4 and 5. It does not play caller C0 or claim that generation finishes at 80 ms.
- Blue marks current work and orange marks the next 80 ms reply playback window, with a swatch for each on desktop and phone. The reply window changes in phase 5; the closing question appears separately in phase 6. The dot stays at code2wav until the next lap.

### Formula

$$N=\frac{24{,}000\ \mathrm{samples/s}}{12.5\ \mathrm{frames/s}}=1{,}920\ \mathrm{samples/frame}$$

$$T=\frac{N}{24{,}000}=0.080\ \mathrm{s}\qquad12.5T=1\ \mathrm{s}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $N$ | Sound samples in one caller frame | 1,920 | `SAMPLES_PER_FRAME` |
| $T$ | Duration of one caller frame | 80 ms | `FRAME_MS` |

### The numbers on the stage

| Object | Arithmetic | Result |
|---|---|---:|
| C0 | $24{,}000\div12.5$ samples | 1,920 samples |
| C0 duration | $1{,}920\div24{,}000$ seconds | 80 ms |
| One second | $12.5\times80$ ms | 1,000 ms |
| Live route | preprocessing → Mimi encode → LM → code2wav | 4 stages |

### Source background · not drawn

The offline model has a different five-stage graph and generation budget. The public H100 benchmark measures offline requests. It does not establish realtime latency, speech quality, or that a deployment meets this 80 ms requirement. Learning SGLang Ch. 20 Steps 1–3 explains generic playback deadlines; Omni Ch. 4 Steps 2–3 explains buffered streams.

### Next

Step 2 sends one caller frame in the first unit and one in a later unit. It counts the forwards and reply frames returned by each.

Sources: `docs/cookbook/personaplex.md:34-39,69-75,95-106`; `sglang_omni/models/personaplex/architecture.py:14-22`; `sglang_omni/models/personaplex/config.py:123-155`; `sglang_omni/models/personaplex/session_hooks.py:195-267`; `sglang_omni/models/personaplex/realtime.py:55-111`.

## Step 2 · The first unit adds one forward

> **In one line:** A first unit with one caller frame runs two forwards and returns two reply frames; a later one-frame unit runs one forward and returns one frame.

### On the stage

- A forward is one LM pass. `F` counts caller frames in one unit. A0, A1 and A2 name completed reply frames, not caller frames. P is the prompt's last reply row; R0, R1 and R2 are new rows predicted by the LM. The shape `[frames, codes]` gives reply frames and codes per frame.
- Forward `j` reads caller frame `j−1`. The first panel applies `F + 1` with `F = 1`: phase 1 runs before C0 and predicts R0, then phase 2 reads C0 and predicts R1. Phase 3 packages P + R0 as A0 and R0 + R1 as A1, returning `[2, 8]`: two reply frames with eight codes each.
- The later panel applies `F = 1`. C1 arrives in phase 4 without changing either counter. Phase 5 reads C1 and predicts R2. Phase 6 packages R1 + R2 as A2 and returns `[1, 8]`. The packaged-frame counter changes to three in the same phase, not one phase later.
- The counter separates completed forwards from packaged reply frames. After C1 arrives it reads two forwards and two frames; after R2 it reads three forwards and two frames; after the later output it reads three and three.
- On desktop, the first panel's bottom line says `before C0, then C0`; the later panel says `one forward for C1`. On phone, the forward cards carry the same rule. Blue swatches label LM forwards and orange swatches label packaged reply frames in both layouts. The final arithmetic is `first 1 + 1 = 2`, `later 1 = 1`, and `total = 3` forwards and reply frames. The closing question asks which two rows supply A0's codes.

### Formula

$$J_0=F_0+1=2\qquad J_1=F_1=1\qquad J=J_0+J_1=3$$
$$Q_0=J_0=2\qquad Q_1=J_1=1\qquad Q=Q_0+Q_1=3$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $F_0$ | Caller frames in the first unit | 1 | Constructed C0 |
| $F_1$ | Caller frames in the later unit | 1 | Constructed C1 |
| $J_0,J_1,J$ | First-unit, later-unit and total LM forwards | 2, 1, 3 | `PersonaPlexSessionAdapter.build` |
| $Q_0,Q_1,Q$ | First-unit, later-unit and total packaged reply frames | 2, 1, 3 | `Code2WavHooks` |

### The numbers on the stage

| Unit | Inputs | Forwards | Output codes | Meaning |
|---|---|---:|---|---|
| First | C0, one caller frame | 2, predicting R0 and R1 | P + R0 → A0; R0 + R1 → A1; `[2, 8]` | The first unit includes one extra forward |
| Later | C1, one caller frame | 1, predicting R2 | R1 + R2 → A2; `[1, 8]` | The retained timeline advances once |
| Total | C0 + C1 | $2+1=3$ | 3 reply frames | No end-of-input has arrived |

### Source background · not drawn

The public adapter test also splits four caller frames as `[2,1,1]`. It shows the general rule: the first unit with `F` caller frames runs `F+1` forwards, while each later unit runs one per caller frame. This chapter uses one-frame units to match the realtime media cadence. The first output includes A0, completed from the prompt's last row P and R0, plus A1, completed from R0 and R1. The fake model and synthetic codes in the tests establish state movement and shapes, not natural speech, response time, or output quality.

### Next

Step 3 zooms into A0. It uses the public merge example to show why one code comes from P and seven come from R0.

Sources: `sglang_omni/models/personaplex/lm_session.py:115-180`; `sglang_omni/models/personaplex/session_hooks.py:34-38,84-105,195-267`; `sglang_omni/models/personaplex/timeline.py:16-18,323-333`; `tests/unit_test/personaplex/test_lm_session.py:157-225`; `tests/unit_test/personaplex/test_session_hooks.py:53-68,196-224`.

## Step 3 · Merge two reply rows

> **In one line:** A0 takes codebook 0 from the previous reply row and codebooks 1–7 from the current reply row.

### On the stage

- A codebook is one of eight tables of sound codes, and each table supplies one code for a frame. `cb0` means table 0. The stage keeps Step 2's identities: P is the prompt's last reply row and R0 is the row predicted before C0.
- P, the prompt's last reply row from Step 2, is `[0,1,2,3,4,5,6,7]`. R0, predicted before C0, is `[10,11,12,13,14,15,16,17]`. These exact values come from the public `output_frame` test; A0 and the row labels are teaching labels, not natural speech output.
- Phase 1 identifies the previous row. Phase 2 identifies the current row. Phase 3 takes only previous `cb0`, so A0 starts as `[0, ?, ?, ?, ?, ?, ?, ?]`. Phase 4 takes current `cb1…cb7` and completes `[0,11,12,13,14,15,16,17]`.
- Blue marks P and orange marks R0, with matching swatches. The output frame combines one previous code with seven current codes, `1 + 7 = 8`. The final question sends A0, A1 and A2 to code2wav.

### Formula

$$O_0=P_0\qquad O_i=R_{0,i}\quad(1\le i\le7)$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $P_i$ | Previous reply row's codebook $i$ | $P_0=0$ | Public previous-row fixture |
| $R_{0,i}$ | R0's codebook $i$ | $R_{0,1}=11,\ldots,R_{0,7}=17$ | Public current-row fixture |
| $O_i$ | A0's codebook $i$ | $O_0=0,O_1=11,\ldots,O_7=17$ | `output_frame` |

### The numbers on the stage

| Part | Input or operation | Result |
|---|---|---|
| A0 codebook 0 | previous $P_0$ | 0 |
| A0 codebooks 1–7 | R0's $R_{0,1}\ldots R_{0,7}$ | 11, 12, 13, 14, 15, 16, 17 |
| A0 total | $1$ previous code $+7$ current codes | 8 codes |

### Source background · not drawn

The LM decode input has `1 text + 8 previous reply + 8 caller = 17` entries. That input anatomy is background here; the stage only follows the two reply rows into A0. Codebook 0 has delay 0. The other seven codebooks lag one frame, so the completed output frame uses the previous row's first code and the current row's remaining codes. This explains why Step 2's first output includes the prompt's last frame. The test proves code selection, not pronunciation, output quality, or realtime latency. Offline chunk ramps are not part of this realtime merge.

### Next

Step 4 sends the three merged frames through the same Mimi session slot. It derives 160 ms and then 80 ms of PCM16.

Sources: `sglang_omni/models/personaplex/architecture.py:14-24,36-39,112-115`; `sglang_omni/models/personaplex/timeline.py:16-18,323-333`; `tests/unit_test/personaplex/test_timeline.py:123-126`.

## Step 4 · PCM16 on one time scale

> **In one line:** The first two reply frames become 160 ms of PCM16 and the next becomes 80 ms, drawn as 2:1 media intervals.

### On the stage

- PCM16 stores each sound sample in two bytes. A TimedChunk is a sound chunk with a media interval.
- The first unit packages A0 and A1 as `[2, 8]`. Phase 1 decodes them into `2 × 1,920 = 3,840` samples. Phase 2 writes `3,840 × 2 = 7,680` bytes of PCM16 and schedules that audio from 0 to 160 ms.
- The later unit packages A2 as `[1, 8]`. Phase 4 decodes 1,920 samples. Phase 5 writes 3,840 bytes and schedules it from 160 to 240 ms. Both units also carry reply text to the client.
- Blue marks decode work and orange marks PCM16 output. The two TimedChunk boxes form one continuous media timeline. Desktop uses 400 and 200 units, and phone uses 168 and 84, so the 160 ms interval is twice the 80 ms interval. The endpoints 0, 160 and 240 align with the segment boundaries.
- The total is `3 frames = 5,760 samples = 11,520 bytes = 240 ms`. TimedChunk carries these media intervals internally; the later `AudioDelta` event carries PCM bytes, not the timestamps. The closing question asks whether empty input will run another forward and add a flush chunk.

### Formula

$$S_f=1{,}920f\qquad B_f=2S_f\qquad T_f=80f\ \mathrm{ms}$$

| Symbol | What it is | Values on this slide | Source |
|---|---|---|---|
| $f$ | Reply frames in one output unit | 2, then 1 | Step 2's `[2,8]` and `[1,8]` |
| $S_f$ | PCM samples in that unit | 3,840, then 1,920 | 1,920 samples per frame |
| $B_f$ | PCM16 bytes in that unit | 7,680, then 3,840 | Two bytes per sample |
| $T_f$ | Audio duration in that unit | 160 ms, then 80 ms | 80 ms per frame |

### The numbers on the stage

| Output | Samples | PCM16 bytes | TimedChunk interval |
|---|---:|---:|---|
| A0 + A1 | $2\times1{,}920=3{,}840$ | $3{,}840\times2=7{,}680$ B | 0–160 ms |
| A2 | $1\times1{,}920=1{,}920$ | $1{,}920\times2=3{,}840$ B | 160–240 ms |
| Total | $3{,}840+1{,}920=5{,}760$ | $7{,}680+3{,}840=11{,}520$ B | 240 ms |

### Source background · not drawn

`Code2WavHooks.append_batch` groups ready units by frame count, decodes with each session's assigned Mimi slot, and stores the advanced decoder state back into that slot. It computes `t_start_ms` and `duration_ms` on an internal TimedChunk and emits `text` with `pcm`. `PersonaPlexOutputConverter` creates text deltas for nonempty text and audio deltas for nonempty PCM; AudioDelta itself does not carry those media timestamps.

The public Mimi test establishes shape and streaming equivalence, not speech quality. The public session test's `(0 ms,160 ms)` and `(160 ms,80 ms)` chunks establish the same timestamp pattern. No realtime response-time or playback benchmark is claimed.

### Next

Step 5 sends empty end-of-input through the same open response. It separates the empty EOS control chunk from PCM16 delivery and shows why no new audio or AudioDelta appears.

Sources: `sglang_omni/models/personaplex/lm_session.py:166-181`; `sglang_omni/models/personaplex/session_hooks.py:34-38,67-69,195-267`; `sglang_omni/models/personaplex/mimi_decode_graph.py:131-175`; `sglang_omni/models/personaplex/realtime.py:55-111`; `sglang_omni/serve/realtime/projection.py:220-223`; `tests/unit_test/personaplex/test_mimi_streaming.py:60-83`; `tests/unit_test/personaplex/test_session_hooks.py:196-207`.

## Step 5 · Empty end means no flush

> **In one line:** Empty end-of-input runs no LM step and adds no audio samples; it emits an empty EOS control chunk and finishes the open response.

### On the stage

- A flush would be extra audio after caller input ends. EOS is an end marker, not sound. `response.done` means the already-open response finishes; the card names that event and its reason when phase 4 arrives. The before-end card preserves three forwards, three reply frames and 240 ms of delivered PCM16.
- Phase 1 brings an empty input with 0 B. Phase 2 runs no LM pass. Phase 3 emits `{text: "", pcm: b""}` with `eos = true`. This is an empty EOS control chunk, not a new audio chunk.
- Phase 4 emits `response.done` with reason `input_audio_ended`, then shows the chain and counters. Desktop counters remain zero forwards, zero new frames, zero flush samples and zero new audio events. Phone abbreviates the same record as zero forwards, frames, samples and events. The reply audio stays at 240 ms.
- Blue marks the end request and empty EOS; orange marks response.done. Phase 5 reveals the recap separately. Desktop ends with `empty end → no LM pass → empty EOS → response.done`; phone uses the shortened chain `empty end → no LM pass → EOS → done`. Both layouts recap first two frames, later one frame, `A0 = P cb0 + R0 cb1…cb7`, and empty end adding no audio.

### Formula

$$J_{\mathrm{end}}=0\qquad S_{\mathrm{end}}=0\qquad B_{\mathrm{end}}=0$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $J_{\mathrm{end}}$ | New forwards after empty input | 0 | `finish_input` skips build and result |
| $S_{\mathrm{end}}$ | New audio samples after empty input | 0 | Empty PCM payload |
| $B_{\mathrm{end}}$ | New PCM16 bytes or flush bytes | 0 | `pcm: b""` |

### The numbers on the stage

| Record | Before empty input | After empty input |
|---|---|---|
| LM work | 3 forwards completed | 0 additional forwards |
| Reply frames | 3 frames delivered | 0 additional frames |
| Reply audio | 240 ms delivered | 240 ms; no flush samples |
| EOS payload | Not sent yet | `{text: "", pcm: b""}`, `eos = true` |
| Client events | Text and audio deltas delivered | `response.done`; 0 new audio events |

### Source background · not drawn

`finish_input` returns without calling build or result. Empty codes do not enter the code2wav width groups, so no Mimi decode runs. The hook still emits an empty EOS TimedChunk. Because its PCM is empty, the converter emits no new AudioDelta. This example already opened a response with text and audio, so the converter finishes it with reason `input_audio_ended`.

`response.cancel` is unsupported by the PersonaPlex capability construction. `conversation.item.truncate` is also unsupported because `Capabilities.supports_truncate` defaults to false and this factory does not override it. A local stop button can mute locally; it does not prove server-side cancellation or history repair.

### Next

This closes the PersonaPlex part. The first one-frame unit returns two reply frames and a later one returns one. A0 takes codebook 0 from P and codebooks 1–7 from R0. Empty end-of-input runs no LM pass and adds no audio; the response finishes at 240 ms.

Sources: `sglang_omni/models/personaplex/lm_session.py:79-83`; `sglang_omni/models/personaplex/session_hooks.py:195-267`; `sglang_omni/models/personaplex/realtime.py:55-145`; `sglang_omni/serve/realtime/types.py:109-132`; `tests/unit_test/personaplex/test_session_hooks.py:210-224`; `tests/unit_test/personaplex/test_realtime.py:118-119`.
