## 第 1 步 · 两份完整输入到齐才交接

> **一句话：** 第 3 章第 9 步的当前 `S#8` 把请求 A 交给绑定的 `thinker:0`；两份完整结果到齐才 one-shot 交给 scheduler，不是开始 prefill。

### 图上是什么

- 本例接着第 3 章第 9 步的当前 `S#8`，使用 speech 路线里绑定的 `thinker:0`，抽出 `image_encoder → thinker` 和 `preprocessing → thinker` 两条交接。请求 A 只有图，所以需要这两个来源；image 的完整结果先到，preprocessing 随后到达。
- **one-shot handoff**：每个来源各自把完整结果一次交给 `thinker`，不是把结果分成一串 chunk。两个来源可以先后到达，「一次」不表示同时到达。
- 等待地图把本步标为第 1 类规则。第 2–3 步共用第 2 类 **buffered stream**，拆成 `store 1 of 2` 和 `build 2 of 2`；第 4 步是第 3 类 **decode feedback**。第 5 步跟踪被排除的行怎样离开并回到 batch。第 6 步讲失败分支，第 7–8 步另讲流的结束和状态传递。
- 同一个请求面板随完整结果到达而变化：0/2 和 1/2 时，相同的输入格和交接格都在等待；2/2 时第二份输入到达，交接格随后变成 `thinker → scheduler`。先到的 image 结果留在 `thinker` 的收件格。
- 蓝框和「到 thinker」表示这个来源的整份结果已经到达，灰虚线和「未到」表示还没到达。`thinker → scheduler` 只表示请求交给 scheduler，不表示 GPU 或 prefill 已开始。
- 0、1、2 是本例构造的到达顺序，不是延迟或吞吐量。分母 2 是读者已知的本例来源数，不是实现里始终存在的数字进度条。

### 公式

设 $E_A$ 是请求 A 应等的来源集合，$P_A$ 是已经收到完整结果的来源集合。能否交接为 $D_A$，已到的份数为 $n_A$：

$$D_A\iff P_A=E_A,\qquad n_A=|P_A|$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $A$ | 本例只有图的请求 | 第 3 章沿用下来的 request id |
| $E_A$ | 本例应等的两个来源 | speech 路线的 image-only 来源规则 |
| $P_A$ | 已经收到完整结果的来源 | `AggregatedInput` 为 A 保存的 `pending` 记录 |
| $D_A$ | 是否把合并后的请求交给 scheduler | 本步定义 |
| $n_A$ | 已到完整结果的份数 | 本例对 $P_A$ 计数 |

### 代入图上的数

本例的 $E_A=\{\mathrm{image\_encoder},\mathrm{preprocessing}\}$。

| 快照 | 已到来源 $P_A$ | $n_A$ | 结果 |
|---|---|---:|---|
| 1 | 无 | 0 | 等待 |
| 2 | <code>image_<wbr>encoder</code> | 1 | 等待 |
| 3 | <code>image_<wbr>encoder</code> + <code>pre<wbr>processing</code> | 2 | 交给 scheduler |

image 先到时，实现还没有解析出应等来源；preprocessing 到达后，动态规则才把 $E_A$ 定为这两个来源。因此图中的 0/2 和 1/2 是教学展示，不表示源码此时已经存下分母 2。

### 源码怎样等到两份结果

speech 路线的 `thinker` 配置了 `wait_for`、动态 `wait_for_fn` 和 `merge_for_thinker`，stage factory 据此创建 `AggregatedInput`。只有图的请求会解析出 `preprocessing` 和 `image_encoder` 两个来源。

`AggregatedInput.receive()` 按 request id 和来源保存到达结果。来源集合尚未确定或尚未收齐时，它返回 `None`，stage 不会提交请求。已到来源与应等来源完全一致时，它删除等待记录，用 `merge_for_thinker` 合并成 `thinker_inputs`，返回一个 `StagePayload`。

`Stage.receive_payload_from_stage()` 只在收到非空 `StagePayload` 后调用 `execute()`。普通请求随后形成 `new_request` 消息，进入这个 stage 的 scheduler inbox。因此图中的等待是「保存状态、暂不提交」，不是一个请求协程睡着不动；「交出」也不等于 prefill 或 GPU 计算已经开始。

### 边界与出处

本步只讲 speech 路线里两路 one-shot 输入的汇聚和提交，不讲动态来源检查的其他分支、chunk 缓冲、逐步反馈、传输方式、数据释放或 scheduler 后续排队。非 speech 的 `text_stages` 路线把汇聚放在 `mm_aggregate`，不在本图展开。

以下来源位于 <code>sglang-omni origin/main@<wbr>91d06c70<wbr>b00746c0<wbr>b2b84db1<wbr>2a318240<wbr>db360f1d</code>：

- [speech `thinker` 的汇聚配置，以及非 speech 的 `mm_aggregate`：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:136-175,257-265</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/models/qwen3_omni/config.py#L136-L175)。
- [stage factory 根据配置创建 `AggregatedInput`：<code>sglang_omni/<wbr>pipeline/<wbr>stage_<wbr>workers.py:1157-1178</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/stage_workers.py#L1157-L1178)。
- [image-only 请求解析两个来源，preprocessing 到达时确定集合：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:264-275,566-586</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/models/qwen3_omni/request_builders.py#L264-L275)。
- [来源未确定或未到齐时返回 `None`，完全相等后合并：<code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>input.py:44-117</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/stage/input.py#L44-L117)。
- [`merge_for_thinker` 生成 `thinker_inputs`：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>merge.py:47-78</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/models/qwen3_omni/merge.py#L47-L78)。
- [非空输入才执行，普通请求进入 scheduler inbox：<code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:872-905,1260-1300</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/stage/runtime.py#L872-L905)。
- [image-only 的两来源测试及到达顺序：<code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>pipeline.py:982-1020</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/tests/unit_test/qwen3_omni/test_pipeline.py#L982-L1020)。

### 接下来

下一步看 bufferable stream：结果分成 chunk 后，先到的 chunk 存在哪里，是否仍要等全部到齐。

## 第 2 步 · 早到的 chunk 按顺序存下

> **一句话：** `talker_ar` 允许按顺序存早到的 chunk；没有这项允许，早到 chunk 会中止请求并产生失败完成。

### 图上是什么

- 本步是 buffered stream 的 `store 1 of 2` 阶段。**buffered stream** 让早到的 chunk 在整份结果到达前按顺序等待。
- **chunk** 是一小段结果。交接路线是 `thinker → talker_ar`；0、1、2 是本例的 chunk 编号。
- `实际配置 · 允许`面板从 1 个 chunk 增长到 3 个。每个已收到的 chunk 都是蓝底，橙框只标最新到的一段；灰虚线表示整份结果还没到。
- 前两相的整份结果格保留灰虚线。第三相 payload 到达，同一串 chunk 写成 `prefetched_chunks = [0,1,2]`，表示已存列表不重排地附到 payload。
- **opt in** 表示这个 stage 允许整份结果还没到就先收流数据。是否允许由 stage 配置决定，不是所有 stage 都通用。
- `新例子 · 同一 A`面板重新开始，保留请求 A 和 chunk 0，但关闭这项允许。scheduler 待办列表一直为空。第四相调用 `scheduler.abort(A)`，也就是停止请求。第五相显示失败通知 `CompleteMessage(success=false)`，并用红色色块标出「红 = 请求失败」。
- 拒绝分支不会进入请求构建。两个面板都不表示计算已经开始。

### 公式

设 $C_A$ 是请求 A 已存下的 chunk 序列，$c_i$ 是编号为 $i$ 的 chunk，$n_A$ 是已存数量：

$$C_A=[c_0,c_1,\ldots,c_{n_A-1}],\qquad n_A=|C_A|$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $A$ | 第 3 章一路跟踪的请求 | 第 3 章第 1 步 |
| $C_A$ | A 的 chunk 按到达顺序形成的序列 | scheduler 保存的 chunk 列表 |
| $c_i$ | 图上标为 $i$ 的 chunk | `StreamItem.chunk_id` |
| $n_A$ | 已存 chunk 的数量 | 本步对 $C_A$ 计数 |

### 代入图上的数

| 快照 | $C_A$ | $n_A$ | 整份结果 |
|---|---|---:|---|
| 1 | $[c_0]$ | 1 | 还未到 |
| 2 | $[c_0,c_1]$ | 2 | 还未到 |
| 3 | $[c_0,c_1,c_2]$ | 3 | 已到 |
| 4 · 另起构造开始 | $[]$ | 0 | 还未到；已调用 abort |
| 5 · 同一构造开始 | $[]$ | 0 | 还未到；已发失败完成 |

### chunk 存在哪里

`talker_stage` 配置了 `can_accept_stream_before_payload=True`；普通 `Stage` 默认是 `False`。chunk 比请求 payload 早到时，`Stage.route_stream_item_or_fail()` 只给允许这样做的 stage 打开 pre-payload 流路径。不允许时，chunk 不进入 scheduler inbox。stage 先调用 `scheduler.abort(A)`，再调用 `send_failure(A)`，发出 `CompleteMessage(success=False)` 后清理请求状态。发送方按每个请求和目标分别递增 chunk 编号。

如果 `OmniScheduler` 还不认识这个请求，`on_stream_chunk()` 会把每个 `StreamItem` 依次追加到 <code>pending_<wbr>stream_<wbr>ingress[<wbr>request_id].<wbr>chunks</code>。整份 `StagePayload` 到达后，scheduler 把这个列表移到 <code>payload.<wbr>prefetched_<wbr>chunks</code>，不重排。顺序保证属于同一 request/source receive lane；chunk 编号不是跨请求或跨来源的全局排序。这里的「整份结果」是普通的终止 payload，不是把所有 chunk 拼成一个大对象。

存下 chunk 不代表请求已开始构建，也不代表 GPU 已开始计算；能否构建请求另有检查。

### 边界与出处

本步不讲背压、传输、chunk 消费、成功完成、数据释放和请求构建阈值。3 个 chunk 是教学例子，不是固定的流长度。关闭 flag 的运行是另起构造开始，不是实际配置成功后的另一种后续结果。

以下来源位于 <code>sglang-omni origin/main@<wbr>f6827ed1<wbr>907e392f<wbr>d67d5f13<wbr>fa315c01<wbr>6e2056e8</code>：

- [`thinker` 向 `talker_ar` 发流：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:170-185</code>](https://github.com/sgl-project/sglang-omni/blob/f6827ed1907e392fd67d5f13fa315c016e2056e8/sglang_omni/models/qwen3_omni/config.py#L170-L185)。
- [`talker_ar` 允许 pre-payload 流数据：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:212-242</code>](https://github.com/sgl-project/sglang-omni/blob/f6827ed1907e392fd67d5f13fa315c016e2056e8/sglang_omni/models/qwen3_omni/config.py#L212-L242)。
- [stage 接收或拒绝早到的 chunk：<code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:1024-1046,1238-1257</code>](https://github.com/sgl-project/sglang-omni/blob/f6827ed1907e392fd67d5f13fa315c016e2056e8/sglang_omni/pipeline/stage/runtime.py#L1024-L1046)。
- [默认 flag 与失败完成：<code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:148,2584-2601</code>](https://github.com/sgl-project/sglang-omni/blob/f6827ed1907e392fd67d5f13fa315c016e2056e8/sglang_omni/pipeline/stage/runtime.py#L2584-L2601)。
- [默认拒绝测试检查空 inbox 和一次失败完成：<code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>stage_<wbr>streaming.py:789-825</code>](https://github.com/sgl-project/sglang-omni/blob/f6827ed1907e392fd67d5f13fa315c016e2056e8/tests/unit_test/pipeline/test_stage_streaming.py#L789-L825)。
- [接收任务按 request/source lane 串接：<code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:571-648,700-730</code>](https://github.com/sgl-project/sglang-omni/blob/f6827ed1907e392fd67d5f13fa315c016e2056e8/sglang_omni/pipeline/stage/runtime.py#L571-L648)。
- [chunk 编号按请求和目标递增：<code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:2215-2229</code>](https://github.com/sgl-project/sglang-omni/blob/f6827ed1907e392fd67d5f13fa315c016e2056e8/sglang_omni/pipeline/stage/runtime.py#L2215-L2229)。
- [未知请求按到达顺序积累 chunk：<code>sglang_omni/<wbr>scheduling/<wbr>omni_<wbr>scheduler.py:3639-3653</code>](https://github.com/sgl-project/sglang-omni/blob/f6827ed1907e392fd67d5f13fa315c016e2056e8/sglang_omni/scheduling/omni_scheduler.py#L3639-L3653)。
- [payload 接过已缓冲的 chunk 列表：<code>sglang_omni/<wbr>scheduling/<wbr>omni_<wbr>scheduler.py:1565-1582</code>](https://github.com/sgl-project/sglang-omni/blob/f6827ed1907e392fd67d5f13fa315c016e2056e8/sglang_omni/scheduling/omni_scheduler.py#L1565-L1582)。
- [同进程流式测试保持 chunk 顺序：<code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>stage_<wbr>streaming.py:1309-1342</code>](https://github.com/sgl-project/sglang-omni/blob/f6827ed1907e392fd67d5f13fa315c016e2056e8/tests/unit_test/pipeline/test_stage_streaming.py#L1309-L1342)。

### 接下来

下一步看存下多少 chunk 才够构建并启动请求。

## 第 3 步 · 默认五段可提前构建

> **一句话：** 默认配置下，流还没结束时有 5 段可用 chunk 就能开始构建请求；流已经结束则不受这个数量限制。

### 图上是什么

- 本步是同一条 buffered stream 的 `build 2 of 2` 阶段，使用第 2 步存下的 chunk，不是第三种等待规则。
- **build-ready** 表示可以通过构建检查，把 payload 交给请求构建器，由它把已存数据整理成请求；不表示请求已准入，也不表示 GPU 已开始计算。
- **可用 chunk** 是计入构建阈值的已存 chunk。若最后一段是 `im_end` 结束标记，这一段不计入。A 没有标记；B 存下 `[0,1,im_end]`，虚线末尾标记被排除，只有 2 段可用。
- 请求 A 的流一直未结束。它的面板从 4 段可用时等待，变到默认的 5 段进入请求构建器。另一个请求 B 存了 3 段，但只有 2 段可用；它的流已结束，也能通过。B 的 2 段可用不是替换 A 的 5 段。
- 蓝色表示某一个对象已就绪，可以是可用 chunk 或已通过的就绪槽；灰虚线表示被排除或没有存下。B 能通过是因为流已结束，不是因为虚线 `im_end` 也计入 5 段。

### 公式

对下表中的每个请求，设 $U$ 是它的可用 chunk 集合，$u=|U|$ 是可用数量，$d$ 表示它的流是否结束，$p$ 表示是否允许提前构建，$m$ 是配置的提前构建阈值，$B$ 表示它能否开始构建：

$$B\iff d\lor\left(p\land u\ge m\right)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $U$ | 一个请求可用于构建检查的 chunk | <code>payload.<wbr>prefetched_<wbr>chunks</code> 去掉末尾 <code>im_<wbr>end</code> 后的列表 |
| $u$ | 可用 chunk 数量 | <code>count_<wbr>usable_<wbr>prefetched_<wbr>chunks()</code> |
| $d$ | 这个请求的流是否已经结束 | <code>pending_<wbr>stream_<wbr>done</code> |
| $p$ | 是否允许流未结束就构建 | <code>enable_<wbr>partial_<wbr>start</code>；本例为真 |
| $m$ | 提前构建所需的最少可用段数 | <code>partial_<wbr>start_<wbr>min_<wbr>chunks</code>；默认配置为 5 |
| $B$ | 是否通过请求构建检查 | <code>is_<wbr>request_<wbr>build_<wbr>ready()</code> 的返回值 |

### 代入图上的数

本例 $p=\mathrm{true}$，$m=5$。A 没有末尾 `im_end`，所以 $u$ 等于已存段数；B 存了 3 段，末尾一段是标记，所以 $u=3-1=2$。

| 快照 | 请求 | $u$ | $d$ | 图上结果 |
|---|---|---:|---|---|
| 1 | A | 4 | 否 | 等待 |
| 2 | A | 5 | 否 | 进入请求构建器 |
| 3 | B | 2 | 是 | 进入请求构建器 |

默认配置确实是 $m=5$，但 5 不是不可修改的硬下限。当前实现允许配置的硬下限是 1；本图只展示默认配置，不声称每个部署都等 5 段。

### 源码怎样通过检查

`talker_stage` 默认打开 `enable_partial_start`，并把 `partial_start_min_chunks` 交给 `QwenTalkerScheduler`。speech pipeline 的默认配置把这个值设为 5。调度器拒绝低于 `TALKER_START_MIN_CHUNKS=1` 的配置。

`count_usable_prefetched_chunks()` 通常返回已存列表的长度。只有最后一段的 `metadata.token_id` 等于 `im_end_token_id` 时才减 1；列表中间的相同标记不额外扣除。`is_request_build_ready()` 先看 `pending_stream_done`：已结束就直接通过；未结束且允许提前构建时，再比较可用数量和配置阈值。

未通过时，payload 存入 `deferred_request_payloads`。后续每个 chunk 或流结束事件会把它标为待复查。通过后，普通请求会同步或异步进入 `run_request_builder()`；构建结果之后还要经过准入和调度。因此图中的箭头只到请求构建器。极短且没有可发声 token 的完成回复可走 `complete_without_generation()`，本例的可用段都是普通内容，不走这条无音频分支。

### 边界与出处

本步只讲 Qwen3-Omni speech 默认配置下的请求构建检查，不讲背压、构建细节、准入、batch、GPU 开始时间、decode 的逐步输入或数据释放。5 是默认值，不是所有 stage 的通用规则。

以下来源位于 <code>sglang-omni origin/main@<wbr>6d8ed2dc<wbr>f70da1b0<wbr>21bb14b6<wbr>2239a3ad<wbr>d428636c</code>：

- [默认阈值为 5，配置硬下限为 1：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:33-35,445-451</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/config.py#L33-L35)。
- [`talker_stage` 打开提前构建并传入阈值：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:225-242</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/config.py#L225-L242)。
- [可用段计数、流结束优先及阈值检查：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>scheduler.py:62-112</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_scheduler.py#L62-L112)。
- [极短完成回复可不走生成：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>scheduler.py:114-128</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_scheduler.py#L114-L128)。
- [未就绪则暂存，就绪后进入请求构建器：<code>sglang_omni/<wbr>scheduling/<wbr>omni_<wbr>scheduler.py:1565-1652</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/scheduling/omni_scheduler.py#L1565-L1652)。
- [后续 chunk 和流结束会触发复查：<code>sglang_omni/<wbr>scheduling/<wbr>omni_<wbr>scheduler.py:3639-3679</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/scheduling/omni_scheduler.py#L3639-L3679)。
- [关闭提前构建、低于阈值和达到阈值的测试：<code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>talker.py:981-1007</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/tests/unit_test/qwen3_omni/test_talker.py#L981-L1007)。
- [末尾结束标记的计数测试：<code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>talker.py:1023-1050</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/tests/unit_test/qwen3_omni/test_talker.py#L1023-L1050)。

### 接下来

请求可以构建后，每一步 decode 还要等自己的输入。下一步看为什么当前一步的 feedback 没到，下一步就不能算。

## 第 4 步 · 当前步的反馈是下一步的输入

> **一句话：** 文字流未结束时，下一步 decode 需要 feedback 和下一段 thinker 文字；文字流结束后，固定 pad 可以代替文字，但仍然需要 feedback。

**版本桥：**[第 1 本 Ch. 17 Step 10 的 transcript](/learning-sglang/ch/17-stages-and-schedulers/?step=10) 写「缺一个输入，整批等待」。[它的教程源码](https://github.com/cosekii/learning-sglang/blob/5bcecc9f9d82b9bc916f872620d833494881b41e/src/deep/17-stages-and-schedulers.zh.md#L339-L346) 在本教程仓库 commit `5bcecc9f` 中把这条检查叫作 `is_batch_ready_to_run`；这不是 SGLang-Omni pin。旧 SGLang-Omni 实现 commit 无法从这份教程快照确定。[本步 transcript](/learning-sglang/omni/ch/04-readiness-contracts/?step=4) 则画 B 在 A 等待时继续 decode。[当前实现 `6d8ed2dc`](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_scheduler.py#L142-L183) 里的 `update_running_batch` 排除每个未就绪行，让就绪行继续 decode。

### 图上是什么

- 本步是地图的 `decode feedback · 3 of 3` 规则，接在 one-shot handoff 和两个 buffered-stream 阶段之后。
- **feedback** 是当前步为同一个请求的下一步准备的输入。code predictor 在当前 `talker_ar` 步内算出声音 codes，同时给出反馈向量；反馈向量进入 `pending_feedback_queue`。它不是发给 `code2wav` 的 code 编号，也不是整条请求已经完成的信号。
- 前三相跟踪文字流尚未结束的 A。下一段文字 `[20, 20]` 先到，但 feedback 未到，所以 A 被排除在本次 decode 外。feedback `[1, 2]` 随后到达，同一个面板显示两者相加得到 `[21, 22]`。B 与 A 同属原例的构造 batch，在 A 等待时运行。
- 后三相另起一个没有后续关系的 A 例子。feedback `[1, 2]` 已到，下一段文字队列为空。虽然 `tts_pad_embed = [7, 8]` 已存在，只要文字流未结束，A 就保留 feedback 并等待。
- 随后文字流结束，pad 才能使用。最后一相把 feedback 和 pad 相加得到 `[8, 10]`。两个 A 面板是独立例子，不是同一个请求先后变成两种状态。
- 蓝框表示输入可用，灰虚线表示输入缺失或还不能用。pad 的虚线很关键：值已经存在，但流未结束时实现不能选用它。这些向量和两项求和都来自固定测试。

### 公式

对请求 A 的第 $k+1$ 个 decode 输入，设 $F_k$ 是当前步留下的 feedback，$T_{k+1}$ 是下一段 thinker 文字，$d$ 表示文字流是否结束，$P$ 是结束后的 pad 输入，$R_{k+1}$ 表示下一步是否就绪：

$$
\begin{aligned}
R_{k+1}\iff {}&\exists F_k\ \land\\
&\left(\exists T_{k+1}\lor\left(d\land \exists P\right)\right)
\end{aligned}
$$

就绪时，下一步输入 $X_{k+1}$ 是两份向量相加，而不是拼接：

$$X_{k+1}=F_k+\begin{cases}T_{k+1},&\exists T_{k+1}\\P,&d\land \exists P\end{cases}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $A$ | 本步跟踪的同一个请求 | 第 3 章的请求 A |
| $k$ | 当前 talker 步的编号 | 本步用来区分相邻两步 |
| $F_k$ | 当前步留给下一步的反馈向量 | <code>pending_<wbr>feedback_<wbr>queue</code> 的队首 |
| $T_{k+1}$ | 下一段 thinker 文字向量 | <code>pending_<wbr>text_<wbr>queue</code> 的队首 |
| $d$ | thinker 文字流是否结束 | <code>thinker_<wbr>chunks_<wbr>done</code> |
| $P$ | 文字流结束后代替文字的固定输入 | <code>tts_<wbr>pad_<wbr>embed</code> |
| $R_{k+1}$ | 请求的下一步 decode 是否可运行 | <code>data_<wbr>has_<wbr>next_<wbr>decode_<wbr>input()</code> |
| $X_{k+1}$ | 下一步实际使用的输入向量 | <code>take_<wbr>next_<wbr>decode_<wbr>input_<wbr>embed()</code> |

### 代入图上的数

第一例 $d=\mathrm{false}$，所以公式化简为 $R_{k+1}\iff \exists F_k\land \exists T_{k+1}$。第二例的文字队列为空，是否就绪取决于 $d\land \exists P$。

| 相位 | feedback | 文字与 pad | 结果 |
|---|---|---|---|
| 1 · 第一个 A | 缺失 | `[20, 20]`；未结束 | 等待；B 运行 |
| 2 · 第一个 A | `[1, 2]` | `[20, 20]`；未结束 | 就绪 |
| 3 · 第一个 A | `[1, 2]` | `[20, 20]`；未结束 | 和 `[21, 22]` |
| 4 · 独立的 A | `[1, 2]` | 空；未结束；pad 不可用 | 等待；保留 feedback |
| 5 · 独立的 A | `[1, 2]` | 空；已结束；pad 可用 | 就绪 |
| 6 · 独立的 A | `[1, 2]` | 空；已结束；pad 可用 | 和 `[8, 10]` |

图上的两项求和是 $[1,2]+[20,20]=[21,22]$ 和 $[1,2]+[7,8]=[8,10]$。

pad 存在本身不能通过检查。第 4 相有 $P$，但 $d=\mathrm{false}$，所以 $R_{k+1}=\mathrm{false}$。第 5 相同时有 $d=\mathrm{true}$ 和 $P$，不需要再补一段文字就能就绪。

### 源码怎样产生并消费 feedback

decode 时，talker 模型在自己的 forward 里调用 `code_predictor_forward()`；prefill 后也由 runner 调用同一预测路径。code predictor 返回结果 codes 与 summed embeddings。runner 克隆本 batch 的 codes 和 embeds，把 code chunk 发往 `code2wav`，并把每个请求对应的 `feedback_row` 追加到自己的 `pending_feedback_queue`。因此 codes 与 feedback 是同一次预测的两种输出，不是两次 stage 交接。codes 发往 `code2wav`，不进入下一 talker 步，所以主图省略 codes。

thinker 的文字 chunk 进入 `pending_text_queue`。每次准备 decode 时，`peek_next_decode_inputs()` 先看 feedback 队首；没有 feedback 就返回空。有 feedback 但没有文字时，若文字流尚未结束也返回空；只有文字流已结束且有 `tts_pad_embed`，才用 pad 补上。`combine_feedback_with_next_text()` 将两份向量相加，取用时才弹出两队队首。

`ready_decode_rows()` 用同一检查挑出就绪行。未就绪请求会被排除在本次 decode 外并保留 KV，不就绪不等于请求失败，也不要求整个 batch 的其他请求一起等待。speech 配置默认打开 `feedback_enabled`，并在启用反馈时关闭 SGLang overlap schedule；这些调度细节不改变图里的数据依赖。

### 边界与出处

本步只讲 Qwen3-Omni 默认 speech 路径里单个请求的逐步输入就绪，不讲 code predictor 内部 15 次选择、codec 如何转声音、完成、传输和内存释放。下一步讲 batch 排除行的完整实现。feedback 是 summed embeddings，不把它简化成 code id 或文本。第 1 本第 17 章第 5 步已经解释 code predictor 为何放在 talker 内，本步只复用这一结论。

以下来源位于 <code>sglang-omni origin/main@<wbr>6d8ed2dc<wbr>f70da1b0<wbr>21bb14b6<wbr>2239a3ad<wbr>d428636c</code>：

- [decode forward 内调用 code predictor：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>components/<wbr>talker.py:1362-1383</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/components/talker.py#L1362-L1383)。
- [code predictor 输出 codes 与 summed embeddings：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>components/<wbr>talker.py:1677-1719,1968-1979</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/components/talker.py#L1677-L1719)。
- [prefill 和 decode 后产生反馈：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>model_<wbr>runner.py:117-171</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_model_runner.py#L117-L171)。
- [codes 发往 code2wav，反馈进入逐请求队列：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>model_<wbr>runner.py:173-229</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_model_runner.py#L173-L229)。
- [就绪检查需要 feedback，以及文字或结束后的 pad：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>model_<wbr>runner.py:558-588,656-726</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_model_runner.py#L558-L588)。
- [未就绪行被排除，其他行可继续：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>scheduler.py:142-183</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_scheduler.py#L142-L183)。
- [默认启用 feedback：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:454-464</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/config.py#L454-L464)。
- [启用 feedback 时关闭 overlap schedule：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>scheduler.py:35-52</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_scheduler.py#L35-L52)。
- [文字、pad、缺文字和三种就绪状态测试：<code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>talker.py:144-168,203-249</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/tests/unit_test/qwen3_omni/test_talker.py#L144-L168)。

### 接下来

下一步重演第一个 A 例子在 feedback 到达前的等待。它带着 KV 状态在本轮 decode 外等待，再于下一次就绪检查前回来。

## 第 5 步 · 被排除的行保留状态再回来

> **一句话：** 重演 A 等待的一刻，它带着 KV 状态在 `excluded_batch` 等 B 完成本轮 decode，B 出结果后 A 回到 batch，feedback 到达后才就绪。

### 图上是什么

- 本步重演第 4 步第一个 A 例子在 feedback 到达前的一刻。构造的 running batch 开场依次是 B、A。B 已有 feedback 和文字，但第一面板只把它标为就绪；A 被复制出去后，B 才开始 decode。
- `update_running_batch()` 为 A 调用 `copy_rows()`。橙色的 A 卡移入 `excluded_batch`，也就是未就绪行的等待格。这不是失败或取消。
- A 的 **KV 状态**是旧 token 保存的位置、数量和下一个输入。卡片在每一相都显示位置 7、3 个 token、下一输入 id 9。位置 7 是构造值；长度 3 和下一 id 9 与固定测试一致。
- B 的结果处理完后，`merge_excluded_rows()` 把同一张 A 卡放回 running batch，并清空 `excluded_batch`。A 仍是橙色，因为回来不会产生 feedback。
- 最后一相 feedback 到达，A 变蓝，下一次检查通过，可以 decode。合并后的 batch 顺序是 B、A。

### 公式

设 $R$ 是 running batch，$X$ 是 excluded batch，$K_A=(s_A,l_A,i_A)$ 是 A 的 KV 位置、序列长度和下一个输入 id：

$$R_0=[B,A],\qquad R_1=[B],\qquad X_1=[A]$$

$$R_2=[B,A],\qquad X_2=[],\qquad K_{A,2}=K_{A,0}=(7,3,9)$$

回到 $R$ 和是否就绪是两件事。文字流未结束时，A 的就绪条件 $Q_A$ 是：

$$Q_A\iff F_A\ \mathrm{exists}\land T_A\ \mathrm{exists}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $R$ | running batch 中的请求行 | 图上的 batch 面板 |
| $X$ | 本轮 decode 外等待的未就绪行 | `excluded_batch` |
| $K_A$ | A 保留的 KV 位置、长度和下一个输入 id | `copy_rows()` |
| $F_A$ | A 的 feedback | 第 4 步的 `pending_feedback_queue` |
| $T_A$ | A 的下一段 thinker 文字 | 第 4 步的 `pending_text_queue` |
| $Q_A$ | A 是否可以 decode | 第 4 步的就绪条件 |

### 代入图上的数

| 相位 | Running batch $R$ | Excluded batch $X$ | A 的 feedback | 结果 |
|---|---|---|---|---|
| 1 | B、A | 空 | 未到 | 只有 B 能 decode |
| 2 | B | A | 未到 | A 带着 $K_A$ 在本轮外等待 |
| 3 | B、A | 空 | 未到 | A 原样回来，但仍未就绪 |
| 4 | B、A | 空 | 已到 | A 可以参加下一次 decode |

行数来自两个构造请求。排除前、排除中和合回后都有 $K_A=(7,3,9)$。位置 7 是构造值；长度 3 和下一输入 id 9 与固定测试一致。本步没有测量时间、显存大小或吞吐量。

### 源码怎样让行离开再回来

`update_running_batch()` 先选出就绪行，把未就绪行复制到 `excluded_batch`，再把本轮 decode batch 过滤到只剩就绪行。`copy_rows()` 复用原来的请求对象，并复制这些行的 `req_pool_indices`、`seq_lens`、`input_ids` 和多模态输入。它还会新建采样状态，本图不展开。

`pending_batches()` 也会交出 `excluded_batch`，所以请求查找和取消仍能看到等待行。正常处理结果后，`process_batch_result()` 调用 `merge_excluded_rows()`，把排除行合回 running batch 并清空 `excluded_batch`。下一步讲 batch 失败后的合回；请求查找和取消仍不画在图上。

合并只恢复 batch 成员身份。下一次 decode 仍会执行第 4 步的就绪检查，所以 A 仍需要 feedback 和文字。

### 边界与出处

本步只讲一个未就绪行的正常拆分与合回，不讲显存不足时的返回、abort 专属清理、采样 tensor、指标或其他 batch 形状。源码的 `test_row_without_text_is_excluded_and_rejoins_with_its_kv` 使用 first、second、third 三个请求名和缺文字触发；舞台沿用本章的 A、B 名称和第 4 步的缺 feedback 触发。两种情况上演的是同一个与就绪触发原因无关的合回机制。

以下来源位于 <code>sglang-omni origin/main@<wbr>6d8ed2dc<wbr>f70da1b0<wbr>21bb14b6<wbr>2239a3ad<wbr>d428636c</code>：

- [选择就绪行、复制排除行并过滤 decode batch：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>scheduler.py:142-183</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_scheduler.py#L142-L183)。
- [`copy_rows()` 保留请求对象、KV 位置、长度和下一个输入 id：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>scheduler.py:185-216</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_scheduler.py#L185-L216)。
- [等待行查找与 `merge_excluded_rows()`：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>scheduler.py:218-236</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_scheduler.py#L218-L236)。
- [正常结果和 batch 失败都会合回等待行：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>scheduler.py:238-259</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_scheduler.py#L238-L259)。
- [合回测试检查行成员、原 KV 位置和内容、下一输入 id，以及排除列表清空：<code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>talker.py:1290-1321</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/tests/unit_test/qwen3_omni/test_talker.py#L1290-L1321)。

### 接下来

下一步重新从 B decode、A 被排除的状态开始。这次 B 的 decode 失败，失败处理结束后 A 才合回。

## 第 6 步 · decode 失败后仍会合回等待行

> **一句话：** B 的 decode 失败并被中止，随后同一个等待的 A 从 `excluded_batch` 合回，KV 状态不变。

### 图上是什么

- 这个新构造例子从第 5 步的中间状态开始：本轮 decode batch 只有 B，A 在 `excluded_batch` 等待。A 仍有位置 7、3 个 token 和下一输入 id 9。
- 中间一相执行 `handle_batch_failure(batch, E)` 处理 B 的失败。B 变红，显示 `E: forward failed` 和 `abort(B)`。A 仍是橙色，留在等待格。
- 此时的 `super().handle_batch_failure()` 只看到 `batch.reqs` 里的 B。它发出错误并中止 B。A 尚未合回，所以这轮循环不会对 A 发出同一个错误或中止 A。
- 随后 `merge_excluded_rows()` 把同一张 A 卡移回 batch。最后的 batch 里有失败的 B 记录和等待的 A，`excluded_batch` 为空。A 的 KV 数值不变，也没有变成就绪。
- 橙色表示等待的 A，红色表示失败的 B。失败相只改变 B，合回相只移动 A。图停在合回，不画下一次 decode。

### 公式

设 $R$ 是当前 batch 的行，$X$ 是被排除的行，$B_E$ 是失败后的 B 记录，$K_A=(s_A,l_A,i_A)$ 是 A 的 KV 位置、序列长度和下一输入 id。三个状态依次为：

$$R_0=[B],\qquad X_0=[A],\qquad K_{A,0}=(7,3,9)$$

$$R_1=[B_E],\qquad X_1=[A],\qquad K_{A,1}=K_{A,0}$$

$$R_2=[B_E,A],\qquad X_2=[],\qquad K_{A,2}=K_{A,0}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $R$ | 先处理失败、再执行合回的 batch 行 | 上方 batch 面板 |
| $X$ | 在本轮 decode 外等待的未就绪行 | `excluded_batch` |
| $B_E$ | 通用失败处理后的 B | `handle_batch_failure()` |
| $K_A$ | A 保留的 KV 位置、长度和下一输入 id | 第 5 步的 `copy_rows()` |
| $E$ | 构造的 decode 错误 | 固定测试的 `RuntimeError("forward failed")` |

### 代入图上的数

| 相位 | $R$ | $X$ | 结果 |
|---:|---|---|---|
| 1 | B | A | B decode；A 等待 |
| 2 | 失败的 B | A | B 收到 E 并中止；A 仍等待 |
| 3 | 失败的 B、A | 空 | A 带位置 7、3 个 token、下一 id 9 合回 |

教学例子有一行失败、一行等待。固定测试有三行，只排除 third，检查失败后三个请求 id 都保留，并检查 `excluded_batch` 为 `None`。测试 fixture 把通用失败处理替换成空操作，所以没有执行 B 的错误发送或 abort；这些结果来自生产源码。测试也没有另外断言 A 的 KV 数值或下一次 decode；KV 数值来自第 5 步展示的同一个合回机制。

### 为什么这轮失败循环不中止 A

`QwenTalkerScheduler.handle_batch_failure()` 先调用 `super().handle_batch_failure(batch, error)`，再调用 `merge_excluded_rows(batch)`。通用处理在合回前执行 `list(batch.reqs)` 保存当前行。本例这份名单只有 B，没有 A，所以错误、终止和 abort 循环只处理 B。

子类随后复用 `merge_excluded_rows()`。这个方法清空 `excluded_batch`，把其中的行合回 batch，不换请求对象。恢复 A 的 batch 成员身份不会产生 feedback 或文字，也不证明 A 以后可以 decode。后续清理和就绪检查不在本步展开。

### 边界与出处

这是沿用第 5 步的两行构造例子。固定公开测试使用 first、second、third，只排除 third，把 `RuntimeError("forward failed")` 传给 `handle_batch_failure`，再断言 `['first', 'second', 'third']` 和空的排除列表。测试 fixture 把通用失败处理替换成空操作，所以只执行子类的合回；B 的错误和 abort 结果来自生产源码。图里保留本章的 A、B 名称，不声称公开测试测量了延迟、显存、发给 A 的错误或后续调度。

以下来源位于 <code>sglang-omni origin/main@<wbr>6d8ed2dc<wbr>f70da1b0<wbr>21bb14b6<wbr>2239a3ad<wbr>d428636c</code>：

- [子类先处理失败，再合回排除行：<code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>talker_<wbr>scheduler.py:238-259</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/talker_scheduler.py#L238-L259)。
- [通用失败循环先保存当前 batch 的请求，再逐个中止：<code>sglang_omni/<wbr>scheduling/<wbr>omni_<wbr>scheduler.py:3297-3317</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/scheduling/omni_scheduler.py#L3297-L3317)。
- [失败步测试检查全部请求 id 和空的排除列表：<code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>talker.py:1405-1416</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/tests/unit_test/qwen3_omni/test_talker.py#L1405-L1416)。
- [测试 fixture 把通用失败处理替换成空操作：<code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>talker.py:1243-1245</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/tests/unit_test/qwen3_omni/test_talker.py#L1243-L1245)。

### 接下来

下一步回到 A 的 thinker 文字流，比较 done、error 和 close 三种独立情况怎样结束读者的等待。

## 第 7 步 · done、error 和 close 用不同方式结束流

> **一句话：** `StreamQueue` 在 done 后不再返回 chunk，在 error 后抛出保存的失败，close 则唤醒读者并丢弃迟到的 chunk。

### 图上是什么

- 三幅面板是请求 A 的三种独立情况，不是同一个请求先后经历的三件事。它们都已交出 chunk 0，正在等待下一段。**StreamSignal** 是队列里的事件，不是另一段数据。
- 正常结束的面板先变化。`put_done(A)` 放入 `StreamSignal(is_done=true)`，`get(A)` 返回 `None`，表示没有更多 chunk。
- 失败面板随后变化。`put_error(A,E)` 放入 `StreamSignal(error=E)`，`get(A)` 抛出同一个异常 E，而不是把它当作数据返回。
- 清理面板最后变化。`close(A)` 移除 `queues[A]`，把 A 记进 `closed`，并用 done 信号唤醒正在等待的读者，所以 `get(A)` 返回 `None`。随后试图加入 chunk 1 时已经找不到队列，这段被丢弃。
- 蓝色表示正常结束，橙色表示失败，深色表示清理。灰虚线表示这个面板的终止事件还没有发生。

### 公式

设 $G_k$ 是终止事件 $k$ 后 `get(A)` 的结果，$P_c$ 是 close 后 `put(A,c)` 的结果：

$$
\begin{aligned}
G_{done}&=\mathrm{None}\\
G_{error}&=\operatorname{raise}(E)\\
G_{close}&=\mathrm{None}
\end{aligned}
$$

$$P_c=\mathrm{drop}(c)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $A$ | 三幅面板各自使用的请求 id | 第 3 章的请求 A |
| $E$ | error 信号保存的异常 | 本构造例的 `put_error(A,E)` |
| $G_k$ | 事件 $k$ 后的读者结果 | `StreamQueue.get()` |
| $c$ | 迟到的数据 chunk | 图上的 chunk 1；chunk 0 已读完 |
| $P_c$ | `put()` 怎样处理这段迟到数据 | 队列移除后的 `StreamQueue.put()` |

### 代入图上的数

| 相位 | 变化的面板 | 输入事件 | 读者或写入结果 |
|---:|---|---|---|
| 1 | 三个面板 | chunk 0 已读完 | 等待下一段 |
| 2 | 正常结束 | `put_done(A)` | `get(A) → None` |
| 3 | 失败 | `put_error(A,E)` | `get(A)` 抛出 E |
| 4 | 清理 | `close(A)` | 队列移除；读者返回 `None` |
| 5 | 清理 | 迟到 chunk 1 | 找不到队列，被丢弃 |

chunk 编号沿用第 2 步，只用来标识事件，不表示时间或队列长度。

### 源码怎样实现三种结束

`put_done()` 和 `put_error()` 放入不同的 `StreamSignal`。`get()` 遇到带异常的信号就抛出它；其他信号让读取以 `None` 结束。

`close()` 先移除队列，再把请求 id 记入 `closed`。如果队列原来存在，它还会向这个已移除的队列放入 done 信号，让已经阻塞的读者醒来。之后调用 `get()` 也会在 `closed` 里认出这个 id 并返回 `None`。

队列不存在时，`put()` 直接返回，不再入队。重新 open 同一个请求 id 会清除 closed 标记并创建新队列；这条复用路径也没有画出。

### 边界与出处

本步只讲队列本地的终止语义，不把 done、error 和 close 说成可以互换的 scheduler 消息，也不展开背压、relay 传输、abort 投递或 `closed` 集合的容量上限。背压属于第 6 章。

以下来源位于 <code>sglang-omni origin/main@<wbr>6d8ed2dc<wbr>f70da1b0<wbr>21bb14b6<wbr>2239a3ad<wbr>d428636c</code>：

- [`StreamSignal` 保存 done 或异常：<code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>stream_<wbr>queue.py:22-28</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/pipeline/stage/stream_queue.py#L22-L28)。
- [`put_done()`、`put_error()` 和迟到 `put()` 的行为：<code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>stream_<wbr>queue.py:61-87</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/pipeline/stage/stream_queue.py#L61-L87)。
- [`get()` 返回 `None` 或抛出保存的异常：<code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>stream_<wbr>queue.py:89-114</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/pipeline/stage/stream_queue.py#L89-L114)。
- [`close()` 移除队列、记录关闭并唤醒等待的读者：<code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>stream_<wbr>queue.py:134-148</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/pipeline/stage/stream_queue.py#L134-L148)。
- [清理测试验证 close 后丢弃 chunk：<code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>stage_<wbr>streaming.py:772-786</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/tests/unit_test/pipeline/test_stage_streaming.py#L772-L786)。

### 接下来

下一步比较已关闭 id 的 `None` 和从未 open 或 close 的 id 所抛出的错误。

## 第 8 步 · 没有队列时，可能返回 None，也可能抛错

> **一句话：** 已关闭的 A 调用 `get(A)` 返回 `None`；从未 open 或 close 的 X 调用 `get(X)` 抛出 `RuntimeError`。

### 图上是什么

- 两幅面板从同样的记录开始：`queues = {}` 和 `closed = {A}`。空 map 表示 A 和 X 都没有队列。**close 标记**是 `close(A)` 留在 `closed` 里的请求 id。
- 已关闭的 A 先得到结果。第一次查找没有队列，第二次查找在 `closed` 里找到 A，所以 `get(A)` 返回 `None`。
- 未知的 X 随后得到结果。X 没有队列，也没有 close 标记，所以 `get(X)` 抛出 `RuntimeError("No queue for X")`。**抛出**表示调用报错，不返回 chunk 或 `None`。
- 蓝色表示已关闭 id，橙色表示未知 id，灰虚线表示结果尚未确定。两幅面板是独立的构造读取，不是同一个请求先后执行的两次调用。

### 公式

设 $Q$ 是当前有队列的请求 id 集合，$C$ 是 `closed` 记录的 id 集合，$r$ 是传给 `get()` 的 id。对本步没有队列的两种情况：

$$E(r)=\mathrm{RuntimeError}(\text{"No queue for "}+r)$$

$$
G(r)=
\begin{cases}
\mathrm{None}, & r\notin Q \land r\in C\\
\operatorname{raise}(E(r)), & r\notin Q \land r\notin C
\end{cases}
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $Q$ | 在 `queues` 里有条目的 id | `StreamQueue.queues` |
| $C$ | 有 close 标记的 id | `StreamQueue.closed` |
| $r$ | 本次读取的请求 id | `get(r)` |
| $G(r)$ | 这次读取的结果 | `StreamQueue.get()` |
| $E(r)$ | 消息里写出 id $r$ 的错误 | `RuntimeError(f"No queue for {request_id}")` |
| $A$ | 已执行 `close()` 的构造 id | 第 7 步 |
| $X$ | 从未执行 `open()` 或 `close()` 的构造 id | 本步输入 |

### 代入图上的数

| 相位 | 查队列 | 查 close 标记 | 结果 |
|---:|---|---|---|
| 0 | `queues = {}` | `closed = {A}` | 两个结果都等待 |
| 1 | 没有 A | 有 A | `get(A) → None` |
| 2 | 没有 X | 没有 X | `get(X)` 抛出 `RuntimeError("No queue for X")` |

这些 id 和集合是构造输入，不是测量值或请求数量。

### 源码怎样区分关闭和未知

`get()` 先执行 `self.queues.get(request_id)`。找不到队列时，再检查 `request_id in self.closed`。如果 id 在 `closed` 里就返回 `None`，否则执行 `raise RuntimeError(f"No queue for {request_id}")`。错误消息里的 id 就是两次查找都失败的 id。

上一步的 close 路径把 A 放进 `closed`。本步没有重新 open A，所以 A 仍然没有队列，close 标记仍然保留。

### 边界与出处

本步只讲 `get()` 找不到队列的分支，不展开重新 open、`get_with_source()`、scheduler 怎样投递错误或 `closed` 集合的容量上限。上一步引用了公开 close 测试；本步这个未知 id 构造例没有运行公开测试。

以下来源位于 <code>sglang-omni origin/main@<wbr>6d8ed2dc<wbr>f70da1b0<wbr>21bb14b6<wbr>2239a3ad<wbr>d428636c</code>：

- [`get()` 区分已关闭 id 和没有队列、也没有 close 标记的 id：<code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>stream_<wbr>queue.py:89-114</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/pipeline/stage/stream_queue.py#L89-L114)。
- [`close()` 移除队列并记录 id：<code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>stream_<wbr>queue.py:134-148</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/pipeline/stage/stream_queue.py#L134-L148)。

### 接下来

下一步把同一个请求的状态写入 `StagePayload.data`，再用 Qwen 状态类还原。

## 第 9 步 · 存下再还原同一份请求状态

> **一句话：** `store_state` 把请求状态写进 `StagePayload.data`，`load_state` 再用 <code>Qwen3Omni<wbr>PipelineState.<wbr>from_<wbr>dict()</code> 还原同样的字段。

### 图上是什么

- **state** 是一个请求已经保存的工作。这个 Qwen 构造例在 `stream_state` 里放三个字段：两个 token id、生成的文字 `Hi`，以及已经输出的前缀 `H`。
- 左侧 state 卡一开始就有三个字段。`store_state` 随后把同样字段写入中间的 `payload.data.stream_state` 卡，`load_state` 再把它们还原到右侧 `restored.stream_state` 卡。最后一相逐项检查三个还原值。
- 操作行写出两次调用。`store_state` 用 `state.to_dict()` 替换 `payload.data`，不是与旧数据合并。`load_state` 调用 <code>Qwen3Omni<wbr>PipelineState.<wbr>from_<wbr>dict(payload.<wbr>data)</code>。
- `request_id` 仍是 A，因为它属于 `StagePayload`，在 `payload.data` 之外。箭头表示 helper 调用，不表示网络传输或 DataRef 读取。
- 蓝色表示字段已经写入，灰虚线表示还没有写入。

### 公式

设 $Q$ 是整个 `Qwen3OmniPipelineState`，$S=Q.\mathrm{stream\_state}$，$P$ 是一个 `StagePayload`，$D$ 是写入它的数据，$C$ 是用于还原的 Qwen 状态类，$R$ 是还原后的状态：

$$
\begin{aligned}
S=\{&\mathrm{token\_ids}:[7,11],\\
&\mathrm{text}:\text{"Hi"},\\
&\mathrm{emitted\_text}:\text{"H"}\}
\end{aligned}
$$

$$D=Q.\mathrm{to\_dict}()$$

$$R=\operatorname{load\_state}(P,C)$$

还原后的字段关系为：

$$R.\mathrm{stream\_state}=S$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $Q$ | 整个 Qwen pipeline state | 左侧 state 对象 |
| $S$ | 它的三个 stream 字段 | $Q.\mathrm{stream\_state}$ |
| $P$ | A 的 payload | `StagePayload` |
| $D$ | 写入的 data | `store_state()` |
| $C$ | 还原类 | <code>Qwen3Omni<wbr>PipelineState</code> |
| $R$ | 还原 state | `load_state(P,C)` |

### 代入图上的数

| 字段 | state | payload | 还原 |
|---|---|---|---|
| `token_ids` | `[7, 11]` | `[7, 11]` | `[7, 11]` ✓ |
| `text` | `"Hi"` | `"Hi"` | `"Hi"` ✓ |
| `emitted_text` | `"H"` | `"H"` | `"H"` ✓ |

两个 token id 只是教学值，不是 `Hi` 的真实分词结果。本例检查序列化往返是否保留字段，不检查模型生成内容是否正确。

### 源码怎样存下并还原状态

`store_state()` 执行 `payload.data = state.to_dict()`，再返回同一个 payload。它不合并未知旧数据，也不替换 payload 的 request id 和 request 对象。

`load_state()` 调用所给类的 `from_dict(payload.data)`。本例的类是 `Qwen3OmniPipelineState`。它的 `to_dict()` 会写出非空 `stream_state`；`from_dict()` 在这个值是 dict 时还原它。状态缺失或为空时使用 dataclass 默认值，第 10 步画出空 `stream_state` 的情况。

`StagePayload.to_dict()` 另外包含 `_type`、`request_id`、`request` 和 `data`。第 2 步的 scheduler 本地字段 `prefetched_chunks` 与 `prefetched_stream_done` 不进入这个传输字典。

### 边界与出处

本步只演示字段级状态往返，不执行进程间传输、tensor 编码、DataRef 还原或存储回收；这些属于第 5 章。三个数值只是为了逐项检查是否一致。

以下来源位于 <code>sglang-omni origin/main@<wbr>6d8ed2dc<wbr>f70da1b0<wbr>21bb14b6<wbr>2239a3ad<wbr>d428636c</code>：

- [`StreamState` 的三个字段：<code>sglang_omni/<wbr>models/<wbr>qwen3_<wbr>omni/<wbr>payload_<wbr>types.py:50-53</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/payload_types.py#L50-L53)。
- [`Qwen3OmniPipelineState.to_dict()` 与 `from_dict()`：<code>sglang_omni/<wbr>models/<wbr>qwen3_<wbr>omni/<wbr>payload_<wbr>types.py:101-184</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/payload_types.py#L101-L184)。
- [`store_state()` 与 `load_state()`：<code>sglang_omni/<wbr>scheduling/<wbr>pipeline_<wbr>state.py:394-400</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/scheduling/pipeline_state.py#L394-L400)。
- [`StagePayload` 把请求上下文放在 `data` 外，并把本地 prefetch 状态留在传输字典外：<code>sglang_omni/<wbr>proto/<wbr>request.py:60-96</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/proto/request.py#L60-L96)。
- [往返测试比较 payload 字段和还原属性：<code>tests/<wbr>unit_test/<wbr>scheduling/<wbr>test_<wbr>pipeline_<wbr>state.py:105-140</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/tests/unit_test/scheduling/test_pipeline_state.py#L105-L140)。

### 接下来

下一步用空 `stream_state` 再做一次往返，并与本步的 3 个字段比较数量。

## 第 10 步 · 空状态还原后仍为空

> **一句话：** `to_dict()` 不为空字典写入 `stream_state` 字段，`from_dict()` 还原出空字典。

### 图上是什么

- 左侧 source 卡从 `stream_state = {}` 和 0 个字段开始，中间与右侧卡片先用灰虚线等待。
- 操作行写 `store_state → to_dict · load_state → from_dict`。下一相说明 `store_state` 把 `to_dict()` 返回的字典赋给 `payload.data`。中间卡显示 `{}`，并明确没有写入 `stream_state` 字段。
- 还原行写 `load_state → Qwen3OmniPipelineState.from_dict`，桌面行补上 `(payload.data)`。右侧卡还原出 `stream_state = {}`，仍为 0 个字段。
- 蓝色表示当前结果。末相标出第 9 步的请求 A，并列它的「3 个字段 → 3 个字段」和本步的「0 个字段 → 未写入 → 0 个字段」。

### 公式

设 $Q$ 是源 `Qwen3OmniPipelineState`，$S=Q.\mathrm{stream\_state}$，$D$ 是 `to_dict()` 返回的字典，$C$ 是 Qwen 状态类，$R$ 是还原后的状态：

$$S=\{\},\qquad D=Q.\mathrm{to\_dict}(),\qquad R=C.\mathrm{from\_dict}(D)$$

空输入和还原结果满足：

$$|S|=0,\qquad \mathrm{stream\_state}\notin\mathrm{keys}(D),\qquad R.\mathrm{stream\_state}=\{\}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $Q$ | 源 pipeline state | 构造的 `Qwen3OmniPipelineState` |
| $S$ | 源 stream 字段 | $Q.\mathrm{stream\_state}$ |
| $D$ | 序列化后的 `payload.data` | `store_state()` |
| $C$ | 还原类 | <code>Qwen3Omni<wbr>PipelineState</code> |
| $R$ | 还原 state | `load_state()` |
| $\mathrm{keys}(D)$ | payload 里已有的字段名 | `to_dict()` 的输出 |

### 代入图上的数

| 例子 | 源字段数 | `payload.data` 里的 `stream_state` | 还原字段数 |
|---|---:|---|---:|
| 第 9 步 | 3 | 已写入 | 3 |
| 第 10 步 | 0 | 未写入 | 0 |

0 来自 `{}`。本例不编造 `token_ids`、`text` 或 `emitted_text` 的空值。

### 源码怎样处理空状态

dataclass 用 `field(default_factory=dict)` 声明 `stream_state`，所以新建的 pipeline state 从 `{}` 开始。`to_dict()` 只在字典为真时写入 `stream_state`。空字典因此不会在 `payload.data` 里留下这个字段。

`from_dict()` 读取 `data.get("stream_state")`。字段不存在时得到 `None`，而 `None` 不是 dict。方法给新状态的 `stream_state` 传入 `{}`。这是 dataclass 默认值，不是从 payload 找回的旧值。

### 边界与出处

这个构造例只讲空 `stream_state`，不展开非字典 payload、其他 pipeline-state 默认值、传输或 DataRef 还原。没有为这个具体例子运行公开测试。

以下来源位于 <code>sglang-omni origin/main@<wbr>6d8ed2dc<wbr>f70da1b0<wbr>21bb14b6<wbr>2239a3ad<wbr>d428636c</code>：

- [`Qwen3OmniPipelineState` 提供空默认值，并按条件写入 `stream_state`：<code>sglang_omni/<wbr>models/<wbr>qwen3_<wbr>omni/<wbr>payload_<wbr>types.py:101-184</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/models/qwen3_omni/payload_types.py#L101-L184)。
- [`store_state()` 与 `load_state()` 连接两个 helper：<code>sglang_omni/<wbr>scheduling/<wbr>pipeline_<wbr>state.py:394-400</code>](https://github.com/sgl-project/sglang-omni/blob/6d8ed2dcf70da1b021bb14b62239a3add428636c/sglang_omni/scheduling/pipeline_state.py#L394-L400)。

### 接下来

下一章接着第 9 步的请求 A 构造存储例子。状态往返没有说明 tensor 字节在哪里，所以第 5 章第 1 步先问 A 的 payload 在哪里等、B 何时才能替换，第 2 步再用 DataRef 通过 SHM 找到这些字节。
