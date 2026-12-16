# 第 5 章评分卡 · The language-model connection

> 2026-12-16 修订：本章在 2026-11-25 的 5 步之后已扩到 8 步（Voxt-20）。本轮 Voxt-203 在 Step 6 后新增第 7 步（HTTP 明文与 HTTPS 的对照）和第 8 步（服务器错误引用钥匙时换成 `[key]`），旧第 7／8 步顺延为第 9／10 步，现共 10 步。Steps 1–5 保留 2026-11-25 的独立冷读分（24/24）；Steps 6–10 没有独立冷读，只由作者做文本、DOM 几何与定向审计，待协调固定复审，不记为已完成。

| 步 | 题材 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 冷读者洞数 | 最差的两条 | 日期 |
|---|---|---:|---|---:|---:|---|---|
| 1 | 一次请求的文字、模型名和钥匙 | 12 | 一次请求把原话、模型名和钥匙送到同一个地址；外部服务会收到原话和秘密。 | 24 | 0 | 各项 2 | 2026-11-25 |
| 2 | 地址决定目的地 | 12 | 地址决定请求留在本机，还是发到另一台电脑。 | 24 | 0 | 各项 2 | 2026-11-25 |
| 3 | 配置与钥匙串 | 12 | 模型设置存配置，钥匙存 Mac 钥匙串；同一用户的程序仍能读到钥匙。 | 24 | 0 | 各项 2 | 2026-11-25 |
| 4 | 哪些配置现在能用 | 12 | 用之前检查每套配置缺不缺地址、模型名或钥匙；Ready() 只留下不缺的配置。 | 24 | 0 | 各项 2 | 2026-11-25 |
| 5 | 模型名和文字进入请求正文 | 12 | 模型名和原话进入请求体的不同字段，钥匙不放在这里。 | 24 | 0 | 各项 2 | 2026-11-25 |
| 6 | 钥匙进入 Authorization 请求头 | —（待复审） | 完整钥匙跟在 Bearer 后面进入 Authorization 请求头，请求体只留模型和消息。 | —（待复审） | — | 作者自检；无独立冷读记录 | 2026-12-16 |
| 7 | 路上能读到什么：http:// 与 https:// | —（待复审） | http:// 不加密，路上能读到钥匙和文字；https:// 路上看到加密字节，服务照样收到同一个请求。 | —（待复审） | — | 作者自检；Voxt-203 新增，待协调复审 | 2026-12-16 |
| 8 | 服务器错误引用钥匙时换成 [key] | —（待复审） | 服务器返回 400（不接受这次请求）时，错误里可能重复钥匙；Voxt 在截到 300 字节前把钥匙换成 [key]，session 历史里没有钥匙。 | —（待复审） | — | 作者自检；Voxt-203 新增，待协调复审 | 2026-12-16 |
| 9 | 去掉被拒字段再发 | —（待复审） | 服务器用 400 拒绝一个字段时，Voxt 去掉它再发一次，最多三轮。 | —（待复审） | — | 原第 7 步顺延；作者自检 | 2026-12-16 |
| 10 | 回复以事件流到达 | —（待复审） | 回复是逐条文字拼成的；[DONE] 或结束原因完成它，提前断开且已发过文字就不重试。 | —（待复审） | — | 原第 8 步顺延；作者自检 | 2026-12-16 |

**当前平均：Steps 1–5 有独立冷读 24.00；Steps 6–10 评分待协调固定复审，不记总分。** 本章 10 步的机械易读检查（句长、句数、首现术语）与硬门见下方本轮记录。

## 2026-12-16 Voxt-203 修复记录（HTTP 明文与错误打码上台）

- **范围：** 只改 `LanguageModelConnection.svelte`、双语 deep、MDX、`src/voxt/numbers.ts`、`voxt-rewrite-and-translate` 的 Ch. 5 Step 回指、transcript、本卡与 `memory/progress.md`；不改其他步、其他书或 `.bot/memory/`。类型「修旧」。Voxt-203 保持开放待协调固定复审。
- **新 Step 7（HTTP／HTTPS）：** 同一请求（`Authorization: Bearer sk-…1234`、`body: “Good morning.”`）并排走 `http://` 与 `https://`。左面板 `http:// · NOT ENCRYPTED`（红色，路上暴露）显示 `ON THE PATH`、`network path can read:`、`header: Bearer sk-…1234` 与 `body: “Good morning.”`；右面板 `https:// · ENCRYPTED` 显示 `ON THE PATH`、`network path sees:`、`8f 3a 9c 71 …`、`encrypted · not readable`；两面板都写 `service gets it`，计数 `readable on the path: http:// 2 · https:// 0` 来自 `numbers.ts` 的 `VOXT_LLM_HTTP_READABLE_PART_COUNT`／`VOXT_LLM_HTTPS_READABLE_PART_COUNT`，底部规则 `EXTERNAL SERVICE: USE https://`。caption 为 10＋6 词、中文两句。deep 写清 HTTP 明文警告（`byok.md:18`）、`presets.go:103-138` 的协议与地址规则（API-key 服务允许 HTTP、登录令牌远程必须 HTTPS、拒绝带凭据 URL）、地址测试 `openai_test.go:272-300`，并说明把钥匙放请求头与给错误打码都不能让 HTTP 加密。
- **新 Step 8（错误打码）：** 副标题在英中两层定义 `400 = the server will not take this request`／`400 = 服务器不接受这次请求`，ARIA、双语 deep 与 transcript 同步。左侧 `SERVER · 400 RESPONSE` 的构造 JSON 消息引用 `sk-…1234`；箭头说明 `key replaced before the 300-byte clip`；右侧 `ERROR RETURNED TO SESSION` 显示 `code: llm.bad_request` 与 `detail: "bad header: Authorization: Bearer [key]"`；阶段线 `session history keeps this error · no key` 与非 JSON／坏流事件的补充 `also non-JSON error bodies and bad stream events`；脚注保留 `Constructed 400 reply · key masked here.` 与 `scrub() also checks returned error params.`。deep 按 pinned `openai.go:154-174`（`Chat` 返回 `o.scrub(err)`；`scrub` 只遍历 `*Error.Params` 的字符串值）、`openai_http.go:140-197`（`failed` 先 `hide(raw)` 再 `errorDetail`，`hide`/`secrets`/`remember`，隐藏先于截断；key 与长度 ≥4 的已见令牌）、`errors.go:167-204,213-222`（`HTTPError` 400 → `CodeBadRequest`，`detail` `clip(detail, 300)`）、`openai.go:352-369,387-410`（非 JSON 回复和坏流事件也调 `hide`）、`openai_test.go:241-270`（400、HTML、坏流事件，含把钥匙推到截断边界的长前缀）写清公式、符号表、代入数字（保留 detail 秘密 0、上限 300 字节）与省略边界。`numbers.ts` 新增 `VOXT_LLM_ERROR_CLIP_BYTES = 300`。
- **顺延与回指：** 旧 Step 7／8 改为 9／10，双语 deep 小节标题、Next、MDX 出处段与「少讲了什么」（十步、第 1／6／10 步深讲、移除已上台的错误打码条目）同步；`voxt-rewrite-and-translate` 双语 deep 的 `Ch. 5 Step 8`／「第 5 章第 8 步」改为 Step 10。ARIA 每步随相位重建，中英文均描述镜头顺序与结果。 **复审修正：** Step 7 双语 deep 改为「一张请求卡在两个面板上方，只换协议；卡上写请求头与正文，本步不画模型名，面板不再画第二份请求」；Step 8 副标题、ARIA、双语 deep 与 transcript 在本步定义 400。
- **手机与布局：** 新两步手机专用 `W=340`（其余步保持 300），Step 7 用 345 高、Step 8 用 362 高；Step 7 两面板并排 164 宽，Step 8 单列，`LoopProgress` 移到新步右上 `y=6`。双语 × 360／390／430 px × direct／previous 的 controls 底边最大为 Step 7 的 813.39、Step 8 的 833.03（均 ≤844），caption 顶边均进入 844 首屏，caption 未被裁，页面无横向滚动。最低可见 SVG 字号 10.44 CSS px 以上（360 最窄），无文字出界、重叠或越框。
- **定向审计（`.bot/out/voxt203-audit.mjs`，本地排除未入库；证据 `.bot/out/voxt203-evidence/report.json` 与 4 张代表 PNG）：** 40 cases、0 failures；**176 个逐相量测**（每个到达的相位后测一次 SVG 边界、文字重叠、字号与包含矩形）、**2176 次 text-in-rect 包含检查 0 失败（`containmentFailures=0`）**、`phaseGeometryFailures=0`，JSON `shots: 4`；源文检查 9/9（Step 8 英中定义 400、transcript 含英文定义、Step 7 双语 deep 不再声称模型名和请求重复）。Steps 7／8 × 英中 × 1440 桌面＋360／390／430 手机 × direct／previous＝32 个终态（counter `N / 10`、`data-animation-step`／`phase`／`final-phase`、实测每步 5–6 个不同相位状态、最终相对首相差量、全部机制文本与 ARIA 关键词存在、无重叠／出界／小字／caption 裁切／页面横溢、手机 caption 顶边与 controls 底边 ≤844）＋8 个 deep drawer（英中桌面＋390 手机，`aria-expanded=true`、焦点进入、document 与 `.deep-body` 横溢 ≤1、含 `[key]`、HTTP 内容与 Step 8 的 400 定义）。代表图经 `sips` 核实：`s7-en-desktop.png`／`s8-en-desktop.png` 为 1440×900，`s7-zh-phone390.png`／`s8-zh-phone390.png` 为 390×844（桌面与手机文件名分开）。
- **硬门（dev 4327，BOOK=voxt ONLY=5）：** `npm run build` **138 页**；transcript 重生成 **10 steps**、0 flag；`BOOK=voxt ONLY=5 readability` 10 步 0 mechanical problem；`BOOK=voxt deep-check 5` ok（10 steps）；`BASE=... BOOK=voxt ONLY=5 zh-check` all clear；英中本章与 Steps 7／8 逐步三宽 `mobile` 均 no layout breaks；`git diff --check` 干净。
- **边界：** 本模型无图像输入，PNG 未由人眼查看，也未声称视觉通过；真实儿童／真人冷读、真实 Voxt、真实模型或服务请求未运行。HTTP 明文风险来自公开指南与代码规则，不在本机实际发起外部 HTTP 请求；错误打码是 pinned 源码与测试的机制演示。Voxt-203 待协调固定复审；同章余 P2 Voxt-230，下一合格 P1 按表序为 **Voxt-204**。

## 2026-11-25 原 5 步版记录

日期：2026-11-25。评分办法：`EVAL.md` 易读性 R1–R6 与原 12 项，每项 0 / 1 / 2。
最终材料：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-voxt-ch05-20261125-1540/final/` 与 `checks/`。冷读只读主图、caption、累计 transcript 和前四章；中英桌面与 390 px 手机各 5 张，20 张终稿全部逐张打开检查。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 | 最差的两条 | 日期 |
|---|---:|---|---:|---:|---|---|
| 1 | 12 | 一次请求把原话、模型名和钥匙送到同一个地址；外部服务会收到原话和秘密。 | 24 | 0 / 0 | 各项 2 | 2026-11-25 |
| 2 | 12 | 地址决定请求留在本机，还是发到另一台电脑。 | 24 | 0 / 0 | 各项 2 | 2026-11-25 |
| 3 | 12 | 模型设置存配置，钥匙存 Mac 钥匙串；同一用户的程序仍能读到钥匙。 | 24 | 0 / 0 | 各项 2 | 2026-11-25 |
| 4 | 12 | 模型名和原话进入请求体的不同字段，钥匙不放在这里。 | 24 | 0 / 0 | 各项 2 | 2026-11-25 |
| 5 | 12 | 完整钥匙跟在 Bearer 后面进入 Authorization 请求头，请求体只留模型和消息。 | 24 | 0 / 0 | 各项 2 | 2026-11-25 |

**当前平均：24.00 / 24；最低：24；总内容洞：0；最终显示洞：0；5/5 步易读满分。** 本章完成。

## 冷读结论

- 主线程换成无编程前置的小学生视角，按第 1→5 步读中英桌面、390 px 手机图和 transcript。请求的三项内容、地址选择、设置与钥匙的存放位置、请求体字段、请求头钥匙能顺序复述。第 5 步把完整钥匙与教学用的掩码显示分开，并把消息组装交给第 6 章。没有需要依赖深入讲解才能回答的主图问题。
- 各步动机、数字来源、图内机制、颜色、前后衔接、范围边界、事实、中文和深入讲解均满足 2 分标准。静态终态不依赖动画；蓝色表示文字与模型设置，橙色表示钥匙及其去向，各步内部没有一色两义。
- 独立冷读 subagent 因 `Invalid or unauthorized API key` 未运行；没有把它记成独立通过，也没有伪称真人儿童试读。最终结论来自主线程换视角冷读。
- 第 2 步英文手机脚注与第 5 步 Bearer 说明曾在初稿过挤；缩短或拆行后重新生成四种终稿并复查。最终 20 张图没有裁切、重叠、出界或残留检查控件。

## 检查与事实边界

- `build`（38 页）、本章 5 步 `transcript`、全章 `readability`（0 机械问题）、本章中英三种宽度 `mobile`、逐步中文字号硬门、`deep-check 05`、本章 `zh-check` 和 `git diff --check` 最终通过。
- 公开基线：`sglang-omni@14046fc02c5268df8b7d4a9a3094b15e1150060e`。精确文件和行号见双语深入讲解；来源只用公开代码和文档，没有读取本机私有 Voxt 数据。
- `api.example.com`、`demo-model`、`llm.demo`、`sk-demo…1234` 和英文原话均为教学例。第 2 步主图只显示主机部分，完整预设地址留在深入讲解。真实请求使用完整钥匙；HTTP 明文风险、空钥匙行为与错误脱敏在深入讲解说明。
- 逐步提交并推送：`6874109`、`99e9fdc`、`a0b2078`、`b899df1`、`633b1df`。只跑本章检查，未跑全站回归、真实模型请求、Keychain 读写或 Voxt 产品测试。
