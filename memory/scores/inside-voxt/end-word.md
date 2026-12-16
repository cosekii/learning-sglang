# 第 28 章评分卡 · Stopping by saying a word（说一句就停）

日期：2026-12-05。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

> **状态：`ready: false`（草稿；Voxt-164 记阻塞：缺图像复审）。** 本模型 `Read` PNG 返回 `this model does not support image input`，无法做 #4／#5 与视觉 R6 的截图冷读；本章在目录里按草稿登记，等有图像能力的复审者看过四步的 early／final 图后再决定是否 `ready`。下面的机械门、DOM 状态和几何结果是在临时 `ready: true` 树上跑的；最终树只把 roster 标志改回 `false`，组件、deep、MDX、transcript 与跑门时一致（transcript 在 `ready:true` 树上生成，内容不依赖该标志）。

材料：`src/components/voxt/EndWord.svelte`、双语 `src/deep/voxt-end-word.{en,zh}.md`、`src/pages/voxt/ch/end-word.mdx`、`transcript/voxt/end-word.md`、审计 `.bot/out/end-word-audit/report.json`（2026-12-15 重建：第 4 步 7 个 case + 3 个视口的相位序列）。

## 易读 R1–R6

| 步 | R1 小学生复述 | R1–R5（文本） | R6（DOM 机制） | #4／#5 | 文本洞 | 日期 |
|---|---|---|---|---|---|---|
| 1 | 说一个选好的词在最后，再停一下，录音就自己停；按停止键和自己停，最后都会去掉这个词，只是自己停那条路不用按键。 | 10/10 | unrun（旧证据缺失） | unrun | 0 | 2026-12-05 |
| 2 | 词要在最末尾、单独出现；夹在更长的词里，或者前面没有空格标点，就不算。 | 10/10 | unrun（旧证据缺失） | unrun | 0 | 2026-12-05 |
| 3 | 词到了末尾还要等一秒；这一秒里又说了新词就重新等，满一秒才停。 | 10/10 | unrun（旧证据缺失） | unrun | 0 | 2026-12-05 |
| 4 | 流式的模型会把结束词和前面的标点从结果和重试里去掉；停止后才读整段的模型没有实时文字，所以设置不显示，词留在结果里。 | 10/10 | 2/2（机制）· 视觉 unrun | unrun | 0 | 2026-12-05（2026-12-15 复核） |

## 原 12 项（0 / 1 / 2）

原 #4 与 #5 需要看图，标 **unrun**；其余十项按当前树给出作者分。

| 步 | #1 | #2 | #3 | #4 | #5 | #6 | #7 | #8 | #9 | #10 | #11 | #12 | 已判十项 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 1 | 19/20 |
| 2 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 1 | 19/20 |
| 3 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 1 | 19/20 |
| 4 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 1 | 19/20 |

- **#1 = 2**：第一步把「按停止键」和「说在最后再停一秒」放在同一句录音上对照；两条路最后都去词，区别只在要不要按键，读者能看出它解决的是「手不方便按停止键」。数字有 `1 s`，但这一章的动机不是省时间或省内存，没有编造更大的代价。2026-12-05 按 Voxt-73 修正：原先「按停止键留下词」与源码矛盾，已改成两条路最终都去词。
- **#2 = 2**：`over`、`equalFold` 的忽略大小写、分隔符（空格、标点、符号）都在第一次出现的行里解释；`DefaultEndWordPause` 在 Step 3 展开成「一秒」。
- **#3 = 2**：1 秒来自 `DefaultEndWordPause`（`session.go:381`）；例子句子来自公开测试表；每个判定行下的原因就是规则本身。
- **#10 = 2**：设置、匹配、计时、去词、只对实时模型生效都有 `文件:行号`；构造的字幕和真实的规则在 MDX 与 deep 里分开写。
- **#12 = 1（先记）**：deep 的 `On the stage` 按实际舞台写了设置、两条停止路、五行判定、时间轴和两块模型面板；但仍缺一次独立的逐句冷读，冷读后再评 2。
- **#3、#6–#9、#11 = 2**：Step 1 是同尺对照；Step 2 是规则枚举；Step 3 是同一对象的时间轴；Step 4 是流式／上传型的同输入对照；caption 无修辞；中文保留 `over`、`EqualFold`、`Retry` 等术语。
- **#4／#5 unrun**：需要图像能力的复审看 early／final 图；DOM 状态不能代替。

## 2026-12-15 复核（Voxt-164，第 4 步）

- **问题**：caption 的 `A model that reads only after the stop never sees it.`／「只在停止后才读的模型根本看不到它。」与同屏 `hello world, over.` 保留结束词矛盾，也和 aria 的「没有实时文字，所以设置隐藏、真实的 over 留在文字里」不一致。停录后上传型模型确实会读到音频转出的文字，只是没有实时文字可匹配。
- **修法**：caption 改为 `A batch model has no live text; its setting hides and the word stays.`／「停止后才读的模型没有实时文字，设置不显示，词会留着。」与 aria（`EndWord.svelte:39-40`）和舞台（`:293-301`、`:317-324` 的 `hidden: no live text` 与 `result keeps it`）一致。deep 中英的「一句话」同步收窄：`has no live text, so its setting is hidden and the word stays`／「没有实时文字，所以这一行不显示，词会留在结果里」。MDX 第 4 步原文本来就写「nothing is stripped and the settings row is not built」，未改。
- **重评（第 4 步）**：R1 改为「流式的模型会把结束词和前面的标点从结果和重试里去掉；停止后才读整段的模型没有实时文字，所以设置不显示，词留在结果里。」；R2–R5 保持 **10/10**（本步仍只讲「去哪里掉、谁不去掉」一件事；`live text` 在本步 aria 与前面第 3 步已出现；caption 英文 14＋14 词、中文通过句长门）；**R6 只记机制部分**：本轮重建的审计证明 early（phase 0）四个对象全是 `—`、final（phase 5）分别取到 `hello world`／`hello world`／`hidden: no live text`／`hello world, over.`，但「一次只动一样、节奏看得清」仍只能目视，视觉 R6 与 #4／#5 直到有图像输入的复审前都记 **unrun**。文本洞 **0**。
- **章首 hook（同日补）**：`src/voxt/chapters.ts:42` 的 en/zh hook 收窄为 `a live model stops and drops it; a batch model keeps it`／「实时模型停下去词，上传型模型留着它」，`transcript/voxt/end-word.md:3` 同步；旧句「这个词不留在文字里」与第 4 步上传型结果矛盾。
- **硬门（`ready:false` 章；`dev 4335`；roster 临时放行 `ONLY`，已还原）**：构建用 `.astro-verify.config.mjs`（cacheDir 在 TMPDIR、`fs.strict=false`，已删除）跑 `npx astro build --config …` **137 页**；plain `npm run build` 在本树会因链接的 `node_modules/.vite` 报 EPERM；plain `BOOK=voxt node scripts/deep-check.mjs 28` 报 `no ready chapters matched`，须配合临时 roster。`BOOK=voxt ONLY=28` transcript **4 步无 flag**；`STEP=4 readability` **ok、0 问题**；`deep-check 28` **ok（4 steps）**；`zh-check ONLY=28` **all clear**；`ONLY=28 STEP=4 LANG=zh` 与 `ONLY=28` mobile **360/390/430 no breaks**。
- **deep 首句与第 3 步 Next（同日补）**：deep 中英的第一节「一句话」不再无条件说「这个词不会留在文字里」，改为「流式模型的文字会去掉；只在停止后才读的模型会留着（第 4 步）」；第 3 步末尾的 Next 同样收窄，并给上传型例外。第 1 步的对照句也限定为「这一步画的流式模型」。
- **截图与阻塞**：本轮审计重拍了 13 张早／终相图（`.bot/out/end-word-audit/s4-*.png`，见下节），未目检；`general` 子代理再次返回 `NO_IMAGE_INPUT`。**本章仍 `ready:false`，Voxt-164 记阻塞（缺图像复审），不按已完成的 EVAL 评估记账。**

## 机制动画证据（EVAL §6，2026-12-15 重建）

- **旧证据缺失**：上一版引用的 `.bot/out/end-word-audit.mjs` 与 `.bot/out/end-word-audit/report.json` 在本 checkout 与 `origin/tutorials` 都不存在，28 组、0 失败与 10.25 px 的说法无法复现；上一版 R6=2/2 因此没有可复核依据。Step 1–3 的旧证据仍缺，**上表第 1–3 步的 R6 改为 unrun，本章不能按 ready 验收**。
- **本轮重建（第 4 步）**：`.bot/out/end-word-audit.mjs`（已提交）跑 English 1440、中文 1440、中文 390 × 直开 `?step=4` 与「第 3 步→ArrowRight」两条入口，外加中文 390 reduced-motion 终相，共 **7 个 case**，每组采 phase 0（early）与 phase 5（final）两个状态，`report.json` 记全部对象值，`failures=[]`。
- 断言：early 的 `streamResult`／`retry`／设置行／上传型结果四个对象都读 `—`；final 分别读 `hello world`／`hello world`／`hidden: no live text`（中文 `不显示：没有实时文字`）／`hello world, over.`；两条入口一致；reduced 终相同值；终相无文字重叠、无出 SVG 边界；aria 含第 4 步的两种模型说明。
- **相位序列（第 4 步直开，三个视口各一条）**：采样整圈直到 phase 0–5 都出现，逐个记录四个对象的值。实测三视口都是每相只多一个对象：phase 1 流式结果 `—→hello world`；phase 2 重试 `—→hello world`；phase 3 设置行 `—→hidden: no live text`／`—→不显示：没有实时文字`；phase 4 上传型结果 `—→hello world, over.`；phase 5 与 phase 4 相同。这只能证明「每次只多一个对象」，**不能证明节奏看得清**。
- **退出码与负控**：审计在 `failures.length > 0` 时设 `process.exitCode = 1`。`NEGATIVE=1` 把 early 期望改成 `hello world` 后重跑，rc=**1**（四类 early 断言失败）；正常跑 rc=**0**、7 case、`failures=[]`。
- 每组另存 early／final PNG（13 张，`.bot/out/end-word-audit/`），供有图像输入的复审看 R6 的节奏与 #4／#5。

## deep drawer 矩阵

- **2026-12-05 的 28 组 drawer 矩阵没有可复核 artifact**（`git ls-files` 里没有 drawer 结果），本轮提交的审计也不含 drawer 检查。因此 deep drawer 门记 **unrun**，等补一次抽屉审计后再记账。

## 硬门（2026-12-05 记录；当时树 97 页，现树 137 页；旧 SHA 与 28 组不可复现，以 2026-12-15 重建节为准）

- `npm run build` **97 页**（新增 1 页）。
- `BOOK=voxt ONLY=28 npm run transcript` 连续两次 SHA-256 均为 `54e94c46ab3a94bc7e7f5edd298be8bda3dd8482e4707e0fa41c43893e69f061`，4 步 0 layout flag；2026-12-05 按 Voxt-73 修脚注后连续两次同值。
- `BOOK=voxt ONLY=28 npm run readability` 4 步 **0 机械问题**。
- `BOOK=voxt node scripts/deep-check.mjs 28` ok（中英各 4 节）。
- `BASE=… BOOK=voxt ONLY=28 node scripts/zh-check.mjs`：`ok end-word (4 steps)`，`all clear`。
- `BOOK=voxt ONLY=28 npm run mobile`：360／390／430 px **no layout breaks**。
- 最终树 `ready: false` 后再跑 `npm run build`：**97 页**通过。`ONLY=28` 的 roster 选择器在最终树按设计跳过本章。

## 来源与边界

- 公开基线 `sglang-omni origin/main@4c76a6bc5ef46da95c424eb635dc947cdae4d6ab`：`Voxt/internal/session/endword.go:14-63`；`Voxt/internal/session/run_listen.go:275-308,542`；`Voxt/internal/session/retry.go:184`；`Voxt/internal/session/headstart.go:214`；`Voxt/internal/session/session.go:381`；`Voxt/internal/session/endword_test.go:17-152`；`Voxt/feature_endword.go:25`；`Voxt/feature_view_state.go:230-276`；`Voxt/internal/settings/features.go:46-49`；`Voxt/docs/behavior.md` §5.34。
- 构造：例子句子、实时文字时间线的具体位置、两块模型面板。真实：设置与预设、忽略大小写的整词与分隔符规则、1 秒默认值、计时与清掉的行为、Final／重试／提前请求里的去词、只对实时模型生效。
- 未跑真实 Voxt、模型或音频；未跑全站回归、辅助技术或主人最终验收；视觉 #4／#5 与 R6 的截图判断仍缺。

## 2026-12-15 协调固定复审 `f19be453` · Voxt-164 Step 4

**Voxt-164 的流式／上传型内容矛盾关闭；Step 4 与已审相邻接缝 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞。** 手机纵向显示缺口由 **Voxt-207** 跟踪；本章继续 `ready:false`，不扩全章，后续提交不继承本 verdict。

- 协调主线程确认 caption、aria、deep 与终相一致：流式模型去掉结束词；停止后上传整段的模型没有实时文字可匹配，所以设置不显示，`hello world, over.` 保留结束词。机制内容洞为 0。
- 固定 build **137 页**；Step 4 readability、deep-check、zh-check、英中目标 mobile 通过；transcript 双跑同 SHA-256 `e164b1c77c257ac68c609fb0db557afb7de4af3044954f7612fae8e3c662f23e`。
- 七组 direct／previous／reduced 机制 case 与 phase 0–5 序列通过，`failures=[]`；Step 4 deep 中英 360／390／430 px 六组抽屉检查通过，无横向溢出，焦点与 Escape 返回正常。本节取代上面 Step 4 的 deep drawer `unrun` 记录；Steps 1–3 旧视觉证据仍未补。
- `voxt-supplement/report.json` 的十二个英中 360／390／430 px 手机 case 全部把 caption 与 controls 放到 844 px 首屏之后。中文 390 的 caption／controls top 分别为 **1156.03125／1149.640625**，中文 430 分别为 **1260.03125／1253.640625**。主线程实读中文 390 首屏图，确认看不到 caption 和播放控制，故最终显示洞为 1。
- 本节有协调主线程的 DOM 与截图证据，取代上面 Step 4 的 #4／#5、R6 `unrun`：#4 通过，#5 因首屏纵向阅读断裂不通过，R6 记 **1/2**。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。

## 2026-12-15 d · Voxt-207 Step 4 手机首屏修复（本轮提交）

**更新：上面 `f19be453` 节的 Voxt-207 手机首屏 NO-GO 已修复；内容子项仍是已关闭的 Voxt-164。** 协调异步复审判定；本节记录作者材料与硬门。

- 改动（教程源码）：Step 4 手机 `viewBox` 360×330、两张卡左右并排、手机字号 12／13 px、脚注 H-30／H-10；Step 2 桌面 `.detail/.mono/.verdict/.footnote` 11→12 px、脚注 H-32／H-12（修掉 9.79 CSS px 与脚注重叠）。
- 硬门（临时把 `src/voxt/chapters.ts:42` 置 `ready:true` 跑完恢复 `false`，最终树已复核）：`npm run build` **137 页**；`BOOK=voxt ONLY=28 npm run transcript` 双跑同 md5 **`6dc208ae00ef068761535c016b785773`**、4 步 0 flag；`BOOK=voxt ONLY=28 npm run mobile` 与 `STEP=4 LANG=zh` 均 **no layout breaks at 360, 390, 430 px**；`BOOK=voxt node scripts/deep-check.mjs 28` → `ok voxt end-word (4 steps)`；`BOOK=voxt ONLY=28 BASE=… node scripts/zh-check.mjs` → `ok end-word (4 steps)`、`all clear`；`BOOK=voxt ONLY=28 STEP=4 npm run readability` → 0 mechanical problem。
- 探针：`voxt207-probe.mjs` 轮询 counter `04 / 04`、step 3、phase 5，英中 × 360/390/430 × 直接/上一步 = **12/12**，四个终值齐全、0 出界 0 重叠、caption 不裁、controls 首屏（390 中 792.41、430 英 820.95），字 ≥10；`voxt207-audit.mjs` **20/20** 且 `settled` 全 true，`NEGATIVE=1` 时 20/20 `not settled` 退出 1；`end-word-audit.mjs` 手机坐标改新位置后 **7/7**、`report.json` 绿，`NEGATIVE=1` 退出 1、6 例失败。
- 边界：本模型无图像输入，PNG 未目检；真实儿童冷读、真实 Voxt 未跑。Voxt-207 是否关闭交协调复审。

## 2026-12-15 协调固定复审 `2055f852` · Voxt-207 Step 4

**Voxt-207 关闭；Step 4 与已审相邻接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** Voxt-164 内容子项保持此前关闭，不重复累计；不扩其他步、后续提交或全章。

- 固定 build **137 页**，目标硬门通过；transcript 双跑同 SHA-256 `e164b1c77c257ac68c609fb0db557afb7de4af3044954f7612fae8e3c662f23e`。机制审计 **7 cases、failures=[]**，流式结果／Retry、上传型设置隐藏与保留结束词均正确。
- 英中三宽、两种入口共 **12 个手机 probes、0 problems**，controls bottom 最大 **820.95 < 844**。后续 `c80ed73c e68931b1 c7a13e86 39827692` 仅属 Voxt-165 未审材料。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／辅助技术验证未运行。
