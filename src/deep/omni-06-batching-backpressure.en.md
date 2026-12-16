## Step 1 · One request map and one shared weight read

> **In one sentence:** Ch. 5 Step 7's retained KV transfer does not become ready work; in a separate ready Llama example, A and B share one 16 GB weight read before this chapter maps speech-request queues.

### What the picture shows

- Omni Ch. 5 Step 7's retained KV transfer does not resume or become ready work, and its lease is excluded from weight traffic. The top comparison then starts a separate, ready Learning SGLang Ch. 5 Step 2 Llama-3-8B/H100 example. Two separate 16 GB reads cost 32 GB of weight traffic. A and B sharing one read cost 16 GB, and two tokens still use one 4.8 ms step. This is a mechanism example, not an Omni benchmark.
- The implementation map follows a constructed speech request through Router/coordinator admission, `audio_encoder`, `thinker + talker_ar` (`OmniScheduler`), `code2wav` and `DirectResponseBody`, back to the client. `SimpleScheduler` collects ready work, `OmniScheduler` keeps running and waiting rows, and `DirectResponseBody` forwards client polls. FIFO means first in, first out.
- Step labels locate every following mechanism: collection in Step 2, AR in Step 3, optional reference encoding in Step 4, audio encoding in Step 5, whole-request and streaming Code2Wav in Step 6, the measured FIFO comparison in Step 7, admission in Step 8 and response polling in Step 9. The map explicitly marks Step 2's five-ms counterfactual, Step 4's teaching cap four, Step 6's constructed selector, Step 8's teaching cap two and no-fail-fast lane (a made-up queue), and Step 9's hypothetical pump. On the measurement card, B names a batch cap rather than request B: B1 handles one request per call and B8 handles up to eight.
- The map uses real implementation names with constructed A and B. Optional reference encoding is a side input, and the historical FIFO measurement is evidence about batching rather than another stage in the request route.

### Work through the numbers

Let $W=16\,\mathrm{GB}$ be the weight bytes read for one pass and $T=4.8\,\mathrm{ms}$ its step time in the borrowed example. Separate reads for A and B give:

$$2W=2\times16=32\,\mathrm{GB}$$

Sharing the read gives $W=16\,\mathrm{GB}$. The saved weight traffic is $32-16=16\,\mathrm{GB}$, while the displayed step remains $T=4.8\,\mathrm{ms}$.

| Symbol | Meaning | Source |
|---|---|---|
| $W$ | Weight bytes in one model pass | Learning SGLang Ch. 5 Step 2 |
| $T$ | Time of the shared step in that example | Learning SGLang Ch. 5 Step 2 |

### Route boundaries and sources

The map does not claim that every model enables every optional path. `ReferenceEncodeService` needs its batch hook for the Step 4 comparison. Step 6 keeps whole-request and streaming vocoder states separate. Step 7's B1/B8 numbers belong to the later historical H200 setup.

- <code>sglang_omni/scheduling/<wbr>simple_scheduler.py:45-80,148-197</code>: the one-shot collection used at the mapped encoder and whole-request vocoder points.
- <code>sglang_omni/scheduling/<wbr>omni_scheduler.py:566-617</code>: the AR scheduler's running and waiting sets.
- <code>sglang_omni/scheduling/<wbr>reference_encoder.py:139-196</code>: optional reference encoding and its capability check.
- <code>sglang_omni/models/minicpm_o/<wbr>stages.py:166-202,397-465</code>: audio encoding and whole-request Code2Wav.
- <code>sglang_omni/scheduling/<wbr>streaming_vocoder.py:776-817</code>: the streaming vocoder path.
- <code>sglang_omni_router/src/http_relay/<wbr>response_body.rs:75-101</code>: direct response polling.

### Next

Step 2 starts at `SimpleScheduler.collect_batch`, where ready work can run immediately or wait for a collection deadline.

## Step 2 · Collection delay postpones compute

> **In one sentence:** The shipped zero-wait path collects A and B now; the five-ms teaching comparison collects them at five ms, before C arrives at six ms.

### What the picture shows

- Both panels use the same input: four scheduling-batch slots, A arriving first at 0 ms, B also ready, and C arriving at 6 ms.
- The left panel is the shipped path with `max_batch_wait_ms=0`. It plays first, collects the ready A and B, leaves two slots empty, and starts compute at 0 ms.
- The right panel is the teaching comparison with `max_batch_wait_ms=5` and `batch_wait_when_idle=true`. A's arrival at 0 ms sets the deadline to $0+5=5$ ms. The scheduler still has only A and B at that deadline and starts compute at 5 ms.
- The animation finishes the shipped collection before moving the comparison cursor to its deadline. C then arrives at six ms and misses both collections.
- Phones show the shipped panel first, the teaching panel second, and two compact final records. The records preserve both start times, the idle flag, the empty slots on the shipped path, and C's late arrival.
- Blue marks queued work that can run. Orange marks the extra collection wait. C's mark at six ms misses both collections.
- The timelines omit GPU compute, an earlier running batch, network transfer and other queues. Only the collection budget changes.

### Work through the numbers

Let $W=5\,\mathrm{ms}$ be the active collection budget and $W_0=0\,\mathrm{ms}$ the zero-delay budget. With every other duration omitted, the extra delay before A and B start is:

$$\Delta t=W-W_0=5-0=5\,\mathrm{ms}$$

The batch cap is $B=4$ and the ready-request count is $N=2$, so the empty-slot count is:

$$E=B-N=4-2=2$$

| Symbol | Meaning | Source |
|---|---|---|
| $W$ | Active collection budget in the comparison panel | Teaching construction of five ms |
| $W_0$ | Collection budget on the shipped path | Shipped zero-delay setting |
| $\Delta t$ | Start-time difference caused by collection in this example | Five ms minus zero ms |
| $B$ | Capacity of one scheduling collection | Four constructed slots |
| $N$ | Requests present when collection starts | Requests A and B |
| $E$ | Slots without a request | Four slots minus two requests |

These values describe only the constructed timelines. Five ms is not a measured latency, and $B=4$ is not a claimed model default. Real completion time also includes compute and other waiting.

### What zero delay removes

`SimpleScheduler.collect_batch()` starts with the first message. When a `batch_compute_fn` exists and the cap exceeds one, it calls `get_nowait()` for more available messages. An empty queue and a zero budget end collection immediately. A cap of four therefore does not require four requests.

With `batch_wait_when_idle=true`, the first message establishes a collection deadline. If the queue is empty, the code performs a blocking `get(timeout=remaining)` for the remaining budget. No request arrives within five ms in this example, so the wait postpones A and B without making the batch larger.

### Boundaries and sources

This step covers one-shot `new_request` collection in `SimpleScheduler`; it does not describe an AR (autoregressive) running batch, where each round gives every unfinished request its next token. With `batch_wait_when_idle=false`, the first message does not establish an idle deadline. Collection can start a deadline after a second message arrives. The figure also omits the `max_batch_cost` path, which leaves a message for later when its cost would exceed the budget.

- <code>sglang_omni/scheduling/<wbr>simple_scheduler.py:45-80</code>: constructor arguments for `batch_compute_fn`, `max_batch_size`, `max_batch_wait_ms` and `batch_wait_when_idle`.
- <code>sglang_omni/scheduling/<wbr>simple_scheduler.py:148-197</code>: first-item collection, the size cap, remaining-budget waits and zero-delay exit.
- <code>sglang_omni/scheduling/<wbr>simple_scheduler.py:248-280</code>: one call to `batch_fn`, followed by per-message results in collection order.

Line numbers refer to <code>origin/main@<wbr>21a6d229c3d2075da5e97848f94e0d2ac8a2781a</code>.

### Next

Step 3 applies that AR rule. A request stays in the running batch across these rounds, and a waiting request can take a row when another request finishes.

## Step 3 · A running batch keeps requests across rounds

> **In one sentence:** Round 1 adds one token to A and B and finishes A; C then passes the row and token checks, runs its own first pass, and joins B for the next decode.

### What the picture shows

- A running row is one unfinished request's place across rounds. This teaching example has two rows and a 14-token budget. One ordinary decode round adds one token to each row that it processes.
- Initially A holds row 0 with five tokens and B holds row 1 with seven. C has three prompt tokens and waits. There is no free row, and the teaching token sum is $12+3=15>14$.
- Round 1 changes A from five to six tokens and B from seven to eight. A finishes and releases row 0; B stays in row 1. C now has a free row, and $8+3=11\leq14$ leaves token room.
- C's first pass is prefill: it reads C's three prompt tokens and produces C's first new token, so C changes from three to four. B waits at eight during this separate pass. C takes row 0 while B keeps row 1.
- Round 2 decodes B and C together. B changes from eight to nine and C from four to five, ending at $9+5=14\leq14$.
- Blue marks a running row, orange a waiting request and grey a finished request. The bottom lines preserve the row identities and token arithmetic at each phase. Phones show one changing panel at a time. The final summary lists round-1 A/B decode first, then C's separate first pass and round-2 B/C decode on the next line, alongside the reused row and all three token totals.

### Work through the numbers

Let the request-row cap be $R=2$. Round 1 starts with $U_1=2$ running requests:

$$F_1=R-U_1=2-2=0$$

After A finishes and before C joins, $U_2=1$:

$$F_2=R-U_2=2-1=1$$

For the teaching token check, let $T=14$ be the budget, $E$ the stored tokens still in the running batch, and $I=3$ C's incoming prompt tokens. The example requires $E+I\leq T$:

$$\text{initially: }E+I=(5+7)+3=15>14\Rightarrow C\text{ waits}$$

$$\text{after A finishes: }E+I=8+3=11\leq14\Rightarrow C\text{ may start}$$

C's prefill produces one token, giving $8+4=12$. The next decode adds one token to each row, giving $9+5=14$.

| Symbol | Meaning | Source |
|---|---|---|
| $R$ | Request-row cap | Two constructed teaching rows |
| $U_1,U_2$ | Running requests before and after A finishes | Two, then one |
| $F_1,F_2$ | Free rows before and after A finishes | $R-U$, giving zero, then one |
| $T$ | Teaching token budget | Constructed value 14 |
| $E$ | Stored prompt-plus-output tokens still in the running batch | Initially 12; after A finishes, B's 8 |
| $I$ | Incoming request's prompt tokens in this simplified check | C's constructed three tokens |

These token counts are a teaching abstraction, not the implementation's complete admission formula. The pinned ordinary paged path accounts for allocated KV through remaining capacity, reserves estimated future decode tokens and overhead, and uses a strict `<` comparison. The slide's `existing + incoming ≤ token budget` is deliberately limited to this constructed example.

### How this differs from one-shot collection

Step 2's `SimpleScheduler` invokes `batch_fn` once for a collection and returns each result. An AR request advances through many prefill/decode rounds. `OmniScheduler` consequently retains both `waiting_queue` and `running_batch`, then checks whether each pass can admit a prefill.

This pattern is continuous batching: unfinished requests remain in the running set, completed requests release rows, and waiting requests refill them. Continuous describes the scheduling set across rounds. It does not promise a busy GPU at every instant or one GPU kernel per request.

### Why C gets a separate first pass

The scheduler selects C's prefill while B's existing decode batch waits. After C's prefill returns, its row joins the running batch; the next selection can then decode B and C together. The animation shows those three states instead of making C appear from nowhere inside a joint decode.

The one-token statements cover ordinary, non-speculative decode rows in this example. A chunked prefill can produce no token in an intermediate pass, speculative decoding can commit several tokens, and a row not selected for a pass produces none.

### Configuration helpers · not drawn on the stage

`build_generation_batch_overrides()` normalizes `max_running_requests`. Unless explicitly overridden, `cuda_graph_max_bs` and `torch_compile_max_bs` inherit it, and the helper constructs the CUDA Graph batch ladder. `validate_generation_batch_policy()` checks positive limits and whether graph and model-buffer capacities cover the running cap.

These helpers create and validate `ServerArgs`. They contain no `waiting_queue.append`, `running_batch.reqs` or round-by-round scheduling loop. MiniCPM-o's talker factory currently passes a running cap of 32 and sets `max_total_tokens = 32 * max_seq_len`; the figure's two rows do not depict that default.

### Boundaries and sources

This step covers normal completion, C's prefill and refill. It omits priority, preemption, session row reuse, chunked prefill and optional prefill coalescing. The current `OmniScheduler` has configurable prefill waiting windows, so this figure does not claim that AR never waits deliberately.

- <code>sglang_omni/scheduling/<wbr>omni_scheduler.py:566-617</code>: read the running cap from the model runner and initialize `waiting_queue` and `running_batch`.
- <code>sglang_omni/scheduling/<wbr>omni_scheduler.py:2764-2805</code>: test whether the running batch admits prefill and whether requests remain allocatable.
- <code>sglang_omni/scheduling/<wbr>generation_batch_policy.py:229-290</code>: construct running, CUDA Graph and torch.compile batch settings; `363-461`: validate those limits.
- <code>sglang_omni/models/minicpm_o/<wbr>stages.py:251-307</code>: MiniCPM-o talker's default running cap of 32 and policy validation.
- `python/sglang/srt/managers/scheduler.py:3934-4003`: merge the previous extend batch and choose prefill before the existing decode batch.
- `python/sglang/srt/managers/scheduler_components/batch_result_processor.py:1029-1049,1111-1131`: one output token per processed ordinary, non-speculative decode row.
- `python/sglang/srt/managers/schedule_policy.py:673-680,733-737,1404-1439` and `python/sglang/srt/mem_cache/prefill_budget.py:91-130`: remaining capacity, future reservations, overhead and the strict token comparison.

Omni line numbers refer to <code>origin/main@<wbr>21a6d229c3d2075da5e97848f94e0d2ac8a2781a</code>. SGLang line numbers refer to its pinned `sglang==0.5.23` source at `297e54fd105e974cdf401e5b4d20253a22c16f90`.

### Next

Step 4 returns to one-shot work. `ReferenceEncodeService` drains only requests already in its queue, and a larger cap enables batching only when the hook supports it.

## Step 4 · Shipped single calls before one optional batch call

> **In one sentence:** Shipped cap one makes three direct `encode_one()` calls, teaching cap four with a capable hook makes one `encode_batch()` call, and both paths return A, B and C before D arrives.

### What the picture shows

- Both panels start with the same ready A, B and C, zero collection delay and late D. The shipped path plays first. Its cap is one, `batch_queue = None`, and the three rows are direct `encode_one(A)`, `encode_one(B)` and `encode_one(C)` calls. A→B→C is a constructed play order, not a service serialization guarantee; direct calls from separate callers can overlap.
- The hook is the model's encoder implementation. `hook.can_encode_batch() = true` means that implementation accepts a list of requests. The teaching panel uses the same three rows with cap four, so `batch_queue` collects all three requests with `get_nowait()`. One `encode_batch([A, B, C])` call feeds all three result rows, and one of the four slots remains empty.
- The default animation shows A's call and result, B's call and result, then C's call and result. D arrives after those three calls. The teaching animation then collects all three, runs one call, returns all three results and lets D arrive after that collection. D therefore misses the completed work on both paths.
- Both panels end with `3/3 results returned`. The left D goes to the next `encode_one`; the right D goes to the next collection. Neither path retains an AR running batch.
- On desktop, blue marks encoding work and orange marks late D. Phones use neutral cards without that color legend. A phone shows the changing panel during the sequence, then two compact records with the call counts, all three results and late D on each path.

### Work through the numbers

Let the ready-request count be $N=3$ and the shipped cap be $B_0=1$. The shipped path needs:

$$C_0=N/B_0=3/1=3\text{ direct calls}$$

For the teaching cap $B=4$, the collected count and unused-slot count are:

$$K=\min(B,N)=\min(4,3)=3,\qquad E=B-K=4-3=1$$

One batch call covers those $K=3$ requests, so $C_1=1$. Both paths return $R=3$ results. D is not part of $N$ because it arrives after the calls on each path.

| Symbol | Meaning | Source |
|---|---|---|
| $N$ | Ready requests at the start of each path | A, B and C; D has not arrived |
| $B_0$ | Shipped request cap | Constructor default one |
| $C_0$ | Direct calls on the shipped path | Three requests divided by one request per call |
| $B$ | Teaching request cap | Constructed value four |
| $K$ | Requests collected by the teaching batch | Minimum of four and three |
| $E$ | Unused teaching batch slots | Four slots minus three requests |
| $C_1$ | Calls on the teaching path | One `encode_batch()` call |
| $R$ | Complete results returned on each path | A.result, B.result and C.result |

### Default path and optional batching

The `ReferenceEncodeService` constructor defaults to a cap of one and zero collection delay. It creates `queue.Queue` and its batch worker only when `max_batch_size > 1` and `hook.can_encode_batch()` returns true. With the shipped cap, `encode_leader()` sees `batch_queue = None` and calls `hook.encode_one(item)` directly. It takes no ordering lock, so separate callers can overlap these direct calls; the slide's A→B→C order only makes the call count readable.

The batch worker blocks on `get()` for its first message. With no work present, this wait does not postpone an existing request to find it companions. After that first message, the code uses `get_nowait()` up to the remaining capacity. Only a positive delay budget can add a deadline wait when the queue is temporarily empty. This step keeps the budget at zero, so only the three ready requests enter.

The batch compute call returns `list[ArtifactT | BaseException]`. The worker writes each artifact or exception into that request's own `Future`. If the batch hook raises an ordinary exception, `encode_batch()` falls back to per-item `encode_one()` calls, so one failure need not fail its peers.

### Boundaries and sources

This step does not claim that a MiniCPM-o model enables reference-encoding batches by default, and four is not a recommendation. It compares the shipped direct path with the optional mechanism in the current service. Cancellation, hook-level concurrency and operator padding are outside the figure.

- <code>sglang_omni/scheduling/<wbr>reference_encoder.py:139-196</code>: default cap, zero delay, hook capability check and batch queue/worker creation.
- <code>sglang_omni/scheduling/<wbr>reference_encoder.py:222-229</code>: direct `hook.encode_one(item)` when no batch queue exists.
- <code>sglang_omni/scheduling/<wbr>reference_encoder.py:231-290</code>: first-item wait, non-blocking collection, optional remaining-time wait, one batch call and per-request `Future` results.
- <code>sglang_omni/scheduling/<wbr>reference_encoder.py:317-342</code>: call the batch hook and fall back to per-item encoding after an ordinary exception.

Line numbers refer to <code>origin/main@<wbr>21a6d229c3d2075da5e97848f94e0d2ac8a2781a</code>.

### Next

Step 5 adds a mel-frame cost to each request. A request can wait for the next batch even when the request-count cap has room, if admitting it would exceed the cost budget.

## Step 5 · The frame budget can fill before the request count

> **In one sentence:** A and B cost 21,000 frames and C would raise the total to 27,000; three requests fit the count cap of eight, but C still waits for the next batch.

### What the picture shows

- The top line shows MiniCPM-o `audio_encoder`'s real configuration: at most eight requests, zero deliberate collection delay and at most 24,000 charged mel frames per batch.
- A mel frame is one small column of sound features. The conversion band turns 30 seconds of audio into 3,000 columns and zooms into one column: it holds 10 ms of mel features, so one second has 100 columns.
- The teaching example charges A for five full windows and B and C for two each. At 3,000 frames per full window, their costs are 15,000, 6,000 and 6,000.
- Both desktop panels start at the same origin and use one 27,000-frame scale. Their dashed 24,000-frame limits sit at the same position, so identical A and B segments have identical widths.
- The left panel collects A and B for 21,000, leaving 3,000. The right panel tries C, reaching 27,000 and crossing the dashed 24,000-frame limit.
- The animation holds C in `pending_messages`, reveals the fixed-width trial segment and the 27,000-frame total, then outlines that deferred segment and returns C with `appendleft()`. The trial stays visible so the arithmetic has a visible producer.
- The scheduler returns C to the head of `pending_messages` and ends this collection. C is deferred inside the scheduler, not rejected to the client. Both the request-count and frame-cost limits must pass.
- On phones, `1 mel frame = 1 column` keeps the caption's unit and the drawing's unit identical. One changing panel appears at a time. The final phase uses two compact records to preserve the A+B fit, C's deferral and the same arithmetic.

### Work through the numbers

The conversion band uses $r=100\,\mathrm{columns/s}$, derived from $1000\,\mathrm{ms}\div10\,\mathrm{ms}=100$:

$$30\,\mathrm{s}\times r=30\times100=3000\,\mathrm{columns}$$

Let a full window's charged frames be $F=3000$. A, B and C contain five, two and two charged windows:

$$C_A=5F=15000,\qquad C_B=2F=6000,\qquad C_C=2F=6000$$

Collecting only A and B gives:

$$C_{AB}=C_A+C_B=15000+6000=21000\leq24000$$

Adding C would give:

$$C_{ABC}=C_{AB}+C_C=21000+6000=27000>24000$$

The overflow is:

$$O=C_{ABC}-24000=27000-24000=3000$$

| Symbol | Meaning | Source |
|---|---|---|
| $r$ | Mel columns per second | 1,000 ms divided by 10 ms per column |
| $F$ | Charged frames in one full audio window | 30 seconds times 100 columns per second |
| $C_A,C_B,C_C$ | Scheduling costs of the three teaching requests | Five, two and two full windows times 3,000 |
| $C_{AB}$ | Combined cost of A and B | 15,000 plus 6,000 |
| $C_{ABC}$ | Hypothetical cost of all three | 21,000 plus 6,000 |
| $O$ | Frames by which three would exceed the budget | 27,000 minus 24,000 |

The five, two and two windows are teaching values. The real budget equals $8\times3000=24000$ full-window frames. This does not mean every eight short requests fill it, or that frame count is strictly proportional to latency.

### Where the cost comes from

`request_mel_frame_cost()` builds the encoder request. A request that skips encoding costs zero; every other request is charged its window count times the maximum window frames. Charging full windows deliberately bounds work after cross-request padding instead of summing only valid sound lengths.

`create_encoder_executor()` passes this function to `SimpleScheduler` as `request_cost_fn` and passes `max_batch_mel_frames` as `max_batch_cost`. During actual batch compute, inputs of different lengths are padded to the batch's largest frame count before one encoder call.

The collection loop checks both `len(batch) < max_batch_size` and `batch_cost + msg_cost <= max_batch_cost`. When count passes but cost fails, `appendleft()` retains the next item in pending. The scheduler does not skip it to search for a smaller later request.

### Boundaries and sources

The first message enters the batch before later messages undergo the overflow check. A single request whose own cost exceeds the budget can therefore run alone rather than becoming stuck forever. The figure omits that branch, and the cost budget is not an exact memory or FLOP measurement.

- <code>sglang_omni/models/minicpm_o/<wbr>config.py:57-70</code>: current audio-encoder cap of eight, zero delay and 24,000-frame budget.
- <code>sglang_omni/models/minicpm_o/<wbr>stages.py:166-202</code>: full-window cost function and its connection to `SimpleScheduler`.
- <code>sglang_omni/scheduling/<wbr>simple_scheduler.py:148-197</code>: count and cost caps, with `appendleft()` and collection exit on overflow.
- <code>sglang_omni/models/minicpm_o/<wbr>audio_encoder_batching.py:85-112</code>: cross-request padding and one batched encoder call.

Line numbers refer to <code>origin/main@<wbr>21a6d229c3d2075da5e97848f94e0d2ac8a2781a</code>.

### Next

Step 6 contrasts Code2Wav's one-shot batch with streaming-vocoder coalescing across requests. Both can compute work for multiple requests together, but their message paths differ.

## Step 6 · The same two stream states across three rounds

> **In one sentence:** Ingest stores each new audio-code chunk before selection; the same A and B states produce no step, then one shared step, then one step for A alone.

### What the picture shows

- The left panel retains MiniCPM-o Code2Wav's separate whole-request path: cap 16, zero collection delay and `batch_wait_when_idle=false`. `SimpleScheduler.collect_batch()` collects A and B, then `vocode_and_release([A, B])` returns separate results.
- The right side keeps one A state and one B state across three rounds. A fresh chunk is stored but not decoded. The constructed selector makes a request ready when it has two fresh chunks.
- Round 1 ingests A `[1]` and B `[10]`. Each state has one fresh chunk, so `select_step_participants()` returns `[]` and no `run_step` occurs.
- Round 2 ingests A `[2]` and B `[20]`. Both states reach two fresh chunks, so one `run_step([A, B])` decodes A `[1, 2]` and B `[10, 20]`.
- Round 3 ingests A `[3, 4]` and B `[30]`. A has two fresh chunks while B has one, so `run_step([A])` decodes only A `[3, 4]`; B keeps its one fresh chunk.
- The animation plays the left path, then changes one round card at a time: ingest, selection, then the call when selection is nonempty. The final cards retain every input, state count, selection and output. The phone uses the same records in three compact cards and abbreviates the left path to one line.
- Blue marks stream state and selection. Orange marks an actual `run_step` call. A round with no selected participant does not turn orange.

### Work through the numbers

Let $T=2$ be the teaching readiness threshold. Before selection in round $r$, let $F_{r,x}$ be the number of stored, undecoded chunks for request $x$. The selector and call count are:

$$P_r=\{x\mid F_{r,x}\geq T\},\qquad C_r=\begin{cases}0&P_r=\varnothing\\1&\text{otherwise}\end{cases}$$

| Symbol | Meaning | Source |
|---|---|---|
| $T$ | Fresh chunks required by the constructed selector | Public test fake's threshold of two |
| $F_{r,x}$ | Stored chunks not decoded before selection in round $r$ | `frames.length - decoded_upto` in the public fake |
| $P_r$ | Participants selected for this round | Empty, A and B, then only A |
| $C_r$ | Calls to `run_step` in this round | Zero for an empty selection, otherwise one |

Start with $F_{0,A}=F_{0,B}=0$. Ingest appends before every selection:

- **Round 1:** $F_{1,A}=0+1=1$ and $F_{1,B}=0+1=1$. $P_1=\varnothing$, so $C_1=0$. Both chunks remain stored.
- **Round 2:** $F_{2,A}=1+1=2$ and $F_{2,B}=1+1=2$. $P_2=\{A,B\}$, so $C_2=1$. The call decodes both stored pairs and resets both fresh counts to zero.
- **Round 3:** $F_{3,A}=0+2=2$ and $F_{3,B}=0+1=1$. $P_3=\{A\}$, so $C_3=1$. A decodes two chunks; B's fresh count remains one.

The desktop summary is therefore $0+1+1=2$ calls. The outputs contain $2+2+2=6$ constructed audio-code values. These counts describe this example, not a latency or throughput measurement.

### Where the readiness rule comes from

The public coalescing fake stores independent `frames` and `decoded_upto` values for each request. Its selector chooses requests with at least two undecoded entries, and its `run_step` consumes each selected request's fresh entries. Its public test first gives A and B one entry each and emits nothing, then gives each a second entry and observes one plan and one shared step. Round 3 applies the same rule to a new constructed input.

`StreamingVocoderBase` ingests all shown audio-code chunks before `pump_one_step()` selects participants. An empty selection returns before plan construction or decoding. A nonempty selection builds a plan and calls `run_step()` once, then emits returned waveforms by request id.

`pump_streams()` can select again while ready backlog remains. Each round here means one `pump_one_step()`. After the shown call or empty selection, no request meets the threshold for another immediate step.

### Boundaries and sources

The two-fresh-chunk rule belongs to the public teaching fake, not MiniCPM-o or every subclass. DotsTTS also checks slot eligibility, groups compatible frame counts and applies a cap. A generic `run_step` may omit a participant's waveform; the outputs shown here belong to this constructed example. One `run_step` call is not one GPU kernel.

- <code>sglang_omni/models/minicpm_o/<wbr>config.py:144-176</code>: MiniCPM-o Code2Wav's cap of 16, zero delay and idle=false.
- <code>sglang_omni/models/minicpm_o/<wbr>stages.py:397-465</code>: Code2Wav's whole-request `SimpleScheduler` path.
- <code>sglang_omni/scheduling/<wbr>streaming_vocoder.py:347-365,617-682</code>: ingest delivered audio-code chunks into request-local states before pumping.
- <code>sglang_omni/scheduling/<wbr>streaming_vocoder.py:776-817</code>: empty selection, one plan and `run_step`, per-request outputs and repeated pumping.
- <code>tests/unit_test/scheduling/<wbr>test_streaming_vocoder.py:34-39,92-100,136-173</code>: the fake's request state, threshold, ingestion and request-keyed outputs.
- <code>tests/unit_test/scheduling/<wbr>test_streaming_vocoder.py:545-561,598-625</code>: no-ready and shared-step tests, plus singleton selection through the same backbone.
- <code>sglang_omni/models/dots_tts/<wbr>vocoder.py:364-381,413-432</code>: a production subclass's additional grouping conditions and shared pool step.

Line numbers refer to <code>origin/main@<wbr>21a6d229c3d2075da5e97848f94e0d2ac8a2781a</code>.

### Next

Step 7 adds historical H200 measurements. Batching can improve throughput, but those results belong to their code, model and test conditions rather than a universal promise about current main.

## Step 7 · A historical win has a limited scope

> **In one sentence:** In that H200 comparison of 200 requests, client concurrency 16 and zero delay, FIFO B8 delivered about 37.9% more throughput than B1; this promises nothing universal about current main or other workloads.

### What the picture shows

- This step quotes the historical article and PR #2271; it does not rerun the model locally. FIFO means first in, first out. Throughput means completed requests per second, so a taller bar completes more work in the same second.
- B1 handles one request per scheduler call. B8 lets one call collect up to eight requests, so those requests can share call and setup work. A cap of eight does not imply one eight-request GPU kernel, and the experiment does not isolate this possible mechanism as the cause of the 37.9% result.
- The two bars change only FIFO's Code2Wav collection cap: B1 reaches 4.100 requests/s and B8 reaches 5.652. Here B names a batch cap, not request B from earlier steps.
- The animation reveals B1, then B8 on the same 0–6 axis, then derives the difference and percentage. It replays two quoted averages; it is not a new request trace or benchmark run.
- The experiment used one H200, the first 200 SeedTTS EN requests, client concurrency 16 and zero deliberate delay. A reference voice is a sample that sets how the output voice sounds. Those 200 requests contain 131 different reference audios. A mixed-reference configuration means requests used different reference voices. The same mixed-reference setup ran three times to show run-to-run variance. Only the reported averages enter this comparison; individual run values are not expanded. Each launch ran 50 warmup requests before timing and did not count them in the measurements. It also pinned CPU cores and checked contention.
- The scope card limits the result to this old code and workload. It does not call B8 optimal for every GPU, request distribution or current main.
- Historical Code2Wav used a cap of eight; the chapter's pinned current-main configuration uses 16 and a changed implementation. These values cannot form a new performance comparison.

### Work through the numbers

Let B1 throughput be $T_1=4.100\,\mathrm{requests/s}$ and B8 throughput be $T_8=5.652\,\mathrm{requests/s}$. The additional completed requests per second are:

$$\Delta T=T_8-T_1=5.652-4.100=1.552\,\mathrm{requests/s}$$

The improvement relative to B1 is:

$$G=\frac{T_8-T_1}{T_1}\times100\%=\frac{5.652-4.100}{4.100}\times100\%\approx37.9\%$$

| Symbol | Meaning | Source |
|---|---|---|
| $T_1$ | Historical FIFO B1 average throughput | 4.100 requests/s in the H200 comparison |
| $T_8$ | Historical FIFO B8 average throughput | 5.652 requests/s in the same comparison |
| $\Delta T$ | Additional requests completed each second | 5.652 minus 4.100, giving 1.552 |
| $G$ | B8 throughput improvement over B1 | Difference divided by B1, about 37.9% |

The 37.9% baseline is explicitly FIFO B1 in the same table, not reference-aware, A800 or current main. Values from different tables and experiment rounds cannot share a denominator.

### Why the conditions still matter

Client concurrency 16 does not keep 16 requests in Code2Wav's queue. Requests may be in the network, preprocessing, Thinker or Talker. Available work arriving at this stage determines the actual batch. A GPU kernel is one batch of GPU work. A scheduling cap of eight does not prove one eight-request GPU kernel; the historical implementation regrouped by reference and other conditions.

Zero deliberate delay removes only the window spent waiting for more arrivals. Waiting for an earlier batch, serial groups, whole-batch return and insufficient upstream supply can remain. B8's win is therefore a measurement, not a theorem deduced from zero delay.

The historical record also describes a different A800 observation. The article says hardware, host and procedure were not fully aligned, so the card name alone cannot explain the difference. This step does not place those unlike environments on one axis.

### Boundaries and sources

This step does not rerun the experiment or evaluate historical reference-aware and early-emit alternatives. Current-main `code2wav` already has a cap of 16; the old reference grouping and return paths cannot be conflated with current code. A current configuration decision needs current code, the target workload and a controlled environment.

- <code>Awesome-ML-SYS-Tutorial/sglang/<wbr>sglang-omni/batch.md:5-16</code>: opening FIFO B1/B8 values and the H200, request-count, concurrency, delay, warmup and repeat conditions.
- <code>Awesome-ML-SYS-Tutorial/sglang/<wbr>sglang-omni/batch.md:27-35</code>: distinctions among client concurrency, scheduling batch, internal compute batch and zero delay.
- <code>Awesome-ML-SYS-Tutorial/sglang/<wbr>sglang-omni/batch.md:119-139</code>: samples, CPU controls, log interpretation and call-count boundary; line 121 gives the 131 reference audios.
- <code>Awesome-ML-SYS-Tutorial/sglang/<wbr>sglang-omni/batch.md:143-164</code>: independent conditions for another batch-size round and why no universal optimum follows.
- Historical experiment code: `89e60d0bf216bacd0e072d79f969550469614662`; discussion: PR #2271.
- Current-main contrast: <code>sglang_omni/models/minicpm_o/<wbr>config.py:144-176</code>, with cap 16.

Current-main line numbers refer to <code>origin/main@<wbr>21a6d229c3d2075da5e97848f94e0d2ac8a2781a</code>.

### Next

Step 8 moves from computing more to rejecting when full. Router, worker and coordinator each have capacity boundaries, and backpressure makes waiting or failure explicit to the client.

## Step 8 · Fail-fast rejects new arrivals at two boundaries

> **In one sentence:** A full Router returns HTTP 429 before worker dispatch, while a full coordinator returns HTTP 503 before pipeline submit, so neither C nor D joins the waiting queue.

### What the picture shows

- Fail-fast means a full boundary rejects a new arrival now instead of making it wait. The panels are independent examples. One request does not receive 429 and then 503.
- The left chain is `client → Router → worker`. A and B occupy both the global and service-class permit buckets, each set to the teaching cap two. C moves from the client to the marked boundary before worker dispatch, then returns HTTP 429. D later follows the same route and receives the same error.
- The right chain is `client → Router → coordinator → pipeline`. A and B occupy both `max_in_flight` pipeline slots. C moves to the marked boundary before pipeline submit, then returns HTTP 503. D later follows the same route and receives the same error.
- Pending means accepted but unfinished. Each boundary's constructed pending set starts with active A and B, so its initial count is two. The dashed `NO FAIL-FAST` lane hypothetically accepts C and D above the cap and makes them wait, raising the count to three and then four. The `SHIPPED · FAIL-FAST` lane rejects C and D, leaving only A and B in the accepted set.
- Each panel follows one order: C checks the boundary, C receives an error, hypothetical C becomes pending (`2 → 3`), D appears at the client, hypothetical D becomes pending (`3 → 4`), D checks the boundary, then D receives an error. The left example reaches D's response before the independent right example starts with C at its client. The final state retains both routes, both errors and the complete `2 → 3 → 4` hypothetical trail.
- On desktop, blue marks active A and B, orange marks new C and D, their route and their error responses, and dashed grey marks the hypothetical queue. Phones use neutral compact text cards without that color legend. Only the changing panel appears during the sequence, and the final phase shows two compact records with the same chains, caps, errors and pending counts.
- Router permits and the worker-load guard remain held until response EOF, upstream error or downstream cancellation. Sending response headers does not release them early. The coordinator sums only requests whose `counts_toward_admission` is true.

### Work through the numbers

For each new arrival, let the teaching admission cap be $L=2$, active request count be $U=2$ and new request count be $N=1$. Remaining permits are:

$$F=L-U=2-2=0$$

Accepting either C or D would produce:

$$U+N=2+1=3>L=2$$

In the hypothetical no-fail-fast lane, $P_k$ is the accepted-but-unfinished count after $k$ new arrivals. Active A and B give the initial count, C is arrival one and D is arrival two:

$$P_0=2,\qquad P_1=P_0+1=3,\qquad P_2=P_1+1=4$$

| Symbol | Meaning | Source |
|---|---|---|
| $L$ | Teaching admission cap in each panel | Constructed value two, not a deployment default |
| $U$ | Requests currently occupying capacity | A and B |
| $N$ | One new arrival being checked | C or D, one at a time |
| $F$ | Permits left before each new arrival | Cap two minus two active requests |
| $U+N$ | Occupancy after hypothetically accepting one arrival | Two plus one gives three, above the cap |
| $P_k$ | Hypothetical accepted-but-unfinished count after $k$ new arrivals | Active A and B, then hypothetical C and D in the dashed lane |

$F=0$ explains each rejection; it does not recommend a production cap of two. The pending sequence counts the constructed set of accepted but unfinished requests. Accepting C and D above the cap is a counterfactual, not a hidden queue in the shipped Router or coordinator. Router service classes can use weighted credits, and coordinator `max_in_flight` can remain unset. Those branches are outside this figure.

### Fail-fast router admission

`AdmissionController.try_admit_envelope()` uses `try_acquire_owned()` for a global permit, and `try_admit_class()` acquires the service-class permit. With none available, the controller returns `AdmissionError::Overloaded`; the HTTP error table maps `RouterOverloaded` to 429. The HTTP media path performs admission before dispatch, which places the orange boundary between Router and worker in the left chain.

After admission, `RequestLease` owns admission, optional worker capacity and the worker-load guard. `DirectResponseBody` retains that lease and releases it on completion, upstream error or body drop. A streaming response therefore occupies its permit until the response actually terminates.

### The coordinator's pipeline-entry check

Before constructing pipeline input, `submit_request()` sums existing requests with `counts_toward_admission`. If that sum already meets or exceeds `max_in_flight`, and this request does not explicitly bypass admission, the method raises `QueueFullError`. With $U=2$, neither C nor D enters the pipeline. This places the right orange boundary between coordinator and pipeline.

`generation_error_status_code()` recognizes `QueueFullError` and returns 503. This status comes from a worker-internal capacity boundary; the left panel's 429 comes from the Rust router. Other stages can reject for their own capacity reasons, but this step shows only the two verified paths.

### Boundaries and sources

The teaching caps, request IDs and pending counts are not configuration recommendations or measured capacities. The no-fail-fast lane exists only to compare the same inputs with queue growth. Worker selection separately checks health, compatibility and session capacity. The coordinator also has request-id reservation, sessions and stage-level rejection. This step omits those branches.

The coordinator has a separate, easily confused rule for its optional `stream_queue`: a supplied queue must be unbounded so one full request queue cannot stall the shared completion loop. Request-count admission still applies, and this rule does not give every response path an unbounded application queue. Step 9 concerns only the Rust router's direct response body.

- <code>docs/basic_usage/<wbr>omni_router.md:240-251</code>: fail-fast admission, permits held through response termination and worker ownership of execution and queue capacity.
- <code>sglang_omni_router/src/worker_pool/<wbr>admission.rs:143-188</code>: non-blocking global and class permit acquisition and `Overloaded` when none remain.
- <code>sglang_omni_router/src/http_media/<wbr>mod.rs:299-317,373-378</code>: admission before worker dispatch.
- <code>sglang_omni_router/src/worker_pool/<wbr>admission.rs:49-103</code>: the worker-load guard and `RequestLease` ownership.
- <code>sglang_omni_router/src/<wbr>error.rs:181-199</code>: `RouterOverloaded` to HTTP 429.
- <code>sglang_omni/pipeline/<wbr>coordinator.py:560-601</code>: the pre-submit `max_in_flight` check and `QueueFullError`.
- <code>sglang_omni/serve/<wbr>openai_errors.py:104-111</code>: `QueueFullError` to HTTP 503.
- <code>sglang_omni/<wbr>admission.py:9-32</code>: the queue-full error and its text matching across IPC.

Line numbers refer to <code>origin/main@<wbr>21a6d229c3d2075da5e97848f94e0d2ac8a2781a</code>.

### Next

Step 9 follows an accepted response. The client polls (asks for) each HTTP body frame, meaning one response data chunk. $Q$ names the adapter queue, and EOF means response end. The router's `DirectResponseBody` forwards those polls without adding a body pump or application queue.

## Step 9 · Downstream consumers pull response frames

> **In one sentence:** When the same client pauses, shipped `DirectResponseBody` makes no upstream poll and keeps its adapter queue empty; a hypothetical body pump keeps polling and queues two frames.

### What the picture shows

- Step 8 defined `poll` as “ask for the next frame,” $Q$ as the adapter queue, an HTTP body frame as one response data chunk, and EOF as response end. The stage's “not ready yet” is Rust `Pending`: no frame is ready. This differs from Step 8's accepted-but-unfinished pending count.
- Both independent runs start with frame one delivered and frames two and three upstream. Blue marks the shipped direct body. Orange marks the hypothetical body pump, a made-up reader that polls without the client. On desktop, a thick border marks the panel changing in the current phase.
- In the direct run, the client pauses with zero polls. It resumes with a not-ready result, then receives frames two and three, then receives EOF. Poll counts change from zero to four, delivered counts from one to three, and $Q$ stays zero.
- In the pump run, the client stays paused while the imagined background reader returns one not-ready result, reads frame two, then reads frame three. Its queue changes from empty to `[2]` to `[2, 3]`.
- The pump's client resumes and takes frames two and three. Its queue drains from two to one to zero. A fourth background poll then returns EOF.
- The animation changes only one panel per phase. Each panel keeps its history, so the final state retains the not-ready event, both frames, the queue's rise and drain, and EOF.
- On phones, the stage shows only the panel that changes. The final phase shows both records in compact cards with the same counts and history.

### Work through the numbers

Both runs have total frame count $T=3$, initial delivered count $D_0=1$, and initial upstream count $U_0$:

$$U_0=T-D_0=3-1=2$$

During the direct run's client pause:

$$P_{down}=P_{up}=0,\qquad Q_{max}=0$$

The first poll after resume returns `Pending`, so $P_{down}=P_{up}=1$, $F=0$, and $D=1$. Polls two and three each return one frame:

$$(P_{up},D)=(2,2)\rightarrow(3,3)$$

Poll four returns EOF. It does not add a data frame.

During the hypothetical pump's client pause, one `Pending` plus two data reads gives:

$$P_{up}=3,\qquad Q:0\rightarrow0\rightarrow1\rightarrow2,\qquad Q_{max}=2$$

On resume, the client drains the queue without another upstream read:

$$Q:2\rightarrow1\rightarrow0,\qquad D:1\rightarrow2\rightarrow3$$

The pump's fourth background poll returns EOF.

| Symbol | Meaning | Source |
|---|---|---|
| $P_{down}$ | Client poll count in the direct run | Zero during the pause, then one per resume poll |
| $P_{up}$ | Upstream poll count | Zero for the paused direct body; three for the paused hypothetical pump |
| $F$ | Data frames returned by one poll | Zero for `Pending`, one for a ready data frame |
| $Q$ | Frames held in the adapter-owned queue | Empty in the direct run; `[2, 3]` at the hypothetical peak |
| $D$ | Frames delivered to the client | One initially, three after both data frames arrive |
| $T$ | Total constructed HTTP body frames | Three |

$Q=0$ in the direct run describes the adapter's structure, not every buffer in the network stack. The pump is a counterfactual teaching comparison, not a second implementation or a performance measurement.

### How the code forwards a poll

After receiving the upstream response, the router preserves its status and sanitized headers. It calls `DirectResponseBody::new(body, lease, metrics)` and constructs a downstream `Response<axum::Body>`. No separate task first reads the entire response into memory.

While active, `DirectResponseBody.poll_frame()` invokes `Pin::new(inner).poll_frame(cx)` once. Inner `Pending` becomes outer `Pending`; one inner data frame becomes one downstream frame. EOF and upstream errors enter terminal handling.

With no downstream invocation, this adapter has no poll to forward. It also owns no application queue or background pump. That is why the direct panel's pause has zero upstream polls and $Q=0$.

Terminal handling drops both the inner body and request lease. Normal EOF, upstream error and downstream cancellation therefore release Step 8's admission resources and record the corresponding body termination.

### Backpressure does not remove every buffer

The HTTP framework, TCP sockets, operating system and worker internals can still buffer data. This step establishes only that the router response adapter adds no body pump, application queue or relay task. $Q=0$ does not mean system-wide zero-copy or immediate worker suspension.

This path also does not describe classified uploads. Requests requiring body-owned routing facts use a separate bounded buffering budget. The coordinator `stream_queue` from Step 8 belongs to another layer. This figure covers only Rust router response-body relay.

### Boundaries and sources

Three frames and the pump are constructed teaching examples, not throughput measurements or shipped configuration. A poll need not return data: `Pending` is normal when upstream is not ready. This adapter treats trailers as an upstream protocol error. HTTP runtime and network behavior determine the actual waiting and propagation granularity.

- <code>docs/basic_usage/<wbr>omni_router.md:240-251</code>: permit lifetime and direct request/response backpressure without a body pump, application queue or extra relay task.
- <code>sglang_omni_router/src/http_relay/<wbr>mod.rs:219-233</code>: wrap the upstream body in `DirectResponseBody` and construct the downstream response.
- <code>sglang_omni_router/src/http_relay/<wbr>response_body.rs:16-35</code>: inner body, request lease and terminal state owned by the adapter.
- <code>sglang_omni_router/src/http_relay/<wbr>response_body.rs:38-72</code>: release the inner body and lease during termination and drop.
- <code>sglang_omni_router/src/http_relay/<wbr>response_body.rs:75-101</code>: one inner poll per downstream poll, with data, `Pending`, EOF and error branches.

Line numbers refer to <code>origin/main@<wbr>21a6d229c3d2075da5e97848f94e0d2ac8a2781a</code>.

### Next

Step 10 first reuses this direct-poll record for its slow-reader judgment. It also recaps shared computation, empty-slot waiting and capacity limits before asking how much GPU memory the admitted work needs.

## Step 10 · Four judgments before the memory budget

> **In one sentence:** Sharing can remove repeated work, but empty slots, budgets and slow readers can still add waiting; the next question is how much GPU memory the admitted work needs.

### What the picture shows

- **Share ready work · Steps 4 and 6:** three `encode_one` calls can become one `encode_batch`, and one `run_step([A, B])` serves both ready stream states.
- **Empty slots can still wait · Step 2:** two ready requests leave two slots empty, yet the teaching collection waits from zero to five ms without gaining another request. The shipped zero-wait path starts immediately.
- **Every limit can defer · Steps 5 and 8:** 27,000 charged frames exceed the 24,000-frame budget, so C returns to pending. Full admission boundaries return HTTP 429 or 503 instead of accepting more work.
- **Slow readers stop direct polls · Step 9:** a paused client produces zero direct upstream polls and an empty adapter queue. The separate hypothetical pump reaches Q2; it is not shipped code.
- Each card changes its own record in two phases: an initial value appears, then that same card gains the result. The final card introduces fresh constructed A and B for the next chapter's memory question: weights + KV = ? GB. These four cards recap the chapter rather than adding a new benchmark.

### Judgment rules and their evidence

| Question | Evidence on the stage | Step |
|---|---|---|
| Can ready requests share a call? | Three direct calls become one batch call; two stream states share one step | Steps 4 and 6 |
| Does an empty slot prove immediate work? | Two empty slots coexist with a five-ms collection wait | Step 2 |
| What stops more work entering? | Frame-cost overflow, full Router permits and full pipeline slots | Steps 5 and 8 |
| What happens when the client stops reading? | Direct polls stop; only the marked hypothetical pump builds Q2 | Step 9 |

### Boundaries and sources

These are judgment rules from the chapter's constructed examples and quoted measurements, not promises of universal throughput or latency. The five-ms wait, 27,000-frame total and body pump are teaching constructions. The H200 comparison remains tied to its historical configuration.

- Step 4: <code>sglang_omni/scheduling/<wbr>reference_encoder.py:231-290</code>.
- Step 5: <code>sglang_omni/scheduling/<wbr>simple_scheduler.py:148-197</code>.
- Step 6: <code>sglang_omni/scheduling/<wbr>streaming_vocoder.py:776-817</code>.
- Step 8: <code>sglang_omni/pipeline/<wbr>coordinator.py:560-601</code> and <code>sglang_omni_router/src/worker_pool/<wbr>admission.rs:143-188</code>.
- Step 9: <code>sglang_omni_router/src/http_relay/<wbr>response_body.rs:75-101</code>.

### Next

Chapter 7 Step 1 starts the GPU budget for weights and live-request KV with its own fresh constructed contexts. It tests whether a declared layout fits before worker processes start.
