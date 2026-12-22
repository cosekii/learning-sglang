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

## Step 3 · One hidden state becomes 37 codes

> **In one line:** A semantic argmax produces one code, while seven Euler updates and quantization produce the other 36.

### On the stage

- A **semantic code** can stop generation. The 36 **acoustic codes** carry sound detail. **Argmax** means choosing the entry with the largest score. An **Euler update** is one small move from noise toward the acoustic values.
- The semantic panel uses constructed scores `2:0.1, 3:0.9, 4:0.2`. The largest belongs to ID 3, so the semantic code is 3. This example explains the selection rule; it is not checkpoint output.
- The acoustic panel starts with noise and eight timesteps. Adjacent timestep pairs give `8−1=7` updates. The displayed sampled values `0.35` and `−0.6` are two constructed values after those updates.
- Quantization maps them to levels 14 and 4 among 21 levels. The implementation adds two to avoid the special-token IDs, giving acoustic codes 16 and 6. Only two of the 36 positions are shown. The final card combines one semantic code with 36 acoustic codes into a 37-code frame.

### Formula

$$s=\arg\max_i \ell_i,\qquad a=\operatorname{round}\left(\frac{x+1}{2}(L-1)\right)+2$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $\ell_i$ | Score for semantic ID $i$ | 0.1, 0.9, 0.2 for IDs 2, 3, 4 | Constructed scores |
| $s$ | Selected semantic code | 3 | `semantic_logit.argmax` |
| $x$ | Sampled acoustic value after seven updates | 0.35 and −0.6, two shown | Constructed post-update values |
| $L$ | Number of acoustic quantization levels | 21 | `acoustic_codebook_size` |
| $a$ | Offset acoustic code | 16 and 6, two shown | Quantization plus special-token offset |
| $2$ | Number of reserved special tokens | `empty_audio`, `end_audio` | `AudioSpecialTokens` |

### The numbers on the stage

| Input | Operation | Output |
|---|---|---|
| Semantic scores 0.1, 0.9, 0.2 | Choose the largest | Semantic code 3 |
| Eight timesteps | Count adjacent updates | $8−1=7$ |
| Sampled 0.35 | $\operatorname{round}(0.675\times20)+2$ | Acoustic code 16 |
| Sampled −0.6 | $\operatorname{round}(0.2\times20)+2$ | Acoustic code 6 |
| One semantic + 36 acoustic | Concatenate | One 37-code frame |

### Source background · not drawn

The acoustic transformer draws fresh Gaussian noise for each frame, applies classifier-free guidance during the seven updates, clamps the sampled values to `[-1,1]`, then quantizes and adds the offset. The constructed post-update values explain only the final arithmetic; they do not claim that a checkpoint or a seeded run produces them. Temperature zero fixes semantic decoding but does not remove this acoustic noise.

### Next

Step 4 gives the semantic code to SGLang's stopping path while all 37 code embeddings feed the next step. EOS, finished and retracted rows leave no output.

Sources: `sglang_omni/models/voxtral_tts/model_config.py:31-39`; `sglang_omni/models/voxtral_tts/acoustic_transformer.py:294-354,422-501`; `sglang_omni/models/voxtral_tts/audio_tokenizer.py:592-652`. Pinned to `sglang-omni@188e164f0786ff38021d8c8a769c69587e40a498`.
