## 第 1 步 · 关闭释放数据行，不清掉格子

> **一句话：** A 的六次调用填满五个 K/V 窗口格；`finally` 删除 A 的主机记录并释放第 4 行，旧 K/V 格仍然保留。

### 图上是什么

- **数据行**是一个请求可复用的工作区。这个构造的 engine 有一个请求行和四个保留行，共五个状态行。A 使用第 4 行。保留行用来补足固定计算组，不产生额外请求输出。
- A 的六次调用分成一次 primer（第一次准备调用）和五次模型帧。A 的**主机记录**是 engine 记下「A 正在用第 4 行」的便签。图上计数最后是 `received=6`、`generated=5`。
- **K/V** 是 attention 要重读的数。At 标记从 A 的第 t 帧算出的 K/V。构造窗口有 `4 个历史帧 + 1 个当前帧 = 5 格`，装着 A0 到 A4。真实模型有 `50 个历史帧 + 1 个当前帧 = 51 格`。
- 动画执行 `finally → close_row(4)`。主机卡片保留虚线框，文字变成「主机记录已删除」。第 4 行自己的标签从 `A · row 4` 变成 `row 4 · free`，底色变成中性色。**空闲列表**装着其他请求可以取用的行。主机记录被删除了；图上不把这叫重置。
- 五个实存 K/V 窗口格仍然保留。橙色色块和格子标出它们由 A 产生。这五格代表每个窗口缓存里的位置，不是说整个模型只有五个缓存。图上没有说 B 能读这些旧值。
- `A.raw` 是属于 A 请求的输出张量，有六帧，与 engine 数据行分开。数据行关闭后，`A.raw[1:]` 丢掉 primer，留下五帧，再做对齐。收尾追问 B 拿到第 4 行后会发生什么。

### 公式 · 这个构造例

$$R=M+P=1+4=5$$

$$C_A=P_A+G_A=1+5=6$$

$$G_A=C_A-P_A=6-1=5$$

$$W=H+1=4+1=5$$

| 符号 | 含义 | 图上数值 | 来源 |
|---|---|---:|---|
| $M$ | 同时存在的请求行上限 | 1 | 构造例 |
| $P$ | 固定计算组的保留行 | 4 | `STEP_ROWS` |
| $R$ | 分配的状态行 | 5 | $M+P$ |
| $P_A$ | A 的 primer 调用 | 1 | 图上的准备卡 |
| $C_A$ | A 的 engine 调用 | 6 | $P_A+G_A$ |
| $G_A$ | primer 后的模型帧 | 5 | $C_A-P_A$ |
| $H$ | 小窗口的历史 attention 帧 | 4 | 按公开小配置构造 |
| $W$ | 小例的 K/V 窗口格 | 5 | $H+1$ |

### 代入图上的数

| 数量 | 代入 | 结果 |
|---|---|---:|
| 状态行 | $1+4$ | 5 |
| A 的行号 | 第 0–4 行的最后一个 | 4 |
| engine 调用 | 1 次 primer + 5 次模型帧 | 6 |
| 模型帧 | $6-1$ 次 primer | 5 |
| 小例 K/V 格 | $4+1$ | 5 |
| A 的切片输出 | $6-1$ | 对齐前 5 帧 |

### 图外验算

A 在源码输入层有 $N_A=5$ 帧音乐和 $F=1$ 次 flush，所以 $C_A=N_A+F=5+1=6$。这两种输入没有画在本页。图上从它们产生的可见分解开始：一次 primer 和五次模型帧。

### 公开证据与边界

`generate_batch` 分配各请求自己的输出张量，运行共享循环，再在 `finally` 中关闭每个已打开的数据行。清理后才执行 `output[1:]` 和各请求的对齐（`offline.py:172-217`）。`close_row` 删除主机记录并释放 codec 槽位（`engine.py:109-111`；`components/spectrostream_graph.py:141-142`），不会调用 `model.reset_streams()`。图上的 `received` 和 `generated` 分别对应源码的 `frames_received` 和 `frames_generated`（`engine.py:46-53,180-231`）。行分配与后进先出的释放顺序让 A 使用第 4 行（`config.py:28-35`；`engine.py:39-40,66-85`；`components/spectrostream_graph.py:72-85,129-142`）。

**源码背景 · 未画出：** A 的 codec 缓冲区、`output_codes` 和 `last_logits` 在关闭后也仍然保留。重置 codec 和部分模型输入字段的是下一次获取，不是关闭（`engine.py:96-107`；`components/spectrostream_graph.py:130-139`；`components/depthformer.py:46-77,295-350,377-384,574-594`）。第 2 步会画出这个区别。

公开小测试配置使用四个历史帧，得到五个窗口格；真实配置使用 50 个历史帧，得到 51 格（`tests/unit_test/magenta_rt3/conftest.py:12-25`；`architecture.py:63-64`）。A 的轨迹是构造示例，不是公开 `test_a_reopened_stream_repeats_exactly` 的运行轨迹。

**本段不展开：** B 获取数据行时的重置和两种 attention mask。第 2–5 步会在同一数据行上讲这些机制。本章没有运行 Python 测试、服务器、模型或 GPU。

### 接下来

第 2 步让 B 获取第 4 行，分开获取时重置或覆盖的字段，以及仍然实存的 A 旧值。

`sglang-omni@7dd20aa233176d1baf64c6abc44c662968c22efa` 上的出处：`sglang_omni/models/magenta_rt3/config.py:28-35`；`sglang_omni/models/magenta_rt3/offline.py:85-155,172-217`；`sglang_omni/models/magenta_rt3/engine.py:39-40,46-53,66-111,159-231`；`sglang_omni/models/magenta_rt3/components/spectrostream_graph.py:72-85,129-142`；`sglang_omni/models/magenta_rt3/components/depthformer.py:46-77,295-350,377-384,574-594`；`sglang_omni/models/magenta_rt3/architecture.py:63-64`；`tests/unit_test/magenta_rt3/conftest.py:12-25`。
