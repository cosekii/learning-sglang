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
