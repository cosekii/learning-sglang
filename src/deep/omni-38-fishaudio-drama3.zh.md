## 第 1 步 · 更少权重显存，三个阶段

> **一句话：** int4 让文档中的引擎权重减少 16.2 GB，请求再经过三个阶段变成声音。

### 图上是什么

- 两根柱子使用同一个 40 GB 刻度。FP8 checkpoint 的引擎权重占 37.0 GB，int4 checkpoint 占 20.8 GB。**引擎权重**是引擎计算时读取的已保存数字。int4 的差值是 $37.0-20.8=16.2$ GB，占 FP8 的 $16.2\div37.0\approx43.8\%$。
- 这只是权重大小比较，不保证某个 checkpoint 能装进指定的卡。KV cache、preprocessing 和 vocoder 也需要显存。int4 checkpoint 仍有多个组件使用 bf16，所以 4 bit 不能描述全部权重。
- 路线从 `/v1/audio/speech` 开始。**stage** 是服务流水线里一个有名字的工作单元。三次变化依次加入 `preprocessing`、`tts_engine` 和 `vocoder`。各自标签说明产物：准备好的输入、新声音帧、声音。默认 config 先把三者都放在 GPU 0。
- 末相保留两根柱子、差值和完整路线，再问服务器接受哪个 speaker tag。

### 公式 + 符号表

$$S=W_{\mathrm{FP8}}-W_{\mathrm{int4}},\qquad p=\frac{S}{W_{\mathrm{FP8}}}\times100\%$$

| 符号 | 含义 | 图上取值 | 来源 |
|---|---|---|---|
| $W_{\mathrm{FP8}}$ | 默认 checkpoint 的引擎权重 | 37.0 GB | 公开模型表 |
| $W_{\mathrm{int4}}$ | int4 checkpoint 的引擎权重 | 20.8 GB | 公开模型表 |
| $S$ | 权重减少量 | 16.2 GB | 相减 |
| $p$ | 减少量占 FP8 的比例 | 约 43.8% | 相除 |

### 代入图上的数

| 计算 | 结果 |
|---|---|
| $S=37.0-20.8$ | $16.2$ GB |
| $p=16.2\div37.0\times100\%$ | 保留一位小数为 $43.8\%$ |

### 精度与显存边界

默认 checkpoint 的 MoE expert 使用 FP8，其他部分使用 bf16。int4 量化 routed expert 和列出的 attention projection；shared expert、router、其余列出的 projection、output head 和 codebook-MTP audio decoder 保持 bf16。GPTQ-Marlin 需要 compute capability 8.0 或更新。本步不计算整卡显存，也不选择部署方案。

### 接下来

第 2 步在参考编码前检查 speaker tag，并区分 cookbook 的标签清单与固定服务器实际接受的集合。

权重和阶段路线出处：`docs/cookbook/fishaudio_drama3.md:35-45,69-92`；`docs/cookbook/fishaudio_drama3/reference.md:54-56`；`sglang_omni/models/fishaudio_drama3/config.py:139-204`。均固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。
