## Step 1 · One complete frame needs 32 delayed rows

> **In one line:** The first complete time frame needs one delayed row from each of the 32 codebooks, ending at row 31.

### On the stage

- Ch. 32 Step 1 defines a **codebook** as an audio-choice table. A **time frame** contains one code from every codebook at the same time. A **delayed row** is one row of the staggered input layout, not a complete time frame.
- The real-model panel receives delayed rows in order. The counter changes from 0 to 1, then 31, then 32. Representative cells show that codebook `c` contributes to frame zero only at delayed row `c`. Row 31 supplies the last missing cell.
- Blue marks rows that have arrived. Orange marks the complete frame. The two-codebook miniature uses the same diagonal rule and completes after two rows. On phones, the representative cells collapse into `r0 → r1 → … → r31`, while the counter and complete-frame result remain visible.

### Formula

$$F_t[c]=D_{t+c,c},\qquad c=0,\ldots,N-1$$

$$F_0[31]=D_{31,31}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $D_{r,c}$ | Cell in delayed row $r$, codebook $c$ | Rows 0 through 31 | Ch. 32 Step 5's delayed output |
| $F_t[c]$ | Codebook $c$'s code in time frame $t$ | $t=0$ | `split_moss_audio_segments` index rule |
| $c$ | Zero-based codebook index | 0 through 31 | Real model's 32 codebooks |
| $N$ | Number of codebooks | 32 real, 2 miniature | Cookbook and teaching fixture |

### The numbers on the stage

| Case | Needed diagonal cells | Last delayed row | Result |
|---|---|---:|---|
| Real model | $32$ | $31$ | Frame zero is complete after 32 rows |
| Row 1 only | $1$ of $32$ | $31$ still missing | Frame zero is incomplete |
| Rows 0 through 30 | $31$ of $32$ | $31$ still missing | Frame zero is incomplete |
| Two-codebook miniature | $2$ | $1$ | Frame zero is complete after two rows |

### Source background · not drawn

The offline helper makes a strided diagonal view, and the streaming scheduler forms the same frame after its delay window contains `N` rows. Both implement $F_t[c]=D_{t+c,c}$. This chapter uses the miniature only to make each cell visible; it does not replace the real model's 32-codebook layout. Ch. 28 Step 6 showed the same general reverse-delay index transform for Higgs, whose special markers and streaming schedule are different.

### Next

Step 2 names the control tokens and the three-field Delay record that decide which delayed rows the runner writes.

Sources: `sglang_omni/models/moss_tts/delay_pattern.py:38-51`; `sglang_omni/models/moss_tts/streaming_vocoder.py:244-259`; `docs/cookbook/moss_tts.md:3-16`; Ch. 28 Step 6; Ch. 32 Steps 1 and 5. Pinned to `sglang-omni@b9a4ef4367e8d896cea10eed74acccd4f7afa485`.

## Step 2 · Three control tokens update one Delay record

> **In one line:** `gen_slot` continues audio, `delay_slot` starts its tail, and `audio_end` closes it while `delay_state` tracks the counters.

### On the stage

- The constructed continuation starts inside an audio segment with `delay_state=[a=1,d=∞,active=1]`. The record stores `a`, the number of audio positions written; `d`, the tail countdown; and `active`, whether the runner is writing audio. Infinity means that no tail is active.
- `G` abbreviates `gen_slot`, which continues audio and produces example row `[G,2,P]`. `D` abbreviates `delay_slot`, which starts the delayed tail and produces `[D,3,4]`. `E` abbreviates `audio_end`, which closes the segment and produces `[E,P,P]`.
- `P=99` is the miniature's `audio_pad_code`, not a valid sound code. Each example row appears with its token. When the final example closes the segment, the visible record changes to `[a=0,d=∞,active=0]`.
- The last rule says that `d=N` forces `audio_end`. The phone layout uses the same names, fields and example rows in shorter cards. It shortens the record gloss to `3 fields` and the continuation label to `CONTINUATION · INSIDE AUDIO`.

### Formula

$$S=(a,d,\mathrm{active})$$

$$S_{\mathrm{start}}=(1,\infty,1),\qquad S_{\mathrm{closed}}=(0,\infty,0)$$

$$d=N\quad\Longrightarrow\quad \mathrm{next\ text}=E$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $S$ | `delay_state`, the runner's three-field record | Start and closed values above | `model_runner.py` |
| $a$ | Audio positions written | 1 before closing, 0 after `audio_end` | Constructed continuation |
| $d$ | Tail countdown, or $\infty$ when inactive | $\infty$ in this map | Delay update rule |
| $\mathrm{active}$ | Whether the runner is writing audio | 1, then 0 | `is_audio` state |
| $N$ | Number of audio codebooks | 2 in the next step's miniature | Step 1 |
| $G,D,E$ | `gen_slot`, `delay_slot`, `audio_end` | Three example rows | Control-token map |

### The numbers on the stage

| Token | Example row | Meaning |
|---|---|---|
| `G` | `[G,2,P]` | Continue audio; codebook zero has code 2, codebook one waits with pad |
| `D` | `[D,3,4]` | Start the delayed tail; both codebooks have codes |
| `E` | `[E,P,P]` | Close audio; no sound code is emitted |
| Closing record | `[a=0,d=∞,active=0]` | Reset the audio length, clear the countdown and leave audio mode |

### Source background · not drawn

The production names are `audio_assistant_gen_slot_token_id`, `audio_assistant_delay_slot_token_id` and `audio_end_token_id`. While audio is active, the text path admits only the gen and delay slots. A delay slot changes an inactive infinite countdown to zero and then increments it. When the countdown exceeds `N`, it returns to infinity. At exactly `d=N`, the runner forces `audio_end`, clears audio activity and resets `a` to zero. The public tests separately check a gen row with `[2,pad]` and the forced `audio_end` at `N=2`; the three rows on this slide are a new constructed map, not a recorded test trajectory.

### Next

Step 3 applies these rules in order to one two-codebook continuation. The persistent record changes after every call, and the emitted rows remain on screen for the inverse-delay step.

Sources: `sglang_omni/models/moss_tts/model_runner.py:656-679,747-755,821-906`; `sglang_omni/models/moss_tts/payload_types.py:39-53`; `tests/unit_test/moss_tts/test_pipeline.py:1241-1308,1311-1365`. Pinned to `sglang-omni@b9a4ef4367e8d896cea10eed74acccd4f7afa485`.
