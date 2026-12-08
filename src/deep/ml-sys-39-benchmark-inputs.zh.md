## 第 1 步 · 同一到达计划，两本 token 账

> **一句话：** 同一组四请求 trace 可以带 74 或 96 个发送前 token，因为数据行携带的长度不同。

### 图上是什么

- 橙色卡片保留第 38 章第 3 步的 trace `[0, 500, 1000, 1500] ms`。本章不改变请求何时发送，并设四个请求全部成功。
- 每行数据保存 prompt 文本、输入长度和申请输出长度。X 用四组不同长度，Y 把 `(16, 8)` 重复四次。
- X 有 `8 + 11 + 14 + 16 = 49` 个输入 token，以及 `4 + 6 + 7 + 8 = 25` 个申请输出 token，发送前合计 74。
- Y 有 `4 × 16 = 64` 个输入 token，以及 `4 × 8 = 32` 个申请输出 token，发送前合计 96。
- 底部地图列出后四项机制：选择长度、构造 prompt 文本、筛选数据行、统计返回的输出 token。

### 公式

$$T_{\mathrm{pre}}=\sum_i p_i+\sum_i o_i$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $p_i$ | 第 $i$ 行的输入 token 数 | 该行的 `input` 值 |
| $o_i$ | 第 $i$ 行申请生成的 token 数 | 该行的 `requested` 值 |
| $T_{\mathrm{pre}}$ | 发送前 token 账 | 四行的输入与申请输出之和 |

### 代入图上的数

- X：$49+25=74$ 个 token。
- Y：$64+32=96$ 个 token。
- 到达计划相同，Y 的发送前 token 比 X 多 $96-74=22$ 个。

### 实现边界

固定版 `datasets/common.py:23-41` 的 `DatasetRow` 包含 `prompt`、`prompt_len` 和 `output_len`。`serving.py:1625-1636` 把这些值复制进 `RequestFuncInput`。本步的 `requested` 是生成前对 `output_len` 的白话叫法，还不是服务器报告的输出数；这本账也不表示时间、显存或 FLOP。

### 接下来

下一步用 `random_input_len`、`random_output_len` 和 `random_range_ratio` 推出 X 的长度组合，再把 ratio 设为 1，推出 Y。

## 第 2 步 · ratio 决定长度抽样范围

> **一句话：** `random_range_ratio` 决定随机输入、输出长度的下界；0.5 不会把每行固定为上限的一半。

### 图上是什么

- 配置先给输入上限 16、输出上限 8 和 ratio 0.5。token ID 路径避开文本中的 special-token 调整。
- 输入下界是 8，输出下界是 4。`randint` 不包含 `high` 参数，所以上界仍是 16 和 8。
- X 使用一组构造的抽取结果：输入 `[8, 11, 14, 16]`，输出 `[4, 6, 7, 8]`。
- ratio 设为 1 后，输入只剩 16，输出只剩 8。四个这样的数据行组成 Y。

### 公式

$$\mathrm{low}=\max(\operatorname{int}(\mathrm{full}\times r),1),\qquad \ell\sim\operatorname{randint}(\mathrm{low},\mathrm{full}+1)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $\mathrm{full}$ | 配置的输入或输出上限 | 配置卡上的 16 和 8 |
| $r$ | `random_range_ratio` | X 用 0.5，Y 用 1 |
| $\ell$ | 一次抽到的长度 | 从下界到上限，包含两端 |

### 代入图上的数

- 输入：$\max(\operatorname{int}(16\times0.5),1)=8$，所以可以抽 8 到 16。
- 输出：$\max(\operatorname{int}(8\times0.5),1)=4$，所以可以抽 4 到 8。
- X：$49+25=74$ 个 token。ratio 为 1 的 Y：$64+32=96$ 个 token。

### 实现边界

固定版 `datasets/common.py:58-66` 计算上下界，`datasets/random.py:68-83` 分别抽取输入和输出长度。`serving.py:2447-2452` 的默认 ratio 是 0.0，不是 0.5。这些数组是构造的抽取结果，不是设定 seed 后的运行输出。本步不展开文本模式的 special-token 调整；下一步使用 token ID。

### 接下来

长度字段没有说明 prompt 里放哪些 token ID。下一步把一段 user prompt 重复再截断，凑出 A 抽到的输入长度 8。
