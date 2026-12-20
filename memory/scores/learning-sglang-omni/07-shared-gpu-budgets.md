# 第 7 章评分卡 · A shared GPU budget

## 2026-12-20 10:30 协调固定复审：Omni-207 Step 7 与 Ch.8 接缝

- **固定范围**：k1 `eb871fe08d7c13d164206817588ac3d874354808`，只审 Step 7、Ch.7→Ch.8 Step 1 接缝及 Ch.8 Step 8 跟进接缝，不扩其他步、后续提交或全章。
- **协调 verdict**：指定范围各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，关闭 Omni-207。新增／关闭 finding **0／1**。
- **独立检查**：固定 build **145 页**，目标 readability、deep-check、zh-check、英中 360／390／430 px mobile 全过。Ch.7 transcript 双跑同 SHA-256 `2e4f88d91512fa9f9713e1502508395fdcf0e8c72bf8bdf7a0a7729737a9a110`。
- **定向审计**：**92 entries、83 stage states（含 3 reduced）＋8 deep states＋1 章间接缝、failures=[]**，M1/S0/F0/X0，最低可见字 **10.005787 CSS px**。英中 direct／previous、各相、reduced-motion 和 deep 代表图已目检。
- **归因边界**：两种摆卡分别由两次首音 p90 求得 **2.680／1.439 s**，差值 **1.241 s** 不能定位内部等待。主评审冷读通过；独立 pstack-reviewer 因 API key 未授权未运行。真实儿童冷读、真实逐次 A/B、真实模型／GPU、辅助技术和全站回归未运行。

日期：2026-11-25。评分办法：`EVAL.md` 易读性 R1–R6 与原 12 项，每项 0 / 1 / 2。
材料：本轮 Step 5 的逐相 DOM、120 张 PNG、transcript、双语深入讲解和独立冷读；当前模型不能读取 PNG，未声称视觉通过。Steps 1–4 的上一提交材料见下方记录。冷读者只读 Omni 前六章和本章前面的步。历史材料为 2026-11-25 的中英桌面与手机截图，见下方历史记录。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 冷读者洞数 | 最差的两条 | 日期 |
|---|---:|---|---:|---:|---|---|
| 1 | 12（R6 为 DOM 证据） | 80 个格子里权重用 60 个，KV 用剩下的 20 个，所以分别占 75% 和 25%。 | 非视觉 20/20；原 #4/#5 待审 | 0 | 原 #4/#5 待视觉复审 | 2026-11-27 |
| 2 | 12（R6 为 DOM 证据） | 50% 的 80 GiB 是 40 GiB，加 20 GiB 能装下；改成 90% 后总共 92 GiB，超出 12 GiB。 | 非视觉 20/20；原 #4/#5 待审 | 0 | 原 #4/#5 待视觉复审 | 2026-11-27 |
| 3 | 12（R6 为 DOM 证据） | 三种情况各有一份 2 GiB KV 预算；没人领或第二次领都报错，只领一次才能启动。 | 非视觉 20/20；原 #4/#5 待审 | 0 | 原 #4/#5 待视觉复审 | 2026-11-27 |
| 4 | 12（R6 为 DOM 证据） | 两个副本共用一份已保存的模型权重，但各有一个 30000 token 上限的 KV 池。 | 非视觉 20/20；原 #4/#5 待审 | 0 | 原 #4/#5 待视觉复审 | 2026-11-27 |
| 5 | 12（R6 为 DOM 证据） | 两个程序带着各自的名牌加入同卡共享服务，pipeline 的钥匙用于检查和清理；TP 和跨卡程序被排除，KV 申报不变。 | 非视觉 20/20；原 #4/#5 待审 | 0 | 原 #4/#5 待视觉复审 | 2026-11-27 |
| 6 | 12 | 请求 A 依次唤醒三件组件，每次只醒一件；结果交付后 B 才能开始。 | 24 | 0 | — | 2026-11-25 |
| 7 | 12（R6 为 DOM 证据） | 四层回顾不动，两个首音长条依次从零长到 2.7 和 1.4 秒，用它们问换卡是否更快。 | 非视觉 20/20；原 #4/#5 待审 | 0 | 原 #4/#5 待视觉复审 | 2026-11-29 |

**本轮不重算整章平均分或完成结论。** Step 5 的 Omni-11 作者修复完成，待协调固定复审，不自行销项；Steps 1–4 保持上一提交，Step 6 未改，其历史分数保留但不构成整章 GO。Step 5 的 R1–R5 为 **10/10**、机制 R6 为 **2/2（DOM）**、原十个非视觉项为 **20/20**、新内容洞 **0**；原 #4/#5 因当前模型不能读取 PNG 而留待视觉复审。

## 2026-11-29 · Omni-70 Step 7 复评

- 四层 recap 压成始终可见的静态紧凑行，不再用逐行渐亮充当机制。平均 p90 首音长条在同一 0–3 秒尺上逐相形成：同卡先到 2.7 秒，独占再到 1.4 秒，末相得到 `2.68 − 1.44 ≈ 1.2 秒`。caption 用这两个可见对象问换卡是否更快，实际第 8 章第 1 步以同一组测量回答。双语 MDX 和 deep 同步；四次原始运行与未取整公式标为图外推导。
- 独立 `explore` 首轮 **FAIL**：原始运行误列在「图上数字」，舞台也没有说明显示的是均值。补 `MEAN p90`／「平均 p90」并把原始输入移到 `Derived · not drawn`／「图外推导」后，终审 **PASS**、剩余洞 0。R1–R5 **10/10**、机制 R6 **2/2（DOM）**、原十个非视觉项 **20/20**、新内容洞 **0**；原 #4/#5 待视觉复审。
- build（73 页）、七步 readability、deep-check、zh-check、英中三宽度 mobile、中文 Step 7 字号门和 `git diff --check` 全过。英文手机 PR 脚注首轮出界 15／17／19 px，缩短后复跑通过。transcript 连续两次一致，**2,259 词**，SHA-256 `5d09af92a11e9f93ef0bea7938a9535de22df6a87e6ac5439453013c41d66a80`。
- `.bot/out/omni70-measure-audit/report.json` 覆盖 **6 组合、24 相位、0 failures**。桌面同卡宽度 0→536、独占 0→0→287.8；中文手机为 0→210.8、0→0→113.2，符合 `seconds ÷ 3 × trackWidth`。桌面／中文 390 px 最低 **14.806／11.76 CSS px**，重叠、出界、页面与 deep 横溢均为 0；实际下一章 caption 通过。当前模型不支持图像输入，未声称视觉通过。Omni-70 待协调固定复审，不自行核销。

## 2026-11-27 · Omni-11 Step 5 复评

- 七相依次形成读取放置与 TP 设置、排除 TP、解析物理 ID 并拒绝跨卡进程、两个进程组成 GPU 组、pipeline 取得一份租约、两个进程带唯一名牌加入、两枚名牌分别对到 process 0／1。末相另有 process 0 的 `2 GiB 租约前 → 2 GiB 验证后`，不把静态结论当动画。
- 舞台只用 MPS 租约这一个新概念，物理卡叫 `GPU-A`，代码 token 改叫名牌；lease 白话为 pipeline 做 MPS 检查和清理的钥匙，不表示独占 GPU 或额外显存。蓝色只表示此 pipeline 的 MPS 对象，橙色只表示排除，虚线只表示尚未出现。auto／on 比较、代码 UUID／token 映射和 rollback 等实现细节在双语 deep 标为图外。
- 独立 `general` 冷读首轮 **FAIL**，指出跨卡拒绝未在手机上演、验证只有结果、不变显存缺数值、术语过多和蓝色双义。修复后第二轮内容通过但 R2 为 1；再把 UUID／token／auto 移出舞台或改成白话后，终审 **PASS**：R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、内容洞 **0**。
- 定向矩阵覆盖英中桌面和英中 360／390／430 px 的 direct／前步入口，共 **16 组合、112 状态、96/96 个机制转变、112 张相位图＋8 张 deep 图**。普通舞台最低 **10.760 CSS px**，重叠、SVG 出界、页面横溢和 failures 均为 0；八个双语 deep 均展开且无横溢或 KaTeX 错误。drawer 打开后的缩舞台最低英文 **6.857**、中文 **8.006 CSS px**，仍归共享 ML-21／22，本单元未改共享组件。
- `build`（60 页）、Step 5 `readability`、`deep-check 07`、`zh-check`、英中全章三宽度 `mobile`、中文 Step 5 字号门和 `git diff --check` 均通过。transcript 连续两次 SHA-256 均为 `0d64720001f55bcfbe663d6332eff6e5ef31a836241b5a53377031219b22155b`，**1,817 词**。证据：`.bot/out/omni11-step5-audit/`；详细边界见 `.bot/out/report.md`。

## 2026-11-27 · Omni-11 Step 4 复评

- 左侧保留两份 W、两个 KV 的同布局对照，右侧用六相形成 token 上限及大小比较、leader 加载 W、CUDA IPC handle、follower alias、两个独立 KV 池、最终计数与算式。KV 池和结果算式分相出现，不用静态结果卡冒充机制动画。
- 图上用白话解释 W 和 CUDA IPC handle，明确 MOSS 示例的 `max_total_tokens=30000` 与第 3 步 `kv_cache_bytes` 互斥，并给出 `30 × 1000-token prompt` 的仅大小比较。权重／IPC、私有 KV 和虚线槽都有相邻色块或图例。双语 deep 把规划规则、逐 tensor 附着和 dummy 权重操作全部标为图外实现细节。
- 独立 `general` 冷读首轮 **FAIL**：字节预算到 token 上限缺桥、CUDA IPC／checkpoint 未解释、30000 缺图上出处、末相同时揭示多个结果、部分图外实现未标记。修复后复审 **PASS**，R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、内容洞 **0**。
- 定向矩阵覆盖英中桌面和英中 360／390／430 px 的 direct／前步入口，共 **16 组合、96 状态、80/80 个机制转变、96 张相位图＋8 张 deep 图**。普通舞台最低 **10.760 CSS px**，重叠、SVG 出界、页面横溢和 failures 均为 0；八个双语 deep 均展开且无横溢或 KaTeX 错误。drawer 打开后的缩舞台最低 **6.857 CSS px** 仍归共享 ML-21／22，本单元未改共享组件。
- `build`（60 页）、Step 4 `readability`、`deep-check 07`、`zh-check`、英中全章三宽度 `mobile`、中文 Step 4 字号门和 `git diff --check` 均通过。transcript 连续两次 SHA-256 均为 `e904b7547cd22dc47b594c75afedd6575b6afee101b622491cd43f4033e2c730`，**1,693 词**。证据：`.bot/out/omni11-step4-audit/`；详细边界见 `.bot/out/report.md`。

## 2026-11-27 · Omni-11 Step 3 复评

- 三幅独立面板各持有一份 2 GiB 申报，以四相形成 `consumed=false`、第一次领取、空情况清理检查与第二次领取、零／一／二次领取结果。两个-engine 面板的 `consumed=true` 只记录第一次领取，橙色第二张卡是被拒绝的尝试。
- 独立 `explore` 首轮冷读指出 scope／finally 术语、共享作用域歧义和中文错误回指；修复后复审 **PASS**，R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、内容洞 **0**。英文手机首轮另检出两条文字出界，缩短手机图例和清理句后三宽度复验通过。
- 定向矩阵覆盖英中桌面、中文 360／390／430 px 的 direct／前步入口，共 **10 组合、40 状态、30/30 个机制转变、43 张 PNG**。最低 **10.760 CSS px**，重叠、SVG 出界、页面横溢和 failures 均为 0；三个双语 deep 视图均无横溢或 KaTeX 错误。
- `build`（60 页）、Step 3 `readability`、`deep-check 07`、`zh-check`、英中全章三宽度 `mobile`、中文 Step 3 字号门和 `git diff --check` 均通过。transcript 连续两次 SHA-256 均为 `51b0cca900afa33fb49aa43ea0e4e3700d5b38ee4e9bb5e3d50ea0ffb918cc8b`，**1,605 词**。证据：`.bot/out/omni11-step3-audit/`；详细边界见 `.bot/out/report.md`。

## 2026-11-27 · Omni-11 Step 2 复评

- 两幅同尺面板以四相形成输入和 80 GiB 上限、40／72 GiB 比例字节、加上 20 GiB reserve 后的 60／92 GiB 总量、通过／拒绝结果。中性长条用实线描边，虚线只表示物理上限；结果边框到末相才变色。
- 独立 `explore` 首轮冷读指出中性长条与虚线同义、首相说明漏对象和 transcript 图例陈旧；修复后复审 **PASS**，R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、内容洞 **0**。
- 定向矩阵覆盖英中桌面、中文 360／390／430 px 的 direct／前步入口，共 **10 组合、40 状态、30/30 个机制转变、43 张 PNG**。最低 **10.760 CSS px**，重叠、SVG 出界、页面横溢和 failures 均为 0；三个双语 deep 视图均无横溢或 KaTeX 错误。首轮中文 390 px deep 的长路径和 inline 公式横溢已通过断行修复。
- `build`（60 页）、Step 2 `readability`、`deep-check 07`、`zh-check`、英中全章三宽度 `mobile`、中文 Step 2 字号门和 `git diff --check` 均通过。transcript 连续两次 SHA-256 均为 `e8a07d609d96c5832394293dc069223c28073f6ae9c90bda15cf1679a2959a40`，**1,562 词**。证据：`.bot/out/omni11-step2-audit/`；详细边界见 `.bot/out/report.md`。

## 2026-11-27 · Omni-11 Step 1 复评

- 同一张构造卡依次形成总显存 80 GiB、权重 60 GiB、剩余 KV 预算 `80−60=20 GiB` 和 `60÷80=75%`、`20÷80=25%`。单条长条在原位填充，不使用 before／after 结果卡。
- 独立 `explore` 冷读 **PASS**，无阻塞项。最终逐相矩阵覆盖英中桌面与中文 390 px 的 direct／前章入口，共 **24 状态、18/18 个机制转变、27 张唯一 PNG**；最低 **11.760 CSS px**，重叠、出界和页面横溢均为 0。三个双语 deep 视图均展开且无横溢或 KaTeX 错误。
- `build`、Step 1 `readability`、两次哈希一致的 transcript、`deep-check 07`、`zh-check`、英中全章三宽度 `mobile`、中文 Step 1 字号门和 `git diff --check` 均通过。证据：`.bot/out/omni11-step1-audit/`；详细命令与边界见 `.bot/out/report.md`。

## 2026-11-25 历史冷读与整改记录

- 每步均按中英桌面、390 px 手机图及 transcript 换视角冷读，并遮住 caption 检查主图。第 1 步明确 23.95% 不是实测空闲显存；第 2 步明确 KV 不与自己的 reserve 重复相加；第 3 步区分零领取、一次领取和第二次领取；第 4 步明确 W 只是符号，两个 KV 池仍私有；第 5 步明确租约不是显存，TP 和跨多物理卡进程不合格；第 6 步明确两件休眠不等于节省三分之二字节，所有权留到终态交付。
- 首轮 transcript 检出第 1 步桌面提示框文字重叠，扩大提示框并下移第二行后通过。首轮英文 `mobile` 检出多步手机标签出界，随后只缩短手机文案；中英全章三种宽度及中文逐步字号检查最终均通过。
- 主线程逐张打开最终 24 张桌面／手机图，最终为 **6/6 步中英易读 12/12、原分 24/24、0 内容洞、0 显示洞**。独立冷读 subagent 因 `Invalid or unauthorized API key` 不可用，未声称独立复核。
- 最终检查：`build`、本章 `transcript`、全章 `readability`、`deep-check 07`、`zh-check`、中英全章 `mobile`、中文逐步 `mobile` 及 `git diff --check` 均通过。只运行目标章检查，没有运行或等待全站回归。

## 2026-12-17 · Omni-74 徽标范围（lane k1）

- Steps 2／3 只渐亮容量或生命周期结果，Step 7 只展示固定测量布局，不再显示 `loops／循环`；其余正常机制步保留，七步在 reduced-motion 下都隐藏徽标。底层演示未改。
- general reviewer 给第 7–12 章 **scoped GO**。本组审计 **100 entries**，本章占 **14 entries**，`failures=[]`；build 139 页、transcript、readability、deep-check、zh-check、英中目标 mobile 全过。
- 这是徽标归属修复，不把上述静态结果重新记为机制动画满分；原评分不变。PNG 目检、真实儿童冷读和全站回归未运行。Omni-74 全书范围保持开放。

## 2026-12-20 · Omni-207 Step 7 逐次测量与归因边界（lane k1）

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 | 最终显示洞 | 日期 |
|---|---:|---|---:|---:|---:|---|
| 7（含 Ch.8 Step 1／8 接缝） | 12 | 每种摆法各把两次首音 p90 求平均；独占是 1.439 秒，同卡是 2.680 秒，但差值不能指出哪段等待变了。 | 24 | 0 | 0 | 2026-12-20 |

- Step 7 把四个公开记录放上舞台：`(2.697 + 2.663) ÷ 2 = 2.680 s` 与 `(1.463 + 1.415) ÷ 2 = 1.439 s`，末相再算 `2.680 − 1.439 = 1.241 s`。舞台、双语 deep 和 MDX 都明确每次运行先产生一个 p90，再对同种摆法的两个 p90 求均值，不把两条汇总当成两条请求等待。
- 归因文字统一为「均值及差值不能定位内部等待」，Ch.8 Step 1 不再预设换卡省掉了某段等待，Step 8 说明需要新的逐次 A/B。手机有意把回顾压成四层名称，完整测量记录仍保留；deep 明确这个视口替代。
- general reviewer 首轮 **NO-GO**，指出 Ch.8 归因口径冲突和手机回顾与 deep 不符；逐项修复后，同一 reviewer 终审 **scoped GO：12/12、24/24、0 内容洞、0 最终显示洞**。真实儿童冷读未运行。
- `.bot/out/omni207-step7-audit/report.json` 为 **92 entries：83 stage（含 3 reduced）＋8 deep＋1 章间接缝，`failures=[]`**，M1／S0／F0／X0。覆盖英中桌面与 360／390／430 px、direct／previous、五相、双语抽屉、ARIA、算式与条宽、deep-open 字号及 KaTeX／表格边界。最低可见字 **10.0058 CSS px**，手机 controls 最大底边 **831.609375 < 844 px**。负控 `.bot/out/omni207-step7-negative/report.json` 删除一个原始值后按预期失败。
- 最终 build **145 页**；Ch.7 transcript 连跑同 SHA-256 `2e4f88d91512fa9f9713e1502508395fdcf0e8c72bf8bdf7a0a7729737a9a110`、7 steps、0 flags；readability、deep-check、zh-check、英中目标 mobile 与 `git diff --check` 全过。PNG 无图像输入，未目检；真实 PR 测量、逐次放置 A/B、真实模型／GPU、辅助技术和全站回归未运行。本段不自行关闭 Omni-207，待协调固定复审。
