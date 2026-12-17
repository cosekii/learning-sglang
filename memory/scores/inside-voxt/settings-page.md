# 第 26 章评分卡 · The page behind every switch（所有开关背后的那一页）

## 2026-12-17 作者修复材料 · Voxt-236（Step 5 首现名词用途与具体例子）

**范围：** 只改 Inside Voxt 第 26 章 Step 5：`src/components/voxt/SettingsPage.svelte`、双语 deep、MDX、transcript、评分卡、progress、`.bot/out/voxt236-audit.mjs`／`report.json`、`.bot/out/voxt239-audit.mjs`（同步新文案，仍作 Voxt-239 回归）与本报告；不改其他步、其他章、其他书或 `.bot/memory/`。Voxt-236 待协调固定复审；Voxt-239 已有材料不撤回。

- **首现名词的用途与例子（问题核心）：** Step 5 的三个卡片与虚线框现在先给用途和具体例子，再给结果。
  - **窗口透明度**：`how see-through the window is`／`透明主题窗口有多透`，范围 5–15%；构造输入 `20 → 15`，夹到最近边界。来源 `settings.go:81`、`docs/settings.md:102`。
  - **界面大小**：`how big text and controls are`／`文字和控件多大`，可选 0.9/1/1.1/1.25；构造输入 `0.97 → 1`，取最近档位。来源 `settings.go:82`、`docs/settings.md:103`。
  - **开场**：`the start-up mark animation`／`启动时播放的标志动画`，3000/2000/1000 ms（滑杆从乌龟 3 秒到兔子 1 秒；只在 `appearance.opening` 开且 Reduce motion 关时出现）；构造输入 `1400 → 2000`，仍用默认 2000，不取最近档位。来源 `settings.go:84-87`、`service.go:28-34`、`docs/settings.md:105-106`。
  - **快捷键**：`keys you press`，合法例 `RightOption`，坏例 `Option+Banana` 读不懂（`hotkey.Parse` 按键表无 `Banana`，`hotkey.go:58-96,137-166`）；结果没有可用快捷键（`docs/settings.md:51,77`）。
  - **服务 id**：设好的模型服务的编号，例 `openai`；`features.translate.llm: "openai"` 而 `providers.llm` 没有 `openai` 条目时没有可用模型（`features.go:108-118`、`providers.go:8-24`、`docs/settings.md:51,79-80,284-292`）。
  - 红行汇总 `⌘⌥? → no shortcut · unknown service id → no model`／`⌘⌥? → 没有快捷键 · 服务 id 不认识 → 没有模型`；下面一行保留「直到你在它的页面上改好」。手机版用紧凑标签与三行虚线框写同样的用途／例子（`shortcut = keys pressed; Option+Banana fails`、`service id = set-up service, e.g. openai`、`unknown id → no model · fix on its page`／中文同步）；手机虚线框高 58→68、最后时机行 y278→286，H 仍 316。
- **ARIA 与 deep：** ARIA 补三项用途、短快捷键和 service id 定义与例子；双语 deep Step 5 重写「图上是什么」「代码里」，列出全部用途／例子、手机紧凑文案及来源行号，并注明 `Option+Banana` 与缺少的 `openai` 设置是构造例。MDX 中英第 5 步出处同步并补 hotkey／features／providers／docs 行号。
- **独立文本冷读（general 子代理，sequential，无图像）：** R1–R5 各 2、内容洞 0；来源核对全部行号与 `Option+Banana` 解析行为准确；nit 是「set-up model」比 deep 的「model service」松，已改台上为 `set-up service`／`设好的服务`。R6 未评。
- **定向审计（`.bot/out/voxt236-audit.mjs` → `.bot/out/voxt236-audit/report.json`）：** **16 舞台入口**（en／zh × 桌面 1440／360／390／430 × direct `?step=5`／previous `?step=4`+ArrowRight）、**80 当前相位状态**（逐相读 `data-animation-phase`，phase 0–4 依次断言透明度、大小、开场、虚线框与时机行出现，拒绝晚相文字提前出现），校验 caption、ARIA 定义／例子、旧无定义文案消失、卡片内、重叠 >1px、不出 SVG、页面横溢、手机 controls ≤844、可见 SVG 字 ≥10 CSS px；**8 组 deep drawer**（en／zh × 桌面与三宽手机）断言 `aria-expanded=true`、`[open]`、`:modal`、焦点入面板、面板在视口内、document／`.deep-body`／KaTeX／table 横溢 0、抽屉开时舞台字 ≥10 CSS px、deep 含定义与来源、Escape 关闭且焦点回按钮。结果 **2180 checks、0 failures、88 张 PNG**（80 相位＋8 drawer）。Voxt-239 审计同步新文案后重跑 **15 entries、63 states、3070 checks、0 failures、7/7 负控**。
- **硬门（dev 4377，`BOOK=voxt ONLY=26`）：** `npm run build` **139 页**；transcript 7 steps 0 flag，双跑同 SHA-256 `14de4b3490f5cd222e7a263efc9b81a0ab1a873d52c739e53655aa71737a6b09`；`readability` Step 5 0；`deep-check 26` ok；`zh-check` all clear；英中整章与 Step 5 英中 `mobile` 360／390／430 均 no layout breaks；`voxt-coverage` 通过；`git diff --check` 干净；dev 4377 已停。
- **边界与下一步：** 本模型无图像输入，88 张 PNG 未目检，R6／#4／#5 未评；真实儿童冷读与真实 Voxt 未运行。Voxt-236 待协调固定复审；按 direction 下一单元为 **Voxt-243**。

| 步 | 易读分 R1–R5 | R1 小学生复述 | 原十二项 | 内容洞 / 显示洞 | 日期 |
|---|---:|---|---:|---:|---|
| 5 | 10/10（文本冷读；R6 未评） | 启动时 Voxt 把透明度夹到 5–15、界面大小取最近档、开场长度不在三档就换成默认 2000；坏快捷键或没设好的服务 id 会让功能一直坏到在它的页面改好。 | 未评（#4／#5 无图像，未评） | 0 / 0（DOM＋文本冷读） | 2026-12-17 |


## 2026-12-17 作者修旧（待协调固定复审）· Voxt-239 Step 5

**Voxt-239 修复范围：** Step 5 的开场长度例子由 `1500 → 2000` 改为 `1400 → 2000`（`src/voxt/numbers.ts` 的 `VOXT_SETTINGS_BAD_OPENING_MS` 改为 1400）：1500 是 1000 与 2000 的中点，`1500 → 2000` 分不清「取最近档位」与「否则用默认」；1400 离 1000 更近却仍变成默认 2000，说明开场长度不取最近档位，不在 3000／2000／1000 里的值一律换成默认 2000。桌面与手机卡片右侧白话说改为 `nearer 1000, still default 2000`／`离 1000 更近，仍用默认 2000`；ARIA、双语 deep Step 5（并说明滑杆只有三档、1400 只能来自直接改过的文档，启动时读文档并换成默认值）与 MDX 中英出处、transcript 同步。Step 5 手机版重排为 W=312、H=316 的四张紧凑卡＋虚线框＋底部时机行，标题左对齐、LoopProgress 移到右上，英中三宽 caption 与 controls 进 844 首屏（原手机 H=700、controls 底边 1190–1353 px）。Steps 1–4、6–7 与其他步的桌面版未改。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 日期 |
|---|---:|---|---:|---:|---|
| 5 | 作者自检 R1–R5 按 transcript＋DOM 复核；R6 视觉未评 | 启动时 Voxt 把开场长度放回 3000、2000 或 1000 之一：1400 离 1000 更近，还是换成默认的 2000，不是最近的档位。 | 未评（#4／#5 视觉未跑） | 文本／DOM 0；视觉未判 | 2026-12-17 |

- **Step 5 证据：** 舞台在 phase 2 起显示 `OPENING · 3000 / 2000 / 1000`、`1400 → 2000` 与 `nearer 1000, still default 2000`／`离 1000 更近，仍用默认 2000`；任何相位都不出现 `1500`／`2500`／`else the default`／`否则用默认`。ARIA 说明 1400 不在三档里、离 1000 更近却仍变成默认 2000、不是最近的档位。双语 deep 说明滑杆只有 3000／2000／1000 三档、1400 只能来自直接改过的文档、启动时读文档并换成默认值，并与界面大小的「取最近档位」对比；输入列表写 20、0.97、1400。MDX 中英出处同步为 1400。transcript Step 5 显示 `1400 → 2000` 与新白话行。
- **定向审计（`.bot/out/voxt239-audit.mjs` → `.bot/out/voxt239-audit/report.json`）：** **15 entries、63 states、3029 checks、0 failures、7/7 负控全部检出、3 deep drawer、14 张相位／深读 PNG**。矩阵：英中 × 桌面 1440×900 与手机 360／390／430 的 direct 全 5 相，另 en／zh 桌面、zh 390、en 360 的 previous（Step 4 → ArrowRight）全 5 相，en／zh 桌面与 zh 390 的 reduced-motion 终相；deep drawer 覆盖 en／zh 桌面与 zh 390（打开后 aria-expanded=true、焦点入面板、panel 在视口内、document／`.deep-body` 横溢 0、Escape 关闭且焦点回按钮）。几何：无文字重叠、无文字出 SVG／屏幕左右边界、无文字出卡片、页面无横溢、caption 未裁；桌面最小可见字 **10.613 CSS px**，手机最小 **10.347 CSS px**（360），手机 controls 底边最大 **834.73 ≤ 844**。负控 7 个：把结果改回 `1500 → 2000`、白话改回 `else the default`、把白话改成「取最近档位 1000」、ARIA 改 1500、隐藏结果行、把结果改成 `1400 → 1000`、手机上把白话推到 SVG 外；全部检出。
- **硬门（dev 4377，`BOOK=voxt ONLY=26`）：** `npm run build` **139 页**；transcript 7 steps 0 flag，双跑同 SHA-256 `8be6fd65ee9cbe61d8cdecd966b8df6f40d95252381e1b26fdb3d1190fe19347`；`readability` Step 5 0 mechanical；`deep-check 26` ok（7 steps）；`zh-check` all clear；`ONLY=26 STEP=5 mobile` 与 `ONLY=26 STEP=5 LANG=zh mobile` 三宽均 no layout breaks；`voxt-coverage` 通过；`git diff --check` 干净；dev 4377 已停。全章 `ONLY=26 mobile` 仍报 6 条既有 `svg-shape` 交叉，均在未改的 Step 4（`colour: "red"` 删除线）与 Step 7（`settings:app` 删行删除线）由故意划掉的 `<line>` 触发，Step 5 为 0；本章 Steps 1–4 既有手机纵向超 844 未在本步改动。
- **边界与待办：** 自检分数按 transcript＋DOM＋audit 复核，不是独立冷读；本模型无图像输入，14 张 PNG 未目检，视觉 R6／#4／#5 未跑；真实儿童冷读与真实 Voxt 未运行。Voxt-239 待协调固定复审；同章 Voxt-232～238、240 仍开放，其中 Voxt-236 也针对 Step 5；下一单元按 direction 为 Voxt-211（Voxt-223 Steps 1／3 批次仍留在 review 未审队列，不重做）。
