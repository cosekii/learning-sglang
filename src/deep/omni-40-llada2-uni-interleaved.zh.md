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

第 3 步用一个公开图像结果填满六格，再展示网格完成后由 state 追加结尾标记。

头部解析与状态创建：`sglang_omni/models/llada2_uni/interleaved.py:109-152,241-336`。限制：`sglang_omni/models/llada2_uni/interleaved.py:24-42,287-296`。公开 tokenizer 与 fixture，只读未跑：`tests/unit_test/llada2_uni/test_interleaved.py:22-48,77-114`。出处均固定到 `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`。

## 第 3 步 · 填满网格，再追加 EOI

> **一句话：**六个生成 ID 先填满网格，随后 state 追加独立的结尾标记。

### 图上是什么

- 图像结果记录从 `pending` 变为公开的六 ID 结果。这个 UMM fixture 一次给出全部六个 ID：157184、157185、157186、157187、157188 和 157189。本图不混用另一个 2＋4 状态机 fixture。
- 六个持续格子同时从 `?` 变为这些 ID。随后 `remaining` 从 6 变为 0。图像阶段由网格数量结束，不是由采样得到的停止 token 结束。
- EOI 记录从 `not appended` 变为 `state appends EOI = <|/image|> = 11`。**EOI** 是图片结束标记。网格完成后，state 把它追加到 prompt；模型没有在这次图像结果中生成它。
- 最后 `emit_frame` 从 false 变为 true。UMM adapter 读取这个标记，把完成的帧排入 PNG `DECODE` 队列，不是把图片发给调用方。只有当前变化的记录使用蓝色。

### 公式

$$r_0=6,\qquad r_1=r_0-6=0$$

| 符号 | 是什么 | 本步数值 | 从哪来 |
|---|---|---|---|
| $r_0$ | 结果到来前的剩余图像格 | 6 | 第 2 步的 $2\times3$ 头部 |
| 6 | 这次公开图像结果给出的 ID 数 | 157184 到 157189 | UMM fixture |
| $r_1$ | 六个 ID 到齐后的剩余格数 | 0 | $6-6$ |
| EOI | state 追加的图片结束标记 | 公开 tokenizer 中的 ID 11 | `advance_image` |

### 代入图上的数

| 记录 | 之前 | 之后 |
|---|---|---|
| 图像结果 | `pending` | 六个 ID，157184 到 157189 |
| 网格 | 六个 `?` | 六个填满的格子 |
| 剩余格数 | 6 | $6-6=0$ |
| prompt 后缀 | 头部和六个生成 ID | 头部、六个生成 ID，再到 state 追加的 EOI 11 |
| `emit_frame` | false | true；UMM adapter 把这帧排入 PNG `DECODE`，不是交给调用方 |

EOI 不占六个生成网格之一，它随后进入保留的 prompt。第 2 步的 `6+1` 预算正是计入这个额外位置。

### 实现边界 · 图外

另一个公开状态机测试先返回两个 ID，再返回四个。本步只使用 UMM fixture 的一次六 ID 结果。图像 offset 还原、SigVQ、sampler 和 VAE 解码留在第 39 章。

### 接下来

第 4 步放大观察同一次 adapter 转换。完成的帧提供 PNG DECODE 快照，完整请求状态则提供下一次文字 THINK。

图像累积、网格完成与 EOI 追加：`sglang_omni/models/llada2_uni/interleaved.py:339-405`。标记消费者：`sglang_omni/models/llada2_uni/umm.py:132-134,157-164`。公开六 ID UMM fixture，只读未跑：`tests/unit_test/llada2_uni/test_interleaved.py:154-203`。用于界定范围的分批 fixture：`tests/unit_test/llada2_uni/test_interleaved.py:77-115`。出处均固定到 `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`。

## 第 4 步 · 用不同输入派出 THINK 和 DECODE

> **一句话：**第一帧完成后，下一次文字 THINK 和 PNG DECODE 使用不同输入。

### 图上是什么

- 本图放大观察第 3 步的同一次 adapter 转换，不是再次完成第一帧。源记录有 `emit_frame = true`。**完整请求状态**保留较早的 prompt ID、六个图像 ID 和 state 追加的 EOI。
- **帧快照**是用于解码一帧的小型新记录，初始状态是 `not dispatched yet`。图上展示六个图像 ID 和图像生成设置。快照没有 EOI，也没有完整 prompt。
- 下一次文字 THINK 卡接收完整请求状态，包括 EOI。随后帧快照卡变为 `PNG DECODE dispatched · result pending`。在同一次 adapter 转换中，返回顺序是 THINK，再到 DECODE。卡片不表示 stage 的开始时间。
- 两项 dispatch 最后都在等待结果。脚注限定结论：两项 dispatch 不证明 GPU kernel 同时执行，也不证明提速。

### 公式

$$D_1=(T_1,C_1)$$

$$T_1=\mathrm{THINK}(S),\qquad C_1=\mathrm{DECODE}(F_1)$$

| 符号 | 是什么 | 本步数值 | 从哪来 |
|---|---|---|---|
| $D_1$ | 第一帧完成后返回的 dispatch | 先 THINK，再 DECODE | `LLaDA2UniUMMAdapter.advance` |
| $T_1$ | 下一次文字 THINK dispatch | 等待结果 | adapter 转换 |
| $C_1$ | 第一帧的 PNG DECODE dispatch | 等待结果 | decoder 空闲的分支 |
| $S$ | 完整请求状态 | 旧 ID、六个图像 ID 和 EOI | 传给下一次 THINK 的 `state` |
| $F_1$ | 第一帧的精简解码快照 | 六个图像 ID 和图像设置，没有 EOI 或完整 prompt | `frame_state(state)` |

### 代入图上的数

| 输入记录 | 图上保留的值 | 消费者 |
|---|---|---|
| 完整请求状态 $S$ | 旧 ID＋六个图像 ID＋EOI | 下一次文字 THINK |
| 帧快照 $F_1$ | 六个图像 ID＋图像生成设置 | PNG DECODE |
| 未返回的结果 | THINK 等待＋PNG DECODE 等待＝两个等待结果 | controller 的 continuation |

**从第 3 步带来的值 · 图外：**六个图像 ID 是 157184 到 157189，EOI 是 ID 11。DECODE 输入快照中的六个图像 ID 不含 EOI。EOI 留在 THINK 使用的完整 prompt 中。

### 实现边界 · 图外

帧快照还携带最近完成的 segment 和 `task_kind`，这些字段没有画出。本例是 fixture 的第一张非最终帧，decoder 起初空闲。最终帧没有下一次 THINK。如果另一个 decode 正在执行，后完成的帧会等待，不会立即产生另一个 DECODE；第 5 步展示这种情况。controller 在一次路由中派出两个 payload，分别跟踪 continuation。fixture 提供带标签的假图片结果，不是真实 PNG 解码输出。

### 接下来

fixture 在 PNG 1 返回前先备好第 2 帧。第 5 步展示第 2 帧进入 decode 队列，文字 72 和 75 仍未发布。

帧快照与 dispatch 构造：`sglang_omni/models/llada2_uni/umm.py:56-69,122-176`。增长的 prompt 与 EOI：`sglang_omni/models/llada2_uni/interleaved.py:368-405,408-419`。多 stage 路由与 continuation：`sglang_omni/pipeline/umm.py:565-594,648-682`。公开调用顺序与假图片结果，只读未跑：`tests/unit_test/llada2_uni/test_interleaved.py:133-203`。出处均固定到 `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`。
