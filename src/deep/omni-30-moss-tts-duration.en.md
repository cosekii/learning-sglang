## Step 1 · Three controls with different jobs

> **In one line:** `R` stopped at 23 frames because the model chose stop, not because a duration hint or the 4,096-frame cap required 23.

### On the stage

- **Request `R`** is the same constructed request from Ch. 29 Step 3. It has no duration field. The animation first emits 23 continue rows, then shows `audio_end=151670`. As in Ch. 29, the stop row is discarded and adds zero output frames. The sampled stop token still occupies one scheduler position.
- A **duration hint** is a requested codec-frame count that guides the model without forcing that count. `R` did not supply one.
- **Model stop** means the model samples `audio_end`. The **hard cap** is `max_new_tokens`, the scheduler-position budget. One Local AR step uses at most one position, and a sampled stop token also uses one. The public default is 4,096 positions.
- The cap card remains unopened at 23. The displayed `4096−(23+1)=4072` counts unused cap positions, not unused audio time. The final question asks how a duration hint reaches the model.

### Formula

$$N_R=23,\qquad N_{\mathrm{stop\ output}}=0,\qquad N_{\mathrm{stop\ cap}}=1$$

$$C=4096,\qquad C-(N_R+N_{\mathrm{stop\ cap}})=4096-(23+1)=4072$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $N_R$ | Emitted frames for constructed `R` | 23 | Ch. 29 Step 3 |
| $N_{\mathrm{stop\ output}}$ | Audio frames added by `audio_end` | 0 | Ch. 29 Step 3 |
| $N_{\mathrm{stop\ cap}}$ | Scheduler positions used by `audio_end` | 1 | `finished_len=matched_pos+1` |
| $C$ | Default `max_new_tokens` cap | 4,096 positions | Public generation parameters |
| $C-(N_R+N_{\mathrm{stop\ cap}})$ | Cap positions left when `R` stops | 4,072 positions | $4096-(23+1)$ |

### The numbers on the stage

| Object | Arithmetic | Result |
|---|---|---:|
| `R` before stop | 23 continue rows | 23 output frames |
| `R` stop row | One `audio_end`, discarded | 0 more audio frames |
| The same stop token | One scheduler position | 1 cap position used |
| Default cap | Public default | 4,096 positions |
| Unused cap positions | $4096-(23+1)$ | 4,072 positions |

### Source background · not drawn

The documentation says a small fraction of utterances can loop until `max_new_tokens`. That possibility motivates the cap, but this chapter does not assign a frequency to it. SGLang records a matched stop at `finished_len=matched_pos+1` and checks the length cap against `len(output_ids)`, so the stop token consumes one cap position even though the MOSS runner discards its row from audio output. A frame count is not yet converted into seconds on this slide, so no exact audio duration is inferred.

### Next

Step 2 sends a separate constructed request through `resolve_token_count`, then passes its text and `tokens` field to the processor.

Sources: `docs/cookbook/moss_tts_local.md:189-215,249-265,333-340`; `sglang_omni/models/moss_tts_local/request_builders.py:195-223,411-430`; `sglang/python/sglang/srt/managers/schedule_batch.py:1306-1310,1466-1492` at SGLang v1.0.0; Ch. 29 Step 3. Pinned to `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`.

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
- Both horizontal bars use the same 0–62 frame scale. The vertical marker at 50 is the duration hint, not a wall that generation must cross or reach. Phones define `Δ=output−hint`, abbreviate `frames` as `f`, and keep the signed deltas beside the final counts.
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

## Step 4 · The hard cap ends a runaway

> **In one line:** `U` never samples `audio_end`, so `max_new_tokens=30` stops it after 30 emitted frames and before frame 31.

### On the stage

- **`U`** is a new constructed request with `tokens=50` and `max_new_tokens=30`. The 50 remains a hint; the 30 is the hard cap.
- The frame cells fill from 1 to 29 and then 30. At 30, the run still has no `audio_end`; in the next phase, the cap prevents frame 31 from running.
- The event order matters: first 30 continue rows exist, then the cap ends generation. The result is `completion_tokens=30`, not 31 and not the hinted 50.
- The final recap keeps the empty `audio_end` slot and the full 30-cell row visible. The cap is a maximum, not a target the model must reach.

### Formula

$$C_U=30,\qquad N_U=C_U=30,\qquad N_{\mathrm{next}}=31\ \text{does not run}$$

$$\mathrm{audio\_end}=\mathrm{not\ sampled},\qquad \mathrm{completion\_tokens}=30$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $C_U$ | Hard cap for constructed `U` | 30 frames | Constructed `max_new_tokens` |
| $N_U$ | Emitted continue rows | 30 frames | $N_U=C_U$ |
| $N_{\mathrm{next}}$ | First forbidden next frame | 31; does not run | Hard-cap rule |
| $H$ | Duration hint, unchanged | 50 frames | Step 2 |

### The numbers on the stage

| Object | Arithmetic or state | Result |
|---|---|---:|
| Frame counter | $1\rightarrow29\rightarrow30$ | 30 output frames |
| Model stop | No `audio_end` sampled | Not the ending cause |
| Next frame | $30+1=31$ | Does not run |
| Hint versus output | Hint 50, cap 30 | 30 emitted frames |

### Source background · not drawn

`build_sglang_moss_tts_local_request` passes `max_new_tokens` into `SamplingParams` and separately registers `audio_end` as a stop token. The public guide also warns that rare runaway utterances can reach `max_new_tokens`. This step uses a small constructed cap to make that ending visible; it does not claim that 30 is a recommended setting or a measured runaway length.

### Next

Step 5 checks the public default cap and the separate streaming validation boundary at 22,500 frames.

Sources: `docs/cookbook/moss_tts_local.md:249-265,333-340`; `sglang_omni/models/moss_tts_local/request_builders.py:411-430`. Pinned to `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`.

## Step 5 · Default and streaming cap boundaries

> **In one line:** The default cap is 4,096 frames; streaming accepts 22,500 and rejects 22,501 before generation.

### On the stage

- With no explicit `max_new_tokens`, the parser supplies **4,096 frames**. The guide defines this as the maximum generated frames and requires an explicit value to be positive.
- The nominal conversion uses 12.5 codec frames per second: `4096÷12.5=327.68` seconds, about 5 minutes 28 seconds. Phones write the same approximation as `5m28s`. This is a frame-count conversion, not a measured clip duration, generation latency or playback time.
- Streaming reserves **1,800 seconds of position-table space**. At the same codec rate, `1800×12.5=22500` frames, and `1800÷60=30` minutes. RoPE is the position addressing used by the streaming codec; the stage calls this the position table rather than expanding its mathematics.
- The three validation cards reproduce the public test expectations: `stream=true` accepts 22,500 and rejects 22,501 with `ValueError`; `stream=false` accepts 22,501. Validation happens before any frame is generated.
- The chapter recap keeps `R=23`, `D-A=37`, `D-B=62` and `U=30` beside the rule map: the hint guides, model stop chooses, and the hard cap limits.

### Formula

$$C_{\mathrm{default}}=4096,\qquad T_{\mathrm{nominal}}=\frac{4096}{12.5}=327.68\ \mathrm{s}\approx5\ \mathrm{min}\ 28\ \mathrm{s}$$

$$C_{\mathrm{stream}}=\left\lfloor1800\times12.5\right\rfloor=22500,\qquad 1800\div60=30\ \mathrm{min}$$

$$\operatorname{validate}(22500,\mathrm{stream=true})=\mathrm{accept}$$

$$\operatorname{validate}(22501,\mathrm{stream=true})=\mathrm{ValueError},\qquad \operatorname{validate}(22501,\mathrm{stream=false})=\mathrm{accept}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $C_{\mathrm{default}}$ | Default generation cap | 4,096 frames | Public default and test |
| $T_{\mathrm{nominal}}$ | Default cap divided by codec rate | 327.68 s | $4096÷12.5$ |
| $C_{\mathrm{stream}}$ | Streaming position-table cap | 22,500 frames | $1800×12.5$ |
| $\mathrm{stream}$ | Whether streaming validation applies | true or false | Public test matrix |

### The numbers on the stage

| Object | Arithmetic | Result |
|---|---|---:|
| Default cap | Omitted `max_new_tokens` | 4,096 frames |
| Default nominal frame time | $4096÷12.5$ | 327.68 s, about 5 min 28 s |
| Streaming position table | $1800×12.5$ | 22,500 frames, 30 min |
| Streaming upper edge | `stream=true`, 22,500 | Accepted by public test |
| Streaming overflow | `stream=true`, 22,501 | `ValueError` |
| Non-streaming comparison | `stream=false`, 22,501 | Accepted by public test |

### Source background · not drawn

The streaming limit comes from the fixed RoPE duration budget, with at most one audio frame per Local AR step. The public Python tests establish these parser outcomes, but this chapter did not run them. No GPU, model, audio stream or 30-minute session was run. The frame-rate conversion also does not make duration control exact: Step 3's hint remains a hint.

### Next

Chapter 31 follows these frames across stream boundaries: independent request schedules, slot batches, short tails, final drains and per-request PCM identity.

Sources: `sglang_omni/models/moss_tts_local/request_builders.py:51-56,195-223`; `sglang_omni/models/moss_tts/audio_tokenizer.py:63-66`; `tests/unit_test/moss_tts_local/test_pipeline.py:1082-1107`; `docs/cookbook/moss_tts_local.md:249-265`. Pinned to `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`.
