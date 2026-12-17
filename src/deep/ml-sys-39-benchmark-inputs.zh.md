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
- X 使用一组构造的抽取结果：A(8,4)、B(11,6)、C(14,7)、D(16,8)。面板把 49 个输入 token 和 25 个申请输出 token 合计为 74。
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

## 第 3 步 · 先重复，再截断 prompt

> **一句话：** `random` 数据集重复 user prompt 的 ID，再按抽到的输入长度切片。

### 图上是什么

- 构造的洗牌记录属于 X/A，包含 user 文本 `add 2 and 3`，用符号 ID `[10,20,30]` 表示。这些不是实际 tokenizer ID。
- X/A 需要 8 个输入 token。重复次数是 `ceil(8 / 3) = 3`，因此得到 9 个 ID。
- 前 8 个 ID 保持蓝色。第 9 个变成灰色虚线格，表示截断把它去掉。
- X/A 的申请输出仍是第 2 步独立抽取的 4。原 assistant 记录的 50 个 token 不会替换这个值。
- 接缝标明 X/A 的 prompt 长度是 8、申请输出是 4，再标明第 5 步改用另一组 Y 行：prompt 长度 16、申请输出 8。

### 公式

$$r=\left\lceil\frac{p}{|u|}\right\rceil,\qquad q=(u\times r)[0:p]$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $u$ | 第一段 user prompt 的 token ID | 记录卡上构造的 `[10,20,30]` |
| $p$ | 抽到的输入长度 | 第 2 步中 A 的 8 |
| $r$ | 重复次数 | $\lceil8/3\rceil=3$ |
| $q$ | 最终 prompt ID | 重复出的 9 个 ID 截取前 8 个 |

### 代入图上的数

- $[10,20,30]\times3=[10,20,30,10,20,30,10,20,30]$。
- $q=[10,20,30,10,20,30,10,20]$，所以 $p=8$。
- 输出字段仍是 $o=4$，不是原 assistant 的 50。

### 实现边界

固定版 `datasets/common.py:112-126` 保留前两轮。`datasets/random.py:95-131` 洗牌记录、读取 `data[0]`、重复或截断 prompt ID，再创建 `DatasetRow`。`serving.py:2089-2092,2743-2747` 把 `--tokenize-prompt` 限定到原生 `sglang` 后端。`random-ids` 走另一条分支，不在本步范围内。第 4 步的独立 ShareGPT 覆盖在过滤前改变申请 `o`，不会产生第 5 步 Y 的实际输出或延迟。

### 接下来

`random` 用记录构造 prompt ID。下一步改用 `sharegpt`，看统一输出长度为什么会改变通过过滤的记录。

## 第 4 步 · 一个覆盖值改变入选样本

> **一句话：** 过滤前统一输出长度，可能让不同的第二行入选，也会改变 token 账。

### 图上是什么

- 这里改用另一套独立的构造 ShareGPT 记录集，不再沿用 X/A。洗牌顺序是 A(1,5)、B(6,4)、C(7,4)、D(4,1)、E(3,2)、F(8,2)。每条统一格式记录都有 prompt 文本、prompt 长度和原输出长度，台上打印后两个长度。
- 每条检查到的记录都用同三条规则：`prompt ≥ 2`、`检查到的 output ≥ 2`，且 `prompt + 检查到的 output ≤ 10`。保留两行即停。覆盖只把检查到的 output 设为 4。手机上的 `N` 表示原输出，`O4` 表示输出 4。
- 原输出分支按 A 到 E 的顺序检查。A 太短，B 保留，C 超限，D 太短，E 补足第二行。随后 F 标为未检查，因为扫描已经停止。
- 覆盖分支随后按 A 到 D 的顺序检查。A 仍太短，B 仍是第一行，C 仍超限，D 满足 `4 + 4 ≤ 10`。E、F 都未检查。
- 最终两个面板保留所有检查结果和两本账：B、E 合计 15，B、D 合计 18。未检查行不会生成 `DatasetRow`，也没有 request replay。

### 公式

$$\operatorname{keep}(r)\iff p_r\geq2\ \land\ o_r\geq2\ \land\ p_r+o_r\leq C$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $p_r$ | 候选 $r$ 的 prompt 长度 | 该候选行上的第一个数 |
| $o_r$ | 原输出长度或覆盖后的输出长度 | 原输出看该行第二个数；覆盖后若检查该行就取 4，手机的 `O4` 标签也说明这条规则 |
| $C$ | 上下文上限 | 台上合计规则里的 10 |

### 代入图上的数

- 原输出：B 是 `(6,4)`，E 是 `(3,2)`，所以输入为 9，输出为 6，合计 15。
- 覆盖后：B 是 `(6,4)`，D 是 `(4,4)`，所以输入为 10，输出为 8，合计 18。
- F 是 `not checked`，不是 `filtered`。原输出分支在 E 后停止；覆盖分支在 D 后停止，所以 E、F 都未检查。

### 实现边界

固定版 `datasets/sharegpt.py:55-86` 洗牌并调用过滤函数。`datasets/common.py:129-189` 在长度检查前应用可选的输出覆盖，并在达到 `num_prompts` 后停止。ShareGPT 的输出覆盖值若提供，至少为 4。`sharegpt.py:29-39` 拒绝 `--tokenize-prompt`；本例排除 chat template 和 suffix，因为它们会改变 prompt 长度。

### 接下来

数据集提供的是申请输出长度。最后一步对照服务器报告的 `completion_tokens`，重新计算指标里的 token 分子。

## 第 5 步 · 同一组响应，两本指标账

> **一句话：** 同一组四个响应给出 88 个返回 token 和 410 ms 平均 E2E；只有 token 速率除以 2.000 s 报告窗口。

### 图上是什么

- Y 来自 random ratio 1，不来自第 4 步独立的 ShareGPT 记录集。A–D 每行都有 prompt 16 和申请输出 8。本例通过 `--disable-ignore-eos` 设置 `ignore_eos = false`，所以生成可能提前停止。四个响应都成功，warmup W 不计入。
- 每行报告 `c = completion_tokens` 和 `L = E2E = done − start`。A–D 分别给出 `(c, L) = (8, 320)、(3, 620)、(8, 360)、(5, 340)`。
- token 账从 `64 输入 + 32 申请 = 96` 变为 `64 输入 + 24 实际 = 88`。只数输出的分子是 24。
- 平均 E2E 是 `(320 + 620 + 360 + 340) ÷ 4 = 1,640 ÷ 4 = 410 ms`。报告窗口是 `D = 1,840 + 160 = 2,000 ms`，所以 `D ≠ 410 ms`。
- 总吞吐是 `88 ÷ 2.000 s = 44 token/s`。手机保留四张卡：申请到实际的变化、平均值、报告窗口和速率。

### 公式

$$T=\sum_{i=1}^{4}(p_i+c_i),\qquad L_i=\mathrm{done}_i-\mathrm{start}_i,\qquad \bar L=\frac{1}{4}\sum_{i=1}^{4}L_i,\qquad R=\frac{T}{D}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $p_i$ | 成功请求 $i$ 的实测输入 token 数 | Y 每行固定的 prompt 长度 16 |
| $c_i$ | 该响应报告的 `completion_tokens` | 表中的 8、3、8、5 |
| $L_i$ | 一个响应的 E2E 延迟 | 它的 done 时刻减去实际 start 时刻 |
| $D$ | 完整报告窗口，单位是秒 | 收齐用了 1,840 ms，客户端收尾再用 160 ms，合计 2.000 s |
| $T$ | 总 token 吞吐的分子 | A–D 的输入加实际输出，本例为 88 |
| $R$ | 总 token 吞吐 | $T/D = 44$ token/s |

### 代入图上的数

- 每个响应的 token 合计：A 是 $16+8=24$，B 是 $16+3=19$，C 是 $16+8=24$，D 是 $16+5=21$。合计 $24+19+24+21=88$。
- 申请输出是 $4\times8=32$，发送前账是 $64+32=96$。实际输出是 $8+3+8+5=24$，所以返回后账是 $64+24=88$。
- 延迟合计 $320+620+360+340=1,640$ ms，平均 E2E 是 $1,640÷4=410$ ms。
- gather 在 1,840 ms 收齐，客户端再花 160 ms 收尾，所以 $D=2,000$ ms $=2.000$ s。
- 总吞吐是 $88÷2.000=44$ token/s。平均 E2E 不是它的分母。

### 图外推导

- 第 40 章第 2 步补出客户端收尾的时间戳：进度条在 1,900 ms 关闭，服务器信息在 2,000 ms 返回，因此 160 ms 是 $60+100$。本步台上只写 $1,840+160$。
- 第 40 章第 5 步还给出输出吞吐 $24÷2.000=12$ token/s。本章台上只画总吞吐。

### 实现边界

固定版 `serving.py:687-705` 把 `output_len` 作为 `max_new_tokens`，并控制 `ignore_eos`。默认忽略 EOS（`serving.py:2577-2582`）；本例显式改变这个设置。`serving.py:725-728,755-800` 用原生 `meta_info.completion_tokens` 更新输出长度，`serving.py:751,799` 记录每个响应的延迟。`serving.py:1162-1201,1268-1302` 筛选成功响应、汇总 token、用 `dur_s` 计算速率，并根据每个响应的延迟计算 `mean_e2e_latency_ms`。`serving.py:1663-1698` 关闭进度条、获取服务器信息，然后才设置 `benchmark_duration` 并调用 `calculate_metrics`（`1689-1698`）。在这份构造记录里，用实际输出替换申请输出只改变分子，不改变已经固定的窗口；另一次运行可能同时改变两者。第 4 步的独立 ShareGPT 覆盖只改过滤前的申请输出，不改 `c`、`L` 或 `D`。本轮没有运行服务器或 tokenizer。

### 接下来

第 40 章第 1 步把 warmup W 排除在正式响应之外。第 2 步推导同一个 2.000 s 报告窗口，第 5 步再把四个分子都除以它。agentic trace、其他数据集、tokenizer 对比和缓存收益不展开。
