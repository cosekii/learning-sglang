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

接纳的 fixture 先运行文字 THINK。第 2 步把文字 71 与打开第一个 2×3 图像网格的严格头部分开。

估算与准入：`sglang_omni/models/llada2_uni/umm.py:72-75,98-120`。图像分批返回：`sglang_omni/models/llada2_uni/interleaved.py:339-376`。实际 dispatch 计数：`sglang_omni/pipeline/umm.py:565-579,650-659`。默认值与上限：`sglang_omni/models/llada2_uni/interleaved.py:24-32`；`sglang_omni/models/llada2_uni/config.py:174-194`。公开 fixture，只读未跑：`tests/unit_test/llada2_uni/test_interleaved.py:109-111,145-151,154-203,227-228`。出处均固定到 `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`。

## 第 2 步 · 解析严格的图像头

> **一句话：**文字 71 后面是严格的四 token 头部，头部里的高和宽打开六个空图像格。

### 图上是什么

- 第一次公开 THINK 返回 `[71,10,22,23,12]`。**图像头**是最后四个 ID：**SOI**（`<|image|>`，图片开始）、保留高度、保留宽度和 **BOI**（`<boi>`，开始生成图片）。文字 71 不属于头部，先被发出。
- 同一条头部记录从原始 ID 变为 `suffix = SOI/H/W/BOI ✓`，再变为高和宽、已解析的文字与 `remaining = 6`，最后变为两项预算检查和 `phase = image`。后缀检查要求最后一个 ID 是 BOI，并从最后一个 SOI 起严格满足 `SOI/H/W/BOI`。公开 tokenizer 把 10 映射为 SOI，把 22 映射为 `<|reserved_token_2|>`，把 23 映射为 `<|reserved_token_3|>`，所以 $H=2$、$W=3$。ID 12 是 BOI。
- 六个持续空格由 $2\times3$ 得出。状态变为 `phase = image`，`remaining = 6`。预算行分别检查独立网格上限和图像生成预算，后者包括之后一个 EOI 位置。

### 公式

$$N=H\times W,\qquad N\leq G,\qquad N+1\leq B$$

| 符号 | 是什么 | 本步数值 | 从哪来 |
|---|---|---|---|
| $H,W$ | 图像网格的高和宽 | 2 和 3 | 公开 fixture 的保留 ID 22 和 23 |
| $N$ | 需要的图像 token 格数 | 6 | $2\times3$ |
| $G$ | 独立网格大小上限 | 4,096 | `max_image_tokens` 默认值 |
| $B$ | 图像阶段生成预算 | 1,500 | `image_max_new_tokens` 默认值 |
| 1 | 给 state 追加的结尾标记留的位置 | 六个生成 ID 之外的一个 | `interleaved.py:339-379` |

### 代入图上的数

| 检查 | 代入 | 结果 |
|---|---|---|
| 网格格数 | $N=2\times3$ | 六个空格 |
| 网格上限 | $6\leq4,096$ | 通过 |
| 生成预算 | $6+1\leq1,500$ | 通过；七个位置可容纳 |

默认图像生成预算比独立的 4,096 token 网格上限更严格：计入 EOI 后最多容纳 1,499 个网格格。这个推导不在图上。

### 实现边界 · 图外

文字结果若不以 BOI 结束，就会结束回答，不打开图片。格式错误的头部会被拒绝，不会被修补。本步不展开这些分支，也不混用另一个图像分批 fixture。

### 接下来

这是当前最后一个已实现步骤。六格已经准备好，后续步骤尚未链接。

头部解析与状态创建：`sglang_omni/models/llada2_uni/interleaved.py:109-152,241-336`。限制：`sglang_omni/models/llada2_uni/interleaved.py:24-42,287-296`。公开 tokenizer 与 fixture，只读未跑：`tests/unit_test/llada2_uni/test_interleaved.py:22-48,77-114`。出处均固定到 `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`。
