# 第 19 章评分卡 · Change one session’s node

## 13:40 Omni Ch.19 Steps 2／4 固定复审（2026-12-20）

**固定范围**：k1 `932a27674d8989c46396b988b5962db25c8716bf`（含 scoped ancestor `e3ad3269bac5a01be5fd2f7a453a39315bff2d52`）的 Step 2 与 Step 1→2 接缝、Step 4 与 Step 3→4 接缝；不扩其他步、后续 `33399e43321dd3490197918a3ef7362c3de5bdd4` 或全章，Ch.19 保持 `ready:false`。

| 范围 | 易读分 /12 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---:|---:|---|
| Step 2 与 Step 1→2 接缝 | 11 | 22 | 2 / 0 | NO-GO · Omni-204 保持开放 |
| Step 4 与 Step 3→4 接缝 | 12 | 24 | 0 / 0 | GO · 关闭 Omni-203 |

- Step 2 的独立 C 仍只作为 S 时间线里的文字行出现，没有自己的卡片或关闭过程；读者要在一屏密集文字里同时辨认 A、B、C 和 pending 状态，未闭合 Omni-204 的独立身份要求。深入讲解还把 `session.py:254-257` 写成 close→start，但固定公开实现 `ef7d3106e0aa0d900faf9151c34276e487d5becf` 的 `previous.close()`／`self.start()` 实际在 **262／263 行**；`apply_pending` 的引用同样未落到方法实现。两处均记为内容洞，不另立 finding。
- Step 4 保留同一个 S、A、B 和 600 ms，明确 `adopt` 只复制 `session_language`，不再把上一段尾部当成 append 输入；Step 3→4 接缝通过，Omni-203 的已审范围关闭。
- 固定 build **145 页**，目标 readability／deep／zh／英中三宽 mobile 与 `diff --check` 全过；transcript 双跑同 SHA-256 `291b5f00279c705f781f8fb083e259ead40d599accddded62bd86d43bbdb27b9`。Step 2／4 审计各 **13 entries、79 stage（含 2 reduced）＋8 deep states、failures=[]**；中文 390 px 代表图已目检，机械门不判断 C 是否有独立可见身份。
- 后续 `33399e4332` 把 Step 2 改为 S／C 独立卡片链并修正引用，只算 **Omni-204 未审修复材料**，不回写本次 verdict。独立 pstack-reviewer 因 API key 未授权未运行；真实儿童冷读、公开实现测试、真实 session／模型／GPU、辅助技术和全站回归未运行。证据 `state/coord-1220-1340-followup/fixed-review.md`。

## 2026-12-20 13:10 固定协调复审 `03661f1204` · Omni-202 Step 3

- **范围**：只审 Ch.19 Step 3 与 Step 2→3→4 接缝，不扩其他步、后续 `e3ad3269ba`／`932a27674d` 或全章；章保持 `ready:false`。后续 Omni-203／204 作者段原样保留，不继承本次 verdict。
- **协调 verdict**：Step 3 与 Step 2→3→4 接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，关闭 **Omni-202**。读者可按 waiting→build/place→adopt→swap→close/cancel-wait→start/settings 复述旧对象、replacement 与 pending 600 的身份和去向。
- **证据**：固定 build **145 页**，目标 readability／deep／zh／英中 360／390／430 px mobile 全过；transcript 双跑同 SHA-256 `eda8f4e36db0624545bf4a20d0885806a1427eec6aa0a8021111e891a9f3bc35`；定向审计 **13 entries、68 stage states（含 2 reduced）＋8 deep states、failures=[]**，M1/S0/F0/X0。来源 `sglang-omni@ef7d3106e0aa0d900faf9151c34276e487d5becf` 的 `session.py:176-202` 已核对，英中代表图已目检。
- **边界**：独立 pstack-reviewer 因 API key 未授权未运行；主评审自行冷读。真实儿童冷读、真实逐次 A/B、公开 Python 测试、真实 session／服务器／模型／GPU、辅助技术和全站回归未运行。证据 `state/coord-1220-1310-review/fixed-review.md`。

## 2026-12-20 · Omni-204 作者返工：Step 2 提前关闭反例

**作者材料，finding 保持开放，不转成协调 verdict。** general reviewer 首轮为 **NO-GO：11/12、20/24、2 内容洞、1 最终显示洞**，指出手机末相漏掉 C 的移除和取消等待、关闭操作缺少白话、`configured · tts` 与台上不符、未画出的 `adopt`／`start` 混进图上数字，以及中文取消动作主语错误。逐项修正后曾 scoped GO。后续定点复审又发现 close 引用错误和 C 没有独立可见身份；新一轮返工改为 S／C 两条独立卡片链、11 相，修正 `pending none` 与 pending 600 的矛盾、append 引用和旧 deep。general reviewer 最终 **scoped content GO：Ch.19 Step 2 与 Step 1→2→3 接缝为 12/12、24/24、0 内容洞、0 最终显示洞**；最终 artifact 复核同样 **GO，stale evidence 0**，must-fix 0。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 2（含 Step 1→2→3 接缝） | 12 | S 先把 600 ms 存到以后，回答 A 仍用 400 ms；C 提前关闭，所以存下的 600 ms 没有用上。 | 24 | 0 / 0 | GO · 作者材料 |

- S 在自己的卡片里保留 append→pending 600→configured→accepted，回答 A 和 active TTS 始终用 400 ms。独立的 C 也在自己的卡片里先展示 append→pending 600→configured→accepted，再于回答结束前关闭：从 session 注册表移除、取消并等待输入 task、旧 400 关闭、pending 未用、没有新 TTS，接受的更新不会重建当前请求。手机末相和 reduced-motion 保留两条完整链，Step 3 只跟随 S。
- 固定 `sglang-omni@ef7d3106e0aa0d900faf9151c34276e487d5becf` 的 `session.py:150-215,273-286,291-296`；其中 `273-286` 覆盖 append 的 `payload.data={"accepted":true}` 与 return，`208-215` 是 `ComponentSession.close`，`291-296` 是 `ComponentHooks.close`。后者先 pop C，前者设置 `is_closing`，取消并 gather 旧输入 task，再关闭当前组件；close 路径没有 `apply_pending`，因此不会 build、adopt 或 start replacement。C 是按源码构造的反例，未运行真实 session、服务器或 Python 测试。
- `.bot/out/omni19-audit/report-s2.json` 为 **13 entries、123 stage（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0。覆盖英中桌面与 360／390／430 px、direct／previous、11 相、双语抽屉、ARIA、S／C 对象身份、C 的完整输入与关闭顺序、文字几何与实际字号。最低桌面／手机可见字 **11.000042／10.999994 CSS px**，手机 controls 最大底边 **842.796875 < 844**。
- 最终恢复 `ready:false` 后 build **145 页**；transcript 双跑同 SHA-256 `814bc79adaf81ed47ec03e667e76025789388baf2e0905871907e9e23f3d1092`、4 steps、0 flags；Step 2 readability **0**；deep-check、zh-check、英文章节与中文 Step 2 三宽 mobile 全过；`git diff --check` 通过。transcript 索引未加入本章。
- 代表图 `.bot/out/omni19-audit/s2-zh-390-direct-final.png`、`s2-zh-390-direct-p5.png`、`s2-zh-390-direct-p8.png`、`s2-zh-390-direct-p9.png` 与 `s2-en-1440-direct-final.png` 已生成；当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、公开 Python 测试、真实 session／服务器／模型／GPU、辅助技术和全站回归未运行。检查使用本树 **4789** dev server，轮末关闭。下一单元取 Omni-205。

## 2026-12-20 · Omni-203 作者返工：Step 4 独立测试、auto 反例与章末接缝

**作者材料，finding 保持开放，不转成协调 verdict。** general reviewer 首轮为 **NO-GO：12/12、22/24、2 内容洞、1 最终显示洞**，指出独立 `synthesizer` 公式复用了 S 的 `L_1`，手机相位与末相漏掉测试身份和操作。逐项修正后，同一 reviewer 终审 **scoped GO：Ch.19 Step 4 与 Step 3→4→Ch.20 Step 1 接缝为 12/12、24/24、0 内容洞、0 最终显示洞**，must-fix 0。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 4（含 Step 3→4→Ch.20 Step 1 接缝） | 12 | 新 TTS 只继承中文，停顿仍是 600 ms；auto 遇到英文句子会选英文。两个测试不属于 S，S 没有关闭。 | 24 | 0 / 0 | GO · 作者材料 |

- S 的旧／新 TTS 继续演示 `None → Chinese`、复制后关闭旧节点并启动新节点，600 ms 只属于 S。独立公开替换测试点名 `first`、`replacement(voice="b")`、`adopt(first)` 和数字句结果；另一个公开测试点名 `synthesizer`，给出 `"Hello there." → "English"`。手机三行卡与 reduced-motion 末相保留这些身份、操作、结果及独立性。pinned `test_streaming_cascade.py:4462-4483,4486-4492` 与 `synthesizers.py:311-351`，commit `ef7d3106e0aa0d900faf9151c34276e487d5becf`；两个 Python 测试均未运行。
- 末相让 S 保持打开，双语 deep 和 MDX 同步另起 `/v1/realtime` 示例。Ch.20 Step 1 接着回答三组结果：回答文字与状态、`session.closed` 或清理错误、WebSocket 关闭消息。公式直接用 `synthesizer.session_language="Chinese"`，不再借用 S 的符号。
- `.bot/out/omni19-audit/report-s4.json` 为 **13 entries、79 stage（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0。覆盖英中桌面与 360／390／430 px、direct／previous、七相、双语抽屉、ARIA、对象身份、文字几何与实际字号。最低桌面／手机可见字 **11.000004／10.999994 CSS px**，手机 controls 最大底边 **842.796875 < 844**。
- 最终恢复 `ready:false` 后 build **145 页**；transcript 双跑同 SHA-256 `a5b9622e35c3bd1a81327346aa3b8ee491b0f0af3eccb27efece02c2dc91b288`、4 steps、0 flags；Step 4 readability **0**；deep-check、zh-check、英文章节与中文 Step 4 三宽 mobile 全过；`git diff --check` 通过。transcript 索引未加入本章。
- 代表图 `.bot/out/omni19-audit/s4-zh-390-direct-final.png`、`s4-zh-390-direct-p4.png`、`s4-zh-390-direct-p5.png` 与 `s4-en-1440-direct-final.png` 已生成；当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、公开 Python 测试、真实 session／服务器／模型／GPU、辅助技术和全站回归未运行。检查使用本树 **4789** dev server，轮末关闭。下一单元取 Omni-204。

## 2026-12-20 · Omni-201 作者返工：Step 2 消息顺序

**作者材料，finding 保持开放，不转成协调 verdict。** general reviewer 终审与最终消费者复审均 **scoped GO：Ch.19 Step 2 为 12/12、24/24、0 内容洞、0 最终显示洞**，must-fix 0。实际输出保存在 `.bot/out/omni201-reviewer.md`。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 2 | 客户端让 session 存 600 ms；`ComponentSession` 存下并发 `configured`，`ComponentHooks.append` 再发 `accepted`，但 A 仍用 400 ms。 | 12 | 24 | 0 / 0 | GO · 作者材料 |

- 台上按相位展示 `CLIENT APPEND` 的 `payload.type=configure` 与 `nodes.tts.sentence_pause_ms=600`，`ComponentSession.configure` 消费并保存 pending 600，`ComponentSession` 向 session 输出读取器发 `configured`，`ComponentHooks.append` 最后向客户端返回 `accepted`。两个事件和消费者在末相同时保留。A 始终用 400 ms，两个消息都不启用 600 ms。手机末相也保留生产者、payload、消费者和差值。
- pinned `session.py:125-148,150-202,263-276` 支持顺序：`configure` 存下完整候选并发 `CONFIGURED`；`ComponentSession.append` 返回后，`ComponentHooks.append` 设置 `payload.data={"accepted":true}`。commit `ef7d3106e0aa0d900faf9151c34276e487d5becf`。双语 deep 与 MDX 使用同一顺序，未运行真实服务器或模型。
- `.bot/out/omni19-audit/report-s2.json` 为 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0。11 个正常入口依次经过 append→pending→configured→accepted→recap；最低可见字 **10.99999390625 CSS px**，手机 controls 最大底边 **829.703125 < 844**。
- 最终 build **145 页**；transcript 双跑同 SHA-256 `bb0c5d0bdfc430ae34a4c8d34f5b7e8f81c31ed02bb617d11980cf2eee6f1569`、4 steps、0 flags；Step 2 readability **0**；deep-check、zh-check、英中 Step 2 三宽 mobile 全过；`git diff --check` 通过。本章最终恢复 `ready:false`。
- 代表图 `.bot/out/omni19-audit/s2-zh-390-direct-final.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 session／服务器／模型／GPU、辅助技术和全站回归未运行。检查使用本树 **4789** dev server，轮末关闭。下一单元取 Omni-202。

## 2026-12-20 · Omni-200 作者返工：同一 session 与 reply 地图

**作者材料，finding 保持开放，不转成协调 verdict。** general reviewer 终审 **scoped GO**：Ch.18 Step 4→Ch.19 Step 1 及 Ch.19 Steps 1–3 的身份链各 **12/12、24/24、0 内容洞、0 最终显示洞**，must-fix 0。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| Ch.18 Step 4→Ch.19 Step 1 | 12 | 回到同一个 S 的 open；A 是当前模型回答，下一 prompt 产生回答 B，profile 仍是 200 ms，S 的 TTS 停顿是 400 ms。 | 24 | 0 / 0 | GO · 作者材料 |
| Ch.19 Steps 1–3 身份链 | 12 | 同一个 S 里，A 结束后，存下的 600 ms 进入新 TTS，B 的中文回答在那里播放；pending 已清空。 | 24 | 0 / 0 | GO · 作者材料 |

- Ch.18 Step 4 的底图持续标明 S、当前模型输出 A、B 的模型输入 prompt、下一模型输出 B。Ch.19 Step 1 从 open 回放同一个 S，时间点早于 A、B 和 Ch.18 Step 4 的重启；Step 2 保留同一个 A；Step 3 把常量 `NODE_REPLY_B_TEXT = '你好，又见面了。'` 作为 B 的构造模型输出交给 TTS，不再把它写成用户的下一 prompt。
- 首轮 reviewer 为 **NO-GO（12/12、23/24）**：手机末相丢了 A 和 pending 清空结果。手机旧卡现保留 `A DONE` 与 `closed`，末相 recap 增加 `pending none`；桌面也保留 A。后续纠偏恢复 Ch.18 的 `when it is created` 与严格禁止 `at open` 的回归断言，并让 Step 4 的旧／新 TTS 都标明 S、旧卡保留 A。最终复审确认末相及 reduced-motion 都保留两个回答身份、B 的中文文字和清空结果。
- 定向审计：Step 1 **10 entries、42 stage（含 2 reduced）＋8 deep states**；Step 2 **13／57＋8**；Step 3 **13／68＋8**；均 `failures=[]`、M1／S0／F0／X0。Ch.18→19 接缝 **8 entries、failures=[]**。最低可见字 **10.99999390625 CSS px**，手机 controls 最大底边 **842.796875 < 844**。
- 最终 build **145 页**。Ch.18 transcript 双跑同 SHA-256 `277cb8886445055636bc34a55771dcf8d54cead8966f327149b04a1f9c372c50`，Ch.19 为 `e21401194dbc4441e4d0f849b7d4b6cafedcf93924a84f235c301b1fbf3c3754`；各 4 steps、0 flags。目标 readability、deep-check、zh-check、英文章节与中文改动步三宽 mobile 全过；`git diff --check` 通过。两章最终恢复 `ready:false`，transcript 索引未加入它们。
- 代表图 `.bot/out/omni19-audit/s3-zh-390-direct-final.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 session／服务器／模型／GPU、辅助技术和全站回归未运行。检查使用本树 **4789** dev server，轮末关闭。

## 2026-12-17 · Omni-171 作者返工：Step 4 英文手机收尾问题

**作者材料，finding 保持开放，不转成协调 verdict。** 英文手机末相把 `realtime close returns what?` 缩为 `realtime close result?`。桌面英文、中文、`pending 600 → active 600`、`adopt` 的 `None → "Chinese"` 动画和节点替换机制均未改。general reviewer 终审 **scoped GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**，must-fix 0。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 4（含 Step 3→4→Ch.20 Step 1 接缝） | 12 | 新 TTS 记住中文，仍用 600 ms 停顿；下一步要问关闭 realtime session 会返回什么结果。 | 24 | 0 / 0 | GO · 作者材料 |

- 基线 `.bot/out/omni171-before-geometry-v2/report.json` 为 **6 entries、36 states、6 个末相溢出**。英文 430 px direct／previous 的左右溢出均为 **1.03125 CSS px**。修复后 `.bot/out/omni171-reviewer/report.json` 为同矩阵 **failures=[]**；430 px 两侧余量均为 **23.3828125 CSS px**，最低可见字 **10.99999390625 CSS px**，controls 底边 **842.796875 < 844**。
- Step 3 仍问 `adopt(previous)` 复制什么，Step 4 回答只复制 `session_language`。Ch.20 Step 1 用三组未决结果回答关闭问题：回答文本和状态、`session.closed` 或清理错误、WebSocket 关闭消息。双语 deep 的 `Next` 仍指向同一个 `/v1/realtime` 新例。
- 最终 build **139 页**；transcript 连跑同 SHA-256 `8ccbb0b61598f3bf71e8c712a2172da2b7fc9db4ce062c9605e8c4f81952462f`、4 steps、0 flags；Step 4 readability **0 mechanical problems**；deep-check **ok（4 steps）**；zh-check **all clear**；本章英文及 Step 4 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过。本章只在 scoped 检查时临时 `ready:true`，最终恢复 `ready:false`。
- 代表图 `.bot/out/omni171-reviewer/en-430-direct-p5.png` 和 `en-430-previous-p5.png`。主模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 realtime session／服务器／模型／GPU、辅助技术和全站回归未运行。检查使用本树 **4327** dev server，轮末关闭。

## 2026-12-18 02:00 固定协调复审 `c6c7f05891` · Omni-171 scoped GO

**Ch.19 Step 4、Step 3→4→Ch.20 Step 1 接缝各 12/12、24/24、0 内容洞、0 最终显示洞，Omni-171 已审范围关闭。** 不扩其他步、后续 `02cb20691d` 或全章。

- 固定 build **139 页**；目标英中 mobile、readability、deep-check、zh-check 与 transcript A/B 均通过。transcript SHA-256 `8ccbb0b61598f3bf71e8c712a2172da2b7fc9db4ce062c9605e8c4f81952462f`。
- 审计 **13 stageEntries、68 stage states、2 reduced states、8 deepEntries，failures=[]**。Step 4 保留 `adopt(previous)` 只复制 `session_language`，Ch.20 Step 1 继续回答 realtime close 的三组结果。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读、实时动画 pacing 和真实 realtime session／模型／GPU／辅助技术验证未运行。证据 `state/coord-1218-0200-review/fixed-review.md`。

## 2026-12-17 · Omni-170 作者返工：Step 1 与 Ch.18→19 手机首屏

**作者材料，finding 保持开放，不转成协调 verdict。** Step 1 手机图由 310 缩到 **298 units**，open patch 卡由 58 缩到 54 units，recap 与脚注上移，字段和动画不变。general reviewer 终审 **scoped GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 1（含 Ch.18→19 接缝） | 12 | 回到 S 创建时，open 把它的发声停顿设为 400 ms；服务器 profile 仍是 200 ms，不用重启。 | 24 | 0 / 0 | GO · 作者材料 |

- 基线在英文 direct／previous 和中文 direct／previous 的 360×800 都复现 controls 底边 **810.8125 > 800**。最终 `.bot/out/omni170-final/report.json` 为 **16 entries、64 stage states、failures=[]**；360×800 最大底边 **797.90625 < 800**，其余手机最大 **827.078125 < 844**，最低可见字约 **11 CSS px**。
- reviewer 独立复跑同一矩阵，并检查 normal／reduced-motion、章间链接与首末机制状态。S 的 open、profile 200 ms、session 400 ms 和不重启边界均保留。`.bot/out/omni170-after-seam.json` 另有 **8 entries、failures=[]**，双语抽屉通过。
- 最终 build **139 页**；Ch.19 transcript 连跑同 SHA-256 `8ccbb0b61598f3bf71e8c712a2172da2b7fc9db4ce062c9605e8c4f81952462f`，Ch.18 为 `9ef98cabcff12d3f22496164d0869deef3bcb11fdc09b12f6db3474d98e2604f`；目标 readability、deep-check、两章 zh-check、英文章级与目标中文三宽 mobile 均通过。两章最终恢复 `ready:false`。
- 代表图 `.bot/out/omni170-final/zh-390x844-direct-ch19.png`。当前模型与 reviewer 均不能读取 PNG，未目检。真实儿童冷读、真实 session／服务器／模型／GPU、辅助技术和全站回归未运行。检查使用本树 **4325** dev server，轮末关闭。

## 2026-12-17 作者 scoped 复审 · Omni-74（4/4）

**general reviewer scoped GO，must-fix 0；只审徽标与 reduced-motion，原内容分不变，Omni-74 保持开放。** Steps 1–4 的 session、pending、TTS 与语言字段都随相位变化，四个徽标保留；reduced-motion 下全部隐藏。全批审计 **104 entries、128 states、failures=[]**，build **139 页**，六章目标硬门通过。

## 2026-12-16 协调固定复审 `48496f8f` · Omni-156 后续 Steps 1–4

**Steps 1／2／3 与 Ch.18→19 接缝各 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。Step 4 与 Step 3→4 接缝 scoped NO-GO：12/12、23/24、0 内容洞、1 最终显示洞。** Omni-156 原机制范围保持已关闭，不重复计数；新增 **Omni-171（P2）** 只记录 Step 4 英文 430 px 终相长句左右各越界约 **1.03125 CSS px**。不扩其他步、后续提交或全章。

- Steps 1–3 固定审计覆盖 session 创建、400 ms override、服务器 profile 与节点替换交棒，接缝和 deep 均为 `failures=[]`。Step 4 审计 **13 entries、68 stage states（含 2 reduced）＋8 deep states**，最低可见字约 **11 CSS px**，手机 controls 最大底边 **842.796875 < 844**；唯一失败为 `en-430-direct` phase 5 的 `pending 600 → active 600 · realtime close returns what?` 出界。
- 固定 build **137 页**；目标 readability／deep／zh／英中三宽 mobile 通过，transcript 双跑同 SHA。主线程已目检 Step 4 英文 430 px 终相图；真实儿童冷读、实时动画 pacing、真实 session／模型／GPU／部署／辅助技术验证未运行。
- 证据 `state/coord-1216-0900-review/k1/`、固定树 `.bot/out/omni19-audit/report-s4.json`；代表图 `state/coord-1216-0900-review/k1/s4-en430-direct-final.png`。

## 2026-12-16 作者跟进复审 · EVAL:127 引用与时间顺序

**作者材料，Omni-156 保持开放。** general reviewer 跟进终审 **GO，无剩余 must-fix**：Step 1 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 1（含 Ch.18→19 接缝） | 12 | 回到 S 创建时，open 把它的发声停顿设为 400 ms；服务器 profile 仍是 200 ms，不用重启。 | 24 | 0 / 0 | GO · 作者材料 |

- 舞台、双语 deep 和 MDX 都明确 Ch.18 的 session 更新在第 2–3 步，Ch.19 回到第 4 步重启之前，第 4 步修改服务器 profile 而不是 S。旧句 `Ch. 18 Step 4 showed later updates`、MDX 的 `before that chapter's later updates` 及中文对应句已删除。Ch.18 的 closing question 改用 `when it is created`，不再提前使用未定义的 `at open`。
- `.bot/out/omni156-seam-report.json`：**8 entries、failures=[]**。探针现在要求正确的 restart 指代、拒绝旧句，并逐步测量两边 drawer 的焦点、`.deep-body` 和 document overflow；英中桌面与 360／390／430 px 的两项 overflow 均为 **0**。
- build **137 页**；Ch.19 transcript 双跑同 SHA-256 `8ccbb0b61598f3bf71e8c712a2172da2b7fc9db4ce062c9605e8c4f81952462f`，Ch.18 为 `00ef8157615b35a89e8aff02ba9b36a759e3884111ba0094327e63902525dff2`；两章 readability、deep-check、zh-check、英中三宽 mobile 全过。`.bot/out/omni19-audit/report-s1.json` 保持 **42 stage states＋8 deep states、failures=[]**。最终两章恢复 `ready:false`。
- 真实儿童冷读、PNG 目检、真实 session／服务器／模型／GPU、辅助技术和全站回归未运行。

## 2026-12-16 作者 scoped 复审 · Omni-156 Step 1 与 Ch.18→19 接缝

**作者材料，Omni-156 保持开放，不转成协调 verdict。** general reviewer 终审 **GO**：Step 1 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 1（含 Ch.18→19 接缝） | 12 | 回到 S 创建时，open 把它的发声停顿设为 400 ms；服务器 profile 仍是 200 ms，不用重启。 | 24 | 0 / 0 | GO · 作者材料 |

- 台上明写回到 Ch.18 Step 4 重启之前的 S 创建时。Ch.18 的 session 更新在第 2–3 步，第 4 步修改服务器 profile。open 前没有 200 ms 的 S 记录；open 直接创建 400 ms 的 S，launch profile 不变。节点选项不需要重启，服务器 profile 修改仍到下一次服务器运行才生效。
- `.bot/out/omni19-audit/report-s1.json`：**10 stage entries、42 stage states（含 2 reduced）＋8 deep states，M=1／S=0／F=0／X=0，failures=[]**。最低可见 SVG 字桌面 **11.000004 CSS px**、手机 **10.999994 CSS px**，手机 controls 最大底边 **842.796875 < 844**。逐相核对 open patch、S 创建、200／400 ms、无重启边界、ARIA、文字几何和 drawer。
- `.bot/out/omni156-seam-report.json`：**8 entries、failures=[]**，核对英中桌面与三宽手机的实际章间链接、双语 deep `Next`、S 的时间顺序、可见文本碰撞和 controls 首屏几何。
- build **137 页**；transcript 双跑同 SHA-256 `7d357964358220d5bad834b50ba1e6be9c6cfa3968f758a314fe778ef36e2a50`；readability、deep-check、zh-check、英中三宽 mobile 均通过。本章仅在 scoped 检查时临时 `ready:true`，最终恢复 `ready:false`。
- pstack-reviewer 因配置模型不存在未运行，改用 general reviewer。真实儿童冷读、PNG 目检、真实 session／服务器／模型／GPU、辅助技术和全站回归未运行。
