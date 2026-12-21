## 第 1 步 · 先拆开，再复制两个语音进程

> **一句话：** 先把上一章共用的 `talker_ar` 和 `code2wav` 拆成两个进程，得到默认语音配置的 7 个进程，GPU 编号为 0、1；再各复制一份，得到 9 个进程，GPU 编号为 0、1、2。多份可以并行处理排队请求。

### 图上是什么

- 六个停驻相位依次展示「先拆、再复制」。第 1 章先有 5 个其他进程和 1 个语音共用进程，共 6 个，其中 GPU stage 使用 GPU 0。左图把语音共用进程拆成 `talker_ar` 和 `code2wav`，得到 7 个进程，GPU 编号为 0、1。右图先显示同样的 5 个其他 stage，再显示两个 stage 各自的第 1 份；加入 `talker_ar` 第 2 份后共有 8 个，加入 `code2wav` 第 2 份后共有 9 个。两个新增份都用 GPU 2。这些相位解释配置怎样展开，不表示拆开或复制正在运行的进程。
- 两个白框列出相同的五个 stage，设备位置不变：`preprocessing` 和 `decode` 用 CPU；`image_encoder`、`audio_encoder` 和 `thinker` 用 GPU 0。
- `tp_size` 表示一个 stage 拆成几个进程，`1` 就是不拆。这个团队里的每个进程叫 **TP rank**，就是分担这个 stage 工作的一个进程。本例每个 stage 都独占一个逻辑进程，并且 `tp_size = 1`，所以一份 stage 同时就是一个工作 OS 进程。共用进程或张量并行时不一定能这样画等号。
- 蓝色表示相对前一幅不变，橙色表示有变化。左图的两个语音 stage 都拆成独立进程；右图标出两个新增份和 `code2wav` 第 1 份的换卡。默认配置有一个 `talker_ar` 进程和一个 `code2wav` 进程，多副本配置把它们都从一份变成两份。
- 左图的 `talker_ar` 标出 `GPU 0 → GPU 1`：它从上一章共用进程的 GPU 0 挪到默认语音配置的 GPU 1。右图的 `code2wav` 第 1 份从默认配置的 GPU 0 挪到 GPU 1，新增份用 GPU 2；`talker_ar` 新增份也用 GPU 2。因此两种布局的 GPU 编号分别是 `0、1` 和 `0、1、2`。

**replica（副本）** 复制的是整个逻辑进程，本例这个进程里只有一个 stage。请求进来时，协调器会为它从每个多副本进程里选一份。默认的轮流分配策略可以把不同请求分给不同份。

只有 `talker_ar` 和 `code2wav` 有两份，包括 `thinker` 在内的另外 5 个 stage 仍各有一份。caption 和副本框只说排队请求可以使用这两个 stage 的不同份，不表示复制整条请求流水线，也不承诺端到端耗时收益。

官方拓扑文档说，副本主要在排队和高并发时有帮助：多份可以并行处理排队请求，不必都交给一个进程依次处理。低并发时反而可能略慢，因为并行收益盖不住路由和进程开销。所以本步只讲排队场景，不声称这份 Qwen 配置一定提速。

**选择边界 · 未画出：** 副本路由见第 3 章第 1 步，排队等待见第 6 章第 2–3 步。第 13 章第 7–10 步给出这份 Qwen 配置的codec 状态容量、声明显存和测量计划，第 8 章第 6–8 步讲单变量 A/B 方法。用这些章节选择并检验副本数；本步的进程数不能替读者做选择，也不能证明提速。

### 代入图上的数

逻辑 stage 名单没有改变：

$$S=7$$

第 1 章的语音共用进程给出起始数量：

$$N_{\text{shared}}=5+1=6$$

默认每个 stage 各有一个单 stage 进程：

$$N_{\text{default}}=5+1+1=7$$

只加入 `talker_ar` 第 2 份时，中间数量为：

$$N_{\text{after talker copy}}=5+2+1=8$$

多副本配置给两个指定 stage 各添一个进程：

$$N_{\text{replica2}}=5+2+2=9$$

去掉只用 CPU 的 stage，配置用的 GPU 编号集合是：

$$G_{\text{default}}=\{0,1\},\qquad |G_{\text{default}}|=2$$

$$G_{\text{replica2}}=\{0,1,2\},\qquad |G_{\text{replica2}}|=3$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $S$ | 逻辑 stage 的种类 | 两种布局都是同样的 7 个 |
| $N$ | 工作进程数 | 停驻相位依次为 6、7、8、9 |
| $G,|G|$ | 配置的 GPU 编号集合及大小 | 不计只用 CPU 的 stage |

只有在本例这种一个进程一个 stage 的情况下，$N$ 才等于 stage 份数。这些数都来自默认模型配置和 replica2 YAML 的展开，不是性能实测。

### 配置怎样展开

YAML 给 `talker_ar` 和 `code2wav` 两个进程组都设置 `num_replicas: 2`，并给每组设置 `replica_devices: [1, 2]`。这里的 2 是总份数。程序复制整个逻辑进程，把实例命名为 `@r0` 和 `@r1`，保留原来的逻辑连线。

`replica_devices` 会覆盖进程里每个 GPU stage 的位置，第 1 份（`@r0`）也包括在内。所以 `code2wav` 第 1 份会从默认的 GPU 0 挪到 GPU 1，第 2 份（`@r1`）用 GPU 2。另外五个 stage 不在这两个进程组里，设备位置不变。

### 边界与出处

本步不讲请求绑定的完整过程、进程分组、张量并行，也不声称速度提升。下一章讲请求怎样选定并释放一份。这里讲的是非 colocated 语音流水线，不是第 1 章的单 GPU 同卡配置。

以下来源位于 sglang-omni<br><code>origin/<wbr>main@<wbr>48ee40b2563492de95<wbr>efc952a0c7470db087d8a9</code>：

- [七个 stage 和默认的单 stage 进程名：<code>sglang_omni/models/qwen3_omni/<wbr>config.py:268-313</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/models/qwen3_omni/config.py#L268-L313)。
- [默认语音配置的 GPU 0 和 GPU 1：<code>sglang_omni/models/qwen3_omni/<wbr>config.py:425-452</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/models/qwen3_omni/config.py#L425-L452)。
- [两个进程副本及设备：<code>examples/configs/<wbr>qwen3_omni_speech_replica2.yaml:24-42</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/examples/configs/qwen3_omni_speech_replica2.yaml#L24-L42)。
- [整进程副本、请求选择、GPU 覆盖和最终布局：<code>docs/basic_usage/<wbr>process_topology.md:55-84,200-228</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/docs/basic_usage/process_topology.md#L55-L84)。
- [副本何时有帮助及低并发代价：<code>docs/basic_usage/<wbr>process_topology.md:278-288</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/docs/basic_usage/process_topology.md#L278-L288)。
- [复制进程、副本命名和 GPU 覆盖：<code>sglang_omni/pipeline/<wbr>replicas.py:153-268</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/pipeline/replicas.py#L153-L268)。
- [默认 `tp_size = 1`：<code>sglang_omni/config/<wbr>schema.py:430-438</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/config/schema.py#L430-L438)。

### 接下来

下一步复制一个含有两个 stage 的进程。第 3 章再讲请求怎样选定一个副本、一直使用它，最后释放绑定。

## 第 2 步 · 复制整个逻辑进程

> **一句话：** 复制会把逻辑进程 `tail` 的每个成员按同一个副本编号各复制一份，形成 `tail@r0` 和 `tail@r1`，共有 4 个 stage 实例，逻辑路线不变。

### 图上是什么

- 这是一个独立的 CPU 单测例子，用来检查一小段代码。这里的 `decode` 只是单测的 stage 名，不是第 1 步的 Qwen `decode`。单测先给出一个名为 `tail` 的逻辑进程，里面有两个按 `decode → postprocess` 顺序连接的成员 stage。`postprocess` 在这个小例子里表示最后整理结果。
- 五个停驻相位展开同一份配置。第一相显示逻辑进程，第二相应用 `num_replicas = 2`，第三相形成 `tail@r0`，第四相形成 `tail@r1` 并显示最终数量，第五相显示不变的逻辑路线。
- 橙框是进程边界，蓝框是成员 stage。每个进程里的灰色箭头保留 `decode → postprocess` 的逻辑顺序。
- `tail@r0` 里有 `decode@r0` 和 `postprocess@r0`，`tail@r1` 里有 `decode@r1` 和 `postprocess@r1`。同一份的两个成员始终使用相同编号。
- 编号从 0 开始，`@r0` 是第 1 份，`@r1` 是第 2 份。这些是展开后的实例名，stage 实例就是复制出来的一个成员 stage。逻辑路线仍使用 `decode` 和 `postprocess` 原名。

### 公式

$$M=2,\qquad R=2$$

$$P=R,\qquad I=M\times R$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $M$ | 逻辑进程里的成员 stage 数 | 固定单测的 `decode` 和 `postprocess` |
| $R$ | 要复制的整进程份数 | `num_replicas = 2` |
| $P$ | 展开后的进程副本数 | `tail@r0` 和 `tail@r1` |
| $I$ | 展开后的 stage 实例数 | 每个进程副本都有两个成员 stage |

### 代入图上的数

最终的 stage 实例数是：

$$I=2\times2=4$$

四个实例是 `decode@r0`、`postprocess@r0`、`decode@r1` 和 `postprocess@r1`。它们组成两个完整的进程副本，不是四个独立进程，也不是四种逻辑 stage。

中间数量跟随动画变化。`tail@r0` 形成后，两份要求已有一份，包含两个 stage 实例。`tail@r1` 形成后，两份都齐了，共有四个 stage 实例。

### 展开怎样保留成员和路线

程序先编译逻辑进程计划，确定每个 stage 属于哪个进程，再开始复制。它复制每个成员 stage，把相同编号的副本放进 `process.name@rN`，并保留每个副本里的声明顺序。展开后的 stage 配置仍保留逻辑 `next` 和 `stream_to` 名称。之后发送数据时，程序才根据请求保存的副本绑定，把逻辑名字解析成具体实例。

本图只到展开为止，不替请求选择实例。第 3 章第 1 步演示后面的选择和绑定。

### 边界与出处

这是固定单测的 CPU 例子。本步不画 GPU 位置、显存估算、时间或 Qwen 部署结论。

以下来源位于 sglang-omni<br><code>origin/<wbr>main@<wbr>48ee40b2563492de95<wbr>efc952a0c7470db087d8a9</code>：

- [每个成员按同一编号复制，并保留逻辑连线：<code>sglang_omni/pipeline/<wbr>replicas.py:153-164,214-230,242-248</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/pipeline/replicas.py#L153-L164)。
- [本图使用的 `tail` 单测和四个实例名：<code>tests/unit_test/pipeline/<wbr>test_replicas.py:144-170</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/tests/unit_test/pipeline/test_replicas.py#L144-L170)。
- [保留逻辑 `next` 和 `stream_to` 的单测：<code>tests/unit_test/pipeline/<wbr>test_replicas.py:172-196</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/tests/unit_test/pipeline/test_replicas.py#L172-L196)。
- [整进程副本和逻辑路线名称：<code>docs/basic_usage/<wbr>process_topology.md:55-60</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/docs/basic_usage/process_topology.md#L55-L60)。

### 接下来

下一步回到 Qwen 语音 stage，看两个 stage 共用进程时必须使用哪张 GPU。

## 第 3 步 · 两个 stage 共用一个进程

> **一句话：** `tp_size = 1` 的 stage 组成一个进程组时，不能跨多张 GPU。同卡配置把 `talker_ar` 和 `code2wav` 放进 GPU 0 的同一个进程，保留两个 stage 和 scheduler，交接可以留在进程内。

### 图上是什么

- 左右两边是同一条 `talker_ar → code2wav` 路线，也画出真实的 GPU 位置。默认配置里，`talker_ar` 用 GPU 1，`code2wav` 用 GPU 0；同卡配置里，两者都用 GPU 0。scheduler 安排本 stage 的计算工作，每个蓝框仍各有一个 stage 和一个 scheduler。
- 五相把变化分开。先显示左图的交接和两个进程数。右图接着尝试共用进程，却保留 GPU 1 和 GPU 0，配置被拒绝。下一相由同卡配置把 `talker_ar` 挪到 GPU 0，共用进程通过校验。最后一相才显示进程内路径和一个进程数。这些是对照配置的状态，不表示正在运行的进程现场合并。
- 橙框是进程边界。左图有两个橙框，分别写 `process: talker_ar · GPU 1` 和 `process: code2wav · GPU 0`；两个 stage 之间是跨进程交接。
- 被拒例是为了讲规则构造的反例，不是随源码附带的配置。`resolve_group_gpu_id` 会拒绝一组 `tp_size = 1` 的 stage 落在多张 GPU 上的配置。随后右图展示真实的同卡配置：一个橙框写 `process: talker_ar · GPU 0`，`talker_ar` 卡片上写 `GPU 1 → GPU 0`。
- 两边底部都是 `2 stages · 2 schedulers`，进程数从 2 变成 1，GPU 编号集合从 `{0, 1}` 变成 `{0}`。进程分组本身不会选定 GPU 0；同卡模型配置明确设置 `talker_gpu=0`。

### 公式

$$S=2,\qquad C=2$$

$$P=|\{\text{不同的 process 名}\}|$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $S$ | 本图画出的 stage 数 | 本步的 `talker_ar`、`code2wav` |
| $C$ | scheduler 数；每个 stage 各构造一个 | <code>stage_<wbr>workers.py</code> 的逐 stage 构造 |
| $P$ | 这些 `tp_size = 1` 的 stage 的 OS 进程数 | 不同 <code>StageConfig.<wbr>process</code> 名的数量 |
| $G$ | 两个 stage 使用的 GPU 编号 | 默认 `talker_gpu=1`、`thinker_gpu=0`；同卡 `talker_gpu=0` |

### 代入图上的数

左图有两个不同的进程名，右图只剩一个：

$$P_{\text{separate}}=|\{\texttt{talker\_ar},\texttt{code2wav}\}|=2$$

$$P_{\text{shared}}=|\{\texttt{talker\_ar}\}|=1$$

默认的两个 stage 使用两个 GPU 编号，同卡后共用一个：

$$G_{\text{separate}}=\{0,1\}\to G_{\text{shared}}=\{0\}$$

所以 $S:2\to2$，$C:2\to2$，$P:2\to1$，$G:\{0,1\}\to\{0\}$。这些只是配置展开后的数量，不是性能实测。

### 这和复制有什么不同

第 1 步复制整个进程，会增加 stage 份数；本步给两个已有 stage 填相同的进程名，只改变它们的进程归属。stage 名单、每个 stage 的一份 scheduler 和二者的路线都保留。

`tp_size = 1` 的 stage 共用进程时，也共用 Python heap、asyncio event loop 和 local dispatch path。图里写「可用」，是因为源码还会在满足条件时选择 `local_object`；这里不声称每次 payload 交接都走同一种传输，也不声称分组一定提速。

### 边界与出处

本步讲 `tp_size = 1` 的 stage 怎样分组，以及同组不能跨多张 GPU 的校验规则；一个 stage 怎样用多个进程，留到第 4 步。默认模型配置设置 `talker_gpu=1`，同卡子类设置 `talker_gpu=0`；两种配置里的 `code2wav` 都使用 `thinker_gpu=0`。进程分组本身不会选定 GPU 0。中间被拒相位是保留默认 GPU 分配、却共用进程名的构造配置。拓扑会在启动 worker 前拒绝这种跨卡进程组。

**选择边界 · 未画出：** Learning SGLang 第 18 章第 5 步展示同进程交接、不复制和接收方只读的约束，并给出 Qwen3-Omni 纯文字全 stage 共用进程流水线平均延迟下降 33% 的结果。这个结果没有测量 `talker_ar` 和 `code2wav`，也没有单独改变进程分组。本书第 8 章第 6–8 步讲单变量 A/B 方法。本步没有这两个语音 stage 的进程内存或排队实测，所以不选哪种摆法更好。

以下来源位于 sglang-omni<br><code>origin/<wbr>main@<wbr>92d72512197f9a0a4<wbr>ef0583f8ea789cf50f316be</code>：

- [同名的 `tp_size = 1` stage 共用 OS 进程和本地路径：<code>docs/basic_usage/<wbr>process_topology.md:30-42</code>](https://github.com/sgl-project/sglang-omni/blob/92d72512197f9a0a4ef0583f8ea789cf50f316be/docs/basic_usage/process_topology.md#L30-L42)。
- [两个默认进程名，以及 colocated 配置把 `code2wav` 改到 `talker_ar`：<code>sglang_omni/models/qwen3_omni/<wbr>config.py:305-318</code>](https://github.com/sgl-project/sglang-omni/blob/92d72512197f9a0a4ef0583f8ea789cf50f316be/sglang_omni/models/qwen3_omni/config.py#L305-L318)。
- [默认 `talker_gpu=1`：<code>sglang_omni/models/qwen3_omni/<wbr>config.py:425-451</code>](https://github.com/sgl-project/sglang-omni/blob/92d72512197f9a0a4ef0583f8ea789cf50f316be/sglang_omni/models/qwen3_omni/config.py#L425-L451)。
- [同卡 `talker_gpu=0`：<code>sglang_omni/models/qwen3_omni/<wbr>config.py:499-520</code>](https://github.com/sgl-project/sglang-omni/blob/92d72512197f9a0a4ef0583f8ea789cf50f316be/sglang_omni/models/qwen3_omni/config.py#L499-L520)。
- [按进程名分组，以及拒绝 `tp_size = 1` 的 stage 跨 GPU 同组：<code>sglang_omni/config/<wbr>topology.py:365-382,426-458</code>](https://github.com/sgl-project/sglang-omni/blob/92d72512197f9a0a4ef0583f8ea789cf50f316be/sglang_omni/config/topology.py#L426-L458)。
- [每组生成一个包含全部成员 stage 的 worker spec：<code>sglang_omni/pipeline/<wbr>mp_runner.py:253-270</code>](https://github.com/sgl-project/sglang-omni/blob/92d72512197f9a0a4ef0583f8ea789cf50f316be/sglang_omni/pipeline/mp_runner.py#L253-L270)。
- [每个 stage 分别构造 scheduler：<code>sglang_omni/pipeline/<wbr>stage_workers.py:1043-1051</code>](https://github.com/sgl-project/sglang-omni/blob/92d72512197f9a0a4ef0583f8ea789cf50f316be/sglang_omni/pipeline/stage_workers.py#L1043-L1051)。
- [`local_object` 的同进程交接条件：<code>sglang_omni/pipeline/stage/<wbr>runtime.py:2000-2034</code>](https://github.com/sgl-project/sglang-omni/blob/92d72512197f9a0a4ef0583f8ea789cf50f316be/sglang_omni/pipeline/stage/runtime.py#L2000-L2034)。

### 接下来

下一步先把一个 stage 的四个权重分给两个 TP rank，每张 GPU 各两个，再用 **SUM all-reduce** 把部分结果相加，让每个 rank 都得到总和；第 3 章再讲请求怎样选定并释放一个副本。

## 第 4 步 · 分开相乘，再把部分答案相加

> **一句话：** `RowParallelLinear` 把一个 stage 的权重分给两张 GPU 上的两个 TP rank；两个 rank 各算出 17 和 53，SUM all-reduce 再让它们都得到 70，与一个进程相同。

### 图上是什么

- 两边都用 $x=[1,2,3,4]$ 和 $w=[5,6,7,8]$ 计算同一个 stage。权重是模型学好的数字。左图把四个权重放在 GPU 0 的一个进程里。右图标题先给出切分动机：同一 stage 的四个权重分给两个 TP rank。每个 rank 是分担这个 stage 工作的一个进程，不是另一个 stage。rank 0 在 GPU 0 上留下两个权重，rank 1 在 GPU 1 上留下另外两个。脚注把这一对限定在同一个副本内。
- 蓝卡放输入和权重，橙卡放算出的结果。箭头和面板边框使用中性色。
- 每个 rank 各算一部分答案。rank 0 拿到 $x_0=[1,2]$ 和 $w_0=[5,6]$，算出 $p_0=17$。rank 1 拿到 $x_1=[3,4]$ 和 $w_1=[7,8]$，算出 $p_1=53$。这些输入、权重和部分和只属于本构造例，不是所有 TP stage 的固定值。
- `SUM all-reduce` 把两个局部结果相加，再让每个 rank 都得到总和。最后一相显示 $17+53=70$，两个 rank 都显示 `y = 70`。左图的一个进程也得到同一个 $y$。
- 六个停驻相位依次显示共同输入与权重切分、一个进程的结果、两张尚无结果的 rank 卡、rank 0 的结果、rank 1 的结果和共同结果。两个 rank 因而先于局部求和与 all-reduce 出现。这是同一构造例的教学状态，不是 Qwen3-Omni 的计时轨迹。

### 公式

$$y=x\cdot w=\sum_{j=0}^{3}x_jw_j$$

$$p_r=\sum_{j\in J_r}x_jw_j,\qquad y_{(r)}=\sum_{s=0}^{R-1}p_s$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $x_j,w_j$ | 位置 $j$ 的输入值和模型学好的权重 | 两边图上的构造值 |
| $y$ | 这个 stage 相乘再相加的结果 | 左图算出的结果 |
| $r$ | 接收完整结果的 TP rank；本例每个 rank 是一个进程 | 本例 $r\in\{0,1\}$ |
| $s$ | 局部结果被加进总和的 TP rank | 求和覆盖两个 rank |
| $R$ | TP rank 数 | 本例 $R=2$ |
| $J_r$ | 分给 rank $r$ 的输入位置 | $J_0=\{0,1\}$，$J_1=\{2,3\}$ |
| $p_r,p_s$ | 下标所指 rank 算出的局部结果 | 该 rank 的橙色卡片 |
| $y_{(r)}$ | 返回给 rank $r$ 的完整结果 | 该 rank 上的 SUM all-reduce 输出 |

### 代入图上的数

一个进程算完全部四项：

$$y=1\times5+2\times6+3\times7+4\times8=5+12+21+32=70$$

两个 TP rank 分算同样四项，没有重复或遗漏：

$$p_0=1\times5+2\times6=5+12=17$$

$$p_1=3\times7+4\times8=21+32=53$$

SUM all-reduce 把同一个总和交给两个进程：

$$y_{(0)}=y_{(1)}=17+53=70$$

这个 stage 有四个权重，每个 rank 在自己的 GPU 上各留 $4\div2=2$ 个。这个构造向量不证明整个模型的显存或延迟减半，也不表示所有多 stage 布局都必须使用 TP。

### 实现怎样计算

一个 TP stage 独占自己的逻辑进程，再按 rank 各展开一个 OS 进程。因此，图上的每张 rank 卡都是同一 stage 的一个进程。本例只固定一个 TP stage，让两个 rank 分用两张 GPU；它没有切分其他 stage，也不表示所有 stage 都要放在同一张卡上。

`RowParallelLinear` 沿第一维切分权重矩阵，沿第二维切分输入。本例设置 `input_is_parallel=True`，所以每个进程一开始就拿到自己的两个输入值。实现用 `input_size` 除以 `tp_size`，分别计算局部矩阵乘积；当 `reduce_results=True` 且 `tp_size > 1` 时，再调用 `tensor_model_parallel_all_reduce`。

这个 collective 调用 TP 组的 `all_reduce`。固定实现写明 `REDUCE_OP_SUM = int(torch.distributed.ReduceOp.SUM)`，所以本例是求和，不是求平均，也没有预缩放、后缩放或数据并行除数。输出只是局部矩阵乘积之和。

本例固定普通归约路径，不使用 sequence-parallel `g-bar`、DP-attention reduction、量化通信、调用方提供的输出 tensor 或 `skip_all_reduce`。这些分支在本节**不展开**。第 5 步讲 `ColumnParallelLinear`；collective 的内部通信算法在这两步都不展开。

拓扑指南把互相协作的 TP rank 放在每个副本内部，TP collective 也留在该副本内。右图只画这样一组，不把第 1 步处理不同请求的独立副本放在一起求和。

### 边界与出处

这些数字是为了看清切分和归约而构造的，不是 Qwen3-Omni 实测。第 9 步才讲请求怎样送到各个 rank，本步不画这段投递过程。

以下来源位于 sglang-omni<br><code>origin/<wbr>main@<wbr>52aab78e85f15da0e<wbr>85d1dbdee3bfe6ffc7cbc84</code>，另有其固定的 SGLang 版本：

- [TP stage 独占逻辑进程，并按 rank 各展开一个进程：<code>sglang_omni/config/<wbr>topology.py:365-397</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/config/topology.py#L365-L397)。
- [`thinker` 接收并传递 `tp_size`：<code>sglang_omni/models/qwen3_omni/<wbr>stages.py:1230-1237,1287-1288</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/models/qwen3_omni/stages.py#L1230-L1237)；[固定的 `sglang==0.5.23`：<code>pyproject.toml:23-36</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/pyproject.toml#L23-L36)。
- [每个副本内的协作 TP rank，以及 TP collective 留在副本内：<code>Awesome-ML-SYS-Tutorial/sglang/sglang-omni/<wbr>spg-topology.md:98-116,181-196</code>](https://github.com/cosekii/Awesome-ML-SYS-Tutorial/blob/d1f309b46f81a23e8b6ca0718c05bc897fafacf7/sglang/sglang-omni/spg-topology.md#L181-L196)。

以下来源位于 SGLang `v0.5.23`（commit <code>297e54fd105e974cdf40<wbr>1e5b4d20253a22c16f90</code>）：

- [Row-parallel 切分规则、已分好的输入和每个进程的输入大小：<code>python/sglang/srt/layers/<wbr>linear.py:1553-1571,1581-1612</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/layers/linear.py#L1553-L1571)。
- [局部矩阵乘法和归约调用：<code>python/sglang/srt/layers/<wbr>linear.py:1744-1762,1784-1826</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/layers/linear.py#L1744-L1762)。
- [`tensor_model_parallel_all_reduce` 调用 TP 组：<code>python/sglang/srt/distributed/<wbr>communication_op.py:21-23</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/distributed/communication_op.py#L21-L23)。
- [`REDUCE_OP_SUM` 和 TP 组的 all-reduce 入口：<code>python/sglang/srt/distributed/<wbr>parallel_state.py:96-97,673-699,768-780</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/distributed/parallel_state.py#L96-L97)。

### 接下来

两个 rank 现在都有这个 stage 的完整结果。下一步改为保留完整输入，让每个进程各算一个输出答案，再收齐这些答案。

## 第 5 步 · 共用输入，收齐不同答案

> **一句话：** `ColumnParallelLinear` 给两个 TP 进程同样的输入和不同的输出权重；本例分别算出 17 和 23，all-gather 再让两个进程都得到完整的 `[17, 23]`。

### 图上是什么

- 两边都用 $x=[1,2]$ 计算同一层。左图把两行权重 $w_0=[5,6]$ 和 $w_1=[7,8]$ 放在一个进程里；右图把它们分给同一副本里的两个进程，每个进程一行。和第 4 步一样，这些 TP 进程协作处理同一个请求，不是各自处理请求的独立副本。
- 蓝卡放输入和权重，橙卡放算出的答案。面板边框使用中性色。
- 右图的每个进程都保留完整输入。进程 0 用 $w_0$ 算出 $y_0=17$，进程 1 用 $w_1$ 算出 $y_1=23$。它们没有拆分 $x$，也没有把 17 和 23 相加。
- `all-gather` 收齐不同的局部答案，让每个参与者都得到完整答案。持有清单把数据日程画出来：局部计算后，进程 0 持有 `[17]`，进程 1 持有 `[23]`。随后进程 0 把答案 17 发给进程 1，进程 1 的持有清单变成 `[17, 23]`。进程 1 再把答案 23 发给进程 0，于是两边都持有 `[17, 23]`。
- 最后一行说明进程 0 的答案在前，所以结果是 `y = [17, 23]`，不是 `[23, 17]`。左图的一个进程也算出同样两个答案。这些持有清单表示逻辑归属，不表示 collective 内部的实际连线算法。
- 六个停驻相位依次显示共同输入和权重、一个进程的两个答案、进程 0、进程 1、答案 17 的传递和答案 23 的传递。这是同一构造层的教学状态，不是 Qwen3-Omni 的计时轨迹。

### 公式

$$y_k=\sum_{j=0}^{1}x_jw_{k,j},\qquad k\in\{0,1\}$$

$$G([y_0],[y_1])=[y_0,y_1]$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $x_j$ | 位置 $j$ 的输入值 | 每个进程都有的构造输入 $x=[1,2]$ |
| $w_{k,j}$ | 第 $k$ 个输出答案在输入位置 $j$ 使用的权重 | $w_0=[5,6]$ 和 $w_1=[7,8]$ |
| $j$ | 输入位置 | 本例有位置 0 和 1 |
| $k$ | 输出答案的编号 | 本例有答案 0 和 1 |
| $y_k$ | 用完整输入和第 $k$ 行权重算出的答案 | 第 $k$ 个答案的橙卡 |
| $G$ | all-gather，收齐局部答案而不相加 | 两个进程最后的橙色框 |

本例让进程 $r$ 计算 $y_r$。实现按输出位置分工，所以这里的进程编号刚好等于答案编号；packed 或 merged layer 不一定能这样对应。

### 代入图上的数

一个进程使用两行权重：

$$y_0=1\times5+2\times6=5+12=17$$

$$y_1=1\times7+2\times8=7+16=23$$

两个 TP 进程保留同样的 $x=[1,2]$，各算一个答案。all-gather 返回：

$$y_{(0)}=y_{(1)}=[17,23]$$

这一层有四个权重，每个进程各留 $4\div2=2$ 个，但完整保留 $2$ 个输入值。第 4 步相反：每个进程各留两个输入值，再把部分答案相加。两个构造例都不能证明整个模型的显存或延迟减半。

### 实现怎样计算

`ColumnParallelLinear` 切分不同输出答案使用的权重。图上把每个答案的权重写成一行 $w_k$，不使用实现里的矩阵记号。这里 `output_size = 2`、`tp_size = 2`，所以 `output_size_per_partition = 1`。每个进程都保留完整输入，各自计算不带 bias 的局部矩阵乘积。

本例设置 `gather_output = true`，让调用方在每个进程上都能拿到完整答案。普通 TP 路径调用 `tensor_model_parallel_all_gather(output_parallel)`，再由 TP 组以 `dim = -1` 执行 `all_gather`。TP 组使用 concat-style all-gather，并沿最后一维重排收集到的值。图上的清单按进程顺序排列，进程 0 的 17 在进程 1 的 23 前面。进程收齐不同答案，不求和、不求平均，也不做缩放。

`gather_output = false` 时，每个进程只返回自己算出的答案。第 6 步画出这条分支。Sequence-parallel `g`、packed QKV layer、bias 处理和 collective 的内部算法**不展开**。

### 边界与出处

这些数字是为了看清输出切分和收集而构造的，不是 Qwen3-Omni 实测。collective 和第 4 步一样留在同一个 TP 副本内。第 6 步讲 false 分支，第 9 步才讲请求怎样送到各个 rank，本步不画这段投递过程。

以下来源位于 sglang-omni<br><code>origin/<wbr>main@<wbr>52aab78e85f15da0e<wbr>85d1dbdee3bfe6ffc7cbc84</code>，另有其固定的 SGLang 版本：

- [`thinker` 接收并传递 `tp_size`：<code>sglang_omni/models/qwen3_omni/<wbr>stages.py:1230-1237,1287-1288</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/models/qwen3_omni/stages.py#L1230-L1237)；[固定的 `sglang==0.5.23`：<code>pyproject.toml:23-36</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/pyproject.toml#L23-L36)。
- [每个副本内的协作 TP rank，以及 TP collective 留在副本内：<code>Awesome-ML-SYS-Tutorial/sglang/sglang-omni/<wbr>spg-topology.md:98-116,181-196</code>](https://github.com/cosekii/Awesome-ML-SYS-Tutorial/blob/d1f309b46f81a23e8b6ca0718c05bc897fafacf7/sglang/sglang-omni/spg-topology.md#L181-L196)。

以下来源位于 SGLang `v0.5.23`（commit <code>297e54fd105e974cdf40<wbr>1e5b4d20253a22c16f90</code>）：

- [层的公式、输出维切分和 `gather_output` 约定：<code>python/sglang/srt/layers/<wbr>linear.py:394-412,452-499</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/layers/linear.py#L394-L412)。
- [局部矩阵乘法和输出 all-gather：<code>python/sglang/srt/layers/<wbr>linear.py:612-640</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/layers/linear.py#L612-L640)。
- [`tensor_model_parallel_all_gather` 调用 TP 组：<code>python/sglang/srt/distributed/<wbr>communication_op.py:80-84</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/distributed/communication_op.py#L80-L84)。
- [concat-style all-gather 和最后一维的重排：<code>python/sglang/srt/distributed/<wbr>parallel_state.py:1374-1439</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/distributed/parallel_state.py#L1374-L1439)。

### 接下来

两个进程现在都有两个输出答案。第 6 步只改变 `gather_output`，比较这份完整清单和每个进程只返回自己的答案。

## 第 6 步 · 每个进程只返回自己的答案

> **一句话：** `gather_output = false` 时，进程 0 返回 `[17]`，进程 1 返回 `[23]`，没有 all-gather 交换答案。

### 图上是什么

- 两幅图沿用第 5 步的构造输入和权重。进程 0 用 $x=[1,2]$ 和 $w_0=[5,6]$ 算出 $y_0=17$。进程 1 用同一个 $x$ 和 $w_1=[7,8]$ 算出 $y_1=23$。只有 `gather_output` 不同。
- 蓝卡放输入、权重和本地计算，橙卡放算出的答案和返回给调用方的清单。
- true 图重复第 5 步的 all-gather 日程。本地计算后，进程 0 持有 `[17]`，进程 1 持有 `[23]`。进程 1 先收到 17，进程 0 再收到 23，所以两边最后都有 `[17, 23]`。
- false 图没有 all-gather。返回清单始终是进程 0 的 `[17]` 和进程 1 的 `[23]`。图上写「返回自己的答案」，没有交换，也不把两个值合起来。
- 五个停驻相位依次显示共同输入、进程 0 的答案、进程 1 的答案、true 图的第一次传递和第二次传递。false 图只在自己的本地答案出现时更新返回清单。

### 公式

$$o_r=[y_r]\qquad(\texttt{gather\_output}=\texttt{false})$$

$$o_r=[y_0,y_1]\qquad(\texttt{gather\_output}=\texttt{true})$$

这里 $r\in\{0,1\}$。

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $r$ | TP 进程的 rank | 本例的进程 0 或进程 1 |
| $y_r$ | 进程 $r$ 用完整输入和自己的权重行算出的答案 | 第 5 步和进程 $r$ 的橙色算式 |
| $o_r$ | 进程 $r$ 返回给调用方的输出清单 | 该进程的橙色结果框 |

实现把本地结果叫作 `output_parallel`，图上写成 $y_r$；$o_r$ 用来分清返回约定。false 分支直接返回本地结果，不把两个答案求和、求平均或收齐。

### 代入图上的数

本地计算不变：

$$y_0=1\times5+2\times6=5+12=17$$

$$y_1=1\times7+2\times8=7+16=23$$

| `gather_output` | 进程 0 返回 | 进程 1 返回 |
|---|---|---|
| `true` | all-gather 后得到 `[17, 23]` | all-gather 后得到 `[17, 23]` |
| `false` | `[17]` | `[23]` |

true 分支还原一个进程的完整输出清单。false 分支在每个进程上只返回一份不同的局部输出，不能还原完整清单。

### 实现怎样计算

局部矩阵乘法结束后，普通 TP 路径检查 `gather_output`。若为 true，这一层调用 `tensor_model_parallel_all_gather(output_parallel)`；若为 false，这一层执行 `output = output_parallel`，不做这次 collective 就直接返回。

这个开关改变调用方收到的输出约定。只有下一步计算能接受局部输出、不需要完整清单时，调用方才能使用 false 分支。本步不声称所有调用方都能改这个开关，也不测量省掉 all-gather 后的收益。

这些数字只解释返回约定，不是 Qwen3-Omni 实测。Sequence-parallel `g`、packed QKV layer、bias 处理和 collective 的内部算法**不展开**。

### 边界与出处

以下来源位于 sglang-omni<br><code>origin/<wbr>main@<wbr>52aab78e85f15da0e<wbr>85d1dbdee3bfe6ffc7cbc84</code>，另有其固定的 SGLang 版本：

- [`thinker` 接收并传递 `tp_size`：<code>sglang_omni/models/qwen3_omni/<wbr>stages.py:1230-1237,1287-1288</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/models/qwen3_omni/stages.py#L1230-L1237)；[固定的 `sglang==0.5.23`：<code>pyproject.toml:23-36</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/pyproject.toml#L23-L36)。
- [每个副本内的协作 TP rank，以及 TP collective 留在副本内：<code>Awesome-ML-SYS-Tutorial/sglang/sglang-omni/<wbr>spg-topology.md:98-116,181-196</code>](https://github.com/cosekii/Awesome-ML-SYS-Tutorial/blob/d1f309b46f81a23e8b6ca0718c05bc897fafacf7/sglang/sglang-omni/spg-topology.md#L181-L196)。

以下来源位于 SGLang `v0.5.23`（commit <code>297e54fd105e974cdf40<wbr>1e5b4d20253a22c16f90</code>）：

- [输出维切分和 `gather_output` 约定：<code>python/sglang/srt/layers/<wbr>linear.py:394-412,452-499</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/layers/linear.py#L394-L412)。
- [局部矩阵乘法、true 分支的 all-gather 和 false 分支直接返回本地结果：<code>python/sglang/srt/layers/<wbr>linear.py:612-640</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/layers/linear.py#L612-L640)。

### 接下来

下一步复制一个 TP2 stage，看四个 GPU 编号怎样组成两个完整的 TP 组，再检查组内重复编号怎样被拒绝。

## 第 7 步 · 每个 TP 副本各拿一组 GPU

> **一句话：** `num_replicas = 2`、`tp_size = 2` 时，`replica_devices = [0, 1, 2, 3]` 分成 `r0: [0, 1]` 和 `r1: [2, 3]`；另一个输入在 `r0` 里重复写 GPU 0，校验会拒绝。

### 图上是什么

- 通过例面板跟随公开的整组 TP 副本单测，被拒例面板跟随另一个公开拒绝单测。它们是两份输入，不是同一次启动的两个状态。手机上下排列，桌面左右排列。
- `replica_devices` 按副本顺序列出 GPU 编号。每个副本都需要一个完整的 TP 组，本例每组有两个 TP 进程。前两个编号归 `r0`，后两个归 `r1`。
- 五个停驻相位依次形成记录：配置、`r0: [0, 1]`、`r1: [2, 3]`、通过校验的展开结果，最后出现另一份被拒输入。
- 蓝卡是配置里的 GPU 组，橙色表示通过校验后展开的 worker 进程，红色标出被拒 `r0` 组里的重复编号。每种颜色和图例都只随对应对象出现。
- 通过例展开成 `thinker@r0` 和 `thinker@r1` 两个逻辑 stage 实例。每个实例的 `tp_size = 2`，所以完整布局可推出四个 worker 进程。公开 fixture 检查两份展开记录及 GPU 分组，worker 数量则由下面的进程规格和 spawn 代码推出。图中不启动这些进程，也不启动模型。
- 被拒例的 `r0: [0, 0]` 让同一 TP 组的两个进程使用同一张 GPU，配置校验在展开副本前报错。另一组 `r1: [2, 3]` 不能消除这个错误。

### 公式

$$R=2,\qquad T=2,\qquad D=R\times T=4$$

输入列表为 $d$，副本编号为 $r$：

$$G_r=(d_{rT},\ldots,d_{rT+T-1}),\qquad |G_r|=T$$

$$P=R\times T$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $R$ | 整进程副本数 | stage 上的 `num_replicas = 2` |
| $T$ | 一个副本里的 TP 进程数 | stage 上的 `tp_size = 2` |
| $D$ | `replica_devices` 需要的项数 | 两幅图各有四项 |
| $d$ | 按副本顺序排列的 GPU 编号 | `[0, 1, 2, 3]` 和 `[0, 0, 2, 3]` |
| $G_r$ | 分给副本 $r$ 的 GPU 组 | 每幅图的两张分组卡 |
| $P$ | TP 展开后推出的 worker 进程数 | 通过例为四个 |

### 代入图上的数

通过例得到：

$$G_0=(0,1),\qquad G_1=(2,3)$$

$$D=2\times2=4,\qquad P=2\times2=4$$

被拒例得到：

$$G_0=(0,0),\qquad |\{0,0\}|=1\ne2=T$$

所以第二份输入没有通过组内唯一性检查。两份输入都有四项，列表长度正确仍不能保证分组有效。

### 实现怎样分组和检查

`resolve_replica_devices` 先算 `expected = num_replicas × tp_size`，把平铺列表按 `tp_size` 连续切成几组，再检查组内编号是否唯一。随后 `expand_replica_stages` 为每个副本选取对应的一组。对于 TP stage，`replica_stage_gpu` 保留整组编号，不只取一个。

每份展开后的 TP stage 记录，由 `mp_runner` 为每个 TP rank 生成一个 `StageWorkerProcessSpec`。`StageGroup.spawn` 再为每个 spec 启动一个 worker 进程，所以最小完整布局可推出 $2\times2=4$ 个 worker 进程。公开 fixture 没有启动这些进程。

唯一性检查只看同一个 TP 副本内部。它本身不禁止不同副本共用一张 GPU，也不代替后续的 placement、可见设备、显存或启动检查。这些后续检查**不在本步展开**。

### 边界与出处

以下来源位于 sglang-omni<br><code>origin/<wbr>main@<wbr>48ee40b2563492de95<wbr>efc952a0c7470db087d8a9</code>：

- [数量要求、连续分组和逐副本唯一性检查：<code>sglang_omni/config/<wbr>topology.py:237-289</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/config/topology.py#L237-L289)。
- [选择每个副本的设备组，并保留完整 TP 列表：<code>sglang_omni/pipeline/<wbr>replicas.py:214-230,251-268</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/pipeline/replicas.py#L214-L230)。
- [每个 TP rank 一个进程规格：<code>sglang_omni/pipeline/<wbr>mp_runner.py:219-242</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/pipeline/mp_runner.py#L219-L242)；[每个规格启动一个 worker 进程：<code>sglang_omni/pipeline/<wbr>stage_workers.py:422-477</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/pipeline/stage_workers.py#L422-L477)。
- [组内重复的拒绝例：<code>tests/unit_test/pipeline/<wbr>test_replicas.py:115-130</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/tests/unit_test/pipeline/test_replicas.py#L115-L130)。
- [整组展开的通过例及 GPU 分组：<code>tests/unit_test/pipeline/<wbr>test_replicas.py:216-228</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/tests/unit_test/pipeline/test_replicas.py#L216-L228)。

公开测试只经过阅读，没有在本机运行。本步没有运行模型或 GPU。

### 接下来

下一步用另一份公开单测，看两个单进程副本什么时候可以重复使用同一个 GPU 编号。

## 第 8 步 · 不同单进程副本共用一张 GPU

> **一句话：** `num_replicas = 2`、`tp_size = 1` 时，`replica_devices = [0, 0]` 分成 `r0: [0]` 和 `r1: [0]`；每组内部都没有重复，所以两个副本都通过设备分组，并在 GPU 0 上展开。

### 图上是什么

- 这份公开单测输入有一个叫 `s` 的 stage、两个整进程副本，每个副本只有一个进程。`s` 只是小测试里的名字，不是模型名。两个单进程副本是独立的两份，不是一个副本里协作的两个 TP rank。
- 五个停驻相位依次改变同一份记录。先出现平铺列表 `[0, 0]`，第一个 0 形成 `r0: [0]`，第二个 0 形成 `r1: [0]`，两组都通过。展开的 `s@r0` 和 `s@r1` 都使用 GPU 0。最后一相对照第 7 步的另一份输入：两个 0 在同一个 TP2 组里，校验拒绝。
- 蓝卡是配置里的单编号组，橙色标展开的 stage 副本，红色只随最后对比第 7 步的被拒 TP 组出现。每种图例都与对应对象同相出现。
- caption 比较的是分组边界。本步在两个组之间重复 GPU 0，第 7 步是在一个双 TP 进程组内部重复 GPU 0。相同的数字因为分组不同，校验结果也不同。

### 公式

$$R=2,\qquad T=1,\qquad D=R\times T=2$$

副本编号为 $r$：

$$G_r=(d_r),\qquad |G_r|=T=1$$

$$P=R\times T=2$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $R$ | 整进程副本数 | 图上的 `num_replicas = 2` |
| $T$ | 一个副本里的进程数 | 图上的 `tp_size = 1` |
| $D$ | `replica_devices` 需要的项数 | 公开输入的两项 |
| $d_r$ | 分给副本 $r$ 的 GPU 编号 | 两项都是 0 |
| $G_r$ | 副本 $r$ 的单编号 GPU 组 | `r0: [0]` 和 `r1: [0]` |
| $P$ | 展开的单进程 stage 副本数 | `s@r0` 和 `s@r1` |

### 代入图上的数

列表需要的长度是：

$$D=2\times1=2$$

分组得到：

$$G_0=(0),\qquad G_1=(0)$$

每一组分别看：

$$|\{0\}|=1=T$$

所以两组都通过组内唯一性检查。重复发生在两组之间，不在任一组内部。展开时，每个单进程副本都取自己那一组唯一的编号，因此 `s@r0` 和 `s@r1` 都使用 GPU 0。

第 7 步的被拒 TP2 组则是 $G_0=(0,0)$，所以 $|\{0,0\}|=1\ne2=T$。分组不同，结果不同，并不矛盾。

### 实现怎样分开这两种情况

`resolve_replica_devices` 先算 `expected = num_replicas × tp_size`，把平铺列表按 `tp_size` 连续切成几组，再检查组内编号是否唯一。`tp_size = 1` 时，每组只有一个编号，自然满足组内唯一。随后 `expand_replica_stages` 把副本命名为 `s@r0` 和 `s@r1`；`replica_stage_gpu` 为每个单进程 stage 选择 `devices[0]`。

公开的 `test_replicas_may_share_one_device` 单测断言展开后的 GPU 分配是 `[0, 0]`。展开后的 stage 名来自副本展开实现。这份 fixture 不启动模型或 GPU。

### 边界与出处

本步只讲设备分组和副本展开。官方指南还规定，副本共用一张 GPU 时，每个 GPU stage 都要声明总占用预算。后续的 placement、可见设备、显存和启动检查仍然要做，**不在本步展开**。本图不声称启用了 MPS、共享权重、显存一定够、模型已经启动或速度得到提升。

以下来源位于 sglang-omni<br><code>origin/<wbr>main@<wbr>48ee40b2563492de95<wbr>efc952a0c7470db087d8a9</code>：

- [共用同一设备的通过例：<code>tests/unit_test/pipeline/<wbr>test_replicas.py:106-113</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/tests/unit_test/pipeline/test_replicas.py#L106-L113)。
- [单进程副本可以重复编号、与 TP 的区别，以及显存预算条件：<code>docs/basic_usage/<wbr>process_topology.md:96-122</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/docs/basic_usage/process_topology.md#L96-L122)。
- [数量要求、连续分组和逐副本唯一性检查：<code>sglang_omni/config/<wbr>topology.py:237-289</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/config/topology.py#L237-L289)。
- [副本命名和单进程设备选择：<code>sglang_omni/pipeline/<wbr>replicas.py:214-230,251-268</code>](https://github.com/sgl-project/sglang-omni/blob/48ee40b2563492de95efc952a0c7470db087d8a9/sglang_omni/pipeline/replicas.py#L214-L230)。

公开测试只经过阅读，没有在本机运行。本步没有运行模型或 GPU。

### 接下来

下一步回到一个 TP 组，看哪个 rank 接收请求 A、哪个 rank 读取内部工作队列，以及哪个 rank 和其他 stage 收发。

## 第 9 步 · 一个 stage 用上两张 GPU

> **一句话：** `thinker` 仍是一个逻辑 stage。rank 0 接收请求 A，再把给 rank 1 的工作放进内部队列；两边在这一层算出的 17、53 合成 70，只有 rank 0 把 A 的结果交给其他 stage。

### 图上是什么

- 左右两边都只有 `thinker` 一个逻辑 stage 和请求 A。左图 `tp_size = 1`，一个进程使用 GPU 0；右图 `tp_size = 2`，两个进程分别使用 GPU 0、1。这个拓扑背后，每个 TP 进程各存一部分模型权重；权重是模型已经学好、计算时要用的数字。
- 橙框是 OS 进程，蓝框里的 stage 和 scheduler 都保留。scheduler 负责安排这个进程的计算工作。右边蓝框写了两次 `thinker`，但它们是同一个逻辑 stage 的两个 TP 进程，不是两个 stage，也不是第 1 步的两个独立副本。
- 动画先让请求 A 经过 TP1 进程。右图先形成 GPU 0 上的 rank 0（leader），再形成 GPU 1 上的 rank 1（follower），此时请求尚未进入。随后请求 A 只从外部进入 rank 0。箭头表示 rank 0 把给 rank 1 的工作放进内部队列，rank 1 从队列读取工作。两个 rank 一起处理同一个请求。
- 后两相把第 4 步构造的 `RowParallelLinear` 当作 A 里面的一层。rank 0 产生 `A.p0 = 17`，rank 1 产生 `A.p1 = 53`。`SUM all-reduce: 17 + 53 = 70` 读取两个局部结果，让两个 rank 都得到这一层的 70。末相在工作队列旁保留这些变化，并画出 rank 0 在后续计算完成后把 A 的结果交给其他 stage。rank 1 没有外部输入或输出。70 只是这一层的和，不是 A 的最终结果；collective 的内部算法不展开。
- 每个 TP 进程各有一个 OS 进程、一个 scheduler 和一套 model runner。rank 是 TP 进程在组内的编号。这个最小例子只有一个 TP 进程组、一个副本，并且每个 TP 进程使用一张不同的 GPU。手机上省略单独的总数行；`tp_size`、`gpu` 配置和一个或两个 rank 卡给出同样的数量。

### 公式

$$S=1,\qquad P=C=T$$

$$|G|=T,\qquad T=\texttt{tp\_size}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $S$ | 逻辑 stage 数 | 本步只有 `thinker` |
| $T$ | 一个 TP 组的 TP 进程数 | 配置 <code>stages.<wbr>thinker.<wbr>tp_size</code> |
| $P$ | 这个 TP 组的 OS 进程数 | 每个 TP 进程展开一个 OS 进程 |
| $C$ | scheduler 数 | 每个 TP 进程各构造一个 |
| $G$ | 这个 TP 组使用的 GPU 编号集合 | 配置 <code>stages.<wbr>thinker.<wbr>gpu</code> |
| $p_r$ | 复用第 4 步那一层里，rank $r$ 算出的局部结果 | `A.p0 = 17` 和 `A.p1 = 53` |
| $y_{(r)}$ | SUM all-reduce 后，rank $r$ 得到的层内总和 | `A: 17 → 70` 和 `A: 53 → 70` |

这些等式只描述本步的单组、单副本例子。$P$ 不是完整模型所有进程的总数，$|G|$ 也不是完整服务使用的全部 GPU 数。

### 代入图上的数

左图：

$$T=1,\qquad S=1,\qquad P=C=1$$

$$G=\{0\}$$

右图：

$$T=2,\qquad S=1,\qquad P=C=2$$

$$G=\{0,1\}$$

在请求 A 里，复用第 4 步的那一层得到：

$$p_0=17,\qquad p_1=53$$

$$y_{(0)}=y_{(1)}=p_0+p_1=17+53=70$$

所以逻辑 stage 仍是 1，进程和 scheduler 都从 1 变 2，GPU 编号从 `{0}` 变 `{0, 1}`。这些数由配置展开得到，不是性能实测。70 只属于这个构造层，不是整个请求的最终输出。

### 这和复制有什么不同

第 1 步复制整个独立进程，不同副本可以处理不同请求。本步把一个 TP stage 的权重和计算分到多个 TP 进程，它们共同处理同一个请求。两种配置都会增加进程，不能只看进程数判断用了哪一种。

本图不声称显存恰好减半或速度翻倍。权重切分有模型结构约束，其他状态和缓冲区也不一定平分；TP 还需要在组内进程之间通信。这里只讲拓扑，不测量显存或延迟。

**选择边界 · 未画出：** ML Systems 第 4 章第 1 步使用构造数字：4 张 GPU 花 $8+2=10$ ms，8 张 GPU 花 $4+7=11$ ms。计算少了 4 ms，通信多了 5 ms，所以更多 GPU 反而晚 1 ms。这些是教学数字，不是 Qwen 实测。本书第 8 章第 6–8 步讲单变量 A/B 方法，第 13 章第 4–5 步只给 TP1 单卡预算约束，不给 TP2 每个进程的显存账。用这些比较来选择 TP 大小；本步不选获胜配置。

### 边界与出处

配置先让一个 TP stage 独占一个逻辑进程，再把这个逻辑进程展开成 $T$ 个 OS 进程；`tp_size > 1` 时，`gpu` 必须给出 $T$ 个不同的 GPU 编号。拓扑层允许声明 TP，但具体 stage 的模型实现也必须支持它。本例选用有 TP 入口的 Qwen3-Omni `thinker`，不把同一个例子套到所有 stage。

rank 0 得到 `role="leader"`、真正的 `recv_endpoint`，以及 `follower_work_queues`、`follower_abort_queues` 和 `follower_admin_result_queues`。rank 1 得到 `role="follower"`、`recv_endpoint=""`，以及自己的内部 work、abort 和 admin-result 队列。只有 rank 0 接收外部 stage 消息，并把结果或结束消息发给其他 stage。每个 rank 都保留 scheduler，各自做调度决定。工作队列和 SUM all-reduce 做不同的事：队列分发请求工作，模型的 collective 合并层内局部结果。abort、admin 队列和 collective 的内部算法**不在本步展开**。

以下来源位于 sglang-omni<br><code>origin/<wbr>main@<wbr>52aab78e85f15da0e<wbr>85d1dbdee3bfe6ffc7cbc84</code>，另有其固定的 SGLang 版本：

- [`tp_size` 默认值与范围：<code>sglang_omni/config/<wbr>schema.py:405-438</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/config/schema.py#L405-L438)；[TP 的 GPU 列表校验：同文件 `:511-529`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/config/schema.py#L511-L529)。
- [TP stage 独占 logical process：<code>sglang_omni/config/<wbr>schema.py:1294-1305</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/config/schema.py#L1294-L1305)；[TP 进程名：<code>sglang_omni/config/<wbr>topology.py:365-397</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/config/topology.py#L365-L397)。
- [TP 进程和 GPU 的展开：<code>sglang_omni/pipeline/<wbr>mp_runner.py:449-461</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/mp_runner.py#L449-L461)；[leader、follower 的 endpoint 和队列：<code>mp_runner.py:<wbr>462-530</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/mp_runner.py#L462-L530)；[每个 TP 进程启动独立 OS 进程：`stage_workers.py:422-477`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/stage_workers.py#L422-L477)。
- [每个 TP 进程构造 stage：`stage_workers.py:886-903`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/stage_workers.py#L886-L903) 和 [scheduler：同文件 `:1043-1052`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/stage_workers.py#L1043-L1052)；[只有 rank 0 对外交接并分发工作：<code>docs/developer_reference/<wbr>config.md:369-381</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/docs/developer_reference/config.md#L369-L381)。
- [`thinker` 接收并传递 `tp_size`：<code>sglang_omni/models/qwen3_omni/<wbr>stages.py:1230-1237,1287-1288</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/models/qwen3_omni/stages.py#L1230-L1237)；[固定的 `sglang==0.5.23`：`pyproject.toml:23-36`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/pyproject.toml#L23-L36)。
- SGLang `v0.5.23`（commit <code>297e54fd105e974cdf40<wbr>1e5b4d20253a22c16f90</code>）的 [ColumnParallelLinear 按 `tp_size` 分权重：<code>python/sglang/srt/layers/<wbr>linear.py:469-499</code>](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/layers/linear.py#L469-L499) 和 [RowParallelLinear 的局部计算与 all-reduce：同文件 `:1751-1756,1784-1811`](https://github.com/sgl-project/sglang/blob/297e54fd105e974cdf401e5b4d20253a22c16f90/python/sglang/srt/layers/linear.py#L1751-L1811)。第 4–6 步已经展开这些切分和返回规则。第 9 步把第 4 步构造的行并行算式放进请求 A，不把 70 当成整个模型的输出。

### 接下来

收尾 caption 问下个请求该去第 1 步的哪一份。第 3 章第 1 步用两个副本轮流接来回答：A、C 去第 0 份，B 去第 1 份，每个请求都记下自己的绑定。后面的步骤再讲完成、取消和释放。
