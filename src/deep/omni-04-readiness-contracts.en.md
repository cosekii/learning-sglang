## Step 1 · Dispatch after both complete inputs arrive

> **In one sentence:** Ch. 3 Step 9's current `S#8` sends request A to its bound `thinker:0`; both complete results must arrive before a one-shot handoff to the scheduler, not prefill.

### What the picture shows

- This example continues Ch. 3 Step 9's current `S#8` and uses the bound `thinker:0` in the speech topology. It isolates `image_encoder → thinker` and `preprocessing → thinker`. Request A contains an image but no audio, so it needs these two sources. The complete image result arrives first, followed by preprocessing.
- A **one-shot handoff** means that each source delivers its complete result to `thinker` in one piece, not as a sequence of chunks. The sources can arrive separately; “one-shot” does not mean simultaneous arrival.
- The waiting map labels this rule 1 of 3. Steps 2–3 share rule 2, **buffered stream**, split into `store 1 of 2` and `build 2 of 2`. Step 4 is rule 3, **decode feedback**. Step 5 follows an excluded row out of and back into the batch. Step 6 covers the failure branch, and Steps 7–8 separately cover stream endings and state transport.
- One request panel changes as complete results reach `thinker`. At 0/2 and 1/2, the same input slots and dispatch slot wait. At 2/2, the second input arrives, then the dispatch slot changes to `thinker → scheduler`. The early image result stays in thinker's input tray.
- A blue border and “at thinker” mark a source's complete result as arrived. Gray dashes and “not yet” mark a missing result. `thinker → scheduler` means dispatch to the scheduler, not the start of prefill or GPU work.
- The counts 0, 1 and 2 come from the constructed arrival order, not a latency or throughput measurement. The denominator 2 is the example's source count shown to the reader, not a numeric progress counter that the implementation always maintains.

### Formula

Let $E_A$ be request A's expected-source set and $P_A$ the sources whose complete results have arrived. Let $D_A$ indicate dispatch readiness and $n_A$ the number of arrived results:

$$D_A\iff P_A=E_A,\qquad n_A=|P_A|$$

| Symbol | Meaning | Source |
|---|---|---|
| $A$ | This image-only request | The request id carried over from Chapter 3 |
| $E_A$ | The two expected sources in this example | The speech topology's image-only source rule |
| $P_A$ | Sources whose complete results have arrived | The `pending` records that `AggregatedInput` keeps for A |
| $D_A$ | Whether the merged request can go to the scheduler | Defined in this step |
| $n_A$ | Number of complete results that have arrived | This example's count of $P_A$ |

### The numbers on the stage

Here, $E_A=\{\mathrm{image\_encoder},\mathrm{preprocessing}\}$.

| Snapshot | Arrived sources $P_A$ | $n_A$ | Result |
|---|---|---:|---|
| 1 | None | 0 | Wait |
| 2 | <code>image_<wbr>encoder</code> | 1 | Wait |
| 3 | <code>image_<wbr>encoder</code> + <code>pre<wbr>processing</code> | 2 | Dispatch to scheduler |

When the image arrives first, the implementation has not resolved the expected-source set yet. The later preprocessing payload resolves that set to these two sources. The displayed 0/2 and 1/2 are teaching views; the source code does not necessarily store the denominator 2 at those moments.

### How the source waits for both results

The speech topology's `thinker` config supplies `wait_for`, a dynamic `wait_for_fn` and `merge_for_thinker`. The stage factory uses them to create an `AggregatedInput`. For an image-only request, the resolver selects `preprocessing` and `image_encoder` as the expected sources.

`AggregatedInput.receive()` stores arrivals by request id and source. It returns `None` while the expected set is unresolved or incomplete, so the stage does not dispatch the request. When pending and expected sources are exactly equal, it removes the saved state, calls `merge_for_thinker` to build `thinker_inputs`, and returns one `StagePayload`.

`Stage.receive_payload_from_stage()` calls `execute()` only for a non-null `StagePayload`. Ordinary dispatch then places a `new_request` message in this stage's scheduler inbox. The waiting picture therefore means “save state and do not dispatch yet,” not a request coroutine asleep. Dispatch does not imply that prefill or GPU work has started.

### Scope and sources

This step covers only two-source, one-shot fan-in and dispatch in the speech topology. It omits other dynamic-source branches, chunk buffering, per-step feedback, transport, data release and later scheduler queues. The non-speech `text_stages` topology places this aggregation in `mm_aggregate`, which this figure does not cover.

Sources on <code>sglang-omni origin/main@<wbr>91d06c70<wbr>b00746c0<wbr>b2b84db1<wbr>2a318240<wbr>db360f1d</code>:

- [Speech `thinker` aggregation and non-speech `mm_aggregate`: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:136-175,257-265</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/models/qwen3_omni/config.py#L136-L175).
- [The stage factory creates `AggregatedInput` from this configuration: <code>sglang_omni/<wbr>pipeline/<wbr>stage_<wbr>workers.py:1157-1178</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/stage_workers.py#L1157-L1178).
- [Image-only source resolution and the preprocessing-triggered expected set: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:264-275,566-586</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/models/qwen3_omni/request_builders.py#L264-L275).
- [Unresolved or incomplete sources return `None`; exact equality releases the merge: <code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>input.py:44-117</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/stage/input.py#L44-L117).
- [`merge_for_thinker` builds `thinker_inputs`: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>merge.py:47-78</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/models/qwen3_omni/merge.py#L47-L78).
- [Non-null input triggers execution and a scheduler inbox message: <code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:872-905,1260-1300</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/stage/runtime.py#L872-L905).
- [The image-only two-source test and arrival order: <code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>pipeline.py:982-1020</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/tests/unit_test/qwen3_omni/test_pipeline.py#L982-L1020).

### Next

The next step examines a bufferable stream: where early chunks wait, and whether every chunk must arrive before request construction.

## Step 2 · Store early chunks in order

> **In one sentence:** `talker_ar` opts in to store early chunks in order; without that permission, an early chunk aborts the request and produces a failed completion.

### What the picture shows

- This is the buffered stream's `store 1 of 2` stage. A **buffered stream** lets early chunks wait in arrival order before the whole result arrives.
- A **chunk** is one small piece of a result. The route is `thinker → talker_ar`. The numbers 0, 1 and 2 are the chunk ids in this example.
- The `SHIPPED · OPT IN` panel grows from one to three received chunks. Every received chunk has a blue fill, and an orange border identifies the newest one. Gray dashes mean the whole result has not arrived yet.
- The whole-result slot stays visible but dashed during the first two phases. In the third phase, the payload arrives and the same chunk sequence appears as `prefetched_chunks = [0,1,2]`, showing the buffered list being attached without reordering.
- **Opt in** means this stage allows pre-payload stream data. It is a stage configuration, not a rule for every stage.
- The `NEW EXAMPLE · SAME A` panel starts fresh with request A and chunk 0 but turns that permission off. The scheduler's to-do list stays empty. The fourth phase calls `scheduler.abort(A)`, meaning stop the request. The fifth shows a failure notice, `CompleteMessage(success=false)`, and a red swatch labelled `red = failed request`.
- The rejected run never reaches request construction. Neither panel shows computation starting.

### Formula

Let $C_A$ be the saved chunk sequence for request A, $c_i$ the chunk with id $i$, and $n_A$ the number saved:

$$C_A=[c_0,c_1,\ldots,c_{n_A-1}],\qquad n_A=|C_A|$$

| Symbol | Meaning | Source |
|---|---|---|
| $A$ | The request followed from Ch. 3 | Ch. 3 Step 1 |
| $C_A$ | A's chunks in arrival order | The scheduler's saved chunk list |
| $c_i$ | The chunk labelled $i$ on the stage | `StreamItem.chunk_id` |
| $n_A$ | Number of saved chunks | This step counts $C_A$ |

### The numbers on the stage

| Snapshot | $C_A$ | $n_A$ | Whole result |
|---|---|---:|---|
| 1 | $[c_0]$ | 1 | Not yet |
| 2 | $[c_0,c_1]$ | 2 | Not yet |
| 3 | $[c_0,c_1,c_2]$ | 3 | Arrived |
| 4 · separate constructed start | $[]$ | 0 | Not yet; abort called |
| 5 · same constructed start | $[]$ | 0 | Not yet; failed completion sent |

### Where the chunks wait

`talker_stage` sets `can_accept_stream_before_payload=True`; a plain `Stage` defaults to `False`. When a chunk arrives before the request payload, `Stage.route_stream_item_or_fail()` opens the pre-payload stream path only if the stage permits it. Otherwise, that chunk does not enter the scheduler inbox. The stage calls `scheduler.abort(A)` and then `send_failure(A)`, which sends `CompleteMessage(success=False)` before clearing request state. The sender numbers chunks separately for each request and target.

For a request not yet known to `OmniScheduler`, `on_stream_chunk()` appends each `StreamItem` to <code>pending_<wbr>stream_<wbr>ingress[<wbr>request_id].<wbr>chunks</code>. When the whole `StagePayload` arrives, the scheduler moves that list to <code>payload.<wbr>prefetched_<wbr>chunks</code> without reordering it. This order is local to the receive lane for one request and source. Chunk ids do not globally sort different requests or sources. Here "whole result" means the ordinary terminal payload, not a large object assembled by joining all chunks.

Storage does not prove that request construction or GPU work started. Request-build readiness is a separate check.

### Scope and sources

This step omits backpressure, transport, chunk consumption, successful completion, data release and the request-build threshold. The three chunks are a teaching example, not a fixed stream length. The false-flag run is a separate constructed start, not another outcome after the shipped run succeeded.

Sources on <code>sglang-omni origin/main@<wbr>f6827ed1<wbr>907e392f<wbr>d67d5f13<wbr>fa315c01<wbr>6e2056e8</code>:

- [`thinker` streams to `talker_ar`: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:170-185</code>](https://github.com/sgl-project/sglang-omni/blob/f6827ed1907e392fd67d5f13fa315c016e2056e8/sglang_omni/models/qwen3_omni/config.py#L170-L185).
- [`talker_ar` permits pre-payload stream data: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:212-242</code>](https://github.com/sgl-project/sglang-omni/blob/f6827ed1907e392fd67d5f13fa315c016e2056e8/sglang_omni/models/qwen3_omni/config.py#L212-L242).
- [The stage admits or rejects an early chunk: <code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:1024-1046,1238-1257</code>](https://github.com/sgl-project/sglang-omni/blob/f6827ed1907e392fd67d5f13fa315c016e2056e8/sglang_omni/pipeline/stage/runtime.py#L1024-L1046).
- [The default flag and failed completion: <code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:148,2584-2601</code>](https://github.com/sgl-project/sglang-omni/blob/f6827ed1907e392fd67d5f13fa315c016e2056e8/sglang_omni/pipeline/stage/runtime.py#L2584-L2601).
- [The default-rejection test checks an empty inbox and one unsuccessful completion: <code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>stage_<wbr>streaming.py:789-825</code>](https://github.com/sgl-project/sglang-omni/blob/f6827ed1907e392fd67d5f13fa315c016e2056e8/tests/unit_test/pipeline/test_stage_streaming.py#L789-L825).
- [Receive work is chained per request and source lane: <code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:571-648,700-730</code>](https://github.com/sgl-project/sglang-omni/blob/f6827ed1907e392fd67d5f13fa315c016e2056e8/sglang_omni/pipeline/stage/runtime.py#L571-L648).
- [Chunk ids increase per request and target: <code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:2215-2229</code>](https://github.com/sgl-project/sglang-omni/blob/f6827ed1907e392fd67d5f13fa315c016e2056e8/sglang_omni/pipeline/stage/runtime.py#L2215-L2229).
- [Unknown requests accumulate early chunks in arrival order: <code>sglang_omni/<wbr>scheduling/<wbr>omni_<wbr>scheduler.py:3639-3653</code>](https://github.com/sgl-project/sglang-omni/blob/f6827ed1907e392fd67d5f13fa315c016e2056e8/sglang_omni/scheduling/omni_scheduler.py#L3639-L3653).
- [The payload receives the buffered chunk list: <code>sglang_omni/<wbr>scheduling/<wbr>omni_<wbr>scheduler.py:1565-1582</code>](https://github.com/sgl-project/sglang-omni/blob/f6827ed1907e392fd67d5f13fa315c016e2056e8/sglang_omni/scheduling/omni_scheduler.py#L1565-L1582).
- [The same-process streaming test preserves chunk order: <code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>stage_<wbr>streaming.py:1309-1342</code>](https://github.com/sgl-project/sglang-omni/blob/f6827ed1907e392fd67d5f13fa315c016e2056e8/tests/unit_test/pipeline/test_stage_streaming.py#L1309-L1342).

### Next

The next step asks when saved chunks become enough to construct and start a request.

## Step 3 · Build early with five chunks by default

> **In one sentence:** In the default configuration, five usable chunks can start request construction before the stream finishes; a finished stream has no minimum chunk count.

### What the picture shows

- This is the same buffered stream's `build 2 of 2` stage. It uses the chunks stored by Step 2; it is not a third waiting rule.
- **Build-ready** means the payload may pass the construction check and enter the request builder, which assembles the stored data into a request. It does not mean the request has been admitted or that GPU work has started.
- A **usable chunk** is a stored chunk that counts toward the construction threshold. A trailing `im_end` marker does not count. A has no marker; B stores `[0,1,im_end]`, so its dashed end marker is excluded and only two chunks are usable.
- Request A's stream stays open. Its panel changes from four usable chunks waiting to the default five entering the request builder. A separate request B then appears with three stored chunks but only two usable chunks; its finished stream also passes. B's two usable chunks do not replace A's five.
- Blue marks each ready item, such as a usable chunk or a passed readiness slot. Gray dashes mark an excluded or missing item. B passes because its stream is done, not because the dashed `im_end` counts toward five.

### Formula

For each request in the table below, let $U$ be its usable chunks, $u=|U|$ their count, $d$ whether its stream is done, $p$ whether early construction is enabled, $m$ the configured early-construction threshold, and $B$ its construction readiness:

$$B\iff d\lor\left(p\land u\ge m\right)$$

| Symbol | Meaning | Source |
|---|---|---|
| $U$ | A request's chunks usable for the construction check | <code>payload.<wbr>prefetched_<wbr>chunks</code>, excluding a trailing <code>im_<wbr>end</code> |
| $u$ | Number of usable chunks | <code>count_<wbr>usable_<wbr>prefetched_<wbr>chunks()</code> |
| $d$ | Whether that request's stream has finished | <code>pending_<wbr>stream_<wbr>done</code> |
| $p$ | Whether construction may start before stream completion | <code>enable_<wbr>partial_<wbr>start</code>; true in this example |
| $m$ | Minimum usable chunks for early construction | <code>partial_<wbr>start_<wbr>min_<wbr>chunks</code>; 5 in the default configuration |
| $B$ | Whether the request-construction check passes | The return value of <code>is_<wbr>request_<wbr>build_<wbr>ready()</code> |

### The numbers on the stage

Here $p=\mathrm{true}$ and $m=5$. A has no trailing `im_end`, so $u$ equals its stored count. B has three stored chunks and one trailing marker, so $u=3-1=2$.

| Snapshot | Request | $u$ | $d$ | Result on stage |
|---|---|---:|---|---|
| 1 | A | 4 | No | Wait |
| 2 | A | 5 | No | Enter request builder |
| 3 | B | 2 | Yes | Enter request builder |

The default is indeed $m=5$, but five is not an immutable implementation floor. The current implementation permits a configured threshold of at least 1. This picture covers only the default configuration, not every deployment.

### How the source passes the check

`talker_stage` enables `enable_partial_start` by default and passes `partial_start_min_chunks` to `QwenTalkerScheduler`. The default speech pipeline sets that value to 5. The scheduler rejects values below `TALKER_START_MIN_CHUNKS=1`.

`count_usable_prefetched_chunks()` normally returns the saved list's length. It subtracts one only when the last chunk's `metadata.token_id` equals `im_end_token_id`; the same marker in the middle does not cause another subtraction. `is_request_build_ready()` checks `pending_stream_done` first and passes immediately when it is true. Otherwise, with early construction enabled, it compares the usable count with the configured threshold.

A failed check stores the payload in `deferred_request_payloads`. Each later chunk or stream-completion event marks it for another check. After a pass, an ordinary request enters `run_request_builder()` synchronously or asynchronously. Admission and scheduling still follow. The pictured arrow therefore stops at the request builder. A finished reply with no spoken tokens can instead take `complete_without_generation()`; this example's usable chunks contain ordinary content and do not take that no-audio branch.

### Scope and sources

This step covers only the request-construction check in Qwen3-Omni's default speech configuration. It omits backpressure, builder internals, admission, batching, GPU start time, per-decode inputs and data release. Five is a default, not a universal rule for every stage.

Sources on <code>sglang-omni origin/main@<wbr>6d8ed2dc<wbr>f70da1b0<wbr>21bb14b6<wbr>2239a3ad<wbr>d428636c</code>:

- [Default threshold 5 and implementation floor 1: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:33-35,445-451</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/config.py#L33-L35).
- [`talker_stage` enables early construction and passes the threshold: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:225-242</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/config.py#L225-L242).
- [Usable counting, stream-done precedence and the threshold check: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>scheduler.py:62-112</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_scheduler.py#L62-L112).
- [A very short finished reply may bypass generation: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>scheduler.py:114-128</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_scheduler.py#L114-L128).
- [Failed checks defer; passed checks enter the request builder: <code>sglang_omni/<wbr>scheduling/<wbr>omni_<wbr>scheduler.py:1565-1652</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/scheduling/omni_scheduler.py#L1565-L1652).
- [Later chunks and stream completion trigger rechecks: <code>sglang_omni/<wbr>scheduling/<wbr>omni_<wbr>scheduler.py:3639-3679</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/scheduling/omni_scheduler.py#L3639-L3679).
- [Tests for disabled early construction and counts below and at the threshold: <code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>talker.py:981-1007</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/tests/unit_test/qwen3_omni/test_talker.py#L981-L1007).
- [Trailing end-marker counting tests: <code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>talker.py:1023-1050</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/tests/unit_test/qwen3_omni/test_talker.py#L1023-L1050).

### Next

Once a request can be constructed, each decode step still needs its own inputs. The next step shows why the next step cannot run before the current step's feedback arrives.

## Step 4 · The current step's feedback feeds the next step

> **In one sentence:** While the text stream is open, the next decode needs both feedback and the next thinker text; after the stream ends, a fixed pad can replace the text, but feedback is still required.

**Version bridge:** [Book 1 Ch. 17 Step 10's transcript](/learning-sglang/ch/17-stages-and-schedulers/?step=10) says one missing input holds the whole batch. [Its tutorial source](https://github.com/cosekii/learning-sglang/blob/5bcecc9f9d82b9bc916f872620d833494881b41e/src/deep/17-stages-and-schedulers.en.md#L339-L346), at tutorial-repository commit `5bcecc9f`, names that rule `is_batch_ready_to_run`; this is not an SGLang-Omni pin. The old SGLang-Omni implementation commit cannot be pinned from the tutorial snapshot. [This step's transcript](/learning-sglang/omni/ch/04-readiness-contracts/?step=4) instead shows B decoding while A waits. The [current implementation at `6d8ed2dc`](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_scheduler.py#L142-L183) excludes each unready row in `update_running_batch` and lets ready rows decode.

### What the picture shows

- This is the map's `decode feedback · 3 of 3` rule, after one-shot handoff and the two buffered-stream stages.
- **Feedback** is input prepared by the current step for the same request's next step. The code predictor computes audio codes inside the current `talker_ar` step and also produces a feedback embedding, which enters `pending_feedback_queue`. It is neither the code ids sent to `code2wav` nor a request-completion signal.
- The first three phases follow A with its text stream still open. Next text `[20, 20]` arrives first, but A is excluded while feedback is missing. Feedback `[1, 2]` then arrives, and the same panel shows their sum `[21, 22]`. B shares this original constructed batch and decodes while A waits.
- The last three phases start a separate run with A. Feedback `[1, 2]` is ready but the next-text queue is empty. While the stream is open, A waits and keeps the feedback even though `tts_pad_embed = [7, 8]` exists.
- The text stream then ends. Only now does the pad become eligible. The last phase adds feedback and pad to produce `[8, 10]`. The two A panels are independent runs, not two successive states of one request.
- Blue borders mark ready inputs; gray dashes mark missing or ineligible inputs. The pad's dashed state is important: its value exists, but the implementation cannot use it before stream completion. The vectors and both sums match the pinned tests.

### Formula

For request A's decode input at step $k+1$, let $F_k$ be feedback from the current step, $T_{k+1}$ the next thinker text, $d$ whether the text stream is done, $P$ the final pad input, and $R_{k+1}$ next-step readiness:

$$
\begin{aligned}
R_{k+1}\iff {}&F_k\ \mathrm{exists}\ \land\\
&\left(T_{k+1}\ \mathrm{exists}\lor\left(d\land P\ \mathrm{exists}\right)\right)
\end{aligned}
$$

When ready, the next input $X_{k+1}$ adds the two vectors rather than concatenating them:

$$X_{k+1}=F_k+\begin{cases}T_{k+1},&T_{k+1}\ \mathrm{exists}\\P,&d\land P\ \mathrm{exists}\end{cases}$$

| Symbol | Meaning | Source |
|---|---|---|
| $A$ | The same request followed here | Ch. 3 request A |
| $k$ | Current talker step number | Used here to distinguish adjacent steps |
| $F_k$ | Feedback embedding left for the next step | Head of <code>pending_<wbr>feedback_<wbr>queue</code> |
| $T_{k+1}$ | Next thinker text embedding | Head of <code>pending_<wbr>text_<wbr>queue</code> |
| $d$ | Whether the thinker text stream has finished | <code>thinker_<wbr>chunks_<wbr>done</code> |
| $P$ | Fixed input that replaces text after stream completion | <code>tts_<wbr>pad_<wbr>embed</code> |
| $R_{k+1}$ | Whether this request's next decode row may run | <code>data_<wbr>has_<wbr>next_<wbr>decode_<wbr>input()</code> |
| $X_{k+1}$ | Actual input vector for the next step | <code>take_<wbr>next_<wbr>decode_<wbr>input_<wbr>embed()</code> |

### The numbers on the stage

In the first run $d=\mathrm{false}$, so the formula reduces to $R_{k+1}\iff F_k\ \mathrm{exists}\land T_{k+1}\ \mathrm{exists}$. In the second run, the empty text queue makes readiness depend on $d\land P$.

| Phase | Feedback | Text and pad | Result |
|---|---|---|---|
| 1 · first A | Missing | `[20, 20]`; open | Wait; B decodes |
| 2 · first A | `[1, 2]` | `[20, 20]`; open | Ready |
| 3 · first A | `[1, 2]` | `[20, 20]`; open | Sum `[21, 22]` |
| 4 · separate A | `[1, 2]` | Empty; open; pad ineligible | Wait; feedback kept |
| 5 · separate A | `[1, 2]` | Empty; done; pad ready | Ready |
| 6 · separate A | `[1, 2]` | Empty; done; pad ready | Sum `[8, 10]` |

The two displayed sums are $[1,2]+[20,20]=[21,22]$ and $[1,2]+[7,8]=[8,10]$.

The pad's presence alone does not pass the check. Phase 4 has $P$ but $d=\mathrm{false}$, so $R_{k+1}=\mathrm{false}$. Phase 5 has both $d=\mathrm{true}$ and $P$, so readiness passes without adding a text row.

### How the source produces and consumes feedback

During decode, the talker model calls `code_predictor_forward()` inside its own forward pass. The runner also calls the same prediction path after prefill. The code predictor returns result codes and summed embeddings. The runner clones this batch's codes and embeds, sends code chunks to `code2wav`, and appends each request's `feedback_row` to its own `pending_feedback_queue`. Codes and feedback are therefore two outputs from one prediction, not two stage handoffs. The main figure omits codes because they go to `code2wav`, not into the next talker step.

Thinker text chunks enter `pending_text_queue`. Before each decode, `peek_next_decode_inputs()` examines the feedback queue first and returns null without feedback. With feedback but no text, it also returns null while the text stream is open. Only after stream completion can an available `tts_pad_embed` fill the text role. `combine_feedback_with_next_text()` adds the two vectors and pops both queue heads only when taking the input.

`ready_decode_rows()` applies the same check to select ready rows. An unready request is excluded from this decode while retaining its KV; it has not failed, and other requests in the batch need not wait with it. The speech configuration enables `feedback_enabled` by default and disables SGLang overlap scheduling when feedback is active. Those scheduling details do not change the pictured data dependency.

### Scope and sources

This step covers only per-request, per-step input readiness in Qwen3-Omni's default speech path. It omits the code predictor's 15 internal selections, audio conversion, completion, transport and memory release. The next step shows the batch-exclusion implementation. Feedback is summed embeddings, not a code id or text. Book 1, Chapter 17, Step 5 already explains why the predictor lives inside the talker; this step reuses that conclusion.

Sources on <code>sglang-omni origin/main@<wbr>6d8ed2dc<wbr>f70da1b0<wbr>21bb14b6<wbr>2239a3ad<wbr>d428636c</code>:

- [The decode forward calls the code predictor: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>components/<wbr>talker.py:1362-1383</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/components/talker.py#L1362-L1383).
- [The code predictor returns codes and summed embeddings: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>components/<wbr>talker.py:1677-1719,1968-1979</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/components/talker.py#L1677-L1719).
- [Feedback is produced after prefill and decode: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>model_<wbr>runner.py:117-171</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_model_runner.py#L117-L171).
- [Codes go to code2wav; feedback enters a per-request queue: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>model_<wbr>runner.py:173-229</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_model_runner.py#L173-L229).
- [Readiness requires feedback and text or a final pad: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>model_<wbr>runner.py:558-588,656-726</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_model_runner.py#L558-L588).
- [Unready rows are excluded while other rows can continue: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>scheduler.py:142-183</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_scheduler.py#L142-L183).
- [Feedback is enabled by default: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:454-464</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/config.py#L454-L464).
- [Feedback disables overlap scheduling: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>scheduler.py:35-52</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_scheduler.py#L35-L52).
- [Tests for text, pad, missing text and the three readiness states: <code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>talker.py:144-168,203-249</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/tests/unit_test/qwen3_omni/test_talker.py#L144-L168).

### Next

The next step replays the first A run's earlier waiting moment, before its feedback arrived. Its row keeps its KV state outside the decode, then returns before the next readiness check.

## Step 5 · An excluded row keeps its state and rejoins

> **In one sentence:** Replaying A's waiting moment, its row keeps its KV state in `excluded_batch` while B decodes, returns after B's result, and becomes ready only when feedback arrives.

### What the picture shows

- The stage replays the first A run's moment from Step 4 before feedback arrived. The constructed running batch starts as B, then A. B has feedback and text, but the first panel marks it only ready. B starts decoding after A has been copied out.
- `update_running_batch()` calls `copy_rows()` for A. The orange A card moves into `excluded_batch`, the waiting tray for unready rows. This is not a failure or a cancellation.
- A's **KV state** is the saved place for its old tokens, their count and its next input. The card shows slot 7, three tokens and next input id 9 in every phase. Slot 7 is constructed; length 3 and next id 9 match the pinned test.
- After B's result is processed, `merge_excluded_rows()` moves the same A card back into the running batch and empties `excluded_batch`. A is still orange because returning does not create feedback.
- In the last phase, feedback arrives. A turns blue and can decode next. The batch order is B, then A after the merge.

### Formula

Let $R$ be the running batch, $X$ the excluded batch, and $K_A=(s_A,l_A,i_A)$ A's KV slot, sequence length and next input id:

$$R_0=[B,A],\qquad R_1=[B],\qquad X_1=[A]$$

$$R_2=[B,A],\qquad X_2=[],\qquad K_{A,2}=K_{A,0}=(7,3,9)$$

Returning to $R$ is separate from readiness. With the text stream still open, A's readiness $Q_A$ is:

$$Q_A\iff F_A\ \mathrm{exists}\land T_A\ \mathrm{exists}$$

| Symbol | Meaning | Source |
|---|---|---|
| $R$ | Rows in the running batch | The batch panel on the stage |
| $X$ | Unready rows parked for this decode | `excluded_batch` |
| $K_A$ | A's preserved KV slot, length and next input id | `copy_rows()` |
| $F_A$ | A's feedback | Step 4's `pending_feedback_queue` |
| $T_A$ | A's next thinker text | Step 4's `pending_text_queue` |
| $Q_A$ | Whether A may decode | Step 4's readiness predicate |

### The numbers on the stage

| Phase | $R$ | $X$ | $F_A$ | Outcome |
|---|---|---|---|---|
| 1 | B, A | Empty | Missing | B ready |
| 2 | B | A | Missing | $K_A$ kept |
| 3 | B, A | Empty | Missing | A returns; not ready |
| 4 | B, A | Empty | Ready | A can decode next |

The row counts come from the two constructed requests. $K_A=(7,3,9)$ before exclusion, during exclusion and after merging. Slot 7 is constructed; length 3 and next input id 9 match the pinned test. No timing, memory size or throughput is measured.

### How the source parks and returns the row

`update_running_batch()` selects ready rows, copies unready rows into `excluded_batch`, and filters the decode batch to the ready rows. `copy_rows()` reuses the original request objects and copies `req_pool_indices`, `seq_lens`, `input_ids` and multimodal inputs for those rows. It creates fresh sampling state, which the stage does not expand.

`pending_batches()` also yields `excluded_batch`, so request lookup and cancellation can still see the waiting row. After normal result processing, `process_batch_result()` calls `merge_excluded_rows()`, which merges the excluded rows into the running batch and clears `excluded_batch`. The next step follows the batch-failure branch; request lookup and cancellation stay off the stage.

Merging restores batch membership only. Step 4's readiness predicate runs again on a later decode, so A still needs feedback and text.

### Scope and sources

This step covers the normal split-and-rejoin path for one unready row. It omits memory-pressure returns, abort-specific cleanup, sampling tensors, metrics and other batch shapes. The source's `test_row_without_text_is_excluded_and_rejoins_with_its_kv` uses requests named first, second and third and a missing-text trigger. The stage keeps the chapter's A/B names and Step 4's missing-feedback trigger. Both cases exercise the same readiness-trigger-independent rejoin mechanism.

Sources on <code>sglang-omni origin/main@<wbr>6d8ed2dc<wbr>f70da1b0<wbr>21bb14b6<wbr>2239a3ad<wbr>d428636c</code>:

- [Select ready rows, copy exclusions and filter the decode batch: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>scheduler.py:142-183</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_scheduler.py#L142-L183).
- [`copy_rows()` preserves request objects, KV slots, lengths and next input ids: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>scheduler.py:185-216</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_scheduler.py#L185-L216).
- [Pending lookup and `merge_excluded_rows()`: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>scheduler.py:218-236</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_scheduler.py#L218-L236).
- [Normal results and batch failures merge the waiting rows: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>scheduler.py:238-259</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_scheduler.py#L238-L259).
- [The rejoin test checks row membership, the original KV slot and contents, next input id and an empty exclusion: <code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>talker.py:1290-1321</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/tests/unit_test/qwen3_omni/test_talker.py#L1290-L1321).

### Next

The next step starts again with B decoding and A excluded. This time B's decode fails, so the failure handler runs before A rejoins.

## Step 6 · A failed decode still merges the excluded row

> **In one sentence:** B's decode fails and is aborted, then the same waiting A returns from `excluded_batch` with its KV state unchanged.

### What the picture shows

- This new constructed example starts at Step 5's middle state: B is the only row in the decode batch, while A waits in `excluded_batch`. A still has slot 7, three tokens and next input id 9.
- In the middle phase, `handle_batch_failure(batch, E)` handles B's failure. B turns red and shows `E: forward failed` plus `abort(B)`. A remains orange in the excluded tray.
- The generic `super().handle_batch_failure()` call sees only B in `batch.reqs` at this point. It emits the error and aborts B. A has not been merged yet, so this loop does not emit the same error or abort for A.
- `merge_excluded_rows()` then moves the same A card into the batch. The final batch contains the failed B record and waiting A; `excluded_batch` is empty. A keeps the same KV values and does not become ready.
- Orange marks waiting A and red marks failed B. Only B changes in the failure phase; only A moves in the merge phase. The figure stops after the merge and does not show another decode.

### Formula

Let $R$ be the current batch's rows, $X$ the excluded rows, $B_E$ the failed B record, and $K_A=(s_A,l_A,i_A)$ A's KV slot, sequence length and next input id. The three states are:

$$R_0=[B],\qquad X_0=[A],\qquad K_{A,0}=(7,3,9)$$

$$R_1=[B_E],\qquad X_1=[A],\qquad K_{A,1}=K_{A,0}$$

$$R_2=[B_E,A],\qquad X_2=[],\qquad K_{A,2}=K_{A,0}$$

| Symbol | Meaning | Source |
|---|---|---|
| $R$ | Rows in the batch being failed and then merged | The upper batch panel |
| $X$ | Unready rows outside this decode | `excluded_batch` |
| $B_E$ | B after the generic failure handler | `handle_batch_failure()` |
| $K_A$ | A's preserved KV slot, length and next input id | Step 5's `copy_rows()` |
| $E$ | The constructed decode error | `RuntimeError("forward failed")` in the pinned test |

### The numbers on the stage

| Phase | $R$ | $X$ | Result |
|---:|---|---|---|
| 1 | B | A | B decodes; A waits |
| 2 | Failed B | A | B receives E and aborts; A still waits |
| 3 | Failed B, A | Empty | A returns with slot 7, three tokens and next id 9 |

This teaching example has one failed row and one waiting row. The pinned test has three rows, excludes only third, and checks that all three request ids remain after failure handling and that `excluded_batch` is `None`. Its fixture replaces the generic failure handler with a no-op, so the test does not exercise B's error emission or abort. Those outcomes come from the production source. The test does not independently assert A's KV values or another decode; those KV values come from the same merge mechanism shown in Step 5.

### Why the failure loop does not abort A here

`QwenTalkerScheduler.handle_batch_failure()` first calls `super().handle_batch_failure(batch, error)`, then calls `merge_excluded_rows(batch)`. The generic handler snapshots `list(batch.reqs)` before that merge. In this constructed state the snapshot contains B, not A, so its error, terminal and abort loop applies to B.

The subclass then reuses `merge_excluded_rows()`. That method clears `excluded_batch` and merges its rows into the batch without changing their request objects. Restoring A's batch membership does not emit feedback, produce text or prove that A may decode later. Any later cleanup or readiness check is outside this step.

### Scope and sources

This is a constructed two-row continuation of Step 5. The pinned public test uses first, second and third, excludes only third, passes `RuntimeError("forward failed")` to `handle_batch_failure`, and asserts `['first', 'second', 'third']` plus an empty exclusion. Its fixture stubs the generic handler, so only the subclass's merge is exercised there; B's error and abort outcomes come from the production handler instead. The figure changes the names to preserve the chapter's A/B continuity and does not claim that the public test measures latency, memory, error delivery to A or subsequent scheduling.

Sources on <code>sglang-omni origin/main@<wbr>6d8ed2dc<wbr>f70da1b0<wbr>21bb14b6<wbr>2239a3ad<wbr>d428636c</code>:

- [The subclass handles failure before merging excluded rows: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>scheduler.py:238-259</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_scheduler.py#L238-L259).
- [The generic failure loop snapshots and aborts the current batch's requests: <code>sglang_omni/<wbr>scheduling/<wbr>omni_<wbr>scheduler.py:3297-3317</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/scheduling/omni_scheduler.py#L3297-L3317).
- [The failed-step test checks every request id and the empty exclusion: <code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>talker.py:1405-1416</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/tests/unit_test/qwen3_omni/test_talker.py#L1405-L1416).
- [Its fixture stubs the generic failure handler: <code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>talker.py:1243-1245</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/tests/unit_test/qwen3_omni/test_talker.py#L1243-L1245).

### Next

The next step returns to A's thinker text stream and compares done, error and close as three independent ways to end a reader's wait.

## Step 7 · Done, error and close end a stream differently

> **In one sentence:** `StreamQueue` returns no more chunks after done, raises the stored failure after error, and closes by waking the reader and dropping late chunks.

### What the picture shows

- The three panels are independent alternatives for request A, not three moments in one request's life. Each has already delivered chunk 0 and is waiting for the next item. A **StreamSignal** is a queue event rather than another data chunk.
- The normal-end panel changes first. `put_done(A)` enqueues `StreamSignal(is_done=true)`, and `get(A)` returns `None`, meaning no more chunks.
- The failure panel changes second. `put_error(A,E)` enqueues `StreamSignal(error=E)`, and `get(A)` raises the same exception E instead of returning it as data.
- The cleanup panel changes last. `close(A)` removes `queues[A]`, records A in `closed`, and wakes a blocked reader with a done signal. Its `get(A)` therefore returns `None`. A later attempt to add chunk 1 finds no queue and is dropped.
- Blue marks normal completion, orange marks failure, and dark marks cleanup. Gray dashes mean that the terminal event has not happened in that panel.

### Formula

Let $G_k$ be the result of `get(A)` after terminal event $k$, and let $P_c$ be the result of `put(A,c)` after close:

$$
\begin{aligned}
G_{done}&=\mathrm{None}\\
G_{error}&=\operatorname{raise}(E)\\
G_{close}&=\mathrm{None}
\end{aligned}
$$

$$P_c=\mathrm{drop}(c)$$

| Symbol | Meaning | Source |
|---|---|---|
| $A$ | Request id in each independent panel | Ch. 3 |
| $E$ | Stored exception | `put_error(A,E)` |
| $G_k$ | Reader outcome after event $k$ | `StreamQueue.get()` |
| $c$ | Late data chunk | Chunk 1 on the stage |
| $P_c$ | Late `put()` outcome | `StreamQueue.put()` after close |

### The numbers on the stage

| Phase | Case | Event | Outcome |
|---:|---|---|---|
| 1 | All | Chunk 0 read | Wait |
| 2 | Done | `put_done(A)` | `get(A) → None` |
| 3 | Error | `put_error(A,E)` | `get(A)` raises E |
| 4 | Close | `close(A)` | Queue removed; `get(A) → None` |
| 5 | Close | Late chunk 1 | Dropped: no queue |

The chunk ids continue the numbering from Step 2. They label events, not timings or queue sizes.

### How the source implements the endings

`put_done()` and `put_error()` enqueue different `StreamSignal` values. `get()` raises a signal's exception when present; otherwise a signal ends the read with `None`.

`close()` pops the queue before recording the request id in `closed`. If a queue existed, it adds a done signal to that removed queue so an already blocked reader can wake. A later `get()` also recognizes the id in `closed` and returns `None`.

`put()` returns without enqueueing when the queue is absent. Reopening the same request id discards its closed marker and creates a fresh queue; that reuse path is also not drawn.

### Scope and sources

This step covers the queue's local terminal semantics. It does not claim that done, error and close are interchangeable scheduler messages, and it does not expand backpressure, relay transport, abort delivery or the bounded `closed` set. Backpressure belongs to Chapter 6.

Sources on <code>sglang-omni origin/main@<wbr>6d8ed2dc<wbr>f70da1b0<wbr>21bb14b6<wbr>2239a3ad<wbr>d428636c</code>:

- [`StreamSignal` stores done or an exception: <code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>stream_<wbr>queue.py:22-28</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/pipeline/stage/stream_queue.py#L22-L28).
- [`put_done()`, `put_error()` and late `put()` behavior: <code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>stream_<wbr>queue.py:61-87</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/pipeline/stage/stream_queue.py#L61-L87).
- [`get()` returns `None` or raises the stored exception: <code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>stream_<wbr>queue.py:89-114</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/pipeline/stage/stream_queue.py#L89-L114).
- [`close()` removes the queue, records closure and wakes a blocked reader: <code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>stream_<wbr>queue.py:134-148</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/pipeline/stage/stream_queue.py#L134-L148).
- [The cleanup test drops a chunk after close: <code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>stage_<wbr>streaming.py:772-786</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/tests/unit_test/pipeline/test_stage_streaming.py#L772-L786).

### Next

The next step compares that closed-id `None` with the error for an id that was never opened or closed.

## Step 8 · A missing queue can return None or raise

> **In one sentence:** `get(A)` returns `None` for a closed A, but `get(X)` raises `RuntimeError` when X was never opened or closed.

### What the picture shows

- Both panels start with the same records: `queues = {}` and `closed = {A}`. The empty map means neither A nor X has a queue. A **close marker** is the request id left in `closed` by `close(A)`.
- The closed-A panel resolves first. Its queue lookup fails, but the second check finds A in `closed`, so `get(A)` returns `None`.
- The unknown-X panel resolves second. X has no queue and no close marker. `get(X)` raises `RuntimeError("No queue for X")`; **raise** means the call throws an error instead of returning a chunk or `None`.
- Blue marks the closed id, orange marks the unknown id, and gray dashes mark a result that has not resolved. The panels are independent constructed lookups, not two successive calls in one request.

### Formula

Let $Q$ be the set of request ids that currently have queues, $C$ the set recorded in `closed`, and $r$ the id passed to `get()`. For the missing-queue cases on this slide:

$$E(r)=\mathrm{RuntimeError}(\text{"No queue for "}+r)$$

$$
G(r)=
\begin{cases}
\mathrm{None}, & r\notin Q \land r\in C\\
\operatorname{raise}(E(r)), & r\notin Q \land r\notin C
\end{cases}
$$

| Symbol | Meaning | Source |
|---|---|---|
| $Q$ | Ids with an entry in `queues` | `StreamQueue.queues` |
| $C$ | Ids with a close marker | `StreamQueue.closed` |
| $r$ | Request id being read | `get(r)` |
| $G(r)$ | Result of that read | `StreamQueue.get()` |
| $E(r)$ | Error whose message names id $r$ | `RuntimeError(f"No queue for {request_id}")` |
| $A$ | Constructed id already passed to `close()` | Step 7 |
| $X$ | Constructed id never passed to `open()` or `close()` | This slide's input |

### The numbers on the stage

| Phase | Queue lookup | Close-marker lookup | Result |
|---:|---|---|---|
| 0 | `queues = {}` | `closed = {A}` | Both results wait |
| 1 | A is absent | A is present | `get(A) → None` |
| 2 | X is absent | X is absent | `get(X)` raises `RuntimeError("No queue for X")` |

The ids and sets are constructed inputs, not measurements or request counts.

### How the source distinguishes closed from unknown

`get()` first evaluates `self.queues.get(request_id)`. When that returns no queue, it checks `request_id in self.closed`. Membership returns `None`; otherwise execution reaches `raise RuntimeError(f"No queue for {request_id}")`. The message therefore names the same id that failed both lookups.

The previous step's close path puts A in `closed`. This step does not reopen A, so its queue stays absent and its marker stays present.

### Scope and sources

This step covers only the missing-queue branch of `get()`. It does not expand reopening, `get_with_source()`, scheduler error delivery or the bounded `closed` set. The public test suite is cited for the previous close path, but no public test was run for this constructed unknown-id example.

Sources on <code>sglang-omni origin/main@<wbr>6d8ed2dc<wbr>f70da1b0<wbr>21bb14b6<wbr>2239a3ad<wbr>d428636c</code>:

- [`get()` distinguishes a closed id from an id with neither a queue nor a close marker: <code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>stream_<wbr>queue.py:89-114</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/pipeline/stage/stream_queue.py#L89-L114).
- [`close()` removes the queue and records the id: <code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>stream_<wbr>queue.py:134-148</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/pipeline/stage/stream_queue.py#L134-L148).

### Next

The next step writes one request's state into `StagePayload.data`, then restores it with the Qwen state class.

## Step 9 · Store and restore the same request state

> **In one sentence:** `store_state` writes a request's state into `StagePayload.data`, and `load_state` restores the same fields with <code>Qwen3Omni<wbr>PipelineState.<wbr>from_<wbr>dict()</code>.

### What the picture shows

- **State** is the work saved for one request. This constructed Qwen example keeps three fields inside `stream_state`: two token ids, the generated text `Hi`, and the already emitted prefix `H`.
- The left state card starts with all three fields. `store_state` then writes the same fields into the middle `payload.data.stream_state` card. `load_state` restores them into the right `restored.stream_state` card. The last phase checks all three restored values.
- The operation line names the two calls. `store_state` replaces `payload.data` with `state.to_dict()` rather than merging into it. `load_state` calls <code>Qwen3Omni<wbr>PipelineState.<wbr>from_<wbr>dict(payload.<wbr>data)</code>.
- `request_id` stays A because it belongs to `StagePayload`, outside `payload.data`. The arrows represent the helper calls, not network transport or a DataRef read.
- Blue marks cards whose fields have been written. Gray dashes mark cards that have not received them yet.

### Formula

Let $Q$ be the whole `Qwen3OmniPipelineState`, $S=Q.\mathrm{stream\_state}$, $P$ a `StagePayload`, $D$ the data written into it, $C$ the Qwen state class, and $R$ the restored state:

$$
\begin{aligned}
S=\{&\mathrm{token\_ids}:[7,11],\\
&\mathrm{text}:\text{"Hi"},\\
&\mathrm{emitted\_text}:\text{"H"}\}
\end{aligned}
$$

$$D=Q.\mathrm{to\_dict}()$$

$$R=\operatorname{load\_state}(P,C)$$

The restored field relation is:

$$R.\mathrm{stream\_state}=S$$

| Symbol | Meaning | Source |
|---|---|---|
| $Q$ | Whole Qwen pipeline state | Left state object |
| $S$ | Its three stream fields | $Q.\mathrm{stream\_state}$ |
| $P$ | Payload for A | `StagePayload` |
| $D$ | Stored `payload.data` | `store_state()` |
| $C$ | Restore class | <code>Qwen3Omni<wbr>PipelineState</code> |
| $R$ | Restored state | `load_state(P,C)` |

### The numbers on the stage

| Field | State | Payload | Restored |
|---|---|---|---|
| `token_ids` | `[7, 11]` | `[7, 11]` | `[7, 11]` ✓ |
| `text` | `"Hi"` | `"Hi"` | `"Hi"` ✓ |
| `emitted_text` | `"H"` | `"H"` | `"H"` ✓ |

The two token ids are teaching values, not a tokenization of `Hi`. The example checks the serialization round trip, not model output correctness.

### How the source stores and restores state

`store_state()` assigns `payload.data = state.to_dict()` and returns the same payload. It does not merge old data or replace the payload's request id and request object.

`load_state()` calls the supplied class's `from_dict(payload.data)`. Here that class is `Qwen3OmniPipelineState`. Its `to_dict()` emits a non-empty `stream_state`; `from_dict()` restores that dictionary when its value is a dict. Missing or empty state uses the dataclass defaults; Step 10 draws the empty `stream_state` case.

`StagePayload.to_dict()` separately includes `_type`, `request_id`, `request` and `data`. The scheduler-local `prefetched_chunks` and `prefetched_stream_done` fields from Step 2 stay outside that wire dictionary.

### Scope and sources

This step demonstrates only a field-level state round trip. It does not perform inter-process transport, tensor encoding, DataRef reconstruction or storage reclamation. Those belong to Chapter 5. The three values are constructed for a readable equality check.

Sources on <code>sglang-omni origin/main@<wbr>6d8ed2dc<wbr>f70da1b0<wbr>21bb14b6<wbr>2239a3ad<wbr>d428636c</code>:

- [The three `StreamState` fields: <code>sglang_omni/<wbr>models/<wbr>qwen3_<wbr>omni/<wbr>payload_<wbr>types.py:50-53</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/payload_types.py#L50-L53).
- [`Qwen3OmniPipelineState.to_dict()` and `from_dict()`: <code>sglang_omni/<wbr>models/<wbr>qwen3_<wbr>omni/<wbr>payload_<wbr>types.py:101-184</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/payload_types.py#L101-L184).
- [`store_state()` and `load_state()`: <code>sglang_omni/<wbr>scheduling/<wbr>pipeline_<wbr>state.py:394-400</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/scheduling/pipeline_state.py#L394-L400).
- [`StagePayload` keeps request context outside `data`, and local prefetch state outside its wire dictionary: <code>sglang_omni/<wbr>proto/<wbr>request.py:60-96</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/proto/request.py#L60-L96).
- [The round-trip test compares payload fields and restored attributes: <code>tests/<wbr>unit_test/<wbr>scheduling/<wbr>test_<wbr>pipeline_<wbr>state.py:105-140</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/tests/unit_test/scheduling/test_pipeline_state.py#L105-L140).

### Next

The next step repeats the round trip with an empty `stream_state` and compares its field count with this step's three fields.

## Step 10 · Keep an empty stream state empty

> **In one sentence:** `to_dict()` writes no `stream_state` field for an empty dictionary, and `from_dict()` restores an empty dictionary.

### What the picture shows

- The source card starts with `stream_state = {}` and zero fields. The middle and right cards wait with gray dashes.
- The operation line reads `store_state → to_dict · load_state → from_dict`. The next phase explains that `store_state` assigns the dictionary returned by `to_dict()` to `payload.data`. The middle card shows `{}` and states that no `stream_state` field was written.
- The restore line reads `load_state → Qwen3OmniPipelineState.from_dict`; the desktop line adds `(payload.data)`. The right card restores `stream_state = {}` with zero fields.
- Blue marks the current result. The last phase names Step 9's request A and compares its `3 fields → 3 fields` with this step's `0 fields → not written → 0 fields`.

### Formula

Let $Q$ be the source `Qwen3OmniPipelineState`, $S=Q.\mathrm{stream\_state}$, $D$ the dictionary returned by `to_dict()`, $C$ the Qwen state class, and $R$ the restored state:

$$S=\{\},\qquad D=Q.\mathrm{to\_dict}(),\qquad R=C.\mathrm{from\_dict}(D)$$

The empty source and restored relation are:

$$|S|=0,\qquad \mathrm{stream\_state}\notin\mathrm{keys}(D),\qquad R.\mathrm{stream\_state}=\{\}$$

| Symbol | Meaning | Source |
|---|---|---|
| $Q$ | Source pipeline state | Constructed `Qwen3OmniPipelineState` |
| $S$ | Source stream fields | $Q.\mathrm{stream\_state}$ |
| $D$ | Serialized `payload.data` | `store_state()` |
| $C$ | Restore class | <code>Qwen3Omni<wbr>PipelineState</code> |
| $R$ | Restored state | `load_state()` |
| $\mathrm{keys}(D)$ | Field names present in the payload | `to_dict()` output |

### The numbers on the stage

| Example | Source fields | `stream_state` in `payload.data` | Restored fields |
|---|---:|---|---:|
| Step 9 | 3 | Written | 3 |
| Step 10 | 0 | Not written | 0 |

The zero count comes from `{}`. The example does not invent empty values for `token_ids`, `text` or `emitted_text`.

### How the source handles the empty case

The dataclass declares `stream_state` with `field(default_factory=dict)`, so a new pipeline state starts with `{}`. Its `to_dict()` writes `stream_state` only when the dictionary is truthy. An empty dictionary therefore produces no `stream_state` entry in `payload.data`.

`from_dict()` reads `data.get("stream_state")`. With no entry, the result is `None`, which is not a dict. The method passes `{}` to the new state's `stream_state` field. This is the dataclass default, not a recovered value from the payload.

### Scope and sources

This constructed example covers only an empty `stream_state`. It does not expand non-dictionary payloads, other pipeline-state defaults, transport or DataRef reconstruction. No public test was run for this specific example.

Sources on <code>sglang-omni origin/main@<wbr>6d8ed2dc<wbr>f70da1b0<wbr>21bb14b6<wbr>2239a3ad<wbr>d428636c</code>:

- [`Qwen3OmniPipelineState` supplies the empty default and conditionally writes `stream_state`: <code>sglang_omni/<wbr>models/<wbr>qwen3_<wbr>omni/<wbr>payload_<wbr>types.py:101-184</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/payload_types.py#L101-L184).
- [`store_state()` and `load_state()` connect the two helpers: <code>sglang_omni/<wbr>scheduling/<wbr>pipeline_<wbr>state.py:394-400</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/scheduling/pipeline_state.py#L394-L400).

### Next

The next chapter starts a constructed continuation of Step 9's request A. The state round trip did not locate tensor bytes, so Chapter 5 Step 1 asks where A's payload can wait before B replaces it; Step 2 locates those bytes with a DataRef over SHM.
