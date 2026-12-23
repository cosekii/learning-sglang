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

## 第 3 步 · 参考声音秒数变成 prompt 行

> **一句话：** 参考声音每秒约增加 21.5 行，每条声音和整个 prompt 分别有自己的上限。

### 图上是什么

- **参考声音**是给模型听的示例声音。**codec frame** 把 2,048 个声音采样合成一帧。按每秒 44,100 个采样计算，文档给出每秒约 21.5 个 codec frame，也就是约 21.5 行声音数据。
- 构造的参考声音长两秒，约贡献 $2\times21.5\approx43$ 行。它们加入 prompt 模板、输入文本和参考 transcript 的行。这个近似值不保证编码后恰好得到多少帧。
- 整个 prompt 另有 8,192 行上限。先减去约 43 行声音数据，其他 prompt 内容还剩 8,149 行。生成预算属于第 5 步，不包含在这条 prompt 上限里。
- 另一条构造声音长 61 秒。每条参考声音默认最多 60 秒，所以它在编码前返回 HTTP 400。60 秒规则分别检查每条参考，不是把多条声音的秒数加在一起。
- 末相保留换算率、两秒算式、prompt 上限和拒绝结果，再问一行声音数据里有什么。

### 公式 + 符号表

$$R\approx21.5T,\qquad P_{\mathrm{text}}+P_{\mathrm{template}}+P_{\mathrm{transcript}}+R\leq8192,\qquad T\leq60$$

| 符号 | 含义 | 图上取值 | 来源 |
|---|---|---|---|
| $T$ | 一条参考声音的时长 | 通过例 2 秒，拒绝例 61 秒 | 构造输入 |
| $R$ | 这条声音约贡献的行数 | 2 秒约 43 行 | 公开换算率 |
| $P_{\mathrm{text}},P_{\mathrm{template}},P_{\mathrm{transcript}}$ | 输入、模板和 transcript 行数 | 未分别画出 | prompt 构造器结构 |
| $8192$ | 整个 prompt 的行数上限 | 8,192 | `DEFAULT_MAX_PROMPT_ROWS` |
| $60$ | 每条参考声音的时长上限 | 60 秒 | `max_reference_audio_seconds` |

### 代入图上的数

| 计算 | 结果 |
|---|---|
| $44,100\div2,048$ | 每秒约 21.5 帧 |
| $2\times21.5$ | 约 43 行声音数据 |
| $8,192-43$ | 其他 prompt 内容还有 8,149 行 |
| $61>60$ | 编码前返回 HTTP 400 |

### 图外来源边界

参考文档给出确切 codec 设置：44.1 kHz 声音按每 2,048 个采样分成一帧。公开测试检查多出一行就拒绝，也检查 1.2 秒声音在测试专用的一秒限制下被拒绝。本章不运行这些测试，也不实际测量两秒声音。

### 接下来

第 4 步用一个两码本小例，展示文字行和声音行里各有什么。

换算率与限制：`docs/cookbook/fishaudio_drama3/reference.md:15-46`；`sglang_omni/models/fishaudio_drama3/config.py:20-28,54-57,72-75`。prompt 上限检查：`sglang_omni/models/fishaudio_drama3/speech_request.py:258-274`；`tests/unit_test/fishaudio_drama3/test_speech_request.py:452-477,617-638`。均固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。

## 第 4 步 · 文字和声音共用相同的行宽

> **一句话：** 文字行的码本列补零，声音行则带上全部码本和 semantic 主 token。

### 图上是什么

- 这是一个两码本构造例。**码本**是一张声音码的编号表。每行都有一个 `main` 列和 `c0`、`c1` 两列，所以行宽为 3。
- 文字 token ID 是 7 和 8，分别形成文字行 T1 `[7,0,0]` 和 T2 `[8,0,0]`。两个零只是给码本列补位，不是调用方提供的两个声音码。
- 参考码网格有两帧：c0 是 11、12，c1 是 21、22。构造的 `semantic_begin` 为 100。声音帧使用 `main = semantic_begin + c0`。因此 A1 是 `[100+11,11,12]=[111,11,21]`，A2 是 `[100+12,12,22]=[112,12,22]`。
- 动画先加入两行文字，再逐行加入声音。末相保留四行，把这个 4×3 的块交给 `tts_engine`。这些 ID 是为手算选择的玩具值，不是真实 tokenizer 或模型的输出。

### 公式 + 符号表

$$w=1+K,\qquad \mathrm{main}_{\mathrm{audio}}=B+c_0$$

| 符号 | 含义 | 图上取值 | 来源 |
|---|---|---|---|
| $K$ | 码本数量 | 2 | 构造输入 |
| $w$ | 每个 prompt 行的列数 | 3 | $1+K$ |
| $B$ | 构造的 `semantic_begin` 偏移 | 100 | 构造输入 |
| $c_0,c_1$ | 两个码本中的码 | `[11,12]`、`[21,22]` | 构造参考码网格 |
| $\mathrm{main}_{\mathrm{audio}}$ | 声音行的主 token | 111 或 112 | $B+c_0$ |

### 代入图上的数

| 行 | 推导 | 最终行 |
|---|---|---|
| T1 | 文字 ID 7，补两个零 | `[7,0,0]` |
| T2 | 文字 ID 8，补两个零 | `[8,0,0]` |
| A1 | `[100+11,11,12]` | `[111,11,21]` |
| A2 | `[100+12,12,22]` | `[112,12,22]` |

### 图外来源边界

实现分别 tokenize 每段文字，给文字行补零，再把 `[semantic_begin + c0, 全部码本]` 转置成声音行。公开测试使用十个码本，检查相同布局的 CPU int64 输出。本步改用两个码本，让所有数值都能放在一张图上。

### 接下来

第 5 步同时应用剩余 context 规则和 2,048 帧生成上限，再把新帧接到这些 prompt 行后。

布局变换：`sglang_omni/models/fishaudio_drama3/prompt.py:151-177`。公开布局测试：`tests/unit_test/fishaudio_drama3/test_prompt.py:223-243`。均固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。

## 第 5 步 · 新声音帧的两个上限

> **一句话：** 引擎让新帧同时装进剩余 context 和 2,048 帧上限，显式请求也可以更小。

### 图上是什么

- **新声音帧**是接在 prompt 后的一个新行。context 总长为 16,384 行，默认生成上限为 2,048 个新帧。它们与第 3 步的 8,192 行 prompt 上限不同。
- A 行有 100 行 prompt，请求未设置。剩余 context 为 $16,384-100=16,284$，所以引擎选择 $\min(2,048,16,284)=2,048$。
- B 行使用同样的 prompt，但显式请求 50 帧。50 同时满足两个上限，所以较小的显式请求生效。
- C 行请求 3,000 帧。虽然剩余 16,284 行足够，但 3,000 超过 2,048 的生成上限，所以引擎返回 HTTP 400。
- D 行有 16,000 行 prompt，请求未设置。context 只剩 384 行，因此引擎选择 $\min(2,048,384)=384$。
- 每张卡先从输入变为剩余 context，再出现结果。末相保留四组计算，再问已经完成的早期帧何时能交给 vocoder。

### 公式 + 符号表

$$L=C-P,\qquad N=\begin{cases}\min(2048,L), & R=\mathrm{None},\\R, & R\leq\min(2048,L),\\\text{HTTP 400}, & \text{其他情况}.\end{cases}$$

| 符号 | 含义 | 图上取值 | 来源 |
|---|---|---|---|
| $C$ | context 总行数 | 16,384 行 | `DEFAULT_CONTEXT_LENGTH` |
| $P$ | prompt 已占行数 | 100 或 16,000 | 构造输入 |
| $L$ | 剩余 context 行数 | 16,284 或 384 | $C-P$ |
| $R$ | 请求的 `max_new_tokens` | 未设置、50 或 3,000 | 构造输入 |
| $N$ | 允许的新帧或拒绝 | 2,048、50、384、HTTP 400 | 两个上限 |

### 代入图上的数

| 行 | 剩余 context | 请求检查 | 结果 |
|---|---:|---|---|
| A | $16,384-100=16,284$ | 未设置：$\min(2,048,16,284)$ | 2,048 |
| B | $16,384-100=16,284$ | $50\leq2,048$ 且 $50\leq16,284$ | 50 |
| C | $16,384-100=16,284$ | $3,000>2,048$ | HTTP 400 |
| D | $16,384-16,000=384$ | 未设置：$\min(2,048,384)$ | 384 |

### 图外来源边界

实现还会拒绝少于两行的 prompt、超过 `max_prompt_rows` 的 prompt、没有剩余 context 的请求、非正数请求和非法采样字段。这些分支不在本组比较中。公开测试用较小的 context 和 cap 检查准入；本步使用自己的构造值，不运行生成。

### 接下来

第 6 步先把允许生成的前 4 帧逐条交付，再跟随默认的 10、12、32、64 帧流式窗口。

默认值：`sglang_omni/models/fishaudio_drama3/config.py:20-25,72-75`。剩余 context 与显式请求校验：`sglang_omni/models/fishaudio_drama3/request_builders.py:118-221`。均固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。

## 第 6 步 · 前 4 帧分别交付，后续窗口凑满再交付

> **一句话：** 流式交付器把第 1–4 帧分别交出，之后等 10、12、32 或 64 个新帧凑满完整窗口再交付。

### 图上是什么

- 这是**构造的流式帧数例**，不是模型实际生成的结果。一次流式交付把新声音帧送到 vocoder 的输入，不表示 vocoder 何时解码这些帧或返回声音。
- 公开默认值的首个步长为 4，后续步长为 10、12、32，之后每个窗口都用 64。`Drama3FrameStreamer` 对前四个采样帧另有分支：计数到 1、2、3、4 时，每次都交付一帧。四条蓝色的 `帧 → vocoder` 记录逐相出现。
- 超过 4 帧后改用完整窗口辅助函数。生成 10 帧时只交付了前 4 帧，所以 6 帧等待。生成 14 帧时，第 5–14 帧组成下一次 10 帧交付。生成 22 帧时仍只交付 14 帧，所以 8 帧等待。生成 26 帧时，第 15–26 帧组成 12 帧交付。
- 最后两行分别把第 27–58 帧凑成 32 帧、把第 59–122 帧凑成 64 帧交付。末相保留全部五行以及此前的 6 帧、8 帧等待，再收束本章。蓝色标出每相变化的记录；减少动态效果时直接保留包含两次等待的完整末相。

### 公式 + 符号表

$$C(G)=\max\{e\in\{0,4,14,26,58,122,186,\ldots\}:e\leq G\}$$
$$E(G)=\begin{cases}0, & G=0,\\G, & 1\leq G\leq4,\\C(G), & G>4.\end{cases}$$
$$D=\max(0,E(G)-S),\qquad W=G-E(G)$$

**边界 · 图外说明：**采样帧数为零时，$S=0$，所以 $E(0)=D=W=0$，流式交付器不发送消息。

| 符号 | 含义 | 图上取值 | 来源 |
|---|---|---|---|
| $G$ | 流式交付器已有的采样帧数 | 1、2、3、4、10、14、22、26、58、122 | 构造计数 |
| $C(G)$ | 不超过 $G$ 的最大完整窗口终点；0 保证集合非空 | $G=10$ 时为 4；$G=22$ 时为 14 | `frames_in_complete_windows` |
| $E(G)$ | 可以交付到的帧终点 | 前 4 帧为 $G$，之后为完整终点 | `Drama3FrameStreamer` |
| $S$ | 本次事件前已经交付的帧数 | 随记录推进为 0、1、2、3、4、14、26 或 58 | `streamed_frame_count` |
| $D$ | 本次事件新交付的帧数 | 四次各 1，再依次为 0、10、0、12、32、64 | $E(G)-S$，为 0 时不交付 |
| $W$ | 已生成但仍在等待的帧数 | $G=10$ 时为 6；$G=22$ 时为 8 | $G-E(G)$ |

### 代入图上的数

| $G$ | $E(G)$ | $W$ | 新交付 |
|---:|---:|---:|---|
| 1 | 1 | 0 | 第 1 帧 |
| 2 | 2 | 0 | 第 2 帧 |
| 3 | 3 | 0 | 第 3 帧 |
| 4 | 4 | 0 | 第 4 帧 |
| 10 | 4 | 6 | 无 |
| 14 | 14 | 0 | 第 5–14 帧，共 10 帧 |
| 22 | 14 | 8 | 无 |
| 26 | 26 | 0 | 第 15–26 帧，共 12 帧 |
| 58 | 58 | 0 | 第 27–58 帧，共 32 帧 |
| 122 | 122 | 0 | 第 59–122 帧，共 64 帧 |

122 帧之后，辅助函数继续每次增加 64 帧，终点为 186、250 等。到 185 帧时仍只能交付到 122，到 186 帧时才能交付到 186。

### 实现边界 · 图外说明

这些规则只在请求设置 `stream=true` 时运行。非流式请求等待最终 payload。**EOS 行**是模型发出的声音结束标记；当它是最新一行时，流式交付器不再发消息。这些分支、最终 payload 交付、vocoder 解码合批、overlap、crossfade 和最终排空都不在本步展开。图上跟随送到 vocoder 的消息，不表示解码声音的时序。

公开集成测试让 200 帧依次经过流式交付器和 vocoder，再检查完整解码终点与已交付计数。测试只读未跑；上面的构造状态直接由固定分支和辅助函数推出。

### 接下来

这是 Drama 3 本章和本部分的最后一个规划步。`src/omni/chapters.ts` 没有下一章。收尾行同时保留前 4 帧的例外和后续完整窗口规则，不再提出新问题。

默认值：`sglang_omni/models/fishaudio_drama3/config.py:26-28,99-105`。前 4 帧分支与交付：`sglang_omni/models/fishaudio_drama3/request_builders.py:281-341`。完整终点：`sglang_omni/models/fishaudio_drama3/stream_windows.py:99-115`。公开集成测试，只读未跑：`tests/unit_test/fishaudio_drama3/test_vocoder.py:1384-1432`。均固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。
