# 第 15 章评分卡 · 作者自评（Step 7 expandable segments 新步跟进）

日期：2026-12-07。本章 `15-memory-snapshot-debugging` 新增 Step 7，原 Steps 7–8 顺延为 Steps 8–9。新步用同一个构造 allocator 布局对照默认路径与 expandable segments 路径，讲清 PR 3020 如何把已有段接长，并明确这是另一个 FSDP2 OOM，不是第 6 步图像处理泄露的根治。general 只读 reviewer 首轮因中文 390 px 纵向预算 NO-GO；手机改为紧凑双面板后，终审 **scoped GO、must-fix 0**。下表保留既有步作者分，新步分数只覆盖本步与 Step 6→7→8 接缝，**不转成协调 verdict，不自行核销 finding**，不记 `complete-under-EVAL`。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 洞数 | 最差的两条 |
|---|---:|---|---:|---:|---|
| 1 | 12 | 请求都做完了，用的显存还回去了，池子占的却越来越多。 | 24 | 0 | 无未决内容项 |
| 2 | 12 | 一个工具只报总数，一个认识每块 tensor 但只看一个进程；盯错进程就永远找不到。 | 24 | 0 | 无未决内容项 |
| 3 | 12 | 先开录像再跑，每个进程存一个文件，传到网站上看图。 | 24 | 0 | 无未决内容项 |
| 4 | 12 | 时间线最高约 25 GB；放大另一个尖峰，调用栈指出是 FSDP forward。 | 24 | 0 | 既有作者分，不在本轮重评 |
| 5 | 12 | 同一块显存每一步都被顶高一截，底下堆的碎片就是漏的。 | 24 | 0 | 既有作者分，不在本轮重评 |
| 6 | 12 | 每块碎片都记得是谁造的它，一查是把图片变 tensor 的那段代码。 | 24 | 0 | 既有作者分，不在本轮重评 |
| 7 | 12 | 程序需要一整块空位，小洞都放不下；默认路径在这个案例里 OOM，接长已有段后 U 就能放下。 | 24 | 0 | 首轮手机纵向预算失败，改后全 2 |
| 8 | 12 | 第一次清理释放 1.5 GiB，够 1 GiB 就再试；第二次只释放 0.3 GiB，不到门槛就停。 | 24 | 0 | 既有作者分，不在本轮重评 |
| 9 | 12 | 要在 rollout 结束的时候打扫，不是睡觉的时候；放图片的显存不归 KV 预算管，预算调小点。 | 24 | 0 | 既有作者分，不在本轮重评 |

- 新 Step 7 的机制 R6 为 **2/2**，动画 census **M=1、S=0、F=0、X=0**。两张面板从同一份记录开始；默认路径的 U 从 `waiting` 变为 `oom`，expandable 路径的段从 180→230（手机 88→110）并新增一段尾巴，同一个 U 从 `waiting` 移到连续空位并变为 `allocated`。布局与宽度全是示意，未编造字节数。
- 最终硬门全过：`npm run build -- --config .bot/out/astro-k2.mjs` **107 页**；九步 transcript 连续两次 SHA-256 均为 `e7f3ffa9f59133c0bbebfa1d1f0a7f0a4c2f0be3fb879f0cb0fc7de31819e754`，**0 flags、1,957 词**；Step 7 readability **0 机械问题**；`deep-check 15` ok（9 节 == 9 步，双语）；`zh-check` ok（9 步）且 all clear；英文章级与中文 Step 7 的 360/390/430 px mobile 均 no layout breaks；`git diff --check` 干净。未跑全站回归。
- 定点审计（`.bot/out/ml15-audit.mjs`）覆盖 Step 7 × {英桌面、中桌面、中 390 px} × {direct、前步入口}，共 **6 舞台入口、30 舞台状态＋8 deep 状态、`failures=[]`**。逐相核对两条路径、段宽、U 的状态和位置、颜色、ARIA、出界、重叠与 drawer。最低普通舞台／drawer-open 字号分别 **11／10.760 CSS px**。中文 390 px 两入口末相均为 `captionY=640.016`、`controlsBottom=838.188<844`；audit 已把这项纵向预算写成断言。deep `wide` 项中 `right>1` 为 0。
- general reviewer 终审 **scoped GO、must-fix 0、内容洞／DOM 证据内显示洞 0/0**，新步易读 **12/12**、原十二项 **24/24**。首轮唯一问题是 800 单位手机画布让 caption 与 controls 分别落到 1,157／1,356 px；改成 360 单位紧凑双面板后关闭。审计脚本 SHA-256 `bebda055d9e02b47fecd29fad2d843b5cd1c46cfd864f0532cfe9247a60f631d`，报告 SHA-256 `a81c9a2fb1056dd2dbdb178488fcd1c5312cab1a93cf9a2d51e547dd5b049b3c`。
- 本机 `qwen2.5vl:7b` 读取了经 `data-animation-step=6`、`data-animation-phase` 与 `07 / 09` 验明身份的逐相截图。英文桌面正确复述默认申请新段、expandable 接长已有段、U 移入连续空位，并未报告碰撞或出界；中文手机短复述正确，但详细回答仍把 OOM 误说成必然结果，并虚报碰撞和出界，与逐相 DOM 及 scoped reviewer 核对冲突。原始回答存 `.bot/out/ml15-step7-expandable/coldread.json`（SHA-256 `0489d05bd873c9cac767fbac4fbb5a92b0a17600f421318bcd18c237a138b9f5`）。**不把该 VLM 当作儿童或人类视觉验收**；最终人工视觉验收未运行。
- 复审返工已闭合：grown tail 从橙色 U 样式改为与白洞完全相同的 `var(--bg)`／`var(--line)`／`2 2` 虚线，并标为 `segment grows = added free space`／「接长 = 新增空位」；临时 U 色块也改成与 waiting U 相同的 `gen-soft` 填充、橙色描边和 `5 3` 虚线。审计逐相比对 tail 与白洞的 fill／stroke／dash、色块与 waiting U 的全部样式，并要求 drawer 打开时恰好存在一条 tail。手机初始段宽改为 88，新增尾巴仍为 22，360／390／430 px 的面板内净空分别 **8.608／9.408／10.475 CSS px**。general reviewer 最终 **scoped GO、must-fix 0**。
- 厚度说明：transcript **1,957 词**，接近第 1 本约 2,000 词均值；来源为单篇 570 行排查文。覆盖矩阵：FSDP2 连续分配 OOM 与 expandable segments shown（S7），3B／8B 案例结果 omitted（避免误读成模型大小规律）；memory_summary shown（S2）、快照录制 shown（S3）、Active Memory Timeline shown（S4）、漂移诊断 shown（S5）、Allocator State History 与碎片栈／SGLang 升级 shown（S6）、`aggressive_empty_cache` 顺序／减法／门槛／上限 shown（S8）、gc 对照实验 shown（S1）、回收时机与 PR 3136 调用失败 shown（S9）、mem-fraction 建议 shown（S9）、B200 安装轶事 omitted（非机制）。
