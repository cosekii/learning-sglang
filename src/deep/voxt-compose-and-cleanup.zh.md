## 第 1 步 · 识别之后选择任务

> **一句话：** 识别结果可以进入整理听写、翻译或改写，改写时口述内容是指令，不是等待改写的结果。

### 图上是什么

- 画面按顺序形成：先出现识别结果，三张任务卡逐一到达，最后出现路线数量。
- 蓝卡表示第 4 章第 7 步交出的一份识别结果。每次运行从三条任务路线中选一条，不会同时执行三条。
- `Transcribe` 路线把 “Good morning.” 这类识别文字当作要整理的内容。本章用「整理听写」说明这条路线的工作。
- `Translate` 路线把识别文字当作要翻译的内容。
- `Rewrite` 路线把 “Make it shorter.” 这类口述当作指令。要改写的正文可以来自选区或框内输入；从零写作时没有这份正文。
- 三条路线需要不同的任务说明和输入安排，因此不能把同一份固定文字不加区分地发给模型。

### 公式

$$
C=R\times T
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $C$ | 一次识别结果面临的路线选择数 | 本步计算 |
| $R$ | 一次识别交出的结果数 | 第 4 章第 7 步，1 份 |
| $T$ | 本步列出的任务路线数 | `Transcribe`、`Translate`、`Rewrite`，共 3 条 |

### 代入图上的数

| 要算的量 | 算式 | 结果 |
|---|---|---:|
| 候选任务路线 | $1\times3$ | 3 条 |

这里数的是候选路线。每次运行只选其中一条；三条路线使用不同的构造输入来说明文字在任务里的角色。

### 输入边界

`Transcribe` 和语音 `Translate` 都接收识别文字。`Rewrite` 的口述是指令，后面还可接选区文字和框内输入。词典别名替换发生在任务路由前；历史仍保存识别原文。这个细节不改变本步的三条路线，留给词典章展开。

### 接下来

路线确定后，下一步把 stable 的说明和本次变化的输入分别放进 `system`、`history` 和 `user` 消息。

### 源码出处

公开基线：`sglang-omni@3a31bd72e034db37ce5115a03dd4827b449683be`，路径均相对该仓库。

- 三种任务的代码值：`Voxt/internal/compose/compose.go:58-65`。
- 识别结果经过 `spoken(raw)` 后进入任务路由：`Voxt/internal/session/run.go:250-327`。
- 翻译与改写的输入安排：`Voxt/internal/session/write.go:27-61`。
- 词典别名替换与历史原文的边界：`Voxt/internal/session/cleanup.go:64-77`。

## 第 2 步 · 固定说明与本次输入分开

> **一句话：** 请求按 `system → history → user` 排列消息，固定说明留在 `system`，本次输入留在 `user`。

### 图上是什么

- 画面按顺序形成：依次出现 `system` 卡、可选的 `history` 卡、`user` 卡，最后出现「复用说明 · 替换本次输入」一行。
- `system` 是带给模型的固定说明，包含角色、任务和输出约定；使用清理时，还包含相应规则。它在多次运行之间保持稳定。
- 虚线 `history` 是可选的历史消息，可以放示例或前几轮对话。没有需要的请求不添加这一段。
- 蓝色 `user` 是本次输入，可能装识别文字、选区、框内输入或改写指令。不同任务选择不同字段。
- 三类内容按顺序组成消息列表，再交给第 5 章的请求路线。这里的「稳定」指内容不因本次识别文字而改变，不是延迟或缓存测量。

### 为什么不把输入塞进固定说明

`compose.Build` 先确定任务和模板，再分别构造 system 前缀、可选历史和 user 消息。这样，新一次听写只替换该次输入，不需要重写角色和任务说明。

小词典说明可以留在稳定的 system 前缀。不同词条数超过公开阈值时，只把命中的词条放到 user 开头的 `<glossary>` 块，避免每次识别都改变 system。阈值和词典替换规则不在主图展开。

### 用户文本的包裹边界

Voxt 用 XML 形状的标签包住输入，例如 `<input>…</input>`。如果用户文字本身出现同名闭合标签，组装器会将它转义，使用户文字不能原样关闭自己的包裹。这里的标签是 prompt 约定，不是把输入当成可执行代码。

### 接下来

消息的位置已经分开。下一步展开一次整理听写请求，看角色、清理、任务、输入和输出约定怎样叠成完整 prompt。

### 源码出处

公开基线同第 1 步。

- 消息顺序与 system/user 分工：`Voxt/internal/compose/compose.go:260-309,394-444`。
- 词典稳定前缀与大词典的 user 块：`Voxt/internal/compose/compose.go:517-599`；`Voxt/internal/compose/dictionary.go:5-17`。
- 同名闭合标签转义：`Voxt/internal/compose/compose.go:361-378`。

## 第 3 步 · 五部分组成整理请求

> **一句话：** 整理听写 prompt 可以简化看成四层 system 说明和一份 user 输入，合起来是五个功能部分。

### 图上是什么

- 画面按顺序形成：四层说明逐层落入 system 框，随后 `USER` 卡加入，最后出现 `4 + 1` 计数。
- `ROLE` 告诉模型以什么角色完成工作。
- `CLEANUP` 说明要处理哪些口头填充、重复和识别痕迹；它不是对文本执行固定替换的程序。
- `TASK` 指明这次要整理一段听写。
- `OUTPUT` 要求模型把结果放进 `<output>`，让后面的清理程序知道该取哪一段。
- 蓝色 `USER` 用 `<input>` 包住本次识别文字 “Good morning.”。输入值是构造示例。
- 本图按功能省略输入格式、`structure` 或 `form`、示例、词典和场景等层，不把五个部分当成源码 `Layers` 的完整列表。

### 公式

$$
L=I+U
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $L$ | 本图列出的 prompt 功能部分数 | 本步计算 |
| $I$ | system 中的说明层数 | 角色、清理、任务、输出约定，共 4 层 |
| $U$ | user 中的本次输入份数 | 1 份构造的识别文字 |

### 代入图上的数

| 要算的量 | 算式 | 结果 |
|---|---|---:|
| 本图的 prompt 部分 | $4+1$ | 5 个 |

这是教学图的计数，不是 token 数、字节数或请求条数。五部分仍属于同一次模型请求。

### 完整组装还有哪些层

公开 `Layers` 会按配置加入输入格式、可选 `before`、基本清理、`structure` 或 `form`、任务、共享词典和输出约定。开启清理时，示例追加在 system prompt 内部，不会为了示例增加一轮 history。

如果 `TaskPrompt` 非空，Voxt 进入完整自定义 prompt 分支。它不是把一句话附到内置角色和输出约定后面；保留下来的清理由自定义分支明确处理。

### 接下来

整理听写的请求已经组好。下一步对照三种任务的输入和输出约定，看为什么不能共用一套答案清理规则。

### 源码出处

公开基线同第 1 步。

- Transcribe 的层组装与输出约定：`Voxt/internal/compose/compose.go:307-408`。
- 清理示例位于 system prompt 内部：`Voxt/internal/compose/example.go:9-45`。
- 完整自定义 prompt 分支：`Voxt/internal/compose/compose_full.go:8-79`。
- 代表性层列表：`Voxt/internal/compose/compose_test.go:146-185`。

## 第 4 步 · 三种回答各按约定清理

> **一句话：** 三种任务有不同的输出约定，内置整理听写取出 `<output>` 内容，翻译保留正文标签，首次从零改写读取标题和正文。

### 图上是什么

- 画面按顺序形成：每张卡先出现模型回答，再出现 Voxt 保留的内容，一种任务演完再演下一种。
- 每张卡上方是模型回答，下方是 Voxt 清理后保留的内容。所有回答值都是构造示例。
- 内置 `Transcribe` 把 `<output>Hi.</output>` 处理成 `Hi.`，标签本身不进入结果。
- `Translate` 保留正文里的 `“<output>”`。翻译 HTML 等内容时，这些字符可能就是用户需要的正文。
- 首次从零 `Rewrite` 从 `{title, content}` 读取标题和正文。后续追问使用纯文本；首次回答的 JSON 无效或缺失时，Voxt 改按清理后的纯文本处理。
- 本图画内置约定。自定义 `TaskPrompt` 可以拥有别的输出形状，不能套用内置 `<output>` 规则。

### 公式

$$
A=T
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $A$ | 本图列出的输出约定数 | 三种任务各一种，共 3 种 |
| $T$ | 本图列出的任务数 | 第 1 步的 3 条任务路线 |

### 代入图上的数

| 要算的量 | 算式 | 结果 |
|---|---|---:|
| 任务与输出约定 | $3\\rightarrow3$ | 3 种任务对应 3 种约定 |

这里比较的是清理规则，不是模型质量。提示词要求模型按约定回答，清理程序再处理实际回答；提示词本身不能保证模型永远遵守。

### 清理边界

`Transcribe` 在内置约定下提取 `<output>`，去掉模型泄漏的控制标记；没有标签时还会尝试找出清理文本的范围。`Translate` 和普通 `Rewrite` 清理回显的输入包裹、外围引号和控制标记，但不把正文中的 `<output>` 当成自己的合约标签。

### 接下来

短输入可以组成一个请求。长听写还需要分片，并让各片答案按原话顺序合回来。

### 源码出处

公开基线同第 1 步。

- 内置 `<output>` 提取与正文标签保留：`Voxt/internal/compose/answer.go:372-449`。
- 首次从零写作的 JSON 解析和纯文本回退：`Voxt/internal/compose/answer.go:463-483`；`Voxt/internal/session/write.go:341-415`。
- 整理分片调用 `CleanOutput`：`Voxt/internal/session/cleanup.go:399-431`。

## 第 5 步 · 长听写分片再按序合回

> **一句话：** 长听写可以拆成多个请求，各片共用 system 说明，答案按原话顺序合成一份结果。

### 图上是什么

- 画面按顺序形成：三个请求逐一形成，随后按序合出右侧结果。
- 蓝卡是一段构造的长听写，来自第 4 章的识别结果。
- 虚线框里有三个请求。每片使用相同的 system 说明，`user 1`、`user 2`、`user 3` 分别装一段原话。
- 右侧蓝卡把三份答案按 `1 → 2 → 3` 合成一段听写。分片数量是教学例，不是固定产品值。
- 脚注限定范围：`Translate` 和 `Rewrite` 各用一个请求，不走这条分片路线。

### 公式

$$
D=J(p_1,p_2,p_3)
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $D$ | 按原话顺序合回的一段听写 | 本步右侧结果 |
| $p_i$ | 第 $i$ 片清理后的答案 | 本步构造的三个请求 |
| $J$ | 按分片顺序连接答案的函数 | `compose.JoinParts` |

### 代入图上的数

| 要算的量 | 算式 | 结果 |
|---|---|---:|
| 分片请求 | $1\\rightarrow3$ | 3 个 |
| 有序结果 | $J(p_1,p_2,p_3)$ | 1 段 |

连接时会跳过空答案，并按原分片后的空格、换行或段落边界处理间隔。并行处理可以改变完成先后，不能改变交付顺序。

### 何时分片，草稿怎样出现

只有 `Transcribe` 调用这条分片路线。整句语言变化可以在任意长度分片；超过 `LongWords = 300` 时也会分片，`PieceWords = 300` 是软上限，无法继续切分的长单元可以超过它。

满足远端并行路径条件时，最多同时处理 4 片，但草稿只发布到第一个尚未完成的分片。流式草稿最多每 `40ms` 发布一次，所以较晚完成的分片不会插到较早分片前面。

### 接下来

分片让失败的影响缩小到一片。下一步看某一片失败时，其他片和整段结果怎样继续。

### 源码出处

公开基线同第 1 步。

- 只有 `Transcribe` 分片、各片共享 system：`Voxt/internal/compose/pieces.go:72-100`。
- 分片阈值、语言边界与按序连接：`Voxt/internal/compose/pieces.go:18-27,102-190`。
- 远端最多四片并行、草稿按序发布：`Voxt/internal/session/cleanup_together.go:14-21,42-103`。
- 流式发布间隔：`Voxt/internal/session/write.go:17-18`；`Voxt/internal/session/cleanup_together.go:67-74`。

公开性能证据（保留 PR、测量 head、setup 与边界；这些证据块里印出的每个性能对比（箭头两边、加速倍数、有符号差值、百分比列表、更快条数和单点计数）都绑定到 `src/voxt/numbers.ts` 里各自的 `VOXT_PERF_*` 常量，由 `scripts/voxt-perf-check.mjs` 逐条核对；不来自 pinned 代码基线）：

- [PR #4295](https://github.com/sgl-project/sglang-omni/pull/4295)（已关闭；经 [PR #4324](https://github.com/sgl-project/sglang-omni/pull/4324) 集成）：长听写在录音继续时就开始清理。Apple M5 Max、Qwen3-ASR 0.6B 4bit、脚本假 LLM 每答 3 秒、4 分 13 秒英文输入：停止前清理 19 次、停止后 1 次，结果栏显示 Clean-up 4.0 s。评论对真实 App 测量 head 说法不一，不能无争议绑定；这只证明提前调度，不是 remote provider 收益。该行为随 2.1.2 发布（[PR #4338](https://github.com/sgl-project/sglang-omni/pull/4338)）。

公开「停止到出字」证据（按下停止后，会话依次等 ASR Final、整理和投递；每条保留 PR、测量 setup 与边界；这些证据块里印出的每个性能对比（箭头两边、加速倍数、有符号差值、百分比列表、更快条数和单点计数）都绑定到 `src/voxt/numbers.ts` 里各自的 `VOXT_PERF_*` 常量，由 `scripts/voxt-perf-check.mjs` 逐条核对）：

- 基线 [PR #2214](https://github.com/sgl-project/sglang-omni/pull/2214)：第一条本地 streaming ASR 加 LLM 整理的桌面路径。公开 smoke 在 Apple M4/16 GB、Qwen3-ASR 0.6B 4bit 加独立本地 MLX-LM `default_model` 上：一次合成语音的首个非空 live hypothesis 为 2.573 s；另一次 API smoke 测得含启动的 batch ASR 12.531 s、英文整理 1.386 s。测量 head 未记录，统计量为单次值，证据等级 C。
- [PR #3720](https://github.com/sgl-project/sglang-omni/pull/3720)（已合并 `a8625fffd20e` / `ad39fc4f8408`）：去掉首字期限；答案卡随回答变长，可以拖动。
- [PR #3822](https://github.com/sgl-project/sglang-omni/pull/3822)（已关闭，未合并）：语言模型太慢时的 Raw 回退。作为未落地分支保留，不是当前路径。
- 这段等待的词典半边——大词典不再为别名替换拖住整理（[PR #3795](https://github.com/sgl-project/sglang-omni/pull/3795)，经 [PR #3826](https://github.com/sgl-project/sglang-omni/pull/3826) 落地）——连同数字见第 8 章深入讲解。
- [PR #4728](https://github.com/sgl-project/sglang-omni/pull/4728)（仍 OPEN、REVIEW_REQUIRED）：构造 HTTP Final 请求时不再复制 PCM。M5 Pro、Go 1.27.4、`BenchmarkFinalMultipart`、250 ms、3 次取中位：60 秒 PCM 3,861,533 → 9,881 B/op，120 秒 PCM 7,695,096 → 9,877 B/op；52 秒和 156 秒输入在同一 Qwen3-ASR 0.6B 4-bit runtime 上转写逐字节一致。测量 head 和 Before 的 baseline SHA 均未给，这些 allocation 数字不能绑定到具体 commit；证据只覆盖请求构造的 allocation 和文本一致性，不覆盖完整 App 峰值 RSS、GUI 端到端、上传耗时或 Stop-to-text。
- [PR #4727](https://github.com/sgl-project/sglang-omni/pull/4727)（仍 OPEN、REVIEW_REQUIRED）：共享一次 PCM WAV 解码。测量 head `cd6a3afb5bc7`、baseline `0f70d9c7c41c`；Apple M5 arm64、macOS 26.5、Python 3.12.16、NumPy 2.2.6，单线程、采样率一致；666 个不同 reference path、10 次交替 AB/BA、取 10 个 cohort 均值的中位：24 kHz 45.60 → 32.91 µs/clip，离线转 16 kHz 31.30 → 22.57 µs/clip，60 秒拼接 clip 369.54 → 264.44 µs/clip；peak traced bytes 9,600,706 → 3,874,819；waveform 与 fingerprint 逐位一致。这些数字只覆盖 `load_audio` 的 CPU 微基准，不证明 serving 吞吐、WER、GPU、完整 App 延迟或 RSS；float32 分支仍显式复制。
- 未闭环：#4727／#4728 的 same-head 验证、真实 App 与人工 review。两个 PR 仍 OPEN，以上数字都不是已发布结果。

公开「边说边整理」证据（整理曾经要等整段说完才开始，长录音的整理全部堆到停止之后；每条保留 PR、测量 setup 与边界；这些证据块里印出的每个性能对比（箭头两边、加速倍数、有符号差值、百分比列表、更快条数和单点计数）都绑定到 `src/voxt/numbers.ts` 里各自的 `VOXT_PERF_*` 常量，由 `scripts/voxt-perf-check.mjs` 逐条核对；链上各环节的收益不能累加）：

- 这条链从上面 #4295 一条开始。[PR #4324](https://github.com/sgl-project/sglang-omni/pull/4324)（已合并 `779ca5d740af` / `822266d2a19d`）随后重做 early cleanup 的 backlog 与尾部排空。
- [PR #4551](https://github.com/sgl-project/sglang-omni/pull/4551)（已合并 `4e79a66a4ed8` / `34961b7df8fb`）：ASR Final 不再等一个用不上的 Early Cleanup 结果。
- [PR #4552](https://github.com/sgl-project/sglang-omni/pull/4552)（已合并 `5fe39451a4ec` / `2659ce5b5f9d`）：可选的相对停止软期限给等待加了上界；真实 provider 的数字仍未闭环。
- [PR #4592](https://github.com/sgl-project/sglang-omni/pull/4592)（已合并 `76822d084505` / `52aab78e85f1`）：用户还在说话时就开始整理 Transcribe；改后真实模型的数字仍未闭环。
- [PR #4612](https://github.com/sgl-project/sglang-omni/pull/4612)（已合并 `9675a7963a34` / `31808c318bb7`）：speculative cleanup streams 提前展示清理结果。candidate `4f675f06eab5`、baseline `09dc7839e93c`；假 ASR／LLM 加假时钟，6 个场景各 10 次，指标为 Stop→session snapshot 首个 cleaned presentation：1000→300、1000→400、400→300 ms。不是 wall-clock、不是真实 provider、不是 UI，也不是 Stop-to-paste；最终 head 未重测。
- [PR #4618](https://github.com/sgl-project/sglang-omni/pull/4618)（已合并 `f1a4ab43bef4` / `65d2b58193e2`）：整段 HeadStart 在用户说话时就问语言模型。candidate `2fabbaa86add`，早于最终 head：M4 Air、150 条 AASR-Bench clip × 4 = 600 个 session、8 并发、回放 ASR 加真实 Claude Haiku 5.5（thinking off）：Stop-to-insert p50/p90 1199/2425→804/1543 ms，配对中位 −395 ms，95% 区间 [−515, −288]，94/150 更快。不是完整真实 App；最终 head 未重测。
- [PR #4643](https://github.com/sgl-project/sglang-omni/pull/4643)（仍 OPEN、默认关闭）：「边说边整理」可以用本机语言模型跑。测量 head `1468412f5530`：M1 Pro/16 GB、Qwen3-ASR 0.6B 4bit Faster 加 llama.cpp Qwen3-4B Q4_0、5 段 7–39 秒中文回放、两批各 30 sessions/arm：Stop→text 中位 1.69→0.94 s、P90 4.04→3.14 s；共享资源成本同画——ASR Final 中位 0.44→0.48 s、first preview 0.45→0.51 s。
- [PR #4655](https://github.com/sgl-project/sglang-omni/pull/4655)（已合并 `ae0ab9500644` / `6f68205867bb`）：HeadStart candidate 在 ASR Final 交接后保留。仍未闭环：late candidate 出现率、复用率、额外请求成本和 Stop-to-text/insert。
- [PR #4709](https://github.com/sgl-project/sglang-omni/pull/4709)（已合并 `9e0504c830f6` / `84ba2fa96f15`，APPROVED；25 SUCCESS / 19 SKIPPED / 2 FAILURE，两个早期 mac-ci-gate FAILURE 保留在案）：至少两个 Early Cleanup job 未发布时，不再等 finalized worker 的 join。真实 backlog、cancellation 和 stop-to-TTLC workload 未测；合入不等于性能验收。
- [PR #4063](https://github.com/sgl-project/sglang-omni/pull/4063)（已合并 `b6517f081313` / `c49c4328241c`）：Transcribe 和 Translate 的回答边到边流进答案卡。
- 失败回退：[PR #4722](https://github.com/sgl-project/sglang-omni/pull/4722)（仍 OPEN、REVIEW_REQUIRED；当前 head `9f5c7edc72c8`）在 live 整理失败后把整段听写切成小块重清。A＝main `84ba2fa96f`，B＝main 加本改动，两臂均 Remote、concurrent、max in flight 4；同一 95 秒中文听写、注入首次 live cleanup 失败、idle M1 8 GB MacBook Air、ABABAB、3 pairs 取中位、stop-button 参考：Stop→首段清理文字 11.41→1.90 s、Stop→清理完成 27.13→15.84 s、requests 5→12；全文相似度 0.980–0.986、评测差 0.91%–2.46%，第三 pair 总时间只省 1.75 s。B 的精确测量 SHA、provider 和模型名未给，不能写成当前 head 的 same-head benchmark。
- 未闭环：#4592 改后真实模型、#4552 真实 provider、#4709 真实 backlog、#4722 的 same-head 与真实 App；#4643 仍 OPEN 且默认关闭。

## 第 6 步 · 一片失败时保留原话

> **一句话：** 整理听写的一片清理失败时，这片保留识别原话，其他片仍可清理，整段以降级状态完成。

### 图上是什么

- 画面按顺序形成：三片逐一落定——第 1 片清理成功，第 2 片失败，第 3 片清理成功——随后出现合回计数与结束状态。
- 第 1、3 片是蓝色，清理成功后保留 `清理结果 1` 和 `清理结果 3`。
- 第 2 片是橙色，清理失败后保留 `识别原话 2`。三片仍按第 5 步的顺序合回。
- `DONE` 表示会话结束；`ProblemLLM` 记录语言模型失败，`Degraded = true` 表示结果中仍有未清理的原话分片。
- 这是构造的一片失败示例，不是真实模型调用。已选定的结果不会被迟到的答案替换。

### 公式

$$
D=J(c_1,r_2,c_3)
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $D$ | 按顺序合回的一段结果 | 本步的有序结果 |
| $c_i$ | 第 $i$ 片的清理结果 | 本步第 1、3 片 |
| $r_2$ | 第 2 片保留的识别原话 | 本步构造的失败分片 |
| $J$ | 按分片顺序连接答案的函数 | 第 5 步的 `compose.JoinParts` |

### 代入图上的数

| 要算的量 | 算式 | 结果 |
|---|---|---:|
| 合回的分片 | $2+1$ | 3 片 |
| 有序结果 | $J(c_1,r_2,c_3)$ | 1 段 |

一片失败不会把其他成功片也改回原话。失败的错误仍向上传递，所以最终是带 `ProblemLLM` 的降级 `Done`，不是无警告的成功。

### 其他原文出口

用户手动 Skip 或配置的软截止时间到达时，可以选择整段识别文字，这两个分支不设置 `ProblemLLM`。软截止时间从 Stop 起算，只有完成并发布时间都严格早于截止点的清理候选才能胜出；一旦选择原文，迟到的候选不能改写结果。

这里的「识别原文」是进入整理前的文本，已经过适用的词典别名替换，不一定等于历史里保存的原始 `Raw`。取消则是另一种结束状态，不交付迟到结果。

### 接下来

整理听写可以带着原话分片降级完成。翻译和改写的输入角色不同，下一步比较它们的重试与失败出口。

### 源码出处

公开基线同第 1 步。

- 分片失败保留该片识别文字：`Voxt/internal/session/cleanup.go:399-431`；`Voxt/internal/session/cleanup_together.go:77-103`。
- `Done + ProblemLLM + Degraded` 的形成：`Voxt/internal/session/cleanup.go:204-224`。
- Skip、软截止时间和统一选择点：`Voxt/internal/session/cleanup.go:162-224`；`Voxt/internal/session/cleanup_manager.go:29-45,47-132`。
- 原文与词典替换的边界：`Voxt/internal/session/cleanup.go:64-77`。

## 第 7 步 · 翻译重试，改写不交付指令

> **一句话：** 翻译疑似回显时追加一次 strict 请求；改写的普通失败不会把口述指令当成交付结果。

### 图上是什么

- 画面按顺序形成：先演翻译的回显、strict 重试、仍是回显与证据、`FAILED` 出口，再演改写的请求失败与 `FAILED` 出口。
- 左卡限定为选区 `Translate`。回答重复 “Good morning.”，先进入一次 `STRICT` 重试。本例最终仍是回显，并且有明确的语言不匹配证据，所以以 `FAILED` 结束，不插入文字。
- 右卡限定为普通 `Rewrite` 请求失败。“Make it shorter.” 是改写指令，不是可以交付的正文，因此口述原文回退次数为 0，同样不插入文字。
- 两条路径都是构造示例。语音 `Translate` 的跳过和超时另有出口，不能拿左卡概括所有翻译失败。

### 公式

$$
S=1,\qquad B=0
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $S$ | 一次疑似回显后追加的 strict 请求数 | `write` 的翻译回显分支，1 次 |
| $B$ | 普通改写失败把口述指令当结果交付的次数 | `keepSpeech` 只允许语音翻译，0 次 |

### 代入图上的数

| 要算的量 | 算式 | 结果 |
|---|---|---:|
| 选区翻译的 strict 重试 | $S$ | 1 次 |
| 改写口述原文回退 | $B$ | 0 次 |

这两个数字描述不同机制，不能相加成统一的失败重试次数。

### 回显判断不是质量评测

`Untranslated` 检查规范化后的原文重复、未放在括号里的完整原文，以及文字系统证据。括号里的原名、语言中立的名称、数字和含混的拉丁文字有例外或证据不足的情况。

如果 strict 请求自身失败，Voxt 保留第一次回答。只有最终仍像回显，并且 `LanguageMismatch` 也给出明确证据时，才以 `ErrNotTranslated` 硬失败；它不是对翻译质量的完整判断。

### 其他失败出口

语音 `Translate` 手动 Skip 后以 `Done` 交付识别原话，不设置问题；超时后也以原话交付，但带降级 `ProblemLLM`。选区翻译超时和其他普通翻译失败走 `Failed`，答案卡提供重试，不插入文字。

`Rewrite` 没有可用模型或普通请求失败时分别走 `ProblemNoLLM` 或 `ProblemLLM`。用户在答案卡流式回答期间停止时，已有草稿留在卡中，不插入；这也不是把指令当结果。

### 接下来

失败会阻止交付，但回答成功返回也可能不完整。下一步看长度截断为什么强制进入答案卡。

### 源码出处

公开基线同第 1 步。

- 回显后的 strict 重试、保留首次回答和最终失败条件：`Voxt/internal/session/write.go:219-265`。
- 回显与语言不匹配启发式：`Voxt/internal/compose/translate.go:40-79,136-187`。
- 语音翻译的 Skip、超时和其他写失败：`Voxt/internal/session/write.go:156-164,184-187,239-286,418-430`。

## 第 8 步 · 截断回答只进答案卡

> **一句话：** 翻译或改写达到模型长度上限时，已有文字进入答案卡供检查，不会未经查看就插入或替换。

### 图上是什么

- 画面按顺序形成：截断回答先填入模型卡，再进入答案卡，随后出现结束状态与 0 次未查看插入。
- 左卡是构造的翻译回答 “大家早上…”。`finish_reason = “length”` 表示模型因长度上限停止，省略号表示回答可能不完整，不是原回答里的三个点。
- 右卡是一张答案卡，保留已经收到的文字，让用户先检查，再决定如何使用。
- 会话状态是 `Done`，问题是 `ProblemTruncated`，`Degraded = true`。它不是第 7 步的请求失败 `Failed`。
- 未查看就插入的次数为 0；不完整回答既不能直接插入，也不能覆盖原选区。

### 公式

$$
C=1,\qquad U=0
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $C$ | 接收这份不完整回答的答案卡数 | `write` 的截断分支强制 `ReasonCard`，1 张 |
| $U$ | 这份截断回答未经查看就插入或替换的次数 | 截断分支禁止直接交付，0 次 |

### 代入图上的数

| 要算的量 | 算式 | 结果 |
|---|---|---:|
| 不完整回答的去向 | $C$ | 1 张答案卡 |
| 未查看就插入 | $U$ | 0 次 |

这两个数字不是回答字数或 token 上限。本章没有虚构模型长度配置；`length` 是模型返回的结束原因，代码据此选择安全出口。

### 为什么不是失败，也不能直接交付

请求已经成功返回部分内容，所以最终状态是带降级问题的 `Done`，不是 `Failed`。但模型没有宣告正常完成，部分句子可能只写了一半；直接插入会把不完整文字交给用户正在使用的应用，覆盖选区还可能丢掉完整原文。

这条规则位于 `write`，只覆盖 `Translate` 和 `Rewrite`。卡片开关原本关闭、选区原本可以直接替换，都不能绕过截断后的强制答案卡。第 7 步的失败重试和这里的截断处理是两种不同出口。

### 接下来

答案卡挡住了未经查看的交付。下一章继续看焦点、密码框、粘贴确认和剪贴板恢复怎样决定文字能否安全落地。

### 源码出处

公开基线同第 1 步。

- `length` 的含义与截断判断：`Voxt/internal/llm/llm.go:130-136`；`Voxt/internal/session/write.go:341-345,397-415`。
- 强制答案卡、`Done + ProblemTruncated + Degraded`：`Voxt/internal/session/write.go:276-286`；`Voxt/internal/session/session.go:119-122`。
- 公开测试确认截断翻译不插入、不覆盖并进入答案卡：`Voxt/internal/session/write_test.go:123-134`。
