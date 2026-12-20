## Step 1 · One live reply, three setting scopes

> **In one line:** Reply A keeps running at 0.2 while the map answers Ch. 17 Step 5: instructions for the next prompt, sampling for the next reply and profile fields for the next server run.

### On the stage

- The stage declares a new constructed session and explicitly excludes Ch. 17's `item_1` and repaired history. Only the three candidate field names cross the chapter boundary. Reply A has already started with `temperature=0.2` and internal chat-request `max_tokens=64`.
- The final map answers Ch. 17 Step 5 field by field: `instructions` reaches the next prompt; `temperature` and `max_new_tokens_per_unit` reach the next reply; server-profile fields such as `max_sessions` reach the next server run after restart.
- A session is this live conversation. A scope is the time when a setting takes effect. The first scope is the next prompt, the second is the next reply and the third is the next server run.
- The update asks for new instructions and `temperature=0.8`. The map does not apply it to reply A after A has started. Saved means accepted; requested means the client asked for a change.
- The LLM is the AI language model. A prompt is the ordered messages it reads, and a token is a small piece of text. `instructions` are the system text in the next prompt.
- Sampling chooses tokens for a reply. Temperature controls token-choice randomness; higher values make choices more random. The public client-update field `max_new_tokens_per_unit` caps newly generated tokens. After acceptance, the internal chat request writes that cap as `max_tokens`. Step 3's public `max_new_tokens` is a different protocol field, not an alias for either name.
- The server is the program that runs these sessions and reads its launch profile when it starts. A server profile holds those launch settings, not a client update. Its constructed `max_sessions` change is 16→32.
- The final line joins all three scopes: next prompt, next reply and next server run. The cards are alternatives by setting type, not three stages in one pipeline.

### Formula

$$
\operatorname{consumer}(I)=P_{next},\qquad
\operatorname{consumer}(T,M)=R_{next},\qquad
\operatorname{consumer}(S)=N_{next}
$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $I$ | Instructions for a new prompt | `Answer in Chinese.` | Constructed update |
| $T$ | Temperature for a new reply | 0.8 | Constructed update |
| $M$ | Maximum new tokens for a new reply | 128 | Constructed update |
| $S$ | Server-profile setting | `max_sessions=32` | Constructed profile edit |
| $P_{next}$ | Next LLM prompt | Reads $I$ | Session-settings table |
| $R_{next}$ | Next reply | Reads $T,M$ | Session-settings table |
| $N_{next}$ | Next server run | Reads $S$ | Restart table |

### The numbers on the stage

$$T_A=0.2,\qquad T_U=0.8,\qquad M_A=64,\qquad M_U=128$$

$$S_{\mathrm{sessions}}:16\rightarrow32$$

Reply A's 0.2 and the requested 0.8 are different records. The map does not average them or rewrite A's starting value. The stage separates the client-update layer from the internal chat-request layer: an accepted `max_new_tokens_per_unit=64` becomes `max_tokens=64` in the chat request. Only reply B's internal request body uses `max_tokens=128`. This is a mapping after acceptance, not a claim that similarly named protocol fields are interchangeable. The profile change is an edit plus a later server run, not a third field in the same `session.update`.

### Source background · not drawn

The guide's default profile allows 16 sessions and gives `--max_sessions 32` as an override example. A real deployment still needs enough memory and service capacity for the selected count. This chapter does not test capacity or output quality.

### Next

The next step accepts the instructions and sampling update, then follows reply A, the next prompt and reply B separately.

Sources: `docs/developer_reference/full_duplex_guide.md:1685-1688,1744-1767`.

## Step 2 · Hot updates wait for their consumer

> **In one line:** The profile's sampling declaration permits the update. Reply A keeps 0.2, the next prompt reads Chinese and reply B starts at 0.8 with 128 tokens.

### On the stage

- This constructed profile defines `hot = ports.hot_settings`, with `{instructions, sampling}` declared. Those fields may change after the session opens. The capability card changes `supports_sampling_updates` from pending to true because `sampling` is declared. A profile without sampling support can reject a sampling update.
- Reply A's request is already built before the later `session.update`. It keeps `Answer in English.`, temperature 0.2 and `max_tokens=64`. When the update arrives, A's card adds `not rebuilt after the update`.
- The adapter is the actor that passes the update to the session. In phase 2, `adapter.update_at_input` receives the negotiated `candidate` and `accepted_samples`, the count of audio samples already accepted. The candidate contains the new instructions, temperature 0.8 and cap 128.
- The adapter returns before the runtime saves anything. The runtime is the record owner: it assigns `self.config = candidate` and `self.granted = granted` in phase 3. Only then does `session.updated` appear. Its `public_config` is a deep copy of the candidate with `reference_audio` and `tts_reference_audio` removed, not another name for the two internal fields.
- The next prompt changes its system line to `Answer in Chinese.` A prompt is the ordered messages the language model reads; this consumer is defined on the slide itself.
- Reply B begins as the next request with pending values. Its completed card reads the new prompt and sampling settings. The client update's `max_new_tokens_per_unit=128` becomes `max_tokens=128` in B's internal chat request body. Those are the public-update and internal-request names for this constructed cap.
- The final cards preserve the order: A's request built → adapter receiving candidate and accepted_samples → runtime saving both internal records → B reading the new settings. A and B are different replies in one constructed session. On phones, the last row also keeps `prompt: Answer in Chinese.` beside the A→adapter→runtime saved→B recap.

### Formula

$$H=\{\mathrm{instructions},\mathrm{sampling}\},\qquad C_s=(\mathrm{sampling}\in H)$$

$$A_{\mathrm{req}}=(I_0,T_0,M_0),\qquad B_{\mathrm{req}}=(I_1,T_1,M_1)$$

| Symbol | What it is | Reply A | Next prompt / reply B | Source |
|---|---|---|---|---|
| $H$ | Hot fields declared by this profile | `{instructions, sampling}` | Same declaration | `ports.hot_settings` |
| $C_s$ | Sampling-update capability, shown as `supports_sampling_updates` | true | true | `capabilities_of` |
| $I$ | System instructions | `Answer in English.` | `Answer in Chinese.` | Constructed values |
| $T$ | Temperature | 0.2 | 0.8 | Constructed values |
| $M$ | Maximum new tokens | 64 | 128 | Constructed values |

$A_{\mathrm{req}}$ is reply A's already-built request record; $B_{\mathrm{req}}$ is reply B's fresh request record. They are not two persistent snapshot objects.

### The numbers on the stage

$$\mathrm{sampling}\in H\Rightarrow C_s=true$$

| Consumer | $I$ | $T$ | $M$ |
|---|---|---:|---:|
| Reply A, already running | `Answer in English.` | 0.2 | 64 |
| Next prompt | `Answer in Chinese.` | not a prompt input | not a prompt input |
| Reply B, new reply | `Answer in Chinese.` | 0.8 | 128 |

The next-prompt row deliberately leaves sampling out: temperature and token limits belong to generation for a reply. Instructions belong to the prompt text. The update changes no numeric value inside A.

### Source background · not drawn

The session bridge sends `CONFIGURE` only for changed fields declared hot by the graph. A busy chat node can hold those settings as pending, so the acknowledgment is not a replacement barrier. The runtime builds `public_config` only after saving the internal records, then enqueues `session.updated` with a deep copy of that public record.

Reply A's `request_body()` has already serialized its English system message and read 0.2 and 64 from the old chat-node config. Nothing calls `request_body()` again for that in-flight request. A later append can apply the pending replacement before reply B's fresh `request_body()` reads 0.8 and 128. No single persistent `ReplyA` snapshot class exists; the stage names the constructed request record instead. Negotiation keeps sampling admission-fixed when the capability is false, so a later sampling change can fail as `invalid_state · session field is frozen`. This step draws the supported branch.

### Next

The next step tries two invalid updates before a valid retry. A frozen model change and a sampling field outside the profile list each reject their whole patch.

Sources: `docs/developer_reference/full_duplex_guide.md:1519,1744-1753`; `sglang_omni/serve/realtime/runtime.py:250-262,295-317`; `sglang_omni/serve/realtime/session_bridge.py:126-143,324-338,369-381`; `sglang_omni/serve/realtime/negotiation.py:19-29,33-85,268-355`; `sglang_omni/models/streaming_cascade/session.py:125-148,176-202`; `sglang_omni/models/streaming_cascade/dialog.py:395-419,1156-1196`; `sglang_omni/models/streaming_cascade/generators.py:301-367`.

## Step 3 · Two rejected patches, one valid retry

> **In one line:** Updates u1 and u2 each fail their policy gate and save nothing; u3 changes only temperature and is accepted.

### On the stage

- The saved Realtime configuration starts at deployment model `cascade-demo`, temperature 0.8 and `Answer in Chinese.` This is the accepted state after Step 2. Here `session.model` names the Realtime deployment, not the language-model checkpoint used by a work node.
- The work node separately owns `llm.model`, the model ID it writes into a chat request. Conversation history contains messages and has no `model` field. The stage keeps both the work node and its history unchanged.
- A patch is one requested set of setting changes. Events u1, u2 and u3 are three separate updates to the same OPEN session, not three outcomes of one request.
- u1 merges `other-model` and temperature 0.9 into one candidate C1. The deployment model is fixed after OPEN, so `cascade-demo ≠ other-model` rejects the whole C1 with `invalid_state`. The adapter is not called, the runtime keeps C0 and no `session.updated` is emitted. In particular, C1's temperature 0.9 is not saved on its own.
- u2 requests temperature 0.9 and `max_new_tokens=128`. The protocol includes this field, but this constructed profile's sampling list contains `temperature` and `max_new_tokens_per_unit`, not `max_new_tokens`. `unsupported` means that the field is absent from that list.
- u2 fails with `not_applicable`, parameter `session.sglang.sampling`, and the visible unsupported-field explanation. The protocol knows the public `max_new_tokens` field, but this profile rejects it. It differs from public `max_new_tokens_per_unit`, and neither public field is the internal chat-request field `max_tokens`.
- Neither rejected update changes the saved model, work node or history. Their valid-looking temperature parts stay unsaved, and the saved temperature remains 0.8 after each rejection.
- u3 first appears as a request without an acknowledgment. Its candidate inherits `cascade-demo` and changes only temperature. The next phase saves 0.9 and emits `session.updated`. The final history keeps both rejections at 0.8 and u3's acceptance at 0.9.

### Formula

$$C_1=\operatorname{merge}(C_0,\{M_{\text{model}}=M_{\text{other}},T=0.9\})$$

$$\operatorname{fixed}(C_1)\ne\operatorname{fixed}(C_0)\Rightarrow\operatorname{reject}(C_1),\quad C_{saved}=C_0$$

$$C_2=\operatorname{merge}(C_0,\{T=0.9,N=128\}),\quad N\notin P\Rightarrow\operatorname{reject}(C_2),\quad C_{saved}=C_0$$

$$C_3=\operatorname{merge}(C_0,\{T=0.9\})\Rightarrow\operatorname{accept}(C_3)$$

| Symbol | What it is | Source |
|---|---|---|
| $C_0$ | Saved configuration before u1 | Step 2's accepted state |
| $C_1$ | Candidate containing model and temperature changes | Constructed update u1 |
| $C_2$ | Candidate containing temperature and `max_new_tokens` | Constructed update u2 |
| $C_3$ | Candidate containing only the temperature change | Constructed update u3 |
| $\operatorname{fixed}$ | Fields that may not change after OPEN | `admission_fields` |
| $N$ | The requested `max_new_tokens` field | Constructed update u2 |
| $P$ | Profile sampling list: `temperature`, `max_new_tokens_per_unit` | Constructed `ports.sampling_parameters` |
| $C_{saved}$ | Configuration retained after rejection | Runtime assignment order |

### The numbers on the stage

| Event | Saved model | Saved temperature | Saved instructions |
|---|---|---:|---|
| Before u1 | `cascade-demo` | 0.8 | `Answer in Chinese.` |
| u1 rejected | `cascade-demo` | 0.8 | `Answer in Chinese.` |
| u2 rejected | `cascade-demo` | 0.8 | `Answer in Chinese.` |
| u3 accepted | `cascade-demo` | 0.9 | `Answer in Chinese.` |

The 0.8→0.9 change happens only in u3. No intermediate saved state contains `other-model`, `max_new_tokens=128`, or the 0.9 from either rejected update.

### Source background · not drawn

The protocol includes `max_new_tokens` as a valid field, so u2 passes field validation before negotiation rejects it as unsupported. Negotiation raises `ProtocolError(code="not_applicable", message="unsupported sampling parameters: max_new_tokens", param="session.sglang.sampling")`. The adapter and runtime save do not run for either rejected update. At the wire boundary, u2 becomes a nonfatal `invalid_request_error`, not a `server_error`; no downstream server is called.

For u1, negotiation merges the patch before comparing fixed fields. Rejection happens before `grant()`, the adapter call and the runtime assignment. The runtime stores any candidate only after the adapter accepts it. Hot support and the sampling-parameter list depend on the published profile; this example does not claim that every deployment accepts the same fields.

`RealtimeSessionManager` passes the deployment's model name to `SessionRuntime`, and `grant()` writes that name into an accepted public candidate. The work node's `OpenAIChatGenerator.request_body()` instead reads its own `self.config.model`, which the stage calls `llm.model`. `SessionBridge.session_params()` forwards instructions, sampling and optional turn detection, not `model`, so these rejected updates send no `CONFIGURE` to the work node. `ChatMessage` history entries have roles, content and optional tool or image fields, but no model field. The two model names are different records, not aliases for one checkpoint.

### Next

The next step leaves the live session and changes a server-profile limit, which takes effect through a server restart.

Sources: `sglang_omni/serve/realtime/manager.py:61-76,111-117`; `sglang_omni/serve/realtime/negotiation.py:19-29,33-59,64-94,111-125,180-216,347-355`; `sglang_omni/serve/realtime/runtime.py:82-101,250-317`; `sglang_omni/serve/realtime/schema.py:134-160`; `sglang_omni/serve/realtime/session_bridge.py:116-162,369-381`; `sglang_omni/serve/realtime/types.py:41-45`; `sglang_omni/serve/realtime/protocol.py:195-200,229-230`; `sglang_omni/serve/realtime/projection.py:343-354`; `sglang_omni/models/streaming_cascade/generators.py:70-80,301-323`; `sglang_omni/models/streaming_cascade/base.py:98-108,181-205`; `docs/developer_reference/full_duplex_guide.md:1744`.

## Step 4 · Server-profile changes need a restart

> **In one line:** Editing `max_sessions` from 16 to 32 changes the next server run; the closing question asks what S could override when it was created before replies A and B.

### On the stage

- The constructed session from Steps 1–3 is named S for the handoff. Reply A is its current model output, the next prompt is model input for reply B, and reply B is its next model output. These are the same records Ch. 19 uses.
- `launch.yaml` is the file holding the server's launch settings. It represents the server profile, not fields of S's Realtime `session.update` used in Steps 2 and 3.
- The edit changes only `max_sessions` from 16 to 32. `unit_ms=200` means the server acknowledges input audio in 200 ms units. It measures audio time, not tokens, and is unrelated to `max_new_tokens_per_unit`. `max_output_lead_ms=1000` allows reply audio to be delivered up to one second ahead of real time. Both stay unchanged.
- The arrow is a server restart. The next server run reads the edited profile and allows up to 32 sessions at once. `other launch settings` summarizes fields outside this example.
- The bottom map keeps `SESSION S · REPLY A`, `NEXT PROMPT → REPLY B`, and `NEXT SERVER RUN` together. It separates the two model replies and their input from the server profile.
- The final chain is `16 → edit profile → restart → 32 sessions at once`. No quality or capacity result follows from that numeric change. The visible closing question asks what S could override when it was created before replies A and B.

### Formula

$$P_1=P_0[\mathrm{max\_sessions}:16\rightarrow32]$$

$$N_{next}=\operatorname{readProfile}(P_1)\quad\text{after restart}$$

| Symbol | What it is | Value | Source |
|---|---|---:|---|
| $P_0$ | Server profile before the edit | `max_sessions=16` | Guide default |
| $P_1$ | Edited server profile | `max_sessions=32` | Constructed edit from the guide's override example |
| $N_{next}$ | Next server run after the restart | Allows 32 sessions at once | Restart rule |

### The numbers on the stage

$$\mathrm{max\_sessions}:16\rightarrow32$$

$$\mathrm{unit\_ms}:200\rightarrow200,\qquad\mathrm{max\_output\_lead\_ms}:1000\rightarrow1000$$

Only the session limit changes. The 200 ms input unit and 1,000 ms delivery lead keep their values; the stage does not add them to the session count or treat milliseconds as a memory budget.

### Source background · not drawn

The restart list also includes `services`, the node set, `inputs`, `session_publish`, `stages`, `timeout_s` and `max_pending_output_*`. Those launch-profile fields need the next server run. In contrast, `/v1/session` accepts per-node options when it creates a session. Those options belong to that session and leave the launch profile unchanged. The same protocol also has per-node `configure` behavior, whose replacement waits until the component can be replaced and adopts conversation state. That later update path is outside this chapter's four-step Realtime `session.update` example.

### Next

Ch. 19 Step 1 replays the same S from open, before reply A, reply B, and this step's restart. Ch. 18's session updates happen in Steps 2–3. Ch. 19 answers the closing question with `params.nodes.tts.sentence_pause_ms=400`: S opens with a 400 ms pause while the launch profile stays at 200 ms, with no restart. The same A→B sequence then resumes.

Sources: `docs/developer_reference/full_duplex_guide.md:1685-1688,1755-1767`; `sglang_omni/models/streaming_cascade/session.py:150-201`.
