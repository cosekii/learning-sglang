## 第 1 步 · 请求结束了，有个数却不回来

**一句话。** 500 条带图请求全部结束后，allocated 回到 145 GB 基线；但不定期回收时，reserved 总量一直涨。

### 图上是什么

- 水平的虚线是请求来之前的基线：一张 B200 上的 145 GB。
- 蓝线是 allocated：此刻 tensor 真正占用的字节。橙线是 reserved：caching allocator 的池子从驱动手里拿到的总量。reserved 至少等于 allocated；池子把释放的字节留着复用，不还回驱动。
- 500 条带图请求同时到达，两条线都陡增 30 GB：图像处理把图片变成 tensor，这部分显存不归任何 KV 预算管。
- 请求全部结束后，两条曲线里 allocated 都回到基线。每秒回收的那次，reserved 也回来了；不回收的那次，橙色虚线一直涨。这条 B200 曲线没有记录进程被杀。
- 另一个 multi-turn 业务案例确实到了 OOM：显存分配失败，因为碎片间没有足够大的连续空间。这个结果属于标出来的另一个案例，不是这条曲线的终点。

### 公式与符号

$$\Delta M_{\text{alloc}}=0,\quad \Delta M_{\text{res}}>0 \;\Rightarrow\; \text{有东西占着池子不放}$$

| 符号 | 含义 | 来源 |
|---|---|---|
| $M_{\text{alloc}}$ | allocated：存活 tensor 占用的字节 | 图上蓝线 |
| $M_{\text{res}}$ | reserved：池子从驱动拿到的总量 | 图上橙线 |
| $\Delta$ | 请求结束后相对基线的变化 | 本步 |

### 代入图上的数

高峰是同时发出的 500 条请求，每条 3 张 720p 图片：峰值 +30 GB。基线是 B200 上约 145 GB。这些是公开实验的报告数值；曲线是概括，不是重新逐点测量。

### 接下来

总数只能说显存少了，说不出是哪块 tensor 占着。下一步挑能叫出 tensor 名字的工具，并看清它为什么只盯一个进程。

出处：<code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>，`torch/mem-snapshot/readme.md:466-493`；池子行为见第 22-31 行。

## 第 2 步 · 一个进程，或整卡

**一句话。** `memory_summary` 和 `_dump_snapshot` 都只看调用它的进程；`list_gpu_processes` 才列出使用整张 GPU 的进程。

### 图上是什么

- 大框是一张 GPU 卡（rank）。里面四个进程：verl 的 FSDP worker，以及一个 SGLang engine 启动的三个进程：scheduler、tokenizer manager、detokenizer manager。显存大头在 scheduler 手里。
- 橙色虚线圈是在 scheduler 里调用 `torch.cuda.memory_summary`。它只给 scheduler 这个进程的 caching allocator 总数，不给其他进程的总数，也叫不出 tensor 名字。
- 蓝圈是在 worker 里调用 `torch.cuda.memory._dump_snapshot`。它记录 worker 进程里 tensor 的创建、大小、销毁和创建栈，一块 scheduler 的 tensor 也不会有。
- 深色虚线圈是 `torch.cuda.list_gpu_processes`。它通过 NVML（GPU 驱动的进程监视器）列出使用这张 GPU 的进程及各自显存，不列 tensor 调用栈。

### 公式与符号

$$S_{\text{summary}}=\{\text{scheduler}\},\quad S_{\text{snap}}=\{\text{worker}\},\quad S_{\text{list}}=\{\text{使用这张 GPU 的进程}\}$$

| 符号 | 含义 | 来源 |
|---|---|---|
| $S_{\text{summary}}$ | `memory_summary` 看到的东西 | scheduler 外的橙圈 |
| $S_{\text{snap}}$ | `_dump_snapshot` 看到的东西 | worker 外的蓝圈 |
| $S_{\text{list}}$ | `list_gpu_processes` 看到的东西 | 整卡外的深圈 |

### 代入图上的数

一个 SGLang engine 就是三个进程：带 tokenizer manager 的主进程、scheduler、detokenizer manager。verl 的 FSDP worker 进程里启动这个 engine，所以 worker 和 scheduler 不在一个进程。舞台只画这四张进程卡，不编造任何一张卡的显存数。

### 接下来

选对工具还不够：不让它开始录，它什么都不记。下一步开录像、照跑、存出查看器能画的文件。

出处：<code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>，`torch/mem-snapshot/readme.md:168,172` 说明进程分离。API 视野见 [PyTorch v2.9.1 `memory_summary`](https://github.com/pytorch/pytorch/blob/v2.9.1/torch/cuda/memory.py#L630-L648)：它调用的 [`memory_stats`](https://github.com/pytorch/pytorch/blob/v2.9.1/torch/cuda/memory.py#L227-L277) 返回当前设备的 allocator 统计；[`list_gpu_processes`](https://github.com/pytorch/pytorch/blob/v2.9.1/torch/cuda/memory.py#L757-L782) 使用 NVML。不采用原文第 170 行把 `memory_summary` 说成整卡视野的说法。

## 第 3 步 · 录像、照跑、存盘：一个进程

**一句话。** 每个进程先在大块分配前开有上限的录像机，再做完当前设备排队的 GPU 工作，把这个时刻存成一份 pickle 交给 memory_viz。

### 图上是什么

- 橙色卡用 `_record_memory_history` 开录像。条数有上限，达到上限后也不会停录：新记录会覆盖最旧的一条。辅助代码只在版本接受 `stack_depth` 参数时才传栈深上限；PyTorch v2.9.1 不接受这个参数。
- 第二张卡照常训练：本进程里每一次新的分配和释放都进入记录。录像会继续，但不会永远留下每一条。桌面卡还写明保留条目越多文件越大；手机把这条提醒留在本深入讲解。
- 第三张卡给出存盘顺序和目的。`device.synchronize()` 先做完本进程当前设备上排队的 GPU 工作，`_dump_snapshot` 再把这个时刻存成本进程的 pickle。这个等待不是跨 rank 的集合点。
- 最后一张卡把 pickle 上传到 PyTorch 的 memory_viz 网站。桌面卡点名 timeline，并把 `allocator state` 解释成已用块＋空闲洞；手机只画上传，第 4 步再画时间线，第 6 步再画 allocator state。
- 桌面的左下面板，或手机的顶行，是时机坑：开晚会漏掉早期的创建栈和事件记录，所以要在大块分配之前开。当前 allocator 快照仍可能含有较早创建的块。手机把同样四张卡按编号排成 2×2。
- 桌面的右下回执，或手机的底部回执，给出一条构造的输出路径。`rank` 是 GPU worker 编号，`pid` 是进程编号。文件放进同一个目录，不代表各 rank 在同一时刻存盘：辅助代码把全 rank 同步留成 TODO，舞台上写成「未做」。

### 公式与符号

$$E \le 200{,}000,\qquad d \le 32\ \text{仅在支持 }\texttt{stack\_depth}\text{ 时}$$
$$\operatorname{sync}(p) \rightarrow \operatorname{dump}(p) \rightarrow f_p,\qquad f_p=\text{\{tag\}\_rank\{RANK\}\_pid\{PID\}.pickle}$$

| 符号 | 含义 | 来源 |
|---|---|---|
| $E$ | 保留的 allocator 事件数 | 图外计算 |
| $d$ | 版本接受 `stack_depth` 时，每条记录请求的栈层数；v2.9.1 不接受 | 图外计算 |
| $p$ | 各自执行存盘的一个进程 | 存盘回执 |
| $f_p$ | 这个进程的输出文件名 | 回执上的构造路径 |
| $\text{tag}$ | 自己选的文件名标签 | 构造文件名里的 `step2` |
| $\text{RANK}$ | 环境里的 rank，标识 GPU worker | 构造文件名里的 `rank0` |
| $\text{PID}$ | 操作系统给的进程编号 | 构造文件名里的 `pid4012` |

### 代入图上的数

构造路径是 `20261207-0945/step2_rank0_pid4012.pickle`，里面的时间戳、标签、rank 和 pid 都是教学值，不是真实存盘记录。文件名模板和先同步再存盘的顺序来自辅助代码。**图外推导：** 不传 `sub_dir` 时，辅助代码选时间戳子目录；传入 `sub_dir` 时改用这个明确目录。舞台画的是时间戳情况。

### 图外计算

**图外推导：** 请求的上限来自源码，舞台写它们的作用。文章作者交给 verl 的 PR 3099 辅助代码设置 `trace_alloc_max_entries = 200,000`、`stack_depth = 32`，但只在已安装的 `_record_memory_history` 签名接受对应名称时才转发。PyTorch v2.9.1 接受 `max_entries`，所以 $E \le 200{,}000$ 成立；它不接受 `stack_depth`，所以请求的 $d \le 32$ 不适用于这个版本。

数量直觉：200,000 条记录相当于 **200 份各含 1,000 条短事件记录的清单**。它们是被保留的 allocator 事件，不是 200,000 个存活 tensor，也不是文件字节数。记录满了以后，新事件仍然进入，并覆盖最旧的保留事件。在支持该参数的版本中，栈深 32 表示一条事件的创建轨迹最多留 **32 个函数名**，不是 32 个模型层或 32 个 tensor。原文没有给结果文件的字节大小。

### 接下来

查看器的第一种图按时间画出存活显存。下一步读这张 Active Memory Timeline：先看全图最高点，再读一个尖峰记录的调用栈。

出处：<code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>，`torch/mem-snapshot/readme.md:179-336`；目录和文件名构造见第 293-317 行，先同步再存盘见第 319-329 行，全 rank 同步 TODO 见第 315 行，开启时机警告见第 334 行。循环覆盖行为见 [PyTorch v2.9.1 `torch/cuda/memory.py:864-944`](https://github.com/pytorch/pytorch/blob/v2.9.1/torch/cuda/memory.py#L864-L944)；`_dump_snapshot` 写出当前快照字典见 [`memory.py:1046-1060`](https://github.com/pytorch/pytorch/blob/v2.9.1/torch/cuda/memory.py#L1046-L1060)。

## 第 4 步 · 从最高点看到一个尖峰

**一句话。** Active Memory Timeline 的全图最高点约为 25 GB；选中另一个尖峰后，它记录的调用栈指出背后的工作是 verl FSDP forward。

### 图上是什么

- 左卡是第 3 步录像得到的 Active Memory Timeline。蓝线是 active memory：每个记录时刻还活着的 tensor。横轴是记录时间；原文没有给这张概括图的时间戳。
- 第一个橙圈标出全图最高点，约 25 GB。水平虚线把这个最高点连到 GB 纵轴。
- 第二个橙圈选中另一个尖峰。尖峰是 active memory 暂时升高。选中的尖峰不是 25 GB 全图最高点，图上不给它编确切字节数或时间戳。
- 右卡是这个尖峰的检查记录。调用栈认出生产者后，`work` 从 `?` 变成 `FSDP forward`。forward 是模型计算一批数据；这份工作创建的临时 tensor 会抬高 active memory。
- 收尾问题从一个时刻走到不同训练步的比较。原文没有公开更深的调用栈，本步不补写。

### 公式与符号

$$P \approx 25\ \text{GB},\qquad \operatorname{stack}(s) \rightarrow \text{FSDP forward}$$

| 符号 | 含义 | 来源 |
|---|---|---|
| $P$ | 整张 Active Memory Timeline 的近似最高点 | 橙圈和虚线 |
| $s$ | 另外选中的尖峰，不是全图最高点 | 第二个橙圈 |
| $\operatorname{stack}(s)$ | 选中分配记录的创建调用栈 | 检查卡 |

### 代入图上的数

只有约 25 GB 的最高点来自报告。时间线的形状和选中的尖峰都是示意，未标数字的高度不代表测量值。原文说查看器能看分配时机、分配过程和具体大小，却没有给出这个尖峰的这些数值。**本深入讲解不展开**：未公开的详细调用栈，以及选中尖峰的确切大小。

### 接下来

一份调用栈解释一次暂时升高。下一步比较三个训练步末的快照，对应地址不断移动的 512 MB optimizer-state 记录。

出处：<code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>，`torch/mem-snapshot/readme.md:337-351`。

## 第 5 步 · 同用途记录，每步位置更高

**一句话。** 三份训练步末快照把同用途的 512 MB optimizer-state 记录对应到 7.6、8.6 和 9.6 GB 以上，下面未释放的碎片越堆越多。

### 图上是什么

- 每张面板是同一地址段（7.0 到 10.0 GB）在一个训练 step 结束时的快照，不是同一块分配在整个存活期里的连续画面。
- 记录 A 在三张面板里都位于 7.2 GB，大小为 512 MB。与它同用途的记录 B 在第 2 步末位于 7.6 GB，第 3 步末位于 8.6 GB，第 4 步末位于 9.6 GB 以上。
- 用途、调用栈证据和报告的 512 MB 大小，让我们能把 A、B 跨快照对应起来。这种对应不证明同一个分配一直存活，也不证明每步都有新分配或某种重建顺序。
- 灰点是小碎片，一张比一张密；B 的报告地址在后面的快照里更高。原文把未释放的碎片认定为泄露内容，但这些快照本身不能证明碎片迫使 B 向上移动。

### 公式与符号

$$p_B(3)-p_B(2)=+1.0\ \text{GB},\qquad p_B(4)-p_B(3)>1.0\ \text{GB}$$

$$|A|=|B|=512\ \text{MB}$$

| 符号 | 含义 | 来源 |
|---|---|---|
| $p_B(k)$ | 第 $k$ 份快照里，与 B 对应的 optimizer-state 记录地址 | 三张面板 |
| $\lvert A\rvert,\lvert B\rvert$ | 各快照里对应记录的报告大小 | 图例和原文 |

### 代入图上的数

训练第 2 步的快照里有三块 512 MB，分别在 7.2、7.6 和 7.8 GB；第三块没有画出。第 3 步的快照仍在 7.2 GB 有记录，而对应原先 7.6 GB 位置的记录出现在 8.6 GB；第 4 步的对应记录在 9.6 GB 以上。第 2 步到第 3 步变化 $8.6-7.6=1.0$ GB。第 4 步严格大于 9.6 GB，所以第 3 步到第 4 步的变化大于 $9.6-8.6=1.0$ GB。

这些是跨快照的地址比较，不能证明 7.6 GB 的分配一直存活，也不能证明它先释放再创建，或每次替换都有相同存活期。因此图上不再写「每步重建」。

### 接下来

漂移说明有碎片在漏，但说不出是谁漏的。下一步读一块碎片的调用栈，再把这些地址与一条合法的 optimizer-state 记录对照。

出处：<code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>，`torch/mem-snapshot/readme.md:352-358`。

## 第 6 步 · 调用栈说出主人是谁

**一句话。** Allocator State History 里，allocated 块之间露出 reserved 白洞；本例检查的碎片，其调用栈指向 fast tokenizer 的图像处理。

### 图上是什么

- 左卡是 Allocator State History 里的一个 reserved 段。彩色块是 allocated 字节；虚线白洞是 reserved 但没被占用——池子留下待复用的释放字节。
- 白洞越多越碎就是碎片化：空闲总量还在，但连不成一块够大的连续空间，新的大 tensor 放不进去，分配失败，OOM。
- 右卡打开一块碎片记下的调用栈，精简到三层：`image_processing_qwen2_vl_fast.py` 的 `preprocess`，经过 SGLang `base_processor.py` 的 `process_mm_data`，到 `tokenizer_manager.py` 的 `generate_request`。主人是 fast tokenizer 里的图像处理——把图片变成 tensor 的代码。
- 结论卡给出修复和地址对照。升级 SGLang 后这条泄露消失（verl PR 3183）。A 在三份快照里都在 7.2 GB，B 从 7.6 移到 8.6，再到 9.6 GB 以上。这些比较不证明某个分配在两次快照之间一直原地不动。
- 另一行指出一个应该保留的合法持有者：一条 518.8 MiB 的 optimizer-state 记录通向 `adam.py`。原文给的是这一条记录，不支持复数的「已知主人」，也不支持优化器状态每步重建的说法。

### 公式与符号

$$M_{\text{res}}=M_{\text{alloc}}+M_{\text{holes}}$$

| 符号 | 含义 | 来源 |
|---|---|---|
| $M_{\text{holes}}$ | reserved 里没有 tensor 用的字节：白洞 | 左卡 |
| $M_{\text{alloc}}, M_{\text{res}}$ | 同第 1 步 | 第 1 步 |

### 代入图上的数

合法持有者的记录是真实的：518.8 MiB（543,956,992 字节），按十进制约 544.0 MB，由 `adam.py` 的 `step` 里 `zeros_like` 分配。原文把第 5 步的对应块标成 512 MB，这个标签不是 518.8 MiB 的单位换算。碎片栈是报告的原栈，从约十二层精简到三层；保留的每层都在报告路径上。

第 5 步的 7.2 GB 地址不变和 B 地址变化，说的都是不同快照。两种观察都不能证明快照之间的分配身份。518.8 MiB 记录指出合法持有者，不是泄露碎片。

### 接下来

升级 SGLang 是这条泄露的根治。下一步看另一个 FSDP2 OOM：临时大 tensor 放不进零散白洞时，已有段能不能接长。

出处：<code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>，`torch/mem-snapshot/readme.md:396-434`；SGLang 升级见第 394 行。

## 第 7 步 · 另一个 FSDP2 OOM：把已有段接长

**一句话。** FSDP2 的 all-gather 需要一整块连续临时空间；现有白洞都放不下时，expandable segments 可以把已有段接长。

### 图上是什么

- 顶部先分开两个词：segment 是向 CUDA 驱动申请的一整块连续空间，block 是 tensor 在段里占的一小块。reserved 统计所有 segment，allocated 统计所有 block，与第 1 步一致。
- all-gather 一行回指第 8 章第 4 步。FSDP2 在 forward 和 backward 中把参数分片聚成完整一层。这里的 $U$ 就是那层临时张量，原文没有公开它的字节数。
- 两张面板从同一份示意记录开始。蓝块是已用空间，虚线白洞是空闲空间，橙色是临时 $U$。没有任何一个白洞能单独放下 $U$。
- 默认路径里，现有白洞都不合适，allocator 就向 CUDA 驱动申请新段。报告的 FSDP2 案例最后仍然 OOM。这只是该案例的结果，不代表每次申请新段都会失败。
- expandable segments 路径里，allocator 把已有段接长。新尾巴接在段尾的白洞后面，形成一整块连续空间，$U$ 因而能移进去。脚注给出设置 `torch.cuda.memory._set_allocator_settings("expandable_segments:True")` 和 verl PR 3020。
- 收尾卡把这件事与第 6 步仍被持有的图像处理 tensor 分开。接长段不会释放那些 tensor；空闲池块仍要交给下一步决定怎样清理。

### 公式与符号

$$\text{fits}(U)\iff |U|\le H$$

$$H'=H+G$$

这个等式说的是接长延续同一个段尾白洞的情况。

| 符号 | 含义 | 来源 |
|---|---|---|
| $\lvert U\rvert$ | 临时完整一层需要的连续字节数 | 橙色 $U$；精确大小未公开 |
| $H$ | 决定前最大的连续白洞 | 图上的白洞 |
| $G$ | 已有段新增的字节数 | 白色虚线新尾；精确大小未公开 |
| $H'$ | 接长后这段连续空闲空间的字节数 | expandable 面板 |

### 代入图上的数

原文没有公开 $U$、$H$ 或 $G$ 的字节数，所以本步没有显存数值可代入。相同面板宽度、U 和新尾宽度都是示意几何，不是测量值。图上比较的是关系：接长前 $|U|>H$，这个构造布局接长后 $|U|\le H'$。PR 3020 是出处编号，不是性能结果。

### 接下来

下一步回到空闲池块，跟随两次清理：每次至少释放 1 GiB 才重试，最多三次。

出处：<code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>，`torch/mem-snapshot/readme.md:17-31`。FSDP2 OOM 和 PR 3020 见第 17 行，segment 和 block 见第 22-27 行，all-gather 的连续临时分配见第 29 行，allocator 设置和接长机制见第 31 行。

## 第 8 步 · 腾出够多，就再清理一次

**一句话。** 另一项回收办法是 verl 的 `aggressive_empty_cache`：一次释放至少 1 GiB reserved 就重试；不到 1 GiB，或已经试了 3 次，就停止。

### 图上是什么

- 顶部定义一次清理：`gc.collect()` 释放不再用到的 Python 对象；`empty_cache()` 把 caching allocator 里空闲的池块还给 GPU 驱动；`synchronize()` 等 GPU 工作结束，然后再量清理结果。
- 单位行写明 $1\ \text{GiB}=1024^3$ 字节。前几步照原文标 GB；本步用 GiB，因为源码的重试门槛是 `1024**3` 字节。
- 两张卡共用构造的 0–6.0 GiB 刻度。橙色是第 1 步的 reserved，也就是显存池总量；蓝色标重试决定。
- 第 1 次从 6.0 GiB 开始，清理后同一条橙柱缩到 4.5 GiB。相减得到释放 1.5 GiB，达到 1 GiB 门槛，所以同一个辅助函数开始第 2 次。
- 第 2 次从 4.5 GiB 缩到 4.2 GiB，只释放 0.3 GiB，所以试完两次就停。即使某次释放达到 1 GiB，最多也只试 3 次。
- 脚注把 PR 3136 的回收办法与第 6 步 PR 3183 的根治分开。这些 GiB 数值是构造例。门槛、操作顺序和次数上限来自 PR 3136，不是原文泄露案例的实测值。

### 公式与符号

$$f=R_{\text{before}}-R_{\text{after}}$$

$$\text{重试} \iff f \ge 1\ \text{GiB}\ \text{且}\ a<3$$

| 符号 | 含义 | 来源 |
|---|---|---|
| $R_{\text{before}}, R_{\text{after}}$ | 一次清理前后的 reserved 字节数 | 每张卡的橙柱 |
| $f$ | 这一次释放的 reserved 字节数 | 卡上的减法 |
| $a$ | 已使用的次数，最多三次 | 次数标题 |

### 代入图上的数

第 1 次：$6.0-4.5=1.5$ GiB。$1.5\ge1$，而且只试了一次，所以重试。第 2 次：$4.5-4.2=0.3$ GiB。$0.3<1$，所以停止。代码还会记录 `allocated_freed`；**未画出：**这个日志不参与重试判断。原文没有报告这个辅助函数的提速，本例也不声称性能收益。

### 接下来

下一步离开这个会重试的辅助函数，对照两条路：scheduler 内部直接调用 `gc.collect()` 和 `empty_cache()`，定期或在 rollout 结束清理；PR 3136 从 FSDP sleep/wake 调用辅助函数的失败路径。

出处：<code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>，`torch/mem-snapshot/readme.md:504-554`。操作顺序见第 523-540 行，减法见第 543-544 行，门槛和循环上限见第 510、551-553 行。

## 第 9 步 · 在对的时刻回收

**一句话。** SGLang scheduler 可以定期回收，也可以在 rollout 结束时回收；FSDP 的 sleep/wake 路径用错进程和时机，VLM 场景还要调低 KV 预算，因为图像处理不归它管。

### 图上是什么

- 第一张卡是进行中的 rollout：带图请求来来去去。
- 第一张橙卡属于 SGLang scheduler 的定期循环。它按时间或请求数运行 `gc.collect()` 和 `torch.cuda.empty_cache()`，定稿建议是每 10 秒或每 10 个请求一次。
- 第二张橙卡仍是这个 scheduler、同样两个调用，但触发条件换成 rollout 结束、最后一个请求完成之后。这是两个有效触发条件，不再塞进同一张卡。
- 虚线卡是 verl PR 3136 失败的路径：FSDP 调用 SGLang 的 `sleep` 或 `wake_up`，调用进程和时机都错。worker 和 engine 不同进程，engine 又已经换了一池新显存，rollout 的碎片够不着。把 scheduler 的调用挪到 rollout 结束，问题解决。
- 底部面板是第二个旋钮。`mem-fraction-static`——第 2 章的 KV 预算——从来不管图像处理的显存，所以 VLM 从 0.85 降到 0.8，甚至 0.65。每 worker 请求数——batch size × group size ÷ worker 数——低于 20 时，KV 空间不紧张，调低预算代价很小。
- 收尾一行是下一章的问题：原因找到了，修改怎样交给别人复现和评审？

### 公式与符号

$$R=\frac{B \times g}{W}<20$$

| 符号 | 含义 | 来源 |
|---|---|---|
| $B$ | 训练 batch 的 prompt 数 | 文章的经验法则 |
| $g$ | 每个 prompt 的采样数（GRPO group size） | 文章的经验法则 |
| $W$ | rollout worker 数 | 文章的经验法则 |
| $R$ | 每个 worker 服务的请求数；低于 20 时 KV 预算可缩 | 本步 |

### 代入图上的数

文章最初每秒跑一次回收，泄露的增长确实消失，但性能代价真实；定稿建议是每 10 秒或每 10 个请求一次，并把定期回收限定在 RL 场景，不用于线上 serving。mem-fraction 取值为：LLM 0.85，VLM 建议约 0.8，文章自己的回调值 0.65。

### 接下来

本章接完第 14 章开头的链条：时间线找到慢的事件，快照找到没释放的 tensor。下一章把找到的原因变成别人能检查的贡献：复现、定位、最小修改、评审。

出处：<code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>，`torch/mem-snapshot/readme.md:447-462` 是 scheduler 循环，`:495-502` 是定期回收建议，`:558-569` 是 sleep/wake 失败路径和 rollout 结束触发。
