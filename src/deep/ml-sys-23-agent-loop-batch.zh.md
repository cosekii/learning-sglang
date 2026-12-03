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
