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

## Step 3 · Two codebooks need one delayed tail row

> **In one line:** G writes the first code, the first D starts the countdown, one forced D finishes the tail, and E closes audio.

### On the stage

- The constructed continuation starts at `[a=1,d=∞,active=1]` with `N=2`. Four output rows appear in order and remain visible. The current record changes on the same calls, with `a`, `d` and `active` shown beside the rows.
- Call 1 writes `[G,2,P]` and changes `a` from 1 to 2. Codebook zero has code 2; codebook one still has pad.
- Call 2 writes `[D,3,4]` and changes `a` from 2 to 3. The first D sets `d=0` and then increments it to the visible `d=1`. Both codebooks now carry a code.
- Because `1<2`, call 3 forces D and writes `[D,P,5]`. Codebook zero returns to pad while codebook one receives 5. The record reaches `a=4,d=2,active=1`.
- Because `d=2=N`, call 4 forces E and writes `[E,P,P]`. The record closes at `a=0,d=∞,active=0`. E carries control only, not a sound frame. The last question asks how the three audio rows restore two time frames.

### Formula

$$d_{\mathrm{first\ D}}: \infty\rightarrow0\rightarrow1$$

$$1<N=2\Rightarrow D,\qquad d=2=N\Rightarrow E$$

$$a:1\xrightarrow{G}2\xrightarrow{D}3\xrightarrow{D}4\xrightarrow{E}0$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $N$ | Audio codebooks | 2 | Miniature from Step 1 |
| $a$ | Audio positions written | $1→2→3→4→0$ | Delay update rule |
| $d$ | Tail countdown | $\infty→1→2→\infty$ | First-D and increment rules |
| $G,D,E$ | Continue, delay and end controls | Four calls above | Step 2's token map |

### The numbers on the stage

| Call | Output row | State after the call | Why that control appears |
|---|---|---|---|
| 1 | `[G,2,P]` | `a=2,d=∞,active=1` | G continues the constructed audio continuation |
| 2 | `[D,3,4]` | `a=3,d=1,active=1` | The first D starts at zero, then increments to one |
| 3 | `[D,P,5]` | `a=4,d=2,active=1` | `d=1<N=2`, so D is forced |
| 4 | `[E,P,P]` | `a=0,d=∞,active=0` | `d=2=N`, so E is forced and the record resets |

### Source background · not drawn

The audio sampling mask uses `a` to decide which codebooks are already active and `d` to decide which later codebooks still wait. The emitted numeric cells are constructed from those masks; the public tests do not record this exact four-call sequence. With the real 32 codebooks, the same countdown reaches 32 before `audio_end`. The following handoff removes the E control row and keeps only the three audio-code rows.

### Next

Step 4 reads the three delayed rows on diagonals. It restores `[2,4]` and `[3,5]`, then hands those two frames to the streaming scheduler.

Sources: `sglang_omni/models/moss_tts/model_runner.py:747-755,766-906`; `tests/unit_test/moss_tts/test_pipeline.py:1241-1308,1311-1365`; `sglang_omni/models/moss_tts/request_builders.py:616-658`. Pinned to `sglang-omni@b9a4ef4367e8d896cea10eed74acccd4f7afa485`.

## Step 4 · Diagonal reads restore two time frames

> **In one line:** The handoff drops E, then the three remaining delayed rows restore `[2,4]` and `[3,5]`.

### On the stage

- The payload contains only Step 3's first three audio-code rows. The E control row is excluded. Each grid cell names its delayed row and codebook, with `P` abbreviating pad 99.
- The first blue diagonal reads `r0c0=2` and `r1c1=4`, producing orange frame zero `[2,4]`. The second reads `r1c0=3` and `r2c1=5`, producing frame one `[3,5]`. Other cells fade while one diagonal is being read.
- The count appears after both frames: `T=L−(N−1)=3−(2−1)=2`. The scheduler's pending list is `[[2,4],[3,5]]`. On phones, the two source formulas share one line above the restored frames and the cross-chapter gloss is shortened to `Ch. 28 Step 6`; no fields or values change.

### Formula

$$T=L-(N-1)=3-(2-1)=2$$

$$F_t[c]=D_{t+c,c}$$

$$F_0=[D_{0,0},D_{1,1}]=[2,4],\qquad F_1=[D_{1,0},D_{2,1}]=[3,5]$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $L$ | Delayed rows after dropping E | 3 | Step 3's handoff |
| $N$ | Codebooks per frame | 2 | Miniature |
| $T$ | Restored candidate time rows | 2 | $L-(N-1)$ |
| $D_{r,c}$ | Delayed cell at row $r$, codebook $c$ | Grid values above | Step 3 |
| $F_t[c]$ | Restored code at time $t$, codebook $c$ | `[2,4]` and `[3,5]` | Reverse-delay rule |

### The numbers on the stage

| Restored frame | First code | Second code | Output |
|---|---|---|---|
| $F_0$ | $D_{0,0}=2$ | $D_{1,1}=4$ | `[2,4]` |
| $F_1$ | $D_{1,0}=3$ | $D_{2,1}=5$ | `[3,5]` |
| Count | $L=3,N=2$ | $3-(2-1)$ | Two pending frames |

### Source background · not drawn

`resolve_audio_payload_bounds` starts at the first gen slot when no audio-start row exists and ends before `audio_end`. `split_moss_audio_segments` then uses the same diagonal view and keeps only rows whose codes are all in `0…audio_pad_code−1`. All-pad rows close or separate segments. A short input with $L-(N-1)\leq0$, an empty matrix or no valid row returns no segment; a non-matrix input raises `ValueError`. The public tests cover ordinary reversal, pad-separated runs, a short delay window and non-matrix rejection.

### Next

Step 5 feeds the three delayed rows to the streaming scheduler one at a time. Two restored frames reach the teaching threshold and decode before the stream's done event.

Sources: `sglang_omni/models/moss_tts/request_builders.py:616-658,920-962`; `sglang_omni/models/moss_tts/delay_pattern.py:10-80`; `tests/unit_test/moss_tts/test_delay_pattern.py:23-52,89-98`; Ch. 28 Step 6. Pinned to `sglang-omni@b9a4ef4367e8d896cea10eed74acccd4f7afa485`.

## Step 5 · Two restored frames decode before done

> **In one line:** Delayed row two completes the second frame, reaches threshold two and emits eight fake samples while `done=false`.

### On the stage

- `delay_window` holds recent delayed rows for the next diagonal read. `pending` holds restored frames waiting for decode. The teaching threshold is two frames, and the public fake codec emits four samples per frame. A slot's **offset** counts frames already decoded in that slot. Phone glosses abbreviate these definitions without changing the records.
- At `r0=[2,P]`, the window has fewer than two rows, so no frame is restored and pending stays zero. At `r1=[3,4]`, two rows restore `f0=[2,4]`, so pending becomes one. At `r2=[P,5]`, the next two-row window restores `f1=[3,5]`, so pending becomes two.
- Pending two reaches the threshold. The decode consumes both frames, changes the slot offset from 0 to 2 and produces eight samples. The output values are `6` four times and `1008` four times. The outbox emits them before any done event. The final record has `pending=0`, `slot offset=2` and `done=false`.

### Formula

$$v_t=\operatorname{sum}(F_t)+1000(\mathrm{offset}+t),\qquad t=0,1$$

$$\mathrm{samples}=2\times4=8$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $F_t$ | Restored frame $t$ | `[2,4]`, `[3,5]` | Step 4 |
| $v_t$ | Fake sample value for frame $t$ | 6, 1008 | Public fake codec rule |
| $\mathrm{offset}$ | Frames already decoded in this slot | 0 before this call, 2 after | Constructed initial state |
| $1000$ | Fake codec's per-frame offset contribution | 1000 | Public test fixture |
| $t$ | Frame index inside the current segment | 0, 1 | Step 4 |

### The numbers on the stage

| Frame | Sum of codes | Offset contribution | Fake value | Repetitions |
|---|---:|---:|---:|---:|
| `[2,4]` | $2+4=6$ | $1000(0+0)=0$ | 6 | 4 |
| `[3,5]` | $3+5=8$ | $1000(0+1)=1000$ | 1008 | 4 |
| Total | Two frames | $2\times4$ | Eight samples | `done=false` |

### Source background · not drawn

The scheduler appends a delayed row, waits for `N` rows, stacks one diagonal frame and pops the oldest row. Valid frames join `pending`. The participant rule selects a stream when pending reaches its threshold; the step consumes the common prefix, clears it and advances decoder state. Production defaults are initial chunk 4 and steady chunk 16. This slide uses threshold 2 so the entire first decode fits on one stage. The fake codec's four-sample expansion and `1000×frame index` rule come from the public test fixture; these are not real MOSS samples or timing measurements.

### Next

Step 6 inserts an all-pad time frame between two valid frames. The pad drains the first short segment before done, and the next segment starts from a fresh codec offset.

Sources: `sglang_omni/models/moss_tts/streaming_vocoder.py:113-150,244-308,346-403`; `tests/unit_test/moss_tts/test_streaming_vocoder.py:30-121,179-218`; `tests/unit_test/moss_tts/test_delay_pattern.py:23-32`. Pinned to `sglang-omni@b9a4ef4367e8d896cea10eed74acccd4f7afa485`.

## Step 6 · Pad drains A and resets B

> **In one line:** An all-pad frame drains short segment A before done, then B resets the same slot before its fresh decode.

### On the stage

- This is a **new constructed stream**, not Step 5's contiguous two-frame example. Its restored time rows are `A0=[2,4]`, `pad=[P,P]` and `B0=[3,5]`. Each side of the pad has one valid frame, below the teaching threshold two. The fake codec still emits four samples per frame.
- A0 first waits in `pending` with slot offset zero. The all-pad frame closes A, drains that one frame and advances the offset to one. A's four 6 values enter the outbox while `done=false`; the slot remains acquired.
- B0 then opens the next segment. Its arrival resets the displayed slot offset `1→0`, and B0 waits below the threshold. `done` drains B0 and releases the slot before returning the four 8 values for emission.
- Blue marks the current input and orange marks emitted output. The final stage keeps all three input rows, both output records and the formula. A goes to the player before done, B goes at done, and the final slot state is released.

### Formula

$$v(F,o)=\operatorname{sum}(F)+1000o$$

$$o_{A\ after}=0+1=1,\qquad o_{B\ start}=\operatorname{reset}(1)=0$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $F$ | One restored two-codebook frame | A0 `[2,4]`, B0 `[3,5]` | New constructed stream |
| $o$ | Slot's decoded-frame offset before the current frame | 0 for both A0 and B0 | Fake codec and reset rule |
| $v(F,o)$ | Fake sample value for frame $F$ at offset $o$ | 6 for A0, 8 for B0 | Public fake codec |
| $1000$ | Fake codec's per-frame offset contribution | 1000 | Public test fixture |

### The numbers on the stage

| Event | Pending and offset | Fake calculation | Output and stream state |
|---|---|---|---|
| A0 arrives | `pending=A0`, `o=0` | $2+4+1000\times0=6$ | One frame waits below threshold two |
| Pad arrives | A drains, `pending=0`, `o=1` | Four repetitions of 6 | A reaches the player before done |
| B0 arrives | `pending=B0`, `o:1→0` | $3+5+1000\times0=8$ | B waits below threshold two |
| Done arrives | B drains, `pending=0` | Four repetitions of 8 | B reaches the player and the slot is released |

### Derived · not drawn

Keeping A's offset one for B would produce $3+5+1000\times1=1008$. That is a counterfactual, not the stage's output. The source resets the slot when the first valid frame of B arrives, so the actual value is 8. Pad does not release the slot; only the done event releases it in this example.

### Source background · not drawn

`ingest_raw_frame` sends a frame containing pad to `close_segment`, which calls `drain_pending`. `pump_one_step` emits the resulting ready audio without waiting for done. When the next valid frame arrives after a closed segment, `ingest_raw_frame` calls `reset_slots` before appending it to `pending`. `decode_delta` drains the final pending frames and releases the slot. The public test proves that a pad-closed short segment streams before done. This slide's two-codebook A/pad/B trajectory is constructed from those rules, not recorded from that three-codebook test.

### Next

This closes the `mossSound` part. Control tokens write delayed rows, diagonal reads restore frames, and the scheduler emits audio. A pad closes and drains the current segment; the next valid frame resets codec state.

Sources: `sglang_omni/models/moss_tts/streaming_vocoder.py:261-344`; `tests/unit_test/moss_tts/test_streaming_vocoder.py:30-121,179-218,368-381`. Pinned to `sglang-omni@b9a4ef4367e8d896cea10eed74acccd4f7afa485`.
