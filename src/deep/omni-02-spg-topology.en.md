## Step 1 · Split first, then copy two speech processes

> **In one sentence:** First separate Chapter 1's shared `talker_ar` and `code2wav` stages into two processes, giving the default speech configuration seven total processes and GPU ids 0 and 1. Then add one copy of each, making nine total processes and GPU ids 0, 1, and 2; the copies can serve queued requests in parallel.

### What the picture shows

- Six held phases make the order visible. Chapter 1 starts with five other processes and one shared speech process, giving six processes; their GPU stages use GPU 0. The left panel splits that speech process into `talker_ar` and `code2wav`, giving seven processes and GPU ids 0 and 1. The right panel first reveals the same five other stages, then its first copies, then `talker_ar` copy 2 for eight processes, and finally `code2wav` copy 2 for nine. Both added copies use GPU 2. These phases explain configuration expansion; they do not split or copy processes in a running deployment.
- Each white box lists the same five stages with unchanged devices: `preprocessing` and `decode` use CPU; `image_encoder`, `audio_encoder`, and `thinker` use GPU 0.
- `tp_size` is the number of processes a stage is split across; `1` means the stage stays in one process. Each process in that team is a **TP rank**, one process sharing the stage's work. In this example every stage has its own logical process and `tp_size = 1`. One stage copy therefore also means one worker OS process. This is not a general rule for shared processes or tensor parallelism.
- Blue marks stages unchanged from the preceding layout; orange marks every change. The left panel gives both speech stages their own processes. The right panel highlights the two added copies and the GPU move for `code2wav` copy 1. The default has one `talker_ar` process and one `code2wav` process. The replica configuration has two of each.
- The left panel marks `talker_ar` with `GPU 0 → GPU 1`: it moves from Chapter 1's shared process on GPU 0 to the default speech configuration's GPU 1. In the right panel, `code2wav` copy 1 moves from the default GPU 0 to GPU 1; its added copy uses GPU 2. The added `talker_ar` copy also uses GPU 2. The GPU ids visible in the two layouts are therefore `0, 1` and `0, 1, 2`.

A **replica** copies a whole logical process. Here that process contains one stage. At admission, the coordinator chooses one copy of each replicated process for a request. The default round-robin policy can assign different requests to different copies.

Only `talker_ar` and `code2wav` have two copies. The other five stages, including `thinker`, still have one. The caption and copy boxes say only that queued requests can use different copies of these two stages; they do not duplicate the whole request pipeline or promise an end-to-end timing gain.

The official topology guide says replicas mainly help under queueing and higher concurrency: the copies can serve queued requests in parallel instead of leaving every request to one process. At low concurrency they can be slightly slower because the parallelism gain does not cover routing and process overhead. This is why the step uses a queueing scenario; it does not claim that replication always speeds up this Qwen configuration.

**Selection boundary · not drawn:** Ch. 3 Step 1 covers replica routing, and Ch. 6 Steps 2–3 cover queue waits. Ch. 13 Steps 7–10 give this Qwen configuration's codec-state capacity, declared memory and measurement plan. Ch. 8 Steps 6–8 explain the one-change A/B method. Use those chapters to choose and test a replica count; these process counts alone do not make that choice or prove a speedup.

### The numbers on the stage

The logical stage list never changes:

$$S=7$$

Chapter 1's shared speech process gives the starting count:

$$N_{\text{shared}}=5+1=6$$

One one-stage process per stage gives the default count:

$$N_{\text{default}}=5+1+1=7$$

Adding only the second `talker_ar` process gives the intermediate count:

$$N_{\text{after talker copy}}=5+2+1=8$$

The replica configuration adds one process for each of the two named stages:

$$N_{\text{replica2}}=5+2+2=9$$

The configured GPU ids, excluding CPU-only stages, are:

$$G_{\text{default}}=\{0,1\},\qquad |G_{\text{default}}|=2$$

$$G_{\text{replica2}}=\{0,1,2\},\qquad |G_{\text{replica2}}|=3$$

| Symbol | Meaning | Source |
|---|---|---|
| $S$ | Logical stage types | The same seven stages in both layouts |
| $N$ | Worker processes | Six, seven, eight, then nine in the held phases |
| $G,|G|$ | Configured GPU-id set and its size | CPU-only stages are excluded |

$N$ equals stage copies only in this one-stage-per-process example. All values come from expanding the default model configuration and the replica2 YAML, not from a performance run.

### How the configuration expands

The YAML sets `num_replicas: 2` for the `talker_ar` and `code2wav` process groups and gives each group `replica_devices: [1, 2]`. Two is the total copy count. Expansion clones each whole logical process, names the instances `@r0` and `@r1`, and preserves the logical routes.

`replica_devices` overrides every GPU stage in the process, including copy 1 (`@r0`). This is why `code2wav` copy 1 moves from its default GPU 0 to GPU 1. Copy 2 (`@r1`) uses GPU 2. The other five stages are not in those process groups, so their devices stay unchanged.

### Scope and sources

This step does not explain the request-binding lifecycle, process grouping, tensor parallelism, or a speedup. The next chapter follows how a request chooses and releases a copy. This is also the non-colocated speech pipeline, not Chapter 1's one-GPU colocated configuration.

Sources on sglang-omni<br><code>origin/<wbr>main@<wbr>48ee40b2563492de95<wbr>efc952a0c7470db087d8a9</code>:

- [Seven stages and their default one-stage process names: <code>sglang_omni/models/qwen3_omni/<wbr>config.py:268-313</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/models/qwen3_omni/config.py#L268-L313).
- [Default speech GPU 0 and GPU 1 placement: <code>sglang_omni/models/qwen3_omni/<wbr>config.py:425-452</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/models/qwen3_omni/config.py#L425-L452).
- [The two process replicas and their devices: <code>examples/configs/<wbr>qwen3_omni_speech_replica2.yaml:24-42</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/examples/configs/qwen3_omni_speech_replica2.yaml#L24-L42).
- [Whole-process replicas, request selection, GPU overrides, and the resolved layout: <code>docs/basic_usage/<wbr>process_topology.md:55-84,200-228</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/docs/basic_usage/process_topology.md#L55-L84).
- [When replicas help and their low-concurrency cost: <code>docs/basic_usage/<wbr>process_topology.md:278-288</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/docs/basic_usage/process_topology.md#L278-L288).
- [Process cloning, replica names, and GPU overrides: <code>sglang_omni/pipeline/<wbr>replicas.py:153-268</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/pipeline/replicas.py#L153-L268).
- [Default `tp_size = 1`: <code>sglang_omni/config/<wbr>schema.py:430-438</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/config/schema.py#L430-L438).

### Next

The next step copies a process that contains two stages. Chapter 3 then shows how a request chooses a replica, keeps that binding, and releases it.

## Step 2 · Copy the whole logical process

> **In one sentence:** Replication copies every member of the logical `tail` process under one replica index, producing `tail@r0` and `tail@r1` with four stage instances and the same logical route.

### What the picture shows

- This separate CPU unit-test example is a small code check. Its `decode` is a test stage name, not Step 1's Qwen `decode` stage. The test starts with one logical process named `tail`, containing two member stages in the order `decode → postprocess`. `postprocess` means final handling in this small test.
- Five held phases expand the same configuration. The first shows the logical process. The second applies `num_replicas = 2`. The third forms `tail@r0`. The fourth forms `tail@r1` and reveals the completed count. The fifth reveals the unchanged logical route.
- Orange outlines mark process boundaries. Blue cards mark member stages. The neutral arrow inside each process keeps the logical order `decode → postprocess`.
- `tail@r0` contains `decode@r0` and `postprocess@r0`. `tail@r1` contains `decode@r1` and `postprocess@r1`. The two members of one replica always carry the same index.
- The suffix starts at zero: `@r0` is the first replica and `@r1` is the second. These are expanded instance names. A stage instance is one copied member stage. The logical names in the route stay `decode` and `postprocess`.

### Formula

$$M=2,\qquad R=2$$

$$P=R,\qquad I=M\times R$$

| Symbol | Meaning | Source |
|---|---|---|
| $M$ | Member stages in the logical process | `decode` and `postprocess` in the pinned test |
| $R$ | Requested whole-process replicas | `num_replicas = 2` |
| $P$ | Expanded process replicas | `tail@r0` and `tail@r1` |
| $I$ | Expanded stage instances | Both member stages in each process replica |

### The numbers on the stage

The final stage-instance count is:

$$I=2\times2=4$$

The four instances are `decode@r0`, `postprocess@r0`, `decode@r1`, and `postprocess@r1`. They form two complete process replicas, not four independent processes and not four logical stage types.

The intermediate count follows the animation. After `tail@r0` forms, one of the two requested replicas exists and contains two stage instances. After `tail@r1` forms, both replicas exist and contain four stage instances in total.

### How expansion preserves membership and routing

Expansion runs after the logical process plan has fixed process membership. It copies every member stage, assigns copies with one index to `process.name@rN`, and keeps declaration order inside each replica. The expanded stage configurations retain logical `next` and `stream_to` names. A later send operation resolves those logical names through the request's saved replica binding.

This picture stops at expansion. It does not choose an instance for a request. Ch. 3 Step 1 demonstrates that later choice and the saved binding.

### Scope and sources

This is the pinned unit test's CPU-only example. The slide draws no GPU placement, memory estimate, timing, or Qwen deployment claim.

Sources on sglang-omni<br><code>origin/<wbr>main@<wbr>48ee40b2563492de95<wbr>efc952a0c7470db087d8a9</code>:

- [Every member is copied under one index and logical wiring is retained: <code>sglang_omni/pipeline/<wbr>replicas.py:153-164,214-230,242-248</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/pipeline/replicas.py#L153-L164).
- [The exact `tail` fixture and its four named instances: <code>tests/unit_test/pipeline/<wbr>test_replicas.py:144-170</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/tests/unit_test/pipeline/test_replicas.py#L144-L170).
- [The test for retained logical `next` and `stream_to` wiring: <code>tests/unit_test/pipeline/<wbr>test_replicas.py:172-196</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/tests/unit_test/pipeline/test_replicas.py#L172-L196).
- [Whole-process replicas and logical route names: <code>docs/basic_usage/<wbr>process_topology.md:55-60</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/docs/basic_usage/process_topology.md#L55-L60).

### Next

The next step returns to the Qwen speech stages and asks which GPU two stages must use when they share one process.

## Step 3 · Two stages share one process

> **In one line:** A process group of stages with `tp_size = 1` cannot span multiple GPUs. The colocated configuration puts `talker_ar` and `code2wav` in one process on GPU 0, keeps both stages and schedulers, and allows an in-process hand-off.

### What the picture shows

- Both panels show the same `talker_ar → code2wav` route and the real GPU placements. In the default configuration, `talker_ar` uses GPU 1 and `code2wav` uses GPU 0. In the colocated configuration, both use GPU 0. A scheduler arranges its stage's computation work, and each blue box keeps one stage and one scheduler.
- Five phases separate the changes. The left hand-off and two-process count appear first. The right panel then tries one shared process while keeping GPU 1 and GPU 0, and the configuration is rejected. Next, the colocated configuration moves `talker_ar` to GPU 0, making the shared process valid. Only the last phase reveals the in-process path and one-process count. These are configuration states, not a live process merge.
- Orange outlines mark process boundaries. The left panel has two, labeled `process: talker_ar · GPU 1` and `process: code2wav · GPU 0`. The hand-off crosses processes.
- The rejected example is a constructed counterexample, not a shipped configuration. `resolve_group_gpu_id` rejects a process group when every member has `tp_size = 1` and the members resolve to more than one GPU. The right panel then shows the actual colocated configuration: one orange outline labeled `process: talker_ar · GPU 0`, with `GPU 1 → GPU 0` on the `talker_ar` card.
- Both panels end with `2 stages · 2 schedulers`, while the process count changes from two to one and the GPU set changes from `{0, 1}` to `{0}`. Process grouping does not choose GPU 0 by itself; the colocated model configuration sets `talker_gpu=0`.

### Formula

$$S=2,\qquad C=2$$

$$P=|\{\text{distinct process names}\}|$$

| Symbol | Meaning | Source |
|---|---|---|
| $S$ | Number of stages drawn | This step's `talker_ar` and `code2wav` |
| $C$ | Number of schedulers, one constructed per stage | Per-stage construction in <code>stage_<wbr>workers.py</code> |
| $P$ | Number of OS processes for these stages with `tp_size = 1` | Count of distinct <code>StageConfig.<wbr>process</code> names |
| $G$ | GPU ids used by the two stages | Default `talker_gpu=1` and `thinker_gpu=0`; colocated `talker_gpu=0` |

### The numbers on the stage

The left panel has two distinct process names, while the right has one:

$$P_{\text{separate}}=|\{\texttt{talker\_ar},\texttt{code2wav}\}|=2$$

$$P_{\text{shared}}=|\{\texttt{talker\_ar}\}|=1$$

The default stages use two GPU ids, while the colocated stages use one:

$$G_{\text{separate}}=\{0,1\}\to G_{\text{shared}}=\{0\}$$

Thus $S:2\to2$, $C:2\to2$, $P:2\to1$, and $G:\{0,1\}\to\{0\}$. These are counts from configuration expansion, not performance measurements.

### How this differs from copying

Step 1 copied a whole process, adding stage copies. This step assigns the same process name to two existing stages, changing only their process membership. The stage list, one scheduler per stage, and the route remain.

Stages with `tp_size = 1` that share a process also share a Python heap, an asyncio event loop, and a local dispatch path. The picture says the path is available because the source selects `local_object` only when its conditions hold. This step does not claim that every payload uses one transport or that grouping improves speed.

### Scope and sources

This step covers grouping for stages with `tp_size = 1` and the rule that their process group cannot span multiple GPUs. Step 4 covers multiple processes working on one stage. The default model configuration sets `talker_gpu=1`, while the colocated subclass sets `talker_gpu=0`; `code2wav` uses `thinker_gpu=0` in both. Grouping alone does not select GPU 0. The rejected middle phase is a constructed configuration that keeps the default GPU assignments under one process name. Topology rejects that cross-GPU process group before worker startup.

**Selection boundary · not drawn:** Learning SGLang Ch. 18 Step 5 shows the local hand-off, its no-copy and read-only boundary, and a 33% mean-latency reduction for Qwen3-Omni's all-stage text-only pipeline. That result does not measure `talker_ar` and `code2wav` or isolate process grouping. Ch. 8 Steps 6–8 explain the one-change A/B method. This step has no process-memory or queueing measurement for this speech pair, so it does not pick a winning layout.

Sources on sglang-omni<br><code>origin/<wbr>main@<wbr>92d72512197f9a0a4<wbr>ef0583f8ea789cf50f316be</code>:

- [Same-name stages with `tp_size = 1` share an OS process and local path: <code>docs/basic_usage/<wbr>process_topology.md:30-42</code>](https://github.com/sgl-project/sglang-omni/blob/92d72512197f9a0a4ef0583f8ea789cf50f316be/docs/basic_usage/process_topology.md#L30-L42).
- [The two default process names and colocated `code2wav` joining `talker_ar`: <code>sglang_omni/models/qwen3_omni/<wbr>config.py:305-318</code>](https://github.com/sgl-project/sglang-omni/blob/92d72512197f9a0a4ef0583f8ea789cf50f316be/sglang_omni/models/qwen3_omni/config.py#L305-L318).
- [Default `talker_gpu=1`: <code>sglang_omni/models/qwen3_omni/<wbr>config.py:425-451</code>](https://github.com/sgl-project/sglang-omni/blob/92d72512197f9a0a4ef0583f8ea789cf50f316be/sglang_omni/models/qwen3_omni/config.py#L425-L451).
- [Colocated `talker_gpu=0`: <code>sglang_omni/models/qwen3_omni/<wbr>config.py:499-520</code>](https://github.com/sgl-project/sglang-omni/blob/92d72512197f9a0a4ef0583f8ea789cf50f316be/sglang_omni/models/qwen3_omni/config.py#L499-L520).
- [Grouping by process name and rejection when a group of stages with `tp_size = 1` spans GPUs: <code>sglang_omni/config/<wbr>topology.py:365-382,426-458</code>](https://github.com/sgl-project/sglang-omni/blob/92d72512197f9a0a4ef0583f8ea789cf50f316be/sglang_omni/config/topology.py#L426-L458).
- [One worker spec per group containing all member stages: <code>sglang_omni/pipeline/<wbr>mp_runner.py:253-270</code>](https://github.com/sgl-project/sglang-omni/blob/92d72512197f9a0a4ef0583f8ea789cf50f316be/sglang_omni/pipeline/mp_runner.py#L253-L270).
- [One scheduler constructed for each stage: <code>sglang_omni/pipeline/<wbr>stage_workers.py:1043-1051</code>](https://github.com/sgl-project/sglang-omni/blob/92d72512197f9a0a4ef0583f8ea789cf50f316be/sglang_omni/pipeline/stage_workers.py#L1043-L1051).
- [Conditions for same-process `local_object` hand-off: <code>sglang_omni/pipeline/stage/<wbr>runtime.py:2000-2034</code>](https://github.com/sgl-project/sglang-omni/blob/92d72512197f9a0a4ef0583f8ea789cf50f316be/sglang_omni/pipeline/stage/runtime.py#L2000-L2034).

### Next

The next step splits one stage's four weights between two TP ranks, two per GPU. It then uses **SUM all-reduce**, which adds the partial results and gives every rank the total. Chapter 3 then follows how a request chooses and releases a replica.

## Step 4 · Split the multiplies, then add the parts

> **In one line:** `RowParallelLinear` splits one stage's weights across two TP ranks on two GPUs; the ranks compute 17 and 53, then SUM all-reduce gives both 70, matching one process.

### On the stage

- Both panels compute the same stage with $x=[1,2,3,4]$ and $w=[5,6,7,8]$. A weight is one learned number. The left panel keeps all four weights in one process on GPU 0. The right panel first motivates the split in its title: one stage's four weights go to two TP ranks. Each rank is one process sharing that stage's work, not another stage. Rank 0 keeps two weights on GPU 0, and rank 1 keeps the other two on GPU 1. The footnote keeps this pair inside one replica.
- Blue cards hold inputs and weights. Orange cards hold computed results. The arrows and panel outlines are neutral.
- Each rank computes part of the answer. Rank 0 receives $x_0=[1,2]$ and $w_0=[5,6]$, then computes $p_0=17$. Rank 1 receives $x_1=[3,4]$ and $w_1=[7,8]$, then computes $p_1=53$. These values are this constructed example's inputs, weights and partial sums, not properties of every TP stage.
- `SUM all-reduce` adds the local results and gives every rank the total. The last phase shows $17+53=70$ and `y = 70` on both ranks. The one-process panel produces the same $y$.
- Six held phases reveal the shared inputs and weight split, the one-process result, both empty rank cards, rank 0's result, rank 1's result, and the shared result. The two ranks therefore appear before either local sum or the all-reduce. These are teaching states for one constructed example, not a timed trace of Qwen3-Omni.

### Formula

$$y=x\cdot w=\sum_{j=0}^{3}x_jw_j$$

$$p_r=\sum_{j\in J_r}x_jw_j,\qquad y_{(r)}=\sum_{s=0}^{R-1}p_s$$

| Symbol | Meaning | Source |
|---|---|---|
| $x_j,w_j$ | Input value and learned weight at position $j$ | Constructed values on both panels |
| $y$ | The stage's multiply-and-add result | Calculated on the left panel |
| $r$ | TP rank receiving the complete result; one process in this example | $r\in\{0,1\}$ in this example |
| $s$ | TP rank whose local result enters the sum | The summation runs over both ranks |
| $R$ | TP rank count | $R=2$ in this example |
| $J_r$ | Input positions assigned to rank $r$ | $J_0=\{0,1\}$ and $J_1=\{2,3\}$ |
| $p_r,p_s$ | Local result from the rank named by the subscript | Orange card on that rank |
| $y_{(r)}$ | Complete result returned to rank $r$ | SUM all-reduce output on that rank |

### The numbers on the stage

One process computes all four products:

$$y=1\times5+2\times6+3\times7+4\times8=5+12+21+32=70$$

The two TP ranks split those same products without duplicating or dropping any:

$$p_0=1\times5+2\times6=5+12=17$$

$$p_1=3\times7+4\times8=21+32=53$$

SUM all-reduce returns the same total to both:

$$y_{(0)}=y_{(1)}=17+53=70$$

Each rank holds $4\div2=2$ of this stage's four weights on its own GPU. This constructed vector does not show that a whole model's memory or latency halves, and it does not make TP necessary for every multi-stage layout.

### How the implementation computes it

A TP stage owns its logical process and materializes one OS process per rank. That is why each rank card on the slide is one process of the same stage. This example fixes one TP stage with two ranks on distinct GPUs; it does not split the other stages or place every stage on one card.

`RowParallelLinear` splits the weight matrix along its first dimension and the input along its second. This example sets `input_is_parallel=True`, so each process starts with its own two input values. The implementation divides `input_size` by `tp_size`, computes each local matrix product, and calls `tensor_model_parallel_all_reduce` when `reduce_results=True` and `tp_size > 1`.

The collective calls the TP group's `all_reduce`. The pinned implementation records `REDUCE_OP_SUM = int(torch.distributed.ReduceOp.SUM)`. This example therefore adds the local results; it does not average them, apply a pre-scaling or post-scaling factor, or divide by a data-parallel size. The output is only the sum of the local matrix products.

The example fixes the ordinary reduction path: no sequence-parallel `g-bar`, DP-attention reduction, quantized communication, caller-owned output tensor, or `skip_all_reduce`. Those branches are **not expanded in this deep dive**. Step 5 covers `ColumnParallelLinear`; the internal communication algorithm stays outside both steps.

The topology guide places cooperating TP ranks inside each replica and keeps TP collectives internal to that replica. The right panel draws one such group. It does not sum results across the independent request replicas from Step 1.

### Scope and sources

The numbers are constructed to make the partitioning and reduction visible. They are not a Qwen3-Omni measurement. Step 9 covers request delivery to the ranks; this step does not draw that delivery.

Sources on sglang-omni<br><code>origin/<wbr>main@<wbr>52aab78e85f15da0e<wbr>85d1dbdee3bfe6ffc7cbc84</code>, plus its pinned SGLang version:

- [A TP stage owns its logical process and expands one process per rank: <code>sglang_omni/config/<wbr>topology.py:365-397</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/config/topology.py#L365-L397).
- [`thinker` accepts and forwards `tp_size`: <code>sglang_omni/models/qwen3_omni/<wbr>stages.py:1230-1237,1287-1288</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/models/qwen3_omni/stages.py#L1230-L1237); [the `sglang==0.5.23` pin: <code>pyproject.toml:23-36</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/pyproject.toml#L23-L36).
- [Cooperating TP ranks per replica and TP collectives staying inside each replica: <code>Awesome-ML-SYS-Tutorial/sglang/sglang-omni/<wbr>spg-topology.md:98-116,181-196</code>](https://github.com/cosekii/Awesome-ML-SYS-Tutorial/blob/d1f309b46f81a23e8b6ca0718c05bc897fafacf7/sglang/sglang-omni/spg-topology.md#L181-L196).

In SGLang `v0.5.23` (commit <code>297e54fd105e974cdf40<wbr>1e5b4d20253a22c16f90</code>):

- [The row-parallel partition rule, already-split input, and per-process input size: <code>python/sglang/srt/layers/<wbr>linear.py:1553-1571,1581-1612</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/layers/linear.py#L1553-L1571).
- [Local matrix multiplication and the reduction call: <code>python/sglang/srt/layers/<wbr>linear.py:1744-1762,1784-1826</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/layers/linear.py#L1744-L1762).
- [`tensor_model_parallel_all_reduce` calls the TP group: <code>python/sglang/srt/distributed/<wbr>communication_op.py:21-23</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/distributed/communication_op.py#L21-L23).
- [`REDUCE_OP_SUM` and the TP group's all-reduce entry point: <code>python/sglang/srt/distributed/<wbr>parallel_state.py:96-97,673-699,768-780</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/distributed/parallel_state.py#L96-L97).

### Next

Both ranks now have the same stage result. The next step keeps the input whole instead, gives each process a different output answer, and gathers those answers.

## Step 5 · Share the input, then gather different answers

> **In one line:** `ColumnParallelLinear` gives both TP processes the same input but different output weights; here they compute 17 and 23, then all-gather gives both processes the complete `[17, 23]`.

### On the stage

- Both panels compute the same layer with $x=[1,2]$. The left panel keeps two weight rows, $w_0=[5,6]$ and $w_1=[7,8]$, in one process. The right panel gives one row to each of two processes in one replica. Like Step 4, these TP processes cooperate on one request rather than serving independent request copies.
- Blue cards hold inputs and weights. Orange cards hold computed answers. Panel outlines are neutral.
- Each process on the right keeps the complete input. Process 0 computes $y_0=17$ from $w_0$; process 1 computes $y_1=23$ from $w_1$. They do not split $x$ and do not add 17 to 23.
- `all-gather` collects the different local answers and gives every participant the full list. The holder lines make the data schedule visible. After the local computations, process 0 holds `[17]` and process 1 holds `[23]`. Next, process 0 sends answer 17 to process 1, whose holder list becomes `[17, 23]`. Then process 1 sends answer 23 to process 0, so both hold `[17, 23]`.
- The final line says that process 0's answer comes first, giving `y = [17, 23]` rather than `[23, 17]`. The one-process panel has the same two answers. These holder lists show logical ownership, not the collective's internal wire algorithm.
- Six held phases reveal the shared input and weights, the one-process answers, process 0, process 1, the transfer of 17, and the transfer of 23. These are teaching states for one constructed layer, not a timed trace of Qwen3-Omni.

### Formula

$$y_k=\sum_{j=0}^{1}x_jw_{k,j},\qquad k\in\{0,1\}$$

$$G([y_0],[y_1])=[y_0,y_1]$$

| Symbol | Meaning | Source |
|---|---|---|
| $x_j$ | Input value at position $j$ | The constructed $x=[1,2]$ on every process |
| $w_{k,j}$ | Learned weight at input position $j$ for output answer $k$ | $w_0=[5,6]$ and $w_1=[7,8]$ |
| $j$ | Input position | This example has positions 0 and 1 |
| $k$ | Output-answer index | This example has answers 0 and 1 |
| $y_k$ | Answer computed from the complete input and weight row $w_k$ | Orange card for answer $k$ |
| $G$ | all-gather, which collects local answers without adding them | The final orange box on both processes |

Process $r$ computes $y_r$ in this constructed example. The implementation partitions output positions, so process rank and output index coincide here; that is not a general rule for packed or merged layers.

### The numbers on the stage

One process uses both weight rows:

$$y_0=1\times5+2\times6=5+12=17$$

$$y_1=1\times7+2\times8=7+16=23$$

The two TP processes keep the same $x=[1,2]$ and compute one answer each. all-gather returns:

$$y_{(0)}=y_{(1)}=[17,23]$$

Each process holds $4\div2=2$ of the layer's four weights but all $2$ input values. This contrasts with Step 4, where each process held two input values and the processes added partial answers. Neither constructed example proves that a whole model's memory or latency halves.

### How the implementation computes it

`ColumnParallelLinear` partitions the weights for different output answers. The slide writes each answer's weights as one row $w_k$ and does not use the implementation's matrix notation. Here `output_size = 2` and `tp_size = 2`, so `output_size_per_partition = 1`. The full input size stays on each process. Each process computes its local matrix product without bias.

This example sets `gather_output = true`, so the caller receives the full output list on every process. The ordinary TP path calls `tensor_model_parallel_all_gather(output_parallel)`, which invokes the TP group's `all_gather` with `dim = -1`. The group uses concat-style all-gather and reshapes the gathered values along that last dimension. The teaching list follows process order: process 0's 17 comes before process 1's 23. The processes collect different output answers; they do not sum them, average them, or apply a scaling factor.

With `gather_output = false`, each process returns only its local answer. Step 6 draws that branch. Sequence-parallel `g`, packed QKV layers, bias handling, and the collective's internal algorithm are **not expanded in this deep dive**.

### Scope and sources

The numbers are constructed to make output partitioning and gathering visible. They are not a Qwen3-Omni measurement. The collective stays inside one TP replica, as in Step 4. Step 6 covers the false branch; Step 9 covers request delivery to the ranks. This step does not draw that delivery.

Sources on sglang-omni<br><code>origin/<wbr>main@<wbr>52aab78e85f15da0e<wbr>85d1dbdee3bfe6ffc7cbc84</code>, plus its pinned SGLang version:

- [`thinker` accepts and forwards `tp_size`: <code>sglang_omni/models/qwen3_omni/<wbr>stages.py:1230-1237,1287-1288</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/models/qwen3_omni/stages.py#L1230-L1237); [the `sglang==0.5.23` pin: <code>pyproject.toml:23-36</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/pyproject.toml#L23-L36).
- [Cooperating TP ranks per replica and TP collectives staying inside each replica: <code>Awesome-ML-SYS-Tutorial/sglang/sglang-omni/<wbr>spg-topology.md:98-116,181-196</code>](https://github.com/cosekii/Awesome-ML-SYS-Tutorial/blob/d1f309b46f81a23e8b6ca0718c05bc897fafacf7/sglang/sglang-omni/spg-topology.md#L181-L196).

In SGLang `v0.5.23` (commit <code>297e54fd105e974cdf40<wbr>1e5b4d20253a22c16f90</code>):

- [The layer equation, output-dimension partitioning, and `gather_output` contract: <code>python/sglang/srt/layers/<wbr>linear.py:394-412,452-499</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/layers/linear.py#L394-L412).
- [Local matrix multiplication and output all-gather: <code>python/sglang/srt/layers/<wbr>linear.py:612-640</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/layers/linear.py#L612-L640).
- [`tensor_model_parallel_all_gather` calls the TP group: <code>python/sglang/srt/distributed/<wbr>communication_op.py:80-84</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/distributed/communication_op.py#L80-L84).
- [Concat-style all-gather and the last-dimension reshape: <code>python/sglang/srt/distributed/<wbr>parallel_state.py:1374-1439</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/distributed/parallel_state.py#L1374-L1439).

### Next

Both processes now hold both output answers. Step 6 changes only `gather_output` and compares that full list with each process returning only its own answer.

## Step 6 · Return only each process's own answer

> **In one line:** With `gather_output = false`, process 0 returns `[17]` and process 1 returns `[23]`; no all-gather exchanges the answers.

### On the stage

- Both panels reuse Step 5's constructed input and weights. Process 0 uses $x=[1,2]$ and $w_0=[5,6]$ to compute $y_0=17$. Process 1 uses the same $x$ and $w_1=[7,8]$ to compute $y_1=23$. Only `gather_output` changes.
- Blue cards hold inputs, weights and local calculations. Orange cards hold computed answers and the lists returned to the caller.
- The true panel repeats Step 5's all-gather schedule. After the local calculations, process 0 holds `[17]` and process 1 holds `[23]`. Process 1 receives 17 first, then process 0 receives 23, so both end with `[17, 23]`.
- The false panel has no all-gather. Its returned lists remain `[17]` on process 0 and `[23]` on process 1. The panel says `return own answer`; it does not draw an exchange or combine the values.
- Five held phases reveal the shared inputs, process 0's answer, process 1's answer, the first true-panel transfer and the second true-panel transfer. The false panel's returned lists change only when its own local answers appear.

### Formula

$$o_r=[y_r]\qquad(\texttt{gather\_output}=\texttt{false})$$

$$o_r=[y_0,y_1]\qquad(\texttt{gather\_output}=\texttt{true})$$

Here $r\in\{0,1\}$.

| Symbol | Meaning | Source |
|---|---|---|
| $r$ | TP process rank | Process 0 or process 1 in this constructed example |
| $y_r$ | Answer computed by process $r$ from the full input and its own weight row | Step 5 and the orange calculation on process $r$ |
| $o_r$ | Output list returned to the caller on process $r$ | Orange result box for that process |

The implementation calls the local result `output_parallel`. This slide writes it as $y_r$; $o_r$ makes the return contract explicit. The false branch returns the local result directly. It does not sum, average or gather the two answers.

### The numbers on the stage

The local calculations do not change:

$$y_0=1\times5+2\times6=5+12=17$$

$$y_1=1\times7+2\times8=7+16=23$$

| `gather_output` | Process 0 returns | Process 1 returns |
|---|---|---|
| `true` | `[17, 23]` after all-gather | `[17, 23]` after all-gather |
| `false` | `[17]` | `[23]` |

The true branch reproduces the one-process output list. The false branch returns two different partitions, one per process; it does not reproduce the full list on either process.

### How the implementation computes it

After the local matrix multiplication, the ordinary TP path checks `gather_output`. If it is true, the layer calls `tensor_model_parallel_all_gather(output_parallel)`. If it is false, the layer assigns `output = output_parallel` and returns without that collective.

This flag changes the caller's output contract. A caller can use the false branch only when its next computation accepts the local output partition instead of the full output list. This step does not claim that every caller can change the flag, and it does not measure a speedup from skipping all-gather.

The numbers are constructed to explain the return contract, not to measure Qwen3-Omni. Sequence-parallel `g`, packed QKV layers, bias handling and the collective's internal algorithm are **not expanded in this deep dive**.

### Scope and sources

Sources on sglang-omni<br><code>origin/<wbr>main@<wbr>52aab78e85f15da0e<wbr>85d1dbdee3bfe6ffc7cbc84</code>, plus its pinned SGLang version:

- [`thinker` accepts and forwards `tp_size`: <code>sglang_omni/models/qwen3_omni/<wbr>stages.py:1230-1237,1287-1288</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/models/qwen3_omni/stages.py#L1230-L1237); [the `sglang==0.5.23` pin: <code>pyproject.toml:23-36</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/pyproject.toml#L23-L36).
- [Cooperating TP ranks per replica and TP collectives staying inside each replica: <code>Awesome-ML-SYS-Tutorial/sglang/sglang-omni/<wbr>spg-topology.md:98-116,181-196</code>](https://github.com/cosekii/Awesome-ML-SYS-Tutorial/blob/d1f309b46f81a23e8b6ca0718c05bc897fafacf7/sglang/sglang-omni/spg-topology.md#L181-L196).

In SGLang `v0.5.23` (commit <code>297e54fd105e974cdf40<wbr>1e5b4d20253a22c16f90</code>):

- [Output-dimension partitioning and the `gather_output` contract: <code>python/sglang/srt/layers/<wbr>linear.py:394-412,452-499</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/layers/linear.py#L394-L412).
- [Local matrix multiplication, the true branch's all-gather and the false branch's direct local return: <code>python/sglang/srt/layers/<wbr>linear.py:612-640</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/layers/linear.py#L612-L640).

### Next

The next step makes two replicas of a TP2 stage. It shows how four GPU ids form two complete TP pairs, then rejects a repeated id inside one pair.

## Step 7 · Give each TP replica a complete GPU pair

> **In one sentence:** With `num_replicas = 2` and `tp_size = 2`, `replica_devices = [0, 1, 2, 3]` becomes `r0: [0, 1]` and `r1: [2, 3]`; a separate input repeats GPU 0 inside `r0` and fails validation.

### What the picture shows

- The accepted panel follows the public whole-rank-group test. The separate rejected panel follows the public rejection test. They are two inputs, not two states of one launch. On phones the panels stack; on desktop they sit side by side.
- `replica_devices` lists GPU ids in replica order. Each replica needs one complete TP group, and this example has two TP processes per group. The first two ids belong to `r0`; the next two belong to `r1`.
- Five held phases form the records. The configuration appears first, then `r0: [0, 1]`, `r1: [2, 3]`, and the accepted expansion. The last phase reveals the separate rejected input.
- Blue cards hold configured GPU groups. Orange marks the accepted expansion into worker processes. Red marks the duplicate inside the rejected `r0` group. Each colour and its legend appear only when a matching object is visible.
- The accepted example expands to two logical stage instances, `thinker@r0` and `thinker@r1`. Each instance has `tp_size = 2`, so the complete layout has a derived count of four worker processes. The public fixture checks the two expanded stage records and their GPU pairs; the worker-count derivation comes from the process-spec and spawn code below. The slide does not start those processes or a model.
- The rejected example has `r0: [0, 0]`. Its two TP processes would use the same GPU inside one TP group, so configuration validation raises before replica expansion. The other group, `r1: [2, 3]`, does not repair that error.

### Formula

$$R=2,\qquad T=2,\qquad D=R\times T=4$$

For an input list $d$ and replica index $r$:

$$G_r=(d_{rT},\ldots,d_{rT+T-1}),\qquad |G_r|=T$$

$$P=R\times T$$

| Symbol | Meaning | Source |
|---|---|---|
| $R$ | Whole-process replica count | `num_replicas = 2` on the stage |
| $T$ | TP processes in one replica | `tp_size = 2` on the stage |
| $D$ | Required entries in `replica_devices` | Four entries on both input panels |
| $d$ | GPU ids in replica order | `[0, 1, 2, 3]` and `[0, 0, 2, 3]` |
| $G_r$ | GPU group assigned to replica $r$ | Two cards per panel |
| $P$ | Derived worker processes after TP expansion | Four in the accepted example |

### The numbers on the stage

The accepted input gives:

$$G_0=(0,1),\qquad G_1=(2,3)$$

$$D=2\times2=4,\qquad P=2\times2=4$$

The rejected input gives:

$$G_0=(0,0),\qquad |\{0,0\}|=1\ne2=T$$

The within-group uniqueness rule therefore rejects the second input. Both inputs have the required four list entries; length alone does not make the second input valid.

### How the implementation groups and checks devices

`resolve_replica_devices` computes `expected = num_replicas × tp_size`, slices the flat list into consecutive groups of length `tp_size`, and checks uniqueness within each group. `expand_replica_stages` then selects the group for each replica. For a TP stage, `replica_stage_gpu` retains the whole device list instead of selecting one id.

For each expanded TP stage record, `mp_runner` builds one `StageWorkerProcessSpec` per TP rank. `StageGroup.spawn` starts one worker process per spec. The complete minimal layout therefore has a derived count of $2\times2=4$ worker processes; the public fixture does not launch them.

This uniqueness check is local to one TP replica. It does not by itself forbid two different replicas from sharing a GPU, and it does not replace later placement, visible-device, memory, or startup checks. Those checks are **not expanded in this deep dive**.

### Scope and sources

Sources on sglang-omni<br><code>origin/<wbr>main@<wbr>48ee40b2563492de95<wbr>efc952a0c7470db087d8a9</code>:

- [Required count, consecutive slicing, and per-replica uniqueness: <code>sglang_omni/config/<wbr>topology.py:237-289</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/config/topology.py#L237-L289).
- [Selecting each replica's device group and preserving the full TP list: <code>sglang_omni/pipeline/<wbr>replicas.py:214-230,251-268</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/pipeline/replicas.py#L214-L230).
- [One process spec per TP rank: <code>sglang_omni/pipeline/<wbr>mp_runner.py:219-242</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/pipeline/mp_runner.py#L219-L242); [one spawned worker process per spec: <code>sglang_omni/pipeline/<wbr>stage_workers.py:422-477</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/pipeline/stage_workers.py#L422-L477).
- [The rejected duplicate fixture: <code>tests/unit_test/pipeline/<wbr>test_replicas.py:115-130</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/tests/unit_test/pipeline/test_replicas.py#L115-L130).
- [The accepted whole-rank-group fixture and its expanded GPU pairs: <code>tests/unit_test/pipeline/<wbr>test_replicas.py:216-228</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/tests/unit_test/pipeline/test_replicas.py#L216-L228).

The public tests were read, not run. No model or GPU ran for this step.

### Next

The next step uses a separate public fixture to show when two one-process replicas may repeat one GPU id.

## Step 8 · Repeat a GPU across one-process replicas

> **In one sentence:** With `num_replicas = 2` and `tp_size = 1`, `replica_devices = [0, 0]` becomes `r0: [0]` and `r1: [0]`; each group has no internal duplicate, so both copies pass device grouping and expand onto GPU 0.

### What the picture shows

- This public unit-test input has one stage named `s`, two whole-process replicas and one process per replica. The stage name is a small fixture label, not a model name. Two one-process replicas are independent copies, not two TP ranks cooperating inside one replica.
- Five held phases transform the record. The flat list `[0, 0]` appears first. The first 0 then forms `r0: [0]`, the second forms `r1: [0]`, and both groups pass. The expanded records `s@r0` and `s@r1` both use GPU 0. The last phase recalls Step 7's different input, where both 0s sat inside one TP2 group and failed validation.
- Blue cards hold the configured one-id groups. Orange marks the expanded stage copies. Red appears only with the final comparison to Step 7's rejected TP group. Each legend enters with its matching object.
- The caption's comparison is about group boundaries. This step repeats GPU 0 across two groups. Step 7 repeated GPU 0 inside one group of two TP processes. The same numeral therefore has different validation outcomes in different groupings.

### Formula

$$R=2,\qquad T=1,\qquad D=R\times T=2$$

For replica index $r$:

$$G_r=(d_r),\qquad |G_r|=T=1$$

$$P=R\times T=2$$

| Symbol | Meaning | Source |
|---|---|---|
| $R$ | Whole-process replica count | `num_replicas = 2` on the stage |
| $T$ | Processes in one replica | `tp_size = 1` on the stage |
| $D$ | Required entries in `replica_devices` | Two entries in the public input |
| $d_r$ | GPU id assigned to replica $r$ | Both entries are 0 |
| $G_r$ | One-id GPU group for replica $r$ | `r0: [0]` and `r1: [0]` |
| $P$ | Expanded one-process stage copies | `s@r0` and `s@r1` |

### The numbers on the stage

The required list length is:

$$D=2\times1=2$$

Grouping produces:

$$G_0=(0),\qquad G_1=(0)$$

For each group separately:

$$|\{0\}|=1=T$$

Thus both groups pass the within-group uniqueness check. The repetition is between groups, not inside either group. Expansion selects the sole id for each one-process copy, giving both `s@r0` and `s@r1` GPU 0.

Step 7's rejected TP2 group instead had $G_0=(0,0)$, so $|\{0,0\}|=1\ne2=T$. That is a different grouping, not a contradiction.

### How the implementation separates the cases

`resolve_replica_devices` computes `expected = num_replicas × tp_size`, slices the flat list into groups of length `tp_size`, and checks uniqueness within each group. With `tp_size = 1`, every group contains one id and is internally unique. `expand_replica_stages` then names the copies `s@r0` and `s@r1`; `replica_stage_gpu` selects `devices[0]` for each one-process stage.

The public `test_replicas_may_share_one_device` fixture asserts expanded GPU assignments `[0, 0]`. The expanded stage names come from the replica-expansion implementation. The fixture does not launch a model or GPU.

### Scope and sources

This step covers device grouping and replica expansion only. The official guide also requires a declared total footprint for every GPU stage when replica placement shares one GPU. Later placement, visible-device, memory and startup checks still apply; they are **not expanded in this deep dive**. The slide makes no MPS, weight-sharing, memory-fit, model-launch or speedup claim.

Sources on sglang-omni<br><code>origin/<wbr>main@<wbr>48ee40b2563492de95<wbr>efc952a0c7470db087d8a9</code>:

- [The accepted same-device fixture: <code>tests/unit_test/pipeline/<wbr>test_replicas.py:106-113</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/tests/unit_test/pipeline/test_replicas.py#L106-L113).
- [Repeated ids across one-process replicas, the TP distinction and the memory-budget condition: <code>docs/basic_usage/<wbr>process_topology.md:96-122</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/docs/basic_usage/process_topology.md#L96-L122).
- [Required count, consecutive slicing and per-replica uniqueness: <code>sglang_omni/config/<wbr>topology.py:237-289</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/config/topology.py#L237-L289).
- [Replica names and one-process device selection: <code>sglang_omni/pipeline/<wbr>replicas.py:214-230,251-268</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/pipeline/replicas.py#L214-L230).

The public test was read, not run. No model or GPU ran for this step.

### Next

The next step returns to one TP group and shows which rank accepts request A, which rank reads the internal work queue, and which rank talks to other stages.

## Step 9 · One stage uses two GPUs

> **In one line:** `thinker` remains one logical stage. Rank 0 accepts request A and queues work for rank 1; their layer partials 17 and 53 become 70, and only rank 0 sends A's result to other stages.

### What the picture shows

- Both panels contain one logical `thinker` stage and request A. On the left, `tp_size = 1` gives one process on GPU 0. On the right, `tp_size = 2` gives two processes on GPUs 0 and 1. Behind this topology, each TP process holds part of the model's weights: the learned numbers used during computation.
- Orange outlines are OS processes; each blue box keeps a stage and scheduler. The scheduler arranges the process's computation work. The right panel writes `thinker` twice because it shows two TP processes for one logical stage, not two stages or two independent Step 1 replicas.
- The animation first sends request A through the TP1 process. On the right it forms rank 0, the leader, on GPU 0, then rank 1, the follower, on GPU 1 while no request has entered. Request A then enters only rank 0 from outside. The arrows show rank 0 placing rank 1's work on the internal queue and rank 1 reading that work. Both ranks compute on the same request.
- The next two phases reuse Step 4's constructed `RowParallelLinear` as one layer inside A. Rank 0 produces `A.p0 = 17`; rank 1 produces `A.p1 = 53`. `SUM all-reduce: 17 + 53 = 70` consumes both partials, so each rank holds this layer's 70. The final phase keeps those transitions beside the work queue and shows rank 0 sending A's result to other stages after the remaining computation. Rank 1 has no external input or output. The 70 is one layer's sum, not A's final result, and the collective's internal algorithm is not drawn.
- Each TP process has its own OS process, scheduler and model runner. A rank is a TP process's number within this group. This minimal example has one TP process group, one replica and a distinct GPU per TP process. On phones, separate total-count lines are omitted: the `tp_size` and `gpu` configuration plus the one or two rank cards carry the same counts.

### Formula

$$S=1,\qquad P=C=T$$

$$|G|=T,\qquad T=\texttt{tp\_size}$$

| Symbol | Meaning | Source |
|---|---|---|
| $S$ | Number of logical stages | This step has only `thinker` |
| $T$ | Number of TP processes in one TP group | <code>stages.<wbr>thinker.<wbr>tp_size</code> |
| $P$ | OS processes in this TP group | One expanded OS process per TP process |
| $C$ | Number of schedulers | One constructed per TP process |
| $G$ | GPU ids used by this TP group | <code>stages.<wbr>thinker.<wbr>gpu</code> |
| $p_r$ | Local result produced by rank $r$ in the reused Step 4 layer | `A.p0 = 17` and `A.p1 = 53` |
| $y_{(r)}$ | That layer's total held by rank $r$ after SUM all-reduce | `A: 17 → 70` and `A: 53 → 70` |

These equalities describe only this single-group, single-replica example. $P$ does not count every model process, and $|G|$ does not count every GPU used by the complete service.

### The numbers on the stage

Left panel:

$$T=1,\qquad S=1,\qquad P=C=1$$

$$G=\{0\}$$

Right panel:

$$T=2,\qquad S=1,\qquad P=C=2$$

$$G=\{0,1\}$$

Inside request A, the reused Step 4 layer gives:

$$p_0=17,\qquad p_1=53$$

$$y_{(0)}=y_{(1)}=p_0+p_1=17+53=70$$

The logical stage count stays at one. Processes and schedulers change from one to two, while the GPU ids change from `{0}` to `{0, 1}`. Configuration expansion produces these counts; no performance run produced them. The 70 belongs only to the constructed layer, not to the whole request's final output.

### How this differs from copying

Step 1 copied whole independent processes so different replicas could handle different requests. This step divides one TP stage's weights and computation across TP processes that handle the same request together. Both layouts add processes, so process count alone cannot distinguish them.

The picture does not claim exactly half the memory or twice the speed. Model structure constrains weight partitioning, other state and buffers need not divide evenly, and TP adds communication between its processes. This step covers topology without measuring memory or latency.

**Selection boundary · not drawn:** ML Systems Ch. 4 Step 1 uses constructed values: four GPUs spend $8+2=10$ ms, while eight GPUs spend $4+7=11$ ms. Saving 4 ms of compute adds 5 ms of communication, so more GPUs finish 1 ms later. These are teaching values, not a Qwen benchmark. Ch. 8 Steps 6–8 explain the one-change A/B method. Ch. 13 Steps 4–5 cover TP1 one-card budget constraints, not per-process TP2 memory accounting. Use those comparisons to choose a TP size; this step does not pick a winner.

### Scope and sources

The configuration first gives a TP stage its own logical process, then expands that logical process into $T$ OS processes. With `tp_size > 1`, `gpu` must list $T$ distinct GPU ids. The topology accepts a TP declaration only when the stage's model implementation also supports it. This example uses Qwen3-Omni's `thinker`, which exposes a TP path; it does not assume every stage supports TP.

Rank 0 receives `role="leader"`, the real `recv_endpoint`, and `follower_work_queues`, `follower_abort_queues` and `follower_admin_result_queues`. Rank 1 receives `role="follower"`, `recv_endpoint=""`, and its internal work, abort and admin-result queues. Only rank 0 receives external stage messages and sends results or terminal completions to other stages. Every rank keeps a scheduler and makes scheduling decisions. The work queue and SUM all-reduce have different jobs: the queue distributes request work, while the model's collective combines layer partials. The abort and admin queues, and the collective's internal algorithm, are **not expanded in this deep dive**.

The following sources use sglang-omni<br><code>origin/<wbr>main@<wbr>52aab78e85f15da0e<wbr>85d1dbdee3bfe6ffc7cbc84</code>, plus its pinned SGLang version:

- [`tp_size` default and range: <code>sglang_omni/config/<wbr>schema.py:405-438</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/config/schema.py#L405-L438); [TP GPU-list validation: `:511-529`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/config/schema.py#L511-L529).
- [A TP stage owns its logical process: <code>sglang_omni/config/<wbr>schema.py:1294-1305</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/config/schema.py#L1294-L1305); [TP process names: <code>sglang_omni/config/<wbr>topology.py:365-397</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/config/topology.py#L365-L397).
- [TP process and GPU expansion: <code>sglang_omni/pipeline/<wbr>mp_runner.py:449-461</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/mp_runner.py#L449-L461); [leader and follower endpoints and queues: <code>mp_runner.py:<wbr>462-530</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/mp_runner.py#L462-L530); [an independent OS process starts per TP process: `stage_workers.py:422-477`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/stage_workers.py#L422-L477).
- [Stage construction for each TP process: `stage_workers.py:886-903`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/stage_workers.py#L886-L903) and [scheduler construction: `:1043-1052`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/stage_workers.py#L1043-L1052); [only rank 0 handles external hand-offs and distributes work: <code>docs/developer_reference/<wbr>config.md:369-381</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/docs/developer_reference/config.md#L369-L381).
- [`thinker` accepts and forwards `tp_size`: <code>sglang_omni/models/qwen3_omni/<wbr>stages.py:1230-1237,1287-1288</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/models/qwen3_omni/stages.py#L1230-L1237); [the `sglang==0.5.23` pin: `pyproject.toml:23-36`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/pyproject.toml#L23-L36).
- In SGLang `v0.5.23` (commit <code>297e54fd105e974cdf40<wbr>1e5b4d20253a22c16f90</code>), [ColumnParallelLinear divides weights by `tp_size`: <code>python/sglang/srt/layers/<wbr>linear.py:469-499</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/layers/linear.py#L469-L499), and [RowParallelLinear performs local computation and all-reduce: `:1751-1756,1784-1811`](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/layers/linear.py#L1751-L1811). Steps 4–6 expand those partitioning and return rules. Step 9 reuses Step 4's constructed row-parallel arithmetic inside request A; it does not claim that 70 is the whole model output.

### Next

The closing caption asks which Step 1 copy takes the next request. Chapter 3 Step 1 answers with two copies taking turns: A and C use copy 0, B uses copy 1, and each request saves its binding. Later steps show completion, cancellation and release.
