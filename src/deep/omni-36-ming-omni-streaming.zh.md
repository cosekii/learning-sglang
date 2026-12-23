## 第 1 步 · 首块更早，吞吐更低

> **一句话：** 一组历史 c=1 配对测量里，流式首块早到 0.273 秒，但每秒完成的请求少 38.34%。

### 图上是什么

- **流式**边生成边发音频 chunk，**非流式**等完整响应。**c=1** 表示一次只处理一个请求，**吞吐量**表示每秒完成多少请求。
- 两根时间条共用 `0–0.55 秒` 刻度。流式标记是 0.236 秒的首个 SSE 音频 chunk，非流式标记是 0.509 秒的完整响应。两个终点不同，也都不表示扬声器开播。
- 两根吞吐条共用 `0–2 请求/秒` 刻度。这组历史配对中，流式每秒完成 1.206 个请求，非流式每秒完成 1.956 个。
- 末相保留 `0.509−0.236=0.273 秒`、2.16× 时间比和 38.34% 的吞吐降幅。

### 公式

$$\Delta t=t_{\text{full}}-t_{\text{first chunk}},\qquad r_t=\frac{t_{\text{full}}}{t_{\text{first chunk}}},\qquad c_q=\frac{q_{\text{full}}-q_{\text{stream}}}{q_{\text{full}}}\times100\%$$

| 符号 | 含义 | 数值 | 来源 |
|---|---|---:|---|
| $t_{\text{first chunk}}$ | 流式首个 SSE 音频 chunk | 0.236 秒 | 历史配对行 |
| $t_{\text{full}}$ | 非流式完整响应 | 0.509 秒 | 同一行 |
| $\Delta t$ | 两个终点的差 | 0.273 秒 | 相减 |
| $r_t$ | 两个报告时间的比值 | 2.16× | 保留两位小数 |
| $q_{\text{stream}}$ | 流式完成吞吐 | 1.206 请求/秒 | 同一行 |
| $q_{\text{full}}$ | 非流式完成吞吐 | 1.956 请求/秒 | 同一行 |
| $c_q$ | 相对非流式的吞吐降幅 | 38.34% | 保留两位小数 |

### 代入图上的数

| 比较 | 代入 | 结果 |
|---|---|---:|
| 首块提前量 | $0.509-0.236$ | 0.273 秒 |
| 报告时间比 | $0.509\div0.236$ | 2.16× |
| 吞吐降幅 | $(1.956-1.206)\div1.956\times100\%$ | 38.34% |

### 测量边界 · 本章没有重跑

cookbook 把这组数据标为 H100 级的方向性证据。配置使用 TP4 thinker 分布在四张 GPU 上，另一张 GPU 运行 talker，voice 为 DB30，统一 prompt，并匹配采样和 decode 设置。流式数字来自 PR/local-patch 证据。来源没有报告运行次数和离散程度，本章也没有重跑。这个配对不能证明当前生产表现或普遍加速。

### 接下来

第 2 步分清启动拓扑和请求字段，说明为什么只有 `stream=true` 不能增加流式语音 stage。

出处：`docs/cookbook/ming_omni.md:461-517`。固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。

## 第 2 步 · 启动选图，请求选输出和传递

> **一句话：** 启动图有七或八个 stage；请求字段独立选择输出，以及 JSON 或 SSE 外层。

### 图上是什么

- **stage** 是请求路线里的一个命名工作者。启动配置在请求 R 到达前构造这条路线。
- 方案 A 是默认 `speech`：到 `decode` 为止的六个共享 stage，加 `talker`，共七个。方案 B 是 `streaming_speech`：同样六个，加 `segmenter` 和 `talker_stream`，共八个。
- 请求 R 使用 `modalities=["text","audio"]`，要求文本和音频输出。`stream` 记录从 `false` 和 JSON 变成 `true` 和 SSE，stage 数量和图身份不变。
- 默认 speech 通过 SSE 仍只返回一个聚合 WAV；streaming speech 返回增量音频 chunk。它们属于两个启动方案，不是同一台运行中服务器的两种命运。

### 公式

$$N_A=6+1=7,\qquad N_B=6+2=8$$

| 符号 | 含义 | 数值 | 来源 |
|---|---|---:|---|
| $N_A$ | 默认 speech 的 stage 数 | 7 | `MingOmniSpeechPipelineConfig` |
| $N_B$ | streaming speech 的 stage 数 | 8 | `MingOmniStreamingSpeechPipelineConfig` |
| $6$ | 从 preprocessing 到 decode 的共享 stage | 两幅图各六个 | `create_pipeline` |
| `modalities` | 请求的输出种类 | 文本和音频 | chat 请求 |
| `stream` | 响应外层 | false 为 JSON，true 为 SSE | OpenAI 兼容 API |

### 代入图上的数

| 方案 | 共享 stage | 末端 stage | 合计 | SSE 音频 |
|---|---:|---|---:|---|
| A · 默认 speech | 6 | `talker` | 7 | 一个聚合 WAV |
| B · streaming speech | 6 | `segmenter`、`talker_stream` | 8 | 增量 chunk |

### 源码背景 · 未画出

`--text-only` 选择另一张六 stage 的文本输出图，不在本步比较中；它不会删除多模态输入。通用 CLI 能在代码中解析 streaming 变体，但 cookbook 提供的可复制启动命令和历史测量版本是另外两件事。当前源码会发增量文本 delta，cookbook 的「文本只有聚合块」警告已经过时。

### 接下来

第 3 步打开图 B 中的一个 thinker token。同一 token 变成送给 `decode` 的原始 ID，以及送给 `segmenter` 的新 UTF-8 文本增量。

出处：`sglang_omni/models/ming_omni/config.py:179-301,338-395`；`sglang_omni/serve/openai_api.py:1093-1203`；`tests/unit_test/ming_omni/test_streaming_speech_config.py:32-76`；`docs/cookbook/ming_omni.md:44-54,116-123,362-432`。固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。

## 第 3 步 · 一个 thinker token，两份数据

> **一句话：** 每个 thinker token 把原始 ID 送给 `decode`，只把新解码的 UTF-8 文本送给 `segmenter`。

### 图上是什么

- **token ID** 是 thinker 产生的整数。`decode` 在单元素张量里接收这个整数。**UTF-8 增量**只含上次发送后新产生的文本，不是整个前缀。
- 公开 FakeTokenizer 把 `5→'Hello'`、`6→' world'`、`7→'.'`、`8→' Tail'`。引号保留第二和第四个字符串开头的空格。
- 每行同时显示两份数据和增量的 UTF-8 字节数。原始 ID 累成 `[5,6,7,8]`，segmenter 构造器的已发前缀记录变成 `Hello world. Tail`。
- 末相保留全部四行，读者仍能核对完整分叉。

### 公式

$$D_i=\operatorname{decode}([t_0,\ldots,t_i])\setminus\operatorname{decode}([t_0,\ldots,t_{i-1}])$$

| 符号 | 含义 | 图上数值 | 来源 |
|---|---|---|---|
| $t_i$ | 当前 thinker token ID | 5、6、7、8 | 公开 FakeTokenizer fixture |
| $D_i$ | 送给 segmenter 的新 UTF-8 增量 | 'Hello'、' world'、'.'、' Tail' | 流式输出构造器 |
| `tensor([t_i])` | 送给 decode 的原始数据 | 每行一个 ID | 文本输出构造器 |
| `emitted_text` | 用来找新后缀的已发前缀 | 从空串到 `Hello world. Tail` | 构造器状态 |

### 代入图上的数

| ID | decode 接收 | segmenter 接收 | UTF-8 字节 |
|---:|---|---|---:|
| 5 | `tensor([5])` | 'Hello' | 5 |
| 6 | `tensor([6])` | ' world' | 6 |
| 7 | `tensor([7])` | '.' | 1 |
| 8 | `tensor([8])` | ' Tail' | 5 |

### 源码背景 · 未画出

语音构造器解码累计 ID，遇到末尾的 UTF-8 替代字符会等待完整字符，并从累计文本中排除 EOS。消息构造顺序先写 `decode`，再写 `segmenter`，但这不保证两个下游分支的到达顺序。

### 接下来

第 4 步另起一个标明的 segmenter fixture，使用不同输入记录。`Hello world.` 成为分段 0，` Tail piece` 则要等两个结束条件同时成立。

出处：`sglang_omni/models/ming_omni/bootstrap.py:294-495`；`tests/unit_test/ming_omni/test_streaming_e2e_glue.py:20-81`。固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。

## 第 4 步 · 文本结束不等于可以收尾

> **一句话：** segmenter 要等 `stream_done` 和最终 payload 都到达，才会放出尾部。

### 图上是什么

- **buffer** 保存还没发出的文本。**segment** 是送给 `talker_stream` 的编号文本包。`stream_done` 表示不会再有文本，`payload_arrived` 表示最终请求记录已经到达。
- 这是新的公开 fixture，配置为 `min=2`、`max=20`、`first_min=2`、`first_wait=10000 ms`。这个英文例子的 token 是空白分隔的单词。
- `Hello world.` 有两个单词并以标点结尾，因此成为 `is_final_segment=false` 的分段 0，buffer 清空。
- ` Tail piece` 有两个单词但没有末尾标点，所以留在 buffer：数量上限没有触发，首段超时规则也不再适用。
- `stream_done=true` 而 `payload_arrived=false` 时，文本不变，也没有结果。payload 到达后，收尾过程产生 `is_final_segment=true` 的分段 1，再报告 `segment_count=2`。

### 公式

$$F=D\land P,\qquad N=\begin{cases}0,&\text{初始}\\1,&\text{分段 0 后}\\2,&\text{最终放出后}\end{cases}$$

| 符号 | 含义 | 图上数值 | 来源 |
|---|---|---|---|
| $D$ | `stream_done`：不再有文本 | 先 false，后 true | 公开 segmenter fixture |
| $P$ | `payload_arrived`：最终请求记录 | 最后一个事件前为 false | 同一 fixture |
| $F$ | 是否允许收尾 | 只有两个都 true 才为 true | `maybe_finalize` |
| $N$ | 已发分段数 | 0、1、然后 2 | `segment_count` |

### 代入图上的数

| 事件 | buffer | 已发分段 | 结果 |
|---|---|---|---|
| 收到 `Hello world.` | 空 | 非最终分段 0 | 总数 1 |
| 收到 ` Tail piece` | ` Tail piece` | 没有新分段 | 总数 1 |
| done，没有 payload | 不变 | 没有放出，没有结果 | 总数 1 |
| payload 到达 | 空 | 最终分段 1 | 总数 2 |

### 独立生产默认值 · 不是 fixture 输入

生产使用 `min=8`、`max=40`、`first_min=4`、`first_wait=450 ms`。达到最大值时发出有界窗口并保留溢出文本。标点规则只在去掉首尾空白后的 buffer 以标点结尾、且达到最小数量时触发。超时只用于第一段。收尾仍需两个条件。对于普通非空、没有空白的 CJK 文本，当前回退会返回一个 token，而不是逐字计数；本章不把英文单词计数推广到那种情况。

### 接下来

第 5 步另起公开 FakeTalker fixture，沿用两个分段 ID。每段先产生两个构造音频块，再得到最终计数结果。

出处：`sglang_omni/models/ming_omni/components/streaming_segmenter.py:40-59,129-288`；`sglang_omni/models/ming_omni/components/streaming_text.py:45-59,107-189`；`tests/unit_test/ming_omni/test_streaming_segmenter.py:71-153`。固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。

## 第 5 步 · 两个分段变成四个音频 chunk

> **一句话：** 公开 FakeTalker 每段产生两个 512 采样的 float32 波形，再给出只有计数的最终结果。

### 图上是什么

- 这是新的公开 FakeTalker fixture，沿用分段 ID 0 和 1。**波形**是一个 chunk 产生的音频采样序列。fixture 每秒有 44,100 个采样，每个 float32 采样占四字节。
- 分段 0 产生 chunk 0 和 chunk 1，随后分段 1 产生 chunk 2 和 chunk 3。`segment_id` 顺序为 `[0,0,1,1]`，保留每个 chunk 的来源。
- 每个 chunk 有 512 个采样，原始 fixture 大小是 `512×4=2048` 字节。末相保留四个 chunk，结果再报告 `audio_chunk_count=4` 和 `segment_count=2`。结果只有计数，没有另一个波形。

### 公式

$$N=2\times2=4,\qquad B=512\times4=2048\ \text{字节}$$

| 符号 | 含义 | 图上数值 | 来源 |
|---|---|---:|---|
| $N$ | 音频 chunk 总数 | 4 | 每段两个 |
| $B$ | 每个 fixture 波形的原始字节 | 2,048 | 512 个 float32 采样 |
| `segment_id` | 产生 chunk 的分段 | 0、0、1、1 | 内部流消息 |
| `audio_chunk_count` | 已发非空波形数 | 4 | talker 最终结果 |
| `segment_count` | 完成的文本分段数 | 2 | talker 最终结果 |

### 代入图上的数

| 输入 | 运算 | 结果 |
|---|---|---:|
| 两个分段 | $2\times2$ 个 chunk | 四个 chunk |
| 一个 fixture 波形 | $512\times4$ 字节 | 2,048 字节 |
| 四个来源 ID | 按发出顺序追加 | `[0,0,1,1]` |

### 源码背景 · 未画出

真实 talker 串行处理 inbox，可以在主 payload 到达前开始合成一个分段。最终结果在满足完成条件、生成此前的音频后到来。真实 chunk 取决于 latent 生成、VAE 输出和静音保持，没有固定采样数或时长。fixture 的 512 采样和原始 float32 字节都不是生产测量。

### 接下来

第 6 步跟随这四个内部 chunk 穿过公开 SSE 边界。内部 ID 和计时元数据消失，每个音频 delta 变成独立 WAV。

出处：`sglang_omni/models/ming_omni/components/streaming_talker.py:188-242,247-407`；`tests/unit_test/ming_omni/test_streaming_talker.py:23-46,101-138`。固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。

## 第 6 步 · 每个音频 delta 都是完整 WAV

> **一句话：** 每个 SSE 音频 delta 都携带独立的 44,100 Hz WAV，因此调用方拼接解码后的 PCM 采样。

### 图上是什么

- **SSE** 传递服务器发送的事件。这条响应路径里的 **WAV** 由 44 字节头和 PCM16 采样组成。四个内部 chunk 仍带有 `segment_id` 和 `talker_first_audio_ms`。
- 在公开边界，`choices[0].delta.audio.id` 是请求 R 的 `audio-R`，`choices[0].delta.audio.data` 是一个完整 WAV 的 base64。内部分段 ID 和计时元数据不是公开 SSE 字段。
- 当前源码把 44,100 Hz 写入每个 WAV 头。fixture 的 512 个采样变成 `512×2=1024` 字节 PCM16，再加 44 字节头，每个容器共 1,068 字节。这是推导的编码算术，不是实测 base64 长度。
- 调用方逐个解码 WAV，再拼接 `PCM0+PCM1+PCM2+PCM3`。直接拼接完整 WAV 字节串会把额外的头插进声音流。

### 公式

$$B_{\text{WAV}}=N_{\text{samples}}\times2+44=512\times2+44=1068\ \text{字节}$$

| 符号 | 含义 | 图上数值 | 来源 |
|---|---|---:|---|
| $N_{\text{samples}}$ | 一个 fixture chunk 的采样数 | 512 | 公开 FakeTalker |
| $2$ | 单声道 PCM16 每采样字节数 | 2 | WAV 编码器 |
| $44$ | RIFF/WAVE 头字节数 | 44 | `encode_wav` |
| $B_{\text{WAV}}$ | 每个 fixture chunk 的编码字节 | 1,068 | 推导的容器算术 |
| `delta.audio.data` | 一个完整 WAV 的 base64 | 每个音频 chunk 一份 | chat SSE 序列化 |

### 代入图上的数

| Chunk | PCM16 算式 | 头部 | 完整容器 |
|---|---:|---:|---:|
| WAV 0 | $512\times2=1024$ B | 44 B | 1,068 B |
| WAV 1 | $512\times2=1024$ B | 44 B | 1,068 B |
| WAV 2 | $512\times2=1024$ B | 44 B | 1,068 B |
| WAV 3 | $512\times2=1024$ B | 44 B | 1,068 B |

### 源码背景 · 未画出

所有预期末端分支完成后，SSE 以空 delta 的 `finish_reason` 事件和 `[DONE]` 结束。文本和音频分支之间没有顺序保证。非流式 chat 使用 `message.audio.data`，不是 `delta.audio.data`。当前源码写入 44,100 Hz，因此 cookbook 的 24 kHz 头警告在此版本已过时；24,000 回退只用于缺少采样率元数据的情况。

### 接下来

第 7 步回到 c=4 的历史测量。首音优势消失，但吞吐差异仍在。

出处：`sglang_omni/client/client.py:391-470,739-770,975-1078`；`sglang_omni/client/audio.py:240-280,416-424,498-500,659-673`；`sglang_omni/serve/openai_api.py:1297-1442`；`docs/cookbook/ming_omni.md:362-432,538-545`。固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。

## 第 7 步 · c=4 时，流式更晚且吞吐更低

> **一句话：** 历史 c=4 配对中，流式首块晚到 0.009 秒，吞吐量低 54.25%。

### 图上是什么

- **c=4** 表示同时处理四个请求。这是新的历史测量行，不是 fixture 请求 R 的计时。
- 第 1 步回顾保留 c=1 结果：流式首块早到 0.273 秒。新的 c=4 时间条共用 `0–1.4 秒` 刻度。流式首个 SSE 音频 chunk 为 1.269 秒，非流式完整响应为 1.260 秒。
- 相减的方向反过来了：`1.269−1.260=0.009 秒`，流式更晚。首块和完整响应仍是不同终点，也都不表示扬声器开播。
- 吞吐条共用 `0–3 个已完成请求/秒` 刻度。流式每秒完成 1.368 个请求，非流式每秒完成 2.990 个。末相保留 54.25% 的吞吐降幅，以及第 6 步调用方拼接解码 PCM 的结果。手机用等价的 `1−1.368÷2.990`，让「更低」和结果写在同一行。

### 公式

$$\Delta t=t_{\text{stream}}-t_{\text{full}},\qquad c_q=\frac{q_{\text{full}}-q_{\text{stream}}}{q_{\text{full}}}\times100\%$$

| 符号 | 含义 | 数值 | 来源 |
|---|---|---:|---|
| $t_{\text{stream}}$ | c=4 流式首个 SSE 音频 chunk | 1.269 秒 | 历史配对行 |
| $t_{\text{full}}$ | c=4 非流式完整响应 | 1.260 秒 | 同一行 |
| $\Delta t$ | 流式相对该完整响应的延后 | 0.009 秒 | 相减 |
| $q_{\text{stream}}$ | c=4 流式完成吞吐 | 1.368 请求/秒 | 同一行 |
| $q_{\text{full}}$ | c=4 非流式完成吞吐 | 2.990 请求/秒 | 同一行 |
| $c_q$ | 相对非流式的吞吐降幅 | 54.25% | 保留两位小数 |

### 代入图上的数

| 比较 | 代入 | 结果 |
|---|---|---:|
| c=4 流式延后 | $1.269-1.260$ | 晚 0.009 秒 |
| c=4 吞吐降幅 | $(2.990-1.368)\div2.990\times100\%$ | 54.25% |

### 图外验算 · 来自第 1 步

c=1 回顾来自第 1 步：$0.509-0.236=0.273$ 秒，首块更早。0.509 和 0.236 这两个输入在第 1 步的图上，不在本步图上。

### 测量边界 · 本章没有重跑

cookbook 把流式称为低并发用户体验路径，并把时间交叉点放在 c≈4 附近。这些是使用 DB30 和匹配设置的 H100 级 PR/local-patch 方向性测量。来源没有报告运行次数和离散程度，本章也没有重跑。c=4 数据不能确定生产环境的精确交叉点，也不能表示扬声器开播延迟。

### 接下来

这是本章最后一步，收束 Ming-Omni 部分。低并发时，如果首块提前比总吞吐更重要，可以按这两行选择流式。调用方仍要逐个解码 WAV 并拼接 PCM 采样。

出处：`docs/cookbook/ming_omni.md:461-517`。固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。
