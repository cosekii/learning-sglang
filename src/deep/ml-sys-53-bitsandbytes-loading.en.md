## Step 1 · The reported memory cost drops by 61%

> **In one line:** For the same Phi-4-mini family, the article reports 2.86 GB of GPU memory for BNB 4-bit instead of 7.27 GB without quantization.

### On the stage

- This step compares two article-reported runtime GPU-memory values for `Phi-4-mini-instruct`. The original model has no 4-bit quantization. The other model uses BNB, short for BitsAndBytes, the quantization library associated with this checkpoint. BNB-quantized linear weights use 4 bits, a unit introduced in Ch. 10 Step 1. The checkpoint does not quantize every weight: `lm_head`, `multi_modal_projector`, `merger` and `modality_projection` are listed as skip modules. These GB values are not checkpoint file sizes.
- Both bars start at zero and use the same 0–8 GB scale. Orange marks article-reported GPU memory. The `PHI-4-MINI-INSTRUCT` bar appears first with 7.27 GB, then the `PHI-4-MINI-INSTRUCT-BNB-4BIT` bar appears with 2.86 GB. Blue marks only the record being added.
- The saving card computes `7.27−2.86=4.41 GB` and `4.41÷7.27≈61%`. It answers the chapter's opening cost question before naming any loading mechanism. The scale statement stays visible when the single closing handoff appears: `Next: choose BNB before creating weight slots.` The map marks Steps 4–6 as planned.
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

- The opening card continues Step 2's `load_in_8bit=false` route into `create_qweight_for_4bit()`. The layer is a constructed teaching example with `input_size_per_partition=8`, `sum(output_partition_sizes)=8`, and `params_dtype=torch.bfloat16`. Its 8 × 8 dimensions are not Phi-4-mini dimensions. BF16 matches the pinned checkpoint's `torch_dtype`, but the small shape is only for hand arithmetic.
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

Step 4 reads the quantization metadata associated with the packed checkpoint weight. It shows how that metadata lets a later operation restore values; the empty slot from this step does not restore anything by itself.
