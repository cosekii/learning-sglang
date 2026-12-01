## Step 1 · A long GAE pass can take seconds

**One sentence.** GAE assigns an advantage score to every token, and the reported serial scan takes 5.935994 seconds on this long-sequence example.

### On the stage

- GAE gives each token one advantage score: what happened minus what the model expected. Chapter 6 Step 3 separated the reward for a whole answer from per-token model scores; this chapter starts after those inputs exist.
- The example has 256 sequences, each with 131,072 token positions. The two bars compare the same GAE calculation, not different models or training rounds.
- The blue serial bar reaches 5.935994 seconds. The orange chunk-256 bar reaches 0.018390 seconds. Both bars use the same 0–6 second scale.
- Chunk 256 means that each short piece contains 256 token positions. The final card divides the two printed times and gives 322.8×.

### Formula and symbols

$$S=\frac{t_{\mathrm{serial}}}{t_{\mathrm{chunk}}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $t_{\mathrm{serial}}$ | Reported serial GAE time | Public table: 5.935994 s |
| $t_{\mathrm{chunk}}$ | Reported GAE time with chunk size 256 | Public table: 0.018390 s |
| $S$ | Ratio of the two GAE times | Computed here |
| $B$ | Sequences in the reported batch | Public table: 256 |
| $T$ | Token positions per sequence | Public table: 131,072 |

### The numbers on the stage

$$B=256,\qquad T=131{,}072$$

$$S=\frac{5.935994}{0.018390}=322.8\times$$

The source table also prints `x317` beside this row. The displayed inputs give 322.8, so the stage keeps the division rather than the inconsistent label. These are reported GAE-only timings. The article gives no hardware, repetition count, or whole-training timing here.

### Next

The next step opens the serial recurrence with four token positions to show why each result must wait for the position to its right.

Source: `Awesome-ML-SYS-Tutorial/rlhf/slime/batch-GAE/ppo-gae-chunk.md:240-254`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`. The corresponding implementation and correctness test are `THUDM/slime@aa8d9740cddc3d3b0f155ce2d512121f324ca7d6`, `slime/utils/ppo_utils.py` and `tests/test_chunked_gae.py`.
