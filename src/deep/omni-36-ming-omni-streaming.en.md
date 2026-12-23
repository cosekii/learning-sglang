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

## Step 3 · One thinker token, two payloads

> **In one line:** Every thinker token sends a raw ID to `decode` and only its newly decoded UTF-8 text to `segmenter`.

### On the stage

- A **token ID** is the integer produced by the thinker. `decode` receives that integer in a one-element tensor. A **UTF-8 delta** is only the new text produced since the previous emission; it is not the whole prefix.
- The public FakeTokenizer maps `5→'Hello'`, `6→' world'`, `7→'.'` and `8→' Tail'`. Quotation marks preserve the leading spaces in the second and fourth strings.
- Each row shows both payloads and the delta's UTF-8 byte count. The raw IDs accumulate as `[5,6,7,8]`; the segmenter builder's emitted-prefix record becomes `Hello world. Tail`.
- The final frame retains all four mappings so the reader can still verify the complete fork.

### Formula

$$D_i=\operatorname{decode}([t_0,\ldots,t_i])\setminus\operatorname{decode}([t_0,\ldots,t_{i-1}])$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $t_i$ | Current thinker token ID | 5, 6, 7, 8 | Public FakeTokenizer fixture |
| $D_i$ | New UTF-8 delta sent to segmenter | 'Hello', ' world', '.', ' Tail' | Streaming output builder |
| `tensor([t_i])` | Raw payload sent to decode | One ID per row | Text output builder |
| `emitted_text` | Already emitted prefix used to find the new suffix | Empty, then through `Hello world. Tail` | Builder state |

### The numbers on the stage

| ID | decode receives | segmenter receives | UTF-8 bytes |
|---:|---|---|---:|
| 5 | `tensor([5])` | 'Hello' | 5 |
| 6 | `tensor([6])` | ' world' | 6 |
| 7 | `tensor([7])` | '.' | 1 |
| 8 | `tensor([8])` | ' Tail' | 5 |

### Source background · not drawn

The speech builder decodes the accumulated IDs, holds a trailing replacement character until UTF-8 is complete, and excludes EOS from the accumulated text. Message construction lists `decode` before `segmenter`, but that does not guarantee ordering between the two downstream branches.

### Next

Step 4 starts a labelled segmenter fixture with different input records. It shows when `Hello world.` becomes segment 0 and why ` Tail piece` remains buffered until two finalization conditions hold.

Sources: `sglang_omni/models/ming_omni/bootstrap.py:294-495`; `tests/unit_test/ming_omni/test_streaming_e2e_glue.py:20-81`. Pinned to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.

## Step 4 · Text done is not finalization

> **In one line:** The segmenter flushes its tail only after both `stream_done` and the final payload arrive.

### On the stage

- A **buffer** holds text not emitted yet. A **segment** is a numbered text package sent to `talker_stream`. `stream_done` means no more text will arrive; `payload_arrived` means the final request record has arrived.
- This is a new public fixture with `min=2`, `max=20`, `first_min=2` and `first_wait=10000 ms`. Tokens in this English example are whitespace-delimited words.
- `Hello world.` has two words and terminal punctuation, so it becomes segment 0 with `is_final_segment=false`. The buffer empties.
- ` Tail piece` has two words but no terminal punctuation. It stays in the buffer: the size cap does not fire, and the first-segment timeout no longer applies.
- `stream_done=true` with `payload_arrived=false` changes no text and emits no result. When the payload arrives, finalization emits segment 1 with `is_final_segment=true`, then reports `segment_count=2`.

### Formula

$$F=D\land P,\qquad N=\begin{cases}0,&\text{initially}\\1,&\text{after segment 0}\\2,&\text{after the final flush}\end{cases}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $D$ | `stream_done`: no more text | False, then true | Public segmenter fixture |
| $P$ | `payload_arrived`: final request record | False until the last event | Same fixture |
| $F$ | Finalization permitted | True only when both are true | `maybe_finalize` |
| $N$ | Emitted segment count | 0, 1, then 2 | `segment_count` |

### The numbers on the stage

| Event | Buffer | Emitted segments | Result |
|---|---|---|---|
| Receive `Hello world.` | Empty | Segment 0, not final | Count 1 |
| Receive ` Tail piece` | ` Tail piece` | No new segment | Count 1 |
| Done, no payload | Unchanged | No flush, no result | Count 1 |
| Payload arrives | Empty | Segment 1, final | Count 2 |

### Separate production defaults · not fixture inputs

Production uses `min=8`, `max=40`, `first_min=4` and `first_wait=450 ms`. The maximum emits a bounded window and retains overflow. Punctuation triggers only at the stripped buffer's end after the minimum. The timeout belongs only to the first segment. Finalization still needs both conditions. For ordinary non-empty CJK text without whitespace, the current fallback returns one token rather than counting every character; this chapter does not generalize the English word count to that case.

### Next

Step 5 starts a public FakeTalker fixture with the same two segment IDs. Each segment produces two synthetic audio chunks before the final count result.

Sources: `sglang_omni/models/ming_omni/components/streaming_segmenter.py:40-59,129-288`; `sglang_omni/models/ming_omni/components/streaming_text.py:45-59,107-189`; `tests/unit_test/ming_omni/test_streaming_segmenter.py:71-153`. Pinned to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.

## Step 5 · Two segments become four audio chunks

> **In one line:** Public FakeTalker emits two 512-sample float32 waveforms per segment, then a count-only final result.

### On the stage

- This is a new public FakeTalker fixture with the same segment IDs 0 and 1. A **waveform** is the sequence of audio samples produced for one chunk. The fixture reports 44,100 samples per second and four bytes per float32 sample.
- Segment 0 produces chunk 0 and chunk 1. Segment 1 then produces chunk 2 and chunk 3. Their `segment_id` sequence is `[0,0,1,1]`, preserving the source of every chunk.
- Every chunk contains 512 samples and has a raw fixture size of `512×4=2048` bytes. The final card retains all four chunks before the result reports `audio_chunk_count=4` and `segment_count=2`. That result contains counts, not another waveform.

### Formula

$$N=2\times2=4,\qquad B=512\times4=2048\ \text{bytes}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $N$ | Total audio chunks | 4 | Two per segment |
| $B$ | Raw bytes per fixture waveform | 2,048 | 512 float32 samples |
| `segment_id` | Segment that produced a chunk | 0, 0, 1, 1 | Internal stream message |
| `audio_chunk_count` | Emitted non-empty waveform count | 4 | Final talker result |
| `segment_count` | Completed text segment count | 2 | Final talker result |

### The numbers on the stage

| Input | Operation | Result |
|---|---|---:|
| Two segments | $2\times2$ chunks | Four chunks |
| One fixture waveform | $512\times4$ bytes | 2,048 bytes |
| Four source IDs | Append in emission order | `[0,0,1,1]` |

### Source background · not drawn

The real talker processes its inbox serially and can start synthesizing a segment before the main payload arrives. Its final result follows its completion conditions and previously generated audio. Real chunks depend on latent generation, VAE output and silence holding; they have no fixed sample count or duration. The fixture's 512 samples and raw float32 bytes are not production measurements.

### Next

Step 6 follows these four internal chunks across the public SSE boundary. Internal IDs and timing metadata disappear; each audio delta becomes an independent WAV.

Sources: `sglang_omni/models/ming_omni/components/streaming_talker.py:188-242,247-407`; `tests/unit_test/ming_omni/test_streaming_talker.py:23-46,101-138`. Pinned to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.

## Step 6 · Each audio delta is a complete WAV

> **In one line:** Every SSE audio delta carries an independent 44,100 Hz WAV, so the caller joins decoded PCM samples.

### On the stage

- **SSE** delivers server-sent events. A **WAV** contains a 44-byte header followed by PCM16 samples in this response path. The four internal chunks still carry `segment_id` and `talker_first_audio_ms`.
- At the public boundary, `choices[0].delta.audio.id` is `audio-R` for request R, and `choices[0].delta.audio.data` contains base64 for one complete WAV. Internal segment IDs and timing metadata are not public SSE fields.
- Current source propagates 44,100 Hz into every WAV header. The fixture's 512 samples become `512×2=1024` PCM16 bytes; adding the 44-byte header gives 1,068 bytes per container. This is derived encoding arithmetic, not a measured base64 length.
- The caller decodes every WAV and concatenates `PCM0+PCM1+PCM2+PCM3`. Concatenating complete WAV byte strings would insert more headers into the sound stream.

### Formula

$$B_{\text{WAV}}=N_{\text{samples}}\times2+44=512\times2+44=1068\ \text{bytes}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $N_{\text{samples}}$ | Samples in one fixture chunk | 512 | Public FakeTalker |
| $2$ | Bytes per mono PCM16 sample | 2 | WAV encoder |
| $44$ | RIFF/WAVE header bytes | 44 | `encode_wav` |
| $B_{\text{WAV}}$ | Encoded bytes per fixture chunk | 1,068 | Derived container arithmetic |
| `delta.audio.data` | Base64 for one complete WAV | One per audio chunk | Chat SSE serializer |

### The numbers on the stage

| Chunk | PCM16 calculation | Header | Complete container |
|---|---:|---:|---:|
| WAV 0 | $512\times2=1024$ B | 44 B | 1,068 B |
| WAV 1 | $512\times2=1024$ B | 44 B | 1,068 B |
| WAV 2 | $512\times2=1024$ B | 44 B | 1,068 B |
| WAV 3 | $512\times2=1024$ B | 44 B | 1,068 B |

### Source background · not drawn

The SSE stream ends with an empty-delta `finish_reason` event and `[DONE]` after all expected terminal branches finish. Text and audio branches have no cross-branch ordering guarantee. Non-streaming chat uses `message.audio.data` instead of `delta.audio.data`. Current source writes 44,100 Hz, making the cookbook's 24 kHz-header warning stale at this pin. The 24,000 fallback still applies only when rate metadata is absent.

### Next

Step 7 returns to the historical measurements at c=4. The first-audio advantage disappears, while the throughput difference remains.

Sources: `sglang_omni/client/client.py:391-470,739-770,975-1078`; `sglang_omni/client/audio.py:240-280,416-424,498-500,659-673`; `sglang_omni/serve/openai_api.py:1297-1442`; `docs/cookbook/ming_omni.md:362-432,538-545`. Pinned to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.

## Step 7 · At c=4, streaming is later and still has lower throughput

> **In one line:** The historical c=4 pair puts streaming's first chunk 0.009 s later and its throughput 54.25% lower.

### On the stage

- **c=4** means four requests at a time. This is a new historical measurement row, not a timing measurement of fixture request R.
- The Step 1 recall retains the c=1 result: streaming's first chunk arrived 0.273 s earlier. The new c=4 time bars share a `0–1.4 s` scale. Streaming's first SSE audio chunk is 1.269 s; the non-streaming complete response is 1.260 s.
- The subtraction changes direction: `1.269−1.260=0.009 s later` for streaming. First chunk and complete response remain different milestones, and neither measures speaker onset.
- The throughput bars share a `0–3 completed requests/s` scale. Streaming completes 1.368 requests/s and non-streaming completes 2.990 requests/s. The final frame keeps the 54.25% throughput reduction and the caller's decoded-PCM join from Step 6. Phones use the equivalent `1−1.368÷2.990` form to keep "lower" beside the result.

### Formula

$$\Delta t=t_{\text{stream}}-t_{\text{full}},\qquad c_q=\frac{q_{\text{full}}-q_{\text{stream}}}{q_{\text{full}}}\times100\%$$

| Symbol | What it is | Value | Source |
|---|---|---:|---|
| $t_{\text{stream}}$ | Streaming first SSE audio chunk at c=4 | 1.269 s | Historical paired row |
| $t_{\text{full}}$ | Complete non-streaming response at c=4 | 1.260 s | Same row |
| $\Delta t$ | Streaming delay relative to that full response | 0.009 s | Subtraction |
| $q_{\text{stream}}$ | Streaming completed throughput at c=4 | 1.368 requests/s | Same row |
| $q_{\text{full}}$ | Non-streaming completed throughput at c=4 | 2.990 requests/s | Same row |
| $c_q$ | Throughput reduction relative to non-streaming | 54.25% | Division, rounded |

### The numbers on the stage

| Comparison | Substitution | Result |
|---|---|---:|
| Streaming delay at c=4 | $1.269-1.260$ | 0.009 s later |
| Lower throughput at c=4 | $(2.990-1.368)\div2.990\times100\%$ | 54.25% |

### Worked numbers behind the stage · from Step 1

The c=1 recall comes from Step 1: $0.509-0.236=0.273$ s earlier. Those two inputs appear on Step 1, not on this slide.

### Measurement boundary · not a rerun

The cookbook calls streaming a low-concurrency user-experience path and places the timing crossover around c≈4. These are directional H100-class PR/local-patch measurements with DB30 and matched settings. The source reports neither run count nor spread, and this chapter does not rerun them. The c=4 row does not establish an exact production crossover or speaker-onset latency.

### Next

This is the chapter's final step, and it closes the Ming-Omni part. Use the two rows to choose streaming when earlier first audio at low concurrency matters more than aggregate throughput. The caller still decodes each WAV and joins its PCM samples.

Sources: `docs/cookbook/ming_omni.md:461-517`. Pinned to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.
