## 第 1 步 · 先跟一条请求，再数进程

> **一句话：** 构造的图像＋声音请求经过六个 stage，在同一个 `pipeline` 进程里输出文字；text-only 只限定输出，不限定输入模态。

### 图上是什么

- stage 是请求路上的一件工作，process 是运行这些工作的程序。构造请求 R 有一张图、一段声音和一个问题，只要求文字回答。
- 纯文字路线依次出现 R 的工作。`preprocessing` 准备请求，`image_encoder` 把图像变成特征，`audio_encoder` 把声音变成特征，`mm_aggregate` 汇合特征，`thinker` 写出回答 token，`decode` 把 token 变成文字。
- 这些工作出现后，才数出 `4 + 2 = 6 个 stage` 共用 GPU 0 上的一个 `pipeline` 进程。text-only 说的是输出；R 的输入仍有图像、声音和文字。
- 默认语音随后增加声音输出。它的 thinker 自己汇合输入，没有单独的 `mm_aggregate`；`decode` 返回文字，`talker_ar` 写声音 codes，`code2wav` 把 codes 变成声音。七个 stage 用七个进程和两张 GPU。
- 蓝色共享 realtime 面板最后出现，承接第 12 章。`dialog` 控制 session，没有 `decode`。七个 stage 用七个进程和一张 GPU。`max_sessions` 是必填的已打开 session 上限。

### 图上的请求与进程数

| 纯文字 stage | 为请求 R 做的工作 |
|---|---|
| `preprocessing` | 准备图像、声音和问题 |
| `image_encoder` | 把图像变成特征 |
| `audio_encoder` | 把声音变成特征 |
| `mm_aggregate` | 汇合特征 |
| `thinker` | 写出回答 token |
| `decode` | 把回答 token 变成文字 |

| 配置 | stage 与工作 | 进程与 GPU |
|---|---|---|
| 纯文字 HTTP | 6 个，最后是文字 | 6 个共用一个 `pipeline` 进程；1 张卡 |
| 默认语音 HTTP | 7 个，最后是文字和声音 | 7 个，每个 stage 一个；2 张卡 |
| 共享 realtime | 7 个，有 `dialog`、没有 `decode` | 7 个，每个 stage 一个；1 张卡 |

默认语音的 `4 + 1 + 2 = 7` 分别是 GPU 0 上四个 stage 进程、GPU 1 上一个和两个 CPU 进程。共享 realtime 的 `5 + 2 = 7` 是 GPU 0 上五个和 CPU 上两个。图中画的是启动形态，不是实测占用率。

### 边界与出处

纯文字路线和进程分组来自 `sglang_omni/models/qwen3_omni/config.py:136-147,257-265,412-422`；两种 HTTP 模式都接受多模态输入（`docs/cookbook/qwen3_omni.md:206-208`）。默认语音来自 `config.py:268-318,425-452`。共享 session 的 stage 清单来自 `config.py:524-604`。session 类选择 realtime deployment 工厂，并要求填写 `max_sessions`，见 `config.py:607-622`；`sglang_omni/models/qwen3_omni/realtime.py:12-19` 把这个值用作连接上限。进程数不含 HTTP server 和 coordinator。

### 接下来

第 2 步跟随同一条多模态请求走过纯文字和默认语音 HTTP 路线，先给出五轴地图，再展示输入在哪里汇合、语音 stage 什么时候运行。第 12 章的两类时钟留在共享 realtime 配置。

## 第 2 步 · 先汇合输入，再选择输出

> **一句话：** 同一条请求在 `mm_aggregate` 或 thinker 内汇合实际输入；要声音时才增加 talker 和 code2wav。

### 图上是什么

- 开场地图把本步标为 `1/5 · 输出路线`。后面依次是第 3–5 步的摆卡、第 6 步的精度、第 7–8 步的容量，以及第 9–10 步的证据。手机保留各轴名称和说明，省略这些步号范围。
- 构造请求 R 输入文字、图像和声音。`modalities` 只写客户端要的输出种类，公开请求的默认值是 `["text"]`。
- 纯文字部署中，三条蓝箭头把当前活跃的输入分支送入 `mm_aggregate`。这个 stage 等活跃分支到齐并汇合，再由 thinker 计算、decode 返回文字。
- 语音部署中，同样三条箭头进入 thinker。语音图没有单独的 `mm_aggregate`，thinker 负责同一项等待和汇合。只输出文字时，talker 和 code2wav 仍跳过。
- 加入 `"audio"` 只改变请求的输出。原有蓝色 thinker→decode 路线保留，橙色 thinker→talker→code2wav 分支随后出现。
- 桌面同时保留两种部署；手机在同一面板依次展示，末尾列出两个汇合者。图中只展开 thinker 的输入汇合和输出路线，不画 talker 自己的早到输入投影。

### 图上的路线

| 服务器与请求输出 | 输入汇合者 | 终点 stage |
|---|---|---|
| 纯文字，文字 | `mm_aggregate` | `decode` |
| 语音，文字 | `thinker` | `decode` |
| 语音，文字和声音 | `thinker` | `decode` 和 `code2wav` |

`mm_aggregate` 是汇合 stage，不是另一个模型。纯文字图把 `wait_for` 和 `merge_for_thinker` 交给它；语音图把这两项设置移到 thinker。code predictor 仍在 `talker_ar` 内，不会增加第八个 stage。

### 出处

输入路线和汇合者：`sglang_omni/models/qwen3_omni/config.py:52-189`。输出路线和终点：`sglang_omni/models/qwen3_omni/config.py:212-302`；`sglang_omni/models/qwen3_omni/request_builders.py:200-261`。code predictor 的位置见 `sglang_omni/models/qwen3_omni/placement.py:37-40`。请求行为：`docs/basic_usage/omni.md:22,154-170,199-200,359,386-395`；`docs/cookbook/qwen3_omni.md:206-208`。

### 接下来

声音启用 talker 后，它放在哪张 GPU 会改变首音等待。

## 第 3 步 · 两个 TP rank，再看两把尺

> **一句话：** TP2 用 GPU 4、5 上的两个进程共同运行一个 thinker；只有 talker 移到 GPU 2，两种负载各用一把标清的尺子。

### 图上是什么

- 公开 H200 实验使用 TP2：两个 TP 进程共同运行一个 thinker，不是两个 thinker。rank 0 是 GPU 4 上的 leader，rank 1 是 GPU 5 上的 follower。只有 leader 接收外部请求并把结果发给其他 stage；follower 从内部工作队列读活，本页没有外部输入或输出。这条路线与 Omni 第 2 章第 9 步相同，后续部分结果交换不画。
- code2wav 始终与 rank 1 一起留在 GPU 5。共用时 talker 在 GPU 4，要等 thinker 当前轮次；只有 talker 移到 GPU 2 独占，两个 TP rank 和 code2wav 都不动。第 7 步的 `r0/r1` 是 talker + code2wav 副本对，不是这里的 TP rank。
- 首音是首个返回的声音 chunk，不证明扬声器已经播放。p90 表示 90% 的实测等待不超过标记，p50 表示 50%。每个标记是两次测量汇总之值的均值；p90 和 p50 标记不指向同一条请求轨迹。
- 8 路并发的两行共用 0–11 秒尺，都从 0 开始。两次 p90 首音的均值标记为 2.680 和 1.439 秒，两次 p50 请求结束的均值标记为 10.0475 和 9.1875 秒。结束标记使用 end-to-end latency，也就是从请求开始到完成的耗时。
- 单请求面板另用 0–120 指数尺，每项都以共用 = 100。首音从均值 0.4885 秒降到 0.3445 秒，指数变成 70.5；请求结束的指数升到 114–117。来源没有给单请求绝对总耗时秒数，所以舞台不把这项总耗时画到秒尺上。
- 每次只有一个请求时，没有争抢可消除。独占后 thinker 到 talker 的交接还要跨设备。PR #1235 把这个交接列为总耗时增加 14–17% 的部分原因，没有给更细的耗时分解。

### 公式

$$
\overline{F}=\frac{F_1+F_2}{2},\qquad \overline{E}=\frac{E_1+E_2}{2}
$$

$$
\overline{U}=\frac{U_1+U_2}{2},\qquad I_F=100\frac{\overline{U}_{alone}}{\overline{U}_{shared}},\qquad I_E=100+r
$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $F_1,F_2$ | 两次 8 路并发 p90 首音汇总之值 | 秒 | PR #1235 摆卡实验 |
| $E_1,E_2$ | 对应的 8 路并发 p50 端到端汇总之值 | 秒 | PR #1235 摆卡实验 |
| $U_1,U_2$ | 两次单请求 TTFA 数值，不声称百分位 | 秒 | PR #1235 单请求实验 |
| $\overline{F}$ | 两次首音汇总之值的均值 | 秒 | 本步 |
| $\overline{E}$ | 两次请求结束汇总之值的均值 | 秒 | 本步 |
| $\overline{U}$ | 两次单请求 TTFA 数值的均值 | 秒 | 本步 |
| $I_F$ | 独占首音指数，共用 = 100 | 70.5 | 本步 |
| $r$ | 来源给出的单请求总耗时增幅 | 14–17% | PR #1235 |
| $I_E$ | 独占请求结束指数，共用 = 100 | 114–117 | 本步 |

### 代入图上的数

8 路并发把下列标记放到同一把秒尺上：

$$
\overline{F}_{shared}=(2.697+2.663)\div2=2.680\ \text{s},\qquad
\overline{F}_{alone}=(1.463+1.415)\div2=1.439\ \text{s}
$$

$$
\overline{E}_{shared}=(10.043+10.052)\div2=10.0475\ \text{s}
$$

$$
\overline{E}_{alone}=(8.937+9.438)\div2=9.1875\ \text{s}
$$

首音降幅是 $(1-1.439\div2.680)\times100\%\approx46\%$。舞台在标记旁保留原始数对，便于核对每个均值。

单请求的首音均值与归一化指数如下：

$$
\overline{U}_{shared}=(0.484+0.493)\div2=0.4885\ \text{s},\qquad
\overline{U}_{alone}=(0.346+0.343)\div2=0.3445\ \text{s}
$$

$$
I_F=100\times0.3445\div0.4885\approx70.5,\qquad I_E=100+(14\text{ 到 }17)=114\text{–}117
$$

两种负载使用各自标明单位的尺子。本章不把单请求指数换算成虚构秒数，也不把它与 8 路并发的测量合并。

### 边界与出处

PR #1235 说明每组在 8 路并发下测量 16 个请求，两组交错执行且每次只运行一个服务器。表中给出本步使用的四个 p90 首音值和四个 p50 端到端值，也给出单请求 TTFA 数对和总耗时相对增幅 14–17%。这些 benchmark 行没有报告 successful/total、非空样本数或 null/infinity 处理，单请求样本数也未报告。本章不拿另一项 8/8 smoke test 代替这些缺失边界。

两个 p50 端到端差值分别是 −11.0% 和 −6.1%。两次方向一致，但 PR #1235 明确说每个差值都在这台机器校准出的 10–30% 噪声带内。舞台保留这条限制，不把它说成确定的端到端收益。固定版本 tuning 指南发布四舍五入范围和相同的测量边界（`docs/cookbook/qwen3_omni/tuning.md:52-69`）。TP 路线沿用 Omni 第 2 章第 9 步及 `sglang_omni/pipeline/mp_runner.py:449-530`、`stage_workers.py:886-903`、`docs/developer_reference/config.md:369-381`。本页只画内部工作队列，模型后续的部分结果交换不展开。这些是 H200、thinker TP2 的公开实验。第 10 步改为 TP1，也就是一个 thinker 进程。拓扑不同，TP2 的测量不能证明 TP1 更好，所以第 10 步必须重新做 A/B 比较。

### 接下来

下一步离开这些 H200 TP2 测量，换用新的 H100 TP1 同卡示例，把五个 GPU stage 装进一张卡并核算它们申报的显存份额。

## 第 4 步 · 同一个整卡分母与 73% AR 预算

> **一句话：** AR 是 auto-regressive 生成；所有百分比都以整张 H100 为分母，thinker 的 78% 拆成 73% AR-stage 预算和 5 个百分点的 encoder 余量。

### 图上是什么

- 本步换用新的 H100 TP1 同卡构造例，不再沿用第 3 步的 H200 TP2 测量。AR 是 auto-regressive：每个新 token 或 code 都利用前面的 token 或 code 计算。所有百分比的分母都是整张物理 H100，不是某个 stage 分到的份额。
- thinker 为整个 stage 申报 78%。这份预算拆成 73% 的有效 AR-stage 预算和整卡 5 个百分点的 encoder 余量。AR-stage 预算覆盖权重、工作显存和 KV cache，但来源没有给出三者的实测拆分。
- 第一行分支说的是本例配置：`thinker.engine.mem_fraction_static` 未设置，所以由工厂推导 73%。第二行列的是其他显式设置，不是本例配置：显式写 0.78 会匹配 stage 申报，让 AR 保持 78% 并跳过预留；显式写 0.73 会与申报的 0.78 冲突并被拒绝。5 个百分点是整卡 100 等份中的 5 份，不是 78% 的 5%。
- `image_encoder` 和 `audio_encoder` 各自申报 2%，用于自己的 encoder 权重和工作显存。`talker_ar` 申报 10%，用于声音 code 权重、工作显存和 KV。`code2wav` 申报 2%，用于 codec 权重和工作显存。
- `encoder_mem_reserve` 是 thinker AR 之外的 encoder 工作余量，不同于两个 encoder stage 自己的 2% + 2%。其余 6% 没有 stage 申报内容，也不是实测空闲显存。
- 手机上的行标签缩短后，仍保留同样的 stage、百分比和内容。表头说明这些是预算内容，不是实测占用。

### 公式

$$
A=F-E
$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $A$ | thinker 权重、工作显存和 KV 的有效 AR-stage 预算 | 0.73 | 本步 |
| $F$ | 整个 thinker stage 的申报预算 | 0.78 | H100 BF16 配置 |
| $E$ | AR 定预算前减去的 encoder 余量 | 0.05 | thinker 工厂默认值 |

### 代入图上的数

$$
A=0.78-0.05=0.73=73\%
$$

这里减去的是整卡的 5 个百分点，不是 78% 的 5%。申报的 stage 总和仍是 `2 + 2 + 78 + 10 + 2 = 94%`。把 78% 拆成 73% 和 5%，不会给整卡多加 5%。其余 `100 − 94 = 6%` 在申报比例之外，不是实测空闲显存。

### 边界与出处

配置数值来自 `examples/configs/qwen3_omni_colocated_h100_bf16.yaml:7-20`。`gpu_memory_fraction` 是每个 stage rank 占总物理 GPU 显存的比例（`sglang_omni/config/schema.py:443-448`）。预留机制见 `sglang_omni/models/qwen3_omni/stages.py:155-215,1230-1243,1358-1373`；encoder 余量说明见 `backend/server_args_builder.py:176-210`，其中 `backend/` 是 sglang_omni/scheduling/sglang_backend/ 的缩写。没有显式 `thinker.engine.mem_fraction_static` 时，工厂推导 73%。显式写 0.78 会匹配 stage 申报，让 AR 保持 78% 并跳过预留；显式写 0.73 与申报的 0.78 不同，会被拒绝（`tests/unit_test/qwen3_omni/test_sglang_ar_budget.py:491-511,540-562`）。按字节申报 KV 会跳过比例调整（`stages.py:1384-1402`）。

上游 SGLang 把 `mem_fraction_static` 定义为模型权重和 KV cache 池的静态分配比例（`python/sglang/srt/arg_groups/fields/schedule.py:27-30`，SGLang 0.5.23）。Omni 的同卡路径还把 0.73 作为有效 AR-stage 总预算；KV 配置器从这个总预算中减去实测的进程和 stage 占用（`sglang_omni/model_runner/sglang_model_runner.py:229-237`）。来源没有公布本步的权重／工作显存／KV 拆分，所以舞台只标预算覆盖的内容，不给三部分分别编 GB 数值。

图外规则：这套同卡布局只能 TP 1。worker 是运行这套部署的一组进程，一个同卡 worker 不能给 stage 增加进程副本；更多副本要作为 router 后面的独立 workers 运行。每个 GPU stage 都要申报预算（`sglang_omni/models/qwen3_omni/placement.py:55-60,84-108,122-187`）。

### 接下来

下一步用另一个以 GB 计算的视频算例，检查它能否装进一张卡。

## 第 5 步 · 降低 context 上限，让 BF16 账目装进一卡

> **一句话：** 当前移卡后的账按一位小数是 `80.9 − 80 = 0.9 GB`，默认两卡布局仍超出；把 context 降到 32,768 后，这份下限账得到 77.745728 GB，空余 2.254272 GB。

### 图上是什么

- 开头先给构造账的直观判断 `80.9 − 80 = 0.9 GB 超出`。这是当前 65,536 token 例在 talker 移到 GPU 1 后的结果，默认两卡布局仍装不下。
- 完整回指是 Learning SGLang 第 19 章第 4 步。此前的 32,768 token 视频测试最低账在移卡前是 85.7 GB，大于 80 GB 显卡，所以 talker 移到 GPU 1。`85.7 > 80` 是旧例移卡前的账，`80.9 > 80` 是当前例移卡后的账。
- 构造显卡有 80 GB。context 上限是这份 KV 算例使用的 token 上限。PR #2735 之后，当前默认从 Instruct checkpoint 的 context 取得 65,536 token。Learning SGLang 第 19 章第 1 步给出 30.5B 个 thinker 权重，每个占 2 B，权重账为 61.0 GB。
- Learning SGLang 第 19 章第 4 步给出 KV 结构：`48 层 × 4 组 × 每组 128 个数 × 2 (K, V) × 2 B = 每 token 98,304 B`。这份构造下限账把精确结构取小为 `96,000 B = 每 token 96 KB`，并使用 `1 GB = 1,000,000 KB`，不声称这是精确字节实测。
- 第 4 步给出视频预留 4.0 GB、其他 stages 4.8 GB、比例外预留 4.8 GB 和 talker 8.0 GB。加上 61.0 GB 权重，KV 前合计 82.6 GB。比例外预留只算入一次，不再减一次。
- 两栏直接给出 KV 结果，不展开 `token 数 × 96 KB`；完整乘法在下面。当前默认的 KV 是 6.291456 GB，移卡前合计 88.891456 GB；移走 talker 后剩 80.891456 GB，精确超出 0.891456 GB。选择的修复栏沿用此前的 32,768 token 上限。KV 减少 3.145728 GB，得到 77.745728 GB，空余 2.254272 GB。
- 四根柱共用 0–90 GB 刻度和同一条 80 GB 虚线。蓝色留在 GPU 0，橙色是 talker，红色是超出显卡的部分。收尾把 32,768 token 上限交给第 10 步；每种 checkpoint 仍要分别检查显存并通过 readiness。

### 公式

$$
\begin{gathered}
K_{layout}=L\times H_{kv}\times d\times2\times b=98{,}304\ \mathrm{B}\\
k=96\ \mathrm{KB}=96{,}000\ \mathrm{B}\le K_{layout}\\
B=W+V+O+H+X\\
K_n=n\times k\times10^{-6}\ \mathrm{GB}
\end{gathered}
$$
$$
\begin{gathered}
T_n=B+K_n\\
S_n=T_n-X\\
D_n=S_n-C
\end{gathered}
$$

| 符号 | 含义、大小和来源 |
|---|---|
| $L$ | thinker 层数：48，来自 Learning SGLang 第 19 章第 4 步的 `OMNI_LAYERS`。 |
| $H_{kv}$ | 每层的 K/V 组数：4，来自第 19 章第 4 步的 `OMNI_KV_HEADS`。 |
| $d$ | 每组保存的数值个数：128，来自 `HEAD_DIM`。 |
| $b$ | 每个 BF16 数值的字节数：2 B，来自 `BYTES` 和 `16 bit ÷ 8`。 |
| $K_{layout}$ | 一个 token 在所有层的 K、V 精确字节数：$L\times H_{kv}\times d\times2\times b=98{,}304$ B。 |
| $k$ | 这份下限账使用的取小速率：每 token 96 KB = 96,000 B，由 $K_{layout}$ 取小；`1 GB = 1,000,000 KB`。 |
| $B$ | KV 前的共用合计：$W+V+O+H+X$，82.6 GB。 |
| $W$ | thinker 权重：`30.5B × 2 B`，61.0 GB。 |
| $V$ | 视频 encoder 预留：`5% × 80 GB`，4.0 GB。 |
| $O$ | 其他 stages：`(2% + 2% + 2%) × 80 GB`，4.8 GB。 |
| $H$ | 申报比例之外的预留：`6% × 80 GB`，4.8 GB。 |
| $X$ | talker：`10% × 80 GB`，8.0 GB。 |
| $n$ | token 上限：当前默认的 65,536，或所选修复的 32,768。 |
| $K_n$ | 上限为 $n$ 时的 KV cache：$n\times96\ \mathrm{KB}$，6.291456 或 3.145728 GB。 |
| $T_n$ | 移卡前合计：$B+K_n$，88.891456 或 85.745728 GB。 |
| $S_n$ | 移卡后仍需的显存：$T_n-X$，80.891456 或 77.745728 GB。 |
| $C$ | 本例的 H100 容量：Learning SGLang 第 19 章第 4 步的 80 GB。 |
| $D_n$ | 移卡后需求减显卡容量：+0.891456 GB 超出；−2.254272 GB 在这项下限账目中放得下。 |

### 图外推导

这里 `30.5B = 30.5 × 10^9 个权重`，`2 B` 是每个 BF16 权重占 2 字节，所以 `30.5 × 2 = 61.0 GB`。另外四项是 `5% × 80 = 4.0 GB`、`(2% + 2% + 2%) × 80 = 4.8 GB`、`6% × 80 = 4.8 GB` 和 `10% × 80 = 8.0 GB`。

- 当前默认，$n=65{,}536$：`K_n = 65,536 × 96 KB = 6.291456 GB`，`T_n = 82.6 + 6.291456 = 88.891456 GB`。
- 当前移卡后：`S_n = 88.891456 − 8 = 80.891456 GB`，`D_n = 80.891456 − 80 = 0.891456 GB`，仍然超出。按一位小数就是舞台上的 `80.9 − 80 = 0.9 GB 超出`。
- 选择的修复，$n=32{,}768$：`K_n = 32,768 × 96 KB = 3.145728 GB`。上限减半后，KV 减少 `6.291456 − 3.145728 = 3.145728 GB`。
- 在移卡后减去这部分：`80.891456 − 3.145728 = 77.745728 GB`，`80 − 77.745728 = 2.254272 GB` 空余。

4.8 GB 比例外预留已经计入 $B=82.6$ GB。移卡后只减 $X=8.0$ GB；$H$ 仍留在 $S_n$ 中，不能再减一次。移卡前，默认与修复算例分别是 88.891456 和 85.745728 GB。修复栏移卡后的合计也可写成 `85.745728 − 8 = 77.745728 GB`。

### 边界与出处

数值由 `src/omni/numbers.ts` 推导，其中权重数量和 KV 结构从 `src/numbers.ts` 导入。Learning SGLang 第 19 章第 1 步从 Instruct checkpoint 的 tensor 形状数出 30.5B 个 thinker 参数，并按每个 BF16 参数 2 字节保存。Learning SGLang 第 19 章第 4 步推出精确的 98,304 字节 KV 结构，也提供此前的 32,768 token 教程快照。那一步的视频测试最低账在移卡前是 85.7 GB，所以 talker 移到 GPU 1。本步把精确结构取小为 96,000 字节的教学速率，再按十进制 `1 GB = 1,000,000 KB` 换算，所以后续合计仍是构造下限，不是精确字节总量。PR #2735 之后，SGLang-Omni 默认从 checkpoint context 读取 thinker 上限，Instruct checkpoint 是 65,536 token。80 GB 构造卡和另外四项 GB 数值都由第 4 步的百分比推出，不是实测占用。这些是配置构造下限，不是实测峰值显存，也不证明任一 checkpoint 能运行。

### 接下来

下一步对照 checkpoint 精度。第 10 步随后沿用这里的 32,768 token 上限，先检查两种 checkpoint，再开始 A/B 计时。

## 第 6 步 · 量化范围，不是显存总账

> **一句话：** 表中列出每个组件的参数量和 checkpoint 量化哪些权重，不把这些 bit 数换成 GB 总账。

### 图上是什么

- 权重是模型保存的一个数，一个 bit 是一个 0 或 1。`P` 是四舍五入后的权重个数，台上直接标明来源是 Learning SGLang 第 19 章第 1 步。BF16 下每个组件都是 16 bit。
- 先出现组件行，再出现 FP8 列：thinker 和 talker 的选定权重用 8 bit，声音 encoder、图像 encoder 和 code2wav 被排除，仍是 16 bit。另一行范围记录用大白话列出输出、每个 token 的数列（embeddings）、数值缩放（归一化）和 gate。gate 选择一个小型子网络，在 INT4 下保持 16-bit float；这行其他 tensor 仍是 BF16，所以 INT4 格写「gate：float；其余：BF16」。最后出现 INT4 列：只有 thinker 层用 4 bit；talker、两个 encoder 和 code2wav 仍用 16 bit BF16。
- 下一相进一步把 INT4 限定为 `thinker.model.layers`，每组 128 个权重，`mlp.gate` 仍用 16 bit。表中因此没有把 30.5B 个 thinker 参数全说成 INT4。
- 再下一相在桌面重复第 5 步的 BF16 thinker KV 结构：`48 × 4 × 128 × 2 × 2 B = 每 token 98,304 B`。手机不重复算式，直接写 KV 和工作显存是分开的运行预算。工作显存是模型运行时使用的临时空间，所以本表没有 GB 总账。
- 两种布局都用 `30.5B ≈ 9 × 3.3B` 说明两个较大参数量的相对大小。桌面在末行保留判断边界，手机把「无总账或赢家」写进标题。这里没有实测的精度赢家。第 10 步仍分别检查显存、readiness、输出质量并做本地 A/B。

### 公式与符号

$$B_w^{\mathrm{nominal}}=\frac{p_w}{8}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $p_w$ | 一个选定权重使用的 bit 数 | BF16 为 16，FP8 选定权重为 8，INT4 选定权重为 4 |
| $B_w^{\mathrm{nominal}}$ | 同一个选定权重的标称载荷字节数，不含 scales、打包和其他 metadata | 只作单位换算 |

这个公式只换算一个选定权重的标称载荷。量化 scales、打包和其他 metadata 不在这项换算里。公式不对组件、加载的 stage 或正在运行的服务器求和。

### 代入图上的数

| 组件 | 参数量（四舍五入） | BF16 | 原生 FP8 | AutoRound INT4 |
|---|---:|---:|---:|---:|
| thinker，包括输出层 | 30.5B | 16 | 选定权重 8 bit | 仅 transformer 层 4 bit |
| talker＋code predictor | 3.3B | 16 | 选定权重 8 bit | 16，BF16 |
| 输出、每个 token 的数列（embeddings）、数值缩放（归一化）和 `mlp.gate`（选择小型子网络） | 已含在上面两行 | 16 | 16，排除 | gate：16-bit float；其他 tensor：BF16 |
| 声音 encoder | 0.65B | 16 | 16，排除 | 16，BF16 |
| 图像 encoder | 0.54B | 16 | 16，排除 | 16，BF16 |
| code2wav | 0.22B | 16 | 16，排除 | 16，BF16 |

一个参数就是一个保存的权重。四舍五入后的参数量来自 `OMNI_PARAMS_B`，Learning SGLang 第 19 章第 1 步按 checkpoint tensor 形状数出这些值。台上也写出 `30.5B ≈ 9 × 3.3B`。桌面上的 BF16 thinker KV 例子仍是 `48 × 4 × 128 × 2 × 2 B = 每 token 98,304 B`；手机保留分开预算的说明，不重复这个算式。这是 BF16 的结构，不代表其他 checkpoint 的 KV 或总显存。

### 图外推导

标称载荷换算得到：一个 BF16 权重是 `16 ÷ 8 = 2 B`，一个 FP8 选定权重是 `8 ÷ 8 = 1 B`，一个 INT4 选定权重是 `4 ÷ 8 = 0.5 B`。量化 scales、打包和其他 metadata 不在这项换算里，这些值也没有求和。

FP8 checkpoint 的 `quantization_config.ignored_layers` 排除了 `thinker.visual`、`thinker.audio_tower`、`code2wav`、`lm_head`、layernorms、`mlp.gate`、`_norm`、`embed_tokens` 和 `codec_embedding`。INT4 checkpoint 设置 `block_name_to_quantize: "thinker.model.layers"` 和 `group_size: 128`；它的 `extra_config` 让 `mlp.gate` 保持 16 bit 浮点数。这些例外说明表中为什么写选定权重，而不是整个组件。

### 边界与出处

教程文档给出约 60、40、30 GB，却没有说明这些值是权重本身、加载的 stages、运行峰值还是整个服务器。本章不拿它们做预算或精度推荐（`docs/cookbook/qwen3_omni.md:181-200`）。BF16 仍是默认值，原生 FP8 使用 checkpoint 自带的精度配置，不靠 `--dtype fp8` 选择（`docs/cookbook/qwen3_omni.md:153-169`；`sglang_omni/models/weight_loader.py:19-42`）。兼容矩阵不变（`docs/cookbook/qwen3_omni.md:25-44`）。

量化范围来自固定的 [FP8 checkpoint 配置](https://huggingface.co/marksverdhei/Qwen3-Omni-30B-A3B-FP8/blob/042db39a102171d5994b72ab717fade92e80061a/config.json)和 [INT4 checkpoint 配置](https://huggingface.co/Intel/Qwen3-Omni-30B-A3B-Instruct-int4-AutoRound/blob/c3ef7bbf0b9d866866136c1d08b6314d27f7e151/config.json)。本章没有本地显存、速度或输出质量测量。

### 接下来

第 7 步改的是容量，不是精度：replica2 增加一对 talker 和 code2wav，每个 talker 仍有 32 个请求的运行上限。

## 第 7 步 · 增加一对语音副本

> **一句话：** replica2 增加第二对 talker 和 code2wav，每个 talker 仍最多同时处理 32 个请求。

### 图上是什么

- 运行上限是一个 stage 同时最多处理多少请求。它是 scheduler 限制，不是实测完成速度。
- 默认语音把 `image_encoder`、`audio_encoder`、thinker 和 code2wav 留在 GPU 0。唯一的一个 talker 使用 GPU 1，上限为 32。这幅图里的 code2wav 没有移到 GPU 1。
- 一个 replica pair 是共同工作的 `talker_ar + code2wav`。replica2 把两个 encoder 和 thinker 留在 GPU 0，再运行两对：`r0` 是 GPU 1 上的第一对，`r1` 是 GPU 2 上的第二对。每个 talker 的上限仍是 32。
- 两对副本配置的是请求容量，不是每秒完成多少请求。

### 代入图上的数

| 部署 | talker + code2wav 进程数 | 每个 talker 的运行上限 |
|---|---:|---:|
| 默认语音 | 1 + 1 | 32 |
| replica2 | 2 + 2 | 32 |

### 边界与出处

图外事实：thinker 默认最多运行 64 个请求。进程总数是 `5 个不变 + 2 个 talker_ar + 2 个 code2wav = 9`，不变的五个是 preprocessing、image encoder、audio encoder、thinker 和 decode。每个副本 GPU 给 talker 和 code2wav 申报 `12.3% + 1.4% = 13.7%`。这些事实没有画在本步舞台上。

上限来自 `sglang_omni/models/qwen3_omni/stages.py:1276-1286` 和 `sglang_omni/models/qwen3_omni/config.py:37,454-496`。位置、进程数和比例来自 `examples/configs/qwen3_omni_speech_replica2.yaml:1-42`。默认配对让每路 code2wav 流留在一卡，自定义策略不保证 `r0/r0` 和 `r1/r1` 配对。

### 接下来

下一步用这两个 talker 推导每个 code2wav 进程自己的 codec 状态池。

## 第 8 步 · 两个独立状态池与池满分支

> **一句话：** 两个 talker 让每个 code2wav 进程配置 64 个状态位。状态池满了仍接收流，改用重读左侧上下文的无状态解码。

### 图上是什么

- 一个 codec 状态位保存一路声音的 decoder 状态。第 7 步已经给出每个 talker 的 32 请求上限。
- 默认语音只有一个 talker，所以它的 code2wav 进程配置 `32 × 1 = 32` 个状态位，自己独占这个状态池。
- replica2 里，每个 code2wav 进程都按两个 talker 计算容量。`r0` 进程配置 `32 × 2 = 64` 个状态位，`r1` 进程也在另一个状态池里配置 64 位。这里说的是容量计算；默认配对仍把每路流交给一个 code2wav 进程。
- 两个状态池不是全部署共享的大池。它们配置的是容量，不代表吞吐翻倍。
- 构造的回退例从流 S 的首个 codes 到达开始，此时 64 个状态位全满。scheduler 仍接收 S，并把它标成始终无状态。S 的窗口之间不保存 decoder 状态。
- 在构造的后续窗口里，S 已经发出 30 帧。两根同尺长条分别是重读的 25 帧旧内容和 10 帧新内容，合计 35 帧进入 code2wav。
- code2wav 解码全部 35 帧。scheduler 丢弃 25 帧旧输出，只把 10 帧新声音作为下一段音频发出。重读旧帧会增加工作，本章没有实测延迟成本或收益。

### 公式

$$
Z=X\times Y,\qquad C=\min(L,E),\qquad I=C+N
$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $Z$ | 每个 code2wav 进程配置的 codec 状态位 | 64 | 本步 |
| $X$ | 每个 talker 的运行请求上限 | 32 | 第 7 步 |
| $Y$ | talker 进程副本数 | 2 | 第 7 步 |
| $C$ | 这个无状态窗口重读的旧帧数 | 25 | 本步计算 |
| $L$ | 左侧上下文上限 | 25 | `code2wav_scheduler.py` 工厂默认值 |
| $E$ | S 已经发出的帧数 | 30 | 构造例 |
| $I$ | 本窗口输入的总帧数 | 35 | 本步计算 |
| $N$ | 一个 chunk 的新帧数 | 10 | Learning SGLang 第 20 章第 1–3 步 |

### 代入图上的数

$$
Z=32\times2=64,\qquad C=\min(25,30)=25,\qquad I=25+10=35
$$

$$
I-C=35-25=10
$$

实现找不到空闲状态位时返回 `None`，把这路流标成无状态并继续服务（`components/code2wav_scheduler.py:296-314`）。没有 codec 状态位时，`context_frames` 返回 `min(left_context_size, emitted)`。窗口解码后只截取新帧对应的结果，再发出声音（`code2wav_scheduler.py:867-928,999-1011`）。这些机制来自源码，不是延迟实测。

### 边界与出处

状态位计算：`sglang_omni/models/qwen3_omni/config.py:468-476`；`tests/unit_test/qwen3_omni/test_colocation_config.py:177-203`。每个展开后的 stage 实例独立解析工厂参数（`sglang_omni/pipeline/mp_runner.py:160-177`；`sglang_omni/config/runtime.py:44-61`），每个 scheduler 各建一个状态池（`components/code2wav_scheduler.py:1284-1299`）。默认配对让每路 code2wav 流留在一卡，自定义策略不保证 `r0/r0` 和 `r1/r1` 配对。

64/64 的占用和 S 已发出 30 帧都是这个回退例的构造输入。状态位不证明 64 路可持续运行或吞吐翻倍。重读会增加解码工作，但本章没有实测延迟成本或收益。

### 接下来

下一步给出启动命令和 readiness 链，再规划真实流量 A/B，不把这些上限当成结果。

## 第 9 步 · 先启动并就绪，再做 A/B

> **一句话：** 启动 replica2 配置，让两个预热请求依次跑完，readiness 通过后才开始 A/B。

### 图上是什么

- 启动行是 `sgl-omni serve --config examples/configs/qwen3_omni_speech_replica2.yaml --port 8091`。手机把配置文件名缩写成 `replica2.yaml`，命令和端口不变。下一行给出顺序：两次 `POST /v1/chat/completions`，两次 HTTP 200，服务器就绪，再做 A/B。
- launcher 为每个预热请求设置 `modalities=["text","audio"]`，使用同一张小图、一秒声音和一条短指令。每个生成 token 的 stage 最多生成 8 个新 token。HTTP 200 表示这个请求跑完了，只说明健康，不说明速度。
- launcher 用 `max(process.num_replicas)` 决定预热请求数，本例是 2。warmup 1 返回 HTTP 200 后才发送 warmup 2。第一个 200 后服务器仍在 `STARTING`，第二个 200 后才变成 `UP`。
- A/B 给两个选择发同样的请求，只改一个部署选择。测量计划固定输入、采样、硬件和预热。A 保留第一个选择，B 只改一项。
- 基准客户端记录首音和整个请求的墙钟时间，听者另记播放卡顿。
- 底部时间线解释卡顿。10 个 80 ms 的帧组成一个 800 ms chunk。chunk 2 先显示未就绪，再赶在 chunk 1 结束前就绪。chunk 2 迟到会让播放出现空档。
- 手机上，readiness、A/B 和听者时钟依次使用同一个面板。下面两行保留这条链；最后一相仍能看到 `就绪 2/2`、只改一项、客户端首音与总耗时，以及听者卡顿。

### 公式

$$
D=N\times F
$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $D$ | 一个声音 chunk 的播放时长 | 800 ms | 本步 |
| $N$ | 一个 chunk 的帧数 | 10 | Learning SGLang 第 20 章第 1–3 步 |
| $F$ | 每帧的播放时长 | 80 ms | Learning SGLang 第 20 章第 1–3 步 |

### 代入图上的数

$$
D=10\times80=800\ \text{ms}
$$

800 ms 截止线是播放时长，不是实测的 code2wav 计算预算。未就绪与就绪两个状态是构造的计时例。

### 图外做法与出处

启动命令来自文档中的 replica2 配方（`docs/basic_usage/process_topology.md:230-231`）。启动前，先用 `sgl-omni config resolve --config <config.yaml> --show config` 检查配置（`process_topology.md:52-53`）。舞台上的请求顺序来自源码，本章没有启动本地服务器，也没有得到 HTTP 结果。readiness 的定义见 `docs/cookbook/qwen3_omni.md:202-204` 和 <code>sglang_omni/models/qwen3_omni/<wbr>config.py:328-366</code>；有限的预热覆盖见 `docs/basic_usage/omni.md:345-349`。

launcher 计算 <code>num_replicas = max(<wbr>process.num_replicas)</code>，复制同样数量的预热请求，再逐条发送（<code>sglang_omni/serve/<wbr>launcher.py:552-605,761-770</code>）。连续准入按 round robin 绑定副本，所以两条请求能预热副本数最多进程里的两个副本。`send_warmup_requests` 先等当前请求返回 HTTP 200，再发下一条。`warm_up_server` 只在全部请求成功后设置 `ServerStatus.UP`（`launcher.py:666-675`）。任何非 200 响应都会停止启动，不会把服务器标成就绪。

文档中的 SeedTTS sweep 是舞台以外的另一个算例。它在并发 1 和 16 各重复 5 次，所以 `2 档 × 每档 5 次 = 每种选择 10 次运行`。`c` 是 concurrency，即同时运行的请求数。预热另算。按照第 8 章第 8 步，同一次运行里的多个请求不能算作独立的实验重复。还要保留吞吐、失败、显存和每次运行的原始结果（`benchmarks/README.md:249-288`）。

基准客户端记录请求墙钟时间（`benchmarks/metrics/performance.py:27-31`；<code>benchmarks/eval/<wbr>benchmark_omni_seedtts.py:371,398,408</code>）。第 12 章第 8 步的停答 `L−S` 和回应 `N−R` 仍是独立的听者时钟。随仓库脚本的 p99 表示 99% 的测量请求不超过这条线。只有测量样本包含至少 100 个请求的结果时才报告 p99；十次运行本身既不能保证也不排除这个样本数（<code>benchmarks/eval/<wbr>benchmark_omni_seedtts.py:504-505,552-561</code>；`benchmarks/benchmarker/conditions.py:19-20,95-100`）。

`--generate-only` 保存声音和生成速度记录，包括成功与失败数量，但不转写声音，也不计算 WER 或说话人相似度（`benchmarks/README.md:215-220,659`）。保留这些完成情况记录，再按负载另行检查转写、WER，以及适用时基于参考音频的音色匹配。

### 接下来

最后一步换用新的默认语音构造算例，以两张 GPU 和 TP1 把这套方法用到一个 8 请求的 BF16/FP8 比较中。

## 第 10 步 · 两种 checkpoint 先通过检查，再只改精度

> **一句话：** 列出两种 checkpoint 的检查，再填明确的未运行 A/B 记录模板；真实记录为空，不能选赢家。

### 图上是什么

- 这是一个**新的默认语音构造算例**，使用两张 GPU。thinker 是 GPU 0 上的一个 TP1 进程，talker 在 GPU 1 上。TP1 表示 thinker 不拆到多张 GPU 上。第 9 步用的是三张 GPU 的 replica2；这里只承接比较方法。新算例固定请求 `R0…R7`、32,768 token context 上限和 `c = 8`。A 使用 BF16，B 使用原生 FP8 checkpoint，只有 checkpoint 不同。
- 蓝框标出当前相位正在变化的记录。顶行始终保留 `实际运行 = 0`，没有用对号声称未运行的检查已经成功。
- A 的显存记录保留第 5 步完整纸面算式：`80.891456 − 3.145728 = 77.745728`，再算 `80 − 77.745728 = 2.254272 GB`。实际显存状态是 `NOT RUN`。B 的总账是 `UNKNOWN`，实际显存状态同样是 `NOT RUN`；A 不能证明 B 装得下。
- readiness 记录再按同样顺序变化。A 和 B 在计时前都需要第 9 步小请求的真实 HTTP 200。两边都显示 `readiness：NOT RUN` 和 `HTTP 响应：—`，所以真实 A/B 仍不能开始。
- 随后，A 和 B 各得到一张 `第 1/5 次` 的具体记录模板，5 来自第 9 步的重复数。输入是 `R0…R7`，操作只有 checkpoint 不同，状态是 `NOT RUN`。输出字段以空值保留：`audio_ttfp_s=[]`、`total_s=—`、`stalls=—`、`memory=—`、`raw=—`、`successful/total=—`。第 2–5 次使用同一张模板。
- 模板明确分类缺失证据。`not_exercised` 排除。真实请求失败时仍计入总数，并在原始首音字段记 `∞`。百分位只使用成功、非空、有限的首音值。有限集合为空时写 `中位数/p90=EMPTY`，不是 0，也不能选赢家。输出质量检查另做，见第 8 章第 8 步。
- 记录还显示 `32 − 8 = 24` 个 talker 请求余量。这是配置余量，不是实测剩余吞吐。末相保留默认语音路线、GPU 0 上的 TP1 thinker、GPU 1 上的 talker、A 的 `77.745728` 纸面值、两边 NOT-RUN 检查、两边模板和没有赢家的决定。收尾先解释 `queued audio` 是 API 进程里等客户端读取的声音，再问客户端读得太慢会发生什么。

### 公式

$$
\begin{gathered}
S_{fix}=S_{current}-\Delta K\\
F=C-S_{fix}\\
V=X-I
\end{gathered}
$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $S_{current}$ | 当前默认在 talker 移卡后的需求 | 80.891456 GB | 第 5 步 |
| $\Delta K$ | context 上限减半后少占的 KV | 3.145728 GB | 第 5 步 |
| $S_{fix}$ | 修复 context 后的 BF16 下限 | 77.745728 GB | 本步 |
| $C$ | 构造例的 H100 容量 | 80 GB | 第 5 步 |
| $F$ | BF16 下限之外剩余的显卡容量 | 2.254272 GB | 本步 |
| $V$ | talker 运行上限还能接收的请求数 | 24 | 本步 |
| $X$ | 每个 talker 的运行请求上限 | 32 | 第 7 步 |
| $I$ | 本算例预期的并发请求数 | 8 | 构造目标 |

### 代入图上的数

$$
S_{fix}=80.891456-3.145728=77.745728\ \text{GB}
$$

$$
F=80-77.745728=2.254272\ \text{GB}
$$

$$
V=32-8=24\ \text{个请求}
$$

BF16 数字是构造下限，不是实测占用。请求余量也不是实测剩余吞吐。要先观察到真实排队、首音尾部变长或其他瓶颈，才增加副本。

### 决策边界

这是由 H200/TP2 证据构造的 TP1 起步假设，不是实测得出的最优方案。INT4 不在首轮 A/B 里，本章既没有否定它，也没有声称测过它。所有显存、readiness 和运行模板状态都是 `NOT RUN`。本章没有跑显存检查、发送 HTTP 请求或执行 A/B。模板只列出操作者必须收集的证据，不表示这些证据已经存在。

第 5 步只证明 BF16 的构造下限在纸面上能装进一卡。第 6 步不提供 FP8 总显存估计，不能用来证明 FP8 能装进一卡。真实比较时，两边必须分别解析自己的 checkpoint 配置、检查自己的显存并通过自己的 readiness HTTP 200，然后才能计时。

两边真实检查都通过后，固定起步摆卡、context 上限和第 9 步的其他控制条件，以目标并发 8 进行比较。只测 `c = 8` 时，重复五次就是每组五次运行。图外做法：随仓库脚本汇总首音中位数、p95 和 p99。本步图上的 p90 要另算，分别在每组的 `c = 8` 结果里，对成功流式请求中非空的 `per_request.audio_ttfp_s` 调用 `numpy.percentile(..., 90)`（`benchmarks/metrics/performance.py:219-223,480`）。本章的证据记录排除 `not_exercised`，把每个失败请求留在总数里，并在其原始首音字段写 `∞`。百分位只使用成功、非空、有限的值；集合为空时报告 `EMPTY`。这些汇总旁保留成功数/总数和非空有限样本数。首音、总耗时和听者结果分别保留；输出质量检查在 generate-only sweep 之外另做。比较所有记录后，再保留 BF16 或改用 FP8；显存或质量可能比首音收益更重要。之后改其他任何选择都要重新比较。

### 接下来

下一部分进入运行中的服务。图末提示是 `client ← queued audio (API process)`。第 14 章先回答图末的问题：生成已经结束，客户端却读得太慢时，API 进程里留下的声音会怎样占用内存，又会先让哪一路流失败。
