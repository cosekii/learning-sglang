## Step 1 · A request keeps its chosen replica

> **In one sentence:** Two `talker_ar` replicas take turns from copy 0 as A, B and C arrive, selecting copies 0, 1 and 0; A's work stays in copy 0, so its next send follows the saved binding to find it.

### What the picture shows

- Chapter 2 Step 1 already copied `talker_ar` into two replicas. This step draws only that one replicated process so separate process counters cannot be confused.
- Arrows show which copy receives each request. A, B and C name three requests arriving in that order. **The coordinator assigns each arriving request a copy**. It alternates copies 0 and 1, starting with copy 0. A uses copy 0, B uses copy 1, and C returns to copy 0.
- A **binding** is the copy choice saved for one request. `A → talker_ar: 0` means request A uses replica 0 of `talker_ar`; indices start at zero.
- The bottom panels compare two destinations in the same layout. A's half-finished work remains in copy 0. Following the binding finds that work; switching to copy 1 would not find A's record there. This step does not expand the resulting error or recovery behavior.

### Formula

Give A, B and C arrival indices $i=0,1,2$. With $N=2$ replicas, the selected replica index is:

$$r_i=i\bmod N$$

| Symbol | Meaning | Source |
|---|---|---|
| $i$ | Zero-based arrival index | This step's constructed A, B, C order |
| $N$ | Replica count for this process | This step's constructed two copies |
| $r_i$ | Replica index bound to the request | Remainder from the default round-robin policy |

### The numbers on the stage

$$
\begin{aligned}
r_0&=0\bmod2=0,\\
r_1&=1\bmod2=1,\\
r_2&=2\bmod2=0
\end{aligned}
$$

The three `talker_ar` bindings are therefore 0, 1 and 0. These values follow from the teaching example and source rule; they are not traffic measurements.

### How the source saves and uses a binding

At admission, the coordinator calls `assign_replica_bindings`. The default policy keeps one counter per replicated process, starts at zero, increments it for each selection, and takes the remainder modulo the replica count. Separate replicated processes choose separately; they do not form one global replica group. Step 2 shows how one choice covers every member stage.

Each replica holds its own request state, including KV cache and sampler state. Another replica does not automatically hold the same record. The picture shortens this half-finished state to “A's record” to explain why later hand-offs keep the old replica.

The coordinator puts the `{stage name: replica index}` dictionary in `SubmitMessage`. The receiving stage saves it by request id. Later target resolution and hand-offs read the same dictionary and propagate it downstream. “Fixed” means the runtime uses the binding already carried by the request instead of running round-robin again at each hand-off.

### Scope and sources

This step covers binding and reuse for one replicated process. It does not cover completion, abort, ownership release, the arrival order of concurrent callers, or load-balancing results. Under concurrency, “take turns” follows entry into the selection code, not alphabetical request names.

Sources on <code>sglang-omni origin/main@<wbr>52aab78e<wbr>85f15da0<wbr>e85d1dbd<wbr>ee3bfe6f<wbr>fc7cbc84</code>:

- [Whole-lifetime binding, per-process round-robin and replica-private request state: `docs/basic_usage/process_topology.md:55-66,144-151`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/docs/basic_usage/process_topology.md#L55-L66).
- [The default round-robin policy: `sglang_omni/pipeline/coordinator.py:131-143,193`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/coordinator.py#L131-L143).
- [Assignment at admission and propagation in the submit message: `sglang_omni/pipeline/coordinator.py:560-674`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/coordinator.py#L560-L674).
- [Per-process counters, remainder and projection onto member stages: `sglang_omni/pipeline/replicas.py:304-356`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/replicas.py#L304-L356).
- [Request-keyed binding records and target resolution: <code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:232-271</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/stage/runtime.py#L232-L271).
- [Later hand-offs reuse and propagate the binding: <code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:2027-2088</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/stage/runtime.py#L2027-L2088).

### Next

The next step uses the two-stage `tail` process from Ch. 2 Step 2. It shows how one replica choice covers both stages and stays with the request during their hand-off.

## Step 2 · One process choice covers every member stage

> **In one sentence:** One choice binds every stage in `tail` to the same copy, so req0 follows `decode@r0 → postprocess@r0`, and req1 follows copy 1 for both stages.

### What the picture shows

- This is the independent CPU test process from Ch. 2 Step 2. One logical `tail` process contains `decode → postprocess`, with copies `tail@r0` and `tail@r1`. The test supplies the two binding dictionaries, not an execution trace or the counter; the counter comes from the policy. No GPU work or timing is claimed.
- The **process-choice counter** counts replica selections for `tail`, not stage visits. It starts at 0. The first request, req0, selects copy 0 and saves `decode: 0 · postprocess: 0`; the counter becomes 1.
- Req0 enters `decode@r0`. Its hand-off reads the saved binding and resolves the second stage as `postprocess@r0`. No second selection occurs, so the counter stays at 1.
- The second request, req1, selects copy 1 and saves `decode: 1 · postprocess: 1`. Its complete route uses copy 1 for both stages, and the counter becomes 2.
- Blue borders and arrows mark a saved binding and the route it selects. A grey stage is not being used by that request yet.

### Formula

For request $q$, let $B(\mathrm{tail},q)$ select one replica for the whole process. The same result is bound to each member stage $s$:

$$
\begin{aligned}
r_q&=B(\mathrm{tail},q),\\
b_{q,s}&=r_q\qquad(s\in S_{\mathrm{tail}})
\end{aligned}
$$

| Symbol | Meaning | Source |
|---|---|---|
| $q$ | Request id | `req0` or `req1` in the pinned test |
| $B(\mathrm{tail},q)$ | One round-robin choice for this logical process | `RoundRobinBindingPolicy.bind` |
| $r_q$ | Replica index selected for request $q$ | The process-choice counter |
| $S_{\mathrm{tail}}$ | `{decode, postprocess}` | Ch. 2 Step 2 |
| $b_{q,s}$ | Replica index saved for request $q$ at stage $s$ | `assign_replica_bindings` |

### The numbers on the stage

| Member stage $s$ | $b_{0,s}$ for req0 | $b_{1,s}$ for req1 |
|---|---:|---:|
| `decode` | 0 | 1 |
| `postprocess` | 0 | 1 |

The counter advances $0\to1$ for req0, stays at 1 during the hand-off, then advances $1\to2$ for req1. Two stage visits by one request still use one process choice.

### Message detail · not drawn

The coordinator puts the stage-keyed dictionary in `SubmitMessage`. The receiving stage saves a copy by request id with `setdefault`. Target resolution reads the target stage's index from that dictionary, and the local hand-off passes the same dictionary downstream. The stage draws the saved values and resulting route, not the message classes.

### Scope and sources

This example covers one replicated process. Another replicated process has its own counter and is not drawn. The example does not claim that all requests arrive sequentially in production, and it does not measure load balance.

Sources on <code>sglang-omni origin/main@<wbr>52aab78e<wbr>85f15da0<wbr>e85d1dbd<wbr>ee3bfe6f<wbr>fc7cbc84</code>:

- [The exact req0 and req1 bindings in the CPU test: `tests/unit_test/pipeline/test_replicas.py:334-363`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/tests/unit_test/pipeline/test_replicas.py#L334-L363).
- [One policy call per replicated process, projected onto every member stage: `sglang_omni/pipeline/replicas.py:304-356`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/replicas.py#L304-L356).
- [Assignment at admission and the dictionary in `SubmitMessage`: `sglang_omni/pipeline/coordinator.py:610-620,667-674`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/coordinator.py#L610-L674).
- [Request-keyed records, target resolution and propagation during the local hand-off: <code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:232-271,2027-2033</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/stage/runtime.py#L232-L271).

### Next

The next step returns to request A and follows normal completion, explaining why its name cannot be reused as soon as its result is ready.

## Step 3 · When a completed request's name can be reused

> **In one sentence:** Finishing A removes only its work record; another request can use the name A after the caller collects the result and the remaining records clear.

### What the picture shows

- A **request id** is a request's name, A in this example. The picture shows only coordinator records under that name, not replica KV cache or GPU memory.
- The work record is `requests[A]`; the result-wait record is `completion_futures[A]`. A blue border means the record remains, while a grey dashed border and — mean it has cleared.
- In panel 1, A is running: both records remain and the name is taken. In panel 2, the result is ready: the work record has cleared, but the result-wait record remains, so the name is still taken. In panel 3, the caller has collected the result: both records have cleared and another request can use the name A.
- This example uses non-streaming `submit()`; `stream_queues` and `abort_tasks` stay empty. Active cancellation, multiple terminals and GPU memory cleanup are not drawn.

### Formula

The coordinator checks four tables to decide whether a request id is still occupied:

$$
\begin{gathered}
\operatorname{occupied}(A) \iff {}\\
A \in R \lor A \in F \lor A \in Q \lor A \in T
\end{gathered}
$$

| Symbol | Meaning | Source |
|---|---|---|
| $A$ | This example's request id | Request A from Step 1 |
| $R$ | `requests`, the tracked work records | The coordinator |
| $F$ | <code>completion_<wbr>futures</code>, the records waiting for results | The coordinator |
| $Q$ | `stream_queues`, queues for streaming results | The coordinator; empty here |
| $T$ | `abort_tasks`, cancellation tasks still running | The coordinator; empty here |

### The numbers on the stage

| Stage state | $R$ | $F$ | $Q$ | $T$ | Is the name A occupied? |
|---|---|---|---|---|---|
| Working | $\{A\}$ | $\{A\}$ | $\varnothing$ | $\varnothing$ | Yes |
| Result ready | $\varnothing$ | $\{A\}$ | $\varnothing$ | $\varnothing$ | Yes |
| Result collected | $\varnothing$ | $\varnothing$ | $\varnothing$ | $\varnothing$ | No |

When the result is ready, removing `requests[A]` releases this request's admission slot. The remaining `completion_futures[A]` still prevents another request from using the same name. Releasing an admission slot and making a request id reusable are separate events.

### The source's deletion order

A terminal stage sends a `CompleteMessage`. The coordinator's `handle_completion` delivers the result to the future, then removes `requests[request_id]`. Panel 2 therefore shows the state after completion handling, not the instant the result was computed.

After the non-streaming `submit()` caller receives the result, its `finally` block runs `release_submission`, removing the future, stream queue and backlog records. During normal completion, `requests[request_id]` is already gone, so the cleanup call to `abort()` returns immediately without broadcasting cancellation to stages.

### Scope and sources

This step covers only when a normal non-streaming request id becomes reusable. It does not claim that a ready result releases every resource, or that replica and network transfer cleanup has finished.

Sources on <code>sglang-omni origin/main@<wbr>52aab78e<wbr>85f15da0<wbr>e85d1dbd<wbr>ee3bfe6f<wbr>fc7cbc84</code>:

- [Four tables jointly decide whether a request id is occupied: <code>sglang_omni/<wbr>pipeline/<wbr>coordinator.py:733-740</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/coordinator.py#L733-L740).
- [Normal completion delivers the result, then removes the work record: <code>sglang_omni/<wbr>pipeline/<wbr>coordinator.py:984-1001</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/coordinator.py#L984-L1001).
- [`submit()` cleans up in `finally` after returning the result: <code>sglang_omni/<wbr>pipeline/<wbr>coordinator.py:485-495</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/coordinator.py#L485-L495).
- [Remaining record removal and the no-op abort after normal completion: <code>sglang_omni/<wbr>pipeline/<wbr>coordinator.py:703-727,776-778</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/coordinator.py#L703-L727).
- [Admission counts only `requests`: <code>sglang_omni/<wbr>pipeline/<wbr>coordinator.py:589-593</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/coordinator.py#L589-L593).

### Next

The next step follows active cancellation: what extra message the coordinator sends, and which records still need cleanup.

## Step 4 · An aborted request id cannot directly return

> **In one sentence:** Abort clears A's work record, but every stage keeps an abort marker for A; submitting A again is rejected, so the caller needs a fresh request id.

### What the picture shows

- **Abort** stops a request before normal completion. An **abort marker** is a stage's record that this request id was cancelled; it corresponds to the source's `aborted` set.
- Panel 1 continues the earlier steps: the coordinator holds A's work record `requests[A]`, and A's replica state is in copy 0. Neither copy has an abort marker for A yet.
- Panel 2 is a later snapshot after both copies handle the broadcast, not only bound copy 0. The work record clears, and both copies remember A as aborted. The panel also defines `comm.cleanup(A)` as cleaning A's data. This is not a stage acknowledgement or a coordinator wait for one.
- In panel 3, a stage finds A's abort marker and rejects the resubmitted name. D is a fresh request id and passes this name check; the figure does not claim that D has started running. Broadcasting the same ban to both copies prevents late work from old A being attached to a new A.
- A blue border means the record remains; a grey dashed border and — mean it is absent. The picture omits transient abort tasks, stream queues and physical GPU page operations.

### Formula

Each stage applies this abort-marker check when it receives a submission:

$$\mathrm{reject}(id)\iff id\in\mathrm{aborted}$$

| Symbol | Meaning | Source |
|---|---|---|
| $id$ | Request id being checked | A or D in this step |
| $\mathrm{aborted}$ | Set of cancelled request ids held by this stage | Stage runtime |
| $\mathrm{reject}(id)$ | Whether the abort marker rejects this id | Defined in this step |

### The numbers on the stage

After abort, $A\in\mathrm{aborted}$, so $\mathrm{reject}(A)$ is true. $D\notin\mathrm{aborted}$, so this stage-side name check does not reject D. This example says nothing about queue admission, `max_in_flight`, registration, or whether D executes.

### Broadcast and cleanup in the source

`AbortMessage` carries only `request_id`, not the replica binding from Step 1. The coordinator broadcasts it to every stage over PUB/SUB, so both copies receive it. Waiting for publication does not wait for every stage to acknowledge that its work has stopped.

The coordinator then marks the request `ABORTED`, rejects its completion future with a cancellation error, and removes `requests[A]` and partial results. The awaiting caller's cleanup removes its `completion_futures[A]` result-wait record. While cancellation is running, `abort_tasks[A]` still reserves the name; that entry is removed when the task finishes. The picture omits this transient state because the stage-side abort marker continues to reject A afterward.

Each receiving stage adds A to `aborted`, calls `comm.cleanup(A)`, clears request state and replica bindings, then calls its scheduler's abort logic. A later submission named A reaches `on_submit`, which returns “use a fresh request ID.” This is the rejection in panel 3.

**Communication cleanup boundary.** Step 5 follows one outbound paged-KV transfer after `DataReady` has exposed the sender's pages. Abort requests cleanup on both sides, but the sender keeps its page lease until the receiver returns a terminal ACK and `watch_pending` removes pending and releases the lease in its `finally` block. Abort does not immediately free every in-flight buffer.

### Scope and sources

Abort markers are not permanent: when the set exceeds 10,000 ids, it is trimmed to 5,000. These thresholds are implementation constants, not values derived from the example. Trimming follows set-iteration order, not id age. If A's marker is removed, this check no longer rejects A, and the marker-based old/new protection ends. Step 6 draws this rule and its two independent sets after the in-flight cleanup. TP-fanned work may finish its current collective. The picture names request-data cleanup but does not expand the physical GPU page operations; Chapter 5 covers the normal SHM/ACK path.

Sources on <code>sglang-omni origin/main@<wbr>91d06c70<wbr>b00746c0<wbr>b2b84db1<wbr>2a318240<wbr>db360f1d</code>:

- [The abort message carries only the request id: `sglang_omni/proto/messages.py:300-311`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/proto/messages.py#L300-L311).
- [The coordinator broadcasts abort over PUB/SUB: <code>sglang_omni/<wbr>pipeline/<wbr>control_<wbr>plane.py:425-491</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/control_plane.py#L425-L491).
- [Abort tasks, coordinator cleanup and task-record removal: `sglang_omni/pipeline/coordinator.py:761-843`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/coordinator.py#L761-L843).
- [Result-wait record removal during caller cleanup: `sglang_omni/pipeline/coordinator.py:703-740`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/coordinator.py#L703-L740).
- [Stage marker, communication cleanup, state cleanup and bounded set: <code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:2603-2687</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/stage/runtime.py#L2603-L2687).
- [Request-scoped communication cleanup and the pending-outbound boundary: <code>sglang_omni/<wbr>comm/<wbr>engine.py:839-881</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/comm/engine.py#L839-L881).
- [Terminal ACK completion, pending removal and lease release: <code>sglang_omni/<wbr>comm/<wbr>engine.py:1210-1264</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/comm/engine.py#L1210-L1264).
- [Explicit rejection of a reused id: <code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:732-743</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/stage/runtime.py#L732-L743).

### Next

The next step follows A's already-published KV pages through sender cleanup, receiver abort and a failed terminal ACK.

## Step 5 · Abort releases shared pages after the final ACK

> **In one sentence:** Abort marks A's transfer for cleanup on both sides; after the failed terminal ACK, the sender's watcher clears the transfer record and releases its two shared pages before returning.

### What the picture shows

- This constructed transfer continues A's abort from Step 4. The sender is `thinker:0`; the receiver is `talker_ar:0`. **KV pages** are pieces of A's saved attention data. This example transfers pages 3 and 4 over **CUDA IPC**, a GPU-to-GPU copy path.
- **`DataReady`** is the sender's notice that the receiver may read its pages. **`ACK`** is the receiver's final read result. A **lease** is the sender's reservation that keeps those shared pages allocated while the receiver may still read them. **`pending`** is the sender's unfinished transfer record; **`inbound`** is the receiver's copy record; **`watch_pending`** is the sender's background cleanup task.
- **Phase 0:** `DataReady` has gone to the receiver and the receiver's copy has started. The sender has `pending[A:kv:0]` and holds the lease.
- **Phase 1:** both sides run communication cleanup for A. The sender sets `cleanup_requested=true` and records A in `aborted_kv_requests`. The receiver records `abort_error` while its copy continues. The pending record and lease stay.
- **Phase 2:** the started copy finishes without committing (accepting) the destination. The receiver aborts that destination, removes the receiver copy record `inbound[A:kv:0]` and sends a failed final ACK. This failed ACK is still a terminal reply.
- **Phase 3:** the sender handles the final ACK. It marks the receiver terminal and lets `watch_pending` finish waiting for the transfer operations. The pending record and lease remain during this work.
- **Phase 4:** the watcher enters `finally`, removes pending and releases the lease, then returns. `send_kv_pages` resumes and raises `KVTransferCancelled`; the stage keeps running. Both communication abort records remain, so A still cannot directly return.
- Blue means a record or reservation is held. Orange marks abort and the failed read. A grey dashed mark and — mean released or cleared.

### Formula

For this abort path, let $C$ mean cleanup was requested, $T$ mean the sender handled a terminal ACK, and $F$ mean the transfer operations finished. The sender releases lease $L$ in the watcher's `finally` block when all three hold. The watcher returns afterward.

$$\operatorname{release}(L)\iff C\land T\land F$$

| Symbol | Meaning | Source |
|---|---|---|
| $L$ | Reservation for the sender's two shared pages | `pending.lease` |
| $C$ | Whether abort requested outbound cleanup | `pending.cleanup_requested` |
| $T$ | Whether the sender handled either a successful or failed terminal ACK | `pending.receiver_terminal` |
| $F$ | Whether the receiver status and transfer-operation waits finished | `watch_pending()` before its `finally` |

### The numbers on the stage

In this table, 1 means true and 0 means false.

| Phase | Pending | $C,T,F$ | Lease |
|---|---|---|---|
| 0 · copying | Waiting | 0,0,0 | Held |
| 1 · abort | Waiting | 1,0,0 | Held |
| 2 · failed ACK | Waiting | 1,0,0 | Held |
| 3 · ACK handled | Finishing | 1,1,0 | Held |
| 4 · cleaned | — | 1,1,1 | Released |

The example has two pages and one transfer id, `A:kv:0`. The phase table shows why abort at phase 1 cannot release the lease immediately: $T$ and $F$ are still false.

### Source behavior and other cleanup branches

At this revision, paged-KV transfer supports CUDA IPC. `send_kv_pages` registers pending with `retain_pending_on_failure=true` before publishing `DataReady`. Pending then owns the lease even if publication or its caller is cancelled.

For an outbound transfer already in pending, `CommEngine.cleanup(A)` records A in `aborted_kv_requests` and sets `cleanup_requested`. It does not pop pending or release the lease there.

The stage draws the receiver branch whose copy already started. Cleanup stores `abort_error` and leaves the inbound record until the copy wait ends. The read then raises that error, calls `receiver.abort` instead of `commit`, removes inbound and sends `DataAckMessage(success=false)`.

**Other branches · not drawn.** If the copy has not started, cleanup aborts the reserved destination and removes inbound immediately. A later `DataReady` for an aborted id gets a failed ACK without a read. Abort before the receiver-ready reply completes the prepare future with `KVTransferCancelled`.

`ack_transfer` marks `receiver_terminal` for both successful and failed ACKs. On this failed-ACK path, `watch_pending` marks the receiver failed and waits for the operations. Its `finally` then removes pending and releases the lease before the watcher returns `true`. Only then does `send_kv_pages` resume and raise request-scoped `KVTransferCancelled`, not a stage-fatal error.

A local sender failure without a terminal ACK is different: the watcher retains the KV pending record because the peer may still be reading. Chapter 5 Step 6 draws that retention case. The normal SHM success path is in Chapter 5 Step 5.

### Scope and sources

The stage numbers and phase sequence are a source-derived teaching example, not a measured transfer or a claim that abort interrupts an already-started GPU copy. Physical copy timing and other transports are not drawn.

Sources on <code>sglang-omni origin/main@<wbr>91d06c70<wbr>b00746c0<wbr>b2b84db1<wbr>2a318240<wbr>db360f1d</code>:

- [Pending registration, lease ownership, `DataReady`, watcher arm and request-scoped cancellation: `sglang_omni/comm/engine.py:533-581`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/comm/engine.py#L533-L581).
- [Receiver abort check and failed final ACK: `sglang_omni/comm/engine.py:642-674`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/comm/engine.py#L642-L674).
- [Started-copy error, destination abort, no commit and inbound removal: `sglang_omni/comm/engine.py:756-821`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/comm/engine.py#L756-L821).
- [Request-scoped cleanup and the pending-lease boundary: `sglang_omni/comm/engine.py:839-881`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/comm/engine.py#L839-L881).
- [Terminal ACK handling: `sglang_omni/comm/engine.py:930-964`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/comm/engine.py#L930-L964).
- [Watcher completion, pending removal, lease release and pre-terminal retention: `sglang_omni/comm/engine.py:1210-1264`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/comm/engine.py#L1210-L1264).

### Next

The next step follows the two abort records that remain. Each set has its own trimming rule, so their surviving ids can differ.

## Step 6 · Two abort sets trim independently

> **In one sentence:** Each abort set adds B, reaches 10,001 ids and removes 5,001 entries in its own read order; in this constructed outcome, A leaves the stage set but stays in the KV set.

### What the picture shows

- **`Stage.aborted`** is the stage's cancelled-id set from Step 4. Its name-marker check rejects a new submission whose id is still in this set. **`CommEngine.aborted_kv_requests`** is the communication engine's own cancelled-id set from Step 5. Its checks cancel KV sends and receives.
- The **trim rule** starts after a set grows past 10,000 ids. **Read order** is the program's own walk through the ids, not their arrival order or id age. The set removes 5,001 entries in that read order and keeps the remaining 5,000, about half of each. Each set trims itself, so the two sets can remove different ids.
- **Phase 0:** each set contains A and 9,999 other cancelled ids, 10,000 in total. **Phase 1:** stage cleanup adds B and reaches 10,001 while the KV set still has 10,000.
- **Phase 2:** the stage set removes its first 5,001 ids in read order and keeps 5,000. The constructed read-order example starts `C → A → D → …` in the removed region and ends `… → Z` in the kept region, so A is removed. The source does not guarantee this particular A outcome.
- **Phase 3:** communication cleanup adds B to the KV set, reaching 10,001 while the stage set stays at 5,000. **Phase 4:** the KV set trims to 5,000. Its example starts `D → C → …` in the removed region and ends `… → A → Z` in the kept region, so A stays.
- **Phase 5:** A passes only the stage's name-marker check. This says nothing about coordinator admission or execution. The KV set still contains A, so a KV transfer for A is cancelled.
- Blue means an id remains. A grey dashed region contains removed ids. Orange marks the KV cancellation. The add-and-trim phases decompose synchronous calls; 10,001 is not a stable state another thread must observe.

### Formula

For one set after the new id is added, let $n$ be its size, $k$ the number it keeps and $r$ the number it removes:

$$n=10{,}001,\qquad k=5{,}000,\qquad r=n-k=5{,}001$$

The surviving set is:

$$S_{\mathrm{after}}=S\setminus\operatorname{take}(\operatorname{iter}(S),r)$$

| Symbol | Meaning | Source |
|---|---|---|
| $S$ | One abort-id set after B is added | `Stage.aborted` or `CommEngine.aborted_kv_requests` |
| $n$ | Number of ids in $S$ | 10,001 on the stage |
| $k$ | Number of ids kept after trimming | 5,000, an implementation constant |
| $r$ | Number of ids removed | $n-k$ |
| $\operatorname{iter}(S)$ | The set's own iteration order, not id-age order | `iter(ids)` or `list(set)` in the source |
| $\operatorname{take}(Q,r)$ | First $r$ entries from sequence $Q$ | The source's removal slice |
| $S_{\mathrm{after}}$ | The 5,000 ids that remain | This step's result |

### The numbers on the stage

| Phase | Stage ids and A | KV ids and A |
|---|---|---|
| 0 · before either cleanup | 10,000; kept | 10,000; kept |
| 1 · stage added B | 10,001; kept before trim | 10,000; kept |
| 2 · stage trimmed | 5,000; removed (constructed) | 10,000; kept |
| 3 · KV added B | 5,000; removed | 10,001; kept before trim |
| 4 · KV trimmed | 5,000; removed | 5,000; kept (constructed) |
| 5 · checks | Marker check passes only | KV transfer cancelled |

Each set removes 5,001 entries, about half of its 10,001 ids. The different A outcomes do not change that count. The concrete `C, A, D, …, Z` and `D, C, …, A, Z` read-order examples show how the same trim operation can produce different A outcomes. They are constructed iterator inputs, not age-sorted records or guaranteed runtime orders.

### Source behavior and boundaries

`Stage.record_bounded_request_id()` adds the id first. Above 10,000 entries, it computes `excess = len(ids) - 5000`, takes that many entries from `iter(ids)` and subtracts them from the set. `CommEngine.cleanup()` independently adds to `aborted_kv_requests` and discards `list(self.aborted_kv_requests)[:excess]`. Neither implementation sorts by request age or coordinates its victims with the other set.

`Stage.on_abort()` records the stage marker before calling `comm.cleanup()`. The phases separate those operations for explanation. Each individual add-and-trim call finishes before returning, so the 10,001 panel is an internal operation state, not a protocol-visible checkpoint.

`on_submit()` checks only `Stage.aborted`. Passing that check does not prove coordinator admission, route selection or execution. `send_kv_pages()` checks `aborted_kv_requests` before preparation, after the receiver-ready reply and before publication; the receive path checks it too. If A remains there, those KV paths still cancel A. Removing A from either set ends the old/new protection supplied by that particular record.

The 10,000 and 5,000 thresholds are implementation constants, not values derived from this example. No direct pinned unit test for the trimming rule was found. This is a source-derived teaching example, not a measured run or a claim about a deterministic set order.

Sources on <code>sglang-omni origin/main@<wbr>91d06c70<wbr>b00746c0<wbr>b2b84db1<wbr>2a318240<wbr>db360f1d</code>:

- [Stage abort-set insertion, trimming and cleanup order: <code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:2665-2687</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/stage/runtime.py#L2665-L2687).
- [Submission rejection only while the stage marker remains: <code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:732-743</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/stage/runtime.py#L732-L743).
- [Independent KV abort-set trimming: `sglang_omni/comm/engine.py:839-844`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/comm/engine.py#L839-L844).
- [KV send and receive cancellation checks: `sglang_omni/comm/engine.py:433-436,504-519,642-647`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/comm/engine.py#L433-L436).

### Next

The next step gives A two terminal results. It shows where the first result waits, how the second completes the merged answer, and what abort clears.

## Step 7 · Two terminal results merge or clear

> **In one sentence:** The first terminal result waits in `partial_results`; the second completes a merged dictionary, while abort clears the partial result instead.

### What the picture shows

- A **terminal stage** returns one of the results that the caller waits for. This constructed example has two terminal stages named `audio` and `text`, with result values `A0` and `A1`.
- **`partial_results`** is the coordinator's dictionary for terminal results still waiting for the other terminals. Both branches begin with `partial_results[A] = {audio: A0}` and `requests[A] = A`.
- In the normal branch, `text: A1` arrives. The coordinator returns `{audio: A0, text: A1}`, then removes the partial result and work record.
- In the abort branch, the partial result stays while `abort(A)` has not arrived. After the abort broadcast, `abort(A)` removes both records. The late `A1` is then ignored because A is no longer active.
- Blue marks an arrived result. Orange marks an abort or a late result that cannot complete a merged answer. A dash marks an empty record.

### Formula

Let $P$ be `partial_results[A]`, and let $E$ be the set of terminal stages this request expects:

$$E=\{\mathrm{audio},\mathrm{text}\},\qquad P_0=\varnothing,\qquad P_1=\{\mathrm{audio}:A0\}$$

| Symbol | Meaning | Source |
|---|---|---|
| $E$ | Terminal stages required for this constructed request | The two stage names on the stage |
| $P$ | Saved terminal results keyed by terminal stage | `partial_results[A]` |
| $P_0$ | Empty partial-result dictionary before any arrival | Initial state on the stage |
| $P_1$ | Partial-result dictionary after `audio` arrives | First result on the stage |

The normal completion condition and merged result are:

$$E\subseteq\operatorname{keys}(P)\implies \operatorname{result}(A)=\operatorname{dict}(P)$$

Abort instead performs $P\mapsto\varnothing$ and removes `requests[A]`. A later completion for that inactive id is ignored.

### The numbers on the stage

| Branch | Saved after the first result | Second event | Final caller result |
|---|---|---|---|
| Normal | $\{\mathrm{audio}:A0\}$ | $\mathrm{text}:A1$ arrives | $\{\mathrm{audio}:A0,\mathrm{text}:A1\}$ |
| Abort | $\{\mathrm{audio}:A0\}$ | `abort(A)`, then late $\mathrm{text}:A1$ | No merged result; the late result is ignored |

The two keys come from the two constructed terminal names. The merge makes a dictionary from the saved entries; it does not concatenate `A0` and `A1`.

### Source behavior beyond the drawing

For a request with multiple expected terminals, `handle_completion` stores each successful result by its logical terminal name. It resolves the caller only after the saved keys include every expected terminal. `run_abort` broadcasts the abort before removing `requests[A]` and `partial_results[A]`.

A completion for an inactive request is ignored. If that dropped result names saved media files, the coordinator also removes those files. The stage does not draw media files or their deletion.

### Scope and sources

This is a constructed two-terminal example, not a claim that every pipeline has `audio` and `text` terminals. A single-terminal request follows the earlier direct-completion path. Failures and stream-backlog handling are outside this step.

Sources on <code>sglang-omni origin/main@<wbr>91d06c70<wbr>b00746c0<wbr>b2b84db1<wbr>2a318240<wbr>db360f1d</code>:

- [Inactive completions and saved-media cleanup: `sglang_omni/pipeline/coordinator.py:47-70,881-908`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/coordinator.py#L47-L70).
- [Multi-terminal collection, merge and work-record removal: `sglang_omni/pipeline/coordinator.py:984-1029`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/coordinator.py#L984-L1029).
- [Abort clears work and partial results: `sglang_omni/pipeline/coordinator.py:802-835`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/coordinator.py#L802-L835).

### Next

After one request's results are complete, later inputs can reuse a fixed route through a session. On that route, an **owner** is one stage copy. The next step resolves the route and introduces `opened` as the record of open attempts.

## Step 8 · Record each open attempt before its reply

> **In one sentence:** Both runs record each owner before awaiting its open result; `ok` returns its session identity after two confirmations, while `reused` returns the original open error after reverse cleanup.

### What the picture shows

- A **session** lets later inputs reuse one fixed route. An **owner** is one stage copy on that route. The examples resolve `source → sink` once. Sink is downstream because it uses source's output, so cleanup closes sink first.
- **`opened`** is the list of recorded open attempts. The coordinator appends an owner before awaiting its reply because that owner may allocate before its reply is lost. It does not mean “successfully opened.”
- **SUCCESS BASELINE · `ok`:** `open_route(ok)` starts with `opened=[]`. It records `[source]` before source's reply, then `[source,sink]` before sink's reply. After both confirmations, the caller receives `ok`'s session identity and the session is ready. This source-derived baseline is not another measured test case.
- **PUBLIC PARTIAL OPEN · `reused`:** `opened=[]` becomes `[source]` before source's reply. Source confirms, then `opened=[source,sink]` appears before sink's reply. Sink's open fails. Reverse cleanup confirms closing sink with no saved hook-open state, then confirms source's close. The coordinator deletes `sessions[reused]`, returns the original open error, and permits a new opening.
- Blue marks a confirmed open or close. Orange marks a failed operation. Grey marks an owner that has not replied yet.

### Formula

Let $O$ be the fixed owner tuple and $U$ the recorded owners whose closes remain unconfirmed:

$$O=(\mathrm{source},\mathrm{sink}),\qquad \operatorname{cleanup}(O)=\operatorname{reverse}(O)$$

Each close confirmation removes that owner from $U$. This example ends with $U=\varnothing$, so cleanup deletes the session.

| Symbol | Meaning | Source |
|---|---|---|
| $O$ | Fixed owners in opening order | The resolved `source → sink` route |
| $U$ | Recorded owners whose closes are still unconfirmed | `unconfirmed = list(session.opened)` |

### The numbers on the stage

Both runs use the same `opened` sequence: `[] → [source] → [source,sink]`. Their replies and caller outcomes diverge after the second record.

| Phase | `ok` event and caller outcome | `reused` event and caller outcome |
|---|---|---|
| 0 | `open_route(ok)` starts | The route is resolved once |
| 1 | Source's attempt is saved before its reply | Source's attempt is saved before its reply |
| 2 | Source confirms; sink's attempt is saved before its reply | Source confirms; sink's attempt is saved before its reply |
| 3 | Sink confirms; `open_route(ok)` returns `ok`'s session identity to the caller | Sink's open fails |
| 4 | The returned identity and ready session stay visible | Sink's unknown-session close confirms; $U=[\mathrm{source}]$ |
| 5 | The returned identity and ready session stay visible | Source's close confirms; $U=\varnothing$, the session is deleted, and the original open error returns |

### Source behavior and boundaries

`open_route` creates `sessions[id]` before opening owners. After every owner confirms, it submits the terminal owner's read, starts the session pump, and returns `session.session_identity` to the caller. The read and pump stay off-stage. On an open error it awaits shielded cleanup and rethrows the original error. Cleanup deletes the session only when no cleanup error occurred.

Closing an unknown session returns success as a no-op. Sink failed before saving its hook-open state, so its close confirms without running a hook close. Source really opened and then really closes. Early open failure does not wake session retry waiters because no pump exists yet.

This step covers partial-open cleanup only. Close-failure retention and stale-ticket identity belong to Step 9. It makes no claim about GPU memory or a global replica ban.

Sources on <code>sglang-omni origin/main@<wbr>91d06c70<wbr>b00746c0<wbr>b2b84db1<wbr>2a318240<wbr>db360f1d</code>:

- [Fixed owner resolution, record-before-await, successful open and error cleanup: `sglang_omni/pipeline/sessions.py:347-389`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/sessions.py#L347-L389).
- [Reverse close, confirmation removal and deletion: `sglang_omni/pipeline/sessions.py:1012-1027`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/sessions.py#L1012-L1027).
- [Owner-local release, open-failure cleanup and unknown-close no-op: <code>sglang_omni/<wbr>scheduling/<wbr>session.py:595-616,663-695,710-715</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/scheduling/session.py#L595-L616).
- [Partial-open release and reopen: `tests/unit_test/pipeline/test_session_lifecycle.py:183-196`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/tests/unit_test/pipeline/test_session_lifecycle.py#L183-L196); [sink fails before saving hook state: `tests/unit_test/fixtures/session_pipeline.py:173-179`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/tests/unit_test/fixtures/session_pipeline.py#L173-L179).

### Next

The next step follows a full close on three fixed owners, including failed-close retention and rejection of an old opening number.

## Step 9 · A session closes owners and expires its old ticket

> **In one sentence:** A session closes its fixed owners in reverse order and deletes its record after every owner confirms; a later opening makes the old ticket stale.

### What the picture shows

- A **session** lets a sequence of inputs use one fixed route. Its **owners** are the resolved stage copies that the route opens. This example uses `thinker:0`, `talker_ar:0` and `code2wav:0`, opened in that order.
- `S#7` combines session name `S` with opening number 7. The opening number distinguishes this opening from a later session that reuses the name S.
- Closing first drops queued outputs and clears pending inputs. It then closes owner 3, owner 2 and owner 1. The counter advances from 0 to 3 confirmed closes.
- After all three confirmations, `sessions[S]` is empty and the reserved capacity is free. A later `S#8` opening reserves capacity again. Its next constructed input is request A, bound to `thinker:0`.
- The old `S#7` ticket cannot append to `S#8`: 7 does not equal 8, so the reference is stale and rejected.
- Blue marks an open owner or current ticket. A grey dashed card is closed. Orange marks the stale ticket.

### Formula

Let $O$ be the ordered owner tuple and $r=(id,k)$ a session identity with name $id$ and opening number $k$:

$$O=(1,2,3),\qquad \operatorname{close}(O)=\operatorname{reverse}(O)=(3,2,1)$$

$$\operatorname{valid}(r)\iff \operatorname{sessions}[r.id].\operatorname{identity}=r$$

| Symbol | Meaning | Source |
|---|---|---|
| $O$ | Fixed owners in opening order | The three owners on the stage |
| $r$ | One session ticket | `S#7` or `S#8` on the stage |
| $id$ | Session name | `S` |
| $k$ | Opening number | 7 for the old opening, 8 for the replacement |

### The numbers on the stage

The three owners close in the order 3, 2, 1. The confirmed-close count is 0 before closing, then 1, 2 and 3. Only count 3 removes `sessions[S]` and frees this example's capacity.

For $r=(S,7)$, the current identity is $(S,8)$. Since $(S,7)\ne(S,8)$, $\operatorname{valid}(r)$ is false and the old append is rejected.

### Source behavior and failure boundaries

Step 8 showed how `open_route` resolves the route once and records each attempt. `cleanup_session` closes `session.opened` in reverse. This order closes downstream consumers before upstream producers. Pending inputs and queued outputs are cleared rather than drained.

The coordinator deletes `sessions[S]` only when cleanup has no error. If an owner does not confirm, the unconfirmed owners become unavailable and their capacity stays reserved. `close_session` also reports incomplete cleanup. These failure states are why the stage shows `capacity = reserved` until every close succeeds.

`get_session` rejects both an unknown identity and a mismatch with the current opening. Closing an unknown id is a no-op, but closing a mismatched old opening raises `stale session reference`. Output-consumer disconnect also starts session cleanup. Graph node sessions and their extra forwarding tasks are not drawn.

### Sources

Sources on <code>sglang-omni origin/main@<wbr>91d06c70<wbr>b00746c0<wbr>b2b84db1<wbr>2a318240<wbr>db360f1d</code>:

- [Unknown and stale identity checks: `sglang_omni/pipeline/sessions.py:269-275,938-951`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/sessions.py#L269-L275).
- [Fixed owner resolution and upstream opening: `sglang_omni/pipeline/sessions.py:328-389`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/sessions.py#L328-L389).
- [Output fencing, reverse close, deletion and failure reservation: `sglang_omni/pipeline/sessions.py:955-1032`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/sessions.py#L955-L1032).

### Next

The next chapter keeps `S#8` and request A. It asks when the bound `thinker:0` may dispatch A to its scheduler; dispatch still does not start prefill.
