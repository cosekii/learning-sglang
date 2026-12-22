## 第 1 步 · 一个完整时间帧需要 32 个错峰行

> **一句话：** 第一个完整时间帧要从 32 个码本各取一码，最后等到第 31 个错峰行。

### 图上是什么

- 第 32 章第 1 步把**码本**定义为一张声音选择表。**时间帧**在同一时刻从每个码本各取一码。**错峰行**是错开排列的一行输入，不是完整时间帧。
- 真实模型面板按顺序收到错峰行。计数从 0 变到 1、31、32。代表格显示码本 `c` 只在第 `c` 行给第 0 帧供码，第 31 行补上最后一个空格。
- 蓝色表示已经到达的行，橙色表示完整帧。两码本小例使用同一条斜线规则，两行后凑齐。手机把代表格压缩成 `r0 → r1 → … → r31`，保留计数和完整帧结果。

### 公式

$$F_t[c]=D_{t+c,c},\qquad c=0,\ldots,N-1$$

$$F_0[31]=D_{31,31}$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $D_{r,c}$ | 第 $r$ 个错峰行、码本 $c$ 的格子 | 第 0 到 31 行 | 第 32 章第 5 步的错峰输出 |
| $F_t[c]$ | 第 $t$ 个时间帧中码本 $c$ 的码 | $t=0$ | `split_moss_audio_segments` 的索引规则 |
| $c$ | 从 0 开始的码本编号 | 0 到 31 | 真实模型的 32 个码本 |
| $N$ | 码本数量 | 真实 32，小例 2 | cookbook 和教学 fixture |

### 代入图上的数

| 情况 | 需要的斜线格数 | 最后一个错峰行 | 结果 |
|---|---|---:|---|
| 真实模型 | $32$ | $31$ | 32 行后凑齐第 0 帧 |
| 只有第 0 行 | $32$ 中仅 $1$ | 仍缺 $31$ | 第 0 帧不完整 |
| 第 0 到 30 行 | $32$ 中有 $31$ | 仍缺 $31$ | 第 0 帧不完整 |
| 两码本小例 | $2$ | $1$ | 两行后凑齐第 0 帧 |

### 源码背景 · 图外说明

离线 helper 用斜线 strided view 取码，流式 scheduler 在 delay window 有 `N` 行后组成同样的帧。两者都实现 $F_t[c]=D_{t+c,c}$。小例只是让每个格子看得见，不会替代真实模型的 32 码本布局。第 28 章第 6 步展示过 Higgs 的通用 reverse-delay 索引变换，但 Higgs 的特殊标记和流式日程不同。

### 接下来

第 2 步给出控制 token 和三字段 Delay 记录，说明 runner 按什么规则写出错峰行。

出处：`sglang_omni/models/moss_tts/delay_pattern.py:38-51`；`sglang_omni/models/moss_tts/streaming_vocoder.py:244-259`；`docs/cookbook/moss_tts.md:3-16`；第 28 章第 6 步；第 32 章第 1、5 步。固定到 `sglang-omni@b9a4ef4367e8d896cea10eed74acccd4f7afa485`。

## 第 2 步 · 三个控制 token 更新一份 Delay 记录

> **一句话：** `gen_slot` 继续声音，`delay_slot` 开始收尾，`audio_end` 结束声音，`delay_state` 同时记录计数。

### 图上是什么

- 构造的续写从声音段内部开始，状态是 `delay_state=[a=1,d=∞,active=1]`。`a` 记录已写声音位置数，`d` 记录收尾倒计时，`active` 表示是否正在写声音。无穷大表示没有开始倒计时。
- `G` 是 `gen_slot` 的缩写，表示继续写声音，示例行是 `[G,2,P]`。`D` 是 `delay_slot` 的缩写，表示开始错峰收尾，示例行是 `[D,3,4]`。`E` 是 `audio_end` 的缩写，表示结束声音段，示例行是 `[E,P,P]`。
- `P=99` 是小例的 `audio_pad_code`，不是有效声音码。示例行随对应 token 逐行出现。最后的示例结束声音段时，可见记录变成 `[a=0,d=∞,active=0]`。
- 末条规则写明 `d=N` 时强制写 `audio_end`。手机用相同的名字、字段和示例行，卡片更紧凑，记录说明缩写为 `3 fields`，续写标签缩写为 `CONTINUATION · INSIDE AUDIO`。

### 公式

$$S=(a,d,\mathrm{active})$$

$$S_{\mathrm{start}}=(1,\infty,1),\qquad S_{\mathrm{closed}}=(0,\infty,0)$$

$$d=N\quad\Longrightarrow\quad \mathrm{next\ text}=E$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $S$ | `delay_state`，runner 的三字段记录 | 上述开始值和结束值 | `model_runner.py` |
| $a$ | 已写声音位置数 | 结束前 1，`audio_end` 后 0 | 构造的续写 |
| $d$ | 收尾倒计时，未激活时为 $\infty$ | 本图是 $\infty$ | Delay 更新规则 |
| $\mathrm{active}$ | 是否正在写声音 | 1，随后 0 | `is_audio` 状态 |
| $N$ | 声音码本数 | 下一小例是 2 | 第 1 步 |
| $G,D,E$ | `gen_slot`、`delay_slot`、`audio_end` | 三行示例 | 控制 token 地图 |

### 代入图上的数

| token | 示例行 | 含义 |
|---|---|---|
| `G` | `[G,2,P]` | 继续声音；码本 0 是码 2，码本 1 用 pad 等待 |
| `D` | `[D,3,4]` | 开始错峰收尾；两个码本都有码 |
| `E` | `[E,P,P]` | 结束声音；不再发声音码 |
| 结束记录 | `[a=0,d=∞,active=0]` | 声音长度清零、倒计时清掉、离开声音状态 |

### 源码背景 · 图外说明

生产字段名是 `audio_assistant_gen_slot_token_id`、`audio_assistant_delay_slot_token_id` 和 `audio_end_token_id`。声音激活时，文本路径只允许 gen 和 delay 两种 slot。delay slot 把未激活的无穷倒计时先设为 0，再递增；超过 `N` 后回到无穷。恰好 `d=N` 时，runner 强制写 `audio_end`，关闭声音状态并把 `a` 清零。公开测试分别检查 `[2,pad]` 的 gen 行和 `N=2` 时强制的 `audio_end`；本图三行是新的构造地图，不是测试运行轨迹。

### 接下来

第 3 步按顺序对一个两码本续写应用这些规则。同一份记录每次调用都会变值，输出帧留在图上，供下一步还原。

出处：`sglang_omni/models/moss_tts/model_runner.py:656-679,747-755,821-906`；`sglang_omni/models/moss_tts/payload_types.py:39-53`；`tests/unit_test/moss_tts/test_pipeline.py:1241-1308,1311-1365`。固定到 `sglang-omni@b9a4ef4367e8d896cea10eed74acccd4f7afa485`。
