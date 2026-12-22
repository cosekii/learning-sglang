## 第 1 步 · 直接分配打包槽，不做 BF16 转换

> **一句话：** SGLang 直接分配两个打包的 expert 张量；它们的 96 KiB 负载比 384 KiB 的 BF16 参照账少 75%。

### 图上是什么

- 本例固定 `E=2` 个本地 expert、`H=256` 个 hidden 值、`I=128` 个 intermediate 值，TP 和 EP 都为 1。`w13` 是合并的 gate/up 投影，`w2` 是 down 投影。这些尺寸只为手算构造，不是从 checkpoint 读出的。
- 左栏只是未量化的 BF16 参照账，不会变成右栏。右栏直接分配 W4 存储，所以没有 BF16→INT4 的转换箭头。
- 先给 `w13` 填入打包形状和字节数，再给 `w2` 填入打包字段。两笔独立合计分别是：BF16 参照 `262,144 + 131,072 = 393,216 B = 384 KiB`，直接打包 `65,536 + 32,768 = 98,304 B = 96 KiB`。最终少 288 KiB，即参照负载的 75%。图上没有从 BF16 到 W4 的连续转换账。
- `torch.int8` 只是存储容器。每字节装两个 INT4 编码，所以打包后的最后一维减半。蓝色只标当前分配的记录。末相和 reduced-motion 都保留两条记录、全部形状与算式、独立的参照与打包合计、少用部分和六步地图。Ch. 10 Steps 1、6 已经给出通用的 75% 比例和打包规则；本步把规则用于 W4AFp8 的直接分配。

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

第 4 步先跟随 `model.load_weights` 填入这些参数，再跟随 `process_weights_after_loading`：权重 scale 变成 BF16 并交错排列，两个输入 scale 则变成 FP32 标量最大值。当前的零和一只是加载前状态。
