## 第 1 步 · 动态 BNB 的显存位于两种对照之间

> **一句话：** 动态 BNB 报告占用 3.17 GB，并在第 53 章的四个跳过名称之外增加三个 MLP prefix。

### 图上是什么

- 三根橙色柱子对照同一个 Phi-4-mini 系列的运行时 GPU 显存：未量化 checkpoint 为 7.27 GB，BNB 4-bit 为 2.86 GB，动态 BNB 为 3.17 GB。三根柱子都从 0 开始，共用 0–8 GB 尺。橙色表示文章报告的 GPU 显存，蓝色只标当前新增的记录。这些 GB 不是 checkpoint 文件大小。
- 对照卡计算动态版比 BNB 多 `3.17−2.86=0.31 GB`，比未量化少 `7.27−3.17=4.10 GB`，也就是约少 56%。动态 BNB 因此位于第 53 章比较的两种 checkpoint 之间。
- 动态 BNB 表示这个 checkpoint 让指定层保持未量化。未量化层保留普通精度权重，第 53 章第 6 步已经展示过这条规则。MLP 是用矩阵变换每个 token 的模块。动态 checkpoint 的 `llm_int8_skip_modules` 保留原来的四个名称，再加入 `model.layers.1.mlp`、`model.layers.3.mlp` 和 `model.layers.30.mlp`，共七个名称。新增的三个 MLP 保持未量化，其他 linear 层使用 BNB。
- 末尾交棒解释 `gate_up`：gate 和 up 两个矩阵已经存在同一个 checkpoint 张量里。交棒指向第 2 步的打包行 offset 计算，本步不推导这些 offset。
- 手机保留同样的三份显存记录和算式。三个模型名使用缩写，原来的四个跳过名称分成两行完整保留，三个新增 prefix 合写为 `model.layers.{1,3,30}.mlp`。层的身份、七个名称的数量和「其他 linear 层 → BNB」的范围都不变。reduced-motion 直接显示完整记录，不显示 loops 徽标。

### 公式 + 符号表

$$E=M_d-M_b,\qquad S=M_o-M_d,\qquad p=\frac{S}{M_o}\times100\%,\qquad w(m)=\frac{m}{8}\times W$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $M_o$ | 未量化时报告的 GPU 显存 | 文章表格中的 7.27 GB |
| $M_b$ | BNB 4-bit 报告的 GPU 显存 | 同一张表中的 2.86 GB |
| $M_d$ | 动态 BNB 报告的 GPU 显存 | 同一张表中的 3.17 GB |
| $E$ | 动态 BNB 比 BNB 多占的显存 | $M_d-M_b$ |
| $S$ | 动态 BNB 比未量化少占的显存 | $M_o-M_d$ |
| $p$ | 少占部分占原值的百分比 | $S/M_o\times100\%$ |
| $m$ | 一根柱子的显存值 | 7.27、2.86 或 3.17 GB |
| $w(m)$ | 柱子的绘制宽度 | 三根柱子共用的线性尺 |
| $W$ | 8 GB 对应的宽度 | 桌面 320 SVG 单位，手机 200 |

### 代入图上的数

| 记录 | 算式 | 结果 |
|---|---|---:|
| 动态版减 BNB | $3.17-2.86$ | 0.31 GB |
| 未量化减动态版 | $7.27-3.17$ | 4.10 GB |
| 动态版少占比例 | $4.10\div7.27\times100\%$ | 56.40%，图上写约 56% |
| 未量化桌面柱宽 | $7.27\div8\times320$ | 290.8 SVG 单位 |
| BNB 桌面柱宽 | $2.86\div8\times320$ | 114.4 SVG 单位 |
| 动态版桌面柱宽 | $3.17\div8\times320$ | 126.8 SVG 单位 |
| 未量化手机柱宽 | $7.27\div8\times200$ | 181.75 SVG 单位 |
| BNB 手机柱宽 | $2.86\div8\times200$ | 71.5 SVG 单位 |
| 动态版手机柱宽 | $3.17\div8\times200$ | 79.25 SVG 单位 |

跳过名单共有 `4+3=7` 个名称。显存差只来自表格里的三个单元格。来源没有逐层拆解 0.31 GB，所以本步不给任何新增 MLP 分配一个 GB 数值。

### 出处与边界

- 固定在 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `Awesome/sglang/quantization/unsloth.md:67-89` 给出三个模型名和报告的 GPU 显存值。`unsloth.md:50-57` 介绍 Unsloth 的动态跳过名单，并说明跳过层保持未量化。
- `unsloth/Phi-4-mini-instruct-unsloth-bnb-4bit@592a72d622b2cfa275bf38b17fc4d2e5e83aa504` 的 `config.json` 在 `quantization_config.llm_int8_skip_modules` 中给出全部七个名称。第 53 章固定的 BNB 配置给出四个名称的对照基线。
- 固定实现 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` 的 `python/sglang/srt/layers/quantization/bitsandbytes.py:156-184` 按完整名称段或累计 prefix 匹配，为跳过的 `LinearBase` 选择 `UnquantizedLinearMethod`。这就是第 53 章第 6 步展示的规则，不是新的匹配规则。
- 文章把中间显存与跳过层联系起来，但没有给这些单元格提供重复样本，也没有证明逐层因果分解。本步把数值当作历史来源算例，不当作本地测量或其他部署的保证。

**不在本步深入展开：**预拼接 `gate_up` 的 offset、Gemma-3 和 SigLIP、吞吐、延迟、MMLU、量化算法、实际逐层字节数和其他 checkpoint。本例没有运行模型、checkpoint、kernel 或 GPU。

### 接下来

第 2 步跟随 Phi-4-mini 预拼接的 `gate_up` 张量进入加载器。构造的 `[8,4]` 例子说明 gate 和 up 应取打包行 `[0:8]`、`[8:16]`，不能沿用旧规则的逻辑行 `[0:4]`、`[4:8]`。同一张图还计算单状态的 `bnb_shard_offsets=[0,16]` 和随后一次 apply 调用。

## 第 2 步 · 预拼接 gate_up 要按打包行切片

> **一句话：** 构造例中的 gate 和 up 各需要八个打包行，所以加载器读取 `[0:8]` 和 `[8:16]`。

### 图上是什么

- 一个构造的 checkpoint 张量把 gate `[4,4]` 和 up `[4,4]` 拼成 `gate_up [8,4]`。32 个逻辑值沿用第 53 章第 3 步推导的 BF16 到 uint8 `pack_factor=2`，得到 `32÷2=16` 个打包行。桌面写出 `qweight [16,1]`，手机简写为 `8×4÷2=16 行`。一份 `QuantState [8,4]` 对应整个预拼接张量。按第 53 章第 5 步的累计规则，得到 `num_elements=[8×4÷2=16]` 和 `bnb_shard_offsets=[0,16]`。桌面展示这两个完整名称，手机简写为 `offset [0,16]`。
- 上方对照重放 #4982 前的源码规则。它把逻辑输出 offset 和 size 直接当成打包行坐标。第 1 次调用把来源 `gate[0:4]` 复制到 `qweight[0:4]`。第 2 次调用把来源 `gate[4:8]` 复制到 `qweight[4:8]`，因为这段来源仍属于 gate。两次调用后，gate 的八个来源行落在 `qweight[0:8]`，up 自己的八行在 `up[8:16]` 仍未初始化，图上写 `EMPTY`。红色始终标出旧规则的错误切片，即使外层面板用蓝色标当前记录也不变。这是源码重放，不是实际运行出的失败。
- 当前规则算出 `16 个打包行 ÷ 8 个逻辑输出行 = 2`，即每个逻辑输出行对应两个打包行。gate 的逻辑 offset 为 0、size 为 4，所以打包 offset 是 `0×2=0`，打包 size 是 `4×2=8`，得到 `[0:8]`。up 的逻辑 offset 为 4、size 也为 4，得到 `4×2=8` 和 `4×2=8`，即 `[8:16]`。蓝色标出当前新增的计算记录。
- 末卡分开两种 offset 的用途。加载复制时，gate 取 `[0:8]`，up 取 `[8:16]`。随后，同一份 `QuantState` 让 `apply_bnb_4bit` 只处理一次 `qweight[0:16]`。`QuantState.shape[0]=8` 决定输出宽度，得到 `out[:,0:8]`。Llama MLP 再把结果交给 `SiluAndMul` 和 `down_proj`。加载器没有把这份 QuantState 拆成两份。
- 两组对照用同一刻度画同样的 16 个行号。手机保留构造身份、旧规则的来源到目标复制、`EMPTY`、换算过程、修正后的切片和 `SiluAndMul → down_proj` 使用方。reduced-motion 直接显示完整记录，不显示 loops 徽标。桌面列出全部五项地图，把第 1、2 步标为已实现，第 3 步标为待做；手机改用较短的 `NEXT: IMAGE → NUMBERS` 摘要。

### 公式 + 符号表

对一个预拼接张量，记 $Q$ 为打包行数，$T$ 为逻辑输出宽度。逻辑输出 offset 为 $o$、size 为 $s$ 时：

$$q_o=\frac{oQ}{T},\qquad q_s=\frac{sQ}{T},\qquad Q=\frac{8\times4}{2}=16,\qquad T=8$$

随后 apply 循环使用另一条累计 offset：

$$n=\frac{\prod([8,4])}{2}=16,\qquad b=[0,n]=[0,16]$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $Q$ | `quantized_total`，参数里的打包行数 | $32\div2=16$ |
| $T$ | `total`，逻辑输出宽度 | $4+4=8$ |
| $o$ | 一个目标部分的逻辑输出 offset | gate 为 0，up 为 4 |
| $s$ | 一个目标部分的逻辑输出 size | 两者都是 4 |
| $q_o$ | 加载切片使用的打包行 offset | $oQ/T$ |
| $q_s$ | 加载切片使用的打包行 size | $sQ/T$ |
| $n$ | 单份 QuantState 描述的打包行数 | $\prod([8,4])\div2=16$ |
| $b$ | apply 循环使用的 `bnb_shard_offsets` | 先写 0，再加上 $n$ |

### 代入图上的数

| 记录 | 算式 | 结果 |
|---|---|---:|
| 打包输入 | $8\times4\div2$ | 16 个 uint8 行 |
| 单状态 offset | $b_0=0$，$b_1=0+16$ | `bnb_shard_offsets=[0,16]` |
| 换算比例 | $Q/T=16\div8$ | 每个逻辑行对应 2 个打包行 |
| 旧第 1 次调用 | 来源 `gate[0:4]`，逻辑 offset 0 和 size 4 | 复制到 `qweight[0:4]` |
| 旧第 2 次调用 | 来源 `gate[4:8]`，逻辑 offset 4 和 size 4 | 复制到 `qweight[4:8]`；`up[8:16]` 保持 `EMPTY` |
| 当前 gate | $q_o=0\times16\div8$，$q_s=4\times16\div8$ | `[0:8]` |
| 当前 up | $q_o=4\times16\div8$，$q_s=4\times16\div8$ | `[8:16]` |
| apply 使用方 | 一份状态，`qweight[0:16]`，`QuantState.shape[0]=8` | 一次矩阵乘法，`out[:,0:8] → SiluAndMul → down_proj` |

### 出处与边界

- 固定在 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `Awesome/sglang/quantization/unsloth.md:57-67` 说明 Phi-4-mini 的 gate 和 up 已经拼接，并指向 `sgl-project/sglang#4982`。
- PR #4982 以 `8f783c1943af25e5bbccff628ba4385579b044e1` 合并，在 `MergedColumnParallelLinear.weight_loader` 的预拼接 checkpoint 路径中加入 BNB 换算。父提交 `90faf9018eb2088d4beeb3d6821799125a07e14a` 没有这段换算，本步用它重放旧规则。
- 固定当前实现 `python/sglang/srt/layers/linear.py:166-178` 计算 `quantized_offset=orig_offset×quantized_total÷total` 和 `quantized_size=orig_size×quantized_total÷total`。`:749-805` 把这些值用于预拼接 checkpoint 的切片。`model_loader/loader.py:3180-3191` 推导 `num_elements` 和累计的 `bnb_shard_offsets`；`layers/quantization/bitsandbytes.py:398-419` 对每份挂接的 QuantState 执行一次 apply 循环。`models/llama.py:92-94` 把得到的 `gate_up` 交给 `SiluAndMul` 和 `down_proj`。
- `[8,4]` 张量、两个 `[4,4]` 目标、行号和结果都是构造的源码算例，特意让旧规则和当前规则得到不同切片。本例没有运行模型、checkpoint、量化器、kernel 或 GPU。预量化 BNB 的 tensor parallel 不在本例范围内，固定加载器会拒绝它。

**不在本步深入展开：**PR #4982 的另一处名称映射修复、分开的 gate/up QuantState、QKV 打包、Gemma-3 和 SigLIP、吞吐、延迟、MMLU，以及真实 checkpoint 的尺寸和值。

### 接下来

第 3 步离开这个纯文本 Phi-4-mini 例子，跟随 Gemma-3 的图片输入去看文章报告的吞吐、延迟和准确率。下一图会先解释 vision tower，再使用这些数字；该场景尚未实现。
