## Step 1 · Uneven local work creates padding

**One sentence.** Four DP workers contribute eight real rows, but the largest local batch forces every gather buffer to hold 24 rows, including 16 padding rows.

### On the stage

- This is a new constructed example with four DP workers. Their local row counts are `[6,1,1,0]`.
- A gather buffer holds the rows received before shared TP work. Blue cells are real activation rows; grey cells are padding.
- The phases reveal rank 0's six rows, rank 1's one row, rank 2's one row and rank 3's idle zero.
- The last phase pads each local tensor to six rows. Rank 0 needs no padding, ranks 1 and 2 need five each, and rank 3 needs six.

### Formula and symbols

$$L=\max_r n_r,\qquad B=L\times G,\qquad P=B-N$$

| Symbol | Meaning | Source |
|---|---|---|
| $n_r$ | Real rows contributed by rank $r$ | Constructed here: 6, 1, 1, 0 |
| $L$ | Padded rows per local tensor | $\max(6,1,1,0)=6$ |
| $G$ | Number of DP workers and gathered tensors | Four |
| $N$ | Real rows across the service | $6+1+1+0=8$ |
| $B$ | Rows in each GPU's gather buffer | $L\times G=24$ |
| $P$ | Padding rows in that buffer | $B-N=16$ |

### The numbers on the stage

$$L=\max(6,1,1,0)=6,\qquad B=4\times6=24$$

$$N=6+1+1+0=8,\qquad P=24-8=16$$

The padding per rank is $0+5+5+6=16$, matching the aggregate subtraction.

### Scope

The pinned scheduler counts prefill positions and decode requests differently; this step supplies their resulting row counts directly. The byte size of a row, network traffic and elapsed time are not measured.

### Next

Step 2 uses the implemented round-robin dispatcher to produce the same `[6,1,1,0]` layout from three incoming requests.

Sources: `sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4`, `python/sglang/srt/managers/scheduler.py:405-443`, `python/sglang/srt/models/deepseek_v2.py:535-563`; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dp-attention/readme.md:249-273,320-355`.

## Step 2 · Round robin sends, then advances

**One sentence.** The implemented dispatcher sends A, B and C to ranks 0, 1 and 2 in order, leaving rank 3 idle when no fourth request arrives.

### On the stage

- Round robin sends a request to the current rank and then advances the counter, wrapping to zero after the last rank.
- A, B and C contain 6, 1 and 1 constructed prompt positions. The request cards change from `waiting` to `→ rank 0`, `→ rank 1` and `→ rank 2`.
- The counter changes from 0 to 1, 2 and 3 after those sends. No fourth request arrives, so rank 3 remains idle.
- The final worker counts reproduce Step 1: `[6,1,1,0]`.

### Formula and symbols

$$r_i=i\bmod G,\qquad c_{i+1}=(c_i+1)\bmod G$$

| Symbol | Meaning | Source |
|---|---|---|
| $i$ | Zero-based incoming request index | A is 0, B is 1, C is 2 |
| $G$ | Number of DP workers | Four |
| $r_i$ | Rank selected for request $i$ | $i\bmod4$ |
| $c_i$ | Counter before request $i$ | Initially 0, then incremented after each send |

### The numbers on the stage

$$r_A=0,\qquad r_B=1,\qquad r_C=2,\qquad c_3=3$$

The local row counts are therefore $[6,1,1,0]$. The counter advances after sending; it does not measure queue length or request cost.

### Scope

This is the pinned `round_robin_scheduler` behavior with three constructed tokenized requests. The controller does not inspect these prompt sizes when choosing a rank. Request migration and the even alternative layout are not performed by this step.

### Next

Step 3 holds the eight real rows fixed and compares this uneven layout with a constructed even `[2,2,2,2]` layout.

Sources: `sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4`, `python/sglang/srt/managers/data_parallel_controller.py:35-177`, `python/sglang/srt/managers/scheduler.py:405-443`; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dp-attention/readme.md:111-194,214-257`.
