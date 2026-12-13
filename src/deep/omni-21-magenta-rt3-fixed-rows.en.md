## Step 1 · One stream still encodes four rows

> **In one line:** Every encoder call processes four input rows: one live stream needs three padding rows, four live streams need none, and frame 0 skips generation and emits no client audio.

### On the stage

- Magenta RealTime 3 listens to an input music track and adds music of its own. The added music is the accompaniment. A stream is one input music track, and a row is the slot that track uses. A0 names stream A's first frame, counted from zero.
- The blue `live` cards hold selected input streams. The dashed `pad` cards fill unused rows and have no stream attached. They are not clients B, C or D waiting their turn. Unselected streams keep their own state and are not drawn.
- A sample is one sound value. Stereo has left and right channels, PCM16 stores each sample in two bytes, and a byte is a unit for counting data. A frame is 40 ms of sound at 48,000 samples per second, so each channel has 1,920 samples and the stereo PCM16 frame has 7,680 bytes.
- The left panel adds stream A and three padding records: `1 live + 3 padding = 4`. The right panel adds A, B, C and D with no padding: `4 live + 0 padding = 4`. Both encoder calls use the same four input-row positions and `STEP_ROWS = 4` total.
- The last phase separates two facts. Encoding finishes on all four input rows, but language-model generation is skipped on frame 0. The engine returns a zero waveform, while the client receives no audio frame. The closing question asks why generation was skipped.

### Formula

$$S=r\times u=48{,}000\times0.040=1{,}920\ \mathrm{samples/channel}$$

$$B=S\times c\times b=1{,}920\times2\times2=7{,}680\ \mathrm{bytes/stream}$$

$$R=L+P=4$$

| Symbol | Meaning | Value on stage |
|---|---|---:|
| $S$ | Samples in one channel of one frame | 1,920 |
| $r$ | Input sample rate | 48,000 samples/s |
| $u$ | Duration of one frame | 0.040 s |
| $B$ | Bytes in one stereo PCM16 input frame | 7,680 |
| $c$ | Left and right channels in stereo audio | 2 |
| $b$ | Bytes in one PCM16 sample | 2 |
| $R$ | Input rows in one encoder call | 4 |
| $L$ | Selected live streams | 1 on the left, 4 on the right |
| $P$ | Reserved padding rows | 3 on the left, 0 on the right |

### The numbers on the stage

The left substitution is $R=1+3=4$; the right substitution is $R=4+0=4$. `MAX_STREAMS = 4` is this serving configuration's stream limit, not a universal model limit. The engine sets `STEP_ROWS` to that value and uses it for every encoder call. Four is an input-row count, not a measured 4× time cost.

### Source background · not a latency measurement

The engine's design note says a step costs nearly the same at one row as at the fixed row count. Here cost means computation time, not bytes or memory. It also says fixed rows make a stream's output independent of neighbouring streams and deployment stream count. Those statements explain the design; this chapter did not benchmark them.

On the first call, `frames_received == 0`, so the language-model runner does not execute. The encoder still processes the padded four-row input, and the engine returns a zero waveform. The session hook drops that first output and emits an empty chunk; the realtime converter creates no `AudioDelta` for an empty payload. The next emitted frame is the silent 7,680-byte PCM16 payload, not frame 0's output (`session_hooks.py:282-325`; `realtime.py:95-105`; `test_session_hooks.py:153-155`). That later payload is not drawn in this step. The 7,680-byte arithmetic on this slide describes the input frame. The next step explains the encoder-priming delay. No playback deadline, sound-quality claim or model run is included.

### Next

Step 2 follows stream A through its first two calls. It shows why frame 0 primes the encoder and skips generation, and why the following call answers A0 with a silent frame.

Sources on `sglang-omni@ba4b275c828b6dfa2fce9baf418f82b2f67b18cf`: `docs/cookbook/magenta_rt3.md:3,33`; `sglang_omni/models/magenta_rt3/config.py:26-29`; `sglang_omni/models/magenta_rt3/engine.py:39-40,56-63,159-176,229-238`; `sglang_omni/models/magenta_rt3/session_hooks.py:282-325`; `sglang_omni/models/magenta_rt3/realtime.py:95-105`; `tests/unit_test/magenta_rt3/test_session_hooks.py:153-155`.

## Step 2 · The second call answers the first frame

> **In one line:** Call seq=0 sets up the encoder and skips generation; call seq=1 answers A0 and emits one silent PCM16 frame, one frame after A0 arrived.

### On the stage

- This follows the public test's stereo session, renamed A on the stage. `seq` is the input call number, counted from zero. The encoder turns input sound into data the model reads. Its first output has no audio data yet. The first answer is 40 ms of zero sound, which is different from missing audio data.
- `frames_received` counts input frames already processed before the current call. It starts at 0. After call seq=0, it changes from 0 to 1, so call seq=1 starts with one received frame.
- Call seq=0 receives A0 for the encoder's first setup. Because no earlier input frame exists, the model skips generation. The server drops the zero sound, leaves an empty note inside, and sends no audio to the app. Behind that visible path, the session hook drops the first engine output and emits an empty internal chunk; the realtime converter creates no `AudioDelta` for it.
- Call seq=1 receives A1. The encoder now has A0's data ready. The stage's “model makes the sound answer” is generation plus decoding. The server keeps that A0 answer and sends it to the app as a silent stereo PCM16 frame: 7,680 bytes, starting at stream time 0 ms and lasting 40 ms.
- The closing line maps `seq=1 → A0` and computes the one-frame lag as 40 ms. A1 still waits for the following call. The stage does not claim that non-silent accompaniment has started.

### Formula

$$f_0=0,\qquad f_{n+1}=f_n+1$$

$$a_n=n-1\quad(n\geq1),\qquad a_1=1-1=0$$

$$L=1\ \mathrm{frame}\times40\ \mathrm{ms/frame}=40\ \mathrm{ms}$$

| Symbol | Meaning | Value on stage |
|---|---|---:|
| $f_n$ | Input frames received before call seq=$n$ | $f_0=0$, $f_1=1$ |
| $n$ | Input call number | 0, then 1 |
| $a_n$ | Zero-based input frame answered by call $n$ | $a_1=0$ |
| $L$ | Lag between an input frame and its answer | 40 ms |

### The numbers on the stage

Before seq=0, $f_0=0$. The engine increments the counter after that call, so $f_1=0+1=1$. Generation can therefore run on seq=1. With one frame of lag, $a_1=1-1=0$, which is A0. One frame lasts 40 ms, so the lag is $1\times40=40$ ms. The emitted seq=1 chunk starts at 0 ms and lasts 40 ms. Its displayed size is 7,680 bytes, the stereo PCM16 frame size established in Step 1.

### Derived · not drawn

Step 1 supplied the full byte arithmetic: $1{,}920\times2\times2=7{,}680$ bytes. It also derived 1,920 samples per channel from $48{,}000\times0.040$. Those inputs stay off this slide; only their 7,680-byte result and 40 ms duration appear.

### Source background · not a model run

The public test supplies the stereo session and checks an empty first chunk, a silent second chunk, and non-silent later chunks. Its start times are `[0.0, 0.0, 40.0, 80.0, 120.0]`: the first empty chunk adds no samples, so the silent second chunk also starts at 0 ms. This slide follows only the first two calls, not the later non-silent chunks or the end-of-input flush (`test_session_hooks.py:134-162`).

The engine increments `frames_received` after each call and admits generation only when that counter is positive (`engine.py:180-185,225-232`). The session hook drops the first step's output, keeps later outputs, converts stereo samples to PCM16, and computes each chunk's start and duration from emitted samples (`session_hooks.py:282-325`). The source and public test establish the ordering and values; no Python test, server, model or GPU was run here. Playback alignment and sound quality are not expanded in this deep dive.

### Next

Step 3 follows seq=2 to A1. It then extends the public four-frame pattern with one constructed A4 and uses an empty end-of-input unit to flush A4.

Sources on `sglang-omni@ba4b275c828b6dfa2fce9baf418f82b2f67b18cf`: `docs/cookbook/magenta_rt3.md:33`; `sglang_omni/models/magenta_rt3/engine.py:159-185,204-232`; `sglang_omni/models/magenta_rt3/session_hooks.py:282-325`; `sglang_omni/models/magenta_rt3/realtime.py:95-105`; `tests/unit_test/magenta_rt3/test_session_hooks.py:134-162`.

## Step 3 · An empty end releases the last answer

> **In one line:** Call seq=2 answers A1; after A4, an empty end-of-input unit adds one silent input frame and releases the waiting A4 answer.

### On the stage

- The table keeps the same stream A and one-frame encoder lag from Step 2. Each call after seq=0 answers the previous input frame. Calls seq=0 and seq=1 repeat the established empty output and silent A0 answer.
- Call seq=2 receives A2 and answers A1 at stream time 40 ms. Calls seq=3 and seq=4 continue with A2 at 80 ms and A3 at 120 ms. Each answer is one stereo PCM16 frame: 7,680 bytes and 40 ms. Stream start is a position in the answer audio, not the time when a call returns. A4 occupies 160–200 ms, and the response ends after that frame.
- The constructed A4 continues the public test's four-frame pattern by one frame. It is marked as constructed on the stage and is not a value asserted by the public test.
- End of input means no more music input. Its empty payload has 0 bytes. An empty payload at any other time is rejected.
- The server adds one silent input frame on that end unit. Here flush means letting the encoder's waiting last answer out. Seq=5 therefore answers A4 at 160 ms and marks the response ended after A4. A drums update is a control update that sets `sglang.sampling.magenta_rt3.role = drums`. It is not an `instructions` text prompt or an audio frame. The final question asks whether that request, arriving before seq=4, should change A3, A4 or both.

### Formula

$$a_n=n-1\quad(n\geq1)$$

$$t_n=a_n\times40\ \mathrm{ms}\quad(n\geq1)$$

| Symbol | Meaning | Value on stage |
|---|---|---:|
| $n$ | Input call number | 2, 3, 4, then 5 |
| $a_n$ | Zero-based input frame answered by call $n$ | $a_2=1$, $a_5=4$ |
| $t_n$ | Position of that answer in the output audio, not the call's arrival time | $t_2=40$ ms, $t_5=160$ ms |

### The numbers on the stage

| Call | Input from you | Answer | Stream start |
|---|---|---|---:|
| seq=2 | A2 | A1 | $2-1=1$ → 40 ms |
| seq=3 | A3 | A2 | $3-1=2$ → 80 ms |
| seq=4 | A4 | A3 | $4-1=3$ → 120 ms |
| seq=5 · end | 0 B, then one server-added silent frame | A4 | $5-1=4$ → 160 ms |

The five input frames A0–A4 have five answer frames A0–A4. Every answer uses the Step 1 frame size: 7,680 bytes and 40 ms. A4 starts at 160 ms and lasts 40 ms, so it ends at $160+40=200$ ms in the answer audio. The end unit adds no new music input; its server-added silence gives the encoder the extra position needed to release A4.

### Derived · not drawn

Step 1 derived $48{,}000\times0.040=1{,}920$ samples per channel and $1{,}920\times2\times2=7{,}680$ bytes. This slide shows only the resulting frame size. A4 and the 160 ms start are source-derived continuations, not public-test assertions.

### Source background · public pattern plus one constructed frame · not a model run

The public stereo test sends A0–A3, then an empty end unit. It checks chunk lengths, the silent first answer, non-zero sound somewhere across the later answers, and starts `[0.0, 0.0, 40.0, 80.0, 120.0]`. It does not assert that every later frame is non-silent. This chapter adds A4, so the corresponding constructed starts extend by 40 ms to 160 ms (`test_session_hooks.py:134-162`).

The ingest hook rejects an empty non-end unit. On end of input, the generation hook appends one silent frame before stepping the engine. The same one-frame encoder lag then yields the last answer, and the realtime converter emits audio before its finished events (`session_hooks.py:151-157,241-252,282-329`; `realtime.py:95-105`). No Python test, server, model or GPU was run. Playback alignment and sound quality are not expanded in this deep dive.

### Next

The planned Chapter 22 starts from the question on this stage: a control update setting `sglang.sampling.magenta_rt3.role = drums` arrives before seq=4, which answers A3. The next chapter must determine whether that instruction changes A3, A4 or both. That following chapter is still a draft, not a ready chapter.

Sources on `sglang-omni@ba4b275c828b6dfa2fce9baf418f82b2f67b18cf`: `docs/cookbook/magenta_rt3.md:33`; `sglang_omni/models/magenta_rt3/engine.py:159-185,204-232`; `sglang_omni/models/magenta_rt3/session_hooks.py:151-157,241-252,282-329`; `sglang_omni/models/magenta_rt3/realtime.py:95-105`; `tests/unit_test/magenta_rt3/test_session_hooks.py:134-162`.
