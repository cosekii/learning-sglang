# 第 1 章评分卡 · The journey of one sentence

## 2026-12-18 协调质量复核 · Voxt-13 补充

- `voxt-1217-1603 C11` 补充 Step 3 的实际 transcription／paste 输出与同一结果记录；只补入仍开放的 **Voxt-13**，不新增 finding、不重开已关闭子范围。
- 不继承报告严重度、读者分数、动画 census、呈现结论或 EVAL 提议；真实儿童冷读和真实 Voxt／模型／GPU／session 验证未运行。证据 `state/coord-1218-0050-review/quality-intake.md`。

日期：2026-11-24。评分办法：`EVAL.md` 易读性 R1–R6 与原 12 项，每项 0 / 1 / 2。
材料：第 1 步截图位于 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-voxt-ch01-s01/`；第 2 步材料位于 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-voxt-ch01-s02/final/`；第 3 步最终截图位于 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-voxt-ch01-s03/final/`；第 4 步最终截图位于 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-voxt-ch01-s04/final/`。第 3、4 步检查日志分别位于对应材料目录的 `../final-checks/`。各步均有中英桌面图、360 px 中文手机图和中英深入讲解图，并附 transcript。冷读者没有编程前置知识。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 冷读者洞数 | 最差的两条 | 日期 |
|---|---:|---|---:|---:|---|---|
| 1 | 12 | 两次听写会拿到不同的标签，第一次的结果跟 A，第二次的结果跟 B，所以不会混在一起。 | 24 | 0 | — | 2026-11-23 |
| 2 | 12 | 我按一下键，这句话就挂着 A 标签，从声音变成文字，再把「嗯」去掉，最后显示出来并保存。 | 24 | 0 | — | 2026-11-23 |
| 3 | 12 | A 的字晚来了，就留在 A 的小窗里并保存，不会写进 B；B 的字才会到打字的位置或 B 的小窗里。 | 24（旧文案） | 0（旧文案） | 改版后视觉未复评 | 2026-11-24 |
| 4 | 12 | 取消 A 以后，后来才识别或整理出来的文字不会显示，保存记录里只会写着「A 已取消，结果文字为空」。 | 24（旧文案） | 0（旧文案） | 改版后视觉未复评 | 2026-11-24 |

**历史平均（2026-11-24，改版前文案）：24 / 24；最低：24；总洞数：0。** 本章现有六步，此表只覆盖第 1–4 步（第 5、6 步未在此表）。2026-12-05 第 3、4 步按 Voxt-63 改文案后，当前视觉 #4／#5 与截图 R6 仍未复评（unrun）；上表第 3、4 行的分数只作历史。

## 第 1 步冷读与检查

- 独立冷读一次通过：易读 **12 / 12**、原分 **24 / 24**、**0 洞**，R1–R6 均为 2。读者能从桌面和手机图说出两次听写、两个不同标签及结果的对应关系。
- 章首用「2 次听写怎样分开各自的结果？」提出问题。`session ID` 解释为「结果的标签」；A、B 是两个真实 session ID 的教学代称，2 是构造数量，不是 app 限制。R6 按静态终态评价。
- 源码基线为 `sglang-omni@34961b7df8fbd050d8e1e1bc9d82fbd165eb8566`。`Manager.Start` 取新 ID 见 `Voxt/internal/session/manager.go:193-215`；生产 ID 注入见 `Voxt/session_link.go:232-237`。深入讲解还区分录音 job 的 ID 与 ASR／LLM 回调绑定的 `run`，没有把隔离机制简化成只比较字符串。
- 最终图为 `voxt-ch01-s01-zh.png`、`voxt-ch01-s01-en.png`、`voxt-ch01-s01-phone-zh.png`、`voxt-ch01-s01-deep-zh.png`、`voxt-ch01-s01-deep-en.png`，均已打开检查。首页 `home-voxt-zh.png` 确认第四本书可进入。
- `build`、Voxt `transcript`、全章手机布局、中文手机字号硬门、`readability`、`deep-check 01`、`zh-check` 均通过。第 1 本第 1 步的 readability 与第 1 章 zh-check 回归通过；`transcript/01-inference.md` 前后 SHA-256 均为 `724a97db913e51c5bfd73a872d2b0700d2b9f679ed66d3be69889df348ea627f`。
- 未运行 Voxt 产品测试；本步行为依据公开源码与测试代码核对，网页硬门检查的是教程成品。

## 第 2 步冷读与检查

- 初次独立冷读为易读 **9 / 12**、原分折算 **19.6 / 24**、**4 洞**；补清 helper、整理前后、结果位置和历史内容后，复读为 **12 / 12**、**22 / 24**、**1 洞**。统一英文例句并补全中文脚注后，最终复核为易读 **12 / 12**、原分折算 **24 / 24**、**0 洞**，R1–R6 均为 2，没有必须修改的问题。
- 第 2 步只引入「一条带标签的完整路线」这一个新概念。图中用同一句话展示「嗯，你好 → 你好」和 `um, hi → Hi!`，说明整理前后；结果小窗的出现条件、成功听写及整理和历史已开启的前提都写在图内。
- 公开源码基线为 `sglang-omni@14014b833299c6158a5daa88e1e0740cf7efe606`，已核对 `origin/main` 正是此提交。路线依据 `Voxt/docs/architecture.md:245-277`；历史同时保存 `RawText` 与 `Result`，见 `Voxt/internal/session/run.go:446-460`；交付区分插入与答案卡，见同文件 `476-484`。
- 最终主图为 `voxt-ch01-s02-zh.png`、`voxt-ch01-s02-en.png`、`voxt-ch01-s02-phone-zh.png`，另有手机底部和中英深入讲解顶部、底部截图，均已打开检查。独立冷读只阅读三张主图和 transcript；深入讲解由主线程核对，冷读原分按其余 11 项折算。
- 最终 `build`、Voxt `transcript`、第 2 步 `readability`、中文手机字号硬门、全章中英手机布局、`deep-check 01`、`zh-check` 均通过，日志与截图同目录。本地目标页返回 HTTP 200。
- 未运行动画播放测试或 Voxt 产品测试；R6 按静态终态评价，行为依据公开源码核对，网页硬门检查的是教程成品。

## 第 3 步冷读与检查（2026-11-24，改版前记录）

- 本节是 2026-11-24 旧文案的冷读与截图记录，只作历史。2026-12-05 按 Voxt-63 改版后只重跑了机械门；当前视觉 #4／#5 与截图 R6 未复评（unrun）。当前文案的 R1 是「改写答案 A 的字晚来了，留在自己的小窗并保存，不写进 B；B 这次听写的字才到打字位置或 B 的小窗」。
- 初次独立冷读指出 **2 洞**：A 的去向和「当前小窗」与第 2 步的关系。首次完整评分为易读 **9 / 12**、原项 **17 / 22**、**3 洞**。改用「保存记录」「打字位置」并补全二选一条件和成功前提后，复读为易读 **11 / 12**、#1–#9 与 #11 **20 / 20**、**0 洞**；桌面长脚注拆成三句后，最终为易读 **12 / 12**、原分 **24 / 24**、**0 洞**，R1–R6 均为 2。原分由冷读 20 分加主线程核对的 #10、#12 各 2 分组成。
- 本步只引入「晚到的结果不写进后来的 session」这一个新概念。A、B 沿用前两步的教学代称，但本步另起一个新构造例：A 是还在整理时让到后台的改写答案，B 是新听写；第 2 步的 A 是已经结束的听写，`Manager.Background` 不收听写，不能移回后台。2026-12-05 按 Voxt-63 修正，原先沿用第 2 步的成功听写前提与源码矛盾。本步没有耗时或性能数字，先后箭头表示构造的到达顺序。
- 第 3 步深入讲解现用基线 `sglang-omni@72b14280de`（`origin/main`）：`Manager.Background` 的改写／翻译类型门见 `Voxt/internal/session/manager.go:247-262`，更新闸门见 `371-415`，`Manager.end` 见 `420-457`，历史见 `Voxt/internal/session/run.go:515-530`。旧基线 `48ee40b2` 的 `Background` 还没有类型门（只查身份、`Composing`、后台槽为空），`2659ce5b5f` 才加上；deep 已写这段版本桥。主图只讲 B 的当前结果，没有把后台 A 说成一律丢弃。
- 深入讲解具备一句话、图上内容、公式与符号来源、代入表、接下来和源码出处；主线程核对为原第 12 项 **2 / 2**。中英深入讲解顶部、底部截图（旧文案）均已打开检查；2026-12-05 改版后未复评。
- 最终 `build`、Voxt `transcript`、第 3 步 `readability`、中文手机字号硬门、全章中英手机布局、`deep-check 01`、`zh-check` 均通过。中英桌面、360 px 中文手机顶部和底部截图（旧文案）均已打开检查；本地目标页返回 HTTP 200。最终日志位于 `final-checks/`。2026-12-05 改版后未复评视觉。
- 本轮全站手机检查在 360、390、430 px 无布局破坏，另有 **588** 个非阻断小字审计项，日志为 `checks/mobile-full.log`；后续改动只涉及本章，最终全章三种宽度检查再次通过。
- 未运行动画播放测试或 Voxt 产品测试；R6 按静态终态评价，网页硬门检查的是教程成品。

## 第 4 步冷读与检查（2026-11-24，改版前记录）

- 本节是 2026-11-24 旧文案的冷读与截图记录，只作历史。2026-12-05 第 4 步改成「另一个新例子，A 是听写」；当前视觉 #4／#5 与截图 R6 未复评（unrun）。当前文案的 R1 是「听写 A 被取消后，晚到的识别或整理结果都不显示，保存记录写着 A 已取消、结果文字为空」。

- 初次独立冷读为易读 **12 / 12**、原项 **17 / 20**、**1 洞**：「录音也够长」没有解释，手机省略「结果」产生歧义，结尾问题缺少图上锚点。随后删掉主图的录音长度前提，补出「你按取消键」，把手机文案改为「没有晚到的结果」，并将结尾改为「哪个程序接收取消键？」；中文 caption 同步缩短，避免拆词。最终独立复读为易读 **12 / 12**、原项 **20 / 20**、**0 洞**，R1–R6 均为 2；加上主线程核对的 #10、#12 各 2 分，原分 **24 / 24**。
- 本步只引入「取消进行中的听写」这一个新概念。左右两条迟到路线分别来自识别和整理，红叉表示不进入打字位置或结果小窗；保存记录标记 A 已取消，最终 `Result` 为空。主图只说本例有保存记录，最小录音长度条件留在深入讲解。
- 公开源码基线为 `sglang-omni@48ee40b2563492de95efc952a0c7470db087d8a9`。提交前 `origin/main` 前进到 `e90af0b9ca88bcae1d2710b8ab044a95d47898d8`，本步引用的 session 源码和测试与该基线无差异。`Manager.Cancel` 见 `Voxt/internal/session/manager.go:256-289`；识别后的取消检查见 `Voxt/internal/session/run_listen.go:397-417`；整理后的取消检查见 `Voxt/internal/session/cleanup.go:35-77`；取消结束和历史写入见 `Voxt/internal/session/run.go:398-414,446-460,510-529`；`Voxt/internal/session/session_test.go:294-344` 覆盖录音、识别和整理时的取消。
- 深入讲解具备一句话、图上内容、公式与符号来源、两种情况代入、接下来和源码出处；主线程核对为原第 10、12 项各 **2 / 2**。整理阶段取消时 `RawText` 可保留识别原话，没有把空 `Result` 错写成识别原话也为空。
- 最终 `build`、Voxt `transcript`、第 4 步 `readability`、本章三种手机宽度、中文手机字号硬门、`deep-check 01`、`zh-check` 均通过。中英桌面、360 px 中文手机顶部和底部及中英深入讲解顶部、底部截图均已打开检查；本地目标页返回 HTTP 200，最终日志位于 `final-checks/`。
- 未运行动画播放测试或 Voxt 产品测试；R6 按静态终态评价，行为依据公开源码和测试代码核对，网页硬门检查的是教程成品。

## 2026-12-05 改版后的检查（Voxt-63 收尾）

- 改版只改 Step 3 的例型与 Step 4 的新例标识；文本机械门与动画矩阵已重跑。视觉 #4／#5 与截图 R6 仍未复评（unrun），因为本轮模型与复审都收到 `NO_IMAGE_INPUT`，不把 DOM 或 mobile 当视觉通过。
- `npm run build` **97 页**；`BOOK=voxt ONLY=1 node scripts/transcript.mjs http://localhost:4324/learning-sglang` 6 步 0 flag；`readability` 6 步 0 机械问题；`deep-check 1` ok；`zh-check 1` all clear；`mobile.mjs` 全章与 Steps 3／4 中文在 360／390／430 px 均 no layout breaks。
- `.bot/out/voxt63-matrix.mjs`：English desktop、中文 desktop、中文 390 三视口 × Steps 3／4 × `?step=N` 直开与「前一步→ArrowRight」两入口 = **12 runs**；每组采 phase 0 与末相 7，可见文字不同。Step 3 末相含 `A ≠ B`／`B = B`／例型标签；Step 4 末相含 `A = CANCELLED`（中文 `A = 已取消`）、`SAVED RECORD`（`保存记录`）与 `New example`（`新例子`）；`failures=[]`。这是 DOM 状态证据，不替代视觉冷读。

## 2026-12-15 Voxt-184 第一段（第 2／4／5 步的 run 字段与取消记录）

- 来源：协调 `review.md` 的 **Voxt-184（P1，one-dictation 全章对象身份、状态、启动与取消机制断裂）**。本轮只做其中三段可独立验收的部分，其余（四行 Start 规则与章末回收的桥上说明）留待下次，不把全章记成完成。
- **第 2 步**：舞台的两站各写同一个 run 的一段文字——`SOUND → WORDS` 标 `→ RawText`，`TIDY WORDS` 标 `→ Result`，`SAVE TEXT` 写 `RawText + Result` 与 `→ both kept`；caption 改成「两站各写它的一段文字：先听到的，再最后的」。依据 `run_listen.go:557`（识别返回后写 `s.Raw`）与 `run.go:381`（交付时写 `s.Result`）、`run.go:521-530`（`keep` 把两者写进同一条 `Entry`）。
- **第 4 步**：保存记录从只写「结果为空」改成两行情形：`recognizing: RawText empty` 与 `tidying: RawText “um, hi”`，脚注写明两种情形 `Result` 都空。依据同上的赋值点与 `endCancelled`（`run.go:470-489`）：取消时不写 `Result`；识别中取消在写 `Raw` 之前返回，所以 `RawText` 也空。
- **第 5 步**：标题下加一行「A 的 ID 不变；下面每个名字是它的状态」，手机改为 `ID 一直是 A；名字是状态`，把 session ID 与 state 分开。
- **机械门（本地 `npm ci`，dev 4324）**：`npm run build` **137 页**；`BOOK=voxt ONLY=1 node scripts/transcript.mjs http://localhost:4324/learning-sglang` 6 步 **0 flag**；`mobile.mjs` 全章与中文 Steps 2／4／5 在 360／390／430 px **no layout breaks**；`readability` 6 步 **0 机械问题**；`BOOK=voxt node scripts/deep-check.mjs 01` ok；`zh-check` all clear。
- **几何与两态证据**：`.bot/out/voxt184/geometry.mjs` 在 en／zh 桌面与 390 px × Steps 2／4／5 均为 **0 文字交叠、0 出界、0 页面横溢**；新文字落在各自卡片内，最窄余量桌面 **7.4**、中文 390 **6.4** CSS px。`.bot/out/voxt184/states2.mjs` 记录每步 phase 0 与末相的可见文字差集，新增行（`→ RawText`、`→ Result`、`→ both kept`、两行 `RawText` 记录）只在末相出现。
- **未跑**：本模型无图像输入，PNG 未目检；易读分 R1–R6、12 项分、真实儿童冷读均 **unrun**，本章不记分提升，Voxt-184 保持开放。

## 2026-12-15 协调固定复审 `81e588bdedd6`（含 scoped ancestor `097b152f`） · Voxt-184 Steps 2／4／5

**Steps 2／4／5 与各自相邻接缝均 scoped NO-GO：易读各 12/12，原十二项各 23/24，内容洞各 0，最终显示洞各 1。** 三步的 run 字段、取消记录和 ID／state 区分子项已通过；共享中文手机首屏问题新增 **Voxt-209（P2）**。Voxt-184 未覆盖的四行 Start 规则与章末回收子项继续保持开放，不扩全章。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 2 | 12 | 同一条 run 先保存听到的原话，再保存整理后的结果，两段都留下。 | 23 | 0 / 1 |
| 4 | 12 | 取消后 `Result` 都为空；识别还没完成时 `RawText` 也为空，整理中取消则保留已识别的原话。 | 23 | 0 / 1 |
| 5 | 12 | A 的 session ID 一直不变，下面换的是它的状态名字。 | 23 | 0 / 1 |

- 固定 build **137 页**；transcript 双跑均 **6 steps、0 flags**，SHA-256 同为 `47ee2e703b5243bc958ceef024d005cd971de5c91bc8a1b634333d0e41e7dec3`；全章 mobile、readability、deep-check、zh-check 全过。
- 修正后的最终审计 **15 entries、30 states**。桌面相位、字号、文字交叠与横溢通过；中文 390×844 的 direct／previous 入口均把 controls 挤出首屏：Steps 2／4 最大底边 **1167.46875**，Step 5 为 **1214.515625**。三条旧 `missing 两种情形` 是审计没有纳入 SVG 外 caption 且未使用实际手机文案造成的误报，已剔除，不计内容洞。
- 代表桌面、手机和 deep 实图已目检。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1711-review/fixed-review.md`、`voxt184-audit/report.json`。

## 2026-12-15 Voxt-184 第二段（第 6 步四行 Start 规则与第 7 步章末回收）

- 来源：协调 review 余下的两项「四行 Start 规则」与「章末回收」。本轮把第 6 步从两面板改成四行 Start 结果表，并新增第 7 步把本章四道检查收成回顾；整章 6→7 步。
- **第 6 步四行**：有 session 在跑 → `refused · ErrBusy`；后台有答案 + 不带卡片的开始（普通听写或关掉答案卡的翻译）→ `starts B`；后台有答案 + 要自己卡片的开始（Try／改写／开卡翻译／重试）→ `refused · ErrBusy`；什么都没在跑 → `starts`。脚注定义卡片与 `ErrBusy`，故意保留 `Manager.Start` 的两道检查而不画 app 外壳。依据 `manager.go:202-214` 的两道 `ErrBusy` 检查、`Background` `manager.go:251-268`、外壳 `session_control.go:105-116`；把旧表的「非听写」改为「要自己卡片」，与 `cardless = Transcribe || Translate(ShowCard off)` 一致。
- **第 7 步回顾**：四张卡片收口——新标签（`A ≠ B`）、同一个 run（晚到 A 不写进 B）、取消（`Result` 空）、只有一个在跑（`Start = ErrBusy`）；末条带子「A 的留在 A、B 的留在 B」回答第 1 步的问题；脚注提出下一章问题「一个按键怎样变成 Go app 读到的消息」，与 Ch.2 Step 1 对齐。
- **机械门（本地 `npm ci`，dev 4324）**：`npm run build` **137 页**；`BOOK=voxt ONLY=1 transcript` **7 步 0 flag**；全章 `mobile` 与中文 Steps 6／7 在 360／390／430 px **no layout breaks**；`readability` 7 步 **0 机械问题**；`BOOK=voxt deep-check 01` ok（7 steps）；`zh-check` all clear。
- **几何与两态**：`.bot/out/voxt184b/matrix.mjs` 覆盖 en／zh 1440 与 zh 360／390／430、en 390 × Steps 6／7 × 全部相位 = **60 states，0 文字交叠、0 出界**；桌面内容最小字号约 **13 CSS px**（`loops` 徽标按设计 11）。`.bot/out/voxt184b/phases.mjs` 显示末相比首相多出四行规则（Step 6）与四张回顾卡（Step 7），是逐相揭示，不是整景淡入。
- **手机首屏**：Step 6 中文 390 controls 底边 **838.19 ≤ 844**，360 为 **824.27**，430 为 **886.19**；Step 7 为 **885.38／871.45／933.38**，英文 390 为 **907.45**。与既有 Voxt-209（Steps 2／4／5）同根，属本章手机纵向问题，P2；本单元的 Start／回收内容已上台。
- **未跑**：本模型无图像输入，PNG 未目检；R1–R6、12 项分、真实儿童冷读均 **unrun**，不记分提升；Voxt-184 是否关闭交协调复审。

## 2026-12-15 Voxt-184 第二段 rev2（复审五条：真实门动画、源固定、措辞与手机预算）

上一节的四行表「逐相揭示」被协调复审判为不构成机制动画，翻译措辞、Step 7 措辞、基线与手机预算也各有问题。本轮按复审逐条整改；上一节的分数与几何数值作废，只作历史。

- **源固定与版本桥（复审 1）**：Step 6 改为固定当前 main `0dbcbd88e41487468cd087b77093fc34f1cc0d5b`。旧固定 `7b2818129` 的后台检查是 `req.Kind != KindTranscribe || req.Try`（当时的 `manager.go:204`），只允许普通听写在后台答案旁开始；`0dbcbd88e` 加上 `cardless := Transcribe || Translate && !ShowCard`（`manager.go:206`）。双语深讲新增版本桥并列两条规则与 commit；MDX 基线行同步为 Step 5 `7b2818129`、Step 6 `0dbcbd88e`。外壳引用从已 404 的 `Voxt/session_control.go` 改为 `Voxt/app/session_control.go:89-134,255` 与 `Voxt/app/session_background.go:22,33`，并更正 `manager.go:204-214`、`session.go:348-349,272`、`background_test.go:26-71,77-111`。
- **措辞（复审 2／3）**：第 6 步「要自己卡片」那行改成 `Try, rewrite, card-on Translate, retry`（中文「Try、改写、开着答案卡的翻译、重试」），与「不带卡片 = 普通听写或关掉答案卡的翻译」不再冲突。第 7 步改成「每次成功开始生成新的 ID」与「Start 立即拒绝」（不是等）；ARIA、双语深讲、transcript 同步。
- **真实门动画（复审 4）**：第 6、7 步都改成同一张记录卡随相位改变字段值与门的答案（`[data-card]`），下方另放静态的四行参考（四个情况／四道检查，始终可见，不是动画）。`PHASE_COUNTS` 6／7 各为 4。`.bot/out/voxt184b/audit.mjs` 在 6 个视口 × 2 入口（direct、previous-ArrowRight）× Steps 6／7 上采 phase 0 与末相，断言同一 `[data-card]` 文本变化：**24 组 cardChanged 全 true**，0 文字交叠、0 出界。
- **手机预算（复审 5）**：第 6 步手机 H 280、第 7 步 H 250，并把静态参考留在桌面（手机只留动画卡，属 EVAL 允许的同屏对象减少）。同一 `audit.mjs` 加 controls 底边断言：**中文 360／390／430 与英文 390 的 Steps 6／7 全部 ≤ 844**，最大为 zh-430 Step 7 **789.34**、zh-430 Step 6 **781.44**、en-390 Step 7 **778.08**。
- **文本冷读（非儿童、非图像）**：qwen3:4b-instruct 只读 Steps 6／7 的 caption 与台上文字。修订前它把「后台有答案 + 普通听写」误判为拒绝；把字段改成 `FOREGROUND SESSION`、行条件写「没有前台 session」后，Q1 答对（普通听写开始、改写被拒），Q3 答对（立即拒绝、`ErrBusy`），Q2 能指出「同一个 run」是原因，但四道检查顺序仍有一处把 ONE LIVE 提前（模型弱点；台上表格顺序正确）。原答在 `.bot/out/voxt184b/coldread.txt`、`coldread2.txt`。
- **机械门（dev 4324）**：`npm run build` 137；`BOOK=voxt ONLY=1 transcript` 7 步 0 flag；全章 `mobile` 与中文 Steps 6／7 三宽 no layout breaks；`readability` 7 步 0 机械问题；`deep-check 01` ok（7 steps）；`zh-check` all clear。
- **未跑（不记完成）**：本模型无图像输入，PNG 未目检；真实儿童冷读、R6 与视觉 #4／#5 未评；真实 Voxt／模型／GPU 未跑。R1 只能给作者自拟句，不能当儿童冷读。Voxt-184 关闭与否交协调复审。
- **证据**：`.bot/out/voxt184b/audit.mjs`、`audit.json`、`s6|s7-*-*.png`、`coldread2.txt`。

## 2026-12-15 Voxt-184 第二段 rev3（复审：反规则、真门、事件 recap、手机规则）

复审指出 rev2 仍有四类问题，rev2 的措辞与证据作废，保留历史。

- **反规则与引用**：`voxt-one-dictation.zh.md` 把 `(!cardless || req.Try)` 写反，已改为「新请求需要自己的卡片（不是不带卡片）、或者带着 `Try` → `ErrBusy`」。`en.md:310`／`zh.md:310` 的 `session_control.go:105-116` 改钉 `app/session_control.go:105-114`。rev1 的 `session_control.go:105-116`／`manager.go:202-214`／`background_test.go:25-56,88-101` 由 rev2/rev3 的 `app/…` 与 `0dbcbd88e` 行号取代。
- **Step 6 真门**：去掉镜像结果卡与常显的四条答案；四个请求 S1–S4 各有固定输入，门依次回答，每个答案从 `检查中…` 到最终结果（phase 2i pending、2i+1 final，之前为 `—`）。`PHASE_COUNTS[5]=8`。
- **Step 7 事件 recap**：不再让一张「A 晚到结果」卡穿过四道无关规则；按事件分组——一次开始到达（新标签、一个在跑的门）与一个结果到达（同一个 run、取消）；每张卡自己的检查 pending→final。`PHASE_COUNTS[6]=8`。
- **手机去删机制**：手机 Step 7 保留每条完整规则（`.rule-small` 10px），Step 6 保留压缩后的输入；不再只留检查名和结果。
- **审计**：`.bot/out/voxt184b/audit.mjs` 在 en1440／zh1440／zh390／en390 × direct（前三者加 previous）× Steps 6／7 采 8 个相位，逐行断言：输入全相位不变、phase 2i 为 pending、2i+1 等于最终、phase<2i 为 `—`、最终答案不在更早相位出现；并断言 zh/en 桌面与 390 手机最终答案逐行相同、输入非空；controls ≤844。结果 **18 cases、0 failures**。逐相序列例（en1440 Step6）：p0 `[pending,—,—,—]` → p1 `[refused,—,—,—]` → … → p7 `[refused, starts B, refused, starts]`。
- **手机预算**：zh-390 Step6 controls **791.14**、Step7 **803.05**；zh-360／430 与 en-390 均 ≤ 844。
- **冷读**：coldread3 只读 Steps 6／7。Q1 按事件分组正确（开始→ONE LIVE、结果→SAME RUN），未再把四道串成流水线，但只点出两道；Q2 普通听写开始、改写被拒；Q3 立即拒绝、`ErrBusy`。原答 `.bot/out/voxt184b/coldread3.txt`。
- **机械门（dev 4324）**：build 137；transcript 7 步 0 flag；mobile 全章与中文 6／7 三宽；readability 7 步 0；deep-check ok；zh-check all clear。
- **未跑**：PNG 目检、真实儿童冷读、R6／视觉 #4/#5、真实 Voxt／模型／GPU。Voxt-184 关闭与否交协调复审。
- **证据**：`.bot/out/voxt184b/audit.mjs`、`audit.json`、`coldread3.txt`。

## 2026-12-15 协调固定复审 `7fdfa2072bf7` · Voxt-184 Steps 6／7

**Steps 6／7 与各自相邻接缝均 scoped NO-GO：易读各 11/12，原十二项各 22/24，内容洞各 2。** Step 6 另有 **1 个中间相显示洞**，Step 7 为 **0 显示洞**。Voxt-184 的四行 Start 规则与章末回收继续保持开放，不扩其他步或全章；后续 rev3 不反向改变本固定版 verdict。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 6 | 11 | 前面有没有人、后台有没有答案、这次要不要卡片，会决定新请求是开始还是被挡下。 | 22 | 2 / 1（中间相） |
| 7 | 11 | 新开始和晚到结果都要对照自己的记录，不能写错地方。 | 22 | 2 / 0 |

- Step 6 把 `Try` 错归为「要自己卡片」：公开实现的 Start 拒绝条件是 `(!cardless || req.Try)`，`Try` 有独立分支，且 `cleanup.go:121` 用 `!r.req.Try` 抑制 Transcribe 卡片。中文 deep 第 318 行又把该条件写反；英文对应段正确。R3 因 `Try` 的机制解释错误记 1。
- Step 7 让同一张晚到结果卡穿过 Start 事件与结果事件的四道检查，混淆每道检查的作用对象；回收也未完整交代后台答案存活时 cardless、非 `Try` 的例外。R1 因事件对象无法稳定分辨记 1。
- 固定 build **137 页**；transcript 双跑均 **7 steps、0 flags** 且 SHA-256 相同；Steps 6／7 readability、整章 deep-check、zh-check、英中三宽 mobile 全过。
- 独立审计 **20 cases／80 stage states／6 个 case-level failures**：Step 6 中文 390 direct／previous 各 p2，英文 390 direct／previous 各 p1／p2，中文 360 direct p2，中文 430 direct p2 的长条件文本越出 SVG。溢出相实图已补拍并目检；Step 7 和桌面 case 无 problems，controls 均未超过 844。新增 **Voxt-210（P2）**，与 Voxt-209 的首屏纵向问题分开。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1850-review/fixed-review.md`、`audit/audit.json`、`audit/s6-zh-390-direct-p2.png`。
