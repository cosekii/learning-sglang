## 第 1 步 · 三个 prompt 重复编码同一段声音

**一句话。** 三个不同的 prompt 共用一段参考音频，分别做三次 encoder 会重复花约 750 ms，然后才开始生成。

### 图上是什么

- `reference encoder` 把示例声音变成模型能读取的 codes。三张卡的 prompt 文本不同，但都写着同一个 `voice.wav`。
- 每条蓝色 encoder 横条表示一次约 250 ms 的编码。每次完成后，框里的 `waiting` 变成 `codes A`、`codes B` 或 `codes C`，三次合计约 750 ms。prompt 文本和到达顺序是为比较构造的。
- 下方地图先用大白话标出四处等待：复用已完成的结果、共享正在做的编码、让 GPU 和 CPU 同时工作、重放录下的 kernels。后面的步骤再给出实现里的名字。
- 蓝色表示 encoder 工作。地图只用中性边框，因为本步还没有省掉任何等待。

### 公式与符号

$$T_{\mathrm{uncached}}=n\times t_{\mathrm{encode}}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $n$ | 共用一段参考音频的请求数 | 本步构造，3 |
| $t_{\mathrm{encode}}$ | 一次 MOSS 参考编码的大致耗时 | 公开 profile，约 250 ms |
| $T_{\mathrm{uncached}}$ | 三次独立编码的总耗时 | 本步计算 |

### 代入图上的数

$$T_{\mathrm{uncached}}=3\times250\ \text{ms}=750\ \text{ms}$$

250 ms 本身就是约数，所以 750 ms 也是约数。这里只算重复的 encoder 工作，不算预处理、AR 生成、vocoder 和通信。

### 接下来

地图第一项要保留已经完成的 encoder 结果。下一步看 later 请求凭什么确认自己能安全复用它。

来源：`Awesome-ML-SYS-Tutorial/sglang/sglang-omni/moss-tts-local-v15-blog-zh.md:54-58`；`sglang_omni/models/moss_tts/reference_encoder.py:110-143`。

## 第 2 步 · 用完整 key 复用已完成的结果

**一句话。** 首次编码按完整输入和 encoder 身份保存 codes，后两个匹配请求读取副本，不再运行 encoder。

### 图上是什么

- `cache` 指能按 key 找到的已存结果。`K` 就是这个完整 key：模型、模型版本、encoder 设置、结果类型、音频内容和 encode choices 都必须匹配。encode choices 是会改变输出 codes 的选项。
- prompt 文本不在参考 encoder 的 key 里。A、B、C 可以有不同 prompt，因为缓存对象只描述共用的参考音频和转换它的 encoder。
- A 是 `miss`：还没有已存结果，所以 encoder 跑一次，A 行随后变成 `cache[K] = codes`。之后 B、C 才作为 `hit` 出现：复制 `cache[K]`，不再做 GPU encode。`stats:` 行随每个请求的完成逐个计数：`misses 1`，然后 `hits 1`，再 `hits 2`。这些是服务自己的计数器，`stats()` 把它们和 `merged`、`entries`、`bytes`、`evictions` 一起报出。
- 蓝色表示 GPU encoder 工作，橙色表示已存 codes 的路径。读取仍有 host 和传输成本；横条只比较 GPU encode 时间，不是整个请求的延迟。
- 每次读取都返回副本。调用方改自己的输出，不会改到另一个调用方看到的缓存 tensor。
- 底部说明 cache 的上限。每个 stage cache 都是 `StageOutputCache`，一条 LRU 列表：读写都把条目移到最新一端，写入超出条数或字节上限时，从最久没用的一端先淘汰。`LRU` 就是最久没用的条目先走。reference encode 服务默认 256 条、64 MB；进程级共享 voice cache（存上传 voice 的 artifacts）默认 512 MB。
- `clear_voice` 从 voice cache 里删掉某个 voice 的全部条目。上传 voice 被替换或删除时服务器会调用它，过期的 voice 不会从 cache 里被继续用。

### 公式与符号

$$T_{\mathrm{cached}}=m\times t_{\mathrm{encode}},\qquad S=T_{\mathrm{uncached}}-T_{\mathrm{cached}}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $m$ | 必须运行 encoder 的 cache miss 数 | 本例，1 |
| $t_{\mathrm{encode}}$ | 一次参考编码的大致耗时 | 第 1 步，250 ms |
| $T_{\mathrm{cached}}$ | 一次 miss、两次 hit 时的 GPU encode 时间 | 本步计算 |
| $T_{\mathrm{uncached}}$ | 三次独立编码的 GPU 时间 | 第 1 步，750 ms |
| $S$ | cache 少做的重复 GPU encode 时间 | 本步计算 |

### 代入图上的数

$$T_{\mathrm{cached}}=1\times250=250\ \text{ms}$$

$$S=750-250=500\ \text{ms}$$

两个 hit 是两次缓存命中，不能再各算一次 250 ms 编码。500 ms 是这个构造序列少做的大致 GPU 工作，不保证端到端也快同样多。

### 接下来

热 cache 只在首次结果完成后有帮助。下一步把三个请求都放在结果完成之前，让它们共享正在进行的编码。

来源：`sglang_omni/scheduling/reference_encoder.py:24-35,84-119,144-168,344-429`；`sglang_omni/scheduling/stage_cache.py:103-187`；`sglang_omni/scheduling/speaker_cache.py:13,25-83`；`sglang_omni/serve/speech_voices.py:300-345`；`sglang_omni/models/moss_tts/reference_encoder.py:74-105`；`tests/unit_test/scheduling/test_reference_encoder.py:85-119,182-193`。

## 第 3 步 · 共享正在进行的一次编码

**一句话。** 三个调用共享一次编码；leader 失败会唤醒 follower，让后来的调用成为新 leader；follower 自己超时则不会取消 leader。

### 图上是什么

- `single-flight` 指相同 key 的调用共享一次尚未完成的编码。`leader` 负责执行。B、C 分两相加入 A 的 future；A 随后写入 `cache[K] = codes`，之后两个 follower 才从等待变成读取各自的副本。
- 三个请求到达时 cache 都为空，没有可命中的已完成结果。成功轮最终计数是 `misses=1`、`merged=2`、`hits=0`。`merged` 数的是加入 leader 的两个 follower。右侧面板的 stats 行随每个调用者的到达逐项变化：A 的 miss，然后 B 的 merge，再 C 的。
- 第一张左图是关闭 batching 后三次独立调用的反事实对照，第一张右图使用 single-flight。两边使用同一个 250 ms 比例。蓝条是 GPU encode 工作，橙条是 follower 等待并随后复制 A 的结果，不是额外 GPU 工作。GPU 工作总量只累加这次成功对照中的蓝条，不代表并发 batch 的实际墙钟延迟。
- 成功总结后，左图开始另一个 leader 失败轮次。A 先失败，此时 `inflight[K]` 仍保存 A，B、C 仍在等待。下一相删除 `inflight[K]`、设置 `failed=1`，B、C 被唤醒。随后每个 follower 通过 `fresh_exception(exc)` 抛出由 A 的失败产生的新错误，不是同一个错误对象。末相里，后来的调用 D 成为新 leader，`inflight[K]=D`。D 是新调用，不是 B 或 C 自动重试或替补。
- 右图随后开始另一个 follower 超时轮次。只有 B 得到 `TimeoutError`，A 继续编码，C 继续等待。此时 `inflight[K]` 仍保存 A。下一相里，A 存好 codes，C 读取副本，B 仍保持超时。B 超时不会取消 A、删除 A 的 in-flight 条目或增加 `failed`。
- 红条表示 leader 失败、被其错误唤醒的 follower，或 B 自己超时，与橙色等待和复制条分开。
- MOSS 自己的 batch encoder 也能在一个 batch 内合并相同标识。本步关闭这条独立路径，只隔离通用 service 的 single-flight 规则。

### 公式与符号

$$W_{\mathrm{single\!-\!flight}}=l\times t_{\mathrm{encode}},\qquad f=n-l$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $l$ | 实际执行编码的 leader 数 | 本例冷 cache，1 |
| $n$ | 完成前到达的相同调用数 | 第 1 步，3 |
| $f$ | 合并到这次编码的 follower 数 | 本步计算，2 |
| $t_{\mathrm{encode}}$ | leader 一次编码的大致耗时 | 第 1 步，250 ms |
| $W_{\mathrm{single\!-\!flight}}$ | single-flight 后的 GPU encode 工作 | 本步计算 |

### 代入图上的数

$$f=3-1=2,\qquad W_{\mathrm{single\!-\!flight}}=1\times250=250\ \text{ms}$$

三次独立调用会做 $3\times250=750$ ms 的 GPU encode 工作。single-flight 不会让两个 follower 提前返回，它们仍要等 leader。它减少重复执行，后来的请求再用第 2 步的已完成 cache。这个公式只覆盖成功的冷 cache 对照，两个失败轮次不显示 GPU 工作总量。

### 接下来

encoder 不再重复同一份工作。AR loop 有另一种等待：CPU 收尾这一步时，GPU 本可以开始下一步。

来源：<code>sglang_omni/scheduling/<wbr>reference_encoder.py:361-413</code>，其中 follower timeout 和 follower 重新抛出新错误在 `:381-390`，leader 失败后的删除、计数和错误设置在 `:404-410`；<code>tests/unit_test/scheduling/<wbr>test_<wbr>reference_encoder.py:<wbr>131-179,210-260,301-327</code>；<code>sglang_omni/models/moss_tts/<wbr>reference_encoder.py:113-143</code>。

## 第 4 步 · 先启动下一步，再收尾上一步

**一句话。** 异步 decode 保留一步在途：调度器先启动第 N 步，再收尾第 N−1 步，此时 GPU 工作可以仍在运行。

### 图上是什么

- `N` 是下一个 decode step，`N−1` 是它前面的一步。`launch` 让 GPU 工作进入队列，发布 resolve 需要的数据并记录完成 event，不等待 GPU。它不表示两个 GPU step 同时执行。
- `resolve` 检查 event，收集每个请求的新 token 或 frame，完成采样并向下游发出输出。在 SGLang 后端，output processor 把每个请求的新 token 包成该请求的 `RequestOutput(request_id, data=token_id, finished, extra)`，发往下游的就是这个对象。event 尚未就绪时，resolve 会同步等待，不再重叠。
- `SYNC` 把一步的 launch、resolve 都做完才启动下一步。`ASYNC` 先画出 `launch(N−1)`，再把 `launch(N)` 和 `resolve N−1` 同时放在两行。event 就绪后，图上生成携带 `token N−1` 的 `RequestOutput` 并发往下游，然后才出现 `resolve N`。两幅图使用相同的蓝色 GPU 块和橙色 CPU 块。
- 第 N 步仍按 GPU stream 顺序使用第 N−1 步的输出。异步 decode 只把 CPU 的结果处理推迟，不颠倒模型依赖。event 告诉 CPU 何时可以安全 resolve 较早的结果。
- 重叠区域只表示一种可行顺序，不是实测时长。图中没有画 D2H 拷贝：MOSS-TTS-Local 从 device 侧快照 resolve，Higgs 则可以使用 pinned host staging buffer。
- 异步 decode 改的是调度顺序，不改模型数学。MOSS-TTS-Local 当前默认关闭它；公开测量只报告跨会话噪声内的表现，不保证加速。

### 公式与符号

$$I_{\mathrm{overlap}}=I_{\mathrm{launch},N}\cap I_{\mathrm{resolve},N-1}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $I_{\mathrm{launch},N}$ | 启动并在 GPU 上运行第 N 步的区间 | 图上构造的顺序 |
| $I_{\mathrm{resolve},N-1}$ | CPU 收尾第 N−1 步的区间 | 图上构造的顺序 |
| $I_{\mathrm{overlap}}$ | 两个区间可以共同存在的时间 | ASYNC 图 |

### 代入图上的数

本步不填毫秒数，只看 `launch(N)` 排在 `resolve(N−1)` 前。调度器先把新启动的 step 存为 pending，再 resolve 上一个 pending step。空 batch、不合格 batch 和低于配置阈值的 batch 会先清空在途 step，再走同步路径。

### 接下来

重叠能藏住部分 CPU 等待，但没有减少 GPU 工作。下一项机制减少提交 audio encoder kernels 的 CPU launch。

来源：`sglang_omni/model_runner/base.py:137-166,502-516,577-605`；`sglang_omni/scheduling/omni_scheduler.py:5125-5197`；<code>sglang_omni/scheduling/<wbr>sglang_backend/output_processor.py:23-68</code>；`sglang_omni/models/moss_tts_local/stages.py:326-346`；`Awesome-ML-SYS-Tutorial/sglang/sglang-omni/moss-tts-local-v15-blog-zh.md:210-216`。

## 第 5 步 · 预热、录制，再发布或清空

**一句话。** audio encoder 每个 bucket 先普通预热三次，再在 capture 下运行第四次；默认录制序列全部成功才发布，遇到可处理的录制失败则清空所有已录条目。

### 图上是什么

- `capture` 是把一次运行录成 CUDA graph，`publish` 是 encoder 安装 `AudioLayerGraphRunner` 和 `GraphedLayerStack`，让后续调用可以选择 graph。Learning SGLang 第 11 章第 6–7 步讲过录制和重放，本页补上两者之间的生命周期。
- 启动检查要求 `enable_layer_cuda_graph = true`、CUDA device 和受支持的 packed attention。packed attention 是这段已 capture 层序列使用的 attention 实现；CUDA 搭配 fp16 或 bf16 时才有这条路径。底层构造函数默认关闭该选项，本章所用的 Qwen 出厂 stage 配置会打开它。不符合条件的 encoder 不建这个 graph runner，保留原层序列。
- `bucket` 是一种已 capture 的输入大小。成功轮里，`WARMUP_ITERATIONS = 3` 对 bucket 128 产生三次普通 `run_layers` 调用，输出都丢弃。`run 4 · CAPTURE` 是在 `torch.cuda.CUDAGraph` 下单独进行的第四次 `run_layers`，不是第四次预热。
- 一个 bucket 录制成功后写入 `graphs[bucket]`，128 的例子先变成 `graphs = {128}`。默认序列继续处理 128、256、512、1024、2048、4096。`capture_all()` 返回且 graph 可用后，encoder 才发布 runner 和 wrapper。最后的 `多次 dispatch → 1 次 graph replay` 发生在发布之后，kernels 和模型数学不变。
- 右图是另一轮构造的失败，不是成功轮发布后的延续。128、256、512 已经写入，1024 在三次预热后于 `capture()` 的 `try` 内抛出异常。`except` 路径返回 `None`；`capture_all()` 收到 `None` 后设置 `disabled_reason`，调用 `graphs.clear()`，不再尝试 2048 和 4096。graph 数从三变成零，此前的条目也删掉。
- 这种可处理的失败会阻止发布。原来的 tower 保持 eager，因为从未安装 `GraphedLayerStack`。这与下一步的请求级 replay 拒绝不同。本页也不声称 `capture()` 的 `try` 外设置错误或实际 replay 异常会变成 eager 重试。

### 公式与符号

$$R=W+1,\qquad G_s=6,\qquad G_f=0,\qquad D_{\mathrm{graph}}=1$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $W$ | 每个 bucket 的普通预热调用数 | `WARMUP_ITERATIONS = 3` |
| $R$ | 成功录制一个 bucket 的 `run_layers` 总调用数 | 三次预热加一次 capture |
| $G_s$ | 默认序列成功后的条目数 | 六个默认 bucket |
| $G_f$ | 构造的可处理失败后的条目数 | `graphs.clear()` |
| $D_{\mathrm{graph}}$ | 匹配层序列 replay 的 graph 提交数 | 已发布的成功图 |

### 代入图上的数

$$R=3+1=4,\qquad 6\times4=24\ \text{次成功启动调用}$$

24 次调用包括 18 次预热和 6 次 capture。这里只数调用，不测耗时。失败轮在 1024 失败时清空此前三个 bucket 条目。`has_graphs` 还要求 `disabled_reason = None`，所以已清空、已禁用的 runner 不能发布。之后的 replay 仍有输入拷贝和 metadata 更新，因此 $D_{\mathrm{graph}}=1$ 不是整个请求的 launch 总数。

### 接下来

发布后，每个请求还要检查进程、device、segment、bucket 和 segment slots。下一步逐项检查，再进行 300-token replay。

来源：Learning SGLang 第 11 章第 6–7 步；`sglang_omni/models/qwen3_omni/`：

- `components/audio_layer_graph.py:22-32,86-120,171-217`
- `components/audio_encoder.py:170-197,200-268`
- `components/packed_attention.py:16-29`
- `config.py:120-131,546-556`

## 第 6 步 · 选择 token bucket，再裁掉 padding

**一句话。** 300 个 token 选择能装下的最小 bucket 512，在独立 attention window 补 212 个位置，重放后只返回前 300 份输出。

### 图上是什么

- `token bucket` 是一种已 capture 的输入大小。六个默认 graph 分别是 128、256、512、1024、2048、4096 token。本例 300 个 token 选择 512-token graph。
- 蓝色位置是 300 个真实 token，灰色位置是 212 个补零位置，橙色是选中的 graph。
- 输入变成 `300 真实 + 212 补零 = 512 个位置`，然后重放。真实和补零位置分开处理，真实输出读不到 padding。
- 返回切片是 `output[:300]`。padding 也参与计算，但不会成为这次请求的输出。
- 舞台只展示两种 eager 回退情况：无匹配 graph，或超过 4096 token。

### 实现边界 · 未画出

- `segment` 是一段连续的 attention window，`segment slot` 是 graph 为这种 window 预留的位置。实现会把真实 hidden states 拷进已 capture 的 buffer，剩余位置补零，再更新分段边界。padding 有自己的 attention window。selector 还检查真实和补零 window 能否装进已 capture 的 slots。
- 实现会在五种情况下拒绝 replay：超过 4096 token、segment 无效、segment slots 不足、device 或进程不匹配、capture 不可用。此页只出现 token 上限和概括的「无匹配 graph」结果；其余规则属于实现背景，不是图上对象。

### 公式与符号

$$b=\min\{b_i\mid b_i\geq n\},\qquad p=b-n$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $n$ | 真实输入 token 数 | 本步构造，300 |
| $b_i$ | 一个已 capture 的 bucket 大小 | `DEFAULT_TOKEN_BUCKETS` |
| $b$ | 能装下的最小 bucket | 本例，512 |
| $p$ | replay 前补零的位置数 | 本步计算，212 |

### 代入图上的数

$$b=\min\{512,1024,2048,4096\}=512$$

$$p=512-300=212$$

这些算式只覆盖图上的 token 大小选择，其余资格检查留在「实现边界 · 未画出」。算式描述形状，不是延迟测量。

### 接下来

四种机制的分工和边界已经讲完。最后一步把它们放回一张地图，再跟着 frames 进入 vocoder。

来源：

- <code>sglang_omni/models/qwen3_omni/<wbr>components/</code>：<code>audio_layer_graph.py:22-23,223-275</code>
- <code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_audio_layer_graph.py:105-154</code>

## 第 7 步 · 跟着 frames 进入 vocoder

**一句话。** 四种机制处理不同等待；AR 产出 frames 后，vocoder 必须把每十帧变成下一段 800 ms 声音，赶在播放器没有声音前完成。

### 图上是什么

- `cache` 在完整 key 匹配时去掉重复的已完成编码。参考音频不同，输入 key 就不同，不会命中。cache 有上限，旧条目也可能在之后的请求到来前先被 LRU 淘汰。
- `single-flight` 在一次编码仍在运行时去掉重复执行，B、C 仍要等 A 完成再读取副本。
- `异步 decode` 可以让 launch N 和 resolve N−1 重叠，改变的是顺序，不是模型工作量。
- `CUDA graph` 对固定 bucket 重放已录层序列，没有合适 graph 就回退 eager。
- 这些机制不保证同时出现在一个模型配置里。第 1–4 步使用 MOSS-TTS 和通用 reference service，第 5–6 步使用 Qwen3-Omni 的 audio encoder。
- `vocoder` 把 codec frames 变成声音。AR 先产生十帧；随后 frames 变成 `sent`，vocoder 从 `waiting` 变成 `decoding`。下一相才把 vocoder 标为 `decoded`，并产出 `800 ms sound · ready`。Learning SGLang 第 20 章第 1–3 步已经给出：十个 Qwen frames 组成一段 800 ms chunk。播放器要在当前 chunk 播完前拿到下一段。
- 蓝色表示 frames 和声音，橙色表示播放期限。最后的问题问 vocoder 怎样赶上期限，本章不声称它已经赶上。

### 公式与符号

$$C=f\times d$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $f$ | 一段声音 chunk 的 codec frame 数 | Learning SGLang 第 20 章，10 |
| $d$ | 一帧代表的声音时长 | 本步推导，80 ms |
| $C$ | vocoder 必须产出的 chunk 时长 | Learning SGLang 第 20 章，800 ms |

### 代入图上的数

$$d=800\ \text{ms}\div10=80\ \text{ms / frame}$$

$$C=10\times80\ \text{ms}=800\ \text{ms}$$

这些是播放时长，不是 vocoder 计算耗时。如果 vocoder 的结果在前一段 800 ms 播完后才到，播放器就会出现第 8 章第 3 步量出的静音空档。

### 接下来

下一章把跨请求 batching、保留的 codec 状态和 vocoder CUDA graph 放到这条播放线上，分别测量，不把效果合成没有依据的加速比。

来源：本章第 1–6 步；Learning SGLang 第 20 章第 1–3 步；`docs/plan-omni.md` 第 10 章。
