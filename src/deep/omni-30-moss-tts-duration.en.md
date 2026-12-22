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
