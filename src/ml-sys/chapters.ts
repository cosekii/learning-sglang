import type { Chapter, NavLink, Part } from '../chapters';

export const mlSysParts: Part[] = [
  { id: 'inference', title: 'Measure and serve', blurb: 'Measure a request, account for memory, then scale the service.', titleZh: '测量与服务', blurbZh: '先量请求、算显存，再扩展服务。' },
  { id: 'rl', title: 'RL systems', blurb: 'Follow data and weights through rollout and training.', titleZh: 'RL 系统', blurbZh: '跟着数据和权重走完 rollout 与训练。' },
  { id: 'practice', title: 'Engineering practice', blurb: 'Profile real waits, inspect memory and make a reviewable change.', titleZh: '工程实践', blurbZh: '测量等待、检查显存，再做可复核的修改。' },
  { id: 'rollout', title: 'Rollout scheduling', blurb: 'Train on finished work and account for unfinished requests.', titleZh: 'Rollout 调度', blurbZh: '用已完成请求先训练，再处理未完成请求。' },
  { id: 'rolloutTradeoffs', title: 'Rollout tradeoffs', blurb: 'Compare routing, training memory and graph capacity by the waits they change.', titleZh: 'Rollout 取舍', blurbZh: '比较路由、训练显存和图容量各自改变哪种等待。' },
  { id: 'longRollout', title: 'Long-sequence RL', blurb: 'Parallelize the advantage scan without a quadratic matrix.', titleZh: '长序列 RL', blurbZh: '不用二次方矩阵，也能并行计算优势。' },
  { id: 'rlBatchShapes', title: 'RL batch shapes', blurb: 'Pad uneven responses, scan them together, then slice each result back.', titleZh: 'RL 批次形状', blurbZh: '把不等长回答补成一批计算，再切回原来的长度。' },
  { id: 'agentInfrastructure', title: 'Agent infrastructure', blurb: 'Move tool-call state above token generation, overlap independent calls, then pack the interaction for training.', titleZh: '智能体基础设施', blurbZh: '把工具调用状态移到 token 生成之外，并行执行独立调用，再整理成训练输入。' },
  { id: 'agentTokenization', title: 'Agent tokenization', blurb: 'Rebuild role-labelled training tokens with a fixed base, then check them against full tokenization.', titleZh: '智能体分词', blurbZh: '用固定基础对话还原带角色的训练 token，再与完整分词核对。' },
  { id: 'overSampling', title: 'Rollout over-sampling', blurb: 'Stop at a target count, then account for cancelled work and the metric denominator.', titleZh: 'Rollout 超额采样', blurbZh: '达到目标数量就停止，再核对取消的工作和指标分母。' },
  { id: 'structuredOutputs', title: 'Structured outputs', blurb: 'Mask invalid tokens, cache local decisions, retain parent state, then overlap independent work.', titleZh: '结构化输出', blurbZh: '遮住不合法 token，缓存局部判断，保留父状态，再重叠独立工作。' },
  { id: 'requestParallelism', title: 'Parallelism by request', blurb: 'Assign requests and their KV to different GPUs, then reconnect the layer.', titleZh: '按请求并行', blurbZh: '把请求与 KV 分到不同 GPU，再接回同一层。' },
  { id: 'requestBalancing', title: 'Balance DP attention requests', blurb: 'Follow request dispatch, account for uneven batches, and check which configuration is implemented.', titleZh: '分配 DP Attention 请求', blurbZh: '跟随请求分配，算清不均匀批次的补格，再核对配置是否实现。' },
  { id: 'expertParallelism', title: 'Route tokens to experts', blurb: 'Send activations to expert GPUs, then combine their weighted results at the original tokens.', titleZh: '把 token 交给专家', blurbZh: '把激活发给专家所在 GPU，再把加权结果合回原 token。' },
  { id: 'pipelineParallelism', title: 'Pipeline microbatches', blurb: 'Split consecutive layers across GPUs, overlap existing work, and count fill and drain bubbles.', titleZh: '流水线微批次', blurbZh: '按层拆分模型，重叠已有工作，再数清头尾气泡。' },
  { id: 'combinedParallelism', title: 'Combine parallel layouts', blurb: 'Reuse the same physical GPUs across attention, experts and dense layers.', titleZh: '组合并行布局', blurbZh: '让同一批物理 GPU 在 attention、expert 和 dense layer 中承担不同分工。' },
  { id: 'expertLoadBalancing', title: 'Balance expert loads', blurb: 'Copy busy experts, pack their replicas and read the placement maps.', titleZh: '平衡 expert 负载', blurbZh: '复制热点 expert，摆放副本，再读出位置映射。' },
];

export const mlSysChapters: Chapter[] = [
  { part: 'inference', slug: '01-measure-inference', title: 'Measure one inference request', hook: 'Put first-token waits, token gaps, percentiles, throughput and Goodput on one timeline.', titleZh: '测量一次推理', hookZh: '把首 token 等待、token 间隔、延迟百分位、吞吐量和 Goodput 画出来。', ready: true },
  { part: 'inference', slug: '02-inference-memory-budget', title: 'Memory for startup and runtime', hook: 'Follow model loading, KV sizing, graph buffers and activations through one card’s budget.', titleZh: '启动与运行时显存账', hookZh: '跟着模型装入、KV 尺寸、graph 缓冲和激活走完一张卡的预算。', ready: true },
  { part: 'inference', slug: '03-hybrid-state-cache', title: 'Prefix state in hybrid models', hook: 'Compare per-token KV with recurrent-state snapshots and recomputation.', titleZh: 'Hybrid 模型的前缀状态', hookZh: '对照逐 token KV 与 recurrent state 的快照和重算。', ready: true },
  { part: 'inference', slug: '04-gpu-communication', title: 'The tensor road between GPUs', hook: 'Follow one tensor through processes, communication libraries, links and all-reduce.', titleZh: 'GPU 之间的张量路', hookZh: '沿着一份张量看进程、通信库、链路和 all-reduce。', ready: true },
  { part: 'inference', slug: '05-distributed-serving', title: 'A distributed serving experiment', hook: 'Start workers from a public config and follow one request home.', titleZh: '多节点推理服务实验', hookZh: '按公开配置启动 worker，跟着一个请求走完计算和返回。', ready: true },
  { part: 'rl', slug: '06-slime-rollout-loop', title: 'One RL round in slime', hook: 'Connect prompts, rollout, rewards, training and the next weights.', titleZh: 'slime 的一轮 RL', hookZh: '把 prompt、rollout、reward、训练和下一版权重画成闭环。', ready: true },
  { part: 'rl', slug: '07-weight-updates', title: 'The weight-update path', hook: 'Map three routes for new weights and mark safe replacement times.', titleZh: '权重更新通道', hookZh: '画清三条新权重通道，标出安全替换权重的时刻。', ready: true },
  { part: 'rl', slug: '08-fsdp2-training-backend', title: 'The FSDP2 training backend', hook: 'Shard training state, then gather weights before rollout.', titleZh: 'FSDP2 训练后端', hookZh: '分片保存训练状态，再在 rollout 前收齐权重。', ready: true },
  { part: 'rl', slug: '09-fp8-rollout-training', title: 'FP8 rollout and training', hook: 'Put FP8 tensors on both paths and mark every precision conversion.', titleZh: 'FP8 采样与训练', hookZh: '把 FP8 张量放到两条路上，标出每次精度转换。', ready: true },
  { part: 'rl', slug: '10-int4-qat-rollout', title: 'INT4 QAT and rollout', hook: 'Put quantization-aware training, INT4 weights and rollout memory in one RL round.', titleZh: 'INT4 QAT 与 rollout', hookZh: '把量化感知训练、INT4 权重和 rollout 显存放进同一轮 RL。', ready: true },
  { part: 'rl', slug: '11-train-inference-mismatch', title: 'Training–inference numerical mismatch', hook: 'Compare two compute paths for the same weights and token sequence.', titleZh: '训练与推理的数值差', hookZh: '给同一权重和 token 序列画上两条计算路。', ready: true },
  { part: 'rl', slug: '12-rl-speculative-decoding', title: 'Speculative decoding in RL', hook: 'Update the draft during RL and compare reported rollout throughput with added training seconds.', titleZh: 'RL 中的投机解码', hookZh: '让 draft 随训练更新，对照 rollout 吞吐与新增训练秒数。', ready: true },
  { part: 'practice', slug: '13-multi-turn-agent-rl', title: 'Multi-turn agent RL', hook: 'Follow model calls and tool results through one training rollout.', titleZh: '多轮智能体 RL', hookZh: '跟着模型调用和工具结果走完一条训练 rollout。', ready: true },
  { part: 'practice', slug: '14-profile-rl-systems', title: 'Profile a multi-turn training run', hook: 'Time each event inside one rollout step, find its long tail and cut it by changing one variable.', titleZh: '测量多轮训练链路', hookZh: '给一步 rollout 里的每个事件计时，找到长尾，只改一个变量砍掉它。', ready: true },
  { part: 'practice', slug: '15-memory-snapshot-debugging', title: 'Find a memory leak with snapshots', hook: 'Compare tensors, stack traces and live references at two times.', titleZh: '用快照寻找显存泄漏', hookZh: '对比两个时间点的张量、调用栈和仍在持有的引用。', ready: true },
  { part: 'practice', slug: '16-engineering-practice', title: 'From source reading to public contribution', hook: 'Turn one public engineering case into a reproducible, reviewable change.', titleZh: '从源码阅读到公开贡献', hookZh: '用一个公开案例串起复现、定位、修改、测试和评审。', ready: true },
  { part: 'rollout', slug: '17-partial-rollout', title: 'Partial rollout and unfinished requests', hook: 'Follow request r385 after the first 128 of 512 requests finish.', titleZh: 'Partial rollout 与未完成请求', hookZh: '512 个请求先完成 128 个后，跟着 r385 看清三种处理。', ready: true },
  { part: 'rolloutTradeoffs', slug: '18-rollout-tradeoffs', title: 'Rollout resource tradeoffs', hook: 'Compare prefix routing, gradient accumulation and context-length restarts by the cost each one changes.', titleZh: 'Rollout 的资源取舍', hookZh: '比较 prefix 路由、gradient accumulation 和 context length 重启各自改变的成本。', ready: true },
  { part: 'longRollout', slug: '19-chunk-scan-gae', title: 'Chunk-Scan GAE', hook: 'Split a long advantage scan into parallel chunks, then carry one state across their boundaries.', titleZh: '分块并行计算 GAE', hookZh: '把长序列的优势计算分块并行，再在块间传递一个状态。', ready: true },
  { part: 'rlBatchShapes', slug: '20-variable-length-gae', title: 'Variable-length GAE batching', hook: 'Pad three uneven responses, scan them together, then slice nine real results back.', titleZh: '不等长回答的 GAE 合批', hookZh: '把三条不等长回答补成一批计算，再切回 9 个真实结果。', ready: true },
  { part: 'agentInfrastructure', slug: '21-agent-loop', title: 'One request through AgentLoop', hook: 'Follow tool_agent selection, sticky token generation, tool cleanup and the final response mask.', titleZh: 'AgentLoop 的一次工具调用', hookZh: '跟着 tool_agent 请求走过注册、token 路由、工具清理和 response mask。', ready: true },
  { part: 'agentInfrastructure', slug: '22-parallel-tool-calls', title: 'Parallel tool calls in AgentLoop', hook: 'Overlap two independent tools without changing their result order.', titleZh: 'AgentLoop 的并行工具调用', hookZh: '并行执行两个独立工具，同时保持结果顺序不变。', ready: true },
  { part: 'agentInfrastructure', slug: '23-agent-loop-batch', title: 'A batch through AgentLoopWorker', hook: 'Pad two requests on opposite sides, join their tokens and rebuild position IDs.', titleZh: 'AgentLoopWorker 的多请求合批', hookZh: '两个请求从两侧补格，拼好 token，再重算 position ID。', ready: true },
  { part: 'agentTokenization', slug: '24-fixed-base-tokenization', title: 'Fixed-base tokenization for multi-turn RL', hook: 'Rebuild assistant and tool tokens with their roles, then check the joined IDs against full tokenization.', titleZh: '多轮 RL 的固定基础分词', hookZh: '跟着 assistant 和 tool 消息生成分段 token 与 loss mask，再核对完整分词。', ready: true },
  { part: 'overSampling', slug: '25-over-sampling-rollout', title: 'An over-sampling rollout experiment', hook: 'Keep four results, cancel the rest, then count what the reward metric leaves out.', titleZh: '一次超额采样 rollout 实验', hookZh: '保留 4 份结果，取消其余请求，再看奖励指标漏掉了什么。', ready: true },
  { part: 'structuredOutputs', slug: '26-constraint-decoding', title: 'Constraint decoding and structured outputs', hook: 'Mask invalid tokens, cache local decisions, retain parent state, then overlap independent work.', titleZh: '约束解码与结构化输出', hookZh: '遮住不合法 token，缓存局部判断，保留父状态，再重叠独立工作。', ready: true },
  { part: 'requestParallelism', slug: '27-dp-attention', title: 'DP attention and KV capacity', hook: 'Give each GPU different requests, gather activations for TP, then slice them back.', titleZh: 'DP Attention 与 KV 容量', hookZh: '让每卡处理不同请求，收集激活做 TP，再切回各自行。', ready: true },
  { part: 'requestBalancing', slug: '28-dp-attention-load-balancing', title: 'DP attention request balancing', hook: 'Follow three requests through round robin, compare padding, and check why the other configuration fails.', titleZh: 'DP Attention 的请求分配', hookZh: '跟随三个请求轮流到卡，比较补格成本，再检查另一种配置为何报错。', ready: true },
  { part: 'expertParallelism', slug: '29-expert-parallel-dispatch', title: 'The token round trip through MoE experts', hook: 'Route four tokens to two experts each, dispatch their activations, then combine eight results back into four.', titleZh: 'MoE 专家的 token 往返', hookZh: '四个 token 各选两个专家，激活跨卡计算，再把八份结果合回四个。', ready: true },
  { part: 'pipelineParallelism', slug: '30-pipeline-microbatches', title: 'Four microbatches through two pipeline stages', hook: 'Split eight layers across two GPUs, overlap four forward-only microbatches, and count the two remaining idle cells.', titleZh: '四个 microbatch 穿过两段流水线', hookZh: '八层模型分到两张 GPU，重叠四个前向 microbatch，再数剩下的两格空闲。', ready: true },
  { part: 'combinedParallelism', slug: '31-combined-parallelism', title: 'One deployment, several parallel layouts', hook: 'Reuse 32 prefill GPUs and 320 decode GPUs across attention and MoE instead of multiplying their layout names.', titleZh: '一套部署，几种并行布局', hookZh: 'prefill 的 32 张卡和 decode 的 320 张卡同时服务 attention 与 MoE，不能把布局名字相乘。', ready: true },
  { part: 'expertLoadBalancing', slug: '32-expert-load-balancing', title: 'Copies and places for busy experts', hook: 'Turn twelve uneven expert loads into sixteen replicas on eight GPUs, then read the three placement maps.', titleZh: '热点 expert 的副本与位置', hookZh: '把 12 个 expert 的不均负载变成八张 GPU 上的 16 份副本，再读出三张位置映射。', ready: true },
];

export const mlSysHrefOf = (slug: string) => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/ml-sys/ch/${slug}/`;

export function mlSysNeighbors(slug: string): { prev?: NavLink; next?: NavLink } {
  const i = mlSysChapters.findIndex((c) => c.slug === slug);
  const link = (c?: Chapter) => (c ? { title: c.title, titleZh: c.titleZh, href: mlSysHrefOf(c.slug), ready: c.ready } : undefined);
  const prev = mlSysChapters.slice(0, i).reverse().find((c) => c.ready);
  const next = mlSysChapters.slice(i + 1).find((c) => c.ready);
  return { prev: link(prev), next: link(next) };
}
