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
