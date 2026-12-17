# 第 9 章评分卡 · Optimize AR and encoders

日期：2026-11-26。评分办法：`EVAL.md` 易读性 R1–R6 与原 12 项，每项 0 / 1 / 2。
材料：最终中英桌面、390 px 中英手机和双语深入讲解图位于 `/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-n4k4j7mx/opencode/ls-k1-omni09/`。复审后的第 5、6 步中文桌面与 390 px 手机图共 4 张，位于 `/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-n4k4j7mx/opencode/ls-k1-omni09-records/`。14 个双语深入讲解视图另通过打开状态、非空内容、KaTeX 错误、残留 `$` 和横向溢出检查。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24（暂定） | 冷读者洞数 | 最差的两条 | 日期 |
|---|---:|---|---:|---:|---|---|
| 1 | 12 | 三个请求共用一段声音，电脑把同一次转换重复做了三遍，约 750 ms。 | 22 | 0 | #4、#5 待目视 | 2026-11-26 |
| 2 | 12 | 第一次按身份存好结果，后两个相同请求直接读取，不再编码。 | 22 | 0 | #4、#5 待目视 | 2026-11-26 |
| 3 | 12 | 三个相同请求一起来，A 编码一次，B、C 等这份结果。 | 22 | 0 | #4、#5 待目视 | 2026-11-26 |
| 4 | 12 | GPU 开始下一步时，CPU 可以把上一步结果发出去。 | 22 | 0 | #4、#5 待目视 | 2026-11-26 |
| 5 | 12 | Qwen 的 audio encoder 把层序列录一次，之后重放同样的 kernels。 | 22 | 0 | #4、#5 待目视 | 2026-11-26 |
| 6 | 12 | 300 个 token 用 512 格 graph，补 212 个零，最后只留 300 份输出。 | 22 | 0 | #4、#5 待目视 | 2026-11-29 |
| 7 | 12 | AR 把 frames 交给 vocoder，十帧要变成 800 ms 声音，还要赶在播放完前到。 | 22 | 0 | #4、#5 待目视 | 2026-11-26 |

**当前平均：22.00 / 24（暂定）；最低：22；最终内容洞数：0；最终机械显示洞数：0；7/7 步易读满分。** 独立文本冷读最终确认 7/7 步 R1–R5 均满分且没有剩余必须修的内容项。组件没有步内动画或 phase；每步只有一张静态场景，`StepControls` 每次只切换一张场景，因此 R6 记 2。原 12 项的 #4「图自己说话」和 #5「颜色一个意思」因主模型与独立冷读者均无图片输入而各暂记 1，图像人工视觉验收仍待主人，未声称已完成主人的目测。

## 2026-11-29 · Omni-71 Step 6 图外边界复评

- `On the stage`／「图上是什么」只保留六个 bucket、300→512、212 补零、replay、`output[:300]` 和图上已有的 token 上限／无匹配回退。segment、segment slot、buffer 与分段边界更新，以及五种 decline 条件移到 `Implementation boundaries · not drawn`／「实现边界 · 未画出」；数字段只含可见算式，双语 MDX 同步。组件与动画未改。
- 固定 `sglang-omni@3a31bd72` 的 `audio_layer_graph.py` 逐项核对五类拒绝：超过最大 bucket、segment 无效、slots 不足、device／owner process 不符、capture 不可用。独立 `explore` 终审 **PASS**、剩余洞 0。R1–R5 **10/10**、机制 R6 **2/2（DOM）**、原十个非视觉项 **20/20**、新内容洞 **0**；总分保持 **22/24**，原 #4/#5 待视觉复审。
- build（73 页）、readability、deep-check、zh-check、英中三宽度 mobile、中文 Step 6 字号门和 `git diff --check` 全过。transcript 连续两次一致，**1,957 词**，SHA-256 `dda5bb87a6fcc685e105ee7058e05d614fe948c419f6b70b568a55f7da0f2abe`。`.bot/out/omni71-boundary-audit/report.json` 为 **6 组合、24 相位、0 failures**；测试源码长路径加 `<wbr>` 后六组 deep 横溢均为 0，桌面／中文 390 px 最低 **14.806／11.76 CSS px**。
- 当前模型不支持图像输入，未声称视觉通过。Omni-71 待协调固定复审，不自行核销。

## 冷读与整改记录

- 章 hook 改为四种机制怎样改变等待，不再暗示每种机制都减少工作；第 1–4 步与第 5–6 步分别标明 MOSS-TTS 和 Qwen3-Omni audio 的边界。
- 第 2 步用大白话写完整 key，解释副本保护已存 codes，并补上中英蓝色 GPU encode、橙色 cached codes 图例。
- 第 3 步说明 B、C 等 A 完成后读取副本，后续请求可命中 cache；等待与 encode 的 250 ms 都从 `OPT_REFERENCE_ENCODE_MS` 推导。
- 第 4 步解释 N、N−1、GPU 排队、CPU 输出处理、模型依赖和就绪标记；异步 decode 不声称加速，MOSS-TTS-Local 默认关闭。
- 第 5、6 步组成 `4 of 4 · 1/2` 与 `4 of 4 · 2/2`；Ch. 11、Ch. 20 跨书引用都写全 Learning SGLang，中文手机脚注也标明书名。
- 第 6 步用 `DEFAULT_TOKEN_BUCKETS` 标明六个默认大小，说明真实与补零位置分开处理、真实输出读不到 padding，再保留前 300 份输出。
- 独立文本冷读复审无剩余 MUST_FIX；后续逐条复核又修正 graph 计数、手机跨书引用和深入讲解长路径溢出。
- 最终 `build`、本章 `transcript`、全章 `readability`、中英三种宽度 `mobile`、中文逐步字号、`deep-check 09`、`zh-check`、14 个深入讲解渲染视图和 `git diff --check` 均通过。只运行目标章检查，没有运行全站回归、真实模型、GPU benchmark 或音频质量评测。

## Omni-02 桌面字号返工（2026-11-29）

- 全章基线在 1440×900、deep drawer 打开时共有 **58 个采样状态、50 个失败**。Step 1 英文四相最低 **9.561 CSS px**；桌面 viewBox **540→500**，本章地图卡同步压缩空白，手机与文字不变。修后英文 **10.326**、中文 **11.574**。
- Step 1 的 build、readability、中文三宽度字号门、deep-check、zh-check 和 transcript 零 diff 全过；全相位 **8 个采样状态**与 direct／前章入口 **6 组合、12 个首末采样状态**均 0 failures。内容分与洞数不变，修复待协调复审。
- Step 2 英文／中文四相最低分别为 **7.593／8.510 CSS px**。桌面 viewBox **680→510**，cache 身份、请求、GPU 对照与 LRU 说明同步压缩，手机与文字不变；修后英文 **10.124**、中文 **11.347**。build、readability、中文三宽度字号门、deep-check、zh-check 与 transcript 零 diff 全过；全相位 **8 个采样状态**及 direct／前步入口 **6 组合、12 个首末采样状态**均 0 failures。
- Step 6 英文四相最低 **8.605 CSS px**，失败对象是 `loops`。该步沿用桌面 13px 小字规则后，英文／中文最低为 **11.187／12.539 CSS px**，中文 390 px 为 **11.760 CSS px**。build、readability、中文三宽度字号门、deep-check、zh-check 与 transcript 零 diff 全过；英中桌面、中文 390 px × direct／前步入口共 **6 组合、24 相位、0 failures**。内容分与洞数不变，修复待协调复审。
- Step 7 英文最低 **8.328 CSS px**，失败对象是 `loops`。该步沿用桌面 13px 小字规则后，英文／中文最低为 **10.826／12.134 CSS px**，中文 390 px 为 **11.760 CSS px**；direct／前步入口 **6 组合、30 相位、0 failures**。
- 全章七步英中桌面 direct 全相位共 **58 状态、0 failures**，英文／中文最低 **10.124／11.347 CSS px**。build、全章 readability、deep-check、zh-check、英中全章三宽度 mobile 与 transcript 零 diff 全过。内容分与洞数不变，Omni-02 的第 9 章部分只记作者修复完成，待协调固定复审。

## 2026-11-29 · Omni-13 机制动画返工

- Steps 1–5、7 改成同一对象的状态变化：三次 encode 分别产出 codes；A 先写 `cache[K] = codes`，B、C 再复制；B、C 先加入 future，A 存好后才读取；`launch(N)` 与 `resolve N−1` 同屏重叠后产生 `RequestOutput`；eager 逐个 dispatch 后才 capture 和 replay；frames 交出后 vocoder 从 waiting→decoding→decoded，再产出 800 ms sound。Step 6 未改。另给 Step 4 deep 的长源码路径补断行，并缩短 Step 3 英文手机图例。
- 提交：Steps 1–5、7 分别为 `10fcc37b`、`2f0e2da7`、`09731fa2`、`5b4e22a6`、`2afbf0c5`、`89abb61d`；deep 路径 `57452f09`，手机图例 `b22a591d`。
- 作者复评：R1–R5 **70/70**、机制 R6 **14/14**、易读 **84/84**、冷读洞 **0**。逐步均为 **10/10、2/2、12/12**。R1 复述沿用上表。原十二项沿用固定 `6b44f6bb` 的 **168/168**，本轮没有新增视觉评分。机制分由真实 DOM 状态变化支持，不把 reveal 数量当机制证据，也不冒充协调 verdict。
- `.bot/out/omni13-mechanism-matrix-final/report.json` 覆盖 **152 状态、0 failures**，其中英中桌面 direct 全相位 **82**、双语 deep **14**，最低可见字号 **11.76 CSS px**。手机图例修改后 Step 3 再跑 **22 状态、0 failures**。每条 direct／前步入口均验证 counter、phase、机制签名变化、终态对象、重叠、SVG 出界、页面和 deep 横溢。
- build **73 页**、七步 readability、deep-check、zh-check、英中 360／390／430 px mobile 全过。transcript 连续重生成零 diff，**1,974 词**，SHA-256 `874387d80192c9dc6c1f3127ad475646af9f5f8b0baca925cbb42ca75e0b3a14`。
- 独立 `pstack-explorer` 因模型配置不存在未运行，不计证据。当前模型不支持图像输入；只用英文 OCR 和真实 DOM／几何检查，不声称视觉通过。未跑真实模型、GPU、全站回归或主人最终视觉验收。Omni-13 只记作者修复完成，待协调固定复审；下一开放 P0 为 Omni-14。

## 2026-12-16 · Omni-158 Step 5 录制生命周期

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 | 日期 |
|---|---:|---|---:|---:|---:|---|
| 5 | 12 | 编码器先练习三次，第四次才录制；六张都录好就能重放。另一轮遇到被捕获的失败，会把所有录制清空，继续用原来的方法。 | 24 | 0 | 0 | 2026-12-16 |

- 默认成功例从 bucket 128 的 `graphs = {}` 走到 `{128}`、六张 graph 和发布；另一轮在 1024 的 `capture()` 内失败，经 `capture() → None` 让 `capture_all()` 清空此前的 128、256、512，不安装 wrapper。资格、bucket、packed attention 的角色和未定义 `k` 已补清；实际 replay 异常不冒充 eager 回退。
- 独立 general reviewer 初审 **NO-GO（8/12、16/24、4 内容洞、2 显示洞）**，逐项修复后，同一 reviewer 终审 **GO（12/12、24/24、0＋0 洞）**。Omni-158 保持开放，作者评分不转成协调 verdict。
- 定向审计共 **58 states、failures=[]**：英中桌面全相位、英中 360／390／430 px 的 direct／previous、2 个 reduced-motion 状态，以及英中四宽度 deep 抽屉。最低可见 SVG 字 **11 CSS px**，手机 controls 最大底边 **840.875 < 844**。证据在 `.bot/out/omni158-s5-*/report.json`。
- build **137 页**；transcript 连跑均 **7 steps、0 flags**，SHA-256 同为 `050c3a3c20f8a8b660860af8cd9ebcaca697e93ec2cdd7d74c15e2a30a0bfa64`；Step 5 readability **0 mechanical problems**；deep-check、zh-check、英中 Step 5 三宽 mobile 均通过；`git diff --check` 通过。当前模型无图像输入，PNG 目检、真实儿童冷读、真实模型／GPU 和全站回归未运行。

## 2026-12-16 协调固定复审 `223df018` · Omni-158 Steps 5–6

**Steps 5／6、Step 4→5→6→7 接缝与相邻身份链均 scoped GO：每步易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。Omni-158 关闭，不扩其他步、后续提交或全章。**

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 5 | 12 | 编码器先练习，再逐个录制六张图；录制中途失败会清空这轮录制，不假装可以重放。 | 24 | 0 / 0 |
| 6 | 12 | 重放只接受已经录好的形状和地址；另一路的失败不会冒充这一步的回退。 | 24 | 0 / 0 |

- 定向审计覆盖英中桌面／手机、direct／previous、reduced motion 和双语抽屉，**72 transitions，failures=[]**。固定 build **137 页**，目标 readability／deep／zh／英中三宽 mobile 通过，transcript 双跑同 SHA。
- 真实儿童冷读、实时动画 pacing、真实模型／GPU 和辅助技术验证未运行。

## 2026-12-17 · Omni-74 徽标范围（lane k1）

- Step 4 只渐亮异步调用卡，Step 6 只渐亮 padding／replay／裁剪结果，不再显示 `loops／循环`；其余正常机制步保留，七步在 reduced-motion 下都隐藏徽标。底层演示未改。
- general reviewer 给第 7–12 章 **scoped GO**。本组审计 **100 entries**，本章占 **14 entries**，`failures=[]`；build 139 页、transcript、readability、deep-check、zh-check、英中目标 mobile 全过。
- 这是徽标归属修复，不把上述静态结果重新记为机制动画满分；原评分不变。PNG 目检、真实儿童冷读和全站回归未运行。Omni-74 全书范围保持开放。
