## Step 1 · Direct packed allocation, not a BF16 conversion

> **In one line:** SGLang allocates two packed expert tensors directly; their 96 KiB payload is 75% below the 384 KiB BF16 reference account.

### On the stage

- The example fixes `E=2` local experts, `H=256` hidden values, `I=128` intermediate values, TP 1 and EP 1. The two tensors are `w13`, the fused gate/up projection, and `w2`, the down projection. These dimensions are constructed for exact arithmetic, not read from a checkpoint.
- The left panel is only an unquantized BF16 reference account. It does not become the right panel. The right panel allocates W4 storage directly, so there is no BF16-to-INT4 conversion arrow.
- First `w13` gains its packed shape and byte field. Then `w2` gains its packed fields. Separate totals show `262,144 + 131,072 = 393,216 B = 384 KiB` for the BF16 reference and `65,536 + 32,768 = 98,304 B = 96 KiB` for direct packed allocation. The final saving is 288 KiB, or 75% of the reference payload. There is no running BF16-to-W4 account.
- `torch.int8` is only the storage container. Each byte holds two INT4 codes, so the packed last axis has half as many elements. Blue marks only the allocation being revealed. The final and reduced-motion frames keep both records, every shape and byte calculation, the separate reference and packed totals, the saving and the seven-step map. Ch. 10 Steps 1 and 6 already supplied the generic 75% ratio and packing rule; this step applies those rules to W4AFp8's direct allocations.

### Formula and symbols

$$S_{13}=[E,2I,H]=[2,256,256],\qquad P_{13}=[E,2I,H/2]=[2,256,128]$$
$$S_2=[E,H,I]=[2,256,128],\qquad P_2=[E,H,I/2]=[2,256,64]$$
$$B_{ref}=\sum_j V_j\times2,\qquad B_{packed}=\sum_j V_j\div2$$
$$B_{saved}=B_{ref}-B_{packed},\qquad r=B_{saved}/B_{ref}$$

| Symbol | What it means | From where |
|---|---|---|
| $S_{13},S_2$ | Logical BF16 shapes of `w13` and `w2` | The reference panel |
| $P_{13},P_2$ | Directly allocated packed shapes | The W4 allocation panel |
| $V_j$ | Logical value count for tensor $j$ | The product of its three logical dimensions |
| $B_{ref}$ | BF16 reference bytes | 2 B per logical value |
| $B_{packed}$ | Packed payload bytes | One byte per two INT4 codes |
| $B_{saved}$ | Bytes saved in weight payload | Reference minus packed payload |
| $r$ | Saved share of the reference payload | $B_{saved}/B_{ref}$ |
| `E`, `H`, `I` | Experts, hidden size and intermediate size | Constructed values 2, 256 and 128 |
| W4 | Four bits per logical weight | The stage's plain-language definition |
| payload | Bytes used by those weights, excluding scales and metadata | The scope line on the stage |
| TP, EP | Tensor and expert parallel widths | Fixed to 1, so no split occurs |
| `torch.int8` | An 8-bit container for two INT4 codes | The pinned W4AFp8 allocation and CUTLASS shape check |
| KiB | 1,024 bytes | The stage's unit conversion |

### The numbers on the stage

| Record | BF16 reference | Direct packed allocation |
|---|---:|---:|
| `w13` | $2\times256\times256\times2=262,144$ B = 256 KiB | $131,072\div2=65,536$ B = 64 KiB |
| `w2` | $2\times256\times128\times2=131,072$ B = 128 KiB | $65,536\div2=32,768$ B = 32 KiB |
| Both tensors | $262,144+131,072=393,216$ B = 384 KiB | $65,536+32,768=98,304$ B = 96 KiB |
| Saving | — | $393,216-98,304=294,912$ B = 288 KiB = 75% |

The two totals stay in separate accounts. No phase mixes a packed tensor with a BF16 reference tensor or depicts a runtime conversion.

### Source and scope

All implementation references use `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`:

- `python/sglang/srt/layers/quantization/unquant.py:1379-1438` supplies the logical unquantized `w13` and `w2` shapes.
- `python/sglang/srt/layers/quantization/w4afp8.py:132-169` directly allocates packed int8 tensors with halved last axes.
- `python/sglang/srt/layers/moe/cutlass_w4a8_moe.py:77-85,109-125` calls those tensors INT4-packed and doubles the packed dimension to recover logical dimensions.
- `python/sglang/srt/layers/quantization/base_config.py:24-47` supplies the lifecycle names used by the map. `python/sglang/srt/layers/quantization/w4afp8.py:93-105` supplies the per-layer config routing named by the next step. The map lists future steps but does not implement them here.

**Not expanded in this deep dive:** scale tensors and their layouts, other metadata, activation formats, CUTLASS execution, QAT, generic PTQ, Marlin, NVFP4, DeepEP, latency, VRAM and accuracy. The 75% figure covers only weight payload. No model, checkpoint, kernel or GPU ran.

### Next

Step 2 follows the map to config routing: it chooses the quantization method for each layer type. It does not repeat this byte account.

## Step 2 · Config routes linear and MoE layers to different methods

> **In one line:** One W4AFp8 config gives an ordinary linear layer dynamic FP8 and the standard MoE path W4AFp8 with static checkpoint activation scales.

### On the stage

- Step 1's byte account stays behind. The new input is `quant_method = "w4afp8"`. Initially neither layer card has a method.
- `W4AFp8Config.from_config` then fills one persistent config record. Both checkpoint flags are true because the string `w4afp8` contains both `fp8` and `w4afp8`. The phone states the same derivation beside the flags. The record also fixes linear activations to `dynamic` and MoE activations to `static`.
- `get_quant_method(layer, prefix)` reads the layer type and its state-dict prefix. The ordinary, unskipped `LinearBase` named `mlp.q_proj` receives `Fp8LinearMethod`. Its activation scale is dynamic, meaning that it is computed at runtime rather than loaded as a static input scale.
- The `FusedMoE` named `mlp.experts` receives `W4AFp8MoEMethod`. Its standard MoE path uses static activation scales already stored in the checkpoint. Blue marks only the config or route being revealed. The final and reduced-motion frames keep the config, both prefixes, both selected methods and the handoff to `create_weights`; no weights are allocated in this step.

### Formula and symbols

$$q=\texttt{"w4afp8"}$$
$$f_8=\operatorname{contains}(q,\texttt{"fp8"})=\mathrm{true},\qquad f_{w4}=\operatorname{contains}(q,\texttt{"w4afp8"})=\mathrm{true}$$
$$R(\ell,p)=\begin{cases}\texttt{Fp8LinearMethod},&\ell=\texttt{LinearBase}\\\texttt{W4AFp8MoEMethod},&\ell=\texttt{FusedMoE}\end{cases}$$

This scoped $R$ covers only the two ordinary, unskipped inputs drawn on the stage.

| Symbol | What it means | From where |
|---|---|---|
| $q$ | The `quant_method` string | The config input on the stage |
| $f_8,f_{w4}$ | Whether the checkpoint has FP8 and W4AFp8 serialization | Substring tests in `from_config` |
| $R(\ell,p)$ | The quantization method selected for layer $\ell$ at prefix $p$ | `get_quant_method(layer, prefix)` |
| $\ell$ | The layer's runtime type | `LinearBase` or `FusedMoE` on the two route cards |
| $p$ | The layer's state-dict prefix | `mlp.q_proj` or `mlp.experts`, constructed for this example |
| dynamic | Compute the activation scale at runtime | The linear route and `fp8.py:772-788` |
| static | Use the checkpoint's activation scale | The MoE route and `w4afp8.py:271-289` |

### The numbers on the stage

| Input or layer | Rule applied on the stage | Result |
|---|---|---|
| `quant_method="w4afp8"` | Test for `fp8` and `w4afp8` substrings | Both checkpoint flags are `true` |
| Ordinary `LinearBase`, `prefix="mlp.q_proj"` | Match the ordinary linear branch shown on the stage | `Fp8LinearMethod`, `linear_activation_scheme="dynamic"` |
| `FusedMoE`, `prefix="mlp.experts"` | Match the `FusedMoE` branch | `W4AFp8MoEMethod`, `moe_activation_scheme="static"` |

The two prefixes are constructed labels that make the routing inputs visible. They are not checkpoint measurements or real model names.

### Source and scope

All implementation references use `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`:

- `python/sglang/srt/layers/quantization/w4afp8.py:77-91` reads `quant_method`, derives both checkpoint flags and fixes the two activation schemes.
- `python/sglang/srt/layers/quantization/w4afp8.py:93-105` routes an unskipped `LinearBase` to `Fp8LinearMethod` and a `FusedMoE` to `W4AFp8MoEMethod`.
- `python/sglang/srt/layers/quantization/fp8.py:741-788` shows that a dynamic linear path registers no static `input_scale`; `python/sglang/srt/layers/quantization/w4afp8.py:257-289` reduces the MoE checkpoint input scales to static FP32 scalars after loading.
- `python/sglang/srt/layers/quantization/base_config.py:278-291` defines the `get_quant_method(layer, prefix)` contract. The selected method, rather than the config itself, owns the following `create_weights` call.

**Not expanded in this deep dive:** a `LinearBase` whose prefix matches `ignored_layers` returns `UnquantizedLinearMethod`; unsupported module types return `None`. Those branches are outside this two-route slide. Tensor allocation, checkpoint loading, scale interleaving, `apply`, backend selection, DeepEP, other quantization formats, latency and accuracy are also not expanded. No model, checkpoint, weights or GPU ran.

### Next

Step 3 calls `create_weights` on the selected `W4AFp8MoEMethod`. The method allocates Step 1's `w13` and `w2` slots on the same constructed MoE layer; the linear route remains a contrasting path, not another layer added to the byte account.

## Step 3 · `create_weights` registers slots before loading

> **In one line:** The selected MoE method registers two empty int8 weights, two float32 weight-scale placeholders and two BF16 input-scale placeholders before any checkpoint values arrive.

### On the stage

- Step 2's `W4AFp8MoEMethod` receives the constructed inputs `E=2`, `H=256`, `I=128` and `group=128`. A group is 128 logical weights that share one scale.
- The six parameter records begin as `registered: pending` and appear one at a time. `w13_weight` and `w2_weight` use `torch.empty` with `torch.int8`: storage and shape exist, but checkpoint values have not arrived. Their packed shapes are the ones derived in Step 1, so this step does not repeat the byte account.
- `w13_weight_scale_inv` and `w2_weight_scale_inv` start as `torch.zeros` with `torch.float32`. The stage glosses `float32` as 32 bits per scale. These are initialized placeholders, not checkpoint scale values. Their last dimensions come from `256 ÷ 128 = 2` and `128 ÷ 128 = 1` groups.
- `w13_input_scale` and `w2_input_scale` start as `torch.ones` with `torch.bfloat16`. The first has gate and up values for each of two experts, hence `[2,2]`; the second has one down value per expert, hence `[2]`. Later post-processing replaces these initial values.
- Blue marks only the parameter being registered. The stage marks the slots as before loading and says no checkpoint has been loaded. The final and reduced-motion frames retain the selected method, all six initializers, dtypes and shapes, plus the handoff to loading and post-processing.

### Formula and symbols

$$P_{13}=[E,2I,H/2]=[2,256,128],\qquad P_2=[E,H,I/2]=[2,256,64]$$
$$G_{13}=[E,2I,H/g]=[2,256,2],\qquad G_2=[E,H,I/g]=[2,256,1]$$
$$A_{13}=[E,2]=[2,2],\qquad A_2=[E]=[2]$$

| Symbol | What it means | From where |
|---|---|---|
| $P_{13},P_2$ | Shapes of the two empty int8 weight parameters | Step 1's packed shapes; `w4afp8.py:145-169` |
| $G_{13},G_2$ | Shapes of the two float32 weight-scale placeholders | `w4afp8.py:171-196` |
| $A_{13},A_2$ | Shapes of the two BF16 input-scale placeholders | `w4afp8.py:198-211` |
| $E$ | Local experts | Constructed value 2, also used in Step 1 |
| $H$ | Hidden size | Constructed value 256 |
| $I$ | Intermediate size per partition | Constructed value 128, with TP 1 |
| $g$ | Logical weights sharing one scale | `group_size=128`, the pinned config default |

### The numbers on the stage

| Parameter | Initializer and dtype | Shape on the stage | Shape source |
|---|---|---|---|
| `w13_weight` | `torch.empty`, `torch.int8` | `[2,256,128]` | Step 1's `[E,2I,H/2]` |
| `w2_weight` | `torch.empty`, `torch.int8` | `[2,256,64]` | Step 1's `[E,H,I/2]` |
| `w13_weight_scale_inv` | `torch.zeros`, `torch.float32` | `[2,256,2]` | $H/g=256/128=2$ |
| `w2_weight_scale_inv` | `torch.zeros`, `torch.float32` | `[2,256,1]` | $I/g=128/128=1$ |
| `w13_input_scale` | `torch.ones`, `torch.bfloat16` | `[2,2]` | Two experts, each with gate and up entries |
| `w2_input_scale` | `torch.ones`, `torch.bfloat16` | `[2]` | Two experts, one down entry each |

All six rows describe registration before loading. Empty weights have no initialized values; zero and one scales are initial placeholders. None is presented as checkpoint content or as a post-processed result.

### Source and scope

All implementation references use `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`:

- `python/sglang/srt/layers/moe/fused_moe_triton/layer.py:642-655` calls the selected method's `create_weights` with the local expert count, hidden size, partitioned intermediate size and weight loader.
- `python/sglang/srt/layers/quantization/w4afp8.py:132-169` registers the two empty int8 weights; `w4afp8.py:171-196` registers the float32 zero weight scales; `w4afp8.py:198-211` registers the BF16 one input scales.
- `python/sglang/srt/layers/quantization/w4afp8.py:38-59` supplies the default `group_size=128` used by the scale shapes.
- `python/sglang/srt/model_loader/loader.py:1134-1169` calls `model.load_weights` before `postprocess_weights`; `loader.py:1185-1195` then invokes each module's `process_weights_after_loading`. That later work is the next step, not something this slide has already performed.

The separate `data-values` audit metadata records `checkpointLoaded=false` for all six records. This is probe metadata, not stage text.

**Not expanded in this deep dive:** the `GROUP` weight-loader attribute, stride tensors, `expert_offsets`, `problem_sizes1`, `problem_sizes2`, checkpoint iteration, scale interleaving, `apply`, backend selection, DeepEP, other formats and performance. The stage draws the six registered parameters, not every execution metadata field allocated by `create_weights`. No checkpoint, model or GPU ran.

### Next

Step 4 follows `model.load_weights` as it fills these parameters, then follows `process_weights_after_loading` as the two weight scales become BF16 and change from row-major to group-major layout. Step 5 separately reduces the two input-scale tensors. The current zeros and ones are only the before-loading state.

## Step 4 · Loading fills the slots; post-processing prepares weight scales

> **In one line:** The loader fills all six parameters, then post-processing converts and reorders only the two weight-scale tensors.

### On the stage

- The first frame shows the four records used in this step: two packed weights and two weight-scale tensors. The packed-weight panel shows `w13_weight` and `w2_weight` with their int8 dtypes, exact Step 1 shapes and `values: pending`. `model.load_weights` then fills all six parameters with a constructed checkpoint fixture. Both weight rows change to `values loaded` while keeping the same dtype and shape; this step does not pack them again. The same load call also fills the two input-scale tensors, whose loaded records return in Step 5.
- The weight-scale panel processes `w13_weight_scale_inv` first. Its loaded shape is `[E,R,G]=[2,256,2]`, where `R=256` output rows and `G=2` scale groups. The loaded phase shows the order input `rows [[1,2],[3,4]]` before processing. Post-processing then converts the values to BF16, changes the layout to `[E,G,R]=[2,2,256]` and appends `groups [[1,3],[2,4]]`. The same four values move. Phones abbreviate the completed fixture as `1,2|3,4 → 1,3|2,4`.
- `w2_weight_scale_inv` follows the same dtype and axis rule. Its `[2,256,1]` input has one group, so it becomes `[2,1,256]` without changing row order.
- Blue marks one load or scale operation at a time. The final and reduced-motion frames keep both packed-weight records, both before-and-after weight-scale shapes, the order fixture and the handoff to input-scale maxima.

### Formula and symbols

For one expert, let $S_{r,g}$ be the loaded weight scale at output row $r$ and scale group $g$. The pinned interleave produces $I$:

$$I_{g,r}=S_{r,g},\qquad S\in\mathbb{R}^{R\times G},\quad I\in\mathbb{R}^{G\times R}$$

| Symbol | What it means | From where |
|---|---|---|
| $S_{r,g}$ | Loaded scale for row $r$ and group $g$ of one expert | The weight-scale panel |
| $I_{g,r}$ | The same scale after interleaving | `interleave_scales` and the order fixture |
| $R$ | Output rows in one expert's projection | 256 for both constructed projections |
| $G$ | Scale groups per row axis | $256/128=2$ for `w13`; $128/128=1$ for `w2` |

### The numbers on the stage

| Record | Loaded checkpoint fixture | Post-processed result |
|---|---|---|
| `w13_weight`, `w2_weight` | Packed int8 values in `[2,256,128]` and `[2,256,64]` | Same dtype and shape; values loaded once, with no repacking |
| `w13_weight_scale_inv` | `float32 [2,256,2]` | `bfloat16 [2,2,256]`; row/group axes exchange |
| Order fixture | Rows `[[1,2],[3,4]]` | Groups `[[1,3],[2,4]]` |
| `w2_weight_scale_inv` | `float32 [2,256,1]` | `bfloat16 [2,1,256]`; one group preserves row order |

The order fixture demonstrates permutation, not measured checkpoint scales.

**Not drawn in Step 4:** the two input-scale tensors and their values. They remain loaded and unprocessed until Step 5.

### Source and scope

All implementation references use `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`:

- `python/sglang/srt/model_loader/loader.py:1134-1169` calls `model.load_weights` before `postprocess_weights`; `loader.py:1185-1195` invokes `process_weights_after_loading` on each module with a quantization method.
- `python/sglang/srt/layers/quantization/w4afp8.py:112-128` defines the reshape and permutation in `interleave_scales`. With a last axis below four, alignment is one, giving the row-to-group rule drawn here.
- `python/sglang/srt/layers/quantization/w4afp8.py:257-270` converts both weight scales to BF16 and interleaves them. The same function's input-scale work belongs to Step 5.

**Not expanded in this deep dive:** checkpoint file iteration and weight-loader callbacks, numeric conversion error, the dispatcher's dtype settings, execution metadata, `apply`, CUTLASS, DeepEP, other quantization formats and performance. No real checkpoint, model, kernel or GPU ran.

### Next

Step 5 leaves the packed weights and prepared weight scales in place. It applies one separate rule to the two loaded input-scale tensors: keep each tensor's global maximum as one FP32 value.

## Step 5 · Each input-scale tensor keeps one FP32 maximum

> **In one line:** The two loaded input-scale tensors independently become `float32 [0.75]` and `float32 [0.5]` through whole-tensor maxima.

### On the stage

- The context strip preserves Step 4's result: six parameters are loaded, both weight scales are prepared and the packed weights are unchanged. This step starts with the two input-scale tensors already loaded; it does not repeat loading or interleaving.
- The constructed `w13_input_scale` has shape `[2,2]` and values `[[0.25,0.5],[0.75,0.125]]`. The first processing phase takes the maximum across both experts and both gate/up entries. The result is `max = 0.75` and `FP32 [0.75]`.
- The constructed `w2_input_scale` has shape `[2]` and values `[0.5,0.25]`. The second processing phase applies the same whole-tensor rule and produces `max = 0.5` and `FP32 [0.5]`.
- Phones omit leading zeroes in the arrays only to fit. Both phone and desktop frames state that `max` covers the whole tensor. Blue marks one input tensor at a time. The final and reduced-motion frames retain both input arrays, both maxima, both one-element outputs and the handoff to `apply`.

### Formula and symbols

$$A_{13}=\max_{e,j}x_{e,j},\qquad A_2=\max_e y_e$$

| Symbol | What it means | From where |
|---|---|---|
| $x_{e,j}$ | Loaded `w13` input scale for expert $e$ and gate/up entry $j$ | The constructed $2\times2$ array |
| $y_e$ | Loaded `w2` input scale for expert $e$ | The constructed two-entry array |
| $A_{13},A_2$ | One FP32 maximum for each whole input-scale tensor | The two result rows |
| $e$ | Expert index | The constructed values have $E=2$ |
| $j$ | Gate or up entry within `w13_input_scale` | The two columns of the constructed array |

### The numbers on the stage

| Record | Loaded checkpoint fixture | Post-processed result |
|---|---|---|
| `w13_input_scale` | `[[0.25,0.5],[0.75,0.125]]`, shape `[2,2]` | $\max(0.25,0.5,0.75,0.125)=0.75$, then `float32 [0.75]` |
| `w2_input_scale` | `[0.5,0.25]`, shape `[2]` | $\max(0.5,0.25)=0.5$, then `float32 [0.5]` |

The input arrays are constructed. All six values are exactly representable in BF16, so the displayed maxima do not hide a rounding decision.

**Derived · not drawn:** an all-zero input-scale tensor produces `FP32 [0]`. This constructed fixture has `E=2`, so it is non-empty. The pinned `.max()` has no empty-input default scalar; an empty tensor raises an error instead of producing `[0]`.

### Source and scope

All implementation references use `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`:

- `python/sglang/srt/layers/quantization/w4afp8.py:271-284` takes each input tensor's global maximum, converts it to FP32 and stores it as a one-element Parameter on the same device as `w2_weight`.
- `python/sglang/srt/layers/quantization/w4afp8.py:257-270` has already prepared the weight scales in Step 4. The older article's per-expert and BF16 input-scale wording does not match this pinned implementation.

**Not expanded in this deep dive:** empty-tensor handling by callers, numeric conversion error, dispatcher dtype settings, execution metadata, `apply`, CUTLASS, DeepEP, other formats and performance. No real checkpoint, model, kernel or GPU ran.

### Next

Step 6 calls `apply` on the same layer. It consumes the packed weights and all four prepared scale tensors in one standard MoE computation.

## Step 6 · `apply` runs the standard MoE computation

> **In one line:** One token and its top-2 routing join the six prepared tensors in `cutlass_w4a8_moe`, which returns one BF16 hidden-state row in `StandardCombineInput`.

### On the stage

- The context strip preserves Step 5's six prepared tensors: two packed int8 weights, two BF16 weight scales and the FP32 input scales `[0.75]` and `[0.5]`. The prepared-record panel repeats their identities. The packed shapes stay `[2,256,128]` and `[2,256,64]`. Phones abbreviate the same records as `w13,w2: int8`, `w scales: BF16` and `in: FP32 .75,.5`.
- `StandardDispatchOutput` supplies the constructed input: one BF16 token with shape `[1,256]`. Its first three values are `[1,0,-1]` and the rest are zero. `topk_ids=[0,1]` selects both local experts, and `topk_weights=[0.25,0.75]` supplies their combine weights. Ch. 29 Steps 2 and 4–6 already showed routing, expert compute and weighted combine; this fixture follows that standard path.
- `apply` passes the token, routing and six prepared tensors to `cutlass_w4a8_moe`. First top-2 expansion and static quantization use `w13_input_scale=[0.75]` to produce the FP8 gate/up input. The remaining operations appear in call order: gate/up GEMM, `SiLU(gate) × up` with static FP8 quantization, down GEMM, and the weighted combine `1 × (0.25 × expert-0 row + 0.75 × expert-1 row)`. Separately from the dispatch record, `moe_runner_config` supplies `routed_scaling_factor=1` for this combine. CUTLASS is the GPU library that performs the matrix multiplications.
- One token with two selected experts produces two expert rows. The gate/up input is FP8 `[2,256]`; `c1` is BF16 `[2,256]`. The intermediate `q` is FP8 `[2,128]`; `c2` is BF16 `[2,256]`. Combining the two rows produces BF16 `output [1,256]`. `StandardCombineInput` wraps that output, and `StandardDispatcher.combine` unwraps and returns its hidden states to the model's forward path. Blue marks only the operation being added. The final and reduced-motion frames retain the input wrapper, all six prepared tensors, every operation, the weighted arithmetic and this full consumer chain.

### Formula and symbols

$$R=M\times T=1\times2=2,\qquad K=H=256,\qquad N=I=128$$
$$\operatorname{shape}(x)=[M,K],\quad \operatorname{shape}(gateup\_input)=[R,K]\ \mathrm{FP8}$$
$$\operatorname{shape}(c_1)=[R,2N]\ \mathrm{BF16},\quad \operatorname{shape}(q)=[R,N]\ \mathrm{FP8}$$
$$\operatorname{shape}(c_2)=[R,K]\ \mathrm{BF16},\quad \operatorname{shape}(output)=[M,K]\ \mathrm{BF16}$$
$$output=1\times(0.25\,c_2^{(0)}+0.75\,c_2^{(1)})$$

| Symbol | What it means | From where |
|---|---|---|
| $M$ | Tokens entering this apply call | Constructed value 1 |
| $T$ | Selected experts per token | `topk_ids=[0,1]`, so $T=2$ |
| $R$ | Token-expert rows before the final combine | $M\times T$ |
| $K$ | Hidden width | Step 1's $H=256$ |
| $N$ | Intermediate width per partition | Step 1's $I=128$, with TP 1 |
| $x$ | BF16 input hidden states | The constructed token record |
| $c_1$ | BF16 gate/up GEMM result | The first CUTLASS grouped GEMM |
| $q$ | FP8 intermediate after SiLU·mul and static quantization | The operation using `w2_input_scale=[0.5]` |
| $c_2$ | BF16 down GEMM result for each expert row | The second CUTLASS grouped GEMM |
| $c_2^{(e)}$ | The `c2` row produced for local expert $e$ | `topk_ids=[0,1]` and the two expert rows |
| $output$ | One combined BF16 hidden-state row | `post_reorder_for_cutlass_moe`, then `StandardCombineInput` |
| 0.25, 0.75 | Combine weights for experts 0 and 1 | The constructed `topk_weights` |
| 1 | `routed_scaling_factor` applied to the weighted sum | `w4afp8.py:336` |

### The numbers on the stage

| Stage | Shape and dtype derivation | Result |
|---|---|---|
| Input token | $[M,K]=[1,256]$ | BF16 `x [1,256]` |
| Expand and statically quantize | $[R,K]=[1\times2,256]$ | BF16 `x [1,256]` plus FP32 `[0.75]` becomes FP8 `gateup_input [2,256]` |
| Gate/up GEMM | $[R,2N]=[2,2\times128]$ | BF16 `c1 [2,256]` |
| SiLU·mul and static quantization | $[R,N]=[2,128]$ | FP8 `q [2,128]`, using input scale `[0.5]` |
| Down GEMM | $[R,K]=[2,256]$ | BF16 `c2 [2,256]` |
| Combine | $1\times(0.25\,c_2^{(0)}+0.75\,c_2^{(1)})$ | BF16 `output [1,256]` inside `StandardCombineInput`; `StandardDispatcher.combine` returns its hidden states |

The first three input values make the input record concrete. The slide derives only shapes, dtypes, producers and consumers. It does not invent numeric hidden-state values that would require executing the kernels.

### Source and scope

All implementation references use `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`:

- `python/sglang/srt/layers/quantization/w4afp8.py:302-338` reads `dispatch_output.hidden_states` and `topk_output`, passes both weights and all four scales to `cutlass_w4a8_moe`, and returns `StandardCombineInput(hidden_states=output)`. The `routed_scaling_factor or 1.0` expression supplies this fixture's factor of 1.
- `python/sglang/srt/layers/moe/cutlass_w4a8_moe.py:44-85` defines the function and its input and output dtypes. `cutlass_w4a8_moe.py:126-182` derives `m`, `k`, `n` and `topk`, allocates the FP8 gate/up input and reorders the input.
- `cutlass_w4a8_moe.py:201-247` allocates BF16 `c1` and `c2`, runs the two grouped GEMMs, and applies `SiLU(gate) × up` with the supplied static scale to produce FP8 `intermediate_q`. `cutlass_w4a8_moe.py:250-265` allocates `output` with `empty_like(a)` and combines the expert rows with `topk_weights` and `routed_scaling_factor`.
- `python/sglang/srt/layers/moe/token_dispatcher/standard.py:298-316` defines the `StandardDispatchOutput` input and unwraps `StandardCombineInput` in `combine`. `python/sglang/srt/layers/moe/fused_moe_triton/layer.py:1832-1846,1893-1906` shows `run_moe_core` calling `quant_method.apply` and the dispatcher's `combine` consuming its result.

**Not expanded in this deep dive:** numeric GEMM results, strides, expert offsets, problem sizes, reorder maps, the `a1_scale` or `a2_scale` null fallbacks, `apply_router_weight_on_input`, DeepEP normal and low-latency paths, other quantization formats, accuracy and performance. The supplied static scales take the non-null branches drawn here. No checkpoint, model, kernel or GPU ran.

### Next

Step 7 keeps the same layer and its records in one recap. It connects the packed-storage account, method selection, parameter preparation and `apply` to the hidden-state consumer.

## Step 7 · One layer, from packed storage to hidden states

> **In one line:** Six retained results connect the direct W4 account to one BF16 hidden-state row returned by `StandardDispatcher.combine`.

### On the stage

- The persistent `mlp.experts` record identifies one constructed layer throughout the recap. Six numbered cards follow Steps 1–6 in order. Each card starts with a pending result, gains its own fields, and retains them while the next card changes. Blue marks only the card being added.
- Card 1 preserves Step 1's target account: `w13 + w2 = 65,536 + 32,768 = 98,304 B = 96 KiB`, 75% below the BF16 reference. This is a direct-allocation target, not a BF16 conversion performed at runtime.
- Card 2 routes `mlp.experts` to `W4AFp8MoEMethod` for the standard MoE path with static checkpoint scales. Card 3 registers two packed weights and four scale slots: empty weights, zero weight scales and one input scales.
- Card 4 loads the six parameters without repacking the int8 weights. Post-processing leaves two BF16 weight-scale tensors with shapes `w13 [2,2,256]` and `w2 [2,1,256]`. Card 5 preserves the FP32 whole-tensor maxima `[0.75]` and `[0.5]`, completing `2 weights + 2 weight scales + 2 input scales = 6 prepared tensors`.
- Card 6 applies the layer to `topk_ids=[0,1]` and combines the two expert rows as `1 × (0.25 × E0 + 0.75 × E1)`. Its result is BF16 `[1,256]`. The final record wraps that result in `StandardCombineInput`, then adds `StandardDispatcher.combine`, which returns the hidden states to the model's forward path.
- Phones retain the same six records with shorter labels. The final and reduced-motion frames retain every result and the consumer chain; no planned card remains.

### Formula and symbols

$$B=B_{13}+B_2=65{,}536+32{,}768=98{,}304\ \mathrm{B}=96\ \mathrm{KiB}$$
$$P=2\ \mathrm{weights}+2\ \mathrm{weight\ scales}+2\ \mathrm{input\ scales}=6\ \mathrm{prepared\ tensors}$$
$$output=1\times(0.25\,c_2^{(0)}+0.75\,c_2^{(1)}),\qquad \operatorname{shape}(output)=[1,256]\ \mathrm{BF16}$$

| Symbol | What it means | From where |
|---|---|---|
| $B$ | Packed payload of the two direct W4 allocations | Step 1 |
| $B_{13}$ | Packed `w13_weight` payload, 65,536 bytes | Step 1's `w13` record |
| $B_2$ | Packed `w2_weight` payload, 32,768 bytes | Step 1's `w2` record |
| $P$ | Prepared tensors consumed by `apply` | Steps 3–5: two weights, two weight scales and two input scales |
| $c_2^{(e)}$ | BF16 down-GEMM row for local expert $e$ | Step 6's two expert rows |
| $output$ | Combined BF16 hidden-state row | Step 6, then `StandardCombineInput` and `StandardDispatcher.combine` |
| 0.25, 0.75 | Combine weights for experts 0 and 1 | Step 6's constructed `topk_weights` |
| 1 | `routed_scaling_factor` for the weighted sum | Step 6's `moe_runner_config` |

### The numbers on the stage

| Card | Retained input and operation | Retained result |
|---|---|---|
| 1 · direct W4 account | $65{,}536+32{,}768=98{,}304$ bytes | 96 KiB, 75% below the BF16 reference; no runtime conversion |
| 2 · config | `mlp.experts` uses the standard-MoE route | `W4AFp8MoEMethod`, static scales |
| 3 · `create_weights` | Two packed weights plus four scale slots | Six registered parameters before loading |
| 4 · load and process | Fill six parameters; do not repack the int8 weights | Two BF16 weight-scale tensors: `[2,2,256]` and `[2,1,256]` |
| 5 · input maxima | Step 5's whole-tensor maxima | FP32 `[0.75]` and `[0.5]`; six prepared tensors |
| 6 · apply and combine | $1\times(0.25\,c_2^{(0)}+0.75\,c_2^{(1)})$ | BF16 `[1,256]` inside `StandardCombineInput`, then hidden states |

**Derived · not drawn:** Step 1 calculated the 75% saving from the BF16 reference as $(393{,}216-98{,}304)\div393{,}216=75\%$. Step 5 calculated the two maxima from `[[0.25,0.5],[0.75,0.125]]` and `[0.5,0.25]`. Those earlier inputs stay off this recap's cards.

The card arithmetic reuses the chapter's constructed records. It does not add a second checkpoint or a numeric GEMM result.

### Source and scope

Step 7 adds no implementation path. It reuses the pinned `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` sources from Steps 1–6:

- `python/sglang/srt/layers/quantization/w4afp8.py:77-105,132-211,257-338` covers config routing, allocation, post-load scale preparation and `apply`.
- `python/sglang/srt/model_loader/loader.py:1134-1169,1185-1195` supplies the load-then-process order.
- `python/sglang/srt/layers/moe/cutlass_w4a8_moe.py:126-182,201-265` supplies the two GEMMs, static quantization and weighted combine.
- `python/sglang/srt/layers/moe/token_dispatcher/standard.py:298-316` and `fused_moe_triton/layer.py:1832-1846,1893-1906` supply the `StandardCombineInput` to `StandardDispatcher.combine` consumer chain.

**Not expanded in this deep dive:** another lifecycle, numeric GEMM results, strides, expert offsets, problem sizes, DeepEP, QAT, generic PTQ, other formats, accuracy and performance. No checkpoint, model, kernel or GPU ran.

### Next

This closes the chapter. For this standard-MoE path, check the packed weight shapes, the two BF16 weight-scale tensors, the FP32 input-scale maxima and the `[1,256]` consumer output. No later tutorial step is linked.
