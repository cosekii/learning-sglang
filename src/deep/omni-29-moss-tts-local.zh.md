## 第 1 步 · 九个 prompt 行，每行十三项

> **一句话：** 公开 fake processor 把 `hello` 变成九行十三项的数据；最后一行启动声音，并带有 12 个 pad。

### 图上是什么

- **构造请求 R** 使用公开 fake processor。它不是一次真实模型调用，也不是 checkpoint 的真实 prompt 文本。路线定位是 `preprocessing → tts_engine → vocoder → raw PCM`。
- **通道**是行里的一个输入位置。第 0 项放文本或控制 ID，第 1–12 项放声音码 ID。**声音码**是声音选项表里被选中的行号。
- processor 先返回 `input_ids[1,9,13]`，三个维度依次是 batch、prompt 行和通道。图上用 `len("hello") % 7 + 4 = 9` 推导行数，用 `1 + 12 = 13` 推导通道数。
- 动画每次显示三行，直到九行全部出现。r0–r7 保留 fake 文本 ID。r8 的文本／控制格从 `8` 变成 `audio_start=151669`。所有声音格都是 pad `1024`；手机把相同的格子合并标成 `1024 × 12`，数量不变。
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
- 十三条向量按顺序出现：先文本，再分别出现 4、8、12 条 pad 向量。计数到 `13 / 13`。求和得到 `x8[2560] = E_text(151669) + 0 × 12`。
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
- 构造请求 R 在 stop 前选择 23 个 continue 行。结果适配器去掉控制列，得到 `audio_codes[23,12]`。23 是本章构造值，不是 duration 提示或真实采样结果。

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
| 构造 R 输出 | 23 行 × 12 个码 | `audio_codes[23,12]` |
| stop 贡献 | 不追加行 | 0 帧 |

### 源码背景 · 未画出

`max_positions=13` 是容量，不表示一定调用 13 次 local。生产解码调用位置 0–11；位置 0 同时给出二选一决策和 c0。文本与声音通道有各自的采样设置，本步不展开这些参数。local attention cache 在当前帧内覆写；跨帧历史由全局 backbone 保存。

### 接下来

第 4 步让 AR 传输和 vocoder 按不同边界切分同样的 23 帧。

来源：`sglang_omni/models/moss_tts_local/sglang_model.py:399-463,596-637`；`sglang_omni/models/moss_tts_local/local_transformer.py:209-275`；`sglang_omni/models/moss_tts_local/model_runner.py:351-416,444-453,655-726`；`sglang_omni/models/moss_tts_local/request_builders.py:469-490`；`tests/unit_test/moss_tts_local/test_state_pool.py:1168-1186`。固定到 `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`。
