## 第 1 步 · 新增 10 个 token，只有 7 个参与训练

**一句话。** 两个 assistant 消息贡献 7 个 token，一个 tool 消息贡献 3 个，但只有 7 个 assistant token 的 loss mask 是 1。

### 图上是什么

- 第一条 assistant 消息有 5 个符号 ID：两个 reasoning ID `R0 R1` 和三个回答 ID `A0 A1 A2`。
- tool 消息有 `T0 T1 T2`，第二条 assistant 消息有 `B0 B1`。
- 摊平后顺序不变：`R0 R1 A0 A1 A2 T0 T1 T2 B0 B1`，共 10 个 ID。
- loss 行在 assistant ID 下标 7 个 1，在 tool ID 下标 3 个 0。蓝色表示参与模型训练的 token，橙色表示不参与 loss 的工具 token。

### 公式与符号

$$N=N_A+N_T=7+3=10$$
$$m_j=\begin{cases}1&\text{第 }j\text{ 个 token 属于 assistant 消息}\\0&\text{第 }j\text{ 个 token 属于 tool 消息}\end{cases}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $N$ | 这次构造 rollout 新增的 response token | 图上的 10 个符号 ID |
| $N_A$ | assistant token 数 | $2+3+2=7$ |
| $N_T$ | tool token 数 | 3 |
| $m_j$ | 第 $j$ 个 response 位置的 loss mask | assistant 为 1，tool 为 0 |

### 代入图上的数

| 消息 | ID | 数量 | Loss |
|---|---|---:|---|
| 第一条 assistant | `R0 R1 A0 A1 A2` | 5 | `1 1 1 1 1` |
| Tool | `T0 T1 T2` | 3 | `0 0 0` |
| 第二条 assistant | `B0 B1` | 2 | `1 1` |
| 合计 | 10 个 ID | 10 | 7 个 1、3 个 0 |

模型只从这 7 个自己的输出学习。3 个工具 token 仍留在输入上下文里，但 loss mask 为 0。

### 来源边界

这些 ID 是构造符号，不代表真实 tokenizer 会怎样切开这些消息。保留 reasoning ID，是因为后面几步要检查会删除旧 reasoning 的模板。补格和 `position_ids` 已在第 23 章讲过，本章不重复。

### 接下来

第 2 步看分开分词为什么会改变文字接缝处的 ID，即使解码后的文字完全相同。

来源：`verl-project/verl@16662ceff4c90c0893dd2d249965bed94f2a5e1a` 的 `docs/sglang_multiturn/multiturn.rst:43-53` 说明角色对应缺失；`verl/workers/rollout/schemas.py:134-141,153-170` 给出 assistant 和 tool 的 mask 赋值。
