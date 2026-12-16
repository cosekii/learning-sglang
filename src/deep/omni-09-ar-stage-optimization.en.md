## Step 1 · Three prompts repeat one reference encode

**One sentence.** Three different prompts reuse the same reference voice, so three separate encoder passes repeat about 750 ms of work before generation.

### On the stage

- A `reference encoder` turns the example voice into codes that the model can read. The three prompt texts differ, but all three cards name the same `voice.wav`.
- Each blue encoder bar represents one approximately 250 ms pass. A finished pass changes its `waiting` label to `codes A`, `codes B` or `codes C`. Three passes make approximately 750 ms of encoder work. The prompt texts and their order are constructed for this comparison.
- The bottom map names four waiting points in plain language: reusing a finished result, sharing a running encode, overlapping GPU and CPU work, and replaying recorded kernels. Later steps replace these descriptions with the implementation names.
- Blue marks encoder work. The map uses neutral outlines because it does not claim that any wait has been removed yet.

### Formula and symbols

$$T_{\mathrm{uncached}}=n\times t_{\mathrm{encode}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $n$ | Requests reusing one reference voice | Constructed here, 3 |
| $t_{\mathrm{encode}}$ | Approximate time for one MOSS reference encode | Public profile, about 250 ms |
| $T_{\mathrm{uncached}}$ | Encoder time for three independent passes | Calculated in this step |

### The numbers on the stage

$$T_{\mathrm{uncached}}=3\times250\ \text{ms}=750\ \text{ms}$$

The 250 ms input is already approximate, so the 750 ms total is approximate too. This arithmetic counts repeated encoder work only. It excludes preprocessing, AR generation, vocoder work and communication.

### Next

The first map entry keeps a finished encoder result. The next step shows the exact identity that lets later requests reuse it safely.

Sources: `Awesome-ML-SYS-Tutorial/sglang/sglang-omni/moss-tts-local-v15-blog-zh.md:54-58`; `sglang_omni/models/moss_tts/reference_encoder.py:110-143`.

## Step 2 · Reuse a finished result through an exact key

**One sentence.** The first encode stores its codes under the full input and encoder identity, so the next two matching requests load copies instead of running the encoder again.

### On the stage

- `Cache` means a saved output found by a key. `K` names that exact key: model, model version, encoder settings, result type, audio content and encode choices must all match. Encode choices are options that can change the resulting codes.
- The prompt text is absent from this reference-encoder key. A, B and C can have different prompts because the cached object describes only the shared reference voice and the encoder that converted it.
- A is a `miss`: no stored value exists, so the encoder runs once and A's row changes to `cache[K] = codes`. Only then do B and C appear as `hits`: they copy `cache[K]` without another GPU encode. The `stats:` line counts them as each request resolves: `misses 1`, then `hits 1`, then `hits 2`. These are the service's own counters, reported by `stats()` together with `merged`, `entries`, `bytes` and `evictions`.
- Blue marks GPU encoder work. Orange marks the saved-code path. Loading still has host and transfer costs; the bars compare GPU encode time only, not whole-request latency.
- Each load returns a copy. A caller changing its output cannot mutate the cached tensor seen by another caller.
- The bottom strip bounds the cache. Every stage cache is a `StageOutputCache`, an LRU list: reads and writes move an entry to the recent end, and a write that crosses the size or byte budget evicts from the untouched end first. `LRU` means the longest-untouched entry leaves first. The reference-encode service defaults to 256 entries and 64 MB; the process-wide voice cache for uploaded-speaker artifacts defaults to 512 MB.
- `clear_voice` removes every entry of one voice from that voice cache. The server calls it when an uploaded voice is replaced or deleted, so a stale voice cannot be served from cache.

### Formula and symbols

$$T_{\mathrm{cached}}=m\times t_{\mathrm{encode}},\qquad S=T_{\mathrm{uncached}}-T_{\mathrm{cached}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $m$ | Cache misses that must run the encoder | This example, 1 |
| $t_{\mathrm{encode}}$ | Approximate time per reference encode | Step 1, 250 ms |
| $T_{\mathrm{cached}}$ | GPU encode time with one miss and two hits | Calculated here |
| $T_{\mathrm{uncached}}$ | GPU encode time for three separate passes | Step 1, 750 ms |
| $S$ | Repeated GPU encode time skipped by the cache | Calculated here |

### The numbers on the stage

$$T_{\mathrm{cached}}=1\times250=250\ \text{ms}$$

$$S=750-250=500\ \text{ms}$$

The two hits are counted as two cache hits, not as two 250 ms encodes. The 500 ms is an approximate avoided GPU-work total for this constructed sequence, not a promised end-to-end speedup.

### Next

A warm cache helps only after the first result exists. The next step puts all three requests before that first result and shares the encode already in flight.

Sources: `sglang_omni/scheduling/reference_encoder.py:24-35,84-119,144-168,344-429`; `sglang_omni/scheduling/stage_cache.py:103-187`; `sglang_omni/scheduling/speaker_cache.py:13,25-83`; `sglang_omni/serve/speech_voices.py:300-345`; `sglang_omni/models/moss_tts/reference_encoder.py:74-105`; `tests/unit_test/scheduling/test_reference_encoder.py:85-119,182-193`.

## Step 3 · Share one encode already in flight

**One sentence.** Three callers share one encode, a leader failure wakes its followers and opens the way for a later leader, and a follower timeout leaves that leader running.

### On the stage

- `Single-flight` means that callers with the same key share one unfinished encode. The `leader` runs it. B and C join A's future in separate phases. A then writes `cache[K] = codes`, and only after that do the followers' labels change from waiting to loading their own copies.
- All three requests arrive while the cache is empty. There is no finished result to hit, so the successful run ends with `misses=1`, `merged=2`, `hits=0`. `Merged` counts the two followers that joined the leader. The right panel's stats line shows these counters changing as each caller arrives: A's miss, then B's merge, then C's.
- The first left panel is a counterfactual with three independent calls and batching off. The first right panel uses single-flight. Both use the same 250 ms scale. Blue bars are GPU encode work. Orange bars are followers waiting and then copying A's result, not extra GPU work. The GPU-work totals sum only the blue bars in this successful comparison.
- After the successful summary, the left panel starts a separate leader-failure run. A fails while `inflight[K]` still holds A and B and C wait. The next phase removes `inflight[K]`, sets `failed=1`, and wakes B and C. Each follower then raises a fresh exception derived from A's failure through `fresh_exception(exc)`, not the same exception object. In the final phase, later caller D is the new leader and `inflight[K]=D`. D is a new caller, not an automatic retry or promotion of B or C.
- The right panel then starts a separate follower-timeout run. Only B gets `TimeoutError` while A keeps encoding and C keeps waiting. At that moment, `inflight[K]` still holds A. The next phase shows A storing the codes and C loading a copy while B remains timed out. B's timeout does not cancel A, remove A's in-flight entry, or increment `failed`.
- Red bars mark a failed leader, followers woken by its exception, or B's own timeout. They are distinct from orange waiting and copying bars.
- MOSS's own batch encoder can also deduplicate identical identifiers within one batch. This step isolates the generic service's single-flight rule by turning that separate batch path off.

### Formula and symbols

$$W_{\mathrm{single\!-\!flight}}=l\times t_{\mathrm{encode}},\qquad f=n-l$$

| Symbol | Meaning | Source |
|---|---|---|
| $l$ | Leaders that execute the encode | This cold-cache example, 1 |
| $n$ | Matching callers arriving before completion | Step 1, 3 |
| $f$ | Followers merged into the running encode | Calculated here, 2 |
| $t_{\mathrm{encode}}$ | Approximate leader encode time | Step 1, 250 ms |
| $W_{\mathrm{single\!-\!flight}}$ | GPU encode work after single-flight | Calculated here |

### The numbers on the stage

$$f=3-1=2,\qquad W_{\mathrm{single\!-\!flight}}=1\times250=250\ \text{ms}$$

Three independent calls would do $3\times250=750$ ms of GPU encode work. Single-flight does not make the two followers return early: they still wait for the leader. It removes duplicate execution, and later requests can use Step 2's completed cache entry. This formula covers only the successful cold-cache comparison. The two failure runs do not show GPU-work totals.

### Next

The encoder no longer repeats the same work. The AR loop has a different wait: the CPU finishes one step while the GPU could begin the next.

Sources: <code>sglang_omni/scheduling/<wbr>reference_encoder.py:361-413</code>, especially follower timeout and fresh follower rethrows at `:381-390`, and leader-failure removal, counter and exception at `:404-410`; <code>tests/unit_test/scheduling/<wbr>test_<wbr>reference_encoder.py:<wbr>131-179,210-260,301-327</code>; <code>sglang_omni/models/moss_tts/<wbr>reference_encoder.py:113-143</code>.

## Step 4 · Launch the next step before resolving the previous one

**One sentence.** Async decode keeps one step in flight: the scheduler launches step N, then resolves step N−1 while that GPU work can still be running.

### On the stage

- `N` means the next decode step and `N−1` means the step before it. `Launch` queues that GPU work, publishes its resolve payload and records a completion event without waiting. It does not claim that two GPU steps execute simultaneously.
- `Resolve` checks that event, collects each request's new token or frame, finishes sampling and emits that output downstream. On the SGLang backend an output processor packs each request's new token into a per-request `RequestOutput(request_id, data=token_id, finished, extra)`; that object is what travels downstream. If the event is not ready, resolve synchronizes instead of overlapping.
- `SYNC` runs launch and resolve for one step before starting the next. `ASYNC` first shows `launch(N−1)`, then places `launch(N)` and `resolve N−1` on the two rows together. The ready event produces a visible `RequestOutput` carrying `token N−1` downstream before `resolve N` appears. The same blue GPU and orange CPU blocks appear in both panels.
- Step N still consumes step N−1's output in GPU stream order. Async decode moves the CPU's result handling later; it does not reverse that model dependency. The event tells the CPU when the earlier result is safe to resolve.
- The shaded overlap is a possible ordering, not a measured duration. The diagram does not show a D2H copy: MOSS-TTS-Local resolves from a device-side snapshot, while Higgs can use a pinned host staging buffer.
- Async decode changes the schedule, not the model math. MOSS-TTS-Local currently defaults it off, and its public measurements report performance within session noise rather than a guaranteed speedup.

### Formula and symbols

$$I_{\mathrm{overlap}}=I_{\mathrm{launch},N}\cap I_{\mathrm{resolve},N-1}$$

| Symbol | Meaning | Source |
|---|---|---|
| $I_{\mathrm{launch},N}$ | Time interval in which step N is launched and runs on the GPU | Constructed ordering on the stage |
| $I_{\mathrm{resolve},N-1}$ | Interval in which the CPU resolves step N−1 | Constructed ordering on the stage |
| $I_{\mathrm{overlap}}$ | Time when those two intervals can coexist | The async panel |

### The numbers on the stage

This step assigns no milliseconds. It shows only the order `launch(N)` before `resolve(N−1)`. The scheduler holds the newly launched step as pending, then resolves the previous pending step. Empty batches, ineligible batches and batches below the configured threshold use the synchronous path after draining any pending step.

### Next

Overlap can hide some CPU waiting without removing GPU work. The next mechanism reduces the CPU launches that submit the audio encoder's kernels.

Sources: `sglang_omni/model_runner/base.py:137-166,502-516,577-605`; `sglang_omni/scheduling/omni_scheduler.py:5125-5197`; <code>sglang_omni/scheduling/<wbr>sglang_backend/output_processor.py:23-68</code>; `sglang_omni/models/moss_tts_local/stages.py:326-346`; `Awesome-ML-SYS-Tutorial/sglang/sglang-omni/moss-tts-local-v15-blog-zh.md:210-216`.

## Step 5 · Warm up, capture, then publish or clear

**One sentence.** The audio encoder runs three ordinary warmups and a fourth run under capture for each bucket, publishes only after the default capture sequence succeeds, and clears every captured entry after a handled capture failure.

### On the stage

- `Capture` means recording one run as a CUDA graph. `Publish` means the encoder installs `AudioLayerGraphRunner` and `GraphedLayerStack`, so later calls can select a graph. Learning SGLang Ch. 11 Steps 6–7 introduced recording and replay; this slide adds the lifecycle between them.
- The startup check requires `enable_layer_cuda_graph = true`, a CUDA device and supported packed attention. Packed attention is the attention implementation used by this captured layer stack; it is available for CUDA with fp16 or bf16. The low-level constructor option defaults off; the shipped Qwen stage configurations used here enable it. An ineligible encoder does not build this graph runner and keeps its original layers.
- A `bucket` is one captured input size. In the success run, `WARMUP_ITERATIONS = 3` produces three ordinary `run_layers` calls for bucket 128. Their outputs are discarded. `run 4 · CAPTURE` is a separate fourth `run_layers` call under `torch.cuda.CUDAGraph`, not a fourth warmup.
- A successful bucket capture inserts `graphs[bucket]`; the 128 example first becomes `graphs = {128}`. The default sequence continues through 128, 256, 512, 1024, 2048 and 4096. Only after `capture_all()` returns with usable graphs does the encoder publish the runner and wrapper. The final `many dispatches → 1 graph replay` applies after that publication; the kernels and model math stay unchanged.
- The right panel is a separate constructed run, not a continuation of the published success run. Buckets 128, 256 and 512 have already been inserted. Bucket 1024 then raises inside the `try` in `capture()`, after its three warmups. The `except` path returns `None`; `capture_all()` receives `None`, sets `disabled_reason`, calls `graphs.clear()` and skips 2048 and 4096. The graph count changes from three to zero, including the old entries.
- That handled failure prevents publication. The original tower stays eager because `GraphedLayerStack` was never installed. This differs from a later request-level replay decline, which the next step covers. The slide also does not claim that setup errors outside `capture()`'s `try`, or exceptions during actual replay, become an eager retry.

### Formula and symbols

$$R=W+1,\qquad G_s=6,\qquad G_f=0,\qquad D_{\mathrm{graph}}=1$$

| Symbol | Meaning | Source |
|---|---|---|
| $W$ | Ordinary warmup calls per bucket | `WARMUP_ITERATIONS = 3` |
| $R$ | Total `run_layers` calls per successfully captured bucket | Three warmups plus one capture run |
| $G_s$ | Entries after the successful default sequence | Six default buckets |
| $G_f$ | Entries after the constructed handled failure | `graphs.clear()` |
| $D_{\mathrm{graph}}$ | Graph submissions for one matching layer-stack replay | Published success panel |

### The numbers on the stage

$$R=3+1=4,\qquad 6\times4=24\ \text{successful startup calls}$$

The 24 calls comprise 18 warmup calls and six capture calls. This is a call count, not a timing result. In the failure run, three earlier bucket entries are cleared when 1024 fails. `has_graphs` also requires `disabled_reason = None`, so the cleared, disabled runner cannot publish. Input copies and metadata updates still surround a later replay, so $D_{\mathrm{graph}}=1$ is not an end-to-end launch count.

### Next

Publication makes the graphs available, but each request still needs the right process, device, segments, bucket and segment slots. The next step checks those conditions before the 300-token replay.

Sources: Learning SGLang Ch. 11 Steps 6–7; `sglang_omni/models/qwen3_omni/`:

- `components/audio_layer_graph.py:22-32,86-120,171-217`
- `components/audio_encoder.py:170-197,200-268`
- `components/packed_attention.py:16-29`
- `config.py:120-131,546-556`

## Step 6 · Select a token bucket and crop the padding

**One sentence.** A 300-token input selects the smallest sufficient captured bucket, 512, pads 212 positions in separate attention windows, replays and returns only the first 300 outputs.

### On the stage

- A `token bucket` is one captured input size. The six default graphs have 128, 256, 512, 1024, 2048 and 4096 tokens. This 300-token example selects the 512-token graph.
- Blue positions are the 300 real tokens. Grey positions are the 212 zero-filled padding positions. Orange marks the selected graph.
- The input becomes `300 real + 212 zeros = 512 positions`, then replays. Real and padded positions are processed apart, so real outputs cannot read padding.
- The returned slice is `output[:300]`. Padding computes extra positions, but those positions do not become outputs for this request.
- The stage shows two eager-fallback cases: no matching graph, or more than 4096 tokens.

### Implementation boundaries · not drawn

- A `segment` is one contiguous attention window. A `segment slot` is one captured space for such a window. The implementation copies real hidden states into the captured buffer, zeros the remainder, and updates segment boundaries. Padding forms its own attention windows. The selector also checks that the real and padding windows fit the captured slots.
- The implementation declines replay for five cases: inputs above 4096 tokens, invalid segments, insufficient segment slots, a device or process mismatch, and unavailable capture. Only the token-limit case and the generic `no matching graph` outcome appear on this slide; the other rules are implementation background, not visible objects.

### Formula and symbols

$$b=\min\{b_i\mid b_i\geq n\},\qquad p=b-n$$

| Symbol | Meaning | Source |
|---|---|---|
| $n$ | Real input tokens | Constructed here, 300 |
| $b_i$ | One captured bucket size | `DEFAULT_TOKEN_BUCKETS` |
| $b$ | Smallest sufficient selected bucket | This example, 512 |
| $p$ | Zero-filled positions before replay | Calculated here, 212 |

### The numbers on the stage

$$b=\min\{512,1024,2048,4096\}=512$$

$$p=512-300=212$$

These equations cover only the visible token-size choice. The other eligibility checks stay in `Implementation boundaries · not drawn`. The arithmetic describes shape, not a latency measurement.

### Next

The four mechanisms now have distinct jobs and limits. The last step places them on one map and follows the frames into the vocoder.

Sources:

- <code>sglang_omni/models/qwen3_omni/<wbr>components/</code>: <code>audio_layer_graph.py:22-23,223-275</code>
- <code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_audio_layer_graph.py:105-154</code>

## Step 7 · Follow the frames into the vocoder

**One sentence.** The four mechanisms address different waits; after AR produces frames, the vocoder must turn every ten frames into the next 800 ms sound chunk before playback runs out.

### On the stage

- `Cache` removes a repeated finished encode when the full key matches. Different reference audio has a different input key and misses. The cache is bounded, so an old entry can also leave through LRU eviction before any later request asks for it.
- `Single-flight` removes duplicate execution while one encode is still running. B and C still wait for A before loading their copies.
- `Async decode` can overlap launch N with resolve N−1. It changes ordering, not the amount of model work.
- `CUDA graph` replays a recorded layer stack for a fixed bucket and falls back to eager execution when no graph fits.
- These mechanisms are not promised as one combined model configuration. Steps 1–4 use MOSS-TTS and the generic reference service; Steps 5–6 use Qwen3-Omni's audio encoder.
- A `vocoder` turns codec frames into sound. AR first produces ten frames. The frames then change to `sent` while the vocoder changes from `waiting` to `decoding`; only the next phase marks the vocoder `decoded` and produces `800 ms sound · ready`. Learning SGLang Ch. 20 Steps 1–3 established that ten Qwen frames make one 800 ms chunk. The player needs the next chunk before the current chunk ends.
- Blue marks frames and sound. Orange marks the playback deadline. The final question asks how the vocoder meets that deadline; this chapter does not claim it already does.

### Formula and symbols

$$C=f\times d$$

| Symbol | Meaning | Source |
|---|---|---|
| $f$ | Codec frames in one sound chunk | Learning SGLang Ch. 20, 10 |
| $d$ | Sound duration represented by one frame | Derived here, 80 ms |
| $C$ | Duration of the chunk the vocoder must produce | Learning SGLang Ch. 20, 800 ms |

### The numbers on the stage

$$d=800\ \text{ms}\div10=80\ \text{ms per frame}$$

$$C=10\times80\ \text{ms}=800\ \text{ms}$$

These are playback durations, not vocoder compute times. If a vocoder call arrives after the preceding 800 ms chunk ends, the player has a silent gap as measured in Chapter 8 Step 3.

### Next

The next chapter examines cross-request batching, retained codec state and vocoder CUDA graphs against this playback line. It will measure each change instead of combining their effects into an unsupported speedup.

Sources: Steps 1–6 in this chapter; Learning SGLang Ch. 20 Steps 1–3; `docs/plan-omni.md` chapter 10.
