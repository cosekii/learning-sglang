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

## Step 2 · Append one masked block

**One sentence.** Four mask inputs follow a cached prompt, and the diffusion override gives the current block positions 0 through 3.

### On the stage

- Blue cards `p0` and `p1` are the cached prompt KV. They are inputs already computed, not new mask positions.
- Four dashed cards appear one at a time. Each contains `mask_id`, an input placeholder rather than a grammar bitmask.
- The scheduler's effective `chunked_prefill_size` is the block size, four. This does not mutate the server argument.
- The final line gives `positions = range(0, 4) = [0,1,2,3]`. The override is block-local, not an absolute continuation after the two-token prompt.

### Formula and symbols

$$\mathrm{positions}=\{o,o+1,\ldots,o+B-1\}$$

| Symbol | Meaning | Source |
|---|---|---|
| $o$ | `dllm_block_offset` for this block | Zero in this constructed first block |
| $B$ | Block size | Four |
| $\mathrm{positions}$ | Position override supplied to the model | `range(o,o+B)` in `ForwardBatch` |

### The numbers on the stage

$$\mathrm{positions}=\{0,1,2,3\}$$

The example starts after the prompt is cached, so one complete four-mask block is visible. An uncached first request can split the initial mask block when the chunk also contains prompt tokens. That initial-chunk case is **not expanded in this deep dive**.

### Background

The request state initially appends `block_size` copies of `mask_id`. The scheduler sets its effective prefill chunk size to that same block size. The dLLM position override is assigned before ordinary extend metadata is used; it does not add the prompt length to `dllm_block_offset`.

### Next

Step 3 compares attention inside this block with the cached-prefix attention.

Sources: `sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18`, `python/sglang/srt/managers/schedule_batch.py:688-691,764-812`, `python/sglang/srt/managers/scheduler.py:454-462`, and `python/sglang/srt/model_executor/forward_batch_info.py:444-481`.
