## 第 1 步 · 一个 session 只改自己的停顿

> **一句话：** 构造听者需要在两句话之间听出间隔，因此 session S 创建时就是 400 ms；启动 profile 保持 200 ms。

### 图上是什么

- 左卡是公开的 Vivian 启动 profile。node 是对话中的一个组件，TTS 节点把回答文字变成声音。
- `sentence_pause_ms` 是之后每句话发声前配置的静音。`ms` 表示毫秒，即千分之一秒。profile 把这段停顿设为 200 ms。
- 右卡起初是 `SESSION S · NOT OPEN YET`。此前不存在一条 200 ms 的 session 记录，因为 session 在 `open` 前还不存在。
- `/v1/session` 的 open 参数请求 `params.nodes.tts.sentence_pause_ms=400`。这些值只属于 session S，不修改启动 profile。构造听者需要在两句话之间听出明显间隔，因此用 400 ms 让这段间隔容易看清。
- 箭头表示 session 创建。新记录出现时已经带上 400 ms。随后两张卡一起留在台上：profile 是 200，session S 是 400，服务器继续运行。
- 末相是 `profile 200 · open sets 400 → session 400 · 400 ÷ 200 = 2`。除法比较停顿长度，`open sets` 表示 open 设定新值，不把两个数字相加。

### 公式

$$S=P\oplus U$$

$$U=\{\mathrm{tts.sentence\_pause\_ms}:400\},\qquad S_{\mathrm{pause}}=400=2\times200$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---|---|
| $P$ | 已解析的启动 profile | TTS 停顿 200 ms | 公开 Vivian `launch.yaml` |
| $U$ | 只用于 session S 的参数 | TTS 停顿 400 ms | 构造的 open 参数 |
| $\oplus$ | 只应用本 session 点名的字段 | 未列出的值保持不变 | `ComponentGraphConfig.apply` |
| $S$ | 新建的 session S | TTS 停顿 400 ms | 按源码推出的 open 结果 |

### 代入图上的数

| 记录 | `sentence_pause_ms` | 记录何时存在 | 服务器 |
|---|---:|---|---|
| 启动 profile | 200 ms | session S 打开前已经解析 | 同一运行中的服务器 |
| session S | 400 ms | 由 open 参数直接创建 | 同一运行中的服务器 |

200 ms 来自公开 profile。构造的 400 ms 用来展示清楚的句间间隔。`400 ÷ 200 = 2` 只比较数值，不测量耗时或声音质量。

### 源码背景 · 未画出

`SessionWire.open` 先要求第一个操作是 `open`，再把其中的 `params` 字典放进 `OmniRequest`。`ComponentHooks.open` 在创建组件 session 时应用这些参数，所以新记录一开始就是 400 ms。`ComponentGraphConfig.apply({})` 会保留完整 profile，包括 dialog prompt 和 `llm.max_tokens=512`；本步则明确提供一个 TTS 选项。patch 不改变模型、声音、语言和图的连接，但这些字段不在本步画面中。

### 接下来

当前单步草稿在 session 创建后结束，不声称已经发生之后的 configure 或替换。

来源：`sglang_omni/serve/session_wire.py:66-81`；`sglang_omni/models/streaming_cascade/session.py:248-257`；`sglang_omni/models/streaming_cascade/config.py:587-629`；`sglang_omni/models/streaming_cascade/synthesizers.py:110-144`；`examples/streaming_cascade/profiles/qwen3-asr-qwen3-tts-vivian/launch.yaml:54-66`；`docs/developer_reference/full_duplex_guide.md:1926`。
