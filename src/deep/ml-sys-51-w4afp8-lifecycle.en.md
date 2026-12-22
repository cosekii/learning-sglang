## Step 1 · Direct packed allocation, not a BF16 conversion

> **In one line:** SGLang allocates two packed expert tensors directly; their 96 KiB payload is 75% below the 384 KiB BF16 reference account.

### On the stage

- The example fixes `E=2` local experts, `H=256` hidden values, `I=128` intermediate values, TP 1 and EP 1. The two tensors are `w13`, the fused gate/up projection, and `w2`, the down projection. These dimensions are constructed for exact arithmetic, not read from a checkpoint.
- The left panel is only an unquantized BF16 reference account. It does not become the right panel. The right panel allocates W4 storage directly, so there is no BF16-to-INT4 conversion arrow.
- First `w13` gains its packed shape and byte field. Then `w2` gains its packed fields. Separate totals show `262,144 + 131,072 = 393,216 B = 384 KiB` for the BF16 reference and `65,536 + 32,768 = 98,304 B = 96 KiB` for direct packed allocation. The final saving is 288 KiB, or 75% of the reference payload. There is no running BF16-to-W4 account.
- `torch.int8` is only the storage container. Each byte holds two INT4 codes, so the packed last axis has half as many elements. Blue marks only the allocation being revealed. The final and reduced-motion frames keep both records, every shape and byte calculation, the separate reference and packed totals, the saving and the six-step map. Ch. 10 Steps 1 and 6 already supplied the generic 75% ratio and packing rule; this step applies those rules to W4AFp8's direct allocations.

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
