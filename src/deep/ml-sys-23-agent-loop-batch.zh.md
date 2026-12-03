## 第 1 步 · 两个 loop 合成一个 worker batch

**一句话。** 两个请求各走一个 AgentLoop，8 个真实 token 放进 12 格的矩形 batch，需要 4 个补格。

### 图上是什么

- 请求 r0 的 prompt ID 是 `P0 P1 P2`，response ID 是 `A0 T0 A1`，两边各有 3 个真实 token。
- 请求 r1 的 prompt ID 是 `Q0`，response ID 是 `B0`，两边各有 1 个真实 token。
- 每个请求有自己的 AgentLoop。`asyncio.gather` 等两个输出都就绪；这张图不表示计时结果。
- 配置的 prompt 和 response 长度都是 3。两行因此需要 $2\times3+2\times3=12$ 格。
- 8 格放真实 ID，另外 4 格是补格，让每一行都有相同形状。

### 公式与符号

$$C=B(P+R)=2(3+3)=12$$
$$C_{pad}=C-N_{real}=12-8=4$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $B$ | 这个 worker batch 里的请求数 | 构造的 r0 和 r1 |
| $P$ | 配置的 `prompt_length` | 本例构造：3 |
| $R$ | 配置的 `response_length` | 本例构造：3 |
| $C$ | batch 里的 prompt 加 response 格数 | $B(P+R)$ |
| $N_{real}$ | 真实 prompt 加 response token 数 | $3+1+3+1=8$ |
| $C_{pad}$ | 补格数 | $C-N_{real}$ |

### 代入图上的数

| 请求 | 真实 prompt | 真实 response | 补后的 prompt 格数 | 补后的 response 格数 |
|---|---:|---:|---:|---:|
| r0 | 3 | 3 | 3 | 3 |
| r1 | 1 | 1 | 3 | 3 |
| 合计 | 4 | 4 | 6 | 6 |

整个 batch 有 12 格，其中 8 格是真实 token，4 格是补格。「矩形」只说两行格数相同，不表示补格也装有信息。

### 来源边界

ID 和长度都是构造值。舞台只展示任务创建和汇总，不表示实际耗时。后面几步分别讲补格方向、拼接和 position ID。

### 接下来

第 2 步从左侧补齐 prompt，并把两个补格的 prompt attention 标成 0。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/agent_loop.py:237-321,323-385`；固定于 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/code-walk-through/readme-6.md:437-496,534-596`。

## 第 2 步 · prompt 从左侧补格，再标 mask

**一句话。** worker 把两个补格放在 Q0 前，并把这两格的 prompt attention 标成 0。

### 图上是什么

- `padding_side = left` 表示补格放在真实 prompt token 前面。
- r0 已有 3 个 prompt ID，所以这一行仍是 `P0 P1 P2`，不用补格。
- r1 起初只有 `Q0`。补完后是 `p p Q0`，Q0 位于三列中的最后一列。
- 对应的 `prompt_attention_mask` 两行是 `1 1 1` 和 `0 0 1`。1 表示真实 prompt token，0 表示补格。
- $p$ 是 tokenizer 的填充 ID，不假设它的数值等于 0。

### 公式与符号

$$prompt\_ids_r=[\underbrace{p,\ldots,p}_{P-|prompt_r|}]\mathbin{+\!\!\!+}prompt_r$$
$$a^{prompt}_{r,j}=\begin{cases}0&j<P-|prompt_r|\\1&\text{其他位置}\end{cases}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $prompt_r$ | 请求 $r$ 的真实 prompt ID | 第 1 步的构造行 |
| $P$ | 配置的 prompt 长度 | 3 |
| $P-|prompt_r|$ | 请求 $r$ 的左侧补格数 | r0 为 0，r1 为 2 |
| $a^{prompt}_{r,j}$ | 第 $r$ 行第 $j$ 列的 prompt attention | 真实 token 为 1，补格为 0 |

### 代入图上的数

| 请求 | $P-|prompt_r|$ | `prompt_ids` | `prompt_attention_mask` |
|---|---:|---|---|
| r0 | $3-3=0$ | `P0 P1 P2` | `1 1 1` |
| r1 | $3-1=2$ | `p p Q0` | `0 0 1` |

从左侧补格不会复制 Q0，也不会把它移到另一行。Q0 落在 prompt 的最后一列，第 4 步会在它右边接上 response。

### 接下来

第 3 步从另一侧补齐 response，再把原始 response mask 乘以 response attention。这样即使 $p\ne0$，补格的最终 mask 也是 0。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/agent_loop.py:323-351`。worker 设置 `self.tokenizer.padding_side = "left"`，使用 `padding="max_length"` 和配置的 prompt 长度。

## 第 3 步 · response 从右侧补格，再把补格 mask 清零

**一句话。** worker 把两个补格放在 B0 后，再把原始 response mask 乘以 response attention，让两个补格的最终 mask 都变成 0。

### 图上是什么

- `padding_side = right` 把补格放在真实 response ID 后面。
- r0 保持 `A0 T0 A1`；原始 response mask 是 `1 0 1`，因为 T0 是工具 token，另外两个是模型 token。
- r1 从 `B0` 变成 `B0 p p`。原始 mask 变为 `1 p p`，response attention 是 `1 0 0`。
- 逐项相乘后，r1 的最终 mask 是 `1 0 0`。r0 的最终 mask 仍是 `1 0 1`。
- 蓝色表示模型 token，橙色表示工具 token，灰色虚线表示补格。补好的 ID 行和原始 mask 行都用 $p$ 表示填充 ID。

### 公式与符号

$$response\_ids_r=response_r\mathbin{+\!\!\!+}[\underbrace{p,\ldots,p}_{R-|response_r|}]$$
$$m_{r,j}=r_{r,j}a^{response}_{r,j}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $response_r$ | 请求 $r$ 的真实 response ID | 第 1 步 |
| $R$ | 配置的 response 长度 | 3 |
| $r_{r,j}$ | 补齐后的原始 response mask | 模型 1、工具 0、补格 $p$ |
| $a^{response}_{r,j}$ | response attention | 真实 response 为 1，补格为 0 |
| $m_{r,j}$ | 最终 `response_mask` 的一项 | worker 相乘 |

### 代入图上的数

| 请求 | `response_ids` | 原始 mask | Attention | 最终 mask |
|---|---|---|---|---|
| r0 | `A0 T0 A1` | `1 0 1` | `1 1 1` | `1 0 1` |
| r1 | `B0 p p` | `1 p p` | `1 0 0` | `1 0 0` |

r1 的第一个补格得到 $m_{r,1}=p\times0=0$，第二个补格也一样，不依赖 $p=0$。

**图外推导：** 即使填充 ID 是 9，原始值 9 也会得到 $9\times0=0$。

### 接下来

第 4 步沿每一行拼接补好的 prompt 和 response，同时展示 `input_ids` 与拼好的 attention mask。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/agent_loop.py:352-374`。worker 从右侧补齐 response，单独补齐原始 response mask，断言形状相同，再乘以 `response_attention_mask`。

## 第 4 步 · 把 prompt 和 response 沿每一行拼接

**一句话。** 拼接把 response 紧跟在自己的 prompt 后，两个请求都得到 6 格的 `input_ids` 和 `attention_mask`。

### 图上是什么

- `torch.cat(..., dim=1)` 沿已有行拼接各列，不会把 r0 和 r1 混在一起。
- r0 把 `P0 P1 P2` 和 `A0 T0 A1` 拼成 `P0 P1 P2 A0 T0 A1`，attention 是 `1 1 1 1 1 1`。
- r1 把 `p p Q0` 和 `B0 p p` 拼成 `p p Q0 B0 p p`，attention 是 `0 0 1 1 0 0`。
- 前 3 列是补好的 prompt，后 3 列是补好的 response。
- 两个输出张量的形状都是 $2\times(3+3)=2\times6$。

### 公式与符号

$$input\_ids_r=prompt\_ids_r\mathbin{+\!\!\!+}response\_ids_r$$
$$a_r=a^{prompt}_r\mathbin{+\!\!\!+}a^{response}_r$$
$$[B,P]\mathbin{+\!\!\!+}[B,R]\rightarrow[B,P+R]=[2,6]$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $input\_ids_r$ | 请求 $r$ 拼好的 token ID | 先 prompt 列，再 response 列 |
| $a_r$ | 请求 $r$ 拼好的 attention | 先 prompt attention，再 response attention |
| $[B,P]$ | 拼接前的一种 batch 形状 | 2 行、3 个 prompt 列 |
| $[B,R]$ | 另一种输入形状 | 2 行、3 个 response 列 |
| $[B,P+R]$ | 拼好的形状 | 2 行、6 列 |

### 代入图上的数

| 请求 | `input_ids` | `attention_mask` |
|---|---|---|
| r0 | `P0 P1 P2 A0 T0 A1` | `1 1 1 1 1 1` |
| r1 | `p p Q0 B0 p p` | `0 0 1 1 0 0` |

Q0 仍在第 2 列，紧跟第 3 列的 B0。两个左侧 prompt 补格和两个右侧 response 补格都留在原来的请求行里。

### 接下来

第 5 步计算 `(attention_mask.cumsum(dim=1) - 1) * attention_mask`，从拼好的 attention 推出 position ID，并把所有补格的位置编号清零。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/agent_loop.py:375-379`。两次 `torch.cat` 都沿 `dim=1` 拼接 ID 和 attention。

## 第 5 步 · 把 attention 算成 position ID

**一句话。** 累计 attention 数出真实 token，减 1 后再乘 attention，让真实 token 的位置连续、所有补格的位置为 0。

### 图上是什么

- `cumsum` 是累计求和。每一格都把这一行到目前为止的 attention 加起来。
- r0 的 attention 是 `1 1 1 1 1 1`，累计值是 `1 2 3 4 5 6`，position ID 是 `0 1 2 3 4 5`。
- r1 的 attention 是 `0 0 1 1 0 0`，累计值是 `0 0 1 2 2 2`，position ID 是 `0 0 0 1 0 0`。
- Q0 的位置是 0，B0 的位置是 1。两个请求的 4 个补格都因为 attention 为 0，得到位置 0。
- 位置计算只看 attention，不看 tokenizer 的填充 ID 数值。

### 公式与符号

$$c_{r,j}=\sum_{k=0}^{j}a_{r,k}$$
$$position_{r,j}=(c_{r,j}-1)a_{r,j}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $a_{r,k}$ | 第 $r$ 行第 $k$ 列的联合 attention | 第 4 步 |
| $c_{r,j}$ | 到第 $j$ 列为止的真实 token 数 | `attention.cumsum(dim=1)` |
| $position_{r,j}$ | 同一格的 position ID | $(c_{r,j}-1)a_{r,j}$ |
| $k$ | 纳入累计值的列 | $0\leq k\leq j$ |

### 代入图上的数

r0 很直接：$(1-1)\times1=0$，$(2-1)\times1=1$，一直算到位置 5。r1 还要核对补格：

| ID | Attention $a$ | 累计值 $c$ | $(c-1)a$ |
|---|---:|---:|---:|
| p | 0 | 0 | 0 |
| p | 0 | 0 | 0 |
| Q0 | 1 | 1 | 0 |
| B0 | 1 | 2 | 1 |
| p | 0 | 2 | 0 |
| p | 0 | 2 | 0 |

第一个补格算 $(0-1)\times0=0$，最后一个补格算 $(2-1)\times0=0$。累计值不增加时，真实 token 的位置仍按已见数量计算；补格再乘 attention 0 归零。

### 收尾

智能体基础设施部分到此结束。worker 得到两个矩形行：左侧补齐的 prompt、右侧补齐的 response、拼好的 ID 和 attention，以及按真实 token 数算出的 position ID。下一部分独立讲多轮分词：第 24 章第 1 步先分开 assistant 和 tool token，再设置 loss mask。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/agent_loop.py:375-385`。位置计算公式是 `(attention_mask.cumsum(dim=1) - 1) * attention_mask`。
