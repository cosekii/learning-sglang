## 第 1 步 · 长序列的 GAE 计算要数秒

**一句话。** GAE 给每个 token 算一个优势分；在这个长序列例子里，报告的串行扫描耗时 5.935994 秒。

### 图上是什么

- GAE 给每个 token 一个优势分：实际结果减去模型预期。第 6 章第 3 步已经区分整份回答的 reward 和逐 token 的模型分数；本章从这些输入已经存在的地方开始。
- 本例有 256 条序列，每条有 131,072 个 token 位置。两根柱比较同一项 GAE 计算，不比较不同模型或训练轮次。
- 蓝色串行柱为 5.935994 秒，橙色 chunk 256 柱为 0.018390 秒。两柱共用 0–6 秒刻度。
- chunk 256 表示每个小块有 256 个 token 位置。最后的卡片把表中两个时间相除，得到 322.8 倍。

### 公式与符号

$$S=\frac{t_{\mathrm{serial}}}{t_{\mathrm{chunk}}}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $t_{\mathrm{serial}}$ | 报告的串行 GAE 时间 | 公开表格：5.935994 秒 |
| $t_{\mathrm{chunk}}$ | chunk size 256 的报告 GAE 时间 | 公开表格：0.018390 秒 |
| $S$ | 两个 GAE 时间的比值 | 本步计算 |
| $B$ | 报告批次里的序列数 | 公开表格：256 |
| $T$ | 每条序列的 token 位置数 | 公开表格：131,072 |

### 代入图上的数

$$B=256,\qquad T=131{,}072$$

$$S=\frac{5.935994}{0.018390}=322.8\times$$

来源表格在这一行还印有 `x317`。表中展示的两个输入相除得到 322.8，所以舞台保留除法，不采用这个不一致的标记。这些数字只报告 GAE 耗时。原文这里没有给出硬件、重复次数或完整训练耗时。

### 接下来

下一步用四个 token 位置展开串行递推，看看每个结果为什么都要等右边的位置。

来源：固定于 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `Awesome-ML-SYS-Tutorial/rlhf/slime/batch-GAE/ppo-gae-chunk.md:240-254`。对应实现和正确性测试为 `THUDM/slime@aa8d9740cddc3d3b0f155ce2d512121f324ca7d6` 的 `slime/utils/ppo_utils.py` 和 `tests/test_chunked_gae.py`。

## 第 2 步 · 串行 GAE 从右往左算

**一句话。** 每个优势分都包含下一个 token 的优势分，所以串行实现必须先算完右边的结果。

### 图上是什么

- 四个构造输入是 $\delta_0=1$、$\delta_1=2$、$\delta_2=3$、$\delta_3=4$。$\delta$ 是 GAE 使用的一步差值，不是最终优势分。
- 衰减系数 $w=\gamma\lambda=0.5$。顶部递推式是 $A_t=\delta_t+0.5A_{t+1}$，最后一个 token 之后有 $A_4=0$。
- 蓝色结果卡从 $t_3$ 移向 $t_0$。每张新卡保留自己的输入，并显示右侧卡片传过来的优势分。
- 最后是四个 token、四次有依赖的计算。在这个串行版本里，四张卡不能同时得到最终结果。

### 公式与符号

$$\delta_t=r_t+\gamma V_{t+1}-V_t$$
$$A_t=\delta_t+wA_{t+1},\qquad w=\gamma\lambda$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $r_t$ | token $t$ 的 reward 输入 | GAE 定义；未逐个画出 |
| $V_t$ | 模型对 token $t$ 的预期值 | GAE 定义；未逐个画出 |
| $\gamma$ | 下一个预期值的折扣 | GAE 定义 |
| $\lambda$ | GAE 的混合参数 | GAE 定义 |
| $\delta_t$ | 一步差值 | 本步构造：1、2、3、4 |
| $w$ | 传给前一个优势分的衰减系数 | 本步构造：$\gamma\lambda=0.5$ |
| $A_t$ | token $t$ 的优势分 | 上方递推式 |
| $A_4$ | 最后一个 token 之后的优势分 | 边界值：0 |

### 代入图上的数

$$A_3=4+0.5\times0=4$$
$$A_2=3+0.5\times4=5$$
$$A_1=2+0.5\times5=4.5$$
$$A_0=1+0.5\times4.5=3.25$$

这四个 $\delta$ 是构造值，方便手算。实现先由 reward 和 value 算出 $\delta$，再按这个递推式反向计算。舞台从 $\delta$ 开始，只展示依赖关系。

### 接下来

下一步把同一个递推展开成矩阵。矩阵能同时算出四个输出，但权重数量随 $T^2$ 增长。

来源：`Awesome-ML-SYS-Tutorial/rlhf/slime/batch-GAE/ppo-gae-chunk.md:63-94`；`THUDM/slime@aa8d9740cddc3d3b0f155ce2d512121f324ca7d6` 的 `slime/utils/ppo_utils.py:402-423`（`vanilla_gae`）。
