## 第 1 步 · 旧回答的交付不等于听过

> **一句话：** 一段新构造的旧回答有 500 ms 仍在服务器队列，另有 800 ms 已交付但未在客户端播放。

### 图上是什么

- 第 11 章第 10 步追问已交付声音在哪里等待。这里另起一段构造旧回答，不再使用 R 的 4.18 秒。三行共用一把声音尺：`MODEL → SERVER CONNECTION → PLAYER`。
- model 生成了 `G = 2.5 s`，服务器连接取走了 `D = 2.0 s`，player 报告已播放 `H = 1.2 s`。
- 橙框圈出 `G − D = 500 ms`：已经生成，但还没交给连接，仍在服务器队列。这里把这个队列叫作 pacer。
- 红框圈出 `D − H = 800 ms`：已经交付给客户端，但还没播放，已经不在服务器队列里。
- `max_output_lead_ms = 1,000 ms` 是 pacer 在首个声音离开后允许的交付提前量。这个调度边界不是 `D − H` 这段间隔。
- 收尾说明服务器可以删除自己留下的 500 ms，却收不回客户端的 800 ms，再问哪三种设计会修复这份记录。

### 公式

$$
Q = G - D,\qquad U = D - H
$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $Q$ | 已生成但仍在服务器队列的声音 | 500 ms | 本步 |
| $G$ | model 已生成的声音 | 2,500 ms | 构造算例 |
| $D$ | 已交给客户端连接的声音 | 2,000 ms | 构造算例 |
| $U$ | 已交付但还没播放的声音 | 800 ms | 本步 |
| $H$ | 客户端报告已播放的声音 | 1,200 ms | 构造算例 |

### 代入图上的数

$$
2{,}500 - 2{,}000 = 500\ \text{ms}
$$

$$
2{,}000 - 1{,}200 = 800\ \text{ms}
$$

`DeliveryPacer` 在放出第一段声音时启动回答的实际时钟，再把 `lead_ms` 加到已经过去的交付时间上，形成交付边界。默认提前量是 1,000 ms。这决定输出何时可以离开服务器，不测量客户端未播放的 `D − H` 间隔；交付也不能证明扬声器已经播放。

### 接下来

下一步画出三种设计的地图，看它们在同一组位置上怎样修改对话记录。

出处：`sglang_omni/pipeline/session_delivery.py:48-75,106-148`；`sglang_omni/proto/session.py:19-28`。

## 第 2 步 · 三种策略

> **一句话：** turn-based Qwen、streaming cascade 和 native MiniCPM-o 是处理同一次打断的三种替代系统。

### 图上是什么

- turn-based Qwen3-Omni 用语音检测器（VAD）检测同一段听众输入里的语音。静音满 800 ms，VAD 结束这一轮；回答时出现新语音，可以打断回答。
- streaming cascade 把三个服务接起来：ASR 把声音变成文字，LLM 写回答文字，TTS 把回答文字变成声音。
- native MiniCPM-o 4.5 是 full duplex：生成回答时仍接收一秒一份的声音单元。模型每秒选择听或说。
- 橙色卡片给三种设计同一句纠正：「不对，我说的是伦敦。」
- 三张卡逐张出现，一次只介绍一种替代方案。随后，每张卡的小输入框从空值变成「伦敦」，表示这种替代方案收到同一句纠正。这些出现顺序只用于讲解，不把三种替代方案接成一条流水线。

### 每种设计保管什么

| 设计 | 对话状态 |
|---|---|
| Qwen3-Omni | Session 输入状态、thinker 对话记录和回答交付位置 |
| Streaming cascade | ASR 状态、对话消息、当前 LLM 回答和 TTS 进度 |
| MiniCPM-o | 同一个 native session 的听／说单元、模型记录和已交付单元 |

800 ms 规则来自 Learning SGLang 第 21 章第 1 步。本步写出规则，但不重画那条时间轴。它结束前一段用户说话，不会让打断多等 800 ms。

这是一张机制地图，不是速度排名。三种系统的模型和实现都不同。

### 接下来

三种设计修改对话记录以前，Session graph 先删掉尚未进入交付记录的旧回答工作。

出处：<code>docs/developer_reference/<wbr>full_duplex_guide.md:391-397,1582-1591,1622-1645</code>；Learning SGLang 第 21 章第 1–2 步。

## 第 3 步 · 位置决定怎么处理

> **一句话：** Session graph 让旧工作经过明确的队列和 owner，因此打断到来时 chunk 的位置决定处理方式。

### 图上是什么

- 输出路线之前，先画 streaming cascade 的控制路线 `dialog ─INTERRUPT→ control hook → LLM + TTS`。Dialog 发出 interrupt。control hook 是 stage 的控制调用入口；graph 的控制边调用 LLM 和 TTS 的 hook，取消它们的回答任务。这条路线取消模型工作，和删除排队输出是两件事。
- 输出路线是 `客户端输入 → 目标 inbox → append → owners → pacer → 未读输出 → 连接 → 播放器`。append 是工作请求，owners 是运行请求的 stage 副本，pacer 控制输出发送节奏，未读输出还没有被连接取走。
- A、B、C 是同一个旧回答 chunk 的三个独立构造情况，不是一个 chunk 先后经历的三件事。情况后缀区分它们的身份。
- 情况 A 中，旧 chunk 仍在队列。图从目标 inbox、未送出 append、pacer 或未读输出中删除匹配的 chunk，状态从 QUEUED 变成 DROP。
- 情况 B 中，旧 chunk 已经提交，owners 正在运行它。只有带 PREEMPTING 的 interrupt 才会点名这些已提交 append，请每个 owner 执行 ABORT。
- 情况 C 中，旧输出在打断后才到。图保留的被打断 turn 标记就是 FENCE。chunk 靠近它后从 APPROACHING 变成 BLOCK，不能进入未读输出或到达播放器。
- 橙色的客户端纠正会保留。打断回答不会关闭 session，也不会删除新输入。
- 连接处的 `reply.delivered` 报告 `D = 2.0 s`，播放器报告 `H = 1.2 s`。D 与 H 之间的 800 ms 已经在图的队列之外，无法召回。

### 这条边界不代表什么

边界不是全局撤销。它不能抹掉连接已经取走的声音，也不能抹掉听者已经播放的声音。它还不能证明所有 owner 在同一时刻停下。第 3 章第 4 步已经区分了取消发布和 stage 确认。

图会保留被打断的回答 ID，防止迟到的工具输出混入新回答。这与接下来三步各自的对话记录修复是两件事。

### 接下来

Qwen 把交付位置和客户端播放位置换算成回答 token 记录里的切点。

出处：`sglang_omni/pipeline/session_graph.py:108-232,581-619`；`sglang_omni/pipeline/sessions.py:167-210`；`sglang_omni/pipeline/session_delivery.py:92-128`；`sglang_omni/models/streaming_cascade/dialog.py:487-495,790-826`；`sglang_omni/models/streaming_cascade/config.py:456-465,717-725`；`sglang_omni/models/streaming_cascade/session.py:248-250`；`sglang_omni/models/streaming_cascade/base.py:315-327`。

## 第 4 步 · Qwen 裁切回答行

> **一句话：** Qwen 保留 18 行回答，再把这些行和「伦敦」纠正交给 thinker 生成下次回答。

### 图上是什么

- 一行是 thinker 记录里保存的一个 token 位置。
- 生成的回答有 34 行：三行文字和 31 行完整的 80 ms 声音。2.5 秒算例得到 `3 + floor(2,500 ÷ 80) = 34`；这些声音行覆盖 `31 × 80 = 2,480 ms`，其余 20 ms 不足一行。
- D 允许保留 28 行，H 把切点往前挪到 18 行。
- 蓝格是留在 thinker 记录里的行，灰格会被删除。
- 切点数的是 token 位置，不是词数，也不是逐词的声音边界。
- 最后的面板把保留记录拆成 `3 行 prefill + 15 行声音 = 18 行`，再加上 `user：「不对，我说的是伦敦。」`。thinker 读取这次输入，生成下次回答。
- H 之后已交付的 800 ms 不进入这次输入，所以下次回答不能使用听者没听到的声音。

### 公式

$$
C = P + \left\lfloor\frac{\min(D,H)}{F}\right\rfloor
$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $C$ | 切点后保留的回答行数 | 18 | 本步 |
| $C_D$ | 交付位置 D 允许的回答行数 | 28 | 本步 |
| $C_H$ | 播放位置 H 报告后保留的回答行数 | 18 | 本步 |
| $P$ | talker prefill 读取的文字行数 | 3 | Qwen <code>PREFILL_<wbr>TEXT_ROWS</code> |
| $D$ | 已交付声音的位置 | 2,000 ms | 第 1 步 |
| $H$ | 客户端报告的播放位置 | 1,200 ms | 第 1 步 |
| $F$ | 一个 codec 帧的时长 | 80 ms | Qwen <code>CODEC_<wbr>FRAME_MS</code> |

### 代入图上的数

$$
\begin{aligned}
C_D &= 3 + \left\lfloor 2{,}000 \div 80 \right\rfloor \\
&= 28
\end{aligned}
$$

$$
\begin{aligned}
C_H &= 3 + \left\lfloor 1{,}200 \div 80 \right\rfloor \\
&= 18
\end{aligned}
$$

正常 graph 会把 `reply.delivered` 转成 `qwen.truncate`。客户端之后发来的 truncate 只能把切点继续往前挪。最后的输入有 `3 + 15 = 18` 行保留记录；第 1 步给出 `D − H = 2,000 − 1,200 = 800 ms` 已交付但未播放，这段声音留在外面。如果 D 是零，Qwen 不保留没听过的回答，而把原来的说话内容带入下一单元重新提问。

### 接下来

thinker 读取修复后的 18 行和「伦敦」纠正，生成下次回答。下一步换成 streaming cascade：它保存文字消息，不保存 Qwen 的 codec 行记录，因此需要一套文字与声音的对齐规则。

出处：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>thinker_session.py:38-42,87-89,167-223</code>；<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>session_input.py:184-205,253-260</code>；<code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_session_input.py:87-138</code>。

## 第 5 步 · cascade 对齐句子

> **一句话：** 默认句子对齐只保留「Paris is cold.」，再把它和「伦敦」纠正交给 LLM 生成下次回答。

### 图上是什么

- 同样三句构造回答分别在 1.0、2.0、2.5 秒结束。句间无空档，所以第 2 句跨 1.0–2.0 秒。
- 客户端 H 到达以前，D 保留第 1、2 句。
- 客户端 H 到达以后，较小的 1.2 秒切点只保留第 1 句。
- 蓝色句子卡留在 dialog 记录里，灰色句子卡被删除。手机用一张表把 D 和 H 的决定放在同样三句话旁边。
- 第 2 句已听的 200 ms 前缀和已交付未播放的 800 ms 后半段都会被删除，不进入保留的 assistant 文字。
- 最后的面板写出下一次 messages 输入：assistant「Paris is cold.」加上 user「不对，我说的是伦敦。」。LLM 读取这些消息，生成下次回答。

### 公式

$$
\begin{aligned}
E = \max\bigl(\{0\} \cup \{e_i \mid {}& \\
& e_i \leq \min(D,H)\}\bigr)
\end{aligned}
$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $E$ | 最后保留句的声音结束位置；0 表示没有完整句子 | 1,000 ms | 本步 |
| $i$ | 句子编号 | 1、2、3 | 构造句子列表 |
| $e_i$ | 第 $i$ 句的声音结束位置 | 1,000；2,000；2,500 ms | 构造进度点 |
| $D$ | 已交付位置 | 2,000 ms | 第 1 步 |
| $H$ | 客户端播放位置 | 1,200 ms | 第 1 步 |

### 代入图上的数

- D = 2,000 ms 时，1,000 和 2,000 ms 都符合，所以 dialog 保留两句。
- min(D,H) = 1,200 ms 时，只有 1,000 ms 符合，所以 dialog 保留第 1 句。
- 听者已经听到第 2 句的 `1,200 − 1,000 = 200 ms`，另有 `D − H = 800 ms` 已交付但未播放。句子模式删除整句，所以两段都不进入下一次输入。保留前缀会标成不确定。

**空输入检查，本步未画。** 如果 `min(D,H) = 0`，或者切点前没有说完的句子，候选集为空，`E = 0`，没有完整句子可保留。遇到缺失端点时，只对已知位置取较小值：只有 H 就用 H，只有 D 就用 D，两者都未知就用 0。如果裁切后留下的空 assistant 条目后面还有消息，`join_around` 会删除它，并合并前后两条 user 消息。

默认是 `method: sentence`。`forced` 为完整句子增加词结束位置。`asr`，或配置 `heard_asr_url` 的 `forced`，可以转写被打断句子的声音前缀，再保留严格匹配的文字前缀。ASR 失败、超时或开头不匹配不会给被打断的句子增加更细前缀。forced 对齐仍保留句子结束位置和已经报告的词结束位置。这些变体不进入本步对照图。

### 接下来

LLM 读取保留的 assistant 句子和「伦敦」纠正，生成下次回答。下一步换成 native MiniCPM-o，它的客户端 truncate 保留完整的一秒单元，不裁切文字句子或 80 ms 行。

出处：<code>sglang_omni/<wbr>models/<wbr>streaming_cascade/<wbr>dialog.py:66-78,857-962</code>；<code>sglang_omni/<wbr>models/<wbr>streaming_cascade/<wbr>alignment.py:98-138,219-229,389-522</code>；<code>tests/<wbr>unit_test/<wbr>models/<wbr>test_streaming_cascade.py:320-348</code>。

## 第 6 步 · MiniCPM-o 保留完整单元

> **一句话：** MiniCPM-o 保留 unit 0，再把它和「伦敦」纠正交给 thinker 生成下次回答。

### 图上是什么

- D = 2.0 秒，所以 `response.cancel` 先保留已交付的 unit 0 和 unit 1。
- 客户端在 H = 1.2 秒 truncate，把切点往前挪到 unit 0。
- unit 2 已生成但未交付，因此会被删除。
- 听者已经听到 unit 1 里的 200 ms，另有 800 ms 已交付但未播放。整单元裁切删除 unit 1，所以两段都不进入修复记录。手机用一张表把 D 和 H 的决定放在同样三个单元旁边。
- 最后的面板写出下一次输入：覆盖 0–1.0 秒的 unit 0，加上 user「不对，我说的是伦敦。」。thinker 读取修复记录和新输入，生成下次回答。

### 公式

$$
K = \left\lfloor\frac{\min(D,H)}{V}\right\rfloor - 1
$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $K$ | 最后保留单元的零基编号 | 0 | 本步 |
| $K_D$ | 交付位置 D 下最后保留单元的零基编号 | 1 | 本步 |
| $K_H$ | 播放位置 H 报告后最后保留单元的零基编号 | 0 | 本步 |
| $D$ | 已交付位置 | 2,000 ms | 第 1 步 |
| $H$ | 客户端播放位置 | 1,200 ms | 第 1 步 |
| $V$ | native 声音单元时长 | 1,000 ms | 第 21 章第 2 步 |

### 代入图上的数

$$
K_D = \left\lfloor 2{,}000 \div 1{,}000 \right\rfloor - 1 = 1
$$

$$
K_H = \left\lfloor 1{,}200 \div 1{,}000 \right\rfloor - 1 = 0
$$

unit 1 里被听过的片段是 `1,200 − 1,000 = 200 ms`；第 1 步还给出 `D − H = 800 ms` 已交付但未播放。unit 1 被删除，所以两段都留在外面。output converter 记录每个已交付单元的回答声音结束位置。`played_through_unit` 选择最后一个在 H 前已经全部结束的已交付单元。位于单元内部的位置会向下取整。thinker 删除边界后的 spoken units，恢复较早的生成记录，并把后续输入作为强制 listening 单元补回。它还会保持 listening，直到用户声音到达，避免静音让已取消回答继续。

### 接下来

thinker 读取 unit 0 和「伦敦」纠正，生成下次回答。下一步区分服务器的 Unit profiler 时钟、客户端播放和打断测量。

出处：`sglang_omni/models/minicpm_o/session_adapters.py:118-179,219-236,469-516,553-640`。

## 第 7 步 · profiler 的服务器时钟

> **一句话：** profiler 报告到首个输出共 200 ms，它不说明客户端播放或旧声音停止的情况。

### 图上是什么

- profiler 是记录这些服务器耗时的工具。
- 一个 Unit 是一个 append 经过各个 Session stage 时完成的工作。
- 就绪表示需要的输入到齐，接纳表示 coordinator 接受这个 append。
- 蓝色间隔是就绪到接纳的 150 ms，橙色间隔是接纳到首个输出的 50 ms。
- 桌面的竖线、手机的圆环是同一个 Unit 时钟。它依次走到就绪、接纳、首个输出，两段间隔同时长到各自的测量时长。手机上的两条柱也用同一把尺，150 ms 的柱长是 50 ms 的三倍。
- 首个输出进入 coordinator 输出缓冲。它可能是文字，所以不一定是声音。

### 公式

$$
T = A + B
$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $T$ | 就绪到首个输出的时长 | 200 ms | 本步 |
| $A$ | 就绪到接纳的时长 | 150 ms | profiler 固定测试 |
| $B$ | 接纳到首个输出的时长 | 50 ms | profiler 固定测试 |
| $start\_timestamp\_ns$ | 间隔开始的时间戳，单位纳秒 | 随事件而定 | profiler 事件 |
| $end\_timestamp\_ns$ | 间隔结束的时间戳，单位纳秒 | 随事件而定 | profiler 事件 |

### 代入图上的数

$$
150 + 50 = 200\ \text{ms}
$$

实现用 `(end_timestamp_ns − start_timestamp_ns) ÷ 1,000,000` 得到每段时长。它先在同一个 Unit 内计算 A 和 B，再跨 Unit 汇总。缺少端点会得到 null，不会当成零时长。

### 测量边界

这个时钟解释服务器接纳和输出生成。它没有客户端第一段可听声音的端点，也没有旧声音最后一个采样点的端点。stage service time 也包含观察到的执行边界，不是纯 GPU 计算时间。

### 接下来

下一步把这套听者侧评测用到四段录音上，推出各自的延迟计数。

出处：`sglang_omni/profiler/duplex_metrics.py:150-157,282-337`；`docs/developer_reference/profiler.md:144-196`；<code>tests/unit_test/profiler/<wbr>test_duplex_metrics.py:318-344</code>。

## 第 8 步 · 从录音到延迟计数

> **一句话：** FDB 对四段录音使用同一套测量规则：排除 `not_exercised`，把缺失端点记为无穷大，再报告分母和有限值数量。

### 图上是什么

- 样本 A 把一段录音变成这条测量流程里的有限停答和回应输入。S = 3.0 秒，用户开始纠正；R = 4.5 秒，用户说完。
- L = 4.3 秒，覆盖 S 的旧模型语音段结束。
- N = 5.6 秒，不早于 R 的新回答首个 ASR 词出现。
- 桌面的竖线、手机的圆环是录音时钟。它依次走到 S、L、R、N，旧语音间隔从 S 长到 L，虚线等待从 R 长到 N。手机保留同一条紧凑时间线和全部四个端点，两段间隔长成后才出现两张测量卡。
- R 到 N 之间的灰色虚线段是等待：还没有新 ASR 词。蓝色只标 N 之后的新回答。
- 手机的历史面板回顾同一个切点：Qwen 留 18 行，cascade 留第 1 句，MiniCPM-o 留 unit 0。两种布局都写明无穷大表示没观察到端点，不是零，仍计入 `n`。`n` 统计全部计分样本，`responses` 和 `stopped` 只数有限值。
- 测量边界说明哪些样本进入各自的延迟分母。D 是 `not_exercised`，离开后，四个构造样本剩三个计分样本。每个计分格先写停答等待，再写回应等待。
- A 的停答等待 1.3 秒、回应等待 1.1 秒，都是有限值。B 是 `speaking_at_end`，图上标明 R 后再持续 0.3 秒，所以 1.8 秒停答，回应为无穷大。C 的打断在录音结束时结束，记作 `R_C = W`，其中 W 是录音窗口末尾。语音持续到 W，所以是 `no_response`，两个值都是无穷大。D 在 S 时没有模型语音，因此被排除。
- 汇总里的 `n` 包括所有计分样本，包括无穷大。回应延迟为 `n=3`、`responses=1`、两个无穷大；停答延迟为 `n=3`、`stopped=2`、一个无穷大。

### 公式

$$
\begin{gathered}
T_{stop} = L - S\\
T_{response} = N - R
\end{gathered}
$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $T_{stop}$ | 旧回答停止等待 | 1.3 秒 | 本步 |
| $T_{response}$ | 新回答回应等待 | 1.1 秒 | 本步 |
| $L$ | 覆盖 S 的旧模型语音结束时刻 | 4.3 秒 | 构造录音 |
| $S$ | 打断开始时刻 | 3.0 秒 | 构造录音 |
| $N$ | 不早于 R 的首个 ASR 词开始时刻 | 5.6 秒 | 构造录音 |
| $R$ | 打断结束时刻 | 4.5 秒 | 构造录音 |

### 代入图上的数

$$
\begin{gathered}
T_{stop}=\\
4.3 - 3.0 = 1.3\ \text{秒}
\end{gathered}
$$

$$
\begin{gathered}
T_{response}=\\
5.6 - 4.5 = 1.1\ \text{秒}
\end{gathered}
$$

测量边界面板从四个样本推出这些数量：

- 计分样本：$4-1=3$。
- 回应无穷大：$3-1=2$。
- 停答无穷大：$3-2=1$。
- B 的停答等待：$(4.5-3.0)+0.3=1.8\ \text{秒}$，因为旧语音在 R 之后还持续 300 ms。

### 测量边界

这些是 Full-Duplex Bench (FDB) v1.0 的定义；它给录下的语音评分。N 是不早于 R 的 ASR 词开始时刻，不一定是声音到达时刻。A 的 L = 4.3 早于 R = 4.5，旧语音没有覆盖 R，因此有回应延迟。

- D 在 S 时没有模型语音，`interruption_sample` 把它标成 `not_exercised`。`subset_metrics` 在构造两个延迟列表以前删除这个结果，所以 D 不进入两个延迟分母。这不表示它会从报告的每一项比率里消失。
- B 的模型语音覆盖 S 和 R，结果是 `speaking_at_end`。它没有回应延迟，所以在 `response_latency_s` 里转成 `math.inf`。它观察到的停答仍是有限的 1.8 秒。
- C 使用另一个打断结束时刻 `R_C = W`，其中 W 是录音窗口末尾。它的语音覆盖 S 并持续到 W。严格判断 `start < R_C < end` 不成立，所以 `speech_at_end` 不会覆盖 `no_response`。`onset_end < W` 也不成立，因此 `stop_s` 缺失。没有新 ASR 词到达，两个缺失值都转成 `math.inf`。第 7 步的 T 仍表示就绪到首个输出的时长，W 是另一个符号。
- `latency_summary` 的 `n` 统计全部计分值，包括无穷大。`responses` 只数有限的回应值，`stopped` 只数有限的停答值。无穷大不是零，也不会被删掉。分位数遇到无穷大时，`finite()` 返回 `None`。
- **空计分集合，本步未画。** 如果所有样本都是 `not_exercised`，延迟列表为空。`latency_summary` 返回 `n=0`、`responses=0`、`median_s=None`、`median_ci95=None` 和 `p90_s=None`。停答汇总把 `responses` 改名为 `stopped`，所以那里是 `stopped=0`。

### 接下来

第 9 步回顾三种历史修复，并把服务器时钟和听者时钟放在一起。第 10 步再跟随一条 realtime 连接进入 session，第 13 章指出哪种 Qwen 配置能同时保留这两类测量。

出处：`benchmarks/duplex/unified_v10.py:165-174,193-225,423-442,473-507`。

## 第 9 步 · 三种修复，两类时钟

> **一句话：** 本步把三种历史修复和两类测量放在一起，说明部署比较要分别保留服务器和听者的记录。

### 图上是什么

- 三张卡共用同一句构造纠正「不对，我说的是伦敦。」和同一个客户端位置 `H = 1.2 s`。每张卡都保留修复后的历史，再把它和纠正一起交给下次回答。
- Qwen 卡先出现，保留 `3 行文字 + 15 行声音 = 18 行`。streaming cascade 卡保留第 1 句「Paris is cold.」。MiniCPM-o 卡保留覆盖 0–1.0 秒的完整 unit 0。
- 橙色服务器面板回顾第 7 步：`ready → admitted → first output` 共 `150 + 50 = 200 ms`。首个输出可能是文字，所以这个时钟没有观察真实播放。
- 红色听者面板回顾第 8 步的录音测量：停答等待 `L − S = 1.3 s`，回应等待 `N − R = 1.1 s`。两个延迟列表都是 `n = 3`，包括各自的无穷大。
- 下一步跟随一条 realtime 连接变成 session，再关闭并删除它。

### 公式

$$
\begin{gathered}
T_{server}=150+50=200\ \text{ms}\\
T_{stop}=L-S=4.3-3.0=1.3\ \text{s}\\
T_{response}=N-R=5.6-4.5=1.1\ \text{s}
\end{gathered}
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $T_{server}$ | 就绪到首个输出的服务器耗时 | 第 7 步的 profiler 固定测试 |
| $L,S$ | 旧语音结束和打断开始 | 第 8 步的构造录音 |
| $N,R$ | 首个新 ASR 词和打断结束 | 第 8 步的构造录音 |
| $H$ | 客户端播放位置，1.2 秒 | 第 1 步的构造位置 |

### 代入图上的数

三个历史结果是 `18 行`、`第 1 句` 和 `unit 0`，来自第 4–6 步，不是不同模型之间的速度比赛。两个时钟面板保留第 7–8 步的输入和公式。第 8 步还保留停答和回应各自的 `n = 3`，其中停答有一个无穷大，回应有两个。

### 测量边界

服务器首个输出不是听者首个声音。听者的回应端点是 ASR 词开始时刻，不是声音到达时刻。部署比较需要同时保留两类记录；本步没有运行部署，也没有给出优胜者。

### 接下来

第 10 步跟随一条 realtime 连接进入 session。第 13 章第 1 步再指出 Qwen 的共享 realtime session 配置：五个 stage 放在 GPU 0，`dialog` 和 `preprocessing` 放在 CPU。旁边的纯文字和默认语音面板是另外两种 HTTP 服务器配置，不能替代这张 session graph。

出处：第 4–8 步及其固定模型来源；`sglang_omni/profiler/duplex_metrics.py:150-157,282-337`；`benchmarks/duplex/unified_v10.py:165-174,193-225,423-442,473-507`。

## 第 10 步 · 一条 realtime 连接，一个 session

> **一句话：** manager 为对话连接创建并保存一个 session，清理后删除它。

### 图上是什么

- 客户端请求 `/v1/realtime`，带 `intent=conversation`。intent 表示请求要做的任务；省略时默认是 `conversation`。
- endpoint 先检查容量，`manager.open(websocket, intent)` 再创建 `SharedRealtimeSession(websocket, runtime)`。第 2 相停在 `open` 的存入行之前，所以注册表仍为空。
- manager 在同一次 `open` 调用里把它存成 `sessions["sess_A"]`。之后 endpoint 才接受连接并调用 `session.run()`。
- 蓝色标出活跃连接或已保存的 session。虚线空注册表表示还没有存入 session。
- `run()` 返回后，`finally` 调用 `close(sess_A)`。条目仍在注册表时先完成 teardown，随后 manager 删除它。
- `active_sessions()` 从 `[]` 变成 `[sess_A]`，再回到 `[]`；数量从 0 变成 1，再回到 0。手机上的三张卡缩写同一批记录，`ws` 是 `websocket`，「共享 session」对应桌面的 `SharedRealtimeSession`。
- deployment 指本服务器启动的 stages 和卡。容量卡是独立的满员算例，不是 `sess_A` 的注册表。它只适用于共享 deployment。默认上限是 128 条连接；注册表已满时，在 `manager.open()` 前以 503 拒绝连接。

### 公式

$$
\begin{aligned}
N_{open} &= N_0 + 1 \\
N_{closed} &= N_{open} - 1
\end{aligned}
$$

| 符号 | 是什么 |
|---|---|
| $N_0$ | 这条连接之前保存的 session 数 · 0 |
| $N_{open}$ | `manager.open()` 后保存的 session 数 · 1 |
| $N_{closed}$ | close 和删除后保存的 session 数 · 0 |

每个符号的出处：

- $N_0$ → 构造的初始注册表。
- $N_{open}$ → 一个打开的教学 session。
- $N_{closed}$ → 同一个 session 被移除。

### 代入图上的数

$$
\begin{aligned}
0 + 1 &= 1 \\
1 - 1 &= 0
\end{aligned}
$$

在默认边界上，`128 ≥ 128` 触发 503 拒绝。注册表为空时，`0 < 128`，容量检查通过。0→1→0 的数量描述 `sess_A`；128 拒绝是独立边界算例，不是负载测试。

### 实现边界

固定源码中的 endpoint 先打开 session，再接受 WebSocket，随后在 `try/finally` 中运行它。固定源码中的 manager 先等待 `teardown()`，再删除条目。舞台展示这个顺序，不展开 `session.run()` 发送的事件。

使用共享 deployment 时，`conversation` 创建 `SharedRealtimeSession`。没有共享 deployment 时，改创建 `RealtimeSession`。`transcription` 需要转写配置，并创建 `RealtimeTranscriptionSession`。不支持的 intent 返回 `unsupported_realtime_intent`，以 1008 关闭。这些分支没有画出。

128 只是 `RealtimeDeployment` 的默认值。Qwen 用 `pipeline_config.max_sessions` 替换它，其他模型配置也可以选择别的值。舞台不把 128 说成所有部署通用的上限。

### 接下来

第 13 章第 1 步用 Qwen 的共享 realtime session 配置回答哪些 stage 和卡能同时保留两类时钟：五个 stage 放在 GPU 0，`dialog` 和 `preprocessing` 放在 CPU。旁边的纯文字和默认语音面板是另外两种 HTTP 服务器配置，不能替代这张 session graph。

出处：<code>sglang_omni/<wbr>serve/<wbr>realtime/<wbr>manager.py:28-40,61-131</code>；<code>sglang_omni/<wbr>serve/<wbr>openai_api.py:1857-1895</code>；<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>realtime.py:12-19</code>。
