# 第 15 章评分卡 · 作者自评（新章首轮）

日期：2026-11-28。本章 `15-memory-snapshot-debugging` 为新写章节，尚无协调基线；下表为作者自评，**GO 与否待协调固定复审，不自行核销**，不记 `complete-under-EVAL`。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 洞数 | 最差的两条 |
|---|---:|---|---:|---:|---|
| 1 | 12 | 请求都做完了，用的显存还回去了，池子占的却越来越多。 | 24 | 0 | 无未决内容项 |
| 2 | 12 | 一个工具只报总数，一个认识每块 tensor 但只看一个进程；盯错进程就永远找不到。 | 24 | 0 | 无未决内容项 |
| 3 | 12 | 先开录像再跑，每个进程存一个文件，传到网站上看图。 | 24 | 0 | 无未决内容项 |
| 4 | 12 | 同一块显存每一步都被顶高一截，底下堆的碎片就是漏的。 | 24 | 0 | 无未决内容项 |
| 5 | 12 | 每块碎片都记得是谁造的它，一查是把图片变 tensor 的那段代码。 | 24 | 0 | 无未决内容项 |
| 6 | 12 | 要在 rollout 结束的时候打扫，不是睡觉的时候；放图片的显存不归 KV 预算管，预算调小点。 | 24 | 0 | 无未决内容项 |

- 机制 R6 自评 **2/2 ×6**：每步相位逐步画出本步机制对象（曲线分段与两种结局、进程与两种视野圈、录像流水线四卡、三张快照里块的漂移、碎片栈逐层、对错时机与预算旋钮），`{#if phase}` 条件渲染、累加不回退、循环可重看。
- 目标硬门全过：`npm run build`（70 页，本章 +1）、`BOOK=ml-sys ONLY=15` transcript 静默（重生成随提交入库，1,217 词）、`readability` 全 6 步 0 机械问题、`deep-check 15` ok（6 节 == 6 步，双语）、`zh-check` all clear、英 + `LANG=zh` 中 360/390/430 mobile 均 no layout breaks、中文 6 步逐步 `STEP=M LANG=zh` 字号门全过、`git diff --check` 干净。
- 入口矩阵（`.bot/out/ml15-audit.mjs`，report.json 与 4 张 PNG 在 `.bot/out/ml15-audit/`）：6 步 × {英桌面、中桌面、中 390 px} × {direct `?step=N`、前步 ArrowRight} 共 **33 状态、failures=[]**；每组合采相位 0 与末相两个机制状态，可见文字逐相累加（如 s1 英桌面 4→18、s4 中桌面 4→26），direct／前步入口末相逐字一致，最低 **11.76 CSS px**，重叠与 SVG 出界为 0。当前模型不能读 PNG，视觉验收与原 #4/#5 待协调；未跑全站回归、真实训练或 GPU。本轮类型：**新书**。
- 冷读洞 0：冷读后补过五处——`verl` 舞台名改为「一套真实 RL 配置」（deep 首现处补框架释义）、舞台 👁 emoji 换成画出的眼睛、训练 step 与教程 step 在 Step 4 标题和 caption 分清、`pickle` 补白话释义、`allocator swapped` 改为「显存池已换」并在双语 deep 解释。
- 厚度说明：transcript 1,217 词，与 ML 03（1,342）、ML 14（1,337）同级，低于第 1 本约 2,000 词均值；来源为单篇 570 行排查文，覆盖矩阵：FSDP2 OOM 背景 named only（第 8 章已讲 FSDP2，expandable segments 留 deep 未上舞台）、memory_summary shown（S2）、快照录制 shown（S3）、Active Memory Timeline named only（S4 用其三张 step 末快照，25 GB 峰值与 forward spike 未展开）、漂移诊断 shown（S4）、Allocator State History shown（S5）、碎片栈与 SGLang 升级 shown（S5）、gc 对照实验 shown（S1）、回收时机与 PR 3136 shown（S6）、mem-fraction 建议 shown（S6）、`aggressive_empty_cache` 实现细节 omitted（deep 未展开，与时机教训互斥的代码细节）、B200 安装轶事 omitted（非机制）。
