## Step 1 · The reported memory cost drops by 61%

> **In one line:** For the same Phi-4-mini family, the article reports 2.86 GB of GPU memory for BNB 4-bit instead of 7.27 GB without quantization.

### On the stage

- This step compares two article-reported runtime GPU-memory values for `Phi-4-mini-instruct`. The original model has no 4-bit quantization. The other model uses BNB, short for BitsAndBytes, the quantization library associated with this checkpoint. BNB-quantized linear weights use 4 bits, a unit introduced in Ch. 10 Step 1. The checkpoint does not quantize every weight: `lm_head`, `multi_modal_projector`, `merger` and `modality_projection` are listed as skip modules. These GB values are not checkpoint file sizes.
- Both bars start at zero and use the same 0–8 GB scale. Orange marks article-reported GPU memory. The `PHI-4-MINI-INSTRUCT` bar appears first with 7.27 GB, then the `PHI-4-MINI-INSTRUCT-BNB-4BIT` bar appears with 2.86 GB. Blue marks only the record being added.
- The saving card computes `7.27−2.86=4.41 GB` and `4.41÷7.27≈61%`. It answers the chapter's opening cost question before naming any loading mechanism. The scale statement stays visible when the single closing handoff appears: `Next: choose BNB before creating weight slots.` The map names Step 6 as the skipped-layer route covered later in the chapter.
- Phones preserve the same model, values, origin, scale and arithmetic. They collapse the six-entry map into a next/planned summary. Reduced motion shows the completed bars and saving card without the reveals or a loop badge. No throughput, latency or accuracy claim appears on this slide.

### Formula and symbols

$$D=M_o-M_b,\qquad p=\frac{D}{M_o}\times100\%,\qquad w(m)=\frac{m}{8}\times W$$

| Symbol | What it means | From where |
|---|---|---|
| $M_o$ | Reported GPU memory without quantization | 7.27 GB in the article's table |
| $M_b$ | Reported GPU memory for BNB 4-bit | 2.86 GB in the same table |
| $D$ | Reported memory reduction | $M_o-M_b$ |
| $p$ | Reduction as a percentage of the original value | $D/M_o\times100\%$ |
| $m$ | One bar's memory value | 7.27 or 2.86 GB |
| $w(m)$ | Drawn bar width | Linear scale shared by both bars |
| $W$ | Width assigned to 8 GB | 500 SVG units on desktop, 200 on phones |

### The numbers on the stage

| Record | Arithmetic | Result |
|---|---|---:|
| Memory reduction | $7.27-2.86$ | 4.41 GB |
| Percentage reduction | $4.41\div7.27\times100\%$ | 60.66%, displayed as about 61% |
| Original desktop bar | $7.27\div8\times500$ | 454.375 SVG units |
| BNB desktop bar | $2.86\div8\times500$ | 178.75 SVG units |
| Original phone bar | $7.27\div8\times200$ | 181.75 SVG units |
| BNB phone bar | $2.86\div8\times200$ | 71.5 SVG units |

The two widths come from the same formula, so the visual comparison does not rescale the smaller bar. The 61% label rounds the computed 60.66%; the exact inputs and subtraction remain visible.

### Source and scope

- `Awesome/sglang/quantization/unsloth.md:67-76` supplies the two model names and their reported GPU-memory values. `unsloth.md:82-89` discusses the memory, throughput and accuracy comparisons; only the memory cells enter this step.
- `python/sglang/srt/layers/quantization/bitsandbytes.py:39-174` in `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` defines `BitsAndBytesConfig`, including its 4-bit configuration fields. `bitsandbytes.py:192-263` defines the linear method and its weight-slot allocation for later steps.
- `unsloth/Phi-4-mini-instruct-bnb-4bit@cece1fd36f04ff79f55ec861f206ca4e16acea6e`, `config.json` under `quantization_config`, selects BNB 4-bit and lists `lm_head`, `multi_modal_projector`, `merger` and `modality_projection` in `llm_int8_skip_modules`. The stage limits the 4-bit label to BNB-quantized linear weights instead of every checkpoint weight.

The article does not report repeated samples for these table cells. This slide treats the values as a historical source example, not a local measurement or a promise for another deployment.

**Not expanded in this deep dive:** configuration selection, packed slots, quantization metadata, dequantization, shard offsets, matmul, skipped layers, throughput, latency, accuracy and other quantization methods. No model, checkpoint, kernel or GPU ran.

### Next

Step 2 chooses the BitsAndBytes configuration before creating weight slots. It shows how the checkpoint selects the configuration class, how an ordinary linear layer receives its method, and why this checkpoint takes the 4-bit allocation branch.

## Step 2 · Config selects BNB and the 4-bit slot branch

> **In one line:** The checkpoint selects BitsAndBytes, and `load_in_8bit=false` sends the following weight-slot allocation to the 4-bit branch.

### On the stage

- Config means the loading choices saved with the checkpoint. The input card reads `quantization_config` from `config.json`: `quant_method="bitsandbytes"`, `load_in_4bit=true`, and `load_in_8bit=false`. The launch does not set `--quantization`, so the checkpoint supplies the method name.
- The registry resolves the name `bitsandbytes` to `BitsAndBytesConfig`. `from_config` then preserves the two load flags. Config-class selection happens before any layer receives a method.
- A `LinearBase` is a layer that computes input × weights. The drawn layer is ordinary, meaning that its prefix does not match Step 1's skip list. `get_quant_method(layer, prefix)` returns `BitsAndBytesLinearMethod` with the same config. This per-layer routing is separate from the earlier config-class selection.
- The closing card follows that method to `create_weights`. The implementation tests `load_in_8bit`, not `load_in_4bit`, when it chooses an allocation branch. False selects the `else` branch for a 4-bit slot. The slot is still empty; no checkpoint values have loaded.
- Blue marks only the record being added. The final state preserves the complete chain from checkpoint fields to the method and the next allocation branch. Phones use shorter labels and collapse the six roadmap entries into a next/planned summary without changing the loading records. Reduced motion shows the final chain directly, with no loop badge.

### Formula and symbols

$$q=\texttt{bitsandbytes}\ \Rightarrow\ Q(q)=\texttt{BitsAndBytesConfig}$$

$$R(\ell,p)=\texttt{BitsAndBytesLinearMethod}\qquad(\ell=\texttt{LinearBase},\ p\notin S)$$

$$B(b)=\begin{cases}\texttt{8-bit allocation branch},&b=\texttt{true}\\\texttt{4-bit allocation branch},&b=\texttt{false}\end{cases}$$

| Symbol | What it means | From where |
|---|---|---|
| $q$ | Checkpoint `quant_method` | `quantization_config` on the input card |
| $Q(q)$ | Configuration class resolved from $q$ | `get_quantization_config` |
| $\ell$ | Runtime layer type | The ordinary `LinearBase` card |
| $p$ | Layer's state-dict prefix | `get_quant_method(layer, prefix)` |
| $S$ | Skip-module names | Step 1's `llm_int8_skip_modules` |
| $R(\ell,p)$ | Method returned for this layer | `BitsAndBytesConfig.get_quant_method` |
| $b$ | `load_in_8bit` | False in this checkpoint |
| $B(b)$ | Allocation branch that `create_weights` selects | `BitsAndBytesLinearMethod.create_weights` |

### The numbers on the stage

| Input record | Substitution | Result |
|---|---|---|
| Method name | $q=\texttt{bitsandbytes}$ | `BitsAndBytesConfig` |
| Checkpoint load flags | `load_in_4bit=true`, `load_in_8bit=false` | The same two values after `from_config` |
| Drawn layer | $\ell=\texttt{LinearBase}$, $p\notin S$ | `BitsAndBytesLinearMethod` |
| Next allocation | $b=\texttt{false}$ | The `else` branch: an empty 4-bit slot |

The `load_in_4bit=true` field describes this checkpoint, but the shown `create_weights` branch tests only `load_in_8bit`. Keeping those two facts separate avoids inventing a condition that the implementation does not check.

### Source and scope

- `unsloth/Phi-4-mini-instruct-bnb-4bit@cece1fd36f04ff79f55ec861f206ca4e16acea6e`, `config.json:32-50`, supplies the three checkpoint fields and the skip list. The launch case follows zero-to-sglang Part III Chapter 2 §5.2: a pre-quantized checkpoint supplies its method without adding `--quantization`.
- `python/sglang/srt/configs/model_config.py:2544-2564,2590-2593` in `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` reads the declared method when no explicit quantization argument overrides it. `layers/quantization/__init__.py:67-83,172-199` maps `bitsandbytes` to `BitsAndBytesConfig`. `model_loader/weight_utils.py:481-499` calls `from_config`.
- `layers/quantization/bitsandbytes.py:108-154` parses the BNB fields. `bitsandbytes.py:156-167` returns `BitsAndBytesLinearMethod` for an ordinary, non-skipped `LinearBase`. `layers/linear.py:245-279` makes that per-layer call before concrete layers allocate weights.
- `bitsandbytes.py:205-270` defines slot creation; `:263-266` tests `load_in_8bit` and takes the 4-bit `else` branch for this checkpoint. The branch creates storage only.

**Not expanded in this deep dive:** NF4, double quantization, BF16 compute, packed-slot shape, checkpoint-weight loading, quantization metadata, shard offsets, matmul, skip-name matching, `FusedMoE`, other layer types, explicit CLI overrides, loader support checks, tensor parallelism, throughput, latency and accuracy. Selecting a method does not prove that the package, model or GPU can complete loading. No model, checkpoint, kernel or GPU ran.

### Next

Step 3 opens the empty 4-bit allocation branch and shows how `params_dtype` determines the uint8 slot size. A constructed 8 × 8 BF16 layer produces 32 empty uint8 cells. No checkpoint values load in that step.

## Step 3 · BF16 sizing produces 32 empty uint8 cells

> **In one line:** For a constructed 8 × 8 BF16 layer, the 4-bit branch divides 64 logical weight positions by 2 and registers a `[32,1]` empty uint8 slot.

### On the stage

- The opening card continues Step 2's `load_in_8bit=false` route into `create_qweight_for_4bit()`. The layer is a constructed one-shard `down_proj` teaching example with `input_size_per_partition=8`, `sum(output_partition_sizes)=8`, and `params_dtype=torch.bfloat16`. Its 8 × 8 dimensions are not Phi-4-mini dimensions. BF16 matches the pinned checkpoint's `torch_dtype`, but the small shape is only for hand arithmetic.
- `params_dtype` means the model's parameter type. BF16 has 16 bits. A uint8 cell is an unsigned 8-bit cell and occupies one byte. Neither term means that this empty slot already contains 16-bit values. The ratio card computes `quant_ratio = 16÷8 = 2` and calls it the divisor for this BF16 allocation. `pack_factor` saves that same divisor.
- The position card computes `total_size = input_size_per_partition × sum(output_partition_sizes) = 8×8 = 64`. These are logical weight positions, not loaded values or bytes. The alignment check computes `64 % 2 = 0`, so division leaves nothing over and allocation can proceed without inventing padding.
- The closing card creates `qweight = torch.empty(64÷2, 1, dtype=torch.uint8)`, giving shape `[32,1]` and 32 empty bytes. It shows `pack_factor=quant_ratio=2` and registers `qweight` under the name `layer.weight`, so the layer can find the parameter by that name. Here empty means allocated but uninitialized, not zero-filled. No checkpoint numbers have loaded. The next step needs quantization metadata to interpret stored bytes and restore values.
- Blue marks only the record being added. The final state preserves the 4-bit branch, ratio, logical count, exact division, empty slot and registration. Phones keep both `64 % 2 = 0` and `64 ÷ 2 = 32`, shorten the ratio glosses to `= slot divisor` and `pack_factor saves it`, use an arrow for the registration name, and preserve `pack_factor=quant_ratio=2`. Reduced motion shows this completed chain directly, without a loop badge.

### Formula and symbols

$$r=\frac{\operatorname{bits}(d)}{\operatorname{bits}(\texttt{uint8})}$$

$$N=I\times\sum_j O_j,\qquad N\bmod r=0$$

$$q=\operatorname{empty}\left(\frac{N}{r},1,\texttt{uint8}\right),\qquad \operatorname{bytes}(q)=\frac{N}{r}$$

| Symbol | What it means | From where |
|---|---|---|
| $d$ | `params_dtype`, the model parameter type | Constructed BF16 input; the checkpoint also declares `torch_dtype="bfloat16"` |
| $r$ | `quant_ratio`, later saved as `pack_factor` | `calculate_quant_ratio(params_dtype)` |
| $I$ | `input_size_per_partition` | 8 in the constructed layer |
| $O_j$ | One entry in `output_partition_sizes` | The example has one entry, 8 |
| $N$ | `total_size`, the number of logical weight positions | $I\times\sum_jO_j$ |
| $q$ | Empty `qweight` parameter | `torch.empty(N/r, 1, dtype=torch.uint8)` |

The byte count follows because each uint8 cell occupies one byte. The ratio comes from the pinned implementation; this slide does not replace it with a universal claim about every possible `params_dtype`.

### The numbers on the stage

| Record | Substitution | Result |
|---|---|---|
| Packing ratio | $16\div8$ | $r=2$ |
| Logical positions | $8\times8$ | $N=64$ |
| Alignment | $64\bmod2$ | 0 left over |
| Empty slot rows | $64\div2$ | 32 |
| Empty storage | $32\times1$ uint8 cells × 1 byte | 32 bytes |
| Registered parameter | `pack_factor=quant_ratio=2` | `qweight → layer.weight`, still empty |

### Source and scope

- `python/sglang/srt/layers/quantization/bitsandbytes.py:183-189` in `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` defines `calculate_quant_ratio`: floating-point types use `torch.finfo(dtype).bits`, divided by `torch.iinfo(torch.uint8).bits`.
- `bitsandbytes.py:226-251` computes `total_size`, rejects a nonzero remainder, allocates `[total_size//quant_ratio,1]` with `dtype=torch.uint8`, and sets `pack_factor`. `bitsandbytes.py:263-270` selects this 4-bit branch and registers `layer.weight`. Implementation-only, not drawn on this stage: the same allocation also sets `use_bitsandbytes_4bit=true`.
- `layers/linear.py:245-279` documents `params_dtype` as the parameter data type and passes it into the selected method. The pinned checkpoint's top-level `torch_dtype` is `bfloat16`; this step deliberately fixes the constructed layer to the same type rather than deriving all model-construction options.
- The 8 × 8 shape and its 64 positions are a constructed example. They are not dimensions or memory measurements from Phi-4-mini. The 32 bytes describe only this example's empty `qweight`, not the 2.86 GB runtime total from Step 1.

**Not expanded in this deep dive:** NF4, double quantization, actual checkpoint bytes, quantization metadata, dequantization, shard offsets, matmul, skipped-layer routing, fused layers with multiple output sizes, other `params_dtype` values, tensor parallelism, throughput, latency and accuracy. No model, checkpoint, kernel or GPU ran.

### Next

Step 4 reads the quantization metadata associated with the packed checkpoint weight. The loader reconstructs `QuantState`, loads the packed `.weight` into Step 3's empty slot, and attaches the state. A later computation restores a block multiplier and two selected weights.

## Step 4 · Metadata restores multiplier 2 and two selected weights

> **In one line:** Constructed metadata restores block multiplier 2, then turns NF4 codes 0 and 15 into selected weights −2 and +2.

### On the stage

- This constructed example continues Step 3's one-shard `down_proj`: `QuantState.shape=[8,8]`, so the logical tensor has 64 positions and the packed uint8 `qweight` has shape `[32,1]`. The stage selects only two of the 64 logical codes, 0 and 15. The other 62 codes and the full output tensor are not drawn.
- Six checkpoint entries share the `down_proj` prefix: `.weight`, `.weight.absmax`, `.weight.quant_map`, `.weight.nested_absmax`, `.weight.nested_quant_map`, and `.weight.quant_state.bitsandbytes__nf4`. They are tensor entries inside checkpoint weight files, not necessarily six separate files. All stored values are synthetic deserialization inputs, not quantizer output or values from Phi-4-mini.
- `.weight.absmax=[127]` stores a code for the shared block multiplier, not the floating multiplier 127. `.weight.quant_map` is the NF4 codebook, a 16-row 4-bit lookup table: code 0 maps to −1 and code 15 to +1. `.weight.nested_quant_map[127]=0` is the second lookup, `.weight.nested_absmax=[1]` is that table's multiplier, and `nested_offset=2` is added afterward. The serialized NF4 marker supplies `quant_type="nf4"`, `dtype="bfloat16"`, `nested_dtype="float32"`, `shape=[8,8]`, `blocksize=64`, and `nested_blocksize=256`, the outer-code group size.
- Order matters. `QuantState.from_dict` reads only the five metadata entries, excluding `.weight`. Next, `model.load_weights` fills Step 3's empty `qweight` with the packed `.weight` record. Only then does the loader attach the shard-indexed dictionary `{0: QuantState}` to `qweight.bnb_quant_state`. A later dequantization computation reads `quant_states[0]` from that dictionary: it restores block multiplier `0×1+2=2`, reads the two NF4 values, and computes `−1×2=−2` and `+1×2=+2`. Dequantization means using codes and metadata to reconstruct approximate floating-point weights. The loader does not perform this restoration while loading or attaching.
- Blue marks only the record being added. Phones shorten the shared prefix and some field names, compress the three loading events into two lines, and combine the NF4 lookups with their products. They keep all six entries, the three loading events, required dtype fields, multiplier arithmetic, 16-row NF4 table, two products and next consumer. Reduced motion shows the complete chain directly with no loop badge. The final handoff keeps the packed weight and `{0: QuantState}` attached. Step 5 derives the required `bnb_shard_offsets` for `apply_bnb_4bit`, which slices the packed weight before calling `matmul_4bit`. No full-tensor dequantization or matmul runs here.

### Formula and symbols

$$S=\operatorname{QuantState.from\_dict}(M)$$

$$s=M_{\mathrm{nested\_quant\_map}}[a]\times n+o$$

$$\widehat{w}_c=M_{\mathrm{quant\_map}}[c]\times s$$

| Symbol | What it means | From where |
|---|---|---|
| $M$ | The five serialized metadata entries, including packed `quant_state.bitsandbytes__nf4`; excludes `.weight` | This step's synthetic stored fields and serialized marker |
| $S$ | Unpacked `QuantState`, later stored as entry 0 in `qweight.bnb_quant_state = {0: QuantState}` | `QuantState.from_dict` in the loader |
| $a$ | Stored outer-scale code | `.weight.absmax=[127]` |
| $n$ | Nested scale multiplier | `.weight.nested_absmax=[1]` |
| $o$ | Offset added after reading the nested code | `nested_offset=2` in the serialized NF4 state |
| $s$ | Restored floating scale for this 64-value block | $M_{\mathrm{nested\_quant\_map}}[a]\times n+o$ |
| $c$ | One selected logical NF4 code | 0 or 15 in this example |
| $\widehat{w}_c$ | Approximate floating weight restored from code $c$ | NF4 codebook value × $s$ |

The `nested_blocksize=256` field describes how outer-scale codes are grouped. It does not add another factor to this one-code substitution. `blocksize=64` matches the 64 logical positions in this constructed tensor.

### The numbers on the stage

| Record | Substitution | Result |
|---|---|---:|
| Logical positions | $8\times8$ | 64 |
| Packed uint8 cells | Step 3: $64\div2$ | 32, shape `[32,1]` |
| Nested codebook lookup | $M_{\mathrm{nested\_quant\_map}}[127]$ | 0 |
| Restored block multiplier | $0\times1+2$ | 2 |
| NF4 lookup, code 0 | $M_{\mathrm{quant\_map}}[0]$ | −1 |
| NF4 lookup, code 15 | $M_{\mathrm{quant\_map}}[15]$ | +1 |
| Selected weight, code 0 | $-1\times2$ | −2 |
| Selected weight, code 15 | $+1\times2$ | +2 |

These two products restore only the selected values. They do not show the other 62 outputs, a complete dequantized tensor, or a matmul result.

### Source and scope

- `Awesome/sglang/quantization/unsloth.md:30-57` introduces the six suffixes and says that metadata supports reconstruction. The pinned implementation gives the more precise reading used here: these are checkpoint tensor entries; double quantization stores outer-scale codes; `nested_quant_map` is a second codebook, not a block-to-scale index; and the NF4 state also carries shape and block information.
- `model_loader/loader.py:2749-3218` in `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` defines `BitsAndBytesModelLoader`. `loader.py:2972-3014` gathers the 4-bit metadata and reconstructs `QuantState`; `:3121-3125` loads the packed `.weight`; `:3139-3178` places that state at numeric shard index 0 and attaches the resulting dictionary after the packed-weight producer. This example uses one shard. Pre-quantized tensor parallelism is rejected at `:3109-3115` and is not expanded.
- In `bitsandbytes-foundation/bitsandbytes@4bca84499ad194d6c37e77dfcf99201b81dc6981`, `functional.py:607-655` maps checkpoint fields into `QuantState`; `:634-654` maps `nested_offset` to the outer `offset`. `functional.py:1116-1137` dequantizes the outer absmax codes and adds that offset before restoring 4-bit weights.
- `functional.py:349-401` constructs the sorted dynamic 8-bit map with zero at index 127. `functional.py:885-901,944-947` defines NF4 endpoints −1 at code 0 and +1 at code 15. `csrc/kernels.cu:116-167` independently shows those two consumer results.
- The fields are a hand-constructed deserialization example chosen for exact arithmetic. They are not output from `quantize_4bit`, and this example does not demonstrate how a quantizer would produce them. The pinned checkpoint declares `bnb_4bit_quant_type="nf4"` and `bnb_4bit_use_double_quant=true`, meaning that the block multiplier itself also uses a codebook.

**Not expanded in this deep dive:** shard-offset derivation, packed nibble layout, the other 62 codes, full-tensor dequantization, `matmul_4bit`, GEMV eligibility, fused or stacked shards, online quantization, MoE dequantization, throughput, latency and accuracy. No model, checkpoint, quantizer, kernel or GPU ran.

### Next

Step 5 derives `bnb_shard_offsets` from `QuantState.shape` and `pack_factor`, then follows the packed slice and its state into `matmul_4bit`, which multiplies input by restored weights. `layers/quantization/bitsandbytes.py:363-419` contains that consumer path.

## Step 5 · Offsets locate the shard, and one constructed matmul returns 2

> **In one line:** The loader's offsets select 32 packed rows, the apply path selects eight output columns, and a constructed BF16 input produces 2 followed by seven zeros.

### On the stage

- This step keeps Step 4's one-shard `down_proj`, with `QuantState.shape=[8,8]`, `pack_factor=2`, packed uint8 `qweight` shape `[32,1]`, and `qweight.bnb_quant_state={0: QuantState}`. An offset is a boundary number inside one stored array. The loader computes `8×8÷2=32` packed uint8 rows and constructs `bnb_shard_offsets=[0,32]`. These numbers count packed rows, not logical output columns.
- The stage shows `apply_bnb_4bit` selecting `qweight[0:32]`, transposing that `[32,1]` packed slice to `[1,32]`, and passing it with `quant_states[0]` to `matmul_4bit`. The BF16 output workspace is `[1,8]`. Independently, `QuantState.shape[0]=8` sets the output width. The destination is `out[:,0:8]`, and `current_index` advances from 0 to 8. The stage uses `0:8` for that output-column range; it is not another stored offset tensor.
- The constructed input is `x=[1,2,0,0,0,0,0,0]`, already BF16 with shape `[1,8]`, and bias is absent. The stage uses two plain operations for `matmul_4bit`: restore the logical weights, then multiply the input. The source section below identifies the exact general path used for this constructed width. The slide does not claim that every 4-bit call materializes a full weight tensor.
- Step 4 showed only two selected values. To make one complete hand-computed output, this step newly assigns code 0 to `W[0,0]`, code 15 to `W[0,1]`, and code 7 to the other 62 positions. NF4 code 7 maps to zero. With the same block multiplier 2, row 0 becomes `[-2,2,0,0,0,0,0,0]`, and every other row is zero. Then `y0=1×(−2)+2×2=2`; the other seven outputs are zero. The result `[2,0,0,0,0,0,0,0]` fills `out[:,0:8]` as BF16.
- Blue marks only the record being added. Phones preserve the two slice spaces, the attached state dictionary, `matmul_4bit`, the restore-then-multiply chain, all constructed inputs, the product and the output, using ellipses for repeated zeros. Reduced motion shows the complete chain directly with no loop badge. The final handoff introduces Step 6's `llm_int8_skip_modules`. These values are constructed source-level arithmetic, not output from a model, checkpoint, quantizer, kernel or GPU.

### Formula and symbols

For shard $i$, the loader and apply loop use two independent coordinates:

$$n_i=\frac{\prod(S_i)}{r},\qquad b_0=0,\qquad b_{i+1}=b_i+n_i$$

$$O_i=S_i[0],\qquad c_0=0,\qquad c_{i+1}=c_i+O_i$$

$$\operatorname{dequantize\_4bit}(B)=W^{T},\qquad y=\operatorname{linear}\left(x,\operatorname{dequantize\_4bit}(B)^{T}\right)=xW^{T}$$

$$y_j=\sum_k x_kW_{j,k}$$

| Symbol | What it means | From where |
|---|---|---|
| $S_i$ | `QuantState.shape` for shard $i$ | Step 4's `[8,8]`; this slide has only $i=0$ |
| $r$ | `pack_factor` | Step 3's BF16-to-uint8 ratio, 2 |
| $n_i$ | Packed uint8 rows occupied by shard $i$ | $\prod(S_i)/r$ |
| $b_i$ | `bnb_shard_offsets` boundary in packed-row space | Loader's zero and cumulative sum |
| $O_i$ | Logical output width contributed by shard $i$ | $S_i[0]$, here 8 |
| $c_i$ | Teaching shorthand for the apply loop's `current_index` in output-column space | Zero plus preceding output widths; not a stored checkpoint tensor |
| $B$ | One-row packed uint8 input passed to `matmul_4bit` | Step 4's `[32,1]` shard after SGLang's `.t()`, giving `[1,32]` |
| $x$ | Constructed BF16 input row | `[1,2,0,0,0,0,0,0]` on the stage |
| $W$ | Logical BF16 weight matrix in its original orientation | Constructed NF4 codes and Step 4's multiplier |
| $y$ | Constructed output row | $xW^T$, copied into `out[:,0:8]` |

Three orientations must stay separate. SGLang's packed `.t()` produces one-row $B$. Because $B$ has one row, `dequantize_4bit(B)` returns $W^T$. `MatMul4Bit` then applies another `.t()` before calling `F.linear`, so the second argument is $W$. `F.linear(x,W)` computes $xW^T$.

### The numbers on the stage

| Record | Substitution | Result |
|---|---|---:|
| Packed rows | $8\times8\div2$ | 32 |
| Packed-row offsets | $b_0=0$, $b_1=0+32$ | `bnb_shard_offsets=[0,32]` |
| Packed slice for `matmul_4bit` | `[32,1]` followed by `.t()` | uint8 `[1,32]` |
| Output slice | $O_0=8$, $c_0=0$, $c_1=0+8$ | `out[:,0:8]`, `current_index: 0→8` |
| Constructed row 0 | Codes 0, 15, then six copies of code 7; multiplier 2 | `[-2,2,0,0,0,0,0,0]` |
| First output | $1\times(-2)+2\times2$ | 2 |
| Complete output | The first product and seven zero rows | `[2,0,0,0,0,0,0,0]` in BF16 |

Only the first weight row has nonzero values. The other seven output values are therefore zero for this constructed input. No bias is added.

### Source and scope

- `python/sglang/srt/model_loader/loader.py:3174-3191` in `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` computes each packed row count as `math.prod(quant_state.shape)//pack_ratio`, prefixes it with zero, and forms cumulative `bnb_shard_offsets`. The one-shard example evaluates that rule without introducing a fused-layer example.
- `layers/quantization/bitsandbytes.py:272-281` selects the 4-bit apply method. `:363-395` casts activations to BF16, allocates the BF16 output, calls `apply_bnb_4bit`, restores the original dtype when needed, and adds optional bias afterward. `:398-419` slices packed rows with `bnb_shard_offsets`, transposes each packed slice, calls `matmul_4bit`, and copies each shard result into the output columns tracked by `current_index`.
- In `bitsandbytes-foundation/bitsandbytes@4bca84499ad194d6c37e77dfcf99201b81dc6981`, `autograd/_functions.py:301-333,372-393` selects `MatMul4Bit` for this 8-wide, non-64-aligned example. That path calls `dequantize_4bit` and then `torch.nn.functional.linear`. `functional.py:885-901` supplies NF4 code 7 as zero and the two endpoints used in Step 4. `functional.py:1071-1141` reconstructs the logical weights with the state's dtype.
- The code assignments, input and output are a constructed example chosen for exact arithmetic. They are not values from Phi-4-mini or measurements from an executed kernel. A single shard is sufficient to demonstrate both coordinate spaces; it does not demonstrate fused gate/up components.

**Not expanded in this deep dive:** fused multi-shard examples, packed nibble layout, GEMV execution, MoE dequantization, inputs with more than two dimensions, non-BF16 activation casts, bias addition, tensor parallelism, skipped-layer routing, throughput, latency and accuracy. Pre-quantized BNB tensor parallelism is rejected by the pinned loader and is not relabelled as these fused-component offsets. No model, checkpoint, quantizer, kernel or GPU ran.

### Next

Step 6 follows `llm_int8_skip_modules` into `is_layer_skipped_bnb`. Exact dot-separated component matches and prefix matches select `UnquantizedLinearMethod` for named layers while ordinary layers keep the BNB path from Steps 2–5.

## Step 6 · Skip names select unquantized BF16 layers

> **In one line:** Exact skip-name matches select `UnquantizedLinearMethod`, which registers an ordinary BF16 parameter as `layer.weight`.

### On the stage

- The checkpoint supplies four names in `llm_int8_skip_modules`: `lm_head`, `multi_modal_projector`, `merger` and `modality_projection`. A component is the text between dots. A cumulative prefix joins components from the left. OR accepts either exact match, never a substring. `UnquantizedLinearMethod` means the ordinary-precision method.
- Two negative examples keep BNB. Step 2's `model.layers.0.mlp.down_proj` matches no listed component or prefix. The new constructed near-name `model.lm_head_extra` also has no exact match: `lm_head_extra` is not `lm_head`.
- `lm_head` matches both the complete component and the one-component prefix `lm_head`. `model.merger` matches only component `merger`; its cumulative prefixes `model` and `model.merger` are not skip names, but the OR still skips quantization. The other two listed names also match their layers. Every listed layer therefore selects `UnquantizedLinearMethod`; ordinary `LinearBase` layers keep `BitsAndBytesLinearMethod`.
- A new constructed skipped `lm_head` reuses only the small 8 × 8 teaching shape. Its BF16 parameter has shape `[8,8]`, so 64 values occupy `64×2 B=128 B`. Step 3's constructed `down_proj` packs the same number of logical positions into uint8 `[32,1]`, or 32 B. The skipped parameter registers as `layer.weight`, which this layer reads on a later forward. These are different constructed layers and two slot-only accounts, not dimensions or a complete memory account for Phi-4-mini. This slide does not choose an apply backend.
- Blue marks only the record being added. Phones shorten the prefixes and combine the negative routes. They label the near-name as constructed and keep both constructed layer identities, `lm_head` and the earlier `down_proj`, with a slot-only boundary. They preserve the four skip names, both match rules, the `UnquantizedLinearMethod = ordinary precision` gloss, registration as `layer.weight`, the later-forward consumer and the BF16 allocation contrast. Reduced motion shows the complete routes with no loop badge. Before the last phase, the map marks Step 6 as current; only the final phase marks the chapter complete.

### Formula and symbols

For a `LinearBase` prefix $p$ and skip set $S$:

$$C(p)=\operatorname{split}(p,\texttt{"."}),\qquad P(p)=\left\{\operatorname{join}(C(p)_{1..i},\texttt{"."})\mid 1\le i\le |C(p)|\right\}$$

$$\operatorname{skip}(p,S)=\left(S\cap C(p)\ne\varnothing\right)\lor\left(S\cap P(p)\ne\varnothing\right)$$

$$M(p)=\begin{cases}\texttt{UnquantizedLinearMethod},&\operatorname{skip}(p,S)\\\texttt{BitsAndBytesLinearMethod},&\text{otherwise}\end{cases}$$

$$W=\operatorname{empty}(O,I,\texttt{params\_dtype}),\qquad \operatorname{bytes}(W)=O\times I\times2\quad(\texttt{BF16})$$

| Symbol | What it means | From where |
|---|---|---|
| $p$ | One `LinearBase` prefix | The route cards; the near-name is constructed |
| $S$ | `llm_int8_skip_modules` | Four names in the pinned checkpoint |
| $C(p)$ | Dot-separated components of $p$ | `prefix.split(".")` |
| $P(p)$ | All cumulative prefixes of $p$ | Joining one, two, and more leading components |
| $M(p)$ | Method selected for this linear layer | `BitsAndBytesConfig.get_quant_method` |
| $O,I$ | Output and input sizes of the constructed skipped layer | Both are 8 in the new example |
| $W$ | BF16 parameter allocated and registered as `layer.weight` | Shape `[8,8]` on the stage; the layer reads it on a later forward |

### The numbers on the stage

| Input | Component and prefix result | Selected method or size |
|---|---|---|
| `model.layers.0.mlp.down_proj` | No listed match | `BitsAndBytesLinearMethod` |
| `model.lm_head_extra` | `lm_head_extra` is not `lm_head`; no match | `BitsAndBytesLinearMethod` |
| `lm_head` | Component `lm_head`; prefix `lm_head` | `UnquantizedLinearMethod` |
| `model.merger` | Component `merger`; no skip-name prefix match | `UnquantizedLinearMethod` |
| Constructed BF16 slot | $8\times8\times2$ B | 128 B, shape `[8,8]` |
| BNB comparison from Step 3 | $64\div2$ uint8 cells × 1 B | 32 B, shape `[32,1]` |

The byte contrast covers only these two constructed slots. It does not replace Step 1's article-reported whole-model memory comparison.

### Source and scope

- `unsloth/Phi-4-mini-instruct-bnb-4bit@cece1fd36f04ff79f55ec861f206ca4e16acea6e`, `config.json` under `quantization_config.llm_int8_skip_modules`, supplies the four names.
- `python/sglang/srt/layers/quantization/bitsandbytes.py:156-184` in `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` selects `UnquantizedLinearMethod` for a skipped `LinearBase`. It computes exact component matches and cumulative-prefix matches, then ORs the two results.
- `layers/quantization/unquant.py:1048-1071` allocates an ordinary `[sum(output_partition_sizes),input_size_per_partition]` parameter with `params_dtype` and registers it as `layer.weight`. This slide stops at registration and does not claim which apply backend a deployment selects.
- The near-name, 8 × 8 `lm_head`, byte counts and route animation are teaching constructions. No model, checkpoint, kernel or GPU ran.

**Not expanded in this deep dive:** loading values into the skipped parameter, optimized unquantized kernels, embeddings, `FusedMoE`, non-linear layers, other checkpoint skip lists, throughput, latency, accuracy and a new whole-model memory estimate.

### Next

This closes the chapter. The six steps now connect the reported memory cost, BNB configuration, packed allocation, metadata, 4-bit apply and skipped unquantized layers.
