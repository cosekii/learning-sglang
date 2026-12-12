## 第 1 步 · 以后的回答需要切点

> **一句话：** 打断保存了全部 29 个字符，交付快照给以后的回答提供了第一个可用位置。

### 图上是什么

- 这是一个新的普通 cascade 构造回答。之前的用户说 `Count for me.`，回答 A 生成 `One two three four. Five six.`，随后确认文字「停止」打断它。稍后的用户文本 `wait, what?` 虽然可见，但还没有排队。
- `item_1` 是 response item 的名字，`turn=1` 是内部回答编号。第 2 步用它们路由客户端报告。
- 切点是用来限定旧文本前缀的声音时间。`D` 统计交给连接的声音，`H` 是客户端报告已经播放的位置。第 12 章第 1 步已经介绍过这个区别。
- 动画先停止回答，保存全文和进度，再把 `D` 从未知改为 `2,300 ms`。末相卡说明以后的回答已有位置，但新用户消息还没有启动它。

### 公式

$$G=\mathrm{known}(D)\lor\mathrm{known}(H)\qquad N=|T|$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $G$ | 下一次语音回答是否有可用位置 | `Dialog.respond_to_waiting` |
| $D$ | 这个回答已经交给连接的声音 | `DeliveryPacer.sent()`；图上的快照 |
| $H$ | 客户端报告已经播放的声音 | 稍后的客户端 truncate |
| $N$ | 完整回答的字符数 | `HISTORY_REPLY_CHAR_COUNT` |
| $T$ | 尚未裁切的完整回答文本 | `HISTORY_REPLY_FULL_TEXT` |

已知的 0 也算已知。未知位置和位置为 0 不是一回事。

### 代入图上的数

$$N=29\text{ 个字符}\qquad D=2{,}300\text{ ms}$$

| 动画时点 | $D$ | $H$ | $G$ | 下一用户 |
|---|---|---|---|---|
| 交付快照前 | 未知 | 未知 | 否 | 未排队 |
| 交付快照后 | $2{,}300$ ms | 未知 | 是 | 未排队 |

这个位置让用户到来后的回答可以开始。它自己不会启动回答。

### 图外推导 · 未画出

交付更新也会用 $C=\min(2{,}300,H_{\text{缺失}})=2{,}300$ ms 重算历史。不超过这个时间的最后一个构造词尾是 2,000 ms，所以只按交付位置裁切时 `text_end=19`。第 3 步改为放大后来的客户端切点 `H=1,600`。这里说的是源码行为，不是舞台上另一个可见结果。

### 源码背景

`DeliveryPacer.sent()` 测量连接交接，所以 `D` 不能证明听者已经播放 2,300 ms。graph 在清除输出前快照旧回答自己的位置。旧回答的迟到报告保留这份快照，不会借用更新回答的位置。

### 接下来

客户端为 `item_1` 报告 `H=1,600 ms`。下一步把这份报告路由到同一个内部 turn。

来源：`sglang_omni/pipeline/session_delivery.py:161-177`；`sglang_omni/pipeline/session_graph.py:383-392,583-608`；`sglang_omni/models/streaming_cascade/dialog.py:561-579,943-1002,1036-1072`；`tests/unit_test/pipeline/test_session_graph.py:2860-2889`。

## 第 2 步 · 按 item 名字路由客户端报告

> **一句话：** 公开的 `item_1` 和 `1,600 ms` 播放位置变成 `turn=1` 的内部 truncate。

### 图上是什么

- 回答 A 保持 `D=2,300 ms`，起初 `H` 未知。公开请求同时带有 `item_id`、`content_index` 和 `audio_end_ms`。
- `item_id` 是公开 response item 的名字，`audio_end_ms` 是客户端在这个回答里的播放终点。`content_index` 是 Realtime schema 的必填字段，但这条 cascade 不用它做路由键。
- bridge 在分配 response item 时已保存 `item_turns["item_1"] = 1`。动画先查出这个映射，再生成 `{type:"truncate", turn:1, t_ms:1600}`，最后只把回答 A 的 `H` 从未知改为 `1,600 ms`。
- 内部记录不含 `content_index`。末相链条是 `item_1 + 1,600 ms → turn 1 → H=1,600 ms`。

### 公式

$$\mathrm{item\_turns}[\mathrm{item\_id}]=\mathrm{turn}\qquad t_{\mathrm{ms}}=\mathrm{audio\_end\_ms}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $\mathrm{item\_turns}$ | bridge 从公开 item 名字到内部回答 turn 的映射 | `SessionBridge.start_response` |
| $\mathrm{item\_id}$ | 公开 response item 名字 | 客户端请求；本例为 `item_1` |
| $\mathrm{turn}$ | 内部回答编号 | 已保存的映射；本例为 `1` |
| $t_{\mathrm{ms}}$ | 内部 truncate 的播放位置 | `SessionBridge.truncate` |
| $\mathrm{audio\_end\_ms}$ | 客户端报告的本回答播放终点 | 客户端请求；本例为 `1,600` |

### 代入图上的数

$$\mathrm{item\_turns}[\texttt{item\_1}]=1\qquad t_{\mathrm{ms}}=1{,}600\text{ ms}$$

| 字段 | 公开请求 | 内部结果 |
|---|---|---|
| 身份 | `item_id="item_1"` | `turn=1` |
| 位置 | `audio_end_ms=1600` | `t_ms=1600` |
| 必填内容字段 | `content_index=0` | 不转发 |
| 路由后的回答状态 | — | `D=2,300 ms`，`H=1,600 ms` |

### 失败与版本边界

未知 `item_id` 会抛出 `ProtocolError("item_not_found")`，不会回退到最新回答，也不会改变 `H`。已知 item 若指向不能再裁切的回答，Dialog 会忽略它，历史不变。

旧 speech pipeline 另有 `content_index == 0` 规则，并删除整个 assistant item。那条规则和结果不适用于这条 Session-graph cascade；这里会保留一个前缀。

### 接下来

路由后的 `H=1,600 ms` 与已有 `D=2,300 ms` 会合。下一步用两者选出 forced 词尾和文本前缀。

来源：`sglang_omni/serve/realtime/schema.py:310-314`；`sglang_omni/serve/realtime/protocol.py:267-274`；`sglang_omni/serve/realtime/runtime.py:510-516`；`sglang_omni/serve/realtime/session_bridge.py:355-364,479-491`；`sglang_omni/models/streaming_cascade/dialog.py:568-579`；`sglang_omni/serve/realtime/session.py:551-595`。
