## Step 1 · Two hundred codes each second

> **In one line:** Higgs writes 200 codes per second in eight codebooks, and streaming must keep every code's time and codebook.

### On the stage

- A **codebook** is a table of sound choices. A **code** is the row number of one choice. A **frame** is one time row across those tables. The real model has eight codebooks and 25 frames each second.
- The blue arithmetic card shows `8 × 25 = 200 codes / second` and `24,000 samples/s ÷ 25 frames/s = 960 samples/frame`. One frame represents 40 ms of sound. These are shape and media-unit conversions, not a latency measurement.
- The teaching grid has `N=3` codebooks and `T=6` frames. Its 18 values are the public streaming test's values. This teaching example uses three codebooks, not the real model's eight.
- Each animation phase reveals one complete time row, from t0 through t5. The counter changes from zero to six frames and from zero to 18 codes. The step ends with all 18 codes in their original time rows.

### Formula

$$C_{\mathrm{second}}=N_{\mathrm{real}}f=8\times25=200\ \mathrm{codes}$$

$$T_f=\frac{1}{f}=\frac{1}{25}\ \mathrm{s}=40\ \mathrm{ms}$$

$$S_f=\frac{24{,}000}{25}=960\ \mathrm{samples}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $N_{\mathrm{real}}$ | Codebooks in the real checkpoint | 8 | Public cookbook |
| $f$ | Codec frames per second | 25 | Public codec configuration |
| $C_{\mathrm{second}}$ | Real codes produced in one second | 200 | Eight codebooks × 25 frames |
| $T_f$ | Duration of one codec frame | 40 ms | Reciprocal frame rate |
| $S_f$ | Audio samples per codec-frame hop | 960 | 24 kHz ÷ 25 Hz |

### The numbers on the stage

| Object | Arithmetic | Result |
|---|---|---:|
| Real code rate | $8\times25$ codes | 200 codes per second |
| Frame duration | $1\div25$ seconds | 40 ms |
| Samples per frame | $24{,}000\div25$ samples | 960 samples |
| Teaching grid | $6\times3$ real codes | 18 codes |
| Animation total | Six revealed time rows | 6 frames, 18 codes |

### Source background · not drawn

The real codebook vocabulary has 1,026 entries: 1,024 data codes plus BOC and EOC markers. This step does not expand the BOC or EOC markers. The bundled codec uses additive residual vector quantization; this chapter does not expand its neural architecture or quantization training.

### Next

Step 2 staggers the three codebooks so the model can write one delayed row at a time without losing any real code.

Sources: `docs/cookbook/higgs_tts.md:3-17`; `sglang_omni/models/higgs_tts/utils.py:29-54`; `tests/unit_test/higgs_tts/test_audio_codec.py:16-43`; `tests/unit_test/higgs_tts/test_pipeline.py:1832-1861`.

## Step 2 · Delay makes eight staggered rows

> **In one line:** Codebook 1 starts one row late and codebook 2 starts two rows late, so six frames occupy eight delayed rows.

### On the stage

- **Delay** means codebook `c` starts `c` rows later. Using zero-based indices, codebook 0 starts at delayed row 0, codebook 1 at row 1 and codebook 2 at row 2; the table below numbers the same rows 1 through 8. Each raw frame now lies on a diagonal instead of one horizontal row.
- **B** is BOC, the start marker. **E** is EOC, the end marker. They fill positions that have no real code. Blue cells contain the 18 real codes; orange cells contain the three B and three E markers.
- The left grid preserves Step 1's `6 × 3` input. The right grid reveals one delayed row at a time, ending at eight rows. Its title and the DOM counter track revealed rows, while the cell counter tracks real codes only.
- The full delayed grid is `[1,B,B]`, `[4,2,B]`, `[7,5,3]`, `[10,8,6]`, `[13,11,9]`, `[16,14,12]`, `[E,17,15]`, `[E,E,18]`. Every value from the raw grid appears once.
- Phones keep both grids, the same cell values and the same reveal order. The closing statement checks the diagonal rather than promising another transformation.

### Formula

$$L=T+N-1=6+3-1=8$$

$$C_{\mathrm{cells}}=TN+N(N-1)=18+3+3=24$$

$$\mathrm{delayed}[r,c]=\begin{cases}B,&r<c\\ \mathrm{raw}[r-c,c],&c\le r<c+T\\ E,&r\ge c+T\end{cases}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $T$ | Raw time frames | 6 | Public streaming test |
| $N$ | Teaching codebooks | 3 | Teaching reduction |
| $L$ | Delayed rows | 8 | `apply_delay_pattern` |
| $B,E$ | BOC and EOC markers | 1024, 1025 | Codec-vocabulary constants |
| $C_{\mathrm{cells}}$ | Delayed-grid cells | 24 | $L\times N=8\times3$ |

### The numbers on the stage

| Delayed row | cb0 | cb1 | cb2 |
|---|---:|---:|---:|
| 1 | 1 | B | B |
| 2 | 4 | 2 | B |
| 3 | 7 | 5 | 3 |
| 4 | 10 | 8 | 6 |
| 5 | 13 | 11 | 9 |
| 6 | 16 | 14 | 12 |
| 7 | E | 17 | 15 |
| 8 | E | E | 18 |

The count is 18 real codes plus three B cells plus three E cells, for 24 cells total. The source action-mask test independently checks the `T+N−1` shape and exactly `T×N` real cells. Empty raw input is not expanded in this step.

### Source background · not drawn

The implementation starts with an EOC-filled tensor, writes BOC into the leading triangle of each codebook and copies raw column `c` into delayed rows `c … c+T−1`. BOC and EOC are inside the codec vocabulary, not the text vocabulary.

### Next

Step 3 reads one delayed row through the shared code table, adds its three vectors and produces the next-row score lists.

Sources: `sglang_omni/models/higgs_tts/utils.py:29-54`; `tests/unit_test/higgs_tts/test_action_mask.py:20-35`; `tests/unit_test/higgs_tts/test_pipeline.py:1832-1847`.

## Step 3 · One shared code table

> **In one line:** Three offset lookups add into one backbone input, and the same modality table supplies the next-code score lists.

### On the stage

- The **code table** stores a vector for every codebook entry. A **fused input** adds the three vectors selected by one delayed row. An **offset** is the codebook's first row in that shared table.
- The first delayed row is `[1,B,B] = [1,1024,1024]`. With `N=3` and `V=1026`, the offsets are `[0,1026,2052]`, so the fused lookup IDs are `[1,2050,3076]`.
- The three vectors are constructed teaching values with `D=2`: `E[1]=[1,2]`, `E[2050]=[10,20]` and `E[3076]=[100,200]`. Their sum is `[111,222]`. These values demonstrate the source arithmetic; they are not model activations.
- The animation reveals cb0, cb1 and cb2 in order, then displays their sum. Orange marks the looked-up vectors and resulting input.
- The **backbone** is the main model. It turns `[111,222]` into a hidden vector, the context it passes to the head. The slide uses the constructed hidden vector `[7,8]`, not a measured activation.
- The **head** is the last layer that scores candidate codes for the next row. It consumes the hidden vector and uses the same modality table to return `[L,N,V]=[1,3,1026]`: one hidden row, three codebooks and 1,026 scores per codebook. Here `L=1` is the head's input-row count, not Step 2's eight delayed rows.
- Phones retain all three IDs and calculations, all three vectors, the sum, the backbone's hidden vector and the score shape. Desktop keeps the full equation and chain from lookup to backbone to head.

### Formula

$$o_c=cV$$

$$i_c=\mathrm{codes}_c+o_c$$

$$\mathbf{x}=\sum_{c=0}^{N-1}E[i_c]=[1,2]+[10,20]+[100,200]=[111,222]$$

$$\mathbf{h}=\operatorname{backbone}(\mathbf{x})=[7,8]\quad\text{(constructed)}$$

$$\operatorname{head}(\mathbf{h})\rightarrow[L,N,V]=[1,3,1026]$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $c$ | Zero-based codebook index | 0, 1, 2 | Teaching grid |
| $V$ | Entries per codebook | 1,026 | Public configuration |
| $o_c$ | Shared-table offset for codebook $c$ | 0, 1026, 2052 | $c\times1026$ |
| $i_c$ | Fused lookup ID | 1, 2050, 3076 | Code + offset |
| $E[i_c]$ | Constructed two-value vector | [1,2], [10,20], [100,200] | Teaching values |
| $\mathbf{x}$ | Fused backbone input | [111,222] | Vector sum |
| $\mathbf{h}$ | Hidden vector consumed by the head | [7,8] | Constructed hidden vector |
| $L$ | Hidden rows entering the head | 1 | This step's local shape |
| $D$ | Values per teaching vector | 2 | Constructed teaching width |

### The numbers on the stage

| Codebook | Code + offset | Fused ID | Constructed vector |
|---|---|---:|---|
| cb0 | $1+0$ | 1 | [1,2] |
| cb1 | $1024+1026$ | 2050 | [10,20] |
| cb2 | $1024+2052$ | 3076 | [100,200] |

The component sums are `1+10+100=111` and `2+20+200=222`. The backbone maps `[111,222]` to the constructed hidden vector `[7,8]`. The head consumes that hidden vector and returns `[1,3,1026]`, not three scalar scores.

### Source background · not drawn

`HiggsFusedMultiTextEmbedding` stores one `[N×V,D]` table, adds codebook offsets and sums the looked-up vectors. `HiggsFusedMultiTextHead` maps `[L,D]` to `[L,N,V]` through one linear layer. With `tie_modality`, `modality_head.weight` points to `multimodal_embedding.modality_embedding_0.weight`. This is the modality table, not a claim about the backbone's ordinary text embedding. On decode, the previous sampled row supplies the fused input instead of the ordinary text embedding.

### Next

The first delayed row now has one fused input `[111,222]`. The backbone produces the constructed hidden vector `[7,8]`, and the shared modality head uses it to score candidate codes.

Sources: `sglang_omni/models/higgs_tts/modeling.py:15-55`; `sglang_omni/models/higgs_tts/model.py:123-147,306-376,520-538`; `sglang_omni/models/higgs_tts/utils.py:29-54`.

## Step 4 · Greedy scores become the next delayed row

> **In one line:** Greedy sampling picks each codebook's highest score, then the delay rule replaces cb2's 3 with B to produce `[4,2,B]`.

### On the stage

- Step 3's head produces three codebook records with 1,026 scores each. This constructed example shows three candidates per codebook and states that the other 1,023 candidates have lower scores. The score bars use one scale across all three records.
- **Greedy** means picking the candidate with the highest score. **Temperature** is a sampling setting; the slide maps `temperature=0 → greedy`. This constructed branch is not the model's default sampling configuration, and no model runs to produce these scores.
- The animation scans each candidate from left to right. A neutral outline marks the candidate being compared, and `best` shows the highest-scoring code seen so far. The best sequences are `1 → 1 → 4`, `5 → 5 → 2` and `6 → 6 → 3`. Blue then marks the completed picks 4, 2 and 3, with scores 2.4, 2.1 and 2.8.
- The raw greedy row is `[4,2,3]`. The orange mask card reads `delay_count=1 · cb2 still waits`: this is the second delayed-row sampler step, so the existing delay rule forces only cb2 to BOC. The same card changes cb2's 3 to B.
- The final delayed row is `[4,2,B]`. It becomes the next fused input to the shared code table from Step 3. The closing question asks about E only **after the initial delay window**. At `delay_count=1`, the sampler is still inside that window, so this step does not trigger or explain EOC wind-down.
- Phones keep every candidate and score, the same candidate scan and current-best updates, the raw row, `delay_count=1`, the replacement and the final consumer. They replace the score bars with the same numeric scores in compact rows.

### Formula

$$g_c=\underset{j\in\{0,\ldots,1025\}}{\operatorname{argmax}}\ s_{c,j}$$

$$r_c=\begin{cases}g_c,&c\le d\\B,&c>d\end{cases}\qquad d=1$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---:|
| $c$ | Zero-based codebook index | 0, 1, 2 | Teaching grid |
| $s_{c,j}$ | Score for candidate $j$ in codebook $c$ | Constructed values below | Step 3's head shape |
| $g_c$ | Code with the highest score | 4, 2, 3 | Greedy argmax |
| $d$ | Current `delay_count` | 1 | Second delayed-row sampler step |
| $B$ | BOC start marker | 1024 | Step 2 |
| $r_c$ | Code after the delay mask | 4, 2, B | Source delay rule |

### The numbers on the stage

| Codebook | Shown `code: score` candidates | Greedy pick | After `delay_count=1` |
|---|---|---:|---:|
| cb0 | 1: 0.8, E: 0.4, 4: 2.4 | 4 | 4 |
| cb1 | 5: 1.4, B: 0.6, 2: 2.1 | 2 | 2 |
| cb2 | 6: 1.1, B: 0.5, 3: 2.8 | 3 | B |

The current-best sequences are `1 → 1 → 4`, `5 → 5 → 2` and `6 → 6 → 3`. The final comparisons are `2.4 > 0.8 > 0.4`, `2.1 > 1.4 > 0.6` and `2.8 > 1.1 > 0.5`. Every unshown candidate is stipulated to be lower. The raw row `[4,2,3]` therefore changes only at index 2, giving `[4,2,B]`.

### Source background · not drawn

`sample_independent` uses `argmax` when temperature is at most `1e-5`. The valid head output always has a fixed, nonempty set of 1,026 candidates per codebook, so this call has no empty-set default. If scores tie, `argmax` returns the first maximum; the public fixture ties indices 5 and 7 and checks the same `argmax` result. The constructed scores on this slide have no ties. In `step`, `next_cb = delay_count + 1`; entries from that index onward receive BOC during the initial delay window. The public tests check deterministic argmax at temperature zero and parity for this delay mask. This step does not expand top-k, top-p, seeded multinomial sampling, EOC wind-down or the later `STOP_CODE=-1` sentinel.

### Next

Step 5 follows cb0's E marker after the initial delay window, through the one remaining sampler row for this three-codebook example.

Sources: `sglang_omni/models/higgs_tts/sampler.py:176-214,217-284`; `tests/unit_test/higgs_tts/test_batched_step.py:167-188,396-408`.

## Step 5 · Cb0 ends before the other codebooks

> **In one line:** Cb0's E leaves one wind-down row; `[E,E,18]` joins the output before the EOC report.

### On the stage

- **Wind-down** means the rows still needed after cb0 writes E. The initial delay is over, so `delay_count=3`. The stage derives `N−2=1`. Desktop labels the remaining count **rows left**; phones shorten it to **left**. Both labels represent the sampler's `eoc_countdown`: exactly one more sampler row remains.
- The grid keeps Step 2's eight positions. Before r6, six rows are present and the last input is `[16,14,12]`. The r6 record reads `[E,17,15]`, `rows left=1` on desktop or `left=1` on phones, and `done=false`: cb1 finishes 17 and cb2 writes 15.
- The r7 record reads `[E,E,18]`, `rows left=0` on desktop or `left=0` on phones, and `done=true`: cb1 writes E and cb2 finishes 18. **Done** means no more sampling.
- Desktop places the records beside the grid under `RETURNED ROWS AND STATE`. Phones keep the same records below the grid without cards or that heading.
- The animation separates the sampler's returned r7 row from the runner's append. The output count changes from seven to eight rows, while the stage's **last input** stays `[E,17,15]`. The underlying sampler field is `last_codes`. R7 therefore reaches the output but never becomes another normal fused input. The last phase reads `finish reason=EOC`; the implementation's finish is `matched_token(EOC)`.
- Blue cells are real codes and orange cells are B or E markers, as in Step 2. The footnote states that 17, 15 and 18 are constructed sampled values; the sampler forces the countdown, not those codes.

### Formula

$$d=N=3,\qquad k=N-2=1$$

$$r_{\mathrm{last}}=T+N-2=6+3-2=7$$

$$k:r6=1\rightarrow r7=0,\qquad \mathrm{done}:r6=\mathrm{false}\rightarrow r7=\mathrm{true}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $N$ | Teaching codebooks | 3 | Step 1 |
| $T$ | Raw time frames | 6 | Step 1 |
| $d$ | `delay_count` after the initial delay | 3 | $N$ |
| $k$ | `eoc_countdown`, wind-down rows left | 1, then 0 | $N-2$ |
| $r_{\mathrm{last}}$ | Zero-based final delayed-row index | 7 | $T+N-2$ |

### The numbers on the stage

| Call | Returned row | Output rows afterward | Countdown | Done | `last_codes` |
|---|---|---:|---:|---|---|
| Before r6 | — | 6 | — | false | [16,14,12] |
| r6 | [E,17,15] | 7 | 1 | false | [E,17,15] |
| r7 sampled | [E,E,18] | 7 | 0 | true | [E,17,15] |
| r7 appended | [E,E,18] | 8 | 0 | true | [E,17,15] |

The two tail rows are `N−1=2` rows total: the EOC-detection row and `N−2=1` wind-down row. The last delayed index is `T+N−2=7`, matching Step 2's eight rows.

### Source background · not drawn

Only sampled cb0 EOC starts this termination path, and only after the initial delay. EOC in cb1 or cb2 does not start or accelerate it. For `N≤2`, cb0 EOC finishes immediately; for `N>2`, a later call finishes when the countdown reaches zero. The call that finishes still returns its sampled row. Only a later call that enters already done returns `STOP_CODE=-1` in every codebook.

`model.py` snapshots the old `was_done` before sampling and appends unless the row was already done. It also leaves `last_codes` unchanged on the done-producing call. The runner then reports `FINISH_MATCHED_TOKEN(EOC_ID)`. Public parity tests use eight codebooks; this slide constructs the equivalent three-codebook trace.

Not expanded in this deep dive: batched mixed-phase scheduling, model execution and the vocoder's consumption of the output rows.

### Next

Step 6 reads three staggered column slices in these eight rows and restores the original six time rows.

Pinned source: `sglang-omni origin/main@ac1482826a850bc39a533b0cb5192420559729fc`.

Sources: `sglang_omni/models/higgs_tts/sampler.py:58-80,215-284,487-523`; `sglang_omni/models/higgs_tts/model.py:357-376`; `sglang_omni/models/higgs_tts/model_runner.py:491-505,602-617,746-767`; `tests/unit_test/higgs_tts/test_batched_step.py:195-244,252-282,290-320`; `tests/unit_test/higgs_tts/test_pipeline.py:1033-1066`.

## Step 6 · Columns restore the time rows

> **In one line:** Reverse-delay reads one staggered column slice per codebook and restores Step 1's six time rows with all 18 real codes.

### On the stage

- **Reverse-delay** reads six codes down each codebook's column. The three columns start at r0, r1 and r2. A restored time row then gathers one code from each column; those three source cells form a diagonal. The **sound decoder** turns codes into sound. The input keeps Step 5's eight delayed rows, including their B and E markers.
- The row count is `L−(N−1)=8−(3−1)=6`. The rule `restored[t,c]=delayed[t+c,c]` uses zero-based time row `t` and codebook `c`, matching Step 2's index convention.
- The animation takes cb0 from delayed r0 through r5, cb1 from r1 through r6 and cb2 from r2 through r7. These slices contain real codes only, so no B or E marker enters the restored grid.
- Each slice fills one restored column. The restored-cell count changes from 0 to 6, 12 and 18. The next six phases read one completed time row, name its three source cells and check it against Step 1. The checked-row count reaches 6/6.
- Blue cells hold real codes and orange cells hold B or E markers, as in Step 2. The final state keeps both grids, `6/6 rows match` and `18 codes → sound decoder`.
- Phones keep the same delayed and restored records, slice order, source-cell equations, row checks, counters and closing question. The closing question asks whether the sound decoder must wait for all eight delayed rows.

### Formula

$$R=L-(N-1)=8-(3-1)=6$$

$$\mathrm{restored}[t,c]=\mathrm{delayed}[t+c,c],\qquad 0\le t<R$$

$$\mathrm{restored}[:,c]=\mathrm{delayed}[c:c+R,c]$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $L$ | Delayed rows | 8 | Step 5 output |
| $N$ | Teaching codebooks | 3 | Step 1 |
| $R$ | Restored time rows | 6 | $L-(N-1)$ |
| $t$ | Zero-based restored time-row index | 0 through 5 | Output grid |
| $c$ | Zero-based codebook index | 0, 1, 2 | Step 1 |

### The numbers on the stage

| Codebook | Delayed rows read | Restored column |
|---|---|---|
| cb0 | r0 through r5 | [1,4,7,10,13,16] |
| cb1 | r1 through r6 | [2,5,8,11,14,17] |
| cb2 | r2 through r7 | [3,6,9,12,15,18] |

| Time row | Source cells | Restored row |
|---|---|---|
| t0 | r0c0, r1c1, r2c2 | [1,2,3] |
| t1 | r1c0, r2c1, r3c2 | [4,5,6] |
| t2 | r2c0, r3c1, r4c2 | [7,8,9] |
| t3 | r3c0, r4c1, r5c2 | [10,11,12] |
| t4 | r4c0, r5c1, r6c2 | [13,14,15] |
| t5 | r5c0, r6c1, r7c2 | [16,17,18] |

The six restored rows equal Step 1's raw grid. Their `6×3=18` values are real codes, with no BOC or EOC marker.

### Source background · not drawn

`reverse_delay_pattern` allocates a `[R,N]` output and runs `out[:,c]=delayed[c:c+R,c]` for each codebook. It rejects non-2D input. With `L<N`, the default `allow_short=false` raises `ValueError`; `allow_short=true` returns an empty `[0,N]` tensor. `L=N` recovers one time row.

The vocoder's full-decode path returns no audio for no rows or fewer than `N` delayed rows. Otherwise it applies reverse-delay, replaces any remaining code at or above the 1,024 data-code vocabulary with zero and calls `codec.decode`. The three valid slices on this slide contain no marker that needs that replacement. This step performs only the index transformation, not audio decoding.

Not expanded in this deep dive: streaming windows, overlap, sample trimming and the neural vocoder.

### Next

Step 7 lets the sound decoder consume delayed rows before all eight rows have arrived.

Pinned source: `sglang-omni origin/main@ac1482826a850bc39a533b0cb5192420559729fc`.

Sources: `sglang_omni/utils/codec_delay.py:12-38`; `sglang_omni/models/higgs_tts/vocoder_scheduler.py:411-430,475-495`; `tests/unit_test/higgs_tts/test_pipeline.py:1832-1861`.

## Step 7 · First sound before all rows

> **In one line:** Three delayed rows complete t0, so its sound can stream before the other five rows exist.

### On the stage

- **Streaming** means sending each finished sound chunk before generation ends. This step uses the teaching setting `initial_codec_chunk_frames=1`: the first decode starts after one restored frame.
- The first decode needs `max(N,1+N−1)=3` delayed rows. The animation adds r0, r1 and r2 in order. Their unarrived positions contain dots, while r3 through r7 stay in one dashed `5 rows not generated` card. No future code value appears.
- Those three rows are `[1,B,B]`, `[4,2,B]` and `[7,5,3]`. Reverse-delay gathers r0c0, r1c1 and r2c2 into `t0=[1,2,3]`. The B markers do not enter this restored row.
- Desktop computes `raw_total=max(0,A−3+1)`, where `A` is the arrived delayed-row count. Its values are 0, 0, 0 and 1 as the first three rows arrive. Phones show the same result as `raw`.
- The restored-row card appears before the audio card. The decoder then emits one stream chunk with four constructed samples, `[0,1,2,3]`. This is the public test's fake decoder output, not a measured Higgs waveform.
- The final state keeps `generation_done=false` and says that five rows have not been generated. The player already has the first chunk, answering Step 6's question without waiting for all eight rows.
- Phones keep the same three arrived rows, t0, source-cell references, four samples and unfinished generation state. They place the source-cell references below the grid.

### Formula

$$D=\max(N,I+N-1)=\max(3,1+3-1)=3$$

$$R=\max(0,A-N+1)=\max(0,A-2)$$

$$\mathrm{t0}=[\mathrm{delayed}[0,0],\mathrm{delayed}[1,1],\mathrm{delayed}[2,2]]=[1,2,3]$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $N$ | Teaching codebooks | 3 | Step 1 |
| $I$ | Initial codec frames requested for this teaching stream | 1 | Teaching setting |
| $D$ | Delayed rows required for the first decode | 3 | $I+N-1$ |
| $A$ | Delayed rows arrived in the current phase | 0 through 3 | Animation state |
| $R$ | Complete raw time rows available | 0, then 1 | $A-N+1$, clamped at zero |

### The numbers on the stage

| Arrived delayed rows | Complete raw rows | New event |
|---:|---:|---|
| 0 | 0 | No input row is complete |
| 1: `[1,B,B]` | 0 | Cb1 and cb2 still wait |
| 2: add `[4,2,B]` | 0 | Cb2 still waits |
| 3: add `[7,5,3]` | 1 | t0 becomes complete |
| Same 3 rows | 1 | Reverse-delay produces `[1,2,3]` |
| Same 3 rows | 1 | The decoder emits `[0,1,2,3]` |

The output has `1 × 4 = 4` constructed samples. Five delayed rows remain ungenerated, and no done event has occurred.

### Source background · not drawn

The real default is `initial_codec_chunk_frames=20`, not this miniature's teaching value of 1. `decode_delta` waits for the computed first-decode threshold, reverse-delays the current window and returns only the new delta. The public test checks that rows one and two emit nothing, while row three decodes one frame and emits four samples.

Not expanded in this deep dive: later-window overlap, holdback, sample trimming, the real 20/71/75-frame schedule, raw PCM transport and the final flush.

### Next

A later decode can reread t0 as context. Step 8 follows the trimming that keeps that old frame out of the player's second copy.

Pinned source: `sglang-omni origin/main@ac1482826a850bc39a533b0cb5192420559729fc`.

Sources: `sglang_omni/models/higgs_tts/vocoder_scheduler.py:196-277,475-495`; `tests/unit_test/higgs_tts/test_pipeline.py:1788-1829`; `docs/cookbook/higgs_tts.md:200-244`.

## Step 8 · Trim old samples, keep the context

> **In one line:** Each window rereads one old frame for context, but trimming sends only new samples to the player.

### On the stage

- **Trim** means cutting samples already sent to the player. The teaching stream decodes at delayed rows 3, 5 and 7, then finishes at row 8. Each window after the first rereads one old frame.
- The same 18 codes continue from Step 7, but this step switches to a different public fake decoder. It maps a frame's three-code sum `s` to `[s,s+0.1,s+0.2,s+0.3,s+0.4]`. Every call also appends `[10000,10001,10002]`. Non-final slices leave that tail for the final call.
- The four records show the window, the old frame removed and the new samples emitted. At row 5, for example, the window contains t0 through t2, the trim removes t0's five old samples, and the player receives only t1 and t2. The running totals are 5, 15, 25 and 33.
- The notation `[6…6.4]` abbreviates `[6.0,6.1,6.2,6.3,6.4]`; the other ranges follow the same rule. Desktop writes `total`; phones use `Σ` or `共` for the same running count.
- The final comparison reads `5+10+10+8=33=6×5+3`. All 33 streamed samples match full decoding, and every frame reaches the player once.
- The real-default panel then applies the same new-only rule to three **non-final** flushes. Rows 27, 102 and 177 emit 20, 71 and 75 new frames. Desktop says `hold back 4 = leave 4 for later`; phones say `keep 4 for later`. A final flush emits the remaining audio, which this example does not size.
- Reduced motion ends with all four teaching records, the 33-sample equality and all three default records visible.

### Formula

For teaching decode $i$, let $P_i$ be the frames already emitted before that decode, with $P_0=0$:

$$R_i=A_i-N+1,\qquad U_i=R_i$$

$$W_i=\max(0,P_i-1),\qquad T_i=P_i-W_i$$

$$F_i=U_i-P_i,\qquad P_{i+1}=U_i$$

$$S_i=\begin{cases}5F_i,&i<3\\5F_i+3,&i=3\end{cases}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $N$ | Teaching codebooks | 3 | Step 1 |
| $A_i$ | Delayed rows available at decode $i$ | 3, 5, 7, 8 | Teaching stream |
| $R_i$ | Complete raw frames available | 1, 3, 5, 6 | $A_i-N+1$ |
| $P_i$ | Frames emitted before decode $i$ | 0, 1, 3, 5 | Previous $U_i$ |
| $U_i$ | Raw-frame cursor after decode $i$ | 1, 3, 5, 6 | Zero holdback in this example |
| $W_i$ | First raw frame in the decode window | 0, 0, 2, 4 | `emitted_raw_frames - stream_overlap_tokens` |
| $T_i$ | Old frames trimmed | 0, 1, 1, 1 | $P_i-W_i$ |
| $F_i$ | New frames emitted | 1, 2, 2, 1 | $U_i-P_i$ |
| $S_i$ | Samples emitted, including the final tail | 5, 10, 10, 8 | Five samples per new frame, then three tail samples |

### The numbers on the stage

| Delayed row | Window and old frame trimmed | New samples | Running total |
|---:|---|---:|---:|
| 3 | t0; trim 0 | 5 | 5 |
| 5 | t0 through t2; trim t0 | 10 | 15 |
| 7 | t2 through t4; trim t2 | 10 | 25 |
| 8, final | t4 and t5 plus tail; trim t4 | 8 | 33 |

The full output has these 33 constructed values:

- t0: sum $=1+2+3=6$ → `[6.0,6.1,6.2,6.3,6.4]`
- t1: sum $=4+5+6=15$ → `[15.0,15.1,15.2,15.3,15.4]`
- t2: sum $=7+8+9=24$ → `[24.0,24.1,24.2,24.3,24.4]`
- t3: sum $=10+11+12=33$ → `[33.0,33.1,33.2,33.3,33.4]`
- t4: sum $=13+14+15=42$ → `[42.0,42.1,42.2,42.3,42.4]`
- t5: sum $=16+17+18=51$ → `[51.0,51.1,51.2,51.3,51.4]`
- Final tail: `[10000,10001,10002]`

For the real defaults, the non-final flush rows satisfy $B_0=20+8-1=27$ and $B_k=B_{k-1}+75$. Raw frames are $R_k=B_k-8+1$. The first cursor is $U_0=20$; later cursors are $U_k=R_k-4$.

| Flush row | Raw frames available | Emit through frame | New frames |
|---:|---:|---:|---:|
| 27 | $27-8+1=20$ | 20 | $20-0=20$ |
| $27+75=102$ | $102-8+1=95$ | $95-4=91$ | $91-20=71$ |
| $102+75=177$ | $177-8+1=170$ | $170-4=166$ | $166-91=75$ |

Thus the three non-final chunks contain $20+71+75=166$ new frames. The final chunk depends on the request's remaining frames and is not assigned a size on this slide.

### Source background · not drawn

The teaching scheduler uses `stream_stride=3`, `stream_followup_stride=2`, `stream_overlap_tokens=1` and `stream_holdback_tokens=0`. The real defaults use 75, 75, 8 and 4 respectively, with `initial_codec_chunk_frames=20`. In `decode_delta`, `window_start_raw` selects the context window, `trim_samples` removes already emitted samples, and `emitted_raw_frames` advances only to the emitted cursor. Non-final decoding with a known samples-per-frame value also bounds the slice to the new frame samples, so the fake codec's tail waits. Final decoding slices from `trim_samples` to the end and includes that tail.

The public tests concatenate every streamed part and compare it with `decode_state_to_audio`. They check exact equality, including the three tail samples. The default-schedule test also checks the 27, 102 and 177 row boundaries and the 20, 71 and 75 frame counts.

Not expanded in this deep dive: raw PCM transport, playback buffering, crossfading, the neural vocoder and measured audio quality.

### Next

This closes the part. Delay preserves each code's position, reverse-delay restores time rows, and trimming lets the player consume each decoded sample once.

Pinned source: `sglang-omni origin/main@ac1482826a850bc39a533b0cb5192420559729fc`.

Sources: `sglang_omni/models/higgs_tts/vocoder_scheduler.py:20-57,196-277`; `tests/unit_test/higgs_tts/test_pipeline.py:1639-1678,1832-1884,1999-2082`; `docs/cookbook/higgs_tts.md:200-244`.
