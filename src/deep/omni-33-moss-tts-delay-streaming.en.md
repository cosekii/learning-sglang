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
