## Step 1 · Five frames carry 185 codes

> **In one line:** The vocoder can start with five frames instead of waiting for the whole request; that batch represents 400 ms, not a latency measurement.

### On the stage

- A **frame** is one row of 37 codes for one time slice. The **vocoder** turns code rows into sound. **PCM16** stores each sample as one signed 16-bit value. These names label the route that later steps open.
- The route starts with text and a named voice, then produces 37-code frames, a five-frame transport batch, vocoder output and PCM16. Request R uses `stream=true`, meaning chunks arrive as generation produces them, and `response_format=pcm`, meaning raw sound bytes. The vocoder is the consumer that can start before every frame exists.
- Four frames contain `4×37=148` codes and still wait because they are below the five-frame threshold. The fifth completes `5×37=185` codes and sends them to the vocoder. The final card retains the earlier 148-code wait beside the completed batch. Blue marks the waiting batch; orange marks the complete batch.
- At 80 ms per frame, the complete batch represents `5×80=400` ms of sound. The final line distinguishes that represented duration from first-audio latency, which this chapter does not measure.

### Formula

$$C=F\times37,\qquad T=F\times80\text{ ms}$$

| Symbol | What it is | Value | Source |
|---|---|---:|---|
| $F$ | Frames in the current transport record | 4 while waiting, then 5 | `VoxtralStreamOutput.transport_frames` |
| $C$ | Codes in those frames | 148, then 185 | $F\times37$ |
| $T$ | Sound duration represented by the frames | 400 ms for five frames | $F\times80$ ms |

### The numbers on the stage

| Record | Substitution | Result |
|---|---|---:|
| Four frames wait | $4\times37$ | 148 codes |
| Five frames ship | $5\times37$ | 185 codes |
| Sound in the batch | $5\times80$ | 400 ms |

### Derived · not drawn

The stage states the resulting 80 ms frame duration. These source inputs derive it but do not appear on the stage:

$$f=\frac{24000}{240\times2\times2\times2\times1}=12.5\text{ frames/s}$$

| Input | Meaning | Substitution and result |
|---|---|---|
| $24000$ | `sampling_rate` | 24,000 audio samples per second |
| $240$ | `pretransform_patch_size` | 240 input samples per patch |
| $2,2,2,1$ | `encoder_convs_strides_str` | Product 8 |
| $f$ | `AudioTokenizerArgs.frame_rate` | $24000\div(240\times8)=12.5$ frames/s |
| Samples per frame | $24000\div f$ | 1,920 samples |
| Time per frame | $1000\div f$ | 80 ms |

### Measurement boundary · not drawn

Preprocessing, backbone execution, scheduling, transport and vocoder computation all take wall-clock time. The public unit test checks only when messages become eligible and what rows they contain. It does not measure any of those durations, so this slide makes no first-audio or chunk-latency claim.

### Next

Step 2 starts a labelled two-request voice fixture. Three placeholder IDs receive voice-specific vectors, and the voice joins the prefix-cache key.

Sources: `sglang_omni/models/voxtral_tts/model_config.py:31-39`; `sglang_omni/models/voxtral_tts/request_builders.py:98-150`; `sglang_omni/models/voxtral_tts/audio_tokenizer.py:38-68,109-113,592-608`; `tests/unit_test/voxtral_tts/test_pipeline.py:406-421`; `docs/cookbook/voxtral_tts.md:112-143`. Pinned to `sglang-omni@188e164f0786ff38021d8c8a769c69587e40a498`.

## Step 2 · Voice changes vectors and the cache key

> **In one line:** A new two-request fixture shows three placeholders receiving voice-specific vectors and different prefix-cache keys.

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

- A **hidden state** is the backbone vector that feeds both generation branches. A **semantic code** can stop generation. The 36 **acoustic codes** carry sound detail. **Argmax** means choosing the entry with the largest score. An **Euler update** is one small move from noise toward the acoustic values.
- The semantic panel uses constructed scores `2:0.1, 3:0.9, 4:0.2`. The largest belongs to ID 3, so the semantic code is 3. This example explains the selection rule; it is not checkpoint output.
- The acoustic panel first shows constructed noise `x₀=−0.6`, then the same record after seven updates as `x₇=0.35`. Eight time points give `8−1=7` adjacent updates. The animation changes that value's record rather than revealing only a final result.
- Quantization substitutes `round(((0.35+1)÷2)×20)=14`. The implementation adds two because IDs 0 and 1 are reserved for special tokens, giving acoustic code 16. Only one of the 36 positions is shown. The final card combines one semantic code with 36 acoustic codes into a 37-code frame.

### Formula

$$s=\arg\max_i \ell_i,\qquad a=\operatorname{round}\left(\frac{x+1}{2}(L-1)\right)+2$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $\ell_i$ | Score for semantic ID $i$ | 0.1, 0.9, 0.2 for IDs 2, 3, 4 | Constructed scores |
| $s$ | Selected semantic code | 3 | `semantic_logit.argmax` |
| $x$ | Sampled acoustic value after seven updates | 0.35, one shown | Constructed post-update value |
| $L$ | Number of acoustic quantization levels | 21 | `acoustic_codebook_size` |
| $a$ | Offset acoustic code | 16, one shown | Quantization plus special-token offset |
| $2$ | Number of reserved special tokens | `empty_audio`, `end_audio` | `AudioSpecialTokens` |

### The numbers on the stage

| Input | Operation | Output |
|---|---|---|
| Semantic scores 0.1, 0.9, 0.2 | Choose the largest | Semantic code 3 |
| Eight time points | Count adjacent updates | $8−1=7$ |
| Sampled 0.35 | $\operatorname{round}(0.675\times20)+2$ | Acoustic code 16 |
| One semantic + 36 acoustic | Concatenate | One 37-code frame |

### Source background · not drawn

The acoustic transformer draws fresh Gaussian noise for each frame, applies classifier-free guidance during the seven updates, clamps the sampled values to `[-1,1]`, then quantizes and adds the offset. The constructed start and end values explain only the final arithmetic; they do not claim that a checkpoint or a seeded run produces them. Temperature zero fixes semantic decoding but does not remove this acoustic noise.

### Selection boundaries · not drawn

The semantic codebook is fixed and non-empty, so `argmax` never receives an empty candidate set here. With constructed scores `2:0.9, 3:0.9`, PyTorch `argmax` selects ID 2, the first maximal index. Quantization uses `torch.round`, which rounds halfway cases to even, so 13.5 becomes 14. These boundaries do not change the displayed code 3 or code 16.

### Next

Step 4 starts a new async fixture with semantic codes 11, 22 and 33. It gives the semantic code to SGLang's stopping path while all 37 code embeddings feed the next step.

Sources: `sglang_omni/models/voxtral_tts/model_config.py:31-39`; `sglang_omni/models/voxtral_tts/acoustic_transformer.py:294-354,422-501`; `sglang_omni/models/voxtral_tts/audio_tokenizer.py:592-652`. Pinned to `sglang-omni@188e164f0786ff38021d8c8a769c69587e40a498`.

## Step 4 · Active rows feed forward while EOS rows drop out

> **In one line:** An active row contributes all 37 code embeddings to the next step, while its semantic code controls stopping and skipped rows contribute nothing.

### On the stage

- This is a new public async fixture, independent of Step 3's code 3. It shows only semantic codes 11, 22 and 33 to keep request A's path readable. Every real row still has 37 codes. **Feedback** means combined code embeddings that the next backbone step reads. **Retracted** means removed from the active batch.
- Active request A collects semantic codes 11, then 22, then 33 in order. Its current semantic code also enters `next_token_ids`, the field SGLang uses for stopping and request accounting.
- The independent toy card constructs two of the 37 embeddings: `e(11)=[1,2]` and `e(12)=[3,4]`. Their sum `[4,6]` demonstrates that embeddings, not raw code IDs, combine into the next input. The two-of-37 qualifier remains visible on phones.
- Request B waits for its first code, then that first code is EOS. B is the fixture's EOS/finished request; C is its retracted request. B never accepts an earlier code, so its zero output and stream rows match the fixture. B and C have zero output rows, zero stream rows and zero pending feedback rows; A stays active beside them. The final panel retains `retracted = removed from active batch`.

### Formula

$$f=\sum_{j=1}^{37}e(c_j),\qquad c_1\in\text{next\_token\_ids}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $c_j$ | Code at position $j$ in one active frame | Semantic codes 11, 22, 33 across three steps | Public async fixture |
| $e(c_j)$ | Embedding of that code | Toy values [1,2] and [3,4], two shown | Constructed miniature |
| $f$ | Feedback vector for the next step | [4,6] in the miniature | `audio_token_embedding(...).sum(dim=1)` |
| $c_1$ | Semantic code used by SGLang | 11, then 22, then 33 | `result.next_token_ids` |
| EOS | End-of-audio semantic ID | Ends output and feedback for that request | `AudioSpecialTokens.end_audio` |

### The numbers on the stage

| Request or input | Operation | Result |
|---|---|---|
| Active step 1 | Collect row and feedback | Semantic code 11 |
| Active step 2 | Append, do not replace | Codes [11,22] |
| Active step 3 | Append again | Codes [11,22,33] |
| Toy embeddings [1,2], [3,4] | Add corresponding entries | Feedback [4,6] |
| EOS, finished and retracted requests | Skip all three outputs | 0 output, 0 stream, 0 feedback |

### Source background · not drawn

Async decode can publish device-side feedback before host output collection. Host staging buffers are reused, so streamed rows are cloned before reuse. Resolving a finished or retracted request clears its pending feedback. The public fixture has two steps in flight and checks that the active request still receives 11, 22 and 33 in order. These are control-flow assertions, not latency measurements.

### Next

Step 5 starts another labelled transport fixture with values 0 through 6. Four rows wait, five rows send, two tail rows wait for finish, and the final flush releases them.

Sources: `sglang_omni/models/voxtral_tts/model_runner.py:69-147,202-270`; `tests/unit_test/voxtral_tts/test_pipeline.py:424-561`; `docs/cookbook/voxtral_tts.md:56-61`. Pinned to `sglang-omni@188e164f0786ff38021d8c8a769c69587e40a498`.

## Step 5 · Five frames send, then finish sends the tail

> **In one line:** The generation outbox sends at five pending frames and flushes any shorter tail once on finish.

### On the stage

- **Pending** means generated rows are still waiting in the outbox. **Flush** means sending every row still waiting. Every message targets the `vocoder`.
- This is a new public transport fixture with values 0 through 6, not the 11/22/33 async fixture. It starts with four pending semantic values `[0,1,2,3]`. Since `4<5`, no message appears. The fifth row completes `[0,1,2,3,4]`, so one message ships and pending becomes empty.
- Two later rows form pending tail `[5,6]`, which visibly waits because `2<5`. An explicit finish flush then sends them. A second flush finds no rows and sends nothing. The message counter therefore reaches two, not three.
- The main message contains `5×37=185` codes; the tail contains `2×37=74`. The final pending card retains both earlier waits, and every viewport keeps `transport 5 ≠ vocoder decode 5/25`.

### Formula

$$m=\mathbf{1}[p\geq5],\qquad r=\begin{cases}p,&m=0\\0,&m=1\end{cases},\qquad f=\mathbf{1}[\text{is\_final}\land r>0]$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $p$ | Pending rows before the ordinary call | 4, then 5, then a tail of 2 | Public transport fixture |
| $m$ | Ordinary message emitted | 0 below threshold, 1 at threshold | `VoxtralStreamOutput.__call__` |
| $r$ | Rows remaining after that call | 4, 0, 2, then 0 | Pending record after any ordinary flush |
| `is_final` | Explicit finish signal | False for ordinary arrivals, true for the tail flush | Public transport fixture |
| $f$ | Message emitted by the final flush | 1 only when rows remain | `VoxtralStreamOutput.flush` |
| $5$ | Transport threshold in frames | Five rows | `transport_frames` |
| $185$ | Codes in the main message | $5\times37$ | Frame width from Step 1 |
| $74$ | Codes in the tail message | $2\times37$ | Two remaining fixture rows |

### The numbers on the stage

| Event | Ordinary $m$ | Remaining $r$ | Final $f$ | Result |
|---|---:|---:|---:|---|
| Four rows arrive, not final | 0 | 4 | 0 | No message |
| Fifth row arrives, not final | 1 | 0 | 0 | Send `[0,1,2,3,4]` |
| Finish with two rows | 0 | 2 | 1 | Send `[5,6]` |
| Empty flush | 0 | 0 | 0 | No new message |

### Source background · not drawn

The fixture checks only the first codebook column, `[0,1,2,3,4]` and `[5,6]`. The real message contains full rows of 37 codes and metadata `{"modality":"audio_codes","stream":true}`. Flushing stacks the rows, clears pending and yields one `OutgoingMessage`. A short tail is allowed; five is a threshold, not a requirement to pad.

### Next

Step 6 starts a separate 20-frame backlog fixture and opens the vocoder's independent rules: five frames for initial readiness, 25 for later readiness, 25 old frames of context and bounded windows.

Sources: `sglang_omni/models/voxtral_tts/request_builders.py:98-150`; `tests/unit_test/voxtral_tts/test_pipeline.py:406-421`. Pinned to `sglang-omni@188e164f0786ff38021d8c8a769c69587e40a498`.

## Step 6 · Vocoder readiness and bounded windows

> **In one line:** Initial decode waits for five new frames, later decode waits for 25, and each bounded window can reread 25 old frames.

### On the stage

- **Ready** means enough new frames exist to decode. **Lead-in** means warmup or old frames included before the new work so the causal codec has context. It is not emitted again.
- Production uses three independent values: initial readiness 5, later readiness 25 and left context 25. A full window can contain `25 old + 50 new = 75` frames. The 50-frame limit applies per window, not to the whole final drain.
- This is a new public backlog fixture, separate from transport rows 0–6. It deliberately uses smaller test values: initial 2, steady chunk 3 and context 2. Twenty frames pass through windows of `[8,6,8,6]` frames. The rule cards also give 5 frames as 0.4 seconds and 25 as 2 seconds.
- The cards identify each window's members: warmup `f0,f0`, meaning the first frame repeated twice, plus new `f0…f5`; old `f4,f5` plus new `f6…f9`; old `f8,f9` plus new `f10…f15`; then old `f14,f15` plus new `f16…f19`. The first lead-in is warmup and later lead-ins are old frames.
- The window records start as waiting, then acquire their members in two groups while `emitted` advances from 0 to 10 to 20. The final sum `6+4+6+4=20` stays below the cards, so the backlog visibly drains without losing or repeating an input frame.

### Formula

$$W_i=L+N_i,\qquad \sum_i N_i=20$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $W_i$ | Frames in backlog window $i$ | 8, 6, 8, 6 | `build_window` and recorded public fixture |
| $L$ | Lead-in frames in the test | 2 | `left_context_frames=2`, with initial warmup |
| $N_i$ | New frames committed by window $i$ | 6, 4, 6, 4 | `new_frames` |
| $25$ | Production steady threshold and old-context cap | 25 each | `chunk_frames`, `left_context_frames` |
| $50$ | Maximum new frames in one production window | $2\times25$ | `total=min(...emitted+2*chunk_frames)` |

### The numbers on the stage

| Window | Lead-in | New | Total |
|---|---:|---:|---:|
| 0 | 2 warmup | 6 | 8 |
| 1 | 2 old | 4 | 6 |
| 2 | 2 old | 6 | 8 |
| 3 | 2 old | 4 | 6 |
| Sum | Not emitted again | $6+4+6+4=20$ | Backlog drained |

### Source background · not drawn

Readiness uses `new_frames>0` and either `is_final` or the relevant threshold. Therefore a final call can release a shorter tail. The production backlog limit is 75 frames including lead-in; graphs on CUDA are created for that maximum. CPU uses eager window decoding. The first five frames represent 400 ms and 25 represent two seconds, but neither is a delivery-time measurement.

### Next

Step 7 starts a new public causal fake-codec fixture. Its streamed chunks contain 12, 15 and 3 samples, and their actual concatenated values match full-utterance decoding.

Sources: `sglang_omni/models/voxtral_tts/vocoder.py:151-185,216-323`; `tests/unit_test/voxtral_tts/test_pipeline.py:369-403`. Pinned to `sglang-omni@188e164f0786ff38021d8c8a769c69587e40a498`.

## Step 7 · Reread context but emit each sample once

> **In one line:** The public fake codec emits 12, 15 and 3 samples in stream chunks, and their 30-sample concatenation equals full decoding.

### On the stage

- This is a new public causal fake-codec fixture, separate from the 20-frame backlog. It has ten frames, two codebooks and three samples per frame. **Causal** means each decoded value uses the current and previous input values. **Pre-fade** means before the first-ten-sample volume ramp; it does not name a different decoded sequence. The pre-fade full y sequence is `[33,43,54,65,76,87,98,109,120,131]`, with each value repeated three times.
- The first frame computes `10×3+3=33`. At the next window boundary, old values 5 and 6 are reread; new value 7 uses previous value 6, so `10×7+6=76`. This demonstrates why the old frame matters with two different values.
- Arrivals contain `1+3+5+1` real frames followed by EOS. The chunks show their pre-fade y values: `[33,43,54,65]×3=12`, `[76,87,98,109,120]×3=15`, then `[131]×3=3`. The final state retains `initial 1<2 waited` and `EOS added 0 frames`.
- The commit operation slices away lead-in samples before delivery. The streamed chunks therefore contain the same pre-fade y sequence as full decode, not merely the same count. The equality card stays hidden until all three chunks exist, then checks `12+15+3=30=10×3`.

### Formula

$$y_t=10v_t+p_t,\qquad p_0=v_0,\quad p_t=v_{t-1}\ (t>0)$$

$$N_{\text{stream}}=12+15+3=30=N_{\text{full}}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $v_t$ | First-codebook value at frame $t$ | 3 through 12 | Public fake-codec fixture |
| $p_t$ | Previous value used by the causal fake | 3 first; 6 at the shown boundary | `torch.cat([values[:1],values[:-1]])` |
| $y_t$ | Fake decoded value before repetition | 33 first; 76 at the boundary | $10v_t+p_t$ |
| $N_{\text{stream}}$ | Samples from all stream chunks | 12 + 15 + 3 = 30 | Public assertion |
| $N_{\text{full}}$ | Samples from full decoding | $10\times3=30$ | Same fixture |

### The numbers on the stage

| Arrival or operation | New frames emitted | Samples emitted |
|---|---:|---:|
| First 1 frame | 0, below initial 2 | 0 |
| Boundary: old 5,6; new 7 | $10\times7+6$ | 76, then repeated three times |
| Next 3 frames | 4 | $4\times3=12$ |
| Next 5 frames | 5 | $5\times3=15$ |
| EOS | 0 | No new chunk |
| Final flush with last frame | 1 | $1\times3=3$ |
| Concatenate | 10 | $12+15+3=30$, equal to full decode |

### Source background · not drawn

The real tokenizer subtracts the two-special-token offset before decoding. Each streaming window returns samples for its whole input, then `commit_window` selects only `new_frames×downsample_factor` after the lead-in offset. The public equality assertion uses `CausalFakeAudioTokenizer`; it proves this windowing and slicing logic, not numerical equality for Voxtral checkpoint weights. EOS ends ingestion and contributes no frame. Both routes then apply the same fade to the first 10 samples at the fake fixture's 1 kHz rate. Production fades 240 samples at 24 kHz. The shared fade preserves streamed/full equality.

### Next

Step 8 turns the resulting samples into caller-visible bytes. Raw PCM16 uses two bytes per sample, while WAV adds a 44-byte header.

Sources: `sglang_omni/models/voxtral_tts/vocoder.py:38-110,237-323`; `sglang_omni/models/voxtral_tts/audio_tokenizer.py:627-708`; `tests/unit_test/voxtral_tts/test_pipeline.py:296-366`. Pinned to `sglang-omni@188e164f0786ff38021d8c8a769c69587e40a498`.

## Step 8 · PCM16 bytes or a WAV container

> **In one line:** One second of mono PCM16 contains 48,000 bytes, and the implementation's WAV container adds a 44-byte header.

### On the stage

- This is a new one-second constructed byte example, separate from the fake-codec fixture. The two panels are alternative responses, not two outputs produced one after another.
- Route A streams raw PCM16. One second has 24,000 mono samples, each occupying two bytes, so the chunks total `24000×2=48000` bytes. That chunk-total statement remains visible on phones. The stream uses `audio/pcm` and reports `X-Sample-Rate:24000`, `X-Channels:1` and `X-Bit-Depth:16`.
- Route B uses this implementation's WAV writer to return one complete file. A **header** is the file details stored before the PCM16 samples. This writer's 44-byte header comprises 12 RIFF bytes, 24 format-chunk bytes and eight data-chunk bytes, giving `48000+44=48044` bytes. The derivation remains visible on phones; the caption does not generalize 44 bytes to every WAV writer.
- The closing record returns to the taught judgment rules: voice feeds `5×37=185` codes representing 400 ms, transport threshold 5 differs from decode readiness 5/25, reread context emits each new sample once, and represented time is not latency. The caller can check raw PCM bytes or this writer's WAV +44 bytes.

### Formula

$$B_{\text{PCM}}=n\times c\times\frac{16}{8},\qquad B_{\text{WAV}}=B_{\text{PCM}}+44$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $n$ | Samples in the constructed clip | 24,000 | One second at 24 kHz |
| $c$ | Audio channels | 1, mono | Default response |
| $16/8$ | Bytes per PCM16 sample | 2 | Signed 16-bit encoding |
| $B_{\text{PCM}}$ | Raw PCM16 bytes | 48,000 | `encode_pcm` |
| $44$ | WAV container overhead in bytes | 12 + 24 + 8 | `wav_from_pcm16` |
| $B_{\text{WAV}}$ | WAV file bytes | 48,044 | PCM payload plus header |

### The numbers on the stage

| Response | Substitution | Caller-visible total |
|---|---|---:|
| Raw PCM16 stream | $24000\times1\times2$ | 48,000 bytes across chunks |
| WAV header | $12+24+8$ | 44 bytes |
| Complete WAV file | $48000+44$ | 48,044 bytes |
| Opening transport batch | $5\times37$ | 185 codes, 400 ms represented |

### Encoding boundary · not drawn

Float samples are clipped to `[-1,1]`, multiplied by 32,767 and converted to signed 16-bit integers. Raw PCM has no container header. The shown WAV size covers this implementation's PCM16 writer, not every possible WAV file or compressed format. No real one-second synthesis runs here.

### Next

This is the chapter close. The reader can now trace text and voice into 37-code frames, separate transport from decode readiness, explain why reread context is not duplicate output, and check the caller's PCM or WAV byte count.

Sources: `sglang_omni/client/audio.py:240-286,371-379,416-460`; `sglang_omni/serve/openai_api.py:2356-2420`; `docs/cookbook/voxtral_tts.md:112-143`. Pinned to `sglang-omni@188e164f0786ff38021d8c8a769c69587e40a498`.
