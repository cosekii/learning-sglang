## Step 1 · A later answer needs a cut position

> **In one line:** Interruption saves all 29 characters, and the delivery snapshot gives a later answer its first usable position.

### On the stage

- This is a new constructed ordinary cascade reply. The earlier user says `Count for me.` Reply A generates `One two three four. Five six.`, then the confirmed word `stop` interrupts it. The later user text `wait, what?` is visible but not queued.
- `item_1` names the response item and `turn=1` is its internal reply number. Step 2 uses both to route the client's report.
- A cut position is an audio time that bounds the old text prefix. `D` counts audio handed to the connection. `H` is the position the client reports played. Ch. 12 Step 1 introduced this distinction.
- The animation stops the reply, saves its full text and progress, then changes `D` from unknown to `2,300 ms`. The final card says that a future answer has a position, but no next user has started it.

### Formula

$$G=\mathrm{known}(D)\lor\mathrm{known}(H)\qquad N=|T|$$

| Symbol | What it is | Source |
|---|---|---|
| $G$ | Whether an audio-producing next reply has a usable position | `Dialog.respond_to_waiting` |
| $D$ | Audio handed to the connection for this reply | `DeliveryPacer.sent()`; the stage's snapshot |
| $H$ | Audio the client reports played | A later client truncate |
| $N$ | Characters in the full generated reply | `HISTORY_REPLY_CHAR_COUNT` |
| $T$ | Full reply text before any cut | `HISTORY_REPLY_FULL_TEXT` |

A known zero counts as known. An unknown position is different from a position of zero.

### The numbers on the stage

$$N=29\text{ characters}\qquad D=2{,}300\text{ ms}$$

| Point in the animation | $D$ | $H$ | $G$ | Next user |
|---|---|---|---|---|
| Before the delivery snapshot | unknown | unknown | false | not queued |
| After the delivery snapshot | $2{,}300$ ms | unknown | true | not queued |

The position permits a later answer when a user arrives. It does not start an answer by itself.

### Derived · not drawn

The delivery update also recuts history with $C=\min(2{,}300,H_{\text{missing}})=2{,}300$ ms. The last constructed word boundary at or before that time is 2,000 ms, so this delivered-only cut has `text_end=19`. Step 3 instead examines the later client-driven cut at `H=1,600`. This paragraph describes source behavior, not another visible stage result.

### Source background

`DeliveryPacer.sent()` measures connection handoff, so `D` is not proof that the listener played 2,300 ms. The graph snapshots the old reply's own position before purging output. A delayed report for that reply keeps this snapshot rather than borrowing a newer reply's position.

### Next

The client reports `H=1,600 ms` for `item_1`. The next step follows that report to the same internal turn.

Sources: `sglang_omni/pipeline/session_delivery.py:161-177`; `sglang_omni/pipeline/session_graph.py:383-392,583-608`; `sglang_omni/models/streaming_cascade/dialog.py:561-579,943-1002,1036-1072`; `tests/unit_test/pipeline/test_session_graph.py:2860-2889`.

## Step 2 · Route the client report by item name

> **In one line:** The public `item_1` and its `1,600 ms` playback position become an internal truncate for `turn=1`.

### On the stage

- Reply A keeps `D=2,300 ms` and starts with `H` unknown. The public request contains `item_id`, `content_index` and `audio_end_ms` together.
- `item_id` is the public response-item name. `audio_end_ms` is the client's playback end within that reply. `content_index` is required by the Realtime schema, but this cascade does not use it as the routing key.
- The bridge already has `item_turns["item_1"] = 1`, saved when it allocated the response item. The animation performs that lookup, creates `{type:"truncate", turn:1, t_ms:1600}`, then changes only reply A's `H` from unknown to `1,600 ms`.
- The internal record has no `content_index`. The final chain is `item_1 + 1,600 ms → turn 1 → H=1,600 ms`.

### Formula

$$\mathrm{item\_turns}[\mathrm{item\_id}]=\mathrm{turn}\qquad t_{\mathrm{ms}}=\mathrm{audio\_end\_ms}$$

| Symbol | What it is | Source |
|---|---|---|
| $\mathrm{item\_turns}$ | Session bridge's map from public item name to internal reply turn | `SessionBridge.start_response` |
| $\mathrm{item\_id}$ | Public response-item name | The client request; `item_1` here |
| $\mathrm{turn}$ | Internal reply number | The saved map; `1` here |
| $t_{\mathrm{ms}}$ | Playback position in the internal truncate | `SessionBridge.truncate` |
| $\mathrm{audio\_end\_ms}$ | Client-reported playback end in this reply | The client request; `1,600` here |

### The numbers on the stage

$$\mathrm{item\_turns}[\texttt{item\_1}]=1\qquad t_{\mathrm{ms}}=1{,}600\text{ ms}$$

| Field | Public request | Internal result |
|---|---|---|
| Identity | `item_id="item_1"` | `turn=1` |
| Position | `audio_end_ms=1600` | `t_ms=1600` |
| Required content field | `content_index=0` | not forwarded |
| Reply state after routing | — | `D=2,300 ms`, `H=1,600 ms` |

### Failure and version boundaries

An unknown `item_id` raises `ProtocolError("item_not_found")`. It does not fall back to the newest reply or change `H`. A known item for a reply that can no longer be truncated is ignored by Dialog without changing history.

The legacy speech pipeline has a separate `content_index == 0` rule and removes a whole assistant item. That rule and result do not describe this Session-graph cascade, which preserves a prefix.

### Next

The routed `H=1,600 ms` joins the existing `D=2,300 ms`. The next step uses both to select a forced word boundary and a text prefix.

Sources: `sglang_omni/serve/realtime/schema.py:310-314`; `sglang_omni/serve/realtime/protocol.py:267-274`; `sglang_omni/serve/realtime/runtime.py:510-516`; `sglang_omni/serve/realtime/session_bridge.py:355-364,479-491`; `sglang_omni/models/streaming_cascade/dialog.py:568-579`; `sglang_omni/serve/realtime/session.py:551-595`.
