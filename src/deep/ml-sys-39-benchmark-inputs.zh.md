## 第 1 步 · 同一到达计划，两本 token 账

> **一句话：** 一条公开 ShareGPT 记录展示哪些字段会留下；另一组构造行在同一 trace 下带有 74 或 96 个发送前 token。

### 图上是什么

- 顶卡保留第 38 章第 3 步的 trace `[0, 500, 1000, 1500] ms`。本章不改变请求何时发送，并设四个请求全部成功。
- 公开原始行是 `QWJhYvA_0`，不属于 X 或 Y。它有 12 条消息，即 6 轮 human/GPT 对话。第一段 human 文本以 `Summarize…` 开头，第一段 GPT 回答以 `Here are…` 开头。
- 动画把第 0、1 条消息留作一对，其余 10 条不带出。这里的 `first two turns` 指数组里的两条消息，不是两轮完整对话。
- 原始行没有 `tools` 字段。数据集元数据标了 `language: en`，但原始行没有 `language` 字段。这个 loader 不映射这两个字段，返回的二元组也不保留原始 ID。
- `DatasetRow` 保存 human prompt、`prompt_len` 和 `output_len`。GPT 回答经过 tokenizer 得到自然输出长度，回答原文不保存。本轮没有运行 tokenizer，所以图上只写公式，不写这条公开记录的长度。
- X 和 Y 是另一组 constructed random 示例。X 使用四组不同长度，发送前合计 74。Y 把 `(16, 8)` 重复四次，合计 96。底部地图列出后四项机制。

### 公式

$$\mathrm{prompt}=c_0.\mathrm{value},\qquad \mathrm{reference}=c_1.\mathrm{value}$$

$$p=\left|\operatorname{tok}(\mathrm{prompt})\right|,\qquad o_{\mathrm{natural}}=\left|\operatorname{tok}(\mathrm{reference})\right|,\qquad T_{\mathrm{pre}}=\sum_i p_i+\sum_i o_i$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $c_0,c_1$ | 保留的 human 和 GPT 消息 | 原始行 `QWJhYvA_0` 的第 0、1 条 |
| $\operatorname{tok}$ | 所选 tokenizer | 本章没有运行 |
| $p$ | 公开记录 prompt 的 token 数 | 对 `conversations[0].value` 分词 |
| $o_{\mathrm{natural}}$ | 参考答案的 token 数 | 覆盖前对 `conversations[1].value` 分词 |
| $p_i,o_i$ | 构造行 $i$ 的输入与申请输出 token 数 | X 或 Y 行上打印的两个值 |
| $T_{\mathrm{pre}}$ | 发送前 token 账 | 四条构造行的输入与申请输出之和 |

### 代入图上的数

- 原始记录有 $12\div2=6$ 轮对话。loader 保留 $2$ 条消息，去掉 $12-2=10$ 条。
- 本轮没有运行 tokenizer，因此这条公开记录没有实测的 $p$ 或 $o_{\mathrm{natural}}$。
- X：$49+25=74$ 个 token。Y：$64+32=96$ 个 token。到达计划相同，Y 比 X 多 $96-74=22$ 个发送前 token。

### 实现边界

[固定版本的公开 JSON 记录](https://huggingface.co/datasets/anon8231489123/ShareGPT_Vicuna_unfiltered/resolve/192ab2185289094fc556ec8ce5ce1e8e587154ca/ShareGPT_V3_unfiltered_cleaned_split.json)提供 `id`、`conversations`，以及每条消息的 `from` 和 `value`。[同一版本的数据集元数据](https://huggingface.co/api/datasets/anon8231489123/ShareGPT_Vicuna_unfiltered/revision/192ab2185289094fc556ec8ce5ce1e8e587154ca)标为英文。这些是来源事实，不是 tokenizer 的输出。

固定版 `datasets/common.py:112-126` 只返回前两条消息组成的 `(prompt, reference)`。`129-189` 对两段文本分词，再构造 `DatasetRow(prompt, prompt_len, output_len)`。`23-48` 还定义了本图不展开的可选字段，但没有原始 ID、参考原文、多轮、tools 或 language 字段。`serving.py:1625-1636` 把这三个请求值复制进 `RequestFuncInput`。`requested` 指生成前的 `output_len`，不是服务器稍后报告的输出数。发送前 token 不表示时间、显存或 FLOP。

### 接下来

下一步用 `random_input_len`、`random_output_len` 和 `random_range_ratio` 推出另一组构造 X 的长度组合，再把 ratio 设为 1，推出 Y。公开 ShareGPT 记录不会变成 X 或 Y。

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

> **一句话：** SGLang 先按自己的信任选择加载 tokenizer，`random` 再重复 prompt ID，并按抽到的长度切片。

### 图上是什么

- 准备相位倒回第 2 步随机抽长度之前。`run_benchmark` 调用 `get_tokenizer`，后者调用 `AutoTokenizer.from_pretrained`，返回 tokenizer 对象，不是模型权重。
- SGLang 传入 `trust_remote_code=True`，Transformers 文档中的默认值是 `False`。SGLang 已经选择允许，所以 benchmark 不需要另一个 trust CLI flag。所选仓库的自定义 tokenizer 或 config 代码可能在 benchmark 客户端执行，不来自 ShareGPT JSON。
- 未捕获的 tokenizer 加载错误会在构造数据集和发送生成请求前停止，不会退到本例的构造 ID。
- 随后记录相位展示 X/A。真实 `random` 对第一段 user prompt 调用 `tokenizer.encode`。本教程把结果换成 `add 2 and 3` 的构造 ID `[10,20,30]`，没有运行 tokenizer。
- X/A 需要 8 个输入 token。重复次数是 `ceil(8 / 3) = 3`，得到 9 个 ID。前 8 个保持蓝色，第 9 个变成灰色虚线格。
- X/A 的申请输出仍是第 2 步独立抽取的 4。原 assistant 记录的 50 个 token 不会替换这个值。
- 接缝保留 X/A 的 `8 + 4`，再接第 5 步另一组 Y 行的 `16 + 8`。`--tokenize-prompt` 为 `input_ids` 保留 ID；默认 random 模式解码为 `text`。两种模式都会加载 tokenizer。

### 公式

$$
\begin{aligned}
&\operatorname{AutoTokenizer.from\_pretrained}(\\
&\quad \mathrm{tokenizer\_id},\ \mathrm{trust\_remote\_code}=\mathrm{True})\\
&\qquad \rightarrow \mathrm{tokenizer}
\end{aligned}
$$

$$r=\left\lceil\frac{p}{|u|}\right\rceil,\qquad q=(u\times r)[0:p]$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $\mathrm{tokenizer\_id}$ | 为 tokenizer 选择的仓库或本地路径 | 固定版回退链中的 `--tokenizer`、`/model_info`、`args.model` |
| $\mathrm{tokenizer}$ | `random` 使用的 tokenizer 对象 | `benchmark/utils.py` 的 `get_tokenizer` |
| $u$ | 第一段 user prompt 的 token ID | 记录卡上构造的 `[10,20,30]` |
| $p$ | 抽到的输入长度 | 第 2 步中 A 的 8 |
| $r$ | 重复次数 | $\lceil8/3\rceil=3$ |
| $q$ | 最终 prompt ID | 重复出的 9 个 ID 截取前 8 个 |

### 代入图上的数

- $[10,20,30]\times3=[10,20,30,10,20,30,10,20,30]$。
- $q=[10,20,30,10,20,30,10,20]$，所以 $p=8$。
- 输出字段仍是 $o=4$，不是原 assistant 的 50。trust 选择是布尔值，不是 token 数量。

### 实现边界

固定版 `serving.py:2180` 设置请求的 `model_id = args.served_model_name or args.model`。tokenizer 选择是另一条链：`2181-2193` 依次使用 `--tokenizer`、`/model_info` 的 `tokenizer_path` 或 `model_path`、`args.model`。因此 `--served-model-name` 不直接覆盖 tokenizer。`2195-2201` 在 `get_dataset` 前加载 tokenizer，`2220-2246` 才启动 benchmark 请求。此前的 readiness 和 model-info HTTP 调用可能已经发生，所以失败边界是不构造数据集、不发送生成请求，不是没有网络活动。

`benchmark/utils.py:67-85` 处理普通 model/repository-ID 路径，返回 `AutoTokenizer.from_pretrained(tokenizer_id, trust_remote_code=True)`。具体类由所选配置决定；`datasets/random.py:43-64` 接受 `PreTrainedTokenizerBase`。这条路径不在 benchmark 客户端加载模型权重。特殊 `.json`、`.model`、`.gguf` 文件和 `--rust-client` 走其他分支，不在本例范围内。

固定依赖是 Transformers 5.19.0（`python/pyproject.toml:102`）。其 `models/auto/tokenization_auto.py:720-723` 写明 `trust_remote_code=False`，并警告 `True` 会在本地执行所信任的 Hub 代码。`805-811,897-949` 展示 config 加载和动态 tokenizer 选择。SGLang 显式传入 `True`，因此不经过 remote-code 拒绝或询问分支。内部仍可能发生类选择回退，所以台上写**未捕获**的加载错误会停止 benchmark，而不是每个内部 config 错误都必然终止。普通 `get_tokenizer` 调用外没有 SGLang `try/except`。

`datasets/common.py:112-126` 保留前两条消息。`datasets/random.py:95-131` 洗牌记录、读取 `data[0]`、调用 `tokenizer.encode`、重复或截断 ID，再创建 `DatasetRow`。`123-131` 默认把 ID 解码为文本，使用 `--tokenize-prompt` 时保留 ID。`serving.py:2089-2092,2743-2747` 把该 flag 限定到精确的 `--backend sglang`；它控制请求表示，不控制 tokenizer 加载或信任。`random-ids` 是另一条分支，不在本步范围内。

这份构造图不证明某个具体仓库需要 remote code，只展示 SGLang 写死的信任决定及其边界。第 4 步独立的 ShareGPT 路径拒绝 `--tokenize-prompt`；其输出覆盖在过滤前改变申请 `o`，不会产生第 5 步 Y 的实际输出或延迟。

### 接下来

`random` 在 tokenizer 准备后用记录构造 prompt ID。下一步改用 `sharegpt`，看统一输出长度为什么会改变通过过滤的记录。

## 第 4 步 · 一个覆盖值改变入选样本

> **一句话：** 过滤前统一输出长度，可能让不同的第二行入选，也会改变 token 账。

### 图上是什么

- 这里改用另一套独立的构造 ShareGPT 记录集，不再沿用 X/A。构造的原始 ID `raw-A` 到 `raw-F` 分别映射到统一格式 ID A 到 F。两个分支都打印同一映射，所以覆盖看起来不会像换了一条原始样本。洗牌顺序是 A(1,5)、B(6,4)、C(7,4)、D(4,1)、E(3,2)、F(8,2)。
- 每条检查到的记录都用同三条规则：`prompt ≥ 2`、`检查到的 output ≥ 2`，且 `prompt + 检查到的 output ≤ 10`。保留两行即停。覆盖只把 `output_len` 改为 4，prompt 文本、prompt 长度和原始身份都不变。手机上的 `N` 表示原输出，`O4` 表示输出 4。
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

`first_two_sharegpt_turns` 在洗牌前已经丢掉原始 ID。`raw-A` 到 `raw-F` 是构造的教学溯源标签，不是 SGLang 保存的字段。它们让教程里的原始行身份保持可见，实现则只改变 `output_len`。原始参考答案与服务器稍后返回的响应仍是两个不同对象。

### 接下来

数据集提供的是申请输出长度。第 5 步对照服务器报告的 `completion_tokens`，重新计算指标里的 token 分子。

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

第 6 步改用独立的 generated-shared-prefix 构造例，检查 cache key 和复用边界。

## 第 6 步 · 什么时候能复用旧数据行？

> **一句话：** file key 可以复用旧数据行，内存可以复用一份有序 ID 列表，但两者都不检查模型或 ID 是否已经变化。

### 图上是什么

- 这个独立的 GSP 构造例让多条 prompt 共用开头。两组、每组两条 prompt，共生成四行。基础例的输出长度是 5、`GSP ratio = 1`、一轮对话。model-A 使用 tokenizer 类型 A。
- K5 是由设置组成的 file key，其中包括输出长度和 tokenizer 类型。文件名不来自数据行内容，也不来自模型名。输出长度改为 6 后改用 K6。
- 第一次内存未命中会保存排好序的 prompt 可选 ID `[1,2,3]`。换一个 tokenizer 就替换这份唯一驻留的列表。第一次磁盘未命中会把四行写入 K5。下一次相同调用直接读旧行，不调用内存。
- 输出改为 6 会让 K6 磁盘未命中并再次写入，内存则命中。`GSP ratio = 0.5` 可能改变生成长度，却不改文件名，所以不读也不写磁盘。多轮会改变数据行形状，也不进入 key，因此同样绕过。
- model-B 的 tokenizer 类型相同，但 ID 不同。它可能按同一个 key 读到 model-A 的旧行，而这些 ID 可能不适合 model-B。损坏的数据行文件会读取失败，不会自动重建。
- 末相回顾先保留首次内存未命中和磁盘写入，再展示 K5 命中。内存结果只属于 K6 的重新生成，磁盘结果只属于 K5 不生成直接读旧行。ratio 和轮数都不进入 key。台上随后回到 A–D，问 warmup W 是否加入那 88 个 token。

### 公式 · 图外推导

下面的精确字符串来自固定版文件名函数。台上只用 K5 和 K6 作为简称，不打印这些完整字符串。

$$K(o)=\operatorname{concat}(P,o,S)$$

$$P=\texttt{gen\_shared\_prefix\_v2\_7\_2\_2\_4\_3\_}$$

$$S=\texttt{\_PreTrainedTokenizerFast.pkl}$$

$$C=(r=1)\land(n=1)\land\neg s$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $o$ | `gsp_output_len` | 台上的 K5 用 5，K6 用 6 |
| $K(o)$ | 精确的数据行缓存文件名 | 固定版 `get_gen_prefix_cache_path` 应用到这份构造配置；图外推导 |
| $P$ | 输出长度之前的 key 前缀 | 由 seed 7、组数和长度推导；`concat` 表示连接字符串，不是相乘 |
| $S$ | tokenizer 类名后缀 | `_PreTrainedTokenizerFast.pkl`；图外推导 |
| $r$ | `gsp_range_ratio` | 可缓存的运行用 1，台上绕过示例用 0.5 |
| $n$ | `gsp_num_turns` | 台上的一轮对话 |
| $s$ | `gsp_send_routing_key` | 图外示例为 false；若为 true 会绕过磁盘缓存，台上没有这一相位 |
| $C$ | 这次调用能否读写数据行缓存 | 由三条可缓存条件推导，不作为台上数值展示 |

### 代入图上的数

- 两组、每组两条 prompt，得到 $2\times2=4$ 行。K5 的输出长度是 5，K6 是 6。
- 排好序的符号可选 ID 是 $[1,2,3]$，表示 prompt 构造器可选择的 ID，不是真实 tokenizer 的输出。
- 只有绕过相位把 `GSP ratio` 从 1 改为 0.5。第 2 步的 `random_range_ratio` 是另一个数据集上的不同参数。

### 图外推导

- 当 $r=1,n=1,s=\mathrm{false}$ 时，$C=\mathrm{true}$。当 $r=0.5$ 时，$C=\mathrm{false}$，所以即使 K5 已存在也绕过磁盘。
- 精确的 K5 文件名由 `gen_shared_prefix_v2_7_2_2_4_3_5_` 和 `PreTrainedTokenizerFast.pkl` 连接而成。只改输出长度，就得到对应的 K6 结尾 `_6_PreTrainedTokenizerFast.pkl`。

### 实现边界

固定版 `generated_shared_prefix.py:130-165` 用 seed、组数和每组条数、三种长度、非 uniform 分布及其 Zipf alpha、`input_ids`、`ordered`、`fast_prepare` 和 `tokenizer.__class__.__name__` 生成文件名。台上的 `settings` 概括这些字段，`tokenizer 类型` 指类名。`108-127` 的 `load` 接受 `model_id`，但没有把它传给采样函数或文件名。因此，两个模型使用同一个 tokenizer 类名时可能撞 key；文件名不能证明模型或词表内容相同。model-B 的不同 ID 是构造反例，不是真实 tokenizer 对比。

`generated_shared_prefix.py:201-226` 计算缓存路径，并在 `gsp_range_ratio != 1`、`gsp_send_routing_key` 为 true 或 `gsp_num_turns != 1` 时绕过。台上只展示 ratio 和多轮规则，不画 routing-key 分支。可缓存且路径存在时直接返回 `pickle.load`。`361-365` 在生成后写入新的 pickle，台上的 `数据行文件` 就是这个 pickle 文件。这里没有过期检查、内容哈希、schema 校验或“读取失败后重新生成”的分支。输出长度变化会改变 key；第 4 步的 ShareGPT 输出覆盖属于另一个数据集，不进入这个 GSP key。第 2 步的 `random_range_ratio` 只决定 random 长度抽样，不会触发这里的 GSP 绕过。

`datasets/common.py:69-80` 用 `@lru_cache(maxsize=1)` 实现 `get_available_tokens(tokenizer)`。内存 key 是 tokenizer 参数，值是排好序的词表列表。参数变化或进程重启会未命中；下一个 key 还可能替换唯一驻留项。台上的 `新 tokenizer = 新列表` 就是在说这条替换规则。GSP 通过 `81-89` 的 `gen_prompt` 使用这个 helper。第 1–5 步的 random 和 random-ids 分支不用这份内存缓存，本步也不画另一条 Hugging Face 原始文件缓存。

本步的缓存状态和 ID 都是构造的，没有运行 tokenizer、pickle 文件、模型或服务器，也不声称缓存能提速多少。

### 接下来

台上最后回到 A–D，问 warmup W 是否加入那 88 个 token。第 40 章第 1 步回答：W 的 24 个 token 不进入 88 token 的报告。第 2 步推导 2.000 s 报告窗口，第 5 步把四种吞吐率的分子都除以这个窗口。
