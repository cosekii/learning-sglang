## 第 1 步 · 更新调用里藏着等待

**一句话。** 一个按 1B 估算的 bf16 模型约有 2 GB 权重，一次调试花了 7.047 秒替换这些权重。

### 图上是什么

- 训练端已经得到 `weights v1`，也就是新的数字表。接着第 6 章第 8 步，rollout 要等更新完成才使用 v1。
- 左卡推算权重大小和 HBM 带宽对照，右卡把完整 1B 更新与 `q_proj` 张量示例分开。
- 虚线框 `WHOLE CALL` 框住整个更新调用，模型代码本身负责装入 v1。在 `q_proj` 示例中，这组时间对照模型代码本身的操作和整个外部调用。

### 公式与符号

$$B=P\times b,\qquad T_{\text{yard}}=B/BW,\qquad R=T_{\text{full}}/T_{\text{yard}}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $P$ | 保存的权重数值个数 | 按 1B 估算，即 $10^9$ |
| $b$ | 每个权重数值的字节数 | bf16 占 2 字节 |
| $B$ | 权重总字节数 | 本步计算 |
| $BW$ | 只作对照的 HBM 带宽 | 共享 `src/numbers.ts`：3.35 TB/s |
| $T_{\text{yard}}$ | 以该带宽移动 2 GB 的时间 | 本步计算，不是传输预测 |
| $T_{\text{full}}$ | 调试记录里的完整 1B 更新耗时 | 7.047 秒 |
| $R$ | 完整更新耗时除以带宽对照 | 本步计算 |

### 代入图上的数

$$B=1{,}000{,}000{,}000\times2=2{,}000{,}000{,}000\ \text{字节}=2\ \text{GB}$$

$$T_{\text{yard}}=2\ \text{GB}/(3.35\ \text{TB/s})\approx0.000597\ \text{s}\approx0.6\ \text{ms}$$
$$R=7.047\ \text{s}/0.000597\ \text{s}\approx11{,}800$$

7.047 秒是完整 1B distributed 更新的测量。0.001 秒和 0.033 秒属于另一个 `q_proj` 张量示例，只有这组时间才有 $0.033/0.001\approx33$ 倍的舍入比值。`q_proj` 是这个调试示例使用的张量名。HBM 数字只是对照，不是这种传输方式的预测。

### 接下来

控制器知道 rollout 要拿到 v1，还不知道哪条路把 v1 送过去。下一步比较三条路线。

来源：`Awesome-ML-SYS-Tutorial/sglang/latency-accelerate-for-weight-updates/readme.md:556-558,980-1007`；第 6 章第 8 步。

## 第 2 步 · 画出三条路线，再走磁盘路线

**一句话。** 三条路线都能交付同一套 v1 权重，但部署限制不同；磁盘路线可用于 co-locate 或 disaggregated，再让每个推理 worker 装入自己那份。

### 图上是什么

- 三张卡画出备选路线，每张都有 deployment 行。Co-locate 把训练和推理放进同一资源组，disaggregated 把它们分放不同资源组。
- 磁盘卡支持两种部署。卡上的 `checkpoint` 是存好的权重，依次播放三个动作：保存 v1、读取 checkpoint、让每个 worker 装入自己那份。
- 数值路线仅限 disaggregated。位置路线提醒：它的 co-locate 形式可能需要大幅修改 rollout。
- 图下这行解释 `SPMD`：每个 rank 都运行同一程序。原文说 tensor 路线的 co-locate 形式会为了严格 SPMD 而侵入 rollout，并没有说 tensor 路线仅限 disaggregated。
- 第二张和第三张卡只标明传什么。第 3 步和第 4 步再命名并展开它们的机制。
- 三张卡都是蓝色，因为它们都是权重交接路线。部署方式决定一次更新能选哪条。

### 公式与符号

$$c\in\{\text{disk},\text{values},\text{locations}\},\qquad d:\;v1\rightarrow C\rightarrow P_{\text{own}}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $c$ | 一次交接选用的路线 | 三张卡中的一张 |
| $d$ | 磁盘路线的保存、读取和装入顺序 | 磁盘卡 |
| $v1$ | 这条路线交付的权重版本 | 第 6 章第 8 步 |
| $C$ | 存好权重的 checkpoint | 磁盘卡 |
| $P_{\text{own}}$ | 一个推理 worker 装入的部分 | 它自己负责的那部分权重 |

### 代入图上的数

地图有 3 条备选路线，磁盘卡有 3 个顺序动作。本步不新增引擎数量、字节总数或计时，尤其不虚构磁盘耗时。

### 图外实现

固定实现通过 `update_weights_from_disk` 读取 checkpoint，再调用模型的权重加载器。这两个 API 名都没有画上舞台。

### 接下来

下一步展开第二张卡，并把这条路线命名为 distributed：训练 rank 0 在 process group 里广播完整权重张量。

来源：`Awesome-ML-SYS-Tutorial/rlhf/sys-design/readme-1.md:400-409`；`sgl-project/sglang@392e441ad17c78b68638f2d959fcf592d19b4834` 的 `python/sglang/srt/model_executor/model_runner.py:641-694`。

## 第 3 步 · 在 process group 里广播数值

**一句话。** Distributed 通道仅限 disaggregated：它跨不同资源组连接 1 个训练 rank 和推理端的 TP rank，再从训练 rank 0 逐个广播完整权重张量。

### 图上是什么

- Deployment 标签把这条路线限定为 disaggregated；第 2 步已把它定义为训练和推理分放不同资源组。它不能用于 co-locate。
- Process group 是参与这次传输的一组 rank。Rank 是成员编号，不一定对应一个独立的顶层进程。
- `broadcast` 把相同的权重张量数值发给每个成员。橙色是训练发送方，蓝色是推理接收方。TP 1 有一个推理接收方，TP 2 有两个。
- 构造张量 $X=[1,2,3,4]$ 始终保持同一个身份。两个推理接收区起初都是空，随后都收到同一份完整 $X$。
- 随后，同两张接收卡分别保留自己的分片：rank 1 装入 `[1,2]`，rank 2 装入 `[3,4]`。卡上仍写着先收到完整 $X$，所以「收到完整张量」和「装入本地分片」是两个状态。
- 下方顺序对每个权重张量重复：先分配接收空间，从 rank 0 广播完整张量，留下本推理 rank 负责的部分，再装入。

### 公式与符号

$$W=R_{\text{train}}+T$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $R_{\text{train}}$ | 本例提供数值的训练 rank 数 | 1 |
| $T$ | 推理端张量并行 rank 数 | `tp_size` |
| $W$ | 更新 process group 的 `world_size` | 两侧相加 |
| $X$ | rank 卡上的构造广播张量 | 本步画出的四个值 |

### 代入图上的数

$$T=1\Rightarrow W=1+1=2,\qquad T=2\Rightarrow W=1+2=3$$

卡上的构造张量按下面的顺序改变接收区并装入分片：

$$\texttt{rank 1: empty}\rightarrow[1,2,3,4]\rightarrow[1,2]\ \texttt{loaded}$$
$$\texttt{rank 2: empty}\rightarrow[1,2,3,4]\rightarrow[3,4]\ \texttt{loaded}$$

通信组的成员数不表示顶层只有两个或三个进程。四个张量值是为展示缓冲区变化而构造的，不是来源日志里的 checkpoint 内容。

### 接下来

这条通道通过通信组传递权重张量的数值。Tensor 通道改为传句柄，让推理端找到已经拼好的 GPU 张量。

来源：`Awesome-ML-SYS-Tutorial/sglang/latency-accelerate-for-weight-updates/readme.md:232-262,399-412,931-950`；`Awesome-ML-SYS-Tutorial/rlhf/sys-design/readme-1.md:407`；`sgl-project/sglang@392e441ad17c78b68638f2d959fcf592d19b4834` 的 `model_runner.py:696-772`。

## 第 4 步 · 发送指向完整张量的句柄

**一句话。** Tensor 通道先拼好完整参数，把重建句柄交给 SGLang，再由每个推理 rank 重建并装入张量。

### 图上是什么

- 一个 parameter 就是一张权重表。四个橙色训练分片各有 256 行、1024 列，记作 `[256,1024]`。`FULL_TENSOR()` 把它们拼成一个 `[1024,1024]` 张量。
- `serialize` 把位置便签打包，里面有形状、大小和存储位置，没有权重数据本体。接收方怎样获得那块 GPU 内存的访问权限，本步不展开。
- 灰色箭头表示便签交接。SGLang 重建完整张量，`load_weights` 再留下该 rank 负责的部分。蓝色表示这些推理端工作。

### 公式与符号

$$E=r\times c,\qquad E=T\times r_s\times c$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $r,c$ | 完整张量的行数与列数 | 都是 1024 |
| $T$ | 训练分片数 | 本例有 4 块训练分片 |
| $r_s$ | 一个训练分片的行数 | $1024\div4=256$ |
| $E$ | 拼好后的元素总数 | 本步计算 |

### 代入图上的数

$$E=4\times256\times1024=1024\times1024=1{,}048{,}576$$

也就是约 105 万个数。一张 1024×1024 照片有同样多的像素，可以把它想成每个像素对应一个权重数值。这个例子没有指定数据类型，所以图中只数元素，不编字节数。

### 图外实现

固定实现调用 `MultiprocessingSerializer.serialize` 生成 handle tuple，再用 `gather_object` 把这些 tuple 收拢到推理 TP rank 0。每个 SGLang rank 用 `tensor.get(tp_rank)` 选择自己的那一项，然后重建张量。这些 API 名都没有画上舞台。

来源另有一个 SGLang TP 2 布局，选出本地部分后，每个推理 rank 持有 `[512,1024]`。这个形状也没有画上舞台。

### 接下来

一次只拼一个参数，临时占用有边界。若把整套训练模型恢复到 SGLang 旁边，显存仍可能不够，所以 slime 分桶处理权重。

来源：`Awesome-ML-SYS-Tutorial/rlhf/sys-design/readme-1.md:51-60,132-204`；`volcengine/verl@0508af25b66e839772fba8e79d97896bf0d843d3` 的 `verl/workers/sharding_manager/fsdp_sglang.py:160-188`；固定 SGLang 版本的 `model_runner.py:774-792,1464-1479`。

## 第 5 步 · 用 bucket 限制临时占用

**一句话。** 训练权重在训练后先移出 GPU，slime 每次恢复一桶，依次经过 PP/EP broadcast、TP gather、unpad、HF layout、handles、`ray.get` 和 clear，再处理下一桶。

### 图上是什么

- 两幅面板使用相同的 SGLang 和 KV 框，对照旁边放整套训练模型或只放一桶。图形只示关系，不按字节比例绘制。
- 橙色的第 1 桶卡片起初显示源数值和空接收副本。`PP/EP broadcast` 只在需要时执行。PP 把不同层放在不同的流水线并行 GPU 上，EP 把不同专家放在不同的专家并行 GPU 上。广播填满空副本，同一张卡片随即变成每个 rank 的 TP 分片。
- `TP gather` 把这些分片拼起来，同一张卡片变成完整张量，这时还可能有 padding，也就是无用的额外位置。`unpad` 去掉可能存在的 padding。`HF layout` 再把卡片变成带 Hugging Face 名称和权重表布局的转换张量；HF 就是 Hugging Face。
- `handles` 给转换后的张量补上 GPU 位置便签，张量本身仍保留。`ray.get` 等 SGLang 装好这一桶，装入后的状态仍写明转换副本还活着。之后 `clear` 才释放这桶转换后的副本。
- `ray.get` 边界只表示这一桶已装入，不表示服务就绪。末相的顺序汇总同时保留 PP/EP 广播、TP 聚成完整张量、去 padding、Hugging Face 名称和布局、GPU 便签、`ray.get` 与 `clear`。这一桶装好不等于整个更新完成，也不会因此开放生成或证明 HTTP 已就绪。第 6 步另外检查这些门槛。
- 末相显示第 1 桶已清空、第 2 桶在 GPU 上，临时训练权重区仍只有一桶。

### 公式与符号

$$R_{\text{all}}=S+M,\qquad R_{\text{bucket}}=S+b,\qquad b<M$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $S$ | SGLang 权重、KV 等驻留状态的显存占用 | 已有 rollout 分配 |
| $M$ | 同时恢复的整套训练模型的显存占用 | 左图 |
| $b$ | 恢复的一组 bucket 参数的显存占用 | 右图 |
| $R_{\text{all}}$ | 不分桶时的临时驻留总量 | 左图的 $S+M$ |
| $R_{\text{bucket}}$ | 只恢复一桶时的临时驻留总量 | 右图的 $S+b$ |

### 代入图上的数

转换链有 7 个顺序操作，全部作用于第 1 桶，完成后第 2 桶才进入。来源没有给出 $S$、$M$ 或 $b$ 的数值。这里只能说明一次恢复的参数更少，不能编造节省百分比或字节数。面板形状不表示比例。

### 接下来

分桶限制了显存，但参数仍逐个变化。下一步画出更新边界，防止生成过程读到一半旧、一半新的模型。

来源：`Awesome-ML-SYS-Tutorial/rlhf/sys-design/readme-1.md:254-272,280-296,329-395`。

## 第 6 步 · 关闭版本边界后再开始 rollout

**一句话。** 等当前请求结束、每个参数更新完、旧 KV 不能复用并且更新调用结束后，才能恢复 rollout。

### 图上是什么

- 蓝色是完整的 v0 和 v1，红色虚线框里的新旧混合不能用于生成。
- 四个框依次执行：等当前请求结束、更新每个参数、等待完成，再开始第 1 轮。
- v0 产生的缓存属于旧权重。slime 在分桶前重置 prefix cache，另一个 RL 框架 verl 在最后一个参数时请求 flush。

### 公式与符号

$$U=\bigwedge_{i=1}^{n}u_i,\qquad \text{开始 rollout}\Rightarrow U$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $u_i$ | 第 $i$ 个参数已经更新完 | 每个参数的装入边界 |
| $n$ | 需要更新的参数总数 | 被替换的模型 |
| $U$ | 所有必需参数都已更新 | 全部 $u_i$ 的 AND |
| $\bigwedge$ | 对所有参数做逻辑 AND | 本步记号 |

### 代入图上的数

图中不指定参数总数。失败时，弃用部分更新的模型，不能继续 rollout。这条规则不表示图中的实现已经提供崩溃安全事务。

### 接下来

这个边界保证生成不会读到混合版本，却没有说明等待在哪里。下一步给外部调用计时，找出 `ModelRunner` 外面固定的 CPU sleep。

来源：`Awesome-ML-SYS-Tutorial/rlhf/sys-design/readme-1.md:268-287`；`verl/workers/sharding_manager/fsdp_sglang.py:98-135,164-188`；`Awesome-ML-SYS-Tutorial/sglang/latency-accelerate-for-weight-updates/readme.md:451-458,1011-1058`。

## 第 7 步 · 去掉重复 sleep，再做通信 warm-up

**一句话。** 每个张量都有三次 10 ms sleep；去掉它们后，首次通信仍有一笔单独成本，所以调试记录先 warm-up，再计时后续更新。

### 图上是什么

- 四条完整更新柱使用同一秒数比例：保留 sleep 为 7.047 秒，去掉 sleep 为 2.202 秒，warm-up 后 1B 约为 0.5 秒、8B 约为 0.6 秒。
- 中间长条把舍入后的 33 ms 外部调用拆成：`ModelRunner` 内部 1 ms、三次 10 ms sleep、其他舍入时间 2 ms。源码循环让每个张量都支付一次这 30 ms。
- 完整更新少等的 4.845 秒除以 0.030 秒，得到约 161.5 次调用，也就是约 160 次。这是由舍入时间反推的重复次数，不是精确张量数。
- 不做 warm-up 时，第一次更新要支付单独的首次通信成本。做 warm-up 时，通信组建好后先做一次小通信，再开始计时更新。
- `ModelRunner` 是每个推理 rank 上持有模型的代码，`sleep` 是编程设定的暂停。只测内部会漏掉这些暂停。
- 脚注把 CI 解释为自动测试，并保留来源对 barrier 的 `device_ids=[0]` 要求。

### 公式与符号

$$T_{\text{outer}}\approx T_{\text{inner}}+n\,t_s+T_{\text{other}},\qquad S=T_0-T_1,\qquad Q=T_0/T_1,\qquad N=S/(n\,t_s)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $T_{\text{outer}}$ | 整个外部调用耗时 | 舍入为 33 ms |
| $T_{\text{inner}}$ | `ModelRunner` 操作耗时 | 舍入为 1 ms |
| $n,t_s$ | sleep 次数与每次时长 | $3\times10$ ms |
| $T_{\text{other}}$ | 剩余的外部耗时 | 舍入为 2 ms |
| $T_0,T_1$ | 去掉 sleep 前后的完整更新耗时 | 7.047 和 2.202 秒 |
| $S,Q$ | 少等秒数与前后时间比 | 本步计算 |
| $N$ | 大约的更新调用次数 | $S/(3\times0.010\ \text{s})\approx161.5$，约 160 次 |
| $T_{1B},T_{8B}$ | warm-up 后的完整更新 | 调试记录里约为 0.5 和 0.6 秒 |

### 代入图上的数

$$1+3\times10+2=33\ \text{ms}$$
$$S=7.047-2.202=4.845\ \text{s},\qquad Q=7.047/2.202\approx3.20$$
$$N=4.845\ \text{s}/0.030\ \text{s}=161.5\ \text{次调用}\approx160\ \text{次调用}$$
$$T_{1B}\approx0.5\ \text{s},\qquad T_{8B}\approx0.6\ \text{s}$$

这些数字是一位作者在同一调试过程中的舍入测量，161.5 不是精确张量数。来源没有给出精确的 warm-up 时长，也没有给出最后两次测量的普遍加速比。

### 图外测量设置

调试记录在 GPU 计时区域前后调用 `torch.cuda.synchronize()`，让 CPU 计时器等待已排队的工作。这个设置没有画上舞台，也不给图上的 `1 + 30 + 2` 算式增加一项。

舞台写了 warm-up，但没有写它的确切调用。来源在通信组初始化后立即执行 `dist.barrier(device_ids=[0], group=pg)`。barrier 让组内成员等到彼此都到齐，这里用它先做小通信。`device_ids=[0]` 指定使用哪张 GPU，`group=pg` 指定刚建好的通信组。在 CI 自动测试中，省略 `device_ids` 会因设备错误挂住；本地运行没有这个问题。这些是实现细节，不给计时公式增加一项。

### 接下来

去掉重复等待并做好通信 warm-up，并不会缩小训练保存的表。最后一步留下显存问题：这些表装不下时，怎样让每个训练进程只保存一部分？

来源：`Awesome-ML-SYS-Tutorial/sglang/latency-accelerate-for-weight-updates/readme.md:584-605,980-1007,1023-1030,1061-1093`。

## 第 8 步 · 把训练保存的表留给下一章

**一句话。** 权重更新只交付模型参数，训练还要保存梯度和优化器状态；一张 GPU 装不下这些表时，下一章要把它们分开保存。

### 图上是什么

- `weights v1` 是本章传输的模型数字，`gradients` 是修改这些数字的方向。
- 优化器是训练时负责更新权重的部件，优化器状态是它为了后续更新而额外保存的一组表。
- 这三类需要保存的表组成橙框。激活和临时分配也占显存，但本步明确不展开它们，只看 FSDP2 要切分的这些表。
- 三个蓝色虚线 GPU 卡上都只有问号。三张 GPU 只是示例，不是来源指定的数量。本图不回答每份份额怎样选择。

### 公式与符号

$$\mathcal{T}_{\text{saved}}=\{W,G,O\}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $W$ | 模型权重 | 本章的 v1 |
| $G$ | 梯度，即修改权重的方向 | 训练过程 |
| $O$ | 优化器状态，即权重更新器保存的表 | 训练过程 |
| $\mathcal{T}_{\text{saved}}$ | 这三类保存的表，不含激活 | 三者的集合 |

### 代入图上的数

本步不引入新的大小。来源没有为这三类表提供一致的数据类型和大小，所以无法计算总量。

### 接下来

第 8 章用 FSDP2 回答图上的问题：训练时把参数、梯度和优化器状态分到多张 GPU，rollout 前再收齐权重。本章停在这个机制之前。

来源：`Awesome-ML-SYS-Tutorial/rlhf/slime/fsdp/readme.md:16`；`docs/plan-ml-sys.md:27-28`。
