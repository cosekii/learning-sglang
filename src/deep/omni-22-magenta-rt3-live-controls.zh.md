## 第 1 步 · 鼓声更新先等 A3

> **一句话：** seq=4 前的更新不改变这次调用的 A3 回答，随后在 seq=5 回答 A4 前到达模型。

### 图上是什么

- 这是一个新的公开控制更新示例，与第 21 章的输入结束续例分开。第 21 章让 seq=5 成为空 end；这个公开控制示例给 seq=5 新的输入 A5。
- 控制更新是新的 role 设置，不是音频帧。`role: drums` 表示要求鼓声伴奏。准确的嵌套字段是 `sglang.sampling.magenta_rt3.role`，不是顶层 `sglang.sampling.role`，也不是 `instructions` 文字 prompt。台上只画 role；其他改变的设置放在下方源码背景。
- 更新从帧 4 开始：`4 × 1,920 = 7,680`。每个回答从被回答的前一帧起点开始。output 是模型用来变成声音的值。
- seq=4 收到 A4，却回答 A3。它的回答起点是 `5,760`，所以 `7,680 ≤ 5,760` 为假。更新等待，无更新和有更新的 output 相同。
- seq=5 收到 A5，却回答 A4。它的回答起点是 `7,680`，所以检查为真。更新到达模型，两份 output 不同。收尾问哪些旧流状态保持不变。

### 公式

$$S=1{,}920\ \mathrm{samples/frame}$$

$$u=4S=4\times1{,}920=7{,}680$$

$$a_n=nS-S=(n-1)S$$

$$\text{apply when }u\leq a_n$$

| 符号 | 是什么 | 图上的值 |
|---|---|---:|
| $S$ | 每输入帧的样本数 | 1,920 |
| $u$ | 台上的更新起点；源码叫 `apply_from_sample` | 7,680 |
| $n$ | 调用编号 | 4，然后 5 |
| $a_n$ | 台上的回答起点；源码叫 `answered_sample` | $a_4=5,760$，$a_5=7,680$ |

### 代入图上的数

| 调用 | 输入 → 回答 | $a_n$ | 比较 $u$ 与 $a_n$ | 结果 |
|---|---|---:|---|---|
| seq=4 | A4 → A3 | $4\times1{,}920-1{,}920=5{,}760$ | $7{,}680\leq5{,}760$ 为假 | 等待；output 相同 |
| seq=5 | A5 → A4 | $5\times1{,}920-1{,}920=7{,}680$ | $7{,}680\leq7{,}680$ 为真 | 生效；output 不同 |

公开测试也检查 seq=1–3。源码的 `steady` 是台上的「无更新」，`changed` 是「有更新」。测试断言 seq=1–4 的 output codes 相同，seq=5 不同。因此更新不会改写 seq=4 已经到期的回答，而是改变 seq=5 的下一份回答。

### 源码背景 · 一个更新包，不是 role 单字段实验

公开测试同时更新 `seed = 1234`、`magenta_rt3.role = drums` 和 `magenta_rt3.style_tokens = [3] × 12`。style tokens 是风格 codes，seed 决定采样选择。这两个字段不画上舞台，让本步只讲控制更新的生效时机。源码把这些输出值叫作 `output_codes`。seq=5 不同的 codes 证明更新包改变了模型输出，不能证明是 role 单独造成了差异。台上不作 role 单字段归因。

`IngestHooks.control` 按 `apply_from_sample` 保存解析后的更新包。append 时，`answered_sample` 是本单元输入起点减一帧。只有更新位置不晚于这个被回答帧，pending controls 才会生效。`MagentaRT3Hooks.append_batch` 把新生效的 controls 交给 `engine.configure`，后者把 role、style tokens 和采样设置写入流的模型状态（`session_hooks.py:121-135,173-190,255-263`；`engine.py:115-149`）。realtime adapter 按已接受的输入样本数，向下取整到单元边界，计算更新位置（`realtime.py:159-190`）。这里没有运行 Python 测试、服务器、模型或 GPU。

### 接下来

第 2 步沿用这次更新，跟随 `previous_tokens`、`frame_index` 和已经发出的 A3 声音，展示新 role、style tokens 和 seed 到达模型时，哪些旧流状态保持不变。

以下来源位于 `sglang-omni@ba4b275c828b6dfa2fce9baf418f82b2f67b18cf`：`docs/cookbook/magenta_rt3.md:33-35`；`sglang_omni/models/magenta_rt3/realtime.py:57-69,159-190`；`sglang_omni/models/magenta_rt3/session_hooks.py:121-135,173-190,255-263`；`sglang_omni/models/magenta_rt3/engine.py:115-149`；`tests/unit_test/magenta_rt3/test_session_hooks.py:213-242`。

## 第 2 步 · 新控制，保留历史

> **一句话：** configure 替换控制值，但不重置这条流的 A3 tokens 和下一帧位置，所以 seq=5 用新控制和这份历史回答 A4。

### 图上是什么

- 历史是下一份回答要读取的早前模型工作。本步跟随两个历史字段。`previous_tokens = A3` 是回答输入 A3 时产生的模型 tokens 的简写；tokens 是模型数值，不是 PCM 声音。`frame_index = 4` 是下一帧的编号，从 0 开始数。
- 同一份 A3 回答还有音频形式。单独的 `A3 SOUND` 卡是已经发给 app 的声音。它不是 `previous_tokens` 记录，控制更新也不会改写这份已发出的音频。这里的「发出」是交给输出路径，不是已经从客户端喇叭播出来。`MagentaRT3Hooks.append_batch` 把这一帧转成 PCM16，调用 `append.context.emit(TimedChunk(AUDIO, …))`，再推进 `emitted_samples`；`MagentaRT3OutputConverter` 把非空 payload 转成 `AudioDelta`（`session_hooks.py:282-330`；`realtime.py:87-108`；`docs/cookbook/magenta_rt3.md:37`）。
- configure 前，role 和 style 是 `—`，表示没有选择 role 或 style；源码把这些值叫作 masked。默认 seed 是 42。configure 写入公开更新包：role `drums`、12 个都是 3 的 style 值、seed `1,234`。源码把这份 style 记录写成 `[3] × 12`。台上，style 是引导音乐的数字，seed 是模型随机选择的起始数字。
- 历史面板保留 seq=4 的状态：`previous_tokens = A3` 和 `frame_index = 4`。configure 保留两者。随后 seq=5 读取输入 A5、新控制和这份 A3 历史，生成 A4。另一行记录 seq=5 后的状态：A4 tokens 和 `frame_index = 5`。保留历史不是冻结历史：configure 在 A4 前保留它，A4 这一步再让它前进。

### 公式

$$f_n=n-1,\qquad f_5=5-1=4$$

$$H_4=(p_4,f_4)=(\mathrm{A3},4)$$

$$C_0=(\text{role }-,\ \text{style }-,\ \text{seed }42)$$

$$C_1=(\text{role drums},\ \text{style }[3]\times12,\ \text{seed }1{,}234)$$

$$\mathrm{A4}=\operatorname{step}(\mathrm{A5},C_1,H_4),\qquad H_5=(\mathrm{A4},5)$$

| 符号 | 是什么 | 图上的值 |
|---|---|---:|
| $n$ | 输入调用的 seq 编号 | 5 |
| $f_n$ | 回答第 $n$ 次调用时使用的帧位置，从 0 数 | $f_5=4$ |
| $p_4$ | A4 这一步之前的 `previous_tokens` | A3 tokens |
| $H_4$ | A4 前跟随的两个历史字段 | $(\mathrm{A3},4)$ |
| $C_0,C_1$ | configure 前后的控制 | $(-,-,42)$ 和 $(\mathrm{drums},[3]\times12,1{,}234)$ |

### 代入图上的数

| 时刻 | 控制 | `previous_tokens` | `frame_index` | A3 声音 |
|---|---|---|---:|---|
| configure 前 | role `—`、style `—`、seed `42` | A3 | 4 | 已发出 |
| configure 后、A4 前 | role `drums`、12 个都是 3 的 style 值（源码 `[3] × 12`）、seed `1,234` | A3，不变 | 4，不变 | 仍是已发出 |
| A4 这一步后 | 新控制保留 | A4 | 5 | 仍是已发出 |

帧位置来自第 21 章的一帧延迟：seq=5 回答输入帧 4。公开控制测试检查 seq=4 及以前的 output codes 相同、seq=5 不同。本步跟随这个转变前后的状态，不声称公开测试打印了这两个历史字段。

### 源码怎样保留并推进历史

`MagentaRT3StreamEngine.configure` 把 role、style tokens、guidance 和采样值传给 `configure_streams`，再更新这一行的控制记录。`configure_streams` 替换 style 和 conditioning embeddings 以及采样字段。它没有调用 `reset_streams`，所以不会重置 `previous_tokens` 或 `frame_index`（`engine.py:114-149`；`depthformer.py:378-441`）。

帧步骤读取 `frame_index`，并嵌入 `previous_tokens`。采样出新输出后，它把新 tokens 写入 `previous_tokens`，并把 `frame_index` 加一（`depthformer.py:444-455,515-518,539-594`）。因此台上在 A4 前显示 A3 和 4，之后显示 A4 和 5。

**本次深入讲解不展开：** attention caches、audio codes、forced codes、output codes、logits、style embeddings 和 conditioning embeddings 都在图外。configure 也不改变其他流的数据行。本步只跟随 `previous_tokens`、`frame_index` 和已发出的 A3 音频，不声称 A4 运行后所有状态张量都保持不变。这里没有运行 Python 测试、服务器、模型或 GPU。

### 接下来

规划中的第 3 步沿用这条流，追问 role、style 和输入音频对 A5 的影响各有多强。它将介绍公开参数表里的三个 guidance scales。后续步尚未 ready。

以下来源位于 `sglang-omni@ba4b275c828b6dfa2fce9baf418f82b2f67b18cf`：`docs/cookbook/magenta_rt3.md:35-37,108-123`；`sglang_omni/models/magenta_rt3/engine.py:114-149`；`sglang_omni/models/magenta_rt3/session_hooks.py:282-330`；`sglang_omni/models/magenta_rt3/realtime.py:87-108`；`sglang_omni/models/magenta_rt3/components/depthformer.py:378-441,444-455,515-518,539-594`；`tests/unit_test/magenta_rt3/test_session_hooks.py:213-242`。
