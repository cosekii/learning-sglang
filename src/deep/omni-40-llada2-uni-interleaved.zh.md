## 第 1 步 · 估算准入成本

> **一句话：**服务器在启动请求前，把 $3F+2$ 次 dispatch 的估算值与容量比较。

### 图上是什么

- 输入卡在同一 dispatch 上限 32 下改变 `max_frames`，记作 $F$。**frame** 是一张请求的图片。**dispatch** 是发给一个 stage 的工作。**PREPARE** 负责准备，**THINK** 写文字或图像 ID，**DECODE** 是第 39 章把 ID 变成 PNG 的图片解码器。
- 公式卡把估算拆成一次 prepare、每帧的文字 THINK、图像 THINK 与 PNG DECODE，以及一次收尾文字 THINK，合计 $3F+2$。手机把两种 THINK 简写为 `text` 和 `image`，把收尾文字 THINK 简写为 `close`。
- 三条独立记录都从 `estimate = ? · decision = pending` 开始。公开 fixture 变成 11 并启动 prepare。默认配置变成 32 并通过。公开拒绝例变成 35 并被拒绝。只有当前变化的记录使用蓝色。
- 收尾行和脚注限定结论：这是启动前的准入估算，不是 dispatch 的最坏情况上限。图像分批返回会让图像阶段继续，增加 THINK dispatch。

### 公式

$$E(F)=1+3F+1=3F+2$$

| 符号 | 是什么 | 本步数值 | 从哪来 |
|---|---|---|---|
| $F$ | 声明的最大图片数 | 3、10 和 11 | 三个独立例子的 `max_frames` |
| $E(F)$ | 启动前估算的 dispatch 数 | 11、32 和 35 | `LLaDA2UniUMMAdapter.phases_needed` |
| 1 | 一次 prepare 和一次收尾文字 THINK | 每帧组之外的两次工作 | adapter 的估算规则 |
| 3 | 每帧的文字 THINK、图像 THINK 和 PNG DECODE | 每帧三次工作 | adapter 的估算规则 |

### 代入图上的数

| 独立例子 | 代入 | 比较与结果 |
|---|---|---|
| 公开三帧 fixture | $E(3)=3\times3+2=11$ | $11\leq32$；启动 prepare |
| 默认十帧配置 | $E(10)=3\times10+2=32$ | $32\leq32$；通过 |
| 公开十一帧拒绝例 | $E(11)=3\times11+2=35$ | $35>32$；在 prepare 前拒绝 |

公开测试用 `max_frames=11` 检查包含 `needs 35 phases` 的错误。`max_frames=3` 的 fixture 可以在两帧后结束，初始估算仍使用声明的三帧。

### 范围 · 图外

估算不保证请求在 32 次 dispatch 内完成。`advance_image` 接受部分网格并请求剩余部分，所以一帧可能需要多次图像 THINK。controller 只在实际派出工作时扣减 `remaining_dispatches`。本步不测量时间。

### 接下来

这是当前最后一个已实现步骤。Ch. 40 保持 `ready:false`，不把未实现步骤当成可点击的下一步。

估算与准入：`sglang_omni/models/llada2_uni/umm.py:72-75,98-120`。图像分批返回：`sglang_omni/models/llada2_uni/interleaved.py:339-376`。实际 dispatch 计数：`sglang_omni/pipeline/umm.py:565-579,650-659`。默认值与上限：`sglang_omni/models/llada2_uni/interleaved.py:24-32`；`sglang_omni/models/llada2_uni/config.py:174-194`。公开 fixture，只读未跑：`tests/unit_test/llada2_uni/test_interleaved.py:109-111,145-151,154-203,227-228`。出处均固定到 `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`。
