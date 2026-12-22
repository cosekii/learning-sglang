## Step 1 · Five frames carry 185 codes

> **In one line:** The first transport batch carries 185 codes and represents 400 ms of sound, without establishing first-audio latency.

### On the stage

- A **frame** is one row of 37 codes for one time slice. The **vocoder** turns code rows into sound. **PCM16** stores each sample as one signed 16-bit value. These names label the route that later steps open.
- The route starts with text and a named voice, then produces 37-code frames, a five-frame transport batch, vocoder output and PCM16. The request uses `stream=true` and `response_format=pcm`.
- Four frames contain `4×37=148` codes and still wait. The fifth completes `5×37=185` codes and sends them to the vocoder. Blue marks the waiting batch; orange marks the complete batch.
- At 80 ms per frame, the complete batch represents `5×80=400` ms of sound. The final line distinguishes that represented duration from first-audio latency, which this chapter does not measure.

### Formula

$$C=F\times37,\qquad T=F\times80\text{ ms}$$

$$f=\frac{24000}{240\times2\times2\times2\times1}=12.5\text{ frames/s}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $F$ | Frames in the current transport record | 4 while waiting, then 5 | `VoxtralStreamOutput.transport_frames` |
| $C$ | Codes in those frames | 148, then 185 | $F\times37$ |
| $T$ | Sound duration represented by the frames | 400 ms for five frames | $F\times80$ ms |
| $f$ | Codec frame rate | 12.5 frames/s | `AudioTokenizerArgs.frame_rate` |
| $24000$ | Audio samples per second | 24,000 | `sampling_rate` |
| $240$ | Input samples per pretransform patch | 240 | `pretransform_patch_size` |
| $2,2,2,1$ | Encoder time strides | Product 8 | `encoder_convs_strides_str` |

### The numbers on the stage

| Record | Substitution | Result |
|---|---|---:|
| Four frames wait | $4\times37$ | 148 codes |
| Five frames ship | $5\times37$ | 185 codes |
| Samples per frame | $24000\div12.5$ | 1,920 samples |
| Time per frame | $1000\div12.5$ | 80 ms |
| Sound in the batch | $5\times80$ | 400 ms |

### Measurement boundary · not drawn

Preprocessing, backbone execution, scheduling, transport and vocoder computation all take wall-clock time. The public unit test checks only when messages become eligible and what rows they contain. It does not measure any of those durations, so this slide makes no first-audio or chunk-latency claim.

### Next

Step 2 opens the request's named voice. Three placeholder IDs receive voice-specific vectors, and the voice joins the prefix-cache key.

Sources: `sglang_omni/models/voxtral_tts/model_config.py:31-39`; `sglang_omni/models/voxtral_tts/request_builders.py:98-150`; `sglang_omni/models/voxtral_tts/audio_tokenizer.py:38-68,109-113,592-608`; `tests/unit_test/voxtral_tts/test_pipeline.py:406-421`; `docs/cookbook/voxtral_tts.md:112-143`. Pinned to `sglang-omni@188e164f0786ff38021d8c8a769c69587e40a498`.

## Step 2 · Voice changes vectors and the cache key

> **In one line:** Three placeholder IDs receive voice-specific vectors, and the selected voice also changes the prefix-cache key.

### On the stage

- A **voice** is a named speaker style stored in the checkpoint. A **cache key** is the name used to find saved prefill work. Sharing that work is valid only when the actual input matches, not merely when integer IDs match.
- Both public constructed requests contain `[1,25,24,24,24,36,100,25]`. Three positions have ID 24. The first request selects `cheerful_female`; the second selects `neutral_female`.
- At the replacement phase, the first request's three placeholders become rows C0, C1 and C2. The second request's placeholders become N0, N1 and N2. C and N label the two voice sources; they are not checkpoint values printed by the test.
- The cache phase keeps the IDs unchanged but forms different `extra_key` values, labelled `voxtral_voice:A` and `voxtral_voice:B`. The real implementation stores a BLAKE2b digest of the voice name after the prefix, not the letters A or B.

### Formula

$$E_{p_i}\leftarrow V_{\text{voice}}[i],\qquad k=\text{"voxtral\_voice:"}+\operatorname{BLAKE2b}_{16}(\text{voice})$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $p_i$ | Position of placeholder $i$ | Three ID-24 positions | Public voice fixture |
| $E_{p_i}$ | Input embedding at that position | C rows or N rows | `build_prefill_input_embeds` |
| $V_{\text{voice}}$ | Selected voice embedding | Cheerful or neutral | `voice_embedding/*.pt` |
| $k$ | Prefix-cache namespace | Different for the two voices | `voice_cache_key` |
| $\operatorname{BLAKE2b}_{16}$ | Sixteen-byte voice-name digest | Written as A or B only on the slide | `hashlib.blake2b(digest_size=16)` |

### The numbers on the stage

| Input | Operation | Result |
|---|---|---|
| Eight integer IDs | Count ID 24 | Three voice placeholders |
| Three placeholders + cheerful voice | Replace with selected rows | C0, C1, C2 |
| Three placeholders + neutral voice | Replace with selected rows | N0, N1, N2 |
| Same IDs, different voice names | Namespace saved prefill | Different `extra_key` values |

### Source background · not drawn

An omitted or `default` voice becomes `cheerful_female`. The public test constructs both voice embeddings as `torch.ones(4,8)`, so its purpose is cache namespacing rather than proving different numerical embeddings. It asserts identical `origin_input_ids`, different `extra_key` values and selection of the cheerful embedding. Voice files supply at most four rows in that fixture; the model also handles prefill chunks by counting earlier ID-24 positions.

### Next

Step 3 follows one hidden state into two generation branches. One produces the semantic code; seven flow-matching updates shape the 36 acoustic codes.

Sources: `sglang_omni/models/voxtral_tts/request_builders.py:40-95`; `sglang_omni/models/voxtral_tts/model_runner.py:159-200`; `sglang_omni/models/voxtral_tts/pipeline/stages.py:49-133,202-222`; `tests/unit_test/voxtral_tts/test_pipeline.py:120-158`; `docs/cookbook/voxtral_tts.md:73-110`. Pinned to `sglang-omni@188e164f0786ff38021d8c8a769c69587e40a498`.
