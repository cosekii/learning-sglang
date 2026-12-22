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
| $r_t$ | 两个报告时间的比值 | 2.16× | 相除后取整 |
| $q_{\text{stream}}$ | 流式完成吞吐 | 1.206 请求/秒 | 同一行 |
| $q_{\text{full}}$ | 非流式完成吞吐 | 1.956 请求/秒 | 同一行 |
| $c_q$ | 相对非流式的吞吐降幅 | 38.34% | 相除后取整 |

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
