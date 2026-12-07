# 第 15 章评分卡 · 作者自评（Step 7 新步跟进）

日期：2026-12-07。本章 `15-memory-snapshot-debugging` 新增 Step 7，原 Step 7 顺延为 Step 8。新步把 PR 3136 的独立回收办法与 Step 6 的 PR 3183 根治分开，用同一根 reserved 柱的两次收缩演示重试规则。general 只读 reviewer 首轮 NO-GO（10/12、22/24、5 个内容洞），修复根治／ workaround 身份、`gc.collect`／`empty_cache`／GiB 定义和辅助函数／直接清理接缝后，终审 **scoped GO、must-fix 0**。下表保留既有步作者分，新步分数只覆盖本步与 Step 6→7→8 接缝，**不转成协调 verdict，不自行核销 finding**，不记 `complete-under-EVAL`。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 洞数 | 最差的两条 |
|---|---:|---|---:|---:|---|
| 1 | 12 | 请求都做完了，用的显存还回去了，池子占的却越来越多。 | 24 | 0 | 无未决内容项 |
| 2 | 12 | 一个工具只报总数，一个认识每块 tensor 但只看一个进程；盯错进程就永远找不到。 | 24 | 0 | 无未决内容项 |
| 3 | 12 | 先开录像再跑，每个进程存一个文件，传到网站上看图。 | 24 | 0 | 无未决内容项 |
| 4 | 12 | 时间线最高约 25 GB；放大另一个尖峰，调用栈指出是 FSDP forward。 | 24 | 0 | 既有作者分，不在本轮重评 |
| 5 | 12 | 同一块显存每一步都被顶高一截，底下堆的碎片就是漏的。 | 24 | 0 | 既有作者分，不在本轮重评 |
| 6 | 12 | 每块碎片都记得是谁造的它，一查是把图片变 tensor 的那段代码。 | 24 | 0 | 既有作者分，不在本轮重评 |
| 7 | 12 | 第一次清理释放 1.5 GiB，够 1 GiB 就再试；第二次只释放 0.3 GiB，不到门槛就停。 | 24 | 0 | 首轮 R2／R3 与原 #2／#7 失分，修后全 2 |
| 8 | 12 | 要在 rollout 结束的时候打扫，不是睡觉的时候；放图片的显存不归 KV 预算管，预算调小点。 | 24 | 0 | 既有作者分，不在本轮重评 |

- 新 Step 7 的机制 R6 为 **2/2**，动画 census **M=1、S=0、F=0、X=0**：Attempt 1 的同一记录从 `6.0 / measuring` 变为 `4.5 / 1.5 freed / retry`，Attempt 2 从 `4.5 / measuring` 变为 `4.2 / 0.3 freed / stop`；柱长按同一 0–6.0 GiB 尺收缩。`6.0→4.5→4.2 GiB` 全标为构造值，1 GiB 门槛、三次上限和操作顺序来自 pinned `readme.md:510,523-553`。
- 最终硬门全过：`npm run build -- --config .bot/out/astro-k2.mjs` **105 页**；八步 transcript 连续两次 SHA-256 均为 `762287359813a769a0cfe101e3e2ec615823756e348b07bb562593308213be7a`，**0 flags、1,736 词**；Step 7 readability **0 机械问题**；`deep-check 15` ok（8 节 == 8 步，双语）；`zh-check` all clear；英文章级与中文 Step 7 的 360/390/430 px mobile 均 no layout breaks；`git diff --check` 干净。未跑全站回归。
- 定点审计（`.bot/out/ml15-audit.mjs`）覆盖 Step 7 × {英桌面、中桌面、中 390 px} × {direct、前步入口}，共 **6 舞台入口、36 舞台状态＋8 deep 状态、`failures=[]`**。逐相核对两条记录、决策和柱长比例；英中桌面与中文手机最低分别约 **14.468／13.508／10.760 CSS px**（手机其他宽度最低 10.760）。drawer 的页面／正文横溢、KaTeX 错误、caption 截断和焦点失败均为 0。
- general reviewer 终审 **scoped GO、must-fix 0、内容洞／DOM 证据内显示洞 0/0**，新步易读 **12/12**、原十二项 **24/24**。首轮五洞是根治与 workaround 不分、`gc.collect`、`empty_cache`、GiB 未解释、辅助函数与下一步直接清理混同；均已上图或写入双语 deep。
- 本地 `qwen2.5vl:7b` 读取了经 `data-animation-step=6`、`data-animation-phase` 与 `07 / 08` 验明身份的截图。英文桌面正确复述 6.0→4.5、释放 1.5 与重试，并未报告碰撞、出界或颜色混用；中文手机正确复述第一次，但把第二次部分状态误读为 4.2→4.2，颜色回答也自相矛盾。原始回答存 `.bot/out/ml15-step7-final/coldread.json`，**不把该 VLM 当作儿童或人类视觉验收**；这些误读与逐相 DOM 冲突，不记教程洞。最终人工视觉验收未运行。
- 厚度说明：transcript **1,736 词**，低于第 1 本约 2,000 词均值；来源为单篇 570 行排查文。覆盖矩阵：FSDP2 OOM 背景 named only（第 8 章已讲 FSDP2）、memory_summary shown（S2）、快照录制 shown（S3）、Active Memory Timeline shown（S4）、漂移诊断 shown（S5）、Allocator State History 与碎片栈／SGLang 升级 shown（S6）、`aggressive_empty_cache` 顺序／减法／门槛／上限 shown（S7）、gc 对照实验 shown（S1）、回收时机与 PR 3136 调用失败 shown（S8）、mem-fraction 建议 shown（S8）、B200 安装轶事 omitted（非机制）。
