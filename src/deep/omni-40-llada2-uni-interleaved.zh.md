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

## 第 5 步 · THINK 收尾时，第 2 帧排队

> **一句话：**每个请求只有一张 PNG 活跃解码，所以第 2 帧等待，THINK 则保留文字 72 和 75。

### 图上是什么

- 持续的解码记录从 `PNG 1 = ACTIVE`、`active = 1` 和 `waiting = 0` 开始。**每个请求只有一张 PNG 活跃解码**，意思是这个请求一次只解码一帧。等待数是排在这张活跃图片后面的已完成帧数。
- 第二次 THINK 的公开结果是 `[72,10,22,23,12]`。文字 72 变为已生成，图上写明 `new caller output = none`。严格的头部**打开**第 2 帧，并不完成第 2 帧，所以此时没有 `FRAME 2 ✓` 标记。`IMAGE RESULT 2` 记录从 `pending` 开始。
- 图像结果记录变为收到六个 ID，随后这个结果完成第 2 帧。活跃记录变为 `waiting = 1`，帧卡片变为 `FRAME 2 ✓ → waiting = [frame 2]`。PNG 1 仍在解码，所以 DECODE 2 不启动。这次转换同样没有调用方新增输出。
- 收尾 THINK 的结果是 `[75,2]`。文字 75 已生成，调用方没有新增输出。**EOS** 是文字结束标记；ID 2 在两帧后结束 THINK，低于 `max_frames = 3`。PNG 1 仍在解码，第 2 帧仍在等待，所以响应尚未完成。

### 公式

$$A=1,\qquad W:[]\rightarrow[F_2],\qquad O_{\mathrm{THINK}}=()$$

| 符号 | 是什么 | 本步数值 | 从哪来 |
|---|---|---|---|
| $A$ | 这个请求活跃解码的 PNG 数 | 始终为 1，是 PNG 1 | `InterleavedRun.decoding` |
| $W$ | 等待这个请求的 decoder 的已完成帧 | 先为空，随后是第 2 帧 | `InterleavedRun.waiting` |
| $F_2$ | 第二张已完成的图像帧 | 已排队，尚未解码 | 公开 UMM fixture |
| $O_{\mathrm{THINK}}$ | 图上每次 THINK 转换返回给调用方的新增输出 | 每次都为空 | 第一张图片尚未完成 |

### 代入图上的数

| 到达的结果 | adapter 处理后的状态 | 调用方新增输出 |
|---|---|---|
| `[72,10,22,23,12]` | 保留文字 72；头部打开第 2 帧 | 无 |
| 第 2 帧的图像结果 | 第 2 帧完成并进入等待队列；DECODE 2 不启动 | 无 |
| `[75,2]` | 保留文字 75；EOS 在 $2<3$ 帧后结束 THINK | 无 |

空输出只指这三次 THINK 转换，不是整个请求。文字 71 已在第 2 步发出。PNG 1 尚未返回，所以保留的文字和等待帧仍留在 adapter 中。

### 实现边界 · 图外

本步不启动 PNG decode，也不返回 PNG。公开 fixture 检查保留的文字与帧状态，本步不推导它的字节占用。slot 位置，以及图片 1 与文字 72 的放行规则，留给第 6 步。本步不测量实际时间、GPU 重叠或真实 decoder 输出。

### 接下来

第 6 步让 PNG 1 返回，从等待队列启动 DECODE 2，再按模型顺序放行图片 1 和文字 72。

每请求的活跃 decode、等待队列与保留输出：`sglang_omni/models/llada2_uni/umm.py:79-94,122-199`。文字头部、图像完成与 EOS：`sglang_omni/models/llada2_uni/interleaved.py:241-328,339-419`。公开调用顺序、空 THINK 输出与保留状态，只读未跑：`tests/unit_test/llada2_uni/test_interleaved.py:154-203`。出处均固定到 `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`。

## 第 6 步 · 按模型顺序放行连续 slot

> **一句话：** 每张 PNG 返回后先填入自己的位置，再启动下一张等待的图片，并按模型顺序放出后面的文字。

### 图上是什么

- **有序 slot** 是模型写出顺序里的一个输出位置。五个持续位置开始时依次是：已发出的文字 71、等待的图片 1、保留的文字 72、等待的图片 2、保留的文字 75。文字 71 已在第 2 步发出，本步不会变蓝。
- 第一次 PNG 转换被拆成几个中间画面。图片 1 先把自己的位置变为 `PNG ready`，并清除活跃 decode；第 2 帧此时仍在等待。下一个画面把第 2 帧移出等待队列，启动 DECODE 2。运行卡上的 `frame_index = 2` 表示第二张图片；它的输入仍是这一帧的六个图像 ID 和同样的图像生成设置。
- 这些内部更新完成后，调用方才收到 `(image 1, text 72)`。图片 1 和文字 72 一起变为已发出，计数从 1 变成 3。图片 2 仍在等待，文字 75 仍被保留，所以放行停在它们之前。
- 第二次 PNG 转换重复同样的规则。中间画面把图片 2 标为就绪并清除 DECODE 2。返回输出是 `(image 2, text 75)`，计数变成 5，decode 结束时等待队列为空。最后两行保留两个 PNG 生产者和三批调用方输出：`[71] · PNG 1 → DECODE 2 → [image 1 + 72]` 与 `PNG 2 → [image 2 + 75]`。

### 公式

$$B_0=(71),\qquad B_1=(I_1,72),\qquad B_2=(I_2,75)$$

$$e:1\xrightarrow{B_1}3\xrightarrow{B_2}5$$

| 符号 | 是什么 | 本步数值 | 从哪来 |
|---|---|---|---|
| $I_1,I_2$ | 图片 1 和图片 2 返回的假 PNG 结果 | 公开 fixture 的 `first` 和 `second` | 两次 DECODE 结果 |
| $B_0$ | 本步之前已经发出的调用方批次 | 文字 71 | 第 2 步的第一次 THINK |
| $B_1$ | PNG 1 返回的调用方批次 | 图片 1，再到文字 72 | 第一段连续就绪位置 |
| $B_2$ | PNG 2 返回的调用方批次 | 图片 2，再到文字 75 | 第二段连续就绪位置 |
| $e$ | 已发出的位置数 | 1、3、5 | 第一个等待位置之前的连续前缀 |

### 代入图上的数

| Decode 转换 | adapter 内部的 decode 与等待状态 | 调用方输出 | 已发出数 |
|---|---|---|---|
| PNG 1 返回 | 清除 PNG 1；第 2 帧离开 `waiting`，启动 DECODE 2 | `(image 1, text 72)` | $1\to3$ |
| PNG 2 返回 | 清除 DECODE 2；`waiting=[]` | `(image 2, text 75)` | $3\to5$ |

DECODE 2 读取第 2 帧的精简快照。`frame_index = 2` 把它连到第 3 个 slot，输入保留第 4 步的六个图像 ID 和图像设置。**从第 3 步带来的值 · 图外：** 这些 ID 是 157184 到 157189。假 PNG 标签 `first` 和 `second` 代表两个公开图片结果，不是本教程真正解码出的文件。

### 实现边界 · 图外

中间卡展示每次 adapter 转换内部的先后，不是额外的调用方结果。adapter 先写入返回图片，清除活跃 decode，再取出等待帧，最后才发布连续就绪的前缀。公开测试还检查第二批之后保留字节数归零；本图用五个已发出位置和空等待队列展示同一可见结果，不另引入字节计数器。

### 接下来

第 7 步把同样五个输出放进响应的 `message.segments`，再用第 0、2、4 个位置得到纯文字 `message.content`。

有序 slot、decode 交接与调用方批次：`sglang_omni/models/llada2_uni/umm.py:79-94,122-199`。adapter 转换后的发布：`sglang_omni/pipeline/umm.py:565-594,648-682`。公开输出元组、DECODE 2 身份与最终空队列，只读未跑：`tests/unit_test/llada2_uni/test_interleaved.py:154-203`。出处均固定到 `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`。

## 第 7 步 · 保留全部 segment，只拼接文字

> **一句话：** 响应保留五个有序 segment，再用第 0、2、4 个位置的文字生成纯文字 content。

### 图上是什么

- 五张持续卡片是第 6 步的公开 fixture 输出。**segment** 是一个已接受的文字或图片输出，带有连续的 `segment_index`。它们的索引 0 到 4、kind 和 data 都不变。
- `message.segments` 从 `pending` 变为按模型顺序排列的五项列表。这个阶段里，五张卡片和字段记录变蓝。图片 1 和图片 2 连数据一起留在列表中。
- 下一阶段选择文字位置 $[0,2,4]$，只有这些卡片变蓝。图片卡片仍留在 `message.segments`，但不向 `message.content` 提供文字。
- 随后 `message.content` 从 `pending` 变为字符串算式 `"71" + "72" + "75" = "717275"`。引号表示字符串；这里的 `+` 是拼接文字，不是数字相加。调用方的 message 同时保留两个字段：五个 segment 和 content `"717275"`。收尾行把本章的准入估算和生成 ID 连到这两个响应字段。

### 公式

$$S=[s_0,s_1,s_2,s_3,s_4]$$

$$C=\operatorname{concat}_{i:\,\mathrm{kind}(s_i)=\mathrm{text}}\mathrm{data}(s_i)$$

| 符号 | 是什么 | 本步数值 | 从哪来 |
|---|---|---|---|
| $S$ | 有序响应 segment | 第 6 步的五个输出 | `UMMCompletionResult.segments` |
| $s_i$ | 从 0 开始计数的第 $i$ 个 segment | 带数据的文字或图片 | `UMMSegment.segment_index` |
| $\mathrm{kind}(s_i)$ | segment 的模态 | `text` 或 `image` | 公开 adapter 输出 |
| $\mathrm{data}(s_i)$ | 留在 segment 中的数据 | `"71"`、图片 1、`"72"`、图片 2、`"75"` | 公开 fixture 与第 6 步 |
| $C$ | 纯文字 `message.content` | `"717275"` | `umm_result_chunk` |

### 代入图上的数

| 索引 | kind | 留在 `message.segments` 的 data | 用于 `message.content` |
|---:|---|---|---|
| 0 | text | `"71"` | 是 |
| 1 | image | 图片 1 | 否 |
| 2 | text | `"72"` | 是 |
| 3 | image | 图片 2 | 否 |
| 4 | text | `"75"` | 是 |

只有三段文字进入拼接：`"71" + "72" + "75" = "717275"`。两张图片仍在五项 segment 列表里，不会变成文字。

### 实现边界 · 图外

本图按第 6 步的输出回放非流式 chat 响应的映射。`umm_result_chunk` 还检查所有 segment 属于同一个 execution，并检查索引连续；execution ID 没有画出。`Client.completion` 保留完整的 segment 数据，返回 `UMMCompletionResult`。chat adapter 把这份列表写进 `message.segments`，把拼接后的文字写进 `message.content`。公开 payload 名 `first` 和 `second` 没有画出；卡片把这两个假 PNG 结果称为图片 1 和图片 2。另一个公开 serving fixture 用 `Drawing.` 和 `Finished.` 断言这两个字段的映射，不混入本例的五个 segment。这里的 `"717275"` 由固定规则和第 6 步公开输出推导，不是服务器运行结果。交错响应的文字不受 stop string 截断。

### 接下来

本章和 visual 部分到此收尾。读者现在可以沿 $3F+2$ 准入、图像 ID、THINK 与 DECODE、decode 排队、有序输出和两个响应字段复述整条链。下一部分从图片编辑开始：第 41 章第 1 步把规则限定在 `/v1/images/edits`，要求一张原图，不收输出尺寸，处理后的原图决定输出网格。

这项指向后续编辑路由的说法使用 `sglang-omni@57ee4bc02f7374133b087ce653362c378c68421e`（`sglang_omni/serve/openai_api.py:491-500,538-550,616-654`），不会改变本章 interleaved fixture 的固定版本。

响应聚合与纯文字拼接：`sglang_omni/client/client.py:225-243,280-342,1068-1115`。segment 与完成结果定义：`sglang_omni/client/types.py:231-255,367-374`。非流式 chat 字段：`sglang_omni/serve/openai_api.py:1083-1139`。公开 fixture 输出，只读未跑：`tests/unit_test/llada2_uni/test_interleaved.py:154-203`。独立的响应映射 fixture，只读未跑：`tests/unit_test/serve/test_umm_serving.py:24-43,100-120,248-255`。出处均固定到 `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`。
