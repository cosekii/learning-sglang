## Step 1 · Nine prompt rows with thirteen inputs

> **In one line:** The public fake processor turns `hello` into nine 13-channel rows; the last row starts audio and contains 12 pads.

### On the stage

- **Constructed request `R`** uses the public fake processor. It is not a real model invocation or the checkpoint's actual prompt transcript. The pipeline locator is `preprocessing → tts_engine → vocoder → raw PCM`.
- A **channel** is one input position in a row. Channel 0 carries text or a control ID. Channels 1–12 carry audio-code IDs. A **sound code** chooses a row in a table of sound choices.
- The processor first returns `input_ids[1,9,13]`. The three dimensions are batch, prompt rows, and channels. The stage derives the row count with `len("hello") % 7 + 4 = 9` and the channel count with `1 + 12 = 13`.
- The animation reveals three rows at a time until all nine are present. Rows r0–r7 keep their fake text IDs. In row r8, the text/control cell changes from `8` to `audio_start=151669`. Every audio cell holds pad `1024`; phones group those identical cells as `1024 × 12` without dropping their count.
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
- The 13 strips fill in order: text first, then four, eight, and all 12 pad lookups. The counter reaches `13 / 13`. The sum is `x8[2560] = E_text(151669) + 0 × 12`.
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
- Constructed request `R` chooses 23 continue rows before that stop. The result adapter removes the control column and returns `audio_codes[23,12]`. The number 23 is a chapter fixture, not a duration hint or a sampled result.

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
| Constructed `R` output | 23 rows × 12 codes | `audio_codes[23,12]` |
| Stop contribution | No appended row | 0 frames |

### Source background · not drawn

`max_positions=13` is capacity, not a promise of 13 local calls. Production decoding calls positions 0–11; position 0 supplies both the binary decision and code 0. The text and audio channels have separate sampling settings, but this step keeps their parameters off the stage. The local attention cache is overwritten within the current frame; cross-frame history belongs to the global backbone.

### Next

Step 4 lets AR transport and the vocoder cut the same 23 frames at different boundaries.

Sources: `sglang_omni/models/moss_tts_local/sglang_model.py:399-463,596-637`; `sglang_omni/models/moss_tts_local/local_transformer.py:209-275`; `sglang_omni/models/moss_tts_local/model_runner.py:351-416,444-453,655-726`; `sglang_omni/models/moss_tts_local/request_builders.py:469-490`; `tests/unit_test/moss_tts_local/test_state_pool.py:1168-1186`. Pinned to `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`.
