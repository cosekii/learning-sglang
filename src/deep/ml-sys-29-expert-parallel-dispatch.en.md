## Step 1 · One token needs experts on two GPUs

**One sentence.** Four tokens each need two expert networks, and expert parallelism places those networks on different GPUs.

### On the stage

- Blue cards are the current token activations: `x0` and `x1` start on GPU 0; `x2` and `x3` start on GPU 1.
- Orange cards are expert weights. GPU 0 owns E0 and E1; GPU 1 owns E2 and E3. The weights do not travel in this chapter.
- The phases place `t0`, `t1`, `t2` and `t3` beside their starting activations. The final phase picks out `t0`: it will need E0 on GPU 0 and E2 on GPU 1.
- The count is four tokens, two choices per token and therefore eight expert jobs. This constructed placement says nothing about elapsed time.

### Formula and symbols

$$J=T\times k,\qquad E=G\times e$$

| Symbol | Meaning | Source |
|---|---|---|
| $T$ | Tokens in the constructed batch | Four: `t0` through `t3` |
| $k$ | Experts selected per token | Two, constructed for this chapter |
| $J$ | Expert jobs in the batch | $T\times k=8$ |
| $G$ | GPUs holding expert weights | Two |
| $e$ | Experts resident on each GPU | Two per GPU |
| $E$ | Routed experts in this example | $G\times e=4$ |

### The numbers on the stage

$$J=4\times2=8,\qquad E=2\times2=4$$

The example gives `t0` one local expert, E0, and one remote expert, E2. Its activation must reach E2, and E2's result must return before `t0` has one output.

### Background

A Mixture of Experts (MoE) layer contains several expert networks. A router selects a few for each token rather than running every expert on every token. Expert parallelism (EP) assigns different experts to different GPUs, so each GPU stores only its share of the expert weights.

This chapter follows one normal DeepEP example. It does not compare EP backends or claim that splitting experts makes the batch faster.

### Next

Step 2 gives the router's constructed top-2 choices and weights for all four tokens.

Sources: [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html) §4.1–4.2, `course-material/ch/part3/第4章_横向扩展.md:90-115`, pinned at `datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`.

## Step 2 · The router chooses experts and weights

**One sentence.** The router selects two experts for each token and gives each selection a routing weight.

### On the stage

- All four token rows start visible. Their expert choices, weights and sums replace the waiting text in order.
- Blue marks a selected expert-and-weight pair. The counter advances from 0 to 8 assignments, two for each revealed row.
- Every row shows `weight 1 + weight 2 = 1`. The final line repeats `4 × 2 = 8` expert assignments.
- The footnote limits this rule to the constructed top-2 output with `renormalize` enabled.

### Formula and symbols

$$w_{i,1}+w_{i,2}=1,\qquad J=T\times k$$

| Symbol | Meaning | Source |
|---|---|---|
| $i$ | Original token index | `t0` through `t3` on this step |
| $w_{i,j}$ | Routing weight for choice $j$ of token $i$ | Constructed values in the row |
| $T$ | Token count | Step 1: four |
| $k$ | Choices per token | Step 1: two |
| $J$ | Total expert assignments | $T\times k=8$ |

### The numbers on the stage

| Token | Selected experts and weights | Sum |
|---|---|---|
| `t0` | E0: 0.6; E2: 0.4 | $0.6+0.4=1$ |
| `t1` | E1: 0.7; E3: 0.3 | $0.7+0.3=1$ |
| `t2` | E0: 0.5; E2: 0.5 | $0.5+0.5=1$ |
| `t3` | E1: 0.2; E3: 0.8 | $0.2+0.8=1$ |

### Background

A routing weight says how much an expert's output contributes. It is not the expert's stored network parameters shown as expert weights in Step 1. Top-$k$ means keeping the $k$ highest-scoring experts for a token. With `renormalize` enabled, the selected weights are divided by their sum, so the two displayed weights sum to one. Other configurations need not normalize them. These rows are constructed outputs, not measured router logits or a claim about one model's default.

### Next

Step 3 uses the expert IDs to place each activation row on the GPUs holding the selected experts.

Sources: `sgl-project/sglang@3008db9c1a4c558c1aef6e1904a190f960c0343b`, `python/sglang/srt/layers/moe/topk.py:38-56,259-324`; [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html) §4.1, `course-material/ch/part3/第4章_横向扩展.md:92-98`.

## Step 3 · Dispatch delivers activations to expert GPUs

**One sentence.** Dispatch gives every selected expert a copy of its token activation, moving only the copies whose expert lives on another GPU.

### On the stage

- The top line names this exchange **All-to-All**: every GPU sends and receives activations. Dispatch delivers those activations to the selected experts' GPUs.
- GPU 0 owns E0 and E1; GPU 1 owns E2 and E3. The static `local` labels identify one same-GPU choice per token.
- Four blue packets move one at a time: `x0→E2`, `x1→E3`, `x2→E0` and `x3→E1`. Their token identities stay attached.
- The final count is four local rows plus four cross-GPU rows, eight expert input rows in total.
- Dispatch also carries expert IDs and routing weights. Attention KV stays with its request; this step does not move or measure it.

### Formula and symbols

$$J=L+R$$

| Symbol | Meaning | Source |
|---|---|---|
| $J$ | Expert input rows after dispatch | Eight assignments from Step 2 |
| $L$ | Rows whose expert is already on the token's GPU | Four local choices in this construction |
| $R$ | Rows that must cross to another GPU | Four remote choices in this construction |

### The numbers on the stage

| Token | Local row | Cross-GPU row |
|---|---|---|
| `t0` | `x0→E0` on GPU 0 | `x0→E2` on GPU 1 |
| `t1` | `x1→E1` on GPU 0 | `x1→E3` on GPU 1 |
| `t2` | `x2→E2` on GPU 1 | `x2→E0` on GPU 0 |
| `t3` | `x3→E3` on GPU 1 | `x3→E1` on GPU 0 |

$$L=4,\qquad R=4,\qquad J=4+4=8$$

### Background

Normal DeepEP dispatches `hidden_states`, `topk_idx` and `topk_weights`, receives their routed copies, then reorders rows by expert. The figure calls `hidden_states` the token activations and calls the IDs and weights routing data. A local choice still needs an expert input row, but it does not need a cross-GPU arrow. The course calls this many-to-many exchange All-to-All communication; typical EP uses it for both dispatch and combine.

### Next

Step 4 runs each expert on its two assigned input rows and keeps the eight outputs separate.

Sources: `sgl-project/sglang@3008db9c1a4c558c1aef6e1904a190f960c0343b`, `python/sglang/srt/layers/moe/ep_moe/token_dispatcher.py:170-216,219-309` and `ep_moe/kernels.py:21-49`; [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html) §4.2, `course-material/ch/part3/第4章_横向扩展.md:100-122`, pinned at `datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`.

## Step 4 · A hot expert makes the other GPU wait

**One sentence.** Two constructed batches with the same eight token rows show why a hot expert leaves the other GPU waiting.

### On the stage

- Both batches use the same layout: one orange cell is one expert output for one token row, and one row takes one equal teaching slot. These slots are not measured time.
- The original routes give each expert two inputs. E0 reads `x0,x2`; E1 reads `x1,x3`; E2 reads `x0,x2`; E3 reads `x1,x3`. Their output cells appear one expert at a time as `f0(x0)`, `f0(x2)` and so on.
- The original summary shows 4 slots per GPU and no waiting.
- The new routes keep eight token rows but change their counts: E0 gets 2, E1 gets 1, E2 gets 4 and E3 gets 1. E2 is the hot expert because it receives the most rows.
- In the matching new-routes panel, GPU 0 fills 3 cells with E0 and E1 outputs, then shows 2 dashed waiting cells. GPU 1 fills all 5 cells with E2 and E3 outputs. The final line says that GPU 0 waits while GPU 1 computes 2 more rows.
- The closing line holds the comparison fixed: both batches have 8 token rows; only their routes change.

### Formula and symbols

$$o_{e,j}=f_e(x_{e,j}),\qquad \bar n=\frac{J}{E}$$

| Symbol | Meaning | Source |
|---|---|---|
| $e$ | Expert ID | E0 through E3 |
| $j$ | Input-row index within one expert | Two rows per expert in the original batch |
| $x_{e,j}$ | Activation row assigned to expert $e$ | Dispatched rows from Step 3 |
| $f_e$ | The selected expert network | Expert weights placed in Step 1 |
| $o_{e,j}$ | One output from that expert | Written as $f_e(x_{e,j})$ on the stage |
| $J$ | Total token rows | Eight in either constructed batch |
| $E$ | Routed experts | Four |
| $\bar n$ | Mean rows per expert | $J/E=8/4=2$ |
| $n_e$ | Actual token rows received by expert $e$ | Original: $(2,2,2,2)$; new batch: $(2,1,4,1)$ |

### The numbers on the stage

| Expert | Original inputs | Original outputs |
|---|---|---|
| E0 | `x0, x2` | `f0(x0), f0(x2)` |
| E1 | `x1, x3` | `f1(x1), f1(x3)` |
| E2 | `x0, x2` | `f2(x0), f2(x2)` |
| E3 | `x1, x3` | `f3(x1), f3(x3)` |

| Expert | New-batch token rows |
|---|---|
| E0 | 2 |
| E1 | 1 |
| E2 | 4 |
| E3 | 1 |

The new batch still has $2+1+4+1=8$ token rows. With one teaching slot per row, GPU 0 needs $2+1=3$ slots and GPU 1 needs $4+1=5$. GPU 0 therefore waits $5-3=2$ slots after finishing its own work.

### Background

The symbol $f_e$ stands for the whole selected expert network, so `f0(x0)` reads as “E0's output for input x0.” Its internal matrix operations are **not expanded in this deep dive**. Normal DeepEP supplies reordered expert rows; the expert computation then produces the outputs consumed by combine.

The course warns that equal numbers of resident experts do not imply equal work. A batch can select one expert more often, leaving other GPUs finished but waiting. The row counts and equal slots above are a constructed demonstration of that mechanism, not a timing measurement or a claim that every row costs the same in a real model.

### Next

Step 5 multiplies every output by its routing weight and forms one weighted per-GPU part for each token.

Sources: [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html) §4.2–4.3, `course-material/ch/part3/第4章_横向扩展.md:100-130`, pinned at `datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`; `sgl-project/sglang@3008db9c1a4c558c1aef6e1904a190f960c0343b`, `python/sglang/srt/layers/moe/ep_moe/token_dispatcher.py:184-216,272-309`.

## Step 5 · Weight each GPU's part before returning it

**One sentence.** Each GPU weights and sums its expert outputs by source token, then the remote per-GPU parts return.

### On the stage

- The top line names **All-to-All** again: every GPU sends and receives weighted parts. This return exchange follows Step 3's dispatch.
- At phase 1, orange labels multiply each displayed expert output by its routing weight. Local parts remain on their GPU.
- Four remote weighted parts return one at a time: to `t0`, `t1`, `t2` and `t3`. No arrow claims that the local part crosses the network.
- Every token has one selected expert per GPU in this example, so each per-GPU part contains one term. Other batches can have more terms in a part.
- The closing example identifies the GPU 1 part for `t0` as `0.4·f2(x0)`. Its GPU 0 part remains visible as `0.6·f0(x0)` beside E0.

### Formula and symbols

$$p_{i,g}=\sum_{e\in S_{i,g}}w_{i,e}f_e(x_i)$$

| Symbol | Meaning | Source |
|---|---|---|
| $i$ | Original token index | The token identity retained by dispatch |
| $g$ | GPU computing a part | GPU 0 or GPU 1 |
| $S_{i,g}$ | Experts selected for token $i$ on GPU $g$ | One expert per GPU per token here |
| $w_{i,e}$ | Routing weight for expert $e$ | Step 2 |
| $f_e(x_i)$ | Expert $e$'s output for token $i$ | Step 4 |
| $p_{i,g}$ | Weighted part for token $i$ on GPU $g$ | Orange local labels and remote output cards on this step |

### The numbers on the stage

| Token | GPU 0 part | GPU 1 part |
|---|---|---|
| `t0` | $p_{0,0}=0.6f_0(x_0)$ | $p_{0,1}=0.4f_2(x_0)$ |
| `t1` | $p_{1,0}=0.7f_1(x_1)$ | $p_{1,1}=0.3f_3(x_1)$ |
| `t2` | $p_{2,0}=0.5f_0(x_2)$ | $p_{2,1}=0.5f_2(x_2)$ |
| `t3` | $p_{3,0}=0.2f_1(x_3)$ | $p_{3,1}=0.8f_3(x_3)$ |

### Background

Normal `combine_a` calls a post-reorder kernel that multiplies selected local expert outputs by their routing weights and sums rows belonging to the same source token. `combine_b` then calls `buffer.combine` with the dispatch handle. The figure shows the resulting per-GPU parts. Typical EP uses All-to-All communication for this return exchange as well as dispatch. Because $|S_{i,g}|=1$ throughout this construction, each part has one visible term; the sum still matters for other batches.

### Next

Step 6 adds each token's local and remote parts to recover one output per original token.

Sources: `sgl-project/sglang@3008db9c1a4c558c1aef6e1904a190f960c0343b`, `python/sglang/srt/layers/moe/ep_moe/token_dispatcher.py:311-359` and `ep_moe/kernels.py:52-83`; [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html) §4.2, `course-material/ch/part3/第4章_横向扩展.md:122`, pinned at `datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`.

## Step 6 · Two weighted parts become one token output

**One sentence.** Adding the local and remote per-GPU parts restores four token outputs, while the next batch still needs timing and per-expert row counts to reveal waiting.

### On the stage

- Four rows reveal one final equation at a time. Each equation contains two weighted terms, one from each GPU.
- The line beneath an equation names the GPU 0 part and GPU 1 part before the single token output.
- The final count is eight expert outputs becoming four token outputs. Expert weights stayed on their assigned GPUs.
- The last panel lists two measurements for a real next batch: time dispatch and combine, then count the actual token rows received by each expert. No measured time appears in this constructed example.
- The panel reuses Step 4's next-batch counterexample: E0 through E3 receive 2, 1, 4 and 1 rows. E2 is hot, so GPU 0 finishes 3 rows and waits 2 slots while GPU 1 computes 5.

### Formula and symbols

$$y_i=p_{i,0}+p_{i,1}=\sum_{g=0}^{1}\sum_{e\in S_{i,g}}w_{i,e}f_e(x_i)$$

| Symbol | Meaning | Source |
|---|---|---|
| $y_i$ | Final output for original token $i$ | Blue output row on this step |
| $p_{i,g}$ | Weighted part from GPU $g$ | Step 5 |
| $S_{i,g}$ | Selected experts for token $i$ on GPU $g$ | One expert per GPU here |
| $w_{i,e}$ | Routing weight | Step 2 |
| $f_e(x_i)$ | Expert output | Step 4 |

### The numbers on the stage

$$y_0=0.6f_0(x_0)+0.4f_2(x_0)$$
$$y_1=0.7f_1(x_1)+0.3f_3(x_1)$$
$$y_2=0.5f_0(x_2)+0.5f_2(x_2)$$
$$y_3=0.2f_1(x_3)+0.8f_3(x_3)$$

Each row has two per-GPU parts, so four rows use all $4\times2=8$ expert outputs and produce four final outputs.

The next-batch counterexample still has $2+1+4+1=8$ token rows. GPU 0 computes $2+1=3$ rows and GPU 1 computes $4+1=5$. With Step 4's equal teaching slots, GPU 0 waits $5-3=2$ slots. These slots explain the dependency; they are not timing measurements.

### Background

This is the mathematical view of the same normal DeepEP path: `combine_a` forms weighted per-GPU parts, and `buffer.combine` completes the return using the saved handle. The pinned SGLang files do not expose DeepEP's internal network reduction, so the figure does not assign that internal operation to a particular GPU.

A real deployment needs two observations alongside memory capacity: the time spent in dispatch and combine, and the actual number of token rows received by each expert. Equal numbers of resident experts do not prove equal work. The panel supplies that checklist and a constructed counterexample, not a benchmark.

The chapter does not compare EP backends, expand expert-internal math or claim a speedup.

### Next

The chapter closes with the full round trip and a checklist for the next batch: router choices, dispatch, expert computation, weighted parts, restored outputs, communication timing and actual per-expert rows.

Sources: `sgl-project/sglang@3008db9c1a4c558c1aef6e1904a190f960c0343b`, `python/sglang/srt/layers/moe/ep_moe/token_dispatcher.py:311-359` and `ep_moe/kernels.py:52-83`; [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html) §4.2–4.3, `course-material/ch/part3/第4章_横向扩展.md:100-130`, pinned at `datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`.
