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
