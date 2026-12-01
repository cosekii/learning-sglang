## 第 1 步 · 五个 GPU stage，一份显存预算

> **一句话：** 配置把一块 GPU 声明预算的 94% 分给五个 stage，还有 6% 未分配。

### 图上是什么

本步复习第 1 本 Ch.17 的 stage 名字和 Ch.19 Step 3 的五份显存份额，不再介绍这些模型部件的职责。

- 左框照录 YAML 文件里的五个 `gpu_memory_fraction` 字段。
- 右边 100 个格子，每格代表这块 GPU 声明预算的 1%。格子起初都未分配；每一相添一行 YAML，同一批格子里对应这个 stage 的份额随即变蓝。
- 同一张七 stage 拓扑里还有 `preprocessing` 和 `decode` 两个 CPU stage。它们不是漏画，而是这里没有声明 GPU 比例。

### 代入图上的数

| stage | YAML 比例 | 百分比 |
|---|---:|---:|
| `image_encoder` | 0.02 | 2% |
| `audio_encoder` | 0.02 | 2% |
| `thinker` | 0.78 | 78% |
| `talker_ar` | 0.10 | 10% |
| `code2wav` | 0.02 | 2% |

小数换成百分比要乘 100：`0.02 × 100 = 2%`。然后 `2 + 2 + 78 + 10 + 2 = 94%`，所以 `100 - 94 = 6%` 尚未分配。placement 按每块 GPU 累加并检查这些比例；它们不是实测占用。

### 配置接下来怎样运行

`serve --config` 把 YAML 读成 patches，解析出经过校验的 pipeline 配置，再交给多进程 runner。runner 生成进程计划；每个子进程拿到 `gpu_id` 和 `total_gpu_memory_fraction`，创建自己的 scheduler。

### 边界与出处

这里只静态核算一个 colocated worker，不是 H100 实测。CI 可以在外部 router 后启动两个独立 worker；本图只画其中一个 worker 看到的 GPU 0。为了只讲 GPU 预算，本步也省略两个 CPU stage。

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 五个比例：<code>examples/<wbr>configs/<wbr>qwen3_<wbr>omni_<wbr>colocated_<wbr>h100_<wbr>bf16.yaml:7-20</code>。
- 默认 GPU 位置与七 stage 拓扑：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:192-199</code>、<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:268-318</code>、<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:499-521</code>。
- 同卡 placement 与逐卡预算检查：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>placement.py:122-144</code>、<code>sglang_omni/<wbr>config/<wbr>placement.py:252-285</code>。
- YAML 加载与运行对象创建：<code>sglang_omni/<wbr>config/<wbr>sources.py:407-460</code>、<code>sglang_omni/<wbr>config/<wbr>resolver.py:54-91</code>、<code>sglang_omni/<wbr>pipeline/<wbr>runtime_<wbr>config.py:123-172</code>、<code>sglang_omni/<wbr>pipeline/<wbr>stage_<wbr>workers.py:1298-1326</code>。

### 接下来

后面几步把更多配置字段接到 stage、进程、设备、启动检查和请求路线图。

## 第 2 步 · 七个 stage，六个进程

> **一句话：** 这份配置把 `talker_ar` 和 `code2wav` 放进同一个进程，所以七个 stage 只启动六个 stage 进程。

### 图上是什么

- 左边是模型拓扑里的七个 stage，顺序与源码构造顺序相同。
- 每一相在右边形成一个 stage 进程框。前五个框各装一个 stage；蓝框先装入 `talker_ar`，最后一相再把 `code2wav` 加进同一框。
- `CPU` 表示该进程没有 stage 分到 GPU；`GPU 0` 表示框里的 stage 都使用第 1 步的同一块 GPU。
- 这里只数 stage 进程，不把启动它们的父进程算进去，也没有在本机启动模型。

### 代入图上的数

前五个进程各装一个 stage，最后一个进程装两个：

$$1 + 1 + 1 + 1 + 1 + 2 = 7\ \text{个 stage}$$

$$5 + 1 = 6\ \text{个 stage 进程}$$

这里减少的一个进程来自两 stage 合住，不是少了一个 stage。第 1 步的五份 GPU 显存预算仍然都在：`code2wav` 只是改与 `talker_ar` 同住的进程，仍留在 GPU 0。

### 配置怎样变成进程

`COLOCATED_SPEECH_PROCESSES` 先给每个 stage 指定 `process` 名字；其中 `code2wav` 与 `talker_ar` 都写成 `talker_ar`。topology 按这个名字分组，同组 stage 进入一个 `StageWorkerProcessSpec`，runner 为每组创建一个 stage 进程。

### 边界与出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 七 stage 及其构造顺序：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:268-302</code>。
- 默认进程名单与 `code2wav` 合入 `talker_ar`：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:305-318</code>。
- 同卡配置把 `thinker_gpu` 和 `talker_gpu` 都设为 0：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:499-521</code>；`preprocessing`、`decode` 的构造函数没有 `gpu` 参数，见 <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:57-87</code>、<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:192-199</code>。
- 按 `process` 名字组成进程组：<code>sglang_omni/<wbr>config/<wbr>topology.py:365-382</code>。
- 每组生成一个进程规格：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:244-260</code>；每个规格启动一个子进程：<code>sglang_omni/<wbr>pipeline/<wbr>stage_<wbr>workers.py:422-456</code>。

### 接下来

下一张图把第 2 步的六个进程按 GPU 和 CPU 分组。第 4 步再检查这些进程何时组成已启动的 runner。

## 第 3 步 · 四个进程用 GPU，两个只用 CPU

> **一句话：** 第 2 步的六个进程按设备分组后，四个使用 GPU 0，两个只用 CPU，合计仍是六个。

### 图上是什么

- 这里的「设备」指 GPU 或 CPU；本步只按这一件事把第 2 步的六个进程分组。
- 每一相把第 2 步的一张进程卡添进它的设备组，组里的计数随卡片增加。蓝框最后有四个进程，都使用第 1 步的同一块 GPU 0；`GPU 0` 是这块卡的编号，不是四块卡。
- 灰框中的 `preprocessing` 和 `decode` 没有 GPU 设置，只在 CPU 上运行。
- 一框仍是一个进程。`talker_ar` 框里虽然列了 `talker_ar` 和 `code2wav` 两个 stage，也只算一个进程。
- 蓝色只标出使用 GPU 0 的组和进程；灰色标出只用 CPU 的组和进程。

### 代入图上的数

| 设备 | 进程 | 进程数 |
|---|---|---:|
| GPU 0 | `image_encoder`、`audio_encoder`、`thinker`、`talker_ar` | 4 |
| 只用 CPU | `preprocessing`、`decode` | 2 |

$$4 + 2 = 6\ \text{个进程}$$

这里数的是进程，不是 stage。四个 GPU 进程共装五个 GPU stage，因为 `talker_ar` 进程装两个；两个 CPU 进程各装一个 stage。

### 配置怎样决定设备

同一份 colocated 配置把 `thinker_gpu` 和 `talker_gpu` 都设为 0。`image_encoder`、`audio_encoder`、`thinker` 和 `code2wav` 使用 `thinker_gpu`，`talker_ar` 使用 `talker_gpu`，所以它们都落到 GPU 0。`preprocessing` 和 `decode` 的构造函数没有 `gpu` 参数。topology 再按第 2 步的进程分组，为每组解析设备。

### 边界与出处

本步仍只读一份 colocated 配置，没有在本机启动模型或测量 CPU、GPU 占用。以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 七个 stage 的设备参数：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:268-302</code>。
- 两个 GPU 参数都设为 0：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:499-521</code>。
- 两个 CPU stage 的构造函数没有 `gpu` 参数：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:57-87</code>、<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:192-199</code>。
- 按进程分组并解析整组 GPU：<code>sglang_omni/<wbr>config/<wbr>topology.py:365-382</code>。

### 接下来

下一步启动这些进程。runner 完成就绪检查后，请求路线才会开放。

## 第 4 步 · 进程就绪后，runner 才标记启动

> **一句话：** runner 启动六个进程，等它们全部就绪，注册 stage，再设 `started = true`；启动时有进程退出，请求路线就不会开放。

### 图上是什么

- **wave** 是一组一起启动的进程。**ready** 表示一个进程已经启动完毕。
- 左图沿用第 3 步的 `thinker` 进程，演示一次成功启动。`spawn` 启动全部六个进程；`wait_wave_ready` 等六个都报告就绪；`register_stage` 把 stage 地址告诉请求 coordinator；最后 `started = true`，请求路线开放。
- 右图是另一次启动，不是左边成功 runner 的下一个状态。这次 `thinker` 在等待期间退出。`start()` 报错，不再注册，`started` 保持 false，请求路线被阻止。
- 蓝色表示完成的动作，橙色表示仍在进行，红色表示失败，灰色表示尚未走到。两图对照代码顺序，都不是本机模型运行。

### 代入图上的数

六个进程来自第 2 步，设备位置沿用第 3 步。本图构造一个包含这六个进程的启动 wave。

| 启动事实 | 成功的一次 | 另一次失败启动 |
|---|---|---|
| 启动的进程 | 6 | 6 |
| 就绪的进程 | 6 | 不足 6；`thinker` 退出 |
| stage 注册 | wave 就绪后执行 | 不会走到 |
| `started` | `true` | `false` |
| 请求路线 | 开放 | 阻止 |

### `start()` 怎样保证顺序

每个 wave 都先调用 `group.spawn(ctx)`，再等待 `wait_wave_ready`。等待时也会检查已就绪的 group，避免一个 group 启动期间，另一个已就绪 group 悄悄退出。所有 wave 完成后，runner 注册每个 stage 的地址，再设 `started = true`。

启动期进程退出会抛出 `RuntimeError`。异常路径清理这次失败的启动并继续抛错，所以服务流程不会得到一个标记为 started 的 runner。coordinator 对象比子进程更早启动；图里的「阻止」表示没有成功启动的 runner 接收请求路线，不表示 coordinator 对象从未存在。

**本步不展开。** weight sharing 可能产生多个 wave。MPS 验证、timeout 数值和失败清理操作都留在图外。

### 边界与出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- wave 启动、就绪等待、stage 注册与 `started = true`：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:792-828</code>。
- 等待期间与每个 wave 后的启动死亡检查：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:809-813</code>、<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:879-916</code>。

### 接下来

第 5 步画成功启动后的请求路线，此时 `started = true`。失败的那次启动没有请求路线可画。

## 第 5 步 · 11 次交接，只有 1 次留在同进程

> **一句话：** 一个同时输入图像和音频、输出文本和声音的请求有 11 次 stage 交接；它们经过六个进程，只有 `talker_ar → code2wav` 留在同一进程。

### 图上是什么

- 本图接着第 4 步成功的启动：`started = true`。第 4 步失败的启动没有请求路线可画。
- 本例同时有图像和音频输入，并要求输出声音，所以主图和下方列出的 11 条 stage 连接都会用到。
- 实线框是 stage，虚线框是第 2 步的六个进程。`talker_ar` 共用进程里装着 `talker_ar` 和 `code2wav` 两个 stage。
- 请求路线每一相形成一条箭头，计数从 0 增至主图的 8 次交接。下方再列进入 `talker_ar` 的 3 次输入交接，分别来自 `preprocessing`、`image_encoder` 和 `audio_encoder`。这里的形成顺序只用于讲图，不是运行顺序。
- 10 次灰色交接跨进程：主图 7 次，加上下方 3 次。橙色的 `talker_ar → code2wav` 留在它们的共用进程里。
- 箭头表示数据依赖，不承诺严格先后。一条箭头可以同时代表完成后的数据和生成中逐片送出的数据；本步不数消息条数。

### 代入图上的数

| 交接 | 次数 |
|---|---:|
| 主图 | 8 |
| 下方另列的输入交接 | 3 |
| 合计 | 11 |
| 跨进程：主图 7 次 + 下方 3 次 | 10 |
| `talker_ar` 进程内：`talker_ar → code2wav` | 1 |

$$8 + 3 = 11\ \text{次交接}$$

$$10 + 1 = 11\ \text{次交接}$$

进程仍是六个，stage 仍是七个。这次进程内交接不会抹掉独立的 `code2wav` stage。

### 请求怎样选择这些路线

`preprocessing` 可以把输入交给两个 encoder、`thinker` 和 `talker_ar`。每个实际启用的 encoder 都可以把结果交给 `thinker` 和 `talker_ar`。`thinker` 把完成数据交给 `decode`；需要声音时，它生成中的文本流也交给 `talker_ar`。随后 `talker_ar` 把数据交给 `code2wav`。

图里的例子用上所有分支。没有图像、没有音频输入或不要求音频输出的请求，会省掉对应分支。这里没有 `decode → talker_ar` 这条边。`decode` 输出文本，`code2wav` 输出声音；coordinator 等两边完成后合并结果，本图没有画 coordinator。

### 边界与出处

本步只读静态配置和请求构造代码，没有运行模型，也不把箭头当成全局执行顺序。以下来源位于 <code>sglang-omni origin/main@<wbr>5b00b296<wbr>8cfa19cb<wbr>d04b7305<wbr>d18f5bb8<wbr>cc557de2</code>：

- YAML 选择 colocated speech pipeline：<code>examples/<wbr>configs/<wbr>qwen3_<wbr>omni_<wbr>colocated_<wbr>h100_<wbr>bf16.yaml:3-20</code>；七个 stage 的构造见 <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:268-302</code>，colocated 进程分配见 <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:305-318</code>、<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:499-520</code>。
- preprocessing 的候选去向与按请求裁剪：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:57-87</code>、<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:248-261</code>、<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:556-606</code>。
- encoder 输出去往 `thinker` 和 `talker_ar`：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:90-99</code>、<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:157-164</code>、<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:218-224</code>、<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:207-215</code>、<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:264-275</code>。
- thinker 输出去往 `decode` 和 `talker_ar`：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:167-188</code>、<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:200-204</code>、<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:1162-1204</code>。
- `talker_ar → code2wav`：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:236-253</code>；输出模态选择：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:138-171</code>、<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:229-261</code>。

### 接下来

下一步回到配置文件，看写错字段名为什么会在请求路线开放前阻止启动。

## 第 6 步 · 一行配置生效前的三关

> **一句话：** 配置里的每一行生效前都要过三关：字段名必须存在，值必须无损装得进声明的类型，stage 工厂必须声明这个参数；任何一关不过，启动就带着报错停下。

### 图上是什么

- 左框是和第 1 步同一份文件里的两行改动：`gpu_memory_fraction: 0.78`（写对了）和 `gpu_memory_fractions: 0.78`（名字写错了，多了一个 `s`）。
- 三个关卡就是三关检查。第 1、2 关在读文件时运行；第 3 关在 stage worker 里、stage 启动前运行。
- 写错的名字停在第 1 关。红色面板是启动中止时的报错，里面有建议的相近字段。
- 错名被拒后，写对的 `0.78` 依次经过第 1、2、3 关。随后，蓝色面板把同一个值送入 `thinker` 的工厂调用，写成 `total_gpu_memory_fraction = 0.78`；工厂声明了这个参数，值才被注入。
- 工厂没声明的名字同样会在第 3 关被拒；舞台上只画了通过的情形。

### 三关检查

1. **字段存在（读文件时）。** `stages.<名字>` 下的每个 YAML 条目变成一个 `路径 = 值` 的 patch。路径对着这个 stage 的配置类型编译；`StageConfig` 禁止多余字段，所以 `stages.thinker.gpu_memory_fractions` 报 `ConfigPathError: EngineStageConfig has no field 'gpu_memory_fractions' at 'stages.thinker'`，后面跟着由相近合法字段给出的 `did you mean:` 建议。（`EngineStageConfig` 是 thinker 这个 stage 的配置类型。）标为内部的路径（如 `stages.*.next`）也在这一关失败：面向用户的来源根本不能写它们。
2. **值装得下（读文件时）。** patch 的值按字段声明的类型转换，只许无损：int 字段拒收 float（`tp_size: 32.0` 报 `expects an integer, got a float`），数值字段拒收布尔。`0.78` 符合 `float | None`，原样通过。
3. **工厂接受（stage 启动前）。** 在 stage worker 里，`construct_scheduler` 把这个 stage 的 `factory.*` 设置值（以及合成一个 `server_args_overrides` 映射的 `engine.*` 设置键）叠加到流水线作者的 kwargs 上，逐个名字对照工厂签名：工厂没声明的名字直接报 `ValueError`，不会被悄悄丢掉。`gpu_id`、`total_gpu_memory_fraction` 这类 placement 持有的值只在工厂声明时才注入——`0.78` 正是这样进入调用的——而在 `factory.*` 下写这些名字会更早被拒，就在配置校验时。

### 代入图上的数

`0.78` 就是第 1 步里 `thinker` 的份额（`78 ÷ 100`），本步拿它当旅行的值。stage 数、进程数、交接次数和第 2–5 步相同；本步不给拓扑加任何新东西，只讲每次改动都要过的三关。

### 边界与出处

舞台上的报错文字是缩写：完整信息带配置类名（`EngineStageConfig has no field … at 'stages.thinker'`），`did you mean:` 最多列出三个相近路径。本步只读加载和 worker 代码，没有启动模型。以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- YAML 的 stage 条目变成 patch：`sglang_omni/config/sources.py:380-404`。
- 每个 patch 编译路径、检查可写性、转换值：`sglang_omni/config/patch.py:137-163`；可写性检查：`sglang_omni/config/path.py:359-373`；内部路径：`sglang_omni/config/path.py:78-170`。
- 禁止多余字段、未知字段报错与建议：`sglang_omni/config/schema.py:427`、`sglang_omni/config/path.py:503-578`、`sglang_omni/config/path.py:200-217`、`sglang_omni/config/path.py:888-898`。thinker 按 `EngineStageConfig` 编译：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:428-431</code>、`sglang_omni/config/schema.py:594`。
- 无损转换与被拒的情形：`sglang_omni/config/path.py:375-436`、`sglang_omni/config/path.py:438-452`；`tp_size: 32.0` 的例子：`sglang_omni/config/sources.py:399-403`。
- `factory.*` 与 `engine.*` 的类型化 kwargs：`sglang_omni/config/runtime.py:64-90`；按签名叠加与其拒绝：`sglang_omni/config/runtime.py:103-146`；按签名注入 placement 默认值：`sglang_omni/config/runtime.py:149-212`；worker 调用点：<code>sglang_omni/<wbr>pipeline/<wbr>stage_<wbr>workers.py:1309-1322</code>；`factory.*` 下拒收 placement 持有的名字：`sglang_omni/config/schema.py:1156-1166`。

### 接下来

第 2 章故意改这份文件：先把 `talker_ar` 和 `code2wav` 拆成两个进程，再各复制一份。每一次这样的改动，都要过了同样这三关才能生效。
