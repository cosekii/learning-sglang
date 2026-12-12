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

## Step 3 · Cut at the last completed word end

> **In one line:** The `1,600 ms` cut selects the `1,500 ms` word end, so history keeps 13 characters and emits `reply.heard(text_end=13)`.

### On the stage

- Forced alignment is an optional worker that reports word ends for completed sentences. This constructed first sentence has four points. The unfinished second sentence has none.
- The ruler and candidate rows share one millisecond scale. The animation first computes `C=1,600`, accepts the 3, 7 and 13 character candidates, then rejects the 19 character candidate because `2,000 > 1,600`.
- The same full-text record changes at character 13. Blue marks the retained prefix, orange marks the heard fragment inside `four.` without a completed word end, and grey marks dropped text.
- `uncertain=true` means the cut position is later than the retained boundary while non-whitespace text remains. It is not a model-confidence score. The final event is `reply.heard(text_end=13)` after the client report.

### Formula

$$C=\min(\{D,H\}\cap\mathbb{K})$$
$$(b_t,b_{\mathrm{ms}})=\max(\{(p_t,p_{\mathrm{ms}}):p_{\mathrm{ms}}\le C\}\cup\{(0,0)\})$$
$$K=T[:b_t].\mathrm{rstrip}()\qquad U=(C>b_{\mathrm{ms}})\land(T[b_t:].\mathrm{strip}()\ne\varnothing)$$

| Symbol | What it is | Source |
|---|---|---|
| $C$ | Effective cut position | `Dialog.truncate` |
| $\mathbb{K}$ | Known positions; unknown fields are absent | Step 1's gate rule |
| $D,H$ | Delivered and client-heard positions | Steps 1 and 2 |
| $(b_t,b_{\mathrm{ms}})$ | Selected character end and audio end, defaulting to $(0,0)$ | `heard_prefix` |
| $(p_t,p_{\mathrm{ms}})$ | One progress boundary | Constructed forced-alignment points |
| $K$ | Kept text prefix after trimming trailing whitespace | `Dialog.truncate` |
| $U$ | Whether heard audio continues past the retained boundary into remaining text | `heard_prefix`; shown as `uncertain` |
| $T$ | Full 29-character reply | `HISTORY_REPLY_FULL_TEXT` |

The $(0,0)$ default defines the empty candidate set. It prevents `max` from being undefined when no boundary qualifies.

### The numbers on the stage

$$C=\min(2{,}300,1{,}600)=1{,}600\text{ ms}$$

| Prefix | $p_t$ | $p_{\mathrm{ms}}$ | Test against $C$ | Result |
|---|---:|---:|---|---|
| `One` | 3 | 500 | $500\le1{,}600$ | eligible |
| `One two` | 7 | 1,000 | $1{,}000\le1{,}600$ | eligible |
| `One two three` | 13 | 1,500 | $1{,}500\le1{,}600$ | selected |
| `One two three four.` | 19 | 2,000 | $2{,}000>1{,}600$ | rejected |

$$K=T[:13].\mathrm{rstrip}()=\texttt{One two three}$$
$$1{,}600-1{,}500=100\text{ ms into “four.”}\qquad U=\mathrm{true}$$

### Empty-input and scope checks

With no known positions, $C=0$. No positive constructed boundary qualifies, so the default gives `text_end=0` and an empty prefix. Ch. 12 Step 5 already showed the resulting empty-assistant removal and user-message join; this chapter does not stage that alternative again.

Forced mode supplies word points only for completed sentences. Transport failure, a non-200 worker response, malformed output or invalid boundaries leaves the existing sentence boundaries; it does not invent word points. Other alignment modes are outside this step.

### Next

A later client report raises `H` to `2,100 ms`. Because the full text and progress survived, the same reply can be recut instead of staying at 13 characters.

Sources: `sglang_omni/models/streaming_cascade/dialog.py:74-86,1036-1086`; `sglang_omni/models/streaming_cascade/alignment.py:98-138,479-522`; `docs/developer_reference/full_duplex_guide.md:1895-1899`; `tests/unit_test/models/test_streaming_cascade.py:3130-3147,3158-3210`.

## Step 4 · A late report recuts the same reply

> **In one line:** Raising `H` to `2,100 ms` moves the same cut from 13 to 19 characters and appends `reply.heard(text_end=19)`.

### On the stage

- The record still names `item_1` and `turn=1`. Its full text and progress survived the first cut. `D=2,300 ms` remains the upper bound.
- The animation updates `H`, recomputes `C`, moves the selected word end from `13 / 1,500` to `19 / 2,000`, then changes `text_end` and the retained prefix in place.
- The first receipt and `reply.heard(13)` stay visible. The late receipt adds `reply.heard(19)` instead of replacing the old event.
- The late cut retains the completed first sentence. It is `100 ms` into the unfinished word `Five`, which still has no forced word end. Blue, orange and grey keep the same meanings as Step 3.
- `ended_response=item_1` means the bridge can still publish this old reply's heard updates. A new turn will close that publication slot without deleting history.

### Formula

Reuse Step 3's cut rule with the latest matching client position:

$$C_{\mathrm{late}}=\min(D,H_{\mathrm{late}})\qquad \Delta=b_{t,\mathrm{late}}-b_{t,\mathrm{initial}}$$

| Symbol | What it is | Source |
|---|---|---|
| $C_{\mathrm{late}}$ | Effective cut after the late report | `Dialog.truncate` |
| $H_{\mathrm{late}}$ | Later client playback position | The second constructed truncate |
| $D$ | Unchanged delivery snapshot | Step 1 |
| $\Delta$ | Characters restored by the recut | The two visible cuts |
| $b_{t,\mathrm{late}},b_{t,\mathrm{initial}}$ | Late and initial character ends | `HISTORY_LATE_CUT`, `HISTORY_INITIAL_CUT` |

### The numbers on the stage

| Record | Initial report | Late report |
|---|---:|---:|
| $H$ | 1,600 ms | 2,100 ms |
| $C=\min(2{,}300,H)$ | 1,600 ms | 2,100 ms |
| Selected boundary | 1,500 ms | 2,000 ms |
| `text_end` | 13 | 19 |
| Kept text | `One two three` | `One two three four.` |
| Event added after client `H` | `reply.heard(13)` | `reply.heard(19)` |

$$\Delta=19-13=6\text{ characters}$$

The six characters are `" four."`, including the leading space. The late uncertainty calculation is $2{,}100-2{,}000=100$ ms into unfinished `Five`; the unfinished suffix contributes no forced points.

### Derived · not drawn

A larger client position cannot pass the delivery snapshot. For a boundary probe with $H=9{,}999$ ms, $C=\min(2{,}300,9{,}999)=2{,}300$ ms. This is a rule check, not another scene. The pinned tests also move from `H=1,200` to `H=2,900` with `D=2,300`, growing a prefix from 8 to 20 characters. Cascade repair is not backward-only.

Progress arriving after interruption or after a client truncate also recuts the ended reply. Dialog always checks the matching turn. Client-visible publication is a separate bridge decision: `reply.heard` continues only while the response occupies `ended_response`. A later turn clears that slot.

### Next

The late recut finishes before the next user arrives in this constructed order. The next step starts that turn and builds the LLM prompt from the latest 19-character history.

Sources: `sglang_omni/models/streaming_cascade/dialog.py:462-480,568-579,943-969,1036-1086`; `sglang_omni/serve/realtime/session_bridge.py:535-556`; `tests/unit_test/models/test_streaming_cascade.py:405-463,501-510`.
