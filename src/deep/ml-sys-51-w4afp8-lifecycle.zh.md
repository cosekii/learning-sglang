## 第 1 步 · 直接分配打包槽，不做 BF16 转换

> **一句话：** SGLang 直接分配两个打包的 expert 张量；它们的 96 KiB 负载比 384 KiB 的 BF16 参照账少 75%。

### 图上是什么

- 本例固定 `E=2` 个本地 expert、`H=256` 个 hidden 值、`I=128` 个 intermediate 值，TP 和 EP 都为 1。`w13` 是合并的 gate/up 投影，`w2` 是 down 投影。这些尺寸只为手算构造，不是从 checkpoint 读出的。
- 左栏只是未量化的 BF16 参照账，不会变成右栏。右栏直接分配 W4 存储，所以没有 BF16→INT4 的转换箭头。
- 先给 `w13` 填入打包形状和字节数，再给 `w2` 填入打包字段。两笔独立合计分别是：BF16 参照 `262,144 + 131,072 = 393,216 B = 384 KiB`，直接打包 `65,536 + 32,768 = 98,304 B = 96 KiB`。最终少 288 KiB，即参照负载的 75%。图上没有从 BF16 到 W4 的连续转换账。
- `torch.int8` 只是存储容器。每字节装两个 INT4 编码，所以打包后的最后一维减半。蓝色只标当前分配的记录。末相和 reduced-motion 都保留两条记录、全部形状与算式、独立的参照与打包合计、少用部分和七步地图。Ch. 10 Steps 1、6 已经给出通用的 75% 比例和打包规则；本步把规则用于 W4AFp8 的直接分配。

### 公式 + 符号表

$$S_{13}=[E,2I,H]=[2,256,256],\qquad P_{13}=[E,2I,H/2]=[2,256,128]$$
$$S_2=[E,H,I]=[2,256,128],\qquad P_2=[E,H,I/2]=[2,256,64]$$
$$B_{ref}=\sum_j V_j\times2,\qquad B_{packed}=\sum_j V_j\div2$$
$$B_{saved}=B_{ref}-B_{packed},\qquad r=B_{saved}/B_{ref}$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $S_{13},S_2$ | `w13` 和 `w2` 的逻辑 BF16 形状 | 参照栏 |
| $P_{13},P_2$ | 直接分配的打包形状 | W4 分配栏 |
| $V_j$ | 张量 $j$ 的逻辑值个数 | 三个逻辑维度的乘积 |
| $B_{ref}$ | BF16 参照字节数 | 每个逻辑值 2 B |
| $B_{packed}$ | 打包负载字节数 | 每两个 INT4 编码 1 B |
| $B_{saved}$ | 权重负载少用的字节数 | 参照减打包负载 |
| $r$ | 少用部分占参照负载的比例 | $B_{saved}/B_{ref}$ |
| `E`、`H`、`I` | expert 数、hidden size、intermediate size | 构造值 2、256、128 |
| W4 | 每个逻辑权重占 4 位 | 图上的白话定义 |
| 负载 | 这些权重使用的字节数，不含 scale 和元数据 | 图上的范围说明 |
| TP、EP | tensor 与 expert 并行宽度 | 固定为 1，不切分 |
| `torch.int8` | 装两个 INT4 编码的 8 位容器 | 固定实现的分配与 CUTLASS 形状检查 |
| KiB | 1,024 字节 | 图上的单位换算 |

### 代入图上的数

| 记录 | BF16 参照 | 直接打包分配 |
|---|---:|---:|
| `w13` | $2\times256\times256\times2=262,144$ B = 256 KiB | $131,072\div2=65,536$ B = 64 KiB |
| `w2` | $2\times256\times128\times2=131,072$ B = 128 KiB | $65,536\div2=32,768$ B = 32 KiB |
| 两个张量 | $262,144+131,072=393,216$ B = 384 KiB | $65,536+32,768=98,304$ B = 96 KiB |
| 少用 | — | $393,216-98,304=294,912$ B = 288 KiB = 75% |

两笔合计始终属于不同账目。任何相位都不会把打包张量与 BF16 参照张量混成一笔，也不会把画面画成运行时转换。

### 出处与边界

实现出处全部固定为 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`：

- `python/sglang/srt/layers/quantization/unquant.py:1379-1438` 给出未量化的 `w13` 和 `w2` 逻辑形状。
- `python/sglang/srt/layers/quantization/w4afp8.py:132-169` 直接分配最后一维减半的 int8 张量。
- `python/sglang/srt/layers/moe/cutlass_w4a8_moe.py:77-85,109-125` 把这些张量称为 INT4-packed，并将打包维度翻倍以恢复逻辑尺寸。
- `python/sglang/srt/layers/quantization/base_config.py:24-47` 给出地图使用的生命期名称；`python/sglang/srt/layers/quantization/w4afp8.py:93-105` 给出下一步的逐层 config 路由。地图列出后续步骤，但本步尚未实现它们。

**不在本步深入展开：**scale 张量及其布局、其他元数据、activation 格式、CUTLASS 执行、QAT、通用 PTQ、Marlin、NVFP4、DeepEP、延迟、显存和精度。75% 只指权重负载。本例没有运行模型、checkpoint、kernel 或 GPU。

### 接下来

第 2 步沿地图进入 config 路由，按层的类型选择量化方法，不再重复这笔字节账。

## 第 2 步 · config 给 linear 和 MoE 选择不同方法

> **一句话：** 同一份 W4AFp8 config 让普通 linear 层使用动态 FP8，让标准 MoE 路径使用带 checkpoint 静态 activation scale 的 W4AFp8。

### 图上是什么

- 第 1 步的字节账留在身后。新的输入是 `quant_method = "w4afp8"`。开始时，两张层卡片都还没有方法。
- 随后，`W4AFp8Config.from_config` 填好同一份持续保存的 config 记录。字符串 `w4afp8` 同时含有 `fp8` 和 `w4afp8`，所以两个 checkpoint 标记都为 true。手机也在标记旁写出同一推导。这份记录还固定 linear activation 为 `dynamic`、MoE activation 为 `static`。
- `get_quant_method(layer, prefix)` 读取层的类型和它在 state_dict 里的 prefix。普通且未跳过的 `LinearBase`（`mlp.q_proj`）得到 `Fp8LinearMethod`。它的 activation scale 是 dynamic，也就是在运行时计算，不从 checkpoint 读静态 input scale。
- `FusedMoE`（`mlp.experts`）得到 `W4AFp8MoEMethod`。它的标准 MoE 路径使用 checkpoint 已保存的静态 activation scale。蓝色只标当前出现的 config 或路由。末相和 reduced-motion 都保留 config、两个 prefix、两个方法和 `create_weights` 交棒；本步没有分配权重。

### 公式 + 符号表

$$q=\texttt{"w4afp8"}$$
$$f_8=\operatorname{contains}(q,\texttt{"fp8"})=\mathrm{true},\qquad f_{w4}=\operatorname{contains}(q,\texttt{"w4afp8"})=\mathrm{true}$$
$$R(\ell,p)=\begin{cases}\texttt{Fp8LinearMethod},&\ell=\texttt{LinearBase}\\\texttt{W4AFp8MoEMethod},&\ell=\texttt{FusedMoE}\end{cases}$$

这里的 $R$ 只覆盖图上两个普通、未跳过的输入。

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $q$ | `quant_method` 字符串 | 图上的 config 输入 |
| $f_8,f_{w4}$ | checkpoint 是否带 FP8、W4AFp8 序列化 | `from_config` 的子串判断 |
| $R(\ell,p)$ | 为 prefix $p$ 的层 $\ell$ 选择的量化方法 | `get_quant_method(layer, prefix)` |
| $\ell$ | 层的运行时类型 | 两张路由卡上的 `LinearBase`、`FusedMoE` |
| $p$ | 层在 state_dict 里的 prefix | 本例构造的 `mlp.q_proj`、`mlp.experts` |
| dynamic | 在运行时计算 activation scale | linear 路由与 `fp8.py:772-788` |
| static | 使用 checkpoint 的 activation scale | MoE 路由与 `w4afp8.py:271-289` |

### 代入图上的数

| 输入或层 | 图上应用的规则 | 结果 |
|---|---|---|
| `quant_method="w4afp8"` | 检查 `fp8` 和 `w4afp8` 子串 | 两个 checkpoint 标记都为 `true` |
| 普通 `LinearBase`，`prefix="mlp.q_proj"` | 命中图上的普通 linear 分支 | `Fp8LinearMethod`，`linear_activation_scheme="dynamic"` |
| `FusedMoE`，`prefix="mlp.experts"` | 命中 `FusedMoE` 分支 | `W4AFp8MoEMethod`，`moe_activation_scheme="static"` |

两个 prefix 是为展示路由输入而构造的标签，不是 checkpoint 测量结果，也不是真实模型名称。

### 出处与边界

实现出处全部固定为 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`：

- `python/sglang/srt/layers/quantization/w4afp8.py:77-91` 读取 `quant_method`，推出两个 checkpoint 标记，并固定两套 activation 规则。
- `python/sglang/srt/layers/quantization/w4afp8.py:93-105` 把未跳过的 `LinearBase` 路由到 `Fp8LinearMethod`，把 `FusedMoE` 路由到 `W4AFp8MoEMethod`。
- `python/sglang/srt/layers/quantization/fp8.py:741-788` 表明动态 linear 路径不注册静态 `input_scale`；`python/sglang/srt/layers/quantization/w4afp8.py:257-289` 在加载后把 MoE 的 checkpoint input scale 归成静态 FP32 标量。
- `python/sglang/srt/layers/quantization/base_config.py:278-291` 定义 `get_quant_method(layer, prefix)` 契约。接下来的 `create_weights` 由选出的方法调用，不是由 config 自己调用。

**不在本步深入展开：**prefix 命中 `ignored_layers` 的 `LinearBase` 会得到 `UnquantizedLinearMethod`，不支持的模块类型会得到 `None`。这两条分支不在本步的两条路由图里。张量分配、checkpoint 加载、scale 交错、`apply`、后端选择、DeepEP、其他量化格式、延迟和精度也不展开。本例没有运行模型、checkpoint、权重或 GPU。

### 接下来

第 3 步由选出的 `W4AFp8MoEMethod` 调用 `create_weights`，在同一个构造 MoE 层上分配第 1 步的 `w13` 和 `w2` 槽。linear 路由仍是对照路径，不会作为另一个层加入字节账。

## 第 3 步 · `create_weights` 在加载前注册槽位

> **一句话：** 选中的 MoE 方法先注册两个空的 int8 权重、两个 float32 权重 scale 占位和两个 BF16 输入 scale 占位，此时 checkpoint 值还没到来。

### 图上是什么

- 第 2 步的 `W4AFp8MoEMethod` 收到构造输入 `E=2`、`H=256`、`I=128`、`group=128`。一组是共享一个 scale 的 128 个逻辑权重。
- 六条参数记录都从 `registered: pending` 开始，再逐条出现。`w13_weight` 和 `w2_weight` 使用 `torch.empty` 和 `torch.int8`：存储与形状已经有了，checkpoint 值还没到来。它们的打包形状在第 1 步已经推过，本步不重复字节账。
- `w13_weight_scale_inv` 和 `w2_weight_scale_inv` 以 `torch.zeros` 和 `torch.float32` 初始化。图上把 `float32` 解释为每个 scale 占 32 位。它们是初始占位，不是 checkpoint 的 scale 值。最后一维分别来自 `256 ÷ 128 = 2` 和 `128 ÷ 128 = 1` 组。
- `w13_input_scale` 和 `w2_input_scale` 以 `torch.ones` 和 `torch.bfloat16` 初始化。前者为两个 expert 各准备 gate、up 两个值，所以是 `[2,2]`；后者为每个 expert 准备一个 down 值，所以是 `[2]`。后续后处理会替换这些初始值。
- 蓝色只标当前注册的参数。图上把槽标为加载前，并写明尚未加载 checkpoint。末相和 reduced-motion 都保留选中的方法、六个初始化器、dtype、形状以及加载和后处理的交棒。

### 公式 + 符号表

$$P_{13}=[E,2I,H/2]=[2,256,128],\qquad P_2=[E,H,I/2]=[2,256,64]$$
$$G_{13}=[E,2I,H/g]=[2,256,2],\qquad G_2=[E,H,I/g]=[2,256,1]$$
$$A_{13}=[E,2]=[2,2],\qquad A_2=[E]=[2]$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $P_{13},P_2$ | 两个空 int8 权重参数的形状 | 第 1 步的打包形状；`w4afp8.py:145-169` |
| $G_{13},G_2$ | 两个 float32 权重 scale 占位的形状 | `w4afp8.py:171-196` |
| $A_{13},A_2$ | 两个 BF16 输入 scale 占位的形状 | `w4afp8.py:198-211` |
| $E$ | 本地 expert 数 | 与第 1 步相同的构造值 2 |
| $H$ | hidden size | 构造值 256 |
| $I$ | 每个分区的 intermediate size | 构造值 128，TP 为 1 |
| $g$ | 共享一个 scale 的逻辑权重数 | 固定 config 默认值 `group_size=128` |

### 代入图上的数

| 参数 | 初始化器与 dtype | 图上的形状 | 形状来源 |
|---|---|---|---|
| `w13_weight` | `torch.empty`，`torch.int8` | `[2,256,128]` | 第 1 步的 `[E,2I,H/2]` |
| `w2_weight` | `torch.empty`，`torch.int8` | `[2,256,64]` | 第 1 步的 `[E,H,I/2]` |
| `w13_weight_scale_inv` | `torch.zeros`，`torch.float32` | `[2,256,2]` | $H/g=256/128=2$ |
| `w2_weight_scale_inv` | `torch.zeros`，`torch.float32` | `[2,256,1]` | $I/g=128/128=1$ |
| `w13_input_scale` | `torch.ones`，`torch.bfloat16` | `[2,2]` | 两个 expert，各有 gate、up 两项 |
| `w2_input_scale` | `torch.ones`，`torch.bfloat16` | `[2]` | 两个 expert，各有一项 down |

六行都发生在加载前。空权重没有初始化值，零和一是初始占位。它们都不是 checkpoint 内容，也不是后处理结果。

### 出处与边界

实现出处全部固定为 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`：

- `python/sglang/srt/layers/moe/fused_moe_triton/layer.py:642-655` 把本地 expert 数、hidden size、分区 intermediate size 和 weight loader 交给选中方法的 `create_weights`。
- `python/sglang/srt/layers/quantization/w4afp8.py:132-169` 注册两个空 int8 权重；`w4afp8.py:171-196` 注册 float32 零权重 scale；`w4afp8.py:198-211` 注册 BF16 一输入 scale。
- `python/sglang/srt/layers/quantization/w4afp8.py:38-59` 给出 scale 形状使用的默认值 `group_size=128`。
- `python/sglang/srt/model_loader/loader.py:1134-1169` 先调用 `model.load_weights`，再调用 `postprocess_weights`；`loader.py:1185-1195` 随后逐模块调用 `process_weights_after_loading`。这些后续工作归下一步，本步没有提前执行。

另有独立的 `data-values` 审计元数据记录六条 `checkpointLoaded=false`。它只是探针元数据，不是图上文字。

**不在本步深入展开：**`GROUP` weight-loader 属性、stride 张量、`expert_offsets`、`problem_sizes1`、`problem_sizes2`、checkpoint 迭代、scale 交错、`apply`、后端选择、DeepEP、其他格式和性能。图上只画六个注册参数，没有画出 `create_weights` 分配的全部执行元数据。本例没有运行 checkpoint、模型或 GPU。

### 接下来

第 4 步先跟随 `model.load_weights` 填入这些参数，再跟随 `process_weights_after_loading`：两个权重 scale 变成 BF16，并从 row 在前改成 group 在前。第 5 步再单独处理两个输入 scale 张量。当前的零和一只是加载前状态。

## 第 4 步 · 加载器填满槽位，后处理准备权重 scale

> **一句话：** 加载器填满六个参数，后处理再转换并重排两个权重 scale 张量。

### 图上是什么

- 第一相画出本步使用的四条记录：两个打包权重和两个权重 scale 张量。打包权重栏列出 `w13_weight` 和 `w2_weight` 的 int8 dtype、第 1 步的准确形状和 `values: pending`。随后，`model.load_weights` 用构造的 checkpoint 数据填满六个参数。两条权重记录变成 `values loaded`，dtype 和形状不变，本步不会再次打包。同一次加载也填入两个输入 scale 张量；它们的加载记录在第 5 步出现。
- 权重 scale 栏先处理 `w13_weight_scale_inv`。加载后的形状是 `[E,R,G]=[2,256,2]`，其中 `R=256` 个输出 row，`G=2` 个 scale group。加载相先显示顺序输入 `rows [[1,2],[3,4]]`。后处理再把值转成 BF16，把布局改成 `[E,G,R]=[2,2,256]`，并补上 `groups [[1,3],[2,4]]`。同样四个值只换位置。手机把完成后的例子缩写为 `1,2|3,4 → 1,3|2,4`，数值不变。
- `w2_weight_scale_inv` 使用相同的 dtype 和轴规则。输入 `[2,256,1]` 只有一个 group，所以输出是 `[2,1,256]`，row 的顺序不变。
- 蓝色每次只标一个加载或 scale 操作。末相和 reduced-motion 都保留两条打包权重记录、两组权重 scale 的前后形状、顺序例和输入 scale 最大值的交棒。

### 公式 + 符号表

对一个 expert，令 $S_{r,g}$ 表示输出 row $r$、scale group $g$ 的已加载权重 scale。固定实现的交错操作得到 $I$：

$$I_{g,r}=S_{r,g},\qquad S\in\mathbb{R}^{R\times G},\quad I\in\mathbb{R}^{G\times R}$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $S_{r,g}$ | 一个 expert 中 row $r$、group $g$ 的已加载 scale | 权重 scale 栏 |
| $I_{g,r}$ | 交错后的同一个 scale | `interleave_scales` 和顺序例 |
| $R$ | 一个 expert 投影的输出 row 数 | 两个构造投影都为 256 |
| $G$ | row 轴上的 scale group 数 | `w13` 为 $256/128=2$；`w2` 为 $128/128=1$ |

### 代入图上的数

| 记录 | 构造的加载值 | 后处理结果 |
|---|---|---|
| `w13_weight`、`w2_weight` | `[2,256,128]` 和 `[2,256,64]` 的打包 int8 值 | dtype 和形状不变，值只装入一次，不重新打包 |
| `w13_weight_scale_inv` | `float32 [2,256,2]` | `bfloat16 [2,2,256]`，row 和 group 轴交换 |
| 顺序例 | rows `[[1,2],[3,4]]` | groups `[[1,3],[2,4]]` |
| `w2_weight_scale_inv` | `float32 [2,256,1]` | `bfloat16 [2,1,256]`，单 group 保持行序 |

顺序例只演示位置变化，不是实测 checkpoint scale。

**本步不画：**两个输入 scale 张量及其数值。它们保持已装入、未处理，交给第 5 步。

### 出处与边界

实现出处全部固定为 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`：

- `python/sglang/srt/model_loader/loader.py:1134-1169` 先调用 `model.load_weights`，再调用 `postprocess_weights`；`loader.py:1185-1195` 对带量化方法的每个模块调用 `process_weights_after_loading`。
- `python/sglang/srt/layers/quantization/w4afp8.py:112-128` 给出 `interleave_scales` 的 reshape 和轴交换。最后一维小于四时 alignment 为一，对应图上的 row→group 规则。
- `python/sglang/srt/layers/quantization/w4afp8.py:257-270` 把两个权重 scale 转成 BF16 并交错排列。同一个函数处理输入 scale 的部分归第 5 步。

**不在本步深入展开：**checkpoint 文件迭代和 weight-loader 回调、数值转换误差、dispatcher 的 dtype 设置、执行元数据、`apply`、CUTLASS、DeepEP、其他量化格式和性能。本例没有读取真实 checkpoint，也没有运行模型、kernel 或 GPU。

### 接下来

第 5 步保留打包权重和备好的权重 scale，只对两个已装入的输入 scale 张量使用另一条规则：各留一个 FP32 全局最大值。

## 第 5 步 · 每个输入 scale 张量只留一个 FP32 最大值

> **一句话：** 两个已装入的输入 scale 张量分别通过全张量最大值，变成 `float32 [0.75]` 和 `float32 [0.5]`。

### 图上是什么

- 顶部记录保留第 4 步的结果：六个参数已装入，两个权重 scale 已备好，打包权重不变。本步从两个输入 scale 张量已装入的状态开始，不重复加载或交错。
- 构造的 `w13_input_scale` 形状为 `[2,2]`，值为 `[[0.25,0.5],[0.75,0.125]]`。第一个处理相取两个 expert 和 gate/up 两项中的最大值，得到 `max = 0.75` 和 `FP32 [0.75]`。
- 构造的 `w2_input_scale` 形状为 `[2]`，值为 `[0.5,0.25]`。第二个处理相使用同一个全张量规则，得到 `max = 0.5` 和 `FP32 [0.5]`。
- 手机为了放下数组只省略小数点前的零。手机和桌面都写明 max 覆盖整个张量。蓝色每次只标一个输入张量。末相和 reduced-motion 都保留两个输入数组、两个最大值、两个单值输出和 `apply` 交棒。

### 公式 + 符号表

$$A_{13}=\max_{e,j}x_{e,j},\qquad A_2=\max_e y_e$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $x_{e,j}$ | expert $e$ 的 gate/up 第 $j$ 项 `w13` 输入 scale | 构造的 $2\times2$ 数组 |
| $y_e$ | expert $e$ 的 `w2` 输入 scale | 构造的两项数组 |
| $A_{13},A_2$ | 每个完整输入 scale 张量归成的一个 FP32 最大值 | 两条结果行 |
| $e$ | expert 下标 | 构造值有 $E=2$ |
| $j$ | `w13_input_scale` 内的 gate 或 up 项 | 构造数组的两列 |

### 代入图上的数

| 记录 | 构造的加载值 | 后处理结果 |
|---|---|---|
| `w13_input_scale` | `[[0.25,0.5],[0.75,0.125]]`，形状 `[2,2]` | $\max(0.25,0.5,0.75,0.125)=0.75$，再得到 `float32 [0.75]` |
| `w2_input_scale` | `[0.5,0.25]`，形状 `[2]` | $\max(0.5,0.25)=0.5$，再得到 `float32 [0.5]` |

输入数组是构造值。这六个输入 scale 都能在 BF16 中精确表示，所以图上最大值没有隐藏舍入选择。

**图外推导：**全零输入 scale 张量会得到 `FP32 [0]`。本例构造了 `E=2`，所以输入非空。固定实现的 `.max()` 没有空输入默认标量；空张量会报错，不会得到 `[0]`。

### 出处与边界

实现出处全部固定为 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`：

- `python/sglang/srt/layers/quantization/w4afp8.py:271-284` 对每个输入张量取全局最大值，转成 FP32，再各存成与 `w2_weight` 同设备的一元素 Parameter。
- `python/sglang/srt/layers/quantization/w4afp8.py:257-270` 已在第 4 步备好权重 scale。旧文章按 expert 聚合、输入 scale 保持 BF16 的说法不符合这份固定实现。

**不在本步深入展开：**调用方如何处理空张量、数值转换误差、dispatcher 的 dtype 设置、执行元数据、`apply`、CUTLASS、DeepEP、其他格式和性能。本例没有读取真实 checkpoint，也没有运行模型、kernel 或 GPU。

### 接下来

第 6 步在同一个层上调用 `apply`，把打包权重和四个备好的 scale 张量用于一次标准 MoE 计算。

## 第 6 步 · `apply` 执行标准 MoE 计算

> **一句话：** 一个 token 和它的 top-2 路由与六份备好的张量一起进入 `cutlass_w4a8_moe`，最后由 `StandardCombineInput` 带回一行 BF16 hidden states。

### 图上是什么

- 顶部记录保留第 5 步的六份备好张量：两个打包 int8 权重、两个 BF16 权重 scale，以及 FP32 输入 scale `[0.75]` 和 `[0.5]`。左侧的备好记录栏再列出它们的身份，打包形状仍是 `[2,256,128]` 和 `[2,256,64]`。手机把同一批记录缩写为 `w13,w2: int8`、`w scales: BF16` 和 `in: FP32 .75,.5`。
- `StandardDispatchOutput` 提供构造输入：一个 BF16 token，形状为 `[1,256]`。它的前三个值是 `[1,0,-1]`，其余都是零。`topk_ids=[0,1]` 选中两个本地 expert，`topk_weights=[0.25,0.75]` 给出它们的合成权重。Ch. 29 Steps 2、4–6 已经讲过路由、expert 计算和加权合成，本例沿用这条标准路径。
- `apply` 把 token、路由和六份备好的张量交给 `cutlass_w4a8_moe`。先做 top-2 展开和静态量化，使用 `w13_input_scale=[0.75]` 得到 FP8 gate/up 输入。后续操作按调用顺序出现：gate/up GEMM、`SiLU(gate) × up` 加静态 FP8 量化、down GEMM，以及加权合成 `1 ×（0.25 × expert-0 行 + 0.75 × expert-1 行）`。与 dispatch 记录分开，`moe_runner_config` 为这次合成提供 `routed_scaling_factor=1`。CUTLASS 是执行这些矩阵乘法的 GPU 库。
- 一个 token 选中两个 expert，因此先得到两个 expert 行。gate/up 输入是 FP8 `[2,256]`，`c1` 是 BF16 `[2,256]`。中间值 `q` 是 FP8 `[2,128]`，`c2` 是 BF16 `[2,256]`。两行合成后得到 BF16 `output [1,256]`。`StandardCombineInput` 包装这次输出，`StandardDispatcher.combine` 再取出其中的 hidden states，交给模型的前向路径。蓝色每次只标一个新增操作。末相和 reduced-motion 都保留输入包装、六份备好张量、全部操作、加权算式和完整的消费者链。

### 公式 + 符号表

$$R=M\times T=1\times2=2,\qquad K=H=256,\qquad N=I=128$$
$$\operatorname{shape}(x)=[M,K],\quad \operatorname{shape}(gateup\_input)=[R,K]\ \mathrm{FP8}$$
$$\operatorname{shape}(c_1)=[R,2N]\ \mathrm{BF16},\quad \operatorname{shape}(q)=[R,N]\ \mathrm{FP8}$$
$$\operatorname{shape}(c_2)=[R,K]\ \mathrm{BF16},\quad \operatorname{shape}(output)=[M,K]\ \mathrm{BF16}$$
$$output=1\times(0.25\,c_2^{(0)}+0.75\,c_2^{(1)})$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $M$ | 进入这次 apply 调用的 token 数 | 构造值 1 |
| $T$ | 每个 token 选中的 expert 数 | `topk_ids=[0,1]`，所以 $T=2$ |
| $R$ | 最后合成前的 token-expert 行数 | $M\times T$ |
| $K$ | hidden 宽度 | 第 1 步的 $H=256$ |
| $N$ | 每个分区的 intermediate 宽度 | 第 1 步的 $I=128$，TP 为 1 |
| $x$ | BF16 输入 hidden states | 构造的 token 记录 |
| $c_1$ | gate/up GEMM 的 BF16 结果 | 第一个 CUTLASS grouped GEMM |
| $q$ | SiLU·mul 和静态量化后的 FP8 中间值 | 使用 `w2_input_scale=[0.5]` 的操作 |
| $c_2$ | 每个 expert 行的 down GEMM BF16 结果 | 第二个 CUTLASS grouped GEMM |
| $c_2^{(e)}$ | 本地 expert $e$ 产生的 `c2` 行 | `topk_ids=[0,1]` 和两个 expert 行 |
| $output$ | 合成后的一行 BF16 hidden states | `post_reorder_for_cutlass_moe`，再交给 `StandardCombineInput` |
| 0.25、0.75 | expert 0、1 的合成权重 | 构造的 `topk_weights` |
| 1 | 加权和再乘的 `routed_scaling_factor` | `w4afp8.py:336` |

### 代入图上的数

| 阶段 | 形状和 dtype 推导 | 结果 |
|---|---|---|
| 输入 token | $[M,K]=[1,256]$ | BF16 `x [1,256]` |
| 展开并静态量化 | $[R,K]=[1\times2,256]$ | BF16 `x [1,256]` 加 FP32 `[0.75]`，得到 FP8 `gateup_input [2,256]` |
| gate/up GEMM | $[R,2N]=[2,2\times128]$ | BF16 `c1 [2,256]` |
| SiLU·mul 和静态量化 | $[R,N]=[2,128]$ | FP8 `q [2,128]`，使用输入 scale `[0.5]` |
| down GEMM | $[R,K]=[2,256]$ | BF16 `c2 [2,256]` |
| 合成 | $1\times(0.25\,c_2^{(0)}+0.75\,c_2^{(1)})$ | BF16 `output [1,256]` 装进 `StandardCombineInput`；`StandardDispatcher.combine` 返回其中的 hidden states |

前三个输入值让输入记录保持具体。本步只推导形状、dtype、生产者和消费者，不编造必须运行 kernel 才能得到的 hidden states 数值。

### 出处与边界

实现出处全部固定为 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`：

- `python/sglang/srt/layers/quantization/w4afp8.py:302-338` 读取 `dispatch_output.hidden_states` 和 `topk_output`，把两个权重和四个 scale 传给 `cutlass_w4a8_moe`，再返回 `StandardCombineInput(hidden_states=output)`。`routed_scaling_factor or 1.0` 给出本例的系数 1。
- `python/sglang/srt/layers/moe/cutlass_w4a8_moe.py:44-85` 定义函数及其输入、输出 dtype。`cutlass_w4a8_moe.py:126-182` 推导 `m`、`k`、`n` 和 `topk`，分配 FP8 gate/up 输入并重排输入。
- `cutlass_w4a8_moe.py:201-247` 分配 BF16 `c1` 和 `c2`，执行两个 grouped GEMM，再用传入的静态 scale 对 `SiLU(gate) × up` 的结果量化，得到 FP8 `intermediate_q`。`cutlass_w4a8_moe.py:250-265` 用 `empty_like(a)` 分配 `output`，再按 `topk_weights` 和 `routed_scaling_factor` 合成 expert 行。
- `python/sglang/srt/layers/moe/token_dispatcher/standard.py:298-316` 定义 `StandardDispatchOutput` 输入，并在 `combine` 中取出 `StandardCombineInput` 的 hidden states。`python/sglang/srt/layers/moe/fused_moe_triton/layer.py:1832-1846,1893-1906` 展示 `run_moe_core` 调用 `quant_method.apply`，再由 dispatcher 的 `combine` 消费结果。

**不在本步深入展开：**GEMM 数值结果、stride、expert offset、problem size、重排映射、`a1_scale` 或 `a2_scale` 为 null 的回退、`apply_router_weight_on_input`、DeepEP normal 和 low-latency 路径、其他量化格式、精度和性能。本例传入静态 scale，所以走图上的非 null 分支。本例没有读取 checkpoint，也没有运行模型、kernel 或 GPU。

### 接下来

第 7 步在同一个层上回顾这些记录，把打包存储账、方法选择、参数准备和 `apply` 接到 hidden states 的消费者。

## 第 7 步 · 同一层从打包存储到 hidden states

> **一句话：**六张卡留住各步结果，把直接 W4 账接到 `StandardDispatcher.combine` 返回的一行 BF16 hidden states。

### 图上是什么

- 持续显示的 `mlp.experts` 记录标明回顾的是同一个构造层。六张编号卡按第 1～6 步排列。每张卡先等待结果，再得到自己的字段，并保留下一张卡变化时仍可读的结果。蓝色只标当前加入的卡。
- 第 1 张卡保留第 1 步的目标账：`w13 + w2 = 65,536 + 32,768 = 98,304 B = 96 KiB`，比 BF16 参照少 75%。这是直接分配的目标，不是运行时执行的 BF16 转换。
- 第 2 张卡让 `mlp.experts` 使用标准 MoE 路径的 `W4AFp8MoEMethod`，读取 checkpoint 的静态 scale。第 3 张卡注册两个打包权重和四个 scale 槽：空权重、为零的权重 scale 和为一的输入 scale。
- 第 4 张卡装入六个参数，不重新打包 int8 权重。后处理留下两个 BF16 权重 scale 张量，形状为 `w13 [2,2,256]` 和 `w2 [2,1,256]`。第 5 张卡保留全张量最大值 FP32 `[0.75]` 和 `[0.5]`，凑齐 `两个权重 + 两个权重 scale + 两个输入 scale = 六份备好的张量`。
- 第 6 张卡对 `topk_ids=[0,1]` 调用 `apply`，再按 `1 ×（0.25 × E0 + 0.75 × E1）` 合成两个 expert 行，得到 BF16 `[1,256]`。最后的记录先把结果装进 `StandardCombineInput`，再由 `StandardDispatcher.combine` 把这些 hidden states 交回模型的前向路径。
- 手机用较短标签保留同样六条记录。末相和 reduced-motion 都保留全部结果与消费者链，不再有等待实现的卡。

### 公式 + 符号表

$$B=B_{13}+B_2=65{,}536+32{,}768=98{,}304\ \mathrm{B}=96\ \mathrm{KiB}$$
$$P=2\ \mathrm{weights}+2\ \mathrm{weight\ scales}+2\ \mathrm{input\ scales}=6\ \mathrm{prepared\ tensors}$$
$$output=1\times(0.25\,c_2^{(0)}+0.75\,c_2^{(1)}),\qquad \operatorname{shape}(output)=[1,256]\ \mathrm{BF16}$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $B$ | 两个直接 W4 分配的打包负载 | 第 1 步 |
| $B_{13}$ | `w13_weight` 的打包负载，65,536 字节 | 第 1 步的 `w13` 记录 |
| $B_2$ | `w2_weight` 的打包负载，32,768 字节 | 第 1 步的 `w2` 记录 |
| $P$ | `apply` 使用的备好张量数 | 第 3～5 步的两个权重、两个权重 scale 和两个输入 scale |
| $c_2^{(e)}$ | 本地 expert $e$ 的 down GEMM BF16 行 | 第 6 步的两个 expert 行 |
| $output$ | 合成后的 BF16 hidden-state 行 | 第 6 步，再经 `StandardCombineInput` 和 `StandardDispatcher.combine` |
| 0.25、0.75 | expert 0、1 的合成权重 | 第 6 步构造的 `topk_weights` |
| 1 | 加权和再乘的 `routed_scaling_factor` | 第 6 步的 `moe_runner_config` |

### 代入图上的数

| 卡 | 保留的输入和操作 | 保留的结果 |
|---|---|---|
| 1 · 直接 W4 账 | $65{,}536+32{,}768=98{,}304$ 字节 | 96 KiB，比 BF16 参照少 75%；不做运行时转换 |
| 2 · config | `mlp.experts` 走标准 MoE 路由 | `W4AFp8MoEMethod`，静态 scale |
| 3 · `create_weights` | 两个打包权重和四个 scale 槽 | 加载前注册六个参数 |
| 4 · 加载和后处理 | 填入六个参数，不重新打包 int8 权重 | 两个 BF16 权重 scale 张量：`[2,2,256]` 和 `[2,1,256]` |
| 5 · 输入最大值 | 第 5 步的全张量最大值 | FP32 `[0.75]` 和 `[0.5]`；六份张量备好 |
| 6 · apply 和合成 | $1\times(0.25\,c_2^{(0)}+0.75\,c_2^{(1)})$ | BF16 `[1,256]` 装进 `StandardCombineInput`，再成为 hidden states |

**图外推导：**第 1 步用 BF16 参照算出 $(393{,}216-98{,}304)\div393{,}216=75\%$。第 5 步从 `[[0.25,0.5],[0.75,0.125]]` 和 `[0.5,0.25]` 算出两个最大值。这些早期输入不画在回顾卡上。

这些算式复用本章的构造记录，没有加入另一个 checkpoint，也没有编造 GEMM 数值结果。

### 出处与边界

第 7 步没有加入新的实现路径，只复用第 1～6 步固定到 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` 的出处：

- `python/sglang/srt/layers/quantization/w4afp8.py:77-105,132-211,257-338` 对应 config 路由、分配、加载后的 scale 准备和 `apply`。
- `python/sglang/srt/model_loader/loader.py:1134-1169,1185-1195` 给出先加载、再后处理的顺序。
- `python/sglang/srt/layers/moe/cutlass_w4a8_moe.py:126-182,201-265` 给出两个 GEMM、静态量化和加权合成。
- `python/sglang/srt/layers/moe/token_dispatcher/standard.py:298-316` 和 `fused_moe_triton/layer.py:1832-1846,1893-1906` 给出从 `StandardCombineInput` 到 `StandardDispatcher.combine` 的消费者链。

**不在本步深入展开：**另一条生命期、GEMM 数值结果、stride、expert offset、problem size、DeepEP、QAT、通用 PTQ、其他格式、精度和性能。本例没有读取 checkpoint，也没有运行模型、kernel 或 GPU。

### 接下来

本章到这里结束。检查这条标准 MoE 路径时，可以核对打包权重形状、两个 BF16 权重 scale 张量、FP32 输入 scale 最大值和 `[1,256]` 的消费者输出。没有链接后续教程步骤。
