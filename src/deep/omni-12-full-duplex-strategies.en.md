## Step 1 · The old reply: delivered is not heard

> **In one line:** A new constructed old reply leaves 500 ms in the server queue and another 800 ms delivered but unplayed in the client.

### On the stage

- Ch. 11 Step 10 asks where delivered audio can wait. This new constructed old reply is independent of R's 4.18 seconds. Three rows share one audio scale: `MODEL → SERVER CONNECTION → PLAYER`.
- The model generated `G = 2.5 s`. The server connection took `D = 2.0 s`. The player reported `H = 1.2 s` heard.
- The orange outline marks `G − D = 500 ms` that was generated but not handed to the connection. It remains in the server queue, called the pacer here.
- The red outline marks `D − H = 800 ms` already delivered to the client but not played. It is outside the server queue.
- `max_output_lead_ms = 1,000 ms` is the pacer's delivery lead after the first sound leaves. That scheduling horizon is not the `D − H` interval.
- The closing line says the server can drop its 500 ms but cannot recall the client's 800 ms, then asks which three designs will repair this history.

### Formula

$$
Q = G - D,\qquad U = D - H
$$

| Symbol | Meaning | Value | Source |
|---|---|---:|---|
| $Q$ | Generated audio still in the server queue | 500 ms | This step |
| $G$ | Audio the model generated | 2,500 ms | Constructed example |
| $D$ | Audio handed to the client connection | 2,000 ms | Constructed example |
| $U$ | Delivered audio not yet played | 800 ms | This step |
| $H$ | Audio the client reports as played | 1,200 ms | Constructed example |

### The numbers on the stage

$$
2{,}500 - 2{,}000 = 500\ \text{ms}
$$

$$
2{,}000 - 1{,}200 = 800\ \text{ms}
$$

`DeliveryPacer` starts the reply's real-time clock when it releases the first audio. Its horizon adds `lead_ms` to the elapsed delivery time, with a default lead of 1,000 ms. This controls when output may leave the server. It does not measure the client's unplayed `D − H` interval, and delivery does not prove acoustic playback.

### Next

The next step maps the three designs that will repair their histories at these same positions.

Sources: `sglang_omni/pipeline/session_delivery.py:48-75,106-148`; `sglang_omni/proto/session.py:19-28`.

## Step 2 · Three strategies

> **In one line:** Turn-based Qwen, a streaming cascade and native MiniCPM-o are three alternative systems for the same interruption.

### On the stage

- Turn-based Qwen3-Omni uses a voice-activity detector (VAD) to detect speech in the same listener input. After 800 ms of silence, VAD ends that turn; new speech during a reply can interrupt the answer.
- The streaming cascade joins three services: ASR turns sound into text, an LLM writes reply text, and TTS turns that text into sound.
- Native MiniCPM-o 4.5 is full duplex: it keeps receiving one-second audio units while producing a reply. The model chooses whether to listen or speak each second.
- The orange card supplies the same correction to every design: “No, I meant London.”
- The cards appear one at a time so the map can introduce each alternative in turn. Each card's small input pill then changes from empty to London when that alternative receives the correction. These reveals order the explanation; they do not join the alternatives into one pipeline.

### State each design owns

| Design | Conversation state |
|---|---|
| Qwen3-Omni | Session input state, thinker history and reply audio delivery |
| Streaming cascade | ASR state, dialog messages, current LLM reply and TTS progress |
| MiniCPM-o | One native session's listen/speak units, model history and delivered units |

The 800 ms rule comes from Learning SGLang Ch. 21 Step 1; this slide names the rule but does not redraw its timeline. It ends the preceding user turn. It does not delay interruption by another 800 ms.

This is a mechanism map, not a speed ranking. The systems differ in both model and implementation.

### Next

Before any design changes its history, the Session graph removes old reply work that has not reached the delivery ledger.

Sources: <code>docs/developer_reference/<wbr>full_duplex_guide.md:391-397,1582-1591,1622-1645</code>; Learning SGLang Ch. 21 Steps 1–2.

## Step 3 · Position decides the action

> **In one line:** The Session graph routes old work through known queues and owners, so the chunk's position at interruption determines its handling.

### On the stage

- Before the output route, the streaming-cascade control route is `dialog ─INTERRUPT→ control hook → LLM + TTS`. Dialog emits the interrupt. A control hook is a stage's control-call entry; the graph's control edges call the LLM and TTS hooks, whose reply tasks cancel. This route cancels model work separately from deleting queued output.
- The output route is `client input → target inbox → append → owners → pacer → unread output → connection → player`. An append is a work request. Owners are the stage copies that run it. The pacer times output delivery, and unread output has not been taken by the connection.
- A, B and C are separate constructed cases for the old reply's chunk, not three successive events in one chunk's life. The case suffix keeps their identities distinct.
- In case A, the old chunk is still queued. The graph drops matching chunks from the target inbox, unsent appends, the pacer or unread output, so its state changes from QUEUED to DROP.
- In case B, the old chunk was already submitted and its owners are running it. Only a PREEMPTING interrupt names those submitted appends and asks every owner to ABORT them.
- In case C, old output arrives after the interrupt. The retained interrupted-turn marker is the FENCE. The chunk moves toward it and changes from APPROACHING to BLOCK before it can enter unread output or reach the player.
- The orange client correction stays. Interrupting a reply does not close the session or delete the new input.
- `reply.delivered` reports `D = 2.0 s` at the connection. The player reports `H = 1.2 s`; the 800 ms between D and H is already beyond the graph's queues and cannot be recalled.

### What the fence does not mean

The fence is not global undo. It cannot erase audio that the connection already took or sound that the listener already played. It also does not prove that every owner stopped at one timestamp. Ch. 3 Step 4 showed why abort publication and stage acknowledgement are different events.

The graph retains interrupted reply IDs so late tools cannot attach old work to a new answer. This is separate from the model-specific history repair in the next three steps.

### Next

Qwen converts the delivered and client-played positions into a cut in its reply-token history.

Sources: `sglang_omni/pipeline/session_graph.py:108-232,581-619`; `sglang_omni/pipeline/sessions.py:167-210`; `sglang_omni/pipeline/session_delivery.py:92-128`; `sglang_omni/models/streaming_cascade/dialog.py:487-495,790-826`; `sglang_omni/models/streaming_cascade/config.py:456-465,717-725`; `sglang_omni/models/streaming_cascade/session.py:248-250`; `sglang_omni/models/streaming_cascade/base.py:315-327`.

## Step 4 · Qwen cuts reply rows

> **In one line:** Qwen keeps 18 reply rows, then feeds them and the London correction to the thinker for the next answer.

### On the stage

- A row is one token position saved in thinker history.
- The generated reply has 34 rows: three text rows and 31 complete 80 ms sound rows. The 2.5-second example gives `3 + floor(2,500 ÷ 80) = 34`; those sound rows cover `31 × 80 = 2,480 ms`, leaving a 20 ms tail that is not a complete row.
- D would permit 28 rows. H moves the cut back to 18 rows.
- Blue boxes are the rows that remain in thinker history. Grey boxes are removed.
- The cut counts token positions, not words and not exact acoustic word boundaries.
- The final panel decomposes the retained history into `3 prefill rows + 15 sound rows = 18 rows`. It appends `user: “No, I meant London.”`; the thinker consumes this input to produce the next answer.
- The 800 ms delivered beyond H is not in that input. The next answer therefore cannot use audio the listener never heard.

### Formula

$$
C = P + \left\lfloor\frac{\min(D,H)}{F}\right\rfloor
$$

| Symbol | Meaning | Value | Source |
|---|---|---:|---|
| $C$ | Reply rows retained after the cut | 18 | This step |
| $C_D$ | Reply rows allowed by delivered position D | 28 | This step |
| $C_H$ | Reply rows retained after playback position H | 18 | This step |
| $P$ | Text rows consumed by talker prefill | 3 | Qwen <code>PREFILL_<wbr>TEXT_ROWS</code> |
| $D$ | Delivered audio position | 2,000 ms | Step 1 |
| $H$ | Client-reported playback position | 1,200 ms | Step 1 |
| $F$ | Duration of one codec frame | 80 ms | Qwen <code>CODEC_<wbr>FRAME_MS</code> |

### The numbers on the stage

$$
\begin{aligned}
C_D &= 3 + \left\lfloor 2{,}000 \div 80 \right\rfloor \\
&= 28
\end{aligned}
$$

$$
\begin{aligned}
C_H &= 3 + \left\lfloor 1{,}200 \div 80 \right\rfloor \\
&= 18
\end{aligned}
$$

The normal graph sends `reply.delivered` as `qwen.truncate`. A later client truncate can only move the cut further back. The final input contains `3 + 15 = 18` retained rows; Step 1 gives `D − H = 2,000 − 1,200 = 800 ms` delivered but unheard, and that interval stays out. If D is zero, Qwen does not retain an unheard answer: it carries the original utterance into the next unit and asks it again.

### Next

The thinker consumes the repaired rows and the London correction for its next answer. The next step switches to the streaming cascade, which stores text messages rather than Qwen's codec-row history and therefore needs a text-to-audio alignment rule.

Sources: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>thinker_session.py:38-42,87-89,167-223</code>; <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>session_input.py:184-205,253-260</code>; <code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_session_input.py:87-138</code>.

## Step 5 · The cascade aligns sentences

> **In one line:** Default sentence alignment retains “Paris is cold.”, then feeds it and the London correction to the LLM for the next answer.

### On the stage

- The same three constructed sentences end at 1.0, 2.0 and 2.5 seconds. The reply has no gaps, so sentence 2 spans 1.0–2.0 seconds.
- Before client H arrives, D retains sentences 1 and 2.
- After client H arrives, the smaller 1.2-second cut retains only sentence 1.
- Blue sentence cards remain in dialog history. Grey cards are removed. On a phone, one table places the D and H decisions beside the same three sentences.
- Sentence 2 loses both its 200 ms heard prefix and its 800 ms delivered-but-unheard remainder. Neither interval enters the retained assistant text.
- The final panel shows the next messages input: assistant `Paris is cold.` followed by user `No, I meant London.`. The LLM consumes those messages to produce the next answer.

### Formula

$$
\begin{aligned}
E = \max\bigl(\{0\} \cup \{e_i \mid {}& \\
& e_i \leq \min(D,H)\}\bigr)
\end{aligned}
$$

| Symbol | Meaning | Value | Source |
|---|---|---:|---|
| $E$ | Last retained sentence-ending position; 0 means no complete sentence | 1,000 ms | This step |
| $i$ | Sentence number | 1, 2, 3 | Constructed sentence list |
| $e_i$ | Audio-ending position of sentence $i$ | 1,000; 2,000; 2,500 ms | Constructed progress points |
| $D$ | Delivered position | 2,000 ms | Step 1 |
| $H$ | Client playback position | 1,200 ms | Step 1 |

### The numbers on the stage

- At D = 2,000 ms, eligible endings are 1,000 and 2,000 ms, so the dialog retains two sentences.
- At min(D,H) = 1,200 ms, only 1,000 ms qualifies, so the dialog retains sentence 1.
- The listener heard `1,200 − 1,000 = 200 ms` into sentence 2, and `D − H = 800 ms` more was delivered but unheard. Sentence mode drops the whole sentence, so neither interval enters the next input. The retained prefix is marked uncertain.

**Empty-input check · not drawn.** If `min(D,H) = 0`, or no sentence has ended by the cut, the candidate set is empty, `E = 0`, and no complete sentence remains. For missing endpoints, the minimum ranges over known positions only: H alone gives H, D alone gives D, and neither gives 0. When another message follows an assistant entry left empty by the cut, `join_around` deletes that entry and joins the adjacent user messages.

The default is `method: sentence`. `forced` adds word-ending information for completed sentences. `asr`, or `forced` with `heard_asr_url`, can transcribe the interrupted sentence prefix and retain a strict matching text prefix. ASR failure, timeout or a mismatched beginning adds no finer prefix for the interrupted sentence. Forced alignment still retains its sentence end and any word ends already reported. Those variants are not part of this stage's comparison.

### Next

The LLM consumes the retained assistant sentence and the London correction for its next answer. The next step switches to native MiniCPM-o, whose client truncate keeps complete one-second units instead of text sentences or 80 ms rows.

Sources: <code>sglang_omni/<wbr>models/<wbr>streaming_cascade/<wbr>dialog.py:66-78,857-962</code>; <code>sglang_omni/<wbr>models/<wbr>streaming_cascade/<wbr>alignment.py:98-138,219-229,389-522</code>; <code>tests/<wbr>unit_test/<wbr>models/<wbr>test_streaming_cascade.py:320-348</code>.

## Step 6 · MiniCPM-o keeps whole units

> **In one line:** MiniCPM-o retains unit 0, then feeds it and the London correction to the thinker for the next answer.

### On the stage

- `response.cancel` initially keeps delivered units 0 and 1 because D = 2.0 seconds.
- Client truncate at H = 1.2 seconds moves the cut back to unit 0.
- Unit 2 was generated but not delivered, so it is dropped.
- The listener heard 200 ms inside unit 1, and another 800 ms was delivered but unheard. This whole-unit cut drops unit 1, so neither interval enters repaired history. On a phone, one table places the D and H decisions beside the same three units.
- The final panel shows the next input: unit 0 covering 0–1.0 seconds, followed by user `No, I meant London.`. The thinker consumes that repaired history and the new input to produce the next answer.

### Formula

$$
K = \left\lfloor\frac{\min(D,H)}{V}\right\rfloor - 1
$$

| Symbol | Meaning | Value | Source |
|---|---|---:|---|
| $K$ | Zero-based index of the last retained unit | 0 | This step |
| $K_D$ | Last retained zero-based unit index at delivered position D | 1 | This step |
| $K_H$ | Last retained zero-based unit index after playback position H | 0 | This step |
| $D$ | Delivered position | 2,000 ms | Step 1 |
| $H$ | Client playback position | 1,200 ms | Step 1 |
| $V$ | Native audio-unit duration | 1,000 ms | Ch. 21 Step 2 |

### The numbers on the stage

$$
K_D = \left\lfloor 2{,}000 \div 1{,}000 \right\rfloor - 1 = 1
$$

$$
K_H = \left\lfloor 1{,}200 \div 1{,}000 \right\rfloor - 1 = 0
$$

The heard fragment inside unit 1 is `1,200 − 1,000 = 200 ms`; Step 1 gives another `D − H = 800 ms` delivered but unheard. Both stay out because unit 1 is dropped. The output converter remembers each delivered unit's reply-audio end. `played_through_unit` selects the last delivered unit whose end is at or before H. A position inside a unit rounds down. The thinker drops spoken units after the boundary, restores earlier generated history and refills later input as forced-listen units. It also holds listening until user speech arrives, so silence does not resume the cancelled answer.

### Next

The thinker consumes unit 0 and the London correction for its next answer. The next step separates the server's Unit profiler clock from client playback and interruption measurements.

Sources: `sglang_omni/models/minicpm_o/session_adapters.py:118-179,219-236,469-516,553-640`.

## Step 7 · The profiler's server clock

> **In one line:** The profiler reports 200 ms to first output, which says nothing about client playback or audible stop.

### On the stage

- The profiler is the tool that records these server timings.
- A Unit is the work done for one append through the Session stages.
- Ready means every required input is present. Admitted means the coordinator accepted the append.
- The blue interval is 150 ms from ready to admitted. The orange interval is 50 ms from admitted to first output.
- The vertical marker on desktop, or the ring on a phone, is the Unit clock. It moves from ready to admitted to first output while the two intervals grow to their measured durations. Both phone bars use one scale, so the 150 ms bar is three times the 50 ms bar.
- First output enters the coordinator output buffer. It may be text, so it is not necessarily audio.

### Formula

$$
T = A + B
$$

| Symbol | Meaning | Value | Source |
|---|---|---:|---|
| $T$ | Ready-to-first-output duration | 200 ms | This step |
| $A$ | Ready-to-admitted duration | 150 ms | Fixed profiler test |
| $B$ | Admitted-to-first-output duration | 50 ms | Fixed profiler test |
| $start\_timestamp\_ns$ | Interval-start timestamp in nanoseconds | event-dependent | Profiler event |
| $end\_timestamp\_ns$ | Interval-end timestamp in nanoseconds | event-dependent | Profiler event |

### The numbers on the stage

$$
150 + 50 = 200\ \text{ms}
$$

The implementation obtains every duration from `(end_timestamp_ns − start_timestamp_ns) ÷ 1,000,000`. It computes A and B within one Unit before aggregating across Units. Missing endpoints produce null, not a zero-duration measurement.

### Measurement boundary

This clock explains server admission and output production. It has no endpoint for the client's first audible chunk or the last old-audio sample. Stage service time also includes observed execution boundaries; it is not pure GPU-compute time.

### Next

The next step applies that listener-side evaluation to four recordings and derives their latency counts.

Sources: `sglang_omni/profiler/duplex_metrics.py:150-157,282-337`; `docs/developer_reference/profiler.md:144-196`; <code>tests/unit_test/profiler/<wbr>test_duplex_metrics.py:318-344</code>.

## Step 8 · From recordings to latency counts

> **In one line:** FDB applies one measurement rule to four recordings: exclude `not_exercised`, keep missing endpoints as infinity, and report each denominator with its finite count.

### On the stage

- Sample A turns one recording into finite stop and response inputs for this pipeline. S = 3.0 seconds starts the user's correction. R = 4.5 seconds ends it.
- L = 4.3 seconds is the end of the old model-speech segment covering S.
- N = 5.6 seconds is the first new ASR word at or after R.
- The vertical marker on desktop, or the ring on a phone, is the recording clock. It moves from S to L, R and N while the old-speech interval grows from S to L and the dashed wait grows from R to N. The phone keeps the same compact timeline and all four endpoints; its two measurement cards appear only after the intervals have grown.
- The grey dashed segment between R and N is waiting: no new ASR word has arrived yet. Blue marks only the new reply from N onward.
- The phone history panel recalls the same cut: Qwen keeps 18 rows, the cascade keeps sentence 1 and MiniCPM-o keeps unit 0. Both layouts explain that infinity means no observed endpoint, is not zero and still counts in `n`. `n` counts every scored sample; `responses` and `stopped` count finite values.
- The measurement boundary says which samples enter each latency denominator. Four constructed samples become three scored samples after D, `not_exercised`, leaves. Each scored cell shows stop wait then reply wait.
- A has finite 1.3-second stop and 1.1-second response waits. B, `speaking_at_end`, continues for a visible 0.3 seconds after R, stops at 1.8 seconds and has infinite response latency. C ends its interruption when the recording ends, written `R_C = W`, where W is the recording window's end. Its speech runs to W, so it is `no_response` with both values infinite. D has no model speech at S and is excluded.
- The summary counts every scored sample in `n`, including infinite values. Response latency has `n=3`, `responses=1` and two infinities. Stop latency has `n=3`, `stopped=2` and one infinity.

### Formula

$$
\begin{gathered}
T_{stop} = L - S\\
T_{response} = N - R
\end{gathered}
$$

| Symbol | Meaning | Value | Source |
|---|---|---:|---|
| $T_{stop}$ | Old-reply stop wait | 1.3 s | This step |
| $T_{response}$ | New-reply response wait | 1.1 s | This step |
| $L$ | End of old model speech covering S | 4.3 s | Constructed recording |
| $S$ | Interruption onset | 3.0 s | Constructed recording |
| $N$ | First ASR word start at or after R | 5.6 s | Constructed recording |
| $R$ | Interruption end | 4.5 s | Constructed recording |

### The numbers on the stage

$$
\begin{gathered}
T_{stop}=\\
4.3 - 3.0 = 1.3\ \text{s}
\end{gathered}
$$

$$
\begin{gathered}
T_{response}=\\
5.6 - 4.5 = 1.1\ \text{s}
\end{gathered}
$$

The boundary panel derives its counts from the four samples:

- Scored samples: $4-1=3$.
- Infinite response values: $3-1=2$.
- Infinite stop values: $3-2=1$.
- B's stop: $(4.5-3.0)+0.3=1.8\ \text{s}$, because its old speech continues 300 ms beyond R.

### Measurement boundary

These are Full-Duplex Bench (FDB) v1.0 definitions; the bench scores recorded speech. N is an ASR word start at or after R, not necessarily an audio-arrival timestamp. A has L = 4.3 before R = 4.5, so old speech does not cover R and response latency exists.

- D has no model speech at S, so `interruption_sample` marks it `not_exercised`. `subset_metrics` removes that outcome before constructing either latency list. D therefore leaves both latency denominators; this does not claim that it disappears from every rate in the report.
- B has model speech covering both S and R, so its outcome is `speaking_at_end`. Its response latency is absent and becomes `math.inf` in `response_latency_s`. Its observed stop remains finite at 1.8 seconds.
- C uses a different interruption end, `R_C = W`, where W is the recording window's end. Its speech covers S and runs to W. The strict test `start < R_C < end` is false, so `speech_at_end` cannot replace `no_response`. The stop test `onset_end < W` is also false, leaving `stop_s` absent. No new ASR word arrives, so both absent values become `math.inf`. Step 7's T remains the ready-to-first-output duration; W is a different symbol.
- `latency_summary` sets `n` to all scored values, infinite ones included. `responses` counts finite response values; `stopped` counts finite stop values. Infinity is not zero and is not dropped. A quantile that reaches infinity becomes `None` through `finite()`.
- **Empty scored set · not drawn.** If every sample is `not_exercised`, the latency list is empty. `latency_summary` returns `n=0`, `responses=0`, `median_s=None`, `median_ci95=None` and `p90_s=None`. The stop summary renames `responses` to `stopped`, so `stopped=0` there.

### Next

Step 9 recalls the three history repairs and places the server and listener clocks side by side. Step 10 then follows one realtime connection into a session before Chapter 13 names the Qwen profile that can carry both measurements.

Sources: `benchmarks/duplex/unified_v10.py:165-174,193-225,423-442,473-507`.

## Step 9 · Three repairs, two clocks

> **In one line:** This recap joins the three history repairs to the server and listener measurements that a deployment must keep separate.

### On the stage

- The same constructed correction, “No, I meant London.”, and the same client position, `H = 1.2 s`, sit above all three cards. Each card keeps its repaired history and sends it with the correction to the next answer.
- The Qwen card appears first with `3 text + 15 sound = 18 rows`. The streaming-cascade card follows with sentence 1, “Paris is cold.” The MiniCPM-o card keeps complete unit 0, covering 0–1.0 seconds.
- The orange server panel then recalls Step 7: `ready → admitted → first output` takes `150 + 50 = 200 ms`. First output may be text, so this clock does not observe acoustic playback.
- The red listener panel recalls Step 8's recorded-speech measurements: stop wait `L − S = 1.3 s` and response wait `N − R = 1.1 s`. Each latency list has `n = 3`, including its infinite values.
- The next step follows one realtime connection as it becomes a session and then closes.

### Formula

$$
\begin{gathered}
T_{server}=150+50=200\ \text{ms}\\
T_{stop}=L-S=4.3-3.0=1.3\ \text{s}\\
T_{response}=N-R=5.6-4.5=1.1\ \text{s}
\end{gathered}
$$

| Symbol | Meaning | Source |
|---|---|---|
| $T_{server}$ | Ready-to-first-output server time | Step 7's fixed profiler test |
| $L,S$ | Old-speech end and interruption start | Step 8's constructed recording |
| $N,R$ | First new ASR word and interruption end | Step 8's constructed recording |
| $H$ | Client-played position, 1.2 s | Step 1's constructed positions |

### The numbers on the stage

The three history results are `18 rows`, `sentence 1`, and `unit 0`. They come from Steps 4–6, not from a speed race between different models. The two clock panels retain the Step 7–8 inputs and formulas. Step 8 also retains `n = 3` for stop and response, with one infinite stop value and two infinite response values.

### Measurement boundary

Server first output is not listener first audio. The listener's response endpoint is an ASR word start, not an audio-arrival timestamp. A deployment comparison needs both kinds of record; this step reports no deployment run and no winner.

### Next

Step 10 follows one realtime connection into a session. Chapter 13 Step 1 then names Qwen's shared realtime session profile, which places five stages on GPU 0 and `dialog` plus `preprocessing` on CPU. The text-only and default-speech panels are separate HTTP-server profiles, not substitutes for that session graph.

Sources: Steps 4–8 and their pinned model sources; `sglang_omni/profiler/duplex_metrics.py:150-157,282-337`; `benchmarks/duplex/unified_v10.py:165-174,193-225,423-442,473-507`.

## Step 10 · One realtime connection, one session

> **In one line:** The manager opens and stores one session for a conversation socket, then teardown and deletion remove it.

### On the stage

- The client requests `/v1/realtime` with `intent=conversation`. The intent names the requested job; omitting it selects `conversation` by default.
- The endpoint checks capacity, then `manager.open(websocket, intent)` constructs `SharedRealtimeSession(websocket, runtime)`. Phase 2 pauses inside `open` before its store line, so the registry is still empty.
- The manager stores the session as `sessions["sess_A"]` in that same `open` call. Only then does the endpoint accept the socket and call `session.run()`.
- Blue marks the active socket or stored session. A dashed empty registry has no session stored.
- When `run()` returns, `finally` calls `close(sess_A)`. Teardown finishes while the entry is still stored, then the manager deletes it.
- `active_sessions()` changes from `[]` to `[sess_A]` and back to `[]`; the count changes from 0 to 1 to 0. On a phone, the three cards abbreviate the same records: `ws` is `websocket`, and `shared session` names the same `SharedRealtimeSession` shown on desktop.
- A deployment means the stages and cards this server started. The capacity card is a separate full-capacity example, not `sess_A`'s registry. It applies only to a shared deployment. Its default limit is 128 connections; a full registry is refused with 503 before `manager.open()`.

### Formula

$$
\begin{aligned}
N_{open} &= N_0 + 1 \\
N_{closed} &= N_{open} - 1
\end{aligned}
$$

| Symbol | Meaning |
|---|---|
| $N_0$ | Stored sessions before this connection · 0 |
| $N_{open}$ | Stored sessions after `manager.open()` · 1 |
| $N_{closed}$ | Stored sessions after close and deletion · 0 |

Source for each symbol:

- $N_0$ → the constructed starting registry.
- $N_{open}$ → one opened teaching session.
- $N_{closed}$ → the same session removed.

### The numbers on the stage

$$
\begin{aligned}
0 + 1 &= 1 \\
1 - 1 &= 0
\end{aligned}
$$

At the default boundary, `128 ≥ 128` triggers the 503 denial. With zero stored sessions, `0 < 128` lets the capacity check pass. The 0→1→0 counts describe `sess_A`; the 128 denial is a separate boundary case, not a load test.

### Implementation boundaries

The pinned endpoint opens the session before accepting the WebSocket, then runs it inside `try/finally`. The pinned manager awaits `teardown()` before deleting the entry. The slide shows this order; it does not expand the events sent by `session.run()`.

With a shared deployment, `conversation` creates `SharedRealtimeSession`. Without one, it creates `RealtimeSession` instead. `transcription` requires a transcription config and creates `RealtimeTranscriptionSession`. An unsupported intent returns `unsupported_realtime_intent` and closes with 1008. These branches are not drawn.

The 128 value is only `RealtimeDeployment`'s default. Qwen replaces it with `pipeline_config.max_sessions`; other model configs can also choose another value. The slide does not claim a universal 128-connection limit.

### Next

Chapter 13 Step 1 answers which Qwen stages and cards can carry both clocks with the shared realtime session profile. It places five stages on GPU 0 and `dialog` plus `preprocessing` on CPU. The text-only and default-speech panels are separate HTTP-server profiles, not substitutes for that session graph.

Sources: <code>sglang_omni/<wbr>serve/<wbr>realtime/<wbr>manager.py:28-40,61-131</code>; <code>sglang_omni/<wbr>serve/<wbr>openai_api.py:1857-1895</code>; <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>realtime.py:12-19</code>.
