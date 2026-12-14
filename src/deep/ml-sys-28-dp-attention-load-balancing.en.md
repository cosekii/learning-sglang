## Step 1 · Requests become rows for shared TP work

**One sentence.** A, B and C bring 6, 1 and 1 prompt positions; each raw receive buffer reserves 24 rows, but only the eight real rows enter the shared TP MLP before each rank takes back its local slice.

### On the stage

- This is a new constructed prefill batch on the pinned DeepSeek-V2 DP-attention path. The first phase shows A, B and C waiting with 6, 1 and 1 prompt positions before any worker assignment appears. In this example, one prefill position is one row and one cell. During decode, one active request contributes one row.
- `DP worker r = rank r = GPU r` names the same worker in three ways here. The request cards lead to local tensors with shapes `[6,H]`, `[1,H]`, `[1,H]` and `[0,H]`; $H$ is the number of values in each activation row.
- Blue cells are real activation rows and grey cells are padding. Each local tensor pads on the right of its real cells to $L=6$ rows. The local counts become six cells for every rank, with per-rank padding of 0, 5, 5 and 6.
- All-gather copies every padded local tensor to every GPU. Each GPU has its own raw `[4L,H]=[24,H]` receive buffer. The four buffers preserve the same four local segments: `AAAAAA | Bppppp | Cppppp | pppppp`. They do not merge A, B and C first and then add one shared padding tail.
- Concat removes the padding and joins only real rows in rank order: `[6,H]+[1,H]+[1,H]=[8,H]`. The shared TP MLP from Ch. 27 Step 2 reads this whole `[8,H]` tensor, not the 16 padding rows. Each rank then slices the MLP output back to its own `[n_r,H]` rows: rank 0 takes `[0:6]`, rank 1 `[6:7]`, rank 2 `[7:8]`, and rank 3 the empty `[8:8]` slice.

### Formula and symbols

$$[n_r,H]\rightarrow[L,H],\qquad L=\max_r n_r$$

$$B=L\times G,\qquad N=\sum_r n_r,\qquad P=B-N$$

$$E=G\times\max_r n_r\times H,\qquad \frac{E}{N\times H}=\frac{24H}{8H}=3$$

| Symbol | Meaning | Source |
|---|---|---|
| $n_r$ | Real rows contributed by rank $r$ | Constructed requests: 6, 1, 1, 0 |
| $H$ | Values in each activation row | Shared shape symbol; no numeric width assumed |
| $L$ | Rows in every padded local tensor | $\max(6,1,1,0)=6$ |
| $G$ | Number of DP workers and receive buffers | Four |
| $B$ | Rows in each GPU's raw receive buffer | $L\times G=24$ |
| $N$ | Real rows across the service | $6+1+1+0=8$ |
| $P$ | Padding rows in each raw receive buffer | $B-N=16$ |
| $E$ | Elements reserved in each raw receive buffer | $4\times\max_r n_r\times H=24H$ |

### The numbers on the stage

$$L=\max(6,1,1,0)=6,\qquad B=4\times6=24$$

$$N=6+1+1+0=8,\qquad P=24-8=16$$

$$E=4\times\max(6,1,1,0)\times H=24H,\qquad \frac{24H}{8H}=3\times$$

The raw buffer contains $0+5+5+6=16$ padding rows. It reserves three element slots for every real element slot. Concat keeps $6+1+1=8$ real rows for the MLP; slicing the MLP output returns 6, 1, 1 and 0 rows to ranks 0, 1, 2 and 3.

### Scope

The scheduler counts prefill positions and decode requests differently; the stage defines both mappings for this constructed example. The byte size of a row, the numeric value of $H$, network traffic, elapsed time and throughput are not measured. The $3\times$ figure compares element slots, not bytes or speed. This buffer, MLP and local-slice path is the pinned DeepSeek-V2 implementation, not a rule for every model.

### Next

Step 2 uses the implemented round-robin dispatcher to produce the same A→0, B→1 and C→2 assignments, then follows those local rows through the same padding, all-gather and real-row concat path.

Sources: `sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4`, `python/sglang/srt/managers/scheduler.py:405-443`, `python/sglang/srt/models/deepseek_v2.py:535-563,650-678`, `python/sglang/srt/model_executor/forward_batch_info.py:226-232`; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dp-attention/readme.md:249-273,320-355`.

## Step 2 · Round robin sends, then advances

**One sentence.** The implemented dispatcher sends A, B, C and D to ranks 0, 1, 2 and 3 by arrival order, advancing the counter after each send and wrapping it to zero after D.

### On the stage

- A persistent rule says that only request arrival order chooses the rank; prompt size does not participate. A, B and C contain 6, 1 and 1 constructed prompt positions, and D contains two.
- Each request card shows the counter before and after its send: `c=0 → send A to rank 0 → c=1`, `c=1 → send B to rank 1 → c=2`, and `c=2 → send C to rank 2 → c=3`. The global `c` value changes in the same phases.
- D then arrives with `c=3`. Its card changes to `c=3 → send D to rank 3 → c=0`, and rank 3 receives two rows. The modulo-four counter has wrapped.
- The closing buffer path is explicitly labelled `before D`. It preserves Step 1's `[6,1,1,0]` counts: local `[n_r,H]` tensors pad to six rows, all-gather gives every GPU a `[24,H]` receive buffer, and concat sends only the real `[8,H]` rows to shared TP work. D's later arrival does not rewrite that earlier ledger.

### Formula and symbols

$$r_i=i\bmod G,\qquad c_{i+1}=(c_i+1)\bmod G$$

| Symbol | Meaning | Source |
|---|---|---|
| $i$ | Zero-based incoming request index | A is 0, B is 1, C is 2, D is 3 |
| $G$ | Number of DP workers | Four |
| $r_i$ | Rank selected for request $i$ | $i\bmod4$ |
| $c_i$ | Counter before request $i$ | Initially 0, then incremented after each send |

### The numbers on the stage

$$r_A=0,\quad r_B=1,\quad r_C=2,\quad r_D=3,\qquad c_0=0,\quad c_1=1,\quad c_2=2,\quad c_3=3,\quad c_4=0$$

The local row counts before D are $[6,1,1,0]$. Padding changes their shapes to four `[6,H]` tensors; all-gather produces `[24,H]` per GPU, and real-row concat produces `[8,H]` for shared TP work. The counter advances after sending; it does not measure queue length, prompt size or request cost.

### Scope

This is the pinned `round_robin_scheduler` behavior with four constructed tokenized requests. The function sends to the worker at the current counter and then increments that counter modulo the worker count. It does not inspect prompt sizes when choosing a rank. Request migration and the even alternative layout are not performed by this step.

### Next

Step 3 keeps the eight-row total and compares this uneven batch with a separate constructed E/F/G/H batch of two-row requests. It does not move or split A, B or C.

Sources: `sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4`, `python/sglang/srt/managers/data_parallel_controller.py:35-177`, `python/sglang/srt/managers/scheduler.py:405-443`; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dp-attention/readme.md:111-194,214-257`.

## Step 3 · Two different batches, same eight rows

**One sentence.** The separate E/F/G/H batch holds eight real rows in eight buffer slots per GPU, while the A/B/C batch needs 24 slots and 16 padding rows.

### On the stage

- The title and the `NOT A REBALANCING OF A/B/C` label introduce two different constructed batches. Both contain eight real rows and use one 24-row scale.
- Batch 1 keeps A, B and C whole. Their assignments are A→0, B→1 and C→2, with local counts `[6,1,1,0]`. Every local tensor pads to six rows, producing 24 buffer rows per GPU: eight real and 16 padding.
- Batch 2 introduces new requests E, F, G and H. Their assignments are E→0, F→1, G→2 and H→3. Each request contributes two rows, giving local counts `[2,2,2,2]`, eight buffer rows per GPU and zero padding.
- Unsplit A already contributes six rows to one worker, so A, B and C cannot produce Batch 2's layout. Nothing moves between the two batches.
- Blue real segments have equal length on the shared scale. Batch 2's track ends after eight rows; grey marks padding only in Batch 1.

### Formula and symbols

$$B_u=4\max(6,1,1,0)=24,\qquad B_e=4\max(2,2,2,2)=8$$

$$\Delta B=B_u-B_e$$

| Symbol | Meaning | Source |
|---|---|---|
| $B_u$ | Buffer rows per GPU in the A/B/C batch | Step 1: 24 |
| $B_e$ | Buffer rows per GPU in the separate E/F/G/H batch | $4\times2=8$ |
| $\Delta B$ | Buffer rows removed by the constructed comparison | $24-8=16$ |

### The numbers on the stage

$$B_u=24=8_{\mathrm{real}}+16_{\mathrm{pad}},\qquad B_e=8=8_{\mathrm{real}}+0_{\mathrm{pad}}$$

$$\Delta B=24-8=16\ \text{rows per GPU}$$

The padding removal equals the buffer reduction because each constructed batch has eight real rows.

### Scope

E, F, G and H form a separate constructed comparison, not a layout produced from A, B and C. The controller neither migrates nor splits those requests, and this step does not claim that round robin rebalances an existing batch. Buffer rows are not network bytes or elapsed time. Throughput still requires a separate measurement.

### Next

Step 4 returns to the live counter and distinguishes a tokenized request, which goes to one worker, from other control messages, which the controller broadcasts to every worker.

Sources: `sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4`, `python/sglang/srt/models/deepseek_v2.py:535-563`; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dp-attention/readme.md:259-355`.

## Step 4 · Message class selects the delivery path

**One sentence.** The two tokenized request classes take `dispatching` to one rank, while any other message class visits every worker without calling `round_robin_scheduler` or advancing its counter.

### On the stage

- `message class` means the message's Python type. This step replays Step 2's D just before delivery, when the counter was 3. D is the same constructed `TokenizedGenerateReqInput` carrying two prompt positions, not a second request.
- `TokenizedGenerateReqInput` and `TokenizedEmbeddingReqInput` both enter `dispatching`. In this round-robin configuration, that calls `round_robin_scheduler`: D goes only to rank 3, its local count becomes two, and the counter wraps from 3 to 0.
- CTRL is an unnamed message outside those two classes. Its branch loops over every worker and sends CTRL to ranks 0, 1, 2 and 3. That branch calls neither `dispatching` nor `round_robin_scheduler`, so the request counter stays at zero.
- Blue D and orange CTRL marks distinguish the two delivery paths. The compact phone cards retain both class names, both branches, the function name and the unchanged counter.

### Formula and symbols

$$\operatorname{dest}(D)=\{3\},\qquad \operatorname{dest}(CTRL)=\{0,1,2,3\},\qquad \Delta c_{\mathrm{CTRL}}=0$$

| Symbol | Meaning | Source |
|---|---|---|
| $\operatorname{dest}(D)$ | Workers receiving tokenized request D | `dispatching` selects round-robin rank 3 only |
| $\operatorname{dest}(CTRL)$ | Workers receiving the other message class | The `else` loop sends to all four workers |
| $\Delta c_{\mathrm{CTRL}}$ | Counter change caused by CTRL | Zero because this branch never calls `round_robin_scheduler` |
| `dispatching` | Function selected by the configured load-balancing method | Here it is `round_robin_scheduler` |

### The numbers on the stage

$$r_D=3,\qquad c_{\mathrm{after\ D}}=(3+1)\bmod4=0,\qquad c_{\mathrm{after\ CTRL}}=0$$

D changes only rank 3's local count from 0 to 2. CTRL has four destinations. Its `else` branch has no counter increment, so the value produced by D remains zero.

### Scope

The stage does not invent a concrete control-message subtype or a reason for the fan-out. It shows only the pinned `else` branch for messages outside the two tokenized request classes. It does not claim that CTRL carries work rows or changes scheduler state.

### Next

Step 5 selects the other named configuration, `SHORTEST_QUEUE`, and follows the first request into its pinned failure branch.

Sources: `sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4`, `python/sglang/srt/managers/data_parallel_controller.py:35-177`, especially `event_loop` and `round_robin_scheduler`.

## Step 5 · A named option that is not implemented

**One sentence.** The first tokenized request under `SHORTEST_QUEUE` raises `NotImplementedError` with zero worker deliveries, then the outer controller runner logs the exception and calls `kill_parent_process()`.

### On the stage

- `LoadBalanceMethod.SHORTEST_QUEUE` selects `shortest_queue_scheduler` through `dispatching`. The lookup chooses a function; it does not implement one.
- The first `TokenizedGenerateReqInput` enters `event_loop`, then calls the selected function. Its persistent status card changes to `NotImplementedError`, and the delivery record shows `r0=0`, `r1=0`, `r2=0` and `r3=0`. The zero-delivery result appears before the outer runner.
- The second panel then names `run_data_parallel_controller_process`. A process is a running program. The process running `launch_engine` is the DP controller's actual parent, while the DP controller is the parent of the `run_scheduler_process` workers it launched.
- The outer runner catches `Exception`, calls `logger.error(msg)`, then calls `kill_parent_process()`. These are calls made by the controller runner, not by a scheduler worker.

### Formula and symbols

$$\operatorname{shortest\_queue\_scheduler}(req)\rightarrow \operatorname{NotImplementedError},\qquad (d_0,d_1,d_2,d_3)=(0,0,0,0)$$

| Symbol | Meaning | Source |
|---|---|---|
| $req$ | First tokenized generate request | Constructed trigger for the pinned branch |
| $d_r$ | Deliveries to rank $r$ from this dispatch | Zero because the selected function raises before any worker send |
| `launch_engine process` | Process that launched the DP controller | `server.py` creates the controller with `mp.Process` |
| `parent(DP controller)` | Actual parent resolved inside the kill helper | `current_process.parent()` in `utils.py` |

### The numbers on the stage

$$d_0+d_1+d_2+d_3=0+0+0+0=0$$

There is no queue-length arithmetic to evaluate. The function contains no queue measurement, comparison or worker send. All four delivery counts are zero before the slide introduces the outer catch.

### Scope

The stage does not infer a shortest-queue policy, an exit code, or the final state of the launcher, controller or workers. It shows the pinned parent relationship and call order only. Calling `kill_parent_process()` is not evidence that any process has already exited.

### Next

Step 6 closes by placing the implemented round-robin path, the padding arithmetic and this unimplemented alternative on one decision map.

Sources: `sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4`, `python/sglang/srt/managers/data_parallel_controller.py:35-214` for method selection, worker creation and the catch sequence; `python/sglang/srt/server.py:361-417` for `launch_engine` launching the controller; `python/sglang/srt/utils.py:354-394` for the controller's parent lookup and kill calls.

## Step 6 · Choose by implementation and batch shape

**One sentence.** On the pinned DeepSeek-V2 path, the maximum local row count sets a 24-row raw buffer, only eight real rows enter the MLP before local slicing, and the two dispatcher configurations have different outcomes.

### On the stage

- This closing map is scoped to the pinned DeepSeek-V2 path. The buffer panel is labelled `before D`. It repeats Steps 1–3 on one 24-row scale: A, B and C produce 24 rows and 16 padding rows per GPU, while the separate E/F/G/H batch of two-row requests produces eight rows and no padding. Each constructed batch has eight real rows.
- The full consumer chain is `raw [24,H] → concat only real [8,H] → MLP [8,H] → local slice [n_r,H]`. The raw buffer reserves `4×max(n_r)×H=24H` elements per GPU, or `24÷8=3×` the real element slots. Padding does not enter the MLP. Each rank slices the MLP output to its own rows.
- The dispatch panel shows the round-robin deliveries A→0, B→1 and C→2 with counter 3. In the alternative `SHORTEST_QUEUE` configuration, the first request raises `NotImplementedError` with zero deliveries.
- Returning to round robin, the message panel shows D going only to rank 3 and wrapping the counter to zero. CTRL then goes to all four workers and leaves that counter unchanged.
- The final line marks round-robin delivery implemented and shortest-queue routing failing in this pinned source. Speed remains unmeasured.

### Formula and symbols

$$r_i=i\bmod4,\qquad B=4\max_r n_r,\qquad P=B-8$$

$$E=4\max_r n_r\times H=24H,\qquad \frac{E}{8H}=3$$

| Symbol | Meaning | Source |
|---|---|---|
| $r_i$ | Round-robin destination for request $i$ | Step 2 |
| $B$ | Buffer rows per GPU | Steps 1 and 3 |
| $P$ | Padding rows per GPU | Uneven 16, even 0 |
| $E$ | Elements in each uneven raw receive buffer | $4\times6\times H=24H$ |

### The numbers on the stage

$$r_A=0,\quad r_B=1,\quad r_C=2,\qquad B_u=24,\quad B_e=8$$

$$E=4\times\max(6,1,1,0)\times H=24H,\qquad \frac{24H}{8H}=3\times$$

The MLP consumes the concatenated `[8,H]` tensor. Local output slices are `[0:6]`, `[6:7]`, `[7:8]` and `[8:8]` for ranks 0, 1, 2 and 3. The message destinations are one for D and four for CTRL. The unimplemented alternative has zero successful deliveries. No timing result is derived.

### Scope

This is a constructed summary of the pinned initial controller and DeepSeek-V2 decoder path, not a production configuration recommendation or a rule for other models. The E/F/G/H batch is separate; it is not produced by splitting or migrating A, B and C. The $3\times$ slot amplification is an element-count ratio, not a byte, traffic, time or throughput measurement. The chapter does not claim that round robin balances request cost or improves throughput.

### Next

The chapter closes by answering its opening questions: round robin sends and advances, the maximum local row count determines padding, and `SHORTEST_QUEUE` selects a function whose routing body is unimplemented in this source. No next-chapter question is left open.

Sources: `sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4`, `python/sglang/srt/managers/data_parallel_controller.py:35-177`, `python/sglang/srt/models/deepseek_v2.py:535-563,650-678`, `python/sglang/srt/model_executor/forward_batch_info.py:226-232`.
