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

The real codebook vocabulary has 1,026 entries: 1,024 data codes plus BOC and EOC markers. This draft does not expand the BOC or EOC markers. The bundled codec uses additive residual vector quantization; this chapter does not expand its neural architecture or quantization training.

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

All 18 real codes now occupy eight staggered rows, with six marker cells filling the empty positions.

Sources: `sglang_omni/models/higgs_tts/utils.py:29-54`; `tests/unit_test/higgs_tts/test_action_mask.py:20-35`; `tests/unit_test/higgs_tts/test_pipeline.py:1832-1847`.
