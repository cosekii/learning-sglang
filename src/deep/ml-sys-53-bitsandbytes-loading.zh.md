## 第 1 步 · 报告的显存少了 61%

> **一句话：** 对同一个 Phi-4-mini 系列，文章报告的 BNB 4-bit GPU 显存是 2.86 GB，未量化时是 7.27 GB。

### 图上是什么

- 本步对照文章报告的两个运行时 GPU 显存数值，分别来自 `Phi-4-mini-instruct` 和它的 BNB 4-bit checkpoint。未量化模型没有使用 4-bit 量化。BNB 是 BitsAndBytes 的缩写，也是这个 checkpoint 对应的量化库。BNB 量化的 linear 权重使用 4 bit，第 10 章第 1 步已经介绍这个单位。这个 checkpoint 没有量化所有权重：`lm_head`、`multi_modal_projector`、`merger` 和 `modality_projection` 都列在跳过模块里。这些 GB 不是 checkpoint 文件大小。
- 两根柱子都从 0 开始，共用 0–8 GB 尺。橙色表示文章报告的 GPU 显存。先出现 `PHI-4-MINI-INSTRUCT` 的 7.27 GB，再出现 `PHI-4-MINI-INSTRUCT-BNB-4BIT` 的 2.86 GB。蓝色只标当前新增的记录。
- 节省卡计算 `7.27−2.86=4.41 GB` 和 `4.41÷7.27≈61%`。它先回答本章开头的成本问题，再进入加载机制。同一尺的说明一直保留，最后只新增一条交棒：「下一步：创建权重槽之前先选择 BNB。」地图把第 3–6 步标为待做。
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

第 3 步打开空的 4-bit 分配分支，展示 `params_dtype` 怎样决定 uint8 空槽的大小；这里不打包或装入 BF16 数值。它的场景和深入讲解尚未制作，仍在规划中。
