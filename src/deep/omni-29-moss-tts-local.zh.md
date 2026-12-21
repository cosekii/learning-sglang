## 第 1 步 · 九个 prompt 行，每行十三项

> **一句话：** 公开 fake processor 把 `hello` 变成九行十三项的数据；最后一行启动声音，并带有 12 个 pad。

### 图上是什么

- **构造请求 R** 使用公开 fake processor。它不是一次真实模型调用，也不是 checkpoint 的真实 prompt 文本。路线定位是 `preprocessing → tts_engine → vocoder → raw PCM`。
- **通道**是行里的一个输入位置。第 0 项放文本或控制 ID，第 1–12 项放声音码 ID。**声音码**是声音选项表里被选中的行号。**pad** 是空的声音位。
- processor 先返回 `input_ids[1,9,13]`，三个维度依次是 batch、prompt 行和通道。图上用 `len("hello") % 7 + 4 = 9` 推导行数，用 `1 + 12 = 13` 推导通道数。
- 动画每次显示三行，直到九行全部出现。r0–r7 保留 fake 文本 ID。r8 的文本／控制格从 `8` 变成 `audio_start=151669`，末格保留为 `8→151669`。所有声音格都是 pad `1024`。手机把九个紧凑数据行排成两列，并把每行相同的声音格合并标成 `1024 × 12`，数量不变。
- `input_ids[0]` 去掉 batch 维，得到 `prompt_rows[9,13]`。同一个 R 接着进入 `tts_engine`。末问是 13 个 ID 怎样变成一条 backbone 输入。

### 公式

$$T=\left(\operatorname{len}(\text{hello})\bmod 7\right)+4=5+4=9$$

$$C=1+12=13$$

$$[B,T,C]=[1,9,13]\quad\longrightarrow\quad \mathrm{prompt\_rows}[T,C]=\mathrm{prompt\_rows}[9,13]$$

$$N_{\mathrm{cells}}=T\times C=9\times13=117$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $T$ | fake `hello` 的 prompt 行数 | 9 | 公开 fake processor |
| $C$ | 文本／控制与声音通道总数 | 13 | 1 + 12 |
| $B$ | batch 大小 | 1 | 公开 fake processor |
| $N_{\mathrm{cells}}$ | `prompt_rows` 的值总数 | 117 | $9\times13$ |

### 代入图上的数

| 对象 | 算式 | 结果 |
|---|---|---:|
| fake `hello` 行数 | $5\bmod7+4$ | 9 行 |
| 每行通道 | $1+12$ | 13 项 |
| 最后一行 | `[151669, 1024 × 12]` | 声音启动加 12 个 pad |
| 去掉 batch | `input_ids[0]` | `prompt_rows[9,13]` |
| prompt 总格数 | $9\times13$ | 117 格 |

### 源码背景 · 未画出

预处理还生成一份独立的一维 cache key 列表。这些 key 用于前缀复用，不是模型 embedding 代码读取的 13 通道数值。第 9 章讲 cache。真实 checkpoint processor 提供生产 prompt，因此这份 fake fixture 只证明张量合同，不证明真实 prompt 标记或分词结果。

### 接下来

第 2 步在一个 prompt 行里查出 13 份 embedding，并把它们加成一条 2560 维 backbone 输入。

来源：`sglang_omni/models/moss_tts_local/config.py:31-80`；`sglang_omni/models/moss_tts_local/request_builders.py:286-330`；`tests/unit_test/moss_tts_local/test_pipeline.py:1143-1170`。固定到 `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`。

## 第 2 步 · 十三份向量加成一条输入

> **一句话：** 每个 prompt 行把 13 份 embedding 加成 2560 个数，backbone 的最后隐藏行成为 `g_t`。

### 图上是什么

- **embedding** 是一个 ID 查出的 2560 维向量。**backbone** 是读取全部九行输入的 Qwen3 模型。**`g_t`** 是供后续决策使用的最后计算隐藏行。图中只有源码形状，没有展示激活值。
- 第 1 步的 r8 保持为 `[151669,1024×12]`。文本／控制查表得到 `E_text(151669)[2560]`。12 次 pad 查表都选中已经置零的额外声音行，所以每份贡献都是 `0[2560]`。
- 十三个向量标记按顺序出现：先文本，再分别出现 4、8、12 个 pad 标记。桌面画成长条，手机用两行标签格。计数到 `13 / 13`。求和得到 `x8[2560] = E_text(151669) + 0 × 12`。
- 同样的操作形成全部九行输入，得到 `[9,2560]`。backbone 读取这个矩阵，从选中的最后一行给出 `g_t[2560]`。末问是这一条向量怎样产生 13 个决策。

### 公式

$$x_r=\sum_{c=0}^{12}E_c(\mathrm{prompt\_rows}[r,c])\in\mathbb{R}^{2560}$$

$$x_8=E_{\mathrm{text}}(151669)+\sum_{c=0}^{11}0=E_{\mathrm{text}}(151669)$$

$$X=[x_0,\ldots,x_8]\in\mathbb{R}^{9\times2560}$$

$$g_t=\operatorname{Backbone}(X)_{\mathrm{last}}\in\mathbb{R}^{2560}$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $E_c$ | 输入通道 $c$ 的 embedding 表 | 13 张表 | 模型 embedding 模块 |
| $x_r$ | 第 $r$ 行求和后的 backbone 输入 | 2560 个数 | embedding 求和 |
| $X$ | 全部九行 backbone 输入 | `[9,2560]` | 九个 prompt 行 |
| $g_t$ | 选中的最后隐藏行 | 2560 个数 | backbone 输出选择 |

### 代入图上的数

| 对象 | 算式 | 结果 |
|---|---|---:|
| 文本／控制查表 | 一个 ID，151669 | 一条 2560 维向量 |
| pad 查表 | 12 个置零行 | 12 条零向量 |
| 总查表次数 | $1+12$ | 13 次 |
| 求和后的行 | $E_{\mathrm{text}}(151669)+0\times12$ | `x8[2560]` |
| backbone 输入 | 九行 × 2560 个数 | `[9,2560]` |
| 选中的隐藏状态 | 最后一行，r8 | `g_t[2560]` |

### 源码背景 · 未画出

实现会在加载权重后把额外的 pad 行 embedding 置零。真实的非 pad 声音 embedding 通常不是零；本步只使用 prompt 的初始 pad 行。backbone 还携带跨行历史并返回其他位置的隐藏状态，但帧解码器选择最后采样行。这些内部数值和 cache 机制不画。

### 接下来

第 3 步打开帧内循环：`g_t` 驱动一次 continue／stop 选择和 12 次连续的声音码选择。

来源：`docs/cookbook/moss_tts_local.md:7-15`；`sglang_omni/models/moss_tts_local/sglang_model.py:229-271,273-346`；`sglang_omni/models/moss_tts_local/model_runner.py:196-246,302-334`。固定到 `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`。

## 第 3 步 · 一条隐藏向量做出十三次决策

> **一句话：** `g_t` 驱动 12 次 local transformer 调用和 13 次决策；continue 生成这行，stop 在采样后丢弃这行。

### 图上是什么

- **local transformer** 是在一帧内部工作的小读取器。`Lk` 表示第 `k` 次 local 调用，`ck` 表示声音表 `k` 选中的行号。位置 0 还选择 continue 或 stop。因此，一帧有一个二选一决策和 12 个声音码决策。
- 动画从 `g_t[2560]` 开始。L0 产生二选一决策和 c0。随后，每个码的 embedding 推进 local 位置：`E(c0) → L1`，一直到 `E(c10) → L11`。c11 的 embedding 加入反馈和，但后面没有 L12。计数最后是 `12 / 12 local 调用` 和 `13 / 13 决策`。
- continue 行是 `[151656,c0…c11]`。它进入 `output_rows` 和 stream，也把 13 份 embedding 相加成下一次 2560 维 backbone 输入。桌面画出这条反馈边；手机保留简短的 `输出 + 下一次 backbone`。
- stop 对照只改变已经采样的二选一结果。12 个码保持不变，因为实现即使遇到 stop 也会把它们采样出来。临时行使用 `151670`；runner 不追加输出行、不提供下一次 backbone 输入，并结束请求。末相和 reduced-motion 同时保留两种结果。
- 构造请求 R 在 stop 前选择 23 个 continue 行。engine 把它们保存为 `output_rows[23,13]`。另一个结果适配器去掉控制列，得到 `audio_codes[23,12]`；第 5 步的 vocoder 读取的是 engine 行。23 是本章构造值，不是 duration 提示或真实采样结果。

### 公式

$$h_0=L(g_t,0),\qquad d=\operatorname{TextHead}(h_0),\qquad c_0=A_0(h_0)$$

$$h_k=L(E_{k-1}(c_{k-1}),k),\qquad c_k=A_k(h_k),\quad k=1,\ldots,11$$

$$N_{\mathrm{calls}}=12,\qquad N_{\mathrm{decisions}}=1+12=13$$

$$x_{\mathrm{next}}=E_{\mathrm{text}}(151656)+\sum_{k=0}^{11}E_k(c_k)\in\mathbb{R}^{2560}$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $h_k$ | 位置 $k$ 的 local 隐藏状态 | 12 个位置 | local transformer 循环 |
| $d$ | continue／stop 选择 | 先 continue，再对照 stop | 文本二选一 head |
| $c_k$ | 表 $k$ 的构造声音码 | c0…c11 | 12 个声音 head |
| $x_{\mathrm{next}}$ | 下一次 backbone 的反馈输入 | 2560 个数 | 13 份 embedding 求和 |

### 代入图上的数

| 对象 | 算式 | 结果 |
|---|---|---:|
| local 调用 | 位置 0 到 11 | 12 次 |
| 决策 | $1+12$ | 13 次 |
| continue 行 | `[151656,c0…c11]` | 生成并反馈 |
| stop 行 | `[151670,c0…c11]` | 采样后丢弃 |
| 构造 R 的 engine 输出 | 23 行 × 13 项 | `output_rows[23,13]` |
| 独立结果适配器 | 去掉控制列 | `audio_codes[23,12]` |
| stop 贡献 | 不追加行 | 0 帧 |

### 源码背景 · 未画出

`max_positions=13` 是容量，不表示一定调用 13 次 local。生产解码调用位置 0–11；位置 0 同时给出二选一决策和 c0。文本与声音通道有各自的采样设置，本步不展开这些参数。local attention cache 在当前帧内覆写；跨帧历史由全局 backbone 保存。

### 接下来

第 4 步让 AR 传输和 vocoder 按不同边界切分同样的 23 帧。

来源：`sglang_omni/models/moss_tts_local/sglang_model.py:399-463,596-637`；`sglang_omni/models/moss_tts_local/local_transformer.py:209-275`；`sglang_omni/models/moss_tts_local/model_runner.py:351-416,444-453,655-726`；`sglang_omni/models/moss_tts_local/request_builders.py:469-490`；`tests/unit_test/moss_tts_local/test_state_pool.py:1168-1186`。固定到 `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`。

## 第 4 步 · 两种切分器各自独立

> **一句话：** AR 传输和 vocoder 按不同边界切分同样的 23 帧，这些边界不需要对齐。

### 图上是什么

- **chunk** 是一次发送或解码的一组帧。23 个蓝格是 R 的 continue 帧；第 3 步的 stop 不增加格子。各条泳道只数帧，不共用时钟。
- AR 传输立即发出第一帧，随后每五帧发一次，完成时强制发出不足五帧的尾部。已发帧计数按块大小累加：先到 `1`，再到 `6、11、16、21`，最后两帧到 `23`，得到 `[1,5,5,5,5,2]`。
- 独立的公开七帧 fixture 验证同一 AR 规则：先 `1`，再 `5`，最后 `1`，得到 `[1,5,1]`。标签明确写着**不是请求 R**，不会把它当成 23 帧尺上的第二次切分。
- vocoder 的测试设置在五个 pending 帧时先解码，之后阈值为十。各次输出为 `[5,10,8]`。只把 steady 阈值换成生产默认的 25，同样的 23 帧就变成 `[5,18]`。测试设置和生产设置始终分开标记。
- 每组块数之和都等于输入帧数。末相同时保留 AR 和 vocoder 边界，因为它们是两个独立策略，不是每帧必须同时穿过的同一堵墙。

### 公式

$$\operatorname{chunks}(23;1,5)=[1,5,5,5,5,2],\qquad 1+5+5+5+5+2=23$$

$$\operatorname{chunks}(7;1,5)=[1,5,1],\qquad 1+5+1=7$$

$$\operatorname{chunks}(23;5,10)=[5,10,8],\qquad 5+10+8=23$$

$$\operatorname{chunks}(23;5,25)=[5,18],\qquad 5+18=23$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $f_0$ | AR 首次传输块 | 1 帧 | `flush_stream_rows` |
| $f_s$ | AR 后续传输阈值 | 5 帧 | 传输 batch 常量 |
| $v_0$ | vocoder 首次阈值 | 5 帧 | 流式 scheduler |
| $v_s$ | vocoder 后续阈值 | 测试 10；生产 25 | 测试配置和随附默认值 |

### 代入图上的数

| 泳道 | 分块 | 总数 |
|---|---|---:|
| R 的 AR 传输 | `[1,5,5,5,5,2]` | 23 帧 |
| 公开七帧 fixture 的 AR | `[1,5,1]` | 7 帧 |
| R 的 vocoder 测试设置 | `[5,10,8]` | 23 帧 |
| R 的生产 steady 25 | `[5,18]` | 23 帧 |

### 源码背景 · 未画出

AR 传输和 vocoder 缓冲是两条独立代码路径。请求完成时，即使没有 EOS，也会把不完整的 AR 行发出；vocoder 也解码最后的余量。本步不给两条日程添加时间轴、播放期限或生产每帧采样数。slot 获取、合批策略和 slot 不足的回退留给第 31 章。

### 接下来

第 5 步打开一个 vocoder 窗口，看各请求 slot 怎样组成码本优先的 batch，再分别得到立体声波形。

来源：`sglang_omni/models/moss_tts_local/model_runner.py:70-103`；`tests/unit_test/moss_tts_local/test_pipeline.py:1800-1858`；`sglang_omni/models/moss_tts_local/streaming_vocoder.py:61-77,220-256,375-448,549-563`；`tests/unit_test/moss_tts_local/test_streaming_vocoder.py:317-339`。固定到 `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`。

## 第 5 步 · 请求 slot 组成码本优先的 batch

> **一句话：** vocoder 把每个 slot 转置成 `[12,T]`，再把两个 slot 叠成 `[12,B,T]`。

### 图上是什么

- **slot** 是一个请求在一次 vocoder 调用中的位置。`B` 是请求 slot 数，`T` 是每个 slot 的帧数，12 是码本数。**quantizer** 先把声音码变成向量，再交给流式 decoder。蓝色表示 R，橙色表示新构造请求 S。S 只用来显示 batch 轴，不会取代 R。
- 两个请求都使用测试的第一块五帧 **engine `output_rows`**，不是结果适配器的 `audio_codes`。`R_t[c]=t+c`，`S_t[c]=100+t+c`，其中 `t=0…4`、`c=0…11`。它们的第一条 engine 行分别是 `[151656,0,1,…,11]` 和 `[151656,100,101,…,111]`。这些是构造码值，不是模型输出。
- vocoder 去掉这些 engine 行的控制列，每帧留下 12 个码。每个请求的记录从时间优先的 `[5,12]` 行变成码本优先的 `[12,5]`。第一列仍是 `[0,1,…,11]` 和 `[100,101,…,111]`。桌面输入行枚举完整数值；手机输入行和所有 slot 卡简写成 `[0…11]` 和 `[100…111]`，两种视口都保留完整的生成公式。
- 沿 `B` 叠放两份转置后的记录，得到 `[12,2,5]`。同一个 quantizer 和流式 decoder 读取这个 batch。实现按 slot 返回立体声 float32 形状 `[2,S_R]` 和 `[2,S_S]`，其中 `S_R` 和 `S_S` 是两个请求各自的波形采样数。本步不从构造码推导波形值，也不比较 decoder 状态；这些形状是有源码依据的第 6 步输入，不是数值独立性的证明。

### 公式

$$R_t[c]=t+c,\qquad S_t[c]=100+t+c,\qquad 0\le t<5,\quad0\le c<12$$

$$[T,C]=[5,12]\xrightarrow{\mathrm{transpose}}[C,T]=[12,5]$$

$$[12,5]\xrightarrow{\mathrm{stack}\;B=2}[12,2,5]$$

$$\mathrm{decode}([12,2,5])\longrightarrow\begin{cases}R:\mathrm{float32}[2,S_R]\\S:\mathrm{float32}[2,S_S]\end{cases}$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $B$ | 本次调用的请求 slot 数 | 2 | 构造的 R 和 S |
| $T$ | 每个 slot 的帧数 | 5 | 测试的第一块 vocoder |
| $C$ | 声音码本数 | 12 | MOSS RVQ 深度 |
| $S_R,S_S$ | 波形采样数 | 符号 | 有意不推导 |

### 代入图上的数

| 对象 | 算式 | 结果 |
|---|---|---:|
| R 的第一帧 | $0+c$ | `[0,1,…,11]` |
| S 的第一帧 | $100+0+c$ | `[100,101,…,111]` |
| 每个 slot | 五行 × 12 个码 | `[5,12] → [12,5]` |
| batch 输入 | 沿 `B` 叠两个 slot | `[12,2,5]` |
| R 输出 | 两通道，符号长度 | 立体声 float32 `[2,S_R]` |
| S 输出 | 两通道，符号长度 | 立体声 float32 `[2,S_S]` |

### 源码背景 · 未画出

流式路径沿时间维叠放每个 slot 的行，并检查 `T` 相同。非流式路径也可以先 padding 到共同的 `T_max`，再把 `[B,T_max,12]` 置换为 `[12,B,T_max]`；本步不把这条独立路径画成所有流式块的必经路线。quantizer 先合并选中的码向量，再交给流式 decoder。第 10 章讲合批策略、状态保留优化、CUDA Graph、abort 清理和性能。

### 接下来

第 6 步取 R 的一个四采样构造片段，跟随服务层把它转换成单声道 int16 raw PCM 字节。

来源：`sglang_omni/models/moss_tts_local/streaming_vocoder.py:220-256,416-435`；`sglang_omni/models/moss_tts/codec_session.py:168-308`；`sglang_omni/models/moss_tts/audio_tokenizer.py:1385-1417,2338-2376`；`sglang_omni/models/moss_tts_local/stages.py:365-425`。固定到 `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`。

## 第 6 步 · 立体声浮点数变成 raw PCM 字节

> **一句话：** 服务层把立体声平均成单声道，再把缩放后的采样截断为 int16，给四个构造采样写出八个小端字节。

### 图上是什么

- 这是 **R 的四采样构造片段**，不是生产采样数。raw 响应使用 `response_format=pcm`、48 kHz、单声道，没有 WAV 头。`select_audio_delta` 负责通道平均，`encode_pcm` 负责整数转换。
- 左声道是 `[0.5,0.5,0.5,0.25]`，右声道是 `[0.5,0.5,0.5,0.75]`。每对左右值独立取平均，得到四个 0.5 的单声道值。最后一对证明这是 downmix：`(0.25+0.75)÷2=0.5`；只留左声道或右声道会得到 0.25 或 0.75。
- 有符号 int16 的最大正值是 **32,767**，所以 `encode_pcm` 裁剪到 `[-1,1]` 后乘这个值。每个结果是 `0.5 × 32767 = 16383.5`。转成有符号 int16 时向零截断，得到 16,383，而不是四舍五入后的 16,384。
- `16383 = 0x3fff = 63×256+255`。高字节是 `63=0x3f`，低字节是 `255=0xff`。在这条 PCM16LE 路径上，低字节 `ff` 在高字节 `3f` 前。四个采样得到四份 `ff 3f`，图上写成 `ff 3f × 4`，恰好八个 raw 字节。
- 末相保留全章链条：prompt 行、embedding 求和与 `g_t`、local 决策与 stop、独立分块、vocoder 合批与立体声输出，最后把八个 PCM 字节交给客户端。收尾问什么决定 R 的帧数。

### 公式

$$m_i=\frac{L_i+R_i}{2}=0.5,\qquad i=0,1,2,3$$

$$q_i=\operatorname{trunc}\left(\operatorname{clip}(m_i,-1,1)\times32767\right)=\operatorname{trunc}(16383.5)=16383=0x3fff$$

$$\mathrm{PCM16LE}(q_i)=[q_i\bmod256,\left\lfloor q_i\div256\right\rfloor]=[\mathrm{ff},\mathrm{3f}]$$

$$N_{\mathrm{bytes}}=4\times2=8$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $L_i,R_i$ | 左右浮点采样 | 前三对都是 0.5；最后一对是 0.25 和 0.75 | 构造片段 |
| $m_i$ | 单声道浮点采样 | 0.5 | 通道均值 |
| 32,767 | 有符号 int16 的最大正值 | 缩放因子 | `encode_pcm` |
| $q_i$ | 有符号 int16 采样 | 16,383 | 缩放后截断 |
| $N_{\mathrm{bytes}}$ | raw PCM 字节数 | 8 | 四个采样 × 两字节 |

### 代入图上的数

| 变换 | 算式 | 结果 |
|---|---|---:|
| 立体声输入 | 两行 × 四个值 | float32 `[2,4]` |
| 最后一对通道均值 | $(0.25+0.75)\div2$ | 0.5，不是 0.25 或 0.75 |
| 缩放 | $0.5\times32767$ | 16,383.5 |
| 截断 | $\operatorname{trunc}(16383.5)$ | 16,383 |
| 序列化 | 低字节 `ff`，再高字节 `3f` | `ff 3f` |
| 响应 | $4\times2$ 字节 | 8 个 raw PCM 字节 |

### 源码背景 · 未画出

codec 和内部 relay 可以保留立体声；cookbook 记录的 raw 流式响应则 downmix 成单声道。非流式输出可以使用其他容器和路径。底层 NumPy 序列化使用本机字节序；本章的字节序列只限定于 cookbook 的 `s16le` PCM 合同，不声称通用的本机字节序规则。本章不重采样、不写 WAV、不播放，也不测延迟。

### 接下来

第 30 章沿帧数问题进入 `token_count` 和 `max_new_tokens`：duration 只提示生成，硬上限负责限制，二者都不保证精确音频时长。

来源：`docs/cookbook/moss_tts_local.md:168-186`；`sglang_omni/client/audio.py:371-413`；`sglang_omni/serve/speech_streaming.py:31-53,56-138`；`sglang_omni/serve/openai_api.py:2356-2421`。固定到 `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`。
