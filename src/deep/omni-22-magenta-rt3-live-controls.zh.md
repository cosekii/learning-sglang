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

规划中的第 2 步沿用这次更新，追问新 role、style tokens 和 seed 到达模型时，哪些旧流状态保持不变。后续步尚未 ready。

以下来源位于 `sglang-omni@ba4b275c828b6dfa2fce9baf418f82b2f67b18cf`：`docs/cookbook/magenta_rt3.md:33-35`；`sglang_omni/models/magenta_rt3/realtime.py:57-69,159-190`；`sglang_omni/models/magenta_rt3/session_hooks.py:121-135,173-190,255-263`；`sglang_omni/models/magenta_rt3/engine.py:115-149`；`tests/unit_test/magenta_rt3/test_session_hooks.py:213-242`。
