# 第 3 章评分卡 · From microphone to audio frames

## 2026-12-16 协调固定复审 `a88ec321` · Voxt-170～173 与手机几何

**Voxt-170／171／172／173 的机制范围关闭。** Step 1 的逐列平均、Steps 4／5 的 PCM16 与 flush、Step 7 的高通响应、Steps 6／8 的 VAD 切分与两条消费者、Steps 9／10 的增益／限幅推导均已闭合；Voxt-168／169 保持已关闭，不重复计数。手机显示问题仍使下列各步 scoped NO-GO，不扩其他步、后续提交或全章。

| 步 | 易读 /12 | 原十二项 /24 | 内容洞 | 显示洞 | scoped verdict |
|---|---:|---:|---:|---:|---|
| 2 重采样 | 12 | 23 | 0 | 1 最终 | NO-GO · Voxt-217 |
| 4 PCM16 | 12 | 22 | 0 | 1 中间相＋1 最终 | NO-GO · Voxt-217／219 |
| 5 flush | 12 | 23 | 0 | 1 最终 | NO-GO · Voxt-217 |
| 6 历史原件／模型副本 | 12 | 23 | 0 | 1 最终 | NO-GO · Voxt-217 |
| 7 高通 | 12 | 22 | 0 | 2 最终 | NO-GO · Voxt-218 |
| 8 VAD | 12 | 23 | 0 | 1 最终 | NO-GO · Voxt-218 |
| 9 增益 | 12 | 23 | 0 | 1 最终 | NO-GO · Voxt-218 |
| 10 限幅 | 12 | 23 | 0 | 1 最终 | NO-GO · Voxt-218 |

- **Voxt-217 保持开放并更新到本 pin**：Steps 2／4／5／6 的原范围仍失败；Step 2 英文 430 controls **858.5 > 844**，Steps 4–6 多组 direct 手机 controls 越出首屏。
- 新增 **Voxt-218（P2）**：Steps 7／8／10 英中 360／390／430 controls 越过首屏，Step 9 英文 430 controls **855.890625 > 844**；Step 7 另有英文 360／390／430 response 文本出界。新增 **Voxt-219（P2）**：Step 4 中文 390 direct motion 的 `循环` 与脚注 `本例只展开非负数；负数的存法这里不讲。` 相交。两项均只跟踪显示，不重开已通过的机制。
- 固定审计 **106 rows、59 failures**，按 Steps 2／4／5／6／7／8／9／10 分为 **1／11／8／8／13／9／1／8**。固定 build **137 页**，目标硬门通过，transcript 双跑同 SHA。代表终相、motion 与 deep 图已目检；真实儿童冷读、实时动画 pacing 和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。
- 证据 `state/coord-1216-0900-review/d/audit/report.json`、`fixed-review.md`。

## 2026-12-16 协调固定复审 `2a43a316` · Voxt-168／169 Steps 2／4／5／6

**Voxt-168／169 的机制范围关闭，Voxt-216 保持已关闭且不重复累计；Steps 2／4／5／6 与相邻接缝各 scoped NO-GO：易读 12/12，原十二项 23/24，0 内容洞，1 最终显示洞。共享手机首屏几何另记 Voxt-217（P2），不扩其他步、后续提交或全章。**

- 定点范围含 queued ancestors `5166d04b 187afd56 c42f1a8f`。算术、Stop→`flush`→`capture.pcm`→session 的主链及相邻接缝均闭合；previous-entry 的内容／计数失败是探针过早导航，direct-entry 内容与几何分别裁决。
- 固定 build **137 页**；目标 readability、deep、zh、英中三宽 mobile 通过，transcript 双跑同 SHA-256 `3df251ba216adf17687da1a7f42e18cbf504ffd9ad4603b7fbbaec1fbfa539e5`。审计 **80 cases、213 条字符串失败**已逐类分诊，不把探针标签当产品缺陷。
- Steps 4–6 手机 controls 被推到首屏以下；Step 2 英文 430 px controls bottom **858.5 > 844**，其余 direct 手机 case 能放入首屏。桌面 controls bottom **848.40625 < 900**。共享缺口只记 Voxt-217，不改已通过机制。
- 后续 `a88ec321 ad398002 2799d996 d561e861 79ab3f83` 只算未审材料，不继承本 verdict。独立 `4f13` 因模型不可用未运行且未换模型；真实儿童冷读、真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1216-0600-review/fixed-review.md`。

## 2026-12-16 协调固定复审 `b7681e98` · Voxt-216／167 Step 2

**Voxt-216 在此固定范围关闭，Voxt-167 原「抽丢」范围保持关闭；Step 2 与 Step 1→2→3 接缝 scoped GO：易读 12/12，原十二项 24/24，0 内容洞，0 最终显示洞。** 不扩其他步、后续提交或全章。

- 标签、乘积与和统一使用精确 `0.24375／0.75625`：可见 `2 + 0.24375 = 2.24375`、`0.04875 + 0.30250 = 0.35125`，不存在上一 pin 的 rounded-label/product 不一致。
- 另以 44,100 Hz 构造例说明非整数比例；每个输出点在自己的时间位置由邻近输入重算，教学直线混合与真实 converter filter 的边界讲清。
- 固定 build **137 页**；目标门与 transcript 双跑同 SHA 通过。**12 个 direct／previous desktop/mobile cases 全过，fails=[]**；桌面 controls bottom **848 < 900**，手机最大 **808 < 844**；无 outside／overlap。
- 后续 `c42f1a8f 187afd56` 只算 Voxt-216 未审材料，继续留 review queue，不继承本 verdict。
- 独立 `4f13` 冷读因本机无此模型且 LM Studio 端口未监听而未运行，未换模型；真实儿童冷读、真实 Voxt／realtime session 与辅助技术验证未运行。证据 `state/coord-1216-0500-review/fixed-review.md`。


日期：2026-11-25。评分办法：`EVAL.md` 易读性 R1–R6 与原 12 项，每项 0 / 1 / 2。
第 1 步材料：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/voxt-ch03-s01-20261125-0353/final/`；第 2 步材料：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-voxt-ch03-s02-20261125-0710/final/`；第 3 步材料：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-voxt-ch03-s03-20261125-0950/checks/`；第 4 步材料：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-voxt-ch03-s04-20261125-0954/checks/`；第 5 步材料：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-voxt-ch03-s05-20261125-0958/checks/`；第 6 步材料：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-voxt-ch03-s06-20261125-1002/checks/`；第 7 步材料：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-voxt-ch03-s07-gain-20261125-1011/checks/`；第 8 步材料：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-voxt-ch03-s08-20261125-1015/checks/`。冷读者没有编程前置知识，只读主图、累计 transcript 和前两章 transcript。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 冷读者洞数 | 最差的两条 | 日期 |
|---|---:|---|---:|---:|---|---|
| 1 | 12 | 助手程序把连续声音按每 100 毫秒一小段切开，所以 1 秒会变成 10 小段。 | 23 | 0 | #1 动机 1；其余各项 2 | 2026-11-25 |
| 2 | 12 | 有个声音的数 16,383，一个字节装不下，除以 256 后，先装余数 255，再装 63。 | 23 | 0 | #1 动机 1；其余各项 2 | 2026-11-25 |
| 3 | 12 | 两个大框装满后，剩下的 100 个样本也装进停止时的短帧，不会丢掉。 | 24 | 0 | 各项 2 | 2026-11-25 |
| 4 | 12 | 同一段声音分成两份，历史那份原样保存，识别模型那份可以另外处理。 | 24 | 0 | 各项 2 | 2026-11-25 |
| 5 | 12 | 高通让每秒振动 50 次的嗡声变小，每秒振动 200 次的声音不变，只改模型副本。 | 24 | 0 | 各项 2 | 2026-11-25 |
| 6 | 12 | 连续三个 20 ms 的较响小段合起来 60 ms 才开始说话段，一次短按键声不够。 | 24 | 0 | 各项 2 | 2026-11-25 |
| 7 | 12 | 增益把太轻的声音变响；这次增加 7 分贝后，波形大约变成原来的 2.24 倍高。 | 24 | 0 | 各项 2 | 2026-11-25 |
| 8 | 12 | 限幅器把太高的尖峰拉低；原来越过橙线的尖峰，处理后刚好到 −1 dBFS 上限。 | 24 | 0 | 各项 2 | 2026-11-25 |

**当前平均：23.75 / 24；最低：23；总洞数：0；8/8 步易读满分。** 本章完成。

## 第 1 步冷读与检查

- 第一位独立冷读者给出易读 **8 / 12**、**5 洞**：`ms`、测量值和蓝线没有白话解释，章名「语音帧」与正文「音频帧」不一致，大数字缺少尺度。主图随后删去本步不需要的采样率算式，补出 `ms = 毫秒`、蓝线含义和 helper 的切分动作，统一叫「音频帧」，只保留 `1 秒 ÷ 0.1 秒 = 10 帧`。
- 修订后换另一位独立冷读者，最终易读 **12 / 12**、可见原项 #2–#8 与 #11 **16 / 16**、**0 洞**，R1–R6 均为 2，没有剩余修改。两次是不同模拟冷读者，不把分数差异写成同一读者的提升。
- 主线程核对原 #1 为 **1 / 2**：章首给出可核对的 1 秒、100 ms 和 10 帧，但只讲怎样切分，没有另讲代价。#9、#10、#12 各 **2 / 2**，合计 **23 / 24**。范围外内容已明说；事实有公开源码行号；深入讲解具备一句话、图上内容、公式与符号来源、代入数量、测量值补充、范围边界、接下来和源码出处。
- 一秒波形是构造教学例，不是真实录音或性能测量。helper 默认每 100 ms 切一段，本例得到有序的第 0–9 帧。主图不混入重采样、PCM16 LE、末尾不足帧或 VAD；深入讲解区分 helper 的 100 ms 采集帧和语音检测的 20 ms 分析帧。
- 公开源码基线为 `sglang-omni origin/main@91d06c70b00746c0b2b84db12a318240db360f1d`。默认设置见 `Voxt/helper/Sources/VoxtNewHelper/Capture.swift:150-160`；切帧算法、编号和偏移见 `Voxt/helper/Sources/VoxtNewHelperKit/PCMFramer.swift:18-23,33-37,59-87`；3,300 测量值公开测试见 `Voxt/helper/Tests/VoxtNewHelperKitTests/HotkeyRecognizerTests.swift:474-488`。其余精确引用见双语深入讲解；主线另用固定提交逐项核对了引用内容。
- 最终 `build`（29 页）、本章 `transcript`、本步 `readability`、中文手机字号硬门、Voxt 及全站三种宽度手机布局、`deep-check 03`、本章 `zh-check`、数字断言和 `git diff --check` 均通过。全站另有 **564** 个既有小字视图仅作审计。浏览器实测图内标签和算式、单步控件、D/Esc 深入讲解、前章链接，以及 360／390／430 px 滚到底部且无横向溢出；本地目标页返回 HTTP 200。
- 中英桌面、360／390／430 px 中文手机顶部和底部、中英深入讲解顶部和底部截图均已打开检查。未运行 Voxt 产品测试或真人儿童试读；独立冷读为模拟读者。

## 第 2 步冷读与检查

- 初版把 PCM16 名称、`0.5 × 32,767`、字节拆分和整帧 3,200 字节同时放上主图。两位独立模拟冷读者分别给中文 **6/12、6 洞**、英文 **6/12、9 洞**：名称与大数字缺来历、分组和顺序不清楚、整帧样本数突然、颜色含义混用。报告保存在 `checks/cold-read-zh.md` 和 `cold-read-en.md`，初版图也留档。
- 第一次修订删去主图的 PCM16、浮点换算和整帧计算，补 `16,383 ÷ 256 = 63 余 255`、帧内顺序、低／高位职责、蓝色图例和 `16,383 > 255` 比较。另两位模拟冷读者均为 **11/12、0 洞**，可见原项满分；R2 因「样本、字节、低／高位」同时出现而各得 1。报告在 `checks/cold-read-zh-final.md` 和 `cold-read-en-final.md`。
- 第二次修订把主图术语压到只剩「字节」：用「一次声音测量」代替新术语「样本」，用「第 1／2 个字节 + 余数／组数」代替「低／高位」。PCM16 LE、sample、`0.5 → 16,383`、1,600 样本与 3,200 字节完整推导仍留在深入讲解。最终再换两位独立模拟冷读者，中英文均 **12/12、0 洞**；中文可见原项 **16/16**，英文已评项亦满分，遮住 caption 都能复述。最终报告为 `checks/cold-read-zh-pass2.md` 和 `cold-read-en-pass2.md`。各轮读者不同，不把分数写成同一读者的提升。
- 主线程核对原 #1 为 **1 / 2**：本章第 1 步有可核对数字但没有另讲代价。第 2 步 #2–#12 均 **2 / 2**，总分 **23 / 24**。范围边界明确，固定源码和公开测试支撑全部数字；深入讲解具备固定结构、符号来源、代入数量、范围与下一步。
- 最终主图用 `16,383 > 255` 解释为什么一格不够，用除法得到 63 组 256 和余数 255，再画出帧内顺序 `255 → 63`。蓝色只表示存好的字节，定义和箭头改为灰色。深入讲解说明低位先存不等于数值较小，本例 `255 > 63`。
- 公开基线为 `sglang-omni@f6827ed1907e392fd67d5f13fa315c016e2056e8`。`PCMFramer.swift:33-47,77-87` 给出默认值、整数转换和 little-endian 保存；`HotkeyRecognizerTests.swift:474-488` 直接核对 `0.5 → 16383`、字节 `FF 3F` 和完整帧 3,200 字节。
- 最终 `build`（31 页）、本章 `transcript`、本步 `readability`、本步中英三种宽度手机布局与中文字号硬门、全站三种宽度手机布局、`deep-check 03`、本章 `zh-check`、数字与固定源码断言、`git diff --check` 均通过。全站另有 **615** 个既有小字视图仅作审计。浏览器实测第 1→2 步导航、caption、aria-label、静态画面、D/Esc 抽屉，以及中英 360／390／430 px 滚到底部且无横向溢出；本地目标页 HTTP 200。
- 中英桌面、遮 caption、手机底部和深入讲解截图均已打开检查。未运行 Voxt 产品测试或真人儿童试读；R6 依据静态终态，浏览器另确认等待前后截图一致。

## 第 3 步冷读与检查

- 换视角自检只读中英桌面、手机截图和累计 transcript：易读 **12/12**、原分 **24/24**、**0 洞**。小学生复述为「两个大框装满后，剩下的 100 个样本也装进停止时的短帧，不会丢掉」。报告：`checks/cold-read.md`。
- 3,300 个样本来自公开测试，主图拆成 `1,600 + 1,600 + 100`；尾帧与完整帧同横向比例，`100 × 2 = 200` 字节复用第 2 步规则。蓝色和橙色分别标完整帧与末尾不足帧，脚注说明尾帧不补齐。
- 公开基线为 `sglang-omni origin/main@6d8ed2dcf70da1b021bb14b62239a3add428636c`。`PCMFramer.swift:59-87`、`Capture.swift:552-568` 和 `HotkeyRecognizerTests.swift:474-488` 支撑完整帧、`flush()`、尾帧字节与偏移。
- `build`、本章 `transcript`、本步 `readability`、中文步三种宽度手机布局与字号、`deep-check 03`、本章 `zh-check` 和 `git diff --check` 均通过。中英桌面及手机截图已打开检查；本轮不跑全站回归或 Voxt 产品测试。

## 第 4 步冷读与检查

- 初稿把只在深入讲解出现过的 `PCM` 和 `FF 3F` 放上主图，冷读各算一个洞。最终改成已讲过的「音频帧、原来的声音、复制出的声音、按收到的字节保存」，主图只新增「副本」并用一句白话定义。
- 最终换视角自检：易读 **12/12**、原分 **24/24**、**0 洞**。小学生复述为「同一段声音分成两份，历史那份原样保存，识别模型那份可以另外处理」。报告：`checks/cold-read.md`。
- 橙色路径是开启保留时写入历史的原始录音，蓝色路径是供识别模型处理的副本；脚注说明处理和保存是独立设置。公开基线 `6d8ed2d` 的 `run_audio.go:66-72,122-150,261-269`、`level.go:125-169`、`run.go:545-554` 支撑原始缓冲、处理副本与历史 WAV。
- 最终 `build`、本章 `transcript`、本步 `readability`、中文步三种宽度手机布局与字号、`deep-check 03`、本章 `zh-check` 和 `git diff --check` 均通过。最终中文桌面和手机截图已打开检查；未跑全站回归或 Voxt 产品测试。

## 第 5 步冷读与检查

- 首张英文手机截图的脚注左右被裁，记一个可见缺陷；缩成 `Public response; both sides share one scale.` 后重新截图，完整显示。
- 最终换视角自检：易读 **12/12**、原分 **24/24**、**0 洞**。小学生复述为「高通让每秒振动 50 次的嗡声变小，每秒振动 200 次的声音不变，只改模型副本」。报告：`checks/cold-read.md`。
- 主图用白话定义高通和 Hz，以同尺度处理前后波形对比 50 Hz 与 200 Hz。波形按公开响应构造，50 Hz 的 −16.4 dB 在 numbers 中换算为约 0.151 的振幅比；深入讲解说明 80 Hz 转折和 200 Hz 测试范围，不把滤波画成硬切。
- 公开基线 `6d8ed2d` 的 `dsp/doc.go:6-24`、`params.go:5-10,41-50`、`highpass.go:65-106` 和 `dsp_test.go:12-44` 支撑处理顺序、默认值与响应。
- 最终 `build`、本章 `transcript`、本步 `readability`、中文步三种宽度手机布局与字号、`deep-check 03`、本章 `zh-check` 和 `git diff --check` 均通过。中英桌面及手机最终截图已打开检查；未跑全站回归或 Voxt 产品测试。

## 第 6 步冷读与检查

- 初版中文 caption 超过 R4 句长门槛，拆成两句；初版手机蓝柱顶到面板标题，缩短手机蓝柱后重新截图，间距恢复。
- 最终换视角自检：易读 **12/12**、原分 **24/24**、**0 洞**。小学生复述为「连续三个 20 ms 的较响小段合起来 60 ms 才开始说话段，一次短按键声不够」。报告：`checks/cold-read.md`。
- 主图用灰线和蓝柱表示房间噪声与较响小段，对比 `20 < 60` 和 `3 × 20 = 60`，并标注构造示例。深入讲解区分 100 ms helper 帧与 20 ms VAD 分析帧，补出两个起点门槛、段首回退、结束等待和原始／滤波双路检测。
- 公开基线 `6d8ed2d` 的 `vad.go:21-57,239-278`、`vad/doc.go:1-31,54-62`、`run_audio.go:128-145` 和 `level.go:144-148` 支撑默认值、检测规则与保守保留。
- 最终 `build`、本章 `transcript`、本步 `readability`、中文步三种宽度手机布局与字号、`deep-check 03`、本章 `zh-check` 和 `git diff --check` 均通过。中英桌面及手机最终截图已打开检查；未跑全站回归或 Voxt 产品测试。

## 第 7 步冷读与检查

- 初稿同屏讲增益和限幅，违反 R2「一步一件新事」，因此拆成第 7 步增益和第 8 步限幅，不按合并图虚给满分。中文初稿只把 dB 写成分贝，终稿补成「分贝，音量单位」。
- 最终换视角自检：易读 **12/12**、原分 **24/24**、**0 洞**。小学生复述为「增益把太轻的声音变响；这次增加 7 分贝后，波形大约变成原来的 2.24 倍高」。报告：`checks/cold-read.md`。
- 主图用同一尺度对比处理前后波形，`+7 dB ≈ 2.24 × 波形高度` 把分贝换成可见比例；脚注区分公开增益数值与构造波形。深入讲解代入 quiet 例的四项限制，说明正常、过响和纯噪声范围。
- 公开基线 `6d8ed2d` 的 `params.go:20-56,95-119`、`dsp_test.go:98-120,172-212` 和 `level.go:125-169,172-210` 支撑默认值、7 dB 结果及文件／流式行为。
- 最终 `build`、本章 `transcript`、本步 `readability`、中文步三种宽度手机布局与字号、`deep-check 03`、本章 `zh-check` 和 `git diff --check` 均通过。中英桌面及手机最终截图已打开检查；未跑全站回归或 Voxt 产品测试。

## 第 8 步冷读与检查

- 首张英文手机图的脚注左右被裁，缩成 `Public ceiling; constructed peak; same scale.` 后完整显示；首个中文 caption 在「调低」中间换行，改成一句「限幅器把越界尖峰降到 −1 dBFS 上限。」后手机单行显示。
- 最终换视角自检：易读 **12/12**、原分 **24/24**、**0 洞**。小学生复述为「限幅器把太高的尖峰拉低；原来越过橙线的尖峰，处理后刚好到 −1 dBFS 上限」。报告：`checks/cold-read.md`。
- 主图用 `0 dBFS = 满幅（最大刻度）` 和 `−1 dBFS ≈ 0.89 × 满幅` 解释单位，以橙线和同尺度尖峰对比越界与到顶；脚注区分公开默认上限和构造尖峰。深入讲解给出逐样本公式、50 ms 恢复与文件／流式范围。
- 公开基线 `6d8ed2d` 的 `params.go:30-38,41-56`、`level.go:11-38,125-169,241-268` 和 `dsp_test.go:248-287` 支撑默认上限、逐样本限幅与公开测试边界。
- 最终 `build`、本章 `transcript`、本步 `readability`、中文步三种宽度手机布局与字号、`deep-check 03`、本章 `zh-check` 和 `git diff --check` 均通过。中英桌面及手机最终截图已打开检查；未跑全站回归或 Voxt 产品测试。

## 2026-12-15 d · Voxt-165 首帧动机、路径与结尾消费者

- 改动：Step 1 先讲「识别模型只读固定小段、helper 切 100 ms」，舞台新增四节点路径 `MICROPHONE → HELPER → 16 kHz SOUND → HISTORY / MODEL COPY`（高亮 helper、you-are-here、脚注指向第 3／6 步）；Step 6 接上路径（副行与输入框标注 16 kHz）；Step 10 结尾补 `model copy → speech service (live stream or a file)` 与 `kept recording (Step 6) → Retry`。双语 aria／deep 同步。Step 1／10 高度加大以容纳新元素。
- 硬门（dev 4336，`ready:true`）：`npm run build` 137 页；`BOOK=voxt ONLY=3 npm run transcript` 两次同 md5 `d439be75832e32322ac2ef9fc2090dfa`，10 步 0 flag；`BOOK=voxt ONLY=3 npm run mobile` 与 `ONLY=3 STEP=1 LANG=zh` 均 no layout breaks（360/390/430）；`deep-check 3` ok（10 步）；`zh-check 3` ok／all clear；`readability 3` 10 步 0 mechanical problem。
- 门里修掉：手机路径脚注出 SVG 右界 30–37 px（拆两行）；Step 1 caption R4 19 词／32 字（拆成两句）。
- 边界：无图像输入，PNG 未目检；真实儿童冷读与真实 Voxt 未跑。Voxt-165 关闭交协调复审。

## 2026-12-15 d · Voxt-165 复审修正与冷读（Steps 1／6／10）

**修正内容**：Step 1 不再写「识别模型只读固定帧」这一假绝对；改成 helper 每 100 ms 发一帧、实时流在停止前逐帧收到、文件等整段录完，并在台上加 helper 大白话身份（管着麦克风的小程序）、四节点路径、phone 上同时点名 `历史原件 + 模型副本` 与 `实时流/文件` 两个消费者；Step 6 输入框改 `16 kHz（第 3 步）· PCM16 字节（第 4 步）`；Step 10 消费者改为 `识别模型` 并给 Retry 加「再跑一次」。双语 deep 同步。

**冷读材料**：`.bot/out/voxt165-coldread/stock.json` 与同名早期／终相 PNG，覆盖 Steps 1／6／10 × 英中 × 桌面 1440／手机 390，按 `data-animation-phase` 轮询到 phase 0 与终相（Step 1 phase 11、Steps 6／10 phase 3）。中文手机终相文本已确认含 `历史原件 + 模型副本`、`实时流/文件`。

**冷读（模拟初次读者，只看本步图和 caption）**：
- Step 1：问「helper 是什么」→ 台上「helper = 管着麦克风的小程序」；「音频帧是什么」→「音频帧 = 一小段声音」；「为什么切」→ caption／台上「实时流现在收到、文件停止后收到」；「16 kHz／两份副本是什么」→ 路径与脚注标明第 3／6 步再讲（延迟但已点名）。修完后洞 **0**。
- Step 6：问「两份是什么」→ KEPT HISTORY／MODEL COPY 两框加「保持原样／处理只改这份」；「PCM16／16 kHz 哪来的」→ 第 4／3 步。洞 **0**。
- Step 10：问「limiter／dBFS」→ 标题与 `0 dBFS = 满幅`；「副本和留的录音去哪」→ 结尾两行点名识别模型（实时流或文件）与重试（再跑一次）。洞 **0**。

**易读分**：Step 1 R1「helper 把声音每 100 毫秒装成一帧；实时流马上收到，文件等整段录完」；R1 2、R2 2（本步只教「音频帧」，helper 是复述、路径是带步号的概览、实时流/文件是白话）、R3 2、R4 2（英 8＋14 词；中 12＋18 字）、R5 2、R6 2 → **12/12**。Step 6：R1「同一段录音留一份原样进历史，再拷一份给识别模型改」；R1–R6 全 2 → **12/12**。Step 10：R1「限幅器把越线的尖峰压到上限；副本给实时流或文件，留的录音给重试」；R1–R6 全 2 → **12/12**。

**十二项**：Step 1 **23/24**（第 1 项记 1：机制章开头没有代价数字，只给出 100 ms 与实时流／文件差别）；Steps 6／10 各 **24/24**；均 ≥20。

**硬门（dev 4336，ready:true）**：build 137 页；`BOOK=voxt ONLY=3 npm run transcript` 双跑同 md5 **`b473ac93b5a912a1010b5e55231294ee`**、10 步 0 flag；`mobile` 与 `STEP=1 LANG=zh` 均 no layout breaks（360/390/430）；`deep-check 3` ok（10 步）；`zh-check 3` ok／all clear；`readability 3` 10 步 0 mechanical problem。

**边界**：本模型无图像输入，PNG 未目检；真实儿童冷读与真实 Voxt 未跑。Voxt-165 关闭交协调复审。

## 2026-12-15 Voxt-166 重排后：Steps 1–3 按采集代码的真实顺序

上面那张表是 2026-11-25 的八步版本，步号与现在的十步版本不同；重排只改前三步，后面的步不动。本次只给新 1–3 步打分，旧表保留作历史记录。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 冷读者洞数 | 最差的两条 | 日期 |
|---|---:|---|---:|---:|---|---|
| 1 两个声道并成一路 | 12 | 同一个声音，麦克风按两个声道各送一行数字；helper 把两行平均成一行，后面只看这一行。 | 22 | 0 | #4／#5 未目视（无图像输入）；其余各项 2 | 2026-12-15 |
| 2 重采样成每秒 16,000 个 | 12 | 麦克风每秒送 48,000 个数，helper 每三个换成一个，模型这一路就变成每秒 16,000 个。 | 22 | 0 | #4／#5 未目视；#10 依据 `CaptureSource.swift:13-30` | 2026-12-15 |
| 3 切成 100 毫秒一帧 | 12 | helper 把这一行每 100 毫秒装一帧，一帧 1,600 个数；实时流切一帧拿一帧，文件等停止。 | 22 | 0 | #4／#5 未目视；其余各项 2 | 2026-12-15 |

- **为什么重排**：公开实现是 `device channels → downmix → resample → PCM16 framer`（`CaptureSource.swift` 的 downmix 与 `MonoResampler`，`Capture.swift:703-737` 的 tap → 合并 → 转换 → `framer.push`）。旧版先讲切帧、再讲合并与重采样，顺序与代码相反，读者会以为帧是从多声道声音直接切出来的。
- **改了什么**：第 1 步改为「两个声道并成一路」，用 −1…1 波高单位的构造值（0.12／0.24 → 0.18 等），把 `2 × 48,000 = 96,000` 与平均后 `48,000` 放在同一屏；第 2 步重采样把 `48,000 ÷ 3 = 16,000` 接上，不再提 1,600；第 3 步才切帧，补 `16,000 × 0.1 s = 1,600`，并写清实时流／文件两个消费者。舞台底部的采集链改成 `MIC · 2 CHANNELS → ONE TRACK → 16 kHz SOUND → 100 ms FRAMES`，本步标在取平均。
- **术语**：声道改定义为「同一段声音的一条信号线，不是第二支麦克风」，每个数说明是「那一刻波的高度」；不再把一路声道说成一支麦克风。
- **手机上必须落在首屏**（复审后修）：三步手机舞台重排到 **282／276／276** 用户单位（原 700／440／700），480 px 宽的桌面舞台不变。英中 × 360／390／430 共 18 组：caption 顶 594–608、controls 底 792–806，全部 `< 844`；0 文字出 SVG、0 文字重叠；可见字最低 10.5（桌面）／11（手机）CSS px，按 CTM 折算。
- **动画证据**（R6 的 2 分由这里支持）：`.bot/out/voxt166-matrix.mjs` 对英中桌面 1440、中文 390 三步，各跑直接 `?step=N` 与「上一步 → ArrowRight」两条入口（第 1 步没有上一步，第二条入口为不带参数的章节页），每例存 early／final 两张图并断言变化：第 1 步 mono row 由无到有、终相含 0.18／0.30／0.42；第 2 步模型条由无到有、终相含 `48,000 ÷ 3 = 16,000`；第 3 步帧框 0 → 10、波形揭示宽度 5 → 625（桌面）／255（手机）、终相含 `= 1,600`。15 例全过，另存 30 张 early／final PNG。
- **深入讲解抽屉**：`.bot/out/voxt166-drawer.mjs` 对英中 × 1440／360／390／430 × 三步打开抽屉，断言 `aria-expanded=true`、焦点落在面板内（`.close`）、文档与 `.deep-body` 横向溢出 0、每个 KaTeX 块与表格都在 `.deep-body` 内、桌面抽屉打开时可见 SVG 字 **11 CSS px**、桌面 caption 恰好 3 行；24 例全过，各存一张 PNG。
- **机械门**：build 137 页；`BOOK=voxt ONLY=3` transcript 双跑同 md5（见 report 本轮记录）；mobile 三宽与 Step 1／2／3 中文步均 no layout breaks；deep-check `ok (10 steps)`；zh-check `ok / all clear`；readability 10 步 0 mechanical problem。
- **未闭合**：真实儿童冷读与真实 Voxt 未运行；PNG 只作协调实读材料，我没有图像输入，所以 #4／#5 仍不写「目视通过」。本步「手机上先把数据变小、再切帧」的顺序按公开实现，未展开 `AVAudioConverter` 的插值算法（第 2 步 deep 已写明只数个数）。

## 2026-12-15 协调固定复审 `39827692` · Voxt-165 Steps 1／6／10

**Voxt-165 原范围关闭；Steps 1／6／10 与相邻接缝各 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** 只评固定版，不扩为后续 Voxt-166 重排、其他步或全章 verdict。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 1 | 12 | helper 每 100 ms 发一小段声音；实时流停止前逐段收到，文件等整段录完。 | 24 | 0 / 0 |
| 6 | 12 | 同一段声音留一份原始录音，另复制一份给识别模型处理。 | 24 | 0 / 0 |
| 10 | 12 | 处理后的模型副本交给实时流或文件，保留的原始录音可用于 Retry。 | 24 | 0 / 0 |

- 首步用 100 ms 和实时流／文件的差别讲清固定短帧要解决的问题；helper、16 kHz、历史原件／模型副本及结尾消费者形成同一条链。Step 6 已说明是否保留录音是独立设置，Step 10 的 Retry 明确限定保留的录音，与公开实现的 `ErrNoRecording` 边界一致，不按无条件保存缺陷处理。
- 固定 build **137 页**；transcript 双跑同 SHA；readability／deep／zh／目标英中三宽 mobile 通过。Steps 1／6／10 的中文 390 px 终相、Step 1 英文桌面终相及中文 early 实图已目检，未见碰撞、裁切或语言错版；`stock.json` 的语言异常不记为产品缺陷。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／部署／辅助技术验证未运行。后续提交只算未审材料，不继承本 verdict。证据 `state/coord-1216-0031-review/fixed-review.md`、固定树 `.bot/out/voxt165-coldread/`。

## 2026-12-15 d · Voxt-167 重采样：输出点由相邻输入算出

- 单元：`Voxt-167`（P1，microphone-to-voice-frames Step 2）。旧图 `3 numbers → 1` 读起来像每三个扔两个；现在同一条时间轴上画第二个构造例子（舞台标 `NEW EXAMPLE` 与 `same length · 44,100 in → 16,000 out`，不是第 1 步那行 48,000 的数）的蓝点输入，两个 16,000 输出时间是琥珀色菱形，第二个落在第三、第四个输入之间。台上直接标 `input 0.20`、`input 0.40`、`output 0 = 0.10`、`output 1 ≈ 0.35`；caption 与定义写明 `sound, speed, and length stay the same`／`声音、速度和长度都不变`、`resample = new numbers at new times, same speed`。推导链是 `44,100 ÷ 16,000 = 2.75625 inputs per output`、`2.75625 − 2 (input before) = 0.75625`、`1 − 0.75625 = 0.24375`、`0.24375 × 0.20 + 0.75625 × 0.40 ≈ 0.35` 与 `0.04875 + 0.30250 = 0.35125 ≈ 0.35`。48,000 反例改成 `output times coincide with every third input time` 加 `coinciding is not copying; the converter filters nearby inputs (not drawn)`；双语 deep 明说 `f=0` 只取 $x_i$ 是直线教学例的性质，不是复制一个输入并扔掉另外两个，真实 `AVAudioConverter` 的滤波器在直线例之外。第 1 步与第 2 步的 `Next` 都写明这是换到第二个构造例子。
- 评分：Step 2 R1「第二个例子每秒送 44,100 个数；电脑在 16,000 个输出自己的时间上，用旁边两个数算出新数 0.35；声音的播放速度和长度不变；48,000 只是输出时间与每第三个输入时间重合，不是复制一个丢掉两个。」R1–R6 各 2 → **12/12**。十二项 **22/24**：`#4` 记 **unrun**（隐藏 caption 的 zh 390／en 桌面图仍把 44,100→16,000 的方向读反或把 0.20／0.40 读成时间位置，并列出缺少插值公式／步骤；不 discard 这些负面部分），其余 11 项各 2（含 `#5` 颜色语义：两图都说蓝色是输入、橙色是输出，没有一种颜色同时表示两件事）。
- 冷读（模拟，不是真人儿童）：本地 `qwen3:4b` 只读第 1 步与第 2 步 caption／舞台文字，复述「把 44,100 变成 16,000，用附近的数据算新数」，正确解释 0.20／0.40／0.35／44,100／16,000／2.75625，并写「没有问题」；原答把 16,000 称作「降速后的采样速度」，但同一句明确说「声音还是原来的快慢和长短」，因此按采样率降低记录，不记成播放速度变慢。`qwen2.5vl:7b` 的 zh／en 终相回答识别输入／输出与两种颜色，未报颜色冲突，但 zh 方向读反、en 把 0.20／0.40 读成时间位置，且都没有写「没有问题」，因此只作补充，不冒充 0 洞。原始答案 `.bot/out/voxt167-coldread/coldread.json`、`.bot/out/voxt167-visual-review/review.json`。
- 机制证据：`.bot/out/voxt167-resample.mjs`（NEGATIVE=1）先导航到章节页再设 `localStorage.lang`，覆盖英中桌面 1440、中文 360／390／430、英文 390 × direct／previous，各存 early phase 0 与 final phase 4 图并断言：early 无输入点／输出标记／公式；final 桌面 6 点、手机 5 点、两个输出标记都是四顶点菱形（按每点到中心的距离验算）、`input 0.20 < output 1 ≈ 0.35 < input 0.40` 的实际 x 顺序、方向行、`same length`／`长度不变`、`same speed`／`速度不变`、三条推导链、乘积和、两条混合公式、48,000 的 `coincide`／`重合` 与 `coinciding is not copying`／`重合不等于复制`、并拒绝旧的 `land on every third input`／`落在每第三个输入上`；0.20／0.40 标签为蓝、0.35 为琥珀；文字不出 SVG、不重叠；手机 controls 底 **792–836 < 844**；最低可见字 10.5（桌面）／11（手机）CSS px。负控把 `output 1 ≈ 0.35` 改成 `0.20` 并把第一条输出路径改成三角形，内容门与几何门都捕获。`report.json` 的 `fails` 为空。
- 硬门（dev 4334）：`npm run build` **137 页**；`BOOK=voxt ONLY=3 node scripts/transcript.mjs http://localhost:4334/learning-sglang` 双跑同 md5 `555e9be5b0f7f9f59eeffff3d89cb18e`、10 步 0 flag；`BOOK=voxt ONLY=3 node scripts/mobile.mjs http://localhost:4334/learning-sglang` 与 `BOOK=voxt ONLY=3 STEP=2 LANG=zh node scripts/mobile.mjs http://localhost:4334/learning-sglang` 均 no layout breaks（360/390/430）；`BOOK=voxt node scripts/deep-check.mjs 3` ok（10 步）；`BASE=http://localhost:4334/learning-sglang BOOK=voxt ONLY=3 node scripts/zh-check.mjs` ok／all clear；`BOOK=voxt ONLY=3 STEP=2 npm run readability` 0 mechanical problem。
- 边界：本模型无图像输入，PNG 未目检；真实儿童冷读、真实 Voxt 与真实滤波器未跑。`AVAudioConverter` 的真实滤波系数仍未画，deep 明说图上是直线混合、真实滤波器在直线例之外。Voxt-167 交协调复审；`#4` 仍未评，下一轮先补这一步的图自身表达评审，再进入 Voxt-168。

## 2026-12-16 协调固定复审 `65ff0d58` · Voxt-166 Steps 1–3

**Voxt-166 原内容范围关闭；Steps 1／2／3 与相邻接缝各 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞。** 共享手机首屏几何问题新增 **Voxt-215（P2）**；不扩其他步、后续 Voxt-167 或全章。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 1 | 12 | 同一声音的两个声道各是一行波高；helper 对应位置取平均，合成一行。 | 23 | 0 / 1 |
| 2 | 12 | helper 把一行从每秒 48,000 个数重采样成 16,000 个；本固定例只讲数量关系。 | 23 | 0 / 1 |
| 3 | 12 | helper 每 100 ms 切一帧，每帧 1,600 个数；实时流逐帧拿，文件等停止。 | 23 | 0 / 1 |

- 公开实现 `91d06c70b00746c0b2b84db12a318240db360f1d` 的采集顺序、mono downmix→resample→PCM16 framer、`48,000 ÷ 3 = 16,000` 与 `16,000 × 0.1 s = 1,600` 均与台上、caption、双语 deep 和 transcript 一致；Steps 1→2→3→4 接缝及实时流／文件消费者边界通过。
- 固定 build **137 页**；目标 readability／deep／zh／英中三宽 mobile 通过；transcript 双跑同 SHA `46a91f2ce856e93dc9cc93e93d65dc1cf62e61945b78cfd91fa5eb187c4fafc8`。英中桌面、中文 390 px 三步及英文桌面 Step 1 代表终相已目检。
- 独立探针 **24 rows／30 failures**：18 个英中 × 360／390／430 px × 三步的 controls 底边均超过 844 px；Steps 1／3 另有 12 个 caption 顶边超过首屏。中文 390 px 的 caption 顶边依次 **897／756／968**，controls 底边 **1143／954／1166**；SVG `outside=[]`、`overlaps=[]`，最低可见字 11 CSS px。故这是纵向阅读断裂，不是文字碰撞或横向出界。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／部署／辅助技术验证未运行。后续 `e00fb083`、`aee9d16c`、`45f1e550` 只算未审材料，不继承本 verdict。证据 `state/coord-1216-0143-review/fixed-review.md`、固定树 `.bot/out/voxt166-probe/report.json`。

## 2026-12-16 协调固定复审 `45f1e550` · Voxt-215／167 Steps 1–3

**Steps 1／2／3 与相邻接缝各 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞；Voxt-215 与 Voxt-167 关闭。** 只评固定版三步及接缝，不扩其他步、后续提交或全章。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 1 | 12 | 两个声道各送一行波高，helper 对应位置取平均，合成一行。 | 24 | 0 / 0 |
| 2 | 12 | 44,100 Hz 例中，每个输出在自己的时间上由相邻两个输入重算；48,000→16,000 的整数间隔也不是每三个扔两个。 | 24 | 0 / 0 |
| 3 | 12 | 重采样后的一行每 100 ms 切一帧，每帧 1,600 个数，再交给实时流或文件。 | 24 | 0 / 0 |

- Step 2 同轴画出蓝色输入与琥珀色输出，第二个输出落在 `0.20` 与 `0.40` 两个输入之间，以 `0.244×0.20+0.756×0.40≈0.35` 展示构造例；另给 `44,100÷16,000≈2.756` 和 `48,000÷16,000=3` 的间隔对照，并明确图上直线混合不是实际滤波器。Voxt-167 原 Step 3 在采集链重排后对应本固定版 Step 2。
- 固定 build **137 页**；目标 readability／deep／zh／英中三宽 mobile 通过；transcript 双跑同 SHA `a3eca5c92a397ac53177db44ca06e24ad235a78c88ddef862ec667983b42c937`。
- 手机与桌面几何审计 **24 rows、0 failures**：手机 caption 顶边与 controls 底边均进入 844 px 首屏，controls 底边为 **792–830 px**，最低可见字为桌面 **10 CSS px**、手机 **11 CSS px**，无 SVG 出界、文字重叠或页面横溢。重采样审计 **12 rows、0 failures**，直接／前步入终相一致；中文 390 px 与英文桌面代表终相已目检。
- 通用矩阵的 12 条 Step 2 失败是过期断言：固定 DOM 已有 `resampleFormula:true` 与 `48,000 ÷ 16,000 = 3`，不再按旧文案 `48,000 ÷ 3 = 16,000` 判失败。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／部署／辅助技术验证未运行。后续 `b7681e98`、`f7493539`、`52825375`、`8dc43929` 只算未审材料，不继承本 verdict。证据 `state/coord-1216-0250-review/fixed-review.md`、`voxt/matrix-report.json`、`voxt/resample-report.json`。

## 2026-12-16 协调固定复审 `8dc43929` · Step 2 重采样数字一致性

**Step 2 与相邻接缝 scoped NO-GO：易读 12/12、原十二项 23/24、1 内容洞、0 最终显示洞；新增 Voxt-216（P1）。** Voxt-167 只对原「抽丢」范围保持关闭；本项是后续标签与算式之间的新一致性缺口，不扩其他步、后续提交或全章。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 2 | 12 | 每个输出在自己的时间位置上，由相邻两个输入按距离重算；声音的速度和长度不变。 | 23 | 1 / 0 |

- 台上显示四舍五入权重 `0.244／0.756`，但 `MicrophoneToVoiceFrames.svelte:171-173` 的 `resampleProductText` 用未舍入权重生成 `0.04875 + 0.30250 = 0.35125`。这些乘积不是台上两个显示权重相乘的结果；读者无法照着可见数字复算。统一显示精度，或把乘积与和改为同一组舍入权重并说明舍入。
- 其余重采样方向、相邻输入位置、44,100→16,000 与 48,000→16,000 对照、真实 converter filter 不在直线教学例内的边界均通过；公开 Voxt 来源固定 `91d06c70b00746c0b2b84db12a318240db360f1d`，每个输入使用 medium-quality `AVAudioConverter`。
- 固定 build **137 页**；目标 readability／deep／zh／英中三宽 mobile 通过；transcript 双跑同 SHA `34eaaca7ace2596776f102aab8d6071da856b732ef0701fe251197e471e63164`。重采样审计 **12 direct／previous desktop/mobile rows、fails=[]**；英中桌面与手机代表终相、接缝图已目检，无最终显示洞。
- 冷读中已被 transcript 或 deep 回答的指控不另计洞；输出量级担忧不构成本步机制错误，也未新增为第二个内容洞。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／部署／辅助技术验证未运行。后续 `b7681e98` 只算未审材料，不继承本 verdict。证据 `state/coord-1216-0410-review/fixed-review.md`、`voxt/voxt167-resample/report.json`。

## 2026-12-15 d · Voxt-216 精度修复

**Step 2 与相邻接缝：1 个内容洞已修；机械门全过；`#4` 未由作者目视，等协调复审。**

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 2 | 12 | 每个输出在自己的时间位置上，由相邻两个输入按距离重算；声音的速度和长度不变。 | 待复审（协调固定 23/24 的那个洞已补） | 0 / 0 |

- 修复：手机视图的乘积行改为从同屏显示的 3 位小数权重算出 `0.0488 + 0.3024 = 0.3512 ≈ 0.35`；桌面保留 5 位小数 `0.04875 + 0.30250 = 0.35125 ≈ 0.35`。`MicrophoneToVoiceFrames.svelte` 新增 `resampleProductPhone`，只在该视口使用；未改已通过的 output 0／1、44,100 位置、48,000 对照或真实滤波器边界。
- 审计：`voxt167-resample.mjs` 现在按视口要求乘积字符串，并从 DOM 解析同屏的权重行与乘积行，逐项验算 `p1 = w1×0.20`、`p2 = w2×0.40`、`sum = p1+p2`、结果约等于 `0.35`；负控把手机权重 `0.756` 改成 `0.757`，`product2` 断言捕获。12 cases、`fails=[]`。
- 证据：build 137；transcript 双跑同 md5 `555e9be5b0f7f9f59eeffff3d89cb18e`、10 步 0 flag；mobile 三宽与 `STEP=2 LANG=zh` 均 no layout breaks；deep-check ok（10 steps）；zh-check ok／all clear；readability `STEP=2` 0 mechanical problem；`git diff --check` 通过。
- 冷读：qwen3 30b 精确算出手机 `0.244×0.20=0.0488`、`0.756×0.40=0.3024` 并确认与乘积行一致（YES），桌面同样 YES；这是辅助复算，不是真实儿童。`#4 图自己说话` 未由作者目视，不记 24/24。真实儿童冷读、真实 Voxt／AVAudioConverter 未跑。
- 上一轮 `c42f1a8f` 误把 output 0／caption 改动当成 Voxt-216；本轮已在新提交恢复到 `4da2aa78` 行为，只保留精度修复。更正记录见 `.bot/out/report.md` 的 21:32 节。


## 2026-12-15 d · Voxt-168／169／170 复审修正二轮（Steps 4／5／7）

协调复审判上一轮不通过（PCM16 负例事实错、12/12 与 0 洞无据、dB 释义与增益步冲突、矩阵未验对象）。本轮逐项修，并**撤回上一节的 12/12 与 0 洞**，按 EVAL 诚实重评；Steps 1–3／6／8–10 与 Voxt-216／167 不动。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 日期 |
|---|---|---:|---|---:|---:|
| 4 | 11 | 一次声音的数 0.5 乘 32,767 去掉小数得 16,383；整数除以 256 得 63 余 255，先存余数 255，再存 63，两个字节拼回 16,383。 | 22 | 0 / 0 | 2026-12-15 |
| 5 | 11 | 你停下录音时，剩下 100 个样本也装成最后一帧；按每秒 16,000 算是 0.00625 秒＝6.25 毫秒，占 200 字节，不补齐，沿 flush → capture.pcm → session 送出。 | 22 | 0 / 0 | 2026-12-15 |
| 7 | 11 | 高通把拐点 80 Hz 以下的声音调小；50 Hz 的嗡声变成原来的 0.151 倍（−16.4 dB），200 Hz 基本不变。 | 22 | 0 / 0 | 2026-12-15 |

**R1–R6（0/1/2）**：三步均 **11/12**：R1 2、**R2 1**、R3 2、R4 2、R5 2、R6 2。R2 不给 2 是因为每步新词都超过 1 个：Step 4 `byte／trunc／little-endian`；Step 5 `flush／session／capture.pcm`；Step 7 `high-pass／Hz／dB／corner`。这些词多数当场有白话，但“一步一个新词”不成立。EVAL 要求易读满分才算完成，所以这三步本轮**不算完成**，只把事实与洞修掉；是否接受 11/12 交协调复审，不自行写 12/12。

**原十二项**：三步均 **22/24**：`#1` 记 1（机制步没有再讲代价数字）；`#4` 记 1（本模型无图像输入，未目视）；其余各 2。

**冷读逐项对照（qwen3:30b，`newcomer: current transcript only`，`.bot/out/voxt168-170-coldread/coldread.json`）**：三步复述都正确（S4「先存余数再存另一个数」、S5「停掉录音时剩下的也装成最后一帧」、S7「减少副本里的嗡嗡声，原录音不变」）。它的「看不懂」是把每一行连定义一起列出，不能按行数当洞；作者逐项对照处理如下，处理完没有仍无解释项，作者自检记 **0 个真实内容洞**（不是真实儿童冷读）。

| 步 | 冷读列出的项 | 处理 |
|---|---|---|
| 4 | `byte`、`trunc`、`little-endian`、`remainder`、`groups of 256`、`two’s complement`、`FF`、`0–255／256 values` | byte 定义「0–255 的格子」；trunc 定义「去掉小数只留整数」；little-endian 定义「低字节先放」；`remainder→leftover`、`groups of 256→how many 256s`；**删除 `two’s complement／FF FF`**（见下）；0–255／256 由 byte 定义给出。 |
| 5 | `flush`、`session`、`capture.pcm`、`FULL／FINAL FRAME`、`samples`、`bytes`、`loops` | flush「送出剩下的」、session「这次录音」；capture.pcm 加脚注「helper 送的帧消息」；FULL/FINAL FRAME 是自明标签；samples／bytes 在第 3／4 步已定义；loops 是 LoopProgress 界面徽标，不是内容。 |
| 7 | `high-pass`、`Hz`、`dB`、`corner`、`response`、`BEFORE／AFTER` | high-pass 定义「拐点以下调小」；Hz「每秒次数」；dB「响度变化，负数是变小」；corner「开始变小的位置」并在脚注给 80 Hz＝−3.01 dB；`response→becomes`；BEFORE/AFTER 是自明标签。 |

**修的事实错误**：上一轮写「`−1` 存成 `FF FF`」是错的：公式 $\operatorname{trunc}(-1\times32{,}767)=-32{,}767$，little-endian 字节是 `01 80`，而 `FF FF` 是整数 `−1`。本轮删除该例；舞台与双语 deep 只说「本例只展开非负数」，负数字节留到后面，符合 Voxt-168 允许的显式非负范围。dB 释义同步改为「响度变化，负数是变小」，与第 9 步 `+7 dB` 变响不冲突。

**EVAL 动画矩阵（18/18，读同一对象）**：`.bot/out/voxt168-170-matrix.mjs` 对 Steps 4／5／7 × {English desktop、中文 desktop、中文 390} × {`?step=N`、前一步+ArrowRight}，每例存 early `phase 0` 与 final 图，并读 DOM 上的对象值写进 `report.json`：Step 4 读 `[data-pcm-int]`（0/6 相都是 16383）与 `[data-byte1]/[data-byte2]`（null→255／63）；Step 5 读 `[data-frame]` 对象的 seq/samples/bytes（0→3，尾帧 100 样本／200 字节，两帧完整帧各 1600／3200）；Step 7 读 `[data-wave]` 的振幅与 `getBBox().height`（50 Hz `hum-before` 34→`hum-after` 5.15、高度 68→10.2，200 Hz 前后一致）。每例核对 `data-animation-step` 与中文 `lang=zh`；`fails=[]`。

**机械门（worktree-local `npm install`，plain `npm run build`；preview 4325，BOOK=voxt ONLY=3）**：build **137 页**；transcript **10 步 0 flag**；mobile `STEP=4/5/7` 英中各 **no layout breaks at 360, 390, 430 px**；deep-check 3 ok；zh-check ONLY=3 ok／all clear；readability ONLY=3 0 mechanical problem；`git diff --check` 干净。

**边界**：真实儿童／真人 newcomer 冷读、真实 Voxt／AVAudioConverter／DFlash 未运行；`#4` 未目视；R2=1 使易读非满分，不写「完成」。同章 Voxt-171／172／173 未做。


## 2026-12-15 d · Voxt-173／171／172 复审修正（Steps 1／8／9／10）

**范围**：只修同章三步复审 finding（以及复审指出的手机纵向预算、探针豁免、derivation 来源），不动 Steps 2–7 与全章。待协调复审。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 1 | 12 | 麦克风送两行波高，helper 一列一列取平均，每列两个输入得出一个输出，最后一行三个数。 | 23 | 0 / 0 |
| 8 | 12 | 语音检测把 100 ms 一帧拆成五个 20 ms 小段（每段 320 个样本），要连续三小段都高出噪声 10 dB 且高于 −60 dBFS 才开始；文件路合并语音段，实时流凑够三片才打开并补回起点。 | 23 | 0 / 0 |
| 9 | 12 | 这次轻声 −30 要提到目标 −23，四项上限里取最小得 7 dB，波形变成约 2.24 倍高。 | 23 | 0 / 0 |
| 10 | 12 | 限幅器把越界尖峰降到 −1 dBFS（满幅的 0.89 倍）；它的乘数 g 降到约 0.58，再花 50 ms 恢复到 1，不是把波峰削平。 | 23 | 0 / 0 |

- **易读（R1–R6）**：四步均 **12/12**。R1 用 qwen3:30b 冷读代理复述正确（Steps 1／8 的未解释项为 NONE；Steps 9／10 的「看不懂」是把已定义的公式符号逐行罗列，不按洞计，真实儿童未跑）。R2 每步只讲一个机制（取平均／语音检测开始／增益／限幅），其余次级词都在当步带白话（R3）。R4 机械 `readability STEP=1/8/9/10` 0 问题。R5 有尺度（2.24 倍高、三片 60 ms、每 20 ms 320 个样本）。R6 由矩阵实测对象／数值变化（mono 0→1→2→3、g 0.58→1）。
- **原十二项**：四步均 **23/24**：`#1` 记 1（机制步没有再讲代价数字）；`#4` 的几何由 DOM 实测，图像肉眼审美仍留给协调人／主人，不自行声称「已看图」；其余各 2。
- **修的内容**：Step 1 逐列动画（每相点亮同列 A／B 两输入、算式、一个输出，末相三列；桌面带 `column k of 3`）。Step 8 台上（桌面与手机）都有 `100 ms = 5×20 ms`、`20 ms × 16,000/s = 320`、`> noise + 10 dB`、`> −60 dBFS`、`file: merge speech regions`、`streaming: opens after N slices, backfills start`；手机改为单面板 + 一行反例，纵向压到 306 viewBox 单位。Step 9 用 `Math.min` 从四项上限推导增益；桌面与手机都显示 `min(target −23−(−30)=7, max 12, noise 15, headroom 17) = 7 dB` 与 `10^(7/20) ≈ 2.24`。Step 10 新增乘数轨道：phase 2 标记降到 0.58，phase 3 沿 50 ms 曲线回到 1，`data-limiter-g` 实测 0.58→1.00；手机改为单面板叠加前后峰 + 小轨道，纵向压到 274。
- **来源**：`src/voxt/numbers.ts` 新增 `VOXT_VAD_ONSET_OVER_NOISE_DB`、`VOXT_VAD_ABS_FLOOR_DBFS`、`VOXT_GAIN_*`、`VOXT_LIMITER_RECOVERY_MS`；`VOXT_QUIET_GAIN_DB = Math.min(target, max, noise, headroom)`，不再手写 target−speech；路由的「三片」由 `VOXT_VAD_ONSET_FRAMES` 派生。手机与桌面共用同一常量。
- **机械门（worktree-local npm install，dev 4325，BOOK=voxt ONLY=3）**：build **137 页**；transcript **10 步 0 flag**；mobile 全章 360/390/430 **no layout breaks**，`STEP=1/8/9/10 LANG=zh` 各 no layout breaks；deep-check 3 ok；zh-check ONLY=3 ok／all clear；readability `STEP=1/8/9/10` 各 0 mechanical problem；`git diff --check` 干净。
- **手机纵向预算（自定义探针，390，实际 `controls.bottom`）**：Step 1 816、Step 8 **797**、Step 9 792、Step 10 **804**；另测 360／430：Step 8 **823／838**、Step 10 **833／840**，均 ≤ 844。先前 977／932 的首屏断裂已消除。
- **动画矩阵**：`.bot/out/voxt171-173-matrix.mjs` 4 步 × {English desktop、中文 desktop、en 390、zh 390} × {direct、previous} = **32 例全过、fails=[]**；每例检查内容、早相为空、重叠 0、出界 0、最低字号英 10.5／中 11 CSS px、手机 controls ≤844；Step 1 mono 0→1→2→3；Step 10 `data-limiter-g` 0.58→1.00 且终相有恢复曲线。PNG（32 张）在 `.bot/out/voxt171-173-matrix/`。
- **冷读**：`qwen3:30b` 代理（`.bot/out/voxt171-173-coldread/`）；不是真实儿童，真实儿童／真人冷读未跑。
- **边界**：真实儿童／真人冷读、真实 Voxt／AVAudioConverter 未运行；`#4` 图像肉眼审美留给协调人／主人，矩阵只证明 DOM 几何与时机。

## 2026-12-16 d · Voxt-217 手机首屏纵向布局（microphone-to-voice-frames Steps 2／4／5／6）

**范围**：只修协调复审 Voxt-217 的手机纵向布局（Steps 4–6 direct 入口 controls 出首屏、Step 2 英文 430×900 controls bottom 858.5），并顺带压同章共享手机预算下仍会出首屏的 Step 7／9（不改桌面几何、不改机制与动画相位）。

**修复前复现（自建探针 `.bot/out/voxt217-phone-fit.mjs`，430 px）**：Step 2 **858.5**、Step 4 **1104.67**、Step 5 **1026.11**、Step 6 **1058.84**，360 px 同组 **1042.05／977.48／1004.38**，均 > 844。

**改法**：手机 viewBox 高度 Step 2 322→305、Step 4 510→306、Step 5 450→306、Step 6 475→305、Step 7 480→306、Step 9 320→305；Step 4 的两列并排、样本与字节合成一行；Step 5 的 full／partial 帧压到 40 单位、每帧样本与字节一行；Step 7 两条 after 文案居中到 W/2；Step 2 的 48k 重合说明合成一行（`重叠 ≠ 复制` 保留）。所有机制对象（路由、WAV 字节、切点、两块、预览与 Final、高通前后、增益、限幅）和 4–12 个相位不变。

**修复后（114 例 = en／zh × 360／390／430 × direct／前一步 × 10 步，第 1 步无前一步）**：`controls.bottom` 最大 **843.89**（Step 1，未改）；本次六步最大 **837.55**；图→caption→controls 阅读顺序全部成立；SVG 文字出界 **0**、文字互撞 **0**。逐相位扫描（6 步 × 2 语言 × 3 宽度 × 全部相位 = **192 个样本**）**0 failures**，并据此修掉两个只在中间相出现的英文字出界（Step 7 after 行）和一处中间相 1px 互撞（Step 2 输入标签 vs 说明行）。

**机械门（静态构建 + 本地 4401 服务，BOOK=voxt ONLY=3）**：build **137 页**；transcript **10 步 0 flag**（桌面无 diff）；mobile 英中 360/390/430 **no layout breaks**；`STEP=4/5/6/7 LANG=zh` 字号门全过；readability **0 mechanical problem**；zh-check **all clear**；deep-check 3 **ok**；`git diff --check` 干净。

**边界**：真实儿童／真人冷读与真机未跑；`#4` 图像审美留给协调人／主人；本轮只改手机几何，未重打内容分（Steps 1／8／9／10 仍按 12/12、23/24；Steps 4／5／7 仍按 11/12、22/24 待协调复审）。Voxt-217 待协调复审关闭。

## 2026-12-16 协调固定复审 `a1bc57ce` · Voxt-174 ready 导航与手机几何

**Steps 4／7、Step 3→4→5 接缝及 Ch.37 Step 1→2 的 ready 导航 scoped GO：各 12/12、24/24、0＋0 洞，Voxt-174 关闭。Steps 2／5／6／8／9／10 各 12/12、23/24、0 内容洞、1 最终显示洞 scoped NO-GO；共享手机纵向阅读断裂仍归 Voxt-217，保持开放。只覆盖 pinned 步、接缝和导航，不扩其他步、后续提交或全章。**

| 步 | 易读 /12 | 原十二项 /24 | 内容洞 / 最终显示洞 | verdict |
|---|---:|---:|---:|---|
| 2 | 12 | 23 | 0 / 1 | NO-GO（Voxt-217） |
| 4 | 12 | 24 | 0 / 0 | GO |
| 5 | 12 | 23 | 0 / 1 | NO-GO（Voxt-217） |
| 6 | 12 | 23 | 0 / 1 | NO-GO（Voxt-217） |
| 7 | 12 | 24 | 0 / 0 | GO |
| 8 | 12 | 23 | 0 / 1 | NO-GO（Voxt-217） |
| 9 | 12 | 23 | 0 / 1 | NO-GO（Voxt-217） |
| 10 | 12 | 23 | 0 / 1 | NO-GO（Voxt-217） |

- 固定 build **137 页**，目标 readability／deep／zh／英中三宽 mobile 通过，transcript 双跑同 SHA；独立 Voxt 复核已完成。`Error: no ready chapters matched` 是 ready-only roster 行为，`preExistingOverflow:true` 不归 Voxt-174。
- 真实儿童冷读、实时动画 pacing、真实 Voxt／realtime session／模型／GPU／部署和辅助技术验证未运行。

## 2026-12-16 协调固定复审 `b4041119` · Voxt-190 采集数字与合成语音解释

**Ch.16 Steps 2／3 与 Step 1→2→3→4 接缝 scoped GO：各 12/12、24/24、0＋0 洞，Voxt-190 关闭。只覆盖 pinned 的 SplitPCM fixture、五段 dictionary clips、`NOT RUN HERE` 标签、手机总计／时长与合成语音解释，不扩其他步、后续提交或全章。**

| 步／接缝 | 易读 /12 | 原十二项 /24 | 内容洞 / 最终显示洞 | verdict |
|---|---:|---:|---:|---|
| Step 2 | 12 | 24 | 0 / 0 | GO |
| Step 3 | 12 | 24 | 0 / 0 | GO |
| Step 1→2→3→4 | 12 | 24 | 0 / 0 | GO |

- 固定审计 **1536 checks、256 states、failureCount=0、failures=[]**；最低字号 **10.118 CSS px**，手机 controls 最大底边 **838.44**。代表 direct／previous、桌面／手机截图已目检，证据归档于 `state/coord-1216-1120-review/d190/`。
- 早先 `--help` 审计与错误工作树的 4501 重跑不作证据。独立 pinned 复核因 API key 未授权未运行；真实儿童冷读、实时动画 pacing、真实 Voxt／realtime session／模型／GPU／部署和辅助技术验证未运行。
