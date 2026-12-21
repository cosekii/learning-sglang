## Step 1 · Do not reuse space while its reader is active

> **In one sentence:** This one-reader constructed example continues Ch. 4 Step 9's request A: its bytes stay at `thinker` until `talker_ar` finishes reading, then B may replace them.

### What the picture shows

- This constructed continuation of Ch. 4 Step 9's request A keeps its bytes at `thinker` while `talker_ar` reads them. B is the next result. One reusable storage space makes the replacement conflict visible; it is not a configured pool or a claim that the state helper transported these bytes.
- `talker_ar` is the only reader in this example; `code2wav` is not present. Step 2 deliberately adds `code2wav` as a second reader, and Step 3 shows that each target then has its own Pending/ACK chain before both operation chains can finish.
- Both panels start with A in the space, `talker_ar` reading A, and B waiting outside. The left panel then shows the unsafe order: B takes the space while A is still being read, so a reader asking for A reads B instead.
- The right panel shows the safe order in two later phases. First `talker_ar` finishes reading A while B still waits. Only then does B enter the space; the final panel does not claim that B has been read.
- Blue marks A, the first result. Orange marks B, the next result. The letter inside the space tells you which result a reader would obtain there.
- This step does not choose a data plane, CPU or GPU memory, shared memory or a network transport. The issue is simpler: new data cannot take a location while old data still uses it.

### Work through the numbers

Let $N=2$ be the number of results and $S=1$ the number of illustrative spaces. The number that cannot fit and must wait is:

$$W=N-S=2-1=1$$

| Symbol | Meaning | Source |
|---|---|---|
| $N$ | Total results in this example | The constructed results A and B |
| $S$ | Spaces available at once | The one-space teaching assumption |
| $W$ | Results waiting for space | Two results minus one space |

Both 2 and 1 belong to the teaching example. They are not a default pool size, memory budget, request limit or measured concurrency. $W=1$ does not claim that a real system always has one waiting result.

### Why waiting preserves the correct read

The reader needs more than evidence that A once existed. A must remain at its location throughout the read. If the owner reuses that location first, its contents no longer match the A that the reader requested. Making B wait postpones reuse until A's read has finished.

Two implementation questions remain. The reader must find A's location, and the owner must learn that the read has finished. The next step introduces DataRef as the handle for the result's location and metadata. A later step adds the completion acknowledgement.

### Boundaries and sources

This teaching construction does not claim that SGLang-Omni has one slot. Waiting here does not mean that the entire pipeline stops. An implementation can place B in another space or queue; this example removes that choice to expose unsafe reuse.

Chapter 18 Steps 2–8 of the first book introduced separate data and notification paths, acknowledgement after reading, and several data planes. This chapter follows the handle and lifetime records instead of repeating those routes. The source revision is `sglang-omni origin/main@0e641996a0c2`; the next step begins the exact DataRef field and call-chain references.

### Next

Step 2 explains how a DataRef lets a reader find data in another process or on another device.

## Step 2 · Each reader gets its own DataRef

> **In one sentence:** The sender builds DataRefs for `talker_ar` and `code2wav`; each reader's `object_id` names its target, with no tensor bytes or reader count.

### What the picture shows

- The left box is the sender backend. Its blue block holds payload A's tensor bytes, which are the same input for both sends. SHM means shared memory.
- The animation starts with no descriptors. It builds the upper `talker_ar` card first and the lower `code2wav` card later. Each white DataRef has `version = 1`, `transport = SHM`, `buffer = info + length` and its own `object_id`. The visible gloss says `info` locates A and `length` is its byte count.
- The stage shortens the two keys to `A→talker_ar` and `A→code2wav`. In the implementation, the full form is `request_id:payload:from_stage:to_stage`, so the destination is part of the key. These are two descriptors, not one card with a two-reader count.
- `talker_ar` uses its card first; `code2wav` uses its own card in the last phase. Each locates A, chooses SHM and uses the buffer information. `FIELDS IN USE · NOT SENT` makes this a field-use preview, not a DataReady arrival or publication. Step 3 performs the two sends in that same order.
- The figure keeps only the fields needed to find data. `kind`, `layout`, `header`, `tensors` and other fields describe the data kind, layout and tensor reconstruction.

### How the fields connect

| Field | This example | What the reader uses it for |
|---|---|---|
| `version` | 1 | Parse version 1 of the wire format |
| `object_id` | `A→talker_ar` or `A→code2wav` | Identify the object and this send's destination |
| `transport` | SHM | Select the SHM relay |
| `buffer.info` | Backend-returned information | Locate data in the backend |
| `buffer.length` | Byte length | Allocate enough receive space |

`BackendRef` obtains `length` from the relay operation's `op.metadata["transfer_info"]["size"]`. It is a byte count reported by the backend, not a tensor count or an invented capacity for this example.

### What DataRef does not contain

DataRef has no reader count, reference count or ACK state. It is a serializable descriptor, not a smart pointer that tracks every reader. The sender creates a separate lifetime record during each publication, which the next step introduces.

Fan-out calls the send path once per target. Each target has its own DataRef and Pending/ACK lifecycle; one ACK cannot acknowledge another target's read.

### Where transport comes from

Before creating the DataRef, Router selects a path from the two stages' locations and the payload's devices. Ordinary payloads can use `LOCAL_OBJECT`, `MOONCAKE`, `CUDA_IPC` or `SHM`. Full-payload routing also scans tensor devices: CPU-only data uses SHM, while unsupported combinations fail. This example fixes the choice to SHM and does not repeat the four data planes.

`LOCAL_OBJECT` is a same-process bypass without a relay. Direct PyTorch CUDA IPC also bypasses the generic get/ACK chain. Later steps therefore cover the generic relay path.

### Source references

- `sglang_omni/comm/data_ref.py:117-133`: DataRef fields; `40-67`: `TensorMeta`; `70-99`: `BackendRef` and byte length; `135-216`: wire format, version 1 and field validation.
- `sglang_omni/comm/stage_io.py:496-534`: one DataRef per send; `521-524`: `object_id` includes `from_stage` and `to_stage`.
- `sglang_omni/comm/router.py:215-252`: ordinary payload routing; `263-299`: relay creation and the relay-free `LOCAL_OBJECT` path; `301-320`: tensor-device scan.
- <code>sglang_omni/pipeline/stage/<wbr>runtime.py:774-790</code>: direct PyTorch CUDA IPC bypass; `1939-1954`: per-target sends.

All line numbers refer to `origin/main@0e641996a0c2`.

### Next

Step 3 publishes both descriptors in that order and creates one `PendingTransfer` per target. Each record waits for its own receiver's ACK.

## Step 3 · Each target gets its own pending record and ACK

> **In one sentence:** Two sequential sends create two target-qualified `PendingTransfer` records; each ACK advances only its own target's watcher.

### What the picture shows

- Both lanes start before publication. The upper lane belongs to `talker_ar`; the lower lane belongs to `code2wav`. The stage follows the implementation's sequential target loop: phases 1–5 complete the `talker_ar` write, pending registration, DataReady notice, watcher start and `job.ready`; phases 6–10 repeat that order for `code2wav`.
- In each lane, the write returns DataRef and a live `RelayOperation`; the stage glosses “live” as `write still open` (`写入操作未完成` on the Chinese stage). The pending card then gains the same target-qualified key shown in Step 2. Only afterward does DataReady go to that target. `job.ready` means publication finished, not that the reader consumed the payload.
- Phase 11 changes only `talker_ar`'s `ack = waiting` to `ack = done ✓`. The `code2wav` record still waits. Phase 12 completes the second ACK. There is no global ACK and no shared acknowledgement count inside DataRef.
- An ACK releases that target's watcher to continue its operation-completion chain. It does not pop the pending record on this slide; Step 5 shows the SHM completion and removal order. Both ACKs are required before both target chains can finish.
- On phones, the same two lanes become compact records with the same target keys, `RelayOperation`, publication states and ACK phases. The bottom status preserves the two-target outcome on phones and desktop. The next step returns to the `talker_ar` receiver to explain how its read produced the ACK; it does not claim to replay the `code2wav` receive path.

### The call sequence for each target

1. <code>stage_io.<wbr>write_payload()</code> extracts and packs tensors, then calls the relay's put: a DataRef whose `object_id` includes this target and a live `RelayOperation`.
2. <code>publish_<wbr>data_ready()</code> registers `PendingTransfer` by that `object_id`: this send's operations, an ACK future and watcher state.
3. Send <code>DataReadyMessage(<wbr>data_ref=<wbr>data_ref.to_dict())</code> to this target.
4. Start this record's `watch_pending()` after sending the control message.
5. The worker completes this job's `ready`: the waiting `send_payload()` can return, and the runtime can continue to the next target.

SHM uses `put_chunks_async()`, while other relays use `put_async()`. Both return an asynchronous operation and receiver metadata. Finishing the put does not mean that the receiver consumed the data. Tensor extraction and packing inside `stage_io.write_payload()` are implementation detail, not drawn on this slide.

### What PendingTransfer stores

Each generic record holds its own `ops`, `ack` future and watcher task. It can also hold an optional KV lease and terminal-state flags, which are not drawn. The sender's per-target record owns the ACK state; DataRef does not.

`ack_transfer()` looks up `ack.object_id`, so one target's ACK cannot complete another target's future. The two sends share input A, not an ACK or a pending record. After both ACKs, both watcher chains may finish; the figure does not invent one global resource-release event.

### Source references

- <code>sglang_omni/pipeline/stage/<wbr>runtime.py:1939-1954</code>: sequential per-target sends.
- `sglang_omni/comm/stage_io.py:496-534`: payload write and returned operation; `521-524`: target-qualified `object_id`.
- `sglang_omni/relay/base.py:91-153`: relay put/get interface and asynchronous operation contract.
- `sglang_omni/comm/engine.py:68-75`: `PendingTransfer` fields; `222-270`: `send_payload()` waiting for `ready`; `930-971`: ACK lookup by `object_id`; `1011-1061`: worker write and `job.ready`; `1125-1208`: pending registration, DataReady send and watcher start.

Line numbers refer to `origin/main@0e641996a0c2`.

### Next

Step 4 returns to the `talker_ar` receiver: it uses its DataRef to read and rebuild the payload, then sends the ACK that Step 3 matched to the `talker_ar` record.

## Step 4 · Acknowledge the read before scheduling

> **In one sentence:** For SHM, the receiver copies the bytes, closes and unlinks the shared block, joins the header with the reconstructed tensors, then sends an ACK before handing the payload to its input handler.

### What the picture shows

- The first box parses the DataRef, selects a relay from `transport`, and uses `buffer.info` to locate backend data.
- The second box allocates a `uint8` receive buffer using `buffer.length` and calls `get_async()` to create a `ShmGetOperation`. Its upper block is the source SHM block, and its lower block is the receive buffer. The receive buffer changes from empty to `copy ✓` while the source handle remains open. The next phase changes the source to `SHM A · unlinked` and closes the handle. Only then does the copied buffer return for reconstruction. These changes happen inside `wait_for_completion()`.
- The third box has two inputs. `DataRef.header` supplies the request id, request and non-tensor payload structure, shortened to `request + data structure` on stage. The copied buffer and `TensorMeta` restore the tensors. `TensorMeta` records each tensor's path, shape, dtype, device, offset and size; the stage shows shape, dtype, device and offset. `restore_tensors(header.data, tensors)` inserts those tensors into the header's data structure, producing payload A. The copied bytes alone are not the whole payload.
- The fourth box is a successful ACK with `object_id = A→talker_ar` and `success = true`. The ACK returns to the sender, while the rebuilt payload continues to the input handler and then the scheduler.
- The order is “copy → close + unlink → rebuild → ACK → input handler.” The ACK does not mean that `talker_ar` finished computing or that the whole request finished.

### The SHM receive chain

1. Receive `DataReadyMessage` and deserialize DataRef: object, transport and backend descriptor.
2. `CommEngine.read_data()`: relay selection and data read.
3. `pickle.loads(data_ref.header)` unpacks the request id, request and non-tensor data before the buffer read.
4. <code>relay.get_async(<wbr>buffer.info,<wbr> dest_tensor)</code>: a receiver-side `ShmGetOperation`.
5. `await op.wait_for_completion()`: starts waiting on that operation; the copy and cleanup happen inside this wait.
6. <code>dest_view[:size].<wbr>copy_(<wbr>src_tensor[:size])</code>: bytes in the receive buffer.
7. In the same wait's `finally`, <code>existing_shm.<wbr>close()</code> then <code>existing_shm.<wbr>unlink()</code>: the receiver closes its handle and removes the shared block's name.
8. <code>read_transfer_<wbr>buffer()</code> returns the copied bytes; slices plus `TensorMeta`'s path, shape, dtype, device, offset and size restore the tensors.
9. `restore_tensors(header.data, tensors)` inserts those tensors into the header's data structure. The returned `StagePayload` uses `header.request_id` and `header.request`.
10. `DataAckMessage(object_id=A→talker_ar, success=true)`: a read receipt the sender can match.
11. The input handler receives the payload for later scheduler input.

A failed read also produces an ACK, but with `success=False` and error information. Cleanup and stage-failure reporting follow. That ACK reports a terminated, failed read, not successful consumption.

### Cleanup is not universal sender-data release

The `relay.cleanup(request_id)` call after reconstruction is a request-level backend cleanup hook. `ShmRelay.cleanup()` is a no-op: the concrete close and unlink already happened inside `ShmGetOperation.wait_for_completion()`. Router invokes the generic hook across active relays, but its name does not imply another sender-data deletion. The next step's ACK watcher and `ShmPutOperation` handle normal sender completion.

### Source references

- <code>sglang_omni/pipeline/stage/<wbr>runtime.py:794-801</code>: DataRef extraction, relay selection and `read_data()`; `802-812`: failure ACK, cleanup and failure reporting; `813-817`: successful ACK before the input handler.
- `sglang_omni/comm/stage_io.py:826-842`: receive-buffer allocation, get and wait; `505-532`: header construction; `537-568`: header decode, tensor restoration and cleanup.
- `sglang_omni/relay/shm.py:142-189`: SHM copy followed by close and unlink; `261-275`: `ShmRelay.cleanup()` is a no-op.
- `sglang_omni/proto/messages.py:235-273`: `DataAckMessage`'s `object_id`, `success` and error fields.
- `sglang_omni/comm/router.py:409-418`: request-level relay cleanup.

Line numbers refer to `origin/main@0e641996a0c2`.

### Next

Step 5 returns to the sender: match the ACK's `object_id = A→talker_ar` to the same pending key, finish the SHM put, return its write permit, then remove the lifetime record.

## Step 5 · ACK completes operations before the record disappears

> **In one sentence:** The sender completes pending's ACK future by `object_id`, finishes the SHM put, returns one write permit, then removes the record.

### What the picture shows

- The first box receives `DataAck(A→talker_ar)`. `ack_transfer()` uses the exact target-qualified key to find `pending[A→talker_ar]`; a successful ACK completes that record's ACK future.
- The first box also shows `ack_transfer()` resolving `pending.ack`, which releases `watch_pending()` to continue.
- The second box is `watch_pending()` on its normal SHM path. It calls `mark_receiver_done()`, and the status below changes from `receiver: reading` to `receiver: done ✓`. It then awaits `wait_for_completion()`. Inside that wait's `finally`, `ShmPutOperation` calls `sem.release`, and the visible count changes from one free permit to two before the await returns.
- In the third box, `pending: no key` and `pending.pop(key)` mean that only the lifetime record has been removed; `key` is the visible `A→talker_ar` from the first box. Step 4 already closed the receiver's handle and unlinked the block's name after copying; this pop does not free the copied buffer.
- The bottom line fixes the order: `sem.release` runs inside `wait_for_completion()`'s `finally`, before `pending.pop(A→talker_ar)`. Other relays keep their own resource semantics.

### The normal completion chain

1. `ack_transfer()` looks up pending by `ack.object_id` and finds this transfer's waiting record.
2. A successful ACK completes `pending.ack`, so the watcher can continue.
3. Each `op.mark_receiver_done()` tells the concrete operation that the receiver finished reading.
4. Each `op.wait_for_completion()` waits for concrete backend completion. Inside that wait's `finally`, <code>ShmPutOperation.<wbr>release_cb()</code> invokes `sem.release`, returning one SHM write permit before the await returns.
5. After the await returns, <code>pending.pop(<wbr>object_id)</code> removes the sender's lifetime record.
6. If a KV lease exists, `lease.release()` releases that additional lease.

A stale ACK whose pending record no longer exists is ignored. A failed ACK stores an exception in `pending.ack` instead of running the successful path.

### What a write permit limits

`ShmRelay` creates `sem = asyncio.Semaphore(credits)`, with constructor default `credits = 2`. Each `put_async()` or `put_chunks_async()` acquires one permit before creating a block. The source calls these permits “credits”; the stage calls them write permits. They limit in-flight SHM puts, not readers, bytes or the illustrative storage space in Step 1. The stage uses that default with one put in flight, so `2 − 1 = 1` permit is free before release and `1 + 1 = 2` permits are free afterward.

On the normal path, `ShmPutOperation.wait_for_completion()` reaches `finally`, marks the operation completed and calls `release_cb=self.sem.release`. Only after that await returns does `watch_pending()` enter its own `finally` and pop pending. Removing the record is bookkeeping, not the permit return.

### Failure and retention boundaries

The ordinary failure path calls `mark_receiver_failed()` and waits for operation completion. A KV transfer marked `retain_pending_on_failure` keeps its pending record if no receiver terminal has arrived, because the peer may still read and its resources cannot be released early.

The figure covers the normal SHM path. It does not give other backends the same close/unlink or semaphore rules, and it does not cover the failure paths above.

### Source references

- <code>sglang_omni/pipeline/stage/<wbr>runtime.py:539-557</code>: `DataAckMessage` receipt and `ack_transfer()` entry.
- `sglang_omni/comm/engine.py:930-971`: pending lookup by `object_id`, stale-ACK handling and ACK-future completion or failure; `1210-1224`: normal operation completion; `1260-1268`: pending removal and optional lease release; `1225-1259` and `1290-1313`: failure and retention paths.
- `sglang_omni/relay/base.py:91-153`: generic relay and operation interfaces.
- `sglang_omni/relay/shm.py:100-117`: operation completion invokes `release_cb`; `119-123`: `mark_receiver_done`; `193-237`: the semaphore and one acquisition per put; `239-259`: `release_cb=self.sem.release`.

Line numbers refer to `origin/main@0e641996a0c2`.

### Next

Step 6 compares a failed terminal ACK with a local KV failure that has no terminal ACK. The two cases have different resource-retention rules.

## Step 6 · A terminal answer decides whether retention is safe

> **In one sentence:** Failed terminal ACKs let SHM and marked KV release their records and resources, while a local KV failure before any terminal ACK keeps pending and its lease.

### What the picture shows

- A terminal ACK is the receiver's final answer, whether it reports success or failure. Red marks a failure. Orange marks resources retained without a terminal answer.
- The upper SHM example is a newly constructed transfer with `object_id = F→talker_ar`, not Step 5's A transfer. It has `retain=false`, one pending put, one held write permit and no ACK. `E` means the read error. The failed `DataAck(F→talker_ar)` sets `receiver_terminal=true`. The watcher then marks the receiver failed. The put's wait unlinks the block, returns the permit in `finally`, and only then does the watcher remove `pending[F→talker_ar]`.
- The permit count changes from one free to two free before `pending.pop(F→talker_ar)`. These are separate phases, so the figure does not suggest that deleting the record returns the permit.
- The lower panel compares two independent paged-KV runs with distinct IDs, `K→kv_reader` and `T→kv_reader`. Both have `retain_pending_on_failure=true` and a lease that keeps their KV resources alive. Only the failure event differs.
- In run K, a local sender error arrives before any ACK, leaving `receiver_terminal=false`. The guard evaluates `true && !false = true`. The active pending map loses `K→kv_reader`, the retained list gains it, and the lease stays held until the process exits. A local error does not prove that the reader stopped.
- In run T, `DataAck(T→kv_reader)` reports `success=false` and sets `receiver_terminal=true`. The same guard evaluates `true && !true = false`. The watcher removes `pending[T→kv_reader]` and calls `lease.release()`; the retained list stays empty.
- These are constructed independent runs. No real transfer or process failure ran.

### The three failure chains

1. The SHM receiver reports the failed read with `DataAckMessage(object_id=F→talker_ar, success=false)`. `ack_transfer()` marks the receiver terminal and completes `pending.ack` with an exception.
2. The ordinary failure branch calls `mark_receiver_failed(E)` and awaits the put. `ShmPutOperation.wait_for_completion()` catches the error, calls `unlink_if_present()`, then marks the operation complete and invokes `release_cb=self.sem.release` in `finally`.
3. After that wait returns, `watch_pending()` removes the active pending record. An optional lease would also be released here because this branch is not retained.
4. In KV run K, the failure guard is `retain_pending_on_failure && !receiver_terminal`. Both conditions hold. `retain_pending_kv_transfer()` pops the active map entry and appends the same pending object to the retained list. The `finally` block skips both the ordinary pending removal and `lease.release()`.
5. In KV run T, `ack_transfer()` sets `receiver_terminal=true` even when `success=false`, so the retention guard is false. The watcher marks the operation failed and waits for completion. Its `finally` block removes pending and releases the lease. The compact T card draws the resulting `pending.pop(T→kv_reader)` and `lease.release()`, not the operation-failed and completion calls.

The receiver-side `comm.cleanup(request_id)` and `send_failure()` calls after an SHM read failure are also outside this slide. Step 4's sources already cover that notification path; this slide follows sender resources.

### Work through the numbers

The SHM example uses the same two write permits as Step 5, with one permit held by this put:

$$F_0=C-H=2-1=1$$

$$F_1=F_0+H=1+1=2$$

The KV retention guard inside the failure handler is:

$$R=\mathrm{retain\_pending\_on\_failure}\land\neg\mathrm{receiver\_terminal}$$

Run K has no terminal ACK:

$$R_K=\mathrm{true}\land\neg\mathrm{false}=\mathrm{true}$$

Run T has a failed terminal ACK:

$$R_T=\mathrm{true}\land\neg\mathrm{true}=\mathrm{false}$$

| Symbol | Meaning | Source |
|---|---|---|
| $C$ | Total SHM write permits | The SHM relay's constructor default, 2 |
| $H$ | Permits held by this put | One in-flight put |
| $F_0$ | Free permits before completion | Derived from the visible 2 permits and 1 held |
| $F_1$ | Free permits after `sem.release` | $1+1=2$ in the permit-release phase |
| $R$ | Whether a failure retains its KV transfer | The guard in `watch_pending()` before substitution |
| $R_K$ | Whether run K retains its KV transfer | Local error and `receiver_terminal=false` on stage |
| $R_T$ | Whether run T retains its KV transfer | Failed terminal ACK and `receiver_terminal=true` on stage |

The numbers describe the three constructed runs. They are not counts from a production failure or a benchmark.

### Retention is not a retry or a cache hit

Run K's retained entry does not resume, retry or serve another request in this example. It keeps the resources pinned because the sender cannot know the receiver's terminal state from a local error alone. The source retains these failed pending KV transfers until the dying process exits. Run T has a terminal answer, so it does not enter this retained list.

### Source references

- <code>sglang_omni/pipeline/stage/<wbr>runtime.py:794-817</code>: failed SHM read sends `success=false`, then performs request cleanup and failure notification.
- `sglang_omni/comm/engine.py:930-971`: successful and failed ACKs both set `receiver_terminal=true`; a failed ACK completes the future with an exception.
- `sglang_omni/comm/engine.py:1210-1268`: normal and failed watcher branches, the retention guard, operation completion, pending removal and lease release.
- `sglang_omni/comm/engine.py:1290-1313`: active pending moves into `retained_pending_kv_transfers`; `153-154`: failed pending KV transfers stay pinned until the process exits.
- `sglang_omni/relay/shm.py:100-117`: an SHM failure unlinks the block and returns the permit in `finally`; `125-129`: `mark_receiver_failed`.

Line numbers refer to `origin/main@0e641996a0c2`.

### Next

Step 7 returns to F and K, then removes the ACK entirely. The ACK wait reaches its timeout instead of receiving a terminal answer.

## Step 7 · A missing ACK has two different cleanup outcomes

> **In one sentence:** After the default 30-second ACK wait times out, ordinary SHM cleans up, while marked KV retains pending and its lease because no terminal ACK arrived.

### On the stage

- These are independent no-ACK runs of Step 6's constructed F and K examples, with no real timer. The SHM run keeps `object_id = F→talker_ar`; the KV run keeps `object_id = K→kv_reader`. The pinned default is `ack_timeout_s = 30 s`. Each ACK wait and each operation wait receives its own timeout; 30 seconds is not a shared budget for the whole transfer.
- On phones, SHM and KV use the same panel slot one after another instead of two tall panels. The last phase keeps both outcome summaries and the SHM cleanup chain.
- In the upper SHM example, no ACK arrives. The ACK wait raises `TimeoutError`, labelled `E`, while `receiver_terminal` remains false. The watcher calls `mark_receiver_failed(E)`. The SHM wait then unlinks the block and returns one write permit in `finally`, changing the free count from one to two. Only afterward does the watcher remove `pending[F→talker_ar]`.
- In the lower KV example, `retain_pending_on_failure = true`. Its ACK wait also times out without a terminal ACK. The retention guard therefore keeps the record: the active pending map loses `K→kv_reader`, the retained list gains `K→kv_reader`, and the lease stays held until the process exits. The retained transfer does not resume or become ready request work.
- Red marks the timeout. Orange marks the retained KV resources. A timeout is a local sender outcome, not the receiver's terminal answer.

### The numbers on the stage

The pinned fallback timeout is:

$$T=30\,\mathrm{s}$$

The SHM permit counts reuse Step 5's two permits and one in-flight put:

$$F_0=2-1=1,\qquad F_1=1+1=2$$

The KV retention guard evaluates to:

$$R=\mathrm{retain\_pending\_on\_failure}\land\neg\mathrm{receiver\_terminal}=\mathrm{true}\land\neg\mathrm{false}=\mathrm{true}$$

| Symbol | Meaning | Source |
|---|---|---|
| $T$ | Timeout for one ACK or operation wait | `CommEngine`'s fallback `ack_timeout_s`, 30 seconds |
| $F_0$ | Free SHM permits before completion | Two permits minus one held by this put |
| $F_1$ | Free SHM permits after `sem.release` | $1+1=2$ in the release phase |
| $R$ | Whether this KV timeout retains pending | The guard in `watch_pending()` |

The operation wait also accepts `timeout=self.ack_timeout_s`. In the SHM example, `mark_receiver_failed(E)` has already completed that wait exceptionally, so the figure does not claim a second 30-second delay or a 60-second total.

### Why a timeout is not a terminal ACK

`asyncio.wait_for()` raises `TimeoutError` locally when its wait ends. It does not create a `DataAckMessage`, so it cannot set `receiver_terminal = true`. The ordinary failure branch marks the SHM operation failed and releases its resources. The KV retention branch instead preserves the record because a missing answer does not prove that the receiver stopped.

These outcomes follow the pinned implementation. The examples do not measure a real timeout, network failure or receiver state.

### Source references

- `sglang_omni/comm/engine.py:145-147`: the 30-second fallback `ack_timeout_s`; `1210-1268`: per-wait timeouts, ordinary failure cleanup and the retention guard; `1290-1313`: moving the record to the retained list.
- `sglang_omni/relay/shm.py:100-117`: SHM failure completion and `release_cb` in `finally`; `125-129`: `mark_receiver_failed`; `131-139`: `unlink_if_present`.

Line numbers refer to `origin/main@0e641996a0c2`.

### Next

The chapter's answer is now complete. DataRef locates data, pending tracks the read, and terminal ACKs tell the sender which cleanup is safe. The retained `K→kv_reader` transfer is still waiting, not ready work. The next chapter contrasts that wait with a separate ready Llama example: when can ready requests share one weight read, and when does batching only add delay?
