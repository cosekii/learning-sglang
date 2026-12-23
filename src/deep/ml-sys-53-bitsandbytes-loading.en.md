## Step 1 · The reported memory cost drops by 61%

> **In one line:** For the same Phi-4-mini family, the article reports 2.86 GB of GPU memory for BNB 4-bit instead of 7.27 GB without quantization.

### On the stage

- This step compares two article-reported runtime GPU-memory values for `Phi-4-mini-instruct`. The original model has no 4-bit quantization. The other model uses BNB, short for BitsAndBytes, the quantization library associated with this checkpoint. BNB-quantized linear weights use 4 bits, a unit introduced in Ch. 10 Step 1. The checkpoint does not quantize every weight: `lm_head`, `multi_modal_projector`, `merger` and `modality_projection` are listed as skip modules. These GB values are not checkpoint file sizes.
- Both bars start at zero and use the same 0–8 GB scale. Orange marks article-reported GPU memory. The `PHI-4-MINI-INSTRUCT` bar appears first with 7.27 GB, then the `PHI-4-MINI-INSTRUCT-BNB-4BIT` bar appears with 2.86 GB. Blue marks only the record being added.
- The saving card computes `7.27−2.86=4.41 GB` and `4.41÷7.27≈61%`. It answers the chapter's opening cost question before naming any loading mechanism. The scale statement stays visible when the single closing handoff appears: `Next: choose BNB before creating weight slots.` The map marks every later step as planned.
- Phones preserve the same model, values, origin, scale, arithmetic and planned map with shorter labels. Reduced motion shows the completed bars and saving card without the reveals. No throughput, latency or accuracy claim appears on this slide.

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

Step 2 chooses the BitsAndBytes configuration before creating weight slots. It remains planned until its scene and deep-dive section are present.
