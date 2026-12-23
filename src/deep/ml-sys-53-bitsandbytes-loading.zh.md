## 第 1 步 · 报告的显存少了 61%

> **一句话：** 对同一个 Phi-4-mini 系列，文章报告的 BNB 4-bit GPU 显存是 2.86 GB，未量化时是 7.27 GB。

### 图上是什么

- 本步对照文章报告的两个运行时 GPU 显存数值，分别来自 `Phi-4-mini-instruct` 和它的 BNB 4-bit checkpoint。未量化模型没有使用 4-bit 量化。BNB 是 BitsAndBytes 的缩写，也是这个 checkpoint 对应的量化库。BNB 量化的 linear 权重使用 4 bit，第 10 章第 1 步已经介绍这个单位。这个 checkpoint 没有量化所有权重：`lm_head`、`multi_modal_projector`、`merger` 和 `modality_projection` 都列在跳过模块里。这些 GB 不是 checkpoint 文件大小。
- 两根柱子都从 0 开始，共用 0–8 GB 尺。橙色表示文章报告的 GPU 显存。先出现 `PHI-4-MINI-INSTRUCT` 的 7.27 GB，再出现 `PHI-4-MINI-INSTRUCT-BNB-4BIT` 的 2.86 GB。蓝色只标当前新增的记录。
- 节省卡计算 `7.27−2.86=4.41 GB` 和 `4.41÷7.27≈61%`。它先回答本章开头的成本问题，再进入加载机制。同一尺的说明一直保留，最后只新增一条交棒：「下一步：创建权重槽之前先选择 BNB。」地图把后续步骤都标为待做。
- 手机用较短标签保留同一个模型、数值、起点、尺、算式和待做地图。reduced-motion 不逐相揭示，直接显示完整柱子和节省卡。本步没有出现吞吐、延迟或准确率结论。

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

第 2 步在创建权重槽之前选择 BitsAndBytes 配置。它的场景和深入讲解尚未制作，仍在规划中。
