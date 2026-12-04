## 第 1 步 · 各卡工作不均，补格变多

**一句话。** 四个 DP worker 只贡献八行真数据，但最大的本地批次让每张 GPU 的收集缓冲区装进 24 行，其中 16 行是补格。

### 图上是什么

- 这是四个 DP worker 的新构造例，本地行数为 `[6,1,1,0]`。
- 收集缓冲区保存共享 TP 计算前收到的行。蓝格是真激活行，灰格是补格。
- 动画依次显示 rank 0 的六行、rank 1 的一行、rank 2 的一行和 rank 3 的空闲零行。
- 最后一相把每份本地张量补到六行。rank 0 不用补，rank 1 和 rank 2 各补五行，rank 3 补六行。

### 公式与符号

$$L=\max_r n_r,\qquad B=L\times G,\qquad P=B-N$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $n_r$ | rank $r$ 贡献的真数据行数 | 本例构造为 6、1、1、0 |
| $L$ | 每份本地张量补格后的行数 | $\max(6,1,1,0)=6$ |
| $G$ | DP worker 数和收集张量份数 | 四 |
| $N$ | 整个服务的真数据行数 | $6+1+1+0=8$ |
| $B$ | 每张 GPU 的收集缓冲区行数 | $L\times G=24$ |
| $P$ | 这个缓冲区里的补格行数 | $B-N=16$ |

### 代入图上的数

$$L=\max(6,1,1,0)=6,\qquad B=4\times6=24$$

$$N=6+1+1+0=8,\qquad P=24-8=16$$

各卡补格为 $0+5+5+6=16$，与整体减法一致。

### 范围

固定的 scheduler 对 prefill 位置和 decode 请求采用不同计数方式，本步直接给出计数结果。每行字节数、网络流量和耗时都不测量。

### 接下来

第 2 步用已经实现的 round-robin 分配器，让三个新请求形成同样的 `[6,1,1,0]` 布局。

来源：`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/managers/scheduler.py:405-443`、`python/sglang/srt/models/deepseek_v2.py:535-563`；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dp-attention/readme.md:249-273,320-355`。
