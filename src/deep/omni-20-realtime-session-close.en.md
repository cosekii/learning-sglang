## Step 1 · A close request needs results

> **In one line:** The client asks to close a session whose reply containing `partial` is unfinished, but the request gives no outcomes.

### On the stage

- This is success example on `/v1/realtime`, a new example rather than Ch. 19's `/v1/session` session S.
- A receipt is a client-visible event or WebSocket close frame that reports the close result. Ch. 12 Step 10 showed the WebSocket carrying events.
- The blue reply card is visible because the client received `response.created`. The scripted adapter's reply text is `partial`; this does not claim the client already consumed that text. The reply has no final status yet.
- The close request is `session.close` with `event_id="client_session.close"`. This id is the client's label for matching later events to this request.
- Three result groups remain unanswered: the reply's text and final status, `session.closed` or a cleanup error, and the WebSocket close message. All three groups are tracked on success and failure. Their numbers label groups, not arrival order.
- The same request changes from not sent, to sent, to received by the labelled realtime runtime. No reply, session or socket result appears early.

### The numbers on the stage

| Visible object | Count | What is known |
|---|---:|---|
| Unfinished visible replies | 1 | Text is `partial` |
| Close requests | 1 | `event_id="client_session.close"` |
| Unanswered result groups | 3 | Reply text and status, session event and WebSocket frame are unknown |

The counts describe this one public test example. They are not throughput, timing or resource measurements.

### Source background · not drawn

The public test example calls `receive_until("response.created")` before sending the close. That proves response visibility, not that the client already consumed a text delta. The protocol supplies `client_closed` as the close reason when it calls `runtime.close`. Server-generated event ids are random and deliberately absent from this diagram.

Ch. 3 Step 9 already explains reverse owner closure and capacity retention. Ch. 16 handles ASR-triggered closure, and Ch. 19 replaces one node while its session survives. None of those mechanisms is replayed here.

### Next

Step 2 follows this request into `CLOSING`. It shows which pending inputs are discarded and which cleanup waits must finish before the normal receipts appear.

Sources: `sglang_omni/serve/realtime/protocol.py:113-121,275-278`; `sglang_omni/serve/realtime/runtime.py:915-932`; `sglang_omni/serve/realtime/output_buffer.py:388-392`; `tests/unit_test/serve/test_realtime_duplex_session.py:107-113,464-482`.

## Step 2 · Cleanup holds the close results

> **In one line:** The runtime enters `CLOSING`, discards pending input, and waits for adapter and local-task cleanup before normal close results.

### On the stage

- The same success example keeps `client_session.close` and reply text `partial`. Its runtime state changes from `OPEN` to `CLOSING`, with reason `client_closed`.
- Pending input means audio or images received but not processed yet. This source-derived variation explicitly grants image input. Its constructed `pending_pcm=[input]` and `pending_frames=[image]` entries both become empty arrays. They are discarded, not processed.
- The adapter is the runtime's link to the backend session. `await adapter.close()` waits for that link to close, including closing the backend session and cancelling its output reader.
- `cleanup_timeout_s=30` is the shipped adapter wait limit. It is not a measured duration or a deadline for the whole close.
- `cancel_local_tasks` separately cancels and awaits the runtime's `pump` and `watchdog` workers. The pump handles input; the watchdog handles timeouts.
- Close-generated `response.output_text.done`, `response.done`, `session.closed`, and the WebSocket close message remain held throughout this step. An earlier text delta may already have been emitted; cleanup does not retract it. Only after both cleanup waits finish does the next step release the normal results.

### Formula

$$l_A=l_L=30\ \mathrm{s}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $l_A$ | Configured timeout for `await adapter.close()` | 30 s | `RuntimeLimits.cleanup_timeout_s` |
| $l_L$ | Configured timeout supplied to local-task cancellation | 30 s per `asyncio.wait` round | `RuntimeLimits.cleanup_timeout_s` |

These are separate wait limits. Local cleanup can make up to two cancellation rounds, and the bridge's output-reader wait is also separate. The formula does not define a 30 s total close deadline.

### The numbers on the stage

| Record | Before cleanup | After the shown waits | Meaning |
|---|---|---|---|
| `pending_pcm` | `[input]` | `[]` | Constructed pending audio discarded |
| `pending_frames` | `[image]` | `[]` | Constructed pending image discarded |
| Adapter wait limit | 30 s | Returned in this source-derived example | Configuration, not elapsed time |
| Close-generated terminal events | 0 emitted | 0 emitted in this step | Step 3 emits them after cleanup |

### Source background · not drawn

The public success example grants audio input only. This step's pending-image entry is a separate source-derived variation with image input explicitly granted on stage; without that grant, `append_image` rejects image input. The pending entries demonstrate clearing and do not claim the public fixture contained an image.

`SessionBridge.close()` marks itself closing, removes the playback-control sink, awaits `client.close_session(identity)`, and cancels its output reader in `finally`. `cancel_local_tasks` can cancel unfinished tasks twice, waiting separately each round. These waits must not be added into a claimed 30 s total.

Ch. 3 Step 9 covers reverse owner teardown and retained capacity after unconfirmed closes. This step stops at the realtime cleanup boundary and does not infer GPU or native-resource release.

### Next

Step 3 lets this cleanup succeed. It follows `partial` through the reply's text and status events, then `session.closed` and WebSocket 1000.

Sources: `sglang_omni/serve/realtime/runtime.py:444-446,922-973`; `sglang_omni/serve/realtime/session_bridge.py:618-627`; `sglang_omni/serve/realtime/task_cleanup.py:8-36`; `sglang_omni/serve/realtime/types.py:88-97,119`; `tests/unit_test/serve/test_realtime_duplex_session.py:71-75,464-482`.

## Step 3 · Success orders the close results

> **In one line:** Successful cleanup finishes the reply with `cancelled/client_closed`, returns `session.closed` with the client's id, then closes WebSocket 1000.

### On the stage

- The success example begins with cleanup done, reply text `partial`, and request id `client_session.close`. The runtime is still `CLOSING`.
- `response.output_text.done` carries exactly `text="partial"`. It is the reply's final text event, not newly generated text.
- `response.done` then gives the reply `status="cancelled"` and `reason="client_closed"`. Cancelled means the client closed an unfinished reply.
- `session.closed` follows with `client_event_id="client_session.close"`. The runtime becomes `CLOSED` after this event is queued.
- The sender drains those terminal events in the same order, then emits WebSocket close `1000/client_closed`. This text-only example has no `response.output_audio.done` event.

### Formula

$$T_{\mathrm{text}}<T_{\mathrm{response}}<T_{\mathrm{session}}<T_{\mathrm{socket}}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $T_{\mathrm{text}}$ | `response.output_text.done` | `text="partial"` | Public success test |
| $T_{\mathrm{response}}$ | `response.done` | `cancelled/client_closed` | Public success test |
| $T_{\mathrm{session}}$ | `session.closed` | `client_event_id="client_session.close"` | Public success test |
| $T_{\mathrm{socket}}$ | WebSocket close | `1000/client_closed` | Public success test |

Here $<$ means client-visible order in this example, not a duration measurement.

### The numbers on the stage

| Order | Client-visible result | Exact payload |
|---:|---|---|
| 1 | Reply text terminal | `response.output_text.done.text="partial"` |
| 2 | Reply status terminal | `response.done.status="cancelled"`; reason `client_closed` |
| 3 | Session terminal | `session.closed.client_event_id="client_session.close"` |
| 4 | Connection close | WebSocket `1000/client_closed` |

### Source background · not drawn

`finish_responses` skips invisible or already-terminal responses. For this visible text-only response it queues `TextFinished` and `ResponseFinished`, with no audio event. `enqueue_terminal(Closed)` keeps control-marked response terminals and drops queued media. The runtime becomes `CLOSED` before the sender finishes draining, so runtime state and socket closure are distinct moments.

WebSocket 1000 confirms the clean protocol close in this example. It does not measure GPU memory or prove that every external resource is gone.

### Next

Step 4 starts a separate source-derived client-close variation with `should_stall_close=true`. The adapter wait times out, local cleanup still finishes, and fatal `cleanup_timeout` plus WebSocket 1011 replace the success receipt.

Sources: `sglang_omni/serve/realtime/runtime.py:950-973`; `sglang_omni/serve/realtime/output_buffer.py:336-386,388-429`; `sglang_omni/serve/realtime/projection.py:343-360`; `sglang_omni/serve/realtime/protocol.py:113-160`; `tests/unit_test/serve/test_realtime_duplex_session.py:464-482`.

## Step 4 · A stalled cleanup replaces the success receipt

> **In one line:** A source-derived client-close variation stalls `adapter.close()`, so the wait times out and a fatal `cleanup_timeout` replaces `session.closed`.

### On the stage

- This new client-close variation does not use the success reply. Its `ScriptedAdapter` has `should_stall_close=true` and the default `reply=[]`, so no response contains `partial`.
- Stall means `adapter.close()` never returns. The fake sets `adapter.is_closed=true`, then waits on an event that never arrives. The marker does not prove that backend resources were released.
- The configured wait is `0.05 s`. `asyncio.wait_for` ends that wait with `TimeoutError`. Step 2's shipped default is 30 s. The 600× ratio compares settings, not elapsed time.
- The runtime enters `finally` and separately cancels and waits for local tasks. Only after that wait does the stage mark local cleanup done and the output queue cleared.
- The runtime queues a fatal `cleanup_timeout` instead of calling the success path. `session.closed` remains absent. The runtime becomes `CLOSED` after queueing the error.
- The sender emits `error` with `sglang.fatal=true`, `error.code="cleanup_timeout"`, `error.message=""`, and `error.event_id="client_session.close"`. WebSocket then closes with `1011/cleanup_timeout`. The client should not wait for `session.closed` on this path.

### Formula

$$\frac{30\ \mathrm{s}}{0.05\ \mathrm{s}}=600$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $30\ \mathrm{s}$ | Shipped `cleanup_timeout_s` default | 30 s | `RuntimeLimits` |
| $0.05\ \mathrm{s}$ | Public failure test's configured wait limit | 0.05 s | `CLEANUP_TIMEOUT_SECONDS` |
| $600$ | Ratio of the two configuration values | 600× | Division at left |

The ratio compares timeout settings. It does not verify the stalled-cleanup mechanism, report a speedup, measure a close, or set a deadline for the whole close.

### The numbers on the stage

| Object | Exact result on this slide | Consumer |
|---|---|---|
| Adapter | `is_closed=true`; the event wait stalls; `wait_for` raises `TimeoutError` | Runtime catches the cleanup failure |
| Local tasks and output | `finally` cancels and waits; local cleanup finishes; output queue clears | Runtime completes its independent local cleanup |
| Reply fixture | `reply=[]` | No `partial` reply is carried over from Step 3 |
| Normal session receipt | `session.closed` not emitted | Client does not receive the success receipt |
| Error event | Fatal `cleanup_timeout`; empty message; client id `client_session.close` | Client learns that cleanup failed |
| Runtime | `CLOSED` after the error is queued | Sender can finish and close the connection |
| WebSocket | `1011/cleanup_timeout` | Client sees an abnormal close, not WebSocket 1000 |

### Source background · not drawn

The public test has an immediate client-exception branch and a stalled context-timeout branch. This step derives a third teaching variation: it keeps the client `session.close`, its event id, and `reply=[]`, but sets `should_stall_close=true`. This is source-derived, not a claim that the public test ran this client-close variation. The public stalled branch instead starts with `context_exhausted` and supplies a `TurnFailure`.

The fixture still configures `close_error="release failed"`, but the stalled branch never reaches that exception. `run_close` stores the `TimeoutError` as `cleanup_error` and uses `str(cleanup_error)` for the failure message. That string is empty here, so the stage shows `message=""` rather than `release failed`.

`output_buffer.clear()` drops queued envelopes and priority controls after local cleanup. It does not retract events already sent. Because this fixture has `reply=[]`, this step does not claim final response events for the earlier `partial` reply. Queue-then-CLOSED and error-then-socket ordering come from the implementation, not new test assertions.

WebSocket 1011 reports the protocol outcome. It does not prove that GPU memory or every external resource has been released. `adapter.is_closed=true` is only the fake adapter's marker, set before its indefinite wait.

### Book recap

A successful client close ends the visible reply, emits `session.closed`, and closes WebSocket 1000. This stalled cleanup finishes the independent local wait, clears the output queue, emits fatal `cleanup_timeout`, and closes WebSocket 1011 without `session.closed`. These two receipts answer the chapter's opening question.

Sources: `sglang_omni/serve/realtime/runtime.py:78,922-973`; `sglang_omni/serve/realtime/output_buffer.py:229-232,336-386`; `sglang_omni/serve/realtime/projection.py:343-360`; `sglang_omni/serve/realtime/protocol.py:113-160`; `sglang_omni/serve/realtime/types.py:88-97`; `tests/unit_test/fixtures/realtime_fakes.py:63-77,105-112`; `tests/unit_test/serve/test_realtime_duplex_session.py:44,107-113,743-784`.
