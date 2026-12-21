## 第 1 步 · 五个 GPU stage，一份显存预算

> **一句话：** 配置把一块 GPU 声明预算的 94% 分给五个 stage，还有 6% 未分配。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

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

下一步先看模型类怎样给出七 stage 的初始配置，文件再改其中一项。

## 第 2 步 · 模型默认设置，再加一项文件改动

> **一句话：** `config_cls` 选中模型的七 stage 初始配置；解析器应用 thinker 显存补丁后重新构造，保留路线和进程分配。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- **pipeline class** 是模型打包好的初始设置。`config_cls` 写这个包的名字，registry 是程序保存类名的名单。
- 第 0 相从文件读到 `Qwen3OmniSpeechColocatedPipelineConfig`，第 1 相找到这个类，第 2 相构造默认设置：七个 stage、`thinker.next = decode`、`code2wav.process = talker_ar`，thinker 还没有显存比例。`None` 就是尚未设置。
- 第 3 相读到文件的一项设置 `stages.thinker.gpu_memory_fraction: 0.78`。**patch** 是文件写下的一项 `路径 = 新值` 改动。本步只跟踪这一项，不是说文件没有其他补丁。
- 第 4 相把补丁写进默认设置的副本。解析后的卡保留七个 stage 和上述两个字段，thinker 预算从 `None → 0.78`。
- 第 5 相再次构造配置类并检查结果。图上的问题问文件能否新增 stage；第 3 步用另一个公开 Qwen 测试回答。
- 蓝色标出本相正在改变的对象，灰色虚线框表示尚未形成的解析结果。

### 公式与符号

$$R = C(A(D, P))$$

| 符号 | 含义 | 来源 |
|---|---|---|
| $D$ | 类的默认设置转成的数据 | `ConfigResolver.base.model_dump()` |
| $P$ | 排好顺序的文件补丁 | `sources_from_config_file()` |
| $A$ | 把每项补丁写进数据 | `resolver.py` 的 `apply()` |
| $C$ | 再次构造配置类并校验 | `self.config_cls(**data)` |
| $R$ | 交给 runner 的解析后配置 | `ConfigManager.from_file()` |

### 代入图上的数

类的默认设置有七个名字：`preprocessing`、`image_encoder`、`audio_encoder`、`thinker`、`decode`、`talker_ar`、`code2wav`。

| 字段 | 类默认值 | 应用这项补丁后 |
|---|---:|---:|
| `stages.thinker.gpu_memory_fraction` | `None` | `0.78 = 78%` |
| `thinker.next` | `decode` | `decode` |
| `code2wav.process` | `talker_ar` | `talker_ar` |

`0.78` 就是第 1 步的 `78 ÷ 100`。七 stage 来自类的默认设置，不是数 YAML `stages:` 下面有几行。

### 实现边界

**图外的构造输入和其他补丁。** 文件还提供必需的 `model_path` 和其他设置。程序先用必需输入构造默认配置，再让解析器把每项文件补丁各应用一次。本步只跟踪 thinker 比例，不重画其他值或模型加载。第 4 步单独看 `--model-path` 的合并；点式 CLI 参数和其他补丁也不画。

YAML `stages:` 的键必须命中类默认设置里已有的 stage。文件可以改拓扑上的设置，不能通过这个映射添加未知 stage。重新构造会运行模型校验；图上的三个字段解析后就是表中这些值。

### 出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 随附配置的类名、模型路径和 thinker 补丁：<code>examples/<wbr>configs/<wbr>qwen3_<wbr>omni_<wbr>colocated_<wbr>h100_<wbr>bf16.yaml:3-20</code>。
- 必需的 `config_cls`、registry 选择、默认配置构造和补丁收集：<code>sglang_omni/<wbr>config/<wbr>sources.py:407-460</code>、<code>sglang_omni/<wbr>config/<wbr>sources.py:475-515</code>、<code>sglang_omni/<wbr>models/<wbr>registry.py:161-180</code>。
- 已有 stage 检查和叶子补丁：<code>sglang_omni/<wbr>config/<wbr>sources.py:341-404</code>。
- 七 stage 默认设置和共用进程分配：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:268-318</code>、<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:499-521</code>。
- 导出、应用和重建：<code>sglang_omni/<wbr>config/<wbr>resolver.py:54-91</code>、<code>sglang_omni/<wbr>config/<wbr>resolver.py:99-111</code>。读文件的入口在 <code>sglang_omni/<wbr>config/<wbr>manager.py:191-203</code>。

### 接下来

第 3 步用另一个公开 Qwen 测试，说明 `stages:` 不能添加模型类里没有的名字。第 4 步再看 `--model-path` 的合并。

## 第 3 步 · 文件不能新增 stage

> **一句话：** Qwen 配置例在 `stages:` 下写入 `missing_stage`，模型类没有这个名字，所以程序在这一项变成补丁前就报错。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 这是**另一个公开代码测试里的 Qwen 配置例**，不是第 2 步成功读文件的下一个状态。公开代码测试是用代码检查的小例子，本例不运行模型。
- 左卡列出 `Qwen3OmniSpeechColocatedPipelineConfig` 构造的七个 stage。右卡用两行显示完整类名，并列出 `model_path: dummy` 和 `stages.missing_stage.gpu_memory_fraction: 0.05`。`dummy` 是测试路径，本步不会加载这个模型。
- 第 0 相展示名字检查前的两份输入。第 1 相把 `missing_stage` 对照类名单，得到 `0 / 7` 个匹配。蓝框标出正在检查的对象。
- 第 2 相停下并报出 `no stage named 'missing_stage'`。红框标出被拒的输入和报错。`flatten` 是把嵌套的一项拆成 `路径 = 值` 的叶子，`ConfigPatch.create` 是把一个叶子做成补丁对象。两者都不会为这一项执行，所以它贡献 `0` 个补丁。
- 第 3 相保留拒绝结果，再标出不会继续启动。这次文件调用不能新增第八个 stage，也不能生成运行中的请求路线。

### 公式与符号

$$m(n)=\begin{cases}1 & n\in S\\0 & n\notin S\end{cases}$$

| 符号 | 含义 | 来源 |
|---|---|---|
| $S$ | 模型类构造的七个 stage 名字 | `config.stages` |
| $n$ | YAML `stages:` 下的一个键 | `patches_from_stages_mapping()` 的 `stage_name` |
| $m(n)$ | 类名单是否包含这个键 | `stage_name not in known` |

程序要求 $m(n)=1$ 才展开这一项。这里 $n=\text{missing\_stage}$，所以 $m(n)=0$，检查直接报错。

### 代入图上的数

| 数值 | 含义 |
|---|---|
| `7` | `Qwen3OmniSpeechColocatedPipelineConfig` 构造的名字数 |
| `0 / 7` | 与 `missing_stage` 匹配的名字数 |
| `0.05` | 被拒名字下面的 YAML 值；本例中它不会变成补丁 |
| `0` | 被拒这一项贡献的补丁数 |

如果这个显存比例被接受，`0.05 × 100 = 5%`。名字检查先执行，所以本图不说这份 5% 预算已经生效。

### 实现边界

`0` 个补丁只指 `missing_stage` 这一项，不是说任何 YAML 文件都没有其他补丁。这份文件让 `ConfigManager.from_file()` 抛错，所以本次调用不会返回解析配置，也不会继续启动。

第 2 步的 `thinker` 是另一份有效输入，因为它就在同一个类名单里。后续步骤在已有 stage 上检查未知字段、值类型、placement 保留名和工厂参数，本步不重复这些检查。

公开测试断言抛出匹配 `no stage named` 的异常。检查位于 `flatten` 和 `ConfigPatch.create` 之前，这一顺序来自实现。公开测试只经过阅读，没有在本机运行。

### 出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 公开 Qwen fixture、`missing_stage`、`0.05` 和异常断言：<code>tests/<wbr>unit_test/<wbr>qwen3_<wbr>omni/<wbr>test_<wbr>config_<wbr>manager.py:149-164</code>。
- stage 成员检查约定和报错：<code>sglang_omni/<wbr>config/<wbr>sources.py:341-354</code>、<code>sglang_omni/<wbr>config/<wbr>sources.py:367-395</code>。
- 检查先于 `flatten` 和 `ConfigPatch.create`：<code>sglang_omni/<wbr>config/<wbr>sources.py:398-402</code>。
- 构造的默认配置提供已知名字：<code>sglang_omni/<wbr>config/<wbr>sources.py:475-493</code>。

### 接下来

第 4 步用另一个公开测试，展示文件和 `--model-path` 同时给出模型路径时谁生效。

## 第 4 步 · 命令行的模型路径生效

> **一句话：** 文件写 `model_path: dummy`，`--model-path local/checkout` 的层级更高，所以解析后 `model_path` 和派生的 `name` 都变成 `local/checkout`。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 这是 `MossTTSPipelineConfig` 的**另一个公开配置测试**，它是另一个模型的配置类。本例不换掉第 2 步的 Qwen 配置，也不运行模型。文件里没有 `stages:` 项。
- 第 0 相给出两个输入：YAML 文件写 `model_path: dummy`，命令行写 `--model-path local/checkout`。
- 第 1 相把文件值变成第 10 层的 `YAML_FILE` 补丁。第 2 相把这个参数变成第 20 层的 `CLI_FLAG` 补丁。**layer** 是来源的层级，数字大的优先。
- 第 3 相把补丁按先弱后强排成 `10 YAML → 20 CLI`。因为 `20 > 10`，解析器最后应用 CLI 补丁。
- 第 4 相得到 `model_path: dummy → local/checkout`，并把 YAML 补丁标成被覆盖。
- 第 5 相展示公开 `config resolve --show diff` 的输出。它以 YAML 路径为比较起点，列出 `model_path: dummy → local/checkout` 和 `name: dummy → local/checkout`。这里的 `name` 是配置的显示名；没有显式设置时，它由模型路径生成。
- 蓝色标出本相正在改变的对象。

### 公式与符号

$$L_{cli}=20>L_{yaml}=10\quad\Rightarrow\quad P_{yaml}\rightarrow P_{cli}$$

| 符号 | 含义 | 来源 |
|---|---|---|
| $L_{yaml}$ | YAML 文件层级，10 | `Layer.USER_FILE` |
| $L_{cli}$ | 命令行层级，20 | `Layer.CLI` |
| $P_{yaml}$ | 文件给出的 `model_path = dummy` | `sources_from_config_file()` |
| $P_{cli}$ | 参数给出的 `model_path = local/checkout` | `patches_from_model_path_flag()` |
| $\rightarrow$ | 应用顺序，弱的先应用 | `ConfigPatchSet.ordered()` |

公开差异以 YAML 值作为比较起点。这样画是在比较文件到命令行的变化，不表示解析器的初始 `name` 是 `dummy`。

### 代入图上的数

| 字段或补丁 | 层级 | 改动前 | 改动后 |
|---|---:|---|---|
| YAML 的 `model_path` 补丁 | 10 | `dummy` | 被覆盖 |
| CLI 的 `model_path` 补丁 | 20 | `local/checkout` | 生效 |
| 公开差异里的 `model_path` | 无 | `dummy` | `local/checkout` |
| 公开差异里的 `name` | 没有补丁 | `dummy` | `local/checkout` |

两行公开差异都以 YAML 路径为比较起点，以命令行路径为结果。这个 fixture 没有显式设置 `name`，所以显示名跟着模型路径变化。

### 实现边界

**图外推导。** 这个参数也提供构造初始配置所需的路径，所以初始 `name` 已经是 `local/checkout`。只有同时满足三个条件，解析器才清掉 `name`：补丁改了 `model_path`，没有补丁改 `name`，导出的 `name` 仍等于初始 `model_path`。实际的中间顺序是 `name: local/checkout → None → local/checkout`。`dummy → local/checkout` 的名字行属于公开差异；该命令另把比较起点改写成 YAML 路径。

**图外推导。** 公开 `config explain model_path` 测试给这个字段列出 0 条 model-default 来源。这个数属于该字段的来源名单，不属于台上解析后的配置卡。

**本深入讲解不展开。** 本步跟随公开的 `config resolve` 和 `config explain` 测试。点式参数、广播参数、其他文件补丁、合并后的派生和模型加载都不画。`serve` 也把同一个覆盖值交给文件加载和 CLI 合并；本图不声称展示 serve 的每次调用。

公开测试只经过阅读，没有在本机运行。图外的 `local/checkout → None → local/checkout` 清理顺序按固定实现推演；公开断言覆盖差异里的值和 model-default 来源缺席。

### 出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- MOSS fixture、没有 stage 项的文件、参数输入、最终值和来源名单断言：<code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>cli_<wbr>config.py:150-190</code>、<code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>cli_<wbr>config.py:460-509</code>。
- 初始配置构造、YAML 补丁和模型路径参数补丁：<code>sglang_omni/<wbr>config/<wbr>sources.py:177-194</code>、<code>sglang_omni/<wbr>config/<wbr>sources.py:407-460</code>、<code>sglang_omni/<wbr>config/<wbr>sources.py:475-515</code>。
- 层级数值和先弱后强的顺序：<code>sglang_omni/<wbr>config/<wbr>patch.py:51-61</code>、<code>sglang_omni/<wbr>config/<wbr>patch.py:213-228</code>。
- 初始名字派生、应用补丁、清掉旧名字和重建：<code>sglang_omni/<wbr>config/<wbr>schema.py:876-878</code>、<code>sglang_omni/<wbr>config/<wbr>resolver.py:54-81</code>。
- `config resolve` 的合并、model-path 初始来源和单独的差异起点改写：<code>sglang_omni/<wbr>cli/<wbr>config.py:155-180</code>、<code>sglang_omni/<wbr>cli/<wbr>config.py:300-315</code>。

### 接下来

第 5 步用相反的输入顺序合并两个不同层级的补丁，检查结果是否改变。

## 第 5 步 · 输入顺序不改变层级赢家

> **一句话：** 两种输入顺序都把第 10 层的 YAML 补丁排在第 20 层的 CLI 补丁前，所以 `model_path` 都解析为 `/models/flag`。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 这是**另一个公开解析器 fixture**，不是第 4 步的 `MossTTSPipelineConfig` 例子。它使用公开测试里的通用 `pipeline_config`，不运行模型。
- 第 0 相展示排序前的两种合并输入。左图按 `10 YAML /models/file → 20 CLI /models/flag` 合并，右图交换输入。
- 第 1 相给左图排序，第 2 相给右图排序。排序只移动卡片，不改输入序号。两图都按 `10 YAML → 20 CLI` 应用。
- 第 3、4 相给出相同的解析值 `/models/flag`。第 20 层的 CLI 补丁在两图中都最后应用，所以交换输入不会改变赢家。

### 公式与符号

$$L_y=10<L_c=20\quad\Rightarrow\quad O([P_y,P_c])=O([P_c,P_y])=[P_y,P_c]$$

$$R=\operatorname{last}_{model\_path}(O(P))=\texttt{/models/flag}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $P_y$ | YAML 的 `model_path = /models/file`，第 10 层 | `ConfigPatch.create()` |
| $P_c$ | CLI 的 `model_path = /models/flag`，第 20 层 | `patches_from_model_path_flag()` |
| $P$ | 任一种合并输入名单，$[P_y,P_c]$ 或 $[P_c,P_y]$ | 两次 `resolve()` 调用 |
| $O(P)$ | 先弱后强的应用顺序 | `ConfigPatchSet.ordered()` |
| $R$ | 按顺序应用补丁后的最终 `model_path` | `ConfigResolver.resolve()` |
| $L_y,L_c$ | YAML 和 CLI 的层级 | `Layer.USER_FILE`、`Layer.CLI` |

### 代入图上的数

| 合并输入 | 先弱后强的应用顺序 | 解析后的 `model_path` |
|---|---|---|
| `10 YAML /models/file → 20 CLI /models/flag` | `10 YAML → 20 CLI` | `/models/flag` |
| `20 CLI /models/flag → 10 YAML /models/file` | `10 YAML → 20 CLI` | `/models/flag` |

`ConfigPatchSet.merge()` 按输入拼接，`ordered()` 按 `(layer, specificity, path depth, insertion order)` 排序。这两个补丁的层级不同，`20 > 10` 已经决定先后，不需要插入顺序参与决胜。

### 实现边界

插入顺序仍是被接受补丁的最后一个决胜条件，但不能逆转本例的层级顺序。派生名字和模型加载不画。公开测试只经过阅读，没有在本机运行。

### 出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 公开 YAML 补丁、CLI 参数、两种合并顺序和两次 `/models/flag` 断言：<code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>config_<wbr>set.py:312-327</code>。
- 层级数值、merge 和排序：<code>sglang_omni/<wbr>config/<wbr>patch.py:51-60</code>、<code>sglang_omni/<wbr>config/<wbr>patch.py:170-172</code>、<code>sglang_omni/<wbr>config/<wbr>patch.py:213-276</code>。
- 按序解析：<code>sglang_omni/<wbr>config/<wbr>resolver.py:54-65</code>。

### 接下来

第 6 步把两个补丁都放在 CLI 第 20 层，改由 specificity 决定广播补丁先应用、显式点式补丁后应用。

## 第 6 步 · 显式 specificity 胜过广播

> **一句话：** 两个补丁都在 CLI 第 20 层，显式点式补丁的 specificity 是 20，广播补丁是 0，所以广播的 `0.3` 先应用，点式的 `0.6` 胜出，而且不冲突。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 这是独立的公开解析器 fixture，不接着第 5 步的 `model_path` 合并，也不是第 4 步的 `MossTTSPipelineConfig` 例子。它使用公开测试里的通用 `pipeline_config`，不运行模型。
- 第 0 相把两个测试输入拆成补丁字段。输入 A 把 `--mem-fraction-static = 0.3` 对应到完整路径 `stages.thinker.engine.mem_fraction_static`，字段是 `CLI_FLAG`、第 20 层、`BROADCAST = 0`、深度 4。输入 B 在同一路径保留点式输入值 `0.6`，字段是 `CLI_DOTTED`、第 20 层、`EXPLICIT = 20`、深度 4。**specificity** 说明参数是指定一条路径，还是广播到多处：广播到达每个 engine stage，显式点式只指定 thinker。
- 第 1 相定义 `rank = (layer,specificity,depth)` 和 `depth = 路径段数`，再比较 specificity `20 > 0`。两个 rank 不同，所以 `conflicts() = 0`，`require_no_conflicts()` 通过。第 2 相展示 `ordered()` 先应用广播 `0.3`、后应用点式 `0.6`，完整路径最后的胜出值是 `mem_fraction_static = 0.6`。绿色色块标记输入和检查，蓝色色块标记排序结果。

### 公式与符号

$$L=20,\qquad s_{broadcast}=0<s_{dotted}=20\quad\Rightarrow\quad 0.3\rightarrow0.6$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $L$ | 共同的 CLI 来源层级，20 | `Layer.CLI = 20` |
| $s_{broadcast}$ | 广播 specificity，0 | `BROADCAST = 0` |
| $s_{dotted}$ | 显式点式 specificity，20 | `EXPLICIT = 20` |

### 代入图上的数

| 补丁 | 层级 | specificity | 应用顺序 | 结果 |
|---|---:|---:|---|---|
| 广播 `--mem-fraction-static = 0.3` → `stages.thinker.engine.mem_fraction_static` | 20 | 0 | 先 | 被覆盖 |
| 显式点式值 `0.6` → `stages.thinker.engine.mem_fraction_static` | 20 | 20 | 后 | 胜出值 `0.6`，无冲突 |

层级相同后，由 specificity 给这对补丁排序。`ConfigResolver.resolve()` 先调用 `require_no_conflicts()`，再调用 `ordered()`；这对补丁的 rank 不同，所以通过检查。插入顺序不决定结果。

### 实现边界

派生名字和模型加载不画。公开测试只经过阅读，没有在本机运行。

### 出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 显式点式 `0.6` 胜过广播 `0.3`，且不冲突：<code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>config_<wbr>patch.py:47-56</code>。
- specificity 数值、rank 构造、排序和赢家：<code>sglang_omni/<wbr>config/<wbr>patch.py:51-60</code>、<code>sglang_omni/<wbr>config/<wbr>patch.py:82-99</code>、<code>sglang_omni/<wbr>config/<wbr>patch.py:197-199</code>、<code>sglang_omni/<wbr>config/<wbr>patch.py:213-276</code>。
- 先 `require_no_conflicts()` 再按序应用：<code>sglang_omni/<wbr>config/<wbr>resolver.py:54-65</code>。

### 接下来

第 7 步去掉 specificity 差别。两个显式补丁在同一层、同一路径深度下给 `model_path` 写入不同的值。

## 第 7 步 · 同 rank 分歧抛出 `DuplicatePatchError`

> **一句话：** 两个显式 CLI 补丁都在第 20 层，以相同路径深度给 `model_path` 写入不同的值，所以 `require_no_conflicts()` 在任何值应用前报错。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 这是独立的公开解析器 fixture，不接着第 6 步的显存比例补丁对。它使用公开测试里的通用 `pipeline_config`，不运行模型。
- 第 0 相展示点式 CLI 写 `model_path = /models/a`，typed `--model-path` 写 `/models/b`。两者都在第 20 层、都是 explicit，而且写同一路径。
- 第 1 相展示平局：层级、specificity 和路径都相同，值却不同。
- 第 2 相在按序应用前抛出 `DuplicatePatchError`。

### 公式与符号

$$L_a=L_b=20,\quad s_a=s_b=20,\quad d_a=d_b=1,\quad /models/a\ne/models/b\quad\Rightarrow\quad \texttt{DuplicatePatchError}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $L_a,L_b$ | 两个补丁的 CLI 层级，都是 20 | `Layer.CLI = 20` |
| $s_a,s_b$ | 两个补丁的 explicit specificity，都是 20 | `EXPLICIT = 20` |
| $d_a,d_b$ | 两个补丁的 `model_path` 深度，都是 1 | `model_path = 1` |

### 代入图上的数

| 补丁 | 层级 | specificity | 路径深度 | 值 |
|---|---:|---:|---:|---|
| 显式点式 CLI | 20 | 20 | 1 | `/models/a` |
| typed `--model-path` | 20 | 20 | 1 | `/models/b` |

层级、specificity 和路径深度都相同，无法选出赢家，值又不同。`ConfigResolver.resolve()` 先调用 `require_no_conflicts()`，再调用 `ordered()`，所以这次合并在任何值应用前停止。

### 实现边界

插入顺序仍是被接受补丁的最后一个决胜条件，但不能解决这次被拒绝的分歧。派生名字和模型加载不画。公开测试只经过阅读，没有在本机运行。

### 出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 同 rank 的 `/models/a` 与 `/models/b` 冲突及报错：<code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>config_<wbr>patch.py:79-96</code>。
- rank 构造和冲突检查：<code>sglang_omni/<wbr>config/<wbr>patch.py:82-99</code>、<code>sglang_omni/<wbr>config/<wbr>patch.py:197-199</code>、<code>sglang_omni/<wbr>config/<wbr>patch.py:213-276</code>。
- 先 `require_no_conflicts()` 再按序应用：<code>sglang_omni/<wbr>config/<wbr>resolver.py:54-65</code>。

### 接下来

第 8 步保持层级和 specificity 相同，给两个补丁不同的路径深度，让容器先于嵌套键应用。

## 第 8 步 · 路径深度让容器先应用

> **一句话：** 两个环境补丁都是 YAML 第 10 层的 explicit；深度 3 的容器先于深度 4 的嵌套 `env.OMP_NUM_THREADS` 补丁应用。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 这是独立的公开路径深度 fixture，不接着第 7 步的冲突。它使用公开测试里的通用 `pipeline_config`，不运行模型。
- 第 0 相展示嵌套 `env.OMP_NUM_THREADS = 8` 的深度是 4，容器 `env = { EXTRA_FLAG: 1 }` 的深度是 3。两者都是 YAML 第 10 层的 explicit。
- 第 1 相比较 `3 < 4`。层级和 specificity 相同，路径深度小的先应用。
- 第 2 相先应用 `env`，再应用 `env.OMP_NUM_THREADS`。

### 公式与符号

$$L=10,\quad s=20,\quad d_{container}=3<d_{nested}=4\quad\Rightarrow\quad env\rightarrow env.OMP\_NUM\_THREADS$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $L$ | 共同的 YAML 来源层级，10 | `Layer.USER_FILE = 10` |
| $s$ | 共同的 explicit specificity，20 | `EXPLICIT = 20` |
| $d$ | 路径段数 | `stages.preprocessing.env = 3`；`stages.preprocessing.env.OMP_NUM_THREADS = 4` |

### 代入图上的数

| 补丁 | 层级 | specificity | 路径深度 | 应用顺序 |
|---|---:|---:|---:|---|
| 容器 `env = { EXTRA_FLAG: 1 }` | 10 | 20 | 3 | 先 |
| 嵌套 `env.OMP_NUM_THREADS = 8` | 10 | 20 | 4 | 后 |

`ConfigPatchSet.merge()` 按输入拼接。`ordered()` 在相同的层级和 specificity 之后比较路径深度，所以结果是 `env → env.OMP_NUM_THREADS`。

### 实现边界

其他路径深度例子不展开，派生名字和模型加载也不画。公开测试只经过阅读，没有在本机运行。

### 出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 容器 `env` 先于嵌套 `env.OMP_NUM_THREADS` 应用：<code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>config_<wbr>patch.py:58-67</code>。
- explicit 的层级和 specificity 数值、rank 构造、merge 和排序：<code>sglang_omni/<wbr>config/<wbr>patch.py:51-60</code>、<code>sglang_omni/<wbr>config/<wbr>patch.py:82-99</code>、<code>sglang_omni/<wbr>config/<wbr>patch.py:170-172</code>、<code>sglang_omni/<wbr>config/<wbr>patch.py:213-276</code>。

### 接下来

第 9 步回到第 2 步的 Qwen 配置，解释七个 stage 为什么只用六个进程。


## 第 9 步 · 七个 stage，六个进程

> **一句话：** 这份配置把 `talker_ar` 和 `code2wav` 放进同一个进程，所以七个 stage 只启动六个 stage 进程。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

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

下一张图把第 9 步的六个进程按 GPU 和 CPU 分组。第 11 步再检查这些进程何时组成已启动的 runner。

## 第 10 步 · 四个进程用 GPU，两个只用 CPU

> **一句话：** 第 9 步的六个进程按设备分组后，四个使用 GPU 0，两个只用 CPU，合计仍是六个。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 这里的「设备」指 GPU 或 CPU；本步只按这一件事把第 9 步的六个进程分组。
- 每一相把第 9 步的一张进程卡添进它的设备组，组里的计数随卡片增加。蓝框最后有四个进程，都使用第 1 步的同一块 GPU 0；`GPU 0` 是这块卡的编号，不是四块卡。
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

同一份 colocated 配置把 `thinker_gpu` 和 `talker_gpu` 都设为 0。`image_encoder`、`audio_encoder`、`thinker` 和 `code2wav` 使用 `thinker_gpu`，`talker_ar` 使用 `talker_gpu`，所以它们都落到 GPU 0。`preprocessing` 和 `decode` 的构造函数没有 `gpu` 参数。topology 再按第 9 步的进程分组，为每组解析设备。

### 边界与出处

本步仍只读一份 colocated 配置，没有在本机启动模型或测量 CPU、GPU 占用。以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 七个 stage 的设备参数：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:268-302</code>。
- 两个 GPU 参数都设为 0：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:499-521</code>。
- 两个 CPU stage 的构造函数没有 `gpu` 参数：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:57-87</code>、<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:192-199</code>。
- 按进程分组并解析整组 GPU：<code>sglang_omni/<wbr>config/<wbr>topology.py:365-382</code>。

### 接下来

下一步启动这些进程。runner 完成就绪检查后，请求路线才会开放。

## 第 11 步 · 进程就绪后，runner 才标记启动

> **一句话：** runner 启动六个进程，等它们全部就绪，注册 stage，再设 `started = true`；启动时有进程退出，请求路线就不会开放。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- **wave** 是一组一起启动的进程。**ready** 表示一个进程已经启动完毕。
- 左图沿用第 10 步的 `thinker` 进程，演示一次成功启动。`spawn` 启动全部六个进程；`wait_wave_ready` 等六个都报告就绪；`register_stage` 把 stage 地址告诉请求 coordinator；最后 `started = true`，请求路线开放。
- 右图是另一次启动，不是左边成功 runner 的下一个状态。这次 `thinker` 在等待期间退出。`start()` 报错，不再注册，`started` 保持 false，请求路线被阻止。
- 蓝色表示完成的动作，橙色表示仍在进行，红色表示失败，灰色表示尚未走到。两图对照代码顺序，都不是本机模型运行。

### 代入图上的数

六个进程来自第 9 步，设备位置沿用第 10 步。本图构造一个包含这六个进程的启动 wave。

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

**别处展开，本步不展开。** 第 12 步展示已就绪进程组后来退出的情况。第 18 步构造共享权重的两批启动，第 20 步加入 MPS 启动检查，第 24 步核对每批收到的 timeout 参数。本步的例子不用 MPS。第 14 步讲不用 MPS 时的失败清理。

### 边界与出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- wave 启动、就绪等待、stage 注册与 `started = true`：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:792-828</code>。
- 等待期间与每个 wave 后的启动死亡检查：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:809-813</code>、<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:879-916</code>。

### 接下来

第 12 步演示对已就绪进程组的检查。第 14 步回到本步的失败启动，跟着它进入 `cleanup_on_failure()`。第 18 步构造共享权重的两批启动，第 20 步加入 MPS 启动检查，第 28 步再回到成功启动的请求路线。

## 第 12 步 · 已就绪的进程组仍要接受检查

> **一句话：** `gen@r0` 先就绪，随后在 `gen@r1` 仍启动时退出；`wait_wave_ready()` 报错，它的 `finally` 取消剩余等待，这次失败启动不会执行注册。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 本例使用公开测试构造的 `gen@r0` 和 `gen@r1`，设置 `weight_share="off"`，没有报告中的失败。每个测试进程组有一个进程，两组在同一个启动批次里。图上画的是这两个进程和它们的代码名。这是代码 fixture，不是模型启动实录。
- **就绪名单**就是实现里的 `ready_groups`。只有 `wait_ready()` 已返回、runner 又把已完成的等待任务加入名单，这个进程组才在名单里。它是记录，不是存活进程计数。其他组还在启动时，runner 仍检查名单里的组。图上的 `wait_wave_ready()` 就是这项就绪检查。
- `gen@r0.wait_ready()` 先返回。随后 `gen@r1.wait_ready()` 在 runner 把 `gen@r0` 加入名单前，先把它标成已退出。因此第 1 相是已退出和 `0 / 2`，第 2 相才是 `1 / 2`，退出标记已经存在。即使 `gen@r1` 尚未启动完成，runner 下一轮仍会通过 `gen@r0.any_dead()` 发现这次退出。
- 随后 `wait_wave_ready()` 抛出 `RuntimeError`。卡片把它写成启动报错，并显示源码消息里的 `gen@r0 exited`。在 `finally` 中，runner 取消并收回 `gen@r1` 剩下的等待。`finally` 结束后，报错才到达 `start()`；后面的清理和向外重新抛出不在图中。
- 橙色表示进程仍在启动，红色表示已就绪进程组的退出和启动报错，灰色表示不再活动或尚未执行的工作。第二个进程仍是橙色，因为它还在启动；只有它的等待在取消后变灰。取消等待不会终止这个进程。`started` 保持 false，请求路线始终未开放。

### 代入图上的数

就绪名单计数记录的是名单成员，不是仍存活的进程组数量：

$$R=1,\quad G=2,\quad R<G$$

| 符号 | 是什么 | 本图的值 |
|---|---|---|
| $R$ | 已进入 `ready_groups` 的进程组数 | 第 2 相后为 1，`gen@r0` 已被标成退出 |
| $G$ | 这个启动 wave 的进程组数 | 2 |

第 1 相仍是 `0 / 2`，第 2 相才变成 `1 / 2`。runner 加入这个组时，退出标记已经存在，名单随后保留这个组。名单有一组、另一组仍在启动，不等于整批就绪。每一相都没有走到注册，`started = false` 始终不变。

### 检查怎样走到报错

`wait_wave_ready()` 为每个进程组创建一个等待任务。`gen@r0.wait_ready()` 先返回，随后 `gen@r1.wait_ready()` 设置 `gen@r0.dead = true`，再一直等待。runner 处理已完成的 `gen@r0` 任务时，把它加入 `ready_groups`，此时退出标记已经存在。随后检查发现 `gen@r0.any_dead()`，抛出 `Stage process(es) died during startup: gen@r0 exited`。

`finally` 会取消映射里剩下的等待任务，并用 `return_exceptions=True` 收回它们。这个块结束后，异常才会传到 `start()`。只有所有 wave 都完成等待并通过之后的死亡检查，才会注册。这个报错使注册和 `started = true` 都不会走到。

**本步不展开。** 第 13 步画公开测试的另一个报告失败分支，同样设置 `weight_share="off"`。共享权重的变体不画。测试断言最后的 `RuntimeError`；上面的名单状态和剩余等待取消来自实现。子进程终止、通道关闭和 coordinator 清理都不在图中。公开测试只经过阅读，没有在本机运行。

### 边界与出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- wave 启动、注册与 `started = true`：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:792-828</code>。
- 等待任务创建、持续检查 `ready_groups`、源码报错和剩余等待取消：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:879-916</code>。
- `StillStartingGroup` 和公开的就绪后退出测试：<code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:235-255</code>、<code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:258-275</code>。

### 接下来

第 13 步保留这两个进程组，改选报告失败分支，不再让进程退出。第 14 步回到第 11 步另一次 `thinker` 失败启动，清理那个 runner 的资源。第 18 步再构造共享权重的两批启动。

## 第 13 步 · 已就绪的进程组也能报告失败

> **一句话：** `gen@r0` 就绪后报告失败，`any_dead()` 仍是 false；`wait_wave_ready()` 报错，取消另一个等待，不执行注册。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 本图保留第 12 步的两个公开测试进程组和 `weight_share="off"`，表示这些测试进程不共享模型权重。只把 `reported_failure` 改成 `true`。每组有一个测试进程，两组在同一个启动批次里。这是代码 fixture，不是模型启动实录。
- **就绪名单**仍只包含 `wait_ready()` 已返回、runner 又把已完成的等待任务加入名单的进程组。`failure_summary()` 是进程组自己报告的错误摘要。即使另一项退出检查 `any_dead()` 为 false，非空摘要也表示失败。
- `gen@r0.wait_ready()` 先返回。runner 还没把这个组加入名单，`gen@r1.wait_ready()` 就已经写入 `gen@r0 failed`，但没有设置退出标记。因此第 1 相是 `ready ✓` 和 `0 / 2`，第 2 相才是 `1 / 2`，失败也已存在。
- `wait_wave_ready()` 读到失败摘要后报错。它的 `finally` 取消并收回 `gen@r1` 剩下的等待。注册不会执行，`started = false`，请求路线保持关闭。
- 蓝色表示报告过就绪的进程组，橙色表示仍在启动的进程，红色表示报告失败和启动报错。灰色表示已取消的等待，以及注册和 runner 启动面板的不活动状态。本步的红色不表示进程退出。取消第二个等待也不会终止它的进程。

### 代入图上的数

$$R=1,\quad G=2,\quad D=\mathrm{false},\quad F\neq""$$

| 符号 | 是什么 | 本图的值 |
|---|---|---|
| $R$ | 已进入 `ready_groups` 的进程组数 | 第 2 相后为 1 |
| $G$ | 这个启动 wave 的进程组数 | 2 |
| $D$ | 报告失败后 `gen@r0.any_dead()` 的结果 | `false` |
| $F$ | 报告失败后 `gen@r0.failure_summary()` 的结果 | `gen@r0 failed`，不是空字符串 `""` |

第 1 相仍是 `0 / 2`，第 2 相才变成 `1 / 2`。runner 把这个组加入名单时，失败已经存在。图上把 $D=\mathrm{false}$ 写成 `any_dead() = false · 没看到退出`，这不是对真实进程健康状况的测量。

### 失败摘要怎样让启动停止

`StillStartingGroup.wait_ready()` 把已就绪进程组的 `failure` 字段设为 `gen@r0 failed`，保持它的 `dead` 字段为 false，然后继续等待。假进程组的 `failure_summary()` 返回这条新摘要，`any_dead()` 仍返回 false。

runner 先创建两个等待任务，再等待 `asyncio.wait()`。第一个任务完成时，`gen@r1` 已经写入失败。runner 把 `gen@r0` 加入 `ready_groups`，随后先查 `failure_summary()`，再查 `any_dead()`。非空摘要足以抛出 `RuntimeError: Stage process failure during startup: gen@r0 failed`，不需要进程退出标记。

`finally` 取消映射里剩下的等待，并用 `return_exceptions=True` 收回它们。只有所有 wave 都通过等待和之后的退出检查，才会注册。这个报错使注册和 `started = true` 都不会走到。

**本步不展开。** 公开测试断言最后报出匹配 `gen@r0 failed` 的错误；中间的名单状态和等待取消来自实现。测试里的共享权重变体和后续清理都不画。公开测试只经过阅读，没有在本机运行。

### 边界与出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- wave 启动、注册与 `started = true`：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:792-828</code>。
- 先查失败再查退出、源码报错和剩余等待取消：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:879-916</code>。
- `StillStartingGroup`、`reported_failure` 参数和公开测试的预期错误：<code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:235-255</code>、<code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:258-275</code>。

### 接下来

第 14 步回到第 11 步另一次 `thinker` 失败启动，跟着那个 runner 清理资源，不接着这个双进程组 fixture。

## 第 14 步 · 失败启动归还已拿的资源

> **一句话：** 本例中，另外五个子进程都退出，runner 关闭自己的资源后重新抛出原报错，请求路线始终不开放。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 本图接着第 11 步另一次失败启动。六个子进程已经启动，`thinker` 已经退出，所以还要清理五个存活的子进程。
- `cleanup_on_failure()` 是 runner 在启动失败时运行的清理函数。**清理**就是归还 `start()` 已经创建的资源。
- 图中按资源类型分相，每一相只改变一项资源。runner 让五个子进程退出并等待退出完成，关闭控制通道，清空进程名单，取消 completion task，停止 request coordinator，最后关闭运行目录。源码会先处理完一组的子进程和通道，再处理下一组；第 15 步用同样五个子进程展开这种逐组顺序。进程名单就是实现里的 `self.groups`。
- **控制通道**是进程传消息的路。**completion task** 是在后台收集结果的工作。**运行目录**是进程通信共用的文件夹。
- 蓝色表示已经变化的状态，灰色表示尚未变化的状态。第一次变化后才出现蓝色图例，最后一次变化后灰色图例消失。`stop() returned` 和 `close() returned` 只说这个构造例里的调用正常返回，不保证所有失败路径都如此。
- 最后一相才把原来的 `RuntimeError` 交给调用 `start()` 的程序。**重新抛出**是把同一个报错继续传出去，不是换一个新报错。整个过程中 `started` 都是 false，请求路线一直被阻止。

### 代入图上的数

进程数来自第 9 步，`thinker` 退出来自第 11 步：

$$6 - 1 = 5$$

六个已启动子进程减去一个已退出的 `thinker`，留下五个待清理的子进程。

| 资源 | 清理前 | 对应相位后 |
|---|---|---|
| 其他子进程 | 5 个存活 | 0 个存活；每个都已等待退出 |
| 控制通道 | 开着 | 已关闭 |
| 进程名单 | 列出 6 个 | 名单已清空 |
| completion task | 运行中 | 已取消 |
| request coordinator | 运行中 | `stop()` 已返回 |
| 运行目录 | 开着 | `close()` 已返回 |

这些状态变化来自源码，不是耗时或资源用量实测。

### 清理按什么顺序执行

`start()` 捕获 `BaseException`，等待 `finish_despite_cancellation(self.cleanup_on_failure())`，再用裸 `raise` 保留原报错。coordinator 和 completion task 都比子进程更早创建，所以启动只完成一半时也要清理它们。

对每个进程组，清理先让每个存活子进程收到 terminate，再等待每个子进程退出。`join(timeout=5)` 后仍存活的子进程会收到 kill，再用 `join(timeout=2)` 等待。这两个数是源码里的等待上限，不是启动耗时实测。随后关闭这个组的控制通道。所有组处理完后，清空组名单，取消并等待 completion task，停止 coordinator，关闭运行目录。

**图外的失败边界。** 本图构造的是不用 MPS、每次清理调用都正常返回、五个子进程都退出的路径。第二次计时 `join()` 也可能在子进程仍存活时返回；实现之后不检查 `is_alive()`，所以清理调用返回并不能证明没有幸存进程。MPS client 退役和 `close_mps()` 不在不用 MPS 的本步展开，第 22 步用另一次失败启动补上演示。实现会忽略 `coordinator.stop()` 抛出的异常，第 17 步画出这个分支和随后的目录关闭；目录删除遇到 `OSError` 时只记录日志；等待 completion task 时只忽略 `asyncio.CancelledError`。实现还会把 completion task、coordinator 和运行目录的引用设为 `None`；这些赋值没有画出来。本图不声称清理一定完成，也不声称目录一定被删掉。

### 边界与出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- coordinator 和 completion task 先于子进程创建：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:708-751</code>。
- 保存原报错、清理并重新抛出：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:841-862</code>。
- 子进程清理、通道关闭、组名单清空和父进程资源清理：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1120-1155</code>；控制通道的内容：<code>sglang_omni/<wbr>pipeline/<wbr>stage_<wbr>workers.py:609-618</code>。
- completion task 取消与运行目录引用清除：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1025-1043</code>；目录关闭和删除错误：<code>sglang_omni/<wbr>pipeline/<wbr>runtime_<wbr>config.py:50-77</code>。
- 公开测试 `test_cancelling_startup_without_mps_still_reaps_the_children` 独立证明：不用 MPS 的启动被取消后，控制通道会关闭，coordinator 会停止，见 <code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:303-318</code>。它使用另一个 fixture，不是本图的 `thinker` 例子。
- `start()` 失败后，launcher 不会再调用一次 `stop()`：<code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>ipc.py:1525-1549</code>。

### 接下来

第 15 步用同样五个子进程展开源码的逐组顺序。第 16 步再单独展开一个子进程在第一次计时等待后仍存活的分支。第 18 步构造共享权重的两批启动，第 28 步回到第 11 步成功启动的请求路线。

## 第 15 步 · 一组清理完，下一组才开始

> **一句话：** 第 0 组清理完两个子进程和本组通道，第 1 组才开始清理三个子进程；两组都结束后才清理父资源。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 本图沿用第 14 步不用 MPS 的同一次失败启动，仍有五个存活子进程。**2 + 3 分组**是为这张近景构造的：第 0 组有两个子进程，第 1 组有三个。固定实现给出清理顺序，不提供这个精确分组或公开测试 fixture。
- 编号 1–7 标出顺序。`terminate()` 让子进程退出。`join(timeout=5)` 等每个子进程退出，最多等五秒。`close_control_channels()` 关闭本组进程传消息的通道。
- 事件 1–3 依次完成第 0 组的 terminate、join 和通道关闭。随后事件 4–6 才按同样顺序处理第 1 组。第 0 组没完成时，第 1 组一直灰色。
- 本例每个子进程都在第一次 join 后退出，所以不执行 `kill()` 和第二次计时 join。事件 7 随后清空进程名单、取消 completion task、停止 coordinator 并关闭运行目录。这些就是第 14 步的父资源。
- 蓝色表示调用已完成，橙色表示正在调用，灰色表示尚未走到。每相只推进一个编号事件，最后一相所有事件都是蓝色。

### 代入图上的数

$$C_0=2,\qquad C_1=3,\qquad C=C_0+C_1=2+3=5,\qquad T=5\ \text{秒}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $C_0$ | 这张图中第 0 组的子进程数 | 构造分组：2 |
| $C_1$ | 这张图中第 1 组的子进程数 | 构造分组：3 |
| $C$ | 第 14 步留下的存活子进程数 | $C_0+C_1=5$ |
| $T$ | 每个第一次 `join()` 的等待上限 | `mp_runner.py:1133` |

两组的计数相加，就是第 14 步留下的五个子进程。timeout 是等待上限，不是实测耗时。动画每相 1.4 秒只是阅读节奏。

### 为什么下一组要等

`cleanup_on_failure()` 逐个处理进程组。每一轮先让本组存活子进程收到 terminate，再 join 这些子进程，处理仍存活的子进程，最后关闭本组控制通道。通道关闭前，循环不会开始下一组。所有组结束后，runner 才清空组名单，处理 completion task、coordinator 和运行目录。

**本步不展开。** 第 16 步画调用 `kill()` 和 `join(timeout=2)` 的分支，第 17 步画清理异常。第 22 步用另一次失败启动展开 MPS 清理；原报错重新抛出不在本图。这个构造的 2 + 3 分组没有对应的公开测试；各相来自固定实现，不是模型或进程运行实录。

### 边界与出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 逐组循环、子进程清理、第一个 timeout、通道关闭，以及之后的父资源清理：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1120-1155</code>。
- 控制通道的内容：<code>sglang_omni/<wbr>pipeline/<wbr>stage_<wbr>workers.py:609-618</code>。
- 公开的不用 MPS 取消测试支持较大的清理路径，但使用另一个 fixture，不断言这个 2 + 3 顺序：<code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:303-318</code>。测试只经过阅读，没有在本机运行。

### 接下来

第 16 步另起一个单组例子：一个子进程在第一次计时 join 后仍存活。

## 第 16 步 · 第一次等待后，子进程仍存活

> **一句话：** 另一次按源码构造的失败启动中，一个子进程在 `join(timeout=5)` 后仍存活，所以 runner 调用 `kill()`，再等待一次，随后关闭这组控制通道。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 这是新的构造例：一个进程组里有一个存活的子进程。它不是第 14 步五个子进程都退出的那次运行。
- `terminate()` 让子进程退出。`kill()` 强制它停止。`join(timeout=N)` 等子进程退出，最多等 `N` 秒；等待上限本身不证明子进程已经退出。
- 各相依次展示一个调用或检查：`terminate()`、第一次计时 `join()`、存活检查、`kill()`、第二次计时 `join()` 返回后的状态，最后 `close_control_channels()`。
- 红色记录第一次 join 后的检查结果：当时子进程仍存活。橙色表示正在推进的工作：一个调用，或子进程收到信号后的停止过程。蓝色表示调用已返回。灰色表示尚未走到。每个色块旁边都写着它表示的状态。
- 子进程卡片在清理前和第二次 join 后不使用状态颜色。最后的 `exit NOT PROVED` 是有意保留的边界：实现之后不再调用 `is_alive()`，所以第二次 join 返回也不能证明子进程退出。

### 代入图上的数

$$T_1=5\ \text{秒},\qquad T_2=2\ \text{秒}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $T_1$ | 第一次 `join()` 的等待上限 | `mp_runner.py:1133` |
| $T_2$ | `kill()` 后第二次 `join()` 的等待上限 | `mp_runner.py:1136` |
| $C$ | 这个构造组里的存活子进程数 | $C=1$ |

这些数字是源码里的等待上限和构造的一个子进程，不是实测耗时。动画每相 1.4 秒只是阅读节奏。

### 为什么第一次计时 join 后会调用 `kill()`

对每组，`cleanup_on_failure()` 先对每个存活子进程调用 `terminate()`，再用 `join(timeout=5)` 等待每个子进程。如果 `is_alive()` 仍为 true，实现就调用 `kill()` 和 `join(timeout=2)`，随后关闭这组控制通道。第二次 join 之后不会再调用 `is_alive()`。

**本步不展开。** 第 14 步已经讲进程名单、completion task、coordinator、运行目录和原报错重新抛出。第 22 步用另一次失败启动展开 MPS client 退役；其他组不在这张图上。没有找到专测这个升级分支的公开单测；各相来自固定版本的实现，不是一次进程运行实录。

### 边界与出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 存活子进程的 terminate、第一次计时 join、存活检查、`kill()`、第二次计时 join 和通道关闭：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1120-1139</code>。
- 失败启动清理后重新抛出原报错：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:841-862</code>。第 14 步展示后面的父进程级顺序。

### 接下来

第 17 步跟随另一次失败启动，看清理时 `coordinator.stop()` 也报错会怎样。

## 第 17 步 · 清理忽略自己的报错

> **一句话：** `coordinator.stop()` 抛出第二个报错，runner 忽略它，在本例中继续关闭运行目录，最后把原启动报错交给调用方。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 这是另一次按源码构造的失败启动，不是第 14 步每个清理调用都返回的那次运行。原启动报错用构造的短标签 `thinker exited`。completion task 在本步开始前已经取消。
- **清理报错**是归还资源时出现的第二个报错。这里 `coordinator.stop()` 抛出构造的消息 `coordinator.stop() failed`，它不是导致启动失败的报错。
- 各相先显示 `coordinator.stop()` 正在调用，再显示它报错。runner 忽略这个异常，清空自己保存的 coordinator 联系方式；这不证明 coordinator 已停止。随后继续处理运行目录，本例中它的 `close()` 正常返回。
- 只有最后一相才把报错交给调用 `start()` 的程序。它收到原来的 `thinker exited`，不是清理报错。`started` 一直是 false，请求路线一直被阻止。
- 橙色表示停止调用正在进行，红色表示调用失败，蓝色表示这一步处理已完成，灰色表示尚未走到。第 2 相前，第二格写 `not raised yet`；清理报错出现后，两个报错名称才一起留在各自的角色旁边。

### 代入图上的数

这次运行有两个报错，一个交给调用方，一个被忽略：

$$E=2,\qquad D=1,\qquad S=E-D=1$$

| 符号 | 是什么 | 图上的值 |
|---|---|---|
| $E$ | 这个构造例里出现的报错数 | 2：原启动报错和清理报错 |
| $D$ | 交给调用方的报错数 | 1：`thinker exited` |
| $S$ | runner 忽略的清理报错数 | 1：`coordinator.stop() failed` |

两个报错各有不同的作用。清理报错不会替换原报错，交给调用方的报错始终只有一个。

### 原报错怎样熬过清理

`cleanup_on_failure()` 在本步之前已经取消并等待 completion task。随后它在 `try / except Exception` 里调用 `await self._coordinator.stop()`。空的 `except` 函数体忽略这个清理异常。这里的 **coordinator 引用**就是 runner 保存的 coordinator 联系方式。接下来的语句把这份引用清成 `None`，再调用 `self.close_runtime_dir()`。清空引用不证明 coordinator 已停止。

`start()` 早已把启动失败保存为 `startup_error`。等 `finish_despite_cancellation(self.cleanup_on_failure())` 完成后，裸 `raise` 重新抛出保存的原启动报错。因此调用方不会收到后来的 `coordinator.stop()` 异常。

**本步不展开。** 原报错和清理报错都是构造标签，不是进程运行实录或公开测试里的精确 fixture。本例让目录关闭正常返回；`IpcRuntimeDir.close()` 在删除失败时另会记录 `OSError` 日志。completion task 出现 `asyncio.CancelledError` 以外的错误和其他引用赋值都不画。第 22 步用另一次失败启动展开 MPS 清理。

### 边界与出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 保存原报错、清理并用裸 `raise` 重新抛出：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:841-862</code>。
- completion task 取消和引用清空：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1025-1043</code>。
- 忽略 `coordinator.stop()` 异常、清空保存的 coordinator 引用以及随后调用运行目录关闭：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1120-1155</code>。
- 运行目录关闭和单独的 `OSError` 日志边界：<code>sglang_omni/<wbr>pipeline/<wbr>runtime_<wbr>config.py:50-77</code>。

没有找到或运行专测这个清理报错分支的公开测试。

### 接下来

第 18 步离开这次失败启动，构造一次成功的共享权重两批启动。

## 第 18 步 · 两批都就绪，才注册 stage

> **一句话：** 这个共享权重的构造启动里，第一个进程这批先就绪，第二个进程再启动；两批都就绪后，runner 才注册 stage。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- **共享权重**指多个进程使用同一份模型权重。第一个进程负责加载权重，第二个进程使用第一个进程的权重。本例在同一块 GPU 上各有一个，标题也标出了这块 GPU。
- **wave** 和第 11 步一样，指一起启动的一组进程。第 1 批只有第一个进程。它的卡片从 `spawn → wait_wave_ready` 变成 `ready ✓`，计数变成 `waves ready = 1 / 2`。
- 第 1 批就绪前，第 2 批不会启动。随后第二个进程走过同样的状态，计数变成 `2 / 2`。
- 两批启动期间，`register_stage` 都没有走到。两批都就绪后，coordinator 记下所有 stage 地址。最后 `started = true`，请求路线开放。
- 蓝色表示完成的批次或动作，橙色表示正在启动的批次，灰色表示尚未走到。卡片展示构造例的代码顺序，不是本机模型运行。

### 代入图上的数

计划里的第一批有一个进程，第二批也有一个进程：

$$W=P_1+P_2=1+1=2\ \text{个进程}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $P_1$ | 第 1 批的进程数 | 构造的第一个进程 |
| $P_2$ | 第 2 批的进程数 | 构造的第二个进程 |
| $W$ | 启动进程总数 | $P_1+P_2$ |

就绪批次计数从 `0 / 2` 变成 `1 / 2`，再变成 `2 / 2`。这些数字只描述这个最小例子，不表示每种共享权重部署都只有两个进程，也不表示每批必定只有一个进程。

### `spawn_waves()` 怎样保证顺序

关闭共享权重时，`spawn_waves()` 返回包含所有 group 的一批。开启后，它把 group 分成 `leaders_and_rest` 和 `followers`。实现把第一个加载权重的进程叫作 **leader**，把后续进程叫作 **follower**。`start()` 先等待第一批完成 `spawn` 和 `wait_wave_ready`，再启动第二批。这样 follower 不会抢在 leader 发布权重句柄前拿到启动锁。

所有批次结束后，runner 会在配置了 MPS 时先做验证，再注册每个 stage 地址，最后设 `started = true`。本例不用 MPS，所以图中没有 MPS 卡。其他非 follower group 也会进入 leader 所在的第一批；这个最小例子没有其他 group。

**本步不展开。** 权重句柄的发布和接入见第 7 章第 4 步。第 20 步在另一次构造启动中加入 MPS 验证，第 24 步讲每批收到的启动 timeout 参数。失败清理和反序关闭留在图外。第 14 步讲的是另一条失败清理路径。

### 边界与出处

这是按源码构造的双进程例子，不是 MOSS 或 Qwen 的启动实录。以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 每批的启动和就绪等待，之后的注册与 `started = true`：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:792-828</code>。
- follower 的分类、`leaders_and_rest` 与 `followers` 的划分，以及 follower 启动锁的原因：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:871-877</code>、<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:918-933</code>。
- 最低 replica 编号成为 leader，后续 replica 成为 follower：<code>sglang_omni/<wbr>pipeline/<wbr>weight_<wbr>share.py:112-133</code>。同卡副本分组和最低编号选择：<code>sglang_omni/<wbr>pipeline/<wbr>weight_<wbr>share.py:182-230</code>。

### 接下来

第 19 步沿用同样的两批布局，但公开测试里的 leader 会在 follower 仍在启动时退出。

## 第 19 步 · 就绪名单进入第 2 批后继续检查

> **一句话：** 开启 `weight_share="on"` 后，`gen@r0` 在第 1 批进入就绪名单；第 2 批在 leader 退出后检查同一条记录，在注册前报错并取消另一个等待。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 本步选择公开「就绪后退出」测试的 `weight_share="on"`、`reported_failure=false` 分支。两个假的进程组是负责加载权重的 leader `gen@r0`，以及使用这份权重的 follower `gen@r1`。每组有一个测试进程，不运行模型。
- 第 18 步已经说明，**共享权重**会把 leader 和 follower 放进不同的 **wave**，也就是一起启动的进程组。第 12 步的**就绪名单**是 runner 保存的 `ready_groups`，不是存活进程计数。
- 第 0 相启动第 1 批，名单是 `0 / 2`，第 2 批尚未启动。第 1 相只把就绪的 leader 加入名单，计数变成 `1 / 2`，第 2 批继续等待。下一批的检查仍能看到同一份名单。
- 第 2 相启动 follower 和它的等待。第 3 相，`gen@r1.wait_ready()` 把 `gen@r0.dead = true`，随后继续等待。leader 的记录仍留在名单里，状态为 `ready ✓ → exited`。一个组已列入名单、另一个组仍在启动，不等于整批就绪。
- 第 4 相，第 2 批的 `wait_wave_ready()` 发现 `gen@r0.any_dead()`，报出启动错误 `gen@r0 exited`。第 5 相执行 `finally`：取消并收回 `gen@r1` 的剩余等待。取消等待不会终止这个仍在启动的进程。
- 蓝色表示 leader 已完成就绪，橙色表示进程仍在启动，红色表示 leader 退出和启动报错。实心灰框表示尚未执行，虚线灰框表示已取消的等待。注册始终未执行，`started = false`，请求路线保持关闭。

### 代入图上的数

$$G=2,\qquad R=1<G,\qquad D_3=\mathrm{true}$$

| 符号 | 是什么 | 图上的值 |
|---|---|---|
| $G$ | 公开 fixture 里的假进程组数 | 2：`gen@r0` 和 `gen@r1` |
| $R$ | 第 1 批后 `ready_groups` 的条目数 | 1：leader 仍留在名单里 |
| $D_3$ | 第 2 批第 3 相的 `gen@r0.any_dead()` | `true` |

计数从 `0 / 2` 变成 `1 / 2`，不会到 `2 / 2`。它记录名单条目，不记录存活进程。leader 退出不会删掉自己的条目，所以第 2 批仍能检查到这次退出。

| 相位 | 名单条目 | leader | follower 的等待 |
|---|---|---|---|
| 0 | `0 / 2` | 启动中 | 尚未启动 |
| 1 | `1 / 2` | 已就绪并入名单 | 尚未启动 |
| 2 | `1 / 2` | 已就绪并入名单 | 等待中 |
| 3 | `1 / 2` | 已退出但仍在名单 | 等待中；leader 已退出 |
| 4 | `1 / 2` | 检查发现退出 | `wait_wave_ready(): ERROR` |
| 5 | `1 / 2` | 保留报错 | 等待取消；进程继续启动 |

### 检查怎样跨过批次边界

`start()` 在遍历 `spawn_waves()` 前创建 `ready_groups`。开启共享权重后，`spawn_waves()` 依次返回 `leaders_and_rest` 和 `followers`。这个 fixture 在两组各有一个进程组，所以 leader 的第 1 批结束后，follower 才会在第 2 批启动。

每次调用 `wait_wave_ready()` 都收到同一份 `ready_groups`。leader 的完成等待在第 1 批加入名单后，第 2 批的循环仍检查这条记录。`StillStartingGroup.wait_ready()` 先把 leader 的 `dead` 字段设好，再一直等待。下一次监督检查发现 `any_dead()`，抛出 `RuntimeError: Stage process(es) died during startup: gen@r0 exited`。

`finally` 取消第 2 批映射里剩下的等待，并用 `return_exceptions=True` 收回。这个块结束后，报错才到达 `start()`。只有所有批次都返回并通过之后的退出检查，才会注册；因此这个报错阻止注册和 `started = true`。

**证据边界与本步不展开。** 公开测试分别参数化两种 `weight_share` 和两种 `reported_failure`。它对本步选择的分支断言最后的 `RuntimeError` 匹配 `gen@r0 exited`。两批分配、中间名单状态和剩余等待取消来自固定实现。公开测试只经过阅读，没有在本机运行。开启共享权重且 `reported_failure=true` 的另一分支和后续清理都不画。第 14–17 步讲另外几条失败清理路径。

### 边界与出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 持续的 `ready_groups`、逐批启动、注册与 `started = true`：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:791-828</code>。
- 等待任务的创建、对之前就绪组的检查、准确的退出报错与剩余等待取消：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:879-916</code>。
- 先 `leaders_and_rest`、后 `followers`：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:918-933</code>。
- `StillStartingGroup`、两组参数与公开测试的预期报错：<code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:235-275</code>。

### 接下来

第 20 步另起一次启用 MPS 的构造启动，不继续这次失败启动。

## 第 20 步 · MPS 检查两个进程后才注册

> **一句话：** MPS 先于两批共享权重启动，每个进程拿到自己的 MPS 联系目录和共享权重角色；构造的 `2 / 2 present` 检查通过后，才注册并设 `started = true`。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 标题是 `runner 代码 + 公开测试 · mps=on`。卡片上方的 `MPS = NVIDIA 的共享 GPU 服务` 解释 MPS，`MPS 检查 = 两个进程都在` 说明这个双进程例子的检查条件。蓝色表示已完成，灰色表示尚未走到。
- 这次单独的构造启动沿用第 18 步的两批布局和第 19 步的 `gen@r0` leader、`gen@r1` follower，但开启 MPS。图上的 `2 / 2 present` 是构造结果，不是公开测试断言的结果。
- **第 0 相：**七张卡都待执行：`1 · 启动 MPS`、`2 · MPS 联系目录 + 角色`、`3 wave 1 · gen@r0 leader`、`4 wave 2 · gen@r1 follower`、`5 · MPS 检查`、`6 register_stage`、`7 started = false · 请求路线关闭`。
- **第 1 相：**第 1 张卡 `1 · 启动 MPS` 显示 `mps.start()` 和 `MPS 就绪 · 先于两批`。MPS 先于两批启动。
- **第 2 相：**第 2 张卡 `2 · MPS 联系目录 + 角色` 显示 `gen@r0: MPS 目录 + leader` 和 `gen@r1: MPS 目录 + follower`。进程通过联系目录联系 MPS 服务。
- **第 3 相：**第 3 张卡显示 `gen@r0 · leader · 1 个进程` 和 `启动 → 就绪 ✓`。第 2 批还没启动。
- **第 4 相：**第 4 张卡显示 `gen@r1 · follower · 1 个进程` 和 `启动 → 就绪 ✓`。两批现在都已就绪。
- **第 5 相：**第 5 张卡 `5 · MPS 检查` 显示 `2 / 2 已接入` 和 `构造的成功结果`。
- **第 6 相：**第 6 张卡显示 `stage 地址` 和 `已记下`。注册在检查完成后执行。
- **第 7 相：**第 7 张卡显示 `started = true` 和 `请求路线开放`。
- 两条脚注分别是 `runner 代码 + 公开测试 · 2 / 2 是举例。` 和 `没有运行模型或 GPU · 下一步：真实的当前快照。`。

### 代入图上的数

这个构造例管理一个 leader 和一个 follower：

$$E=1+1=2,\qquad P=2,\qquad \text{stage result}=P/E=2/2$$

| 符号 | 是什么 | 图上的值 |
|---|---|---|
| $E$ | 这个构造例预期管理的进程数 | 2：`gen@r0` 和 `gen@r1` |
| $P$ | 构造的成功结果里标为已接入的进程数 | 2 |
| $P/E$ | 图上的验证摘要 | `2 / 2 present` |

这些符号只转写图上构造的计数，不定义下面真实 manager 的 token 比对算法。公开测试也不会给出这个 `2 / 2` 结果。

### 启动检查怎样工作

runner 源码的顺序是 `acquire < environment merge < wave 1 < wave 2 < verify < register < started`，所以 MPS 获取先于两批。双进程环境映射来自 `mp_runner.py:773-783`，角色合并在 `mp_runner.py:780-783`，还用到 `weight_share.env_by_process`；其中的角色项由 `weight_share.py:119-146` 创建。

进程通过 MPS 联系目录联系 MPS 服务。`runtime.py:479-489` 构造传给进程的 MPS 环境，也就是一组命名设置，其中 `CUDA_MPS_PIPE_DIRECTORY` 指定这个目录。`runtime.py:334-336` 创建每个进程的 token，`runtime.py:492-500` 执行运行时验证。两批都就绪后，`mp_runner.py:817-826` 把验证放在 `register_stage` 和 `started = true` 之前。如果验证抛错，按源码顺序，注册和 `started = true` 都不会执行。

**公开测试断言了什么。** 公开测试里的测试替身是代码测试使用的小型替代对象。两批公开测试 `test_mps_environment_survives_the_weight_share_merge` 设置 `mps=on`，使用其中一个替身 `FakeMps`。它只断言合并后 `gen@r0` 的 `CUDA_MPS_PIPE_DIRECTORY` 和 leader 角色项，不断言 `gen@r1` 的 `CUDA_MPS_PIPE_DIRECTORY`，也不断言每个进程的环境。图上完整的双进程环境映射来自上面的 runner 和 `weight_share.env_by_process` 源码，不来自这项测试的断言。它的 `FakeMps.verify()` 只记录事件，不会接入真实 client，也不能证明真实的 `2 / 2` 接入。

独立的 `test_mps_hooks_follow_resolved_spawn_lifecycle` 断言 `acquire < spawn < ready < verify`、spawn 时传入的环境、`fake_mps.verified` 和最后的注册映射。它没有显式的 `verify < register` 事件断言；这个顺序来自 `mp_runner.py:817-826`。

**真实 manager 检查什么。** 运行时为每个进程创建一个唯一 token。每份当前（CURRENT）快照列出 client ID。manager 查询每个 client 的 token，形成 `observed_tokens` 集合，从预期 token 中减去它，再把剩余项转换成缺少的进程名字。第 21 步用公开例子和公式画出这条 client ID → 已见 token → 缺少进程的链。不同快照不会累加。

`manager.verify()` 在 `verify_timeout` 到期前反复读取相互独立的当前快照。只有某份当前快照包含全部预期 token，`attachment_verified` 才成功。一份不完整快照不会立即抛错；只有到最后期限仍没有任何一份当前快照包含全部预期 token，manager 才抛出 `MpsError`。公开的 manager 层测试把 `verify_timeout` 缩短为 `0.02`，覆盖这个当前快照失败例；这里不声称存在 runner 层的公开缺 client 测试。

**图外推导。** 随附实现的 `MpsManager` 默认 `verify_timeout=30.0`，公开测试的 `0.02` 只是为测试缩短的最后期限。缺 client 检查由这个轮询期限决定何时抛错，不由一份不完整的快照立即触发。这个 manager timeout 与第 24 步公开测试的逐批启动参数 `start(timeout=37.0)` 不是同一项。这些 timeout 参数都不是实测耗时。

**下一步。** 第 21 步把 client ID 到 token 的查询、当前快照和缺 client 失败画出来。本步仍只画构造的 `2 / 2 present` 成功，不声称展示了这两项机制。公开测试只经过阅读，没有在本机运行。

### 边界与出处

本步结合 runner 源码顺序和公开测试替身，并构造一次验证成功，没有运行真实模型或 GPU。以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- runner 的获取、环境合并、两批启动、验证、注册与 `started = true`：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:761-828</code>。双进程环境映射与角色合并：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:773-783</code>，尤其是第 780–783 行。验证先于注册：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:817-826</code>。
- token 创建：<code>sglang_omni/<wbr>mps/<wbr>runtime.py:334-336</code>。MPS 环境构造：<code>sglang_omni/<wbr>mps/<wbr>runtime.py:479-489</code>。运行时验证：<code>sglang_omni/<wbr>mps/<wbr>runtime.py:492-500</code>。
- `weight_share.env_by_process` 中共享权重角色的创建：<code>sglang_omni/<wbr>pipeline/<wbr>weight_<wbr>share.py:119-146</code>。
- manager 默认 `verify_timeout=30.0`：<code>sglang_omni/<wbr>mps/<wbr>manager.py:115-118</code>。轮询相互独立的当前快照与 `attachment_verified`：<code>sglang_omni/<wbr>mps/<wbr>manager.py:433-478</code>。缺 client 时的 `MpsError`：<code>sglang_omni/<wbr>mps/<wbr>manager.py:469-475</code>。
- 两批环境合并测试、它仅限 `gen@r0` 的断言，以及只记录事件的 `FakeMps.verify()`：<code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:344-387</code>。
- 独立生命周期测试对 acquire／spawn／ready／verify 顺序、spawn 环境、`fake_mps.verified` 和最后注册映射的断言：<code>tests/<wbr>unit_test/<wbr>mps/<wbr>test_<wbr>mps_<wbr>runner_<wbr>wiring.py:362-382</code>。
- manager 层的当前快照缺 client 测试及其 `verify_timeout=0.02`：<code>tests/<wbr>unit_test/<wbr>mps/<wbr>test_<wbr>mps_<wbr>manager.py:140-150,364-381</code>。

### 接下来

第 21 步展开真实 manager 的当前快照和缺 client 失败。

## 第 21 步 · 一份当前快照必须包含全部 token

> **一句话：** 公开 manager 测试先把 client `101` 映射为 `owner-a`，再把 client `202` 映射为 `owner-b`；两份快照不会合并，所以测试期限到时为进程 `a` 抛出 `MpsError`。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- **token** 是运行时给每个进程的名字牌。预期名单把进程 `a` 对应到 `owner-a`，把进程 `b` 对应到 `owner-b`。
- **当前（CURRENT）快照**列出此刻接入的 client，也就是接入的程序。**manager** 先把每个 client ID 映射成 token，再把看到的 token 和预期名单比较。
- **第 0 相：**预期名单已准备好，manager 还没有读取快照。
- **第 1–2 相：**第 1 份快照把 client `101` 映射为 `owner-a`，所以进程 `a` 在名单里，缺进程 `b`。一份不完整快照还不会报错，manager 继续检查。
- **第 3–4 相：**第 2 份快照替换第 1 份，把 client `202` 映射为 `owner-b`。`owner-a` 不在了，现在缺进程 `a`。
- **第 5 相：**比较区显示 `{owner-a} + {owner-b} ≠ 成功`。后续快照仍只有 `owner-b`，两次各缺一个的读取不会拼成一份完整快照。
- **第 6 相：**最后的比较保留 `第 1 份 {owner-a} → 第 2 份 {owner-b}`。`MpsError = 验证失败 · 到期缺进程 a` 只说期限时的缺失，不否认 `a` 曾在第 1 份出现。
- 公开测试直接调用 `manager.verify()`。另一行结果写明**按第 20 步 runner 顺序：`start()` 报错，不执行 `register_stage`**。这个后果来自第 20 步的源码顺序，不是这个单元测试调用了 `start()`。
- 橙色表示当前读取，红色表示最后的验证失败，蓝色表示成功条件。client 到 token 的映射、缺少的进程和最后的报错逐相变化，这就是本步机制。

### 代入图上的数

公开测试预期两对进程和 token：

$$T_{\mathrm{expected}}=\{\texttt{owner-a},\texttt{owner-b}\}$$

$$C_1=\{101\mapsto\texttt{owner-a}\},\qquad C_2=\{202\mapsto\texttt{owner-b}\}$$

$$S_1=\{\texttt{owner-a}\},\qquad S_2=\{\texttt{owner-b}\},\qquad M_1=\{b\},\qquad M_2=\{a\}$$

| 符号 | 是什么 | 图上的值 |
|---|---|---|
| $T_{\mathrm{expected}}$ | 进程 `a` 和 `b` 应有的 token | `{owner-a, owner-b}` |
| $C_k$ | 一份当前快照里的 client ID → token 映射 | `{101 → owner-a}`，随后 `{202 → owner-b}` |
| $S_k$ | 这次映射后看到的预期 token | `{owner-a}`，随后 `{owner-b}` |
| $M_k$ | 仍缺少的预期进程名字 | `{b}`，随后 `{a}` |

只有某份当前快照满足 $S_k=T_{\mathrm{expected}}$，不再缺少进程，验证才成功。两份公开快照都不满足。它们的并集虽然有两个 token，manager 却不会用这个并集判定成功。

### 为什么等到期限才报错

`classify_clients()` 对每个 client 调用 `client_token(client.client_pid)`。只有查到的 token 属于预期集合，它才把 token 加入 `observed_tokens`。`manager.verify()` 从预期 token 中减去看到的 token，再把剩余项转换成缺少的进程名字。公开 fixture 把 client `101` 映射为 `owner-a`，把 client `202` 映射为 `owner-b`；这些数字是 client ID，不是预期 token。

只有一份当前快照包含全部预期 token，manager 才设 `attachment_verified = true`。否则继续检查，直到 `verify_timeout`；到期后才抛出 `MpsError`，点名期限时仍缺少的进程。公开测试使用 `verify_timeout=0.02`，在前两次读取后重复使用最后的 `{202 → owner-b}` 快照。

**图外推导。** 随附实现的 `MpsManager` 默认 `verify_timeout=30.0`，公开测试把它缩短为 `0.02`。这些是 timeout 参数，不是实测耗时。这个 manager 期限不同于第 24 步公开测试的逐批启动参数 `start(timeout=37.0)`。同时包含两个 token 的成功快照不属于这个失败测试；第 20 步另把自己的 `2 / 2` 标为构造结果。

### 边界与出处

这是公开的 manager 层缺 client 测试，没有运行模型、GPU、`start()` 或 `register_stage`。以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- client ID 查询和 `observed_tokens` 集合：<code>sglang_omni/<wbr>mps/<wbr>manager.py:784-802</code>。
- 预期 token 与一份当前快照的比较、轮询、`attachment_verified` 和缺 client 的 `MpsError`：<code>sglang_omni/<wbr>mps/<wbr>manager.py:433-478</code>。
- 随附默认值 `verify_timeout=30.0`：<code>sglang_omni/<wbr>mps/<wbr>manager.py:115-118</code>。
- 测试期限 `verify_timeout=0.02`：<code>tests/<wbr>unit_test/<wbr>mps/<wbr>test_<wbr>mps_<wbr>manager.py:140-150</code>。
- 精确的 client `101 → owner-a`、随后 client `202 → owner-b` 两份快照，重复使用最后一份，以及报错点名进程 `a` 的断言：<code>tests/<wbr>unit_test/<wbr>mps/<wbr>test_<wbr>mps_<wbr>manager.py:364-381</code>。

公开测试只经过阅读，没有在本机运行。这里不声称存在 runner 层的公开缺 client 测试。第 20 步提供图上另一条 runner 顺序后果。

### 接下来

第 22 步接着失败启动看 MPS 清理：先退役 client，再终止子进程；其他资源清理完才关闭 MPS，原报错不变。

## 第 22 步 · 失败启动先退役 MPS client，再发退出信号

> **一句话：** 公开失败启动测试记录 `process_start_attempts = {"pipeline"}`，在 `terminate()` 前退役子进程的 MPS client，其他清理后才关闭 MPS；即使关闭失败，原 `CancelledError` 仍是主报错。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 三个公开测试共用同一个单进程基础 fixture：启用 MPS，一个名为 `pipeline` 的存活子进程。成功和关闭失败的运行从 `CancelledError` 开始。另一次运行从 `RuntimeError("ready failed")` 开始，在退役期间取消 `start()`，最后交付的是 `CancelledError`。它们属于不同运行。
- 舞台用白话解释**退役**：在 `terminate()` 前清理子进程的 GPU 状态，代码卡写出 `retire_mps_clients`。**启动尝试**指 runner 试过启动的进程，精确字段是 `process_start_attempts`。
- 七张卡依次显示：记录 `process_start_attempts`；调用 `retire_mps_clients`；调用 `terminate()`；等待子进程并关闭通道；清理 completion task、coordinator 和运行目录；用同一份启动尝试调用 `close_mps`；重新抛出原报错。
- 每一相完成一张卡。蓝色表示已完成，灰色表示尚未走到，下一张卡不会同时变色。退役卡完成后，terminate 才变蓝；父资源清理完成前，MPS 关闭卡一直等待。
- `close_mps` 后，后两相每次只揭示一个结果。成功关闭留下 `0` 份 MPS 租约，舞台写成 `0 份 MPS 资源占用`，并保留原报错。关闭失败时，舞台把 `MpsDirtyStateError` 写在`附带原因`旁边。完整异常是 `MpsDirtyStateError: dirty state persisted`，附为 `__cause__`，原 `CancelledError` 仍是主报错。
- 脚注说明这些是不同的公开运行，没有运行模型或 GPU。下一步改看退役失败。

### 代入图上的数

启动尝试名单和清理顺序是：

$$A=\{\texttt{pipeline}\}$$

$$\operatorname{retire}(A)\prec\operatorname{terminate}(A)\prec\operatorname{join+channels}\prec\operatorname{parent\ cleanup}\prec\operatorname{close\_mps}(A)$$

| 符号 | 是什么 | 图上的值 |
|---|---|---|
| $A$ | 清理前记录的、已尝试启动的进程 | `{pipeline}` |
| $\prec$ | 左边调用完成后，右边调用才开始 | 退役先于 terminate；MPS 关闭在父资源清理后 |
| $L$ | 成功关闭后留下的 MPS 租约数 | $L=0$ |
| $E$ | 交给调用方的原启动报错 | `CancelledError` |
| $C$ | MPS 关闭失败时附在原报错 `__cause__` 上的异常 | `MpsDirtyStateError: dirty state persisted` |

成功路径得到 $L=0$，并抛出 $E$。dirty close 路径仍抛出同一个 $E$，只是把 $C$ 附为原因，不会用 $C$ 替换 $E$。

### 两个 MPS 动作为什么位于两端

`start()` 捕获原异常后，先记录 `process_start_attempts()`，再进入通用清理。`cleanup_on_failure()` 对每个存活子进程先退役 MPS client，再调用 `terminate()`。退役可以销毁 CUDA 上下文，避免这些上下文让卡住的子进程继续存活。随后 runner 等待子进程、关闭控制通道、清空组名单、取消 completion task、停止 coordinator 并关闭运行目录。

**第 23 步展开的失败边界。** `retire_mps_clients()` 只尽力清理。退役抛错时，它记录日志并返回，`terminate()` 仍会执行。本步公开测试覆盖的是成功退役，所以顺序成立；本图不声称上下文一定销毁成功。

通用清理结束后，`start()` 才调用 `close_mps(process_start_attempts=A)`。如果关闭抛错，`start()` 使用 `raise startup_error from cleanup_error`，所以原启动异常仍是主报错，MPS 关闭异常成为它的原因。第 14–17 步讲不用 MPS 的通用失败清理，第 25 步讲正常的反序关闭，那是另一条路径。

### 边界与出处

本图合并三个使用同一单进程基础 fixture 的公开测试。成功和关闭失败的运行从 `CancelledError` 开始；退役期间取消的运行从 `RuntimeError("ready failed")` 开始，在清理中被取消。它们的结果属于不同运行。以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 捕获原报错、记录启动尝试、通用清理、关闭 MPS，以及 `raise startup_error from cleanup_error`：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:841-869</code>。
- 每个子进程先退役再 `terminate()`，随后等待、关闭通道和清理父资源：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1120-1155</code>。退役和 MPS 关闭：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1157-1197</code>。
- 成功取消启动、`stage terminate < MPS close`、零租约和 `close_process_start_attempts == {"pipeline"}`：<code>tests/<wbr>unit_test/<wbr>mps/<wbr>test_<wbr>mps_<wbr>runner_<wbr>wiring.py:405-425</code>。
- 退役期间再次取消、`MPS retire pipeline < stage terminate`、`coordinator stop < MPS close`、运行目录清理和零租约：<code>tests/<wbr>unit_test/<wbr>mps/<wbr>test_<wbr>mps_<wbr>runner_<wbr>wiring.py:428-458</code>。
- 原 `CancelledError` 仍是主报错，dirty MPS close 异常成为 `__cause__`：<code>tests/<wbr>unit_test/<wbr>mps/<wbr>test_<wbr>mps_<wbr>runner_<wbr>wiring.py:461-481</code>。

公开测试只经过阅读，没有在本机运行。这里没有运行模型、GPU、真实 MPS daemon，也没有测量实际耗时。

### 接下来

第 23 步保留同样的存活子进程，但让退役失败。runner 记录这个失败，仍调用 `terminate()`。

## 第 23 步 · 退役失败后仍发退出信号

> **一句话：** `retire_mps_clients()` 抛出普通异常时，会记录日志并返回，runner 随后仍终止同一个存活子进程。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 这是按源码构造的失败分支，有一个存活的 `pipeline` 子进程。它不是公开测试 fixture，也没有运行模型或测量 GPU。
- **退役**指在发送 OS 信号前，尝试清理子进程的 GPU 状态。**返回**只结束 `retire_mps_clients()` 这个清理函数，不是结束整个 runner。
- 第一张卡调用 `retire_mps_clients`。尝试运行时变橙色，随后构造的 `RuntimeError("retire failed")` 取代等待状态，卡片变红。
- 第二张卡随后变蓝：`logger.error(...)` 记录失败，清理函数返回。第三张卡最后变蓝：同一个子进程仍收到 `terminate()`。
- 每种状态旁边都有同色色块。橙色表示正在尝试，红色表示退役失败，蓝色表示调用已经返回，灰色表示尚未走到。
- 末相保留完整顺序：`退役失败 → 记录并返回 → 调用 terminate`。图中不声称 CUDA 上下文已经销毁。等待子进程、关闭通道、父资源清理和 MPS 关闭都不在这张图上。

### 代入图上的数

启动尝试名单和失败路径的顺序是：

$$A=\{\texttt{pipeline}\}$$

$$F\prec L\prec T$$

| 符号 | 是什么 | 图上的值 |
|---|---|---|
| $A$ | 三张卡共同处理的存活子进程 | `{pipeline}` |
| $F$ | 退役时构造的普通异常 | `RuntimeError("retire failed")` |
| $L$ | 记录错误日志并从 `retire_mps_clients()` 返回 | 在 $F$ 之后 |
| $T$ | 对同一个子进程调用 OS 终止 | 在 $L$ 之后 |
| $\prec$ | 左边事件结束后，右边事件才开始 | $F\prec L\prec T$ |

这个顺序不证明 GPU 清理成功，只证明这个普通退役异常不会跳过 `terminate()`。

### 为什么 terminate 仍会运行

`cleanup_on_failure()` 先等待 `retire_mps_clients(spec.process_name)`，再调用 `p.terminate()`。清理函数里的 `except Exception` 捕获这个构造的 `RuntimeError`，调用 `logger.error(...)` 后返回。等待的清理函数因此正常结束，不再抛出这个错误，调用方继续执行 `p.terminate()`。

本步故意使用普通异常，不声称 `asyncio.CancelledError` 也走这条分支。图中展示的范围就是实现里的 `except Exception`。

### 边界与出处

这个分支来自 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 每个子进程先 `await self.retire_mps_clients(...)`，再 `p.terminate()`：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1120-1155</code>。
- 清理函数里的 `except Exception`、错误日志和返回：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1157-1178</code>。

没有特定的公开测试覆盖这个构造失败。第 22 步的公开测试覆盖成功退役，只经过阅读，没有在本机运行。本步同样没有运行模型、GPU、真实 MPS daemon 或测量实际耗时。

### 接下来

第 24 步回到两批布局，核对每批收到的 timeout 参数。

## 第 24 步 · 每批都拿到完整的 timeout 参数

> **一句话：** 公开测试向 `start()` 传入 `37.0`，leader 和 follower 的 `wait_ready()` 都收到 `37.0`，不是第一批用剩的值。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 这个公开测试沿用第 18 步的两批布局：先启动加载权重的 leader，再启动 follower。**timeout** 是启动中的进程可以多久没有新进展的上限，不是整个启动的实测耗时。
- 顶部卡片给出唯一输入 `runner.start(timeout=37.0)`。第 1 批先从 `spawn: not reached` 变成 `spawn → wait_ready`，它的等待收到 `timeout=37.0`。
- leader 随后就绪，follower 仍显示 `spawn: not reached`。过了这个就绪点，第 2 批才启动，并同样调用 `wait_ready(timeout=37.0)`。
- 测试里的假进程组把收到的参数记入 `ready_timeout`。末相在两个角色旁边各写 `37.0 s`，概括两项公开检查。测试里的原断言是 `leader.ready_timeout == 37.0` 和 `follower.ready_timeout == 37.0`。
- 橙色表示正在启动的一批，蓝色表示已就绪并记录参数的一批，灰色表示尚未走到。等待调用和记录值逐相变化就是本步机制；每相 1.4 秒只是阅读节奏。

### 代入图上的数

用 $T_0$ 表示传给 `start()` 的参数，用 $T_1$、$T_2$ 表示两批各自收到的参数：

$$T_0=37.0\ \text{秒}$$

$$T_1=T_2=T_0=37.0\ \text{秒}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $T_0$ | 传给 `start()` 的 timeout 参数 | 公开测试调用 |
| $T_1$ | leader 记录的 timeout 参数 | `leader.ready_timeout` |
| $T_2$ | follower 记录的 timeout 参数 | `follower.ready_timeout` |

这里比较的是参数，不是把两段实测耗时相加。两个值不能推出一次 74 秒的启动。第一批的等待时间没有进入第二次调用，所以第二批的参数没有扣减。

### 参数怎样到达两批

在 `start()` 里，每一批都调用 `wait_wave_ready(wave, ready_groups, timeout)`，使用同一个局部变量 `timeout`。随后，`wait_wave_ready()` 给这批的每个 group 调用 `group.wait_ready(timeout)`。前一批用了多久，不会进入这两个调用。

真正的 `StageGroup.wait_ready()` 给每个 rank 分开记录进展截止点。新的启动进展会重置这个 rank 的 `last_progress`。超过设定的间隔仍没有进展时，实现抛出无进展 `TimeoutError`；进程退出有另一项检查，会抛出对应的 `RuntimeError`。测试里的 `FakeGroup.wait_ready()` 只记录参数并立即返回。因此，公开测试证明的是参数传递，不是实际经过的时间或模型启动。

**本步不展开。** `37.0` 是这个测试选择的值，不表示随附默认值。第 12–19 步讲了启动失败和注册。第 20 步讲 MPS 启动检查，本步只讲 timeout 参数传递。第 25 步讲反序关闭。

### 边界与出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 同一块 GPU 上两个共享权重的副本 fixture：<code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:42-62</code>。
- `FakeGroup.wait_ready()` 记录 `ready_timeout`，以及公开 `start(timeout=37.0)` 调用和两条精确断言：<code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:152-156,201-214</code>。
- 同一个 `timeout` 参数进入每一批，再进入 `group.wait_ready(timeout)`：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:787-806,879-889</code>。
- 每个 rank 的进展截止点和无进展 timeout：<code>sglang_omni/<wbr>pipeline/<wbr>stage_<wbr>workers.py:479-491,515-576</code>。

公开测试只经过阅读，没有在本机运行。

### 接下来

第 25 步沿用同一对 leader 和 follower，按公开测试演示反序关闭。

## 第 25 步 · 关闭顺序与两批启动相反

> **一句话：** 公开测试先启动 leader，再启动 follower；关闭时先停 follower，再停提供权重的 leader。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 顶部保留第 18 步的启动顺序：`leader gen@r0 → follower gen@r1`。第二行给出关闭顺序：`follower gen@r1 → leader gen@r0`。`shutdown_waves()` 用 `reverse(spawn_waves())` 得到这个顺序。
- follower 使用 leader 的权重，所以先停使用权重的进程，再停权重来源。**coordinator** 指向每个 stage 发送关闭调用的对象。
- follower 卡先记录 `stage_names = ['engine@r1']`，随后出现 `shutdown gen@r1 ✓`。等这组关闭返回后，leader 卡才记录 `['engine@r0']` 和 `shutdown gen@r0 ✓`。
- 底部两个计数分开记录事件：coordinator 调用从 0 增至 2，进程组关闭也从 0 增至 2。末相给出 coordinator 的调用顺序 `['engine@r1'] → ['engine@r0']`。
- 橙色表示正在调用或关闭的一批，蓝色表示进程组关闭已返回，灰色表示尚未走到。每次只推进一个事件。

### 代入图上的数

用 $S$ 表示启动顺序，用 $C$ 表示 coordinator 收到的 stage 名单调用：

$$S=(\text{gen@r0},\text{gen@r1})$$

$$\operatorname{reverse}(S)=(\text{gen@r1},\text{gen@r0})$$

$$C=([\text{engine@r1}],[\text{engine@r0}])$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $S$ | 两批启动，leader 在前 | `spawn_waves()` |
| $\operatorname{reverse}(S)$ | 两批关闭，follower 在前 | `shutdown_waves()` |
| $C$ | 记录下来的两次 `shutdown_stages` 调用 | 公开测试里的假 coordinator |

公开测试还检查 `events.index("shutdown gen@r1") < events.index("shutdown gen@r0")`。这里比较的是事件先后，不是耗时。

### 为什么 follower 先退出

follower 的共享权重依赖 leader 进程。如果 leader 先退出，普通的 follower 关闭可能变成 follower 存活监控触发的 abort。`shutdown_waves()` 把启动批次反过来，避免这个顺序。

分组关闭时，每一批先调用 `coordinator.shutdown_stages(stage_names=...)`，只传入这批的 stage。runner 等这批的 `group.shutdown()` 都返回后，才进入下一批。公开测试用假 coordinator 和假进程组记录这些调用，不启动模型。

**本步不展开。** 图中只到两组关闭返回。第 26 步接着画再次中断后的清理。第 14–17 步讲通用失败清理，第 22 步讲 MPS 失败清理，都是不同的路径。

### 边界与出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- `shutdown_waves()` 反转 `spawn_waves()`，以及 follower 权重对 leader 的依赖：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:918-946</code>。
- 每批先调用 coordinator，再等这批进程组关闭：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1067-1109</code>。
- 公开测试的关闭顺序断言和两次精确 coordinator 调用：<code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:410-421</code>。同一个 fixture 对 `gen@r0`、`gen@r1` 及 `engine@r0`、`engine@r1` 的定义见 <code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:42-62,112-156</code>。

公开测试只经过阅读，没有在本机运行。

### 接下来

第 26 步保留 MPS，问清理途中再次取消 `stop()` 会发生什么。

## 第 26 步 · stop 被取消也会释放 MPS

> **一句话：** 等待关闭时再次中断会取消 `stop()`，但 `finish_despite_cancellation()` 会先让 MPS 和父资源清理完成，再把 `CancelledError` 交给调用方。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 这是公开的**正常停止取消测试**，不是第 22 步的失败启动。**再次中断**指 `stop()` 正在运行时又收到取消。测试开始时 `started = true`，有 1 份 MPS 资源占用。
- `stop()` 先设 `started = false`，再取消 monitor task。**monitor task** 是 runner 在后台检查运行状态的任务。`finish_despite_cancellation()` 表示先让清理完成，再把取消交给调用方。
- 等待 `shutdown_stages` 时，关闭卡变橙。下一相用红色标出 `stop() cancelled`，关闭卡不变灰。随后这张卡完成，说明取消没有跳过各批关闭。
- 之后各卡依次完成 `close_mps()`、`cancel_completion_task()`、`coordinator.stop()`，最后执行 `groups.clear()` 和 `close_runtime_dir()`。蓝色表示已完成，橙色表示等待，红色表示中断，灰色表示尚未走到。
- 最后的结果把 `CancelledError` 交给调用方，并显示 `0 份 MPS 资源占用`。取消在清理完成后交付，不是在清理前交付。

### 代入图上的数

各动作的顺序是：

$$W \prec M \prec T \prec S \prec R \prec X$$

| 符号 | 是什么 | 图上的值 |
|---|---|---|
| $W$ | 完成 `shutdown_stages` 和这批的 `group.shutdown()` | 收到取消后仍完成 |
| $M$ | `close_mps()` | `has_leases = false` |
| $T$ | `cancel_completion_task()` | `completion_task = None` |
| $S$ | `coordinator.stop()` | 在 MPS 关闭后调用 |
| $R$ | `groups.clear()` 和 `close_runtime_dir()` | `groups = []`，目录关闭 |
| $X$ | 把停止时的取消交给调用方 | `CancelledError` |
| $\prec$ | 左边完成后，右边才开始 | 五张清理卡，最后是结果 |

进入 stop 和中断两张卡说明起始状态和取消请求，不是这条链里新增的节点。取消在 $W$ 期间到达，不会另开一条跳过 $M$、$T$、$S$ 或 $R$ 的路线。公开测试检查最后的 `CancelledError`、MPS 关闭事件和 `fake.has_leases == false`；完整的父资源顺序来自固定实现。

### 为什么资源占用变成 0

初始 MPS 资源占用是 $L_0=1$，关闭后变成 $L_1=0$：

$$L_0=1,\qquad L_1=0$$

lease 是一份 MPS 资源占用。图上用白话写成 `0 份 MPS 资源占用`，代码断言是 `not fake.has_leases`。释放这份占用不证明真实模型或 GPU 已停止，因为公开测试使用假对象。

### 实现边界

如果 `started` 已经是 false，`stop()` 会直接返回；第 27 步画出这个再次调用 stop 的判断。正常清理还分别处理 MPS 关闭报错和已有的 fatal error。这些分支不同于第 22 步失败启动的报错串联，本步不展开。

公开测试在假 coordinator 的 `shutdown_stages` 等待时取消 stop task，再放开等待，断言 `CancelledError`、MPS 关闭事件和零租约。测试没有逐项断言父资源变化；上面的变化来自 `teardown()`。测试只经过阅读，没有在本机运行。

### 边界与出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- completion task 和运行目录清理：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1025-1043</code>。
- `started = false`、取消 monitor task 和 `finish_despite_cancellation(self.teardown())`：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1045-1065</code>。
- 各批关闭、MPS 关闭、取消 completion task、停止 coordinator、清空进程组和关闭运行目录：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1067-1116</code>。
- 公开再次中断 fixture、`CancelledError`、MPS 关闭事件和最后的 `not fake.has_leases`：<code>tests/<wbr>unit_test/<wbr>mps/<wbr>test_<wbr>mps_<wbr>runner_<wbr>wiring.py:648-684</code>。

### 接下来

第 27 步在清理完成后再次调用 `stop()`，看它怎样在入口判断处直接返回。

## 第 27 步 · 第二次 stop 在入口直接返回

> **一句话：** 第一次 stop 成功清理后，`started = false`；再次调用 `stop()` 会在第一项判断处返回，不再执行 teardown 或资源关闭。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 这是第 26 步清理成功后的源码构造调用，不是另一个公开测试 fixture。顶部记录显示 `started = false`、0 份 MPS 资源占用、空的进程组名单和已关闭的运行目录。
- **第 0 相：** 第二次 `stop()` 调用到达。调用卡变橙，判断卡和返回卡仍是灰色。
- **第 1 相：** 调用卡变蓝。判断卡变橙，算出 `not started = true`，因为第一次 stop 已经把 `started` 设为 false。
- **第 2 相：** 判断卡和返回卡变蓝。第二次调用立即离开 `stop()`。底部记录这次调用的 teardown 次数为 0、资源关闭次数为 0，清理后的状态不变。
- 橙色表示正在执行，蓝色表示已经返回，灰色表示尚未走到。每张卡都有自己的色块，资源记录始终不变。

### 代入图上的数

$$S=\mathrm{false},\qquad T=0,\qquad C=0$$

| 符号 | 是什么 | 图上的值 |
|---|---|---|
| $S$ | 第一次 stop 后 runner 的 `started` 标记 | `false` |
| $T$ | 第二次 `stop()` 执行的 teardown 次数 | 0 |
| $C$ | 第二次 `stop()` 执行的资源关闭次数 | 0 |

这两个 0 只数第二次调用。第一次 stop 已经完成清理；本例不会抹去或重复那段历史。

### 为什么入口判断会直接返回

`stop()` 的第一行是 `if not self.started: return`。第一次调用先设置 `self.started = false`，再等待 `finish_despite_cancellation(self.teardown())`。teardown 返回后，第二次调用到达同一个判断，此时 `not self.started = true`，所以它在取消 monitor 和再次 teardown 之前返回。

因此图中没有第二次 `shutdown_stages`、`close_mps`、`cancel_completion_task`、`coordinator.stop` 或 `close_runtime_dir`。正常停止时的 MPS 关闭报错和 fatal error 串联不在本例展开。没有专门的公开测试覆盖这个第二次调用的构造例。

### 边界与出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 入口的 `not self.started` 判断、设置 `started = false`、取消 monitor 和第一次调用受保护的 teardown：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1045-1065</code>。
- 本例沿用的第一次 teardown 及其成功结束状态：<code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1067-1116</code>。

固定源码只经过阅读。本例没有运行模型、GPU、真实 MPS daemon，也没有测量墙钟时间。

### 接下来

第 28 步回到第 11 步另一次成功启动，画出 `started = true` 后开放的请求路线。

## 第 28 步 · 11 次交接，只有 1 次留在同进程

> **一句话：** 一个同时输入图像和音频、输出文本和声音的请求有 11 次 stage 交接；它们经过六个进程，只有 `talker_ar → code2wav` 留在同一进程。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 本例就是请求 R。第 18 步展示了另一个构造启动经过两批后达到 `started = true`。本图回到第 11 步另一次成功启动，同一个标记在这里开放 R 的请求路线。
- 本例同时有图像和音频输入，并要求输出声音，所以主图和下方列出的 11 条 stage 连接都会用到。
- 实线框是 stage，虚线框是第 9 步的六个进程。`talker_ar` 共用进程里装着 `talker_ar` 和 `code2wav` 两个 stage。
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

下一步比较 R 的两个独立变化例：R-A 没有图像输入，R-B 没有图像和音频输入。看看哪些交接消失，部署里的 stage 和进程为什么不变。

## 第 29 步 · 请求裁掉用不到的交接

> **一句话：** R-A 没有图像输入，剩 8 次交接；R-B 独立地去掉图像和音频输入，剩 5 次。7 个 stage 和 6 个进程都不变。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 每一相都沿用第 28 步的部署，仍要求输出文本和声音。R-A 去掉图像输入，R-B 去掉图像和音频输入；它们是 R 的独立变化例，不是同一个请求的连续状态。变暗的 encoder 表示这个变化例用不到它；它的 stage 框和虚线进程框仍然保留。手机上，变暗的 encoder 会直接标「本例不用」。
- 第一相重复第 28 步的完整例子：图像和音频都在，主图有 8 次交接，另有 3 次进入 `talker_ar` 的输入交接，共 11 次。
- 第二相为 R-A 去掉图像输入。`preprocessing → image_encoder`、`image_encoder → thinker` 和 `image_encoder → talker_ar` 消失，得到 $11-3=8$。image-encoder 的 stage 和进程没有消失。
- 第三相让 R-B 从 R 的完整 11 次交接重新开始，恢复图像分支，而不是接着 R-A 继续。第四相为 R-B 去掉两种输入分支：3 条图像交接和 3 条音频交接都消失，得到 $11-3-3=5$。
- 末相保留两张独立回顾卡：R-A 是 `11 − 3 = 8`，R-B 是 `11 − 3 − 3 = 5`。直接打开或 reduced-motion 的读者仍能分清两个条件。图中画出全部 5 条幸存箭头，包括 `preprocessing → talker_ar`：`preprocessing → thinker`、`preprocessing → talker_ar`、`thinker → decode`、`thinker → talker_ar` 和 `talker_ar → code2wav`。7 个 stage 和 6 个进程都不变。
- 箭头表示这个请求的数据依赖，不代表严格先后。消失的是请求路线里的边，不是配置里的 stage 或进程。

### 公式

$$E_0=11$$

$$E_1=E_0-I=11-3=8$$

$$E_2=E_0-I-A=11-3-3=5$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $E_0$ | 图像和音频输入都在时的交接数 | 第 28 步的完整请求 |
| $I$ | 没有图像输入时消失的 3 条边 | `preprocessing → image_encoder`、`image_encoder → thinker`、`image_encoder → talker_ar` |
| $E_1$ | 没有图像输入时的交接数 | 第二相可见的 8 条连接 |
| $A$ | 没有音频输入时消失的 3 条边 | `preprocessing → audio_encoder`、`audio_encoder → thinker`、`audio_encoder → talker_ar` |
| $E_2$ | 两种 encoder 输入都没有时的交接数 | 最后两相可见的 5 条连接 |

### 代入图上的数

图像分支有 3 次交接，音频分支也有 3 次，所以最后：

$$11-3-3=5$$

剩下的 5 条边仍产生文本和声音：preprocessing 交给 `thinker` 和 `talker_ar`，`thinker` 交给 `decode` 和 `talker_ar`，`talker_ar` 再交给 `code2wav`。部署计数始终是 7 个 stage 和 6 个进程。

### 请求构造怎样裁剪路线

`resolve_preprocessing_next_stages_speech` 先调用 `encoder_stages_with_model_inputs`，加入 `thinker`，需要声音时再加入 `talker_ar`。图像分支需要 `pixel_values` 或 `pixel_values_videos`，音频分支需要 `input_features`。缺少输入时，对应 encoder 不在启用名单中。第 30 步展示 `_active = false` 的否决作用，第 31 步展示 `_skip = true`。

每个启用的 encoder 在需要声音时由 `resolve_encoder_next_stages` 把结果交给 `thinker` 和 `talker_ar`。两个 encoder 都不启用时，这 6 条与 encoder 有关的交接都消失。本例的 `should_generate_audio_output` 仍为 true，所以 preprocessing 仍交给 `talker_ar`，`thinker` 仍流式交给 `talker_ar`，终点仍是 `decode` 和 `code2wav`。

等待名单解析器会用相关的分支启用规则选择来源结果，第 32 步画出这份单独的名单；本步只数交接。输出模态的选择见第 13 章第 2 步，这里不重复。

### 边界与出处

这是在同一静态部署上构造的一组请求，来自源码推演，不是模型实测，也不表示程序修改了进程名单。以下来源位于 <code>sglang-omni origin/main@<wbr>5b00b296<wbr>8cfa19cb<wbr>d04b7305<wbr>d18f5bb8<wbr>cc557de2</code>：

- 候选扇出和 stage 声明：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:57-99,157-188,218-253</code>。
- preprocessing 按请求选择去向，以及 encoder 的去向：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:207-215,248-275</code>。
- 启用 encoder 的条件和具体图像／音频输入检查：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:556-606</code>。
- 音频输出选择及固定的语音输出分支：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:138-171,229-261,1162-1204</code>。

### 接下来

第 30 步保留 `input_features`，但设置 `audio_encoder._active = false`，把显式标记和第 29 步的输入缺失分开。第 31 步保留这份输入和 `_active = true`，再加入 `_skip = true`。

## 第 30 步 · 输入还在，false 标记仍关掉分支

> **一句话：** `audio_encoder._active = false` 时，即使 `input_features` 还在，音频分支的 3 次交接也会消失，只剩 8 次；7 个 stage 和 6 个进程都不变。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- R-C 是 R 的独立变化例，不沿用第 29 步的 R-A 或 R-B。它从第 28 步完整的图像＋音频＋声音请求开始，只改音频 encoder 的标记。
- `_active = false` 是显式关闭这个 encoder 分支的开关。`input_features` 是保存在张量里的音频数据；张量就是一组按位置排列的数。每一相都保留这份数据。
- 第一相是 `_active = true`，共有 11 次交接。第二相只把标记改成 false。第三相去掉 `preprocessing → audio_encoder`、`audio_encoder → thinker` 和 `audio_encoder → talker_ar`，得到 $11-3=8$。最后一相再次标明 7 个 stage 和 6 个进程都保留。
- 音频 stage 框和虚线进程框不会消失或变暗，只有三条按请求选择的边消失。图上的 `input_features` 标签写明音频数据仍然保留，避免把本例误读成又一次输入缺失。

### 代入图上的数

$$E_1=E_0-A=11-3=8$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $E_0$ | 完整请求的交接数 | 第 28 步：$11$ |
| $A$ | 被 `_active = false` 否决的音频交接 | 上面点名的 3 条边 |
| $E_1$ | 否决后的交接数 | $11-3=8$ |

剩下的 8 条边是 `preprocessing → image_encoder`、`preprocessing → thinker`、`preprocessing → talker_ar`、`image_encoder → thinker`、`image_encoder → talker_ar`、`thinker → decode`、`thinker → talker_ar` 和 `talker_ar → code2wav`。

### 为什么张量还在也不能重开分支

`has_encoder_model_input()` 先拒绝 `_skip`，随后在 `_active is False` 时直接返回 false，之后才会检查 `input_features` 是否存在。因此，显式 false 标记优先于张量。`encoder_stages_with_model_inputs()` 不再包含音频 encoder，preprocessing 失去音频去向，这个 encoder 也不再向 `thinker` 或 `talker_ar` 交接。

公开测试同时给出 `_active: false` 和真实的 `input_features` 张量，并预期音频分支被排除。它证明的是路线排除；$11\to8$ 由本章的交接图推导，不是该测试断言的数字。第 31 步展示 `_skip`，第 32 步展示对应的公开等待名单例。公开测试只经过阅读，没有在本机运行。

### 边界与出处

以下来源位于 <code>sglang-omni origin/main@<wbr>5b00b296<wbr>8cfa19cb<wbr>d04b7305<wbr>d18f5bb8<wbr>cc557de2</code>：

- preprocessing 的去向和 encoder 的去向：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:207-215,248-275</code>。
- 启用 encoder 的过滤，以及先于 `input_features` 的 `_active is False` 检查：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:556-606</code>。
- 同时包含 `_active: false` 和 `input_features` 的公开 fixture：<code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>pipeline.py:963-970</code>；对应的路线断言：<code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>pipeline.py:1002-1012</code>。

### 接下来

第 31 步保留 `_active = true` 和 `input_features`，再设置 `_skip = true`。第 32 步展示这些请求选择怎样改变等待名单。第 33 步另起直接调用执行保存的 `_result`。第 34 步单独看模型持有的 `next` 路径；第 35 步回到三关配置检查。

## 第 31 步 · `_skip` 否决仍在启用的输入

> **一句话：** `audio_encoder._skip = true` 时，即使 `_active = true`、`input_features` 还在，音频分支的 3 次交接也会消失，只剩 8 次；7 个 stage 和 6 个进程都不变。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- R-D 是 R 的另一个独立变化例。它从第 28 步完整的图像＋音频＋声音请求开始，只改 `_skip`。音频数据和显式 `_active = true` 标记始终保留。
- encoder 把声音变成模型能读的数字。`_skip = true` 表示不运行这个 encoder。第一相是 `_skip = false`，共有 11 次交接。第二相只把这个标记改成 true。第三相去掉 `preprocessing → audio_encoder`、`audio_encoder → thinker` 和 `audio_encoder → talker_ar`，得到 $11-3=8$。最后一相再次标明 7 个 stage 和 6 个进程都保留。
- 音频 stage 框和虚线进程框不会消失或变暗，只有三条按请求选择的边消失。图上的 `_active = true` 和 `input_features = 音频数据` 把这个例子与第 29、30 步分开。

### 代入图上的数

$$E_1=E_0-A=11-3=8$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $E_0$ | 完整请求的交接数 | 第 28 步：$11$ |
| $A$ | 被 `_skip = true` 拒绝的音频交接 | 上面点名的 3 条边 |
| $E_1$ | 拒绝后的交接数 | $11-3=8$ |

剩下的 8 条边是 `preprocessing → image_encoder`、`preprocessing → thinker`、`preprocessing → talker_ar`、`image_encoder → thinker`、`image_encoder → talker_ar`、`thinker → decode`、`thinker → talker_ar` 和 `talker_ar → code2wav`。

### 为什么 `_skip` 优先

`has_encoder_model_input()` 先检查 `_skip`，发现它已设置就返回 false，之后才会检查 `_active is False` 和 `input_features` 是否存在。因此，`_skip = true` 优先于 `_active = true` 和仍在的张量。`encoder_stages_with_model_inputs()` 不再包含音频 encoder，preprocessing 失去音频去向，这个 encoder 也不再向 `thinker` 或 `talker_ar` 交接。

公开测试给两个 encoder 都设置 `_skip: true` 和 `_result: {}`，并预期两条分支都被排除。它证明 `_skip` 会排除路线，但没有同时给出本图的 `_active = true` 和 `input_features`。这个组合按源码里的检查顺序构造。$11\to8$ 由本章交接图推导。第 32 步展示等待名单的选择，第 33 步另起直接调用展示 `_result` 的执行过程。公开测试只经过阅读，没有在本机运行。

### 边界与出处

以下来源位于 <code>sglang-omni origin/main@<wbr>5b00b296<wbr>8cfa19cb<wbr>d04b7305<wbr>d18f5bb8<wbr>cc557de2</code>：

- preprocessing 的去向和 encoder 的去向：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:207-215,248-275</code>。
- 启用 encoder 的过滤，以及先于 `_active` 和 `input_features` 的 `_skip` 检查：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:556-606</code>。
- 公开 `_skip` fixture：<code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>pipeline.py:943-951</code>；共用的路线断言：<code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>pipeline.py:1002-1012</code>。

### 接下来

第 32 步用四个公开例展示这些请求选择怎样改变 thinker 的等待名单。第 33 步另起直接 encoder 调用，跟着输入里的 `_result` 看执行过程。第 34 步单独看 `next`：字段虽然存在，用户 YAML 仍不能写。第 35 步回到三关配置检查。

## 第 32 步 · thinker 的等待名单跟着请求变

> **一句话：** 未设 `_active` 时，缺少音频输入会从 thinker 必须等待的来源里去掉 `audio_encoder`；`_active = false` 和 `_skip = true` 也都只留下 `preprocessing`。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- **等待名单**列出 thinker 合并并使用请求前必须收到的来源结果。本步只选择这份名单，不画结果到达或请求开始运行。
- 四个独立公开例依次出现，都不是 R 的状态。每例都有自己的输入，不能把四个相位读成对同一个请求的连续四次修改。
- 第一例只有音频输入、没有图像输入，名单有 `preprocessing` 和 `audio_encoder`，共 2 份必须收到的结果。另起一例不设置 `_active`，去掉音频输入后只剩 `preprocessing`，共 1 份。
- 另起一例保留 `input_features`，但设置 `_active = false`，音频来源仍然离开名单。再另起一例把两个 encoder 都标成 `_skip = true`，名单同样只剩 `preprocessing`。
- 蓝色行是为 thinker 返回的来源名字，名单变短就是本步的机制。它不是已到达结果的计数；两块面板之间的箭头表示由输入选出名单，不是数据交接。末相把四例一起保留，包括基准例的两份来源和每个排除例的输入。

### 公式

用 $p$ 表示 `preprocessing`，$a$ 表示 `audio_encoder`，$W$ 表示选出的等待名单：

$$W_0=\{p,a\},\qquad |W_0|=2$$

$$W_1=W_0\setminus\{a\}=\{p\},\qquad |W_1|=1$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $p$ | 这些例子始终需要的 preprocessing 来源 | 公开解析器返回名单的固定第一项 |
| $a$ | 只在音频分支启用时出现的 audio-encoder 来源 | 请求输入和 `active_encoder_stages()` |
| $W_0$ | 有音频输入、没有排除标记时的等待名单 | 只有音频输入的公开例 |
| $W_1$ | 三种音频排除各自发生后的等待名单 | 缺输入、`_active = false` 和 `_skip = true` 三例 |

### 代入图上的数

- 只有音频输入：$W=\{\texttt{preprocessing},\texttt{audio\_encoder}\}$，所以 $|W|=2$。
- 未设 `_active`，去掉音频输入：$W=\{\texttt{preprocessing}\}$，所以 $|W|=1$。
- 另起一例，`_active = false` 且 `input_features` 保留：$W=\{\texttt{preprocessing}\}$，所以 $|W|=1$。
- 再另起一例，两个 encoder 都是 `_skip = true`：$W=\{\texttt{preprocessing}\}$，所以 $|W|=1$。

三个排除例的名单相同，输入并不相同。图上标明「另起一例」，避免把这些输入混为同一个请求。

### 解析器怎样选择名单

speech 的 thinker 配置提供 `wait_for` 和 `wait_for_fn`。载荷来自 `preprocessing` 时，`resolve_mm_aggregate_wait_sources()` 返回 `["preprocessing", *active_encoder_stages(...)]`。未设 `_active` 时，分支启用规则会拒绝缺失输入；它也会拒绝 `_skip` 和 `_active = false`。公开测试逐个核对这些输入的预期等待名单。从其他来源调用时返回 `None`，这条分支**不在图中展开**。

**实现边界，不在图中展开。** 缺输入的例子没有设置 `_active`，所以判断会继续检查输入。未设 `_skip` 时，显式 `_active = true` 即使没有 `input_features` 也会选中这个分支；那是另一个例子，本图不画。

公开的 `_skip` fixture 还给跳过的 encoder 保存 `_result: {}`。本图不画这个字段，因为这里只选择等待来源。第 33 步另起直接调用执行保存的结果。结果到达和 thinker 开始工作见第 4 章第 1 步，不在本步展开。公开测试只经过阅读，没有在本机运行。

### 边界与出处

以下来源位于 <code>sglang-omni origin/main@<wbr>5b00b296<wbr>8cfa19cb<wbr>d04b7305<wbr>d18f5bb8<wbr>cc557de2</code>：

- speech thinker 声明动态等待名单解析器：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:150-175</code>。
- 载荷来自 preprocessing 时，解析器返回 `preprocessing` 和启用的 encoder：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:264-275</code>。
- 分支启用规则和三种排除：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:556-606</code>。
- 公开输入和逐一断言的等待名单：<code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>pipeline.py:939-1029</code>。结果到达和开始工作另见第 4 章第 1 步。

### 接下来

第 33 步另起直接 encoder 调用，跟着 `_result` 看执行过程。第 34 步离开请求执行，单独看 `next`：字段虽然存在，用户 YAML 仍不能写。第 35 步回到三关配置检查。

## 第 33 步 · 跳过的 encoder 可以提供保存的结果

> **一句话：** 另起一次直接 payload 调用，`_skip: true` 和 `_result: {}` 会变成 `skip_result = {}`。函数不查缓存、不调用模型，把这份保存的结果写进 `encoder_outs` 和 `engine_outputs`。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 本图另起一次 `run_single_encoder_payload()` 直接调用，不是 R 的状态，也不是第 31 步裁剪后请求路线的下一个状态。公开输入给出 `audio_encoder._skip = true` 和 `_result = {}`；直接执行的顺序来自实现，不是那个路线测试断言的内容。
- `_result` 是请求里保存的一份结果。本例的 `{}` 是空字典，里面没有任何条目。空字典仍然是存在的值，不等于 `None`。
- 四块面板每次揭示一个操作。输入先变成 `model_inputs = {}`（模型本来要读的值）和 `skip_result = {}`（这里要用的保存结果）。函数选择 `result = skip_result`，缓存查询和 `model(...)` 都不调用。
- 随后，`encoder_outs`（给 thinker 的 encoder 结果）和 `engine_outputs`（给后续 stage 的结果）都写入 `[audio_encoder] = {}`。最后一行给出模型调用 0 次、结果名单 2 份，并标出 `store_state`：它把更新后的请求状态写回 payload。蓝色表示保存结果的路，灰色表示没有调用的工作。

### 公式和符号

$$r=\{\},\qquad M=\{\},\qquad N_{\mathrm{model}}=0$$

$$E[a]=G[a]=r$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $r$ | 这次直接调用选中的保存结果 | 公开输入里的 `_result = {}` |
| $M$ | 为 encoder 构造的 `model_inputs` | `_skip` 为 true，所以为空 |
| $N_{\mathrm{model}}$ | 本例的模型调用次数 | 0；`skip_result` 分支优先 |
| $a$ | encoder stage 的名字 | `audio_encoder` |
| $E,G$ | pipeline 状态里的 `encoder_outs` 和 `engine_outputs` | 两者都在 $a$ 下收到同一份保存结果 |

### 代入图上的数

- 输入：`_skip = true`、`_result = {}`。
- 请求：`model_inputs = {}`、`skip_result = {}`。
- 分支：`result = {}`，缓存查询不调用，模型调用 $N_{\mathrm{model}}=0$ 次。
- 状态：`encoder_outs[audio_encoder] = {}`、`engine_outputs[audio_encoder] = {}`，两份输出记录各收到一项。

这些数量只描述这次直接调用，不是一个 batch，也不是正常请求路线的计数。

### 为什么保存的结果优先

`build_encoder_request()` 先检查 `_skip`，再构造普通模型输入。遇到这个标记时，它返回空的 `model_inputs`，并把字典形式的 `_result` 复制到 `skip_result`。在这条分支上，结果缺失或不是字典时也会变成 `{}`。

`run_single_encoder_payload()` 随后检查 `request.skip_result is not None`。`{}` 不等于 `None`，所以它把这个对象赋给 `result`。另一条先查缓存、可能调用 `model(**request.model_inputs)` 的分支不会执行。

`apply_encoder_result()` 把选中的字典按 stage 名字写入两份状态映射。`store_state()` 再把更新后的状态序列化回 payload。非空保存结果、缓存命中与未命中、普通模型执行都**不在本图展开**。公开路线测试只经过阅读，没有在本机运行；它证明路线排除，不证明这里的直接执行分支。

### 边界与出处

以下来源位于 <code>sglang-omni origin/main@<wbr>5b00b296<wbr>8cfa19cb<wbr>d04b7305<wbr>d18f5bb8<wbr>cc557de2</code>：

- `EncoderRequestData`，以及 `_skip` 变成 `model_inputs = {}` 和 `skip_result`：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:324-356</code>。
- 把选中的结果写入两份输出记录：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:359-371</code>。
- 直接 payload 执行、`skip_result is not None` 分支、绕过的缓存和模型路径，以及 `store_state`：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>stages.py:246-286</code>。
- 公开的 `_skip` 和 `_result` 输入：<code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>pipeline.py:943-951</code>；只检查路线的断言：<code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>pipeline.py:1002-1012</code>。

### 接下来

第 34 步离开请求执行，单独看 `next`：字段虽然存在，用户 YAML 仍不能写。第 35 步回到三关配置检查。

## 第 34 步 · `next` 由模型持有

> **一句话：** `next` 字段存在，但请求路线由模型代码持有；YAML 即使照抄现有值 `decode` 也会被第一关拒绝，补丁不会生成。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- `next` 是请求接下来要去的 stage。模型的配置类已经声明 `thinker → decode`；**模型持有**表示路线归这段代码管，不归用户 YAML 管。
- 第一相显示现有路线和 YAML 行 `next: decode`。第二相找到字段声明 `str | list[str] | None`：一个 stage 名字、一份名字名单，或者没有路线。第三相以内部字段为由拒绝。第四相标出第二、三关都不会走到，补丁数为 0。
- 第五相只把拼写改成 `nexxt`。这个未知字段同样停在第一关，但报的是 `no field 'nexxt'` 和建议 `stages.thinker.next`，与字段存在但属于内部路径的 `next` 原因不同。
- 最后一相用可写的 `gpu_memory_fraction: 0.78` 作对照。第一、二关通过，生成 1 个补丁。下一步继续看可写的值怎样通过其余检查。

### 代入图上的数

$$P_{\mathrm{internal}}=0$$

$$P_{\mathrm{writable}}=1$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $P_{\mathrm{internal}}$ | `next: decode` 返回的补丁数 | 第一关在类型转换和补丁构造前报错 |
| $P_{\mathrm{writable}}$ | `gpu_memory_fraction: 0.78` 返回的补丁数 | 字段查找、可写检查和原生 float 转换都通过 |

patch 是加载器接受的一项 `路径 = 值` 改动。0 不表示 `decode` 写错了，它已经是模型持有的路线。拒绝表示用户来源不能写这条路径，所以没有补丁返回。

### 为什么字段存在也不能写

`ConfigPath.parse` 接受 `next`，因为 `StageConfig.next` 声明为 `str | list[str] | None`。另一条可见性规则把 `stages.*.next` 标为内部路径。`require_writable()` 在 `compiled.coerce(value)` 前运行，所以第一关在第二关转换值或返回补丁前报错：

> `ConfigPathError: Config path 'stages.thinker.next' is internal and cannot be set directly: stage routing is part of the stage topology and is declared by the model's config class, not set from a user-facing source`

内部路径报错没有 `did you mean:` 后缀。`nexxt` 则在字段查找时失败，报 `EngineStageConfig has no field 'nexxt' at 'stages.thinker'`，随后给出 `did you mean: stages.thinker.next`。

最接近的公开可见性测试写的是另一个内部路径 `stages.thinker.name`，不是 `next`。本图的 `next` 和 `nexxt` 例子按源码构造。可写比例来自随附的 colocated 配置，原生 float 补丁构造有公开对照。公开测试只经过阅读，没有在本机运行，也不声称启动过模型。

### 边界与出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- YAML 条目变成补丁：`sglang_omni/config/sources.py:398-402,543-560`。
- `StageConfig.next` 的声明类型：`sglang_omni/config/schema.py:427-437`；模型持有的 `thinker → decode` 路线：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:167-175</code>。
- 内部路径可见性规则：`sglang_omni/config/path.py:112-117`；可写检查先于类型转换：`sglang_omni/config/patch.py:153-160` 和 `sglang_omni/config/path.py:359-369`；报错不带建议：`sglang_omni/config/path.py:200-218,365-369`。
- 未知字段查找和建议：`sglang_omni/config/path.py:503-578`；thinker 对应 `EngineStageConfig`：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:425-431</code>。
- 使用 `stages.thinker.name` 的公开内部路径测试：<code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>config_<wbr>path.py:99-116</code>。公开未知字段建议对照：<code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>config_<wbr>path.py:75-81</code>。
- 随附的可写比例：`examples/configs/qwen3_omni_colocated_h100_bf16.yaml:12-13`；字段声明：`sglang_omni/config/schema.py:443-448`；原生 float 补丁对照：<code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>config_<wbr>set.py:127-134</code>。

### 接下来

第 35 步回到配置文件，看可写的值怎样通过生效前的三关。

## 第 35 步 · 一行配置生效前的三关

> **一句话：** 构造例 A 的错名应在第一关报错；独立的构造例 B 应让 `0.78` 通过三关并进入工厂。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- A 和 B 是按源码构造的两个独立 fixture，不是同一文件运行里的两行。A 在 `stages.thinker` 下只有多写一个 `s` 的 `gpu_memory_fractions: 0.78`，预期 `ConfigPathError`。B 只有 `gpu_memory_fraction: 0.78`，预期这个值进入工厂。
- 三个关卡就是三关检查。第 1、2 关在读文件时运行；第 3 关在 stage worker 里、stage 启动前运行。
- A 停在第一关。红色面板给出它预期的报错和建议的相近字段，第二、三关不会为 A 运行。
- B 在另一次运行中重复第 34 步的可写对照。它的 `0.78` 依次经过三关，蓝色面板把同一个值送入 `thinker` 的工厂调用，写成 `total_gpu_memory_fraction = 0.78`；工厂声明了这个参数，值才被注入。
- 末相把 A 的预期失败和 B 的预期成功并排保留。A 不会恢复后接着进入 B。显式 factory kwarg 若工厂没有声明，会在第三关被拒。placement 可选默认值只在工厂声明时注入，否则省略。GPU 上的工厂若没有 `gpu_id` 参数则会报错。舞台上只画了 B 的 `total_gpu_memory_fraction` 通过情形。

### 三关检查

1. **字段存在且可写（读文件时）。** `stages.<名字>` 下的每个 YAML 条目变成一个 `路径 = 值` 的 patch。路径对着这个 stage 的配置类型编译；`StageConfig` 禁止多余字段，所以 `stages.thinker.gpu_memory_fractions` 报 `ConfigPathError: EngineStageConfig has no field 'gpu_memory_fractions' at 'stages.thinker'`，后面跟着由相近合法字段给出的 `did you mean:` 建议。（`EngineStageConfig` 是 thinker 这个 stage 的配置类型。）第 34 步已经展示另一种内部路径拒绝：面向用户的来源不能写 `stages.*.next` 这样的路径。
2. **值装得下（读文件时）。** patch 的值按字段声明的类型转换，只许无损：int 字段拒收 float（`tp_size: 32.0` 报 `expects an integer, got a float`），数值字段拒收布尔。`0.78` 符合 `float | None`，原样通过。
3. **工厂接受（stage 启动前）。** 在 stage worker 里，`construct_scheduler` 把这个 stage 的 `factory.*` 设置值（以及合成一个 `server_args_overrides` 映射的 `engine.*` 设置键）叠加到流水线作者的 kwargs 上，逐个名字对照工厂签名：工厂没声明的名字直接报 `ValueError`，不会被悄悄丢掉。placement 持有的值遵循另一条规则。`total_gpu_memory_fraction` 这类可选默认值只在工厂声明时注入，`0.78` 正是这样进入调用，未声明时省略。GPU 上的工厂若没有 `gpu_id` 参数则会报错。在 `factory.*` 下写这些持有名会更早被拒，就在配置校验时。

### 代入图上的数

`0.78` 就是第 1 步里 `thinker` 的份额（`78 ÷ 100`），本步拿它当旅行的值。A 的预期结果是 `ConfigPathError`，B 的预期结果是 `total_gpu_memory_fraction = 0.78`，两个预期互不借用。stage 数、进程数和交接次数与第 9–11 步及第 28 步相同；本步不给拓扑加任何新东西，只讲读文件时的检查和单独的 factory-kwarg 检查。

### 边界与出处

舞台上的报错文字是缩写：完整信息带配置类名（`EngineStageConfig has no field … at 'stages.thinker'`），`did you mean:` 最多列出三个相近路径。这两个 fixture 按源码构造，公开测试没有断言这两组完全相同的输入与结果。本步只读加载和 worker 代码，没有运行公开测试或启动模型。以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- YAML 的 stage 条目变成 patch：`sglang_omni/config/sources.py:380-404`。
- 每个 patch 编译路径、检查可写性、转换值：`sglang_omni/config/patch.py:137-163`；可写性检查：`sglang_omni/config/path.py:359-373`；内部路径：`sglang_omni/config/path.py:78-170`。
- 禁止多余字段、未知字段报错与建议：`sglang_omni/config/schema.py:427`、`sglang_omni/config/path.py:503-578`、`sglang_omni/config/path.py:200-217`、`sglang_omni/config/path.py:888-898`。thinker 按 `EngineStageConfig` 编译：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:428-431</code>、`sglang_omni/config/schema.py:594`。
- 无损转换与被拒的情形：`sglang_omni/config/path.py:375-436`、`sglang_omni/config/path.py:438-452`；`tp_size: 32.0` 的例子：`sglang_omni/config/sources.py:399-403`。
- `factory.*` 与 `engine.*` 的类型化 kwargs：`sglang_omni/config/runtime.py:64-90`；按签名叠加与其拒绝：`sglang_omni/config/runtime.py:103-146`；按签名注入 placement 默认值：`sglang_omni/config/runtime.py:149-212`；worker 调用点：<code>sglang_omni/<wbr>pipeline/<wbr>stage_<wbr>workers.py:1309-1322</code>；`factory.*` 下拒收 placement 持有的名字：`sglang_omni/config/schema.py:1156-1166`。

### 接下来

下一步检验上面点名的 placement 持有规则。`factory.gpu_id: 4` 会通过前两关，随后在配置校验时被拒，worker 不会启动。

## 第 36 步 · `gpu_id` 由 placement 持有

> **一句话：** `factory.gpu_id: 4` 通过前两关，却因 placement 持有这个名字而在配置校验时被拒；删掉该行后，placement 向工厂声明的参数注入 `gpu_id = 0`。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 构造的 stage 写着 `model_path: dummy-model`、`gpu: 0` 和 `process: pipeline`；非 TP stage 必须声明进程，通过分支才能继续。`runtime_factory` 声明了 `gpu_id` 参数。**placement** 是给每个 stage 选 GPU 的程序。`factory.*` 是准备交给这个 stage 工厂的值。
- 首先加入 `factory.gpu_id: 4`，它与 placement 选择的橙色 `gpu: 0` 冲突。橙色标记 placement 的值，蓝色标记通过的文件检查，红色标记拒绝。
- 前两关通过：这个键是类型为 `Any` 的自由路径，整数 4 原样保留。这两项检查不判断名字归谁持有。
- `PipelineConfig` 配置校验随后发现一个保留名 `gpu_id`，抛出 `ValueError: owned by placement`。worker 和工厂函数体都不会走到。
- 下一相只删掉 `factory.gpu_id`。检查卡片改为「配置校验通过 · 0 个保留名」，签名卡片也从「worker 不会走到」改为「配置校验已通过」。
- 左卡明确标出早先分支 `WITH factory.gpu_id · ValueError`，留在图上作对照。最后的右卡是 `WITHOUT factory.gpu_id · VALID`：工厂声明了这个参数，所以 placement 注入 `gpu_id = 0`。注入值只有一个，是 0，不是 4。

### 公式

$$K=\{\texttt{gpu\_id}\}$$

$$K\cap R=\{\texttt{gpu\_id}\}\neq\varnothing\implies E=1$$

$$K_{\mathrm{removed}}=\varnothing$$

$$g=\texttt{stage.gpu}=0$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $K$ | 本例写进 `factory.*` 的名字 | 起初只有 `gpu_id`，删掉后为空 |
| $R$ | 由 placement 持有的工厂参数名 | `gpu_id`、`total_gpu_memory_fraction`、`process_total_gpu_memory_fraction` |
| $E$ | 拒绝分支中的配置校验报错数 | 舞台上的一个 `ValueError` |
| $g$ | 注入工厂声明参数的 GPU 编号 | 通过分支中的 `stage.gpu = 0` |

### 代入图上的数

| 分支 | 校验与 worker | 注入的 `gpu_id` |
|---|---|---:|
| 写着 `factory.gpu_id = 4` | 1 个保留名；worker 不会走到 | 无 |
| 删掉该行 | 0 个保留名；继续 | 0 |

两个分支的工厂签名都声明了 `gpu_id`。因此，这次拒绝不是第三关发现未知参数，而是更早的配置校验发现名字归 placement 持有。

### 为什么这些检查不同

`FactoryArgs` 允许额外键，所以自由路径 `gpu_id` 通过字段检查，原生整数 4 在 `Any` 下原样通过转换。随后，`PipelineConfig.model_post_init()` 把写出的 factory 键与 `PLACEMENT_OWNED_FACTORY_KWARGS` 求交集。只要交集非空，就在 worker 启动前抛出 `ValueError`。

公开拒绝 fixture 没有写 `process`，所以只删掉它的 factory 行，随后还会遇到 `Non-TP stages must declare process` 报错。本构造例在两个分支都补上 `process: pipeline`，删除 factory 行后配置校验才能通过。

随后，`resolve_stage_factory_arg_defaults()` 从 stage 的 placement 推导 `gpu_id`，`resolve_factory_signature_args()` 在签名声明时注入。GPU 上的工厂若没有声明 `gpu_id`，实现会报错，不能把省略当成永远安全。另外两个保留名**不在本图展开**。下一步展示缺少这个签名时的失败和 CPU 对照。

### 边界与出处

拒绝分支沿用公开测试的 `gpu=0` 和 `factory={"gpu_id": 4}` 冲突。本例补上 `process: pipeline`，让同一个构造 stage 在删除 factory 行后也有能通过的正面对照。这个对照按源码推演，不是第二个公开测试，也不是模型启动实录。以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 保留名：`sglang_omni/config/schema.py:85-87`。自由 factory 键：`:250-260`。配置校验和持有关系报错：`:1154-1161`。
- 自由路径，以及 `Any` 下原生值不变：`sglang_omni/config/path.py:375-391,549-558`。
- placement 默认值与按签名注入：`sglang_omni/config/runtime.py:149-171,174-211`；缺少 `gpu_id` 时的失败在 `:196-201`。
- 使用 `gpu=0` 和 `factory={"gpu_id": 4}` 的公开拒绝测试：`tests/unit_test/config/test_config_set.py:429-448`。后续的进程要求：`sglang_omni/config/schema.py:1267-1273`；完整 fixture 声明 `process: pipeline`：`tests/unit_test/pipeline/test_runtime_adapter.py:32-41`。
- fixture 工厂声明 `gpu_id`：`tests/unit_test/fixtures/pipeline_fakes.py:234-243`。

### 接下来

第 37 步使用公开的 GPU／CPU 测试对照：工厂只声明 `model_path`。GPU placement 有 `gpu_id` 却无处交付，CPU 解析则不包含 `gpu_id`。

## 第 37 步 · GPU placement 需要接收 `gpu_id` 的参数

> **一句话：** 只声明 `model_path` 的工厂在 GPU placement 时因 `gpu_id` 无处交付而报错；同一个工厂在 CPU 上只解析出 `model_path`，不包含 `gpu_id` 键。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 公开测试对照共用 `model_path: dummy-model`、`process: pipeline`、`terminal: true`，没有 `factory.*` 或 `engine.*` 条目。fixture 工厂是 `runtime_factory_without_gpu_id`，签名里只有 `model_path`。
- 两个面板只改变 placement。左边 GPU 面板写着 `gpu = 1`，右边 CPU 面板写着 `gpu = None`。placement 在左边提供 `model_path + gpu_id = 1`，右边只提供 `model_path`。
- 两个面板随后检查同一个签名：`model_path only`。GPU 侧的红色行写着「`gpu_id` 无处可去」。下一相显示 `ValueError · no gpu_id parameter` 和 `_invoke() not reached`。
- CPU 侧则完成参数解析：`model_path = dummy-model`，并标明 `gpu_id ABSENT`。这个键不存在，不是值等于 `None`。
- 红色表示 GPU 值无法交付，蓝色表示 CPU 参数解析完成。六相依次显示共用 fixture、两种 placement、提供的值、签名检查、GPU 拒绝和 CPU 解析。

### 公式

$$P=\{\texttt{model\_path}\}$$

$$g=1,\quad \texttt{gpu\_id}\notin P\implies E=1$$

$$g=\mathrm{None}\implies \texttt{gpu\_id}\notin A$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $P$ | fixture 工厂声明的参数 | `runtime_factory_without_gpu_id` 只有 `model_path` |
| $g$ | placement 选择的主 GPU | GPU 分支为 1，CPU 分支为 `None` |
| $E$ | 签名解析报错数 | GPU 分支的一个 `ValueError` |
| $A$ | CPU 分支最终返回的工厂参数 | 包含 `model_path`，不包含 `gpu_id` |

### 代入图上的数

| placement | 与这个签名相关的值 | 结果 |
|---|---|---|
| `gpu = 1` | `model_path` 和 `gpu_id = 1` | `ValueError`；`_invoke()` 不会走到 |
| `gpu = None` | 只有 `model_path` | 参数包含 `model_path`；`gpu_id` 不存在 |

这里只列与这个单参数签名相关的值，不是 resolver 全部默认值的数量。默认值里还有 `max_audio_clip_s`，这个工厂不接受它，图中**没有展开**。

### 为什么 GPU 失败而 CPU 能解析

`resolve_stage_factory_arg_defaults()` 先放入 `model_path`，解析主 GPU 编号，再把它存到 `gpu_id`。`resolve_factory_signature_args()` 在注入默认值前检查工厂签名。GPU 编号非空、签名却没有 `gpu_id` 参数时会抛出 `ValueError`，所以参数解析在 `_invoke()` 调用工厂前停止。

当 `gpu = None` 时，不会执行这个 GPU 专用报错。签名接受 `model_path`，所以返回参数包含 `dummy-model`，不会添加 `gpu_id` 键。本例没有 `replica_devices`，针对那种配置的另一项检查不在图中。

公开测试直接调用 `resolve_stage_factory_args()`，不调用这个工厂、不构造 scheduler，也不启动模型。它不同于第 36 步用户写出的 `factory.gpu_id` 保留名，也不同于第 40 步的未知 `lookahead` 键。

### 边界与出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 共用 fixture 字段：`tests/unit_test/pipeline/test_runtime_adapter.py:32-41`。GPU 拒绝和 CPU 通过断言：`:141-155`。
- 只有一个参数的 fixture 工厂：`tests/unit_test/fixtures/pipeline_fakes.py:268-269`。
- placement 默认值和签名检查：`sglang_omni/config/runtime.py:149-171,174-211`；参数解析和主 GPU 推导：`:229-275`。
- worker 在 `_invoke()` 前解析签名参数：<code>sglang_omni/<wbr>pipeline/<wbr>stage_<wbr>workers.py:1308-1333</code>。

### 接下来

第 38 步跟着一个 `engine.*` 设置进入 `server_args_overrides`，看它怎样并入流水线作者的映射。

## 第 38 步 · 程序和文件共用一包 engine 设置

> **一句话：** 作者提供 `disable_cuda_graph: true`，文件加入 `mem_fraction_static: 0.72`，工厂最后在一个 `server_args_overrides` 映射里收到这两项。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 橙色卡片是流水线作者的 `base_factory_kwargs`。它的 `server_args_overrides` 映射已有 `disable_cuda_graph: true`。橙色标记这个程序项和它的路线。
- 蓝色 YAML 卡片写着 `thinker.engine.mem_fraction_static: 0.72`。前两关接受后，typed-kwargs 卡片把它装进唯一的外层名称 `server_args_overrides`。蓝色标记这个文件项和它的路线。
- `server_args_overrides` 是一个映射，也就是一包按名字存放的 engine 设置，不是每项设置各用一个工厂参数。`base_factory_kwargs` 和 `typed_kwargs` 在 worker 合并前仍是两条独立输入。
- 第三关接受外层工厂参数名。最后的工厂卡片先保留作者项，再加入文件项，得到「保留 1 项 + 加入 1 项 = 2 项」。
- 六相依次显示两个来源、打包、分开交付、保留项、加入项和最终计数。本例没有重名设置。

### 公式

$$A\cap F=\varnothing$$

$$M=A\cup F,\qquad |M|=|A|+|F|=1+1=2$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $A$ | 作者的 `server_args_overrides` 映射里的条目 | 流水线钩子中的 `disable_cuda_graph: true` |
| $F$ | 从这份文件的 `engine.*` 设置打包的条目 | 改过 YAML 中的 `mem_fraction_static: 0.72` |
| $M$ | 工厂最终映射里的条目 | 舞台上的合并卡片 |
| $A\cap F$ | 两个输入映射共有的设置名 | 本构造例中为空 |

### 代入图上的数

| 输入 | 条目数 | 图上可见的值 |
|---|---:|---|
| 作者映射 $A$ | 1 | `disable_cuda_graph: true` |
| 文件映射 $F$ | 1 | `mem_fraction_static: 0.72` |
| 最终映射 $M$ | 2 | 上面两行都在 |

输入没有重名，所以没有条目被替换。最终是 $1+1=2$ 个设置项，不是两个工厂参数：外层工厂参数仍只有一个 `server_args_overrides`。

### 打包和合并怎样发生

`EngineArgs.overrides()` 返回已设置的 engine 条目。`resolve_stage_typed_kwargs()` 把非空结果放进 `typed_kwargs` 的 `server_args_overrides`。父进程把这些 typed kwargs 与流水线作者的 `base_factory_kwargs` 分开保存。

在 worker 里，`apply_typed_stage_kwargs()` 先把外层名称对照工厂签名。如果这个名字下的两个值都是映射，它复制作者映射，再用文件映射执行 `merged.update(value)`。这是按设置名进行的浅合并。重名时会采用文件值；重名、空映射、声明后为 `None` 的字段和不交给 server 的 engine 键**不在本图展开**。

真实的 thinker 工厂声明了 `server_args_overrides`。第三关不会把里面的每个名字对照 SGLang `ServerArgs` 校验，本例也不证明下游 engine 会接受这些值或按它们运行。

### 边界与出处

这是公开测试中的构造转换，不是随书 Qwen YAML 的启动实录，本轮也没有运行端到端测试。以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- `mem_fraction_static` 字段声明和 `EngineArgs.overrides()`：`sglang_omni/config/schema.py:153-170,209-229`。
- 打包为一个 typed kwarg：`sglang_omni/config/runtime.py:64-90`。
- 外层名称的签名检查和浅映射合并：`sglang_omni/config/runtime.py:103-146`，尤其是 `:117-145`。
- 作者钩子，以及公开断言中同时保留的两项：`tests/unit_test/pipeline/test_runtime_adapter.py:44-53,111-121`。
- worker 在 `_invoke()` 前合并：<code>sglang_omni/<wbr>pipeline/<wbr>stage_<wbr>workers.py:1298-1339</code>。
- thinker 工厂接受 `server_args_overrides`：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>stages.py:1230-1242</code>。

### 接下来

第 39 步用 `tp_size: 32.0` 单独看第二关。字段虽然存在，YAML 的 float 类型却让补丁无法生成。

## 第 39 步 · 第二关拒绝整数字段里的 float

> **一句话：** `tp_size: 32.0` 能通过字段检查，但第二关发现 YAML 值是 float，抛出 `ConfigPathError`，转换后的值不会到达第三关或工厂。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- **YAML** 是配置文件的格式。**int** 是整数类型，**float** 是小数类型，**bool** 是真／假类型。`tp_size` 是真实存在的整数字段，所以第一关接受这个字段名并显示「声明为 int」，随后值走到第二关。
- 第二关比较 `32.0 = float` 和 `tp_size = int`。32.0 在数学上等于整数 32，但它的 YAML 类型仍是 float。实现不会调用 `float.is_integer()`，也不会把它改成 `32`。
- 红色面板显示 `ConfigPathError`、完整路径 `stages.thinker.tp_size` 和 `expects an integer, got a float (32.0)`。没有转换后的值返回，补丁不会生成，第三关和工厂都不会走到。
- 最后的对照给同一个字段换两种 YAML 类型。整数 `32` 原样通过第二关，布尔值 `true` 在这个整数字段上被拒绝。整数通过只证明第二关接受，后面的配置和 placement 校验仍会执行。
- 值卡片先出现在第一关，再走到第二关；第二关拒绝 float 后变红。蓝色表示接受，红色表示拒绝，灰色表示尚未走到。

### 公式

$$v=32.0,\qquad \operatorname{type}(v)=\mathrm{float}$$

$$\operatorname{declared}(\texttt{tp\_size})=\mathrm{int}\neq\operatorname{type}(v)$$

$$\text{返回的转换补丁数}=0$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $v$ | 本例的 YAML 值 | 改过文件里的 `tp_size: 32.0` |
| $\operatorname{type}(v)$ | 这个值的 YAML 类型 | `float`，不是 `int` |
| $\operatorname{declared}(\texttt{tp\_size})$ | 字段声明的类型 | `tp_size: int = Field(default=1, ge=1)` |

### 代入图上的数

| YAML 值 | YAML 类型 | 在 `tp_size` 上的第二关结果 |
|---|---|---|
| `32.0` | float | 拒绝，不会转换成 `32` |
| `32` | int | 原样接受为 `32` |
| `true` | bool | 作为布尔值拒绝 |

float 和整数在数学上相等，但 YAML 类型不同，第二关的结果也不同。整数通过不代表整份部署配置有效。

### 无损转换怎样拒绝 float

`StageConfig` 把 `tp_size` 声明为最小值是 1 的 `int`。YAML 展开后生成 `ConfigPatch`；创建补丁时先编译路径、检查是否可写，再调用 `compiled.coerce(value)`。原生 YAML 值走非字符串分支，在返回前调用 `refuse_lossy_scalar`。

在只接受 int 的路径上，float 会抛出 `ConfigPathError`，即使它是 `32.0` 也一样。不允许 bool 的数值字段会先检查布尔值，所以 `true` 有单独的拒绝原因。允许 bool 的字段会提前返回。其他字段可以接受整数转 float，或把 `0`、`1` 当布尔值；这些情况说明实现按方向允许转换，本图没有展开。

**图外边界。** 本步不运行模型或完整的 YAML 启动，只演示第二关。后续配置校验、TP placement、第三关和工厂在本例中都不会运行。公开测试直接调用 `path.coerce(32.0)`，不是端到端文件加载测试。

### 边界与出处

以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- `tp_size` 的整数声明：<code>sglang_omni/<wbr>config/<wbr>schema.py:437</code>。
- YAML 展开，以及旁边关于 `tp_size: 32.0` 拒绝的注释：<code>sglang_omni/<wbr>config/<wbr>sources.py:399-402</code>。
- 路径编译、可写检查和转换调用：<code>sglang_omni/<wbr>config/<wbr>patch.py:153-160</code>。
- 原生值处理和完整的 float-on-int 拒绝：<code>sglang_omni/<wbr>config/<wbr>path.py:375-391</code>、<code>sglang_omni/<wbr>config/<wbr>path.py:438-455</code>。
- 公开的 `path.coerce(32.0)` 拒绝例：<code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>config_<wbr>path.py:218-235</code>。相关布尔值和接受值边界：<code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>config_<wbr>path.py:237-253</code>。

### 接下来

第 40 步跟着 `factory.lookahead: 9` 走同样的检查。它能到第三关，却在工厂函数体运行前失败。

## 第 40 步 · 第三关在工厂运行前拒绝

> **一句话：** `factory.lookahead: 9` 通过读文件的检查，但 thinker 工厂没有声明 `lookahead`，所以第三关抛出 `ValueError`，`_invoke()` 还没调用工厂就停止。

### 图上是什么

舞台上方的地图保留主线例请求 R（图像 + 音频 + 问题 → 文本 + 语音），并分出四区：配置（第 1–8 步）、进程（9–27）、请求路线（28–33）、字段检查（34–40）。蓝色「当前」卡标出本步所在区。公开旁例各有自己的输入，不会变成 R 的早期状态。

- 改过的文件写着 `stages.thinker.factory.lookahead: 9`。这是公开测试里的未知键例子，不是 thinker 支持的设置。
- 第一关通过：`FactoryArgs` 允许自由路径，并把它的类型标成 `Any`。第二关也通过：`ConfigPath.coerce` 在 `Any` 下原样返回整数 9。舞台上的标签是「自由路径 · Any」和「整数 9 原样保留」。
- 第三关拒绝这个键。worker 检查 thinker 工厂签名，发现没有 `lookahead` 参数，也没有接收任意关键字参数的 `**kwargs`。红色面板显示 `ValueError` 和 `does not accept a 'lookahead' parameter`。
- 最后一相写明「工厂函数体没有运行」：`_invoke() not reached`、`factory(**factory_args) not called`，stage 启动停止。9 没有送进工厂。
- 五个停驻相位依次显示文件、第一关、第二关、拒绝和未到达的调用。这是源码推演的失败路径，不是模型实测，也不是另一个启动清理例子。

### 公式

$$\operatorname{reject}(n)\iff n\notin P\land\neg K$$

$$P\not\ni\texttt{lookahead},\qquad K=\mathrm{false}\implies\operatorname{reject}(\texttt{lookahead})=\mathrm{true}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $n$ | 一个 typed factory-kwarg 的名字 | 本例是 `lookahead` |
| $P$ | thinker 工厂声明的参数集合 | `stages.py` 的 `create_sglang_thinker_executor_from_config` |
| $K$ | 工厂是否接收任意关键字参数 | 签名中没有 `**kwargs`，所以是 false |
| $\operatorname{reject}(n)$ | 第三关在调用前拒绝这个名字 | `runtime.py` 的 `apply_typed_stage_kwargs` |

### 代入图上的数

本例只有一个未知键 `lookahead`，值是 9。前两关原样放行。第三关发现这个名字不在 $P$ 里，所以调用次数为 0：

$$\text{工厂调用次数}=0$$

公开测试也使用 `factory={"lookahead": 9}`，并预期出现包含 `does not accept a 'lookahead'` 的 `ValueError`。

### 为什么前两关能通过

`FactoryArgs` 设置 `extra="allow"`，所以这条自由路径合法，类型标为 `Any`。`ConfigPatch.create` 在读文件时调用 `ConfigPath.coerce`。YAML 值已经是整数 9，类型又是 `Any`，所以转换原样返回 9。校验后，这个键存入 `model_extra`。

随后，worker 准备阶段由 `resolve_stage_typed_kwargs` 把 `model_extra` 合进 typed factory kwargs。这在读文件的检查之后，不是第二关本身。`apply_typed_stage_kwargs` 读取 `inspect.signature(factory).parameters`，再检查是否有 `inspect.Parameter.VAR_KEYWORD`。名字不在签名里、工厂又没有兜底参数时，它直接报错。`construct_scheduler` 在定义或进入 `_invoke()` 之前先做这项检查，所以两个 `factory(**factory_args)` 分支都运行不到。

### 边界与出处

舞台上的报错保留 stage、键名和缺参数的原因，文字有缩写。这里不声称 `lookahead` 对 Qwen 有意义，也不声称第三关拒绝所有自由键；工厂如果有同名参数或 `**kwargs`，就可能接受。以下来源位于 <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>：

- 自由工厂键：`sglang_omni/config/schema.py:250-260`；读文件时的转换和 `Any` 的情况：`sglang_omni/config/patch.py:137-163`、`sglang_omni/config/path.py:375-391`；`model_extra` 随后变成 typed factory kwargs：`sglang_omni/config/runtime.py:64-90`。
- 签名检查和拒绝原因：`sglang_omni/config/runtime.py:103-146`，尤其是 `:117-131`。
- thinker 没有声明 `lookahead` 或 `**kwargs`：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>stages.py:1230-1250</code>。
- worker 在 `_invoke()` 和工厂调用之前检查：<code>sglang_omni/<wbr>pipeline/<wbr>stage_<wbr>workers.py:1298-1339</code>。
- 公开行为例子及预期拒绝：`tests/unit_test/pipeline/test_runtime_adapter.py:132-138`。

### 接下来

第 2 章故意改这份文件：先把 `talker_ar` 和 `code2wav` 拆成两个进程，再各复制一份。这些进程和副本改动有各自的读文件校验。显式 factory kwargs 还会做这次签名检查，placement 值只在工厂声明时注入。
