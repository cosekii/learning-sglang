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
- 两组对照用同一刻度画同样的 16 个行号。手机保留构造身份、旧规则的来源到目标复制、`EMPTY`、换算过程、修正后的切片和 `SiluAndMul → down_proj` 使用方。reduced-motion 直接显示完整记录，不显示 loops 徽标。桌面列出全部五项地图并标为已实现；手机改用较短的 `NEXT: GEMMA-3 · NEW IMAGE EXAMPLE` 摘要，在图上明确切换模型。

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

第 3 步离开这个纯文本 Phi-4-mini 例子，并在标题和 caption 标出新的 Gemma-3 图片例子。三张已有的 Q/K/V 卡片合并成 `qkv_proj`，同一个权重名称对象从 `out_proj` 变成 `proj`。随后一个像素移入 SigLIP，权重读取状态变为 `READ`，最后产出图片特征。后续模块不在本步展开。

## 第 3 步 · Gemma-3 装入读取原始像素的 vision tower

> **一句话：** 动态 BNB 让 vision 权重保持未量化，加载器把 checkpoint 名称映射到 SigLIP 槽，原始像素随后使用这些权重。

### 图上是什么

- 公开 checkpoint 是 `unsloth/gemma-3-4b-it-unsloth-bnb-4bit`，固定 revision 为 `316726ca0bd24aa323bfaf86e8a379ee1176d1fe`。第 0 层的记录 `vision_tower.vision_model.encoder.layers.0.self_attn.out_proj.weight` 是 BF16 `[1152,1152]`。橙色表示公开 checkpoint 元数据，这不是构造张量，也不是本机读取 checkpoint。
- vision tower 是把原始像素变成数字列表的图片编码器。Gemma-3 使用 SigLIP 作为这个 tower。模型用 `config.vision_config`、同一个 `quant_config` 和 `prefix="vision_tower"` 构建 `SiglipVisionModel`，让量化选择传入 vision 模块。
- 动态配置为每个 vision 层给出两个 skip prefix。第 0 到 26 层共有 27 层，所以得到 `27 self_attn + 27 MLP = 54` 个 skip prefix。配置没有一个覆盖整个 `vision_tower` 的跳过项。模型里的 `…layers.0.self_attn` prefix 匹配配置里的对应项，选择 `UnquantizedLinearMethod`，为 `qkv_proj`、`proj`、`fc1` 和 `fc2` 建立普通 BF16 槽。
- 三张已有的 Q、K、V 卡片一起移入 `qkv_proj` 的方框。每个来源矩阵是 BF16 `[1152,1152]`，合并后的槽有 `3×1152=3456` 行，形状为 `[3456,1152]`，shard ID 分别为 `q`、`k`、`v`。随后，同一个文字对象把名称从 `out_proj.weight` 改为 `proj.weight`，保留 BF16 `[1152,1152]`。加载器通过 `params_dict` 和 `default_weight_loader` 填入 `VisionAttention.proj`。
- 一个像素移入 SigLIP tower。下一相里，同一条权重读取记录从 `waiting` 变为 `READ`，`VisionAttention` 读取 `qkv_proj` 和 `proj`。最后一个相位单独产出图片特征，也就是从图片得到的数字列表。本步停在这里，后续模块不在范围内。收尾询问文章的速度数据说明什么，不假定图片负载。
- 手机保留同一个 checkpoint 身份、54 个 prefix 的算式、方法、合并的 Q/K/V 卡片、持续对象的改名、移动的像素、变化的权重读取状态和最后的图片特征。reduced-motion 直接显示完整记录，不显示 loops 徽标。桌面五步地图把五项全部标为已实现。

### 公式 + 符号表

$$L=26-0+1=27,\qquad P=L+L=54,\qquad S_{qkv}=[3h,h]=[3456,1152]$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $L$ | vision 层数 | 动态配置中第 0 到 26 层的闭区间计数 |
| $P$ | vision skip prefix 数 | 每层一个 `self_attn` 和一个 MLP prefix |
| $h$ | 一个方形 attention 投影矩阵的宽度 | 公开 checkpoint 元数据中的 1152 |
| $S_{qkv}$ | Q/K/V 合并槽的形状 | 三份 $[h,h]$ 来源矩阵 |

输出投影改名不改变形状：$[h,h]\rightarrow[h,h]$。prefix 匹配选择 `UnquantizedLinearMethod`，不会对权重做乘法或改变尺寸。

### 代入图上的数

| 记录 | 算式 | 结果 |
|---|---|---:|
| vision 层数 | $26-0+1$ | 27 层 |
| vision skip prefix | $27+27$ | 54 个 prefix |
| Q/K/V 合并行数 | $3\times1152$ | 3456 行 |
| Q/K/V 合并形状 | $[3\times1152,1152]$ | `[3456,1152]` |
| 输出投影改名前后 | `[1152,1152] → [1152,1152]` | BF16 形状不变 |

54 只统计 27 个 `self_attn` 和 27 个 MLP prefix。本步不继续讲多模态投影器、scatter 或 `input_embeds`。

### 出处与边界

- 固定在 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `Awesome/sglang/quantization/unsloth.md:50-63` 介绍 Gemma-3 的动态 checkpoint 和 PR #5339。PR #5339 以 `4024e1d2a853903cfddfb70f5e10e165db30305c` 合并。父提交用 `AutoModel.from_config(config.vision_config)` 构建 tower，没有传入 SGLang 的 `quant_config`；合并提交改用原生 SigLIP 并传入该配置，同时加入加载器映射。
- 公开的 `unsloth/gemma-3-4b-it-unsloth-bnb-4bit@316726ca0bd24aa323bfaf86e8a379ee1176d1fe` 的 `config.json` 给出 27 个 `self_attn` 和 27 个 MLP prefix。safetensors header 给出 BF16 `[1152,1152]` 的 Q/K/V 和 `out_proj` 记录。这里只读取了公开元数据。
- 在 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` 中，`python/sglang/srt/models/gemma3_mm.py:170-184` 用 `quant_config` 构建原生 SigLIP；`:420-470` 把 Q/K/V 和 `out_proj` 映射进模型参数。`layers/quantization/bitsandbytes.py:156-184` 应用累计 prefix 的跳过规则。
- 同一固定版本的 `gemma3_mm.py:335-360` 把原始像素张量送入 tower。`layers/attention/vision.py:1257-1296,1485-1488,1622-1640` 构建并使用 attention 的 QKV 和输出投影。`models/siglip.py:263-275,305-306` 返回最后的 hidden-state 张量作为图片特征。本步不继续讲 `multi_modal_projector` 或 embedding 合并。
- 本步是源码层面的加载与前向路径说明，没有运行模型、checkpoint 张量计算、图片推理、kernel 或 GPU。SigLIP 的 MLP 使用 `fc1` 和 `fc2`，不是第 2 步 Phi-4 的 `gate_up` 名称。

**不在本步深入展开：**全 BNB 的 QuantState 映射、CLIP 的历史错误 prefix 修复、`fc1` 和 `fc2` 内部、patch embedding、pooling 形状、`multi_modal_projector`、scatter 到 token embedding、`input_embeds`、已投影图片 embedding 的绕过路径、吞吐、延迟、MMLU 和其他 checkpoint。

### 接下来

第 4 步对照文章报告的吞吐和延迟数据。来源没有指明图片负载，所以这些结果不与本步的图片加载路径混用。

## 第 4 步 · 一个模型的 decode 变快，另一个变慢

> **一句话：** 动态 Phi-4 的 decode 延迟更低，动态 Gemma-3 的 decode 延迟更高，两者的整体吞吐都低于各自的未量化版本。

### 图上是什么

- 两张表保留每个模型的全部三行文章数据。橙色只表示来源数值，蓝色只表示推导的对照。中性描边标出当前记录，不改变文字颜色。每个图例色块与第一个对应对象同时出现。decode 是逐个生成 token。延迟是文章报告的每个生成 token 所需 ms，decode token/s 是每秒生成的 token 数，overall token/s 是文章单独列出的端到端吞吐。延迟越低越好。
- Phi-4-mini 的未量化、BNB、动态三行分别报告 `8.11 / 7.36 / 7.42 ms` 和 `123.36 / 135.79 / 134.70` decode token/s。动态版减未量化得到 `7.42−8.11=−0.69 ms` 和 `134.70−123.36=+11.34` decode token/s，延迟降低 8.51%。倒数验算为 `1000÷134.70≈7.42 ms`，与文章四舍五入后的延迟一致。
- Gemma-3-4b 的对应三行报告 `12.85 / 12.87 / 13.00 ms` 和 `77.81 / 77.72 / 76.92` decode token/s。动态版减未量化得到 `13.00−12.85=+0.15 ms` 和 `76.92−77.81=−0.89` decode token/s，延迟升高 1.17%，并且 `1000÷76.92≈13.00 ms`。
- 整体吞吐格在 decode 对照之后出现。Phi-4 报告 `5,495 / 5,378 / 5,375` overall token/s，动态版减未量化得到 `−120`，即 `−2.18%`。Gemma-3 报告 `3,816 / 3,526 / 3,538`，得到 `−278`，即 `−7.29%`。图上可见的 BNB 与动态版大小顺序在两个模型家族中不同。
- 收尾记录同时保留两个方向：Phi-4 decode 变快，Gemma-3 decode 变慢，两者的动态版整体吞吐都低于未量化版本。第 5 步对照公开准确率分数和测量边界。
- 手机保留全部六行 checkpoint 记录、三列速度数据、两项倒数验算和每个推导差值，只缩写 `dec/s`、`all/s`、`orig`、`dyn` 等标签。reduced-motion 直接显示完整记录，不显示 loops 徽标。桌面五步地图把五项全部标为已实现。

### 公式 + 符号表

对一个模型 $m$，用动态 checkpoint 减去未量化 checkpoint：

$$\Delta L_m=L_{m,d}-L_{m,o},\qquad \Delta D_m=D_{m,d}-D_{m,o}$$

$$\Delta T_m=T_{m,d}-T_{m,o},\qquad p_m=\frac{\Delta T_m}{T_{m,o}}\times100\%,\qquad L_{m,d}\approx\frac{1000}{D_{m,d}}$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $m$ | 一个模型家族 | 文章中的 Phi-4-mini 或 Gemma-3-4b |
| $o,d$ | 未量化和动态 checkpoint | 同一个模型记录上的下标 |
| $L$ | 每个生成 token 的 decode 延迟，单位 ms | 文章的 Decode Latency 列 |
| $D$ | decode 吞吐，单位生成 token/s | 文章的 Decode Throughput 列 |
| $T$ | 整体吞吐，单位 token/s | 文章单独的 Throughput 列 |
| $\Delta L,\Delta D,\Delta T$ | 每项指标的动态版减未量化 | 图上的减法 |
| $p$ | 整体吞吐变化占未量化值的百分比 | $\Delta T/T_o\times100\%$ |

倒数验算使用约等号，因为文章分别四舍五入每个显示值。整体吞吐列不是从 decode 两列推出来的；来源没有给它的 token 分子、时间分母或负载细节。

### 代入图上的数

| 模型与记录 | 算式 | 结果 |
|---|---|---:|
| Phi-4 延迟 | $7.42-8.11$ | 每 token −0.69 ms |
| Phi-4 延迟百分比 | $-0.69\div8.11\times100\%$ | −8.51% |
| Phi-4 decode 吞吐 | $134.70-123.36$ | +11.34 token/s |
| Phi-4 倒数验算 | $1000\div134.70$ | 7.4239… ≈ 7.42 ms |
| Phi-4 整体吞吐 | $5375-5495$ | −120 token/s |
| Phi-4 整体百分比 | $-120\div5495\times100\%$ | −2.18% |
| Gemma-3 延迟 | $13.00-12.85$ | 每 token +0.15 ms |
| Gemma-3 延迟百分比 | $0.15\div12.85\times100\%$ | +1.17% |
| Gemma-3 decode 吞吐 | $76.92-77.81$ | −0.89 token/s |
| Gemma-3 倒数验算 | $1000\div76.92$ | 13.0005… ≈ 13.00 ms |
| Gemma-3 整体吞吐 | $3538-3816$ | −278 token/s |
| Gemma-3 整体百分比 | $-278\div3816\times100\%$ | −7.29% |

### 出处与边界

- 固定在 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `Awesome/sglang/quantization/unsloth.md:67-77` 给出全部来源数值。`:84` 报告量化版本的端到端吞吐略低；`:86-87` 报告 Phi-4 decode 延迟改善和 Gemma-3 decode 变慢。
- 文章把整体吞吐变化归因于计算开销，把 Phi-4 decode 改善归因于 memory-bound 行为。这些是文章的解释，不是本章测得的因果机制。本步只展示数值和算式，不把这种归因当作已证明的结论。
- 表格没有报告硬件、输入或输出长度、batch size、并发、请求数、successful/total、重复样本，以及失败或缺失答案的计数规则。图上标明配置和样本数未报告。表格也没有指明图片负载，所以第 3 步的图片特征不是这些测量的输入。
- 这些是文章报告的结果，不是本地 benchmark。本例没有运行模型、checkpoint、图片推理、kernel 或 GPU。两个模型家族保持独立记录，它们的绝对速度不构成受控的跨模型对照。

**不在本步深入展开：**MMLU 数值及其测试协议、逐层计时、量化 kernel 计时、文章的因果归因、生产部署建议和任何新的性能测量。

### 接下来

第 5 步对照公开 MMLU 分数，计算动态版减未量化和动态版减 BNB 的变化，并说明哪些评测细节和重复样本未报告。

## 第 5 步 · 两种动态版的分数都介于未量化和 BNB 之间

> **一句话：** 两个动态 checkpoint 的 MMLU 都比各自的未量化版本低 0.017，文章没有给足评测细节，不能判断这些差距能否复现。

### 图上是什么

- MMLU 是公开的选择题测试。它的准确率分数表示答对的比例，越高越好。橙色标出六个文章报告的分数，蓝色标出四个推导的对照。两块面板共用 0.50–0.70 的放大尺。图上用圆点而不是柱子标出每个分数的位置，读者比较横向位置，不比较长度。
- Phi-4-mini 的未量化、BNB 和动态 BNB 分别报告 0.658、0.611、0.641。动态版减未量化是 `0.641−0.658=−0.017`，动态版减 BNB 是 `0.641−0.611=+0.030`。
- Gemma-3-4b 的未量化、BNB 和动态 BNB 分别报告 0.581、0.558、0.564。动态版减未量化是 `0.564−0.581=−0.017`，动态版减 BNB 是 `0.564−0.558=+0.006`。两个模型家族的顺序相同：未量化 > 动态版 > BNB。这些是分数差，不是百分比。
- 单独的警告写明测试设置、答对数/总题数、重复运行和失败或缺失答案的计数规则均未报告。缺少这些信息，文章不能判断两个 0.017 的差距能否复现。表格也没有给数据集版本、prompt 模板、few-shot 或采样设置、答案提取规则和分数波动。
- 收尾回顾回到章首的显存值：动态 Phi-4 报告 3.17 GB，介于 BNB 的 2.86 GB 和未量化的 7.27 GB 之间。图上保留第 4 步的速度方向和两个模型的 MMLU 顺序。读者应当把显存、速度和准确率分开比较。五步地图全部完成，不留下一章问题。
- 手机保留全部六个分数、四个对照、位置尺标签、每项测量边界和回顾字段，包括 BNB 的 2.86 GB、未量化的 7.27 GB 和失败或缺失答案的计数规则。`orig` 和 `dyn` 只在面板介绍后使用。reduced-motion 直接显示完整因果链，不显示 loops 徽标。

### 公式 + 符号表

对一个模型 $m$，用动态 checkpoint 的 MMLU 分数分别减去两个对照版本：

$$\Delta A_{m,o}=A_{m,d}-A_{m,o},\qquad \Delta A_{m,b}=A_{m,d}-A_{m,b}$$

$$x(A)=\frac{A-0.50}{0.70-0.50}\times W$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $m$ | 一个模型家族 | 文章中的 Phi-4-mini 或 Gemma-3-4b |
| $o,b,d$ | 未量化、BNB 和动态 checkpoint | 同一模型的三行记录 |
| $A$ | 报告的 MMLU 准确率 | 文章的 Accuracy (MMLU) 列 |
| $\Delta A_{m,o}$ | 动态版减未量化 | 图上的减法 |
| $\Delta A_{m,b}$ | 动态版减 BNB | 图上的减法 |
| $x(A)$ | 分数 $A$ 的圆点到 0.50 一端的距离 | 共用的 0.50–0.70 放大尺 |
| $W$ | 整条尺的宽度 | 桌面 310 SVG 单位，手机 110 |

### 代入图上的数

| 模型与记录 | 算式 | 结果 |
|---|---|---:|
| Phi-4 动态版减未量化 | $0.641-0.658$ | −0.017 |
| Phi-4 动态版减 BNB | $0.641-0.611$ | +0.030 |
| Gemma-3 动态版减未量化 | $0.564-0.581$ | −0.017 |
| Gemma-3 动态版减 BNB | $0.564-0.558$ | +0.006 |

| 模型与 checkpoint | 分数 | 桌面圆点偏移，$W=310$ | 手机圆点偏移，$W=110$ |
|---|---:|---:|---:|
| Phi-4 未量化 | 0.658 | 244.90 | 86.90 |
| Phi-4 BNB | 0.611 | 172.05 | 61.05 |
| Phi-4 动态版 | 0.641 | 218.55 | 77.55 |
| Gemma-3 未量化 | 0.581 | 125.55 | 44.55 |
| Gemma-3 BNB | 0.558 | 89.90 | 31.90 |
| Gemma-3 动态版 | 0.564 | 99.20 | 35.20 |

例如，Phi-4 动态版的桌面圆点在 0.50 一端右侧 $(0.641-0.50)\div0.20\times310=218.55$ SVG 单位处。放大尺只改变绘制方式，不会把差值变成百分比，也不能证明统计显著性。

### 出处与边界

- 固定在 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `Awesome/sglang/quantization/unsloth.md:67-89` 给出全部六个 MMLU 单元格和文章的顺序判断。文章没有报告评测工具、原始答对数和总题数、重复运行、失败或缺失答案的计数规则，以及分数波动。
- Hendrycks 等人的 arXiv:2009.03300 [Measuring Massive Multitask Language Understanding](https://arxiv.org/abs/2009.03300) §§2–4 把 MMLU 定义为选择题的分类准确率，并说明测试设置会影响分数。这个来源只定义指标，不提供本文章中的 checkpoint 结果。
- zero-to-sglang 第 3 部分第 2 章 §4.2 建议固定数据集版本、prompt 模板和采样参数，再重复运行基线和量化版本，对照均值和范围。Unsloth 文章没有展示这些控制，所以本步不声称差距稳定或有因果解释。
- 这些是文章报告的结果，不是本地 MMLU 运行。本例没有运行模型、checkpoint、图片推理、kernel、GPU 或评测工具。

**不在本步深入展开：**MMLU 分科结果、置信区间、新的评测、其他准确率 benchmark、部署建议和每个跳过层如何影响准确率的因果估计。

### 接下来

这是本章最后一步，用五步回顾和上面的测量边界收束，不留下一章问题。
