## Step 1 · One session changes its own pause

> **In one line:** Replay the same session S before replies A and B: its TTS pause opens at 400 ms while the launch profile keeps 200 ms, with no restart.

### On the stage

- The opening map names the same records from Ch. 18: session S, current model reply A, the next prompt as model input for reply B, and next model reply B. This is one constructed session replayed from open, before A and B; the same A→B sequence then resumes. Ch. 18 Step 4's server restart happens later.
- The left card is the public Vivian launch profile. A node is one component of the conversation. Its TTS node turns reply text into speech. `sentence_pause_ms` is the configured silence before the audio of each later sentence. `ms` means milliseconds, or thousandths of a second. The profile sets this pause to 200 ms.
- The right card starts as `SESSION S · NOT OPEN YET`. At this earlier moment, no session record exists at 200 ms because S does not exist before its `open` operation. This step explains how S began; it does not rewrite Steps 2–3's session updates or Ch. 18 Step 4's restart.
- The `/v1/session` open parameters request `params.nodes.tts.sentence_pause_ms=400`. These values belong only to session S and do not edit the launch profile, so this node option needs no restart. Server-profile edits still take effect on the next server run. The constructed listener needs a clear break between spoken sentences; 400 ms makes that break easy to see.
- The arrow marks session creation. The new session record appears with 400 ms already applied. Both cards then remain visible: profile 200 and session S 400 on the same running server.
- The final line reads `profile 200 · open sets 400 → session 400, no restart · 400 ÷ 200 = 2`. The division compares pause lengths; `open sets` does not add the two values. The S/A/prompt/B map remains visible in the final phase and under reduced motion.

### Formula

$$S=P\oplus U$$

$$U=\{\mathrm{tts.sentence\_pause\_ms}:400\},\qquad S_{\mathrm{pause}}=400=2\times200$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $P$ | Resolved launch profile | TTS pause 200 ms | Public Vivian `launch.yaml` |
| $U$ | Parameters for session S only | TTS pause 400 ms | Constructed open parameters |
| $\oplus$ | Apply only the named session fields | Keeps every unlisted value | `ComponentGraphConfig.apply` |
| $S$ | Newly created session S | TTS pause 400 ms | Source-derived open result |

### The numbers on the stage

| Record | `sentence_pause_ms` | When the record exists | Server |
|---|---:|---|---|
| Launch profile | 200 ms | Resolved before session S opens | Same running server |
| Session S | 400 ms | Created with the open parameters | Same running server |

The 200 ms input comes from the public profile. The 400 ms value is constructed to show a clear sentence break. The arithmetic gives `400 ÷ 200 = 2`; it does not measure elapsed time or output quality.

### Source background · not drawn

`SessionWire.open` first requires an `open` operation and passes its `params` dictionary into an `OmniRequest`. `ComponentHooks.open` applies those parameters while constructing the component session, so the new record starts at 400 ms. `ComponentGraphConfig.apply({})` would preserve the entire profile, including the dialog prompt and `llm.max_tokens=512`; this step instead supplies one explicit TTS option. The patch leaves the model, voice, language and graph routes unchanged, but those fields are outside this step's picture.

### Next

Step 2 asks this session for 600 ms while reply A is active. It separates the stored pending value from the value the active TTS node is using.

Sources: `sglang_omni/serve/session_wire.py:66-81`; `sglang_omni/models/streaming_cascade/session.py:248-257`; `sglang_omni/models/streaming_cascade/config.py:587-629`; `sglang_omni/models/streaming_cascade/synthesizers.py:110-144`; `examples/streaming_cascade/profiles/qwen3-asr-qwen3-tts-vivian/launch.yaml:54-66`; `docs/developer_reference/full_duplex_guide.md:1926`.

## Step 2 · The new pause waits

> **In one line:** While reply A is speaking, a client append stores 600 ms in pending settings before `configured` and `accepted`, but the active TTS node and reply A keep 400 ms.

### On the stage

- Reply A is the same current model reply from Ch. 18, and it is active in the same session S. The blue S lane says `S · ACTIVE TTS · REPLY A · 400 ms` on desktop and `S · REPLY A ACTIVE · 400 ms` on phone. `active` means reply A is using this component. Its pause remains the 400 ms created in Step 1.
- The client sends `append` on the existing `/v1/session` connection. Its session-control payload has `payload.type=configure` and `nodes.tts.sentence_pause_ms=600`. `configure` means asking to change this node's settings.
- `pending` means saved for later. `ComponentSession.configure` consumes the payload and stores 600 ms in the pending row of session S's lane while the active title stays at 400 ms. Reply A does not read the pending value.
- `ComponentSession` then emits `configured` to the session output reader, meaning the TTS node processed the request. After that method returns, `ComponentHooks.append` returns `accepted` to the client, acknowledging the append. Both events and both consumers remain visible in the final phase. Neither event says the 600 ms value is active.
- The top lines on both viewports define `registry` as the sessions the server tracks and `input task` as work that reads component input. Desktop also defines `cancel + await` at the top as stopping that work and waiting for it to end; phone puts the same definition in C's close row.
- A separate bordered C card appears only after S's `accepted`. It is labelled as an independent counterexample with reply C active at 400 ms and no pending value. C then shows its own `append` with `payload.type=configure`, `nodes.tts.sentence_pause_ms=600` becoming pending, `configured` to the session output reader, and `accepted` to the client. Only after that full input chain does C close before reply C ends.
- C's close lines say in plain words that C leaves the session registry, its input task is cancelled and awaited, and the old 400 ms component closes. Pending 600 ms stays unused and no new TTS is built, so the accepted update did not retroactively rebuild C's active request. S remains active and unchanged in its own card. The phone final keeps C's removal, cancel/await, close outcome, and full input chain.
- The final phase keeps both records. S shows `append(configure) → pending 600 → configured → accepted` and `600 − 400 = 200 ms`. C keeps its own append and events beside accepted 600, early close, registry removal, a cancelled-and-awaited input task, old 400 closed, pending 600 unused, and no new TTS. The accepted update did not rebuild C. The question follows only S: when may its pending value replace the active one?

### Formula

$$U=\{\mathrm{tts.sentence\_pause\_ms}:600\}$$

$$S_{\mathrm{pending}}=S\oplus U,\qquad S_{\mathrm{active,pause}}=400$$

$$600-400=200\ \mathrm{ms}$$

$$N_{\mathrm{replacement}}(C)=0\qquad(\mathrm{close\ before\ reply\ ends})$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $S$ | Session S's configuration after Step 1 | Active TTS pause 400 ms | Step 1 |
| $U$ | New parameters for session S only | TTS pause 600 ms | Constructed configure request |
| $\oplus$ | Apply only the named session fields | Keeps every unlisted value | `ComponentGraphConfig.apply` |
| $S_{\mathrm{pending}}$ | Full configuration saved for later | TTS pause 600 ms | `ComponentSession.configure` |
| $S_{\mathrm{active,pause}}$ | Pause used by the current TTS component | 400 ms | `OpenAISpeechSynthesizer.speak_reply` |
| $C$ | Independent early-close session, not S | Accepted pending 600 ms, then closed before its reply ended | Constructed source-derived counterexample |
| $N_{\mathrm{replacement}}(C)$ | Replacement nodes built by C's close path | 0 | `ComponentSession.close` never calls `apply_pending` |

### The numbers on the stage

| Record | `sentence_pause_ms` | Used by reply A now? |
|---|---:|---|
| Active TTS component | 400 ms | Yes |
| Pending settings | 600 ms | No |
| Difference | `600 − 400 = 200 ms` | A pause-length comparison only |
| C's old active component after early close | 400 ms, closed | Old task cancelled and awaited; C popped from the registry |
| C's pending settings after early close | 600 ms, unused | No new TTS is built |
| C's replacement count after early close | 0 | Accepted configuration did not rebuild the active request |

The configure request arrives while reply A is running. Its acceptance creates the pending record, not a replacement component. C is a separate counterexample and does not share S's later Step 3 path. The arithmetic does not measure reply duration or output quality.

### Source background · not drawn

The client sends an `append` operation in a MessagePack binary frame over the existing `/v1/session` WebSocket. Its session-control chunk has `payload.type=configure` and the shown TTS node patch. `ComponentSession.configure` emits `configured` with `nodes.tts=openai_speech` while it processes the append. After `ComponentSession.append` returns, `ComponentHooks.append` sets `payload.data={"accepted":true}` and returns that result to the client. Neither response carries a pending/active flag.

`ComponentSession.configure` merges and validates the new configuration. Because reply A is unfinished, `Replier.can_replace()` is false. The method stores the full candidate in `pending_settings` and emits `configured` without building a replacement. The existing synthesizer calculated reply A's pause samples from 400 ms when that reply began, so it continues with that value. A separate guard belongs to the ComponentSession that receives user speech: PCM16 or `SPEECH_STARTED` sets `is_speaking` there, and `session.py:167-170` rejects a changed node while that session is speaking. The delay shown for this TTS node comes from `can_replace()`, not from the user-speech guard.

C is a constructed source-derived counterexample, not a public test fixture. `ComponentHooks.close` first removes C from `sessions`. `ComponentSession.close` then sets `is_closing`, cancels and gathers the current input task, and closes the current component. It has no `apply_pending` call. Since C closes while its candidate is still pending, no replacement exists to adopt or start, and accepting the candidate never rebuilds the active request.

### Next

Step 3 follows only S. It ends reply A and delivers the same reply B's constructed Chinese output text, `"你好，又见面了。"`, to TTS. This model-reply text append finds `can_replace()` true and activates the pending 600 ms configuration before the new TTS node handles that text. C remains closed and supplies no replacement.

Sources: `sglang_omni/serve/session_wire.py:19-30,103-155,166-181`; `sglang_omni/proto/session.py:42-50,113-149`; `sglang_omni/proto/streams.py:15,39,48-49,85`; `sglang_omni/models/streaming_cascade/session.py:110-215,273-286,291-296`; `sglang_omni/models/streaming_cascade/config.py:587-629`; `sglang_omni/models/streaming_cascade/base.py:340-347`; `sglang_omni/models/streaming_cascade/synthesizers.py:133-146,449-457,482-503`.

## Step 3 · Reply B output activates 600 ms

> **In one line:** Reply A has ended, so reply B's output text can enter a replacement TTS node with the pending 600 ms pause in the same session S.

### On the stage

- Session S's blue TTS card begins with the same model reply A done and 400 ms. `Replier.can_replace()` is now true because the reply task has finished. The orange card still holds pending 600 ms; reply ending alone does not activate it.
- Reply B is the same next model reply from Ch. 18. The next prompt remains model input for B; it is not the text on this card. The card instead shows B's constructed Chinese model-output text, `"你好，又见面了。"`, entering TTS. This matches B's visible `Answer in Chinese.` instruction and is not a measured generation.
- Here `append()` means delivering this model-reply text chunk to TTS, not sending the user's next prompt. Before TTS handles the chunk, `append()` calls `apply_pending()`, which means checking and activating saved settings when replacement is safe.
- The pending record clears before the new node is created. The active pause remains 400 ms until the replacement has started.
- The next phase builds and places a new TTS node with 600 ms. The old node stays open and the new node remains unstarted; `adopt` has not run yet.
- The following phase makes `replacement.adopt(self.component)` explicit. It copies session state from the old node while both cards remain visible: the old node is still open and the adopted replacement is still unstarted. The exact state it carries is the next step's question.
- After adoption, `previous, self.component = self.component, replacement` swaps the two objects and binds the name `previous`. The old input is cancelled and awaited, then `previous.close()` closes the old node. Closing the node is not what stops the input.
- `start()` starts the replacement, then `self.settings = settings` saves the 600 ms configuration. Only then does the active pause become 600 ms. The same append now lets the new active node read reply B's output text.
- The final lines preserve the order: `build + place → replacement.adopt(self.component) → swap previous/self.component → cancel + wait → close old → start new → settings=600 ms`. Session S, both reply identities, the Chinese B text, and the cleared pending record remain visible.

### Formula

$$r=\mathrm{can\_replace}()=1$$

$$S_{\mathrm{pending}}\xrightarrow{\mathrm{apply\_pending}}S_{\mathrm{active}},\qquad P_{\mathrm{after}}=\varnothing$$

$$400\ \mathrm{ms}\xrightarrow{\text{reply-B text append}}600\ \mathrm{ms}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $r$ | Whether the old reply can be replaced safely | 1, because reply A is done | `Replier.can_replace` |
| $S_{\mathrm{pending}}$ | Full configuration saved in Step 2 | TTS pause 600 ms | `ComponentSession.pending_settings` |
| $S_{\mathrm{active}}$ | Configuration saved after replacement starts | TTS pause 600 ms | `ComponentSession.settings` |
| $P_{\mathrm{after}}$ | Pending record after `apply_pending` takes it | Empty before the build | `session.py:180` |

### The numbers on the stage

| Point in the reply-B text append | Active pause | Pending record | Node that takes B's output text |
|---|---:|---:|---|
| Before `apply_pending` | 400 ms | 600 ms | Not handled yet |
| After build and place | 400 ms | None | New node created, not started; no `adopt` yet |
| After `replacement.adopt(self.component)` | 400 ms | None | Old node open; adopted replacement not started |
| After swap, cancel and close | 400 ms | None | Replacement swapped in, not started |
| After `start()` | 600 ms | None | Active new node at 600 ms |

The values 400 ms and 600 ms come from Steps 1 and 2. The Chinese text is a constructed output record for the same reply B, consumed by TTS. This example changes configuration state only. It does not measure a reply's duration or prove audio quality.

### Source background · not drawn

`ComponentSession.append` calls `apply_pending` before classifying or queueing the input, then calls it again after the input is handled. `control` instead calls the current component's `control` method first and `apply_pending` second. This slide uses the append path for a model-reply text chunk entering TTS; it does not run both paths as one request.

When the component configuration changed, `apply_pending` builds and places the replacement, calls `replacement.adopt(self.component)`, swaps the component, cancels and awaits the old ComponentSession input task, closes the previous node, starts the replacement, and saves the new settings. That input-reading task is not reply A's already-finished speech task. `StreamComponent.adopt` is the state-takeover hook. This step shows the hook's position in the sequence but does not expand the particular field copied by `OpenAISpeechSynthesizer`.

### Next

Step 4 replays S's `adopt`, then separates it from two public tests. The first names `first` and `replacement` and checks `"1, 2, 3."`. The second gives `synthesizer` the remembered value `"Chinese"` but selects `"English"` for `"Hello there."`.

Sources: `sglang_omni/models/streaming_cascade/session.py:75-79,125-148,176-206`; `sglang_omni/models/streaming_cascade/base.py:54-79,340-347`; `sglang_omni/models/streaming_cascade/synthesizers.py:303-315,449-457,527-528`.

## Step 4 · The new node remembers Chinese

> **In one line:** S's new 600 ms node copies only `session_language`; two independent public tests show `auto` keeping Chinese for digits but selecting English for an English sentence.

### On the stage

- Session S's old TTS node starts this replay still open, with the same model reply A done. Its constructed `session_language` is `"Chinese"`, and its pause was 400 ms. The card keeps S and reply A visible through the final phase.
- Session S's new TTS node is created but not started. It already has the 600 ms configuration from Step 3. Before `adopt`, its `session_language` is `None`. The pause does not come from `adopt`.
- `adopt(previous)` performs one visible assignment: `new.session_language = previous.session_language`. The new value becomes `"Chinese"`. No reply A work is copied or resumed. Only after this copy does the old node close and the new node start, matching Step 3's order.
- The next phase leaves S and names the independent public replacement test. It sets `first.session_language="Chinese"`, builds `replacement` with `voice="b"`, and runs `replacement.adopt(first)`. The derived result is `replacement.sentence_language("1, 2, 3.")="Chinese"`. This test has no session S, reply B, or 600 ms pause, and the Python test was not run.
- Another public test sets `synthesizer.session_language="Chinese"`. Under `language: auto`, `synthesizer.sentence_language("Hello there.")="English"`. This counterexample is also independent of S and was not run.
- The final recap preserves both test identities and outcomes beside S's chain: profile 200, open 400, pending 600, active 600. S stays open. The closing question starts a new `/v1/realtime` example and names three unanswered close-result groups.

### Formula

$$L_0=\mathrm{None},\qquad L_1=L_{\mathrm{old}}=\text{Chinese},\qquad P_{\mathrm{new}}=600\ \mathrm{ms}$$

$$\mathrm{replacement.sentence\_language}("1, 2, 3.")=\text{Chinese}$$

$$\mathrm{synthesizer.sentence\_language}("Hello there.")=\text{English}\qquad(\mathrm{synthesizer.session\_language}=\text{Chinese},\ \mathrm{language=auto})$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $L_0$ | S's new node `session_language` before `adopt` | `None` | `OpenAISpeechSynthesizer.__init__` |
| $L_{\mathrm{old}}$ | S's old node `session_language` | `"Chinese"` | Constructed S record |
| $L_1$ | S's new node `session_language` after `adopt` | `"Chinese"` | `synthesizers.py:311-313` |
| $P_{\mathrm{new}}$ | S's new node pause from Step 3 | 600 ms | Step 3 configuration |

### The numbers on the stage

| Record | `session_language` | `sentence_pause_ms` | Derived result |
|---|---|---|---|
| S old TTS | `"Chinese"` | 400 ms | Reply A is finished; the old node closes after `adopt` |
| S new TTS before `adopt` | `None` | 600 ms | Configuration exists without the remembered language |
| S new TTS after `adopt` | `"Chinese"` | 600 ms | Only the language field is copied |
| Independent public test: `first → replacement` | `first="Chinese"` | Not part of this test | `replacement.sentence_language("1, 2, 3.")="Chinese"` |
| Independent public test: `synthesizer` | `"Chinese"` | Not part of this test | `synthesizer.sentence_language("Hello there.")="English"` |

The 400 ms and 600 ms values belong only to S and come from earlier steps. Neither public test sets that pause. Both test outcomes come from the pinned implementation; neither Python test was run, and no speech request was sent.

### Source background · not drawn

`OpenAISpeechSynthesizer.__init__` initializes `session_language` to `None`, and `follow_deltas` later records each text chunk's language. S uses a constructed old-node value instead of claiming that reply A supplied a language chunk. The public replacement test separately constructs `first` with the same value and `replacement` with `voice="b"`.

`adopt` copies only `previous.session_language` when the previous node is also an `OpenAISpeechSynthesizer`. It does not copy the reply task, input queue, audio, or launch profile.

The public Vivian profile sets `language: auto`. The numeric sentence has no script that forces another language, so the auto branch returns the remembered `session_language`. In the public counterexample, the English script in `"Hello there."` conflicts with the remembered CJK language, so the implementation returns `"English"`. `auto` does not mean that every sentence uses the remembered language.

### Next

S remains open; this step does not close it. Ch. 20 Step 1 starts a new `/v1/realtime` example and asks for three result groups: the reply's text and final status, `session.closed` or a cleanup error, and the WebSocket close message.

Sources: `sglang_omni/models/streaming_cascade/session.py:193-198`; `sglang_omni/models/streaming_cascade/synthesizers.py:303-371`; `examples/streaming_cascade/profiles/qwen3-asr-qwen3-tts-vivian/launch.yaml:54-66`; `tests/unit_test/models/test_streaming_cascade.py:4462-4483,4486-4492`.
