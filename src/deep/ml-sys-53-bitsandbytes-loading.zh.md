## 第 1 步 · 报告的显存少了 61%

> **一句话：** 对同一个 Phi-4-mini 系列，文章报告的 BNB 4-bit GPU 显存是 2.86 GB，未量化时是 7.27 GB。

### 图上是什么

- 本步对照文章报告的两个运行时 GPU 显存数值，分别来自 `Phi-4-mini-instruct` 和它的 BNB 4-bit checkpoint。未量化模型没有使用 4-bit 量化。BNB 是 BitsAndBytes 的缩写，也是这个 checkpoint 对应的量化库。BNB 量化的 linear 权重使用 4 bit，第 10 章第 1 步已经介绍这个单位。这个 checkpoint 没有量化所有权重：`lm_head`、`multi_modal_projector`、`merger` 和 `modality_projection` 都列在跳过模块里。这些 GB 不是 checkpoint 文件大小。
- 两根柱子都从 0 开始，共用 0–8 GB 尺。橙色表示文章报告的 GPU 显存。先出现 `PHI-4-MINI-INSTRUCT` 的 7.27 GB，再出现 `PHI-4-MINI-INSTRUCT-BNB-4BIT` 的 2.86 GB。蓝色只标当前新增的记录。
- 节省卡计算 `7.27−2.86=4.41 GB` 和 `4.41÷7.27≈61%`。它先回答本章开头的成本问题，再进入加载机制。同一尺的说明一直保留，最后只新增一条交棒：「下一步：创建权重槽之前先选择 BNB。」地图列出本章后面要讲的第 6 步跳过层路由。
- 手机保留同一个模型、数值、起点、尺和算式，把六步地图收成一条「下一步／待做」摘要。reduced-motion 不逐相揭示，直接显示完整柱子和节省卡，也不显示 loops 徽标。本步没有出现吞吐、延迟或准确率结论。

### 公式 + 符号表

$$D=M_o-M_b,\qquad p=\frac{D}{M_o}\times100\%,\qquad w(m)=\frac{m}{8}\times W$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $M_o$ | 未量化时报告的 GPU 显存 | 文章表格中的 7.27 GB |
| $M_b$ | BNB 4-bit 报告的 GPU 显存 | 同一张表中的 2.86 GB |
| $D$ | 报告的显存减少量 | $M_o-M_b$ |
| $p$ | 减少量占原值的百分比 | $D/M_o\times100\%$ |
| $m$ | 一根柱子的显存值 | 7.27 或 2.86 GB |
| $w(m)$ | 柱子的绘制宽度 | 两根柱子共用的线性尺 |
| $W$ | 8 GB 对应的宽度 | 桌面 500 SVG 单位，手机 200 |

### 代入图上的数

| 记录 | 算式 | 结果 |
|---|---|---:|
| 显存减少量 | $7.27-2.86$ | 4.41 GB |
| 减少百分比 | $4.41\div7.27\times100\%$ | 60.66%，图上写约 61% |
| 未量化桌面柱宽 | $7.27\div8\times500$ | 454.375 SVG 单位 |
| BNB 桌面柱宽 | $2.86\div8\times500$ | 178.75 SVG 单位 |
| 未量化手机柱宽 | $7.27\div8\times200$ | 181.75 SVG 单位 |
| BNB 手机柱宽 | $2.86\div8\times200$ | 71.5 SVG 单位 |

两个宽度使用同一个公式，小柱子没有另换一把尺。61% 是 60.66% 的取整，精确输入和减法仍留在图上。

### 出处与边界

- `Awesome/sglang/quantization/unsloth.md:67-76` 给出两个模型名和报告的 GPU 显存值。`unsloth.md:82-89` 讨论显存、吞吐和准确率对照，本步只取显存单元格。
- 固定实现 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` 的 `python/sglang/srt/layers/quantization/bitsandbytes.py:39-174` 定义 `BitsAndBytesConfig` 和 4-bit 配置字段。`bitsandbytes.py:192-263` 定义后续步骤要讲的 linear method 和权重槽分配。
- `unsloth/Phi-4-mini-instruct-bnb-4bit@cece1fd36f04ff79f55ec861f206ca4e16acea6e` 的 `config.json` 在 `quantization_config` 中选择 BNB 4-bit，并把 `lm_head`、`multi_modal_projector`、`merger` 和 `modality_projection` 列入 `llm_int8_skip_modules`。图上只把 BNB 量化的 linear 权重标为 4 bit，不把它扩成整个 checkpoint 的精度。

文章没有给这些表格单元提供重复样本。本步把它们当作历史来源算例，不当作本地测量或其他部署的保证。

**不在本步深入展开：**配置选择、打包槽、量化元数据、反量化、shard offset、matmul、跳过层、吞吐、延迟、准确率和其他量化方法。本例没有运行模型、checkpoint、kernel 或 GPU。

### 接下来

第 2 步在创建权重槽之前选择 BitsAndBytes 配置。它展示 checkpoint 怎样选择配置类、普通 linear 层怎样得到方法，以及这个 checkpoint 为什么走 4-bit 分配分支。

## 第 2 步 · 配置选择 BNB 和 4-bit 权重槽分支

> **一句话：** checkpoint 选择 BitsAndBytes，`load_in_8bit=false` 让随后的权重槽分配走 4-bit 分支。

### 图上是什么

- config 是 checkpoint 保存的加载选择。输入卡读取 `config.json` 里的 `quantization_config`：`quant_method="bitsandbytes"`、`load_in_4bit=true`、`load_in_8bit=false`。启动时没有设置 `--quantization`，所以方法名来自 checkpoint。
- 注册表把 `bitsandbytes` 这个名字对应到 `BitsAndBytesConfig`。随后 `from_config` 保留两个加载标记。先选择 config 类，再为各层选择方法。
- `LinearBase` 是计算「输入 × 权重」的层。图里这层是普通层，它的 prefix 不匹配第 1 步的跳过名单。`get_quant_method(layer, prefix)` 返回 `BitsAndBytesLinearMethod`，并传入同一份 config。这层的方法路由和前面的 config 类选择是两个动作。
- 末尾卡跟随这个方法到 `create_weights`。实现选择分配分支时检查 `load_in_8bit`，不是 `load_in_4bit`。false 走 `else`，选择 4-bit 槽。这个槽仍是空的，还没有装入 checkpoint 数值。
- 蓝色只标正在新增的记录。末相保留从 checkpoint 字段到方法、再到下一分配分支的完整链。手机用较短标签，并把六步地图收成一条「下一步／待做」摘要；加载记录不变。reduced-motion 直接显示完整末相，不显示 loops 徽标。

### 公式 + 符号表

$$q=\texttt{bitsandbytes}\ \Rightarrow\ Q(q)=\texttt{BitsAndBytesConfig}$$

$$R(\ell,p)=\texttt{BitsAndBytesLinearMethod}\qquad(\ell=\texttt{LinearBase},\ p\notin S)$$

$$B(b)=\begin{cases}\texttt{8-bit 分配分支},&b=\texttt{true}\\\texttt{4-bit 分配分支},&b=\texttt{false}\end{cases}$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $q$ | checkpoint 的 `quant_method` | 输入卡的 `quantization_config` |
| $Q(q)$ | 由 $q$ 找到的 config 类 | `get_quantization_config` |
| $\ell$ | 层的运行时类型 | 普通 `LinearBase` 卡 |
| $p$ | 层在 state-dict 里的 prefix | `get_quant_method(layer, prefix)` |
| $S$ | 跳过模块的名称集合 | 第 1 步的 `llm_int8_skip_modules` |
| $R(\ell,p)$ | 为这层返回的方法 | `BitsAndBytesConfig.get_quant_method` |
| $b$ | `load_in_8bit` | 这个 checkpoint 中为 false |
| $B(b)$ | `create_weights` 选择的分配分支 | `BitsAndBytesLinearMethod.create_weights` |

### 代入图上的数

| 输入记录 | 代入 | 结果 |
|---|---|---|
| 方法名 | $q=\texttt{bitsandbytes}$ | `BitsAndBytesConfig` |
| checkpoint 加载标记 | `load_in_4bit=true`、`load_in_8bit=false` | `from_config` 后仍是这两个值 |
| 图里的层 | $\ell=\texttt{LinearBase}$，$p\notin S$ | `BitsAndBytesLinearMethod` |
| 下一次分配 | $b=\texttt{false}$ | `else` 分支：空的 4-bit 槽 |

`load_in_4bit=true` 描述这个 checkpoint，但图里的 `create_weights` 分支只检查 `load_in_8bit`。分开这两个事实，才不会编造实现里没有的判断条件。

### 出处与边界

- `unsloth/Phi-4-mini-instruct-bnb-4bit@cece1fd36f04ff79f55ec861f206ca4e16acea6e` 的 `config.json:32-50` 给出三个 checkpoint 字段和跳过名单。启动例遵循 zero-to-sglang 第 3 部分第 2 章 §5.2：预量化 checkpoint 自己提供方法，不另加 `--quantization`。
- 固定实现 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` 的 `python/sglang/srt/configs/model_config.py:2544-2564,2590-2593` 在没有显式 quantization 参数覆盖时读取声明的方法。`layers/quantization/__init__.py:67-83,172-199` 把 `bitsandbytes` 对应到 `BitsAndBytesConfig`。`model_loader/weight_utils.py:481-499` 调用 `from_config`。
- `layers/quantization/bitsandbytes.py:108-154` 解析 BNB 字段。`bitsandbytes.py:156-167` 为普通、未跳过的 `LinearBase` 返回 `BitsAndBytesLinearMethod`。`layers/linear.py:245-279` 在具体层分配权重前调用这个逐层路由。
- `bitsandbytes.py:205-270` 定义槽位创建；`:263-266` 检查 `load_in_8bit`，所以这个 checkpoint 走 4-bit 的 `else` 分支。该分支只创建存储。

**不在本步深入展开：**NF4、double quant、BF16 计算、打包槽形状、checkpoint 权重加载、量化元数据、shard offset、matmul、跳过名称匹配、`FusedMoE`、其他层类型、显式 CLI 覆盖、加载器支持检查、tensor parallelism、吞吐、延迟和准确率。选中方法不代表软件包、模型或 GPU 一定能完成加载。本例没有运行模型、checkpoint、kernel 或 GPU。

### 接下来

第 3 步打开空的 4-bit 分配分支，展示 `params_dtype` 怎样决定 uint8 空槽的大小。一个构造的 8 × 8 BF16 层会得到 32 个空 uint8 字节，本步不装入 checkpoint 数值。

## 第 3 步 · BF16 算出 32 个空 uint8 字节

> **一句话：** 构造的 8 × 8 BF16 层在 4-bit 分支里把 64 个逻辑权重位置除以 2，注册一个 `[32,1]` 的空 uint8 槽。

### 图上是什么

- 开头卡接着第 2 步的 `load_in_8bit=false`，进入 `create_qweight_for_4bit()`。这层是构造的单分片 `down_proj` 教学例：`input_size_per_partition=8`、`sum(output_partition_sizes)=8`、`params_dtype=torch.bfloat16`。8 × 8 不是 Phi-4-mini 的尺寸。BF16 与固定 checkpoint 的 `torch_dtype` 相同，小形状只用来手算。
- `params_dtype` 是模型的参数类型。BF16 有 16 bit。uint8 格是一个无符号 8-bit 格，占一个字节。这两个名字都不表示空槽里已经装着 16-bit 数值。比例卡计算 `quant_ratio = 16÷8 = 2`，并把它叫作这次 BF16 分配的除数。`pack_factor` 保存同一个除数。
- 位置卡计算 `total_size = input_size_per_partition × sum(output_partition_sizes) = 8×8 = 64`。这里数的是逻辑权重位置，不是已经装入的数值，也不是字节。对齐检查计算 `64 % 2 = 0`，除法没有剩余，不用编造补格就能分配。
- 末尾卡创建 `qweight = torch.empty(64÷2, 1, dtype=torch.uint8)`，形状是 `[32,1]`，共 32 个空字节。图上写出 `pack_factor=quant_ratio=2`，再把 `qweight` 注册为 `layer.weight`，让这层能用这个名字找到参数。这里的「空」是已分配但未初始化，不是填零。checkpoint 数值还没有装入。下一步需要量化元数据，才能解释存进来的字节并还原数值。
- 蓝色只标正在新增的记录。末相保留 4-bit 分支、比例、逻辑数量、整除、空槽和注册结果。手机同时保留 `64 % 2 = 0` 和 `64 ÷ 2 = 32`，把比例说明缩成「= 空槽的除数」和「`pack_factor` 保存除数」，用箭头表示注册后的名字，并保留 `pack_factor=quant_ratio=2`。reduced-motion 直接显示完整链，不显示 loops 徽标。

### 公式 + 符号表

$$r=\frac{\operatorname{bits}(d)}{\operatorname{bits}(\texttt{uint8})}$$

$$N=I\times\sum_j O_j,\qquad N\bmod r=0$$

$$q=\operatorname{empty}\left(\frac{N}{r},1,\texttt{uint8}\right),\qquad \operatorname{bytes}(q)=\frac{N}{r}$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $d$ | `params_dtype`，模型的参数类型 | 构造输入中的 BF16；checkpoint 也声明 `torch_dtype="bfloat16"` |
| $r$ | `quant_ratio`，随后保存为 `pack_factor` | `calculate_quant_ratio(params_dtype)` |
| $I$ | `input_size_per_partition` | 构造层中的 8 |
| $O_j$ | `output_partition_sizes` 的一项 | 本例只有一项 8 |
| $N$ | `total_size`，逻辑权重位置数 | $I\times\sum_jO_j$ |
| $q$ | 空的 `qweight` 参数 | `torch.empty(N/r, 1, dtype=torch.uint8)` |

每个 uint8 格占一个字节，所以格数就是字节数。比例来自固定实现；本步不把它换成适用于所有 `params_dtype` 的通用结论。

### 代入图上的数

| 记录 | 代入 | 结果 |
|---|---|---|
| 打包比例 | $16\div8$ | $r=2$ |
| 逻辑位置 | $8\times8$ | $N=64$ |
| 对齐检查 | $64\bmod2$ | 剩余 0 |
| 空槽行数 | $64\div2$ | 32 |
| 空槽存储 | $32\times1$ 个 uint8 格 × 1 字节 | 32 字节 |
| 注册参数 | `pack_factor=quant_ratio=2` | `qweight → layer.weight`，仍为空 |

### 出处与边界

- 固定实现 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` 的 `python/sglang/srt/layers/quantization/bitsandbytes.py:183-189` 定义 `calculate_quant_ratio`：浮点类型读取 `torch.finfo(dtype).bits`，再除以 `torch.iinfo(torch.uint8).bits`。
- `bitsandbytes.py:226-251` 计算 `total_size`，拒绝非零余数，用 `dtype=torch.uint8` 分配 `[total_size//quant_ratio,1]`，并设置 `pack_factor`。`bitsandbytes.py:263-270` 选择这个 4-bit 分支并注册 `layer.weight`。只在实现里、没有画在台上：同一次分配还设置 `use_bitsandbytes_4bit=true`。
- `layers/linear.py:245-279` 把 `params_dtype` 写为参数的数据类型，并传给选中的方法。固定 checkpoint 顶层的 `torch_dtype` 是 `bfloat16`；本步只是把构造层固定为同一种类型，不展开模型构造时的所有 dtype 选项。
- 8 × 8 形状和 64 个位置是构造例，不是 Phi-4-mini 的尺寸或显存测量。32 字节只描述这个例子的空 `qweight`，不等于第 1 步的 2.86 GB 运行时总量。

**不在本步深入展开：**NF4、double quant、真实 checkpoint 字节、量化元数据、反量化、shard offset、matmul、跳过层路由、含多个输出尺寸的融合层、其他 `params_dtype`、tensor parallelism、吞吐、延迟和准确率。本例没有运行模型、checkpoint、kernel 或 GPU。

### 接下来

第 4 步读取与打包 checkpoint 权重关联的量化元数据。加载器先重建 `QuantState`，把打包的 `.weight` 装入第 3 步的空槽，再挂好状态。随后的计算再用它还原整块的乘数和两个选中的权重。

## 第 4 步 · 元数据还原乘数 2 和两个选中的权重

> **一句话：**构造的元数据先还原整块的乘数 2，再把 NF4 码 0 和 15 还原成选中的权重 −2 和 +2。

### 图上是什么

- 这个构造例接着第 3 步的单个 `down_proj` 分片：`QuantState.shape=[8,8]`，所以逻辑张量有 64 个位置，打包的 uint8 `qweight` 形状是 `[32,1]`。图上只选 64 个逻辑码中的 0 和 15 两个，其余 62 个码和完整输出张量都不画。
- 六条 checkpoint 记录共用 `down_proj` 前缀：`.weight`、`.weight.absmax`、`.weight.quant_map`、`.weight.nested_absmax`、`.weight.nested_quant_map` 和 `.weight.quant_state.bitsandbytes__nf4`。它们是 checkpoint 权重文件里的张量条目，不一定是六个独立文件。所有存储值都是为反序列化演算构造的输入，不是量化器输出，也不是 Phi-4-mini 的数值。
- `.weight.absmax=[127]` 存的是整块共用乘数的码，不是浮点乘数 127。`.weight.quant_map` 是 NF4 查值表，也就是一张 16 行的 4-bit 表：码 0 对应 −1，码 15 对应 +1。`.weight.nested_quant_map[127]=0` 是第二次查值，`.weight.nested_absmax=[1]` 是这张表的乘数，`nested_offset=2` 随后再加上。序列化的 NF4 标记给出 `quant_type="nf4"`、`dtype="bfloat16"`、`nested_dtype="float32"`、`shape=[8,8]`、`blocksize=64` 和外层码组大小 `nested_blocksize=256`。
- 顺序不能倒。`QuantState.from_dict` 只读取五条元数据记录，不包括 `.weight`。接着，`model.load_weights` 把打包的 `.weight` 装入第 3 步的空 `qweight`。然后加载器才把按分片编号的字典 `{0: QuantState}` 挂到 `qweight.bnb_quant_state`。随后的反量化计算从字典里读取 `quant_states[0]`：先还原乘数 `0×1+2=2`，再查两个 NF4 值，算出 `−1×2=−2` 和 `+1×2=+2`。反量化是用码和元数据重建近似的浮点权重。加载器装入或挂载时不做这次还原。
- 蓝色只标正在新增的记录。手机缩短共用前缀和部分字段名，把三个加载事件压成两行，并把 NF4 查值与乘式合到一行；六条记录、三个加载事件、必需的 dtype 字段、乘数算式、16 行 NF4 表、两个乘式和下一步使用方都保留。reduced-motion 直接显示完整链，不显示 loops 徽标。末尾保留打包权重和 `{0: QuantState}`。第 5 步为 `apply_bnb_4bit` 推出需要的 `bnb_shard_offsets`，由它切分打包权重，再调用 `matmul_4bit`；本步没有运行完整张量反量化或 matmul。

### 公式 + 符号表

$$S=\operatorname{QuantState.from\_dict}(M)$$

$$s=M_{\mathrm{nested\_quant\_map}}[a]\times n+o$$

$$\widehat{w}_c=M_{\mathrm{quant\_map}}[c]\times s$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $M$ | 五条序列化元数据记录，包括打包的 `quant_state.bitsandbytes__nf4`，不包括 `.weight` | 本步构造的存储字段和序列化标记 |
| $S$ | 解开的 `QuantState`，随后作为第 0 项放进 `qweight.bnb_quant_state = {0: QuantState}` | 加载器的 `QuantState.from_dict` |
| $a$ | 存下来的外层乘数码 | `.weight.absmax=[127]` |
| $n$ | 嵌套乘数的倍率 | `.weight.nested_absmax=[1]` |
| $o$ | 读取嵌套码后加上的偏移 | 序列化 NF4 状态中的 `nested_offset=2` |
| $s$ | 这个 64 值块还原出的浮点乘数 | $M_{\mathrm{nested\_quant\_map}}[a]\times n+o$ |
| $c$ | 一个选中的逻辑 NF4 码 | 本例的 0 或 15 |
| $\widehat{w}_c$ | 从码 $c$ 还原的近似浮点权重 | NF4 查值表的结果 × $s$ |

`nested_blocksize=256` 描述外层乘数码怎样分组，不会给这次单码代入再增加一个因子。`blocksize=64` 与构造张量的 64 个逻辑位置一致。

### 代入图上的数

| 记录 | 代入 | 结果 |
|---|---|---:|
| 逻辑位置 | $8\times8$ | 64 |
| 打包 uint8 格 | 第 3 步：$64\div2$ | 32，形状 `[32,1]` |
| 嵌套查值表 | $M_{\mathrm{nested\_quant\_map}}[127]$ | 0 |
| 还原的块乘数 | $0\times1+2$ | 2 |
| NF4 查值，码 0 | $M_{\mathrm{quant\_map}}[0]$ | −1 |
| NF4 查值，码 15 | $M_{\mathrm{quant\_map}}[15]$ | +1 |
| 码 0 对应的选中权重 | $-1\times2$ | −2 |
| 码 15 对应的选中权重 | $+1\times2$ | +2 |

两个乘式只还原选中的值，不展示其余 62 个输出、完整反量化张量或 matmul 结果。

### 出处与边界

- `Awesome/sglang/quantization/unsloth.md:30-57` 介绍六种后缀，并说明元数据用于重建数值。固定实现给出本步采用的更准确含义：它们是 checkpoint 张量条目；double quant 会把外层乘数也存成码；`nested_quant_map` 是第二层查值表，不是块到乘数的索引；NF4 状态还带有形状和块信息。
- 固定实现 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` 的 `model_loader/loader.py:2749-3218` 定义 `BitsAndBytesModelLoader`。`loader.py:2972-3014` 收集 4-bit 元数据并重建 `QuantState`；`:3121-3125` 装入打包的 `.weight`；`:3139-3178` 把状态放在数值分片索引 0 上，再在这个生产者之后挂好字典。本例只有一个分片。`:3109-3115` 会拒绝预量化的 tensor parallel，这里不展开。
- 在 `bitsandbytes-foundation/bitsandbytes@4bca84499ad194d6c37e77dfcf99201b81dc6981` 中，`functional.py:607-655` 把 checkpoint 字段映射进 `QuantState`，`:634-654` 把 `nested_offset` 映射为外层 `offset`。`functional.py:1116-1137` 先反量化外层 absmax 码并加上这个偏移，再还原 4-bit 权重。
- `functional.py:349-401` 构造排序后的动态 8-bit 查值表，索引 127 是 0。`functional.py:885-901,944-947` 定义 NF4 的端点：码 0 是 −1，码 15 是 +1。`csrc/kernels.cu:116-167` 也给出使用方的这两个结果。
- 这些字段是为精确手算构造的反序列化输入，不是 `quantize_4bit` 的输出；本例不展示量化器怎样生成它们。固定 checkpoint 声明 `bnb_4bit_quant_type="nf4"` 和 `bnb_4bit_use_double_quant=true`，意思是整块的乘数自己也使用一份查值表。

**不在本步深入展开：**shard offset 推导、打包 nibble 布局、其余 62 个码、完整张量反量化、`matmul_4bit`、GEMV 适用条件、融合或堆叠分片、在线量化、MoE 反量化、吞吐、延迟和准确率。本例没有运行模型、checkpoint、量化器、kernel 或 GPU。

### 接下来

第 5 步从 `QuantState.shape` 和 `pack_factor` 推出 `bnb_shard_offsets`，再跟随打包切片及其状态进入 `matmul_4bit`，由它用还原的权重乘输入。这条使用方路径在 `layers/quantization/bitsandbytes.py:363-419`。

## 第 5 步 · offset 找到分片，一次构造矩阵乘法得到 2

> **一句话：**加载器的 offset 选出 32 个打包行，执行路径选出八列输出，构造的 BF16 输入得到 2 和七个 0。

### 图上是什么

- 本步接着第 4 步的单个 `down_proj` 分片：`QuantState.shape=[8,8]`、`pack_factor=2`、打包 uint8 `qweight` 的形状是 `[32,1]`，`qweight.bnb_quant_state={0: QuantState}`。offset 是数组里标记切片起止的位置数。加载器计算 `8×8÷2=32` 个打包 uint8 行，构造 `bnb_shard_offsets=[0,32]`。这些数字数的是打包行，不是逻辑输出列。
- 图上展示 `apply_bnb_4bit` 选出 `qweight[0:32]`，把 `[32,1]` 的打包切片转置成 `[1,32]`，连同 `quant_states[0]` 交给 `matmul_4bit`。BF16 输出工作区是 `[1,8]`。另一个方向，`QuantState.shape[0]=8` 决定输出宽度。结果写入 `out[:,0:8]`，`current_index` 从 0 前进到 8。图上的 `0:8` 是输出列范围，不是另一份存下来的 offset 张量。
- 构造输入是 `x=[1,2,0,0,0,0,0,0]`，已经是 BF16，形状为 `[1,8]`，没有 bias。图上用两个直白动作说明 `matmul_4bit`：先还原逻辑权重，再乘输入。下面的出处说明这个构造宽度对应的实际通用路径。本步不声称每次 4-bit 调用都会生成完整权重张量。
- 第 4 步只演算了两个选中的值。本步为了算出完整输出，新增一组构造位置：码 0 放在 `W[0,0]`，码 15 放在 `W[0,1]`，其余 62 个位置都放码 7。NF4 码 7 对应 0。沿用整块的乘数 2，第 0 行变成 `[-2,2,0,0,0,0,0,0]`，其他行全是 0。于是 `y0=1×(−2)+2×2=2`，其余七个输出都是 0。结果 `[2,0,0,0,0,0,0,0]` 以 BF16 写入 `out[:,0:8]`。
- 蓝色只标正在新增的记录。手机保留两种切片位置、挂好的状态字典、`matmul_4bit`、先还原再相乘的顺序、全部构造输入、乘式和输出，用省略号收起连续的 0。reduced-motion 直接显示完整链，不显示 loops 徽标。末尾交给第 6 步的 `llm_int8_skip_modules`。这些数值是构造的源码级演算，不是模型、checkpoint、量化器、kernel 或 GPU 的输出。

### 公式 + 符号表

对分片 $i$，加载器和执行循环使用两套独立的位置：

$$n_i=\frac{\prod(S_i)}{r},\qquad b_0=0,\qquad b_{i+1}=b_i+n_i$$

$$O_i=S_i[0],\qquad c_0=0,\qquad c_{i+1}=c_i+O_i$$

$$\operatorname{dequantize\_4bit}(B)=W^{T},\qquad y=\operatorname{linear}\left(x,\operatorname{dequantize\_4bit}(B)^{T}\right)=xW^{T}$$

$$y_j=\sum_k x_kW_{j,k}$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $S_i$ | 分片 $i$ 的 `QuantState.shape` | 第 4 步的 `[8,8]`；本步只有 $i=0$ |
| $r$ | `pack_factor` | 第 3 步的 BF16 对 uint8 比例 2 |
| $n_i$ | 分片 $i$ 占用的打包 uint8 行数 | $\prod(S_i)/r$ |
| $b_i$ | 打包行位置里的 `bnb_shard_offsets` 边界 | 加载器写出的 0 和累计和 |
| $O_i$ | 分片 $i$ 提供的逻辑输出宽度 | $S_i[0]$，这里是 8 |
| $c_i$ | 执行循环里 `current_index` 的教学记号，数输出列 | 从 0 开始累加前面的输出宽度；不是存下来的 checkpoint 张量 |
| $B$ | 交给 `matmul_4bit` 的单行打包 uint8 输入 | 第 4 步的 `[32,1]` 分片经过 SGLang 的 `.t()`，变成 `[1,32]` |
| $x$ | 构造的 BF16 输入行 | 图上的 `[1,2,0,0,0,0,0,0]` |
| $W$ | 原始方向下的逻辑 BF16 权重矩阵 | 构造的 NF4 码和第 4 步的乘数 |
| $y$ | 构造的输出行 | $xW^T$，再写入 `out[:,0:8]` |

三种方向要分开。SGLang 的打包 `.t()` 产生单行 $B$。因为 $B$ 只有一行，`dequantize_4bit(B)` 返回 $W^T$。`MatMul4Bit` 在调用 `F.linear` 前再做一次 `.t()`，所以第二个参数是 $W$。`F.linear(x,W)` 计算的是 $xW^T$。

### 代入图上的数

| 记录 | 代入 | 结果 |
|---|---|---:|
| 打包行数 | $8\times8\div2$ | 32 |
| 打包行 offset | $b_0=0$，$b_1=0+32$ | `bnb_shard_offsets=[0,32]` |
| 交给 `matmul_4bit` 的打包切片 | `[32,1]` 再做 `.t()` | uint8 `[1,32]` |
| 输出切片 | $O_0=8$，$c_0=0$，$c_1=0+8$ | `out[:,0:8]`，`current_index: 0→8` |
| 构造的第 0 行 | 码 0、15，接着六个码 7；乘数 2 | `[-2,2,0,0,0,0,0,0]` |
| 第一个输出 | $1\times(-2)+2\times2$ | 2 |
| 完整输出 | 第一个乘式和七个全零行 | BF16 `[2,0,0,0,0,0,0,0]` |

只有第 0 行权重有非零值，所以其余七个输出在这个构造输入下都是 0。本例不加 bias。

### 出处与边界

- 固定实现 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` 的 `python/sglang/srt/model_loader/loader.py:3174-3191` 用 `math.prod(quant_state.shape)//pack_ratio` 计算每个分片的打包行数，在前面加 0，再累计成 `bnb_shard_offsets`。这个单分片例子只代入这条规则，不另起融合层例子。
- `layers/quantization/bitsandbytes.py:272-281` 选择 4-bit 执行方法。`:363-395` 把激活转成 BF16，分配 BF16 输出，调用 `apply_bnb_4bit`，需要时还原输入 dtype，最后再处理可选 bias。`:398-419` 用 `bnb_shard_offsets` 切打包行，转置每个打包切片，调用 `matmul_4bit`，再把各分片结果写进 `current_index` 跟踪的输出列。
- 在 `bitsandbytes-foundation/bitsandbytes@4bca84499ad194d6c37e77dfcf99201b81dc6981` 中，`autograd/_functions.py:301-333,372-393` 让这个 8 宽、没有按 64 对齐的例子走 `MatMul4Bit`。该路径调用 `dequantize_4bit`，再调用 `torch.nn.functional.linear`。`functional.py:885-901` 给出 NF4 码 7 对应的 0 和第 4 步的两个端点。`functional.py:1071-1141` 按状态中的 dtype 重建逻辑权重。
- 码的位置、输入和输出都是为了精确手算构造的例子，不是 Phi-4-mini 的数值，也不是实际 kernel 的测量结果。一个分片足以展示两套位置，但不展示融合的 gate/up 分量。

**不在本步深入展开：**融合多分片例、打包 nibble 布局、GEMV 执行、MoE 反量化、超过二维的输入、非 BF16 激活的类型转换、bias 加法、tensor parallelism、跳过层路由、吞吐、延迟和准确率。固定加载器会拒绝预量化 BNB 的 tensor parallelism，不能把它和这里的融合分量 offset 混为一谈。本例没有运行模型、checkpoint、量化器、kernel 或 GPU。

### 接下来

第 6 步跟随 `llm_int8_skip_modules` 进入 `is_layer_skipped_bnb`。按点分开的完整名称匹配和前缀匹配会让指定层选择 `UnquantizedLinearMethod`，普通层继续走第 2–5 步的 BNB 路径。

## 第 6 步 · 跳过名称选择未量化的 BF16 层

> **一句话：**完全匹配的跳过名称选择 `UnquantizedLinearMethod`，把普通 BF16 参数注册为 `layer.weight`。

### 图上是什么

- checkpoint 在 `llm_int8_skip_modules` 里给出四个名称：`lm_head`、`multi_modal_projector`、`merger` 和 `modality_projection`。名称段是点之间的文字，累计 prefix 是从左边逐段拼接。OR 接受任一完全匹配，不匹配子串。`UnquantizedLinearMethod` 是普通精度方法。
- 两个反例继续走 BNB。第 2 步的 `model.layers.0.mlp.down_proj` 不匹配任何名单名称段或 prefix。新构造的近似名称 `model.lm_head_extra` 也没有完全匹配，因为 `lm_head_extra` 不是 `lm_head`。
- `lm_head` 同时匹配完整名称段和只有一段的 prefix `lm_head`。`model.merger` 只匹配名称段 `merger`；累计 prefix `model` 和 `model.merger` 都不在名单里，但 OR 仍然让它跳过量化。另外两个名单名称也匹配各自的层。因此，名单中的层都选择 `UnquantizedLinearMethod`，普通 `LinearBase` 层继续使用 `BitsAndBytesLinearMethod`。
- 新构造的跳过层 `lm_head` 只沿用 8 × 8 的小教学形状。它的 BF16 参数形状为 `[8,8]`，64 个数占 `64×2 B=128 B`。第 3 步构造的 `down_proj` 把同样多的逻辑位置装进 uint8 `[32,1]`，共 32 B。跳过参数注册为 `layer.weight`，由这层在随后的前向中读取。它们是不同的构造层和两笔小槽账，不是 Phi-4-mini 的尺寸，也不是整模型的显存账。本步不选择 apply 后端。
- 蓝色只标正在新增的记录。手机缩短 prefix，并合并负向路由；近似名称标为构造，两个构造层 `lm_head` 和此前的 `down_proj` 都保留身份和「仅构造槽」边界。四个跳过名称、两种匹配规则、`UnquantizedLinearMethod = 普通精度` 的白话、注册为 `layer.weight`、随后前向的使用方和 BF16 分配对照都保留。reduced-motion 直接显示完整路由，不显示 loops 徽标。末相之前，地图把第 6 步标为当前；只有末相才标记本章完成。

### 公式 + 符号表

对一个 `LinearBase` 的 prefix $p$ 和跳过集合 $S$：

$$C(p)=\operatorname{split}(p,\texttt{"."}),\qquad P(p)=\left\{\operatorname{join}(C(p)_{1..i},\texttt{"."})\mid 1\le i\le |C(p)|\right\}$$

$$\operatorname{skip}(p,S)=\left(S\cap C(p)\ne\varnothing\right)\lor\left(S\cap P(p)\ne\varnothing\right)$$

$$M(p)=\begin{cases}\texttt{UnquantizedLinearMethod},&\operatorname{skip}(p,S)\\\texttt{BitsAndBytesLinearMethod},&\text{否则}\end{cases}$$

$$W=\operatorname{empty}(O,I,\texttt{params\_dtype}),\qquad \operatorname{bytes}(W)=O\times I\times2\quad(\texttt{BF16})$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $p$ | 一个 `LinearBase` 的 prefix | 路由卡；近似名称是构造的 |
| $S$ | `llm_int8_skip_modules` | 固定 checkpoint 中的四个名称 |
| $C(p)$ | $p$ 按点分开的名称段 | `prefix.split(".")` |
| $P(p)$ | $p$ 的所有累计 prefix | 逐段拼接一个、两个或更多前导名称段 |
| $M(p)$ | 为这个 linear 层选择的方法 | `BitsAndBytesConfig.get_quant_method` |
| $O,I$ | 构造跳过层的输出和输入尺寸 | 新例中都是 8 |
| $W$ | 分配并注册为 `layer.weight` 的 BF16 参数 | 图上的 `[8,8]`；这层在随后的前向中读取它 |

### 代入图上的数

| 输入 | 名称段和 prefix 的结果 | 选择的方法或尺寸 |
|---|---|---|
| `model.layers.0.mlp.down_proj` | 没有名单匹配 | `BitsAndBytesLinearMethod` |
| `model.lm_head_extra` | `lm_head_extra` 不是 `lm_head`，不匹配 | `BitsAndBytesLinearMethod` |
| `lm_head` | 名称段 `lm_head`；prefix `lm_head` | `UnquantizedLinearMethod` |
| `model.merger` | 名称段 `merger`；累计 prefix 没有名单匹配 | `UnquantizedLinearMethod` |
| 构造 BF16 槽 | $8\times8\times2$ B | 128 B，形状 `[8,8]` |
| 第 3 步的 BNB 对照 | $64\div2$ 个 uint8 格 × 1 B | 32 B，形状 `[32,1]` |

字节对照只覆盖这两个构造槽，不替代第 1 步文章报告的整模型显存比较。

### 出处与边界

- `unsloth/Phi-4-mini-instruct-bnb-4bit@cece1fd36f04ff79f55ec861f206ca4e16acea6e` 的 `config.json` 在 `quantization_config.llm_int8_skip_modules` 中给出四个名称。
- 固定实现 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` 的 `python/sglang/srt/layers/quantization/bitsandbytes.py:156-184` 为匹配的 `LinearBase` 选择 `UnquantizedLinearMethod`。它分别计算完整名称段匹配和累计 prefix 匹配，再对两个结果取 OR。
- `layers/quantization/unquant.py:1048-1071` 用 `params_dtype` 分配普通的 `[sum(output_partition_sizes),input_size_per_partition]` 参数，并注册为 `layer.weight`。本步停在注册，不声称部署会选择哪个 apply 后端。
- 近似名称、8 × 8 的 `lm_head`、字节数和路由动画都是教学构造。本例没有运行模型、checkpoint、kernel 或 GPU。

**不在本步深入展开：**向跳过参数装入数值、优化的未量化 kernel、embedding、`FusedMoE`、非 linear 层、其他 checkpoint 的跳过名单、吞吐、延迟、准确率和新的整模型显存估算。

### 接下来

本章到此收束。六步已经连接报告的显存成本、BNB 配置、打包分配、元数据、4-bit 执行和跳过的未量化层。
