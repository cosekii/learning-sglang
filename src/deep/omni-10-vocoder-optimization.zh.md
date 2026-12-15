## 第 1 步 · 后续窗口要赶上播放 deadline

**一句话。** Qwen3-Omni 的后续无状态窗口读取 25 帧旧内容和 10 帧新内容，丢弃旧输出，只输出新的 800 ms 声音。

### 图上是什么

- `vocoder` 把 codec frames 变成声音。第 9 章第 7 步讲过这次交接，Learning SGLang 第 20 章第 1–3 步讲过每帧代表 80 ms。
- 构造例从第 1–3 段已经输出 30 帧开始。第一相先画出连续的第 6–40 帧，还不使用 `window` 或 `stateless` 这两个名字。下一相把第 6–30 帧标为 25 帧旧内容，把第 31–40 帧标为 10 帧新内容。这些帧号只属于本例，不是协议字段。
- 随后才出现 `window = 一次解码`。这个窗口读取全部 35 帧：25 帧旧内容加 10 帧新内容。`stateless = 窗口之间没有保存解码工作` 也在这组具体帧之后出现，并写明「第 6–30 帧再次输入」。旧帧格改变填充，vocoder 从等待变成「35 帧入」。
- 下一相分开两种输出的去向。25 帧旧输出被丢弃，不会再次发声。只有 10 帧新输出组成第 4 段，代表 `10 × 80 = 800 ms` 的新声音。
- 播放轴显示第 3 段正在播放，同时准备第 4 段。最后三相里，深色填充沿第 3 段前进，表示已经播放的部分。800 ms 处的红线是第 4 段的 deadline：第 3 段播完时，第 4 段必须已经就绪。这是构造的时间要求，不是第 4 段准时到达的测量结果。
- 地图三项预告本章：合并准备好的窗口、保留之前算过的解码内容、按精确形状重放录下的 kernels。手机保留同样的连续帧、定义、旧输出丢弃和播放 deadline，只改用紧凑布局。
- 蓝色表示新帧和对应声音，灰色表示旧输入。播放轴的深色填充表示已经播放的部分，红色表示 deadline。地图使用中性边框，因为本步还没有省掉重复工作。

### 公式与符号

$$I=c+n,\qquad D=nf$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $c$ | 再次读取的旧帧数 | Qwen3-Omni 默认读取的之前 25 帧 |
| $n$ | 本次解码并输出的新帧数 | 默认 stream chunk，10 |
| $I$ | 后续无状态窗口读取的总帧数 | 本步计算 |
| $f$ | 一个 codec frame 代表的播放时长 | Learning SGLang 第 20 章第 1–3 步，80 ms |
| $D$ | 从第 3 段开始播放算起的第 4 段 deadline | 本步计算 |

### 代入图上的数

$$c=30-6+1=25,\qquad n=40-31+1=10$$

$$I=25+10=35\ \text{帧},\qquad D=10\times80=800\ \text{ms}$$

输出只有 10 帧新内容。35 和 800 ms 都不是这个窗口的计算耗时，本步也没有声称输出赶上了 deadline。

### 接下来

地图第一项改变多个独立请求怎样共用模型调用。下一步把三个准备好的首个窗口合并计算，同时保持各自输出独立。

路径缩写：Qwen 路径相对于 `sglang_omni/models/qwen3_omni/`，其他路径相对于 `sglang_omni/`。

来源：`components/code2wav_scheduler.py:79-109,999-1011`；Learning SGLang 第 20 章第 1–3 步。

## 第 2 步 · 合并匹配窗口

**一句话。** 三个无状态首窗口匹配的请求进入一次三行模型调用，每一行仍生成自己请求的声音。

### 图上是什么

- 定义先于任何调用出现。首窗口是一个请求的第一次解码，后续窗口是这一次之后的解码。slot 是已存解码工作的存储位置。三种 decode 类型是：`window` 表示无状态，`first` 表示有 slot 的首窗口，`next` 表示有 slot 的后续窗口。
- 同组必须满足帧数相同、首个或后续的位置相同、slot 的使用相同。首个和后续窗口从不同组，即使两者都无状态且帧数相同。
- `B` 是一起解码的请求数，`T` 是每个请求窗口里的帧数。本例使用三个无状态首窗口，每个请求有 10 帧新内容，没有 slot。A、B、C 是独立请求，不是一个请求拆成的三份。
- 左图依次形成三次 `[B=1,T=10]` 调用。右图的同一个共享框随 A、B、C 逐个加入，从 `[B=0,T=10]` 变成 `[B=3,T=10]`。手机依次播放独立和共享两个面板，末相用两张紧凑卡保留调用数、形状和三份输出。
- 三行都加入后，共享调用执行一次。「模型调用」和「声音 chunks」计数分别从 0 变成 1 和 3。每行仍返回自己请求的声音，batching 不会混合三行或复制某个请求的声音。
- 对照从三次模型调用变成一次，不填写毫秒，也不声称每组都有三个请求。下一步解释已存解码工作。

### 实现边界 · 本步不画

有 slot 的首窗口写入初始解码状态，有 slot 的后续窗口读取并更新这份状态。第 3 步演出这些动作；本步只定义 slot 和三种类型。

调度器一次最多重放八行，并选择 batch 大小正好等于当前组行数的已发布 graph。不同帧长不会靠补位塞进同一次 replay。第 6 步讲 graph replay；这些 replay 限制都没有画在本步舞台上。

### 公式与符号

$$C_{\mathrm{separate}}=n,\qquad C_{\mathrm{batch}}=1$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $n$ | 已准备好的匹配请求数 | 本例构造，3 |
| $C_{\mathrm{separate}}$ | 不做跨请求 batching 时的模型调用数 | 左图，3 |
| $C_{\mathrm{batch}}$ | 三行共享组的模型调用数 | 右图，1 |

### 代入图上的数

$$C_{\mathrm{separate}}=3,\qquad C_{\mathrm{batch}}=1$$

这个组仍返回三段声音。

### 接下来

batching 让多个请求共享一次调用。下一种机制保留单个请求在窗口之间的解码工作，减少窗口内重复读取的帧。

来源：`scheduling/streaming_vocoder.py:819-842`；`components/code2wav_scheduler.py:999-1079`；<code>tests/unit_test/<wbr>qwen3_omni/<wbr>test_code2wav_batching.py:111-191</code>。

## 第 3 步 · 在窗口之间保留解码工作

**一句话。** codec-state slot 保留一条流的解码状态，后续窗口只解码 10 帧新内容，不再读取 25 帧旧内容。

### 图上是什么

- `codec-state slot` 是保存一个请求解码工作的存储位置。
- 左图重复第 1 步：25 帧旧内容和 10 帧新内容进入 vocoder。右图的同一个 slot 在首窗口写入后，从「空 slot」变成「已存工作」。后续窗口再把它变成「后续窗口读取」，只给 vocoder 输入 10 帧新内容。
- 右侧 vocoder 从「等待」变成「10 帧入」和「10 帧出」，输出计数从 0 变成 10。两图输出的新帧数相同。橙色是已存工作，灰色是再次解码的旧输入，蓝色是新输入和输出。
- 手机先播放 slot 面板，再播放 35 帧的无状态基线，末相保留紧凑的「不用 SLOT」和「使用 SLOT」记录：输入分别为 35 和 10 帧，两边都输出 10 帧新内容。

### 公式与符号

$$I_{\mathrm{stateless}}=c+n,\qquad I_{\mathrm{slot}}=n$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $c$ | 没有 slot 时再次解码的旧帧数 | 第 1 步，25 |
| $n$ | 后续窗口里的新帧数 | 第 1 步，10 |
| $I_{\mathrm{stateless}}$ | 不保留状态时的输入帧数 | 本步计算，35 |
| $I_{\mathrm{slot}}$ | 保留状态时的输入帧数 | 本步计算，10 |

### 代入图上的数

$$I_{\mathrm{stateless}}=25+10=35,\qquad I_{\mathrm{slot}}=10$$

slot 让这个后续窗口少读 25 帧输入。这是帧数对照，不是 3.5 倍延迟收益。slot 也占显存，首次写入状态还会增加工作。

### 实现边界 · 本步不画

slot 里有之前注意力的 K/V，也就是 Learning SGLang 第 2 章的 keys 和 values，还有连接相邻窗口的小块卷积缓冲。环和重叠布局故意不展开。首份 codes 到达时流领取 slot，只有后续窗口才能复用首窗口写入的状态。slot 数量有限：没有空 slot 时，这个请求始终走读取之前帧的无状态路径；首个完整窗口之前就结束的流也不用 slot 状态。

### 接下来

下一步跟随同一个请求的中止清理，分开 codec-state slot 与复制缓冲，并分别命名 chunk 读取和复制的完成事件。

来源：`components/codec_state_pool.py:13-24,63-130`；<code>components/<wbr>code2wav_scheduler.py:197-205,296-327,867-928,999-1011,1185-1227,1230-1246,1283-1300</code>；`components/code2wav.py:380-402,419-462`。

## 第 4 步 · 中止后，每种资源等自己的完成事件

**一句话。** 中止后，codec-state slot 按有序 GPU 队列的顺序归还，chunks 等最后一次 GPU 读取完成，复制缓冲等复制完成后才能复用。

### 图上是什么

- 这是另一个构造的中止例，从请求 A 的最后一个窗口排队后开始。`codec-state slot` 保存解码状态，图上的「复制缓冲」是从 GPU 到 CPU 复制时使用的 pinned 内存。橙色表示暂未释放的资源，红色表示不安全的立即复用。
- `state_lock` 是 decode 顺序锁。下一个 decode 在同一有序 GPU 队列里排旧工作之后，所以中止时可以立即归还状态 slot。这里只把 slot 还给 codec pool，不会释放输入 chunks。
- 复制缓冲从「复制中」变成「复制 → 已退役」。最后的 `query = true` 是 **复制完成事件**，`pinned_free` 表示此后可再次分配这个缓冲，不表示里面没有旧字节，也不表示内存已经释放。
- 「读取完成标记」在最后一次排队读取后出现。它从 false 变为 true 是 **chunk 读取完成事件**。随后保留的 chunks 才从 `[A]` 变为 `[]`，释放 tensor。
- 卡片用八个构造相位依次展示复制缓冲退役、codec slot 归还、读取标记记录、chunks 退役、读取完成、chunks 释放和复制完成。清理检查可能按另一顺序看到 chunks 和复制完成。红卡否定立即复用 chunks，因为排队窗口可能仍在读取。

### 公式与符号

$$R_{\mathrm{chunks}}=(q_{\mathrm{read}}=\mathrm{true}),\qquad F_{\mathrm{copy}}=(q_{\mathrm{copy}}=\mathrm{true})$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $q_{\mathrm{read}}$ | 最后一次排队 chunk 读取是否完成 | 图上的读取完成标记 |
| $R_{\mathrm{chunks}}$ | 清理检查能否删除保留的 chunks 并释放 tensor | 本步 |
| $q_{\mathrm{copy}}$ | 等待中的复制是否完成 | 图上的复制完成检查 |
| $F_{\mathrm{copy}}$ | 复制缓冲能否进入 `pinned_free`，供下一次分配 | 本步 |

### 代入图上的数

| 构造事件 | $q_{\mathrm{read}}$ | $q_{\mathrm{copy}}$ | 图上结果 |
|---|---|---|---|
| 退役开始后 | false | false | codec slot 归还；chunks 和复制缓冲继续保留 |
| 最后一次排队读取完成 | true | false | chunks 释放；复制缓冲继续退役 |
| 复制完成 | true | true | 复制缓冲进入 `pinned_free` |

中间一行只是构造顺序，不保证读取完成一定先到。codec-state slot 不使用这两个查询：下一个领取者的 decode 在同一有序 GPU 队列上排队。

### 实现边界 · 本步不画

源码把有序 GPU 队列叫作 stream，把复制缓冲叫作 `D2H slot`，把退役列表叫作 `pinned_retired`，把保留的 chunks 叫作 `retired_chunks`。D2H 复制退役时设置 `state.pending = None`。`event.query()` 是读取完成标记，`slot.query()` 是复制完成检查，`reap_retired` 执行清理检查。`state.chunks = []` 只是移除请求持有的列表，`retired_chunks` 仍持有这些 tensor。D2H slot 进入 `pinned_free` 后，`acquire_slot()` 可以再次分配它。

### 接下来

下一步把公开的首窗口和后续窗口耗时放到同一比例，包含首窗口写入状态的额外成本。

来源：`components/codec_state_pool.py:120-130`；<code>components/<wbr>code2wav_scheduler.py:296-327,867-928,1185-1227</code>；<code>tests/unit_test/<wbr>qwen3_omni/<wbr>test_code2wav_overlap.py:1272-1378</code>。

## 第 5 步 · 测量首个窗口和后续窗口

**一句话。** PR #2909 的 8 行 H200 测试里，保留状态让后续窗口耗时减少 60.5%，首个窗口耗时增加 9.2%；另一个 c64 全语料实验的 QPS 提升 2.8%，平均首音时间下降 2.9%。

### 图上是什么

- 每次计时使用 Qwen3-Omni 同卡 BF16、一张 H200 和一次 Code2Wav CUDA graph replay。第 9 章第 5 步用不同的 audio encoder 层序列介绍过这种记录和重放机制。每次调用解码 8 个请求行。
- 四种配置各计时 20 次：无状态首窗口、slot 首窗口、无状态后续窗口和 slot 后续窗口。把每种配置的 20 次计时按耗时排序，图上数值为 `中位数 =（排序后第 10 次 + 第 11 次）÷ 2`。GPU 耗时越短越好。
- 两边都使用这种 Code2Wav graph replay，所以这里只比较无状态窗口和 slot 窗口，不比较 graph 与 eager。
- 首个窗口在两条路径上都输入 10 帧。slot 路径还要写 K/V、卷积历史和重叠样本，因此耗时从 3,656.3 升到 3,992.0 µs。
- 后续窗口的输入从 35 帧降到 10 帧，耗时从 10,777.5 降到 4,255.3 µs。四根横条使用同一个微秒比例。手机在同一张卡里依次播放首个和后续窗口，末相用两张紧凑卡保留两组输入变化、四个数值和两个百分比。
- 蓝色表示无状态，橙色表示使用 slot。百分比描述窗口 GPU 耗时，不是整个请求的延迟或通用加速比。
- 最后一相换成另一个整个请求的结果：SeedTTS EN 语音克隆、完整的 1,088 条请求语料、c64 表示 64 个请求同时运行，结果取四轮均值。整个请求的 QPS 定义为每秒完成请求数，从 15.687 升到 16.130，提升 2.8%；平均首音时间从 2,476.2 降到 2,405.1 ms，下降 2.9%。首音是返回的第一段声音。来源没有给出窗口 GPU 耗时到这些整个请求结果的换算。手机末相保留首个窗口、后续窗口和 c64 三张紧凑记录。

### 公式与符号

$$\Delta_{\mathrm{first}}=\left(\frac{t_{\mathrm{first,slot}}}{t_{\mathrm{first,main}}}-1\right)100,\qquad R_{\mathrm{later}}=\left(1-\frac{t_{\mathrm{later,slot}}}{t_{\mathrm{later,main}}}\right)100$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $t_{\mathrm{first,main}}$ | 无状态首窗口耗时 | PR #2909，3,656.3 µs |
| $t_{\mathrm{first,slot}}$ | slot 首窗口耗时 | PR #2909，3,992.0 µs |
| $t_{\mathrm{later,main}}$ | 无状态后续窗口耗时 | PR #2909，10,777.5 µs |
| $t_{\mathrm{later,slot}}$ | slot 后续窗口耗时 | PR #2909，4,255.3 µs |
| $\Delta_{\mathrm{first}}$ | 首窗口耗时增幅 | 本步计算 |
| $R_{\mathrm{later}}$ | 后续窗口耗时降幅 | 本步计算 |

### 代入图上的数

$$\Delta_{\mathrm{first}}=\left(\frac{3992.0}{3656.3}-1\right)100\approx9.2\%$$

$$R_{\mathrm{later}}=\left(1-\frac{4255.3}{10777.5}\right)100\approx60.5\%$$

c64 面板的整个请求 QPS 为 `（16.130 ÷ 15.687 − 1）× 100 ≈ 2.8%`，平均首音时间变化为 `（2,405.1 ÷ 2,476.2 − 1）× 100 ≈ −2.9%`。它们与窗口计时使用不同 workload 和单位。PR #2909 没有把 60.5% 窗口降幅分解成 2.8% c64 QPS 变化。

### 接下来

保留状态改变窗口读取多少帧。下一种机制录下窗口的 kernel launches，只有 graph key 完全匹配时才重放。

来源：[公开 PR #2909 的机制与结果](https://github.com/sgl-project/sglang-omni/pull/2909)；`components/code2wav_scheduler.py:999-1011`。

## 第 6 步 · 先录制和重放，再匹配 graph key

**一句话。** 先录一次 launches，`(B,T,kind)` 完全匹配时重放记录；目录没有匹配 key 时走 eager。

### 图上是什么

- Learning SGLang 第 11 章第 6–7 步讲过 `CUDA graph`：先录 kernel launches，再重放。本步先分清三条路径：`CPU → GPU` 直接运行一个 eager vocoder kernel；`CPU → GRAPH` 只记录这次 launch，什么都不执行；最后 `CPU → GRAPH → GPU`，由 `graph.replay()` 运行已录 kernel。
- `B` 是请求行数，`T` 是帧数，`kind` 是窗口路径。`window` 是无状态，`first` 是 slot 首个窗口，`next` 是 slot 后续窗口。
- 这条链之后，示例目录只有一个 key `(3,10,first)`。两张 incoming 卡都从 `WAIT` 和「B · T · kind 未检查」开始。调用 A 随后变成「B、T、kind 都相等」和 `REPLAY`。调用 B 变成「B：3 ≠ 2 · key 不匹配」和 `EAGER`。
- 单 kernel 链和单 key 目录是为说明记录和匹配而构造的。真实 graph 录下窗口的一串 launches，真实 runner 有许多 key。不同的 incoming key 可能有自己的 graph；只有没有已发布 graph 匹配时才走 eager。
- 橙色表示已 capture graph 和重放执行，蓝色表示 eager 执行。graph 改变 kernel 提交方式，不改变模型的数学计算。

### 公式与符号

$$K=(B,T,k)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $B$ | 一次调用里的请求行数 | `GraphKey.batch_size` |
| $T$ | 每行的帧数 | `GraphKey.frames` |
| $k$ | `window`、`first` 或 `next` 路径 | `GraphKey.decode` |
| $K$ | replay 要求完全匹配的标识 | `code2wav_cuda_graph.py` |

### 代入图上的数

$$K_A=(3,10,\mathrm{first}),\qquad K_B=(2,10,\mathrm{first})$$

开场构造链是 `1 次 launch → 1 条记录 → 1 次 replay`。随后 $K_A$ 等于目录里的 key，$K_B$ 的第一个字段不同。replay 把 codes 和 slot indices 拷进静态 buffer，再复用静态输出。capture 发布前会检查 graph 输出和 eager 输出完全相等。

缺少或不合格的 key 使用 eager。运行时 replay 失败是另一种情况：它会禁用 graphs 并抛出错误，不会悄悄把这次调用改成 eager。

### 接下来

精确 key 让 replay 可行，却没有说明收益。下一步用一次历史 H200 对照，测量开关 Code2Wav graph 的端到端吞吐量。

来源：Learning SGLang 第 11 章第 6–7 步；`components/code2wav_cuda_graph.py:85-117,264-282,673-723,804-888`；`components/code2wav_scheduler.py:112-143,1307-1345`。

## 第 7 步 · 测量 c16 的 graph replay

**一句话。** PR #1101 的历史 H200 c16 对照中，eager 的平均吞吐是 0.575 requests/s，graph replay 是 0.635 requests/s，由两个均值算出的提升约为 10.4%。

### 图上是什么

- `c16` 是 16 个客户端请求同时运行，`c8` 是 8 个。`QPS` 是每秒完成的请求数。两根横条使用 0 到 0.7 requests/s 的同一坐标轴。
- eager 对照每秒完成 0.575 个请求，graph replay 每秒完成 0.635 个。蓝色是 eager 对照，橙色是 graph replay。
- 音频工作量卡把 Talker 定义为产生 audio codes 的上游模型，这个 vocoder 再把这些 codes 转成声音。两边都把每个请求的 Talker 输出上限设为 800 token。
- 每对就是一次 eager 测试加一次 graph 测试。H200 BF16 协议为每边启动新 server，temperature 为 0，seed 为 777。每边预热 16 个请求后测量 128 个，做两轮交替 A/B 对照。
- 所有测量和预热请求都成功。每对的音频总工作量相差不超过 0.076%，所以不是一边少生成声音才更快。
- 这是 ancestor `b4159d2a` 的历史结果，不是对当前固定源码的新实测，也不保证其他模型、GPU 或并发有同样收益。
- 最后一相把协议卡换成测量边界卡，QPS 横条和公式仍留在图上。TTFA 定义为等第一段声音，p50 是中位数。两种设置都报告 TTFA p50 的逐对变化：H200 c16 取两对变化的均值 −6.27%，H100 c8 取三对变化的均值 +0.02%。GPU、并发和对数不同，但底层统计量都是 TTFA p50。同一张卡写明百分比没有报告的原始时间，chunk 停顿也未报告，并保留紧凑的 Talker、800 token 上限、每对和 0.076% 音频总工作量记录。PR 把匹配的量称为 `total audio work`，但没有给出每对的时长或字节计算，所以舞台保留这个来源名称，不自行编造口径。

### 公式与符号

$$G_{\mathrm{mean}}=\left(\frac{q_{\mathrm{graph}}}{q_{\mathrm{eager}}}-1\right)100$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $q_{\mathrm{eager}}$ | 不用 Code2Wav graph 的平均吞吐 | PR #1101，0.575 requests/s |
| $q_{\mathrm{graph}}$ | 使用 Code2Wav graph 的平均吞吐 | PR #1101，0.635 requests/s |
| $G_{\mathrm{mean}}$ | 由两个平均 QPS 算出的提升 | 本步计算 |

### 代入图上的数

$$G_{\mathrm{mean}}=\left(\frac{0.635}{0.575}-1\right)100\approx10.4\%$$

PR #1101 另报 paired delta 10.55%。它取两轮各自百分比变化的均值，不是展示均值的比。图上明确标出 10.4% 的计算口径，避免混淆。800 token 上限和 0.076% 音频工作量差是实验协议的输入，不是 $G_{\mathrm{mean}}$ 的输入。

测量边界 · 图外内容：PR #1101 另有一次不设上限的 c16 尝试，两组 Talker 输出工作量相差 57.5%，在汇总前被排除，不计入图上均值。

首音百分比是来源报告的变化，不是由图上的 QPS 均值推导。两张公开表都没有报告 chunk 停顿，所以舞台不推断 chunk 能赶上播放 deadline。

### 接下来

Qwen 示例已经覆盖三种机制。下一步对照 MiniCPM-o 和 Fish S2 Pro，避免把名字相近的优化误认为同一种实现。

来源：[公开 PR #1101 及 H200 实验协议](https://github.com/sgl-project/sglang-omni/pull/1101#issuecomment-5040716545)。

## 第 8 步 · 对照模型路径

**一句话。** Qwen3-Omni 和 MiniCPM-o 保留执行状态来省去重算，Fish S2 Pro 的流式路径重算旧 codes，并 crossfade 保留的声音尾巴。

### 图上是什么

- MiniCPM-o 对照行写明 `full duplex = 边说边听`，并说明模型决定何时听或说，回指 Learning SGLang 第 21 章第 1 步。手机把定义放在卡片上方，MiniCPM-o 卡片写出模型决策句；Qwen 的适用范围保留在第一条脚注。
- 三张卡都从 `B=0`、空保留字段和 `WAIT` 开始。两个合格工作项随后加入各自的 batch，变成 `2 joined · B=2`。下一相让同一行变成 `1 call · 2 outputs`。它们分别是两个 Qwen 就绪窗口、两个 MiniCPM-o session chunk 和两个已完成的 Fish 请求。Fish 从第 0 相起把 batch 标为 `offline`，从第 3 相起把保留输入标为 `stream`，所以这张卡对照两条路径，不是让同一请求先后走过两条路径。
- Qwen 和 MiniCPM-o 把保留字段标为 `EXECUTION STATE`（执行状态）。它从 `empty` 变成 `write → saved` 和 `read → next`，用途是 `skips recomputation`（省去重算）。Fish 改标 `RETAINED INPUTS`（保留的输入）：decoder 重算旧 code frames，`crossfade` 让旧声音尾巴淡出、新声音淡入。这些保留的输入平滑接缝，但不能省去这部分解码工作。手机把两个标签缩写为 `STATE` 和 `INPUTS`，每条紧凑记录仍保留同样的 batch、保留内容、用途和 graph 记录。
- 每个 GRAPH 字段都从 `WAIT` 开始。Qwen 的精确 Code2Wav 形状和 MiniCPM-o 已接入的 chunk 循环变成 `REPLAY`。Fish 变成 `EAGER`，因为生产 factory 没有接入测试里的 vocoder graph。Fish 的 `离线：已完成的请求` batch 属于非流式路径；末相总结单独说明流式一次解码一个请求。
- 蓝框执行调用或 graph，橙框保存留给下个窗口的内容。最后一相把动画状态替换为下面三项实现元组，并分开两种用途：执行状态省去重算，保留的输入平滑窗口接缝。

### 公式与符号

$$V_m=(b_m,k_m,g_m)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $m$ | 被对照的模型 | 三张卡片 |
| $b_m$ | 指定路径上能进入一个 batch 的工作 | 各路径调度器 |
| $k_m$ | 指定路径留给下个窗口的内容及用途 | 各路径 runtime |
| $g_m$ | 生产路径接入的 graph 边界 | 各路径 factory 和 runner |
| $V_m$ | 一个模型各指定路径上的 batch、保留内容和 graph 选择 | 从卡片读取 |

### 代入图上的数

本步不新增 benchmark 耗时。三张卡片给出这些元组：

$$\begin{aligned}V_{\mathrm{Qwen}}=(&\text{就绪窗口},\\&\text{codec slots},\\&\text{精确 Code2Wav 形状})\end{aligned}$$

$$\begin{aligned}V_{\mathrm{MiniCPM}}=(&\text{session chunks},\\&\text{已存工作},\\&\text{chunk 循环})\end{aligned}$$

$$\begin{aligned}V_{\mathrm{Fish}}=(&\text{离线已完成请求},\\&\text{旧 code frames + 声音尾巴},\\&\text{未接入 graph})\end{aligned}$$

Fish 元组对照的是两条分开的路径：batch 分量属于离线、非流式请求，保留输入分量属于流式路径，不是一条请求时间线。

对 Qwen 和 MiniCPM-o，$k_m$ 是执行状态，消费者用它省去重算。对 Fish 流式路径，$k_m$ 是保留的输入：decoder 重算旧 code frames，`crossfade` 让旧声音尾巴淡出、新声音淡入。这些输入平滑接缝，不能省去 decoder 的工作。

### 本次深入讲解不展开

Fish 非流式路径把较短 rows 补到最长 codes 长度，再分别裁切输出。默认最多收集 8 个请求，等待 2 ms。这些默认值不适用于逐请求的流式 chunks。舞台组成两个已完成请求，但没有重画补位、裁切或这些默认值。

Fish 用 `crossfade` 把保留的声音尾巴混入下个窗口。舞台标出 `重算 + crossfade` 和淡出、淡入方向，但没有画出逐个采样点的混合过程。MiniCPM-o 把缓存组件叫作 Flow 和 HiFT；它们的内部布局和合成链路的其他部分不在本章展开。MiniCPM-o 离线调度器也不在这次全双工对照里。

### 接下来

Fish 的 vocoder 每个音频帧收到十行 codebook。最后一步跟着这份输入，引出下一章的问题：哪些生成循环写出这些行？

来源：<code>models/minicpm_o/components/<wbr>tts_runtime.py:47-76,92-121,240-260</code>；<code>models/minicpm_o/components/<wbr>token2wav/<wbr>flow.py:408-448,737-800</code>；<code>models/fishaudio_s2_pro/<wbr>streaming_vocoder.py:43-66</code>；`scheduling/audio_vocoder.py:80-114,116-224`；`scheduling/audio_stream.py:187-239,242-333`；<code>models/fishaudio_s2_pro/<wbr>stages.py:522-552</code>。

## 第 9 步 · 回答播放问题，再跟随 Fish 的输入

**一句话。** 本章引用的公开耗时不报告 chunk 停顿；Fish S2 Pro 的 vocoder 每个音频帧读取十个 codebook 条目，下一章追溯它们的生产者。

### 图上是什么

- 第 1 步的播放轴再次出现，第 1 段已经填满，第 2 段标着「准时了吗？」。红线仍是 800 ms 的 deadline。第 5 步的窗口 GPU 耗时和第 7 步的整个请求 QPS，都不能说明下一段是否在红线前就绪。这些公开结果没有报告 chunk 停顿，所以图上写「未报告」，不推断播放流畅。
- `codebook` 是构造声音的选项表。对于一个音频帧，Fish 的十个 codebook 各贡献一个选中的条目，组成 vocoder 输入。
- 桌面上，十行都从「等待」开始。第 1–5 行先变成 `e1 ready · ?` 到 `e5 ready · ?`，第 6–10 行随后变化。手机把同样的记录排成两行五列，从 `··` 变成 `eᵢ?`。每个 `eᵢ` 是一个选中的条目，橙色 `?` 表示生产者仍未知，因为本章还没有展示生成循环。
- 计数从 0 个就绪变成 5 个就绪，再变成 10 个输入。十行都到达后，vocoder 从「等待」变成「10 条入」，再变成「1 帧出」。桌面上的输出计数从 0 个音频帧变成 1 个，不是 10 个。手机把同样的变化合进 vocoder 条，最后显示「1 音频帧」。
- Fish 部分是构造的单帧视图，不填写自己的播放时长，也不声称每个 codebook 有同样多的候选条目。800 ms 播放轴复用第 1 步的 Qwen 示例，不是 Fish 的耗时测量。

### 公式与符号

$$E=k\times1$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $k$ | 每个音频帧使用的 codebook 数 | Fish S2 Pro `num_codebooks`，10 |
| $1$ | 这个帧从每个 codebook 选一个条目 | code tensor 布局 |
| $E$ | 这个帧送入 vocoder 的条目数 | 本步计算，10 |

### 代入图上的数

$$E=10\times1=10\ \text{个条目}$$

播放回顾保留第 1 步的 $10\times80=800$ ms 段长和红色 deadline。这里没有新增耗时结果：引用的公开测量没有报告 chunk 停顿。

`S2ProVocoderScheduler` 把 codebook 第 1–10 行送入 vocoder。生成循环和它们之前的另一行留给第 11 章。调用次数和 cache 布局故意不在这里展开，所以本步停在十个看得见的 vocoder 输入。

### 接下来

第 11 章 `11-fish-s2-pro` 打开十个问号背后的 Dual-AR 生成路径，再跟着生成的 codes 进入流式 vocoder。

来源：<code>models/fishaudio_s2_pro/<wbr>streaming_vocoder.py:102-106</code>；<code>models/fishaudio_s2_pro/<wbr>payload_types.py:35-50</code>；第 1 步的播放轴；公开 PR #2909 和 #1101 的测量边界。
