## 第 1 步 · 生成完，声音还在排队

> **一句话：** 读者少取走 6 秒声音，API 进程就多保留 576,000 字节。

### 图上是什么

- 生成器已经做出 10 秒声音，生成已经结束。它的流消息进入 API 进程内的 coordinator 队列。队列里的蓝色字节计入交付积压。
- `Coordinator.stream(): queue.get()` 从队列取出下一条消息，交给内部 client。HTTP runtime 和 socket 缓冲再把响应送往客户端；这些字节不再计入 coordinator 的账本。
- 读者通过 `queue.get()` 取走 4 秒，coordinator 队列还剩 6 秒。灰色是已经读取的部分。交付到 HTTP runtime 或客户端不等于播放：本图不观察扬声器。
- 算式只数 coordinator 队列里的 internal 24 kHz float32 payload。HTTP 输出是 mono 16-bit，所以这些字节不是 raw PCM 的交付字节数。手机上，蓝色色块标出等待声音，灰色色块标出已经读取的声音。
- 这是构造算例，不是实测延迟。第 8 章第 3 步已经展示播放时间线。socket 缓冲是已经交给操作系统或 HTTP runtime 的字节；它们也在等客户端，但不属于 coordinator 的账本。

### 公式

$$
Q_{audio}=r_{audio}\times b_{sample}\times(G_{audio}-R_{audio})
$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $Q_{audio}$ | 等待读取的声音字节数 | 576,000 B | 本步 |
| $r_{audio}$ | coordinator 内部声音的每秒采样数 | 24,000 个 | Qwen3-TTS tuning 文档 |
| $b_{sample}$ | 每个 internal float32 样本的字节数 | 4 B | 同上 |
| $G_{audio}$ | 已生成的声音时长 | 10 秒 | 构造算例 |
| $R_{audio}$ | 读者已取走的声音时长 | 4 秒 | 构造算例 |

float32 是 coordinator 队列里保存一个内部声音样本的格式。这个例子中，每个 float32 样本占 4 B。HTTP 交付的是 mono 16-bit 声音，所以不要把 96,000 B/s 直接套到 raw HTTP 输出。

### 代入图上的数

$$
Q_{audio}=24{,}000\times4\times(10-4)=576{,}000\ \text{B}
$$

每秒声音是 $24{,}000\times4=96{,}000\ \text{B}$。积压 6 秒，就是 6 个 96,000 B。

### 边界与出处

完成的请求不再占生成容量，但未读取的流式声音仍可能在 API 进程里等待，见 `docs/cookbook/qwen3_tts/tuning.md:22-26`。coordinator 为每一路流记录未交付字节，见 `sglang_omni/pipeline/coordinator.py:103-109,213-223`。`Coordinator.stream()` 创建队列，调用 `queue.get()`，扣减负载后再交出消息（`sglang_omni/pipeline/coordinator.py:497-520`）；内部 `Client.generate()` 逐条读取这些消息（`sglang_omni/client/client.py:181-195`）。已经交给操作系统或 HTTP runtime 的字节进入 socket 缓冲，不在这份账本里。交付不等于播放。

### 接下来

下一步给所有等待读取的消息加一个共享字节上限。

## 第 2 步 · 所有流共用一份消息字节总量

> **一句话：** 同一个 API 进程合计所有流的顶层 `bytes` 值来限额，1 GiB 约装 3.1 小时合计未读内部声音。

### 图上是什么

- `stream_delivery.max_total_backlog_bytes` 是这个进程允许所有流合计保留的最大消息字节数。默认 1 GiB，`none` 表示关闭上限。
- 计数规则是 `COUNT = every top-level bytes value · key name irrelevant · nested values excluded`。手机缩成 `COUNT = top-level bytes · any key · nested excluded`，记录不变。蓝色是计入的二进制内容，灰色是不计入的值。
- 流 A 有顶层的 `audio_waveform: 6 B`、100 个字符和 `nested.audio_waveform: 6 B`。只有顶层二进制值计入，所以三行合计 `6 + 0 + 0 = 6 B`。
- 流 B 换一个键名 `other_binary`，值是 10 B。键名不影响计数，所以最终总量是 `6 + 0 + 0 + 10 = 16 B`。动画先计入 A，再加入 B，最后高亮共享总量。
- 速率行展开 `96,000 B/s = 24,000 samples/s × 4 B/sample`。因此默认上限约能装 3.1 小时合计未读的 internal 24 kHz float32 声音。一路未读流约有 3.1 小时；N 路相等未读流每路约有 `3.1/N` 小时。这不是请求截止时间。HTTP 输出是 mono 16-bit，所以这不是 raw 交付时长。

### 公式

$$
T_{queue}=\sum_{s=1}^{N_{streams}}Q_{queue,s},\qquad R_{audio}=r_{audio}\times b_{sample}
$$

$$
H_{cap}=\frac{C_{cap}}{R_{audio}\times3600},\qquad H_{equal}=\frac{H_{cap}}{N_{equal}}
$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $T_{queue}$ | 所有流合计的待读消息字节 | 16 B | 本步构造算例 |
| $s$ | 流的编号，从 1 到 $N_{streams}$ | 1 或 2 | 本步 |
| $N_{streams}$ | 字节算例的流数 | 2 | 本步 |
| $Q_{queue,s}$ | 第 $s$ 路流计入的消息字节 | 6 B 或 10 B | 本步构造算例 |
| $R_{audio}$ | 内部声音每秒的字节数 | 96,000 B/s | 第 1 步 |
| $H_{cap}$ | 默认上限对应的合计声音小时数 | 约 3.1 小时 | 本步 |
| $C_{cap}$ | 默认共享上限 | 1,073,741,824 B | 配置默认值 |
| $r_{audio},b_{sample}$ | 每秒采样数和每样本字节数 | 24,000、4 B | 第 1 步 |
| $N_{equal}$ | 另一个平分比较里的相等未读流数 | $N_{equal}\geq1$ | 构造比较 |
| $H_{equal}$ | 每路相等流可分到的声音小时数 | 约 $3.1/N_{equal}$ 小时 | 本步 |

「顶层」指直接放在消息里的值，不是再包进另一层的嵌套值。实现只累加消息内容顶层的 `bytes` 值；其他二进制内容也算，不检查键名是不是声音。

### 代入图上的数

$$
R_{audio}=24{,}000\times4=96{,}000\ \text{B/s},\qquad T_{queue}=6+0+0+10=16\ \text{B}
$$

$$
H_{cap}=\frac{1{,}073{,}741{,}824}{96{,}000\times3600}\approx3.1\ \text{小时},\qquad H_{equal}\approx\frac{3.1}{N_{equal}}\ \text{小时}
$$

另一个平分比较取 $N_{equal}=2$，每路约为 1.55 小时。它不把不等的 6 B 和 10 B 两路当成平分算例。没有流时，排队总量是 0 B，不存在每路份额；公式要求 $N_{equal}\geq1$。

这不是进程总内存测量。socket 缓冲是已经交给操作系统或 HTTP runtime 的字节；它们也在等客户端，但不属于这份 coordinator 账本。另一个 API 进程有自己的上限。3.1 小时只表示合计容量，不是请求截止时间。

### 边界与出处

默认值和配置类型见 `sglang_omni/config/schema.py:641-648,793-796`。按 API 进程限额及 `none` 的含义见 `docs/cookbook/qwen3_tts/tuning.md:24-28`。实际记账函数见 `sglang_omni/pipeline/coordinator.py:91-100`。

### 接下来

总量超过上限时，需要挑选失败的流。下一步先认识用于挑选的读取空闲钟。

## 第 3 步 · 读取才会重置空闲钟

> **一句话：** `queue.get()` 把空闲钟归零；新 chunk 只增加字节，不能证明读者取走了旧消息。

### 图上是什么

- 第 1 步的链仍在图上：生成器 → coordinator 队列（API 进程内、计入） → `Coordinator.stream(): queue.get()` → HTTP/socket（不计入） → 客户端。**chunk** 是一条新到队列的消息，其顶层 `bytes` 按第 2 步的规则计入。两图开头都有两条构造的 4 B 消息 `old-1` 和 `old-2`，上次读取时刻是 0 秒，现在是 2 秒。
- 左图高亮的 `queue.get()` 取走 `old-1`，只剩 `old-2`，所以队列变成 4 B。上次读取改成 2 秒，空闲变成 0。
- 右图 `new-3` 带来 4 B 顶层 bytes，`old-1` 和 `old-2` 仍在等待，所以队列变成 12 B。上次读取仍是 0 秒，空闲仍是 2 秒。
- chunk 到来不能证明读者取走了旧消息，所以不会重置时钟。交付不等于播放，这个钟也不知道扬声器播到哪里。手机用紧凑行保留同样的消息身份和时刻。

### 公式

$$
I_{idle}=t_{now}-t_{last}
$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $I_{idle}$ | 读取空闲时长 | 0 或 2 秒 | 本步 |
| $t_{now}$ | 当前 monotonic 时刻 | 2 秒 | 构造时刻 |
| $t_{last}$ | 上次从队列读取的时刻 | 0 或 2 秒 | 构造时刻 |

monotonic 是只向前走的程序时钟，用来算间隔，不是日历时间。

### 代入图上的数

- 开始时，`old-1` 和 `old-2` 合计 $4+4=8\ \text{B}$，$I_{idle}=2-0=2\ \text{秒}$。
- `queue.get()` 取走 `old-1` 后，剩下 $8-4=4\ \text{B}$，$I_{idle}=2-2=0\ \text{秒}$。
- `new-3` 到来后，有 $8+4=12\ \text{B}$ 等待。`old-1` 和 `old-2` 仍没读取，$t_{last}=0$，所以 $I_{idle}=2-0=2\ \text{秒}$。

空积压第一次出现消息时，生产者也会设置起点，避免没有历史读取的积压永远没有空闲钟。

### 边界与出处

读取扣账和重置时间见 `sglang_omni/pipeline/coordinator.py:497-520`。生产消息不重置、空积压设置起点见同文件 `1088-1096`。对应单元测试在 `tests/unit_test/pipeline/test_coordinator.py:1599-1620`。

### 接下来

下一步用两个不同的空闲时长和积压大小，看 coordinator 先选谁。

## 第 4 步 · 最久没读取的先失败

> **一句话：** `req-behind` 触发超限，但 coordinator 让读取时刻更老的 `req-idle` 失败。

### 图上是什么

- 上限是 12 B。触发者是新增字节后让总量超限的流。候选是还有未读字节的流。规则选择最老的 `reader_idle_since_s`，触发者也可能失败。
- 起初 `req-idle` 有 4 B、空闲 100 秒，`req-behind` 有 8 B、空闲 2 秒，合计正好 12 B。
- `req-behind` 新增 4 B，合计 `12 + 4 = 16 B`，超过上限。触发身份和更大的积压都不决定谁失败。
- 选择相只比较这两路。100 秒大于 2 秒，所以选中 `req-idle`。
- 橙色框是失败的 `req-idle`，它的 4 B 从共享总量减去。蓝色框是保留的 `req-behind`，因为它的读取较新。减去 4 B 后回到 12 B。手机只换当前面板，再用两行回顾保留同样的记录。流队列和 ID 的后续清理留到第 8 步。

### 公式

$$
F=\operatorname{argmin}_{s:Q_s>0}R_s,\qquad T_{queue,after}=T_{queue,before}+A_{added}-Q_{failed}
$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $F$ | 选中失败的流 | `req-idle` | 选择规则 |
| $s$ | 候选流 | `req-idle` 或 `req-behind` | 本步 |
| $Q_s$ | 候选流的待读字节，必须大于 0 | 新增后是 4 B 或 12 B | 本步单元测试 |
| $R_s$ | 候选流的 `reader_idle_since_s` 时间戳 | `req-idle` 更老 | 调整时刻的单元测试 |
| $T_{queue,before}$ | 新消息前的共享积压 | 12 B | 本步单元测试 |
| $A_{added}$ | 新增加的声音 | 4 B | 本步单元测试 |
| $Q_{failed}$ | 失败流被移除的积压 | 4 B | 最久没读取的 `req-idle` |
| $T_{queue,after}$ | 移除后的共享积压 | 12 B | 本步 |
| $C_{cap}$ | 本算例的共享上限 | 12 B | 本步单元测试 |

### 代入图上的数

在同一个当前时刻，空闲 100 秒比空闲 2 秒更久，所以 $R_{req\text{-}idle}<R_{req\text{-}behind}$，$F=req\text{-}idle$。

$$
T_{queue,after}=12+4-4=12\ \text{B}\leq C_{cap}=12\ \text{B}
$$

实现只在 $T_{queue}>C_{cap}$ 时选择，所以等于上限不触发。账本一致时，总量超过上限就不可能出现空候选集。实现的 `min` 没有空集默认值。时间戳并列时，Python 的 `min` 返回积压字典按插入顺序遇到的第一路流。触发者没有豁免：如果它的读取时刻也最老，同一条规则也会选它。本例不保证更广的公平性。

### 边界与出处

选择与扣账循环见 `sglang_omni/pipeline/coordinator.py:1102-1131`。本步数值复现 `tests/unit_test/pipeline/test_coordinator.py:1516-1539`，其中测试手动调老了时间戳。

### 接下来

如果移除最久没读的一路后仍然超过上限，coordinator 会继续处理下一路。

## 第 5 步 · 一路不够，就再失败一路

> **一句话：** coordinator 重复同一条最久没读规则，直到共享总量不超过上限。

### 图上是什么

- 三幅图上方都保留交付链：生成器 → coordinator 队列（API 进程内、计入） → `Coordinator.stream(): queue.get()` → HTTP/socket（不计入） → 客户端。交付不等于播放。
- 三幅图保持相同顺序：`req-oldest`、`req-older`、`req-fresh`。淘汰循环发生在 coordinator 内，早于读者用 `queue.get()` 取走这些排队消息。
- 开始时前两路有 2 B 和 4 B，`req-fresh` 从 4 B 增加 6 B 到 10 B，总量 16 B。
- 第一次移除 `req-oldest` 的 2 B，`req-fresh` 仍有 10 B，所以还剩 14 B，仍大于 12 B。
- 第二次移除 `req-older` 的 4 B，只剩 `req-fresh` 的 10 B，停止。失败流数为 2。

### 公式

$$
T_{queue,0}=16\ \text{B},\qquad T_{queue,1}=T_{queue,0}-Q_{oldest},\qquad T_{queue,2}=T_{queue,1}-Q_{older}
$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $T_{queue,0}$ | 新增消息后的总量 | 16 B | 单元测试 |
| $Q_{oldest}$ | 最久没读流的积压 | 2 B | `req-oldest` |
| $T_{queue,1}$ | 第一次移除后的总量 | 14 B | 本步 |
| $Q_{older}$ | 下一路最久没读流的积压 | 4 B | `req-older` |
| $T_{queue,2}$ | 第二次移除后的总量 | 10 B | 本步 |

### 代入图上的数

$$
16-2=14\ \text{B}>12\ \text{B},\qquad14-4=10\ \text{B}\leq12\ \text{B}
$$

循环每次都重新寻找剩余至少 1 B 等待的流里最久没读的一路。它不会预先固定只失败一路，也不会按流的大小排序。

### 边界与出处

`while` 循环和失败计数见 `sglang_omni/pipeline/coordinator.py:1102-1131`。数值与两次 abort 顺序复现 `tests/unit_test/pipeline/test_coordinator.py:1544-1569`。

### 接下来

下一步看失败的一路会停止生成、停止交付，还是两者都停止。

## 第 6 步 · 整条流失败，生成按状态中止

> **一句话：** 超过上限会结束整条流；只有生成仍在运行时，才需要中止生成。

### 图上是什么

- 两幅图都跟随构造的 `req-1`，从 12 B 排队声音开始。本步上限是 10 B，所以 `12 B > 10 B`。淘汰先把排队声音清成 0 B，再进入失败完成路径。
- 这里的生成器指为 `req-1` 产生声音的 stages。左图的生成仍在运行。`abort(req-1) → 所有 stage` 表示 coordinator 广播携带 `req-1` 的 `AbortMessage`。未完成 stage 停止 `req-1` 的未来工作。
- 右图的生成已经结束，没有未完成的 `req-1` 工作可停止，已完成 stage 不再产生 `req-1` 声音。排队声音清除后，两位读者仍收到流失败。
- 不只丢某个 chunk。声音 chunks 有先后顺序，中间缺一段，完整声音就坏了。

### 公式与符号

$$
Q_{after}=Q_{before}-Q_{removed}=12-12=0\ \text{B}
$$

$$
A=\begin{cases}
\text{broadcast }req\text{-}1,&G=\text{running}\\
\text{no abort},&G=\text{finished}
\end{cases}
$$

| 符号 | 是什么 | 大小或取值 | 从哪来 |
|---|---|---:|---|
| $G$ | 这一分支的生成状态 | `running` 或 `finished` | 运行中／已完成单元测试的规则 |
| $Q_{before}$ | 淘汰前的未读声音 | 12 B | 构造值 |
| $Q_{removed}$ | 淘汰移除的未读声音 | 12 B | 构造值 |
| $Q_{after}$ | 淘汰后的未读声音 | 0 B | 本步 |
| $A$ | 这一分支的 abort 动作 | 广播或不中止 | coordinator 的条件失败路径 |

### 代入图上的数

构造算式是 `12 B > 10 B` 和 `12 − 12 = 0 B`。分支规则随后给出两种结果：

| 状态 | abort 的对象和作用 | 排队声音 | 读者 |
|---|---|---|---|
| 生成仍在运行 | 向所有 stage 广播 `req-1`；未完成 stage 停止 `req-1` 的未来工作 | 12 B → 0 B | 收到流失败 |
| 生成已经结束 | 没有未完成的 `req-1` 工作可停止 | 12 B → 0 B | 收到流失败 |

最后一条带声音的完成消息也经过同一记账函数，所以「生成已经结束」不等于「不会再超过交付上限」。成功的 abort 会释放请求所有权；第 8 步说明 abort transport 失败后的保留路径。

### 边界与出处

这是构造复合算例，不是某个测试的原样输入。运行中／已完成的分支规则和 10 B 上限来自 `tests/unit_test/pipeline/test_coordinator.py:1465-1505`。那个测试让 `req-stalled` 先有 8 B，再由 `req-reading` 增加 4 B，并不使用图上的 `req-1` 或 12 B。另一个完成声音测试只在生成已完成的分支使用 `req-1` 和 12 B，见 `1738-1762`；本步不把运行中分支归给那个测试。

清空队列见 `sglang_omni/pipeline/coordinator.py:1102-1131`。失败完成路径和条件中止见同文件 `940-967,1098-1144`。`CoordinatorControlPlane.broadcast_abort` 向所有 stage 发布消息，见 `sglang_omni/pipeline/control_plane.py:485-489`。stage 记录请求 ID、清除该请求状态并调用 scheduler 的 abort，见 `sglang_omni/pipeline/stage/runtime.py:2679-2687`。本图不展开 TP fanout 或各 stage 的清理细节。完成消息的声音记账见 `1691-1715`。

### 接下来

读者已经知道这条流失败。下一步看不同连接怎样把这个失败送出去。

## 第 7 步 · 响应开始前后，失败输出不同

> **一句话：** HTTP 响应开始前，HTTP SSE 和 raw audio 返回 JSON 503；发出部分声音后，SSE 的 error 标记 `partial_audio=true, action=discard`，raw 响应流只能提前结束。

### 图上是什么

- 顶行按 `接受请求 → 首音就绪 → HTTP 响应开始` 排列。HTTP 响应开始之前，HTTP SSE 和 raw audio 都返回 JSON HTTP 503。
- 事件外壳是包住数据、带有名字的消息。HTTP SSE 响应开始后，左图在声音之外发送 `error`，报告 `The request queue is full.`。
- 下一相把下面两个字段标成**仅 SSE**：`partial_audio=true` 表示声音已经发出，`action=discard` 让这位读者丢掉不完整声音。
- 独立的语音 WebSocket 卡不走 HTTP 响应时点。它先发送同一个 error 事件，再发送 `audio.done = 完成消息 · error=true`。它的 payload 没有 `partial_audio` 或 `action` 字段，这两个字段只属于 SSE。
- raw 图在响应开始后只有声音样本。没有通用错误外壳，响应流只能提前结束。各图的橙色都表示失败输出。
- 只看 `The request queue is full.` 不能分辨是哪个队列满了。admission 拒绝和交付上限淘汰共用这句话，所以还要读请求与响应的时间线。

### 出口

| 连接和时刻 | 读者看到的失败方式 |
|---|---|
| HTTP SSE，HTTP 响应开始前 | JSON HTTP 503 |
| raw HTTP audio，HTTP 响应开始前 | JSON HTTP 503 |
| HTTP SSE，响应开始后 | `error` 事件；发出声音后带仅 SSE 的 `partial_audio=true` 和 `action=discard` |
| 语音 WebSocket | 先发 `error` 事件，再发 `error=true` 的 `audio.done`；没有仅 SSE 的字段 |
| raw HTTP audio，响应开始后 | 响应流提前结束，没有通用错误外壳 |

WebSocket 的 close code 和实时 session 输出预算不在本步展开。这个上限不在 admission 拒绝新请求。

### 边界与出处

响应开始前的 JSON 503 路径见 `sglang_omni/serve/openai_api.py:2202-2260,1945-1967`。响应体先产出首段声音字节，再返回流式响应，见 `sglang_omni/serve/openai_api.py:2271-2336`；共享错误映射见 `sglang_omni/serve/speech_errors.py:126-138`。SSE 错误帧及部分声音标记见 `sglang_omni/serve/speech_streaming.py:202-228`。WebSocket error payload 只有自己的字段，见 `sglang_omni/serve/speech_errors.py:78-93`；生成失败到 `audio.done` 的顺序见 `sglang_omni/serve/speech_ws.py:339-364`。协议出口、共享 queue-full 消息和 admission 边界也见 `docs/cookbook/qwen3_tts/tuning.md:22-28`。

### 接下来

下一步分开队列清理和请求 ID 释放。

## 第 8 步 · 保留的请求记录占住 ID

> **一句话：** abort 未送达会留住 `req-1`，同名请求被拒，直到外部代码清掉旧记录。

### 图上是什么

- 每张卡都跟同一个构造请求 `req-1`。第 1 格创建它，`requests[req-1]` 从 `PENDING` 变成 `RUNNING`，`requests` 是工作记录。`completion_futures[req-1]` 是结果等待记录，`stream_queues[req-1]` 是输出队列映射。`partial_results` 不存在，stream queue 是 0 B，`delivered = 0 B` 表示读者还没取走输出。交付不等于播放。
- 第 2 格已经过一个 terminal 的结果和后续 chunks。terminal 是 stage 的完成消息。请求仍在运行，`partial_results[req-1] = output` 现在才存在，stream queue 有 12 B 未读内容。读者仍没取走任何输出。
- 第 3 格发生上限失败。同一记录从 `RUNNING` 变成 `FAILED`，淘汰把负载从 12 B 清成 0 B，并删除 completion future。stream queue 的注册仍留，`partial_results` 这时还保存 output。
- 第 4 格让 abort transport 不可用。transport 是消息通道。这是本例首次失败的构造原因，不是说每次 abort 都因此失败。广播先失败，失败处理随后才从 `partial_results` 删除 `req-1` 这一项。`FAILED` 记录和 stream queue 注册都保留。
- 第 5 格取走错误或让读者关闭。读者清理再次尝试 abort，本例也失败，随后删除 `stream_queues[req-1]`。`FAILED` 请求记录仍保留。
- 第 6 格再次创建 `req-1`，占用检查拒绝同名请求。第 7 格给出两种不同操作。`await abort("req-1") · 只处理这个请求` 只释放这个请求。另一条是 `或 stop coordinator · 关闭路径`，让 coordinator 仍持有的每个请求失败，不只 `req-1`；`stop 清空 requests + partial_results`。选定路径完成前没有后台释放。第 8 格在 queue 和 future 已删除后清掉请求记录，四类持有者就是占住这个 ID 的记录或任务。它们都为空后，`request_id_is_reserved("req-1")` 变成 false。
- 桌面和手机都让同一个 `req-1` 记录依次经过八个状态。桌面保留八行详细回顾；手机用两列八格回顾，末相的当前记录仍保留创建、部分结果、abort 和读者清理的细节。

### 公式

只要还有一个持有者留着请求 ID，coordinator 就认为这个名字被占用：

$$
\begin{gathered}
\operatorname{reserved}(q) \iff {}\\
q \in R \lor q \in F \lor q \in Q \lor q \in T
\end{gathered}
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $q$ | 请求 ID | 构造的 `req-1` |
| $R$ | `requests`，工作记录 | 第 1 格 |
| $F$ | `completion_futures`，结果等待记录 | 第 1、3 格 |
| $Q$ | `stream_queues`，流式输出队列 | 第 1 格 |
| $T$ | `abort_tasks`，仍在运行的取消任务 | 图外推导，未画 |

第 3 章第 3 步介绍了 requests 和 completion_futures。本步引入 stream_queues 和 abort_tasks。第 1 格画出 `stream_queues`。`abort_tasks` 仍是图外推导，因为仍在运行的取消任务同样占住 ID。

### 代入图上的数

- 创建时：$R=\{req\text{-}1\}$ 从 `PENDING` 变成 `RUNNING`，future 和 stream queue 注册已经存在，`partial_results` 不存在，queue 是 0 B。`delivered = 0 B`，ID 被占用。
- 一个 terminal 的结果和后续 chunks 之后：请求仍在运行，`partial_results[req-1] = output` 现在才存在，queue 有 12 B。读者仍没取走任何输出。
- 上限失败：`RUNNING → FAILED`，负载从 12 B 变成 0 B，completion future 被删除。stream queue 注册和 `partial_results = output` 仍保留。
- abort 失败和读者清理：广播失败后，失败处理才从 `partial_results` 删除 `req-1` 这一项。读者清理随后删除 `stream_queues[req-1]`，`FAILED` 记录让 $\operatorname{reserved}(req\text{-}1)=\mathrm{true}$，所以同名请求被拒。
- 外部清理：完成前 ID 仍被占用。四类持有者都清空后，$\operatorname{reserved}(req\text{-}1)=\mathrm{false}$。

### 显式重试释放

- transport 不可用只是本例首次失败的原因。失败处理先设置 `FAILED` 并等待广播，再从 `partial_results` 删除 `req-1` 这一项。读者清理会先再次调用 `abort()`，再在 `finally` 里删除 stream queue 和剩余提交记录。本例让这次重试的 transport 也不可用，所以 queue 删除后请求记录仍在。此后没有后台释放，外部代码必须再次调用 `abort()` 或停止 coordinator。
- `FAILED` 请求如果 abort 没送到，可以再次调用 `abort()`。`run_abort` 成功广播后，把请求标成 `ABORTED`，删除 `requests[req-1]` 和 `partial_results[req-1]`。task 完成回调再删除 abort task。读者清理已经完成，四类持有者就都为空。
- `stop()` 是另一种释放路径，不是 abort 成功送达。它让 coordinator 仍持有的每个请求失败，并清空 `requests` 和 `partial_results`。舞台把这条 coordinator 级关闭路径与只处理 `req-1` 的 `await abort("req-1")` 对照。其余关闭过程不展开。
- 已经 `COMPLETED` 或 `ABORTED` 的请求不需要重试释放，所以 `abort()` 对这两种状态返回 false。

### 边界与出处

创建时分配工作记录、结果等待 future 和空 backlog 的 stream queue，见 <code>sglang_omni/pipeline/<wbr>coordinator.py:628-708</code>。`partial_results` 只在 terminal 结果后出现，见 `1006`。上限失败处理和保留的失败记录见 `940-958,1098-1144`，对应测试见 <code>tests/unit_test/pipeline/<wbr>test_coordinator.py:1465-1505,1643-1664</code>。两个 terminal 之一完成后的 `partial_results` 清理测试见 `1667-1688`。读者清理及其 `finally` 删除见 `497-553`，提前关闭测试见 `1625-1638`。

同名提交先检查占用，再在 <code>sglang_omni/pipeline/<wbr>coordinator.py:560-577</code> 抛出 `ValueError`。占用检查见 `733-740`，显式重试见 `761-844`，停止路径见 `250-281`。图上的八状态顺序由这些实现分支构造，不是耗时测量，也没有对应的专用重试单元测试。

### 接下来

公开网址是客户端发送请求的地址。第 15 章把两个 API 进程放到同一个公开网址后，跟着 router 看下一个请求如何选择进程。
