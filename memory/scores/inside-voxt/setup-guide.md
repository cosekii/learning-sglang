# 第 39 章评分卡 · Setup Guide

## 2026-12-15 协调固定复审 `2556134402f6` · Voxt-188 Step 2

**Voxt-188 关闭，新增 Voxt-211（P2）；Step 2 与 Step 1→2 接缝 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞。** 不扩为其他步或全章 verdict。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 2 | 12 | 蓝色当前框会跟着 Continue／Back 移动；Skip 是跳过这一步，不是已经通过。 | 23 | 0 / 1 |

- 固定序列实测为 **Welcome → Permissions → Models → Permissions → Models**，动作依次为 `open, Continue, Continue, Back, Skip step`；末相 `skipped=1`、`passed=none`。公开 `obGo` 只移动并夹住步号，与台上机制一致，**Voxt-188 的 Current／Back／Skip 子项关闭**。
- **Voxt-211**：英文 430×844 下 Step 2 五相和 Step 1→2 入口的 controls 底边均为 **875.765625 > 844**，越出首屏 **31.765625 CSS px**。Step 1 replay badge 裁切继续归 **Voxt-175**，不重复计洞；后续 `5c3809ae`、`c8b03b69` 未审。
- 固定 build **137 页**；transcript 双跑均 **5 steps、0 flags**，SHA-256 同为 `c7c4a179c17a74be96d26cb55bbf9dfcc4cf0cf7ba2cc2950b99b93245315ece`；目标 readability／deep／zh／英中三宽 mobile 全过。
- 协调审计 **59 entries、40 Step 2 states、16 seam states、3 reduced-motion states**。58 条原始失败分诊为 **40 条过期探针断言＋18 条产品几何行**；除既有 Voxt-175 和本项 Voxt-211 外，Step 2 无文字交叠或越界，最低可见字 **10.760416666666666 CSS px**。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-2020-review/fixed-review.md`、`d/sg188-coordinator-audit/report.json`。

## 2026-12-14 协调固定复审 `d023bdd690dc` · Step 1 与 Step 1→2 接缝

**Voxt-148 关闭，新增 Voxt-175（P2）；Step 1 定点 NO-GO，不扩为 Step 2 整步、Voxt-149 或全章 verdict。** Step 1 易读 **12/12**、原十二项 **23/24**、新增内容洞 **0**、最终显示洞 **1**。Step 1→2 双语接缝已复核，未另记接缝洞。

| 步 | 易读分 /12 | 分数 /24 | 内容洞 / 显示洞 | 结论 |
|---|---:|---:|---:|---|
| 1 | 12 | 23 | 0 / 1 | NO-GO：共享重播标签碰撞且未区分手动回放 |

- 隐私例外已闭合：台上写 `audio: this Mac, unless you pick remote`／「声音：默认留本机，选了远程才外发」，并区分文字地址、本机 History／录音与 Settings → Privacy。caption 和双语 deep 覆盖远程 ASR、配置语言模型两个外发例外及 Ch.4 Step 1、Ch.5 Step 1 回指；公开 `b287191d` 的 `Voxt/onboarding_steps.go:29-39` 支持该口径。
- Voxt-175：`replays／会重播` 与第一张权限卡及循环轨道碰撞；390 px 为 **9.3539／9.35341 CSS px**，430 px 为 **8.40129／8.40095**，中文桌面 **9.97571**。`opens once／只开一次` 指自动弹出，共享控件指手动回放；改为 `manual replay／手动重播` 或等效白话，给标签独立空间且至少 10 CSS px，不改变自动打开一次的行为。
- 固定快照通过 **137 页 build**、五步 transcript／deep／zh、Step 1 readability、英文全章与中文 Step 1 三宽度 mobile、范围 `git diff --check`。transcript 连跑两次 SHA-256 均为 `7524f77b8bff40ae3f400749fb62626fab501d888ae695c74cc13a422361528e`。
- 定制探针 **15 rows、failures=[]**，负控产生预期 **6** 个失败。修正后的可见文本审计 **20 rows、9 个失败行**，全部归属同一个 replay-label 缺陷；普通 mobile 与探针未覆盖该碰撞，不抵消实图和 DOM 几何。
- 已实读 390 px 英中 direct-final、双语 deep drawer 与分别加载语言后的英中 Step 2 图。Step 2 图 SHA-256：英文 `bd7eb11c4413a1bdbc47b50a59c22626e86ad26ae7c1fd985b33c92c5cb9095c`，中文 `09b115952c8f0354318dcf2c4c6a7a87ee10fc0558b6b9ae71c43fc0dcd2f34f`。
- 证据：`state/coord-1214-0351-review/fixed-review.md`、`fixed-audit.json`、`shots/390-en-direct-final.png`、`shots/390-zh-direct-final.png`。不采用作者混合隐藏 ARIA 与可见文本且未读图的满分自评；替代独立冷读因 API key 未授权而未运行。未跑真实儿童冷读、真实 Voxt／模型／GPU、辅助技术、全站回归或主人最终验收。
- 后续 `dd421123`、`22c4071f` 只算 Voxt-149 未审材料，不继承本 verdict，也不提前关闭 Voxt-149。


## 2026-12-15 协调固定复审 `1ad393dc28d8` · Voxt-175／211 跟进

**Step 2 与 Step 1→2 接缝仍 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞。Voxt-175 与 Voxt-211 保持开放，Voxt-188 不 reopen。** 不扩其他步或全章。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 2 | 12 | Current 会跟着操作移动，Skip 是跳过而不是通过；但英文宽手机仍要往下找控制按钮。 | 23 | 0 / 1 |

- Step 1 重播徽标碰撞已修复，但标签仍是 `replays／会重播`，未区分手动回放；**Voxt-175 仅几何子项闭合，finding 开放**。
- 英文 430×844 Step 2 controls 底边仍为 **875.765625 > 844**，越出首屏 **31.765625 CSS px**，显示洞继续归 **Voxt-211**。
- setup 审计 **152 entries、`failures=[]`**，最低 **10.760416666666666 CSS px**；该探针未将 controls-bottom>844 列为失败，不抵消实测几何。固定 build **137 页**，transcript 双跑同 SHA，目标硬门全过。
- 后续 `c071696b`、`e895a6f2`、`fc972789` 不继承本 verdict。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-2100-review/fixed-review.md`。

## 2026-12-17 作者修旧（待协调固定复审，仍未完成）· Voxt-211 Step 2 手机首屏预算与冷读修订

**Voxt-211 修复范围：** 压缩 Step 2（七步地图）手机纵向布局，让英文 430×844 的舞台、caption 和 controls 按阅读顺序进入 844 首屏；不放宽 Current／Back／Skip 机制。手机 viewBox H 300→268；七步骤条仍 7 行一列（rect 高 18→17、行距 22→19、起点 y=34→26），进度线 y=190→163，三按钮 y=196→169，状态行 y=240→209，两行 tries 说明 y=227／244，LoopProgress y=284→258。另按独立冷读补 Step 2 白话：caption 定义 `try`（`a try is a real session that saves nothing`／「试用是一次真会话，什么都不保存」）；桌面地图下第 4 行写 `4–6 are real tries: each passes only when its session ends with a result (✓).`，第 5 行写 `7 More: rules for each app (what Voxt does in a named app), the dictionary and shortcuts.`；手机加两行 `4–6 are tries: pass with a result ✓` 与 `7: rules for each app, dictionary, shortcuts`；状态行 `not passed yet`／「还没通过」改 `no check yet`／「还没有勾」（不再把 Models 当成要「通过」的试用步）；ARIA 与双语 deep 同步。桌面版机制、其他步与字体未改。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 日期 |
|---|---:|---|---:|---:|---|
| 2 | 冷读 sequential（前章 ready＋本章）文本／DOM **12/12**：R1 2、R2 2、R3 2、R4 2、R5 2、R6 2（仅文本／DOM；视觉未评） | 七步从 Welcome 到 More 排成一列，蓝框跟着 Continue／Back 移动，Skip 跳过不算通过，4–6 是带结果结束才算通过的试用；手机一屏能看到舞台、说明和按钮。 | 冷读已评 11 项 **19/22**（#1 2、#2 2、#3 2、#5 1（来源／DOM：蓝同时用于当前步与刚按的按钮）、#6 1（pass 状态只写在字里）、#7 2、#8 2、#9 1、#10 2、#11 2、#12 2）；#4 需图未评（若 #4=1 → 20/24，若 2 → 21/24） | 内容洞 **1**（跳过一步后是否仍需这一步／能否返回）；最终显示洞 DOM 0、视觉未判 | 2026-12-17 |

- **Step 2 证据：** 手机英文 430×844 的 controls 底边由 **875.765625 → 833.86**（caption top 635.69、bottom 757.48 ≤844）；zh 430 为 792.41；en 360 792.41、en 390 798.13，zh 360／390 792.41。舞台 `data-animation-step=1`、H=268（手机）／470（桌面），五相 `current` 依次 0→1→2→1→2，`action` open→Continue→Continue→Back→Skip step，末相 `skipped=1`、`passed=none`，chip 1 删除线只在 phase 4；进度蓝线长度逐相为轨道 (cur+1)/7；当前 chip 描边 accent、宽 2，激活按钮填 accent。手机省略副标题与桌面脚注，桌面保留。
- **定向审计（`.bot/out/voxt211-audit.mjs` → `.bot/out/voxt211-audit/report.json`）：** **16 entries、64 states、5287 checks、0 failures、6/6 负控全部检出、8 deep drawer、32 张 PNG**。矩阵：en／zh × 桌面 1440×900 与手机 360／390／430 的 direct 全 5 相（8 入口），en／zh 桌面与 zh 390、en 430 的 previous（Step 1 → ArrowRight）全 5 相（4 入口），en／zh 桌面与 zh 430、en 430 的 reduced-motion 终相（4 入口）。几何：无文字重叠、无文字出 SVG／屏幕左右边界、无文字出卡片、页面无横溢、caption 未裁；桌面最小可见字 **10.985 CSS px**（en）／11.496（zh），手机最小 **10.76 CSS px**（360），手机 controls 底边最大 **833.86 ≤ 844**。负控 6 个全部检出：当前框序号错、phase 4 之前出现 skipped、改坏一个 chip 标签、把 tries 行移到状态行上造成重叠、手机把 viewBox 改回 H=300 让 controls 超出 844、手机上把文字推到 SVG 右外。deep drawer 矩阵为 **en／zh × 桌面＋手机 360／390／430 共 8 组**（6 个手机组合齐全）：每组 aria-expanded=true、对话框 `:modal`、初始焦点入面板、向背景 `.seg` 调 focus 不离开面板（背景 inert）、Shift+Tab／Tab 在面板首尾内循环（3 个可聚焦项）、关闭后焦点回 `button.deep`；打开时 panel 在视口内、document／`.deep-body` 横溢 0、KaTeX 0 横溢、舞台最小可见字 ≥10 CSS px（桌面 en 10.985／zh 11.000，手机 10.760–11.000）、caption 未裁。
- **EVAL §3 独立冷读（general 子代理，scope `sequential: all previous ready chapters + current transcript`；无图像，只读 transcript＋前章 transcript＋Step 2 的 ARIA／阶段数据）：** 第一轮（修订前）判 4 个内容洞（`try／real tries`、`passed／check`、`per-app rules`、`More／adds` 含义）、R2 0／R3 0、易读 6/10、已评 18/22。按此修订文字（定义 try 与通过／勾、把 `per-app rules` 改成带白话的 `rules for each app`、状态行改 `no check yet`）后再读：**文本／DOM 易读 12/12**（R1–R6 各 2），已评 11 项 **19/22**（#4 需截图），**仍余 1 个内容洞**：phase 4 把 Permissions 划掉标 `(skipped)` 并前进到 Models，但没说明被跳过的那步以后是否仍需要、Back 能否回到被跳过的步。冷读备注（非洞）：`blue ring／ring` 实际画的是圆角框加小三角（中文写「蓝框」）；每相按下按钮也同时变蓝，视觉上需看是否算「一次只变一样」。
- **图像复审不可得：** 本轮两次尝试图像复审：`general` 子代理 Read `.bot/out/voxt211-audit/en-430-direct-p4.png` 返回 `ERROR: Cannot read image (this model does not support image input)`；`pstack-reviewer` 子代理因模型 `qweneval/qwen-latest-series-invite-1102#high` 不存在未运行。因此 32 张 PNG 未目检，视觉 R6、#4、#5 的渲染外观仍未评，**Voxt-211 保持未完成，不前进 Voxt-197**。
- **硬门（dev 4377，`BOOK=voxt ONLY=39`）：** `npm run build` **139 页**；transcript 5 steps 0 flag，重跑两次 SHA-256 同为 `ba717d2e42476b6df0411459035af52d6c8445ac3691a63e81f5a2b56e66ef4f`；`readability` 5 步 0 mechanical；`deep-check 39` ok（5 steps）；`zh-check` all clear；`ONLY=39 STEP=2` 英中三宽与整章 `ONLY=39` 英中三宽 mobile 均 no layout breaks；`voxt-coverage` 通过（6 shown／92 named only／48 omitted）；`git diff --check` 干净；dev 4377 已停，本轮自启浏览器已关。
- **边界与待办：** 文本／DOM 冷读已 12/12，但仍有 1 个内容洞（跳过一步的后果与能否返回）未在 Step 2／前步解答；图像复审不可得使视觉 R6／#4／#5 与截图目检无来源，因此 **本单元未完成**，不宣称通过 EVAL。同章 Voxt-175（Step 1 replay 标签文案）仍独立开放；下一步需有图像能力的复审与决定是否补跳过一步的后果，Voxt-223 Steps 1／3 与 Voxt-239 批次留在 review 未审队列，不重做。
