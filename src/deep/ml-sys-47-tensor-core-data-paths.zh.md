## 第 1 步 · 一个公式，三条数据路径

> **一句话：** Ampere、Hopper、Blackwell 都计算 `D = A × B + C`，但矩阵指令读取 A、B、C 的位置不同，保存 D 的位置也不同。

### 图上是什么

- 开场先给出放错位置的后果：一个值放错位置，就会被读成另一个矩阵元素，结果也会算错。手机标题用同一条「放错位置 → 读成另一元素 → 结果出错」链。
- 开场卡片固定逻辑运算：`D = A × B + C`。A、B 是输入的小块数，它们的乘积产生新的结果值。C 是原累计结果，D 是更新后的累计结果。这张地图只改变存储位置，不改变公式和值。
- 三个面板是本章的地图。**Ampere** 是较早的 GPU 代，面板明确写「读取 A、B、C：register」和「写入 D：register」。**Hopper** 是 H100 的 GPU 代，从 register 或 SMEM 读取 A，从 SMEM 读取 B，从 register 读取 C 并写入 D。**Blackwell** 是较新的 GPU 代，常见路径从 SMEM 读取 A、B，从 TMEM 读取 C 并写入 D，随后再把 D 装入 register 做输出处理。
- 存储标签沿用前章的含义。register 是每个 lane 自己的小存储。SMEM 是芯片内共享存储，也是第 46 章搬运 tile 的目的地。TMEM 用 lane 和 column 两个坐标定位，第 44 章第 1 步已经介绍。Blackwell 的脚注限定了地图范围：有些模式改从 TMEM 读取 A。
- 动画每次加入一代 GPU 的记录。蓝色只标当前新增的记录，最后移到收尾算式。手机用较短的三行保留同样的记录和存储定义。减少动态效果时直接显示完整地图。
- 收尾的 Ampere 例子把 `16 × 8` 的结果 tile 记为 128 个值，并把 32 个 lane 解释为 32 个计算单元，再算 `128 ÷ 32 = 每个 lane 4 个结果值`。收尾问题问每个结果值属于哪个 lane，准确坐标规则留给第 2 步。

### 公式和符号

$$D=AB+C$$

$$V=16\times8=128,\qquad L=32,\qquad q=\frac{V}{L}=\frac{128}{32}=4$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $A,B$ | 相乘的两个矩阵 | 图上的固定逻辑运算 |
| $C$ | 与乘积相加的原累计结果 | 图上的 `原累计结果` 标签 |
| $D$ | 更新后的累计结果 | 图上的 $AB+C$ |
| $V$ | Ampere `m16n8k16` 例子的 C/D 值数 | 图上的 $16\times8$ |
| $L$ | 分担这些值的 lane 数 | 一个 Ampere warp 有 32 个 lane |
| $q$ | 每个 lane 持有的 C/D 值数 | 图上的 $V/L=4$ |

### 代入图上的数

| GPU 代 | A 输入 | B 输入 | C 输入 | D 结果 |
|---|---|---|---|---|
| Ampere | register | register | register | register |
| Hopper | register 或 SMEM | SMEM | register | register |
| Blackwell 常见路径 | SMEM | SMEM | TMEM | TMEM，随后装入 register 做输出处理 |

Ampere 预览把 128 个结果值分给 32 个 lane，每个 lane 持有 4 个值：$128\div32=4$。这笔计数描述数据分配，不表示耗时或吞吐量。

### 来源和边界

数据路径来自 [Modern GPU Programming for ML Systems 的「The Evolution of Tensor Core Data Layouts」](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_layout_generations/index.md)，固定 commit 为 `3a24144defa6da03d4ab8a1dfcf513b18007d15f`。文中的三代对照表给出 register、SMEM、TMEM 的位置；Ampere 一节给出 `16 × 8` 的 C/D 形状、32 个 lane 和每个 lane 4 个值。图上的「累计结果」解释来源中的 **accumulator**：C 是输入的 accumulator，D 是更新后的 accumulator。

**不在本步深入展开：** 准确 PTX 操作数、A/B fragment 映射、`ldmatrix`、矩阵 descriptor、异步完成、scale factor 和性能。这些机制需要各自的 slide。本例没有运行指令、kernel、模型或 GPU。

### 接下来

第 2 步留在 Ampere 的 `16 × 8` 结果 tile，推出 lane 5 持有的四个 C/D 坐标：`(1,2)`、`(1,3)`、`(9,2)`、`(9,3)`，再接到 32-lane fragment 地图。
