## 第 1 步 · 关闭释放数据行，不清掉格子

> **一句话：** A 的六次调用填满五个 K/V 窗口格；`finally` 删除 A 的主机记录并释放第 4 行，旧 K/V 格仍然保留。

### 图上是什么

- 第 23 章第 4 步已经把 L 的 WAV 交给调用方。本步换用**新的构造例 A**，它不是 L，也不会把那份 WAV 当成数据行状态。A 有五个模型帧，便于在下面的五格窗口里展示复用规则。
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
- 调用结束后，主机 `received` 从 `0→1`，模型 `frame_index` 保持 `0→0`。手机和桌面卡片都保留这两个计数和 decode first 标记。codec 的 encode 输出比音频输入晚一帧，所以下一次调用把 B0 的 codes 交给模型。收尾追问这些 codes 能写入哪个 K/V 格。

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

### 接下来

第 4 步在 `frame_index=0` 运行 B 的第一个模型帧。encode 延迟一帧后提供 B0 的 codes，先把 B0 写入 K/V 窗口第 0 格，再推导为什么 A1–A4 仍然实存却不可读。

`sglang-omni@7dd20aa233176d1baf64c6abc44c662968c22efa` 上的出处：`sglang_omni/models/magenta_rt3/engine.py:159-232`；`sglang_omni/models/magenta_rt3/components/spectrostream.py:368-425`；`sglang_omni/models/magenta_rt3/components/frame_graph.py:79-100`。

## 第 4 步 · 先写第 0 格，再遮住旧格

> **一句话：** 模型第 0 帧先把 B0 写入 K/V 窗口第 0 格，再做 attention；距离规则只让第 0 格有效，所以 A1–A4 仍实存却不可读。

### 图上是什么

- **B0 格**装着从 B 的第一帧音乐算出的 K/V。模型从 `frame_index=0` 开始，所以写入格是 `0 mod 5 = 0`。
- **mask** 在 `valid=0` 时禁止读取；实存和可读是两行。橙色格来自 A，蓝色格来自 B，斜线表示 `valid=0`。
- 距离行计算 `distance=(0−slot) mod 5`，得到 `[0,4,3,2,1]`。第 1 格演示回绕：`0−1` 回绕成 4。
- 随后 B0 在 attention **之前**覆盖实存第 0 格的 A0。实存变成 `[B0,A1,A2,A3,A4]`。A0 被覆盖，A1–A4 没有清零。
- 有效行变成 `[1,0,0,0,0]`，因为只有 `distance ≤ frame_index` 时 `valid=1`，而 `frame_index=0`。可读行因此是 `[B0,—,—,—,—]`。A1–A4 仍物理保留并带斜线，本次 attention 不能读取。
- 末相保留距离 `[0,4,3,2,1]`、实存 `[B0,A1,A2,A3,A4]`、有效位 `[1,0,0,0,0]` 和可读行 `[B0,—,—,—,—]`。B0 在 attention 前写入；距离和有效行由 `frame_index` 决定，不是由这次写入产生。收尾追问 12 个 code 级别怎样替换 A 的旧输出 codes 和分数。

### 公式 · 五格窗口的第 0 帧

$$w=f\bmod W=0\bmod5=0$$

$$d_s=(f-s)\bmod W=(0-s)\bmod5$$

$$v_s=\mathbf{1}[d_s\le f]=\mathbf{1}[d_s\le0]$$

| 格 $s$ | $d_s$ | $v_s$ | 写入后的实存 | 可读 |
|---|---:|---:|---|---|
| 0 | 0 | 1 | B0 | B0 |
| 1 | 4 | 0 | A1 | — |
| 2 | 3 | 0 | A2 | — |
| 3 | 2 | 0 | A3 | — |
| 4 | 1 | 0 | A4 | — |

| 符号 | 含义 | 图上数值 | 来源 |
|---|---|---:|---|
| $f$ | 当前模型帧号 | 0 | `reset_streams()` |
| $W$ | 构造窗口大小 | 5 | $4\ past+1\ current$ |
| $w$ | 当前 K/V 写入格 | 0 | $f\bmod W$ |
| $d_s$ | 第 $s$ 格的模距离 | 0、4、3、2、1 | $(f-s)\bmod W$ |
| $v_s$ | attention 是否能读第 $s$ 格 | 1、0、0、0、0 | $d_s\le f$ |

### 代入图上的数

| 操作 | 代入 | 结果 |
|---|---|---|
| 写入格 | $0\bmod5$ | 0 |
| 距离 | $(0-[0,1,2,3,4])\bmod5$ | [0,4,3,2,1] |
| 有效位 | $d_s\le0$ | [1,0,0,0,0] |
| 实存 | B0 替换 A0 | [B0,A1,A2,A3,A4] |
| 可读 | 只保留 $v_s=1$ | [B0,—,—,—,—] |

### 公开证据与边界

`depthformer.py` 从 `frame_index` 推导 `write_slots`、`slot_distances` 和 `key_valid`；有效规则是 `slot_distances <= frame_index`（`components/depthformer.py:443-455`）。`TransformerLayer` 先把当前 K/V 写入环，再调用 `attend`；后者把无效格的 logits 改成 `-inf`（`components/transformer.py:81-112,198-220`）。

**源码背景 · 没有画成一个共享缓存：** 这套格子规则用于 encoder self-attention、temporal self-attention 和 temporal cross-attention 的 K/V 窗口。台上画一个代表环来解释共同算术，不是说所有层或 attention 类型共用一个张量（`components/depthformer.py:475-535`；`architecture.py:63-64`）。

**本段不展开：** 单独的下三角深度 codebook mask。第 5 步用 12 个输出 codebook 级别介绍它；这些是 code 级别，不是 12 个 transformer 层。本章没有运行 Python 测试、服务器、模型或 GPU。

### 接下来

第 5 步跟随 12 个输出 codebook 级别。每级先覆盖自己的深度 K/V 格，再读取有效前缀，然后替换分数行和输出 code。

`sglang-omni@7dd20aa233176d1baf64c6abc44c662968c22efa` 上的出处：`sglang_omni/models/magenta_rt3/components/depthformer.py:443-455,475-535`；`sglang_omni/models/magenta_rt3/components/transformer.py:81-112,198-220`；`sglang_omni/models/magenta_rt3/architecture.py:63-64`。

## 第 5 步 · 按顺序替换每个深度级

> **一句话：** 12 个 code 级别各自先写深度 K/V 格，再做 attention；每级只读本帧的有效前缀，然后替换自己的分数行和输出 code。

### 图上是什么

- **深度级别**是 12 个 code 位置，不是 transformer 层。台上这一行代表一个深度层的缓存。每个深度层都在自己的缓存里用这套规则，并不是所有层共用这一行。
- 橙色格属于 A，蓝色格属于 B。在深度 K/V 行，第 $\ell$ 级先写第 $\ell$ 格，再做 attention。这一级的有效行到 $\ell$ 为止是 1，后面是 0，所以 attention 只读 $0\ldots\ell$ 级。
- 下一相写入 $L_\ell$，也就是用来选择 code 的新 `last_logits` 分数行。随后选出 $c_\ell$，写入 `output_codes[ℓ]=cℓ`。
- 第 1 级给出一组构造数值：深度 K/V 从 `9→4`，分数行从 `[0.2,0.1]→[2.0,1.0]`，输出 code 从 `7→0`。这些赋值演示替换过程，不是模型输出。
- 末相保留第 1 级的有效行 `[1,1,0,0,0,0,0,0,0,0,0,0]`、完整顺序「写 K/V → 读有效前缀 → 写分数 → 选 code」和全部 12 个 B code。本步停在第 11 级后，没有画出 decode。

### 公式 · 一个深度级

$$\mathrm{write\_slot}_\ell=\ell,\qquad v_{\ell,s}=\mathbf{1}[s\le\ell]$$

$$\mathrm{last\_logits}[\ell]=L_\ell\quad\longrightarrow\quad \mathrm{output\_codes}[\ell]=c_\ell$$

| 符号 | 含义 | 图上数值 | 来源 |
|---|---|---:|---|
| $\ell$ | 当前输出 code 级别 | 0 到 11 | `output_codebooks=12` |
| $s$ | 被检查的深度 K/V 格 | 0 到 11 | 同样 12 格 |
| $v_{\ell,s}$ | 第 $\ell$ 级能否读第 $s$ 格 | $s\le\ell$ 时为 1，否则为 0 | `depth_slot_valid[level]` |
| $c_\ell$ | B 在第 $\ell$ 级的输出 code | c0 到 c11；构造值 c1=0 | 深度循环 |
| $L_\ell$ | 用来选择 $c_\ell$ 的 B 分数行 | L0 到 L11；构造值 L1=[2.0,1.0] | `last_logits[:, level]` |

### 代入图上的数

| 级别 $\ell$ | 有效格 | 写入后的实存深度 K/V | 分数行和输出 code |
|---|---|---|---|
| 0 | 只有 0 | 第 0 格是 B，第 1–11 格仍是 A | L0 和 c0 替换 A |
| 1 | 0 和 1 | 构造值 9→4，第 2–11 格仍是 A | [0.2,0.1]→[2.0,1.0]，随后 code 7→0 |
| 11 | 0 到 11 | 每格都是 B | L11 和 c11 完成替换 |

第 1 级的构造赋值在同一行给出输入、操作和输出，不表示模型产生了这些数。

### 公开证据与边界

`depth_slot_valid` 由 `.tril()` 构造（`components/depthformer.py:239-246`）。深度循环设置 `depth_write_slots=level` 并使用这个 mask（`components/depthformer.py:540-554`）。`TransformerLayer` 先写当前 K/V，再调用 `attend`，后者遮住无效 logits（`components/transformer.py:198-220`）。随后循环给 `last_logits[:, level]` 赋值，采样或接受强制 code，再给 `output_codes[:, level]` 赋值（`components/depthformer.py:574-586`）。`architecture.py:70,72` 定义六个深度层和 12 个输出 codebook。

**源码背景 · 未画出：** 第 2 步设置了 `forced_codes=-1`，所以这个构造的 B 行采样 code，而不是接受提供的 code。

**本段不展开：** 第一次 codec decode、第 1 帧的窗口 mask 和第二次 decode。第 6 步解释第一次 decode，第 7 步跟随第二帧并关闭数据行。本章没有运行 Python 测试、服务器、模型或 GPU。

### 接下来

第 6 步 decode 这 12 个新 code，展示首步乘数怎样让 `B.raw[1]=0`，然后清掉 decode first 标记，供下一次 decode 使用。

`sglang-omni@7dd20aa233176d1baf64c6abc44c662968c22efa` 上的出处：`sglang_omni/models/magenta_rt3/components/depthformer.py:239-246,540-586`；`sglang_omni/models/magenta_rt3/components/transformer.py:198-220`；`sglang_omni/models/magenta_rt3/architecture.py:70,72`。

## 第 6 步 · 第一次 decode 返回零

> **一句话：** B 把 12 个新 code decode 成帧 $w_1$，乘以 `1 - first = 0`，写入 `B.raw[1]=0`，然后清掉 first 标记。

### 图上是什么

- 输入是第 5 步的 12 个新 code `c0…c11`。decode first 标记仍为 1。decode 这些 code 得到帧 $w_1$，不是 A 的旧输出。
- 下一张卡计算 $w_1(1-\mathrm{first})=w_1\times0=0$，所以输出 `B.raw[1]=0`。虽然输入 code 是新的，第一次 decode 仍然静音。
- decode 后，first 标记从 `1→0`。主机 `received` 从 `1→2`，`generated` 从 `0→1`；模型在级别循环后把 `frame_index` 从 `0→1`。
- 最后一行追问第 1 帧能读哪些旧窗口格。

### 公式 · 图上可见的零乘数

$$O_1=w_1(1-I_0)=w_1(1-1)=0$$

| 符号 | 含义 | 图上数值 | 来源 |
|---|---|---:|---|
| $w_1$ | 用 B 的 12 个新 code decode 出的帧 | 画成 w1，采样未测量 | `decode_step(c0…c11)` |
| $I_0$ | 本次 decode 时的 first 标记 | 1 | 第 3 步保持为 1 |
| $O_1$ | `B.raw[1]` | 0 | $w_1(1-I_0)$ |

### 代入图上的数

乘数是 $1-I_0=1-1=0$，所以 $w_1$ 的每个采样都乘成零。此后，下一次 decode 使用 $I=0$。图上计数最后是 `received=2`、`generated=1`、`frame_index=1`。

### 公开证据与边界

`decode_step()` 把 decode 后的帧乘以 `1 - state.is_first_step`，保存 overlap，然后清掉这个标记（`components/spectrostream.py:390-425`）。`engine.step()` decode 模型输出的 codes，增加 `frames_generated`，并在调用末尾增加 `frames_received`（`engine.py:201-232`）。`frame_index` 在模型的深度循环后前进（`components/depthformer.py:594`）。图上没有给 $w_1$ 指定采样数值。

**本段不展开：** 第 1 帧的窗口 mask 和第二次 decode。第 7 步跟随这些机制和最后的数据行关闭。本章没有运行 Python 测试、服务器、模型或 GPU。

### 接下来

第 7 步运行模型第 1 帧，覆盖窗口第 1 格，读取 B0 和 B1，用已清零的 first 标记 decode，并在关闭后保留 B 自己的请求输出。

`sglang-omni@7dd20aa233176d1baf64c6abc44c662968c22efa` 上的出处：`sglang_omni/models/magenta_rt3/components/spectrostream.py:390-425`；`sglang_omni/models/magenta_rt3/components/depthformer.py:594`；`sglang_omni/models/magenta_rt3/engine.py:201-232`。

## 第 7 步 · 完成第 1 帧并保留 B 的输出

> **一句话：** 第 1 帧覆盖窗口第 1 格，只读 B0 和 B1；第二次 decode 不再强制为零，关闭数据行后 B 的请求输出仍然保留。

### 图上是什么

- 第 1 帧计算 `写入格 = 1 mod 5 = 1`，距离为 `[1,0,4,3,2]`。B1 在 attention 前覆盖 A1。实存变成 `[B0,B1,A2,A3,A4]`。
- 有效规则 `distance ≤ frame_index` 得到 `[1,1,0,0,0]`。attention 读取 B0 和 B1，A2–A4 仍实存但被遮住。12 个深度级重复第 5 步，产生第 1 帧的新 codes 和分数行；`frame_index` 变成 2。
- decode first 标记已为 0，所以第二次 decode 计算 $w_2(1-0)=w_2$，写入 `B.raw[2]=w2`，没有首步零乘数。计数最后是 `received=3`、`generated=2`、`frame_index=2`。
- `finally` 关闭第 4 行并删除 B 的主机记录。输出卡写着 `B.raw：3 帧 → 丢掉第 0 帧（primer）→ B.raw[1:] = 2`。下一行把两帧请求自有输出送入 B 的对齐过程，再形成调用方响应。

### 公式 · 第 1 帧、第二次 decode 和输出

$$d_s=(1-s)\bmod5,\qquad v_s=\mathbf{1}[d_s\le1]$$

$$O_2=w_2(1-I_1)=w_2(1-0)=w_2$$

$$N_{\mathrm{stream}}=N_{\mathrm{raw}}-N_{\mathrm{primer}}=3-1=2$$

| 符号 | 含义 | 图上数值 | 来源 |
|---|---|---:|---|
| $s$ | 窗口格 | 0 到 4 | 构造的 5 格窗口 |
| $d_s$ | 第 1 帧的距离 | [1,0,4,3,2] | $(1-s)\bmod5$ |
| $v_s$ | attention 能否读第 $s$ 格 | [1,1,0,0,0] | $d_s\le1$ |
| $w_2$ | B 第二次 decode 的帧 | 画成 w2，采样未测量 | `decode_step()` |
| $I_1$ | 第二次 decode 时的 first 标记 | 0 | 第 6 步已清零 |
| $O_2$ | `B.raw[2]` | $w_2$ | $w_2(1-I_1)$ |
| $N_{\mathrm{raw}}$ | B 分配的原始输出帧 | 3 | 图上 `B.raw：3 帧` |
| $N_{\mathrm{primer}}$ | 切片丢掉的 primer 帧 | 1 | 图上 `丢掉第 0 帧（primer）` |
| $N_{\mathrm{stream}}$ | 交给 B 对齐的帧数 | 2 | $N_{\mathrm{raw}}-N_{\mathrm{primer}}$ |

### 代入图上的数

| 格 $s$ | $d_s$ | $v_s$ | 写入后的实存 | 可读 |
|---|---:|---:|---|---|
| 0 | 1 | 1 | B0 | B0 |
| 1 | 0 | 1 | B1 | B1 |
| 2 | 4 | 0 | A2 | — |
| 3 | 3 | 0 | A3 | — |
| 4 | 2 | 0 | A4 | — |

第二次 decode 把 $w_2$ 乘以 1。图上 `3 帧原始输出 → 丢掉第 0 帧（primer）→ B.raw[1:] = 2` 的账目把两帧请求自有输出交给 B 的对齐过程，再形成调用方响应。

### 公开证据与边界

第 4 步的 `write_slots`、`slot_distances` 和 `key_valid` 公式现在代入 `frame_index=1`（`components/depthformer.py:443-455`；`components/transformer.py:198-220`）。模型在深度循环后增加 `frame_index`（`components/depthformer.py:594`）。第二次 decode 使用第 6 步已清零的标记（`components/spectrostream.py:390-425`）。`generate_batch` 在 `finally` 关闭已打开的数据行，然后执行 `output[1:]` 和请求的对齐（`offline.py:172-217`）。B 的三个分配帧在丢掉 primer 后变成两帧。

**本段不展开：** 未测量的 code、logits 和波形采样数值。本章没有声称安全擦除 A 的实存数值，只展示让这些旧值不进入 B 输出的重置、覆盖和 mask。本章没有运行 Python 测试、服务器、模型或 GPU。

### 接下来

本章结束。B 的两帧随后进入第 23 章第 2 步展示的对齐方式，第 23 章第 4 步再把对齐后的帧打包成音乐文件。关闭释放数据行，获取重置输入，当前写入替换旧格，mask 挡住旧格，每个请求保留自己的输出。

`sglang-omni@7dd20aa233176d1baf64c6abc44c662968c22efa` 上的出处：`sglang_omni/models/magenta_rt3/components/depthformer.py:443-455,594`；`sglang_omni/models/magenta_rt3/components/transformer.py:198-220`；`sglang_omni/models/magenta_rt3/components/spectrostream.py:390-425`；`sglang_omni/models/magenta_rt3/engine.py:109-111,201-232`；`sglang_omni/models/magenta_rt3/offline.py:172-217`。
