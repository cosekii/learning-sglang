# Omni 23 · Magenta RT3: align the offline file

## 协调固定复审 · 2026-12-20 20:00 · Omni-209 关闭，Omni-219 保持开放

- 固定作者 **`58ea6adfe57afa8d0854b9006f9cdc7d9f6ca055`**；只审 **Ch.23 Step 4、Step 3→4 接缝及 Ch.23→Ch.24 交棒**，不扩其他步、后续提交或全章，两章保持 `ready:false`。
- Step 4 与 Step 3→4 接缝各 **12/12、23/24、0 内容洞、1 最终显示洞，scoped NO-GO**，共享既有 **Omni-219** 的英文手机 direct controls／counter 越出 844 px 首屏；Ch.24 Step 1 与实际章际交棒各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。源码与双语 caption 已分清服务器内部 `Client` 和外部 cookbook 调用方，**Omni-209 关闭**，不新增 finding。
- 固定 build **145 页**，目标 readability／deep／zh／英中三宽 mobile 与范围 `diff --check` 全过；Ch.23／24 transcript 双跑分别同 SHA-256 `e203308333ec6d57265fdc27b253d29bc27835ae6e7fb96335e0e9a9b7bac4f9`、`3cf26ee93c387ae7459c32f428c486a462987f38ecb200cd45d888a931bd7c85`。Step 4 审计 **13 entries、90 stage（含 2 reduced）＋8 deep states、24 条 scoped controls 几何失败**，最大底边 `858.59375 CSS px`；Ch.24 Step 1／交棒审计 **10 entries、42 stage（含 2 reduced）＋8 deep states、failures=[]**，最大 controls 底边 `836.5 CSS px`。中文手机代表图已目检。
- 来源固定 `sglang-omni@2fcc90876403dc35c801c28983109fe604983c69`，`sglang_omni/client/client.py` 将 `Client` 定义为 API adapter 使用的内部 client。新增／关闭 finding **0／1**。独立 pstack-reviewer 因 API key 未授权未运行；真实儿童冷读、真实模型／GPU、辅助技术及全站回归未运行，最新回归仍仅 `exit 127` 基础设施失败。证据 `state/coord-1220-2000-review/fixed-review.md`。

## 协调固定复审 · 2026-12-20 18:30 · Omni-208 手机布局回归，Omni-219 新增

- 固定作者 **`20e0a3940850fa5f5517a19238d72e459f955eb6`**；只跟进已审机制后的手机布局与章际交棒，不重审或重复关闭 Omni-208。
- Ch.23 Steps 1–4 各 **12/12、23/24、0 内容洞、1 最终显示洞，scoped NO-GO**，共享英文手机 direct controls／counter 越出 844 px 首屏，新增 **Omni-219（P2）**。Ch.24 Step 1 与英中桌面／390 px 实际章际交棒各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。不扩其他步、后续提交或全章，两章保持 `ready:false`。
- 固定 build **145 页**，目标 readability／deep／zh／英中三宽 mobile 全过；Ch.23／24 transcript 双跑分别同 SHA-256 `852d405b06b30755196072d57c6df646be7af68d416e2333e296398b1cb8fc7e`、`3cf26ee93c387ae7459c32f428c486a462987f38ecb200cd45d888a931bd7c85`。Steps 1／2／3 布局回归分别 **54／74／30** 条 scoped controls 几何失败，最大底边均约 `856.546875 px`；Step 4 审计 **13 entries、90 stage（含 2 reduced）＋8 deep states、24 条同类失败**，最大底边 `858.59375 px`。Ch.24 Step 1 为 **10 entries、42 stage＋8 deep states、failures=[]**，实际章链接 **4 entries、failures=[]**。延迟与 reduced-motion 稳定复现，代表图已目检。
- 新增／关闭 finding **1／0**。独立 reviewer 因 API key 未授权未运行；真实儿童冷读、真实模型／GPU、辅助技术及全站回归未运行，最新回归仍仅 `exit 127` 基础设施失败。证据 `state/coord-1220-1830-review/fixed-review.md`。

## 协调固定复审 · 2026-12-20 17:30 · Omni-208 已审机制范围关闭

- 固定作者 **`fafbbbdac6159cfaa7c71e665e839d1c08e48089`**；只审 **Ch.23 Step 4、Ch.24 Step 1 及实际 Ch.23→24 章间接缝**，不扩其他步、后续提交或全章，Ch.23／24 保持 `ready:false`。
- 固定范围各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。L 的 WAV 回到 caller 后换用新构造例 A；A 的行关闭后 B 可复用该行且五个旧值格保留，reset／overwrite／mask 留到后续步。实际章链接先落到 Ch.24 Step 1，不直接跳到 Step 2。
- 固定 build **145 page(s)**，目标 readability／deep／zh／英中三宽 mobile 全过；Ch.23／24 transcript 双跑 SHA-256 分别为 `852d405b06b30755196072d57c6df646be7af68d416e2333e296398b1cb8fc7e`、`3cf26ee93c387ae7459c32f428c486a462987f38ecb200cd45d888a931bd7c85`。
- Ch.23／24 审计分别 **13 entries、90 stage（含 2 reduced）＋8 deep states** 与 **10 entries、42 stage（含 2 reduced）＋8 deep states**，实际章链接 **4 entries**，均 `failures=[]`，英中代表图已目检。
- **Omni-208 已审机制范围关闭**；新增／关闭 finding **0／1**。迟到 `20e0a39408` 只留未审材料。证据 `state/coord-1220-1730-review/fixed-review.md`。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读、真实模型／GPU、辅助技术及全站回归未运行，最新回归仍仅 `exit 127` 基础设施失败。

## 2026-12-20 作者 scoped 跟进 · Omni-208 手机回归

**general reviewer scoped GO，must-fix 0；Steps 1–3 原布局恢复，Step 4 与接缝为 12/12、24/24、0 内容洞、0 最终显示洞。** Step 4 手机使用独立三行 handoff，保留 caller、next chapter、A 的行、B 和 Steps 2–5。两章最终仍为 `ready:false`。

- `H` 只让 Step 4 使用手机 324／桌面 524；Steps 1–3 恢复手机 322／桌面 500。手机 caption 下限改为三行，文字仍可自然增高，没有裁切。Steps 1–3 的英中 360／390／430 px reduced-motion 终态共 **18 states、0 overflow、0 overlap、failures=[]**，controls 最大底边 **807.828125 < 844**。
- Step 4 证据 `.bot/out/omni208-followup-step4-r6/report-s4.json` 为 **13 entries、90 stage（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0，controls 最大底边 **809.875 < 844**。`.bot/out/omni208-followup-seam-r3/report.json` 为 **4 entries、failures=[]**。英文章节与中文 Step 4 三宽 mobile 全过；transcript 双跑同 SHA-256 `852d405b06b30755196072d57c6df646be7af68d416e2333e296398b1cb8fc7e`；最终 build **145 页**。
- 跟进初审曾指出手机漏掉 caller／next chapter／later steps，以及 `A closes` 丢掉 A 的行和中文缺少 A／B。现拆成三行，完整保留对象和顺序。真实儿童冷读、PNG 目检、公开 Python 测试、真实模型／GPU、辅助技术和全站回归未运行。

| 步 | 易读分 | R1 小学生复述 | 原十二项 | 内容洞 | 最终显示洞 | 最差两项 | 日期 |
|---|---|---|---|---|---|---|---|
| 4 | 12/12 | 九段声音变成音乐文件，文件写成文本传回调用方，再还原成同一个音乐文件。 | 24/24 | 0 | 0（DOM，不含 PNG 目检） | 无 | 2026-12-20 |

## 2026-12-20 作者 scoped 复审 · Omni-208 Step 4

**general reviewer scoped GO，must-fix 0；Step 4 与 Ch.23→Ch.24 接缝为 12/12、24/24、0 内容洞、0 最终显示洞。** 初审曾指出 Ch.23 把 reset／overwrite／mask 全部许给 Ch.24 Step 1；现改为 Step 1 回答行关闭后留下什么，Steps 2–5 再讲三种机制。章节保持 `ready:false`。

| 步 | 易读分 | R1 小学生复述 | 原十二项 | 内容洞 | 最终显示洞 | 最差两项 | 日期 |
|---|---|---|---|---|---|---|---|
| 4 | 12/12 | 九段声音变成音乐文件，文件写成文本传回调用方，再还原成同一个音乐文件。 | 24/24 | 0 | 0（DOM，不含 PNG 目检） | 无 | 2026-12-20 |

- L 的 WAV 先交给调用方，再换用新的构造例 A；A 不是 L。Ch.24 Step 1 回答 A 的行关闭后给 B 留下什么，Steps 2–5 展示获取时的重置、当前格覆盖和旧格 mask。双语 stage、deep、MDX 与生成 transcript 使用同一接缝。
- 证据：`.bot/out/omni208-ch23-step4-r5/report-s4.json` 为 **13 entries、90 stage states（含 2 reduced）＋8 deep states，M=1/S=0/F=0/X=0、failures=[]**；桌面／手机最低字 **11.823950／10.592218 CSS px**，手机 controls 最大底边 **840.40625 < 844**。`.bot/out/omni208-seam-r4/report.json` 的英中桌面／390 px 实际章链接共 **4 entries、failures=[]**。负控同时捕获错误 WAV 字节和缺失 handoff。
- 硬门：build **145 页**；transcript 双跑同 SHA-256 `852d405b06b30755196072d57c6df646be7af68d416e2333e296398b1cb8fc7e`、4 steps、0 flags；Step 4 readability **0**；deep-check、zh-check、英文章节与中文 Step 4 三宽 mobile 全过；`git diff --check` 通过。最终 `ready:false` 后 ready-only transcript 报 `no ready chapters matched`，不记教程失败。
- 代表图 `.bot/out/omni208-ch23-step4-r5/s4-zh-390-direct-final.png` 已生成；当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、公开 Python 测试、真实模型／GPU、辅助技术和全站回归未运行。

## 2026-12-17 协调固定复审 `65617bdf6c` · Omni-74

**Omni Ch.19–24 共 25 步的 reduced-motion 徽标范围 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞；Omni-74 关闭。** 24 步保留 `loops／循环`，唯一摘除 Ch.23 Step 4；Step 4 只挂载七张预写结果卡，根完成标记不算领域对象变化。只评徽标机制与指定接缝，不重评原各步内容分，不扩后续提交或任何整章。

- 修正后的协调审计 **104 entries、118 states、24 expected normal-badge steps、failures=[]**；固定 build **139 页**，scoped `git diff --check` 通过。本节取代上方作者段的 **128 states** 与「Omni-74 保持开放」结论，其余作者材料保留。
- 真实儿童冷读、实时动画 pacing 与真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1217-1010-review/fixed-review.md`。

## 2026-12-17 作者 scoped 复审 · Omni-74（4/4）

**general reviewer scoped GO，must-fix 0；只审徽标归属，原内容分不变，Omni-74 保持开放。** Steps 1–3 的槽位、回答和 batch 状态随相位变化，保留徽标。Step 4 只依次挂载七张预写结果卡，卡的状态恒为 `shown`，根节点完成标记不算领域对象变化，因此摘掉徽标。全批审计 **104 entries、128 states、failures=[]**，build **139 页**，六章目标硬门通过。

范围：Omni-154，Step 4 与 Step 3→4 接缝。章节保持 `ready:false`；Steps 1–3 不在本轮重新评分。

| 步 | 易读分 | R1 小学生复述 | 原十二项 | 内容洞 | 显示洞 | 最差两项 | 日期 |
|---|---|---|---|---|---|---|---|
| 1 | 未评 | 不在本轮范围 | 未评 | 未评 | 未评 | 不在本轮范围 | 2026-12-15 |
| 2 | 未评 | 不在本轮范围 | 未评 | 未评 | 未评 | 不在本轮范围 | 2026-12-15 |
| 3 | 未评 | 不在本轮范围；只检查到 Step 4 的接缝 | 未评 | 0（接缝） | 0（DOM） | 不在本轮重新评分 | 2026-12-15 |
| 4 | 12/12 | 程序把九段短声音装进一个音乐文件，再把文件写成发送用的文本；接收方把文本还原成同一个音乐文件。 | 24/24 | 0 | 0（DOM，不含 PNG 目检） | 无 | 2026-12-15 |

- 独立 reviewer 终审 **GO（作者材料，不是协调 verdict）**。R1–R6 均 2 分，原十二项均 2 分，Omni-154 的 aligned frames → 16-bit integers → 44-byte format header → base64 → HTTP response 链闭合。初审五洞和复审两洞均已返修；末次只剩 plain roles 与符号释义问题，修复后无 must-fix。
- 同一组九个 L 帧：`48,000 measurements/s × 0.040 s = 1,920`，`9 × 1,920 = 17,280 / track`，`17,280 × 2 = 34,560 values × 2 B = 69,120 B`，`44 B + 69,120 B = 69,164 B`，`69,164 = 3 × 23,054 + 2`，`23,055 × 4 = 92,220`，末组补一个 `=`。内部 `float32` 中转与最终 WAV PCM16 在 deep 中分开；`choices[0].message.audio.data` 与调用方写入 `accompaniment.wav` 均有 pinned 来源。
- 证据：`.bot/out/omni154-audit-final2/report-s4.json` 为 **13 entries、79 stage states（含 2 reduced）＋8 deep states，M=1/S=0/F=0/X=0、failures=[]**；桌面最小 SVG 字 **11.000006 CSS px**，手机 **10.592221 CSS px**，手机 controls 最大底边 **832.5625 < 844**。Step 3 接缝回归 `.bot/out/omni154-step3-regression-r2/report-s3.json` 为 **13 entries、167 stage states＋8 deep states、failures=[]**。负控把期望 WAV 字节改成 69,165 后，审计在全部七相拒绝实际值 69,164。
- 硬门：build 137 页；transcript 连跑均 **4 steps、0 flags**，SHA-256 同为 `8cd7da9d15b59bc6f226dc16a173d2a3ca950694ab0a5e3829d82e2fd96f146d`；Step 4 readability **0 mechanical problems**；deep-check **ok（4 steps）**；zh-check **all clear**；本章英中及 Step 4 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过。
- 源码固定到 `sglang-omni@2fcc90876403dc35c801c28983109fe604983c69`。只读取公开代码与文档，未运行 Python 测试、服务器、模型或 GPU。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过；真实儿童冷读、真人目检、辅助技术和全站回归未运行。

## 2026-12-16 协调固定复审 `52825375` · Omni-154 Step 4

**Step 4 与 Step 3→4 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞；Omni-154 关闭。** 固定版含 scoped ancestor `f7493539` 的教程实现；只评本步与接缝，不扩其他步、后续提交或全章。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 4 | 12 | 九段短声音先组成一个 WAV 文件，再编码成可随 HTTP 响应发送的 base64 文本；接收方能还原同一文件。 | 24 | 0 / 0 |

- 同一组 aligned frames 到 PCM16、44-byte WAV header、base64、`choices[0].message.audio.data` 与调用方写入 `accompaniment.wav` 的消费者链闭合；公开实现固定 `sglang-omni@2fcc90876403dc35c801c28983109fe604983c69`，`offline.py:216-226` 与双语 deep 一致。
- 固定 build **137 页**；目标 readability／deep／zh／英中三宽 mobile 通过；transcript 双跑同 SHA `8cd7da9d15b59bc6f226dc16a173d2a3ca950694ab0a5e3829d82e2fd96f146d`。
- 协调审计 **13 stage entries、79 stage states（含 2 reduced）＋8 deep entries、failures=[]**；桌面／手机最低字 **11.000006／10.592221 CSS px**，手机 controls 最大底边 **832.5625 < 844**。英中桌面、中文手机、direct／previous 与 reduced 代表图已目检。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。后续 `a9968054` 只算 Omni-155 未审材料，不继承本 verdict。证据 `state/coord-1216-0410-review/fixed-review.md`、`omni/coord-omni154/report-s4.json`。
