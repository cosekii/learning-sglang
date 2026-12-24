## Step 1 · Dynamic BNB sits between the two earlier memory values

> **In one line:** Dynamic BNB reports 3.17 GB and adds three MLP prefixes to the four skipped names from Ch. 53.

### On the stage

- Three orange bars compare article-reported runtime GPU memory for the same Phi-4-mini family: the original checkpoint uses 7.27 GB, BNB 4-bit uses 2.86 GB, and dynamic BNB uses 3.17 GB. All three bars start at zero and share one 0–8 GB scale. Orange means an article-reported GPU-memory value; blue marks only the record being added. These GB values are not checkpoint file sizes.
- The comparison card computes `3.17−2.86=0.31 GB` more than BNB and `7.27−3.17=4.10 GB` less than the original, or about 56% less. Dynamic BNB therefore sits between the two checkpoints compared in Ch. 53.
- Dynamic BNB means that this checkpoint leaves selected layers unquantized. Unquantized layers keep ordinary-precision weights, as Ch. 53 Step 6 showed. An MLP is a matrix block that transforms each token. The dynamic checkpoint's `llm_int8_skip_modules` retains the four earlier names and adds `model.layers.1.mlp`, `model.layers.3.mlp` and `model.layers.30.mlp`, giving seven names. Those three added MLPs stay unquantized; other linear layers use BNB.
- The closing handoff defines `gate_up`: the gate and up matrices are already stored together in one checkpoint tensor. It points to Step 2's packed-row offset calculation; this step does not derive those offsets.
- Phones preserve the same three memory records and arithmetic. They abbreviate the three model names, keep all four baseline skip identities on two lines, and write the three added prefixes as `model.layers.{1,3,30}.mlp`. The layer identities, seven-name count and `other linear layers → BNB` scope do not change. Reduced motion shows the completed records directly with no loop badge.

### Formula and symbols

$$E=M_d-M_b,\qquad S=M_o-M_d,\qquad p=\frac{S}{M_o}\times100\%,\qquad w(m)=\frac{m}{8}\times W$$

| Symbol | What it means | From where |
|---|---|---|
| $M_o$ | Reported GPU memory without quantization | 7.27 GB in the article's table |
| $M_b$ | Reported GPU memory for BNB 4-bit | 2.86 GB in the same table |
| $M_d$ | Reported GPU memory for dynamic BNB | 3.17 GB in the same table |
| $E$ | Dynamic BNB's extra memory over BNB | $M_d-M_b$ |
| $S$ | Dynamic BNB's memory saving over the original | $M_o-M_d$ |
| $p$ | Saving as a percentage of the original | $S/M_o\times100\%$ |
| $m$ | One bar's memory value | 7.27, 2.86 or 3.17 GB |
| $w(m)$ | Drawn bar width | Linear scale shared by all three bars |
| $W$ | Width assigned to 8 GB | 320 SVG units on desktop, 200 on phones |

### The numbers on the stage

| Record | Arithmetic | Result |
|---|---|---:|
| Dynamic minus BNB | $3.17-2.86$ | 0.31 GB |
| Original minus dynamic | $7.27-3.17$ | 4.10 GB |
| Dynamic saving share | $4.10\div7.27\times100\%$ | 56.40%, displayed as about 56% |
| Original desktop bar | $7.27\div8\times320$ | 290.8 SVG units |
| BNB desktop bar | $2.86\div8\times320$ | 114.4 SVG units |
| Dynamic desktop bar | $3.17\div8\times320$ | 126.8 SVG units |
| Original phone bar | $7.27\div8\times200$ | 181.75 SVG units |
| BNB phone bar | $2.86\div8\times200$ | 71.5 SVG units |
| Dynamic phone bar | $3.17\div8\times200$ | 79.25 SVG units |

The skip-list count is `4+3=7` names. The memory differences come only from the three table cells. The source does not decompose the 0.31 GB into per-layer contributions, so this slide does not assign a GB value to any added MLP.

### Source and scope

- `Awesome/sglang/quantization/unsloth.md:67-89`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, supplies the three model names and their reported GPU-memory values. `unsloth.md:50-57` describes Unsloth's dynamic skip list and says that skipped layers remain unquantized.
- `unsloth/Phi-4-mini-instruct-unsloth-bnb-4bit@592a72d622b2cfa275bf38b17fc4d2e5e83aa504`, `config.json` under `quantization_config.llm_int8_skip_modules`, supplies all seven names. Ch. 53's pinned BNB config supplies the four-name baseline.
- `python/sglang/srt/layers/quantization/bitsandbytes.py:156-184` in `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` applies exact component or cumulative-prefix matches and selects `UnquantizedLinearMethod` for skipped `LinearBase` layers. This is the same rule shown in Ch. 53 Step 6, not a new matching rule.
- The article associates intermediate memory with skipped layers. It does not report repeated samples for these cells or prove a per-layer causal decomposition. This slide presents the values as a historical source example, not a local measurement or a promise for another deployment.

**Not expanded in this deep dive:** pre-concatenated `gate_up` offsets, Gemma-3 and SigLIP, throughput, latency, MMLU, quantization algorithms, actual per-layer byte counts and other checkpoints. No model, checkpoint, kernel or GPU ran.

### Next

Step 2 follows Phi-4-mini's pre-concatenated `gate_up` tensor into the loader. A constructed `[8,4]` example shows why the gate and up destinations need packed-row slices `[0:8]` and `[8:16]`, not the old logical-row slices `[0:4]` and `[4:8]`. The same slide also evaluates the one-state `bnb_shard_offsets=[0,16]` and its single apply call.

## Step 2 · Prejoined gate_up needs packed-row slices

> **In one line:** The constructed gate and up destinations need eight packed rows each, so the loader reads `[0:8]` and `[8:16]`.

### On the stage

- One constructed checkpoint tensor joins gate `[4,4]` and up `[4,4]` into `gate_up [8,4]`. Its 32 logical values use the BF16-to-uint8 `pack_factor=2` derived in Ch. 53 Step 3, giving `32÷2=16` packed rows. Desktop writes `qweight [16,1]`; phones use the shorter `8×4÷2=16 rows`. One `QuantState [8,4]` covers the whole prejoined tensor. Ch. 53 Step 5's cumulative rule therefore gives `num_elements=[8×4÷2=16]` and `bnb_shard_offsets=[0,16]`. Desktop shows both names; phones abbreviate them as `offsets [0,16]`.
- The upper comparison replays the pre-#4982 source rule. It uses each logical output offset and size as though it were a packed-row coordinate. Call 1 copies source `gate[0:4]` into `qweight[0:4]`. Call 2 copies source `gate[4:8]` into `qweight[4:8]`, because that source range still belongs to gate. After both calls, gate's eight source rows occupy `qweight[0:8]`; up's own eight rows remain uninitialized at `up[8:16]`, shown as `EMPTY`. Red marks the wrong old slices throughout the animation, including while the outer panel turns blue for the current record. This is a source-level replay, not an executed failure.
- The current rule computes `16 packed rows ÷ 8 logical output rows = 2` packed rows per logical output row. Gate uses logical offset 0 and size 4, so its packed offset is `0×2=0` and packed size is `4×2=8`: `[0:8]`. Up uses logical offset 4 and the same size, giving `4×2=8` and `4×2=8`: `[8:16]`. Blue marks each newly derived record.
- The final card separates the two offset uses. The loading copy selects gate rows `[0:8]` and up rows `[8:16]`. Later, the single `QuantState` makes `apply_bnb_4bit` consume `qweight[0:16]` once. `QuantState.shape[0]=8` sets the output width, producing `out[:,0:8]`. The Llama MLP then sends that result through `SiluAndMul` and `down_proj`. The loader does not split the QuantState into two.
- Both comparisons draw the same 16 row IDs on the same scale. Phones preserve the constructed identity, old source-to-destination copies, `EMPTY`, conversion arithmetic, corrected slices and the `SiluAndMul → down_proj` consumer. Reduced motion shows the completed records directly with no loop badge. Desktop lists all five roadmap entries and marks them implemented. Phones use the shorter `NEXT: GEMMA-3 · NEW IMAGE EXAMPLE` summary, which announces the model switch on the stage.

### Formula and symbols

For one prejoined tensor, let $Q$ be its packed-row count and $T$ its logical output width. For logical output offset $o$ and size $s$:

$$q_o=\frac{oQ}{T},\qquad q_s=\frac{sQ}{T},\qquad Q=\frac{8\times4}{2}=16,\qquad T=8$$

The separate cumulative offset used by the later apply loop is:

$$n=\frac{\prod([8,4])}{2}=16,\qquad b=[0,n]=[0,16]$$

| Symbol | What it means | From where |
|---|---|---|
| $Q$ | `quantized_total`, the parameter's packed-row count | $32\div2=16$ |
| $T$ | `total`, the logical output width | $4+4=8$ |
| $o$ | One destination's logical output offset | Gate 0; up 4 |
| $s$ | One destination's logical output size | Both are 4 |
| $q_o$ | Packed-row offset passed to the loading slice | $oQ/T$ |
| $q_s$ | Packed-row size passed to the loading slice | $sQ/T$ |
| $n$ | Packed rows described by the single QuantState | $\prod([8,4])\div2=16$ |
| $b$ | `bnb_shard_offsets` used by the apply loop | Zero followed by $n$ |

### The numbers on the stage

| Record | Substitution | Result |
|---|---|---:|
| Packed input | $8\times4\div2$ | 16 uint8 rows |
| Single-state offsets | $b_0=0$, $b_1=0+16$ | `bnb_shard_offsets=[0,16]` |
| Conversion ratio | $Q/T=16\div8$ | 2 packed rows per logical row |
| Old call 1 | Source `gate[0:4]`, logical offset 0 and size 4 | Copies into `qweight[0:4]` |
| Old call 2 | Source `gate[4:8]`, logical offset 4 and size 4 | Copies into `qweight[4:8]`; `up[8:16]` stays `EMPTY` |
| Current gate | $q_o=0\times16\div8$, $q_s=4\times16\div8$ | `[0:8]` |
| Current up | $q_o=4\times16\div8$, $q_s=4\times16\div8$ | `[8:16]` |
| Apply consumer | One state, `qweight[0:16]`, `QuantState.shape[0]=8` | One matmul, `out[:,0:8] → SiluAndMul → down_proj` |

### Source and scope

- `Awesome/sglang/quantization/unsloth.md:57-67`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, says Phi-4-mini stores gate and up already concatenated and points to `sgl-project/sglang#4982`.
- PR #4982, merged as `8f783c1943af25e5bbccff628ba4385579b044e1`, adds the BNB conversion inside `MergedColumnParallelLinear.weight_loader`'s fused-in-checkpoint path. Its parent `90faf9018eb2088d4beeb3d6821799125a07e14a` lacks that conversion and supplies the old-rule replay.
- The pinned current `python/sglang/srt/layers/linear.py:166-178` computes `quantized_offset=orig_offset×quantized_total÷total` and `quantized_size=orig_size×quantized_total÷total`. `:749-805` applies those values to the fused checkpoint slices. `model_loader/loader.py:3180-3191` derives `num_elements` and cumulative `bnb_shard_offsets`; `layers/quantization/bitsandbytes.py:398-419` performs one apply iteration per attached QuantState. `models/llama.py:92-94` sends the resulting `gate_up` through `SiluAndMul` and `down_proj`.
- The `[8,4]` tensor, two `[4,4]` destinations, row IDs and results are a constructed source-level example chosen so the old and current rules differ. No model, checkpoint, quantizer, kernel or GPU ran. Pre-quantized BNB tensor parallelism remains outside this example and is rejected by the pinned loader.

**Not expanded in this deep dive:** the separate-name mapping fix in PR #4982, separate gate/up QuantStates, QKV packing, Gemma-3 and SigLIP, throughput, latency, MMLU and actual checkpoint dimensions or values.

### Next

Step 3 leaves this text-only Phi-4-mini example and marks the new Gemma-3 image example on its title and caption. It joins three existing Q/K/V cards into `qkv_proj`, changes one persistent weight-name object from `out_proj` to `proj`, moves one pixel into SigLIP, changes the weight-read state to `READ`, then produces image features. Later modules stay outside this step.

## Step 3 · Gemma-3 loads the vision tower that reads raw pixels

> **In one line:** Dynamic BNB keeps the vision weights unquantized, and the loader maps their checkpoint names into the SigLIP slots that raw pixels use.

### On the stage

- The public checkpoint is `unsloth/gemma-3-4b-it-unsloth-bnb-4bit` at revision `316726ca0bd24aa323bfaf86e8a379ee1176d1fe`. Its layer-0 record `vision_tower.vision_model.encoder.layers.0.self_attn.out_proj.weight` is BF16 `[1152,1152]`. Orange identifies public checkpoint metadata; this is not a constructed tensor or a local checkpoint read.
- A vision tower is an image encoder that turns raw pixels into number lists. Gemma-3 uses SigLIP for this tower. The model constructs `SiglipVisionModel` with `config.vision_config`, the same `quant_config`, and `prefix="vision_tower"`, so the quantization choices reach the vision blocks.
- The dynamic config has two skip prefixes for each vision layer. Layers 0 through 26 give 27 layers, hence `27 self_attn + 27 MLP = 54` skip prefixes. There is no single blanket `vision_tower` skip entry. The model prefix `…layers.0.self_attn` matches the corresponding config prefix and selects `UnquantizedLinearMethod`, producing ordinary BF16 slots for `qkv_proj`, `proj`, `fc1` and `fc2`.
- Three existing Q, K and V cards move together under one `qkv_proj` bracket. Each source matrix is BF16 `[1152,1152]`; the joined slot has `3×1152=3456` rows and shape `[3456,1152]`, with shard IDs `q`, `k` and `v`. One persistent text object then changes its name from `out_proj.weight` to `proj.weight`, preserving BF16 `[1152,1152]`. The loader uses `params_dict` and `default_weight_loader` to fill `VisionAttention.proj`.
- One pixel moves into the SigLIP tower. In the next phase, the same weight-read record changes from `waiting` to `READ` as `VisionAttention` reads `qkv_proj` and `proj`. A separate final phase produces image features, the number lists made from the image. The step stops there; later modules stay outside its scope. The closing line asks what the article's speed rows show without assuming an image workload.
- Phones keep the same checkpoint identity, 54-prefix calculation, method, joining Q/K/V cards, persistent rename, moving pixel, changing weight-read state and final image features. Reduced motion shows the completed records directly with no loop badge. Desktop marks all five roadmap entries implemented.

### Formula and symbols

$$L=26-0+1=27,\qquad P=L+L=54,\qquad S_{qkv}=[3h,h]=[3456,1152]$$

| Symbol | What it means | From where |
|---|---|---|
| $L$ | Number of vision layers | Inclusive layer IDs 0 through 26 in the dynamic config |
| $P$ | Vision skip-prefix count | One `self_attn` and one MLP prefix per layer |
| $h$ | Width of one square attention-projection matrix | 1152 in the public checkpoint metadata |
| $S_{qkv}$ | Shape of the fused Q/K/V slot | Three source matrices, each $[h,h]$ |

The name replacement for the output projection changes no shape: $[h,h]\rightarrow[h,h]$. The prefix match selects `UnquantizedLinearMethod`; it does not multiply or resize the weight.

### The numbers on the stage

| Record | Substitution | Result |
|---|---|---:|
| Vision layers | $26-0+1$ | 27 layers |
| Vision skip prefixes | $27+27$ | 54 prefixes |
| Q/K/V fused rows | $3\times1152$ | 3456 rows |
| Q/K/V fused shape | $[3\times1152,1152]$ | `[3456,1152]` |
| Output projection before and after mapping | `[1152,1152] → [1152,1152]` | BF16 shape unchanged |

The 54 count covers only the 27 `self_attn` and 27 MLP prefixes. This step does not continue into the multimodal projector, scatter or `input_embeds`.

### Source and scope

- `Awesome/sglang/quantization/unsloth.md:50-63`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, introduces Gemma-3's dynamic checkpoint and PR #5339. PR #5339 merged as `4024e1d2a853903cfddfb70f5e10e165db30305c`. Its parent constructed the tower with `AutoModel.from_config(config.vision_config)` without passing SGLang's `quant_config`; the merge constructs native SigLIP with that configuration and adds the loader mappings.
- The public `unsloth/gemma-3-4b-it-unsloth-bnb-4bit@316726ca0bd24aa323bfaf86e8a379ee1176d1fe` `config.json` supplies the 27 `self_attn` and 27 MLP prefixes. Its safetensors header supplies the BF16 `[1152,1152]` Q/K/V and `out_proj` records. Only public metadata was read.
- In `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`, `python/sglang/srt/models/gemma3_mm.py:170-184` constructs native SigLIP with `quant_config`; `:420-470` maps Q/K/V and `out_proj` into the model parameters. `layers/quantization/bitsandbytes.py:156-184` applies the cumulative-prefix skip rule.
- The same pin's `gemma3_mm.py:335-360` sends raw pixel tensors to the tower. `layers/attention/vision.py:1257-1296,1485-1488,1622-1640` constructs and uses the attention QKV and output projections. `models/siglip.py:263-275,305-306` returns the last hidden-state tensor as image features. The step does not continue into `multi_modal_projector` or the embedding merge.
- This is a source-level loading and forward-path explanation. No model, checkpoint tensor computation, image inference, kernel or GPU ran. SigLIP's MLP uses `fc1` and `fc2`, not the Phi-4 `gate_up` names from Step 2.

**Not expanded in this deep dive:** the full-BNB QuantState mappings, the historical wrong-prefix patch in CLIP, `fc1` and `fc2` internals, patch embedding, pooling shapes, `multi_modal_projector`, scatter into token embeddings, `input_embeds`, the bypass for already projected image embeddings, throughput, latency, MMLU and other checkpoints.

### Next

Step 4 compares the article's reported throughput and latency rows. It keeps those results separate from this image-loading path because the source does not identify an image workload.

## Step 4 · Decode gets faster for one model and slower for the other

> **In one line:** Dynamic Phi-4 has lower decode latency, dynamic Gemma-3 has higher decode latency, and both have lower overall throughput than their original checkpoints.

### On the stage

- Two tables preserve all three article rows for each model. Orange identifies only source values, and blue identifies only derived comparisons. A neutral outline identifies the current record without recolouring its text. Each legend swatch appears with its first matching object. Decode means generating tokens one by one. Latency is the reported milliseconds per generated token, decode token/s is the reported number generated each second, and overall token/s is the article's separate end-to-end column. Lower latency is better.
- For Phi-4-mini, the original, BNB and dynamic rows report `8.11 / 7.36 / 7.42 ms` and `123.36 / 135.79 / 134.70` decode token/s. Dynamic minus original gives `7.42−8.11=−0.69 ms` and `134.70−123.36=+11.34` decode token/s. Latency is 8.51% lower. The reciprocal check gives `1000÷134.70≈7.42 ms`, matching the reported rounded latency.
- For Gemma-3-4b, the corresponding rows report `12.85 / 12.87 / 13.00 ms` and `77.81 / 77.72 / 76.92` decode token/s. Dynamic minus original gives `13.00−12.85=+0.15 ms` and `76.92−77.81=−0.89` decode token/s. Latency is 1.17% higher, and `1000÷76.92≈13.00 ms`.
- The overall-throughput cells appear after the decode comparisons. Phi-4 reports `5,495 / 5,378 / 5,375` overall token/s, so dynamic minus original is `−120`, or `−2.18%`. Gemma-3 reports `3,816 / 3,526 / 3,538`, giving `−278`, or `−7.29%`. The visible BNB and dynamic values have a different order in the two families.
- The closing records keep both directions visible: Phi-4 decode gets faster, Gemma-3 decode gets slower, and both dynamic overall-throughput values fall below their originals. Step 5 compares the public accuracy scores and measurement limits.
- Phones retain all six checkpoint rows, all three speed columns, both reciprocal checks and every derived difference. They abbreviate only labels such as `dec/s`, `all/s`, `orig` and `dyn`. Reduced motion shows the completed records directly with no loop badge. Desktop marks all five roadmap entries implemented.

### Formula and symbols

For one model $m$, subtract its original checkpoint from its dynamic checkpoint:

$$\Delta L_m=L_{m,d}-L_{m,o},\qquad \Delta D_m=D_{m,d}-D_{m,o}$$

$$\Delta T_m=T_{m,d}-T_{m,o},\qquad p_m=\frac{\Delta T_m}{T_{m,o}}\times100\%,\qquad L_{m,d}\approx\frac{1000}{D_{m,d}}$$

| Symbol | What it means | From where |
|---|---|---|
| $m$ | One model family | Phi-4-mini or Gemma-3-4b in the article |
| $o,d$ | Original and dynamic checkpoints | Subscripts attached to one model's records |
| $L$ | Decode latency in ms per generated token | Article's Decode Latency column |
| $D$ | Decode throughput in generated token/s | Article's Decode Throughput column |
| $T$ | Overall throughput in token/s | Article's separate Throughput column |
| $\Delta L,\Delta D,\Delta T$ | Dynamic minus original for each metric | Subtraction on the stage |
| $p$ | Overall-throughput change as a percentage of the original | $\Delta T/T_o\times100\%$ |

The reciprocal is approximate because the article rounds each displayed value independently. The overall-throughput column is not derived from the decode columns; the source does not provide its token numerator, time denominator or workload details.

### The numbers on the stage

| Model and record | Substitution | Result |
|---|---|---:|
| Phi-4 latency | $7.42-8.11$ | −0.69 ms per token |
| Phi-4 latency percentage | $-0.69\div8.11\times100\%$ | −8.51% |
| Phi-4 decode throughput | $134.70-123.36$ | +11.34 token/s |
| Phi-4 reciprocal | $1000\div134.70$ | 7.4239… ≈ 7.42 ms |
| Phi-4 overall throughput | $5375-5495$ | −120 token/s |
| Phi-4 overall percentage | $-120\div5495\times100\%$ | −2.18% |
| Gemma-3 latency | $13.00-12.85$ | +0.15 ms per token |
| Gemma-3 latency percentage | $0.15\div12.85\times100\%$ | +1.17% |
| Gemma-3 decode throughput | $76.92-77.81$ | −0.89 token/s |
| Gemma-3 reciprocal | $1000\div76.92$ | 13.0005… ≈ 13.00 ms |
| Gemma-3 overall throughput | $3538-3816$ | −278 token/s |
| Gemma-3 overall percentage | $-278\div3816\times100\%$ | −7.29% |

### Source and scope

- `Awesome/sglang/quantization/unsloth.md:67-77`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, supplies every source value. `:84` reports slightly lower end-to-end throughput for the quantized variants; `:86-87` reports improved Phi-4 decode latency and slower Gemma-3 decode.
- The article attributes the overall-throughput pattern to compute overhead and the Phi-4 decode improvement to memory-bound behavior. Those are the article's explanations, not causal mechanisms measured by this chapter. This step presents the values and arithmetic without adopting that attribution as proved.
- The table does not report hardware, prompt or output lengths, batch size, concurrency, request count, successful/total count, repeated samples, or how failed or missing answers are counted. The stage marks configuration and sample counts as not reported. It does not identify the workload as image-based, so Step 3's image features are not an input to these measurements.
- These are article-reported results, not a local benchmark. No model, checkpoint, image inference, kernel or GPU ran. The two model families remain separate records; their absolute speeds are not a controlled cross-model comparison.

**Not expanded in this deep dive:** MMLU values and their test protocol, per-layer timing, quantization-kernel timing, the article's causal attribution, production deployment recommendations and any new performance measurement.

### Next

Step 5 compares the public MMLU scores, calculates dynamic-minus-original and dynamic-minus-BNB changes, and states which evaluation details and repeated samples are not reported.

## Step 5 · Both dynamic scores sit between the original and BNB

> **In one line:** Both dynamic checkpoints score 0.017 below their originals on MMLU, and the article does not provide enough evaluation detail to show whether those gaps repeat.

### On the stage

- MMLU is a public multiple-choice test. Its accuracy score means the fraction of answers correct, and a higher score is better. Orange marks the six article-reported scores; blue marks the four derived comparisons. The two panels share a 0.50–0.70 zoom. Dots, not bars, mark each score's position on that scale, so their horizontal positions rather than their lengths carry the values.
- Phi-4-mini reports 0.658 for the original, 0.611 for BNB and 0.641 for dynamic BNB. Dynamic minus original is `0.641−0.658=−0.017`; dynamic minus BNB is `0.641−0.611=+0.030`.
- Gemma-3-4b reports 0.581 for the original, 0.558 for BNB and 0.564 for dynamic BNB. Dynamic minus original is `0.564−0.581=−0.017`; dynamic minus BNB is `0.564−0.558=+0.006`. Both families therefore have the same order: original > dynamic > BNB. These are score-unit differences, not percentages.
- A separate warning states that test settings, correct/total, repeated runs and the rule for counting failed or missing answers are not reported. Without those details, the article cannot show whether either 0.017 gap repeats. The table also gives no dataset version, prompt template, few-shot or sampling settings, answer-extraction rule or score variation.
- The closing recap returns to the chapter's opening memory value: dynamic Phi-4 reports 3.17 GB, between BNB's 2.86 GB and the original's 7.27 GB. It retains Step 4's speed directions and both models' MMLU order. The reader rule is to compare memory, speed and accuracy separately. All five roadmap entries are complete, with no next-chapter question.
- Phones preserve all six scores, four comparisons, the position-scale label, every measurement limit and every recap field, including BNB 2.86 GB, original 7.27 GB and the failed-or-missing-answer counting rule. They use `orig` and `dyn` only after introducing those labels in the panels. Reduced motion shows the complete causal chain directly with no loop badge.

### Formula and symbols

For one model $m$, subtract each baseline from its dynamic checkpoint's MMLU score:

$$\Delta A_{m,o}=A_{m,d}-A_{m,o},\qquad \Delta A_{m,b}=A_{m,d}-A_{m,b}$$

$$x(A)=\frac{A-0.50}{0.70-0.50}\times W$$

| Symbol | What it means | From where |
|---|---|---|
| $m$ | One model family | Phi-4-mini or Gemma-3-4b in the article |
| $o,b,d$ | Original, BNB and dynamic checkpoints | The three rows for one model |
| $A$ | Reported MMLU accuracy | The article's Accuracy (MMLU) column |
| $\Delta A_{m,o}$ | Dynamic minus original | Subtraction on the stage |
| $\Delta A_{m,b}$ | Dynamic minus BNB | Subtraction on the stage |
| $x(A)$ | Marker offset from the 0.50 end for score $A$ | Shared 0.50–0.70 zoom |
| $W$ | Full track width | 310 SVG units on desktop, 110 on phones |

### The numbers on the stage

| Model and record | Substitution | Result |
|---|---|---:|
| Phi-4 dynamic minus original | $0.641-0.658$ | −0.017 |
| Phi-4 dynamic minus BNB | $0.641-0.611$ | +0.030 |
| Gemma-3 dynamic minus original | $0.564-0.581$ | −0.017 |
| Gemma-3 dynamic minus BNB | $0.564-0.558$ | +0.006 |

| Model and checkpoint | Score | Desktop marker offset, $W=310$ | Phone marker offset, $W=110$ |
|---|---:|---:|---:|
| Phi-4 original | 0.658 | 244.90 | 86.90 |
| Phi-4 BNB | 0.611 | 172.05 | 61.05 |
| Phi-4 dynamic | 0.641 | 218.55 | 77.55 |
| Gemma-3 original | 0.581 | 125.55 | 44.55 |
| Gemma-3 BNB | 0.558 | 89.90 | 31.90 |
| Gemma-3 dynamic | 0.564 | 99.20 | 35.20 |

For example, Phi-4's dynamic desktop marker sits $(0.641-0.50)\div0.20\times310=218.55$ SVG units to the right of the 0.50 end. The scale changes only the drawing. It does not turn the differences into percentages or establish statistical significance.

### Source and scope

- `Awesome/sglang/quantization/unsloth.md:67-89`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, supplies all six MMLU cells and the article's ordering claim. The article does not report the evaluation harness, raw correct and total counts, repeated runs, how failed or missing answers are counted, or score variation.
- Hendrycks et al., arXiv:2009.03300, [Measuring Massive Multitask Language Understanding](https://arxiv.org/abs/2009.03300), §§2–4, defines MMLU as multiple-choice classification accuracy and explains that test settings affect scores. This source defines the metric; it does not supply the article's checkpoint results.
- zero-to-sglang Part III Chapter 2 §4.2 recommends fixing the dataset version, prompt template and sampling parameters, then repeating both baseline and quantized evaluations to compare their means and ranges. Those controls are not visible in the Unsloth article, so this slide does not claim that its gaps are stable or causal.
- These are article-reported results, not a local MMLU run. No model, checkpoint, image inference, kernel, GPU or evaluation harness ran.

**Not expanded in this deep dive:** MMLU subject-level results, confidence intervals, a new evaluation, other accuracy benchmarks, deployment recommendations and a causal estimate of how each skipped layer changes accuracy.

### Next

This is the chapter's final step. It closes with the five-step recap and the measurement limits above, with no next-chapter question.
