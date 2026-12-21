## 第 1 步 · 读者没读完，空间不能复用

> **一句话：** 在这个单读者构造例中，接着第 4 章第 9 步的请求 A，它的字节留在 `thinker`，等 `talker_ar` 读完才允许 B 替换。

### 图上是什么

- 本例接着第 4 章第 9 步的请求 A：`talker_ar` 读取期间，A 的字节留在 `thinker`，B 是下一份结果。为让替换冲突看得见，假设只有一格可复用空间；这不是实际池子配置，也不表示状态 helper 已经传输了这些字节。
- 本例只有 `talker_ar` 一个读者，没有 `code2wav`。第 2 步才加入 `code2wav` 作为第二个读者，第 3 步随之给每个 target 独立的 Pending/ACK 链，两条 operation 链都完成后才算都收尾。
- 两边起初都是 A 在格里、`talker_ar` 正在读 A、B 在格外等。左边随后演示错误顺序：A 仍在被读取，B 就占了这格，读者想读 A 却会读到 B。
- 右边用后续两相演示安全顺序：先由 `talker_ar` 读完 A，B 仍在等；随后 B 才进入这一格。末相没有说 B 已经被读取。
- 蓝色表示先到的 A，橙色表示下一份结果 B。格子里写哪个字母，就表示读者此刻会从那里读到哪份结果。
- 本步不画实际数据平面，也不指定 CPU、GPU、共享内存或网络传输。问题只在于旧数据仍在使用，同一位置不能提前交给新数据。

### 代入图上的数

设本例结果数为 $N=2$，示意空间数为 $S=1$。不能同时放下、需要等待的结果数为：

$$W=N-S=2-1=1$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $N$ | 本例的结果总数 | 构造的 A、B 两份结果 |
| $S$ | 本例可同时容纳的空间数 | 教学例子假定的一格 |
| $W$ | 必须等待空间的结果数 | 本例的两份结果减一格空间 |

这里的 2 和 1 都只属于教学例子。它们不是默认池子大小、显存预算、请求上限或实测并发数；$W=1$ 也不表示真实系统总会有一份结果等待。

### 为什么等待能保住正确读取

读者需要的不只是「曾经有过 A」，而是「我读取期间，A 仍在原来的位置」。若发送方在读取结束前复用位置，旧位置的内容就不再等于读者要读的 A。让 B 等待，就是把「位置可以改写」推迟到「A 的读取已经结束」之后。

这还不能回答两个实现问题：读者怎样找到 A 的位置，发送方又怎样知道读取已经结束。下一步先引入 DataRef，把结果的位置和元数据装进一个句柄；之后再讲读取完成的回执。

### 边界与出处

本步是生命周期问题的教学构造，不声称 SGLang-Omni 只有一个槽位，也不把等待等同于整个 pipeline 停止。实际实现可以用其他空间或队列容纳 B；本例故意只留一格，让提前复用的风险可以直接看见。

第 1 本 Ch.18 Steps 2–8 已介绍数据与通知分开传输、读取后发送 ack，以及不同数据平面。本章不重复传输路线，转而跟踪句柄和生命周期记录。源码核对版本为 `sglang-omni origin/main@0e641996a0c2`；DataRef 的具体字段与调用链从下一步开始列出。

### 接下来

第 2 步回答：数据在另一个进程或设备时，一个 DataRef 怎样让读者找到它。

## 第 2 步 · 每个读者各用一张 DataRef

> **一句话：** 发送方为 `talker_ar` 和 `code2wav` 各做一张 DataRef，每个读者的 `object_id` 都带目标名字，卡片不带 tensor 字节或读者计数。

### 图上是什么

- 左框是发送方后端，蓝色大块是数据 A 的 tensor 字节，两次发送使用同一份输入。SHM 就是共享内存。
- 动画起初没有描述卡片，先构造上面的 `talker_ar` 卡片，再构造下面的 `code2wav` 卡片。每张白色 DataRef 都有 `version = 1`、`transport = SHM`、`buffer = info + length` 和自己的 `object_id`。图上另写明 `info` 是 A 的位置，`length` 是字节数。
- 台上把两个键简写为 `A→talker_ar` 和 `A→code2wav`。实现里的完整形式是 `request_id:payload:from_stage:to_stage`，目标也在键里。这是两张卡片，不是一张卡片记录两个读者。
- `talker_ar` 先使用自己的卡片，`code2wav` 在末相使用自己的卡片。两边分别找到 A、选择 SHM、读取 buffer 信息。`使用字段 · 尚未发布` 说明这只是字段使用预览，不是 DataReady 到达或发布。第 3 步按同样顺序执行两次发送。
- 图只列出找数据最需要看的字段。`kind`、`layout`、`header`、`tensors` 等字段继续描述数据种类、布局和 tensor 还原方式，不在这张简图里展开。

### 卡片字段怎样接起来

| 字段 | 本例 | 读者用它做什么 |
|---|---|---|
| `version` | 1 | 按第 1 版传输格式解析卡片 |
| `object_id` | `A→talker_ar` 或 `A→code2wav` | 确认数据对象和这次发送的目标 |
| `transport` | SHM | 选择 SHM relay |
| `buffer.info` | 后端返回的信息 | 找到后端里的数据 |
| `buffer.length` | 数据的字节长度 | 准备足够的接收空间 |

`BackendRef` 的 `length` 来自 relay 操作的 `op.metadata["transfer_info"]["size"]`。所以 `length` 是后端报告的字节数，不是 tensor 个数，也不是本例另造的容量。

### DataRef 没有什么

DataRef 的字段里没有 reader 数、引用计数或 ACK 状态。它只是一个可序列化的数据描述符，不应被画成会自动跟踪所有读者的智能指针。发送方每次发布都另建生命周期记录，下一步专门讲这些记录。

fan-out 的发送路径逐 target 调用，每个 target 有自己的 DataRef 和 Pending/ACK 生命周期；一个 ACK 不能替另一个 target 确认读取。

### transport 从哪里来

Router 在创建 DataRef 之前按两端位置和数据设备选路。普通 payload 可以使用 `LOCAL_OBJECT`、`MOONCAKE`、`CUDA_IPC` 或 `SHM`；完整 payload 还会扫描 tensor 设备，纯 CPU 走 SHM，不支持的组合会报错。本例固定画 SHM，只讲卡片如何记录选择结果，不展开四种数据平面。

`LOCAL_OBJECT` 是同进程旁路，没有 relay。直接 PyTorch CUDA IPC 也不进入后面的通用 get/ACK 链，因此本章的后续图只针对通用 relay 路径。

### 源码出处

- `sglang_omni/comm/data_ref.py:117-133`：DataRef 字段；`40-67`：`TensorMeta`；`70-99`：`BackendRef` 和字节长度；`135-216`：传输格式、版本 1 与字段校验。
- `sglang_omni/comm/stage_io.py:496-534`：每次发送各建一个 DataRef；`521-524`：`object_id` 包含 `from_stage` 和 `to_stage`。
- `sglang_omni/comm/router.py:215-252`：普通 payload 选路；`263-299`：relay 创建与 `LOCAL_OBJECT` 无 relay；`301-320`：tensor 设备扫描。
- <code>sglang_omni/pipeline/stage/<wbr>runtime.py:774-790</code>：直接 PyTorch CUDA IPC 旁路；`1939-1954`：逐 target 发送。

以上行号对应 `origin/main@0e641996a0c2`。

### 接下来

第 3 步按同样顺序发布两张卡片，每个 target 各建一张 `PendingTransfer`，分别等待自己读者的 ACK。

## 第 3 步 · 每个 target 各有一张 pending 和 ACK

> **一句话：** 两次顺序发送建立两张带目标名字的 `PendingTransfer`；每个 ACK 只推进自己 target 的 watcher。

### 图上是什么

- 两条流程起初都没有发布。上面属于 `talker_ar`，下面属于 `code2wav`。图按实现的逐 target 顺序执行：相位 1–5 完成 `talker_ar` 的写入、pending 登记、DataReady、watcher 和 `job.ready`；相位 6–10 按同样顺序完成 `code2wav`。
- 每条流程的写入都返回 DataRef 和仍存活的 `RelayOperation`，图上把「仍存活」解释为「写入操作未完成」。pending 卡随后得到与第 2 步相同、带目标名字的键，之后 DataReady 才发给这个目标。`job.ready` 只表示发布完成，不表示读者已经消费数据。
- 相位 11 只把 `talker_ar` 的 `ack = waiting` 改为 `ack = done ✓`，`code2wav` 仍在等待。相位 12 才完成第二个 ACK。图中没有全局 ACK，DataRef 里也没有共享的确认计数。
- ACK 让对应 target 的 watcher 继续执行 operation 收尾链。本步不删除 pending；第 5 步展示 SHM 收尾和删除顺序。两个 ACK 都到了，两条 target 链才都能收尾。
- 手机把同样两条流程压成紧凑记录，保留 target 键、`RelayOperation`、发布状态和 ACK 相位。底部状态在手机和桌面上都保留两个 target 的结果。下一步回到 `talker_ar` 接收方，解释它的读取怎样产生 ACK，不声称重放 `code2wav` 的接收路径。

### 每个 target 的调用顺序

1. <code>stage_io.<wbr>write_payload()</code> 抽取并打包 tensor，调用 relay 的 put：得到 `object_id` 带这个目标的 DataRef 和仍存活的 `RelayOperation`。
2. <code>publish_<wbr>data_ready()</code> 按这个 `object_id` 登记 `PendingTransfer`：本次发送的 operations、ACK future 和 watcher 状态。
3. 给这个目标发送 <code>DataReadyMessage(<wbr>data_ref=<wbr>data_ref.to_dict())</code>。
4. 控制消息发出后启动这张记录的 `watch_pending()`。
5. worker 完成这次 job 的 `ready`：等待中的 `send_payload()` 可以返回，runtime 再处理下一个 target。

SHM 使用 `put_chunks_async()`，其他 relay 使用 `put_async()`。两种 put 都返回异步操作及接收端所需元数据；put 完成不是接收方消费完成。`stage_io.write_payload()` 内部的 tensor 抽取和打包属于图外实现细节，本图没有展开。

### PendingTransfer 记什么

每张通用记录各存自己的 `ops`、`ack` future 和 watcher task。它还可以保存可选 KV lease 和终态标志，这些不在图上。ACK 状态在发送方的逐 target 记录里，不在 DataRef 里。

`ack_transfer()` 按 `ack.object_id` 查记录，所以一个 target 的 ACK 不能完成另一个 target 的 future。两次发送共享输入 A，不共享 ACK 或 pending。两个 ACK 都到后，两条 watcher 链都可以收尾；图中没有另造一次全局资源释放。

### 源码出处

- <code>sglang_omni/pipeline/stage/<wbr>runtime.py:1939-1954</code>：逐 target 顺序发送。
- `sglang_omni/comm/stage_io.py:496-534`：写入 payload 并返回 operation；`521-524`：`object_id` 包含目标。
- `sglang_omni/relay/base.py:91-153`：relay 的 put/get 接口和异步操作契约。
- `sglang_omni/comm/engine.py:68-75`：`PendingTransfer` 字段；`222-270`：`send_payload()` 等待 `ready`；`930-971`：按 `object_id` 匹配 ACK；`1011-1061`：worker 写入和 `job.ready`；`1125-1208`：登记 pending、发送 DataReady、启动 watcher。

行号对应 `origin/main@0e641996a0c2`。

### 接下来

第 4 步回到 `talker_ar` 接收方：它按自己的 DataRef 读取并重建 payload，再发送第 3 步匹配到 `talker_ar` 记录的 ACK。

## 第 4 步 · 读完先回 ACK，再交给 scheduler

> **一句话：** 接收方按 DataRef 选择 SHM relay，复制字节后 close 并 unlink 共享块，再把 header 与还原的 tensor 合成 payload、发送 ACK，随后交给 input handler。

### 图上是什么

- 第 1 格解析 DataRef，按 `transport` 选择 relay，并使用 `buffer.info` 找到后端数据。
- 第 2 格按 `buffer.length` 准备 `uint8` 接收空间，调用 `get_async()` 创建 `ShmGetOperation`。上方是源 SHM 块，下方是接收空间。接收空间先从空变成 `复制完成 ✓`，此时源句柄仍未关闭。下一相源块才变成 `SHM A · unlinked`，句柄关闭，随后返回复制后的接收空间用于还原。这些变化都发生在 `wait_for_completion()` 内。
- 第 3 格有两份输入。`DataRef.header` 提供 request id、request 和非 tensor 的 payload 结构，台上简写为「请求 + 非 tensor 结构」。复制后的字节和 `TensorMeta` 还原 tensor。`TensorMeta` 记录每个 tensor 的 path、shape、dtype、device、offset 和 size，台上展示 shape、dtype、device 和 offset。`restore_tensors(header.data, tensors)` 把这些 tensor 插回 header 的结构，得到数据 A。只有复制后的字节并不能还原整份 payload。
- 第 4 格是成功 ACK：`object_id = A→talker_ar`、`success = true`。ACK 回发送方，还原的数据则继续交给 input handler，之后才轮到 scheduler。
- 图的顺序是「复制 → close + unlink → 还原 → ACK → input handler」。ACK 不表示 `talker_ar` 已完成计算，更不表示整个请求已结束。

### SHM 接收链

1. 收到 `DataReadyMessage` 并反序列化 DataRef：对象、传输方式和后端描述。
2. `CommEngine.read_data()`：按 transport 选择 relay 并读取。
3. `pickle.loads(data_ref.header)` 先解出 request id、request 和非 tensor 数据，再读取 buffer。
4. <code>relay.get_async(<wbr>buffer.info,<wbr> dest_tensor)</code>：接收方的 `ShmGetOperation`。
5. `await op.wait_for_completion()`：等待这个 operation；复制和清理都在这次等待内部发生。
6. <code>dest_view[:size].<wbr>copy_(<wbr>src_tensor[:size])</code>：接收空间里的字节。
7. 在同一次等待的 `finally` 里，先 <code>existing_shm.<wbr>close()</code> 再 <code>existing_shm.<wbr>unlink()</code>：关闭接收方句柄，并移除共享块的名字。
8. <code>read_transfer_<wbr>buffer()</code> 返回复制后的字节；切片与 `TensorMeta` 的 path、shape、dtype、device、offset、size 还原 tensor。
9. `restore_tensors(header.data, tensors)` 把这些 tensor 插回 header 的结构。返回的 `StagePayload` 使用 `header.request_id` 和 `header.request`。
10. `DataAckMessage(object_id=A→talker_ar, success=true)`：发送方可匹配的读完回执。
11. input handler 接收 payload，作为后续 scheduler 输入。

失败读取也会回 ACK，但 `success=False` 并带错误信息；随后执行 cleanup 并上报 stage failure。这样的 ACK 表示读取已经终止且失败，不能被理解为成功消费。

### cleanup 不等于统一释放发送方数据

重建后调用的 `relay.cleanup(request_id)` 是 request 级后端清理钩子。`ShmRelay.cleanup()` 什么都不做：具体的 close 和 unlink 已在 `ShmGetOperation.wait_for_completion()` 里完成。Router 会对 active relays 调用通用钩子，但这个函数名不代表再删一次发送方数据。正常发送方收尾由下一步的 ACK watcher 和 `ShmPutOperation` 完成。

### 源码出处

- <code>sglang_omni/pipeline/stage/<wbr>runtime.py:794-801</code>：取出 DataRef、选择 relay、调用 `read_data()`；`802-812`：失败 ACK、cleanup 和 failure；`813-817`：成功 ACK 后交给 input handler。
- `sglang_omni/comm/stage_io.py:826-842`：按字节长度分配接收空间、get 并等待；`505-532`：构造 header；`537-568`：解出 header、还原 tensor、调用 cleanup。
- `sglang_omni/relay/shm.py:142-189`：SHM 先复制，再 close 和 unlink；`261-275`：`ShmRelay.cleanup()` 不执行任何操作。
- `sglang_omni/proto/messages.py:235-273`：`DataAckMessage` 的 `object_id`、`success` 和错误字段。
- `sglang_omni/comm/router.py:409-418`：request 级 relay cleanup。

行号对应 `origin/main@0e641996a0c2`。

### 接下来

第 5 步回到发送方：按 ACK 的 `object_id = A→talker_ar` 找到同一个 pending 键，完成 SHM put、归还写入名额，再删除生命周期记录。

## 第 5 步 · ACK 让 operation 收尾，记录才可删除

> **一句话：** 发送方按 `object_id` 完成 pending 的 ACK future，让 SHM put 收尾、归还一个写入名额，最后删除记录。

### 图上是什么

- 第 1 格收到 `DataAck(A→talker_ar)`。`ack_transfer()` 用完全相同、带目标名字的键找到 `pending[A→talker_ar]`，成功 ACK 会把这张记录里的 ACK future 置为完成。
- 第 1 格还画出 `ack_transfer()` 完成 `pending.ack`，让 `watch_pending()` 得以继续。
- 第 2 格是 `watch_pending()` 的正常 SHM 路径：先调 `mark_receiver_done()`，下方状态从 `接收方：正在读` 变成 `接收方：已读完 ✓`，再等待 `wait_for_completion()`。在这次等待的 `finally` 里，`ShmPutOperation` 调 `sem.release`，图上的空闲名额从一个变成两个，然后等待才返回。
- 第 3 格的 `pending: no key` 和 `pending.pop(key)` 表示只删除生命周期记录；`key` 就是第 1 格可见的 `A→talker_ar`。第 4 步已在复制后关闭接收方句柄、移除共享块名字；这里的 pop 不释放复制后的接收空间。
- 最下面固定顺序：`sem.release` 在 `wait_for_completion()` 的 `finally` 里执行，先于 `pending.pop(A→talker_ar)`。其他 relay 保留各自的资源语义。

### 正常完成链

1. `ack_transfer()` 按 `ack.object_id` 查 pending，找到这次传输的等待记录。
2. 成功 ACK 完成 `pending.ack`，watcher 可以继续。
3. 每个 `op.mark_receiver_done()` 通知具体 operation：接收方已读完。
4. 每个 `op.wait_for_completion()` 等待具体后端收尾。在这次等待的 `finally` 里，<code>ShmPutOperation.<wbr>release_cb()</code> 调用 `sem.release`，归还一个 SHM 写入名额，然后等待才返回。
5. 等待返回后，<code>pending.pop(<wbr>object_id)</code> 删除发送方生命周期记录。
6. 若有 KV lease，执行 `lease.release()` 释放这项额外租约。

收到找不到 pending 的 stale ACK 时直接忽略。失败 ACK 则把异常写入 `pending.ack`，不会让正常成功链假装通过。

### 写入名额限制什么

`ShmRelay` 创建 `sem = asyncio.Semaphore(credits)`，构造参数默认 `credits = 2`。每次 `put_async()` 或 `put_chunks_async()` 都先拿走一个名额，再创建共享块。源码把这些名额叫作 `credits`，图上叫作写入名额。它们限制在途 SHM put 的数量，不限制读者数、字节数，也不是第 1 步的示意空间。本例使用这个默认值，且只有一次 put 在途，所以归还前空闲名额是 `2 − 1 = 1`，归还后是 `1 + 1 = 2`。

正常路径里，`ShmPutOperation.wait_for_completion()` 进入 `finally`，把 operation 标为完成，再调用 `release_cb=self.sem.release`。这个等待返回后，`watch_pending()` 才进入自己的 `finally` 删除 pending。删除记录只是记账，不是归还名额。

### 失败与保留边界

普通失败路径调用 `mark_receiver_failed()` 并等待 operation 收尾。若 KV 传输标记了 `retain_pending_on_failure`，且尚未收到 receiver terminal，watcher 会保留 pending，因为对端仍可能读取，不能过早释放资源。

本图只讲正常 SHM 路径，不把同样的 close/unlink 或 semaphore 规则套到其他后端，也不覆盖上面的失败路径。

### 源码出处

- <code>sglang_omni/pipeline/stage/<wbr>runtime.py:539-557</code>：接收 `DataAckMessage` 并进入 `ack_transfer()`。
- `sglang_omni/comm/engine.py:930-971`：按 `object_id` 匹配 pending、忽略 stale ACK、完成或失败 ACK future；`1210-1224`：正常 operation 完成链；`1260-1268`：删除 pending 和释放可选 lease；`1225-1259`、`1290-1313`：失败与保留路径。
- `sglang_omni/relay/base.py:91-153`：relay 与 operation 的通用接口。
- `sglang_omni/relay/shm.py:100-117`：operation 收尾时调用 `release_cb`；`119-123`：`mark_receiver_done`；`193-237`：semaphore 和每次 put 取一个名额；`239-259`：`release_cb=self.sem.release`。

行号对应 `origin/main@0e641996a0c2`。

### 接下来

第 6 步比较失败终态 ACK 和没有终态 ACK 的 KV 本地失败。两种情况的资源保留规则不同。

## 第 6 步 · 终态回复决定能否提前释放

> **一句话：** 失败终态 ACK 让 SHM 和标记 KV 删除记录、释放资源；KV 本地出错且没有终态 ACK，pending 和租约留下。

### 图上是什么

- 终态 ACK 是接收方的最后回复，成功或失败都算。红色表示失败，橙色表示没有终态回复而保留的资源。
- 上方是新构造的 SHM 传输，`object_id = F→talker_ar`，不是第 5 步的 A。它的 `retain=false`，开场有一张 pending put、一个被占用的写入名额和尚未到达的 ACK。`E` 是读取错误。失败 `DataAck(F→talker_ar)` 把 `receiver_terminal` 设为 true。watcher 随后把接收方标为失败。put 的等待操作移除共享块名字，在 `finally` 归还名额，最后 watcher 才删除 `pending[F→talker_ar]`。
- 空闲名额先从一个变成两个，下一阶段才执行 `pending.pop(F→talker_ar)`。两个阶段分开，避免把删除记录误读成归还名额的原因。
- 下方对比两个独立的分页 KV 例子，ID 分别是 `K→kv_reader` 和 `T→kv_reader`。两例都有 `retain_pending_on_failure=true`，也都有让 KV 资源保持可用的租约，只有失败事件不同。
- K 例的本地发送方在任何 ACK 之前出错，所以 `receiver_terminal=false`。保留条件算出 `true && !false = true`。活动 pending 表移除 `K→kv_reader`，保留列表加入它，租约一直保留到进程退出。本地出错不能证明读者已经停止。
- T 例的 `DataAck(T→kv_reader)` 报告 `success=false`，并把 `receiver_terminal` 设为 true。同一个保留条件算出 `true && !true = false`。watcher 删除 `pending[T→kv_reader]` 并调用 `lease.release()`，保留列表仍为空。
- 这些都是独立构造例，没有运行真实传输或进程故障。

### 三条失败链

1. SHM 接收方用 `DataAckMessage(object_id=F→talker_ar, success=false)` 报告读取失败。`ack_transfer()` 把 receiver 标为终态，并用异常完成 `pending.ack`。
2. 普通失败分支调用 `mark_receiver_failed(E)` 并等待 put。`ShmPutOperation.wait_for_completion()` 捕获错误，调用 `unlink_if_present()`，再在 `finally` 把 operation 标为完成并调用 `release_cb=self.sem.release`。
3. 等待返回后，`watch_pending()` 删除活动 pending。这个分支没有保留记录，所以可选租约也会在这里释放。
4. KV 的 K 例中，失败守卫是 `retain_pending_on_failure && !receiver_terminal`。两个条件都成立。`retain_pending_kv_transfer()` 把记录从活动表移到保留列表。`finally` 因此跳过普通 pending 删除和 `lease.release()`。
5. KV 的 T 例中，`ack_transfer()` 在 `success=false` 时也把 `receiver_terminal` 设为 true，所以保留守卫不成立。watcher 将 operation 标为失败并等待收尾，`finally` 删除 pending、释放租约。紧凑的 T 卡片只画 `pending.pop(T→kv_reader)` 和 `lease.release()` 的结果，没有画 operation 标记失败和等待收尾的调用。

SHM 读取失败后，接收侧还会调用 `comm.cleanup(request_id)` 和 `send_failure()`，本图没有展开。第 4 步的出处已经覆盖通知路径，本步只跟踪发送方资源。

### 代入图上的数

SHM 例子沿用第 5 步的两个写入名额，本次 put 占用一个：

$$F_0=C-H=2-1=1$$

$$F_1=F_0+H=1+1=2$$

KV 失败处理里的保留守卫是：

$$R=\mathrm{retain\_pending\_on\_failure}\land\neg\mathrm{receiver\_terminal}$$

K 例没有终态 ACK：

$$R_K=\mathrm{true}\land\neg\mathrm{false}=\mathrm{true}$$

T 例收到了失败终态 ACK：

$$R_T=\mathrm{true}\land\neg\mathrm{true}=\mathrm{false}$$

| 符号 | 含义 | 来源 |
|---|---|---|
| $C$ | SHM 写入名额总数 | SHM relay 构造参数的默认值 2 |
| $H$ | 本次 put 占用的名额 | 一个在途 put |
| $F_0$ | 收尾前的空闲名额 | 由图上两个名额和占用一个推导 |
| $F_1$ | `sem.release` 后的空闲名额 | 归还名额阶段的 $1+1=2$ |
| $R$ | 失败时是否保留 KV 传输 | `watch_pending()` 中尚未代入值的保留条件 |
| $R_K$ | K 例是否保留 KV 传输 | 图上的本地错误和 `receiver_terminal=false` |
| $R_T$ | T 例是否保留 KV 传输 | 图上的失败终态 ACK 和 `receiver_terminal=true` |

这些数字只描述三个构造例，不是生产故障计数或 benchmark 结果。

### 保留不等于重试或命中缓存

K 例没有拿保留的 KV 记录继续运行、重试或服务另一个请求。发送方只凭本地错误无法知道接收方的终态，因此要把资源钉住。源码把这些失败 pending KV 传输保留到进程退出。T 例已有终态回复，不会进入这个保留列表。

### 源码出处

- <code>sglang_omni/pipeline/stage/<wbr>runtime.py:794-817</code>：SHM 读取失败发送 `success=false`，随后清理请求并通知失败。
- `sglang_omni/comm/engine.py:930-971`：成功和失败 ACK 都把 `receiver_terminal` 设为 true；失败 ACK 用异常完成 future。
- `sglang_omni/comm/engine.py:1210-1268`：watcher 的正常与失败分支、保留守卫、operation 收尾、pending 删除和租约释放。
- `sglang_omni/comm/engine.py:1290-1313`：活动 pending 移入 `retained_pending_kv_transfers`；`153-154`：失败 pending KV 传输一直保留到进程退出。
- `sglang_omni/relay/shm.py:100-117`：SHM 失败移除共享块名字，并在 `finally` 归还名额；`125-129`：`mark_receiver_failed`。

行号对应 `origin/main@0e641996a0c2`。

### 接下来

第 7 步回到 F 和 K，这次一直没有 ACK。等待回执超时而没有收到终态回复时，两种记录会怎样处理？

## 第 7 步 · 没有 ACK 时，两种记录怎样收尾

> **一句话：** 默认 30 秒回执等待超时后，普通 SHM 清理资源；标记 KV 没收到终态 ACK，保留 pending 和租约。

### 图上是什么

- 这是第 6 步 F、K 两个构造例的独立无 ACK 运行，没有真实计时器。SHM 保持 `object_id = F→talker_ar`，KV 保持 `object_id = K→kv_reader`。固定源码的默认值是 `ack_timeout_s = 30 s`。每次 ACK 等待和每次 operation 等待各自有这个超时，不是整次传输共用 30 秒。
- 手机上，SHM 和 KV 先后使用同一个面板位置，不再上下叠两张高面板。最后一相保留两种结果的摘要和 SHM 清理链。
- 上方 SHM 例子一直没有 ACK。ACK 等待抛出 `TimeoutError`，记作 `E`，`receiver_terminal` 仍为 false。watcher 调用 `mark_receiver_failed(E)`。SHM 等待随后移除共享块名字，并在 `finally` 归还一个写入名额，空闲数从一变二。之后 watcher 才删除 `pending[F→talker_ar]`。
- 下方 KV 例子的 `retain_pending_on_failure = true`。ACK 等待同样超时，且没有终态 ACK。保留条件因此成立：活动 pending 表移除 `K→kv_reader`，保留列表加入 `K→kv_reader`，租约一直保留到进程退出。留下的传输不会重跑，也不会变成就绪的请求工作。
- 红色表示超时，橙色表示保留的 KV 资源。超时是发送方本地得到的结果，不是接收方的终态回复。

### 代入图上的数

固定源码的回退超时为：

$$T=30\,\mathrm{s}$$

SHM 名额沿用第 5 步的两个名额和一个在途 put：

$$F_0=2-1=1,\qquad F_1=1+1=2$$

KV 的保留条件为：

$$R=\mathrm{retain\_pending\_on\_failure}\land\neg\mathrm{receiver\_terminal}=\mathrm{true}\land\neg\mathrm{false}=\mathrm{true}$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $T$ | 一次 ACK 或 operation 等待的超时 | `CommEngine` 的回退 `ack_timeout_s`，30 秒 |
| $F_0$ | 收尾前的空闲 SHM 名额 | 两个名额减去本次 put 占用的一个 |
| $F_1$ | `sem.release` 后的空闲名额 | 归还阶段的 $1+1=2$ |
| $R$ | 这次 KV 超时是否保留 pending | `watch_pending()` 的保留条件 |

operation 等待也接收 `timeout=self.ack_timeout_s`。SHM 例子已经通过 `mark_receiver_failed(E)` 让这次等待异常结束，所以图中没有第二段 30 秒等待，也没有 60 秒总时长。

### 为什么超时不算终态 ACK

等待结束时，`asyncio.wait_for()` 在本地抛出 `TimeoutError`。这个过程没有生成 `DataAckMessage`，因此不会把 `receiver_terminal` 设为 true。普通失败分支把 SHM operation 标为失败并释放资源。KV 保留分支则留下记录，因为没有回复不能证明接收方已经停止。

这些结果来自固定源码的实现。例子没有测量真实超时、网络故障或接收方状态。

### 源码出处

- `sglang_omni/comm/engine.py:145-147`：30 秒回退 `ack_timeout_s`；`1210-1268`：每次等待的超时、普通失败清理和保留条件；`1290-1313`：把记录移到保留列表。
- `sglang_omni/relay/shm.py:100-117`：SHM 失败收尾和 `finally` 中的 `release_cb`；`125-129`：`mark_receiver_failed`；`131-139`：`unlink_if_present`。

行号对应 `origin/main@0e641996a0c2`。

### 接下来

现在可以回答章首问题：DataRef 帮读者找数据，pending 记录读取状态，终态 ACK 告诉发送方怎样清理才安全。留下的 `K→kv_reader` 传输仍在等待，不是就绪工作。下一章用另起的就绪 Llama 例子作对照：就绪请求何时能共用一次权重读取，凑批何时只增加等待？
