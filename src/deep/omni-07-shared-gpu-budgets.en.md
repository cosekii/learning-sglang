## Step 1 · Reject an oversized declaration, then see why KV grows

> **In one sentence:** Placement rejects a 92-GiB declaration before spawn; KV reuses old attention results, grows with each token and sums every live context before the separate card split.

### What the picture shows

- The upper panel is the failing unit test in `test_placement.py`; the middle panel and lower bar are separate constructed examples. They are not three moments in one configuration. The upper panel shows pre-aggregated totals from the test's `preprocess` and `thinker` stages, not their individual declarations.
- The first held phase shows the unit test's inputs: an 80-GiB card, a 0.90 fraction and a 20-GiB reserve. `spawn` means starting worker processes. A reserve is the stage footprint set aside in bytes. `gpu_memory_fraction` means the bytes assigned to one purpose divided by total card bytes.
- The second phase forms $0.90\times80+20=92$ GiB. The declaration exceeds the card by 12 GiB, so `validate_gpu_capacity()` rejects it before spawn. This is not a production incident or a runtime OOM. Phones then collapse the ruler into the same compact rejection record.
- The third phase narrows the KV example to one head: one group of k and v columns. A real model has many such groups in each layer. Attention is the model operation that lets token 101 use earlier tokens. The arrow from token 101 points to the orange box of 100 saved key-and-value pairs for tokens 1–100; attention reuses them instead of recomputing those old keys and values.
- The fourth phase appends token 101's own $k_{101}$ and $v_{101}$. The same one-group cache now holds $100+1=101$ pairs. A later token repeats this read-and-append routine.
- The fifth phase adds the byte budget. A live context is a request that is still generating. Contexts A and B belong to one constructed model with $b$ bytes of KV per token, so their 101 and 50 tokens give $101b+50b=151b$. The label `not fixed 96 KB` prevents another model's Qwen example from becoming a universal per-token value.
- The sixth phase introduces the separate 80-GiB card. The seventh fills 60 GiB with blue weights. The eighth fills the remaining 20 GiB with the orange KV budget. The ninth divides both parts by the same total. Blue means weights and orange means saved KV or its budget. Token 101, its arrow and the upper rejection stay neutral.

### Work through the numbers

For the unit test, let card capacity be $C=80\,\mathrm{GiB}$, the failing fraction be $f_f=0.90$, and reserve bytes be $R=20\,\mathrm{GiB}$:

$$D_f=f_fC+R=0.90\times80+20=92\,\mathrm{GiB}$$

$$O=D_f-C=92-80=12\,\mathrm{GiB}$$

For live context $c$, let $n_c$ be its saved token count and $b_c$ its model's KV bytes per token. The total live KV bytes are:

$$K_{live}=\sum_{c\in\mathcal L}n_cb_c$$

The per-token value comes from the model layout, not from a universal constant:

$$b_c=2L_cH_{kv,c}d_{head,c}e_c$$

The leading 2 counts K and V. $L_c$ is the layer count, $H_{kv,c}$ the KV-head count per layer, $d_{head,c}$ the stored values per head and $e_c$ the bytes per stored value. An empty live set gives $K_{live}=0$; a context with $n_c=0$ contributes zero.

The constructed A/B example uses one model, so $b_A=b_B=b$:

$$K_{live}=101b+50b=(101+50)b=151b$$

For the separate card split, let weights be $W=60\,\mathrm{GiB}$:

$$K_{card}=C-W=80-60=20\,\mathrm{GiB}$$

$$f_W=\frac{W}{C}=\frac{60}{80}=75\%,\qquad f_K=\frac{K_{card}}{C}=\frac{20}{80}=25\%$$

$$f_W+f_K=75\%+25\%=100\%$$

| Symbol | Meaning | Source |
|---|---|---|
| $C$ | Total memory on each teaching card | Unit test and separate constructed card: 80 GiB |
| $f_f$ | Failing total fraction in the unit test | Test value: 0.90 |
| $R$ | Same-GPU <code>total_reserve_<wbr>bytes</code> | Test value: 20 GiB |
| $D_f,O$ | Combined declaration and its overflow | 92 GiB and 12 GiB |
| $\mathcal L$ | Requests still generating | Live-context definition on this slide |
| $n_c$ | Saved tokens in context $c$ | Constructed A = 101 and B = 50 |
| $b_c$ | KV bytes per token for context $c$'s model | $2L_cH_{kv,c}d_{head,c}e_c$ |
| $K_{live}$ | KV bytes summed over all live contexts | $101b+50b=151b$ |
| $W$ | Memory occupied by model weights | Separate constructed value: 60 GiB |
| $K_{card}$ | KV budget left after weights | 80 GiB minus 60 GiB |
| $f_W,f_K$ | Weight and KV-budget fractions of the card | 75% and 25% |

The 90% unit-test fraction is not the separate card's 75% weight fraction. The card subtraction includes only weights and KV; real reserves and other consumers can remain. The 20-GiB card allowance and $K_{live}=151b$ answer different questions: one is configured room, the other is saved payload inside that room.

### How this relates to placement

`StagePlacementPlanner` collects GPU-resident stage entries, and `build_gpu_placement()` sums their fractions separately from KV bytes and reserve bytes. `validate_gpu_capacity()` converts the combined fraction and reserve to bytes, then raises before spawn when that declaration exceeds physical memory.

### Boundaries and sources

The 90%, 20-GiB reserve and 80-GiB card in the upper panel come from a public unit test. The 100→101 decode states, A/B live contexts and 60/20-GiB card split are constructed for readable arithmetic. No panel measures a model checkpoint, token cap, `nvidia-smi` reading or runtime allocator. Learning SGLang Ch. 3 Steps 6–7 establishes the read-and-append KV routine, and Ch. 3 Step 9 derives per-token bytes from layers, KV heads, head size and element bytes. Qwen's 96 KB in Learning SGLang Ch. 19 Step 4 belongs to that model's layout; it is not reused here.

- <code>tests/unit_test/<wbr>pipeline/<wbr>test_placement.py:125-177</code>: the 80-GiB card, 0.90 and 0.50 fractions, 20-GiB reserve and two-GiB KV pool.
- `sglang_omni/config/placement.py:73-104`: per-stage GPU entries and plan construction.
- `sglang_omni/config/placement.py:124-174`: combined-byte rejection before spawn and the independent KV lower-bound check.
- `sglang_omni/config/placement.py:252-286`: separate same-GPU sums for fractions, KV bytes and reserves.

Line numbers refer to <code>origin/main@<wbr>db7cbf39ccffde7f95b81c2dcc7da1b52a5c0bb6</code>.

### Next

Step 2 compares 50% and 90% with the same reserve and card. It also separates the combined declaration check from the KV-pool check.

## Step 2 · Sum stage declarations, then run two capacity checks

> **In one sentence:** Placement sums per-stage fractions, reserves and KV pools before checking the combined declaration and the KV total against the card.

### What the picture shows

- The top card reads the two declarations shared by the paired unit tests. `preprocess` has fraction 0.50 in the passing test or 0.90 in the failing test, with no reserve or KV. `thinker` has no fraction, a 20-GiB reserve and a two-GiB KV pool.
- The symbol $f$ belongs to one stage's purpose fraction. $F$ is the same-GPU sum of those fractions, $R$ is the reserve sum and $K$ is the KV sum. $C$ is card bytes and $D$ is the combined declaration. A missing fraction contributes zero to $F$. The constructed decomposition has $K$ inside $R$; other configurations can have KV without a reserve, so the validator checks $K$ independently.
- The second held phase forms $F=f+0$, $R=0+20$ and $K=0+2$. It also shows a constructed reserve decomposition: 18 GiB of non-KV stage bytes plus two GiB of KV makes the same 20-GiB reserve. Non-KV means the other stage bytes. The tests supply 20 and two; the 18-GiB split is derived teaching arithmetic, not another source field.
- The third phase forms the passing bar and the fourth forms the failing bar. Blue is $fC$, orange is the 20-GiB reserve and the dashed line is the 80-GiB physical limit. Both neutral tracks span 0–92 GiB. The blue segments show 40 and 72 GiB, and the orange segments show 20 GiB.
- Both tests also show $K=2\leq80$. This separate KV check passes in both cases. It cannot cancel the failing combined declaration.
- The last phase is a separate formula construction. Stages A and B each declare 50% plus 20 GiB. Their inputs and sums remain visible beside $D=120$ GiB. This is one combined placement check, not two sequential admissions.

### Work through the numbers

Let $C=80\,\mathrm{GiB}$ be physical capacity. For either unit test, the planner first sums the two stage records:

$$F=f+0=f$$

$$R=0+20=20\,\mathrm{GiB}$$

$$K=0+2=2\,\mathrm{GiB}$$

The constructed reserve decomposition is:

$$R=R_n+K=18+2=20\,\mathrm{GiB}$$

The combined declaration uses $F$ and $R$, without adding $K$ again:

$$D=FC+R$$

For $f=0.50$:

$$D_p=0.50\times80+20=40+20=60\,\mathrm{GiB}$$

$$H=C-D_p=80-60=20\,\mathrm{GiB}$$

For $f=0.90$:

$$D_f=0.90\times80+20=72+20=92\,\mathrm{GiB}$$

$$O=D_f-C=92-80=12\,\mathrm{GiB}$$

The independent KV check is:

$$K=2\leq C=80\,\mathrm{GiB}$$

For the separate two-stage construction:

$$F_c=0.50+0.50=1.00=100\%$$

$$R_c=20+20=40\,\mathrm{GiB}$$

$$D_c=F_cC+R_c=1.00\times80+40=120\,\mathrm{GiB}$$

$$O_c=D_c-C=120-80=40\,\mathrm{GiB}$$

| Symbol | Meaning | Source |
|---|---|---|
| $C$ | Teaching card's physical capacity | Monkeypatched: 80 GiB |
| $f$ | One `preprocess` purpose fraction | 0.50 or 0.90 in the paired tests |
| $F$ | Same-GPU sum of stage fractions | `build_gpu_placement()` adds each declared fraction |
| $R$ | Same-GPU <code>total_reserve_<wbr>bytes</code> sum | Zero from `preprocess` plus 20 GiB from `thinker` |
| $K$ | Same-GPU KV-byte sum | Zero from `preprocess` plus two GiB from `thinker` |
| $R_n$ | Other stage bytes inside the reserve | Constructed: $20-2=18$ GiB |
| $D$ | Combined declaration in the byte domain | $FC+R$ |
| $H,O$ | Passing headroom and failing overflow | Subtraction against the 80-GiB limit |
| $F_c$ | A/B constructed fraction total; $R_c$, $D_c$ and $O_c$ are the matching reserve, declaration and overflow | Two declarations of 50% plus 20 GiB each |

### What the two checks do

`build_gpu_placement()` sums fractions, KV bytes and reserve bytes in separate fields. When physical device bytes are available, `validate_gpu_capacity()` computes `declared = total_fraction × total_memory_bytes + total_reserve_bytes`. If a reserve exists and this sum exceeds the card, it raises before spawn.

The validator then checks whether `total_kv_cache_bytes` alone exceeds physical memory. This lower-bound check applies even when no stage declares a total reserve. If device metadata is unavailable, physical-capacity validation is skipped.

### Boundaries and sources

The declarations and 60/92-GiB comparisons come from public unit tests. The 18-GiB reserve decomposition and the A/B 120-GiB case are constructed arithmetic. Neither construction represents a production incident, sequential admissions or a runtime measurement. TP per-rank accounting and replica expansion stay outside this figure.

- <code>tests/unit_test/<wbr>pipeline/<wbr>test_placement.py:125-177</code>: the two stage declarations, 80-GiB card, fractions 0.90 and 0.50, 20-GiB reserve and two-GiB KV pool.
- `sglang_omni/config/placement.py:124-174`: combined-byte rejection and the independent KV lower-bound check.
- `sglang_omni/config/placement.py:252-286`: per-stage iteration and the separate same-GPU fraction, KV and reserve sums.
- `docs/basic_usage/mps_dp.md:62-69`: pre-spawn byte validation and mutual exclusion of KV bytes and token caps.

Line numbers refer to <code>origin/main@<wbr>db7cbf39ccffde7f95b81c2dcc7da1b52a5c0bb6</code>.

### Next

Step 3 follows one KV byte declaration into the stage factory. Exactly one engine must consume it: neither zero nor two consumers is valid.

## Step 3 · A KV byte budget has exactly one consumer

> **In one sentence:** A factory-built stage gives one SGLang engine its KV pool; zero consumers fail at scope exit, and a second consume call fails immediately.

### What the picture shows

- The top lines define the roles. A stage is a runtime unit, and its factory is the code that builds it. Its SGLang engine runs the model and allocates one KV pool. A KV cache stores previously computed token keys and values. The teaching declaration is `engine.kv_cache_bytes=2 GiB`.
- The valid-startup panel follows one factory scope in order. The first held phase reads the declaration. The second builds the SGLang engine. During that construction, the third phase consumes the declaration once, sets `consumed=true` and delivers two GiB to the engine's KV pool. The fourth phase reaches scope exit and verifies `consumed=true`; the last phase starts.
- The two lower panels are independent alternatives, not later moments in the valid run. In the no-engine case, the factory returns without an engine. Scope exit then reads `consumed=false` and raises the unconsumed-budget error. No engine starts.
- In the second-engine case, engine 1 has already consumed the declaration and set the flag. When the factory constructs engine 2, its second `consume()` call raises at that call. The orange `no second KV pool` line is an explicit rejected outcome, not another allocated pool.
- Blue marks the one successful consumption in the valid panel. Orange marks the two startup errors. The other lifecycle boxes stay neutral. Phones keep the same five events in compact rows and place the alternatives side by side; the second engine's construction and its failed consume call remain on separate final rows. This is startup configuration delivery, not request-time sharing of one KV pool among engines.

### Work through the numbers

Let declared bytes be $B=2\,\mathrm{GiB}$. The number of consuming engines is $n$.

The valid condition is:

$$n=1$$

The valid delivered budget is:

$$D=nB=1\times2=2\,\mathrm{GiB}$$

The two teaching failures are:

$$n=0\Rightarrow\text{unconsumed budget error}$$

$$n=2\Rightarrow\text{second consumption error}$$

| Symbol | Meaning | Source |
|---|---|---|
| $B$ | One engine KV pool declared by the stage | Teaching value: 2 GiB |
| $n$ | Engines attempting consumption in one scope | Panels show 0, 1 and 2 |
| $D$ | KV bytes delivered in the valid case | One engine × 2 GiB |
| consumed | Whether engine construction claimed the budget | <code>StageKvBudget.<wbr>consumed</code> |

Rejecting $n=2$ does not wait to compute $2B=4\,\mathrm{GiB}$ and compare it with the card. It fails at the second claim, preventing one declaration from funding two full pools.

### How the scoped handoff works

The stage worker calls its stage factory inside `stage_kv_cache_budget()`. That context stores a `StageKvBudget` in thread-local state for this one factory invocation. The factory constructs the stage's runtime objects; an SGLang engine is the object that runs inference and owns the KV pool.

At the SGLang infrastructure engine-construction choke point, `consume_stage_kv_cache_bytes()` reads the active budget. The first call marks it consumed and returns the declared bytes to the engine configurator, which uses them for that engine's KV pool. A second call in the same scope raises immediately, before a second engine can size another full pool from the same declaration.

When the factory invocation ends, the context's `finally` clears the active thread-local budget. Scope exit then checks the saved record's `consumed` flag. If no engine consumed the declaration, it raises instead of silently ignoring a configuration guarantee. The valid path has therefore completed read → build → consume once → scope-exit verification before startup continues.

### Boundaries and sources

This step does not expand byte-to-token conversion. It also does not combine `max_total_tokens` with `kv_cache_bytes`: the documentation makes them mutually exclusive on one stage. Scopes cannot nest, an additional error branch not drawn here.

- <code>sglang_omni/scheduling/<wbr>stage_kv_budget.py:20-31</code>: the budget record, consumed flag and thread-local storage.
- <code>sglang_omni/scheduling/<wbr>stage_kv_budget.py:34-64</code>: one factory scope, nesting rejection, cleanup and zero-consumer failure.
- <code>sglang_omni/scheduling/<wbr>stage_kv_budget.py:67-88</code>: first consumption and second-consumer failure.
- `docs/basic_usage/mps_dp.md:62-69`: per-stage KV bytes and mutual exclusion with `max_total_tokens`.

Line numbers refer to <code>origin/main@<wbr>db7cbf39ccffde7f95b81c2dcc7da1b52a5c0bb6</code>.

### Next

Step 4 replicates a serving process on one GPU. Weights can be aliased through CUDA IPC, but each replica still needs its own KV budget.

## Step 4 · Shared weights do not mean shared KV pools

> **In one sentence:** Two same-GPU replicas alias shared CUDA parameters and buffers through per-tensor CUDA IPC handles while retaining two private 30,000-token KV pools.

### What the picture shows

- Both panels carry the same two request paths: request A enters replica 0 and request B enters replica 1. The left `weight_share=off` panel keeps two copies of the three teaching tensors P0, P1 and B0 plus two private KV pools as the counting baseline. Phones compress that baseline to `2 W + 2 KV`; the shared panel keeps every mechanism row.
- W means saved model weights. P0 and P1 are teaching names for two parameters, and B0 is a buffer. The first held phase shows the requests and dashed storage slots: the leader has not loaded the tensors and the follower has not aliased them. The shipped MOSS config uses `max_total_tokens=30000`, not Step 3's `engine.kv_cache_bytes`; the two settings are mutually exclusive.
- The second phase fills the leader's three tensor boxes in place. Their storage stays on the GPU beside the leader. The third phase draws three separate arrows, one per tensor. The note says these arrows symbolize per-tensor CUDA IPC handles; they do not represent one checkpoint-wide handle. A handle lets the follower open the leader's GPU storage for that tensor.
- The fourth phase changes every follower label from `follower` to `alias` and fills its three boxes. Each shared CUDA parameter or buffer now points to the same leader storage by assignment, not a copied checkpoint. The arrows remain visible with the explicit `alias = same W` note.
- The fifth phase builds two separate orange KV pools, each labeled 30,000. These pools and the two request states are not aliased. The sixth phase reveals `1 W + 2 KV`, `2 W → 1 W` and the combined 60,000-token cap.
- The same final phase converts those token caps into logical backbone K/V bytes. The main model, called the backbone, has 36 layers, eight KV heads and 128 stored values per head. Separate K and V tensors each use two bytes per value in this BF16 example, so one backbone token occupies 144 KiB. One 30,000-token pool holds 4.12 GiB, and two pools hold 8.24 GiB after rounding. These totals exclude page-alignment rows, the separate frame-local KV cache, graphs and request state.
- The blue swatch means weights and their per-tensor CUDA IPC handles, the orange swatch means private KV, and a dashed slot means a tensor has not been loaded or aliased yet. Final phone labels retain `leader GPU`, `per-tensor CUDA IPC` and the handle symbols. W is symbolic and has no claimed GB value, so the figure shows one fewer checkpoint copy, not a fixed byte or percentage saving. CUDA graphs and sampler state also remain private but are not extra budget boxes.

### Work through the numbers

Let replica count be $N=2$, independent checkpoint copies be $W_{off}=2$, and shared checkpoint copies be $W_{on}=1$:

$$S_W=W_{off}-W_{on}=2-1=1$$

The private KV-pool count remains:

$$N_{KV}=N=2$$

With $T=30000$ tokens per pool, the combined cap is:

$$T_{all}=NT=2\times30000=60000\ \mathrm{tokens}$$

For the logical backbone K/V payload, let $L=36$ be the layer count, $H_{KV}=8$ the KV-head count per layer, $d=128$ the stored values per head, and $s=2$ bytes per BF16 value. The factor two before $s$ counts K and V:

$$b_{MOSS}=LH_{KV}d\times2\times s=36\times8\times128\times2\times2=147456\ \mathrm{B}=144\ \mathrm{KiB\ per\ token}$$

One pool's usable token slots therefore hold:

$$B_{pool}=Tb_{MOSS}=30000\times147456=4423680000\ \mathrm{B}=4.119873\ldots\ \mathrm{GiB}\approx4.12\ \mathrm{GiB}$$

The two independent pools hold:

$$B_{all}=NB_{pool}=2\times4423680000=8847360000\ \mathrm{B}=8.239746\ldots\ \mathrm{GiB}\approx8.24\ \mathrm{GiB}$$

| Symbol | Meaning | Source |
|---|---|---|
| $N$ | Same-GPU serving replicas | DP2 in the MOSS example |
| $W_{off}$ | Symbolic independent checkpoint copies | One for each of two replicas |
| $W_{on}$ | Shared checkpoint storage copies | One leader export and one follower attachment |
| $S_W$ | Checkpoint copies removed | Two minus one |
| $N_{KV}$ | Private KV pools | One for each replica |
| $T,T_{all}$ | Per-pool and combined token caps | 30,000, and two times 30,000 |
| $L,H_{KV},d$ | Backbone layers, KV heads per layer and values per head | Public checkpoint `language_config` |
| $s$ | Bytes per stored K/V value | BF16 in this example: two bytes |
| $b_{MOSS}$ | Logical backbone K/V bytes per token | $36\times8\times128\times2\times2=147456$ B |
| $B_{pool},B_{all}$ | Logical K/V payload in one pool and across two pools | Token cap times $b_{MOSS}$ |

The combined 60,000-token cap is arithmetic across independent pools, not one shared pool that gives a single request 60,000 consecutive tokens. The GiB totals have the same independence and count only the logical backbone K/V payload.

### Implementation details · not drawn

The planner groups replicas of one logical Process that resolve to one physical GPU. The lowest replica index leads, the others follow, and TP processes are skipped. These planning rules are not separate stage objects.

The three teaching tensors are a representative subset of the implementation's shared CUDA tensors. The leader publishes CUDA IPC handles for every shared CUDA parameter and buffer, not only these three. The follower aliases those shared tensors onto leader storage by assignment, not by copying them. KV caches, CUDA graphs and sampler state remain private. Replica-private tensors and non-CUDA tensors travel by value instead, so the caption and arrows do not claim that every tensor in the checkpoint is aliased.

The follower builds the same module tree with dummy weights before attachment, and assignment releases that dummy storage. These operations are not separate objects or phases on the stage.

Weight sharing requires exactly one SGLang engine stage in the process and an explicit positive `max_total_tokens`. A follower frees dummy weights before KV profiling, so deriving its pool cap from available memory would be unstable. The planner rejects a missing cap before the leader loads a full checkpoint.

The 4.12-GiB figure counts the 30,000 usable backbone slots, not every allocated byte. SGLang's K/V buffers carry one extra page of rows, and MOSS also allocates a separate frame-local KV cache whose size depends on request capacity and 13 local positions. Neither allocation is included in the stage's logical K/V conversion, so the figure does not claim a complete process-memory total.

### Boundaries and sources

This step does not claim higher throughput or better scheduling; the documentation says weight sharing saves memory and does not itself improve scheduling. The leader must outlive its followers, and replicas should restart together. Architecture allowlists, private-tensor auditing, handle lifetime and graph-capture verification are outside the figure.

- <code>examples/mps_dp/<wbr>configs/<wbr>moss_local_h100_dp2.yaml:5-14</code>: the MOSS Local model path and 30,000-token engine cap.
- `docs/cookbook/moss_tts_local.md:7-14`: the Qwen3-4B backbone and its 36-layer, 32-query-head/eight-KV-head layout.
- [Public MOSS-TTS-Local checkpoint `config.json`](https://huggingface.co/OpenMOSS-Team/MOSS-TTS-Local-Transformer-v1.5/blob/main/config.json): `language_config.num_hidden_layers=36`, `num_key_value_heads=8`, `head_dim=128` and `dtype=bfloat16`.
- <code>sglang_omni/models/<wbr>moss_tts_local/<wbr>sglang_model.py:47-64,101-112,155-196</code>: the runtime constructs the Qwen3 backbone from `language_config`.
- <code>sglang_omni/scheduling/<wbr>sglang_backend/<wbr>server_args_builder.py:91-100</code>: one TP rank and one PP rank, so each replica holds all eight KV heads per layer.
- <code>sglang_omni/scheduling/<wbr>sglang_backend/<wbr>history_cut.py:221-225</code>: the allocated K/V buffers include one extra page of rows.
- <code>sglang_omni/models/<wbr>moss_tts_local/<wbr>local_transformer.py:132-153,169-205</code>: the separate frame-local K/V allocation and its shape.
- <code>docs/basic_usage/<wbr>process_topology.md:234-276</code>: MOSS same-GPU DP2, the 30,000-token cap, `--weight-share on` and private follower state.
- <code>sglang_omni/pipeline/<wbr>weight_share.py:93-133</code>: same-GPU groups and leader/follower assignment.
- <code>sglang_omni/pipeline/<wbr>weight_share.py:182-230</code>: candidate-group collection and TP exclusion.
- <code>sglang_omni/pipeline/<wbr>weight_share.py:233-287</code>: exactly-one-engine and explicit-positive-token-cap validation.
- <code>sglang_omni/utils/<wbr>ipc_weights.py:1-35</code>: CUDA IPC aliases, private KV/graphs/sampler state and lifetime constraints.
- <code>sglang_omni/utils/<wbr>ipc_weights.py:658-746</code>: the leader's per-tensor handle publication and atomic export.
- <code>sglang_omni/utils/<wbr>ipc_weights.py:939-997,1079-1265</code>: follower attachment, assignment instead of copy and private-tensor handling.

Line numbers refer to <code>origin/main@<wbr>db7cbf39ccffde7f95b81c2dcc7da1b52a5c0bb6</code>.

### Next

Step 5 enables MPS. It manages process attachment for execution and leaves the earlier memory declarations unchanged.

## Step 5 · MPS shares execution before client setup

> **In one sentence:** Ordinary time slicing gives two processes separate kernel slots, MPS lets their kernels overlap, and two eligible processes on one physical GPU trigger `mps=auto` and one pipeline lease.

### What the picture shows

This step teaches one mechanism: who can execute at the same time. The `mps=auto` mode name, candidate rules and identity table show how the runtime sets up that mechanism; they are not additional ideas.

- A **kernel** is one GPU job. The left panels use the same two processes, proc0 and proc1, with two symbolic kernel blocks per process. Under **ordinary time slicing**, the four blocks occupy separate positions: proc0's k0, proc1's k0, proc0's k1, then proc1's k1. Only one kernel runs at a time in this mechanism schematic.
- The next phase keeps the same blocks and block widths under **MPS overlap**. proc0 and proc1 now share the same positions for k0 and k1, so their kernels can run together when GPU resources permit. Horizontal position shows execution order only. The matching widths are not durations, and the panel makes no speed claim.
- Only after that execution comparison does the `mps=auto` setup appear. Its candidate panel shows two single-GPU, non-TP processes using worker-local `cuda:0`. A separate one-eligible-process case does not enable MPS. TP is then removed during candidate collection, so no TP process enters this example's candidate set. This is the pipeline's candidate restriction, not a claim that CUDA MPS has a universal TP rule. A process resolving to two physical GPUs is rejected before any lease.
- Both eligible processes resolve to `GPU-A`, a teaching label for one physical GPU. The visible `2 ≥ 2` check meets auto's minimum and creates one physical plan. The code calls this plan `PhysicalMpsPlan`.
- The fixed table separates four identities. **Process** names the workers proc0 and proc1. **CUDA ID** is each worker's local device ordinal, `cuda:0`, not a physical-GPU UUID; the candidate row also labels it worker-local on the stage. **Physical GPU** is the shared card `GPU-A`. A **pipeline** is this group of processes launched together. **Pipeline lease** is `L-A · one for this pipeline`, drawn once across both process columns because the pipeline holds one lease on the card, not one per process and not ownership of the whole GPU.
- The pipeline acquires its lease before the clients join. The next phase reveals unique per-process name tags `t0` and `t1`, called tokens in the code. Verification then matches `t0 → proc0` and `t1 → proc1` against the daemon's current clients. This prevents a process from silently falling back to ordinary time slicing.
- Blue marks the MPS path, orange marks excluded candidates, and grey marks the ordinary comparison. The bottom line keeps proc0's two-GiB KV declaration from Step 3 unchanged before the lease and after verification. MPS changes execution sharing, not that declaration or its memory arithmetic.

### Work through the numbers

Each process has two symbolic kernel blocks in the constructed order diagram. The diagram assigns no timestamps or durations to them.

Let eligible clients on `GPU-A` be $N_c=2$, and auto's minimum be $N_{min}=2$:

$$N_c=2\geq N_{min}=2\Rightarrow\text{create one physical MPS plan}$$

The separate auto alternative has $N_c=1<N_{min}=2$, so it creates no MPS plan. Each managed physical GPU has one lease for this pipeline:

$$N_{lease}=1$$

proc0 keeps the same teaching KV declaration before the lease and after verification:

$$K_{before}=K_{after}=2\ \mathrm{GiB}$$

| Symbol | Meaning | Source |
|---|---|---|
| $N_c$ | Eligible clients on this physical GPU | Two in the main construction, one in the auto alternative |
| $N_{min}$ | Minimum clients for `mps=auto` | Two in the runtime |
| $N_{lease}$ | This pipeline's leases on the card | One acquire per UUID |
| $K_{before},K_{after}$ | proc0's KV declaration before the lease and after verification | The same two-GiB teaching value as Step 3 |

One lease here does not mean only one pipeline can use the machine. Separate serve commands can join the same physical GPU's daemon with their own ownership records; the last owner leaving drains it. This figure shows one pipeline.

### Mode boundary · not drawn

`on` can enable a single eligible process, but no eligible physical plan, an unsupported platform, or incomplete physical mapping is a hard error. The stage plays only `auto`, including its one-process alternative, and does not compare `on` visually.

### Implementation details · not drawn

Startup acquires each GPU transactionally and rolls back earlier leases in reverse order after a failure. The figure plays the name-tag match inside `verify()`, but not its live-lease check, polling, or PID-level snapshot. It does not play rollback, shutdown draining, or daemon cleanup. A nonzero explicit worker CUDA ordinal is also excluded by the implementation; this example uses only `cuda:0`.

### Boundaries and sources

The pinned documentation says ordinary CUDA contexts mostly time-slice, while MPS lets kernels from different processes run concurrently when resources permit. Whether that overlap improves a workload requires measurement; this slide provides none. Pipeline-edge transport does not participate in eligibility. Conflicting `CUDA_VISIBLE_DEVICES`, external MPS pipe, and manually supplied weight-share environment settings are not expanded.

- <code>docs/basic_usage/<wbr>mps_dp.md:21-49</code>: on/auto rules, one-physical-GPU restriction, worker-local CUDA IDs and UUID-keyed daemon sharing.
- <code>docs/basic_usage/<wbr>mps_dp.md:71-97</code>: client verification, watchdog, shutdown and dirty-state behavior.
- <code>docs/basic_usage/<wbr>mps_dp.md:322</code>: ordinary time slicing and concurrent MPS kernels when resources permit.
- <code>sglang_omni/mps/<wbr>runtime.py:81-178</code>: TP exclusion, physical UUID resolution and multi-GPU-process rejection.
- <code>sglang_omni/mps/<wbr>runtime.py:182-279</code>: UUID grouping, auto's two-client minimum and physical plans.
- <code>sglang_omni/mps/<wbr>runtime.py:390-492</code>: transactional acquisition, rollback, client tokens and verification inputs.
- <code>sglang_omni/mps/<wbr>manager.py:125-255</code>: daemon creation or joining and the pipeline's owner lease.
- <code>sglang_omni/mps/<wbr>manager.py:440-478,784-802</code>: current-client snapshots, per-process token matching and successful attachment verification.

Line numbers refer to <code>origin/main@<wbr>db7cbf39ccffde7f95b81c2dcc7da1b52a5c0bb6</code>.

### Next

Step 6 uses a different memory strategy: instead of adding replicas, AuK wakes its three components in sequence and keeps only the current one resident.

## Step 6 · AuK serial offload reduces simultaneous residency

> **In one sentence:** Two RUNs share a VAE-resident result-ready start: delivery and no-compute cancellation each release A before B, while computing cancellation releases only after device synchronization.

### What the picture shows

- AuK is the speech model in this text-only example. The top line reads `text → conditioning → DiT → VAE → audio`. Conditioning prepares the request. DiT generates latent sound data, meaning data that is not audio yet. VAE turns that data into audio.
- Serial offload moves component weights out of GPU memory and restores them when needed; it does not move computation onto the CPU.
- The figure separates four layers. The bottom line declares batch, replica and TP limits. The coordinator panel owns one request's AuK offload path. The GPU line names the current execution. The three rows show component residency.
- Each component row carries a constructed weight: $C_{conditioning}=2$ GiB, $C_{DiT}=6$ GiB and $C_{VAE}=1$ GiB. These values make the byte comparison readable; they are not AuK checkpoint measurements.
- Construction registers DiT last, so the opening phase shows DiT resident before A asks to begin. The coordinator then assigns this AuK offload path to A and sleeps DiT before conditioning can wake. B stays orange while it waits so it cannot replace A's resident component. This ownership scope does not include the physical GPU.
- The next five phases run `conditioning.wake()` → `conditioning.sleep()` → `DiT.wake()` → `DiT.sleep()` → `VAE.wake()`. Blue marks the one resident component; grey marks sleeping components with copies outside the GPU. Between each sleep and the next wake, all three components sleep.
- The lower comparison draws both cases on one 0–9 GiB component scale. The parallel case keeps all three components resident: $2+6+1=9$ GiB. The serial case keeps only the largest, DiT at 6 GiB; the other $2+1$ GiB sleeps. Both formulas add the same symbolic `fixed` bytes for other GPU state. The figure does not assign `fixed` a size.
- After `VAE.wake()`, the stage splits one shared initial state into two independent RUN panels. Both begin with VAE resident and a result ready. They are alternatives, not successive moments in one request. Phones stack the same two panels without dropping any event.
- RUN 1 keeps the successful delivery chain visible: `release_result(delivered=true)`, owner A becomes none, B enters, and the final record reads `A · delivered · B running`.
- RUN 2 keeps the no-compute alternative visible: `release_result(delivered=false)`, no compute is running, `cancel(A)` releases immediately, B enters, and the final record reads `A · cancelled · B running`.
- The last phase adds the other cancellation timing without erasing either RUN: during compute, `cancel(A)` is followed by `finish + device synchronization → release`. This names the order, not a measured delay. Reduced motion jumps to this final phase, so both RUN panels and their complete chains remain in the transcript.

### Work through the numbers

There are $C=3$ components. At any phase, the resident count is $R_t\in\{0,1\}$, so the sleeping count is:

$$S_t=C-R_t$$

After a wake, $R_t=1$ and $S_t=3-1=2$. Between a sleep and the next wake, $R_t=0$ and $S_t=3-0=3$.

For the constructed byte comparison, let $C_i$ be one component's weight and $F$ be the other GPU bytes that stay unchanged in both cases. The parallel peak keeps all three components resident:

$$P_{parallel}=\sum_i C_i+F=2+6+1+F=9+F\ \mathrm{GiB}$$

The serial peak keeps only the largest component resident:

$$P_{serial}=\max_i(C_i)+F=\max(2,6,1)+F=6+F\ \mathrm{GiB}$$

The component-memory reduction is therefore:

$$P_{parallel}-P_{serial}=9-6=3\ \mathrm{GiB}$$

Within either independent RUN, the path-owner count is $O_t\in\{0,1\}$. Both chains show $O_A=1\rightarrow O_{none}=0\rightarrow O_B=1$: delivery releases A in RUN 1, and no-compute cancellation releases A in RUN 2. One resident slot is GPU room for one component, so B waits until A releases the path instead of overwriting A's resident component. The configuration fixes:

$$B_{max}=1,\qquad N_{process}=1,\qquad TP=1$$

| Symbol | Meaning | Source |
|---|---|---|
| $C$ | Components participating in serial offload | Conditioning, DiT and VAE |
| $R_t$ | GPU-resident components in phase $t$ | The coordinator's <code>resident_<wbr>component</code> |
| $S_t$ | Sleeping components in phase $t$ | Three minus the current resident count |
| $O_t$ | Requests owning this AuK path in phase $t$ | The coordinator's <code>owner_<wbr>request_id</code> |
| $C_i$ | Constructed weight of one component | Conditioning 2 GiB, DiT 6 GiB and VAE 1 GiB |
| $F$ | Other GPU bytes unchanged in both cases | Symbolic `fixed`; no size assigned |
| $P_{parallel},P_{serial}$ | Constructed parallel and serial GPU peaks | $\sum_i C_i+F=9+F$ and $\max_i(C_i)+F=6+F$ GiB |
| $B_{max}$ | Offload-mode batch cap | Forced to one by configuration |
| $N_{process},TP$ | Process replicas and tensor-parallel size | Both forced to one |

Two sleeping components is a count, not a byte ratio. The constructed 9-to-6-GiB comparison reduces component memory by 3 GiB, but it does not prove a two-thirds saving in total GPU memory because $F$ has no assigned size and real component weights differ from these teaching values.

### Why ownership lasts through result delivery

A delivered terminal result releases the path in RUN 1. An undelivered result cancels the request instead in RUN 2. In that panel's no-compute case, cancellation releases ownership immediately. In both independent RUNs, B enters only after A releases the path. This exclusivity prevents B from replacing A's component in the single resident slot.

### Implementation details · not drawn

`begin()` makes conditioning wait for an existing owner and checks that later stages belong to the same request and expected phase. `finish()` advances conditioning → auk_engine → decode → result, or releases ownership after failure, cancellation or shutdown. `claim_result()` verifies continuing ownership, and `release_result()` selects delivery-triggered release or cancellation.

The scheduler runs compute on its own stream, then calls `torch.cuda.synchronize(device)` before `finish()`. This waits for all work on the CUDA device, not only the scheduler's stream. `switch()` sleeps the old component, clears `resident_component`, then wakes the next one. `StageResidency.sleep()` and `wake()` also synchronize the whole device around their physical-page operations. The figure names this order but does not animate the duration of those synchronizations.

RUN 2 plays cancellation while no compute is running. Its last two lines name the other case: if cancellation arrives during compute, `cancel()` marks the request aborted and `finish()` releases ownership after the device-wide synchronization.

### Weight sources · not drawn

The default `mmap` source snapshots the finalized weights into a non-tmpfs disk cache, then restores them through memory-mapped cache shards. The `ram` source instead keeps restoration copies in host memory, meaning computer memory outside the GPU. The figure uses the same sleeping boxes for either source and does not compare their bytes or speed.

### Boundaries and sources

Serial offload requires the standard linear pipeline, one shared CUDA GPU, one process, one process replica, TP1 and batch size one, with all three GPU stages enabled together. `serial_offload_cache_dir` selects the non-tmpfs runtime-weight cache described above. The 2, 6 and 1 GiB component weights and symbolic `fixed` bytes are constructed arithmetic, not AuK measurements. Transition delays, host-copy costs and performance gains require measurement and are not claimed here.

This stage fixes a text-only request without reference audio. With reference audio, conditioning can wake VAE first to encode that reference, then wake conditioning. That extra switch is not drawn.

- <code>docs/cookbook/<wbr>auk.md:1-21</code>: AuK speech generation and the conditioning → DiT sampling → VAE decoding pipeline.
- <code>sglang_omni/models/auk/<wbr>batch_compute.py:78-104,131-170</code>: the optional reference-audio VAE switch, DiT sampling and VAE audio decoding.
- `docs/cookbook/auk.md:138-149`: launch flags, single-request restrictions, resident VAE and weight sources.
- <code>sglang_omni/models/auk/<wbr>stages.py:129-149,205-270</code>: construction switches and the final DiT registration that leaves DiT resident.
- <code>sglang_omni/models/auk/<wbr>config.py:29-34,112-185</code>: the default `mmap` source, joint enablement, one GPU and process, one replica, TP1, batch1 and linear-graph validation.
- <code>sglang_omni/models/auk/<wbr>serial_offload.py:27-100</code>: owner, phase, waiting, begin/finish and stage advancement.
- <code>sglang_omni/models/auk/<wbr>serial_offload.py:103-172</code>: cancellation, delivery-triggered release, owner cleanup and sleep-before-wake.
- <code>sglang_omni/models/auk/<wbr>offload_scheduler.py:37-69</code>: device-wide synchronization after compute and before finish.
- <code>sglang_omni/scheduling/<wbr>stage_residency.py:78-168</code>: stable addresses, physical-page pause and restoration, with device-wide sleep/wake synchronization.
- <code>sglang_omni/scheduling/<wbr>weight_cache.py:153-398</code>: the non-tmpfs runtime-weight cache, host-RAM copies and memory-mapped cache shards.

Line numbers refer to <code>origin/main@<wbr>db7cbf39<wbr>ccffde7f<wbr>95b81c2d<wbr>cc7da1b5<wbr>2a5c0bb6</code>.

### Next

Step 7 draws the four layers these six steps used — declare, ownership, execution and residency — as one map of the chapter's objects.

## Step 7 · Recap the layers, then compare run-level measurements

> **In one sentence:** Thinker TP2 spans GPUs 4 and 5, two run-level p90 values form each talker placement's mean first-sound time, and the 1.241-second difference does not locate an internal wait.

### What the picture shows

- A compact grid stays visible as a recap. It names `declare`, `ownership`, `execution` and `residency`, with the earlier examples compressed beside them. These are orthogonal questions, not alternatives.
- `declare`: needs before startup — 75% and 25%, 60 and 92 GiB, and two-GiB KV. `ownership`: who consumes or holds — one engine, one pipeline lease, then A and B.
- `execution`: what runs on the GPU — two MPS processes and one component at a time. `residency`: where bytes live — one W with two KV pools, and resident versus sleeping components.
- On phones, the compact recap intentionally keeps only those four layer names; desktop retains the earlier example values. The phone stage still shows both topologies, all four run-level p90 values, both means, the difference and the attribution boundary beside the caption and controls.
- The second phase defines the roles and the two measured placements. Thinker writes answer tokens, talker turns them into sound codes, and code2wav turns those codes into audio. The measurements compare placements after their memory needs fit. No comparison heading, label, track or value is visible before this point.
- Thinker TP2 splits into half 0 on GPU 4 and half 1 on GPU 5. Code2wav stays on GPU 5 in both panels. In the shared panel, the talker joins only thinker half 0 on GPU 4, not an unsplit thinker. In the isolated panel, thinker TP2 and code2wav stay fixed while the talker uses GPU 2.
- The third phase shows the shared run-level p90 values 2.697 and 2.663 seconds, calculates their 2.680-second mean and grows that placement's bar on the shared 0–3 s scale. The fourth phase shows the isolated values 1.463 and 1.415 seconds and their 1.439-second mean. The last phase calculates `2.680 − 1.439 = 1.241 s ≈ 1.2 s`. The shared label reads `GPU 4 + THINKER HALF 0`, tying the measurement to the topology above it.
- `First sound` is the first audio returned to the client. Each run produces one p90 summary across its requests; p90 means 9 in 10 first sounds arrived within that time. The stage averages two run-level p90 values per placement. Those values are not two request waits, and the arithmetic does not pool all requests into one p90. Requests within one run share queues and conditions, so they are not independent experiment repeats. The public records come from PR #1235 on H200s with eight concurrent requests, not from this chapter's constructed memory examples.

### How the layers meet in the code

- Declarations live in configuration: `gpu_memory_fraction`, `engine.kv_cache_bytes` or `max_total_tokens`, `total_reserve_bytes`, and AuK's forced `max_batch_size=1`, one process replica and `tp_size=1`.
- Ownership is recorded at runtime: `StageKvBudget.consumed`, the pipeline's per-GPU MPS lease, and the AuK coordinator's `owner_request_id`.
- Execution is what the GPU actually runs: MPS interleaves two processes' work on one card, and the offload scheduler runs one resident component at a time.
- Residency is physical state: a leader's W aliased through CUDA IPC with private KV pools, and one resident component whose sleeping peers keep copies in the runtime-weight cache.

### Work through the numbers on the stage

The stage shows all four run-level p90 values, the two means and their difference. Each mean uses two runs for one placement:

$$\bar t_{shared}=(2.697+2.663)\div2=2.680\ \text{s}$$

$$\bar t_{alone}=(1.463+1.415)\div2=1.439\ \text{s}$$

The final difference is:

$$\Delta t=2.680-1.439=1.241\ \text{s}\approx1.2\ \text{s}$$

| Symbol | Meaning | Source |
|---|---|---|
| $\bar t_{shared}$ | Mean of two run-level p90 first-sound values with the talker joining thinker half 0 on GPU 4 | Two PR #1235 placement runs |
| $\bar t_{alone}$ | Mean of two run-level p90 first-sound values on the talker's own GPU | Two PR #1235 placement runs |
| $\Delta t$ | Shared mean p90 minus isolated mean p90 | The two means above |

### Boundaries and sources

The recap introduces no new mechanism. The topology and measurements reuse Chapter 13 Step 3's PR #1235 layout and Chapter 8 Step 1's public H200 records at eight concurrent requests. These run-level summaries establish the two placement-specific means and their arithmetic difference. They do not identify which internal wait changed, and they do not promise the same result for another workload. This is not a local benchmark. Chapter 8 Step 8 explains the new per-run placement A/B needed for attribution.

- `docs/cookbook/qwen3_omni/tuning.md:52-69`: the H200 thinker-TP2 placement experiment and first-audio measurements.
- `sglang_omni/config/placement.py:73-119`: configured fractions and the fraction-limit check (declare).
- <code>sglang_omni/scheduling/<wbr>stage_kv_budget.py:20-88</code>: the budget declaration and its single consumer (declare and ownership).
- <code>sglang_omni/mps/<wbr>runtime.py:81-279,390-492</code>: eligible processes and the pipeline's lease (ownership and execution).
- <code>sglang_omni/models/auk/<wbr>serial_offload.py:27-172</code>: path ownership and sleep-before-wake switches (ownership, execution and residency).
- `sglang_omni/utils/ipc_weights.py:1-35` and <code>sglang_omni/scheduling/<wbr>stage_residency.py:78-168</code>: aliased weights and resident-versus-sleeping state (residency).

Line numbers refer to <code>origin/main@<wbr>db7cbf39ccffde7f95b81c2dcc7da1b52a5c0bb6</code>.

### Next

Chapter 8 Step 1 compares the same summaries and answers the closing placement question: the talker's own GPU gave mean p90 first sound in 1.439 seconds, against 2.680 seconds beside thinker half 0. Chapter 8 Step 8 then explains why these run-level aggregates cannot identify the internal wait and what new per-run A/B to collect.
