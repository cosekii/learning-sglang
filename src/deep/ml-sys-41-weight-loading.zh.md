## 第 1 步 · 三个 checkpoint 张量需要一个 fused 参数槽

> **一句话：** 这一层的 Q、K、V 在 bf16 下共占 12 MiB，因此 fused `qkv_proj` 参数需要恰好装下同样的值。

### 图上是什么

- Checkpoint 面板点名一个 Llama attention 层，并把 TP1 解释为不拆到多张 GPU。面板依次揭示 Q、K、V。每张卡写出张量名、`[输出行 × 输入列]`、值的数量和 bf16 字节数。
- Q 的形状是 `[2048 × 2048]`，占 8 MiB；K 和 V 都是 `[512 × 2048]`，各占 2 MiB。蓝、橙、红只区分三个张量，还不表示它们进入哪些行。末相另给出 `Q = 4 × K = 4 × V`，同时比较值数和字节数。
- 模型面板先显示未知参数槽，随后写出 `qkv_proj.weight`，推出 `2048 + 512 + 512 = 3072` 个输出行，形状为 `[3072 × 2048]`。
- 中性的末相账目把 12 MiB 存储量与 12 MiB fused 参数槽容量对齐。问题「Q、K、V 分别进入哪些行？」仍未回答，本步没有复制数值。

### 公式与符号

$$N_i=r_i\times c,\qquad B=b\sum_{i\in\{q,k,v\}}N_i$$

$$r_{qkv}=r_q+r_k+r_v$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $i$ | Q、K、V 中的一个 | 三张 checkpoint 卡 |
| $r_i$ | 张量 $i$ 的输出行数 | 来源形状：2048、512、512 |
| $c$ | 输入列数，2048 | 同一个 Llama attention 层 |
| $N_i$ | 张量 $i$ 存储的值数 | $r_i\times c$ |
| $b$ | 每个 bf16 值的字节数，2 | 来源模型的加载 dtype |
| $B$ | 三个张量的总字节数 | 三个张量求和 |
| $r_{qkv}$ | fused 参数所需的输出行数 | $r_q+r_k+r_v$ |

### 代入图上的数

- Q：$N_q=2048\times2048=4{,}194{,}304$ 个值；$4{,}194{,}304\times2=8{,}388{,}608\ \text{B}=8\ \text{MiB}$。
- K 和 V：$N_k=N_v=512\times2048=1{,}048{,}576$ 个值；各占 $2{,}097{,}152\ \text{B}=2\ \text{MiB}$。
- 三者合计：$B=(4{,}194{,}304+1{,}048{,}576+1{,}048{,}576)\times2=12{,}582{,}912\ \text{B}=12\ \text{MiB}$。
- Fused 形状：$r_{qkv}=2048+512+512=3072$，所以 $3072\times2048=6{,}291{,}456$ 个值，与 checkpoint 总数一致。

### 实现边界

来源文章在 `sglang/how-model-is-loaded/readme.md:21-29` 打印三个线性层及其输入、输出大小。SGLang 在 `python/sglang/srt/models/llama.py:168-222` 构造一个 `QKVParallelLinear` 作为 `qkv_proj`。形状与字节数由本章计算；来源没有报告这个例子的加载耗时。

本步只讲 TP1、未量化的一层，不展开模型其余部分、名称映射、实际行复制、TP 切分、量化重打包或其他 checkpoint 格式。

### 接下来

第 2 步沿着两条加载路径共用的 Q/K/V 映射，改写每个 checkpoint 名称、附上 shard ID，并选择对应连续行段。

## 第 2 步 · legacy 与 v2 选择相同的行段

> **一句话：** legacy 使用映射表和 `weight_loader`；v2 使用 `LlamaAttention.load_weights` 和 `StackedParamsDispatch.try_load`，但两者选择相同的 Q/K/V 行段。

### 图上是什么

- 两栏对照同样三条 checkpoint 记录。legacy 一栏展示 `stacked_params_mapping`：`.q_proj → .qkv_proj` 附上 shard ID `q`，随后是 K、V 的对应项和 `weight_loader(...)`。v2 一栏展示 `LlamaAttention.load_weights`、`STANDARD_QKV_MAPPING` 和 `StackedParamsDispatch.try_load`，再给出匹配的 `try_load → qkv_proj` 路径。加载器修改的是内存中的工作名称，不会改写 checkpoint 文件或文件中保存的名称。
- 每一相都在两条路径上揭示同一个 Q、K 或 V 记录，保证比较使用同一个输入。手机把配对的 legacy 与 v2 行放进同一张彩色卡片。shard ID 是标明 Q、K、V 哪一部分的标签，用来选择一段连续的行。
- 两条路径最终指向同一个 fused 参数和行段。Q 占第 0–2,047 行，K 占第 2,048–2,559 行，V 占第 2,560–3,071 行，范围包含首尾两行。末相说明不同调用链恰好覆盖 3,072 行，没有空缺或共同占用的行。
- 本页单独拆出路由字段，不复制数值。真实加载中，每个匹配的张量会立即进入目标参数的写入函数。加载器不会先改完三个名字，再停下来等待复制。`weight_loader_v2` 的内部实现不在本页展开。

### 公式与符号

$$start_q=0,\qquad start_k=r_q,\qquad start_v=r_q+r_k$$

$$end_i=start_i+r_i$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $i$ | Q、K、V 中的一个 | 三张映射卡 |
| $r_i$ | 张量 $i$ 的输出行数 | 第 1 步：2048、512 和 512 |
| $start_i$ | 从 0 开始计数，张量 $i$ 分到的首个 fused 行 | 按 Q、K、V 顺序排在前面的张量 |
| $end_i$ | 张量 $i$ 的连续行段之后的一行 | $start_i+r_i$ |

图上的范围包含首尾两个端点，因此张量 $i$ 占第 $start_i$ 到 $end_i-1$ 行。

### 代入图上的数

- Q：$start_q=0$，$end_q=0+2048=2048$，所以占第 0–2,047 行。
- K：$start_k=2048$，$end_k=2048+512=2560$，所以占第 2,048–2,559 行。
- V：$start_v=2048+512=2560$，$end_v=2560+512=3072$，所以占第 2,560–3,071 行。
- 三段共有 $2048+512+512=3072$ 行，没有空缺，也没有共同占用的行。最后的边界 3,072 是 V 之后的一行，不是另一段的起点。

### 实现边界

legacy 加载器在 `python/sglang/srt/models/llama.py:663-678` 定义 `.q_proj → .qkv_proj`、`.k_proj → .qkv_proj` 和 `.v_proj → .qkv_proj`，分别附上 shard ID `q`、`k`、`v`，并在 `llama.py:714-726` 调用 `weight_loader(param, loaded_weight, shard_id)`。

v2 路径通过 `llama.py:297-311` 的 `LlamaAttention.load_weights` 和 `python/sglang/srt/model_loader/auto_loader.py:354-360` 的 `STANDARD_QKV_MAPPING` 使用相同路由。这里的 attention 局部名称没有前导点。`StackedParamsDispatch.try_load` 在 `auto_loader.py:338-349` 替换名称、找到参数，并立即调用同类写入函数。

`QKVParallelLinear._get_shard_offset_mapping` 与 `_get_shard_size_mapping` 在 `python/sglang/srt/layers/linear.py:1179-1195` 定义 offset 和 size，`weight_loader_v2` 在 `linear.py:1307-1308` 读取这些映射。本章未量化路径选用的 `weight_loader` 从 `linear.py:1329` 开始，并在 `linear.py:1451-1460` 的分支中计算相同的 Q/K/V 数值。作为交叉核对，`get_weights_by_name` 在 `llama.py:818-826` 读取相同的行段。这个 helper 明确用于单元测试，不是加载时的复制。本步不展开 TP 切分、量化打包或已经 fused 的 checkpoint。

### 接下来

第 3 步沿着 `weight_loader(param, tensor, shard_id)` 进入目标参数，看数值实际怎样写入。

## 第 3 步 · 形状检查守住三次原地写入

> **一句话：** 未量化加载器选中每个张量已有的目标行段，核对形状后写入数值；另一个错误形状会在 `copy_` 前停下。

### 图上是什么

- 三张来源卡保留第 1 步的形状和第 2 步的 shard ID。`[1,2,3]`、`[4,5,6]`、`[7,8,9]` 是第 0 行、第 0–2 列的构造标记，不是从模型读出的值。每张卡在自己的加载调用中依次从等待变为形状已核对，再变为已写入。
- 桌面参数面板写出 `output_dim = 0`，所以 `narrow` 选择行。面板还说明 `narrow` 产生已有存储空间的视图，不会新建另一个参数。手机用横向 Q、K、V 色带保留同样三个目标。
- 操作行按 Q、K、V 的顺序变化。选择相写出 `narrow(0, start, size)` 和相同的来源／视图形状；下一相写出 `param_data.copy_(loaded_weight)` 向这些行写入。后面的张量加载时，前面的行段仍保持已写入。
- 底部账目把每个来源标记接到 fused 目标：Q 从第 0 行开始，K 从第 2,048 行开始，V 从第 2,560 行开始。桌面来源面板说明 `copy_` 写入整个张量；图上三个值只用于抽查位置。
- 末相保留三次成功写入，并加入独立的 `K_bad` 反例。它的 `[511 × 2048]` 与要求的 `[512 × 2048]` 不一致，所以图上给出 `AssertionError`，且不调用 `copy_`。它不是成功 Q/K/V 序列中的另一次调用。末相动作行说明 12 MiB 已就位，并问 forward 怎样为 attention 拆开 QKV。

### 公式与符号

$$D_i=P.\operatorname{narrow}(0,start_i,r_i)$$

$$\operatorname{shape}(D_i)=\operatorname{shape}(W_i)=[r_i,c]$$

$$D_i\xleftarrow{\mathrm{copy\_}}W_i$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $P$ | 已有的 fused `qkv_proj.weight` 存储空间 | 第 1 步，形状 `[3072 × 2048]` |
| $W_i$ | Q、K 或 V 的 checkpoint 张量 | 三张来源卡 |
| $D_i$ | $P$ 中分给张量 $i$ 的视图 | 加载器里的 `param.data.narrow(...)` |
| $i$ | Q、K、V 中的一个 | 第 2 步的 shard ID |
| $start_i$ | 从 0 开始计数，张量 $i$ 的首个 fused 行 | 第 2 步：0、2,048、2,560 |
| $r_i$ | 张量 $i$ 及其目标视图的行数 | 第 1 步：2,048、512、512 |
| $c$ | 输入列数，2,048 | 同一个 Llama attention 层 |

`narrow` 选中已有行段的视图，不会分配第二个 fused 参数。源码行中的 `param_data` 就是 $D_i$，`loaded_weight` 就是 $W_i$。随后 `copy_` 把 $W_i$ 写进这个视图，因此原来的 $P$ 会原地改变。

### 代入图上的数

- Q 的形状是 `[2048 × 2048]`，目标为 `narrow(0, 0, 2048)`。标记核对为 `Q[0,0:3] = [1,2,3] → qkv[0,0:3] = [1,2,3]`。
- K 的形状是 `[512 × 2048]`，目标为 `narrow(0, 2048, 512)`。标记核对为 `K[0,0:3] = [4,5,6] → qkv[2048,0:3] = [4,5,6]`。
- V 的形状是 `[512 × 2048]`，目标为 `narrow(0, 2560, 512)`。标记核对为 `V[0,0:3] = [7,8,9] → qkv[2560,0:3] = [7,8,9]`。
- 三次整个张量写入后，`2048 + 512 + 512 = 3072` 行都有数值，正好占满第 1 步算出的 12 MiB 容量。上面的三值行只核对位置，不表示每次只复制三个值。
- 独立的 `K_bad` 有 511 行而不是 512 行，所以 `[511 × 2048] ≠ [512 × 2048]`。启用 Python 断言时，形状断言先于 `copy_` 报错，这个独立错误张量不会写入任何值。

### 实现边界

本章选用 `python/sglang/srt/layers/linear.py:1329` 开始的未量化 `QKVParallelLinear.weight_loader`。它在第 1365–1366 行读取 `param.data` 和 `output_dim`，在第 1448–1460 行计算 Q/K/V 的 offset 和 size，并在第 1496 行收窄目标视图。第 1539–1542 行先断言两边形状一致，再调用 `param_data.copy_(loaded_weight)`。legacy Llama 路径在 `python/sglang/srt/models/llama.py:714-726` 传入参数、张量和 shard ID。

按标准 PyTorch `Tensor.narrow` 语义，目标视图与原参数共享存储空间。形状检查使用 Python `assert`；`python -O` 会移除这道检查，本章不采用该配置。本步不展开量化打包、TP 切分、已经 fused 的 checkpoint 或 `weight_loader_v2` 的内部实现。标记值不是运行模型或 checkpoint 得到的。

### 接下来

第 4 步跟着装好的参数进入 `forward_prepare_native`：一次投影产生 fused QKV，最后一维拆成 Q、K、V，RoPE 旋转 Q 和 K，attention 再使用全部三者。

## 第 4 步 · 一次投影提供三个 attention 输入

> **一句话：** 装好的 `qkv_proj` 权重参与算出一个 fused activation，它的最后一维再拆回 attention 使用的 Q、K、V。

### 图上是什么

- `hidden_states` 是前面模型计算的输出，也是一个 token 的输入，有 2,048 个特征。本步不展开它由哪次计算产生。**activation** 指为这次 token 算出的数，不是 checkpoint 权重。第 3 步装好的 `[3072 × 2048]` 权重继续保存在 `qkv_proj` 中，参与投影计算，不会原样变成输出。桌面和手机都展示这个权重形状。
- 一次 `qkv_proj(hidden_states)` 调用产生一个名为 `qkv` 的 fused activation，共有 `2048 + 512 + 512 = 3072` 个特征。这种布局让一次投影调用就能算出 Q、K、V。源码没有说明这样设计的理由，也没有给出速度优势。
- feature 是 activation 里的一个数。fused 色带依次揭示 Q、K、V。`dim=-1` 指最后一个特征轴。图上的范围包含首尾特征编号，切片写法则不包含右端点：Q 是 `qkv[0:2048]`，K 是 `qkv[2048:2560]`，V 是 `qkv[2560:3072]`。这里拆的是 activation 的特征，不是第 2、3 步选中的权重行。
- `rotary_emb(positions, q, k)` 按 token 位置旋转 Q 和 K。V 不经过 RoPE，保持不变。第 1 本 Ch. 2 Step 11 已介绍这种只旋转 Q/K 的位置变换，本书 Ch. 34 Step 5 也用同一规则说明移动 token 为什么需要新 key。
- `forward_prepare_native` 返回 Q、K、V。最后，`attn(q, k, v, forward_batch)` 使用全部三者并产生 attention 输出。`forward_batch` 是本次运行的批次数据。章末账目为 `checkpoint 张量 → fused 权重 → 一次投影 → 三个 attention 输入`。

### 公式与符号

$$qkv=\operatorname{qkv\_proj}(hidden\_states)$$

$$q=qkv[0:q\_size],\qquad k=qkv[q\_size:q\_size+kv\_size]$$

$$v=qkv[q\_size+kv\_size:q\_size+2kv\_size]$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $hidden\_states$ | 这个 token 的输入 activation | token 输入卡，2,048 个特征 |
| $qkv$ | fused 输出 activation | 一次 `qkv_proj` 调用，3,072 个特征 |
| $q\_size$ | Q 的特征数 | TP1 下 `num_heads × head_dim = 2048` |
| $kv\_size$ | K 的特征数，也是 V 的特征数 | TP1 下 `num_kv_heads × head_dim = 512` |
| $positions$ | 旋转时使用的 token 位置 | `rotary_emb(positions, q, k)` 调用 |
| $forward\_batch$ | attention 使用的当前批次数据 | 最后的 `attn` 调用 |

### 代入图上的数

- Q 从特征 0 开始，有 2,048 个特征：`0 + 2048 = 2048`。它覆盖第 0–2,047 个特征，写作 `qkv[0:2048]`。
- K 从特征 2,048 开始，有 512 个特征：`2048 + 512 = 2560`。它覆盖第 2,048–2,559 个特征，写作 `qkv[2048:2560]`。
- V 从特征 2,560 开始，有 512 个特征：`2560 + 512 = 3072`。它覆盖第 2,560–3,071 个特征，写作 `qkv[2560:3072]`。
- 三段相邻切片覆盖全部 `2048 + 512 + 512 = 3072` 个 activation 特征，没有空缺或重叠。第 2、3 步曾用同一组数字作为权重行边界，本步则把它们用于输出 activation 的最后一维。
- 形状与特征位置由固定配置推导。本章没有运行模型，因此不展示实测 activation 数值。

### 实现边界

`LlamaAttention` 在 `python/sglang/srt/models/llama.py:209-210` 推导 `q_size` 和 `kv_size`。同一固定文件中的 `forward_prepare_native` 在第 251–255 行调用 `self.qkv_proj(hidden_states)`，按 `[self.q_size, self.kv_size, self.kv_size]` 在 `dim=-1` 上拆分，再执行 `self.rotary_emb(positions, q, k)` 并返回 Q、K、V。forward 在第 283–286 行调用这个 helper，随后在第 294 行执行 `self.attn(q, k, v, forward_batch)`。第 295 行的 `o_proj` 使用 attention 输出，不在本章 QKV 范围内展开。

本步选择这个例子使用的 `forward_prepare_native` helper，不展开独立的 `forward_prepare_npu` 实现、其他模型、TP 切分、量化投影、RoPE 的角度公式或 attention 内部实现。源码能证明一次投影调用和拆分边界，没有报告这个例子的加载或前向加速效果。

### 本章结束

本章已跟随三个 checkpoint 名称和张量进入一个 fused 参数，再跟着这个参数完成一次投影，得到三个 attention 输入。本章不声称加载耗时、前向耗时或相对独立投影的性能优势。
