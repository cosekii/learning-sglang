## Step 1 · Estimate the admission cost

> **In one line:** Before starting a request, the server compares a $3F+2$ dispatch estimate with its capacity.

### On the stage

- The input card varies `max_frames`, written $F$, under the same dispatch cap of 32. A **frame** is one requested picture. A **dispatch** is one job sent to a stage. **PREPARE** sets up the request, **THINK** writes text or image IDs, and **DECODE** is the Ch. 39 picture decoder that turns those IDs into a PNG.
- The formula card expands the estimate into one prepare, a text THINK, image THINK and PNG DECODE for each declared frame, and one closing text THINK. The three terms reduce to $3F+2$. On phones, the two THINK labels shorten to `text` and `image`, and the closing text THINK shortens to `close`.
- Three independent records start with `estimate = ? · decision = pending`. The public fixture changes to 11 and starts prepare. The default configuration changes to 32 and passes. The public rejection changes to 35 and is rejected. Only the record changing in the current phase is blue.
- The closing line and footnote bound the claim: this is an upfront admission estimate, not a worst-case dispatch bound. A partial image result keeps the image phase active and can require another THINK dispatch.

### Formula

$$E(F)=1+3F+1=3F+2$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $F$ | Declared maximum picture count | 3, 10 and 11 | `max_frames` in three independent cases |
| $E(F)$ | Upfront admission estimate in dispatches | 11, 32 and 35 | `LLaDA2UniUMMAdapter.phases_needed` |
| 1 | One prepare and one closing text THINK | Two jobs outside the per-frame group | Adapter estimate rule |
| 3 | Text THINK, image THINK and PNG DECODE per frame | Three jobs per declared frame | Adapter estimate rule |

### The numbers on the stage

| Independent case | Substitution | Comparison and result |
|---|---|---|
| Public three-frame fixture | $E(3)=3\times3+2=11$ | $11\leq32$; start prepare |
| Default ten-frame configuration | $E(10)=3\times10+2=32$ | $32\leq32$; pass |
| Public eleven-frame rejection | $E(11)=3\times11+2=35$ | $35>32$; reject before prepare |

The public test uses `max_frames=11` to check the error containing `needs 35 phases`. The fixture with `max_frames=3` can close after two frames. The initial estimate still uses its declared cap of three.

### Scope · not drawn

The estimate does not guarantee completion within 32 dispatches. `advance_image` accepts a partial grid and requests the remainder, so several image THINK jobs can serve one frame. The controller decrements `remaining_dispatches` when it actually dispatches work. No elapsed time is measured.

### Next

The accepted fixture starts with a text THINK. Step 2 separates text 71 from the exact header that opens the first 2×3 image grid.

Estimate and admission: `sglang_omni/models/llada2_uni/umm.py:72-75,98-120`. Partial image results: `sglang_omni/models/llada2_uni/interleaved.py:339-376`. Actual dispatch accounting: `sglang_omni/pipeline/umm.py:565-579,650-659`. Defaults and cap: `sglang_omni/models/llada2_uni/interleaved.py:24-32`; `sglang_omni/models/llada2_uni/config.py:174-194`. Public fixtures, read not run: `tests/unit_test/llada2_uni/test_interleaved.py:109-111,145-151,154-203,227-228`. All pin to `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`.

## Step 2 · Parse the exact image header

> **In one line:** Text 71 precedes a strict four-token header whose dimensions open six empty image cells.

### On the stage

- The public first THINK returns `[71,10,22,23,12]`. The **image header** is the last four IDs: **SOI** (`<|image|>`, start of image), reserved height, reserved width and **BOI** (`<boi>`, begin image). Text 71 sits outside that header and is emitted first.
- One persistent header record changes from raw IDs to `suffix = SOI/H/W/BOI ✓`, then to height and width, parsed text with `remaining = 6`, and finally both budget checks and `phase = image`. The suffix check requires BOI at the end and exactly `SOI/H/W/BOI` from the last SOI. The public tokenizer maps 10 to SOI, 22 to `<|reserved_token_2|>` and 23 to `<|reserved_token_3|>`, so $H=2$ and $W=3$. ID 12 is BOI.
- Six persistent empty cells appear from $2\times3$. The state becomes `phase = image` with `remaining = 6`. The budget line checks both the independent grid ceiling and the image-generation budget, including one later EOI position.

### Formula

$$N=H\times W,\qquad N\leq G,\qquad N+1\leq B$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $H,W$ | Image-grid height and width | 2 and 3 | Reserved IDs 22 and 23 in the public fixture |
| $N$ | Required image-token cells | 6 | $2\times3$ |
| $G$ | Independent grid-size ceiling | 4,096 | `max_image_tokens` default |
| $B$ | Image-phase generation budget | 1,500 | `image_max_new_tokens` default |
| 1 | Position reserved for the state-appended end-of-image marker | One beyond the six generated IDs | `interleaved.py:339-379` |

### The numbers on the stage

| Check | Substitution | Result |
|---|---|---|
| Grid cells | $N=2\times3$ | 6 empty cells |
| Grid ceiling | $6\leq4,096$ | Pass |
| Generation budget | $6+1\leq1,500$ | Pass; seven positions fit |

The default image-generation budget is stricter than the independent 4,096-token grid ceiling: at most 1,499 grid cells fit once EOI is included. That derived limit is not drawn.

### Implementation boundary · not drawn

A text result without terminal BOI closes the answer instead of opening an image. Malformed headers are rejected rather than repaired. The stage does not introduce those alternate branches or the separate partial-image fixture.

### Next

Step 3 fills those six cells from one public image result, then shows the state appending the end-of-image marker after the grid is complete.

Header parsing and state creation: `sglang_omni/models/llada2_uni/interleaved.py:109-152,241-336`. Limits: `sglang_omni/models/llada2_uni/interleaved.py:24-42,287-296`. Public tokenizer and fixture, read not run: `tests/unit_test/llada2_uni/test_interleaved.py:22-48,77-114`. All pin to `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`.

## Step 3 · Complete the grid, then append EOI

> **In one line:** Six generated IDs fill the grid before the state appends a separate end-of-image marker.

### On the stage

- The image-result record changes from `pending` to the public six-ID result. This UMM fixture supplies all six IDs in one result: 157184, 157185, 157186, 157187, 157188 and 157189. The separate 2+4 state-machine fixture is not mixed into this picture.
- Six persistent grid cells change from `?` to those IDs together. `remaining` then changes from 6 to 0. The grid count, not a sampled stop token, ends the image phase.
- The EOI record changes from `not appended` to `state appends EOI = <|/image|> = 11`. **EOI** is the end-of-image marker. The state appends it to the prompt after the grid completes; the model did not emit it as part of this image result.
- Finally `emit_frame` changes from false to true. The UMM adapter reads that flag and queues the completed frame for PNG `DECODE`. This is not emission to the caller. Only the record changing in the current phase is blue.

### Formula

$$r_0=6,\qquad r_1=r_0-6=0$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $r_0$ | Remaining image cells before the result | 6 | Step 2's $2\times3$ header |
| 6 | IDs delivered by this public image result | 157184 through 157189 | UMM fixture |
| $r_1$ | Remaining cells after all six arrive | 0 | $6-6$ |
| EOI | State-appended end-of-image marker | ID 11 in the public tokenizer | `advance_image` |

### The numbers on the stage

| Record | Before | After |
|---|---|---|
| Image result | `pending` | Six IDs, 157184 through 157189 |
| Grid | Six `?` cells | Six filled cells |
| Remaining | 6 | $6-6=0$ |
| Prompt suffix | Header and six generated IDs | Header, six generated IDs, then state-appended EOI 11 |
| `emit_frame` | false | true; the UMM adapter queues this frame for PNG `DECODE`, not for the caller |

EOI does not occupy one of the six generated grid cells. It enters the retained prompt afterward. Step 2's `6+1` budget accounts for that additional position.

### Implementation boundary · not drawn

Another public state-machine test returns two IDs and then four. This step deliberately uses the UMM fixture's single six-ID result instead. Image-offset removal, SigVQ, sampling and VAE decoding stay in Ch. 39.

### Next

Step 4 zooms into this same adapter transition. The completed frame supplies a PNG DECODE snapshot, while the full request state supplies the next text THINK.

Image accumulation, grid completion and EOI append: `sglang_omni/models/llada2_uni/interleaved.py:339-405`. Flag consumer: `sglang_omni/models/llada2_uni/umm.py:132-134,157-164`. Public six-ID UMM fixture, read not run: `tests/unit_test/llada2_uni/test_interleaved.py:154-203`. Separate partial-result fixture used only to verify the scope boundary: `tests/unit_test/llada2_uni/test_interleaved.py:77-115`. All pin to `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`.

## Step 4 · Dispatch THINK and DECODE with different inputs

> **In one line:** The first completed frame produces next-text THINK and PNG DECODE dispatches with different inputs.

### On the stage

- This picture zooms into Step 3's adapter transition. It does not complete frame 1 again. The source record has `emit_frame = true`. Its **full request state** keeps the earlier prompt IDs, the six image IDs and the state-appended EOI.
- The **frame snapshot** is a small new record for decoding one frame. It starts as `not dispatched yet`. The stage shows its six image IDs and image-generation settings. The snapshot contains neither EOI nor the full prompt.
- The next-text THINK card receives the full request state, including EOI. The snapshot card then changes to `PNG DECODE dispatched · result pending`. Inside one adapter transition, the returned dispatch order is THINK and then DECODE. The cards do not show stage start times.
- Both dispatches end with results pending. The footnote limits the claim: two dispatches do not prove simultaneous GPU kernels or a speedup.

### Formula

$$D_1=(T_1,C_1)$$

$$T_1=\mathrm{THINK}(S),\qquad C_1=\mathrm{DECODE}(F_1)$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $D_1$ | Dispatches returned after frame 1 completes | THINK, then DECODE | `LLaDA2UniUMMAdapter.advance` |
| $T_1$ | Next-text THINK dispatch | Result pending | Adapter transition |
| $C_1$ | PNG DECODE dispatch for frame 1 | Result pending | Idle decoder branch |
| $S$ | Full request state | Earlier IDs, six image IDs and EOI | `state` passed to the next THINK |
| $F_1$ | Frame 1's reduced decode snapshot | Six image IDs and image settings, without EOI or the full prompt | `frame_state(state)` |

### The numbers on the stage

| Input record | Values retained on the stage | Consumer |
|---|---|---|
| Full request state $S$ | Earlier IDs + six image IDs + EOI | Next-text THINK |
| Frame snapshot $F_1$ | Six image IDs + image-generation settings | PNG DECODE |
| Outstanding results | THINK pending + PNG DECODE pending = two results pending | Controller continuations |

**Values carried from Step 3 · not drawn:** the six image IDs are 157184 through 157189, and EOI is ID 11. The six image IDs in DECODE's input snapshot do not include EOI. EOI remains in the full prompt used by THINK.

### Implementation boundary · not drawn

The snapshot also carries the latest completed segment and `task_kind`; those fields are not drawn. This example is the fixture's first non-final frame with an idle decoder. A final frame has no following THINK. If another decode is active, a later completed frame waits instead of immediately producing another DECODE; Step 5 shows that case. The controller routes both payloads in one pass and tracks their continuations separately. The fixture supplies labelled fake image results, not real PNG decoder output.

### Next

The fixture advances frame 2 before PNG 1 returns. Step 5 shows frame 2 entering the decode queue while text 72 and text 75 remain unpublished.

Frame snapshot and dispatch construction: `sglang_omni/models/llada2_uni/umm.py:56-69,122-176`. Growing prompt and EOI: `sglang_omni/models/llada2_uni/interleaved.py:368-405,408-419`. Multi-stage routing and continuations: `sglang_omni/pipeline/umm.py:565-594,648-682`. Public call order and fake image results, read not run: `tests/unit_test/llada2_uni/test_interleaved.py:133-203`. All pin to `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`.

## Step 5 · Queue frame 2 while THINK finishes

> **In one line:** One active PNG decode per request makes frame 2 wait while THINK retains text 72 and text 75.

### On the stage

- The persistent decode record starts with `PNG 1 = ACTIVE`, `active = 1` and `waiting = 0`. **One active PNG decode per request** means that this request can decode only one frame at a time. The waiting count is the number of completed frames queued behind that active decode.
- The second THINK result is the public record `[72,10,22,23,12]`. Text 72 changes to `generated`, with `new caller output = none`. The exact header **opens** frame 2. It does not complete frame 2, so no `FRAME 2 ✓` mark appears yet. An `IMAGE RESULT 2` record starts as `pending`.
- The image-result record changes to `six IDs received`, then the next image result completes frame 2. The active record changes to `waiting = 1`, and the frame card changes to `FRAME 2 ✓ → waiting = [frame 2]`. PNG 1 remains active, so DECODE 2 does not start. This transition also has `new caller output = none`.
- The closing THINK result is `[75,2]`. Text 75 is generated with no new caller output. **EOS** is the end-of-text marker; ID 2 ends THINK after two frames, below `max_frames = 3`. The response remains incomplete because PNG 1 is active and frame 2 is waiting.

### Formula

$$A=1,\qquad W:[]\rightarrow[F_2],\qquad O_{\mathrm{THINK}}=()$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $A$ | Active PNG decodes for this request | 1, PNG 1 throughout | `InterleavedRun.decoding` |
| $W$ | Completed frames waiting for this request's decoder | Empty, then frame 2 | `InterleavedRun.waiting` |
| $F_2$ | The second completed image frame | Queued, not decoding | Public UMM fixture |
| $O_{\mathrm{THINK}}$ | New caller outputs returned by each THINK transition shown | Empty each time | First image still unfinished |

### The numbers on the stage

| Arrival | State after the adapter handles it | New caller output |
|---|---|---|
| `[72,10,22,23,12]` | Text 72 is retained; the header opens frame 2 | None |
| Frame 2's image result | Frame 2 completes and joins the waiting queue; DECODE 2 does not start | None |
| `[75,2]` | Text 75 is retained; EOS ends THINK after $2<3$ frames | None |

The empty outputs apply to these three THINK transitions, not to the whole request. Text 71 already left in Step 2. The held text and waiting frame remain in the adapter because PNG 1 has not returned.

### Implementation boundary · not drawn

This step starts no PNG decode and returns no PNG. The public fixture checks retained text and frame state, but this slide does not derive its byte usage. Slot positions and the rule that releases image 1 with text 72 belong to Step 6. No wall-clock timing, GPU overlap or real decoder output is measured.

### Next

Step 6 returns PNG 1, starts DECODE 2 from the waiting queue, and releases image 1 with text 72 in model order.

Per-request active decode, waiting queue and held outputs: `sglang_omni/models/llada2_uni/umm.py:79-94,122-199`. Text headers, image completion and EOS: `sglang_omni/models/llada2_uni/interleaved.py:241-328,339-419`. Public call order, empty THINK outputs and retained state, read not run: `tests/unit_test/llada2_uni/test_interleaved.py:154-203`. All pin to `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`.

## Step 6 · Release consecutive slots in model order

> **In one line:** Each returned PNG fills its slot, starts the next waiting decode when one exists, and releases the following text in model order.

### On the stage

- An **ordered slot** is one output position in the order the model wrote it. The five persistent slots start as emitted text 71, pending image 1, held text 72, pending image 2 and held text 75. Text 71 already left in Step 2 and never turns blue in this step.
- The first PNG transition is split into intermediate views. Image 1 first changes its own slot to `PNG ready` and clears the active decode; frame 2 is still waiting. The next view pops frame 2 from the waiting queue and starts DECODE 2. The run card names `frame_index = 2`, meaning the second picture, and keeps its input equal to the same six image IDs and image-generation settings used for this frame.
- Only after those internal updates does the caller receive `(image 1, text 72)`. These two slots become emitted together and the count changes from 1 to 3. Image 2 and text 75 remain pending and held, so publication stops before them.
- The second PNG transition repeats the rule. Its intermediate view marks image 2 ready and clears DECODE 2. The returned outputs are `(image 2, text 75)`, the count becomes 5, and DECODE ends with an empty waiting queue. The final two lines preserve both PNG producers and all three caller batches: `[71] · PNG 1 → DECODE 2 → [image 1 + 72]` and `PNG 2 → [image 2 + 75]`.

### Formula

$$B_0=(71),\qquad B_1=(I_1,72),\qquad B_2=(I_2,75)$$

$$e:1\xrightarrow{B_1}3\xrightarrow{B_2}5$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $I_1,I_2$ | Returned fake PNG results for pictures 1 and 2 | `first` and `second` in the public fixture | Two DECODE results |
| $B_0$ | Caller batch emitted before this step | Text 71 | Step 2's first THINK |
| $B_1$ | Caller batch returned by PNG 1 | Image 1, then text 72 | First ready consecutive slots |
| $B_2$ | Caller batch returned by PNG 2 | Image 2, then text 75 | Second ready consecutive slots |
| $e$ | Number of emitted slots | 1, then 3, then 5 | Prefix ending before the first pending slot |

### The numbers on the stage

| Decode transition | Decode and waiting state inside the adapter | Caller outputs | Emitted |
|---|---|---|---|
| PNG 1 returns | PNG 1 clears; frame 2 leaves `waiting` and starts DECODE 2 | `(image 1, text 72)` | $1\to3$ |
| PNG 2 returns | DECODE 2 clears; `waiting=[]` | `(image 2, text 75)` | $3\to5$ |

DECODE 2 consumes frame 2's reduced snapshot. Its `frame_index = 2` ties it to slot 3, and its input keeps the six image IDs and image settings from Step 4. **Values carried from Step 3 · not drawn:** those IDs are 157184 through 157189. The fake PNG labels `first` and `second` stand for the two public image results, not files decoded in this tutorial.

### Implementation boundary · not drawn

The intermediate cards expose order inside each adapter transition; they are not extra caller results. The adapter writes the returned image, clears the active decode, pops a waiting frame if present, and only then publishes the consecutive ready prefix. The public test also checks that retained usage reaches zero after the second batch; this slide shows the equivalent visible state through five emitted slots and an empty waiting queue, without introducing the byte counter.

### Next

Step 7 places these same five outputs into the response's `message.segments`, then derives text-only `message.content` from slots 0, 2 and 4.

Ordered slots, decode hand-off and caller batches: `sglang_omni/models/llada2_uni/umm.py:79-94,122-199`. Publication after the adapter transition: `sglang_omni/pipeline/umm.py:565-594,648-682`. Public output tuples, DECODE 2 identity and empty final queue, read not run: `tests/unit_test/llada2_uni/test_interleaved.py:154-203`. All pin to `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`.

## Step 7 · Keep every segment, join only the text

> **In one line:** The response keeps all five ordered segments and derives its text-only content from slots 0, 2 and 4.

### On the stage

- The five persistent cards are Step 6's public fixture outputs. A **segment** is one accepted text or image output with a consecutive `segment_index`. Their indexes 0 through 4, kinds and data stay unchanged.
- `message.segments` changes from `pending` to a five-item list in model order. The five cards and the field record turn blue in this phase. Images 1 and 2 remain in this list with their image data.
- The next phase selects text slots $[0,2,4]$. Only those cards turn blue. The image cards stay in `message.segments`; they do not contribute text to `message.content`.
- `message.content` then changes from pending to the string expression `"71" + "72" + "75" = "717275"`. Quotation marks show strings. Here `+` concatenates text; it is not numeric addition. The caller message keeps both fields: five segments and content `"717275"`. The closing line reconnects the chapter's admission estimate and generated IDs to these response fields.

### Formula

$$S=[s_0,s_1,s_2,s_3,s_4]$$

$$C=\operatorname{concat}_{i:\,\mathrm{kind}(s_i)=\mathrm{text}}\mathrm{data}(s_i)$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $S$ | Ordered response segments | Five outputs from Step 6 | `UMMCompletionResult.segments` |
| $s_i$ | Segment at zero-based position $i$ | Text or image with its data | `UMMSegment.segment_index` |
| $\mathrm{kind}(s_i)$ | Segment modality | `text` or `image` | Public adapter outputs |
| $\mathrm{data}(s_i)$ | Payload retained in the segment | `"71"`, image 1, `"72"`, image 2, `"75"` | Public fixture and Step 6 |
| $C$ | Text-only `message.content` | `"717275"` | `umm_result_chunk` |

### The numbers on the stage

| Index | Kind | Data kept in `message.segments` | Used in `message.content` |
|---:|---|---|---|
| 0 | text | `"71"` | Yes |
| 1 | image | Image 1 | No |
| 2 | text | `"72"` | Yes |
| 3 | image | Image 2 | No |
| 4 | text | `"75"` | Yes |

Only the three text strings enter the concatenation: `"71" + "72" + "75" = "717275"`. The two images remain available in the five-item segment list rather than becoming text.

### Implementation boundary · not drawn

This slide replays the non-streaming chat-response mapping for Step 6's outputs. `umm_result_chunk` also checks that every segment belongs to one execution and that indexes are consecutive; the execution ID is not drawn. `Client.completion` preserves the completed segment data and returns `UMMCompletionResult`. The chat adapter writes that list to `message.segments` and the joined text to `message.content`. The public payload names `first` and `second` are not drawn; the cards call those fake PNG results image 1 and image 2. A separate public serving fixture uses `Drawing.` and `Finished.` to assert those field mappings; it is not mixed into this five-segment record. This exact `"717275"` result is derived from the pinned rule and the public Step 6 outputs, not from a server run. Interleaved text is not truncated by stop strings.

### Next

This closes the chapter and the visual part. The reader can now trace $3F+2$ admission, image IDs, THINK and DECODE work, decode queuing, ordered outputs and the two response fields. The next part starts with image editing: Chapter 41 Step 1 scopes the rule to `/v1/images/edits`, which requires one source and no requested output dimensions, with the processed source setting the output grid.

The forward edit-route claim uses `sglang-omni@57ee4bc02f7374133b087ce653362c378c68421e` (`sglang_omni/serve/openai_api.py:491-500,538-550,616-654`); it does not repin this chapter's interleaved fixture.

Response aggregation and text-only concatenation: `sglang_omni/client/client.py:225-243,280-342,1068-1115`. Segment and completion-result definitions: `sglang_omni/client/types.py:231-255,367-374`. Non-streaming chat fields: `sglang_omni/serve/openai_api.py:1083-1139`. Public fixture outputs, read not run: `tests/unit_test/llada2_uni/test_interleaved.py:154-203`. Separate response-mapping fixture, read not run: `tests/unit_test/serve/test_umm_serving.py:24-43,100-120,248-255`. All pin to `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`.
