## Step 1 · Two hundred codes each second

> **In one line:** Higgs writes 200 codes per second in eight codebooks, and streaming must keep every code's time and codebook.

### On the stage

- A **codebook** is a table of sound choices. A **code** is the row number of one choice. A **frame** is one time row across those tables. The real model has eight codebooks and 25 frames each second.
- The blue arithmetic card shows `8 × 25 = 200 codes / second` and `24,000 ÷ 25 = 960 samples / frame`. One frame represents 40 ms of sound. These are shape and media-unit conversions, not a latency measurement.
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

All 18 codes are now visible in their original time rows.

Sources: `docs/cookbook/higgs_tts.md:3-17`; `sglang_omni/models/higgs_tts/utils.py:29-54`; `tests/unit_test/higgs_tts/test_audio_codec.py:16-43`; `tests/unit_test/higgs_tts/test_pipeline.py:1832-1861`.
