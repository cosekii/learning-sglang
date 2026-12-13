## 第 1 步 · 关闭请求需要结果

> **一句话：** 客户端请求关闭一个 session，其中含有 `partial` 的回答仍未完成，但请求本身没有给出结果。

### 图上是什么

- 这是 `/v1/realtime` 上的 Run C，另起一例，不接着使用第 19 章 `/v1/session` 的 session S。
- 回执是客户端可见的事件或 WebSocket 关闭帧，用来报告关闭结果。第 12 章第 9 步已经展示 WebSocket 传递事件。
- 蓝色回答卡是可见的，因为客户端已收到 `response.created`。scripted adapter 的回答文字是 `partial`，这不表示客户端已经读过这段文字。回答还没有最终状态。
- 关闭请求是 `session.close`，带 `event_id="client_session.close"`。这个 id 是客户端给请求贴的标签，用来把后续事件对应到这次请求。
- 三组结果仍无答案：回答的文字和最终状态、`session.closed` 或清理错误、WebSocket 连接关闭帧。成功和失败都要看这三组。编号只标组别，不表示到达顺序。
- 同一请求从未发出，变为已发出，再变为 runtime 已收到。回答、session 和 socket 的结果不会提前出现。

### 代入图上的数

| 图上对象 | 数量 | 已知什么 |
|---|---:|---|
| 未完成的可见回答 | 1 | 文字是 `partial` |
| 关闭请求 | 1 | `event_id="client_session.close"` |
| 未回答的结果组 | 3 | 回答文字和状态、session 事件、WebSocket 关闭帧未知 |

这些数量只描述这个公开 fixture，不是吞吐、耗时或资源测量。

### 源码背景 · 未画出

公开 fixture 在发送关闭前调用 `receive_until("response.created")`。这证明回答已经可见，不证明客户端已经读过文字 delta。protocol 调用 `runtime.close` 时提供 `client_closed` 作为关闭原因。服务器生成的 event id 是随机值，本图有意不写。

第 3 章第 9 步已讲反向 owner 关闭和容量保留。第 16 章处理 ASR 触发的关闭，第 19 章在 session 存活时替换一个节点。本步不重演这些机制。

### 接下来

第 2 步跟随这个请求进入 `CLOSING`，看哪些 pending 输入被丢弃，以及正常回执出现前要等待哪些清理。

来源：`sglang_omni/serve/realtime/protocol.py:113-121,275-278`；`sglang_omni/serve/realtime/runtime.py:915-932`；`sglang_omni/serve/realtime/output_buffer.py:388-392`；`tests/unit_test/serve/test_realtime_duplex_session.py:107-113,464-482`。
