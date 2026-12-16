## 第 1 步 · 一个语义 codebook 加九个残差 codebooks

> **一句话：** Slow AR 采样 raw，engine 得到 `c0`，Fast AR 补齐九个残差 codes，再由 DAC vocoder 生成声音。

### 图上是什么

- 请求路线是 `preprocessing → tts_engine → vocoder`。本章的 serving 问题是两层 AR 循环怎样复用 KV 并交付声音。
- AR 根据前面的内容选择下一项。帧是一小段声音。code 是模型学到的声音表里的一个编号。
- 主线是 `文字＋参考声音 → Slow raw → Fast residual → DAC vocoder → 声音`。
- 一个语义 codebook 提供 `c0`，表示主要内容。九个学习得到的残差 codebooks 提供 `c1–c9`，补充细节。
- 第 1 相由 Slow AR 为这一帧采样，也就是做一个选择，不是读取一个声音采样点。
- 第 2 相重置 Fast AR 存下的内层工作，并运行 Fast 第 0 次调用；它不新增 code。
- 第 3 相由 Slow 的 raw 选择得到 `sem_id = c0`。第 4 相运行 Fast 第 1–9 次调用，并保留 `Slow raw → 第 0 次调用 → engine c0 → Fast c1–c9` 的完整链。
- 蓝色条目是选出的 codes，淡色条目还在等待。底部卡片计算 22 个生成帧要做多少工作。
- 手机用紧凑布局保留同一组定义、主线、codes 和次数算式，用一行横排 codes 替代两张循环卡和竖排列表。

### 公式

$$
N_{\text{frame}} = N_{\text{Slow}} + N_{\text{Fast}}
$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $N_{\text{frame}}$ | 一帧的 codebook 条目数 | 10 | 第 10 章第 9 步和本步 |
| $N_{\text{Slow}}$ | 由 Slow AR 原始采样得到的条目：`c0` | 1 个语义 codebook | 本步 |
| $N_{\text{Fast}}$ | Fast AR 选出的 `c1–c9` | 9 个残差 codebooks | 本步 |

### 代入图上的数

$$
1 + 9 = 10\ \text{个 codes 组成这一帧}
$$

encoder 的四个倍率是 `2`、`4`、`8`、`8`，把声音缩小 `2 × 4 × 8 × 8 = 512` 倍。quantizer 的两个倍率是 `2` 和 `2`，再缩小 `2 × 2 = 4` 倍。因此，一个 codec 帧代表 `512 × 4 = 2,048` 个声音采样点。每个声音采样点就是波形上的一个声音值。

卡片构造 22 个非结束接受帧。每帧有 2,048 个声音采样点，所以共有 `22 × 2,048 = 45,056` 个声音采样点。按每秒 44,100 个声音采样点计算，对应约 `45,056 ÷ 44,100 = 1.022 秒` 声音。每帧有一次 Slow 采样选择和十次 Fast 调用，即第 0 次加第 1–9 次。因此，这个算例有 22 次 Slow 选择和 `22 × 10 = 220 次 Fast 调用`。

这些数字来自 pinned 源码和构造的接受帧，不含结束工作。本章没有运行模型，也没有测量延迟。

### 接下来

下一步先把参考声音也变成同样的十行表示，再开始生成。

路径缩写：`fish/` = `sglang_omni/models/fishaudio_s2_pro/`；`speech/` = `fish/fish_speech/`；其他路径从 `sglang_omni/` 开始。

出处：`fish/config.py:24-67`；`fish/sglang_model.py:418-510`；`fish/payload_types.py:35-50`；`speech/configs/modded_dac_vq.yaml:3,5,22-29,50`；`speech/models/dac/modded_dac.py:885,913`；`scheduling/audio_vocoder.py:218-223`。

## 第 2 步 · 参考声音变成十行

> **一句话：** 参考 DAC 把声音示例变成十行 codes，vocoder DAC 以后再把同样的表示解码成声音。

### 图上是什么

- 参考声音是一段想让请求模仿的录音。波形表示声音值随时间的变化，一个声音采样点就是一个声音值。
- 构造算例有 1 秒，每秒 16,000 个声音采样点。
- 重采样把它变成 44,100 个声音采样点，时长仍是 1 秒。
- 参考 DAC 把录音编码成 `[10,22]` code 矩阵，交给 Slow prompt。vocoder DAC 以后走反方向，把生成的 codes 解码成声音。
- 这里的 22 个参考帧和第 1 步的 22 个生成帧是两个独立算例，数量相等不是同一请求的要求。
- 补位只填满最后一个不满的帧，改变 tensor 长度，不增加录音时长。
- 蓝格是 codebook 条目，灰框仍表示声音采样点。
- 手机用一条紧凑流程保留同样的采样率、参考矩阵、补位算式和 DAC 去向。

### 公式

$$
F_{\text{ref}} = \left\lceil \frac{R \times T}{S} \right\rceil,\qquad
P = F_{\text{ref}}S - RT
$$

向上取整符号表示：最后一个 codec 帧即使不满，也会补成一个完整帧。

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $F_{\text{ref}}$ | 参考声音的 codec 帧数 | 22 | 本步公式 |
| $R$ | codec 采样率 | 44,100 Hz | 默认 DAC 配置 |
| $T$ | 构造参考声音的时长 | 1 秒 | 本步算例 |
| $S$ | 每个 codec 帧的采样点数 | 2,048 | DAC 的 hop 和量化倍率 |
| $P$ | 最后一帧补入的采样点数 | 956 | 本步公式 |

### 代入图上的数

$$
\left\lceil 44{,}100 \div 2{,}048 \right\rceil = 22\ \text{帧}
$$

$$
22 \times 2{,}048 = 45{,}056
$$

$$
45{,}056 - 44{,}100 = 956\ \text{个补位采样点}
$$

矩阵形状是 `[codebook 行数, 帧数] = [10,22]`。16 kHz 输入是构造值，重采样率和帧尺寸来自默认 codec。

### 缓存边界

`ReferenceEncodeService` 可以跨请求复用相同参考声音的 codes。它保存 CPU tensor 并返回副本。这个成品缓存不保存 Slow AR 或 Fast AR KV。

### 接下来

第 3 步把这些 codes 和要朗读的文字一起放进 Slow AR prompt。

路径缩写：`fish/` = `sglang_omni/models/fishaudio_s2_pro/`；其他路径从 `sglang_omni/` 开始。

出处：`fish/stages.py:249-376,425-490`；`scheduling/reference_encoder.py:344-413`；`fish/fish_speech/models/dac/modded_dac.py:885-913,964-988`。

## 第 3 步 · Slow AR 读取声音 prompt 并采样 raw

> **一句话：** Slow AR 读取普通文字和参考 codes，再为首个生成帧采样得到 raw `semantic_token`。

### 图上是什么

- Slow AR 是外层循环，每次沿声音时间轴走一帧。
- 目标文字变成普通 tokens。22 个参考帧占 22 个标记位置。
- 每个参考位置由 code 0 提供语义 token。高亮的一列表示十行 codec codes 都落在这个相同位置。
- 台上写出位置 $j$ 的合并：一份文字 embedding 加十份 codec embeddings，再除以 $\sqrt{11}$。因此是 $1+10=11$ 份 embeddings 进入一个 Slow 输入，不是十一个时间位置。
- 橙色输出是 Slow AR 为首个生成帧采样得到的 raw `semantic_token`。第 4 步再由 raw token 得到 `c0`。
- 手机在 raw 输出卡上方保留同一位置、11 份 embeddings 和 $\sqrt{11}$ 公式。

### 公式

embedding 是模型读取一个 token 或 code 时使用的一串数。在标记的参考位置，Slow 输入是

$$
x_j = \frac{e_{\text{text}}(c_{0,j}) + \sum_{r=0}^{9} e_r(c_{r,j})}{\sqrt{11}}
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $x_j$ | 参考帧 $j$ 的 Slow AR 输入 | 本步 |
| $c_{r,j}$ | 参考帧 $j$ 的第 $r$ 行 code | 第 2 步的 `[10,22]` 矩阵 |
| $e_{\text{text}}(c_{0,j})$ | code 0 形成的语义 token 的文字 embedding | `tokenizer.py` |
| $e_r(c_{r,j})$ | 第 $r$ 行 code 的 codec embedding | `audio_decoder.py` |
| $\sqrt{11}$ | 一份文字 embedding 加十份 codec embeddings 的缩放 | `audio_decoder.py:597-612` |

### 代入图上的数

参考声音有 $j=1\ldots22$ 个位置。每个位置合并 $1+10=11$ 份 embeddings。普通目标文字位置不做这份 codec 求和。

完整 prompt 把参考文字和语义位置放进 system 块，目标文字放进 user 块，`<|voice|>` 放进 assistant 块。本步图把它简化成两个看得见的输入。

### 接下来

Slow AR 的 raw 选择开启一帧。第 4 步先运行 Fast 第 0 次调用，重置内层 KV 并接收 Slow hidden state；随后 engine 得到 `c0`，再运行 Fast 第 1–9 次调用。

路径缩写：`fish/` = `sglang_omni/models/fishaudio_s2_pro/`；其他路径从 `sglang_omni/` 开始。

出处：`fish/tokenizer.py:53-73,94-162`；`fish/model_runner.py:288-356`；`fish/fish_speech/models/text2semantic/audio_decoder.py:597-612`。

## 第 4 步 · Fast AR 补齐内层九个残差行

> **一句话：** Fast AR 接收 Slow hidden state，选出九个残差 codes，再把十行 codes 交给 DAC vocoder。

### 图上是什么

- Fast AR 是内层循环，只在一个音频帧里工作。
- Slow AR 先采样得到构造的原始 `semantic_token = 151,680`。
- hidden state 是 Slow 为这一帧算出的一串数。Fast 第 0 次调用重置内层 KV，通过 `project_in` 接收这份 hidden state，不选择 vocoder code。
- engine 随后算出 `sem_id = c0 = 151,680 − 151,678 = 2`。减去的 151,678 是这个 checkpoint 的语义 token 起点，不是所有模型通用的常数。
- engine 保存留给下一次 Slow 输入的 raw、派生的 `c0` 和 Fast 的九个残差行。DAC vocoder 去掉 raw，只读 `c0 + c1–c9` 这十行 codes。
- Fast 第 1–9 次调用分别从九个学习得到的残差 codebooks 里各选一个 code。
- 橙色是 Slow 原始 token，蓝色是送进 DAC vocoder 的十行，vocoder 把它们变成声音。
- 手机保留同一个 raw 数值、仅限本 checkpoint 的减法、保存的十一行和送进 vocoder 的十行。

### 公式

对一个非结束帧：

$$
raw = B + c_0,\qquad c_0 = raw - B
$$

$$
N_{\text{Fast}} = 1 + 9 = 10
$$

$$
N_{\text{engine}} = 1 + 1 + 9 = 11
$$

$$
N_{\text{DAC}} = 1 + 9 = 10
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $raw$ | Slow AR 在语义词表里的原始 `semantic_token` | 下方出处列表 |
| $B$ | 附加语义词表起点，这个 checkpoint 是 151,678 | 下方出处列表 |
| $c_0$ | 从 $raw$ 得到的 `sem_id`，即语义 DAC code | 本步公式 |
| $N_{\text{Fast}}$ | 本帧 Fast 调用数，包含第 0 次 | Fast 循环 |
| $N_{\text{engine}}$ | 保存行数：一个原始 token 加十个 DAC codes | 下方出处列表 |
| $N_{\text{DAC}}$ | 去掉 $raw$ 后送入 vocoder 的行数 | 下方出处列表 |

### 代入图上的数

$$
151{,}680 - 151{,}678 = 2 = sem\_id = c_0
$$

raw 数值是构造的，151,678 是这个 checkpoint 的起点。一次 Slow 选择得到一个 code 0，九次 Fast 选择得到 code 1–9。第 0 次 Fast 调用提供上下文，不增加一行，所以一共是十次 Fast 调用和十一行保存结果。原始 `semantic_token` 和派生的 `sem_id` 两行都会保存。

### 接下来

第 5 步跟着这些 codes 进入下一个 Slow 帧，比较两层循环分别记住什么。

路径缩写：`fish/` = `sglang_omni/models/fishaudio_s2_pro/`；其他路径从 `sglang_omni/` 开始。

出处：`fish/sglang_model.py:294-300,418-510`；`fish/payload_types.py:35-50`；`fish/streaming_vocoder.py:88-106`；`fish/fish_speech/tokenizer.py:19-37`；`fish/request_builders.py:133-137`。

## 第 5 步 · 两层循环记住不同的状态

> **一句话：** Slow 采样后，Fast AR 在残差调用前清空内层 KV，Slow AR 则保留之前的帧。

### 图上是什么

- 第 1 相把上一帧的 raw token 和全部十个 DAC codes 送回下一次 Slow 输入和前向计算。前向就是计算这一帧。KV 是第 1 本第 3 章讲过的注意力 key、value。
- 第 2 相按一条顺序展开：Slow 采样 raw，Fast 第 0 次调用重置内层 KV 并接收 Slow hidden state，engine 得到 `c0`，再运行 Fast 第 1–9 次调用。新的内层 KV 只覆盖本帧的 0–9 位置。
- 第 3 相让 Slow KV 保留本请求的 prompt 和之前接受的帧。
- 第 4 相展示另一种 CPU 成品缓存。`ReferenceEncodeService` 把编码后的参考 codes 存成 CPU tensors，并返回副本；这不是注意力 KV。
- 第 5 相先定义 radix 前缀 KV 是相同 prompt 共享的注意力工作，`extra_key` 是全部十行参考 codes 的指纹。随后构造参考 A 和 B：两者的 `c0 = 2` 相同，`c1–c9` 不同，因此指纹不同，不共享前缀。C 和 D 则有相同的十行 codes 和共享前缀，可以复用缓存的前缀 KV。
- 第 6 相逐出同一个共享前缀，第 7 相重算，并保留完整的 `CACHED → EVICTED → RECOMPUTED` 路径。key 匹配不保证缓存命中。
- 手机保留同样的相位顺序和状态变化，用省略号显示 `c0`、前两个和最后一个残差值；桌面和下方算式列出全部十行。

### 公式与代入图上的数

$$
x_{f+1}=\frac{e_{\text{text}}(raw_f)+\sum_{r=0}^{9}e_r(c_{r,f})}{\sqrt{11}}
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $x_{f+1}$ | 下一个 Slow 位置的输入 embedding | 本步反馈构造 |
| $f$ | 已完成帧的编号 | 本步 |
| $raw_f$ | 上一帧保存的原始 `semantic_token` | 第 4 步 |
| $c_{r,f}$ | 上一帧第 $r$ 行的 DAC code，第 0 行是 `sem_id` | 第 4 步 |
| $e_{\text{text}}$ | 原始语义 token 的 embedding | tokenizer 和 model runner |
| $e_r$ | 第 $r$ 行的 codec embedding | `audio_decoder.py` |
| $\sqrt{11}$ | 一份文字加十份 codec embeddings 的缩放 | 下方出处列表 |

一个完成帧返回 $1+9=10$ 个 DAC codes。下一个 Slow 位置把这十份 codec embeddings 和原始语义 token embedding 合并，沿用第 3 步的 $1/\sqrt{11}$ 规则。

构造的参考 A = `[2, 11, 22, 33, 44, 55, 66, 77, 88, 99]`，B = `[2, 12, 23, 34, 45, 56, 67, 78, 89, 100]`。第一行是 `c0`，其余是 `c1–c9`。只有 `c0` 变成 prompt token，但 `ref_vq_fingerprint` 会把每行的形状和字节都写入 `extra_key`。只对 `c0` 做指纹会错误地把 A 和 B 当成同一前缀。

完整顺序是：下一次 Slow 输入和前向计算 → Slow 采样 raw → Fast 第 0 次调用（重置内层 KV 并接收 Slow hidden state）→ engine 得到 `c0` → Fast 第 1–9 次调用。新的 Fast KV 不读上一帧的 Fast 位置。

### 四种复用范围

| 保存内容 | 保存多久、谁来读 | 谁保存 |
|---|---|---|
| Fast 注意力 KV | 本帧的 0–9 位置；残差调用读取，下一次 Slow 采样后重置 | Fast AR |
| Slow 注意力 KV | 本请求的 prompt 和之前接受的帧；下一个 Slow 位置读取 | SGLang |
| 跨请求 radix 前缀 KV | `extra_key` 和前缀相同且仍在 cache 时可共享；逐出后重算 | SGLang |
| 参考 code 成品 | `ReferenceEncodeKey` 选中匹配的参考编码；调用者拿到 CPU 副本 | 参考声音服务 |

### 图外背景

十行参考 codes 和共同前缀相同且仍在 cache 里时，即使目标后缀不同，也能复用这段前缀；`model_runner.py:324-344` 实际处理 `req.prefix_len`。台上的 C/D 算例固定目标后缀，没有画这组对照。

### 接下来

第 6 步跟随同一个循环走到 EOS、长度用尽和中止三个出口。

路径缩写：`fish/` = `sglang_omni/models/fishaudio_s2_pro/`；`decoder/` = `fish/fish_speech/models/text2semantic/`；其他路径从 `sglang_omni/` 开始。

出处：`fish/model_runner.py:62-100,148-191,324-344`；`fish/sglang_model.py:365-382,484-488`；`fish/request_builders.py:65-78,160-168`；`scheduling/reference_encoder.py:344-413`；`decoder/audio_decoder.py:597-612`；`decoder/audio_decoder.py:394-411`；`decoder/audio_decoder.py:505-526`；`decoder/audio_decoder.py:547-595`。

## 第 6 步 · 三种停止方式

> **一句话：** EOS 和长度用尽可以返回已接受的帧，中止会拦截仍待交付的输出。

### 图上是什么

- 上限卡先定义 `M` 是生成 token 上限、`P` 是 prompt token 数、上下文总共容纳 4,096 tokens，`−1` 是留下一个 token 空位。随后写出 `请求默认 = 1,024`、`实现上限 = 2,048` 和 `上下文余量 = max(4,096−1−P,1)`，再代入构造的 `P = 1,000` 得到 `M = 1,024`。这个上限不是接受帧数。
- 这是同一输入 R 的三次独立运行，request id 不同。R_EOS、R_LENGTH 和 R_ABORT 是互斥分支，不是一个请求里先后发生的事件。
- R_EOS 中，Slow 返回 `<|im_end|>`。统一 decode 仍先执行 Fast 的 codebook 循环，collector 才看到结束 token。collector 丢掉这个结束帧，只追加之前的非结束帧。
- 每条分支都展示共同的 `Slow → Fast → collector` 主线。R_LENGTH 到 M 停止，保留之前接受的帧，并写 `finish_reason="length"`。
- R_ABORT 在 `abort_state` 记录 id 并清理流状态，随后 `cleanup_aborted_request` 在可选 callback 后返回。这条本地路径没有 ACK 或 `task.cancel`。待送输出被拦截，已交付 chunks 无法收回。
- 最后一张卡定义 accepted：collector 追加到结果里的帧。Slow 和 Fast 可以算出一个永远不会被接受的结束帧。
- 同一卡片构造同时触发：abort 已记录时，EOS 和上限也同时成立。abort 过滤器跳过待处理的消息和输出。本章不声明 EOS 与长度谁决定最终状态。
- 手机先展示当前分支，再回收三条分支，在纵向阅读预算内保留同样的上限、cleanup 终点和同时触发矩阵。

### 停止副作用矩阵

| 构造的触发条件 | 先生效的机制 | 副作用 |
|---|---|---|
| abort 已记录，EOS 和上限同时成立 | abort 在待处理消息和输出之前过滤 | 跳过待处理工作；`abort_state` 清理状态，随后 cleanup 返回。不声明最终状态优先级 |
| EOS 和上限同时成立，没有 abort | collector 检查到达它的 EOS | Fast 已运行；结束帧不追加，之前接受的帧保留。这里不断言最终状态 |
| 只有上限 | 调度器的生成预算 | 到 M 停止；之前接受的帧写 `finish_reason="length"` |

### 公式

$$
M = \min(M_{\text{request}},2048,\max(4096-1-P,1))
$$

| 符号 | 是什么 | 算例大小 | 从哪来 |
|---|---|---:|---|
| $M$ | 有效生成预算 | 1,024 tokens | 本步公式 |
| $M_{\text{request}}$ | 请求上限 | 默认 1,024 | `payload_types.py:39` |
| $P$ | prompt token 数 | 构造值 1,000 | 本步算例 |
| $4096-1-P$ | 预留一个 token 后的上下文空间 | 3,095 | engine 预算规则 |

### 代入图上的数

$$
4096 - 1 - 1000 = 3095
$$

$$
M = \min(1024,2048,3095) = 1024\ \text{tokens}
$$

1,000-token prompt 是构造值，三项限制和请求默认上限来自源码。这个上限限制生成工作，不保证得到 1,024 个接受的声音帧。accepted 指 collector 追加到结果里的非结束帧。

立即遇到 EOS 会得到零个接受帧。结果适配会报「generated no audio codec tokens」，不返回空声音。中止不能收回已经交付的 chunks。

### 边界验算 · 图外

这些是构造的公式检查，不是台上新增请求。`P=0` 时，余量是 `max(4,096−1−0,1)=4,095`，所以 `M=min(1,024,2,048,4,095)=1,024`。`P=4,095` 时，原始余量为 0，`max(0,1)=1`，所以 `M=1`。`P=5,000` 时，原始余量为 `−905`，仍由下限得到 `M=1`。

### 接下来

第 7 步跟随接受的帧进入流式 vocoder 的重叠窗口。

路径缩写：`fish/` = `sglang_omni/models/fishaudio_s2_pro/`；其他路径从 `sglang_omni/` 开始。

出处：`fish/model_runner.py:48-76`；`fish/sglang_model.py:418-510`；`fish/request_builders.py:148-167,192-202,233-248`；`fish/engine_builder.py:87-100`；`fish/payload_types.py:35-50`；`scheduling/streaming_simple_scheduler.py:161-183,200-207,290-299`；`tests/unit_test/fishaudio_s2_pro/test_tts.py:486-531,616-673`。

## 第 7 步 · 流式窗口有重叠

> **一句话：** 流式 vocoder 重读旧帧并保留一小段声音尾巴，用来连接每个新窗口。

### 图上是什么

- 一个独立于第 6 步三条分支的新构造请求有 90 个接受帧。窗口 0 读 40 个新帧，窗口 1 读 20 个旧帧加 45 个新帧，窗口 2 读 20 个旧帧加 5 个新帧。
- 窗口 0 交付 `(40F−512)` 个新采样点，并留下 512 点给下一窗口。
- 窗口 1 在交付前去掉了重读的重叠段。交叉混合让旧的 512 点尾巴淡出，同时让重叠段里重算的 512 点淡入。随后交付 `512 点混合 + (45F−512) 新声音 = 45F`，再留下新的 512 点尾巴。其余重读声音被丢弃。
- 窗口 2 做同样的交叉混合，交付 `512 点混合 + 5F 新声音`，并释放尾巴，不再留下一段。
- 512 点尾巴是未结束窗口留给交叉混合的输入，不是固定播放延迟。
- 两种布局都在交付算式前定义 $F$ 是一个 codec 帧的 2,048 个声音采样点，并说明 20 个旧帧是重读上下文。手机先展示当前窗口，再回收三个窗口的交付算式和尾巴变化。

### 公式与代入图上的数

| 窗口 | 解码输入 | 实际交付 | 尾巴与交叉混合 |
|---|---|---|---|
| 窗口 0 | 40 个新帧 | $(40F-512)$ 新声音 | 没有旧尾巴；留下 512 |
| 窗口 1 | $20+45=65$ | $512$ 点混合 $+(45F-512)$ 新声音 $=45F$ | 旧尾巴 + 重算 512；留下新 512 |
| 窗口 2 | $20+5=25$ | $512$ 点混合 $+5F$ 新声音 | 旧尾巴 + 重算 512；释放 |

$$
40 + 65 + 25 = 130\ \text{帧输入}
$$

$$
20 + 20 = 40\ \text{帧旧内容被再次解码}
$$

$$
(40F-512)+45F+(5F+512)=90F
$$

| 符号 | 是什么 | 本例大小 | 从哪来 |
|---|---|---:|---|
| $F$ | 一个 codec 帧代表的声音采样点 | 2,048 | 第 2 步的默认 DAC 几何 |
| $N_{\text{in}}$ | 一个窗口读取的帧数 | 40、65、25 | 构造的 90 帧流和默认窗口规则 |
| $N_{\text{new}}$ | 该窗口到达的新帧数 | 40、45、5 | 最多 45 新帧规则下的构造到达 |
| $N_{\text{out}}$ | 该窗口输出的采样点 | $40F-512$、$45F$、$5F+512$ | 输出和交叉混合规则 |
| $512$ | 留给下一窗口的声音尾巴采样点 | 512 | 默认流式窗口值 |

多出的 40 帧输入是重复工作，不是额外输出。`decode_stream_window` 从 `delta_audio` 中去掉重叠段。`apply_stream_crossfade` 把旧尾巴和重叠段末尾重算的 512 点混合，其余重读声音被丢弃。留下的每段 512 点尾巴代表 512 ÷ 44,100 ≈ 11.6 ms 用于交叉混合的声音，不是固定播放延迟。

较小的后续窗口可以更早交付每一段新声音，但也要更频繁地重读 20 帧上下文。这是机制上的取舍，不是 Fish 的实测延迟结果。

### 接下来

第 8 步比较逐请求的流式窗口和已完成请求的非流式 batch 路径。

路径缩写：`fish/` = `sglang_omni/models/fishaudio_s2_pro/`；其他路径从 `sglang_omni/` 开始。

出处：`scheduling/audio_stream.py:65-148,151-239,242-333`；`scheduling/audio_vocoder.py:116-182`；`fish/request_builders.py:276-298`。

## 第 8 步 · 合并已完成请求，再裁切

> **一句话：** 非流式 vocoder 把已完成请求补成一次调用，再恢复每份输出的长度。

### 图上是什么

- 请求 A 和 B 已完成第 3–5 步的同一组 Dual-AR 循环。
- 收尾先回收同一帧的 `raw + c0 + c1–c9`。Slow 提供 raw，engine 得到 c0，Fast 第 1–9 次调用提供残差行。第 0 次调用提供上下文但不选 code，所以共有十次 Fast 调用和十一行保存结果。Slow KV 跨帧保留，Fast KV 在每次 Slow 采样后重置；去掉 raw 后，十行送进 vocoder。
- A 有 90 帧，B 有 40 帧。engine 结果有十一行，vocoder 去掉 Slow 原始行后读取十行。
- 蓝条是真实 code 帧，灰条是给 B 补的 50 帧。
- 补位形状出现前，台上先写 `保存 11 行 − raw = 10 行 vocoder codes` 和 `[batch, code 行数, 帧数]`。因此 `[2,10,90]` 表示两个请求、十行 vocoder codes 和 90 个补位后的帧。
- 一次 `[2,10,90]` vocoder 调用返回两份输出，裁切去掉 B 的补位，每个请求拿到自己的波形。
- 默认最多收集八个已完成请求，额外请求最多等待 2 ms。流式窗口仍逐请求运行。
- 收尾卡片预告流式消息顺序：`窗口 0 声音 → 窗口 1 声音 → 窗口 2 声音 → 结果`，并追问哪些消息离开、顺序是什么。
- 手机用紧凑行保留 A 和 B、去掉 raw、三个轴、补位、裁切、同一帧回收和流式窗口交接，数值不变。

### 公式与代入图上的数

$$
[2,10,90] = [\text{batch},\text{vocoder code 行数},\text{帧数}]
$$

$$
T_{\text{batch}} = \max(T_A,T_B) = \max(90,40) = 90
$$

$$
T_{\text{pad},B}=90-40=50\ \text{帧}
$$

$$
A:\ 90 \times 2{,}048 = 184{,}320\ \text{个采样点}
$$

$$
B:\ 40 \times 2{,}048 = 81{,}920\ \text{个采样点}
$$

$$
184{,}320 \div 44{,}100 \approx 4.18\ \text{秒}
$$

$$
81{,}920 \div 44{,}100 \approx 1.86\ \text{秒}
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $T_A,T_B$ | A 和 B 完成后的帧数 | 构造教学请求 |
| $T_{\text{batch}}$ | 共享的补位时间长度 | 本 batch 最长请求 |
| $T_{\text{pad},B}$ | 调用后从 B 裁掉的补位 | $T_{\text{batch}}-T_B$ |

两个帧数是构造值，batch 上限和收集等待是默认值。这些算式描述形状，不是耗时。

### 接下来

第 9 步回到第 7 步的流式请求 R，跟随它的三段声音进入 outbox，再看最终结果。

路径缩写：`fish/` = `sglang_omni/models/fishaudio_s2_pro/`；其他路径从 `sglang_omni/` 开始。

出处：`scheduling/audio_vocoder.py:194-224`；`scheduling/streaming_simple_scheduler.py:311-390,434-480`；`fish/stages.py:522-552`。

## 第 9 步 · 声音段先于最终结果离开

> **一句话：** 流式请求先逐窗送出声音，最后发送模态和采样率，并在存在时附上用量和结束原因。

### 图上是什么

- 本步回到第 7 步的构造请求 R。它有 90 个接受帧，仍按窗口 0、1、2 处理。R 是一个请求，不是三个请求。
- outbox 是离开 scheduler 的消息队列。result 是关于这条请求的最终说明。modality 是输出种类，这里是声音。usage 是 token 和时间计数。问号表示可选字段，只有值存在时才出现。
- `type="stream"` 标记送出的一段声音。窗口 0 送出 `40F−512` 个采样点，窗口 1 送出 `45F`，窗口 2 送出 `5F+512`。这些算式来自第 7 步。
- outbox 保持这个顺序：窗口 0 声音、窗口 1 声音、窗口 2 声音，最后是 `type="result"`。最终结果总有 `modality` 和 `sample_rate`，只有值存在时才附 `usage` 和 `finish_reason`。
- 第 0 相还没有消息离开。第 1–3 相各增加一段声音消息。第 4 相增加最终结果，并保留完整顺序。
- 收尾卡片写出 `D = 已交付` 和 `H = 已播放`，追问声音在播放前还能在哪里等待。
- 手机上，当前消息卡逐相变化，最后回收三段声音和最终结果。

### 公式与代入图上的数

$$
M_1 = \operatorname{stream}(40F-512)
$$

$$
M_2 = \operatorname{stream}(45F)
$$

$$
M_3 = \operatorname{stream}(5F+512)
$$

$$
M_1 \prec M_2 \prec M_3 \prec R_{\text{final}}
$$

这里 $\prec$ 表示「在 outbox 里更早出现」。$F$ 是第 2 步的 2,048 个声音采样点。$M_1$、$M_2$、$M_3$ 是三段声音消息，$R_{\text{final}}$ 是同一请求 R 的最终结果。

台上共有 $3+1=4$ 条离开的消息：三段声音，随后一个最终结果。结果不是第四段声音。它必有 `modality` 和 `sample_rate`；`usage` 和 `finish_reason` 是可选字段，本例没有断言 R 一定有这两项。

`on_stream_done` 先送出剩余声音，再追加最终结果。如果此前从未流出声音，另一个回退路径会对完成的 payload 整体解码；本例不走那条路径。

### 接下来

第 10 步使用与第 12 章第 1 步相同的 2.5 秒构造旧回答，比较已交付和已播放位置，分开仍在服务器排队与已经交给客户端的声音。

路径缩写：`fish/` = `sglang_omni/models/fishaudio_s2_pro/`；其他路径从 `sglang_omni/` 开始。

出处：`scheduling/audio_vocoder.py:80-182`；`scheduling/streaming_simple_scheduler.py:618-695`；`scheduling/pipeline_state.py:403-429`；`fish/streaming_vocoder.py:71-86`。

## 第 10 步 · 交付不等于播放

> **一句话：** 同一段构造旧回答有 500 ms 仍在服务器队列，另有 800 ms 已交付但未在客户端播放。

### 图上是什么

- 这是与第 12 章第 1 步相同的 2.5 秒构造旧回答，不再使用 R 的 4.18 秒。
- `G = 2.5 秒` 是已生成声音，`D = 2.0 秒` 是已交付给客户端连接的声音，`H = 1.2 秒` 是 player 报告已播放的声音。
- 三根条共用一把时间尺。蓝条是生成、交付和播放的声音。橙色是仍在服务器队列的 `G − D = 500 ms`，红色是已交付但客户端未播放的 `D − H = 800 ms`。
- 第 0 相显示 G，第 1 相加入 D，第 2 相加入 H。第 3 相加入两段差距和算式。第 4 相追问服务器还能删什么，以及什么已经离开队列。中性描边标出当前机制，不复用红色的客户端未播放含义。
- 手机用一条紧凑时间线保留同样三个位置、一把尺、两段颜色和算式，并标明这是独立于第 9 步 R 的新回答。

### 公式

$$
Q = G - D,\qquad U = D - H
$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $Q$ | 已生成但仍在服务器队列的声音 | 500 ms | 本公式 |
| $G$ | model 已生成的声音 | 2,500 ms | 构造算例 |
| $D$ | 已交给客户端连接的声音 | 2,000 ms | 构造算例 |
| $U$ | 已交付但还没播放的声音 | 800 ms | 本公式 |
| $H$ | 客户端报告已播放的声音 | 1,200 ms | 构造算例 |

### 代入图上的数

$$
2{,}500 - 2{,}000 = 500\ \text{ms}
$$

$$
2{,}000 - 1{,}200 = 800\ \text{ms}
$$

橙色的 500 ms 仍在服务器队列。红色的 800 ms 已离开那个队列，正在客户端等待。交付记录声音已经交给客户端连接，但不能证明扬声器已经播放。

### 接下来

第 12 章第 1 步沿用同一构造旧回答和同一组位置，开始处理打断：哪些排队工作能由服务器删除，哪些已交付声音收不回？

出处：`sglang_omni/pipeline/session_delivery.py:65-75,106-148`；`sglang_omni/pipeline/session_graph.py:212-232`。
