# Chapter 16 Scorecard · Logs, Tests, and Evaluation

## 2026-12-18 协调质量复核 · Voxt-268

- **Voxt-268（P1，开放）**：transcript 生成器只取第一个 `<details>`，漏掉 leaves-out 与六主题覆盖矩阵；修正生成器和审计一致性，不用 coverage 数字通过冒充内容存在。
- 只登记 `voxt-1217-1326 C14` 经协调复核后的机制缺口，不继承报告严重度、读者分数、动画 census、呈现结论或 EVAL 提议；真实儿童冷读和真实 Voxt／模型／GPU／session 验证未运行。证据 `state/coord-1218-0050-review/quality-intake.md`。

日期：2026-12-15（协调固定 `1ad393dc28d8` 的 Steps 3／6 scoped 复审）。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

## 2026-12-15 协调固定复审 `1ad393dc28d8` · Steps 3／6

**Steps 3／6 均 scoped NO-GO：各易读 12/12、原十二项 23/24、0 内容洞、1 显示洞；新增 Voxt-212（P2）。** 不扩其他步、后续提交或全章。

| Step | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 3 | 12 | 每次都是同样 31 段录音；没有字典答对 7 个，有字典答对 4 个，所以多改对 3 个。 | 23 | 0 / 1 | NO-GO |
| 6 | 12 | 同一批评测可逐次重跑，字典让本例少错 3 个；但图和阅读顺序还需修。 | 23 | 0 / 1 | NO-GO |

- **Voxt-212**：英文桌面 Steps 3／6 的红框边穿过解释文字；英文 390 px Step 3 的 `29 + 2 = 31 fixed recordings · the same ones every run` 与 `without 4 / 10 · the dictionary lands +3 more` 越出所属盒子；中文 390 px Steps 3／6 的舞台→caption→controls 纵向阅读仍断裂。
- 内容已核对：**31** 段固定录音逐次相同；字典 **7/10 → 4/10**，改善为 **3** 个。该内容正确不抵消显示洞。
- 固定 build **137 页**；transcript 双跑同 SHA，目标 readability／deep／zh／英中三宽 mobile 全过。Ch.11／Ch.16 着陆审计 **12 entries**，最低 **10.03071933962264 CSS px**；唯一 case-level failure 为英文 390 px Step 3 out-of-bounds，退出 1 是产品几何失败。
- 后续 `c071696b`、`e895a6f2`、`fc972789` 不继承本 verdict。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-2100-review/fixed-review.md`、`voxt185-landing/report.json`。

## 2026-12-16 d · Voxt-190（Steps 2／3：测试夹具与词典录音记录）

**范围**：只修 Voxt-190（Steps 2–3 只有总账、没有样本过程）；保留测试与评测总账，把一份 `SplitPCM` 测试和一段 `dict-1` 录音演成输入→检查→预期结果（测试未运行）；其余步、其他章和 `.bot/memory` 未动。待协调复审。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 2 | 12 | app 用 515 份测试检查自己；一份叫 SplitPCM 的测试把 10 秒录音切开，检查切点在停顿里、两段能拼回原样（预期，本章未跑）。 | 23 | 0 / 0 |
| 3 | 12 | 31 段固定录音被打分；一段 dict-1 里，没有词典时把 VoxtNew 写成 Vox Tunew，有词典时写对。 | 23 | 0 / 0 |

- **内容**：Step 2 保留 515 份测试的八行计数与合计，随后演 `SplitPCM`：输入 10 秒声音、8.5 秒起停 0.3 秒、每段最多 9 秒；检查要求 2 段、切点落在停顿里、拼回输入；按 `Voxt/internal/asr/split.go:12-36` 在 `[8.7,8.8]` 首个安静 100 ms 窗口取中点得 8.75 秒。台上只写**预期结果** 8.75 秒 + 1.25 秒、拼回输入、`NOT RUN HERE`／`本章未跑`，不写 `PASS`／`通过`／`join ✓`；ARIA、双语 deep、MDX 与本卡同步这份边界（EVAL:153；review.md:3014）。Step 3 保留 29+2=31 与警示，加入 `dict-1`（`Voxt/testdata/eval/clips.json:75-79`）：检查 VoxtNew 是否按词典拼写；`asr.accurate` 没有词典写 `Vox Tunew` ✗，有词典写 `VoxtNew` ✓；五个 dict 录音 10 个词 4/10 → 7/10（+3，`Voxt/docs/eval.md:97-104`）。未运行测试、评测或真机清单；Step 4–7 的 `NOT RUN` 与记录边界保留。
- **来源与常量**：`src/voxt/numbers.ts` 新增 `VOXT_SPLIT_TEST_*`（夹具秒数、首段 8.75、次段由 10 − 8.75 得出）、`VOXT_EVAL_DICT_CLIP_*`、`VOXT_EVAL_DICT_CLIPS = 5`；组件、台上文字和双语 deep／MDX 均从这些常量与 `src/voxt/numbers.ts` 原测试/评测常量推导。
- **动画与版式**：Steps 2／3 各改为 8 个机制相位（输入→检查→结果／录音→检查→有无词典→合计→警示），桌面与手机共用同一相位；手机步骤专用 W=335、H=320／322，手机 loops 徽标与短脚注分离。手机 Step 2 合计面板补回 `each pins one behavior`／`and runs again after each change`（`每份钉住一个行为`／`每次改动后再跑`）；手机 Step 3 录音面板补回 `169 s`、`95 s`、`104 s`（中文 `169 秒`、`95 秒`、`104 秒`），与桌面和双语 deep 的字段一致（EVAL:166,171）。`.bot/out/voxt190-audit.mjs` 实跑 **1536 checks、256 states、0 failures**，覆盖英中 × 桌面 1440／手机 360／390／430 × 直接 `?step=N`／前一步两条入口，逐相验证 presence（含上述手机字段）、`NOT RUN HERE`／`本章未跑` 边界并拒绝 `PASS`／`通过`／`join ✓`／`✓`、SVG 出界、文字互撞、卡内 containment、`aria-label`、字号与手机首屏 controls。最低可见 SVG 字 **10.118 CSS px**（手机 360 en）；桌面最低 **11.0 CSS px**；手机 controls 最大底边 **838.44 < 844**。PNG 代表图在 `.bot/out/voxt190-audit/`。
- **冷读与边界**：未跑真实儿童／真人冷读；本模型无图像输入，`#4` 只由 DOM 几何与相位矩阵证明，图像审美留给协调人／主人。Step 2／3 的新读数来自钉住的源码／夹具代入，没有新增测量。
- **机械门**：build **137 页**；transcript 双跑同 SHA-256 `cc4fb57da993b8df867ff1fb35d2dba8c34fab0d0259b5e86ece3136da214846`、7 步 0 flag；readability 全章 0 mechanical problem；deep-check 16 ok；zh-check 16 all clear；mobile 全章英中 360/390/430 no layout breaks，`STEP=2／3 LANG=zh` 各三步无断裂；`git diff --check` 干净。
- **未闭合**：Voxt-190 保持开放待协调复审；Voxt-192 是更老的开放 P1 中下一个无已推修复项；Voxt-217～219、Voxt-212 等 P2 未动。

## 2026-12-16 d · Voxt-190 Step 3 手机补齐（复审修正）

- **问题与修复**：手机 Step 3 原先少了共享 deep 与桌面都有的两项字段：完整解释 `synthetic voice = a model reading lines, not a person`／`合成嗓音 = 模型念稿子，不是真人`，以及 `VOXT_EVAL_DICT_CLIPS = 5` 的 `5 dict clips`／`5 个 dict 录音` 合计。手机顶部面板现在显示完整解释句；标题显示 `ONE CLIP · dict-1 · asr.accurate`，合计行显示 `5 dict clips · 10 terms: 4/10 → 7/10 (+3)`（中文 `5 个 dict 录音 · 10 个术语：4/10 → 7/10（+3）`）。手机面板重排为顶部 `46..126`、clip `130..234`、警示 `252/268/284`，W=335、H=322 不变。
- **审计收紧**：`.bot/out/voxt190-audit.mjs` 的 `recordings` 要求完整合成嗓音解释句，`totals` 要求模型名、五段 dict 录音、十个术语、`4/10`、`7/10`、`+3`；保留 `NOT RUN HERE`／`本章未跑` 边界并拒绝 `PASS`／`通过`／`join ✓`／`✓`。全量实跑 **1536 checks、256 states、0 failures**，`report.json` 已重生成；最低可见 SVG 字 **10.118 CSS px**，手机 controls 最大底边 **838.44 < 844**。
- **硬门**：build **137 页**；transcript 双跑同 SHA-256 `cc4fb57da993b8df867ff1fb35d2dba8c34fab0d0259b5e86ece3136da214846`、7 步 0 flag；readability 全章 0；deep-check 16 ok；zh-check 16 all clear；mobile 英中全章与 `STEP=2／3 LANG=zh` 全过；`git diff --check` 干净。真实儿童冷读、真机与 PNG 目检未跑；Voxt-190 保持开放待协调复审。
