## 第 1 步 · 一个块经过四道工序

**一句话。** 一个块需要五次前向，r0 不能一次算完。

### 图上是什么

- 开头先给出代价：四次选择前向加一次完成前向，一个块共需五次调用。四张编号卡再给出本章顺序：**准备 → 调度 → 解码 → 输出**。块是一起生成的一组位置，`bN` 是块内第 N 位，掩码是待填的输入空位。
- 蓝色只标当前工序，橙色标已揭开 token，灰色标等待掩码。OUTPUT 卡和已揭开 token 不共用颜色，不会让人误以为所有已揭开 token 都已加入输出。
- 准备产生四个 `mask_id` 输入。调度保留这些输入，同时列出 `p0,p1` 两份已存 prompt 工作；它们只被重读，不是新输入 ID。
- 解码按构造顺序 b1、b3、b0、b2 每次揭开一个位置。四次选择前向加一次完成前向，共五次模型调用。forward 就是一次模型计算。
- 输出加入 `A` 和 `EOS`，不加入 `B` 或 `C`。`EOS` 是结束回答的 token。同四个块内格留在图上，输入到输出的链条不会消失。

### 公式与符号

$$F=B+1$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $B$ | 这个块里的掩码位置数 | 构造请求 r0 为四个 |
| $F$ | 这个块的前向调用数 | $B$ 次选择调用加一次完成调用 |

### 代入图上的数

$$F=4+1=5$$

地图与后续详细步骤使用同一组值：四个掩码输入变成 `[A,EOS,B,C]`，而 `r0.output_ids = [A,EOS]`。这些值是构造的，不是实测模型输出或耗时。

### 背景

`LowConfidence` 检查当前掩码集合，每次选择前向替换一个位置，再对完整块做完成前向。随后 `process_batch_result_dllm` 应用 r0 的停止规则，并调用一次 `stream_output`。本步只给地图，后续步骤再讲调度、attention、候选、KV 写入和输出处理。

### 接下来

第 2 步在已缓存 prompt 后准备 r0 的四个掩码输入，并展示块内位置。

来源：`sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18` 的 `python/sglang/srt/dllm/algorithm/low_confidence.py:22-56` 和 `python/sglang/srt/managers/scheduler_output_processor_mixin.py:284-312`；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/diffusion-llm/readme-en.md:55-72,108`。

## 第 2 步 · 接上一个掩码块

**一句话。** 四个 mask 输入接在已缓存 prompt 后，扩散覆盖规则给当前块的位置是 0 到 3。

### 图上是什么

- 请求 `r0` 的完整记录是 `req.fill_ids = [p0,p1,mask_id × 4]`。蓝卡 `p0`、`p1` 是已缓存的 prompt KV，已经算过，不是新的掩码位置。
- `schedule_batch.py:1291` 执行 `r.fill_ids[len(r.prefix_indices):]`。本例 `prefix_len = len(prefix_indices) = 2`，所以 `forward_batch.input_ids = [mask_id × 4]` 只含当前 extend 输入。四张虚线块卡依次出现。桌面和手机都标 `b0,b1,b2,b3`，延续章首地图的块内身份，也不会和 prompt 的 `p0,p1` 重名。`mask_id` 是输入占位符，不是语法里的 bitmask。
- 本构造配置里的 `DllmConfig.block_size` 是 4。scheduler 把这个值用作实际 `chunked_prefill_size`，不会改写 server 参数本身。
- 位置行给出 `positions = range(0, 4) = [0,1,2,3]`。这是块局部覆盖值，不是从两个 prompt token 后继续编号的绝对位置。
- 模块图标出真实职责。`config.py` 保存块的设置，`scheduler.py` 设置分块大小，`schedule_batch.py` 创建掩码并去掉缓存 ID，`forward_batch_info.py` 提供位置编号。接下来的步骤里，`flashinfer_backend.py` 分开读取当前块和缓存 KV，`tp_worker.py` 调用 `algorithm/low_confidence.py` 选择并揭开掩码。

### 公式与符号

$$\mathrm{req.fill\_ids}=[p0,p1,m,m,m,m],\qquad m=\mathrm{mask\_id}$$
$$\mathrm{forward\_batch.input\_ids}=\mathrm{req.fill\_ids}[2:]=[m,m,m,m]$$
$$\mathrm{positions}=\{o,o+1,\ldots,o+B-1\}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $o$ | 当前块的 `dllm_block_offset` | 本构造的第一块为 0 |
| $B$ | 块大小 | 四个位置 |
| $\mathrm{positions}$ | 交给模型的 position 覆盖值 | `ForwardBatch` 的 `range(o,o+B)` |

### 代入图上的数

$$\mathrm{positions}=\{0,1,2,3\}$$

本例从 prompt 已缓存之后开始，因此能完整展示一个四掩码块。首次未缓存请求还要在同一块里放 prompt token，可能把初始掩码块切小；这种情况**不在本深入讲解展开**。

### 背景

`dllm/config.py` 的 `DllmConfig` 保存 `block_size`、`mask_id` 和算法名。`schedule_batch.py` 的 `Req.init_next_round_input` 先追加 `block_size` 份 `mask_id`，`prepare_for_extend` 随后切掉已缓存前缀。`forward_batch_info.py` 的 dLLM position 覆盖值先于普通 extend 元数据生效，不会把 prompt 长度加到 `dllm_block_offset` 上。

固定源码树里没有 `python/sglang/srt/dllm/block_diffusion.py`。block diffusion 由图上这些真实模块分工完成，不是一个同名文件。`scheduler.py` 设置 `chunked_prefill_size = self.dllm_config.block_size`；`flashinfer_backend.py` 用 ragged 当前块 attention 加 paged 已缓存前缀 attention；`tp_worker.py` 调用 `self.dllm_algorithm.run`，本例会解析到 `algorithm/low_confidence.py`。

### 接下来

第 3 步看每次前向重算什么，又从缓存里重读什么。

来源：`sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18` 的 `python/sglang/srt/dllm/config.py:5-40`、`python/sglang/srt/managers/scheduler.py:291-292,454-462`、`python/sglang/srt/managers/schedule_batch.py:688-691,764-812,1286-1296,1856-1858,1924-1925`、`python/sglang/srt/model_executor/forward_batch_info.py:444-453`、`python/sglang/srt/layers/attention/flashinfer_backend.py:129,747-792`、`python/sglang/srt/managers/tp_worker.py:238-239,347-348,377-386` 和 `python/sglang/srt/dllm/algorithm/low_confidence.py:22-56`。

## 第 3 步 · 重算当前块，重读缓存 KV

**一句话。** 每次前向只重算当前块，缓存 prompt 则通过 KV cache 再读一次。

### 图上是什么

- 请求 `r0` 贯穿这个 EXTEND 示例。动画演示两次前向，每次都为当前块生成新的 Q/K/V，再逐行显示同样四个当前 query；prompt ID 不会再次加入 `input_ids`。
- 前两列是缓存 prompt 的 `p0,p1`。每次前向的第一相，这两列会亮起并出现读取标记，先让缓存读取发生，再显示 query 行。
- 后四列是当前块的 `b0,b1,b2,b3`，不是另一组 `p0,p1`。每个当前 query 都能读这六列。
- 每次前向都有 `4 × (2 + 4) = 24` 个可读格，形成完整矩形，而不是从左到右 causal mask 形成的三角形。
- 后续块的 query 和 KV 索引不进入任何一次前向。台上脚注只指向这里的版本范围，不在台上堆未解释的选项名。

### 公式与符号

$$R=B(P+B)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $B$ | 一次前向重算的当前块位置数 | 四个 |
| $P$ | 通过 KV cache 重读的缓存 prompt token 数 | 两个 |
| $R$ | 一次前向的构造 mask 图中的可读格数 | $B(P+B)=24$ |

### 代入图上的数

$$R=4(2+4)=24$$

这是每次前向的数量，不是全章总数。图上两次前向都有同样的 24 格，因为当前块每次都会重算，缓存前缀每次都会重读。

### 背景

`prepare_for_extend` 用 `fill_ids[len(prefix_indices):]` 作为当前输入，所以缓存 prompt 的 token ID 不会再次出现在 `forward_batch.input_ids`。`LowConfidence` 在选择循环里复用同一个 `ForwardBatch`。FlashInfer ragged extend 路径分别计算当前块 attention 和 paged 前缀 attention，再合并输出。「paged」说的是 KV cache 的分页，不是另一份模型输入。

LLaDA2 把 attention 注册为 `AttentionType.ENCODER_ONLY`，所以当前块形成双向矩形；它不决定执行 schedule。后续块的 query 和 KV 索引没有提供给前向，块与块之间仍保持因果边界。

固定提交里的 `DllmConfig` 保存 `algorithm`、`block_size` 和 `mask_id`，本例由算法注册表解析到 `LowConfidence`。它的掩码替换循环没有 `noise_schedule`、`context_schedule`、`repeat-static` 或 `temporal` 执行选项。这里的「没有」是固定版本的边界，不是图上漏画了一个可用功能，因此本深入讲解不展开这些路径。

### 接下来

第 4 步先总览 r0 的选择与揭开循环和五次前向，第 5 步再细看一次选择前向怎样产生候选。

来源：`sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18` 的 `python/sglang/srt/dllm/config.py:5-40`、`python/sglang/srt/dllm/algorithm/__init__.py:10-39`、`python/sglang/srt/dllm/algorithm/low_confidence.py:22-56`、`python/sglang/srt/managers/schedule_batch.py:1286-1296`、`python/sglang/srt/models/llada2.py:485-493` 和 `python/sglang/srt/layers/attention/flashinfer_backend.py:458-498,694-799`；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/diffusion-llm/readme-en.md:81-95`。

## 第 4 步 · 一个块不是一次前向就能算完

**一句话。** R0 的四掩码新块需要四次选择前向和一次完成前向。

### 图上是什么

- 四个灰格是 r0 的掩码位置。每次先把一张卡标成橙色 `selected`，此时输入仍是 `mask_id`；随后卡片变蓝并揭开候选。`selected` 表示已选但尚未写入，`revealed` 表示已经写入，不再参加后续选择。
- 构造的选择顺序是 b1 → b3 → b0 → b2，与第 6 步相同；卡片仍按位置排列。完整块标记是四次揭开后的额外完成前向。
- 总计 `4 + 1 = 5` 次前向。这里数的是模型调用，不是耗时。
- 底部两行指向第 5 步：先给每个掩码一个候选和概率，再每次选择一个掩码。

### 公式与符号

$$F=B+1$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $B$ | 新块中的掩码位置数 | r0 的构造例为四个 |
| $F$ | `LowConfidence` 的前向调用数 | $B$ 次选择前向加一次完成前向 |

### 代入图上的数

$$F=4+1=5$$

每次选择前向只揭开 r0 当前块的一个位置。第四次后不再剩掩码，算法仍会对完整块做最后一次调用。如果初始掩码更少，选择前向也会更少；本例从四个掩码开始。

### 背景

`LowConfidence` 在每次选择前检查掩码集合，集合为空就停止选择循环，但完成前向仍然执行。本章只数调用，不比较延迟，也不使用 CAP、threshold decoder 或 draft–verify 算法。

### 接下来

第 5 步把当前前向的完整 logits 转成每个掩码位置的一个候选 token 和一份置信度。

来源：`sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18` 的 `python/sglang/srt/dllm/algorithm/low_confidence.py:22-56`；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/diffusion-llm/readme-en.md:67-72`。

## 第 5 步 · 每个掩码都有候选和置信度

**一句话。** 请求 r0 还没有输出，一次选择前向先给每个掩码算出候选和概率。

### 图上是什么

- 请求行写着 `r0 · prefix_len = 2 · current input = 4 · output_ids = []`。两个缓存前缀 token 不在四个当前 extend 输入里，请求还没有提交输出。
- `b0` 到 `b3` 是第 2 步的块内位置，问号表示动画尚未揭晓的值。
- 定义行在桌面写 `full_logits = vocabulary scores`，在手机写 `logits = vocabulary scores`，都是「词表分数」。蓝色值 `A`、`EOS`、`B`、`C` 由 `argmax` 选出。`EOS` 候选首次出现时就解释为结束回答的 token，末相也保留这个定义。
- 橙色值是候选经过 `softmax` 后的概率。算法在掩码位置之间做选择时，把这个值叫作 `confidence`。
- 四行数值都是为方便读代码而构造的，不是一次模型运行的输出。

### 公式与符号

$$x_i=\operatorname{argmax}(\mathrm{logits}_i),\qquad p_i=\operatorname{softmax}(\mathrm{logits}_i)[x_i]$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $\mathrm{prefix\_len}$ | 从当前 extend 输入中去掉的缓存请求 token 数 | 本构造请求为两个 |
| $N$ | 这次选择前向的 `len(forward_batch.input_ids)` | 四个当前 extend 输入 |
| $\mathrm{r0.output\_ids}$ | 请求 r0 已提交的输出 | 第 8 步前为空 |
| $i$ | 一个掩码位置 | 本例的块内位置 `b0` 到 `b3` |
| $\mathrm{logits}_i$ | 模型在位置 $i$ 对整个词表给出的分数 | 选择前向的 `full_logits` |
| $x_i$ | 分数最高的候选 token | `LowConfidence` 的 `torch.argmax` |
| $p_i$ | 模型分给 $x_i$ 的概率 | `softmax` 后取候选对应的值 |

### 代入图上的数

$$\mathrm{prefix\_len}=2,\qquad N=4,\qquad \mathrm{r0.output\_ids}=[]$$
$$(x_0,p_0)=(A,0.72),\quad(x_1,p_1)=(EOS,0.91)$$
$$(x_2,p_2)=(B,0.63),\quad(x_3,p_3)=(C,0.84)$$

替换任何位置之前，每个掩码位置都有候选和概率。`LowConfidence` 把非掩码位置的置信度设为 $-\infty$，下一步就不会选中它们。

### 背景

这条构造路径的最小配置是 `LLaDA2MoeModelLM`、`dllm_algorithm = "LowConfidence"` 和 `dllm_block_size = 4`。`DllmConfig` 为这个架构推出 `mask_id = 156895`。已缓存前缀是另一个构造前提，不是这套配置保证的结果。

`LowConfidence` 收到的是 r0 当前的 `ForwardBatch`，不是 `Req` 对象。它读取 `full_logits`，但不写 `r0.output_ids`。scheduler 让本例保持 EXTEND batch，之后再把返回 tensor 对回 `batch.reqs[0] = r0`；这个迭代算法不会切到 `ForwardMode.DECODE`。

`softmax` 把词表分数转成概率，`argmax` 选出分数最高的 token，`torch.gather` 再取这个候选的概率。

### 接下来

第 6 步用 `topk(..., k=1)` 选出一个掩码位置，把候选写进 r0 当前的 `forward_batch.input_ids`，仍不提交请求输出。

来源：`sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18` 的 `python/sglang/srt/dllm/config.py:16-39`、`python/sglang/srt/dllm/algorithm/__init__.py:31-36`、`python/sglang/srt/dllm/algorithm/low_confidence.py:22-47`、`python/sglang/srt/managers/scheduler.py:1954-1958,2012-2022,2072-2084` 和 `python/sglang/srt/managers/schedule_batch.py:1286-1296`。图上的候选和概率是构造例，不是实测模型输出。

## 第 6 步 · 揭开一个，再重算

**一句话。** 每次选择前向只改 r0 当前的 ForwardBatch，不改已提交输出，然后再重算其余候选。

### 图上是什么

- 请求行保持 `r0 · prefix_len = 2 · current input = 4 · output_ids = []`。另一行说明卡片是 r0 当前的 `ForwardBatch`，不是 `output_ids`。
- 每次先把一个掩码标成橙色 `selected`。此时输入仍是 `mask_id`，`topk` 只选了位置，还没有写入。下一相把同一张卡变成蓝色 `revealed`，写入候选并让它退出后续 `topk`。灰卡仍是参与选择的掩码。
- 构造顺序是 b1 写入 `EOS`、b3 写入 `C`、b0 写入 `A`、b2 写入 `B`。胜出概率分别属于四次构造前向，不是一次算好后反复使用的固定排名。
- 选择顺序不同于位置顺序。四个位置都替换后，按位置排列的块是 `[A, EOS, B, C]`。

### 公式与符号

$$j=\operatorname{argmax}_{i\in M}c_i,\qquad \mathrm{input\_ids}[j]\leftarrow x_j,\qquad M\leftarrow M\setminus\{j\}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $M$ | 仍含 `mask_id` 的位置 | 每次选择前从 `input_ids` 重新计算 |
| $c_i$ | 位置 $i$ 的置信度 | 第 5 步；非掩码位置为 $-\infty$ |
| $j$ | 本次选中的一个位置 | `torch.topk(confidence, k=1)` |
| $x_j$ | 写入位置 $j$ 的候选 | 本次前向在第 5 步的 `argmax` 结果 |

### 代入图上的数

- 第 1 次选择 b1，写入 `EOS`，置信度 0.91。
- 第 2 次选择 b3，写入 `C`，置信度 0.84。
- 第 3 次选择 b0，写入 `A`，置信度 0.72。
- 第 4 次选择 b2，写入 `B`，置信度 0.63。
- 这些前向期间，`r0.output_ids` 始终为空。

仍被掩码的 b2 在四次构造前向中依次变为 `B / 0.63 → D / 0.69 → B / 0.66 → B / 0.63`。实现每次替换后都重算 `full_logits`、候选和置信度，不是把第 5 步的四个概率排序后按固定顺序走完。

### 背景

`transfer_index` 是只标一个位置的布尔掩码。`forward_batch.input_ids[transfer_index] = x[transfer_index]` 只改这个位置。循环随后重新计算 `mask_index`，没有掩码时停止。这些赋值不改写 `r0.fill_ids`，也不追加 `r0.output_ids`；请求记录由后面的输出处理负责。

### 接下来

第 7 步跟随重复前向进入 KV cache：同样四个 `out_cache_loc` 槽接收新值，不是每次前向再分配四个新槽。

来源：`sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18` 的 `python/sglang/srt/dllm/algorithm/low_confidence.py:22-56` 和 `python/sglang/srt/managers/scheduler_output_processor_mixin.py:284-312`。逐次胜出位置与概率是本例的构造值。

## 第 7 步 · 重写同一组 KV 槽

**一句话。** 在 CUDA 加 bf16 的 fused-RoPE 路径上，每层 attention 都在每次前向替换同样四个块位置里的 K 和 V。

### 图上是什么

- `s0` 到 `s3` 是一层 attention 中当前块的四个 `out_cache_loc` 条目。`b0` 到 `b3` 与第 5、6 步的块内位置一一对应。每层 attention 都有自己的 K/V 缓冲区。
- 请求行保持 `r0 · prefix_len = 2 · current input = 4 · output_ids = []`。KV 更新完成的是迭代 ForwardBatch 的工作，还没有提交请求输出。
- 灰色破折号表示 r0 尚未写入这些槽，不断言里面有上个请求的旧值。随后数值依次变成 `v1`、`v2`、`v3`、`v4`、`v5`。桌面卡片写着 `K and V together`，手机顶部说明同一件事。每个数值标签都同时覆盖 K 和 V，不是两次独立分配。
- 橙卡表示选择前向，蓝卡表示最终前向。位置清单不变，也不增长。
- 本例是 CUDA 加 bf16 KV 的路径，把缓存写入与 rotary position encoding 融合。其他缓存类型和写入路径**不在本深入讲解展开**。

### 公式与符号

$$U=F\times B,\qquad L=B$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $F$ | 这个块的前向调用数 | 第 4 步：四次选择前向加一次完成前向 |
| $B$ | 当前块的 K/V 位置数 | 四个 `out_cache_loc` 条目 |
| $U$ | 每层 attention 的位置更新次数，K 和 V 合并计数 | 该层每次前向更新每个位置一次 |
| $L$ | 每层 attention 在全部前向后使用的不同位置数 | 该层仍然只有同样四个条目 |

### 代入图上的数

$$U=5\times4=20,\qquad L=4$$

五次调用在每层 attention 中更新位置 20 次，但这层在自己的 K/V 缓冲区中始终复用四个位置。循环不会为这个块追加第二、第三或第四行槽位。图上的 `v1` 到 `v5` 是连续数值的标签，不是张量测量值。

### 背景

`LowConfidence` 每次调用 `model_runner.forward` 都传入同一个 `forward_batch`。LLaDA2 把 `forward_batch.out_cache_loc` 交给 `FusedSetKVBufferArg`，CUDA rotary 操作接收同一个参数。每层 attention 按 `layer_id` 选中自己的 K/V 缓冲区，每次 input ID 替换后仍写入该层原来的四个索引。

### 接下来

第 8 步使用最终前向的 `next_token_ids = forward_batch.input_ids[start:]`，跟随整个块经过输出处理和 EOS 停止。

来源：`sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18` 的 `python/sglang/srt/dllm/algorithm/low_confidence.py:25-55`、`python/sglang/srt/models/llada2.py:519-546`、`python/sglang/srt/models/utils.py:29-56` 和 `python/sglang/srt/layers/rotary_embedding.py:317-339`。

## 第 8 步 · 提交整个块，直到 EOS

**一句话。** 输出处理把四个返回 ID 对回 r0，加入 `A` 和 `EOS` 后停止，再把 r0 的结果发送一次。

### 图上是什么

- `batch.reqs[0] = r0` 在 tensor 计算结束后找回请求身份。图上把 `prefix_len = 2` 和 `current input = 4` 放在一起。
- `start = 4 − 4 = 0`，因为 `LowConfidence.run` 只收到四个当前 extend 输入，它们起初全是掩码。这个 start 是当前输入的切片起点，不是 `prefix_len`，也不是本例为 0 的 `dllm_block_offset`。
- 蓝色的 `A` 先加入 `r0.output_ids`。请求尚未完成，`cache_unfinished_req` 保留它的 KV。
- 橙色的 `EOS` 随后加入。`req.check_finished()` 写入停止状态，`req.finished() = true`，`finished_len = 2`。`release_kv_cache(r0)` 释放请求的 KV，`break` 跳过 `B` 和 `C`。
- 最终记录是 `r0.output_ids = [A, EOS]`，`finished_reason = FINISH_MATCHED_TOKEN`。两个块内 ID 已提交，两个没有加入。`stream_output([r0])` 在循环后运行一次。
- 构造请求的 `max_new_tokens = 4`，`ignore_eos = false`。块内位置 `b1` 的 EOS 是第二个 token。

### 公式与符号

$$\mathrm{start}=N-M,\qquad \mathrm{next\_token\_ids}=\mathrm{input\_ids}[\mathrm{start}:]$$
$$K=e+1,\qquad S=B-K$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $N$ | `LowConfidence.run` 开始时的 `len(forward_batch.input_ids)` | 去掉 `prefix_len = 2` 个缓存 token 后的四个当前 extend 输入 |
| $M$ | 当前输入中的初始掩码数 | 新块中为四个 |
| $\mathrm{start}$ | 当前输入的切片起点 | $4-4=0$，与前缀长度和块偏移不同 |
| $e$ | EOS 在块内从零开始的位置 | 本构造例为 1 |
| $B$ | 返回的块内 ID 数 | 四个 |
| $K$ | 加入到 EOS 为止的 ID 数 | 两个：`A` 和 `EOS` |
| $S$ | 跳出后跳过的返回 ID 数 | 两个：`B` 和 `C` |

### 代入图上的数

$$\mathrm{prefix\_len}=2,\qquad N=4,\qquad M=4,\qquad \mathrm{start}=0$$
$$K=1+1=2,\qquad S=4-2=2,\qquad \mathrm{finished\_len}=2$$

循环先加入 `A`，再加入 `EOS`。虽然最终前向返回了四个 ID，第 7 步也写了完整块的 KV，循环仍不会到达 `B` 或 `C`。

### 图外推导

如果 `max_new_tokens` 大于四，且没有 token 让请求完成，同一个循环会加入全部四个 ID，并在每次加入后调用 `cache_unfinished_req`。`stream_output` 仍在循环后运行一次。若采用图上的实际上限四，第四个 ID 会触发 `FINISH_LENGTH`，释放 KV 并跳出，不再执行第四次缓存调用。这些是按代码推导的分支，不是第二张渲染示例。

### 背景

`process_batch_result_dllm` 处理这个单请求 EXTEND batch。长度限制先于 token 停止匹配检查。`max_new_tokens = 4` 给 `A` 和 `EOS` 留出位置；若构造上限为两个，结果会是 `FINISH_LENGTH`。另一个 scheduler 计数器 `num_generated_tokens` 在提交循环前按四个返回 ID 增加，不等于图上的两个已提交 ID。`req.check_finished()` 没有有用的返回值；它设置 `finished_reason` 和 `finished_len`，后面的 `req.finished()` 再读取这个状态。`output_ids_through_stop` 按 `finished_len` 截断流式 ID，所以 r0 的流式结果是 `[A, EOS]`，不含 `B` 或 `C`。这个结果是按固定源码推导的，没有连接真实 SSE 客户端。

公开设计文章说流式输出一次给出一个块，实现仍会在块内逐条应用请求的停止规则。

来源：`sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18` 的 `python/sglang/srt/dllm/algorithm/low_confidence.py:22-56`、`python/sglang/srt/managers/schedule_batch.py:706-710,757-759,815-833,878-900,943-973,1286-1296`、`python/sglang/srt/managers/scheduler.py:1954-1958,2012-2022,2072-2084` 和 `python/sglang/srt/managers/scheduler_output_processor_mixin.py:284-312`；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/diffusion-llm/readme-en.md:108`。
