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
