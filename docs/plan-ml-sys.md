# Learning ML Systems 规划

## 读法与边界

- 读者已读完第 1 本 Ch. 1–15。本书从一次请求的等待和显存开始，走到分布式服务、RL 训练和智能体基础设施；RL 从 rollout 循环开始讲，不假设读者学过 RL。
- `Awesome/` 指 `~/code/Awesome-ML-SYS-Tutorial`，本规划核对 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`。每章以表中的事实来源为主线；主线可以是 Awesome 文章、zero-to-sglang 或 IE。文章里的数字和结论须回到对应原文、原始代码或论文核对；找不到来源就不写。
- `Inference Engineering` 只用来补充指标、硬件、测量和生产环境的主题及事实，标记为 `IE §x.y`。图、caption 和深入讲解都重新写，不复制原文或原图。
- 第 1 本已经讲过的 prefill、decode、KV cache、paging、调度、CUDA Graph 和投机解码只引用对应 `Ch. X Step Y`。本书改讲完整显存账、hybrid state、跨卡通信、RL 权重流和实验方法。Ch. 22–29 仍是规划，不作本书前置；后续完成后要去重，本书不换标题重讲通用量化、TP、PP、EP、DP attention、分层 KV、P/D 分离或 router。
- 每章先用一张总图标出数据、权重或请求的位置，再用来源中可复核的数字说明代价。除最后一章外，章末问题由下一章回答。新数字进入本书的 numbers 文件，组件从同一份数据推导。

## 部分

- `inference`（第 1–5 章）：测量请求，算清显存，跟踪 cache 状态，再扩展到多卡服务。
- `rl`（第 6–12 章）：跟随权重走过 rollout、训练、更新和低精度路径，最后检查两个引擎是否算出同一个结果。
- `practice`（第 13–16 章）：把链路扩展到多轮智能体，再用 profiling、显存快照和公开工程记录完成一次可复核的修改。
- `rollout`（第 17 章）：训练不必等全部请求完成；比较未完成请求的三种处理及其 policy 来源。
- `rollout-tradeoffs`（第 18 章）：比较 prefix 路由、gradient accumulation 和 context length 重启各自改变的成本与留下的等待。
- `long-rollout`（第 19 章）：把长序列的 GAE 计算分块并行，只保留块间状态传递。
- `rl-batch-shapes`（第 20 章）：把不等长回答补零合批，计算后切回原长度，再展开分块所需的第二层补零。
- `agent-infrastructure`（第 21–23 章）：把工具调用状态移出 rollout engine，跟随 `tool_agent` 请求完成 token 生成、工具执行、停止和 mask 合批，再并行执行同一模型片段里的独立工具调用，最后把多个请求的 prompt、response 和 position ID 拼成规则 batch。
- `agent-tokenization`（第 24 章）：从带角色的消息重新生成训练 token，比较分段分词、增量分词和固定基础对话，最后用完整分词检查结果。
- `over-sampling`（第 25 章）：达到目标完成数后取消剩余请求，跟随真实结果、异常和 padding 的落点，再核对奖励指标排除了谁。
- `structured-outputs`（第 26 章）：从 JSON 解析失败出发，先用词表 mask 排除不合法 token，再看缓存、父解析状态和 CPU／GPU overlap 各自减少哪种检查或等待。
- `request-parallelism`（第 27 章）：把不同请求及其 KV 分给不同 GPU，再把当前激活聚到共享的 FFN，核清省下的 KV 与新增的通信。
- `request-balancing`（第 28 章）：跟随 DP Attention controller 的请求分配，用两批各有八行的构造请求比较不均匀与均匀布局的补格成本，并核对两种配置在固定源码中的可用性。这里只讲 DP Attention 内部 dispatch，不重讲通用 router。
- `expert-parallelism`（第 29 章）：用四个 token、四个专家和两张 GPU 跟踪 normal DeepEP 的 router、dispatch、专家计算和 combine。只讲 token 激活与专家结果的往返，不重讲服务 router，不把构造的均匀负载当成性能结果。
- `pipeline-parallelism`（第 30 章）：把八层模型分到两段，用四个已有请求组的 forward-only microbatch 对照八格与五格日程，再验算 fill／drain 气泡、stage 不均衡和 hand-off 次数。只讲构造网格与当前实现的适用边界，不讲训练 1F1B、virtual pipeline 或组合部署性能。
- `combined-parallelism`（第 31 章）：用 DeepSeek-V3 的公开部署说明组合 TP、DP Attention、EP 与 dense MLP 的不同分工。prefill 的 32 张卡与 decode 的 320 张卡都在 attention 和 MoE 中复用，不能把并行度名称全部相乘。
- `expert-load-balancing`（第 32 章）：用 DeepSeek EPLB 的公开 12-expert 例子跟随负载估计、hierarchical 分组、复制和摆放，再读三个输出映射。global 只说明组数不能整除节点数时的分支条件与跨组选择副本的范围，不展开其摆放、负载预测或性能测量。
- `diffusion-inference`（第 33 章）：用一个已有 prompt 前缀和四个 mask 位置跟随 LowConfidence 的块状扩散推理。对照块内双向 attention、逐位置置信度选择、原槽 KV 重写和块级提交；只讲固定实现与构造例，不展开 CAP、多请求合批或性能比较。
- `long-context`（第 34–35 章）：第 34 章用每轮 3,000 个新 token 的智能体构造例对照追加与裁剪。保留前缀可复用 KV，位置移动的后缀必须重算；只讲 token 账，不展开分层存储或耗时预测。第 35 章从全注意力的 n² 分数对开始，随后区分 retrieval heads 与 streaming heads、sink + recent cache 和 chunked prefill。只讲公开机制与构造例，不把 Light-DuoAttention 的实验结果写成生产性能结论。
- `asynchronous-rl`（第 36–37 章）：让生成与训练重叠，再用 accepted + running 和权重版本限制新提交；随后跟随一个旧版本 token 走过 off-policy loss 的两组比率、裁剪、可选过滤和近似。只讲单个 manager 与构造 token，不展开 partial-request 生命周期。

## 章节表

| 章 | part | slug | 标题 | 一句 hook | 回答的问题 | 前置 | 事实来源 | 章末引出 |
|---|---|---|---|---|---|---|---|---|
| 01 | `inference` | `measure-inference` | 测量一次推理 | 把同一批请求画成首 token 等待、后续 token 间隔、延迟百分位、吞吐量和 Goodput。 | 怎样比较两次推理实验，而不让一个平均数遮住慢请求？ | 第 1 本 Ch. 4 Steps 1–4、Ch. 9 Steps 2–4 | zero-to-sglang Part I Chapter 5（基线 `bcf0cd82`）；`IE §1.4, §1.4.1` | 延迟可以测量了，请求还没开始时，显存先被谁占走？ |
| 02 | `inference` | `inference-memory-budget` | 启动与运行时显存账 | 跟着模型装入、KV 尺寸、graph 缓冲和激活走完一张卡的预算。 | `mem-fraction-static` 改变哪几格，为什么剩下的显存仍可能不够？ | 第 1 章；第 1 本 Ch. 7 Step 1、Ch. 11 Steps 6–7、9–12 | `Awesome/sglang/kvcache-code-walk-through/mem-fraction-static.md` | hybrid 请求有共同前缀时，num_batch 1024 与 64 怎样改变短请求等待和重算 token 数？ |
| 03 | `inference` | `hybrid-state-cache` | Hybrid 模型的前缀状态 | 对照全注意力的逐 token KV 与 recurrent state 的快照、重放。 | 为什么共同前缀相同，不等于能从共同前缀的末尾继续算？ | 第 2 章；第 1 本 Ch. 3 Steps 1–3、Ch. 8 Steps 1–5 | `Awesome/engineer/hybrid-prefix-cache/readme.md`；文内链接的固定版本源码 | 一份工作的张量分到更多卡上，为什么完成可能反而更晚？ |
| 04 | `inference` | `gpu-communication` | GPU 之间的张量路 | 沿着一份张量看进程、通信库、链路和 all-reduce。 | 多张 GPU 怎样集齐同一份结果，拓扑为什么会改变等待？ | 第 1 章 | `Awesome/torch/nccl/readme.md`；`Awesome/torch/torch-distributed/readme.md`；`IE §3.3, §5.4` | GPU 组成服务前，worker 怎样启动并就绪？ |
| 05 | `inference` | `distributed-serving` | 多节点推理服务实验 | 按公开配置启动 worker，跟着一个请求走过提交、计算和返回路径。 | 多节点服务怎样启动、接收请求并核对各段等待？ | 第 1、4 章；第 1 本 Ch. 4 Steps 1–4 | `Awesome/sglang/nvidia-dynamo/dynamo.md`；`IE §4.4, §5.5, §7.2, §7.5` | 推理服务旁边再加训练进程，权重怎样形成一轮循环？ |
| 06 | `rl` | `slime-rollout-loop` | slime 的一轮 RL | 把 prompt、rollout、reward、训练和下一版权重画成一个闭环。 | 训练框架、推理引擎和数据各自在哪一步交接？ | 第 5 章；第 1 本 Ch. 1 Steps 1–6 | `Awesome/rlhf/slime/code-walk-through/readme.md`；`Awesome/rlhf/OpenRLHF/readme.md` | 训练得到新权重后，rollout 进程怎样拿到它？ |
| 07 | `rl` | `weight-updates` | 权重更新通道 | 对照从磁盘重读与进程间直接传输，并标出每份权重何时可被替换。 | 新权重怎样从训练端安全到达推理端，等待花在哪里？ | 第 4、6 章 | `Awesome/rlhf/sys-design/readme-1.md`；`Awesome/sglang/latency-accelerate-for-weight-updates/readme.md` | 权重传得再快，训练端装不下完整状态时怎么办？ |
| 08 | `rl` | `fsdp2-training-backend` | FSDP2 训练后端 | 把参数、梯度和优化器状态分片，再看 rollout 前怎样收齐权重。 | FSDP2 怎样省训练显存，又怎样与 slime 的 rollout 接口接上？ | 第 6、7 章 | `Awesome/rlhf/slime/fsdp/readme.md`；`Awesome/rlhf/sys-design/readme-2.md` | 分片省下状态显存后，每个数本身还能占更少位吗？ |
| 09 | `rl` | `fp8-rollout-training` | FP8 采样与训练 | 把 FP8 张量放在 rollout 和训练两条路上，标出精度转换与反量化位置。 | 两边都用 FP8 时，哪些计算省空间或时间，哪些差异仍要测量？ | 第 6、8 章 | `Awesome/rlhf/slime/fp8/readme.md` | FP8 之外继续压到 INT4，怎样让训练知道量化带来的变化？ |
| 10 | `rl` | `int4-qat-rollout` | INT4 QAT 与 rollout | 把量化感知训练、INT4 权重和 rollout 显存放进同一轮 RL。 | 低精度 rollout 怎样把超大模型装进单机，训练又怎样补偿量化误差？ | 第 2、9 章 | `Awesome/rlhf/slime/int4/readme.md` | 同样的权重、同样的 token，训练和推理打出的分数真的一样吗？ |
| 11 | `rl` | `train-inference-mismatch` | 训练与推理的数值差 | 给同一权重和同一 token 序列画上两条计算路，再比较 log probability。 | 差异从哪些算子和归约顺序产生，后端对齐与算法修正各自改变什么？ | 第 6、9 章；第 1 本 Ch. 4 Steps 1–4 | `Awesome/rlhf/slime/mismatch/blog-cn.md` 已完成小节；`Awesome/rlhf/slime/fp8/readme.md`；文内链接的原始代码与算法出处 | 数值路径查清以后，rollout 本身还能少做哪些生成工作？ |
| 12 | `rl` | `rl-speculative-decoding` | RL 中的投机解码 | 让 draft 随训练更新，对照 rollout 吞吐与新增训练秒数。 | draft model 也更新时，投机解码怎样影响采样速度和接受长度？ | 第 6、11 章；第 1 本 Ch. 15 Steps 3–8 只回指 draft–verify | `Awesome/rlhf/slime/spec/readme.md` | 一次生成变成多轮工具调用后，哪些状态要跨轮保留？ |
| 13 | `practice` | `multi-turn-agent-rl` | 多轮智能体 RL | 跟着一个任务走过模型、工具、再进模型，并标出每轮的训练归属。 | 多轮消息、工具结果和图像怎样进入同一条 rollout，训练时又怎样区分？ | 第 6、12 章 | `Awesome/rlhf/slime/vlm-multi-turn/readme.md`；`Awesome/rlhf/verl/multi-turn/code-walk-through/readme-6.md`；`Awesome/rlhf/verl/server-based/veRL-server-based-rollout.md` | 多轮链路变长后，等待究竟落在哪一段？ |
| 14 | `practice` | `profile-rl-systems` | 测量多轮训练链路 | 把排队、生成、工具调用、训练和通信画到同一条时间线，再抓取定点 trace。 | 一次优化省掉了哪段等待，对照实验是否只改了一个变量？ | 第 1、13 章 | `Awesome/rlhf/verl/multi-turn/tool_examples/profile.md`；`Awesome/sglang/interactive-profiling/Interactive_Profiling_cn.md`；`Awesome/sglang/sglang-omni/batch.md`；`Awesome/sglang/sglang-omni/cpu-first-class-citizen-zh.md`；zero-to-sglang Part IV Chapter 2 §3；`sgl-project/sglang#13587`（合并 `bfcf15a`）；`IE §4.5` | 请求结束后 allocated 已回落，reserved 为什么还一直涨？ |
| 15 | `practice` | `memory-snapshot-debugging` | 用快照寻找显存泄漏 | 对比两个时间点的张量、调用栈和仍在持有的引用。 | 显存增长来自正常缓存、临时峰值，还是没有释放的张量？ | 第 2、14 章 | `Awesome/torch/mem-snapshot/readme.md` | 找到原因以后，怎样把修改交给别人复现和评审？ |
| 16 | `practice` | `engineering-practice` | 从源码阅读到公开贡献 | 用一个公开工程案例串起复现、源码定位、最小修改、测试、评审和记录。 | 怎样把一个系统问题变成别人能检查的贡献，并建立自己的知识地图？ | 第 1、6、14、15 章 | `Awesome/rlhf/OpenRLHF/develop-log.md`；`Awesome/sglang/latency-accelerate-for-weight-updates/readme.md`；`Awesome/engineer/uv/readme.md`；`Awesome/README.md`；`sgl-project/sglang@50ed4c` 的 `docs_new/docs/developer_guide/contribution_guide.mdx` | 回到全书地图，用数据、权重、等待和显存四条线复查同一个系统。 |
| 17 | `rollout` | `partial-rollout` | Partial rollout 与未完成请求 | 512 个请求先完成 128 个后，跟着 r385 看清三种处理。 | 提前训练后，未完成请求怎样继续、续算或重启，各自保留哪些计算和 policy 版本？ | 第 6、12、14 章 | `Awesome/rlhf/partial-rollout/readme.md:72-103` | 本章闭环：比较保留 token、重复写入和 policy 来源，不留下一章问题。 |
| 18 | `rollout-tradeoffs` | `rollout-tradeoffs` | Rollout 的资源取舍 | 比较 prefix 路由、gradient accumulation 和 context length 重启各自改变的成本。 | 三种后续选择各自改变哪笔成本，又留下哪笔等待？ | 第 17 章；第 1 本 Ch. 8 Steps 1–3 | `Awesome/rlhf/partial-rollout/readme.md:76,105-111,119` | 本章闭环：按 decode、训练显存和图容量分别选择工具，不留下一章问题。 |
| 19 | `long-rollout` | `chunk-scan-gae` | 分块并行计算 GAE | 把长序列的优势计算分块并行，再在块间传递一个状态。 | 不构造二次方权重矩阵，怎样并行算出与串行递推相同的 GAE？ | 第 6、8、14 章 | `Awesome/rlhf/slime/batch-GAE/ppo-gae-chunk.md`；`THUDM/slime@aa8d9740` 的 `slime/utils/ppo_utils.py` 与 `tests/test_chunked_gae.py` | 第 20 章回答：不同长度的回答怎样共用一次 GAE 计算，而不让补零改变真实结果？ |
| 20 | `rl-batch-shapes` | `variable-length-gae` | 不等长回答的 GAE 合批 | 把三条不等长回答补成一批计算，再切回 9 个真实结果。 | 不同长度的回答怎样共用一次 GAE 计算，而不让补零改变真实结果？ | 第 6、19 章 | `Awesome/rlhf/slime/batch-GAE/ppo-gae-chunk.md:28-43`；`THUDM/slime@aa8d9740` 的 `slime/utils/ppo_utils.py` 与 `tests/test_chunked_gae.py` | 本章闭环：对照直接 C=3 调用与 wrapper 默认 C=128 的形状，不推荐 chunk size。 |
| 21 | `agent-infrastructure` | `agent-loop` | AgentLoop 的一次工具调用 | 跟着 `tool_agent` 请求走过注册、token 路由、工具清理和 response mask。 | AgentLoop 怎样把工具调用状态移出 rollout engine，又把多轮交互整理成训练可用的一批 token？ | 第 13 章 | `Awesome/rlhf/verl/multi-turn/code-walk-through/readme-6.md`；`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/` | 本章闭环：在一个构造请求上核对 model、tool 和 padding 的 mask，不留下一章问题。 |
| 22 | `agent-infrastructure` | `parallel-tool-calls` | AgentLoop 的并行工具调用 | 并行执行两个独立工具，同时保持结果顺序不变。 | 同一模型片段里的多个工具调用怎样共享等待，异常时哪些结果会进入训练记录？ | 第 21 章 | `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/tool_agent_loop.py` 与 `tool_parser.py` | 第 23 章回答：两个请求合批时，prompt 和 response 的补格各放在哪边？ |
| 23 | `agent-infrastructure` | `agent-loop-batch` | AgentLoopWorker 的多请求合批 | 两个请求从两侧补格，拼好 token，再重算 position ID。 | 不同长度的 prompt 和 response 怎样组成规则 batch，补格又怎样不挤乱真实 token 的位置？ | 第 21、22 章 | `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/agent_loop.py`；`Awesome/rlhf/verl/multi-turn/code-walk-through/readme-6.md` | 本章闭环：核对左右补格、mask、拼接和 position ID，不留下一章问题。 |
| 24 | `agent-tokenization` | `fixed-base-tokenization` | 多轮消息的固定基础分词 | 跟着 assistant 和 tool 消息生成分段 token 与 loss mask，再核对完整分词。 | 多条消息变成一串 token 后，怎样保留各自的角色，又不让旧 reasoning 被模板悄悄删掉？ | 第 13、21–23 章 | `Awesome/rlhf/verl/multi-turn/fast_tokenization/multiturn_tokenization_and_masking_ZH.md`；`verl-project/verl@16662ceff4c90c0893dd2d249965bed94f2a5e1a` 的 `verl/workers/rollout/schemas.py`、`docs/sglang_multiturn/multiturn.rst` 与 `verl/trainer/config/ppo_trainer.yaml` | 第 25 章回答：只要 4 份结果时，怎样停止其余请求，取消的工作又去哪了？ |
| 25 | `over-sampling` | `over-sampling-rollout` | 一次超额采样 rollout 实验 | 达到 4 份结果就取消其余请求，再核对 padding 和奖励分母。 | 目标数量达到后，真实结果、异常、取消和奖励指标各自怎样落地？ | 第 6、17、21 章 | `Awesome/rlhf/verl/multi-turn/release_log/over_sample.md`；`zhaochenyang20/verl@b979a73e358313afafab5db512cd5ae0009ccac0` 的 `verl/workers/rollout/sglang_rollout/sglang_rollout.py` 与 `verl/trainer/ppo/metric_utils.py` | 本章闭环：说明实验控制流、失败计数和指标边界，不作性能或生产建议。 |
| 26 | `structured-outputs` | `constraint-decoding` | 约束解码与结构化输出 | 先遮住不合法 token，再用缓存、父解析状态和 overlap 减少检查与等待。 | 怎样让模型输出程序能读的结构，又不必每个 token 都检查整个词表？ | 第 1 本 Ch. 1 Steps 2–7、Ch. 15 Steps 2–5；本书第 4、5 章 | `Awesome/sglang/constraint-decoding/readme.md`；`mlc-ai/xgrammar@e8c7448bd3bec1286fce0a7085535f0e2d6c3e97`；`sgl-project/sglang@0dcc48f9fbba47e316cc5e78fe8847a039b87761` | 本章闭环：分清缓存、父状态与 overlap 的边界，不把构造毫秒写成实测收益。 |
| 27 | `request-parallelism` | `dp-attention` | DP Attention 与 KV 容量 | 让每张 GPU 处理不同请求，再把激活聚到共享的 FFN。 | 按请求分开 attention 怎样减少 KV 副本，为什么整层仍需通信？ | 第 4 章；第 1 本 Ch. 3 Steps 1–10、Ch. 4 Steps 1–3、Ch. 14 Step 7 | `Awesome/sglang/dp-attention/readme.md`；`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4`；zero-to-sglang Part III Chapter 4 | 本章闭环：对照 KV 容量、激活通信与集合等待，不把容量倍数当成吞吐倍数。 |
| 28 | `request-balancing` | `dp-attention-load-balancing` | DP Attention 的请求分配 | 跟随三个请求轮流到卡，比较补格成本，再检查另一种配置为何报错。 | 新请求怎样分给 DP worker，不均匀批次增加多少补格，另一种负载均衡配置真的可用吗？ | 第 27 章；第 4 章 | `sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `data_parallel_controller.py:35-177`、`scheduler.py:405-443`、`schedule_batch.py` 的 `prepare_for_idle`、`deepseek_v2.py:535-563`；`Awesome/sglang/dp-attention/readme.md:111-218,249-273,320-355` | 本章闭环：回答 round robin 怎样分配请求、最大本地行数怎样决定补格、为什么 shortest_queue 在固定源码中不能作为可用备选；不留下一章问题。 |
| 29 | `expert-parallelism` | `expert-parallel-dispatch` | MoE 专家的 token 往返 | 四个 token 各选两个专家，激活跨卡计算，再加权回到原位置。 | router 怎样选择专家，激活怎样到卡，八份专家结果怎样还原成四个 token 输出？ | 第 27、28 章；第 4 章 | zero-to-sglang Part III Chapter 4 §4；`sgl-project/sglang@3008db9c1a4c558c1aef6e1904a190f960c0343b` 的 `moe/topk.py`、`ep_moe/token_dispatcher.py`、`ep_moe/kernels.py` | 本章闭环：分清 router、dispatch、expert compute 与 combine，不留下一章问题。 |
| 30 | `pipeline-parallelism` | `pipeline-microbatches` | 四个 microbatch 穿过两段流水线 | 八层模型分到两张 GPU，重叠四个前向 microbatch，再数剩下的两格空闲。 | microbatch 怎样减少轮流等待，为什么 fill／drain 气泡仍在？ | 第 4、27–29 章；第 1 本 Ch. 4 Steps 1–3 | zero-to-sglang Part III Chapter 4 §5；`sgl-project/sglang@9e29fd260f8b5ef8c5fca4d19b9599a46f1f4826` 的 `scheduler_pp_mixin.py`、`pipeline_parallelism.mdx` | 本章闭环：分清构造收益、剩余气泡、额外等待和 decode／prefill 适用边界，不留下一章问题。 |
| 31 | `combinedParallelism` | `combined-parallelism` | 一套部署，几种并行布局 | prefill 的 32 张卡和 decode 的 320 张卡同时服务 attention 与 MoE，不能把布局名字相乘。 | 同一批物理 GPU 怎样在 attention、MoE 和 dense MLP 中改变分工，部署数怎样验算？ | 第 27–30 章 | zero-to-sglang Part III Chapter 4 §6；DeepSeek-V3 Technical Report v2 §3.4 | 本章闭环：按物理部署组数卡，分清共享 GPU、expert 副本和各层通信边界，不留下一章问题。 |
| 32 | `expertLoadBalancing` | `expert-load-balancing` | 热点 expert 的副本与位置 | 12 个 expert 的负载相差悬殊，EPLB 用四份额外副本重新摆放 16 份实例。 | EPLB 怎样选择副本、把副本装到 GPU，并用映射记录每个位置？ | 第 29、31 章；第 4 章 | `deepseek-ai/EPLB@d52c72d5b2f2fb4c41afbf8eb21366820239913d` 的 README 与 `eplb.py`；zero-to-sglang Part III Chapter 4 §4.3 | 本章闭环：展示 hierarchical 的适用条件、摆放结果和三个映射；global 只标分支条件与跨组选择副本的范围，不展开摆放或负载预测。 |
| 33 | `diffusionInference` | `block-diffusion` | 一个扩散块走过 chunked prefill | 用五次前向揭开四个位置，原地更新同一组 KV，再提交整个块。 | SGLang 怎样让逐块修改 mask 的扩散模型复用自回归 prefill、KV cache 与输出路径？ | 第 1 本 Ch. 1–4、Ch. 6 Steps 6–8、Ch. 15 Steps 3／6 仅作对照 | `Awesome/sglang/diffusion-llm/readme-en.md`；`sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18` 的 `dllm/algorithm/low_confidence.py`、`schedule_batch.py`、`flashinfer_backend.py`、`llada2.py`、`scheduler_output_processor_mixin.py` | 本章闭环：分清选择前向、最终前向、块内双向 attention、块局部 positions、原槽 KV 重写和 EOS 截断；不留下一章问题。 |
| 34 | `longContext` | `context-trimming` | 裁剪上下文后，KV 为何失效 | 每轮新增 3,000 个 token；中间裁剪后，264,000 个保留 token 要重算 KV。 | 追加时为什么只 prefill 新尾部，裁剪后又为什么必须重算位置移动的后缀？ | 第 1 本 Ch. 4 Steps 1–4、Ch. 8 Steps 1–5；本书第 13、17–18 章 | `Awesome/sglang/dots3-note/readme-en.md:129-141` | 本章闭环：分清未移动前缀、位置移动的后缀和重新 prefill 的 token 账；不展开分层 KV 或耗时预测。 |
| 35 | `longContext` | `duoattention` | 长 prompt 的代价 | 长度从 2k 到 128k，全注意力的分数对增至 4,096 倍。 | 全注意力的分数对为何随 token 数平方增长，不同 head 能否读取不同长度的上下文？ | 第 1 本 Ch. 2 Steps 1–7、Ch. 4 Steps 1–4；本书第 34 章 | `Awesome/sglang/light-duoattention/light-duoattention.md`；DuoAttention arXiv:2410.10819 | 后续步区分 retrieval heads 与 streaming heads，再展开 sink + recent、chunked prefill 和实现边界；不提前声称生产性能收益。 |
| 36 | `asynchronousRl` | `staleness-aware-rollout` | 异步 RL 的 staleness 闸门 | 训练每批取 4 条样本、staleness 为 2 时，v0 最多对应 12 条 accepted + running；v1 把上限提高到 16。 | 生成与训练重叠时，新提交何时必须停止，拒绝、消费和版本更新各自怎样改变名额？ | 本书第 6 章 Steps 7–8 | `Awesome/rlhf/areal/code-walk-through_EN.md`；`areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b` 的 `areal/core/staleness_manager.py`、`workflow_executor.py`、`async_task_runner.py` 与 `areal/experimental/trainer/rl.py` | 第 37 章回答：v0 生成的 token 到了 v2 的训练端，loss 怎样处理不同版本的分数？ |
| 37 | `asynchronousRl` | `off-policy-loss` | Off-policy loss 的两组比率 | v0 以 0.25 生成一个 token，v1 给它 0.50，v2 给它 0.75；loss 先比分数，再决定保留、裁剪或过滤。 | 旧权重生成的 token 到了新训练步，importance ratio、behavior weight、clip 和可选近似各自做什么？ | 本书第 36 章；第 8 章 Step 4；第 11 章 Step 1 | `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b` 的 `areal/engine/ppo/actor.py`、`areal/utils/functional/functional.py`、`areal/api/cli_args.py`、`areal/tests/test_prox_approx.py` 与 `areal/tests/test_functional.py` | 本章闭环：默认 token ratio 与 recompute 对照 sequence ratio、behavior cap 和 log-linear 近似；不展开 dual clip、M2PO 或训练性能。 |

## 来源限制

- `Awesome/rlhf/slime/mismatch/blog-cn.md` 仍有实质 TODO，部分实验配置和结果也未对齐。第 11 章已于 2026-11-28 解闸制作：机制与数字改回原始来源核对（Thinking Machines 的 batch-invariance 文章、SGLang deterministic-inference 文章、`THUDM/slime@9bbe3377` 的 train_infer_mismatch_helper README 与 mis.yaml、`THUDM/slime@859938dc` 的 reproducibility.md、rl-collapse 第 3 篇）；该文带 TODO 的实验小节（K3 KL 曲线、MoE 崩溃、config 1–4 结果）一律不用，`examples/true_on_policy` 链接已失效，改引 reproducibility.md。
- `Awesome/sglang/nvidia-dynamo/dynamo.md` 主要支撑启动、请求和 debug 操作。第 5 章不从这篇操作记录推出架构性能结论，分布式概念另核 `IE` 列出的章节。
- 规划表中的 `Pending Review` 文章只列已经公开、可回查的内容。写章时若找不到支撑某一结论的原文或代码，就删掉该结论，不补写猜测。
- `Awesome/engineer/hybrid-prefix-cache/learn-plan.md` 是写作草稿，不作事实来源。第 3 章只从公开成文文章和文章链接的固定版本源码取事实，不使用本机配置、日志或个人信息。

## 制作顺序

按 01 → 37 制作，每轮一整章并逐步提交；来源闸门未解除的章节跳过并后补。第 1 章先建立全书共用的请求时间线，第 6 章再建立权重循环；后续章节都在这两张图上增加一条路径。每一步先过易读性检查，再核对原 12 项评分和冷读洞。
