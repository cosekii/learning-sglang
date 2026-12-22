## Step 1 · The update call hides a wait

**One sentence.** A nominal 1B bf16 model holds about 2 GB of weights, and one debug run spent 7.047 seconds replacing them.

### On the stage

- Training has produced `weights v1`, the new number tables. Rollout waits for the update before using them, continuing Chapter 6 Step 8.
- The left card derives the weight size and an HBM-bandwidth yardstick. The right card separates the full 1B update from the `q_proj` tensor example.
- The dashed `WHOLE CALL` box surrounds the update. Its inner `model code` copies v1. In the `q_proj` example, the timing pair compares that model-code operation with the whole external call.

### Formula and symbols

$$B=P\times b,\qquad T_{\text{yard}}=B/BW,\qquad R=T_{\text{full}}/T_{\text{yard}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $P$ | Number of stored weight values | Nominal 1B model: $10^9$ |
| $b$ | Bytes per weight value | bf16: 2 bytes |
| $B$ | Total weight bytes | Derived here |
| $BW$ | HBM bandwidth used only as a yardstick | Shared `src/numbers.ts`: 3.35 TB/s |
| $T_{\text{yard}}$ | Time to move 2 GB at that bandwidth | Derived here, not a transport prediction |
| $T_{\text{full}}$ | Full 1B update time in the debug log | 7.047 s |
| $R$ | Full-update time divided by the yardstick | Derived here |

### The numbers on the stage

$$B=1{,}000{,}000{,}000\times2=2{,}000{,}000{,}000\ \text{bytes}=2\ \text{GB}$$

$$T_{\text{yard}}=2\ \text{GB}/(3.35\ \text{TB/s})\approx0.000597\ \text{s}\approx0.6\ \text{ms}$$
$$R=7.047\ \text{s}/0.000597\ \text{s}\approx11{,}800$$

The 7.047-second measurement covers the full distributed 1B update. The 0.001- and 0.033-second values belong to the separate `q_proj` tensor example; only that pair has the rounded ratio $0.033/0.001\approx33\times$. `q_proj` is the tensor name used by this debug example. The HBM figure is a comparison, not a prediction for this transport.

### Next

The controller knows that rollout must receive `v1`, but not which route carries it. The next step compares three routes.

Sources: `Awesome-ML-SYS-Tutorial/sglang/latency-accelerate-for-weight-updates/readme.md:556-558,980-1007`; Chapter 6 Step 8.

## Step 2 · Map the routes and follow the disk route

**One sentence.** Three routes can deliver the same `v1` weights, but their deployment limits differ; disk works co-located or disaggregated before each inference worker loads its own part.

### On the stage

- The three cards map alternative routes and each has a deployment row. Co-locate puts training and inference in one resource group; disaggregated places them in separate resource groups.
- The disk card supports both deployments. It names a `checkpoint`, meaning saved weights, then plays three actions in order: save `v1`, read the checkpoint and load each worker's own part.
- The values card is disaggregated only. The locations card warns that its co-located form can require intrusive rollout changes.
- The bottom line defines `SPMD`: every rank runs the same program. The source says the tensor route's co-located form can intrude on rollout to meet strict SPMD. It does not say the tensor route is disaggregated only.
- The second and third cards identify what they carry. Steps 3 and 4 name and explain their mechanisms.
- All three cards are blue because they are weight handoffs. Deployment limits which one an update can choose.

### Formula and symbols

$$c\in\{\text{disk},\text{values},\text{locations}\},\qquad d:\;v1\rightarrow C\rightarrow P_{\text{own}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $c$ | Route selected for one handoff | One of the three cards |
| $d$ | Disk route's save, read and load chain | Disk card |
| $v1$ | Weight version carried by that route | Chapter 6 Step 8 |
| $C$ | Checkpoint containing saved weights | Disk card |
| $P_{\text{own}}$ | Part loaded by one inference worker | Its own part of the saved weights |

### The numbers on the stage

The map has three alternatives, and the disk card has three ordered actions. It adds no engine count, byte total or timing. In particular, the source supplies no disk timing.

### Implementation · not drawn

The pinned implementation reads the checkpoint through `update_weights_from_disk`, then calls the model's weight loader. Neither API name appears on the slide.

### Next

The next step opens the second card and names the distributed route: training rank 0 broadcasts full weight tensors inside the process group.

Sources: `Awesome-ML-SYS-Tutorial/rlhf/sys-design/readme-1.md:400-409`; `python/sglang/srt/model_executor/model_runner.py:641-694` at `sgl-project/sglang@392e441ad17c78b68638f2d959fcf592d19b4834`.

## Step 3 · Broadcast values inside a process group

**One sentence.** The distributed channel is disaggregated only: it joins one training rank and the inference TP ranks across separate resource groups, then broadcasts each full weight tensor from training rank 0.

### On the stage

- The deployment label limits this route to disaggregated, which Step 2 defined as separate training and inference resource groups. Co-locate is not an option for this route.
- A process group is the named set of ranks that participate in this transfer. A rank is one member's number, not necessarily a separate top-level process.
- `Broadcast` sends the same weight-tensor values to every member. Orange marks the training sender, and blue marks inference receivers. TP 1 has one inference receiver; TP 2 has two.
- One constructed tensor $X=[1,2,3,4]$ keeps its identity. Both inference destinations start empty, then both hold the same full $X$.
- The same receiver cards then keep different owned shards: rank 1 loads `[1,2]`, and rank 2 loads `[3,4]`. Their labels still say that full $X$ arrived first, so receiving the full tensor and loading the local shard remain separate states.
- The bottom sequence runs for every weight tensor: allocate the destination, broadcast the full tensor from rank 0, keep the part owned by this inference rank, then load it.

### Formula and symbols

$$W=R_{\text{train}}+T$$

| Symbol | Meaning | Source |
|---|---|---|
| $R_{\text{train}}$ | Training ranks supplying values in this example | 1 |
| $T$ | Inference tensor-parallel rank count | `tp_size` |
| $W$ | Update process-group `world_size` | Sum of both sides |
| $X$ | Constructed broadcast tensor on the rank cards | Four values drawn in this step |

### The numbers on the stage

$$T=1\Rightarrow W=1+1=2,\qquad T=2\Rightarrow W=1+2=3$$

For the constructed tensor on the cards, the receive/load sequence is:

$$\texttt{rank 1: empty}\rightarrow[1,2,3,4]\rightarrow[1,2]\ \texttt{loaded}$$
$$\texttt{rank 2: empty}\rightarrow[1,2,3,4]\rightarrow[3,4]\ \texttt{loaded}$$

The group counts do not claim that two or three top-level processes exist. The four tensor values are constructed to make the buffer transitions visible; they are not checkpoint contents from the source log.

### Next

This channel transfers weight-tensor values through the group. The tensor channel instead passes handles that let inference locate an already assembled GPU tensor.

Sources: `Awesome-ML-SYS-Tutorial/sglang/latency-accelerate-for-weight-updates/readme.md:232-262,399-412,931-950`; `Awesome-ML-SYS-Tutorial/rlhf/sys-design/readme-1.md:407`; `model_runner.py:696-772` at `sgl-project/sglang@392e441ad17c78b68638f2d959fcf592d19b4834`.

## Step 4 · Send a handle to the assembled tensor

**One sentence.** The tensor channel assembles a full parameter, passes reconstruction handles to SGLang, and lets each inference rank rebuild and load the tensor.

### On the stage

- A parameter is one weight table. Four orange training pieces each have 256 rows and 1024 columns, written `[256,1024]`. `FULL_TENSOR()` gathers them into one `[1024,1024]` tensor.
- `serialize` bundles the location notes: shape, size and storage location, with no weight payload. How the receiver gets access to that GPU memory is outside this step.
- The grey arrow is the note handoff. SGLang rebuilds the full tensor, and `load_weights` keeps the part owned by that rank. Blue marks this inference-side work.

### Formula and symbols

$$E=r\times c,\qquad E=T\times r_s\times c$$

| Symbol | Meaning | Source |
|---|---|---|
| $r,c$ | Full-tensor row and column counts | Both 1024 |
| $T$ | Training shard count | Four training shards in this example |
| $r_s$ | Rows in one training shard | $1024\div4=256$ |
| $E$ | Elements in the assembled tensor | Derived here |

### The numbers on the stage

$$E=4\times256\times1024=1024\times1024=1{,}048{,}576$$

That is about 1.05 million numbers. A 1024×1024 photo has the same pixel count, so the comparison is one weight number per pixel. This example specifies no dtype, so the figure counts elements rather than inventing bytes.

### Implementation · not drawn

The pinned implementation calls `MultiprocessingSerializer.serialize` to produce a handle tuple and `gather_object` to collect those tuples at inference TP rank 0. Each SGLang rank uses `tensor.get(tp_rank)` to select its entry before rebuilding. These API names do not appear on the slide.

The source's separate SGLang TP 2 layout has `[512,1024]` per inference rank after local selection. That shape is not drawn either.

### Next

Assembling one parameter is bounded. Restoring the whole training model beside SGLang can still exceed GPU memory, so slime processes weights in buckets.

Sources: `Awesome-ML-SYS-Tutorial/rlhf/sys-design/readme-1.md:51-60,132-204`; `verl/workers/sharding_manager/fsdp_sglang.py:160-188` at `volcengine/verl@0508af25b66e839772fba8e79d97896bf0d843d3`; `model_runner.py:774-792,1464-1479` at the pinned SGLang revision.

## Step 5 · Bound temporary residency with a bucket

**One sentence.** After training moves its weights off the GPU, slime restores one bucket and changes it through PP/EP broadcast, TP gather, unpad, HF layout, handles, `ray.get` and clear before the next bucket.

### On the stage

- The two panels compare the same SGLang and KV allocation with either the whole training model or one bucket beside it. The shapes are schematic, not a byte-scale drawing.
- The orange `Bucket 1` card starts with source values and empty receiving copies. `PP/EP broadcast` runs where needed. PP puts different layers on different pipeline-parallel GPUs, and EP puts different experts on different expert-parallel GPUs. The broadcasts fill the empty copies, changing the card to each rank's TP piece.
- `TP gather` joins those pieces, changing the same card to one full tensor that can still contain padding, meaning unused extra positions. `unpad` removes any padding. `HF layout` then changes the card to converted tensors with Hugging Face names and weight-table layout; HF means Hugging Face.
- `handles` adds GPU location notes for the converted tensors, which stay alive. `ray.get` waits until SGLang finishes loading this bucket, and the loaded state still says that the converted copy is alive. Only then does `clear` release that copy.
- The `ray.get` boundary says this bucket is loaded, not that the service is ready. The final order summary keeps PP/EP broadcast, TP gathering into a full tensor, unpadding, Hugging Face names and layout, GPU notes, `ray.get` and `clear` visible together. Finishing this bucket's load is not the whole update, and it does not open generation or prove HTTP readiness. Step 6 checks those separate gates.
- In the final phase, `Bucket 1` is cleared and `Bucket 2` is on the GPU. Only one bucket occupies the temporary training-weight space.

### Formula and symbols

$$R_{\text{all}}=S+M,\qquad R_{\text{bucket}}=S+b,\qquad b<M$$

| Symbol | Meaning | Source |
|---|---|---|
| $S$ | Memory footprint of SGLang weights, KV and related resident state | Existing rollout allocation |
| $M$ | Memory footprint of the whole training model restored together | Left panel |
| $b$ | Memory footprint of one restored parameter bucket | Right panel |
| $R_{\text{all}}$ | Temporary combined residency without buckets | $S+M$ in the left panel |
| $R_{\text{bucket}}$ | Temporary combined residency with one bucket | $S+b$ in the right panel |

### The numbers on the stage

The conversion chain has seven ordered operations, all applied to `Bucket 1` before `Bucket 2` enters. No numeric $S$, $M$ or $b$ is available in the source. The valid conclusion is that fewer parameters are restored at once, not a claimed percentage or byte saving. The panel shapes carry no scale.

### Next

Buckets bound memory, but parameters still change one by one. The next step draws the boundary that keeps generation from observing a half-old, half-new model.

Source: `Awesome-ML-SYS-Tutorial/rlhf/sys-design/readme-1.md:254-272,280-296,329-395`.

## Step 6 · Close the version boundary before rollout

**One sentence.** Rollout resumes only after active requests finish, every parameter updates, old KV cannot be reused and the update call completes.

### On the stage

- Complete `v0` and `v1` models are blue. The red-outlined mixture is not a valid generation state.
- The four boxes enforce an order: wait for active requests to finish, update every parameter, await completion, then start rollout 1.
- Cache produced under `v0` belongs to the old weights. Slime resets prefix caches before buckets; verl, another RL framework, requests a flush with the last parameter.

### Formula and symbols

$$U=\bigwedge_{i=1}^{n}u_i,\qquad \text{start rollout}\Rightarrow U$$

| Symbol | Meaning | Source |
|---|---|---|
| $u_i$ | Parameter $i$ has finished updating | Per-parameter load boundary |
| $n$ | Required parameter count | Model being replaced |
| $U$ | Every required parameter has finished | AND of all $u_i$ |
| $\bigwedge$ | Logical AND over all parameters | Notation introduced here |

### The numbers on the stage

The figure assigns no parameter count. On failure, discard the partially updated model instead of using it for rollout. This rule does not claim that the pictured implementations provide crash-safe transactions.

### Next

This boundary makes replacement safe to read, but it says nothing about where the wait lies. The next step times the outer call and finds fixed CPU-side sleeps outside `ModelRunner`.

Sources: `Awesome-ML-SYS-Tutorial/rlhf/sys-design/readme-1.md:268-287`; `verl/workers/sharding_manager/fsdp_sglang.py:98-135,164-188`; `Awesome-ML-SYS-Tutorial/sglang/latency-accelerate-for-weight-updates/readme.md:451-458,1011-1058`.

## Step 7 · Remove repeated sleeps and warm up communication

**One sentence.** Three 10 ms sleeps repeat per tensor, and a separate first-communication cost remains after their removal, so the debug note warms up once before timing later updates.

### On the stage

- Four full-update bars use one seconds scale: 7.047 seconds with sleeps, 2.202 seconds without sleeps, then approximately 0.5 seconds for 1B and 0.6 seconds for 8B after warm-up.
- The middle strip decomposes one rounded 33 ms outer call into 1 ms inside `ModelRunner`, three 10 ms sleeps and 2 ms of other rounded time. The source loop pays that 30 ms block once per tensor.
- The full-model saving divided by 0.030 s gives 161.5 repetitions, about 160. This is an approximate repetition count inferred from rounded times, not an exact tensor count.
- Without warm-up, the first update pays the separate first-communication cost. With warm-up, one small communication runs right after the process group starts, before the measured updates.
- `ModelRunner` is the model-owning code on each inference rank, and a `sleep` is a programmed pause. Timing only the inner operation misses those pauses.
- The footnote defines CI as automated tests and retains the source's `device_ids=[0]` boundary for the barrier.

### Formula and symbols

$$T_{\text{outer}}\approx T_{\text{inner}}+n\,t_s+T_{\text{other}},\qquad S=T_0-T_1,\qquad Q=T_0/T_1,\qquad N=S/(n\,t_s)$$

| Symbol | Meaning | Source |
|---|---|---|
| $T_{\text{outer}}$ | Whole external call time | Rounded 33 ms |
| $T_{\text{inner}}$ | `ModelRunner` operation time | Rounded 1 ms |
| $n,t_s$ | Sleep count and duration | $3\times10$ ms |
| $T_{\text{other}}$ | Remaining rounded outer time | 2 ms |
| $T_0,T_1$ | Full update before and after sleep removal | 7.047 and 2.202 s |
| $S,Q$ | Saved seconds and time ratio | Derived here |
| $N$ | Approximate update-call count | $S/(3\times0.010\ \text{s})\approx161.5$, about 160 |
| $T_{1B},T_{8B}$ | Full updates after warm-up | Approximately 0.5 and 0.6 s in the debug note |

### The numbers on the stage

$$1+3\times10+2=33\ \text{ms}$$
$$S=7.047-2.202=4.845\ \text{s},\qquad Q=7.047/2.202\approx3.20$$
$$N=4.845\ \text{s}/0.030\ \text{s}=161.5\ \text{calls}\approx160\ \text{calls}$$
$$T_{1B}\approx0.5\ \text{s},\qquad T_{8B}\approx0.6\ \text{s}$$

The values are rounded successive measurements from one author's setup. The 161.5 quotient is not an exact tensor count. The source gives no exact warm-up duration and no general speedup ratio for the final two measurements.

### Measurement setup · not drawn

The debug note calls `torch.cuda.synchronize()` around the measured GPU region so its CPU timer waits for queued work. This setup does not appear on the slide and adds no term to the visible `1 + 30 + 2` calculation.

The stage names the warm-up but not its exact call. The source places `dist.barrier(device_ids=[0], group=pg)` immediately after process-group initialization. A barrier makes group members wait together; here it supplies the small warm-up communication. `device_ids=[0]` selects the GPU, and `group=pg` selects the new process group. In CI, omitting `device_ids` hung because of device errors; the local run did not hang. These are implementation details, not extra terms in the timing formula.

### Next

Removing repeated waits and warming communication does not shrink training's saved tables. The final step asks how each GPU can keep only a slice when those tables do not fit.

Source: `Awesome-ML-SYS-Tutorial/sglang/latency-accelerate-for-weight-updates/readme.md:584-605,980-1007,1023-1030,1061-1093`.

## Step 8 · Leave training's saved tables as the next problem

**One sentence.** Weight transfer delivers model parameters, but training also saves gradients and optimizer state, so the next chapter must divide those tables when one GPU cannot hold them.

### On the stage

- `Weights v1` are the model numbers transferred in this chapter. `Gradients` describe how those numbers should change.
- The optimizer is the training component that updates weights. Its state is the extra set of tables it saves for later updates.
- These three kinds of saved tables fill the orange box. Activations and temporary allocations also use memory, but this step deliberately excludes them; it covers only the tables FSDP2 divides.
- The three blue-outlined GPU cards contain question marks. Three GPUs are illustrative, not a sourced GPU count. The figure does not answer how their shares are chosen.

### Formula and symbols

$$\mathcal{T}_{\text{saved}}=\{W,G,O\}$$

| Symbol | Meaning | Source |
|---|---|---|
| $W$ | Model weights | `v1` from this chapter |
| $G$ | Gradients, the directions for changing weights | Training process |
| $O$ | Optimizer state, the weight updater's saved tables | Training process |
| $\mathcal{T}_{\text{saved}}$ | These three saved table kinds, excluding activations | The set of all three |

### The numbers on the stage

This step introduces no new size. The source does not supply matching dtypes and sizes for these three table kinds, so a total would be invented.

### Next

Chapter 8 answers the visible question with FSDP2, a way to divide parameters, gradients and optimizer state across GPUs during training, then gather weights for rollout. This chapter stops before that mechanism.

Sources: `Awesome-ML-SYS-Tutorial/rlhf/slime/fsdp/readme.md:16`; `docs/plan-ml-sys.md:27-28`.
