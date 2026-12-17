# 第 17 章评分卡 · Rewrite and Translate

## 2026-12-17 协调固定复审 · Voxt-221

- 固定 `a49621d802a3f760a88a25f0aa6e5c7c976a5d2c`，只审 Step 4 与 Step 3→4→5 接缝，不扩其他步、后续 Voxt-222 材料或全章。
- **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO，Voxt-221 关闭。** 完整 model-bound 用户消息、三个标签、固定顺序及两种无选区 typed 规则均在台上；只口述可发，没补打也没说话则不发。
- transcript、ARIA、舞台和英中代表图一致；目标 readability／deep-check／mobile 通过。公开 Voxt `origin/main=5049df83ba134caf87d00b8db28658aade4b74c` 的 `write.go:162-167` 与 `compose.go:420-442` 已核。
- Step 5 审计的 **57** 条失败为 **14** 条 Step 4／引用旧断言和 **43** 条已替换的 Step 5 truth-table 期望，未证明当前缺陷，不新增 finding。
- 后续 `5c125cdbe347f968226f19c6c2bec6e82b024c6d`（Voxt-222）只算未审材料。独立 coordination reviewer 因 API key 未授权未运行；真实儿童冷读、实时动画 pacing 和真实 Voxt／模型／辅助技术验证未运行。证据 `state/coord-1217-0640-review/fixed-review.md`。

## 2026-12-16 作者修旧（待协调固定复审）· Voxt-221

**Voxt-221 修复范围：** Step 4（请求）把模型实际收到的完整用户消息放上台，并在舞台上解释标签与角色：副标题写这些标签原样发给模型、带斜杠的标签结束这一部分；桌面右侧面板／手机框内三行写 `<selected_text>` 是要改写的文字、`<typed_text>` 是另外补打的字、`<instruction>` 说要做什么。框内完整消息按 `RewriteMessage`／`wrap` 输出并按顺序逐段出现（选区→补打→指令→例子 A→例子 B→公式→最后两行），桌面红框跟着每个新部分走，手机指令出现时红框移到指令行。两个无选区例子用角色写替换规则：`no selection: typed + spoke → typed is <selected_text>`（没有 `<typed_text>` 块），`no selection: typed only → typed is <instruction>`（只有 `<instruction>`）。公式写标签顺序与空部分不写（手机只写顺序，deep 说明省掉空部分句）；最后两行写只有口述与什么都不发。剪贴板图片／窗口截图／发送时读卡片图片和文字移到 deep 的显式 `Not drawn on this step` 段；`earlier turn` 从舞台移除并在 deep／MDX 用「卡片里已经有一轮问答（上一轮的请求和回答）」解释。双语 deep、MDX、ARIA、transcript 同步。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 4 | 自检 12 | 模型收到一条文字消息：标签原样发给模型、斜杠结束一个部分；`<selected_text>` 是要改写的文字，`<typed_text>` 是另外补打的字，`<instruction>` 说要做什么；没选中时，有说话补打的字变成要改写的文字，没说话补打的字变成要做的事。 | 自检 24 | 0 / 0 |

- 作者按 transcript 复核（非独立冷读）：标签／斜杠、三个角色、为什么同一串补打的字会换角色（有说话时口述占「要做什么」、补打填「要改写的文字」；没说话时补打只能是「要做什么」）、只口述与不发均在舞台上找到答案；`earlier turn` 与图片只在 deep／MDX 出现且已解释或标为图外。PNG 未由人眼或本模型查看，真实儿童冷读与真实 Voxt 未运行；Voxt-221 待协调固定复审。
- 定向审计 `.bot/out/voxt221-audit.mjs` → `.bot/out/voxt221-audit/report.json` **1509 checks、0 failures**：16 例（英中 × 桌面 1440×900／360／390／430 × direct／前步入口）逐相捕获 phase 0..6；每相做按消息结构的断言（主消息完整字符串逐相精确匹配；例子 A 精确且明禁 `typed_text`；例子 B 只有 `<instruction>`；公式 phase 5、尾注 phase 6），并测 `.motion-focus` 描边与所有可见 SVG 文本无交叠（最小间隙 **0.798 CSS px**，全部 112 个阶段快照 0 交叠）；9 个负控全部检出（phase 1–6 的结构故障＋两个真 DOM 注入：删主指令行、给例子 A 加 `typed_text`）。手机 controls 底边最大 **841.98 ≤844**，可见 SVG 字最低桌面 **10.131**／手机 360 **10.444** CSS px，无文字重叠／出界／越框／页面横溢／caption 裁切；8 组 Step 4 deep drawer 打开、焦点进入、document 与 `.deep-body` 横溢 0。
- 硬门（dev 4324，`BOOK=voxt ONLY=17`）：`npm run build` **139 页**；transcript 7 steps 0 flag；readability 7 步 0；`BOOK=voxt deep-check 17` ok；`zh-check` all clear；英中本章与 Step 4 中文／英文 mobile 三宽 no layout breaks；`git diff --check` 干净。事实来源：pin `sglang-omni origin/main@96e99a8c`；`Voxt/internal/session/write.go:156-161`／`:48-55`、`Voxt/internal/compose/compose.go:421-441`／`:412-418`／`:271`、`Voxt/rewrite_box.go:12-15`。

## 2026-12-16 作者修旧（待协调固定复审）· Voxt-220

**Voxt-220 修复范围：** 按「成功主例 → Case A → card → request → answer/insert → Case B 与计时 → Translate」重排为 7 步。Step 1 用同一句选中的话跑通 selection→card→request→answer→checked insert，说明另一个 app 同时拥有选区与插入点并定义答案卡；Step 2 只留成功读取（Accessibility 读回，不用 ⌘C）；Step 3 输入卡、Step 4 固定顺序请求保持原样（页内步号不变）；Step 5 答案流进卡片后在检查通过时贴回同一个 app；Step 6 放空读取的 ⌘C 复制回退与全部计时；Step 7 翻译，末相回收可判断规则再交棒 snippets。旧 6 步中的抽象路线和先演的异常路径已移除／后移。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 1 | 自检 12 | 另一个 app 管着选中的文字和要放答案的位置；Voxt 的答案卡在中间，答案检查后贴回同一个 app。 | 自检 24 | 0 / 0 |
| 2 | 自检 12 | 辅助功能读回选中的文字，Voxt 直接用，不按 ⌘C，也不改剪贴板。 | 自检 24 | 0 / 0 |
| 3 | 沿用固定 24 | 快捷键同时开麦克风和卡片，选区落进来，可以再打字、贴图。 | 24 | 0 / 0 |
| 4 | 沿用固定 24 | 选中文字、补打的字、口述指令按固定顺序装进一个请求。 | 24 | 0 / 0 |
| 5 | 自检 12 | 答案流进卡片，完整后第 7 章的检查通过，再贴回同一个 app。 | 自检 23 | 0 / 0 |
| 6 | 自检 12 | 空读取时 app 允许才用 ⌘C 复制，复制分四拍，旧剪贴板放回去。 | 自检 23 | 0 / 0 |
| 7 | 自检 12 | 翻译沿用同一条路，看着没译就更坚决再问一次；回收规则后交棒片段。 | 自检 23 | 0 / 0 |

- 作者自检（待协调固定复审）：定向审计 `.bot/out/voxt220-audit/report.json` **287 checks、0 failures**。Steps 3／4／7 按手机专用 W=340 重排为 H=306／352／356：Step 3 两框横排＋卡片内选区／补打与图格／发送／失败条；Step 4 三块各一行左右对齐＋请求框／两种补打规则条／三条提示；Step 7 两入口并排＋三迹象＋Strict 两分支（详情在框内）＋单行最终检查＋两行回收＋一行交棒。英中 360／390／430 px 的 direct 与前步入口 controls 底边最大 **841.98 ≤844**，全部 7 步各视口 phase 0→final 可见文字有机制变化、无文字重叠／出界／页面横溢／caption 裁切，全视口可见字最低 ≥10 CSS px；14 个桌面 deep drawer＋42 个英中×360／390／430 手机 deep drawer 打开、焦点进入、`.deep-body` 横溢 ≤1、无表格／公式越界；direct 56＋前步入口 21（English desktop、中文 desktop、中文 390 px × 7 步）＋deep drawer 14／42 全过。`npm run build` **139 页**。PNG 未由人眼或本模型读取，视觉与真实儿童冷读未跑；Voxt-220 保持开放待协调固定复审。
- Step 3／4／7 的手机纵向超屏已在本 follow-up 修完；`npm run mobile` 只证明无横向布局断裂，不代替 controls 底边 ≤844 的纵向预算审计。

## 2026-12-15 协调固定复审 `994c8503` · Voxt-160 rev2 Step 6

**Voxt-160 的 Strict 分支机制子项关闭；Step 6 scoped NO-GO，易读 12/12、原十二项 23/24、内容洞 0、最终显示洞 1。** 重试保留第一份回答、照抄回显与最终失败检查已画成三条汇合路径；保留首答不是成功的替代终点，三条路都到 `FAILED · no insert`。中文 390 px 手机的 caption 和 controls 仍落到首屏之外，与 compose Step 7 的同类问题合记 **Voxt-195（P2）**。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 6 | 12 | 请求失败、保留首答和收到照抄回显都要过同一个最终检查；检查仍失败，就不插入文字。 | 23 | 0 / 1 |

- 固定 build **137 页**。桌面与中文 390 px 手机的六相记录均保留 `first answer kept`、`same echo back`、`same final check`，终相均为 `FAILED · no insert`；焦点框几何通过。手机残余为 controls bottom **1507.69**、document height **1559**，视口高 **844**。
- 本 verdict 只覆盖 Voxt-160 rev2 的本步和 Strict 机制，不扩成全章 GO；后续 Voxt-161／162 提交和活跃 dirty 不继承。既有 Voxt-52／41 记录保留。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-0750-review/fixed-review.md`、`voxt160-states.log`、`voxt160-probe.log`。

## 2026-12-03 协调固定复审 `b8b6dcc4` · Voxt-52

**Voxt-52 关闭，Step 2 恢复 24/24 定点 GO。** 共享 LoopProgress 按 live CTM 保持 11 CSS px；把 `aria-hidden` 装饰标签重新纳入文字集后，独立舞台矩阵仍为 **54 状态、48/48 机制转变、26 截图、`failures=[]`**，最低 **10.130859375 CSS px**，drawer **8 状态、0 failures**。此前已通过的翻译、读取顺序、ARIA、内容和手机布局不倒改。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 | 最差项 |
|---|---:|---|---:|---:|---|
| 2 | 12 | 先读选中的文字；读不到就复制，读完把旧剪贴板放回。 | 24 | 0 / 0 | — |

- 主线程实读英文桌面代表图，证据：`state/coord-1203-0857-b8b6/.coord/voxt52-stage-r1/` 与 `voxt17-s2-deep-r2/`。这是 Step 2 定点 verdict，不扩成整章 GO；后续提交和活跃 dirty 不继承。未跑真实 Voxt、模型、CI、GPU、全站回归、辅助技术或主人最终验收。

## 2026-12-01 协调固定复审 `86649f6870dc` · Step 2

**Voxt-41 关闭；Step 2 因 Voxt-52 的共享 `loops` 小字仍为 23/24 NO-GO。** 主线程独立冷读为 R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **23/24**，内容洞 **0**、显示洞 **1**。R1 复述：「先让系统读选中的文字；读不到有效文字时，再用 ⌘C 复制，读完把旧剪贴板放回去。」

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 | 最差项 |
|---|---:|---|---:|---:|---|
| 2 | 12 | 先读选中的文字；读不到就复制，读完把旧剪贴板放回。 | 23 | 0 / 1 | 原 #4：Voxt-52 共享 `loops` 小字 |

- 中文操作说明、Path 2 面板、retry 行、停止时最后读取、长选区 1,500 ms 和 Steps 1／6 手机 ARIA 均通过目标复核。Voxt-41 的原缺陷已消失，Steps 1／6 不另发完整步分。
- 独立矩阵包含 Step 2 **72 状态、8 个末相**，以及 Steps 1／6 手机 ARIA **20 状态、4 个末相**。目标翻译、几何、ARIA、页面容纳和未裁切手机全页图通过。
- 英文桌面 direct／previous 各九相的共享 `loops` 均为 **9.6484375 CSS px**，低于 10 CSS px 门，共 **18 条失败**。这些失败只归 Voxt-52，不能写成目标步完整 EVAL 全绿。
- 固定快照通过 **79 页 build**、六步 transcript／deep／zh、Step 2 readability、英中三宽度 mobile 和 diff check。transcript SHA-256 `e7b06c8e87c5d2f6f13bbbf2b61402a75d65c095c4ab2b777c9e6a7e1e30d33b`。
- 证据：`state/coord-1201-1252-866/.coord/voxt-target/`。两次只读冷读子代理均因 API key 未授权而失败，未计证据；主线程已冷读并实读代表图。未跑真实 Voxt、模型、CI、全站回归、辅助技术或主人最终验收。
