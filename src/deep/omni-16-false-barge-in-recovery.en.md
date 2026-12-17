## Step 1 · Ordinary interruption before the final

> **In one line:** With recovery off, a speech start interrupts open reply A; a successful empty final queues an input, then produces `turn.empty` and no prompt.

### On the stage

- A constructed cough arrives on the **ordinary path with recovery off** while reply A is still open in Dialog. Its three audio chunks have explicit starting positions: A1 has already played on the device, A2 has reached the browser but waits unplayed, and A3 is still reply work on the server. These are logical teaching chunks, not protocol-sized chunks or measured timings.
- PCM means sound samples. The input map separates three routes: listener PCM reaches both VAD and ASR, VAD's start and stop events go directly to Dialog, and ASR's final goes to Dialog. VAD detects when speech starts and stops. ASR turns a whole sound segment into final text. Dialog is the reply owner, so it manages open reply A and the next conversation input. On desktop, each plain job is visible before its acronym, which appears when the event reaches that role.
- The output map follows Dialog through LLM/TTS, the pacer and server, then the device. LLM writes reply text, TTS makes sound, the pacer and server deliver it, and the device plays samples. Delivery to a connection is not acoustic playback.
- **Phase 1:** VAD emits `speech.started(t_ms)` for the constructed cough. The same PCM also goes to ASR. The event carries a timestamp, not the cough's audio.
- **Phase 2:** Dialog closes reply A and emits `interrupt[A]`. **Phase 3:** a fence drops output before delivery, so the graph and pacer drop A3 before delivering that control to LLM/TTS. **Phase 4:** Dialog requests cancellation of the matching local LLM/TTS reply tasks. This is a cancel request, not proof that the work stopped or its resources were released. The order follows the graph's fence-before-control rule; it is not a wall-clock measurement.
- **Phase 5:** in this constructed example, the reference browser stops A's playback and discards delivered A2 without playing it. A1's heard portion is preserved. This separates the playback stop from A2's unplayed drop and A3's pre-delivery fence. No new model-history commit is shown.
- **Phase 6:** `speech.stopped` closes the utterance, and ASR returns a successful empty final. **Phase 7:** Dialog first emits `turn.queued`, meaning the input waits. It then emits `turn.empty`, meaning no prompt and no model-history user message. No new LLM/TTS work starts, and this ordinary path does not resume A.
- **Phase 8:** a separate nonempty comparison gives final `“stop”` to the same role map. Dialog creates a user message and reply B, whose work goes through LLM/TTS and delivery to the device. Reply B has a different identity from old reply A; the two final texts are separate inputs, not two fates played in one session.
- Swatches label blue as played, orange as waiting, and red as dropped, stopped, or cancellation requested. A1 is blue, waiting A2/A3 and LLM/TTS work start orange, then discarded A2/A3 and LLM/TTS work with cancellation requested turn red. The final phase keeps both final-transcript branches, `interrupt[A]`, A3's fence, the cancel request, A's playback stop, A2's drop, A1's preserved heard portion and the arithmetic visible. Phones name the cough and keep compact definitions: VAD detects start/stop, ASR returns a final, Dialog owns A, LLM writes text, TTS makes sound, unsent A3 is dropped, and the empty branch has no prompt or new work. The phone also keeps `cancel requested`, `A stops` for the playback stop, A2's drop and A1's preserved heard portion. It uses a direct arrow for the desktop's pacer-and-server delivery and `queued → empty` for the two event names. A2's `delivered` card and A3's `unsent` card carry the delivery-versus-playback distinction, so the phone needs no extra bottom label. It omits the model-history user message, which is absent on desktop too.

### Formula

$$M=C-P$$

| Symbol | What it is | Source |
|---|---|---|
| $M$ | Constructed audio chunks not played | This step |
| $C$ | Audio chunks in constructed reply A | `BARGE_IN_REPLY_CHUNK_COUNT` |
| $P$ | Segments already played on the device | `BARGE_IN_HEARD_CHUNK_COUNT` |

### The numbers on the stage

$$M=3-1=2\text{ audio chunks not played}$$

| Animation phase | Object that changes | Result before the next phase |
|---|---|---|
| 1 | VAD and the utterance | `speech.started(t_ms)`; PCM continues to ASR |
| 2 | Dialog and reply A | `interrupt[A]`; A closes |
| 3 | Pacer and server output | A3 is fenced before control delivery |
| 4 | LLM/TTS reply tasks | Cancellation is requested for matching local tasks; completion is not shown |
| 5 | Browser playback and queue | A playback stops; A2 is dropped unplayed; A1's heard portion is kept |
| 6 | ASR result | `speech.stopped` closes the segment; successful final `""` |
| 7 | Dialog's next-turn state | `turn.queued → turn.empty`; no prompt, model-history user message or new reply work |
| 8 | Separate nonempty example | `“stop”` creates a user message and reply B |
| 9 | Reply A's segment count | $3-1=2$ not played; A does not resume |

### Source background

The concrete profile routes turn-detection PCM and session events to ASR and Dialog, Dialog output to LLM and TTS, and component output to the client. The VAD-node hook emits `speech.started`; raw Silero only reports detector boundaries. `OpenAITranscriptionRecognizer` waits for `speech.stopped`, `commit` or input EOS to close the utterance before it returns one whole-segment final (`examples/streaming_cascade/profiles/qwen3-asr-qwen3-tts-base-clone/launch.yaml:23-79`; `models/vad/session.py:54-59,89-114,233-243`; `audio/segmentation.py:81-109`; `models/streaming_cascade/recognizers.py:280-315`).

Dialog's ordinary `SPEECH_STARTED` branch calls `interrupt_reply` only when a reply is open. The graph fences old-turn output before control delivery, and `Replier.control` requests cancellation of the matching local task. The stage does not show cancellation completion, resource release, a remote GPU abort or a measured acoustic stop time (`models/streaming_cascade/dialog.py:545-560,943-978`; `pipeline/session_graph.py:479-581,1075-1085`; `models/streaming_cascade/base.py:296-327,340-351`).

Every ordinary final first calls `queue_input`, which emits `turn.queued`. For a nonempty final, Dialog then appends a model-history user message and starts the next reply. For a successful empty final, `respond` returns `turn.empty`; it adds no model-history user message and emits no prompt. The server may still publish a completed empty-turn response (`models/streaming_cascade/dialog.py:503-507,646-662,982-1002,1104-1115,1173-1197`; `serve/realtime/session_bridge.py:600-613`; `tests/unit_test/pipeline/test_session_graph.py:1401-1405`).

Ch. 12 Step 1 already distinguished delivery from playback. `DeliveryPacer.sent()` counts connection handoff, not samples played by the device. The reference browser separately queues samples, reports its played position and can discard unplayed samples after cancellation. The stage's A1 and A2 positions are explicit constructed inputs, not facts inferred from `delivered_ms` (`pipeline/session_delivery.py:161-177`; `playground/cascade/frontend/orb/worklet.js:45-150`; `playground/cascade/frontend/orb/reply_media_gate.js:31-49`; `playground/cascade/frontend/orb/session.js:203-214`).

### Next

Step 2 asks which effective component contracts can hold A2 and A3 until that final arrives instead of following this ordinary interrupt path.

Sources: `examples/streaming_cascade/profiles/qwen3-asr-qwen3-tts-base-clone/launch.yaml:23-79`; `sglang_omni/models/vad/session.py:54-59,89-114,233-243`; `sglang_omni/audio/segmentation.py:81-109`; `sglang_omni/models/streaming_cascade/recognizers.py:63-97,280-315`; `sglang_omni/models/streaming_cascade/dialog.py:485-507,545-560,583-662,943-1002,1104-1115,1173-1197`; `sglang_omni/models/streaming_cascade/base.py:216-225,296-327,340-351`; `sglang_omni/pipeline/session_graph.py:479-581,1060-1104,1122-1130,1201-1279,1429-1452`; `sglang_omni/pipeline/session_delivery.py:57-84,161-177`; `sglang_omni/serve/realtime/session_bridge.py:383-391,510-520,600-613`; `sglang_omni/serve/realtime/projection.py:204-221`; `playground/cascade/frontend/orb/worklet.js:45-150`; `playground/cascade/frontend/orb/reply_media_gate.js:31-49`; `tests/unit_test/models/test_streaming_cascade.py:161-178`.

## Step 2 · Admission chooses recovery or ordinary interruption

> **In one line:** Reply A can wait for whole-segment recognition; a streaming recognizer keeps the old interrupt path.

### On the stage

- Runs S and U are two independent constructed sessions, not two fates of one live session. Run S is the pinned admission case `enabled`; Run U is `replacement-recognizer`. Each has its own request R and its own reply A, called turn 1 in this comparison. Run U replaces the whole `nodes.asr` option mapping with `kind = streaming_transcription` and that kind's required `base_url` and `model`. The replacement **kind** is the field that breaks the recovery contract. Phones keep the session mapping and turn identity beside the runs.
- **Effective components** are the named nodes after applying the session-open parameters. The recovery contract requires a Dialog reply owner, an `openai_transcription` source, and exactly one conversation-transcript producer equal to that source. **Policy** is the per-graph record that uses the cough's start and final events to choose whether reply A waits, resumes or stops. It groups speech starts and tracks one reply turn. `yield_output` pauses sound, not model work.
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

- Step 2's supported Run S stays in session `enabled` with its own request R. Reply A is `active_reply_turn = 1` with `active_reply_origin_group_id = None`. **Reply context** is the stage's plain label for those two runtime fields, not a source class and not Step 2's `TentativeBargeInContext`. Here it means reply A is active and has no earlier origin speech group. Phones say `no earlier group (None)` and keep turn 1 in the example row; the desktop keeps both field names. Step 2 admitted the effective recognizer kind `openai_transcription`. The resume check reads different identities: final speech-start IDs S1 and S2 plus `active_reply_turn = 1`. S1 and S2 are not recognizer IDs. The phone shows the admitted kind with a check mark and writes `resume reads S1/S2 finals + active turn 1`; its event cards show the input group. S1 is the cough already held in Step 2, S2 is a later speech start, and `final` means ASR's finished result. A1 starts heard, A2 and A3 start held, and the desktop `waiting for final` set starts as `{S1}`.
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

The next step starts an independent failure branch from this step's initial held reply, not from its completed “stop” outcome. It changes S1 back to an empty final and gives S2 an ASR error. The failed request leaves S2 unresolved, then closes the session without resuming reply A.

Sources: `sglang_omni/pipeline/tentative_barge_in.py:74-149`; `sglang_omni/pipeline/session_graph.py:205-230,256-305`; `sglang_omni/models/streaming_cascade/dialog.py:583-644,943-976`; `docs/developer_reference/full_duplex_guide.md:299-305`.

## Step 5 · ASR failure leaves no final, then closes the session

> **In one line:** S2's ASR node closes before the graph router raises its error; graph-wide close then cancels the remaining tasks and discards reply A's held output without finishing the reply.

### On the stage

- This is an independent failure branch from Step 4's initial held reply, before its “stop” outcome. S1 returns to a successful empty final and S2 has a constructed HTTP 500 ASR error. A1 has already reached the listener; A2 and A3 start held again.
- **Phase 1:** S1's empty final changes the waiting set from `{S1, S2}` to `{S2}` and the displayed cursors from `—` to `S1`. The stage's `final cursors = S1` summarizes the policy's `latest_final_speech_id` and Dialog's `last_consumed_automatic_final_id`. Neither record advances for S2. The group is incomplete, so Dialog calls no `queue_input` and adds no user message.
- **Phase 2:** S2 returns HTTP 500 before producing a final. `ComponentSession.finished` stores the component task's error. The waiting set stays `{S2}`; no S2 final reaches the policy or Dialog, so no `resume_output` or `INTERRUPT` decision occurs.
- **Phase 3:** the failed read request is aborted and rejected. This request-level abort does not name reply A and does not send a turn-targeted `INTERRUPT`.
- **Phase 4:** the ASR node session closes first. Its component task is cancelled and awaited, then `OpenAITranscriptionRecognizer.close` awaits `client.aclose()`. The scheduler marks the node session closed, and the coordinator removes that node session.
- **Phase 5:** only after that node session has closed does the output router report its error and start graph-wide close. The stage keeps reply A unfinished and `active_reply_turn` not cleared.
- **Phase 6:** graph-wide close cancels the remaining local node and reply tasks. A2 and A3 change from held to not heard. The graph clears `held_turn`, then the runtime discards the graph while reply A is still bound. It does not mark A finished.
- The final stage records no resume, no canonical `INTERRUPT`, no user message, and no cleared `active_reply_turn`. Event 3 carries the `no turn INTERRUPT` label; the final card keeps A unfinished. `before close · waiting for final: {S2}` labels the last policy state before close, not a live group after close.
- This example constructs no late S2 final. The footnote claims only the source-supported boundary: close cancels tasks and clears queued output. It shows no retry or recovery timeout.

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

Session close is not another call to `transcript_final`. The close sequence on the stage is:

| Phase | Object that changes | Result before the next phase |
|---|---|---|
| 2 | ASR component task | `finished` stores HTTP 500; S2 has no final |
| 3 | Failed read request | The read request is aborted and rejected; reply A has no turn-targeted abort |
| 4 | ASR node session | Component task cancelled → `client.aclose()` → node session closed and removed |
| 5 | Graph router | The closed node's error starts graph-wide close; reply A is not marked finished |
| 6 | Remaining graph nodes and held output | Local tasks cancelled → A2/A3 discarded → `held_turn=None` → graph discarded |

### Source background

`OpenAITranscriptionRecognizer` calls `response.raise_for_status()` before validating and yielding the final transcript. HTTP 500 therefore cannot attach S2 to a final. This recognizer uses one whole-utterance HTTP POST, so “ASR stream close” on this slide means cancellation of the component task followed by `httpx.AsyncClient.aclose()`, not closure of a streaming transcription connection (`models/streaming_cascade/recognizers.py:280-315`).

The order of phases 4 and 5 follows two source conditions. `session_outputs` raises the stored error only after `session.is_closed` becomes true, and `cleanup_session` closes the stage owners before setting that flag (`pipeline/sessions.py:576-632,1098-1108,1117-1157`). `SessionScheduler.close_session` calls the component hook before marking its `StageSession` closed (`scheduling/session.py:595-617`). The read request's failure path schedules this cleanup (`pipeline/sessions.py:793-807,997-1017`). After that cleanup, `route_graph_outputs` raises the stored error and `graph_task.done` calls `begin_graph_close` (`pipeline/session_graph.py:727-750,1019-1030`).

**Reply and history boundary.** This path calls neither `Dialog.end_reply` nor `Dialog.interrupt_reply`. It sends no canonical `INTERRUPT`, calls no `TentativeBargeInPolicy.reply_finished`, and does not assign `active_reply_turn = None`. Graph close cancels local node and reply tasks, clears retained outputs and `held_turn`, then removes the runtime object with A still bound (`pipeline/session_graph.py:1528-1594`; `models/streaming_cascade/session.py:208-215`; `models/streaming_cascade/base.py:356-398`). S1 and S2 add no user message because the group never completes. Close performs no terminal `Dialog.messages` update and does not commit A1 as a heard prefix (`models/streaming_cascade/dialog.py:583-675,853-880,943-978`).

**Late-event boundary · not drawn.** This example has no late S2 final to isolate. Before close, the policy's replay check can ignore an already consumed final. After close, the supported boundary is task cancellation plus queue and retained-output cleanup, not an ASR-specific post-close cursor guard. The pinned tests cover replay and generic held-terminal close, not an end-to-end two-ID ASR failure or a post-close late ASR final (`tests/unit_test/pipeline/test_session_graph.py:1698-1769,2695-2729`).

### Next

This closes the recovery path. Successful empty finals can resume, nonempty finals can interrupt, and ASR failure closes the session without inventing a fallback.

Sources: `sglang_omni/models/streaming_cascade/recognizers.py:63-97,280-315`; `sglang_omni/models/streaming_cascade/session.py:75-95,208-215`; `sglang_omni/models/streaming_cascade/base.py:356-398`; `sglang_omni/scheduling/session.py:595-645`; `sglang_omni/pipeline/sessions.py:576-632,793-807,997-1017,1098-1157`; `sglang_omni/pipeline/tentative_barge_in.py:74-149`; `sglang_omni/pipeline/session_graph.py:727-750,1019-1030,1528-1594`; `sglang_omni/models/streaming_cascade/dialog.py:583-675,853-880,943-978`; `tests/unit_test/pipeline/test_session_graph.py:1698-1769,2695-2729`; `docs/developer_reference/full_duplex_guide.md:297-305`.
