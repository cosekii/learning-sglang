## 第 1 步 · 两个请求有 66 个采样位置

> **一句话：** `g=5` 时，无论 A 单独运行还是与 B 同批，都使用文本位置 165 和声音位置 166–197。

### 图上是什么

- caption 先提出归属问题：加入 B 后，A 不能使用 B 的抽取。MOSS-TTS 有 32 张声音选择表和 1 个文本选择。**采样位置**是生成计数 `g` 中一次抽取的输入数字，**key** 包含这次抽取的全部输入。
- 运行 1 把 A 放在物理行 0，行 1 留空。A 的 33 个位置来自 `1 路文本 + 32 路声音 = 33`。运行 2 把 B 放在行 0、A 放在行 1，得到 `2 × 33 = 66` 个位置。
- 相等记录让 A 的范围在两次运行中保持不变：文本 165、声音 166–197。脚注把**全活跃**解释为每个选择都可抽取，并说明 B 有自己的键。舞台不从物理 batch 行推导采样位置。

### 公式

$$C=1+32=33,\qquad N_{\mathrm{batch}}=2C=66$$

$$p_{\mathrm{text}}(g)=gC=5\times33=165$$

$$p_{\mathrm{audio}}(g,k)=gC+k+1=165+k+1,\qquad k=0,\ldots,31$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $C$ | 每个请求的文本加声音选择数 | 33 | MOSS-TTS 的 32 张声音选择表和 1 个文本选择 |
| $N_{\mathrm{batch}}$ | A 和 B 合计的位置数 | 66 | 两个构造的全活跃请求 |
| $g$ | 当前 `generation_steps` 值 | 5 | 构造的采样状态 |
| $k$ | 从 0 开始的声音码本编号 | 0–31 | MOSS-TTS 的 32 个码本 |
| $p$ | 交给一次抽取的采样位置 | A 使用 165–197 | runner 的位置规则 |

### 代入图上的数

| 对象 | 算式 | 结果 |
|---|---|---:|
| 只有 A | $1\times33$ | 33 个位置 |
| A 与 B 同批 | $2\times33$ | 66 个位置 |
| A 的文本位置 | $5\times33$ | 165 |
| A 的首个声音位置 | $165+0+1$ | 166 |
| A 的末个声音位置 | $165+31+1$ | 197 |
| A 的完整范围 | $197-165+1$ | 33 个位置 |

### 源码背景 · 本步未画

eager runner 用每个请求自己的 `generation_steps` 计算位置，不用请求的列表编号。它只采样符合 mask 条件的条目。固定形状 graph 计算全部 32 路声音位置，再对输出格应用 Delay mask。本章选择全活跃状态，因此可以数清 33 个选择而不展开这层 mask。Local 的帧内 transformer 和 12 个码本不在本章范围内。

### 接下来

位置只给出坐标，还没有说明这次抽取属于哪个请求。第 2 步从公开 `seed=7` 推出 A 的内部请求 seed。

出处：`sglang_omni/models/moss_tts/model_runner.py:638-677,753-805`；`sglang_omni/models/moss_tts/sampler.py:182-250`；`sglang_omni/models/moss_tts/sglang_model.py:196-227`；第 29 章第 1 步。固定到 `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`。

## 第 2 步 · 公开 seed 7 变成内部 seed 1246815780

> **一句话：** 两次运行都从 `"moss-tts:7"` 推出 A 的内部 seed，B 不参与推导。

### 图上是什么

- **公开 `seed`** 是请求输入，不是请求编号。**`sampling_seed`** 是挂在 A 后续抽取上的内部整数。请求构造器把两者存进不同字段。B 保留自己的 seed 22，不进入 A 的推导。
- 舞台把 BLAKE2b 称为固定散列配方，把 digest 称为输出字节。推导先把模型命名空间和公开值拼成 10 字节字符串 `"moss-tts:7"`。BLAKE2b 写出 8 字节 digest。读取时先取最低有效字节，再保留低 31 位。输入、digest 和结果依次从占位符变成计算值。两张运行卡都得到 `1246815780`，手机卡片把 `sampling_seed` 简写为 `s`。
- 边界行分开缺少 seed 和非法输入。0 合法，不等于缺少。

### 公式

$$D=\operatorname{BLAKE2b}(\text{"moss-tts:7"},\mathrm{digest\_size}=8)=\texttt{24 e6 50 ca 31 f1 33 15}$$

$$I=\operatorname{int.from\_bytes}(D,\text{"little"})=\texttt{0x1533f131ca50e624}$$

$$s_A=I\mathbin{\&}\texttt{0x7fffffff}=\texttt{0x4a50e624}=1246815780$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $D$ | 8 字节 BLAKE2b digest | `24 e6 50 ca 31 f1 33 15` | `"moss-tts:7"` |
| $I$ | 按 little-endian 解释的 digest 整数 | `0x1533f131ca50e624` | 字节顺序规则 |
| $s_A$ | A 的内部 `sampling_seed` | 1246815780 | 低 31 位 mask |
| `0x7fffffff` | $2^{31}-1$，正 int32 mask | 2147483647 | `SAMPLING_SEED_MASK` |

### 代入图上的数

| 输入或操作 | 规则 | 结果 |
|---|---|---:|
| 命名空间加公开 seed | `"moss-tts" + ":" + "7"` | `"moss-tts:7"` |
| digest 长度 | 8 字节 | 64 位 |
| 整数解释 | 最低有效字节先读 | `0x1533f131ca50e624` |
| mask | 保留低 31 位 | `0x4a50e624` |
| 内部 seed | 十六进制转十进制 | 1246815780 |

### 源码背景 · 本步未画

`tts_params.seed` 优先；没有它时，`params.seed` 提供公开整数。校验先于请求构造。缺少 seed 会从 `os.urandom(4)` 取新值并做同样的 mask，因此没有固定内部 seed 可展示。`seed=-1`、`7.0` 或 `true` 会抛 `ValueError`。MOSS-TTS 调用 `derive_sampling_seed("moss-tts", public_seed)`，不是直接 mask 公开 seed 的辅助函数。公开 0 合法，因为校验只拒绝负整数。不同的大公开整数经过散列和 mask 后可能碰撞，内部 seed 不保证唯一。

### 接下来

第 3 步让 A 从物理行 0 移到行 1。推导出的 seed、生成步骤和位置必须继续跟随 A，而不是跟随存储槽。

出处：`sglang_omni/sampling/seed.py:15-34`；`sglang_omni/models/moss_tts/request_builders.py:58-70,120-121,429-439,480-484,886-916`；`tests/unit_test/moss_tts/test_pipeline.py:2125-2134`。固定到 `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`。

## 第 3 步 · 物理 batch 行不是采样键

> **一句话：** A 与 B 同批时从行 0 移到行 1，它的内部 seed、生成步骤和逻辑位置保持不变。

### 图上是什么

- **物理 batch 行**是一次调用中保存请求的 tensor 槽位。它是存储位置，不是第 1 步的逻辑采样位置。两块面板是独立构造运行，不是请求在同一个运行中 batch 内移动。
- 运行 1 把 A 存在行 0。运行 2 把 B 存在行 0、A 存在行 1。B 的内部 seed 是 22，状态独立，不进入 A 的键。
- 同一条 A 记录把 `physical_row` 从 0 改为 1。A 保持 `sampling_seed=1246815780`、`g=5` 和位置 165–197。手机卡片把 `sampling_seed` 简写为 `s`，把位置简写为 `p`；`g` 仍写作 `g`。末尾逐项比较两侧数值，只有 `A.physical_row` 改变。

### 公式

$$\mathrm{row}_A:0\longrightarrow1$$

$$K_A=(s_A,g,c,t),\qquad \mathrm{row}_A\notin K_A$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $\mathrm{row}_A$ | A 的物理 tensor 槽位 | 单独为 0，与 B 同批为 1 | 构造运行布局 |
| $s_A$ | A 的内部请求 seed | 1246815780 | 第 2 步 |
| $g$ | A 的逻辑生成步骤 | 5 | 第 1 步 |
| $c$ | 该生成步骤中的 channel | 文本或声音码本 | 第 1 步 |
| $t$ | 原始词表 token ID | 下一步展示，本步未画 | 紧凑候选 fixture |
| $K_A$ | A 的采样键预览 | 不含物理行字段 | runner 的 seed 和位置规则 |

### 代入图上的数

| A 的字段 | 运行 1 | 运行 2 | 是否改变 |
|---|---:|---:|---|
| 物理行 | 0 | 1 | 改变 |
| 内部 seed | 1246815780 | 1246815780 | 不变 |
| 生成步骤 | 5 | 5 | 不变 |
| 文本和声音位置 | 165–197 | 165–197 | 不变 |
| B 的内部 seed | 没有 B | 22，不进入 A 的键 | 不是 A 的输入 |

### 源码背景 · 本步未画

runner 从每个请求对象读取 `sampling_seed` 和 `generation_steps`。位置公式使用这些请求值，不用请求的列表编号。公开采样测试改变另一行的 seed，确认目标行保持原 token。这证明采样器层面的邻居独立性，不是整个模型的端到端测试。第 4 步引入两个候选分数，并用原始 ID 12 和 13 实际算出 A 的紧凑候选选择。

### 接下来

第 4 步展开键预览。A 的 seed 和位置 165 与原始 token ID 12、13 一起进入 seeded Gumbel 计算，在两次运行中得到同一个数值结果。

出处：`sglang_omni/models/moss_tts/request_builders.py:62-70`；`sglang_omni/models/moss_tts/model_runner.py:638-677,753-805`；`tests/unit_test/moss_tts/test_pipeline.py:2091-2122`。固定到 `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`。

## 第 4 步 · 两次 seeded 选择都选中 token 13

> **一句话：** A 的 seed、位置 165 和原始候选 ID 算出同一个 Gumbel-max 结果，B 的 seed 改变也不影响它。

### 图上是什么

- **原始 token ID** 是候选在词表中的 ID。紧凑输入把 ID 12 和 13 存在局部列 0 和 1，但哈希使用 12 和 13，不使用列号。手机卡片把局部列简写为 `col`。两个构造的过滤后分数都是 0，`G` 是加到分数上的扰动。
- 舞台把 MurmurHash32 称为固定混合器。它的输出是 `h`，`u` 把 `h` 缩放到 0 至 1，`ln` 是形成扰动的对数规则。每条候选路线先算 `h`，再算 `u=h/4294967295`，最后算 `G=-ln(-ln u)`。源码把 `G` 称为 seeded Gumbel 噪声，并先做内层对数的 uint32 边界 clamp，再做外层对数。
- ID 12 的调整后分数是 `0 + 0.051295944996`，ID 13 是 `0 + 0.086752752713`。较大的值属于局部列 1，映射回原始 token ID 13。
- 运行 1 选中 token 13。运行 2 先给 B 内部 seed 22，再改成 999。A 的 seed、位置、候选 ID、分数、哈希和结果都不变。

### 公式

$$h_t=\operatorname{MurmurHash32}(s_A,p,t),\qquad u_t=\frac{h_t}{4294967295}$$

$$\ell_t=\operatorname{clamp}(\ln u_t,\,\ell_{\min},\ell_{\max})$$

$$\ell_{\min}=-1.7976931348623157\mathrm{e}308$$

$$\ell_{\max}=-2.3283064365386963\mathrm{e}{-10}$$

$$G_t=-\ln(-\ell_t),\qquad z_t=\mathrm{score}_t+G_t$$

$$j=\operatorname{argmax}(z_{12},z_{13})=1,\qquad \mathrm{token}=[12,13][j]=13$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $s_A$ | A 的内部请求 seed | 1246815780 | 第 2 步 |
| $p$ | 文本采样位置 | 165 | 第 1 步，$5\times33$ |
| $t$ | 原始候选 token ID | 12 或 13 | 公开紧凑候选 fixture |
| $h_t$ | uint32 Murmur hash | 见候选表 | $(s_A,p,t)$ |
| $u_t$ | 缩放到单位区间的 hash | 见候选表 | $h_t/4294967295$ |
| $\ell_t$ | 经过 clamp 的 $\ln u_t$ | 受端点限制 | 源码 clamp 规则 |
| $\ell_{\min}$ | 下限 clamp | 见上方公式 | 源码 clamp |
| $\ell_{\max}$ | 上限 clamp | 见上方公式 | 源码 clamp |
| $G_t$ | seeded Gumbel 噪声 | 见候选表 | $-\ln(-\ell_t)$ |
| $z_t$ | 调整后分数 | 见候选表 | 构造分数 0 加 $G_t$ |
| $j$ | 获胜的局部列 | 1 | $\operatorname{argmax}$ |

### 代入图上的数

| 候选 | $h_t$ | $u_t$ | $G_t=z_t$ | 结果 |
|---|---:|---:|---:|---|
| ID 12，局部列 0 | 1661044230 | 0.386741997298 | 0.051295944996 | 较小 |
| ID 13，局部列 1 | 1716934050 | 0.399754860066 | 0.086752752713 | 较大，选中 |
| 只有 A | 同一个键 | 同样数值 | 同样调整后分数 | token 13 |
| A 与 B 同批，B 的 seed 22 → 999 | A 的键不变 | A 的数值不变 | A 的调整后分数不变 | token 13 |

### 源码背景 · 本步未画

文本默认 temperature 为 1.5，`top_p=1`，`top_k=50`。只有两个候选时，这些过滤不会删去任何一个。舞台从构造的过滤后分数 `[0,0]` 开始，不声称它们是生产 logits 或生产控制 token ID。kernel 先混合 seed 的低、高 32 位、位置和原始 token ID，再执行 `fmix32`。本章用标准库实现这些公开运算，算出上面的全部数值，没有运行 GPU kernel。

CUDA 紧凑候选辅助函数哈希原始词表 ID，再把选中的局部列映射回去。公开等价测试把紧凑候选与完整词表行比较。另一个端点测试覆盖 `UINT32_MAX`，其对数使用这里的上限。temperature 不大于 0 或概率行全部被 mask 时，改用贪心 `argmax`；这些分支不在本随机例中。

本例始终有两个候选，因此这里不定义空候选集的获胜者。教程 `numbers.ts` 的归约在 `candidate.adjusted > best.adjusted` 不成立时保留较早的候选。如果两个调整后分数相等，这个教程归约会选 ID 12。这只是本例的稳定顺序，不是对 CUDA、设备或版本并列规则的声明。

### 接下来

第 5 步把 A 的 seed 和生成步骤交给已捕获的 bucket-2 graph。A 单独运行需要补一个零行，与 B 同批不用补。replay 和原始行切片保留选中的 token，但不把结果扩大成整段音频保证。

出处：`sglang_omni/models/moss_tts/model_runner.py:855-965`；`sglang_omni/models/moss_tts/sampling_kernels.py:31-80,151-166`；`sglang_omni/models/moss_tts/sampler.py:207-220`；`sglang_omni/models/moss_tts/payload_types.py:25-36`；`tests/unit_test/moss_tts/test_pipeline.py:1992-2033`；`tests/unit_test/moss_tts/test_sampling_kernels.py:51-92`。固定到 `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`。

## 第 5 步 · bucket-2 replay 保留选择，不保证音频相等

> **一句话：** A 单独运行补一个零行，与 B 同批不补，两个切片输出都返回 token 13。

### 图上是什么

- **raw 行**是 graph 补零前的真实请求行。**bucket** 是 graph 记住的批大小。**pad 行**是补零的未用槽位，不是请求。构造的全活跃状态让每个文本和声音选择都可参与，因此 A 的文本采样会进入输出行。
- 缓冲区和结果从占位符变成计算值。运行 1 把 seed `[1246815780,0]` 和生成步骤 `[5,0]` 复制进静态缓冲区，因此 `2−1=1` 行补零。运行 2 复制 `[999,1246815780]` 和 `[5,5]`，因此 `2−2=0` 行补零。手机卡片把这两个缓冲区简写为 `s` 和 `g`。B 改后的 seed 留在 B 的槽位。
- 每次运行复制当前输入、给未用行补零、调用 `graph.replay()`，再只切出真实请求行。捕获的采样器重新计算 A 的文本位置 `5×33=165`。运行 1 返回含 A 的 `rows[:1]`，token 是 13。运行 2 返回含 B、A 的 `rows[:2]`，A 仍是 token 13。切片行回到 MOSS-TTS runner；后续 Delay 处理和波形生成明确不画。
- 结尾分开两个结论。键和分数相同时，seeded 选择复现。整段音频相等还需要准备好的输入和模型分数相同；batch 形状、device 或 kernel 可能改变这些值。本章没有下一章问题。

### 公式

$$\mathrm{pad}_{\mathrm{alone}}=2-1=1,\qquad \mathrm{pad}_{\mathrm{beside}}=2-2=0$$

$$\mathrm{seeds}_{\mathrm{alone}}=[1246815780,0],\qquad \mathrm{seeds}_{\mathrm{beside}}=[999,1246815780]$$

$$g_{\mathrm{alone}}=[5,0],\qquad g_{\mathrm{beside}}=[5,5]$$

$$p_A=5\times33=165,\qquad \mathrm{rows}_{\mathrm{alone}}=\mathrm{rows}[:1],\qquad \mathrm{rows}_{\mathrm{beside}}=\mathrm{rows}[:2]$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $\mathrm{pad}$ | 补零的未用 graph 行 | 单独为 1，同批为 0 | bucket 2 减真实批大小 |
| $\mathrm{seeds}$ | 静态内部 seed 缓冲区 | 按物理顺序展示 | 第 2 步和第 4 步 |
| $g$ | 静态生成步骤缓冲区 | `[5,0]` 或 `[5,5]` | 构造请求状态 |
| $p_A$ | replay 中重新计算的 A 文本位置 | 165 | 第 1 步的规则 |
| $\mathrm{rows}$ | 原始行切片前的捕获输出 | bucket 2 行 | graph 输出形状 |

### 代入图上的数

| 运行 | 静态输入 | replay 和切片 | A 的结果 |
|---|---|---|---:|
| 只有 A | seed `[1246815780,0]`，步骤 `[5,0]`，补一个零行 | `rows[:1]` | token 13 |
| B 后接 A | seed `[999,1246815780]`，步骤 `[5,5]`，不补零行 | `rows[:2]` | token 13 |
| 作用范围 | 相同键和过滤后分数 | 相同 seeded 运算 | 相同选择 |
| E2E 边界 | 准备好的输入或模型分数可能改变 | 后续选择和波形可能改变 | 不保证普遍相等 |

### 源码背景 · 本步未画

完整静态输入包含 `control_logits`、`audio_logits`、`delay_state`、`seeds`、`generation_steps` 和 `audio_sample_output`。`delay_state` 保存声音长度、delay 倒计时和声音活跃标记。舞台只展开 seed 和步骤缓冲区，因为它们承载本章机制。捕获的采样器从 `generation_steps` 重算位置，runner 不上传预先算好的位置向量。

graph 路径要求存在可用 bucket、全音频 batch 和 checkpoint 默认采样参数。其他配置走 eager 路径。公开 CUDA replay 测试在真实批大小 2、1、2 下比较固定形状 eager 与 replay，并检查补零区域。本章阅读该测试但未运行。CPU fallback 使用不同的混合 seed 和 `torch.multinomial`，其 docstring 明确不与 GPU 逐位相同。公开 replay 等价测试不证明前向 logits、波形、跨硬件输出或延迟相同。

出处：`sglang_omni/models/moss_tts/sampling_cuda_graph.py:193-224,293-381`；`sglang_omni/models/moss_tts/model_runner.py:415-440,461-543,980-1006`；`sglang_omni/models/moss_tts/sampler.py:33-74,182-250`；`sglang_omni/models/moss_tts/sglang_model.py:718-721`；`tests/unit_test/moss_tts/test_sampling_cuda_graph.py:409-475`；`docs/cookbook/moss_tts.md:243-256`。固定到 `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`。
