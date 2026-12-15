## Step 1 · One block through four jobs

**One sentence.** One block needs five forwards, so r0 cannot finish it in one pass.

### On the stage

- The opening count is the motivation: four selection forwards plus one final forward make five calls for one block. The four numbered cards then give the chapter's order: **setup → schedule → decode → output**. A block means positions generated together, `bN` means block-local position N, and a mask is a blank input placeholder.
- Blue marks only the current job. Orange marks revealed tokens, and grey marks waiting masks. The OUTPUT card and revealed tokens therefore do not share a colour or imply that every revealed token was appended.
- Setup creates four `mask_id` inputs. Schedule keeps those inputs while adding `p0,p1` as saved prompt work to reread, not as new input IDs.
- Decode reveals one position per selection in the constructed order b1, b3, b0, b2. Four selection forwards plus the final forward make five model calls. A forward means one model calculation.
- Output appends `A` and `EOS`, not `B` or `C`. `EOS` is the token that ends the response. The same four block cells remain visible so the input-to-output chain does not disappear.

### Formula and symbols

$$F=B+1$$

| Symbol | Meaning | Source |
|---|---|---|
| $B$ | Masked positions in this block | Four in the constructed request r0 |
| $F$ | Forward calls in this block | $B$ selection calls plus one final call |

### The numbers on the stage

$$F=4+1=5$$

The map shows the same values as the detailed steps: four mask inputs become `[A,EOS,B,C]`, while `r0.output_ids = [A,EOS]`. These are constructed values, not measured model output or elapsed time.

### Background

`LowConfidence` loops over the current mask set, replacing one position per selection forward before the final completed-block call. `process_batch_result_dllm` then applies r0's stop rules and calls `stream_output` once. This step is only the map. Later steps explain the scheduler, attention, candidates, KV writes and output processor.

### Next

Step 2 sets up r0's four mask inputs after the cached prompt and shows their block-local positions.

Sources: `sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18`, `python/sglang/srt/dllm/algorithm/low_confidence.py:22-56` and `python/sglang/srt/managers/scheduler_output_processor_mixin.py:284-312`; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/diffusion-llm/readme-en.md:55-72,108`.

## Step 2 · Append one masked block

**One sentence.** Four mask inputs follow a cached prompt, and the diffusion override gives the current block positions 0 through 3.

### On the stage

- The full record for request `r0` is `req.fill_ids = [p0,p1,mask_id × 4]`. Blue cards `p0` and `p1` are the cached prompt KV, already computed rather than new mask positions.
- `schedule_batch.py:1291` evaluates `r.fill_ids[len(r.prefix_indices):]`. Here `prefix_len = len(prefix_indices) = 2`, so `forward_batch.input_ids = [mask_id × 4]` contains only the current extend inputs. Four dashed block cards appear one at a time. Desktop and phone cards both label them `b0,b1,b2,b3`, preserving the opening map's block-local identities and avoiding prompt `p0,p1`. `mask_id` is an input placeholder rather than a grammar bitmask.
- `DllmConfig.block_size` is four in this constructed configuration. The scheduler uses that value as its effective `chunked_prefill_size`; it does not mutate the server argument.
- The positions line gives `positions = range(0, 4) = [0,1,2,3]`. The override is block-local, not an absolute continuation after the two-token prompt.
- The module map names the real owners. `config.py` holds the block settings, `scheduler.py` sets the chunk size, `schedule_batch.py` creates the masks and removes the cached IDs, and `forward_batch_info.py` supplies the positions. On the next steps, `flashinfer_backend.py` separates current-block and cached-KV reads, while `tp_worker.py` calls `algorithm/low_confidence.py` to select and reveal masks.

### Formula and symbols

$$\mathrm{req.fill\_ids}=[p0,p1,m,m,m,m],\qquad m=\mathrm{mask\_id}$$
$$\mathrm{forward\_batch.input\_ids}=\mathrm{req.fill\_ids}[2:]=[m,m,m,m]$$
$$\mathrm{positions}=\{o,o+1,\ldots,o+B-1\}$$

| Symbol | Meaning | Source |
|---|---|---|
| $o$ | `dllm_block_offset` for this block | Zero in this constructed first block |
| $B$ | Block size | Four |
| $\mathrm{positions}$ | Position override supplied to the model | `range(o,o+B)` in `ForwardBatch` |

### The numbers on the stage

$$\mathrm{positions}=\{0,1,2,3\}$$

The example starts after the prompt is cached, so one complete four-mask block is visible. An uncached first request can split the initial mask block when the chunk also contains prompt tokens. That initial-chunk case is **not expanded in this deep dive**.

### Background

`DllmConfig` in `dllm/config.py` carries `block_size`, `mask_id` and the algorithm name. `Req.init_next_round_input` in `schedule_batch.py` appends `block_size` copies of `mask_id`, and `prepare_for_extend` later slices off the cached prefix. The dLLM position override in `forward_batch_info.py` is assigned before ordinary extend metadata is used; it does not add the prompt length to `dllm_block_offset`.

The pinned tree has no `python/sglang/srt/dllm/block_diffusion.py`. Block diffusion is split across the modules named on the stage rather than one file with that name. `scheduler.py` sets `chunked_prefill_size = self.dllm_config.block_size`; `flashinfer_backend.py` uses ragged current-block attention together with paged cached-prefix attention; `tp_worker.py` dispatches to `self.dllm_algorithm.run`, which resolves to `algorithm/low_confidence.py` in this example.

### Next

Step 3 shows what each forward recomputes and what it rereads from the cache.

Sources: `sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18`, `python/sglang/srt/dllm/config.py:5-40`, `python/sglang/srt/managers/scheduler.py:291-292,454-462`, `python/sglang/srt/managers/schedule_batch.py:688-691,764-812,1286-1296,1856-1858,1924-1925`, `python/sglang/srt/model_executor/forward_batch_info.py:444-453`, `python/sglang/srt/layers/attention/flashinfer_backend.py:129,747-792`, `python/sglang/srt/managers/tp_worker.py:238-239,347-348,377-386`, and `python/sglang/srt/dllm/algorithm/low_confidence.py:22-56`.

## Step 3 · Recompute the block, reread cached KV

**One sentence.** Each forward computes new states for only the current block and rereads the cached prompt through the KV cache.

### On the stage

- Request `r0` stays attached to this EXTEND example. The animation shows two forwards. Each starts with new Q/K/V for the current block, then reveals the same four current queries. The prompt IDs are not appended to `input_ids` again.
- The first two columns are cached prompt `p0,p1`. At each forward's first phase, those two columns brighten and a read marker appears, making the cache read visible before the query rows return.
- The next four columns are current-block `b0,b1,b2,b3`, not another `p0,p1`. Every current query reads all six columns.
- The full rectangle has `4 × (2 + 4) = 24` readable cells per forward. It differs from the triangle produced by a left-to-right causal mask.
- No later-block queries or KV indices enter either forward. The stage footnote points here for the pinned schedule scope instead of naming undefined alternatives on the stage.

### Formula and symbols

$$R=B(P+B)$$

| Symbol | Meaning | Source |
|---|---|---|
| $B$ | Current-block positions recomputed by one forward | Four |
| $P$ | Cached prompt tokens reread through the KV cache | Two |
| $R$ | Readable cells in one forward's constructed mask diagram | $B(P+B)=24$ |

### The numbers on the stage

$$R=4(2+4)=24$$

The count is per forward, not a total for the chapter. Both displayed forwards have the same 24-cell rectangle because the current block is recomputed and the prefix is reread each time.

### Background

`prepare_for_extend` uses `fill_ids[len(prefix_indices):]` as the current input. Cached prompt token IDs therefore do not reappear in `forward_batch.input_ids`. `LowConfidence` reuses one `ForwardBatch` for its selection loop. On the FlashInfer ragged extend path, the backend computes current-block attention and paged-prefix attention separately, then merges their outputs. “Paged” names the KV cache's pages, not a second model input.

LLaDA2 registers attention as `AttentionType.ENCODER_ONLY`. This explains the bidirectional current-block rectangle; it does not select an execution schedule. Later-block queries and KV indices are not supplied, preserving block-level causality.

At this commit, `DllmConfig` carries `algorithm`, `block_size` and `mask_id`, and the algorithm registry resolves this example to `LowConfidence`. That implementation has a fixed mask-replacement loop with no `noise_schedule`, `context_schedule`, `repeat-static` or `temporal` execution option. Those alternatives are **not expanded in this deep dive** because they are absent from this pinned path, not because the stage omitted a working feature.

### Next

Step 4 previews r0's choose-and-reveal loop and its five forwards. Step 5 then details the candidates from one selection forward.

Sources: `sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18`, `python/sglang/srt/dllm/config.py:5-40`, `python/sglang/srt/dllm/algorithm/__init__.py:10-39`, `python/sglang/srt/dllm/algorithm/low_confidence.py:22-56`, `python/sglang/srt/managers/schedule_batch.py:1286-1296`, `python/sglang/srt/models/llada2.py:485-493`, and `python/sglang/srt/layers/attention/flashinfer_backend.py:458-498,694-799`; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/diffusion-llm/readme-en.md:81-95`.

## Step 4 · A block is not a one-pass shortcut

**One sentence.** R0's fresh four-mask block needs four selection forwards and one final forward.

### On the stage

- Four grey cards are r0's masked positions. Each pass first gives one card an orange `selected` outline while its input is still `mask_id`, then turns it blue and reveals its candidate. `selected` means chosen but not written yet; `revealed` means written and no longer available to later selections.
- The constructed pass order is b1 → b3 → b0 → b2, shared with Step 6; the cards stay in position order. The completed-block marker is the additional final forward after all four reveals.
- The total is `4 + 1 = 5` forwards. These are model calls, not elapsed time.
- The bottom lines point to Step 5's candidate and probability for every mask, then the one-mask-at-a-time choice.

### Formula and symbols

$$F=B+1$$

| Symbol | Meaning | Source |
|---|---|---|
| $B$ | Masked positions in a fresh block | Four in r0's constructed example |
| $F$ | Forward calls made by `LowConfidence` | $B$ selection passes plus one final pass |

### The numbers on the stage

$$F=4+1=5$$

Every selection pass reveals exactly one position in r0's current block. After the fourth selection pass, no mask remains, and the algorithm makes the final completed-block call. A block with fewer masks would make fewer selection passes; this example starts with all four.

### Background

`LowConfidence` checks the mask set before each selection pass and stops when it is empty. The final pass still runs. This chapter counts calls only. It does not compare latency or use CAP, threshold decoding or a draft–verify algorithm.

### Next

Step 5 turns the current forward's full logits into one candidate token and one confidence value per masked position.

Sources: `sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18`, `python/sglang/srt/dllm/algorithm/low_confidence.py:22-56`; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/diffusion-llm/readme-en.md:67-72`.

## Step 5 · A candidate and confidence for every mask

**One sentence.** Request r0 stays unfinished while one selection forward produces a candidate and its probability at every mask.

### On the stage

- The request line reads `r0 · prefix_len = 2 · current input = 4 · output_ids = []`. The two cached prefix tokens are not in the four current extend inputs, and no output has committed yet.
- Cards `b0` through `b3` are the block positions from Step 2. The question marks separate values that the animation has not revealed yet.
- The definition line says `full_logits = vocabulary scores` on desktop and `logits = vocabulary scores` on phones. Blue values are the candidates `A`, `EOS`, `B` and `C`, selected by `argmax`. The stage defines `EOS` as the token that ends the response when that candidate first appears and keeps a definition in the final phase.
- Orange values are the candidates' probabilities after `softmax`. The algorithm calls this value `confidence` when it chooses among masked positions.
- The four rows are constructed values for following the code. They are not output from a model run.

### Formula and symbols

$$x_i=\operatorname{argmax}(\mathrm{logits}_i),\qquad p_i=\operatorname{softmax}(\mathrm{logits}_i)[x_i]$$

| Symbol | Meaning | Source |
|---|---|---|
| $\mathrm{prefix\_len}$ | Cached request tokens removed from the current extend input | Two in this constructed request |
| $N$ | `len(forward_batch.input_ids)` for this selection forward | Four current extend inputs |
| $\mathrm{r0.output\_ids}$ | Committed output owned by request r0 | Empty until Step 8 |
| $i$ | One masked position | Block positions `b0` through `b3` in this example |
| $\mathrm{logits}_i$ | The model's vocabulary scores at position $i$ | `full_logits` from the selection forward |
| $x_i$ | The highest-scoring candidate token | `torch.argmax` in `LowConfidence` |
| $p_i$ | The probability assigned to $x_i$ | Gather the candidate's entry after `softmax` |

### The numbers on the stage

$$\mathrm{prefix\_len}=2,\qquad N=4,\qquad \mathrm{r0.output\_ids}=[]$$
$$(x_0,p_0)=(A,0.72),\quad(x_1,p_1)=(EOS,0.91)$$
$$(x_2,p_2)=(B,0.63),\quad(x_3,p_3)=(C,0.84)$$

Every masked position has a candidate and a probability before any position is replaced. `LowConfidence` assigns $-\infty$ confidence to positions that are not masks, so they cannot enter the selection in the next step.

### Background

The minimum configuration for this constructed path is `LLaDA2MoeModelLM`, `dllm_algorithm = "LowConfidence"` and `dllm_block_size = 4`. `DllmConfig` derives `mask_id = 156895` for that architecture. The cached prefix is a separate constructed precondition, not a guarantee of that configuration.

`LowConfidence` receives r0's current `ForwardBatch`, not the `Req` object. It reads `full_logits` but does not write `r0.output_ids`. The scheduler keeps this as an EXTEND batch and later reassociates the returned tensor with `batch.reqs[0] = r0`; this iterative algorithm does not switch to `ForwardMode.DECODE`.

`softmax` converts vocabulary scores into probabilities. `argmax` chooses the token with the largest score, and `torch.gather` reads that chosen token's probability.

### Next

Step 6 chooses one masked position with `topk(..., k=1)` and writes its candidate into r0's current `forward_batch.input_ids`, still without committing request output.

Sources: `sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18`, `python/sglang/srt/dllm/config.py:16-39`, `python/sglang/srt/dllm/algorithm/__init__.py:31-36`, `python/sglang/srt/dllm/algorithm/low_confidence.py:22-47`, `python/sglang/srt/managers/scheduler.py:1954-1958,2012-2022,2072-2084`, and `python/sglang/srt/managers/schedule_batch.py:1286-1296`. The displayed candidates and probabilities are a constructed example, not measured model output.

## Step 6 · Unmask one, then recompute

**One sentence.** Each selection pass changes r0's current ForwardBatch, not its committed output, then recomputes the remaining candidates.

### On the stage

- The request line stays `r0 · prefix_len = 2 · current input = 4 · output_ids = []`. A second line identifies the cards as r0's current `ForwardBatch`, not `output_ids`.
- Each pass first marks one mask orange as `selected`. Its input is still `mask_id`; `topk` has chosen the position but has not written it yet. The next phase turns that same card blue as `revealed`, writes its candidate and removes the position from later `topk` choices. Grey cards remain masked candidates.
- The constructed sequence is b1 with `EOS`, b3 with `C`, b0 with `A`, then b2 with `B`. The winner probabilities belong to separate constructed forwards, not a frozen ranking computed once and reused.
- Selection order differs from position order. After all four replacements, the block by position is `[A, EOS, B, C]`.

### Formula and symbols

$$j=\operatorname{argmax}_{i\in M}c_i,\qquad \mathrm{input\_ids}[j]\leftarrow x_j,\qquad M\leftarrow M\setminus\{j\}$$

| Symbol | Meaning | Source |
|---|---|---|
| $M$ | Positions that still contain `mask_id` | Recomputed from `input_ids` before each selection |
| $c_i$ | Confidence at position $i$ | Step 5; non-mask positions receive $-\infty$ |
| $j$ | The one selected position | `torch.topk(confidence, k=1)` |
| $x_j$ | Candidate written into position $j$ | Step 5's `argmax` result for this forward |

### The numbers on the stage

- Pass 1 selects b1 and writes `EOS` with confidence 0.91.
- Pass 2 selects b3 and writes `C` with confidence 0.84.
- Pass 3 selects b0 and writes `A` with confidence 0.72.
- Pass 4 selects b2 and writes `B` with confidence 0.63.
- Throughout these passes, `r0.output_ids` remains empty.

The surviving b2 values change across the four constructed forwards: `B / 0.63 → D / 0.69 → B / 0.66 → B / 0.63`. The implementation recomputes `full_logits`, candidates and confidence after every replacement; it does not sort Step 5's four probabilities once and walk that fixed order.

### Background

`transfer_index` is a boolean mask with one selected position. The assignment `forward_batch.input_ids[transfer_index] = x[transfer_index]` changes only that position. The loop then computes `mask_index` again and stops when no masks remain. These assignments do not rewrite `r0.fill_ids` or append to `r0.output_ids`; output processing owns the request record later.

### Next

Step 7 follows the repeated forwards into the KV cache: the same four `out_cache_loc` slots receive new values instead of four new allocations per pass.

Sources: `sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18`, `python/sglang/srt/dllm/algorithm/low_confidence.py:22-56` and `python/sglang/srt/managers/scheduler_output_processor_mixin.py:284-312`. The per-pass winners and probabilities are constructed for this example.

## Step 7 · Rewrite the same KV slots

**One sentence.** On the CUDA plus bf16 fused-RoPE path, every attention layer replaces K and V at the same four block locations on every forward.

### On the stage

- The four cards `s0` through `s3` are the current block's `out_cache_loc` entries in one attention layer. Their `b0` through `b3` labels match the block positions from Steps 5 and 6. Every attention layer has its own K/V buffers.
- The request line stays `r0 · prefix_len = 2 · current input = 4 · output_ids = []`. KV updates finish the iterative ForwardBatch work; they do not commit request output.
- Grey dashes mark slots that r0 has not written yet in this walkthrough; they do not assert previous-tenant contents. The values become `v1`, `v2`, `v3`, `v4` and `v5`. On desktop, each card says `K and V together`; the phone heading carries the same fact. Each value label covers both K and V, not two separate allocations.
- Orange cards mark selection forwards; the blue card marks the final forward. The location list does not change or grow.
- This is the CUDA plus bf16 KV path that fuses the cache write with rotary position encoding. Other cache types and write paths are **not expanded in this deep dive**.

### Formula and symbols

$$U=F\times B,\qquad L=B$$

| Symbol | Meaning | Source |
|---|---|---|
| $F$ | Forward calls in this block | Step 4: four selection calls plus one final call |
| $B$ | Current-block K/V locations | Four `out_cache_loc` entries |
| $U$ | Location updates per attention layer, counting K and V together | One update per location per forward in that layer |
| $L$ | Distinct locations per attention layer after all forwards | Still the same four entries in that layer |

### The numbers on the stage

$$U=5\times4=20,\qquad L=4$$

The five calls make 20 location updates per attention layer, but each layer reuses four locations in its own K/V buffers. No second, third or fourth row of block slots is allocated by this loop. The displayed `v1` through `v5` are labels for successive values, not tensor measurements.

### Background

`LowConfidence` passes the same `forward_batch` to every `model_runner.forward`. LLaDA2 supplies `forward_batch.out_cache_loc` to `FusedSetKVBufferArg`, and the CUDA rotary operation receives that argument. Each attention layer selects its own K/V buffers by `layer_id`, then targets the same four indices after each input-ID replacement.

### Next

Step 8 uses the final forward's `next_token_ids = forward_batch.input_ids[start:]` and follows the block through output processing and the EOS stop.

Sources: `sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18`, `python/sglang/srt/dllm/algorithm/low_confidence.py:25-55`, `python/sglang/srt/models/llada2.py:519-546`, `python/sglang/srt/models/utils.py:29-56`, and `python/sglang/srt/layers/rotary_embedding.py:317-339`.

## Step 8 · Commit the block until EOS

**One sentence.** The output processor reassociates the four returned IDs with r0, appends `A` and `EOS`, then streams r0's stopped result once.

### On the stage

- `batch.reqs[0] = r0` restores the request identity after the tensor-only algorithm. The stage keeps `prefix_len = 2` beside `current input = 4`.
- `start = 4 − 4 = 0` because `LowConfidence.run` receives only the four current extend inputs, all initially masks. This start is a slice into the current input. It is neither `prefix_len` nor `dllm_block_offset`, which is zero in this example.
- Blue `A` is appended to `r0.output_ids` first. The request is not finished, so `cache_unfinished_req` keeps its KV available.
- Orange `EOS` is appended next. `req.check_finished()` sets the finish state, `req.finished() = true`, and `finished_len = 2`. `release_kv_cache(r0)` releases the request's KV, and `break` skips `B` and `C`.
- The final record is `r0.output_ids = [A, EOS]`, with `finished_reason = FINISH_MATCHED_TOKEN`. Two block IDs were committed and two were not appended. `stream_output([r0])` runs once after the loop.
- This constructed request has `max_new_tokens = 4` and `ignore_eos = false`. EOS at block position `b1` means the second token.

### Formula and symbols

$$\mathrm{start}=N-M,\qquad \mathrm{next\_token\_ids}=\mathrm{input\_ids}[\mathrm{start}:]$$
$$K=e+1,\qquad S=B-K$$

| Symbol | Meaning | Source |
|---|---|---|
| $N$ | `len(forward_batch.input_ids)` when `LowConfidence.run` starts | Four current extend inputs, after `prefix_len = 2` cached tokens were removed |
| $M$ | Initial mask count in that current input | Four in this fresh block |
| $\mathrm{start}$ | Slice index inside the current input | $4-4=0$, distinct from the prefix length and block offset |
| $e$ | Zero-based EOS position inside the block | One in this constructed example |
| $B$ | Returned block IDs | Four |
| $K$ | IDs appended through EOS | Two: `A` and `EOS` |
| $S$ | Returned IDs skipped after the break | Two: `B` and `C` |

### The numbers on the stage

$$\mathrm{prefix\_len}=2,\qquad N=4,\qquad M=4,\qquad \mathrm{start}=0$$
$$K=1+1=2,\qquad S=4-2=2,\qquad \mathrm{finished\_len}=2$$

The loop appends `A`, then `EOS`. It never reaches `B` or `C`, even though the final forward returned all four IDs and Step 7 wrote the completed block's KV.

### Derived · not drawn

If `max_new_tokens` were greater than four and no token finished the request, the same loop would append all four IDs and call `cache_unfinished_req` after each one. `stream_output` would still run once after the loop. With the stage's actual limit of four, the fourth ID instead triggers `FINISH_LENGTH`, releases KV and breaks before that fourth cache call. These are code-derived branches, not second rendered examples.

### Background

`process_batch_result_dllm` handles this one-request EXTEND batch. The length gate runs before token-stop matching. Setting `max_new_tokens = 4` leaves room for both `A` and `EOS`; a constructed limit of two would instead produce `FINISH_LENGTH`. The separate scheduler counter `num_generated_tokens` increases by all four returned IDs before the commit loop; it is not the committed count shown on the stage. `req.check_finished()` returns no useful value; it sets `finished_reason` and `finished_len`, and the following `req.finished()` guard reads that state. `output_ids_through_stop` truncates the streamed IDs at `finished_len`, so r0's streamed result contains `[A, EOS]` rather than `B` or `C`. This payload is derived from the pinned source, not observed from a live SSE client.

The public design article describes streaming one block at a time, while the implementation still applies the request's stop rules inside that block.

Sources: `sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18`, `python/sglang/srt/dllm/algorithm/low_confidence.py:22-56`, `python/sglang/srt/managers/schedule_batch.py:706-710,757-759,815-833,878-900,943-973,1286-1296`, `python/sglang/srt/managers/scheduler.py:1954-1958,2012-2022,2072-2084`, and `python/sglang/srt/managers/scheduler_output_processor_mixin.py:284-312`; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/diffusion-llm/readme-en.md:108`.
