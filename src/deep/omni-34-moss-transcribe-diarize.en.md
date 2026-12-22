## Step 1 · Duration sets the output-token budget

> **In one line:** With no explicit request cap, the stock default reserves 3,600 output tokens for this 360-second recording and 512 for six seconds.

### On the stage

- A **budget** is the maximum number of output tokens the model may write. An output token can carry a word piece, a timestamp, a speaker label or another generated marker. The budget is not a target and does not measure audio duration.
- The constructed request contains 360 seconds of audio and omits `max_new_tokens`. The route map names the five objects later steps open: audio, continuous vectors, prefill, decode and the response.
- The orange card evaluates the stock duration-scaled default: `max(512,360×10)=3600`. The green comparison uses the same rule for six seconds: `max(512,6×10)=512`. Thus the long recording's cap is about seven times the short one's, because dense meetings need more words and markup.
- Blue marks the request route; orange marks the active budget calculation; green marks the comparison. Phones keep the same route, formulas and comparison in narrower cards.

### Formula

$$B=\max(\min(D,512),\lceil s\times10\rceil)$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $B$ | Default output-token budget | 3,600 for the recording | `resolve_max_new_tokens` |
| $D$ | Model's configured default cap | At least 512 in this stock rule | Model configuration |
| $s$ | Input audio duration in seconds | 360, compared with 6 | Constructed recordings |
| $10$ | Default output-token headroom per audio second | 10 tokens/s | `DEFAULT_MAX_NEW_TOKENS_PER_AUDIO_SECOND` |
| $512$ | Minimum positive-duration default | 512 tokens | `DEFAULT_MIN_MAX_NEW_TOKENS` |

### The numbers on the stage

| Case | Substitution | Default budget |
|---|---|---:|
| Constructed recording | $\max(512,\lceil360\times10\rceil)$ | 3,600 tokens |
| Six-second comparison | $\max(512,\lceil6\times10\rceil)$ | 512 tokens |
| Ratio | $3600\div512\approx7.03$ | About $7\times$ |

### Worked numbers behind the stage

The public tests establish a zero-duration fallback of $\min(D,128)$, the positive-duration boundary between 51.2 seconds and 52 seconds, and precedence rules outside this slide. An explicit request `max_new_tokens` wins. An operator-pinned fixed stage value disables duration scaling for requests that omit the field. The scheduler separately clamps the result to remaining model context; that context calculation is not drawn here.

### Next

Step 2 opens the audio side of the route. Twelve 30-second windows become 4,500 continuous embeddings for the decoder prompt.

Sources: `sglang_omni/models/moss_transcribe_diarize/request_builders.py:53-74,585-632`; `sglang_omni/models/moss_transcribe_diarize/engine_builder.py:370-383`; `tests/unit_test/moss_transcribe_diarize/test_request_builders.py:452-521,550-590`; `docs/cookbook/moss_transcribe_diarize.md:247-268`. Pinned to `sglang-omni@867003445d86fd83cfa543b5fb546e1b35681cfe`.
