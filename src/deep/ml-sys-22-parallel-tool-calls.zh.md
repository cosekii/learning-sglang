## 第 1 步 · 串行等待与理想并行

**一句话。** 两个构造调用分别耗时 120 ms 和 80 ms，一个接一个要等 200 ms，理想并行只等 120 ms。

### 图上是什么

- 调用 A 耗时 120 ms，调用 B 耗时 80 ms。两个时长都是构造的教学值。
- SERIAL 面板把 B 排在 A 后，总等待是 $120+80=200$ ms。
- IDEAL OVERLAP 面板让两者同时开始。B 在 80 ms 完成，A 在 120 ms 完成，所以整组在 $max(120,80)=120$ ms 完成。
- 两个面板使用相同的时间起点和刻度。两种构造完成时刻相差 $200-120=80$ ms。

### 公式与符号

$$T_{serial}=T_A+T_B,\qquad T_{overlap}=max(T_A,T_B)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $T_A$ | 调用 A 的时长 | 本例构造：120 ms |
| $T_B$ | 调用 B 的时长 | 本例构造：80 ms |
| $T_{serial}$ | B 等 A 完成后才开始的完成时刻 | 推导：200 ms |
| $T_{overlap}$ | 两者同时开始并主动让出执行权时的完成时刻 | 推导：120 ms |

### 代入图上的数

$$T_{serial}=120+80=200\ \mathrm{ms}$$
$$T_{overlap}=max(120,80)=120\ \mathrm{ms}$$
$$T_{saved}=200-120=80\ \mathrm{ms}$$

80 ms 的差只属于这个理想化例子。这里把解析、编码、调度和资源争用成本都记为 0。真实工具可能阻塞事件循环或争用资源，所以这不是加速承诺。

### 来源边界

串行面板是本章构造的对照，不是 verl 里的另一套实现。固定实现先创建 coroutine 对象，再交给 `asyncio.gather`；后面的步骤展示这条路径和结果顺序。

### 接下来

下一步跟着解析结果进入 `asyncio.gather`，并检查并行调用数上限。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/tool_agent_loop.py:92-102`。

## 第 2 步 · 解析两个调用并检查上限

**一句话。** 解析器按模型输出顺序得到 A 和 B，两者都在本例 `max_parallel_calls = 2` 的上限内。

### 图上是什么

- 模型片段 M1 含有两个工具调用对象。Hermes 解析器按文本顺序读出有效调用，得到列表 `[A,B]`。
- `max_parallel_calls` 限制本轮选取多少个解析结果。本例配置为 2。
- 选中的列表仍是 `[A,B]`；选择过程不按工具时长或完成先后排序。
- loop 为每个选中的调用创建一个 `_call_tool` coroutine 对象，再把两个对象交给 `asyncio.gather`。

### 公式与符号

$$C=tool\_calls[:max\_parallel\_calls]=[A,B]$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $C$ | 本轮 gather 选中的调用 | 固定列表切片；构造 A 和 B |
| `max_parallel_calls` | 一轮最多选取的调用数 | 构造配置：2 |
| A、B | 按模型输出顺序解析的工具调用 | 构造 M1 |

### 代入图上的数

$$|[A,B]|=2=max\_parallel\_calls$$

两个调用恰好都在上限内。解析和数量检查都不执行工具。创建 coroutine 对象本身也不证明工具已经完成或产生了结果。

### 范围 · 未画出

实现使用 `tool_calls[:max_parallel_calls]` 切片。若有第三个解析结果，它会被丢弃，不会排进之后的 gather。本章只画两个都在上限内的调用，不展开格式错误的调用。

### 接下来

两个 coroutine 对象进入 `asyncio.gather`。下一步用同一把构造时间尺，跟随它们的创建、执行和释放。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/tool_agent_loop.py:92-102` 和 `tool_parser.py:82-106`。

## 第 3 步 · gather 让独立等待重叠

**一句话。** `asyncio.gather` 调度两个 coroutine，所以本例 B 在 80 ms 释放，A 在 120 ms 释放。

### 图上是什么

- `asyncio.gather` 把 `_call_tool(A)` 和 `_call_tool(B)` 调度为任务。两者分别进入 `tool.create()`，得到构造实例 ID $i_A$ 和 $i_B$。
- 两条执行柱都从零时刻开始，沿用第 1 步的时间刻度：A 为 120 ms，B 为 80 ms。
- B 先进入 `finally: tool.release(i_B)`，在 80 ms 产生 $R_B$。
- A 在 120 ms 进入 `finally: tool.release(i_A)`，产生 $R_A$。到这里，整组 gather 才完成。
- 只要 tool 和已创建的实例 ID 都存在，无论执行成功还是抛出被捕获的异常，都会进入释放。

### 公式与符号

$$T_{gather}=max(T_A,T_B)=max(120,80)=120\ \mathrm{ms}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $i_A,i_B$ | 每个工具的 `create()` 返回的实例 | 构造 ID |
| $R_A,R_B$ | 成功工具的响应 | 构造输出 |
| $T_{gather}$ | 两个调用都完成的时刻 | 推导：120 ms |

### 代入图上的数

B 比 A 早 $120-80=40$ ms 完成。整组仍需要 120 ms，因为 `gather` 要拿到两个结果。时间线假设每个任务等待时都会主动让出执行权，调度开销为 0。

默认 `BaseTool.create` 返回 UUID，默认 `release` 不做事。子类可以管理真实资源。本章不声称每个工具都分配资源，也不声称 `release` 不会失败。

### 接下来

B 的响应先产生。下一步检查完成顺序和调用顺序，哪一个决定 token 块的顺序。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/tool_agent_loop.py:97-102,136-166` 和 `verl/tools/base_tool.py:46-58,86-92`。

## 第 4 步 · 完成先后不改变记录顺序

**一句话。** 虽然 B 先完成，`gather` 仍返回 `[R_A,R_B]`；本例容量足够，工具块按这个调用顺序一次追加。

### 图上是什么

- 完成列表是 80 ms 的 B，再到 120 ms 的 A。
- `asyncio.gather` 按输入 awaitable 的顺序返回结果：`[R_A,R_B]`，与选中的 `[A,B]` 列表一致。
- loop 把这个有序响应列表交给 `apply_chat_template`，不会在每个调用完成时分别追加。
- 构造 token 块是 `[T_A,T_B]`，每个响应有两个符号 ID。4 个工具 ID 的 response mask 都是 0。
- M1 已占 3 个 response 位置。工具块再加 4 个，$3+4=7<response\_length=12$，通过严格的容量检查。
- 整个 gather 工具块只让 `user_turns` 增加 1，不是每个工具各加 1。

### 公式与符号

$$gather(A,B)=[R_A,R_B],\qquad M_{tools}=[0,0,0,0]$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $R_A,R_B$ | 按调用顺序排列的工具响应 | 固定 `gather` 合约 |
| $T_A,T_B$ | 每个工具响应的两个符号 token ID | 构造：$2+2=4$ 个 ID |
| $M_{tools}$ | 工具块的 loss mask | 固定追加逻辑：4 个 0 |
| `user_turns` | gather 工具消息块的轮数 | 固定递增：$0+1=1$ |

### 代入图上的数

$$used+tool=3+(2+2)=7<12$$

工具块放得下，所以 4 个工具 ID 都以 mask 0 加入 `prompt_ids` 和 `response_ids`。相等时会停止，不追加这个工具块；ML Systems 第 21 章第 4 步已经演示该分支，本章不重放。

[Python 的 `asyncio.gather` 合约](https://docs.python.org/3/library/asyncio-task.html#asyncio.gather)规定了输入顺序。代码不会按完成时间给响应排序。

### 接下来

下一步另起一个失败例：一个调用在兄弟调用成功后抛出异常。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/tool_agent_loop.py:99-121`；严格容量边界见 ML Systems 第 21 章第 4 步。

## 第 5 步 · 一个异常丢弃整个工具块

**一句话。** 在独立失败例中，两个已创建实例都进入 `finally`，但 A 返回的异常使两个工具响应都不编码。

### 图上是什么

- 这是新的构造例，不是第 4 步成功请求的后续相位。B 仍在 80 ms 成功，A 这次在 120 ms 抛出异常。
- B 的成功路径进入 `finally: tool.release(i_B)`，产生 $R_B$。A 的异常被捕获后也进入 `finally: tool.release(i_A)`，因为 $i_A$ 已创建。
- `_call_tool(A)` 把异常作为值返回。按调用顺序汇总的结果是 `[Exception_A,R_B]`。
- `any(isinstance(r, Exception))` 检查让 agent loop 在 `apply_chat_template` 前停止。无论 $R_A$ 还是成功的兄弟响应 $R_B$，都不会变成 token ID。
- M1 的 3 个模型 ID 和对应 mask 1 保留。这个失败例不会再调用第二次模型。

### 公式与符号

$$\exists r\in[Exception_A,R_B]:Exception(r)\Rightarrow \operatorname{break\_before\_tokenization}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $Exception_A$ | `_call_tool(A)` 返回的异常 | 构造执行失败 |
| $R_B$ | 成功的兄弟工具响应 | 构造 B 输出；不追加 |
| M1 | 工具解析前已经追加的模型片段 | 第 2 步：3 个 ID，mask 1 |

### 代入图上的数

本例创建 2 个实例，并尝试释放 2 次。一个响应成功，一个调用失败。追加的工具响应数是 0，所以 M1 后新增的工具 token 数也是 0。

图中只覆盖 `_call_tool` 内捕获的异常。`release` 失败可能逃出该函数，本步不展开。`gather` 默认 `return_exceptions=False`，图中也不声称剩余任务会被自动取消。

### 接下来

下一步回到成功路径，读取完整的模型与工具 mask 记录。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/tool_agent_loop.py:102-113,136-166`。
