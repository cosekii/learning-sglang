# 四本书制作进度

更新：2026-11-27。分数为 `EVAL.md` 原 12 项的 24 分制平均分；`—` 表示尚未评分。原标为「完成」的章节仍需逐步补易读性评分，易读分未满 12 不算新标完成。

## 本轮记录

- 修旧 Learning ML Systems 第 6 章 Step 7 的 ML-48 跨章接缝：八相把 256 条全局记录接回统一 `train` 的五项工作，依次形成 pack、actor loss、backward、optimizer update 和返回后的 offload。舞台明确本章 Megatron 路径，Ch.8 Steps 3 and 4 仅指向 FSDP2 的另一构造例；自带 `--colocate` 启用 offload，Step 8 复制 `v1` 到 rollout 与优化器更新分开。双语组件、MDX、deep 与生成 transcript 已同步，ML-60 的图外字段边界保持不变；未改 ML 08、其他书、共享 drawer、`.bot/memory/`，未开第 14 章。作者修复待协调固定复审，不自行销项。
- Step 7 独立 `explore` 最终冷读 **PASS**：R1–R5 **10/10**、机制 R6 **2/2**、原十二项 **24/24**、0 剩余内容洞。`build`（60 页）、Step 7 `readability`、`deep-check 06`、`zh-check`、英中全章与中文 Step 7 三宽度 `mobile`、`git diff --check` 全过；两次 transcript 均为 **1,730 词**、SHA-256 `c1b6a880…64af040`。定向审计 **54 状态、42/42 转变、8 deep**，最低 **10.390625 CSS px**，重叠、出界、页面与 deep 横溢和 `failures` 均为 0。当前模型不能读 PNG，视觉与整章 verdict 待协调；未跑全站回归、真实训练或 GPU。本轮类型：**修旧**。

- 修旧 Learning SGLang Omni 第 7 章 Step 3 的 Omni-11 第三部分：三幅独立面板各持有一份 2 GiB 申报，依次上演 `consumed=false`、第一次领取、空情况清理检查与第二次领取、零／一／二次领取结果。双语组件、MDX、deep 与生成 transcript 已同步；Steps 1–2 和 Steps 4–6 未改。Step 3 作者修复完成，待协调固定复审，不自行关闭 Omni-11；下一最小单元是 Step 4 的权重 alias 与私有 KV 形成过程。
- Step 3 作者参考值为 R1–R5 **10/10**、机制 R6 **2/2（DOM）**、原十个非视觉项 **20/20**、0 新内容洞；独立 `explore` 首轮指出三处内容问题，修复后复审 **PASS**。`build`（60 页）、Step 3 `readability`、`deep-check 07`、`zh-check`、英中全章与中文 Step 3 三宽度 `mobile`、`git diff --check` 全过；两次 transcript 均为 SHA-256 `51b0cca9…b918cc8b`。定向矩阵 **10 组合、40 状态、30/30 转变、43 张 PNG、3 个双语 deep 视图**，最低 **10.760 CSS px**，重叠、出界、页面与 deep 横溢均为 0。当前模型不能读取 PNG，原 #4/#5、视觉与整章 verdict 待协调；未跑全站回归、真实 SGLang-Omni、模型或 GPU。本轮类型：**修旧**。

- 修旧 Learning SGLang Omni 第 7 章 Step 2 的 Omni-11 第二部分：direction 指定的 Step 1 已在开始 HEAD `7b1c881` 完成并推送，本轮不回改待审批次，承接同章下一 P0 最小单元。两幅同尺面板依次上演比例与上限输入、40／72 GiB 比例字节、加 20 GiB reserve 后的 60／92 GiB 总量和容量结果；双语组件、MDX、deep 与生成 transcript 已同步，Step 1 和 Steps 3–6 未改。Step 2 作者修复完成，待协调固定复审，不自行关闭 Omni-11；下一最小单元是 Step 3 的 KV 领取过程。
- Step 2 作者参考值为 R1–R5 **10/10**、机制 R6 **2/2（DOM）**、原十个非视觉项 **20/20**、0 新内容洞；独立 `explore` 首轮指出两处呈现／说明问题，修复后复审 **PASS**。`build`（60 页）、Step 2 `readability`、`deep-check 07`、`zh-check`、英中全章与中文 Step 2 三宽度 `mobile`、`git diff --check` 全过；两次 transcript 均为 SHA-256 `e8a07d60…2959a40`。定向矩阵 **10 组合、40 状态、30/30 转变、43 张 PNG、3 个双语 deep 视图**，最低 **10.760 CSS px**，重叠、出界、页面与 deep 横溢均为 0。当前模型不能读取 PNG，原 #4/#5、视觉与整章 verdict 待协调；未跑全站回归、真实 SGLang-Omni、模型或 GPU。本轮类型：**修旧**。

- 修旧 Learning ML Systems 第 8 章 Step 4 的 ML-48 第二段：八相展示 forward／拆包、ratio、advantage＋clip、裁剪后的 loss、逐记录 masked mean、两包 backward、一次 `optimizer.step()` 和条件 `sleep/offload`。DP1 打包与 DP8 显存例分开，保留 Step 3 packing 和 7 GB 参数表账；构造例得到 `pg_loss=-0.4490`，双语 deep 补零 mask 反例与 `offload → rollout onload → update_weights` 顺序。作者修复待协调固定复审，不自行销项；Ch.6 Step 7 和其余 ML-48 范围仍未闭合，未开第 14 章。
- Step 4 独立 `explore` 最终冷读 **GO**：R1–R5 **10/10**、机制 R6 **2/2**、原十二项 **24/24**、0 剩余硬阻塞。`build`（60 页）、Step 4 `readability`、`deep-check 08`、`zh-check`、英中全章与中文 Step 4 三宽度 `mobile`、`git diff --check` 全过；两次 transcript 均为 **2,511 词**、SHA-256 `e6e76f60…939056`。定向审计 **64 状态、56/56 转变、8 deep**，最低 **10.806 CSS px**，重叠、出界、deep 横溢和 `failures` 均为 0。当前模型不能读 PNG，视觉与整章 verdict 待协调；未跑全站回归、真实训练或 GPU。本轮类型：**修旧**。

- 修旧 Learning SGLang Omni 第 7 章 Step 1 的 Omni-11 第一部分：同一组构造数值在同一张长条上逐相形成总显存 80 GiB、权重 60 GiB、剩余 KV 预算 20 GiB 和 75%／25% 的比例结果，不使用 before／after 结果卡。双语组件、MDX、deep 与生成 transcript 已同步；Steps 2–6 未改。Step 1 作者修复完成，待协调固定复审，不自行关闭 Omni-11。
- Step 1 作者参考值为 R1–R5 **10/10**、机制 R6 **2/2（DOM）**、原十个非视觉项 **20/20**、0 新内容洞，独立 `explore` 冷读 **PASS**。`build`（60 页）、Step 1 `readability`、`deep-check 07`、`zh-check`、英中全章与中文 Step 1 三宽度 `mobile`、`git diff --check` 全过；两次 transcript 均为 SHA-256 `f1f46fdb…d721d8`。定向矩阵 **24 状态、18/18 转变、27 张唯一 PNG、3 个双语 deep 视图**，最低 **11.760 CSS px**，重叠、出界、页面与 deep 横溢均为 0。当前模型不能读取 PNG，原 #4/#5、视觉与整章 verdict 待协调；未跑全站回归、真实 SGLang-Omni、模型或 GPU。本轮类型：**修旧**。

- 修旧 Learning SGLang Omni 第 6 章全部 8 步的 Omni-10：direction 指定的 Omni-52 已在开始前由 `66016e7` 完成，本轮不返工待复审批次，按 owner rule 接着做本书开放 P0。逐步动画覆盖收集等待、AR 补位、encoder 收集、帧预算拒绝、两条 vocoder 合算路径、历史吞吐、两类准入拒绝和直接响应 poll；Step 2 同时补上 Omni-63 的灰色 finished A。八个教程提交 `ff6bf9a`…`5fa7ca3` 已推 origin，均待协调固定复审，不自行销项；未改其他章或其他书。
- 八步作者与独立 `explore` 非视觉复评为 R1–R5 **80/80**、机制 DOM **16/16**、原十个非视觉项 **160/160**、0 新内容洞；reviewer 首轮指出的 Step 2 空行标签矛盾已修复并复验 **PASS**。最终 `build`（60 页）、八步 `readability`、`deep-check 06`、`zh-check`、英中全章与中文改动步三宽度 `mobile`、`git diff --check` 全过；transcript 两次哈希一致（2,437 词，`8f4f6e9b…b94d`）。全矩阵 **48 组合、222 状态、174/174 转变**，Step 2 修复另复验 **6 组合、24 状态、18/18 转变**；最低 **10.806 CSS px**，重叠、出界和几何失败为 0。双语 deep **32 视图**无横溢；桌面抽屉缩舞台和手机焦点仍归共享 ML-21／22。当前模型不能读 PNG，视觉、原 #4/#5、整章 verdict 与 Omni-10／63 销项待协调；未跑全站回归、真实 SGLang-Omni、模型或 GPU。本轮类型：**修旧**。

- 修旧 Learning ML Systems 第 8 章 Step 3 的 ML-48 第一段：在 forward 前新增统一 `train` 与动态 packing，分清 first-fit 包数和均衡成员，展示 `flat_tokens → tokens` 与 `cu_seqlens`。构造 cap 4 的例子和生产 cap 9,216 分开。Step 3 作者参考值为 R1–R5 **10/10**、机制 R6 **2/2**、非视觉原项 **20/20**、0 新内容洞，独立 `explore` 复审 **PASS**。`build`、目标静态门、英中三宽度 mobile 和 **48 状态／40 转变／8 deep** 审计通过，最低 **10.390625 CSS px**。ML-48 尚未完成，待后续 Step 4–6 与 Ch.6 Step 7。

- 修旧 Learning ML Systems 第 6 章 Step 7 的 ML-60（direction 指定最小单元）：舞台与 caption 保持 `tokens · lengths · rewards`，双语 deep 把 `raw_reward` 等额外字段移入显式「图外字段 · 未画出」，并准确保留首份样本 metadata 含 `raw_reward` 时才替换后处理原始分列表的条件。双语 MDX 出处同步；符号表长标识补断行机会，清掉本步 360／390 px deep 横溢。组件无需改动，ML 13 Step 8 的 `6fcb7d0` 未回改，未重开 ML 07，未开第 14 章。教程修复待协调固定复审，不自行销项。
- Step 7 作者参考值为 R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、0 新内容洞；独立 `explore` 首轮 FAIL 后修正首份样本条件，复审 **PASS**。`build`（60 页）、Step 7 `readability`、`deep-check 06`、`zh-check`、英中 Step 7 三宽度 `mobile`、`git diff --check` 全过；两次 transcript 均为 **1,551 词**、SHA-256 `f203326b…d13cf7`。定向审计 **24 状态、18/18 个机制转变、8 个 deep 状态**，普通舞台最低 **11.760416666666666 CSS px**，重叠、出界、deep 横溢和 `failures` 为 0。固定协调 **80/80、16/16、191/192** 基线不改写；共享 ML-21／22、视觉与整章 verdict 待协调，当前模型不能读 PNG。本轮类型：**修旧**。

- 修旧 Learning ML Systems 第 12 章 Step 5 的 ML-18：同一新增共享表卡片展示 embedding 与 LM head 的前向用途，分开 target 主干与共享表的辅助 CE 零梯度边界；MTP 梯度正常计算，主 RL 仍更新 target 与共享表。双语 deep 补三组参数公式和图外 `make_viewless_tensor`／`functional_call` 实现，顺手把 ML-34 不存在的「蓝线路径」改成实际蓝色卡片和 CE 行。教程提交 `f7a492f` 待协调固定复审，不自行销项；ML-55 与 ML-63／64 的待复审批次未回改，未开第 14 章。
- Step 5 作者参考值为 R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、0 新内容洞，两个独立 `explore` 复审均 **PASS**。rebase 后 `build`（60 页）、Step 5 `readability`、`deep-check 12`、`zh-check`、英中全章与中文 Step 5 三宽度 `mobile`、`git diff --check` 全过；两次 transcript 均为 **2,189 词**、SHA-256 `1f085248…a1e5`。定向审计 **40 个状态、32/32 个机制转变、8 个 deep 状态、39 个唯一 PNG 哈希**，最低 **10.8425625 CSS px**，重叠、出界和 `failures` 为 0。固定协调基线不改写；当前模型不能读 PNG，视觉、原 #4/#5 和整章 verdict 待协调。本轮类型：**修旧**；下一单元按本书 P1 顺序处理 **ML-20**。

- 修旧 Learning SGLang Omni 第 6 章 Step 4 的 Omni-52：fit／over budget 两面板统一使用 27,000 帧比例尺、相对面板原点 16 和同一 24,000 帧 limit 公式；A、B 在两图中等宽，accepted 的 A+B+remaining 正好到 limit，rejected 到 27,000。双语组件、MDX、deep 与生成 transcript 已同步，同一 deep 源码路径补了断行点。教程修复待协调固定复审，不自行销项；未改 Omni 05、Omni 13 Step 9、其他章或其他书。
- Step 4 作者与独立 `explore` 非视觉复评为 R1–R5 **10/10**、0 新内容洞、**PASS**；R6 仍归 Omni-10，不在本次比例尺修复中重复申报，原 #4/#5 和整章分数不由本轮改写。`build`（60 页）、Step 4 `readability`、两次哈希一致的 transcript（2,281 词，`f55b4c05…e2324eba`）、`deep-check 06`、`zh-check`、英中全章与中文 Step 4 三宽度 `mobile`、`git diff --check` 全过。定向 DOM 审计 **11 状态**，直接／前步入口、英中桌面与三宽度手机均验算 `width/value`、原点和 limit；最低 **10.760 CSS px**，重叠、SVG 出界和页面横溢为 0。当前模型不能读 PNG，视觉与协调 verdict 待审；未跑全站回归、真实 SGLang-Omni、模型或 GPU。本轮类型：**修旧**。

- 修旧 Learning ML Systems 第 13 章 Step 8 的 ML-63／64：中文 caption 明确两条响应分别有 7 和 12 个 token；双语 deep 声明代入例的 pad ID 为 0，并解释 pad ID 非 0 时原始 response mask 的 padding 格是该 ID，但 attention mask 为 0，最终 padding mask 仍为 0。教程提交 `6fcb7d0` 待协调固定复审，不自行销项；ML-52／53 保持关闭，既有 ML-55 提交未回改，未开第 14 章。
- Step 8 作者参考值为 R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、0 新内容洞，独立 `explore` 冷读 **PASS**。rebase 后 `build`（60 页）、Step 8 `readability`、哈希一致的 `transcript`（1,833 词，`b39adf25…e6cb0e`）、`deep-check 13`、`zh-check`、英中全章与中文 Step 8 三宽度 `mobile`、`git diff --check` 全过；定向审计 **24 个状态、18/18 个机制转变、4 个 deep 状态**，最低 **10.175376647834275 CSS px**，重叠、出界和 `failures` 为 0。固定 `0ad6a13` 的协调 **80/80、158/160、16/16、190/192、NO-GO** 基线不改写；当前模型不能读 PNG，视觉、原 #4/#5 和整章 verdict 待协调。本轮类型：**修旧**。

- 修旧 Learning SGLang Omni 第 13 章 Step 9 的 Omni-51：direction 指定的 Omni-50 已由当前 HEAD 的 `ac65a00`、`308a9d5` 完成，保留待复审批次，不重复返工；按上一轮报告的下一单元处理本项。Step 9 改为八相：warmup 1 发送、HTTP 200，warmup 2 发送、HTTP 200 后就绪，再进入 A/B、两类记录和听者时钟。`max(process.num_replicas) = 2` 与 pinned `serve/launcher.py` 的顺序请求、逐个 200、全部成功才 `UP` 一致；双语组件、MDX、deep 与 transcript 已同步，教程修复待协调固定复审，不自行销项。
- Step 9 作者参考值为 R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、0 新内容洞，独立 `explore` 冷读 **PASS**。`build`（60 页）、十步 `readability`、两次一致的 transcript（3,586 词，`9f5e5a3f…7796`）、`deep-check 13`、`zh-check`、英中全章与中文 Step 9 三宽度 `mobile`、`git diff --check` 全过。定向审计 **6 组合、48 状态、42/42 转变**，最低 **10.806 CSS px**；双语 deep **8 视图**。桌面抽屉缩舞台与焦点仍属共享 ML-21／22。当前模型不能读 PNG，视觉与整章 verdict 待协调；未跑真实服务器、warmup、模型或全站回归。本轮类型：**修旧**；下一单元按本书 P1 顺序处理 **Omni-52**。

- 修旧 Learning ML Systems 第 7 章 Step 5 的 ML-55：同一桶卡片按 `restored → pp-ep → tp → unpad → hf → handles → loaded → cleared` 改变对象状态，有序记录严格上演 `PP/EP broadcast → TP gather → unpad → HF layout → handles → ray.get → clear`。句柄和 `ray.get` 返回后的转换副本都保持存活，`clear` 后才释放，Bucket 2 随后上卡；桌面、手机、MDX 与双语 deep 同序，padding 改为条件措辞。教程提交 `622eac2` 待协调固定复审，不自行销项；ML-41～44 与 ML-50 的关闭结论不变，Step 7 未改，ML-52 保持独立，未开第 14 章。
- Step 5 作者参考值为 R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、0 新内容洞。独立 `explore` 首轮 FAIL 后逐项返工，第二轮 **PASS**。`build`（60 页）、Step 5 `readability`、两次哈希一致的 `transcript`（2,161 词，`8aab5d02…7059`）、`deep-check 07`、`zh-check`、英中全章与中文 Step 5 三宽度 `mobile`、`git diff --check` 全过；定向审计 **80 个状态、72/72 个机制转变、64 个同桶状态变化、4 个 deep 状态、77 个唯一 PNG 哈希**，最低 **10.233 CSS px**，重叠、出界和 `failures` 为 0。当前模型不能读 PNG，视觉、原 #4/#5 和整章 verdict 待协调；固定 `88fc4d1` 的整章 NO-GO 基线不变。本轮类型：**修旧**。

- 修旧 Learning SGLang Omni 第 5 章 Steps 1–3 的 Omni-09：Step 1 以四相演示覆盖读错、读完 A 和 B 进入；Step 2 以三相构造 DataRef 并预览字段使用，明确尚未发布；Step 3 以六相演示写入返回、pending、DataReady、watch_pending 和 job.ready。教程提交 `b89db6c`、`975362f`、`54777a1`，另附 deep 手机呈现修复和最终证据；Steps 4–5 未重做。Omni-09 待协调固定复审，不自行销项；下一单元按协调顺序处理 Omni-51。
- Steps 1–3 作者参考值均为 R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、新内容洞 **0**，独立 `explore` 逐步及整单元冷读均 **PASS**。`build`（60 页）、五步 `readability`、transcript（1,249 词，`4d0035fb…8609ea04`）、`deep-check 05`、`zh-check`、英中全章与中文 Steps 1–3 三宽度 `mobile`、`git diff --check` 全过。动画矩阵 **18 组合、78 状态、60/60 转变**，最低 **11.760 CSS px**；双语 deep **18 视图**。桌面抽屉缩舞台与焦点仍属共享 ML-21／22。当前模型不能读 PNG，视觉与整章 verdict 待协调；未跑全站回归或真实 SHM 传输。本轮类型：**修旧**。

- 修旧 Learning ML Systems 第 13 章 Step 8 的 ML-53：桌面、手机和双语 deep 都以 padding 后的 batch 自包含收尾，明确本章不测量模型生成、工具执行和训练的等待，删除指向未 ready 第 14 章的最长等待问题。实际末步没有下一章链接；padding 与两种 mask 的相位机制不变。双语来源长标识和路径加断行机会，手机 deep 横溢归零。教程修复待协调固定复审，不自行销项；共享 ML-21／22 未改，未开第 14 章。
- Step 8 作者参考值为 R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、0 新内容洞，独立 `explore` 对 ML-53 内容冷读 **PASS**。`build`（60 页）、八步 `readability`、两次哈希一致的 `transcript`（1,831 词，`bbf34686…042d`）、`deep-check 13`、`zh-check`、英中全章与中文 Step 8 三宽度 `mobile`、`git diff --check` 全过；定向审计 **24 个状态、18/18 个机制转变、4 个 deep 状态**，普通舞台最低 **10.175376647834275 CSS px**，重叠和出界为 0。桌面 deep 打开后舞台最低 **5.746527777777778 CSS px**，仍属共享 ML-21；当前模型不能读 PNG，视觉、原 #4/#5 和整章 verdict 待协调。本轮类型：**修旧**。

- 修旧 Learning ML Systems 第 13 章 Step 5 的 ML-52：三个同刻度面板对照每轮拼接与先 buffer 再拼接，依次形成两种输出和共享的输入／输出生命周期。每轮做法明确下一轮会重抄当前 3 行；两种做法在拼接时都保留 `2+1+3=6` 行输入和输出，峰值是否下降标为未测量。双语 deep 对齐图外下一轮、构造行数和 pinned 来源，教程修复待协调固定复审，不自行销项；ML-53 与其他开放项未改，未开第 14 章。
- Step 5 作者参考值为 R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、0 新内容洞，独立 `explore` 冷读 **PASS**。`build`（60 页）、八步 `readability`、两次哈希一致的 `transcript`（1,830 词，`2386763e…4ca3`）、`deep-check 13`、`zh-check`、英中全章与中文 Step 5 三宽度 `mobile`、`git diff --check` 全过；定向审计 **24 个状态、18/18 个机制转变、4 个 deep 状态**，最低 **10.130859375 CSS px**，重叠和出界为 0。当前模型不能读 PNG，视觉、原 #4/#5 和整章 verdict 待协调。本轮类型：**修旧**；下一单元按本书 P1 顺序处理 ML-53。

- 修旧 Learning SGLang Omni 第 5 章 Steps 4–5 的 Omni-50：Step 4 以七相上演 `get_async → ShmGetOperation`、等待内复制、close/unlink、接收空间返回、副本还原和成功 ACK；Step 5 以六相上演 `pending.ack.set_result`、receiver done、等待内 `finally: sem.release` 和最后的 pending 删除。教程提交 `ac65a00`，Step 5 caption 与证据另随本单元收尾；Omni-50 待协调固定复审，不自行销项。Steps 1–3 未改，Omni-09 保持开放。
- Steps 4／5 作者参考值均为 R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、新内容洞 **0**，独立 `explore` 冷读最终 **PASS**。`build`（60 页）、五步 `readability`、transcript（1,213 词，`95f15493…bd78`）、`deep-check 05`、`zh-check`、英中全章与中文 Steps 4／5 三宽度 `mobile`、`git diff --check` 全过。动画矩阵 **12 组合、78 状态、66/66 转变**，最低 **11.760 CSS px**；双语 deep **12 视图**。桌面抽屉缩舞台与焦点仍属共享 ML-21／22。当前模型不能读 PNG，视觉与整章 verdict 待协调；未跑全站回归或真实 SHM 传输。本轮类型：**修旧**；下一单元先处理同章 P0 Omni-09（Steps 1–3），再按协调顺序处理 Omni-51。

- 修旧 Learning ML Systems 第 7 章 Step 7 的 ML-50：保留 7.047→2.202 秒和 33 ms 拆解，新增首次通信与 warm-up 的先后对照，并在同一秒数比例上补 1B 约 0.5 秒、8B 约 0.6 秒；双语 deep 与 MDX 补齐 barrier 调用、CI 设备边界和 `readme.md:1061-1093`。教程提交 `e8a69d1` 待协调固定复审，不自行销项；ML-55 和其他开放项未改，未开第 14 章。
- Step 7 作者参考值为 R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、0 新内容洞，独立 `explore` 冷读 **PASS**。`build`（60 页）、Step 7 `readability`、两次哈希一致的 `transcript`（2,072 词，`1086e264…e021`）、`deep-check 07`、`zh-check`、英中全章与中文 Step 7 三宽度 `mobile`、`git diff --check` 全过；定向审计 **36 个状态、30/30 个机制转变、4 个 deep 状态**，最低 **10.14125 CSS px**，四条时间柱同尺验算通过，重叠和出界为 0。当前模型不能读 PNG，视觉、原 #4/#5 和整章 verdict 待协调；固定 `4c4a536` 的整章 NO-GO 基线不变。本轮类型：**修旧**。

- 修旧 Learning SGLang Omni 第 13 章 Step 5 的 Omni-49：教程提交 `5f8d372`。旧例 `PREVIOUS · 32,768 tokens` 与 `CURRENT DEFAULT · 65,536 tokens` 并排，四根柱共用 0–90 GB 刻度。当前 KV **6.291456 GB**、移卡前 **88.891456 GB**、移走 8 GB talker 后 **80.891456 GB**，仍超 **0.891456 GB**；不再误称当前默认移卡后放得下。双语 deep、MDX 出处、数字常量与生成 transcript 已同步。
- Step 5 作者参考值为 R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、新内容洞 **0**，独立 `explore` 冷读 PASS；协调固定 `bd4aa5d` 的整章 GO 基线不改写，Omni-49 待固定复审。`build`（60 页）、十步 `readability`、两次一致的 transcript（3,519 词，`d0349f41…beaf9`）、`deep-check 13`、`zh-check`、英中全章与中文 Step 5 三宽度 `mobile`、`git diff --check` 全过。动画矩阵为 **6 组合、30 状态、24/24 转变**，同尺几何失败为 0，最低 **11.578 CSS px**；双语 360／390／1440 px 六个 deep 视图的内容与溢出检查通过。桌面抽屉缩舞台仍属共享 ML-21，本单元未改。下一单元按协调顺序处理 Omni-50，不重做待审内容。

- 修旧 Learning SGLang Omni 第 11 章的 Omni-48／66／67：Steps 1／4 统一为 Slow sample→reset＋Fast call 0→`sem_id/c0`→Fast calls 1–9，Step 5 先重置 Fast KV 再进入下一次 Slow 输入；Step 1 补 `preprocessing → tts_engine → vocoder` locator，并用 22 个非结束接受帧、45,056 个采样点、约 1.022 秒和 220 次 Fast 调用补回生成规模。教程提交为 `6f53cbc`、`9ae66a2`，均待协调固定复审，不自行销项。Steps 7／8、Ch.12、Omni 13／14／15、其他书和第 1 本受保护英文原文未改。
- Steps 1／4／5 作者参考值均为 R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**；两个独立只读复审均 PASS、0 非视觉洞。固定 `ef82fe9` 的协调 **80/80、16/16、190/192、NO-GO** 基线不变。`build`（60 页）、八步 `readability`、两次哈希一致的 `transcript`（2,313 词，`c92cdd4d…4eed9`）、`deep-check 11`、`zh-check`、英中全章与中文改动步三宽度 `mobile`、`git diff --check` 全过。动画矩阵为 **18 组合、132 状态、114/114 转变**，双语 deep 为 **12 视图**，最低 **10.806 CSS px**，重叠和出界为 0。当前模型不能读 PNG，视觉、原 #4/#5 和整章 verdict 待协调。按 direction 停下，不提前处理 Omni-49～65。

- 修旧 Learning ML Systems 第 7 章的 ML-41～44（direction 在 ML-19 后指定的同章四项）：Step 2 只引入 `checkpoint`，用「权重数值／权重位置」保留三路线地图，磁盘按保存→读取→装入自己那份播放；Steps 2／4／7 的图外实现和测量设置显式移出「图上是什么」；Step 5 deep 对齐 Bucket 1 清空、Bucket 2 上卡的末相；Step 6 桌面、手机和双语 deep 统一弃用部分更新的模型。教程提交为 `ffc1bca`、`be75f4e`、`7115a57`、`2174628`、`65f3033`，均待协调固定复审，不自行销项；ML-50／55 未混入本轮。
- 独立 `explore` 冷读对四项全部 **PASS**、剩余内容洞 **0**；五个改动步的作者参考值均为 R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**。`build`（60 页）、八步 `readability`、两次一致的 `transcript`（1988 词）、`deep-check 07`、`zh-check`、英中本章与中文改动步三宽度 `mobile`、`git diff --check` 全过；定向审计 **166 个状态、134/134 个机制转变、10 个 deep 状态**，最低 **10.91015625 CSS px**，重叠和出界为 0。当前模型不能读 PNG，视觉待协调；协调固定 `ef9b2bf` 的整章 NO-GO 基线不变。本轮类型：**修旧**；下一单元按 direction 分开处理 ML-50／55，不开新章。

- 规划 Inside Voxt 性能公开谱系（direction 的「下一单元先改规划」）：`docs/plan-voxt.md` 新增「性能公开谱系（规划）」一节，排入六个主题——停止到出字、分段识别、预填和复用、流式整理、启动、评测口径，各标落点（第 4／6／10／11／16 章相关步）、方案 PR 链、可引数字及其 head／机器／样本／证据边界和未闭环项；事实只用 `.bot/perf-public.md`（SHA-256 `f79e8657…74ffb8`，与 direction 一致）与 sglang-omni main 公开代码和 PR，并写明模板（瓶颈→方案→PR→head 演变→数字边界→合入→发布→真机验收→未闭环）与禁写项（群名、聊天原文、人名、机器名、NAACL、旧 head 数字当当前结果）。制作顺序补一行：先补 04、06 指向，再写各落点，口径随第 16 章完成。不开新章、不改任何教程源码。
- 同步 Voxt 11 评分卡（direction 的「下一写作轮同步评分卡」）：机制 R6 按协调固定 `2760565` 的 Step 3 GO 从 `fa8d912` 的 **9/12** 升为 **10/12**（逐步 2、2、2、1、1、2）；内容分保持协调 `6467ab7` 的 R1–R5 **54/60**、原十个非视觉项 **119/120**、静态 R6 **12/12**、原 #4/#5 **24/24**、原十二项 **143/144**，整章 NO-GO 不变；Step 4 冻结待独立复审，Step 5（1/2）不动。本轮只改规划与记录，无教程 diff，未重跑机械门；未跑全站回归、真实 Voxt、模型或更新。本轮类型：**修旧**；下一单元等 direction（Step 4 复审结果，或按规划补 04／06 性能指向）。

- 修旧 Inside Voxt 第 10 章《文件转写的另一条传送带》（direction 的 Voxt 10 最小单元）：第 4 步动画从「看不见的 RAF」修为可见——clock 移到波形所在步，删掉恒假的 `step === 2` 守卫，并修掉 `(now-t0)/SLOW` 只扫半程的旧错，播放头 5 s 扫完 0–8 s、rest 1.4 s 循环，进入 2.90–3.35 s 安静窗时窗口加框；手机补安静窗小框，loops 标签下移避开标题。第 9 步英文公式改三分支（失败无输出／`-o -` 或无 `-o` 写标准输出／`-o FILE` 一次 WriteFile），符号表补 `-o` 行、代入补 stdout 行；中文第 9／11 步补齐公式、符号表和代入；第 11 步 ARIA 收窄为只问模型文件。协调基线 `04ded697` 不变：R1–R5 **110/110**、原十个非视觉项 **217/220**、原 #4/#5 **44/44**、原十二项 **261/264**、机制 R6 **0/22**；本轮修复待复审，不自行记 GO。
- `npm run build`（60 页）、本章 `transcript`（两次逐字一致，只多第 4 步一行 `loops`）、`readability`（0 机械问题）、`deep-check 10`、`zh-check`、英中本章与中文第 4 步 360/390/430 px `mobile` 均通过。逐相审计 `.bot/out/voxt10-step4-audit.mjs`：英中桌面＋英中 390 px 共 4 组 × 40 次采样，第 3 步无播放头，第 4 步播放头持续前进并扫过 6500 ms 以上，高亮只出现在安静窗内，桌面最低字号 ≥10 CSS px，重叠／出界为 0；12 张 PNG 与 `report.json` 在 `.bot/out/voxt10-step4-audit/`，当前模型不能读 PNG，视觉待协调人。dev 端口 4488 本轮已关；node_modules 从主 checkout 符号链接换为本地真实安装。本轮只跑本章检查，未跑全站回归、真实 Voxt、音频或识别。本轮类型：**修旧**；下一单元等 direction（Voxt 10 复审后处理 Voxt 12）。

- 修旧 Inside Voxt 第 11 章第 4 步逐相机制（direction 的最小单元）：`PHASE_COUNTS[3]` 3→4，服务器卡 `starting… → ready` → `ready · idle 10/10 min` → `stop request sent` 配 `the process still runs` → `process exits → memory freed` 配 `files stay on disk`，把旧末相「请求＋退出」合成态拆成两个可逐一辨认的状态；首相红框随变化对象移到服务器卡（旧版在磁盘卡），后三相都包住状态行。修掉协调 `c3a7773` 的第 4 步机制扣分（首相红框在磁盘而服务器状态已变、末相两个机制状态同相）。保留已通过的 Step 1／2，不回改待审 Step 3，不动 Step 5；空闲 10 分钟、设置 5/15/30/60 边界、磁盘字节和 caption 未改，transcript 重生成只差 `files stay on disk` 一行（两次生成逐字一致，1502 词）。协调基线不变：R1–R5 **54/60**、原十个非视觉项 **119/120**、静态 R6 **12/12**、原 #4/#5 **24/24**、原十二项 **143/144**、机制 R6 **9/12**（逐步 2、2、1、1、1、2）；本轮不自行把第 4 步记为 2/2，待复审。
- `npm run build`（60 页）、本章 `transcript`（两次逐字一致，无告警）、第 4 步 `readability`、`deep-check 11`、`zh-check`、英中本章与中文第 4 步 360/390/430 px `mobile` 均通过。逐相审计 `.bot/out/voxt11-step4-audit.mjs`：英中桌面＋英中三宽度共 8 组 × 4 相 32 个视图，核对 hydration、counter、相位、响应式 viewBoxWidth 和 settling；四相状态互异、相位 2 只请求不退出、相位 3 只退出不请求、字节边界每相保留、变化文字必在当相红框内、重叠／出界／红框压字均为 0，最低 **10.76 CSS px**。首采 6 组视图各有 2 张相邻 PNG 逐字节相同（compositor 冻结帧，同 k2 ML 08），改独立浏览器逐组采集并加 PNG 去重断言后 32/32 张不同。32 张 PNG 在 `.bot/out/voxt11-step4-audit/`，当前模型不能读 PNG，视觉待协调人。教程提交 `60282d3`（rebase 后 `2d1e868`）已推 `origin/tutorials`。本轮只跑本章第 4 步检查，未跑全站回归、真实 Voxt、模型下载或更新。本轮类型：**修旧**；下一单元等 direction（第 3／4 步复审后做第 5 步，或 Voxt 10）。
- 修旧 Inside Voxt 第 11 章第 3 步逐相机制（direction 的最小单元）：`PHASE_COUNTS` 3→4，取消停在 40% 字节保留 → 从取消点续传到 70% → 续传满格 → 校验全部通过并出现 ✓，每相只形成一个机制状态；取消标记线四相保留，前三相红框窄框包进度条，末相移到状态行，修掉协调 `c3a7773` 的第 3 步机制扣分（`next start continues` 下直接画满进度、末相校验文字在红框外的 CHECK 卡上）。协调基线同步为固定 `fa8d912`：内容 R1–R5 **54/60**、原十个非视觉项 **119/120**、静态 R6 **12/12**、原 #4/#5 **24/24**、原十二项 **143/144**、机制 R6 **9/12**（逐步 2、2、1、1、1、2）；本轮不自行把第 3 步记为 2/2，待复审。caption、2 GB 空位、Silero VAD、取消语义和字节／百分比算式未改，transcript 重生成无 diff；第 4／5 步返工留给后续轮。
- `npm run build`（60 页）、本章 `transcript`（无 diff）、第 3 步 `readability`、`deep-check 11`、`zh-check`、英中本章与中文第 3 步 360/390/430 px `mobile`（`mobile` 脚本只认位置参数，一次误用 `BASE=` 连到 4321 外部服务的结果作废重跑）均通过。逐相审计 `.bot/out/voxt11-step3-audit.mjs`：英中桌面＋英中三宽度共 8 组 × 4 相 32 个视图，核对 hydration、counter、相位、响应式 viewBoxWidth 和 settling，文字重叠／SVG 出界／红框压字均为 0，最低 **10.76 CSS px**；32 张 PNG 在 `.bot/out/voxt11-step3-audit/`，当前模型不能读 PNG，视觉待协调人。dev 端口 4471 本轮已关；node_modules 又是主 checkout 符号链接，已换为本地真实安装。本轮只跑本章第 3 步检查，未跑全站回归、真实 Voxt、模型下载或更新。本轮类型：**修旧**；下一单元等 direction（第 3 步复审后做第 4 步，或 Voxt 10）。

- 修旧 Inside Voxt 第 11 章第 2 步逐相机制（direction 的最小单元）：`PHASE_COUNTS` 3→4，`all checks pass` 与 vocab ✓ 拆成两相，不再变的磁盘路径相取消；四相红框依次在仓库卡、safetensors 两行、vocab 三行、`all checks pass` 一行，修掉协调 `c3a7773` 的第 2 步机制扣分（末相同相两处变化、红框已移到磁盘路径）。桌面英文 `= first 7 of the full commit` 越出仓库卡被红框边穿过，改为 `= first 7 chars`（与手机一致）。逐相 DOM/bbox 审计（英桌面＋中文 390 px）：每相只形成一个机制状态，8 个采样红框与相邻文字相交均为 0。基线不变（协调 `6467ab7` 内容分 + `c3a7773` 机制 7/12），本轮不自行把第 2 步记为 2/2，待复审。第 3–5 步返工留给后续轮。
- `npm run build`（60 页）、本章 `transcript`（仅上述一行英文变化）、第 2 步 `readability`、`deep-check 11`、`zh-check`、英中本章 360/390/430 px `mobile`（中文另跑 `STEP=2` 字号门）均通过；dev 端口 4321 本轮已关。本 clone 的 `node_modules` 曾是主 checkout 符号链接（Vite 写缓存被围栏拒），本轮换为真实安装。当前模型不能读 PNG，相位证据为 DOM/bbox 实测。本轮只跑本章第 2 步检查，未跑全站回归、真实 Voxt、模型下载或更新。本轮类型：**修旧**；下一单元等 direction（第 1 步复审队列核销后重评，或第 3 步）。

- 修旧 Inside Voxt 第 11 章第 1 步逐相机制（direction 的最小单元）：从 `ls-d-1126-163623` 旧草稿只移植第 1 步 hunks，`PHASE_COUNTS` 3→4，模型卡、加法式、顶部比值各占一相，红框每相都停在正在变化的对象上；修掉协调 `c3a7773` 的第 1 步机制扣分（同相改三个对象、红框移到没变化的应用卡）。基线采用协调分：R1–R5 **54/60**、原十个非视觉项 **119/120**、静态 R6 **12/12**、原 #4/#5 **24/24**、原十二项 **143/144**、机制 R6 **7/12**（逐步 1、1、1、1、1、2）；评分卡机制栏已同步该 verdict，本轮不自行把第 1 步记为 2/2。第 2–5 步返工留给后续轮。
- `npx astro build --config .astro/local.config.mjs`（60 页，Vite 缓存走本 clone，dev 端口 4399）、本章 `transcript`（重生成无 diff）、第 1 步 `readability`、`deep-check 11`、`zh-check`、英中第 1 步 360/390/430 px `mobile` 均通过；桌面 1440×900 字号最低英 **11.50**／中 **12.31 CSS px**；逐相 DOM 审计确认每相只变一个对象且红框跟随，截图在 `.bot/out/voxt11-step1-phases/`，当前模型不能读 PNG。本轮只跑本章第 1 步检查，未跑全站回归、真实 Voxt、模型下载或更新。本轮类型：**修旧**；下一单元按 direction 做 Voxt 11 第 2 步。

- 修旧 Learning SGLang Omni 第 13 章全部遗留项：英文 Step 2 手机短标题通过三宽度末相审计；Step 1 移除输出限制；旧 Step 4 拆成份额拆分与视频溢出两步；旧 Step 5 只保留精度和显存估计；旧 Step 6 拆成副本拓扑与独立 codec 状态池两步；当前 Step 9／10 保留已补的 `c`、8 token、配置衔接、证据范围和 queued audio 解释。独立 reviewer 检出的默认 code2wav 拓扑冲突、视频算式来源误述及容量／路由歧义均已修复并复核关闭。协调固定 `03cb6cb` 基线为 R1–R5 **70/80**、机制 **16/16**、R1–R6 **86/96**、原十个非视觉项 **157/160**、原 #4/#5 **32/32**、原十二项 **189/192**；当前十步树不沿用旧分母，不记 `complete-under-EVAL`。
- 本轮固定当前树复跑 `build`（60 页）、两次一致的十步 `transcript`（**3484 词**，SHA-256 `09c6cd90…ad77c8`）、全章 `readability`、英中全章 `mobile`、中文十步字号门、`deep-check 13`、`zh-check` 和 `git diff --check`，均通过。新的独立 source reviewer 判 assigned findings 全关闭，source-derived R1–R5 **100/100**、机制 R6 **20/20**；这不是协调新增分数。自定义审计覆盖 **42 个桌面相位、60 个英中手机末相、20 个双语 deep**：普通状态出界／重叠／小字均为 0，deep 的展开、横向溢出和 KaTeX 检查均为 0；桌面最低 **10.3295 CSS px**，手机最低 **10.7603 CSS px**。证据在 `.bot/out/omni13-rereview/`，当前模型不能读 PNG，视觉与协调 verdict 仍待。既有教程提交为 `b39b544`、`b3c48ab`、`192be1c`、`f328860`、`c1f7636`、`e5aba00`、`61e82fc`，本轮未重复改教程。本轮类型：**修旧**；协调通过后再按 direction 修 Omni 11 和 Omni 14，不开新章。

- 17:52 修旧 Learning SGLang Omni 第 13 章全部 8 步：删除红框导读，逐步播放启动分组、五轴地图与输出路线、talker 移卡与均值柱、78→73 预算、精度柱、独立 codec 池、readiness／测量和决策表；第 2 步前置五轴地图并给后续步标 `k/5`，第 5 步补比值算式和 bit≠GB，第 6 步标明申报显存，第 7／8 步分开通用协议与 `c=8` 自定义 p90。协调历史机制 **0/16**；本轮作者源码、live DOM 与独立冷读自检机制 **16/16（待协调读图）**，桌面 33 相最低 **10.806 CSS px**，不记 `complete-under-EVAL`。
- `build`（60 页）、与 pinned 一致的本章 `transcript`（2909 词）、8 步 `readability`、英中全章 `mobile`、中文逐步字号门、`deep-check 13`、`zh-check`、66 个相位 DOM、10 个深入讲解 DOM 和 `git diff --check` 通过。66 张相位图与报告在 `.bot/out/omni13-phase-audit/`，当前模型不能读 PNG，视觉和协调 verdict 仍待。教程提交为 `e0cb46c…ebe36c0`。本轮类型：**修旧**；下一单元按 direction 修 Omni 11 除 Step 7 tail 外的机制，之后 Omni 14 小字，不开新章。

- 16:40 修旧 Learning SGLang Omni 第 15 章四组遗留项：原第 8 步新增 RESET 后 C active `2→1` 的 lease 释放；九步桌面末相可见 SVG 文字最低 **10.3295 CSS px**；新增第 8 步 ServiceClass／固定 owner／session capacity 路由地图；规划和 roster 收束到第 15 章，收尾不再指向未实现的第 16、17 章。协调原八步基线保持 R1–R5 **80/80**、原十个非视觉项 **160/160**、原十二项 **192/192**、机制 **16/16**；新增第 8 步和修订后的第 9 步只完成非视觉自查，不记当前九步协调总分或 `complete-under-EVAL`。
- `build`（60 页）、两次一致的九步 `transcript`、九步 `readability`、英中全章 `mobile`、中文第 8／9 步字号门、`deep-check 15`、`zh-check`、桌面九步字号审计、深入讲解 DOM 审计和 `git diff --check` 通过。相位截图在 `.bot/out/omni15-service-map/`、`.bot/out/omni15-final/`；当前模型不能读 PNG，视觉冷读和协调 verdict 仍待。教程提交为 `26ef8df`、`6eb85dc`、`cc75c74`、`ce5224f`。本轮类型：**修旧**；下一单元依次回修 Omni 13、11、14，不开新章。

- 16:05 按后续复审加强 Omni 15：第 1 步头部改为 phase 0／1 的 `2 to check`／`1 to check`，phase 2 接受 B 后才写 `1 compatible`；第 6 步保留 `[2,0,0] → B,C,B,C` 和策略对照，新增独立轮换并列例 active `[2,1,1]`、recency `[A,C,B]`，由 C 在 B、C 并列 1 时获胜。协调机制仍为 **14/16**；源码＋live DOM 复核不构成机制分或 EVAL §6 通过证据，第 16 章保持关闭。
- `build`（60 页）、本章默认 `transcript`、8 步 `readability`、英中全章 `mobile`、中文第 1／6 步字号门、`deep-check 15`、`WAIT=13000` 的 `zh-check` 和 `git diff --check` 通过。英文桌面与中文手机共 **30 张**相位图覆盖第 1 步 p0–3 和第 6 步 p0–10，逐相 DOM 几何检查通过；独立 reviewer 对两项加强给出非视觉 GO。当前模型和 reviewer 均不能读 PNG，协调 verdict 未改。

- 15:45 修旧 Learning SGLang Omni 第 15 章第 1、6 步机制：第 1 步依次展示两个未检查候选、排除 A、接受 B、dispatch 到 B，并修复独立 reviewer 检出的手机 dispatch 指向 A；第 6 步由当前 active 与 recency 推导每次选择，逐相展示最小集合、顺序扫描、active `before→after` 和队尾更新。协调基线保持 R1–R5 **80/80**、原十个非视觉项 **160/160**、原十二项 **192/192**、机制 **14/16**（1、2、2、2、2、1、2、2）；本轮作者与独立只读 reviewer 完成源码＋live DOM 复核，不换算成机制分，也不作为硬门通过证据。
- `build`（60 页）、本章默认 `transcript`、8 步 `readability`、英中全章 `mobile`、中文第 1／6 步字号门、`deep-check 15`、`zh-check` 和 `git diff --check` 通过。英文桌面与中文手机共 28 张相位图在 `.bot/out/omni15-k1-step1/`、`.bot/out/omni15-k1-step6/`，逐相 DOM 几何检查通过；当前模型和 reviewer 均不能读 PNG，视觉冷读仍待，不记 `complete-under-EVAL`，不开第 16 章。本轮类型：**修旧**。

- 15:20 返工 Inside Voxt 第 8 章第 1、2、3、5、7 步机制和第 1、5 步舞台事实。第 1 步保留原识别框 `call Preeya.`，另加「替换后」框显示 `call Priya.`；第 5 步把候选移出 user 放进组装区，并排画出例 A（`call Priya.` 有术语表）和例 B（`call Sam.` 无术语表），user 只保留最终术语表与普通消息；第 2 步去处结果改为累积，文字稿写 `replace:` 不再写 `sent:`；第 3 步第二条提示时聚焦回到语音模型框；第 7 步 `solved = phase >= i`，每相只点亮当前行；第 4 步手机补回 `language-model cleanup` 标签。补上缺失的 `.detail { font-size: 11px }`，修掉第 5 步 `system` 与通用规则重叠。协调基线仍为 R1–R5 **70/70**、原十个非视觉项 **138/140**、静态 R6 **14/14**、原 #4/#5 **28/28**、原十二项 **166/168**、机制 R6 **9/14**（1、1、1、2、1、2、1）；本轮修复待复审，不改总分。
- `build`（60 页）、本章 `transcript`、`readability`（0 机械问题）、`deep-check 08`、本章 `zh-check`、英中全章 360/390/430 px `mobile`、中文第 1／2／3／4／5／7 步字号门通过；截图在 `.bot/out/voxt08-shot/`，当前模型不能读 PNG，目视待协调人或主人。本轮只跑本章检查，未跑全站回归、真实 Voxt、模型或语音服务。本轮类型：**修旧**；下一单元按 d 的顺序做 Voxt 11。

- 14:45 完成 Learning ML Systems 第 13 章全部 8 步协调返工：逐步加入 token 合并、mask 赋值、观察切片、图片分叉、张量拼接、独立停止示例、模型—工具返回和右侧 padding 动画；关闭 assistant generation prompt、跨步符号、字典／张量类型、ToolAgentLoop 停止条件、样本命名和卡片边界问题。独立只读复审在 `c0ab0de` 给出 **GO（source/content/mechanism）**：R1–R5 **80/80**、原十个非视觉项 **160/160**、机制 R6 **16/16**、未决内容洞 **0**。原 #4/#5 和原十二项总分仍待协调与主人视觉验收，不记整章完成。
- 八步及三轮后续返工均已提交并推送；`build`（60 页）、`WAIT=6000` 本章 `transcript`、全章 `readability`、英中全章 360／390／430 px `mobile`、`deep-check 13`、`zh-check`、八步机制与卡片边界 DOM 检查、16 个深入讲解抽屉检查和 `git diff --check` 通过。图在 `.bot/out/ml13-review/`；当前模型不能读 PNG，未给视觉分。只跑本章检查，未跑全站回归、真实训练、rollout、VLM 或 benchmark。下一单元仍需等待本章协调复审。

- 14:22 同步 Learning SGLang Omni 第 14 章的协调 verdict：`58c960c…955e518` 的机制 R6 为 **15/16**；`bfc6517…0f4cba0` 已关闭第 6 步失败态问题，最新机制 R6 **16/16**，八步均 **2/2**。R1–R5 **80/80**、原十个非视觉项 **160/160**、静态原 #4/#5 **32/32**、原十二项 **192/192**。本章记录同步后为 `complete-under-EVAL`，主人最终验收另计。
- 协调人在固定 `0f4cba0` 快照通过 60 页 `build`、8 步 `readability`、`deep-check 14`、pinned-identical `transcript`、英中全章三种宽度 `mobile`、中文第 1／6 步字号门和 `zh-check`，并读取第 6 步的 8 张新相位图。本轮只同步记录，未重跑教程门、全站回归、真实连接、模型或 GPU benchmark。本轮类型：**修旧**；下一单元回 Omni 15。

- 14:38 复核 Learning SGLang Omni 第 15 章八步机制动画：协调内容与静态基线为 R1–R5 **80/80**、原十个非视觉项 **160/160**、静态 R6 **16/16**、原 #4/#5 **32/32**、原十二项 **192/192**。独立源码冷读和 85 个 DOM 相位样本支持机制 R6 **16/16（待协调读图）**；另修复英文手机第 8 步第二行问题误用中文。当前不记 `complete-under-EVAL`，不开第 16 章。
- local-only 配置的 `build`（60 页）、本章 `transcript`、8 步 `readability`、`deep-check 15`、`zh-check`、八步 DOM 相位检查和 `git diff --check` 通过；英文全章及中文第 8 步 `mobile` 已在空闲 CDP 端口 9547 复跑通过。56 张相位图和 16 张接触表在 `.bot/out/omni15-review/`，另有 2 张 `zh-check` 图；英文手机第 8 步图已在 `24338ba` 后重拍。当前模型不能读图，协调读图和主人最终视觉验收仍待。未跑全站回归、真实 router、模型、GPU benchmark、故障注入或 reduced-motion 动态切换。本轮类型：**修旧**。

- 13:10 修旧 Learning SGLang Omni 第 14 章全部 8 步动画：交付积压、共享计数、读取空闲钟、最久没读淘汰、重复淘汰、整流失败、协议错误出口和关闭清理均改为循环机制演示。协调基线为 R1–R5 **80/80**、原十二项 **192/192**、机制 R6 **0/16**；本轮源码与 DOM 相位检查支持 R6 **16/16**，协调复审和主人视觉验收仍待。
- 八个动画步骤、相位修正和生成 transcript 均逐步提交并推送；`build`（60 页）、本章 `transcript`、`readability`、英文全章及中文逐步 `mobile`、`deep-check 14`、`zh-check`、八步 DOM 循环重启检查和 `git diff --check` 通过。40 张阶段图在 `.bot/out/omni14-motion/`；当前模型不能读图，不记新增视觉分。本轮只跑本章检查，未跑全站回归、真实连接、模型或 GPU benchmark。本轮类型：**修旧**；下一单元修 Omni 15 既有返工，不开新章。

- 09:00 续完 Inside Voxt 第 11 章《模型仓库与应用更新站》6 步：三样东西的地图、固定快照与完整提交、四部分下载任务、可配置的服务器寿命、签名 feed 与 GitHub 两条更新路线、三种收尾。独立源码与文本复审最终 **6/6 步 R1–R5 为 10/10、原分文本项 20/20、0 未决内容洞和阻塞事实问题**；R6/#4/#5 因本轮模型不能读图而待目视，本章为 **文本完成、待目视**，不记 12/12 或 24/24。
- 本章 `build`（58 页）、`transcript`、`readability`（0 机械问题）、中英三种宽度 `mobile`、中文逐步字号、`deep-check 11`、`zh-check`、12 个深入讲解 DOM 审计和 `git diff --check` 通过。最终 36 张图在 `.bot/out/ch11-final/{en-desktop,zh-desktop,en-phone,zh-phone,deep-en,deep-zh}/`，PNG 目测仍待主人。本轮只跑本章检查，未跑全站回归、真实 Voxt 应用、真实下载、真实更新或模型进程。本轮类型：**新书**；下一单元先修 Inside Voxt 第 8 章复审项，不开新章。
- 本轮按协调复审修 Learning ML Systems 第 8 章两项内容问题：区分 `zero_grad` 后初始 forward 的 7 GB 常驻量与完整 8 GB 训练状态账，并补 `loss = loss * dp_size / global_batch_size` 的预缩放解释。独立冷读复读为 PASS，**6/6 步易读 12/12、原分 24.00/24、0 未决内容洞和机械显示洞**。第 9 章补齐 8 步正式评分卡与台账，并修正第 2 步手机橙色图例，独立复审为 **8/8 步易读 12/12、原分 24.00/24、0 未决内容洞和机械显示洞**。两章真人 PNG 视觉验收均待主人。
- 两章 `build`、本章 `transcript`、全章 `readability`、中英三种宽度 `mobile`、整改步中文字号、`deep-check`、`zh-check` 和 `git diff --check` 通过。第 8 章整改图在 `/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-uz21ci8z/opencode/ls-k2-mlsys08-review/`，第 9 章第 2 步手机图在 `/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-uz21ci8z/opencode/ls-k2-mlsys09-ledger/`。本轮类型：**修旧**；下一新章是 `13-multi-turn-agent-rl`，第 11 章继续因缺源跳过。

- 08:31 完成 Learning SGLang Omni 第 14 章《客户端读得太慢》8 步：生成后的交付积压、共享消息字节上限、读取空闲钟、最久没读先失败、重复淘汰、整流失败与条件中止、两类连接的错误出口，以及提前关闭和上限失败后的不同清理。续写 `serving` 部分第 14–17 章规划，补第 13 章交接，并把第 15 章标为规划。独立冷读与源码复审整改完成，**8/8 步易读 12/12、原分 24.00/24、0 内容洞和机械显示洞**；主人 PNG 目测仍待。
- 八个步骤与复审整改逐步提交并推送至 `5a0f16a`，评分记录随本轮最后提交；`build`（57 页）、本章 `transcript`、全章 `readability`、英文三种宽度 `mobile`、中文 8 个逐步字号与布局视图、`deep-check 14`、`zh-check`、16 个深入讲解 DOM 审计和 `git diff --check` 通过。最终 24 张舞台图与 16 张深入讲解图在 `/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-kzphxvmq/opencode/ls-k1-omni14-final/`。本轮只跑本章检查，未跑全站回归、真实模型、GPU benchmark 或音频质量评测。本轮类型：**新书**；下一章是 `15-router-worker-selection`。

- 08:27 完成 Learning ML Systems 第 12 章《RL 中的投机解码》8 步：在线 draft 的公开收益、target hidden state、next-token embedding、二移标签与 CE、detach、loss mask、rollout 吞吐和训练指标。独立冷读与源码复审整改完成，**8/8 步易读 12/12、原分 24.00/24、0 未决内容洞和机械显示洞**；主人 PNG 目测仍待。
- 八个步骤与复审整改逐步提交并推送，评分记录随本轮最后提交；`build`（57 页）、本章 `transcript`、全章 `readability`、中英三种宽度 `mobile`、8 个逐步中文字号与布局视图、`deep-check 12`、`zh-check`、16 个深入讲解 DOM 审计和 `git diff --check` 通过。最终 40 张图在 `/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-ixtb_f0p/opencode/ls-k2-mlsys12/`。本轮只跑本章检查，未跑全站回归、真实训练、rollout、GPU benchmark 或质量评测。本轮类型：**新书**；第 11 章仍须先补源，下一章是 `13-multi-turn-agent-rl`。

- 07:37 完成 Learning ML Systems 第 10 章《INT4 QAT 与 rollout》9 步：原始 INT4 负载、32 权重组 scale、fake quantization、STE、真实导出、4 位打包、Marlin 更新顺序、W4A16 计算和八卡容量。独立冷读与源码复审整改完成，**9/9 步易读 12/12、原分 24.00/24、0 未决内容洞和机械显示洞**；主人 PNG 目测仍待。
- 九个步骤与复审整改逐步提交并推送至 `4821fa9`，评分记录随本轮最后提交；`build`（55 页）、本章 `transcript`、全章 `readability`、中英三种宽度 `mobile`、18 个逐步字号与布局视图、`deep-check 10`、`zh-check`、18 个深入讲解 DOM 审计和 `git diff --check` 通过。最终 54 张图在 `/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-uqyyaaql/opencode/ls-k2-mlsys10/final/`。本轮只跑本章检查，未跑全站回归、真实训练、权重更新、GPU benchmark 或质量评测。本轮类型：**新书**；下一章是 `11-train-inference-mismatch`，仍须先补源，缺源时按规划跳过。

- 07:45 修旧 Learning SGLang Omni 第 13 章全部 8 步：逐步加入单枚红框循环导读，清理计时器句柄；按独立冷读和源码复审核正 PR #1235 的 GPU 4／5 拓扑、INT4 量化范围、replica2 独立状态位、基准客户端时钟、自定义 p90、generate-only 质量边界，以及第 8 步受支持的同摆卡 BF16／FP8 A/B。**8/8 步易读 12/12、原分 24.00/24、0 内容洞和机械显示洞**；主人目测仍待。
- 八个步骤与复审整改逐步提交并推送至 `4497483`；`build`（55 页）、本章 `transcript`、全章 `readability`、中英三种宽度 `mobile`、中文逐步字号、`deep-check 13`、`zh-check`、16 个深入讲解 DOM 审计、16 个逐相位 DOM 审计和 `git diff --check` 通过。32 张舞台图、16 张深入讲解图与 16 张末相位图在 `/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-rt_0o35p/opencode/ls-k1-omni13-r6/`。本轮只跑本章检查，未跑全站回归、真实模型、GPU benchmark 或音频质量评测。本轮类型：**修旧**；下一普通轮做新书，Omni 先续写下一部分规划再写下一章。
- 06:55 按复审修 Inside Voxt 第 10 章：第 5 步把「不足 350 ms 就丢」收窄到停顿结束的 `finalize` 路径，文件结尾 `Flush` 不查这个门槛；第 6 步先写 `w* = argmin RMS(w)`，再写 `cut = mid(w*)`；第 3、4、5、9 步深度讲解补齐 `uploaded bytes`、`cue end`、`cue start`、`keep_pause`、`log` 的符号和代入数；第 1 步把 `compressed M4A` 改成有解释的「压缩声音（M4A）」；第 2 步把 `afconvert`、`LEI16@16000`、`WAV` 移出舞台，只留「Mac 声音工具 / 16 kHz · mono · 16-bit」；第 1 步 #1 因没有数字代价记 1。**9/9 步文本易读 10/10（R1–R5）、原分文本 19/20（#1=1）、0 未决文本洞**；R6/#4/#5 无图不评，本章仍未完成。
- 改动提交并推送；`build`（54 页）、本章 `transcript`、`readability`（0 机械问题）、`deep-check 10`、本章 `zh-check`、中英三种宽度 `mobile`、中文逐步字号（1–9）和 `git diff --check` 通过。截图 27 张在 `/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-iwsgbvyh/opencode/ls-volt-ch10-final/{en-desktop,zh-desktop,zh-phone}/`；`Read` 打开 PNG 返回 `Cannot read image`，目视仍待。本轮只跑本章检查，未跑全站回归、真实 Voxt 应用或真实识别。本轮类型：**修旧**；下一普通轮做 Voxt 第 11 章 `models-and-app-updates`。
- 06:20 完成 Learning SGLang Omni 第 13 章《Qwen3-Omni 部署调优》8 步文本：两种启动形态、输出路线、H200/TP2 talker 摆卡、单卡 78→73 预算、BF16/FP8/INT4、replica2 每进程容量、readiness 与测量、全书部署决策表。独立冷读与源码复审整改完成，**8/8 步 R1–R5 为 10/10、原分 24.00/24、0 内容洞和机械显示洞**；R6 未评分，不记易读总分或 complete-under-EVAL，主人目测仍待。
- 八个步骤与复审整改逐步提交并推送至 `303996a`，评分与深入讲解溢出修复随本轮最后提交；`build`（54 页）、本章 `transcript`、全章 `readability`、中英三种宽度 `mobile`、中文逐步字号、`deep-check 13`、`zh-check`、16 个深入讲解 DOM 审计和 `git diff --check` 通过。最终 32 张舞台图与 16 张深入讲解图在 `/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-vne8co45/opencode/ls-k1-omni13-final/`。本轮只跑本章检查，未跑全站回归、真实模型、GPU benchmark 或音频质量评测。本轮类型：**新书**；本章为文本完成，R6 与视觉验收待主人。

- 05:30 完成 Learning SGLang Omni 第 12 章《全双工策略与测量》8 步：交付／播放位置差、三种策略地图、Session 删除边界、Qwen 18 行切点、cascade 句子前缀、MiniCPM-o 整单元切点、profiler 服务器时钟和听者双时钟。独立冷读与源码复审整改完成，**8/8 步易读 12/12、原分 24.00/24、0 内容洞和机械显示洞**；主人目测仍待。
- 八个步骤与复审整改逐步提交并推送至 `aa07c07`，评分与深入讲解溢出修复随本轮最后提交；`build`（53 页）、本章 `transcript`、全章 `readability`、中英三种宽度 `mobile`、中文逐步字号、`deep-check 12`、`zh-check`、16 个深入讲解 DOM 审计和 `git diff --check` 通过。最终 32 张舞台图与 16 张深入讲解图在 `/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-dxfqpth1/opencode/ls-k1-omni12-final/`。本轮只跑本章检查，未跑全站回归、真实模型、GPU benchmark 或音频质量评测。本轮类型：**新书**；下一章是 `13-qwen3-omni-deployment`。

- 04:20 复审补齐 Learning SGLang Omni 第 11 章 R6 与原 #4/#5：第 2、3、4、7、8 步加入 `phase` 清理、`nextLap()` 和 `<LoopProgress>`，分别播放 4、3、11、3、4 个相位；第 7 步同一枚 512 尾巴依次留下、使用、释放。第 1、5、6 步按第 8 章静态场景规则评 R6=2。中英桌面／手机两延迟图与 DOM 相位审计通过，**8/8 步易读 12/12、原分 24.00/24、0 内容洞和机械显示洞**。主人目测仍待，未声称视觉验收通过。
- 动画提交推送至 `ac2f10b`；`build`（51 页）、本章 `transcript`、全章 `readability`、中英三种宽度 `mobile`、中文逐步字号、`deep-check 11`、`zh-check`、16 个深入讲解渲染视图和 `git diff --check` 通过。当前 32 张舞台图、16 张深入讲解图在 `/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-yb53zn2n/opencode/ls-k1-omni11-final/`，20 张两延迟动画图在 `/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-yb53zn2n/opencode/ls-k1-omni11-motion/`。本轮只跑本章检查，未跑全站回归、真实模型、GPU benchmark 或音频质量评测。下一章仍是 `12-full-duplex-strategies`。
- 04:05 Learning SGLang Omni 第 11 章《Fish S2 Pro：Dual-AR 落地》8 步文本完成：40 帧首个非最后窗口、参考声音编码、Slow prompt、Fast 内层循环、两层 KV 寿命、三种停止出口、重叠流式窗口和非流式 batch。独立冷读与源码复审整改完成，**8/8 步 R1–R5 为 10/10，0 内容洞和机械显示洞**；R6、原 #4/#5 和总分不记，本章为 **text-complete / visual-blocked-on-owner**。
- 舞台教程与内容整改逐步提交并推送至 `04665a9`，深入讲解溢出修复和评分记录随本轮最后提交；`build`、本章 `transcript`、全章 `readability`、中英三种宽度 `mobile`、中文逐步字号、`deep-check 11`、`zh-check`、16 个深入讲解渲染视图和 `git diff --check` 通过。最终 32 张舞台图与 16 张深入讲解图位于 `/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-yb53zn2n/opencode/ls-k1-omni11-final/`；主模型和独立冷读者均不支持图片输入，未声称目测通过。本轮只跑本章检查，未跑全站回归、真实模型、GPU benchmark 或音频质量评测。本轮类型：**新书**；下一章是 `12-full-duplex-strategies`。
- 03:15 第 9 章按复审再修：导出拆成两步（第 7 步 JSONL、第 8 步 Markdown），每步只引入一个新格式名，R2 解决；JSONL 的 `app`／`instruction`／`target_lang`／`selection`／`typed` 标成条件字段，空的可选字段不写；Markdown 只写时间、应用、文字；手机第 2 步端点和第 5 步 aria 改成到期＋下一次清扫。重评：9 步每步文本易读 **10/10**（R1–R5）、原分文本项 **20/20**；R6/#4/#5 仍待有图片输入的目视，不记 12/12、24/24 或完成。
- 03:05 Learning SGLang Omni 第 10 章《流式 vocoder 优化》8 步文本完成：无状态窗口的 25+10 帧、跨请求 batch、codec-state slot、首/后窗口测量、精确 graph key、c16 吞吐、三种模型路径边界和 Fish 的十行 codebook。独立冷读两轮整改完成，**8/8 步 R1–R5 为 10/10，0 内容洞和机械显示洞**；R6、原 #4/#5 和总分不记，本章为 **text-complete / visual-blocked-on-owner**。
- 逐步提交并推送至 `3a29d7d`；`build`、本章 `transcript`、全章 `readability`、中英三种宽度 `mobile`、中文逐步字号、`deep-check 10`、`zh-check`、16 个深入讲解渲染视图和 `git diff --check` 通过。最终 32 张图位于 `/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-ggjihowl/opencode/ls-k1-omni10-final/`；主模型和独立冷读者均不支持图片输入，未声称目测通过。本轮只跑本章检查，未跑全站回归、真实模型、GPU benchmark 或音频质量评测。本轮类型：**新书**；下一章是 `11-fish-s2-pro`。
- 03:00 撤回第 9 章上一版的 12/12、24/24 与完成状态。复审指出：第 7 步把 JSONL 字段当成两种格式共有（Markdown 只写时间、应用、文字）；重试输出可能被短语替换、清理、翻译或改写覆盖；重试录音钟起点是录音保存而非记录写下；90 天/7 天是到期门槛，不是精确删除时刻；`PerKind` 赋值在 `history_settings_ops.go:43-44`；审计不覆盖格式错误请求；且无图不能给 R6/#4/#5 打分。上述均已修，评分卡恢复 0/1/2 与「最差的两条」列，本章回到 **text-complete / visual-blocked**，不记总分。
- 02:35 按复审修 Inside Voxt 第 9 章 7 项：第 4 步改成按比例条（100/102 与 2/102，标 `102 − 100 = 2`）；168 小时改成重试钟寿命、与每小时清扫分开；重试补语言模型提前返回边界；两个钟起点改为快捷键与失败记录写下；全部文件行号按 pinned 重核；第 7 步舞台只留分组图，字段/格式/参数移入深入讲解；删掉无来源的 7 天理由与修辞。重跑 build、本章 transcript/readability/deep-check/zh-check、中英 mobile、中文逐字号、8×2 深入讲解渲染。当时按源码记了 8/8 步 12/12、24/24、0 洞；该评分已被 03:00 复审撤回（无图不能给 R6/#4/#5）。两次视觉代理均 `NO_IMAGE_INPUT`，PNG 目视仍待主人。
- 02:15 Inside Voxt 第 9 章《历史和重试的保质期》8 步内容完成：一条记录的组成；90 天与 7 天两个默认钟；按年龄分界、按每种功能的条数、两者 OR 一起删；失败/取消录音的 7 天钟与每小时清扫；重试读录音、整段重识别、原地更新、不插入；导出字段与从不导出的内容；访问开关只记账、不是安全边界。文本与机械门槛全过（build、本章 transcript、readability、deep-check、zh-check、中英三种宽度 mobile、中文逐步字号、8×2 深入讲解渲染断言），当时记 0 内容洞（后被复审推翻）；R6/#4/#5 与截图目测待有图片输入的复审者，本章保持待目视。
- 按复审指出的静态场景标准，直接核对第 7 章组件与 transcript：每步只有一个静态场景，R6 均为 2/2；逐图核对图自身信息、直接标签和颜色图例，原 #4／#5 均为 4/4。第 7 章现为 **8/8 步易读 12/12、原分 24/24、0 已知洞**，`ready: true` 有完整评分依据，不再做文字轮次。回归旧报告改记为：测试 `d36df3a`，早于当前 HEAD，可按 SOUL 跳过；mobile 两段只有 unsettled-await 警告，没有结果，整次回归是 **inconclusive**，不是通过。
- 复审指出 `8dd368c` 的 `ready: false` 使 transcript／mobile／deep-check 报 `no ready chapters matched`，已恢复 `ready: true` 让现有门槛能选中本章，不代表完成。本章仍为 **text-complete / visual-blocked-on-owner**，R6、原 #4／#5 和总分不记。`build`、本章 `transcript`、中英布局 `mobile`、`readability`、`deep-check 07`、`zh-check` 已在 4323 端口重跑通过；下一新轮做 `08-fsdp2-training-backend`。回归 `latest.md` 虽写「有失败」，但 `run.log:65-79` 对应两条 mobile unsettled-await 警告和 `(exit 0)`，没有列出的布局失败行；此证据已写入报告。
- 复审确认 Learning ML Systems 第 7 章文本和机械门槛真实通过，但 8/8 步只有 R1–R5，未达到 12/12。停止文字重写；另行尝试 `explore` 视觉复审仍返回 `NO_IMAGE_INPUT`，本章定为 **text-complete / visual-blocked-on-owner**，`ready` 改为 `false`，R6、原 #4／#5 和总分继续不记。按「两轮还上不去就换单元」规则，下一单元明确为 `08-fsdp2-training-backend`。核查本 lane 的 ML Systems 提交只涉及第 7 章，没有其他 k2 章节的视觉总分需要追溯；其他 lane 的历史视觉分不据此改动。
- 01:45 Inside Voxt 第 8 章《你的小词典》7 步内容完成：同一词条分画语音提示、别名替换、术语表、备注四个去处与各自开关；别名替换先于清理、模型不在仍有效；术语表 ≤30 整份 / >30 只发提到的最多 60 行 2000 字符；备注作为单独一层进 system 提示。文本与机械门槛全过（build、本章 transcript、readability、deep-check、zh-check、中英三种宽度 mobile、中文逐步字号），当时记 0 内容洞（后被复审推翻）；R6/#4/#5 与截图目测待有图片输入的复审者，本章保持待目视。
- 01:39 继续修 Learning ML Systems 第 7 章：独立文本冷读发现 11 项问题，分别修第 1、3、4、5、6、7、8 步的单位歧义、接收空间、两种 rank 0、句柄访问范围、SGLang 装入等待、未指定桶数、旧 KV 复用、两个深入讲解符号表和示例 GPU 数量。复审确认 11 项全部解决；按同一地图／流程标准校准后，**8/8 步 R1–R5 为 10/10**，非视觉原 12 项无新增扣分，**R6 与总分继续不记**。本章仍未完成，等待 vision-capable reviewer 或主人做视觉验收。
- 七个步骤分别提交并推送至 `2de62ec`。`build`、本章 `transcript`、全章 `readability`、中英三种宽度 `mobile`、中文目标步字号、`deep-check 07`、本章 `zh-check`、16 个深入讲解渲染断言和 `git diff --check` 通过。最终 48 张图位于 `/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-lyljndnh/opencode/ls-k2-mlsys07/`，文件齐全；主模型和独立代理均不支持图片输入，未声称目测通过。只跑本章检查，未跑全站回归、真实训练、权重传输或性能基准。本轮类型：**修旧**；下一章是 `08-fsdp2-training-backend`。
- 01:00 第五轮按源码复审修 Inside Voxt 第 7 章 5 个内容洞：目的地改成焦点的所属进程（不总是前台 app）；卡片只在功能开关打开时出现、关时复制并提示；按钮/列表规则收窄并补卡片 Insert 例外；没确认不再保证文字留在剪贴板；150 ms 放回从 ⌘V 起算并减去已花时间。transcript、15 张舞台图和 10 张深入讲解图重生成，本章门槛重跑通过。视觉/独立冷读仍待有图片输入的复审者，本章保持待目视。
- 数值复审继续修 Learning ML Systems 第 7 章：第 7 步补每 tensor 一次 30 ms 与 `4.845 ÷ 0.030 = 161.5`，约 160 次调用，并改清英文照片像素说明。第 7 步 R1 与原 #3 文本复核通过；R6 与总分继续不记。**本章仍未完成**，等待 vision-capable reviewer 或主人检查 48 张终稿。
- 00:40 完成 Learning SGLang Omni 第 8 章全部 8 步的内容制作与独立 transcript 冷读：首音 p90 对照、首个 audio delta 的 TTFT 边界、chunk 空档、通信 trace、host／GPU event 等待、partial-start 单变量协议、逐次离散程度和完整比较证据。全章 **8/8 步易读 12/12**，平均 **24.00/24**，**0 内容洞、0 机械显示洞**；图像人工视觉验收待主人。
- 逐步提交并推送；`build`、本章 `transcript`、全章 `readability`、中英三种宽度 `mobile`、中文目标步字号、`deep-check 08`、本章 `zh-check`、16 个深入讲解渲染视图和 `git diff --check` 通过。独立冷读 subagent 复审至 8/8 步没有必须修内容项；它和主模型均不支持图像输入，未声称截图目测已完成。最终 44 张图位于 `/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-v14569g1/opencode/ls-k1-omni08-final/`。本轮只跑本章检查，未跑全站回归、真实服务、GPU benchmark 或音频质量评测。本轮类型：**新书**；下一普通轮按交替规则修旧，下一章是 `09-ar-stage-optimization`。
- 00:45 第四轮修 Inside Voxt 第 7 章：第 1 步把「≠ / 不回 / 不是目的地」改成「可以不同 / 不一定回 / 不一定是目的地」，aria 补「可以是同一个 app」；第 5 步兜底改「粘贴未确认：卡片提供 Insert 和 Copy。」。重生成 transcript 与 15 张舞台图、10 张深入讲解图（`ls-voxt-ch07-final2-20261126`），重跑本章门槛均通过。视觉评审仍待有图片输入的复审者，本章保持待目视，不给总分。
- 再次复审 Learning ML Systems 第 7 章：分开完整 1B 更新和一个张量示例，统一 `0.033 ÷ 0.001`，中文改为「模型代码本身」，主图用「等结果」替代 `ray.get`；补 `2 GB ÷ 3.35 TB/s ≈ 0.6 ms` HBM 对照和 1024×1024 照片像素对照。R1–R5 保持 **8/8 步 10/10**，R6 与总分继续不记，视觉复核留给主人。
- 00:35 第三轮修 Inside Voxt 第 7 章：第 1 步舞台补「焦点：打字会落下的框」；第 5 步兜底改「未贴入：卡片提供 Insert 和 Copy。」并把「落地的文字」改成「答案文字」；双语深入讲解第 1 步标题改「可以不是同一个 app」。尝试找有图片输入的复审者看 15 张舞台图和 10 张深入讲解图：`general` 子代理返回 `NO_IMAGE_INPUT`，`pstack-reviewer` 的模型配置不存在。R6、#4、#5 仍无目视结果，本章保持待目视，不给总分。
- 00:08 修旧 Learning SGLang 第 14 章第 5、7、9、11、12 步：改清 prefill/decode 两条执行路径，补固定版本源码，修正 `cutedsl_mla`、Triton page、MPS 默认例外与 MHA/GQA 共用关系，并加中文手机大字专版。五步中文易读均 **12/12**、原分均 **24/24**、**0 内容洞**；第 9、11、12 步原分由 **23、23、22** 升为 **24**，章均分 **23.69→24.00/24**。
- `build`、本章 `transcript`、整改步中文三宽度 `mobile`、`deep-check 14`、本章 `zh-check` 和 `git diff --check` 通过。独立冷读首轮发现第 5、12 步两处矛盾，修后复读均为 12/12、0 洞；主线程打开全部整改步桌面／手机终稿，英文第 12 步改前后像素一致。材料：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-ch14-repair-20261126-0008/final/`、`checks/`。整步保留第 7、9、11、12 步 9 个受保护英文 R4 问题，第 5 步另有 2 个受保护英文 R2/R4 问题；未跑全站回归。本轮类型：**修旧**；下一普通轮做新书，下次整点轮换第 3 项「复盘自己」。
- 复审继续修 Learning ML Systems 第 7 章：第 1 步画出 `WHOLE CALL` 并标 `model code`，第 5 步写明转换为 rollout 模型布局，第 3 步改为 plain wording；hook 收窄为三条路线与安全替换时刻。R1–R5 为 **8/8 步 10/10**，**R6 全部未验证，原 12 项总分不记**；文本与机械门槛通过，视觉复核留给 vision-capable reviewer 或主人。
- 00:25 按第二轮复审继续修 Inside Voxt 第 7 章：第 4 步把「一样=没确认」收窄到普通可读框，并把「一样且网页区域 → 贴入」画成比较框里的第四条出口；第 5 步去掉 `Priya` 和问句的蓝色，只留加粗当锚点；剪贴板兜底改为只有「发出粘贴但没确认」才留文字，密码框/不可编辑在写剪贴板前返回，`KeepClipboard` 单列；第 1 步复述改成「文字去此刻焦点，不一定回 start app」。评分卡、progress、report 相应改为待目视，不标完成。
- 00:21 完成 Learning ML Systems 第 7 章全部 8 步：更新耗时、三条通道、distributed 广播、tensor 位置便签、分桶、版本边界、外部等待和训练保存的表。R1–R5 为 **8/8 步 10/10**，**R6 未验证、不记总分**，**0 已知文本洞**；视觉终检待主人。
- 本章 `build`、`transcript`、全章 `readability`（0 机械问题）、中英三种宽度 `mobile`、`deep-check 07`、`zh-check` 和 `git diff --check` 通过。独立文本冷读整改后终审无阻塞内容洞；48 张中英桌面／手机／深入讲解图已生成，8 个抽屉均经浏览器断言打开。材料：`/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-4_anc940/opencode/ls-k2-mlsys-ch07/final/`。本轮模型不能读图，视觉终检留给主人。只跑本章检查，未跑全站回归、真实训练、权重传输或性能基准。本轮类型：**新书**；下一章是 `08-fsdp2-training-backend`。
- 00:15 按复审修 Inside Voxt 第 7 章 6 处事实/评估问题：第 3 步把「网页从不收文字」收窄到别的 app（start app 里 `AXWebArea` 不走 `nonText`）；第 4 步把「一样=没贴进去」改为「一样=没确认」，并补 `AXWebArea` / 可编辑网页区域改成 unknown 再按已贴入处理的例外；第 4 步主图去掉 length/digest/selection/marker，改成「框里的文字和光标」；深入讲解修正第 1、2 步不存在的描述并补 `f.Role`、`t_restore`；第 5 步加「落地的文字」卡（`Priya` 高亮）并把章末问句锚在它上面；评分卡只记文本与机械检查，目视项待主人，不再声称 12/12、24/24。
- 00:00 整点自主优化第 2 项「向好的范例学」：阅读 Jay Alammar《The Illustrated Transformer》，对照 Learning SGLang 第 2 章第 6、14 步。范例在分步后用同一例子回收多头总图；本章第 6 步只有 `32 × 128 = 4,096` 和 `W_O` 的文字说明，已把 `4096 → 32 个 128 → concat 4096 → W_O → 4096` 的具体补图方案并入 Z03。
- 本轮只更新想法、评分记录和记忆，不试改满分步骤。第 6 步整步易读 **12/12**、原分 **24/24**、**0 洞**；第 14 步中文易读 **12/12**、原分 **24/24**、**0 洞**，整步仍 **11/12**，只余受保护英文 R4；章均分保持 **24.00/24**。截图：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-autonomous-transformer-20261126-0000/final/`。`transcript`、中英本章 `mobile`、`deep-check 02`、本章 `zh-check`、`build` 和 `git diff --check` 通过；`readability` 保留既有 9 个受保护英文机械问题，未跑全站回归。本轮类型：**自主优化**；下一普通轮按交替规则修旧，下次整点轮换第 3 项「复盘自己」。
- 00:05 完成 Inside Voxt 第 7 章全部 5 步：start app 与 front app 的区别、密码框挡住投递、焦点能不能收文字的三条规则、贴完复查焦点、剪贴板快照与放回。5/5 步文本冷读通过，**0 内容洞**；R6 与图表目视项待主人，未给总分。
- 本章 `build`、`transcript`、全章 `readability`（0 机械问题）、`deep-check 07`、`zh-check`、中英本章 `mobile`、中文逐步字号 `mobile` 和 `git diff --check` 通过。只跑本章检查，未跑或等待全站回归。本轮模型不能读图，像素级目视终检留给主人/复审者；布局由 transcript、`zh-check` 和三种宽度 `mobile` 代理。本轮类型：**新书**；下一章是 `08-personal-dictionary`。
- 23:56 完成 Inside Voxt 第 6 章全部 8 步：三条任务路线、消息顺序、整理 prompt 的五部分、三种回答约定、长听写按序分片、失败片保留原话、Translate / Rewrite 失败出口、截断回答进入答案卡。全章 **8/8 步易读 12/12**，平均 **23.88/24**，**0 内容洞、0 最终显示洞**。
- 教程逐步提交并推送至 `5bff5f4`；`build`、本章 `transcript`、全章 `readability`、中英三种宽度本章 `mobile`、`deep-check 06`、本章 `zh-check` 和 `git diff --check` 通过。独立模拟冷读整改后复读无必须修项；主线程逐张检查 40 张中英桌面／手机／深入讲解终稿。最终图与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-voxt-ch06-20261125-2319/final/`、`checks/`。本轮只跑本章检查，未跑全站回归、真实模型或 Voxt 产品测试。本轮类型：**新书**；下一普通轮按交替规则修旧，下一章是 `deliver-text-safely`。
- 23:14 完成 Learning ML Systems 第 6 章全部 8 步：一轮 256 个回答、prompt 复制、rollout 记录、原始 reward、GRPO 均值中心化、标准差归一化、训练调用和下一轮权重更新。全章 **8/8 步易读 12/12**，平均 **24.00/24**，**0 内容洞、0 最终显示洞**。
- 本章改动与评分记录提交并推送；`build`、本章 `transcript`、全章 `readability`、中英三种宽度 `mobile`、`deep-check 06`、本章 `zh-check` 和 `git diff --check` 通过。主线程换视角逐张冷读 48 张中英桌面／手机／深入讲解终稿；独立冷读 subagent 因 API key 不可用未运行。最终图与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-mlsys-ch06-20261125-2253/final/`、`checks/`。本轮只跑本章检查，未跑或等待全站回归。本轮类型：**新书**；下一普通轮按交替规则修旧，下一章是 `07-weight-updates`。
- 22:52 完成 Learning SGLang Omni 第 7 章全部 6 步：DP9 比例求和、比例与 reserve 合并校验、KV 单次领取、权重共享与私有 KV、MPS 租约和 AuK 串行 offload。全章 **6/6 步易读 12/12**，平均 **24.00/24**，**0 内容洞、0 最终显示洞**。
- 教程提交 `f19518d` 已推送；本章 `build`、`transcript`、全章 `readability`、中英三种宽度 `mobile`、中文逐步字号、`deep-check 07`、`zh-check` 和 `git diff --check` 通过。主线程换视角逐张冷读 24 张中英桌面／手机终稿；独立冷读 subagent 因 API key 不可用未运行。最终图与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-omni-ch07-20261125-2237/final/`、`checks/`。本轮只跑本章检查，未跑或等待全站回归。本轮类型：**新书**；下一普通轮按交替规则修旧。
- 22:12 修旧 Learning SGLang 第 7 章第 1、2、3、5、7 步：补齐显存与容量算式、两类分配浪费、page 回收和物理读写、完整接纳不等式与代入例。全章中文 **7/7 步易读 12/12**，原分平均 **23.57/24**，**0 中文内容洞、0 最终显示洞**。整步第 1、2、3、5、7 步为 11/12，第 4、6 步为 10/12；余下是受保护英文 R4，第 4、6 步另有英文 R2。
- 教程逐步提交并推送至 `c9e25e7`。`build`、本章 `transcript`、本章及整改步中文 `mobile`、`deep-check 07`、本章 `zh-check` 和 `git diff --check` 通过；全章 `readability` 中文 0 问题，保留 9 个受保护英文机械问题。七步英文桌面图均与改前逐像素一致。独立冷读 subagent 因 API key 不可用未运行，主线程换视角逐张冷读整改步中文桌面／手机终稿。材料：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-ch07-repair-20261125-2212/final/`、`checks/`。本轮只跑本章检查；后台全站回归最后通过的是 `633b1df`。本轮类型：**修旧**；下一普通轮做新书。
- 21:33 完成 Inside Voxt 第 5 章全部 5 步：请求的三项内容、本机与外部地址、模型设置与 Keychain 分管、请求体字段、Authorization 请求头与下一章交接。全章 **5/5 步易读 12/12**，平均 **24.00/24**，**0 内容洞、0 最终显示洞**。
- 逐步提交并推送；`build`、本章 `transcript`、全章 `readability`、中英三种宽度本章 `mobile`、逐步中文字号、`deep-check 05`、本章 `zh-check` 和 `git diff --check` 通过。独立冷读 subagent 因 API key 不可用未运行，最终由主线程换视角逐张冷读 20 张中英桌面／手机终稿。最终图与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-voxt-ch05-20261125-1540/final/`、`checks/`。本轮只跑本章检查，未跑全站回归、真实模型请求、Keychain 读写或 Voxt 产品测试。本轮类型：**新书**；下一普通轮按交替规则修旧。
- 15:38 完成 Learning ML Systems 第 5 章全部 7 步：公开启动日志、双节点入口、8 个 TP worker、就绪检查、短请求、请求往返和客户端计时。全章 **7/7 步易读 12/12**，中英原分均 **24/24**，平均 **24.00/24**，**0 内容洞、0 最终显示洞**。
- 逐步提交并推送；主线程逐张冷读 42 张双语桌面、手机和深入讲解终稿。`build`、本章 `transcript`、全章 `readability`、中英三种宽度 `mobile`、`deep-check 05`、本章 `zh-check` 和 `git diff --check` 通过。材料：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-mlsys-ch05-20261125-1510/final/`、`checks/`。本轮只跑本章检查，未跑全站回归。本轮类型：**做新书**；下一章是 `06-slime-rollout-loop`。
- 15:01 修旧 Learning SGLang 第 6 章全部 9 步：统一 waiting 的新到、续块和撤回后重算，区分槽位／KV 接纳与本轮 token 预算，并补齐第 1–6、9 步中文手机大字图。全章中文 **9/9 步易读 12/12**，原分平均 **23.78/24**，**0 中文内容洞、0 最终显示洞**。第 1、7 步原 #1 各为 1；整步易读第 1–4 步为 11/12、第 5–9 步为 10/12，剩余是受保护英文 R4，第 7 步另有两个既有英文洞。
- 教程改动逐步提交并推送，最后教程提交 `290886b`。终验冷读发现第 2 步手机连接线形成白色块状残留，删除多余线后复查通过。`build`、本章 `transcript`、本章中文三种宽度 `mobile`、整改步字号、`deep-check 06`、本章 `zh-check` 和 `git diff --check` 通过；`readability` 中文 0 问题，保留 14 个受保护英文机械问题。独立冷读 subagent 因 API key 不可用未运行，主线程换视角逐张冷读 18 张中文桌面／手机图。材料：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-ch06-repair-20261125-1440/final/`、`checks/`。本轮只跑本章检查，未跑全站回归。本轮类型：**修旧**；下一普通轮做新书。
- 14:05 完成 Learning ML Systems 第 4 章全部 7 步：通信代价、SUM all-reduce、进程组、NCCL、物理链路、Ring 和拓扑导致的依赖等待。全章 **7/7 步易读 12/12**，中英原分均 **24/24**，平均 **24.00/24**，**0 内容洞、0 最终显示洞**。
- 逐步提交并推送；英文手机首轮发现 18 个 SVG 标签出界，缩短后中英三种宽度均通过。最终图为 14 张双语桌面、14 张 390 px 双语手机和 14 张双语深入讲解，主线程已逐张打开冷读；独立冷读 subagent 因 API key 不可用未运行。`build`、本章 `transcript`、全章 `readability`、中英本章 `mobile`、`deep-check 04`、本章 `zh-check` 和 `git diff --check` 通过；章节与六个 zero-to-sglang 延伸阅读链接均为 HTTP 200。材料：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-mlsys-ch04-20261125-1340/final/`、`checks/`。本轮只跑本章检查，未跑全站回归。本轮类型：**新书**；下一普通轮按交替规则修旧。
- 13:30 修旧 Learning SGLang 第 3 章全部 10 步：保留旧 k、v，逐格写入和读取，解释不存 q、显存账及第一次与以后每步的工作差异。全章中文 **10/10 步易读 12/12**，原分平均 **24.00/24**，**0 内容洞、0 最终显示洞**。
- 逐步提交并推送；`build`、本章 `transcript`、本章中文三种宽度 `mobile`、第 1、6、7、9、10 步中文字号、`deep-check 03`、本章 `zh-check` 和 `git diff --check` 通过。全章 `readability` 中文 0 问题，保留 7 个受保护英文 R4 机械问题。独立冷读先发现 8 个内容洞及第 9、10 步硬门失败，整改后复读为 10/10 步中文 12/12、原分均 24/24，必须修项为无。最终图与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-ch03-repair-20261125-1252/final/`、`checks/`。本轮只跑本章检查，未跑全站回归。本轮类型：**修旧**；下一普通轮做新书。
- 12:50 完成 Inside Voxt 第 4 章全部 7 步：三条识别路线、文件型整段识别、流式整份草稿替换、安静处分块、按序合并、本机 Omni 预览后的 Final、原话交接。全章 **7/7 步易读 12/12**，平均 **23.86/24**，**0 内容洞、0 最终显示洞**；第 1 步仅原 #1 动机为 1。
- 逐步提交并推送；`build`、本章 `transcript`、全章 `readability`、中英三种宽度本章 `mobile`、逐步中文字号、`deep-check 04`、本章 `zh-check` 和 `git diff --check` 通过。独立冷读 subagent 因 API key 不可用未运行，最终由主线程换视角冷读 28 张中英桌面／手机图。最终图与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-voxt-ch04-20261125-1230/final/`、`checks/`。本轮只跑本章检查，未跑全站回归、真实 ASR 或性能测试。本轮类型：**新书**；下一普通轮按交替规则修旧。
- 12:24 修旧 Learning SGLang 第 2 章第 3 步：主图收束为「x 经过三张数字表，变成 q、k、v 三排分工不同的数」，乘加算例收进深入讲解，并保留 `W_Q/W_K/W_V` 与三张表的对应，避免后续步骤出现未解释记号。中文易读 **11→12/12**，原分 **24/24**，**0 内容洞、0 本步显示洞**；全章中文 **14/14 步易读满分**。第 3 步整步按英文 R2、R4 记 **10/12**，只剩受保护英文问题。
- `build`、本章 `transcript`、本章中英 `mobile`、目标中文步字号、`deep-check 02`、本章 `zh-check` 和 `git diff --check` 通过；全章 `readability` 中文 0 问题，保留 9 个受保护英文机械问题。独立 subagent 因 API key 不可用未运行，主线程换视角顺序冷读 14 张中文桌面图和 14 张 390 px 手机图；既有小字仅按规则审计，不算本轮新增失败。提交 `d2d2279`、`a99fe5f` 已推送。最终图与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-ch02-r4-20261125-1210/final/`、`checks/`。本轮只跑本章检查，未跑全站回归。本轮类型：**修旧**；下一普通轮做新书。
- 12:00 整点自主优化第 3 项「复盘自己」：最近评分卡反复靠人工冷读发现手机小字、截断和 SVG 文字出界；`mobile.mjs` 新增可见文字与所属 SVG 的实际左右边界比较，`ONLY=N` 选中章设为硬门，全站运行只汇总审计。重注 Omni 第 5 章修复前的英文脚注，旧内容被检出 **25 px** 出界，当前终稿为 **0**。
- `build`、`node --check scripts/mobile.mjs`、中英第 5 章三种宽度 `mobile`、改前内容失败／当前内容通过的自检和 `git diff --check` 均通过；检查脚本与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-autonomous-mobile-svg-20261125-1200/checks/`。本轮不改教程与评分，未跑全站回归。本轮类型：**自主优化**；下一普通轮按交替规则修旧，下次整点轮换第 1 项「像读者一样从头读一遍」。
- 11:52 完成 Learning SGLang Omni 第 5 章全部 5 步：安全复用、DataRef 描述符、发布时的 pending、读取后的 ACK、发送方收尾与后端可回收边界。全章 **5/5 步易读 12/12**，原分均 **24/24**，平均 **24.00/24**，**0 内容洞、0 最终显示洞**。
- 逐步提交并推送；`build`、本章 `transcript`、全章 `readability`、中英三种宽度本章 `mobile`、`deep-check 05`、本章 `zh-check`、30 个手机视图 SVG 溢出审计和 `git diff --check` 通过。最终图：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-omni-ch05-20261125-1130/final/`。独立 subagent 因 API key 不可用未运行，最终由主线程换视角冷读。本轮只跑本章检查，未跑全站回归。本轮类型：**新书**；下一普通轮按交替规则修旧。
- 11:00 修旧 Learning SGLang 第 2 章：第 13 步用「旧 q → 旧输出 → 下一层旧 x → 相同旧 k、v」解释旧 q 不再使用，第 14 步对照需要保留的旧 k、v 与每层、每组的重算；第 7 步手机另补清 query 属行、key 属列。第 13、14 步中文补评并整改至 **12/12、24/24、0 洞**；两步整步易读均 **11/12**，只剩受保护英文 R4。全章原分 **24.00/24**、总洞数 **0**，整步易读满分 **8/14**。
- 第 7、13、14 步最终独立复读均为中文 **12/12、24/24、0 内容洞、0 显示洞**，必须修项为无。逐步提交并推送；`build`、本章 `transcript`、三种宽度本章 `mobile`、目标中文步字号、`deep-check 02`、本章 `zh-check` 和 `git diff --check` 通过；本章 42 个英文小字视图仅作既有审计。全章 `readability` 中文 0 问题，保留 9 个受保护英文机械问题。最终图与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-ch02-r3-20261125-1100/final/`、`final-checks/`。本轮只跑本章检查，未跑全站回归。本轮类型：**修旧**；下一普通轮做新书。
- 10:58 完成 Learning ML Systems 第 3 章全部 6 步：实测 `num_batch` 的矛盾、全注意力 KV 复用、recurrent state、checkpoint 重算、hybrid 共同恢复点和 MambaRadixCache 墓碑。全章 **6/6 步易读 12/12**，中英原分均 **24/24**，平均 **24.00/24**，**0 内容洞、0 最终显示洞**。
- 逐步提交并推送；最终图为 12 张双语桌面、12 张 390 px 双语手机和 12 张双语深入讲解。`build`、本章 `transcript`、全章 `readability`、三种宽度中英 `mobile`、`deep-check 03`、本章 `zh-check` 和 `git diff --check` 通过；章节与四个 zero-to-sglang 延伸阅读链接均为 HTTP 200。材料：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-mlsys-ch03-20261125-1030/final/`。本轮只跑本章检查，未跑全站回归。本轮类型：**新书**；下一普通轮按交替规则修旧。
- 10:27 修旧 Learning SGLang 第 7 章第 4、6 步：中文第 4 步只讲分页，第 6 步只讲页表；两步中文易读均 **11→12/12**、原分 **23/24**、**0 冷读洞**。完整中英分均保持 **10/12**，因为受保护英文仍有 R2 两件新事及 R4 三句／长句，未标完成。
- `build`、本章 `transcript`、本章及两步中文 `mobile`、`deep-check 07`、本章 `zh-check` 和 `git diff --check` 通过；逐步 `readability` 只余上述受保护英文问题。最终中英桌面与中文手机图已打开，两步英文桌面改前改后均逐像素一致。材料：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-ch07-r2-20261125-1020/`。本轮类型：**修旧**；下一普通轮做新书的下一整章。
- 10:19 完成 Inside Voxt 第 3 章第 3–8 步：3,300 个样本的尾帧、历史原件与模型副本、50／200 Hz 高通、连续三个 20 ms 小段的 VAD 起点、轻声增加 7 dB、−1 dBFS 限幅。全章 **8/8 步易读 12/12**，平均 **23.75/24**，**0 冷读洞**。
- 逐步 `build`、本章 `transcript`、逐步 `readability`、中文目标步 `mobile`、`deep-check 03`、本章 `zh-check` 和 `git diff --check` 通过；最终全章 `readability` 为 8 步、0 机械问题。各步双语桌面和手机图均已打开检查，路径见评分卡；第 8 步材料：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-voxt-ch03-s08-20261125-1015/checks/`。本轮只跑本章检查，未跑全站回归或 Voxt 产品测试。本轮类型：**新书**；下一普通轮按交替规则修旧。
- 09:45 完成 Learning SGLang Omni 第 4 章第 3–4 步：默认五段可用 chunk 可提前构建，流结束可豁免；逐步 decode 需要当前步 feedback 和下一段 thinker 文字，文字流结束后才可用 pad 补文字。本章 4/4 步均为易读 **12/12**、原分 **24/24**、**0 冷读洞**。
- `build`、本章 `transcript`、逐步 `readability`、中文步及 Omni 全书 `mobile`、`deep-check 04`、本章 `zh-check`、静态图一致性和双语抽屉断言通过。第 3 步截图：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-omni-ch04-s03-20261125-0935/final/`；第 4 步截图：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-omni-ch04-s04-20261125-0943/final/`。本轮只跑本章检查，未跑全站回归。
- 09:30 主人指出只署 Wilson Zheng 不符合当前贡献：主页、章节侧栏、README 和链接预览卡改为「原教程 Wilson Zheng；扩展 cosekii 与 learning-sglang」，网页仓库链接和预览卡地址改指 `cosekii/learning-sglang`。教程内容与评分不变。
- `build`、`og`、31 页署名与链接断言、93 个手机署名视图和 `git diff --check` 通过；360/390/430 px 均能看到完整署名，无横向溢出。截图：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-attribution-20261125-0930/home-zh.png`；预览图：`public/og.png`。本轮类型：**修旧**；下一普通轮做新书的下一整章。
- 09:10 主人反馈主页只露出 Learning SGLang：新增共享四本书目录，左侧固定显示四本书入口，主页正文列出四本书全部章节；章节页保留本书目录，并核对 30 个已完成章节后加上 19 组双向跨书相关链接。侧栏滚动位置改为按书保存，教程 caption、图和 transcript 未改。
- 独立审查通过；次级导航文字在普通、当前书和悬停背景的对比度均 ≥4.78:1。`build`、全量 `transcript`、全站 `mobile`、93 个中文手机导航视图、31 页链接与双向关系、四书代表章 `zh-check` / `deep-check` 和 `git diff --check` 通过；全站手机无布局断裂，612 个小字视图仅审计。教程步骤评分不变；全量 `readability` 仍报告 370 条既有机械问题，本轮未改教程。
- 截图：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-four-books-20261125-0910/home-zh-final.png`、`related-zh-final.png` 和 `home-phone-open-zh-final.png`。本轮类型：**修旧**；下一普通轮做新书的下一步，下次整点轮换第 3 项「复盘自己」。
- 09:00 整点自主优化第 2 项「向好的范例学」：重读 zero-to-sglang 第 1 部分第 5 章，对照 Learning ML Systems 第 1 章的 7 步 transcript、深入讲解和评分卡。课程用「先定延迟目标 → 看分布 → 只数达标请求 → 再算有效吞吐」连接 Goodput 与 Throughput；现有第 7 步明确不展开 Goodput，已把未来新增第 8 步的具体图、算式和边界记为 Z26，并同步对照表。
- 本轮只更新想法、对照表和记忆，不改教程；既有 7/7 步保持易读 **12/12**、原分 **24/24**、**0 冷读洞**。参考截图：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-ml-sys-ch01-s07-20261124-2130/final/mlsys-ch01-s07-zh.png`；本地第 7 步 HTTP 200。本轮类型：**自主优化**；下一普通轮按交替规则修旧，下次整点轮换第 3 项「复盘自己」。
- 08:30 制作 Learning ML Systems 第 2 章第 2 步：用同一份 78 GB 预算说明启动保留的 CUDA Graph 缓冲与运行临时结果共用 11.7 GB 动态余量；主图只保留一个新术语，深入讲解补全公式、源码边界和延伸阅读。
- 最终中英独立冷读在正常和遮住 caption 两种阅读下均为 **12/12、0 内容洞**，原 12 项 **24/24**。`build`、本章 `transcript`、本章及中文目标步 `mobile`、本步 `readability`、`deep-check 02`、`zh-check` 和 `git diff --check` 均通过；未跑全站手机回归。
- 截图与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-ml-ch02-s02-20261125-0830/final/` 和 `checks/`。本轮类型：**新书**；下一普通轮按交替规则修旧，下次整点仍轮换第 2 项「向好的范例学」。
- 08:10 修旧 Learning SGLang 第 6 章第 7 步：15 个混合步改为依次淡入，再显示首个 token、图例和数字卡；直接加载不再叠上 recap 淡出。中文图补「每步约 300 token，300 − 64 = 236」，解释 chunk 从 512 变为 236。
- 浏览器按实际 opacity 每 40 ms 采样，直接加载和 Step 6→7 的可见并发动画峰值均为 **1**，后者测到 18 个元素且结束无残留。独立成人模拟冷读中文 **12/12、0 内容洞、0 显示洞**；整步易读 **9→10/12**，原 12 项 **23/24**。受保护英文仍有 R4 两项机械失败及既有的 1 个内容洞、1 个手机显示洞，整步不标完成。
- `build`、本章 `transcript`、本步中文 `mobile`、`deep-check 06`、本章 `zh-check`、英文画布像素一致性和 `git diff --check` 均通过；`readability` 只余英文首句 22 词、caption 超过两句。
- 截图与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-ch06-s07-animation-20261125-0810/final/` 和 `checks/`。本轮类型：**修旧**；下一普通轮做 Learning ML Systems 第 2 章第 2 步，下次整点仍轮换第 2 项「向好的范例学」。

## Learning SGLang

| 章 | slug | 状态 | 平均分 |
|---|---|---|---:|
| 01 | 01-inference | 完成：12/12 步易读满分 | 24.00 |
| 02 | 02-attention | 易读整改：中文 14/14 步满分、8/14 步整步满分；第 3 步整步 10/12，第 7、8、11、13、14 步整步 11/12；第 3 步英文 R2、R4 及其余五步英文 R4 待主人定 | 24.00 |
| 03 | 03-kv-cache | 完成：中文 10/10 步易读满分；受保护英文 R4 待主人定 | 24.00 |
| 04 | 04-prefill-decode | 完成 | — |
| 05 | 05-batching | 完成 | — |
| 06 | 06-scheduler | 易读整改：中文 9/9 步满分、0 洞；整步第 1–4 步 11/12、第 5–9 步 10/12；受保护英文 R4 待主人定 | 23.78 |
| 07 | 07-kv-memory | 易读整改：中文 7/7 步满分、0 洞；整步第 1、2、3、5、7 步 11/12，第 4、6 步 10/12；受保护英文 R4，第 4、6 步英文 R2 待主人定 | 23.57 |
| 08 | 08-prefix-caching | 完成 | — |
| 09 | 09-one-request | 完成 | — |
| 10 | 10-engine | 完成 | — |
| 11 | 11-cuda-graphs | 完成 | — |
| 12 | 12-piecewise-cuda-graph | 完成 | — |
| 13 | 13-torch-compile | 完成 | — |
| 14 | 14-attention-backends | 完成；已校准；第 6 步已修 | 23.69 |
| 15 | 15-speculative-decoding | 完成 | — |
| 16 | 16-omni-models | 完成 | — |
| 17 | 17-stages-and-schedulers | 完成 | — |
| 18 | 18-between-stages | 完成 | — |
| 19 | 19-sharing-gpus | 完成 | — |
| 20 | 20-streaming-audio | 完成 | — |
| 21 | 21-full-duplex | 完成 | — |
| 22 | 22-quantization | 规划 | — |
| 23 | 23-two-batch-overlap | 规划 | — |
| 24 | 24-tensor-parallel | 规划 | — |
| 25 | 25-pipeline-expert-parallel | 规划 | — |
| 26 | 26-dp-attention | 规划 | — |
| 27 | 27-hierarchical-kv | 规划 | — |
| 28 | 28-disaggregation | 规划 | — |
| 29 | 29-router | 规划 | — |

## Learning SGLang Omni

规划完成：`docs/plan-omni.md` 共 4 部分、15 章；第 1 章已制作 4 步并完成，第 2、3 章各已制作 3 步并完成，第 4 章已制作 4 步并完成，第 5 章已制作 5 步并完成，第 6 章已制作 8 步并完成，第 7 章已制作 6 步并完成，第 8 章已制作 8 步且内容验收完成，第 9 章已制作 7 步且内容验收完成，第 10 章已制作 8 步且文本验收完成，第 11、12、13、14 章各已制作 8 步，第 15 章已制作 9 步，验收状态见下表。各章图像人工视觉验收仍待主人。本书规划在第 15 章收束，既有章节返工继续。

| 章 | slug | 状态 | 平均分 |
|---|---|---|---:|
| 01 | 01-config-to-runtime | 完成：4/4 步易读满分 | 24.00 |
| 02 | 02-spg-topology | 完成：3/3 步易读满分 | 24.00 |
| 03 | 03-request-binding | 完成：3/3 步易读满分 | 24.00 |
| 04 | 04-readiness-contracts | 完成：4/4 步易读满分 | 24.00 |
| 05 | 05-data-lifetime | 完成：5/5 步易读满分 | 24.00 |
| 06 | 06-batching-backpressure | 完成：8/8 步易读满分 | 24.00 |
| 07 | 07-shared-gpu-budgets | 完成：6/6 步易读满分 | 24.00 |
| 08 | 08-measure-streaming | 内容完成：8/8 步易读满分、0 内容洞和机械显示洞；图像人工视觉验收待主人 | 24.00 |
| 09 | 09-ar-stage-optimization | 内容完成：7/7 步易读满分；原分 22/24 暂定（#4/#5 待目视）；图像人工视觉验收待主人 | 22.00 |
| 10 | 10-vocoder-optimization | 文本完成：8/8 步 R1–R5 为 10/10、0 内容洞和机械显示洞；R6/#4/#5 与总分待目视 | — |
| 11 | 11-fish-s2-pro | 固定 `ef82fe9` 协调 NO-GO：R1–R5 80/80、机制 R6 16/16、原十个非视觉项 158/160、原 #4/#5 32/32、原十二项 190/192；`6f53cbc`、`9ae66a2` 已完成 Omni-48／66／67 作者修复，待固定复审，不自行销项；18 组合 132 状态、114/114 转变，12 个 deep 视图，最低 10.806 CSS px | — |
| 12 | 12-full-duplex-strategies | 自评完成：8/8 步易读 12/12、0 内容洞和机械显示洞；人工视觉验收待主人 | 24.00 |
| 13 | 13-qwen3-omni-deployment | 固定 `bd4aa5d` 协调 EVAL GO：R1–R5 100/100、机制 R6 20/20、原十个非视觉项 200/200、原 #4/#5 40/40、原十二项 240/240；`5f8d372` 已完成 Omni-49 作者修复，Step 5 当前默认移卡后仍超 0.891456 GB，待固定复审，不自行销项；6 组合 30 状态、24/24 转变，最低 11.578 CSS px | 24.00 |
| 14 | 14-slow-reader-backpressure | 呈现 NO-GO / coordinator-rereview-pending：旧 R1–R5 80/80、原十个非视觉项 160/160、原十二项 192/192 只作历史；机制 R6 保持 16/16（八步均 2/2）。作者已修八步桌面小字，34 个相位最低 10.326 CSS px、重叠和出界均为 0，待协调实图复审；Omni-37 等其他开放项不变 | — |
| 15 | 15-router-worker-selection | 固定 `ce5224f` 最新九步树协调 EVAL GO：R1–R5 90/90、原十个非视觉项 180/180、静态 R6 18/18、R1–R5＋静态 R6 108/108、原 #4/#5 36/36、原十二项 216/216、机制 R6 18/18、0 未决内容洞；Omni-04／19／29 和 Omni-02 的第 15 章部分关闭，不重做本章；主人最终视觉与真实产品验收另计 | 24.00 |

## Learning ML Systems

规划完成：`docs/plan-ml-sys.md` 共 3 部分、16 章。第 1 章固定 `7887a2d`、第 2 章固定 `c7d3d86` 均已通过协调 EVAL，不再返工。第 3–10／12 章的本轮静态机制返工已提交，作者 DOM 机制分分别为 12/12、14/14、14/14、16/16、16/16、12/12、16/16、18/18、16/16，协调复审与图像总分待。第 8 章已修 ML-14 的 FP32 AVG 与 R/B 预缩放事实；第 11 章缺原始来源时继续跳过。ML-18／20 等其他开放内容项不随动画返工销项。全部既有静态机制 P0 与 ML-14 通过后才开第 14 章。

| 章 | slug | 状态 | 平均分 |
|---|---|---|---:|
| 01 | 01-measure-inference | 固定 `7887a2d` 协调 EVAL GO：R1–R5 70/70、机制 R6 14/14、R1–R6 84/84、原十个非视觉项 140/140、原 #4/#5 28/28、原十二项 168/168、0 未决内容洞；ML-02／15／24 全部关闭，不重做本章 | 24.00 |
| 02 | 02-inference-memory-budget | 固定 `c7d3d86` 协调 EVAL GO：R1–R5 60/60、机制 R6 12/12、R1–R6 72/72、原十个非视觉项 120/120、原 #4/#5 24/24、原十二项 144/144、0 未决内容洞；ML-03／28／30／39／40 全部关闭，不重做本章 | 24.00 |
| 03 | 03-hybrid-state-cache | ML-45 作者修复待协调复审：Step 4 新增 M 相位，按 `978 + 44 = 1,022` 逐段重算；本步作者 R1–R5 10/10、机制 R6 2/2、原十个非视觉项 20/20、0 新内容洞，独立源码／DOM 冷读 PASS；12 个直接／前步入口状态与目标硬门通过，原 #4/#5、原十二项总分与图像验收待复审，其他开放项不变 | — |
| 04 | 04-gpu-communication | ML-46 作者修复待协调复审：Steps 6–7 逐轮形成 Ring 分块、收发方、部分和与持有者，Step 7 复用同一第 2 轮；两步作者 R1–R5 20/20、机制 R6 4/4、原十个非视觉项 40/40、0 新内容洞，独立复算与冷读 PASS；48 个状态、40/40 机制转变、8 个 deep 状态及目标硬门通过，最低 10.039 CSS px，原 #4/#5、原十二项总分与图像验收待复审 | — |
| 05 | 05-distributed-serving | ML-06 静态机制返工待协调复审：R1–R5 70/70、作者 DOM 机制 R6 14/14、0 未决内容洞；31 个桌面相位与全部目标硬门通过，原 #4/#5 和原十二项总分待图像与协调复审 | — |
| 06 | 06-slime-rollout-loop | ML-37 作者修复待协调复审：Step 3 用一份 rollout record 区分逐 token `rollout_log_probs` 与第 4 步整个回答的 reward；本步作者复评 R1–R5 10/10、机制 R6 2/2、原十个非视觉项 20/20、0 新内容洞；16 个相位／deep 状态最低 10.194575 CSS px，目标硬门通过；既有 ML-07 全章协调基线不变，原 #4/#5、原十二项总分与图像验收待复审 | — |
| 07 | 07-weight-updates | ML-50 作者修复待协调复审：Step 7 新增首次通信与 warm-up 对照，同尺补齐 1B 约 0.5 秒、8B 约 0.6 秒及 CI 设备边界；本步作者与独立冷读为 R1–R5 10/10、机制 R6 2/2、原十个非视觉项 20/20、0 新内容洞；36 个状态、30/30 个机制转变、4 个 deep 状态及目标硬门通过，最低 10.14125 CSS px；固定 `4c4a536` 的整章 NO-GO 基线不变，原 #4/#5、整章总分和图像验收待复审，ML-55 另列 | — |
| 08 | 08-fsdp2-training-backend | 固定 `f358bbf` 本轮协调 GO：R1–R5 60/60、机制 R6 12/12、原十二项 144/144，ML-09／14 已关闭；`cebc7bd` 返工 Step 2 的 ML-17，`75bb176` 把 caption 的分片范围收窄为参数张量；独立冷读 R1–R5 10/10、机制 R6 2/2、非视觉原项 20/20、剩余阻塞 0，40 个相位状态与目标硬门通过，最低 10.407 CSS px，待协调核销，不自行写整章新总分 | — |
| 09 | 09-fp8-rollout-training | ML-51 作者修复待协调复审：Step 6 在桌面和手机补出输入量化、额外转置 FP8 输出与高精度激活副本，来源无分项成本，不归因于 CPU；本步作者 R1–R5 10/10、机制 R6 2/2、原十个非视觉项 20/20、0 新内容洞，独立冷读 PASS；30 个状态、24/24 机制转变、4 个 deep 状态及目标硬门通过，最低 10.506 CSS px；ML-38 与共享 ML-21／22 独立，原 #4/#5、整章总分和图像验收待复审 | — |
| 10 | 10-int4-qat-rollout | 固定 `8e27f28` 协调 NO-GO：R1–R5 89/90、机制 R6 18/18、原十二项 216/216。Step 8 R2 与 ML-19 作者修复待固定复审：Step 8 舞台只讲 W4A16，FP32 累加移入双语 deep 的显式图外细节；Step 9 舞台问题、双语 deep Next、规划和实际 next 均接到 ready 的第 12 章第 1 步。两步作者 R1–R5 20/20、机制 R6 4/4、原十个非视觉项 40/40、0 新内容洞，独立 `explore` 冷读均 PASS；24 个入口状态、12 个机制转变、2 条章间接缝与目标硬门通过，图像验收待 | — |
| 11 | 11-train-inference-mismatch | 待补源 | — |
| 12 | 12-rl-speculative-decoding | ML-12 静态机制返工待协调复审：协调内容 R1–R5 80/80、作者 DOM 机制 R6 16/16；34 个桌面相位与全部目标硬门通过，最低 10.8425625 CSS px，原十二项总分与最终视觉验收待；ML-18／20 保持开放 | — |
| 13 | 13-multi-turn-agent-rl | 协调基线 NO-GO：R1–R5 79/80、非视觉原项 159/160、机制 R6 16/16、原十二项 191/192、未决内容洞 1；本轮已补第 4 步字段边界并修默认 transcript，待协调复审，不记 complete-under-EVAL；主人视觉验收待 | — |
| 14 | 14-profile-rl-systems | 新章 6 步已上线（`9d30344`）：长尾动机→事件计时器→事件账→慢 step 解剖→cap 单变量对照→定点 trace，收尾接第 15 章；作者自评易读 12/12、原十二项 24/24 ×6、洞 0（评分卡 `memory/scores/learning-ml-systems/14-profile-rl-systems.md`）；目标硬门与 33 状态入口矩阵通过，最低 10.0 CSS px；GO 与否待协调固定复审，不自行核销 | — |
| 15 | 15-memory-snapshot-debugging | 新章 6 步已上线：泄露症状（allocated 回、reserved 涨）→两种工具两种视野与进程坑→录像／存盘／看图→512 MB 块逐步漂移诊断→调用栈指认 fast 图像处理→rollout 末回收与 VLM 预算旋钮，收尾接第 16 章；作者自评易读 12/12、原十二项 24/24 ×6、洞 0（评分卡 `memory/scores/learning-ml-systems/15-memory-snapshot-debugging.md`）；目标硬门与 33 状态入口矩阵通过，最低 11.76 CSS px；GO 与否待协调固定复审，不自行核销 | — |
| 16 | 16-engineering-practice | 规划 | — |

## Inside Voxt

规划完成：`docs/plan-voxt.md` 共 3 部分、16 章；第 1 章已制作 4 步并完成，第 2 章已制作 3 步并完成，第 3 章已制作 8 步并完成，第 4 章已制作 7 步并完成，第 5 章已制作 5 步并完成，第 6 章已制作 8 步并完成，第 7 章已制作 5 步，待目视，第 8 章已制作 7 步、内容完成，待目视，第 9 章已制作 9 步、文本完成，待目视，第 10 章已制作 9 步、文本完成，待目视，第 11 章已制作 6 步、文本完成，待目视。事实来源只使用 `sglang-omni` 的 `origin/main` 公开代码和文档。

| 章 | slug | 状态 | 平均分 |
|---|---|---|---:|
| 01 | one-dictation | 完成：4/4 步易读满分 | 24.00 |
| 02 | helper-permissions-hotkeys | 完成：3/3 步易读满分 | 24.00 |
| 03 | microphone-to-voice-frames | 完成：8/8 步易读满分 | 23.75 |
| 04 | speech-recognition-routes | 完成：7/7 步易读满分 | 23.86 |
| 05 | language-model-connection | 完成：5/5 步易读满分 | 24.00 |
| 06 | compose-and-cleanup | 完成：8/8 步易读满分 | 23.88 |
| 07 | deliver-text-safely | 待目视：5 个源码级内容洞已修；R6/#4/#5 未评 | — |
| 08 | personal-dictionary | 完成：协调固定 `bb70918` GO（R1–R5 70/70、原十项 140/140、静态 R6 14/14、原 #4/#5 28/28、原十二项 168/168、机制 R6 14/14、0 洞）；主人最终视觉与产品验收另计 | 24.00 |
| 09 | history-retry-retention | 文本完成、待目视：9 步每步文本易读 10/10、原分文本项 20/20；R2 已拆分解决；R6/#4/#5 无图不评，不记总分 | — |
| 10 | file-transcription | 文本完成、待目视：9 步每步文本易读 10/10、原分文本 19/20（#1=1）、0 未决文本洞；R6/#4/#5 无图不评，不记总分 | — |
| 11 | models-and-app-updates | 返工中：协调 R1–R5 54/60、机制 R6 12/12（六步机制均 GO：`fa8d912`／`2760565`／`3aa0d2d`／`26941bb`）；原十二项 143/144（协调记录纠偏：144/144 是协调记录错误，`26941bb` 只升机制分）；整章因易读基线 54/60 仍 NO-GO | — |
| 12 | meeting-capture-modes | 规划 | — |
| 13 | meeting-live-and-final | 规划 | — |
| 14 | meeting-speaker-labels | 规划 | — |
| 15 | meeting-summary-and-export | 规划 | — |
| 16 | logs-tests-and-evaluation | 规划 | — |
