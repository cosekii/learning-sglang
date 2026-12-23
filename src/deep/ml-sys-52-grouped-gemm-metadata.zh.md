## 第 1 步 · 两个 token 产生四条 route

> **一句话：** 每个 token 选择两个 expert，所以两个 token 产生四条 route，原顺序没有按 expert 分组。

### 图上是什么

- 这是新的构造例：`T=2` 个 token，top-k 为 `S=2`。输入 `topk_ids=[[0,1],[1,0]]` 保存 expert 选择。一条 route 是一次 expert 选择。choice 表示一个 token 的第几个选择，卡片写成 `choice 0` 和 `choice 1`。
- token 0 提供 `r0：token 0、choice 0 → E0` 和 `r1：token 0、choice 1 → E1`。token 1 提供 `r2：token 1、choice 0 → E1` 和 `r3：token 1、choice 1 → E0`。每一相读取一条已经保存的 route，不是 token 在动画里新写一条。
- 原 expert 顺序是 `E0、E1、E1、E0`，没有按 expert 分组。最后数出每个 expert 各两条。这些计数决定下一步预留多少行。
- 收尾给出完整交棒：`counts [2,2] → expert_offsets [0,2,4]`，算式是 `0+2=2` 和 `2+2=4`。E0 用第 0–1 行，E1 用第 2–3 行。地图把后续步骤标为待做。蓝色一次只标一条新 route 或计数，收尾也有蓝色标记。reduced-motion 直接显示同一组末相记录。

### 公式 + 符号表

$$R=T\times S,\qquad i=t\times S+s,\qquad c_e=\sum_{i=0}^{R-1}\mathbf{1}[\texttt{topk\_ids}[i]=e]$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $T$ | 输入 token 数 | 构造值 2 |
| $S$ | 每个 token 的 expert 选择数，即 top-k | 构造值 2 |
| $R$ | route 总容量 | $T\times S=4$ |
| $i$ | 展开后的 route 编号 | 图上的 `r0` 到 `r3` |
| $t,s$ | token 编号和 choice 编号 | 每张 route 卡 |
| $e$ | 本地 expert 编号 | 图上的 `E0` 或 `E1` |
| $c_e$ | 选择 expert $e$ 的 route 数 | 数四张卡片 |
| `topk_ids` | 每对 `(token, choice)` 保存的 expert 选择 | 图上的输入行 |
| $\mathbf{1}[\cdot]$ | 条件成立时为 1，否则为 0 | 上面的计数规则 |

### 代入图上的数

| 展开的 route | 推导 | token 和 choice | expert |
|---|---|---|---|
| `r0` | $i=0=0\times2+0$ | token 0、choice 0 | E0 |
| `r1` | $i=1=0\times2+1$ | token 0、choice 1 | E1 |
| `r2` | $i=2=1\times2+0$ | token 1、choice 0 | E1 |
| `r3` | $i=3=1\times2+1$ | token 1、choice 1 | E0 |

因此 $R=2\times2=4$；`r0、r3` 给出 $c_0=2$，`r1、r2` 给出 $c_1=2$。交棒再算 `0+2=2` 和 `2+2=4`，得到 `expert_offsets=[0,2,4]`。这些只是计数和行编号，不是 FLOPs、字节、延迟或实测加速比。

### 出处与边界

实现出处全部固定为 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`：

- `python/sglang/srt/layers/moe/cutlass_w4a8_moe.py:109-132` 从输入张量得到 token 数、top-k 和 hidden 维度。
- `python/sglang/kernels/jit/csrc/moe/cutlass_prepare_moe_input.cuh:17-47` 统计每个 expert 的 route 数，并写入后续使用的两组 problem size。
- `python/sglang/kernels/jit/csrc/moe/cutlass_prepare_moe_input.cuh:48-66` 计算交棒中的 offset。`cutlass_prepare_moe_input.cuh:71-101` 用 `i / topk` 找回 token，本例按整数除法展示。

**不在本步深入展开：**route map、problem size、stride、GEMM 执行、post-reorder、DeepEP、tile 调度、精度和性能。本章只讲标准 CUDA 路径。本例没有运行模型、checkpoint、kernel 或 GPU。

### 接下来

第 2 步沿用同一组计数，展示 `expert_offsets=[0,2,4]` 怎样划出两段打包行区间：E0 拥有 `[0,2)`，E1 拥有 `[2,4)`。
