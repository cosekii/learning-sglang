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

At admission, the coordinator calls `assign_replica_bindings`. The default policy keeps one counter per replicated process, starts at zero, increments it for each selection, and takes the remainder modulo the replica count. When a process contains several stages, that one choice is projected onto every member stage. Separate replicated processes choose separately; they do not form one global replica group.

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

The next step follows normal completion to explain why the name A cannot be reused as soon as its result is ready. Active cancellation comes after that.

## Step 2 · When a completed request's name can be reused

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

## Step 3 · An aborted request id cannot directly return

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

After abort, $A\in\mathrm{aborted}$, so $\mathrm{reject}(A)$ is true. $D\notin\mathrm{aborted}$, so this check does not reject D; the example's other admission checks also pass.

### Broadcast and cleanup in the source

`AbortMessage` carries only `request_id`, not the replica binding from Step 1. The coordinator broadcasts it to every stage over PUB/SUB, so both copies receive it. Waiting for publication does not wait for every stage to acknowledge that its work has stopped.

The coordinator then marks the request `ABORTED`, rejects its completion future with a cancellation error, and removes `requests[A]` and partial results. The awaiting caller's cleanup removes its `completion_futures[A]` result-wait record. While cancellation is running, `abort_tasks[A]` still reserves the name; that entry is removed when the task finishes. The picture omits this transient state because the stage-side abort marker continues to reject A afterward.

Each receiving stage adds A to `aborted`, calls `comm.cleanup(A)`, clears request state and replica bindings, then calls its scheduler's abort logic. A later submission named A reaches `on_submit`, which returns “use a fresh request ID.” This is the rejection in panel 3.

**Communication cleanup details · not drawn.** The communication cleanup records A in `aborted_kv_requests`. It marks an inbound copy that already started with an abort error and aborts an inbound transfer whose copy has not started. For a pending outbound transfer, it sets `cleanup_requested`. `DataReady` may already have exposed the sender's buffers, so their lease stays pinned until the receiver returns a terminal ACK. `watch_pending` then finishes the operations, removes the pending record and releases the lease. A failed terminal ACK also ends that wait. Abort does not immediately free every in-flight buffer.

### Scope and sources

Abort markers are not permanent: when the set exceeds 10,000 ids, it is trimmed to 5,000. These thresholds are implementation constants, not values derived from the example. Trimming follows set-iteration order, not id age. If A's marker is removed, this check no longer rejects A, and the marker-based old/new protection ends. The main picture covers behavior while the marker remains. TP-fanned work may finish its current collective. The picture names request-data cleanup but does not expand the physical GPU page operations; Chapter 5 covers the normal SHM/ACK path.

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

The next step gives A two terminal results. It shows where the first result waits, how the second completes the merged answer, and what abort clears.

## Step 4 · Two terminal results merge or clear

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

The next step opens a numbered session on fixed owners. It follows the reverse close and explains why an old opening number becomes stale.

## Step 5 · A session closes owners and expires its old ticket

> **In one sentence:** A session closes its fixed owners in reverse order and deletes its record after every owner confirms; a later opening makes the old ticket stale.

### What the picture shows

- A **session** lets a sequence of inputs use one fixed route. Its **owners** are the resolved stage copies that the route opens. This example uses `thinker:0`, `talker_ar:0` and `code2wav:0`, opened in that order.
- `S#7` combines session name `S` with opening number 7. The opening number distinguishes this opening from a later session that reuses the name S.
- Closing first drops queued outputs and clears pending inputs. It then closes owner 3, owner 2 and owner 1. The counter advances from 0 to 3 confirmed closes.
- After all three confirmations, `sessions[S]` is empty and the reserved capacity is free. A later `S#8` opening reserves capacity again.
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

`open_route` resolves the route once and records each owner before awaiting its open operation. `cleanup_session` closes `session.opened` in reverse. This order closes downstream consumers before upstream producers. Pending inputs and queued outputs are cleared rather than drained.

The coordinator deletes `sessions[S]` only when cleanup has no error. If an owner does not confirm, the unconfirmed owners become unavailable and their capacity stays reserved. `close_session` also reports incomplete cleanup. These failure states are why the stage shows `capacity = reserved` until every close succeeds.

`get_session` rejects both an unknown identity and a mismatch with the current opening. Closing an unknown id is a no-op, but closing a mismatched old opening raises `stale session reference`. Output-consumer disconnect also starts session cleanup. Graph node sessions and their extra forwarding tasks are not drawn.

### Sources

Sources on <code>sglang-omni origin/main@<wbr>91d06c70<wbr>b00746c0<wbr>b2b84db1<wbr>2a318240<wbr>db360f1d</code>:

- [Unknown and stale identity checks: `sglang_omni/pipeline/sessions.py:269-275,938-951`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/sessions.py#L269-L275).
- [Fixed owner resolution and upstream opening: `sglang_omni/pipeline/sessions.py:328-389`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/sessions.py#L328-L389).
- [Output fencing, reverse close, deletion and failure reservation: `sglang_omni/pipeline/sessions.py:955-1032`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/sessions.py#L955-L1032).

### Next

The next chapter asks when a bound copy may start computing and when upstream must wait.
