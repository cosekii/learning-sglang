## Step 1 · Three stored tensors need one fused slot

> **In one line:** This layer's Q, K and V occupy 12 MiB in bf16, so the fused `qkv_proj` parameter needs room for exactly those same values.

### On the stage

- The checkpoint panel names one Llama attention layer and marks TP1 as no GPU splitting. It reveals Q, then K, then V. Each card names its tensor, shows `[output rows × input columns]`, counts its values and converts them to bf16 bytes.
- Q uses `[2048 × 2048]` and 8 MiB. K and V each use `[512 × 2048]` and 2 MiB. Blue, orange and red identify the three tensors only; they do not show row destinations yet. The final account also shows `Q = 4 × K = 4 × V` in values and bytes.
- The model panel starts with an unknown slot. It later names `qkv_proj.weight`, derives `2048 + 512 + 512 = 3072` output rows and shows `[3072 × 2048]`.
- The neutral final account matches 12 MiB stored with 12 MiB of fused-slot capacity. The question `Which rows receive Q, K and V?` remains open. No copy has happened in this step.

### Formula and symbols

$$N_i=r_i\times c,\qquad B=b\sum_{i\in\{q,k,v\}}N_i$$

$$r_{qkv}=r_q+r_k+r_v$$

| Symbol | What it means | From where |
|---|---|---|
| $i$ | One of Q, K and V | The three checkpoint cards |
| $r_i$ | Output rows in tensor $i$ | Source shapes: 2048, 512 and 512 |
| $c$ | Input columns, 2048 | The same Llama attention layer |
| $N_i$ | Number of stored values in tensor $i$ | $r_i\times c$ |
| $b$ | Bytes per bf16 value, 2 | The source model's load dtype |
| $B$ | Total stored bytes | Sum across the three tensors |
| $r_{qkv}$ | Required output rows in the fused parameter | $r_q+r_k+r_v$ |

### The numbers on the stage

- Q: $N_q=2048\times2048=4{,}194{,}304$ values; $4{,}194{,}304\times2=8{,}388{,}608\ \text{B}=8\ \text{MiB}$.
- K and V: $N_k=N_v=512\times2048=1{,}048{,}576$ values; each uses $2{,}097{,}152\ \text{B}=2\ \text{MiB}$.
- All three: $B=(4{,}194{,}304+1{,}048{,}576+1{,}048{,}576)\times2=12{,}582{,}912\ \text{B}=12\ \text{MiB}$.
- Fused shape: $r_{qkv}=2048+512+512=3072$, so $3072\times2048=6{,}291{,}456$ values, matching the checkpoint total.

### Implementation boundary

The source article prints the three linear layers and their input/output sizes at `sglang/how-model-is-loaded/readme.md:21-29`. SGLang constructs `qkv_proj` as one `QKVParallelLinear` at `python/sglang/srt/models/llama.py:168-222`. The shape and byte calculations are derived here; the source does not report a loading time for this example.

This step covers one layer at TP1 with no quantization. It does not cover the rest of the model, name remapping, actual row copies, TP sharding, quantized repacking or other checkpoint formats.

### Next

Step 2 uses `stacked_params_mapping` to replace each checkpoint name with its fused parameter name and attach the correct shard ID.
