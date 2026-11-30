## 第 1 步 · 六步让修改可以被复查

**一句话。** 一份公开调试记录从 7.047 秒的完整 1B 权重更新开始，六步做法把这个数字变成任何人都能重跑、能评审的修改。

### 图上是什么

- 案例就是第 7 章那份权重更新调试记录：完整 1B 更新测得 7.047 秒（第 7 章第 1 步），修完后约 0.5 秒（第 7 章第 7 步）。
- 四张卡按顺序代表六步做法：复现（第 2 步）、读源码并测量（第 3–4 步）、只改一处并验证（第 5 步）、交付（第 6 步）。
- 副标题定义了「可复查」：陌生人重跑证据，能看到同样的数字。

### 代入图上的数

$$\text{完整 1B 更新}=7.047\text{ 秒}\;\rightarrow\;\approx 0.5\text{ 秒}$$

8B 模型最终更新约 0.6 秒。两个端点都来自同一份公开记录；中间数字的推导在第 7 章。

### 接下来

第 1 步做法先打证据地基：一个公开测试，让 7.047 秒在任何人的机器上重演。

来源：<code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>，`sglang/latency-accelerate-for-weight-updates/readme.md`（`Test Results`、`Where Did All the Time Go?`）。

## 第 2 步 · 第 1 步做法：用公开测试复现

**一句话。** 这份记录附带一个小单元测试：两张 GPU 上起两个进程，重演同样的 7.047 秒更新，代价不再只存在于作者的机器上。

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

## 第 3 步 · 第 2 步做法：先画源码地图

**一句话。** 动手之前，作者先把请求经过的五个文件追踪清楚——入口、粘合层、引擎包装——然后才开始改代码。

### 图上是什么

- `openrlhf/cli/train_ppo_ray.py` 启动 PPO 训练。
- `openrlhf/trainer/ppo_utils/experience_maker.py` 和 `openrlhf/trainer/ray/ppo_actor.py` 在 rollout 时向推理引擎要样本。
- `openrlhf/trainer/ray/vllm_engine.py` 包装推理引擎；`openrlhf/cli/batch_inference.py` 里是按后端（vllm 或 SGLang）分支的代码。
- 引擎内部，更新调用走过 Runtime → tokenizer manager → scheduler → tp worker → model runner。第 4 步给每一层计时。

### 代入图上的数

$$5\text{ 个文件}=1\text{ 个入口}+2\text{ 个粘合层}+2\text{ 个引擎侧}$$

这个计数只覆盖开发记录里考察过的文件，不是整个仓库。

### 接下来

第 3 步做法列出可能慢在哪；第 4 步做法给地图上每一层放计时器。

来源：`rlhf/OpenRLHF/develop-log.md` 的对应小节：`batch_inference.py`（第 265 行）、`train_ppo_ray.py`（第 440 行）、`experience_maker.py`（第 451 行）、`ppo_actor.py`（第 517 行）、`vllm_engine.py`（第 523 行）；引擎内部链路来自权重更新记录的嫌疑清单。

## 第 4 步 · 第 3–4 步做法：先猜想，再测量

**一句话。** 写下来的五个嫌疑变成五个实验；每层一个计时器，把一次调用拆成 0.033 秒等待里的 0.001 秒真正计算。

### 图上是什么

- 橙卡列出记录里的五个嫌疑：https 分层太慢、Python 调用开销、没有异步更新、更新时阻塞、NCCL 太慢。
- 蓝卡是测量结果：model runner 处理一个张量只用 0.001 秒，整个接口调用却要 0.033 秒；三个 `asyncio.sleep(0.01)` 占掉每次 33 ms 调用里的 30 ms。
- 首次广播偏慢（1.4–1.8 秒，无论哪个张量排第一）是另一个独立发现，靠通信组建立后先做一次 warm-up barrier 解决。

### 代入图上的数

$$3\times 10\text{ ms}=30\text{ ms（每次 }33\text{ ms 调用）}$$

$$0.033\div 0.001\approx 33\text{ 倍，均为舍入值}$$

去掉 sleep 后，完整 1B 更新从 7.047 秒降到 2.202 秒；加上 warm-up barrier 后约 0.5 秒。两步推导分别见第 7 章第 5、7 步。

### 接下来

第 5 步做法用记录里检验引擎接入的办法做验证：两次运行，只改一个开关。

来源：`sglang/latency-accelerate-for-weight-updates/readme.md` 的 `Where Did All the Time Go?`（嫌疑清单、逐层计时、去掉 sleep、首次广播实验）。

## 第 5 步 · 第 5 步做法：只变一个变量验证

**一句话。** 记录里的对拍保持同一份 100,000 条 prompt 的 PPO 配方，只改后端开关，于是任何差异都只能属于新接入，不在别处。

### 图上是什么

- 两次运行用同一模型、同一 prompt 数据、同一 PPO 配置，`max_samples 100000`。
- 运行 A 传 `--backend sglang`；运行 B 传 `--backend vllm`。橙卡标出唯一改动的开关。
- 对照读的是 reward 曲线：曲线一旦分叉，说明接入方式改变了学习本身，而不只是管道。记录只报告对照，不评哪个后端更好。

### 代入图上的数

$$\text{A、B 之间的差异}=1\text{ 个开关}$$

一次只变一个变量，和第 14 章 profiling 的规则相同：改一件事，其余保持一致，再读曲线。

### 接下来

第 6 步做法把证据打包成评审能重跑的样子，全书也用四条线收尾。

来源：`rlhf/OpenRLHF/develop-log.md` 的对拍指令（第 683 行），`max_samples 100000`，每个后端各跑一次。

## 第 6 步 · 第 6 步做法：交付可复查的东西

**一句话。** 交付物里有可重跑的测试、前后数字和最小改动，还记下一处边界：本机能跑的 barrier，在 CI 里必须写 `device_ids=[0]`。

### 图上是什么

- 第 2 步的测试随改动一起交付，评审重跑证据，而不是轻信结论。
- 前后并排：1B 从 7.047 秒到约 0.5 秒，8B 约 0.6 秒（第 7 章第 7 步）。
- 橙卡是记录结尾的教训：`dist.barrier()` 不带 `device_ids` 会因设备默认值不同在 CI 挂住，所以写成 `dist.barrier(device_ids=[0], group=pg)`。
- 最后一张卡给全书收尾：第 1–15 章从四条线看同一个系统——数据（第 1、13 章）、权重（第 6–8 章）、等待（第 1、14 章）、显存（第 2、15 章）。

### 代入图上的数

$$7.047\text{ 秒}\rightarrow\approx 0.5\text{ 秒（1B）},\quad\approx 0.6\text{ 秒（8B）}$$

### 接下来

这是本书最后一章。四条线在真实系统里永远是开放问题：挑一条，测量它，交付一份别人能复查的东西。修改服务时，附上第 5 章第 8 步的验证记录：配置、硬件、入口、日志、warmup、成功运行数、逐次指标、输出核对和未测项。声称提速时，再附第 14 章第 7 步的 benchmark 记录，补上确切请求集、长度分布、seed 和逐次波动。它们都是模板，不是这次权重更新案例的已有证据。

来源：`sglang/latency-accelerate-for-weight-updates/readme.md` 结尾关于 warm-up barrier 和 CI `device_ids` 的说明。
