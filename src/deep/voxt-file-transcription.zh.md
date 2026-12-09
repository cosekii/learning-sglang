## 第 1 步 · 两条路线

> **一句话：** 听写把文字放进光标；图里这段录音变成存在磁盘上的文字文件。两条都用 Voxt 和语音模型，但文件路线不打开听写 session。

### 图上是什么

- 左栏是**听写**：麦克风和 helper 送来的声音，经过一次听写 session，最后变成光标处的文字，并可能写一条历史记录。
- 右栏是**文件**：你录好的一场会议，标着「1 小时的声音 · 在磁盘上」，经过 `Voxt transcribe`，最后变成存在磁盘上的文件文字；这个文件的 SRT 和 TXT 两种格式在第 8 步展示。
- 一个橙色描边随相位沿文件这一列往下移动：先套在录音文件上，再套在文件里的文字上，跟着文字走。它标的是当前相位在讲哪一站，不是第二条路线。
- 下面几行：一小时的会议是 3,600 秒的声音，本来就在文件里；解码就是展开成原始声音，有 115.2 MB，约 29 张手机照片，第 2 步会算这笔账；两条都用 Voxt 和语音模型；文件路线没有听写 session 和历史记录。

### 为什么是另一条路线

区别在于结果去哪里、由什么开始。听写是为光标抓一段声音；录音本来就已经是一个文件，想要的结果是保存下来的文字。图里这次把它写成磁盘上的文件；第 9 步会看到同样的文字也可以直接打印，不生成文件。这个文件之后用来存档、当字幕播放，或交给脚本，所以文件路线不写历史记录，也不打开听写 session。

长度不是分开的理由。更新日志写明录音已经没有时长限制（`Voxt/CHANGELOG.md:531`），`audio.maxSeconds = 0` 也表示不限时（`Voxt/docs/settings.md:150`）。图上的「一小时会议」（3,600 秒）只是尺度例子，不是听写做不到的上限。

### 一小时的代价

一个数就能说明文件为什么在识别之前就这么重：

$$ B = T \times f_s \times b $$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $T$ | 声音时长 | 3,600 秒，图上的「一小时会议」 |
| $f_s$ | 每秒采样数 | 每秒 16,000 个，`asr.SampleRate`，`asr/asr.go:32` |
| $b$ | 每个采样的字节 | 2 B，16 位 PCM |
| $B$ | 解码后的字节 | 本步的算式 |

### 代入图上的数

| 量 | 算式 | 结果 |
|---|---|---|
| 一小时解码后的声音 | $3{,}600 \times 16{,}000 \times 2$ | 115,200,000 B = 115.2 MB |

第 2 步用构造的八秒文件再算一遍，并加上 44 字节 WAV 头。

### 图外推导 · 未画出

| 量 | 值 | 算式 |
|---|---|---|
| 每张 4 MB 的手机照片 | 28.8 ≈ 29 张 | $115.2 \div 4$；每张 4 MB 的比较出自第 2 步，本步图上未画 |

### 代码里的两条路

`runTranscribeCLI` 只把命令参数、标准输出、标准错误、socket 路径和一个解码函数交给 `transcribeCLI`（`Voxt/transcribe_cli.go:35-39`）。命令本身不做听写，也不碰历史。听写只在 `Privacy.KeepHistory` 开启时写历史，默认开启；关闭时不写（`Voxt/internal/session/run.go:572-576`、`Voxt/internal/settings/settings.go:373-380`）。应用一侧的 `fileRecognizer` 直接调用 `asr.Recognize`（`Voxt/transcribe_socket.go:84-87`），没有经过 `session` 的整理、交付和历史写入。

### 接下来

文件先要变成语音模型能读的声音。第 2 步讲解码。

## 第 2 步 · 解码成 PCM

> **一句话：** 命令让 macOS 的 `afconvert` 把文件转成 16 kHz、单声道、16 位 PCM，放进一个临时 WAV。

### 图上是什么

- 左边橙色框是输入的 `talk.m4a`，标着 8 秒。
- 中间蓝色框是 Mac 声音工具；图上写 `16 kHz · 单声道 · 16 位`，精确命令在下面。
- 右边蓝色框是临时文件 `audio.wav`。
- Mac 声音工具下面有一条细条，随相位从半满涨到满，表示八秒正在解码、临时文件还没完整。
- 下面是字节算式；8 秒的两行把 256 KB 比作「比一张手机照片小」，再下面两行算一小时的大小。

### 解码命令和字节数

`decodeAudio` 先 `os.Stat` 文件，再建临时目录，运行：

```sh
/usr/bin/afconvert -f WAVE -d LEI16@16000 -c 1 talk.m4a audio.wav
```

然后读回 WAV，用 `asr.ReadWAV` 取出 PCM（`Voxt/transcribe_cli.go:111-139`）。`LEI16` 是 little-endian 16 位整数，`@16000` 是 16 kHz，`-c 1` 是单声道。`asr.SampleRate` 就是 16000（`Voxt/internal/asr/asr.go:32`）。

$$ \text{PCM bytes} = T \times f_s \times b,\qquad \text{WAV bytes} = \text{PCM bytes} + 44 $$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---|---|
| $T$ | 音频时长 | 8 s | 构造的例子 |
| $f_s$ | 采样率 | 16,000 次/秒 | `asr.SampleRate`，`asr/asr.go:32` |
| $b$ | 每个样本的字节数 | 2 B | 16 位 PCM |
| 44 | WAV 文件头 | 44 B | WAV 格式 |
| PCM bytes | 解码后的声音 | 256,000 B | 本步算式 |
| WAV bytes | 临时 WAV 的大小 | 256,044 B | 本步算式 |

### 代入图上的数

| 量 | 算式 | 结果 |
|---|---|---|
| PCM | $8 \times 16{,}000 \times 2$ | 256,000 B |
| WAV | $256{,}000 + 44$ | 256,044 B |
| 时间 | $8 \times 16{,}000 \times 2 \div 32{,}000$ | 8 s（回到原时长） |
| 一小时会议 | $3{,}600 \times 16{,}000 \times 2$ | 115,200,000 B = 115.2 MB |
| 手机照片 | $115.2 \div 4$ | 约 29 张 |

`afconvert` 也能读 mp4、mov 里的声音，所以视频不用先单独抽音轨。`decodeAudio` 的注释写明了这一点（`transcribe_cli.go:111-112`）。

### 接下来

PCM 已经能送进模型了，但模型在运行中的 Voxt 里。第 3 步讲怎么送过去。

## 第 3 步 · 本机 socket 交接

> **一句话：** 命令把一行 JSON 请求和 PCM 通过本机的 `transcribe.sock` 送给运行中的 Voxt；命令一边写 PCM 一边读回复，所以回复可能在最后一块 PCM 传完前就回来。

### 图上是什么

- 上面是命令、`transcribe.sock` 和运行中的 Voxt。socket 上写「只有你的账户」。
- 虚线框上方是默认请求：`{"op":"transcribe","bytes":256000}`。
- 中间上半是往右送的 PCM：一条进度条和字节计数随上传从 64,000 → 128,000 → 192,000 → 256,000 增长。下半是从右边回来的回复；第 1 句的回复在送满 128,000 字节时回来——也就是读完两个 64,000 字节之后——这时后面的 PCM 还在传。
- 虚线框下面说明回复字段：`op` 是要做什么，`segment` 是一句，`done` 加 `count` 表示完成和句数。

### 请求和回复

请求是**一行 JSON**，后面直接跟 PCM：

```json
{"op":"transcribe","bytes":256000}
```

`Request` 有三个字段（`Voxt/internal/fileasr/socket.go:34-39`），但 `Lang` 带 `json:"lang,omitempty"`（`socket.go:38`），`Transcribe` 又直接 `json.Marshal` 这个结构（`socket.go:146`）。没给 `--lang` 时，这个键不在线上；Unmarshal 之后字段是 `""`，应用就用听写的语言提示（`transcribe_socket.go:77-79`）。一行请求最多 4 KiB（`socket.go:25-29`）。

`op` 是动作，这里是 `transcribe`；`bytes` 是 PCM 的长度。回复是**每句一行 JSON**，最后一行是 `done`：

```json
{"segment":{"start":0,"end":3350000000,"text":"Good morning."}}
{"segment":{"start":3400000000,"end":7850000000,"text":"See you at noon."}}
{"done":true,"count":2}
```

`segment` 带一句的起止时间和文字；`done` 表示回复流结束；`count` 是回来的句子数。`Segment` 的时间单位是纳秒，因为 Go 的 `time.Duration` 在 JSON 里就是整数纳秒（`Voxt/internal/fileasr/fileasr.go:26-31`）。

### 为什么不是「传完再开始」

`Transcribe` 在 `socket.go:168-176` 里用一个 goroutine 先写请求行和整段 PCM，主 goroutine 同时读回复。服务端在 `socket.go:131-146` 读到请求行后，`transcribe` 用 `io.LimitReader` 把 PCM 交给 `fileasr.Run`；`Run` 每次读 64,000 字节（2 秒，`fileasr.go:36-37`），边切句边识别。因此一句的回复可以在后面的 PCM 还在上传时回来。图上的两条方向不同的箭头表示的就是这个并行。

$$ \text{reply}_i \text{ can arrive while } \text{uploaded} < \text{Request.Bytes} $$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $\text{reply}_i$ | 第 $i$ 句的回复 | `socket.go:41-46` |
| $\text{uploaded}$ | $\text{reply}_i$ 到达时应用已经收到的 PCM 字节 | `socket.go:168-176`；从 0 到 `Request.Bytes` |
| `Request.Bytes` | 整段 PCM 的字节数 | `socket.go:35-39`，本步 256,000 |
| 64,000 | 每次读的字节数 | `fileasr.go:36-37` |

### 代入图上的数

| 量 | 算式 | 结果 |
|---|---|---|
| `Request.Bytes` | $8 \times 16{,}000 \times 2$ | 256,000 B |
| 一次读取 | $64{,}000 \div 32{,}000$ | 2 s |
| 第 1 句回复到达时的 uploaded bytes | 构造：读完两次 | 128,000 B（4 s），小于 256,000 B |
| 请求行上限 | $4 \times 1{,}024$ | 4,096 B |

### socket 在哪里，谁能打开

socket 名是 `transcribe.sock`，放在应用的数据文件夹里（`socket.go:16-17`）。`historyapi.Listen` 绑定它之后 `chmod` 成 `0600`（`Voxt/internal/historyapi/server.go:101-114`）。它没有网络端口，只有你的账户能打开。命令不需要读你的任何文件夹，只读你给的那个文件。

### 接下来

应用一边收 PCM 一边切句。第 4 步讲停顿怎样结束一句。

## 第 4 步 · 停顿结束一句

> **一句话：** 切句器每 10 ms 看一小片，安静满 450 ms 就结束一句。

### 图上是什么

- 上面的横线是第 1 句的时间范围 0.00–3.35 s；第 2 句在它的讲话（3.70 秒）打开，到 7.85 秒合上。
- 中间的波形蓝色是讲话，灰色是安静。
- 第 1 句讲话在 2.90 秒结束后，橙色条随安静一起变长；到 450 ms 时，第 1 句的右边在 3.35 秒合上。第 2 句要等它的讲话在 3.70 秒来到才打开；它的讲话在 7.40 秒结束，右边随它自己的安静一起长，满 450 ms 在 7.85 秒合上。第 5 步再讲起点往前挪 300 ms 到 3.40 秒。
- 下面两行说：切句器每 10 ms 看一小片；句尾的安静也一起留下。

### 结束条件和切句小片

`Cutter` 的常量在 `Voxt/internal/meeting/cutter.go:9-19`：`cutterFrame = 10 ms`，`cutterSilenceCut = 450 ms`。结束条件是 `c.silence >= cutterSilenceCut`（`cutter.go:70-74`）。这里的 10 ms 是切句器自己的小片；第 3 章说的音频帧是 100 ms，两者不是同一个单位。

$$ \text{cue end} = \text{last speech} + 450\ \text{ms} $$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| last speech | 最后一个超过能量门槛的小片 | `cutterSpeechRMS = 800`，`cutter.go:18` |
| 450 ms | 结束一句的安静长度 | `cutterSilenceCut`，`cutter.go:12` |
| cue end | 这一句结束的时刻 | `finalize`，`cutter.go:119-127`；本步 3.35 s |
| 10 ms | 一个切句小片 | `cutterFrame`，`cutter.go:11` |

### 代入图上的数

| 量 | 值 | 算式 |
|---|---|---|
| 第 1 句讲话结束 | 2.90 s | 构造 |
| 第 1 句结束 | 3.35 s | $2.90 + 0.45$ |
| 第 2 句讲话结束 | 7.40 s | 构造 |
| 第 2 句结束 | 7.85 s | $7.40 + 0.45$ |

### 为什么末尾的安静也留下

`finalize` 的 `End` 是触发结束的那一小片，缓冲里已经包含这 450 ms 安静（`cutter.go:119-127`）。本章把这 450 ms 留在声音里，也留在 SRT 的结束时间里；各 provider 怎么处理尾部静音不在本章范围。图上的 SRT 时间就是按这个 `End` 写的。

### 接下来

句子的起点还有一个规则。第 5 步讲 300 ms 的提前量。

## 第 5 步 · 提前 300 ms 开始

> **一句话：** 新的一句从讲话前 300 ms 开始，这样第一个辅音不会被切掉；停顿结束时，讲话不足 350 ms 的一句会丢掉；录音结尾剩下的部分由 `Flush` 直接交出，不经过这个检查。

### 图上是什么

- 波形和上一步一样：第 1 句 0.00–3.35 s，第 2 句 3.40–7.85 s。第 2 句的右端要等播放头走到才显示；相位 2 时括号右边还开着，最后一相才出现 3.40–7.85 s 标签和右端描边。
- 一条细播放头随相位从左到右扫过波形，这样能在讲话开始前看到 300 ms 的提前量。
- 蓝色块右沿停在 3.70 秒的讲话起点，向左扩 300 ms 把第 2 句的左边界落在 3.40 秒。所以边界是提前量算出来的，不是预先画死的。
- 下面两行：讲话从 3.70 秒开始，句子从 3.40 秒开始；这样保住第一个辅音。

### 起点和最短长度

`pushFrame` 先把当前帧放进环形缓冲，再调用 `startUtterance`（`cutter.go:51-62`、`95-117`）。`startUtterance` 把整个环形缓冲复制进这一句，随后循环又把同一个首个讲话帧追加一次（`cutter.go:62`）。环形缓冲满 300 ms 时，这句里是 290 ms 的更早声音，加上两份首个 10 ms 讲话帧。报出的起点仍是「讲话开始减 300 ms」。

图上画的是两句的时间范围和 300 ms 提前量。350 ms 最短长度、800 讲话阈值（`cutterSpeechRMS`），以及 290 ms 加一份重复帧，都 **没有画在图上**。

短句在 `finalize(end, true)` 里被拒绝：`voicedDur < cutterMinUtterance`（350 ms）时返回 `false`（`cutter.go:119-127`）。这只走停顿结束这条路。文件读完时，`fileasr.Run` 调用 `c.Flush()`（`fileasr.go:67-68`），`Flush` 直接把剩下的缓冲交出来，不调用 `finalize`，也不查 350 ms（`cutter.go:84-92`）。

$$ \text{cue start} = \max(0,\ \text{speech onset} - 300\ \text{ms}),\qquad \text{keep}_{\text{pause}} \iff \text{voiced} \ge 350\ \text{ms} $$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| speech onset | 第一个讲话小片 | `cutterSpeechRMS = 800` |
| 300 ms | 句首提前量 | `cutterPreRoll`，`cutter.go:15` |
| cue start | 这一句开始的地方 | $\max(0,\ \text{speech onset} - 300\ \text{ms})$ |
| voiced | 一句里讲话小片的总长 | `voicedDur`，`cutter.go:28` |
| 350 ms | 停顿结束时一句至少要有的讲话 | `cutterMinUtterance`，`cutter.go:13` |
| $\text{keep}_{\text{pause}}$ | 停顿结束这条路是否留下这一句 | `finalize(end, true)`，`cutter.go:119-127` |

### 图外推导 · 未画出

| 量 | 值 | 算式 |
|---|---|---|
| 第 2 句讲话开始 | 3.70 s | 构造，图上画出 |
| 第 2 句开始 | 3.40 s | $3.70 - 0.30$，图上画出 |
| 停顿结束、只有 200 ms 讲话的一句 | 丢掉 | $200 < 350$，构造，未画出 |
| 录音结尾剩下的 200 ms | 留下 | `Flush` 不查门槛，`cutter.go:84-92`，未画出 |

### 接下来

如果一句话一直说下去，450 ms 的规则永远不触发。第 6 步讲 7 秒上限。

## 第 6 步 · 7 秒上限

> **一句话：** 一句到 7 秒还没有长停顿时，切句器在最后 1 秒里找最安静的 100 ms 切开，剩下的继续当下一句。

### 图上是什么

- 上面两条蓝线是第 1 段 0–6.51 s 和第 2 段 6.51–9 s。
- 桌面写出两句的时间 0–6.51 s 和 6.51–9 s；手机只标 CUE 1 和 CUE 2，不写数字；两边都直接看下面的放大面板。
- 面板把 6.0–7.0 s 这一秒画成一排柱子。桌面上一个 100 ms 窗口宽 64 像素，手机上宽 26 像素。
- 安静窗以外的每一帧都在 800 讲话门限之上，所以这段构造波形凑不满 450 ms 安静，到 7 秒仍是长度上限那条规则先触发。只有 6.45–6.55 秒是安静的。
- 一个蓝色窗口依次停在几个有代表性的 100 ms 窗口上，每个相位停一个：6.10–6.20、6.30–6.40、6.45–6.55、6.46–6.56、6.90–7.00 秒。窗口下面一行读它的 RMS（采样振幅的均方根）。琥珀色窗口记住到现在 RMS 最低的那一个：先到 6.30–6.40，再到 6.45–6.55。6.46 秒窗口和 6.45 秒一样安静，严格 `<` 保留先到的 6.45 秒。
- 灰色虚线标出那个安静窗口的 6.50 秒中点；10 ms 之后的实线就是 6.51 秒的报告切点。
- 下面三行：到 7 秒没有停顿、依次看几个窗口留 RMS 最低的、剩下的 2.49 秒成为下一句。

### 触发和切点

`pushFrame` 在 `end - c.utterStart >= cutterMaxSegment` 且没有触发 450 ms 规则时调用 `cutAtQuietest`（`cutter.go:75-78`）。`cutterMaxSegment` 是 7 秒。`cutAtQuietest` 搜索 `cutterQuietSearch = 1 s`、窗口 `cutterQuietWindow = 100 ms`（`cutter.go:16-17`、`cutter.go:130-147`）。这段构造波形让安静窗以外的每一帧都不低于 `cutterSpeechRMS = 800`（`cutter.go:18`），所以 7 秒前不会出现 450 ms 的连续安静，先触发的是长度上限。代码里候选窗口按 10 ms 一帧移动，严格用 `rms < best` 比较，先到最小值的窗口胜出（`cutter.go:189-199`）；图上停五个代表窗口，好让每个都看得清。

$$ \text{search} = [\,7 - 1,\ 7\,]\ \text{s},\qquad w^* = \arg\min_{w \subset \text{search}} \mathrm{RMS}(w),\qquad \text{cut} = \text{mid}(w^*) $$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| 7 s | 一句的长度上限 | `cutterMaxSegment`，`cutter.go:14` |
| search | 最后 1 秒 | `cutterQuietSearch`，`cutter.go:16` |
| $w$ | 100 ms 的窗口 | `cutterQuietWindow`，`cutter.go:17` |
| $w^*$ | 最安静的窗口 | `quietestCutOffset`，`cutter.go:189-199` |
| RMS | 采样振幅的均方根，$\sqrt{\mathrm{mean}(v^2)}$ | `frameRMS`，`cutter.go:165` |
| cut | $w^*$ 在缓冲区里的中点 | `bestOff + winBytes/2`，`cutter.go:199`；本步 6.51 s |

### 图外推导 · 未画出

| 量 | 值 | 从哪来 |
|---|---|---|
| 连续讲话 | 9 s | 构造，图上画出 |
| 搜索范围 | 6.0–7.0 s | $7 - 1$ 到 $7$，图上画出 |
| 输入里的安静窗 | 6.45–6.55 s | 构造，图上画出 |
| 报告切点 | 6.51 s | 图上画出 |
| 第 1 段 | 0–6.51 s | 切点，图上画出 |
| 第 2 段 | 6.51–9 s | $9 - 6.51 = 2.49$，图上画出 |
| 7 秒时的缓冲区 | 701 帧 | 700 个输入帧，加上首个讲话帧的第二份拷贝，未画出 |
| 缓冲区里的搜索起点 | 第 601 帧 | $701 - 100$，未画出 |
| 缓冲区里的安静帧 | 646–655 | 输入帧 645–654 被重复帧向后挪了一帧，未画出 |
| 最佳偏移 | 45 帧 | $646 - 601$，未画出 |
| 切点算式 | $(601 + 45 + 5) \times 10$ ms | 缓冲区计算，未画出 |

第一个讲话帧被存了两份。`pushFrame` 先把它放进 ring，`startUtterance` 把此时装着这一帧的整个 ring 复制进 `c.buf`，随后 `pushFrame` 又把同一帧追加一次（`cutter.go:51-62`）。多出的这一帧把后面每个采样都往后挪了 10 ms：输入里 6.45–6.55 s 的安静窗落在缓冲区第 646–655 帧。输入到 7 秒时缓冲区有 701 帧，所以 `quietestCutOffset` 从第 601 帧开始搜。安静窗偏移 45 帧，函数再加上半个窗口、5 帧（`cutter.go:179-199`）。报告切点因此是 6.51 s，比输入安静窗的 6.50 s 中点晚一帧。下一段从这个切点开始，到 9 秒还剩 2.49 秒。

切点不是固定的 6.51 s。这一步的安静窗是构造的，真实报告切点跟随最后 1 秒里最安静的那个 100 ms 窗口。`cutAtQuietest` 把切点之后的缓冲留在 `c.buf`，并把 `utterStart` 设成切点（`cutter.go:135-146`）。

之所以要切 cue，是因为长录音一次性识别又慢又占内存。公开的分段识别谱系和实测数字收在第 4 章的深入讲解。

### 接下来

句子切好了，应用把它们逐句送进模型。第 7 步讲识别。

## 第 7 步 · 逐句识别

> **一句话：** Voxt 用 Transcribe 选定的语音模型逐句识别，按顺序返回每句的文字，空文字的句子丢掉。

### 图上是什么

- 上面蓝色宽框是 Transcribe 的语音模型，下面写着它是在设置的 Speech models 里选的。
- 模型正在识别某一句时，框的描边变橙色并加粗；答案回来后回到蓝色。框下的计数随两句答案回来从 0 → 1 → 2。
- 两行分别是第 1 句和第 2 句：左边橙色是时间范围，箭头指向右边中性色框里的文字。
- 最下面一行说：返回空文字的句子会被丢掉。

### 识别器从哪里来

`fileRecognizer` 在主线程读到 Transcribe 的功能模型：`a.featureModel(local.ASR, hotkey.Transcribe)`（`Voxt/transcribe_socket.go:64-67`）。如果没装模型，它返回错误，命令以退出码 4 结束。语言提示这样选：

```go
if languageTag == "" {
    languageTag = p.lang
}
```

`p.lang` 来自 `session.SpeechLang(a.prefs, i18n.Locale())`（`transcribe_socket.go:77-79`）。语言提示告诉模型预期哪种语言，不是要转写的文字。识别本身是 `asr.Recognize(ctx, prov, pcm, languageTag, nil, "", asr.Feed{})`（`transcribe_socket.go:84-87`）。

$$ \text{segments} \le \text{cues} $$

$$ \text{segment only when } \mathrm{trim}(\text{text}) \ne "" $$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| cues | 切句器交出的句子 | 第 4–6 步 |
| `text` | 模型对这一句的返回 | `asr.Recognize` |
| `trim` | 去掉首尾空白 | `fileasr.go:50` |
| segments | 回给命令的句子 | `fileasr.go:53-55` |

### 代入图上的数

| 句 | 时间 | 模型返回 | 是否回给命令 |
|---|---|---|---|
| 1 | 0.00–3.35 s | `Good morning.` | 是 |
| 2 | 3.40–7.85 s | `See you at noon.` | 是 |
| 空句 | — | `""` | 否 |

`fileasr.Run` 对每个 `Utterance` 调一次 `rec`，`strings.TrimSpace` 后为空就 `continue`（`fileasr.go:44-56`）。它按切句顺序处理，所以回复的顺序就是录音顺序；由于传输是并行的，第 1 句的回复可以在第 2 句的 PCM 还在上传时回来（第 3 步）。

### 接下来

每句的文字和时间都齐了，命令要把它们写成文件。第 8 步讲 SRT 和 TXT。

## 第 8 步 · 写成 SRT 或 TXT

> **一句话：** 同样的句子可以写成带编号和起止时间的 SRT，也可以写成每句一行的 TXT。

### 图上是什么

- 左边蓝框是 SRT：每句有编号、`HH:MM:SS,mmm` 格式的开始和结束时间、以及文字。
- 右边橙框是 TXT：只有每句的文字，每句一行。
- 左右两块是同样两句在两种格式下的**预览**。命令每次运行只写其中一种格式（`FormatText` 或 `FormatSRT`），不会两个都写；第 9 步讲那一次输出写入。面板下的一行状态随预览从 SRT 第 1 句、SRT 好，走到 TXT 好。

### 两种格式

`Write` 的循环在 `Voxt/internal/fileasr/fileasr.go:84-99`：

- `FormatText`：`fmt.Fprintln(&b, text)`，每句一行。
- `FormatSRT`：`fmt.Fprintf(&b, "%d\n%s --> %s\n%s\n", i+1, srtTime(s.Start), srtTime(s.End), text)`。
- SRT 的第 1 块和第 2 块之间多一个空行（`i > 0` 时写 `\n`）。

$$ \text{srtTime}(d) = \text{HH}:\text{MM}:\text{SS},\text{mmm} $$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $d$ | 一个 `time.Duration` | `Segment.Start` / `End` |
| `HH` | 小时 | `d / 3,600,000 ms` |
| `MM` | 分钟 | `d / 60,000 ms mod 60` |
| `SS` | 秒 | `d / 1,000 ms mod 60` |
| `mmm` | 毫秒 | `d mod 1,000 ms` |

`srtTime` 把负值截成 0（`fileasr.go:102-104`）。

### 代入图上的数

| 句 | 起止 | 文字 |
|---|---|---|
| 1 | `00:00:00,000 --> 00:00:03,350` | `Good morning.` |
| 2 | `00:00:03,400 --> 00:00:07,850` | `See you at noon.` |

TXT 只有两行：`Good morning.` 和 `See you at noon.`。

### 接下来

句子已经有格式了。第 9 步讲什么时候才打开输出文件。

## 第 9 步 · 识别成功后才打开输出

> **一句话：** 命令先把每一句都识别完；任何一句失败就不打开输出，全部成功后才写一次。

### 图上是什么

- 每个相位都是同一个命令的一次独立运行，而且都从同一个更早只有一句的 `talk.srt` 开始：`1`、`00:00:00,000 --> 00:00:02,000`、`Meeting at noon.`。每相只加一张运行卡、前一张不撤，终相同一屏留下 A、B、C 三种结果。
- 运行 A 在第 1 句识别失败。命令根本没有打开文件，卡片还是那一句旧的。
- 运行 B 成功，一次写盘把整份文件换成新的两句：`Good morning.` 和 `See you at noon.`，96 字节。
- 运行 C 识别成功，但写盘中途失败。卡片是虚线，只显示同一个文件的前 92 字节，截在第 2 句里面。
- 三张卡片下面一条记录条写着每次运行都留下什么：0 条历史、不留录音，各写一行日志。运行 A 那一行因为识别失败是警告级；运行 B、C 写的是正常级，因为运行 C 的写盘失败发生在这行日志之后。

### 为什么识别失败不会创建或覆盖输出

命令先把结果写进内存里的 `bytes.Buffer`。如果识别在中途失败，`err != nil`，函数在打开输出前返回，所以不会创建新文件，也不会覆盖旧文件（`Voxt/transcribe_cli.go:73-87`）。`-o -` 或没有 `-o` 时，它把缓冲区写到标准输出，也不创建文件（`transcribe_cli.go:94-97`）。`-o FILE` 时，识别成功后命令才调用 `os.WriteFile`（`transcribe_cli.go:98-101`）。这个写入不是原子的：写盘失败可能截断旧文件或留下部分新文件，本章不保证所有失败都不留半个文件。记录来自 socket 服务端，它把每次请求的结尾交给 `logFileTranscription`；socket 请求出错时字段不变，但这条记成警告并附上错误；`os.WriteFile` 在 `fileasr.Transcribe` 返回后才执行（`transcribe_cli.go:98-101`），写盘失败到不了这个回调（`Voxt/transcribe_socket.go:90-98`、`Voxt/internal/fileasr/socket.go:98-101`）。本步表格里的 `cli.go` 是 `Voxt/transcribe_cli.go`。

$$ \text{output} = \begin{cases} \text{none} & \text{任一句失败} \\ \text{写标准输出} & \text{成功，无 \texttt{-o} 或 \texttt{-o -}} \\ \text{WriteFile} & \text{成功，\texttt{-o FILE}} \end{cases} $$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| cue | 识别出的一句 | 第 7–8 步 |
| fail | 某一句的识别错误 | `fileasr.go:44-56` |
| buffer | 内存里攒下的全部句子文字 | `transcribe_cli.go:92-93` |
| `-o` | 结果写去哪里；默认是 `-`，即标准输出 | `transcribe_cli.go:43` |
| WriteFile | 唯一一次非原子写盘，只在 `-o FILE` 时发生 | `transcribe_cli.go:98-101` |
| 写标准输出 | `-o` 是 `-` 时，缓冲区写到标准输出 | `transcribe_cli.go:94-97` |
| output | 无输出、标准输出，或那个文件 | `transcribe_cli.go:73-101` |
| 记录 | 历史条数、留下的录音和那一行日志 | `socket.go:90-101` |

### 代入图上的数

| 运行 | 句数 | 失败 | `talk.srt` | 记录 |
|---|---|---|---|---|
| 运行 A | 2 | 1（第 1 句失败） | 不变：更早那份只有一句的文件，49 B | 0 条历史、不留录音、一行日志，警告级 |
| 运行 B | 2 | 0 | 新的两句，一次写盘，96 B | 0 条历史、不留录音、一行日志，正常级 |
| 运行 C | 2 | 0 | 第 2 句中间断掉，92 B 的前缀 | 0 条历史、不留录音、一行日志，正常级 |
| 运行 B 用 `-o -` 或没有 `-o` | 2 | 0 | 不创建文件；SRT 文字写到标准输出 | 与运行 B 相同 |

三个相位是同一个起始文件的三种不同结果，不是一次命令的顺序；每次运行都从同一个 49 字节文件开始，各有自己的记录。一条 SRT 是编号加换行（2 字节），`HH:MM:SS,mmm --> HH:MM:SS,mmm` 这一行（29 字节）加换行，再加文字和换行。后面的句子还多一行空行分隔。旧文件：$2 + 30 + 17 = 49$。新文件：$(2 + 30 + 14) + 1 + (2 + 30 + 17) = 46 + 50 = 96$。运行 C 写 92 字节：同一段文字截在 `See you at no`，少了 `on.` 和最后的换行，$96 - 4 = 92$。

### 接下来

输出已经写好了。第 10 步看这条路线在 Mac 上留下什么。

## 第 10 步 · 不写历史，不留录音

> **一句话：** 文件路线不写历史记录、不留录音，只写一行不含识别出的文字的日志。

### 图上是什么

- 左边是这次运行的记录：`历史记录 0`、`留下的录音 没有`、`日志里的识别文字 没有`。听写可能写历史，这条路线不写。
- 对应用收下的合法请求，右边是它唯一写下的东西：一行日志，`transcribed a file for the command line: 8s of audio, 2 segments`。
- 两句说明：日志只有长度和句子数，没有识别出的文字；转写处理返回的任何错误把那行变成警告，历史仍是 0；之后的写盘失败两样都不改。

### 代码怎么保证

听写只在 `Privacy.KeepHistory` 开启时写历史，默认开启；关闭时不写（`Voxt/internal/session/run.go:572-576`、`Voxt/internal/settings/settings.go:373-380`）。文件路线的 `fileRecognizer` 直接调用 `asr.Recognize`（`transcribe_socket.go:84-87`），没有调用 `session` 的 `keep()`，所以不写历史记录，也不保留历史 WAV。命令解码时确实会写一个临时 `audio.wav`，返回时删掉临时目录（`transcribe_cli.go:111-139`）。对能解析的请求，完成回调拼一条 `core.LogEntry`，消息是 `fmt.Sprintf("transcribed a file for the command line: %s of audio, %d segments", ...)`（`transcribe_socket.go:90-98`）。这段消息里没有识别出的文字。这是应用自己的诊断日志，不是第 9 章的访问日志；一个 segment 就是一句。`Server.handle` 对每个能解析的请求都调用 `Done`（`Voxt/internal/fileasr/socket.go:92-101`），把处理返回的错误交给它。错误不只有识别失败：Transcribe 没装语音模型时 `fileRecognizer` 返回一个（`transcribe_socket.go:74-76`），它的 provider 起不来时也返回一个（`:80-83`）；上传提前结束时 `transcribe` 也返回一个（`fileasr/socket.go:120-122`）。这些都会把这行记成警告并附上错误（`transcribe_socket.go:95-97`）；历史记录仍然不写，也不留录音。有两种请求到不了 `Done`：格式不对的请求在 `fileasr/socket.go:92-96` 就返回；拨号失败在任何处理跑起来之前就被拒绝（`fileasr/socket.go:140-143`）。写盘错误发生在 `fileasr.Transcribe` 返回之后（`transcribe_cli.go:98-101`），改不了这行。

反例：Voxt 没在运行时，命令在发出任何请求之前就打印 `Voxt is not running. Open Voxt, then run the command again.` 并退出（`transcribe_cli.go:82-85`）。Transcribe 没装语音模型时，请求确实到了应用，那一行日志变成警告，带上缺模型的错误，尽管识别根本没开始（`transcribe_socket.go:74-76`）。

$$ \text{log} = \{\text{audio length},\ \text{segment count},\ \text{error?}\} $$

本步表格里的 `socket.go` 是 `Voxt/transcribe_socket.go`。

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $\text{log}$ | 写进应用日志的那一条 | `core.LogEntry`，`socket.go:90-98` |
| audio length | PCM 字节换算出的时长 | `req.Bytes/2/16000`，`socket.go:53-55` |
| segment count | 回给命令的句子数 | `fileasr.go:53-55` |
| error | 失败时的错误 | `socket.go:95-97` |

### 代入图上的数

| 量 | 算式 | 结果 |
|---|---|---|
| audio length | $256{,}000 \div 2 \div 16{,}000$ | 8 s |
| segment count | 两句的回复 | 2 |
| 日志行 | 时长取整到秒，再接句数 | `transcribed a file for the command line: 8s of audio, 2 segments` |
| error | 这次运行没有 | 不写 |

### 接下来

第 11 步看声音去哪里。

## 第 11 步 · 声音去哪里

> **一句话：** 每句的声音送给 Transcribe 选定的模型：这台 Mac 上的本机模型，或配置的远端服务。

### 图上是什么

- 解码后的声音用一个箭头指向 Transcribe 选定的那个去处。上面一个选择器列出两个选项：这台 Mac 上的本机模型，和远端语音服务。
- 选择器先停在远端服务：箭头指向它，本机模型的框标着未选中。然后它移到本机模型：箭头跟着换过去，远端服务的框也标着未选中。一次只设一个，所以一次运行不会把同一句同时送给两边。
- 最后一行问本机模型的文件怎样到达这台 Mac。

### 模型

`fileRecognizer` 先读 Transcribe 的功能模型（`transcribe_socket.go:64-67`），再用 `a.local.ASR(ctx, p.id)` 拿到这个模型的 provider（`transcribe_socket.go:80`）。模型可以装在本机，也可以配置成远端服务；`docs/transcribe.md` 的 Privacy 一节写的是：声音去 Transcribe 的音频去的地方，本机模型或远端服务，Voxt 不保留它。

$$ \text{provider} = \text{model}(\text{Transcribe}) $$

$$ \text{provider} \in \{\text{本机},\ \text{远端}\} $$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| provider | 一句的声音在哪里识别 | `socket.go:64-80` |
| Transcribe | 在设置里选模型的那个功能 | `socket.go:64-67` |
| 本机 | 装在这台 Mac 上、在本机运行的模型 | 本步左边的框 |
| 远端 | 为 Transcribe 配置的服务 | `transcribe.md` |
| audio | 每句的 PCM 字节 | 第 2–7 步，构造文件为 256,000 B |

### 代入图上的数

| 运行 | 声音 | provider | Voxt 保留 |
|---|---|---|---|
| 图上这次 | 256,000 B，切成 2 句 | 两个框之一，由 Transcribe 的设置决定 | 什么都不留 |

本步表格里的 `socket.go` 是 `Voxt/transcribe_socket.go`，`transcribe.md` 是 `Voxt/docs/transcribe.md`。

| 问题 | 答案 | 出处 |
|---|---|---|
| 声音给谁？ | Transcribe 选定的模型 | `socket.go:64-80` |
| 本机还是远端？ | Transcribe 设置成哪个就用哪个 | `transcribe.md` |

### 下一步的问题

文件路线已经能跑通，但它依赖一个已经装好的语音模型和正在运行的 Voxt。模型文件本身怎样到达这台 Mac，是下一章要回答的问题。
