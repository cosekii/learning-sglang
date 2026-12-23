## 第 1 步 · 报告的显存少了 61%

> **一句话：** 对同一个 Phi-4-mini 系列，文章报告的 BNB 4-bit GPU 显存是 2.86 GB，未量化时是 7.27 GB。

### 图上是什么

- 本步对照文章报告的两个运行时 GPU 显存数值，分别来自 `Phi-4-mini-instruct` 和它的 BNB 4-bit checkpoint。未量化模型没有使用 4-bit 量化。BNB 是 BitsAndBytes 的缩写，也是这个 checkpoint 对应的量化库。BNB 量化的 linear 权重使用 4 bit，第 10 章第 1 步已经介绍这个单位。这个 checkpoint 没有量化所有权重：`lm_head`、`multi_modal_projector`、`merger` 和 `modality_projection` 都列在跳过模块里。这些 GB 不是 checkpoint 文件大小。
- 两根柱子都从 0 开始，共用 0–8 GB 尺。橙色表示文章报告的 GPU 显存。先出现 `PHI-4-MINI-INSTRUCT` 的 7.27 GB，再出现 `PHI-4-MINI-INSTRUCT-BNB-4BIT` 的 2.86 GB。蓝色只标当前新增的记录。
- 节省卡计算 `7.27−2.86=4.41 GB` 和 `4.41÷7.27≈61%`。它先回答本章开头的成本问题，再进入加载机制。同一尺的说明一直保留，最后只新增一条交棒：「下一步：创建权重槽之前先选择 BNB。」地图把第 4–6 步标为待做。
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
- 顺序不能倒。`QuantState.from_dict` 只读取五条元数据记录，不包括 `.weight`。接着，`model.load_weights` 把打包的 `.weight` 装入第 3 步的空 `qweight`。然后加载器才把解开的 `QuantState` 挂到 `qweight.bnb_quant_state`。随后的反量化计算再读取这份状态：先还原乘数 `0×1+2=2`，再查两个 NF4 值，算出 `−1×2=−2` 和 `+1×2=+2`。反量化是用码和元数据重建近似的浮点权重。加载器装入或挂载时不做这次还原。
- 蓝色只标正在新增的记录。手机缩短共用前缀和部分字段名，把三个加载事件压成两行，并把 NF4 查值与乘式合到一行；六条记录、三个加载事件、必需的 dtype 字段、乘数算式、16 行 NF4 表、两个乘式和下一步使用方都保留。reduced-motion 直接显示完整链，不显示 loops 徽标。末尾说明 `matmul_4bit` 用还原的权重乘输入，并把 shard offset 留给第 5 步；本步没有运行完整张量反量化或 matmul。

### 公式 + 符号表

$$S=\operatorname{QuantState.from\_dict}(M)$$

$$s=M_{\mathrm{nested\_quant\_map}}[a]\times n+o$$

$$\widehat{w}_c=M_{\mathrm{quant\_map}}[c]\times s$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $M$ | 五条序列化元数据记录，包括打包的 `quant_state.bitsandbytes__nf4`，不包括 `.weight` | 本步构造的存储字段和序列化标记 |
| $S$ | 解开的 `QuantState`，随后挂到 `qweight.bnb_quant_state` | 加载器的 `QuantState.from_dict` |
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
- 固定实现 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` 的 `model_loader/loader.py:2749-3218` 定义 `BitsAndBytesModelLoader`。`loader.py:2972-3014` 收集 4-bit 元数据并重建 `QuantState`；`:3121-3125` 装入打包的 `.weight`；`:3178` 在这个生产者之后挂好状态。本例只有一个分片。`:3109-3115` 会拒绝预量化的 tensor parallel，这里不展开。
- 在 `bitsandbytes-foundation/bitsandbytes@4bca84499ad194d6c37e77dfcf99201b81dc6981` 中，`functional.py:607-655` 把 checkpoint 字段映射进 `QuantState`，`:634-654` 把 `nested_offset` 映射为外层 `offset`。`functional.py:1116-1137` 先反量化外层 absmax 码并加上这个偏移，再还原 4-bit 权重。
- `functional.py:349-401` 构造排序后的动态 8-bit 查值表，索引 127 是 0。`functional.py:885-901,944-947` 定义 NF4 的端点：码 0 是 −1，码 15 是 +1。`csrc/kernels.cu:116-167` 也给出使用方的这两个结果。
- 这些字段是为精确手算构造的反序列化输入，不是 `quantize_4bit` 的输出；本例不展示量化器怎样生成它们。固定 checkpoint 声明 `bnb_4bit_quant_type="nf4"` 和 `bnb_4bit_use_double_quant=true`，意思是整块的乘数自己也使用一份查值表。

**不在本步深入展开：**shard offset 推导、打包 nibble 布局、其余 62 个码、完整张量反量化、`matmul_4bit`、GEMV 适用条件、融合或堆叠分片、在线量化、MoE 反量化、吞吐、延迟和准确率。本例没有运行模型、checkpoint、量化器、kernel 或 GPU。

### 接下来

第 5 步从 `QuantState.shape` 和 `pack_factor` 推出 `bnb_shard_offsets`，再跟随打包切片及其状态进入 `matmul_4bit`，由它用还原的权重乘输入。这条使用方路径在 `layers/quantization/bitsandbytes.py:363-419`。
