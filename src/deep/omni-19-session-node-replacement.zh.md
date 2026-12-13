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

第 2 步在回答 A 正在发声时请求 600 ms，分开保存起来的 pending 值和当前 TTS 节点正在使用的值。

来源：`sglang_omni/serve/session_wire.py:66-81`；`sglang_omni/models/streaming_cascade/session.py:248-257`；`sglang_omni/models/streaming_cascade/config.py:587-629`；`sglang_omni/models/streaming_cascade/synthesizers.py:110-144`；`examples/streaming_cascade/profiles/qwen3-asr-qwen3-tts-vivian/launch.yaml:54-66`；`docs/developer_reference/full_duplex_guide.md:1926`。

## 第 2 步 · 新停顿先等待

> **一句话：** 回答 A 正在发声时，configure 请求把 600 ms 存进 pending settings，但当前 TTS 节点和回答 A 仍用 400 ms。

### 图上是什么

- 回答 A 正在发声，用户没有说话。蓝色 TTS 卡是现在正在使用的组件；`active` 表示回答 A 正在使用这个组件。它的停顿保持第 1 步创建的 400 ms。
- `configure` 表示请求修改这个节点的设置。已有 `/v1/session` 连接上的请求只包含 `nodes.tts.sentence_pause_ms=600`。
- `pending` 表示先存下，留到以后。橙色 `PENDING SETTINGS` 卡出现 600 ms，蓝色 active 卡仍是 400 ms。回答 A 不读取 pending 值。
- `configured · tts` 响应表示 TTS 节点已经处理请求，不表示 600 ms 已经启用。
- 末相同时保留两个值：回答 A 用 400 ms，pending settings 存 600 ms，`600 − 400 = 200 ms`。问题追问 pending 值何时才能替换 active 值。

### 公式

$$U=\{\mathrm{tts.sentence\_pause\_ms}:600\}$$

$$S_{\mathrm{pending}}=S\oplus U,\qquad S_{\mathrm{active,pause}}=400$$

$$600-400=200\ \mathrm{ms}$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---|---|
| $S$ | 第 1 步后 session S 的配置 | active TTS 停顿 400 ms | 第 1 步 |
| $U$ | 只用于 session S 的新参数 | TTS 停顿 600 ms | 构造的 configure 请求 |
| $\oplus$ | 只应用本 session 点名的字段 | 未列出的值保持不变 | `ComponentGraphConfig.apply` |
| $S_{\mathrm{pending}}$ | 留到以后使用的完整配置 | TTS 停顿 600 ms | `ComponentSession.configure` |
| $S_{\mathrm{active,pause}}$ | 当前 TTS 组件使用的停顿 | 400 ms | `OpenAISpeechSynthesizer.speak_reply` |

### 代入图上的数

| 记录 | `sentence_pause_ms` | 回答 A 现在使用吗？ |
|---|---:|---|
| active TTS 组件 | 400 ms | 是 |
| pending settings | 600 ms | 否 |
| 差值 | `600 − 400 = 200 ms` | 只比较停顿长度 |

configure 请求在回答 A 运行时到达。接受请求会创建 pending 记录，不会创建替换组件。算式不测量回答时长或声音质量。

### 源码背景 · 未画出

客户端在已有 `/v1/session` WebSocket 上发送 MessagePack 二进制帧中的 `append` 操作。它的 session-control chunk 带有 `payload.type=configure` 和图上的 TTS 节点 patch。`accepted` 确认收到 append；TTS 节点另外发出带 `nodes.tts=openai_speech` 的 `configured`。两个响应都不携带 pending／active 标志。

`ComponentSession.configure` 合并并验证新配置。由于回答 A 尚未完成，`Replier.can_replace()` 返回 false。方法把完整候选配置存进 `pending_settings`，发出 `configured`，但不构建替换组件。现有 synthesizer 在回答 A 开始时已经根据 400 ms 算出停顿采样数，因此继续使用这个值。另一项检查属于接收用户语音的 ComponentSession：PCM16 或 `SPEECH_STARTED` 会把该 session 的 `is_speaking` 设为真，`session.py:167-170` 随后拒绝修改节点。本步 TTS 节点的等待来自 `can_replace()`，不是这项用户语音检查。

### 接下来

第 3 步让回答 A 结束，再发送构造的回答 B 文本 `"Hello again."`。下一次 append 发现 `can_replace()` 为真，先启用 pending 的 600 ms，再让新 TTS 节点处理这段文本。

来源：`sglang_omni/serve/session_wire.py:19-30,103-155,166-181`；`sglang_omni/proto/session.py:42-50,113-149`；`sglang_omni/proto/streams.py:15,39,48-49,85`；`sglang_omni/models/streaming_cascade/session.py:110-202`；`sglang_omni/models/streaming_cascade/config.py:587-629`；`sglang_omni/models/streaming_cascade/base.py:340-347`；`sglang_omni/models/streaming_cascade/synthesizers.py:133-146,449-457,482-503`。

## 第 3 步 · 下一次输入启用 600 ms

> **一句话：** 回答 A 已结束，下一次 append 可以安全替换 TTS 节点，回答 B 使用 pending 的 600 ms 停顿。

### 图上是什么

- 蓝色 TTS 卡起初显示回答 A 已结束、停顿为 400 ms。回答 task 已完成，所以 `Replier.can_replace()` 现在为真。橙色卡仍存着 pending 600 ms；回答结束本身不会启用它。
- 下一个构造输入是回答 B 的文本 `"Hello again."`（“又见面了。”）。这里的 `append()` 表示在这个 session 上发送下一项输入。节点处理输入前，`append()` 先调用 `apply_pending()`，也就是检查能否安全替换，并启用存下的设置。
- pending 卡变成带 600 ms 的新 TTS 节点。新节点已创建并接入图。`adopt(previous)` 表示复制旧节点的 session 状态；具体复制哪份状态是下一步的问题。
- pending 记录在创建新节点前清空。active 停顿仍是 400 ms，直到替换节点启动。
- 随后新节点取代旧节点。旧输入先被取消并等待结束，再由 `previous.close()` 关闭旧节点；关闭节点不是停止输入的那一步。
- `start()` 启动新节点。之后 active 停顿才变成 600 ms。同一次 append 再让回答 B 使用新的 active 节点。
- 末相用白话保留顺序：`使用存下的停顿 → 复制 session 状态 → 取消并等待 → 关闭旧节点 → 启动新节点 → 600 ms`。两张卡与已清空的 pending 记录都留在台上。

### 公式

$$r=\mathrm{can\_replace}()=1$$

$$S_{\mathrm{pending}}\xrightarrow{\mathrm{apply\_pending}}S_{\mathrm{active}},\qquad P_{\mathrm{after}}=\varnothing$$

$$400\ \mathrm{ms}\xrightarrow{\text{next append}}600\ \mathrm{ms}$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---|---|
| $r$ | 旧回答能否安全替换 | 1，因为回答 A 已结束 | `Replier.can_replace` |
| $S_{\mathrm{pending}}$ | 第 2 步存下的完整配置 | TTS 停顿 600 ms | `ComponentSession.pending_settings` |
| $S_{\mathrm{active}}$ | 替换节点启动后保存的配置 | TTS 停顿 600 ms | `ComponentSession.settings` |
| $P_{\mathrm{after}}$ | `apply_pending` 取走后的 pending 记录 | 构建前已为空 | `session.py:180` |

### 代入图上的数

| 同一次 append 中的时点 | active 停顿 | pending 记录 | 处理回答 B 的节点 |
|---|---:|---:|---|
| `apply_pending` 前 | 400 ms | 600 ms | 尚未处理 |
| 创建并 `adopt` 后 | 400 ms | 无 | 新节点已创建，尚未启动 |
| `start()` 后 | 600 ms | 无 | 600 ms 的 active 新节点 |

400 ms 和 600 ms 分别来自第 1、2 步。本例只改变配置状态，不测量回答时长，也不证明声音质量。

### 源码背景 · 未画出

`ComponentSession.append` 先调用 `apply_pending`，再分类输入并放入队列，处理完后还会调用一次。`control` 则先调用当前组件的 `control` 方法，再调用 `apply_pending`。本步只使用 append 路径，不把两条路径当成同一次请求顺序执行。

组件配置改变时，`apply_pending` 构建并 place 替换节点，调用 `adopt(previous)`，交换组件，取消并等待旧 ComponentSession 输入 task，关闭旧节点，启动替换节点，最后保存新 settings。这个读取输入的 task 不是回答 A 已经结束的语音 task。`StreamComponent.adopt` 是状态接手钩子。本步只展示它在顺序中的位置，不展开 `OpenAISpeechSynthesizer` 实际复制的字段。

### 接下来

第 4 步将检查 `OpenAISpeechSynthesizer.adopt`：它把旧节点的 `session_language` 复制给替换节点。本步没有声称已经展示了这份语言状态。

来源：`sglang_omni/models/streaming_cascade/session.py:75-79,125-148,176-206`；`sglang_omni/models/streaming_cascade/base.py:54-79,340-347`；`sglang_omni/models/streaming_cascade/synthesizers.py:303-315,449-457,527-528`。
