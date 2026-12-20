## Step 1 · Two output layouts, one duration

> **In one line:** The same nine input frames produce two 360 ms outputs; content alignment places six zero frames before A0–A2 and leaves no slots for A3–A8.

### On the stage

- Magenta RT3 turns a music recording into accompaniment. Each `POST /v1/chat/completions` request sends one whole recording and returns one accompaniment file. Request 1 selects `STREAM`; request 2 leaves the setting unchosen and receives `CONTENT`. The music and other settings stay the same. `output_alignment` chooses where answers sit; `STREAM` and `CONTENT` are its two settings.
- A frame is 40 ms of sound, and each slot holds one frame. At is our label for the accompaniment computed from input frame t. The input row holds nine frames numbered 0 through 8, lasting 360 ms.
- In the stream row, answers A0 through A8 keep their own slots. A0 is the first real answer, not the dropped priming output. A blue swatch marks answer cards. Content is used when the request does not choose an alignment. Its default six-slot shift delays the accompaniment with the input. Six `0` cards appear first; a zero card contains only zero sound values, so it is silent. A grey swatch marks these cards.
- The animation then copies A0, A1 and A2 into content slots 6, 7 and 8. A3 through A8 keep an orange dashed outline in the final stream row because these nine content slots give them no destination. The orange dashed swatch beside the CONTENT warning names this state. They are not appended after the file.
- Both output rows contain nine frames and last 360 ms. Content begins with six zero frames: 240 ms of initial silence. A0–A2 follow as real answers. Only three answers have destinations.

### Formula · this nine-frame example only

These equations describe the stage's $N=9$ and $L=6$ case, where $N>L$. Do not apply them to shorter inputs.

$$D=N\times F=9\times40\ \mathrm{ms}=360\ \mathrm{ms}$$

$$S=L\times F=6\times40\ \mathrm{ms}=240\ \mathrm{ms}$$

$$X=L\times F=6\times40\ \mathrm{ms}=240\ \mathrm{ms}$$

$$K=N-L=9-6=3$$

| Symbol | Meaning | Value on stage | Source |
|---|---|---:|---|
| $N$ | Input frames and slots in each output | 9 | Public offline test |
| $F$ | Duration of one frame | 40 ms | `docs/cookbook/magenta_rt3.md:3,33` |
| $D$ | Duration of either output | 360 ms | $N\times F$ |
| $L$ | Leading zero frames added by content alignment | 6 | `CONTENT_LEAD_FRAMES` |
| $S$ | Initial silence from the six zero frames | 240 ms | $L\times F$ |
| $X$ | Additional content shift and public playback delay | 240 ms | $L\times F$ |
| $K$ | Answers with a content destination | 3 | $N-L$ |

### The numbers on the stage

| Quantity | Substitution | Result |
|---|---|---:|
| Stream output duration | $9\times40\ \mathrm{ms}$ | 360 ms |
| Content output duration | $9\times40\ \mathrm{ms}$ | 360 ms |
| Initial content silence | $6\ \mathrm{zero\ frames}\times40\ \mathrm{ms}$ | 240 ms |
| Additional content shift | $6\times40\ \mathrm{ms}$ | 240 ms |
| Answers copied into content | $9-6$ | A0, A1, A2 |
| Answers without a destination | $9-3$ | A3–A8 |

The returned content file has 240 ms of initial silence. Start the input and CONTENT together at 0 ms: CONTENT has silence for the first 240 ms, then real answer A0 starts. This delay is the public alignment rule; At names which input produced an answer, not the input position beside which that answer plays.

### Public evidence and scope

The public offline test constructs two `StagePayload` inputs rather than sending HTTP requests. It uses nine frames, checks that stream and content outputs both have shape `(9, 1920, 2)`, and checks that content slots 0–5 are zero. It compares content slots 6–8 with `live[1:4]`, the first three real answer frames (`test_offline_alignment.py:66-81`). The HTTP route and one-file-per-response drawing come from `docs/cookbook/magenta_rt3.md:75-103`.

The engine's `outputs[0]` is silent priming, and `align_output(output[1:], …)` drops it (`engine.py:159-165`; `offline.py:217`). A0 is `live[1]`, the first real answer, not that priming output. The cookbook's “7 silent frames” wording describes realtime playback delay and is inconsistent with this pinned offline test. This chapter follows the pinned test: the returned content file has six silent frames, 240 ms, before A0–A2.

A separate three-frame `align_output` test returns three silent frames, lasting 120 ms, and copies zero answers (`test_offline_alignment.py:84-87`). That short-input case is outside the worked formulas above; it does not produce 240 ms of silence or a negative answer count.

`align_output` returns its input unchanged in stream mode. In content mode it allocates the same shape, fills it with zeros and copies only the answer frames that fit after slot 6 (`offline.py:158-169`). The stage names those frames A0–A8 to make the copy visible. The test does not print these labels.

**Not expanded in this deep dive:** the raw priming output, the extra flush frame and `output[1:]` are not drawn on this slide. Step 2 uses them to explain why the output keeps this fixed shape. No Python test, server, model or GPU was run.

### Next

Step 2 keeps the same nine slots and opens the copy operation. It separates the discarded silent primer from real answer A0, then shows why content alignment copies A0–A2 without extending the file.

Sources on `sglang-omni@2fcc90876403dc35c801c28983109fe604983c69`: `docs/cookbook/magenta_rt3.md:3,33,37,75-103`; `sglang_omni/models/magenta_rt3/engine.py:159-165`; `sglang_omni/models/magenta_rt3/offline.py:38-44,158-169,172-226`; `tests/unit_test/magenta_rt3/test_offline_alignment.py:30-44,66-87`.

## Step 2 · Drop the primer, then copy what fits

> **In one line:** Ten engine outputs become nine after `output[1:]` drops silent primer P; content copies only A0–A2 into its nine preallocated slots.

### On the stage

- Step 1 used nine music frames. This step opens the work behind them: one empty input frame joins those nine frames, so the engine runs ten calls. The engine answers each input one call later. The empty frame therefore collects A8, the answer to the last music frame. It is not an eleventh output in the returned file.
- The raw engine row contains P followed by A0 through A8. P is the primer, the engine's first silent output. Its grey card uses the same silence colour as the zero cards below. Blue cards mark real answers.
- `output[1:]` means every card after P. P keeps its grey silence colour but gains a neutral strike-through when the slice discards it. The next row receives A0 through A8: ten raw frames become nine.
- CONTENT starts with nine slots. Six grey zero cards fill slots 0 through 5, leaving three slots for real answers. A0, A1 and A2 arrive in slots 6, 7 and 8, and those destination cards turn blue one at a time. The visible arithmetic is `6 silent + 3 answers = 9`.
- A3 through A8 change to orange dashed cards after the copy finishes. They remain in the row above, but no CONTENT destination exists for them. The nine output slots stay fixed; no tenth slot or later frames are added.
- The closing question points back to the ten engine calls: a shorter request has fewer calls, so which calls can it share with another request?

### Formula · this nine-frame example

$$E=N+F=9+1=10$$

$$T=E-P=10-1=9$$

$$K=\max(T-L,0)=\max(9-6,0)=3$$

| Symbol | Meaning | Value on stage | Source |
|---|---|---:|---|
| $N$ | Music input frames | 9 | Step 1 and the public offline test |
| $F$ | Empty flush input frames that collect the last answer | 1 | `offline.py:85-145`; `test_offline_alignment.py:30-44` |
| $P$ | Silent primer outputs dropped by the slice | 1 | `engine.py:159-165`; `offline.py:217` |
| $E$ | Raw engine outputs, including the primer | 10 | $N+F$ |
| $T$ | Frames after `output[1:]` | 9 | $E-P$ |
| $L$ | Leading content slots reserved for silence | 6 | `CONTENT_LEAD_FRAMES` |
| $K$ | Real answers that fit after the leading slots | 3 | $\max(T-L,0)$ |

### The numbers on the stage

| Operation | Substitution | Result |
|---|---|---|
| Raw engine calls | $9\ \mathrm{music}+1\ \mathrm{empty}$ | 10 calls and outputs |
| Slice | `output[1:]` | P leaves; A0–A8 stay in 9 slots |
| Content allocation | `zeros_like` on those 9 frames | 9 destination slots |
| Copy length | $\max(9-6,0)$ | 3 answers |
| Copy source | `source[:3]` | A0, A1, A2 |
| Copy destination | `dest[6:]` | slots 6, 7, 8 |
| Answers without a destination | A3–A8 | 6 answers |

P's neutral strike-through marks removal by the slice. Orange dashed outlines mark A3–A8 with no content destination. Blue always means a real answer; grey always means silence.

### Worked numbers behind the stage

The separate three-frame `align_output` test uses $T=3$ and $L=6$, so $K=\max(3-6,0)=0$. Its content result contains three silent frames and no copied answers. This short case is not drawn on the slide; it checks why the formula clamps the copy length at zero (`test_offline_alignment.py:84-87`).

### Public evidence and scope

`prepare_request` allocates one zero flush frame after the whole music frames. The public test builds the same shape by concatenating `torch.zeros(1, FRAME_SAMPLES, 2)` (`offline.py:85-145`; `test_offline_alignment.py:30-44`). The engine's first frame primes the encoder and yields silence (`engine.py:159-165`). The final call after that empty frame produces the answer to the last music frame.

`generate_batch` stores all ten raw outputs and calls `align_output(output[1:], …)`, which removes P before either alignment runs (`offline.py:172-217`). Stream alignment returns the nine-frame slice unchanged. Content alignment allocates `zeros_like(stream_output)` and assigns only the source frames that fit after slot 6 (`offline.py:158-169`). The public test confirms nine-frame shapes, six zero frames and content slots 6–8 equal to `live[1:4]` (`test_offline_alignment.py:66-81`).

**Not expanded in this deep dive:** WAV serialization. No Python test, server, model or GPU was run.

### Next

Step 3 gives one request nine music frames and another request three. It shows which engine calls they share, when the shorter request leaves, and why their aligned outputs keep different lengths.

Sources on `sglang-omni@2fcc90876403dc35c801c28983109fe604983c69`: `sglang_omni/models/magenta_rt3/engine.py:159-165`; `sglang_omni/models/magenta_rt3/offline.py:85-145,158-169,172-226`; `tests/unit_test/magenta_rt3/test_offline_alignment.py:30-44,66-87`.

## Step 3 · Share calls, keep separate outputs

> **In one line:** The three-frame request shares calls 0–3 with the nine-frame request, then leaves; batching uses ten engine calls, and the two outputs still contain three and nine frames.

### On the stage

- This is a constructed example with two non-empty requests. L has nine music frames and S has three. Each request adds its own empty flush frame, an audio frame filled with zeros that collects its last answer. L therefore makes 10 calls and S makes 4.
- Each column is one engine call for every request that still has that frame. Blue cards join both requests in one call. Calls 0–3 contain L and S. Calls 4–9 contain only L, marked orange. A grey dashed card means S has finished and supplies no input.
- The outputs do not pad S to L's length. S has four raw outputs and L has ten. Each request drops its own primer and applies its own alignment, leaving three aligned frames for S and nine for L.
- The final comparison draws 14 separate-call segments and 10 batched-call segments on one scale. Separate generation would use $10+4=14$ engine calls; the batch uses $\max(10,4)=10$. A raw result is one request's output from one call. All 14 raw results still exist, and the aligned outputs contain 9 L frames and 3 S frames. The slide makes no timing or speedup claim.
- Each aligned output returns to its own request. The closing question follows L: how do its nine aligned frames become the WAV file that the caller downloads?

### Formula · two non-empty requests

For request $i$, $N_i$ counts music frames. The flush adds $F=1$ input frame, and the slice later removes $P=1$ primer output.

$$C_i=N_i+F=N_i+1$$

$$B=\max(C_L,C_S)=\max(10,4)=10$$

$$A=C_L+C_S=10+4=14$$

$$G=A-B=14-10=4$$

$$O_i=C_i-P=N_i$$

A request participates in call $f$ exactly when $f<C_i$.

| Symbol | Meaning | Value on stage | Source |
|---|---|---:|---|
| $N_i$ | Music frames in request $i$ | $N_L=9$, $N_S=3$ | Constructed example |
| $F$ | Empty flush input frames per request | 1 | `offline.py:85-145` |
| $P$ | Primer outputs dropped per request | 1 | `engine.py:159-165`; `offline.py:217` |
| $C_i$ | Calls and raw outputs for request $i$ | $C_L=10$, $C_S=4$ | $N_i+F$ |
| $B$ | Engine calls in the batch | 10 | $\max(C_L,C_S)$ |
| $A$ | Engine calls for two separate batches | 14 | $C_L+C_S$ |
| $G$ | Fewer engine calls after batching | 4 | $A-B$ |
| $O_i$ | Aligned output frames for request $i$ | $O_L=9$, $O_S=3$ | $C_i-P$ |

### The numbers on the stage

| Quantity | Substitution | Result |
|---|---|---:|
| L calls | $9+1$ | 10 |
| S calls | $3+1$ | 4 |
| Shared calls | calls 0, 1, 2, 3 | 4 |
| L-only calls | calls 4, 5, 6, 7, 8, 9 | 6 |
| Separate engine calls | $10+4$ | 14 |
| Batched engine calls | $\max(10,4)$ | 10 |
| Fewer engine calls | $14-10$ | 4 |
| Per-row results | $10+4$, before or after batching | 14 |
| L aligned output | $10-1$ | 9 frames |
| S aligned output | $4-1$ | 3 frames |

### Public evidence and scope

`prepare_request` appends one zero flush frame to each recording (`offline.py:85-145`). `generate_batch` allocates an output tensor with each request's own `frame_count`. Its loop stops at the largest count, and its `positions` filter includes only requests with `frame_count > frame`. `engine.step` receives only those rows. Each result returns to the output slot belonging to that request (`offline.py:172-214`).

After all rows close, the code aligns each request separately with `align_output(output[1:], …)`. The slice removes one primer, and either alignment preserves the remaining frame count (`offline.py:158-169,215-217`). There is no padding to the longest request in the returned outputs.

The public test batches two nine-frame requests, not a nine-frame request with a three-frame request (`test_offline_alignment.py:30-44,66-81`). This different-length schedule is source-derived from the loop and filter, not a public test result or a timing measurement.

An empty payload list has no batch result here because `max(frame_counts)` would raise `ValueError`. A recording with zero audio frames is rejected before generation. The empty flush frame is a frame of audio zeros, not an empty payload list (`offline.py:121-145,194`).

**Not expanded in this deep dive:** WAV serialization and the HTTP audio response. Step 4 follows L's nine aligned frames through those transformations. No Python test, server, model, GPU or timing measurement was run.

### Next

Step 4 keeps L's nine aligned frames. It derives their PCM16 data bytes, the WAV header, the base64 string, and the caller's decoded `accompaniment.wav` file.

Sources on `sglang-omni@2fcc90876403dc35c801c28983109fe604983c69`: `sglang_omni/models/magenta_rt3/engine.py:159-165`; `sglang_omni/models/magenta_rt3/offline.py:85-145,158-169,172-226`; `tests/unit_test/magenta_rt3/test_offline_alignment.py:30-44,66-81`.

## Step 4 · Pack the frames into the response

> **In one line:** L's nine aligned frames contain 69,120 bytes of PCM16 data; a 44-byte header makes a 69,164-byte WAV file, whose base64 form has 92,220 characters.

### On the stage

- The chain starts with the same nine aligned L frames from Step 3. A sample is one sound measurement, and stereo means two channels. At 48,000 Hz, one 40 ms frame has $48,000\times0.040=1,920$ samples per channel. Nine frames have $9\times1,920=17,280$ samples per channel.
- `waveform_to_int16` converts the aligned waveform to PCM16. The stage calls these 16-bit integers and defines a bit as one 0 or 1, with 8 bits making 1 byte. Each value therefore takes 2 bytes. The nine frames contain 34,560 int16 values, or 69,120 data bytes.
- The relay reaches `Client`, a helper inside the server's API code. This server-internal helper is not the external cookbook caller. `Client.set_audio_data` receives the `audio_waveform_payload`: shape `[2, 17,280]`, dtype `float32`, sample rate 48,000 Hz. Float32 stores sound values as decimal numbers. This internal relay payload is not a WAV file or the final WAV byte layout.
- The same server-internal `Client.completion` calls `audio_to_base64`. Its `encode_wav` creates new interleaved PCM16 data and writes a 44-byte header before the 69,120 data bytes. The complete WAV file has 69,164 bytes.
- `audio_to_base64` turns every three WAV bytes into four text characters. Here $69,164=3\times23,054+2$, so 23,055 groups produce 92,220 characters. The final group needs one `=` padding character. The base64 text is about one-third longer than the WAV byte count. The server's non-streaming HTTP handler places the string at `choices[0].message.audio.data` in the JSON response.
- The external cookbook caller outside the server decodes that field and writes `accompaniment.wav`. The decoded file contains the same WAV bytes; base64 is transport text, not another audio format.
- The final handoff keeps L's WAV with the external cookbook caller, then introduces a **new constructed example A**, not L. It asks what stays stored for B when A's row closes. Ch.24 Step 1 answers that question; Steps 2–5 then show the acquisition reset, current-slot overwrites and stale-slot masks.

### Formula · the same nine stereo frames

$$P=N\times S=9\times1,920=17,280$$

$$V=N\times S\times C=9\times1,920\times2=34,560$$

$$B_{\mathrm{data}}=V\times b=34,560\times2=69,120\ \mathrm{bytes}$$

$$B_{\mathrm{wav}}=H+B_{\mathrm{data}}=44+69,120=69,164\ \mathrm{bytes}$$

$$B_{\mathrm{wav}}=3\times23,054+2$$

$$L_{64}=4\times(23,054+1)=4\times23,055=92,220\ \mathrm{characters}$$

| Symbol | Meaning | Value on stage | Source |
|---|---|---|---:|
| $N$ | Aligned frames in L's response | 9 | Step 3 |
| $S$ | Samples per channel in one 40 ms frame | 1,920 | $48,000\times0.040$ |
| $C$ | Audio channels | 2 | Stereo output |
| $P$ | Samples in one channel | 17,280 | $N\times S$ |
| $V$ | PCM16 values across both channels | 34,560 | $N\times S\times C$ |
| $b$ | Bytes per PCM16 value | 2 | 16 bits ÷ 8 |
| $H$ | WAV header bytes | 44 | `client/audio.py:257-279` |
| $B_{\mathrm{data}}$ | PCM16 data bytes | 69,120 | $V\times b$ |
| $B_{\mathrm{wav}}$ | Complete WAV bytes | 69,164 | $H+B_{\mathrm{data}}$ |
| $L_{64}$ | Base64 characters | 92,220 | $4\times(23,054+1)$; one `=` pad |

### The numbers on the stage

| Transformation | Substitution | Result |
|---|---|---:|
| Samples per channel | $9\times1,920$ | 17,280 |
| PCM16 values | $9\times1,920\times2$ | 34,560 |
| PCM16 data bytes | $34,560\times2$ | 69,120 bytes |
| WAV header plus data | $44+69,120$ | 69,164 bytes |
| Base64 groups | $69,164=3\times23,054+2$ | 23,055 groups, one `=` pad |
| Base64 length | $4\times23,055$ | 92,220 characters, about 4/3 the WAV byte count |
| WAV byte rate in the header | $48,000\times2\times16\div8$ | 192,000 bytes/s |
| WAV block alignment | $2\times16\div8$ | 4 bytes |

The header identifies `RIFF` and `WAVE`, PCM format 1, two channels, 48,000 Hz, 16 bits per sample, the byte rate, block alignment, and the 69,120-byte data size. The file's RIFF chunk size is $36+69,120=69,156$ bytes, excluding the first eight bytes of the file (`client/audio.py:257-279`).

### Public evidence and scope

`generate_batch` aligns each request separately, applies `waveform_to_int16`, and calls `audio_waveform_payload` with `keep_channels=True` (`offline.py:216-225`; `engine.py:235-238`). The relay helper preserves the `[channels, samples]` shape, records `float32`, and attaches the 48,000 Hz sample rate (`utils/audio_payload.py:23-65`). `Client` is explicitly the "Internal client used by API adapters" (`client/client.py:120-121`). Its `set_audio_data` reads that shape and dtype into `chunk.audio_data` and records the sample rate (`client/client.py:715-741`).

This offline example produces one audio chunk, so the same server-internal `Client.completion` passes that chunk to `audio_to_base64` with its 48,000 Hz rate and `audio_format="wav"` (`client/client.py:231-241,330-347`). Multiple chunks would be concatenated first. `encode_wav` clamps the samples, converts them to int16, transposes channel-first data into interleaved samples, then writes the 44-byte header and PCM16 data (`client/audio.py:240-281`). This second conversion explains why the internal float32 payload must not be confused with the final WAV bytes. `audio_to_base64` applies `base64.b64encode` to the encoded WAV bytes (`client/audio.py:634-648`).

The server's non-streaming HTTP handler places `result.audio.data` at `choices[0].message.audio.data` when the request includes the audio modality (`serve/openai_api.py:1101-1120,1132-1147`). The external cookbook caller outside the server reads that field, applies `base64.b64decode`, and writes `accompaniment.wav` (`docs/cookbook/magenta_rt3.md:75-103`).

The byte counts are derived from the pinned encoder and the nine-frame shape. No server response was captured and no base64 string was printed. The arithmetic checks length, not audible content. No Python test, server, model or GPU was run.

### Next

You can now trace aligned frames through the server-internal `Client`, PCM16 data, the WAV header, base64 text, the HTTP JSON field, and the external cookbook caller's WAV file. S follows the same packaging route with its own three frames; the stage uses L to keep one worked example.

Ch.24 Step 1 starts a new constructed example A rather than reusing L. It shows A's row being released while its K/V cells remain stored. Steps 2–5 then explain what acquisition resets, which current slots B overwrites, and which stale slots the masks block.

Sources on `sglang-omni@2fcc90876403dc35c801c28983109fe604983c69`: `sglang_omni/models/magenta_rt3/offline.py:216-225`; `sglang_omni/models/magenta_rt3/engine.py:235-238`; `sglang_omni/utils/audio_payload.py:23-65`; `sglang_omni/client/client.py:231-241,330-347,715-741`; `sglang_omni/client/audio.py:240-281,634-648`; `sglang_omni/serve/openai_api.py:1101-1120,1132-1147`; `docs/cookbook/magenta_rt3.md:75-103`.
