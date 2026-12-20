## 第 1 步 · 先拒绝超额申报，再看 KV 为什么增长

> **一句话：** placement 在启动前拒绝 92 GiB 申报；KV 复用旧 attention 结果、随 token 增长并汇总所有未结束请求，然后才看另一个构造卡的预算拆分。

### 图上是什么

- 上面板是 `test_placement.py` 的失败单元测试，中间面板和下面长条分别是两个独立构造例。它们不是同一份配置的三个时刻。上面板展示测试里 `preprocess` 和 `thinker` 两个 stage 汇总后的数值，没有逐个画出申报。
- 第一相给出单元测试输入：80 GiB 卡、0.90 比例和 20 GiB reserve。`spawn` 表示启动 worker 进程，reserve 表示为 stage 预留的字节。`gpu_memory_fraction` 表示一种用途的字节数除以整卡字节数。
- 第二相得到 $0.90\times80+20=92$ GiB。申报超过整卡 12 GiB，所以 `validate_gpu_capacity()` 在 spawn 前拒绝。这不是生产事故或运行时 OOM。手机随后把刻度尺收成同一条拒绝记录。
- 第三相把 KV 例子收窄到一个 head，也就是一组 k、v 列。真实模型每层有许多这样的组。attention 是让第 101 个 token 使用旧 token 的模型操作。从第 101 个 token 出发的箭头指向橙色旧 KV 框，直接读取第 1～100 个 token 已保存的 key、value，不重算这些旧结果。
- 第四相把第 101 个 token 自己的 $k_{101}$、$v_{101}$ 加入同一份 cache。这一组 k、v 列从 100 份变成 $100+1=101$ 份。后面的 token 重复这次读取和追加。
- 第五相给出字节预算。live context 是仍在生成的请求。构造的 A、B 使用同一个模型，每 token 的 KV 都占 $b$ 字节，所以 101 个和 50 个 token 合计 $101b+50b=151b$。`不是固定 96 KB` 提醒读者：另一个模型的 Qwen 算例不能当成所有模型的通用值。
- 第六相引入另一个独立的 80 GiB 构造卡。第七相填入 60 GiB 蓝色权重，第八相把剩余 20 GiB 填成橙色 KV 预算，第九相用同一个总显存分别算出两项比例。蓝色表示权重，橙色表示保存的 KV 或其预算；第 101 个 token、它的箭头和上面的拒绝保持中性色。

### 代入图上的数

单元测试里，设整卡容量为 $C=80\,\mathrm{GiB}$，失败比例为 $f_f=0.90$，reserve 为 $R=20\,\mathrm{GiB}$：

$$D_f=f_fC+R=0.90\times80+20=92\,\mathrm{GiB}$$

$$O=D_f-C=92-80=12\,\mathrm{GiB}$$

对未结束请求 $c$，设它保存的 token 数为 $n_c$，其模型每 token 的 KV 字节数为 $b_c$。所有未结束请求的 KV 总量为：

$$K_{live}=\sum_{c\in\mathcal L}n_cb_c$$

每 token 字节数由模型结构决定，不是通用常数：

$$b_c=2L_cH_{kv,c}d_{head,c}e_c$$

开头的 2 表示 K 和 V。$L_c$ 是层数，$H_{kv,c}$ 是每层 KV head 数，$d_{head,c}$ 是每个 head 保存的数值个数，$e_c$ 是每个数值的字节数。没有未结束请求时，$K_{live}=0$；某个请求有 $n_c=0$ 时，它贡献 0。

构造的 A／B 使用同一个模型，所以 $b_A=b_B=b$：

$$K_{live}=101b+50b=(101+50)b=151b$$

另一个构造卡例里，设权重占用为 $W=60\,\mathrm{GiB}$：

$$K_{card}=C-W=80-60=20\,\mathrm{GiB}$$

$$f_W=\frac{W}{C}=\frac{60}{80}=75\%,\qquad f_K=\frac{K_{card}}{C}=\frac{20}{80}=25\%$$

$$f_W+f_K=75\%+25\%=100\%$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $C$ | 每张教学卡的总显存 | 单元测试与另一个构造卡均为 80 GiB |
| $f_f$ | 单元测试的失败总比例 | 测试值：0.90 |
| $R$ | 同卡 stage 的 <code>total_reserve_<wbr>bytes</code> | 测试值：20 GiB |
| $D_f,O$ | 合并申报量及其超出量 | 92 GiB 和 12 GiB |
| $\mathcal L$ | 仍在生成的请求集合 | 本步 live context 定义 |
| $n_c$ | 请求 $c$ 保存的 token 数 | 构造值：A 为 101，B 为 50 |
| $b_c$ | 请求 $c$ 所用模型每 token 的 KV 字节数 | $2L_cH_{kv,c}d_{head,c}e_c$ |
| $K_{live}$ | 所有未结束请求的 KV 字节总量 | $101b+50b=151b$ |
| $W$ | 模型权重占用的显存 | 另一个构造例的 60 GiB |
| $K_{card}$ | 扣除权重后的 KV 预算 | 80 GiB 减 60 GiB |
| $f_W,f_K$ | 权重和 KV 预算各占整卡的比例 | 75% 和 25% |

单元测试的 90% 不是构造卡的 75% 权重比例。构造卡的减法只列权重和 KV，真实显卡还可能有 reserve 和其他占用。20 GiB 配置余量与 $K_{live}=151b$ 回答不同问题：前者是可用的空间，后者是这些空间里保存的 KV 数据量。

### 与 placement 的关系

`StagePlacementPlanner` 收集 GPU 上的 stage entry，`build_gpu_placement()` 把比例、KV 字节和 reserve 字节分别求和。`validate_gpu_capacity()` 把比例与 reserve 合并换算成字节；申报超过物理显存时，在 spawn 前抛错。

### 边界与出处

上面板的 90%、20 GiB reserve 和 80 GiB 卡来自公开单元测试。100→101 的 decode 两相、A／B 未结束请求和 60／20 GiB 构造卡都为方便口算而构造。图中没有测量模型 checkpoint、token 上限、`nvidia-smi` 读数或运行时 allocator。Learning SGLang 第 3 章第 6～7 步给出 KV 的读取与追加过程，第 3 章第 9 步用层数、KV head 数、head 大小和元素字节推导每 token 字节数。Learning SGLang 第 19 章第 4 步的 Qwen 96 KB 属于那个模型的结构，本步没有套用。

- <code>tests/unit_test/<wbr>pipeline/<wbr>test_placement.py:125-177</code>：80 GiB 卡、0.90 与 0.50 比例、20 GiB reserve 和 2 GiB KV。
- `sglang_omni/config/placement.py:73-104`：逐 stage 建立 GPU entry 并构造 placement plan。
- `sglang_omni/config/placement.py:124-174`：合并字节申报在 spawn 前的拒绝，以及 KV 独立下限检查。
- `sglang_omni/config/placement.py:252-286`：同卡 entry 的比例、KV 字节和 reserve 字节分别求和。

行号对应 <code>origin/main@<wbr>db7cbf39ccffde7f95b81c2dcc7da1b52a5c0bb6</code>。

### 接下来

第 2 步用同一 reserve 和同一张卡比较 50% 与 90%，并分开合并申报检查和 KV 池检查。

## 第 2 步 · 先汇总 stage 申报，再做两道容量检查

> **一句话：** placement 先汇总各 stage 的比例、reserve 和 KV 池，再分别检查合并申报量与 KV 总量是否装得下。

### 图上是什么

- 顶卡读取两个单元测试共用的两份申报。`preprocess` 在通过例中的比例是 0.50，在失败例中是 0.90，没有 reserve 或 KV。`thinker` 没有比例，有 20 GiB reserve 和 2 GiB KV 池。
- $f$ 是一个 stage 的用途比例，$F$ 是同卡比例总和，$R$ 是 reserve 总和，$K$ 是 KV 总和。$C$ 是整卡字节，$D$ 是合并申报量。未申报比例在求 $F$ 时按 0 处理。只有这个构造拆分把 $K$ 放进 $R$；其他配置可以只有 KV、没有 reserve，所以校验器始终独立检查 $K$。
- 第二相形成 $F=f+0$、$R=0+20$ 和 $K=0+2$，再给出一个构造的 reserve 拆分：18 GiB 非 KV 占用加 2 GiB KV，等于同一份 20 GiB reserve。非 KV 指 stage 的其他占用。测试给出 20 和 2，18 GiB 是推导出的教学算式，不是另一个源码字段。
- 第三相形成通过例长条，第四相形成失败例长条。蓝色是 $fC$，橙色是 20 GiB reserve，虚线是 80 GiB 物理上限。两条中性轨道都覆盖 0–92 GiB。蓝色段分别标 40 和 72 GiB，橙色段标 20 GiB。
- 两个测试都显示 $K=2\leq80$。这道独立的 KV 检查都通过，但不能抵消合并申报的失败。
- 最后一相是另一个公式构造。stage A 和 B 各申报 50% 加 20 GiB。图中保留两份输入和求和过程，再得到 $D=120$ GiB。它演示一次合并 placement 检查，不是两次先后 admission。

### 代入图上的数

设物理卡容量为 $C=80\,\mathrm{GiB}$。每个单元测试都先汇总两份 stage 记录：

$$F=f+0=f$$

$$R=0+20=20\,\mathrm{GiB}$$

$$K=0+2=2\,\mathrm{GiB}$$

构造的 reserve 拆分为：

$$R=R_n+K=18+2=20\,\mathrm{GiB}$$

合并申报只用 $F$ 和 $R$，不重复加入 $K$：

$$D=FC+R$$

当 $f=0.50$ 时：

$$D_p=0.50\times80+20=40+20=60\,\mathrm{GiB}$$

$$H=C-D_p=80-60=20\,\mathrm{GiB}$$

当 $f=0.90$ 时：

$$D_f=0.90\times80+20=72+20=92\,\mathrm{GiB}$$

$$O=D_f-C=92-80=12\,\mathrm{GiB}$$

独立的 KV 检查为：

$$K=2\leq C=80\,\mathrm{GiB}$$

另一个双 stage 构造例为：

$$F_c=0.50+0.50=1.00=100\%$$

$$R_c=20+20=40\,\mathrm{GiB}$$

$$D_c=F_cC+R_c=1.00\times80+40=120\,\mathrm{GiB}$$

$$O_c=D_c-C=120-80=40\,\mathrm{GiB}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $C$ | 教学卡的物理容量 | 测试 monkeypatch 的 80 GiB |
| $f$ | 一个 `preprocess` 的用途比例 | 配对测试中的 0.50 或 0.90 |
| $F$ | 同卡 stage 比例之和 | `build_gpu_placement()` 逐个加入已申报比例 |
| $R$ | 同卡 <code>total_reserve_<wbr>bytes</code> 之和 | `preprocess` 的 0 加 `thinker` 的 20 GiB |
| $K$ | 同卡 KV 字节之和 | `preprocess` 的 0 加 `thinker` 的 2 GiB |
| $R_n$ | reserve 里的其他 stage 占用 | 构造算式：$20-2=18$ GiB |
| $D$ | 换算到字节域后的合并申报量 | $FC+R$ |
| $H,O$ | 通过例余量和失败例超出量 | 分别与 80 GiB 上限相减 |
| $F_c$ | A/B 构造的比例总和；$R_c$、$D_c$、$O_c$ 是对应的 reserve、申报量和超出量 | 两个 stage 各申报 50% 加 20 GiB |

### 两道检查分别做什么

`build_gpu_placement()` 把比例、KV 字节和 reserve 字节分别汇总到三个字段。能取得设备物理字节数时，`validate_gpu_capacity()` 计算 `declared = total_fraction × total_memory_bytes + total_reserve_bytes`。存在 reserve 且合并申报超卡时，在 spawn 前抛错。

随后代码检查 `total_kv_cache_bytes` 本身是否超过整卡。即使没有 stage 声明总 reserve，KV 池之和仍有这个下限检查。若设备元数据不可用，物理容量检查会跳过。

### 边界与出处

申报及 60／92 GiB 对照来自公开单元测试。18 GiB reserve 拆分和 A/B 的 120 GiB 例子是构造算式，不表示生产事故、两次先后 admission 或运行时实测。TP 每 rank 记账和 replica 展开不在这张图里。

- <code>tests/unit_test/<wbr>pipeline/<wbr>test_placement.py:125-177</code>：两份 stage 申报、80 GiB 卡、0.90 与 0.50 比例、20 GiB reserve 和 2 GiB KV。
- `sglang_omni/config/placement.py:124-174`：合并字节申报、物理超卡错误和 KV 独立下限检查。
- `sglang_omni/config/placement.py:252-286`：逐 stage 遍历，以及同卡比例、KV 和 reserve 分别求和。
- `docs/basic_usage/mps_dp.md:62-69`：字节预算在 spawn 前校验，以及 KV bytes 与 token 上限互斥。

行号对应 <code>origin/main@<wbr>db7cbf39ccffde7f95b81c2dcc7da1b52a5c0bb6</code>。

### 接下来

第 3 步跟随一份 KV 字节申报进入 stage 工厂：它必须恰好交给一个 engine，不能被忽略，也不能被领取两次。

## 第 3 步 · 一份 KV 字节预算只能领取一次

> **一句话：** stage 工厂构建一个 SGLang engine 来运行模型并分配 KV 池；零领取在作用域退出时报错，第二次领取在调用处报错。

### 图上是什么

- 顶行先定义角色。stage 是运行单元，factory 是构建它的代码。SGLang engine 运行模型并分配一个 KV 池。KV cache 保存已经算过的 token key 和 value。教学申报为 `engine.kv_cache_bytes=2 GiB`。
- 有效启动面板按顺序跟随一次工厂作用域。第一相读取申报，第二相构建 SGLang engine。第三相在 engine 构造过程中领取一次申报，把标记改为 `consumed=true`，并把 2 GiB 交给这个 engine 的 KV 池。第四相退出作用域并检查 `consumed=true`，最后一相启动。
- 下面两幅面板是独立情况，不是有效启动之后的时刻。没有 engine 时，工厂结束也没有构建 engine。退出作用域读到 `consumed=false`，于是报未领取错误，不能启动。
- 第二个 engine 的情况里，engine 1 已领取申报并设置标记。工厂构建 engine 2 后，第二次 `consume()` 在调用处立即报错。橙色「没有第二个 KV 池」是被拒绝后的结果，不是又分配了一个池。
- 蓝色只标有效面板里的那一次成功领取，橙色只标两种启动错误，其余生命周期框保持中性。手机把同样五个事件压成紧凑行，并把两种情况并排；第二个 engine 的构建和领取失败在末相分行保留。三幅图讲启动配置传递，不是请求运行时把同一份 KV 给多个 engine 共用。

### 代入图上的数

设声明字节数为 $B=2\,\mathrm{GiB}$。实际消费的 engine 数为 $n$。

合法条件是：

$$n=1$$

合法消费量为：

$$D=nB=1\times2=2\,\mathrm{GiB}$$

两个教学错误分别是：

$$n=0\Rightarrow\text{unconsumed budget error}$$

$$n=2\Rightarrow\text{second consumption error}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $B$ | stage 声明的一个 engine KV 池字节数 | 教学构造的 2 GiB |
| $n$ | 同一作用域中尝试消费预算的 engine 数 | 三幅面板的 0、1、2 |
| $D$ | 合法时兑现的 KV 字节预算 | 一个 engine 乘 2 GiB |
| consumed | 预算是否已被 engine 构造点领取 | `StageKvBudget.consumed` |

图中拒绝 $n=2$ 不是在计算 $2B=4\,\mathrm{GiB}$ 后再比较物理卡，而是在第二次领取时立即阻止「一份声明、两份完整池」。

### 作用域怎样传递预算

stage worker 在 `stage_kv_cache_budget()` 里调用 stage 工厂。这个上下文把一份 `StageKvBudget` 放进 thread-local，只包住这一次工厂调用。工厂构建 stage 的运行对象；其中 SGLang engine 负责运行模型并持有 KV 池。

在 SGLang infrastructure 的 engine 构造点，`consume_stage_kv_cache_bytes()` 读取当前预算。第一次调用把 consumed 设为真，把申报字节交给 engine 配置器，由它用于这个 engine 的 KV 池。同一作用域里的第二次调用立即抛错，不会等第二个 engine 用同一份申报再算出一份完整池。

工厂调用结束时，上下文的 `finally` 清除 thread-local 里的当前预算。退出作用域时再检查保存记录里的 `consumed`。如果没有 engine 领取，就抛错，不能悄悄忽略这项配置保证。有效路径因此先完成读取 → 构建 → 领取一次 → 退出检查，再继续启动。

### 边界与出处

本步不展开 engine 怎样把字节数换算为 token 数，也不同时设置 `max_total_tokens` 与 `kv_cache_bytes`；文档明确二者在同一 stage 互斥。作用域不可嵌套，图中也未画这个额外错误分支。

- <code>sglang_omni/scheduling/<wbr>stage_kv_budget.py:20-31</code>：预算记录、consumed 标记和 thread-local。
- <code>sglang_omni/scheduling/<wbr>stage_kv_budget.py:34-64</code>：单次工厂作用域、禁止嵌套、finally 清理和零消费错误。
- <code>sglang_omni/scheduling/<wbr>stage_kv_budget.py:67-88</code>：首次消费与第二次消费错误。
- `docs/basic_usage/mps_dp.md:62-69`：每 stage KV 字节预算与 `max_total_tokens` 的互斥规则。

行号对应 <code>origin/main@<wbr>db7cbf39ccffde7f95b81c2dcc7da1b52a5c0bb6</code>。

### 接下来

第 4 步复制的是同卡 serving replica。权重可以通过 CUDA IPC 共享，但每个 replica 的 KV 池仍要单独预算。

## 第 4 步 · 共用权重不等于共用 KV 池

> **一句话：** 两个同卡副本通过逐 tensor 的 CUDA IPC handle 共用 CUDA 参数和缓冲区，同时保留两个私有的 30000-token KV 池。

### 图上是什么

- 两个面板都有同样两条请求路线：请求 A 进入 replica 0，请求 B 进入 replica 1。左侧 `weight_share=off` 保留两份教学 tensor P0、P1、B0 和两个私有 KV 池，作为计数对照。手机把左侧压成 `2 W + 2 KV`，共享面板仍保留每个机制行。
- W 表示已保存的模型权重。P0、P1 是两个 parameter 的教学名字，B0 是一个 buffer。第一相显示请求和虚线存储槽：leader 尚未加载 tensor，follower 尚未 alias。MOSS 示例配置用 `max_total_tokens=30000`，不用第 3 步的 `engine.kv_cache_bytes`，两种设置互斥。
- 第二相把 leader 的三个 tensor 框原位填蓝，这些存储留在 leader 旁的 GPU 上。第三相画出三个独立箭头，每个 tensor 一个。旁边明确写箭头是逐 tensor CUDA IPC handle 的符号，不是整个 checkpoint 只有一个 handle。handle 让 follower 打开 leader 为这个 tensor 保存的 GPU 存储。
- 第四相把每个 follower 标签从 `follower` 改成 `alias`，并填满三个框。每个共享 CUDA parameter 或 buffer 都通过赋值指向同一份 leader 存储，不是复制 checkpoint。箭头与 `alias = 同一个 W` 说明一起保留。
- 第五相建立两个独立的橙色 KV 池，各写 30000。两个池和两条请求状态都不做 alias。第六相显示 `1 W + 2 KV`、`2 W → 1 W` 和合计 60000 token 上限。
- 同一末相把 token 上限换成 backbone 的逻辑 K/V 字节。MOSS 主模型（叫 backbone）有 36 层，每层 8 个 KV head，每个 head 保存 128 个数。这个 BF16 例子里，K 和 V 两种 tensor 的每个数都占 2 B，所以一个 backbone token 占 144 KiB。一个 30000-token 池是 4.12 GiB，两个池四舍五入后是 8.24 GiB。这些合计不含分页对齐行、另一个 frame-local KV cache、graph 和请求状态。
- 蓝色色块表示权重及逐 tensor CUDA IPC handle，橙色色块表示私有 KV，虚线槽表示 tensor 尚未加载或 alias。手机末相仍保留 `leader GPU`、`per-tensor CUDA IPC` 和 handle 符号。W 是符号，不对应某个声称的 GB 数，所以图只得出「少一份 checkpoint 副本」，不声称节省固定字节或百分比。CUDA Graph 和 sampler state 也保持私有，但不另画成预算方块。

### 代入图上的数

设副本数 $N=2$，共享前权重副本数 $W_{off}=2$，共享后权重副本数 $W_{on}=1$：

$$S_W=W_{off}-W_{on}=2-1=1$$

私有 KV 池数仍为：

$$N_{KV}=N=2$$

每池 token 上限为 $T=30000$，两池合计上限为：

$$T_{all}=NT=2\times30000=60000\ \mathrm{tokens}$$

计算 backbone 的逻辑 K/V 时，设层数 $L=36$，每层 KV head 数 $H_{KV}=8$，每个 head 保存 $d=128$ 个数，BF16 每个数占 $s=2$ B。$s$ 前面的 2 表示 K 和 V 两份 tensor：

$$b_{MOSS}=LH_{KV}d\times2\times s=36\times8\times128\times2\times2=147456\ \mathrm{B}=144\ \mathrm{KiB\ per\ token}$$

一个池的可用 token 槽位保存：

$$B_{pool}=Tb_{MOSS}=30000\times147456=4423680000\ \mathrm{B}=4.119873\ldots\ \mathrm{GiB}\approx4.12\ \mathrm{GiB}$$

两个独立池保存：

$$B_{all}=NB_{pool}=2\times4423680000=8847360000\ \mathrm{B}=8.239746\ldots\ \mathrm{GiB}\approx8.24\ \mathrm{GiB}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $N$ | 同卡 serving replica 数 | MOSS 示例的 DP2 |
| $W_{off}$ | 不共享时的符号化权重副本数 | 两个 replica 各一份 |
| $W_{on}$ | 开启共享后的 checkpoint 存储份数 | 一个 leader 发布，一个 follower 映射 |
| $S_W$ | 少掉的 checkpoint 副本数 | 2 减 1 |
| $N_{KV}$ | 私有 KV 池数 | 两个 replica 各一个 |
| $T,T_{all}$ | 每池与两池合计 token 上限 | 30000，以及 2 乘 30000 |
| $L,H_{KV},d$ | backbone 层数、每层 KV head 数和每 head 数值个数 | 公开 checkpoint 的 `language_config` |
| $s$ | 每个 K/V 数值的字节数 | 本例 BF16：2 B |
| $b_{MOSS}$ | 每个 backbone token 的逻辑 K/V 字节 | $36\times8\times128\times2\times2=147456$ B |
| $B_{pool},B_{all}$ | 每池与两池的逻辑 K/V 字节 | token 上限乘 $b_{MOSS}$ |

$T_{all}=60000$ 是两个独立池上限的算术和，不是一个可让单请求连续使用 60000 token 的共享池。GiB 合计也保持同样的独立性，而且只计算 backbone 的逻辑 K/V。

### 实现细节 · 未画出

规划器只把同一 logical Process、同一物理 GPU 上的多个 replica 组成 sharing group。最低 replica index 成为 leader，其余成为 follower；TP process 被跳过。这些规划规则没有画成额外对象。

三个教学 tensor 只是实现中共享 CUDA tensor 的代表。leader 实际发布每个共享 CUDA parameter 和 buffer 的 CUDA IPC handle，不只这三个。follower 通过赋值把这些共享 tensor 指向 leader 的存储，而不是复制一份。KV cache、CUDA Graph 和 sampler state 保持私有；replica-private tensor 和非 CUDA tensor 按值传递，所以 caption 和箭头没有声称 checkpoint 里的每个 tensor 都做 alias。

follower 在附着前构造带 dummy 权重的同类 module tree，赋值时释放这些 dummy 存储。这两个操作没有画成额外对象或相位。

weight sharing 要求 process 中恰好一个 SGLang engine stage，并要求显式正整数 `max_total_tokens`。follower 在 KV profiling 前释放 dummy 权重，若再靠 profiler 推导 KV 上限，会把预算算得不稳定，所以启动前就拒绝缺少该上限的配置。

4.12 GiB 只计算 30000 个可用 backbone 槽位，不是所有分配字节。SGLang 的 K/V buffer 还多带一页行；MOSS 另有一个 frame-local KV cache，其大小取决于请求容量和 13 个局部位置。这两部分都不在舞台的逻辑 K/V 换算里，所以本图不声称算出了完整的进程显存总账。

### 边界与出处

本步不声称权重共享提高吞吐或改善调度；官方文档明确它节省显存，本身不改进调度。leader 必须比 follower 活得久，重启应成组进行。架构 allowlist、私有 tensor 审计、handle 生命周期和 graph capture 验证不在图中展开。

- <code>examples/mps_dp/<wbr>configs/<wbr>moss_local_h100_dp2.yaml:5-14</code>：MOSS Local 模型路径和 engine 的 30000-token 上限。
- `docs/cookbook/moss_tts_local.md:7-14`：Qwen3-4B backbone，以及 36 层、32 个 query head／8 个 KV head 的布局。
- [公开 MOSS-TTS-Local checkpoint 的 `config.json`](https://huggingface.co/OpenMOSS-Team/MOSS-TTS-Local-Transformer-v1.5/blob/main/config.json)：`language_config.num_hidden_layers=36`、`num_key_value_heads=8`、`head_dim=128` 和 `dtype=bfloat16`。
- <code>sglang_omni/models/<wbr>moss_tts_local/<wbr>sglang_model.py:47-64,101-112,155-196</code>：运行时用 `language_config` 构建 Qwen3 backbone。
- <code>sglang_omni/scheduling/<wbr>sglang_backend/<wbr>server_args_builder.py:91-100</code>：TP 和 PP 都为 1，所以每个 replica 持有每层全部 8 个 KV head。
- <code>sglang_omni/scheduling/<wbr>sglang_backend/<wbr>history_cut.py:221-225</code>：分配的 K/V buffer 多带一页行。
- <code>sglang_omni/models/<wbr>moss_tts_local/<wbr>local_transformer.py:132-153,169-205</code>：独立的 frame-local K/V 分配及其形状。
- <code>docs/basic_usage/<wbr>process_topology.md:234-276</code>：MOSS 同卡 DP2、30000 token、`--weight-share on` 和 leader/follower 的私有状态。
- <code>sglang_omni/pipeline/<wbr>weight_share.py:93-133</code>：同卡组、最低 index leader 和 follower 角色分配。
- <code>sglang_omni/pipeline/<wbr>weight_share.py:182-230</code>：candidate group 的收集与 TP 跳过。
- <code>sglang_omni/pipeline/<wbr>weight_share.py:233-287</code>：恰好一个 engine stage 和显式正 token 上限校验。
- <code>sglang_omni/utils/<wbr>ipc_weights.py:1-35</code>：CUDA IPC alias、私有 KV/graph/sampler 和生命周期约束。
- <code>sglang_omni/utils/<wbr>ipc_weights.py:658-746</code>：leader 逐 tensor 发布 handle 并原子导出。
- <code>sglang_omni/utils/<wbr>ipc_weights.py:939-997,1079-1265</code>：follower 附着、赋值代替复制和私有 tensor 处理。

行号对应 <code>origin/main@<wbr>db7cbf39ccffde7f95b81c2dcc7da1b52a5c0bb6</code>。

### 接下来

第 5 步打开 MPS。它管理同卡进程的执行附着，不改变前几步已经算出的显存申报。

## 第 5 步 · MPS 先共享执行，再管理接入

> **一句话：** 普通时间片让两个进程分开执行 kernel，MPS 允许它们重叠；同一物理 GPU 上两个合格进程触发 `mps=auto` 和一份 pipeline 租约。

### 图上是什么

本步只讲一个机制：谁能同时执行。`mps=auto` 模式名、候选规则和身份表说明运行时怎样设置这个机制，不是另外几个概念。

- **kernel** 是一次 GPU 工作。左边两幅图使用同一对进程 proc0、proc1，每个进程各有两个符号化 kernel 方块。普通时间片里，四个方块错开：先是 proc0 的 k0、proc1 的 k0，再是 proc0 的 k1、proc1 的 k1。这个机制示意一次只运行一个 kernel。
- 下一相保留同样的方块和宽度，改成 **MPS 重叠**。proc0 和 proc1 的 k0 共用位置，k1 也共用位置，表示 GPU 资源允许时，两个进程的 kernel 可以同时运行。横向位置只表示执行顺序；相同宽度不表示耗时，本图也不声称加速。
- 执行对比结束后，才出现 `mps=auto` 的接入设置。候选面板给出两个单卡、非 TP 进程，它们都使用 worker 本地的 `cuda:0`。另一个只有一个合格进程的情况不启用 MPS。随后 TP 在候选收集时被排除，本例没有 TP 进程进入候选集。这是这个 pipeline 的候选限制，不是说 CUDA MPS 有一条通用的 TP 规则。解析到两张物理 GPU 的进程会在任何租约之前被拒绝。
- 两个合格进程都解析到 `GPU-A`，它是一张物理 GPU 的教学代号。图上的 `2 ≥ 2` 达到 auto 下限，生成一个 physical plan。代码把这个对象叫作 `PhysicalMpsPlan`。
- 固定表分开四种身份。**process** 是 proc0、proc1 两个 worker。**CUDA ID** 是每个 worker 本地的设备序号 `cuda:0`，不是物理 GPU 的 UUID；候选行也在舞台上写明 worker 本地。**物理 GPU** 是它们共用的 `GPU-A`。**pipeline** 是一起启动的这组进程。**pipeline 租约**是 `L-A · 此 pipeline 一份`，跨两个 process 列只画一次，因为 pipeline 在这张卡上持有一份租约，不是每个进程各一份，也不表示独占整卡。
- pipeline 先取得租约，client 再加入。下一相显示每进程唯一的名牌 `t0`、`t1`，代码称之为 token。验证时再把 `t0 → proc0`、`t1 → proc1` 与 daemon 当前 client 对上，防止进程悄悄退回普通时间片。
- 蓝色表示 MPS 路线，橙色表示被排除的候选，灰色表示普通执行对照。底部保留 proc0 在第 3 步的 2 GiB KV 申报，租约前和验证后不变。MPS 改变执行共享，不改变这份申报或它的显存加法。

### 代入图上的数

构造顺序图给每个进程画两个符号化 kernel 方块，不给它们分配时间戳或耗时。

设 `GPU-A` 上的合格 client 数为 $N_c=2$，auto 的最小 client 数为 $N_{min}=2$：

$$N_c=2\geq N_{min}=2\Rightarrow\text{create one physical MPS plan}$$

另一个 auto 情况有 $N_c=1<N_{min}=2$，所以不创建 MPS plan。每张被管理的物理 GPU 对应一份 pipeline lease：

$$N_{lease}=1$$

proc0 的 KV 申报在租约前和验证后不变：

$$K_{before}=K_{after}=2\ \mathrm{GiB}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $N_c$ | 同一张物理 GPU 上的合格 client 数 | 主例为 2，另一个 auto 情况为 1 |
| $N_{min}$ | `mps=auto` 启用所需的 client 下限 | runtime 的 2 |
| $N_{lease}$ | 此 pipeline 在这张卡上的 MPS 租约数 | 每 UUID acquire 一次 |
| $K_{before},K_{after}$ | proc0 在租约前和验证后的 KV 申报 | 与第 3 步相同的 2 GiB 教学值 |

这里 $N_{lease}=1$ 不表示整台机器只能有一个 pipeline。文档说明多个 serve 可加入同一物理 GPU 的 daemon，各自持有所有权，最后一个离开时才退出 daemon。本图只画一个 pipeline。

### 模式边界 · 未画出

`on` 对一个合格 process 也可启用，但没有合格 physical plan、平台不支持或物理映射不完整时会硬报错。舞台只播放 `auto`，包括一个进程的替代情况，不在图上比较 `on`。

### 实现细节 · 未画出

启动过程逐 GPU acquire，若中途失败则按相反顺序 rollback 已取得的 lease。本图播放 `verify()` 里的名牌对照，但不播放 live-lease 检查、轮询或 PID 级快照，也不播放 rollback、关闭时的 client 清理或 daemon 生命周期。实现还排除显式的非零 worker CUDA 序号；本例只使用 `cuda:0`。

### 边界与出处

固定文档写明，普通 CUDA context 多数按时间片轮流，而 MPS 在资源允许时让不同进程的 kernel 并发。重叠是否改善某个负载必须测量，本步没有性能测量。pipeline edge 的传输路由不参与 MPS 资格判断。`CUDA_VISIBLE_DEVICES`、外部 MPS pipe 和手写 weight-share 环境变量等冲突配置也未展开。

- <code>docs/basic_usage/<wbr>mps_dp.md:21-49</code>：on/auto 规则、单物理 GPU 限制、worker 本地 CUDA ID 和按 UUID 共享 daemon。
- <code>docs/basic_usage/<wbr>mps_dp.md:71-97</code>：client 验证、watchdog、关闭与 dirty state。
- <code>docs/basic_usage/<wbr>mps_dp.md:322</code>：普通时间片，以及资源允许时并发的 MPS kernel。
- <code>sglang_omni/mps/<wbr>runtime.py:81-178</code>：TP 排除、物理 UUID 解析和多卡 process 拒绝。
- <code>sglang_omni/mps/<wbr>runtime.py:182-279</code>：按 UUID 分组、auto 的至少两个 client 和 physical plan。
- <code>sglang_omni/mps/<wbr>runtime.py:390-492</code>：事务式 acquire、回滚、client token 与 verify 所面对的对象。
- <code>sglang_omni/mps/<wbr>manager.py:125-255</code>：创建或加入 daemon，以及 pipeline 的 owner lease。
- <code>sglang_omni/mps/<wbr>manager.py:440-478,784-802</code>：当前 client 快照、逐 process token 对照和接入验证成功条件。

行号对应 <code>origin/main@<wbr>db7cbf39ccffde7f95b81c2dcc7da1b52a5c0bb6</code>。

### 接下来

第 6 步换一种省显存方法：不再同卡增加 replica，而让 AuK 的三个组件依次唤醒，只保留当前需要的一份在 GPU 上。

## 第 6 步 · AuK 用串行换入换出减少同时常驻

> **一句话：** 两个 RUN 从同一个 VAE 常驻、结果已生成的初态开始：交付和空闲取消都先释放 A 再让 B 进入，计算中取消则要等设备同步后才释放。

### 图上是什么

- AuK 是本例文字生成语音的模型。顶行写着 `text → conditioning → DiT → VAE → audio`。conditioning 准备请求，DiT 生成 latent 声音数据，也就是尚未变成音频的数据，VAE 再把这些数据变成音频。
- serial offload 把组件权重移出 GPU，需要时再恢复，不把计算交给 CPU。
- 图中分开四层。底行声明 batch、replica 和 TP 限制。coordinator 面板管理一个请求对这条 AuK offload 路线的所有权。GPU 行标出当前执行，三行组件标出各自常驻状态。
- 每行组件标出构造权重：$C_{conditioning}=2$ GiB、$C_{DiT}=6$ GiB、$C_{VAE}=1$ GiB。这些值方便口算，不是 AuK checkpoint 的实测大小。
- 构造最后注册 DiT，所以开场在 A 请求开始前显示 DiT 常驻。coordinator 随后把这条 AuK offload 路线交给 A，先让 DiT 休眠，再允许 conditioning 唤醒。B 等待时保持橙色，不能替换 A 的常驻组件。所有权不包括物理 GPU。
- 接着五相依次执行 `conditioning.wake()` → `conditioning.sleep()` → `DiT.wake()` → `DiT.sleep()` → `VAE.wake()`。蓝色表示一件组件常驻 GPU，灰色表示组件休眠并把副本留在 GPU 外。每次 sleep 和下一次 wake 之间，三件组件都在休眠。
- 下方的两种情况共用 0–9 GiB 组件刻度。并行例让三件组件都常驻：$2+6+1=9$ GiB。串行例只留最大的 DiT，占 6 GiB；另外 $2+1$ GiB 休眠。两条公式都加上同一个符号 `fixed`，表示其他 GPU 状态的字节，不给它指定大小。
- `VAE.wake()` 后，舞台从同一个初态分出两个独立的 RUN 面板。两边都以 VAE 常驻、结果已生成开始，不是一个请求里先后发生的两件事。手机把同样两个面板上下排列，不丢任何事件。
- RUN 1 保留成功交付链：`release_result(delivered=true)`，owner 从 A 变成无，B 进入，最后写着 `A · 已交付 · B 运行中`。
- RUN 2 保留没有计算时的另一种情况：`release_result(delivered=false)`，当前没有计算在跑，`cancel(A)` 立即释放，B 进入，最后写着 `A · 已取消 · B 运行中`。
- 最后一相补上另一种取消时机，同时保留两个 RUN：计算中先 `cancel(A)`，再经过 `finish + 设备同步 → 释放`。这里说明顺序，不给实测延迟。减少动画时直接跳到这一相，两个 RUN 及完整链条仍留在 transcript 里。

### 代入图上的数

组件数为 $C=3$。任意相位的常驻数为 $R_t\in\{0,1\}$，所以休眠数为：

$$S_t=C-R_t$$

wake 后 $R_t=1$，所以 $S_t=3-1=2$。sleep 和下一次 wake 之间 $R_t=0$，所以 $S_t=3-0=3$。

构造的字节对照里，设 $C_i$ 为一件组件的权重，$F$ 为两种情况都不变的其他 GPU 字节。并行峰值让三件组件都常驻：

$$P_{parallel}=\sum_i C_i+F=2+6+1+F=9+F\ \mathrm{GiB}$$

串行峰值只留最大的一件组件：

$$P_{serial}=\max_i(C_i)+F=\max(2,6,1)+F=6+F\ \mathrm{GiB}$$

组件显存因此减少：

$$P_{parallel}-P_{serial}=9-6=3\ \mathrm{GiB}$$

在任意一个独立的 RUN 里，路线 owner 数为 $O_t\in\{0,1\}$。两条链都显示 $O_A=1\rightarrow O_{none}=0\rightarrow O_B=1$：RUN 1 交付后释放 A，RUN 2 空闲取消后释放 A。一个常驻槽是 GPU 上放一件组件的空间，所以 B 等 A 释放路线，不能覆盖 A 的常驻组件。配置还固定：

$$B_{max}=1,\qquad N_{process}=1,\qquad TP=1$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $C$ | 参与 serial offload 的组件数 | conditioning、DiT、VAE 三件 |
| $R_t$ | 第 $t$ 相的 GPU 常驻组件数 | coordinator 的 <code>resident_<wbr>component</code> |
| $S_t$ | 第 $t$ 相的休眠组件数 | 3 减当前常驻数 |
| $O_t$ | 第 $t$ 相持有这条 AuK 路线的请求数 | coordinator 的 <code>owner_<wbr>request_id</code> |
| $C_i$ | 一件组件的构造权重 | conditioning 为 2 GiB、DiT 为 6 GiB、VAE 为 1 GiB |
| $F$ | 两种情况都不变的其他 GPU 字节 | 符号 `fixed`，不指定大小 |
| $P_{parallel},P_{serial}$ | 构造的并行与串行 GPU 峰值 | $\sum_i C_i+F=9+F$ 和 $\max_i(C_i)+F=6+F$ GiB |
| $B_{max}$ | offload 模式的 batch 上限 | 配置强制为 1 |
| $N_{process},TP$ | 进程副本数与张量并行度 | 配置强制都为 1 |

两件休眠只表示组件个数为 2。构造对照把组件显存从 9 GiB 降到 6 GiB，减少 3 GiB；但 $F$ 没有指定大小，真实组件权重也不同于教学值，所以不能据此声称总显存节省三分之二。

### 为什么所有权要留到结果交付

RUN 1 在终态结果交付后释放路线，RUN 2 在结果未交付时取消请求。RUN 2 这种情况没有计算在跑，所以取消会立即释放 owner。两个独立的 RUN 里，B 都只在 A 释放后进入。这条独占规则防止 B 在唯一的常驻槽里替换 A 的组件。

### 实现细节 · 未画出

`begin()` 让 conditioning 在已有 owner 时等待，并检查后续 stage 是否属于同一个 request 和预期 phase。`finish()` 推进 conditioning → auk_engine → decode → result，失败、取消或关闭则释放 owner。`claim_result()` 确认请求仍有所有权，`release_result()` 选择交付后释放或取消。

scheduler 在自己的 stream 上计算，随后调用 `torch.cuda.synchronize(device)`，再调用 finish。这个调用等待整块 CUDA device 上的工作，不只等待 scheduler stream。`switch()` 先让旧组件 sleep，清空 `resident_component`，再让下一组件 wake。`StageResidency.sleep()` 和 `wake()` 也在物理页操作前后做设备级同步。图中写出这些顺序，但没有动画播放同步耗时。

RUN 2 播放没有计算时的取消。最后两行写出另一种情况：若取消发生在计算中，`cancel()` 会标记 abort，`finish()` 在设备级同步后释放 owner。

### 权重来源 · 未画出

默认 `mmap` 权重源先把最终权重快照写入非 tmpfs 磁盘缓存，恢复时读取缓存分片的内存映射。`ram` 权重源则把恢复副本放在 host 内存，也就是 GPU 外的计算机内存。两种来源在图中都只用同一个休眠框表示，不比较字节数或速度。

### 边界与出处

serial offload 要求标准线性 pipeline、同一 CUDA GPU、同一 process、一个 process replica、TP1 和 batch size 1，并同时启用三个 GPU stage。`serial_offload_cache_dir` 选择上文所述的非 tmpfs 运行时权重缓存目录。2、6、1 GiB 组件权重和符号 `fixed` 是构造算式，不是 AuK 实测。换入换出耗时、host-copy 成本和性能收益需要测量，本章不给出。

舞台固定为没有参考音频的文字生成语音请求。有参考音频时，conditioning 可以先唤醒 VAE 来编码参考音频，再唤醒 conditioning。图中没有画这次额外切换。

- <code>docs/cookbook/<wbr>auk.md:1-21</code>：AuK 语音生成，以及 conditioning → DiT sampling → VAE decoding 流程。
- <code>sglang_omni/models/auk/<wbr>batch_compute.py:78-104,131-170</code>：可选的参考音频 VAE 切换、DiT sampling 和 VAE 音频解码。
- `docs/cookbook/auk.md:138-149`：serial offload 启动方式、单请求限制、VAE 常驻和权重来源。
- <code>sglang_omni/models/auk/<wbr>stages.py:129-149,205-270</code>：构造时的切换，以及最后注册 DiT 后保持常驻。
- <code>sglang_omni/models/auk/<wbr>config.py:29-34,112-185</code>：默认 `mmap` 权重源、共同启用、单卡同进程、单副本、TP1、batch1 和线性图校验。
- <code>sglang_omni/models/auk/<wbr>serial_offload.py:27-100</code>：owner、phase、等待、begin/finish 和阶段推进。
- <code>sglang_omni/models/auk/<wbr>serial_offload.py:103-172</code>：取消、结果交付释放、owner 清理和先 sleep 后 wake。
- <code>sglang_omni/models/auk/<wbr>offload_scheduler.py:37-69</code>：计算后的设备级同步，再 finish。
- <code>sglang_omni/scheduling/<wbr>stage_residency.py:78-168</code>：稳定地址、物理页暂停与恢复，以及 sleep／wake 的设备级同步。
- <code>sglang_omni/scheduling/<wbr>weight_cache.py:153-398</code>：非 tmpfs 运行时权重缓存、host RAM 副本和缓存分片的内存映射。

行号对应 <code>origin/main@<wbr>db7cbf39<wbr>ccffde7f<wbr>95b81c2d<wbr>cc7da1b5<wbr>2a5c0bb6</code>。

### 接下来

第 7 步把这六步用到的四层——declare、ownership、execution、residency——画成本章对象的一张地图。

## 第 7 步 · 回顾四层，再比较逐次测量

> **一句话：** thinker TP2 跨 GPU 4 和 5，每种 talker 摆法各用两次运行的 p90 求平均首音，1.241 秒差值不能指出内部哪段等待变了。

### 图上画了什么

- 一个紧凑网格始终留在台上作为回顾，分别是 `declare`、`ownership`、`execution`、`residency`，旁边压缩列出前面的例子。它们回答四个正交的问题，不是四选一。
- `declare`：启动前申报要多少——75% 和 25%、60 和 92 GiB、2 GiB KV。`ownership`：谁领取或持有——一个 engine、一份 pipeline 租约、先 A 后 B。
- `execution`：谁在 GPU 上跑——两个 MPS 进程、一次一件组件。`residency`：字节此刻在哪——一份 W 加两个 KV 池、常驻与休眠。
- 手机把四层回顾有意压成四个名称，早先例子的数值留在桌面版图解里。手机仍保留两种拓扑、全部四个逐次 p90、两个均值、差值和归因边界，并与 caption、控件处在同一阅读上下文。
- 第二相先定义角色和两种实测摆法。thinker 写回答 token，talker 把它们变成声音编码，code2wav 再把编码变成音频。各组件的显存装下后，本步比较这两种摆法的测量记录。此时还没有对照标题、标签、轨道或计时数值。
- thinker TP2 拆成 GPU 4 上的 half 0 和 GPU 5 上的 half 1，code2wav 在两幅图都留在 GPU 5。共用图里，talker 只与 GPU 4 的 thinker half 0 同卡，不是与未拆分的 thinker 同卡。独占图里，thinker TP2 和 code2wav 不动，talker 移到 GPU 2。
- 第三相显示共用摆法两次运行的 p90：2.697 和 2.663 秒，算出均值 2.680 秒，再在同一根 0–3 秒尺度上画出长条。第四相显示独占摆法的 1.463 和 1.415 秒，以及均值 1.439 秒。最后一相算出 `2.680 − 1.439 = 1.241 秒 ≈ 1.2 秒`。同卡标签写 `GPU 4 + THINKER HALF 0`，把测量对应到上方拓扑。
- 首音是返回给客户端的第一段声音。每次运行把本批请求的首音汇总成一个 p90，表示十个首音里九个在此时间内到达。舞台再把同一种摆法的两个 p90 求均值。这两个值不是两条请求的等待，也没有把所有请求合在一起另算一个 p90。同一次运行里的请求共用队列和环境，不能当作同样多的独立重复实验。公开记录来自 PR #1235 在 H200、同时 8 个请求下的测量，不是本章构造显存例的实测。

### 四层在代码里的落点

- 申报在配置里：`gpu_memory_fraction`、`engine.kv_cache_bytes` 或 `max_total_tokens`、`total_reserve_bytes`，以及 AuK 强制的 `max_batch_size=1`、单进程副本和 `tp_size=1`。
- 持有关系在运行时记录：`StageKvBudget.consumed`、pipeline 在每块 GPU 上的 MPS 租约、AuK coordinator 的 `owner_request_id`。
- 执行是 GPU 实际在跑的东西：MPS 在一张卡上交错两个进程的工作，offload scheduler 一次只跑一件常驻组件。
- 驻留是物理状态：leader 的 W 经 CUDA IPC 被 alias、KV 池私有；一件组件常驻，休眠组件的副本在运行时权重缓存里。

### 代入图上的数

舞台显示全部四个逐次 p90、两个均值和差值。每个均值使用同一种摆法的两次运行：

$$\bar t_{shared}=(2.697+2.663)\div2=2.680\ \text{s}$$

$$\bar t_{alone}=(1.463+1.415)\div2=1.439\ \text{s}$$

最后一相的差值是：

$$\Delta t=2.680-1.439=1.241\ \text{s}\approx1.2\ \text{s}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $\bar t_{shared}$ | talker 只与 GPU 4 的 thinker half 0 同卡时，两次运行 p90 首音的均值 | PR #1235 的两次放置实验 |
| $\bar t_{alone}$ | talker 独占 GPU 时，两次运行 p90 首音的均值 | PR #1235 的两次放置实验 |
| $\Delta t$ | 共用摆法的平均 p90 减去独占摆法的平均 p90 | 上面两个均值 |

### 边界与出处

四层回顾不引入新机制。拓扑复用第 13 章第 3 步的 PR #1235 摆卡，测量复用第 8 章第 1 步在 H200、同时 8 个请求下的公开记录。逐次汇总能证明的是两种摆法各自的均值及其算术差值，不能指出内部哪段等待变了，也不保证其他负载得到同样结果。这里不是本机实测。第 8 章第 8 步说明要怎样重测两种摆法并逐次记录，才能归因。

- `docs/cookbook/qwen3_omni/tuning.md:52-69`：H200 thinker-TP2 摆卡实验与首音测量。
- `sglang_omni/config/placement.py:73-119`：配置的比例和比例上限检查（declare）。
- <code>sglang_omni/scheduling/<wbr>stage_kv_budget.py:20-88</code>：预算申报和它的唯一领取者（declare 和 ownership）。
- <code>sglang_omni/mps/<wbr>runtime.py:81-279,390-492</code>：合格进程和 pipeline 的租约（ownership 和 execution）。
- <code>sglang_omni/models/auk/<wbr>serial_offload.py:27-172</code>：路线所有权和先 sleep 后 wake 的切换（ownership、execution 和 residency）。
- `sglang_omni/utils/ipc_weights.py:1-35` 与 <code>sglang_omni/scheduling/<wbr>stage_residency.py:78-168</code>：被 alias 的权重和常驻与休眠状态（residency）。

行号对应 <code>origin/main@<wbr>db7cbf39<wbr>ccffde7f<wbr>95b81c2d<wbr>cc7da1b5<wbr>2a5c0bb6</code>。

### 接下来

第 8 章第 1 步比较同一组汇总并回答摆卡问题：talker 独占 GPU 时平均 p90 首音是 1.439 秒，与 thinker half 0 同卡时是 2.680 秒。第 8 章第 8 步再说明这些逐次汇总为什么不能指出内部等待，以及要补怎样的逐次 A/B 记录。
