## Step 1 · A block is not a one-pass shortcut

**One sentence.** A fresh four-mask block needs four selection forwards and one final forward.

### On the stage

- Four grey cards are the masked positions. Each orange outline marks one selection pass replacing one mask.
- The completed-block card is the additional final forward. It runs after all four masks have been replaced.
- The total is `4 + 1 = 5` forwards. These are model calls, not elapsed time.
- The bottom map names the remaining objects: masked input, attention, confidence, unmasking, KV and commit. Later steps explain each one.

### Formula and symbols

$$F=B+1$$

| Symbol | Meaning | Source |
|---|---|---|
| $B$ | Masked positions in a fresh block | Four in this constructed example |
| $F$ | Forward calls made by `LowConfidence` | $B$ selection passes plus one final pass |

### The numbers on the stage

$$F=4+1=5$$

Every selection pass commits exactly one position. After the fourth selection pass, no mask remains, and the algorithm makes the final completed-block call. A block with fewer masks would make fewer selection passes; this example starts with all four.

### Background

`LowConfidence` checks the mask set before each selection pass and stops when it is empty. The final pass still runs. This chapter counts calls only. It does not compare latency or use CAP, threshold decoding or a draft–verify algorithm.

### Next

Step 2 puts the four mask inputs after a cached prompt and shows the block-local position override.

Sources: `sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18`, `python/sglang/srt/dllm/algorithm/low_confidence.py:22-56`; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/diffusion-llm/readme-en.md:67-72`.
