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

This one-step draft stops after session creation. It does not claim a later configure or replacement yet.

Sources: `sglang_omni/serve/session_wire.py:66-81`; `sglang_omni/models/streaming_cascade/session.py:248-257`; `sglang_omni/models/streaming_cascade/config.py:587-629`; `sglang_omni/models/streaming_cascade/synthesizers.py:110-144`; `examples/streaming_cascade/profiles/qwen3-asr-qwen3-tts-vivian/launch.yaml:54-66`; `docs/developer_reference/full_duplex_guide.md:1926`.
