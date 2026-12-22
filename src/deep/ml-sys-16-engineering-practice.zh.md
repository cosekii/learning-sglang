## 第 1 步 · 六步让修改可以被复查

**一句话。** 一份公开调试记录从 7.047 秒的完整 1B 权重更新开始，六步做法把这个数字变成任何人都能重跑、能评审的修改。

### 图上是什么

- 案例就是第 7 章那份权重更新调试记录：完整 1B 更新测得 7.047 秒（第 7 章第 1 步），修完后约 0.5 秒（第 7 章第 7 步）。
- 四张卡按顺序代表六步做法：复现（第 2 步）、读源码并测量（第 3–4 步）、只改一处并验证（第 5 步）、交付（第 6 步）。
- 副标题定义了「可复查」：陌生人能重跑测试、检查证据。另一台机器可能测出不同时间，所以复现的是同一操作并得到新测量，不保证同样停在 7.047 秒。

### 代入图上的数

$$\text{完整 1B 更新}=7.047\text{ 秒}\;\rightarrow\;\approx 0.5\text{ 秒}$$

8B 模型最终更新约 0.6 秒。两个端点都来自同一份公开记录；中间数字的推导在第 7 章。

### 接下来

第 1 步做法先打证据地基：一个公开测试，让读者在自己的硬件上重演同一更新并重新计时。

来源：<code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>，`sglang/latency-accelerate-for-weight-updates/readme.md`（`Test Results`、`Where Did All the Time Go?`）。

## 第 2 步 · 第 1 步做法：用公开测试复现

**一句话。** 这份记录附带一个小单元测试：两张 GPU 上起两个进程，重演记录里测得 7.047 秒的更新，让读者能在自己的硬件上测量同一操作。

### 图上是什么

- `mp.spawn` 起两个进程。rank 0 把每个具名权重张量广播进新建的通信组；rank 1 跑引擎，执行 `update_parameter_from_distributed`。
- 测试开始前会检查至少有两张 GPU。参数名和形状来自模型的 state dict。
- 蓝卡是测得的结果：完整 1B 更新 7.047 秒，后面每一步都对着这个数字工作。

### 代入图上的数

$$\text{rank 数}=2=1\text{ 个发送方}+1\text{ 个引擎}$$

更新覆盖 state dict 里每个具名张量，一个张量一次广播。7.047 秒的逐张量拆分在第 7 章第 5 步，这里不重复。

### 接下来

代价能复现了。第 2 步做法先在源码里找到请求真正经过的地方，再动手改。

来源：`sglang/latency-accelerate-for-weight-updates/readme.md` 的 `Test Results` 单元测试代码（<code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b</code>）。

## 第 3 步 · 第 2 步做法：分别画两张源码地图

**一句话。** 动手前，作者分别画独立批量生成工具和 PPO rollout 的地图，不把它们的五个文件拼成同一个请求。

### 图上是什么

- 橙卡是 <code>openrlhf/<wbr>cli/<wbr>batch_inference.py</code>，一个独立的生成和 reward 工具。它不是 PPO 训练的入口。
- 蓝色路径从启动 PPO 的 <code>openrlhf/<wbr>cli/<wbr>train_ppo_ray.py</code> 开始。<code>openrlhf/<wbr>trainer/<wbr>ppo_utils/<wbr>experience_maker.py</code> 在 rollout 时向推理引擎要样本；接着考察的 <code>openrlhf/<wbr>trainer/<wbr>ray/<wbr>ppo_actor.py</code> 是 actor 侧文件。
- <code>openrlhf/<wbr>trainer/<wbr>ray/<wbr>vllm_engine.py</code> 包装 rollout 引擎，并按后端分支。独立批量工具没有箭头进入这条 PPO 路径。
- 下一步换到另一份记录。引擎内部的权重更新链来自单独的权重更新调试记录，不属于本步任何一条生成路径。

### 代入图上的数

$$5\text{ 个文件}=1+4$$

1 是独立批量工具，4 是 PPO rollout 文件。这个计数只覆盖开发记录里考察过的文件，不是整个仓库。两张地图各有入口和任务。

### 接下来

第 3 步做法列出另一份权重更新记录里的嫌疑。第 4 步做法跟着同一个 `q_proj` 张量穿过那份记录的计时点。

来源：`rlhf/OpenRLHF/develop-log.md` 的对应小节：`batch_inference.py`（第 265 行）、`train_ppo_ray.py`（第 440 行）、`experience_maker.py`（第 451 行）、`ppo_actor.py`（第 517 行）、`vllm_engine.py`（第 523 行）。下一步的引擎内部链路来自 `sglang/latency-accelerate-for-weight-updates/readme.md`。

## 第 4 步 · 第 3–4 步做法：猜想，再测量 q_proj

**一句话。** 另一份权重更新记录让 `model.layers.0.self_attn.q_proj.weight` 穿过每个计时点，在 0.033 秒的接口调用里找到 0.001 秒的模型计算。

### 图上是什么

- 橙卡列出这份权重更新记录里的五个嫌疑：https 分层太慢、Python 调用开销、没有异步更新、更新时阻塞、NCCL 太慢。
- 同一个 `q_proj` 张量穿过 Runtime → tokenizer manager → scheduler → tp worker → model runner。model runner 测得 0.001 秒；同一个张量的完整接口调用测得 0.033 秒。
- tokenizer manager 里的三个 `asyncio.sleep(0.01)` 占掉这次 33 ms 调用里的 30 ms。这些测量始终是同一个张量、同一次调用。
- 首次广播偏慢（1.4–1.8 秒，无论哪个张量排第一）是另一个独立发现，靠通信组建立后先做一次 warm-up barrier 解决。它不属于这组 0.033 秒的 `q_proj` 对照。

### 代入图上的数

$$3\times 10\text{ ms}=30\text{ ms（这次 }33\text{ ms q\_proj 调用）}$$

$$0.033\div 0.001\approx 33\text{ 倍，均为舍入值}$$

去掉 sleep 后，完整 1B 更新从 7.047 秒降到 2.202 秒；加上 warm-up barrier 后约 0.5 秒。两步推导分别见第 7 章第 5、7 步。这些完整模型总数是背景，不是这个张量的测量值。

### 接下来

第 5 步做法设置两条 Hyperbolic PPO 命令，训练输入只改后端选择。这是另一项实验，不是 `q_proj` 计时运行的延续；引用的小节没有保留 reward 曲线。

来源：`sglang/latency-accelerate-for-weight-updates/readme.md` 的 `Where Did All the Time Go?`（嫌疑清单、同一个 `q_proj` 张量的逐层计时、去掉 sleep、首次广播实验）。

## 第 5 步 · 第 5 步做法：设置单变量对拍

**一句话。** Hyperbolic 是另一组公开实验的名字；两条命令只改后端这个训练输入，记录没有保留 reward 曲线或后端胜负结果。

### 图上是什么

- 脚注说明 Hyperbolic 100K 是这组公开实验的名字。蓝卡给出 100,000 条 prompt、每个训练 batch 32 条 prompt，以及同一 `rlhf-sglang` 软件环境。
- 副标题把 backend 解释为生成 token 的引擎。运行 A 选择 `--backend sglang`，运行 B 选择 `--backend vllm`，只有这个训练输入不同。橙色标出后端选择，红框标出正在展开的卡。
- 公式解释 `train_batch_size 32`，用 32 条一组对照 100,000 条 prompt 的数量，并写明公开记录没有保留 reward 曲线。这里只展示怎样控制变量，不展示测出的后端结果。

### 代入图上的数

$$\text{训练输入差异}(A,B)=1$$

$$100{,}000=3{,}125\times32$$

第二个等式只用于把 100,000 条 prompt 和图上每组 32 条作数量对照，不表示实际进行了 3,125 次训练更新。

### 图外的实验设置 · 本步未画

两条 Hyperbolic 命令都进入 `rlhf-sglang`，使用 Ray 地址 `172.27.13.23:1234` 和同一个 `PYTHONPATH`。两边还设置 `micro_rollout_batch_size 32`、`rollout_batch_size 1024` 和 `max_samples 100000`。输出路径、运行名和日志位置不同，用来区分两次运行；它们不是训练输入。

NV01 对拍分别使用 `rlhf-sglang` 和 `rlhf-vllm`，`train_batch_size` 分别是 32 和 64。本步不把 NV01 当作单变量对拍的证据。

引用的 Hyperbolic 小节只给出两条命令，没有 reward 曲线或结果。重跑后可以对照曲线，但本章只把它作为复查方法，不写成已经完成的测量。

### 接下来

第 6 步做法回到权重更新的证据，打包测试、数字和最小改动。本步提供单变量方法，不提供后端结果。

来源：`rlhf/OpenRLHF/develop-log.md` 的 Hyperbolic 100K 命令（第 1023–1142 行），其中相同环境见第 1029–1040、1087–1099 行，相同 batch 设置见第 1060–1064、1118–1122 行。NV01 对照见第 709–826 行。

## 第 6 步 · 第 6 步做法：交付可复查的东西

**一句话。** 交付物里有可重跑的测试、前后数字和最小改动，还记下一处边界：本机能跑的 barrier，在 CI 里必须写 `device_ids=[0]`。

### 图上是什么

- 第 2 步的测试随改动一起交付，评审重跑证据，而不是轻信结论。
- 前后并排：1B 从 7.047 秒到约 0.5 秒，8B 约 0.6 秒（第 7 章第 7 步）。
- 橙卡对照本机通过和项目提交后的复测。那次项目复测就是 CI；代码在那里也要明确选择 GPU。
- 第一行公式只保留这次修复需要的改动行，这就是 caption 说的最小改动。
- 最后一张卡提出下一个问题：一个合并的 PR 留下哪些代码、测试、CI 和评审证据？

实现细节，不在图上：记录结尾的教训是 `dist.barrier()` 不带 `device_ids` 会因设备默认值不同在 CI 挂住，所以写成 `dist.barrier(device_ids=[0], group=pg)`。

### 代入图上的数

$$7.047\text{ 秒}\rightarrow\approx 0.5\text{ 秒（1B）},\quad\approx 0.6\text{ 秒（8B）}$$

### 接下来

第 7 步分开核对公开 PR 的代码、本地测试、CI 证据和评审结果。修改服务时，附上第 5 章第 10 步的验证记录：配置、硬件、入口、日志、warmup、成功运行数、逐次指标、输出核对和未测项。声称提速时，再附第 14 章第 7 步的 benchmark 记录，补上确切请求集、长度分布、seed 和逐次波动。它们都是模板，不是这次权重更新案例的已有证据。

来源：`sglang/latency-accelerate-for-weight-updates/readme.md` 结尾关于 warm-up barrier 和 CI `device_ids` 的说明。复用第 5 章第 10 步的服务验证记录模板依据 [zero-to-sglang 第 0 部分第 0.2 章：部署你的第一个 SGLang 服务](https://zero-to-sglang.datawhale.cc/ch/part0/Part0-%E9%83%A8%E7%BD%B2%E4%BD%A0%E7%9A%84%E7%AC%AC%E4%B8%80%E4%B8%AASGLang%E6%9C%8D%E5%8A%A1.html) 和 [第 4 部分第 1 章：用 Cookbook 部署 SGLang](https://zero-to-sglang.datawhale.cc/ch/part4/%E7%AC%AC1%E7%AB%A0_%E7%94%A8Cookbook%E9%83%A8%E7%BD%B2SGLang.html)。复用第 14 章第 7 步的 benchmark 记录模板依据 [zero-to-sglang 第 1 部分第 5 章：Benchmark 入门](https://zero-to-sglang.datawhale.cc/ch/part1/%E7%AC%AC5%E7%AB%A0_Benchmark%E5%85%A5%E9%97%A8.html) §§2、4–5。

## 第 7 步 · PR #2279：先看证据，再看结果

**一句话。** PR #2279 有公开代码、本地测量和最终评审，但 GitHub 没有保留其头提交的 CI 检查记录，所以加入主线不能证明跑过哪些测试。

### 图上是什么

- 代码卡显示 PR 版本 `21fad9b0a398c66fdd9325461394c80850893bdf`、权重更新代码和测试，涉及 12 个文件，新增 1,119 行、删除 60 行。本章说明范围，不把它叫作小 diff。
- 本地测试卡显示公开日志中 1B 从 7.047 秒到约 0.5 秒的结果。公式写出两个已报告原因：每次更新调用中的三个 10 ms sleep，以及首次广播前缺少 warm-up。
- CI 卡显示保留检查为 0，原始 CI 日志缺失。加入主线不能补上这些证据，也不能证明 CI 通过。
- 评审卡显示四次 `CHANGES_REQUESTED`，随后于 2024-12-02 获批并加入主线。最后一行引出固定指南里的 CI 触发顺序。

### 公式与符号

$$N_{\text{保留检查}}=0,\qquad R_{\text{修改要求}}=4$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $N_{\text{保留检查}}$ | 2026-11-30 查询 PR 头提交得到的检查记录数 | GitHub check-runs 与 workflow-runs 都是 0 |
| $R_{\text{修改要求}}$ | 获批前要求修改的评审次数 | PR 评审记录 |

### 代入图上的数

$$\text{范围}=\text{权重更新代码}+\text{测试},\quad 12\ \text{个文件},\quad +1{,}119/-60$$

$$4\times\mathrm{CHANGES\_REQUESTED}\rightarrow1\times\mathrm{APPROVED}\rightarrow\mathrm{ADDED\ TO\ MAIN}$$

图上可见的本地耗时对照是 1B 从 $7.047$ 秒到约 $0.5$ 秒。这是修改前后的本地计时，不是固定头提交的测试失败／通过证据。

### 图外证据 · 没有画出

公开日志另固定在 <code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>，其中还有 8B 约 0.6 秒。现有材料没有保留固定头提交的 fail-before／pass-after 测试证据。PR 在 `.github/workflows/pr-test.yml` 增加测试命令，只能证明注册。最终测试文件选择的 CI 组合是小模型、TP 1、DP 1、Engine；大模型、TP 2、DP 2 和 Server 不在选择里。

分支在 02:33:55Z force-push，07:23:13Z 获批，07:23:18Z 合并，合并提交是 `983bfcf386861812aeaf1f0495371549a94b01c1`。这些记录证明最终头提交有新评审，不证明新跑过 CI。公开记录提到 `dist.barrier()` 在 CI 挂住，只是边界说明，不是保留的原始 CI 日志。

### 固定版 CI 规则 · 没有画出

贡献指南固定在 `50ed4c011ffb37e1c16248b99deab7d4dbdde79b`，其中要求 `run-ci`。`/tag-run-ci-label` 只加标签，影响未来提交；`/tag-and-rerun-ci` 加标签并检查当前提交。新提交需要重新验证。这些固定版规则告诉读者新 PR 要记录什么，不能证明 2024 年采用了哪些规则，也不能证明当时哪些检查通过。

### 接下来

第 8 步把这套固定版 CI 触发顺序画到台上，再接作者检查单。

来源：[zero-to-sglang 第 4 部分第 3 章：SGLang PR 工作流](https://zero-to-sglang.datawhale.cc/ch/part4/%E7%AC%AC3%E7%AB%A0_SGLangPR%E5%B7%A5%E4%BD%9C%E6%B5%81.html)、[PR #2279](https://github.com/sgl-project/sglang/pull/2279)、[最终 CI 测试选择](https://github.com/sgl-project/sglang/blob/21fad9b0a398c66fdd9325461394c80850893bdf/test/srt/test_update_weights_from_distributed.py#L539-L567)、[workflow 注册 diff](https://github.com/sgl-project/sglang/pull/2279/files)、[reviews](https://github.com/sgl-project/sglang/pull/2279/reviews)、[check-runs API](https://api.github.com/repos/sgl-project/sglang/commits/21fad9b0a398c66fdd9325461394c80850893bdf/check-runs)、[固定版贡献指南](https://github.com/sgl-project/sglang/blob/50ed4c011ffb37e1c16248b99deab7d4dbdde79b/docs_new/docs/developer_guide/contribution_guide.mdx)，以及 <code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code> 的公开权重更新记录。

## 第 8 步 · PR #123：每个提交各留检查记录

**一句话。** 构造的 PR #123 从提交 A、无标签、空检查列表开始；评论创建 checks(A)，push B 后又新增 checks(B)，A 的结果仍保留。

### 图上是什么

- 第一个事件给出完整起始记录：`head=A`、`label=none`、`checks=[]`。PR #123 是帮助读者理解的构造例，不是真实 GitHub 运行。
- 有权限的人评论 `/tag-and-rerun-ci`，加上 `run-ci` 并创建 checks(A)。同一行 A 从 `queued` 排队变成 `running` 运行，最后变成 `passed` 通过。
- push B 后，head 变成 B，另起一行 checks(B)。A 那行仍以 `passed` 留在历史里。B 从 `queued` 变成 `running`，末相明确写「尚未通过」。
- 蓝色表示持续保留的 PR 和检查记录，橙色表示评论、push 或等待，红框标出本相正在变化的记录。手机紧凑行保留同一 PR 字段和检查状态。
- 公式区保留完整顺序：A 的三个状态、B 展示的两个状态、A 的历史仍在，以及「A 通过不等于 B 通过」。

### 公式与符号

$$\mathrm{start}(123)=(H=A,\ \mathrm{label=none},\ \mathrm{checks=[]})$$

$$\texttt{/tag-and-rerun-ci on head A}\rightarrow \mathrm{checks}(A):\ \mathrm{queued}\rightarrow\mathrm{running}\rightarrow\mathrm{passed}$$

$$\mathrm{push}(B)\rightarrow H=B,\ \mathrm{checks}(A)=\mathrm{passed}\ \text{保留},\ \mathrm{checks}(B):\mathrm{queued}\rightarrow\mathrm{running}$$

$$\mathrm{passed}(\mathrm{checks}(A))\not\Rightarrow\mathrm{passed}(\mathrm{checks}(B))$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $H$ | 现在看到的 PR head 提交 | 固定指南的当前提交规则 |
| $A$ | 第一个构造提交，有自己的检查记录 | 构造的 PR #123 |
| $B$ | 同一个 PR 后来的构造提交 | 课程的新提交重验规则 |
| $\mathrm{checks}(H)$ | 属于提交 $H$ 的排队、运行或通过记录 | 构造的读者模型，没有真实运行 |

### 代入图上的数

评论时令 $H=A$，命令创建 checks(A)，最后状态为 `passed`。push 时令 $H=B$。末相有两行：checks(A) 仍为 `passed`，checks(B) 只是 `running`。数字 123 是这个构造 PR 的编号，不是测量值。

### 固定范围

命令来自 `50ed4c011ffb37e1c16248b99deab7d4dbdde79b` 的贡献指南，不是 PR #2279 在 2024 年的记录。新提交重验依据 zero-to-sglang 第 4 部分第 3 章 §3.2。`/tag-run-ci-label` 只加影响未来提交的标签，这条备选命令没有在图上展开。后续命令写法和权限变化不展开。本章没有启动真实 CI，也不把构造状态当成生产环境的触发日志。

### 接下来

第 9 步把课程的作者责任建议变成六个答案，请人评审前先答清。

出处：[固定版贡献指南](https://github.com/sgl-project/sglang/blob/50ed4c011ffb37e1c16248b99deab7d4dbdde79b/docs_new/docs/developer_guide/contribution_guide.mdx) `How to Trigger CI Tests`；[zero-to-sglang 第 4 部分第 3 章：SGLang PR 工作流](https://zero-to-sglang.datawhale.cc/ch/part4/%E7%AC%AC3%E7%AB%A0_SGLangPR%E5%B7%A5%E4%BD%9C%E6%B5%81.html) §3.2。

## 第 9 步 · 评审前：作者答清六件事

**一句话。** 请人评审前，先答清关于这次修改的六个问题，再想想除了代码还能贡献什么。

### 图上是什么

- 第一张蓝卡说明为什么改：公开案例从 7.047 秒的权重更新开始。先说清问题，再写补丁。
- 第二张蓝卡列出公开双卡测试，并展示 7.047 秒变成约 0.5 秒。卡上把 profile 解释为时间花在哪；第 4 步给出修改前的 profile，第 6 步给出修改后的数字。
- 第一张橙卡合并两个理解代码的检查：画出自己的文件、改动、调用和其他影响，再问删掉一个函数会坏掉什么。这个删除问题就是课程给的函数级自测。第 3 步的五文件地图是此前的例子，这里不把它当成你的改动。
- 最后一张橙卡要求改动小且有测试。公式把依赖定义为其他项目的代码，把抽象定义为多处共用的代码，把默认值定义为起始值。有这些设计改动就先讨论并留下链接；如果都没有，就写 `none`。本章不替公开案例编造讨论记录。
- 最后一行问：除了代码，你还能贡献什么？

### 代入图上的数

$$6=1+1+2+1+1$$

各项依次是为什么改、怎样复现、两个理解代码的检查、小而有测试的改动、设计讨论。公开案例给出了前两个答案。橙卡要求你回答自己的改动；本章没有声称公开记录已经答完。

### 接下来

第 10 步用四种非代码贡献回答这个问题，复习已有的四条线，再接第 17 章的固定 worker 列表。

来源：[zero-to-sglang 第 0 部分第 1 章：编码伦理与开源精神](https://zero-to-sglang.datawhale.cc/ch/part0/Part0-%E7%BC%96%E7%A0%81%E4%BC%A6%E7%90%86%E4%B8%8E%E5%BC%80%E6%BA%90%E7%B2%BE%E7%A5%9E.html)，`Coding ethics` 第 1–4 节；公开案例数字来自 `sglang/latency-accelerate-for-weight-updates/readme.md`。

## 第 10 步 · 代码以外：留下有用的东西

**一句话。** 文档、翻译、复现和找出 bug 的原因都是有用的贡献；复习四条线后，接着看第 17 章固定的 DP worker 列表。

### 图上是什么

- 文档卡留下安装笔记，让下一个人更快开始。
- 翻译卡给出具体输入和输出：`update weights → 更新权重`。机制不变，读者能用自己懂的语言读懂。
- 复现卡留下命令和数字，让下一个人能核对结果。
- 最后一张卡留下小型失败案例和原因，让下一个人修真正出问题的地方。课程把这叫作定位问题。
- 复习公式回顾已有的四条线：数据（第 1、13 章）、权重（第 6–8 章）、等待（第 1、14 章）、显存（第 2、15 章）。
- 最后两行进入第 17 章的独立部分。DP worker 是持有固定请求列表的生成器。第 1 步给四个 worker 各分 128 个请求；A 第 2 格完成，D 第 10 格完成，训练因此等 8 格。

### 代入图上的数

$$\text{同一个系统}\rightarrow\text{数据}+\text{权重}+\text{等待}+\text{显存}$$

四项是复习的角度，不是新测量。图上的章节号指向各自展开的章节。

### 接下来

第 17 章开始独立部分，所以本章不用收尾问题。第 1 步给四个 DP worker 各固定分配 128 个请求。worker A 第 2 格完成，worker D 第 10 格完成，训练还要等 8 格。

来源：[zero-to-sglang 第 0 部分第 1 章：编码伦理与开源精神](https://zero-to-sglang.datawhale.cc/ch/part0/Part0-%E7%BC%96%E7%A0%81%E4%BC%A6%E7%90%86%E4%B8%8E%E5%BC%80%E6%BA%90%E7%B2%BE%E7%A5%9E.html)，`Open-source spirit`。
