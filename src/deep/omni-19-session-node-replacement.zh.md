## 第 1 步 · 一个 session 只改自己的停顿

> **一句话：** 回到同一个 session S 的回答 A、B 之前：TTS 停顿在 open 时就是 400 ms，启动 profile 保持 200 ms，不需要重启。

### 图上是什么

- 开场地图点名 Ch. 18 的相同记录：session S、当前模型回答 A、作为回答 B 模型输入的下一 prompt，以及下一模型回答 B。本章从 open 开始回放同一个构造 session，时间点早于 A、B，随后继续同一个 A→B 顺序。Ch. 18 Step 4 的服务器重启发生在更晚。
- 左卡是公开的 Vivian 启动 profile。node 是对话中的一个组件，TTS 节点把回答文字变成声音。`sentence_pause_ms` 是之后每句话发声前配置的静音。`ms` 表示毫秒，即千分之一秒。profile 把这段停顿设为 200 ms。
- 右卡起初是 `SESSION S · NOT OPEN YET`。在这个较早时点，不存在一条 200 ms 的 session 记录，因为 S 在 `open` 前还不存在。这里解释 S 最初怎样创建，不改写第 2–3 步的 session 更新或 Ch. 18 Step 4 的重启。
- `/v1/session` 的 open 参数请求 `params.nodes.tts.sentence_pause_ms=400`。这些值只属于 session S，不修改启动 profile，所以这个节点选项不需要重启。服务器 profile 的修改仍到下一次服务器运行才生效。构造听者需要在两句话之间听出明显间隔，因此用 400 ms 让这段间隔容易看清。
- 箭头表示 session 创建。新记录出现时已经带上 400 ms。随后两张卡一起留在台上：profile 是 200，session S 是 400，服务器继续运行。
- 末相是 `profile 200 · open sets 400 → session 400，不重启 · 400 ÷ 200 = 2`。除法比较停顿长度，`open sets` 表示 open 设定新值，不把两个数字相加。S/A/prompt/B 地图在末相和 reduced-motion 下都保留。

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

> **一句话：** 回答 A 正在发声时，客户端 append 先把 600 ms 存进 pending settings，再出现 `configured` 和 `accepted`，但当前 TTS 节点和回答 A 仍用 400 ms。

### 图上是什么

- 回答 A 是 Ch. 18 的同一个当前模型回答，正在同一个 session S 中发声。蓝色 `SESSION S · ACTIVE TTS · REPLY A` 卡是现在正在使用的组件；`active` 表示回答 A 正在使用这个组件。它的停顿保持第 1 步创建的 400 ms。
- 客户端在已有 `/v1/session` 连接上发送 `append`。它的 session-control payload 含 `payload.type=configure` 和 `nodes.tts.sentence_pause_ms=600`。`configure` 表示请求修改这个节点的设置。
- `pending` 表示先存下，留到以后。`ComponentSession.configure` 消费 payload，把 600 ms 存进 session S 的橙色 pending 卡，蓝色 active 卡仍是 400 ms。回答 A 不读取 pending 值。
- 随后 `ComponentSession` 向 session 输出读取器发出 `configured · tts`，表示 TTS 节点已经处理请求。该方法返回后，`ComponentHooks.append` 再向客户端返回 `accepted`，确认这次 append。末相保留两个事件和两个消费者。两个事件都不表示 600 ms 已经启用。
- 末相链条是 `append(configure) → pending 600 → configured → accepted`，按顺序保留生产者、payload 和消费者。回答 A 用 400 ms，`600 − 400 = 200 ms`。问题追问 pending 值何时才能替换 active 值。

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

客户端在已有 `/v1/session` WebSocket 上发送 MessagePack 二进制帧中的 `append` 操作。它的 session-control chunk 带有 `payload.type=configure` 和图上的 TTS 节点 patch。`ComponentSession.configure` 在处理 append 时发出带 `nodes.tts=openai_speech` 的 `configured`。`ComponentSession.append` 返回后，`ComponentHooks.append` 设置 `payload.data={"accepted":true}`，再把结果返回给客户端。两个响应都不携带 pending／active 标志。

`ComponentSession.configure` 合并并验证新配置。由于回答 A 尚未完成，`Replier.can_replace()` 返回 false。方法把完整候选配置存进 `pending_settings`，发出 `configured`，但不构建替换组件。现有 synthesizer 在回答 A 开始时已经根据 400 ms 算出停顿采样数，因此继续使用这个值。另一项检查属于接收用户语音的 ComponentSession：PCM16 或 `SPEECH_STARTED` 会把该 session 的 `is_speaking` 设为真，`session.py:167-170` 随后拒绝修改节点。本步 TTS 节点的等待来自 `can_replace()`，不是这项用户语音检查。

### 接下来

第 3 步让回答 A 结束，再把同一个回答 B 的构造中文输出 `"你好，又见面了。"` 交给 TTS。这次模型回答文字的 append 发现 `can_replace()` 为真，先启用 pending 的 600 ms，再让新 TTS 节点处理这段文字。

来源：`sglang_omni/serve/session_wire.py:19-30,103-155,166-181`；`sglang_omni/proto/session.py:42-50,113-149`；`sglang_omni/proto/streams.py:15,39,48-49,85`；`sglang_omni/models/streaming_cascade/session.py:110-202`；`sglang_omni/models/streaming_cascade/config.py:587-629`；`sglang_omni/models/streaming_cascade/base.py:340-347`；`sglang_omni/models/streaming_cascade/synthesizers.py:133-146,449-457,482-503`。

## 第 3 步 · 回答 B 的文字启用 600 ms

> **一句话：** 回答 A 已结束，回答 B 的输出文字可以进入替换后的 TTS 节点，在同一个 session S 中使用 pending 的 600 ms 停顿。

### 图上是什么

- session S 的蓝色 TTS 卡起初显示同一个模型回答 A 已结束、停顿为 400 ms。回答 task 已完成，所以 `Replier.can_replace()` 现在为真。橙色卡仍存着 pending 600 ms；回答结束本身不会启用它。
- 回答 B 是 Ch. 18 的同一个下一模型回答。下一 prompt 仍是 B 的模型输入，不是这张卡上的文字。卡上展示 B 的构造中文模型输出 `"你好，又见面了。"`，它进入 TTS。这符合 B 的 `Answer in Chinese.` 说明，不是实测生成结果。
- 这里的 `append()` 表示把这段模型回答文字交给 TTS，不是发送用户的下一 prompt。TTS 处理这段文字前，`append()` 先调用 `apply_pending()`，也就是检查能否安全替换，并启用存下的设置。
- pending 记录在创建新节点前清空。active 停顿仍是 400 ms，直到替换节点启动。
- 下一相创建并接入带 600 ms 的新 TTS 节点。旧节点保持打开，新节点尚未启动，此时还没有运行 `adopt`。
- 随后一相明确执行 `replacement.adopt(self.component)`，复制旧节点的 session 状态。两张卡都留在台上：旧节点仍打开，已 adopt 的替换节点仍未启动。具体复制哪份状态是下一步的问题。
- adopt 后，`previous, self.component = self.component, replacement` 交换两个对象，并绑定 `previous` 这个名字。旧输入先被取消并等待结束，再由 `previous.close()` 关闭旧节点；关闭节点不是停止输入的那一步。
- `start()` 启动替换节点，随后 `self.settings = settings` 保存 600 ms 配置。之后 active 停顿才变成 600 ms。同一次 append 再让新的 active 节点读取回答 B 的输出文字。
- 末相保留顺序：`创建并接入 → replacement.adopt(self.component) → 交换 previous/self.component → 取消并等待 → 关闭旧节点 → 启动新节点 → settings=600 ms`。session S、两个回答身份、B 的中文文字和已清空的 pending 记录都留在台上。

### 公式

$$r=\mathrm{can\_replace}()=1$$

$$S_{\mathrm{pending}}\xrightarrow{\mathrm{apply\_pending}}S_{\mathrm{active}},\qquad P_{\mathrm{after}}=\varnothing$$

$$400\ \mathrm{ms}\xrightarrow{\text{reply-B text append}}600\ \mathrm{ms}$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---|---|
| $r$ | 旧回答能否安全替换 | 1，因为回答 A 已结束 | `Replier.can_replace` |
| $S_{\mathrm{pending}}$ | 第 2 步存下的完整配置 | TTS 停顿 600 ms | `ComponentSession.pending_settings` |
| $S_{\mathrm{active}}$ | 替换节点启动后保存的配置 | TTS 停顿 600 ms | `ComponentSession.settings` |
| $P_{\mathrm{after}}$ | `apply_pending` 取走后的 pending 记录 | 构建前已为空 | `session.py:180` |

### 代入图上的数

| 回答 B 文字 append 中的时点 | active 停顿 | pending 记录 | 读取 B 输出文字的节点 |
|---|---:|---:|---|
| `apply_pending` 前 | 400 ms | 600 ms | 尚未处理 |
| 创建并接入后 | 400 ms | 无 | 新节点未启动，尚未 `adopt` |
| `replacement.adopt(self.component)` 后 | 400 ms | 无 | 旧节点打开，替换节点已 adopt、未启动 |
| 交换、取消并关闭后 | 400 ms | 无 | 替换节点已交换，未启动 |
| `start()` 后 | 600 ms | 无 | 600 ms 的 active 新节点 |

400 ms 和 600 ms 分别来自第 1、2 步。中文文字是同一个回答 B 的构造输出记录，由 TTS 读取。本例只改变配置状态，不测量回答时长，也不证明声音质量。

### 源码背景 · 未画出

`ComponentSession.append` 先调用 `apply_pending`，再分类输入并放入队列，处理完后还会调用一次。`control` 则先调用当前组件的 `control` 方法，再调用 `apply_pending`。本步只使用模型回答文字进入 TTS 的 append 路径，不把 append 和 control 当成同一次请求顺序执行。

组件配置改变时，`apply_pending` 构建并 place 替换节点，调用 `replacement.adopt(self.component)`，交换组件，取消并等待旧 ComponentSession 输入 task，关闭旧节点，启动替换节点，最后保存新 settings。这个读取输入的 task 不是回答 A 已经结束的语音 task。`StreamComponent.adopt` 是状态接手钩子。本步只展示它在顺序中的位置，不展开 `OpenAISpeechSynthesizer` 实际复制的字段。

### 接下来

第 4 步使用公开替换测试中的 `session_language="Chinese"`，展示 `OpenAISpeechSynthesizer.adopt` 把这个字段复制给新节点，再在 `language="auto"` 下求出 `sentence_language("1, 2, 3.")` 为中文。

来源：`sglang_omni/models/streaming_cascade/session.py:75-79,125-148,176-206`；`sglang_omni/models/streaming_cascade/base.py:54-79,340-347`；`sglang_omni/models/streaming_cascade/synthesizers.py:303-315,449-457,527-528`。

## 第 4 步 · 新节点记得中文

> **一句话：** `adopt` 只复制旧 TTS 节点的 `session_language`，所以带 600 ms 停顿的新节点仍会为下一句话选择中文。

### 图上是什么

- 这段回放起初，session S 的旧 TTS 节点尚未关闭，同一个模型回答 A 已结束。它的 `session_language` 是 `"Chinese"`，表示这个节点记住的用户语言；它的停顿曾是 400 ms。末相仍保留 S 和回答 A。
- session S 的新 TTS 节点已创建但未启动，已经从第 3 步得到 600 ms 配置。`adopt` 前，它的 `session_language` 是 `None`。600 ms 停顿不是 `adopt` 复制来的。
- `adopt(previous)` 只执行一项可见赋值：`new.session_language = previous.session_language`。新值变成 `"Chinese"`。回答 A 的工作没有被复制或恢复。复制完成后，旧节点才关闭，新节点才启动，与第 3 步的顺序一致。
- 随后按源码推导 `sentence_language("1, 2, 3.")`，没有执行公开测试探针。这句话不属于回答 B。在启动 profile 的 `language: auto` 下，源码规则给出 `"Chinese"`。本章没有运行公开 Python 测试。
- 末相保留全章状态链：profile 200、open 400、pending 600、active 600，中文仍保留。只有这个 session 的 TTS 被修改。

### 公式

$$L_0=\mathrm{None},\qquad L_1=L_{\mathrm{old}}=\text{Chinese}$$

$$P_{\mathrm{new}}=600\ \mathrm{ms}$$

$$\mathrm{sentence\_language}("1, 2, 3.")=L_1=\text{Chinese}\qquad(\mathrm{language=auto})$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---|---|
| $L_0$ | 新节点在 `adopt` 前的 `session_language` | `None` | `OpenAISpeechSynthesizer.__init__` |
| $L_{\mathrm{old}}$ | 旧节点的 `session_language` | `"Chinese"` | 公开替换测试 |
| $L_1$ | 新节点在 `adopt` 后的 `session_language` | `"Chinese"` | `synthesizers.py:311-313` |
| $P_{\mathrm{new}}$ | 新节点从第 3 步得到的停顿 | 600 ms | 第 3 步配置 |

### 代入图上的数

| 记录 | `session_language` | `sentence_pause_ms` | 发生了什么 |
|---|---|---:|---|
| 旧 TTS | `"Chinese"` | 400 ms | 回答 A 已结束，节点已关闭 |
| 新 TTS，`adopt` 前 | `None` | 600 ms | 有配置，但还没有记住的语言 |
| 新 TTS，`adopt` 后 | `"Chinese"` | 600 ms | 只复制语言字段 |
| 按源码推导的测试句 `"1, 2, 3."` | `"Chinese"` | 600 ms | `language: auto` 选择记住的语言；不属于回答 B，也未执行测试 |

400 ms 和 600 ms 来自前几步。语言值和测试句子来自公开的 `test_openai_speech_keeps_the_user_language_across_a_replacement` 测试。该 Python 测试没有运行，本步按固定源码推导结果。本章没有发送语音请求。

### 源码背景 · 未画出

`OpenAISpeechSynthesizer.__init__` 把 `session_language` 初始化为 `None`，`follow_deltas` 随后记录每个文本 chunk 的语言。本例使用公开测试中的直接赋值 `first.session_language = "Chinese"`，没有声称台上画过回答 A 的 chunk。

`adopt` 只在旧节点也是 `OpenAISpeechSynthesizer` 时复制 `previous.session_language`，不复制回答 task、输入队列、声音或启动 profile。

公开 Vivian profile 设置 `language: auto`。如果句子文字与 session 语言冲突，`sentence_language` 可以改用句子的文字语言，因此不能声称每句话都必须是中文。展示的数字句子没有指定另一种语言，所以 auto 分支返回记住的 `session_language`。

### 接下来

替换例到这里结束。它只证明 `session_language` 被保留，不证明其他执行状态也被保留。第 20 章另起 `/v1/realtime` 示例，追问关闭整个 session 会返回哪些回执。

来源：`sglang_omni/models/streaming_cascade/session.py:193-198`；`sglang_omni/models/streaming_cascade/synthesizers.py:303-371`；`examples/streaming_cascade/profiles/qwen3-asr-qwen3-tts-vivian/launch.yaml:54-66`；`tests/unit_test/models/test_streaming_cascade.py:4486-4498`。
