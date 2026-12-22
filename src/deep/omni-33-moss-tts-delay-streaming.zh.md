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

## 第 3 步 · 两个码本需要一行错峰收尾

> **一句话：** G 写第一码，首个 D 开始倒计时，一个强制 D 完成收尾，E 结束声音。

### 图上是什么

- 构造的续写从 `[a=1,d=∞,active=1]`、`N=2` 开始。四行输出依次出现并保留。当前记录随每次调用变化，行旁显示 `a`、`d`、`active`。
- 第 1 次写 `[G,2,P]`，`a` 从 1 变成 2。码本 0 是码 2，码本 1 仍是 pad。
- 第 2 次写 `[D,3,4]`，`a` 从 2 变成 3。首个 D 先把 `d` 设为 0，再增到图上的 `d=1`。两个码本此时都有码。
- 因为 `1<2`，第 3 次强制写 D，得到 `[D,P,5]`。码本 0 回到 pad，码本 1 收到 5。记录变成 `a=4,d=2,active=1`。
- 因为 `d=2=N`，第 4 次强制写 E，得到 `[E,P,P]`。记录变成 `a=0,d=∞,active=0`。E 只有控制信息，不是声音帧。最后的问题问三个声音行怎样还原成两个时间帧。

### 公式

$$d_{\mathrm{first\ D}}: \infty\rightarrow0\rightarrow1$$

$$1<N=2\Rightarrow D,\qquad d=2=N\Rightarrow E$$

$$a:1\xrightarrow{G}2\xrightarrow{D}3\xrightarrow{D}4\xrightarrow{E}0$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $N$ | 声音码本数 | 2 | 第 1 步的小例 |
| $a$ | 已写声音位置数 | $1→2→3→4→0$ | Delay 更新规则 |
| $d$ | 收尾倒计时 | $\infty→1→2→\infty$ | 首个 D 和递增规则 |
| $G,D,E$ | 继续、收尾和结束控制 | 上述四次调用 | 第 2 步的 token 地图 |

### 代入图上的数

| 调用 | 输出行 | 调用后的状态 | 为什么是这个控制 |
|---|---|---|---|
| 1 | `[G,2,P]` | `a=2,d=∞,active=1` | G 继续构造的声音续写 |
| 2 | `[D,3,4]` | `a=3,d=1,active=1` | 首个 D 从 0 开始，再增到 1 |
| 3 | `[D,P,5]` | `a=4,d=2,active=1` | `d=1<N=2`，所以强制 D |
| 4 | `[E,P,P]` | `a=0,d=∞,active=0` | `d=2=N`，所以强制 E 并重置记录 |

### 源码背景 · 图外说明

声音采样 mask 用 `a` 判断哪些码本已经激活，用 `d` 判断后面的码本是否仍等待。图中的数字格按这些 mask 构造；公开测试没有记录这段四次调用序列。真实 32 码本会把同一倒计时计到 32，再写 `audio_end`。下一步的交接会移除 E 控制行，只保留三条声音码行。

### 接下来

第 4 步沿斜线读取三个错峰行，还原 `[2,4]` 和 `[3,5]`，再把这两个时间帧交给流式 scheduler。

出处：`sglang_omni/models/moss_tts/model_runner.py:747-755,766-906`；`tests/unit_test/moss_tts/test_pipeline.py:1241-1308,1311-1365`；`sglang_omni/models/moss_tts/request_builders.py:616-658`。固定到 `sglang-omni@b9a4ef4367e8d896cea10eed74acccd4f7afa485`。

## 第 4 步 · 沿斜线还原两个时间帧

> **一句话：** 交接时去掉 E，剩下的三个错峰行还原出 `[2,4]` 和 `[3,5]`。

### 图上是什么

- payload 只含第 3 步的前三条声音码行，E 控制行被去掉。每个格子标出错峰行和码本，`P` 是 pad 99 的缩写。
- 第一条蓝色斜线读 `r0c0=2` 和 `r1c1=4`，得到橙色第 0 帧 `[2,4]`。第二条读 `r1c0=3` 和 `r2c1=5`，得到第 1 帧 `[3,5]`。读一条斜线时，其他格子变淡。
- 两帧都出现后显示计数 `T=L−(N−1)=3−(2−1)=2`。scheduler 的等待列表是 `[[2,4],[3,5]]`。手机把两条来源公式合在还原帧上方的一行，跨章说明缩写为「第 28 章第 6 步」，字段和值不变。

### 公式

$$T=L-(N-1)=3-(2-1)=2$$

$$F_t[c]=D_{t+c,c}$$

$$F_0=[D_{0,0},D_{1,1}]=[2,4],\qquad F_1=[D_{1,0},D_{2,1}]=[3,5]$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $L$ | 去掉 E 后的错峰行数 | 3 | 第 3 步的交接 |
| $N$ | 每帧码本数 | 2 | 小例 |
| $T$ | 还原的候选时间行数 | 2 | $L-(N-1)$ |
| $D_{r,c}$ | 第 $r$ 行、码本 $c$ 的错峰格 | 上图各值 | 第 3 步 |
| $F_t[c]$ | 时间 $t$、码本 $c$ 的还原码 | `[2,4]` 和 `[3,5]` | reverse-delay 规则 |

### 代入图上的数

| 还原帧 | 第一码 | 第二码 | 输出 |
|---|---|---|---|
| $F_0$ | $D_{0,0}=2$ | $D_{1,1}=4$ | `[2,4]` |
| $F_1$ | $D_{1,0}=3$ | $D_{2,1}=5$ | `[3,5]` |
| 计数 | $L=3,N=2$ | $3-(2-1)$ | 两个等待帧 |

### 源码背景 · 图外说明

没有 audio-start 行时，`resolve_audio_payload_bounds` 从首个 gen slot 开始，在 `audio_end` 前结束。`split_moss_audio_segments` 再用同样的斜线 view，只保留所有码都在 `0…audio_pad_code−1` 内的行。全 pad 行会关闭或分隔段落。若 $L-(N-1)\leq0$、矩阵为空或没有有效行，返回空段列表；非矩阵输入抛 `ValueError`。公开测试覆盖普通还原、pad 分隔、短 delay window 和非矩阵拒绝。

### 接下来

第 5 步把三个错峰行逐个交给流式 scheduler。两个还原帧达到教学门槛，在流的 done 事件前解码。

出处：`sglang_omni/models/moss_tts/request_builders.py:616-658,920-962`；`sglang_omni/models/moss_tts/delay_pattern.py:10-80`；`tests/unit_test/moss_tts/test_delay_pattern.py:23-52,89-98`；第 28 章第 6 步。固定到 `sglang-omni@b9a4ef4367e8d896cea10eed74acccd4f7afa485`。

## 第 5 步 · 两个还原帧在 done 前解码

> **一句话：** 第 2 个错峰行凑齐第二帧，达到门槛 2，在 `done=false` 时发出 8 个构造采样。

### 图上是什么

- `delay_window` 保存给下一条斜线读取的近期错峰行，`pending` 保存等待解码的还原帧。教学门槛是 2 帧，公开 fake codec 每帧发 4 个采样。slot 的 **offset** 记录这个 slot 已解码的帧数。手机缩写这些定义，记录不变。
- `r0=[2,P]` 时，window 少于两行，无法还原帧，pending 为 0。`r1=[3,4]` 时，两行还原 `f0=[2,4]`，pending 变成 1。`r2=[P,5]` 时，下一个两行 window 还原 `f1=[3,5]`，pending 变成 2。
- pending 2 达到门槛。解码消费两帧，slot offset 从 0 变成 2，产生 8 个采样。输出值是 4 个 `6` 和 4 个 `1008`，在 done 事件前发出。末记录是 `pending=0`、`slot offset=2`、`done=false`。

### 公式

$$v_t=\operatorname{sum}(F_t)+1000(\mathrm{offset}+t),\qquad t=0,1$$

$$\mathrm{samples}=2\times4=8$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $F_t$ | 第 $t$ 个还原帧 | `[2,4]`、`[3,5]` | 第 4 步 |
| $v_t$ | 第 $t$ 帧的构造采样值 | 6、1008 | 公开 fake codec 规则 |
| $\mathrm{offset}$ | 当前 slot 已解码帧数 | 调用前 0，调用后 2 | 构造的初始状态 |
| $1000$ | fake codec 每帧的 offset 增量 | 1000 | 公开测试 fixture |
| $t$ | 当前段内的帧编号 | 0、1 | 第 4 步 |

### 代入图上的数

| 帧 | 码求和 | offset 增量 | 构造值 | 重复次数 |
|---|---:|---:|---:|---:|
| `[2,4]` | $2+4=6$ | $1000(0+0)=0$ | 6 | 4 |
| `[3,5]` | $3+5=8$ | $1000(0+1)=1000$ | 1008 | 4 |
| 合计 | 两帧 | $2\times4$ | 8 个采样 | `done=false` |

### 源码背景 · 图外说明

scheduler 追加一个错峰行，等到有 `N` 行后沿斜线组成一帧，再弹出最旧行。有效帧进入 `pending`。参与者规则在 pending 达到门槛时选中这个流，一次 step 消费共同前缀、清掉它并推进解码状态。生产默认首块 4 帧、稳态 16 帧。本图用门槛 2，让第一次解码完整放进一个舞台。fake codec 的每帧 4 采样和 `1000×帧编号` 规则来自公开测试 fixture；它们不是真实 MOSS 采样或计时测量。

### 接下来

第 6 步在两个有效帧之间插入全 pad 时间帧。pad 在 done 前排空第一个短段，下一段从新的 codec offset 开始。

出处：`sglang_omni/models/moss_tts/streaming_vocoder.py:113-150,244-308,346-403`；`tests/unit_test/moss_tts/test_streaming_vocoder.py:30-121,179-218`；`tests/unit_test/moss_tts/test_delay_pattern.py:23-32`。固定到 `sglang-omni@b9a4ef4367e8d896cea10eed74acccd4f7afa485`。

## 第 6 步 · pad 排空 A 段并重置 B 段

> **一句话：** 全 pad 帧在 done 前排空很短的 A 段，B 段随后重置同一个 slot，再从新状态解码。

### 图上是什么

- 这是一条**新构造流**，不是第 5 步那条连续两帧的示例。还原的时间帧依次是 `A0=[2,4]`、`pad=[P,P]`、`B0=[3,5]`。pad 两边各有一个有效帧，都低于教学门槛 2。fake codec 仍然每帧发 4 个采样。
- A0 先在 `pending` 中等待，slot offset 为 0。全 pad 帧关闭 A 段，排空这一帧，把 offset 推到 1。4 个 6 在 `done=false` 时进入 outbox，slot 仍被占用。
- B0 随后打开下一段。它到达时，图上的 slot offset 从 `1→0` 重置，B0 继续低于门槛等待。`done` 先排空 B0 并释放 slot，再返回 4 个 8 供发出。
- 蓝色表示当前输入，橙色表示已经发出的输出。末相保留三张输入卡、两条输出记录和算式。A 在 done 前交给播放器，B 在 done 时交给播放器，最后 slot 已释放。

### 公式

$$v(F,o)=\operatorname{sum}(F)+1000o$$

$$o_{A\ after}=0+1=1,\qquad o_{B\ start}=\operatorname{reset}(1)=0$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $F$ | 一个两码本还原帧 | A0 `[2,4]`，B0 `[3,5]` | 新构造流 |
| $o$ | 当前帧解码前，slot 已解码的帧数 | A0 和 B0 都是 0 | fake codec 和 reset 规则 |
| $v(F,o)$ | 帧 $F$ 在 offset $o$ 下的构造采样值 | A0 是 6，B0 是 8 | 公开 fake codec |
| $1000$ | fake codec 每帧的 offset 增量 | 1000 | 公开测试 fixture |

### 代入图上的数

| 事件 | pending 和 offset | 构造计算 | 输出和流状态 |
|---|---|---|---|
| A0 到达 | `pending=A0`，`o=0` | $2+4+1000\times0=6$ | 一帧低于门槛 2，继续等待 |
| pad 到达 | A 排空，`pending=0`，`o=1` | 4 个 6 | A 在 done 前交给播放器 |
| B0 到达 | `pending=B0`，`o:1→0` | $3+5+1000\times0=8$ | B 低于门槛 2，继续等待 |
| done 到达 | B 排空，`pending=0` | 4 个 8 | B 交给播放器，slot 释放 |

### 图外推导

如果 B 沿用 A 留下的 offset 1，就会得到 $3+5+1000\times1=1008$。这是反例，不是图上的输出。源码在 B 的首个有效帧到达时重置 slot，所以实际值是 8。pad 不释放 slot；本例只有 done 事件释放它。

### 源码背景 · 图外说明

`ingest_raw_frame` 把含 pad 的帧交给 `close_segment`，后者调用 `drain_pending`。`pump_one_step` 直接发出准备好的声音，不等 done。下一段的首个有效帧到达时，`ingest_raw_frame` 先调用 `reset_slots`，再把它加入 `pending`。`decode_delta` 排空最后的 pending 帧并释放 slot。公开测试证明 pad 关闭的短段能在 done 前发出。本图的两码本 A／pad／B 轨迹按这些规则构造，不是那段三码本测试的运行记录。

### 接下来

`mossSound` 部分到此结束。控制 token 写出错峰行，斜线读回时间帧，scheduler 发出声音。pad 关闭并排空当前段；下一个有效帧重置 codec 状态。

出处：`sglang_omni/models/moss_tts/streaming_vocoder.py:261-344`；`tests/unit_test/moss_tts/test_streaming_vocoder.py:30-121,179-218,368-381`。固定到 `sglang-omni@b9a4ef4367e8d896cea10eed74acccd4f7afa485`。
