## Step 1 · Close frees the row, not its cells

> **In one line:** A's six calls fill five K/V window slots; `finally` removes A's host record and frees row 4, while the old K/V slots remain stored.

### On the stage

- Ch.23 Step 4 leaves L's WAV with the caller. This step starts a **new constructed example A**, not L, and does not reuse that WAV as row state. A has five model frames so the reuse rule fits in the five-slot window below.
- A **row** is one request's reusable workspace. This constructed engine has one request row and four reserved rows, so there are five state rows. A occupies row 4. Reserved rows pad fixed computation groups; they are not extra request outputs.
- A's six calls split into one primer, the first warm-up call, and five model frames. A's **host record** is the engine's note that A uses row 4. The visible counters end at `received=6` and `generated=5`.
- **K/V** means the numbers that attention rereads. At labels the K/V computed from A's frame t. The constructed window has `4 past + 1 current = 5` slots, filled by A0 through A4. The real model has `50 past + 1 current = 51` slots.
- The animation runs `finally → close_row(4)`. The host card keeps a dashed outline while its text changes to `host record removed`. Row 4's own label changes from `A · row 4` to `row 4 · free`, and its fill becomes neutral. The **free list** holds rows another request can take. The host record was removed; the stage does not call this a reset.
- The five physical K/V window slots remain stored. The orange swatch and cells identify A as their producer. These five cells are positions in each represented window cache, not a claim that the model has only five caches. No stage text says those old values are readable by B.
- `A.raw` is A's request-owned output tensor with six frames. It is separate from the engine row. After the row closes, `A.raw[1:]` drops the primer and leaves five frames before alignment. The closing question asks what happens when B takes row 4.

### Formula · this constructed example

$$R=M+P=1+4=5$$

$$C_A=P_A+G_A=1+5=6$$

$$G_A=C_A-P_A=6-1=5$$

$$W=H+1=4+1=5$$

| Symbol | Meaning | Value on stage | Source |
|---|---|---:|---|
| $M$ | Maximum simultaneous request rows | 1 | Constructed example |
| $P$ | Reserved rows for fixed groups | 4 | `STEP_ROWS` |
| $R$ | Allocated state rows | 5 | $M+P$ |
| $P_A$ | A's primer calls | 1 | Visible warm-up card |
| $C_A$ | A's engine calls | 6 | $P_A+G_A$ |
| $G_A$ | A's model frames after the primer | 5 | $C_A-P_A$ |
| $H$ | Past attention frames in the tiny window | 4 | Constructed from the public tiny configuration |
| $W$ | Tiny K/V window slots | 5 | $H+1$ |

### The numbers on the stage

| Quantity | Substitution | Result |
|---|---|---:|
| State rows | $1+4$ | 5 |
| A's row index | last of rows 0–4 | 4 |
| Engine calls | $1\ \mathrm{primer}+5\ \mathrm{model\ frames}$ | 6 |
| Model frames | $6-1\ \mathrm{primer}$ | 5 |
| Tiny K/V slots | $4+1$ | 5 |
| A's sliced output | $6-1$ | 5 frames before alignment |

### Worked numbers behind the stage

A's source-level input has $N_A=5$ music frames and $F=1$ flush, so $C_A=N_A+F=5+1=6$. Those two input kinds are not drawn on this slide. The stage starts from their resulting visible decomposition: one primer and five model frames.

### Public evidence and scope

`generate_batch` allocates request-owned output tensors, runs the shared loop, and closes every opened row in `finally`. Only after that cleanup does it apply `output[1:]` and each request's alignment (`offline.py:172-217`). `close_row` removes the host record and releases the codec slot (`engine.py:109-111`; `components/spectrostream_graph.py:141-142`). It does not call `model.reset_streams()`. The visible `received` and `generated` counters map to `frames_received` and `frames_generated` (`engine.py:46-53,180-231`). Row allocation and LIFO release give A row 4 (`config.py:28-35`; `engine.py:39-40,66-85`; `components/spectrostream_graph.py:72-85,129-142`).

**Source background · not drawn:** A's codec buffers, `output_codes`, and `last_logits` also remain stored after close. Acquisition, not close, resets the codec and selected model-input fields (`engine.py:96-107`; `components/spectrostream_graph.py:130-139`; `components/depthformer.py:46-77,295-350,377-384,574-594`). Step 2 draws that distinction.

The public tiny test configuration uses four past frames, giving five window slots; the real configuration uses 50 past frames, giving 51 (`tests/unit_test/magenta_rt3/conftest.py:12-25`; `architecture.py:63-64`). The A trace is a constructed illustration, not the public `test_a_reopened_stream_repeats_exactly` trajectory.

**Not expanded in this deep dive:** B's acquisition reset and both attention masks. Steps 2–5 follow those mechanisms on the same row. No Python test, server, model or GPU was run.

### Next

Step 2 lets B acquire row 4. It separates the fields that acquisition resets or overwrites from the A values that remain physically stored.

Sources on `sglang-omni@7dd20aa233176d1baf64c6abc44c662968c22efa`: `sglang_omni/models/magenta_rt3/config.py:28-35`; `sglang_omni/models/magenta_rt3/offline.py:85-155,172-217`; `sglang_omni/models/magenta_rt3/engine.py:39-40,46-53,66-111,159-231`; `sglang_omni/models/magenta_rt3/components/spectrostream_graph.py:72-85,129-142`; `sglang_omni/models/magenta_rt3/components/depthformer.py:46-77,295-350,377-384,574-594`; `sglang_omni/models/magenta_rt3/architecture.py:63-64`; `tests/unit_test/magenta_rt3/conftest.py:12-25`.

## Step 2 · Acquire resets selected fields

> **In one line:** B acquires row 4 and receives fresh codec, model-input, host and control values, while A's K/V window slots and old output values remain physically stored.

### On the stage

- **Acquire** means take a free row. **Reset** means replace A's inputs with the values B needs. `B.raw` already has three zeroed output frames: `generate_batch` allocates them before `open_row`. B then takes row 4, and `B.raw` stays unchanged. These are output spaces, not generated answers.
- **Codec** turns sound into codes and back; **codes** are sound numbers. During acquisition, its saved sound-work buffers change from A to `0`. Both first flags become `1`, so the codec starts fresh. The `0` values are numeric zero, not placeholders.
- The model-input card changes `frame_index` from 5 to 0 and `previous_tokens` to 0. `audio_codes` and `forced_codes` become `-1`. Here `-1 = MASKED_TOKEN`, meaning no code has been supplied. It is not the attention `valid=0` mask introduced later.
- A new B host record starts with `received 0` and `generated 0`. `configure` writes B's controls. These are a new record and overwritten settings, not A's old record being reused unchanged.
- The orange retained card keeps A0–A4's K/V window slots, A4's output codes, and the scores used to choose codes. Those scores are the model's `last_logits`. The stage contrasts selective reset with physical retention; it does not claim that every saved value was erased.
- The final question asks whether A4's old codes can leak into B's first call.

### Formula · visible reset values

$$F_B=0,\qquad T_B=0,\qquad A_B=-1,\qquad C_B=-1$$

$$Z_{\mathrm{codec}}=0,\qquad I_{\mathrm{encode}}=I_{\mathrm{decode}}=1$$

| Symbol | Meaning | Value on stage | Source |
|---|---|---:|---|
| $F_B$ | B's model `frame_index` | 0 | `reset_streams()` |
| $T_B$ | B's `previous_tokens` start token | 0 | `reset_streams()` |
| $A_B$ | B's initial `audio_codes` | -1 | `MASKED_TOKEN` |
| $C_B$ | B's initial `forced_codes` | -1 | `MASKED_TOKEN` |
| $Z_{\mathrm{codec}}$ | Reused codec buffers | 0 | `SpectroStreamSlots.acquire()` |
| $I$ | Codec first-step flags | 1 | `StreamingState.reset_row()` |

### The numbers on the stage

| Field | Before acquire | After acquire |
|---|---|---|
| Codec buffers | A's saved sound work | 0 |
| Codec first flags | old values | 1 |
| `frame_index` | 5 | 0 |
| `previous_tokens` | A's old tokens | 0 |
| `audio_codes`, `forced_codes` | A's old values | -1 |
| B host counters | no B record | received 0, generated 0 |
| Controls | A's values | B's values |
| B.raw allocation | 3 zeroed output frames before acquire | unchanged after acquire |
| A0–A4 K/V and A4 output values | stored | still stored |

### Worked numbers behind the stage

B has two music frames and one flush. `generate_batch` allocates the resulting three zeroed `B.raw` frames before calling `open_row`. Those input kinds are not drawn on this slide. `configure_streams` also writes `style_embedding`, `conditioning_embedding_sum`, `temperature`, `top_k`, `distance_alpha`, and `sampling_seed`; the stage summarizes them as B's controls rather than drawing each field.

### Public evidence and scope

`open_row` acquires the slot, calls `model.reset_streams()`, creates a fresh `StreamRow`, then calls `configure()` (`engine.py:96-107,114-149`). `SpectroStreamSlots.acquire()` zeroes the slot's encode and decode buffers and sets both first flags to 1 (`components/spectrostream_graph.py:130-139`; `components/spectrostream.py:258-266`). `reset_streams()` writes the four model-input values shown on stage (`components/depthformer.py:377-383`; `architecture.py:72-81`).

The retained card maps **output codes** to `output_codes` and the **scores used to choose codes** to `last_logits`. They and the window/depth K/V allocations can physically remain; the open sequence does not clear all of them (`components/depthformer.py:377-383,540-586`). If configuration fails, `open_row` closes the partially opened row before re-raising (`engine.py:102-106`).

**Not expanded in this deep dive:** the primer and both attention masks. Step 3 explains why the first call does not decode old output values; Steps 4 and 5 explain the masks. No Python test, server, model or GPU was run.

### Next

Step 3 runs B's first call. It shows why that call primes the encoder but skips model generation and codec decode, leaving `B.raw[0]=0` while the model frame stays 0.

Sources on `sglang-omni@7dd20aa233176d1baf64c6abc44c662968c22efa`: `sglang_omni/models/magenta_rt3/engine.py:96-149`; `sglang_omni/models/magenta_rt3/components/spectrostream_graph.py:130-139`; `sglang_omni/models/magenta_rt3/components/spectrostream.py:258-266`; `sglang_omni/models/magenta_rt3/components/depthformer.py:377-441,540-586`; `sglang_omni/models/magenta_rt3/architecture.py:72-81`; `sglang_omni/models/magenta_rt3/offline.py:181-194`.

## Step 3 · The first call primes without generating

> **In one line:** B's first call runs the encoder, skips model generation and codec decode, writes an engine zero, then changes host received to 1 while model `frame_index` stays 0.

### On the stage

- A **primer** is the first warm-up call. B0 is B's first music input. One B row and three reserved rows form `1 + 3 = 4` encode rows.
- The encoder runs and its first encode output codes are `0`. The encode first flag changes `1→0`. This flag is separate from the decode first flag.
- The host's received count is still 0, so the generating filter `received > 0` is false. The stage closes both gates: **MODEL SKIPPED** and **DECODE SKIPPED**. The decode first flag stays 1.
- `B.raw[0] = 0` comes from the engine's initialized output, not from codec decode. A4's old codes stay stored, and nothing decodes them into B's response.
- After the call, host `received` changes `0→1`, while model `frame_index` stays `0→0`. The phone and desktop cards preserve both counters and the decode first flag. The codec's encode output lags its audio input by one frame, so the next call supplies B0's codes to the model. The closing question asks which K/V slot those codes can write.

### Formula · the visible primer gates

$$R_0=0\quad\Rightarrow\quad R_0>0\ \mathrm{is\ false}$$

$$O_0=0\ \mathrm{(engine\ zero)}$$

$$R_1=1,\qquad F_1=0,\qquad I_{encode}:1\rightarrow0,\qquad I_{decode}=1$$

| Symbol | Meaning | Value on stage | Source |
|---|---|---:|---|
| $R_0$ | Host received before this call | 0 | `StreamRow.frames_received` |
| $O_0$ | `B.raw[0]` | 0 | Initialized engine output |
| $R_1$ | Host received after this call | 1 | End of `engine.step()` |
| $F_1$ | Model `frame_index` after this call | 0 | Model step skipped |
| $I_{encode}$ | Encode first flag | $1→0$ | `encode_step()` |
| $I_{decode}$ | Decode first flag | 1 | Decode skipped |

### The numbers on the stage

| Event | Visible substitution | Result |
|---|---|---|
| Encode group | $1\ B+3\ reserved$ | 4 rows |
| Encoder first call | first flag $1→0$ | output codes 0 |
| Generation filter | received $0>0$ is false | model and decode skipped |
| Engine output | no decode | `B.raw[0]=0` |
| Host counter | received $0→1$ | 1 |
| Model counter | `frame_index` $0→0$ | 0 |

### Public evidence and scope

`engine.step()` encodes every supplied row, selects generating rows only when `frames_received > 0`, leaves this group's output at zero when no row generates, and increments the host received count at the end (`engine.py:159-185,201-232`). The model's `frame_index` does not advance because `model.step()` did not run.

`encode_step()` saves `is_first_step`, `encode_embedding_step()` clears the state flag, and the returned codes are masked to zero with the saved flag (`components/spectrostream.py:365,368-388`). Decode has a separate first flag. Its later multiplier is `1 - is_first_step`; this call never reaches it (`components/spectrostream.py:390-425`).

**Not expanded in this deep dive:** the next call's window and depth attention masks. Step 4 derives the window mask; Step 5 follows the depth levels and the first actual decode. No Python test, server, model or GPU was run.

### Next

Step 4 runs B's first model frame at `frame_index=0`. The one-frame encode lag supplies B0's codes, which write K/V window slot 0 before attention. The step derives why A1–A4 remain stored but unreadable.

Sources on `sglang-omni@7dd20aa233176d1baf64c6abc44c662968c22efa`: `sglang_omni/models/magenta_rt3/engine.py:159-232`; `sglang_omni/models/magenta_rt3/components/spectrostream.py:368-425`; `sglang_omni/models/magenta_rt3/components/frame_graph.py:79-100`.

## Step 4 · Write slot 0, then mask the stale slots

> **In one line:** At model frame 0, B0 overwrites K/V window slot 0 before attention; the distance rule makes only slot 0 valid, so A1–A4 remain stored but unreadable.

### On the stage

- A **B0 cell** contains the K/V computed from B's first music input. The model starts at `frame_index=0`, so its write slot is `0 mod 5 = 0`.
- A **mask** blocks a read when `valid=0`; stored and readable are different rows. Orange cells come from A, blue cells come from B, and hatching marks `valid=0`.
- The distance row evaluates `distance=(0−slot) mod 5` and becomes `[0,4,3,2,1]`. Slot 1 demonstrates wraparound: `0−1` wraps to 4.
- B0 then overwrites A0 in physical slot 0 **before attention**. Physical storage becomes `[B0,A1,A2,A3,A4]`. A0 was overwritten; A1–A4 were not cleared.
- The valid row becomes `[1,0,0,0,0]` because `valid=1` only when `distance ≤ frame_index`, and `frame_index=0`. The readable row is therefore `[B0,—,—,—,—]`. A1–A4 remain physically present and hatched, not readable by this attention step.
- The final state keeps distances `[0,4,3,2,1]`, physical storage `[B0,A1,A2,A3,A4]`, valid bits `[1,0,0,0,0]`, and readable storage `[B0,—,—,—,—]`. B0 is written before attention; `frame_index` determines the distance and valid rows independently of that write. The closing question asks how the 12 code levels replace A's old output codes and scores.

### Formula · frame 0 in the five-slot window

$$w=f\bmod W=0\bmod5=0$$

$$d_s=(f-s)\bmod W=(0-s)\bmod5$$

$$v_s=\mathbf{1}[d_s\le f]=\mathbf{1}[d_s\le0]$$

| Slot $s$ | $d_s$ | $v_s$ | Physical after write | Readable |
|---|---:|---:|---|---|
| 0 | 0 | 1 | B0 | B0 |
| 1 | 4 | 0 | A1 | — |
| 2 | 3 | 0 | A2 | — |
| 3 | 2 | 0 | A3 | — |
| 4 | 1 | 0 | A4 | — |

| Symbol | Meaning | Value on stage | Source |
|---|---|---:|---|
| $f$ | Current model frame index | 0 | `reset_streams()` |
| $W$ | Constructed window size | 5 | $4\ past+1\ current$ |
| $w$ | Current K/V write slot | 0 | $f\bmod W$ |
| $d_s$ | Modular distance for slot $s$ | 0,4,3,2,1 | $(f-s)\bmod W$ |
| $v_s$ | Whether attention may read slot $s$ | 1,0,0,0,0 | $d_s\le f$ |

### The numbers on the stage

| Operation | Substitution | Result |
|---|---|---|
| Write slot | $0\bmod5$ | 0 |
| Distances | $(0-[0,1,2,3,4])\bmod5$ | [0,4,3,2,1] |
| Valid bits | $d_s\le0$ | [1,0,0,0,0] |
| Physical storage | B0 replaces A0 | [B0,A1,A2,A3,A4] |
| Readable storage | keep only $v_s=1$ | [B0,—,—,—,—] |

### Public evidence and scope

`depthformer.py` derives `write_slots`, `slot_distances`, and `key_valid` from `frame_index`; the valid rule is `slot_distances <= frame_index` (`components/depthformer.py:443-455`). `TransformerLayer` writes the current K/V into the ring before calling `attend`, which replaces invalid-slot logits with `-inf` (`components/transformer.py:81-112,198-220`).

**Source background · not drawn as one shared cache:** this slot rule applies to encoder self-attention, temporal self-attention, and temporal cross-attention K/V windows. The stage draws one representative ring to explain the shared arithmetic, not one tensor shared by every layer or attention type (`components/depthformer.py:475-535`; `architecture.py:63-64`).

**Not expanded in this deep dive:** the separate lower-triangular depth-codebook mask. Step 5 introduces it with the 12 output-codebook levels; these are code levels, not 12 transformer layers. No Python test, server, model or GPU was run.

### Next

Step 5 follows the 12 output-codebook levels. Each level overwrites its depth K/V slot before reading the valid prefix, then replaces its score row and output code.

Sources on `sglang-omni@7dd20aa233176d1baf64c6abc44c662968c22efa`: `sglang_omni/models/magenta_rt3/components/depthformer.py:443-455,475-535`; `sglang_omni/models/magenta_rt3/components/transformer.py:81-112,198-220`; `sglang_omni/models/magenta_rt3/architecture.py:63-64`.

## Step 5 · Replace each depth level in order

> **In one line:** Each of the 12 code levels writes its depth K/V slot before attention, reads only that frame's valid prefix, then replaces its score row and output code.

### On the stage

- The **depth levels** are 12 code positions, not transformer layers. The drawn row represents one depth layer's cache. Every depth layer applies the same rule in its own cache; the layers do not share this one row.
- Orange cells belong to A and blue cells belong to B. On the depth K/V row, level $\ell$ writes slot $\ell$ before attention. The valid row for that level is 1 through $\ell$ and 0 afterward, so attention reads only levels $0\ldots\ell$.
- The next phase writes $L_\ell$, the new `last_logits` score row used to choose the code. It then chooses $c_\ell$ and writes `output_codes[ℓ]=cℓ`.
- Level 1 supplies a constructed numeric account: depth K/V changes `9→4`, the score row changes `[0.2,0.1]→[2.0,1.0]`, and the output code changes `7→0`. These assignments illustrate replacement; they are not model output.
- The final state keeps level 1's valid row `[1,1,0,0,0,0,0,0,0,0,0,0]`, the full order `write K/V → attend prefix → write scores → choose code`, and all 12 B codes. The step stops after level 11; no decode is drawn.

### Formula · one depth level

$$\mathrm{write\_slot}_\ell=\ell,\qquad v_{\ell,s}=\mathbf{1}[s\le\ell]$$

$$\mathrm{last\_logits}[\ell]=L_\ell\quad\longrightarrow\quad \mathrm{output\_codes}[\ell]=c_\ell$$

| Symbol | Meaning | Value on stage | Source |
|---|---|---:|---|
| $\ell$ | Current output-code level | 0 through 11 | `output_codebooks=12` |
| $s$ | Depth K/V slot being tested | 0 through 11 | Same 12 slots |
| $v_{\ell,s}$ | Whether level $\ell$ may read slot $s$ | 1 for $s\le\ell$, otherwise 0 | `depth_slot_valid[level]` |
| $c_\ell$ | B's output code at level $\ell$ | c0 through c11; constructed c1=0 | Depth loop |
| $L_\ell$ | B's score row used to choose $c_\ell$ | L0 through L11; constructed L1=[2.0,1.0] | `last_logits[:, level]` |

### The numbers on the stage

| Level $\ell$ | Valid slots | Physical depth K/V after its write | Score row and output code |
|---|---|---|---|
| 0 | 0 only | B at 0; A remains at 1–11 | L0 and c0 replace A |
| 1 | 0 and 1 | Constructed value 9→4; A remains at 2–11 | [0.2,0.1]→[2.0,1.0], then code 7→0 |
| 11 | 0 through 11 | B at every level | L11 and c11 complete the replacement |

The constructed level-1 assignments show the input, operation and output on the same row. They do not claim that a model produced these numbers.

### Public evidence and scope

`depth_slot_valid` is constructed with `.tril()` (`components/depthformer.py:239-246`). The depth loop sets `depth_write_slots=level` and uses that mask (`components/depthformer.py:540-554`). `TransformerLayer` writes current K/V before calling `attend`, which masks invalid logits (`components/transformer.py:198-220`). The loop then assigns `last_logits[:, level]`, samples or accepts a forced code, and assigns `output_codes[:, level]` (`components/depthformer.py:574-586`). `architecture.py:70,72` defines six depth layers and 12 output codebooks.

**Source background · not drawn:** Step 2 set `forced_codes=-1`, so this constructed B row samples codes instead of accepting supplied codes.

**Not expanded in this deep dive:** the first codec decode, frame 1's window mask, and the second decode. Step 6 explains the first decode; Step 7 follows the second frame and closes the row. No Python test, server, model or GPU was run.

### Next

Step 6 decodes the 12 new codes. It shows the first-step multiplier forcing `B.raw[1]=0`, then clears the decode first flag for the next decode.

Sources on `sglang-omni@7dd20aa233176d1baf64c6abc44c662968c22efa`: `sglang_omni/models/magenta_rt3/components/depthformer.py:239-246,540-586`; `sglang_omni/models/magenta_rt3/components/transformer.py:198-220`; `sglang_omni/models/magenta_rt3/architecture.py:70,72`.

## Step 6 · The first decode returns zero

> **In one line:** B decodes its 12 new codes into frames $w_1$, multiplies them by `1 - first = 0`, writes `B.raw[1]=0`, then clears the first flag.

### On the stage

- The input is `c0…c11`, the 12 new codes from Step 5. The decode first flag is still 1. Decoding those codes produces frames $w_1$, not A's old output.
- The next card evaluates $w_1(1-\mathrm{first})=w_1\times0=0$. The output is therefore `B.raw[1]=0`: the first decode is silent even though its input codes are new.
- After the decode, the first flag changes `1→0`. Host `received` changes `1→2` and `generated` changes `0→1`; the model's `frame_index` changes `0→1` after its level loop.
- The final question asks which old window cells frame 1 can read.

### Formula · the visible zero multiplier

$$O_1=w_1(1-I_0)=w_1(1-1)=0$$

| Symbol | Meaning | Value on stage | Source |
|---|---|---:|---|
| $w_1$ | Frames decoded from B's 12 new codes | Drawn as w1; samples not measured | `decode_step(c0…c11)` |
| $I_0$ | Decode first flag during this decode | 1 | Step 3 kept it at 1 |
| $O_1$ | `B.raw[1]` | 0 | $w_1(1-I_0)$ |

### The numbers on the stage

The multiplier is $1-I_0=1-1=0$, so every sample in $w_1$ is multiplied by zero. Afterward, $I=0$ for the next decode. The visible counters end at `received=2`, `generated=1`, and `frame_index=1`.

### Public evidence and scope

`decode_step()` multiplies the decoded frames by `1 - state.is_first_step`, stores the overlap, and then clears the flag (`components/spectrostream.py:390-425`). `engine.step()` decodes the model's output codes, increments `frames_generated`, and increments `frames_received` at the end of the call (`engine.py:201-232`). `frame_index` advances after the model's depth loop (`components/depthformer.py:594`). The stage does not assign numeric samples to $w_1$.

**Not expanded in this deep dive:** frame 1's window mask and the second decode. Step 7 follows those mechanisms and the final row close. No Python test, server, model or GPU was run.

### Next

Step 7 runs model frame 1, overwrites window slot 1, reads B0 and B1, decodes with the cleared first flag, and preserves B's request-owned output after close.

Sources on `sglang-omni@7dd20aa233176d1baf64c6abc44c662968c22efa`: `sglang_omni/models/magenta_rt3/components/spectrostream.py:390-425`; `sglang_omni/models/magenta_rt3/components/depthformer.py:594`; `sglang_omni/models/magenta_rt3/engine.py:201-232`.

## Step 7 · Finish frame 1 and keep B's output

> **In one line:** Frame 1 overwrites window slot 1 and reads only B0 and B1; the second decode is not forced to zero, and B's request-owned output survives the row close.

### On the stage

- Frame 1 computes `write slot = 1 mod 5 = 1` and distances `[1,0,4,3,2]`. B1 overwrites A1 before attention. Physical storage becomes `[B0,B1,A2,A3,A4]`.
- The valid rule `distance ≤ frame_index` gives `[1,1,0,0,0]`. Attention reads B0 and B1, while A2–A4 remain stored but masked. The 12 depth levels repeat Step 5 and produce frame 1's new codes and score rows; `frame_index` becomes 2.
- The decode first flag is now 0, so the second decode evaluates $w_2(1-0)=w_2$. It writes `B.raw[2]=w2`, with no first-step zero multiplier. The counters end at `received=3`, `generated=2`, and `frame_index=2`.
- `finally` closes row 4 and removes B's host record. The output card reads `B.raw: 3 frames → drop frame 0 (primer) → B.raw[1:] = 2`. The following line sends two request-owned frames through B's alignment to the caller's response.

### Formula · frame 1, second decode and output

$$d_s=(1-s)\bmod5,\qquad v_s=\mathbf{1}[d_s\le1]$$

$$O_2=w_2(1-I_1)=w_2(1-0)=w_2$$

$$N_{\mathrm{stream}}=N_{\mathrm{raw}}-N_{\mathrm{primer}}=3-1=2$$

| Symbol | Meaning | Value on stage | Source |
|---|---|---:|---|
| $s$ | Window slot | 0 through 4 | Constructed five-slot window |
| $d_s$ | Distance at frame 1 | [1,0,4,3,2] | $(1-s)\bmod5$ |
| $v_s$ | Whether attention may read slot $s$ | [1,1,0,0,0] | $d_s\le1$ |
| $w_2$ | Frames from B's second decode | Drawn as w2; samples not measured | `decode_step()` |
| $I_1$ | Decode first flag during the second decode | 0 | Cleared in Step 6 |
| $O_2$ | `B.raw[2]` | $w_2$ | $w_2(1-I_1)$ |
| $N_{\mathrm{raw}}$ | B's allocated raw frames | 3 | Visible `B.raw: 3 frames` |
| $N_{\mathrm{primer}}$ | Primer frame dropped by slicing | 1 | Visible `drop frame 0 (primer)` |
| $N_{\mathrm{stream}}$ | Frames passed to B's alignment | 2 | $N_{\mathrm{raw}}-N_{\mathrm{primer}}$ |

### The numbers on the stage

| Slot $s$ | $d_s$ | $v_s$ | Physical after write | Readable |
|---|---:|---:|---|---|
| 0 | 1 | 1 | B0 | B0 |
| 1 | 0 | 1 | B1 | B1 |
| 2 | 4 | 0 | A2 | — |
| 3 | 3 | 0 | A3 | — |
| 4 | 2 | 0 | A4 | — |

The second decode multiplies $w_2$ by 1. The visible `3 raw frames → drop frame 0 (primer) → B.raw[1:] = 2` account supplies two request-owned frames to B's alignment, which then produces the caller's response.

### Public evidence and scope

The same `write_slots`, `slot_distances`, and `key_valid` formulas from Step 4 now use `frame_index=1` (`components/depthformer.py:443-455`; `components/transformer.py:198-220`). The model increments `frame_index` after the depth loop (`components/depthformer.py:594`). The second decode uses the cleared flag from Step 6 (`components/spectrostream.py:390-425`). `generate_batch` closes opened rows in `finally`, then applies `output[1:]` and the request's alignment (`offline.py:172-217`). B's three allocated frames become two frames after the primer is dropped.

**Not expanded in this deep dive:** numeric codes, logits and waveform samples, which were not measured. The chapter does not claim secure erasure of A's physical values; it shows the resets, overwrites and masks that keep them out of B's output. No Python test, server, model or GPU was run.

### Next

The chapter is complete. B's two frames next pass through the alignment shown in Ch. 23 Step 2. Ch. 23 Step 4 packages the aligned frames into a music file. Close frees the row, acquire resets inputs, current writes replace old cells, masks block stale cells, and each request keeps its own output.

Sources on `sglang-omni@7dd20aa233176d1baf64c6abc44c662968c22efa`: `sglang_omni/models/magenta_rt3/components/depthformer.py:443-455,594`; `sglang_omni/models/magenta_rt3/components/transformer.py:198-220`; `sglang_omni/models/magenta_rt3/components/spectrostream.py:390-425`; `sglang_omni/models/magenta_rt3/engine.py:109-111,201-232`; `sglang_omni/models/magenta_rt3/offline.py:172-217`.
