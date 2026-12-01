## 第 1 步 · 不等长回答多出 3 个填充格

**一句话。** 三条回答共有 9 个真实 token，排成四列的矩形批次需要 12 格，因此多出 3 个填充格。

### 图上是什么

- A、B、C 三行分别有 2、3、4 个真实回答 token。蓝格保留行内身份，例如 A0 和 A1。
- 横轴是回答中的位置。三行移到共同的列上，下方括号标出 $T=\max(2,3,4)=4$。
- 灰色虚线格是 padding，也就是为了让每行都长到 $T$ 而后补的格子。A 补两格，B 补一格，C 不用补。
- 计数按单个输入 tensor 计算，不把 reward 和 value 两个 tensor 合起来。最后的账是 $9+3=12$ 格。

### 公式与符号

$$B=n,\qquad T=\max(L_0,\ldots,L_{n-1})$$
$$N_{\mathrm{real}}=\sum_{i=0}^{n-1}L_i,\qquad N_{\mathrm{batch}}=B T,\qquad N_{\mathrm{pad}}=N_{\mathrm{batch}}-N_{\mathrm{real}}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $n$ | 回答列表的数量 | 本例构造：3 |
| $L_i$ | 第 $i$ 条回答的真实长度 | 本例构造：2、3、4 |
| $B$ | 批次的行数 | 列表数量 |
| $T$ | 矩形批次的共同长度 | 最长回答的长度 |
| $N_{\mathrm{real}}$ | 单个输入 tensor 的真实格数 | 各长度之和 |
| $N_{\mathrm{pad}}$ | 单个输入 tensor 的填充格数 | 矩形格数减真实格数 |

### 代入图上的数

$$B=3,\qquad T=\max(2,3,4)=4$$
$$N_{\mathrm{real}}=2+3+4=9$$
$$N_{\mathrm{batch}}=3\times4=12,\qquad N_{\mathrm{pad}}=12-9=3$$

这个构造批次非空，每条回答的长度也都大于 0。固定 wrapper 没有为空批次定义可用的 `max(response_lengths)` 缺省值，本章不自行补一个。

### 接下来

下一步给两个输入 tensor 的三个空格填数，并展示 wrapper 在哪里调用一次合批 GAE。

来源：`THUDM/slime@aa8d9740cddc3d3b0f155ce2d512121f324ca7d6` 的 `slime/utils/ppo_utils.py:321-355`。把逐回答扫描改成补零合批的历史动机，也见固定于 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `Awesome-ML-SYS-Tutorial/rlhf/slime/batch-GAE/ppo-gae-chunk.md:28-43`。
