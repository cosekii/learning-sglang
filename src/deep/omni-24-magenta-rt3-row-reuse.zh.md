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

## 第 2 步 · 获取时只重置指定字段

> **一句话：** B 获取第 4 行，得到新的 codec、模型输入、主机记录和控制值；A 的 K/V 窗口格和旧输出值仍然实存。

### 图上是什么

- **获取**是拿走一个空闲数据行。**重置**是把 A 的输入换成 B 需要的值。`B.raw` 已经有三个清零的输出帧：`generate_batch` 在 `open_row` 前分配好。B 随后拿到第 4 行，`B.raw` 不变。这些是输出空间，不是已生成的回答。
- **codec** 把声音变成 codes，再变回声音；**codes** 是表示声音的数。获取时，codec 暂存的声音工作缓冲从 A 变成 `0`。两个 first 标记都变成 `1`，让 codec 从头开始。这里的 `0` 是数值零，不是占位符。
- 模型输入卡把 `frame_index` 从 5 改成 0，把 `previous_tokens` 改成 0。`audio_codes` 和 `forced_codes` 变成 `-1`。这里的 `-1 = MASKED_TOKEN`，表示还没有提供 code，不是后面要讲的 attention `valid=0`。
- 新的 B 主机记录从 `received 0`、`generated 0` 开始。`configure` 写入 B 的控制值。这是新记录和被覆盖的设置，不是原样沿用 A 的旧记录。
- 橙色保留卡仍有 A0–A4 的 K/V 窗口格、A4 的输出 codes，以及用来选择 codes 的分数。这些分数是模型的 `last_logits`。图上对比选择性重置和物理保留，没有说所有旧值都已擦除。
- 收尾追问 A4 的旧 codes 会不会漏进 B 的第一次调用。

### 公式 · 图上可见的重置值

$$F_B=0,\qquad T_B=0,\qquad A_B=-1,\qquad C_B=-1$$

$$Z_{\mathrm{codec}}=0,\qquad I_{\mathrm{encode}}=I_{\mathrm{decode}}=1$$

| 符号 | 含义 | 图上数值 | 来源 |
|---|---|---:|---|
| $F_B$ | B 的模型 `frame_index` | 0 | `reset_streams()` |
| $T_B$ | B 的 `previous_tokens` 起始 token | 0 | `reset_streams()` |
| $A_B$ | B 的初始 `audio_codes` | -1 | `MASKED_TOKEN` |
| $C_B$ | B 的初始 `forced_codes` | -1 | `MASKED_TOKEN` |
| $Z_{\mathrm{codec}}$ | 复用的 codec 缓冲区 | 0 | `SpectroStreamSlots.acquire()` |
| $I$ | codec 的 first-step 标记 | 1 | `StreamingState.reset_row()` |

### 代入图上的数

| 字段 | 获取前 | 获取后 |
|---|---|---|
| codec 缓冲区 | A 暂存的声音工作 | 0 |
| codec first 标记 | 旧值 | 1 |
| `frame_index` | 5 | 0 |
| `previous_tokens` | A 的旧 token | 0 |
| `audio_codes`、`forced_codes` | A 的旧值 | -1 |
| B 主机计数 | 没有 B 记录 | received 0、generated 0 |
| 控制值 | A 的值 | B 的值 |
| B.raw 分配 | 获取前已有 3 个清零输出帧 | 获取后不变 |
| A0–A4 K/V 和 A4 输出值 | 实存 | 仍然实存 |

### 图外验算

B 有两帧音乐和一个 flush。`generate_batch` 在调用 `open_row` 前，先分配对应的三个清零 `B.raw` 输出帧。这两种输入没有画在本页。`configure_streams` 还写入 `style_embedding`、`conditioning_embedding_sum`、`temperature`、`top_k`、`distance_alpha` 和 `sampling_seed`；图上把它们概括为 B 的控制值，没有逐字段画出。

### 公开证据与边界

`open_row` 获取槽位，调用 `model.reset_streams()`，创建新的 `StreamRow`，再调用 `configure()`（`engine.py:96-107,114-149`）。`SpectroStreamSlots.acquire()` 把这个槽位的 encode 和 decode 缓冲区清零，并把两个 first 标记设为 1（`components/spectrostream_graph.py:130-139`；`components/spectrostream.py:258-266`）。`reset_streams()` 写入图上这四个模型输入值（`components/depthformer.py:377-383`；`architecture.py:72-81`）。

保留卡里的**输出 codes** 对应 `output_codes`，**用来选择 codes 的分数**对应 `last_logits`。它们和窗口／深度 K/V 的分配都可以物理保留；获取过程不会清空全部旧值（`components/depthformer.py:377-383,540-586`）。如果配置失败，`open_row` 会先关闭部分打开的数据行，再抛出错误（`engine.py:102-106`）。

**本段不展开：** primer 和两种 attention mask。第 3 步解释第一次调用为什么不 decode 旧输出；第 4、5 步解释 mask。本章没有运行 Python 测试、服务器、模型或 GPU。

### 接下来

第 3 步运行 B 的第一次调用，说明它为什么只准备 encoder、跳过模型生成和 codec decode，得到 `B.raw[0]=0`，模型帧号仍为 0。

`sglang-omni@7dd20aa233176d1baf64c6abc44c662968c22efa` 上的出处：`sglang_omni/models/magenta_rt3/engine.py:96-149`；`sglang_omni/models/magenta_rt3/components/spectrostream_graph.py:130-139`；`sglang_omni/models/magenta_rt3/components/spectrostream.py:258-266`；`sglang_omni/models/magenta_rt3/components/depthformer.py:377-441,540-586`；`sglang_omni/models/magenta_rt3/architecture.py:72-81`；`sglang_omni/models/magenta_rt3/offline.py:181-194`。

## 第 3 步 · 第一次调用只准备，不生成

> **一句话：** B 的第一次调用运行 encoder，跳过模型生成和 codec decode，写入 engine 零帧，再把主机 received 改成 1，模型 `frame_index` 仍为 0。

### 图上是什么

- **primer** 是第一次准备调用。B0 是 B 的第一帧音乐输入。一个 B 行和三个保留行组成 `1 + 3 = 4` 个 encode 行。
- encoder 运行，第一次 encode 的输出 codes 是 `0`。encode first 标记从 `1→0`。它和 decode first 标记是两个独立标记。
- 主机 received 仍为 0，所以生成过滤条件 `received > 0` 为假。图上关上两道门：**MODEL SKIPPED** 和 **DECODE SKIPPED**。decode first 标记保持 1。
- `B.raw[0] = 0` 来自 engine 初始化好的输出，不来自 codec decode。A4 的旧 codes 仍然保留，没有任何东西把它们 decode 成 B 的回答。
- 调用结束后，主机 `received` 从 `0→1`，模型 `frame_index` 保持 `0→0`。手机和桌面卡片都保留这两个计数和 decode first 标记。收尾追问下一次调用时 B0 能使用哪个 K/V 格。

### 公式 · 图上可见的 primer 条件

$$R_0=0\quad\Rightarrow\quad R_0>0\ \mathrm{is\ false}$$

$$O_0=0\ \mathrm{(engine\ zero)}$$

$$R_1=1,\qquad F_1=0,\qquad I_{encode}:1\rightarrow0,\qquad I_{decode}=1$$

| 符号 | 含义 | 图上数值 | 来源 |
|---|---|---:|---|
| $R_0$ | 调用前的主机 received | 0 | `StreamRow.frames_received` |
| $O_0$ | `B.raw[0]` | 0 | engine 初始化输出 |
| $R_1$ | 调用后的主机 received | 1 | `engine.step()` 末尾 |
| $F_1$ | 调用后的模型 `frame_index` | 0 | 模型步被跳过 |
| $I_{encode}$ | encode first 标记 | $1→0$ | `encode_step()` |
| $I_{decode}$ | decode first 标记 | 1 | decode 被跳过 |

### 代入图上的数

| 事件 | 图上代入 | 结果 |
|---|---|---|
| encode 组 | $1\ B+3\ reserved$ | 4 行 |
| encoder 第一次调用 | first 标记 $1→0$ | 输出 codes 为 0 |
| 生成过滤 | received $0>0$ 为假 | 模型和 decode 都跳过 |
| engine 输出 | 没有 decode | `B.raw[0]=0` |
| 主机计数 | received $0→1$ | 1 |
| 模型计数 | `frame_index` $0→0$ | 0 |

### 公开证据与边界

`engine.step()` 编码每个提供的行，只在 `frames_received > 0` 时选择生成行；没有行生成时，这组输出保持为零。最后它增加主机 received（`engine.py:159-185,201-232`）。`model.step()` 没有运行，所以模型 `frame_index` 不前进。

`encode_step()` 先保存 `is_first_step`，`encode_embedding_step()` 清掉状态标记，再用保存的标记把返回 codes 遮成零（`components/spectrostream.py:365,368-388`）。decode 有独立的 first 标记，后面的乘数是 `1 - is_first_step`；本次调用没有走到 decode（`components/spectrostream.py:390-425`）。

**本段不展开：** 下一次调用的窗口和深度 attention mask。第 4 步推导窗口 mask，第 5 步跟随深度级别和第一次实际 decode。本章没有运行 Python 测试、服务器、模型或 GPU。

### 接下来 · 本草稿尚未完成

下一步会在 `frame_index=0` 运行 B 的第一个模型帧，先把 B0 写入 K/V 窗口第 0 格，再推导为什么 A1–A4 仍然实存却不可读。本草稿尚未包含这一步。

`sglang-omni@7dd20aa233176d1baf64c6abc44c662968c22efa` 上的出处：`sglang_omni/models/magenta_rt3/engine.py:159-232`；`sglang_omni/models/magenta_rt3/components/spectrostream.py:368-425`；`sglang_omni/models/magenta_rt3/components/frame_graph.py:79-100`。
