## 第 1 步 · 动态 BNB 的显存位于两种对照之间

> **一句话：** 动态 BNB 报告占用 3.17 GB，并在第 53 章的四个跳过名称之外增加三个 MLP prefix。

### 图上是什么

- 三根橙色柱子对照同一个 Phi-4-mini 系列的运行时 GPU 显存：未量化 checkpoint 为 7.27 GB，BNB 4-bit 为 2.86 GB，动态 BNB 为 3.17 GB。三根柱子都从 0 开始，共用 0–8 GB 尺。橙色表示文章报告的 GPU 显存，蓝色只标当前新增的记录。这些 GB 不是 checkpoint 文件大小。
- 对照卡计算动态版比 BNB 多 `3.17−2.86=0.31 GB`，比未量化少 `7.27−3.17=4.10 GB`，也就是约少 56%。动态 BNB 因此位于第 53 章比较的两种 checkpoint 之间。
- 动态 BNB 表示这个 checkpoint 让指定层保持未量化。未量化层保留普通精度权重，第 53 章第 6 步已经展示过这条规则。MLP 是用矩阵变换每个 token 的模块。动态 checkpoint 的 `llm_int8_skip_modules` 保留原来的四个名称，再加入 `model.layers.1.mlp`、`model.layers.3.mlp` 和 `model.layers.30.mlp`，共七个名称。新增的三个 MLP 保持未量化，其他 linear 层使用 BNB。
- 末尾交棒解释 `gate_up`：gate 和 up 两个矩阵已经存在同一个 checkpoint 张量里。交棒明确把 offset 问题标为规划中的第 2 步；这一步尚未实现，本步也不推导这些 offset。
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

规划中的第 2 步将跟随 Phi-4-mini 预拼接的 `gate_up` 张量进入加载器，讨论 gate 和 up 已经存在一起时，分片大小和 offset 该怎样计算。出处是文章和 `sgl-project/sglang#4982`。这一步尚未实现。
