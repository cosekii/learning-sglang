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

Step 2 follows the Q/K/V mapping used by both loading paths: replace each checkpoint name, attach its shard ID, and select its group of rows.

## Step 2 · Legacy and v2 choose the same rows

> **In one line:** Legacy uses its table and `weight_loader`; v2 uses `LlamaAttention.load_weights` and `StackedParamsDispatch.try_load`, but both choose the same Q/K/V row ranges.

### On the stage

- Two columns compare the same three checkpoint records. The legacy side shows `stacked_params_mapping`: `.q_proj → .qkv_proj` with shard ID `q`, then the corresponding K and V entries, followed by `weight_loader(...)`. The v2 side shows `LlamaAttention.load_weights`, `STANDARD_QKV_MAPPING` and `StackedParamsDispatch.try_load`, then its matching `try_load → qkv_proj` route. The loader changes its working name, not the checkpoint file or its stored names.
- Each phase reveals one Q, K or V record on both paths, so the comparison stays on the same input. Phones keep the paired legacy and v2 lines inside the same coloured card. A shard ID is the Q, K or V label that selects a group of rows that sit next to one another.
- Both sides end at the same fused parameter and row ranges. Q occupies rows 0–2,047, K occupies rows 2,048–2,559 and V occupies rows 2,560–3,071. Both endpoints are included. The final account shows that the different call chains cover exactly 3,072 rows with no gap or shared row.
- This slide isolates the routing fields and copies no values. In a real run, each matched tensor immediately goes to the destination parameter's writer; the loader does not rename all three tensors and then pause before copying them. The `weight_loader_v2` internals remain outside this slide.

### Formula and symbols

$$start_q=0,\qquad start_k=r_q,\qquad start_v=r_q+r_k$$

$$end_i=start_i+r_i$$

| Symbol | What it means | From where |
|---|---|---|
| $i$ | One of Q, K and V | The three mapping cards |
| $r_i$ | Output rows in tensor $i$ | Step 1: 2048, 512 and 512 |
| $start_i$ | First fused row assigned to tensor $i$, counting from zero | Previous shards in Q, K, V order |
| $end_i$ | The row just after tensor $i$'s group | $start_i+r_i$ |

The visible ranges include both endpoints, so tensor $i$ occupies rows $start_i$ through $end_i-1$.

### The numbers on the stage

- Q: $start_q=0$, $end_q=0+2048=2048$, giving rows 0–2,047.
- K: $start_k=2048$, $end_k=2048+512=2560$, giving rows 2,048–2,559.
- V: $start_v=2048+512=2560$, $end_v=2560+512=3072$, giving rows 2,560–3,071.
- The three groups cover $2048+512+512=3072$ rows with no gap and no shared row. The final boundary, 3,072, is the row just after V rather than another row start.

### Implementation boundary

The legacy loader defines `.q_proj → .qkv_proj`, `.k_proj → .qkv_proj` and `.v_proj → .qkv_proj` with shard IDs `q`, `k` and `v` at `python/sglang/srt/models/llama.py:663-678`. It calls `weight_loader(param, loaded_weight, shard_id)` at `llama.py:714-726`.

The v2 path reaches the same routing through `LlamaAttention.load_weights` at `llama.py:297-311` and `STANDARD_QKV_MAPPING` at `python/sglang/srt/model_loader/auto_loader.py:354-360`. Its attention-local names omit the leading dot. `StackedParamsDispatch.try_load` replaces the name, finds the parameter and immediately calls the same kind of writer at `auto_loader.py:338-349`.

`QKVParallelLinear._get_shard_offset_mapping` and `_get_shard_size_mapping` define the offsets and sizes at `python/sglang/srt/layers/linear.py:1179-1195`, and `weight_loader_v2` reads those maps at `linear.py:1307-1308`. The unquantized `weight_loader` selected for this chapter starts at `linear.py:1329` and computes the same Q/K/V values in its branches at `linear.py:1451-1460`. As a cross-check, `get_weights_by_name` reads the same groups at `llama.py:818-826`. That helper is explicitly for unit tests, not the loading copy. This step does not cover TP sharding, quantized packing or already-fused checkpoints.

### Next

Step 3 follows `weight_loader(param, tensor, shard_id)` into the destination parameter and shows what gets written.

## Step 3 · Shape checks guard three in-place copies

> **In one line:** The unquantized loader selects each tensor's existing destination rows, checks its shape, and copies its values there; a separate bad shape stops before `copy_`.

### On the stage

- The three source cards keep the Step 1 shapes and Step 2 shard IDs. Their `[1,2,3]`, `[4,5,6]` and `[7,8,9]` rows are constructed markers for row 0, columns 0–2, not values read from a model. Each card changes from waiting, to shape-checked, to copied in its own loader call.
- On desktop, the parameter panel sets `output_dim = 0`, so `narrow` selects rows. It explains that `narrow` makes a view of existing storage rather than another parameter. Phones show the same three destinations as horizontal Q, K and V bands.
- The operation line follows Q, K and V in order. A selection phase shows `narrow(0, start, size)` and equal source/view shapes. The next phase shows `param_data.copy_(loaded_weight)` writing into those rows. Earlier bands stay copied when later tensors load.
- The bottom ledger connects each source marker to its fused destination: Q starts at row 0, K at row 2,048 and V at row 2,560. The desktop source panel states that `copy_` writes whole tensors; the three visible values are only spot-check markers.
- The final phase keeps all three successful copies and adds a separate `K_bad` counterexample. Its `[511 × 2048]` shape does not match the required `[512 × 2048]`, so the stage reports `AssertionError` and no `copy_`. This is not another call in the successful Q/K/V sequence. The final action says 12 MiB is in place and asks how forward preparation splits QKV for attention.

### Formula and symbols

$$D_i=P.\operatorname{narrow}(0,start_i,r_i)$$

$$\operatorname{shape}(D_i)=\operatorname{shape}(W_i)=[r_i,c]$$

$$D_i\xleftarrow{\mathrm{copy\_}}W_i$$

| Symbol | What it means | From where |
|---|---|---|
| $P$ | The existing fused `qkv_proj.weight` storage | Step 1, shape `[3072 × 2048]` |
| $W_i$ | Checkpoint tensor Q, K or V | The three source cards |
| $D_i$ | The view of $P$ assigned to tensor $i$ | `param.data.narrow(...)` in the loader |
| $i$ | One of Q, K and V | Step 2's shard IDs |
| $start_i$ | First fused row for tensor $i$, counting from zero | Step 2: 0, 2,048 and 2,560 |
| $r_i$ | Rows in tensor $i$ and its destination view | Step 1: 2,048, 512 and 512 |
| $c$ | Input columns, 2,048 | The same Llama attention layer |

`narrow` selects an existing row view. It does not allocate a second fused parameter. In the source line, `param_data` is $D_i$ and `loaded_weight` is $W_i$. `copy_` then writes $W_i$ into that view, so the original $P$ changes in place.

### The numbers on the stage

- Q has shape `[2048 × 2048]`. Its destination is `narrow(0, 0, 2048)`. The marker check is `Q[0,0:3] = [1,2,3] → qkv[0,0:3] = [1,2,3]`.
- K has shape `[512 × 2048]`. Its destination is `narrow(0, 2048, 512)`. The marker check is `K[0,0:3] = [4,5,6] → qkv[2048,0:3] = [4,5,6]`.
- V has shape `[512 × 2048]`. Its destination is `narrow(0, 2560, 512)`. The marker check is `V[0,0:3] = [7,8,9] → qkv[2560,0:3] = [7,8,9]`.
- After those three whole-tensor copies, all `2048 + 512 + 512 = 3072` rows have values, which is the 12 MiB capacity counted in Step 1. The three-value rows above check positions, not the total number of values copied.
- The separate `K_bad` has 511 rows instead of 512. Therefore `[511 × 2048] ≠ [512 × 2048]`; with Python assertions enabled, the shape assertion raises before `copy_` and the separate bad tensor writes nothing.

### Implementation boundary

The selected path is the unquantized `QKVParallelLinear.weight_loader` at `python/sglang/srt/layers/linear.py:1329`. It reads `param.data` and `output_dim` at lines 1365–1366, computes Q/K/V offsets and sizes at lines 1448–1460, and narrows the destination at line 1496. Lines 1539–1542 assert equal shapes and then call `param_data.copy_(loaded_weight)`. The legacy Llama path supplies the parameter, tensor and shard ID at `python/sglang/srt/models/llama.py:714-726`.

Standard PyTorch `Tensor.narrow` semantics make the destination a view sharing storage with the original parameter. The shape guard is a Python `assert`; running Python with `-O` disables that guard and is outside this chapter's configuration. This step does not cover quantized packing, TP sharding, already-fused checkpoints or the internals of `weight_loader_v2`. No model or checkpoint ran to produce the marker values.

### Next

Step 4 follows the loaded parameter into `forward_prepare_native`: one projection produces fused QKV, the last axis splits into Q, K and V, RoPE rotates Q and K, and attention consumes all three.

## Step 4 · One projection feeds three attention inputs

> **In one line:** The loaded `qkv_proj` weight helps compute one fused activation, whose last axis splits back into Q, K and V for attention.

### On the stage

- `hidden_states` is earlier model output and the input for one token, with 2,048 features. This step does not expand the computation that produced it. An **activation** means numbers computed for this token, not a checkpoint weight. The stored `[3072 × 2048]` weight from Step 3 stays in `qkv_proj`; it participates in the projection rather than becoming the output unchanged. Desktop and phone both show that weight shape.
- One `qkv_proj(hidden_states)` call produces one fused activation named `qkv`, with `2048 + 512 + 512 = 3072` features. This layout lets one projection call produce Q, K and V together. The source does not state the design rationale or a speed advantage.
- A feature is one number in an activation. The fused bar reveals Q, then K, then V. `dim=-1` means the last feature axis. The displayed ranges include both feature indices, while the slice notation excludes its right endpoint: Q is `qkv[0:2048]`, K is `qkv[2048:2560]`, and V is `qkv[2560:3072]`. These are activation features, not the weight rows selected in Steps 2 and 3.
- `rotary_emb(positions, q, k)` rotates Q and K by token position. V does not pass through RoPE and stays unchanged. Ch. 2 Step 11 introduced this Q/K-only position rotation; Ch. 34 Step 5 used the same rule when a moved token needed a new key.
- `forward_prepare_native` returns Q, K and V. The final `attn(q, k, v, forward_batch)` consumes all three and produces attention output. `forward_batch` is the current run's batch data. The closing account is `checkpoint tensors → fused weight → one projection → three attention inputs`.

### Formula and symbols

$$qkv=\operatorname{qkv\_proj}(hidden\_states)$$

$$q=qkv[0:q\_size],\qquad k=qkv[q\_size:q\_size+kv\_size]$$

$$v=qkv[q\_size+kv\_size:q\_size+2kv\_size]$$

| Symbol | What it means | From where |
|---|---|---|
| $hidden\_states$ | Input activation for this token | The token-input card, 2,048 features |
| $qkv$ | Fused output activation | The single `qkv_proj` call, 3,072 features |
| $q\_size$ | Number of Q features | `num_heads × head_dim = 2048` at TP1 |
| $kv\_size$ | Number of K features and of V features | `num_kv_heads × head_dim = 512` at TP1 |
| $positions$ | Token positions used for rotation | The `rotary_emb(positions, q, k)` call |
| $forward\_batch$ | Current batch data consumed by attention | The final `attn` call |

### The numbers on the stage

- Q starts at feature 0 and has 2,048 features: `0 + 2048 = 2048`. It covers indices 0–2,047 and uses `qkv[0:2048]`.
- K starts at feature 2,048 and has 512 features: `2048 + 512 = 2560`. It covers indices 2,048–2,559 and uses `qkv[2048:2560]`.
- V starts at feature 2,560 and has 512 features: `2560 + 512 = 3072`. It covers indices 2,560–3,071 and uses `qkv[2560:3072]`.
- The three adjacent slices cover all `2048 + 512 + 512 = 3072` activation features without a gap or overlap. The same numbers appeared as weight-row boundaries in Steps 2 and 3, but this step applies them to the output activation's last axis.
- The shapes and feature positions are constructed from the pinned configuration. The chapter runs no model, so it does not show measured activation values.

### Implementation boundary

`LlamaAttention` derives `q_size` and `kv_size` at `python/sglang/srt/models/llama.py:209-210`. In the same pinned file, `forward_prepare_native` calls `self.qkv_proj(hidden_states)`, splits with `[self.q_size, self.kv_size, self.kv_size]` on `dim=-1`, applies `self.rotary_emb(positions, q, k)`, and returns Q, K and V at lines 251–255. The forward path calls this helper at lines 283–286, then evaluates `self.attn(q, k, v, forward_batch)` at line 294. `o_proj` consumes the attention output at line 295 and is outside this chapter's QKV scope.

This step selects `forward_prepare_native`, the preparation helper used in this example. It does not expand the separate `forward_prepare_npu` implementation, other models, TP sharding, quantized projections, RoPE's angle formula or attention internals. The source establishes one projection call and the split boundaries; it does not report a loading or forward speedup for this example.

### Chapter closes

The chapter has followed three checkpoint names and tensors into one fused parameter, then followed that parameter into one projection and three attention inputs. It makes no claim about loading time, forward time or a performance advantage over separate projections.
