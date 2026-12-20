## 第 1 步 · 关闭请求需要结果

> **一句话：** 客户端请求关闭一个 session，其中含有 `partial` 的回答仍未完成，但请求本身没有给出结果。

### 图上是什么

- 这是 `/v1/realtime` 上的 成功例子，另起一例，不接着使用第 19 章 `/v1/session` 的 session S。
- 回执是客户端可见的事件或 WebSocket 关闭帧，用来报告关闭结果。第 12 章第 10 步已经展示 WebSocket 传递事件。
- 蓝色回答卡是可见的，因为客户端已收到 `response.created`。scripted adapter 的回答文字是 `partial`，这不表示客户端已经读过这段文字。回答还没有最终状态。
- 关闭请求是 `session.close`，带 `event_id="client_session.close"`。这个 id 是客户端给请求贴的标签，用来把后续事件对应到这次请求。
- 三组结果仍无答案：回答的文字和最终状态、`session.closed` 或清理错误、WebSocket 关闭消息。成功和失败都要看这三组。编号只标组别，不表示到达顺序。
- 同一请求从未发出，变为已发出，再变为 runtime 已收到。回答、session 和 socket 的结果不会提前出现。

### 代入图上的数

| 图上对象 | 数量 | 已知什么 |
|---|---:|---|
| 未完成的可见回答 | 1 | 文字是 `partial` |
| 关闭请求 | 1 | `event_id="client_session.close"` |
| 未回答的结果组 | 3 | 回答文字和状态、session 事件、WebSocket 关闭帧未知 |

这些数量只描述这个公开测试例，不是吞吐、耗时或资源测量。

### 源码背景 · 未画出

公开测试例 在发送关闭前调用 `receive_until("response.created")`。这证明回答已经可见，不证明客户端已经读过文字 delta。protocol 调用 `runtime.close` 时提供 `client_closed` 作为关闭原因。服务器生成的 event id 是随机值，本图有意不写。

第 3 章第 9 步已讲反向 owner 关闭和容量保留。第 16 章处理 ASR 触发的关闭，第 19 章在 session 存活时替换一个节点。本步不重演这些机制。

### 接下来

第 2 步跟随这个请求进入 `CLOSING`，看哪些 pending 输入被丢弃，以及正常回执出现前要等待哪些清理。

来源：`sglang_omni/serve/realtime/protocol.py:113-121,275-278`；`sglang_omni/serve/realtime/runtime.py:915-932`；`sglang_omni/serve/realtime/output_buffer.py:388-392`；`tests/unit_test/serve/test_realtime_duplex_session.py:107-113,464-482`。

## 第 2 步 · 清理挡住关闭结果

> **一句话：** runtime 进入 `CLOSING`，丢弃 pending 输入，等待 adapter 和本地 task 清理，再给出正常关闭结果。

### 图上是什么

- 同一成功例子保留 `client_session.close` 和回答文字 `partial`。runtime 从 `OPEN` 变为 `CLOSING`，原因是 `client_closed`。
- pending 输入指已经收到但尚未处理的声音或图像。这个按源码构造的变化例明确允许图像输入。构造的 `pending_pcm=[input]` 和 `pending_frames=[image]` 都变成空数组。两项被丢弃，没有被处理。
- adapter 是 runtime 连接后端 session 的纽带。`await adapter.close()` 等待这条连接关闭，包括关闭后端 session 和取消输出读取。
- `cleanup_timeout_s=30` 是默认 adapter 等待上限，不是实测耗时，也不是整个关闭的期限。
- `cancel_local_tasks` 另外取消并等待 runtime 的 `pump` 和 `watchdog` 两个 worker。pump 处理输入，watchdog 处理超时。
- 关闭时生成的 `response.output_text.done`、`response.done`、`session.closed` 和 WebSocket 关闭消息在本步始终等待。较早的文字 delta 可能已经发出，清理不会收回它。两段清理都结束后，下一步才给出正常结果。

### 公式

$$l_A=l_L=30\ \mathrm{s}$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $l_A$ | `await adapter.close()` 的配置超时 | 30 s | `RuntimeLimits.cleanup_timeout_s` |
| $l_L$ | 传给本地 task 取消的超时 | 每轮 `asyncio.wait` 30 s | `RuntimeLimits.cleanup_timeout_s` |

这些是分开的等待上限。本地清理最多进行两轮取消，bridge 的输出读取也另外等待。公式不定义 30 s 的总关闭期限。

### 代入图上的数

| 记录 | 清理前 | 台上等待后 | 含义 |
|---|---|---|---|
| `pending_pcm` | `[input]` | `[]` | 构造的 pending 声音被丢弃 |
| `pending_frames` | `[image]` | `[]` | 构造的 pending 图像被丢弃 |
| adapter 等待上限 | 30 s | 源码推导例中返回 | 配置值，不是耗时 |
| 关闭时生成的终态事件 | 发出 0 项 | 本步仍发出 0 项 | 第 3 步在清理后发出 |

### 源码背景 · 未画出

公开成功例子只允许声音输入。本步的 pending 图像项是另一个按源码构造的变化例，台上明确允许图像输入；没有这项允许，`append_image` 会拒绝图像。pending 项只演示清空，不声称公开 fixture 含有图像。

`SessionBridge.close()` 先标记 closing，移除 playback-control sink，等待 `client.close_session(identity)`，再在 `finally` 取消输出读取。`cancel_local_tasks` 最多两轮取消未完成的 task，每轮分开等待。不能把这些等待加成一个声称的 30 s 总期限。

第 3 章第 9 步已经讲过反向 owner 清理和未确认关闭后的容量保留。本步停在 realtime 清理边界，不推断 GPU 或原生资源已经释放。

### 接下来

第 3 步让这次清理成功，跟随 `partial` 经过回答文字和状态事件，再读取 `session.closed` 和 WebSocket 1000。

来源：`sglang_omni/serve/realtime/runtime.py:444-446,922-973`；`sglang_omni/serve/realtime/session_bridge.py:618-627`；`sglang_omni/serve/realtime/task_cleanup.py:8-36`；`sglang_omni/serve/realtime/types.py:88-97,119`；`tests/unit_test/serve/test_realtime_duplex_session.py:71-75,464-482`。

## 第 3 步 · 成功后的关闭顺序

> **一句话：** 清理成功后，回答以 `cancelled/client_closed` 结束，`session.closed` 带回客户端 id，随后 WebSocket 以 1000 关闭。

### 图上是什么

- 成功例子起初已经完成清理，回答文字是 `partial`，请求 id 是 `client_session.close`。runtime 仍在 `CLOSING`。
- `response.output_text.done` 恰好携带 `text="partial"`。这是回答的最终文字事件，不是新生成的文字。
- 随后 `response.done` 给出回答 `status="cancelled"` 和 `reason="client_closed"`。cancelled 表示客户端关闭了未完成回答。
- `session.closed` 接着带回 `client_event_id="client_session.close"`。这个事件排队后，runtime 变为 `CLOSED`。
- sender 按相同顺序发出这些终态事件，再发出 WebSocket `1000/client_closed`。这个纯文字例没有 `response.output_audio.done` 事件。

### 公式

$$T_{\mathrm{text}}<T_{\mathrm{response}}<T_{\mathrm{session}}<T_{\mathrm{socket}}$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---|---|
| $T_{\mathrm{text}}$ | `response.output_text.done` | `text="partial"` | 公开成功测试 |
| $T_{\mathrm{response}}$ | `response.done` | `cancelled/client_closed` | 公开成功测试 |
| $T_{\mathrm{session}}$ | `session.closed` | `client_event_id="client_session.close"` | 公开成功测试 |
| $T_{\mathrm{socket}}$ | WebSocket 关闭 | `1000/client_closed` | 公开成功测试 |

这里的 $<$ 表示本例中客户端看到的顺序，不表示耗时。

### 代入图上的数

| 顺序 | 客户端看到的结果 | 精确 payload |
|---:|---|---|
| 1 | 回答文字终态 | `response.output_text.done.text="partial"` |
| 2 | 回答状态终态 | `response.done.status="cancelled"`；reason 为 `client_closed` |
| 3 | session 终态 | `session.closed.client_event_id="client_session.close"` |
| 4 | 连接关闭 | WebSocket `1000/client_closed` |

### 源码背景 · 未画出

`finish_responses` 会跳过不可见或已有终态的回答。对这个可见的纯文字回答，它把 `TextFinished` 和 `ResponseFinished` 放入队列，不生成声音事件。`enqueue_terminal(Closed)` 保留 control 标记的回答终态，丢弃排队媒体。runtime 在 sender 发完队列前就变成 `CLOSED`，所以 runtime 状态和 socket 关闭是两个时点。

WebSocket 1000 确认本例的正常协议关闭，不测量 GPU 显存，也不证明所有外部资源都已消失。

### 接下来

第 4 步另起一个按源码构造的 client-close 变化例，设置 `should_stall_close=true`。adapter 等待超时后，本地清理仍会完成。fatal `cleanup_timeout` 和 WebSocket 1011 取代正常回执。

来源：`sglang_omni/serve/realtime/runtime.py:950-973`；`sglang_omni/serve/realtime/output_buffer.py:336-386,388-429`；`sglang_omni/serve/realtime/projection.py:343-360`；`sglang_omni/serve/realtime/protocol.py:113-160`；`tests/unit_test/serve/test_realtime_duplex_session.py:464-482`。

## 第 4 步 · 清理卡住后，失败回执取代正常回执

> **一句话：** 一个按源码构造的 client-close 变化例让 `adapter.close()` 卡住。等待超时后，fatal `cleanup_timeout` 取代 `session.closed`。

### 图上是什么

- 新的 client-close 变化例不使用成功例的回答。它的 `ScriptedAdapter` 设置 `should_stall_close=true`，保留默认 `reply=[]`，所以没有包含 `partial` 的回答。
- 卡住指 `adapter.close()` 一直不返回。fake 先设置 `adapter.is_closed=true`，再等待一个不会到来的事件。这个标记不证明后端资源已经释放。
- 配置的等待上限是 `0.05 s`。`asyncio.wait_for` 到期后抛出 `TimeoutError`。第 2 步的默认值是 30 s。600 倍只比较配置值，不是实际耗时。
- runtime 进入 `finally`，另外取消并等待本地 task。这段等待结束后，台上才把本地清理标为完成，再把输出队列标为已清空。
- runtime 让 fatal `cleanup_timeout` 入队，不进入成功路径。`session.closed` 始终不发出。错误入队后，runtime 变为 `CLOSED`。
- sender 发出 `error`，其中 `sglang.fatal=true`、`error.code="cleanup_timeout"`、`error.message=""`、`error.event_id="client_session.close"`。随后 WebSocket 以 `1011/cleanup_timeout` 关闭。这条路径上，客户端不应再等待 `session.closed`。

### 公式

$$\frac{30\ \mathrm{s}}{0.05\ \mathrm{s}}=600$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $30\ \mathrm{s}$ | `cleanup_timeout_s` 的默认值 | 30 s | `RuntimeLimits` |
| $0.05\ \mathrm{s}$ | 公开失败测试的等待上限 | 0.05 s | `CLEANUP_TIMEOUT_SECONDS` |
| $600$ | 两个配置值的比值 | 600 倍 | 左侧除法 |

这个比值只比较超时配置。它不能验证清理卡住的机制，也不表示提速、实测关闭耗时或整个关闭的期限。

### 代入图上的数

| 对象 | 台上的确切结果 | 谁使用这个结果 |
|---|---|---|
| adapter | `is_closed=true`；事件等待不返回；`wait_for` 抛出 `TimeoutError` | runtime 捕获清理失败 |
| 本地 task 和输出 | `finally` 取消并等待；本地清理完成；输出队列清空 | runtime 完成另一路独立清理 |
| 回答 fixture | `reply=[]` | 不把第 3 步的 `partial` 回答搬过来 |
| 正常 session 回执 | 不发出 `session.closed` | 客户端收不到成功回执 |
| error 事件 | fatal `cleanup_timeout`；message 为空；客户端 id 为 `client_session.close` | 客户端得知清理失败 |
| runtime | 错误入队后变为 `CLOSED` | sender 可以收尾并关闭连接 |
| WebSocket | `1011/cleanup_timeout` | 客户端看到异常关闭，而不是 WebSocket 1000 |

### 源码背景 · 未画出

公开测试有一个立即报错的 client-exception 分支，还有一个清理卡住的 context-timeout 分支。本步构造第三个教学变化例：保留客户端 `session.close`、它的 event id 和 `reply=[]`，但设置 `should_stall_close=true`。这是按源码推导的变化例，不声称公开测试跑过这个 client-close 版本。公开的卡住分支改用 `context_exhausted`，并提供 `TurnFailure`。

fixture 仍配置 `close_error="release failed"`，但卡住的分支不会执行到这个异常。`run_close` 把 `TimeoutError` 存为 `cleanup_error`，再用 `str(cleanup_error)` 生成失败 message。这里的字符串为空，所以台上写 `message=""`，不写 `release failed`。

`output_buffer.clear()` 在本地清理后丢弃排队中的 envelope 和优先控制项，不收回已经发出的事件。这个 fixture 使用 `reply=[]`，本步不声称早先的 `partial` 回答还会产生最终回答事件。先入队再 CLOSED，以及先 error 再关闭 socket 的顺序来自实现，不是新增测试断言。

WebSocket 1011 报告协议结果，不证明 GPU 显存或所有外部资源都已释放。`adapter.is_closed=true` 只是 fake adapter 在无限等待前设置的标记。

### 全书收束

客户端正常关闭时，可见回答结束，发出 `session.closed`，WebSocket 以 1000 关闭。这次清理卡住后，另一路本地等待仍会完成，输出队列也会清空。随后客户端收到 fatal `cleanup_timeout`，收不到 `session.closed`，WebSocket 以 1011 关闭。两组回执回答了本章开场的问题。

来源：`sglang_omni/serve/realtime/runtime.py:78,922-973`；`sglang_omni/serve/realtime/output_buffer.py:229-232,336-386`；`sglang_omni/serve/realtime/projection.py:343-360`；`sglang_omni/serve/realtime/protocol.py:113-160`；`sglang_omni/serve/realtime/types.py:88-97`；`tests/unit_test/fixtures/realtime_fakes.py:63-77,105-112`；`tests/unit_test/serve/test_realtime_duplex_session.py:44,107-113,743-784`。
