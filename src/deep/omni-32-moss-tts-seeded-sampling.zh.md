## 第 1 步 · 两个请求有 66 个采样位置

> **一句话：** `g=5` 时，无论 A 单独运行还是与 B 同批，都使用文本位置 165 和声音位置 166–197。

### 图上是什么

- **codebook** 是一张声音选择表。**channel** 是文本选择或 32 路声音选择中的一路。**采样位置**是当前生成步骤 `g` 中，一路 channel 抽取时使用的整数键坐标。
- 运行 1 把 A 放在物理行 0，行 1 留空。A 的 33 个位置来自 `1 路文本 + 32 路声音 = 33`。运行 2 把 B 放在行 0、A 放在行 1，得到 `2 × 33 = 66` 个位置。
- 相等记录让 A 的范围在两次运行中保持不变：文本 165、声音 166–197。B 有自己的请求状态和键。舞台不从物理 batch 行推导采样位置。
- 脚注区分 MOSS-TTS 的 33 路 channel 和第 29 章第 1 步 MOSS-TTS-Local 的 13 路。构造的全活跃状态让每个选择都可参与，不代表所有 Delay 状态都如此。

### 公式

$$C=1+32=33,\qquad N_{\mathrm{batch}}=2C=66$$

$$p_{\mathrm{text}}(g)=gC=5\times33=165$$

$$p_{\mathrm{audio}}(g,k)=gC+k+1=165+k+1,\qquad k=0,\ldots,31$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $C$ | 每个请求的文本加声音 channel 数 | 33 | MOSS-TTS 的 32 个码本加一路文本 |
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

- **公开 `seed`** 是请求输入。**`sampling_seed`** 是挂在 A 后续抽取上的内部整数。请求构造器把两者存进不同字段。
- 推导先把模型命名空间和公开值拼成 `"moss-tts:7"`，再用 BLAKE2b 散列 8 字节，按最低有效字节先读，最后保留低 31 位。两张运行卡都得到 `1246815780`，B 没有箭头进入输入。
- 边界行分开缺少 seed 和非法输入。缺少 seed 会从 `os.urandom(4)` 取新值，因此没有固定内部 seed 可展示。负数、非整数或 bool 会抛 `ValueError`。0 合法，不等于缺少。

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
| 缺少 seed | 取 4 个 OS 随机字节，再做同样 mask | 新值，不展示 |
| `seed=-1`、`7.0` 或 `true` | 输入校验 | `ValueError` |

### 源码背景 · 本步未画

`tts_params.seed` 优先；没有它时，`params.seed` 提供公开整数。校验先于请求构造。MOSS-TTS 调用 `derive_sampling_seed("moss-tts", public_seed)`，不是直接 mask 公开 seed 的辅助函数。公开 0 合法，因为校验只拒绝负整数。不同的大公开整数经过散列和 mask 后可能碰撞，内部 seed 不保证唯一。

### 接下来

第 3 步让 A 从物理行 0 移到行 1。推导出的 seed、生成步骤、位置和构造分数必须继续跟随 A，而不是跟随存储槽。

出处：`sglang_omni/sampling/seed.py:15-34`；`sglang_omni/models/moss_tts/request_builders.py:58-70,120-121,429-439,480-484,886-916`；`tests/unit_test/moss_tts/test_pipeline.py:2125-2134`。固定到 `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`。

## 第 3 步 · 物理 batch 行不是采样键

> **一句话：** A 与 B 同批时从行 0 移到行 1，它的内部 seed、逻辑位置和构造分数行保持不变。

### 图上是什么

- **物理 batch 行**是一次调用中保存请求的 tensor 槽位。它是存储位置，不是第 1 步的逻辑采样位置。两块面板是独立构造运行，不是请求在同一个运行中 batch 内移动。
- 运行 1 把 A 存在行 0。运行 2 把 B 存在行 0、A 存在行 1。B 的内部 seed 是 22，状态独立，不进入 A 的键。
- A 保持 `sampling_seed=1246815780`、`g=5`、位置 165–197 和构造分数 `[0,0]`。末尾逐项比较两侧数值，只有 `A.physical_row: 0→1` 改变。
- 分数行是明确固定的输入。这个比较不声称真实 batch 前向一定产生相同 logits。

### 公式

$$\mathrm{row}_A:0\longrightarrow1$$

$$K_A=(s_A,g,c,t),\qquad \mathrm{row}_A\notin K_A$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $\mathrm{row}_A$ | A 的物理 tensor 槽位 | 单独为 0，与 B 同批为 1 | 构造运行布局 |
| $s_A$ | A 的内部请求 seed | 1246815780 | 第 2 步 |
| $g$ | A 的逻辑生成步骤 | 5 | 第 1 步 |
| $c$ | 该生成步骤中的 channel | 文本或声音码本 | 第 1 步 |
| $t$ | 原始词表 token ID | 下一步为 12 或 13 | 紧凑候选 fixture |
| $K_A$ | A 的采样键预览 | 不含物理行字段 | runner 的 seed 和位置规则 |

### 代入图上的数

| A 的字段 | 运行 1 | 运行 2 | 是否改变 |
|---|---:|---:|---|
| 物理行 | 0 | 1 | 改变 |
| 内部 seed | 1246815780 | 1246815780 | 不变 |
| 生成步骤 | 5 | 5 | 不变 |
| 文本和声音位置 | 165–197 | 165–197 | 不变 |
| 构造分数 | `[0,0]` | `[0,0]` | 不变 |
| B 的内部 seed | 没有 B | 22，不进入 A 的键 | 不是 A 的输入 |

### 源码背景 · 本步未画

runner 从每个请求对象读取 `sampling_seed` 和 `generation_steps`。位置公式使用这些请求值，不用请求的列表编号。公开采样测试改变另一行的 seed，确认目标行保持原 token。这证明采样器层面的邻居独立性，不是整个模型的端到端测试。第 4 步会实际算出 A 的紧凑候选选择。

### 接下来

第 4 步展开键预览。A 的 seed 和位置 165 与原始 token ID 12、13 一起进入 seeded Gumbel 计算，在两次运行中得到同一个数值结果。

出处：`sglang_omni/models/moss_tts/request_builders.py:62-70`；`sglang_omni/models/moss_tts/model_runner.py:638-677,753-805`；`tests/unit_test/moss_tts/test_pipeline.py:2091-2122`。固定到 `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`。

## 第 4 步 · 两次 seeded 选择都选中 token 13

> **一句话：** A 的 seed、位置 165 和原始候选 ID 算出同一个 Gumbel-max 结果，B 的 seed 改变也不影响它。

### 图上是什么

- **原始 token ID** 是候选在词表中的 ID。紧凑输入把 ID 12 和 13 存在局部列 0 和 1，但哈希使用 12 和 13，不使用列号。两个构造的过滤后分数都是 0。
- 每条候选路线先算 `h`，再算 `u=h/4294967295`，最后算 seeded Gumbel 噪声 `G=-ln(-ln u)`。源码先做内层对数的 uint32 边界 clamp，再做外层对数。
- ID 12 的调整后分数是 `0 + 0.051295944996`，ID 13 是 `0 + 0.086752752713`。较大的值属于局部列 1，映射回原始 token ID 13。
- 运行 1 选中 token 13。运行 2 先给 B 内部 seed 22，再改成 999。A 的 seed、位置、候选 ID、分数、哈希和结果都不变。

### 公式

$$h_t=\operatorname{MurmurHash32}(s_A,p,t),\qquad u_t=\frac{h_t}{4294967295}$$

$$\ell_t=\operatorname{clamp}(\ln u_t,\,-1.7976931348623157\mathrm{e}308,\,-2.3283064365386963\mathrm{e}{-10})$$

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

### 接下来

第 5 步把 A 的 seed 和生成步骤交给已捕获的 bucket-2 graph。A 单独运行需要补一个零行，与 B 同批不用补。replay 和原始行切片保留选中的 token，但不把结果扩大成整段音频保证。

出处：`sglang_omni/models/moss_tts/model_runner.py:855-965`；`sglang_omni/models/moss_tts/sampling_kernels.py:31-80,151-166`；`sglang_omni/models/moss_tts/sampler.py:207-220`；`sglang_omni/models/moss_tts/payload_types.py:25-36`；`tests/unit_test/moss_tts/test_pipeline.py:1992-2033`；`tests/unit_test/moss_tts/test_sampling_kernels.py:51-92`。固定到 `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`。
