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

## 第 2 步 · 只有 speaker 0 通过

> **一句话：** 固定服务器接受 speaker 0，并在编码参考声音前拒绝 speaker 1。

### 图上是什么

- 顶部卡片区分两个来源。cookbook 列出从 `<|speaker:0|>` 到 `<|speaker:15|>` 的 16 种标签写法。固定 speech preprocessor 只接受 speaker 0。这是版本边界，不代表这个服务器能使用 16 个说话人。
- 请求 A 使用公开通过例 `<|speaker:0|> Hello`。它进入 prompt 构造器，可以继续走向 `tts_engine`。不带标签的 `Hello` 也会补上 speaker 0，但这个替代例没有画出。
- 请求 B 只把标签改为 `<|speaker:1|> Hello`。preprocessor 收集到这个非零 ID，在构造 `ReferencePart` 或调用参考音频编码前抛出 bad-request 错误。服务层把请求错误映射为 **HTTP 400**，表示调用方请求被拒绝。
- 两张卡依次出现，避免把通过和拒绝读成同一次成功运行。末相保留两个结果，再问一段参考声音占多少行。

### 公式 + 符号表

$$A(s)=\begin{cases}\text{继续构造 prompt}, & s=0,\\\text{参考编码前返回 HTTP 400}, & s\neq0.\end{cases}$$

| 符号 | 含义 | 图上取值 | 来源 |
|---|---|---|---|
| $s$ | 从输入或参考 transcript 解析的 speaker ID | A 为 0，B 为 1 | 公开请求例子 |
| $A(s)$ | preprocessing 的结果 | A 通过，B 拒绝 | 固定 `Drama3SpeechPreprocessor` |

### 代入图上的数

| 请求 | 标签 | 参考编码 | 结果 |
|---|---|---|---|
| A | 0 | 校验后可继续 | 继续构造 prompt |
| B | 1 | 不开始 | HTTP 400，不生成 prompt 行 |

### 图外来源边界

格式错误的标签，包括前导零或大于 15 的 ID，会触发 prompt 构造器里另一道格式校验。底层 prompt 构造器可以保留非零标签，但 speech preprocessor 会先拒绝它们。本章跟随公开 `/v1/audio/speech` 路线，不直接调用底层构造器。

### 接下来

第 3 步把参考声音秒数换算成大致的 prompt 行数，并比较每条参考和整个 prompt 的限制。

cookbook 标签清单：`docs/cookbook/fishaudio_drama3.md:9`。校验与调用顺序：`sglang_omni/models/fishaudio_drama3/speech_request.py:213-267`。公开通过与拒绝例：`tests/unit_test/fishaudio_drama3/test_speech_request.py:145-156,338-372`。底层标签格式校验：`sglang_omni/models/fishaudio_drama3/prompt.py:26-80,97-103`。均固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。
