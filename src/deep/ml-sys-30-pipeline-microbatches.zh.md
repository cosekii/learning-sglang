## 第 1 步 · 先装下模型，再依次经过两段

**一句话。** 一张 16 GB 卡装不下这个构造的 26 GB 模型，所以两张卡各负责四层，再让请求组 A 依次经过。

### 图上是什么

- 显存例是构造值，不是实测。八层模型每层有 3 GB 权重，每张卡的上限是 16 GB。金色条表示权重，KV 是已存 token 历史，也是单独的一项显存。
- 一张卡要装 24 GB 权重和 2 GB KV，共 26 GB，装不下。随后出现第二个面板：每个 PP stage 负责四层，有 12 GB 权重和 1 GB KV，每卡合计 13 GB，装得下。
- 两条显存条都从零开始，共用 26 GB 的尺度。红线在两个面板里都表示同一个 16 GB 上限。拆分后的条标着 S0 = S1，因为两段的构造显存相同。手机上，详细显存条随后收成两行同样的 `26 > 16` 和 `13 ≤ 16` 算式，再出现网格。
- 随后网格解释 PP stage 是连续几层。GPU 0 负责第 1–4 层，GPU 1 负责第 5–8 层。A 是一组请求，slot 是一列时间，stage-slot 是一段的一格，激活是层输出。
- 时间片 1，stage 0 计算 A，stage 1 空闲。时间片 2，stage 1 计算 A，stage 0 空闲。最后有两格计算、两格空闲。A 必须先走 S0、再走 S1，但不同组可以重叠。

### 公式 + 符号表

$$W=Lw,\qquad K=Pk,\qquad T_{\mathrm{one}}=W+K,\qquad T_{\mathrm{stage}}=\frac{L}{P}w+k$$

$$C=P\times S,\qquad U=P,\qquad I=C-U$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $L$ | 模型层数 | 本构造例为八层 |
| $w$ | 每层权重 | 构造为 3 GB |
| $W$ | 总权重 | $Lw=24$ GB，不含 KV |
| $P$ | PP stage 数 | 两段：stage 0 和 stage 1 |
| $k$ | 每段 KV | 构造为 1 GB |
| $K$ | 总 KV | $Pk=2$ GB，与权重分开 |
| $T_{\mathrm{one}}$ | 一张卡需要的显存 | $W+K=26$ GB |
| $T_{\mathrm{stage}}$ | 拆层后每张卡需要的显存 | $(L/P)w+k=13$ GB |
| $S$ | A 穿过两段的时间片 | 两片 |
| $C,U,I$ | 总格数、有效计算格和空闲格 | 四格、两格和两格 |

### 代入图上的数

$$W=8\times3=24\ \mathrm{GB},\qquad K=2\times1=2\ \mathrm{GB}$$

$$T_{\mathrm{one}}=24+2=26>16\ \mathrm{GB},\qquad T_{\mathrm{stage}}=4\times3+1=13\le16\ \mathrm{GB}$$

$$C=2\times2=4,\qquad U=2,\qquad I=4-2=2$$

24 GB 权重预算不含 KV。显存数值和每段计算一片都是教学输入，不是实测。

### 说明

Pipeline parallelism（PP）把模型的连续几层划成 stage，让大模型可以分摊到更多设备。每段保存自己层的权重和 KV。这个例子只说明 PP 分摊显存的原因，不说 PP 是唯一办法，也不比较量化等其他部署选择。

PP stage 是同一个模型的一段，不同于 SGLang-Omni 的 runtime stage；后者可以是 thinker 或 talker 这样的处理部件。本章只有前向，不展开反向、训练日程、1F1B 或 virtual pipeline。

### 接下来

第 2 步让四组请求依次走完两段，不重叠计算，再数清整个基线的计算格和空闲格。

出处：`datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`，[zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html) §5.1–5.3，`course-material/eng/part3/Chapter4_Scaling-Out.md:132-165`、`course-material/ch/part3/第4章_横向扩展.md:132-165`。PP stage 与 Omni stage 的边界区别见 `src/components/viz/StagesSchedulers.svelte:24,165-227`。

## 第 2 步 · 不重叠：八个时间片

**一句话。** 构造的完全串行基线中，四组请求要走八个时间片。

### 图上是什么

- 顺序是 `A@S0 → A@S1 → B@S0 → B@S1 → C@S0 → C@S1 → D@S0 → D@S1`。S0 和 S1 是第 1 步的两个 PP stage。
- 每一相显示一个时间片。一个格子变蓝并出现组名，另一个 stage 的格子变灰。
- 两行各有八片，共十六个 stage 格。八格计算，八格空闲。
- 标题和脚注都说明这是完全串行的构造基线，不是说 SGLang 的正常 PP 调度器这样运行。

### 公式 + 符号表

$$T_{\mathrm{serial}}=M\times P,\qquad C_{\mathrm{serial}}=P\times T_{\mathrm{serial}},\qquad I_{\mathrm{serial}}=C_{\mathrm{serial}}-M\times P$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $M$ | 请求组数 | 四组：A、B、C、D |
| $P$ | PP stage 数 | 第 1 步的两段 |
| $T_{\mathrm{serial}}$ | 不重叠的时间片数 | $M\times P=8$ |
| $C_{\mathrm{serial}}$ | stage 格总数 | 两行乘八片 |
| $I_{\mathrm{serial}}$ | 空闲格 | 总格数减八份有效工作 |

### 代入图上的数

$$T_{\mathrm{serial}}=4\times2=8,\qquad C_{\mathrm{serial}}=2\times8=16,\qquad I_{\mathrm{serial}}=16-8=8$$

每组仍做第 1 步的两份有效工作，四组一共做八份。

### 说明

这条基线等当前组走完所有 stage，才让下一组开始，用来单独看不重叠的代价。后面只改变各组何时开始，不改变两段模型和每段一片的假设。

### 接下来

第 3 步把每一小组请求叫作 microbatch，让 A 进入 stage 1 时，B 进入 stage 0。

出处：`datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`，[zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html) §5.2，`course-material/ch/part3/第4章_横向扩展.md:142-150`。

## 第 3 步 · 从构造网格到真实 PP

**一句话。** 多个请求可以共用一个 decode batch；PP 循环启动当前工作、处理较早结果，再把当前激活交给下一段。

### 图上是什么

- microbatch 是一小份已有工作。网格里的 A、B、C 是构造 batch，不表示默认一请求占一格。
- 台上先用白话解释实现用词：`ScheduleBatch` 是一个 batch 和它的请求，`running_mbs` 保存 running batch，`mb_id` 是槽位号。本例是普通 decode，没有额外缓冲槽位。
- 第 1 片，stage 0 计算 A，stage 1 空闲。第 2 片，stage 0 计算 B、stage 1 计算 A。第 3 片，stage 0 计算 C、stage 1 计算 B。
- 真实 PP 面板随第 1 片出现，跟随两个 PP stage 中 stage 0 的 non-last 调度器。A、B 是已在运行的 decode batch。真实顺序是 A→B→A，所以第 3 片继续处理 A；C 只属于构造网格。
- `running_mbs[mb_id]` 恢复保存的 running batch。真实例中每个 `ScheduleBatch` 的 `reqs` 里有两个构造请求 ID。decode 为每个请求准备下一个 token。请求列表的结构来自真实实现。
- 动作行先启动当前 batch，再处理上一份 batch 的结果，最后发送当前 batch 的 proxy。第 1 片没有上一份结果。proxy 是交给下一 stage 的边界激活。launch 只启动 GPU 工作，不等它算完。末段发送 outputs，不执行这次 proxy 发送。
- 最后一相保留完整的 A→B→A 顺序，明确 C 只属于网格，再显示重叠结论和 D 的后续问题。减少动态效果时也显示同一条链。

### 公式 + 符号表

$$s=p+i,\qquad L_{\mathrm{PP}}=P+d,\qquad next=(mb\_id+1)\bmod L_{\mathrm{PP}}$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $i$ | 从 0 开始的 microbatch 编号 | A 是 0，B 是 1，C 是 2 |
| $p$ | 从 0 开始的 PP stage 编号 | S0 是 0，S1 是 1 |
| $s$ | 这组到这片的从 0 开始时间片编号 | 由 $p+i$ 推出 |
| $P$ | PP stage 数 | 第 1 步的两段 |
| $d$ | `pp_async_batch_depth` | 图上的无额外缓冲槽位，即 0 |
| $L_{\mathrm{PP}}$ | `pp_loop_size` | $P+d=2$ |
| $mb\_id$ | 当前 microbatch 槽位编号 | 0、1、再回到 0 |
| $next$ | `next_mb_id`，其较早结果将被处理的槽位 | $(mb\_id+1)\bmod2$ |

日程公式只用于图上的构造网格。循环下标只用于这个两段、depth 0 的例子。

### 代入图上的数

A 到 S1 时，$i=0,p=1$，所以 $s=1$，对应图上从 1 数起的第 2 片。B 到 S0 时，$i=1,p=0$，也得到 $s=1$，所以两组在第 2 片同时计算。C 到 S0 时，$i=2,p=0$，所以 $s=2$；同一片 B 到 S1 也有 $i=1,p=1,s=2$。

| 图上时间片 | `mb_id` | 当前 `ScheduleBatch.reqs` | 处理的上一份结果 | 发送的当前 proxy |
|---|---:|---|---|---|
| 1 | 0 | A：`[r1, r2]` | 尚无 | A |
| 2 | 1 | B：`[r3, r4]` | A | B |
| 3 | 0 | A：`[r1, r2]` | B | A |

这里 $L_{\mathrm{PP}}=2+0=2$。第 2 片用 `next_mb_id = (1 + 1) mod 2 = 0`，对应 A；第 3 片用 `(0 + 1) mod 2 = 1`，对应 B。

### 说明

**未画在台上：** `mbs[mb_id]` 接收 `batch_to_run`，`cur_batch` 读取这个已调度 batch。台上省略这些额外标识，只保留 saved batch 的实现桥。图上的普通 decode 和无额外缓冲槽位分别对应本例的非投机 decode 和 `pp_async_batch_depth=0`。

`ScheduleBatch.reqs` 是这个 batch 的请求列表，`batch_size()` 返回列表长度。没有 prefill batch 要运行时，`get_next_batch_to_run` 可以选择 running decode batch。decode 准备调用 `alloc_for_decode` 时使用 `token_per_req=1`。这就是多请求 decode。第 8 步独立的单请求例只排除同一请求尚未生成的未来 token，并不排除把不同的已有请求放进一批。

在固定实现中，这条非投机、depth 0 路径的 `_pp_exchange_outputs_before_forward` 返回 false。因此图上顺序是：当前 batch 调用 `_pp_launch_batch`，上一槽位调用 `_pp_process_batch_result`，当前 batch 再调用 `_pp_send_proxy_to_next_stage`。这次 proxy 发送受 `not self.pp_group.is_last_rank` 限制，末段走 output 路径。CPU 处理结果可以与当前 GPU 计算重叠。第 3 片复用 A 的 running 记录做下一次 decode，没有在图外让 A 结束或把新请求 C 接进来。构造网格仍不计通信时间，也不是实测 trace。

### 接下来

第 4 步加入 D，跟着这张构造日程走到最后一个 stage 的最后一片。

出处：`datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`，[zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html) §5.2–5.3，`course-material/ch/part3/第4章_横向扩展.md:148-150,163`；`sgl-project/sglang@9e29fd260f8b5ef8c5fca4d19b9599a46f1f4826`，`python/sglang/srt/managers/schedule_batch.py:390-395,645-649,1691-1692,1728-1731`、`python/sglang/srt/managers/scheduler.py:4723-4734`、`python/sglang/srt/managers/scheduler_pp_mixin.py:104-116,187-215,237-268,703-711`。

## 第 4 步 · 填入、重叠、收尾：五片

**一句话。** 四个 microbatch 五片走完，流水线开头和结尾各留一格空闲。

### 图上是什么

- stage 0 在第 1–4 片计算 A、B、C、D，第 5 片空闲。stage 1 第 1 片空闲，在第 2–5 片计算 A、B、C、D。
- 每一相加入完整一列。第 2–4 片里，两张 GPU 同时计算。
- 填入是开头，stage 1 要等第一份输入。收尾是末尾，stage 0 已没有下一组可送。
- 最后数出八格计算、两格空闲，共十个 stage 格。

### 公式 + 符号表

$$T_{\mathrm{pipe}}=M+P-1,\qquad C_{\mathrm{pipe}}=P\times T_{\mathrm{pipe}},\qquad I_{\mathrm{pipe}}=C_{\mathrm{pipe}}-M\times P$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $M$ | microbatch 数 | 四组：A 到 D |
| $P$ | PP stage 数 | 两段 |
| $T_{\mathrm{pipe}}$ | 理想流水线的时间片 | 第一组用 $P$ 片，之后每组加一片 |
| $C_{\mathrm{pipe}}$ | stage 格总数 | 两行乘五片 |
| $I_{\mathrm{pipe}}$ | 空闲格 | 总格数减八份有效工作 |

### 代入图上的数

$$T_{\mathrm{pipe}}=4+2-1=5,\qquad C_{\mathrm{pipe}}=2\times5=10,\qquad I_{\mathrm{pipe}}=10-4\times2=2$$

两格空闲是第 1 片的 stage 1 和第 5 片的 stage 0。第 2 步的八份有效工作都还在。

### 说明

在 `sgl-project/sglang@9e29fd260f8b5ef8c5fca4d19b9599a46f1f4826`，`event_loop_pp` 轮换 microbatch 槽位，接收 proxy tensor，启动 batch，处理结果，再把输出交给下一段。它的 `pp_loop_size` 是 `pp_size + pp_async_batch_depth`。实现用异步发送和同步接收保持 stage 顺序。这里的格子是简化的前向教学日程，不是这条循环的逐格实录。

### 接下来

第 5 步用同一尺度画出串行与流水线日程，推导理想耗时比和气泡百分比。

出处：`datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`，[zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html) §5.2，`course-material/ch/part3/第4章_横向扩展.md:150-157`；`sgl-project/sglang@9e29fd260f8b5ef8c5fca4d19b9599a46f1f4826`，`python/sglang/srt/managers/scheduler_pp_mixin.py:160-278,703-715`。

## 第 5 步 · 工作相同，理想耗时更少

**一句话。** 理想流水线把整批构造耗时从八片缩到五片，八份工作一份不少。

### 图上是什么

- 左右网格用相同格宽，也都有八份有效工作。t 是每段计算的一片时间。串行日程用 8t，流水线用 5t。
- A 用 2t 走完，B、C、D 各加 1t。`(4 + 2 − 1)t` 就从这张网格推出。
- 整批 makespan 从第一组开始算到最后一组完成。逐行出现的算式推出两种耗时和整批比值 `8t ÷ 5t = 1.6`。
- 最后两行用同样的两格空闲，换用两个分母。除以全部十个 stage 格得到 20%，除以八格有效工作得到 25%。
- 脚注限定两件事：1.6 比较整批，不表示单请求更快，也不是实测结果。

### 公式 + 符号表

$$T_{\mathrm{serial}}=MPt,\qquad T_{\mathrm{pipe}}=(M+P-1)t,\qquad R=\frac{T_{\mathrm{serial}}}{T_{\mathrm{pipe}}}$$

$$B_{\mathrm{capacity}}=\frac{I_{\mathrm{pipe}}}{C_{\mathrm{pipe}}},\qquad B_{\mathrm{work}}=\frac{I_{\mathrm{pipe}}}{MP}$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $M$ | microbatch 数 | 四组 |
| $P$ | PP stage 数 | 两段 |
| $t$ | 一段处理一组的时间 | 构造假设的一片 |
| $R$ | 串行 makespan 除以流水线 makespan | 整批耗时比，不是单请求延迟或 benchmark |
| $B_{\mathrm{capacity}}$ | 空闲占总 stage 容量的比例 | 空闲格除以全部 stage 格 |
| $B_{\mathrm{work}}$ | 空闲相对有效工作的比例 | 空闲格除以有效计算格 |

### 代入图上的数

$$T_{\mathrm{serial}}=4\times2t=8t,\qquad T_{\mathrm{pipe}}=(4+2-1)t=5t$$

$$R=\frac{8t}{5t}=1.6,\qquad B_{\mathrm{capacity}}=\frac{2}{10}=20\%,\qquad B_{\mathrm{work}}=\frac{2}{8}=25\%$$

两种耗时约去共同的 $t$。两种空闲比例都数同样的两格。20% 的分母是全部十个 stage 格，25% 的分母是八格有效计算，回答的问题不同。

### 说明

这次比较只改日程。权重、模型层、有效工作和每段一片的成本不变。通信、CPU 工作、kernel 效率和 stage 不均衡都不在计算内。这个比值只描述整批构造日程，不能预测真实服务加速，也不表示单请求延迟更低。

### 接下来

第 6 步让 stage 1 每组用两片，看较快的 stage 怎样再次等待。

出处：`datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`，[zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html) §5.2–5.3，`course-material/ch/part3/第4章_横向扩展.md:150-161`。

## 第 6 步 · 两段不一样快，又多出等待

**一句话。** stage 1 每组用两片时，stage 0 先算完，再等三片。

### 图上是什么

- 两张网格都是 A、B 两组，格宽相同。相等日程给每段每组一片；不均日程给 stage 1 每组两片。
- 第二相出现不均网格。stage 0 在第 1–2 片计算 A、B，第 3–5 片空闲。stage 1 在第 2–3 片计算 A，第 4–5 片计算 B。
- 相等网格有六格，四格计算、两格空闲。不均网格有十格，六格计算、四格空闲。
- 这些耗时都是构造值，不是模型实测，也不表示真实 stage 总差两倍。

### 公式 + 符号表

$$U=Gf+Gs,\qquad C=P\times T,\qquad I=C-U$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $G$ | 组数 | 两组：A、B |
| $f$ | 快段每组时间片 | stage 0 为一片 |
| $s$ | 慢段每组时间片 | 不均网格的 stage 1 为两片 |
| $U$ | 有效计算格 | 两段工作之和 |
| $T$ | 图中日程的时间片 | 相等为三片，不均为五片 |
| $I$ | 空闲格 | 总格数减有效工作 |

### 代入图上的数

不均网格里，stage 0 各用一片算完两组，stage 1 的两组各两片落在关键路径上：

$$T=1+2\times2=5,\qquad U=2\times1+2\times2=6$$

$$C=2\times5=10,\qquad I=10-6=4$$

其中三格空闲属于 stage 0，另一格是 stage 1 开头的填入空格。

### 说明

第 5 步的理想公式假设各段耗时相同。两段不一样快时，会在简单的填入和收尾之外增加等待。让各段耗时接近和增加 microbatch 都重要，但本章不推荐具体切层方案，也没有实测。

### 接下来

第 7 步回到第 5 步的 A–D 四组和每段一片的设置，把每组拆成两个 microbatch，再数清边界交接次数。

出处：`datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`，[zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html) §5.3，`course-material/ch/part3/第4章_横向扩展.md:159-165`。

## 第 7 步 · 更小 microbatch：气泡更少，交接更多

**一句话。** 八个半量 microbatch 把理想气泡时间减半，同时让固定交接翻倍；请求总工作量不变。

### 图上是什么

- 矩阵行是一个请求的矩阵工作中的一行，不是一个请求。构造激活大小为每个矩阵行 1 MB，这是教学输入，不是实测 tensor。蓝框是 microbatch，灰条是气泡时间。
- 本例回到第 5 步的 A–D 四组和每段一片的设置。第一条带有四个 microbatch，每个八个矩阵行。动画先在 A 原来的位置，从第四行和第五行之间拆开。A1 和 A2 保留 `4 + 4 = 8` 行、`4 MB + 4 MB = 8 MB`，再从 S0 送到 S1。当前交接数从四次变成五次。B、C、D 依次重复同样的拆分和交接，所以计数依次是 `4→5→6→7→8`。手机用一行紧凑文字保留每组算式和当前交接数。
- 完成后的图把四个原记录放在八份已交接的小份上方。每组拆分后都是 `4 + 4 = 8` 行，两种选择都是每段 `4×8 = 8×4 = 32` 个矩阵行。原来的四个箭头和小份的八个箭头是前后两种方案，不是同一日程里的十二次交接。
- 一次交接把一个 microbatch 的边界激活从 S0 送到 S1。原来的四次交接各带 8 MB，小份的八次交接各带 4 MB，总数都是 32 MB。拆分没有减少这份构造激活负载。
- 四组都拆分并交接后才出现收益。原日程有 2t 气泡时间和 5t 理想整批耗时。每个小份用 t/2，两格气泡合计 1t，九个半量时间片合计 4.5t。桌面的柱共用一把尺：50 px = 1t。手机省略柱，但保留同样的算式。
- 两种日程的有效计算都是 8t。理想整批耗时减少 0.5t，理想气泡时间减少 1t。
- 最后出现代价。每份矩阵工作从八行减为四行，固定交接从四次增为八次。桌面写出总成本模型 `5t + 4c` 对 `4.5t + 8c`；手机保留固定成本从 4c 增到 8c。c 是每个 microbatch 固定的调度与交接成本。小份可能用不满 GPU。c 和真实延迟都没有测量。

### 公式 + 符号表

$$R=Mr,\qquad B=Mra,\qquad N=M(P-1)$$

$$U=MP\tau,\qquad T=(M+P-1)\tau,\qquad I=P(P-1)\tau,\qquad C_{\mathrm{model}}=T+Nc$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $M$ | microbatch 数 | 先四个，后八个 |
| $P$ | PP stage 数 | 第 1 步的两段 |
| $r$ | 每个 microbatch 的矩阵行数 | 先八行，后四行 |
| $R$ | 每段行数 | 保持 $Mr=32$ |
| $a$ | 每行构造激活字节数 | 1 MB，不是实测 |
| $B$ | 越过 S0→S1 边界的激活负载 | 两种都是 $Mra=32$ MB |
| $N$ | 固定交接次数 | 每个 microbatch 越过一个边界一次 |
| $\tau$ | 每个 microbatch 的段耗时 | 原为 $t$，拆半后为 $t/2$ |
| $t$ | 原 microbatch 的段耗时 | 沿用第 5 步的构造单位 |
| $U$ | 两段的有效计算 | 两种都是 $MP\tau=8t$ |
| $T$ | 理想整批 makespan | $(M+P-1)\tau$ |
| $I$ | 两段合计的理想气泡时间 | $P=2$ 时为两格乘 $\tau$ |
| $c$ | 每个 microbatch 固定的调度与交接成本 | 构造单位，不是实测 |
| $C_{\mathrm{model}}$ | makespan 加固定交接成本 | 教学模型，不是延迟预测 |

### 代入图上的数

- 原方案：$M=4$、$r=8$、$\tau=t$、$N=4$、$ra=8$ MB，所以 $T=5t$、$I=2t$、$C_{\mathrm{model}}=5t+4c$。
- 半量方案：$M=8$、$r=4$、$\tau=t/2$、$N=8$、$ra=4$ MB，所以 $T=9\times t/2=4.5t$、$I=2\times t/2=t$、$C_{\mathrm{model}}=4.5t+8c$。

两种情况的 $R$ 都是每段 32 行，$B$ 都是 32 MB，$U$ 都是 8t。两段合计是 `2×32 = 64` 次行计算。原方案的有效计算是 `4 个 microbatch × 2 段 × t = 8t`，小份方案是 `8 × 2 × t/2 = 8t`。

### 图外推导 · 未画在台上

在这个成本模型里，只有 $4.5t+8c<5t+4c$，也就是 $c<t/8$ 时，小份方案的总成本更低。若 $c>t/8$，原方案更低。这里没有测出 c，所以不宣布真实赢家。算式还假设行数减半时，$\tau$ 也恰好减半；GPU 利用率下降会破坏这个理想缩放。

### 说明

这就是课程要求的收益与代价对照：重叠可以减少气泡，但更多调度和通信会增加等待，每次矩阵计算的并行工作也更少。32 行、每行 1 MB 和 c 都是构造账，不是 SGLang 默认值、激活测量或 benchmark 结果。

### 接下来

第 8 步判断哪些已有工作能组成 microbatch：已有请求或 prompt 分块，不是未来的 decode token。收尾把本步的气泡与交接权衡带进这些例子。

出处：`datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`，[zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html) §5.3，`course-material/ch/part3/第4章_横向扩展.md:159-165`。

## 第 8 步 · 用已有工作，不用未来 token

**一句话。** 流水线 microbatch 可以装已有请求或已有 prompt 分块，不能装 decode 尚未生成的 token。

### 图上是什么

- decode 面板是一个新构造的单请求例。t1 可以经过 S0 和 S1。t2 还是问号，因为它尚未生成，不能组成 microbatch。
- prefill 面板是另一个新构造例，输入是一个已有 prompt。每个已有分块就是一个 microbatch。p1 到 p4 四个分块都已存在，可以按第 4 步的五片日程前进。
- 蓝色表示已有工作。问号表示尚未生成的未来 token，不是灰色空闲格。prefill 网格里的灰点是填入和收尾的空闲格，也就是剩余气泡。
- caption 把剩余气泡定义为填入和收尾留下的空闲格。桌面收尾在同一行保留这个定义和第 7 步的代价：更小分块增加交接。手机用一行紧凑文字表达交接代价，并在 caption 保留气泡定义。p1–p4 没有新增分块大小、字节总量或实测延迟。
- 本章在这里结束，不留下后续问题，也不声称一个请求的 decode token 会更快。

### 公式 + 符号表

$$W_{\mathrm{prefill}}=\{p_1,p_2,p_3,p_4\},\qquad t_2\notin W_{\mathrm{available}}$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $W_{\mathrm{prefill}}$ | 新 prefill 例里的已有工作 | 图上的四个分块 |
| $p_i$ | 第 $i$ 个已有 prompt 分块 | 同一个 prompt 的构造分块 |
| $W_{\mathrm{available}}$ | 现在可以调度的工作 | 不含尚未生成的 token |
| $t_2$ | 下一个 decode token | 依赖 t1，尚未生成 |

### 代入图上的数

prefill 例有四个分块和两个 stage，沿用第 4 步的 $4+2-1=5$ 片。stage 0 在第 1–4 片计算 p1–p4，stage 1 在第 2–5 片计算它们。这里没有计时或测加速。

### 说明

自回归 decode 必须先生成当前 token，才能计算下一个。它可以重叠不同的已有请求，不能使用同一请求未来的 token。长 prefill 已有完整 prompt，所以 SGLang 能把它分块，让同一请求的不同分块在不同流水线节点上处理。

在 `sgl-project/sglang@9e29fd260f8b5ef8c5fca4d19b9599a46f1f4826`，PP 文档描述了这种 chunked-prefill 情形，以及使用非阻塞 P2P 通信的 microbatch 事件循环。本章不展开动态分块大小预测、反向、1F1B、交错 virtual pipeline 或 TP/EP/PP 组合部署，也不复现文档 benchmark。

### 接下来

本章在这里收尾。构造调度收益已与填入和收尾气泡、stage 不均等待、额外交接和 decode/prefill 边界分开。

出处：`datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`，[zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html) §5.3，`course-material/ch/part3/第4章_横向扩展.md:161-165`；`sgl-project/sglang@9e29fd260f8b5ef8c5fca4d19b9599a46f1f4826`，`docs/docs/advanced_features/pipeline_parallelism.mdx:12-20`。
