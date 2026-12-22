## 第 1 步 · 请求 override 改变首块门槛

> **一句话：** R 的首块门槛是 2 帧；首次成功解码后，门槛变成稳态 10 帧。

### 图上是什么

- **请求 R** 是第 29 章第 3 步的同一个 23 帧构造请求。新字段 `initial_codec_chunk_frames=2` 管 streaming，不改变第 30 章的 duration 提示。**门槛**是解码前需要等待的帧数。
- 默认首块门槛是 5。R 的正数 override 只替换第一个值。有序前缀 `[2]` 只消费一次，另有 21 帧尚未发出。这就是第 30 章「不重复、不丢失」问题在第一个边界处的限定回答。脚注同时给出边界：调度器没有上游重复或缺帧检查器。
- 首次成功后，门槛从 2 变成稳态 10。图中没有提前给余下帧排好固定分块，因为其他请求能改变后续同批步长。
- 解析边界行给出两个独立结果：override 0 直接选择稳态 10，override 99 截到稳态 10。它们都不表示「发 0 帧」或「发 99 帧」。

### 公式

$$v_0=\begin{cases}\min(o,v_s),&o>0\\v_s,&o=0\end{cases}\qquad v_0=\min(2,10)=2$$

$$v_{\mathrm{after\ first\ success}}=v_s=10$$

| 符号 | 含义 | 本步数值 | 来源 |
|---|---|---|---:|
| $o$ | `initial_codec_chunk_frames` override | 2 | 构造请求 R |
| $v_0$ | 解析后的首块门槛 | 2 帧 | override 解析 |
| $v_s$ | 首次成功后的稳态门槛 | 10 帧 | 第 29 章第 4 步的测试设置 |
| $N_R$ | 构造 R 的总帧数 | 23 | 第 29 章第 3 步 |

### 代入图上的数

| 对象 | 算式或规则 | 结果 |
|---|---|---:|
| 默认首块门槛 | 没有请求 override | 5 帧 |
| R 的首块门槛 | $\min(2,10)$ | 2 帧 |
| 首次成功后的门槛 | 稳态值 | 10 帧 |
| 显式 0 | 特殊解析分支 | 10 帧 |
| 超过稳态的 override | $\min(99,10)$ | 10 帧 |
| 首块之后未发帧数 | $23-2$ | 21 帧 |

### 图外背景

解析器先调用 `int(value)`，所以 `2.5` 会变成 `2`，不会报错。`"x"` 这类无法转换的值抛出 `TypeError`；负数和稳态 0 抛出 `ValueError`。这些校验分支不在图上。另一个公开 14 帧 fixture 在 override 2、稳态 10 时产生 `[2,10,2]`；另一个 12 帧 fixture 在显式 0 时产生 `[10,2]`。它们证明解析行为，但不是 R 的日程，本章也没有运行这些测试。

### 接下来

第 2 步加入构造请求 S。R 有 10 帧等待，S 有 5 帧，调度器选择等长的共同前缀，不把 S 补到 10 帧。

出处：`sglang_omni/scheduling/streaming_vocoder.py:69,78-108`；`sglang_omni/models/moss_tts_local/streaming_vocoder.py:416-448,549-563`；`tests/unit_test/moss_tts_local/test_streaming_vocoder.py:884-921`；第 29 章第 3–4 步。固定到 `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`。

## 第 2 步 · 两个请求各出 5 个真实帧同批解码

> **一句话：** R 等待 10 帧而到期，已开始输出的 S 带 5 帧搭批，两者各出 5 帧进入同一次调用。

### 图上是什么

- **状态 slot** 是跨调用租给一个请求的解码器记忆。R 持有 slot 1，S 持有 slot 0。这些持久身份不是压缩批次里的临时位置。
- R 有 10 帧等待，`10≥10` 使它到期。S 有 5 帧等待，而且已经发出首块。已开始输出的请求有 5 帧等待就能搭批，所以 S 虽未达到普通门槛 10，也能跟 R 同批。
- 两个请求各取等待队列的前 5 帧。`T=min(10,5,10)=5`；R 剩 5 帧，S 剩 0 帧。调度器没有给 S 编造 5 帧。
- 动画先选出 `T`，再组成 `[12,2,5]` 批次，然后消费两份前缀，最后把返回的 slot 波形映射到 `R +5` 和 `S +5`。批次出现前不会提前消费。累计已发分别为 7 和 10 帧。

### 公式

$$p_R=10\ge v_s=10\quad\Rightarrow\quad R\ \mathrm{is\ due}$$

$$e_S=5>0,\qquad p_S=5\quad\Rightarrow\quad S\ \mathrm{rides}$$

$$T=\min(p_R,p_S,v_s)=\min(10,5,10)=5$$

$$p_R'=10-5=5,\qquad p_S'=5-5=0,\qquad [C,B,T]=[12,2,5]$$

| 符号 | 含义 | 本步数值 | 来源 |
|---|---|---|---:|
| $p_R,p_S$ | 调用前的等待帧数 | 10、5 | 构造到达 C |
| $e_S$ | S 在本次调用前已发的帧数 | 5 | S 的首块 5 帧 |
| $v_s$ | 稳态门槛和最大步长 | 10 帧 | 第 1 步 |
| $T$ | 每个参与者的等长前缀 | 5 帧 | $\min(10,5,10)$ |
| $C,B$ | codebook 数和参与者数 | 12、2 | MOSS 深度；R 和 S |

### 代入图上的数

| 对象 | 算式 | 结果 |
|---|---|---:|
| R 同批后 | $2+5$ 已发；$10-5$ 等待 | 已发 7，等待 5 |
| S 同批后 | $5+5$ 已发；$5-5$ 等待 | 已发 10，等待 0 |
| 同批输入 | 2 请求 × 5 帧 × 12 codebook | `[12,2,5]` |
| 给 S 补的帧 | 5 个真实帧减 5 个真实帧 | 0 个编造帧 |

### 图外背景

只有批次轴 padding 使用零码、零长度、scratch 状态 ID 和关闭的执行 mask。这种 padding 不推进真实请求。本步两个活跃请求不需要它。另一个公开测试让两个 6 帧请求在首块与稳态都为 3 时产生 `[A3,B3,A3,B3]`，两次 codec 调用后，各自 fake PCM 精确匹配。该测试只经过阅读，没有运行。

### 接下来

第 3 步给 S 最后 3 帧并标为 done。短尾规则避免这个小尾块把 R 的 10 帧步长切小。

出处：`sglang_omni/models/moss_tts_local/streaming_vocoder.py:375-465`；`sglang_omni/models/moss_tts/codec_session.py:98-120,168-248,249-308`；`tests/unit_test/moss_tts_local/test_streaming_vocoder.py:597-650`。固定到 `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`。

## 第 3 步 · 短尾进入自己的参与者集合

> **一句话：** S 在 done 时有 3 帧等待，`3<5` 只选 S，R 的 10 帧等待保持不变。

### 图上是什么

- R 先到 5 个新帧，加上第 2 步留下的 5 帧，得到 `5+5=10` 帧等待。R 随后满足普通门槛，但不参加 S 的调用。
- S 标为 **done**，表示生成已经结束。done 请求只要还有等待帧就会到期，即使低于普通门槛。S 有 3 帧等待，`3<合批下限 5`，所以是短尾。
- 特殊短尾参与者集合只有 `{S}`。S 单独解码 `T=3`，形成 `[5,5,3]=13`。等待缓冲区归零后，它的 slot 才释放并重置。
- R 保持 `10→10` 帧等待。「短」严格指低于合批下限 5，不是低于稳态 10。图下脚注还说明多个短尾可以共享这个特殊集合；本例只有 S。

### 公式

$$\mathrm{done}_S\land p_S>0\quad\Rightarrow\quad S\ \mathrm{is\ due}$$

$$p_S=3<f=5\quad\Rightarrow\quad \mathrm{participants}=\{S\},\quad T=3$$

$$p_R=5+5=10,\qquad p_R'=p_R=10,\qquad 5+5+3=13$$

| 符号 | 含义 | 本步数值 | 来源 |
|---|---|---|---:|
| $p_S$ | S 的最后等待帧 | 3 | 构造到达 D |
| $p_R,p_R'$ | R 前后的等待帧数 | 10、10 | 第 2 步的 5 加新到 5，随后短尾隔离 |
| $f$ | 短尾分支的合批下限 | 5 帧 | 本步短尾规则 |
| $T$ | S 本次解码帧数 | 3 | 短尾步 |
| $\mathrm{done}_S$ | S 的生成是否结束 | 是 | 构造到达 D |

### 代入图上的数

| 对象 | 算式或规则 | 结果 |
|---|---|---:|
| S 的参与者选择 | $3<5$ | 只有 `{S}` |
| S 的最后一块 | $T=3$ | 3 帧 |
| S 的完整日程 | $5+5+3$ | 13 帧 |
| S 短尾前的 R | $5+5$ | 等待 10 帧 |
| S 调用期间的 R | 不参与，不消费 | 前后都等待 10 帧 |
| S 缓冲区归零后的 slot | 释放并重置 | slot 0 变空闲 |

### 图外背景

done 尾块恰好为 5 时不走特殊短尾分支，因为比较是严格小于。接近门槛的搭批者和新首块参与者仍能缩小其他同批步长；这条规则只隔离短的 done 尾块。另一个公开测试用进行中 30 帧加 1 帧 done 短尾，保持进行中请求的 `[5,25]` 日程和短尾精确的 fake PCM。该测试只经过阅读，没有运行。

### 接下来

第 4 步回到 U 更早到来的时刻，也就是 S 释放 slot 0 之前。U 带 8 帧到来，而 R 和 S 正占用仅有的两个状态 slot。U 不能进入有 slot 的集合，完成状态会选择另一条解码路径。

出处：`sglang_omni/models/moss_tts_local/streaming_vocoder.py:375-448`；`sglang_omni/scheduling/streaming_simple_scheduler.py:660-695`；`tests/unit_test/moss_tts_local/test_streaming_vocoder.py:751-774`。固定到 `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`。

## 第 4 步 · 没有状态 slot 就不能走 streaming 调用

> **一句话：** U 把 8 个有序等待帧留在两个已租 slot 之外，完成时通过整段 fallback 解码一次。

### 图上是什么

- **本步回到更早的时刻。** U 在第 3 步的 S 释放 slot 0 之前到来并结束。**U 是新的构造请求**，不是第 30 章的 `U=30`，它有 8 帧等待。虽然 `8≥首块门槛 5`，`slot=None` 仍使 U 不能进入有 slot 的参与者集合。这些帧按到达顺序留在 `U.pending`。
- slot 1 仍属于 R。S 完成后，slot 0 从 S 变成空闲。空 slot 本身不会让等待者领取；下一次输入到达时才重试。U 已经结束，没有新帧，所以仍无 slot。
- 完成时先把 `U.pending` 从 8 清为 0，再把这 8 帧以 `[8,12]` 送入**整段解码器**。U 收到一个 8 帧波形块。这不是 streaming session 调用，U 也不借用或重置 R 的状态。caption 说明 U 没有 slot，标题说明这发生在 slot 0 空出之前。
- R 仍可解码保留下来的 10 帧步。它目前的分块是 `[2,5,10]=17`，还有 6 帧未到。

### 公式

$$\mathrm{slot}_U=\varnothing\quad\Rightarrow\quad U\notin\mathrm{slotted\ participants}$$

$$\mathrm{done}_U\land \mathrm{slot}_U=\varnothing\land p_U=8\quad\Rightarrow\quad\mathrm{full\ decode}$$

$$[T,C]=[8,12],\qquad N_U=8,\qquad p_U'=0$$

$$N_{R,\mathrm{so\ far}}=2+5+10=17,\qquad 23-17=6$$

| 符号 | 含义 | 本步数值 | 来源 |
|---|---|---|---:|
| $\mathrm{slot}_U$ | U 的持久状态租约 | 无 | 输入时两个 slot 都占用 |
| $p_U$ | U 在 fallback 前的等待帧 | 8 | 构造到达 D |
| $p_U'$ | U 在 fallback 开始后的等待帧 | 0 | fallback 清空等待列表 |
| $T,C$ | 整段路径的时间行和 codebook 数 | 8、12 | U.pending 和 MOSS 深度 |
| $N_U$ | U 的输出帧总数 | 8 | 一个 fallback 块 |
| $N_{R,\mathrm{so\ far}}$ | R 在最后一批输入前已发的帧 | 17 | $2+5+10$ |

### 代入图上的数

| 对象 | 算式或状态 | 结果 |
|---|---|---:|
| U 到达时 | 8 帧等待，slot 无 | 0 个 streaming 块 |
| S 释放 slot 0 后的 U | 没有新 U 帧触发重试 | 仍无 slot |
| U 的 fallback 输入 | 8 时间行 × 12 codebook | `[8,12]` |
| U 的 fallback 输出 | 一个整段块 | 8 帧 |
| R 在最后一批输入前 | $2+5+10$ | 已发 17，另有 6 帧未到 |

### 图外背景

整段解码器是共享模型权重的另一执行视图，不暴露或修改正在运行的 streaming 偏移。公开 starved fixture 使用稳态 4，8 帧等待者在完成前没有 stream 消息，随后通过这条 fallback 一次发出 `[8]`，说明 fallback 不受稳态分块上限约束。如果空 slot 出现后又有新帧到达，输入路径也能领取 slot，并保留请求的首块边界。这两个公开测试都没有在本章运行。

### 接下来

第 5 步让 R 在剩 6 帧时标为 done。最后的声音先排空，再发结果，并收束 R、S、U 各自的 PCM 身份。

出处：`sglang_omni/models/moss_tts/codec_session.py:98-105`；`sglang_omni/models/moss_tts_local/streaming_vocoder.py:258-289,375-385,543-547`；`tests/unit_test/moss_tts_local/test_streaming_vocoder.py:1083-1181`。固定到 `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`。

## 第 5 步 · 最终声音先排空，结果仍按请求分开

> **一句话：** done 让 R 的 6 帧余量进入解码，随后每个请求只保留带有自己 request ID 的 float32 PCM。

### 图上是什么

- R 结束时有 6 帧等待。虽然 `6<门槛 10`，done 仍让余量到期。可见顺序是最终声音排空、等待归零、释放 slot 1、最后终止结果。释放文字到释放相才出现。
- R 的完整分块是 `[2,5,10,6]=23`，S 是 `[5,5,3]=13`，U 的整段 fallback 是 `[8]=8`。
- 三个输出信封分别保留 `request_id=R`、`S` 和 `U`。读取者只拼接 request ID 匹配的波形消息。payload 是内部 **float32 立体声 PCM**，不是第 29 章第 6 步随后得到的单声道 PCM16 字节。
- 回顾把第 30 章的 duration 提示与传输、解码边界分开。在有序输入协议下，接受的前缀只消费一次。脚注同时给出边界：没有序列检查器发现上游重复或缺帧。

### 公式

$$\mathrm{done}_R\land 0<p_R=6<v_s=10\quad\Rightarrow\quad T=6$$

$$N_R=2+5+10+6=23$$

$$N_S=5+5+3=13,\qquad N_U=8$$

$$M_x=\langle m\mid m.\mathrm{request\_id}=x\rangle$$

$$\mathrm{PCM}_x=\operatorname{concat}_{m\in M_x}m.\mathrm{waveform},\qquad x\in\{R,S,U\}$$

| 符号 | 含义 | 本步数值 | 来源 |
|---|---|---|---:|
| $p_R$ | R 的最后等待帧 | 6 | 构造到达 E |
| $v_s$ | 普通稳态门槛 | 10 帧 | 第 1 步 |
| $T$ | 最终排空帧数 | 6 | done 加等待帧规则 |
| $N_R,N_S,N_U$ | 每个请求的输出帧数 | 23、13、8 | 第 1–4 步 |
| $m$ | 一条输出波形消息 | 按 request ID 过滤 | streaming 输出 payload |
| $M_x$ | request ID 为 $x$ 的波形消息有序序列，按发出顺序排列 | R、S 或 U | 图上输出信封 |

### 代入图上的数

| 请求 | 分块 | 总数与输出身份 |
|---|---|---|
| R | `[2,5,10,6]` | 23 帧，属于 `request_id=R` |
| S | `[5,5,3]` | 13 帧，属于 `request_id=S` |
| U | `[8]` | 8 帧，属于 `request_id=U` |
| 最终顺序 | 声音块、缓冲区归零、slot 释放、结果 | 不再重放整段声音 |

### 图外背景

终止 payload 带有完整话语的 codes，但调度器只在没有等待增量、且从未发出流式声音时才解码整段 payload。R、S 和 U 都已经产生声音，因此不会再多一份拷贝。公开 fake-codec 测试把每个请求拼接后的 float32 立体声 PCM 与同一份 codes 的离线参考精确比较，能发现错误的 slot 偏移和跨请求串音；它不测量真实 checkpoint 音质、GPU 执行或上游丢失恢复。

### 接下来

MOSS-TTS-Local 这一部分到此收束。第 29 章跟随一个请求走到 PCM，第 30 章分开 duration 引导与停止规则，本章分开多请求 streaming 边界和输出身份。本部分没有留给下一章的问题。

出处：`sglang_omni/scheduling/streaming_vocoder.py:386-416,568-593,699-709,776-796`；`sglang_omni/models/moss_tts_local/streaming_vocoder.py:291-322`；`tests/unit_test/moss_tts_local/test_streaming_vocoder.py:279-352,924-960`。固定到 `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`。
