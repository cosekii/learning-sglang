## Step 1 · A false barge-in can discard a reply

> **In one line:** A cough interrupts reply A, and empty ASR text does not bring its remaining audio back.

### On the stage

- This is a new constructed example. Reply A has three audio chunks: A1, A2 and A3. It does not reuse Chapter 12's reply or timestamps.
- VAD detects speech starts, and ASR turns sound into text. The blue A1 chunk is playing; A2 and A3 wait in queue.
- `speech.started` carries the cough. Reply A receives `INTERRUPT`. The cancellation request reaches the matching LLM/TTS work first; then A2 and A3 turn orange as output that will not be heard, and A1 finishes as heard. Each change gets its own animation phase.
- ASR finishes with empty text. This finished ASR answer is the final transcript. Nothing in the visible path restarts reply A. Ch. 12 Step 3 explains why the fence cannot recall audio already delivered to the client.

### Formula

$$M=C-H$$

| Symbol | What it is | Source |
|---|---|---|
| $M$ | Chunks the listener never hears | This step |
| $C$ | Total chunks in constructed reply A | `BARGE_IN_REPLY_CHUNK_COUNT` |
| $H$ | Chunks heard before the interrupt | `BARGE_IN_HEARD_CHUNK_COUNT` |

### The numbers on the stage

$$M=3-1=2\text{ chunks}$$

The number three is a teaching choice, not a protocol chunk size. The source supports the state transition; it does not report how often this loss occurs.

### Next

The next step enables tentative recovery for the same kind of start. It holds the undelivered chunks instead of discarding them immediately.

Sources: `sglang_omni/models/streaming_cascade/dialog.py:485-507,545-560,1114-1115`; `tests/unit_test/models/test_streaming_cascade.py:161-178`; `docs/developer_reference/full_duplex_guide.md:297-305`.

## Step 2 · Admission chooses recovery or ordinary interruption

> **In one line:** Reply A can wait for whole-segment recognition; a streaming recognizer keeps the old interrupt path.

### On the stage

- Runs S and U are two independent constructed sessions, not two fates of one live session. Run S is the pinned admission case `enabled`; Run U is `replacement-recognizer`. Each has its own request R and its own reply A, called turn 1 in this comparison. Run U replaces the whole `nodes.asr` option mapping with `kind = streaming_transcription` and that kind's required `base_url` and `model`. The replacement **kind** is the field that breaks the recovery contract. Phones keep the session mapping and turn identity beside the runs.
- **Effective components** are the named nodes after applying the session-open parameters. The recovery contract requires a Dialog reply owner, an `openai_transcription` source, and exactly one conversation-transcript producer equal to that source. **Policy** is the per-graph record that groups speech starts, tracks one reply turn, and chooses yield, resume or interrupt. `yield_output` pauses sound, not model work.
- Both runs enable `tentative_barge_in` and use automatic turn detection. Run S keeps `nodes.asr.kind = openai_transcription`, which returns one final after a whole speech segment. Run U's replacement component emits partial results and a completed final. The contract rejects the replacement kind; the reason is not an absence of finals.
- The check cards use animation-phase numbers, explaining the visible `3 → 7` jump. Phases 4–6 show Run S's admitted sources and policy, its `yield_output`, and its held chunks. The policy binds S1 to active reply turn 1, and the graph holds that exact turn's paced presentation. A1 finishes as heard, A2 and A3 become held, and model work stays running.
- Run U has no recovery metadata, sources or policy. Its Dialog therefore has `tentative_barge_in = false`, so the ordinary `SPEECH_STARTED` branch calls `interrupt_reply`. The old path fences A2 and A3 and requests cancellation of the old model work. A1 finishes as heard.
- Blue marks playing or heard audio, orange marks held audio, and red marks stopped audio. The final frame keeps both independent runs visible. Phones place A2 and A3 on one shared line because their states match.

### Formula

$$E=O\land A\land G\qquad N=C-P$$

| Symbol | What it is | Source |
|---|---|---|
| $E$ | Whether admission creates a recovery policy | `SessionGraphRunner.open_graph` |
| $O$ | Whether the internal `tentative_barge_in` option is on | This step; true in both runs |
| $A$ | Whether automatic turn detection is present, meaning `turn_detection ≠ None` | This step; true in both runs |
| $G$ | Whether the graph and effective components meet the recovery contract | This step; true for Run S and false for Run U |
| $N$ | Reply chunks still undelivered when the speech start arrives | This step |
| $C$ | Total chunks in constructed reply A | `BARGE_IN_REPLY_CHUNK_COUNT` |
| $P$ | Chunks already playing or heard at the speech start | `BARGE_IN_HEARD_CHUNK_COUNT` |

### The numbers on the stage

Both runs repeat the constructed labels reply A, turn 1 and speech ID S1 in separate sessions. Run S's `nodes.asr.kind` is `openai_transcription`; Run U's is `streaming_transcription`. That replacement makes $G$ false for Run U.

| Run and session | $O$ | $A$ | $G$ | $E$ and stored state | $N=3-1$ | Command and work |
|---|---|---|---|---|---|---|
| S · `enabled` | true | true | true | true; sources `{VAD, ASR}`, policy created | 2 held | `yield_output`; work runs |
| U · `replacement-recognizer` | true | true | false | false; sources `None`, policy `None` | 2 not heard | `INTERRUPT`; cancel requested |

`yield_output` pauses delivery, not model work. Ordinary `INTERRUPT` fences the remaining presentation and requests cancellation through the old path. Missing recovery support is not an error.

### Source background

The stage shows the predicates that distinguish these two inputs, not every resolver predicate. `supports_tentative_barge_in_contract` rejects Run U because its effective recognizer kind is not `openai_transcription`. Admission stores a `TentativeBargeInContext` with `reply_owner = "dialog"` and `transcript_source = "asr"`. That admission record is not the runtime reply state followed in Step 3. The pinned test compares `enabled` with `replacement-recognizer`; it does not run the stage's audio-chunk sequence.

The remaining checks are **not expanded on the stage**. Every required boundary and transcript route must use `overflow = "block"`. The resolver also rejects diverted recovery events, unsupported published formats and plugin streams. A fused turn-detection node additionally needs a `SESSION_CONTROL_INTERNAL` route and no `SEGMENTATION_MODE` control target (`config.py:262-272,908-971`).

`open_graph` also disables recovery when the option is off or `turn_detection` is `None`. It creates `TentativeBargeInPolicy` only when sources survive those checks. Without that metadata, `ComponentSession` sets Dialog's `tentative_barge_in` flag to false and Dialog uses its ordinary `interrupt_reply` branch. The pinned unit test covers default-off, manual input, an unsupported graph, an enabled graph, and Run U's replacement streaming recognizer.

### Next

Step 3 follows supported Run S. Two successful empty finals complete its input group and release the same two held chunks.

Sources: `sglang_omni/client/client.py:126-147`; `sglang_omni/proto/session.py:79-110`; `sglang_omni/pipeline/session_graph.py:138-167,176-204,256-305,610-680`; `sglang_omni/pipeline/tentative_barge_in.py:43-72,188-206`; `sglang_omni/models/streaming_cascade/config.py:262-272,557-570,883-994`; `sglang_omni/models/streaming_cascade/session.py:45-60,248-257`; `sglang_omni/models/streaming_cascade/dialog.py:545-560`; `tests/unit_test/pipeline/test_session_graph.py:1526-1626`; `docs/developer_reference/full_duplex_guide.md` §Recovering false barge-ins.

## Step 3 · An empty completed group resumes the reply

> **In one line:** Reply A stays held until S1 and S2 both finish empty, then `resume_output` releases the same reply.

### On the stage

- Step 2's supported Run S stays in session `enabled` with its own request R. Reply A is `active_reply_turn = 1` with `active_reply_origin_group_id = None`. **Reply context** is the stage's plain label for those two runtime fields, not a source class and not Step 2's `TentativeBargeInContext`. Phones shorten the fields to turn 1 and origin `None`. S1 is the cough already held in Step 2, S2 is a later speech start, and `final` means ASR's finished result. A1 starts heard, A2 and A3 start held, and the desktop `waiting for final` set starts as `{S1}`.
- S2 starts while S1 still waits for a final. The set becomes `{S1, S2}`, showing the coordinator grouping the later start with unresolved S1. The phone event card shows the same join.
- S1 finishes with empty text. The set becomes `{S2}`, so the group is incomplete and A2/A3 stay held.
- S2 also finishes empty. The set becomes empty and `resume_output[turn 1]` releases reply A. A2 plays first and A3 follows. The final frame shows A2 heard and A3 playing. The LLM/TTS work record stays running.
- No words become a new user message. This constructed path has no newer confirmed input.

### Formula

$$R=(P=\varnothing)\land(E=0)$$

| Symbol | What it is | Source |
|---|---|---|
| $R$ | Whether this constructed example may resume reply A | `TentativeBargeInPolicy.transcript_final` |
| $P$ | Speech IDs still waiting for a successful final | The pending set on the stage |
| $E$ | Number of nonempty finals in this input group | This step; both final texts are empty |

The policy also requires the same `active_reply_turn`, plus no newer confirmed input. `active_reply_origin_group_id` helps `bind_reply` decide whether the reply predates the speech group; resume does not compare it for equality. A newer confirmed input is a later group that contains a nonempty final. S2 is only a newer start, and both finals here are empty, so this constructed example has no newer confirmed input.

### The numbers on the stage

| Point in the animation | $P$ | $E$ | $R$ |
|---|---|---|---|
| Before S2 starts | `{S1}` | $0$ | false |
| After S2 joins the group | `{S1, S2}` | $0$ | false |
| After S1 finishes empty | `{S2}` | $0$ | false |
| After S2 finishes empty | $\varnothing$ | $0$ | true |

### Source background

**Separate pinned test · not drawn.** A final whose IDs were all consumed already produces no new accepted output. Any final with unresolved IDs must match the exact next prefix of the sorted pending set. With pending `{1,2,3}`, final `[1,2]` leaves `{3}`. Replaying `[1,2]` is ignored and still leaves `{3}`; final `[3]` then completes the group and resumes turn 1. Against a later `{4,5}` group, mixed stale `[3,4]` and non-prefix `[5]` raise errors instead of consuming an unaccepted suffix (`tests/unit_test/pipeline/test_session_graph.py:1723-1769`).

The coordinator emits `resume_output` for the same reply turn after the group's pending set becomes empty. This is the code name for the stage's "reply A plays again" event. The graph supplies `active_reply_turn` and `active_reply_origin_group_id` to the policy, keeping this runtime reply state distinct from Step 2's admission context.

Dialog is the component that turns final transcripts into model conversation. It joins only nonempty final text. Here the combined text is empty, so `handle_automatic_final` does not call `queue_input` and creates no new user turn.

### Next

The next step gives S1 the nonempty final “stop”. It fences the held reply before S2 finishes, then lets Dialog cancel the old work. Step 5 covers ASR failure.

Sources: `sglang_omni/pipeline/tentative_barge_in.py:39-149`; `sglang_omni/pipeline/session_graph.py:138-167,205-230,299-319`; `sglang_omni/models/streaming_cascade/dialog.py:583-644`; `tests/unit_test/pipeline/test_session_graph.py:1697-1777`; `docs/developer_reference/full_duplex_guide.md:303-305`.

## Step 4 · Nonempty words fence the reply before the group completes

> **In one line:** S1's nonempty “stop” discards reply A's held audio before S2 finishes, then Dialog cancels the old model work.

### On the stage

- The constructed inputs are S1 final `“stop”` and S2 final `“”`. Reply A starts held with `{S1, S2}` waiting for finals.
- S1's nonempty final discards A2 and A3 immediately. The waiting set is still `{S2}`, so group completion is not required for this presentation fence.
- Dialog receives “stop” and cancels the old LLM/TTS work. S2 has no final yet, so the next user message does not appear in this phase.
- S2 finishes empty. The group completes and “stop” becomes the next user message. A2 and A3 stay not heard; they never resume.
- The footnote separates two actors. The coordinator fences presentation output, and Dialog emits the canonical interrupt that cancels model work.

### Formula

$$F=(E>0)\qquad R=(P=\varnothing)\land(E=0)$$

| Symbol | What it is | Source |
|---|---|---|
| $F$ | Whether the older reply's remaining presentation is fenced | `TentativeBargeInPolicy.transcript_final` |
| $R$ | Whether reply A may resume, using Step 3's rule | Step 3 |
| $E$ | Number of nonempty finals in this input group | This step; S1 contains “stop” |
| $P$ | Speech IDs still waiting for a successful final | The waiting set on the stage |

A nonempty final makes $F$ true even when $P$ is not empty. The two rules cannot both hold in this example.

### The numbers on the stage

| Point in the animation | $P$ | $E$ | $F$ | $R$ | Model work or user message |
|---|---|---|---|---|---|
| Before S1's final | `{S1, S2}` | $0$ | false | false | Old work runs |
| After S1 says “stop” | `{S2}` | $1$ | true | false | Presentation is fenced |
| After Dialog receives “stop” | `{S2}` | $1$ | true | false | Old work cancellation is requested; no user message yet |
| After S2 finishes empty | $\varnothing$ | $1$ | true | false | “stop” becomes the next user message |

### Source background

The policy returns `INTERRUPT` as soon as a final has nonempty text. `SessionGraphRunner` fences that exact reply's presentation before forwarding the transcript. This command does not cancel model work by itself.

Dialog's `handle_automatic_final` sees the combined nonempty text and calls `interrupt_reply`. That method emits the canonical `INTERRUPT` at `dialog.py:976`, which cancels LLM/TTS work. `handle_automatic_final` returns while the group is incomplete and calls `queue_input` only after completion, so S1's text alone does not create the user message while S2 is pending.

### Next

The next step gives S2 an ASR error instead of a final. The failed request leaves S2 unresolved, then closes the session without resuming reply A.

Sources: `sglang_omni/pipeline/tentative_barge_in.py:74-149`; `sglang_omni/pipeline/session_graph.py:205-230,256-305`; `sglang_omni/models/streaming_cascade/dialog.py:583-644,943-976`; `docs/developer_reference/full_duplex_guide.md:299-305`.

## Step 5 · ASR failure leaves no final, then closes the session

> **In one line:** S1 finishes empty, but S2's ASR request fails without a final, so the session closes and reply A never resumes.

### On the stage

- The constructed example keeps the same held reply A. S1 has a successful empty final; S2 has a constructed HTTP 500 ASR error. A1 has already reached the listener.
- S1's empty final changes the waiting set from `{S1, S2}` to `{S2}`. A2 and A3 stay held because the group is incomplete.
- S2 returns HTTP 500 before producing a final. The waiting set stays `{S2}` at the error instant. No `resume_output` or `INTERRUPT` decision occurs, and Dialog receives no S2 final.
- The component error starts session cleanup. The work record changes to session closed first, then A2 and A3 change from held to not heard one at a time, and `held_turn` changes from reply A to `None` last. This constructed breakdown gives each change its own phase; it is not a timing measurement.
- The final card records no resume, no Dialog `INTERRUPT`, no user message and a session error. `before close · waiting for final: {S2}` labels the last policy state before close, not a live group after close. The phone combines the same records on one visible line: `before close: {S2} · held_turn = reply A`, then `None`.
- The footnote limits this example. It shows no retry and no recovery timeout.

### Formula

$$P_{\mathrm{after}}=P_{\mathrm{before}}\setminus F$$

| Symbol | What it is | Source |
|---|---|---|
| $P_{\mathrm{before}}$ | Speech IDs waiting before one ASR result | The waiting set on the stage |
| $F$ | Speech IDs attached to a successful final emitted by that result | `OpenUtterance.pump` and `TentativeBargeInPolicy.transcript_final` |
| $P_{\mathrm{after}}$ | Speech IDs still waiting after that result | This step |

A successful empty final has $F=\{S1\}$ even though its text is empty. An ASR error has $F=\varnothing$ because it emits no final. Step 3's resume rule still requires $P_{\mathrm{after}}=\varnothing$.

### The numbers on the stage

| Point in the animation | $P_{\mathrm{before}}$ | $F$ | $P_{\mathrm{after}}$ | Reply decision |
|---|---|---|---|---|
| Before S1's final | `{S1, S2}` | not yet | `{S1, S2}` | Keep holding |
| S1 succeeds with empty text | `{S1, S2}` | `{S1}` | `{S2}` | Keep holding |
| S2 returns HTTP 500 | `{S2}` | $\varnothing$ | `{S2}` | No resume or interrupt decision |

Session close is not another call to `transcript_final`. It clears retained output and `held_turn` after the last row.

### Source background

`OpenAITranscriptionRecognizer` calls `response.raise_for_status()` before validating and yielding the final transcript. HTTP 500 therefore cannot attach S2 to a final. A recognizer that ends normally without any final also raises `RuntimeError`; it does not synthesize empty text.

`ComponentSession.finished` invokes the component failure handler. The scheduler emits that output error, and the session read fails. `route_graph_outputs` consumes the error, so its task callback begins graph close (`models/streaming_cascade/session.py:81-91`; `scheduling/session.py:637-645,683-688`; `pipeline/sessions.py:576-632,782-807`; `pipeline/session_graph.py:1019-1030,727-750`). Graph close stops node work, clears retained outputs, sets `held_turn=None` and removes the graph. The stage does not specify an exact client error payload. This sequence is derived across the recognizer, policy, component-failure and close paths; the pinned tests do not include one end-to-end ASR failure inside a two-ID tentative group.

### Next

This closes the recovery path. Successful empty finals can resume, nonempty finals can interrupt, and ASR failure closes the session without inventing a fallback.

Sources: `sglang_omni/models/streaming_cascade/recognizers.py:63-97,280-312`; `sglang_omni/models/streaming_cascade/session.py:81-91,208-215`; `sglang_omni/scheduling/session.py:637-645,683-688`; `sglang_omni/pipeline/sessions.py:576-632,782-807`; `sglang_omni/pipeline/tentative_barge_in.py:74-149`; `sglang_omni/pipeline/session_graph.py:205-231,727-750,1019-1030,1429-1488,1555-1594`; `sglang_omni/models/streaming_cascade/dialog.py:583-644`; `tests/unit_test/models/test_streaming_cascade.py:1730-1740`; `tests/unit_test/pipeline/test_session_graph.py:2695-2729`; `docs/developer_reference/full_duplex_guide.md:297-305`.
