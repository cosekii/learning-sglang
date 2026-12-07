# 第 15 章评分卡 · 作者自评（Step 4 新步跟进）

日期：2026-12-07。本章 `15-memory-snapshot-debugging` 新增 Step 4，原 Steps 4–6 顺延为 5–7。Step 4 经 general 只读 reviewer 首轮 NO-GO、修后 scoped GO；下表保留既有步作者分，新步分数只覆盖本步与 Step 3→4→5 接缝，**不转成协调 verdict，不自行核销 finding**，不记 `complete-under-EVAL`。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 洞数 | 最差的两条 |
|---|---:|---|---:|---:|---|
| 1 | 12 | 请求都做完了，用的显存还回去了，池子占的却越来越多。 | 24 | 0 | 无未决内容项 |
| 2 | 12 | 一个工具只报总数，一个认识每块 tensor 但只看一个进程；盯错进程就永远找不到。 | 24 | 0 | 无未决内容项 |
| 3 | 12 | 先开录像再跑，每个进程存一个文件，传到网站上看图。 | 24 | 0 | 无未决内容项 |
| 4 | 12 | 时间线最高约 25 GB；放大另一个尖峰，调用栈指出是 FSDP forward。 | 24 | 0 | 首轮 #7／#10 各 1，修后全 2 |
| 5 | 12 | 同一块显存每一步都被顶高一截，底下堆的碎片就是漏的。 | 24 | 0 | 既有作者分，不在本轮重评 |
| 6 | 12 | 每块碎片都记得是谁造的它，一查是把图片变 tensor 的那段代码。 | 24 | 0 | 既有作者分，不在本轮重评 |
| 7 | 12 | 要在 rollout 结束的时候打扫，不是睡觉的时候；放图片的显存不归 KV 预算管，预算调小点。 | 24 | 0 | 既有作者分，不在本轮重评 |

- 新 Step 4 的机制 R6 为 **2/2**，动画 census **M=1、S=0、F=0、X=0**：同一份检查记录先得到全图峰值，再选中另一个尖峰，`work` 从 `?` 变成 `FSDP forward`。既有步机制分不在本轮重评。
- 最终硬门全过：`npm run build -- --config .bot/out/astro-k2.mjs` **105 页**；七步 transcript 连续两次 SHA-256 均为 `eea0f8cb73f9b6e3e8bfa6a615ae41c812acccc52258ca2a8474adfa6aedba89`，**0 flags、1,478 词**；Step 4 readability **0 机械问题**；`deep-check 15` ok（7 节 == 7 步，双语）；`zh-check` all clear；英文章级、中文 Step 4 与中文 Step 5 的 360/390/430 px mobile 均 no layout breaks；`git diff --check` 干净。未跑全站回归。
- 定点审计（`.bot/out/ml15-audit.mjs`）覆盖 Steps **3／4／5／7** × {英桌面、中桌面、中 390 px} × {direct、前步入口}，共 **24 舞台入口、126 舞台状态＋32 deep 状态、`failures=[]`**，最低 **10.76 CSS px**。其中 Step 4 的报告为 `.bot/out/ml15-step4-final/report.json`：**6 入口、30 舞台状态＋8 deep**，逐相峰值／选择／`? → FSDP forward` 均正确；中文 390 px 末相 `04 / 07`、SVG 高 **399.84 px**、caption y **616.48**、控件底边 **814.66 < 844 px**。脚本 SHA-256 `498c7b361ee7f7e20af4c90ca4ecbe6081290104c6b8f082be8b4bbf090adf94`，Step 4 报告 SHA-256 `f6789edea6a64dcc6bd5f4896bc2af459a13aff94af8e6c5cdd983e70e2a94a9`。
- general reviewer 终审 **scoped GO、must-fix 0、内容洞／证据内显示洞 0/0**，新步易读 **12/12**、原十二项 **24/24**。首轮两处问题是中文 Step 3 的「后两步」旧编号和把「分配过程」误写成进程元数据；另把手机 25 GB 来源归属补回，并把 Step 5 手机长脚注缩短。PNG 已生成，但当前模型与 reviewer 均未读图，不声称人类视觉验收；未跑真实训练、模型、GPU、辅助技术、实际儿童冷读或主人最终验收。
- 厚度说明：transcript **1,478 词**，低于第 1 本约 2,000 词均值；来源为单篇 570 行排查文，覆盖矩阵：FSDP2 OOM 背景 named only（第 8 章已讲 FSDP2，expandable segments 留 deep 未上舞台）、memory_summary shown（S2）、快照录制 shown（S3）、Active Memory Timeline shown（S4 的约 25 GB 峰值与一个 forward 尖峰）、漂移诊断 shown（S5）、Allocator State History shown（S6）、碎片栈与 SGLang 升级 shown（S6）、gc 对照实验 shown（S1）、回收时机与 PR 3136 shown（S7）、mem-fraction 建议 shown（S7）、`aggressive_empty_cache` 实现细节 omitted（deep 未展开，与时机教训互斥的代码细节）、B200 安装轶事 omitted（非机制）。
