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

The next planned step follows stream A through its first two calls. It shows why frame 0 primes the encoder and skips generation, and why the following call can generate accompaniment.

Sources on `sglang-omni@ba4b275c828b6dfa2fce9baf418f82b2f67b18cf`: `docs/cookbook/magenta_rt3.md:3,33`; `sglang_omni/models/magenta_rt3/config.py:26-29`; `sglang_omni/models/magenta_rt3/engine.py:39-40,56-63,159-176,229-238`; `sglang_omni/models/magenta_rt3/session_hooks.py:282-325`; `sglang_omni/models/magenta_rt3/realtime.py:95-105`; `tests/unit_test/magenta_rt3/test_session_hooks.py:153-155`.
