## Step 1 · A close request needs results

> **In one line:** The client asks to close a session whose reply containing `partial` is unfinished, but the request gives no outcomes.

### On the stage

- This is success example on `/v1/realtime`, a new example rather than Ch. 19's `/v1/session` session S.
- A receipt is a client-visible event or WebSocket close frame that reports the close result. Ch. 12 Step 9 showed the WebSocket carrying events.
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
