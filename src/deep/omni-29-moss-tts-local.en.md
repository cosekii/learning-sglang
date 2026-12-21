## Step 1 · Nine prompt rows with thirteen inputs

> **In one line:** The public fake processor turns `hello` into nine 13-channel rows; the last row starts audio and contains 12 pads.

### On the stage

- **Constructed request `R`** uses the public fake processor. It is not a real model invocation or the checkpoint's actual prompt transcript. The pipeline locator is `preprocessing → tts_engine → vocoder → raw PCM`.
- A **channel** is one input position in a row. Channel 0 carries text or a control ID. Channels 1–12 carry audio-code IDs. A **sound code** chooses a row in a table of sound choices. A **pad** is an empty audio slot.
- The processor first returns `input_ids[1,9,13]`. The three dimensions are batch, prompt rows, and channels. The stage derives the row count with `len("hello") % 7 + 4 = 9` and the channel count with `1 + 12 = 13`.
- The animation reveals three rows at a time until all nine are present. Rows r0–r7 keep their fake text IDs. In row r8, the text/control cell changes from `8` to `audio_start=151669`; the final cell preserves that transition as `8→151669`. Every audio cell holds pad `1024`. Phones place the nine compact rows in two columns and group each row's identical audio cells as `1024 × 12` without dropping their count.
- `input_ids[0]` removes the batch dimension and produces `prompt_rows[9,13]`. The same request then enters `tts_engine`. The final question asks how 13 IDs become one backbone input.

### Formula

$$T=\left(\operatorname{len}(\text{hello})\bmod 7\right)+4=5+4=9$$

$$C=1+12=13$$

$$[B,T,C]=[1,9,13]\quad\longrightarrow\quad \mathrm{prompt\_rows}[T,C]=\mathrm{prompt\_rows}[9,13]$$

$$N_{\mathrm{cells}}=T\times C=9\times13=117$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $T$ | Prompt rows for fake `hello` | 9 | Public fake processor |
| $C$ | Text/control plus audio channels | 13 | 1 + 12 |
| $B$ | Batch size | 1 | Public fake processor |
| $N_{\mathrm{cells}}$ | Values in `prompt_rows` | 117 | $9\times13$ |

### The numbers on the stage

| Object | Arithmetic | Result |
|---|---|---:|
| Fake `hello` rows | $5\bmod7+4$ | 9 rows |
| Channels per row | $1+12$ | 13 channels |
| Trailing row | `[151669, 1024 × 12]` | Audio start plus 12 pads |
| Batch removal | `input_ids[0]` | `prompt_rows[9,13]` |
| Prompt cells | $9\times13$ | 117 cells |

### Source background · not drawn

Preprocessing also creates a separate one-dimensional cache-key list. Those keys support prefix reuse; they are not the 13-channel values consumed by the model's embedding code. Ch. 9 covers cache behavior. The real checkpoint processor supplies the production prompt, so this fake fixture proves the tensor contract, not real prompt markup or tokenization.

### Next

Step 2 looks up the 13 embeddings in one prompt row and sums them into one 2,560-wide backbone input.

Sources: `sglang_omni/models/moss_tts_local/config.py:31-80`; `sglang_omni/models/moss_tts_local/request_builders.py:286-330`; `tests/unit_test/moss_tts_local/test_pipeline.py:1143-1170`. Pinned to `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`.

## Step 2 · Thirteen embeddings become one input

> **In one line:** Each prompt row sums 13 embeddings into 2,560 values, and the backbone's last hidden row becomes `g_t`.

### On the stage

- An **embedding** is the 2,560-number vector looked up for one ID. The **backbone** is the Qwen3 model that reads all nine input rows. **`g_t`** is the last computed hidden row used by the next decisions. These are source shapes, not displayed activation values.
- Step 1's r8 remains visible as `[151669,1024×12]`. The text/control lookup produces `E_text(151669)[2560]`. Each of the 12 pad lookups selects the zeroed extra audio row, so its contribution is `0[2560]`.
- The 13 vector marks fill in order: text first, then four, eight, and all 12 pad lookups. Desktop draws long strips; phones use two rows of labelled cells. The counter reaches `13 / 13`. The sum is `x8[2560] = E_text(151669) + 0 × 12`.
- The same operation forms all nine input rows, giving `[9,2560]`. The backbone reads that matrix and returns `g_t[2560]` from its selected last row. The final question asks how this one vector can produce 13 decisions.

### Formula

$$x_r=\sum_{c=0}^{12}E_c(\mathrm{prompt\_rows}[r,c])\in\mathbb{R}^{2560}$$

$$x_8=E_{\mathrm{text}}(151669)+\sum_{c=0}^{11}0=E_{\mathrm{text}}(151669)$$

$$X=[x_0,\ldots,x_8]\in\mathbb{R}^{9\times2560}$$

$$g_t=\operatorname{Backbone}(X)_{\mathrm{last}}\in\mathbb{R}^{2560}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $E_c$ | Embedding table for input channel $c$ | 13 tables | Model embedding modules |
| $x_r$ | Summed backbone input at row $r$ | 2,560 values | Embedding sum |
| $X$ | All nine backbone input rows | `[9,2560]` | Nine prompt rows |
| $g_t$ | Selected last hidden row | 2,560 values | Backbone output selection |

### The numbers on the stage

| Object | Arithmetic | Result |
|---|---|---:|
| Text/control lookup | One ID, 151669 | One 2,560-wide vector |
| Pad lookups | 12 zeroed rows | 12 zero vectors |
| All lookups | $1+12$ | 13 lookups |
| Summed row | $E_{\mathrm{text}}(151669)+0\times12$ | `x8[2560]` |
| Backbone input | Nine rows × 2,560 values | `[9,2560]` |
| Selected hidden state | Last row, r8 | `g_t[2560]` |

### Source background · not drawn

The implementation zeroes the extra pad-row embedding after loading weights. Real non-pad audio embeddings are generally nonzero; this step uses the prompt's initial pad rows only. The backbone also carries cross-row history and returns hidden states for other positions, but the frame decoder selects the last sampled row. Those internal values and cache mechanics stay off the stage.

### Next

Step 3 opens the frame-local loop: `g_t` drives one continue/stop choice and 12 sequential audio-code choices.

Sources: `docs/cookbook/moss_tts_local.md:7-15`; `sglang_omni/models/moss_tts_local/sglang_model.py:229-271,273-346`; `sglang_omni/models/moss_tts_local/model_runner.py:196-246,302-334`. Pinned to `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`.

## Step 3 · One latent makes thirteen decisions

> **In one line:** `g_t` drives 12 local-transformer calls and 13 decisions; continue emits the row, while stop discards the row after sampling it.

### On the stage

- The **local transformer** is the small reader inside one frame. `Lk` means local call `k`; `ck` means the chosen row in sound table `k`. Position 0 also makes the continue/stop choice. One frame therefore has one binary decision and 12 code decisions.
- The animation starts with `g_t[2560]`. L0 produces the binary decision and c0. Each later code embedding advances the local position: `E(c0) → L1`, through `E(c10) → L11`. After c11, its embedding joins the feedback sum, but no L12 follows. The counters end at `12 / 12 local calls` and `13 / 13 decisions`.
- The continue row is `[151656,c0…c11]`. It goes to `output_rows` and streaming, and its 13 embeddings sum into the next 2,560-wide backbone input. On desktop this feedback edge is explicit; phones retain the shorter `output + next backbone` label.
- The stop comparison changes only the already-sampled binary choice to stop. The same 12 code cells remain visible because the implementation samples them even for stop. The temporary row uses `151670`; the runner appends no output row, supplies no next backbone input, and finishes. The two outcomes remain side by side in the final and reduced states.
- Constructed request `R` chooses 23 continue rows before that stop. The engine keeps them as `output_rows[23,13]`. A separate result adapter removes the control column for `audio_codes[23,12]`; Step 5's vocoder instead consumes the engine rows. The number 23 is a chapter fixture, not a duration hint or a sampled result.

### Formula

$$h_0=L(g_t,0),\qquad d=\operatorname{TextHead}(h_0),\qquad c_0=A_0(h_0)$$

$$h_k=L(E_{k-1}(c_{k-1}),k),\qquad c_k=A_k(h_k),\quad k=1,\ldots,11$$

$$N_{\mathrm{calls}}=12,\qquad N_{\mathrm{decisions}}=1+12=13$$

$$x_{\mathrm{next}}=E_{\mathrm{text}}(151656)+\sum_{k=0}^{11}E_k(c_k)\in\mathbb{R}^{2560}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $h_k$ | Local hidden state at position $k$ | 12 positions | Local-transformer loop |
| $d$ | Continue/stop choice | Continue, then stop comparison | Binary text head |
| $c_k$ | Constructed code from table $k$ | c0…c11 | 12 audio heads |
| $x_{\mathrm{next}}$ | Feedback input for the next backbone step | 2,560 values | Sum of 13 embeddings |

### The numbers on the stage

| Object | Arithmetic | Result |
|---|---|---:|
| Local calls | Positions 0 through 11 | 12 calls |
| Decisions | $1+12$ | 13 decisions |
| Continue row | `[151656,c0…c11]` | Emitted and fed back |
| Stop row | `[151670,c0…c11]` | Sampled, then discarded |
| Constructed `R` engine output | 23 rows × 13 entries | `output_rows[23,13]` |
| Separate result adapter | Remove the control column | `audio_codes[23,12]` |
| Stop contribution | No appended row | 0 frames |

### Source background · not drawn

`max_positions=13` is capacity, not a promise of 13 local calls. Production decoding calls positions 0–11; position 0 supplies both the binary decision and code 0. The text and audio channels have separate sampling settings, but this step keeps their parameters off the stage. The local attention cache is overwritten within the current frame; cross-frame history belongs to the global backbone.

### Next

Step 4 lets AR transport and the vocoder cut the same 23 frames at different boundaries.

Sources: `sglang_omni/models/moss_tts_local/sglang_model.py:399-463,596-637`; `sglang_omni/models/moss_tts_local/local_transformer.py:209-275`; `sglang_omni/models/moss_tts_local/model_runner.py:351-416,444-453,655-726`; `sglang_omni/models/moss_tts_local/request_builders.py:469-490`; `tests/unit_test/moss_tts_local/test_state_pool.py:1168-1186`. Pinned to `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`.

## Step 4 · Two chunkers cut independently

> **In one line:** AR transport and the vocoder cut the same 23 frames at different boundaries, and those boundaries need not align.

### On the stage

- A **chunk** is the group of frames sent or decoded in one call. The 23 blue cells are `R`'s continue frames; the stop from Step 3 adds no cell. The lanes use frame counts only, with no shared clock.
- AR transport flushes the first frame immediately, then uses groups of five, and force-flushes the unfinished tail at completion. The emitted-frame counter follows the chunk sums: `1`, then `6, 11, 16, 21`, then the final two frames reach `23`, producing `[1,5,5,5,5,2]`.
- A separate public seven-frame fixture checks the same AR rule: first `1`, later `5`, final `1`, giving `[1,5,1]`. Its label says **not request R**, so it cannot be mistaken for a second cut of the 23-frame ruler.
- The vocoder's test configuration starts at five pending frames and uses a steady threshold of ten. Its calls emit `[5,10,8]`. Changing only the steady threshold to the production default of 25 regroups the same 23 frames into `[5,18]`. The test setting and the production setting never share a label.
- Every chunk array sums to its input total. AR and vocoder boundaries remain visible together because they are independent policies, not matching walls that every frame must cross simultaneously.

### Formula

$$\operatorname{chunks}(23;1,5)=[1,5,5,5,5,2],\qquad 1+5+5+5+5+2=23$$

$$\operatorname{chunks}(7;1,5)=[1,5,1],\qquad 1+5+1=7$$

$$\operatorname{chunks}(23;5,10)=[5,10,8],\qquad 5+10+8=23$$

$$\operatorname{chunks}(23;5,25)=[5,18],\qquad 5+18=23$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $f_0$ | First AR transport flush | 1 frame | `flush_stream_rows` |
| $f_s$ | Later AR transport threshold | 5 frames | Transport batch constant |
| $v_0$ | Initial vocoder threshold | 5 frames | Streaming scheduler |
| $v_s$ | Steady vocoder threshold | Test 10; production 25 | Test configuration and shipped default |

### The numbers on the stage

| Lane | Chunks | Total |
|---|---|---:|
| `R`, AR transport | `[1,5,5,5,5,2]` | 23 frames |
| Public seven-frame fixture, AR | `[1,5,1]` | 7 frames |
| `R`, vocoder test setting | `[5,10,8]` | 23 frames |
| `R`, production steady 25 | `[5,18]` | 23 frames |

### Source background · not drawn

AR transport and vocoder buffering are separate code paths. Finishing the request flushes an incomplete AR transport row even without EOS. The vocoder also decodes its final remainder. This step does not assign a time axis, a playback deadline, or a production sample count to either schedule. Slot acquisition, coalescing policy, and starvation fallback belong to Ch. 31.

### Next

Step 5 opens one vocoder window and shows how request slots become a codebook-first batch and then separate stereo waveforms.

Sources: `sglang_omni/models/moss_tts_local/model_runner.py:70-103`; `tests/unit_test/moss_tts_local/test_pipeline.py:1800-1858`; `sglang_omni/models/moss_tts_local/streaming_vocoder.py:61-77,220-256,375-448,549-563`; `tests/unit_test/moss_tts_local/test_streaming_vocoder.py:317-339`. Pinned to `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`.

## Step 5 · Request slots become a codebook-first batch

> **In one line:** The vocoder transposes each slot to `[12,T]` and stacks the two slots as `[12,B,T]`.

### On the stage

- A **slot** is one request's place in a vocoder call. `B` counts request slots, `T` counts frames per slot, and 12 counts codebooks. The **quantizer** turns codes into vectors before the streaming decoder runs. Blue identifies `R`; orange identifies a new constructed request `S`. `S` makes the batch axis visible and never replaces `R`.
- Both requests use the first five-frame **engine `output_rows`** chunk, not the result adapter's `audio_codes`. `R` uses `R_t[c]=t+c`; `S` uses `S_t[c]=100+t+c`, for `t=0…4` and `c=0…11`. Their first engine rows are `[151656,0,1,…,11]` and `[151656,100,101,…,111]`. These are constructed code values, not model outputs.
- The vocoder removes the control column from these engine rows, leaving 12 codes per frame. Each request's record changes from time-major `[5,12]` rows into codebook-major `[12,5]`. The first columns remain `[0,1,…,11]` and `[100,101,…,111]`. Desktop input rows enumerate the values. Compact input rows and all slot cards abbreviate them as `[0…11]` and `[100…111]`; both branches retain the exact generating formulas.
- Stacking the two transposed records along `B` gives `[12,2,5]`. One quantizer and streaming decoder consumes the batch. The implementation returns per-slot stereo float32 shapes `[2,S_R]` and `[2,S_S]`, where `S_R` and `S_S` are the two requests' waveform sample counts. The stage does not derive waveform values or compare decoder state from these constructed codes; those shapes are the source-backed handoff to Step 6, not a numeric independence proof.

### Formula

$$R_t[c]=t+c,\qquad S_t[c]=100+t+c,\qquad 0\le t<5,\quad0\le c<12$$

$$[T,C]=[5,12]\xrightarrow{\mathrm{transpose}}[C,T]=[12,5]$$

$$[12,5]\xrightarrow{\mathrm{stack}\;B=2}[12,2,5]$$

$$\mathrm{decode}([12,2,5])\longrightarrow\begin{cases}R:\mathrm{float32}[2,S_R]\\S:\mathrm{float32}[2,S_S]\end{cases}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $B$ | Request slots in this call | 2 | Constructed `R` and `S` |
| $T$ | Frames in each slot | 5 | First test vocoder chunk |
| $C$ | Audio codebooks | 12 | MOSS RVQ depth |
| $S_R,S_S$ | Waveform sample counts | Symbolic | Deliberately not inferred |

### The numbers on the stage

| Object | Arithmetic | Result |
|---|---|---:|
| `R`, first frame | $0+c$ | `[0,1,…,11]` |
| `S`, first frame | $100+0+c$ | `[100,101,…,111]` |
| Each slot | Five rows × 12 codes | `[5,12] → [12,5]` |
| Batched input | Two slots along `B` | `[12,2,5]` |
| `R` output | Two channels, symbolic length | stereo float32 `[2,S_R]` |
| `S` output | Two channels, symbolic length | stereo float32 `[2,S_S]` |

### Source background · not drawn

The streaming path stacks each slot's rows along the time dimension and validates equal `T`. The non-streaming path can instead pad requests to a common `T_max` and permute `[B,T_max,12]` into `[12,B,T_max]`; that separate path is not drawn as if every streaming chunk used it. Quantizer decoding combines the selected code vectors before the streaming decoder. Ch. 10 covers coalescing policy, retained-state optimization, CUDA graphs, abort cleanup, and performance.

### Next

Step 6 takes a constructed four-sample excerpt from `R` and follows the serving conversion into mono int16 raw PCM bytes.

Sources: `sglang_omni/models/moss_tts_local/streaming_vocoder.py:220-256,416-435`; `sglang_omni/models/moss_tts/codec_session.py:168-308`; `sglang_omni/models/moss_tts/audio_tokenizer.py:1385-1417,2338-2376`; `sglang_omni/models/moss_tts_local/stages.py:365-425`. Pinned to `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`.

## Step 6 · Stereo floats become raw PCM bytes

> **In one line:** The serving path averages stereo to mono, truncates each scaled sample to int16, and writes eight little-endian bytes for four constructed samples.

### On the stage

- This is a **constructed four-sample excerpt from `R`**, not a production sample count. The raw response uses `response_format=pcm`, 48 kHz, one channel, and no WAV header. `select_audio_delta` owns channel averaging; `encode_pcm` owns integer conversion.
- The left row is `[0.5,0.5,0.5,0.25]`; the right row is `[0.5,0.5,0.5,0.75]`. Each pair averages independently, leaving four mono values of 0.5. The last pair proves downmixing: `(0.25+0.75)÷2=0.5`, while dropping the left or right channel would leave 0.25 or 0.75.
- Signed int16 ranges up to **32,767**, so `encode_pcm` scales by that value after clipping to `[-1,1]`. Every result is `0.5 × 32767 = 16383.5`. Conversion to signed int16 truncates toward zero, giving 16,383 rather than the rounded 16,384.
- `16383 = 0x3fff = 63×256+255`. The high byte is `63=0x3f`; the low byte is `255=0xff`. On this PCM16LE path, the low byte `ff` precedes the high byte `3f`. Four samples produce four copies of `ff 3f`, shown on stage as `ff 3f × 4`: exactly eight raw bytes.
- The final recap retains the full chapter chain: prompt rows, embedding sums and `g_t`, local decisions and stop, independent chunks, vocoder batching and stereo output, then eight PCM bytes returned to the client. The closing question asks what chooses `R`'s frame count.

### Formula

$$m_i=\frac{L_i+R_i}{2}=0.5,\qquad i=0,1,2,3$$

$$q_i=\operatorname{trunc}\left(\operatorname{clip}(m_i,-1,1)\times32767\right)=\operatorname{trunc}(16383.5)=16383=0x3fff$$

$$\mathrm{PCM16LE}(q_i)=[q_i\bmod256,\left\lfloor q_i\div256\right\rfloor]=[\mathrm{ff},\mathrm{3f}]$$

$$N_{\mathrm{bytes}}=4\times2=8$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $L_i,R_i$ | Left and right float samples | First three pairs 0.5; last pair 0.25 and 0.75 | Constructed excerpt |
| $m_i$ | Mono float sample | 0.5 | Channel mean |
| 32,767 | Largest positive signed int16 value | Scale factor | `encode_pcm` |
| $q_i$ | Signed int16 sample | 16,383 | Truncation after scaling |
| $N_{\mathrm{bytes}}$ | Raw PCM bytes | 8 | Four samples × two bytes |

### The numbers on the stage

| Transformation | Arithmetic | Result |
|---|---|---:|
| Stereo input | Two rows × four values | float32 `[2,4]` |
| Channel mean, last pair | $(0.25+0.75)\div2$ | 0.5, not 0.25 or 0.75 |
| Scale | $0.5\times32767$ | 16,383.5 |
| Truncate | $\operatorname{trunc}(16383.5)$ | 16,383 |
| Serialize | Low byte `ff`, then high byte `3f` | `ff 3f` |
| Response | $4\times2$ bytes | 8 raw PCM bytes |

### Source background · not drawn

The codec and internal relay can preserve stereo. The raw streaming response documented by the cookbook instead downmixes to mono. Non-streaming output can use a different container and path. The underlying NumPy serializer uses native byte order; this chapter scopes its byte sequence to the cookbook's `s16le` PCM contract rather than claiming a universal native-endian rule. No resampling, WAV writing, playback, or latency is measured.

### Next

Chapter 30 follows the frame-count question into `token_count` and `max_new_tokens`: a duration hint guides generation, while the hard cap bounds it without promising an exact clip length.

Sources: `docs/cookbook/moss_tts_local.md:168-186`; `sglang_omni/client/audio.py:371-413`; `sglang_omni/serve/speech_streaming.py:31-53,56-138`; `sglang_omni/serve/openai_api.py:2356-2421`. Pinned to `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`.
