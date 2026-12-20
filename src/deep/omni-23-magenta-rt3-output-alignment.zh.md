## 第 1 步 · 两种输出摆法，一样长

> **一句话：** 同样九帧输入得到两个 360 ms 输出；content 对齐在 A0–A2 前放六个零帧，A3–A8 没有格子可放。

### 图上是什么

- Magenta RT3 把一段音乐变成伴奏。每次 `POST /v1/chat/completions` 请求送一整段音乐，返回一个伴奏文件。请求 1 选择 `STREAM`；请求 2 不选，得到 `CONTENT`。音乐和其他设置相同。`output_alignment` 选择回答的位置，`STREAM` 和 `CONTENT` 是两个选项。
- 一帧是 40 ms 声音，每格放一帧。At 是本节给由输入帧 t 算出的伴奏起的标记。输入行有编号 0 到 8 的九帧，共 360 ms。
- stream 行把 A0 到 A8 留在各自格子。A0 是首份真实回答，不是被丢弃的 priming 输出。蓝色色块表示回答卡。请求未选择对齐方式时使用 content。它默认移六格，让伴奏延后于输入。content 行先出现六个 `0` 卡；零卡的声音值全是零，所以是静音，灰色色块表示这些卡。
- 动画随后把 A0、A1、A2 复制到 content 的第 6、7、8 格。末相的 stream 行里，A3 到 A8 用橙色虚线框标出，因为 content 的九格没有它们的位置。CONTENT 提示旁的橙色虚线色块标出这个状态。它们不会追加到文件后面。
- 两个输出行都有九帧，都是 360 ms。content 以六个零帧开头，开头静音共 240 ms，随后是真实回答 A0–A2。只有三个回答有目标格。

### 公式 · 仅限本步的九帧例子

这些等式只描述台上 $N=9$、$L=6$ 且 $N>L$ 的情况，不要套到更短的输入。

$$D=N\times F=9\times40\ \mathrm{ms}=360\ \mathrm{ms}$$

$$S=L\times F=6\times40\ \mathrm{ms}=240\ \mathrm{ms}$$

$$X=L\times F=6\times40\ \mathrm{ms}=240\ \mathrm{ms}$$

$$K=N-L=9-6=3$$

| 符号 | 是什么 | 图上的值 | 从哪来 |
|---|---|---:|---|
| $N$ | 输入帧数，也是每个输出的格数 | 9 | 公开离线测试 |
| $F$ | 一帧的时长 | 40 ms | `docs/cookbook/magenta_rt3.md:3,33` |
| $D$ | 任一输出的时长 | 360 ms | $N\times F$ |
| $L$ | content 对齐新增的零帧数 | 6 | `CONTENT_LEAD_FRAMES` |
| $S$ | 六个零帧构成的开头静音 | 240 ms | $L\times F$ |
| $X$ | content 额外移位和公开播放延迟 | 240 ms | $L\times F$ |
| $K$ | 有 content 目标格的回答数 | 3 | $N-L$ |

### 代入图上的数

| 数量 | 代入 | 结果 |
|---|---|---:|
| stream 输出时长 | $9\times40\ \mathrm{ms}$ | 360 ms |
| content 输出时长 | $9\times40\ \mathrm{ms}$ | 360 ms |
| content 开头静音 | $6\times40\ \mathrm{ms}$ | 240 ms |
| content 额外移位 | $6\times40\ \mathrm{ms}$ | 240 ms |
| 复制进 content 的回答 | $9-6$ | A0、A1、A2 |
| 没有目标格的回答 | $9-3$ | A3–A8 |

返回的 content 文件开头有 240 ms 静音。输入和 CONTENT 同时从 0 ms 播放时，CONTENT 前 240 ms 是静音，随后真实回答 A0 开始。这段延迟就是公开的对齐规则；At 标记回答由哪一帧输入算出，不表示回答会在那一帧输入旁边播放。

### 公开证据与边界

公开离线测试构造两个 `StagePayload` 输入，没有发送 HTTP 请求。测试使用九帧，检查 stream 和 content 输出的形状都为 `(9, 1920, 2)`，并检查 content 第 0–5 格都是零。它还把 content 第 6–8 格与 `live[1:4]` 的前三份真实回答帧逐一比较（`test_offline_alignment.py:66-81`）。HTTP 路线和每次响应一个文件的画法来自 `docs/cookbook/magenta_rt3.md:75-103`。

engine 的 `outputs[0]` 是静音 priming，`align_output(output[1:], …)` 把它丢弃（`engine.py:159-165`；`offline.py:217`）。A0 是 `live[1]`，即首份真实回答，不是那个 priming 输出。cookbook 的「7 个静音帧」说法描述 realtime 播放延迟，与这个固定的离线测试不一致。本章以固定测试为准：返回的 content 文件先有六个静音帧，共 240 ms，然后是 A0–A2。

另一个三帧 `align_output` 测试返回三个静音帧，共 120 ms，没有复制任何回答（`test_offline_alignment.py:84-87`）。这个短输入例子不在上面的代入公式范围内，不会产生 240 ms 静音或负数回答数。

`align_output` 在 stream 模式原样返回输入。在 content 模式，它分配同样形状的零张量，只把第 6 格以后放得下的回答复制进去（`offline.py:158-169`）。台上用 A0–A8 标记这些帧，让复制关系可见；测试本身不会打印这些标记。

**本次深入讲解不展开：** 原始 priming 输出、额外的 flush 帧和 `output[1:]` 都没有画在本步。第 2 步用它们解释输出为什么保持这个固定形状。这里没有运行 Python 测试、服务器、模型或 GPU。

### 接下来

第 2 步保留同样九格，展开复制操作。它先分开被丢弃的静音 primer 与真实回答 A0，再说明 content 对齐为什么只复制 A0–A2，也不把文件接长。

以下来源位于 `sglang-omni@2fcc90876403dc35c801c28983109fe604983c69`：`docs/cookbook/magenta_rt3.md:3,33,37,75-103`；`sglang_omni/models/magenta_rt3/engine.py:159-165`；`sglang_omni/models/magenta_rt3/offline.py:38-44,158-169,172-226`；`tests/unit_test/magenta_rt3/test_offline_alignment.py:30-44,66-87`。

## 第 2 步 · 丢掉 primer，再复制放得下的回答

> **一句话：** engine 的十份输出经 `output[1:]` 丢掉静音 primer P 后剩九份；content 只把 A0–A2 复制进预先分好的九格。

### 图上是什么

- 第 1 步用了九帧音乐。本步展开它们背后的工作：一个空输入帧接在九帧音乐后，engine 因此调用十次。engine 晚一次调用才回答每个输入，所以空输入帧能取回对最后一帧音乐的回答 A8。它不会成为返回文件里的第 11 份输出。
- 原始 engine 行依次是 P 和 A0–A8。P 是 primer，也就是 engine 的第一份静音输出。它的灰卡与下方零卡共用静音颜色，蓝卡表示真实回答。
- `output[1:]` 表示 P 之后的每张卡。P 被切片丢弃时保留灰色，再加中性删除线。下一行依次收到 A0–A8：十份原始帧变成九份。
- CONTENT 先分出九格。六张灰色零卡填入第 0–5 格，留下三格放真实回答。A0、A1、A2 依次进入第 6、7、8 格，目标卡逐张变蓝。台上算式是 `6 静音 + 3 回答 = 9`。
- 复制结束后，A3–A8 逐张变成橙色虚线卡。它们还留在上一行，但 CONTENT 没有它们的目标格。九个输出格保持不变，不会增加第十格，也不会在末尾接更多帧。
- 收尾问题回指十次 engine 调用：更短的请求调用次数更少，它能和另一个请求共享哪些调用？

### 公式 · 仅限本步的九帧例子

$$E=N+F=9+1=10$$

$$T=E-P=10-1=9$$

$$K=\max(T-L,0)=\max(9-6,0)=3$$

| 符号 | 是什么 | 图上的值 | 从哪来 |
|---|---|---:|---|
| $N$ | 音乐输入帧数 | 9 | 第 1 步与公开离线测试 |
| $F$ | 用来取回最后回答的空 flush 输入帧数 | 1 | `offline.py:85-145`；`test_offline_alignment.py:30-44` |
| $P$ | 被切片丢弃的静音 primer 数 | 1 | `engine.py:159-165`；`offline.py:217` |
| $E$ | 含 primer 的原始 engine 输出数 | 10 | $N+F$ |
| $T$ | `output[1:]` 之后的帧数 | 9 | $E-P$ |
| $L$ | content 开头留给静音的格数 | 6 | `CONTENT_LEAD_FRAMES` |
| $K$ | 开头空格后能放下的真实回答数 | 3 | $\max(T-L,0)$ |

### 代入图上的数

| 操作 | 代入 | 结果 |
|---|---|---|
| 原始 engine 调用 | 9 帧音乐 + 1 个空输入 | 10 次调用、10 份输出 |
| 切片 | `output[1:]` | P 离开，A0–A8 留在九格 |
| content 分配 | 对这九帧执行 `zeros_like` | 九个目标格 |
| 复制长度 | $\max(9-6,0)$ | 三份回答 |
| 复制来源 | `source[:3]` | A0、A1、A2 |
| 复制目标 | `dest[6:]` | 第 6、7、8 格 |
| 没有目标格的回答 | A3–A8 | 六份回答 |

P 的中性删除线表示被切片去掉，橙色虚线框表示 A3–A8 没有 content 目标格。蓝色始终表示真实回答，灰色始终表示静音。

### 图外验算

另一个三帧 `align_output` 测试使用 $T=3$、$L=6$，所以 $K=\max(3-6,0)=0$。它的 content 结果只有三个静音帧，没有复制回答。这个短输入例子没有画在台上，用来检查复制长度为什么不会小于零（`test_offline_alignment.py:84-87`）。

### 公开证据与边界

`prepare_request` 在整段音乐帧后分配一个全零 flush 帧。公开测试也通过拼接 `torch.zeros(1, FRAME_SAMPLES, 2)` 构造同样形状（`offline.py:85-145`；`test_offline_alignment.py:30-44`）。engine 的第一帧只给 encoder 做准备并输出静音（`engine.py:159-165`）。空输入帧后的最后一次调用产生对最后一帧音乐的回答。

`generate_batch` 保存全部十份原始输出，再调用 `align_output(output[1:], …)`，在两种对齐之前都先去掉 P（`offline.py:172-217`）。stream 对齐原样返回这九帧。content 对齐分配 `zeros_like(stream_output)`，只复制第 6 格以后放得下的来源帧（`offline.py:158-169`）。公开测试确认输出都是九帧、前六帧为零，且 content 第 6–8 格等于 `live[1:4]`（`test_offline_alignment.py:66-81`）。

**本次深入讲解不展开：** WAV 序列化。这里没有运行 Python 测试、服务器、模型或 GPU。

### 接下来

第 3 步给一个请求九帧音乐，给另一个请求三帧。它会展示两个请求共享哪些 engine 调用、较短请求何时离开，以及两个对齐输出为什么保持不同长度。

以下来源位于 `sglang-omni@2fcc90876403dc35c801c28983109fe604983c69`：`sglang_omni/models/magenta_rt3/engine.py:159-165`；`sglang_omni/models/magenta_rt3/offline.py:85-145,158-169,172-226`；`tests/unit_test/magenta_rt3/test_offline_alignment.py:30-44,66-87`。

## 第 3 步 · 共享调用，分开输出

> **一句话：** 三帧请求与九帧请求共享第 0–3 次调用，然后离开；合批共调用 engine 十次，两个输出仍分别有三帧和九帧。

### 图上是什么

- 这是两个非空请求组成的构造例。L 有九帧音乐，S 有三帧。每个请求各加一个空 flush 帧，也就是用来取回最后回答的全零音频帧。因此 L 调用 10 次，S 调用 4 次。
- 每一列都是一次 engine 调用，仍有这一帧的请求一起参与。蓝卡表示两个请求共享调用。第 0–3 次调用有 L 和 S，第 4–9 次调用只有 L，用橙色标出。灰色虚线卡表示 S 已结束，不再提供输入。
- 输出不会把 S 补成 L 的长度。S 有四份原始输出，L 有十份。每个请求各自丢掉 primer 并应用自己的对齐方式，最后 S 留下三帧，L 留下九帧。
- 最后的对照用同一把尺画出分开的 14 个调用格和合批的 10 个调用格。分开生成需要 $10+4=14$ 次 engine 调用，合批需要 $\max(10,4)=10$ 次。原始结果是一个请求在一次调用后得到的输出。14 份原始结果一份也没有少，对齐输出仍是 9 个 L 帧和 3 个 S 帧。台上没有声称节省时间或加快速度。
- 两份对齐输出各自返回所属请求。收尾问题跟着 L：它的九个对齐帧怎样变成调用方下载的 WAV 文件？

### 公式 · 两个非空请求

对请求 $i$，$N_i$ 是音乐帧数。flush 增加 $F=1$ 个输入帧，之后的切片去掉 $P=1$ 份 primer 输出。

$$C_i=N_i+F=N_i+1$$

$$B=\max(C_L,C_S)=\max(10,4)=10$$

$$A=C_L+C_S=10+4=14$$

$$G=A-B=14-10=4$$

$$O_i=C_i-P=N_i$$

请求 $i$ 参与第 $f$ 次调用，当且仅当 $f<C_i$。

| 符号 | 是什么 | 图上的值 | 从哪来 |
|---|---|---:|---|
| $N_i$ | 请求 $i$ 的音乐帧数 | $N_L=9$，$N_S=3$ | 构造例 |
| $F$ | 每个请求的空 flush 输入帧数 | 1 | `offline.py:85-145` |
| $P$ | 每个请求丢掉的 primer 输出数 | 1 | `engine.py:159-165`；`offline.py:217` |
| $C_i$ | 请求 $i$ 的调用数和原始输出数 | $C_L=10$，$C_S=4$ | $N_i+F$ |
| $B$ | 合批后的 engine 调用数 | 10 | $\max(C_L,C_S)$ |
| $A$ | 分两次生成的 engine 调用数 | 14 | $C_L+C_S$ |
| $G$ | 合批后减少的 engine 调用数 | 4 | $A-B$ |
| $O_i$ | 请求 $i$ 的对齐输出帧数 | $O_L=9$，$O_S=3$ | $C_i-P$ |

### 代入图上的数

| 数量 | 代入 | 结果 |
|---|---|---:|
| L 调用 | $9+1$ | 10 次 |
| S 调用 | $3+1$ | 4 次 |
| 共享调用 | 第 0、1、2、3 次 | 4 次 |
| 只有 L 的调用 | 第 4、5、6、7、8、9 次 | 6 次 |
| 分开 engine 调用 | $10+4$ | 14 次 |
| 合批 engine 调用 | $\max(10,4)$ | 10 次 |
| 减少的 engine 调用 | $14-10$ | 4 次 |
| 数据行结果 | 合批前后都是 $10+4$ | 14 份 |
| L 对齐输出 | $10-1$ | 9 帧 |
| S 对齐输出 | $4-1$ | 3 帧 |

### 公开证据与边界

`prepare_request` 给每段录音追加一个全零 flush 帧（`offline.py:85-145`）。`generate_batch` 按每个请求自己的 `frame_count` 分配输出张量。循环到最大帧数停止，`positions` 只保留满足 `frame_count > frame` 的请求，`engine.step` 也只接收这些数据行。每份结果仍写回所属请求的输出格（`offline.py:172-214`）。

所有数据行关闭后，代码对每个请求分别执行 `align_output(output[1:], …)`。切片去掉一份 primer，两种对齐方式都保持剩余帧数（`offline.py:158-169,215-217`）。返回输出不会向最长请求补齐。

公开测试合批的是两个九帧请求，不是一个九帧请求和一个三帧请求（`test_offline_alignment.py:30-44,66-81`）。这里的不同长度调用顺序按循环和过滤条件推导，不是公开测试结果或计时结果。

空 payload 列表在这里没有合批结果，因为 `max(frame_counts)` 会抛出 `ValueError`。零音频帧的录音在生成前就会被拒绝。空 flush 帧是全零音频帧，不是空 payload 列表（`offline.py:121-145,194`）。

**本次深入讲解不展开：** WAV 序列化和 HTTP 音频响应。第 4 步会跟着 L 的九个对齐帧走完这些转换。这里没有运行 Python 测试、服务器、模型、GPU 或计时测量。

### 接下来

第 4 步保留 L 的九个对齐帧，算出 PCM16 数据字节、WAV 文件头和 base64 字符串，最后由调用方解码出 `accompaniment.wav`。

以下来源位于 `sglang-omni@2fcc90876403dc35c801c28983109fe604983c69`：`sglang_omni/models/magenta_rt3/engine.py:159-165`；`sglang_omni/models/magenta_rt3/offline.py:85-145,158-169,172-226`；`tests/unit_test/magenta_rt3/test_offline_alignment.py:30-44,66-81`。

## 第 4 步 · 把帧装进响应

> **一句话：** L 的九个对齐帧有 69,120 字节 PCM16 数据；加上 44 字节文件头得到 69,164 字节 WAV，base64 形式有 92,220 个字符。

### 图上是什么

- 这条链接到第 3 步的同一组九个 L 对齐帧。采样是一次声音测量，立体声有两个声道。在 48,000 Hz 下，一个 40 ms 帧每声道有 $48,000\times0.040=1,920$ 个采样。九帧每声道有 $9\times1,920=17,280$ 个采样。
- `waveform_to_int16` 把对齐波形转换成 PCM16。台上把这些值叫作 16 位整数，并说明一个 bit 是一个 0 或 1，8 bits 是 1 字节，所以每个值占 2 字节。九帧共有 34,560 个 int16 值，即 69,120 字节数据。
- 中转数据到达 `Client`，它是服务器内部的 API 代码使用的工具，不是服务器外的 cookbook 调用方。`Client.set_audio_data` 接收 `audio_waveform_payload`：形状 `[2, 17,280]`、类型 `float32`、采样率 48,000 Hz。float32 用小数保存声音值。这个内部中转 payload 不是 WAV 文件，也不是最终 WAV 的字节布局。
- 同一个服务器内部的 `Client.completion` 调用 `audio_to_base64`。其中的 `encode_wav` 新建交错排列的 PCM16 数据，在 69,120 字节数据前写入 44 字节文件头，得到 69,164 字节 WAV。
- `audio_to_base64` 每三个 WAV 字节写成四个文本字符。这里 $69,164=3\times23,054+2$，所以 23,055 组产生 92,220 个字符，最后一组要补一个 `=`。base64 文本的长度约比 WAV 字节数多三分之一。服务器的非流式 HTTP 处理器把这串字符放进 JSON 响应的 `choices[0].message.audio.data`。
- 服务器外的 cookbook 调用方解码这个字段并写入 `accompaniment.wav`。解码后的文件仍是同一份 WAV 字节；base64 只是传输文本，不是另一种声音格式。
- 最后的交棒保留已经交给外部 cookbook 调用方的 L WAV，再引入**新的构造例 A**，它不是 L。台上追问 A 的数据行关闭后，给 B 留下什么。第 24 章第 1 步回答这个问题；第 2–5 步再展示获取时的重置、当前格覆盖和旧格 mask。

### 公式 · 同一组九帧立体声

$$P=N\times S=9\times1,920=17,280$$

$$V=N\times S\times C=9\times1,920\times2=34,560$$

$$B_{\mathrm{data}}=V\times b=34,560\times2=69,120\ \mathrm{bytes}$$

$$B_{\mathrm{wav}}=H+B_{\mathrm{data}}=44+69,120=69,164\ \mathrm{bytes}$$

$$B_{\mathrm{wav}}=3\times23,054+2$$

$$L_{64}=4\times(23,054+1)=4\times23,055=92,220\ \mathrm{characters}$$

| 符号 | 是什么 | 图上的值 | 从哪来 |
|---|---|---|---:|
| $N$ | L 响应中的对齐帧数 | 9 | 第 3 步 |
| $S$ | 一个 40 ms 帧每声道的采样数 | 1,920 | $48,000\times0.040$ |
| $C$ | 声道数 | 2 | 立体声输出 |
| $P$ | 一个声道的采样数 | 17,280 | $N\times S$ |
| $V$ | 两个声道合计的 PCM16 值数 | 34,560 | $N\times S\times C$ |
| $b$ | 每个 PCM16 值的字节数 | 2 | 16 位 ÷ 8 |
| $H$ | WAV 文件头字节数 | 44 | `client/audio.py:257-279` |
| $B_{\mathrm{data}}$ | PCM16 数据字节数 | 69,120 | $V\times b$ |
| $B_{\mathrm{wav}}$ | 完整 WAV 字节数 | 69,164 | $H+B_{\mathrm{data}}$ |
| $L_{64}$ | base64 字符数 | 92,220 | $4\times(23,054+1)$；补一个 `=` |

### 代入图上的数

| 转换 | 代入 | 结果 |
|---|---|---:|
| 每声道采样数 | $9\times1,920$ | 17,280 |
| PCM16 值数 | $9\times1,920\times2$ | 34,560 |
| PCM16 数据字节 | $34,560\times2$ | 69,120 字节 |
| WAV 文件头加数据 | $44+69,120$ | 69,164 字节 |
| base64 分组 | $69,164=3\times23,054+2$ | 23,055 组，补一个 `=` |
| base64 长度 | $4\times23,055$ | 92,220 个字符，约为 WAV 字节数的 4/3 |
| WAV 头里的字节率 | $48,000\times2\times16\div8$ | 192,000 字节/秒 |
| WAV 块对齐 | $2\times16\div8$ | 4 字节 |

文件头标明 `RIFF`、`WAVE`、PCM 格式 1、两个声道、48,000 Hz、每采样 16 位、字节率、块对齐和 69,120 字节数据大小。文件的 RIFF chunk 大小是 $36+69,120=69,156$ 字节，不计文件最前面的八字节（`client/audio.py:257-279`）。

### 公开证据与边界

`generate_batch` 分别对齐每个请求，调用 `waveform_to_int16`，再用 `keep_channels=True` 调用 `audio_waveform_payload`（`offline.py:216-225`；`engine.py:235-238`）。中转 helper 保留 `[channels, samples]` 形状，记录 `float32`，并附上 48,000 Hz 采样率（`utils/audio_payload.py:23-65`）。源码把 `Client` 明确写成「Internal client used by API adapters」（`client/client.py:120-121`）。它的 `set_audio_data` 按这个形状和类型读出 `chunk.audio_data`，同时记录采样率（`client/client.py:715-741`）。

这个离线例只产生一个音频 chunk，所以同一个服务器内部的 `Client.completion` 把它连同 48,000 Hz 采样率和 `audio_format="wav"` 交给 `audio_to_base64`（`client/client.py:231-241,330-347`）。如果有多个 chunk，会先拼接。`encode_wav` 截断采样范围，转换成 int16，把声道优先的数据转置成交错采样，再写入 44 字节文件头和 PCM16 数据（`client/audio.py:240-281`）。第二次转换说明内部 float32 payload 不能当成最终 WAV 字节。`audio_to_base64` 对编码后的 WAV 字节执行 `base64.b64encode`（`client/audio.py:634-648`）。

请求包含音频模态时，服务器的非流式 HTTP 处理器把 `result.audio.data` 放进 `choices[0].message.audio.data`（`serve/openai_api.py:1101-1120,1132-1147`）。服务器外的 cookbook 调用方读取这个字段，执行 `base64.b64decode`，再写入 `accompaniment.wav`（`docs/cookbook/magenta_rt3.md:75-103`）。

字节数按固定编码器和九帧形状推导。这里没有抓取服务器响应，也没有打印 base64 字符串。算式只检查长度，不检查实际听到的内容。这里没有运行 Python 测试、服务器、模型或 GPU。

### 接下来

现在你可以跟着对齐帧走过服务器内部的 `Client`、PCM16 数据、WAV 文件头、base64 文本、HTTP JSON 字段和外部 cookbook 调用方的 WAV 文件。S 的三帧也走同样的打包路线；台上只用 L 保留一个代入例。

第 24 章第 1 步换用新的构造例 A，不再沿用 L。它展示 A 的数据行释放后 K/V 格仍然保留。第 2–5 步再解释获取时重置什么、B 覆盖哪些当前格，以及 mask 挡住哪些旧格。

以下来源位于 `sglang-omni@2fcc90876403dc35c801c28983109fe604983c69`：`sglang_omni/models/magenta_rt3/offline.py:216-225`；`sglang_omni/models/magenta_rt3/engine.py:235-238`；`sglang_omni/utils/audio_payload.py:23-65`；`sglang_omni/client/client.py:231-241,330-347,715-741`；`sglang_omni/client/audio.py:240-281,634-648`；`sglang_omni/serve/openai_api.py:1101-1120,1132-1147`；`docs/cookbook/magenta_rt3.md:75-103`。
