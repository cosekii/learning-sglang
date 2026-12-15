## 第 1 步 · 以后的回答需要切点

> **一句话：** 打断保存了全部 29 个字符，交付快照给以后的回答提供了第一个可用位置。

### 图上是什么

- 这是一个新的普通 cascade 构造回答。之前的用户说 `Count for me.`，回答 A 生成 `One two three four. Five six.`，随后客户端的 `response.cancel` 控制打断它。稍后的用户文本 `wait, what?` 虽然可见，但还没有排队。cancel 控制不会产生用户消息。
- 开场路线是「回答 A 声音 → D/H 切点 → 下一次 LLM prompt」。不裁切，LLM 可能把没播给用户的文字当成用户已经听过。
- session bridge 为回答 A 分配了 `item_1`，并保存 `turn=1`。item 是公开 response 名字，turn 是内部回答编号。第 2 步用它们路由客户端报告。
- 切点是用来限定旧文本前缀的声音时间。`D` 统计交给连接的声音，`H` 是客户端报告已经播放的位置。第 12 章第 1 步已经介绍过这个区别。
- 动画先停止回答，保存全文和进度，再把 `D` 从未知改为 `2,300 ms`。这里的 `progress` 是 `(text_end, audio_ms)` 记录对。`text_end` 是到某个边界为止的累计字符数，`audio_ms` 是这个边界的声音终点。末相卡说明以后的回答已有位置，但新用户消息还没有启动它。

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

来源：`sglang_omni/pipeline/session_delivery.py:161-177`；`sglang_omni/pipeline/session_graph.py:383-392,583-608`；`sglang_omni/models/streaming_cascade/dialog.py:561-579,943-1002,1036-1072`；`docs/developer_reference/full_duplex_guide.md:1463`；`tests/unit_test/pipeline/test_session_graph.py:2860-2889`。

## 第 2 步 · 按 item 名字路由客户端报告

> **一句话：** 公开的 `item_1` 和 `1,600 ms` 播放位置变成 `turn=1` 的内部 truncate。

### 图上是什么

- 回答 A 保持 `D=2,300 ms`，起初 `H` 未知。公开请求同时带有 `item_id`、`content_index` 和 `audio_end_ms`。
- `item_id` 是公开 response item 的名字，`audio_end_ms` 是客户端在这个回答里的播放终点。`content_index=0` 表示 `item_1` 的第一部分内容。Realtime schema 要求带上这个字段，但这条 cascade 不转发它，也不用它做路由键。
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

## 第 3 步 · 切在最后一个完整词尾

> **一句话：** `1,600 ms` 的切点选中 `1,500 ms` 词尾，历史保留 13 个字符并发出 `reply.heard(text_end=13)`。

### 图上是什么

- forced 对齐是可选 worker，报告已完成句子的词尾。构造的第一句有四个点。第二句的文本已经完整，但声音尚未完成。本例没有 heard-ASR（识别已播片段）为这段声音补边界。
- 桌面上的时间尺和候选行共用同一毫秒刻度。手机在候选行保留同样的边界值，但不画时间尺。动画先算出 `C=1,600`，接受 3、7、13 字符候选，再因 `2,000 > 1,600` 拒绝 19 字符候选。
- 同一份全文记录在第 13 个字符处改变。蓝色标出保留前缀，橙色标出「four.」里听过但没有完整词尾的片段，灰色标出删除文本。
- `uncertain=true` 表示切点晚于保留边界，而且后面还有非空白文本。它是存储的 assistant 条目上的标记，不是模型置信度。另一个 `reply.heard(text_end=13)` 事件只报告保留前缀的长度。第 5 步的省略号和裁切说明来自 `is_cut`，不来自这个 uncertain 标记。

### 公式

$$C=\min(\{D,H\}\cap\mathbb{K})$$
$$(b_t,b_{\mathrm{ms}})=\max(\{(p_t,p_{\mathrm{ms}}):p_{\mathrm{ms}}\le C\}\cup\{(0,0)\})$$
$$K=T[:b_t].\mathrm{rstrip}()\qquad U=(C>b_{\mathrm{ms}})\land(T[b_t:].\mathrm{strip}()\ne\varnothing)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $C$ | 实际生效的切点 | `Dialog.truncate` |
| $\mathbb{K}$ | 已知位置；未知字段不在集合里 | 第 1 步的等待规则 |
| $D,H$ | 交付位置与客户端播放位置 | 第 1、2 步 |
| $(b_t,b_{\mathrm{ms}})$ | 选中的字符终点和声音终点，缺省为 $(0,0)$ | `heard_prefix` |
| $(p_t,p_{\mathrm{ms}})$ | 一个进度边界 | 构造的 forced 对齐点 |
| $K$ | 去掉尾部空白后保留的文本前缀 | `Dialog.truncate` |
| $U$ | 听过的声音是否越过保留边界并进入剩余文本 | `heard_prefix`；图上为 `uncertain` |
| $T$ | 完整的 29 字符回答 | `HISTORY_REPLY_FULL_TEXT` |

$(0,0)$ 缺省值定义了空候选集的结果，避免没有合格边界时 `max` 无定义。

本例有一个句尾和一个 forced 词尾，二者都是 `(19,2000)`。完全相同的重复点不改变结果。Python 按顺序比较 `(text_end, audio_ms)` 元组；若两个不同候选的 `audio_ms` 相同，`text_end` 较大的候选胜出。

### 代入图上的数

$$C=\min(2{,}300,1{,}600)=1{,}600\text{ ms}$$

| 前缀 | $p_t$ | $p_{\mathrm{ms}}$ | 与 $C$ 比较 | 结果 |
|---|---:|---:|---|---|
| `One` | 3 | 500 | $500\le1{,}600$ | 合格 |
| `One two` | 7 | 1,000 | $1{,}000\le1{,}600$ | 合格 |
| `One two three` | 13 | 1,500 | $1{,}500\le1{,}600$ | 选中 |
| `One two three four.` | 19 | 2,000 | $2{,}000>1{,}600$ | 拒绝 |

$$K=T[:13].\mathrm{rstrip}()=\texttt{One two three}$$
$$1{,}600-1{,}500=100\text{ ms into “four.”}\qquad U=\mathrm{true}$$

最后一行表示进入「four.」100 ms。

### 空输入与范围检查

没有已知位置时，裁切规则算出 $C=0$，缺省值给出 `text_end=0`。位置检查仍会挡住下一次 prompt，所以此时尚不合并消息。之后，若收到已知的 0，位置检查通过，`respond` 追加用户消息，删除空 assistant，再合并前后用户消息。第 12 章第 5 步已经演过后面的结果，本章不再演这条支线。

本例的 forced 模式为已完成的第一句提供词尾点，不用 heard-ASR 为未完成的第二句补边界。forced 模式可选识别被切断的句子并补出这种边界，但本例不走这条路。传输失败、worker 非 200、结果格式错误或边界无效时保留已有句尾边界，不编造词尾点。其他对齐方式不在本步展开。

### 接下来

迟到的客户端报告把 `H` 提高到 `2,100 ms`。全文和进度仍在，所以同一回答可以重新裁切，不必停在 13 个字符。

来源：`sglang_omni/models/streaming_cascade/dialog.py:74-86,982-1002,1036-1086,1126-1130`；`sglang_omni/models/streaming_cascade/alignment.py:98-138,479-522`；`docs/developer_reference/full_duplex_guide.md:1895-1899`；`tests/unit_test/models/test_streaming_cascade.py:3130-3147,3158-3210,3562-3580`。

## 第 4 步 · 迟到的报告重算同一回答

> **一句话：** `H` 提高到 `2,100 ms` 后，同一切点从 13 个字符移到 19 个，并追加 `reply.heard(text_end=19)`。

### 图上是什么

- 记录仍是 `item_1` 和 `turn=1`，全文和 `(text_end, audio_ms)` 进度在第 3 步客户端裁切后保留。`D=2,300 ms` 仍是上限。
- 动画依次更新 `H`、重算 `C`、把选中词尾从 `13 / 1,500` 移到 `19 / 2,000`，再原地改变 `text_end` 和保留前缀。
- 第一次凭据和 `reply.heard(13)` 保持可见。迟到凭据新增 `reply.heard(19)`，不替换旧事件。
- 新切点保留完整第一句。它进入未完成的 `Five` 100 ms，这个词仍没有 forced 词尾。蓝、橙、灰沿用第 3 步的含义。
- `ended_response=item_1` 表示 bridge 仍能发布这个旧回答的 heard 更新。新 turn 会关闭这个发布位置，但不会删除历史。

### 公式

沿用第 3 步的裁切规则，代入最新的匹配客户端位置：

$$C_{\mathrm{late}}=\min(D,H_{\mathrm{late}})\qquad \Delta=b_{t,\mathrm{late}}-b_{t,\mathrm{initial}}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $C_{\mathrm{late}}$ | 迟到报告后的实际切点 | `Dialog.truncate` |
| $H_{\mathrm{late}}$ | 后来的客户端播放位置 | 第二次构造 truncate |
| $D$ | 不变的交付快照 | 第 1 步 |
| $\Delta$ | 重算后恢复的字符数 | 图上的两次裁切 |
| $b_{t,\mathrm{late}},b_{t,\mathrm{initial}}$ | 迟到与初次字符终点 | `HISTORY_LATE_CUT`、`HISTORY_INITIAL_CUT` |

### 代入图上的数

| 记录 | 初次报告 | 迟到报告 |
|---|---:|---:|
| $H$ | 1,600 ms | 2,100 ms |
| $C=\min(2{,}300,H)$ | 1,600 ms | 2,100 ms |
| 选中边界 | 1,500 ms | 2,000 ms |
| `text_end` | 13 | 19 |
| 保留文本 | `One two three` | `One two three four.` |
| 客户端 `H` 后新增事件 | `reply.heard(13)` | `reply.heard(19)` |

$$\Delta=19-13=6\text{ characters}$$

新增的六个字符是 `" four."`，包含前导空格。迟到的不确定计算是 $2{,}100-2{,}000=100$ ms，进入未完成的 `Five`；未完成后缀仍没有 forced 点。

### 图外推导 · 未画出

更大的客户端位置不能超过交付快照。边界探针代入 $H=9{,}999$ ms，得到 $C=\min(2{,}300,9{,}999)=2{,}300$ ms。这是规则检查，不是另一幅场景。固定测试也在 `D=2,300` 时把 `H=1,200` 改为 `H=2,900`，让前缀从 8 个字符增长到 20 个。cascade 修复不是只能向后移动。

打断后或客户端 truncate 后到达的进度也会重算已结束回答。Dialog 始终检查匹配 turn。客户端可见发布是 bridge 的另一项决定：只有 response 仍占据 `ended_response` 时才继续发布 `reply.heard`。后续 turn 会清空这个位置。

### 接下来

在这个构造顺序里，迟到重算先于下一用户到来完成。下一步启动这个 turn，用最新的 19 字符历史生成 LLM prompt。

来源：`sglang_omni/models/streaming_cascade/dialog.py:462-480,568-579,943-969,1036-1086`；`sglang_omni/serve/realtime/session_bridge.py:535-556`；`tests/unit_test/models/test_streaming_cascade.py:405-463,501-510`。

## 第 5 步 · 用修复后的历史生成下一次 prompt

> **一句话：** 下一 turn 使用 19 字符的修复结果，在 prompt 中加省略号和裁切说明原文，再让 LLM 读取 `wait, what?`。

### 图上是什么

- 修复记录保持 `D=2,300`、`H=2,100`、`C=2,100` 和 `text_end=19`。下一用户现在到来。两个位置都已知，因此位置检查允许下一次语音回答继续。
- 新 turn 开始后，旧 response 的公开 heard 更新位置关闭。修复历史仍保存。这是第 4 步的发布边界，不是删除历史。
- prompt 保持消息顺序：system、较早的用户 `Count for me.`、assistant `One two three four.…`、最新用户 `wait, what?`。这里的打断来自 `response.cancel` 控制，所以没有用户 `stop` 行。
- assistant 的省略号只属于交给 LLM 的 prompt，不属于存储历史文本。裁切说明原文并入已有第一条 system 消息，不是独立的 system 行。
- 末相把 LLM 标为消费者，回收 item 路由、两个位置、13→19 重算和完整 prompt。不声称生成了模型回答，也不声称测得延迟。
- 下一次 prompt 旁列出三个构造的候选设置：`instructions` 是 system 说明，`temperature` 控制选择 token（一小段文本）时的随机程度，`max_new_tokens_per_unit` 限制新 token 数。收尾问哪些从这次 prompt、下一回答或重启后生效。这些候选不会改写修复历史，也不表示本章已经应用了更新。

### 公式

$$A_{\mathrm{prompt}}=A_{\mathrm{stored}}+\text{“…”}$$
$$S_{\mathrm{prompt}}=S_{\mathrm{existing}}+\text{“ ”}+N_{\mathrm{cut}}$$
$$G=\mathrm{known}(D)\lor\mathrm{known}(H)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $A_{\mathrm{prompt}}$ | 交给 LLM 的 assistant 文本 | `prompt_messages` |
| $A_{\mathrm{stored}}$ | 最新修复的历史前缀 | 第 4 步；19 个字符 |
| $S_{\mathrm{prompt}}$ | 交给 LLM 的第一条 system 消息 | `prompt_messages` 替换 `prompt[0]` |
| $S_{\mathrm{existing}}$ | 构造的已有 system prompt | `HISTORY_SYSTEM_PROMPT` |
| $N_{\mathrm{cut}}$ | 裁切说明原文 | `CUT_REPLY_NOTE`，`dialog.py:95` |
| $G$ | 下一次语音回答是否可以继续 | `respond_to_waiting` |

说明原文是：“A reply of yours that ends with … was cut off when the user interrupted it; answer the latest message in full.”

### 代入图上的数

$$G=\mathrm{known}(2{,}300)\lor\mathrm{known}(2{,}100)=\mathrm{true}$$
$$A_{\mathrm{prompt}}=\texttt{One two three four.…}$$

| 顺序 | 角色 | 文本 | 发生了什么变化 |
|---:|---|---|---|
| 1 | system | `You help with counting.` + 一个空格 + 裁切说明原文 | 说明并入已有第一行 |
| 2 | user | `Count for me.` | 保留已有消息 |
| 3 | assistant | `One two three four.…` | 给 19 字符修复结果加省略号 |
| 4 | user | `wait, what?` | 追加最新用户消息 |

19 个字符来自原回答。省略号是 `prompt_messages` 加上的裁切标记，不是原回答的第 20 个字符。

### 空输入与生命周期检查

两个位置都缺失时 $G$ 为否。用户继续等待，不会生成 prompt，也不会合并消息。之后，若收到已知的 0，位置检查通过，第 3 步的规则给出 `text_end=0`；`respond` 追加用户消息，删除空 assistant，再合并前后用户消息。没有客户端 `H` 重算，就没有客户端驱动的 `reply.heard`。这些都是源码规则，不属于成功主流程。

已知 item 若指向不能再裁切的回答，会被忽略，历史不变。正常完成的回答也能在声音仍播放时裁切；该例在后续回答结束前使用 `D=∞`，不在本舞台展开。speech-tool 历史使用含 `heard_prefix` 的 tool result 和另一条说明。这些支线都不改变上面的普通 cascade 例子。

### 接下来

历史修复在这里收束。判断规则是：按 item 路由，在可用边界裁切，让后来的证据在交付上限内重算，再用最新修复历史生成下一次 prompt。Ch. 18 Step 1 把台上三个候选设置带进新的构造 session，逐项说明由哪个消费者读取。

来源：`sglang_omni/models/streaming_cascade/dialog.py:94-158,664-675,982-1002,1090-1100,1126-1131`；`sglang_omni/serve/realtime/session_bridge.py:535-556`；`tests/unit_test/models/test_streaming_cascade.py:675-730,861-913`。
