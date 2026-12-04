## Step 1 · Four copies of the same history

**One sentence.** Four GPUs each store all four requests, so 4 GB of unique attention history occupies 16 GB of physical KV cache.

### On the stage

- TP splits one layer's work across GPUs while the same batch reaches every GPU.
- KV cache is the attention history saved for later tokens. This model has one shared compressed history per token, and this TP setup copies it to every GPU.
- Each phase adds the same request to every GPU. A, B, C and D therefore appear four times each.
- Every request has a constructed 1 GB KV total across the whole model. Blue cells are stored copies, not different histories.

### Formula and symbols

$$M_{physical}=R\times K\times G,\qquad M_{unique}=R\times K$$

| Symbol | Meaning | Source |
|---|---|---|
| $R$ | Number of different requests | Four constructed requests A–D |
| $K$ | KV bytes per request across the model | Constructed here: 1 GB |
| $G$ | Number of physical copies per request | Four GPUs in this initial example |
| $M_{physical}$ | KV storage summed across all GPUs | $R\times K\times G$ |
| $M_{unique}$ | KV storage after counting each request once | $R\times K$ |

### The numbers on the stage

$$M_{physical}=4\times1\ \mathrm{GB}\times4=16\ \mathrm{GB}$$

$$M_{unique}=4\times1\ \mathrm{GB}=4\ \mathrm{GB}$$

The phases add 4 GB of physical KV each time: 4, 8, 12 and 16 GB. The final phase still has only 4 GB of unique history.

### Scope

The pinned source calls the shared compressed history MLA's latent entry. A model with enough independent KV heads can shard those heads instead of replicating them. The 16 GB account assumes this initial replicated MLA path; it is not a rule for every model or every current configuration. Weight replicas and temporary buffers are outside this KV-only account.

### Next

Step 2 assigns a different request to each GPU and removes the other three copies of that request.

Sources: `zero-to-sglang/course-material/ch/part3/第4章_横向扩展.md:36-80`; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dp-attention/readme.md:26-58`; `sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4`, `python/sglang/srt/models/deepseek_v2.py:325-465`.

## Step 2 · Different requests, different GPUs

**One sentence.** DP attention assigns one request to each GPU in this example, so each GPU keeps only that request's 1 GB history.

### On the stage

- DP attention means that each GPU runs attention for its own requests. The example still uses the same four GPUs.
- The upper half of every card keeps Step 1's four replicated histories. The lower half changes one GPU at a time.
- When GPU $r$ receives its request, the other three rows become `removed`; only the local request remains blue.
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

This is the initial PR1970 arrangement with DP size equal to TP size. The four workers are the same four GPUs, not sixteen. Requests stay with their attention workers in this account. Request migration, shared prefixes and attention-weight memory are outside this step.

### Next

Step 3 uses the same 1 GB requests and a 4 GB KV budget per GPU to compare request capacity, without inferring throughput.

Sources: `zero-to-sglang/course-material/ch/part3/第4章_横向扩展.md:52-72`; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dp-attention/readme.md:58-95,139-192`; `sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4`, `python/sglang/srt/managers/data_parallel_controller.py:81-110,149-168`.

## Step 3 · Room for more requests, not a speed promise

**One sentence.** Giving each GPU only its local KV leaves room for four local requests per GPU, but this capacity arithmetic says nothing about throughput.

### On the stage

- Both panels use the same 4 GB track for one GPU's KV budget. TP uses all 4 GB. DP starts at 1 GB with Step 2's one local request per GPU.
- The TP panel holds A, B, C and D on every GPU, so the service has four different requests.
- Each phase adds one distinct local request on every GPU. DP KV use grows from 1 to 4 GB per GPU while the service count grows from 4 to 8, 12 and 16.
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

This is a KV-only capacity account with equal-size requests and an even assignment. Attention-weight replicas, temporary buffers, request-length variation, compute and communication can reduce capacity or change time. If the baseline already shards KV rather than replicating it, the fourfold removal does not apply. Throughput could be lower, unchanged, higher or even four times higher; this step supplies no measurement that distinguishes those outcomes.

### Next

Step 4 constructs a mixed local batch and counts the activation rows that prefill, decode and idle workers contribute.

Sources: `zero-to-sglang/course-material/ch/part3/第4章_横向扩展.md:74-88`; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dp-attention/readme.md:14-16,52`.

## Step 4 · Different local batches, different row counts

**One sentence.** The four workers contribute 3, 1, 0 and 2 activation rows because prefill counts prompt positions, decode counts requests and idle has no local request.

### On the stage

- This is a new constructed example, independent of Steps 1–3. The stage names its ownership map: E→rank 0, F→rank 1, G+H→rank 3, and rank 2 idle.
- An activation row holds the current numbers for one token position. Historical KV remains on the request's attention worker. Blue squares show individual activation rows; KV operations are separate text, not blue cards.
- Rank is the GPU worker number. The phases reveal prefill E, decode F, idle and decode G+H. Prefill E writes three new histories; each decode request appends one.
- Idle has zero rows and no local KV work, but its scalar still belongs in the shared count list. Each phase writes one rank's count into all four lists, including rank 2's zero. The completed list is `global_num_tokens = [3,1,0,2]`, totaling six rows.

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

This is the initial scheduler's non-speculative decode rule, not a wall-clock schedule or a universal rule for every later configuration. The stage covers only the scheduler's count all-gather. It does not describe activation padding or make a claim about an all-empty round.

### Next

This chapter closes by naming the six valid rows and showing that every rank receives the count list. It does not describe the activation buffer layout.

Sources: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dp-attention/readme.md:196-257`; `sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4`, `python/sglang/srt/managers/scheduler.py:405-443`.
