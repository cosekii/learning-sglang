## Step 1 · One live reply, three setting scopes

> **In one line:** Reply A keeps running at 0.2 while the map answers Ch. 17 Step 5: instructions for the next prompt, sampling for the next reply and profile fields for the next server run.

### On the stage

- The stage declares a new constructed session and explicitly excludes Ch. 17's `item_1` and repaired history. Only the three candidate field names cross the chapter boundary. Reply A has already started with `temperature=0.2` and `max_tokens=64`.
- The final map answers Ch. 17 Step 5 field by field: `instructions` reaches the next prompt; `temperature` and `max_new_tokens_per_unit` reach the next reply; server-profile fields such as `max_sessions` reach the next server run after restart.
- A session is this live conversation. A scope is the time when a setting takes effect. The first scope is the next prompt, the second is the next reply and the third is the next server run.
- The update asks for new instructions and `temperature=0.8`. The map does not apply it to reply A after A has started. Saved means accepted; requested means the client asked for a change.
- The LLM is the AI language model. A prompt is the ordered messages it reads, and a token is a small piece of text. `instructions` are the system text in the next prompt.
- Sampling chooses tokens for a reply. Temperature controls token-choice randomness; higher values make choices more random. The public `max_new_tokens_per_unit` field caps newly generated tokens.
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

Reply A's 0.2 and the requested 0.8 are different records. The map does not average them or rewrite A's starting value. Reply A's `internal max_tokens=64` is the internal form of the public `max_new_tokens_per_unit=64`; the stage labels this mapping beside the public update. Only reply B's internal request body uses `max_tokens=128`. The profile change is an edit plus a later server run, not a third field in the same `session.update`.

### Source background · not drawn

The guide's default profile allows 16 sessions and gives `--max_sessions 32` as an override example. A real deployment still needs enough memory and service capacity for the selected count. This chapter does not test capacity or output quality.

### Next

The next step accepts the instructions and sampling update, then follows reply A, the next prompt and reply B separately.

Sources: `docs/developer_reference/full_duplex_guide.md:1685-1688,1744-1767`.

## Step 2 · Hot updates wait for their consumer

> **In one line:** The profile's sampling declaration permits the update. Reply A keeps 0.2, the next prompt reads Chinese and reply B starts at 0.8 with 128 tokens.

### On the stage

- This constructed profile defines `hot = ports.hot_settings`, with `{instructions, sampling}` declared. Those fields may change after the session opens. The capability card changes from pending to `supports_sampling_updates=true` because `sampling` is declared, before the persistent record accepts the new values. A profile without sampling support can reject a sampling update.
- First `session.update` carries the request. The persistent session record then acquires the accepted values, and `session.updated` acknowledges them.
- Reply A keeps all three start values: `Answer in English.`, temperature 0.2 and `max_tokens=64`. The update does not restart work inside A.
- The next prompt changes its system line to `Answer in Chinese.` A prompt is the ordered messages the language model reads; this consumer is defined on the slide itself.
- Reply B is a new reply request carrying the new values. The public `max_new_tokens_per_unit=128` becomes `max_tokens=128` in B's internal chat request body. Those are the public and internal names for this constructed cap.
- The final chain is `hot declaration → capability=true → accepted record → B 0.8 / 128`. A and B are different replies in one constructed session. Reply A remains visible. On phones, the last row keeps `prompt: Answer in Chinese.` beside reply B and the accepted-to-B recap.

### Formula

$$H=\{\mathrm{instructions},\mathrm{sampling}\},\qquad C_s=(\mathrm{sampling}\in H)$$

$$A=(I_0,T_0,M_0),\qquad B=(I_1,T_1,M_1)$$

| Symbol | What it is | Reply A | Next prompt / reply B | Source |
|---|---|---|---|---|
| $H$ | Hot fields declared by this profile | `{instructions, sampling}` | Same declaration | `ports.hot_settings` |
| $C_s$ | Sampling-update capability, shown as `supports_sampling_updates` | true | true | `capabilities_of` |
| $I$ | System instructions | `Answer in English.` | `Answer in Chinese.` | Constructed values |
| $T$ | Temperature | 0.2 | 0.8 | Constructed values |
| $M$ | Maximum new tokens | 64 | 128 | Constructed values |

### The numbers on the stage

$$\mathrm{sampling}\in H\Rightarrow C_s=true$$

| Consumer | $I$ | $T$ | $M$ |
|---|---|---:|---:|
| Reply A, already running | `Answer in English.` | 0.2 | 64 |
| Next prompt | `Answer in Chinese.` | not a prompt input | not a prompt input |
| Reply B, new reply | `Answer in Chinese.` | 0.8 | 128 |

The next-prompt row deliberately leaves sampling out: temperature and token limits belong to generation for a reply. Instructions belong to the prompt text. The update changes no numeric value inside A.

### Source background · not drawn

The runtime waits for the adapter before saving the accepted candidate. The session bridge sends only changed fields declared hot by the graph. Negotiation keeps sampling admission-fixed when the capability is false, so a later sampling change can fail as `invalid_state · session field is frozen`. This step draws the supported branch.

### Next

The next step adds `model=other-model` to a patch. That frozen change rejects the whole patch, including its otherwise valid temperature change.

Sources: `docs/developer_reference/full_duplex_guide.md:1519,1744-1753`; `sglang_omni/serve/realtime/runtime.py:250-303`; `sglang_omni/serve/realtime/session_bridge.py:126-137,369-380`; `sglang_omni/serve/realtime/negotiation.py:33-59`; `sglang_omni/models/streaming_cascade/dialog.py:392-423`; `sglang_omni/models/streaming_cascade/generators.py:316-326`.

## Step 3 · A frozen field rejects the whole patch

> **In one line:** Patch 1 changes the model and is rejected as a whole; patch 2 changes only temperature and is accepted.

### On the stage

- The saved session starts at model `cascade-demo`, temperature 0.8 and `Answer in Chinese.` This is the accepted state after Step 2. A model is the language model this session uses.
- A patch is one requested set of setting changes. Patch 1 requests `other-model` and temperature 0.9 together. `frozen` means fixed after the session is OPEN.
- The model comparison fails: `cascade-demo ≠ other-model`. The visible error is `invalid_state · session field is frozen`.
- No `session.updated` accepts patch 1. The saved model, instructions and temperature stay unchanged, so the valid-looking temperature part is not saved either.
- Patch 2 first appears as a request without an acknowledgment. Only the next phase saves 0.9 and emits `session.updated`. The final saved record is still `cascade-demo` with the same instructions, now at 0.9.
- The final state keeps `before=0.8 → rejected=0.8 → retry=0.9` beside both outcomes: patch 1 rejected as a whole and patch 2 accepted alone.

### Formula

$$C_1=\operatorname{merge}(C_0,\{M_{\text{model}}=M_{\text{other}},T=0.9\})$$

$$\operatorname{fixed}(C_1)\ne\operatorname{fixed}(C_0)\Rightarrow\operatorname{reject}(C_1),\quad C_{saved}=C_0$$

$$C_2=\operatorname{merge}(C_0,\{T=0.9\})\Rightarrow\operatorname{accept}(C_2)$$

| Symbol | What it is | Source |
|---|---|---|
| $C_0$ | Saved configuration before patch 1 | Step 2's accepted state |
| $C_1$ | Candidate containing model and temperature changes | Constructed patch 1 |
| $C_2$ | Candidate containing only the temperature change | Constructed patch 2 |
| $\operatorname{fixed}$ | Fields that may not change after OPEN | `admission_fields` |
| $C_{saved}$ | Configuration retained after rejection | Runtime assignment order |

### The numbers on the stage

| Event | Saved model | Saved temperature | Saved instructions |
|---|---|---:|---|
| Before patch 1 | `cascade-demo` | 0.8 | `Answer in Chinese.` |
| Patch 1 rejected | `cascade-demo` | 0.8 | `Answer in Chinese.` |
| Patch 2 accepted | `cascade-demo` | 0.9 | `Answer in Chinese.` |

The 0.8→0.9 change happens only in the valid retry. There is no intermediate saved state with `other-model` or with patch 1's 0.9.

### Source background · not drawn

Negotiation merges a patch before comparing the fixed fields. The runtime stores the candidate only after the adapter accepts it. Hot support depends on the published graph; this example does not claim that every deployment accepts sampling updates.

### Next

The next step leaves the live session and changes a server-profile limit, which takes effect through a server restart.

Sources: `sglang_omni/serve/realtime/negotiation.py:15-28,33-59,69-86`; `sglang_omni/serve/realtime/runtime.py:250-303`; `docs/developer_reference/full_duplex_guide.md:1744`.

## Step 4 · Server-profile changes need a restart

> **In one line:** Editing `max_sessions` from 16 to 32 changes the next server run; the closing question asks what S can override when S is created without a restart.

### On the stage

- The constructed session from Steps 1–3 is named S for the handoff. `launch.yaml` is the file holding the server's launch settings. It represents the server profile, not fields of S's Realtime `session.update` used in Steps 2 and 3.
- The edit changes only `max_sessions` from 16 to 32. `unit_ms=200` means the server acknowledges input audio in 200 ms units. `max_output_lead_ms=1000` allows reply audio to be delivered up to one second ahead of real time. Both stay unchanged.
- The arrow is a server restart. The next server run reads the edited profile and allows up to 32 sessions at once.
- `other launch settings` summarizes fields outside this example. Their schemas stay in source background.
- The closing row repeats the setting map: instructions for the next prompt, sampling for the next reply and profile limits for the next server run.
- The final chain is `16 → edit profile → restart → 32 sessions at once`. No quality or capacity result follows from that numeric change. The visible closing question asks what S can override when S is created without a restart.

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

Ch. 19 Step 1 returns to S's creation, before this step's restart. Ch. 18's session updates happen in Steps 2–3. Ch. 19 answers the closing question with `params.nodes.tts.sentence_pause_ms=400`: S opens with a 400 ms pause while the launch profile stays at 200 ms, with no restart.

Sources: `docs/developer_reference/full_duplex_guide.md:1685-1688,1755-1767`; `sglang_omni/models/streaming_cascade/session.py:150-201`.
