## Step 1 · First audio earlier, throughput lower

> **In one line:** One historical c=1 pair starts streaming audio 0.273 s earlier while completing 38.34% fewer requests per second.

### On the stage

- **Streaming** sends audio chunks as generation produces them. **Non-streaming** waits for the complete response. **c=1** means one request at a time. **Throughput** counts completed requests per second.
- The two time bars use one `0–0.55 s` scale. The streaming marker is the first SSE audio chunk at 0.236 s. The non-streaming marker is the complete response at 0.509 s. These are different milestones, and neither measures speaker onset.
- The throughput bars use one `0–2 requests/s` scale. Streaming completes 1.206 requests/s and non-streaming completes 1.956 requests/s in this paired historical row.
- The final frame retains `0.509−0.236=0.273 s`, the 2.16× time ratio and the 38.34% throughput reduction.

### Formula

$$\Delta t=t_{\text{full}}-t_{\text{first chunk}},\qquad r_t=\frac{t_{\text{full}}}{t_{\text{first chunk}}},\qquad c_q=\frac{q_{\text{full}}-q_{\text{stream}}}{q_{\text{full}}}\times100\%$$

| Symbol | What it is | Value | Source |
|---|---|---:|---|
| $t_{\text{first chunk}}$ | First streaming SSE audio chunk | 0.236 s | Historical paired row |
| $t_{\text{full}}$ | Complete non-streaming response | 0.509 s | Same row |
| $\Delta t$ | Difference between those milestones | 0.273 s | Subtraction |
| $r_t$ | Ratio of the reported times | 2.16× | Division, rounded |
| $q_{\text{stream}}$ | Streaming completed throughput | 1.206 requests/s | Same row |
| $q_{\text{full}}$ | Non-streaming completed throughput | 1.956 requests/s | Same row |
| $c_q$ | Throughput reduction relative to non-streaming | 38.34% | Division, rounded |

### The numbers on the stage

| Comparison | Substitution | Result |
|---|---|---:|
| Earlier first chunk | $0.509-0.236$ | 0.273 s |
| Reported time ratio | $0.509\div0.236$ | 2.16× |
| Lower throughput | $(1.956-1.206)\div1.956\times100\%$ | 38.34% |

### Measurement boundary · not a rerun

The cookbook labels this directional H100-class evidence. The setup uses a TP4 thinker split across four GPUs, another GPU for the talker, voice DB30, a uniform prompt and matched sampling and decode settings. The streaming numbers come from PR/local-patch evidence. The source reports neither run count nor spread, and this chapter does not rerun the measurement. The pair does not establish current production performance or a universal speedup.

### Next

Step 2 separates launch-time topology from request fields. It shows why `stream=true` alone cannot add the streaming speech stages.

Sources: `docs/cookbook/ming_omni.md:461-517`. Pinned to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.

## Step 2 · Launch picks the graph, request picks delivery

> **In one line:** The launched graph has seven or eight stages; request fields independently select outputs and the JSON or SSE envelope.

### On the stage

- A **stage** is one named worker in the request route. Launch configuration constructs that route before request R arrives.
- Alternative A is default `speech`: six shared stages through `decode`, plus `talker`, for seven stages. Alternative B is `streaming_speech`: the same six, plus `segmenter` and `talker_stream`, for eight stages.
- Request R asks for `modalities=["text","audio"]`, so the response includes text and audio. The `stream` record changes from `false` and JSON to `true` and SSE. The stage counts and graph identities stay unchanged.
- With SSE on default speech, the audio outcome is still one aggregate WAV. With streaming speech, it is incremental audio chunks. The two outcomes belong to separate launched alternatives, not two fates of one running server.

### Formula

$$N_A=6+1=7,\qquad N_B=6+2=8$$

| Symbol | What it is | Value | Source |
|---|---|---:|---|
| $N_A$ | Default speech stage count | 7 | `MingOmniSpeechPipelineConfig` |
| $N_B$ | Streaming speech stage count | 8 | `MingOmniStreamingSpeechPipelineConfig` |
| $6$ | Shared stages from preprocessing through decode | Six names on both panels | `create_pipeline` |
| `modalities` | Requested output kinds | Text and audio | Chat request |
| `stream` | Response envelope | JSON when false, SSE when true | OpenAI-compatible API |

### The numbers on the stage

| Alternative | Shared stages | Terminal stages | Total | Audio over SSE |
|---|---:|---|---:|---|
| A · default speech | 6 | `talker` | 7 | One aggregate WAV |
| B · streaming speech | 6 | `segmenter`, `talker_stream` | 8 | Incremental chunks |

### Source background · not drawn

`--text-only` selects a separate six-stage text-output topology and is outside this comparison. It does not remove multimodal input support. The generic CLI can resolve a streaming variant in code; the cookbook's supported copy-paste streaming launch and its historical measurement revision are separate questions. Current source emits incremental text deltas, despite the cookbook's stale aggregate-only-text warning.

### Next

Step 3 opens graph B at one thinker token. The same token becomes a raw ID for `decode` and a new UTF-8 text delta for `segmenter`.

Sources: `sglang_omni/models/ming_omni/config.py:179-301,338-395`; `sglang_omni/serve/openai_api.py:1093-1203`; `tests/unit_test/ming_omni/test_streaming_speech_config.py:32-76`; `docs/cookbook/ming_omni.md:44-54,116-123,362-432`. Pinned to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.
