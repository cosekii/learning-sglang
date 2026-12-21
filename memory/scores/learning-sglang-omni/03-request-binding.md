# 第 3 章评分卡 · Request binding and exit

日期：2026-11-25。评分办法：`EVAL.md` 易读性 R1–R6 与原 12 项，每项 0 / 1 / 2。
材料：最终中英桌面截图、360／390／430 px 中文手机首屏和底部截图、390 px 英文手机首屏和底部截图、双语深入讲解截图及逐步 transcript；冷读者先读 Omni 前两章。第 1 步截图：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-omni-ch03-s01-20261124-1831/final/`；第 2 步截图：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-omni-ch03-s02-20261124-2031/final/`；第 3 步截图：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-omni-ch03-s03-20261125-0440/final/`。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 冷读者洞数 | 最差的两条 | 日期 |
|---|---:|---|---:|---:|---|---|
| 1 | 12 | A、B、C 轮流分到第 0、1、0 份；A 算到一半的记录在第 0 份，下次照绑定还去那里，换到第 1 份就找不到记录。 | 24 | 0 | — | 2026-11-24 |
| 2 | 12 | A 的答案做好时，还有一张等答案的记录没删掉，所以别人还不能叫 A；等答案被拿走、记录都删掉后，别人才能叫 A。 | 24 | 0 | — | 2026-11-24 |
| 3 | 12 | A 取消后，两份都留着标记，不让晚到的旧活算给新 A，所以再用 A 会被拒，换 D 就能通过名字检查。 | 24 | 0 | — | 2026-11-25 |

**当前平均：24 / 24；最低：24；已制作步总洞数：0；3/3 步易读满分。** 本章完成绑定、正常退出和主动取消；下一章讲下游什么时候可以开始算。

## 冷读与整改记录

- 第 1 步初版独立冷读为 **9/12、已评原项 15/18、2 洞**：主图没有解释协调器，也没有回答为什么必须沿用旧副本。主图补充分副本的白话说明，并用同一布局对照「照绑定去第 0 份有 A 的记录／改去第 1 份没有 A 的记录」；深入讲解补每份副本各自保存请求状态的出处。
- 第 1 步第二版两洞清零、已评原项 **18/18**，但易读为 **11/12**：主图同时引入 binding 和协调器两个新词，R2 扣 1 分；箭头含义也未直接写出。最终主图删去协调器这个角色名，保留源码角色在深入讲解中，并新增「箭头表示请求去了哪一份」。
- 第 1 步最终独立复读为 **12/12、已评原项 18/18、0 洞**。主评审给 #9、#10、#12 各 2 分：图和深入讲解明确不覆盖完成、取消、释放及恢复；结论均有固定版本源码或 `numbers.ts` 依据；深入讲解含一句话、图解、公式、符号来源、0/1/0 代入、边界和下一步。合计 **24/24**。
- 第 2 步初版独立冷读为 **11/12、24/24、0 洞**：主图同时定义 request id 和 release，R2 扣 1 分。终稿删去未再使用的 release 定义，只保留 request id 一个新术语；又按 transcript 布局门删去孤立圆点。
- 第 2 步最终由同一冷读者复读为 **12/12、24/24、0 洞**，R1–R6 全部 2 分，中文内容洞、英文内容洞和手机显示洞均为 0，无剩余问题。
- 第 2 步最终检查：`build`、本章 `transcript`、本步 `readability`、`deep-check 03`、`zh-check`、全站及终稿本步中文 `mobile`、浏览器状态断言、1750／3050 ms 静态图逐字节一致、五个固定源码链接（全部 HTTP 200）和 `git diff --check` 均通过。全站另有 567 个小字视图仅作审计。
- 第 3 步初版独立冷读为 **9/12、7 个内容洞和 1 个手机洞**：广播与拒绝的原因、标记生命周期、等待调用方、处理时点、D 的含义和 — 的定义不清，360 px 的「章节」换行。主图补因果、处理后快照、名字检查和两类空记录说明；prose 补调用方和生命周期；全局手机菜单禁止换行。
- 第二版为 **11/12、可见原项 13/16、1 个内容洞**：prose 直接放入 10,000→5,000 却没有具象比较，蓝色图例缺一行，中文有翻译腔。终稿把裁剪阈值、迭代顺序和标记删掉的后果留在深入讲解，恢复蓝框图例并改成自然中文。
- 第 3 步最终独立复读中英文均 **12/12**、可见原项 **16/16**、内容洞和手机洞均 **0**；遮住 caption 仍能复述。主评审给 #1、#9、#10、#12 各 2 分：第 1 步动机不变；省略项和裁剪后果明确；结论有固定版本源码；深入讲解各节和符号来源完整。合计 **24/24**。
- 第 3 步最终检查：`build`、本章 `transcript`、本步 `readability`、`deep-check 03`、`zh-check`、本步中文及全站 `mobile`、累计 transcript 与中文口径断言、六个固定源码链接（全部 HTTP 200）和 `git diff --check` 均通过。全站另有 615 个小字视图仅作审计。

## Omni-02 桌面字号返工（2026-11-29）

- Step 1 只压缩桌面空白，viewBox 高度 **560→530**，下方对照区随之上移；机制、文字和手机布局不变。`getScreenCTM()` 实测英文桌面最低 **9.648→10.195 CSS px**，中文桌面 **10.334→10.919**，中文 390 px 保持 **11.760**。
- build（73 页）、Step 1 readability、中文三宽度字号门、deep-check、zh-check 与 transcript 零 diff 全过。英中桌面、中文 390 px × direct／前步入口共 **6 组合、12 相位、0 failures**。当前模型不支持图像输入，原 #4／#5 不重新打分，内容分与洞数不变；Step 1 修复待协调复审，不自行关闭 Omni-02。
- Step 4 桌面 viewBox 高度 **650→520**，两个分支面板和结果卡同步压缩空白。英文桌面最低 **8.3125→10.391 CSS px**，中文桌面 **8.903→11.129**，中文 390 px 保持 **11.760**。build、Step 4 readability、中文三宽度字号门、deep-check、zh-check 与 transcript 零 diff 全过；direct／前步入口 **6 组合、12 相位、0 failures**。内容分与洞数不变，修复待协调复审。
- Step 5 桌面 viewBox 高度 **590→510**，owner、关闭状态与旧票号面板同步压缩空白。英文桌面最低 **9.158→10.594 CSS px**，中文桌面 **9.809→11.347**，中文 390 px 保持 **11.760**。
- 全章 build（73 页）、五步 readability、deep-check、zh-check、英中三宽度 mobile 与双次 transcript 零 diff 全过。五步 × 英中桌面／中文 390 px × direct／前步入口为 **30 组合、60 个首末采样状态（phase 0 与末相）、0 failures**；Steps 1／4／5 的英中桌面 deep-open 另过 **6 个末相**。独立 `explore` 终审五步均 **PASS**。当前模型不支持图像输入，原 #4／#5 不重新打分，内容分与洞数不变；第 3 章修复待协调复审，Omni-02 其他章部分继续开放。

## 2026-12-16 协调固定复审 `21828acb` · Omni-153 Step 4

**Step 4 与 Step 3→4→5 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞；Omni-153 的本步子项通过。** 只评固定版及相邻接缝，不扩其他步、后续提交或全章。

- R1：两份副本都清掉 A 的工作记录，却保留取消标记；所以再用 A 会被拒，换新 D 才能继续。
- 台上把 `comm.cleanup(A)`、stop 消息、两份 abort marker 和 A／D 的名字检查连成同一因果链；脚注明确只画清理调用，不虚构 GPU 页操作，并接到共享 KV 页的释放问题。
- 固定 build **137 页**；目标 readability／deep／zh／英中 mobile 通过；本章 transcript 双跑同 SHA `4c5f1fa533dc227c648e6470618b0507300a7da18eeb745387c1da1dc84946cf`。中文 390 px 与英文桌面代表终相已目检。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1216-0143-review/fixed-review.md`。

## 2026-12-16 协调固定复审 `dcc016a1` · Step 9 与下一章接缝

**Step 9 与 Step 8→9→Ch.4 Step 1 接缝 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞。** 只评固定版本步与相邻接缝，不扩 Ch.3 其他步、后续提交或全章；Omni-153 已关闭的原范围不重开，手机几何另记 Omni-167。

- R1：S#8 的请求 A 已在 thinker:0 留下 KV；替换打开的仍是 `S#8 · A → thinker:0`，不是另开新请求。两份完整结果到齐后，下一章沿用同一绑定把 A 交给 scheduler。
- Step 9 专用矩阵为 **16 entries、36 stage＋8 deep states**，负控已检出，最低可见 SVG 字约 **11 CSS px**；修正过期替换身份断言后，剩余 **18** 条失败全部是中文／英文 390 px controls 底边超过 844 px，底边分别为 **1638.03125／1660.109375**。
- 接缝矩阵 **20 entries、16 个失败行**：12 行属于本步与 Ch.4 Step 1 的手机 controls 越出首屏，4 行属于不在本次 verdict 范围的 Ch.3 根入口；上一章导航正确回到 Ch.3 Step 1，反向超时与低字号为过期断言。
- 固定 build **137 页**；目标 readability／deep／zh／英中三宽 mobile 通过；本章 transcript 双跑同 SHA `4c5f1fa533dc227c648e6470618b0507300a7da18eeb745387c1da1dc84946cf`。代表桌面、手机、抽屉和终相实图已目检。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1920-review/omni03-step9-final/report.json`、`omni03-04-seam-final/report.json`。

## 2026-12-17 · Omni-74 徽标范围（lane k1）

- Steps 1／3／4 只渐亮预先写好的绑定或清理快照，不再显示 `loops／循环`；其余正常动画步保留，九步在 reduced-motion 下都隐藏徽标。底层演示未改。
- general reviewer 给本组 **scoped GO**。本组审计 **170 entries**，本章占 **18 entries**，`failures=[]`；build 139 页、transcript、readability、deep-check、zh-check、英中目标 mobile 全过。
- 这是徽标归属修复，不把上述静态步重新记为机制动画满分；原评分不变。PNG 目检、真实儿童冷读和全站回归未运行。Omni-74 全书范围保持开放。

## 2026-12-17 · Omni-167 Step 9 手机首屏（lane k1）

**Step 9 与 Step 8→9→Ch.4 Step 1 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** 这是作者范围记录，finding 保持开放，等协调固定复审，不扩其他步或全章。

- R1：session 先清掉排队工作，按 owner 3、2、1 倒序关闭，再打开 S#8；旧 S#7 票号不能继续追加。
- 手机图高由 1000 缩到 304 units，三个 owner 改为两行紧凑卡，关闭记录、当前路线、容量和票号合进一张中性状态卡。桌面机制与七相不变。图例只在对应对象存在时出现；当前 S#8 路线用蓝色，旧 S#7 和拒绝结果只在末相用橙色。
- general reviewer 初审指出图例无对应对象和整卡橙色混淆，修复后终审 **scoped GO：12/12、24/24、0＋0 洞**。真实儿童冷读未运行。
- 本章审计 **26 entries、74 stage states、2 reduced states、8 deep states、`failures=[]`**；合并 Ch.4 后共 **52 entries、116 stage states、4 reduced states、16 deep states**，两个负控均检出。最低手机字 **10.7604 CSS px**，手机 controls 最大底边 **812.859375 < 844**。证据 `.bot/out/omni167-final/report.json`。
- build **139 页**；本章 transcript 连跑同 SHA-256 `1329316ddabcee888614f37c16a0a40d7a6b1c32ef14d9c7f0b373e2300ae103`；Step 9 readability、deep-check、zh-check、英中目标 mobile 全过。当前模型与 reviewer 不能读取 PNG，未目检；真实 SGLang-Omni、模型、GPU、辅助技术和全站回归未运行。

## 2026-12-20 · Omni-215 Step 8 成功路径身份（lane k1）

**Step 8 与 Step 7→8→9 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** 这是作者范围记录，finding 保持开放，等协调固定复审，不扩其他步或全章。

- R1：两个例子都先记 source，再记 sink；两次打开都成功后，ok 把 session 身份交给调用方；reused 先关 sink，再返回原打开错误。
- `ok` 从静态 `session ready` 改为 `open_route(ok)` 的完整过程：`opened=[] → [source] → [source,sink]`，source 和 sink 依次确认，再把 `ok` 的 session 身份交给调用方。`reused` 的反序清理、删除 session 和原打开错误保持不变。双语 ARIA、deep 和 MDX 使用同一条链。
- 手机保留同一记录和结果，压缩为两张卡。最终 14-unit 行距通过 **>1 CSS px** 交叠门；标题到面板上边距为正，面板底边也有间距。
- 基线 `.bot/out/omni215-baseline/report.json` 记录成功路径 **0 次状态变化**及旧结果卡问题。最终 `.bot/out/omni215-step8-audit/report.json` 为 **22 entries、74 stage（含 2 reduced）＋8 deep states、60 次机制转变、36 次成功路径转变、`failures=[]`**；最低可见字 **10.247306 CSS px**，手机 controls 最大底边 **820.71875 < 844**，`negativeControlDetected=true`。
- general reviewer 首轮指出成功路径已闭合但手机标题越出面板和 transcript 旧文件，次轮指出手机文字行交叠；逐项修复并复测后，同一 reviewer 终审 **scoped GO：12/12、24/24、0＋0 洞**。真实儿童冷读未运行。
- 最终 build **145 页**；transcript 双跑同 SHA-256 `8725e51f8e33dfe180a1455bbfeaf6600bf6ad2b9d25f8fd6a4a4bafe4f7ae19`，9 steps、0 flags；Step 8 readability **0**；Omni deep-check **ok（9 steps）**；zh-check **all clear**；英文章节与中文 Step 8 三宽 mobile 均通过；`git diff --check` 通过。
- 代表图 `.bot/out/omni215-step8-audit/s8-zh-390-direct-p5.png` 已生成；当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实 session／模型／GPU、辅助技术和全站回归未运行。
