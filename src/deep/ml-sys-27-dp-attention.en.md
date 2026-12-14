## Step 1 · TP partial sums and copied MLA history

**One sentence.** Row-parallel TP adds four activation partials, while this head-sharded MLA path stores the same latent history on every rank.

### On the stage

- The column-cut panel is a separate two-rank schematic. It splits the weight matrix's output columns. Each rank keeps a different symbolic output slice, $y_0$ or $y_1$, so this cut has no partial sum.
- The row-cut panel splits the weight matrix's input rows and the matching input features. The stage defines $x$ as input numbers and $w$ as toy weights. Rank $r$ multiplies one constructed input scalar by one toy weight scalar to form $p_r$. Phases 1–4 reveal $1,4,9,16$; phase 5 adds them into $30$.
- Phase 6 reveals the latent chain; on phones, the MLA panel replaces the TP panels. DeepSeek-V2 produces one latent K/V vector, meaning compressed attention history, per token. Query heads are the attention parts that read that history, and they share the vector. The chain reads `token A → one latent K/V → four rank copies` for this pinned head-sharded TP path.
- Phases 7–10 copy A, B, C and D onto all four GPUs. A blue cell means one request's constructed KV total across the whole model, not the size of one token's latent vector. Desktop labels each cell `1 GB`. On phones, the copy phase replaces the earlier panels with a request-by-rank matrix, a row-sum line, and the latent chain beside the same shared 1 GB line. The final account is 16 GB of physical KV for 4 GB of unique history.

### Formula and symbols

$$p_r=x_rw_r,\qquad y=\sum_{r=0}^{3}p_r$$

| Symbol | Meaning | Source |
|---|---|---|
| $r$ | One TP rank | Four ranks in this example |
| $x_r$ | Input scalar owned by rank $r$ after splitting the input features | Constructed $x=[1,2,3,4]$ |
| $w_r$ | Toy weight scalar owned by rank $r$ | Constructed $w=[1,2,3,4]$; not a real model weight |
| $p_r$ | Activation partial produced by rank $r$ | $x_rw_r$ |
| $y$ | Scalar output after summing the activation partials | $\sum_rp_r$ |

$$M_{physical}=R\times K\times G$$

$$M_{unique}=R\times K$$

| Symbol | Meaning | Source |
|---|---|---|
| $R$ | Number of different requests | Four constructed requests A–D |
| $K$ | KV bytes per request across the model | Constructed here: 1 GB |
| $G$ | Number of physical copies per request | Four ranks in this pinned example |
| $M_{physical}$ | KV storage summed across all GPUs | $R\times K\times G$ |
| $M_{unique}$ | KV storage after counting each request once | $R\times K$ |

### The numbers on the stage

$$p_0=1\times1=1,\qquad p_1=2\times2=4$$

$$p_2=3\times3=9,\qquad p_3=4\times4=16$$

$$y=1+4+9+16=30$$

$$M_{physical}=4\times1\ \mathrm{GB}\times4=16\ \mathrm{GB}$$

$$M_{unique}=4\times1\ \mathrm{GB}=4\ \mathrm{GB}$$

The copy phases add 4 GB of physical KV each time: 4, 8, 12 and 16 GB. The row example sums activations, not weights.

### Implementation behind the stage

`RowParallelLinear` splits the input dimension and can all-reduce the output partials; `ColumnParallelLinear` splits the output dimension instead (`layers/linear.py:252-389,1001-1146`). In the pinned attention module, `q_b_proj` and `kv_b_proj` use column parallelism while `o_proj` uses row parallelism. Not every TP sublayer performs the same reduction.

For MLA, `kv_a_proj_with_mqa` produces `latent_cache`; the forward path reads that same latent as K and V input (`deepseek_v2.py:502-515`). Head sharding sets `num_local_heads = num_heads // tp_size`, while the attention cache has `num_kv_heads=1` (`:325-465`). DeepSeek-V2's equations generate per-head keys and values from the shared compressed latent $\mathbf{c}_t^{KV}$. The four-copy account belongs to this implementation. It is not a rule that every MLA or TP configuration must replicate KV.

Not expanded in this deep dive: the exact latent width, RoPE, up-projection folding, weight bytes, temporary buffers, and elapsed time.

### Next

Step 2 assigns a different request to each GPU and removes the other three copies of that request.

Sources: [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html), `course-material/ch/part3/第4章_横向扩展.md:19-80`; [DeepSeek-V2 Technical Report §2.1.2](https://arxiv.org/html/2405.04434v5#S2.SS1.SSS2), equations 9–11; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dp-attention/readme.md:26-58`; `sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4`, `python/sglang/srt/layers/linear.py:252-389,641-700,1001-1146` and `python/sglang/srt/models/deepseek_v2.py:325-465,502-515`.

## Step 2 · Different requests, different GPUs

**One sentence.** DP attention assigns one request to each GPU in this example, so each GPU keeps only that request's 1 GB history.

### On the stage

- DP attention means that each GPU runs attention for its own requests. Rank is the GPU worker number. The same four GPUs later use TP for MLP/MoE, the matrix block after attention and its expert-routed form.
- The stage defines a decoder layer as attention plus the next matrix block. Beside the path, it defines activation as current numbers, all-gather as sending every local activation to every GPU, and local slice as the GPU's own rows. The path reads `local attention (DP) → activation all-gather → TP MLP/MoE → local slice → next local attention`.
- Desktop shows every card's TP copies above its DP rows. Phones show one GPU card at a time to keep the path, caption and controls together. When GPU $r$ receives its request, the other three rows become `removed` or dim crosses; only the local request remains blue.
- The aggregate counter starts at 16 GB and drops by 3 GB per assignment, ending at 4 GB.

### Formula and symbols

$$M_p=16-3p,\qquad M_{dp}=\sum_{r=0}^{3}K_r$$

| Symbol | Meaning | Source |
|---|---|---|
| $p$ | Requests assigned so far | Phases 0–4 on the stage |
| $M_p$ | Physical KV after $p$ assignments | $16-3p$ |
| $K_r$ | KV kept on GPU $r$ after assignment | One local request, 1 GB |
| $M_{dp}$ | Total physical KV after all assignments | Sum over four GPUs |

### The numbers on the stage

| Assigned requests $p$ | Physical KV $16-3p$ |
|---:|---:|
| 0 | 16 GB |
| 1 | 13 GB |
| 2 | 10 GB |
| 3 | 7 GB |
| 4 | 4 GB |

Finally, $M_{dp}=1+1+1+1=4$ GB. Each assignment removes three extra copies of one 1 GB request, not 3 GB of different history.

### Scope

This is the initial PR1970 arrangement with DP size equal to TP size. The controller sets `tp_rank = dp_rank`, so the four workers are the same four GPUs, not sixteen. In the decoder's DP branch, `all_gather` collects activations, `self.mlp` computes them, and `[start_idx:end_idx]` restores the local slice. Requests stay with their attention workers in this account. Request migration, shared prefixes and attention-weight memory are outside this step.

### Next

Step 3 uses the same 1 GB requests and a 4 GB KV budget per GPU to compare request capacity, without inferring throughput.

Sources: [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html), `course-material/ch/part3/第4章_横向扩展.md:52-72`; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dp-attention/readme.md:58-95,139-192`; `sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4`, `python/sglang/srt/managers/data_parallel_controller.py:81-110,149-168` and `python/sglang/srt/models/deepseek_v2.py:650-678`.

## Step 3 · Room for more requests, not a speed promise

**One sentence.** Giving each GPU only its local KV leaves room for four local requests per GPU, but this capacity arithmetic says nothing about throughput.

### On the stage

- The decoder map stays visible before the capacity account. KV remains with the local attention owner, but current activations still cross GPUs for `activation all-gather → TP MLP/MoE → local slice → next local attention`.
- Desktop's two panels use the same 4 GB track for one GPU's KV budget. TP uses all 4 GB. DP starts at 1 GB with Step 2's one local request per GPU. Phones use one compact panel with the same TP track and four DP tracks.
- The TP panel holds A, B, C and D on every GPU, so the service has four different requests. Each phase adds one distinct local request on every GPU. DP KV use grows from 1 to 4 GB per GPU while the service count grows from 4 to 8, 12 and 16.
- The final lines compare `4 → 16 different requests` with `capacity ×4 · throughput = ?`.

### Formula and symbols

$$Q_{dp}=G\times\frac{B}{K}$$

| Symbol | Meaning | Source |
|---|---|---|
| $G$ | Number of GPUs with local request sets | Four in this example |
| $B$ | KV budget per GPU | Constructed here: 4 GB |
| $K$ | KV required by one request | Constructed here: 1 GB |
| $Q_{dp}$ | Different requests the service can hold under these assumptions | $G\times B/K$ |

### The numbers on the stage

$$Q_{dp}=4\times\frac{4\ \mathrm{GB}}{1\ \mathrm{GB}}=16$$

The TP baseline has only four different requests because every GPU repeats the same A–D. DP can hold four local requests on each of four GPUs. The budget divides exactly, so no flooring rule is needed in this example.

### Scope

This is a KV-only capacity account with equal-size requests and an even assignment. Removing KV replicas does not remove the activation exchange shown in the decoder map; this step measures neither its bytes nor its time. Attention-weight replicas, temporary buffers, request-length variation and compute can also reduce capacity or change time. If the baseline already shards KV rather than replicating it, the fourfold removal does not apply. Throughput could be lower, unchanged, higher or even four times higher; this step supplies no measurement that distinguishes those outcomes.

### Next

Step 4 constructs a mixed local batch and counts the activation rows that prefill, decode and idle workers contribute.

Sources: [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html), `course-material/ch/part3/第4章_横向扩展.md:74-88`; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dp-attention/readme.md:14-16,52,73-95`; `sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4`, `python/sglang/srt/models/deepseek_v2.py:668-676`.

## Step 4 · Different local batches, different row counts

**One sentence.** The four workers contribute 3, 1, 0 and 2 activation rows because prefill counts prompt positions, decode counts requests and idle has no local request.

### On the stage

- This is a new constructed example, independent of Steps 1–3. The stage names its ownership map: E→rank 0, F→rank 1, G+H→rank 3, and rank 2 idle. Rank is the GPU worker number, and the same four GPUs perform DP attention and TP MLP/MoE.
- The decoder map precedes the row counts. This step highlights `activation all-gather` between local attention and TP MLP/MoE; the local slice returns to the next local attention.
- An activation row holds the current numbers for one token position. Historical KV remains on the request's attention worker. Desktop uses blue squares for individual activation rows; phones use one rank card with the same row count and KV operations in text.
- The phases reveal prefill E, decode F, idle and decode G+H. Prefill E writes three new histories; each decode request appends one. Idle has zero rows and no local KV work, but its scalar still belongs in the shared count list. Each phase writes one rank's count into all four lists, including rank 2's zero. The completed list is `global_num_tokens = [3,1,0,2]`, totaling six rows.

### Formula and symbols

$$n_r=\begin{cases}e_r,&\text{prefill}\\b_r,&\text{decode}\\0,&\text{idle or no local batch}\end{cases},\qquad N=\sum_{r=0}^{3}n_r$$

| Symbol | Meaning | Source |
|---|---|---|
| $r$ | GPU worker rank | 0–3 in this constructed batch |
| $e_r$ | Prompt positions in a prefill batch | Three for request E |
| $b_r$ | Requests in a decode batch | F has 1; G+H has 2 |
| $n_r$ | New activation rows contributed by rank $r$ | Scheduler's mode-specific token count |
| $N$ | Total valid rows before padding | Sum of the four counts |

### The numbers on the stage

| Rank | Mode | $n_r$ | Local KV work |
|---:|---|---:|---|
| 0 | Prefill E | $e_0=3$ | Write three new histories |
| 1 | Decode F | $b_1=1$ | Read F and append one |
| 2 | Idle | 0 | No local KV work |
| 3 | Decode G+H | $b_3=2$ | Read G and H; append one to each |

Thus $N=3+1+0+2=6$. The empty local-batch case maps to the same zero as the visible idle row.

### Scope

This is the initial scheduler's non-speculative decode rule, not a wall-clock schedule or a universal rule for every later configuration. The decoder map previews the activation all-gather and TP work that Steps 5–6 expand. This step itself covers only the scheduler's count all-gather. It does not describe activation padding or make a claim about an all-empty round.

### Next

Step 5 uses the same counts to pad four local tensors, gather them into four 12-row buffers and keep the six valid rows in rank order.

Sources: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dp-attention/readme.md:196-257`; `sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4`, `python/sglang/srt/managers/scheduler.py:405-443`, `python/sglang/srt/managers/data_parallel_controller.py:149-168` and `python/sglang/srt/models/deepseek_v2.py:668-676`.

## Step 5 · Pad, gather, then remove the padding

**One sentence.** Every local tensor is padded to three rows, all four GPUs receive every padded tensor, and the six valid rows are compacted in rank order.

### On the stage

- The local cards reuse Step 4's `[3,1,0,2]` counts. `max(3,1,0,2)=3`, so each tensor needs three slots. The padding counts are 0, 2, 3 and 1.
- Blue cells are real activation rows; grey cells are padding. Hidden size is 2 and each BF16 number takes 2 bytes, so one row occupies 4 bytes.
- Each phase after padding names one sender and fills that sender's three cells in every GPU's `gathered_buffer`. Rank 2 contributes three grey cells.
- The buffers have 12 rows each. Removing padding leaves `E1,E2,E3,F,G,H` in rank order: six real rows and six padding rows in the buffers.

### Formula and symbols

$$L=\max_r n_r,\qquad B_{buffer}=L\times G\times H\times b,\qquad B_{valid}=N\times H\times b$$

| Symbol | Meaning | Source |
|---|---|---|
| $n_r$ | Valid rows from rank $r$ | Step 4: 3, 1, 0, 2 |
| $L$ | Padded rows per local tensor | $\max(3,1,0,2)=3$ |
| $G$ | Number of GPUs and padded tensors | Four |
| $H$ | Numbers in each activation row | Constructed hidden size 2 |
| $b$ | Bytes per BF16 number | 2 bytes |
| $N$ | Valid rows across the batch | $3+1+0+2=6$ |
| $B_{buffer}$ | Padded buffer bytes on each GPU | $L\times G\times H\times b$ |
| $B_{valid}$ | Bytes after removing padding | $N\times H\times b$ |

### The numbers on the stage

$$B_{buffer}=3\times4\times2\times2\ \mathrm B=48\ \mathrm B$$

$$B_{valid}=6\times2\times2\ \mathrm B=24\ \mathrm B$$

There are $3\times4-6=6$ padding rows. The valid order is rank 0's E1–E3, rank 1's F and rank 3's G,H; rank 2 contributes no valid row.

### Scope

These are tensor and buffer sizes, not measured network traffic or elapsed time. The count list has four entries, including idle's zero, so `max` has a value. An all-zero list would have `max=0`; its execution path is outside this example.

### Next

Step 6 maps the six valid rows through the real dense FFN's matrix shards, then uses toy scalars to check the same reduce-and-slice order, including rank 2's empty slice.

Sources: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dp-attention/readme.md:259-355`; `sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4`, `python/sglang/srt/model_executor/forward_batch_info.py:218-235`, `python/sglang/srt/models/deepseek_v2.py:535-563`.

## Step 6 · Real FFN partials, toy reduce, local slices

**One sentence.** The dense FFN's row-parallel `down_proj` produces one 6-row activation partial per rank, all-reduce adds those outputs, and each rank keeps its own slice.

### On the stage

- The real dense-FFN panel starts with column-parallel `gate_up_proj`, glossed as the first FFN matrix. It gives each rank a different intermediate slice, so this projection has no rank sum. A local value change then produces the activation slice $X_r[6,h/4]$. The stage defines $h$ as the full matrix width in this shape sketch and $P_r$ as a 6-row activation partial.
- Row-parallel `down_proj` is the last FFN matrix, and $W_r$ is this rank's weight shard. It computes $X_r[6,h/4]\times W_r[h/4,h]\rightarrow P_r[6,h]$. Every $P_r$ contains six rows of activation outputs on one rank. Four visible chips pair $P_0$–$P_3$ with the four toy partials.
- All-reduce computes $Y=P_0+P_1+P_2+P_3$. Every rank receives the summed activation output; the weights are not summed.
- The toy panel is an analogue for the same reduce-then-slice order, not a real FFN weight matrix. Every toy $p_r=(r+1)x$ stands for a real $P_r$. It starts with `x=[1,2,3,4,5,6]`, mapped to Step 5's `E1,E2,E3,F,G,H`, and reduces to `y=10x`.
- The stage defines `start = sum of earlier row counts` and `end = start + own row count`. Local slices are `[0,3)`, `[3,4)`, `[4,4)` and `[4,6)`, containing `[10,20,30]`, `[40]`, `[]` and `[50,60]`. Rank 2 joined the reduction despite having no output row. The next decoder layer consumes each local slice; historical KV stays with its owner.

### Formula and symbols

$$X_r[6,h/4]\times W_r[h/4,h]\rightarrow P_r[6,h]$$

$$Y=\sum_{r=0}^{3}P_r=P_0+P_1+P_2+P_3$$

$$p_{r,j}=w_r x_j,\qquad y_j=\sum_{r=0}^{3}p_{r,j}=\left(\sum_{r=0}^{3}w_r\right)x_j$$

$$s_r=\sum_{k<r}n_k,\qquad e_r=s_r+n_r$$

| Symbol | Meaning | Source |
|---|---|---|
| $X_r$ | Rank $r$'s local activation slice after `gate_up_proj` and `act_fn` | 6 rows by $h/4$ columns |
| $W_r$ | Rank $r$'s row-parallel `down_proj` weight shard | $h/4$ rows by $h$ columns |
| $P_r$ | Rank $r$'s 6-row activation partial | $X_rW_r$ |
| $Y$ | Reduced activation output on every rank | $\sum_rP_r$ |
| $h$ | Full matrix width in the stage's shape sketch | Defined on the stage |
| $x_j$ | Toy scalar in valid row $j$ | 1, 2, 3, 4, 5, 6 |
| $w_r$ | Toy scalar shard on rank $r$ | 1, 2, 3, 4 |
| $p_{r,j}$ | Toy analogue of one entry in $P_r$ | $w_r x_j$ |
| $y_j$ | Toy reduced output for row $j$ | Sum of four toy partials |
| $n_r$ | Valid rows owned by rank $r$ | Step 4: 3, 1, 0, 2 |
| $s_r,e_r$ | Start and end indices for the local slice | Prefix sum and $s_r+n_r$ |

### The numbers on the stage

The matrix shapes preserve all six valid rows on every rank. Four input slices of width $h/4$ produce four activation partials of shape $[6,h]$; their sum has the same $[6,h]$ shape. The weights themselves are not summed.

$$y_j=(1+2+3+4)x_j=10x_j$$

| Rank | Start arithmetic | Slice | Values | Rows |
|---:|---|---|---|---:|
| 0 | $0=0$ | $[0,3)$ | 10, 20, 30 | 3 |
| 1 | $3=3$ | $[3,4)$ | 40 | 1 |
| 2 | $3+1=4$ | $[4,4)$ | Empty | 0 |
| 3 | $3+1+0=4$ | $[4,6)$ | 50, 60 | 2 |

The six outputs are produced before any local slice. Rank 2's empty interval has equal start and end indices, not a missing reduction.

### Scope

The stage uses one symbol $h$ for both full matrix widths to keep the sharding visible. The pinned dense MLP names the down projection's full input width `intermediate_size` and its output width `hidden_size`; they need not be equal. Its `act_fn` is `SiluAndMul`; the stage names only the resulting local value change, not this code identifier. The scalar example checks data movement, not real FFN weights, shapes or timing. The pinned MoE also reduces activation outputs, but its expert internals are not expanded. The initial implementation slices locally, not with a second scatter collective. Historical-KV migration is not expanded.

### Next

Step 7 places the 12 GB KV saving beside the remaining attention-weight copies, padded gather buffers and reduction dependency. It closes without inferring a speedup.

Sources: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dp-attention/readme.md:73-95,320-355`; `sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4`, `python/sglang/srt/models/deepseek_v2.py:57-88,91-158,668-674`, `python/sglang/srt/layers/linear.py:252-389,1001-1146`.

## Step 7 · The KV saving and its costs

**One sentence.** DP attention removes 12 GB of replicated KV in this example, but it copies more attention weights and adds two all-gathers plus six padding rows per GPU.

### On the stage

- The same four GPUs and weight vocabulary stay visible: a shard is one weight piece, while a full copy is the whole weight matrix.
- The KV bars use one 16 GB scale. DP changes from 16 GB to 4 GB, leaving `16 − 4 = 12 GB saved`.
- The projection table compares TP with DP and names what each projection makes. `q_a+kv_a · inputs` stays `full copy → full copy`; `q_b/q_proj · queries` and `kv_b · keys+values` change `shard → full copy`; `o_proj · output` changes `shard + reduce → full · no reduce`.
- The mechanism table changes count all-gather `no → yes`, activation all-gather `no → yes`, and padding `0 → 6 rows · 24 B per GPU`. FFN reduction stays `yes · 4/4 → yes · 4/4` because the FFN weights remain TP-sharded.
- The closing question fixes local rows `[6,1,1,0]` and 24 gathered rows per GPU, then asks how many are padding. Chapter 28 Step 1 answers that count.

### Formula and symbols

$$\Delta M=M_{tp}-M_{dp}$$

| Symbol | Meaning | Source |
|---|---|---|
| $\Delta M$ | Physical KV removed by DP attention | The two KV bars |
| $M_{tp}$ | Physical KV under the replicated TP example | Step 1: 16 GB |
| $M_{dp}$ | Physical KV after requests receive local owners | Step 2: 4 GB |

### The numbers on the stage

$$\Delta M=16\ \mathrm{GB}-4\ \mathrm{GB}=12\ \mathrm{GB}$$

The projection names on the stage are shortened. `q_a_proj` compresses the hidden input for queries when `q_lora_rank` is present; `kv_a_proj_with_mqa` produces the shared latent K/V input. `q_b_proj` then produces per-head queries from that compressed query input. Without `q_lora_rank`, `q_proj` produces the queries directly, so these two names are alternatives rather than two projections in one configuration. `kv_b_proj` holds the per-head key and value projection weights. `o_proj` maps attention output back to the layer's hidden width.

This table gives their pinned implementations and the mechanism transitions.

| Projection or mechanism | TP attention | DP attention |
|---|---|---|
| `q_a_proj`, when `q_lora_rank` is present | `ReplicatedLinear` | `ReplicatedLinear` |
| `kv_a_proj_with_mqa` | `ReplicatedLinear` | `ReplicatedLinear` |
| `q_b_proj`, or `q_proj` without `q_lora_rank` | `ColumnParallelLinear` | `ReplicatedLinear` |
| `kv_b_proj` | `ColumnParallelLinear` | `ReplicatedLinear` |
| `o_proj` | `RowParallelLinear`; output reduction **yes** | `ReplicatedLinear`; output reduction **no** |
| Count all-gather | **no** | **yes** |
| Activation all-gather | **no** | **yes** |
| Padding rows per GPU | **0** | **6** |
| FFN reduction | **yes**, all four partials | **yes**, all four partials |

### Worked numbers behind the stage

Step 5 constructed each BF16 activation row as $2\times2=4$ bytes. Its six DP padding rows therefore occupy $6\times4=24$ bytes per GPU, matching the final table. This is buffer size, not measured network traffic.

### Scope

`ReplicatedLinear` does not describe both modes wholesale. It covers `q_a_proj` and `kv_a_proj_with_mqa` in both modes, but covers `q_b_proj` or `q_proj`, `kv_b_proj` and `o_proj` only in the DP-attention branch. The TP branch uses `ColumnParallelLinear` for the first two and `RowParallelLinear` for `o_proj`. Weight bytes, network traffic, elapsed time, collective duration and throughput were not measured.

### Next

The closing question asks for the padding count when local rows are `[6,1,1,0]` and each GPU gathers 24 rows. Chapter 28 Step 1 answers `24 − 8 = 16`, then follows A, B and C through round-robin assignment and compares a separate even batch.

Sources: [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html), §§3.2, 3.3 and 6; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dp-attention/readme.md:73-95,275-355`; `sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4`, `python/sglang/srt/models/deepseek_v2.py:325-442,535-563,668-674`, `python/sglang/srt/managers/scheduler.py:405-443`.
