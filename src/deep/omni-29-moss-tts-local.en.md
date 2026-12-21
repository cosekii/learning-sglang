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
