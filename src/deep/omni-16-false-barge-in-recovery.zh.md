## 第 1 步 · final 到来前的普通打断

> **一句话：** 恢复关闭时，语音开始打断打开的回答 A；成功的空 final 先让输入等待，再产生 `turn.empty`，没有新 prompt。

### 图上是什么

- 新构造例让一声咳嗽在**恢复关闭的普通路径**上到来，此时回答 A 在 Dialog 中仍然打开。三段声音有明确的初始位置：A1 已在设备播放，A2 已交给浏览器但等待播放，A3 仍是服务器上的回答工作。它们是逻辑教学段，不是协议规定的 chunk，也不是测得的时间。
- PCM 是声音采样点。输入地图分开三条路：听者的 PCM 同时交给 VAD 和 ASR，VAD 的开始、停止事件直接交给 Dialog，ASR 的 final 也交给 Dialog。VAD 检测语音何时开始、何时停止。ASR 把整段声音变成 final 文字。Dialog 是 reply owner，负责管理打开的回答 A 和下一条对话输入。桌面先显示每个角色的白话工作，事件到达该角色时才出现缩写名。
- 输出地图从 Dialog 经过 LLM/TTS、pacer 和服务器，最后到设备。LLM 写回答文字，TTS 生成声音，pacer 和服务器负责交付，设备播放采样点。交给连接不等于设备已经播放。
- **第 1 相：** VAD 为构造的咳嗽发出 `speech.started(t_ms)`，同一份 PCM 也交给 ASR。这个事件携带时间戳，不携带咳嗽声音。
- **第 2 相：** Dialog 关闭回答 A 并发出 `interrupt[A]`。**第 3 相：** fence 是在交付前丢弃输出，所以 graph 和 pacer 先丢弃 A3，再把控制交给 LLM/TTS。**第 4 相：**Dialog 请求取消对应的本地 LLM/TTS 回答 task。这只是取消请求，不证明工作已停止或资源已释放。这个顺序遵循 graph 先删输出、再传控制的规则，不是实际计时。
- **第 5 相：**在这个构造例中，参考浏览器停止 A 的播放，并丢弃已交付但未播放的 A2。已听的 A1 保留。这样，播放停止、A2 未播放就丢弃、A3 交付前删除是三个不同结果。本步不展示新的模型历史提交。
- **第 6 相：**`speech.stopped` 结束这段语音，ASR 返回成功的空 final。**第 7 相：**Dialog 先发出 `turn.queued`，表示输入在等待；再发出 `turn.empty`，表示没有 prompt，也没有模型历史用户消息。新的 LLM/TTS 工作不启动，普通路径也不恢复 A。
- **第 8 相：**另用非空 final「停止」走过同一角色地图。Dialog 创建用户消息和回答 B，B 的工作经过 LLM/TTS 和交付路径到达设备。B 与旧回答 A 是不同身份；两种 final 文本是独立输入，不是同一 session 连续播放的两种结局。
- 色块标明蓝色是已播放，橙色是等待，红色是丢弃、停止或请求取消。A1 为蓝色，等待的 A2、A3 和 LLM/TTS 工作起初为橙色，随后被丢弃的 A2、A3 和被请求取消的 LLM/TTS 工作变为红色。末相保留两种 final 分支、`interrupt[A]`、A3 删除、取消请求、A 播放停止、A2 丢弃、已听 A1 和算式。手机也写出咳嗽，并保留紧凑定义：VAD 检测开始和停止，ASR 返回 final，Dialog 管理 A，LLM 写文字，TTS 生成声音，未交付的 A3 被丢弃，空分支没有 prompt 或新工作。手机还保留 `请求取消`、表示播放停止的 `A 停止`、A2 丢弃和已听 A1。手机用直接箭头概括桌面 pacer 和服务器的交付路径，用 `先等待 → 空` 概括两个事件名。A2 的 `delivered` 卡和 A3 的 `unsent` 卡已经区分交付与播放，所以底部不再重复这条标签。模型历史用户消息同样没有产生，手机不再重复。

### 公式

$$M=C-P$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $M$ | 构造例里没有播放的声音段数 | 本步 |
| $C$ | 构造回答 A 的声音段数 | `BARGE_IN_REPLY_CHUNK_COUNT` |
| $P$ | 已经在设备播放的段数 | `BARGE_IN_HEARD_CHUNK_COUNT` |

### 代入图上的数

$$M=3-1=2\text{ 段声音未播放}$$

| 动画相位 | 改变的对象 | 进入下一相前的结果 |
|---|---|---|
| 1 | VAD 和这段语音 | `speech.started(t_ms)`；PCM 继续交给 ASR |
| 2 | Dialog 和回答 A | `interrupt[A]`；A 关闭 |
| 3 | pacer 和服务器输出 | 先删除 A3，再传递控制 |
| 4 | LLM/TTS 回答 task | 请求取消对应的本地 task，不展示完成状态 |
| 5 | 浏览器播放和队列 | A 播放停止；A2 未播放就丢弃；保留已听的 A1 |
| 6 | ASR 结果 | `speech.stopped` 结束整段；成功的 final 为 `""` |
| 7 | Dialog 的下一 turn 状态 | `turn.queued → turn.empty`；没有 prompt、模型历史用户消息或新回答工作 |
| 8 | 独立的非空对照 | 「停止」创建用户消息和回答 B |
| 9 | 回答 A 的段数 | $3-1=2$ 段未播放；A 不恢复 |

### 源码背景

具体 profile 把 turn-detection 的 PCM 和 session 事件路由给 ASR 和 Dialog，把 Dialog 输出路由给 LLM 和 TTS，再把组件输出交给 client。VAD 节点的 hook 发出 `speech.started`；原始 Silero 只报告检测边界。`OpenAITranscriptionRecognizer` 等 `speech.stopped`、`commit` 或输入 EOS 结束整段后，才返回一个 final（`examples/streaming_cascade/profiles/qwen3-asr-qwen3-tts-base-clone/launch.yaml:23-79`；`models/vad/session.py:54-59,89-114,233-243`；`audio/segmentation.py:81-109`；`models/streaming_cascade/recognizers.py:280-315`）。

Dialog 的普通 `SPEECH_STARTED` 分支只在回答打开时调用 `interrupt_reply`。graph 先删除旧 turn 输出，再传递控制；`Replier.control` 请求取消对应的本地 task。本步不展示取消完成、资源释放、远程 GPU 中止或设备停止播放的实测时刻（`models/streaming_cascade/dialog.py:545-560,943-978`；`pipeline/session_graph.py:479-581,1075-1085`；`models/streaming_cascade/base.py:296-327,340-351`）。

每份普通 final 都先调用 `queue_input`，发出 `turn.queued`。非空 final 随后增加模型历史用户消息并启动下一回答。成功的空 final 则让 `respond` 返回 `turn.empty`，不增加模型历史用户消息，也不发出 prompt。服务器仍可发布一个完成的 empty-turn response（`models/streaming_cascade/dialog.py:503-507,646-662,982-1002,1104-1115,1173-1197`；`serve/realtime/session_bridge.py:600-613`；`tests/unit_test/pipeline/test_session_graph.py:1401-1405`）。

第 12 章第 1 步已经区分交付和播放。`DeliveryPacer.sent()` 统计交给连接的声音，不统计设备播放的采样点。参考浏览器另外维护采样队列，报告实际播放位置，也能在取消后丢弃未播放采样。台上的 A1、A2 位置是明确构造的输入，不是从 `delivered_ms` 推出来的事实（`pipeline/session_delivery.py:161-177`；`playground/cascade/frontend/orb/worklet.js:45-150`；`playground/cascade/frontend/orb/reply_media_gate.js:31-49`；`playground/cascade/frontend/orb/session.js:203-214`）。

### 接下来

第 2 步回答哪些生效组件契约能让 A2、A3 等到 final 到来，而不走这条普通打断路径。

来源：`examples/streaming_cascade/profiles/qwen3-asr-qwen3-tts-base-clone/launch.yaml:23-79`；`sglang_omni/models/vad/session.py:54-59,89-114,233-243`；`sglang_omni/audio/segmentation.py:81-109`；`sglang_omni/models/streaming_cascade/recognizers.py:63-97,280-315`；`sglang_omni/models/streaming_cascade/dialog.py:485-507,545-560,583-662,943-1002,1104-1115,1173-1197`；`sglang_omni/models/streaming_cascade/base.py:216-225,296-327,340-351`；`sglang_omni/pipeline/session_graph.py:479-581,1060-1104,1122-1130,1201-1279,1429-1452`；`sglang_omni/pipeline/session_delivery.py:57-84,161-177`；`sglang_omni/serve/realtime/session_bridge.py:383-391,510-520,600-613`；`sglang_omni/serve/realtime/projection.py:204-221`；`playground/cascade/frontend/orb/worklet.js:45-150`；`playground/cascade/frontend/orb/reply_media_gate.js:31-49`；`tests/unit_test/models/test_streaming_cascade.py:161-178`。

## 第 2 步 · 准入选择恢复或普通打断

> **一句话：** 整段识别让回答 A 可以等待；流式识别仍走旧打断路径。

### 图上是什么

- 运行 S 和 U 是两个独立的构造 session，不是同一个线上 session 的两种结局。运行 S 对应固定测试里的 `enabled`，运行 U 对应 `replacement-recognizer`。它们各有请求 R 和回答 A；本对照把各自回答都叫作 turn 1。运行 U 把整份 `nodes.asr` 选项替换为 `kind = streaming_transcription`，并提供这个类型需要的 `base_url` 和 `model`。让恢复契约失败的字段是替换后的 **kind**。手机也保留 session 映射和 turn 身份。
- **生效组件**是应用 session-open 参数后实际使用的命名节点。恢复契约要求 reply owner 是 Dialog、转写来源是 `openai_transcription`，而且 Dialog 唯一的对话转写生产者就是这个来源。**policy** 是每个 graph 的一份记录：它根据咳嗽的开始和 final 事件，让回答 A 等待、恢复或停止。它给语音开始分组，并跟踪一个回答 turn。`yield_output` 暂停声音，不取消模型工作。
- 两个运行都打开 `tentative_barge_in`，使用自动 turn detection。运行 S 保留 `nodes.asr.kind = openai_transcription`，一整段语音结束后返回一个 final。运行 U 的替换组件既返回部分结果，也返回完成后的 final。契约拒绝的是替换后的组件类型，不是因为它没有 final。
- 检查卡写的是动画相位编号，所以能看到 `3 → 7`。第 4–6 相依次展示运行 S 通过准入的 sources 和 policy、发出 `yield_output`、暂存两段声音。policy 把 S1 绑到活动的回答 turn 1，graph 只暂停这个 turn 按播放速度交付的声音。A1 记为已听完，A2、A3 变为暂存，模型工作继续运行。
- 运行 U 没有恢复元数据、sources 或 policy，因此 Dialog 的 `tentative_barge_in = false`。普通 `SPEECH_STARTED` 分支调用 `interrupt_reply`，旧路径删除 A2、A3，并请求取消旧模型工作。A1 记为已听完。
- 蓝色表示播放中或已听完，橙色表示暂存，红色表示停止。末相保留两个独立运行的结果。手机把状态相同的 A2、A3 合到一行。

### 公式

$$E=O\land A\land G\qquad N=C-P$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $E$ | 准入后是否创建恢复 policy | `SessionGraphRunner.open_graph` |
| $O$ | 内部 `tentative_barge_in` 选项是否打开 | 本步；两个运行都为 true |
| $A$ | 是否有自动 turn detection，即 `turn_detection ≠ None` | 本步；两个运行都为 true |
| $G$ | 图和生效组件是否满足恢复契约 | 本步；运行 S 为 true，运行 U 为 false |
| $N$ | 语音开始到来时仍未交付的回答段数 | 本步 |
| $C$ | 构造回答 A 的总段数 | `BARGE_IN_REPLY_CHUNK_COUNT` |
| $P$ | 语音开始时正在播放或已听完的段数 | `BARGE_IN_HEARD_CHUNK_COUNT` |

### 代入图上的数

两个运行在不同 session 里重复使用构造标签回答 A、turn 1 和语音 ID S1。运行 S 的 `nodes.asr.kind` 是 `openai_transcription`，运行 U 是 `streaming_transcription`。这次替换让运行 U 的 $G$ 为 false。

| 运行和 session | $O$ | $A$ | $G$ | $E$ 和保存的状态 | $N=3-1$ | 命令和工作 |
|---|---|---|---|---|---|---|
| S · `enabled` | true | true | true | true；sources `{VAD, ASR}`，创建 policy | 2 段暂存 | `yield_output`；工作继续 |
| U · `replacement-recognizer` | true | true | false | false；sources `None`，policy `None` | 2 段没听到 | `INTERRUPT`；请求取消 |

`yield_output` 只暂停交付，不取消模型工作。普通 `INTERRUPT` 删除剩余播放输出，并通过旧路径请求取消。没有恢复支持不是报错。

### 源码背景

图上只展示区分这两个输入的 predicate，没有列出全部 resolver predicate。`supports_tentative_barge_in_contract` 拒绝运行 U，因为替换后的生效识别器不是 `openai_transcription`。准入保存的 `TentativeBargeInContext` 记录 `reply_owner = "dialog"` 和 `transcript_source = "asr"`。这份准入记录不同于第 3 步跟踪的运行时回答状态。固定测试比较 `enabled` 和 `replacement-recognizer`，没有运行舞台上的声音段序列。

其余检查**不在舞台展开**。每条必要的边界和 transcript 路由都必须使用 `overflow = "block"`。resolver 还会拒绝改道的恢复事件、不支持的发布格式和 plugin stream。使用融合的 turn-detection 节点时，还需要 `SESSION_CONTROL_INTERNAL` 路由，并且不能有 `SEGMENTATION_MODE` 控制目标（`config.py:262-272,908-971`）。

`open_graph` 在选项关闭或 `turn_detection` 为 `None` 时也不启用恢复。只有来源通过全部检查后，它才创建 `TentativeBargeInPolicy`。没有这份元数据时，`ComponentSession` 把 Dialog 的 `tentative_barge_in` 设为 false，Dialog 走普通的 `interrupt_reply` 分支。固定单元测试覆盖默认关闭、手动输入、不支持的图、支持的图和运行 U 的流式识别器。

### 接下来

第 3 步接着运行 S。两份成功的空 final 完成输入组，释放同两段暂存声音。

来源：`sglang_omni/client/client.py:126-147`；`sglang_omni/proto/session.py:79-110`；`sglang_omni/pipeline/session_graph.py:138-167,176-204,256-305,610-680`；`sglang_omni/pipeline/tentative_barge_in.py:43-72,188-206`；`sglang_omni/models/streaming_cascade/config.py:262-272,557-570,883-994`；`sglang_omni/models/streaming_cascade/session.py:45-60,248-257`；`sglang_omni/models/streaming_cascade/dialog.py:545-560`；`tests/unit_test/pipeline/test_session_graph.py:1526-1626`；`docs/developer_reference/full_duplex_guide.md` §Recovering false barge-ins。

## 第 3 步 · 整组为空后恢复回答

> **一句话：** S1、S2 都成功得到空 final 后，`resume_output` 才释放同一个回答 A。

### 图上是什么

- 第 2 步支持的运行 S 留在 session `enabled`，使用自己的请求 R。回答 A 是 `active_reply_turn = 1`，`active_reply_origin_group_id = None`。**reply context** 是图上对这两个运行时字段的白话称呼，不是源码类名，也不是第 2 步的 `TentativeBargeInContext`。本例中，它表示回答 A 是当前回答，没有更早的来源语音组。手机写 `无更早语音组（None）`，并在例句行保留 turn 1；桌面保留两个字段名。第 2 步准入的生效识别器类型是 `openai_transcription`。恢复检查读取另一组身份：语音开始 ID S1、S2 的 final，以及 `active_reply_turn = 1`。S1、S2 不是识别器 ID。手机标出准入类型已通过，并写 `恢复读取 S1/S2 final + 当前 turn 1`；输入组由事件卡展示。S1 是第 2 步已经暂存的咳嗽，S2 是后来的语音开始，`final` 是 ASR 完成的结果。A1 起初已听完，A2、A3 起初暂存，桌面的 `waiting for final` 集合从 `{S1}` 开始。
- S1 还在等 final 时 S2 开始。集合变成 `{S1, S2}`，演出 coordinator 把后来的开始并入未完成的 S1。手机事件卡也演出这次加入。
- S1 的 final 文本为空。集合变成 `{S2}`，整组还没完成，所以 A2、A3 继续暂存。
- S2 的 final 也为空。集合变空，`resume_output[turn 1]` 释放回答 A。A2 先播，A3 后播；末相显示 A2 已听完、A3 播放中。LLM/TTS 工作记录保持运行。
- 没有文字变成新的用户消息。这条构造路径没有更新的已确认输入。

### 公式

$$R=(P=\varnothing)\land(E=0)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $R$ | 这个构造例能否恢复回答 A | `TentativeBargeInPolicy.transcript_final` |
| $P$ | 仍在等待成功 final 的 speech ID | 图上的等待集合 |
| $E$ | 这个 input group 里非空 final 的数量 | 本步；两份 final 文本都为空 |

policy 还要求 `active_reply_turn` 没有换，并且没有更新的已确认输入。`active_reply_origin_group_id` 帮助 `bind_reply` 判断回答是否早于这个语音组；恢复时不会再对它做相等检查。「更新的已确认输入」指后来含有非空 final 的一组。S2 只是更新的开始，而且本例两份 final 都为空，所以没有更新的已确认输入。

### 代入图上的数

| 动画时点 | $P$ | $E$ | $R$ |
|---|---|---|---|
| S2 开始前 | `{S1}` | $0$ | 否 |
| S2 加入后 | `{S1, S2}` | $0$ | 否 |
| S1 空 final 到来后 | `{S2}` | $0$ | 否 |
| S2 空 final 到来后 | $\varnothing$ | $0$ | 是 |

### 源码背景

**独立的固定测试，不在图上。** 一份 final 的 ID 如果都已经接受过，就不会产生新的接受结果。只要还有未接受的 ID，final 就必须按排序后的等待顺序，精确匹配下一个前缀。等待集合是 `{1,2,3}` 时，final `[1,2]` 留下 `{3}`；重播 `[1,2]` 会被忽略，仍留下 `{3}`；随后的 `[3]` 完成整组并恢复 turn 1。到了后来的 `{4,5}` 组，混入旧 ID 的 `[3,4]` 和不是前缀的 `[5]` 都会报错，不会接受未匹配的后缀（`tests/unit_test/pipeline/test_session_graph.py:1723-1769`）。

整组等待集合变空后，coordinator 对同一个回答发出 `resume_output`。这就是图上「回答 A 重新播放」对应的代码命令。graph 把 `active_reply_turn` 和 `active_reply_origin_group_id` 交给 policy，让这份运行时回答状态与第 2 步的准入上下文分开。

Dialog 是把 final transcript 变成模型对话记录的组件，只拼接非空 final 文本。本例合并文本为空，所以 `handle_automatic_final` 不调用 `queue_input`，也不创建新的用户 turn。

### 接下来

下一步给 S1 非空 final「停止」。它在 S2 完成前删除暂存的回答，再由 Dialog 取消旧工作。第 5 步讲 ASR 失败。

来源：`sglang_omni/pipeline/tentative_barge_in.py:39-149`；`sglang_omni/pipeline/session_graph.py:138-167,205-230,299-319`；`sglang_omni/models/streaming_cascade/dialog.py:583-644`；`tests/unit_test/pipeline/test_session_graph.py:1697-1777`；`docs/developer_reference/full_duplex_guide.md:303-305`。

## 第 4 步 · 非空文本在整组完成前删除回答

> **一句话：** S1 的非空 final「停止」在 S2 完成前删除回答 A 的暂存声音，随后 Dialog 取消旧模型工作。

### 图上是什么

- 构造输入是 S1 final「停止」和 S2 final「空」。回答 A 从暂存开始，等待集合是 `{S1, S2}`。
- S1 的非空 final 立即删除 A2、A3。等待集合仍是 `{S2}`，所以删除声音不需要等整组完成。
- Dialog 收到「停止」，取消旧 LLM/TTS 工作。S2 还没有 final，所以这一相还不出现下一条用户消息。
- S2 的 final 为空，整组完成，「停止」成为下一条用户消息。A2、A3 保持没听到，不会恢复。
- 脚注分开两个执行者：coordinator 删除播放输出，Dialog 发出取消模型工作的正式 interrupt。

### 公式

$$F=(E>0)\qquad R=(P=\varnothing)\land(E=0)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $F$ | 旧回答的剩余播放是否被删除 | `TentativeBargeInPolicy.transcript_final` |
| $R$ | 回答 A 能否恢复，沿用第 3 步的规则 | 第 3 步 |
| $E$ | 这个 input group 里非空 final 的数量 | 本步；S1 含有「停止」 |
| $P$ | 仍在等待成功 final 的 speech ID | 图上的等待集合 |

非空 final 让 $F$ 成立，即使 $P$ 还没变空。这个例子不可能同时满足两条规则。

### 代入图上的数

| 动画时点 | $P$ | $E$ | $F$ | $R$ | 模型工作或用户消息 |
|---|---|---|---|---|---|
| S1 final 到来前 | `{S1, S2}` | $0$ | 否 | 否 | 旧工作运行 |
| S1 说「停止」后 | `{S2}` | $1$ | 是 | 否 | 删除播放输出 |
| Dialog 收到「停止」后 | `{S2}` | $1$ | 是 | 否 | 请求取消旧工作；还没有用户消息 |
| S2 空 final 到来后 | $\varnothing$ | $1$ | 是 | 否 | 「停止」成为下一条用户消息 |

### 源码背景

final 带非空文本时，policy 立即返回 `INTERRUPT`。`SessionGraphRunner` 先删除这个精确回答的播放输出，再转发 transcript。仅这条命令不会取消模型工作。

Dialog 的 `handle_automatic_final` 看到合并后的非空文本，调用 `interrupt_reply`。该方法在 `dialog.py:976` 发出正式 `INTERRUPT`，取消 LLM/TTS 工作。`handle_automatic_final` 在整组未完成时返回，只在完成后调用 `queue_input`，所以 S2 仍在等待时，S1 的文字不会单独生成用户消息。

### 接下来

下一步另起一个失败分支，回到本步起初的暂存回答，而不是接着「停止」后的结果。它把 S1 改回空 final，再让 S2 的 ASR 请求出错，不再产生 final。失败请求留下未解决的 S2，随后关闭 session，回答 A 不恢复。

来源：`sglang_omni/pipeline/tentative_barge_in.py:74-149`；`sglang_omni/pipeline/session_graph.py:205-230,256-305`；`sglang_omni/models/streaming_cascade/dialog.py:583-644,943-976`；`docs/developer_reference/full_duplex_guide.md:299-305`。

## 第 5 步 · ASR 失败没有 final，随后关闭 session

> **一句话：** S2 的 ASR node 先关闭，graph router 才读出错误；随后整个 graph 取消其余 task，丢掉回答 A 的暂存输出，但不把 A 标成完成。

### 图上是什么

- 这是另起的失败分支，回到第 4 步起初、尚未出现「停止」结果的暂存回答。S1 改回成功的空 final，S2 遇到构造的 HTTP 500 ASR 错误。A1 已经播给听者，A2、A3 重新从暂存开始。
- **第 1 相：** S1 的空 final 把等待集合从 `{S1, S2}` 变为 `{S2}`，台上的游标从 `—` 变为 `S1`。`final 游标 = S1` 概括 policy 的 `latest_final_speech_id` 和 Dialog 的 `last_consumed_automatic_final_id`。两个记录都不会因 S2 前进。整组尚未完成，Dialog 不调用 `queue_input`，也不新增用户消息。
- **第 2 相：** S2 返回 HTTP 500，未能产生 final。`ComponentSession.finished` 记录组件 task 的错误。等待集合仍是 `{S2}`；S2 final 没有到达 policy 或 Dialog，所以没有 `resume_output` 或 `INTERRUPT` 决定。
- **第 3 相：** 失败的 read 请求被取消并拒绝。这个请求级取消不点名回答 A，也不发送针对回答 turn 的 `INTERRUPT`。
- **第 4 相：** ASR node session 先关闭。组件 task 先被取消并等待结束，随后 `OpenAITranscriptionRecognizer.close` 等待 `client.aclose()`。scheduler 标记 node session 已关闭，coordinator 再移除这个 node session。
- **第 5 相：** node session 关闭后，输出传递者才报告保存的错误并开始关闭整个 graph。台上保持回答 A 未完成、`active_reply_turn` 未清空。
- **第 6 相：** 整个 graph 取消其余本地 node、reply task。A2、A3 从暂存变为没听到。graph 清除 `held_turn`，随后运行时丢弃仍绑定回答 A 的 graph，不把 A 标成完成。
- 末相舞台记录不恢复、没有正式 `INTERRUPT`、没有用户消息，也没有清空 `active_reply_turn`。第 3 相的事件卡写 `无回答 INTERRUPT`，末相卡保留 A 未完成。`关闭前 · 等待 final：{S2}` 标明关闭前最后的 policy 状态，不是关闭后仍活动的组。
- 本例没有构造迟到的 S2 final。脚注只声明源码支持的边界：关闭会取消 task 并清除排队输出。本例不展示重试或恢复超时。

### 公式

$$P_{\mathrm{after}}=P_{\mathrm{before}}\setminus F$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $P_{\mathrm{before}}$ | 一份 ASR 结果到来前仍在等待的 speech ID | 图上的等待集合 |
| $F$ | 这次结果成功发出的 final 所携带的 speech ID | `OpenUtterance.pump` 和 `TentativeBargeInPolicy.transcript_final` |
| $P_{\mathrm{after}}$ | 这次结果之后仍在等待的 speech ID | 本步 |

成功的空 final 也有 $F=\{S1\}$，空文本不影响它是一份 final。ASR 错误则令 $F=\varnothing$，因为没有发出 final。第 3 步的恢复规则仍要求 $P_{\mathrm{after}}=\varnothing$。

### 代入图上的数

| 动画时点 | $P_{\mathrm{before}}$ | $F$ | $P_{\mathrm{after}}$ | 回答决定 |
|---|---|---|---|---|
| S1 final 到来前 | `{S1, S2}` | 尚未产生 | `{S1, S2}` | 继续暂存 |
| S1 成功得到空文本 | `{S1, S2}` | `{S1}` | `{S2}` | 继续暂存 |
| S2 返回 HTTP 500 | `{S2}` | $\varnothing$ | `{S2}` | 不作恢复或打断决定 |

session 关闭不是另一次 `transcript_final` 调用。台上的关闭顺序是：

| 相位 | 改变的对象 | 进入下一相前的结果 |
|---|---|---|
| 2 | ASR 组件 task | `finished` 记录 HTTP 500；S2 没有 final |
| 3 | 失败的 read 请求 | read 请求被取消并拒绝；回答 A 没有针对 turn 的取消 |
| 4 | ASR node session | 组件 task 取消 → `client.aclose()` → node session 关闭并移除 |
| 5 | graph router | 已关闭 node 的错误开始关闭整个 graph；回答 A 未标完成 |
| 6 | 其余 graph node 和暂存输出 | 本地 task 取消 → A2／A3 丢弃 → `held_turn=None` → graph 丢弃 |

### 源码背景

`OpenAITranscriptionRecognizer` 先调用 `response.raise_for_status()`，再验证并发出 final transcript，因此 HTTP 500 不能把 S2 附到一份 final 上。这个 recognizer 使用一次整段 HTTP POST，所以本步的「ASR stream close」指取消组件 task 后调用 `httpx.AsyncClient.aclose()`，不是关闭一条流式转写连接（`models/streaming_cascade/recognizers.py:280-315`）。

第 4、5 相的顺序由两个源码条件决定。`session_outputs` 只有在 `session.is_closed` 变为 true 后才抛出保存的错误，而 `cleanup_session` 先关闭 stage owner，再设置这个标记（`pipeline/sessions.py:576-632,1098-1108,1117-1157`）。`SessionScheduler.close_session` 先调用组件 hook，再标记自己的 `StageSession` 已关闭（`scheduling/session.py:595-617`）。read 请求的失败路径会安排这次清理（`pipeline/sessions.py:793-807,997-1017`）。清理结束后，`route_graph_outputs` 抛出保存的错误，`graph_task.done` 调用 `begin_graph_close`（`pipeline/session_graph.py:727-750,1019-1030`）。

**回答与历史边界。** 这条路径不调用 `Dialog.end_reply` 或 `Dialog.interrupt_reply`，不发送正式 `INTERRUPT`，不调用 `TentativeBargeInPolicy.reply_finished`，也不执行 `active_reply_turn = None`。graph 关闭会取消本地 node、reply task，清除保留输出和 `held_turn`，再移除仍绑定 A 的运行时对象（`pipeline/session_graph.py:1528-1594`；`models/streaming_cascade/session.py:208-215`；`models/streaming_cascade/base.py:356-398`）。整组没有完成，所以 S1、S2 不新增用户消息。关闭不对 `Dialog.messages` 做终态更新，也不会把 A1 作为已听前缀提交（`models/streaming_cascade/dialog.py:583-675,853-880,943-978`）。

**迟到事件边界 · 未画出。** 本例没有迟到的 S2 final 需要隔离。关闭前，policy 的重播检查可以忽略已经消费的 final。关闭后，源码支持的边界是取消 task 并清除队列和保留输出，没有 ASR 专用的关闭后游标检查。固定测试覆盖重播和一般的暂存终态关闭，不覆盖双 ID ASR 失败的端到端路径，也不覆盖关闭后的迟到 ASR final（`tests/unit_test/pipeline/test_session_graph.py:1698-1769,2695-2729`）。

### 接下来

恢复路径在这里收束。成功的空 final 可以恢复，非空 final 可以打断，ASR 失败则关闭 session，不虚构回退路径。

来源：`sglang_omni/models/streaming_cascade/recognizers.py:63-97,280-315`；`sglang_omni/models/streaming_cascade/session.py:75-95,208-215`；`sglang_omni/models/streaming_cascade/base.py:356-398`；`sglang_omni/scheduling/session.py:595-645`；`sglang_omni/pipeline/sessions.py:576-632,793-807,997-1017,1098-1157`；`sglang_omni/pipeline/tentative_barge_in.py:74-149`；`sglang_omni/pipeline/session_graph.py:727-750,1019-1030,1528-1594`；`sglang_omni/models/streaming_cascade/dialog.py:583-675,853-880,943-978`；`tests/unit_test/pipeline/test_session_graph.py:1698-1769,2695-2729`；`docs/developer_reference/full_duplex_guide.md:297-305`。
