# 第 4 章评分卡 · Routes from sound to text

## 2026-12-18 协调质量复核 · Voxt-04 补充

- 质量报告候选 10 补入仍开放的 **Voxt-04**，不新增 finding、不重开已关闭 Voxt-206：中英 Step 9 的 `endpoint · model · key` 未解释 `endpoint`；在该行就地补 `endpoint = the service URL that receives the model request`，需要时再将 URL、model name 和 API key 分行。另保留后段帧 `end` 与 source cue 纳秒／毫秒／SRT 时间戳对应到导出记录的既有补充；两项互不替代。
- 已固定复审通过的 Steps 3／4／5 范围不变；本次只登记术语与时间戳机制补充，真实儿童冷读和真实 Voxt／模型／GPU／session 验证未运行。证据 `state/coord-1218-0050-review/quality-intake.md`。

## 2026-12-15 协调固定复审 `fb1aa0db` · Voxt-206 Steps 3／4／5

**Steps 3／4／5 与 Step 2→3→4→5→6 接缝各 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。Voxt-206 关闭；Voxt-04 的更大 draft／split／merge／Final 范围保持开放，不扩全章。**

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 3 | 12 | 流式识别在同一个草稿框里换字，停止后同格变成最终文字。 | 24 | 0 / 0 |
| 4 | 12 | 10 秒录音超过 9 秒上限，就在 8.5–8.8 秒的停顿里切成两块。 | 24 | 0 / 0 |
| 5 | 12 | 两块按原顺序识别，中间补一个空格，再合成一句。 | 24 | 0 / 0 |

- 固定 build **137 页**；transcript 双跑均 **8 steps、0 flags**，SHA-256 同为 `9658d2d59fd49a5ca6d24649bfabd991c486ecefc6d1fb7a669308bb64e5e2ad`；目标 readability／deep／zh／英中三宽 mobile 全过。
- 手机几何探针 **12 cases、0 failures**；同对象／转场审计 **40 cases、0 failures**。最低可见 SVG 字 **11 CSS px**，中文手机 controls 最大底边 **820.72 < 844**，图、caption 与 controls 恢复首屏阅读顺序。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1930-review/fixed-review.md`、`d/us35-audit.log`。

日期：2026-11-25。评分办法：`EVAL.md` 易读性 R1–R6 与原 12 项，每项 0 / 1 / 2。
最终材料：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-voxt-ch04-20261125-1230/final/` 与 `checks/`。冷读只读主图、caption、累计 transcript 和前三章；中英桌面与 390 px 手机各 7 张，四张联系表覆盖全部 28 张图，另打开第 4、6、7 步关键单图。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 | 最差的两条 | 日期 |
|---|---:|---|---:|---:|---|---|
| 1 | 12 | 一段录音只选本机、系统或 API 其中一家来听，另外两家收不到。 | 23 | 0 / 0 | #1 动机 1；其余各项 2 | 2026-11-25 |
| 2 | 12 | 文件型识别等你把话说完，再上传整段声音，返回一份最终文字。 | 24 | 0 / 0 | 各项 2 | 2026-11-25 |
| 3 | 12 | 流式识别一边听一边改整份草稿，停止后才用最终文字替换它。 | 24 | 0 / 0 | 各项 2 | 2026-11-25 |
| 4 | 12 | 10 秒录音装不进 9 秒上限，就在靠后的停顿里切成两块。 | 24 | 0 / 0 | 各项 2 | 2026-11-25 |
| 5 | 12 | 两块按原顺序识别，英文之间补一个空格，接成 Good morning。 | 24 | 0 / 0 | 各项 2 | 2026-11-25 |
| 6 | 12 | 本机 Omni 先约每秒改草稿，停止后把 3 秒录音完整再听一遍。 | 24 | 0 / 0 | 各项 2 | 2026-11-25 |
| 7 | 12 | 识别完成只交出一份未润色的原话，下一章才问语言模型和钥匙。 | 24 | 0 / 0 | 各项 2 | 2026-11-25 |

**历史 7 步基线：平均 23.86 / 24、最低 23、内容洞 0。** 本章现为 **8 步**（新 Step 7 加入、原交出原话改为 Step 8）；新步的 R6 与 #4/#5 需要目视，本轮无图像输入，记未评，因此不记整章完成，待有图像输入的冷读。

## 冷读结论

- 主线程换成无编程前置的小学生视角，按第 1→7 步读中英桌面、390 px 手机图和 transcript。每条路线有去向，文件与流式的等待差异可见；partial 明确是整份替换而不是追加；上传 pieces 与流式发送没有混称；切分、合并、本机 Final 和章末原话能顺序复述。没有需要依赖深入讲解才能回答的主图问题。
- 第 1 步原 #1 给 1 分：1 秒、32,000 字节及本地／外部边界可以核对，但没有另讲性能或成本代价。其余步骤动机、数字来源、图内机制、颜色、前后衔接、范围边界、事实、中文和深入讲解均满足 2 分标准。
- 独立冷读 subagent 因 `Invalid or unauthorized API key` 未运行；没有把它记成独立通过，也没有伪称真人儿童试读。最终结论来自主线程换视角冷读。
- 最终图为静态终态，不依赖动画。蓝色用于声音、草稿和待继续的问题，橙色用于停顿／切点或正式结果；每一步内部没有一色两义。第 4 步的搜索区、停顿和切点及第 6 步的调度时刻均能遮住 caption 读懂。

## 检查与事实边界

- `build`（34 页）、本章 7 步 `transcript`、全章 `readability`（0 机械问题）、本章中英三种宽度 `mobile`、逐步中文字号硬门、`deep-check 04`、本章 `zh-check` 和 `git diff --check` 最终通过。
- 初次全章英文手机检查检出 15 个文字出界；缩短第 1、2、3、4、7 步英文标签后，第 3 步余 3 个出界，再缩短后中英均为 `no layout breaks at 360, 390, 430 px`。最终截图均在修复后生成。
- 公开基线：`sglang-omni@0e641996a0c269601d03f1cb29d3f46d7cb345a6`。精确文件和行号见双语深入讲解；来源只用公开 `origin/main`，没有读取本机私有 Voxt 数据。
- 构造数字与公开数字分开：1／3 秒录音、英文识别句、三次 Send 和预览时刻是教学例；32,000 bytes/s、44 字节 WAV 头、100 ms／1 秒本机节拍及第 4 步公开测试夹具均有来源。预览时刻是调度推导，不是实测延迟；未运行真实 ASR 服务、识别质量或性能测试。
- 逐步提交并推送：第 1–7 步及最终手机标签修复分别提交。只跑本章检查，未跑全站回归或 Voxt 产品测试。

## 2026-12-03 追加 · 新 Step 7「Final 失败时留住预览文字」；原交出原话改为 Step 8

来源与版本桥：本章其余步仍固定 `sglang-omni@0e641996a0c269601d03f1cb29d3f46d7cb345a6`；新 Step 7 另对照当前 `origin/main@150d01265e9ba1b2e2b39b748a2f77b86a28950d` 核对。固定基线下：录音途中出错 `endFailed`（`run_listen.go:235-240`），补救只在停止后（`:342-385`），只有补救文字非空才降级（`:426-436`）。当前 main：录音途中 `:270-275`；补救 `:479-480,556-565`；补救后 `stopStreamReader` 失败也会 `endFailed(ProblemInternal)`（`:482-485`）；空文字仍失败（`:533-540`）。公开测试：`session_test.go:387`（stream breaks while recording）、`recovery_test.go:39-49`（TestASRFallback）。

| 步 | 易读（可判项 / 未评项） | R1 小学生复述 | 12 项（可判 / 未评） | 内容洞 / 显示洞 | 日期 |
|---|---|---|---|---|---|
| 7（新） | R1–R5 **10/10**（作者自评文本）；R6 **未评**（需目视） | 还是那 3 秒录音，这次 Final 在停止后失败；会话留住最后一份预览，显示一个警告，继续交给整理，而不是丢掉。 | 文本可判项作者自评通过；**#4 图自己说话、#5 颜色一个意思 未评**（无图像输入） | 文本洞 0；显示洞未评 | 2026-12-03 |
| 8（原 Step 7） | R1–R5 **10/10**（作者自评文本）；R6 **未评** | 识别路线交出一份未润色的原话，下一章再问语言模型和钥匙。 | 文本可判项通过；#4/#5 未评 | 文本洞 0；显示洞未评 | 2026-12-03 |

- 机器可核（不是视觉验收）：`readability` 8 步 **0 机械问题**；新 caption 英文 2 句（7、11 词）、中文 2 句（≤25 字）。
- 机制动画矩阵（`.bot/out/voxt04-step7-audit.mjs`，可重跑）：英/中 × 桌面 1440×900／手机 390 px × `?step=7` 直开／前一步 ArrowRight，共 **8 组**；同一文字框标签 `RECORDING STOPPED · PREVIEW HELD`→`PREVIEW KEPT · FINAL FAILED`（中：`录音已停 · 预览还在`→`预览已留 · Final 失败`），末相出现 `WARNING` 徽标，保留文字 `Good morning` 全程不变；文字出界／重叠 **0**，`failures=[]`。这是 DOM/几何证据，R6 仍需目视。
- 双语三宽度 drawer 矩阵：英中 × 360／390／430 px 共 **6 个** step 7 状态，`aria-expanded=true`，`.deep-body`／页面／KaTeX／表格横溢均为 **0**。
- 桌面字号：英中新步可见 SVG 文字最低 **11.0 CSS px**。
- 跨章链路：Ch.5／Ch.6 的引用已改为 **Ch.4 Step 8**（组件与双语 deep）；示例统一为预览 `Good morning`、Final 与 Step 8 识别结果 `Good morning.`，Ch.5／Ch.6 的 `Good morning.` 与之一致；重生成 Ch.5、Ch.6 transcript。
- 机械门：`npm run build` **88 页**；`transcript` 8 步、无 flag，连续两次 SHA-256 均为 `49e3d5d6e3601fe47dfd0a3f7b92be11cb4548f0f791d9c0242c5e59a11f9eb7`；`deep-check 4` 8 步；`zh-check` 8 步 all clear；英中全章 `mobile` 三宽度 no layout breaks；中文 Step 7 字号门通过；`git diff --check` 干净。
- 证据边界：本模型无图像输入，未目视 PNG；R6 与 #4/#5 记 **未评**，不记完成。未跑真实 Voxt、模型或音频。

## 2026-12-07 追加 · Voxt-04 的两个剩余同对象返工：Step 3 一个草稿框、Step 5 两块波形原位变文字后合流

- 范围：只改 Voxt-04 指出的两个仍未在同一对象上发生的机制，不新增步、不改 Step 2／6 已成立的同对象链、不改 Ch.5／Ch.6 接缝。Step 3 从三张并列草稿卡改为**一个实时草稿框**：第 1 次 `Send` 放入 `Good`，第 2、3 次在同一框内划掉上一份并替换成 `Good mor`、`Good morning`；`Finish` 的最终文字另起一张最终卡。Step 5 直接沿用 Step 4 切出的**两行波形**：每行在原位变成自己的文字，两份文字随后一起落进同一个合并条，`+1 space` 标出补上的一个空格，末相显示 `Good morning.`。
- 同一对象证据：`.bot/out/voxt04-us35-audit.mjs` 覆盖英中桌面 1440×900、中文 390 px × `?step=3/5` 直开／前一步进入，共 **12 组、每组 5 个机制相位**，`failures=0`。Step 3 逐相断言：空框 → `Good` → `Good` 加 `Good mor` → `Good morning` 替换同框上一份 → 最终卡；Step 5 逐相断言：两块波形 → `Good` → 加 `morning.` → 两份文字下移到合并条 → 合并文字与 `+1 space`。报告 `.bot/out/voxt04-us35-audit/report.json`。
- 呈现与字号：12 组末相均为 **0 文字重叠、0 SVG 文字出界**，最低可见 SVG 字号 **11 CSS px**（桌面与中文 390 px 相同）。中文 390 px 第一轮测得 `SEND 3` 与 `Good morning` 重叠 2.5 px，把 `SEND` 标签从行基线 −20 上移到 −26 后复跑为 0。drawer 矩阵（STEPS=3,5，英中 × 桌面／360／390／430）无 `.deep-body`／页面／KaTeX／表格横溢。
- 机械门：`npm run build -- --config .bot/out/astro-d25.mjs` **105 页**；`BOOK=voxt ONLY=4 transcript` 8 步、无 flag；`readability` Steps 3／5 各 0 机械问题；`deep-check 04` 8 步；`BASE=… BOOK=voxt ONLY=4 zh-check` all clear；`BOOK=voxt ONLY=4 mobile` 三宽度 no layout breaks；中文 Step 3／5 字号门同过。
- 评分边界：本轮只重做机制与几何，不重打其他步的易读分；R6 与 #4/#5 仍需有图像输入的冷读，**不记整章完成**。未跑真实 Voxt、模型或音频。

## 2026-12-07 复审后重做 · Step 3 一个持久草稿槽、Step 5 两组切分柱原位变文字再合流（取代上一节的两版）

- 复审结论：上一版 Step 3 仍并排三行草稿，只是套在一个大框里，不算同一个对象；Step 5 另画 16 柱新行，和 Step 4 的 81 柱切分坐标不一致。本轮按这两点重做，并修正 `report.md` 的起始提交为 `37f9ac71`。
- **Step 3 同一对象**：一个持久草稿槽（`data-slot="draft"`），文字依次为 `Good → Good mor → Good morning`，位置和中心不变；`FINISH` 把同一格的草稿换成带句号的最终文字 `Good morning.`，边框转橙、角标从 `SEND 3` 改成 `FINISH`，不再出现第二张最终卡。双语 ARIA 与 deep 同步。
- **Step 5 同一对象**：Step 4 和 Step 5 共用同一个 81 柱序列函数 `asrBars(left, track)`，在同一个 `cutSeconds` 处分成第 1／2 块。Step 5 第 0 相的两行柱与 Step 4 末相逐柱同 x／同 y／同数量；随后第 1 行原位的柱变成 `Good`，第 2 行变成 `morning.`，两份文字再一起下移进同一个合并条，末相 `JOINED FINAL TEXT · +1 SPACE` 与 `Good morning.`。中文手机把两份文字的中心夹进舞台内，再按同一合并条排开。
- **同对象矩阵**：`.bot/out/voxt04-us35-audit.mjs`（SHA-256 `7dbe2bec4a2285d7194d1ccb3e43c73136cbd7dba9ee66d565937c94651fd0fb`）覆盖英中桌面、中文 390 px × 直开／前一步进入 × Steps 3／5，共 **12 组 × 5 个机制相位**，并先取 Step 4 末相做柱表对照；`failures=0`。断言包括：草稿槽每相恰好 1 个、四相中心不变、末相带句号且框标签为 FINAL、没有第二张最终卡；Step 5 第 0 相 81 柱与 Step 4 末相逐柱 x／y 相同、每块柱数相同；两份文字分居两行、再下移到合并条、末相出现 `+1 space`。所有 5 个相位都检查 **0 文字重叠、0 SVG 出界**，最低可见字号 **11 CSS px**。报告 `report.json` SHA-256 `401cc54e7c0f841afb1b20dc4146885614cef6bb12d42c87b71dda7e571f1b95`。
- **有图像输入的冷读**：本写作模型仍不能读图，改用本机 Ollama `qwen2.5vl:7b`（temperature 0）读 Steps 3／5 的英中桌面与中文手机 p2／p4 截图；原始问答在 `.bot/out/voxt04-us35-audit/coldread.json`，脚本 `.bot/out/voxt04-vlm-coldread.mjs`。它复述 Step 3「同一个框里的文字从 Good mor 换成 Good morning.，边框转橙、角标 SEND 2 → FINISH」；Step 5 中文桌面复述「两份文字 Good 和 morning. 合进合并框，中间多一个空格」。据此给两步 **R6 2/2、#4 2/2、#5 2/2**；R1–R5 按文本仍各 10/10，原十二项各 24/24。边界：这不是儿童或独立真人冷读，手机 Step 3 的答案把灰色 `FINISH` 误认成红色，颜色语义按桌面答案与设计变量核对；不写成人类视觉验收。
- **机械门**：`npm run build -- --config .bot/out/astro-d25.mjs` **105 页**；`BOOK=voxt ONLY=4 transcript` 8 步、无 flag，SHA-256 `5c0a2c8b94f5683f2e962a3437455b926fdb9423e44819b63915494f72b3ec88`；`readability` Steps 3／5 各 0 机械问题；`deep-check 04` 8 步；`zh-check` all clear；`ONLY=4 mobile` 与中文 Step 3／5 字号门三宽度 no layout breaks；Steps 3／5 的 drawer 矩阵无横溢。未跑全站回归、真实 Voxt、模型或音频。

## 2026-12-15 协调固定复审 · `720c9aba`（Voxt-04 rev4 split／join）

**Steps 3／4／5 与 Step 2→3→4→5→6 接缝各 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞。** split／join 的同对象机制和 rev4 清空 join 中相残留文字已通过；Voxt-04 保持开放，新增 **Voxt-206（P1）** 只记录三步中文手机的纵向阅读断裂，不扩全章。

- Step 3 一个持久草稿槽原位完成 `Good → Good mor → Good morning → Good morning.`；Step 4 的 81 柱切分与 Step 5 共用坐标，两份文字由各自波形原位产生，再合进同一合并条。join 中相不再把旧文字和新文字同时留在合并位置。
- 固定 build **137 页**；目标 readability／deep／zh／英中三宽 mobile 全过。transcript 两次均 **8 steps、0 flags**，SHA-256 同为 `9658d2d59fd49a5ca6d24649bfabd991c486ecefc6d1fb7a669308bb64e5e2ad`。
- 协调审计 **40 cases、failures=0**；16/16 transition samples 零文字重叠，84 条几何记录另存。零机制失败不等于手机布局通过：中文 390×844 下 Step 3 controls bottom **1061.625**，Steps 4／5 均 **1120.4375**；Step 4 caption top **922.265625**、document height **1204**。主线程实读中文手机终相图，步进控制落到 caption 后方且首屏不可见。
- 证据 `state/coord-1215-1140-review/voxt04-geometry.json`、`voxt04-coord/`、`voxt-transcript-run3.log`。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／模型／音频／辅助技术验证未运行。

## 2026-12-15 d · Voxt-04／Voxt-206：三步手机改成方形短版，步进控制回到首屏

- 范围：只改中文手机（≤600 px）的 Step 3／4／5 纵向布局；英文桌面与中文桌面的坐标、文案和机制未动。手机 viewBox 仍是 300 宽，高从 **550／600／600** 改为 **300／300／310**。
- 改法：Step 3 的草稿框缩成 250×175，文字和替换说明上移；Step 4 把波形、扫描柱和两行切分整体压进 300 高，手机柱高按 0.6 缩到最大约 28，Step 4／5 手机共用同一组切分行（`rowA=96`、`rowB=160`）；Step 4 的英文扫描标题在手机上改用 `SAMPLE 100 ms WINDOWS · SCAN FROM THE LIMIT`（中文仍写「代表性」），末相保留两行：`cut inside the 300 ms pause · 8.5–8.8 s` 和 `2 PIECES · EACH FITS THE 9-SECOND LIMIT`；Step 5 的合并条移到两行下方，阶段文字仍在同一框里替换。LoopProgress 徽标移到不压字的位置。英文／中文桌面坐标与文案未动。
- 纵向预算（`controls` 底边 = 首屏判定，view 844 高）：390 px 中文下 Step 3／4／5 由 **1061.625／1120.4375／1120.4375** 降到 **767.63／767.63／779.38**；360 px 全为 **760.81**；430 px 为 **807.63／807.63／820.72**。Step 4 caption top 由 922.27 降到 569.45。
- 不靠缩小字：可见 SVG 文字最低仍是 **11 CSS px**（LoopProgress 徽标），正文 `.detail` 在 390 px 为 12.94 CSS px；手机无文字重叠、无出界。
- 证据：`.bot/out/voxt04-geometry-probe/report.json`（360／390／430 中文＋390 英文，Step 3／4／5 终相＋Step 4 扫描相；12 case、4 个扫描相，脚本自身断言 `controlsBottom ≤ 844`、minFont ≥ 10、无重叠／出界，并断言 Step 4 保留停顿区间、两块都不超上限、扫描标题；失败即非零退出）；`.bot/out/voxt04-us35-audit/report.json`（40 case、`failures=0`，新增手机断言覆盖同三条 Step 4 文案；Step 4 末相两行柱与 Step 5 第 0 相逐柱同 x／同 y，join 转场 16/16 采样无重叠）。
- 硬门（本轮实跑，指定书）：`npm run build` **137 页**（lane 本地 `npm ci` 后的 `node_modules`，不再走协调 checkout 的符号链接）；`BOOK=voxt ONLY=4 transcript` **8 steps、0 flags**（transcript 无差分）；`BOOK=voxt ONLY=4 mobile` 360／390／430 **no layout breaks**；`BOOK=voxt ONLY=4 zh-check` all clear；`BOOK=voxt deep-check 4` ok；`BOOK=voxt ONLY=4 STEP=3|4|5 readability` 均 **0 mechanical problem**。
- 图像冷读：`.bot/out/voxt04-phone-coldread/coldread.json`（本机 Ollama `qwen2.5vl:7b`，temperature 0，读中文手机 Step 3／4／5 的扫描相与终相各 3 问）。Step 4 只复述出「在最后四分之一的安静处切开、两块每块不超过 9 秒」，数字是 `8.7／8.8／8.75／10／300 ms／50 ms`，**没有读出 8.5**；它的前后相比较把扫描相误说成已有两块、边界移动，与 p2 实际扫描相不符，记**失败／不充分**，不当 R6 证据。Step 5 复述出 `Good` 与 `morning.` 合成 `Good morning.`。局限：不是儿童或独立真人，把 `03 / 08` 误读成「第 3 章第 8 节」。
- 边界：R6 的动画节奏仍 **unrun**；#4／#5 有 VLM 旁证但非真人验收，且 Step 4 的早／终相比较已判失败。Voxt-04 与 Voxt-206 等协调复审再定关闭。

## 2026-12-17 作者返工（待协调固定复审）· Voxt-224：新增 Step 7「一次 prompt pass 核对猜测的 token」

**范围与编号：** Step 6 后新增验证步为 Step 7，原 Step 7「Final 失败时留住预览」改为 Step 8，原 Step 8「识别交出原话」改为 Step 9；本章由 8 步变 9 步。Ch.5／Ch.6 的「Ch. 4 Step 8」回指同步改为 Step 9；Step 1–6 内容未改。Step 5 只修手机 `PIECE 2` 标签左对齐，避开切点竖线（桌面不变）。

**机制与构造例：** Step 7 用构造的 prompt 加三个猜测 token `Good`、`morning`、`.` 演一次 prompt pass。target 在 prompt 之后、猜 1 之后、猜 2 之后分别选出 `Good`、`morning`、`!`；按顺序比较前两个对上（`accepted_count` 0→1→2），第三个选择 `!` 不等于猜测 `.` 是第一个 mismatch（首次对不上）。模型提交对上的前缀 `Good, morning`，按 `3 − 2 = 1` 截掉 1 个猜测位置（丢掉 `.`），再把 `accepted_count = 2` 处的 target 选择 `!` 作为下一 token 继续普通解码。R1 复述：「模型把 prompt 和三个猜测一起读一遍，留下开头对上的两个，丢掉第三个错字，再从模型自己选的感叹号继续。」来源：`qwen3_asr_transcriber.cpp:360-404`（公开 `sglang-omni@42b5b8cc1a`）、`realtime.cpp:194-216`、`dflash_draft.cpp:246-284,303-351`；同一核对也用于 DFlash prompt pass，之后每轮块核对同法。

**#3285 与覆盖矩阵：** #3285 的公开 DFlash 数字留在章级说明，按两个不同样本分开写：392 clips（5,225 s）、Apple M5/16 GiB 的 1.7B 8bit `57→189 tok/s`、0.6B 4bit `244→402 tok/s`，与另一样本 18 分钟单 chunk `30.4→34.6 s（0.88×）` 不合并；benchmark 表未绑定精确测量 SHA，不写成普遍提速，舞台不印实测吞吐。覆盖矩阵把 #3285 从 named only 移到 shown（theme 2），合计 **6 shown／92 named only／48 omitted**（146 主题成员／145 不同 PR，base 6/87/46）；`docs/plan-voxt.md` 与 `scripts/voxt-coverage-check.mjs` 同步，`node scripts/voxt-coverage-check.mjs` 通过。

**定向审计：** `.bot/out/speech-recognition-step7-audit.mjs` 与 `.bot/out/speech-recognition-step7-audit/report.json`：24 entries（en／zh × 桌面 1440／360／390／430 × direct／previous 全 7 相，另 en／zh × 四宽度 reduced-motion 终相）共 **120 states、16844 checks、0 failures**；8 个 deep drawer（en／zh × 四宽度）开合、焦点进入与回到按钮、`.deep-body`／页面 scrollWidth、KaTeX 与表格横溢均为 0；4 个真实 DOM 负控（accepted 文本、pick 文本、guess state、trim 文本）全部检出；17 张相位 PNG（en-desktop p0–p6、zh-390 p0–p6、zh-desktop p4–p6）截前截后相位一致。最低可见 SVG 字 **11.00 CSS px**，手机 controls 最大底边 **834.22 ≤ 844**。

**硬门：** `npm run build` **139 页**；`BOOK=voxt ONLY=4 transcript` **9 steps、0 flags**，连跑同 SHA-256 `cbe0cc8192698e9bc07bed128de6ab0d6a174c0556a00b7fa374b5a3ba566835`；readability 9 步 **0 mechanical problems**；`BOOK=voxt node scripts/deep-check.mjs 4` **ok (9 steps)**；`BOOK=voxt ONLY=4 node scripts/zh-check.mjs` **all clear**；`BOOK=voxt ONLY=4 node scripts/mobile.mjs …` 与 `ONLY=4 STEP=7 LANG=zh` 均 **no layout breaks at 360, 390, 430 px**；Ch.5／Ch.6／Ch.16 transcript 同步重生成；`git diff --check` 通过。

**评分与边界（作者自检，待协调固定复审）：** Step 7 作者自检易读 12/12、原十二项 24/24（#4/#5 以 DOM／几何审计为据，非人眼）、内容洞 0；本模型无图像输入，PNG 未目检、未声称视觉通过；真实儿童／真人冷读、真实 Voxt／模型／GPU／音频未运行。Voxt-224 保持开放待协调固定复审；按表序下一合格 P1 为 **Voxt-225**。

## 2026-12-17 复审修正 · Voxt-224（phone prefix 与 non-draft 范围）

**① 手机 accepted 卡片：** Step 7 phase 3 起（含 phase 4 mismatch 相）第一行固定从 `accepted_count` 推导前缀：phase 2 为 `Good`，phase 3／4／5／6 为 `Good, morning`；phase 4 第二行写 `stop at miss`／「停在错处」，phase 3 第二行为 `matched ✓`／「对上 ✓」，phase ≥5 为 `kept ✓`／「留下 ✓」。桌面 accepted 卡片 phase 4 也保留前缀 `Good, morning · stop at miss`／「Good, morning · 停在错处」，phase 3 中文改为 ASCII 逗号 `对上：Good, morning`。审计新增按相位对 accepted 卡片文本的前缀与状态断言（phase 0／1 不得出现 `Good`；phase 2 只能 `Good` 不得出现 `Good, morning`；phase 3／4／5／6 必须出现 `Good, morning`），并新增 `prefix-text-wrong` 负控（把卡片里的 `Good, morning` 改成 `Good`，被检出）。

**② non-draft 范围：** 舞台构造例明确标为 transcriber 的非 draft 分支：桌面 gloss 写 `constructed example · non-draft path · 1 word = 1 token`，手机写 `non-draft path · 1 word = 1 token`（中文 `非 draft 路径`）；footnote 写 `non-draft branch: qwen3_asr_transcriber.cpp:370-397 · DFlash prompt pass: dflash_draft.cpp:246-284`（手机 `non-draft · qwen3_asr_transcriber.cpp:370-397`）；phase 6 标题写 `non-draft: plain decode continues`／「非 draft：继续普通解码」（手机短版 `non-draft plain decode`／「非 draft 继续解码」）；手机 next 卡标签 `NEXT · non-draft`，桌面 next 卡标签 `NEXT TOKEN · NON-DRAFT`、phase 6 说明 `non-draft: plain decoding continues`／「非 draft：继续普通解码」。ARIA 明说走非 draft 分支、其后普通解码，以及 DFlash prompt pass 之后改为提出并核对块；双语 deep 同步（On the stage、公式说明、图上数说明、DFlash 段），MDX 出处同步。

**复审后审计与硬门（待协调固定复审）：** `.bot/out/speech-recognition-step7-audit.mjs` / `report.json` 更新为 **24 entries、120 states、17888 checks、0 failures、6 DOM 负控全检出**（新增 prefix 与 non-draft 标签负控）与 8 个 deep drawer（均无横溢）；最低字 11.00 CSS px、手机 controls 最大底边 834.22 ≤844。`npm run build` 139 页；`BOOK=voxt ONLY=4 transcript` 9 steps、0 flags，双跑同 SHA-256 `73c02612aef13744670959397b9318ae5e2cf9177f7947c2acf424aa12c266a3`；readability 9 步 0；deep-check 4 ok；zh-check all clear；`ONLY=4 mobile` 与 `ONLY=4 STEP=7 LANG=zh mobile` 三宽 no layout breaks；`node scripts/voxt-coverage-check.mjs` 通过；`git diff --check` 通过。`scripts/voxt-perf-check.mjs` 仍有既有 Layer 3 matrix 计数解析的 3 条失败（未改该脚本）。PNG 未目检，真实冷读与真实 Voxt 未运行；Voxt-224 保持开放，下一合格 P1 为 Voxt-225。

## 2026-12-17 复审修正（二）· Voxt-224（即提交顺序与 without DFlash 词义）

**① 立即提交与 phase 5 只截尾：** 按 pinned `qwen3_asr_transcriber.cpp:386-395`，`commit(guessed_ids[accepted_count])` 在 `while` 循环体内、`++accepted_count` 之前发生。舞台改为：phase 2 对上 `Good` 后立即提交（猜测 1 变橙、accepted 卡片显示 `committed: Good`／手机 `Good` + `committed ✓`，`accepted_count = 1`）；phase 3 对上 `morning` 后立即提交（猜测 1、2 变橙，卡片 `committed: Good, morning`／手机 `Good, morning` + `committed ✓`／`已提交 ✓`，`accepted_count = 2`）；phase 4 首个 mismatch `! ≠ .` 时两次提交保持橙色并一直可见，accepted 卡片保留前缀 `Good, morning` 并显示 `stop at miss`；phase 5 标题改为 `TRIM ONLY · drop unmatched suffix · 3 − 2 = 1 slot`，只截掉对不上的后缀并丢弃 `.`，不再写「提交前缀」。桌面 trim 副标题改为 `drop unmatched suffix`。双语 deep 的 compare／trim／formula／numbers 段与 MDX 出处同步改为「对上即提交、之后截尾」，不再描述先比较全部再提交。

**② 用 without DFlash 并解释与流式预览草稿的区别：** 全站舞台、ARIA、双语 deep 与 MDX 去掉 `non-draft`／「非 draft」字样。桌面写 `constructed example · without DFlash · 1 word = 1 token` 与 `DFlash = separate helper model that proposes token blocks, not the streaming preview draft`；手机写 `1 word = 1 token · without DFlash`、`DFlash = separate helper model proposing token blocks`、`not the streaming preview draft`（中文对应 `不用 DFlash`、`DFlash 是另一个辅助模型，提出 token 块`、`不是流式预览草稿`）。phase 6 写 `without DFlash: plain decode continues`／「不用 DFlash：继续普通解码」（手机 `without DFlash: plain decode`／「不用 DFlash 继续解码」）；桌面 next 卡 `NEXT TOKEN · WITHOUT DFLASH` 与 `without DFlash: plain decoding continues`；手机 next 卡第一行 `without DFlash`、第二行 phase 6 `plain decode`／「继续解码」。ARIA 说明 DFlash 是提出 token 块交给 target 核对的另一个辅助模型，不是第 3 步的流式预览草稿；双语 deep 明确区分 Steps 3／6 的 `draft` 与 DFlash 辅助模型，并保留 DFlash block proposal／verification 与 without DFlash 路径的差别；MDX 出处同步。修正时顺带把手机顶部多行的行距调到 13–15 单位（title 15、subtitle 30、gloss 45、DFlash 两行 58／71、phase 85），消除文字框重叠，并把手机 next 卡的 `?` 占位改为 `tok muted` 以避开标签。

**复审后审计与硬门（待协调固定复审）：** `.bot/out/speech-recognition-step7-audit.mjs` 的期望状态模型改为 p2 `kept,pending,pending`、p3 `kept,kept,pending`、p4 `kept,kept,miss`、p5／6 `kept,kept,dropped`；accepted 卡片逐相断言 phase 2 `committed: Good`、phase 3 `committed: Good, morning`、phase 4 前缀加 `stop at miss`、phase ≥5 保留；新增 `early-commit-missing` phase 3 负控（清掉两个早期提交状态并把 accepted 卡片 commit 文案改回 matched，检出 3 项）、`without-dflash-removed` 与 `dflash-explanation-removed` 负控，以及舞台／ARIA／deep 对 DFlash 辅助模型、提出 token 块、不是流式预览草稿的断言。最终 **24 entries、120 states、18800 checks、0 failures、8 DOM 负控全检出**，8 个 deep drawer 无横溢；最低可见 SVG 字 11.00 CSS px，手机 controls 最大底边 834.22 ≤844。`npm run build` 139 页；`BOOK=voxt ONLY=4 transcript` 9 steps、0 flags，双跑同 SHA-256 `1336fee5f474d701ad656f87dc353b7cc9eb830e7d0e698e414990ef2522e013`；readability 9 步 0；deep-check 4 ok；zh-check all clear；`ONLY=4 mobile` 与 `ONLY=4 STEP=7 LANG=zh mobile` 三宽 no layout breaks；`voxt-coverage` 通过（6 shown／92 named only／48 omitted）；`git diff --check` 通过。`node scripts/voxt-perf-check.mjs` 仍只报既有 Layer 3 matrix 计数解析的 3 条失败（shown 0≠6、named 0≠92、omitted 146≠48），未改该脚本；不写成全部检查绿灯。PNG 未目检，真实儿童冷读与真实 Voxt／模型／GPU／音频未运行。Voxt-224 保持开放，下一合格 P1 为 Voxt-225。
