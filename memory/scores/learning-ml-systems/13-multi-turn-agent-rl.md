# 第 13 章评分卡 · 协调基线与本轮返工证据

## 2026-12-22 Step 8 reduced-motion 与当前高亮跟进（待协调固定复审）

- **范围**：起点 HEAD＝`a15b896e32`，工作树干净。只修 `.bot/memory/review.md:4862` 的 reduced-motion 未决项和复审发现的同步高亮问题，不改其他章、其他书或 `.bot/memory/`。协调 finding 新增／关闭 **0／0**。
- **修复**：`motion(ms)` 在 reduced-motion 下把所有 Svelte fly／fade 的 duration 和 delay 都设为 0。Step 8 的红框在 phase 0–1 留在接收 padding 的卡 0，phase 2 移到 response mask 卡 1，phase 3 留在 attention mask 卡 2；其他步映射不变。
- **独立复核**：pstack-reviewer 因配置模型不存在未运行。general reviewer 初审 **NO-GO：11/12、23/24，内容洞 0、最终显示洞 1、中间显示洞 1**，指出红框提前离开变化对象且末相没有红色对象。修复后，同一 reviewer 终审 **Step 8 与 Step 7→8 scoped GO：12/12、24/24，三类洞均 0，must-fix 0**。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml13-reduced-motion-audit/report.json` 共 **14 entries、`failures=[]`**。英中两种视口的 phase 0–3 红框依次为卡 `0→0→1→2`，格数为 `[19,0,0]→[24,0,0]→[24,12,0]→[24,12,12]`；初次 reduced、两次实时切换 reduced 后，舞台正时长动画均为 0。`EXPECT_BROKEN=1` 负控得到 **4** 条预期失败并以 1 退出。
- **硬门**：build **155 页**；transcript 双跑同 SHA-256 `4926d8253a895f68fb275bf20333c8d4e308f628fdcb09ada70ed2f26767f09f`，**9 steps、0 flags**；Step 8 readability **0**；英文章节与中文 Step 8 三宽 mobile 均通过；`deep-check 13` **ok（9 steps）**；`zh-check` **all clear**；`git diff --check` 通过。
- **证据边界与剩余**：代表图 `.bot/out/ml13-reduced-motion-audit/s8-zh-390-reduced.png` 已生成。当前模型不能读取 PNG，未目检或声称视觉通过；呈现结论来自实际 DOM、相位和动画探针。真实儿童冷读、真实训练／rollout／VLM／GPU、辅助技术和全站回归未运行。旧八步协调 verdict 不覆盖后来新增的 Step 9，本跟进不记九章整体 GO。

| 步／接缝 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 | 中间显示洞 |
|---|---:|---|---:|---:|---:|---:|
| Step 8 | 12 | S2 有 7 个真实 token，所以右边补 5 个空格；两种 mask 都把这 5 格设为 0。 | 24 | 0 | 0 | 0 |
| Step 7→8 | 12 | 第 7 步把不同长度的响应排好，第 8 步补空位并生成两种 mask。 | 24 | 0 | 0 | 0 |

日期：2026-11-27。

## 2026-11-27 协调基线（历史记录）

固定 `0ad6a13` 的协调结论仍为 **NO-GO**：R1–R5 **80/80**、原十个非视觉项 **158/160**、机制 R6 **16/16**、静态原 #4/#5 **32/32**、原十二项 **190/192**。ML-52／53 已关闭；ML-63 使第 8 步原 #11 扣 1，ML-64 使原 #9 再扣 1，未决内容洞 **2**。本章不记 `complete-under-EVAL`。

下表保留这组协调分，不把本轮作者验证写成协调提分。

| 步 | 易读分 /12 | R1 小学生复述 | 非视觉原项 /20 | 洞数 | 最差的两条 |
|---|---:|---|---:|---:|---|
| 1 | 12 | 第二次模型调用也要看前面的动作和工具观察，只给 prompt 会少 7 个响应 token。 | 20 | 0 | 无未决内容项 |
| 2 | 12 | 9 个动作 token 参与学习，3 个观察 token 留作上下文但不参与学习。 | 20 | 0 | 无未决内容项 |
| 3 | 12 | 先量出空模板的 6 个 token，再从完整 9 个中裁掉它们，只留下 3 个 Δ。 | 20 | 0 | 无未决内容项 |
| 4 | 12 | 新图片一份给下次 rollout，另一份变成训练张量，两张图片都保留。 | 20 | 0 | 无未决内容项 |
| 5 | 12 | 同一个 key 的 2 行和 1 行最后拼成 3 行，只拼一次。 | 20 | 0 | 无未决内容项 |
| 6 | 12 | 轮数用完或环境完成是 COMPLETED，token 耗尽是 TRUNCATED。 | 20 | 0 | 无未决内容项 |
| 7 | 12 | ToolAgentLoop 决定何时找模型和工具，server 只生成动作 token。 | 20 | 0 | 无未决内容项 |
| 8 | 12 | 配置宽度是 12，S2 的 7 个响应 token 补 5 个空格，空格的两种 mask 都是 0。 | 18 | 2 | 中文漏写 token 长度；raw mask 缺 pad ID 前提 |

## ML-63／64 作者复评（2026-11-27，待协调固定复审）

| 步 | 易读分 /12 | R1 小学生复述 | 非视觉原项 /20 | 新内容洞 | 边界 |
|---|---:|---|---:|---:|---|
| 8 | 12 | 两条响应分别有 7 和 12 个 token，右侧 padding 把它们对齐；这个代入例只有 pad ID 为 0 时原始 mask 的 padding 才是 0，但最终 mask 都排除 padding。 | 20 | 0 | 共享 ML-21 与原 #4/#5 未关闭 |

- R1–R5 **10/10**、机制 R6 **2/2**。中文 caption 改为「7 和 12 个 token 的响应」，保留两种 mask 为 0。双语 deep 都声明代入例假设 pad ID 为 0；pad ID 非 0 时原始 padding 格是该 ID，但 attention mask 为 0，所以最终 padding mask 仍为 0。依据 pinned `agent_loop.py:354-365`。
- 独立 `explore` 冷读 **PASS**，两项均 ready for coordinator review，新内容洞 **0**。定向审计覆盖英中桌面、中文 390 px 的直接／前步入口，共 **24 个状态、18/18 个机制转变、4 个 deep 状态**；普通舞台最低 **10.175376647834275 CSS px**，重叠、SVG 出界、页面或抽屉横溢均为 **0**。
- 本步通过 `build`（60 页）、Step 8 `readability`、连续哈希一致的 `transcript`（1,833 词，`b39adf25…e6cb0e`）、`deep-check 13`、`zh-check`、英中全章与中文 Step 8 三宽度 `mobile`、`git diff --check`。桌面 deep 打开后舞台最低 **5.746527777777778 CSS px**，属于既有共享 ML-21；本单元未改共享布局，不声称该呈现项通过。
- 这些是作者复评和独立源码、transcript、DOM 冷读，不改写上方协调基线，不自行关闭 ML-63／64 或记整章 GO。当前模型不能读取 PNG，未把文件生成或 DOM 检查记成视觉通过。

## ML-53 作者复评（2026-11-27，待协调固定复审）

| 步 | 易读分 /12 | R1 小学生复述 | 非视觉原项 /20 | 新内容洞 | 边界 |
|---|---:|---|---:|---:|---|
| 8 | 12 | 配置要求响应占 12 格，S2 只有 7 个真实 token，所以右边补 5 格；两种 mask 都把补上的格子标为 0，本章没有测量生成、工具和训练的等待。 | 20 | 0 | 共享 ML-21 与原 #4/#5 未关闭 |

- R1–R5 **10/10**、机制 R6 **2/2**。桌面、手机和双语 deep 都以 padding 后的 batch 收尾，明确本章不测量模型生成、工具执行和训练的等待；旧的最长等待问题与下一章承诺已删除。第 14–16 章仍为 `ready:false`，末步没有下一章链接。
- 独立 `explore` 冷读对 ML-53 内容为 **PASS**，新内容洞 **0**。定向审计覆盖英中桌面、中文 390 px 的直接／前步入口，共 **24 个状态、18/18 个机制转变、4 个 deep 状态**；普通舞台最低 **10.175376647834275 CSS px**，重叠、SVG 出界、页面或抽屉横溢均为 **0**。
- 本步通过 `build`、全章 `readability`、两次哈希一致的 `transcript`（1,831 词，`bbf34686…042d`）、`deep-check 13`、`zh-check`、英中全章与中文 Step 8 三宽度 `mobile`、`git diff --check`。桌面 deep 打开后舞台最低 **5.746527777777778 CSS px**，属于既有共享 ML-21；本单元未改共享布局，不声称该呈现项通过。
- 这些是作者复评和独立源码、transcript、DOM 冷读，不改写上方协调基线，不自行关闭 ML-53 或记整章 GO。当前模型不能读取 PNG，未把文件生成或 DOM 检查记成视觉通过。

## ML-52 作者复评（2026-11-27，待协调固定复审）

| 步 | 易读分 /12 | R1 小学生复述 | 非视觉原项 /20 | 新内容洞 | 边界 |
|---|---:|---|---:|---:|---|
| 5 | 12 | 每轮拼接会把旧行再抄一遍；先存好片段只抄一次，但拼接时输入和输出都在，所以不知道峰值是否下降。 | 20 | 0 | 原 #4/#5 待具备图像能力的复审 |

- R1–R5 **10/10**、机制 R6 **2/2**。三个同刻度面板依次形成每轮拼接的输出、先 buffer 再拼接的输出和两种做法共有的 `2+1+3=6` 行同时存活状态。左卡的下一轮只说明会重抄这 3 行，不画新片段；峰值是否下降明确标为未测量。
- 独立 `explore` 冷读 **PASS**，剩余内容洞 **0**。定向审计覆盖英中桌面、中文 390 px 的直接／前步入口，共 **24 个状态、18/18 个机制转变、4 个 deep 状态**；最低 **10.130859375 CSS px**，重叠、SVG 出界、页面或抽屉横溢均为 **0**。
- 本步通过 `build`、全章 `readability`、两次哈希一致的 `transcript`（1,830 词，`2386763e…4ca3`）、`deep-check 13`、`zh-check`、英中全章与中文 Step 5 三宽度 `mobile`、`git diff --check`。这些是作者复评和独立源码、transcript、DOM 冷读，不改写上方协调基线，不自行关闭 ML-52 或记整章 GO。

## 本轮返工与作者验证

- `796c714` 在第 4 步舞台、ARIA 和双语深入讲解恢复边界：`D0`、`D1` 都排除 `input_ids` 和 `attention_mask`，第 3 步已把 `O` 单独存入 token 记录。依据是 pinned slime 对初始输入和观察输入的两处相同过滤。
- `c8fb266` 让 transcript 采集器等待 URL 指定步的末相位，避免默认等待在 3.4 秒时提前采集，也避免把 Step 1 的末相位编号误用到其他步。其他章节没有这些 data 属性时仍沿用原固定等待。
- 默认重生成两次及 `WAIT=1` 重生成都与 pinned **1808 words** 逐字一致。新增 15 词来自第 4 步两行边界说明。ML 12 默认重生成也无差异，确认非目标章节的采集时序未变。
- 本轮机械检查全过，但协调内容和分数复审仍待进行；不自行把基线改为 **80/80、160/160、192/192**，不记 `complete-under-EVAL`。

## 硬门槛与证据

- `npm run build -- --config .astro/k2.config.mjs`：60 页，通过。本地配置只隔离 Vite cache 并允许符号链接依赖，位于忽略的 `.astro/`。
- `BOOK=ml-sys ONLY=13 npm run transcript -- http://localhost:4385/learning-sglang`：8 步，无 caption、出界、重叠或脚注问题；默认重生成与 pinned 一致。
- `BOOK=ml-sys ONLY=13 npm run readability`：8 步，0 机械问题。
- 英文全章、中文全章及中文第 4 步 `BOOK=ml-sys ONLY=13 [STEP=4] [LANG=zh] npm run mobile -- http://localhost:4385/learning-sglang`：360／390／430 px 均通过。
- `BOOK=ml-sys node scripts/deep-check.mjs 13`、`BASE=http://localhost:4385/learning-sglang BOOK=ml-sys ONLY=13 node scripts/zh-check.mjs`、`git diff --check`：通过。
- 英中第 4 步深入讲解 DOM 均含两处排除字段和第 3 步 token 记录；横向溢出为 0，无 KaTeX 错误或残留 `$$`。
- 第 4 步英文桌面、中文手机及双语深入讲解 PNG 在 `.bot/out/ml13-rework/`。当前模型不能读取 PNG，未把文件生成或 DOM 检查记成视觉通过。

## 边界

- 本章没有直接的 zero-to-sglang 或上游对应章；以 pinned slime、verl 源码和两篇 Awesome 文章为事实标尺。
- 所有 token、图片、tensor 行数、预算和配置值都是构造教学值，不是 benchmark。第 6 步是 slime，第 7–8 步切换到 verl，不混用停止状态。
- 未跑全站回归、真实训练、rollout、工具调用、VLM、GPU benchmark 或质量评测。协调复审和主人最终视觉验收仍待。
