## Step 1 · Fit the model, then cross two stages

**One sentence.** One 16 GB GPU cannot hold this constructed 26 GB model, so two GPUs hold four layers each before request group A crosses them.

### On the stage

- The memory example is constructed, not measured. Each of eight layers has 3 GB of weights. Each GPU has a 16 GB limit. Gold bars are weights; KV means saved token history and is a separate memory term.
- One GPU would need 24 GB of weights plus 2 GB of KV, 26 GB in total, so it does not fit. The second panel appears next: each PP stage has four layers, 12 GB of weights plus 1 GB of KV, so each GPU needs 13 GB and fits.
- Both memory bars start at zero and use the same 26 GB scale. The red line marks the same 16 GB limit in each panel. The split bar is labelled S0 = S1 because both stages have the same constructed budget. On phones, the detailed bars then collapse into two lines with the same `26 > 16` and `13 ≤ 16` arithmetic before the grid appears.
- The grid then defines a PP stage as consecutive layers. GPU 0 holds layers 1–4 and GPU 1 holds layers 5–8. A is one request group, a slot is one time column, a stage-slot is one stage's cell, and an activation is a layer output.
- In slot 1, stage 0 computes A while stage 1 is idle. In slot 2, stage 1 computes A while stage 0 is idle. The final count is two compute cells plus two idle cells. Different groups can overlap even though A must go S0→S1.

### Formula and symbols

$$W=Lw,\qquad K=Pk,\qquad T_{\mathrm{one}}=W+K,\qquad T_{\mathrm{stage}}=\frac{L}{P}w+k$$

$$C=P\times S,\qquad U=P,\qquad I=C-U$$

| Symbol | Meaning | Source |
|---|---|---|
| $L$ | Model layers | Eight in this constructed example |
| $w$ | Weights per layer | Constructed as 3 GB |
| $W$ | Total weights | $Lw=24$ GB, excluding KV |
| $P$ | PP stages | Two: stage 0 and stage 1 |
| $k$ | KV per stage | Constructed as 1 GB |
| $K$ | Total KV | $Pk=2$ GB, separate from weights |
| $T_{\mathrm{one}}$ | Memory needed on one GPU | $W+K=26$ GB |
| $T_{\mathrm{stage}}$ | Memory needed on each GPU after the split | $(L/P)w+k=13$ GB |
| $S$ | Time slots for A to cross both stages | Two |
| $C,U,I$ | Capacity, useful compute cells and idle cells | Four, two and two |

### The numbers on the stage

$$W=8\times3=24\ \mathrm{GB},\qquad K=2\times1=2\ \mathrm{GB}$$

$$T_{\mathrm{one}}=24+2=26>16\ \mathrm{GB},\qquad T_{\mathrm{stage}}=4\times3+1=13\le16\ \mathrm{GB}$$

$$C=2\times2=4,\qquad U=2,\qquad I=4-2=2$$

The 24 GB weight budget never includes KV. The memory values and the one-slot computation are teaching inputs, not measurements.

### Background

Pipeline parallelism (PP) partitions a model's consecutive layers into stages so a large model can occupy more devices. Each stage keeps its own layers' weights and KV. This example demonstrates that memory reason for PP; it does not claim PP is the only way to fit a model or compare quantization and other deployment choices.

A PP stage owns part of the same model. It differs from an SGLang-Omni runtime stage, which can represent a processing component such as a thinker or talker. This chapter uses only forward passes; it does not discuss backward passes, training schedules, 1F1B or virtual pipelines.

### Next

Step 2 runs four request groups without overlap and counts the full baseline's compute and idle cells.

Sources: [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html) §5.1–5.3, `course-material/eng/part3/Chapter4_Scaling-Out.md:132-165` and `course-material/ch/part3/第4章_横向扩展.md:132-165`, pinned at `datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`. The PP-stage boundary differs from the Omni-stage boundary defined in `src/components/viz/StagesSchedulers.svelte:24,165-227`.

## Step 2 · Without overlap: eight slots

**One sentence.** Four request groups take eight slots in a constructed, fully serial baseline.

### On the stage

- The order is `A@S0 → A@S1 → B@S0 → B@S1 → C@S0 → C@S1 → D@S0 → D@S1`. S0 and S1 are the two PP stages from Step 1.
- Each phase reveals one time slot. One cell turns blue with its group letter while the other stage's cell becomes grey.
- The two rows have eight slots each, sixteen stage-slots in total. Eight cells compute and eight are idle.
- The title and footnote label this a constructed, fully serial baseline. It is not a claim that SGLang's normal PP scheduler uses this schedule.

### Formula and symbols

$$T_{\mathrm{serial}}=M\times P,\qquad C_{\mathrm{serial}}=P\times T_{\mathrm{serial}},\qquad I_{\mathrm{serial}}=C_{\mathrm{serial}}-M\times P$$

| Symbol | Meaning | Source |
|---|---|---|
| $M$ | Request groups | Four: A, B, C and D |
| $P$ | PP stages | Two from Step 1 |
| $T_{\mathrm{serial}}$ | Slots with no overlap | $M\times P=8$ |
| $C_{\mathrm{serial}}$ | Stage-slot capacity | Two rows times eight slots |
| $I_{\mathrm{serial}}$ | Idle cells | Total capacity minus eight useful jobs |

### The numbers on the stage

$$T_{\mathrm{serial}}=4\times2=8,\qquad C_{\mathrm{serial}}=2\times8=16,\qquad I_{\mathrm{serial}}=16-8=8$$

Every group still does the same two useful jobs as in Step 1. The four groups do eight useful jobs in total.

### Background

The baseline holds the next group until the current group finishes every stage. It makes the cost of having no overlap visible. The following steps change only when groups may start; they do not change the two stages or the one-slot computation assumption.

### Next

Step 3 names each small request group a microbatch and lets B enter stage 0 as A enters stage 1.

Sources: [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html) §5.2, `course-material/ch/part3/第4章_横向扩展.md:142-150`, pinned at `datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`.

## Step 3 · From constructed grid to real PP

**One sentence.** Several requests can share a decode batch while the PP loop launches current work, processes earlier results and sends current activations onward.

### On the stage

- A microbatch is a small unit of existing work. A, B and C in the grid are constructed batches, not a default of one request per grid cell.
- Plain labels define the implementation words before the panel uses them: `ScheduleBatch` is one batch plus its requests, `running_mbs` saves running batches, and `mb_id` is a slot number. The scope is ordinary decode with no extra buffered slot.
- Slot 1 computes A on stage 0 and leaves stage 1 idle. Slot 2 computes B on stage 0 and A on stage 1. Slot 3 computes C on stage 0 and B on stage 1.
- The real-PP panel appears with slot 1. It follows the stage-0, non-last scheduler on two PP stages. A and B are already-running decode batches. The real sequence is A→B→A, so slot 3 resumes A; C belongs only to the constructed grid.
- `running_mbs[mb_id]` restores the saved running batch. Each real-example `ScheduleBatch` has two constructed request IDs in `reqs`. Decode prepares one next token per request. The request-list shape is real.
- The action row launches the current batch, processes the previous batch's result, then sends the current batch's proxy. Slot 1 has no previous result. A proxy contains boundary activations for the next stage. Launch starts GPU work without waiting for that work to finish. The last rank sends outputs instead of making this proxy send.
- The last phase keeps the whole A→B→A sequence visible, explicitly marks C as grid-only, and adds the overlap summary and the question about D. Reduced motion shows the same final chain.

### Formula and symbols

$$s=p+i,\qquad L_{\mathrm{PP}}=P+d,\qquad next=(mb\_id+1)\bmod L_{\mathrm{PP}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $i$ | Zero-based microbatch index | A is 0, B is 1, C is 2 |
| $p$ | Zero-based PP-stage index | S0 is 0, S1 is 1 |
| $s$ | Zero-based slot where that group reaches that stage | Derived from $p+i$ |
| $P$ | PP-stage count | Two from Step 1 |
| $d$ | `pp_async_batch_depth` | No extra buffered slot on the stage means 0 |
| $L_{\mathrm{PP}}$ | `pp_loop_size` | $P+d=2$ |
| $mb\_id$ | Current microbatch-slot index | 0, 1, then 0 again |
| $next$ | `next_mb_id`, the slot whose earlier result is processed | $(mb\_id+1)\bmod2$ |

The scheduling formula applies inside the displayed grid. The loop indices apply to this two-stage, depth-0 example.

### The numbers on the stage

For A on S1, $i=0,p=1$, so $s=1$: slot 2 in the one-based labels. For B on S0, $i=1,p=0$, so $s=1$ as well. They compute together in slot 2. For C on S0, $i=2,p=0$, so $s=2$: slot 3, where B on S1 has $i=1,p=1,s=2$.

| Displayed slot | `mb_id` | Current `ScheduleBatch.reqs` | Previous result processed | Current proxy sent |
|---|---:|---|---|---|
| 1 | 0 | A: `[r1, r2]` | None yet | A |
| 2 | 1 | B: `[r3, r4]` | A | B |
| 3 | 0 | A: `[r1, r2]` | B | A |

Here $L_{\mathrm{PP}}=2+0=2$. Slot 2 therefore uses `next_mb_id = (1 + 1) mod 2 = 0`, which holds A. Slot 3 uses `(0 + 1) mod 2 = 1`, which holds B.

### Background

**Not drawn on the stage:** `mbs[mb_id]` receives `batch_to_run`, and `cur_batch` reads that scheduled batch. The stage omits these extra identifiers and keeps only the saved-batch bridge. Ordinary decode and no extra buffered slot correspond to non-speculative decode and `pp_async_batch_depth=0` in this example.

`ScheduleBatch.reqs` is the batch's request list, and `batch_size()` returns its length. When no prefill batch runs, `get_next_batch_to_run` can select the running decode batch. Decode preparation calls `alloc_for_decode` with `token_per_req=1`. This is the multi-request decode case. Step 8's separate one-request example only rules out using that same request's ungenerated future token; it does not rule out batching different existing requests.

At the pinned implementation, `_pp_exchange_outputs_before_forward` returns false in this non-speculative, depth-0 path. The visible order is therefore `_pp_launch_batch` for the current batch, `_pp_process_batch_result` for the previous slot, then `_pp_send_proxy_to_next_stage` for the current batch. That proxy send is guarded by `not self.pp_group.is_last_rank`; the last rank uses the output path instead. CPU result processing can overlap current GPU computation. Slot 3 reuses A's running record for another decode iteration, so no unseen finish or admission changes A into C. The constructed grid still excludes communication time and is not a measured trace.

### Next

Step 4 adds D and follows the constructed schedule through the last stage's final slot.

Sources: [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html) §5.2–5.3, `course-material/ch/part3/第4章_横向扩展.md:148-150,163`, pinned at `datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`; `sgl-project/sglang@9e29fd260f8b5ef8c5fca4d19b9599a46f1f4826`, `python/sglang/srt/managers/schedule_batch.py:390-395,645-649,1691-1692,1728-1731`, `python/sglang/srt/managers/scheduler.py:4723-4734`, and `python/sglang/srt/managers/scheduler_pp_mixin.py:104-116,187-215,237-268,703-711`.

## Step 4 · Fill, overlap, drain: five slots

**One sentence.** Four microbatches finish in five slots, with one idle cell at each end of the pipeline.

### On the stage

- Stage 0 computes A, B, C and D in slots 1–4, then idles in slot 5. Stage 1 idles in slot 1, then computes A, B, C and D in slots 2–5.
- Each phase adds one complete column. Slots 2–4 show both GPUs computing together.
- Fill is the start, when stage 1 must wait for its first input. Drain is the end, when stage 0 has no more groups to send.
- The final count is eight compute cells plus two idle cells, ten stage-slots in total.

### Formula and symbols

$$T_{\mathrm{pipe}}=M+P-1,\qquad C_{\mathrm{pipe}}=P\times T_{\mathrm{pipe}},\qquad I_{\mathrm{pipe}}=C_{\mathrm{pipe}}-M\times P$$

| Symbol | Meaning | Source |
|---|---|---|
| $M$ | Microbatches | Four: A through D |
| $P$ | PP stages | Two |
| $T_{\mathrm{pipe}}$ | Slots in the ideal pipeline | First group takes $P$ slots; each other group adds one |
| $C_{\mathrm{pipe}}$ | Stage-slot capacity | Two rows times five slots |
| $I_{\mathrm{pipe}}$ | Idle cells | Capacity minus eight useful jobs |

### The numbers on the stage

$$T_{\mathrm{pipe}}=4+2-1=5,\qquad C_{\mathrm{pipe}}=2\times5=10,\qquad I_{\mathrm{pipe}}=10-4\times2=2$$

The two idle cells are stage 1 in slot 1 and stage 0 in slot 5. All eight useful jobs from Step 2 remain present.

### Background

At `sgl-project/sglang@9e29fd260f8b5ef8c5fca4d19b9599a46f1f4826`, `event_loop_pp` rotates through microbatch slots, receives proxy tensors, launches batches, processes results and sends outputs onward. Its `pp_loop_size` is `pp_size + pp_async_batch_depth`. The implementation uses asynchronous sends and synchronous receives to preserve stage order. The stage grid here is a simplified forward-only teaching schedule, not a literal trace of that loop.

### Next

Step 5 draws the serial and pipelined schedules on the same scale and derives their ideal time ratio and bubble percentage.

Sources: [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html) §5.2, `course-material/ch/part3/第4章_横向扩展.md:150-157`, pinned at `datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`; `sgl-project/sglang@9e29fd260f8b5ef8c5fca4d19b9599a46f1f4826`, `python/sglang/srt/managers/scheduler_pp_mixin.py:160-278,703-715`.

## Step 5 · Same work, less ideal time

**One sentence.** The ideal pipeline cuts the constructed whole-batch makespan from eight slots to five while preserving all eight jobs.

### On the stage

- The left and right grids use the same cell width and contain the same eight useful jobs. Here t is one stage computation slot. The serial schedule takes 8t; the pipeline takes 5t.
- A finishes after 2t and B, C and D each add 1t. This derives the `(4 + 2 − 1)t` formula from the visible grid.
- Whole-batch makespan runs from the first group's start to the last group's finish. The revealed lines derive the two durations and their ratio, `8t ÷ 5t = 1.6`.
- The last two lines keep the same two idle cells but change the denominator. Two divided by all ten stage-slots gives 20%; two divided by eight useful compute cells gives 25%.
- The footnote limits the claim twice: 1.6 compares whole batches, not one request's latency, and it is not a measurement.

### Formula and symbols

$$T_{\mathrm{serial}}=MPt,\qquad T_{\mathrm{pipe}}=(M+P-1)t,\qquad R=\frac{T_{\mathrm{serial}}}{T_{\mathrm{pipe}}}$$

$$B_{\mathrm{capacity}}=\frac{I_{\mathrm{pipe}}}{C_{\mathrm{pipe}}},\qquad B_{\mathrm{work}}=\frac{I_{\mathrm{pipe}}}{MP}$$

| Symbol | Meaning | Source |
|---|---|---|
| $M$ | Microbatches | Four |
| $P$ | PP stages | Two |
| $t$ | One stage computation for one group | One slot in the constructed assumptions |
| $R$ | Serial makespan divided by pipeline makespan | Whole-batch ratio, not per-request latency or a benchmark |
| $B_{\mathrm{capacity}}$ | Idle share of total stage capacity | Idle cells divided by all stage-slots |
| $B_{\mathrm{work}}$ | Idle cells relative to useful work | Idle cells divided by useful compute cells |

### The numbers on the stage

$$T_{\mathrm{serial}}=4\times2t=8t,\qquad T_{\mathrm{pipe}}=(4+2-1)t=5t$$

$$R=\frac{8t}{5t}=1.6,\qquad B_{\mathrm{capacity}}=\frac{2}{10}=20\%,\qquad B_{\mathrm{work}}=\frac{2}{8}=25\%$$

The two times cancel the common $t$. Both bubble shares count the same two idle cells. The 20% denominator is all ten stage-slots; the 25% denominator is eight useful compute cells. They answer different questions.

### Background

The comparison changes scheduling only. Weights, model layers, useful jobs and the one-slot stage cost stay fixed. Communication, CPU work, kernel efficiency and stage imbalance are excluded. The ratio describes this whole batch's constructed schedule and cannot predict a real serving speedup or lower latency for one request.

### Next

Step 6 lets stage 1 take two slots per group and shows the faster stage waiting again.

Sources: [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html) §5.2–5.3, `course-material/ch/part3/第4章_横向扩展.md:150-161`, pinned at `datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`.

## Step 6 · Unequal stages add waiting

**One sentence.** When stage 1 takes two slots per group, stage 0 finishes early and waits for three slots.

### On the stage

- Both grids contain the same groups, A and B, and use the same cell width. The equal schedule gives each stage one slot per group; the unequal schedule gives stage 1 two.
- The unequal grid appears in the second phase. Stage 0 computes A and B in slots 1–2, then idles in slots 3–5. Stage 1 computes A in slots 2–3 and B in slots 4–5.
- The equal grid has four useful cells and two idle cells in six stage-slots. The unequal grid has six useful cells and four idle cells in ten stage-slots.
- These runtimes are constructed. They are not measured model layers or a claim that real stages always differ by two times.

### Formula and symbols

$$U=Gf+Gs,\qquad C=P\times T,\qquad I=C-U$$

| Symbol | Meaning | Source |
|---|---|---|
| $G$ | Groups | Two: A and B |
| $f$ | Fast-stage slots per group | One for stage 0 |
| $s$ | Slow-stage slots per group | Two for stage 1 in the unequal grid |
| $U$ | Useful compute cells | Sum of both stages' work |
| $T$ | Slots in the displayed schedule | Three when equal, five when unequal |
| $I$ | Idle cells | Capacity minus useful work |

### The numbers on the stage

For the unequal grid, stage 0 finishes both groups after one slot each, and stage 1 then needs two two-slot computations on the critical path:

$$T=1+2\times2=5,\qquad U=2\times1+2\times2=6$$

$$C=2\times5=10,\qquad I=10-6=4$$

Stage 0 contributes three of those idle cells; stage 1 contributes the initial fill cell.

### Background

The ideal formula in Step 5 assumes equal stage times. Unequal stages add waiting beyond that simple fill-and-drain model. Matching stage times can matter as much as adding more microbatches, but this chapter does not prescribe a layer partition or measure one.

### Next

Step 7 returns to Step 5's four A–D groups and equal one-slot stages. It splits each group into two microbatches and counts the boundary hand-offs.

Sources: [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html) §5.3, `course-material/ch/part3/第4章_横向扩展.md:159-165`, pinned at `datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`.

## Step 7 · Smaller batches: less bubble, more hand-offs

**One sentence.** Eight half-size microbatches halve the ideal bubble time while doubling fixed hand-offs, with the same total request work.

### On the stage

- A matrix row is one row of a request's matrix work, not a whole request. The constructed activation size is 1 MB per matrix row; this is a teaching input, not a measured tensor. Blue boxes are microbatches, and grey bars are bubble time.
- The example returns to Step 5's four A–D groups and equal one-slot stages. The first strip has four microbatches with eight matrix rows each. The animation starts with A in that same position and divides its rows at the four-row boundary. A1 and A2 preserve `4 + 4 = 8` rows and `4 MB + 4 MB = 8 MB`, then travel from S0 to S1. The live hand-off count changes from four to five. B, C and D repeat the same split and delivery one at a time, so the count goes `4→5→6→7→8`. Phones keep the per-group arithmetic and live count in one compact line.
- The completed view places the four original records above the eight delivered pieces. Every original has `4 + 4 = 8` rows after splitting, and both choices have `4×8 = 8×4 = 32` matrix rows per stage. The four original and eight smaller arrows are before-and-after alternatives, not twelve deliveries in one schedule.
- One hand-off delivers one microbatch's boundary activations from S0 to S1. Four original hand-offs carry 8 MB each; eight smaller hand-offs carry 4 MB each. Both totals are 32 MB, so splitting does not reduce the constructed activation payload.
- The benefit appears only after all four splits and deliveries. The original schedule has 2t of bubble time and a 5t ideal makespan. Each smaller job takes t/2, so its two bubble cells total 1t and its nine half-size slots make 4.5t. Desktop bars use one shared scale, 50 px = 1t. Phones show the same arithmetic without the bars.
- Both schedules have 8t of useful computation. The ideal makespan falls by 0.5t and ideal bubble time falls by 1t.
- The cost appears last. Matrix work per job falls from eight rows to four, while fixed hand-offs rise from four to eight. Desktop writes the total model as `5t + 4c` against `4.5t + 8c`; phones show the fixed-cost increase from 4c to 8c. Here c is the fixed scheduling and hand-off cost per microbatch. Smaller jobs may use the GPU less efficiently. Neither c nor real latency is measured.

### Formula and symbols

$$R=Mr,\qquad B=Mra,\qquad N=M(P-1)$$

$$U=MP\tau,\qquad T=(M+P-1)\tau,\qquad I=P(P-1)\tau,\qquad C_{\mathrm{model}}=T+Nc$$

| Symbol | Meaning | Source |
|---|---|---|
| $M$ | Microbatch count | Four, then eight |
| $P$ | PP stages | Two from Step 1 |
| $r$ | Matrix rows per microbatch | Eight, then four |
| $R$ | Rows per stage | Held at $Mr=32$ |
| $a$ | Constructed activation bytes per row | 1 MB per row, not a measurement |
| $B$ | Activation payload across the S0→S1 boundary | $Mra=32$ MB in both cases |
| $N$ | Fixed hand-offs | One per microbatch across one boundary |
| $\tau$ | Stage time per microbatch | $t$ originally, $t/2$ after splitting |
| $t$ | Original microbatch's stage time | The same constructed unit used in Step 5 |
| $U$ | Useful compute across both stages | $MP\tau=8t$ in both cases |
| $T$ | Ideal whole-batch makespan | $(M+P-1)\tau$ |
| $I$ | Ideal bubble time across both stage rows | Two cells times $\tau$ when $P=2$ |
| $c$ | Fixed scheduling and hand-off cost per microbatch | Constructed unit, not measured |
| $C_{\mathrm{model}}$ | Makespan plus fixed hand-off cost | A teaching model, not a latency prediction |

### The numbers on the stage

- Original: $M=4$, $r=8$, $\tau=t$, $N=4$, $ra=8$ MB. Therefore $T=5t$, $I=2t$ and $C_{\mathrm{model}}=5t+4c$.
- Half-size: $M=8$, $r=4$, $\tau=t/2$, $N=8$, $ra=4$ MB. Therefore $T=9\times t/2=4.5t$, $I=2\times t/2=t$ and $C_{\mathrm{model}}=4.5t+8c$.

For both cases, $R=32$ rows per stage, $B=32$ MB and $U=8t$. Across both stages, that is `2×32 = 64` row computations. The original useful computation is `4 microbatches × 2 stages × t = 8t`; the smaller one is `8 × 2 × t/2 = 8t`.

### Derived · not drawn

The smaller choice has the lower total in this cost model only when $4.5t+8c<5t+4c$, which means $c<t/8$. If $c>t/8$, the original choice has the lower modeled total. No value of c is measured here, so the figure does not declare a real winner. It also assumes that halving the rows halves $\tau$ exactly. Reduced GPU efficiency can invalidate that ideal scaling.

### Background

This is the benefit-and-cost comparison requested by the course: overlap can reduce bubbles, but more scheduling and communication events can add waiting, and each matrix operation has less parallel work. The 32 rows, 1 MB row size and c are constructed accounting inputs. They are not SGLang defaults, activation measurements or benchmark results.

### Next

Step 8 asks which work already exists and can become a microbatch: existing requests or prompt chunks, not future decode tokens. Its closing line carries this step's bubble-versus-hand-off trade-off into those examples.

Sources: [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html) §5.3, `course-material/ch/part3/第4章_横向扩展.md:159-165`, pinned at `datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`.

## Step 8 · Use existing work, not future tokens

**One sentence.** Pipeline microbatches can contain existing requests or existing prompt chunks, not tokens that decode has not generated.

### On the stage

- The decode panel is a new constructed example with one request. Token t1 can advance through S0 and S1. Token t2 is still a question mark because it has not been generated, so it cannot become a microbatch.
- The prefill panel is another new constructed example with one existing prompt. Each existing chunk is one microbatch. Its four chunks, p1 through p4, already exist and can follow the same five-slot schedule as Step 4.
- Blue marks available work. A question mark marks the ungenerated future token; it is not a grey idle cell. Grey dots in the prefill grid are the fill and drain idle cells, which are the remaining bubbles.
- The caption defines the remaining bubbles as idle cells left by fill and drain. The desktop closing keeps that definition beside Step 7's cost: smaller chunks add hand-offs. Phones use one compact trade-off line and keep the bubble definition in the caption. No new chunk size, byte total or measured latency is assigned to p1–p4.
- This is the chapter's closing scope. It does not leave a follow-up question or claim lower latency for one request's decode token.

### Formula and symbols

$$W_{\mathrm{prefill}}=\{p_1,p_2,p_3,p_4\},\qquad t_2\notin W_{\mathrm{available}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $W_{\mathrm{prefill}}$ | Existing work in the new prefill example | Four chunks shown on the stage |
| $p_i$ | Existing prompt chunk $i$ | Constructed from one prompt |
| $W_{\mathrm{available}}$ | Work that can be scheduled now | Excludes ungenerated tokens |
| $t_2$ | The next decode token | Depends on t1 and is not generated yet |

### The numbers on the stage

The prefill example has four chunks and two stages. It reuses the derived schedule length $4+2-1=5$ slots. Stage 0 computes p1–p4 in slots 1–4, and stage 1 computes them in slots 2–5. No timing or speedup is measured.

### Background

Autoregressive decode must produce the current token before the next token can be computed. It can overlap independent existing requests, but not future tokens of one request. Long prefill already has the full prompt, so SGLang can split it into chunks and process different chunks of the same request on different pipeline nodes.

At `sgl-project/sglang@9e29fd260f8b5ef8c5fca4d19b9599a46f1f4826`, the PP documentation describes this chunked-prefill case and a microbatching event loop with non-blocking P2P communication. This chapter does not expand dynamic-chunk size prediction, backward passes, 1F1B, interleaved virtual pipelines or combined TP/EP/PP deployment. It does not reproduce the documentation's benchmarks.

### Next

The chapter closes here. It has separated the constructed scheduling benefit from fill and drain bubbles, unequal-stage waiting, extra hand-offs and the decode/prefill boundary.

Sources: [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html) §5.3, `course-material/ch/part3/第4章_横向扩展.md:161-165`, pinned at `datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`; `sgl-project/sglang@9e29fd260f8b5ef8c5fca4d19b9599a46f1f4826`, `docs/docs/advanced_features/pipeline_parallelism.mdx:12-20`.
