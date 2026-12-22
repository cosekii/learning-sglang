## Step 1 · Three controls with different jobs

> **In one line:** `R` stopped at 23 frames because the model chose stop, not because a duration hint or the 4,096-frame cap required 23.

### On the stage

- **Request `R`** is the same constructed request from Ch. 29 Step 3. It has no duration field. The animation first emits 23 continue rows, then shows `audio_end=151670`. As in Ch. 29, the stop row is discarded and adds zero output frames.
- A **duration hint** is a requested codec-frame count that guides the model without forcing that count. `R` did not supply one.
- **Model stop** means the model samples `audio_end`. The **hard cap** is `max_new_tokens`, the largest number of frames the scheduler permits. The public default is 4,096 frames.
- The cap card remains unopened at 23. The displayed `4096−23=4073` counts unused cap positions, not unused audio time. The final question asks how a duration hint reaches the model.

### Formula

$$N_R=23,\qquad N_{\mathrm{stop\ row}}=0$$

$$C=4096,\qquad C-N_R=4096-23=4073$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $N_R$ | Emitted frames for constructed `R` | 23 | Ch. 29 Step 3 |
| $N_{\mathrm{stop\ row}}$ | Output frames added by `audio_end` | 0 | Ch. 29 Step 3 |
| $C$ | Default `max_new_tokens` cap | 4,096 frames | Public generation parameters |
| $C-N_R$ | Cap positions left when `R` stops | 4,073 frames | $4096-23$ |

### The numbers on the stage

| Object | Arithmetic | Result |
|---|---|---:|
| `R` before stop | 23 continue rows | 23 output frames |
| `R` stop row | One `audio_end`, discarded | 0 more frames |
| Default cap | Public default | 4,096 frames |
| Unused cap positions | $4096-23$ | 4,073 frames |

### Source background · not drawn

The documentation says a small fraction of utterances can loop until `max_new_tokens`. That possibility motivates the cap, but this chapter does not assign a frequency to it. A frame count is not yet converted into seconds on this slide, so no exact audio duration is inferred.

### Next

Step 2 sends a separate constructed request through `resolve_token_count`, then passes its text and `tokens` field to the processor.

Sources: `docs/cookbook/moss_tts_local.md:189-215,249-265,333-340`; `sglang_omni/models/moss_tts_local/request_builders.py:195-223,411-430`; Ch. 29 Step 3. Pinned to `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`.

## Step 2 · Two request spellings reach `tokens`

> **In one line:** The inline prefix is removed from the text, while either request spelling supplies `tokens=50` to the processor.

### On the stage

- **Request `D`** uses the public test input `${token:50} hello world`. The prefix is the duration marker; the remaining text is what the model synthesizes.
- `resolve_token_count` first returns `text="hello world"` and `token_count=50`. `build_processor_message` then calls `build_user_message(text="hello world", tokens=50, …)`. The processor message is the handoff into prompt construction, not a generated audio result.
- **Request `P`** is independent. It supplies plain `hello world` plus `params.token_count=50`, so it reaches the same `text` and `tokens` fields without an inline prefix.
- The final validation row shows that zero raises `ValueError`. An omitted count becomes `token_count=None`, which leaves the duration choice to the model. These are input-validation outcomes, not generation outcomes.

### Formula

$$\operatorname{resolve}(\mathtt{\$\{token:50\}\ hello\ world})=(\mathtt{hello\ world},50)$$

$$\operatorname{message}(D)=(\mathrm{text}=\mathtt{hello\ world},\ \mathrm{tokens}=50)$$

$$\operatorname{message}(P)=(\mathrm{text}=\mathtt{hello\ world},\ \mathrm{tokens}=50)$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $D$ | Inline-prefix constructed request | `${token:50} hello world` | Public test fixture |
| $P$ | Explicit-parameter constructed request | `params.token_count=50` | Public parameter contract |
| $\mathrm{tokens}$ | Processor duration field | 50 codec frames | `build_processor_message` |

### The numbers on the stage

| Object | Input | Output |
|---|---|---|
| `D` text | `${token:50} hello world` | `hello world` |
| `D` duration | Prefix `50` | `token_count=50`, then `tokens=50` |
| `P` duration | `params.token_count=50` | `token_count=50`, then `tokens=50` |
| Invalid duration | `0` | `ValueError` |
| Omitted duration | No field or prefix | `None`; model chooses |

### Source background · not drawn

The parser accepts `token_count`, `duration_tokens` and `tokens`. It checks `tts_params` before `params`, and an explicit field returns before the inline-prefix branch. The examples deliberately do not combine those forms, so the stage does not imply precedence or stripping behavior for a mixed request. Other markup such as `[pause Xs]` remains in the text. A malformed `${token:` prefix also raises an error.

### Next

Step 3 gives two independent constructed runs the same `tokens=50` and lets the model stop at different frame counts.

Sources: `docs/cookbook/moss_tts_local.md:189-215,249-260`; `sglang_omni/models/moss_tts/request_builders.py:279-324`; `sglang_omni/models/moss_tts_local/request_builders.py:158-192,286-324`; `tests/unit_test/moss_tts_local/test_pipeline.py:1121-1137`. Pinned to `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`.

## Step 3 · The hint does not set the finish line

> **In one line:** Two independent runs read `tokens=50`, but model stop ends one at 37 frames and the other at 62.

### On the stage

- **`D-A` and `D-B`** are separate constructed runs, not two measurements of one real response. Both receive the same processor field `tokens=50`.
- Both horizontal bars use the same 0–62 frame scale. The vertical marker at 50 is the duration hint, not a wall that generation must cross or reach. Phones abbreviate `frames` as `f` and keep the signed deltas beside the final counts.
- `D-A` grows to 37, samples `audio_end`, and keeps 37 output frames. Its signed difference is `37−50=−13`.
- `D-B` passes 50 and grows to 62 before its own `audio_end`. It keeps 62 frames, with `62−50=+12`.
- The final comparison leaves both bars visible. The hint guides the model; it never becomes an equality check on this stage.

### Formula

$$N_{D-A}=37,\qquad N_{D-B}=62,\qquad H=50$$

$$\Delta_A=N_{D-A}-H=37-50=-13$$

$$\Delta_B=N_{D-B}-H=62-50=+12$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $H$ | Duration hint in codec frames | 50 | Step 2 |
| $N_{D-A}$ | Output frames in constructed run A | 37 | Constructed teaching example |
| $N_{D-B}$ | Output frames in constructed run B | 62 | Constructed teaching example |
| $\Delta_A,\Delta_B$ | Output minus hint | −13, +12 | Derived on the stage |

### The numbers on the stage

| Object | Arithmetic | Result |
|---|---|---:|
| Shared duration hint | Step 2 processor field | 50 frames |
| `D-A` | $37-50$ | −13 frames |
| `D-B` | $62-50$ | +12 frames |
| Stop row in each run | `audio_end` discarded | +0 frames |

### Source background · not drawn

The public guide states that duration is a hint and is not an exact clip duration. The AR request builder gives the scheduler `audio_end` as a stop token and `max_new_tokens` as the cap; `token_count` has already gone into the processor message. These two runs illustrate that contract. They do not establish a distribution, probability or expected error around 50.

### Next

Step 4 removes model stop from a new constructed run and lets `max_new_tokens=30` end it instead.

Sources: `docs/cookbook/moss_tts_local.md:189-215,333-340`; `sglang_omni/models/moss_tts_local/request_builders.py:286-303,411-430`; Ch. 29 Step 3. Pinned to `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`.
