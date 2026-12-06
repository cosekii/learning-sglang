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

## Step 3 · Bidirectional attention inside the block

**One sentence.** On the FlashInfer ragged path, each current-block query reads the cached prompt and every current-block position.

### On the stage

- The first two columns are cached prompt KV. The next four are the current block. Rows `q0` through `q3` are the current queries.
- Each revealed row is blue in all six columns: every current query can read both cached prompt tokens and all four current positions.
- The full `4 × (2 + 4) = 24` rectangle differs from the triangle produced by a left-to-right causal mask.
- No later-block queries or KV indices enter this forward. The non-ragged configuration is outside this example.

### Formula and symbols

$$R=B(P+B)$$

| Symbol | Meaning | Source |
|---|---|---|
| $B$ | Current-block positions | Four |
| $P$ | Cached prompt tokens | Two |
| $R$ | Readable cells in the constructed mask diagram | $B(P+B)=24$ |

### The numbers on the stage

$$R=4(2+4)=24$$

Every one of the four current queries reads the two cached tokens and all four current positions. The two regions are computed separately and their outputs are merged.

### Background

LLaDA2 registers attention as `AttentionType.ENCODER_ONLY`. On the FlashInfer ragged extend path, this makes current-token attention bidirectional. The paged-prefix attention is also non-causal, so the current queries can read the earlier prompt. Later-block queries and KV indices are not supplied to this forward, preserving block-level causality.

### Next

Step 4 turns the full logits into one candidate token and one confidence value per masked position.

Sources: `sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18`, `python/sglang/srt/models/llada2.py:485-493`, `python/sglang/srt/layers/attention/flashinfer_backend.py:458-498,694-799`; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/diffusion-llm/readme-en.md:81-95`.

## Step 4 · A candidate and confidence for every mask

**One sentence.** One selection forward produces a candidate token and its probability at every masked position.

### On the stage

- Each row is one masked position from Step 2. The question marks separate values that the animation has not revealed yet.
- Blue values are the candidates `A`, `EOS`, `B` and `C`, selected by `argmax` from that position's vocabulary scores. `EOS` is the token that ends the response.
- Orange values are the candidates' probabilities after `softmax`. The algorithm calls this value `confidence` when it chooses among masked positions.
- The four rows are constructed values for following the code. They are not output from a model run.

### Formula and symbols

$$x_i=\operatorname{argmax}(\mathrm{logits}_i),\qquad p_i=\operatorname{softmax}(\mathrm{logits}_i)[x_i]$$

| Symbol | Meaning | Source |
|---|---|---|
| $i$ | One masked position | Positions 0 through 3 in this example |
| $\mathrm{logits}_i$ | The model's vocabulary scores at position $i$ | `full_logits` from the selection forward |
| $x_i$ | The highest-scoring candidate token | `torch.argmax` in `LowConfidence` |
| $p_i$ | The probability assigned to $x_i$ | Gather the candidate's entry after `softmax` |

### The numbers on the stage

$$(x_0,p_0)=(A,0.72),\quad(x_1,p_1)=(EOS,0.91)$$
$$(x_2,p_2)=(B,0.63),\quad(x_3,p_3)=(C,0.84)$$

Every masked position has a candidate and a probability before any position is replaced. `LowConfidence` assigns $-\infty$ confidence to positions that are not masks, so they cannot enter the selection in the next step.

### Background

`softmax` converts vocabulary scores into probabilities. `argmax` chooses the token with the largest score, and `torch.gather` reads that chosen token's probability. The code performs both operations on the full logits of one forward.

### Next

Step 5 chooses one masked position with `topk(..., k=1)` and writes its candidate into `forward_batch.input_ids`.

Sources: `sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18`, `python/sglang/srt/dllm/algorithm/low_confidence.py:25-47`. The displayed candidates and probabilities are a constructed example, not measured model output.
