## 第 1 步 · 相同 prefix 可能聚起长 decode

**一句话。** prefix-maximum routing 能减少重复 prefill，同时也可能把四个长回答全分给同一 worker。

### 图上是什么

- A1–A4 共享一段 6-token 开头，每个还要 8 个 decode 单位。B1–B4 共享另一段 6-token 开头，每个还要 2 个。
- decode 单位是本章构造的回答生成单位，沿用第 17 章的图示时间格，不表示秒。
- prefix maximum 把 A 全分给 worker 0，把 B 全分给 worker 1。请求名字和各自的 decode 长度一起移动。
- 蓝柱计算 decode：worker 0 是 $4\times8=32$，worker 1 是 $4\times2=8$。
- 橙柱按本章的复用规则计算 prefill：每个 worker 先算一段共享的 6-token 开头，再算四个请求各自的 2 个独立 prompt token。
- 较慢的 worker 完成后，这一轮才结束。worker 1 随后空等 $32-8=24$ 个单位。

### 公式与符号

$$D_w=\sum_{r\in w}d_r,\qquad F=\max_wD_w$$

$$P_w=p+\sum_{r\in w}u_r$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $d_r$ | 请求 $r$ 的构造 decode 单位 | 图上 A 为 8，B 为 2 |
| $D_w$ | 分给 worker $w$ 的 decode 总量 | 该 worker 各请求之和 |
| $F$ | 每个 worker 内顺序处理时的完成点 | 最大的 $D_w$ |
| $p$ | 每个 worker 只算一次的共享 prefix 长度 | 构造值 6 |
| $u_r$ | 请求 $r$ 独有的 prompt 长度 | 构造值 2 |
| $P_w$ | 复用 prefix 后 worker $w$ 的 prefill 量 | 左式 |

### 代入图上的数

$$D_0=4\times8=32,\qquad D_1=4\times2=8$$

$$P_0=P_1=6+4\times2=14$$

$$F=\max(32,8)=32,\qquad I_1=32-8=24$$

这里让每个 worker 顺序处理自己的请求，只为不用模拟器也能比较总量。真实 worker 可以采用别的调度。原文给出路由的取舍，没有给这些请求长度或加速比。

### 接下来

下一步列出三种后续选择，分开它们的成本：请求去哪里、权重何时更新、计算图能放多少位置。

来源：固定于 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `Awesome-ML-SYS-Tutorial/rlhf/partial-rollout/readme.md:76`。固定 worker 清单和图示 decode 单位回指第 17 章第 1 步。
