# 第 15 章评分卡 · 作者自评（Step 3 本进程存盘回执）

## 2026-12-07 · ML-130／131 作者修复材料，待协调复审

- 固定 `123487fc` 的协调结论仍是本步基线：**易读 10/12、原十二项 22/24、3 内容洞、2 显示洞 NO-GO**。本轮只修 Step 3 的 ML-130／131，不重打其他步分数，不自行关闭 finding。
- ML-130：DUMP 卡与回执说明先完成本进程当前设备排队的 GPU 工作，再存这个时刻；VIEW 卡把 `allocator state` 解释为已用块＋空闲洞；录制继续但只保留最近记录，新记录覆盖最旧记录。deep 用 **200 份×1,000 条**和支持版本最多 **32 个函数名**给数量直觉，并明确 v2.9.1 接受 `max_entries`、不接受 `stack_depth`。
- 独立冷读首轮另发现三处口径错误：v2.9.1 的 32 层条件、开晚漏创建历史而非 tensor 本体、ring 满后文件不随录制时长无限增长。全部修正后，同一 reviewer 给 **scoped GO、剩余 must-fix 0**。R1 复述：「每个程序启动有上限的显存录像，等自己的 GPU 工作做完，存一份显示已用和空闲显存的文件。」该 GO 是作者材料，不是协调 verdict。
- ML-131：连接箭头移到卡片上方，RECORDER／DUMP 文案缩短并拆行，回执的同目录与全 rank 边界分两行。最终审计 **6 entries、30 stage＋8 deep states、failures=[]**，普通舞台／drawer-open 最低 **11／10.76 CSS px**，文字重叠与 SVG 出界均 0。
- 最终硬门：build **109 页**；Step 3 readability **0 机械问题**；九步 transcript 两次 SHA-256 均 `6a6312d7ec137ea99a0b8d2e15ab337eb78b873a22e60c67ce3d112fbab8a0ad`、0 flags；deep-check／zh-check 通过；英中全章 360／390／430 px mobile 均 no layout breaks；`git diff --check` 通过。
- 五相英中截图存 `.bot/out/ml15-ml130-vlm/`，每张都核验 `03 / 09`、step 与 phase。VLM 正确读出 ring 覆盖与 `allocator state` 白话，但英文仍颠倒 sync／dump 顺序，中文仍误答同目录含义；这些与可见 DOM 冲突的回答原样保留，不记为显示通过，也不替代独立文本冷读、实际儿童或主人视觉验收。

## 2026-12-07 · 上一轮 Step 3 作者材料

日期：2026-12-07。本轮只重评 `15-memory-snapshot-debugging` Step 3 及 Step 2→3→4 接缝，保留其他步既有作者分，不改步号。Step 3 用一个进程本地存盘的边界串起录制、训练、`device.synchronize()`、`_dump_snapshot`、rank／pid 文件名和 memory_viz；同目录不证明各 rank 同时存盘，因为辅助代码没有做全 rank 同步。general 只读 reviewer 首轮 **NO-GO：8/12、20/24、6 内容洞**；修正手机开晚条件、构造值范围、tag／TODO 释义、视口对照和精确上限的图外归属后，终审 **scoped GO：12/12、24/24、内容洞／DOM 证据内显示洞 0/0、must-fix 0**。该结果是作者材料，**不转成协调 verdict，不自行核销 finding**，不记 `complete-under-EVAL`。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 洞数 | 最差的两条 |
|---|---:|---|---:|---:|---|
| 1 | 12 | 请求都做完了，用的显存还回去了，池子占的却越来越多。 | 24 | 0 | 无未决内容项 |
| 2 | 12 | 一个工具只报总数，一个认识每块 tensor 但只看一个进程；盯错进程就永远找不到。 | 24 | 0 | 无未决内容项 |
| 3 | 12 | 每个程序录自己的 GPU 显存，等自己用的 GPU，存一份文件；同目录的文件也可能不是同时存的。 | 24 | 0 | 首轮 R2／R3 与视口对照不足，改后全 2 |
| 4 | 12 | 时间线最高约 25 GB；放大另一个尖峰，调用栈指出是 FSDP forward。 | 24 | 0 | 既有作者分，不在本轮重评 |
| 5 | 12 | 同一块显存每一步都被顶高一截，底下堆的碎片就是漏的。 | 24 | 0 | 既有作者分，不在本轮重评 |
| 6 | 12 | 每块碎片都记得是谁造的它，一查是把图片变 tensor 的那段代码。 | 24 | 0 | 既有作者分，不在本轮重评 |
| 7 | 12 | 程序需要一整块空位，小洞都放不下；默认路径在这个案例里 OOM，接长已有段后 U 就能放下。 | 24 | 0 | 首轮手机纵向预算失败，改后全 2 |
| 8 | 12 | 第一次清理释放 1.5 GiB，够 1 GiB 就再试；第二次只释放 0.3 GiB，不到门槛就停。 | 24 | 0 | 既有作者分，不在本轮重评 |
| 9 | 12 | 要在 rollout 结束的时候打扫，不是睡觉的时候；放图片的显存不归 KV 预算管，预算调小点。 | 24 | 0 | 既有作者分，不在本轮重评 |

- Step 3 的机制 R6 为 **2/2**，动画 census **M=1、S=0、F=0、X=0**。五相依次揭示 recorder→run→本进程 synchronize/dump→view；相位 3 出现同一份构造回执，相位 4 补出全 rank 同步未做的边界，末相保留完整因果链。手机用编号 2×2 保留同样四个记录和回执，中文 390 px 的 `captionY=640.016`、`controlsBottom=838.188<844`。
- 本轮最终硬门：build **108 页**；九步 transcript 连续两次 SHA-256 均为 `262137f1a44ebef684479628737907bbda25078a2acc71b7c52a2824918bcad8`，**0 flags、2,036 词**；Step 3 readability **0 机械问题**；`BOOK=ml-sys deep-check 15` ok；`zh-check 15` all clear；英文章级与中文 Step 3 的 360／390／430 px mobile 均 no layout breaks；`git diff --check` 干净。未跑全站回归。
- Step 3 定点审计为 **6 舞台入口、30 舞台状态＋8 deep 状态、`failures=[]`**，覆盖英中桌面、中文 390 px、direct／前步入口和全部五相。逐相核对 `pending→done`、空路径→构造路径、全 rank 边界、当前步 ARIA、文字重叠／出界、drawer 焦点和横溢；普通舞台最低 **11 CSS px**。脚本 SHA-256 `b38b0833605750b58a85400a1c0ad2009e6223ac1683579d9b2caefde1d50e45`，报告 SHA-256 `4185a685bcfec9cf3b11ac3489d68bd6994aa6e6d3efdef3a67e57f271497bfd`。
- 本机 `qwen2.5vl:7b` 读取了经 `03 / 09`、step 和 phase 验明身份的逐相图，手机图为 2×。英文桌面正确复述顺序、构造文件名和 `not done`，未报显示问题；中文手机正确复述同步顺序和 rank／pid／pickle，也认可 `未做`，却把明确写出的「同目录不代表同一时刻」误答成肯定。该误答与最终 DOM、审计及 scoped reviewer 冲突，不记内容洞，也不把 VLM 当儿童或人类视觉验收。原始回答 `.bot/out/ml15-step3-dump/vlm/coldread.json`（SHA-256 `a64cc3d0b10858cc6eb56909a6d75730b8132489c86baf1fcb16326efe082c9b`）。写作模型和 reviewer 均不能读 PNG，最终人工视觉验收未运行。
- 新 Step 7 的机制 R6 为 **2/2**，动画 census **M=1、S=0、F=0、X=0**。两张面板从同一份记录开始；默认路径的 U 从 `waiting` 变为 `oom`，expandable 路径的段从 180→230（手机 88→110）并新增一段尾巴，同一个 U 从 `waiting` 移到连续空位并变为 `allocated`。布局与宽度全是示意，未编造字节数。
- 最终硬门全过：`npm run build -- --config .bot/out/astro-k2.mjs` **107 页**；九步 transcript 连续两次 SHA-256 均为 `e7f3ffa9f59133c0bbebfa1d1f0a7f0a4c2f0be3fb879f0cb0fc7de31819e754`，**0 flags、1,957 词**；Step 7 readability **0 机械问题**；`deep-check 15` ok（9 节 == 9 步，双语）；`zh-check` ok（9 步）且 all clear；英文章级与中文 Step 7 的 360/390/430 px mobile 均 no layout breaks；`git diff --check` 干净。未跑全站回归。
- 定点审计（`.bot/out/ml15-audit.mjs`）覆盖 Step 7 × {英桌面、中桌面、中 390 px} × {direct、前步入口}，共 **6 舞台入口、30 舞台状态＋8 deep 状态、`failures=[]`**。逐相核对两条路径、段宽、U 的状态和位置、颜色、ARIA、出界、重叠与 drawer。最低普通舞台／drawer-open 字号分别 **11／10.760 CSS px**。中文 390 px 两入口末相均为 `captionY=640.016`、`controlsBottom=838.188<844`；audit 已把这项纵向预算写成断言。deep `wide` 项中 `right>1` 为 0。
- general reviewer 终审 **scoped GO、must-fix 0、内容洞／DOM 证据内显示洞 0/0**，新步易读 **12/12**、原十二项 **24/24**。首轮唯一问题是 800 单位手机画布让 caption 与 controls 分别落到 1,157／1,356 px；改成 360 单位紧凑双面板后关闭。审计脚本 SHA-256 `bebda055d9e02b47fecd29fad2d843b5cd1c46cfd864f0532cfe9247a60f631d`，报告 SHA-256 `a81c9a2fb1056dd2dbdb178488fcd1c5312cab1a93cf9a2d51e547dd5b049b3c`。
- 本机 `qwen2.5vl:7b` 读取了经 `data-animation-step=6`、`data-animation-phase` 与 `07 / 09` 验明身份的逐相截图。英文桌面正确复述默认申请新段、expandable 接长已有段、U 移入连续空位，并未报告碰撞或出界；中文手机短复述正确，但详细回答仍把 OOM 误说成必然结果，并虚报碰撞和出界，与逐相 DOM 及 scoped reviewer 核对冲突。原始回答存 `.bot/out/ml15-step7-expandable/coldread.json`（SHA-256 `0489d05bd873c9cac767fbac4fbb5a92b0a17600f421318bcd18c237a138b9f5`）。**不把该 VLM 当作儿童或人类视觉验收**；最终人工视觉验收未运行。
- 复审返工已闭合：grown tail 从橙色 U 样式改为与白洞完全相同的 `var(--bg)`／`var(--line)`／`2 2` 虚线，并标为 `segment grows = added free space`／「接长 = 新增空位」；临时 U 色块也改成与 waiting U 相同的 `gen-soft` 填充、橙色描边和 `5 3` 虚线。审计逐相比对 tail 与白洞的 fill／stroke／dash、色块与 waiting U 的全部样式，并要求 drawer 打开时恰好存在一条 tail。手机初始段宽改为 88，新增尾巴仍为 22，360／390／430 px 的面板内净空分别 **8.608／9.408／10.475 CSS px**。general reviewer 最终 **scoped GO、must-fix 0**。
- 厚度说明：transcript **2,036 词**，接近第 1 本约 2,000 词均值；来源为单篇 570 行排查文。覆盖矩阵：FSDP2 连续分配 OOM 与 expandable segments shown（S7），3B／8B 案例结果 omitted（避免误读成模型大小规律）；memory_summary shown（S2）、快照录制、本进程 synchronize→dump、rank／pid 文件名与全 rank 同步边界 shown（S3），精确录制上限 derived-not-drawn（S3 deep）、Active Memory Timeline shown（S4）、漂移诊断 shown（S5）、Allocator State History 与碎片栈／SGLang 升级 shown（S6）、`aggressive_empty_cache` 顺序／减法／门槛／上限 shown（S8）、gc 对照实验 shown（S1）、回收时机与 PR 3136 调用失败 shown（S9）、mem-fraction 建议 shown（S9）、B200 安装轶事 omitted（非机制）。
