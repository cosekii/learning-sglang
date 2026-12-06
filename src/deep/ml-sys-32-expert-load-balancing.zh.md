## 第 1 步 · 一个 expert 承担两倍平均负载

**一句话。** 公开例子给 E10 的负载是 183，为 12 个 expert 平均负载的 2.1 倍。

### 图上是什么

- logical expert 是复制前的一个 expert 编号。12 根柱对应 EPLB README 给出的输入负载估计。
- 估计负载是先前流量形成的工作分数，不是耗时，所以柱子使用负载单位，而不是毫秒。
- 柱子先填满。随后最热的 E10 变红，数值为 183。
- 最后的算式给出 12 个 expert 的平均负载，以及八张 GPU 平分时的理想份额：每张 129.125。理想份额只是比较目标，不是算法保证。

### 公式 + 符号表

$$\bar{w}=\frac{1}{E}\sum_{e=0}^{E-1}w_e,\qquad w_{\mathrm{ideal}}=\frac{1}{G}\sum_{e=0}^{E-1}w_e$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $E$ | logical expert 数 | 输入的 12 个编号 E0–E11 |
| $G$ | GPU 数 | 公开配置中的八张 |
| $w_e$ | logical expert $e$ 的估计负载 | 输入 `weight` 行 |
| $\bar{w}$ | 每个 logical expert 的平均负载 | 总负载除以 $E$ |
| $w_{\mathrm{ideal}}$ | 每张 GPU 的理想均分负载 | 总负载除以 $G$ |

### 代入图上的数

$$\bar{w}=\frac{1{,}033}{12}=86.083\ldots\approx86.1,\qquad \frac{w_{10}}{\bar{w}}=\frac{183}{86.083\ldots}\approx2.1$$

$$w_{\mathrm{ideal}}=\frac{1{,}033}{8}=129.125\approx129.1$$

### 说明

第 29 章第 2–6 步已经展示 token 怎样到 expert 计算再返回，第 31 章第 4 步介绍了给热点 expert 加副本。本步给出 EPLB 将使用的公开负载向量。摆放尚未确定时，不能只用 E10 的数值断定某张 GPU 的总负载。

### 接下来

第 2 步先把 12 个 expert 分成四组，再把整组装到两个节点，此时尚未选择副本。

出处：`deepseek-ai/EPLB@d52c72d5b2f2fb4c41afbf8eb21366820239913d`，`README.md:35-60`；expert 负载不均导致等待的背景见 zero-to-sglang 第 3 部分第 4 章 §4.3。
