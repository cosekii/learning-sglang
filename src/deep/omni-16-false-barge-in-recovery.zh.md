## 第 1 步 · 误打断会丢掉回答

> **一句话：** 咳嗽会打断回答 A；空 ASR 文本不会让剩余声音重新播放。

### 图上是什么

- 这是一个新构造例。回答 A 有 A1、A2、A3 三段声音，不沿用第 12 章的回答或时间戳。
- VAD 检测语音开始，ASR 把声音转成文字。蓝色 A1 正在播放，A2、A3 在队列里等待。
- `speech.started` 带来咳嗽。回答 A 收到 `INTERRUPT`。对应 LLM/TTS 工作先收到取消请求；随后 A2、A3 变成橙色，表示不会再听到，A1 最后记为已听完。每个变化都有独立动画相位。
- ASR 完成时文本为空。这份完成结果就是 final transcript。图中的路径不会让回答 A 重新播放。第 12 章第 3 步已经说明，删除边界无法收回交给 client 的声音。

### 公式

$$M=C-H$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $M$ | 听者没有听到的段数 | 本步 |
| $C$ | 构造回答 A 的总段数 | `BARGE_IN_REPLY_CHUNK_COUNT` |
| $H$ | 打断前已经听完的段数 | `BARGE_IN_HEARD_CHUNK_COUNT` |

### 代入图上的数

$$M=3-1=2\text{ 段}$$

三段是教学选择，不是协议规定的 chunk 数。源码支持这种状态变化，没有报告这种丢失发生的频率。

### 接下来

下一步对同一种语音开始启用 tentative recovery。它先保留未交付的声音，不再立刻丢弃。

来源：`sglang_omni/models/streaming_cascade/dialog.py:485-507,545-560,1114-1115`；`tests/unit_test/models/test_streaming_cascade.py:161-178`；`docs/developer_reference/full_duplex_guide.md:297-305`。

## 第 2 步 · 暂存回答，不取消工作

> **一句话：** 内部恢复选项暂停回答 A 的剩余声音，同时让模型工作继续。

### 图上是什么

- 构造回答和咳嗽保持不变。`tentative_barge_in` 是内部 session-open 选项，默认关闭。本例在合格的 cascade 上打开它。
- `yield_output` 表示暂停交付，不是取消模型工作。它的事件卡在 `speech.started` 之后出现。
- A2、A3 在独立相位从排队变为暂存。A1 随后在下一个相位记为已听完。LLM/TTS 记录始终保持运行。
- 最后共有两段暂存声音。图中没有测量听者等待时长。脚注说明图契约不在本草稿展开。

### 公式

$$N=C-P$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $N$ | 暂停交付给听者的段数 | 本步 |
| $C$ | 回答 A 的总段数 | `BARGE_IN_REPLY_CHUNK_COUNT` |
| $P$ | 开始暂存时正在播放或已听完的段数 | `BARGE_IN_HEARD_CHUNK_COUNT` |

### 代入图上的数

$$N=3-1=2\text{ 段暂存声音}$$

工作记录是另一项事实：仍为 `running`，不是 `cancel requested`。

### 源码背景

coordinator 在进入普通图路由前发出 `yield_output`。这个顺序是可见命令的实现背景；图上没有另画 coordinator 框。

### 接下来

下一步用成功的空 ASR final 决定这次暂存是否恢复。ASR 失败和非空 final 需要各自的例子。

来源：`sglang_omni/client/client.py:134-147`；`sglang_omni/pipeline/session_graph.py:176-204,256-305`；`sglang_omni/models/streaming_cascade/dialog.py:545-560`；`docs/developer_reference/full_duplex_guide.md:297-305`。

## 第 3 步 · 整组为空后恢复回答

> **一句话：** S1、S2 都成功得到空 final 后，`resume_output` 才释放同一个回答 A。

### 图上是什么

- S1、S2 是两次语音开始的 ID，`final` 是 ASR 完成的结果。桌面的 `waiting for final` 集合从 `{S1}` 开始。
- S1 还在等 final 时 S2 开始。集合变成 `{S1, S2}`，演出 coordinator 把后来的开始并入未完成的 S1。手机事件卡也演出这次加入。
- S1 的 final 文本为空。集合变成 `{S2}`，整组还没完成，所以 A2、A3 继续暂存。
- S2 的 final 也为空。集合变空，回答 A 重新播放。A2 先播，A3 后播；末相显示 A2 已听完、A3 播放中。LLM/TTS 工作记录保持运行。
- 没有文字变成新的用户消息。这条构造路径没有更新的已确认输入。

### 公式

$$R=(P=\varnothing)\land(E=0)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $R$ | 这个构造例能否恢复回答 A | `TentativeBargeInPolicy.transcript_final` |
| $P$ | 仍在等待成功 final 的 speech ID | 图上的等待集合 |
| $E$ | 这个 input group 里非空 final 的数量 | 本步；两份 final 文本都为空 |

policy 还要求仍是同一个暂存回答，并且没有更新的已确认输入。「更新的已确认输入」指后来含有非空 final 的一组。S2 只是更新的开始，而且本例两份 final 都为空，所以没有更新的已确认输入。

### 代入图上的数

| 动画时点 | $P$ | $E$ | $R$ |
|---|---|---|---|
| S2 开始前 | `{S1}` | $0$ | 否 |
| S2 加入后 | `{S1, S2}` | $0$ | 否 |
| S1 空 final 到来后 | `{S2}` | $0$ | 否 |
| S2 空 final 到来后 | $\varnothing$ | $0$ | 是 |

### 源码背景

整组等待集合变空后，coordinator 对同一个回答发出 `resume_output`。这就是图上「回答 A 重新播放」对应的代码命令。

Dialog 是把 final transcript 变成模型对话记录的组件，只拼接非空 final 文本。本例合并文本为空，所以 `handle_automatic_final` 不调用 `queue_input`，也不创建新的用户 turn。

### 接下来

下一步给 S1 非空 final「停止」。它在 S2 完成前删除暂存的回答，再由 Dialog 取消旧工作。第 5 步讲 ASR 失败。

来源：`sglang_omni/pipeline/tentative_barge_in.py:39-149`；`sglang_omni/pipeline/session_graph.py:205-230,299-319`；`sglang_omni/models/streaming_cascade/dialog.py:583-644`；`docs/developer_reference/full_duplex_guide.md:303-305`。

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

下一步让 S2 的 ASR 请求出错，不再产生 final。失败请求留下未解决的 S2，随后关闭 session，回答 A 不恢复。

来源：`sglang_omni/pipeline/tentative_barge_in.py:74-149`；`sglang_omni/pipeline/session_graph.py:205-230,256-305`；`sglang_omni/models/streaming_cascade/dialog.py:583-644,943-976`；`docs/developer_reference/full_duplex_guide.md:299-305`。

## 第 5 步 · ASR 失败没有 final，随后关闭 session

> **一句话：** S1 成功得到空 final，S2 的 ASR 请求却失败而没有 final，所以 session 关闭，回答 A 不恢复。

### 图上是什么

- 构造例沿用同一个暂存回答 A。S1 成功得到空 final；S2 遇到构造的 HTTP 500 ASR 错误。A1 已经播给听者。
- S1 的空 final 把等待集合从 `{S1, S2}` 变为 `{S2}`。整组尚未完成，所以 A2、A3 继续暂存。
- S2 返回 HTTP 500，未能产生 final。出错瞬间等待集合仍是 `{S2}`，没有 `resume_output` 或 `INTERRUPT` 决定，Dialog 也收不到 S2 final。
- 组件错误开始 session 清理。工作记录先变为 session 已关闭，A2、A3 再逐个从暂存变为没听到，最后 `held_turn` 从回答 A 变为 `None`。这个构造拆分让每个变化各占一相，不代表耗时测量。
- 末相卡记录不恢复、无 Dialog `INTERRUPT`、没有用户消息和 session 出错。「关闭前 · 等待 final：`{S2}`」标明关闭前最后的 policy 状态，不是关闭后仍活动的组。手机把同一组记录合到一条可见行：`关闭前：{S2} · held_turn = reply A`，随后变为 `None`。
- 脚注限定本例范围：不展示重试，也不展示恢复超时。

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

session 关闭不是另一次 `transcript_final` 调用。它在最后一行之后清除保留输出和 `held_turn`。

### 源码背景

`OpenAITranscriptionRecognizer` 先调用 `response.raise_for_status()`，再验证并发出 final transcript。因此 HTTP 500 不能把 S2 附到一份 final 上。recognizer 正常结束却没有任何 final 时也会抛出 `RuntimeError`，不会合成空文本。

`ComponentSession.finished` 调用组件失败处理器。scheduler 发出这个输出错误，session 读取随后失败。`route_graph_outputs` 消费该错误，其任务回调开始关闭 graph（`models/streaming_cascade/session.py:81-91`；`scheduling/session.py:637-645,683-688`；`pipeline/sessions.py:576-632,782-807`；`pipeline/session_graph.py:1019-1030,727-750`）。graph 关闭会停止节点工作、清除保留输出、把 `held_turn` 设为 `None` 并移除 graph。舞台不指定具体的 client 错误 payload。这条顺序由 recognizer、policy、组件失败和关闭路径共同推出；固定源码的测试没有在一个双 ID tentative 组里端到端注入这次 ASR 失败。

### 接下来

本草稿的恢复路径在这里收束。成功的空 final 可以恢复，非空 final 可以打断，ASR 失败则关闭 session，不虚构回退路径。

来源：`sglang_omni/models/streaming_cascade/recognizers.py:63-97,280-312`；`sglang_omni/models/streaming_cascade/session.py:81-91,208-215`；`sglang_omni/scheduling/session.py:637-645,683-688`；`sglang_omni/pipeline/sessions.py:576-632,782-807`；`sglang_omni/pipeline/tentative_barge_in.py:74-149`；`sglang_omni/pipeline/session_graph.py:205-231,727-750,1019-1030,1429-1488,1555-1594`；`sglang_omni/models/streaming_cascade/dialog.py:583-644`；`tests/unit_test/models/test_streaming_cascade.py:1730-1740`；`tests/unit_test/pipeline/test_session_graph.py:2695-2729`；`docs/developer_reference/full_duplex_guide.md:297-305`。
