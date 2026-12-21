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
