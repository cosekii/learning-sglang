## Step 1 · One session changes its own pause

> **In one line:** A constructed listener asks for a clear break between spoken sentences, so session S is created at 400 ms while the launch profile keeps 200 ms.

### On the stage

- The left card is the public Vivian launch profile. A node is one component of the conversation. Its TTS node turns reply text into speech.
- `sentence_pause_ms` is the configured silence before the audio of each later sentence. `ms` means milliseconds, or thousandths of a second. The profile sets this pause to 200 ms.
- The right card starts as `SESSION S · NOT OPEN YET`. There is no earlier session record at 200 ms. The session does not exist before its `open` operation.
- The `/v1/session` open parameters request `params.nodes.tts.sentence_pause_ms=400`. These values belong only to session S and do not edit the launch profile. The constructed listener needs a clear break between spoken sentences; 400 ms makes that break easy to see.
- The arrow marks session creation. The new session record appears with 400 ms already applied. Both cards then remain visible: profile 200 and session S 400 on the same running server.
- The final line reads `profile 200 · open sets 400 → session 400 · 400 ÷ 200 = 2`. The division compares pause lengths; `open sets` does not add the two values.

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

> **In one line:** While reply A is speaking, a configure request stores 600 ms in pending settings, but the active TTS node and reply A keep 400 ms.

### On the stage

- Reply A is active, and the user is not speaking. The blue TTS card is the component being used now; `active` means reply A is using this component. Its pause remains the 400 ms created in Step 1.
- `configure` means asking to change this node's settings. The request on the existing `/v1/session` connection contains only `nodes.tts.sentence_pause_ms=600`.
- `pending` means saved for later. The orange `PENDING SETTINGS` card appears with 600 ms while the active card stays at 400 ms. Reply A does not read the pending value.
- The `configured · tts` response says the TTS node processed the request. It does not say the 600 ms value is active.
- The final line keeps both values visible: reply A uses 400 ms, pending settings store 600 ms, and `600 − 400 = 200 ms`. The question asks when the pending value may replace the active one.

### Formula

$$U=\{\mathrm{tts.sentence\_pause\_ms}:600\}$$

$$S_{\mathrm{pending}}=S\oplus U,\qquad S_{\mathrm{active,pause}}=400$$

$$600-400=200\ \mathrm{ms}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $S$ | Session S's configuration after Step 1 | Active TTS pause 400 ms | Step 1 |
| $U$ | New parameters for session S only | TTS pause 600 ms | Constructed configure request |
| $\oplus$ | Apply only the named session fields | Keeps every unlisted value | `ComponentGraphConfig.apply` |
| $S_{\mathrm{pending}}$ | Full configuration saved for later | TTS pause 600 ms | `ComponentSession.configure` |
| $S_{\mathrm{active,pause}}$ | Pause used by the current TTS component | 400 ms | `OpenAISpeechSynthesizer.speak_reply` |

### The numbers on the stage

| Record | `sentence_pause_ms` | Used by reply A now? |
|---|---:|---|
| Active TTS component | 400 ms | Yes |
| Pending settings | 600 ms | No |
| Difference | `600 − 400 = 200 ms` | A pause-length comparison only |

The configure request arrives while reply A is running. Its acceptance creates the pending record, not a replacement component. The arithmetic does not measure reply duration or output quality.

### Source background · not drawn

The client sends an `append` operation in a MessagePack binary frame over the existing `/v1/session` WebSocket. Its session-control chunk has `payload.type=configure` and the shown TTS node patch. `accepted` acknowledges the append; the TTS node separately emits `configured` with `nodes.tts=openai_speech`. Neither response carries a pending/active flag.

`ComponentSession.configure` merges and validates the new configuration. Because reply A is unfinished, `Replier.can_replace()` is false. The method stores the full candidate in `pending_settings` and emits `configured` without building a replacement. The existing synthesizer calculated reply A's pause samples from 400 ms when that reply began, so it continues with that value. A separate guard belongs to the ComponentSession that receives user speech: PCM16 or `SPEECH_STARTED` sets `is_speaking` there, and `session.py:167-170` rejects a changed node while that session is speaking. The delay shown for this TTS node comes from `can_replace()`, not from the user-speech guard.

### Next

The next step will examine when `can_replace()` allows the pending 600 ms configuration to become active. This two-step draft does not perform replacement, call `adopt()`, or claim that a new node has inherited the session language.

Sources: `sglang_omni/serve/session_wire.py:19-30,103-155,166-181`; `sglang_omni/proto/session.py:42-50,113-149`; `sglang_omni/proto/streams.py:15,39,48-49,85`; `sglang_omni/models/streaming_cascade/session.py:110-202`; `sglang_omni/models/streaming_cascade/config.py:587-629`; `sglang_omni/models/streaming_cascade/base.py:340-347`; `sglang_omni/models/streaming_cascade/synthesizers.py:133-146,449-457,482-503`.
