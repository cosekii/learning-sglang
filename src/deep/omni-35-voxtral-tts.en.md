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
