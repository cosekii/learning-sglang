# 第 8 章评分卡 · Your small dictionary（你的小词典）

## 2026-12-17 复审跟进二 · Voxt-197 审计刷新与 VLM 非人工证据（仍阻塞）

**范围：** 本次只刷新 Voxt-197 审计报告／脚本并记录非人工 VLM 证据；Voxt-197 的教程内容自 `a4fd6536fe` 后未改，**仍阻塞、未关闭**。复审报告已随本轮 Voxt-236 的真实教程改动一起提交，不作 audit-only 提交。

- **审计过期修复：** 在 `.bot/out/voxt197-interface-audit.mjs` 的 8 组 deep 断言中加入手机别名警告句：英文 deep 打开与关闭文本都须含 `sending it would favour the wrong spelling`，中文须含 `发过去等于让它偏向错误的拼法`；按最终树重跑并重生成 `.bot/out/voxt197-interface-audit/report.json` 与 56 张 PNG：**16 舞台入口、48 当前相位状态、8 deep、1496 checks、0 failures**，8 组 deep 的 `opened.text` 与 `closed.text` 均含该句，无陈旧条目。
- **真实 Voxt 界面证据仍缺（复审 1）：** 没有到可用的许可隔离 Voxt 环境（机器上无 `voxt`／`voxtnew` 可执行），未运行真实开关点击或 Add term 流程；`.bot/memory/review.md:76` 的条件仍未满足，Voxt-197 保持开放并按 EVAL §61 转入 Voxt-236，不再重复 source-only Voxt-197 轮。
- **qwen2.5vl:7b 非人工 VLM 证据：** `.bot/out/voxt197-vlm.mjs` 经本机 ollama `qwen2.5vl:7b` 审阅 6 组代表截图，原始输出在 `.bot/out/voxt197-vlm.json`（明确标记 `nonHumanVlm: true`，不是人工视觉批准）。画面：en-desktop p0→p1、p1→p2，zh-390 previous p1→p2，en-430 p0→p2，en-desktop deep，zh-390 deep。VLM 一致看见语音模型卡从等提示变为两条提示、再变为 1 槽位并删末尾；R6 给 1–2 分（en-desktop 两对 1，zh-390 2，en-430 1，drawer 1–2），#4 对动画对帧说没有 caption 看不出要点、对抽屉说能看出，#5 称焦点框红色/蓝色并说蓝色有多种含义。
- **VLM 声明对 DOM／裁图核对：** 与 `report.json` 对照——VLM 说“MOSS-Transcribe 加入／移出提示”方向对，但 en-430 说从 enabled terms 删除不准确（源卡两项三相恒定，是语音模型卡里从槽位删掉）；“drawer 覆盖主内容”是模态抽屉的正常覆盖，不是文字重叠；zh-390 deep 声称蓝框文字裁切／重叠，但 DOM 审计的 document／`.deep-body`／KaTeX／table 横溢均为 0、panel 在视口内且焦点入面板，该声明无几何支持，记为 VLM 误报。VLM 颜色描述多处与台上 `accent` 高亮不一致，不能作为 #5 结论。
- **冷读记录：** 前轮 general sequential 文本冷读（Step 3）R1–R5 各 2、内容洞 0，仍适用。**R6／#4／#5 仍无人工或合格图像复审，未记满分；Voxt-197 保持阻塞。**


## 2026-12-17 复审跟进 · Voxt-197 Step 3 手机同步、中文术语、上限归属与审计矩阵（仍阻塞）

**范围：** 继续只改 Step 3（舞台、ARIA、双语 deep、MDX、transcript、审计与本记录）；未改其他步、其他章、其他书或 `.bot/memory/`。**Voxt-197 明确保持阻塞、未关闭，不前进 Voxt-236。**

- **阻塞条件未解除：** `.bot/memory/review.md:76` 要的是真实 offline-switch 与 dictionary-add 界面证据；本轮仍只有 pinned 公开源码引用和教程页 DOM／截图，真实 Voxt 未运行，没有真实开关点击或 Add term 流程日志。来源补强不满足该条件。
- **手机补全界面证据（问题 2）：** 手机词条卡现在保留 `enabled terms · Use this term ✓`，一行写 `1 · Priya · 2 · MOSS-Transcribe`，再写 `Settings: Use the dictionary + Speech hints` 与 `Dictionary page: Add term → Use this term ✓`；手机 phase 1 写 `2 hints · newest first · no aliases`；手机底部两条脚注分别写 `Voxt limits: Aliyun 500 terms · Doubao duplex 100 tokens` 与 `dict.Hints · asr.go: words to favour`，Step 3 手机 LoopProgress 移到右上 y=8 给脚注让位。手机省掉单独计数行、桌面右侧最近改过／第二词条细节与桌面完整 why 句子；双语 deep 手机段逐项披露保留与省略，并说明绿色别名警告缩短成 `sending it would favour the wrong spelling`／「发过去等于让它偏向错误的拼法」。
- **中文术语一致（问题 3）：** captionZh 与 zh deep Step 3 的 `识别器` 改为 `语音模型`；audit 期望同步为 `提示是让语音模型偏向的词。启用的词条按最近改的排前面；槽位不够就从末尾删。`，不再把旧 caption 当「未变」放过。其他步（Steps 2／4／5／11）zh deep 还有 `识别器`，不在 Step 3 范围，留待其他单元。
- **Aliyun 上限归属（问题 4）：** pinned `Voxt/internal/asr/aliyun/inference.go:33-38` 写 `maxVocabulary = 500`，注释说服务本身按模型接受 500 到 2000 个；`doubao/payload.go:51-56` 写 `streamHintTokens = 100`。台上脚注改 `Voxt limits: Aliyun 500 terms, Doubao duplex 100 tokens`／`Voxt 上限：阿里云 500 个词条、豆包 duplex 100 个 token`；双语 deep「为什么提示有帮助」与「边界」、MDX 中英都改为 Voxt 发送上限，并把阿里云服务的 500–2000 单独写出。
- **概率规则一致（问题 5）：** 双语 deep「为什么别名不发」改为「让错误拼法更可能出现；不强迫一定写错」，与台上 `not forced`／「不是强迫」一致，不再说 `pins the error in place`／「把错误钉死」。
- **审计重写（问题 6）：** `.bot/out/voxt197-interface-audit.mjs` 现在覆盖 **16 个舞台入口**（en／zh × 桌面 1440／360／390／430 × direct `?step=3`／previous `?step=2` 再按 ArrowRight）、**48 个当前相位状态**（逐相读取 `data-animation-phase`，分别断言 phase 0 等待、phase 1 两条提示、phase 2 构造 1 槽位与删末尾，并拒绝晚相文字提前出现），检查源卡与语音卡描边、非语音卡文字三相同恒、手机界面字段与 caps 必在、caption 精确、ARIA 界面名／slot／上限归属且无 `recognizer`／`识别器`、卡片内边界、文字交叉 >1px 为 0、不出 SVG、页面横溢 0、手机 controls ≤844、可见 SVG 字 ≥10 CSS px；另有 **8 组 deep drawer**（en／zh × 桌面与三宽手机）断言 `aria-expanded="true"`、dialog `[open]` 与 `:modal`、焦点入面板、面板在视口内、document／`.deep-body`／KaTeX／table 横溢 0、抽屉开时舞台字 ≥10 CSS px、Escape 关闭且焦点回按钮；共 **1488 checks、0 failures、56 张 PNG**（48 相位＋8 drawer），`report.json` 同步。审计不再把 Add term 限定在桌面。
- **图像复审与 EVAL：** 56 张 PNG 已存 `.bot/out/voxt197-interface-audit/`；general 子代理 Read 两张代表图仍返回 image-input 错误，未获得图像内容。R6／#4／#5 仍未评，音画验收未完成；Voxt-197 仍阻塞。
- **硬门（dev 4377，`BOOK=voxt ONLY=8`）：** `npm run build` **139 页**；transcript 11 steps 0 flag，双跑同 SHA-256 `e31bd160c245a42f9706c678db150bfa737f2f93b80976e06b882e80c16d7e3c`；`readability` Step 3 0；`deep-check 8` ok；`zh-check` all clear；英中整章与 Step 3 英中 `mobile` 360／390／430 均 no layout breaks；`voxt-coverage` 通过；`git diff --check` 干净；dev 4377 已停。
- **下一步：** 不进入 Voxt-236；等真实 Voxt 界面证据与图像复审后再审 Voxt-197。


## 2026-12-17 作者修复材料 · Voxt-197 接口证据补强（Step 3 开关、Add term 与术语口径）

**范围：** 只改 Step 3 的舞台、ARIA、双语 deep、MDX 出处、transcript 与本记录；不改 caption、其他步、其他章或 `.bot/memory/`。Voxt-197 保持开放，待协调固定复审。

- **背景：** 协调固定 `8bb7ce8e` 判 Steps 1–3 已展示机制 scoped GO，但 **Voxt-196／197 保持开放，等待真实 offline-switch 与 dictionary-add 接口证据**。本轮从 pinned 公开源码 `sglang-omni@3a31bd72` 补上 Step 3 的界面证据，并说明这是源码级证据、未运行真实 Voxt app。
- **舞台（英中同步）：** 左卡标题改 `enabled terms · Use this term ✓`／`启用的词条 · 勾了「使用这个词条」`；桌面新增 `Settings: Use the dictionary + Speech hints`／`设置：使用词典 + 识别热词` 与 `Dictionary page: Add term → Use this term ✓`／`词典页：添加词条 → 勾「使用这个词条」`；手机计数行改 `2 terms → 2 hints · Settings: Speech hints on`／`2 个词条 → 2 条提示 · 设置：识别热词开`。phase 2 的构造服务写 `service with 1 slot = 1 hint spot (constructed)`／`只有 1 个槽位的服务 = 只放 1 条提示（构造例）`，定义 slot；字幕、why 两行与绿框把 `recognizer`／`识别器` 改为 `speech model`／`语音模型`。脚注上限写单位：`Aliyun 500 terms (hot words), Doubao duplex 100 tokens`／`阿里云 500 个热词（按词条算）、豆包 duplex 100 个 token`。ARIA 同步界面名与 slot 定义。caption 未改。
- **双语 deep 与 MDX：** Step 3 新增「界面：词典开关、Speech hints 与 Add term」小节：`Dictionary settings` 对话框 `Use the dictionary`（`Voxt/dictionary_settings.go:20-25`）与 `Speech hints`（帮助文字 “Terms go to the speech model as words to expect.”，`:27-32`），总开关关时 hints 变灰（`Disabled(off)`，`:29`）；同样的项目也在词典页 ⋯ 菜单（`Voxt/dictionary_page.go:96-108`）；`SpeechHints` 要 `Dictionary.Enabled` 与 `Dictionary.ASRHints` 同时为真（`Voxt/internal/session/run_audio.go:36-40`）。页头 `Add term`（`dictionary_page.go:137-139`）打开 `termDialog`（`:310-355`）：`Term`、`Heard as`、`Note`（“Only for you, never sent.”）、`Use this term` 复选框存 `Enabled`，Save 写下该行；`dict.Hints` 只留启用词条（`dict.go:100-103`）。符号表补 `slot（hint spot）` 行；Boundary 说明两项服务上限分别是按词条数／模型 token 数算并远高于台上 2 个词条，同时写明界面证据为 pinned 源码级而非真实 app 运行。MDX 第 3 步中英出处同步并把 `termDialog` 行号改为 `:310-355`。
- **定向审计（`.bot/out/voxt197-interface-audit.mjs` → `.bot/out/voxt197-interface-audit/report.json`）：** 英中 × 桌面 1440×900、手机 360／390／430 共 **8 entries、108 checks、0 failures**；逐项断言 counter `03 / 11`、step 2、final phase 2、caption 未变、新界面／slot 文案出现、旧文案（`enabled terms (switched on)`／`most recently changed first` 等）消失、卡片内文字不出卡、文字两两交叉 >1px 为 0、手机 controls 底边 ≤844、桌面 deep drawer 打开且含 `dictionary_settings.go:20-25`／`Add term`／`3a31bd72`。
- **独立文本冷读（general 子代理，scope sequential，无图像）：** 首轮内容洞 0，R1–R5 记 2／2／1／2／1，nit 为 slot、recognizer 未在台上解释，界面名未写位置。按 nit 补 slot gloss、改 speech model、在台上标 `Settings:`／`Dictionary page:`、补 caps 单位与比较后复读：R1–R5 各 2，内容洞 0；R6 与 #4／#5 未目检。来源核对确认全部引用行号与标签准确，`termDialog` 行号改为 `:310-355`。
- **硬门（dev 4377，`BOOK=voxt ONLY=8`）：** `npm run build` **139 页**；transcript 11 steps 0 flag，双跑同 SHA-256 `0abf60add2e9db67be7a0b891bf9f6366d0077edfe5b9b5ffbf705ff5ab6014e`；`readability` Step 3 0；`deep-check 8` ok（11 steps）；`zh-check` all clear；英中整章与 Step 3 英中 `mobile` 360／390／430 均 no layout breaks；`voxt-coverage` 通过；`git diff --check` 干净；dev 4377 已停。
- **边界与下一步：** 真实 Voxt app、真实开关点击与真实 Add term 流程未运行；界面证据是 pinned 公开源码级，不是真机截图。PNG 未目检，R6／#4／#5 待视觉复审；真实儿童冷读未跑。Voxt-197 待协调固定复审；按 direction 下一单元为 **Voxt-236**。


## 2026-12-17 协调固定复审 · Voxt-196／197／200

**固定提交 `8bb7ce8eb24a5a6d43ac59b24f879c9e11f1bfc8`；只审 Voxt-196 Steps 1–2、Voxt-197 Step 3、Voxt-200 Steps 1／2／6–9 及相邻接缝，不扩 Steps 4／5／10／11、后续提交或全章。** Voxt-198／199／201／205 沿用此前 verdict，不重复关闭或计分。

| 范围 | 易读分 /12 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---:|---:|---|
| Steps 1–3 已展示机制 | 12 | 24 | 0 / 0 | scoped GO；Voxt-196／197 保持开放，等待真实 offline-switch 与 dictionary-add 接口证据 |
| Voxt-200 row-private 与 dictionary-wide notes 身份 | 12 | 24 | 0 / 0 | 该机制子项 scoped GO，Voxt-200 关闭 |
| Steps 1／2／6–9 整步及相邻接缝 | 12 | 23 | 0 / 1 | scoped NO-GO；手机 controls 越出首屏 |

- 中文 390 px controls 底边：Step 6 `1107.484375`、Step 7 `1201.5625`、Step 8 `1225.09375`、Step 9 `1178.046875`；Step 8 英文 430 px 最大底边 `1357.56`。Step 6 补入 **Voxt-230**，Steps 7–9 与英文 430 px 证据补入 **Voxt-231**，不另立重复 finding。
- 固定 build **138 页**；替换探针 **42 states、8 failures**，全部是当前中文 390 px direct／previous 终相 controls 越出首屏。真实儿童冷读和真实 Voxt app／辅助技术验证未运行。


## 2026-12-16 作者修复材料 · Voxt-205（出处详情非模态面板＋可聚焦滚动区，恢复 Tab／Escape 断言）

**范围：** 改 `src/pages/voxt/ch/personal-dictionary.mdx` 的两个出处 `<details>` 加 `source-notes` 类，并在内容外加深 `.source-notes-body`（`tabindex="0" role="region"`，英中带 aria-label）；`src/styles/global.css` 的 Voxt `source-notes` 面板（桌面右侧、手机底部 60vh，summary sticky，`.source-notes-body` 用 `max-height`＋`overflow-y:auto` 自身滚动）与 `src/layouts/Chapter.astro` 在 Voxt 仅对这些 details 响应 Escape，关闭后还焦点给 summary；不改舞台、caption、ARIA、双语 deep、`numbers.ts` 或任何步骤内容。出处正文文本不变，`transcript/voxt/personal-dictionary.md` 重新生成后只多出 `source-notes-body` 包装，md5 `22f252dedde8e31827dd5dcab2350578`。Voxt-205 保持开放，待协调复审。

- **修复前与复审修正：** 基线 `report-before.json` 为 **314 checks、85 failures**（桌面 document 900→2429、canvas 566.3→26，手机文档长到 8634，Escape 不关闭）。上一版提交把审计里 `Tab does not enter source notes` 与 `Escape from inside notes does not return focus to summary` 两条断言删掉（314→298）才报零失败；复审恢复这些断言后 16 组都失败，因为 notes 正文没有可聚焦节点、Tab 会落到 Astro dev toolbar。本次新增可聚焦滚动区并恢复断言。
- **修复后（`report-restored.json`、`report-after.json`、`report-after2.json`）**：全部 **386 checks、0 failures**（连跑多次）。桌面打开后 document 保持 **900**、canvas 566.3→600.3（stage 不塌缩），面板固定在右侧 `0…900`，正文滚动区可滚动（如 en 5115/856），summary 始终可见；手机打开后 panel `337.6…844`（60vh 底部面板），document ≤844 不增长，canvas 不缩；8 组（en／zh × desktop／360／390／430）打开、滚动后 `pageScrollY` 均为 **0**。
- **真实键盘路径（8 组全过）：** Enter 打开且焦点留 summary；**关闭后再次用 Enter 打开，从 summary 按 Tab 进入 `.source-notes-body`**（`role=region`、`tabindex=0`、`scrollHeight>clientHeight`，仍在 details 内）；**在正文按 Space 滚动**（`scrollTop>0` 且 summary 可见）；**从正文按 Escape 关闭出处并把焦点还给 summary**（canvas 仍不塌缩）；在 summary 上 Space 关闭再打开；Deep dive 可同时打开、Tab 圈在 dialog、Escape 关 Deep dive 并把焦点还给按钮且出处保持打开、再按 Escape 关出处并还焦点给 summary；Deep dive Enter／Space 与 Escape 返回均通过。
- **作用域与既有脚本：** 新 CSS 只匹配 `.stage[data-book='voxt'] > details.source-notes[open]`，Voxt Escape 处理只对 `source-notes` 生效；既有 `scripts/omni-source-notes-audit.mjs` 实跑 **246 checks、0 failures**，Omni 面板不变、其他书的出处仍为 static。
- **审计与截图：** `.bot/out/voxt205-audit.mjs`（**386 checks、0 failures**，`report-restored.json`／`report-after.json`／`report-after2.json`）；代表图 `.bot/out/voxt205-audit/after-en-desktop-source.png`、`after-zh-390-source.png`。本模型无图像输入，PNG 未目检、未声称视觉通过；真人目检、真实儿童冷读、真实 Voxt 产品与辅助技术未运行。
- **硬门（dev 4761，BOOK=voxt ONLY=8）：** `npm run build` **138 页**；transcript 双跑同 md5 `22f252dedde8e31827dd5dcab2350578`、11 步 0 flag（仅 prose 包装 diff，正文文本未变）；`ONLY=8 STEP=1 readability` 0 mechanical problem；`BOOK=voxt deep-check 8` ok（11 steps）；`zh-check` all clear；英中本章 `mobile`、中文全章 `mobile` 与 Step 1 中文逐步字号门三宽均 no layout breaks；`git diff --check` 干净；dev server 轮末关闭。

- **边界与下一步：** 本轮只修 layout/keyboard，不改任何步骤的机制、文案或分数；Voxt-205 待协调复审，同章余 **P2 Voxt-230（Step 6 手机 controls）**；下一合格 P1 由协调按 review 取最老（如按表序为 **Voxt-202**）。

## 2026-12-16 作者修复材料 · Voxt-201（Step 9 watcher 目标、80% 算术、Add／Edit 分支与保存区分）

**范围：** 只改 Step 9（索引 8）的舞台、caption、ARIA、双语 deep、MDX 出处、`src/voxt/numbers.ts` 的构造算例常量、transcript、定向审计与记录；不改已审 Steps 1–8/10–11、其他书或 `.bot/memory/`。Voxt-201 保持开放，待协调复审。

- **复审修正（四项）：**
  1. **保存区分：** 去掉全部「点按钮前什么都不存／nothing saved until a button」的说法。现在 caption、ARIA、舞台、双语 deep、MDX 一致写明：输入的 box 文字不保存、不发送（`watch.go:37-40`；`dictionary_page.go:135`）；改对的词变成建议，由 `Book.Propose` 调 `b.save` 在任何按钮前写进 `dict:suggestions`（`book.go:19,81-87,117-151`），建议只含 `Term`／`Heard`／`Source`（`learn.go:25-29`）；点「添加」或保存成功之前不会写词典行，成功时 `Book.Accept` 先经 `dict.Merge` 写行再移除建议键（`book.go:153-188`）；两个按钮都不碰全词典备注。
  2. **算术对得上台上输入：** `numbers.ts` 的接受例改成与舞台输入框同一句 `call Preeya.` → `call Priya.`；`learnEditDistance` 派生 `PASTE_CHARS=12`、`EDITS=2`、`PERCENT=16.7`。台上同时显示完整构造接受例（`call Preeya. → call Priya. · 12 chars`、`2 edits: 2 ÷ 12 ≈ 16.7% ≤ 80% ✓ kept`）和独立的构造拒绝例（`Priya → Kubernetes`、`5 chars, 9 edits → 9 ÷ 5 = 180% ✗ dropped`）；两个例子都标 `constructed／构造例`，旧的 42 字符／4.8% 例子从本章全部文件移除。双语 deep 与 MDX 同步。
  3. **Add／Edit 是两个分支：** 六相依次为：paste→fix→rule math→saved suggestion→ADD branch→EDIT branch。第 3 相 suggestion 卡标 `saved suggestion · dict:suggestions`，写明 `no dictionary row until Add or Save`。第 4/5 相显示 `two alternatives · pick one branch · each starts from its own copy of the saved suggestion`（手机 `two alternatives · pick one · own suggestion copy per branch`）；ADD 分支有自己的 suggestion copy `Priya`、被移除、写新行（`Priya · enabled ✓ · aliases — · note —`，不开对话框）；EDIT 分支有自己的 suggestion copy `Priya`、被移除、对话框预填、改 `alias Preeya` 与 `note on the design team` 后写行；第 4 相 EDIT 分支只显示自己的 suggestion copy 与「改选 Edit…」占位，不出现行；第 5 相完成 EDIT 分支，ADD 分支作为另一独立分支保留；桌面的 start 卡明确标 `start · one saved suggestion`，不再出现单一建议仍可见却两边都写 removed 的矛盾。`heard as: Preeya` 不自动进别名。
- **动画与手机：** `.motion-focus` 对 Step 9 保持 instant；六相 focus 分别框 field→rules→suggestion→ADD→EDIT，不穿字。手机 H 保持 324；controls 最大底边英文 360／390／430 = 809.5／817.92／839.05，中文 = 792.41／792.41／802.58（≤844）；最低可见 SVG 字桌面 10.806、手机 360 10.760 CSS px。桌面 H 500。
- **定向审计（`.bot/out/voxt201-audit.mjs`，`.bot/out/voxt201-audit/report.json`、`report-negative.json`）：** **4171 checks、0 failures**：8 组入口（en／zh × 桌面 1440×900、手机 360／390／430）× direct `?step=9` × 6 相 = 48 状态，另 en 桌面与 zh 390 手机从 `?step=8` 按 ArrowRight 的前步入口 × 6 相 = 12 状态，8 组 deep drawer，共 **68 张 PNG**；每条检查含 counter、`data-animation-step`／`phase`／`final-phase`、caption 不裁、ARIA 关键词与旧措辞拒绝、`dict:suggestions`／输入框文字不保存／词典行只在 Add/Save 后写的舞台文字、独立用 Levenshtein 从可见输入算出 `2 ÷ 12 ≈ 16.7%` 与 `9 ÷ 5 = 180%` 并核对台上公式、完整接受／拒绝例含输入输出与 constructed 标签、两分支各自 suggestion copy 与终态、alternatives 标签、描边激活、focus 框住目标且不穿字、文字不出框／不互撞／不出 SVG、page 无横向滚动、手机 controls ≤844、deep drawer 打开／焦点／横溢／最低字／Escape 还焦点；并读组件、双语 deep、MDX、transcript 检查旧措辞与旧 42／4.8 例子已清零。负控 `NEGATIVE=1` 在真实 phase 5 DOM 上注入故障（把规则例改回 `2 ÷ 42 ≈ 4.8%`、去掉 alternatives 文案、删掉 EDIT 分支、追加 `nothing saved until a button`），同一 `assertState` 检出 **7** 条失败（`report-negative.json`）。代表图 `.bot/out/voxt201-audit/en-desktop-s9-p5.png`、`.bot/out/voxt201-audit/zh-390-s9-p5.png`。
- **PNG 查看与冷读（复审要求）：** 本模型无图像输入，用本机 `qwen2.5vl:7b` 查看最终截图 `en-desktop-s9-p5.png`、`zh-desktop-s9-p5.png`、`zh-390-s9-p5.png`、`en-360-s9-p4.png`：四次都报告文字无裁切、无重叠、无越出卡片，舞台读起来清楚；手机截图的页面底部在 844 视口外（controls 实测仍 ≤839.05）。这是非人类 VLM 查看，不是人眼验收。冷读范围 `newcomer: current transcript only`（作者模拟小学生视角）：问题与答案逐一核对——观察哪里（别的应用输入框）、输入框文字是否保存（不保存／不发送）、建议何时保存（`dict:suggestions`，按钮前）、`12/2` 与 `5/9` 从哪来（来自台上完整输入与改动）、`Priya → Kubernetes` 是什么（独立构造拒绝例）、为什么两个分支有自己的建议副本（二选一，不是两步）、Add 行与 Edit 行的差别、`heard as` 是否自动成别名（不会）。冷读发现 `dict:suggestions` 与 `UTF-16 units` 未解释，已在双语 deep 加括号白话；中文「各copy一份／写下行／存下行」已改为「各留一份／写下一行／存下这一行」。
- **硬门（dev 4741，BOOK=voxt ONLY=8）：** `npm run build` **138 页**；transcript 双跑同 md5 `99f2de98a4aae4256662c628b7081d69`、11 步 0 flag；`ONLY=8 STEP=9 readability` 0 mechanical problem；`BOOK=voxt deep-check 8` ok（11 steps）；`zh-check` all clear；英中本章与 Step 9 英中 `mobile` 三宽 no layout breaks；`git diff --check` 干净；dev server 轮末关闭；`node_modules` 本地安装（package 文件未变）。

| 步 | R1 小学生复述（作者自检） | 易读分 R1–R6 | 原十二项 | 内容洞 | 最差两条 |
|---|---|---|---|---|---|
| 9 | 你把识别结果粘贴进别的应用并改对一个词，Voxt 看着那个输入框；改动不超过整段粘贴文字 80% 就把它变成已存建议（不是词典行）；点「添加」或「编辑…」二选一，才往词典写一行。 | 12/12（R1–R6 作者自检；R6 机制动画经审计） | 24/24（作者自检；#4/#5 用 qwen2.5vl:7b 查代表 PNG 与 DOM 几何，非人眼） | 0 | 真实儿童／真人冷读与真机、真实 Voxt 未跑；VLM 查图只覆盖 4 张代表图，其余靠 DOM 几何与审计 |

- **R1–R6：** R1 复述见上；R2 新词 `dict:suggestions`、`UTF-16 units`、constructed、edits 在 deep／ARIA 或前步有解释；R3 每个数有算式与 pinned 出处；R4 caption 两句共 14／15 词、`readability` 0，中文两句 22／22 字；R5 无修辞／钩子；R6 六相对象与数值逐相变化，48＋12 个状态审计通过。
- **原十二项（作者自检）：** #1 动机（手改一个词，避免重复改）2；#2 不假设（词条／别名／行内备注承接前步，新词补 gloss）2；#3 数字有来源（完整输入、算式、源码行）2；#4 图自己说话（VLM 查 4 张代表图 + DOM 几何，非人眼）2；#5 颜色一个意思（accent 当前分支／focus，gen 别名，muted 等待／脚注）2；#6 前后对比（完整接受／拒绝构造例；两分支独立终态）2；#7 步步相连（接 Step 8 导入，Next 到 Step 10 扫描）2；#8 无修辞 2；#9 深度说明（明确不展开多行 scope 与 watch retry／idle）2；#10 事实对（`book.go`、`propose.go`、`watch.go`、`learn.go`、controller／page 行号核对）2；#11 中文说人话（舞台与 deep 同步，术语保留英文）2；#12 深入讲解完整（一句话／图上是什么／公式＋符号表／算例／代码／Next，`deep-check 8` ok）2。合计 **24/24**。
- **边界：** 本模型无图像输入，视觉查图由本机 VLM 完成，非人眼验收；真实儿童／真人冷读、真机、真实 Voxt、真实模型与辅助技术未运行。Voxt-201 保持开放待协调复审；同章余 **Voxt-205（details 键盘）** 与 **P2 Voxt-230（Step 6 手机 controls）**；Steps 6–8 既有手机竖向超屏不在本轮范围。证据与命令记录见 `.bot/out/report.md`。

## 2026-12-16 作者修复材料 · Voxt-200（行内备注与全词典备注跨步身份分离）

**范围：** 只改 Steps 1／2／6／7／8／9 的舞台、ARIA、caption、双语 deep、MDX 出处、`src/voxt/numbers.ts` 构造例常量、transcript、评分卡与记录；不改其他步、其他书或 `.bot/memory/`。Voxt-200 保持开放，待协调复审。

- **修的洞：** 旧版把行内私有备注 `store.Term.Note` 与整部词典的 `settings.Dictionary.Notes` 在多步混用同一个例子「on the design team」和无修饰的 `note／备注`（Step 6 的全词典备注例子就是「Priya is on the design team; heard as Preeya」；Step 7 的表格写「词条、别名、备注、开关」跟着档案；Step 8 导入的 CSV note 列、Step 9 的 Add/Edit 没说明保存的是不是行内备注）。现在两种备注在保存、编辑、发送三层分开：
  - **Step 1／2：** 行内备注明确标为 `row note／行内备注`（`store.Term.Note`），私有、从不发送；Step 2 第四个去处是独立的 `settings.Dictionary.Notes`，不是这一行的行内备注。
  - **Step 6：** 全词典备注改用独立构造例 `Write MOSS-Transcribe in full; never shorten it to MT.`（中文「文档里写全 MOSS-Transcribe；不缩写成 MT。」），不再复用行内备注内容；桌面与手机新增对照行 `store.Term.Note` 留在自己那一行、私有、从不发送。双语 deep 新增「row note vs dictionary-wide notes」五行对照表：存在哪（`store.Term.Note` vs `settings.Dictionary.Notes`）、是否跟当前档案（跟着所在行 vs 所有档案共享）、在哪编辑（行对话框 `Note on the term`，`Voxt/dictionary_page.go:334` vs 个人词典 Markdown 视图与自己的提示开关，`Voxt/dictionary_notes.go:36-42`）、谁保存（行编辑/导入 vs Markdown 自动保存，`Voxt/dictionary_notes_controller.go:9-35`）、发到哪（哪都不发 vs 仅 `Dictionary.Enabled && !NotesOff` 时进语言模型 system，`session/text.go:120-126`）。
  - **Step 7：** 档案共享条改为 `dictionary notes (Step 6 Markdown)`，并写明 `row notes stay in rows`；双语 deep 表格把「备注」改为「行内备注（`store.Term.Note`）跟着所在行」，与共享的 `settings.Dictionary.Notes` 分列；迁移句同步为行内备注（`Voxt/docs/dictionary-profiles.md:9`）。
  - **Step 8：** caption、ARIA、桌面/手机舞台与 footnote 全部把 CSV 的 `note` 列、文件里被忽略的备注、留下的已有备注标为 `row note／行内备注`；明确 `CSV note = store.Term.Note`，全词典 `settings.Dictionary.Notes` 是另一处字段、导入导出都不碰（桌面底部与手机新增一行说明）。双语 deep 新增「Row notes, not dictionary notes」段，并引用行对话框 `Note on the term`（`Voxt/dictionary_page.go:334`）。
  - **Step 9：** 舞台与 footnote 写明 Add 只保存新行的词条、启用、无别名、行内备注为空（`learn.go:34-35` 的 `Suggestion.AsTerm` 没有 `Note`）；Edit 打开词条对话框（`Voxt/dictionary_suggest_controller.go:51-57`），可改词条、别名、`Note on the term` 行内备注和启用（`Voxt/dictionary_page.go:334`），提交经 `acceptSuggestion → Book.Accept`（`Voxt/dictionary_controller.go:298-311`）；两个按钮都不碰全词典 `settings.Dictionary.Notes`。桌面与手机的行下说明改为两行，suggestion 框相应增高（手机 196→214、桌面 206→238）并同步 `.motion-focus` 几何。
- **同源常量：** `src/voxt/numbers.ts` 新增 `VOXT_DICT_ROW_NOTE`、`VOXT_DICT_WIDE_NOTE_1/2`，舞台与 deep 用同一组构造例，避免跨步换例；行内备注常量原注释改为 `row note`。Step 6 桌面 H 430→452 容纳新增对照行；Step 2 手机 H 330→324，430 px 英文 controls 底边由 **846.91 → 839.05 ≤ 844**（其余手机步骤 H 未改）。
- **动画（R6）：** 未改各步相位逻辑与计时；只在同一批对象上改文字身份，并同步 Step 9 增高后的 `motionFrames`（桌面 `{384,206,316,238}`、手机 `{20,426,260,214}`）。Step 6 三相仍依次高亮左侧全词典备注、右侧 system 备注层、绿色 never-sent 框；Step 7 相位仍累积切换 Default/Work；Step 8 仍按匹配→补别名→加新词→计数；Step 9 仍由修正文本→建议→按钮逐相出现。
- **定向审计（`.bot/out/voxt200-audit.mjs`、`.bot/out/voxt200-audit/report.json`、`.bot/out/voxt200-prev-audit.mjs`、`.bot/out/voxt200-audit/prev-report.json`）：** 主审计 **1460 checks、0 failures**，覆盖 en／zh × 桌面 1440×900、手机 360／390／430，共 8 组入口：Steps 1／2／6／7／8／9 的 48 个终态（含 `data-animation-step`／`data-animation-phase`／`data-animation-final-phase`、counter、ARIA、stage 新对象与旧例子拒绝、无文字重叠/出界、最低可见 SVG 字 ≥10 CSS px、caption 不裁、page 横溢 ≤1）；桌面 en/zh 与手机 390 en/zh 另逐相采满全部相位（4×29＝116 个相位状态）；24 组 deep drawer（桌面 en/zh＋手机 390 en/zh × 6 步）检查打开、`aria-expanded`、page 与 `.deep-body` 横溢 ≤1、尽量避免小字、以及 Step 6–9 的双语对照与 `Note on the term`／`settings.Dictionary.Notes`／行内备注文字。另 **`voxt200-prev-audit.mjs` 65 checks、0 failures**：en 桌面与 zh 390 手机从 `?step=N−1` 按 ArrowRight 进入 Steps 2／6／7／8／9，核对 counter、终态对象、无重叠/出界/小字、手机首屏。共 **106 张 PNG**（96 主审计＋10 前步）。主审计发现并记录 **60 条既有 Steps 6–9 手机竖向 controls 底边超出 844**（Step 8 430 px 最大 1357.56；对应 H 620/700/720/680 与本次修改前相同，本轮未改其手机布局），不计入 Voxt-200 失败但保留在 `report.json.phoneTallPreExisting` 供下轮定位。先前运行中 Step 2 430 px 一处 846.91 已由 H 330→324 修复为 839.05。
- **硬门（dev 4931，BOOK=voxt ONLY=8）：** `npm run build` **138 页**；transcript 双跑同 md5 `3eb16f7bac4e2c81712673daf5f4d321`、11 步 0 flag；readability 11 步 0 mechanical problem；`BOOK=voxt deep-check 8` ok（11 steps）；`zh-check` all clear；英中本章 `mobile` 三宽 no layout breaks，中文全章逐步字号门通过；`git diff --check` 干净；dev server 轮末关闭。
- **边界：** 本模型无图像输入，PNG 未目检、未声称视觉通过；真实儿童／真人冷读、真实 Voxt、真实模型与辅助技术未运行。Steps 6–9 手机既有竖向超屏（60 条）按范围未改，仅保留记录；Voxt-200 保持开放待协调复审，下一合格 P1 为 **Voxt-201**（Step 9 watcher／80%／Add-Edit）。证据与命令记录见 `.bot/out/report.md`。

## 2026-12-16 作者修复材料 · Voxt-199（Step 5 system／user 角色、30 条边界、排序、字节账与术语表用途）

**范围：** 只改 Step 5 的舞台、caption、ARIA、双语 deep、MDX 出处、transcript 与定向审计；不改其他步、其他书或 `.bot/memory/`。Voxt-199 保持开放，待协调复审。

- **修的洞：** 旧 Step 5 分清了小词典放 system、大词典放 user，也给了 60 行／2,000 字节终止例，但没有讲清 system 与 user 各放什么、30 条边界的代入、两种排序、以及术语表在清理里到底做什么。现在桌面左上框标 `system · fixed rules, same every dictation`，列出 `- MOSS-Transcribe`、`- Priya (heard as: Preeya)` 和「cleanup reads it: write these terms exactly, even when the recognizer heard them differently」；其下 `user · this dictation’s text` 放 `call Priya.`，并写明 `Order: store A→Z (term, id), not newest first`。左下代入面板写 `n = 30 distinct → all 30 candidates`、`n = 31 distinct → only named candidates`，再用「文字先提 Priya、后提 MOSS-Transcribe，术语表仍先列 MOSS-Transcribe 再列 Priya」演出存储顺序不按提到先后。
- **大词典与术语表用途：** 右框 system 写固定通用规则（write `<glossary>` terms exactly; never output the block）；A 例保留 `<glossary>` 块、别名 `heard as: Preeya` 与输入，B 例 `call Sam.` 无候选无块；底部写明清理模板句、60 行／2,000 UTF-8 字节（行字节 + 换行）与构造例 `900 留 · 900+1+900=1,801 留 · 1,801+1+900=2,702 > 2,000 停`，并写明术语表只影响清理输出、从不发给语音模型或本地替换、不强迫模型。手机用紧凑行保留同样的事实：system 固定规则两行词条、user 这行文字、store 顺序、`n = 30／31`、A／B 例与两行字节账。
- **动画（R6）：** 三相同一对象变化：phase 0 A 例候选为 `—`、user 消息只有 `call Priya.` 与「还没有术语表行」；phase 1 只把候选改成 `Priya`；phase 2 只让 user 消息出现 `<glossary>`、`- Priya (heard as: Preeya)`、`</glossary> call Priya.`。桌面 `.motion-focus` 三相依次只框组装框、候选行、user 消息框；手机同一 line 框先框 A 候选、再框 user 消息框。
- **双语 deep 与出处：** 新增「System 和 user 的角色，以及清理怎么用术语表」与「30 条边界和排序的代入例」两节；按 `compose.go:1-25`、`253-258`、`366-377`、`411-416`、`523-543`、`576-582`、`585-599`、`run_transcribe.go:110-120`、`templates/en|zh-Hans/glossary.txt`、`templates/en/glossary-user.txt`、`sqlitestore/dictionary.go:95` 写清角色、匹配归一化（去空格／连字符／下划线再小写）、候选保持存储顺序、`size += len(line)+1` 的字节检查与 `heard as` 行格式。MDX 双语出处同步。
- **定向审计（`.bot/out/voxt199-audit.mjs`，`.bot/out/voxt199-audit/report-cold.json`、`report-warm1.json`、`report-warm2.json`、`negative-control.json`）：** 复审修正（三）后 **440 checks、0 failures**，覆盖 en／zh × 桌面 1440×900、手机 360／390／430 × direct `?step=5`／前一步 `ArrowRight`（16 入口 × 三相 = **48 states**）与 **8** 组 deep drawer。每相核对 `.counter`（`05 / 11`）、`data-animation-step`／`data-animation-phase`／`data-animation-final-phase`、caption、ARIA 的角色／30→31／排序／字节／模板句、candidate 与 block 属性、R6 跨相仅候选变化再仅 user 块变化、无文字重叠／出界／面板溢出、最低可见 SVG 字 **10.391 CSS px**、手机 controls 最大底边 **832.5 ≤ 844**；drawer 核对打开、焦点进入、page 与 `.deep-body` 横溢 ≤1、公式／表格横溢、角色与边界小节文字、Escape 关闭并还焦点。导航前起采样，先以 **45,000 ms** 有界冷导航超时等待首个 token 匹配的 Step 5 样本，再以该样本为起点测满 **5,800 ms**；用户冷缓存失败结果保留在 `report-cold-fail-before-timeout-fix.json`。冷缓存运行 **4367 samples（首 direct firstTargetMs 11084.3 ms 后采满 5800 ms、271 samples；min 271/entry、avg 21.10–21.42 ms）**，两次连续热缓存复跑 **4472／4533 samples（min 271／283、avg 20.40–21.44／20.38–20.56 ms、firstTarget 73.2–386.4／70.8–389.3 ms）**，均 `evalErrorCount` **0**、碰撞 **0**、16 入口三相均采到。负控 `NEGATIVE=1` 本次 **30 samples、10 hits、0 evalErrors**（`negative-control.json`），用户 29／12 结果保留在 `negative-control-user-run.json`。
- **复审修正（focus 补间与审计）：** Step 5 的 `.motion-focus` 保留 `class:instant={step === 4}` 与 `.motion-focus.instant { transition: none; }`（`f803d6c9`，本轮组件未改），直接入口、手机初始化、前一步入口和逐相切换时环不再从旧位置扫过文字；候选与 user glossary 块的内容变化保留，其他步骤保持原 transition。审计通过 `scripts/lib/browser.mjs` 的 `tab.preload()`（`Page.addScriptToEvaluateOnNewDocument`）在导航前注入 token／语言并只做一次目标导航，Node 循环在 `goto()` 完成前开始 ~20 ms 采样，只统计 token 匹配且 step 4 的目标样本时间戳；采样循环外另做相位快照与截图；异常写入 `report.evalErrors` 与 summary，不静默丢弃。
- **硬门（dev 4831，BOOK=voxt ONLY=8）：** `npm run build` **137 页**；transcript 双跑同 md5 `218d46f66500b7c09f69b1868c109719`、11 步 0 flag；readability 11 步 0 mechanical problem；`BOOK=voxt deep-check 8` ok（11 steps）；`zh-check` all clear；英中本章 `mobile` 三宽 no layout breaks，Step 5 中文逐步字号门通过；`git diff --check` 干净；dev server 轮末关闭。

| 步 | R1 小学生复述（作者自检） | 易读分 R1–R6 | 原十二项 | 内容洞 | 最差两条 |
|---|---|---|---|---|---|
| 5 | 清理照着术语表把词写对；小词典全放 system，大词典只把点到的词条按存储顺序放在 user 开头，最多 60 行、2,000 字节。 | 12/12（作者自检） | 23/24（#4 记 1） | 0（作者自检） | #4 PNG 未目检；真实儿童冷读未跑；待协调复审 |

- **边界：** 本模型无图像输入，`#4` 与 PNG 目检未运行；真实儿童／真人冷读、真实 Voxt、真实模型与辅助技术未运行。Voxt-199 保持开放待复审；同章余 **Voxt-200（行内备注 vs 整本备注）、Voxt-201（Step 9 watcher/80%/Add-Edit）、Voxt-205（details 键盘）**；下一合格 P1 为 **Voxt-200**。证据与命令记录见 `.bot/out/report.md`。

## 2026-12-16 作者修复材料 · Voxt-198（Step 4 识别原句 → 本地替换对应例与不依赖语言模型的证据）

**范围：** 只改 Step 4 的舞台、caption、ARIA、双语 deep、MDX 出处、transcript 与定向审计；不重开已审的 Steps 1–3，不开始 Voxt-199。Voxt-198 保持开放，待协调复审。

- **修的洞：** 旧 Step 4 只说「替换在清理前」、到一个虚线框里静态写「模型关掉仍是 call Priya.」，输入与输出没有对上，也没有演示模型关掉/失败这条分支。现在桌面顶行从左到右是同一句话的替换：**识别原句** `call Preeya.`（来自语音模型）→ **本地替换 · 模型之外** `Preeya → Priya` → **替换之后** `call Priya.`（`only Preeya changed`、`call and . stay`）→ **语言模型清理** `receives: call Priya.`。手机把同一句的替换、结果和清理叠成四行，副标题写「只有别名那个词变了，在清理之前」。
- **对应例：** 舞台上就是 `call Preeya.` 进、`call Priya.` 出，中间的本地替换框写 `Preeya → Priya`，结果框写「只换了 Preeya；call 和 . 不变」。双语 deep 增加对应示例表（识别原句／本地替换／替换之后／清理收到／这一句的最终文字）、一套 `replace(Preeya) = Priya` 与分段 `final text` 公式（明确第二支只对「这一句」，长听写分段时失败段保留替换后的文字、成功段保留清理答案），并注明已写对的 `call Priya.` 仍是 `call Priya.`，快照 `Raw` 与历史保留识别原文（`session/cleanup.go:64-67`）。
- **不依赖模型的证据：** 右下分支面板标题收窄为 `MODEL OFF OR FAILING · THIS SENTENCE`／`模型关掉或失败 · 这一句`，先前问「清理被跳过或出错时最终文字是什么？」，末相回答 **最终文字：call Priya.**、**不是原来的 call Preeya.**、**替换在清理之前已经跑完**、**这一句：整句保持换好的文字**，并列出代码顺序 `run.go:301 spoken(raw) → :312 transcribe(text)` 与 `cleanup.go:88 result := text`。双语 deep 按三条顺序给出出处：`run.go:301` 调 `spoken(raw)`、`:312` 把 `text` 交给 `transcribe(text)`（`spoken()` 在 `cleanup.go:68-77` 调 `dict.Replace`，注释 `:64-67` 说在清理之前、没有语言模型也成立）；`transcribe` 开头 `result := text`（`:88`），只有清理开着且模型就绪才请求清理（`:90-91`）；清理跳过或超软期限 `result = text`（`:206-210`）；模型失败时写 `result = output.text`（`:204`），`output.err != nil` 在 `:214-216` 保留该结果并警告；对这一句的单段情况，`cleanTranscribe` 以 `cleanupOutput{text: text}` 开头（`:236-237`）并在请求组不起来或模型不可用时返回该输入（`:339`、`:384`），`cleanParts` 把失败段的 `p.Text` 加入并 `JoinParts` 返回单段（`:414-422`、`:431`），`:224` 用 `text, result` 收尾，所以这一句的最终文字仍是已经换好的 `call Priya.`。长听写分成多段时，成功段保留清理后的答案，只有失败段回落到 `p.Text`，所以模型失败可能返回部分清理过的文字，不一定整段都是 `替换(原句)`。同时说明日志里的「as recognised」指 `transcribe` 收到的已替换文本，不是原始识别输出。
- **动画（R6）：** 五相依次只改变一个对象：phase 0 识别原句、phase 1 本地替换出现 `Preeya → Priya`、phase 2 结果出现 `call Priya.`、phase 3 清理收到 `call Priya.`、phase 4 模型关掉/失败分支改为最终文字。桌面 `.motion-focus` 五相分别且只框住这五个框；手机不画 `.motion-focus`，用当前框自身的 2 px 蓝色描边与底色表示高亮，其余框保持 1 px。所有其他框文字、箭头与匹配规则跨相不变。
- **手机纵向与硬门：** 手机 H 从 700 压到 320，四行 + 匹配规则 + 模型分支 + 脚注完整保留；audit 实测手机 controls 最大底边 **833.81 ≤ 844**（en-430），最低可见 SVG 字桌面 **11.000**／手机 **10.760 CSS px**。
- **定向审计（`.bot/out/voxt198-audit.mjs`，`.bot/out/voxt198-audit/report.json`）：** **2472 checks、0 failures**，覆盖 en／zh × 桌面 1440×900、手机 360／390／430 × direct `?step=4`／前一步 `ArrowRight` 入口 × 五相（**16** 组入口、**80** 个相位状态），加 en／zh × 桌面与 360／390／430 的 **8** 组 deep drawer 状态，共 **88** 张 PNG。每相核对 `.counter`（`04 / 11`）、`data-animation-step`、`data-animation-phase`、`data-animation-final-phase`、语言、caption 原文与不裁切、ARIA 关键句（含部分清理边界），检查分支标题已收窄为「这一句」且桌面末相含单段说明，逐相断言 original／swap／result／cleanup／branch 五处的精确文本与「等待→出现」时机并拒绝提前出现；几何断言无出界、无文字两两重叠、最低 CSS 字号、桌面 focus 中心落在当前变化框且不碰相邻框、手机无 focus 且只有当前框 2 px、controls 底边 ≤844；drawer 断言打开／`aria-expanded`／焦点进入、page 与 `.deep-body` 横溢 ≤1、深讲内 SVG 最低字 ≥10、Escape 关闭并还焦点。代表图 `.bot/out/voxt198-audit/en-desktop-direct-p4.png`、`zh-390-prev-p2.png`；本模型无图像输入，PNG 未目检或声称视觉通过。
- **硬门（dev 4821，BOOK=voxt ONLY=8）：** `npm run build` **137 页**；transcript 双跑同 md5 `92ad3a2525a569fa56979b10dda933bf`、11 步 0 flag；readability Step 4 0 mechanical problem；`BOOK=voxt deep-check 8` ok（11 steps）；`zh-check` all clear；英中本章 `mobile` 三宽 no layout breaks，Step 4 中文与英文逐步字号门通过；`git diff --check` 干净；dev server 轮末关闭。

| 步 | R1 小学生复述（作者自检） | 易读分 R1–R6 | 原十二项 | 内容洞 | 最差两条 |
|---|---|---|---|---|---|
| 4 | 识别写成的 call Preeya. 在清理之前先由词典本地换成 call Priya.；在这一句的例子里，模型关掉或失败时最后得到的仍是 call Priya.，不是原句。 | 12/12（作者自检） | 23/24（#4 记 1） | 0（作者自检） | #4 PNG 未目检；真实儿童冷读未跑；待协调复审 |

- **复审修正（失败范围）：** 此前把「模型失败 → 一定返回整段 `replace(raw)`」写成了普遍结论。pinned `cleanup.go:204-216` 在 `output.err != nil` 时保留 `result = output.text`；`cleanParts` 保留成功段的清理答案，只对失败段追加 `p.Text`（替换后的该段文字），并在 `:431` 拼接返回（`:399-431`）。现在舞台标题、ARIA、双语 deep 公式与正文、MDX 都收窄为「这一句／单段」例，并写明长听写分段时失败可能返回部分清理过的文字；审计增到 2472 checks 仍 0 failures，transcript 重生成 md5 `92ad3a2525a569fa56979b10dda933bf`，硬门全过。
- **边界：** 本模型无图像输入，`#4` 与 PNG 目检未运行；真实儿童／真人冷读、真实 Voxt、真实模型与辅助技术未运行。Voxt-198 保持开放待复审；下一合格 P1 为 **Voxt-199**（personal-dictionary Step 5 请求角色、30 条边界与字节账）。证据与命令记录见 `.bot/out/report.md`。


## 2026-12-16 作者修复材料 · Voxt-197（Step 3 hints 为何帮助识别与容量例）

**范围：** 只改 Step 3 的舞台、caption、ARIA、双语 deep、MDX 出处与 `numbers.ts` 常量；不重开 Voxt-196 的 Steps 1–2 或其他步。Voxt-197 保持开放，待协调复审。

- **修的洞：** 旧 Step 3 只有「只发启用词条、别名不发」的规则，没有讲 hint 为什么帮识别器，也没有服务／槽位的容量例。现在舞台三相同一对象变化：phase 0 左边列出启用词条 `Priya`（最近改过）与 `MOSS-Transcribe`，语音模型写 `waiting for hints`；phase 1 语音模型列出 `1 · Priya`、`2 · MOSS-Transcribe` 与 `2 hints · newest first · no aliases`（左卡与箭头不动）；phase 2 语音模型换成构造的 `service with 1 slot`，只留 `slot 1: Priya ✓`，`MOSS-Transcribe` 从末尾删掉，并写「最近改的留在前面」。
- **hints 因果与别名机制：** 下方 `WHY HINTS HELP` 框沿用第 1 步的 `call Preeya.`：声音是 “call Priya”，没有提示时识别器猜一个相近拼法；提示里有 `Priya`，它就偏向 `Priya`，更可能写对。写明 `favour = more likely to pick, not forced`。绿色框写 `Preeya ✗`，原因是发过去等于让识别器偏向它本来就会写错的拼法。双语 deep 补 `asr.go:68-70`（hints 是 words to favour，没有独立提示槽位的模型并进提示词）、`aliyun/inference.go:33-38,120-131`（内联热词权重 4、最多 500）、`doubao/payload.go:50-54`（duplex 热词 100 token）；构造的 1 槽位例与真实上限分开写。
- **手机：** 同一组框从上往下叠放，H 从 640 压到 324；省掉桌面独有的一行「newest-changed stay at the front」，why 文案用短句。手机控件底边 360／390／430 px 为 809.5／817.92／839.05（≤844，旧版为 1149／1190／1253）。`numbers.ts` 新增 `VOXT_DICT_HINT_SLOTS = 1`、`VOXT_ASR_ALIYUN_MAX_HOT_WORDS = 500`、`VOXT_ASR_DOUBAO_DUPLEX_HINT_TOKENS = 100`，舞台与 deep 同源。
- **caption 与 ARIA：** 英文 `Hints are words to favour. Enabled terms go newest first; a service with fewer slots drops hints from the end.`，中文「提示是让识别器偏向的词。启用的词条按最近改的排前面；槽位不够就从末尾删。」；ARIA 同步说明 favour、1-slot 构造例、别名不发与真实上限。

| 步 | R1 小学生复述（作者自检） | 易读分 R1–R6 | 原十二项 | 内容洞 | 最差两条 |
|---|---|---|---|---|---|
| 3 | 提示是让识别器偏向的词：它会把启用的词条按最近改的排前面发过去，槽位不够就从末尾删；别名是它本来会写错的，所以不发。 | 待冷读（R6 修正后；不再记 12/12） | 未重评（#4 图片未目检） | 0（作者自检） | 真实儿童冷读未跑；R6 刚修，不与旧分合并 |

- **复审修正（R6 与 caption）：** ① phase 0→1 原先同时改左卡描边与文字、箭头、语音模型卡和 why 行，且 why 行在 phase 0 用 `var(--muted)`；现在左卡（`data-source-card`）与箭头（`data-hint-arrow`）恒定，why 两行恒用 `var(--fg)`（`data-why-line`／`data-why-lean`），桌面 `.motion-focus` 三相都只框住语音模型卡，只有语音模型卡（`data-speech-card`）在每相改内容与高亮；双语 deep 写明这一点。② 英文 caption 从 `a full service drops from the end` 改为 `a service with fewer slots drops hints from the end`，同步审计期望与 transcript。
- **定向审计（`.bot/out/voxt197-audit.mjs`，`report.json`）：** **2296 checks、0 failures**，覆盖 en／zh × 桌面 1440×900、手机 360／390／430 × direct `?step=3`／前一步 `ArrowRight` 入口 × 三相（48 个舞台状态），加 en／zh × 桌面／360／390／430 的 **8** 组 deep drawer 状态，共 **56** 张截图。每相核对 `.counter`（`03 / 11`）、`data-animation-step`、`data-animation-phase`、`data-animation-final-phase`，断言词条／等待／提示／slot 文本、别名机制、why 文案、ARIA、caption 并拒绝错相文本（p0 无 slot、p1 无构造服务、p2 无等待）；几何断言文字不出 SVG、两两不重叠、最低可见 SVG 字 **10.760 CSS px**（360 px 手机）、手机无 `.motion-focus`、controls 最大底边 **839.05 ≤ 844**（en-430）。跨相断言左卡与箭头属性／全部非 speech 文本恒定、why 两行文字与计算后 fill 恒定且不等于脚注灰、语音模型卡每相变化、桌面 focus 三相相同且中心落在语音模型卡上；drawer 断言打开／`aria-expanded`／焦点进入、page 与 `.deep-body` 横溢 ≤1、不含隐藏 `katex-mathml` 的可视越界、打开时最低字 ≥10、caption 不裁、Escape 关闭并还焦点。代表图 `.bot/out/voxt197-audit/en-desktop-direct-p2.png`、`.bot/out/voxt197-audit/zh-390-direct-p1.png`；本模型无图像输入，未目检或声称视觉通过。
- **硬门（dev 4711，BOOK=voxt ONLY=8）：** `npm run build` **137 页**；`transcript` 双跑同 md5 `8efe69ad74a3cc366e6e8ff5b632539f`、11 步 0 flag；`readability` 11 步 0 mechanical problem；`BOOK=voxt deep-check 8` ok（11 steps）；`zh-check` all clear；英中本章 `mobile` 三宽度 no layout breaks，Step 3 中文逐步字号门通过；`git diff --check` 干净。`node_modules` 原为指向协调 checkout 的符号链接，已删除并用 `npm ci --cache .bot/out/npm-cache` 在 worktree 内安装。
- **边界：** 本模型无图像输入，`#4` 与 PNG 目检未运行；真实儿童／真人冷读、真实 Voxt、真实模型与辅助技术未运行。证据与命令记录见 `.bot/out/report.md`。

## 2026-12-16 作者修复材料 · Voxt-196（Steps 1–2 一次听写的完整处理链）

**范围：** 只改 Steps 1–2 的舞台、caption、ARIA、双语 deep 与 MDX 出处；不重开已通过的 Step 5 或本章其他步。Voxt-196 保持开放，待协调复审。

- **修的洞：** 旧 Steps 1–2 没有同屏画出 `audio → speech model → recognized text → local alias replacement → language-model cleanup → final text`，也没有把模型外的本地替换和模型内的 glossary／notes 分开。现在两屏顶部都是同一条六阶段链，高亮随相位逐段前进；Step 1 在本地替换阶段显示 `Preeya → Priya`，清理阶段接到 `call Priya.`，末段给出最终文字，并写明 `outside model`／`inside model`。Step 2 在链下保留词典一行，桌面四个卡片分进两个有标题的组面板：`OUTSIDE THE LANGUAGE MODEL`（1 语音模型提示、2 文字稿本地替换）与 `INSIDE THE LANGUAGE MODEL · its request`（3 术语表、4 全词典备注）；只有第 2 个去处叫本地替换，第 1 个提示发给语音模型，语音模型可以是另一台机器上的远程 ASR 服务，所以不叫 local。手机没有组面板：副标题写「模型外：1–2 · 模型内：3–4」，四个去处叠成紧凑行，每行标题加一行 payload 与开关。
- **复审修正（06:xx）：** ① 去掉桌面左组标题里的 `· local`／`· 本地`；route 1 只标 `outside the language model`，route 2 才写 `local swap`／`本地替换`，双语 deep 同步说明语音模型可以是远程 ASR 服务；② 双语 deep 分别写明桌面从左往右横排、手机从上往下叠放的布局，并说明手机用紧凑 route 行而非桌面组面板；③ 审计改为按 `data-route`／`data-group`／`data-active` 与链 `data-value` 逐相断言，截图按真实 step／phase 命名并先核对 `.counter`、`data-animation-step`、`data-animation-phase`；④ 评分卡、report 与下一轮总结改用真实存在的证据文件。
- **机制动画：** Step 1 六相依次高亮 audio、speech model、recognized text、local swap、language-model cleanup、final text，值随相位出现或变色（识别文字出现 `call Preeya.`，本地替换写出 `call Priya.`，清理与最终文字显示 `call Priya.`，词典行改成「别名匹配 → 本地替换写成 Priya」）。Step 2 五相：phase 0 高亮词典行，phases 1–4 高亮四个去处卡片和它到达的链上阶段，并揭示 `sent: Priya`／`replace: Preeya → Priya`／`sent: Priya + Preeya`／`sent: notes text`。手机无 `.motion-focus`，用当前对象自己的描边、底色和值变化表示；桌面 `.motion-focus` 跟随链节点或去处卡片，静止采样不穿字。

| 步 | R1 小学生复述（作者自检） | 易读分 R1–R6 | 原十二项 | 内容洞 | 最差两条 |
|---|---|---|---|---|---|
| 1 | 一次听写从声音走到语音模型、识别文字，词典那一行在模型之外本地把 Preeya 换成 Priya，再进语言模型清理，最后得到文字；手动改要按 11 次键。 | 12/12 | 23/24（#4 记 1） | 0 | #4 未目检 PNG；真实儿童冷读未跑 |
| 2 | 一行词条有四个去处：提示去语音模型、别名在本地替换（这两个在语言模型之外，但只有替换是本地），术语表和全词典备注在语言模型的请求里；行内备注不发。 | 12/12 | 23/24（#4 记 1） | 0 | #4 未目检 PNG；真实儿童冷读未跑 |

- **定向审计（`.bot/out/voxt196-audit.mjs`，`report.json`）：** 连跑两次均为 **2596 checks、0 failures**。覆盖 English／中文 × 桌面 1440×900、手机 360／390／430 × direct／前一步入口 × Steps 1–2；每一相都核对 `.counter` 与 `data-animation-step`／`data-animation-phase`，再保存该 step／phase 的截图（共 **76** 张，每张 `>1 kB`）。Step 1 逐相断言六个链身份、当前高亮阶段（含 2 px 描边）、`data-value` 及可见文字在 recognized／local／cleanup／final 各相位从英中 `waiting／等待` 到 `call Preeya.`／`Preeya → Priya`／`call Priya.`／`call Priya.` 的精确值，末相全局无 `waiting／等待`；Step 2 逐相断言四条 route 的 id、group（outside／outside／inside／inside）、active 状态与视觉描边、每个 phase 的完整可见 title＋payload＋switches 行（桌面四条各 4 行、手机四条各 2 行）、桌面组标题不含 `local`／`本地`、手机副标题与无组面板，并拒绝 `OUTSIDE THE LANGUAGE MODEL · local`／`语言模型之外 · 本地`回潮。另查文字互撞、出 SVG、`.motion-focus` 静止穿字、桌面最低可见 SVG 字 **10.806 CSS px**、手机 controls 最大底边 **840.7 ≤ 844**（430 px 英文 Step 2）。代表相位图 `.bot/out/voxt196-audit/en-desktop-direct-s2-p4.png`（终相）与 `.bot/out/voxt196-audit/en-desktop-direct-s1-p5.png` 已重新生成并核对存在；本模型无图像输入，未目检或声称视觉通过。
- **硬门（dev 4701，BOOK=voxt ONLY=8）：** `npm run build` **137 页**；transcript 双跑同 md5 `4fb21dfd82e4e557bd4fef43fa320094`、11 步 0 flag；`readability` 11 步 0 mechanical problem；`deep-check 8` ok（11 steps）；`zh-check` all clear；英中本章 `mobile` 三宽度 no layout breaks，Steps 1／2 中文逐步字号门通过；`git diff --check` 干净。
- **边界：** 本模型无图像输入，`#4` 与 PNG 目检未运行；真实儿童／真人冷读、真实 Voxt、真实模型与辅助技术未运行。证据与命令记录见 `.bot/out/report.md`。

## 2026-12-14 协调固定复审 `e55cc3a128a2` · Voxt-158 Step 5 与相邻接缝

**Voxt-158 关闭；Step 5 scoped GO，易读 12/12、原十二项 24/24、内容洞 0、最终显示洞 0，不扩全章或真实产品验收。**

- 台上与 deep 已用同一记录讲清最长连续前缀：逐行累计到 `900 → 1,801 kept`，下一行使总量到 `2,702` 时停止；60 行、2,000 B 上限和首个超限行即停止均已解释，不会跳过长行再取后续短行。
- 修正后的定向审计为 **24 geometry rows、6 animation rows、0 BAD**，覆盖英中、360／390／430 px、direct／previous 和两种 motion。探针只移除每种语言两条过期的 desktop-only 手机断言，其余手机几何与动画断言保留并通过。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读、真实 Voxt 产品和辅助技术验证未运行。证据 `state/coord-1214-2101-review/voxt158-geometry-summary.txt`。

日期：2026-11-27（同步协调固定 `bb70918` 复审：本章 GO）。评分办法：`EVAL.md` 第 0 节易读性 R1–R6 与第 2 节原 12 项，每项 **0 / 1 / 2**。
材料：协调人固定 `bb70918` 的桌面字号修复与报告复审（第 5／7 步桌面字号 P0 关闭，本章通过本轮协调 EVAL），此前固定 `90ea3e9` 的内容与机制复审，及 `5dce1be` 的公开性能 deep 增量复核（GO，不改章分）。本卡只记录协调 verdict，不另记自评分。

> **分数状态（协调固定 `bb70918`，GO）：** **R1–R5 70/70**、原 10 项非视觉 **140/140**、静态 R6 **14/14**、原 #4／#5 **28/28**，合计 R1–R5＋R6 **84/84**、原十二项 **168/168**；**机制 R6 14/14**（七步各 2/2），未决内容洞 **0**，**本章通过本轮协调 EVAL**。主人最终视觉与真实 Voxt 产品验收另计。

| 步 | R1–R5（协调） | 原 10 项非视觉（协调） | 机制 R6（协调） | 本轮修复（作者证据；协调 `bb70918` 已复审 GO） | 日期 |
|---|---|---|---|---|---|
| 1 | 10/10 | 20/20 | 2/2 | `90ea3e9` 已关闭原识别框覆盖与末相高亮；无必修。 | 2026-11-26 |
| 2 | 10/10 | 20/20 | 2/2 | `90ea3e9` 已关闭去处结果累积与本地 `replace`；无必修。 | 2026-11-26 |
| 3 | 10/10 | 20/20 | 2/2 | `90ea3e9` 已关闭第二条提示的高亮错位；无必修。 | 2026-11-26 |
| 4 | 10/10 | 20/20 | 2/2 | `90ea3e9` 已关闭手机 cleanup 执行者标签；无必修。 | 2026-11-26 |
| 5 | 10/10 | 20/20 | 2/2 | 桌面视口 660→520，左栏 system／user 与右栏例 A／例 B 的组装、候选、user 消息重新排布；聚焦框随新坐标移动。1440×900 实测最低字号 8.19→**10.39 CSS px**，逐相无重叠／出界。 | 2026-11-26 |
| 6 | 10/10 | 20/20 | 2/2 | `90ea3e9` 无必修。 | 2026-11-26 |
| 7 | 10/10 | 20/20 | 2/2 | 桌面视口 560→520，四行结果卡、说明行和 recording→history 虚线框上移压缩；聚焦框随新坐标移动。1440×900 实测最低字号 9.65→**10.39 CSS px**，逐相无重叠／出界。 | 2026-11-26 |

**合计（协调固定 `bb70918`，本章 GO）：** R1–R5 **70/70**；原 10 项非视觉 **140/140**；静态 R6 **14/14**，原 #4／#5 **28/28**；R1–R5＋R6 **84/84**，原十二项 **168/168**；机制 R6 **14/14**（逐步 2、2、2、2、2、2、2），未决内容洞 **0**。协调人已确认第 5、7 步桌面字号修复（重排真实内容，非整体缩放 viewBox；77 个桌面样本与 14 个定时捕获通过，七步最低 **10.391 CSS px**），本章通过本轮协调 EVAL；主人最终视觉与真实 Voxt 产品验收另计。

## 本轮修复（第 8 次；作者证据，协调固定 `bb70918` 已复审 GO）

- **第 5 步桌面字号 P0**：1440×900 下原 `H = 660` 使 720 宽的 viewBox 被高度限制到 0.818 倍，10 px 的 `.tag`／`.mono` 只剩 8.19 CSS px。把桌面 `H` 改为 520，并把左右两栏压缩重排：左栏 system／user 框、右栏例 A／例 B 的组装框、候选行、user 消息框、底部两条候选规则都按新坐标放置；不做整体缩放。
- **第 7 步桌面字号 P0**：原 `H = 560` 只剩 0.964 倍，最低 9.65 CSS px。桌面 `H` 改为 520，四行结果卡改为 52 高、间距 66，说明行和 recording→history 虚线框上移；手机布局不变。
- **相位框**：第 5、7 步桌面 `motionFrames` 同步到新坐标，红框仍依次落在组装框→候选行→user 消息框（第 5 步）和四条结果行（第 7 步）。
- **验证**：同一 `getScreenCTM()` 桌面门在 1440×900 下逐步采样，第 5、7 步最低均 **10.39 CSS px**，其余五步不变；英中逐相 DOM 检查无文字重叠、无出界。图片存 `.bot/out/lane-d/voxt08-fontfix/`。

## 上一轮已关闭项（`90ea3e9`）

第 1 步原识别框保留 `call Preeya.`、另设「替换后」框；第 5 步 compose 与 user 分区，候选只留在 compose；第 2 步去处结果累积；第 3 步高亮跟随第二条提示；第 4 步手机 cleanup 执行者标签；第 7 步 `solved = phase >= i`。以上均已由协调人记为该次复审的 2/2，不重做。

## 这一章讲清的事

- 一个词条的三个部分：词条、别名、行内备注（`store.Term.Note`，私有，不发送）；限制 `MaxTermChars = 80`、`MaxAliases = 10`。
- 一行词条有三个去处：语音提示（只发启用的词条，最近改过优先）、文字稿替换（别名换回词条）、术语表（只复制 `Term` 和 `Aliases`）。第四处是全词典的 `settings.Dictionary.Notes`，来自另一处设置，只进语言模型。
- 别名替换先于清理（`session/run.go:301,312`），所以模型关掉或失败时仍然有效。
- 术语表两个档位：≤ 30 个不同词条全部成为候选放 system；> 30 时，文字提到某词条本身或它的任一别名，那个词条才成为候选，而且只有渲染出的 `<glossary>` 非空（有匹配，并且至少一行放得下）时才放到 user 开头。两种情况都先成为候选，再取同时满足 60 行和 2000 字节（UTF-8 字节）的最长前缀，遇首个超预算行即停，不截半行。
- 全词典备注作为 `dictionary` 层进 system，在任务说明之后、scene 和术语表之前；`NotesOff` 单独挡它；消息顺序 `system、history、user`，本次输入只在 user。
- 第 7 步把「不需要模型」和「需要模型」的两种帮忙分开，并把下一章的问题（录音和历史留多久）锚在 `recording → history` 虚线框上。

## 接上一章

第 7 章最后问「下一次，Voxt 怎么把 Priya 写对？」。本章第 1 步就用 `Priya` / `Preeya` 回答，例子连续。

## 机械门槛（本轮桌面字号修复后）

本机 dev server 用独立端口 4399（协调人的 4321 服务属于另一个 checkout，不连）。`npm run build`（60 页）；`BOOK=voxt ONLY=8 node scripts/transcript.mjs http://localhost:4399/learning-sglang`（7 步，无重叠、出界、脚注告警，生成文件已提交）；`BOOK=voxt ONLY=8 STEP=5`、`STEP=7` 的 `readability` 均 ok；`BOOK=voxt node scripts/deep-check.mjs 08`（ok）；`BASE=http://localhost:4399/learning-sglang BOOK=voxt ONLY=8 node scripts/zh-check.mjs`（all clear）；英中本章 `mobile` 三种宽度无布局断裂；英中第 5、7 步逐步字号 `mobile` 无问题。

桌面字号门（1440×900，逐相多次采样 `getScreenCTM()`）：第 5、7 步最低均 **10.39 CSS px**，无低于 10 px 的可见 SVG 文字；同一采样下英中桌面无文字重叠、无出界。逐相截图存 `.bot/out/lane-d/voxt08-fontfix/`（英文第 5 步 4 个时点、第 7 步 4 个时点，中文第 5、7 步各 1 张）。本轮模型不能读 PNG，这些截图是作者证据；协调固定 `bb70918` 已实读相位图并记本章 GO，主人最终视觉验收另计。

## 待办

- 协调固定 `bb70918` 已复审第 5、7 步桌面相位并关闭字号 P0，本章 GO；无剩余教程待办。
- 后续 `17b8c38` 的公开性能 deep 增量已由固定 `5dce1be` 复核 GO，只加来源段，不改本章分数。
- 报告记录项已关闭：教程与评分卡为提交 `bb70918`，报告为提交 `b233fbe`，两笔分开（见 `.bot/out/report.md` 历史）。
- 真实 Voxt、模型或语音服务未跑；事实按 pinned `sglang-omni` Voxt 源码核对。

## 2026-12-16 协调固定复审 · Voxt-201

- 固定 `6f5d261613a520abd666c9fe388bc9b2b7c90d18`（含 scoped ancestor `45041b53`），只审 Step 9：**scoped GO，易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞，Voxt-201 关闭**。不扩其他步、后续提交或全章。
- 输入框文字、建议先行落盘、Add／Edit 成功后才写词典行、各自建议移除和全词典备注边界一致；`2 ÷ 12 ≈ 16.7%` 与 `9 ÷ 5 = 180%` 的构造例及分支语义闭合。
- 协调审计 **11 entries、66 states、6 seams**；Step 9 全部 scoped 入口无失败，代表英中桌面／手机图已目检。transcript 连跑同 SHA-256 `6e3a0cbd6a6e21673ab8d63c00992ee1cd66f91db880edc94a936c053599e745`，目标硬门和 **138 页** build 通过。
- 相邻接缝单独 **scoped NO-GO**：中文 390×844 的 Step 8／10 controls 底边 **1225.09375／1272.125**，越出首屏。新增 **Voxt-231（P2）**，只跟踪这两个接缝的手机纵向阅读断裂，不改写 Step 9 的 GO。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读、实时动画 pacing 和真实 Voxt／模型／辅助技术验证未运行。证据 `state/coord-1216-2040-review/fixed-review.md`、`d-audit/report.json`。

## 2026-12-16 协调固定复审 · Voxt-205 Step 2

- **范围与 verdict：** 固定 `bdd8a765d22c77a8e56cf223e37ea8dbf222502f`（含 scoped ancestor `efd7b44b`），只审 Step 2 与 Step 1→2→3 接缝，不扩其他步、后续提交或全章。**12/12、24/24、0 内容洞、0 最终显示洞，scoped GO；Voxt-205 关闭。** 两个出处详情均为非模态面板，Tab 可进入可聚焦滚动区，滚动发生在面板内，Escape 关闭并把焦点还给 summary。
- **探针分类：** 八组英中桌面／手机用例的行为断言通过。原始报告中的 **13 条 geometry failures** 不是产品缺陷：八条 canvas 变化来自非模态详情展开后正常重排，四条 document 条件是高度缩短或焦点恢复滚动而非文档增长，英文 430 px 的 canvas 在 Escape 后恢复到原几何，仅焦点使 `scrollY` 从 0 变为 16。它们属于探针把「任何重排／滚动」误当失败的预期，不新增 finding。
- **固定证据：** build **138 页**；目标 readability／deep／zh／英中三宽 mobile 全过；两次 transcript 同 SHA-256 `cad4849b0f759638ec26b5bd79be1184a9a7439cc7ed726e7da4b7423a82f82a`。接缝审计 **11 entries、55 states、6 seams、failures=[]**。独立 reviewer 因 API key 未授权未运行；真实儿童冷读、真实 Voxt／辅助技术验证未运行。证据 `state/coord-1216-2150-review/fixed-review.md`。
