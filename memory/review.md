## 06:00 Omni-216 / ML-252 固定复审（2026-12-21）

- **定点 verdict**：k1 固定 `a07889463b496a304287f9eb4de8cd77213c3cee` 的 **Omni Ch.5 Step 6 与 Step 5→6→7 接缝**各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，**Omni-216 关闭**；Ch.5 保持 `ready:false`，Omni-218／219 独立。k2 固定 `5128e46b1bccb94a93493b58b844516edf461b4f` 的 **ML Ch.36 Step 7→Ch.37 Step 1 实际交棒**各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，**ML-252 关闭**；Ch.36 保持 `ready:false`，Ch.37 的 `ready:true` 不变，ML-251／253 独立。均不扩其他步、后续提交或全章。
- **证据**：两组固定 build 各 **145 页**，scoped readability／deep／zh／英中 360／390／430 px mobile、ancestry 和 `git diff --check` 全过。Omni transcript 双跑同 SHA-256 `305dee0e0c372aaa491569e90812b2a338d932959fdcbcc96164ae78271cfbf5`，权威 run3 审计 **18 stage entries、84 stage states、64 deep entries、failures=[]**；Ch.36／37 transcript 双跑分别同 SHA-256 `46f62094adee1736767d990d840a2319b254bbdfb769d7c43b7e4dc5c55e3b75`、`b2e69bf2bead0b4ccc30199d158b3e078f0ead15d0718ffe6a465ee4c20270b5`，权威审计分别 **9 entries、57 stage＋8 deep states** 与 **24 entries、88 stage＋8 deep states**，均 `failures=[]`。英中桌面、手机、中间相、末相和接缝代表图已目检；Omni 零延迟重开失败分诊为合成事件顺序 artifact，不记产品 finding。
- **对账**：新增／关闭 finding **0／2**，总账 **817 项、817 唯一 ID：453 raw／451 有效开放、361 关闭、3 STALE、2 并入**，下一 ID **Omni-221、ML-264、Voxt-289**。review 仍只留三行未审材料：k1 `4d6ba106fb`；k2 `58be27dd53 654f17a070`；k2 `859c0fffd2 58be27dd53`，quality／failed 为空，d 继续暂停。独立 reviewer 因 API key 未授权未运行；真实儿童冷读、真实模型／GPU／SHM／session、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1221-0600-review/fixed-review.md`、`closeout.md`。

## 02:30 ML-250 / Omni-214 固定复审（2026-12-21）

- **定点 verdict**：k2 固定 `222302dcd36dbadb7b4de02f8e9996d64edac993` 的 **ML Systems Ch.46 Step 5 与 Step 4→5 接缝**各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，**ML-250 关闭**；Ch.46 保持 `ready:false`。k1 固定 `16e35efa68482c8383658f0671a80581ff09f9de` 的 **Omni Ch.1 Step 29 与 Step 28→29 接缝**各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，**Omni-214 已审范围关闭**；Step 29→30 因独立 Step 30 手机纵向阅读断裂保持 scoped NO-GO，新增 **Omni-220（P2）**，不扩其他步、后续提交或全章，Ch.1 的 `ready:true` 不变。
- **对账**：新增／关闭 finding **1／2**，总账 **817 项、817 唯一 ID：455 raw／453 有效开放、359 关闭、3 STALE、2 并入**，下一 ID **Omni-221、ML-264、Voxt-289**。两组固定 build 各 **145 页**，目标门全过，transcript 双跑分别同 SHA-256 `2174f7beee4bcb6cef34aaf193ef49a714f4c14dae3cd13af499bf039d899cf3`、`98d136a7d723ba1c3174de6c1d2bfa01e97729271009911a3bf09a6a490e7fd8`。ML Step 5 审计 **13 stage entries、46 stage（含 2 reduced）＋8 deep states、2 seam entries、failures=[]**；Omni Step 29 审计 **13 stage entries、57 stage（含 2 reduced）＋8 deep states、3 next-seam entries、6 next-seam states**，13 条 stage 报告均分诊为 harness artifact，唯一真实失败为 next-zh-390 的 Step 30 越界。英中代表图已目检。
- **边界与未审材料**：Step 29 初版 13 条剩余几何报告均为 harness artifact，不记产品缺陷；Step 30 中文 390 px 的 controls 底边 **1103.984375 > 844** 归 Omni-220。后续 k2 `654f17a070`、`58be27dd53` 与 k1 `4d6ba106fb` 只留未审材料，不继承本次 verdict；quality／failed 为空。独立 reviewer 因 API key 未授权未运行；真实儿童冷读、真实模型／GPU／session、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1221-0230-review/fixed-review.md`。

## 23:10 ML-249 / Omni-213 固定复审（2026-12-20）

- **固定 verdict**：k2 `30b1fcfb78169000c82e525be57f9792c5dbdd59` 的 **ML Systems Ch.45 Step 4 三条规则回顾与 Step 3→4 机制接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，**ML-249 关闭**。k1 `01e2442d914dd6ada972ea72fa50af0279456479` 的 **Omni Ch.18 Step 3、Step 2 回归与实际探测的 Step 2→3→4 机制接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，**Omni-213 关闭**。均不扩其他步、后续提交或全章，Ch.45／Ch.18 保持 `ready:false`，ML-263 独立开放。
- **对账**：新增／关闭 finding **0／2**，总账 **816 项、816 唯一 ID：456 raw／454 有效开放、357 关闭、3 STALE、2 并入**，下一 ID **Omni-220、ML-264、Voxt-289**。两组固定 build 各 **145 页**，目标门全过，transcript 双跑同 SHA；ML Step 4 与接缝审计各 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**，Omni Step 3 与 Step 2 回归各 **18 entries、130 stage（含 2 reduced）＋16 deep states、failures=[]**，接缝探针 **2 entries、18 boundary states、failures=[]**。英中代表图已目检。两个独立 reviewer 均因 API key 未授权未运行；真实儿童冷读、真实 realtime session／模型／GPU／kernel、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。k1 `35456-2` 仅为 reviewer schema 基础设施失败。证据 `state/coord-1220-2310-review/fixed-review.md`。

## 21:40 Omni-211 固定复审（2026-12-20）

- **固定 verdict**：k1 `0dae2f90a7fe1bf68b045c1733d142704b2fba1a` 的 **Omni Ch.18 Steps 1／3／4、Step 2 回归及实际探测的 Ch.17 Step 5→Ch.18 Steps 1→2→3→4→Ch.19 Step 1 机制接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，**Omni-211 关闭**；不扩后续提交或全章，Ch.18 保持 `ready:false`。
- **对账**：新增／关闭 finding **0／1**，总账 **816 项、816 唯一 ID：460 raw／458 有效开放、353 关闭、3 STALE、2 并入**，下一 ID **Omni-220、ML-264、Voxt-289**。固定 build **145 页**，目标门全过；transcript 双跑同 SHA-256 `11f625a495102279a476ce8c8059b4b80814a3e515aa8985fb7bda1aa77acd4d`；Step 2 审计 **18 entries、130 stage（含 2 reduced）＋16 deep states、failures=[]**，受影响步审计 **22 entries、114 stage states、6 deep states、failures=[]**，接缝审计 **2 entries、18 boundary states、failures=[]**。初版失败均为过期探针断言，修正后原页面通过，不记产品缺陷；英中代表图已目检。后续 k1 `ec7292be6b` 只留 Omni-212 未审材料，k2 `090d2e04dd` 只留 ML-248 未审材料，quality／failed 为空，d 继续暂停。独立 reviewer、真实儿童冷读、真实 realtime session／模型／GPU、辅助技术、公开 Python 测试和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1220-2140-review/fixed-review.md`。

## 21:00 Omni-210 固定复审（2026-12-20）

- **固定 verdict**：k1 `fe16ff6d15c1005c355a9ef611a804577250f762`（实现 `d6a9478afd214b305cd481b5de627ede58d5c4b0`）的 **Omni Ch.18 Step 2 与 Step 1→2→3 机制接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，**Omni-210 关闭**；不扩其他步、后续提交或全章，Ch.18 保持 `ready:false`。
- **对账**：新增／关闭 finding **0／1**，总账 **816 项、816 唯一 ID：461 raw／459 有效开放、352 关闭、3 STALE、2 并入**，下一 ID **Omni-220、ML-264、Voxt-289**。固定 build **145 页**，目标 readability／deep／zh／英中三宽 mobile 与范围 `diff --check` 全过；transcript 双跑同 SHA-256 `f63fb14b7154e209502346d32bceb1610ba715ec7309a6b91c6b92fb510ad02f`；Step 2 审计 **18 entries、130 stage（含 2 reduced）＋16 deep states、failures=[]**，接缝审计 **2 entries、8 boundary states、failures=[]**，英中代表图已目检。已审 k1 两提交与被取代的 Omni-204 行 `33399e4332` 出队，quality／failed 为空，d 继续暂停。独立 reviewer、真实儿童冷读、真实 realtime session／模型／GPU、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1220-2100-review/fixed-review.md`。

## 20:30 ML-247 Step 4 固定复审（2026-12-20）

- **固定 verdict**：k2 `51245f8d7e7eb47bd903d876f9314511944bed8f` 的 **ML Systems Ch.45 Step 4 与 Step 3→4 机制接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。结合 19:40 已通过的 Step 1 子范围，**ML-247 关闭**；不扩其他步、后续提交或全章，Ch.45 保持 `ready:false`，ML-263 独立开放。
- **对账**：新增／关闭 finding **0／1**，总账 **816 项、816 唯一 ID：462 raw／460 有效开放、351 关闭、3 STALE、2 并入**，下一 ID **Omni-220、ML-264、Voxt-289**。固定 build **145 页**，目标门全过，transcript 双跑同 SHA；Step 4 与接缝审计各 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**，英中代表图已目检。固定 verdict 后 k1 `d6a9478afd`、`fe16ff6d15` 只留 **Omni-210 未审材料**，k1 `33399e4332` 仍为 Omni-204 未审修复材料，quality／failed 为空，d 继续暂停。独立 pstack-reviewer 因 API key 未授权未运行；真实儿童冷读、真实 kernel／模型／GPU、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1220-2030-review/fixed-review.md`。

## 20:00 Omni-209 固定复审（2026-12-20）

- **固定 verdict**：k1 `58ea6adfe57afa8d0854b9006f9cdc7d9f6ca055` 的 **Omni Ch.23 Step 4 与 Step 3→4 接缝各 12/12、23/24、0 内容洞、1 最终显示洞，scoped NO-GO**，手机首屏问题归既有 **Omni-219**；**Ch.24 Step 1 与 Ch.23→24 交棒各 12/12、24/24、0＋0 洞 scoped GO**。服务器内部 `Client` 与外部 cookbook 调用方已在源码和双语 caption 中分清，**Omni-209 关闭**。不扩其他步、后续提交或全章，两章保持 `ready:false`。
- **对账**：新增／关闭 finding **0／1**，总账 **816 项、816 唯一 ID：463 raw／461 有效开放、350 关闭、3 STALE、2 并入**，下一 ID **Omni-220、ML-264、Voxt-289**。迟到 k2 `51245f8d7e` 只留 **ML-247 Step 4 未审材料**；k1 `33399e4332` 仍为 Omni-204 未审修复材料，quality／failed 为空，d 继续暂停。独立 pstack-reviewer 因 API key 未授权未运行；真实儿童冷读、真实模型／GPU、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1220-2000-review/fixed-review.md`。

## 19:40 ML-247 Step 1 固定复审（2026-12-20）

- **固定 verdict**：k2 `3fe3b4aa43ebaadc9e605a0dff7612d7becdfa4b` 的 **ML Systems Ch.45 Step 1 与 Step 1→2 机制接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。只完成 **ML-247 的 Step 1 子范围**，其 Step 4 矩阵分块继续开放；不扩其他步、后续提交或全章，Ch.45 保持 `ready:false`。
- **对账**：新增／关闭 finding **0／0**，总账保持 **816 项、816 唯一 ID：464 raw／462 有效开放、349 关闭、3 STALE、2 并入**，下一 ID **Omni-220、ML-264、Voxt-289**。ML-263 保持开放：本固定头的 Step 2 英文桌面 phase-5 维度注释仍可见伸入下一面板。k1 `33399e4332` 仍为 Omni-204 未审修复材料，d 继续暂停。独立 pstack-reviewer 因 API key 未授权未运行；真实儿童冷读、真实 kernel／GPU、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1220-1940-review/fixed-review.md`。

## 18:30 Omni-208 手机布局／ML-246 固定复审（2026-12-20）

- **固定 verdict**：k1 `20e0a3940850fa5f5517a19238d72e459f955eb6` 的 **Omni Ch.23 Steps 1–4 手机布局回归各 12/12、23/24、0 内容洞、1 最终显示洞，scoped NO-GO**，新增 **Omni-219（P2）**；Ch.24 Step 1 与英中桌面／390 px 章际交棒各 **12/12、24/24、0＋0 洞 scoped GO**，Omni-208 不重复关闭。k2 `0d3a9477668ff906952f96c9161a27841aa13eb9` 的 **ML Ch.45 Step 3 与 Step 2→3→4 接缝各 12/12、24/24、0＋0 洞 scoped GO**，关闭 **ML-246**。均不扩其他步、后续提交或全章，三章保持 `ready:false`。
- **对账**：新增／关闭 finding **1／1**，总账 **816 项、816 唯一 ID：464 raw／462 有效开放、349 关闭、3 STALE、2 并入**，下一 ID **Omni-220、ML-264、Voxt-289**。ML-263 保持开放；k1 `33399e4332` 仍为 Omni-204 未审修复材料，d 继续暂停。独立 pstack-reviewer 因 API key 未授权未运行；真实儿童冷读、真实模型／kernel／GPU、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1220-1830-review/fixed-review.md`。

# 异步复审台账

## 17:30 Omni-208／ML-245 固定复审（2026-12-20）

- **固定 verdict**：k1 `fafbbbdac6159cfaa7c71e665e839d1c08e48089` 的 **Omni Ch.23 Step 4、Ch.24 Step 1 与 Ch.23→24 接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，关闭 **Omni-208 已审机制范围**。k2 `a7eecefa6a9715c95c2b0b1d0d1faf91035e01f2` 的 **ML Systems Ch.45 Step 2 与 Step 1→2→3 接缝各 12/12、23/24、0 内容洞、1 最终显示洞，scoped NO-GO**，关闭 **ML-245 已审机制范围**，英文桌面 phase 5 行动行越出面板并伸入下一面板另记 **ML-263（P2）**。均不扩其他步、后续提交或全章，三章保持 `ready:false`。
- **证据**：两组固定 build 各 **145 页**，目标 readability／deep／zh／英中 mobile 与范围 `diff --check` 全过，第 1 本受保护路径零 diff。Omni Ch.23／24 transcript 双跑分别同 SHA-256 `852d405b06b30755196072d57c6df646be7af68d416e2333e296398b1cb8fc7e`、`3cf26ee93c387ae7459c32f428c486a462987f38ecb200cd45d888a931bd7c85`；ML Ch.45 为 `3c09acd61bf6de23ed33bde817ad3fdacdc28917cd33ebd60cb6b7f6769a3b08`。Omni Step 4／Step 1 审计分别 **13 entries、90 stage（含 2 reduced）＋8 deep states** 与 **10 entries、42 stage（含 2 reduced）＋8 deep states**，实际章接缝 **4 entries**；ML Step 2 **13 entries、68 stage（含 2 reduced）＋8 deep states**，均 `failures=[]`，ML 负控得到 **13 个预期 scoped failures**。英中代表图已目检。
- **ML-263 几何**：英文桌面 phase 5 的 `Mt: A and C rows · Nt: B and C columns` 越出所属面板 **61.899597 CSS px**，并伸入下一面板 **42.609497 CSS px**；证据 `state/coord-1220-1730-review/ml45-desktop-clip-probe.json`。
- **对账**：新增／关闭 finding **1／2**，总账 **815 项、815 唯一 ID：464 raw／462 有效开放、348 关闭、3 STALE、2 并入**，下一 ID **Omni-219、ML-264、Voxt-289**。review 只留 k1 `20e0a39408 fafbbbdac6 69c52eb9cb` 的后续未审材料与 k2 `a2892b6ea8` 的 ML-246 未审材料，quality／failed 为空；k1 `33399e4332` 仍为 Omni-204 未审修复材料，d 继续暂停。两个独立 pstack-reviewer 因 API key 未授权未运行；真实儿童冷读、公开 Python 测试、真实模型／kernel／GPU、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1220-1730-review/fixed-review.md`。

## 16:20 Omni Ch.1 Steps 6–8 固定复审（2026-12-20）

- **固定 verdict**：k1 `6963f0cf0180893340c6ebe6d574c9f83ae8f036` 的 **Omni Ch.1 Steps 6–8 与 Steps 5→6→7→8→9 接缝各 12/12、23/24、0 内容洞、1 最终显示洞，scoped NO-GO**。独立冷读与来源复核对三步及四条接缝均给 **12/12、24/24、0 内容洞**，关闭 **Omni-206 已审机制范围**；两组手机几何缺陷新增 **Omni-218（P2）**。不扩其他步、后续提交或全章，Ch.1 保持 `ready:false`。
- **证据**：固定 build **145 页**，目标 readability／deep／zh／英中 mobile 与范围 `diff --check` 全过；公开 `test_config_patch.py` **10/10** 通过，三个 scoped fixture 探针通过。transcript 三次产物同 SHA-256 `bccd20f9185165f2532c1d1da42d61c0f5d01cef090cacd1f79adcee56f224c7`。v4 审计 **72 entries、132 stage＋18 seam＋24 deep states、72 次机制转变、40 条顶层失败**：**18 条真实几何失败**归为 Step 6 previous 首屏断裂与 Steps 7／8／Step 8→9 zh430 controls 越界两组；其余 **14 条 `ordered() + apply`** 是场景改读 `slide.outcome` 后的过期断言，**4 条 `same`／4 条 `depth`** 是中文已解释同 rank／路径深度后的过期英文 needle。英中桌面／手机、previous、reduced、deep 与接缝代表图已目检。
- **来源探针**：在 `sglang-omni@34961b7df8fbd050d8e1e1bc9d82fbd165eb8566` 上独立确认 Step 6 同层 `0.6` 覆盖 `0.3` 且无冲突；Step 7 同 rank 不同值在 `model_dump` 前抛 `DuplicatePatchError`；Step 8 父路径先于子路径应用，最终 `OMP_NUM_THREADS=8`、`EXTRA_FLAG=1`。教程没有把这组静态 fixture 当成真实模型运行。
- **对账**：新增／关闭 finding **1／1**，总账 **814 项、814 唯一 ID：465 raw／463 有效开放、346 关闭、3 STALE、2 并入**，下一 ID **Omni-219、ML-263、Voxt-289**。k1 `6963f0cf01` 已审出队，`33399e4332` 仍是 Omni-204 未审修复材料；review 只留 k2 `7d87c12f46 a7eecefa6a` 的 ML-245 未审材料，quality／failed 为空，d 继续暂停。两个 ML-245 作者段逐字补入 journal 一次。
- **边界**：另一次独立 pstack-reviewer 因 API key 未授权未运行，既有独立内容／来源复核可用；真实儿童冷读、真实模型／GPU、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1220-1620-review/fixed-review.md`。

## 15:50 ML Systems Ch.45 Steps 2／4 固定复审（2026-12-20）

- **固定 verdict**：k2 `4d1e469f9a835b630b498315275f50a5e968fe9f` 的 **ML Systems Ch.45 Steps 2／4 与 Step 1→2→3→4 接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，关闭 ML-244。不重审已关闭的 ML-243，不扩 ML-245～249、后续提交或全章，Ch.45 保持 `ready:false`。
- **证据**：固定 build **145 页**，目标 readability／deep／zh／英中三宽 mobile 与范围 `diff --check` 全过；transcript 双跑同 SHA-256 `5378d4bdf02ab5a70031d54c3d6fa9be10021ff435a06990fce24a3fb11e0eb6`。两步审计各 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**。独立复算 `989÷3.35≈295.2239`、miss `128÷64=2`、hit `128÷48≈2.6667` 和 L2 节省 `16÷64=25%`；L2 提供的 16 bytes 不进入 HBM 分母。英中桌面／手机、接缝、reduced 与 deep 代表图已目检。
- **对账**：新增／关闭 finding **0／1**，总账 **813 项、813 唯一 ID：465 raw／463 有效开放、345 关闭、3 STALE、2 并入**，下一 ID **Omni-218、ML-263、Voxt-289**。origin report **1567／1567／1567、0 runner**；journal 保持 **3135 raw／1575 exact unique／1573 rstrip unique、5 runner**，规范化缺段 0，ML-244 作者段仍为一次。迟到的 k1 `6963f0cf01` 只算 Omni-206 未审材料并留在 review，`33399e4332` 仍是 Omni-204 未审修复材料；quality／failed 为空，d 继续暂停。
- **边界**：独立 pstack-reviewer 因 API key 未授权未运行；真实儿童冷读、真实 kernel／模型／GPU、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1220-1545-review/fixed-review.md`。

## 15:10 Omni Ch.1 Step 35 固定复审（2026-12-20）

- **固定 verdict**：k1 `081d548922fef5fc6f222a0c083defa86e599eaa` 的 **Omni Ch.1 Step 35 与 Step 34→35→36 接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，关闭 Omni-205。不扩其他步、后续提交或全章。
- **证据**：固定 build **145 页**，目标 readability／deep／zh／英中三宽 mobile 与范围 `diff --check` 全过；transcript 三次产物 SHA-256 均为 `e4d7f4cb180fcd75f9d901eab02c70c90e8748c6f8ee888962d46724943a02fd`，第二次 transient `exit 13` 未改变产物，第三次同固定代码 exit 0。定向审计 **22 entries、62 stage（含 2 reduced）＋8 deep states、48 次机制转变、failures=[]**，负控可检出；英中代表图已目检。
- **来源探针**：在 `sglang-omni@34961b7df8fbd050d8e1e1bc9d82fbd165eb8566` 上独立运行两个 fixture。A 的 `stages.thinker.gpu_memory_fractions: 0.78` 在第一关抛 `ConfigPathError`，后两关不运行；独立的 B 使用 `gpu_memory_fraction: 0.78`，依次通过路径、float 解析和工厂注入，stage／GPU 0 总额均为 `0.78`。A 不会继续进入 B，输入、结果和断言身份没有混用。
- **对账**：新增／关闭 finding **0／1**，总账 **813 项、813 唯一 ID：466 raw／464 有效开放、344 关闭、3 STALE、2 并入**，下一 ID **Omni-218、ML-263、Voxt-289**。origin report **1567／1567／1567、0 runner**；journal 只补 k2 ML-244 作者段一次，现 **3135 raw／1575 exact unique／1573 rstrip unique、5 runner**，规范化缺段 0。k1 `33399e4332` 仍是 Omni-204 未审修复材料；review 只留 k2 `4d1e469f9a` 的 ML-244 未审材料，quality／failed 为空，d 继续暂停。
- **边界**：独立 pstack-reviewer 因 API key 未授权未运行；真实儿童冷读、公开 Python 测试、真实模型／GPU、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1220-1510-review/fixed-review.md`。

## 14:40 ML Systems Ch.50 Step 4 固定复审（2026-12-20）

- **固定 verdict**：k2 `0c7820a644926826840628daa345ee6d2f65d3b6` 的 **ML Systems Ch.50 Step 4 与 Step 3→4 接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，关闭 ML-262。不扩其他步、后续提交或全章，Ch.50 保持 `ready:false`。
- **证据**：固定 build **145 页**，目标 readability／deep／zh／英中三宽 mobile 与范围 `diff --check` 全过；transcript 双跑同 SHA-256 `cecc0272271e841aaa8d80ae9e638dd8e71d05556cc7b60920043b35b43c34e2`。Step 4 审计 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**，Step 3→4 接缝审计 **13 entries、101 stage（含 2 reduced）＋8 deep states、failures=[]**。13 个末相各只有一个下一问；权重 `0.0900,0.6652,0.2447`、三份贡献和输出 `[0.8410,0.1801]` 独立复算一致，英中代表图已目检。接缝前两次 `exit 13` 均未产生报告，第三次同固定代码通过，记为瞬时浏览器／harness 中断而非教程失败。
- **对账**：新增／关闭 finding **0／1**，总账 **813 项、813 唯一 ID：467 raw／465 有效开放、343 关闭、3 STALE、2 并入**，下一 ID **Omni-218、ML-263、Voxt-289**。origin report **1566／1566／1566、0 runner**；journal 保留已验证前缀，只补真实 k1 runner 与 Omni-205 作者段各一次，现 **3134 raw／1574 exact unique／1572 rstrip unique、5 runner**，规范化缺段 0。k1 `33399e4332` 仍是 Omni-204 未审修复材料；review 只留 k1 `081d548922` 的 Omni-205 未审材料，quality／failed 为空，d 继续暂停。
- **边界**：独立 pstack-reviewer 因 API key 未授权未运行；真实儿童冷读、真实模型／GPU、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1220-1440-review/fixed-review.md`。

## 14:20 ML Systems Ch.45 Step 1 固定复审（2026-12-20）

- **固定 verdict**：k2 `3d89d123beca728ebaee41ea1aaeb08b55e6c1de` 的 **ML Systems Ch.45 Step 1 与 Step 1→2 接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，关闭 ML-243。不扩 Steps 2–4、ML-244～249、后续提交或全章，Ch.45 保持 `ready:false`。
- **证据**：固定 build **145 页**，目标 readability／deep／zh／英中三宽 mobile 与范围 `diff --check` 全过；transcript 双跑同 SHA-256 `2f62003b873a1026a2661ee5c57c0b92065cf8c23047154a14807e45e0f3313c`。Step 1 审计 **10 entries、50 stage（含 2 reduced）＋8 deep entries、failures=[]**，Step 2 接缝审计 **13 entries、68 stage（含 2 reduced）＋8 deep entries、failures=[]**。独立复算 16 FLOPs、重读 32 bytes、只装一次 16 bytes 及 C01 具体复用均与固定来源一致；英中桌面／手机代表图已目检。
- **对账**：新增／关闭 finding **0／1**，总账 **813 项、813 唯一 ID：468 raw／466 有效开放、342 关闭、3 STALE、2 并入**，下一 ID **Omni-218、ML-263、Voxt-289**。origin report **1565／1565／1565、0 runner**；journal 只补迟到 ML-262 作者段一次，现 **3132 raw／1572 exact unique／1570 rstrip unique、4 runner**，规范化缺段 0。k1 `33399e4332` 仍是 Omni-204 未审修复材料；review 只留 k2 `0c7820a644` 的 ML-262 未审修复材料，quality／failed 为空，d 继续暂停。
- **边界**：独立 pstack-reviewer 因 API key 未授权未运行；真实儿童冷读、真实模型／GPU、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1220-1420-review/fixed-review.md`。

## 13:40 Omni Ch.19 Steps 2／4 与 ML Systems Ch.50 Step 5 固定复审（2026-12-20）

- **固定 verdict**：k1 `932a27674d8989c46396b988b5962db25c8716bf`（含 scoped ancestor `e3ad3269bac5a01be5fd2f7a453a39315bff2d52`）的 **Omni Ch.19 Step 2 与 Step 1→2 接缝各 11/12、22/24、2 内容洞、0 最终显示洞，scoped NO-GO**，Omni-204 保持开放；**Step 4 与 Step 3→4 接缝各 12/12、24/24、0＋0 洞，scoped GO**，关闭 Omni-203。独立 C 没有自己的卡片或关闭过程，深入讲解的 close→start 与 `apply_pending` 引用也未落到固定公开实现；不扩其他步、后续 `33399e4332` 或全章。
- **固定 verdict**：k2 `d232c599bb335419d6caa26f531541f077b48f88` 的 **ML Systems Ch.50 Step 5 与 Step 4→5 接缝各 12/12、24/24、0＋0 洞，scoped GO**；三个候选块复用同一 Encoder K/V，分数 `0,0,√2`、权重 `0.1636,0.1636,0.6728`、新 Encoder K/V 计算 0 均通过。ML-262 的 Step 4 重复「下一问」未重审，保持开放；不扩后续 `3d89d123be` 或全章，Ch.50 保持 `ready:false`。
- **证据**：两个固定 build 均 **145 页**，目标 readability／deep／zh／英中三宽 mobile 与范围 `diff --check` 全过；transcript 双跑分别同 SHA-256 `291b5f00279c705f781f8fb083e259ead40d599accddded62bd86d43bbdb27b9`、`ea9f8ea4397e9f2805bbe01f8619b52caa119fee880cb4b1719b973295d8985d`。Omni Step 2／4 审计各 **13 entries、79 stage（含 2 reduced）＋8 deep states、failures=[]**；ML **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**。中文 390 px 代表图已目检；独立 pstack-reviewer 因 API key 未授权未运行。
- **对账**：新增／关闭 finding **0／1**。总账 **813 项、813 唯一 ID：469 raw／467 有效开放、341 关闭、3 STALE、2 并入**，下一 ID **Omni-218、ML-263、Voxt-289**。后续 k1 `33399e4332` 只算 Omni-204 未审修复材料，k2 `3d89d123be` 只算无关的 ML Ch.45 未审材料；真实儿童冷读、公开实现测试、真实 session／模型／GPU、辅助技术和全站回归未运行。证据 `state/coord-1220-1340-followup/fixed-review.md`。

## 13:10 Omni Ch.19 Step 3 与 ML Systems Ch.50 Steps 3–4 固定复审（2026-12-20）

- **固定 verdict**：k1 `03661f12045454130b23e9cde89799d049e1d442` 的 **Omni-202 Ch.19 Step 3 与 Step 2→3→4 接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，关闭 Omni-202；不扩其他步、后续提交或全章，Ch.19 保持 `ready:false`。
- **固定 verdict**：k2 `c6d0678e2f22dec3ec3e2525fc55dcec43048a07`（含 `4b329c3920`、`d4e1e25441`）的 **ML Systems Ch.50 Step 3 与 Step 2→3 接缝各 12/12、24/24、0＋0 洞，scoped GO**；**Step 4 与 Step 3→4 接缝各 12/12、23/24、0 内容洞、1 最终显示洞，scoped NO-GO**。末相把同一「下一步」问题先显示为粗体、紧接着又显示为灰色行动行，新增 **ML-262（P2）**；不扩 Step 4→5、后续提交或全章，Ch.50 保持 `ready:false`。
- **证据**：两个固定 build 均 **145 页**，目标 readability／deep／zh／英中三宽 mobile 与范围 `diff --check` 全过；transcript 双跑分别同 SHA-256 `eda8f4e36db0624545bf4a20d0885806a1427eec6aa0a8021111e891a9f3bc35`、`8a7b46695432bfa1a318e51f912e15a9abae747c55a49b42093fc72825c2dab0`。Omni Step 3 审计 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**；ML Step 3／4 分别 **13／13 entries、101／68 stage（各含 2 reduced）＋8／8 deep states、failures=[]**。重复文字不在机械门覆盖内，英中桌面／手机实图均可复现。
- **对账**：新增／关闭 finding **1／1**。总账 **813 项、813 唯一 ID：470 raw／468 有效开放、340 关闭、3 STALE、2 并入**，raw P0/P1/P2 **11/368/91**，有效 **11/366/91**，下一 ID **Omni-218、ML-263、Voxt-289**。后续 `d232c599bb`、`e3ad3269ba`、`932a27674d` 与旧 k1 四提交行只算未审材料。
- **边界**：独立 pstack-reviewer 因 API key 未授权未运行；主评审自行完成冷读、来源核对与图像目检。真实儿童冷读、真实逐次 A/B、公开 Python 测试、真实 session／服务器／模型／GPU、辅助技术和全站回归未运行。最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1220-1310-review/fixed-review.md`。

## 10:30 Omni-207 Ch.7 Step 7 与 Ch.8 接缝固定复审（2026-12-20）

- **固定 verdict**：k1 `eb871fe08d` 的 **Omni Ch.7 Step 7、Ch.7→Ch.8 Step 1 接缝及 Ch.8 Step 8 跟进接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，关闭 Omni-207。不扩其他步、后续提交或全章。
- **证据**：固定 build **145 页**，目标 readability／deep／zh／英中三宽 mobile 全过；Ch.7／Ch.8 transcript 双跑分别同 SHA-256 `2e4f88d91512fa9f9713e1502508395fdcf0e8c72bf8bdf7a0a7729737a9a110`、`81f2382f95d0e6c4e4d466aff09dcc9746b0b07ced973caba205f18b5b07ab75`；定向审计 **92 entries、83 stage states（含 3 reduced）＋8 deep states＋1 章间接缝、failures=[]**。英中代表图已目检。
- **对账**：新增／关闭 finding **0／1**。总账 **812 项、812 唯一 ID：470 raw／468 有效开放、339 关闭、3 STALE、2 并入**，下一 ID **Omni-218、ML-262、Voxt-289**。后续 k2 `4b329c3920`、`d4e1e25441`、`c6d0678e2f` 与 k1 `f48f86840e`、`c4a4bba172`、`42b4ec52e5`、`90bd528bce` 只算未审材料。
- **边界**：独立 pstack-reviewer 因 API key 未授权未运行；主评审自行完成冷读。真实儿童冷读、真实逐次 A/B、真实模型／GPU、辅助技术和全站回归未运行。证据 `state/coord-1220-1030-review/`。
- **收尾**：记录提交 `c3047b44df006b7c73ba149bdfd7a252b99ea612` 已推 origin；journal／report 对账见 `journal-reconcile-c6d.json`。

## 10:00 ML Systems Ch.50 Step 2 固定复审（2026-12-20）

- **固定 verdict**：k2 `6a50d1e880` 的 **ML Systems Ch.50 Step 2 与 Step 1→2 接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。不扩其他步、后续提交或全章，Ch.50 保持 `ready:false`。
- **证据**：固定 build **145 页**，目标 readability／deep／zh／英中 360／390／430 px mobile 全过；transcript 双跑同 SHA-256 `cb67fed6d88218a7740449240ad140e351c14a15f6a00aa4549ff54d6c30cada`；定向审计 **13 entries、57 stage states（含 2 reduced）＋8 deep states、failures=[]**。已核对 Vaswani §3.2.3 与固定 Awesome `d1f309b46f`，并目检英中 direct／previous、phase 0–4 和 deep 代表图。
- **对账**：新增／关闭 finding **0／0**。总账保持 **812 项、812 唯一 ID：471 raw／469 有效开放、338 关闭、3 STALE、2 并入**，下一 ID **Omni-218、ML-262、Voxt-289**。评分卡与台账由 `229469e8a97e16054ae991b6444be07c70c63a04` 发布；发布时归并的 k1 `eb871fe08d` 只算 Omni-207 未审材料。
- **边界**：独立 pstack-reviewer 因 API key 未授权未运行；主评审自行完成冷读。真实儿童冷读、真实模型／GPU、辅助技术和全站回归未运行。证据 `state/coord-1220-1000-review/`。

## 07:10 三份固定复审与五份 capped intake（2026-12-20）

- **固定 verdict**：k2 `e6f15e2b3a` 的 ML Ch.49 Step 5／Step 4→5、k1 `e6e8deb041` 的 **Omni Ch.12 Step 10／Step 9→10／Ch.13 handoff**、k2 `56db77b934` 的 ML Ch.49 Step 6／Step 5→6 均 **12/12、24/24、0＋0 洞 scoped GO**。不扩其他步、后续 `2eb4a7b131` 或全章；Omni Ch.28、ML Ch.49 保持 `ready:false`，既有 verdict 不回退。
- **质量入库**：五份报告共 **47 个新 P1**：`omni-1218-2136` → Omni-200～209，`omni-1219-1156` → Omni-210～217，`ml-sys-1218-2248` → ML-243～252，`ml-sys-1219-1400` → ML-253～261，`voxt-1219-1520` → Voxt-279～288。跨报告 Ch.23→24 合入 Omni-208；撤回第二份 Omni 的 N7/C8 与第二份 ML 的 N2，不重开 Omni-182。其余 SUPPLEMENT／REJECT／LEAVE 以最终 adjudication 为准。
- **口径**：只保留可由固定教程和公开源码复核的读者理解缺口；不继承报告 severity、读者分数、机械门、视觉／动画结论或 EVAL 提议。报告中的 browser／animation／真实儿童冷读与模型、kernel、GPU、audio、realtime session、announcement server 验证仍分别记 unrun。
- **对账**：新增／关闭 finding **47／0**。发布前总账 765 项，现 **812 项、812 唯一 ID：471 raw／469 有效开放、338 关闭、3 STALE、2 并入**，raw P0/P1/P2 **11/370/90**、有效 **11/368/90**，Voxt **181 有效／106 关闭**；下一 ID **Omni-218、ML-262、Voxt-289**。
- **纠错**：本次从 `review.before.md` 重建并替换先前错误发布；47 条标题、范围和 26 条 supplement 以五份最终裁决及 candidate evidence 为唯一权威，不采用旧草稿的错映射。固定 verdict 不撤回。
- 证据 `state/coord-1219-2330-review/adjudication-work/`、`state/coord-1220-0510-review/`、`state/coord-1220-0710-review/fixed-review.md`；拒绝无来源的 alternate closeout 与 53-finding 提案。

## 01:03 Omni Ch.28 Step 7 与 ML Ch.49 Step 4 固定复审（2026-12-20）

- 固定 k1 `0e131a39f3bf2201506aae217129c9ce4c677150` 的 **Omni Ch.28 Step 7 与 Step 6→7 接缝，各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**；Ch.28 保持 `ready:false`，不扩其他步、后续提交或全章。
- 固定 k2 `893e21244e784ae514c531ec735ca93fa5dcd26e` 的 **ML Systems Ch.49 Step 4 与 Step 3→4 接缝，各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**；Ch.49 保持 `ready:false`，不扩其他步、后续提交或全章。
- 两组固定 build 各 **144 页**，目标 readability／deep／zh／英中三宽 mobile 全过；transcript 双跑分别同 SHA `8bd34d83387ee0a30b40d82bb57b4225474b1b9f48c189dcacd203c7dadbf5fc`、`d88a952dab5001291c1887384a31c26f5ca720db3eca040ec8b5158c5006e6ff`。审计分别 **13 entries、68 stage（含 2 reduced）＋8 deep states** 与 **13 entries、79 stage（含 2 reduced）＋8 deep states**，均 `failures=[]`，代表图已目检，负控按预期失败。
- 评分卡 **`1b35eadac956053d9c4a75474af255bf2c911272`** 已推 origin，只改两份 scorecard、18 行新增。本轮新增／关闭 finding **0／0**，总账保持 **765 项、765 唯一 ID：424 raw／422 有效开放、338 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／323／90**、有效 **11／321／90**，Voxt **171 有效开放／106 关闭**，下一 ID **Omni-200、ML-243、Voxt-279**。
- 两个已审 head 出队，review 为空；五份 quality 报告继续 pending，d 继续有意暂停。origin report 保持 **1546／1546／1546、0 runner**，12-19 journal 保持 **1550／1550／1550、3 runner**，规范化缺段 0。独立 source／cold 子复核因 API key 未授权未运行，真实儿童冷读和真实模型／GPU／session 验证未运行。证据 `state/coord-1220-0103-review/`。

## 23:30 中断收尾恢复：Omni Ch.28 Step 6 与 Voxt intake（2026-12-19）

- 固定 k1 `d27bf69da7cc449e9627cc07c6dcae8633ba50af` 的 **Omni Ch.28 Step 6 与 Step 5→6 接缝，各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。Ch.28 保持 `ready:false`，不扩更晚 `d7a3978505`／`0e131a39f3`、其他步或全章。评分卡 `31263068590c28df0e23b50c5a76410e90fad940` 已推 origin。
- `voxt-1219-1116` 正式入库 **Voxt-269～278（10 个 P1）**；候选 19 补 Voxt-184，25+34 只补 Voxt-187 的静态解释证据，35 为已关闭 Voxt-51 重复；32+33 留真实 reduced-motion 浏览器验证，20–23、26–31 留原报告。其余五份 quality 报告继续 pending。
- 本轮新增／关闭 finding **10／0**，总账 **765 项、765 唯一 ID：424 raw／422 有效开放、338 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／323／90**、有效 **11／321／90**，Voxt **171 有效开放／106 关闭**，下一 ID **Omni-200、ML-243、Voxt-279**。
- 23:30 已完成的 144 页 build、英中三宽目标 mobile、稳定 transcript 双跑同 SHA、Step 6 与接缝审计沿用，不重跑。k1 新 head `0e131a39f3`、k2 `893e21244e` 留作未审材料；d 继续暂停。独立 Voxt 源码复核完成；Omni／ML 独立复核因 API key 未授权未运行，真实儿童冷读、浏览器项和真实模型／GPU／session 验证未运行。证据 `state/coord-1219-2330-review/`。

## 22:00 Omni Ch.28 Step 5 与 ML Ch.49 Step 3 固定复审（2026-12-19）

- 固定 k1 `33513306c1f5c187e4fa95e5fa7f46b0527dad18` 的 **Omni Ch.28 Step 5 与 Step 4→5 接缝，各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。不扩更晚 `d7a3978505`、其他步或全章，Ch.28 保持 `ready:false`。
- 固定 k2 `13663b240eb57228ca0f5ed82feda87b88232e8c` 的 **ML Systems Ch.49 Step 3 与 Step 2→3 接缝，各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。不扩其他步或全章，Ch.49 保持 `ready:false`；ML-208 属 Ch.48，不在本步 verdict 内。
- 本轮新增／关闭 finding **0／0**，总账 **755 项、755 唯一 ID：414 raw／412 有效开放、338 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／313／90**，有效 **11／311／90**，Voxt **161 有效开放／106 关闭**，下一 ID **Omni-200、ML-243、Voxt-269**。
- 评分卡 **`79964cb17b39fc22f982492ae744fce6d110d531`** 已推 origin，parent `9089f2194e6baa21bac733bbe14c58d0bb42ab5a`，只改两份 scorecard、16 行新增。两个固定 build 均 **144 页**，目标门全过；transcript 双跑分别同 SHA `b35fb3ce32db798b6223e31478b821a7ed222b26afaf67292b80ff95d65f5d56`／`f4b8644be30c23375c280f8d338158ab939fc024a3fa10d74865dc4800da9dc6`。权威审计分别 **57＋8／68＋8 states、failures=[]**，代表图已目检；零状态的 `k2-audit/report-s3.json` 未采用。
- `review-pending` 已出队 k2 `13663b240e`，只留 k1 `d7a3978505 b43b18b1b0 526c82f577 62fe4b8a36 3776385b11 c5a6bfff37`。六份 quality 报告全部留队，候选 ID、补充与迟到 Voxt 映射均未采用；ML 候选 22–23 可能共享 Ch.45 Step 4 phase-4 手机布局根因，但未正式裁决。共享播放控制 redesign 仍由主人决定。独立 cold/source 子复核因 API key 未授权未运行；真实儿童冷读和真实模型／kernel／GPU／vocoder／session 验证未运行。证据 `state/coord-1219-2200-review/`。

## 19:40 Omni Ch.27 Step 4 与 ML Ch.48 Step 4 固定复审（2026-12-19）

- 固定 k1 `c5be5f228f9d9cfa43c9dee0381de836740e5c9e` 的 **Omni Ch.27 Step 4 与 Step 3→4→5 接缝，各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。不扩更晚提交、其他步或全章，Ch.27 保持 `ready:false`；Omni-198／199 保持已关闭，草案中的 Omni-200／201 未采用、未分配。
- 固定 k2 `2042bff648fa13e4761d5126a8474ca9f0eae857` 的 **ML Systems Ch.48 Step 4 与 Step 3→4 接缝，各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。**ML-208 的已审 Steps 2–4 范围通过，finding 保持开放**，不扩更晚 `13663b240e`、其他步或全章，Ch.48 保持 `ready:false`。
- 本轮新增／关闭 finding **0／0**，总账 **755 项、755 唯一 ID：414 raw／412 有效开放、338 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／313／90**，有效 **11／311／90**，Voxt **161 有效开放／106 关闭**，下一 ID **Omni-200、ML-243、Voxt-269**。
- 评分卡 **`9089f2194e6baa21bac733bbe14c58d0bb42ab5a`** 已推 origin，parent `33513306c1f5c187e4fa95e5fa7f46b0527dad18`，只改两份 scorecard、18 行新增。k1／k2 固定 build 分别 **142／143 页**，目标门全过；transcript 双跑分别同 SHA `098715495ad31f633df12c756cbe4a832e1011d4ad5a5fd39924e71df567e135`／`f705fe0364f75b374f9e3c12600aaa17bcc26ff07d8fcab7e147c5732cf1bb59`。干净审计均 `failures=[]`，代表图已目检。
- 22:00 固定 k1 `33513306c1` 与 k2 `13663b240e` 的审计只保留机械证据，不形成 verdict。`review-pending` 留 k1 `d7a3978505 b43b18b1b0 526c82f577 62fe4b8a36 3776385b11 c5a6bfff37` 与 k2 `13663b240e`；五份 quality 报告全部 pending，ML-243～252、Omni 临时 N1～N10、补充项和 Voxt 候选 ID／裁决均未采用，未分配新 Voxt ID。
- origin report **1543／1543／1543、0 runner**，SHA-256 `dc4f8f25a1fac5d3355833e72bd6f231fe802b1955fa999a4305494a607dd765`。12-18 journal **1540／1540／1540、7 runner**，SHA-256 `8521b3bafbc2fe07c7fdf353172b8a4b8d7a14e7444530d34b6e665332c072a5`；12-19 journal **1546／1546／1546、2 runner**，SHA-256 `b01c1bc104a0d4dfa96e9d6b68009dd87046612f93c4c1cfdae0d2a823d79fc5`；累计 **12079 raw／3463 exact unique／3374 rstrip unique／203 runner**，report 规范化缺段 0。
- 后续 k1 写作与 queued head 异步复审并行，k2 续 ML-208 剩余范围，d 继续暂停。独立 cold/source 子复核因 API key 未授权未运行；真实儿童冷读和真实模型／指令／kernel／GPU／session 验证未运行。证据 `state/coord-1219-1940-review/fixed-review.md`、`round.md`、`ledger-final.json`、`journal-reconcile.json`。

## 04:30 Omni Ch.26 生产 CSS 跟进固定复审（2026-12-19）

- 固定 k1 `7b5704476647a8b27f4a1eceeb7dd61f823a7b15` 的 **Ch.26 Steps 1–6、各相邻接缝及 Ch.25→26 入口，各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。**Omni-198 的本次已审范围关闭**；**Omni-199 已审范围保持关闭**。不扩更晚 `c5a6bfff37`、`3776385b11`、其他章或全章，Ch.26 保持 `ready:false`。
- 本轮新增／关闭 finding **0／1**，总账 **755 项、755 唯一 ID：414 raw／412 有效开放、338 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／313／90**，有效 **11／311／90**，Voxt **161 有效开放／106 关闭**，下一 ID **Omni-200、ML-243、Voxt-269**。
- 固定 build 两次均 **141 页**，目标 readability／deep／zh／英中三宽 mobile 全过；transcript 双跑同 SHA `8ed2954d0568959631c31fd37cf4ade3dab075d2cce365e8cf2276c1065f0660`。最终审计 **78 entries、276 stage＋42 reduced＋48 deep states，M6／S0／F0／X0，failures=[]**；上一轮 18 条 direct reduced-entry 手机纵向预算失败本轮为 0，最大 controls bottom **839.375 < 844 CSS px**。
- 评分卡 **`a864ca39a1bd30556e79c486a52ae5f985e394bc`** 已推 origin，parent `3776385b11f6f7a2eb61321fe82dd12b53763d3a`，只改 Ch.26 scorecard、9 行新增。review／quality／failed 均为空；12-18 journal 去除 **1532** 个重复追加并保留全部规范化段与 5 条 runner，origin report 规范化缺段 0。
- 后续 **k1 收尾当前 FireRedTTS3 后取最老合格 Omni 项；k2 续 ML-208 的 `cta_group` 与映射／block-scaled；d 继续暂停**。独立 cold/source 子复核因 API key 未授权未运行；真实儿童冷读和真实指令／模型／GPU／realtime session 验证未运行。证据 `state/coord-1219-0430-review/`。

## 02:30 Omni Ch.26 跟进与 ML Ch.47 Step 6 固定复审（2026-12-19）

- 固定 k1 `121a66609ac38f48639903aad0a9bedb4d9ccc7b`（含 `9596618b9b 32ed963380`）的 **Ch.26 Steps 1–6、各相邻接缝及 Ch.25→26 入口，各 12/12、23/24、0 内容洞、1 最终显示洞组，scoped NO-GO**。Omni-198 保持开放：v6 仍有 **18 条 direct reduced-entry 手机纵向预算失败**，每步 3 条，最大 controls bottom **863.734375 > 844 CSS px**；Omni-199 已审范围保持关闭。不扩更晚 `41d3cb48c5`、其他章或全章，Ch.26 保持 `ready:false`。
- 固定 k2 `440cd1df69838e9f29a425608fdb447631913b0a` 的 **ML Ch.47 Step 6 与 Step 5→6 接缝各 12/12、24/24、0＋0 洞，scoped GO**。Steps 1–5 此前已审通过，故 **ML-202 关闭**；不扩其他步、后续提交或全章，Ch.47 保持 `ready:false`。
- 本轮新增／关闭 finding **0／1**，总账 **755 项、755 唯一 ID：415 raw／413 有效开放、337 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／313／91**，有效 **11／311／91**，Voxt **161 有效开放／106 关闭**，下一 ID **Omni-200、ML-243、Voxt-269**。
- 两组固定 build 均 **141 页**，目标 readability／deep／zh／英中三宽 mobile 全过；k1 transcript 双跑同 SHA `8ed2954d0568959631c31fd37cf4ade3dab075d2cce365e8cf2276c1065f0660`，k2 为 `d184bc546430559fc240a8ce3ec3b5219dc95f5e06ac8f9e7f6cd3c1a635e361`。k1 v6 为 **78 entries、276 stage＋42 reduced＋48 deep states，18 failures 全为手机纵向预算**；k2 Step 6 为 **13 entries、68 stage＋8 deep states、failures=[]**。要求的代表终相已目检。
- 三条已审 queue 行出队；`41d3cb48c5` 只留 **Ch.48 Step 2 未审材料**，quality／failed 为空，d 继续有意暂停。独立 cold/source 子复核因 API key 未授权未运行；真实儿童冷读和真实指令／kernel／模型／GPU／session 验证未运行。证据 `state/coord-1219-0230-review/fixed-review.md`、`omni26-audit-v6/`、`ml47-step6-final-audit/`。

## 01:30 Omni Ch.26 六提交固定复审（2026-12-19）

- 固定 k1 `ad17a1d7c8842bbbd1aaf3d46c9c02b764cc3594`（含 `296004c538 1ad6cb15b3 f3af8f0488 8867ba40e1 829c271358`）的 **Ch.26 Steps 1–6、各相邻接缝及 Ch.25→26 入口，各 12/12、23/24、0 内容洞、1 最终显示洞组，scoped NO-GO**。Omni-198 的手机 controls／纵向阅读断裂保持开放；Omni-199 的标题／loops／图例碰撞在已审范围为 0，**Omni-199 已审范围关闭**。不扩更晚 `32ed963380`、其他章或全章，Ch.26 保持 `ready:false`。
- 本轮新增／关闭 finding **0／1**，总账 **755 项、755 唯一 ID：416 raw／414 有效开放、336 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／314／91**，有效 **11／312／91**，Voxt **161 有效开放／106 关闭**，下一 ID **Omni-200、ML-243、Voxt-269**。
- 固定 build 两次均 **141 页**，目标 readability／deep／zh／英中三宽 mobile 全过；transcript 双跑同 SHA `8ed2954d0568959631c31fd37cf4ade3dab075d2cce365e8cf2276c1065f0660`。最终审计 **78 entries、276 stage＋42 reduced＋48 deep states，114 failures 全为手机纵向预算**；按步 **16／20／16／20／20／22**，非纵向失败与标题／图例交叠均 0。**108 张 PNG／14 张 contact sheets** 已目检。
- 评分卡 **`dc134af39c3a1ca79e42feef3a5c004dcc417bdf`** 已推 origin，parent `440cd1df69838e9f29a425608fdb447631913b0a`，只改 Ch.26 scorecard、10 行新增并保留作者段。后续 k1 `32ed963380` 与 k2 `440cd1df69` 只留未审材料，quality／failed 为空，d 继续有意暂停。
- 独立 cold/source 子复核因 API key 未授权未运行；真实儿童冷读和真实指令／模型／GPU／realtime session 验证未运行。证据 `state/coord-1219-0130-review/fixed-review.md`、`omni26-audit-v4/`、`contact/`。

## 22:00 ML Ch.47 Step 5 固定复审（2026-12-18）

- 固定 k2 `6b4b59b00a53e5e361ccab72d6ae0a38dcc21922` 的 **ML Ch.47 Step 5 与 Step 4→5 接缝各 12/12、24/24、0＋0 洞，scoped GO**。ML-202 的 Steps 1–5 已审范围通过，**finding 保持开放，只余 Step 6**；Ch.47 保持 `ready:false`，不扩其他步、后续提交或全章。Ch.26 Steps 1–6 scoped NO-GO、Ch.47 Step 4 scoped GO 与 Omni-59 scoped GO／关闭均不变。
- 本轮新增／关闭 finding **0／0**，ML-202 只余 Step 6；总账保持 **755 项、755 唯一 ID：417 raw／415 有效开放、335 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／314／92**，有效 **11／312／92**，Voxt **161 有效开放／106 关闭**，下一 ID **Omni-200、ML-243、Voxt-269**。
- 固定 build **141 页**，readability 0 problems、deep-check 5 steps、zh-check clear，英中 360／390／430 px mobile 均通过；transcript 双跑同 SHA `6578b005cf8bc2fa19132c7c7d04a51808dbc1e70fa4ba1ecd874d4a03c598bb`，5 steps、0 flags。Step 5 与 Step 4→5 接缝审计各 **13 entries、57 stage＋8 deep states、failures=[]**，代表桌面／手机、中间／终相与抽屉图已目检；手机最大 controls bottom `831.1875`，桌面／手机最低字号 `11.000009667968751`／`10`。
- 评分卡先由 **`4cf4748eff42fae3f41254ae455e5234d6a3fae0`** 推到 origin，parent `ad17a1d7c8842bbbd1aaf3d46c9c02b764cc3594`，只改一份 scorecard、14 行新增并保留作者段；随后 **`d53ca2d840c84962c6c4a02b9a47c9d393e7f580`** 只纠正 ML-202 保持开放的表述，净增 2／删 2。六条迟到 k1 `296004c538 1ad6cb15b3 f3af8f0488 8867ba40e1 829c271358 ad17a1d7c8` 只算 Hy-SimulMT 未审材料，不继承本 verdict。
- 独立 cold／source 子复核因 API key 未授权未运行；真实儿童冷读、真实指令／kernel／模型／GPU／session 验证未运行。证据 `state/coord-1218-2200-review/`。

## 20:50 Omni Ch.26、ML Ch.47 Step 4 与 Omni-59 固定复审（2026-12-18）

- 固定 k1 `67a0641b5c` 的 **Omni Ch.26 Steps 1–6 与相邻接缝各 12/12、23/24、0 内容洞、1 最终显示洞组，scoped NO-GO**；新增 **Omni-198／199（P2）**，不扩后续或全章，Ch.26 保持 `ready:false`。固定 k2 `712761ce86ad9249128a2ffebbd2591ee01316fe` 的 **ML Ch.47 Step 4 与 Step 3→4 接缝各 12/12、24/24、0＋0 洞，scoped GO**，ML-202 只余 Steps 5–6，Ch.47 保持 `ready:false`。固定 k1 `e0a4150532` 的 **Omni-59 Ch.13 Step 10 各 12/12、24/24、0＋0 洞，scoped GO，Omni-59 关闭**，不重开 Omni-43。
- 本轮新增／关闭 finding **2／1**，总账 **755 项、755 唯一 ID：417 raw／415 有效开放、335 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／314／92**，有效 **11／312／92**，Voxt **161 有效开放／106 关闭**，下一 ID **Omni-200、ML-243、Voxt-269**。
- 两套固定 build 均 **141 页**，transcript 双跑同 SHA，目标硬门全过。Ch.26 跨入口去重根因计数 **42／48／48／48／48／48**；ML Step 4 审计 **13 entries、57 stage＋8 deep states、failures=[]**；Omni-59 审计 **18 stage entries、130 stage＋8 deep states、failures=[]**。
- 三份评分卡由 **`1a11955042e58677a3d1cd0253682488dd38b215`** 推到 origin，parent `6b4b59b00a53e5e361ccab72d6ae0a38dcc21922`，只改三份 scorecard、31 行新增并保留作者段。后续 **`a8746150e4`** 只纠正 Ch.26 的 Omni-198 优先级 **P1→P2**，不改 verdict 或作者段。迟到 k2 `6b4b59b00a` 只算 ML-202 Step 5 未审材料，Step 6 未写；quality／failed 为空，lane d 继续有意暂停。
- 独立 cold/source 子复核因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／session／benchmark 验证未运行。证据 `state/coord-1218-2050-review/fixed-review.md`、`round.md`、`final-verify.json`。

## 19:40 ML-166 与 Omni-40 固定复审（2026-12-18）

- 固定 k2 `330e7f2ebe3e514545b1a2be8acca651e7a477fa` 的 **ML Systems Ch.22 Step 1 与 Step 1→2 接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO，ML-166 关闭**；固定 k1 `95ec314b88f804110dd550bb14f9f6eafcdfbd5a` 的 **Omni Ch.10 Step 7 与 Step 6→7→8 接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO，Omni-40 关闭**。均不扩其他步、后续提交或全章。
- 本轮新增／关闭 finding **0／2**，总账 **753 项、753 唯一 ID：416 raw／414 有效开放、334 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／314／91**，有效 **11／312／91**，Voxt **161 有效开放／106 关闭**，下一 ID **Omni-198、ML-243、Voxt-269**。
- 两套固定 build 均 **140 页**，transcript 双跑分别同 SHA-256 `e109612745f750ca34ad09c8598691c3480ee0b0aac4c2fbabcd97bc108fcf7c` 与 `7e2d3045fe6c4b1ff37f1ad1fa49687236a7d5578e73c9daace1363bf6b533de`，目标硬门全过。ML 审计 **32 entries、80 stage＋32 deep＋2 seam states、failures=[]**；Omni 审计 **32 entries、96 stage＋32 deep＋4 seam states、failures=[]**。
- 两份评分卡由 **`d26d5f3bb7e938d5bef8f585f3a2660e9388b9fa`** 推到 origin，parent `e0a4150532cd51326b58b75dd8f5fa6f365c1c4e`，只改两份 scorecard、16 行新增并保留作者段。迟到 k1 `e0a4150532` 只算 Omni-59 未审材料，不继承 verdict；范围外 Step 2 手机纵向预算 warning 只留证。
- 独立 Omni-40 子评审因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／session／benchmark 验证未运行。证据 `state/coord-1218-1940-review/fixed-review.md`、`round.md`、`final-verify.json`。

## 07:51 Omni Ch.25 固定复审（2026-12-18）

- 固定 k1 `c609b6400aaed582c29e038ef4de95fd6daf83e5` 的 **Ch.25 Steps 1–5、相邻步接缝及 Ch.24 Step 7→Ch.25 Step 1 接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。不扩后续 `950e68b6d8`、`538257952a`、k2 `32e0feae3d` 或全章，Ch.25 保持 `ready:false`。
- 本轮新增／关闭 finding **0／0**，总账保持 **753 项、753 唯一 ID：419 raw／417 有效开放、331 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／316／92**，有效 **11／314／92**，Voxt **161 有效开放／106 关闭**，下一 ID **Omni-198、ML-243、Voxt-269**。未改任何 finding 行。
- 临时 ready build **140 页**后恢复；transcript 双跑同 SHA，目标硬门全过，舞台 **27 entries**、deep **40 combinations** 无 scoped 失败，语言复核 `mismatches=[]`。评分卡由 `e0f2fabac89ed522d9c5be3e9d66577c5567c065` 发布，只改一份 scorecard、8 行新增。证据 `state/coord-1218-0751-review/fixed-review.md`、`round.md`、`final-verify.json`。

## 02:00 最终固定复审与对账（2026-12-18）

- 固定 k1 `c6c7f05891` 的 **Omni-171 Ch.19 Step 4、Step 3→4→Ch.20 Step 1 接缝各 12/12、24/24、0＋0 洞 scoped GO，Omni-171 已审范围关闭**；不扩其他步、后续 `02cb20691d` 或全章。固定 build **139 页**，审计 **13 stageEntries、68 stage states、2 reduced states、8 deepEntries，failures=[]**。
- k2 `5f62a0f28d` 的 **ML-242** 已在 00:50 关闭；本轮只对账并修正 Ch.44 评分卡过时文字，不重复关闭。`voxt-1217-1603` 的 **24 个候选全部对账**：12 个参与既有 NEW 组、2 个补充 Voxt-13／191、10 个留原报告，新增 **0**。
- 本轮新增／关闭 finding **0／1**。总账 **753 项、753 唯一 ID：419 raw／417 有效开放、331 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／316／92**，有效 **11／314／92**，Voxt **161 有效开放／106 关闭**，下一 ID **Omni-198、ML-243、Voxt-269**。
- 证据 `state/coord-1218-0200-review/fixed-review.md`、`quality-reconciliation.md`。

## 00:50 固定复审、质量纠错与 capped intake（2026-12-18）

- 保留已恢复的 verdict：k1 `2b94742906` 的 **Omni-166 关闭**；k2 `514b7e8c6c` 的 **ML-233 Step 1／接缝 scoped GO**、k2 `1b2ff65dee` 的 **ML-240 已审消费者链 scoped GO**，两个 finding 其余范围仍开放；d `7faf44903b` 的 **Voxt-243 已审机制范围关闭**，Step 5 与六处手机交叉仍由 **Voxt-260** 跟踪。均不扩其他步、后续提交或全章。
- 固定 k1 `f755fea11c` 的 **Omni-170 Ch.18 Step 4、Ch.19 Step 1 与相邻接缝 scoped GO：12/12、24/24、0＋0 洞，Omni-170 已审范围关闭**。固定 k2 `5f62a0f28d` 的 **ML-242 Ch.44 Step 2 与 Step 1→2→3 接缝同分 scoped GO，ML-242 关闭**。固定 d `cebfeddb19` 的 **Voxt-194 Step 1 与相邻接缝同分 scoped GO，Voxt-194 关闭**；不重复 Voxt-243 的 `7faf44903b` verdict。
- **纠错：删除尚未发布、映射互相冲突且越过总上限的 Omni-198～217 与 Voxt-261～269 共 29 行；这些号码不保留为有效 finding。** 四份报告共 **125 个原始候选**，其中 **94 个 P0／P1** 逐项复核：14 个候选合成 **8 个 P1（Voxt-261～268）**，另有 **14 SUPPLEMENT／1 REJECT／65 LEAVE**；其余 **31 个 P2 全部 LEAVE**。按全部原始候选展开为 **14 个候选合成 8 NEW／14 SUPPLEMENT／1 REJECT／96 LEAVE**。`omni-1217-0808 C14` 与当前源码相反而驳回；未选项留原报告而非驳回。补充映射详见 `quality-intake.md`；不重开已关闭范围，共享播放控制 redesign 仍待主人决定。
- 本轮新增／关闭 finding **8／3**。逐表复算总账 **753 项、753 唯一 ID：420 raw／418 有效开放、330 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／316／93**，有效 **11／314／93**，Voxt **161 有效开放／106 关闭**，下一 ID **Omni-198、ML-243、Voxt-269**。最大差距 CH-01／CH-41。
- 已审 k1 `f755fea11c`、k2 `5f62a0f28d` 出队，k1 留 `5529ded81c`；四份 quality 均出队，failed 为空，其余后续提交只算未审材料。证据 `state/coord-1218-0050-review/fixed-review.md`、`quality-intake.md`、`no-verdict.md` 与 `state/coord-1217-1541-review/round.md`；00:50 原始 `round.md`／`final-verify.json` 仍缺席，未伪造回填。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／SGLang-Omni／模型／GPU／session／部署／辅助技术验证未运行。

## 15:20 Omni 慢读背压与 Voxt 共享模型启动固定复审（2026-12-17）

- 固定 k1 `4cb7528ba9` 的 **Omni-182 Ch.14 Step 4 与 Step 3→4→5 接缝 scoped GO：12/12、24/24、0 内容洞、0 最终显示洞，Omni-182 关闭**；固定 d `5e8768e569` 的 **Voxt-259 Step 1 与 Step 1→2 接缝同分 scoped GO，Voxt-259 关闭**，新增 Step 3 Gather 五种输入及相邻接缝也同分 scoped GO。均不扩其他步、后续提交或全章。
- 本轮新增／关闭 finding **0／2**。逐表复算总账 **744 项、744 唯一 ID：416 raw／414 有效开放、325 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／310／95**，有效 **11／308／95**，Voxt **154 有效开放／104 关闭**，下一 ID **Omni-198、ML-243、Voxt-260**。最大差距 CH-01／CH-41。
- 已审 k1 `4cb7528ba9` 与 d `5e8768e569` 出队；review 留 d 的 Voxt-223／224 两行、k1 `9d2eb6f6a3 e375aa5023 1d33a05768 1338e9c3e0 945dee9e14` 与 k2 `9b86e0f900 514b7e8c6c`（ML-233），共四行，SHA-256 `3ca94a3e4f72d8844b208a4553396b00124509524cc746cad062845bf9451508`。quality／failed 为空，后续作者提交只算未审材料。
- 两份协调评分卡由 **`6fde8fe3a2df7e00f8168973befdd3f684007a2e`** 发布，parent `cce359134d81b0bbd640b1943e6ac7dc00430479`，只改 2 份 scorecard、16 行新增。证据 `state/coord-1217-1520-review/fixed-review.md`、`round.md`、`final-verify.json`。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／模型／GPU／session 验证未运行。

## 13:20 Omni ASR 失败、共享模型启动与 benchmark 缓存固定复审（2026-12-17）

- 固定 k1 `93121db174` 的 **Omni-184 Step 5**、k2 `99312472f3` 的 **ML-230 Step 1**、k2 `74909128cd` 的 **ML-232 Step 6** 及各自相邻接缝均 **12/12、24/24、0＋0 洞 scoped GO，三个 finding 的已审范围关闭**。ML-230 与 ML-232 分开裁决，不合并共享 queue 行；ML-230 取 production preview，`74909128cd` 上 ML-230 仅作对照。
- 固定 d `aeba8b1dca` 的 **Voxt-244 Step 1** 已审机制链 **12/12、24/24、0＋0 洞 scoped GO并关闭**；整步与 Step 1→2 接缝因手机 controls 越出首屏为 **12/12、24/24、0 内容洞、1 最终显示洞 scoped NO-GO**，新增 **Voxt-259（P2）**。均不扩其他步、后续提交或全章。
- 本轮新增／关闭 finding **1／4**。逐表复算总账 **744 项、744 唯一 ID：418 raw／416 有效开放、323 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／310／97**，有效 **11／308／97**，Voxt **155 有效开放／103 关闭**，下一 ID **Omni-198、ML-243、Voxt-260**。最大差距 CH-01／CH-41。
- 已审 k1 `93121db174`、k2 `99312472f3 e0c6ff2a7e 74909128cd`、d `aeba8b1dca` 出队；review 留 k1 `4cb7528ba9`、d 的 Voxt-223／224 两行及迟到 d `5e8768e569`，共四行，后续作者提交只算未审材料，quality／failed 为空。迟到提交不改定点 verdict。后续按 direction：k1 取最老合格 Omni 项且 Omni-195～197 等坐标迁移；k2 回 ML-231→最老合格 ML 项；d 先修 Voxt-259，再回 Voxt-223 Steps 1／3 等既定顺序。
- 三份协调评分卡由 **`3a5bd917cab18de709835df18553c69e280c276a`** 发布；完整证据 `state/coord-1217-1320-review/fixed-review.md`、`round.md`、`final-verify.json`。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／模型／GPU／session 验证未运行。

## 12:40 Omni recovery、benchmark 账与特殊 hotkey 固定复审（2026-12-17）

### 固定 verdict

- 固定 k1 `836a3bea4d`：Omni Ch.16 **Omni-183 Steps 2／3 与 Step 1→2→3→4 接缝各 12/12、24/24、0＋0 洞 scoped GO，Omni-183 关闭**。recovery 身份、替换后的 recognizer／reply 归属、新 stream 与旧工作取消清理已连成同一因果链；不扩其他步、后续提交或全章。build **139 页**，transcript 双跑同 SHA-256 `63489eb945e35da634592cc00c0350120e9d89dae031584747f9b271ee4aee09`；审计 **18 entries、69 stage states、6 deep states**，10 个旧断言失败均不形成内容洞。
- 固定 k2 `a9af35009a`：ML Ch.39 **ML-229 Steps 3／5 与 Step 2→3→4→5→6 接缝各 12/12、24/24、0＋0 洞 scoped GO，ML-229 关闭**。`88` 的 numerator、计入 output、覆盖后 `410` 及分母／wall time 不变的原因已闭合；不扩其他步、后续提交或全章。审计 **40 entries、76 stage states、16 deep states、failures=[]**，最低可见字 **10.76008064516129 CSS px**，手机 controls 最大底边 **842.796875 px**。
- 固定 d `85dfe75f28`：Voxt `helper-permissions-hotkeys` **Voxt-225 Step 4 与 Step 3→4→5 接缝 scoped GO，12/12、24/24、0＋0 洞，Voxt-225 关闭**。Return／PasteLast 的 FinishID、trigger、finish、Idle／Recording 分支均上演；Strict-shortcut 仍归 Voxt-202，不扩其他步、后续提交或全章。审计 **14 entries、50 states、3,397 checks、0 failures、17 shots、8 deep views、5/5 negative controls caught**。同提交 Step 2 手机跟进不关闭独立的 **Voxt-211**。
- 三个独立只读子代理均因 API key 未授权未运行；真实儿童冷读、实时动画 pacing 和真实 SGLang Omni／SGLang／Voxt／模型／GPU／session／辅助技术验证未运行。证据 `state/coord-1217-1240-review/fixed-review.md`。

### 队列、总账与后续

- 本轮新增／关闭 finding **0／3**。逐表复算总账 **743 项、743 唯一 ID：421 raw／419 有效开放、319 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／314／96**，有效 **11／312／96**，Voxt **155 有效开放／102 关闭**，下一 ID **Omni-198、ML-243、Voxt-259**。最大差距 CH-01／CH-41。
- 已审 k1 `836a3bea4d df34387b7a ce44379f50`、k2 `a9af35009a d972ec30d3`、d `85dfe75f28 19654416c6` 三行出队。保留 k1 `4cb7528ba9`、d 的 Voxt-223／224 后续，并补入复审期间新到但未审的 k1 `93121db174`、k2 `99312472f3 e0c6ff2a7e 74909128cd`、d `aeba8b1dca`；均不继承 verdict。quality／failed 为空，d 04:33 `rc=1` 是基础设施失败，不转成教程 verdict。
- 后续按 direction：k1 收尾 Omni-184 后取最老合格 Omni 项；k2 收尾 ML-230 后回 ML-232→231；d 收尾 Voxt-244 后按 Voxt-223 Steps 1／3→239→211→197→236→243→194→247→209，再依次处理 Voxt-249～258。Voxt-225 不再返工，Voxt-211 独立开放。

## 10:10 固定复审与 Voxt quality intake（2026-12-17）

### 固定 verdict

- 固定 k1 `65617bdf6c`：Omni Ch.19–24 **Omni-74 的 25 步 reduced-motion 徽标范围 scoped GO，12/12、24/24、0＋0 洞，Omni-74 关闭**。24 步保留徽标，唯一摘除 Ch.23 Step 4；原各步内容分不在本轮重评，不扩后续提交或整章。修正后的协调审计 **104 entries、118 states、24 expected normal-badge steps、failures=[]**；作者 `128 states` 不计数采用。
- 固定 d `ddeaf2c70b`：Voxt `microphone-inputs` **Voxt-223 Steps 2／4 与相邻接缝各 12/12、24/24、0＋0 洞 scoped GO，Voxt-223 的 Steps 2／4 范围关闭**。协调复跑 **30 entries、180 states、20,236 checks、24 shots、12/12 negative controls caught、failureCount:0**；最低可见字 10.194 CSS px，手机 controls 最大底边 817.19 px。不扩其他步、后续提交或全章。
- 固定 k2 `f9091b5780`：ML Ch.39 **ML-228 Steps 1／2／4 与相邻接缝各 12/12、24/24、0＋0 洞 scoped GO，ML-228 的 Steps 1／2／4 范围关闭**。协调审计 **32 entries、108 stage states、24 deep states、failures=[]**；最低可见字 10.80625 CSS px，手机 controls 最大底边 843.796875 px。后续 ML-229 Step 3／Step 5 作者内容原样保留。
- `voxt-1217-0129` 实际 27 候选：1–6、8–11→**Voxt-249～258（10 个 P1）**；7／19→Voxt-192，12→Voxt-13，15→Voxt-19，16→Voxt-190，17→Voxt-220，20→Voxt-191。13／14／18／22–27 受上限留原报告；**21 浏览器本地阅读进度继续待主人决定**。不重开已关闭的 Voxt-19／190，不继承报告 P0、读者分数、视觉结论、动画 census、共享播放控制 redesign 或 EVAL 建议。
- 本轮新增／关闭 finding **10／3**。逐表复算总账 **743 项、743 唯一 ID：424 raw／422 有效开放、316 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／317／96**，有效 **11／315／96**，Voxt **156 有效开放／101 关闭**，下一 ID **Omni-198、ML-243、Voxt-259**。最大差距 CH-01／CH-41。
- 证据 `state/coord-1217-1010-review/fixed-review.md`、`quality-intake.md`。真实儿童冷读、实时动画 pacing 和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行；独立冷读不作通过证据。

### 队列、方向与边界

- review 移除已审 k1 `65617bdf6c`、d `ddeaf2c70b`；k2 固定提交不在队列。其余 k1 `4cb7528ba9 df34387b7a ce44379f50`、d `b6b2b2f60c 8b0e4f3c46 8adcd222cb d71855c75e 62d8db5f58 8f70c99309`、k2 `a9af35009a d972ec30d3` 及 report-only `836a3bea4d` 留作未审材料；quality 清空，failed 的 d 03:07 行按启动基础设施失败核销，不转成教程 verdict。
- 后续按 direction：k1 避开后续后取最老合格 Omni 项；d 收尾当前 Step 4 后回 Voxt-244，随后 223 Steps 1／3、239、211、197、236、243、194、247、209、225，再按顺序处理新 Voxt-249～258；k2 收尾 ML-229 后回 ML-232→230→231，Voxt-249～258 不插队。
- 只提交三份协调评分卡，不推 main、不开 PR、不动 upstream、主 checkout、写线、quality、回归、既有 dirty 或浏览器。

## 09:00 固定复审与 ML quality intake（2026-12-17）

### 固定 verdict

- 固定 k1 `e78e9ddd6c`：Omni Ch.14 **Omni-58 Step 7 与 Step 6→7→8 接缝 12/12、24/24、0＋0 洞 scoped GO，Omni-58 关闭**。固定 d `66c80a9d58`：Voxt helper-supervisor **Voxt-222 Step 4 与 Step 3→4→5 接缝同分 scoped GO，Voxt-222 关闭**。固定 k2 `020300a461`（含 `1a1e2a8504 943c9ae23d 4740a951d0`）：ML Ch.37 **ML-224／225 Step 6 与 Step 5→6 接缝同分 scoped GO，两项关闭**。均不扩其他步、后续提交或全章，证据 `state/coord-1217-0900-review/fixed-review.md`。
- Omni hydrated 审计 **46 stage entries／166 states、24 deep entries、failures=[]**；Voxt **18／130＋8、failures=[]**；ML **24 stage entries／56 states、8 chain entries／24 states、8 deep entries、failures=[]**。三组目标 readability、deep-check、transcript 双跑同 SHA 与代表实图通过；ML `ready:false` 使 ready-only mobile 选择器不适用，direct-URL scoped 审计为准，不冒充标准 runner 通过。
- `ml-sys-1216-2326` 实际 35 候选：候选 1–6→**ML-233～238**，8＋9 合并→**ML-239**，11→**ML-240**，14→**ML-241**，15→**ML-242**；候选 7 补入 **ML-208**，10／12／13／16–35 受 10 项上限留原报告而非驳回。报告 P0、读者评分、动画 census、视觉结论与 EVAL 建议均不继承。
- 本轮新增／关闭 finding **10／4**。逐表复算总账 **733 项、733 唯一 ID：417 raw／415 有效开放、313 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／309／97**，有效 **11／307／97**，Voxt **147 有效开放／100 关闭**，下一 ID **Omni-198、ML-243、Voxt-249**。
- 三份评分卡由 **`13f696f1b49ae6bd384545f19c89d4adfcb2ddd1`** 推到 origin，parent `65617bdf6c`，只改 3 份 scorecard、18 行新增；已审 k1 `e78e9ddd6c`、d `66c80a9d58`、k2 `020300a461 1a1e2a8504 943c9ae23d 4740a951d0` 出队，后续提交只算未审材料。quality 留 `voxt-1217-0129.md`，failed 为空。
- 独立协调子代理因 API key 未授权未运行；真实儿童冷读和真实 Voxt／AReaL／模型／GPU／session／部署／辅助技术验证未运行。

## 06:40 固定复审（2026-12-17）

### 固定 verdict

- 固定 clean detached `a49621d802a3f760a88a25f0aa6e5c7c976a5d2c`：Omni-160／161、ML-222／223、Voxt-221 各指定步与相邻接缝均 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO，五个 finding 关闭**；不扩其他步、后续提交或全章。证据 `state/coord-1217-0640-review/fixed-review.md`。
- Voxt17 Step 5 的 57 个 phase-2 stage5 失败全部是旧精确文案断言，现有标题、caption、deep 与 ARIA 共享新事件语义且一致，不是当前缺陷，不新增 finding。ML37／Omni20 标准 ready-only runner 的 `no ready chapters matched` 属选择器限制，direct-URL scoped 审计为 verdict 依据，不冒充标准 runner 通过。
- 四份评分卡由 **`55c1cbaf5afb7d477d9d5bbc37801cfc6b40b89b`** 推到 origin，parent `66c80a9d58139ec39ff7fc2bd20563ace9bd4c57`，只改 4 份 scorecard、30 行新增；已审 k2 `a49621d802` 出队，后续 d `66c80a9d58 5c125cdbe3`、k2 `4740a951d0`、k1 `e78e9ddd6c` 只算未审材料。quality／failed 为空。
- 本轮新增／关闭 finding **0／5**。逐表复算总账 **723 项、723 唯一 ID：411 raw／409 有效开放、309 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／302／98**，有效 **11／300／98**，Voxt **148 有效开放／99 关闭**，下一 ID **Omni-198、ML-233、Voxt-249**。
- 真实儿童冷读和真实 Voxt／AReaL／模型／GPU／session／部署／辅助技术验证未运行；独立协调子代理因 API key 未授权未运行。

## 05:31 固定复审与四份 quality intake（2026-12-17）

### 固定 verdict

- 固定 k1 `409199bfbff236b27488a39fc76133b5d1250ed3`：Omni Ch.18 **Omni-181 Step 2 与 Step 1→2→3 接缝 12/12、24/24、0＋0 洞 scoped GO，Omni-181 关闭**；不扩其他步、后续提交或全章。
- 固定 d `8bb7ce8eb24a5a6d43ac59b24f879c9e11f1bfc8`：personal-dictionary Steps 1–3 已展示机制 scoped GO，但 **Voxt-196／197 保持开放**，等待真实 offline-switch 与 dictionary-add 接口证据；**Voxt-200 的 row-private／dictionary-wide notes 身份子项 scoped GO，Voxt-200 关闭**。Steps 1／2／6–9 及相邻接缝各 **12/12、23/24、0 内容洞、1 最终显示洞 scoped NO-GO**。Step 6 补入 **Voxt-230**，Steps 7–9 与英文 430 px 证据补入 **Voxt-231**，不另立重复手机溢出 finding；Voxt-198／199／201／205 不重复关闭或计分。
- 固定 k2 `61cc9b1331b2fce141a0e809a078ad79037c7254`、`d9bab9bae2f774d73d6820f190fba159ca522baa`、`fa29d1fdaccc62b042dfb6d3251f92033fa576e0`、`f552f493ed7b15052741fb49604aad976b7367af`：ML Ch.36 **ML-212 Steps 2–4、ML-214 Step 5 及相邻接缝各 12/12、24/24、0＋0 洞 scoped GO，ML-212／ML-214 关闭**。聚合审计余下 18 条失败全部属于范围外 Step 7 中文 390 px `tone key mismatch`，不新增 finding。
- 三份固定评分卡只追加上述 scoped verdict；证据与边界见 `state/coord-1217-0531-review/fixed-review.md`。真实儿童冷读、实时 pacing 和真实 Voxt／session／训练／模型／GPU／部署／辅助技术验证未运行。

### 四份报告实际 150 候选：26 NEW／107 SUPPLEMENT／2 REJECT／15 LEAVE

- `omni-1216-1307`：**8 NEW／24 SUPPLEMENT／2 REJECT／6 LEAVE**。新增 **Omni-183（P1）** Ch.16 Steps 2–3 recovery 身份与因果链；**Omni-184（P1）** Step 5 ASR 500 后关闭游标与事件顺序；**Omni-185（P1）** Steps 1–3 首现角色与策略术语；**Omni-186（P1）** Step 4 request supersession 监听与清理；**Omni-187（P1）** Step 4 close 后并发事件；**Omni-188（P1）** Ch.17 Steps 1／5 policy 与 reply ownership 跨步身份；**Omni-189（P1）** Ch.17 Step 3 空 ASR final 不得合成 `0`；**Omni-190（P1）** Ch.17 Step 4 cancel 请求与完成状态。候选 3／20 因当前已有承接文本驳回；7／36–40 留原报告。已关闭 **Omni-144** 的 recovery admission／eligibility 不重开、不重复入库。
- `omni-1216-1921`：**7 NEW／28 SUPPLEMENT／0 REJECT／5 LEAVE**。新增 **Omni-191（P1）** Ch.16 Step 1 普通 barge-in 与角色图；**Omni-192（P1）** Steps 1／3 fence 组件边界与 recognizer gate；**Omni-193（P1）** Ch.24 Step 1 profile discovery 与默认值；**Omni-194（P1）** Ch.24 Steps 2–3 PATCH 准入、hot/new-session 差异与 downstream 映射；**Omni-195（P1）** Step 3 epoch／micros 与乱序更新；**Omni-196（P1）** Steps 4–5 unsupported control 与 server error；**Omni-197（P1）** Ch.16 Step 3 接管与取消完成条件。候选 3–6／34–35 补 Omni-183，其余补充映射见 intake；36–40 留原报告。
- `ml-sys-1216-1348`：**5 NEW／33 SUPPLEMENT／0 REJECT／2 LEAVE**。新增 **ML-228（P1）** Ch.39 构造数据与筛选规则可复算；**ML-229（P1）** 88／410 指标分子与 wall-time 账；**ML-230（P1）** 原始样本到 canonical fields 映射；**ML-231（P1）** tokenizer 与 `trust_remote_code` 实际入口；**ML-232（P1）** cache key 与复用边界。候选 39／40 留原报告。
- `voxt-1216-1553`：**6 NEW／22 SUPPLEMENT／0 REJECT／2 LEAVE**。新增 **Voxt-243（P1）** 应用、目录、资源与操作者身份；**Voxt-244（P1）** 默认共享初始化与 `models.root` 前提；**Voxt-245（P1）** snapshot 物理写入与身份；**Voxt-246（P1）** claim count 与删除门禁；**Voxt-247（P1）** RAM cache owner 与生命周期；**Voxt-248（P1）** reclaim 完整状态机。候选 29／30 留原报告。
- 不继承报告 P0、读者分数、视觉测量、动画 census、ready 建议或共享 redesign；独立子代理因 API key 未授权未运行，由协调人直接对照当前代码和公开来源裁决。逐候选 NEW／SUPPLEMENT／REJECT／LEAVE 与修复要求见 `state/coord-1217-0531-review/quality-intake.md`。
- 本轮新增／关闭 finding **26／4**。按当前唯一 ID 表逐行复算，总账 **723 项、723 唯一 ID：416 raw／414 有效开放、304 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／305／100**，有效 **11／303／100**，Voxt **149 有效开放／98 关闭**，下一 ID **Omni-198、ML-233、Voxt-249**。交接目标 **722／425／423／298** 与现有行不符，未沿用；最大 upstream 差距仍为 **CH-01／CH-41**。

## 20:40 固定复审与 Voxt quality intake

- 固定 k1 `60dbb8b849b68b2ab454854c8c4afcb0403ed3da`：Omni Ch.14 Step 2 与 Step 1→2→3 接缝 **12/12、24/24、0＋0 洞 scoped GO，Omni-173 关闭**。审计 **46 stage entries、166 stage states、24 deep entries、failures=[]**；元数据误写 `finding: Omni-172`、`label: coord-steps123`，已存证，实际 scoped entries 无失败。首次并行 build 的 Vite `ENOTEMPTY` 经单独重跑成功，三组最终 build 均 **138 页**。
- 固定 d `6f5d261613a520abd666c9fe388bc9b2b7c90d18`（含 scoped ancestor `45041b53`）：personal-dictionary Step 9 **12/12、24/24、0＋0 洞 scoped GO，Voxt-201 关闭**。Step 9 审计入口无失败；相邻中文 390 px Step 8／10 controls 底边 **1225.09375／1272.125>844**，新增 **Voxt-231（P2）**，只跟踪两个相邻接缝，不改写 Step 9 GO。
- 固定 k2 `b769f4b4473f459ab1ebec9064e55a4ebe949a16`：ML Ch.36 Step 1 与 Step 1→2 接缝 **12/12、24/24、0＋0 洞 scoped GO，ML-211 关闭**。审计 **42 stage entries、336 stage states、0 deep entries、failures=[]**。三项 verdict 均不扩其他步、后续提交或全章。
- `voxt-1216-0725` 的 **40 个候选**逐项裁决：**10 NEW／11 个 SUPPLEMENT 候选（补入 9 个 finding）／19 LEAVE／0 REJECT**，新增 **Voxt-232～241**；超上限及不可复核材料留原报告，不继承 P0、读者分数或视觉测量。候选 10 改用 `1400→2000`，候选 15 补 Voxt-222 而非 Voxt-223，候选 20 不补 Voxt-223，候选 30 不扩 Voxt-04、不重开 Voxt-190。
- 本轮新增／关闭 finding **11／3**。总账 **696 项、696 唯一 ID：399 raw／397 有效开放、294 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／287／101**，有效 **11／285／101**；Voxt **145 有效开放／96 关闭**，下一 ID **ML-227、Omni-182、Voxt-242**。
- 19:13 `stopped-closeout.md` 的总账行与 18:00 ledger 不一致；本轮从 18:00 已记事件及当前唯一 ID 表直接复算，不沿用其 **394 raw／392 有效、289 关闭**。独立 reviewer 因 API key 未授权未运行；真实儿童冷读、实时动画 pacing 和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1216-2040-review/fixed-review.md`、`quality-intake.md`。

## 18:00 Fish streaming 与 personal-dictionary 固定复审

- 固定 k1 `e59e1a16da929cbb89de7f13c6e5f54a6ab19cfc`：Omni Ch.11 Steps 9／10、Step 8→9→10 与 Ch.11→12 接缝各 **12/12、24/24、0 内容洞、0 最终显示洞 scoped GO，Omni-140 关闭**。Step 9 依次送出 `1 W0 → 2 W1 → 3 W2` 三段 `stream audio` 后送 result；Step 10 的 `G=2.5／D=2.0／H=1.2` 与两段等待差值一致。固定 build **137 页**，审计 **22 entries、102 states、6 seams、failures=[]**。不扩其他步、后续提交或全章。
- 固定 d `e0ad016e4ef263a99abd8570f7470191eed86506`（含 scoped ancestor `917bd333`）：personal-dictionary Steps 4／5 与相邻接缝各 **12/12、24/24、0＋0 洞 scoped GO，Voxt-198／199 的已审范围关闭**；Step 6 与 Step 5→6 接缝 **12/12、23/24、0 内容洞、1 最终显示洞 scoped NO-GO**，新增 **Voxt-230（P2）**。固定 build **137 页**，审计 **22 entries、66 states、6 seams、28 failures**，全部归属 Step 6 手机 controls 越出首屏。Voxt-200 后续修订不继承 verdict，不扩其他步或全章。
- 固定复审新增／关闭 finding **1／3**。独立 reviewer 因 API key 未授权未运行；真实儿童冷读、实时动画 pacing 和真实模型／GPU／Voxt／辅助技术验证未运行。证据 `state/coord-1216-1800-review/fixed-review.md`、`omni-audit/report.json`、`voxt-audit/report.json`。

## Omni 并发 selector lock（2026-12-16 15:30）

- 固定 k1 `ef999f269a61f16e2e3906c49d3a2e43470a2df1`（含 `29b3014c → 2f853cc4 → ef999f26`）：Omni Ch.15 Step 6 与 Step 5→6→7 接缝 **12/12、24/24、0 内容洞、0 最终显示洞 scoped GO，Omni-159 的已审机制范围关闭**。R1 持 selector lock 读取 `[2,0,0]`，选择 B、更新 active／recency 后释放；R2 随后读取 `[2,1,0]` 并选择 C。锁只覆盖这组 worker 的选择与写回，active 不是 GPU 用量或 worker 队列。均不扩其他步、后续提交或全章。
- 固定 build **138 页**，目标 readability／deep／zh／英中三宽 mobile 全过，两次九步 transcript 同 SHA-256 `359ef7b442caf1b01452db3ce25f057f995f819c20fd29e5da2a896a999801fd`；探针 **7 entries、6 个接缝状态**。57 条原始失败中，48 条共享 `loops／循环` 几何归开放的 **Omni-149**，8 条是过期 exact-text，1 条是 reduced-motion 探针预期，均不另立 finding。
- 本轮新增／关闭 finding **0／1**，总账 **684 项、684 唯一 ID：393 raw／391 有效开放、288 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／283／99**，有效 **11／281／99**；Voxt **136 有效开放／93 关闭**，下一 ID **ML-227、Omni-182、Voxt-230**。
- 评分卡由 **`0e3804f1`** 推到 origin，只改 `memory/scores/learning-sglang-omni/15-router-worker-selection.md`，新增 7 行。已审 k1 `ef999f26 2f853cc4 29b3014c` 出队；review 留 d `6337ef73 ded8301c 7788c013` 与 k1 `e59e1a16 e4514b9d`，均只算未审材料；quality 留 `voxt-1216-0725.md` 待独立 intake，failed 为空。
- 作者引用的 `.bot/out/omni159-audit` 与 `.bot/out/omni159-seam` 未找到，作者 reviewer GO 与计数不继承。独立 source-check 因 API key 未授权未运行；真实儿童冷读、实时动画 pacing 和真实 router／模型／GPU 验证未运行。证据 `state/coord-1216-1450-review/fixed-review.md`、`round.md`、`final-verify.json`。

## Omni 数据生命周期、ML 约束解码与 Voxt 测试夹具（2026-12-16 11:20）

- 固定 k1 `223df018`：Omni-157 Ch.5 Step 2 **12/12、23/24、0 内容洞、1 最终显示洞 scoped NO-GO**，手机显示洞归 **Omni-166**；Step 3 与相邻接缝 **12/12、24/24、0＋0 洞 scoped GO**，**Omni-157 的已审机制范围关闭**。Omni-158 Ch.9 Steps 5／6 与相邻接缝各 **12/12、24/24、0＋0 洞 scoped GO，Omni-158 关闭**；接缝审计 **20 states、0 failures**，动画审计 **72 transitions、failures=[]**。均不扩其他步、后续提交或全章。
- 固定 k2 `a6da577f`：ML-196 Ch.26 Steps 2／5 与相邻接缝各 **12/12、24/24、0＋0 洞 scoped GO，ML-196 关闭**；ML-163 Ch.34↔36 ready 导航 **scoped GO**，审计 **68 rows、failures=[]**，固定 build **137 页**。ML-163 的开→关是既有状态对账，**不另计本轮 finding 关闭事件**，不扩其他步、后续提交或全章。
- 固定 d `a1bc57ce`：Voxt-174 Steps 4／7 与 ready 导航各 **12/12、24/24、0＋0 洞 scoped GO，Voxt-174 关闭**；Steps 2／5／6／8／9／10 各 **12/12、23/24、0 内容洞、1 最终显示洞 scoped NO-GO**，共享手机纵向阅读断裂仍归 **Voxt-217**。固定 d `b4041119`（含 `610f39d1 e0ba1006 6dd226b3`）：Voxt-190 Steps 2／3 与接缝各 **12/12、24/24、0＋0 洞 scoped GO，Voxt-190 关闭**；审计 **32 entries、1536 checks、256 states、0 failures**，最低字 **10.118 CSS px**，手机 controls 最大底边 **838.44 < 844**。均不扩其他步、后续提交或全章。
- 三份 quality 报告的 **101 个候选**已逐项裁决：**30 NEW／6 SUPPLEMENT／2 REJECT／63 LEAVE**。Omni **27＝10 NEW／1 SUPPLEMENT／2 REJECT／14 LEAVE**，新增 **Omni-172～181**、补充 Omni-58；ML **38＝10 NEW／2 SUPPLEMENT／26 LEAVE**，新增 **ML-217～226**、补充 ML-109／97；Voxt **36＝10 NEW／3 SUPPLEMENT／23 LEAVE**，新增 **Voxt-220～229**、补充 Voxt-192／195。ML #34 独立纠正为 **256×512=131,072 chunks、256×511=130,816 carries**。不继承报告评分、读者分数、P0、动画 census 或不可复核视觉结论。
- 本轮 finding 事件 **新增 30／关闭 5**，另 **ML-163 状态对账 1**。总账 **684 项、684 唯一 ID：394 raw／392 有效开放、287 关闭、3 STALE、2 并入**；raw P0／P1／P2 **11／284／99**，有效 **11／282／99**；Voxt **136 有效开放／93 关闭**，下一 ID **ML-227、Omni-182、Voxt-230**。最大 upstream 差距仍为 **CH-01／CH-41**。
- 四组评分卡依次由 `5b3cceea`（24 行）、`cbe31171`（20 行）、`6d544869`（18 行）、`9056663e`（13 行）推到 origin；每个提交只改对应 scorecard。已审 queue 行与三份 quality 报告出队；review 只留 k1 `ef999f26 2f853cc4 29b3014c`，后续 k2／d 提交均只算未审材料。历史 k2 `2026-12-16 01:42:27 rc=1` 已按基础设施失败分诊出队，证据保留。
- 独立 Voxt 只读复核完成；独立 Omni source-check 因 `Invalid or unauthorized API key` 未运行。真实儿童冷读、实时动画 pacing、真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1216-1120-review/fixed-review.md`、`quality-intake.md`、`round.md`、`final-verify.json`，代表图 `state/coord-1216-1120-review/k1/s2-zh390/s2-p4.png`。

## Omni 会话替换、Voxt PCM 机制与 ML 并行工具（2026-12-16 09:00）

- 固定 k1 `48496f8f`：Omni Ch.19 Steps 1–3 与 Ch.18→19 接缝各 **12/12、24/24、0＋0 洞 scoped GO**；Step 4 为 **12/12、23/24、0 内容洞、1 最终显示洞 scoped NO-GO**，新增 **Omni-171（P2）** 记录英文 430 px 终相两侧各约 **1.03125 CSS px** 溢出。**Omni-156 保持已关闭，不重复计数**；均不扩其他步、后续提交或全章。
- 固定 d `a88ec321`：**Voxt-170／171／172／173 的已审机制范围关闭**；Voxt-173 原 Step 2 措辞按重排后的 Step 1 对账。Steps 4／7 各 **12/12、22/24、0 内容洞、2 显示洞 scoped NO-GO**；Steps 2／5／6／8／9／10 各 **12/12、23/24、0 内容洞、1 最终显示洞 scoped NO-GO**。Voxt-217 保持开放并更新到本 pin，新增 **Voxt-218（P2）** 跟踪 Steps 7–10 controls／文本几何、**Voxt-219（P2）** 跟踪 Step 4 中文 motion 交叠；不重开已通过的机制，不扩其他步、后续提交或全章。
- 固定 k2 `5940e4d3`：ML Ch.22 Step 1 与相邻接缝 **12/12、24/24、0＋0 洞 scoped GO，ML-195 关闭**，不扩其他步、后续提交或全章。
- 三组固定 build 均 **137 页**，目标硬门与 transcript 双跑同 SHA 完成。k1 Step 4 审计 **13 entries、68 stage（含 2 reduced）＋8 deep states**，恰有 1 个英文 430 溢出失败；k2 **38 entries、110 stage（含 6 reduced）＋16 deep states、72 visible-state checks、failures=[]**；d **106 rows、59 failures**，按 Steps 2／4／5／6／7／8／9／10 分为 **1／11／8／8／13／9／1／8**。代表终相、motion 与 deep 图均已目检。
- 本轮新增／关闭 finding **3／5**，总账 **654 项、654 唯一 ID：370 raw 开放、368 有效开放（raw P0 11／P1 260／P2 99；有效 P0 11／P1 258／P2 99）、3 STALE、281 关闭、2 并入**，Voxt **128 有效／91 关闭**，下一 ID **ML-217、Omni-172、Voxt-220**。
- 三份评分卡依次由 **`c49bc9b4`**（parent `a6da577f`）、**`be989b35`**（parent `c49bc9b4`）、**`676551470127114264bceb2a83c2307a973e8ad3`**（parent `be989b35`）推到 origin；**`e401509853cacb1cb9c0e3cfaf30e46f34e73ab8`** 随后只纠正 ML 评分卡中写反的 A／B 时长。最终相对 `a6da577f` 仍只改 3 份 scorecard、36 行新增。review 留 k1 `f581c2b9 bc844a30 ce700fef fd5f48ea`、k2 `7ed1e068 a6da577f`、d `a32e27b2 10253e2d`，均只算未审材料；quality 留 `voxt-1216-0151.md` 待独立 intake，不继承其候选、P0、读者分数或视觉／动画结论；failed 的 k2 `01:42:27 rc=1` 历史行已按无树、无具体错误、后续已推分诊保留，不记教程 verdict。独立 Voxt 只读复核完成，支持既定机制关闭、scoped 分数与 Voxt-217～219。独立 Omni 复核迟到完成，支持部分机制与几何事实，Ch.18→19 缺独立接缝证据；固定 verdict 不变。真实儿童冷读、实时动画 pacing 和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1216-0900-review/`。

## Omni 会话设置、Voxt PCM 链与 ML Ch.36 intake（2026-12-16 06:00）

- 固定 k1 `ad57be89a231b91bd21d485b3062152ed18a9211`：**Omni-156 机制范围关闭**；Ch.18 Step 4 与 Ch.18→19 接缝 **12/12、23/24、0 内容洞、1 最终显示洞 scoped NO-GO**，新增 **Omni-170（P2）**。固定 d `2a43a316e55fe82c5f37b8e692af7405b8d7adb3`（含 `5166d04b 187afd56 c42f1a8f`）：**Voxt-168／169 机制范围关闭**；Steps 2／4／5／6 与相邻接缝各同分 **scoped NO-GO**，新增 **Voxt-217（P2）**。Voxt-216 保持已关闭，不重复计数；均不扩其他步、后续提交或全章。
- 两组固定 build 均 **137 页**，目标硬门与 transcript 双跑同 SHA 完成。k1 修正审计 **20 rows**，4 个 previous-only 失败是探针标签 artifact；中文 390 px controls bottom **848.97**。d **80 cases／213 string failures** 已分类，previous 提前导航不当作产品机制失败；Steps 4–6 direct 手机 controls 出首屏，Step 2 英文 430 px 为 **858.5**。代表图均已目检。
- `ml-sys-1215-2159` intake 完成：**新增 ML-211～216（P1 4／P2 2），候选 4／7 驳回，其余留报**。不继承报告 P0、读者分数、视觉／动画结论或 `ready:false` 建议；Ch.37 未 ready 前不接 ML-215 的前向导航。
- 本轮新增／关闭 finding **8／3**，总账 **651 项、651 唯一 ID：372 raw 开放、370 有效开放（raw P0 11／P1 265／P2 96；有效 P0 11／P1 263／P2 96）、3 STALE、276 关闭、2 并入**，Voxt **130 有效／87 关闭**，下一 ID **ML-217、Omni-171、Voxt-218**。
- 已审 k1 `ad57be89`、d `2a43a316 5166d04b 187afd56 c42f1a8f` 出队；后续 k1 `48496f8f a265360b b5c51427`、k2 `5940e4d3`、d `a88ec321 ad398002 2799d996 d561e861 79ab3f83` 只算未审材料。独立 `4f13` 不可用且未换模型；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1216-0600-review/`。

## Omni 运行记录、Voxt 重采样与 ML 构造例 scoped 复审（2026-12-16 05:00）

- 固定 k1 `ddad4c15`（含 scoped ancestor `a9968054`）：Omni Ch.13 Step 10 与 Step 9→10 接缝 **12/12、24/24、0＋0 洞 scoped GO**，关闭 **Omni-155**。固定 d `b7681e98`：Voxt `microphone-to-voice-frames` Step 2 与相邻接缝同分 **scoped GO**，关闭 **Voxt-216**，Voxt-167 原「抽丢」范围保持关闭。固定 k2 `54fb356f`（含 `41fbd0d8`）：ML Ch.11 Step 1、Ch.34 Steps 1／2 与各自相邻接缝均同分 **scoped GO**，关闭 **ML-194**。均不扩其他步、后续提交或全章。
- 三组固定 build 均 **137 页**，目标硬门与 transcript 双跑同 SHA 完成。k1 **18 entries、130 stage states、2 reduced states、8 deep entries、failures=[]**；d **12 direct／previous desktop/mobile rows、fails=[]**；k2 **35 entries、123 stage states、24 deep states、88 transitions、failures=[]**，负控可检出。代表图已目检。
- `omni-1215-2042` 复核完成：**新增 2 项、补充既有 9 项、驳回 2 项、26 项留原报告**。新增 **Omni-168／169（均 P1）**；含 Voxt-191 在内的补充不另立重复 finding，候选 39 的全站 redesign 仍须主人批准。原始读者分数、severity、视觉／动画结论不继承，只采用可复现证据。
- 四份评分卡经初版 `dc96812b` 与补回后续 Voxt 作者段的纠正提交 **`7baad0ca8d52300de67e4f2748e8e789eadd21be`** 推到 origin；相对 `2a43a316` 净变化恰为 **4 份 scorecard、39 insertions、0 deletions**。本轮新增／关闭 finding **2／3**，总账 **643 项、643 唯一 ID：367 raw 开放、365 有效开放（raw P0 11／P1 264／P2 92；有效 P0 11／P1 262／P2 92）、3 STALE、273 关闭、2 并入**，Voxt **131 有效／85 关闭**，下一 ID **ML-211、Omni-170、Voxt-217**。
- 已审 `ddad4c15 a9968054 b7681e98 41fbd0d8 54fb356f` 出队；review 留 k1 `ad57be89`（Omni-156 未审材料）、d `2a43a316 5166d04b 187afd56 c42f1a8f`（Voxt-216 后续及 Voxt-168／169 未审材料），quality／failed 为空。后续均不继承本轮 verdict。独立 `4f13` 因本机模型不可用且 LM Studio 端口未监听而未运行，未换模型；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1216-0500-review/`。

## Omni 请求交接与跨组件就绪 scoped 复审（2026-12-16 05:10）

- 固定 `dcc016a1`（含已覆盖 `a38f4b50`）：Omni Ch.3 Step 9 与 Ch.4 Step 1 各 **12/12、23/24、0 内容洞、1 最终显示洞 scoped NO-GO**，新增共享 **Omni-167（P2）**；Omni-153 原范围保持关闭。明确纠正 `21828acb` 的 Ch.4 Step 1 旧 scoped GO：新 controls-bottom 探针测到此前未量到的手机最终几何断裂，不是机制回归。均不扩其他步、后续提交或全章。
- 固定 build **137 页**、目标硬门及 transcript 双跑同 SHA 完成。Step 9 **16 entries、36 stage＋8 deep states、18 failures**；Ch.4 Step 1 **4 entries、12 states、6 failures**；接缝 **20 entries、16 failure rows**，其中 12 条 scoped、4 条范围外 Ch.3 根。代表图已目检。
- 两份评分卡由 **`4da2aa78a6c22d6270618f69d889a7c2ea829403`** 推到 origin，parent `ddad4c15`，只改 2 份 scorecard、19 行新增。本轮新增／关闭 finding **1／0**，总账 **641 项、641 唯一 ID：368 raw 开放、366 有效开放（raw P0 11／P1 265／P2 92；有效 P0 11／P1 263／P2 92）、3 STALE、270 关闭、2 并入**，Voxt **132 有效／84 关闭**，下一 ID **ML-211、Omni-168、Voxt-217**。
- 已审 `dcc016a1` 与已覆盖 `a38f4b50` 出队；review 留 k1 `ddad4c15 a9968054`、d `b7681e98`、k2 `41fbd0d8 54fb356f`，只算未审材料。quality 留 `omni-1215-2042` 单独复核，failed 为空。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1920-review/`。

## Omni 输出消费者、Voxt 重采样数字一致性 scoped 复审（2026-12-16 04:10）

- 固定 `52825375`（含 scoped ancestor `f7493539`）：Omni Ch.23 Step 4 与 Step 3→4 接缝 **12/12、24/24、0＋0 洞 scoped GO**，关闭 **Omni-154**。固定 `8dc43929`：Voxt `microphone-to-voice-frames` Step 2 与相邻接缝 **12/12、23/24、1 内容洞、0 最终显示洞 scoped NO-GO**，新增 **Voxt-216（P1）**。Voxt-167 只对原「抽丢」范围保持关闭；均不扩其他步、后续提交或全章。
- 两组固定 build 均 **137 页**、目标硬门及 transcript 双跑同 SHA 完成。Omni 审计 **13 stage entries、79 stage states（含 2 reduced）＋8 deep entries、failures=[]**；Voxt 重采样审计 **12 direct／previous desktop/mobile rows、fails=[]**。代表终相、接缝与 reduced 图已目检。
- 两份评分卡由 **`0c228c03065d9d8a5c4a805371719236d3997561`** 推到 origin，parent `a9968054da7655a0760c3e51fc9127939470466c`，只改 2 份 scorecard、26 行新增。本轮新增／关闭 finding **1／1**，总账 **640 项、640 唯一 ID：367 raw 开放、365 有效开放（raw P0 11／P1 265／P2 91；有效 P0 11／P1 263／P2 91）、3 STALE、270 关闭、2 并入**，Voxt **132 有效／84 关闭**，下一 ID **ML-211、Omni-167、Voxt-217**。
- 已审 `f7493539 52825375 8dc43929` 出队；review 留 k1 `dcc016a1 a38f4b50 a9968054`、d `b7681e98`、k2 `41fbd0d8 54fb356f`，只算未审材料。quality／failed 为空。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1216-0410-review/`。

## Omni 状态与资源生命周期、Voxt 重采样 scoped 复审（2026-12-16 02:50）

- 固定 `21828acb`：Omni Ch.4 Step 9 与相邻接缝 **12/12、24/24、0＋0 洞 scoped GO**；Ch.5 Steps 1／2 与相邻接缝各 **12/12、23/24、0 内容洞、1 最终显示洞 scoped NO-GO**，新增 **Omni-166（P2）**。固定 `45f1e550`：Voxt `microphone-to-voice-frames` 重排后的 Steps 1／2／3 与相邻接缝各 **12/12、24/24、0＋0 洞 scoped GO**，关闭 **Voxt-215** 与 **Voxt-167 原始范围**（原 Step 3 现对应 Step 2）。均不扩其他步、后续提交或全章。
- 两组固定 build 均 **137 页**、目标硬门及 transcript 双跑同 SHA 完成。Omni Ch.4 审计 **16 entries、24 stage＋8 deep states、failures=[]**；Ch.5 修正审计 **32 entries、44 stage＋16 deep states、22 failures**，全归 Omni-166。Voxt 定点重采样 **12 rows、fails=[]**，通用矩阵 12 条旧步号断言不用于 verdict；代表实图均已目检。
- 三份评分卡由 **`96fec4b9fb08498890224cda1de75cae294b0036`** 推到 origin，parent `8dc439293adce255f0342c49a102aed683c2a016`，只改 3 份 scorecard、40 行新增。本轮新增／关闭 finding **1／2**，总账 **639 项、639 唯一 ID：367 raw 开放、365 有效开放（raw P0 11／P1 265／P2 91；有效 P0 11／P1 263／P2 91）、3 STALE、269 关闭、2 并入**，Voxt **131 有效／84 关闭**，下一 ID **ML-211、Omni-167、Voxt-216**。
- 已审 `45f1e550 e00fb083 aee9d16c` 出队；review 留 k1 `dcc016a1 a38f4b50 f7493539 52825375`、d `b7681e98 8dc43929`，只算未审材料，其中 `52825375` 的作者为 d，lane 标签不决定内容范围；k2 的 `d53409e6` 是上一轮协调评分卡，不另列内容复审。quality／failed 为空。
- 终验时 `origin/tutorials=96fec4b9fb08498890224cda1de75cae294b0036`、upstream `35a3247c`，divergence **7/2577**，第 1 本零 diff；origin report **1385／1385／1385**，SHA-256 `64aa73f20f7008b2bc402fbd0762258e9b8cfcff60108463e6dabd58db250049`；12-15 journal **1417／1417／1417、14 runner**，SHA-256 `794b29cb7e3cdcfe46421a6e6c2e793eaab11e8d350bef3ee725130749f1adf4`，累计 **5865 raw／3196 exact unique／3132 rstrip unique／144 runner**，规范化报告无缺段。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1216-0250-review/`。

## Omni 章间接缝与 Voxt 采集顺序 scoped 复审（2026-12-16 01:43）

- 固定 k2 `21828acb`：Omni Ch.3 Step 4、Ch.4 Step 1、Ch.5 Step 7、Ch.6 Step 1 及各自相邻接缝各 **12/12、24/24、0＋0 洞 scoped GO，Omni-153 关闭**。固定 d `65ff0d58`（含 scoped ancestor `a38f4b50`）：Voxt `microphone-to-voice-frames` Steps 1／2／3 及相邻接缝各 **12/12、23/24、0 内容洞、1 最终显示洞 scoped NO-GO**；Voxt-166 原内容范围关闭，共享手机首屏几何新增 **Voxt-215（P2）**。均不扩其他步、后续提交或全章。
- 两组固定 build 均 **137 页**、目标硬门及 transcript 双跑同 SHA 完成；Voxt 探针 **24 rows／30 failures**，归属同一手机纵向阅读断裂，Omni 与 Voxt 代表图均已目检。本轮新增／关闭 finding **1／2**，总账 **638 项、638 唯一 ID：368 raw 开放、366 有效开放（raw P0 11／P1 266／P2 91；有效 P0 11／P1 264／P2 91）、3 STALE、267 关闭、2 并入**，Voxt **133 有效／82 关闭**，下一 ID **ML-211、Omni-166、Voxt-216**。
- 五份评分卡由 **`d53409e6daed43c5b5b6d17be779244dd6fbf493`** 推到 origin，parent `b7681e98e7a00adfbc0ddc23385cc5f1da82824f`，只改 5 份 scorecard、51 行新增。终验时 `origin/tutorials=d53409e6daed43c5b5b6d17be779244dd6fbf493`、upstream `35a3247c`，divergence **7/2573**，第 1 本零 diff；origin report **1384／1384／1384**，SHA-256 `388d9ddd6e985b7f2f93e5e571f5e6db4ef10c9decac8640cc99ad3bf27a308e`；12-15 journal **1415／1415／1415、14 runner**，SHA-256 `d45e77d995fabbb4a10e5c0899ef9f6815760dfb3d241de4de52817d17016aa0`，累计 **5863 raw／3194 exact unique／3130 rstrip unique／144 runner**，规范化报告无缺段。
- 已审 `887f5e94 65ff0d58`、`a3406f34 21828acb` 出队；review 留 k1 `dcc016a1 a38f4b50`、d `45f1e550 e00fb083 aee9d16c`，只算未审材料，quality／failed 为空。主 checkout **53／1696 dirty**、落后 **1771** 未 pull；活跃写线和全部 dirty 保留。4997／4998、三棵临时树和本轮非 lane Chrome 已清，`final-verify.py` **61/61 通过**，本轮锁已删。独立 reviewer 因 API key 未授权未运行，真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1216-0143-review/`。

## Omni TP 拓扑、Voxt 录音主链与 ML 章首地图 scoped 复审（2026-12-16 00:31）

- 固定 k1 `e8399cdb` 复审 Omni Ch.2 Step 4 与 Step 3→4→5 接缝：**12/12、23/24、0 内容洞、1 最终显示洞 scoped NO-GO**。同 stage 的四个权重在两个 TP rank 上各取两个，部分积 `17 + 53 = 70` 经 SUM all-reduce 后两边都得到 70，且不等于 SPG stage，**Omni-152 原范围关闭**；英文 390 px phase 2 长句右侧裁切新增 **Omni-165（P2）**，不扩其他步或全章。
- 固定 d `39827692` 复审 Inside Voxt `microphone-to-voice-frames` Steps 1／6／10 及相邻接缝：各 **12/12、24/24、0＋0 洞 scoped GO，Voxt-165 关闭**。章首先回答为什么要固定短帧并画出两条声音去向，中段交代 limiter 放行后的 file／streaming 分流，末步沿同一批帧回收历史原文、模型副本和保留录音的 Retry；Step 10 Retry 只适用于保留的录音，`Voxt/internal/session/retry.go` 的 `ErrNoRecording` 与边界一致，不记无条件保存缺陷，不扩其他步或全章。
- 固定 k2 `eb6192c8` 复审 ML Ch.33 Step 1 跟进及 Step 1→2 接缝：**12/12、24/24、0＋0 洞 scoped GO**；ML-193 保持在 `7fcc5cbd` 的已关闭状态，不重复累计，ML-210 保持独立开放，不扩 Steps 3–8 或全章。
- 三组固定 build 均 **137 页**、目标门全过，transcript 双跑同 SHA。k1 扩展矩阵 **24 entries、96 stage＋8 deep states、80 transitions、6 failures**，六条均归属 Omni-165；d 目标 readability／deep／zh／英中 mobile 全过；k2 **27 entries、195 stage＋16 deep states、failures=[]**。三组代表图已目检；d Step 1 中文 early PNG 实为中文，`stock.json` 的语言异常不记产品缺陷。独立 reviewer 因 API key 未授权未运行，协调人自行冷读；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。
- 三份评分卡由 **`5b79162e`** 推到 origin，parent `21828acb`，只新增 38 行；已审 `e8399cdb 39827692 c7a13e86 e68931b1 c80ed73c eb6192c8` 出队。review 留 k1 `dcc016a1 a38f4b50`、d `887f5e94 65ff0d58`、k2 `a3406f34 21828acb`，全部只算未审材料，其中 k1 后续含 Omni-153、d 后续含 Voxt-166，不继承本轮 verdict。quality／failed 为空。
- 本轮新增／关闭 finding **1／2**，总账 **637 项、637 唯一 ID：369 raw 开放、367 有效开放（raw P0 11／P1 268／P2 90；有效 P0 11／P1 266／P2 90）、3 STALE、265 关闭、2 并入**，Voxt **133 有效／81 关闭**。下一 ID 为 **ML-211、Omni-166、Voxt-215**。
- origin report **1384 raw／1384 exact unique／1384 rstrip unique**，SHA-256 `67d140add653293f41a7edb66257b6b1ca5efa05b7ea0c0c327ca9730aef690d`。12-15 journal 保留全部旧唯一段和 14 个 runner，只补入 Voxt-149 的一个旧变体，最终 **1413／1413／1413**，SHA-256 `4830478dfdd73a7d06efcd84825cfc6bbcc246efa6b5f68675fae687deeb10fc`；累计 **5861 raw／3192 exact unique／3128 rstrip unique／144 runner**，规范化报告无缺段。证据 `state/coord-1216-0031-review/`。

## Omni 配置地图、Voxt 结束词与 ML 按块生成 scoped 复审（2026-12-15 23:20）

- 固定 k1 `be9c9b0d` 复审 Omni Ch.1 `config-to-runtime` 新全章地图、请求主线及相邻接缝：**12/12、23/24、0 内容洞、1 最终显示洞 scoped NO-GO**。原章节地图与单一请求主线闭合，**Omni-151 原范围关闭**；中文 360／390／430 px 的图、caption 和 controls 未按阅读顺序进入首屏，新增 **Omni-164（P2）**，不扩英文、其他步或全章。
- 固定 d `2055f852`（含 `0c5c973e 870dca85 10d98e1c`）复审 Inside Voxt `end-word` Step 4 与相邻接缝：**12/12、24/24、0＋0 洞 scoped GO，Voxt-207 关闭**，Voxt-164 保持已关闭，不扩其他步或全章。固定 k2 `7fcc5cbd` 复审 ML Ch.33 Step 1 与 Step 1→2 接缝：**12/12、24/24、0＋0 洞 scoped GO，ML-193 关闭**，不扩其他步或全章。
- 三组固定 build 均 **137 页**、目标门全过，transcript 双跑同 SHA；k1 审计 **30 entries、15 个中文手机首屏失败**，d **7 cases／30 states、failures=[]**，k2 **5 entries／29 stage states、failures=[]**。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。
- 三份评分卡由 **`b5e04912`** 推到 origin，parent `39827692`，只新增 24 行；k2 后续 `eb6192c8` 的 ML-193 作者段保留。已审 head 出队；review 留 k1 `e8399cdb`、d `c80ed73c e68931b1 c7a13e86 39827692`、k2 `eb6192c8`，全部只算未审材料。quality／failed 为空。
- 本轮新增／关闭 finding **1／3**，总账 **636 项、636 唯一 ID：370 raw 开放、368 有效开放（raw P0 11／P1 270／P2 89；有效 P0 11／P1 268／P2 89）、3 STALE、263 关闭、2 并入**，Voxt **134 有效／80 关闭**。下一 ID 为 **ML-211、Omni-165、Voxt-215**。证据 `state/coord-1215-2320-review/`。

## Voxt 会话标题与答案卡手机布局 scoped 复审（2026-12-15 22:30）

- 固定报告提交 `8f6259568677`（Voxt-186 实现 `8a957515dcf2`）复审 Inside Voxt Ch.19 Steps 4／5／6 与相邻接缝：三步各 **12/12、23/24、0 内容洞、1 最终显示洞 scoped NO-GO**。Step 5 标题／session 身份闭合，**Voxt-186 关闭**；共享手机纵向阅读断裂新增 **Voxt-214（P2）**，只限 Steps 4–6，不扩其他步、后续提交或全章。Voxt-207 与 Voxt-213 保持独立。
- 固定 build **137 页**、transcript 双跑同 SHA `eec523290866dad9efb644bf858f6e5145842b9ec94744bc67da2648db5a0f47`，目标 readability／六步 deep／zh／Step 5 英中三宽 mobile 全过。Step 4／5／6 机制审计分别 **6 entries／36 states、6／30、6／36，failures=[]**，冻结相位负控抓到 4／5／6；36 个手机 cases 均为真实最终几何失败，英中 390 px 代表图已目检。
- 评分卡由 **`adbff36e`** 推到 origin，parent `0c5c973e`，只新增 `answer-cards-and-sessions.md`、18 行。已审 `8f625956 8a957515` 出队；review 只留各线最新未审 head：k1 `be9c9b0d`、d `0c5c973e`（含 `870dca85 10d98e1c`，Voxt-207）、k2 `7fcc5cbd`，均不继承 verdict。quality／failed 为空。
- 本轮新增／关闭 finding **1／1**，实时总账 **635 项、635 唯一 ID：372 raw 开放、370 有效开放（raw P0 11／P1 273／P2 88；有效 P0 11／P1 271／P2 88）、3 STALE、260 关闭、2 并入**，Voxt **135 有效／79 关闭**。下一 ID 为 **ML-211、Omni-164、Voxt-215**。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-2230-review/`。

## Voxt 模型删除与 ML 请求提交 scoped 复审（2026-12-15 21:40）

- 固定 d `e895a6f2a639`（含 queued ancestor `c071696b`）的 **Ch.11 Step 4 与 Step 3→4 接缝 scoped GO：12/12、24/24、0＋0 洞**；Voxt-185 保持在 `1ad393dc` 的已关闭状态，不重复累计。**Step 5 与 Step 4→5→6 接缝 scoped NO-GO：12/12、23/24、0 内容洞、1 最终显示洞**，新增 **Voxt-213（P2）** 跟踪 `.motion-focus` 红框在英文桌面和中文 390 px 末相穿过删除事件文字／卡片。
- 固定 k2 `fc972789aaa9` 的 **ML Ch.33 Steps 4／5／6／7 与相邻接缝各 scoped GO：12/12、24/24、0＋0 洞，ML-192 关闭**。同一 `r0` 的候选概率、逐格 decode、四个 KV 槽复用、`start = 0` 提交和单次 `stream_output([r0])` 身份连续；ML-191 保持在 `e786ef98` 的已关闭状态，不重复累计。均不扩其他步、后续提交或全章。
- 两组固定 build 均 **137 页**，transcript 双跑同 SHA，目标 readability／deep／zh／英中三宽 mobile 全过。d 审计 **36 states、24 failures**，其中 **18 server checks passed**，其余 **18 `no row matched`＋6 caption-mechanism mismatches** 均针对已被四事件计数与逐卡状态取代的旧展示，属于 stale harness，不计产品失败；k2 **64 entries、402 stage states、32 deep entries、failures=[]**。
- 两份评分卡由 **`6dca8264d16abdab782c79ffe2fb18644ddb294f`** 推到 origin，parent `8f625956`，只改 scorecard、**30 insertions／0 deletions**。已审 `c071696b e895a6f2 fc972789` 出队；review 保留 d `6150bd7a 67ce1dad 2bf8ccf0 ec80b1b6 5455fe0d 9abffc76 a7142b46` 与 `8f625956 8a957515`。`241e8fd4 e795de5a` 及其他后续只算未审材料，不继承本 verdict。quality／failed 为空。
- 本轮新增／关闭 finding **1／1**，实时总账 **634 项、634 唯一 ID：372 raw 开放、370 有效开放（raw P0 11／P1 274／P2 87；有效 P0 11／P1 272／P2 87）、3 STALE、259 关闭、2 并入**，Voxt **135 有效／78 关闭**。下一 ID 为 **ML-211、Omni-164、Voxt-214**。
- origin report **1381 raw／1381 exact unique／1381 rstrip unique**，SHA-256 `6dd9b2a10d30477da5f31d0172fa9d7e9fefb66bc7547402352a4858c77ce179`。12-15 journal 保留全部旧变体和 runner，并补回 `241e8fd4` 报告中的 Voxt-149 旧变体，最终 **1406／1406／1406、14 runner**，SHA-256 `ce47ba1aa151ff41bfbbce222a6969b1970946e5df8e1bfc54eacbded34a2982`；累计 **5854 raw／3185 exact unique／3121 rstrip unique／144 runner**。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-2140-review/fixed-review.md`、`reconcile-journal.json`、`round.md`、`final-verify.json`。

## Voxt 模型就绪、设置与评测显示 scoped 复审（2026-12-15 21:00）

- 固定 d `1ad393dc28d8`（审 `5c3809ae c8b03b69 1ad393dc`）的 **Ch.11 Step 4 与 Step 3→4→5 接缝 scoped GO：12/12、24/24、0＋0 洞，Voxt-185 关闭**。覆盖矩阵为 **5 shown／93 named only／48 omitted**，**145 distinct PRs／146 memberships**；首请求等待服务器 ready、再次使用复用及空闲停止均与公开实现一致。
- **Ch.16 Steps 3／6 与相邻接缝各 scoped NO-GO：12/12、23/24、0 内容洞、1 显示洞**，新增 **Voxt-212（P2）** 跟踪桌面焦点框穿字、英文手机文本出界和中文手机纵向阅读断裂。**setup-guide Step 2 与 Step 1→2 接缝仍 scoped NO-GO：12/12、23/24、0 内容洞、1 最终显示洞**；英文 430 px controls 底边仍为 **875.765625 > 844**，Voxt-211 保持开放，Voxt-188 不重开。Step 1 重播几何已修，但标签仍为 `replays／会重播`，未区分手动回放，Voxt-175 保持开放。
- 固定 build **137 页**，目标硬门和三章 transcript 双跑同 SHA 完成；覆盖检查两次均为 **5／93／48、145／146**。setup 审计 **152 entries、failures=[]**，最低 **10.760416666666666 CSS px**；Ch.11／Ch.16 着陆审计 **12 entries**、最低 **10.03071933962264 CSS px**，Step 3 的英文手机出界是真实产品几何失败，不是 harness 故障。
- 三份评分卡由 **`31d084ee3918cface97116d8bb1111142eb560f9`** 推到 origin，parent `fc972789aaa91b2de3a8bd8d26b75cfcfc90a254`，只改 scorecard、**45 insertions／0 deletions**。已审三项出队；后续 `c071696b e895a6f2 fc972789` 只算未审材料，不继承本 verdict。quality／failed 为空。
- 本轮新增／关闭 finding **1／1**，实时总账 **633 项、633 唯一 ID：372 raw 开放、370 有效开放（raw P0 11／P1 275／P2 86；有效 P0 11／P1 273／P2 86）、3 STALE、258 关闭、2 并入**，Voxt **134 有效／78 关闭**。下一 ID 为 **ML-211、Omni-164、Voxt-213**。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-2100-review/fixed-review.md`、`round.md`、`final-verify.json`。

## Voxt 设置导航与 ML 缓存块重算 scoped 复审（2026-12-15 20:20）

- 固定 d `2556134402f6` 的 **Voxt `setup-guide` Step 2 与 Step 1→2 接缝 scoped NO-GO：12/12、23/24、0 内容洞、1 最终显示洞**。实测 `Welcome→Permissions→Models→Permissions→Models`，Current／Back／Skip 均随操作变化，末相 `skipped=1`、`passed=none`，公开 `obGo` 与台上机制一致，**Voxt-188 关闭**。英文 430 px controls 底边 **875.765625 > 844**，新增 **Voxt-211（P2）**；Step 1 replay badge 继续归 Voxt-175，不扩全章。
- 固定 k2 `4341390a5bb6` 的 **ML Ch.33 Step 3 与 Step 2→3 接缝 scoped GO：12/12、24/24、0＋0 洞**。可见 transcript、缓存 prompt KV 重读和当前块新 Q/K/V 身份一致；**ML-191 保持在 `e786ef98` 的已关闭状态，不重复累计关闭**，ML-192 的 Step 3→4 跟进不受影响。
- 两组固定 build 均 **137 页**，transcript 双跑同 SHA，目标硬门全过。Voxt 协调审计 **59 entries、40 Step 2 states、16 seam states、3 reduced-motion states**，58 条原始失败分为 40 条过期探针和 18 条产品几何行；ML **21 entries、117 stage（含 3 reduced）＋8 deep states、96/96 visible checks、failures=[]**。
- 两份评分卡由 **`7fa5ac0bacc2daf22737033067d7de6874bfdd2f`** 推到 origin，parent `1ad393dc28d8aa3e0ed1b7c104268c51f268527d`，只改 scorecard、**27 insertions／0 deletions**。已审 `25561344` 与 `4341390a` 出队；review 只留两条 d 队列，后续 `5c3809ae c8b03b69 1ad393dc` 只算未审材料。quality／failed 为空。
- 本轮新增／关闭 finding **1／1**，实时总账 **632 项、632 唯一 ID：372 raw 开放、370 有效开放（raw P0 11／P1 276／P2 85；有效 P0 11／P1 274／P2 85）、3 STALE、257 关闭、2 并入**，Voxt **134 有效／77 关闭**。下一 ID 为 **ML-211、Omni-164、Voxt-212**。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-2020-review/fixed-review.md`、`round.md`、`final-verify.json`。

## Voxt 流式草稿／切分／合并与 ML 当前块重算 scoped 复审（2026-12-15 19:30）

- 固定 d `fb1aa0db0df0` 的 **Voxt `speech-recognition-routes` Steps 3／4／5 与 Step 2→3→4→5→6 接缝各 scoped GO：12/12、24/24、0 内容洞、0 最终显示洞**。同一草稿槽原位更新、9 秒上限与 8.5–8.8 秒停顿切点、两块按原顺序合并及 `+1 space` 均已闭合；中文手机恢复图→caption→controls 首屏阅读顺序。**Voxt-206 关闭，Voxt-04 的更大 draft／split／merge／Final 范围保持开放**，不扩其他步或全章。
- 固定 k2 `e786ef98da74` 的 **ML Ch.33 Step 3 与 Step 2→3→4 接缝 scoped GO：12/12、24/24、0 内容洞、0 最终显示洞**。两次前向均重读缓存 prompt KV，只为当前块生成新 Q/K/V；旧 prompt ID 不重新注入输入，`4 × (2 + 4) = 24` 当前块格子与身份均清楚。固定公开实现没有候选报告所称的 noise／context schedule 或 repeat-static／temporal 分支，不补写不存在的功能。**ML-191 关闭**，不扩 Steps 4–7 或全章。
- 两组固定 build 均 **137 页**，transcript 双跑同 SHA，目标 readability／deep／zh／英中三宽 mobile 全过。Voxt **12 个手机几何 cases＋40 个同对象／转场 cases 均 0 failures**，最低 **11 CSS px**，controls 最大底边 **820.72 < 844**；ML **19 entries、115 stage（含 3 reduced）＋8 deep states、96/96 visible checks、failures=[]**，最低 **11.2984375 CSS px**，controls 最大底边 **838.9375 < 844**。
- 两份评分卡由 **`e238f92dc6849368e45689d6e4d4420146c24e4f`** 推到 origin，parent `2556134402f6de0af2bad31d4d513ae671048003`，只改 scorecard、**27 insertions／0 deletions**。已审 `fb1aa0db` 与 `e786ef98` 出队；review 保留 d `ec80b1b6 5455fe0d 9abffc76 a7142b46` 与收尾前新到的 `2bf8ccf0 67ce1dad 6150bd7a 25561344`，以及 k2 `4341390a`，全部只算未审材料，不继承本轮 verdict。quality／failed 为空。
- 本轮新增／关闭 finding **0／2**，实时总账 **631 项、631 唯一 ID：372 raw 开放、370 有效开放（有效 P0 11／P1 275／P2 84；raw P1 277）、3 STALE、256 关闭、2 并入**，Voxt **134 有效／76 关闭**。下一 ID 为 **ML-211、Omni-164、Voxt-211**。
- origin report **1380／1380／1380**，SHA-256 `6991dde80b6775ad5ff53a664e7c3a6747362ceb40f288da2136f49fc6f274f7`。12-15 journal 从已验证 **1397 段**前缀只追加新的 Voxt-149 变体，最终 **1398／1398／1398、12 runner**，SHA-256 `794b0dd040bbc1251d5406a7abe7d24cea9f559cd84125efa4bc8521d55dc5cc`；累计 **5846 raw／3175 exact unique／3113 rstrip unique／142 runner**。ML-189 仅末尾空白不同，不重复追加；所有旧 Voxt-149 变体保留，规范化报告无缺段。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。完整证据 `state/coord-1215-1930-review/fixed-review.md`、`journal-final-reconcile.json`、`round.md`、`final-verify.json`。

## Voxt Start 规则与章末回收 scoped 复审（2026-12-15 18:50）

- 固定 d `7fdfa2072bf7` 的 **Voxt-184 Step 6 与相邻接缝 scoped NO-GO：11/12、22/24、2 内容洞、1 中间相显示洞；Step 7 与相邻接缝 scoped NO-GO：11/12、22/24、2 内容洞、0 显示洞**。Step 6 错把 `Try` 归为「要自己卡片」，中文 deep 又写反 `(!cardless || req.Try)`；Step 7 把 Start 事件与结果事件串成同一张晚到卡的检查链，并漏掉后台答案存活时的完整例外。Voxt-184 保持开放，不扩其他步或全章。
- 固定 build **137 页**，transcript 双跑同 SHA，目标 readability／deep／zh／英中三宽 mobile 全过。独立审计 **20 cases／80 stage states／6 个 case-level failures**；Step 6 手机中间相长条件文本横向裁切实图已目检，新增 **Voxt-210（P2）**。Step 7 与桌面 case 无 problems，controls 均未超过 844。
- 评分卡由 **`eb8c5f8c`** 推到 origin，只改一份 scorecard。已审 `2c56f674 7fdfa207` 出队；review 保留 d `fb1aa0db ec80b1b6 5455fe0d 9abffc76 a7142b46` 与 k2 `e786ef98`，其中 `a7142b46` 的 rev3 修复和 `e786ef98` 均只算未审材料。quality／failed 为空。
- 本轮新增／关闭 finding **1／0**，实时总账 **631 项、631 唯一 ID：374 raw 开放、372 有效开放（有效 P0 11／P1 277／P2 84；raw P1 279）、3 STALE、254 关闭、2 并入**，Voxt **135 有效／75 关闭**。下一 ID 为 **ML-211、Omni-164、Voxt-211**。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。完整证据 `state/coord-1215-1850-review/fixed-review.md`、`audit/audit.json`、`round.md`、`final-verify.json`。

## Omni 设置交棒与 Voxt Step 2 scoped 复审（2026-12-15 18:11）

- 固定 k1 `e73bd35dd686` 的 **Omni Ch.17 Step 5 与 Ch.18 Step 1 及两章接缝各 scoped NO-GO：12/12、23/24、0 内容洞、1 中间相显示洞**。instructions→next prompt、temperature／`max_new_tokens_per_unit`→next reply、server profile→next server run 的内容交棒成立，**Omni-145 关闭**；两个独立中间相显示问题新增 **Omni-162／163（均 P2）**，不扩其他步或全章。
- 固定 d `364ec45f6a46`（含 `721310df`）的 **Voxt Ch.13 Step 2 与 Step 1→2→3 接缝 scoped GO：12/12、24/24、0＋0 洞**。结合 `fbf924da` 已通过的 Steps 3／4，**Voxt-139 与 Voxt-208 关闭**，不扩 Steps 5–7 或全章。
- 两组固定 build 均 **137 页**，目标硬门及 transcript 双跑同 SHA 完成。Omni 独立审计 **58 states、0 hard failures**；Voxt containment 审计 **42 states、failures=[]**，中间相复跑 **2 states、0 failures**。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／服务器重启／模型／GPU／部署／辅助技术验证未运行。
- 三份评分卡由 **`1cf10e7958fe`** 推到 origin，只改 scorecard。已审 `e73bd35d`、`721310df 364ec45f` 出队；review 只留 d `fb1aa0db ec80b1b6 5455fe0d 9abffc76 2c56f674 7fdfa207`，后两项只算 Voxt-184 未审后续。quality／failed 为空。
- 本轮新增／关闭 finding **2／3**，实时总账 **630 项、630 唯一 ID：373 raw 开放、371 有效开放（有效 P0 11／P1 277／P2 83；raw P1 279）、3 STALE、254 关闭、2 并入**，Voxt **134 有效／75 关闭**。下一 ID 为 **ML-211、Omni-164、Voxt-210**。
- 完整发布、journal、队列与资源终验见 `state/coord-1215-1811-review/round.md`、`fixed-review.md`、`final-verify.json`。

## Omni／ML scoped GO 与 Voxt 手机首屏 finding（2026-12-15 17:11）

- 固定 k1 `5e5066b0432a` 的 **Omni-148 Ch.13 Step 10 与 Step 9→10→Ch.14 接缝 scoped GO：12/12、24/24、0＋0 洞，Omni-148 关闭**。固定 k2 `13c23472bfa1` 的 **ML-190 Ch.33 Step 2 与 Step 1→2→3 接缝 scoped GO：12/12、24/24、0＋0 洞，ML-190 关闭**。均不扩其他步或全章。
- 固定 d `81e588bdedd6`（含 scoped ancestor `097b152f`）的 **Voxt-184 Steps 2／4／5 与相邻接缝均 scoped NO-GO：各 12/12、23/24、0 内容洞、1 最终显示洞**。run 字段、取消的 RawText／Result 区分和 ID／state 子项通过；共享中文手机 controls 越出首屏新增 **Voxt-209（P2）**。Voxt-184 未覆盖的四行 Start 规则与章末回收继续开放。
- 三组固定 build 均 **137 页**，transcript 双跑同 SHA，目标硬门通过。Omni 审计 **18 entries、114 stage＋8 deep states、failures=[]**；ML **35 entries、155 stage＋8 deep states、120/120 visible checks、failures=[]**；Voxt 修正审计 **15 entries、30 states**，仅余六条真实手机 controls-bottom 失败，旧 `missing 两种情形` 是 harness 误报。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／Voxt／部署／辅助技术验证未运行。
- 三份评分卡由 **`d2eacf31`** 推到 origin，只改 scorecard。已审 `5e5066b0`、`13c23472`、`097b152f 81e588bd` 出队；k1 其余 queued、d 其余 queued 及新到 `721310df 364ec45f` 只算未审材料，不继承本 verdict。quality／failed 为空。
- 本轮新增／关闭 finding **1／2**，实时总账 **628 项、628 唯一 ID：374 raw 开放、372 有效开放（有效 P0 11／P1 279／P2 82；raw P1 281）、3 STALE、251 关闭、2 并入**，Voxt **136 有效／73 关闭**。下一 ID 为 **ML-211、Omni-162、Voxt-210**。
- 完整发布、journal、队列与资源终验见 `state/coord-1215-1711-review/round.md`、`fixed-review.md`、`final-verify.json`。

## 三项 scoped 复审与两个手机显示 finding（2026-12-15 16:00）

- 固定 k1 `8510a24c` 的 **Omni-147 Ch.20 Step 4 与 Step 2→3→4 接缝 scoped GO：12/12、24/24、0＋0 洞，Omni-147 关闭**。本章保持 `ready:false`，后续 Omni-148 不继承本 verdict。
- 固定 k2 `c39c299f` 的 **ML-188 Ch.33 Step 7 与相邻接缝 scoped GO（12/12、24/24、0＋0 洞），Step 2 与相邻接缝 scoped NO-GO（12/12、23/24、0 内容洞、1 最终显示洞）**。输入记录／当前 extend 输入与 `start=0` 机制缺口关闭，**ML-188 关闭**；中文 390 px 舞台→caption→控制纵向断裂新增 **ML-210（P2）**。后续 ML-189／190 不继承本 verdict。
- 固定 d `fbf924da` 的 **Voxt-139 Ch.13 Steps 3／4 与 Step 3→4 接缝 scoped GO（各 12/12、24/24、0＋0 洞），Step 2 与相邻接缝 scoped NO-GO（12/12、23/24、0 内容洞、1 最终显示洞）**。Step 4 例 B 的两请求／两等待已演清；Step 2 蓝色 PCM 块覆盖定稿字幕新增 **Voxt-208（P2）**，**Voxt-139 保持开放**。均不扩全章。
- 三份评分卡只改 scorecard 后推到 origin；已审 `8510a24c`、`c39c299f`、`fbf924da` 出队，其余 queued 提交和评分卡之后的新提交全部只算未审材料。quality／failed 为空。
- 本轮新增／关闭 finding **2／2**，实时总账 **627 项、627 唯一 ID：375 raw 开放、373 有效开放（有效 P0 11／P1 281／P2 81；raw P1 283）、3 STALE、249 关闭、2 并入**，Voxt **135 有效／73 关闭**。下一 ID 为 **ML-211、Omni-162、Voxt-209**。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。完整发布、journal、队列与资源终验见 `state/coord-1215-1600-review/round.md`、`final-verify.json`。

## Omni／ML scoped 复审与 Voxt follow-up（2026-12-15 14:52）

- 固定 k1 `2de30098` 的 **Omni-146 Ch.20 Step 3 与 Step 2→3→4 接缝 scoped NO-GO：12/12、23/24、0 内容洞、1 最终显示洞**。原 queued→drain 机制缺口关闭，**Omni-146 关闭**；中文 390 px phase 5 文本越出所属卡片 **6.208459811056855 CSS px**，新增 **Omni-161（P2）**，本章保持 `ready:false`。
- 固定 k2 `1610afa9` 的 **ML-189 Ch.33 Steps 1／5 与相邻接缝 scoped GO：12/12、24/24、0＋0 洞，ML-189 关闭**。固定 d `476bbd2e` 的 **Voxt-162 Step 4 与相邻接缝 scoped GO（同分）**；Voxt-162 维持 12:00 轮已关闭状态，不重复计关闭。均不扩全章。证据 `state/coord-1215-1452-review/fixed-review.md`。
- 三份评分卡由 **`8ddd6c89`** 推到 origin，只改 scorecard。已审 `2de30098`、`1610afa9`、`476bbd2e` 出队；其余 queued 提交及评分卡之后的新提交全部只算未审材料，不继承本 verdict。quality／failed 为空。
- 本轮新增／关闭 finding **1／2**，实时总账 **625 项、625 唯一 ID：375 raw 开放、373 有效开放（有效 P0 11／P1 283／P2 79；raw P1 285）、3 STALE、247 关闭、2 并入**，Voxt **134 有效／73 关闭**。14:20 总账未计入已于 12:00 由 `2a2854e3` 关闭的 Voxt-162，本轮只校正总账，不重复计关闭。下一 ID 为 **ML-210、Omni-162、Voxt-208**。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。完整发布、journal、队列与资源终验见 `state/coord-1215-1452-review/round.md`、`final-verify.json`。

## 四项固定复审与 ML-209 关闭（2026-12-15 14:20）

- 固定 k1 `75813951` 的 **Omni-144 Ch.16 Step 2 与 Step 1→2→3 接缝 scoped GO：12/12、24/24、0＋0 洞，Omni-144 关闭**；固定 k2 `cbedf273` 的 **ML-186 Ch.40 Step 5 与 Ch.14 Step 7 引用接缝 scoped GO：12/12、24/24、0＋0 洞，ML-186 关闭**。固定 d `f19be453` 的 **Voxt-164 Ch.28 Step 4 scoped NO-GO：12/12、23/24、0 内容洞、1 最终显示洞**，原流式／上传型内容矛盾关闭，手机纵向缺口新增 **Voxt-207（P1）**，本章保持 `ready:false`。均不扩全章。证据 `state/coord-1215-1310-review/fixed-review.md`。
- 固定 k2 `783cb930` 的 **ML-209 Ch.21 Step 6、Ch.22 Step 1 与两章相邻接缝 scoped GO：12/12、24/24、0＋0 洞，ML-209 关闭**。固定 build 137 页、目标门与 transcript 双跑同 SHA 通过；审计 **38 entries、110 stage＋6 reduced＋16 deep states、72/72 visible-state checks、failures=[]**。证据 `state/coord-1215-1420-review/fixed-review.md`、`ml209-audit/`。
- 五份评分卡由 **`4be1cba7`** 与 **`cc13704e0c7ccd548340ca8569a92b53e1941277`** 推到 origin，只改 scorecard；已审四个 head 出队。后续 k1 `331833ad d57394ef e8669703 e73bd35d 2de30098`、k2 `c39c299f b5ecb61a`、d `fb1aa0db ec80b1b6 5455fe0d 9abffc76 476bbd2e` 共 **12 个作者提交**全部只算未审材料并留 review；`2de30098` 是终验时新到的 Omni-146 后续，`476bbd2e` 是随后新到的 Voxt-162 后续，均不继承本轮 verdict。quality／failed 为空。
- 本轮新增／关闭 finding **3／4**，总账 **624 项、624 唯一 ID：377 raw 开放、375 有效开放（有效 P0 11／P1 286／P2 78；raw P1 288）、3 STALE、244 关闭、2 并入**，Voxt **135 有效／72 关闭**。Voxt-207 的 canonical priority 为 P1。终验时 `origin/tutorials=476bbd2e62287bce81a6735b1ff0a4888e752b1f`、upstream `35a3247cee52b89579c9c2e35c239faa316852a2`，divergence **7/2505**，`diff --check` 与第 1 本受保护路径零 diff 通过。
- origin report **1375 raw／1375 exact unique／1375 rstrip unique**，SHA-256 `dbabd72aae4923bd4c8160d6115f21f297d58d692d6881c4137f8d9ef6f38dd7`；12-15 journal 保留全部规范化唯一段和真实 runner，去除重复追加并同步 `476bbd2e` 的报告段后为 **1383／1383／1383、8 runner**，SHA-256 `36b091d79e86e64162bf409fb5aac3e9133e00a521ad815d663c07667d8e1bd3`；累计 **5831 raw／3160 exact unique／3098 rstrip unique／138 runner**，规范化报告无缺段，当前 journal 仅八个 runner 段不在 origin report。
- 主 checkout 保留 **53／1696 dirty**、落后 **1703** 未 pull。本轮 5001～5004／5010 preview、六棵固定树与 scratch 已清，活跃写线、后续协调证据和 `hmz-fence-*` Chrome 未动。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。机器复核 **68/68 通过、`failed=[]`**，见 `state/coord-1215-1420-review/final-verify.json`。

## Voxt-159 机制闭合与 NOTICE 独立碰撞（2026-12-14 23:20）

- 固定 d `d6649af4` 的 **floating-pill Step 1 与 Step 1→2 接缝 scoped NO-GO：12/12、23/24、0 内容洞、1 最终显示洞**。第二小窗机制通过，**Voxt-159 关闭**；英文桌面 NOTICE 相 `!` 与 `check the shortcut` 交叠 **8.28 × 16 CSS px**，另记 **Voxt-194（P2）**，不以机制通过覆盖显示缺口。只提交本章评分卡，协调提交 `199d17f8`；不扩全章。
- 固定 build **137 页**，transcript 双跑同 SHA `72800e2a51b80b184c1d461f8083980efd35a64223325b5b25da5a1e3d05fec6`，目标 readability／deep／zh／英中三宽 mobile 通过。协调探针 **56 rows、1 failure**，唯一失败即上述 NOTICE 碰撞；第二窗口语义、reduced、deep 来源和前后接缝通过。证据 `state/coord-1214-2320-review/fixed-review.md`。
- 已审 d `d6649af4` 出队；后续 **d `994c8503`（含 `417ddcf7`）只算 Voxt-160 rev2 未审材料、k2 `59513c44` 只算 ML-182 未审材料、k1 `112e83af` 只算 Omni-138 未审材料**，均留 review，不继承本 verdict。quality 留 `ml-sys-1214-2340` 一份待复核，不采用其候选或分数；failed 为空。
- 本轮新增／关闭 finding **1／1**，总账 **599 项、599 唯一 ID：359 raw 开放、357 有效开放（有效 P0 11／P1 270／P2 76；raw P1 272）、3 STALE、237 关闭**，Voxt **124 有效／70 关闭**。最终 `origin/tutorials=994c8503`、upstream `35a3247c`，upstream-only/origin-only **7/2447**，第 1 本受保护路径零 diff。
- origin report **1361／1361**，SHA-256 `d18f7284213c14617ae1fa8c10cf87fa82ff82b72f9ddd192e0c21cf3c4e4823`；12-14 journal **1461 raw／1461 exact unique／1415 rstrip unique、47 runner**，SHA-256 `e423f1b8b3e937c22920b88fad34d1df0cb5fc1ea70db0f7df83e2119704bed0`。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。

## Omni／ML scoped GO 与 Voxt follow-up 验证（2026-12-14 22:20）

- 固定 k1 `040e50bf` 的 **Omni-137 Ch.13 Step 8 与 Step 7→8→9 接缝 scoped GO：12/12、24/24、0＋0 洞，Omni-137 关闭**；固定 k2 `7d8bbce6` 的 **ML-181 Ch.30 Steps 7／8 与接缝各 scoped GO：12/12、24/24、0＋0 洞，ML-181 保持关闭**。只提交 Omni Ch.13 与 ML Ch.30 两份评分卡，协调提交 `2b9cf9c6`；不扩全章。
- d `d45e8416` 已在包含该提交的固定树单独复核：compose-and-cleanup Steps 5／9 均为 scoped verification GO，12/12、24/24、0 内容洞、0 个可见终相叠字。Step 9 英中 0–13 相与 reduced direct／previous 均 0 overlaps；Step 5 仅余 phase 6 的 **1.55 CSS px bounding-box 交叉**，英中实图无可见字形碰撞，记为几何 artifact。**Voxt-156／157／193 按本轮边界保持开放且原行不变，不提交 Voxt 评分卡。** d45 已审出队；新到 `d6649af4` 只算 **Voxt-159 未审材料**，留 review。
- 本轮新增／关闭 finding **0／1**，总账 **598 项、598 唯一 ID：359 raw 开放、357 有效开放（有效 P0 11／P1 271／P2 75；raw P1 273）、3 STALE、236 关闭**，Voxt **124 有效／69 关闭**。quality／failed 为空。最终 `origin/tutorials=d6649af4`、upstream `35a3247c`，upstream-only/origin-only **7/2442**，第 1 本受保护路径零 diff。
- origin report **1359／1359**，SHA-256 `f78e37e965f9143c5bf000c4ade27ce2c1f332367eacb718b0b0a63c7815b4c7`；12-14 journal 规范为 **1459 raw／1459 exact unique／1413 rstrip unique、47 runner**，SHA-256 `8ad53fe4c8db68684f8a9ac1b64ecc26654b7ba40479bd9e3c253d881022483e`，报告规范化无缺段。d 的 23:03 `rc=1` 已核为推送后的 reviewer `OutputSchemaError`，不转成协调 verdict；managed run 已于 23:08 自动接续。独立 reviewer 因子代理 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1214-2220-review/`。

## Scoped GO、Omni intake 与 Voxt 中相纠正收尾（2026-12-14 21:10）

- 固定 k1 `e0ca06d17f2cd3c8d4525cf845d9ce9b9b421fb0` 复审：Omni Ch.13 Steps 4／5／7／9、ML Ch.30 Step 8 及 Steps 2／5 分母解释均为 **12/12、24/24、0＋0 洞 scoped GO**，关闭 **Omni-131／132／133／134、ML-178／198**；Omni-148 仅余 Step 10，Omni-149 保持开放。`f0a304fa` 取代过早的 Voxt GO：**Step 5 为 12/12、23/24、0 内容洞、1 动画中相显示洞、终相 0，scoped NO-GO，Voxt-156 保持开放**。`51ed0016` 发布正确位置的评分卡，`f0a304fa` 发布 Voxt 纠正，不改此前全章结论范围。
- `omni-1214-1604` 的 **38 个候选**已独立复核：新增 **Omni-151～159（9 个 P1）**，覆盖 11 个候选；补入 Omni-58／138／139／140 共 17 个候选；候选 27 驳回，候选 **23／24／25／29／33／35／36／37／38** 共 9 个留原报告，**不创建 Omni-160**。原始冷读、PNG、DOM／OCR 与动画 artifact 不可复核，独立 source-check 子代理因 API key 未授权未运行，因此不继承报告 severity、读者分数、视觉结论、动画 census 或 EVAL 提议。
- review 只留未审材料：k1 `33efcdfc 3f9eac40 a3b0eca3`（Omni-135／136），k2 `5b606b3e d94a90b7 e55cc3a1`（ML-179／180／181），d `6a711ebc 8f3b6e40 7172d607 0ef306a6 d02d1b3e`（Voxt-157／158，含 rev3）；quality 与 failed 为空。相对本轮前 588 项，新增／关闭 finding **9／6**，总账 **597 项、597 唯一 ID：365 开放（P0 11／P1 280／P2 74；有效 363）、3 STALE、229 关闭**，Voxt **124 有效／68 关闭**。
- 最终 `origin/tutorials=e55cc3a1`、upstream `35a3247c`，upstream-only/origin-only **7/2436**，第 1 本受保护路径零 diff。origin report **1357／1357**，SHA-256 `4ae8bed700707cde7f9d638369b46a45d448d9940c740d97f7532c375690c957`；12-14 journal **1455／1455、45 runner**，SHA-256 `dca577c29dd65205dcfb4a4d88e7329df0e2bde95bb6208937d07c79a6dac9c8`，rstrip 规范化 **1409**（46 个仅末尾换行变体），累计 **4438 raw／3131 exact unique／3069 rstrip unique／128 runner**，报告规范化无缺段。
- 收尾快照中 k2 写线活跃，保留 **5 dirty**、无未推提交；d 当前无写线进程，保留 **5 dirty**、无未推提交和其 dev server，等 managed run 自动接续，不手动起第二线。k1 已由 managed run 在 `ls-k1-1214-211118` 自动接续且活跃；旧 `ls-k1-1214-174112` 保留 **1 dirty**、无未推提交。quality 无活跃进程，未入队输出不采用。主 checkout 最终回到 **53／1696 dirty**、落后 **1634** 未 pull；下一轮在主 checkout 的临时锁已消失，home 的下一轮锁 `2026-12-15T05:13:55Z` 保留。协调 preview、临时树与自有 PPID-1 Chrome 已清。真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1214-1847-review/`。

## Omni Ch.13 Step 4 固定复审（2026-12-14 15:05）

- 固定 `e072842c`：**Omni-131 Ch.13 Step 4 与 Step 3→4→5 接缝 scoped NO-GO，11/12、22/24、2 内容洞、0 最终显示洞**。统一分母、逐段内容账和 94%／6% 边界已闭合；finding 不关闭，只收窄到「本例 unset 与显式分支未在首次读图分清」「H200／TP2 到整卡 H100 未明说新 TP1 同卡示例」。不扩全章，不新增重复 finding；Omni-149 的共享 `loops` 仍单列。
- 独立冷读确认算术和终相显示，协调结合 deep 逐项裁决，只采纳上述两洞；未观察项不当失败。固定 build **137 页**、transcript 双跑同 SHA `838b629a…e39d2c`、目标 readability／deep／zh／英中三宽 mobile 全过；机制审计 **18 entries、50 stage＋2 reduced states、8 drawer states、failures=[]**。评分卡 `37d7dc38` 已推，证据 `state/coord-1214-1441-review/fixed-review.md`。
- 已审 k1 `e072842c` 出队。verdict 后归并 **6 个作者提交、3 份新作者 section，并同步既有 section**：k1 `dbef7126／1bca4f39` 只算 **Omni-132／133 未审材料**，d `54bbf0c7／5222e28c／a8c7ef60` 只算 **Voxt-156 未审材料与后续返工**，k2 `8822276b` 只算 **ML-178 未审材料**，findings 均开放。review 留三线最新未审 head；quality 留 `voxt-1214-1412` 一份，32 个候选、P0、读者分数和呈现结论均不直接采用，本轮新增／关闭 finding **0／0**。
- 总账保持 **579 项、579 唯一 ID：353 开放（P0 11／P1 268／P2 74；有效 351）、3 STALE、223 关闭**，Voxt **115 有效／68 关闭**。14:57 k1 无作者输出的启动失败与 regress 通用 `Error: Uncaught／exit 1` 已分诊，不记教程失败；failed 清空，原始 runner 记录保留。真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。

## ML Systems Ch.30 Steps 1／7／8 与 Inside Voxt Ch.25 Step 4 固定复审（2026-12-14 14:30）

- 固定 `b5fb932a470cc85eab8601201c4f47dffd58690d`：**ML Step 1 与 Step 1→2 接缝、Step 7 与 Step 6→7→8 接缝各 scoped GO，12/12、24/24、0＋0 洞；Step 8 与 Step 7→8 接缝 scoped NO-GO，12/12、23/24、0 内容洞、1 最终显示洞。ML-177 关闭，新增 ML-198（P1）。Voxt Step 4 维持 scoped NO-GO，12/12、23/24、0＋1 洞；Voxt-155／183 开放，`ready:false` 不变。** 评分卡 `7ef635b7` 已推；证据 `state/coord-1214-1341-review/fixed-review.md`。
- 固定 build **137 页**，ML 八步 readability、deep-check、英中三宽通用 mobile 通过；transcript 双跑同 SHA-256 `79d9a8938a059ec4fb971db3fba59eaeb15bffbb8fbc1d008ea79bb1c89e4680`。ML 探针 **30 entries、108 stage＋6 reduced states、72/72 机制检查**；189 条失败分为 **160 条过期 exact-string 断言**与 **29 条 Step 8 手机几何失败**。Voxt 后续 **6 combinations、0 mechanism failures**，但原红框穿字仍在。
- 已审 k2 `b5fb932a 2d793539`、d `5e5702f0 a1704aff` 出队；k1 `e072842c` 只算 **Omni-131 Ch.13 Step 4 未审材料**并留审。verdict 时 quality／failed 为空；收尾新到 `state/quality/voxt-1214-1412.md`，留 quality 队列待下一轮复核，不采用其候选、分数或严重度；failed 仍为空。d 的三次连续失败与 quality 13:54:53 失败是协调器误写 `.gitignore` 的基础设施失败，不记教程失败。
- 本轮新增／关闭 finding **1／1**，总账 **579 项、579 唯一 ID：353 开放（P0 11／P1 268／P2 74；有效 351）、3 STALE、223 关闭**，Voxt **115 有效／68 关闭**。独立冷读因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。

## Omni Ch.13 Steps 7／9／10、ML Systems Ch.14 Steps 4／5、Ch.38 Step 5 与 Inside Voxt Ch.25 Step 4 固定复审（2026-12-14 13:35）

- 固定集成复审 `5d333c4551b6b7d5be4c2d15aeb30bcead36040e`：**Omni Step 7 scoped GO，12/12、24/24、0＋0 洞；Steps 9／10 scoped NO-GO，各 12/12、23/24、0 内容洞、1 最终显示洞，Omni-148／149 开放。ML Ch.14 Steps 4／5 各 scoped GO，12/12、24/24、0＋0 洞，ML-175 关闭；ML Ch.38 Step 5 的 ML-176 回归 scoped GO，12/12、24/24、0＋0 洞，ML-176 关闭。Voxt Step 4 scoped NO-GO，12/12、23/24、0 内容洞、1 最终显示洞；Voxt-155 的隐私边界子项通过并关闭，新增 Voxt-183（P2），本章 `ready:false`。** 证据 `state/coord-1214-1231-quality/fixed-review.md`。
- 固定 build **137 页**。Omni 审计 **150 states**：Step 7 **26 states、0 failures**，Step 9 **66 states、8 个手机末相缺 `HTTP200`**，Step 10 **58 states、48 个手机末相证据缺失**。ML-175 **28 entries、56 states、failures=[]**；ML-176 **12 entries、38 stage＋2 reduced states、24/24 机制检查、failures=[]**。Voxt 实图确认红框穿过 ZIP 字段与 SHA-256 文本。Omni 与 ML Ch.14 transcript 各双跑同 SHA；ML Ch.38 与 Voxt Ch.25 再生成仍报 `opened step 1, the counter says null`，不伪记双跑通过。
- 已完成的独立冷读：ML Ch.14 Steps 4／5 与 Step 3→4→5→6 接缝 **GO、12/12、24/24、0＋0 洞**；Omni Step 7 **GO、12/12、24/24、0＋0 洞**，Step 9 冷读 GO，Step 10 的 1 个内容洞指控经固定 transcript、DOM 与公开实现回查后不采纳，手机显示洞仍保留。其他冷读尝试仍有 `Invalid or unauthorized API key`；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。
- Voxt Step 4 的晚到冷读经协调裁决：手机省略 `timings`／服务地址、把 API keys 缩为 `keys`／`钥匙`，不构成新增内容洞；原红框穿字仍成立，整步维持 **12/12、23/24、0＋1 洞 NO-GO**，Voxt-183 开放。一次追加抽取探针在浏览器启动前因 ESM 顶层 `return` 语法失败，旧输出未作为稳定态新证据。
- verdict 后归并 **5 个作者提交、3 份新作者 section，并同步 d 的既有 section**：k1 `e072842c` 只算 **Omni-131 Ch.13 Step 4 未审材料**，k2 `2d793539／b5fb932a` 只算 **ML-177 未审材料**，d `a1704aff／5e5702f0` 只算 **Voxt-155 未审后续**，均不继承固定 verdict。review 队列留 k1 `e072842c`、k2 `b5fb932a 2d793539`、d `5e5702f0 a1704aff`，quality／failed 为空。k1 `81374683／df375799／1bb66a1e／eb5dea9b`、k2 `11068b49／8e5a845f` 选定 head 已审出队；协调器误调用产生的基础设施失败只保留证据，不记教程失败。
- 本轮新增 **Voxt-183**，整项关闭 **ML-175／176**，另只关闭 **Voxt-155 的隐私边界内容子项**；Voxt-155 因 Step 4 显示洞和未审后续保持开放，Ch.25 保持 `ready:false`。总账按实际行复算为 **578 项、578 唯一 ID：353 开放（P0 11／P1 268／P2 74；有效 351）、3 STALE、222 关闭**，Voxt **115 有效／68 关闭**。
- 最终 `origin/tutorials=e072842c`、upstream `35a3247c`，upstream-only/origin-only **7/2409**，范围 `diff --check` 与第 1 本零 diff 通过。origin report **1345 raw／1345 unique**，SHA-256 `b137e67cf3832d24d30f44ea89462b548795fe5382144ad3522fdc5ce9fbb7d5`；12-14 journal **1388 raw／1388 unique、40 runner**，SHA-256 `ddb082a8dc945de2b6d364b40165a9e2f924b6e71e9b087c500766f5abae6b33`，跨日实算累计 **4371 raw／3095 unique／120 runner**。
- 写线重复追加后，journal 按已验证的 1385 段前缀和三个新唯一段恢复，去掉 2689 个重复段及坏字节，保留 k1 新作者段和 d／quality 各一条真实运行记录。全部 18 份日记与当日规范化全文比较均无报告段缺失；14 个字节级缺失变体仅为段尾换行差异，未重复补段。k1／k2 自动接续线活跃，d 等自动接续，quality 活跃；所有现场保留，quality 的 1 个未入队本地提交不采用。主 checkout 默认口径 **53 dirty**（展开全部未跟踪文件为 1696 条）、落后 **1607** 未 pull。最新回归只有通用 `Error: Uncaught`／`exit 1`；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1214-1231-quality/`。

## Omni Ch.13 Step 8、ML Systems Ch.2 Step 6 与 Inside Voxt Ch.15 Steps 5–8 固定复审（2026-12-14 12:40）

- 固定 `880e5820a7c520e1e042bede375e457da2f6ade7`：**Omni Step 8 与 Step 7→8→9 接缝 scoped GO，12/12、24/24、0＋0 洞，Omni-148 的 Step 8 子项通过但 finding 开放；ML Step 6 与 Step 5→6 接缝 scoped GO，12/12、24/24、0＋0 洞，ML-174 关闭；Voxt Step 6 scoped GO，12/12、24/24、0＋0 洞，Voxt-154／178 关闭；Steps 5／7／8 scoped NO-GO，易读均 12/12、原十二项均 23/24、内容洞均 0、显示洞各 1。** 新增 Voxt-181／182（均 P2）；Step 8 的 Voxt-179 只剩英文桌面 **9.781519396551724 CSS px** 小字，Step 9 的 Voxt-180 与此前 NO-GO 不变。评分卡 `5d333c45` 已推；证据 `state/coord-1214-1121-review/fixed-review.md`。
- 固定 build **137 页**，pre／post-repin dist 均 **366 files** 且 SHA-256 相同。Omni Step 8 **26 rows、0 个 scoped 失败行**；ML **62 stage＋8 deep＋2 reduced states、48/48 机制检查、failures=[]**；Voxt Step 6 **10 rows、0 个 scoped 失败行**，Steps 5／7 的中文手机 controls 超出 844，Step 8 只剩桌面小字。Omni 与 Voxt transcript 双跑同 SHA；ML 固定 transcript 与集成分支逐字相同，但协调另起 dev server 的两次再生成均报 `animation did not reach the requested step's final phase`，不伪记为协调双跑通过。独立冷读因 API key 未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。
- verdict 后归并 **8 个作者提交**为未审材料：k1 `df375799／1bb66a1e／81374683` 只算 **Omni-148 Steps 9／10**，k2 `8e5a845f／11068b49` 与 d `5645f91f／a221b070／a1704aff` 分别只算 **ML-175／176、Voxt-155**；既有 k1 `eb5dea9b` 仍只算 **Omni-148 Step 7** 未审材料，均不继承固定 verdict。d 的 12:45 段只替换 12:30 段，不重复追加；Voxt-155 保持开放，本章 `ready:false`。review 队列只留这三行，quality 报告已复核入库，quality／failed 清空。
- 固定复审新增／关闭 finding **2／3**；连同随后已入库的 ML-188～197，按当前表复算总账 **577 项、577 唯一 ID：354 开放（P0 11／P1 270／P2 73；有效 352）、3 STALE、220 关闭**，Voxt **114 有效／68 关闭**。最终 `origin/tutorials=a1704aff`、upstream `35a3247c`，upstream-only/origin-only **7/2404**；评分卡提交范围 `diff --check` 与第 1 本受保护路径零 diff 通过。
- origin report **1342 raw／1342 unique**，SHA-256 `e4629b986a2540b3a5b174be7f1db346082d3f901c678917f2d979785810068e`；12-14 journal **1383 raw／1383 unique、38 runner**，SHA-256 `df554e00ad25e20891f9d9a7c7d606a93b60ae8b33b66489c1bf421164c16244`，跨日实算累计 **4366 raw／3090 unique／118 runner**；全部 18 份日志逐字覆盖 1342 个报告段，12-08～12-14 子集的 14 个字节差异仅为末尾空行，规范化后也无缺段，不重复追加。主 checkout 保持 dirty 且不 pull；最终瞬时状态见 `state/coord-1214-1121-review/final-verify.json`。

## Learning ML Systems quality 入库与后续作者材料归并（2026-12-14 12:45）

- `ml-sys-1214-1202` 的实际 **40 个候选**已按报告基线 `6188f03c`、复核教程 `81374683` 与公开实现 `d2b77c96` 逐项复核，入库 **ML-188～197（10 个 P1）**，覆盖 **19 个候选**；候选 **30** 只补入开放的 **ML-163**，其余 **20 项**留原报告而非驳回。原始冷读、PNG、DOM／OCR 与动画 artifact 不可复核，不继承报告 P0、读者分数、共识、呈现结论、动画 census 或 EVAL 提议；独立只读复核因 API key 未授权未运行。逐项映射与人读摘要见 `state/coord-1214-1011-review/source-verification.json`、`quality-intake.md`。
- **ML-188～192（候选 1–10，Ch.33）**：纠正 cached-prefix 当前 extend 输入与 `start=0`；保留并解释 `p1,p3,p0,p2` 构造顺序；使用真实 `block_diffusion` 模块而非不存在的 `dllm/block_diffusion.py`；补齐 schedule、noise／context、repeat-static／temporal 和 extend→decode→commit 的同一请求状态。ML-116 已由共享 `DIFFUSION_UNMASK_ORDER=[1,3,0,2]` 修复，ML-161 不与候选 1 重复。
- **ML-193～197（候选 11／12／14／16／18／24／27／28／29）**：补 Ch.33 章首地图与顺序、Ch.11 ratio `0.999975` 起点、Ch.34 构造预算 `384,000 × 75% − 24,000 = 264,000` 的非测量属性、Ch.5 理想并行非 server 实测、Ch.42 grammar cache 与 token 选择边界、Ch.43 ready-aware 导航／部署边界，以及 Ch.41／44 stale、传输完成和 ready 的不同状态。
- verdict 后归并 **7 个作者提交**为未审材料：k1 `df375799／1bb66a1e／81374683` 只算 **Omni-148 Steps 9／10**，k2 `8e5a845f／11068b49` 与 d `5645f91f／a221b070` 分别只算 **ML-175／176、Voxt-155**；既有 k1 `eb5dea9b` 仍只算 **Omni-148 Step 7** 未审材料，均不继承固定 verdict。`5d333c45` 仅为三份评分卡，不计作者提交。review 队列只留 k1 `81374683 df375799 1bb66a1e eb5dea9b`、d `a221b070 5645f91f`、k2 `11068b49 8e5a845f`；quality／failed 清空。
- 连同固定复审与本轮入库，按当前表复算总账 **577 项、577 唯一 ID：354 开放（P0 11／P1 270／P2 73；有效 352）、3 STALE、220 关闭**，Voxt **114 有效／68 关闭**。第 1 本受保护路径零 diff；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。

## Omni Ch.13 Step 6、ML Systems Ch.28 Step 5 与 Inside Voxt Ch.15 Steps 6／8／9 固定复审（2026-12-14 12:05）

- 固定 `936748a416fdf829705afbbbbb707ba22889fc83`：**Omni Step 6 scoped GO，12/12、24/24、0＋0 洞，Omni-148 的 Step 6 子项通过但 finding 开放，Omni-149 开放；ML Step 5 scoped GO，12/12、24/24、0＋0 洞，ML-187 关闭，ML-172 开放；Voxt Steps 6／8／9 scoped NO-GO，易读均 12/12，原十二项 23／22／23，内容洞均 0，显示洞 1／2／2。** Voxt-154 存储映射子项通过但 finding 开放，新增 Voxt-178／179／180（均 P2）。评分卡 `398b2074` 已推；证据 `state/coord-1214-1011-review/fixed-review.md`。
- 固定 build **137 页**、目标门与三章 transcript 双跑同 SHA 通过。Omni **68 stage states、failures=[]**；ML **95 stage＋16 deep＋1 hold＋4 reduced states、failures=[]**，42/42 机制与 24/24 held-reveal 通过；Voxt 修正 stale-harness 后 **30 rows、26 个失败行**，归属手机纵向预算、英文桌面小字与 fallback 裁切。独立冷读因 API key 未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。
- verdict 后归并 **8 个作者提交**为未审材料：k1 `eb5dea9b／9d625e97／1bb66a1e`、k2 `53d3a7d1／8e5a845f／11068b49`、d `6188f03c／880e5820`。review 四行保留未审 head，d 行以 `880e5820` 包含祖先 `6188f03c`；quality／failed 为空。13 条 runner 失败已分诊，不记教程 finding。
- 本轮新增／关闭 finding **3／1**，按表复算总账 **565 项、565 唯一 ID：345 开放（P0 11／P1 262／P2 72；有效 343）、3 STALE、217 关闭**，Voxt **114 有效／66 关闭**。最终 `origin/tutorials=398b2074`、upstream `35a3247c`，upstream-only/origin-only **7/2398**；评分卡只改三份 scorecard，范围 `diff --check` 与第 1 本受保护路径零 diff 通过。
- origin report **1340 raw／1340 unique**，SHA-256 `bdaafcbc98afc5e5b0ff46dfbe4a11dcb5305b7f92aa06b44c3b12d964c429d9`；12-14 journal 从 **20114 raw／1381 unique** 规范为 **1381 raw／1381 unique、38 runner**，SHA-256 `dfbe0d5532826ac0db8d0c2cfdeb57496a700e7938d659f07d78391f9c5314d2`，跨日实算累计 **4364 raw／3088 unique／118 runner**，report sections 无缺失。主 checkout **1696 dirty**、落后 **1596** 未 pull、不动；最终瞬时状态见 `state/coord-1214-1011-review/final-verify.json`。

## Omni Ch.13 Steps 3／5 与 ML Systems Ch.28 Step 6 固定复审及后续归并（2026-12-14 09:50）

- 固定 `3068f02d213fcfbe1c151ed02155d16ed5609d24` 复审：**Omni Ch.13 Step 3 与 Step 2→3→4 接缝 scoped NO-GO，易读 11/12、原十二项 23/24、0 内容洞、1 最终显示洞，Omni-130 关闭；Omni Ch.13 Step 5 与 Step 4→5→6 接缝 scoped NO-GO，易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞，Omni-148 的 Step 5 子项通过但 finding 保持开放，Omni-149 保持开放；ML Systems Ch.28 Step 6 与 Step 5→6 接缝 scoped GO，易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞，ML-173 关闭。** 新增 **Omni-150（P2）** 记录 Step 3 的 `10.0475 s`／`1.439 s` 数字标签碰撞。均不扩其他步或全章 verdict；评分卡 `ac7205cd` 已推 `origin/tutorials`，证据 `state/coord-1214-0921-review/fixed-review.md`。
- 固定 build **137 页**；Omni 十步 transcript 两次 SHA-256 均为 `f139403c56508394c5a4fd601282bdc9060c28752be77ed423b73192dc4a917f`，ML 六步 transcript 两次均为 `320a4b2a3286c5e737692d1ec4ec0a895e35472b5b1869298da422ab0b39d38b`；目标 readability／deep／zh／英中三宽 mobile 全过。Omni Step 3 探针 **100 rows**，唯一新洞为数字标签碰撞；Step 5 **32 stage states、failures=[]**，Step 6 接缝 **20 stage states、20 个纵向预算失败行**归属既有 Omni-148；ML **14 entries、39 stage＋8 deep＋1 hold＋2 reduced states、failures=[]**。独立截图冷读已存，真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。
- verdict 后归并 k1 `c94f485c`、k2 `4d6bc10c`、d `683647b1／936748a4` 的 **4 个作者提交、2 份新作者 section、1 份既有 section 更新**，分别只算 **Omni-148 Step 6、ML-187、Voxt-154 未审修复材料**，findings 均开放，不继承固定 verdict。`936748a4` 更新既有 report section，未增加 section 数。已审 k1 `3068f02d 28a908c8` 与 k2 `7a610bec` 出队，review 改为 k1 `c94f485c`、k2 `4d6bc10c`、d `936748a4 683647b1`；quality／failed 为空。09:45 quality `rc=1` 是空 runner 记录，管理进程仍活跃且未满 7200 秒，不采用未入队输出。
- 本轮新增／关闭 finding **1／2**，按表复算总账 **562 项、562 唯一 ID：343 开放（P0 11／P1 263／P2 69；有效 341）、3 STALE、216 关闭**，Voxt **111 有效／66 关闭**。最终 `origin/tutorials=936748a4`、upstream `35a3247c`，upstream-only/origin-only **7/2389**；评分卡增量只改 Omni 13 与 ML 28 两份 scorecard，范围 `diff --check` 与第 1 本受保护路径零 diff 通过。
- origin report **1334 raw／1334 unique**，SHA-256 `b82179eefcd950168ecacfc4014253d5e470ca7f98210b5a14606256380d9f63`；12-14 journal 从 **2690 raw** 去重为 **1361 raw／1361 unique、24 runner**，SHA-256 `f00bddd4a529b7aa7a1f07502e783a1507c149cb0d5b04932047b113bb9db43f`，累计 **4344 raw／3040 unique／104 runner**，report sections 无缺失。k2 超龄旧 run 已归档停止，旧树 5 条 dirty 保留；新 run `33441-1` 已于 09:54 自动接续且活跃，当前树干净。k1／d／quality 活跃且未满各自阈值，活跃写线及 dirty 全保留。主 checkout **1696 dirty**、落后 **1587** 未 pull、不动；最终瞬时状态见 `state/coord-1214-0921-review/final-verify.json`。

## Voxt Ch.15 Step 3 与 ML Systems Ch.28 Step 5 固定复审及后续归并（2026-12-14 09:10）

- 固定 `a12dafcd36b12691c87f7740325867757253c849` 复审：**Voxt Ch.15 Step 3 与 Step 2→3→4 接缝 scoped NO-GO，易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞，Voxt-153 关闭；ML Systems Ch.28 Step 5 与 Step 4→5→6 接缝 scoped NO-GO，易读 11/12、原十二项 23/24、1 内容洞、0 最终显示洞，ML-172 保持开放。** 新增 **Voxt-177（P2）** 记录英中手机共享 `loops／循环` 标签碰撞；新增 **ML-187（P1）** 记录请求卡错误替代 raise 并显示 `kill_parent_process()`，清理应只属于 outer runner。均不扩为其他步或全章 verdict。评分卡 `28ba6b30` 已推 `origin/tutorials`；证据 `state/coord-1214-0821-review/fixed-review.md`。
- 固定 build **137 页**；Voxt 9-step、ML 6-step transcript 各两次同 SHA，目标 readability／deep／zh／英中三宽 mobile 全过。Voxt 探针 **14 rows、6 个失败行**，同属一个手机标签碰撞；ML 审计 **14 entries、56 stage＋8 deep＋2 reduced states、42/42 transitions、`failures=[]`**，零几何失败不抵消 actor 内容错误。transcript-only 冷读不作为图像证据；真实儿童冷读和真实 Voxt／模型／GPU／部署／辅助技术验证未运行。
- verdict 后归并 k1 `28a908c8／3068f02d`、k2 `7a610bec` 的 **3 个作者提交、2 份作者 section**，分别只算 **Omni-130、Omni-148 Step 5、ML-173 未审后续材料**，findings 均开放，不继承固定 verdict。`3068f02d` 没有作者 report section，仍按提交留审。已审 d 三行与 k2 `0bd5e1ce` 出队；k1 `3068f02d 28a908c8` 和 k2 `7a610bec` 留后续审。d 的 08:18 `rc=1` 是 reviewer NO-GO，08:30／08:52 是启动 provider 基础设施失败，k2 的 08:54 `rc=1` 已按 epic 记录归档；regression 只有通用 `Error: Uncaught／exit 1`，不新增布局 finding。
- 最终 `origin/tutorials=28ba6b30`、upstream `35a3247c`，upstream-only/origin-only **7/2384**；评分卡增量只改两份 scorecard，范围 `diff --check` 与第 1 本受保护路径零 diff 通过。origin report **1332 raw／1332 unique**，SHA-256 `14c9091e95899f074bcbbf27148d3cbe62b64c1544724bfc147f736796b03c5d`；12-14 journal 从 **6677 raw** 去重为 **1355 raw／1355 unique、23 runner**，SHA-256 `1f3efb9c3b954a39bc078c26e859a19fbeb1c194256f9ad6d8659b206febec6b`，累计 **4338 raw／3034 unique／103 runner**，report sections 无缺失。
- 本轮新增／关闭 finding **2／1**，按表复算总账 **561 项、561 唯一 ID：344 开放（P0 11／P1 265／P2 68；有效 342）、3 STALE、214 关闭**，Voxt **111 有效／66 关闭**。收尾复核时 k1／k2／quality 活跃，k1／k2／d 分别保留 **1／5／2 条 dirty**，quality 干净，四线未推提交均为 0；d 当前无锁无进程，保留现场等自动接续，不手动起第二线。主 checkout **1696 dirty**、落后 **1582** 未 pull、不动。协调 preview、固定树、集成树与自有残留浏览器按所有权清理，活跃写线资源保留；最终瞬时状态见 `state/coord-1214-0821-review/final-verify.json`。

## Omni Ch.13 Step 1 与 Steps 5–10 固定复审及后续归并（2026-12-14 08:10）

- 固定 k1 `b72d59a52db6`（含 `a23556f4`）复审：**Step 1 与 Step 1→2 接缝 scoped NO-GO，易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞，Omni-128 关闭；Steps 5–10 各 12/12、23/24、0 内容洞，共享 1 个最终显示根因，均为 scoped NO-GO，Omni-127 关闭。** 新增 **Omni-148（P1）** 记录 Steps 5–10 手机纵向阅读断裂，新增 **Omni-149（P2）** 记录共享 `loops／循环` 出界、标题碰撞和小字；不扩为其他步或全章 verdict。证据 `state/coord-1214-0711-review/fixed-review.md`，代表图 `state/coord-1214-0711-review/probe/zh-phone-s10-controls.png`。
- 固定 build **137 页**，十章 deep-check、目标 readability／zh／英中三宽 mobile 通过；preview transcript 连跑两次 SHA-256 均为 `88ab6df4760c37a406712fef99cc5cd7d312a4b00af16086cd827c973834afd9`。新 scoped 探针 **66 rows、26 个失败行**：24 行仅为共享 `loops／循环` 出界，2 行为英中手机 Step 1 同一标签碰撞；旧 Ch.9／MOSS 矩阵不采用。独立冷读因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。
- verdict 后归并 d `49961af7／f7c5f250／3d0170ee／a12dafcd`、k1 `6391a013`、k2 `0bd5e1ce` 的 **6 个作者提交、3 份作者 section（d 的 Voxt-153 段为持续更新）**，分别只算 **Voxt-152／153、Omni-129、ML-172 未审材料**，findings 均开放。已审 k1 行出队，d 行更新为 `a12dafcd 3d0170ee 49961af7 d39e68a7`，k2 `0bd5e1ce` 行留审；d 的 07:19 `rc=1`、协调启动的 k2 `rc=2 probe` 与 k2 推送后 07:58 `rc=1` 均按 runner／基础设施失败核销，failed 清空，quality 队列为空。
- 新增／关闭 finding **2／2**，总账 **559 项、559 唯一 ID：343 开放（P0 11／P1 265／P2 67；有效 341）、3 STALE、213 关闭**，Voxt **111 有效／65 关闭**。最终 `origin/tutorials=a12dafcd`、upstream `35a3247c`，upstream-only/origin-only **7/2380**，范围 `diff --check` 与第 1 本受保护路径零 diff 通过。主 checkout **1696 dirty**、落后 **1578** 未 pull、未清理；最新回归只有通用 `Error: Uncaught／exit 1`，无具体布局失败行。
- origin report **1330 raw／1330 unique**，SHA-256 `48fe172e28498a535c85d32ffc1d363b8986be708c59721dcfffa628160e6265`；12-14 journal 规范并原位替换 d 的 Voxt-153 最新段后为 **1349 raw／1349 unique、19 runner**，SHA-256 `076685972de5554d91a2fb018169f262501f2df1c5445bea5a1a7664f10f088c`，累计 **4332 raw／3028 unique／99 runner**，report sections 无缺失。收尾复核时 k1／k2／d 保留 **5／0／2 条 dirty**，均无未推提交且活跃；k2 已由 `ls-k2-1214-080335` 自动接续，d 写线活跃，不手动起第二线。quality 新线 `ls-quality-1214-075121` 活跃且未满 7200 秒，当前树干净、无未推提交，未入队报告／提交不采用，两个无连接遗留 server 已清。协调 preview、固定树已清，活跃写线资源保留。

## Voxt Ch.39 Step 1 固定复审与 Voxt-149 后续归并（2026-12-14 04:21）

- 固定 `d023bdd690dc` 复审 **Inside Voxt Ch.39 `setup-guide` Step 1 与 Step 1→2 接缝：scoped NO-GO，易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞**。**Voxt-148 关闭**：本地／远程语音、文字地址、本机 History／录音和 Settings → Privacy 已在台上与双语 deep 分清，公开 `b287191d` 的 `Voxt/onboarding_steps.go:29-39` 支持该口径。新增 **Voxt-175（P2）**：共享 `replays／会重播` 与首卡及轨道碰撞，且未把 `opens once／只开一次` 的自动弹出与手动回放区分开；不扩为 Step 2 整步、Voxt-149 或全章 verdict。证据 `state/coord-1214-0351-review/fixed-review.md`。
- verdict 后归并 d `dd421123／22c4071f／154b74a2` 的 **3 个提交、1 份持续更新的作者 section**，只算 **Voxt-149 未审后续材料**，finding 开放。评分卡由 `09157362` 入库。三个队列为空，03:41 reviewer JSON 尾逗号的基础设施失败已核销；新增／关闭 finding **1／1**，逐表复算总账 **556 项、556 唯一 ID：344 开放（P0 11／P1 268／P2 65；有效 342）、3 STALE、209 关闭**，Voxt **112 有效／63 关闭**。
- 固定 build **137 页**、transcript 两次同 SHA、readability／deep／zh／目标 mobile 通过；定制探针 **15 rows、failures=[]**，修正后可见文本审计 **20 rows、9 个失败行**均归属同一重播缺陷。作者混合隐藏 ARIA 与可见文本的满分自评不采用，替代独立冷读因 API key 未授权而未运行；真实儿童冷读和真实模型／GPU 验证未运行。

## ML-160／Voxt-148 作者材料归并与 k1／k2 超龄停止（2026-12-14 03:25）

- k2 `d7beb527` 的 Ch.27 `dp-attention` Step 7 KV 收益、投影副本、all-gather、补格与 FFN 归约账只算 **ML-160 未审修复材料**；d `27e06b4d` 的 Ch.39 Step 1 手机纵向压缩、地址分类与模型代理冷读只算 **Voxt-148 未审后续材料**。作者报告、reviewer 和机械检查不转成协调 verdict，**ML-160／Voxt-148 均保持开放**。三个队列为空，本轮无固定 verdict，新增／关闭 finding **0／0**，总账保持 **555 项、555 唯一 ID：344 开放（P0 11／P1 269／P2 64；有效 342）、3 STALE、208 关闭**。
- k1 `33333`、k2 `33255` 超龄，已 `why`、归档并停止；k1 旧树 **12 条 dirty**、无未推提交，k2 干净树由 runner 回收。d `33346` 仍活跃，`27e06b4d` 已推且只剩未跟踪 `shots/`，不停止。范围 `diff --check` 与第 1 本零 diff 通过；真实儿童冷读和真实模型／GPU 验证未运行。证据 `state/coord-1214-0321-timeout/`。

## Voxt-148 作者材料归并（2026-12-14 03:15）

- d `68b29028` 的 Ch.39 `setup-guide` Step 1 本地／远程隐私承诺拆分只算 **Voxt-148 未审修复材料**；作者报告和自检不转成协调 verdict，**Voxt-148 保持开放**，不重复返工。d 下一单元继续 **Voxt-149**，再按 150→151→152→153→154 取尚无修复的最老项。
- 本轮无固定 verdict，新增／关闭 finding **0／0**，总账保持 **555 项、555 唯一 ID：344 开放（P0 11／P1 269／P2 64；有效 342）、3 STALE、208 关闭**。范围 `diff --check` 通过，第 1 本零 diff；真实儿童冷读和真实模型／GPU 验证未运行。证据 `state/coord-1214-0310-followup/`。

## Omni Ch.12 Step 3 固定复审与后续归并（2026-12-14 02:32）

- 固定 k1 `6708bd8c` 复审 **Omni Ch.12 Step 3 与 Step 2→3→4 接缝：scoped NO-GO，易读 11/12、原十二项 23/24、1 个内容洞、0 个最终显示洞**。graph routing、按位置 DROP、PREEMPTING-only ABORT、interrupted-turn FENCE 和 delivered-duration 均与 pinned 来源一致；唯一保留洞是 DROP 前仍缺 `dialog → control hook → LLM/TTS` 控制边。**Omni-125 保持开放，新增／关闭 finding 0／0**，不扩为其他步或全章 verdict。证据 `state/coord-1214-0211-review/fixed-review.md`，代表图 `state/coord-1214-0211-review/shots/s3-en.png`。
- 固定 build **137 页**、deep-check **9 步**、Step 3 readability **0 mechanical problems**、英中三宽 mobile 全过；preview transcript 双跑均 **9 步**且 SHA-256 同为 `d80b310d798d356ba3f8d3ef53d9dd5cd047250dd5bdbcd4d293c6c8cdce8e7a`。dev 的 SSR 错步只记 harness 问题；独立冷读因 API key 失败未运行，真实儿童冷读和真实模型／GPU 验证未运行。
- `6708bd8c` 已审并出队；后续 k1 `3364a4f8` 虽补上控制边，仍只算 **Omni-125 未审后续材料**，不继承本 verdict、不提前关闭 finding。d `6bb6af21` 只算 **Voxt-145／146 未审后续材料**，d `88077d77` 只算 **Voxt-147 未审后续材料**，相关 findings 均开放。总账保持 **555 项、555 唯一 ID：344 开放（P0 11／P1 269／P2 64；有效 342）、3 STALE、208 关闭**。

## Learning SGLang Omni quality 入库（2026-12-14 02:00）

- `omni-1213-0748` 的实际 **37 个候选**已按报告基线 `5a57d038`、当前教程 `12632375` 与公开实现 `ecbac222` 逐项复核，入库 **Omni-138～147（10 个 P1）**，覆盖 **20 个候选**；候选 **20／24** 分别补入开放的 **Omni-83／125**，候选 **25** 与开放的 **Omni-127** 重复，候选 **21／23／29／31** 因当前已修复驳回，其余 **10 项**留原报告，不是驳回。原始冷读、PNG、DOM／OCR 与动画 artifact 不可复核，不继承报告 severity、读者分数、共识、呈现结论、动画 census 或 EVAL 提议；独立只读复核因 API key 失败，不作证据。逐项映射与人读摘要见 `state/coord-1214-0101-quality/source-verification.json`、`quality-intake.md`。
- **Omni-138～141（Ch.11，候选 1–14）**：先建立 AR／frame／code、Slow→Fast→vocoder 和 **1 个 semantic codebook＋9 个 learned residual codebooks**，再闭合 embeddings、raw／sem_id／c0、KV、长度预算、EOS、streaming 四条输出轨与跨帧顺序；首次解释移到所属步骤，D/H 要么同卡解释，要么交给 Ch.12。
- **Omni-142～147（候选 19／26／28／30／32／33）**：分别跟踪 Ch.10 Step 2 图外 replay 限制、Ch.13 含义不明的 precision 柱、Ch.16 recovery eligibility、Ch.17→18 设置生效时机、Ch.20 queued≠drain、Ch.20 超时／第二轮取消。
- 本轮无固定 verdict，新增／关闭 finding **10／0**；真实儿童冷读和真实模型／GPU 验证未运行。
- 从 `a8a28bfe` 归并 **5 个提交、5 份作者 section**：k1 `6708bd8c` 只算 **Omni-125 未审修复材料**，k2 `12632375` 只算 **ML-159／Ch.27 Step 6 未审修复材料**，d `93079f2b／82866aaa` 只算 **Voxt-133／Ch.15 未审修复材料**，d `95146620` 只算 **Voxt-145／146 未审修复材料**；作者检查与 reviewer 结论不转成协调 verdict，相关 findings 均开放。k1 `6708bd8c` 仍留 review 队列。

## Inside Voxt quality 入库（2026-12-14 00:42）

- `voxt-1213-0535` 的实际 **30 个候选**已按报告基线 `21b49fda`、当前教程 `a8a28bfe` 与公开 Voxt `d42f8d03` 逐项复核，入库 **Voxt-165～174（10 个 P1）**，覆盖 **12 个候选**；候选 **9／19／22** 分别补入开放的 **Voxt-148／158／153**，另 **10 项受本轮上限留原报告、3 项呈现暂缓、1 项动画 census 不采用、1 项共享播放控制留主人决定**。原始冷读、PNG、DOM／OCR 与动画 artifact 不可复核，不继承报告 P0、读者分数、共识、呈现结论、动画总数或 EVAL 提议。候选 **22** 才对应 Voxt-153 的 speculative overlap；候选 **21** 是 logs Step 3 测量口径，受上限留报。逐项映射与人读摘要见 `state/coord-1214-0042-quality/source-verification.json`、`quality-intake.md`。
- **Voxt-165（P1，Ch.3 Steps 1／6，候选 1）**：章首先说明识别服务为何需要固定短帧，直接交代 helper 身份和 history original／model copy 两条去向，结尾回收同一声音的消费者。
- **Voxt-166（P1，Ch.3 Steps 1–3，候选 2）**：按 `device channels → downmix → resample → PCM16 framer` 的真实顺序教学；先定义 channel、sample 和量纲，不把一路声道说成另一支麦克风。
- **Voxt-167（P1，Ch.3 Step 3，候选 3）**：重采样演出由相邻输入重算新点，不用 `3 numbers → 1` 暗示抽丢；补 44,100 Hz 非整数比例反例。
- **Voxt-168（P1，Ch.3 Step 4，候选 4）**：补 `trunc(0.5×32767)=16383`、little-endian 和低字节还原式；负数 two's complement 要么讲清，要么明确只展开非负例。
- **Voxt-169（P1，Ch.3 Step 5，候选 5）**：区分安静与停止采集，补 `100 samples=6.25 ms=200 B`、`flush→capture.pcm→session` 和短帧不 padding。
- **Voxt-170（P1，Ch.3 Step 7，候选 6）**：标 80 Hz corner 与 50／80／200 Hz 的可验算响应，不把高通说成砍掉所有低于 corner 的声音。
- **Voxt-171（P1，Ch.3 Steps 8／10，候选 7）**：闭合 `1×100 ms=5×20 ms`、320 samples、双阈值、skipped 后 run 归零及 file／streaming 的最终消费者。
- **Voxt-172（P1，Ch.3 Steps 9–10，候选 8）**：从 `−30→−23 dBFS` 和四个上限取最小推出 `+7 dB`，分别推 `2.24／0.89`，分清相对 dB、dBFS 与 limiter recovery。
- **Voxt-173（P1，Ch.3 Step 2 与 deep，候选 10／11）**：真正逐相逐列求平均；删除舞台上不存在的第四组 `36／72／54`，或明确标为未画派生例。
- **Voxt-174（P1，共享章导航，候选 16／17）**：前后都扫描最近 ready 章，previous 用 `?step=last` 落到上一章末步；验证英中、直接打开与连续穿行。
- 本轮无固定 verdict，新增／关闭 finding **10／0**，总账 **545 项、545 唯一 ID：334 开放（P0 11／P1 259／P2 64；有效 332）、3 STALE、208 关闭**，Voxt **112 有效／62 关闭**。真实儿童冷读和真实模型／GPU 验证未运行。

## ML Systems quality 入库（2026-12-14 00:21）

- `ml-sys-1212-2339` 的实际 **40 个候选**已按报告基线 `03cca4ff`、当前教程 `5d42771b` 与公开 SGLang `9e29fd26` 逐项复核，入库 **ML-177～186（10 个 P1）**，覆盖 **17 个候选**；另 **18 项受本轮上限留原报告、3 项呈现暂缓、1 项全站动画 census 不采用、1 项共享播放控制留主人决定**。原始冷读、PNG、DOM／OCR 与动画 artifact 不可复核，不继承报告 P0、读者分数、共识、呈现结论、动画总数或 EVAL 提议。逐项映射与人读摘要见 `state/coord-1214-0021-quality/source-verification.json`、`quality-intake.md`。
- **ML-177（P1，Ch.30，候选 1／4／6／8）**：先定义 request group、microbatch、slot、stage-slot、decode、prefill、chunk 和 KV，再让网格使用这些词；统一 Steps 1／7／8 的对象含义，并说明「同一组先 S0 后 S1」不等于两卡永远不能同时算。
- **ML-178（P1，Ch.30，候选 2／5／9）**：把 `2÷10=20%`、`2÷8=25%` 和 `8t÷5t=1.6` 分别绑定总容量、有效工作和整批 makespan；明确 1.6 不是单请求延迟改善，并在首图标完全串行 baseline 是构造例。这里是分母解释缺口，不是算术纠错。
- **ML-179（P1，Ch.30，候选 3）**：限定单请求 decode 反例的适用范围，补多请求 decode 与 request-containing `ScheduleBatch`、`running_mbs[mb_id]` 的实现桥，按 `launch current → process previous result → send current proxy` 讲真实 PP；不得把一请求一格说成 SGLang 默认分组。
- **ML-180（P1，Ch.30，候选 7）**：在展示切分后的气泡前，先用明标构造的权重／显存例解释为什么必须拆层；KV 显存另列，不混进权重预算。
- **ML-181（P1，Ch.30，候选 12／13／14）**：同时演较小 microbatch 减少气泡的收益和矩阵并行工作减少、固定交接／调度成本增加的代价；对照保持总工作守恒，activation bytes 只用明标构造账，不编造实测延迟。
- **ML-182（P1，Ch.6，候选 15）**：用持续 answer record 原位经历 `reward ?→1/0→raw−mean→normalized`，再让同一训练 batch 产生 gradient 和新权重，不以三组预写数组替代数据变化。
- **ML-183（P1，Ch.9，候选 16）**：让同一权重记录依次取得原值、缩放值、整数 code、还原值和误差，并让持续 tensor 在 rollout／training 间改变 precision。
- **ML-184（P1，Ch.10，候选 17）**：让同一 `0.35` 权重量化再还原并保留误差，八个 signed code 进入一个 32-bit word，同一 `s0…s63` 数组逐位移成 Marlin 顺序。
- **ML-185（P1，Ch.21→22，候选 29）**：Ch.21 末引入下一章同一组两个独立 tool call，问它们能共享哪段等待；Ch.22 Step 1 用同组调用回答，不从 rectangular batch 硬跳到新对象。
- **ML-186（P1，Ch.40→14，候选 40）**：Ch.40 称 A–D 四种速率进入 Ch.14 Step 7，但目标只有通用记录指南，没有 A–D、`2.000 s` 或 `2/32/12/44`。实际补入同一记录，或改成「使用 Ch.14 Step 7 的 record schema」，不得声称目标记录已经接收。
- 本轮无固定 verdict，新增／关闭 finding **10／0**，总账 **535 项、535 唯一 ID：324 开放（P0 11／P1 249／P2 64；有效 322）、3 STALE、208 关闭**，Voxt **102 有效／62 关闭**。真实儿童冷读和真实模型／GPU 验证未运行。

## Inside Voxt quality 入库与作者材料归并（2026-12-14 00:13）

- `voxt-1211-1318` 的实际 **40 个候选**已按报告基线 `aea40ae2`、当前教程 `113a98ac` 与公开 Voxt `d42f8d03` 逐项复核，入库 **Voxt-155～164（10 个 P1）**；候选 `26` 补入开放的 **Voxt-130**，候选 `27／35` 驳回，候选 `30／31／34` 因原始呈现 artifact 不可复核而暂缓，其余未入库候选留原报告。原始冷读、PNG、DOM／OCR 与动画 artifact 不可复核，不继承报告 P0、读者分数、共识、呈现结论或 EVAL 提议。证据 `state/coord-1213-2351-quality/quality-intake.md`、`source-verification.json`。
- 本轮无固定 verdict，新增／关闭 finding **10／0**，总账 **525 项、525 唯一 ID：314 开放（P0 11／P1 239／P2 64；有效 312）、3 STALE、208 关闭**，Voxt **102 有效／62 关闭**。真实儿童冷读和真实模型／GPU 验证未运行。
- 从 `9e5d02d6` 归并 **6 个提交、3 份作者 section**：d `a7fb3f51／d9cbc547／870a14d5／cfc9a1f3／5d42771b` 只算 **Voxt-133 未审修复材料**，k2 `113a98ac` 只算 **ML-157／Ch.27 Step 1 未审修复材料**，findings 均开放；作者检查不转成协调 verdict。d 的 23:55 段按作者更正缩为 superseded 说明，00:20 段同步 rebase 后 hash 与复验，未重复追加。journal **2983 raw／2983 unique、80 runner**，12-13 SHA-256 `e2b5b6589dfa90514a7178a37391116bddb731ee0000a2e007f468a005067476`。

## ML Systems quality 入库（2026-12-13 23:31）

- `ml-sys-1211-1212` 的实际 **32 个候选**已按报告基线 `9b347ba3`、当前教程 `9e5d02d6` 与公开实现 `976bc302` 逐项复核，入库 **ML-167～176（10 个 P1）**；合并候选 `1+2+3+4`、`6+13`、`8+11`、`9+12`，候选 `19` 因当前已导入 `fade` 而驳回，其余 **15 项**留原报告。原始冷读、PNG、DOM／OCR 与动画 artifact 不可复核，不继承报告 P0、读者分数、共识、呈现结论或 EVAL 提议。证据 `state/coord-1213-2331-quality/quality-intake.md`、`source-verification.json`。
- 本轮无固定 verdict，新增／关闭 finding **10／0**，总账 **515 项、515 唯一 ID：304 开放（P0 11／P1 229／P2 64；有效 302）、3 STALE、208 关闭**，Voxt **92 有效／62 关闭**。真实儿童冷读和真实模型／GPU 验证未运行。

## Omni quality 入库与 k1／d 作者材料归并（2026-12-13 23:20）

- `omni-1211-1052` 的 **36 个候选**已按固定教程 `a0e13217`、公开实现 `97252352` 与公开 PR #1235 逐项复核，入库 **Omni-128～137（10 个 P1）**；候选 `20` 补入开放的 **Omni-83**，另有一项 Ch.2 Step 9 动画补入开放的 **Omni-87**；候选 `6` 按所述驳回，候选 `8` 已由关闭的 **Omni-43** 覆盖，其余 **23 项**留原报告。原始冷读、PNG、DOM／OCR 与动画 artifact 不可复核，不继承报告 P0、读者分数、共识、呈现结论或 EVAL 提议。证据 `state/coord-1213-2305-quality/quality-intake.md`、`source-verification.json`。
- 本轮无固定 verdict，新增／关闭 finding **10／0**，总账 **505 项、505 唯一 ID：294 开放（P0 11／P1 219／P2 64；有效 292）、3 STALE、208 关闭**，Voxt **92 有效／62 关闭**。真实儿童冷读和真实模型／GPU 验证未运行。
- 从 `4e753280` 归并 **2 个提交、2 份新作者 section**：k1 `2b5bc570` 只算 **Omni-124／Ch.12 Step 1 未审修复材料**，d `9e5d02d6` 只算 **Voxt-144／Ch.44 Step 2 未审修复材料**，findings 保持开放；作者检查不转成协调 verdict，不重复返工。范围 `diff --check` 与第 1 本受保护路径零 diff 通过。
- journal 保留全部 **2978 个旧 section／80 runner**，只追加 k1 23:10、d 23:16 两段，现 **2980 raw／2980 unique、80 runner**，12-13 SHA-256 `f8403bd64c8602683ae7d86f3ff98f58fdc0cd5524805a1b749ce5f9356ff9af`。origin report **1307 raw／1307 unique**，SHA-256 `989afb1dedee7de81b5f38ffc472059ebb002a6f0f811f2bd6ed039f0bf36788`。最终 `origin/tutorials=9e5d02d6`、upstream `35a3247c`，upstream-only/origin-only **7/2329**。
- quality 队列剩 **5** 份，review／failed 为空。最终记录时 k1／k2 分别保留当前 **Omni-125／ML-157 dirty**（瞬时条数见 `final-verify.json`）；d 的完成树已不存在，不归因、不手动起第二线。旧 d／k2／k1 分别保留 **14／8／9 条 dirty**，主 checkout **53 dirty**、落后 **1527** 未 pull；无 PPID-1 headless Chrome。

## Voxt quality 入库与最新作者材料归并（2026-12-13 22:50）

- `voxt-1211-0248` 的 **36 个候选**已逐项按固定教程 `bdd7fa42` 与公开实现 `a6e2fc6d` 复核，入库 **Voxt-145～154（10 个 P1）**；候选 `6／14` 只补入开放的 **Voxt-133**，候选 `4` 驳回，其余 **23 项**留原报告。原始冷读、PNG、DOM／OCR 与动画 artifact 不可复核，不继承报告 P0、Kimi／DeepSeek 分数、多人共识、呈现结论、动画 census 或 EVAL 提议。候选 14 的 CJK 例独立纠正为整段 Han 词加三个 bigram、得分 **4**，不是报告写的 3。证据 `state/coord-1213-2230-quality/quality-intake.md`、`source-verification.json`。
- 新增／关闭 finding **10／0**，总账 **495 项、495 唯一 ID：284 开放（P0 11／P1 209／P2 64；有效 282）、3 STALE、208 关闭**，Voxt **92 有效／62 关闭**。本轮无固定步级／章级 verdict，真实儿童冷读和真实模型／GPU 验证未运行。
- 从 `e9ea539e` 后归并 **4 个提交、4 份新作者 section**：d `d7c6002b／4a7d1897` 只算 **Voxt-144 未审修复材料**，k2 `bdd7fa42` 只算 **ML Systems Ch.47 Step 2 未审新内容**，k1 `4e753280` 只算 **Omni-123／Ch.12 未审修复材料**；四份作者检查都不转成协调 verdict，Ch.47 保持 `ready:false`，相关 findings 开放。
- journal 先净增收 k2 22:26、d 22:24、k1 22:38、d 22:38 四段，形成 **2974 raw／2974 unique、76 runner** 的已验证前缀，SHA-256 `26ea451bd09e17dd04d269283eec321e44d582890b15d870e268afc6a6cdf9b2`。随后四次协调人误把 `ls-hmz why` 当查询而启动短寿命失败轮，runner 累计追加 **5224** 个原始段；已按该前缀去重，保留 **4 个真实失败 runner 标题**，忽略 **5220** 个重复或 whitespace-only 段。最终 **2978 raw／2978 unique、80 runner**，12-13 SHA-256 `c631d7f0907445b8360e0d148b5eafee8907cca5fee5ebb7ac54d3fcb921fc29`，旧 2974 段全保留；四条基础设施失败已分诊出队，不用来停止仍活跃的三条写线。origin report **1305 raw／1305 unique**，SHA-256 `a8be6cd53ce493fd5b128110364b79d63a5614ea772a23b52282ea637b065818`。最终 `origin/tutorials=4e753280`。范围 `diff --check` 与第 1 本受保护路径零 diff 通过。

## ML Systems quality 入库与 Voxt／Omni 后续归并（2026-12-13 22:20）

- `ml-sys-1211-0056` 的实际 **39 个候选**已逐项按原编号复核，入库 **ML-157～166（10 个 P1）**，合并候选 `1+2`、`3+4`，驳回 `5／6／8`，其余 **24 项**留原报告。原始冷读输出、PNG、DOM／OCR 与动画 artifact 不可复核，不继承报告 P0、读者分数、多人共识、呈现结论、动画 census 或 EVAL 提议。新增／关闭 finding **10／0**，总账 **485 项、485 唯一 ID：274 开放（P0 11／P1 199／P2 64；有效 272）、3 STALE、208 关闭**。
- 从 `8f033013` 后归并 **4 个提交、2 份新作者 section**：d `a1628a62／c3a56635` 只算 **Voxt-144 未审修复材料**，finding 保持开放；k1 `fb434e98／e9ea539e` 只算 **Omni-123／Ch.12 未审修复材料**，finding 保持开放。作者几何、探针、build、transcript 与硬门不转成协调 verdict，已推部分不重复返工。
- journal 保留全部 **2968 个旧 section／76 runner**，只追加 d 21:55 与 22:06 两段，现 **2970 raw／2970 unique、76 runner**，12-13 SHA-256 `3ec90f5623388010a9360cf45640d890b848daa548515dbd11b871419b93d494`。`origin/tutorials=e9ea539e`；本轮无固定 verdict，真实儿童冷读和真实模型／GPU 验证未运行。证据 `state/coord-1213-2150-quality/`。

## 三线定点复审与 Omni quality 入库（2026-12-13 21:42）

- 固定 `b6417c84` 复审：k1 `84d6136e` 的 **Omni Ch.23 Step 3 及 Steps 1–2 回归**为定点 **GO，12/12、24/24、0 内容洞、0 最终显示洞**；最新矩阵 **13 stage entries、167 stage states、8 deep entries、2 reduced states，M=1/X=0、failures=[]**，手机最低 **10.59222 CSS px**。k2 `8041435a` 的 **ML Systems Ch.47 Step 1** 同为定点 **GO，12/12、24/24、0＋0 洞**；矩阵 **10 stage entries、42 stage states、8 deep entries、2 reduced states，M=1/X=0、failures=[]**，手机最低 **10.15625 CSS px**。两处代表图均已目检，不扩全章，真实儿童冷读与真实模型／GPU 验证未运行。
- d `b6417c84` 的 **Voxt Ch.44 Step 2 定点 NO-GO**：默认 History-on 听写与 clean note 已分开，clean 已定义为识别未失败且文字仍可能有误；本轮不新增内容 finding，确认 **1 个手机最终显示洞**，新增 **Voxt-144（P1）**。390×844 实测英文 controls bottom `1048.890625`、caption top `850.71875`，中文 controls bottom `1024.90625`、caption text top `851.109375`。四组双语桌面／手机探针均 `phase2=2`、`final=3`、`counter=02 / 04`、`fails=[]`，Ch.44 矩阵 **160 checks、32 states、M=4/X=0、failures=[]**；机械通过不抵消纵向阅读断裂。
- 最新 d `8f033013` 的 **Voxt Ch.44 Step 2 跟进定点 NO-GO**：「听写不是笔记」、History 白话与 clean-note 定义已在台上，但组件高度未变，**Voxt-144 保持开放**，新增／关闭 finding **0／0**。390×844 英文 controls bottom `1048.890625`、caption top `850.71875`，中文 `1024.90625`／`826.734375`；代表图仍只见主图与控制区顶端，caption 在屏下。独立 build **137 页**、四组探针、Ch.44 **160 checks／32 states／failures=[]** 全过，机械结果不抵消该呈现洞。证据 `voxt44-geometry-8f033013.json`、`voxt44-step2-zh-phone-final-8f033013.png`。
- `omni-1210-2340` 经固定 transcript、现有 finding 和公开来源逐项复核，入库 **Omni-123～127（5 个 P1）**；候选 12/2 并入开放的 **Omni-75**，12/8 并入 **Omni-83**，12/7 已修复不立项，Ch.13 A/B 问题不重开 Omni-49。报告 P0、读者分数、多人共识与视觉结论不直接继承。Ch.13 自算 BF16 下限 `80.891456 GB > 80 GB`；context cap 32,768 后 `77.745728 GB`、余量 `2.254272 GB`，均不冒充实测 OOM 或实测赢家。新增／关闭 finding **6／0**，总账 **475 项、475 唯一 ID：264 开放（P0 11／P1 189／P2 64；有效 262）、3 STALE、208 关闭**，Voxt **82 有效／62 关闭**。
- k2 `097582be／8041435a` 的 Ch.47 Step 1 新建与修订作者记录已归并；`8041435a` 经本次固定复审，较早 `097582be` 不单独发 verdict。journal 初并为 **2963 unique sections、72 unique runner blocks**，随后保留真实失败 runner 与 d 21:36 作者段并去除写线重复追加，最终 **2968 raw／2968 unique、76 unique runner blocks**，全部 1985 个基线 section 保留；12-13 文件 SHA-256 `c6c733abb7839d004d03bb9cc857bb880218ed2dcad2fa4a68af1ce2c970fbc7`。最新 origin report **1299 raw／1299 unique**，SHA-256 `781d3dc2d71d1ad2e6cfc9589e5e47a8105dea755637143a8021ec737dccf703`。`origin/tutorials=8f033013`、upstream `35a3247c`，upstream-only/origin-only **7/2319**；范围 `diff --check` 与第 1 本受保护路径零 diff 通过。review 队列已审或被后续 head 取代的行已核销，quality 队列剩 **8** 项；5 条基础设施失败已分诊出队，21:37:57 的协调人误启动失败亦核销留档，failed 队列已空。证据 `state/coord-1213-2055-review/`。

## Voxt-133 第三轮作者材料归并与三线跟进（2026-12-08 20:25）

- 归并 d `ed5898a1` 的 **1 个提交、1 份新作者 section**，只算 **Voxt-133 第三轮未审修复材料**，finding 保持开放。作者报告的手机纵向压缩、`+2` newline runes 解释、25 组审计零失败和负控非零退出不转成协调 verdict；R6 观感与真实儿童冷读仍 unrun。范围 `diff --check` 通过，第 1 本受保护路径零 diff。`origin/tutorials=ed5898a1`、upstream `ca3ed927`，upstream-only/origin-only **0/2002**。
- journal 保留全部 **1982 个旧 section** 与 **32 个 runner**，只追加 d 20:10 section，现 **1983 raw／1983 unique**，SHA-256 `33fb8698641cfa734abba34ae9bd9c20108a844b7acffcc044d7228d4c1fa23b`。三个队列为空，本轮无固定 verdict，新增／关闭 finding **0／0**；总账保持 **469 项、469 唯一 ID：258 开放（P0 11／P1 183／P2 64；有效 256）、3 STALE、208 关闭**，Voxt **81 有效／62 关闭**。最新固定 verdict 仍为 ML Systems Ch.38 scoped NO-GO `71/72`、`143/144`、1 内容洞、0 最终显示洞。
- d 当前单元收尾后接 Voxt-135→141→142→143，不重复返工 `ed5898a1`；k1 继续 Omni-114／Ch.10，k2 继续 Ch.40 Step 3。quality `32236` 按 **7200 秒**阈值保留，未入队报告不采用；回归 `32248` 保留。主 checkout **53 dirty**、落后 **1200** 未 pull。证据 `state/coord-1208-2020-merge/`。

## Voxt-134 后续归并与三线跟进（2026-12-08 19:42）

- 归并 d `5d386e9c` 的 **1 个提交、1 份同前缀更新作者 section**，只算 **Voxt-134 未审后续材料**，finding 保持开放；作者补写的字节和、Run A 时间戳、硬门与 reviewer 不转成协调 verdict。范围 `diff --check` 通过，第 1 本受保护路径零 diff。`origin/tutorials=5d386e9c`、upstream `ca3ed927`，upstream-only/origin-only **0/1999**。
- journal 原位替换同一 19:10 section，其余 **1980 个 section** 与 **32 个 runner** 原样保留，仍 **1981 raw／1981 unique**，SHA-256 `db462507e8e744accf80eabbd58f62eeac1d3f8aebc5211e7f38038775c1a3f6`。三个队列为空，本轮无固定 verdict，新增／关闭 finding **0／0**；总账保持 **469 项、469 唯一 ID：258 开放（P0 11／P1 183／P2 64；有效 256）、3 STALE、208 关闭**，Voxt **81 有效／62 关闭**。最新固定 verdict 仍为 ML Systems Ch.38 scoped NO-GO `71/72`、`143/144`、1 内容洞、0 最终显示洞。
- d 当前 reviewer 收尾后先回 **Voxt-133**，不直接接 Voxt-135；k1 继续 Omni-114／Ch.10，k2 继续 ML Systems Ch.40。19:42 三线当前 dirty 全保留，均无未推提交、无 exit 文件。quality `32236` 按 **7200 秒**阈值保留，未入队且 reviewer NO-GO 的报告不采用；回归 `32246` 保留，最新已完回归仍只有 `exit 13`。
- 主 checkout 未 pull、未清理；PPID-1 Chrome `86612` 与对应临时目录已清理，其余活跃资源保留。证据 `state/coord-1208-1930-merge/`。

## 三线超龄接续与 Voxt-134 作者材料归并（2026-12-08 19:14）

- 超龄 d `32215`、k1 `32222`、k2 `32220` 已先 `why`、完整归档再停止；旧树分别保留 **5／6／9 条 dirty**，均无未推提交，完整 `.bot/out`、tracked diff、未跟踪文件和日志在 `state/coord-1208-1902-timeout/`。新 d `32226`、k1 `32230`、k2 `32233` 已在新树自动接续，不手动起第二线，旧 dirty 不搬到新树。
- 归并 d `57524126／e26f16dc` 的 **2 个提交、1 份新作者 section**，只算 **Voxt-134 未审修复材料**，finding 保持开放；作者硬门、DOM 相位审计与 reviewer 结论不转成协调 verdict。范围 `diff --check` 通过，第 1 本受保护路径零 diff。最终 `origin/tutorials=e26f16dc`、upstream `ca3ed927`，upstream-only/origin-only **0/1998**。
- **Voxt-133 仍开放**：`3af2a208` 后 reviewer 要求压缩并断言手机纵向布局、解释两个 `+2` newline runes、让审计失败非零退出并证明，再完成 R6 实图与儿童冷读。新 d 启动时读旧方向已完成 Voxt-134，当前材料不重复返工；下一单元先回 Voxt-133。Voxt-116～125 继续暂缓派发且全部开放。
- journal 保留全部 1980 个旧 section，只追加 Voxt-134 一段，现 **1981 raw／1981 unique、32 runner**，SHA-256 `b3833a68b90ba7d0b60304c3c9020dcc847bf27ebd90d0fdac58f16a1aeec307`。三个队列为空，本轮无固定 verdict，新增／关闭 finding **0／0**；总账保持 **469 项、469 唯一 ID：258 开放（P0 11／P1 183／P2 64；有效 256）、3 STALE、208 关闭**，Voxt **81 有效／62 关闭**。最新固定 verdict 仍为 ML Systems Ch.38 scoped NO-GO `71/72`、`143/144`、1 内容洞、0 最终显示洞。
- quality `32236` 按 **7200 秒**阈值保留，未入队且 reviewer NO-GO 的报告不采用。三个旧树的无连接 **4321／4881／4900** server 已在保存预清理 `lsof` 后停止；活跃写线、quality、回归和受管浏览器保留，无 PPID-1 Chrome。主 checkout 未 pull、未清理；最新已完回归只有英文 mobile 的 unsettled-await `exit 13`，无具体布局失败行。

## Voxt quality 入库与 k1／k2 超龄接续（2026-12-08 18:10）

- `state/quality/voxt-1208-1736.md` 的 **32 个候选**已逐项对照固定教程 `4aee6211` 与公开 Voxt `8af89876`：新增 **Voxt-135～143（9 个 P1）**，候选 4／10 合并，候选 14 因组件已明确画出 `Delivered → Cancelled` 而驳回，其余 **21 个候选**留原报告。全部 5 个 Ch.13 P0 候选已独立查源码；不继承报告 severity、Kimi `7/10`、DeepSeek `5.5/10` 或书序 `7/10`、多人共识、呈现结论、动画 census 或建议 EVAL 门。本轮无固定步级／章级 verdict，新增／关闭 finding **9／0**。总账改为 **469 项、469 唯一 ID：258 开放（P0 11／P1 183／P2 64；有效 256）、3 STALE、208 关闭**，Voxt **81 有效／62 关闭**。证据 `state/coord-1208-1741-quality/quality-intake.md`、`source-verification.json`。
- 从 `4aee6211` 归并 **3 个提交、2 份新作者 section**：`8d110668／f9bd6109／3af2a208` 只算 **Voxt-133 两轮未审修复材料**，finding 保持开放；作者硬门、动画审计与复审结论不转成协调 verdict。范围 `diff --check` 通过，第 1 本受保护路径零 diff。最终 `origin/tutorials=3af2a208`、upstream `ca3ed927`，upstream-only/origin-only **0/1996**。
- journal 从累计报告重复追加造成的 **2998 raw／2629 unique** 恢复到事先验证的 **1977-section** 前缀，只保留真实 `17:51:13` runner 并追加 Voxt-133 两段；现 **1980 raw／1980 unique、32 runner**，SHA-256 `01c538e4577133a7329fea248215abe67104dacd52babde6e54c71ace9c9640a`。17:51 失败为 actor 打开前 **0 token／0.405 秒** 的基础设施失败，已分诊出队，不转成教程 verdict；三个队列为空。
- 超龄 k1 `32207`、k2 `32205` 已先 `why`、完整归档再停止；旧树分别保留 **7／6 条 dirty**，k1 未跟踪审计脚本另存，均无未推提交，完整 `.bot/out`、diff、日志已存证。18:08 两线自动接续，新树干净；d 推送后保持活跃且当前树干净，不重复返工 Voxt-133 已推材料。旧 k1／k2 无连接 **4891／4901** server 已停，活跃 d 与回归资源保留。

## ML Systems quality 入库与 Voxt-130～132 后续（2026-12-08 16:58）

- `state/quality/ml-sys-1208-1608.md` 的 **34 项**已逐项对照固定教程 `090cc0b5`、公开实现和既有 findings：新增 **ML-147～156（10 个 P1）**，候选 4、7 驳回，候选 10、13 并入 ML-148，其余 **20 项**留原报告；ML-141 保持开放。原始 reader／DOM／OCR／PNG 不可复核，不继承报告 P0、双读者 5/10、严重度或呈现结论；三个早期复核子代理因 API key 未运行；GEN／容量、P2 与迟到 P1 三个只读复核最终返回，迟到建议未突破 10 项上限，只用于收窄 ML-156。本轮无固定步级／章级 verdict，新增／关闭 finding **10／0**。总账改为 **460 项、460 唯一 ID：249 开放（P0 11／P1 174／P2 64；有效 247）、3 STALE、208 关闭**，Voxt **72 有效／62 关闭**。证据 `state/coord-1208-1620-quality/quality-intake.md`、`source-verification.json`。
- 从 `4446a9c5` 累计归并 **5 个提交、5 份新作者 section**：`70a82ac2／dc9539b2` 只算 **Voxt-130 未审修复材料**，`456c728f` 只算 **Voxt-131 未审材料**，`d0daf653` 只算 **Voxt-132 未审修复材料**，`689ac405` 只算 **ML Systems Ch.40 Step 1 未审新内容**，Ch.40 保持 `ready:false`；findings 均保持开放，作者检查不转成协调 verdict。范围 `diff --check` 通过，第 1 本受保护路径零 diff。
- journal 两次写线完成时追加累计报告，曾达 **4001 raw／2612 unique**；已从事先验证的 **1970-section** 前缀恢复，只保留 Voxt-131 新作者段与 `16:31:53／16:44:04` 两个真实 runner，再分别追加 Voxt-132 和 Ch.40 Step 1 各一段。现 **1975 raw／1975 unique、31 runner**，SHA-256 `5a2a2bae935c8198ffc1a31058c4edef6c3b356a0bc45b184e8c602ac745b9a8`；全部旧唯一 section 保留。最终 `origin/tutorials=689ac405`、upstream `ca3ed927`，upstream-only/origin-only **0/1991**；已归并 review 行和 quality 路径出队，`hmz-failed` 为空。

## Voxt-129 三次后续与 quality 待审（2026-12-08 16:15）

- d `4446a9c5` 只算 **Voxt-129 第三轮未审修复材料**：统一 clone→filter copy→write 措辞，补 restart／reload 负相、saved-file 局部断言、非零失败退出与负控。作者检查和 reviewer 结论不转成协调 verdict；Voxt-129 保持开放。
- 本轮无固定 verdict，新增／关闭 finding **0／0**，总账保持 **450 项、450 唯一 ID：239 开放（P0 11／P1 164／P2 64；有效 237）、3 STALE、208 关闭**，Voxt **72 有效／62 关闭**。最新固定 verdict 仍为 ML Systems Ch.38 scoped **NO-GO：71/72、143/144、1 内容洞、0 最终显示洞**。
- journal 累计只追加 d 15:55 与 16:10 两份作者 section，全部旧 section 与 **29 个 runner 块**原样保留；现 **1968 raw／1968 unique**，SHA-256 `3f20f93498b6eca714cc06cb486a27c10875cce97c56119215730a32d1ec9250`。范围 `diff --check` 通过，第 1 本章页零 diff。
- `state/quality/ml-sys-1208-1608.md` 是 `quality-pending` 唯一一项，留下一轮逐项独立复核；尚未 intake，不采用其候选数量、严重度、双读者 5/10 或 reviewer 结论。`review-pending`、`hmz-failed` 为空。证据 `state/coord-1208-1601-followup/`。

## Voxt-129 二次后续归并（2026-12-08 16:06）

- d `2af12d50` 只算 **Voxt-129 第二轮未审修复材料**：`saved`／`已存` 徽标移到三条 saved payload 同相出现，并补 clone／filter 的 deep 解释和 8 组合六相审计。作者 12/12、24/24、48 行 `failures=[]` 与 reviewer 后续意见都不转成协调 verdict；Voxt-129 保持开放，当前未提交的第三轮整改继续保留。
- 本轮无固定 verdict，新增／关闭 finding **0／0**，总账保持 **450 项、450 唯一 ID：239 开放（P0 11／P1 164／P2 64；有效 237）、3 STALE、208 关闭**，Voxt **72 有效／62 关闭**。三个队列为空。
- journal 在已验证 **1966 raw／1966 unique** 基座上只追加 d 15:55 一份作者 section，全部旧 section 与 **29 个 runner 块**原样保留；现 **1967 raw／1967 unique**，SHA-256 `0bd0fba96166fb5a9730bd08ffb1610dabef014d2caeda0eb8214d40fb38d4b2`。范围 `diff --check` 通过，第 1 本章页零 diff。证据 `state/coord-1208-1601-followup/`。

## k1 未推提交恢复与 Voxt 后续归并（2026-12-08 15:30）

- 旧 k1 树 `ls-k1-1208-133354` 的未推提交 `52d893991e60195ca2f1cb59fa73b7dfc3638898` 已恢复到当前 `origin/tutorials`：在 `16780ca3` 上 cherry-pick 为 `672017d9e8c57110c78ef0fa863dde70e71dbe02`，只解决 `.bot/out/report.md` 顺序冲突，同时保留 k1 14:31 与 k2 14:22 两份 section；`diff --check` 通过后已推 `origin/tutorials`。它只算 **Omni-73 未审修复材料**，finding 保持开放。原树与其余旧 dirty 全保留。
- d `16780ca3` 只算 **Voxt-128 未审后续**，`e374aa12` 只算 **Voxt-129 未审修复材料**；它们与 `52c45ef2` 一样不转成协调 verdict。作者检查、文本冷读和 reviewer GO 均不转成固定分数；本轮没有固定 verdict，新增／关闭 finding **0／0**。总账保持 **450 项、450 唯一 ID：239 开放（P0 11／P1 164／P2 64；有效 237）、3 STALE、208 关闭**，Voxt **72 有效／62 关闭**。
- journal 只追加 k1 14:31、d 15:00、d 15:10、d 15:30 四份作者 section，保留全部旧 section 与 **29 个 runner 块**，现 **1964 raw／1964 unique**，SHA-256 `3306837a8a39de0ea9086b5756694134c2f37129c716abe6de7bd9168b5022a3`。15:26 三个队列为空。证据 `state/coord-1208-1520-timeout/`。

## ML Systems Ch.38 六步固定复审 NO-GO、ML-146 新增（2026-12-08 14:58）

- 固定 k2 `ba6cbf7c612babb457afb50e2bf0cee43d9789b5` 复审 **Ch.38 `benchmark-traffic` 六步及相邻接缝：整章 scoped NO-GO，易读 71/72、原十二项 143/144、1 内容洞、0 最终显示洞**。Steps 1、2、4、5、6 各 **12/12、24/24、0＋0 洞**；Step 3 为 **11/12、23/24、1 内容洞、0 最终显示洞**。不扩到其他章，不继承作者 `ready:true` 或 GO。
- 新增 **ML-146（P1）**：Step 3 的 `slowdown = 1` 和 `target = replay start + trace time × 1` 没有用白话解释 `1` 表示原速重放、trace 间隔不变；首次读者能抄公式却不知道乘 1 的意义。首次出现处补「1 = 原速播放，请求间隔不变」，并用「2 = 等待时间翻倍」之类对照说明。R3=1，原十二项 #2=1，其余本步评分项满分。
- 固定 build 通过；transcript 双跑同 SHA `50bb7687cf61100b85b4d155e71c51f2846fad9ac309067150972e9b825e0816`；六步 readability、deep／zh、英中三宽 mobile、`diff --check` 全过。审计 **36 stage entries、168 stage states、48 deep entries、failures=[]**，census **M=6／S=0／F=0／X=0**，桌面最低 **10.291666666666666 CSS px**。完整证据 `state/coord-1208-1430-ml38/fixed-review.md`。
- 独立英文、中文和 reviewer 子代理均因 API key 无效／未授权而未运行；本次由协调人逐项核对 pinned 来源、完整 transcript、真实浏览器 DOM／几何和截图，不声称完成独立双读者或真实儿童冷读。
- 已审 k2 queue 行出队，新增／关闭 finding **1／0**。总账改为 **450 项、450 唯一 ID：239 开放（P0 11／P1 164／P2 64；有效 237）、3 STALE、208 关闭**，Voxt **72 有效／62 关闭**不变。k2 `33e16718／8cee95ec／f3022132／42ffbf2e／090cc0b5` 只算 Ch.39 未审新材料；d `0a7245aa／8afbf8ea` 只算 **Voxt-127 未审后续**，`52c45ef2` 只算 **Voxt-128 未审修复材料**，均不继承本次 verdict，相关 findings 保持开放。

## Omni quality 报告源码复核入库（2026-12-08 14:00）

- `state/quality/omni-1208-1341.md` 基于教程 `39dd94285a36fd01aedb9d8e4cf16af39c590557`、原作 `ca3ed927b84244c24232893b7e65a444f3d357f6`。只裁定 shortlist 十项：候选 1–3、5–10 新增 **Omni-114～122（均 P1）**；候选 4 只补入开放 **Omni-86**，不新增 ID；其余 29 个候选与动画 census 留原报告。证据 `state/coord-1208-1400-quality/quality-intake.md`、`source-verification.json`。
- 原始 reader／DOM／OCR／PNG artifact 未随报告保留，不继承十项 P0、双读者 4/10、共识、严重度或呈现结论；本轮未重跑浏览器、动画或整步 EVAL，不发固定步级／章级 verdict。新增／合并／关闭／重开 finding **9／1／0／0**；Omni-73、Omni-86 保持开放。
- 总账改为 **449 项、449 唯一 ID：238 开放（P0 11／P1 163／P2 64；有效 236）、3 STALE、208 关闭**，Voxt **72 有效／62 关闭**不变。最新固定整步分仍为 Voxt Ch.19 Step 2 **9/12、20/24、2 内容洞、0 最终显示洞 NO-GO**。处理后的 quality 路径已出队。

## 第二份 Voxt quality 报告源码复核入库（2026-12-08 12:12）

- `state/quality/voxt-1208-1155-followup.md` 基于教程 `83934027`。协调人在同一固定快照逐项对照公开 Voxt `bfa16b7a76c3444b8caa5dff078091a412be8d5c`，候选 1–9 均成立，新增 **Voxt-126～134（均 P1）**；候选 10 只补入开放 **Voxt-04**。与 Voxt-116～125 不是同一组问题。证据 `state/coord-1208-1200-quality/quality-intake.md`、`source-verification.json`。
- 原始 reader／VLM／layout artifact 未提供，不继承严重度、双读者共识、分数或视觉结论；本轮没有重跑浏览器或整步 EVAL，不发固定步级／章级 verdict。新增／关闭／重开 finding **9／0／0**；Voxt-04、Voxt-115 保持开放，Voxt-90 保持关闭。
- 总账改为 **440 项、440 唯一 ID：229 开放（P0 11／P1 154／P2 64；有效 227）、3 STALE、208 关闭**，Voxt **72 有效／62 关闭**。最新固定整步分仍为 Voxt Ch.19 Step 2 **9/12、20/24、2 内容洞、0 最终显示洞 NO-GO**。处理后的 quality 路径已出队。

## Voxt quality 报告源码复核入库（2026-12-08 11:48）

- `state/quality/voxt-1208-1140.md` 基于教程 `83934027`，报告 40 个候选。独立源码复核对照该教程快照与公开 Voxt `origin/main=bfa16b7a76c3444b8caa5dff078091a412be8d5c`，11 个 shortlisted scoped 项中 **10 项成立、1 项因明确范围决定暂留**，新增 **Voxt-116～125（均 P1）**，其余 30 个候选只留原报告。证据 `state/coord-1208-1130-timeout/quality-intake.md`、`source-verification.json`。
- 报告原始 `reader-kimi.md`、`reader-ds.md`、`vlm.json`、`layout.json` 未随保留包提供，不继承报告 P0／P2、双读者共识、6/10、VLM 或布局结论。`speech-recognition-routes` Step 4 的 chunk 边界属已声明范围外，不自行扩章。新增／关闭／重开 finding **10／0／0**；Voxt-44 保持关闭，Voxt-115 保持开放，不发固定步级或章级 verdict。
- 总账改为 **431 项、431 唯一 ID：220 开放（P0 11／P1 145／P2 64；有效 218）、3 STALE、208 关闭**，Voxt **63 有效／62 关闭**。最新固定整步分仍为 Voxt Ch.19 Step 2 **9/12、20/24、2 内容洞、0 最终显示洞 NO-GO**。处理后的 quality 路径已出队，三个队列为空。

## 三线活跃跟进与 k2 恢复调度（2026-12-08 09:14）

- 三个队列为空，`origin/tutorials=6ee0dd60`、upstream `ca3ed927` 与 journal **1934 raw／1934 unique** 均无新增，SHA-256 保持 `4c9b15af62c56a9a8f1021c0c4a4a623277ceae4d40897aa2a870690bfc8bcba`。本轮无归并或固定 verdict，新增／关闭 finding **0／0**；总账保持 **421 项、421 唯一 ID：210 开放（P0 11／P1 135／P2 64；含 2 个并入项，有效开放 208）、3 STALE、208 关闭**。Voxt-115 保持开放，最新固定整步 verdict 仍为 Ch.19 Step 2 **9/12、20/24、2 内容洞、0 最终显示洞 NO-GO**。
- k1 `52997` 锁超龄但 build、transcript 和审计持续更新，最初未停线；09:20 决策轨迹 fallback 正确指出规则无此例外，已停止 run `32071` 并删除旧锁，旧树 **7 条教程 dirty 与 `.bot/out/report.md` 的 UU 状态**全部保留，等自动接续。d 已自动接续为 `48774`，新树干净活跃；k2 旧树保留 **4 条 ML 36 dirty**，内存恢复后已删除 `state/pause-k2`，新进程 `56868` 已于 09:16 在干净新树自动接续。quality `91580` 继续审查 `meeting-live-and-final`，无新报告或 P0 入库。主 checkout **52 条 dirty** 未 pull；无 PPID-1 Chrome。证据 `state/coord-1208-0911-followup/round.md`。
- 09:22 收尾 fetch 归并 d `173faa9c／b8bb152b` 的 **2 个提交、1 份新作者 section**：Inside Voxt 新附录 **Ch.43 `update-checks` 六步**及 Beta 关闭时的过滤条件，只算未审新材料，`ready:false`，作者硬门不转成协调 verdict。journal **1935 raw／1935 unique**，SHA-256 `026dc9d13f6b30652c3e430d0c22ab5e3bc603c935a69ceb7e271cef4cf34824`；最终 `origin/tutorials=b8bb152b`、upstream `ca3ed927`，upstream-only/origin-only **0/1935**。三个队列为空，新增／关闭 finding **0／0**，总账和固定分不变。

## Voxt-115 第六轮修复归并（2026-12-08 09:05）

- 从 `de9a6b8f` 归并 d `6ee0dd60` 的 **1 个提交、1 份完整修订作者 section**：phase 5 让同一张 Card A 进入唯一等待位，phase 6 由更新的 Card B 占住该位并将 Card A 标为 dropped；审计拒斥旧的 Card 1／Card 2 替代例，手机与桌面开抽屉前先验 `02 / 06` 终相。只算 **Voxt-115 第六轮未审修复材料**，作者 470/470 assertions、硬门和 reviewer 结论不转成协调 verdict，视觉项仍 unrun。
- 三个队列为空，本轮无固定 verdict，新增／关闭 finding **0／0**；总账保持 **421 项、421 唯一 ID：210 开放（P0 11／P1 135／P2 64；含 2 个并入项，有效开放 208）、3 STALE、208 关闭**。Voxt-115 保持开放，最新固定整步 verdict 仍为 Ch.19 Step 2 **9/12、20/24、2 内容洞、0 最终显示洞 NO-GO**。journal **1934 raw／1934 unique、19 个 runner 块**，SHA-256 `4c9b15af62c56a9a8f1021c0c4a4a623277ceae4d40897aa2a870690bfc8bcba`；`origin/tutorials=6ee0dd60`、upstream `ca3ed927`，upstream-only/origin-only **0/1933**。证据 `state/coord-1208-0901-followup/round.md`。

## Voxt-115 第五轮修复与 ML 36 前六步归并（2026-12-08 08:58）

- 从 `3535ec9e` 归并 k2 `1aa2334c／de9a6b8f` 与 d `bf6c51ae` 的 **3 个提交、3 份新作者 section**：ML Systems Ch.36 Steps 5–6 分别讲暂停后恢复才释放版本名额、用掉 version 1 的 rollout 配额；Voxt Ch.19 Step 2 第五轮补齐手机「不是追问」、规则限定「本会话」及字体／桌面抽屉门。全部只算未审材料，作者断言、硬门和 reviewer 结论不转成协调 verdict。
- 三个队列为空，本轮无固定 verdict，新增／关闭 finding **0／0**；总账保持 **421 项、421 唯一 ID：210 开放（P0 11／P1 135／P2 64；含 2 个并入项，有效开放 208）、3 STALE、208 关闭**。Voxt-115 保持开放，最新固定整步 verdict 仍为 Ch.19 Step 2 **9/12、20/24、2 内容洞、0 最终显示洞 NO-GO**。journal **1933 raw／1933 unique、19 个 runner 块**，SHA-256 `361af9841a6d97aca97818d9e086fa056a1901dad76455733a46c20c09b7db7f`；`origin/tutorials=de9a6b8f`、upstream `ca3ed927`，upstream-only/origin-only **0/1932**。证据 `state/coord-1208-0851-followup/round.md`。

## Voxt-115 第四轮修复与 ML 36 前四步归并（2026-12-08 08:45）

- 从 `77b67c4c` 归并 d `a3791979` 与 k2 `004f749a／3535ec9e` 的 **3 个提交、3 份新作者 section**：d 将 Ch.19 Step 2 未画的 Try／听写移出舞台与 ARIA，并把规则限定为“这里只留一张”，只算 **Voxt-115 第四轮未审修复材料**；k2 交付 ML Systems Ch.36 Steps 3–4，讲拒绝释放一个 rollout 名额、按 `create_time` 选最老结果，只算未审新内容。作者断言、硬门和 reviewer 结论不转成协调 verdict。
- 三个队列为空，本轮无固定 verdict，新增／关闭 finding **0／0**；总账保持 **421 项、421 唯一 ID：210 开放（P0 11／P1 135／P2 64；含 2 个并入项，有效开放 208）、3 STALE、208 关闭**。Voxt-115 保持开放，最新固定整步 verdict 仍为 Ch.19 Step 2 **9/12、20/24、2 内容洞、0 最终显示洞 NO-GO**。journal **1930 raw／1930 unique、19 个 runner 块**，SHA-256 `e7a0b3a785393c4e1547d51654e810d403bb8ff7acc82025a7b02de621b5525f`；`origin/tutorials=3535ec9e`、upstream `ca3ed927`，upstream-only/origin-only **0/1929**。证据 `state/coord-1208-0841-followup/round.md`。

## Voxt-115 第三轮修复与 ML 36 前两步归并（2026-12-08 08:36）

- 从 `dd833171` 归并 **3 个提交、3 份新作者 section**：d `11749942` 将 Ch.19 Step 2 的等待规则限定到非后续、非 Try 的会话开始路径，只算 **Voxt-115 未审修复材料**；k2 `cae1c75a／77b67c4c` 交付 ML Systems Ch.36 Steps 1–2，只算未审新内容，第二份 section 是补入 Step 2 交付行的全文修订版。作者检查和 reviewer 结论不转成协调 verdict。
- 三个队列为空，本轮无固定 verdict，新增／关闭 finding **0／0**；总账保持 **421 项、421 唯一 ID：210 开放（P0 11／P1 135／P2 64；含 2 个并入项，有效开放 208）、3 STALE、208 关闭**。Voxt-115 保持开放，最新固定整步 verdict 仍为 Ch.19 Step 2 **9/12、20/24、2 内容洞、0 最终显示洞 NO-GO**。journal **1927 raw／1927 unique、19 个 runner 块**，SHA-256 `e7c5bc431ab4cc5b7113d2fcaf99d2b8ffa227f050542c5fae3b2230af1fbf98`；`origin/tutorials=77b67c4c`、upstream `ca3ed927`，upstream-only/origin-only **0/1926**。证据 `state/coord-1208-0831-followup/round.md`。

## 三线活跃跟进（2026-12-08 08:25）

- 三个队列为空，`origin/tutorials=dd833171` 与 upstream `ca3ed927` 均无新增，本轮没有新提交或作者 section 可归并，无固定 verdict，新增／关闭 finding **0／0**。总账保持 **421 项、421 唯一 ID：210 开放（P0 11／P1 135／P2 64；含 2 个并入项，有效开放 208）、3 STALE、208 关闭**；Voxt-115 保持开放，最新固定整步 verdict 仍为 Ch.19 Step 2 **9/12、20/24、2 内容洞、0 最终显示洞 NO-GO**。
- k1 正在新树收尾 **5 条 Ch.3 RequestBinding dirty**，k2 正在推进 ML 36 并保留 **5 条 dirty**，d 正在跑 Ch.19 Step 2 的 **5 条 dirty** 硬门和 reviewer；这些活跃后续均未审，不继承旧 verdict，也不提前关闭 finding。journal 保持 **1924 raw／1924 unique、19 个 runner 块**，SHA-256 `479ccf8afc82d88d150a9569a98241113982a0f579fe17d1bf9845a14cc564d7`。证据 `state/coord-1208-0823-followup/round.md`。

## Voxt-115 三轮修复与 ML 5 Step 2 课程链接归并（2026-12-08 08:16）

- 从 `926b1a5d` 归并 **4 个提交、4 份作者 section**：d `a6790a28／af1edd8c／dd833171` 的 Ch.19 Step 2 初版与两轮修订只算 **Voxt-115 未审修复材料**；k2 `7a674fed` 的 ML 5 Step 2 双语 deep 部署课程链接只算未审材料。四个实际课程 URL 均复测 HTTP 200，但作者／reviewer scoped GO、硬门和断言计数均不转成协调 verdict。
- 三个队列为空，本轮无固定 verdict，新增／关闭 finding **0／0**；总账保持 **421 项、421 唯一 ID：210 开放（P0 11／P1 135／P2 64；含 2 个并入项，有效开放 208）、3 STALE、208 关闭**。Voxt-115 保持开放，最新固定整步 verdict 仍为 Ch.19 Step 2 **9/12、20/24、2 内容洞、0 最终显示洞 NO-GO**。最终 `origin/tutorials=dd833171`、upstream `ca3ed927`，upstream-only/origin-only **0/1923**。证据 `state/coord-1208-0810-followup/round.md`。

## ML Systems Ch.4 Step 5 双语 deep GPU 课程链接定点 GO（2026-12-08 07:35）

- 固定 k2 `bb0027738de7f5c78cf449cedc083a1b99a15e07` 复审 **Ch.4 Step 5 双语 deep「GPU 入门／Introduction to GPU」课程链接范围 GO**；只审 Sources 链接与 drawer，不扩步级或章级 EVAL。queued ancestors `d2d08cbb`、`35cc1592` 仍为未审材料。英中链接、来源行号和两个 HTTP 200 目标正确，第 1 本受保护英文零 diff，`diff --check` 通过。
- 固定 build **114 页**，transcript 双跑同 SHA `b7240474bcf52c8c7fa189a5304133a0a63c6ce865b612a278b8f2e033b6f37b`，readability、deep／zh、英中三宽 mobile 全过。真实浏览器覆盖英中 × 1440／360／390／430 共 **8 entries、failures=[]**；英文桌面与中文 390 px 代表图已实读，变更来源区无裁切或横溢。
- 独立冷读因子 agent API key 无效／未授权而未运行，不声称独立 verdict；协调来源冷读与截图是本次证据。k2 `32077-1` 在 `bb002773` 推送后因 reviewer 字面换行触发 `OutputSchemaError` 而 `rc=1`，属于评审输出基础设施失败，不是教程内容失败；失败行与已审 queue 行已核销。
- 新增／关闭 finding **0／0**，总账保持 **421 项、421 唯一 ID：210 开放（P0 11／P1 135／P2 64；含 2 个并入项，有效开放 208）、3 STALE、208 关闭**。最新固定整步 verdict 仍为 Voxt Ch.19 Step 2 **9/12、20/24、2 内容洞、0 最终显示洞 NO-GO**。verdict 后新推的 `926b1a5d` 只算 ML 4 Step 7 课程链接未审材料，不继承本次 GO。证据 `state/coord-1208-0722-ml04/fixed-review.md`。

## Voxt Ch.19 Step 2 等待机制修复、整步仍 NO-GO（2026-12-08 06:25）

- 固定 d `15bece386c2fbdbae16cb74c50c37418b3539562` 复审 **Ch.19 Step 2 及 Step 1→2→3 接缝：定点 NO-GO，易读 9/12、原十二项 20/24、2 内容洞、0 最终显示洞**。同一张实线 A 卡现在下移进唯一虚线等待位，听写结束且不留卡后浮回原位，身份和内容不变；**Voxt-15 关闭**，Voxt-13 只记 **Ch.19 Step 2 机制子项完成**，Ch.19 其余步与 Ch.20 保持开放，不扩全章。
- 末相仍只写 `a newer one takes its place`，没有让新卡替换 A；`a Try in Settings clears it` 首次出现却没解释试什么、在哪试。新增 **Voxt-115（P1）**记录这两个内容洞；易读为 R1=1、R2=0、R3=0、R4／R5／R6=2，原十二项 #2=0、#4=1、#6=1，其余九项各 2。
- 固定 build **114 页**，Ch.19 transcript 双跑同 SHA `30e185f40c15b07430d11fe5bc71bd8cff84dab6a37794ea881bc7233b2e25ab` 且零 diff，目标 readability、deep／zh、英中三宽 mobile 全过。三步动画审计 **42＋36＋36 states、failures=[]**；独立 Step 2 探针 **24 stage＋4 deep states、failures=[]**，坐标与虚线槽数量证明 `0→174/146→0` 和 `0→1→1→0`。pinned `session_answer.go:275-296` 与 `CHANGELOG.md:518` 引用已核对。证据 `state/coord-1208-0610-voxt/review/fixed-review.md`。
- 已审 d queue 行出队，`hmz-failed` 与 `quality-pending` 为空。新增／关闭 finding **1／1**，总账改为 **421 项、421 唯一 ID：210 开放（P0 11／P1 135／P2 64；含 2 个并入项，有效开放 208）、3 STALE、208 关闭**，Voxt 表 **53 有效／62 关闭**。verdict 后归并 `3dc5ce68／97f63858／1d2ed9e8／d4b8e2db／c8e7235d／5cded432／1ee12c59` 的 **7 个提交、6 份新作者 section**，只算未审材料。journal 保留全部 **1,937 个唯一 section** 并新增六份，去重后为 **1943 raw／1943 unique**，SHA-256 `1b6a3327e9a3c949bbb8fc66393f94f8ad7da12ed72b8595703b3a33084a3357`。最终 `origin/tutorials=1ee12c59`、upstream `ca3ed927`，upstream-only/origin-only **0/1909**；范围 `diff --check` 通过，第 1 本受保护英文零 diff。

## Voxt Ch.3 Step 2 可访问性修复定点 GO、Voxt-114 关闭（2026-12-08 05:50）

- 固定 d `4cc4ee7711925008b812a500499840c4061bc90c`（含 `ea38c370`）复审 **Ch.3 Step 2 及 Step 1→2→3 接缝：定点 GO，易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞、0 个剩余 scoped 可访问性缺陷**，**Voxt-114 关闭**，不扩全章。英中 ARIA 现与可见舞台一致描述三个时刻及 `18／30／42`，不再出现第四时刻或 `54`；transcript 与上一固定复审逐字节相同，已通过的声道平均、算术和接缝不倒改。
- 固定 build **114 页**，Ch.3 transcript 双跑同 SHA `3451736601624c44bedc5f02ea68e7c52b644e96ae68b93142e8b90f93006628` 且零 diff，目标 readability、deep／zh、英中三宽 mobile 全过。十组入口均在终相 `3／3` 采集，可见数字严格为 `[12,20,28,24,40,56,18,30,42]`，**140/140 assertions、failures=[]**；协调实读双语桌面与英文手机代表图。作者早先 `150/150` 的报告计数不继承，以当前加严脚本的 **140** 条为准。证据 `state/coord-1208-0540-voxt/review/fixed-review.md`。
- 已审 d queue 行出队，`hmz-failed` 与 `quality-pending` 为空。新增／关闭 finding **0／1**，总账改为 **420 项、420 唯一 ID：210 开放（P0 11／P1 135／P2 64；含 2 个并入项，有效开放 208）、3 STALE、207 关闭**，Voxt 表 **53 有效／61 关闭**。归并 d 两份已审作者 section 和一条真实 runner 标记；verdict 后新推的 `15bece38` 只算 **Voxt-13／15 Ch.19 Step 2 未审材料**，作者硬门不转成协调 verdict，不提前关闭 finding。journal 保留全部 **1,935 个唯一 section**，去重并补收最新作者段后为 **1935 raw／1935 unique**，SHA-256 `f0a4902344758562271e72e161f572fc06faa8715c635a38b4e4d60f003c7f43`。最终 `origin/tutorials=15bece38`、upstream `ca3ed927`，upstream-only/origin-only **0/1902**；范围 `diff --check` 通过，第 1 本受保护英文零 diff。

## ML 4／27／29 课程链接与 Omni Ch.6 Step 2 定点复审（2026-12-08 05:34）

- 固定 k2 `baf4b9ac`（queued `baf4b9ac／76a96175／fad15f34／ed46ef3d`）复审 **ML Systems Ch.4／27／29 双语 deep 课程链接：范围 GO**。两个课程 URL 均 HTTP 200，22 条新增链接的语言、章名、编码和原行号正确；build **114 页**，三章 transcript 各双跑同 SHA，readability／deep／zh／英中 mobile 全过，**44 entries、failures=[]**。只覆盖链接及 drawer，不扩为步级或章级 EVAL GO，不新增／关闭 finding。
- 固定 k1 `8b96df45` 复审 **Omni Ch.6 Step 2 及 Step 1→2→3 接缝：定点 NO-GO，易读 12/12、原十二项 22/24、1 内容洞、0 最终显示洞**。逐轮产出、C 独立 prefill、row 身份和双重准入已上演，**Omni-96 关闭**；中文手机终相把 `C prompt 3→4` 并入「第 1 轮」，与相邻第 2 轮及独立 prefill 顺序不清，新增 **Omni-113（P1）**，不扩全章。正确固定 build **114 页**、transcript 双跑同 SHA、目标静态门全过；**26 entries、66 stage＋8 deep states、failures=[]**，独立 reviewer 因 API key 未运行，由协调直接复核来源和冷读。
- 两个已审 queue 行及 k1／k2 两条 reviewer `OutputSchemaError` 失败行核销；失败发生在成功推送后，不算教程回归。新增／关闭 finding **1／1**，总账改为 **420 项、420 唯一 ID：211 开放（P0 11／P1 136／P2 64；含 2 个并入项，有效开放 209）、3 STALE、206 关闭**，Voxt 表 **54 有效／60 关闭**。证据 `state/coord-1208-0510-followup/fixed-review.md`。

## ML 27 课程链接与 Voxt Ch.12 公式折行归并（2026-12-08 05:07）

- 从 `fa9eca94` 归并 k2 `fad15f34／76a96175` 与 d `00551564` 的 **3 个提交、2 份新作者 section**：ML Systems Ch.27 Steps 1／2／3／7 双语 deep 补「Scaling Out／横向扩展」链接并保留原行号，中文 URL 正确编码；两个 URL 本轮复测均 HTTP 200。Ch.12 双语 deep 四个公式恢复块级显示，长公式分别折成两行／三行以消除 360 px 横溢。全部只算未审材料，作者 32-cell drawer 检查、20/20 非视觉项和 reviewer scoped GO 不转成协调 verdict；视觉项仍为 unrun。
- 三个队列均无实际条目，本轮无固定 verdict，新增／关闭 finding **0／0**；总账保持 **419 项、419 唯一 ID：211 开放（P0 11／P1 136／P2 64；含 2 个并入项，有效开放 209）、3 STALE、205 关闭**，Voxt 表 **54 有效／60 关闭**，各定点 verdict 不变。
- journal 保留已验证 **997-section** 基座并只追加两份新段，其余 **997 个 section** 原样保留；现 **999 raw／999 unique full sections**，SHA-256 `35fac7f627a7e6e18d897ca72f113cedeb410850a437fc72ec65a13113ca50b2`。最终 `origin/tutorials=76a96175`、upstream `ca3ed927`，upstream-only/origin-only **0/1897**；范围 `diff --check` 通过，第 1 本受保护英文正文零 diff。最新回归仍只有 `exit 13`，无具体布局失败行，不另立教程 finding。证据 `state/coord-1208-0500-followup/round.md`。

## ML 4 课程链接与 Voxt Ch.12 证据口径归并（2026-12-08 04:47）

- 从 `1953b330` 归并 k2 `ed46ef3d` 与 d `fa9eca94` 的 **2 个提交、2 份新作者 section，并同步 04:35 作者 section 的更正版**：ML Systems Ch.4 Step 1 双语 deep 补 zero-to-sglang「Scaling Out／横向扩展」链接，两个 URL 均复测 HTTP 200；Ch.12 补报 56-cell drawer 与 KaTeX 后代 containment，把作者视觉 R6／#4／#5 和最终洞计数改记 **unrun**。全部只算未审材料，作者检查、20/20 非视觉项和 reviewer scoped GO 不转成协调 verdict。
- 三个队列均无实际条目，本轮无固定 verdict，新增／关闭 finding **0／0**；总账保持 **419 项、419 唯一 ID：211 开放（P0 11／P1 136／P2 64；含 2 个并入项，有效开放 209）、3 STALE、205 关闭**，Voxt 表 **54 有效／60 关闭**，各定点 verdict 不变。
- journal 保留已验证 **995-section** 基座，替换 04:35 的更正版并只追加 04:40、04:55 两份新段，其余 **994 个 section** 原样保留；现 **997 raw／997 unique full sections**，SHA-256 `796a2ba07c0bf04ed58dd449ec035e0981cf1bc741e43906fb844154bac4e4f9`。最终 `origin/tutorials=fa9eca94`、upstream `ca3ed927`，upstream-only/origin-only **0/1894**；范围 `diff --check` 通过，第 1 本受保护英文正文零 diff。最新回归仍只有 `exit 13`，无具体布局失败行，不另立教程 finding。证据 `state/coord-1208-0440-followup/round.md`。

## Voxt Ch.12 常量与证据门后续归并（2026-12-08 04:38）

- 从 `97b3113a` 归并 d `1953b330` 的 **1 个提交、1 份新作者 section，并同步 04:05 作者 section 的更新版**：Ch.12 Steps 1／3 触碰的速率、时长、容量与 WAV 字符串改由共享常量插值，新增 12 cells／24 states 的早晚两相 DOM 断言、负控和 35 cells 抽屉检查，只算该章未审后续材料。作者 12/12、24/24、DOM 冷读和 reviewer GO 不转成协调 verdict，finding 不提前关闭。
- 三个队列为空，本轮无固定 verdict，新增／关闭 finding **0／0**；总账保持 **419 项、419 唯一 ID：211 开放（P0 11／P1 136／P2 64；含 2 个并入项，有效开放 209）、3 STALE、205 关闭**，Voxt 表 **54 有效／60 关闭**，各定点 verdict 不变。
- journal 保留已验证 **994-section** 基座，替换 04:05 的更新版并只追加 04:35 新段，现 **995 raw／995 unique full sections**，SHA-256 `f81cc8cad38f4cf5ec0ce62739a15578d1a54e44f47eed24ef8e974cfb7a02cc`。最终 `origin/tutorials=1953b330`、upstream `ca3ed927`，upstream-only/origin-only **0/1892**；范围 `diff --check` 通过，第 1 本受保护英文正文零 diff。最新回归仍只有 `exit 13`，无具体布局失败行，不另立教程 finding。证据 `state/coord-1208-0430-followup/round.md`。

## Omni-95 与 Voxt Ch.12 后续未审材料归并（2026-12-08 04:14）

- 从 `acb87ec6` 归并 k1 `dc06d26a` 与 d `97b3113a` 的 **2 个提交、2 个作者 section**：Omni Ch.6 Step 3 对照出厂 cap 1 的三次 `encode_one` 与教学 cap 4＋hook 的一次 `encode_batch`，只算 **Omni-95 未审修复材料**；Voxt Ch.12 的 16,000 samples/s × 2 B = 32,000 B/s 改用共享常量插值，只算该步未审后续材料。作者评分、DOM 冷读和 reviewer GO 均不转成协调 verdict，finding 不提前关闭。
- 三个队列为空，本轮无固定 verdict，新增／关闭 finding **0／0**；总账保持 **419 项、419 唯一 ID：211 开放（P0 11／P1 136／P2 64；含 2 个并入项，有效开放 209）、3 STALE、205 关闭**，Voxt 表 **54 有效／60 关闭**，各定点 verdict 不变。
- journal 保留已验证 **992-section** 前缀并只追加两份作者 section，现 **994 raw／994 unique full sections**，SHA-256 `1b5504d03e52181b00d9cb7e86b2643d065addcd393dc1009212fe713835fe0e`。最终 `origin/tutorials=97b3113a`、upstream `ca3ed927`，upstream-only/origin-only **0/1891**；范围 `diff --check` 通过，第 1 本受保护英文正文零 diff。最新回归仍只有 `exit 13`，无具体布局失败行，不另立教程 finding。证据 `state/coord-1208-0410-followup/round.md`。

## Voxt Ch.3／10 定点复审、Voxt-112／113 关闭与 Voxt-114 新增（2026-12-08 03:58）

- 固定 d `3f843f66549c554d91f58432ae7c7011a560a504`，只审 **Ch.3 Step 2 与 Step 1→2→3 接缝、Ch.10 Steps 9／10 与 Step 8→9→10→11 接缝**，不扩全章。Ch.3 Step 2 **NO-GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞、1 个可访问性缺陷**；Ch.10 Steps 9／10 各 **GO：12/12、24/24、0 内容洞、0 最终显示洞**。**Voxt-112／113 关闭**，Voxt-90 的历史 verdict 不重开。
- 新增 **Voxt-114（P1）**：Ch.3 Step 2 双语 ARIA 仍描述四个时刻与 `18／30／42／54`，可见舞台只有三个时刻、止于 `42`；英中桌面与 360／390／430 px、direct／previous 共 **10 组**全部复现。可见机制、算术和接缝已通过，只需让 accessible name 与画面使用同一组值并加直接断言。证据 `state/coord-1208-0320-voxt/review/fixed-review.md`。
- 固定 build **114 页**，Ch.3／10 transcript 各双跑同 SHA 且零 diff；目标 readability、deep／zh、英中三宽 mobile 全过。修正后的审计 **30 stage entries／100 stage states、36 seam states、24 deep states**，仅有上述 **10 个 ARIA 失败**，Ch.10 `maxDeepOverflow=0`。独立 reviewer 因 `Invalid or unauthorized API key` 未运行，协调完成来源与视觉冷读，不声称独立评审通过。
- 两个已审 d queue 行出队；新增／关闭 finding **1／2**，总账改为 **419 项、419 唯一 ID：211 开放（P0 11／P1 136／P2 64）、3 STALE、205 关闭**，Voxt 表 **54 有效／60 关闭**。`state/hmz-failed` 三行核销：d 03:40 是写线 reviewer NO-GO 后的返工，不能转成协调 verdict；03:50 的 k1／k2 是误手动启动、无写作 session 的启动失败。
- verdict 后从 `2fa4822c` 归并至 `acb87ec6` 共 **7 个提交、6 个新作者 section 与 Ch.3 初版 section 更新版**。`29b14c44／a4166df1` 的 ML 35 Steps 2／3、`acb87ec6` 的 Step 2 手机间距、`03857fde` 的 **Omni-94** 修复、`b18801ef` 的 Voxt Ch.12 Step 3 均只算未审材料，不继承本次 verdict，相关 finding 不提前关闭。journal 恢复已验证 **982-section** 前缀，只追加七份作者 section 与三条真实 runner 标记，现 **992 raw／992 unique full sections**，SHA-256 `d41bd2068d0f36ce44898a7d4197fa5bd102e16b55bb62a84b8896bc958091dc`；931 份重排历史 section 未再追加。最终 `origin/tutorials=acb87ec6`、upstream `ca3ed927`，upstream-only/origin-only **0/1889**。

## Omni Ch.6 Step 8 定点 NO-GO、Omni-93 关闭、Omni-112 新增（2026-12-08 03:12）

- 固定 k1 最新 queued head `384c2da846940e2de6c94ad1bb0a9abac268774f`（旧 head `b5decef4` 不单独复审），只审 **Omni Ch.6 Step 8 与 Step 7→8 接缝**：**定点 NO-GO，易读 9/12、原十二项 24/24、0 内容洞、0 最终显示洞**，不扩全章。R2=0：同一步首次引入 `poll`、HTTP body `frame`、`Pending`、`EOF`、`Q`、`DirectResponseBody`、`body pump`，超过新词 ≤1；R6=1：桌面 `panel.active` 只写 data attribute，面板 fill／stroke／stroke-width 不随 active 改变，当前变化面板没有高亮。
- **Omni-93 关闭**：pinned `sglang-omni@21a6d229` 的 `response_body.rs:75-101` 与 `http_relay/mod.rs` 支持 direct 每次下游 poll 对应一次内部 poll、无 body pump／应用队列；固定图演 direct 暂停 **0 polls／Q0**、明确标为假设的 pump 暂停 **3 polls／peak Q2**，随后 Q2→1→0，双方最终 4 polls、3 帧、EOF，租约释放与缓冲边界也有出处。旧内容缺口已补齐，不因新易读问题继续挂旧项。新增 **Omni-112（P1）**，只要求拆／前移术语并给桌面当前面板高亮，保留已核对的机制与数字。
- 固定 build **114 页**；transcript 两次生成同 SHA `16a7aac0…48f59`、零 diff；目标 readability／deep／zh、英文整章 mobile、中文 Step 8 mobile 全过。修正后的独立矩阵 **12 entries、132 stage＋4 seam＋8 deep states、failures=[]**，最低可见 SVG **10.760216 CSS px**，主控件最大越出 **−13.609375 CSS px**；双语桌面／手机代表图、终相、接缝和 drawer 实读无显示洞。初版审计 180 个失败均为等待 `?step=8` 水合、错误 queue 期望、手机脚注措辞、错误下一章 slug 和 deep 打开方式造成的 stale-harness 结果，修正后全量重跑通过，不记教程 finding。证据 `state/coord-1208-0240-merge/review/fixed-review.md`。
- 已审 k1 queue 行出队。verdict 后归并 d `af5d44f6／2fa4822c` 的 **2 个提交、1 个新作者 section**：Voxt Ch.3 新增 Step 2，把示例双声道 48,000/s 混成一路、重采样到 16,000/s，并推出 100 ms 为 1,600 samples，只算未审新内容；作者机械门与未目检声明不转成协调 verdict。d 最新 head `2fa4822c` 已入队，留下一轮固定复审。本次新增／关闭 finding **1／1**，总账改为 **418 项、418 唯一 ID：212 开放（P0 11／P1 136／P2 65）、3 STALE、203 关闭**；Voxt 表 **55 有效／58 关闭** 不变，Omni-73／111 保持开放。runner 再次重复追加累计报告后，journal 恢复已验证 980-section 前缀，保留 d 03:02 runner 标记并只追加新作者 section，现 **982 raw／982 unique full sections**，SHA-256 `2225c9aae0591beccc3ea6bdae7d13e137bcc0c50612fd5fccd995dbc23183f3`；最终 `origin/tutorials=2fa4822c`、upstream `ca3ed927`，upstream-only/origin-only **0/1882**。

## ML 26 与 Voxt Ch.42 后续未审材料归并、d 自动接续（2026-12-08 02:25）

- 从 `4ee667e3` 归并 k2 `421e26ea` 与 d `dbc05e3c` 的 **2 个提交、1 个新唯一作者 section**：ML 26 分开缓存项符号与名字并点明 XGrammar 默认后端；Ch.42 修正状态机、圆点逻辑、涂序、中文标签、深讲对齐和章节整合。全部只算未审材料，作者检查与矩阵不转成协调 verdict。journal 追加 d 02:24 section 后为 **976 raw／976 unique full sections**，SHA-256 `20828650f830b173fcdc67660fa125b9d028451dfa0824d05a524153e719eb7e`。
- 三个队列为空，本轮无固定 verdict，新增／关闭 finding **0／0**。总账保持 **417 项、417 唯一 ID：212 开放（P0 11／P1 136／P2 65）、3 STALE、202 关闭**，Voxt 表 **55 有效／58 关闭**；各定点 verdict 不变，最大 upstream 差距仍为 CH-01／CH-41。
- 最终 `origin/tutorials=dbc05e3c`、upstream `ca3ed927`，upstream-only/origin-only **0/1876**；范围 `diff --check` 通过，第 1 本受保护英文正文零 diff。k1 `5510` 续写 **Omni-93 Ch.6 Step 8** 并保留未提交改动；k2 `29470` 收尾 ML 26 动态缓存审计后取最老合格 ML 项，保留 **6 条 dirty**，两线活跃未停。d `20008` 已推 `dbc05e3c` 后因超过 90 分钟由 autoloop 停止，干净树由 runner 回收，排定 **02:28:59 自动重试**，下一 run 修 **Voxt-113→Voxt-112** 并避开 Ch.42 已推未审后续。quality 暂停，主 checkout **54 条 dirty** 未 pull、未修改。
- `hmz-prune` 删除 0；112 棵超三小时旧 Git 树无干净且无未推提交者。活跃写线与后台回归资源保留，无 PPID-1 Chrome。内存空闲 **77%**、内部盘余 **245 GiB**、`hmz-work` 实际占用 **156 GiB**。本轮未跑固定 EVAL、真实 Voxt／模型／GPU、全站回归、辅助技术、实际儿童冷读或主人最终视觉验收。证据 `state/coord-1208-0220-unblock/`。

## Voxt Ch.29／42、Omni-111 与 ML 26 未审材料归并、三线续作（2026-12-08 02:11）

- 从 `07b4ee30` 归并 d `4ede3ddd／4ee667e3`、k1 `b5decef4` 与 k2 `d987a66c` 的 **4 个提交、4 个作者 section**：d 加严 Ch.29 截图断言并把本章改回 `ready:false`，随后新增 Ch.42 `app-notices` 四步草稿；k1 收紧 Omni Ch.5 Step 7 的手机图高与 KV 卡布局；k2 新增 ML 26 Step 5，对照默认 miss 报错与启用动态编译后的单次构建。全部只算未审材料，作者分数和 reviewer GO 不转成协调 verdict，**Omni-111 保持开放**，Ch.29／42 的视觉项仍未审。
- 三个队列为空，本轮无固定 verdict，新增／关闭 finding **0／0**。总账保持 **417 项、417 唯一 ID：212 开放（P0 11／P1 136／P2 65）、3 STALE、202 关闭**，Voxt 表 **55 有效／58 关闭**；各定点 verdict 不变，最大 upstream 差距仍为 CH-01／CH-41。
- journal 从验证后的 **971-section** 基座精确追加四个唯一作者 section，现 **975 raw／975 unique full sections**，SHA-256 `458960191376fc62358270cba297b38761c9ca728f210834928a0e4b9c281ff5`。最终 `origin/tutorials=4ee667e3`、upstream `ca3ed927`，upstream-only/origin-only **0/1874**；范围 `diff --check` 通过，第 1 本受保护英文正文零 diff。
- d `20008` 已推 `4ee667e3`，当前树干净且 reviewer 活跃；收尾后先修 **Voxt-113→Voxt-112**。k1 `5510` 已推 `b5decef4`，当前续写 **Omni-93 Ch.6 Step 8** 并保留 **5 条 dirty**。k2 `29470` 已解决 rebase 冲突、推送 `d987a66c`，当前树干净，下一单元取最老合格 ML 项。三线均未停或清锁，quality 暂停，主 checkout **54 条 dirty** 未 pull、未修改。
- `hmz-prune` 删除 0；活跃写线资源保留，无 PPID-1 headless Chrome。内存空闲 **70%**、内部盘余 **245 GiB**。本轮未跑固定 EVAL、真实 Voxt／模型／GPU、全站回归、辅助技术、实际儿童冷读或主人最终视觉验收。证据 `state/coord-1208-0200-unblock/`。

## Voxt Ch.29 Step 1 未审材料归并、k1 超龄接续（2026-12-08 01:47）

- 从 `e7e4be77` 归并 d `4ade7dad／07b4ee30` 的 **2 个提交、2 个作者 section**：Ch.29 Step 1 终相保留圆点、会话 Start→Stop 与会议 Start 不变三项事实，并改副标题措辞；后续 report-only 提交把 R6／#4／#5 改记 **unrun**，22 张截图和 7B VLM 初检只算旁证，不算视觉通过。全部只算 **Ch.29 未审材料**，作者检查不转成协调 verdict。
- 三个队列为空，本轮无固定 verdict，新增／关闭 finding **0／0**。总账保持 **417 项、417 唯一 ID：212 开放（P0 11／P1 136／P2 65）、3 STALE、202 关闭**，Voxt 表 **55 有效／58 关闭**；各定点 verdict 不变，最大 upstream 差距仍为 CH-01／CH-41。
- journal 从验证后的 **969-section** 基座追加两个唯一作者 section，现 **971 raw／971 unique full sections**，SHA-256 `170bd1b2db5d632b49a9ef5d8f0ce9654dcefe764268a42bd7a6dca2f7e64b10`。最终 `origin/tutorials=07b4ee30`、upstream `ca3ed927`，upstream-only/origin-only **0/1870**；范围 `diff --check` 通过，第 1 本受保护英文正文零 diff。
- 超龄 k1 `4162` 已停止，旧树 **7 条 tracked dirty＋未跟踪 `http:/`** 全保留；新 run `5510`（autoloop `32017`）在新树活跃，最终核查保留 **2 条 Omni-111 dirty**（组件与 transcript README）。d 已推 `4ade7dad／07b4ee30`，最终核查保留 **1 条 transcript README dirty** 且写线活跃；k2 保留 **6 条 ML 26 dirty** 且活跃。quality 暂停，主 checkout **54 条 dirty** 未 pull、未修改。
- 无连接的旧 k1 4845 与旧 k2 4840 server 已停，活跃 k2 4846 与回归 4329 保留，无 PPID-1 Chrome。内存空闲 **33%**、内部盘余 **246 GiB**、`hmz-work` **124 GiB**。本轮未跑固定 EVAL、真实 Voxt／模型／GPU、全站回归、辅助技术、实际儿童冷读或主人最终视觉验收。证据 `state/coord-1208-0140-merge/`。

## Voxt Ch.10 Steps 1／9／10 定点复审、Voxt-112／113 新增（2026-12-08 01:25）

- 固定 d `68fc323c697b159b82e068271cebf42618a7c4f2`（ queued commits `81e223f4…68fc323c`），只审 **Inside Voxt Ch.10 Steps 1、9、10 与 Step 8→9→10→11 接缝**：**Step 1 定点 GO（12/12、24/24、0 内容洞、0 最终显示洞）；Step 9 定点 NO-GO（12/12、24/24、0 内容洞、1 显示洞）；Step 10 定点 NO-GO（11/12、23/24、1 个 P1 内容洞并有 1 个 P2 措辞问题、0 显示洞）**。不审 Ch.33，不扩全章。
- 旧的无独立 ID 的 **Step 1 可感比较 P2 子项关闭**：`115.2 MB`、`≈29 phone photos` 均由常量推导，白话解释 decoded 并指向 Step 2 的字节计算；4 MB 照片基数放进明确标为图外的推导。新增 **Voxt-112（P2）**：英文 360 px Step 9 drawer `client/scroll=360/383`，表格右列来源路径被裁 **23 CSS px**。新增 **Voxt-113（P1）**：Step 10 把 pinned `transcribe_socket.go:64-80` 对同一 `core.LogEntry` 的警告级别修改误写成「多一行警告」；同时把 `no text`／「不含文字」收窄为 `no transcript`／「不含识别出的文字」，避免与可见英文状态日志冲突。
- 固定 build **113 页**、preview transcript 两次零 diff、目标 readability／deep／zh 与英中三宽 mobile 全过。独立 Steps 6–11 审计 **18 runs、failures=[]**；drawer **24 runs 中 23 过**，仅上述英文 360 px Step 9 失败。Steps 9／10 机制脚本的其余 FAIL 都在找不存在的 `output:`／`writes:` chips，实际三相与卡片由独立审计和截图证实，裁为 stale-selector harness 问题，不记教程 finding。证据 `state/coord-1208-0041-merge/d-68fc-review/fixed-review.md`。
- 已审 d queue 行出队。本次 d 复审新增／关闭 finding **2／0**；连同上一项 k1 复审，本轮合计 **2 个固定复审事件、3／0**。总账改为 **417 项、417 唯一 ID：212 开放（P0 11／P1 136／P2 65）、3 STALE、202 关闭**；Voxt 表 **55 有效／58 关闭**。Voxt-90 的固定 `56d49d32` verdict 保留为历史，不重开、不由后续提交继承；Voxt-99 保持开放。verdict 后 d `195af0ed／068a9ae7` 的 Ch.29 字号与记录提交只归并为未审材料，无 journal 新 section。
- verdict 后 k1 `e7e4be77` 的 Ch.6 Step 5 三轮 streaming readiness 与手机同屏只算 **Omni-92／100 未审材料**，两项 finding 保持开放，不继承 Ch.5 Step 7 的 verdict。journal 恢复验证后的 **966-section** 快照，保留两条真实 runner 结束标记并追加该作者 section，最终 **969 raw／969 unique full sections**，SHA-256 `3fba9ec94cbc663e3cb5c6d63ea3da6a8113c1429e672d5dbd94f80727f278b4`；最终 `origin/tutorials=e7e4be77`、upstream `ca3ed927`，upstream-only/origin-only **0/1868**。

## Omni Ch.5 Step 7 定点 NO-GO、Omni-111 新增（2026-12-08 01:15）

- 固定 k1 `2f38a61147bfc4847806cb374eb5e3cc50975c83`，只审 **Omni Ch.5 Step 7 与 Step 6→7→Ch.6 Step 1 接缝**：**定点 NO-GO，易读 12/12、原十二项 24/24、0 内容洞、1 最终显示洞**。英文 390×844 的直接入口与前步入口均把主控件底边放到 **850.546875**，低于 viewport **6.546875 CSS px**；新增 **Omni-111（P2）**。Omni-73 保持开放，不扩全章。
- 固定 build **113 页**，transcript 零 diff，目标 readability／deep／zh、桌面与中文手机审计通过。独立矩阵 **8 stage runs／64 states**，两种英文手机入口失败，其余六组通过；**8 deep runs** 与 **4 个双语接缝 runs** 全过。普通英文 mobile 的 `no layout breaks` 不覆盖首屏纵向预算。证据 `state/coord-1208-0041-merge/k1-2f38-review/independent/verdict.md`。
- 已审 k1 queue 行出队，d 行继续留审。新增／关闭 finding **1／0**，总账改为 **415 项、415 唯一 ID：210 开放（P0 11／P1 135／P2 64）、3 STALE、202 关闭**。独立 d reviewer 因 `Invalid or unauthorized API key` 未运行，协调直接复审，不把基础设施失败记成教程结果。

## Voxt Ch.10 Step 1 未审材料归并、三线续作（2026-12-08 00:22）

- 从 `81e223f4` 归并 d `ffb1380e／21e3192b` 的 **2 个提交、1 个作者 section 的初版与更新版**：Ch.10 Step 1 把 `115.2 MB` 改由常量推导并补 `≈ 29 phone photos`，同步双语 deep、transcript、中文手机与 aria，同时纠正上一轮 caption 回归来源记录。只算该步 P2 的**未审修复材料**，作者硬门、文本冷读与 11/12、24/24 自评分不转成协调 verdict，finding 保持开放。
- 三个队列为空，本轮无固定 verdict、新增／关闭 finding **0／0**；逐表复算总账保持 **414 项、414 唯一 ID：209 开放（P0 11／P1 135／P2 63）、3 STALE、202 关闭**。最新固定 verdict 仍为 ML Systems Ch.24 Step 7 **12/12、24/24、0 内容洞、0 最终显示洞 GO**，ML-140／141 保持开放。
- journal 从验证后的 **960-section** 基座依次追加同一作者 section 的初版与更新版，现 **962 raw／962 unique full sections**，SHA-256 `554871403238a847f62072045a1d8d681a642f69c6caca72bb3703ffe9fbc245`。最终 `origin/tutorials=21e3192b`、upstream `ca3ed927`，upstream-only/origin-only **0/1861**；范围 `diff --check` 通过，第 1 本受保护英文正文零 diff。最大 upstream 差距仍为 CH-01／CH-41。
- k2 `31987` 虽超 50 分钟，但 stderr 与 ML-141 审计持续更新，未停线或清锁；k1 保留 **7 条 Omni Ch.5／transcript dirty**，k2 保留 **5 条 ML-141 dirty**，d 已推 `21e3192b` 且当前干净，三线均活跃。quality 暂停，主 checkout **54 条 dirty** 未 pull、未修改。
- 无连接的旧 d 4450 与旧 k1 4843 server 已停；活跃写线和回归 4329 资源保留，无 PPID-1 Chrome，`hmz-prune` 删除 0。内存空闲 **67%**、内部盘余 **246 GiB**、`hmz-work` **122 GiB**。最新回归仍只有 `exit 13`，无具体布局失败行。

## Voxt-99 与 Ch.10 caption 未审材料归并、k1 超龄接续（2026-12-08 00:12）

- 从 `e45bafea` 归并 d `ad7b0071／81e223f4` 的 **2 个提交、2 个作者 section**。`ad7b0071` 只算 **Voxt-99 未审修复材料**，Ch.33 `ready:false` 不变；`81e223f4` 的 Ch.10 Steps 9／10 英文 caption 词数修复只算未审材料，既有固定 verdict 不倒改。作者机械门与写线内结论不转成协调 verdict。
- 三个队列为空，本轮无固定 verdict、新增／关闭 finding **0／0**；逐表复算总账保持 **414 项、414 唯一 ID：209 开放（P0 11／P1 135／P2 63）、3 STALE、202 关闭**。最新固定 verdict 仍为 ML Systems Ch.24 Step 7 **12/12、24/24、0 内容洞、0 最终显示洞 GO**，ML-140／141 保持开放。
- journal 从验证后的 **958-section** 基座追加两个唯一作者 section，现 **960 raw／960 unique full sections**，SHA-256 `f05985e3a6b2d7569d84e15b47d028e441729664f7fae86267cb8d115a1f4741`。最终 `origin/tutorials=81e223f4`、upstream `ca3ed927`，upstream-only/origin-only **0/1859**；范围 `diff --check` 通过，第 1 本受保护英文正文零 diff。
- 超龄 k1 `31982` 已停止，旧树 `ls-k1-1207-230136` 的 **8 条 Ch.4／transcript dirty 与未跟踪 `http:/`** 全保留；00:04 新树 `ls-k1-1208-000411` 自动接续且干净活跃。k2 `31987` 保留 **6 条 Ch.25 dirty** 且活跃；d `31974-2` 已推 `81e223f4`、当前干净且活跃。quality 暂停，主 checkout **54 条 dirty** 未 pull、未修改。
- 活跃写线与回归 4329 资源保留，无 PPID-1 Chrome；最新回归仍只有 `exit 13`，无具体布局失败行。内部盘余 **247 GiB**，`hmz-work` **123 GiB**。

## Voxt-99 后续作者材料归并、三线续作（2026-12-07 22:45）

- 从 `52949069` 归并 d `12d6a73a` 的 **1 个提交、1 个作者 section**：Ch.33 Step 5 中文正文与评分卡补齐「每页从数据库读 500 条」，以及作者补跑的硬门和 27 runs／40 drawers 审计，只算 **Voxt-99 未审修复材料**；本章 `ready:false` 不变。作者检查不转成协调 verdict；三个队列为空，本轮无固定 verdict、新增／关闭 finding **0／0**。
- 逐表复算总账保持 **414 项、414 唯一 ID：210 开放（P0 11／P1 136／P2 63）、3 STALE、201 关闭**，其中排除两个并入项后的有效开放为 **208**；Voxt 表 **53 有效／58 关闭**。最新固定 verdict 仍为 `e48ea112` 的 ML Systems Ch.24 Step 3 **11/12、22/24、2 内容洞、0 最终显示洞 NO-GO**，最大 upstream 差距仍为 CH-01／CH-41。
- journal 从验证后的 951-section 基座追加 d 的 22:33 section 一次，旧 section 全部按序保留，现 **952 raw／952 unique full sections**，SHA-256 `de2b46ff689cc3a916f0ddd79cc2829a63471952f8d972f28743aa7c21d764e9`。最终 `origin/tutorials=12d6a73a`、upstream `ca3ed927`，upstream-only/origin-only **0/1851**；范围 `diff --check` 通过，第 1 本受保护英文正文零 diff。
- k1 `31969` 活跃并保留 **7 条 Omni Ch.3 dirty**；d `31974` 已推 `12d6a73a`，保留 **4 条 Ch.33 后续 dirty** 且活跃；k2 `31975` 活跃并保留 **7 条 Ch.24 Step 6 后续 dirty**（含未跟踪 `http:/`），所有现场不搬写、不覆盖。quality 暂停，主 checkout **54 条 dirty** 未 pull、未修改。
- 活跃 k1 4842、k2 4840 与 d 4350 server 保留；`hmz-prune` 删除 0，无 PPID-1 Chrome。内存空闲 **74%**、内部盘余 **245 GiB**。本轮未跑固定 EVAL、真实 Voxt／tokenizer／训练／GPU、全站回归、辅助技术、实际儿童冷读或主人最终视觉验收。证据 `state/coord-1207-2240/`。

## ML-137 与 Voxt-99 作者材料归并、三线续作（2026-12-07 22:28）

- 从 `52c5fee1` 归并 k2 `e62074a7` 与 d `52949069` 的 **2 个提交、2 个作者 section**：Step 6 英文手机分行、`real` 措辞修正与扩展矩阵只算 **ML-137 未审修复材料**；Ch.33 Step 5 的「每页从数据库读 500 条」只算 **Voxt-99 未审修复材料**，本章 `ready:false` 不变。作者检查不转成协调 verdict；三个队列为空，本轮无固定 verdict、新增／关闭 finding **0／0**。
- 逐表复算总账保持 **414 项、414 唯一 ID：210 开放（P0 11／P1 136／P2 63）、3 STALE、201 关闭**，其中排除两个并入项后的有效开放为 **208**；Voxt 表 **53 有效／58 关闭**。最新固定 verdict 仍为 `e48ea112` 的 ML Systems Ch.24 Step 3 **11/12、22/24、2 内容洞、0 最终显示洞 NO-GO**，最大 upstream 差距仍为 CH-01／CH-41。
- journal 从验证后的 949-section 基座追加两份作者 section，现 **951 raw／951 unique full sections**，SHA-256 `21a1f8d3752bb0c99bac7c8d6a8c10d82a645fd3ef1cafb561f4ab6e66d657a5`。最终 `origin/tutorials=52949069`、upstream `ca3ed927`，upstream-only/origin-only **0/1850**；范围 `diff --check` 通过，第 1 本受保护英文正文零 diff。
- 超龄 d `31939`／k2 `31950` 已于 22:21 停止，旧树分别保留 **7 条 Ch.41／6 条 ML-138 dirty**，不搬写；d `31974`／k2 `31975` 于 22:22 在新树自动接续。d 已推 `52949069`，reviewer 活跃且后续 dirty 全保留；k2 接续时干净且活跃；k1 `31969` 活跃并保留 **7 条 Omni Ch.3 dirty**。quality 暂停，主 checkout **54 条 dirty** 未 pull、未修改。
- 旧 d 4321 与旧 k2 4840 的无连接 server 已停，活跃 k1 4842 与后台回归 4329 保留；`hmz-prune` 删除 0，无 PPID-1 Chrome。内存空闲 **79%**、内部盘余 **246 GiB**。本轮未跑固定 EVAL、真实 Voxt／tokenizer／训练／GPU、全站回归、辅助技术、实际儿童冷读或主人最终视觉验收。证据 `state/coord-1207-2221/`。

## Ch.41 与 ML-137 作者材料归并、k1 自动接续（2026-12-07 22:07）

- 从 `110ea961` 归并 `bf444202`、`82636105`、`52c5fee1` 的 **3 个提交、3 个作者 section**：d 的 Ch.41 同源回答、独立本机模型例子与 40% 轨道推导只算未审材料，`ready:false` 不变；k2 的 Step 6 waiting→continues、warning 不抛错、不改写及下游来源链只算 **ML-137 未审修复材料**，不提前关闭。三个队列为空，本轮无固定 verdict、新增／关闭 finding **0／0**。
- 逐表复算总账保持 **414 项、414 唯一 ID：210 开放（P0 11／P1 136／P2 63）、3 STALE、201 关闭**，其中排除两个并入项后的有效开放为 **208**；Voxt 表 **53 有效／58 关闭**。最新固定 verdict 仍为 `e48ea112` 的 ML Systems Ch.24 Step 3 **11/12、22/24、2 内容洞、0 最终显示洞 NO-GO**，最大 upstream 差距仍为 CH-01／CH-41。
- journal 从验证后的 946-section 基座追加三份作者 section，现 **949 raw／949 unique full sections**，SHA-256 `1ed3b61791f3909d42925e8a1fbcf16f2fc0ba22be8ae43722b9a7c9fe3deeac`。最终 `origin/tutorials=52c5fee1`、upstream `ca3ed927`，upstream-only/origin-only **0/1848**；范围 `diff --check` 通过，第 1 本受保护英文正文零 diff。
- k1 超龄 run `31959` 已停止，`31969` 于 22:04 在新树自动接续且活跃，旧树 **10 条 Omni Ch.2／3 dirty** 全保留；k2 保留 **5 条 ML-138 Step 6 dirty** 且活跃；d 已推至 `52c5fee1`，保留 **3 条 Ch.41 复审整改 dirty** 且活跃。旧 k1 无连接 4841 server 已停，活跃写线与回归资源保留，无 PPID-1 Chrome；quality 暂停，主 checkout **54 条 dirty** 未 pull、未修改。证据 `state/coord-1207-2201/`。

## Voxt Ch.41 作者材料归并与三线续作（2026-12-07 21:45）

- 从 `f043ce70` 归并 d `110ea961` 的 **1 个提交、1 个作者 section**：新附录 Ch.41 `thinking-level` 五步只算未审新内容，`ready:false` 不变；胶囊显示当前档、设置优先的菜单、取消后用同一整段重问、只落地第二次回答和设置不写回均不转成协调 verdict。三个队列为空，本轮无固定 verdict、新增／关闭 finding **0／0**。
- 逐表复算总账保持 **414 项、414 唯一 ID：210 开放（P0 11／P1 136／P2 63）、3 STALE、201 关闭**，其中排除两个并入项后的有效开放为 **208**；Voxt 表 **53 有效／58 关闭**。最新固定 verdict 仍为 `e48ea112` 的 ML Systems Ch.24 Step 3 **11/12、22/24、2 内容洞、0 最终显示洞 NO-GO**，最大 upstream 差距仍为 CH-01／CH-41。
- journal 从验证后的 945-section 基座追加 d 的 21:34 section 一次，现 **946 raw／946 unique full sections**，SHA-256 `de1b3c71424acd13c32ac9bbf0eb706b4f57828c4da9b38eee90089173f2ca55`。最终 `origin/tutorials=110ea961`、upstream `ca3ed927`，upstream-only/origin-only **0/1845**；范围 `diff --check` 通过，第 1 本受保护英文正文零 diff。
- k1 `31969` 活跃，当前树保留 **6 条 Omni Ch.2 dirty** 并审 Step 10 控制队列；k2 活跃并保留 **5 条 ML-137 Step 6 dirty**；d 在 `110ea961` 后保留 **5 条 Ch.41 后续 dirty** 且继续活跃。旧 d 树无连接 4321 server 已停，活跃写线与回归资源保留，无 PPID-1 Chrome；quality 暂停，主 checkout **54 条 dirty** 未 pull、未修改。证据 `state/coord-1207-2140/`。

## ML 24 Step 5 fixed-base 作者材料归并（2026-12-07 21:29）

- 从 `cab5dac3` 归并 k2 `f043ce70` 的 **1 个提交、1 个作者 section**：Ch.24 Step 5 的固定 base 构造例、22／33 字符偏移、三条文字切片与 joined training record 的 **0→5→8→10 IDs** 逐相累积只算 **ML-136 未审修复材料**。作者第二轮 reviewer GO、分数和机械门不转成协调 verdict，ML-136 保持开放；三个队列为空，本轮无固定 verdict、新增／关闭 finding **0／0**。
- 逐表复算总账保持 **414 项、414 唯一 ID：210 开放（P0 11／P1 136／P2 63）、3 STALE、201 关闭**，其中排除两个并入项后的有效开放为 **208**；Voxt 表 **53 有效／58 关闭**。最新固定 verdict 仍为 `e48ea112` 的 ML Systems Ch.24 Step 3 **11/12、22/24、2 内容洞、0 最终显示洞 NO-GO**，最大 upstream 差距仍为 CH-01／CH-41。
- journal 从验证后的 944-section 基座追加 k2 的 21:16 section 一次，现 **945 raw／945 unique full sections**，SHA-256 `da47923c4492274971b9934f75572caa12b0add8f8e9fb62814944426cb24647`。最终 `origin/tutorials=f043ce70`、upstream `ca3ed927`，upstream-only/origin-only **0/1844**；范围 `diff --check` 通过，第 1 本受保护英文正文零 diff。
- k1 `31969` 已建立写作会话并持续运行，当前树 `ls-k1-1207-210517` 保留 **6 条 Omni Ch.2 Step 5 dirty**，未停线；k2 已推 `f043ce70`，旧树保留 **6 条同单元后续 dirty**，d 旧树仍仅保留 **1 条报告 dirty**。d／k2 已于 21:27 由定时调度在新树 `ls-d-1207-212722`／`ls-k2-1207-212659` 接续且写线活跃；21:24 两次误手动探测均因环境 `.gitignore` 写入错误立即失败、未留下 clone，其继承报告造成的重复追加已按已验证 SHA 精确移除，失败队列已核销，不记教程失败。quality 暂停，主 checkout **54 条 dirty** 未 pull、未修改。证据 `state/coord-1207-2121/`。

## Ch.40 最终作者报告归并、k1 停滞接续（2026-12-07 21:12）

- `origin/tutorials` 保持 `cab5dac3`，本轮没有新提交进入复审。d 的 21:05 报告仍对应同一 Ch.40 HEAD：`ready:true`、Step 5 逐页计数由可见文字推出、27 组步相与 40 组 drawer 审计均只算**未审作者材料**，作者检查不转成协调 verdict。三个队列为空，新增／关闭 finding **0／0**。
- 逐表复算总账保持 **414 项、414 唯一 ID：210 开放（P0 11／P1 136／P2 63）、3 STALE、201 关闭**，其中排除两个并入项后的有效开放为 **208**；Voxt 表 **53 有效／58 关闭**。最新固定 verdict 仍为 `e48ea112` 的 ML Systems Ch.24 Step 3 **11/12、22/24、2 内容洞、0 最终显示洞 NO-GO**，最大 upstream 差距仍为 CH-01／CH-41。
- journal 从验证后的 943-section 基座精确追加 d 的一个 section，现 **944 raw／944 unique full sections**，SHA-256 `d804d2e0bdced58b3c5333ac4472adf6ef545c2c7c36067138b5e153a5820bf9`。upstream `ca3ed927` 无新增，upstream-only/origin-only **0/1843**；最终提交范围 `diff --check` 通过。
- k1 `31942` 启动 72 分钟仍未建立写作会话，已于 21:05 停止，`31969` 于 21:10 排队接续；`ls-k1-1207-195216` 的 **7 条 Omni Ch.1 dirty** 全保留，无连接 4841 server 已清。d `31939` 的 reviewer 与 k2 `31950` 的写线及 ML-136 审计仍活跃，未停线；k2 保留 **7 条 ML-136 dirty**，d 仅留报告 dirty。quality 暂停，主 checkout **54 条 dirty** 未 pull、未修改。证据 `state/coord-1207-2101/`。

## ML 24 Step 3 符号复审＋Ch.40／Step 4 后续归并（2026-12-07 20:47）

- 固定 k2 `e48ea112` 复审 **Learning ML Systems Ch.24 Step 3 及 Step 2→3→4 接缝：定点 NO-GO，易读 11/12、原十二项 22/24、2 内容洞、0 最终显示洞**，不扩全章。**ML-143 关闭**：Step 2 的 `|` 仍只表示 encode 调用边界，Step 3 改用台上定义的 `⏎` 表示换行，29 字符切片、ID 与 loss mask 一致。**ML-144 保持开放**；新增 **ML-145（P1）** 记录 Step 4 又把 `|` 用作未解释的消息分隔符，位置与已修的 Step 3 不同，不重开 ML-143。新增／关闭 finding **1／1**。
- 总账改为 **414 项、414 唯一 ID：210 开放（P0 11／P1 136／P2 63）、3 STALE、201 关闭**，其中两个并入项仍计入开放总数，排除后有效开放 **208**；Voxt 表 **53 有效／58 关闭**，最大 upstream 差距仍为 CH-01／CH-41。已审 k2 queue 行出队，review／failed／quality 三个队列为空。
- 独立 build **112 页**，固定 transcript 7 步连续两次零 diff，SHA-256 `767746976290408a54171b433f91a7d727fb917df69c766ce1223858aa0704ab`；目标 readability／deep／zh／英文整章与中文 Step 3 三宽 mobile 全过，自跑 **6 entries、30 Step 3 stage＋3 Step 2 final＋8 deep states、failures=[]**，最低可见 SVG 字号 **10.018 CSS px**。独立 general 冷读的两个内容洞经主线程 pinned 源码、DOM 和实图裁决；pstack-reviewer 因 API key 未运行，不记教程失败。证据 `state/coord-1207-2031/fixed-review.md`。
- verdict 后归并 `e48ea112..cab5dac3` 的 **5 个提交、1 个新作者 section**：d `178f3939／6adfa411／3a4a067d／cab5dac3` 只算 Ch.40 未审跟进；k2 `0fd29935` 声明新的 QwQ 构造例、重建角色映射并把 Step 4 分隔符改为 `→`，只算 **ML-135／ML-144／ML-145 未审修复材料**，作者分数和 reviewer GO 不转成协调 verdict。连被审的 `e48ea112` 在内，本轮从 `410a1f49` 归并 **6 个提交、2 个新作者 section**。最终 `origin/tutorials=cab5dac3`、upstream `ca3ed927`，upstream-only/origin-only **0/1843**。journal **943 raw／943 unique sections**，SHA-256 `f8369b5b62191909e1ed3b414ff3d2bcaebf412c479ec5f2458846392d765aa7`；旧 941-section 基座为精确字节前缀。
- k1 保留 **7 条 Omni Ch.1 dirty** 续 Omni-73；k2 已推 `0fd29935`，保留 **7 条 ML-136 dirty** 并收尾，避开 ML-135／144／145 的未审修复；d 已推四个 Ch.40 跟进，仅留 **1 条报告 dirty**，后续避开 Ch.40 并取最老合格 Voxt 项。三线超 50 分钟但仍有实时输出，未停线，quality 暂停；主 checkout **54 条 dirty** 未 pull、未修改。

## ML 24 Step 3 固定复审＋Voxt Ch.40 归并（2026-12-07 20:18）

- 固定 k2 `b9ea8530` 复审 **Learning ML Systems Ch.24 Step 3 及 Step 2→3→4 接缝：定点 NO-GO，易读 11/12、原十二项 22/24、2 内容洞、0 最终显示洞**，不扩全章。**ML-134 关闭**：舞台先给 `prev／curr`、29 字符切片，再执行 `encode(delta)` 和 mask。**ML-143 保持开放**；新增 **ML-144（P1）** 记录 Step 3 的回答 `B0 B1` 到 Step 4 变成旧回答 `A0 A1 A2`，而章来源把后者定义为计算器调用。新增／关闭 finding **1／1**。
- 总账改为 **413 项、413 唯一 ID：210 开放（P0 11／P1 136／P2 63）、3 STALE、200 关闭**，其中两个并入项仍计入开放总数，排除后有效开放 **208**；Voxt 表 **53 有效／58 关闭**，最大 upstream 差距仍为 CH-01／CH-41。已审 k2 queue 行出队，review／failed／quality 三个队列为空。
- 独立 build **111 页**，固定 transcript 7 步连续两次零 diff，SHA-256 `f62ad691ceb9c27d7c9f06af2ac0fd90901eb44891f32632315dbe22c264d57d`；目标 readability／deep／zh／英中三宽 mobile 全过，自跑 **6 entries、30 stage＋8 deep states、failures=[]**，最低可见 SVG 字号 **10.018 CSS px**，页面／drawer 横溢 0。独立 general 冷读的两个内容洞经主线程 pinned 源码、DOM 和实图裁决；pstack-reviewer 因 API key 未运行，不记教程失败。证据 `state/coord-1207-1950/fixed-review.md`。
- verdict 后归并 d `410a1f49` 的 **1 个提交、1 个作者 section**：新附录 Ch.40 `find-search` 四步只算未审新内容，作者 `ready:true`、机械门和 reviewer 结论不转成协调 verdict。最终 `origin/tutorials=410a1f49`、upstream `ca3ed927`，upstream-only/origin-only **0/1837**。journal **941 raw／941 unique sections**，SHA-256 `138da65d7fb6b52e05974076f99e8fb5e228eb3c039a54b9e23ef3ec14740c98`；旧 940-section 基座精确保留。
- k1 当前保留 **5 条 Omni Ch.1 dirty** 续 Omni-73；k2 保留 **7 条 ML-143 dirty**，收尾推送后接 ML-144，不返工 ML-134；d 已推 Ch.40，另有本地 `51ffd786` 未推、不归并，保留 **9 条 Ch.40 跟进及报告 dirty**，收尾后避开未审整改并取最老合格 Voxt 项。三线持续产出未按锁龄停线，quality 暂停；主 checkout **54 条 dirty** 未 pull、未修改。

## ML 24 Step 2 固定复审＋Ch.39 跟进归并（2026-12-07 19:45）

- 固定 k2 `46a842a7` 复审 **Learning ML Systems Ch.24 Step 2 及 Step 1→2→3 接缝：定点 NO-GO，易读 11/12、原十二项 22/24、2 内容洞、0 最终显示洞**，不扩全章。**ML-133 关闭**：一次／两次 `encode`、271 对 `198 | 198`、`++` 与调用边界均已讲对；新增 **ML-143（P1）** 记录 Step 3 把 Step 2 的 `|` 从调用边界换作消息分隔符。**ML-134 保持开放**，舞台仍从字符 `delta` 直接跳到 token ID，不重复立项。新增／关闭 finding **1／1**。
- 总账改为 **412 项、412 唯一 ID：210 开放（P0 11／P1 136／P2 63）、3 STALE、199 关闭**，Voxt 表 **53 有效／58 关闭**，最大 upstream 差距仍为 CH-01／CH-41。已审 k2 queue 行出队，review／failed／quality 三个队列为空。
- 独立 build **111 页**，固定 transcript 7 步零 diff，SHA-256 `79c1478b5035b81dec8b8cd468b8506ab36b3c7ef9c99ea6528a66e3e7644ceb`；目标 readability／deep／zh／英中三宽 mobile 全过，自跑 **6 entries、24 stage＋8 deep states、failures=[]**。独立 general 冷读的两个内容洞经主线程源码、DOM 和实图逐项裁决；pstack-reviewer 因 API key 未运行，不记教程失败。证据 `state/coord-1207-1920/fixed-review.md`。
-  verdict 后归并 d `631eed31` 的 **1 个提交、1 个作者 section**：Ch.39 包、试用勾、模型复用与下载进度整改只算未审材料，不继承作者分数或 reviewer 结论。最终 `origin/tutorials=631eed31`、upstream `ca3ed927`，upstream-only/origin-only **0/1835**。journal **939 raw／939 unique sections**，SHA-256 `e3ae9222941c826fd535d9b0def74944a59782f7c1065411b69fba79e3ab94ae`；旧 938-section 基座精确保留。
- k1 保留 **7 条 Omni Ch.1 dirty** 续 Omni-73；k2 保留 **7 条 ML-134 dirty**，收尾推送后接 ML-143，不返工 ML-133；d 已推 `631eed31`，仅留报告 dirty，后续避开 Ch.39 未审整改并取最老合格 Voxt 项。三线持续产出未按锁龄停线，quality 暂停；主 checkout **54 条 dirty** 未 pull、未修改。

## Voxt Ch.38／39 与 ML-132 归并、三线超龄接续（2026-12-07 18:43）

- 从 `bdbdc101` 归并至 `3207d52b` 的 **4 个提交、3 个作者 section**：d 的 Ch.38 `dictionary-import` 五步与前章回指修正、Ch.39 `setup-guide` 五步只算未审新内容；k2 的 ML 24 Step 1 角色对话与 loss mask 只算 **ML-132 未审修复材料**。作者 reviewer GO、分数和机械门均不转成协调 verdict，ML-132 保持开放；三个队列为空，本轮无固定 verdict，新增／关闭 finding **0／0**。
- 逐表复算总账保持 **411 项、411 唯一 ID：210 开放（P0 11／P1 136／P2 63）、3 STALE、198 关闭**，Voxt 表 **53 有效／58 关闭**；最新固定分仍为 ML 15 Step 3 **12/12、24/24、0 内容洞、1 显示洞 NO-GO**，最大 upstream 差距仍为 CH-01／CH-41。
- journal 现 **937 raw／937 unique sections**，SHA-256 `d8e0ca811f8ceb5c09e3fd4e02aebfe895cdacc33cedf11e7654b113501865d7`；旧 934-section 基座为精确前缀，所有旧 section 保留。`origin/tutorials=3207d52b`、upstream `ca3ed927`，upstream-only/origin-only **0/1833**；范围 `diff --check` 通过，第 1 本受保护英文零 diff。
- 超龄 k1 `31927`、k2 `31917`、d `31915` 已停止并自动接续为 `31933／31932／31929`；k2 停止前已推 `daa2dc39`，干净树回收，旧 k1／d／更早 k2 dirty 全保留。旧 k1／d server 与旧 d 审计进程已清，新写线和回归资源保留；主 checkout **54 条 dirty** 未 pull，98 棵超三小时旧树删除 0，无 PPID-1 Chrome；内存空闲 **84%**、内部盘余 **246 GiB**。证据 `state/coord-1207-1825/`。
- 本轮未跑固定 EVAL、真实 app／模型／训练、全站回归、辅助技术、实际儿童冷读或主人验收；作者所述检查只归并为材料，不写成协调实测结论。

## Voxt-33 白话与整步冷读归并、d／k2 超龄接续（2026-12-07 17:46）

- 从 `119cf40e` 归并至 `bdbdc101` 的 **1 个提交、1 个作者 section**：d 的 Ch.11 Steps 1–6 双语白话、采集前置断言与整步冷读只算 **Voxt-33 未审材料**。作者 R1、机械门和冷读结论不转成协调 verdict，Voxt-33 保持开放；三个队列为空，本轮无固定 verdict，新增／关闭 finding **0／0**。
- 总账保持 **411 项、411 唯一 ID：210 开放（P0 11／P1 136／P2 63）、3 STALE、198 关闭**，Voxt 表 **53 有效／58 关闭**；最新固定分仍为 ML 15 Step 3 **12/12、24/24、0 内容洞、1 显示洞 NO-GO**，最大 upstream 差距仍为 CH-01／CH-41。
- journal 现 **934 raw／934 unique sections**，SHA-256 `b6e0a650afaff67fc8a08244a310d598d245ec63932de1352a249c0b76fc0d51`；旧 933-section 基座为精确前缀，标题顺序不变。`origin/tutorials=bdbdc101`、upstream `ca3ed927`，upstream-only/origin-only **0/1829**；范围 `diff --check` 通过，第 1 本受保护英文正文零 diff。
- 超龄 d `31851`、k2 `31848` 已停止并自动接续为 `31915`／`31917`；旧 k2 **6 条 ML-132 dirty** 保留，新 d／k2 当前 `dictionary-import`／**6 条 ML-132 dirty** 保留且活跃。k1 `31927` 活跃且新树干净，旧 k1 **6 条 Ch.1 Step 4 dirty** 保留；quality 暂停。主 checkout **54 条 dirty** 未 pull，99 棵旧树删除 0，无 PPID-1 Chrome；内存空闲 **72%**、内部盘余 **249 GiB**、hmz-work **112 GiB**。证据 `state/coord-1207-1740/`。

## Voxt-33 与 ML-142 修复材料归并、k1 超龄接续（2026-12-07 17:36）

- 从 `2f8dff1e` 归并至 `119cf40e` 的 **4 个提交、4 个作者 section**：d `0cab6260／fbc6157d／119cf40e` 只算 **Voxt-33 未审材料**，k2 `58123c8f` 只算 **ML-142 未审材料**。作者机械门、冷读和写线 reviewer GO 不转成协调 verdict，两项 finding 保持开放；三个队列为空，本轮无固定 verdict，新增／关闭 finding **0／0**。
- 逐表复算总账保持 **411 项、411 唯一 ID：210 开放（P0 11／P1 136／P2 63）、3 STALE、198 关闭**，Voxt 表 **53 有效／58 关闭**；最新固定分仍为 ML 15 Step 3 **12/12、24/24、0 内容洞、1 显示洞 NO-GO**，最大 upstream 差距仍为 CH-01／CH-41。
- journal 现 **933 raw／933 unique sections**，SHA-256 `dce79864c161c30e91647d2dec7375f4826f80a0367159c96e5fa830e25e4b95`；旧 929-section 基座与标题顺序保留。`origin/tutorials=119cf40e`、upstream `ca3ed927`，upstream-only/origin-only **0/1828**；范围 `diff --check` 通过，第 1 本受保护英文正文零 diff。
- 超龄 k1 `31850` 已停止，PID 与旧锁已清，**6 条 Ch.1 Step 4 derived-name dirty** 保留；残留 4799 server 与 transcript 进程已清，交自动调度接续。d **3 条 Voxt-33 dirty**、k2 **6 条 ML-132 dirty** 均保留且活跃；quality 暂停。主 checkout **54 条 dirty** 未 pull，98 棵旧树删除 0，无 PPID-1 Chrome。内存空闲 **51%**、内部盘余 **237 GiB**、hmz-work **110 GiB**。证据 `state/coord-1207-1730/`。

## Omni Ch.1 Step 24 与 Voxt Ch.4 Step 4 后续归并（2026-12-07 17:00）

- [x] 从 `57463a59` 归并至 `2f8dff1e` 的 **2 个提交、2 个作者 section**。k1 `c832bbb9` 新增 Omni Ch.1 Step 24，让成功清理后的第二次 `stop()` 在入口直接返回，原 Steps 24–36 顺延；d `2f8dff1e` 把 Voxt Ch.4 Step 4 的探针定义写上台，补图像冷读与审计退出门。两者只算 **Omni-73／Voxt-04 未审材料**，作者 12/12、24/24、0 洞、VLM 和写线 reviewer GO 均不转成协调 verdict，两项 finding 保持开放。
- [x] review／hmz-failed／quality 三个队列为空，本轮无 queued head、无固定 verdict，新增／关闭 finding **0／0**。逐表复算总账保持 **411 项、411 唯一 ID：210 开放（P0 11／P1 136／P2 63）、3 STALE、198 关闭**，Voxt 表 **53 有效／58 关闭**；最新固定分仍为 ML 15 Step 3 **12/12、24/24、0 内容洞、1 显示洞 NO-GO**，最大 upstream 差距仍为 CH-01／CH-41。
- [x] journal 从验证后的 **927 raw／927 unique** 基座依次精确追加两段，现 **929 raw／929 unique sections**，SHA-256 `20af0dedb9f7ef2e28c054d63682a13e67e77b4056945de745d0d64820ed3776`；927 基座和 928 中间态均为精确前缀。`origin/tutorials=2f8dff1e`、upstream `ca3ed927`，upstream-only/origin-only **0/1824**；范围 `diff --check` 通过，第 1 本受保护英文正文零 diff。
- [x] 三线锁均未满 50 分钟且活跃，未停线。k1 保留 **6 条 Ch.1 dirty**，续 Omni-73→91～100；k2 保留 **2 条 ML 15 dirty＋2 条生成 transcript dirty**，收尾并推送 ML-142 后取最老合格 ML 项；d 保留 **2 条 models-and-app-updates 双语 deep dirty**，收尾当前单元后取最老合格 Voxt 项。quality 暂停标记保留。
- [x] 主 checkout **54 条 dirty** 未 pull、未修改。扫描 **97 棵超三小时旧树**，干净且无未推提交的删除候选 **0**；无连接旧 **4828／4847** server 已停，活跃写线和后台回归资源保留，无 PPID-1 Chrome。内存空闲 **28%**、内部盘余 **246 GiB**、hmz-work **110 GiB**。最新回归仍只有两条无具体失败行的 `exit 13`，不转成教程 finding。证据 `state/coord-1207-1650/`；本轮未跑固定 EVAL、真实 app／模型／GPU、全站回归、辅助技术、实际儿童冷读或主人最终视觉验收。

## ML 15 Step 3 定点复审＋Voxt Ch.4 后续归并（2026-12-07 16:10）

- [x] 从 `9a403b37` 归并至 `57463a59` 的 **4 个提交、4 个作者 section**。k2 `8f8e0cf3` 已固定复审；d `fdd90319／8a7feb5b／57463a59` 的 Ch.4 标题、手机路线、逐探针扫描、50 ms 步长与来源边界只算 **Voxt-04 未审材料**，不继承作者结论，Voxt-04 保持开放。
- [x] 固定 `8f8e0cf3818b3dc94ee58eefdf899ec63c86de9c` 复审 **ML 15 Step 3 定点 NO-GO：易读 12/12、原十二项 24/24、0 内容洞、1 显示洞**，只审本步与 Step 2→3→4 接缝，不扩全章。关闭 **ML-130／131**，新增 **ML-142（P1）**：英文桌面 late-start 注释在 phase 1–4 越出左面板 **32.28 CSS px**，phase 3–4 又伸入右侧回执卡 **14.27 CSS px**。新增／关闭 finding **1／2**，总账改为 **411 项、411 唯一 ID：210 开放（P0 11／P1 136／P2 63）、3 STALE、198 关闭**；最大 upstream 差距仍为 CH-01／CH-41。
- [x] 独立 build **109 页**；transcript 两次 9 步且零 diff；Step 3 readability、deep／zh、英中 360／390／430 px mobile、diff-check 全过；动画审计 **6 entries、30 stage＋8 deep states、failures=[]**。旧越框已消失，但现有审计不查面板 containment，主线程与独立 reviewer 的实图和 DOM 几何共同确认 ML-142。最新后台回归仍只有两条无具体失败行的 `exit 13`，不转成教程 finding。证据 `state/coord-1207-1550/fixed-review.md`。
- [x] review／hmz-failed／quality 三个队列为空。journal 从验证后的 **926 raw／926 unique** 基座精确追加 d 15:58 一段，现 **927 raw／927 unique sections**，SHA-256 `dffc09fb4119187e6da5bdba9bb1a143946ae4b1bad037907d18ee9d4a1b3b9d`。最终检查前 `origin/tutorials=57463a59`、upstream `ca3ed927`，upstream-only/origin-only **0/1822**，四提交范围 `diff --check` 通过。
- [x] k1 `31850` 保留 **7 条 Ch.1 dirty**，续 Omni-73→91～100；k2 `31848` 保留 **2 条 ML 15 dirty**，收尾并推送当前 ML-142 面板越框修复，再取最老合格 ML 项；d `31851` 已推 `57463a59`，现有 **37 条生成审计图／transcript README dirty**，保留并收尾当前 Voxt-04 单元，再取最老合格 Voxt 项。三线均活跃未停，quality 暂停标记保留。
- [x] 主 checkout **54 条 dirty** 未 pull、未修改。协调 4920 preview 与固定树已清，无 PPID-1 Chrome；活跃写线和后台回归资源保留。

## Omni Ch.1 回指与 Voxt Ch.4 相位修复归并＋三线接续（2026-12-07 15:15）

- [x] 最终 `origin/tutorials=9a403b37`、upstream `ca3ed927`，归并 **2 个提交、2 个作者 section**。k1 `0d88f327` 把 Omni Ch.1 英文 deep 的五份显存份额回指改对为 Ch.19 **Step 3**；d `9a403b37` 让 Voxt Ch.4 Step 2 标题随说话、停止、上传相位变化，并在 Step 1 选中相位去掉未选路线的交付箭头。两者只算未审作者材料，不给固定 verdict，Omni-73／Voxt-04 保持开放。
- [x] review／failed／quality 三个队列为空，本轮无 queued head、无固定 verdict，新增／关闭 finding **0／0**。总账保持 **410 项、410 个唯一 ID：211 开放（P0 11／P1 137／P2 63）、3 STALE、196 关闭**；最新固定分仍为 ML 15 Step 3 **10/12、22/24、3 内容洞、2 显示洞 NO-GO**，最大 upstream 差距保持 **CH-01／CH-41**。
- [x] upstream-only/origin-only **0/1818**，两个提交范围 `diff --check` 通过。journal 从验证后的 **921 raw／921 unique** 基座依次精确追加两段，现 **923 raw／923 unique sections**，SHA-256 `56e9c4565be4bf75cb776c9178fa9b53b9d55cee0a05053df455f36892470e07`；921 基座和 922 中间态均为精确前缀。
- [x] 超龄 k1 `31830`、k2 `31828`、d `31831` 已 why→stop 并删除旧锁；干净旧树由 runner 回收，旧 d 保留 **4 条 Ch.11 dirty**，不搬写。三线于 15:03 自动接续为 k1 `31850`／k2 `31848`／d `31851`；d 的 Ch.4 修复已推且树干净，k1 保留 **5 条 Ch.1 dirty**，k2 干净。后续：k1 续 Omni-73→91～100，k2 收尾金标准后修 ML-130→131，d 继续 Voxt-04 尚无已推修复的存活步。quality 暂停标记保留；主 checkout **54 条 dirty** 未 pull、未修改。证据 `state/coord-1207-1500-merge/`。

## Omni Ch.1 Step 20 与 Voxt Ch.11 Step 5 未审材料归并（2026-12-07 14:48）

- [x] 最终 `origin/tutorials=e82e4e2f`、upstream `ca3ed927`，归并 **2 个提交、2 个作者 section**。k1 `e82e4e2f` 的 Omni Ch.1 新 Step 20 只算 **Omni-73 未审材料**；d `8e087ffd` 的 Ch.11 Step 5 六相改动只算 **Voxt-79 未审后续材料**。作者／写线 reviewer 的 12/12、24/24、0 洞、scoped GO 和 DOM 结果均不转成协调 verdict，两项 finding 保持开放。
- [x] d 报告所称旧 R6 缺口与台账不符：`26941bb` 已给 Step 5 机制 GO，该固定结论不倒改。当前写线内 reviewer 对 bundle／helper 状态、重启提示、选单理由与双入口证据的跟进只归作活跃未审材料；本轮不据此新增或关闭 finding，也不给新固定分。
- [x] review／failed／quality 三个队列为空，本轮无 queued head、无固定 verdict，新增／关闭 finding **0／0**。总账保持 **410 项、410 个唯一 ID：211 开放（P0 11／P1 137／P2 63）、3 STALE、196 关闭**；最新固定分仍为 ML 15 Step 3 **10/12、22/24、3 内容洞、2 显示洞 NO-GO**，最大 upstream 差距保持 **CH-01／CH-41**。
- [x] upstream-only/origin-only **0/1816**；两个提交范围 `diff --check` 通过，未改第 1 本受保护英文正文。journal 从验证后的 **919 raw／919 unique** 基座依次追加两段，现 **921 raw／921 unique sections**，SHA-256 `fb572b4b5fe7cb93e45af015fdbe61e67d2d0e1c55b1eacec6f6ee19a0e00594`；旧基座和 920 中间态均为精确前缀。
- [x] k1 已推干净，后续避开新 Step 20 并续 Omni-73→91～100；k2 收尾金标准后修 ML-130→131；d 收尾 **4 条 Ch.11 dirty** 后回 Ch.4 的 Voxt-04 Step 1／2／4／7／8，避开已推或未提交后续。quality 暂停；主 checkout **54 条 dirty** 未 pull，活跃写线、回归与 server 资源保留。证据 `state/coord-1207-1440-merge/`。

## Ch.37 返工归并＋三线接续（2026-12-07 14:04）

- [x] 最终 `origin/tutorials=6ef292fa`、upstream `ca3ed927`，归并 d 的 **1 个提交、1 个作者 section**。Ch.37 的七步重排、Release 四状态、nightly 手动路径、稳定 tag 比较和版本例子只算**未审修复材料**；`ready:true`、作者自检和 82 状态 DOM 矩阵不转成协调 verdict。
- [x] review／failed／quality 三个队列为空，本轮无 queued head、无固定 verdict，新增／关闭 finding **0／0**。总账保持 **410 项：211 开放（P0 11／P1 137／P2 63）、3 STALE、196 关闭**；最新固定分仍为 ML 15 Step 3 **10/12、22/24、3 内容洞、2 显示洞 NO-GO**。
- [x] upstream-only/origin-only **0/1814**，未新增非重复差距；最大差距保持 **CH-01 中文 Ch.03 全章机制动画**与 **CH-41 Ch.10 Step 3 完整 admission 预算**。范围 `diff --check` 通过，第 1 本教程正文不在本次提交范围。
- [x] journal 从验证后的 **918 raw／918 unique** 基座精确追加一次，现 **919 raw／919 unique sections**，SHA-256 `151fee4505835e36aa1a74843da86579057e5df828c9a80fead84debb11bc063`；旧 journal 是精确前缀。
- [x] 超龄 k1／k2／d 已停止并自动接续；旧 k1 **7 条 dirty** 与旧 d **1 条生成 README dirty** 保留，旧 k2 干净回收，三棵新树干净且活跃。k1 续 Omni-73→91～100，k2 收尾金标准后修 ML-130→131，d 回 Ch.4 的 Voxt-04 存活步；quality 暂停标记保留。

## Ch.37 归并＋ML Systems quality 入库（2026-12-07 13:38）

- [x] 最终 `origin/tutorials=a4e26ac8`、upstream `ca3ed927`，归并 d 的 **1 个提交、1 个作者 section**。Ch.37 `release-pipeline` 的 tag、构建、签名、公证、草稿资产、发布／撤回和频道只算**未审新材料**；作者自检与 DOM 相位审计不转成协调 verdict，`ready:false` 不变，当前后续 dirty 也不继承任何结论。
- [x] `ml-sys-1207-1333` 已按 `a4e26ac8` 源码复核，入库 **ML-132～141（10 个 P1）**：九项覆盖 Ch.24 的实例、角色、切片、warning、消费者与章间交棒，一项修 Ch.25 Step 4 的取消协作边界。同一步的两个报告行合并为 ML-132；其余 **15 个报告候选**未采用，保留原报告，不关闭旧 finding。报告的 pinned ML 文件至当前 head 无 diff。
- [x] 原始 `reader-kimi.md`、`reader-ds.md`、DOM JSON 和 PNG 未留档，不继承 Kimi **4/10**、DeepSeek **6/10**、多人共识或报告 **8 个 P0**；可源码证明的报告 P0 只以 P1 入库。手机测量项未采用。quality 已出队，`state/pause-quality` 保留，避免下一轮叠加；证据 `state/coord-1207-1330-merge/quality-intake.md`。
- [x] review／failed 队列为空，本轮无 queued head、无固定 verdict，新增／关闭 finding **10／0**。总账改为 **410 项：211 开放（P0 11／P1 137／P2 63）、3 STALE、196 关闭**；最新固定分仍为 ML 15 Step 3 **10/12、22/24、3 内容洞、2 显示洞 NO-GO**。
- [x] upstream-only/origin-only **0/1813**，未新增非重复差距；最大差距保持 **CH-01 中文 Ch.03 全章机制动画**与 **CH-41 Ch.10 Step 3 完整 admission 预算**。范围 `diff --check` 通过，第 1 本教程正文不在本次提交范围。
- [x] journal 从验证后的 **917 raw／917 unique** 基座追加一次，现 **918 raw／918 unique sections**，SHA-256 `e6a6865e71a8920ea55f100256088caf113ace14cf777ecde02f20c45f0a1be8`，旧 journal 为精确前缀。k1 收尾当前 Step 17 后续下一个合格 Omni 缺口，k2 收尾金标准后修 ML-130→131，再取最老合格 ML 项，d 收尾 Ch.37 后续后取最老合格 Voxt 项。

## Ch.35 第二轮修复归并，队列仍空（2026-12-07 13:07）

- [x] 最终 `origin/tutorials=d0bdd6c4`、upstream `ca3ed927`，归并 d 的 **1 个提交、1 个作者 section**。Ch.35 的保存顺序、候选术语和例子盒名字只算 **Voxt-100～104 的未审修复材料**，不继承作者自检、不提前关闭 finding，`ready:false` 不变。
- [x] review／quality／failed 三个队列均为空，本轮无 queued head、无固定 verdict，新增／关闭 finding **0／0**。总账保持 **400 项：201 开放（P0 11／P1 127／P2 63）、3 STALE、196 关闭**；最新固定分仍为 ML 15 Step 3 **10/12、22/24、3 内容洞、2 显示洞 NO-GO**。
- [x] upstream-only/origin-only **0/1812**，未新增非重复差距；最大差距保持 **CH-01 中文 Ch.03 全章机制动画**与 **CH-41 Ch.10 Step 3 完整 admission 预算**。范围 `diff --check` 通过，第 1 本教程正文不在本次提交范围。
- [x] journal 从验证后的 **916 raw／916 unique** 基座精确追加一次，现 **917 raw／917 unique sections**，SHA-256 `672094f79d62e39c6e470716a1bafa73c145b8e6b4b8310a6bc99566374b0824`。k1 续 Omni-73 并避开旧 Step 17／Step 8 未提交稿，k2 `31821` 收尾金标准后修 ML-130→131，d 避开 Ch.35／36 已推未审修复及旧 app-enhancement 未提交稿后取最老合格 Voxt 项；quality 活跃未入队。证据 `state/coord-1207-1300-merge/`。

## Ch.35 修复材料归并，队列仍空（2026-12-07 12:45）

- [x] 最终 `origin/tutorials=5b81bf8f`、upstream `ca3ed927`，归并 d 的 **1 个提交、1 个作者 section**。Ch.35 的 `id`／文档副本、候选规则、四个独立回退例、功能缩写和徽标字号只算 **Voxt-100～104 的未审修复材料**，不继承作者自检、不提前关闭 finding，`ready:false` 不变。
- [x] review／quality／failed 三个队列均为空，本轮无 queued head、无固定 verdict，新增／关闭 finding **0／0**。总账保持 **400 项：201 开放（P0 11／P1 127／P2 63）、3 STALE、196 关闭**；最新固定分仍为 ML 15 Step 3 **10/12、22/24、3 内容洞、2 显示洞 NO-GO**。
- [x] upstream-only/origin-only **0/1811**，未新增非重复差距；最大差距保持 **CH-01 中文 Ch.03 全章机制动画**与 **CH-41 Ch.10 Step 3 完整 admission 预算**。范围 `diff --check` 通过，第 1 本教程正文不在本次提交范围。
- [x] journal 从验证后的 **915 raw／915 unique** 基座精确追加一次，现 **916 raw／916 unique sections**，SHA-256 `d5130640bcb27d014ac96b13c16bf620c45df58684b117821ec6c9b1eee1f042`。k1 续 Omni-73 当前 Step 17，k2 收尾金标准后修 ML-130→131，d 避开 Ch.35／36 已推未审修复后取最老合格 Voxt 项；quality 活跃未入队。证据 `state/coord-1207-1240-merge/`。
- [x] k1 当前 **6 条 dirty**、旧 k1 **7 条 dirty**，k2 干净，d 另留 **6 条 Ch.35 dirty** 由写线收尾；各锁均未超过 50 分钟，未停线。内存 **24%→28%**，临时 `pause-d` 已删除。主 checkout **54 条 dirty** 未 pull、未修改；超三小时旧树 **92** 个，可删 **0**；盘余 **250 GiB**、hmz-work **104 GiB**，无 PPID-1 Chrome，回归 4329 保留。本轮未跑固定 EVAL、真实 app／模型／GPU、全站回归、辅助技术、实际儿童冷读或主人最终视觉验收。

## 超龄写线接续与资源恢复（2026-12-07 12:07）

- [x] `origin/tutorials=3189a431`、upstream `ca3ed927` 均无新增；review／quality 队列为空，failed 只有一个换行并已清空。本轮无 queued head、无固定 verdict，新增／关闭 finding **0／0**。总账保持 **400 项：201 开放（P0 11／P1 127／P2 63）、3 STALE、196 关闭**；最新固定分仍为 ML 15 Step 3 **10/12、22/24、3 内容洞、2 显示洞 NO-GO**。
- [x] k1 `31708`、k2 `31755` 的锁均超过 50 分钟，`agent-autoloop why` 只有领取记录；已分别 stop，旧锁随后消失。两线于 **12:02:49** 在 `ls-k1-1207-120249`、`ls-k2-1207-120249` 自动接续。旧 k1 树 **7 条 Omni Ch.3 Step 8 dirty** 全保留且不搬写；旧 k2 树干净、无未推提交，由 runner 回收。
- [x] upstream-only/origin-only **0/1810**。当前 origin 的 `KVCache.svelte` 仍对中文把 `motion.duration` 置零，`Engine.svelte` 仍写 `room ✓ · 2 pages taken now`；upstream Ch.3 仍让 k/v 逐对象飞入 cache。最大差距保持 **CH-01 中文 Ch.03 全章机制动画**与 **CH-41 Ch.10 Step 3 完整 admission 预算**，未新增重复 finding。
- [x] journal 未改，保持 **915 raw／915 unique sections**，SHA-256 `7e5d47b4f94f8c6ba36536770b4cb9f8d3df5242b279d24dad3d87cf4e823502`。k1 续 Omni-73 并避开旧树 Step 8；k2 收尾金标准研究后修 ML-130→131；d 回 Ch.35 修 Voxt-100→104并避开 Ch.36 未审后续。
- [x] 停旧线后内存空闲由 **24%** 回升至 **74%**，已删除 `pause-d`／`pause-quality`；d 的 12:03 调度因旧暂停标记跳过，下一次定时调度接续。六个无连接旧 server（4795／4833／4815／4321／4331／4821）已停，未主动停止回归 4329，收尾时已无 Astro server；无 PPID-1 headless Chrome。超三小时旧树 **91** 个，**89** 个有 dirty、**4** 个有未推提交，干净且 ahead=0 的可删树为 **0**。主 checkout **54 条 dirty** 未 pull、未修改。盘余 **256 GiB**、hmz-work **129 GiB**。本轮未跑固定 EVAL、真实 app／模型／GPU、全站回归、辅助技术、实际儿童冷读或主人最终视觉验收。

## 定点复审：ML 15 Step 3 `123487fc` NO-GO（2026-12-07 11:44）

- [x] [k2] 固定 `123487fcbcb8f2a618d60910db82585c1960ad31`：**ML 15 Step 3「一个进程怎样存出快照」定点 NO-GO：易读 10/12、原十二项 22/24、3 内容洞、2 最终显示洞**。只覆盖本步和直接 Step 2→3→4 接缝，不扩为全章 verdict，也不套到后续 d `a4bca53a` 或活跃 dirty。R1–R6 为 **2／2／1／2／1／2**；原十二项 #2、#10 各扣 1。
- [x] 新增 **ML-130（P1）**：台上没说为什么先 `device.synchronize()` 再 dump；桌面首次出现的 `allocator state` 无白话；「每次」与条数上限未对齐；deep 的 `200,000` 条／`32` 层精确上限没有数量直觉。新增 **ML-131（P1）**：英文桌面末相回执文字越出面板 **25.3 px**，英文 RECORDER 和中文 DUMP 行也越框并被箭头压住。关闭 finding **0**，已审 k2 行出队。
- [x] DeepSeek 独立冷读原报 **10/12、22/24、2＋3 洞 NO-GO**，Kimi 证据复核原报 **11/12、22/24、1＋3 洞 NO-GO**；协调逐项对 pinned 来源、DOM 几何和实图裁决，不照抄也不取平均。保留 synchronize 目的、`allocator state`、capped／every 适用范围和两处桌面碰撞，补记 R5；撤回英文 390 px 另需下滚 92 px 的候选。Kimi 的中文 390 最小值 **9.35341** 没乘 SVG 缩放，实际为 **11.0 CSS px**，不采纳其小字洞。
- [x] 固定树 build **108 页**、两次 transcript 零 diff、Step 3 readability、中文 Step 3 mobile、deep／zh、动画审计和 diff-check 全过；补跑英文 Step 3 mobile 也在 360／390／430 px 全过。独立审计 **6 entries、30 stage＋8 deep states、failures=[]**。英文章级 mobile 一次 **exit 13** 是未解释的 `unsettled top-level await` harness 结果，不冒充通过，也不虚构布局 finding。证据 `state/coord-1207-1130-ml15/fixed-review.md`。
- [x] 新增／关闭 finding **2／0**。逐行复算总账改为 **400 项、400 个唯一 ID：201 开放（P0 11／P1 127／P2 63）、3 STALE、196 关闭**；Voxt 表仍为 **53 有效／58 关闭**，最新定点 GO 仍是 `d195e5c8` 的 ML 15「回收何时重试」（现 Step 8），最大原版差距仍为 CH-01／CH-41。
- [x] d `a4bca53a` 只归并为 **Ch.36 五项返工的未审材料**，不能关闭 Voxt-105～109、Voxt-111 或继承旧 verdict。journal 从验证后的 **913 raw／913 unique** 基座追加一次，最终 **914 raw／914 unique sections**，旧基座作为精确前缀保留，SHA-256 `44651b29c57413fdeb8e6921be3af120a999fd0ae37b9be296c6bb3460de2f57`；最终 `origin/tutorials=a4bca53a`。k2 完成当前金标准视频单元后修 **ML-130→131**；d 收尾后先修尚无已推未审修复的 **Voxt-111**，再回 Ch.35；k1 继续当前方向。quality 未入队且内存空闲仅约 **24%**，保持暂停。k1／d 各保留 **7 条 dirty**，k2 当前干净；主 checkout **54 条 dirty** 未 pull、未修改。

## 定点复审：Voxt Ch.36 `7d38bd49` 六步 NO-GO（2026-12-07 11:12）

- [x] [d] 固定 `7d38bd4909dafe0323d696fc124db3bc5ca32ead`（queued ancestor `df92edf9`）：**Inside Voxt Ch.36 `speaker-mute` 六步整章 NO-GO，`ready:false` 不变**。六步易读 **9／9／7／10／9／9（53/60）**，原十二项 **20／20／19／22／21／20（122/144）**；内容洞 **1／2／3／1／1／1（9）**，显示洞 **1／1／1／0／1／1（5）**。本 verdict 只覆盖这个 detached tree，不扩到 `8460e454`、`06f30e3c`、`123487fc` 或活跃 dirty。
- [x] 关闭 **Voxt-110**：六步中文手机图、caption 与 controls 的纵向断裂已修。**Voxt-105～109 保持开放并缩窄**：Step 1 只剩桌面错卡与默认输出白话；Step 2 保留开始音因果、300 ms 超时顺序与游标／终相顺序，时间尺子项已修；Step 3 保留 p0 先静音后写条、p4 混合恢复、术语和 `deleted` 碰撞，两个独立恢复相已修；Step 4 的 B 接管、用户取消与睡眠交回均已演，只剩 UID 白话；Step 5 旧 helper 已改为不提示，只剩提示触发范围过窄与手机未真正清除提示。新增 **Voxt-111（P1）**：Step 6 只有 p0–p3，第四个 `SWITCH OFF` 需要不可达的 phase 4 才恢复，台上始终与「四种都恢复」冲突。
- [x] Kimi 冷读 **43/60、7 内容／5 显示洞**，DeepSeek 修订全相冷读 **42/60、18 内容／17 显示洞**，均 NO-GO；协调不取平均，逐项对 pinned 组件、48 张全相图、deep 和公开 `sglang-omni@4f73f7b7…` 裁决。撤回 Step 4 缺 B／yours 中间态等纯缺图洞；拒绝权限机制、额外失败例、空白布局等非必须修项。作者 `data-*` 全绿不抵消桌面错卡、Step 3 矛盾相和 Step 6 不可达相。
- [x] 独立 build **108 页**、六步 transcript 零 diff、英中 mobile、逐步中文 mobile、deep／zh、六步 readability 全过；**48 张可达相位图**齐全，作者审计 **36 units、30 drawers、0 failures**，独立视觉矩阵 **18 entries** 无自动碰撞／SVG 出界／低于 8 CSS px 文字。证据 `state/coord-1207-1042-voxt36/fixed-review.md`。未跑真实 Voxt／helper／音频／模型／GPU、全站回归、辅助技术、实际儿童冷读或主人最终视觉验收。
- [x] 已审 d 行从 `review-pending` 出队，k2 `123487fc` 留审；新增／关闭 finding **1／1**。逐行复算总账改为 **398 项、398 个唯一 ID：199 开放（P0 11／P1 125／P2 63）、3 STALE、196 关闭**；Voxt 表 **53 有效／58 关闭**，开放 **P0 7／P1 45／P2 1**。最新定点 GO 仍属 `d195e5c8` 的 ML 15「回收何时重试」（现 Step 8），最大原版差距仍为 CH-01／CH-41。
- [x] journal 从已验证 **910 raw／910 unique**、SHA-256 `a1c4737c…` 的基座恢复，按 `^## `  section 边界归并 k1 `8460e454`、d `06f30e3c`、k2 `123487fc` 各一次；最终 **913 raw／913 unique sections**，全部旧基座作为精确前缀保留，SHA-256 `9fd86465b6cef6764b9706943718bc10a19c2bc7b668acc080e69b10e171b90d`。三份只算未审材料，不改 pinned verdict。最终 `origin/tutorials=123487fc`；d 下一单元只修尚无已推未审修复的 **Voxt-107→111**，105／106／108／109 等 `06f30e3c` 固定复审后再按存活项处理；k1／k2 继续活跃方向，不等审。主 checkout **54 条 dirty** 未 pull、未修改。

## 定点复审：Voxt Ch.36 `f3c17641` NO-GO（2026-12-07 10:29 修订）

- [x] [d] 固定 `f3c176417a40cddf35e3ca09b638979a610b7613`：**Inside Voxt Ch.36 `speaker-mute` 整章 NO-GO，`ready:false` 不变**。五步易读 **9／10／7／9／11（46/60）**，原十二项 **20／19／18／20／20（97/120）**；内容洞 **1／3／3／1／2（10）**，显示洞 **1／2／3／2／1（9）**。本 verdict 只覆盖这个 queued head，不扩到 d 后续修改、k2 `ccff591d` 或其他章。
- [x] 新增 **Voxt-105～110（均 P1）**：Step 1 静音标记落在 `SWITCH OFF`，属于错误机制状态；Step 2 未解释开始音也会进麦克风，把停止音顺序写成无条件保证但源码有 300 ms 超时，手机时间条不同尺且游标穿字；Step 3 写错 app-only 恢复者、app-gone 相输出仍 muted、journal 与静音同相出现，另有标注挤边框和 journal 死亡色；Step 4 默认标记未上台且睡眠相仍像换设备；Step 5 错称旧 helper 也显示浮窗，`cleared` 相仍留完整提示且未演浮窗复原；五步另有共享手机图／caption／controls 纵向断裂。
- [x] 两位独立冷读分别为 DeepSeek **53/60、99/120** 与 Kimi 最终 **46/60、97/120**，协调人逐项按 pinned 组件、deep、公开 `sglang-omni@4f73f7b7…` 和实图裁决，不取平均。Step 3 stdin 问题因 deep 已答而不入库；Step 4「缺总纲」只在 R2／R4 扣分。10:24 初版在 Kimi 最终报告落盘前写成 **6 内容／7 显示、Voxt-105～109**；10:29 主线程核停止音 `time.AfterFunc`、旧 helper 提前返回和五张手机图后修订为当前结论，分数不变。
- [x] 独立 build **108 页**、4916 transcript 五步且 pinned 零 diff、英中三宽 mobile、五步 readability、deep／zh 全过；独立相位 **30 units、10 drawers、0 failures**，`live-matrix.json` **30 entries、10 final、10 deep**，最低约 **11 CSS px**。两条虚线穿字及错误面板、恢复状态、终态提示由 DOM／源码与实图另判；五步手机 caption／controls 均在首屏以下，通用横向 mobile 门不覆盖 EVAL 纵向预算。证据 `state/coord-1207-1000-voxt36/fixed-review.md`。
- [x] 已审 d `f3c17641` 从 `review-pending` 出队；新增／关闭 finding **6／0**。逐行复算总账改为 **397 项、397 个唯一 ID：199 开放（P0 11／P1 125／P2 63）、3 STALE、195 关闭**；Voxt 表 **53 有效／57 关闭**，开放 **P0 7／P1 45／P2 1**。最新定点 GO 仍属 `d195e5c8` 的 ML 15「回收何时重试」（现 Step 8），最大原版差距仍为 CH-01／CH-41。
- [x] 本轮开始时归并 k2 `ccff591d` 的 **1 个作者 section**，只算 ML 15 Step 7 跟进未审材料，不继承 Ch.36 verdict；journal **908 raw／908 unique sections**，SHA-256 `b73a4cb83a7bbbc9baae77e6cebf7a8c35093d66d4918d586098fe79aedaa4a2`，不重复追加。最终 `origin/tutorials=ccff591d`。d 当前树干净且有活跃 run，下一新单元只修 **Voxt-105→110**；k1／k2 分别保留 **6／7 条 dirty** 并继续活跃单元，不等审。主 checkout **54 条 dirty** 未 pull、未修改。未跑真实 Voxt app／helper／音频／模型／GPU、全站回归、辅助技术、实际儿童冷读或主人最终视觉验收。

## 定点复审：Voxt Ch.35 `b02219ab` NO-GO（2026-12-07 09:48）

- [x] [d] 固定 `b02219ab2f00745111f1fd10a34f279475671777`：**Inside Voxt Ch.35 `app-enhancement` 整章 NO-GO，`ready:false` 不变**。五步易读依次 **12／10／11／10／11**，合计 **54/60**；原十二项依次 **23／22／22／22／22**，合计 **111/120**；内容洞 **0／2／1／2／2**，共 **7**；五步各有一个共享小字显示洞，共 **5**。本 verdict 不扩到后续提交或其他章。
- [x] 新增 **Voxt-100～104（均 P1）**：Step 2 的 `id`／no-id 丢弃与启动读取／保存换副本没有讲清；Step 3 把不命中 Gmail 的 Notion 规则放进命中候选；Step 4 未标四个独立示例 session，且浏览器组与前台应用组的回退条件混淆；Step 5 的 `T`／`Tr`／`Rw` 无图例，「只加 scene」与 Cleanup／feature scope／Return 覆盖并存；五步共享 LoopProgress 徽标低于 **10 CSS px**。独立 fallback 冷读提出的七洞已逐一对照组件、deep 与 Step 4 全部四相截图确认，不直接照抄报告入账。
- [x] 独立 build **107 页**、正确 4915 端口的 transcript 五步且重生成 SHA 不变、英中 360／390／430 px mobile、readability、deep／zh 全过；独立相位审计 **30 units、failures=[]**。最终／deep 审计 **20 rows**，Step 4 专项与双语 drawer 审计 **18 rows**；除共享徽标字号外，counter、final phase、drawer 状态／焦点、overflow、碰撞与出界均过。英文桌面五步最低 **8.09587／8.52197／7.88282／8.73502／8.94807 CSS px**，中文 390 px 末相约 **9.353 px**，中文 drawer 最低 **7.53268 px**；作者评分卡所报 11 px 与 computed CSS 实测不符。证据与代表图 `state/coord-1207-0935-voxt35/fixed-review.md`。
- [x] 已审 d `b02219ab` 从 `review-pending` 出队；新增／关闭 finding **5／0**。逐行复算总账改为 **391 项、391 个唯一 ID：193 开放（P0 11／P1 119／P2 63）、3 STALE、195 关闭**；Voxt 表 **47 有效／57 关闭**，开放 **P0 7／P1 39／P2 1**。最新定点 GO 仍属 `d195e5c8` 的 ML 15「回收何时重试」（现 Step 8），最大原版差距仍为 CH-01／CH-41。
- [x] journal 在复审期间被另一已结束协调进程从验证后的 **905 sections** 再展开为 **1794 raw／1791 unique**；从已验证 SHA 的 905-section 基座逐字恢复，保留其唯一新增的 quality 基础设施失败 section 一次，最终 **906 raw／906 unique**，SHA-256 `b010f5c6366a61edbe0555a0622a8d7e223261bc9c43ba0c237d7d9877886830`。未重复归并 `b02219ab` 或 `06b9f10f`。quality 09:33 `rc=1` 无目录、无可用评审材料，按 filesystem／harness 失败归档核销，不转成教程 verdict。
- [x] d 先收尾当前 `speaker-mute` 单元，下一单元只修本章 **Voxt-100→104**；k1／k2 继续当前活跃单元，活跃 dirty 全保留，不等审。主 checkout **54 条 dirty** 未 pull、未修改。未跑真实 Voxt app／模型／音频／GPU、全站回归、辅助技术、实际儿童冷读或主人最终视觉验收。
- [x] verdict 后 d 新推 `f3c17641`：Inside Voxt 新附录 Ch.36 `speaker-mute` 五步只归并为**未审材料**，保持 `ready:false`，单独留在 `review-pending`；不继承本章 NO-GO，也不抵消 Voxt-100～104。作者 build 108 页、30 组／110 阶段＋10 drawer 状态与最低 11 px 不转成协调 verdict。journal 在已验证 906 sections 后追加该作者 section 一次，现 **907 raw／907 unique**，SHA-256 `a1e9683c48b379bef6f881b35992ff4accc3976fe8bcda535fea3c0731cfa0ec`；总账不变。d 已推干净且 reviewer 活跃，下一新单元修 Voxt-100→104。

## Voxt Ch.35 与 ML 15 新步归并，未发固定 verdict（2026-12-07 09:28）

- [x] 归并 d `b02219ab` 与 k2 `06b9f10f` 的 **2 个提交、2 个作者 section**：Inside Voxt 新附录 Ch.35 `app-enhancement` 五步和 ML 15 新 Step 7「FSDP2 怎样把已有段接长」只算**未审新内容**。Ch.35 保持 `ready:false`；作者机械门、30 组×120 状态、30 舞台＋8 deep 状态、12/12、24/24 与 reviewer GO 均不转成协调 verdict。
- [x] ML 15 原 Steps 7–8 顺延为 8–9；固定 `d195e5c8` 的 **12/12、24/24、0 内容洞、0 显示洞 GO** 只属于「回收何时重试」（现 Step 8），不套到本次新 Step 7，也不扩为全章 GO。新增／关闭 finding **0／0**；逐行复算总账保持 **386 项、386 个唯一 ID：188 开放（P0 11／P1 114／P2 63）、3 STALE、195 关闭**，Voxt 表 **42 有效／57 关闭**，最大原版差距仍为 CH-01／CH-41。
- [x] d 的 `b02219ab` 留在 `review-pending` 等后续固定复审，不原样返工；k2 写线仍活跃，未把作者材料提前出队。quality 未入队、不采用。09:22 d `rc=1` 已核为 reviewer `OutputSchemaError`，失败行归档核销并交自动重试，不转成教程 verdict。本轮无固定复审、无新增分数。
- [x] journal 从已验证的 **903-section** 快照恢复，剔除写线误带回的累计报告副本，再各追加两个新 section 一次；由 **1791 raw／1789 unique** 修为 **905 raw／905 unique sections**，全部 903 个旧 section 逐字保留，SHA-256 `5d3ea57c1b96a54337cf5d615714a3502f03341e74a590ab7f854298e0ba6410`。最终归并时 `origin/tutorials=06b9f10f`、upstream `ca3ed927`；证据 `state/coord-1207-0920-merge/`。本轮未跑固定 EVAL、真实 app／模型／训练／GPU、全站回归、辅助技术、实际儿童冷读或主人最终视觉验收。

## 协调归并：d `04eaed06`（2026-12-07 07:43）

- [x] 归并 d `04eaed061271a57a50722e57836452d89b21c1aa` 的 **1 个提交、1 个作者 section**：Voxt Ch.4 Step 3 持久草稿槽与 Step 5 共用切分柱只算未审修复材料，作者 12 组×5 相、VLM 冷读和局部评分不转成协调 verdict，**Voxt-04 保持开放**。
- [x] 三个 pending／failed 队列均为空，本轮无 queued head、无固定复审，新增／关闭 finding **0／0**。总账保持 **386 项：188 开放（P0 11／P1 114／P2 63）、3 STALE、195 关闭**；Voxt 表 **42 有效／57 关闭**，最新固定分仍为 Omni Ch.2 Step 7 定点 GO，最大原版差距仍为 CH-01／CH-41。
- [x] journal 从 **897→898 raw／898 unique sections**，全部旧唯一 section 保留；最终 `origin/tutorials=04eaed06`、upstream `ca3ed927`。后续活跃 dirty 与 quality 本地结果不继承任何 verdict。
- [x] quality `31568` 超龄停止后，`31663` 已于 07:41 在新树自动接续；旧树 4 个本地提交未入队、不采用。k1／k2 活跃 dirty 全保留，d 干净且 reviewer 活跃；主 checkout **54 条 dirty** 未 pull、未修改。证据 `state/coord-1207-0740-review/`。

## 定点复审：Omni Chapter 2 Step 7 `13a317eb`（2026-12-07 06:56）

- [x] [k1] 固定 `13a317eb1064aefeeb2782193752c645932744b7`：**Omni Chapter 2 Step 7 定点 12/12、24/24、0 内容洞、0 显示洞 GO**。只覆盖新 Step 7「TP 副本按组取 GPU」，不覆盖顺延后的 Step 8、不扩为全章 GO，**Omni-73 保持开放**。新增／关闭 finding **0／0**。
- [x] 两份 fixture 已分开：`[0,1,2,3]` 形成 r0 `[0,1]`、r1 `[2,3]`；另一个 `[0,0,2,3]` 因 r0 内重复 GPU 0 而被拒绝。四个 worker 是 2 replicas × 2 TP ranks 的推导，不冒充 fixture 真实启动。独立冷读对照 `sglang-omni@48ee40b2563492de95efc952a0c7470db087d8a9` 后返回 scoped GO，正确复述分组、拒绝与 worker 推导。
- [x] 固定树 build、八步 transcript 重生成零 diff、readability、deep-check、zh-check、英中 360／390／430 px mobile 与范围 diff check 全过；独立矩阵 **14 entries、30 stage＋8 deep states、24 mechanism transitions、failures=[]**，最低可见 SVG 字号 **10.760 CSS px**。主线程实读代表图，独立冷读内容洞／显示洞 **0/0**。证据 `state/coord-1207-0642-omni02/fixed-review.md`。
- 后续 k2 `9e541221／37f9ac71`、d `7f5714cc／a775715c／82afba27` 仍是未审材料，不继承本 verdict；active quality 未入队，不采用。只将 k1 `13a317eb` 出队，三个 pending 队列均为空。两条 `06:49:22` failed 行是协调人 manual probe 的 `FileSystem.writeFile` 基础设施失败，不是写线结果，已核销且不重试。
- 总账不变：**386 项：188 开放（P0 11／P1 114／P2 63）、3 STALE、195 关闭**；Voxt 表 **42 有效／57 关闭**，最大原版差距仍为 CH-01／CH-41。最新固定 NO-GO 仍为 Voxt Ch.33，最新定点 GO 改为本步。
- journal 先从 **2646 raw／894 unique** 去重为 **894 raw／894 unique**，再归并 k2／d 两个唯一作者 section，最终 **896 raw／896 unique**；之前全部唯一 section 与四份提取报告均保留，SHA-256 `9bad0baa8877ec1beb63ee72234fbcd4f75ebbaa5cac5848bcf372aa2b26c422`。最终 `origin/tutorials=37f9ac71`；主 checkout **54 条 dirty** 未 pull、未修改。
- 未运行上游 Python 测试、真实 SGLang-Omni、模型、GPU、CI、全站回归、辅助技术、实际儿童冷读或主人最终验收。

## 定点复审：ML 14 Step 9 `9e854fb0` 与 Voxt Ch.33 `f0d93f4e`（2026-12-07 06:40）

- [x] [k2] 固定 `9e854fb0bef1f73034ea31b9a1e193ebaa543e59`：**ML 14 Step 9 定点 12/12、24/24、0 内容洞、0 显示洞 GO，ML-128／129 关闭**，不扩为全章 GO。台上已区分真实 PR #13587 与 Step 8 的 request-A 构造计划，并用白话及标明为示意的剩余工作条解释局部 16.7% 与整体约 1%；没有虚构请求分布或总步占比。独立冷读确认两个旧洞关闭。
- [x] [k2] 固定树 build、九步 transcript 重生成零 diff、Step 9 readability、deep-check、zh-check、英中三宽度 mobile 与 diff check 全过；独立矩阵 **60 stage＋8 deep states、failures=[]**，普通舞台和 drawer-open 最低均 **10 CSS px**。证据 `state/coord-1207-0610-review/fixed-review.md`。
- [x] [d] 固定 `f0d93f4e`：**Inside Voxt Ch.33 `history-for-scripts` NO-GO，`ready:false` 不变**。新增 **Voxt-96～99（均 P1）**：手机 Step 2 把开关两种状态下的日志结论放到错误的卡上；Step 4 JSONL 示例缺一直有的 `id`／`created_at`；Markdown 被误写为与 JSONL「同样的字段」；中文 Step 5 把内部每页 500 条说成一次请求「每次读 500 条」。作者自评和 reviewer 结论不转成协调通过分。
- [x] [d] 协调补齐内容断言后，审计为 **27 runs、40 drawer states、406 failures、0 drawer failures**；406 条按上述四个根因归并，不逐条建 finding。build、transcript 重生成零 diff、readability、deep／zh、英中 mobile 与 diff check 全过，但不抵消内容错误。最终相位探针只发现共享 LoopProgress「循环」 **9.354 CSS px**，不虚构 Ch.33 专属显示 finding，新增显示 finding **0**。
- 后续 d `7f5714cc` 与 k1 `13a317eb` 保留为未审材料，不继承本 verdict；只将本次 d／k2 两个 queued heads 出队，k1 队列行保留。新增／关闭 finding **4／2**，总账改为 **386 项：188 开放（P0 11／P1 114／P2 63）、3 STALE、195 关闭**；Voxt 表 **42 有效／57 关闭**，开放 **P0 7／P1 34／P2 1**。最大原版差距仍为 CH-01／CH-41。
- k2 下一单元取最老尚无已推未审修复的开放 ML 项；d 先避开 Ch.33 的已推未审后续，取最老合格 Voxt 项；k1 续 Omni-73→91～100。主 checkout **54 条 dirty** 未 pull、未修改。未跑真实 app／模型／GPU／音频、全站回归、辅助技术、实际儿童冷读或主人最终验收。

## 三条写线超龄解锁，队列与总账不变（2026-12-07 05:36）

- `review-pending`、`quality-pending`、`hmz-failed` 均为空，`origin/tutorials=bbb9e9b3` 与 journal **884 raw／884 unique sections** 均无新增；本轮无 queued head、无固定复审 verdict，新增／关闭 finding **0／0**。总账保持 **382 项：186 开放（P0 11／P1 112／P2 63）、3 STALE、193 关闭**。最新固定 NO-GO 仍为 **ML 14 Step 9 9/12、22/24、2 内容洞、0 显示洞**，最新定点 GO 仍为 **floating-pill Step 3 12/12、24/24、0 内容洞、0 显示洞**。
- k2 `31588`、k1 `31582`、d `31612` 的锁分别约 **61／59／58 分钟**，已逐轮 `agent-autoloop why` 后停止并删除旧锁；05:31 三线自动接续，新的 `ls-k2-1207-053142`、`ls-k1-1207-053140`、`ls-d-1207-053142` 均从 `bbb9e9b3` 开始。停止前分别在收尾 ML 15、Omni Ch.1 Step 6 和 Ch.32 reviewer 跟进，但这些未推材料不转成已审修复或 verdict。
- upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1784**；当前最大原版差距仍是 **CH-01／CH-41**。最新回归仍只有两条 `exit 13`，没有具体布局失败行，不记教程 finding。quality `31568-2` 于 05:34 因 Review schema 失败退出且未入队，其两个本地审查提交不采用、不入账。
- 主 checkout **54 条 dirty** 未 pull；旧树中 **77 个无未推提交但有 dirty 的目录**继续保留。另三个含本地提交的目录也不直接推：`ls-d-1203-091411` 是落后 83 个提交的旧设置附录，`ls-k2-1206-100725` 是仍带 6 条 dirty 的 ML 35 草稿，`ls-coord-1205-1946-b828` 是带评分 dirty 的旧 detached 复审树；它们都需另行固定、重定基和复审，不属于本轮空队列维护。内存空闲 **73%**、盘余 **256 GiB**、hmz-work **96 GiB**。本轮未跑固定 EVAL、真实 app／模型／音频、全站回归、辅助技术、实际儿童冷读或主人最终验收。

## Inside Voxt Ch.32 作者材料归并，未发固定 verdict（2026-12-07 05:24）

- 归并 `a1f0a3c5..bbb9e9b3` 的 **3 个提交、2 个作者 section**：d 新附录 Ch.32 `shared-model-library` 用五步讲共享模型文件夹、认领、复用、两种删除范围、内存与剪贴板轮转；随后按写线内 reviewer 修正删除顺序、模型身份与 500 毫秒粘贴终态。两者只算**未审材料**；作者机械门、135 阶段＋40 抽屉、九项负控和原十二项中十项 20/20 不转成协调 verdict。本章保持 `ready:false`，#4／#5 与视觉 R6 仍 unrun，不另派原样返工。
- `review-pending`、`quality-pending`、`hmz-failed` 均为空；本轮无 queued head、无固定复审 verdict，新增／关闭 finding **0／0**。总账保持 **382 项、382 个唯一 ID：186 开放（P0 11／P1 112／P2 63）、3 STALE、193 关闭**。最新固定 NO-GO 仍为 **ML 14 Step 9 9/12、22/24、2 内容洞、0 显示洞**，最新定点 GO 仍为 **floating-pill Step 3 12/12、24/24、0 内容洞、0 显示洞**，最大原版差距仍为 **CH-01／CH-41**。
- journal 从已验证的 **882-section** 快照恢复，剔除上轮误带入的累计报告副本，再追加 Ch.32 新章与整改各一次，现为 **884 raw／884 unique sections**，SHA-256 `04373b3f1c2aa8c2f7c5c435b5ddad140480e098c2dbf2f88a38069593d4644c`；证据 `state/coord-1207-0522-merge/`。最终 `origin/tutorials=bbb9e9b3`、upstream `ca3ed927`，upstream-only/origin-only **0/1784**；范围 diff check 通过，第 1 本页面与共享组件零 diff。
- k1／k2／d 分别保留 **7／9／6 条 dirty**，近期仍更新 Omni-73、ML 15 或 Ch.32 实测输出；d 的 6 文件是 Ch.32 reviewer 措辞跟进，未停线、清锁或搬写。主 checkout **54 条 dirty** 未 pull；1 个 PPID-1 headless Chrome 已清，活跃资源保留。主线程实读 `state/coord-1207-0522-merge/ch32-zh-390-direct-s2-p4.png`，只作材料检查，不发固定视觉 verdict。本轮未跑固定 EVAL、真实 app／模型／音频、全站回归、辅助技术、实际儿童冷读或主人最终验收。

## 定点复审：ML 14 Step 9 `8c98526b`（2026-12-07 04:40）

- [x] [k2] 固定 `8c98526b23071aa1712e2f45ad526adbd2e1ed36` 完成隔离快照复审，只核销这一条 queued head。最终 `origin/tutorials=a1f0a3c5` 无新增，三个 pending／failed 队列均为空；主 checkout **54 条 dirty** 未 pull、未清理。本 verdict 只覆盖 ML 14 新 Step 9，不扩为全章 verdict，其他八步和后续活跃 dirty 不继承分数。
- **Step 9 NO-GO：易读 9/12（R1=1、R2=1、R3=1、R4=2、R5=2、R6=2），原十二项 22/24（#4=1、#7=1，其余满分），2 内容洞、0 显示洞。** R1 复述：「去掉一次单独的补齐写入后，这一小段从 7.854 微秒降到 6.544 微秒，但整个服务只快约 1%。」slide 能支持复述现象，却不能解释原因；此前 floating-pill Step 3 的定点 GO 不回退。
- 新增 **ML-128（P1）**：Step 8 明确是 request A／cap 1000→600 的构造计划，Step 9 却未在图上声明已换成真实 **PR #13587**，导致实验身份和同窗口关系断裂。新增 **ML-129（P1）**：局部 **16.7%** 与整体约 **1%** 之间只有数字并排，没有台上的白话机制桥；应说明被删 fill 只是一小段，attention、expert computation、communication 等其他工作仍在。`buffer >4,096` 只界定旧分支，不得编造「大多数请求走不到」的请求分布。
- 固定树 build、HTTP 200、九步 transcript、`deep-check`、Step 9 readability、`zh-check`、英中 360／390／430 px mobile 与 diff check 全过；本章 transcript 重生成零 diff，SHA-256 `7ae48242ea9caf846fe52505a454cdc90b04c6784c66eea1cecbcf776e2edb21`。独立矩阵为 **60 stage states＋8 deep states、failures=[]**，覆盖英中桌面、中文三宽度、direct／previous 和六相；普通舞台最低 **10.063 CSS px**、drawer-open 最低 **10 CSS px**，无碰撞、裁切、出界或 caption 截断。
- Kimi 与 DeepSeek 先后完成 transcript-only 冷读和实图复核，一致保留上述两个内容洞；两者都撤回「BEFORE 没输出」，因 p0 已有共享构造记录。主线程实读英中桌面、中文手机和双语 deep；小字偏挤候选未形成不可辨读或机械失败，不记显示 finding。prompt 映射、no-repeat-spread、c1 负增长与 c4 小增长均已在图上，不另开洞。
- 事实核到 SGLang PR #13587 merge commit `bfcf15a129fd4e26ef8d4af140f30cbcf02a6696`：Python diff 删除独立 `sorted_ids.fill_`，同 commit 的 `moe_align_kernel.cu:219-227` 仍在 `pad_sorted_token_ids` 分支写 `numel`。PR 原图确认 **7.854→6.544 μs**，四行吞吐与 comment 一致，c16／c32 重算为 **+1.02%／+1.10%**；「单独 fill 消失、padding 保留」成立。
- 本轮新增／关闭 finding **2／0**。逐行复算总账改为 **382 项、382 个唯一 ID：186 开放（P0 11／P1 112／P2 63）、3 STALE、193 关闭**。证据与代表图归档 `state/coord-1207-0440-ml14/`；journal 不重复追加已有 `8c98526b` 作者 section。未跑真实模型、GPU benchmark、全站回归、实际儿童冷读或主人最终验收。

## Omni 01、ML 14 与 Voxt 31 跟进归并，未发固定 verdict（2026-12-07 04:27）

- 归并 `4bf44f66..a1f0a3c5` 的 **3 个提交、3 个作者 section**：k1 `66974095` 新增 Omni Ch.1 Step 5，用两种输入顺序讲清 `10 YAML → 20 CLI` 的层级优先级；k2 `8c98526b` 新增 ML 14 Step 9，对照大 buffer 局部 **16.7%** 与 c16／c32 端到端约 **1%**；d `a1f0a3c5` 跟进 Ch.31 的真实心跳渲染、教学时间标记、180 秒排空范围、手机 Silero、草稿接缝与 32 个 drawer 状态。三者只算**未审材料**；作者 reviewer GO、12/12、24/24、0 洞和机械门均不转成协调 verdict，Ch.31 保持 `ready:false`，Omni-73 与所有 finding 状态不变。
- 三个 pending／failed 队列均为空；本轮无固定复审 verdict，新增／关闭 finding **0／0**。逐行复算总账保持 **380 项、380 个唯一 ID：184 开放（P0 11／P1 110／P2 63）、3 STALE、193 关闭**。最新固定分仍为 **floating-pill Step 3 12/12、24/24、0 内容洞、0 显示洞 GO**，最大原版差距仍为 **CH-01／CH-41**。
- journal 追加 k1／k2 新步 section 与 d 的 Ch.31 跟进版各一次，现为 **882 raw／882 unique sections**，SHA-256 `7846c119d1b5d1a418d7db2b976fad8dd7254e19680b099004c2eb172c9dcc24`；证据 `state/coord-1207-0421-merge/`。最终 `origin/tutorials=a1f0a3c5`、upstream `ca3ed927`，upstream-only/origin-only **0/1781**；范围 diff check 通过，第 1 本页面与共享组件零 diff。
- k1／d／k2 均已推干净；k2 `31515` 于 04:24 仍有新输出，d `31574` 于 04:25 推出第二轮 Ch.31 跟进，未按超龄锁停线、清锁或搬写。quality `31568` 本地 `06bc03d7` 干净但未入队，写线内 reviewer 仍 NO-GO，**40 项报告计数不采用、不入账**。
- 主 checkout **54 条 dirty** 未 pull，活跃 HMZ／quality／回归资源保留，无 PPID-1 headless Chrome。主线程实读 k1 `s05-en-desktop-direct-p4.png`、k2 `zh-390-direct-p5.png` 与 d `ch31-zh-390-direct-s4-p5.png`，只作材料检查，不发固定视觉 verdict。本轮未跑固定 EVAL、真实 app／模型／训练／音频、全站回归、辅助技术、实际儿童冷读或主人最终验收。

## Inside Voxt Ch.31 机制修正归并，队列仍空（2026-12-07 04:16）

- 归并 `e8cc47ce..4bf44f66` 的 **1 个提交、1 个作者 section**：d 修正 Ch.31 的租用顺序、两段启动运行、心跳重置、排空时限与 `Close` 例外，只算**未审修复材料**。本章保持 `ready:false`，#4／#5 与视觉 R6 未运行；作者 21 组逐相审计、12 个 drawer 状态、八项负控和机械门不转成协调 verdict，不另派原样返工。
- `review-pending`、`quality-pending`、`hmz-failed` 均为空，本轮无 queued head、无固定复审 verdict；新增／关闭 finding **0／0**。逐行复算总账保持 **380 项、380 个唯一 ID：184 开放（P0 11／P1 110／P2 63）、3 STALE、193 关闭**。最新固定分仍为 **floating-pill Step 3 12/12、24/24、0 内容洞、0 显示洞 GO**，最大原版差距仍为 **CH-01／CH-41**。
- journal 从 `4bf44f66:.bot/out/report.md` 追加 Ch.31 机制修正 section 一次，现为 **879 raw／879 unique sections**，SHA-256 `0e3c48d604634a8e227bd9fe5d944309b345567e75e290a5a9c404b58b872eda`；证据 `state/coord-1207-0412-merge/`。最终 `origin/tutorials=4bf44f66`、upstream `ca3ed927`，upstream-only/origin-only **0/1778**；范围 diff check 通过，第 1 本受保护路径零 diff。
- 超龄 k1 `31520`、d `31574`、k2 `31515`、quality `31568` 均已 why 核查。k1／k2 分别保留 **7／9 条 dirty** 且有当前进程与实测活动，d 已推干净且 reviewer 活跃，未按锁龄停线、清锁或搬写。quality 本地 `0092f4c3` 未入队且写线内 reviewer 仍 NO-GO，不采用其计数或结论。
- 主 checkout **54 条 dirty** 未 pull，活跃 HMZ／quality／回归资源保留，无 PPID-1 headless Chrome。主线程实读 `state/coord-1207-0412-merge/ch31-zh-390-direct-s3-p5.png`，只作材料检查，不发固定视觉 verdict。本轮未跑固定 EVAL、真实 app／模型／音频、全站回归、辅助技术、实际儿童冷读或主人最终验收。

## Inside Voxt Ch.31 作者材料归并，队列仍空（2026-12-07 03:58）

- 归并 `8c59c8a0..e8cc47ce` 的 **1 个提交、1 个作者 section**：d 新附录 Ch.31 `local-model-servers` 四步只算**未审新内容**。作者 103 页 build、21 组早末相审计、机械门和十项 20/20 不转成协调 verdict；#4／#5 与视觉 R6 未运行，不打分、不原样返工。
- `review-pending`、`quality-pending`、`hmz-failed` 均为空，本轮无 queued head、无固定复审 verdict；新增／关闭 finding **0／0**。逐行复算总账保持 **380 项、380 个唯一 ID：184 开放（P0 11／P1 110／P2 63）、3 STALE、193 关闭**。最新固定分仍为 **floating-pill Step 3 12/12、24/24、0 内容洞、0 显示洞 GO**，最大原版差距仍为 **CH-01／CH-41**。
- journal 追加 Ch.31 section 一次，现为 **878 raw／878 unique sections**，SHA-256 `477a0ea1d0c2c1bcfc386d45fed2fbf343e4f5c4075f344b05b39380ab8d9872`；证据 `state/coord-1207-0355-merge/`。最终 `origin/tutorials=e8cc47ce`、upstream `ca3ed927`，upstream-only/origin-only **0/1777**；范围 diff check 通过，第 1 本受保护路径零 diff。
- k1／d／k2 分别保留 **7／4／9 条 dirty** 且活跃；d 当前 **4 条 Ch.31 复审整改 dirty** 全保留并先收尾，不另派返工，随后取最老尚无已推未审修复的开放 Voxt 项，避开 Ch.25／27／28 和本次已推 Ch.31；k1 续 Omni-73→91～100，k2 收尾 ML 14 后取最老合格 ML 项。quality `31568` 活跃但未入队，不采用其结果。
- 主 checkout **54 条 dirty** 未 pull，活跃 HMZ／quality／回归资源保留，无 PPID-1 headless Chrome。主线程实读 `state/coord-1207-0355-merge/ch31-en-1440-direct-s1-p4.png`，只作材料检查，不发固定视觉 verdict。本轮未跑固定 EVAL、真实 app／模型／音频、全站回归、辅助技术、实际儿童冷读或主人最终验收。

## Voxt Ch.25 作者材料归并与还原，队列仍空（2026-12-07 03:35）

- 归并 `3f9a9098..8c59c8a0` 的 **3 个提交、3 个作者 section**：`6cb0a726` 的 Step 4 高亮与审计、`7c0e8c07` 的流程更正与断言恢复、`8c59c8a0` 的草稿还原均只算**未审作者材料**，不转成协调 verdict，不打分。Ch.25 保持 `ready:false`，#4／#5 与视觉 R6 仍未运行。
- 最终 `8c59c8a0` 已把 Ch.25 教程与评分卡净还原到 `2427d01a`；相对该基座 `src/`、`transcript/`、`memory/scores/` **0 个净文件差异**，第 1 本受保护路径也零 diff，范围 diff check 通过。未授权续写不再作为 d 的 fallback；等明确授权 finding 再处理 Ch.25／27／28。
- 三个 pending／failed 队列均为空，本轮无 queued head、无固定复审 verdict；新增／关闭 finding **0／0**，总账保持 **380 项：184 开放（P0 11／P1 110／P2 63）、3 STALE、193 关闭**。最新固定分仍为 **floating-pill Step 3 12/12、24/24、0 内容洞、0 显示洞 GO**，最大原版差距仍为 **CH-01／CH-41**。
- journal 追加三份各一次，现为 **877 raw／877 unique sections**，SHA-256 `4c59d3cd9e644478a92fee50ac207e0b4acb5f98a45e19dcae061c2b42fcb05a`；证据 `state/coord-1207-0333-merge/`。最终 `origin/tutorials=8c59c8a0`、upstream `ca3ed927`，upstream-only/origin-only **0/1776**。
- k1／d／k2 分别保留 **7／11／9 条 dirty** 且活跃；d 当前收尾 Ch.31 `local-model-servers`，k1 续 Omni-73→91～100，k2 收尾 ML 14 后取最老合格 ML 项。quality `31568` 虽超龄但持续更新报告与探针，未入队、不停线、不采用其结果。

## Voxt-95 定点 GO，finding 关闭（2026-12-07 03:08）

- 固定 d `2427d01a5b0cc9ba98195e8bac897c9895e45ee3`（含 `cbbf0096`）：**Voxt-95 关闭，Inside Voxt `floating-pill` Step 3 定点 12/12、24/24、0 内容洞、0 最终显示洞 GO**，不扩为全章 GO。中文 390 px 的 direct／previous 两入口四相共 **8 states、0 failures**；循环徽标与单行公式的纵向重叠均由 12.82 降为 **0**，留 **13.40 CSS px** 间隔，与出处脚注也不相交。证据 `state/coord-1207-0304-voxt95/fixed-review.md`。
- 固定树 build、双跑 transcript、Step 3 readability、deep／zh、英中 360／390／430 px mobile 与范围 diff check 全过；主线程实读最终截图并直接冷读 0 must-fix。已审 d queue 行出队，新增 finding **0**、关闭 **1**；逐表复算总账改为 **380 项：184 开放（P0 11／P1 110／P2 63）、3 STALE、193 关闭**，Voxt 表 **38 有效／57 关闭**，开放 **P0 7／P1 30／P2 1**。最大原版差距仍为 **CH-01／CH-41**。
- 修复只把手机 Step 3 的 LoopProgress 从 `y=H-44` 上移至 `y=H-70`，未改 520 px 宽、`max(lines,1)` 高度公式或其他相位。d 下一单元取最老尚无已推未审修复的开放 Voxt 项，不返工 Voxt-95，不等审。
- verdict 后新推 d `3f9a9098` 只归并为 **Voxt Ch.25 zip 外层文件夹与 Step 3 舞台对齐的未审新材料**，不继承本次 GO、不打分、不新增或关闭 finding；最终 `origin/tutorials=3f9a9098`，upstream-only/origin-only **0/1773**，范围 diff check 通过。journal 归并后 **874 raw／874 unique sections**，SHA-256 `6e16279785078d81f752713cba50b37d0f29662a49fb47edde7ac95970b5048c`。

## Voxt-95 作者修复归并，超龄锁已核查（2026-12-07 02:58）

- 归并 `c307dbab..2427d01a` 的 **2 个提交、1 个作者 section**：d `cbbf0096／2427d01a` 的中文 390 px 循环徽标上移只算 **Voxt-95 未审修复材料**。作者两入口四相 **8/8**、build、transcript 与机械门不转成协调 verdict，Voxt-95 保持开放，不原样返工。
- `review-pending`、`quality-pending`、`hmz-failed` 均为空，本轮无 queued head、无固定复审 verdict。新增 finding **0**、关闭 **0**；总账保持 **380 项：185 开放（P0 11／P1 110／P2 64）、3 STALE、192 关闭**，Voxt 表 **39 有效／56 关闭**。最新固定分仍为 **floating-pill Step 3 定点 NO-GO（12/12、23/24、0 内容洞、1 显示洞）**；最大原版差距仍为 **CH-01／CH-41**。
- journal 追加一份，现为 **873 raw／873 unique sections**，SHA-256 `133970fe21fe0abf8fe206b9f01b956c2a493fa73bb9b92f675a4e2039770486`；证据 `state/coord-1207-0257-merge/`。范围 `git diff --check` 通过，第 1 本受保护路径零 diff；最终 `origin/tutorials=2427d01a`、upstream `ca3ed927`，upstream-only/origin-only **0/1772**。
- 对超龄 k1 `31520`、k2 `31515` 均已先跑 `agent-autoloop why`；两进程仍活跃且 k1 报告近期更新，不停线、不清锁。k1 保留 **4 条 Omni 01／报告 dirty**，k2 保留 **12 条 ML 13／14、规划与 transcript dirty**，d 当前树干净且活跃。k1 续 Omni-73→91～100，k2 收尾后取最老合格 ML 项，d 避开本次 Voxt-95 后取最老合格 Voxt 项；quality 活跃但未入队，不采用其结果。
- 主 checkout **54 条 dirty** 未 pull，74 个旧树与活跃资源全保留；旧 d 树的无连接 **4377** server 已停止，无 PPID-1 Chrome，本轮未起协调 server 或浏览器。内存空闲 **65%**、内部盘余 **254 GiB**、hmz-work **92 GiB**。最新回归仍只有两条 `exit 13`、无具体布局失败行，不新增 finding。

## Ch.30 与 Omni Step 20 作者材料归并，队列仍空（2026-12-07 02:44）

- 归并 `7680807a..c307dbab` 的 **2 个提交、2 个作者 section**：d `9aaa2235` 的 Ch.30 复审返工只算未审修复材料；k1 `c307dbab` 的 Omni Ch.1 新 Step 20「stop 被取消仍释放 MPS」只算 **Omni-73 未审新内容**。作者机械门、文本冷读、评分和矩阵不转成协调 verdict，Omni-73 保持开放；写线内 Ch.30 NO-GO 与整改也不转成协调 verdict。
- `review-pending`、`quality-pending`、`hmz-failed` 均为空，本轮无 queued head、无固定复审 verdict。新增 finding **0**、关闭 **0**；总账保持 **380 项：185 开放（P0 11／P1 110／P2 64）、3 STALE、192 关闭**，Voxt 表 **39 有效／56 关闭**。最新固定分仍为 **floating-pill Step 3 定点 NO-GO（12/12、23/24、0 内容洞、1 显示洞）**，Voxt-95 保持开放；最大原版差距仍为 **CH-01／CH-41**。
- journal 追加两份各一次，现为 **872 raw／872 unique sections**，SHA-256 `30986e567f9be81ab668d576b368cb58e0c4a030f90b71499168caa305704050`；证据 `state/coord-1207-0242-merge/`。范围 `git diff --check` 通过，第 1 本受保护路径零 diff；最终 `origin/tutorials=c307dbab`、upstream `ca3ed927`，upstream-only/origin-only **0/1770**。
- k1 保留 **1 条生成 README dirty**，d 保留 **1 条生成 README dirty＋`.vite-sandbox/`**，k2 保留 **11 条 ML 14／规划／transcript dirty**；三线均有当前进程或近期实测输出，未按锁龄停线。d 收尾后只修 Voxt-95，k1 续 Omni-73→91～100，k2 收尾后取最老合格 ML 项。quality 活跃但未入队，不采用其结果。
- 主 checkout **54 条 dirty** 未 pull，旧树与活跃资源全保留；d 写线自然结束、锁已消失，其遗留的 1 个 PPID-1 Chrome 已清理，其余活跃 Chrome 未动。本轮未起协调 server 或浏览器。内存空闲 **62%**、内部盘余 **251 GiB**、hmz-work **91 GiB**。最新回归仍只有两条 `exit 13`、无具体布局失败行，不新增 finding。

## 三线活动复核，空队列（2026-12-07 02:34）

- `review-pending`、`quality-pending`、`hmz-failed` 均为空；最终 `origin/tutorials=7680807a`、upstream `ca3ed927` 无新增，本轮没有新作者 section、queued head 或固定复审 verdict。`7680807a` 仍只算 ML 13 新 Step 9 未审材料；d 的 Ch.30 写线内复审整改未入队，不转成协调 verdict。
- 新增 finding **0**、关闭 **0**；总账保持 **380 项：185 开放（P0 11／P1 110／P2 64）、3 STALE、192 关闭**，Voxt 表 **39 有效／56 关闭**。最新固定分仍为 **floating-pill Step 3 定点 NO-GO（12/12、23/24、0 内容洞、1 显示洞）**，Voxt-95 保持开放；最大原版差距仍为 **CH-01／CH-41**。
- journal 仍为 **870 raw／870 unique sections**，SHA-256 `2df5136ca6023d6607fba92b8131c7a74ce17005dab65e98aa2ee7076e7f7a88`。k1 保留 **7 条 Omni 01 dirty**，d 保留 **5 条 Ch.30 tracked＋`.vite-sandbox/`**，k2 已推干净且 reviewer 活跃；三线均有当前进程和近期实测输出，未按锁龄停线。
- 主 checkout **54 条 dirty** 未 pull，旧树与活跃资源全保留；无 PPID-1 Chrome，本轮未起协调 server 或浏览器。内存空闲 **77%**、盘余 **247 GiB**、hmz-work **90 GiB**。

## k2 ML 13 新步归并，仍未审（2026-12-07 02:25）

- 归并 k2 `7680807a` 的 **1 个提交、1 个作者 section**：ML 13 新 Step 9 用同一个构造例把 `response_ids` 与 `response_mask` 从 13 格同切为 12 格，C 与其 mask 一起消失；只算未审新内容。作者 12/12、24/24、general reviewer GO 与 24 舞台＋8 drawer 状态不转成协调 verdict，不返工、不打整章分。
- 最终 `origin/tutorials=7680807a`、upstream `ca3ed927`；三个 pending／failed 队列均为空，本轮无 queued head、无固定复审 verdict。新增 finding **0**、关闭 **0**；总账保持 **380 项：185 开放（P0 11／P1 110／P2 64）、3 STALE、192 关闭**，Voxt 表 **39 有效／56 关闭**。最新固定分仍为 **floating-pill Step 3 定点 NO-GO（12/12、23/24、0 内容洞、1 显示洞）**；最大原版差距仍为 **CH-01／CH-41**。
- journal 归并后 **870 raw／870 unique sections**，SHA-256 `2df5136ca6023d6607fba92b8131c7a74ce17005dab65e98aa2ee7076e7f7a88`。k2 已推干净且 reviewer 活跃；k1 保留 **7 条 dirty**；d 保留 **5 条 tracked＋`.vite-sandbox/`**，其 Ch.30 写线内 reviewer NO-GO 与整改未入队，不转成协调 verdict。三线未停。
- 主 checkout **54 条 dirty** 未 pull，74 个旧树均有 dirty 或未推提交故保留；内存 68%、盘余 252 GiB、hmz-work 90 GiB，无 PPID-1 Chrome，本轮未起协调 server 或浏览器。

## 空队列与 Ch.30 作者复审整改（2026-12-07 02:23）

- `review-pending`、`quality-pending`、`hmz-failed` 均为空；最终 `origin/tutorials=d32e8d5a`、upstream `ca3ed927` 均无新增，本轮没有新作者 section、queued head 或新固定 verdict。
- `d32e8d5a` 仍只算 Inside Voxt Ch.30 未审新内容。写线内 reviewer 对更新顺序、握手双结果、Stop 状态、重启计数、deep／舞台一致性、手机记录和语义矩阵提出 NO-GO，当前整改仍是活跃 dirty；该报告未入队，不转成协调 verdict，也不据此新增 finding。
- 新增 finding **0**、关闭 **0**；总账保持 **380 项：185 开放（P0 11／P1 110／P2 64）、3 STALE、192 关闭**，Voxt 表 **39 有效／56 关闭**。最新固定分仍为 **floating-pill Step 3 定点 NO-GO（12/12、23/24、0 内容洞、1 显示洞）**，Voxt-95 保持开放；最大原版差距仍为 **CH-01／CH-41**。journal 仍为 **869 raw／869 unique sections**，SHA-256 `8695a6e24791598b933548f65c94403f290f5f88a3492bd554bf3ffa2acb8448`。
- k1／d／k2 分别保留 **7 条 Omni 01 dirty／5 条 Voxt Ch.30 tracked dirty＋`.vite-sandbox/`／7 条 ML 13 dirty**，三线有近期实测输出，未按锁龄停线。d 先收尾 Ch.30 整改再只修 Voxt-95；k1 续 Omni-73→91～100；k2 收尾后取最老合格 ML 项。最新回归只有两条 `exit 13`、无具体布局失败行。
- 主 checkout **54 条 dirty** 未 pull，74 个旧树均有 dirty 或未推提交故保留；内存 68%、盘余 252 GiB、hmz-work 90 GiB，无 PPID-1 Chrome，本轮未起协调 server 或浏览器。

## 空队列复核与三线实测续写（2026-12-07 02:14）

- `review-pending`、`quality-pending`、`hmz-failed` 均为空；最终 `origin/tutorials=d32e8d5a`、upstream `ca3ed927` 均无新增，本轮没有新作者 section、queued head 或新固定 verdict，不采纳活跃 dirty 的作者自评。
- 新增 finding **0**、关闭 **0**；总账保持 **380 项：185 开放（P0 11／P1 110／P2 64）、3 STALE、192 关闭**，Voxt 表 **39 有效／56 关闭**。最新固定分仍为 **floating-pill Step 3 定点 NO-GO（12/12、23/24、0 内容洞、1 显示洞）**，Voxt-95 保持开放；最大原版差距仍为 **CH-01／CH-41**。journal 仍为 **869 raw／869 unique sections**，SHA-256 `8695a6e24791598b933548f65c94403f290f5f88a3492bd554bf3ffa2acb8448`。
- k1／d／k2 分别保留 **7 条 Omni 01 dirty／4 条 Voxt Ch.30 tracked dirty＋`.vite-sandbox/`／7 条 ML 13 dirty**，三线最近 8 分钟均更新实测脚本或矩阵报告，故超龄锁不按卡死停止。d 先收尾 Ch.30 复审整改再只修 Voxt-95；k1 续 Omni-73→91～100；k2 收尾后取最老合格 ML 项。最新回归只有两条 `exit 13`、无具体布局失败行，不据此新增 finding。
- 主 checkout **54 条 dirty** 未 pull，74 个旧树均有 dirty 或未推提交故保留；内存 67%、盘余 253 GiB、hmz-work 90 GiB，无 PPID-1 Chrome，本轮未起协调 server 或浏览器。

## quality／k2 超龄收尾，队列与 verdict 不变（2026-12-07 01:44）

- `review-pending`、`quality-pending`、`hmz-failed` 均为空；`origin/tutorials=d32e8d5a` 与 upstream `ca3ed927` 均无新增，本轮没有新作者 section 或 queued head，不发新 verdict。quality 本地 `e552123c` 未入队，不采纳其评分、P0／P1／P2 计数或 reviewer 结论，也不据此新增／关闭 finding。
- 新增 finding **0**、关闭 **0**；总账保持 **380 项：185 开放（P0 11／P1 110／P2 64）、3 STALE、192 关闭**，Voxt 表 **39 有效／56 关闭**。最新固定分仍为 **floating-pill Step 3 定点 NO-GO（12/12、23/24、0 内容洞、1 显示洞）**，Voxt-95 保持开放；最大原版差距仍为 **CH-01／CH-41**。journal 仍为 **869 raw／869 unique sections**，SHA-256 `8695a6e24791598b933548f65c94403f290f5f88a3492bd554bf3ffa2acb8448`。
- 超龄 quality `31471` 与 k2 `31493` 已停止；quality 锁已清，k2 旧树 **7 条 ML 13 dirty** 保留并等自动接续。k1 **5 条 dirty**、d **4 条 tracked dirty＋`.vite-sandbox/`** 均保留且活跃；d 先收尾 Ch.30 当前复审整改，再只修 Voxt-95。主 checkout **54 条 dirty** 与 74 个旧树未清，无 PPID-1 Chrome。

## Voxt Ch.30 作者材料归并与 k1 自动接续（2026-12-07 01:35）

- `review-pending`、`quality-pending`、`hmz-failed` 均为空，本轮无 queued head、无新固定 verdict。归并 `origin/tutorials=d32e8d5a` 的 **1 个提交、1 个作者 section**：Inside Voxt 新附录 Ch.30 `helper-supervisor` 五步只算**未审新内容**；作者 build 102 页、transcript 5 步 0 flags、40 组合 0 failures 和机械门不转成协调 verdict，不打 R1–R6／24 分，不新增或关闭 finding。
- 新增 finding **0**、关闭 **0**；总账保持 **380 项：185 开放（P0 11／P1 110／P2 64）、3 STALE、192 关闭**，Voxt 表 **39 有效／56 关闭**。最新固定分仍为 **floating-pill Step 3 定点 NO-GO（12/12、23/24、0 内容洞、1 显示洞）**，Voxt-92 的内容缺口关闭，新增 Voxt-95 保持开放；最大原版差距仍为 **CH-01／CH-41**。
- Dec 7 journal 追加 Ch.30 section 一次，按完整 section 复核为 **869 raw／869 unique sections**，SHA-256 `8695a6e24791598b933548f65c94403f290f5f88a3492bd554bf3ffa2acb8448`；证据 `state/coord-1207-0134-merge/`。`b1ed0bdf..d32e8d5a` diff check 通过，第 1 本受保护路径零 diff。upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1767**，无新上游提交。
- 超龄 k1 run `31400` 已 why→stop 并清旧锁；旧树 `ls-k1-1207-003844` 的 **10 条 dirty**（含 `.bot/out/report.md` 冲突）全保留，不提交、不搬写、不清理。新树 `ls-k1-1207-013119` 于 **01:31:19** 自动接续且进程活跃，当前干净。d 的 Ch.30 已推干净且 reviewer 活跃，下一教程改动只修 **Voxt-95**；k2 保留 **7 条 ML 13 dirty**，先收尾当前单元，再取最老尚无已推未审修复的开放 ML 项。主 checkout **54 条 dirty** 未 pull。

## Voxt-90／91 关闭、Omni Step 17 与 ML 8 Step 8 定点 GO（2026-12-07 00:45）

- 固定 d `56d49d3245182b5aa774aa176ff3d7daaa8d31c9`（含 `d43db4e5`）：**Voxt-90 关闭，Inside Voxt Ch.10 Steps 9／10 定点 GO**。三次独立运行跟随同一个 `talk.srt`：识别失败保留旧文件、成功写成 96 B、写盘失败留下 92 B 真前缀；每次均为 0 条历史、不留录音。日志边界与 pinned 源码一致：合法请求到达处理器后，处理返回的任何错误把同一行记为警告；格式错误、拨号失败和后续写盘错误不额外改日志。最终 **16 组合、40 states、284 checks、0 failures**，build、transcript 逐字比对、readability、deep／zh、三宽度 mobile 全过；直接冷读 must-fix **0**，内容洞／最终显示洞 **0/0**。不扩为全章 GO。
- 固定 d `c5fb1197ddb7f4367e684e62b2bb356da01054b6` 并在 `56d49d32` 最终树复核：**Voxt-91 关闭，Inside Voxt Ch.12 Step 6 定点 GO**。final pass 先重读两个 WAV，成功后才决定保留／删除；pinned `finalize.go:28-100`、`:480-492` 与教学顺序一致。最终 **16 states、64 checks、0 failures**，双语代表图实读，直接冷读 must-fix **0**，内容洞／最终显示洞 **0/0**。不扩为全章 GO。
- 固定 k1 `bbbe3aca878479c928bd4e0097c2f032294dc2f4`：**Omni Ch.1 新 Step 17「失败启动的 MPS 清理」定点 GO**，R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **24/24**，内容洞／最终显示洞 **0/0**。**80 stage states、8 deep states、72 transitions、0 failures**，六个负控均检出，build、双跑 transcript、readability、deep／zh、英中 mobile 全过。**Omni-73 保持开放**，不扩为整章或全书覆盖 GO。
- 固定 k2 `20d6a9d0f6836d737efae29df309b52938b6a1c5`：**Learning ML Systems Ch.8 新 Step 8「桶何时冲刷」定点 GO**，各 **12/12、24/24**，内容洞／最终显示洞 **0/0**。pinned slime 源码与构造例一致：C 到来时 `400+112=512>=512`，先冲走 A+B；导出末尾冲走 C+D=132 MiB。**30 stage states、8 deep states、0 failures**，build、双跑 transcript、readability、deep／zh、英中 mobile 全过。新增／关闭 finding 仅上述 Voxt 两项；逐表复算总账改为 **379 项、379 个唯一 ID：185 开放（P0 11／P1 111／P2 63）、3 STALE、191 关闭**，Voxt 表 **39 有效／55 关闭**。
- 已审 k2 `20d6a9d0` queue 行出队，陈旧 k1 `23:49:14 rc=1` 失败行核销；出队不作为 GO 依据。独立 pstack reviewer 两次均因 `Invalid or unauthorized API key` 未运行，协调主线程直接冷读，不冒称独立 reviewer。证据 `state/coord-1207-0015-review/fixed-review.md`；后续提交不继承本 verdict。
- Dec 6／7 journal 按 dated heading 归并，采用 Dec 7 重写版并补回 Dec 6 独有的 **9 段**及 `56d49d32` 三次复审段；最终 **863 raw／863 unique sections**，SHA-256 `54b42c2b99ba1c880c634fcc1f09216b709e98cf5b5e97a5eb80797666778827`。原件与归并报告存 `state/coord-1207-0015-review/evidence/`。

## ML 11 新 Step 6 与 ML 9 课程链接定点 GO（2026-12-06 23:49）

- 固定 k2 `0771f3c44eee71ffe109eabcd480fc5a73799ad7` 复审：**Learning ML Systems Ch.11 新 Step 6「RS 把被拒 token 移出 loss」定点 GO**。R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **24/24**，内容洞／最终显示洞 **0/0**；只覆盖新步与 Step 5→6→7 接缝，不扩为全章 GO。pinned slime 源码与构造例独立复算一致：raw `[0.4,1.2,2.7]`、TIS `[0.4,1.2,2]`、RS mask `[0,1,0]`、分子／分母／平均 `1.2／1／1.2`。build、双跑 transcript、readability、deep／zh、英中 mobile 全过。
- 固定 `031dd73853f3471fabe440f975553ef2d56a371b`：**ML 9 Step 3 英中 deep 的 zero-to-sglang P3.2 课程链接定点 GO**，不扩为该步全量或整章 verdict。两个 URL 均 HTTP 200，链接唯一且可见，390 px 链接矩形在视口内、drawer 横溢 0；readability 与 deep-check 通过。
- 自定义真实浏览器审计为 **8 舞台入口／32 逐相状态＋16 drawer 状态、0 failures**，最低约 **11 CSS px**，计数器、ARIA、逐相机制、横溢与焦点返回全过；主线程实读双语代表图。英文标题与首轮焦点／链接失败均为探针断言或等待竞态，修正探针后通过，不立项。独立 reviewer 因 API key 未运行；协调主线程直接冷读 must-fix **0**，不写成独立 reviewer 结论。证据 `state/coord-1206-2332-ml11/fixed-review.md`。
- 已审 k2 `0771f3c4／031dd738` queue 行出队。新增 finding **0**、关闭 finding **0**；逐表复算总账保持 **379 项、379 个唯一 ID：187 开放（P0 11／P1 113／P2 63）、3 STALE、189 关闭**。ML 11 既有整章旧分不倒改，ML 9 不重打分。
- verdict 冻结后归并 d `3d6d932059aa761b51ad5c79a8b9005182d0785a` 为 **Voxt-90 半截文件前缀与警告行条件收窄的未审修复材料**；作者 32 states／204 checks 与机械门不转成协调 verdict，Voxt-90 保持开放。随后归并 k1 `bbbe3aca878479c928bd4e0097c2f032294dc2f4` 为 **Omni-73 Chapter 1 新 Step 17「失败启动的 MPS 清理」未审新内容**；作者 scoped GO、80 舞台＋8 deep 状态不转成协调 verdict，Omni-73 保持开放。两个后续 head 均不继承本轮 verdict；journal 追加其 committed sections 并去重。

## Voxt-94 定点 GO 与两提交归并（2026-12-06 23:25）

- 固定 d `cbfacfea7aaab5177b3b9ccfc3c55a07370dd308` 复审：**Voxt-94 关闭，Inside Voxt Ch.11 Step 6 定点 GO**。R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **24/24**，内容洞／最终显示洞 **0/0**；不扩为全章 GO。固定静态 preview 上四视口审计为 **20 phases／20 states、0 failures**，`focusCross` 总计 0；build、双跑 transcript、readability、deep／zh、英中三宽度 mobile 全过，主线程实读双语桌面／手机代表图。证据 `state/coord-1206-2301-voxt94/fixed-review.md`。
- 独立 reviewer 因 `Invalid or unauthorized API key` 未运行；协调主线程直接冷读 must-fix **0**，不写成独立 reviewer 结论。已审 d `cbfacfea` queue 行出队。逐表复算总账改为 **379 项、379 个唯一 ID：187 开放（P0 11／P1 113／P2 63）、3 STALE、189 关闭**；Voxt 表为 **41 项有效、53 项已关闭**，开放 **P0 7／P1 33／P2 1**。
- verdict 冻结后归并 `cbfacfea..91d85bbd` 共 **2 个提交、2 个作者 section**：`0771f3c4` 只算 **ML 11 新 Step 6「RS 把被拒 token 移出 loss」未审新内容**，`91d85bbd` 只算 **Voxt-90 失败步跟随 talk.srt 与任务记录未审修复材料**。作者 scoped GO、矩阵与机械门不转成协调 verdict，Voxt-90 保持开放，新增 finding **0**。范围 diff check 通过，第 1 本受保护路径零 diff。k2 的 `0771f3c4／031dd738` queued 行保留下轮，d 后续 head 不继承本 verdict。
- journal 再次被 runner 追加累计报告；用已核 **858-section** 基座与两份 committed section 重建为 **860 raw／860 unique sections**，SHA-256 `ad850be0c2e4084c91a41ccf36496516bbef242af06d140ea49296a283615809`，重复原件和 clean copy 均存本轮 state。k2 23:21 `rc=1` 是 reviewer 无 accepted notes 的 harness 结束，具体错误未保存；queued commits 保留、失败行核销，不转成教程 verdict，证据 `state/coord-1206-2301-voxt94/k2-rc1.md`。
- k1 保留 **7 条 dirty** 续 Omni-73→91～100；k2 干净工作树已由 runner 回收，下一次自动写线取最老合格 ML 项或下一 substantive 单元；d 教程提交已推，当前 **1 条生成 `transcript/README.md` dirty** 保留且 reviewer 活跃，下一项取 Voxt-91／92 中最老合格项。主 checkout **54 条 dirty** 与活跃 HMZ／回归资源保留。本轮 **4902** preview 已停止、固定临时 archive 已删除，无 PPID-1 headless Chrome；内存空闲 **64%**、内部盘可用 **256 GiB**。未跑真实 Voxt app／模型／GPU／benchmark／CI／全站回归／辅助技术、实际儿童冷读或主人验收。

## Voxt-83 定点 GO 与 journal 重复修复（2026-12-06 22:54）

- 固定 d `cb6a5cdd141b6a2e23d507c131263ab6458b0f96` 复审：**Voxt-83 关闭，Inside Voxt Ch.9 Steps 7／8 各定点 GO**。两步均为 R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **24/24**，内容洞／最终显示洞 **0/0**；不扩为全章 GO。固定导出审计 **4 checks、0 failures、8 个 phase-5 终相**；协调另跑英中桌面／中文手机 × direct／previous × 两步的 **12 组合、0 failures**，每组合都有早相与终相的数据变化，终相无 `hello Priya`。英中定向 mobile、transcript 逐字比对、readability、deep／zh 全过，主线程实读双语桌面／手机图。证据 `state/coord-1206-2242-review/fixed-review.md`。
- 独立 reviewer 因 `Invalid or unauthorized API key` 未运行；协调主线程直接冷读两步，must-fix 问题 **0**，不把这次冷读写成独立 reviewer 结论。修复只证明教程 SVG 中的导出记录跨视口一致，未运行真实 Voxt 导出、辅助技术或 CI。
- 已审 d queue 行出队；出队本身不作为 GO 依据。总账改为 **379 项、379 个唯一 ID：188 开放（P0 11／P1 113／P2 64）、3 STALE、188 关闭**。Voxt-94 与其余 finding 状态不变，最新固定分为本轮两步 GO。
- journal 在复审期间出现整段重复追加；以已核 `journal.before-cb6.md` 和 committed `cb6a5cdd` 作者 section 重建，恢复到上一轮已核 **857 raw／857 unique sections**、SHA-256 `8f86c74acb901ab7c631bfa71396ad80995924872d73cf56c281af33c14f3cc1`。没有丢弃新作者 section，也没有把 runner 元数据另算作者报告；重复输入保存在 `state/coord-1206-2242-review/journal.duplicated.before.md`。
- 冻结 verdict 后归并新提交 `cbfacfea`：只算 **Voxt-94 三类文字碰撞的未审修复材料**。作者 20 states／0 failures、`focusCross=[]`、失败文字不出框及机械门不转成协调 verdict，Voxt-94 保持开放，留 queued head 固定复审。范围 diff check 通过，第 1 本受保护路径零 diff。d 当前已推干净，下一项取最老尚无已推未审修复的开放 Voxt 项，不原样返工 Voxt-94／83。该作者 section 追加一次后 journal 为 **858 raw／858 unique sections**，SHA-256 `13db50b4cb19bc0718d2180676ac60d2f680c13f0037e89cc958b704e6a28a62`。
- 最终 `origin/tutorials=cbfacfea7aaab5177b3b9ccfc3c55a07370dd308`，三个 pending 均为空。k1／k2 各 **7 条 dirty**，近 5 分钟分别更新 Omni-73 审计与 ML 11 deep，虽 k1 wrapper 超 50 分钟仍持续活跃，未停线；d 已推干净且活跃。主 checkout **54 条 dirty** 与活跃 HMZ／回归资源保留。本轮 4901 preview 与固定临时 archive 已删除，无 PPID-1 main Chrome。

## Voxt-82／83、ML 9 作者材料归并与 d／quality 超龄处理（2026-12-06 22:31）

- 三个 pending／failed 队列均为空，无 queued head；本轮无新 verdict，新增／关闭 finding **0／0**。归并 `8962df92..cb6a5cdd` 共 **3 个提交、3 个作者 section**：`4bc721d1` 只算 **Voxt-82 桌面字号／200 字节常量与 Voxt-81 键集并集跟进未审材料**，`031dd738` 只算 **ML 9 Step 3 双语 deep 量化课程链接未审材料**，`cb6a5cdd` 只算 **Voxt-83 桌面／手机共用同一条导出记录的未审材料**。作者 scoped GO、机械门、负控、矩阵和 HTTP 200 不转成协调 verdict，相关 finding 保持开放。范围 diff check 通过，第 1 本受保护路径零 diff。
- **后续 reviewer finding 对照结论：不采纳其“只有共享常量和截图、没有定量断言”的前提，不新增 finding、不派重复返工。** `cb6a5cdd` 的报告与 `.bot/out/voxt83-export-consistency.mjs` 明确在英中 × 桌面／手机终相检查 Step 7 的 id／时间／app／text／heard，Step 8 逐字断言 Markdown 行并比较两视口一致；`report.json` 固定为 **4 checks、0 failures、8 个终相均为 phase 5**。`waitFinal` 未达终相会记 `final phase never reached`，改回 `hello Priya.` 的负控也会失败，因此导出内容与 no-skip 检查并非缺失。证据边界仅是教程 SVG 中呈现的导出内容，不是真实 Voxt 导出文件；Voxt-83 仍保持开放，等 queued head 的固定协调复审，不据此关闭或发 GO。
- 逐表复算总账保持 **379 项、379 个唯一 ID：189 开放（P0 11／P1 114／P2 64）、3 STALE、187 关闭**。最新固定分仍为 **Voxt Ch.11 Step 6 定点 NO-GO（12/12、23/24、0 内容洞、3 显示洞）**，整章算术 **142/144**；最大原版差距仍为 **CH-01／CH-41**。journal 追加三份各一次，现为 **857 raw／857 unique sections**，SHA-256 `8f86c74acb901ab7c631bfa71396ad80995924872d73cf56c281af33c14f3cc1`；备份与作者 section 存 `state/coord-1206-2220-merge/`。
- 超龄 d run `31421` 与 quality run `31333` 已 why→stop；d 于 **22:22:07** 自动接续，Voxt-83 已推干净，下一单元回 Voxt-94 三类文字碰撞。k1 当前 **4 条教程 dirty** 全保留且活跃，续 Omni-73→91～100；k2 已推干净，下一项先核开放 ML P0／P1 的已推修复，全部覆盖后接下一 substantive ML 单元，ML 35 保持 draft、ML-79／80 不重推。quality 锁与工作树已消失，未入队结果不采用。
- 停止旧 quality 无连接 **4321** server（PID `5172`），删除其遗留的空 `.astro` 非 Git 缓存目录；d 旧 **4371** preview 已停止，**22:32:49** 新单元的 4371 dev server 活跃保留，无 PPID-1 Chrome。**72 个**超三小时旧 Git 树均有 dirty 或未推提交，主 checkout **54 条**既有 dirty 保留且未 pull。内存空闲 **67%**、内部盘可用 **258 GiB**、hmz-work **107 GiB**；upstream-only/origin-only **0/1754**，最新 `(exit 13)` 仍按 CDP harness 分诊。主线程实读 `state/coord-1206-2220-merge/voxt83-zh-phone.png`，仅作作者材料检查，不发固定视觉 verdict。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术、实际儿童冷读或主人验收。

## Voxt-81／82、ML 16 课程出处与五提交归并（2026-12-06 22:02）

- 三个 pending／failed 队列均为空，无 queued head；本轮无新 verdict，新增／关闭 finding **0／0**。归并 `bc3955e6..8962df92` 共 **5 个提交、5 个作者 section**：`80291d0c／93ae9657` 只算 **Voxt-81 第六个默认键及公开常量派生未审材料**，`c5101869／8962df92` 只算 **ML 16 双语 deep 服务验证与 benchmark 课程出处未审材料**，`58a8ff4b` 只算 **Voxt-82 异常文本日志帧未审材料**。作者 scoped GO、机械门、矩阵和 HTTP 200 不转成协调 verdict，Voxt-81／82 保持开放。
- 逐表复算总账保持 **379 项、379 个唯一 ID：189 开放（P0 11／P1 114／P2 64）、3 STALE、187 关闭**。最新固定分仍为 **Voxt Ch.11 Step 6 定点 NO-GO（12/12、23/24、0 内容洞、3 显示洞）**，整章算术 **142/144**；最大原版差距仍为 **CH-01／CH-41**。
- journal 从已验证的 **849-section** 备份恢复，五份累计 `.bot/out/report.md` 各只抽取新作者 section 追加一次，现为 **854 raw／854 unique sections**，SHA-256 `69f1aa1375d3a48142c179f2b743f58eb51a8ffb2d3467a16f104e2c882fd331`。范围 diff check 通过，第 1 本受保护路径零 diff；证据与代表图存 `state/coord-1206-2155-merge/`。
- k1 当前 **6 条 dirty** 全保留，续 Omni-73→91～100；k2 已推干净，ML 35 保持 draft、ML-79／80 不重推，取最老合格项；d 当前 **21 条生成证据／README dirty** 全保留，收尾后续 Voxt-83 再回 **Voxt-94 三类文字碰撞**。三线与 quality 均有近期活动，未按锁龄停线或清锁；主 checkout **54 条**既有 dirty 保留。
- 无连接旧 k1 **4786** server 已停止；有连接的 **4787**、活跃 quality **4322** 与活跃 HMZ Chrome 保留，无 PPID-1 Chrome。内存空闲约 **62%**、内部盘可用 **257 GiB**、hmz-work **86 GiB**；upstream-only/origin-only **0/1751**，最新 `(exit 13)` 仍按 CDP harness 分诊。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术、实际儿童冷读或主人验收。

## Voxt-94 定点 NO-GO 与两提交归并（2026-12-06 21:39）

- 固定 d `0e6ec84d`（含 `e218eff5`）复审：**Voxt-94 保持开放，Inside Voxt Ch.11 Step 6 定点 NO-GO**。R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **23/24**，内容洞 **0**、最终显示洞 **3**；整章只保留既定算术 **142/144 NO-GO**，不扩为全章结论。框间和桌面 phase 4 行分隔线间距已修，20 状态审计 0 failures；但 12 个稳定状态的独立文字探针与双语实图确认桌面焦点框穿字、英文手机失败文字右出虚线框 **5.814207077026367 SVG units**、手机焦点框底边贴穿下方文字。独立冷读为内容 GO、视觉 NO-GO；证据 `state/coord-1206-2105-voxt94/fixed-review.md`。两个已审 head 已出队。
- 最终归并至 `origin/tutorials=bc3955e6`：`0e6ec84d..bc3955e6` 共 **2 个提交、2 个作者 section**。`2b6e07e6` 只算 **ML 14 双语 deep 与 MDX 课程链接对齐未审材料**，`bc3955e6` 只算 **ML 1 双语 deep Benchmark 课程链接未审材料**；作者 scoped GO、机械门和 HTTP 200 不转成协调 verdict。范围 diff check 通过，第 1 本受保护路径零 diff。journal 先从已验证的 **847-section** 前缀恢复意外重复，再追加两份各一次，现为 **849 raw／849 unique sections**，SHA-256 `f0df270615e2da7dba5d43e86bb539661785df7676c181a283680ccfa868848f`；重复原件与新增 section 存 `state/coord-1206-2105-voxt94/`。
- 新增 finding **0**、关闭 **0**；逐表复算总账保持 **379 项、379 个唯一 ID：189 开放（P0 11／P1 114／P2 64）、3 STALE、187 关闭**。最新固定分为 **Voxt Ch.11 Step 6 定点 NO-GO（12/12、23/24、0 内容洞、3 显示洞）**，最大原版差距仍为 **CH-01／CH-41**。k1 保留当前 **7 条 dirty**，续 Omni-73 后接 Omni-91～100；k2 已推干净，保持 ML 35 draft、ML-79／80 不重推，取最老合格开放项或既定课程链接；d 的本地 `93ae9657` 只算未归并 Voxt-81 材料，收尾后先修 Voxt-94 三类文字碰撞，再回 Voxt-80→83。三线现场保留，未停线或清写线锁。
- 主 checkout **54 条**既有 dirty 保留且未 pull；内存空闲 **66%**、内部盘可用 **257 GiB**、hmz-work **106 GiB**。协调 server **4898／4899** 已停止，无 PPID-1 Chrome；upstream-only/origin-only **0/1746**，最新 `(exit 13)` 仍按 CDP harness 分诊。本轮未跑真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术、实际儿童冷读或主人验收。

## Voxt-93 定点 GO 与三提交归并（2026-12-06 20:36）

- 固定 d `42e8acdc6219938020657f4bbd3b4917204430a0`（含 `05ab1fe6`）复审：**Voxt-93 关闭，Inside Voxt Ch.24 Step 4 定点 GO**，R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **24/24**，内容洞／最终显示洞 **0/0**。pinned `quiet.go:8-20,26-79`、`types.go:90-94` 与 `meeting_detect_end.go:49-62` 证明判断的是未检测到 speech，不是绝对无声；固定 build、双跑 transcript、readability、deep／zh、英中 mobile 与六组合稳定相位探针全过，主线程实读双语桌面／手机图，独立冷读 0 洞。证据 `state/coord-1206-2024-voxt93/fixed-review.md`；不扩为全章 GO，两个已审 head 已出队。
- 最终归并至 `origin/tutorials=e218eff5`：`10430be5..e218eff5` 共 **3 个提交、3 个作者 section**。`c6b5d138` 只算 **ML 5 英中 P4.1 Cookbook 课程链接未审材料**，`4174ed43` 只算 **ML 16 英中 P0.2／P4.1 课程链接未审材料**，`e218eff5` 只算 **Voxt-94 焦点框几何未审修复材料**；作者 scoped GO、机械门、HTTP 200、负控和几何矩阵不转成协调 verdict，Voxt-94 保持开放。journal 从已验证的 **842-section** 前缀追加三份各一次，现为 **845 raw／845 unique sections**，SHA-256 `a77c61b568ee185a5ab192ce569b5a23e4a4981dcb6011f197e7cb029a9d4535`；范围 diff check 通过，第 1 本受保护路径零 diff。
- 新增 finding **0**、关闭 **1**；逐表复算总账为 **379 项、379 个唯一 ID：189 开放（P0 11／P1 114／P2 64）、3 STALE、187 关闭**。最新固定分为 **Voxt Ch.24 Step 4 定点 GO（12/12、24/24、0 洞）**，最大原版差距仍为 **CH-01／CH-41**。k1 续 Omni-73 当前 **4 条 dirty** 后接 Omni-91～100；k2 保持 ML 35 draft、ML-79／80 不重推，取最老合格开放项或既定课程链接；d 接 **Voxt-80→83**，避开已推 Voxt-94。三线活动明确，未停线或清写线锁。
- 主 checkout **54 条**既有 dirty 保留且未 pull；内存空闲 **73%**、内部盘可用 **254 GiB**、hmz-work **85 GiB**。协调 preview **4897** 已停止，无 PPID-1 Chrome；upstream-only/origin-only **0/1742**，最新 `(exit 13)` 仍按 CDP harness 分诊。本轮未跑真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术、实际儿童冷读或主人验收。

## Voxt-89 定点 GO、ML 5 链接定点 GO 与六提交归并（2026-12-06 20:22）

- 固定 d `8b6f6472` 复审：**Voxt-89 关闭，Inside Voxt Ch.10 Step 11 定点 GO**，R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **24/24**，内容洞和最终显示洞均为 **0**。pinned `transcribe_socket.go:64-80` 只解析一个当前 provider；固定 build、双跑 transcript、readability、deep／zh、英中 mobile 与六组合机制审计全过，主线程实读双语桌面／手机图，独立冷读 0 洞。证据 `state/coord-1206-1942-voxt89/fixed-review.md`；不扩为全章 GO。
- 固定 k2 `e91c9607` 复审：**ML 5 英中 Part 0.2 课程链接定点 GO，must-fix 0**，两个新 URL 均 HTTP 200，build、双跑 transcript、readability、deep／zh、英中全章 mobile 全过，双语链接实图可见且无横溢。只验收链接，不打整章分、不扩为十步 GO；证据 `state/coord-1206-1957-ml05/fixed-review.md`。两个已审 head 已出队，新增 finding **0**、关闭 **1**。
- 最终归并至 `origin/tutorials=10430be5`：`912fa5ce..10430be5` 共 **6 个提交、6 个作者 section**。除两份固定材料外，`05ab1fe6／42e8acdc` 只算 **Voxt-93 及跟进未审材料**，`f0427881` 只算 **ML 4 英中 GPU 课程链接未审材料**，`10430be5` 只算 **Omni-73 Chapter 2 Step 6 `gather_output=false` 未审修复材料**；作者检查和 scoped GO 不转成协调 verdict。journal 从已验证的 **839-section** 前缀追加三份后续 section，现为 **842 raw／842 unique sections**，SHA-256 `fde550980cc940395a57851ce3fc78f64fa593c52e77483ca2ca8d74022f6bb9`。
- 逐表复算总账为 **379 项、379 个唯一 ID：190 开放（P0 11／P1 115／P2 64）、3 STALE、186 关闭**。最新固定内容分为 **Voxt Ch.10 Step 11 定点 GO（12/12、24/24、0 洞）**，最大差距仍为 **CH-01／CH-41**。quality-pending 为空，活跃 quality 的未入队结果不采用；20:13 误手动探测 quality 产生 `rc=120` 启动失败，无报告、无工作树残留，失败行已核销，不转成教程 verdict。
- k1 续 **Omni-73 尚无未审修复的最老来源缺口→Omni-91～100**；k2 保留当前 **2 条 ML 5 dirty**，收尾后取最老无未审修复的开放项或既定课程链接，ML 35 保持 draft、ML-79／80 不重推；d 接 **Voxt-94→80→83**，避开已关闭 Voxt-89 和已推 Voxt-93。三线锁龄虽长但进程、提交或检查活动明确，未停线；主 checkout **54 条**既有 dirty 保留。资源：内存空闲 **66%**、内部盘可用 **253 GiB**、hmz-work **86 GiB**，协调 preview **4895／4896** 已停止，无 PPID-1 Chrome；upstream-only/origin-only **0/1739**，最新 `(exit 13)` 仍按 CDP harness 分诊。本轮未跑真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术、实际儿童冷读或主人验收。

## Voxt-88 第三轮跟进归并与三线续作（2026-12-06 19:17）

- 三个 pending／failed 队列均为空，无 queued head；本轮无新 verdict，新增／关闭 finding 均为 **0**。归并 `cc806e502892a8487fc008bc63f020b6510ebaf6` 的 **1 个提交、1 个作者 section**，只算 **Voxt-88 第三轮跟进未审材料**：Step 4 的 cue 2 右边界随讲话后安静累计在 7.85 s 合上，Step 5 仅在末相显示完整右端。作者机械门、矩阵与 scoped GO 不转成协调 verdict，Voxt-88 保持开放。
- 逐表复算总账保持 **379 项、379 个唯一 ID：191 开放（P0 11／P1 116／P2 64）、3 STALE、185 关闭**。journal 为 **835 raw／835 unique sections**，SHA-256 `8b6d01085b8f6691b379e2ee234ae4a13a2d4f047a93856d5b27d6c8bd4307fe`；范围 diff check 通过，第 1 本受保护路径零 diff。最新固定分仍为 **Voxt Ch.11 Step 6 定点 NO-GO（12/12、23/24）**。
- k1 当前 **7 条 dirty**，续 Omni-73 当前来源缺口后接 **Omni-91～100**；d 当前干净且 reviewer 活跃，续 **Voxt-89→93→94→80→83**；k2 当前干净且写线活跃，保持 ML 35 draft、ML-79／80 不重推，取最老无未审修复的开放项或既定课程链接。quality 工作树虽 ahead 3，但未入队，不采用其结果。
- 主线程实读 `state/coord-1206-1911-merge/voxt88-en-desktop-s5-p2.png`，只作作者材料检查，不发固定视觉 verdict。upstream 无新增；对照当前 origin，CH-01 中文 `motion` 仍统一置零，CH-41 仍只写 `room ✓ · 2 pages taken now`，最大差距保持 **CH-01／CH-41**。最新已处理整本书审查 `voxt-1206-1321` 报告有 **2 个 P0**，因原始读者与图像证据不可复核未继承。

## 三提交作者材料归并与三线续作（2026-12-06 19:00）

- 三个 pending／failed 队列均为空，无 queued head；本轮无新 verdict，新增／关闭 finding 均为 **0**。归并终点 `origin/tutorials=030f3ed2b53173a1b433d1d50c53649d7b2665bd`，`23149114..030f3ed2` 共 **3 个提交、3 个作者 section**：`e665d4d1` 为 **Omni-110 Step 1 颜色跟进未审材料**，`bbd61a17` 为 **Voxt-88 第二轮跟进未审材料**，`030f3ed2` 为 **ML 16 英中 P4.3 课程链接未审材料**。作者 scoped GO、机械门、自评分与链接检查不转成协调 verdict，相关 finding 均保持开放。
- 逐表复算总账保持 **379 项、379 个唯一 ID：191 开放（P0 11／P1 116／P2 64）、3 STALE、185 关闭**；最新固定分仍为 **Voxt Ch.11 Step 6 定点 NO-GO（12/12、23/24）**，最大差距仍为 **CH-01／CH-41**。journal 为 **834 raw／834 unique sections**，SHA-256 `cacc5d7c19b597268a7345e5db3befef18dbd81b483d17bfa05547e4f5eb0070`；范围 diff check 通过，第 1 本受保护路径零 diff。
- k1 当前 **2 条 dirty** 属 Omni-73 下一来源缺口，续后接 **Omni-91～100**；d 当前 **2 条 dirty** 属 Voxt-89，续后接 **Voxt-93→94→80→83**；k2 工作树干净，保持 ML 35 draft、ML-79／80 不重推，取最老无未审修复的开放项或既定课程链接。三线与 quality 活跃，未停线、未清写线锁，现场全保留。
- 主线程实读 `state/coord-1206-1855-merge/omni110-zh-desktop-p1.png` 与 `voxt88-en-desktop-s5-p2.png`，仅作材料检查。停止旧 quality 无连接 **4322** preview；69 个超三小时旧树均有 dirty 或未推提交故保留，无 PPID-1 Chrome。主 checkout **54 条**既有 dirty 保留且未 pull，upstream 无新增，最新 `(exit 13)` 仍按 CDP harness 分诊。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术、实际儿童冷读或主人验收。

## k1 超龄接续与空队列复核（2026-12-06 18:36）

- 三个 pending／failed 队列均为空，最终 `origin/tutorials=23149114dd94a96b3421a83ed3f7a3b96533cee2`，相对上一轮无新提交、新作者 section 或 queued head。本轮无新 verdict，新增／关闭 finding 均为 **0**。逐表复算总账保持 **379 项、379 个唯一 ID：191 开放（P0 11／P1 116／P2 64）、3 STALE、185 关闭**；最新固定分仍为 **Voxt Ch.11 Step 6 定点 NO-GO（12/12、23/24）**，最大差距仍为 **CH-01／CH-41**。journal 保持 **831 raw／831 unique sections**，SHA-256 `5d9cd0c0d62422c791109eed139ad878d88c797c5694633b48951bde06b5e4a9` 不变。
- 超龄 k1 `31289` 已于 18:32:25 停止，`31351` 同时在 `ls-k1-1206-183225` 自动接续且活跃；旧树 **3 条 dirty**、新树 **2 条 dirty** 全保留，不提交、不搬写。k1 收尾 Omni-110 当前单元后回 **Omni-73 最老无未审修复缺口→Omni-91～100**。k2 `31292` 于 18:27:12 超时停止并进入自动重试调度，不手工重启；接续后保持 ML 35 draft、ML-79／80 不重推，取最老合格开放项。d `31291` 仍活跃且工作树干净，续 **Voxt-89→93→94→80→83**。
- 资源：内存空闲 **69%**、内部盘可用 **258 GiB**、hmz-work **82 GiB**。停止无连接旧 server **4769／4771／4768／4321**，d 的活跃 **4892** 保留；无 PPID-1 Chrome，当前审查 Chrome 有父进程故保留。主 checkout **54 条**既有 dirty 保留；upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1728**。18:00 Omni 与 18:25 ML Systems quality 均 `rc=1` 且未入队，不采用其结果；最新 `(exit 13)` 仍按 CDP harness 分诊。
- 代表图 `state/coord-1206-1811-merge/omni110-zh-desktop-p8.png` 已实读，仅作既有作者材料检查，不发固定视觉 verdict。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术、实际儿童冷读或主人验收。

## 十提交作者材料归并与三线续作（2026-12-06 18:23）

- 三个 pending／failed 队列均为空，无 queued head 可固定复审；本轮无新 verdict，新增／关闭 finding 均为 **0**。归并 `6b8d275f..23149114` 的 **10 个提交、10 个作者 section**：Voxt-87 两轮、Omni-110 与 Voxt-88 各含跟进，ML 35 Step 1 只算未审新内容，`23149114` 只算 ML 35 draft 停车与 ML-79／80 定点核验材料，ML 34／14 课程链接只算未审材料；作者 reviewer、机械门、自评分、冷读和矩阵不转成协调 verdict，相关 finding 保持开放。逐行复算总账保持 **379 项、379 个唯一 ID：191 开放（P0 11／P1 116／P2 64）、3 STALE、185 关闭**；最新固定分仍为 **Voxt Ch.11 Step 6 定点 NO-GO（12/12、23/24）**，最大差距仍为 **CH-01／CH-41**。
- k1 的 **2 条 dirty** 收尾 Omni-110 颜色变量跟进后回 **Omni-73→91～100**；k2 当前干净，ML 35 保持 draft、ML-79／80 不重推，下一单元取最老尚无已推未审修复的开放项，无合格缺口就只整理待审证据；d 当前干净，接 **Voxt-89→93→94→80→83**。三线进程和近期输出均在，未按锁龄停线或清锁，所有活跃现场保留。
- journal 追加十个 section 各一次，现为 **831 raw／831 unique sections**，SHA-256 `5d9cd0c0d62422c791109eed139ad878d88c797c5694633b48951bde06b5e4a9`；备份与新增 section 存 `state/coord-1206-1811-merge/`。范围 `git diff --check` 通过，第 1 本受保护路径零 diff；代表图 `state/coord-1206-1811-merge/omni110-zh-desktop-p8.png` 已实读，仅作材料检查。资源：memorystatus **57**、内部盘可用 **256 GiB**、hmz-work **82 GiB**；67 个超三小时旧树均有 dirty 或未推提交，删除 **0**。无 PPID-1 Chrome，活跃 server 全保留；主 checkout **54 条**既有 dirty 保留。upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1728**；最新 `(exit 13)` 按 CDP harness 分诊。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术、实际儿童冷读或主人验收。

## Omni-109 作者材料归并与三线续作（2026-12-06 16:55）

- 三个 pending／failed 队列均为空，无 queued head 可固定复审；本轮无新 verdict，新增／关闭 finding 均为 **0**。归并 `0ce0076e..6b8d275f` 的 **1 个提交、1 个作者 section**，只算 **Omni-109 未审修复材料**；作者 reviewer、机械门、自评分、冷读和矩阵不转成协调 verdict，Omni-109 保持开放。逐行复算总账保持 **379 项、379 个唯一 ID：191 开放（P0 11／P1 116／P2 64）、3 STALE、185 关闭**；最新固定分仍为 **Voxt Ch.11 Step 6 定点 NO-GO（12/12、23/24）**，最大差距仍为 **CH-01／CH-41**。
- k1 已推 `6b8d275f` 且当前干净，接 **Omni-110**；k2 当前 **2 条 dirty** 属于 ML-103 reviewer 返工，收尾后核 **ML-79→80**，不得原样重推或停等派活；d 当前 **5 条 dirty** 属于 Voxt-87 reviewer 返工，收尾后接 **Voxt-88→93→94→80→83**。三线进程和近期文件活动均在，未按锁龄停线或清锁，所有活跃现场保留。
- journal 追加一个 Omni-109 section，现为 **821 raw／821 unique sections**，SHA-256 `aba093a1fd6b5b928d8e88bf1a52a39104e83c8d44530060dfff9e320e50d8fd`；备份与新增 section 存 `state/coord-1206-1651-merge/`。资源：memorystatus **77**、内部盘可用 **256 GiB**、hmz-work **80 GiB**；64 个超三小时旧树均有 dirty 或未推提交，删除 **0**。无 PPID-1 Chrome，活跃 server 全保留；主 checkout **54 条**既有 dirty 保留。upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1718**；最新 `(exit 13)` 按 CDP harness 分诊。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术、实际儿童冷读或主人验收。

## Voxt-86 内容定点 GO、Voxt-94 新增与六提交归并（2026-12-06 16:35）

- 固定 d `b8857d3e`（含 `a11e531f／d8cb6887`）复审：**Voxt-86 的删除完成条件与三列字段缺口关闭；Step 6 完整定点 NO-GO，新增 P2 Voxt-94**。本步 R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **23/24**，内容洞 **0**、最终显示洞 **1**；整章只同步算术为 **142/144 NO-GO**，不扩其他步或后续提交。独立 general reviewer 内容 GO、视觉 NO-GO；协调实读确认英中桌面 phase 0 与中文 390 px phase 2 的焦点框／删除失败框边界碰撞，桌面 phase 4 有间隔，不列为碰撞。证据 `state/coord-1206-1621-voxt86/fixed-review.md`。
- 归并 `3569bac1..0ce0076e` 的 **6 个提交、6 个作者 section**：`a11e531f／b8857d3e` 是本次固定材料；`a9452a13` 只算 **Omni-107**、`91abb82b` 只算 **Omni-108**、`f9e97917` 只算 **ML-103**、`0ce0076e` 只算 **Voxt-87 未审修复材料**，四项保持开放，作者 reviewer、机械门、自评分、冷读和矩阵不转成协调 verdict。d 待审行已出队，16:11:28 的 reviewer schema 失败行已核销；quality-pending 保持为空。
- 新增 **Voxt-94**、关闭 **Voxt-86**；逐行复算总账为 **379 项、379 个唯一 ID：191 开放（P0 11／P1 116／P2 64）、3 STALE、185 关闭**。最新固定分改为 **Voxt Ch.11 Step 6 定点 NO-GO**，Omni Ch.7 Step 5 仍只保留前一轮定点 GO；最大差距仍为 **CH-01／CH-41**。
- journal 从已验证的 **814-section** 字符前缀重建，六个新 section 各追加一次，剔除整份重复、16:11:28 失败回执和重复的修订版 15:30 Voxt-86 section；现为 **820 raw／820 unique sections**，前缀 SHA-256 保持 `62050dbb872e457d735f0dc80dab443444a7dbd62c837cfea139b5d30718582b`，全文件 SHA-256 `6c6576c711645a4bf7571b0891d3061e176123152ab99b0c0444c7f7116c38d8`。重复原文件与新增 section 存 `state/coord-1206-1621-voxt86/`。
- k1／k2 锁龄虽长但进程和文件活跃，未停线；当前 dirty **7／0／0** 全保留。k1 续 **Omni-109→110**，k2 回 **ML-79→80**，d 接 **Voxt-88→93→94→80→83**。协调 preview `4886` 已停止，活跃 HMZ Chrome 的父进程不是 1，未擅清；主 checkout **54 条**既有 dirty 保留。upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1717**；最新 `(exit 13)` 仍按 CDP harness 分诊。本轮未跑真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术、实际儿童冷读或主人验收。

## Omni-106 定点 GO 与 Voxt-86／ML-127 作者材料归并（2026-12-06 15:50）

- 固定 k1 `24eadc3d` 复审 **Omni-106 关闭**：Omni Ch.7 Step 5 **12/12、24/24、0 内容洞、0 最终显示洞，定点 GO**，不扩为全章 GO。协调核对 pinned MPS 来源，build 100 页、7 步 transcript 双跑同 SHA、readability／deep／zh／英中 mobile 全过；修正探针后 **6 个入口组合、3 个 drawer 组合**均通过，代表图已实读。独立 reviewer 因 API key 未运行，不声称多人共识；证据 `state/coord-1206-1531-omni106/fixed-review.md`。
- 归并 `24eadc3d..3569bac1` 的 **2 个提交、2 个作者 section**：`d8cb6887` 只算 **Voxt-86**、`3569bac1` 只算 **ML-127 未审修复材料**，两项保持开放，不继承本次 verdict。新增 finding **0**、关闭 **1**；逐行复算总账为 **378 项、378 个唯一 ID：191 开放（P0 11／P1 117／P2 63）、3 STALE、184 关闭**。最新固定分改为 **Omni Ch.7 Step 5 定点 GO**，最大差距仍为 **CH-01／CH-41**。
- k1 的 15:28 `rc=1` 已按 reviewer schema 失败核销，15:33:59 自动重试活跃；k1 续 **Omni-107→110**，k2 回 **ML-79→80**，d 收尾当前单元后接 **Voxt-87→93→80→83**。三线锁与当前 dirty **7／0／6** 全保留；超龄 quality `31294` 已停止，工作树保留，未入队报告不采用。
- journal 先恢复到上一轮已验证的 **812 sections**，剔除 15:28 失败回执造成的整份重复追加，再只追加两个新 section，现为 **814 raw／814 unique sections**，SHA-256 `62050dbb872e457d735f0dc80dab443444a7dbd62c837cfea139b5d30718582b`；意外文件留存于 `state/coord-1206-1531-omni106/journal.accidental-152857.md`。upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1711**；最新 `(exit 13)` 按 CDP harness 分诊。本轮未跑真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术、实际儿童冷读或主人验收。

## Omni-106／ML-125／126 与 Voxt-85 跟进作者材料归并（2026-12-06 15:25）

- 三个 pending／failed 队列均为空，无 queued head 可固定复审；本轮无新 verdict，新增／关闭 finding 均为 **0**。归并终点 `origin/tutorials=24eadc3d`，`3a0d5c75..24eadc3d` 共 **4 个提交、4 个作者 section**：`260742c2` 只算 **ML-125**、`372ef5d7` 只算 **Voxt-85 跟进**、`31d61c26` 只算 **ML-126**、`24eadc3d` 只算 **Omni-106 未审修复材料**。作者 reviewer、机械门、自评分、冷读和矩阵均不转成协调 verdict，相关 finding 保持开放。
- 逐行复算总账保持 **378 项、378 个唯一 ID：192 开放（P0 11／P1 118／P2 63）、3 STALE、183 关闭**；最新固定分仍为 **Voxt Ch.11 Steps 5／6 定点 GO**，最大差距仍为 **CH-01／CH-41**。k1 接 **Omni-107→110**，k2 接 **ML-127**，d 收尾当前单元后接 **Voxt-86→93→80→83**。
- 超龄 d `31283`／k2 `31286` 已 why→stop，新 `31291`／`31292` 于 15:22 自动接续且活跃；k1 `31289` 活跃并已推 Omni-106。三线现场与 quality `31294` 全保留，未采用未入队质量结果。journal 增至 **812 raw／812 unique sections**，SHA-256 `b77c68768c8e19f0b79efb18178ae68a9a53dd9be67aad22500cfe1065ec9ddd`。
- 停止旧 d 的无连接 **4321** server 与旧 k2 的无连接 **4772** server；主 checkout **54 条**既有 dirty 与活跃资源全保留；无确认的孤儿 Chrome，k1 当前 reviewer 的 HMZ Chrome 保留。upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1709**；最新 `(exit 13)` 仍按 CDP harness 分诊，不新增布局 finding。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术、实际儿童冷读或主人验收。记录见 `state/coord-1206-1521-merge/`。

## k1 超龄停止与自动接续（2026-12-06 14:43）

- 三个 pending／failed 队列均为空，最终 `origin/tutorials=3a0d5c75`，相对上一轮无新提交、新作者 section 或 queued head。本轮无新 verdict，新增／关闭 finding 均为 **0**；逐行复算总账保持 **378 项、378 个唯一 ID：192 开放（P0 11／P1 118／P2 63）、3 STALE、183 关闭**。最新固定分仍为 **Voxt Ch.11 Steps 5／6 定点 GO**，最大差距仍为 **CH-01／CH-41**。
- 超龄 k1 `31287` 已 why→stop 并删除旧锁，旧树 `ls-k1-1206-135000` 的 **3 条 dirty** 全保留，未提交、未归并。新 run `31289` 已于 14:41:31 自动接续且活跃；k1 接 **Omni-106→110**，k2 收尾当前单元后接 **ML-125→127**，d 接 **Voxt-86→93→80→83**。
- journal 保持 **808 raw／808 unique sections**，SHA-256 `f1426ffcba9542e55469f8dbe06c61151d44bb0a45d565fb51765a0a293ca359`。停止旧 k1 的无连接 4765 server；主 checkout **54 条**既有 dirty、活跃写线、质量审查和 regression 资源全保留，无 PPID-1 Chrome。记录见 `state/coord-1206-1441-k1/unblock.md`。
- upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1705**；最新 `(exit 13)` 仍按 CDP harness 分诊，不新增布局 finding。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术、实际儿童冷读或主人验收。

## Omni-105／Voxt-85 作者材料归并与 d／k2 超龄接续（2026-12-06 14:37）

- 三个 pending／failed 队列均为空，无 queued head 可固定复审；本轮无新 verdict、新增／关闭 finding 均为 **0**。最终 `origin/tutorials=3a0d5c75`，归并 `d2ad3c08..3a0d5c75` 的 **2 个提交、2 个作者 section**：k1 `acb9828c` 只算 **Omni-105 未审修复材料**，d `3a0d5c75` 只算 **Voxt-85 未审修复材料**。作者 reviewer、机械门、自评分、冷读和矩阵不转成协调 verdict，两项保持开放，不重复返工。
- 教程文件 `git diff --check` 通过，第 1 本受保护路径零 diff；全范围另只报 `.bot/out/report.md:9411` 末尾空行，不转成教程 verdict 或 finding。journal 追加两份新 section 各一次，现为 **808 raw／808 unique sections**，SHA-256 `f1426ffcba9542e55469f8dbe06c61151d44bb0a45d565fb51765a0a293ca359`；作者原文与材料检查在 `state/coord-1206-1432-merge/`。
- 逐行复算总账保持 **378 项、378 个唯一 ID：192 开放（P0 11／P1 118／P2 63）、3 STALE、183 关闭**；最新固定分仍为 **Voxt Ch.11 Steps 5／6 定点 GO**，最大差距仍为 **CH-01／CH-41**。k1 接 **Omni-106→110**，k2 收尾当前 **ML-125→127**，d 接 **Voxt-86→93→80→83**。
- 超龄 d `31269`、k2 `31261` 已 why→stop 并删除旧锁，旧 d 树 **5 条 dirty** 全保留；新 d／k2 自动接续且活跃，k1 继续活跃，三线当前新增 dirty 全保留。停止旧 d 树无连接的 4321 server；主 checkout **54 条**既有 dirty 与 regression 资源全保留，复核无 PPID-1 Chrome。
- upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1705**；最新 `(exit 13)` 仍按 CDP harness 分诊，不新增布局 finding。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术、实际儿童冷读或主人验收。

## 四提交作者材料归并与三线续作（2026-12-06 14:25）

- 三个 pending／failed 队列均为空，无 queued head 可固定复审；本轮无新 verdict、新增／关闭 finding 均为 **0**。最终 `origin/tutorials=d2ad3c08`，归并 `c6f2fc6e..d2ad3c08` 的 **4 个提交、4 个作者 section**：d `243771a0／d2ad3c08` 只算 **Voxt-84 第四、五轮未审修复材料**，k2 `327398b2／c3444198` 只算 **ML-123／124 未审修复材料**。作者 reviewer、机械门、自评分、冷读和矩阵不转成协调 verdict，三项保持开放，不重复返工；第五次报告所述 4b 读者洞也只作作者材料，不新增 verdict 或 finding。
- 范围 `git diff --check` 通过，第 1 本受保护路径零 diff。journal 追加四份新 section 各一次，现为 **806 raw／806 unique sections**，SHA-256 `d22fa94fb27a7a9294f88e48af6ebde9f77b58d9a6c720cba77f6d7bb8f41a3b`；备份与新增 section 在 `state/coord-1206-1421-merge/`。主线程实读 ML-123 手机图和 Voxt 代表图，仅作材料检查，不发固定视觉 verdict。
- 逐行复算总账保持 **378 项、378 个唯一 ID：192 开放（P0 11／P1 118／P2 63）、3 STALE、183 关闭**；最新固定分仍为 **Voxt Ch.11 Steps 5／6 定点 GO**，最大差距仍为 **CH-01／CH-41**。k1 续当前 **Omni-105**，随后 **Omni-106→110**；k2 接 **ML-125→127**；d 接 **Voxt-85→93→80→83**。三线活跃，当前 dirty **6／0／0** 全保留，未停线或清写线锁。
- upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1703**；最新 `(exit 13)` 仍按 CDP harness 分诊，不新增布局 finding。主 checkout **54 条**既有 dirty 与 regression 资源全保留，复核无 PPID-1 Chrome。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术、实际儿童冷读或主人验收。

## 七提交作者材料归并与三线续作（2026-12-06 14:05）

- 三个 pending／failed 队列均为空，无 queued head 可固定复审；本轮无新 verdict、新增／关闭 finding 均为 **0**。最终 `origin/tutorials=c6f2fc6e`，归并 `bb4d6647..c6f2fc6e` 的 **7 个提交、7 个作者 section**：k1 `66c2f463` 只算 **Omni-104 补充材料**，k2 `0023ea88／465717c4` 只算 **ML-121／122**，d `91a28a8c／9d85865c／889dc307／c6f2fc6e` 只算 **Voxt-84 四轮未审修复材料**。作者 reviewer、机械门、自评分与代表图不转成协调 verdict，不关闭 finding、不重复返工。
- 范围 `git diff --check` 通过，第 1 本受保护路径零 diff。journal 追加七份新 section 各一次，现为 **802 raw／802 unique sections**，SHA-256 `c62a30772811c2c1114da0694b94f6ccd1b72d418097dae50d713f6a5ab54e7f`；备份与新增 section 在 `state/coord-1206-1401-merge/`。主线程实读 Voxt-84 中文桌面代表图，仅作材料检查，不发固定视觉 verdict。
- 总账保持 **378 项：192 开放（P0 11／P1 118／P2 63）、3 STALE、183 关闭**；最新固定分仍为 **Voxt Ch.11 Steps 5／6 定点 GO**，最大差距仍为 **CH-01／CH-41**。k1 续 **Omni-105→110**，k2 续 **ML-123→127**，d 续 **Voxt-85→93→80→83**；三线活跃，当前 dirty **6／0／0** 全保留，未停线或清写线锁。
- 停止两个确认属于旧树且无连接的 Astro server（10138／25855）；**58 个**超三小时旧树均有 dirty 或未推提交，全保留。upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1699**；最新 `(exit 13)` 仍按 CDP harness 分诊，不新增布局 finding。主 checkout **54 条**既有 dirty 与 regression 资源全保留，复核无 PPID-1 Chrome。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术、实际儿童冷读或主人验收。

## Voxt 质量入库、五提交归并与旧 d 收尾（2026-12-06 13:28）

- 处理 `voxt-1206-1321`（pinned `22258e80`），按上限新入库 **Voxt-84～93，共 10 个 P1**；另把 4 条报告项并入 **Voxt-75／77／79**。质量工作树已回收，原始 Kimi／DeepSeek 输出、PNG 与 DOM JSON 不可复核，因此不继承两位读者 **6/10**、多人共识或两个报告 P0；两项只按 pinned 源码证据并入既有 P1。其余 **21 条未入库、未关闭**，报告已出队；取证见 `state/coord-1206-1321-merge/quality-intake.md`。
- EVAL 备份后新增四门：相位标题与版本状态同相、分支路线各自到终点、搜索候选过程、舞台公式逐相求值。总账改为 **378 项、378 个唯一 ID：192 开放（P0 11／P1 118／P2 63）、3 STALE、183 关闭**。本轮无固定复审、无新 verdict、关闭 0；最新固定分仍为 **Voxt Ch.11 Steps 5／6 定点 GO**，最大差距仍为 **CH-01／CH-41**。
- 最终 `origin/tutorials=bb4d6647`，归并 `22258e80..bb4d6647` 的 **5 个提交、5 个作者 section**：`885cf80a／ce32aea8` 只算 **Voxt-79／80**，`9e5e1a16／bb4d6647` 只算 **ML-120**，`123fedd0` 只算 **Omni-104** 的未审材料。作者 reviewer、机械门和自评分不转成协调 verdict，不关闭 finding、不重复返工。journal 为 **795 raw／795 unique sections**，SHA-256 `64e8e3e0bc62772e8c3c67f59803b2773e42de1cc07d90b991d90a1527f4aca5`。
- 超龄 d `31274` 已停止并条件删除旧锁；其残留进程组 `4284` 已终止，旧树 `ls-d-1206-122637` 的 **6 条 dirty** 全保留。旧 d server `97039` 已停。k1／k2 活跃，当前 dirty **1／7** 全保留；k1 续 **Omni-105→110**，k2 续 **ML-121→127**，d 接 **Voxt-84→93→80→83**，避开已推 Voxt-79／80。
- upstream 仍为 `ca3ed927`，最新 `(exit 13)` 仍按 CDP harness 分诊，不新增布局 finding。主 checkout **54 条**既有 dirty、活跃写线与 regression 资源全保留，复核无 PPID-1 Chrome。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术、实际儿童冷读或主人验收。

## Voxt Ch.11 Steps 5／6 固定复审与七提交归并（2026-12-06 12:44）

- 固定 d `8e03f265`，**Voxt Ch.11 Steps 5／6 各 12/12、24/24、0 洞定点 GO，Voxt-78 关闭**，不扩为全章 GO。独立 build、diff、transcript、readability、deep／zh、英中 mobile 全过；12 组合 0 failures，最低 **10.12625 CSS px**，deep 横溢 0；作者焦点矩阵 **48 态 0 failures**，协调稳定相位探针 **32 态 0 collisions**。首轮红框 NO-GO 来自 240 ms 插值采样；确认相位后等待 320 ms 重拍，主线程与独立 reviewer 实读稳定图后 GO。证据 `state/coord-1206-1231-voxt78/fixed-review.md`。
- 归并 `75e1466e..22258e80` 共 **7 个提交、6 个作者 section**：`9b991b4a／8e03f265` 为本次固定单元；`b62b9395` 只算 **ML-118**、`52aff0b1` 只算 **Omni-103**、`3ae411c5／9909bc92` 只算 **Voxt-79**、`22258e80` 只算 **ML-119** 的未审材料。作者 reviewer、机械门和自评分不转成协调 verdict，后续提交不继承本次定点 GO；范围 diff check 通过，第 1 本受保护路径零 diff，d 待审行已出队。
- journal 从已核 **784-section** 前缀重建，六份新 section 各追加一次，现为 **790 raw／790 unique sections**；前缀 SHA-256 保持 `0df055aeef8ab496500ee0d0c014c468cf8883c746bf6f18b46e83cd04bca48f`，全文件 SHA-256 `e1b9f5511d0252d11d5eea7a42d6d5ffde71e73cd7257ebb706a0c1f00d8ed69`。重复原文件备份于 `state/coord-1206-1231-voxt78/journal.duplicated.before.md`。
- 关闭 **Voxt-78**，新增 0；总账改为 **368 项、368 个唯一 ID：182 开放（P0 11／P1 108／P2 63）、3 STALE、183 关闭**。最新固定分改为 **Voxt Ch.11 Steps 5／6 定点 GO**，最大差距仍为 **CH-01／CH-41**。k1 续 **Omni-104→110**，k2 续 **ML-120→127**，d 接 **Voxt-80→83**；三线活跃，未停线或清写线锁。
- upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1687**。最新 `(exit 13)` 仍按 CDP harness 分诊，不新增布局 finding。主 checkout **54 条**既有 dirty、活跃写线与 regression 资源全保留。本轮未跑真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术、实际儿童冷读或主人验收。

## 超龄三线停止与自动接续（2026-12-06 12:04）

- 按 `why → stop → 清锁` 停止超龄 k1 `31251`、k2 `31255`、d `31252`，三轮最终均显示已停止；旧树 k1／k2／d 的 **5／7／7 条 dirty** 全保留。k1 `31262`、k2 `31261`、d `31260` 已自动接续且活跃，方向分别为 **Omni-103→110**、**ML-118→127→ML-79→80 最老无未审修复项**、**Voxt-78→83**。
- 三个 pending／failed 队列均为空；fetch 后 `origin/tutorials=75e1466e`，无新提交或作者 section。本轮无固定复审、无新 verdict、关闭 0；总账保持 **368 项：183 开放（P0 11／P1 109／P2 63）、3 STALE、182 关闭**，journal **784 raw／784 unique sections**，SHA-256 `0df055aeef8ab496500ee0d0c014c468cf8883c746bf6f18b46e83cd04bca48f`。最新固定分仍为 **ML 27 英中 zero-to-sglang 课程链接定点 GO**，最大差距仍为 **CH-01／CH-41**。
- 停止旧 d 审计进程组与 4 个旧 dev server，清理 3 组旧 `cdp-*`；最终无旧线进程、无 PPID-1 Chrome。主 checkout **54 条**既有 dirty、活跃新写线与 regression 资源全保留；upstream `ca3ed927` 无新增，最新 `(exit 13)` 仍按 CDP harness 分诊。取证见 `state/coord-1206-1201-stale.md`。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术或主人验收。

## ML Systems 质量入库与三线作者材料归并（2026-12-06 11:58）

- 处理新入队的 `ml-sys-1206-1154`（pinned `3af5d700`），按上限入库 **ML-118～127，共 10 个 P1**。报告所称 Kimi／DeepSeek 原始读者输出与 `quality-dom-report.json` 未留可复核证据，故不继承 **4/10、5/10、多人共识或报告 P0**；八项报告 P0 只按独立源码证据降为 P1，另核入两项 P1。其余 **30 项未入库、未关闭**；附录「Ch.35 未列 roster」与 pinned `chapters.ts:26-60` 的 35 个 ready 条目直接矛盾，不采用。报告已出队，取证边界与复核记录存 `state/coord-1206-1151-merge/quality-intake.md`。
- 总账由 358 增至 **368 项、368 个唯一 ID：183 开放（P0 11／P1 109／P2 63）、3 STALE、182 关闭**。本轮无固定复审、无新 verdict、关闭 0；最新固定分仍为 **ML 27 英中 zero-to-sglang 课程链接定点 GO**，最大差距仍为 **CH-01／CH-41**。
- EVAL 备份后只新增三条非重复执行门：冷读前置材料范围、M/S/F/X 动画 census、SVG 颜色变量解析与黑色负控；其余建议重复既有规则或属于未入库项，留原报告。备份为 `state/quality/EVAL.md.before-ml-sys-1206-1154`。
- 最终归并 `e2733fcc..75e1466e` 的 **3 个提交、3 个作者 section**：d `cc3d9a84` 只算 **Voxt-77 未审修复材料**，k1 `8a399129` 只算 **Omni-102 未审修复材料**，k2 `75e1466e` 只算 **ML-78 未审修复材料**。作者 reviewer、机械门、自评分和代表图不转成协调 verdict，三项保持开放，不重复返工；范围 `git diff --check` 通过，第 1 本受保护路径零 diff。journal 为 **784 raw／784 unique sections**，SHA-256 `0df055aeef8ab496500ee0d0c014c468cf8883c746bf6f18b46e83cd04bca48f`。
- k1 续 **Omni-103→110**；k2 先修新入库 **ML-118→127**，再回 **ML-79→80 中尚无未审修复的最老一项**，不重复返工 ML-78；d 续 **Voxt-78→83**。11:59 复查三线活跃，k1／k2／d 当前 dirty **5／6／7** 全保留，未停线或清锁；k2 若已按旧方向开始 ML-79，先收尾再接新项。
- upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1680**。最新 `(exit 13)` 仍按 CDP harness 分诊，不新增布局 finding。主 checkout **54 条**既有 dirty、活跃写线与 regression 服务全保留，复核无 PPID-1 Chrome。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术或主人验收。

## Voxt-77／Omni-102／ML-78 作者材料归并（2026-12-06 11:55）

- 三个 pending／failed 队列均为空，本轮无 queued head、无新固定 verdict；新增／关闭 finding 均为 **0**。逐行复算总账保持 **358 项、358 个唯一 ID：173 开放（P0 11／P1 99／P2 63）、3 STALE、182 关闭**。最新固定分仍为 **ML 27 英中 zero-to-sglang 课程链接定点 GO**，最大差距仍为 **CH-01／CH-41**。
- 最终归并 `e2733fcc..75e1466e` 的 **3 个提交、3 个作者 section**：d `cc3d9a84` 只算 **Voxt-77 未审修复材料**，k1 `8a399129` 只算 **Omni-102 未审修复材料**，k2 `75e1466e` 只算 **ML-78 未审修复材料**。作者 reviewer、机械门、自评分和代表图不转成协调 verdict，三项保持开放，不重复返工。范围 `git diff --check` 通过，第 1 本受保护路径零 diff；主线程实读五张代表图，仅作材料检查，不发固定视觉 verdict。
- journal 追加后为 **784 raw／784 unique sections**，三份新增各一次，SHA-256 `0df055aeef8ab496500ee0d0c014c468cf8883c746bf6f18b46e83cd04bca48f`；备份、作者 section、范围检查与代表图在 `state/coord-1206-1151-merge/`。
- k1 续 **Omni-103→110**，k2 核 **ML-79→80**，d 续 **Voxt-78→83**；三线活跃，k1／d 当前 dirty **4／7** 全保留，k2 当前干净，未停线或清锁。Voxt-77 的拆步建议等固定复审再定；quality 未入队，不采用草稿。
- upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1680**。最新 `(exit 13)` 仍按 CDP harness 分诊，不新增布局 finding。主 checkout **54 条**既有 dirty、活跃写线与 regression 服务全保留，复核无 PPID-1 Chrome。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术或主人验收。

## Omni 质量入库与 k2 作者材料归并（2026-12-06 10:10）

- 处理 `omni-1206-0946`（pinned `tutorials@79430291`），按上限入库 **Omni-101～110，共 10 个 P1**。九个报告 P0 的理解缺口与另一个 Step 1 的 KV 缺口均可由 pinned transcript、组件或 deep 核对；但 Kimi／DeepSeek 原始读者输出和原始 PNG 未随已删除的质量工作树保留，不能复核“两位读者共同迷路”，故九个 P0 全部降为 P1，不继承 4/10 或多人共识。其余 **28 项未入库、未关闭**；Ch.7 的四问地图只补记为 **Omni-31** 新证据，不重复立项。
- 主线程在 `79430291` 固定快照重拍并实读 Ch.7 Steps 1／2／6 三张代表图，counter、0-based step、final phase 与 `pageOverflow=false` 均通过；这些新图只证明当前舞台身份和可读取性，不代替缺失的原始读者证据，也不形成固定视觉 verdict。报告已出队，EVAL 备份后合入九条非重复执行门。
- 总账由 348 增至 **358 项、358 个唯一 ID：173 开放（P0 11／P1 99／P2 63）、3 STALE、182 关闭**。本轮无固定复审、无新 verdict、关闭 0；最新固定分仍为 **ML 27 英中 zero-to-sglang 课程链接定点 GO**，最大差距仍为 **CH-01／CH-41**。
- 最终归并 `0f63e306..1723719a` 的 **2 个提交、2 个作者 section**：k2 `b921d8ae` 只算 **ML-112 未审修复材料**，`1723719a` 只算 **ML-113 未审修复材料**。作者 reviewer、机械门和自评分不转成协调 verdict，不关闭 finding、不重复返工；范围 `git diff --check` 通过，第 1 本受保护路径零 diff。
- journal 提取一度误把两份完整报告当成 section，造成 **5,348 raw／802 unique**；已从 09:32 前最后已核的 **770** 个 sections 加三份已核材料和本轮两份新材料重建，验证为 **775 raw／775 unique**，五份新增各一次，SHA-256 `763da2dcb47410136c414ccbe6bc14587f2a2a0df638a08ab20266cd80b274ec`。错误前文件和重建脚本输出留在本轮状态目录。
- k1 先修 **Omni-101→110**，随后回 **Omni-73 尚无未审修复的最老来源缺口→Omni-91～100**；k2 不返工 ML-112／113，回 **ML-78→80 中尚无未审修复的最老一项**；d 续 **Voxt-76→83**。三条 09:59／10:03 写线均已退出，六条失败记录已核销；10:07 新三线自动接续且锁与进程活跃，未停线或清锁，其他旧树和活跃资源未擅自清理。
- upstream 仍为 `ca3ed927`，最终 upstream-only/origin-only **0/1670**。最新 `(exit 13)` 仍按 CDP harness 分诊，不新增布局 finding。主 checkout **54 条**既有 dirty 全保留；本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术或主人验收。

## Voxt 质量入库与 k2／d 作者材料归并（2026-12-06 07:56）

- 处理 `voxt-1206-0737`（审查基准 `a5a6bdff`），按上限入库 **Voxt-74～83，共 10 个 P1**。六个报告 P0 的源码缺口均已独立抽查，另外四项 P1 也已核对；但三份冷读原始文件未留档，MiniMax 文件为空，因此六项降为 P1，不继承多人共识或 7/10、6.5/10 分数。其余 **29 项未入库、未关闭**，留原报告；报告已出队。
- 总账由 338 增至 **348 项、348 个唯一 ID：163 开放（P0 11／P1 89／P2 63）、3 STALE、182 关闭**。Voxt 表现有 **36 开放（P0 7／P1 28／P2 1）、47 关闭**；逐行复核把上一轮小结的原记 **27 开放／46 关闭** 校正为 **26／47**。本轮无固定复审、无新 verdict，最新固定分仍为 **ML 27 英中 zero-to-sglang 课程链接定点 GO**。
- EVAL 备份后新增四条非重复执行门：终态因果链保留、响应式记录身份、reset 键集闭包、删除链的等待／claims 作用域／锁结果。备份为 `state/quality/EVAL.md.before-voxt-1206-0737`，改动记录已写明依据。
- 最终 fetch 后 `origin/tutorials=34eb2bf7`，归并 `e8a40076..34eb2bf7` 的 **2 个提交、2 个新作者 section**。k2 `2c1b6768` 只算 **ML-108 未审修复材料**；d `34eb2bf7` 的 Voxt 附录第 29 章只算**未审新内容**。作者 reviewer、分数和机械门均不转成协调 verdict，不关闭 finding。范围 `git diff --check` 通过，第 1 本受保护路径零 diff；journal 追加后为 **760 raw／760 unique sections**，SHA-256 `dc317027a8785517a2378e00d325a8199948877d9ab1eba125411d2f7f04c4fb`。
- k1 续 **Omni-73 尚无未审修复的最老来源缺口→Omni-91～100**；k2 不返工 ML-108，接 **ML-114→117**；d 不返工新附录，先核 **Voxt-74→83**。三条 07:22 写线仍活跃，未停线或清锁，当前 dirty **7／6／7** 全保留。upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1655**，最大差距仍为 **CH-01／CH-41**；最新 `(exit 13)` 仍按 CDP harness 分诊。
- 主 checkout **54 条** dirty 与 **46 个**超三小时旧树全保留；活跃写线资源保留，复核无 PPID-1 Chrome。内存空闲 **63%**、主盘可用 **229 GiB**。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术或主人验收。

## d／k1 两份作者材料归并与三线接续（2026-12-06 07:25）

- 最终 fetch 后 `origin/tutorials=e8a40076`，归并 `7d7c6a08..e8a40076` 的 **2 个提交、2 个新作者 section**。三个 pending／failed 队列均为空，本轮无 queued head、无新固定 verdict；新增／关闭 finding 均为 **0**。按表逐行复算为 **338 项、338 个唯一 ID：153 开放（P0 11／P1 79／P2 63）、3 STALE、182 关闭**；CH-14／15 按既有口径随并入项计数。最新固定分仍为 **ML 27 英中 zero-to-sglang 课程链接定点 GO**。
- d 的 `e64b2607` 只登记为 Voxt Ch.11 Step 4 第三轮未审整改：舞台写清单次进程超时与所有尝试失败后的请求报错，no-draft 重试留在图外，去掉失败提示与焦点的红色冲突，并补前步入口、drawer 和严格两行断言。k1 的 `e8a40076` 只登记为 **Omni-73 未审材料**：Omni 01 新增 Step 10，用 2＋3 分组展示逐组 terminate→join→关闭通道，最后清理父资源。作者 reviewer、分数和机械门均不转成协调 verdict，不关闭 finding、不重复返工。
- 范围 `git diff --check` 通过，第 1 本 `src/pages/ch`／`src/components/viz` 零 diff。journal 追加后为 **758 raw／758 unique sections**，SHA-256 `e7c0e5b6d43c2faabd8d85d61c1fe7885e265fe16fa7862bca843e870b5694b4`；备份、作者 section、提交清单与复算结果在 `state/coord-1206-0723-merge/`。
- 超龄实际写线 k1 `31216`、k2 `31213`、d `31192` 已 why→stop；k1／k2 旧锁在条件删除前已被 07:22 新锁替换，未误删，d 旧锁按原内容删除。三线已在 `ls-{lane}-1206-0722xx` 自动接续。k1 续 **Omni-73 尚无未审修复的最老来源缺口→Omni-91～100**，避开刚入库的新 Step 10 和其他已推目标步；k2 续当前 **ML-108→114→117**；d 回下一合格单元。活跃 dirty 全保留，不等审。
- quality run `31226` 已写出完整草稿但仍未入队，`quality-pending` 为空，本轮不入库。最新已完成回归 `a5a6bdf` 只有 `(exit 13)`，按既有 CDP harness 分诊；run `31229` 尚未完成，不新增布局 finding。upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1653**，最大差距仍为 **CH-01／CH-41**。
- 旧写线的 4752／4321／4761 server 与两个 PPID-1 Chrome 已停止，对应 CDP 目录已删除；新写线、quality 和 regression 资源保留，复核无 PPID-1 Chrome。主 checkout **54 条** dirty 与 **46 个**超三小时旧树保留；内存空闲 **66%**、主盘可用 **231 GiB**、`hmz-work` **63 GiB**。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术或主人验收。

## d／k2 四份作者材料归并与空队列复核（2026-12-06 07:15）

- 最终 fetch 后 `origin/tutorials=7d7c6a08`，归并 `84e3e9b8..7d7c6a08` 的 **4 个提交、4 个新作者 section**。三个 pending／failed 队列均为空，本轮无 queued head、无新固定 verdict；新增／关闭 finding 均为 **0**。按表逐行复算为 **338 项、338 个唯一 ID：153 开放（P0 11／P1 79／P2 63）、3 STALE、182 关闭**；CH-14／15 按既有口径随并入项计数。最新固定分仍为 **ML 27 英中 zero-to-sglang 课程链接定点 GO**。
- d 的 `340e4f96／60dd24c8` 只登记为 Voxt Ch.11 Step 4 的未审材料：180 秒超时的图外边界登上舞台，随后按单次启动尝试与最终失败收紧，并修手机结果、焦点覆盖与跨视口截图。k2 的 `a5a6bdff` 把分配映射命中与 prefix/KV cache 分开，`7d7c6a08` 让 ML 33 Steps 1／5 共用 `[1,3,0,2]`；两者分别只算 **ML-115／ML-116 未审修复材料**。作者 reviewer GO、自评分和机械门不转成协调 verdict，ML-115／116 保持开放，不重复返工。
- 范围 `git diff --check` 通过，第 1 本 `src/pages/ch`／`src/components/viz` 零 diff。journal 追加后为 **756 raw／756 unique sections**，SHA-256 `2050cb81f8d749349ac4477addd8b4c38c65d48a2789a3ac67305109ba853ba6`；备份、作者 section、提交清单与复算结果在 `state/coord-1206-0711-merge/`。
- k1 无新 origin 提交，续 **Omni-73 尚无未审修复的最老来源缺口→Omni-91～100**；k2 续 **ML-108→114→117**；d 先收尾当前 Step 4 整改，再回下一合格单元。k1／k2 锁超过 50 分钟但进程、构建和审计文件仍活跃，`agent-autoloop why` 只有调度事件，未确认卡死，不停线、不清锁；d 同样保留活跃现场。quality run `31226` 尚未交付报告，pending 为空，不入库。
- upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1651**，最大差距仍为 **CH-01／CH-41**。最新已完成回归只有 `(exit 13)`，按既有 CDP harness 分诊，不新增布局 finding；新回归未完毕，不采用。主 checkout **54 条** dirty、活跃写线 dirty 和 **45 个**旧树全保留；活跃 server 保留，无 PPID-1 Chrome。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术或主人验收。

## k1／k2 超龄写线接续与空队列复核（2026-12-06 06:23）

- 三个 pending／failed 队列均为空；最终 fetch 后 `origin/tutorials` 仍为 `84e3e9b8`，本轮 **0 个新提交、0 个新作者 section**，无 queued head 可固定复审。无新 verdict，新增／关闭 finding 均为 **0**；总账保持 **338 项、338 个唯一 ID：153 开放（P0 11／P1 79／P2 63）、3 STALE、182 关闭**，最新固定分仍为 **ML 27 英中 zero-to-sglang 课程链接定点 GO**。
- k1 run `31197` 与 k2 run `31209` 的锁分别自 05:11:40／04:59:44，均超 50 分钟且 why 只有领取记录，已于 06:22:11 why→stop。旧树分别保留 **5／7 条** dirty；两线已在 `ls-k1-1206-062211`／`ls-k2-1206-062211` 自动接续，旧锁已由新锁替换，未删除新锁。k1 续 **Omni-73→Omni-91～100**；k2 不搬旧 ML 34 dirty，直接修 **ML-115→116**，再修 **ML-108→114→117**；d 方向不变。
- journal 未改，保持 **752 unique sections**，当日文件 SHA-256 `e274e5e5bbb63fe5276287b206307128f142dc30707bc8d5b6a5b05df8de9c35`。upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1647**，最大差距仍为 **CH-01／CH-41**。最新 `(exit 13)` 仍按 CDP harness 分诊，不新增布局 finding。
- 旧 k1 残留的 4751 server／transcript／Chrome 与无连接 4750 server 已停止；回归 4329 和新写线资源保留，无 PPID-1 Chrome。主 checkout **54 条** dirty 与所有旧树保留。证据在 `state/coord-1206-0623-stale/evidence.md`。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归、辅助技术或主人验收。

## d Voxt Ch.16 Step 7 第五轮材料归并（2026-12-06 06:12）

- 三个 pending／failed 队列均为空，本轮无 queued head 可固定复审，无新 verdict，新增／关闭 finding 均为 **0**。按表逐行复算为 **338 项、338 个唯一 ID：153 开放（P0 11／P1 79／P2 63）、3 STALE、182 关闭**；CH-14／15 按既有口径随并入的开放项计数。最新固定分仍为 **ML 27 英中 zero-to-sglang 课程链接定点 GO**，不扩为整章 GO。
- 最终归并 `53485557..84e3e9b8` 的 **1 个提交、1 个作者 section**：d 第五轮整改 Voxt Ch.16 Step 7，扩大高亮框以覆盖逐相新增文本，修正 Step 6 Next、第四卡措辞与图外机制说明。只算未审材料；作者分数、R6 与 `failures=[]` 不转成协调 verdict，不关闭 finding、不重复返工。范围 diff check 通过，第 1 本受保护路径零 diff；主线程实读英中桌面与中文手机三张代表图，但未做固定冷读或发视觉 verdict。
- journal 追加后为 **752 raw／752 unique sections**，SHA-256 `e274e5e5bbb63fe5276287b206307128f142dc30707bc8d5b6a5b05df8de9c35`；备份、作者 section、审计报告、代表图与复算结果在 `state/coord-1206-0612-d/`。
- k1 无新 origin 提交，续 **Omni-73 尚无未审修复的最老来源缺口→Omni-91～100**；k2 只收尾当前 ML 34 单元，下一可编辑单元先修 **ML-115→116**，再修 **ML-108→114→117**；d 不返工 `84e3e9b8`，回 `plan-voxt` 下一未制作步或尚无未审修复的最老合格 P0／P1。k1／k2 仍有活跃写线，未停线或清锁；d 在本轮收尾时已退出且锁已消失，未由协调人停止。三线 dirty 全保留。
- upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1647**，最大差距仍为 **CH-01／CH-41**。最新回归 `(exit 13)` 仍按既有 CDP harness 分诊，不新增布局 finding。主 checkout **54 条** dirty 与 **43 个**旧树全保留，旧树可安全删除数为 0；k1／k2 与回归 server 保留，d 遗留的 PPID-1、无连接 `4336` server 已关闭，无 PPID-1 Chrome。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术或主人验收。

## d／k1 新材料归并与回归分诊（2026-12-06 06:05）

- `review-pending`、`quality-pending`、`hmz-failed` 均为空，本轮无 queued head、无新固定 verdict；新增／关闭 finding 均为 **0**。逐行复算 **338 项、338 个唯一 ID：153 开放（P0 11／P1 79／P2 63）、3 STALE、182 关闭**。最新固定分仍为 ML 27 英中课程链接定点 GO，不扩为整章 GO。
- 最终归并 `fd694caf..53485557` 的 **2 个提交、2 个作者 section**：d 把 Ch.16 Step 7 改成「总共 515 份、覆盖每一站」，四张分发状态卡分别写证明与未证明范围，并修正高亮、循环和回顾点；k1 给 Omni 01 新增 Step 13，展示 MPS 启动、两批、检查、注册与 started 的顺序。全部只算未审材料；作者分数、R6 和 scoped 硬门不转成协调 verdict，Step 7 未完成状态与 Omni-73 开放状态不变。两次范围 `git diff --check` 均通过，第 1 本 `src/pages/ch`／`src/components/viz` 零 diff；已实读两线英中代表图，但未做固定冷读或发视觉 verdict。
- journal 追加两次后为 **751 raw／751 unique sections**，SHA-256 `4531e7c720e3e3cf08ac2575cb3a072ec89467b1e5b438d349b4f831d61d624c`；备份与验证在 `state/coord-1206-0602-d/`。三线均有近期活动，未停线或清锁；k1 续 **Omni-73 尚无未审修复的最老来源缺口→Omni-91～100**，k2 收尾当前 ML 34 后先修 **ML-115→116** 再修 **ML-108→114→117**，d 收尾当前后续单元后回下一合格单元。
- upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1645**，最大差距仍为 **CH-01／CH-41**。回归 `(exit 13)` 是 CDP 永久等待的 harness 问题，不是已证实的布局失败；完整旧日志已被覆盖，具体中断诱因未知。最小维护项记录于 `state/regress/triage-1206-0602.md`，未改脚本、未重跑全站。
- 主 checkout **54 条** dirty、活跃写线 dirty 与 **43 个**旧树全保留；活跃 server 保留，无 PPID-1 Chrome。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术或主人验收。

## k2 ML 1 课程链接材料归并与写线巡检（2026-12-06 05:44）

- `review-pending`、`quality-pending`、`hmz-failed` 均为空，本轮无 queued head、无新固定 verdict；新增／关闭 finding 均为 **0**。总账保持 **338 项：153 开放（P0 11／P1 79／P2 63）、3 STALE、182 关闭**。最新固定分仍为 ML 27 英中课程链接定点 GO，不扩为整章 GO。
- 最终归并 `ffc1de52..fd694caf` 的 **1 个提交、1 个作者 section**：k2 给 ML 1 补英中 Benchmark 课程链接，只算未审材料，作者 reviewer GO 不转成协调 verdict。范围 `git diff --check` 通过，第 1 本 `src/pages/ch`／`src/components/viz` 零 diff；journal 为 **749 raw／749 unique sections**，SHA-256 `6b4ec74e25d650bc72e0308cdb8472f7270f33868fd3d454746f4fe9b8309bec`。
- d run `31192` 第二次尝试、k1、k2 均有近期文件活动，未确认卡死，不停线、不清锁；k1 续 **Omni-73→Omni-91～100**，k2 先修 **ML-115→116** 再修 **ML-108→114→117**，d 继续当前 Ch.16 Step 7 整改，三线不等审。
- upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1644**，最大差距仍为 **CH-01／CH-41**。最新回归 `15931c9` 只有 mobile en／zh 的 `unsettled top-level await (exit 13)`，没有具体布局失败行，不新增 finding。
- 主 checkout **54 条** dirty、活跃写线 dirty 与 **43 个**旧树全保留；停止无活动连接的旧 k2 `4746` server，无 PPID-1 Chrome。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术或主人验收。

## ML Systems 质量入库与作者材料归并（2026-12-06 05:38）

- 处理 `ml-sys-1206-0527`（ pinned `tutorials@798bbf34` ），按上限入库 **ML-108～117，共 10 项：P0 2／P1 8**。ML-115 的 `u → S1 · cache hit` 与 deep 免责声明、ML-116 的 p0／p1／p2／p3 对 p1→p3→p0→p2 跨步矛盾可直接由 pinned 源码证实，保留 P0；其余七项报告 P0 的理解缺口虽各有源码病因，但 Kimi／DeepSeek 原始读者输出未留档、MiniMax 读者失败，故降为 P1，不继承多人共识或 4/10、5/10 分数。ML-117 为另核实的手机独有计数 P1。前十候选无整条 DROP；不支持的是多人冷读证据等级，不是这些具体源码缺口。其余 **27 项未入库、未关闭**，留原报告，报告已出队。
- 总账由 328 增至 **338 项：153 开放（P0 11／P1 79／P2 63）、3 STALE、182 关闭**。本轮无固定复审、无新 verdict、关闭 0；最新固定分仍为 ML 27 英中课程链接定点 GO，不扩为整章 GO。k2 先修 **ML-115→116**，再修 **ML-108→114→117**，一次一个可提交单元，不等审。
- EVAL 已备份为 `state/quality/EVAL.md.before-ml-sys-1206-0527`，合并九条执行门：章项目的与消费者、真实数据调用链、模板切片层级、mask 消费者与平行数组、stop-gate 副作用、跨视口字段、手机纵向预算、选择函数边界、跨步顺序身份。
- 最终归并 `fc0fcaff..ffc1de52` 的 **4 个提交、4 个作者 section**：k2 `15931c91／ad2ce0c4／b622de88` 分别给 ML 28／4／5 补英中 zero-to-sglang 链接，d `ffc1de52` 继续整改 Voxt Ch.16 Step 7，全部只算未审材料。journal 追加后为 **748 raw／748 unique sections**，SHA-256 `45ce9bdf11e787602fdc31204312402bbc14884656c0b7cb0139187fe143594c`，归并前备份在 `state/coord-1206-0531-mlsys/journal.before.md`。
- d 的实际写线为 run `31192` 第二次尝试；锁超龄但 05:37 仍更新审计并运行 scoped 检查，未停线或清锁。`ffc1de52` 后 reviewer 又指出 515 份文件口径、证据模型、焦点覆盖和堆叠语句标记四项问题，d 继续当前 Step 7 整改，不发 verdict、不关闭 finding。k1 续 **Omni-73→Omni-91～100**。最新回归 `15931c9` 只有 mobile en／zh 的 `unsettled top-level await (exit 13)`，没有具体布局失败行，不新增 finding；upstream 仍为 `ca3ed927`，最大差距仍为 **CH-01／CH-41**。主 checkout 与活跃／旧树 dirty 全保留。

## 固定复审：k2 `b008d589` · ML 27 双语课程链接定点 GO（2026-12-06 05:08）

- 固定 queued head `b008d5895fbfb37e102f4e403fffd02c4523e90c`。**ML 27 新增的英中 zero-to-sglang「Scaling Out／横向扩展」延伸阅读链接定点 GO**；只验收链接及落地，不扩为七步整章 GO，不打整章分。新增／关闭 finding 均为 **0**，ML-78～80 和其他开放项不变，后续提交与活跃 dirty 不继承 verdict。
- 两个链接文字、目的地和 `docs/z2s-map.md` 的 P3.4 对照一致，外部 URL 均返回 HTTP **200**。干净快照通过 **99 页 build**、七步 transcript 两次同 SHA／0 flags、readability 0 问题、deep-check、zh-check、英中 360／390／430 px mobile 和 range diff check；第 1 本受保护路径零 diff。
- 主线程实读英文桌面与中文 390 px 的 Step 7 和展开出处链接四张图。独立探针确认两种语言的链接均可见、href 正确、页面横溢为 0；链接范围内冷读 **0 个必须修项**。证据 `state/coord-1206-0505-b008/fixed-review.md`，代表图 `shots/zh-phone-source-link.png`。已审 k2 行出队。

## 固定复审：d `798bbf34` · Voxt 两步定点 GO（2026-12-06 04:52）

- 固定 queued head `798bbf3401638d3153d64a6a98a8065efcdeaf15`。**Voxt Ch.6 新 Step 10 与 Ch.7 Step 1 均为定点 GO：每步易读 R1–R6 12/12、原十二项 24/24、内容洞 0、最终显示洞 0。**不扩为两章整章 GO；新增／关闭 finding 均为 **0**，Voxt-63～73 不提前关闭，后续提交和活跃 dirty 不继承 verdict。
- Ch.6 Step 10 正确画成识别与整理并行、整理可在 Stop 前开始、插入等两者较晚终点；Ch.7 Step 1 明确焦点所属进程才是目的地，并用脚注标明新构造例不接 Ch.6。pinned 公开 Voxt 源码与双语 deep 一致。
- 固定干净树通过 99 页 build、两章 scoped transcript／deep-check／zh-check／readability／英中 mobile、中文本步三宽度门和 range diff check。独立复跑 Step 10 审计为 **7 runs、42 settled phase＋8 drawer 状态、0 failures、最低 12.082 CSS px**，全部负控可检出。主线程实读英文全六相、双语桌面／手机与 drawer，以及 Ch.7 Step 1 四张终稿。证据 `state/coord-1206-0445-798b/fixed-review.md`。
- d 的 mobile 异常是调用问题：`mobile.mjs` 从 `argv[2]` 读 URL，必须 `npm run mobile -- "$BASE"`，只设环境变量不够；不是产品缺陷。d run `31192` 的 `OutputSchemaError` 也不计教程 verdict，04:43:13 已自动领取重试；已审 d 行与已处理失败行均出队，不手工执行 `ls-hmz`。
- 冻结后 `origin/tutorials=4fd83b21` 新增 k1 的 Omni 01 新 Step 3（YAML 第 10 层、CLI 第 20 层，CLI 后应用所以胜出），只归并为 **Omni-73 未审材料**，不发 verdict、不关闭 Omni-73。范围 diff check 通过，第 1 本受保护路径零 diff；journal 已备份并去除完全重复 blocks，现 **740 unique `## ` sections**，SHA-256 `aa3e247189454293be76dc16c3869343711e48e76198bc1f020dec80c89db4d7`。
- 逐行总账保持 **328 项、328 个唯一 ID：143 开放（P0 9／P1 71／P2 63）、3 STALE、182 关闭**。k1 避开新 Step 3 后续 Omni-73→Omni-91～100，k2 收尾后回 ML-78→80，d 回下一未制作步或最老合格缺口。
- 协调自有 **4850** server 已停止，无本轮创建的 Chrome 残留；四个近期 HMZ Chrome 非本轮创建且未确认可安全清理，保留。主 checkout 现有 **54 条** dirty、活跃写线 dirty 全保留。未跑真实 Voxt／模型／GPU／benchmark／CI／全站回归／辅助技术或主人验收。

## 作者材料归并与超龄写线诊断：d `27baa7aa…798bbf34`（2026-12-06 04:35）

- `review-pending`、`quality-pending`、`hmz-failed` 均为空，本轮无 queued head、无新固定 verdict；新增／关闭 finding 均为 **0**。逐行复算 **328 项、328 个唯一 ID：143 开放（P0 9／P1 71／P2 63）、3 STALE、182 关闭**。最新固定分仍为 Voxt 26 Step 2 **12/12、24/24、0 洞 GO**。
- 最终 fetch 至 `origin/tutorials=798bbf34`，`bcfbd5ad..798bbf34` 共 **2 个提交、2 个新作者 section**。d `27baa7aa` 把 Ch.6 Step 10 改成识别与整理并行、插入等两者，`798bbf34` 再修章级记录、deep、held reveal 与审计可见性；两者均只算未审材料，不发章 verdict、不关闭 finding。k1／k2 无新 origin 提交。范围 diff check 通过，第 1 本 `src/pages/ch`／`src/components/viz` 零 diff。
- 两份 section 各追加一次，journal 为 **737 blocks／737 unique**，SHA-256 `0a336967557be88225f03fcb56faa695cf5f0a7c207d1152c69cb6deb9ce957c`。作者 **42 settled 舞台＋8 drawer 状态、四个负控和机械门**不转成协调分，#4/#5 与 R6 仍 unrun。主线程实读最新英中 phase 3 代表图，只作材料检查；证据在 `state/coord-1206-0431-798b/`。
- d 超龄但在 **04:32:10** 推出新提交并进入活跃 reviewer，k2 超龄但 **04:33:44** 仍生成审计图，k1 持续更新 Omni-73 审计；本轮不停线、不清锁。d 回下一未制作步或最老合格缺口，k1 续 **Omni-73** 后接 **Omni-91→100**，k2 收尾后回 **ML-78→80**，不扩写 ML 34，三线不等审。
- upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1635**，最大差距仍为 **CH-01／CH-41**。最新回归 `c32f62a` 只有 `(exit 13)`，没有布局失败行。主 checkout **53 条** dirty、活跃写线 dirty 和 **42 个**旧工作树全保留；三线活跃审计资源保留，d 的 4325 server 已停止，无孤儿 Chrome。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术或主人验收。

## 定点 Step 10、Omni 质量入库与作者材料归并（2026-12-06 04:29）

- 固定 k1 `ffb03896`，**Omni 01 新 Step 10 仅在机制与机械门范围 GO**：二次清理报错不替换原启动异常；99 页 build、scoped readability、deep-check、transcript、zh-check、中文本步 mobile 与 diff check 全过，主线程实读英中代表图。独立 reviewer 因 API key 失败，作者 56 状态／40 次转变未复现，故**不打 12/12、24/24，不发独立冷读或整章 GO**；Omni-73 保持开放。证据 `state/coord-1206-0402-ffb-review/fixed-review.md`，该 queued head 已出队。
- `omni-1206-0408` 按上限入库 **Omni-91～100，共 10 个 P1**：九条 Ch.6 理解缺口和 06/5 手机纵向断裂已核对 transcript 或 DOM。三份读者输出均缺失，不能继承报告的“多人迷路”P0，九条理解项降为 P1；其余 **18 项未入库、未关闭**，留在原报告。EVAL 原位加细四条并新增四门，备份为 `state/quality/EVAL.md.before-omni-1206-0408`，报告已出队。
- 最终 fetch 至 `origin/tutorials=bcfbd5ad`，`f4b7e048..bcfbd5ad` 共 **2 个提交、2 个作者 section**：d `b1735167` 的 Voxt Ch.6 Step 10 等待／范围／审计修正、k2 `bcfbd5ad` 的 ML 34 上下文裁剪与 KV 复用均只算未审材料，不改分、不关闭 finding。范围 diff check 通过，第 1 本受保护路径零 diff。
- journal 先备份再按实际 `## ` section 归一化去重：**4,354 raw blocks → 735 unique blocks**，每个唯一 section 保留一次，最新 d／k2 section 均在；SHA-256 `8eb7b7773804780101ea432c6d3e0279f280e348dd88c5d891e75f38b1777c59`。逐行复算总账 **328 项、328 个唯一 ID：143 开放（P0 9／P1 71／P2 63）、3 STALE、182 关闭**。
- k1 续 **Omni-73** 最老合格缺口并避开已审 Step 10，随后接 **Omni-91→100**；d 回下一未制作步或最老合格缺口，不重复 `b1735167`；k2 正常 run `31176` 保持，scheduled run `31188` 接续 **ML-78→80**，不再扩写 ML 34，不手工执行 `ls-hmz`。04:13／04:16 四条手工调用失败只记操作错误并核销，不是教程 verdict。
- upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1633**，最大差距仍为 **CH-01／CH-41**。主 checkout **53 条** dirty、活跃写线 dirty 与旧工作树全保留；协调自有 4798 server 已停止，无 PPID-1 Chrome。本轮未跑真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术或主人验收。

## 作者材料归并：k1 `ffb03896`、d `f4b7e048`（2026-12-06 03:55）

- `review-pending`、`quality-pending`、`hmz-failed` 均为空，本轮无 queued head、无新固定 verdict；新增／关闭 finding 均为 **0**。逐行复算 **318 项、318 个唯一 ID：133 开放（P0 9／P1 61／P2 63）、3 STALE、182 关闭**。最新固定分仍为 Voxt 26 Step 2 **12/12、24/24、0 洞 GO**。
- 最终 fetch 至 `origin/tutorials=f4b7e048`，`88e5a71e..f4b7e048` 共 **2 个提交、2 个新作者 section**。k1 `ffb03896` 的 Omni 01 新 Step 10 只算 **Omni-73 未审材料**；d `f4b7e048` 的 Voxt Ch.6 新 Step 10 只算未审新内容；k2 无新提交。相关 finding 不提前关闭，旧分不动。
- 两份报告已各追加一次到 journal，现 **726 blocks／726 unique**。k1 的 **56 状态、40 次机制转变**与 d 的 **42 舞台＋6 drawer 状态**及作者自评不转成协调分，#4/#5 与视觉节奏仍 unrun。范围 diff check 通过，第 1 本受保护路径零 diff；五张英中代表图已实读，只作材料检查。
- k1 已提交且 reviewer 活跃，k2 持续生成审计图，quality 仍写未入队草稿，均未确认卡死，本轮不停线；活跃 dirty 全保留。d 回下一未制作步或最老合格缺口，k1 续 **Omni-73** 并避开新 Step 10，k2 不再扩写 ML 34，回 **ML-78→80**。
- upstream 无新增，upstream-only/origin-only **0/1631**，最大差距仍为 **CH-01／CH-41**。最新回归 `822c6b6` 只有 `(exit 13)`、没有布局失败行。活跃 server 全保留，无 PPID-1 Chrome；41 个旧工作树删除 0，主 checkout **53 条** dirty 保留。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术或主人验收。

## 作者材料归并与超龄 d 接续：k2 ML 34、d `b4121ce4…88e5a71e`（2026-12-06 03:34）

- `review-pending`、`quality-pending`、`hmz-failed` 均为空，本轮无 queued head、无新固定 verdict；新增／关闭 finding 均为 **0**。逐行复算 **318 项、318 个唯一 ID：133 开放（P0 9／P1 61／P2 63）、3 STALE、182 关闭**。quality #31183 虽超 50 分钟，但 03:29 已写出 Omni 06 草稿且仍活跃，未入队就不采用、不停止。
- 最终 fetch 至 `origin/tutorials=88e5a71e`，`fd91c5ee..88e5a71e` 共 **7 个提交、3 个未归并作者 section**。k2 `39c9dca7／e64f1415／d6d4911e／2ea65fb6／c32f62a7` 的 ML 34 Steps 1–5 只算未审新章材料；d `b4121ce4／88e5a71e` 分别只算 **Voxt-71／72 复审整改未审材料**。k1 无新提交，Voxt-71／72、Omni-73 保持开放。
- 三份报告已各追加一次到 journal，现 **724 blocks／724 unique**。k2 每步作者自评和 d 的 **48 相位＋12 drawer**、**56 相位＋24 drawer** 状态不转成协调分；#4/#5 与视觉节奏仍 unrun。ML 34 的窗口、75% 保留率和 3.75× 是构造例，不写成官方配置或实测。范围 diff check 通过，第 1 本 `src/pages/ch`／`src/components/viz` 零 diff。
- 超龄实际写线 d #31173 已 why→stop 并清旧锁，#31182 是未领取的后续轮；残留 preview／audit 进程组已清理。`ls-d-1206-023225` 留下 **18 个** `.bot/out` 审计 dirty、未推 **0**，全部保留；03:34:36 新线已在 `ls-d-1206-033436` 接续，其当前 Voxt dirty 不搬写。d 回下一未制作步或最老合格缺口，k1 续 **Omni-73**，k2 不再扩写 ML 34，回 **ML-78→80**，三线不等审。
- upstream 无新增，upstream-only/origin-only **0/1629**，最大差距仍为 **CH-01／CH-41**。最新已完成回归 `822c6b6` 只有 `(exit 13)`、没有布局失败行；03:26 后台回归与有活动连接的 server 保留，无连接的 **4321／4323／4402** 三个 PPID-1 server 已停止。扫描 **41 个**旧工作树，删除 **0**；无 PPID-1 Chrome。内存空闲 **51%**、主盘可用 **229 GiB**、`hmz-work` **68 GiB**，主 checkout **53 条** dirty 保留。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归／辅助技术或主人验收。

## 作者材料归并与超龄 k1／k2 接续：d `41e4190b…fd91c5ee`、k1 `d6255f78`、k2 `76029be9`（2026-12-06 03:06）

- `review-pending`、`quality-pending`、`hmz-failed` 均为空，本轮无 queued head、无新固定 verdict；新增／关闭 finding 均为 **0**。总账保持 **318 项：133 开放（P0 9／P1 61／P2 63）、3 STALE、182 关闭**。quality 仍在审 Omni 06，尚无新报告可入库，写线内审不转成协调 verdict。
- 最终 fetch 至 `origin/tutorials=fd91c5ee`，`980b0624..fd91c5ee` 共 **6 个提交、5 个新作者 section**。d `41e4190b／bf6adc73` 的 Ch.21 同签名读取顺序与 Step 1 矛盾修正只算 **Voxt-70 两轮未审材料**，`4d6de112` 的 Ch.24 聊天 hold／reset 只算 **Voxt-71 未审材料**，`fd91c5ee` 的 Ch.16 人工清单只算 **Voxt-72 未审材料**；k1 `d6255f78` 的 Omni 01 Step 6 ready-list 顺序只算 **Omni-73 未审材料**；k2 `76029be9` 的 ML 33 EOS commit 只算未审内容，无新作者报告 section。均不提前关闭、不发章 verdict。
- 作者的 6 入口／36 状态、30 相位＋12 drawer 状态、30＋12 状态及其他自评不转成协调分，ML 30 保持 **190/192 NO-GO**。五份报告已各追加一次到 journal；范围 `git diff --check` 通过，`src/pages/ch` 与 `src/components/viz` 零 diff。
- 超龄 k1 #31169、k2 #31165 已 why→stop 并清旧锁，03:05 新线自动接续；k1 旧树 5 个 dirty 保留，k2 旧树干净回收。d 回 `plan-voxt` 下一未制作步或尚无未审修复的最老合格 P0／P1，k1 续 **Omni-73**，k2 回 **ML-78→80**，不再续写 ML 33，三线不等审。
- upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1622**，最大差距仍为 **CH-01／CH-41**；最新回归 `822c6b6` 只有 `(exit 13)`，没有布局失败行，不新增 finding。无 PPID-1 Chrome；停止 4 个无连接旧 server，40 个旧工作树均保留，主 checkout 53 条 dirty 未动。

## 作者材料归并与超龄 d 接续：d `2500dc34…8632c87e`、k2 `6492ddcf…980b0624`（2026-12-06 02:34）

- `review-pending`、`quality-pending`、`hmz-failed` 均为空，本轮无 queued head、无新固定 verdict；新增／关闭 finding 均为 **0**。总账保持 **318 项：133 开放（P0 9／P1 61／P2 63）、3 STALE、182 关闭**。本轮没有新 quality 冷读报告可入库，写线内审不转成协调 verdict。
- 最终 fetch 至 `origin/tutorials=980b0624`，`822c6b66..980b0624` 共 **6 个提交、3 个新作者 section**。d `2500dc34／36ca8c91` 修正 Voxt-68 的空读取边界、`focus=nil` 不 settle、deep 对准舞台与 drawer 门，`8632c87e` 把 Voxt-69 的整库快照改为同一数据库从 5/5 snapshot 到 verified export；全部只算未审材料，Voxt-68／69 不提前关闭。k2 `6492ddcf／fb50a4d5／980b0624` 的 ML 33 candidates、confidence、选择／重计算动画与逐层 KV slot reuse 只算未审内容，无新作者报告 section，不发章 verdict。
- d 的非视觉 **20/20**、30 个 beat phase＋12 drawer 状态、Voxt-69 的 20 相位状态和 k2 新章均不转成协调分，ML 30 保持 **190/192 NO-GO**。三份 d 报告已各追加一次到 journal；范围 `git diff --check` 通过，`src/pages/ch` 与 `src/components/viz` 零 diff。
- 超龄 d #31166 已 why→stop 并清旧锁，02:32 新线自动接续；k1／k2 未超龄且活跃。d 收尾当前 **Voxt-70** 后续 **71→72**，k1 续 **Omni-73**，k2 收尾当前 ML 33 单元后回 **ML-78→80**，不再续写 ML 33，三线不等审。
- upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1616**，最大差距仍为 **CH-01／CH-41**；最新已处理全书报告 `voxt-1205-2217` 的 P0 为 **4**。最新已完成回归 `d668149` 仍只有两个 `(exit 13)`，没有布局失败行；后台新回归未完毕，不采用。
- 无 PPID-1 Chrome，活跃写线／回归浏览器与 server 保留；扫描 **38 个**旧工作树，删除 **0**。内存空闲 **56%**、主盘可用 **228 GiB**、`hmz-work` **53 GiB**，主 checkout **53 条** dirty 保留。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归、辅助技术或主人验收。

## 作者材料归并与写线接续：d `2204d669`、k2 `5d945b07…822c6b66`（2026-12-06 02:02）

- `review-pending`、`quality-pending`、`hmz-failed` 均为空，本轮无 queued head、无新固定 verdict；新增／关闭 finding 均为 **0**。逐行复算总账保持 **318 项：133 开放（P0 9／P1 61／P2 63）、3 STALE、182 关闭**，ID 无重复。
- 最终 fetch 至 `origin/tutorials=822c6b66`，`2467225e..822c6b66` 共 **4 个提交、1 个更新作者 section**。d `2204d669` 的 Ch.17 Step 2 完整复制触发与剪贴板范围只算 **Voxt-68 未审材料**；k2 `5d945b07／499313f5／822c6b66` 的 ML 33 block-diffusion 新章只算未审内容，三次提交均未附新的作者报告 section。d 的非视觉 **20/20**、6 runs／12 状态与 k2 新章均不转成协调分，Voxt-68、ML-107 不提前关闭，ML 30 保持 **190/192 NO-GO**。
- 范围 `git diff --check` 通过，`src/pages/ch` 与 `src/components/viz` 零 diff。超龄 k2 #31164、k1 #31153 已 why→stop；k1 旧树 **8 个** dirty 保留，k2 旧目录由 runner 回收且三个 ML 33 提交均已入 origin。02:01 新 k1／k2 自动接续，d 未超龄且活跃。
- d 收尾后续 **Voxt-69→72**，k1 续 **Omni-73**，k2 回 **ML-78→80 中尚无未审修复的最老一项**，不再续写 ML 33；已推 ML 33 保留待审，不删除、不返工，不等审。
- upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1610**，最大差距仍为 **CH-01／CH-41**。停止已停止 k2 留下的无连接 **4744** server，d 的活跃 server 保留，无 PPID-1 Chrome；内存空闲 **62%**、主盘可用 **229 GiB**、`hmz-work` **53 GiB**，主 checkout **53 条** dirty 保留。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归、辅助技术或主人验收。

## 固定复审：d `12a856c2` · Voxt-67 关闭（2026-12-06 01:52）

- 固定 queued head `12a856c294ecf1a214c7bd2d81828ea2668d5ecd`，包含 `af0483e4`。**Voxt-67 关闭，Voxt 26 Step 2 定点 GO：易读 R1–R6 12/12、原十二项 24/24、冷读洞 0，新增 finding 0；不扩为全章 GO。**后续 `c472ac69`、`2467225e` 与活跃 dirty 不继承 verdict。
- 独立探针覆盖英中桌面、中文 390 px × direct／previous，共 **6 entries、36 相位状态、failures=[]**，最低可见 SVG 字号 **10.141852678571428 CSS px**；同一内存 `keepAudio` 完成 `true→false`，同一数据库 `mainLanguage` 节点完成外部 `"en"`→下一次保存写回 `"zh"`。主线程实读双语桌面／手机和双入口代表图。build、transcript、readability、正确 BOOK scope 的 deep-check、zh-check、mobile 与 diff check 全过；transcript SHA-256 与 pinned 一致。证据 `state/coord-1206-0141-12a8/fixed-review.md`。
- 最终 fetch 至 `origin/tutorials=2467225ebb05`，`12a856c2..origin/tutorials` 共 **2 个提交、2 个作者 section**：k2 `c472ac69` 只算 **ML-107 未审材料**，d `2467225e` 只算 **Voxt-68 未审材料**；作者自评不转成协调分，不提前关闭、不改 **190/192**。已审 d 行出队，三个 pending 均为空，journal 的重复 ML-106 空标题已去除。
- 逐行复算总账为 **318 项：133 开放（P0 9／P1 61／P2 63）、3 STALE、182 关闭**，ID 无重复；Voxt 表为 **26 开放（P0 7／P1 18／P2 1）、47 关闭**。本轮新增 **0**、关闭 **1 个 P1**。
- d 接 **Voxt-69→72**，k1 续 **Omni-73**，k2 收尾后回 **ML-78→80** 并避开已推 ML-106／107。k2 虽超过 50 分钟，但 01:50 仍更新报告，未确认卡死，本轮不停线。
- upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1606**，最大差距仍为 **CH-01／CH-41**；最新已处理全书报告 `voxt-1205-2217` 的 P0 为 **4**。36 个超三小时 `ls-*` 工作树均保留（35 dirty，另一个有 3 个未推提交），删除 0；4797 snapshot server 已停，无 PPID-1 Chrome。内存空闲 **59%**、主盘可用 **227 GiB**、`hmz-work` **52 GiB**，主 checkout **53 条** dirty 保留。未跑真实 Voxt／数据库写操作／模型／GPU／benchmark／CI／全站回归／辅助技术或主人验收。

## 作者材料归并与超龄写线接续：k1 `6955acaf`、d `e17d1508…4c16c687`（2026-12-06 01:16）

- `review-pending`、`quality-pending`、`hmz-failed` 均为空，本轮无 queued head、无新固定 verdict；新增／关闭 finding 均为 **0**。结构化总账逐行复算保持 **318 项：134 开放（P0 9／P1 62／P2 63）、3 STALE、181 关闭**，ID 无重复。
- 冻结前最终 fetch 至 `origin/tutorials=af0483e4`，`3b4b76e7..origin/tutorials` 共 **5 个提交、5 个作者 section**：k1 `6955acaf` 的 Omni 01 新 Step 7 只算 **Omni-73 未审材料**；d `e17d1508／d6681495／4c16c687` 的三轮后续只算 **Voxt-66 未审材料**，`af0483e4` 只算 **Voxt-67 未审材料**。k1 作者自评 R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十个非视觉项 **20/20**，#4／#5 unrun；这些和 d 的 24 状态 `ALL PASS` 都不转成协调分，相关 finding 不关闭。
- 范围 `git diff --check` 通过，`src/pages/ch` 与 `src/components/viz` 零 diff。upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1602**，最大差距仍为 **CH-01／CH-41**；最新已处理整本书审查仍为 `voxt-1205-2217`。
- 超龄 d #31131、k1 #31137 已 why→stop；k1 旧树 **7 个** dirty 保留，d 的已推干净树由 runner 回收，01:12 新线自动接续。k2 的 `41ecaccb` 尚未进入 origin，quality 的 Omni 报告也未入队，均不提前采用。d 的 `af0483e4` 只算 Voxt-67 未审材料，续 **Voxt-68→72**，k1 续 **Omni-73 最老未覆盖缺口**，k2 收尾后接 **ML-107→ML-78→80**。
- 最新全站回归 `d668149` 的 build／deep-check 通过，英中 mobile 都在 `page.evaluate` 以 unsettled await `exit 13` 结束，没有布局失败行；本轮不据此派教程返工或改 verdict，也未重跑全站。
- 扫描 **87 个**超过三小时的旧工作树，均有 dirty、未推 head 或活跃引用，删除 **0**。停止旧 k1 的无连接 server PID `46562`，三条有活动连接的 server 保留；无 PPID-1 headless Chrome。内存空闲 **58%**、主盘可用 **230 GiB**，主 checkout **53 条** dirty 保留。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归、辅助技术或主人验收。

## 作者材料归并与 k2 恢复：d `9db48641…3b4b76e7`（2026-12-06 00:54）

- `review-pending`、`quality-pending`、`hmz-failed` 均为空，本轮无 queued head、无新固定 verdict；新增／关闭 finding 均为 **0**。结构化总账逐行复算保持 **318 项：134 开放（P0 9／P1 62／P2 63）、3 STALE、181 关闭**，ID 无重复；其中 CH-14／15 仍只作并入项计数。
- `f33f63d7..origin/tutorials` 共 **3 个提交、2 个作者 section**：`9db48641／26212612` 修正 Voxt-65 的模型文件计数与语音服务器初始状态，`3b4b76e7` 修正 Voxt-66 的 LogText 隐私反例。全部只算 **Voxt-65／66 未审材料**，不提前关闭，不把作者 DOM／mobile／文本自评转成协调分。
- 范围 `git diff --check` 通过，`src/pages/ch` 零 diff。upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1597**，最大差距仍为 **CH-01／CH-41**；最新已处理整本书审查 `voxt-1205-2217` 的 P0 为 **4**。
- 按主人已定的模型调整，旧 `state/pause-k2` 已改名为 `state/pause-k2.done-1206`；k2 后续恢复 Kimi K3.1，接 **ML-106 Step 6→ML-107**。d 续 **Voxt-67→72**，k1 续 **Omni-73 最老未覆盖缺口**。k1／d 锁龄约 42 分钟，quality #31159 于 00:40 开始，均未超龄、未停止。
- 扫描 **35 个**超过三小时的旧工作树：34 个有 dirty／活跃进程；唯一干净的 `ls-d-1203-091411` 仍有 3 个未推且未包含于当前 origin 的提交，全部保留，删除 **0**。三条 Astro server 都有活动连接，保留；无 PPID-1 headless Chrome。内存空闲 **60%**、主盘可用 **229 GiB**，主 checkout **53 条** dirty 保留。
- 最新全站回归 `eb39691` 仍只有两个 `(exit 13)`，没有布局失败行，不据此改教程 verdict。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归、辅助技术或主人验收。

## 作者材料归并与超龄写线清理：k1 `265efc64`、d `40a13509…f33f63d7`（2026-12-06 00:14）

- `review-pending` 与 `quality-pending` 均为空，本轮无 queued head、无新固定 verdict；新增／关闭 finding 均为 **0**。表格逐行复算总账保持 **318 项：134 开放（P0 9／P1 62／P2 63）、3 STALE、181 关闭**，ID 无重复。
- `2b4c5d74..f33f63d7` 共 **5 个提交、4 个新作者 section**。k1 `265efc64` 给 Omni 01 新增保存 `_result` 的 Step 17，只算 **Omni-73 未审材料**；d `40a13509／2d7eaed4` 收尾 Voxt-63 的例型和术语，`eb396912／f33f63d7` 修正 Voxt-64 的 1.6 秒、显式时间跳变与七相焦点框，四项均不提前关闭。作者文本分、DOM 矩阵和机械门不转成协调分。
- 范围 `git diff --check` 通过，`src/pages/ch` 零 diff。upstream 仍为 `ca3ed927`，upstream-only/origin-only **0/1594**，最大差距仍为 **CH-01／CH-41**；最新已处理整本书审查 `voxt-1205-2217` 的 P0 为 **4**。
- 超龄 d #31118、k1 #31121 已分别 why→stop→清旧锁，why 存于 `state/coord-d-31118-why.json` 与 `state/coord-k1-31121-why.json`；两边 dirty 全部保留，不搬写。另停掉已停止 #31110 留下的 PPID-1 k1 进程树，消除双线重叠；00:11 自动接续的新 d／k1 各一条，保持活跃。d 接 **Voxt-65→66**，k1 续 **Omni-73 最老未覆盖缺口**并避开新 Step 17，k2 继续 pause，恢复后接 **ML-106 Step 6→ML-107**。
- 清理三条已停止工作树的 Astro server 与一个 PPID-1 Chrome，删除对应 `cdp-mojk80`；`ls-view:4322` 有活动连接，保留。旧工作树删除 **0**，主 checkout **53 条** dirty 保留。
- 最新全站回归 `eb39691` 仍只有两个 `(exit 13)`，没有布局失败行，不据此改教程 verdict；本轮未跑固定 EVAL 或全站回归。

## 作者材料归并：d `1e1f42e7／529fadc3／b03a2dff／2b4c5d74`；k2 quota 解阻（2026-12-05 23:32）

- `review-pending` 与 `quality-pending` 均为空，本轮无 queued head、无新固定 verdict；新增／关闭 finding 均为 **0**。总账保持 **318 项：134 开放（P0 9／P1 62／P2 63）、3 STALE、181 关闭**。
- d 的四个新提交只登记为未审材料：`1e1f42e7／529fadc3` 修正 Voxt-73 的两条停止路径与计划口径，`b03a2dff` 把 Voxt-63 的 Step 3 改为新的 Rewrite 后台例，`2b4c5d74` 收尾类型门版本桥、Step 4 新例与评分卡。**Voxt-73／63 不提前关闭**，Voxt 28 Step 1 的定点 NO-GO 和其他章分不倒改；作者 build／transcript／mobile 等自评不转成协调分。
- `23badb55..2b4c5d74` 的 `git diff --check` 通过，第 1 本受保护路径零 diff。没有新 k1／k2 教程提交可归并；journal 已含 Voxt-73 报告，Voxt-63 及其收尾 section 从最终 Git 各补收一次。
- k2 #31120 已连续三次在 actor 启动阶段因 MiniMax quota `HarnessThrottled` 失败，23:32 已 why→stop 并 `touch state/pause-k2`，避免继续空重试；对应 `hmz-failed` 行核销。恢复后下一单元仍为 **ML-106 Step 6 → ML-107**，不把它记成教程 verdict。k1／d 锁龄未超线，未停线。
- upstream 无新增（`ca3ed927`），upstream-only/origin-only **0/1589**；最大差距仍为 **CH-01／CH-41**。最新已处理整本书审查 `voxt-1205-2217` 的 P0 为 **4**。
- 全站回归在 `b03a2dff` 的 build／deep-check 通过，英中 mobile 都在 `page.evaluate` 以 unsettled await `exit 13` 结束，没有布局失败行；本轮不把它写成教程布局 verdict，也未重跑全站。内存空闲 **59%**、磁盘可用 **229 GiB**；停止两个无连接 PPID-1 dev server，主 checkout **53 条** dirty 不动。**32 个**超 3 小时工作树均有 dirty 或未推 head，删除 **0**；活跃浏览器与 server 不动。

## 固定复审：d `cef83e5c` · Voxt 28 Step 1 NO-GO（2026-12-05 23:10）

- 固定 `cef83e5c170a4cffc9a5546a1b4137569e231148`，处理 d 最新且唯一的 queued head。独立核对 pinned 公开源码发现：手动 `Manager.Stop`（`manager.go:278-284`）和结束词计时（`run_listen.go:305-308`）都调用同一个 `stopRecording`，流式路径在 `:104` 绑定 `word = r.endWord()`，Final 在 `:542` 无条件执行 `withoutEndWord(..., word)`。因此本章 Step 1 的「按停止键留下 over，自动停止才去掉」在 ARIA、桌面和手机舞台上均不成立，**Step 1 定点 NO-GO**，新增 **Voxt-73（P0）**，关闭 **0**。
- 下一单元先修 **Voxt-73**：改成两条路径最终都去词，或只比较手动／自动停止而不再比较最终文本；同步舞台、ARIA、双语 deep、transcript 与评分卡。随后回 **Voxt-63→66**。queued 行已出队，作者四步自评不转成协调分，其他三步不发 verdict。
- 逐行复算总账为 **318 项：134 开放（P0 9／P1 62／P2 63）、3 STALE、181 关闭**，ID 无重复；Voxt 表为 **27 开放（P0 7／P1 19／P2 1）、46 关闭**。P0 已由当前源码直接证明，未继续跑全章 EVAL、真实 Voxt／音频／模型／GPU／CI／全站回归或主人验收。证据见 `state/coord-1205-2301-23ba/voxt28-fixed-review.md`。k2 第二次 quota 失败后排 **23:20:42** 再试，d 排 **23:12:09**，均不计教程 verdict；k1 活跃。

## 作者材料归并：k1 `23badb55`、k2 `c51cc0ea`、d `cef83e5c`（2026-12-05 23:06）

- 本轮开始时三个 pending 均为空，没有 queued head 可固定复审；新增／关闭 finding 均为 **0**，不发新 verdict。逐行复算总账保持 **317 项：133 开放（P0 8／P1 62／P2 63）、3 STALE、181 关闭**，ID 无重复。
- `974eca19..23badb55` 的 **3 个提交**只登记为未审材料：k1 给 Omni 01 新增反序关闭 Step 11，k2 修 ML-106 Step 4 的热点专家等待，d 新增 Voxt 28「说一句就停」草稿。另补收此前漏归并的 k1 `3746a4f4` 配置解析 Step 2 section，合计 **4 个作者 section**；Omni-73、ML-106／107 与 Voxt-63～72 不提前关闭，作者自评不转成协调分。范围 `git diff --check` 通过，第 1 本受保护路径零 diff。
- 超龄 k1 #31110、k2 #31113 已 why→stop。k1 于 **23:02:04** 自动接续；k2 的自动重试 #31120 在 **23:04:37** 因 MiniMax quota 失败，已排 **23:09:39** 再试；d 在 **23:07:08** 因 reviewer 输出不符合 Review schema 失败，已排 **23:12:09** 再试。两者工作树均已回收，失败行核销且不计教程 verdict；旧 k2 工作树的 **6 个**后续 dirty 保留。
- 下一单元：k1 续 **Omni-73 最老未覆盖缺口**，避开已推 Step 2／11；k2 续 **ML-106 Step 6 → ML-107**；d 依次修 **Voxt-63→64→65→66**，随后 67→72，三线不等审。upstream 无新增，最大差距仍为 **CH-01／CH-41**。
- wrapper 两次累计 report 重复追加已剔除，只保留四个作者 section 和协调记录。已停止两个旧 server 与一个 PPID-1 Chrome；主 checkout **53 条** dirty 不动，未提交或推送教程。本轮未跑固定 EVAL、真实 app／模型／GPU／benchmark／CI／全站回归或主人验收。

## 质量报告入库：Voxt `voxt-1205-2217`（2026-12-05 22:23）

- 报告固定 `26be62c3e352cbe04f2b2e8fe3b8940c8cf3bc3e`，原有 **26 项（P0 4／P1 13／P2 9）**。本轮按上限入库 **10 项（P0 4／P1 6）**，登记为 **Voxt-63～72**；其余 **P1 7／P2 9** 留在原报告，未提前关闭，后续继续去重入库。
- 协调逐项复核四个 P0 的当前源码：Ch.1 Step 2 的成功 Transcribe 与 Step 3 的 Background 资格冲突；Ch.24 的 `quietMin` 把索引 7→23 的 **1.6 s** 归一化成 **5 min**；Ch.11 首相同时显示 `0 B / 0 files` 和 `1 ASR process`，同一 job 又漏计 VAD 2 文件；Ch.16 的 zip 包含日志，`LogText=true` 反驳无条件的 `no words you said`。当前 `origin/tutorials=974eca19` 仍支持这四项。报告截图目录已不存在，本轮只采用可重读的 transcript、组件、deep、MDX 与报告中的 DOM／几何结论，不声称实读这些缺失截图。
- 六个 P1 也由报告基准源码复核：设置页对象不变值、成功读取后仍走复制 fallback、整库快照后文件数误增、同签名主路径仍把 folder pick 画成必经、会议 off-mic 暂停／恢复／清零没有对象状态、未执行的人工清单却全部打勾。它们与既有 Voxt-04／57～62 不重复。
- EVAL 只新增本批支持的 **八条**执行门：跨步动作资格、同一时间戳计数、依赖闭包完成条件、诊断包隐私反例、证据图标执行记录、互斥路径、计数生产阶段、承载对象状态迁移。其余建议留给对应 finding 入库时再议；备份为 `state/quality/EVAL.md.before-voxt-1205-2217`。
- 新增 **10**、关闭 **0**；逐行复算总账为 **317 项：133 开放（P0 8／P1 62／P2 63）、3 STALE、181 关闭**，ID 无重复。Voxt 表为 **26 开放（P0 6／P1 19／P2 1）、46 关闭**。本轮不发固定章 verdict，作者自评与后续提交不改旧分。
- `1e03aa7f..974eca19` 的 d 两个提交只登记为未审材料：`0bef4320` 修正 Ch.4 测量归因与 Ch.16 规则，`974eca19` 补短录音词典 prefill；Voxt-61／62 不提前关闭。d #31077 已 why→stop，旧工作树干净并保留；中台于 **22:22:21** 自动接续。d 下一单元先修 **Voxt-63→64→65→66**，k1／k2 方向不变，三线不等审。
- upstream 无新增，最大 upstream 差距仍为 **CH-01／CH-41**；最新已处理整本书审查改为 `voxt-1205-2217`，其 **P0 为 4**。主 checkout **53 条**既有 dirty 不动，协调人未提交或推送教程。

## 作者材料归并：k1 `56ffa351`、k2 `26be62c3`、d `1e03aa7f`（2026-12-05 22:02）

- 三个 pending 均为空，本轮无 queued head、无新固定 verdict；新增和关闭 finding 均为 **0**。总账保持 **307 项：123 开放（P0 4／P1 56／P2 63）、3 STALE、181 关闭**。`662061a9..1e03aa7f` 的 **7 个提交**只登记为未审材料，范围 diff check 通过，第 1 本受保护路径零 diff。
- k1 的 Omni 01 新 Step 10、k2 的 ML 29 pinned 出处和 d 对 **Voxt-57／58／59／60／61／62** 的返工均待以后 queued head 固定复审；作者自评不销项、不改旧分。d 的四个教程提交是 `d24fb384／d626594c／396f2830／7427a8b7`，`1e03aa7f` 为同轮报告。
- 超龄 k1 #31105、k2 #31102 已 why→stop，旧 dirty 全保留；k2 #31113 已自动接续，d #31077 保持活跃。下一单元分别为 Omni-73 最老未覆盖缺口、ML-106→107、Voxt 下一合格单元，不等审。
- upstream 无新增，最大差距仍为 **CH-01／CH-41**；最新已处理整本书审查仍为 `voxt-1201-0521`，**P0 0**。本轮未把未入队 quality 结果转入台账。

## 固定复审：d `b86a45e1`；Voxt 04 Step 6 NO-GO（2026-12-05）

- [x] [d] queued head 固定为 `b86a45e122edc4d71aa9ef8d57be8e20c4b897a6`，在干净 `git archive` 快照复审。范围为 Voxt Ch.4 Step 6 的 preview／Final 复用与 Ch.16 覆盖矩阵，共 7 文件、+75/-28；后续 k2 `8abcd77f／47a24649／0f7a6924／870a12b5／e1e2b54b` 与 k1 `3746a4f4` 只登记为未审作者材料，不继承 verdict。
- **Voxt 04 当前八步完整 EVAL 190/192 NO-GO，Step 6 为 22/24。** R1–R5 **79/80**、机制 R6 **15/16**、易读 **94/96**、原十个非视觉项 **158/160**、原 #4/#5 **32/32**。新增 **Voxt-61／62**，关闭 **0**；其他七步不补发新固定分。Step 6 的原 #6／#10 各扣 1：93 段汇总测量不能充当同一段 3 秒输入的 before/after，复用机制和 PR 落点也有事实错误。
- **Voxt-61（P1）：3 秒示例把没有的复用画成全部保留。** PR #4589 明确：不到 8 秒没有完整 encoder window，只有 preview text guess 和词典 prefill 有帮助；Final 仍需权威 decode。固定舞台却写 `the preview's 3 s is kept, not decoded again`／「这里没有新声音要解码」，deep 也写保留整段三秒。应改成预览文字作为待验证猜测，仍可能重解码；不要用整段音频／KV 全复用的机制。
- **Voxt-62（P1）：535→290 ms 的测量口径和 PR 落点被泛化。** PR #4589 的数字是 M4、1.7B 8-bit＋DFlash、93 段 2–38 秒、无词典、guess＋reuse 的 Final 均值，不是任意 3 秒录音的通用结果；Ch.16 却把实际数字来源 #4589 留在 named only，把 #4650／#4707 标为 shown。PR #4707 明确只优化 realtime Segment Finalization，默认 authoritative HTTP Final 不变。同步修正 Ch.4 舞台／caption／ARIA／双语 deep、Ch.16 shown 映射和计数；不要把 Segment Final 当成默认 Final 的改动。
- **固定证据与探针纠正**：95 页 build、两章 readability、Ch.4 deep-check、`voxt-perf-check`（127 constants、0 failures）、范围 diff check、正确 BASE 的 Ch.4 zh-check、英文全章及中文 Step 6 三宽度 mobile 均通过。两章 transcript 各跑两次，before／first／second SHA-256 完全相同且未改 pinned 文件。修正审计器后，**8 entries × 3 phases＝24 states，failures=[]**，所有 drawer 可开，无 page／SVG overflow，最低约 11 CSS px；先前缺末相、小字和 drawer 关闭均为探针伪影，不立项。
- **总账与队列**：新增 **2 个 P1**、关闭 **0**；逐行复算 **307 项：123 开放（P0 4／P1 56／P2 63）、3 STALE、181 关闭**，ID 无重复。已审 `b86a45e1` 出队，`review-pending`／`quality-pending` 为空。d 下一单元先修 **Voxt-61→Voxt-62**，再回原 Voxt-57→60；k1／k2 方向不变，三线不等审。d 20:25 报告已在 journal，不重复归并。
- **写线与资源**：两个 12-04 rc=1 失败行已有完整 journal 和后续成功提交，从 `hmz-failed` 核销，dirty 树全保留。d 的 #31109 已核查；#31077 因 reviewer 输出尾逗号导致 JSON 无效，已排 21:33:30 自动重试，不计教程硬门失败。旧 k1 PID 11938 已自行退出，未停新线。`origin/tutorials=3746a4f4`，upstream-only/origin-only **0/1571**；主 checkout 53 条 dirty 不动。协调人未提交或推送教程。代表图 `state/coord-1205-2051-b86a/shots/en-desktop-direct-p6.png`。独立 reviewer 因 API key 未运行，不声称独立冷读 GO；未跑真实 app／模型／GPU／benchmark／CI／全站回归或主人验收。

## 固定复审：Omni 01／02、Voxt 09／11／24、ML 29／30（2026-12-05）

- [x] [k1／d／k2] 已审八行 queued commits 固定在 k1 `adfa96fa5b504845d7de98b43d2f6700b691422b`、d `3599cbd44e869e932a54f564bbe8c7e93336651e`、k2 `b8283754efd904e6c5b4c9bd0a231a07d9b331ab`，统一使用干净快照 `b8283754`。后续提交和活跃 dirty 不继承 verdict。
- **k1 本轮目标范围 GO，不扩为整章 GO**：Omni 01 Steps 5／6／7／9／10／11 与 Omni 02 Step 5 通过独立冷读；Omni-73 保持开放，新增 finding **0**。Omni 02 Step 5 的唯一审计失败来自隐藏 KaTeX MathML，实测 `bodyOverflow=0`、`pageOverflow=0`、`tableOverflow=[0]`、`formulaOverflow=[]`，不立项。
- **d 三项 NO-GO**：Voxt 09 新增 Step 9 为 **22/24**，旧九步评分保留为历史，当前十步章不补发其他九步分数；Voxt 11 当前六步 **142/144 NO-GO**，历史 **143/144** 基线保留；Voxt 24 四步 **95/96 NO-GO**。新增 **Voxt-57／58／59／60**，分别记录 Clear history 成功／失败语义冲突、Step 9 文字碰撞、Ch.11 Step 6 桌面 **9.493359375 CSS px** 小字，以及 Ch.24 Step 4 把 250 ms 持续语音画成 300 ms 的时间账冲突。
- **k2 两项 NO-GO**：ML 29 六步 **142/144**，新增 **ML-105／106**，补 All-to-All 的 dispatch／combine 对应和热门专家导致其他卡等待的反例；来源为 zero-to-sglang `bcf0cd82` Part III 第 4 章第 122、124–130 行。ML 30 八步 **190/192**，新增 **ML-107**：Steps 7／8 英文桌面最低 **8.390078125／9.588660714285714 CSS px**。`loops` 探针边界与采集 timeout 未计作教程内容缺陷。
- **固定证据**：94 页 build；七章 scoped diff、第 1 本受保护路径、transcript、readability、deep-check、zh-check、英中 mobile 均通过。Omni 审计 **98 entries／264 舞台＋56 deep 状态／222 次机制转变**，ML **196／408＋112／294**，Voxt **84／150＋48／120**。queued-span `git diff --check` 另在 `src/components/ml-sys/DpAttentionLoadBalance.svelte:168` 报 trailing whitespace，只登记为队列范围机械项，不扩大上述固定 verdict。
- **总账与评分卡**：新增 **7** 项、关闭 **0** 项；逐行复算 **305 项：121 开放（P0 4／P1 54／P2 63）、3 STALE、181 关闭**，ID 无重复。五张评分卡采用追加方式：Voxt 09／11 各追加协调复审，新建 Voxt 24、ML 29、ML 30 评分卡；作者自评和历史固定分均未删除。
- **队列、journal 与分工**：八个已审 `review-pending` 行已出队，只保留 d 后续未审 `b86a45e122edc4d71aa9ef8d57be8e20c4b897a6`；`quality-pending` 为空。`hmz-failed` 删除十六条路径已不存在的记录，保留 `ls-k1-1203-225000` 与 `ls-k2-1203-234600`；六条 rc=2 是「run in a clone」wrapper 失败，不计教程 verdict。全部 **677** 个作者报告 block 已在 journal，本轮不重复归并，只追加本协调记录。k1 续 Omni-73 最老合格缺口；k2 依次修 ML-105→106→107 后回 ML-78→80；d 依次修 Voxt-57→58→59→60，再回计划内下一合格单元，三线不等审。
- **refs、工作树与资源**：当前本地 `origin/tutorials=870a12b56de2600fbdca241480110ac0722bd691`、`upstream/main=ca3ed927b84244c24232893b7e65a444f3d357f6`，upstream-only/origin-only **0/1569**。主 checkout 保持 `ef9b2bf3`、**53 条**既有 dirty，未 pull／reset／clean／提交。保留的 k1 工作树有 **8 条** dirty、behind 2、未推 0，k2 有 **6 条** dirty、未推 0；活跃写线未动。协调人未提交或推送教程，未访问原英文仓库。自有 4780 server PID `15336` 已停止，无 PPID-1 headless Chrome；代表图 `state/coord-1205-1946-b828/voxt-audit/history-retry-retention-s9-en-desktop-direct-p5.png` 已实读。
- **边界**：本轮未跑真实 Voxt、SGLang-Omni、模型、训练、GPU、benchmark、CI、全站回归、辅助技术或主人最终验收。
- **journal 完整性**：原有 **21,058,380 bytes** 逐字节保留，追加 **3,951 bytes** 后为 **21,062,331 bytes**，SHA-256 `a637c9c3e76cf7aa14011929cfeb86617b48d13b3015b2a68da3077734c387a1`；修改前备份 `state/coord-1205-1946-b828/journal-before.md`，SHA-256 仍为 `280b69c08f6b221992d1192b1a3b283267de94626b54b8d5ce1ca31abe70facb`。

## 写线解阻：k1／k2 自动重接（2026-12-03 18:03）

- `review-pending`、`hmz-failed` 与 `quality-pending` 均为空，`origin/tutorials` 仍为 `5ff429fd0cb1`，本轮没有 queued head、新提交或新作者报告可复审；新增、关闭 finding 均为 **0**。逐行总账保持 **298 项：114 开放（P0 4／P1 49／P2 61）、3 STALE、181 关闭**，ID 无重复。固定 Voxt 08 **215/216 GO**、ML 21 **139/144 NO-GO**、Omni 02 Step 2 **24/24 GO** 不变。
- 锁龄约 50 分钟的 k1 run `30096`、k2 run `30095` 已执行 why→stop；旧工作树分别保留 **7 个**和 **5 个** dirty，不搬写、不清理。自动接续 k1 `30105`、k2 `30103` 已于 18:01:34／35 从 `5ff429fd` 的干净工作树活跃，新锁保留；d `30099` 未干预。三线继续各自可编辑单元，不等审。
- `upstream/main=ca3ed927b842`，upstream-only/origin-only **0/1482**，无新上游提交。最大差距仍是 **CH-01 中文 Ch.03 全章机制动画**与 **CH-41 Ch.10 Step 3 完整 admission 预算**。最新已处理整本书审查仍为 `voxt-1201-0521`，**P0 0**；quality 的未入队报告不替换该口径。

## 作者材料归并：k2 `5ff429fd`；ML 26 报告入册（2026-12-03 17:54）

- `review-pending`、`hmz-failed` 与 `quality-pending` 均为空，本轮没有 queued head 可固定复审；新增、关闭 finding 均为 **0**，作者定点满分不转为协调 verdict。逐行总账保持 **298 项：114 开放（P0 4／P1 49／P2 61）、3 STALE、181 关闭**，ID 无重复。固定 `f7238725` 的 Voxt 08 九步 **215/216 GO** 不变。
- `dfc5f6b5..5ff429fd` 共 **2 个提交、2 文件 +34/-1**：`61c4a2dd` 提高 ML 26 桌面字号，`5ff429fd` 补七步作者报告。归并其中 **1 个新 section**，不据作者自评销项；后续报告须随教程改动同批提交，不再单开只有记录的提交。范围 diff check 通过，第 1 本受保护英文零 diff。
- `origin/tutorials=5ff429fd0cb1`、`upstream/main=ca3ed927b842`，upstream-only/origin-only **0/1482**。upstream 无新提交；当前 `KVCache.svelte` 的中文 `motion` 仍把 duration 置零，`Engine.svelte` 仍只写 `room ✓ · 2 pages taken now`，最大差距仍是 **CH-01／CH-41**。最新已处理整本书审查仍为 `voxt-1201-0521`，**P0 0**；quality 的已提交但未入队报告不替换该口径。

## 作者材料归并：k2 `dfc5f6b5`；d 超龄接续（2026-12-03 17:34）

- `review-pending`、`hmz-failed` 与 `quality-pending` 均为空，本轮没有 queued head 可固定复审；新增、关闭 finding 均为 **0**，不采用作者自评或未入队 quality 草稿销项。逐行总账保持 **298 项：114 开放（P0 4／P1 49／P2 61）、3 STALE、181 关闭**，ID 无重复。固定 `f7238725` 的 Voxt 08 九步 **215/216 GO** 不变。
- k2 新增 `3ed1c510／d52d870b／c1d6f56c／dfc5f6b5` 四个 ML 26 提交，六文件 **+77/-58**；`.bot/out/report.md` 没有新 section，只登记为未审材料。超龄 d run `30088` 已执行 why→stop→清锁，旧工作树的 **4 个 Voxt Ch.10 dirty** 保留；自动接续 run `30099` 活跃，不改写固定 verdict。
- `origin/tutorials=dfc5f6b5e912`、`upstream/main=ca3ed927b842`，upstream-only/origin-only **0/1480**；`b348936a..dfc5f6b5` diff check 通过，第 1 本受保护英文零 diff。upstream 无新提交，本轮没有新增对照 finding，最大差距仍是 **CH-01 中文 Ch.03 全章机制动画**与 **CH-41 Ch.10 Step 3 完整 admission 预算**。最新已处理整本书审查仍为 `voxt-1201-0521`，**P0 0**；本次 quality 报告未入队，不替换该口径。

## 作者材料归并：k2 `357dfcf9`；d／quality 断线重试（2026-12-03 16:33）

- `review-pending` 与 `quality-pending` 均为空，本轮没有 queued head 可固定复审；新增、关闭 finding 均为 **0**，不采用作者自评或失败轮截获摘要销项。逐行总账保持 **298 项：114 开放（P0 4／P1 49／P2 61）、3 STALE、181 关闭**，ID 无重复。固定 `f7238725` 的 Voxt 08 九步 **215/216 GO** 不变。
- k2 `357dfcf9` 只在 ML 25 补 reward mean 分母，六文件 **+204/-7**，没有对应新报告 section，只登记为未审材料。d run `30088` 和 quality run `30089` 均为 OpenCode 断线后的 `HarnessDropped`；d 无新提交，quality 未入队且工作树已回收，其报告与 P0 数不进入台账。两条失败均已有自动重试，不改写固定 verdict。
- `origin/tutorials=357dfcf93d0d`、`upstream/main=ca3ed927b842`，upstream-only/origin-only **0/1464**；`41219cef..357dfcf9` diff check 通过，第 1 本受保护英文零 diff。upstream 无新提交，本轮没有新增对照 finding，最大差距仍是 **CH-01 中文 Ch.03 全章机制动画**与 **CH-41 Ch.10 Step 3 完整 admission 预算**。最新已处理整本书审查仍为 `voxt-1201-0521`，**P0 0**；本次 ML 报告未入队，不替换该口径。

## 固定复审：d `f7238725`；Voxt-56 关闭（2026-12-03 15:40）

- [x] 只评 queued head `f723872567b9d744fa2de1eae57769b20952f389`（含 `fdb1e34a／5f9ca586`）的干净快照，排除后续 `2a403967／f892e2c1／98d32db0` 和活跃写线；已审 d 行出队，不采用作者自评。
- **Voxt 08 当前九步完整 EVAL 215/216 GO。** R1–R5 **90/90**、机制 R6 **18/18**、易读 **108/108**、原十个非视觉项 **180/180**、原 #4/#5 **35/36**，内容洞 **0**，**Voxt-56 关闭**。Steps 1–7／9 各 **24/24**；Step 8 保持 **23/24**，其原 #4 **1/2** 非阻断。固定 `5b30adba` 的 **213/216 NO-GO** 只作历史结果。
- **来源与机械门：** pinned `sglang-omni@3a31bd72` 的术语表按 `term COLLATE NOCASE, id` 排序，语音提示另按 `UpdatedAt` 排序；Steps 5／7 台上和双语 deep 已分别使用正确顺序。固定快照通过 **85 页 build**、九步 readability、deep-check、zh-check、英文全章与中文 Steps 5／7 三宽度 mobile、增量 diff check，第 1 本受保护英文零 diff。transcript 连续两次与 pinned 逐字一致，SHA-256 `1909cab0bca5fe790a87f4ccb9bf252e48c0d542c0dc7ffae91e28a222df79f4`；独立焦点审计 **49 assertions、failures=0**，含排序与几何负控。主线程实读 Steps 5／7／9 代表图，代表图 `state/coord-1203-1535-f723/.coord/shots/s7-en-desktop-p1.png`。
- **总账：** 新增 **0**、关闭 **1 个 P1**；逐行复算 **298 项：114 开放（P0 4／P1 49／P2 61）、3 STALE、181 关闭**，ID 无重复。Voxt 表为 **10 项有效、46 项已关闭**，开放 **P0 2／P1 8／P2 0**。最大 upstream 差距仍是 **CH-01／CH-41**。
- **作者材料与后续边界：** 按最终 Git `a356c8aa1ab0` 同步 d 的 Voxt-56 复审整改 section，并归并 Ch.08 新 Steps 9／10 作者 section。后续 `98d32db0` 的十一 Step 稿和 k2 `2a403967／f892e2c1／a356c8aa` 的 ML 25 只算未审材料，不继承本九步 verdict，也不自行关闭 finding。
- **refs、分工与资源：** `origin/tutorials=a356c8aa1ab0`、`upstream/main=ca3ed927b842`，upstream-only/origin-only **0/1456**；`30874140..a356c8aa` diff check 通过，第 1 本受保护英文零 diff。d 继续计划下一单元，k1 续 Omni-73 最老未覆盖缺口，k2 收尾 ML 25 后回原方向，三线不等审；三个 pending 队列均为空。自有 4701 server 已停止，无本轮浏览器或 PPID-1 headless Chrome 残留；**97 个**超三小时旧工作树复筛，符合删除条件 **0**、删除 **0**。内存空闲 **61%**、磁盘可用 **45 GiB**、`hmz-work` **72 G**。
- **边界：** 未向任何远端推送，upstream push URL 仍为禁用值；主 checkout 保持 `ef9b2bf3`、behind **654**、**53 条**既有 dirty，未 pull／reset／clean／提交。本轮未跑真实 Voxt、SGLang-Omni、verl、模型、训练、CI、GPU、全站回归、辅助技术或主人最终验收。

## 作者材料归并：d `ba4fac51`、k1 `30874140`；超龄写线清理（2026-12-03 15:14）

- 三个 pending 队列均为空，本轮没有 queued head 可固定复审；新增、关闭 finding 均为 **0**，不采用作者自评销项。逐行总账保持 **298 项：115 开放（P0 4／P1 50／P2 61）、3 STALE、180 关闭**，ID 无重复。固定 `5b30adba` 的 Voxt 08 **213/216 NO-GO**、固定 `a5b6c66d` 的 ML 21 **139/144 NO-GO** 和 Omni 02 新 Step 2 **24/24 定点 GO** 均不变。
- 从最终 Git 归并两份作者材料：d `ba4fac51` 把既有 14:38 section 更新为 **58/58 断言、42 个机制状态、42 个 drawer 状态**；k1 `30874140` 新增 Chapter 3 Step 6 两份取消记录各自裁剪，作者矩阵 **14 entries、36 舞台＋8 deep 状态、30/30 机制转变、`failures=[]`**。它们只算未审材料，不关闭 Omni-73 或任何 Voxt finding；k2 在 `9a688367` 后没有新提交，当前 ML 24 dirty 同样未审。
- `origin/tutorials=3087414029c5`、`upstream/main=ca3ed927b842`，upstream-only/origin-only **0/1449**。`9a688367..30874140` 的 diff check 通过，第 1 本受保护英文零 diff；upstream 无新提交，本轮没有新增对照 finding，最大差距仍是 **CH-01／CH-41**。
- 超龄 d `30074`、k1 `30072`、k2 `30071` 均已执行 why→stop，旧锁由 runner 清除或替换，旧工作树 dirty 全部保留。自动接续的 d `ls-d-1203-151154`、k1 `ls-k1-1203-151229`、k2 `ls-k2-1203-151231` 活跃：d 只修 Voxt-56，k1 续 Omni-73 最老未覆盖缺口，k2 收尾 ML 24 后回 ML-78→80，三线不等审。
- 未向任何远端推送。**79 个**超三小时旧工作树均有 dirty 或未推送提交，删除 **0**；无 PPID-1 headless Chrome。主 checkout 的 **53 条**既有 dirty 未动。本轮未跑真实 Voxt、SGLang-Omni、verl、模型、训练、CI、GPU、全站回归、辅助技术或主人最终验收；全站回归 run `30080` 仍在运行，不记通过。

## 固定复审：d `5b30adba`；新增 Voxt-56（2026-12-03 14:40）

- [x] 只评 queued head `5b30adbab536744b9d80fd9d1ad60efeb4373c50`（含祖先 `5d0d9631`）的干净快照，排除后续 `9978df3f／18bf945e` 及更晚提交与活跃 dirty，不采用作者自评。`d3dbd407..5b30adba` 的增量 diff check 通过，第 1 本受保护英文零 diff；已审 d 行出队。
- **Voxt 08 当前九步完整 EVAL NO-GO：R1–R5 90/90、机制 R6 18/18、易读 108/108、原十个非视觉项 178/180、原 #4/#5 35/36、原十二项 213/216。** Steps 5／7 因原 #10 事实错误各为 **23/24**，Step 8 保持 **23/24**，其余六步 **24/24**；内容洞 **2**。固定 `d3dbd407` 的 **215/216 GO** 与 Voxt-54／55 关闭保留为历史结果，不倒改。
- **新增 Voxt-56（P1）：Steps 5／7 的 Default 术语表顺序与公开实现相反。** `sglang-omni origin/main@650fce54b909` 的 `dictionary.go:88-103` 按 `term COLLATE NOCASE, id` 排序，`session/run_listen.go:534-544` 只过滤启用项，`compose/compose.go:504-569` 保留顺序，所以应为 `MOSS-Transcribe, Priya`，不是台上和双语 deep 的 `Priya, MOSS-Transcribe`。语音提示在 `dict.go:93-106` 另按 `UpdatedAt` 排序，不能复用术语表顺序。Steps 5／7 桌面实采均与来源预期不符，代表图 `state/coord-1203-1425-5b30/.coord/s7-default/s5-en-desktop-final.png` 与 `s7-en-desktop-p1.png`。
- **机械门与冷读：** 固定快照隔离安装依赖后通过 **84 页 build**、九步 readability、deep-check、zh-check、英中全章 mobile 和中文 Step 7 三宽度 mobile。有效 transcript 连续两次与 pinned 逐字一致，SHA-256 均为 `279c1fe506bceb50af4750fadba8207e158cb230d047390a5cebe8a8c0df3ccf`；焦点审计 **37 assertions、failures=0**。主线程完成独立冷读、公开源码核对与代表实图检查；旧外链依赖造成的水合失败全部弃用。未跑真实 Voxt、模型、CI、全站回归、辅助技术或主人最终验收。
- **总账：** 新增 **1 个 P1**、关闭 **0**；逐行复算 **298 项：115 开放（P0 4／P1 50／P2 61）、3 STALE、180 关闭**，ID 无重复。Voxt-56 的返工只改 Steps 5／7 术语表、双语 deep 与来源断言，不改语音提示的独立排序。
- **后续材料：** 收尾 `origin/tutorials=9a688367`、`upstream/main=ca3ed927b842`，upstream-only/origin-only **0/1447**。k1 `9978df3f`、d `18bf945e／35f2a917／4576bbe9` 与 k2 `af96e8ca／9ea60e65／cb8bdab4／31384cf6／cbca23ba／b2eca901／57bf5c4e／9a688367` 只算未审材料；d 的 Ch.23 修正和 Step 5 修复均未形成协调 verdict。四份新作者 section 与本协调记录去重入 journal，未向任何远端推送。

## 作者材料归并：k2 ML 23 与 d `5d0d9631`；无新固定 verdict（2026-12-03 14:03）

- 三个 pending 队列均为空，本轮没有 queued head 可固定复审；新增、关闭 finding 均为 **0**，不采用作者自评销项。逐行复算 **297 项：114 开放（P0 4／P1 49／P2 61）、3 STALE、180 关闭**，ID 无重复。
- 核对 `d3dbd407..318a14d7` 的 **8 个提交**。新归并 k2 `6b9de03e／934daa07／318a14d7` 的 ML 23 后续与 d `5d0d9631` 的启用词条修正；d 的 13:56 作者 section 已入 journal，ML 23 五个提交没有新 report section。它们与此前 `7384cac0／c59e99a2／af7128ff／718cadd0` 均只算未审材料。
- 固定 `d3dbd407` 的 Voxt 08 九步 **215/216 GO**、Voxt-54／55 关闭保持不变；后续 `c59e99a2／5d0d9631` 和活跃 dirty 不继承该 verdict，也不自动重开已关闭项。若复审后续头，必须另固定干净快照，重点核对 Step 7 的启用词条、route 值、焦点和跨步计数。
- `origin/tutorials=318a14d7`、`upstream/main=ca3ed927b842`，upstream-only/origin-only **0/1434**；增量 diff check 通过，第 1 本受保护英文零 diff。最大 upstream 差距仍是 **CH-01** 与 **CH-41**。主 checkout 的 **53 条**既有 dirty 未动；本轮只清理 **9 个**确认无 owner 连接的旧 dev server，旧 dirty／unpushed 工作树删除 **0**。

## 固定复审：d `d3dbd407`；Voxt-54／55 关闭（2026-12-03 13:42）

- [x] 只评 queued head `d3dbd40733a6ade5a7234cf8354069b4a48de057` 的干净 `git archive` 快照，排除后续 `7384cac0／c59e99a2／af7128ff／718cadd0` 与活跃 dirty，不采用作者自评销项。`38f25e75..d3dbd407` 的增量 diff check 通过，第 1 本受保护英文零 diff。
- **Voxt 08 当前九步完整 EVAL GO：R1–R5 90/90、机制 R6 18/18、易读 108/108、原十个非视觉项 180/180、原 #4/#5 35/36、原十二项 215/216。** Steps 1–7／9 各 **24/24**，Step 8 **23/24**；内容洞 **0**。Step 8 原 #4 **1/2** 只记章外 preview 与正式词典的关系仍不够自明，高于完成线，不新增 finding。旧八步 **190/192 NO-GO** 保留为历史结果。
- **Voxt-54 关闭：** 默认 transcript 连续两次零 diff，且都与 committed 文件一致，SHA-256 均为 `f661131def025e97cc1b3f01f8e4f3b1ca3ed8a05f282dacb551eb26b0497f6e`。Step 1 的 `call Priya.`、Step 3 的两个词条与 `2 hints · no aliases`、Step 5 的 candidates／glossary、Step 6 的备注层与两个 `never sent to` 均在生成末相。
- **Voxt-55 关闭：** 独立重跑焦点审计为 **14 assertions、failures=0**；补跑 Steps 7／8／9 × 英中 × 桌面／390 px × direct／previous 为 **24 entries、48 mechanism states、failures=0**。Step 7 共享条、Step 9 第四行与 route 值均正确；主线程实读这些焦点图和 Step 8 英中末相图。代表图 `state/coord-1203-1335-d3d/.coord/shots/s8-en-desktop-final.png` 与 `s8-zh-390-final.png`。
- **机械门：** 固定快照通过 **83 页 build**、九步 readability、deep-check、zh-check、英中全章 mobile、中文 Steps 7／8／9 三宽度 mobile。未跑真实 Voxt、模型、CI、全站回归、辅助技术或主人最终验收。
- **总账：** 关闭 **2**、新增 **0**；逐行复算 **297 项：114 开放（P0 4／P1 49／P2 61）、3 STALE、180 关闭**，ID 无重复。已审 d 行出队。
- **后续材料与 quality：** `7384cac0` 的 ML 22、`c59e99a2` 的 Step 7 active-profile 读者行、`af7128ff／718cadd0` 的 ML 23 只算未审材料，不继承本 verdict。d 的 13:18 与 13:37 作者 section 已在 journal，各保留一份。超龄 quality run `30061` 已停止，runner 回收 `ls-quality-1203-124000` 后，未推送的 `a87d79d2／2d706668` 与完整 `quality.md` 均不可读；只保留截获摘要 **15 项：P0 1／P1 4／P2 10**，不据此批量立项或销项，下轮找回报告或重做。

## 作者材料归并：d `2435c7a6／7518c8d0／a77ec758`；超龄写线清理（2026-12-03 13:14）

- 三个 pending 队列均为空，本轮没有 queued head 可固定复审；新增、关闭 finding 均为 **0**，不改固定评分。逐行总账保持 **297 项：116 开放（P0 4／P1 51／P2 61）、3 STALE、178 关闭**，ID 无重复。
- 从最终 Git 归并 d 的 **3 个新 section**：Step 8 保留未改动的 Sam、把 Sam 的 muted 样式改为内联、修正文本导出与导入清洗顺序。12:25 的旧 section 同步为最终修正版；作者自评只算未审材料，Voxt 08 固定 **190/192 NO-GO** 与 Voxt-54／55 开放状态不变。
- 超龄 d run `30038` 已完成 `why→stop→清锁`，旧工作树干净并由 runner 回收；新 run `30060` 已接续 Voxt-54／55。k1／k2 继续当前可提交单元，quality run `30061` 尚未入队。
- `origin/tutorials=a77ec758`，`upstream/main=ca3ed927` 无新提交；`ee9c96bc..a77ec758` 的 diff check 通过，第 1 本受保护英文零 diff。最大 upstream 差距仍是 **CH-01** 与 **CH-41**。

## 固定复审：d `38f25e75`（含 `ced51b48`，2026-12-03 12:20）

- [x] 只评 queued head `38f25e75855f90ab5ba6918a6a37163f57be1b73` 的干净 `git archive` 快照，`ced51b48` 作为其祖先一并核对；后续 k1／k2 提交与主 checkout 的活跃 dirty 均不继承本 verdict，也不采用作者自评。
- **Voxt 08 当前八步完整 EVAL NO-GO：R1–R5 80/80、机制 R6 14/16、易读 94/96、原十个非视觉项 160/160、原 #4/#5 30/32、原十二项 190/192。** Steps 7／8 各因桌面末相焦点错位记机制 **1/2**、原 #4 **1/2**、原十二项 **23/24**；其余六步沿用未改 live-stage 的已审分。新增 **Voxt-54／55**，内容洞 **0**、桌面焦点显示洞 **2**，另有 transcript 采集硬门 **1**。
- **Voxt-54：默认 transcript 稳定复现错误的早相文本。** 三相步一轮为 `3×800+1200=3600 ms`，采集器在 3400 ms 后识别末相，再等 700 ms，提取时已落入下一轮 `phase=0`。Step 1 写成 `waiting for the row`，Step 3 写成 `0 hints`，Step 5 缺 candidates／glossary，Step 6 缺 notes layer 与两个 `never sent to`。连续两次默认重生成均与 committed 文件逐字一致，SHA-256 均为 `5354a2c8f0ea387d411d1579751b7cba3ff1ca0065abb32daa9216d1f24c6925`；这证明缺陷属于当前采集契约，不能用零 flags 或逐字一致销项。
- **Voxt-55：桌面 `motionFrames` 最后两项颠倒。** Step 7 phase 4 的红框为 `[16,274,518,60]`，仍指着旧 Step 8 的 dictionary-notes 行，实际共享条在 `[16,396,688,60]`；Step 8 phase 3 则得到 Step 7 的 route 框 `[392,64,316,270]`。代表图 `state/coord-1203-1215-38f/.coord/s7-en-desktop-final-settled.png` 与 `s8-en-desktop-final-wrong-focus.png` 均由主线程实读。Step 7 的 active-profile、三条 route 和 shared notes／speech context 已与 pinned 来源核对，内容本身通过；几何矩阵全绿不能抵消焦点指错对象。
- 固定快照通过 **83 页 build**、Ch.8 scoped mobile、中文 Step 7 mobile、deep-check、zh-check 与 readability。扩展 Step 7 矩阵为英中 × 桌面／390 px × direct／previous × 五相，共 **40 舞台状态＋6 drawer 状态**，字体、溢出、文字重叠、drawer 焦点和 Escape 检查均通过，最低 **10.806249999999999 CSS px**；该矩阵没有焦点目标断言。
- run `30038` 的失败已核为 reviewer `OutputSchemaError`，与上述教程缺陷分开；其 transcript finding、route 断言缺口和 `speaking context→speech context` 建议均已写入 direction。d 的已审行出队，失败回执在证据落盘后核销。逐行复算 **297 项：116 开放（P0 4／P1 51／P2 61）、3 STALE、178 关闭**，ID 无重复。未跑真实 Voxt、模型、CI、全站回归、辅助技术或主人最终验收。

## 固定复审：k1 `c58e46aa`、k2 `a5b6c66d`、d `2a3a2a98`（2026-12-03 11:57）

- [x] 统一评 `a5b6c66d98c0c21cadd4404a6ac0ee4c51d22269` 的干净 `git archive` 快照，k1 与 d 的 queued head 均为其祖先；不采用作者 verdict。后续 `7f054aab／3bf296b7／0210552a…d76d296a` 和主 checkout 的活跃 dirty 均排除。固定快照通过 **81 页 build**、Omni 02 与 ML 21 的 transcript 逐字节复生成、readability、deep-check／zh-check、英中 scoped mobile、增量 diff check 和第 1 本受保护英文零 diff。
- **Omni 02 新 Step 2 定点 24/24 GO，Omni-73 整体继续开放。** 整进程 `tail` 展开为 `tail@r0／tail@r1`、四个 stage 副本和不变逻辑路线均与 pinned 来源一致；独立 **14 entries、30 舞台＋8 deep 状态、24/24 机制转变、`failures=[]`、`negativeControlDetected=true`**，最低 **10.999999885416667 CSS px**。旧 Step 2（现 Step 3）的固定 verdict 不倒改。
- **SettingsPage transcript 出处修订单项复核通过，不发整章 GO。** 固定 `2a3a2a98` 只把 Step 6 引用改为 `family.go:20-25,46-49`；pinned `sglang-omni@d56f440011f3` 的对应行正是 shared key、缺省 follow 与 `Follows` 逻辑。新增 finding **0**；`7496afc3` 的其他内容不继承本轮结论。
- **ML-103 继续开放，新增 finding 为 0。** Steps 1–5 在 1440×900 的独立脚注矩阵为 **156 舞台状态、126/126 机制转变、40 drawer 状态、`failures=[]`**；Step 5 在 1280×800、1440×720、1024×768 各为 **36 舞台状态、30/30 机制转变、8 drawer 状态、`failures=[]`**。四种尺寸的 Step 5 英文桌面脚注分别为 **15.255882352941175／11.754705882352942／10.173529411764706／10.851176470588236 CSS px**，drawer-open 脚注最低 **11.298387784090908**。脚注定点通过，但其他可见 SVG 文字仍低于 10 CSS px，不能关闭 ML-103；后续 `7f054aab` 只算未审修复。
- **ML 21 当前六步仍为 139/144 NO-GO，1/6 步 GO。** Steps 1–5 各 **23/24**，Step 6 **24/24**；R1–R5 **60/60**、机制 R6 **12/12**、易读 **72/72**、原十个非视觉项 **120/120**、原 #4/#5 **19/24**。1440×900 的全部可见文字矩阵为 **144 状态、117/117 机制转变、86 截图、96 个字号失败**：Step 1 英文最低 **9.14375**，Steps 2–4 英文最低 **8.254774305555555**，Step 5 英文最低 **6.992279411764706 CSS px**。Step 5 在其余三个桌面尺寸的全体文字最低值分别为 **5.387573529411765／4.662867647058824／4.973455882352941**。旧五步 **114/120** 与 Step 6 GO 不倒改。
- 主线程完成固定 transcript／deep 冷读，并实读四种尺寸及 drawer 代表图；代表图 `state/coord-1203-1035-a5b/.coord/ml103-s5-1440x720/s5-zh-desktop-direct-p5.png`。图中脚注可读，其他小字仍与 DOM 失败一致。**ML-103 保持开放，新增和关闭 finding 均为 0**；逐行复算 **295 项：114 开放（P0 4／P1 49／P2 61）、3 STALE、178 关闭**，ID 无重复。三条已审 pending 出队；证据根目录 `state/coord-1203-1035-a5b/.coord/`。未跑真实 Voxt、SGLang-Omni、verl、模型、tokenizer、训练、CI、GPU、全站回归、辅助技术或主人最终验收。

## 固定复审：k2 `94c0d76b`、d `e65fdd8f`（2026-12-03 10:05）

- [x] 分别评两个 queued head 的干净 `git archive` 快照，不采用作者 verdict，也不把 k2 的 k1 祖先当作新评审范围。k1 `277f95b6`、后续 origin `7496afc3` 和主 checkout 的活跃 dirty 均排除；`2904d424` 与 `2d4e52b4` 只作为固定头祖先，不逐批继承 verdict。两个快照的 **80 页 build**、目标 transcript 逐字节复生成、英中 scoped mobile、deep-check／zh-check／readability、目标 phase／drawer 矩阵和增量 diff check 全部为 `0`。
- **Voxt-53 关闭，Ch.22 Step 3 定点 24/24 GO。** 双语手机长录音说明已拆行并保留录音条件与 Ch.9 Step 5 回指，loop 徽标与脚注无相交。独立舞台 **64 状态、48/48 机制转变、38 截图、`failures=[]`**，最低 **10.85068359375 CSS px**；drawer **8 状态、0 failures**。旧六步 **99/144 NO-GO** 不倒改，不另发整章 GO。
- **ML-56 关闭，ML 13 Step 7 定点 24/24 GO。** 长工具等待与独立异步 model-call 边界的历史动机已经上图，未混同当前 AgentLoop 与历史 HTTP transport。独立舞台 **30 状态、24/24 机制转变、18 截图、`failures=[]`**，drawer **8 状态、0 failures**。旧全章 **191/192 NO-GO** 保持，ML-64 仍独立阻塞；ML-54 复核不记成关闭。
- **ML-104 关闭，ML 21 Step 6 定点 24/24 GO。** Step 6 回答 Step 5 的 dangling Next，构造 `9+3=12` 个 response 位置，含 **7 个 mask-1、5 个 mask-0**，并用 `p × 0` 避开非零 pad ID 前提。独立舞台 **24 状态、18/18 机制转变、16 截图、`failures=[]`**，drawer **8 状态、0 failures**。
- **ML 21 当前六步 139/144 NO-GO，1/6 步 GO；ML-103 保持开放。** Steps 1–5 各 **23/24**，Step 6 **24/24**；R1–R5 **60/60**、机制 R6 **12/12**、易读 **72/72**、原十个非视觉项 **120/120**、原 #4/#5 **19/24**。新鲜全相矩阵 **168 状态、135/135 机制转变、102 截图**，仍有 **96 个桌面字号失败**，全部只落在 Steps 1–5；drawer **48 状态**另有 **10 个桌面失败**，Step 6 没有失败。英文 Step 5 最低 **6.674448529411764 CSS px**，五个显示洞不倒改；旧五步 **114/120** 保持为历史结果。
- 主线程完成固定源码／transcript／deep 冷读、pinned 实现对照和代表实图检查；两个只读子代理因 `Invalid or unauthorized API key` 失败，不计证据。关闭 **Voxt-53、ML-56、ML-104**，新增 **0**；逐行复算 **295 项：114 开放（P0 4／P1 49／P2 61）、3 STALE、178 关闭**，ID 无重复。两条已审 pending 出队，k2 下一单元只修 ML-103 的 Steps 1–5 桌面脚注 CTM 字号，d 继续计划内下一可编辑单元。证据根目录 `state/coord-1203-0948-94c/.coord/` 与 `state/coord-1203-0948-e65/.coord/`。未跑真实 Voxt、verl、模型、tokenizer、训练、CI、GPU、全站回归、辅助技术或主人最终验收。

## 固定复审：k1 `146b09f5`、k2 `1ab3c02f`、d `b8b6dcc4`（2026-12-03 09:32）

- [x] 统一评 `b8b6dcc400405cc8b52879514c2ca62da3a37111` 的干净快照，三个 queued head 均为其祖先；不采用作者 verdict。后续 `2d4e52b4／e65fdd8f／2904d424／277f95b6` 和活跃 dirty 不继承本轮结论。固定快照通过 **80 页 build**、目标 transcript／deep-check／readability／zh-check、scoped mobile、transcript 逐字节复生成和增量 diff check，第 1 本受保护英文零 diff。
- **Omni 04 Step 5 定点 24/24 GO，Omni-73／86 继续开放。** 排除行保存并合回、B 的 decode 顺序、KV 构造值和 feedback 解锁与 pinned 来源一致；独立 **14 entries、18 stage＋8 deep 状态、`failures=[]`、`negativeRejoinControlDetected=true`**，最低 **11.000141010416666 CSS px**。只核销一个来源覆盖缺口。
- **ML 21 五步 114/120 NO-GO，新增 ML-103／104。** 舞台 **144 状态、117/117 机制转变、86 截图**中 **96 个桌面状态**全部因逐步脚注低于 10 CSS px 失败，最低 **6.674448529411764**；drawer **40 状态**另有 **10 个桌面字号失败**，30 个手机状态通过。Steps 1–4 各 **23/24**，Step 5 因 dangling Next 再扣原 #7 为 **22/24**；内容洞 **1**、显示洞 **5**。
- **Voxt-51／52 关闭，Voxt-53 保持开放。** Ch.22 Step 6 闭环接缝为 **30 舞台＋8 deep 状态、0 failures**，只给接缝定点 GO，旧 **99/144** 不倒改。Ch.17 Step 2 把装饰 `loops` 重新纳入后仍为 **54 舞台＋8 deep 状态、0 failures**，最低 **10.130859375 CSS px**，恢复 **24/24 定点 GO**。后续 Voxt-53 两个提交不提前核销。
- 主线程完成目标双语 deep／transcript 冷读和代表实图检查；未授权子代理不计证据。逐行复算 **295 项：117 开放（P0 4／P1 51／P2 62）、3 STALE、175 关闭**，ID 无重复。证据根目录：`state/coord-1203-0857-b8b6/.coord/`。

## 固定复审：k1 `809df4d9`、k2 `ebf06f32`、d `ec111896`（2026-12-01 15:12）

- [x] 三个最新 queued head 均为 `809df4d9686e5ef8b186fa9329024294ab8a168e` 的祖先，统一评其干净快照，不采用作者 verdict；k1 旧 `8c7c8e74` 只随旧队列核销，不据此关闭 Omni-86。后续 `origin/tutorials=146b09f5`、其中超出各 queued head 的提交和活跃 dirty 不继承本轮 verdict。固定快照通过 **80 页 build** 与增量 `git diff --check`；主线程冷读目标 deep／transcript 并实读英中桌面、手机和 drawer 代表图。
- **Omni 04 Step 2 定点 GO，Omni-73 整体继续开放。** 独立冷读为 R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **24/24**。提前 chunk 的允许／拒绝两路、abort、失败通知与 pinned 来源一致；矩阵为 **56 entries、66 stage states、32 drawer states、`failures=[]`、`negativeControlDetected=true`**，最低 **11.760416666666666 CSS px**。这只核销一个来源覆盖缺口，不关闭 Omni-73，也不改变 Omni-86。
- **ML-99／100／101／102 关闭。** ML-99 的英中三宽度首末相 **12 状态、`failures=[]`**；ML-100 手机矩阵 **36 状态、0 failures**，wrapper 锚定与两条分离路径均成立；ML-101 的 Next／deep 矩阵 **8 状态、0 failures**，可见 part 名与独立构造例一致；ML-102 deep 矩阵 **36 状态、0 failures、worst=0**。ML 19 当前接缝复评恢复 **143/144 NO-GO**，仍由 ML-97 阻塞；旧 `74d14c62` 的 143/144、`d6fcdbe59840` 的 142/144 与 ML 20 六步 **131/144 NO-GO** 均不倒改，不另发 ML 20 八步整章 GO。
- **Voxt-43～50 关闭，新增 Voxt-53（P1）。** 计数 **14／26**、外层 `days`、录音保留条件、周二日历、滚动 `seen`、30 个自然日、全日志 speed、真实聚合与清除成功边界均与 pinned 来源及构造账一致；deep 矩阵 **36 状态、0 failures**。entry 矩阵 **44 route states、4 failures**，聚焦复测确认全部为 Step 3 手机末相长录音说明出界：360／390／430 px 英文出界 **33／36／40 px**，中文 **29／32／36 px**。Steps 1／2／4／5／6 手机复测通过；代表图 `state/coord-1201-1430-809/.coord/voxt22-shots/s3-en-390-tall.png`。旧 **99/144 NO-GO** 不倒改，当前整章仍 NO-GO；Voxt-51 的 Ch.22 全书闭环和 Voxt-52 独立开放。
- **关闭 12、新增 1 个 P1。** 逐行复算为 **293 项：117 项有效开放（P0 4／P1 49／P2 64）、3 STALE、173 关闭**，ID 无重复；CH-14／15 的合并行仍计入有效开放。普通 mobile、drawer 全绿和作者自评分均未抵消 Step 3 的独立 SVG 出界。
- 从 Git 核对并去重保留 ML-99～102、Voxt-43～51 与 Omni-73 的最终作者 section，重复回放不重复采信；四条 pending 全部核销。证据根目录 `state/coord-1201-1430-809/.coord/`。未跑真实模型、训练、Voxt、CI、GPU、全站回归、辅助技术或主人最终验收。

## 固定复审：k1 `286e49a7`、k2 `86649f68`、d `8eb322ee`（2026-12-01 13:18）

- [x] 三线统一评 `86649f6870dc` 的干净 `git archive` 快照，不采用作者 verdict。后续 `9ed409de／6b753813／b4a82011／b1c8c935／8e1f6e24` 和活跃 dirty 不继承本轮裁定；目标教程路径到 `b1c8c935` 无后续 diff。固定快照通过 **79 页 build**、四章目标 transcript／readability／deep／zh、英中三宽度 mobile 和增量 diff check。主线程完成目标 transcript 冷读并实读英中桌面、手机和 drawer 代表图；两次共四路只读冷读子代理均因 `Invalid or unauthorized API key` 失败，未计为证据。
- **Omni-11／68 关闭，Omni-31 独立保留。** Step 6 为 R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **24/24**。独立复跑 **84 舞台＋8 deep＝92 状态、`failures=[]`、`negativeControlDetected=true`**；DiT 开场常驻、成功交付释放、未交付取消释放、设备级同步及 `mmap`／RAM 边界均与 pinned 实现一致。Omni-11 的 Steps 1–6 现已各有定点 GO，但不把 Omni-31 的四层资源地图或整章验收一并核销。
- **ML-98 关闭，Steps 7／8 定点 GO。** 两步均为 R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **24/24**；独立矩阵分别为 **48／43 状态、`failures=[]`**。三次 carry 还原 9 个优势分，直接 `C=3` 与默认 `C=128` 的 6／372 个 chunk pad、6／3 个 row-chunk、3／0 次 carry 均在同例对照。旧六步固定 **131/144 NO-GO** 不倒改；当前章仍由 ML-99／100／102 阻塞，不另发八步整章 GO。
- **Voxt-41／42 关闭，新增 Voxt-52。** 独立矩阵为 **142 状态、22 个末相**：Ch.17 Step 2 的翻译、面板、ARIA 与手机方位，Steps 1／6 的手机 ARIA，Ch.15 Step 3 的 corrected／recognized 回退、4,000 字、主要语言、145 字核算及完整 JSON 均通过；手机全页图未裁切。Ch.15 Step 3 定点 **24/24 GO**。Ch.17 Step 2 仍有 **18 条失败**，全部来自英文桌面 direct／previous 各九相共享 `loops` 的 **9.6484375 CSS px** 字号，低于 10 CSS px 门；该呈现问题独立记为 **Voxt-52（P2）**，不并入已修复的 Voxt-41，Step 2 当前为 **23/24 NO-GO**。
- **关闭 5、新增 1 个 P2。** 逐行复算为 **292 项：128 项有效开放（P0 6／P1 56／P2 66）、3 STALE、161 关闭**，ID 无重复；CH-14／15 的合并行仍计入有效开放。普通 mobile 通过和作者自评分均未抵消共享 `loops` 字号失败。
- 从 Git 去重归并 k1 `286e49a7`、k2 `86649f68`、d `b4a82011` 的两节及 k2 `b1c8c935` 作者 section；d 的 Voxt-41／42 section 已存在，不重复追加。核销本轮三条 pending，新到 d `9ed409de／6b753813／b4a82011` 与 k2 `b1c8c935／8e1f6e24` 只入队待审。证据根目录 `state/coord-1201-1252-866/.coord/`，代表图 `voxt-target/voxt42-zh-390-direct-p4.png`。未跑真实模型、训练、Voxt、CI、GPU、全站回归、辅助技术或主人最终验收。

## 固定复审：k1／k2／d `d6fcdbe59840`（2026-12-01 12:47）

- [x] 只评三条旧 pending 汇合后的干净 `git archive` 快照 `d6fcdbe59840`，其中 k1 为 `d6fcdbe5`、k2 为 `bd0652ec`、d 为 `c21ba03d／4ad5a6a6`。后续 `604765cb…453e05bf`、k2 的 carry 新提交和任何活跃 dirty 都不继承本 verdict。固定快照通过 **77 页 build**、目标 transcript／readability／deep／zh／mobile、增量 diff check 与受保护英文零 diff；协调目标审计覆盖 **132 个舞台状态、72 个末相和 30 个 deep 状态**，主线程实读末相及代表性中间相、手机和 drawer 图。
- **Omni 02 Step 2 定点 GO，Omni-73 继续开放。** 独立冷读为 R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **24/24**；同进程必须同卡的适用条件、构造拒绝相、`talker_ar GPU 1→0` 和 `P:2→1` 均与 pinned 实现一致。direct／previous 的初次相位差异是采集探针伪影，聚焦到 settled 状态后一致，不记教程缺陷；该 GO 只覆盖 Step 2，不抵消 Omni-73 其余来源覆盖缺口。
- **ML 20 完整 EVAL NO-GO，新增 ML-98～102。** 独立冷读为 **4/6 步 GO、R1–R5 59/60、机制 R6 12/12、易读 71/72、冷读原十二项 135/144**。Step 6 承诺的 carry／默认 `C=128` 收尾不存在，英文手机终态出界；Step 2 的 wrapper 无大白话锚定且手机箭头重叠。协调另确认中文 390 px 六步 drawer 各横溢 **46 px**，按原 #4 对此前满分的 Steps 1／3／4／5 各补扣一分，固定章调整为 **131/144**；ML 19 的 deep 与实际 Next 接缝另记 ML-101，当前接缝复评为 **142/144**，旧 `74d14c62` 的 143/144 不倒改。
- **Voxt 22 完整 EVAL NO-GO，新增 Voxt-43～51。** 六步均 NO-GO，R1–R5 **45/60**、机制 R6 **5/12**、易读 **50/72**、原十二项 **99/144**。构造计数应为 **14／26** 而非 **17／3,400**，存储漏外层 `days` 并无条件声称保留录音；日历、`seen`、30 个自然日、speed 全日志范围和清除状态也有源码可证的错误。独立实读确认「红边」实为 `var(--fg)` 深色，Step 3 红色导读框先围住空面板；Step 3 中文 390 px drawer 横溢 **54 px**，其原 #4 已扣分，不重复扣。Ch.20–22 的地图、指代与计划收尾一并记入 Voxt-51。
- **新增 14、关闭 0。** ML 增加 **P1 4／P2 1**，Voxt 增加 **P0 2／P1 5／P2 2**；逐行复算为 **291 项：132 开放（P0 7／P1 60／P2 65）、3 STALE、156 关闭**，ID 无重复。普通 mobile 的 `no layout breaks` 不清除 SVG 或 drawer 的独立失败，机械静态门也不抵消内容冷读。
- 从 Git 去重归并 k1 `d6fcdbe5` 的术语补尾和 d `8eb322ee` 的 Voxt-41／42 作者 section；旧三条 pending 核销，新到 k1 `286e49a7`、k2 `86649f68／453e05bf／0bf2fce3` 与 d `8eb322ee／604765cb` 入队，均只算待审材料。证据根目录 `state/coord-1201-1204-d6f/.coord/`，代表图 `focused/ml20-s6-en-390-settled.png`。未跑真实模型、训练、Voxt、CI、GPU、全站回归或主人最终验收。

## 固定复审：k1 `a9033648`、k2 `5e412bf2`、d `f683fc50`（2026-12-01 11:47）

- [x] 只评三条线当时 queued head 的干净 `git archive` 快照。后续 `bee578e1／237e82b5`、`4630629c／e7c0fd45／e8232736／2b2d2f4b／be06f918／bd0652ec`、`4ad5a6a6／c21ba03d` 及活跃 dirty 不继承本轮 verdict。三个固定快照均通过 **77 页 build**、目标 transcript／readability／deep／zh／英中 mobile 和 diff check；目标教程及 transcript 到收尾探测点 `origin/tutorials=bd0652ec` 无后续 diff。
- **Omni-90 关闭。** 协调独立复跑 **45 状态、`failures=[]`、`negativeControlDetected=true`**，Step 7 direct／previous 的 accessible name 都随当前步描述 429／503；transcript 零 diff，主线程与独立冷读均未见目标 must-fix。
- **ML-95／96 关闭。** 无来源的 cap 时间比例已删除，报告曲线归入图外说明；Step 6 同时保留 `turn distribution · omitted` 和「绝大多数请求只有 1–2 轮」的双语来源覆盖声明。修正相位断言与 drawer 几何探针后，完整重跑为 **33 舞台状态＋16 drawer 状态、`failures=[]`**，最低 **10.209569 CSS px**；旧 13 个失败是探针误报，不记教程缺陷。两项独立冷读均 GO，代表实图通过。
- **Voxt-23 关闭；Ch.15 Step 3 的 145／148 数值一致性定点 GO，完整步仍 NO-GO。** 焦点矩阵 **48 组合／272 状态、`crossingCount=0`**，主矩阵 **189／189 相位、`failures=0`**；目标 `.motion-focus` 不再穿字。Ch.15 的英中 ARIA 与台上公式共用 `recordRunes`，按五条记录及四个换行复算为 **145**，12 个 direct／previous 状态及负控通过。独立冷读另发现 Ch.15 和 Ch.17 的完整 ARIA 与手机内容问题，机械门通过不抵消这些缺陷。
- **新增 Voxt-41／42（均 P1）。** 固定 `f683fc50` 的 Ch.17 Step 2 仍有五段中文舞台操作说明实际显示英文，Path 2 面板底边还与首条 retry 说明相交 **541.016×4.800 CSS px**；Step 2 ARIA 漏掉停止时最后读取与长选区 1500 ms，Steps 1／6 的手机 ARIA 把上下布局说成左右，Step 6 的 ARIA 顺序也与相位相反。Ch.15 Step 3 的 ARIA 漏掉 corrected／recognized 回退、每段 4,000 字和主要语言；手机把核算 145 所需的记录与 JSON 截成省略号，纠正／识别说明第二行落在面板外。实图、源码和 `.coord/voxt-step2-extra.json` 支持这些客观错误。它们不属于 Voxt-23 的 `.motion-focus` 或 145／148 数值修复，故单列，不回退原目标 verdict。手机 full PNG 在 **1,040 px** 处截断，未用来裁定未拍到的区域。
- 从 Git 去重归并 `a9033648..bd0652ec` 的 **10 个提交、3 个新作者 section**；六个 ML 20 提交没有新 report section。核销本轮三条旧 pending，并把新头 `237e82b5／bee578e1`、`bd0652ec／be06f918／2b2d2f4b／e8232736／e7c0fd45／4630629c`、`c21ba03d／4ad5a6a6` 入队。关闭 **4**、新增 **2**；逐行复算为 **277 项：118 开放（P0 5／P1 51／P2 62）、3 STALE、156 关闭**，ID 无重复。未跑真实模型、训练、Voxt、CI、GPU、全站回归或主人最终验收。

## 固定复审：k1 `cbdbb163`；归并 k1 `a9033648`、k2 `5e412bf2` 与 d `f683fc50` 两线队列（2026-12-01 11:18）

- [x] 只评 k1 当时 queued head `cbdbb163` 的干净 `git archive` 快照。**Omni-86 保持开放，NO-GO，易读 9/12。** 旧四项已修：卡片文字容纳、随相位变化的图例、pending D2H 与 `codec_slot` 分相、D2H／`pinned_retired／free` 术语解释。完整重跑 **78 舞台状态＋8 drawer 状态**均 `failures=[]`，逐卡容纳负控会被抓住，最低 **10.552979 CSS px**；77 页 build、Step 3 readability、deep-check、zh-check、英中三宽度 mobile、中文 Step 3 字号门及 transcript 零 diff 全过。
- 首轮桌面 28 失败／组合来自把卡片间连接箭头 `→` 当作卡内文字的探针误报，排除连接符后完整重跑，未把它记成教程缺陷。主线程实读英文桌面末相和中文 390 px 的 abort phases 6／8／9／12，五张卡的相位变化和终态可见；代表图 `state/coord-omni86-cbdbb163/.coord/omni86-audit/s3-zh-390-abort-p12.png`。
- **不能核销的内容洞**：读者仍分不清 D2H slot 与 codec-state slot，也看不到 `codec_slot` 为何能在中止时先归还；deep 虽提到 `state_lock` 和同一条 stream，但未把这条因果接到图上。`pinned_free` 应强调复制完成后可再次分配，而非泛称空槽或已释放内存；构造相位不能被读成多次 `reap_retired` 的强制完成顺序，MDX 还应补实际 acquire／release 出处行。这些同属 Omni-86，不新增 finding；机械门全过不抵消易读未满 12。
- 从 Git 去重归并 `a748b18e..a9033648` 的 **8 个提交、7 个最终 section**，ML-95／96、Voxt-23、Omni-86、Ch.15 ARIA 与 Omni-90 各保留一份，只算作者材料。只核销已复审的 k1 `cbdbb163`；新到 k1 `a9033648` 入队，k2 `5e412bf2` 和 d `f683fc50` 两线未复审队列保留。逐行复算保持 **275 项：120 开放（P0 5／P1 49／P2 66）、3 STALE、152 关闭**，ID 无重复；本轮关闭和新增均为 **0**，未跑真实模型、训练、Voxt、CI、GPU、全站回归或主人最终验收。

## 固定复审：k1 `86627fd6`、k2 `27cbc189`、d `2b387b39`（2026-12-01 09:34）

- [x] 三条写线统一在 `27cbc189` 的干净 `git archive` 快照复审；d 的教程修复头为 `a4f5440b／ac4e6e7f`，`2b387b39` 只补作者报告。目标教程与 transcript 到收尾 origin 均无后续 diff，活跃 dirty 不继承本 verdict。
- 收尾新增的 `f8f96fd5` 只补 Voxt 全相位探针与报告，`54b8b1c5／7553d83a` 补 **ML-71** 和既有 **ML-72** 的作者验证；相关章节已归并 journal，仍只算作者材料。ML-71／72 保持开放，留下一轮固定复审，不改本轮五个 verdict。
- **Omni-85 关闭。** 同一 `req-1` 依次呈现首次 abort 未送达、外部显式重试或停止 coordinator、清理后 `request_id_is_reserved=false`；未虚构后台恢复。协调矩阵 **21 舞台状态＋8 drawer 状态、`failures=[]`**，最低 **10.231803 CSS px**；77 页 build、目标 transcript／readability／deep／zh 与 pinned transcript 零 diff 全过，主线程实读中间相和末相代表图。只作目标步 GO，不另发整章分。
- **ML-91／92 关闭。** ML-91 的完整启动命令与 curl 均归入 `Run it · not drawn`／「运行方法 · 图外说明」，TP flag／rank 和请求字段仍在图上；**42 舞台＋16 drawer 状态**全过，四项静态归类检查通过。ML-92 的块字节账归入 `Derived · not drawn`／「图外推导」，三值缩放例保留；**30 舞台＋8 drawer 状态**全过，三项静态归类检查通过。两项目标 hard gates、transcript 零 diff 和代表实图均通过，不扩成整章新分。
- **Voxt-37／32 关闭。** 严格探针分别复跑 **48／56 个全步 drawer 状态**，覆盖 **32／36 个 KaTeX display**，容器自身与可见 `mtable` 的横溢及 page overflow 均为 **0**，无 raw math 或 KaTeX error。目标 Steps 5／6 另各留 **16 张**双语四宽度截图，主线程实读英中 360 px 公式图；77 页 build、两章 deep／zh 与 pinned transcript 零 diff 全过。只作目标 finding 的呈现 GO。
- 本轮关闭 **5**、新增 **0**；逐行复算为 **275 项：120 开放（P0 5／P1 49／P2 66）、3 STALE、152 关闭**。固定 ML 18 **115/120 NO-GO**、Voxt 09 **216/216 GO** 及其余固定分不变；未跑真实模型、训练、Voxt、CI、GPU、全站回归或主人最终验收。

## 固定复审：k1 `4690f0c1`、d `2312aa38／1c873051`（2026-12-01 08:52）

- **Omni-86 保持开放，作者 24/24 不采用。** 固定 `4690f0c1` 的协调矩阵完成 **72 舞台状态＋8 drawer 状态**，另通过 scoped build、transcript 零 diff、英中三宽度 mobile、deep-check、zh-check、Step 3 readability 与中文手机字号门。独立裁定 reviewer 的四项问题全部成立：桌面 `CUDA event.query()` 英文／中文分别出本卡 **14.46／15.50 CSS px** 并触邻卡；桌面 phase 6–11 图例缺实际颜色对象；phase 7 同时改 pending D2H 与 `codec_slot`；`D2H`、`pinned_retired／free` 缺大白话。扩门后共 **55 个失败断言**，不据作者原 `failures=[]` 关闭。
- **Voxt-36 关闭。** 固定 `2312aa38`（含 `33fe77d4`）通过 **48 个严格 drawer 状态、12 张代表截图**，三处路径文本保持完整，360 px 折成 2–3 行，body／page 横溢均为 0，焦点进入与 Escape 返回全过；主线程实读英中手机和桌面代表图。只作 Ch.20 Steps 1／2／4 呈现定点 GO，不扩成整章新分。
- **Voxt-37 保持开放，Voxt-32 也不因旧 body 探针关闭。** d 最新固定 `1c873051` 的独立全相位矩阵为 **184 状态**，仍复现 Step 5 英 360、Step 6 英 360／390 共 **15 个 KaTeX 容纳失败**，最大 `client/scroll=312/399`；Ch.8 Step 5／6 英 360 也各有显示公式内裁切。两条继续开放，下轮先拆公式并加强探针，不开始 Voxt-23。d 的同线旧队列行随最新 head 一并核销，不逐批形成 verdict。
- 本轮关闭 **1**、新增 **0**；逐行复算为 **275 项：125 开放（P0 5／P1 52／P2 68）、3 STALE、147 关闭**。固定 ML 18 **115/120 NO-GO**、Voxt 09 **216/216 GO** 及其余固定分不变；未跑真实模型、训练、Voxt、GPU、全站回归或主人最终验收。

## 作者材料归并：k2 `79cab446／00f7e0e2／aad375cb`、d `3ca1371d／cae9df25／5dafe993／32b2bdcc`；超时写线清理（2026-12-01 06:37）

- 三个 pending 队列均为空，本轮没有 queued head 可固定复审；新增、关闭 finding 均为 **0**，不改固定评分。逐行总账保持 **275 项：126 开放（P0 5／P1 53／P2 68）、3 STALE、146 关闭**。
- k2 的 **ML-68** 最终材料由 `79cab446／00f7e0e2` 组成：Step 5 标题改为 `End`／「收尾」，正文恢复 `1f709401` 的版本；重跑 **30 舞台状态＋8 deep 状态、`failures=[]`**，最低 **10.039409722222222 CSS px**。作者把定点分从首轮 **24/24** 更正为 **23/24**，原 #7 保持 **1/2**；ML-68 继续开放，固定 `291a5f51` 的 **115/120 NO-GO** 不变。
- k2 `00f7e0e2` 只复核 **ML-69** 的既有 `phase >= i` 修复，末相三个入口均为四卡，**12 舞台状态、`failures=[]`**，最低 **11.760336538461537 CSS px**，作者定点 **24/24**。`aad375cb` 的 **ML-70** 把公式拆成 `S_summary={scheduler}`、`S_snap={worker}`，保留整卡进程集合；**30 舞台状态＋8 deep 状态、`failures=[]`**，最低 **11.76 CSS px**，作者定点 **24/24**。两项都只算待审材料。
- d 的 **Voxt-31** 经 `3ca1371d／cae9df25／5dafe993` 两轮修正：JSONL 补 `heard` 和合法 RFC 3339 时间，字段按 `FromEntry` 的实际条件生成，键数逐例重算；`instruction／target_lang` 最终按值而非 kind 判断，「最多九键」只限正常会话写入，并保留 `TestRowFields` 的十键反例。77 页 build 与目标硬门通过；未给新作者分，不关闭 Voxt-31，也不改固定 Voxt 09 的 **216/216 GO**。
- d `32b2bdcc` 的 **Voxt-39** 把 `never runs` 收窄为「这次交付不发新的整理请求，之前整理的结果不参与这次交付」，并把 `TestSnippets` 的零模型请求限定到无 early clean-up 的 harness。作者矩阵 **24 状态**，出界、重叠、焦点框相交均为 **0**，最低 **10.334 CSS px**；77 页 build 与目标硬门通过。Voxt-39 继续开放，不改 Ch.18 既有分数。
- 超龄 k2 run `29430` 已完成 `why→stop`，锁与进程消失，runner 回收干净工作树；新 run `37984` 已接续。k1 的 Omni-87 与新 k2 的 Ch.16 dirty 保留并继续运行；d 的 Voxt-39 已推送，当前工作树干净。`origin/tutorials=32b2bdcc`，`upstream/main=ca3ed927` 无新提交；增量 diff check 通过，第 1 本受保护英文路径零 diff。

## 作者材料归并：k1 `6503f836`、k2 `be94e752／a0a59781`；超时写线清理（2026-12-01 06:10）

- 三个 pending 队列均为空，本轮没有 queued head 可固定复审；新增、关闭 finding 均为 **0**，不改评分。逐行总账保持 **275 项：126 开放（P0 5／P1 53／P2 68）、3 STALE、146 关闭**。
- k1 `6503f836` 只补 **Omni-89** Step 4 的逐相图例和 swatch↔对象双向断言。作者矩阵为 **28 入口、63 舞台状态＋16 deep 状态、`failures=[]`**，最低 **11.760296 CSS px**，Step 4 作者定点 **24/24**；这些不形成协调 verdict，Omni-89 继续开放。
- k2 `be94e752` 的 **ML-88** 把 ML 17 Step 6 接往 ML 18 Step 1 的独立 prefix-routing 例，并局部修桌面小字。作者矩阵为 **12 舞台状态＋8 deep 状态＋2 实际 Next 状态、`failures=[]`**，最低 **10.447718 CSS px**，作者定点 **24/24**。独立冷读子代理因模型配置不存在而未运行；主线程冷读不能改记成独立复审。ML-88 继续开放，ML-83 没有新远端修复，也继续开放。
- k2 `a0a59781` 只增加 **ML-97** 验证报告，没有新的 Ch.19 源码或 transcript 改动。作者矩阵为 **6 入口、30 舞台状态＋8 deep 状态、20 张截图、`failures=[]`**，最低 **10.130859375 CSS px**，作者定点 **24/24**；ML-97 继续开放，固定 `74d14c62` 的 **143/144 NO-GO** 不变。
- 超龄 d run `29396` 与 k1 run `29407` 已停止并删除 stale locks。旧 d `ls-d-1201-050203` 的 **3 个 dirty 组件**与旧 k1 `ls-k1-1201-050331` 的 **5 个 Omni-87 dirty 文件**保留；06:02 新 d／k1 已接续，活跃 k2 run `29430` 未停止。
- `origin/tutorials=a0a59781`，`upstream/main=ca3ed927` 无新提交，没有新增非重复差距。最大差距仍是 **CH-01 中文 Ch.03 全章机制动画**与 **CH-41 Ch.10 Step 3 完整 admission 预算**。增量 diff check 通过，第 1 本受保护英文路径零 diff。

## 质量报告入库：Voxt `voxt-1201-0521`；作者材料归并：k2 `4d8cb5c7`、k1 `a1c54f8c／732ccaeb`（2026-12-01 05:40）

- 报告固定 `75cf732b`，原有 **30 项（P0 0／P1 10／P2 20）**。本轮按上限入库全部 **10 个 P1**，登记为 **Voxt-31～40**；其余 **20 个 P2** 留在原报告，未提前关闭，后续继续去重入库。报告 baseline 到探针头 `4d8cb5c7` 没有 Voxt 源文件后续 diff；随后 `a1c54f8c` 只改 Omni，也不改变这些 Voxt 目标。
- 原报告截图目录已清理，不把缺失附件当已读证据。协调在 d 固定服务头 `0ec53e9d` 重跑目标探针，其 Voxt 文件与 `4d8cb5c7` 一致：**21 个目标 deep step × 英中 × 360／390／430 px＝126 状态**，`missing=0`，`.deep-body` 横溢 **76 状态**，document 横溢 **0**。六章分别为 **13／21／6／16／13／7** 个失败状态，最大 **429 px**；脚本、JSON 和截图归档于 `state/quality/voxt-1201-0521-evidence/`。
- 主线程实读 Ch.8 Step 6 手机 drawer 及 Ch.9／14／15／18／2 的五张内容代表图；JSONL 字段与计数、Ch.14→15 对象身份、snippet 的 `never runs` 反例和 Retry 权限消费者均由当前源码与双语 deep 冷读复核。新鲜证据支持十项入库，不把 DOM 测量写成全站视觉通过。
- EVAL 只新增五条非重复执行门：deep drawer 全书双语三宽度、KaTeX／表格各自容纳、schema 示例反算、绝对词同步反例和跨章对象逐字段连续。改动前备份为 `state/quality/EVAL.md.before-voxt-1201-0521`；processed `quality-pending` 已清除。
- k2 `4d8cb5c7` 的 **ML-82** 作者报告已去重并入 journal：Chapter 16 Step 5 把后端接入实验与 `q_proj` 计时／权重更新修复分开，作者矩阵 **24 舞台状态＋24 deep 状态、`failures=[]`**，77 页 build 与目标硬门通过。同工作树的 **ML-83** 仍 dirty、未推送；两者均只算待固定复审材料，不关闭 finding、不改评分。
- k1 `a1c54f8c` 的 **Omni-89** 教程与 `732ccaeb` 的作者报告也已去重归并：Chapter 1 Step 4 上演 `spawn→wait_wave_ready→register_stage→started`，并用独立 thinker 死亡例阻止 request route。作者矩阵为 **28 入口、63 舞台状态＋16 deep 状态、`failures=[]`**，最低 **11.760296 CSS px**，77 页 build 与目标硬门通过，作者自评 Step 4 **24/24**。协调实读一张末相代表图，但未固定复审，Omni-89 不关闭、不改分。
- 本轮新增 **10 个 P1**、关闭 **0**；逐行复算共 **275 项：126 项有效开放（P0 5／P1 53／P2 68）、3 STALE、146 关闭**。upstream 保持 `ca3ed927`。未跑完整全书浏览器矩阵、真实模型、训练、Voxt、CI、GPU、全站回归或主人最终验收。

## 作者材料归并：k1 `df62dd09`、k2 `0ec53e9d`（2026-12-01 05:03）

- 三个 pending 队列均为空，本轮只从 Git 去重归并两份新作者报告，不做固定复审、不核销 finding、不改评分；总账保持 **265 项：116 开放（P0 5／P1 43／P2 68）、3 STALE、146 关闭**。
- k1 `df62dd09` 上报 Omni-82 的 Chapter 15 Steps 1／4 空候选响应与租约释放，以及同批 Step 4 长路径断行材料。作者矩阵为 **48 舞台状态＋16 deep 状态、`failures=[]`**，77 页 build 与目标硬门通过；作者自评两步各 **23/24**，Omni-82／88 均仍待协调固定复审。
- k2 `0ec53e9d` 上报 ML-81 的 Chapter 8 Steps 2→3 训练记录接缝。作者矩阵为 **24 舞台状态＋16 deep 状态、`failures=[]`**，77 页 build 与目标硬门通过；作者自评两步各 **24/24**，ML-81 仍待协调固定复审。后续活跃工作不继承这些作者结果。
- `830cd6c..0ec53e9d` 的 diff check 通过，第 1 本受保护英文路径零 diff；upstream 保持 `ca3ed927`，没有新增非重复差距。代表图 `/Users/shuohuang/code/hmz-work/ls-k2-1201-044125/.bot/out/ml81-after/s3-en-desktop-direct.png` 已由主线程实读，但不据此形成固定 verdict。

## 固定复审：ML-75、Omni-81、ML-76（2026-12-01 04:30）

- [x] 分别固定 k2 `46b0deef`、k1 `d29a1bff`、k2 `f594ea73`，只用 `git archive` 干净快照复审。固定后远端 `tutorials` 又推进到 `dfb6a572`（ML-79）和 `daedc84b`（ML 16 deep 源码路径换行）；这些教程后续及三线活跃 dirty 不继承本轮 verdict。`830cd6c` 补交的 ML-75／76／79 合并作者报告已归并，只算作者材料，ML-79 仍待固定复审。k1 的 `rc=1` 回执和 runner 回收工作树不改变 `d29a1bff` 的独立复审。本轮以固定提交和协调复审为据，不以作者自报销项。
- **ML-75 关闭，ML 16 Steps 3–4 定点 48/48 GO。** 两步各 **24/24**，新增内容洞和显示洞均为 **0**。Step 3 分开独立 `batch_inference.py` 工具与 PPO 入口、glue、engine wrapper；Step 4 使用另一份 weight-update 日志计时一个 `q_proj` tensor，不再把五文件画成同一 request 必经路径。固定复跑 **24 舞台状态、12 截图、`failures=[]`**，最低 **11.760417 CSS px**；77 页 build、九步 transcript／readability、deep／zh／mobile／diff checks 全过，transcript SHA-256 `02392b7191adf557b80dea480771ca69d8b59a4c805639203eaddfc8e0889dec`。作者首轮英文 Step 4 图受中文语言初始化污染，协调修正审计初始化后重跑，未采用错图。代表图 `state/coord-ml75-46b0deef/.bot/out/ml75-fixed/s4-en-desktop-direct.png`。
- **Omni-81 关闭，Omni 03 Step 4 定点 24/24 GO。** normal 在 phase 2 合并并清空；abort 在 phase 2 保留 `{audio:A0}`，到 phase 3 的 `abort(A)` 后才清空，phase 4 拒收晚到 text。固定复跑 **30 舞台状态＋6 deep、`failures=[]`**，最低 **11.760417 CSS px**，drawer 焦点进入、Escape 关闭和焦点返回全过；77 页 build、五步 transcript／readability、deep／zh／mobile／diff checks 全过，transcript SHA-256 `7fa699c49b04b62ca6e54a5caae4b67c8c494287d2c33e77c4adcffebd7ac1fd`。代表图 `state/coord-omni81-d29a1bff/.bot/out/omni81-fixed/en-desktop-direct-p2.png`。
- **ML-76 关闭，ML 16 Steps 8–9 定点 48/48 GO。** 两步各 **24/24**，新增内容洞和显示洞均为 **0**。双语 deep 不再称 ML 16 为全书最后一章，Step 9 Next 接 ML 17 Step 1 的固定 DP 长尾。固定复跑 **24 舞台状态＋12 deep、12 截图、`failures=[]`**，最低 **11.760417 CSS px**，page／deep overflow 均为 0，drawer 焦点返回全过；77 页 build、九步 transcript／readability、deep／zh／mobile／diff checks 和过期终章措辞检查全过，transcript SHA-256 `32338cdefaf2ad6eb0d9a886544a6c6e1155544771f333f50509570ea375ed31`。在 `f594ea73` 上另跑 ML-75 回归仍为 **24 舞台状态、12 截图、`failures=[]`**。代表图 `state/coord-ml76-f594ea73/.bot/out/ml76-fixed/s9-en-desktop-direct.png`。
- 本轮关闭 **ML-75／76、Omni-81**，新增 **0**；逐行复算共 **265 项：116 开放（P0 5／P1 43／P2 68）、3 STALE、146 关闭**。upstream 保持 `ca3ed927`，最大差距仍是中文 Ch.03 全章机制动画和 Ch.10 Step 3 完整 admission 预算。未跑真实模型、训练、Voxt、CI、GPU、全站回归或主人最终验收。

## 作者材料归并：k1 `75cf732b`（2026-12-01 03:45）

- 三个 pending 队列均为空，本轮没有 queued head 可固定复审。只从 Git 去重归并 k1 `75cf732b` 的 Omni 05 Step 4 作者报告：header 提供 request 与非 tensor 结构，copied bytes＋`TensorMeta` 还原 tensor，二者合成 payload 后先 ACK 再进入 input handler。目标路径到 `origin/tutorials=75cf732b` 零后续 diff，transcript SHA-256 为 `aab9571d7e4b640f1641e96667f23398369e28246abf15e7c40a7e58bc791d7a`。
- 该提交和 k2 `b9c43baa` 均只算待审材料，不继承旧 verdict；Omni-73、ML-74 保持开放。旧 k2 工作树的 ML-75 dirty 已登记，新的 k2 工作树改做 ML-79，避免重复覆盖。总账逐行复算仍为 **265 项：119 开放（P0 6／P1 45／P2 68）、3 STALE、143 关闭**，新增和关闭 finding 均为 **0**。

## 固定复审：Voxt 21 `429f98f6`（2026-12-01）

- 固定 `429f98f6dd2795bf8f748805bbb5d12f0b8b99f6`，只评 d 最新 head；`570800f5` 是其祖先，不另逐批评。目标组件、MDX、双语 deep 与 transcript 到 `origin/tutorials=b9c43baa` 零后续 diff。关闭 **Voxt-28／29／30**，Voxt 21 从 **141/144 NO-GO** 恢复 **144/144 GO**；总账复算为 **265 项：119 开放（P0 6／P1 45／P2 68）、3 STALE、143 关闭**。
- Step 3 的 caption、舞台和 MDX 已分别写清历史替换、词典按词条合并、会议同 ID 不动；Step 4 把「一个数据块」限定在同卷硬链接，跨卷复制仍不下载。主线程冷读六步 transcript 与 Steps 3／4 英中末相实图，新增内容洞和显示洞均为 **0**。
- 协调复跑 **240/240 状态**：`missing=[]`、`targetFailures=[]`、`nullTargetCount=0`、`crossingCount=0`，最低 **10.130859375 CSS px**。77 页 build、六步 readability／deep-check／zh-check、英中三宽度 mobile、中文逐步字号门及 diff check 全过；transcript **1,605 词、0 flags**，SHA-256 `cf0bed52cf92314900139b97a1c173d628ff4ce6785ad89570e42a7a78c2fdb5`。
- 首轮临时 Vite 配置未允许 `node_modules` 真实路径，hydration 失败，相关浏览器结果全部弃用；修好临时配置、核实 direct step 后重跑才给 verdict。代表图 `/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/ls-coord-1201-voxt21.YPr7Lq/repo/.coord/shots-fixed/s3-en-desktop.png`。未跑真实 Voxt、模型、GPU、全站回归或主人最终验收。

## 质量报告入库：Omni `omni-1201-0158`（2026-12-01）

- 报告固定 `74d14c62`，原有 **26 项（P0 1／P1 8／P2 17）**。本轮按上限只入库经当前源码、五个 pinned SGLang-Omni 提交及新鲜 DOM／实图复核的 **10 项**，登记为 **Omni-81～90（P0 1／P1 8／P2 1）**；其余 **16 个 P2** 留在原报告，未提前关闭。Omni-73 的泛化覆盖项、CH-48 的共享控件和 ML-21／22 的共享 drawer 焦点不重复立项。
- 原报告引用的 `quality-evidence.json`、OCR 与 `quality-shots` 已不可得，不把缺失附件当已读证据。主线程重新截取并实读 **Omni-81**：phase 2 同时出现 `partial_results[A]=—`、`abort=not yet`、`requests[A]=A`，代表图 `/Users/shuohuang/code/hmz-work/ls-k2-1201-012135/.bot/out/coord-omni-1201-quality/omni03-s4-phase2.png`。k1 继续负责这一项；当前 `66520c82` 仍在 abort phase 2 清空该记录，协调不改其文件、不提前销项。
- **Omni-88** 新鲜复测 360 px drawer 为 `clientWidth=360、scrollWidth=401`，长 code 宽 `376.609375 CSS px`，430 px 不横溢；**Omni-90** 在 Step 7 phase 4 读到 429／503 caption，而 SVG `aria-label` 仍是 Step 1 的 0／5 ms 收集延迟。其余七项均由当前教程与 pinned 实现逐项对照后入库；没有据作者自报关闭任何 finding。
- EVAL 只新增本轮支持的七条执行门：事件与清理 happens-before、性能分母与失败样本、优化失败／释放反例、TP 跨进程请求、路由空候选集、逐步 SVG accessible name、启动就绪链。close→reopen 与共享列表重排等未入库建议不添规则；备份为 `state/quality/EVAL.md.before-omni-1201-0158`。
- 同轮从已提交作者报告去重合并 **5 个新章节**：k1 `66520c82` 的 Omni-73 清理、k2 `52f918f9／6c8074a8` 的 ML-73／70、d `570800f5／429f98f6` 的 Voxt-30 后续与回归修正。它们仍是待固定复审材料，不改 verdict。journal 现为 **1,121,102 bytes、243 chunks／243 unique／0 exact duplicates**，SHA-256 `c716cb4a24b2e9470f750959323329386f4ce457e33fc9dbea2f42b67b6daf42`。
- 逐行复算共 **265 项：122 项有效开放（P0 6／P1 47／P2 69）、3 STALE、140 关闭**。本轮只做质量入库与记录协调，未重跑 build、全站浏览器矩阵、真实模型、训练、Voxt、GPU 或主人最终验收。

## 定点复审：k1 Omni-25、d Voxt 21、k2 ML 19（2026-12-01）

- [x] 统一固定 `74d14c62`，覆盖 k1 `b5a744ed／11d6589e`、d `ff93148b` 与 k2 `74d14c62`；三章均通过 **77 页 build** 和各自目标静态、readability、deep、中文、mobile、transcript 与 diff 门。Omni／Voxt 目标路径到收尾 `origin/tutorials=492aecd0` 零后续 diff；ML 19 后续 `3a11c3d3／dbaf77eb／492aecd0` 与所有活跃 dirty 不继承本 verdict。超时或误标的旧 Omni／ML `r2` 不计证据，主线程完成固定 transcript／deep 冷读、算数和代表实图裁定。
- **k1：Omni-25 关闭，Chapter 4 Steps 5–6 定点 EVAL 48/48 GO。** done／error／close、迟到 chunk 丢弃和同一 `stream_state` 的 state→payload→restored state 均逐相形成。新鲜 r3 为 **12 舞台入口、39 舞台状态＋16 deep 状态、`failures=[]`**，最低 **11.760416666666666 CSS px**；direct／previous 末相与三字段身份一致。两步各 **24/24**，内容洞和显示洞均为 **0**。Omni-32 独立保留，不扩成整章 GO。
- **d：Voxt 21 六步完整 EVAL 141/144 NO-GO，新增 Voxt-28／29／30。** 六步分为 **24／24／22／23／24／24**，内容洞 **2**、显示洞 **1**。词典记录不含 `legacy-<old id>`、会议同 ID 跳过，推翻 Step 3 三类记录都只更新的说法；`os.Link` 失败会 `copyFile`，推翻 Step 4 无条件不占第二份空间的说法。Step 3 英文桌面的焦点框与收尾问题相交 **204.1875×7.140625 CSS px**，实图和几何均确认。新审计只覆盖 **12 个双语桌面末相、`failures=[]`**，最低 **14.805556 CSS px**，不借它另发整章机制 GO。
- **k2：ML 19 六步机制 GO，完整 EVAL 143/144 NO-GO，新增 ML-97。** 新鲜 r3 为 **33 入口、180 舞台状态＋48 deep 状态、`failures=[]`**，最低 **10.130859375 CSS px**，重叠与出界均为 **0**。六步分为 **24／24／24／24／24／23**，内容洞 **1**、显示洞 **0**。固定 Step 6 台上只有 `T/C=512` 与 `511 boundary carries`，`512−1=511` 仅在 deep，原 #3 保 **1/2**；后续把减法搬上舞台的提交不倒改固定分数。
- 本轮关闭 **Omni-25**，新增 **Voxt-28／29／30、ML-97**；逐行复算共 **255 项：112 项有效开放（P0 5／P1 39／P2 68）、3 STALE、140 关闭**。upstream 保持 `ca3ed927`，最大差距仍是中文 Ch.03 全章机制动画和 Ch.10 Step 3 完整 admission 预算。未跑真实模型、Voxt、训练、CI、GPU、全站回归或主人最终验收。

## 定点复审：d Voxt-25／26／27 与 Ch.12 小字、k1 Omni-08（2026-12-01）

- [x] 只审 queued heads：d `3df076ef／1f5b0f74`、k1 `f1554b1b`、d `2f02ff16`。三个固定快照均通过 **76 页 build** 和各自目标静态、readability、deep、中文、mobile、transcript 与 diff 门。d 的目标组件和 Voxt 09 双语 deep 到收尾 `origin/tutorials=ff93148b` 零后续 diff；k1 后续 `b5a744ed／11d6589e` 已改 Chapter 4，不继承 `f1554b1b` 的 verdict，k2 `e53e9abf`、d `ff93148b` 与所有活跃 dirty 同样不继承。独立 reviewer 因 `Invalid or unauthorized API key` 未计证据，文本冷读、算数和代表实图裁定由主线程完成。
- **k1：Omni-08 关闭，Chapter 4 Steps 1–4 定点 EVAL GO。** payload 附着、`im_end` 排除和逐请求 decode 排除在同一请求对象上形成；协调矩阵 **24 舞台入口、60 舞台状态＋32 deep 状态、`failures=[]`**，最低 **11.760416666666666 CSS px**。四步各 **24/24**，合计 R1–R5 **40/40**、机制 R6 **8/8**、易读 **48/48**、原十二项 **96/96**。Omni-25／32 与后续 Step 5 工作独立，不扩成当前整章 GO。
- **d：Voxt-25 关闭，Voxt 07 五步完整 EVAL 120/120 GO。** Step 3 原 #4 恢复 **2/2**、该步恢复 **24/24**；英中桌面及三宽度手机共 **240 状态**，文字重叠与 SVG 出界均为 **0**。R1–R5 **50/50**、机制 R6 **10/10**、易读 **60/60**、原 #4/#5 **20/20**，Voxt-07 机制 verdict 不回退。
- **d：Ch.12 桌面小字定点 GO，不新建 finding，也不重打整章分。** ready-gated 串行复跑 `en-1440／zh-1440／en-390／zh-390` 各 **30 状态**，合计 **120 状态、`failures=0`**；最低 **10.247306／10.975404／12.348366／12.348366 CSS px**，重叠、出界和 `.motion-focus` 检查通过。首轮 **13 个手机失败**是水合／viewport 采集伪影，不是教程缺陷。作者标签「Voxt-12」不对应台账已关闭的 Ch.1 **Voxt-12**，后者保持不动。
- **d：Voxt-26／27 关闭，Voxt 09 九步完整 EVAL 216/216 GO。** Step 7／8 的 **48 个目标手机状态**零相交、零出界；九步 **72 个 deep 状态** `failures=[]`、正文零横溢。七步的原 #4 各恢复一分，Step 7 不重复扣；R1–R5 **90/90**、机制 R6 **18/18**、易读 **108/108**、原 #4/#5 **36/36**。宽探针仍有 **otherOverlaps=10**，本 verdict 不宣称全章所有文字零重叠。
- 四份作者报告已存在于 journal，未重复追加；本轮只新增一段协调记录。关闭 **Omni-08、Voxt-25／26／27**，新增 **0**；逐行复算共 **251 项：109 项有效开放（P0 5／P1 38／P2 66）、3 STALE、139 关闭**。upstream 保持 `ca3ed927`，最大差距仍是中文 Ch.03 全章机制动画和 Ch.10 Step 3 完整 admission 预算。未跑真实模型、Voxt、训练、CI、GPU、全站回归或主人最终验收。

## 定点复审：d Voxt-08、k1 Omni-11／80、k2 ML 18（2026-11-30）

- [x] 固定 d `49bb89a5`、k1 `1caced07`、k2 `291a5f51`；三个目标路径到收尾 `origin/tutorials=1f5b0f74` 均为零后续 diff。d 后续 `3df076ef／1f5b0f74`、k1 后续 `f1554b1b`、k2 后续 ML 19 与所有活跃 dirty 不继承本 verdict。三个独立 reviewer 均因 `Invalid or unauthorized API key` 失败，不计独立复审证据；文本冷读、算数与实图裁定由主线程完成。
- **d：Voxt-08 关闭，九步机制 GO；新增 P2 Voxt-26 与 P1 Voxt-27，完整 EVAL NO-GO。** cutoff、Retry 同行更新、JSONL／Markdown 生成和 socket／audit 切换均已在同一对象上发生。舞台复跑 **54 入口、240 状态**无身份错；30 条 `p0→p1` 是五个全相位步共有的初始 hold，后续每个转移均有对象变化，不记教程失败。真实呈现问题为 Step 7 中文 390 px 的「循环」与 JSONL 示例相交（direct／previous 各一），以及 **34 个 deep 状态**的 `.deep-body` 横溢，覆盖 Steps 1／2／3／4／5／7／9。七步各扣原 #4 一分，Step 7 不因两个 finding 重复扣同一项；全章为 R1–R5 **90/90**、机制 R6 **18/18**、易读 **108/108**、原十个非视觉项 **180/180**、原 #4/#5 **29/36**、原十二项 **209/216**。原始 race 报告保留，不把 identity／mechanism 采集失败记为教程失败。
- **k1：Omni-80 关闭，Omni 08 八步完整 EVAL GO，原十二项 192/192。** `sampling · in + out` 文字宽 **118.828125 CSS px**、卡片宽 **157.828094 CSS px**，左右净距约 **19.5 CSS px**，溢出 **0**。Omni-11 只扩 Steps 2–3 定点 GO：两步均 **10/10、2/2、12/12、24/24、0 洞**，审计 **12 入口、48 舞台＋8 deep＝56 状态、`failures=[]`**；整项继续开放，Step 6 仍受 Omni-68 约束。
- **k2：ML 18 五步机制 GO，完整 EVAL NO-GO，原十二项 115/120。** ML-68 的 phantom `Next`、ML-71 的请求生成状态桥、ML-77 的两步构造调度假设和 ML-80 的切换成本分别扣分；不伪造满分或完整 GO。ML 17 固定 `cb6f8554` 的 **144/144 GO** 保留，但当前树因 ML 18 ready 新增 ML-88，Step 6 为 **23/24**、当前章为 **143/144 NO-GO**。
- `ml-sys-1130-2327` 按同对象去重后入库 **29 项：P0 0／P1 13／P2 16**，编号 **ML-68～96**。ML-32／36／54／56／57／58／64 不重复建行；ML 05/9 的累计 ITL 与 ML 01/2 是不同对象，另列 ML-85。报告没有图像输入，相关 finding 只采其源码、DOM、几何与 pinned-source 证据，不写成报告已实图目检。
- 本轮关闭 **Voxt-08、Omni-80**，新增 **31 项**；逐行复算共 **251 项：113 项有效开放（P0 6／P1 39／P2 68）、3 STALE、135 关闭**。upstream 保持 `ca3ed927`，最大差距仍是中文 Ch.03 全章机制动画和 Ch.10 Step 3 完整 admission 预算。未跑真实模型、Voxt、训练、CI、GPU、全站回归或主人最终验收。

## 定点复审：d Voxt-07、k1 Omni-02／76（2026-11-30）

- [x] 固定快照 `c971b8f574fc6cca7d145485ed3650fd8de21f09`，覆盖 d 的 Voxt-07 目标提交 `bec7d8d9／3ebd7690／c4ab83fb` 与 k1 的 `bb37148b／c971b8f5`。六个目标 deep 文件及组件、transcript 均与固定提交一致；到收尾 `origin/tutorials=291a5f51` 无目标路径后续 diff。k2 后续 ML 18 提交和所有活跃 dirty 不继承本 verdict。
- **d：Voxt-07 关闭，五步机制 GO；新增 P2 Voxt-25，完整 EVAL 仍 NO-GO。** R1–R5 **50/50**、机制 R6 **10/10**、易读 **60/60**、原十个非视觉项 **100/100**、原 #4/#5 **19/20**、原十二项 **119/120**；内容洞 **0**、显示洞 **1**。同一焦点字段、判定、文字／光标和两种剪贴板路径均逐相变值，other-writer 不再经过恢复状态。协调复跑 **30 项机制矩阵、0 failures**，组件与 transcript 从 `3ebd7690` 到固定头零 diff。
- **新增 P2 Voxt-25：Voxt 07 Step 3 中文 390 px 末相文字重叠。** 「循环」与「出处：deliver.go · Writable()、check()」相交约 **23.53×6.77 CSS px**；Step 3 原 #4 保 **1/2**、该步 **23/24**，其余四步 **24/24**。这不回退 Voxt-07 的机制 verdict。实图：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261130-voxt07/d/.coord/s3-zh-390-final.png`，几何：`.../d/.coord/capture-report.json`。
- **k1：Omni-02 关闭，Omni-76 关闭；Omni 01／03 分数保持。** Chapter 3 英中桌面全相位复验为 **44 状态、0 failures**，最低可见字号 **14.805556 CSS px**，最后的 Chapter 3 子项关闭，其他章 verdict 不回退。Omni 01 保持 R1–R5 **50/50**、机制 R6 **10/10**、易读 **60/60**、原十二项 **120/120**；Omni 03 分别为 **50/50、10/10、60/60、119/120**，仍只由 Omni-54 扣原 #10 的 1 分。
- 三章固定快照通过 **74 页 build**、目标 readability／deep-check／zh-check、英中三宽度 mobile 六组检查和 diff check。drawer 复验为 Voxt 07 **40/40**、Omni 01 **40/40**、Omni 03 **40/40**，均零失败、零横溢。Voxt 07 transcript **1,390 词**，SHA-256 `9afb9ef213719f610340fdbf640ec505060b87f7e38e1b50d76abc17fec0c3ee`；主线程完成文本冷读、算数复核与代表实图检查。
- 本轮关闭 **Voxt-07、Omni-76、Omni-02**，新增 **Voxt-25**；逐行复算共 **220 项：84 项有效开放（P0 7／P1 25／P2 52）、3 STALE、133 关闭**。upstream 保持 `ca3ed927`，最大差距仍是中文 Ch.03 全章机制动画和 Ch.10 Step 3 完整 admission 预算。未跑真实模型、Voxt、训练、CI、GPU、全站回归或主人最终验收。

## 定点复审：d `eabff1b4`、k1 `89e502c8`（2026-11-30）

- [x] 只审 d `eabff1b4d4ae43fb8e3b0e3f3a38a481fe09626c` 的 Voxt-24 与 k1 `89e502c8e66e05e170b1a3c295a4dec0bfede31a` 的 Omni-79。两个目标路径到收尾 `origin/tutorials=e0175af1` 均无后续 diff；d 后续 `69ee14a1／e0175af1` 的 Voxt-07 和三线活跃 dirty 不继承本 verdict。主线程完成固定 transcript 冷读、算数复核和实图检查。
- **d：Voxt-24 关闭，Voxt 05 八步完整 EVAL GO。** R1–R5 **80/80**、机制 R6 **16/16**、易读 **96/96**、原十个非视觉项 **160/160**、原 #4/#5 **32/32**、原十二项 **192/192**；内容洞 **0**、显示洞 **0**。Step 6 的原 #4 恢复 **2/2**，八步均 **24/24**；Voxt-05／20 的机制 verdict 不回退。
- d 固定快照通过 **74 页 build**、八步 readability、deep-check、zh-check、英中三宽度 mobile、中文目标步字号门、diff check 和 pinned transcript 零 diff。双语三宽度首末相 **12 个手机状态**全过，说明行在 Header 内的最小余量为 **5.61 CSS px**，与正文最小间距 **19.60 CSS px**；Steps 2／5／6 的 **18 入口全相位矩阵**也全过。transcript **1,080 词**，SHA-256 `f87e982ef5adce9471df4d83ba70c9e1c6d4415c588c77737b6575354b704d39`。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261130-p2fixes/d/.coord/`。
- **k1：Omni-79 关闭，八步机制 GO；完整 EVAL 因新增 Omni-80 仍 NO-GO。** R1–R5 **80/80**、机制 R6 **16/16**、易读 **96/96**、原十个非视觉项 **160/160**、原 #4/#5 **31/32**、原十二项 **191/192**；内容洞 **0**、显示洞 **1**。英文 `voice matches input` 与中文「音色对照输入」在桌面和手机末相均在所属卡片内，原 **17.883／11.477 CSS px** 溢出均降为 **0**。
- k1 固定快照通过 **74 页 build**、八步 readability、deep-check、zh-check、英中三宽度 mobile、中文目标步字号门、diff check 和 pinned transcript 零 diff。协调矩阵 **120 状态、`failures=[]`**，覆盖八步、双语桌面、中文手机、两种入口与 deep；目标 voice 文本的六个末相均为 **0** 溢出。transcript **2,177 词**，SHA-256 `0af0d6c720bb9e348a409b9a439916542531597991520e5b85acc2c6d7e8e644`。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261130-p2fixes/k1/.coord/`。
- **新增 P2 Omni-80：Omni 08 Step 8 英文桌面的 SAME INPUT 正文越出卡片。** `sampling · input + output` 左右各出 **1.422 CSS px**，中文与手机为 **0**。该文本从 `098e68f68` 起未变，不是 `89e502c8` 引入；主线程实图可见文字碰到两侧边框。Step 8 原 #4 保 **1/2**、该步 **23/24**，其余七步 **24/24**。证据：`.../k1/.coord/omni79-all-card-bounds.json` 与 `.../k1/.coord/omni03-final-matrix/s8-en-desktop-direct-p2.png`。
- 本轮关闭 **Omni-79、Voxt-24**，新增 **Omni-80**；逐行复算共 **219 项：86 项有效开放（P0 9／P1 26／P2 51）、3 STALE、130 关闭**。upstream 保持 `ca3ed927`，最大差距仍是中文 Ch.03 全章机制动画和 Ch.10 Step 3 完整 admission 预算。未跑真实模型、Voxt、训练、CI、GPU、全站回归或主人最终验收。

## 定点复审：d `18a0d266`、k2 `cb6f8554`（2026-11-30）

- [x] 只审 d `18a0d266d415abc049d4d3c69b5d4f3a6c340b6e` 的 Voxt-06 与 k2 `cb6f8554098f40f2e19570aa18a1766cf5d5fbb6` 的 ML 17 Steps 4–6；统一快照为 `cb6f8554`。k1 后续 `56bb06cf／71f87d31／89e502c8`、d 后续 `eabff1b4`（Voxt-24）与所有活跃 dirty 不继承本 verdict；两个目标路径到收尾 `origin/tutorials=89e502c8` 均无后续 diff。主线程完成文本冷读、算数复核与实图检查，不把作者 scoped GO 当协调 verdict。
- **d：Voxt-06 关闭，八步完整 EVAL GO。** R1–R5 **80/80**、机制 R6 **16/16**、易读 **96/96**、原十个非视觉项 **159/160**、原 #4/#5 **32/32**、原十二项 **191/192**；内容洞 **0**、显示洞 **0**。Step 1 保持 **23/24**（原 #1 为 1），不伪称满分；既有评分卡已验收本章完成，本轮没有其他开放项。`system→history→user` 在同一列表逐格形成且第二次运行只换 user；Transcribe 去 `<output>`、Translate 保留标签、Rewrite 组成标题和正文；三片按序合回；echo 在同一回答格经历 `原文→…→原文` 后失败；截断文本组移入答案卡并以 `Done · ProblemTruncated` 收尾。
- d 固定快照通过 **74 页 build**、八步 readability、deep-check、zh-check、英中三宽度 mobile、中文逐步字号门、目标 `git diff --check` 与 pinned transcript 零 diff。Voxt-06 矩阵为 **30 入口、216 相位、0 failures**，覆盖 Steps 2／4／5／7／8 × 英中桌面／中文 390 px × direct／前步入口的全相位；同对象断言、文字重叠和裁切均通过。主线程实读 Step 7 英文桌面与 Step 8 中文 390 px 图。transcript **1,186 词**，SHA-256 `f1deb92a6ce1a6427a1d63b6be47730d390c72ade3fb544ac50f140bbe424662`。
- **k2：ML 17 Steps 4–6 定点 GO；与已审 Steps 1–3 合并为六步完整 EVAL GO。** 六步合计 R1–R5 **60/60**、机制 R6 **12/12**、易读 **72/72**、原十二项 **144/144**、冷读洞 **0**。Step 4 的旧 v0 writer 在训练期间继续写 2 个后缀，v1 就绪后再写 3 个，最终 `8/8` 都是 v0；Step 5 保留 3 个 v0 token 和抽象生成状态，由 v1 写余下 5 个；Step 6 对照 finish-v0／resume-v1／restart-v1 的保留数 `3/3/0`、后续写入 `5/5/8`、重复旧位置 `0/0/3` 和最终 v1 `0/5/8`。pinned `Awesome-ML-SYS-Tutorial@d1f309b4` 只支持这些策略与权衡，不宣称框架默认支持跨版本 KV 复用，也不推出速度或质量收益。
- k2 固定快照通过 **74 页 build**、六步 readability、deep-check、zh-check、英中三宽度 mobile、中文逐步字号门、diff check 与 pinned transcript 零 diff。修正采集器同时核对当前 step／phase 后，六步审计为 **33 入口、66 时点、33/33 changed、0 failures**，最低 **11.76 CSS px**，文字重叠、SVG 出界和页面横溢均为 0；初轮 `report-r1.json` 保留，未改固定教程。主线程实读 Steps 4／5 英桌面与中文 390 px、Step 6 英桌面与中文 390 px。transcript **1,508 词**，SHA-256 `4870e002b0d6c8ae08c3e12abef9c81a211b0b2e41b544fb4f8cf114bd2f66e5`。
- 本轮关闭 **Voxt-06**，新增 **0**；逐行复算共 **218 项：87 项有效开放（P0 9／P1 26／P2 52）、3 STALE、128 关闭**。upstream 保持 `ca3ed927`，没有新增非重复 finding；最大差距仍是中文 Ch.03 全章机制动画和 Ch.10 Step 3 完整 admission 预算。未跑真实 Voxt、训练、rollout、模型、CI、GPU、全站回归或主人最终验收。

## 定点复审：k1 `f0fd634a`、d `62bcbbc3`、k2 `05911b82`（2026-11-30）

- [x] 只审三个固定 head：k1 `f0fd634a3569e87201de5fa7d6b48309c62fae85`、d `62bcbbc3c62572746365a06095474a3411faa629`、k2 `05911b82bb124a01e4bd514cfd31894fbb7a53b5`。k1 后续 `56bb06cf／71f87d31`、k2 后续 `a7588e3f／443dd452` 与所有活跃 dirty 不继承 verdict；d 的目标路径到收尾 `origin/tutorials=443dd452` 无后续 diff。三个委派冷读者均因 API key 未授权失败，文本冷读、评分和实图复核由主线程完成。
- **k1：Omni-03／12／18／38／65 关闭，Omni-02 的第 8 章子项关闭；八步机制 GO，完整 EVAL 因新增 Omni-79 仍 NO-GO。** R1–R5 **80/80**、机制 R6 **16/16**、易读 **96/96**、原十个非视觉项 **160/160**、原 #4/#5 **31/32**、原十二项 **191/192**；内容洞 **0**、显示洞 **1**。统一 request 时钟、逐步机制变化、小写 `comm_stream_read`、图外标记的 **1.35 s** 和换 flag 后 `restart server` 均在固定树中成立。
- k1 固定快照通过 **73 页 build**、八步 readability、deep-check、zh-check、英中三宽度 mobile、中文目标步字号门、diff check 和 pinned transcript 零 diff。协调矩阵为 **120 状态、`failures=[]`**；有效末相最低 **11.76 CSS px**，24 个 deep 状态最低 **10.76 CSS px**，页面横溢为 0。中文 direct 的早期采样混入英文水合态，其 **4.9 px** 不作中文字号 verdict。transcript **2,179 词**，SHA-256 `bec9d009e757020ae08754d8314f466fd19a04c15c92894d85c8807fc0162a3b`。
- **新增 P2 Omni-79：Omni 08 Step 8 桌面结论文本超出所属卡片。** 英文 `voice match = input reference` 左右各出 **17.883 CSS px**，中文对应行左右各出 **11.477 CSS px**；390 px 中英均为 0。主线程实读桌面与手机图，Step 8 原 #4 保 **1/2**、该步 **23/24**，其余七步 **24/24**。证据：`.../k1/.coord/omni79-card-overflow.json` 与 `.../k1/.bot/out/omni03-final-matrix/s8-en-desktop-direct-p2.png`。
- **d：Voxt-05／20 关闭，八步机制 GO；完整 EVAL 因新增 Voxt-24 仍 NO-GO。** R1–R5 **80/80**、机制 R6 **16/16**、易读 **96/96**、原十个非视觉项 **160/160**、原 #4/#5 **31/32**、原十二项 **191/192**；内容洞 **0**、显示洞 **1**。同一请求对象完成地址选择、model／messages 组正文、完整 key 进 Authorization；`Missing()`／`Ready()`、`asr.<id>`、三轮 relax、SSE `[DONE]`／finish reason 与已输出后的早止不重试均已上演。协调不采用作者逐项重复扣 #1／#2 的 **181/192**，唯一原项扣分是 Voxt-24 的原 #4。
- d 固定快照通过 **73 页 build**、八步 readability、deep-check、zh-check、英中三宽度 mobile、目标中文字号门、diff check 和 pinned transcript 零 diff。协调复跑 Steps 2／5／6 的 **18 入口全相位矩阵**，裁切、卡片碰撞、文字碰撞、实体遮挡、paint 和文本重叠失败均为 0；主线程实读 Step 6 桌面与 390 px 图。transcript **1,080 词**，SHA-256 `f87e982ef5adce9471df4d83ba70c9e1c6d4415c588c77737b6575354b704d39`。
- **新增 P2 Voxt-24：Voxt 05 Step 6 手机 Header 的第三行说明越出底边。** 英中 `one space + full key`／「一个空格 + 完整钥匙」在 360／390／430 px 分别超出 **1.924／1.824／1.691 CSS px**；Step 6 原 #4 保 **1/2**、该步 **23/24**，其余七步 **24/24**。这不回退 Voxt-05／20 的机制 verdict。证据：`.../d/.coord/voxt23-header-footnote.json` 与 `.../d/.coord/s6-en-390-final.png/s6-en-390.png`。
- **k2：ML 17 Steps 1–3 定点 GO，不扩为全章 GO。** 三步合计 R1–R5 **30/30**、机制 R6 **6/6**、易读 **36/36**、原十二项 **72/72**、冷读洞 **0**。固定 DP 长尾、128 完成＋384 pending、r385 的 finish-v0／resume-v1／restart-v1 三种处理和 token 账一致；固定树只有三步，后续 Steps 4／5 不纳入本次分数，也不另建重复 finding；收尾 origin 的当前章为五步。
- k2 固定快照通过 **73 页 build**、三步 readability、deep-check、zh-check、英中三宽度 mobile、中文目标步字号门、diff check 和 pinned transcript 零 diff。修正采集器后的官方审计为 **75 状态、`failures=[]`**，最低 **11.7604 CSS px**、`pageOverflow=0`；主线程实读代表图。transcript **765 词**，SHA-256 `038111b11f10f00235dfa8f4c3dee0fec601a7a08296562b469c158bd4974f8a`。证据：`.../k2/.coord/ml17-full-audit/report.json`。
- 本轮关闭 **7 项**，新增 **Omni-79、Voxt-24**；逐行复算共 **218 项：88 项有效开放（P0 10／P1 26／P2 52）、3 STALE、127 关闭**。upstream 保持 `ca3ed927`，没有新增非重复 finding；最大差距仍是中文 Ch.03 全章机制动画和 Ch.10 Step 3 完整 admission 预算。三线均未跑真实模型、Voxt、训练、CI、GPU、全站回归或主人最终验收。

## 定点复审：d `43019d02`（2026-11-30）

- [x] 只审 `df34544f`、`1a6f7c6b`、`43019d02`。固定树 HEAD 为 `43019d02496ae42c4ac68e902c4ef96dc313e3ab`，五章目标路径到最终 `origin/tutorials` 零 diff，第 1 本受保护英文未改。k1／k2 的交错提交、d 的 Voxt-20 与活跃 dirty 不继承本 verdict。
- **Voxt-21／22 关闭；六个目标步定点 GO，不扩为五章完整 EVAL GO。** 五处图外数值或代码标识已在英中 deep 明示 `not drawn`／「未画出」；Ch.6 Step 5 的长路径可换行，Ch.11 Step 4 的表格不再横向裁切。舞台、caption 和组件未改，既有步分不动。
- 协调重跑通过 **73 页 build**、六步 readability、五章 deep-check／zh-check、五章 transcript 重生成零 diff，以及 **12 组英中 mobile（36 个视图）**。修正检查器只读可见 SVG 文本并按实际记法识别 `6–7 s` 后，**18／18 内容状态**采齐相位与 counter，图外标记和反向缺席检查通过；**48／48 drawer／page-overflow 状态**的 deep 与页面横溢均为 0。
- 主线程实读中文 390 px 的 Ch.6 Step 5、Ch.11 Step 4 和其余代表图：路径完整换行，表格与图外标记可读，冷读新增洞 **0**。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-1130-1801-voxt.Q7hvxK/`。未跑真实 Voxt、GPU、全站回归或主人最终验收。

## 定点复审：k2 `d0be249c`、k1 `ba080c1e`（2026-11-30）

- [x] 只审固定提交：统一快照为 `ba080c1e0f9763414a2df5a4f195f0f1fd9d4d7a`，其中 k2 的 ML 16 目标路径与 `d0be249c7b73e5932719dd7fac029b617d99cff4` 逐字相同，k1 的目标就是 `ba080c1e`。后续 k1 `bc0a4679 f3e2324c f217e202 092d3b4f 6691c376 5717cb9f`、d `929f4a4b` 和活跃 dirty 不继承本 verdict。收尾时这些后续提交对本批目标路径仍为零 diff；未 pull、reset、clean、提交或推送 dirty 主 checkout。
- **k1：Omni-16 保持关闭，八步机制 GO 不回退；完整 EVAL 仍 NO-GO。** 固定后续手机修复保留同一迟到 chunk 撞 FENCE、Step 7 的 **1.32 px/ms** 和 Step 8 的 **228÷2600 px/ms**；双语 deep 与相位一致。R1–R5 仍为 **80/80**、机制 R6 **16/16**、易读 **95/96**、原十二项 **191/192**，新增冷读洞 **0**。Omni-55／77／78 独立保留，Step 8 英文桌面的 `OLD REPLY` 遮挡仍在。
- k1 固定快照通过 **73 页 build**、八步 readability、目标 deep-check／zh-check、英中三宽度 mobile、中文目标步 mobile、diff check 和 pinned transcript 重生成零 diff。协调重跑为 **60 入口、168 舞台状态、15 deep 状态、0 failures**，最低 **11.76 CSS px**。主线程实读 Steps 3／7／8 中文手机与 Step 8 英文桌面代表图。transcript **2,348 词**，SHA-256 `297c68a11d8ba7eb26d86992cd3a9ec2cc0805374dc00ae7885cafe49ebfa1fa`。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-1130-1525.xuFKP3/coord-omni16/`。
- **k2：ML 16 Step 7 定点 GO，不扩为九步完整 EVAL GO。** R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **24/24**、冷读洞 **0**。小学生复述：「代码合进主线，不代表自动检查真的跑过；要看保留下来的记录。」台上分开保留代码、本地测试、CI 证据缺口和评审结果，没有把 merge 当成 CI 通过。deep 明确当前 CI 规则与本地日志边界，Steps 6→7→8 的问题和回答相接；Steps 8／9 只作接缝回归，不借本步满分。
- k2 固定快照通过 **73 页 build**、九步 readability、目标 deep-check／zh-check、英中三宽度 mobile、中文 Steps 7–9 mobile、diff check 和 pinned transcript 重生成零 diff。协调在固定快照重跑旧 k2 工作树留下的审计脚本，结果为 **63 状态、0 failures**，最低 **11.76 CSS px**；主线程实读 Step 7 英桌面和中文手机终态。transcript SHA-256 `1131e0e060842272fd2df95b62514a94afab18c102c91315e3366a9d9ea28e2f`，两条 Step 7 zero-to-sglang 链接均返回 **200**。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-1130-1525.xuFKP3/repo/.bot/out/z25-pr-evidence-audit/`。
- 两个委派冷读者均因 API key 未授权失败，未计证据；以上文本冷读、评分与图片检查由主线程完成。两线均未跑真实模型、Voxt、SGLang、CI、GPU、FDB、音频质量、全站回归或主人最终验收。
- 本轮新增、关闭 finding 均为 **0**。逐行复算共 **216 项：102 项有效开放（P0 14／P1 34／P2 54）、3 STALE、111 关闭**。upstream `ca3ed927` 没有 Omni 12 或 ML 16 同 slug 路径，本次对照没有新增非重复 finding。

## 定点复审：d `881a8246`、k2 `a65e553e`、k1 `d4f5b908`（2026-11-30）

- [x] 只审固定 head：d 为 `881a8246c266d0c63210e0beac204cfcb8df142e`，目标提交 `d48f51fe 76360b3c 318d836a 881a8246`；k2 为 `a65e553e6109040a181ad78bec7d5078e8dd2112`；k1 为 `d4f5b9088cd3dc9aa48eedd920bd1ca7a08c9bec`，目标提交 `519813d6 e1adcdac 04e32ac3 79929b78 d4f5b908`。交错的 k2 ML 16 提交 `ae975631 105b1251 ee8830ef`、其他交错与后续提交及活跃 dirty 不继承本 verdict。固定目标路径到收尾 `origin/tutorials=881a8246` 均无后续 diff；未 pull、reset、clean、提交或推送 dirty 主 checkout。
- **d：Voxt-17 关闭，只验收六主题覆盖矩阵与舞台落点，不扩为四章完整 GO。** 最终矩阵为 **1 shown＋97 named only＋48 omitted＋0 deferred＝146**，#4497 是唯一 shown 行；Ch.11 Step 4 的第一个请求先等 server ready，再等到第一段文字。公开测量 head、setup、负结果和未闭环项保留，merge、OPEN、CLOSED、Beta 或 checks 不当作性能验收。Ch.11 舞台审计 **6 状态、0 failures**，最低 **11.076 CSS px**。
- d 固定快照通过 **73 页 build** 与目标静态门；`voxt-perf-check` 为 **40 deep 文件、248 comparison tokens、25 SPECs／130 metric checks、127 constants、0 failures**，负自检全过。五份受影响 transcript 为 **1,148／1,109／1,200／1,516／1,690 词**，固定重生成零 diff。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-1130-1456/d/repo/.bot/out/voxt17-stage-audit/`。
- **d：Voxt-18 关闭，Steps 4–6 定点 GO；不据定点修复补记六步完整 EVAL GO。** `hotkey.Route` 决策表、tap 安装后的回读验证及 speechRecognition／screenRecording／systemAudio 三道权限门均已上演，原三步分数不重打。协调矩阵覆盖 **36 入口、234 相位、0 failures**，最低 **14.064 CSS px**；主线程已读三张桌面／手机代表图。transcript **1,028 词**，SHA-256 `f8fdc0999eac070520477b5f6a0dbeb731986387e2aaa75ae51118f72d85d38a`。证据：`.../coord-voxt18/`。
- **k2：ML-49 关闭，Steps 4–6 定点 GO；完整 EVAL 仍 NO-GO。** Step 4 以 `O = previous prompt end` 和固定尾部距离放置 checkpoint，Steps 4／6 对照固定位置与内容分叉候选点，并明确分叉边界不保证 state 已保存；没有采用无来源的 `O=5,560` 推导。协调审计 **45 状态、45 PNG、`failures=[]`**，最低 **11.76 CSS px**，主线程已读三张代表图。ML-31／59 独立保留。
- k2 固定快照通过 **73 页 build**、六步 readability、deep-check、zh-check、英中三宽度 mobile、diff check 和 pinned transcript 重生成零 diff。transcript **1,456 词**，SHA-256 `71cfed6d06d869273c295fc04a3ada5dcd77bbfb4da7da87458154c784c6ac19`。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-1130-1456/k2/repo/.bot/out/ml49-checkpoint-audit/`。两线均未跑真实 Voxt、SGLang、模型、GPU、全站回归或主人最终验收。
- **k1：Omni-16 关闭，八步机制 GO；完整 EVAL 仍 NO-GO。** R1–R5 **80/80**、机制 R6 **16/16**、易读 **95/96**、原十二项 **191/192**、新增冷读洞 **0**。D−H 区间、每个策略接收同一打断、QUEUED／RUNNING→DROP／ABORT、迟到 chunk 撞击 FENCE、Unit／录音时钟均在同一对象上变化；Steps 4–6 保留 KEEP／DROP。协调矩阵 **45 个唯一状态、0 failures**，最低 **11.76 CSS px**。首轮六条 Step 2 失败是协调脚本沿用旧末相 4，修正为源码末相 7 后重跑六状态全过，原始报告保留；未改固定教程。Omni-55／77 与下方新增 Omni-78 继续阻止整章 GO。
- k1 固定快照通过 **73 页 build**、八步 readability、目标 deep-check／zh-check、英中三宽度 mobile、diff check 和 pinned transcript 重生成零 diff。transcript **2,348 词**，SHA-256 `297c68a11d8ba7eb26d86992cd3a9ec2cc0805374dc00ae7885cafe49ebfa1fa`。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-1130-1456/k1/repo/.bot/out/coord-omni16/` 与 `.../coord-omni16-step2-rerun/`；未跑真实模型、FDB、GPU、音频质量、全站回归或主人最终验收。
- **新增 P2 Omni-78：固定 k1 的 Step 8 英文桌面旧回答区间盖住行标签。** 末相实测后画矩形覆盖 `OLD REPLY` 右缘 **17.241 CSS px**、面积 **241.377 CSS px²**，主线程实图只见 `OLD RE`；这不是 upstream 对照发现，也不能由矩阵的文字两两重叠为 0 或中文手机布局抵消。证据：`.../coord-omni16/step8-label-occlusion.json` 与同目录 `s8-en-desktop-direct.png`。
- upstream `ca3ed927` 的 Ch.21（最后提交 `7688b991`）讲 native units、session hooks／state、串行 append、限制与显存；固定 Omni 12 讲打断修复和测量，并显式回指 Ch.21。两份 transcript 为 **2,518／2,348 词**，范围不同，本次对照没有新增非重复 finding，Omni-73 和其他覆盖项不变。记录：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-1130-1456/upstream-comparison.md`。
- 本轮关闭 **Omni-16、Voxt-17／18、ML-49**，新增 **Omni-78**；逐行复算共 **216 项：102 项有效开放（P0 14／P1 34／P2 54）、3 STALE、111 关闭**。review、direction、progress、MEMORY 与八张评分卡已同步。

## 定点复审：d `db4b59d8`、k1 `ff8c0032`（2026-11-30）

- [x] 只审两条队列各自的 newest queued head。d 的固定范围为 `672c3df5 db4b59d8`，其中 head 只记录报告，实质教程改为 `672c3df5`；k1 固定范围为 `ff8c0032 b22a591d 57452f09 89abb61d 2afbf0c5 5b4e22a6 09731fa2 2f0e2da7 10fcc37b`。固定 head 分别为 `db4b59d8d2704faa9d3aac11f23360e8cbe76a73`、`ff8c00324950840fea6e7d679e5a5666c9ad67c0`。交错与后续提交、活跃 dirty 均不继承 verdict；两段目标 diff check 通过，第 1 本受保护英文路径零 diff。证据写入后只删除这两条队列记录。
- **k1：Omni-13／27／35 关闭，Omni 09 七步完整 EVAL GO。** R1–R5 **70/70**、机制 R6 **14/14**、易读 **84/84**、原十个非视觉项 **140/140**、原 #4/#5 **28/28**、原十二项 **168/168**，冷读内容洞 **0**。Steps 1–5、7 分别上演三次 encode 产出、cache 写入后复制、single-flight 等待与计数、async launch／resolve 重叠、eager dispatch→capture→replay、vocoder 解码产出；Step 6 沿用已审的 bucket→padding→replay→crop。Step 2 的 bounded LRU、`clear_voice`、stats 与 Step 4 的 `RequestOutput` 关闭 Omni-27，Step 3 的 misses／merged／hits 关闭 Omni-35。Omni-02 的第 9 章子项此前已关闭；全书 Omni-74 不因本章徽标都有机制对象而整体关闭。
- k1 固定快照通过 **73 页 build**、七步 readability、deep-check、zh-check、英中 360／390／430 px mobile 和 pinned transcript。机制矩阵为 **152 状态、82 个 direct-desktop 状态、14 个 deep 状态、0 failures**，最低可见字号 **11.76 CSS px**。transcript **1,974 词**，SHA-256 `874387d80192c9dc6c1f3127ad475646af9f5f8b0baca925cbb42ca75e0b3a14`。主线程冷读累计 transcript，并实读七步代表桌面、中文手机、deep 与 Steps 4／5／7 终态图；未见新增裁切、重叠或出界。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-1129-2334.ZxfttJ/k1/repo/.bot/out/coord-k1-ff8c0032/`。
- **d：Voxt-16 关闭；只验收四个章级 PR 台账迁出步级 deep，不扩张为四章完整 GO。** Ch.4／6／11／16 的双语 leaves-out 分别保留 **15／20／8／8** 条 PR bullet，英中同数同序，原 deep 中的对应 bullet 逐字存在；四个目标步只保留指向章级说明的链接。Voxt-17 的公开谱系舞台落点、Voxt-22 的两处旧横溢与各章既有分数均独立保留。固定 head 之后的 Voxt-17 改动不继承本 verdict。
- d 固定快照通过 **73 页 build**、目标 deep／transcript／zh-check／readability／双语 mobile；`voxt-perf-check` 为 **40 deep 文件、224 comparison tokens、23 SPECs／122 metric checks、112 constants、0 failures**，负自检全过。leaves-out 探针覆盖 **4 页 × 2 语言**，counter 分别为 `06/07`、`05/08`、`04/06`、`03/06`，page overflow 均为 **0**；八张图已采集并抽读，另读 Ch.11 Step 4 与 Ch.16 Step 3 手机图。四份 transcript 为 **1,109／1,200／1,510／1,690 词**。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-1129-2334.ZxfttJ/d/repo/.bot/out/coord-d-db4b59d8/`。两条线均未跑真实模型、Voxt、GPU、全站回归或主人最终验收。

## 全书报告协调合并：`ch-1129-2140`（2026-11-30）

- 报告基线为 `30cc33bb`，协调在固定 `ff8c0032` 复验时相关文件无后续 diff。原证据目录已丢失，本轮重新截图并实读三项 P0 证据：Ch.10 Step 3 的 `room ✓`，以及 Ch.03 Steps 1／10 的中文静态专版；Ch.10 的 13 个空格不能容纳 `2 + min(128,4096) = 130` token，更未计两个 running request 的预留。既有 **CH-01 保持开放 P0**，报告只有这一项新增 P0，不虚构第三项新 P0。新图位于 `.../coord-k1-ff8c0032/quality/`。
- Ch.07 Steps 1–3 的中文终态图、两时点探针和当前源码共同证实新增 P1：三步 500 ms／3,500 ms 的 `rect/path/circle/text` 比较全为 `false`，cache 段、request 块、预留与 churn 的逐对象位移／时长被置零；Step 2 caps 行仍有 `delay=500 ms`、`duration=250 ms`，不误写成整组件零时长。三步按 P1 而非 CH-01 的全章 P0 处理。探针证据：`.../coord-k1-ff8c0032/quality/probe-ch07/`。
- 按上限处理 **10 份 finding**：新增 **CH-41～48（P0 1／P1 1／P2 6）**；Ch.08 Step 5 的完整 admission 缺口并入 **CH-22**，Ch.20 Step 4 的采集中间相并入 **CH-12／CH-38**，这两份不另建重复 ID。其余 **8 个 P2** 留在原报告待下轮：08/1、19/6、06/5→6、06/9、07/7、12/12、11/12→13、21/8。
- EVAL 只新增四条由本轮入库项支持的执行门：完整 admission 预算、计数／串行作用域、deep `Next` 实际下一步、章界手机控件全宽验算。长动画终态沿用现有规则，不重复添加。备份为 `state/quality/EVAL.md.before-ch-1129-2140`。处理完成后清空本报告的 quality-pending；未把报告原先“无视觉输入”的自我限制当成协调人的视觉结论。


## 定点复审：k1 `cae075be`（2026-11-29）

- [x] 只审 newest queued head 的固定范围 `0a95406e bb0ad79d 530c3131 b87443aa 4db166f4 8e3e5ccc cae075be`，固定 head 为 `cae075be02ce8b9787520d46c1020c83966e429d`。交错的 d `b82358f6`、k2 `13787c40` 及后续提交不继承 verdict；到收尾 `origin/tutorials=57452f09`，Omni 12 目标路径无后续 diff。固定快照复核，未 pull dirty 主 checkout，第 1 本受保护英文教程零 diff。
- **Omni 12：R1–R5 80/80、机制 R6 11/16、易读 91/96、原十个非视觉项 160/160、原 #4/#5 32/32、原十二项 192/192，新增冷读内容洞 0；完整 EVAL 仍 NO-GO。** R6 逐步为 **1、1、1、2、2、2、1、1**。Steps 4–6 的 KEEP／DROP 状态变化记完整机制分；Steps 1–3、7–8 仍以 opacity `show(...)` 的 held reveal 为主，作者的 R6 16/16 自评不采信。既有 **Omni-55** 与新增 **Omni-77** 也继续阻止整章 GO。
- **Omni-16 保持开放；Omni-20／56／57 关闭。** Step 3 已有 `pacer`／`unread queue` DROP 对象；Step 7 的 `first output` 已在真实端点 `x=570` 居中；Step 8 的 R→N 等待段已改 neutral 虚线并标 `no new ASR word yet`，蓝色只留 N 后内容。Omni-16 的剩余返工是 Steps 1–3、7–8：让 D−H、FENCE 拦截与测量时钟在同一对象上发生，不能只继续渐亮。
- **Omni-02 只关闭第 12 章子项，整项与 Chapters 3／8 继续开放。** 英中桌面 direct 全相位共 **106 状态、0 failures**，最低可见字号分别 **10.005787／10.716725 CSS px**；87 个桌面小字失败已降为 0，普通英中手机与中文逐步字号门通过。该项关闭不扩张为 Omni 12 完整 GO。
- **新增 P1 Omni-77：Step 4 双语手机 deep 长源码路径横溢。** 16 个桌面 drawer 状态全部通过；英中 360／390／430 px 的六个 Step 4 drawer 状态分别横溢 **72／42／2 px**。`thinker_session.py:38-42,87-89,167-223`、`test_session_input.py:87-138` 等 inline-code 路径缺少断行机会。其余已测 drawer 的展开、焦点进入与圈定、背景 inert、Escape 返回、舞台几何和手机 bottom-sheet 行为通过；代表图已实读。
- 固定快照通过 **73 页 build**、八步 readability、`deep-check 12`、`zh-check`、普通英中 360／390／430 px mobile、中文逐步 mobile、diff checks 和两次 pinned transcript。transcript **2,336 词**，SHA-256 `99612ec4abcd775ba3163e5e61c5bc6e69fb76d83a652fe43c2c458ec114c853`。普通 mobile 通过不抵消 drawer-open 的 Omni-77。
- journal 从 **3,199,241** 降为 **889,969 bytes**：按完整 section 内容去重 **1,246** 个重复段，保留七段 Omni 12、k2 Z07 ML 14 Step 7 与 d Ch.20 各一份；k2／d 只登记作者材料，不形成协调 verdict。去重前备份在证据目录。旧 k1 `rc=1` 的提交与报告均已保留，新 retry 已活跃，该回执核销且不判成教程门失败。
- 本轮新增 **Omni-77**，关闭 **Omni-20／56／57**；Omni-16 不关闭，Omni-02 只关闭一个章内子项。逐行复算共 **207 项：101 项有效开放（P0 15／P1 38／P2 48）、3 STALE、103 关闭**。upstream `ca3ed927` 无同 slug Omni 章，覆盖差距 Omni-73 不变；Voxt 公开材料仍为 **117,316 bytes**／`00adaf18…01234`，没有新验收证据。后台回归 `(exit 13)` 不是通过结果。证据：`/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/ls-coord-1129-omni12.XYIZip/evidence/`。未跑真实模型、FDB、GPU、音频质量或主人最终验收。

## 定点复审：k1 `6b44f6bb`（2026-11-29）

- [x] 只审 newest queued head 的固定范围 `219c8290^..6b44f6bb`（10 commits），固定 head 为 `6b44f6bbed3e57151fc56af86448817b3dcdb680`。后续 k1 `0a95406e`／`bb0ad79d`／`530c3131`／`b87443aa`、k2 `2c62e53f`、d `78fd8ca1`／`30cc33bb` 只登记，不继承 verdict；活跃工作树不动。教程 diff 只在 Omni 09／10 的桌面小字规则，第一本书受保护路径零 diff，`git diff --check` 通过。
- **Omni-02 只关闭第 9／10 章子项；Omni-02 整体、Chapters 3／8／12、Omni-13／14 均保持开放，两章完整 EVAL 仍 NO-GO。** 修正语言与 deep 状态后的桌面审计为 **150 状态、`failures=[]`**：Omni 09 英中 **58 状态**，最低 **10.1238／11.3471 CSS px**；Omni 10 英中 **92 状态**，最低 **10.9751／11.7549 CSS px**。页面、SVG 文字出界均为 0；主线程已读四张修正后的末相接触表、中文 390 px 和双语 deep 代表实图。首轮受持久化语言／deep 污染的审计不作 verdict 证据。
- **Omni 09：R1–R5 70/70、机制 R6 8/14、易读 78/84、原非视觉 140/140、原 #4/#5 28/28、原十二项 168/168、0 洞。** R6 逐步 **1、1、1、1、1、2、1**；Step 6 的 bucket→padding→replay→crop 保留既有定点 GO，其余步的计数或 held reveal 不冒充 async 重叠和 CUDA Graph replay 完整上演。
- **Omni 10：R1–R5 80/80、机制 R6 10/16、易读 90/96、原非视觉 159/160、原 #4/#5 32/32、原十二项 191/192、1 洞。** R6 逐步 **1、1、1、2、1、2、1、1**；只有 Steps 4／6 的同尺测量柱记完整机制分。Step 1 的 MDX 仍把 stateless fallback 写成 default，原 #10 保 1/2、该步 23/24，归入既有 **Omni-61**，不是本轮新增 finding。
- 固定快照通过 **73 页 build**、Omni 09 **7 步**／Omni 10 **8 步** readability（均 0 problems）、目标 deep-check／zh-check、英中 360／390／430 px mobile、目标中文字号门、双次 pinned transcript 与 diff check。transcript 分别为 **1,957 词**／`dda5bb87a6fcc685e105ee7058e05d614fe948c419f6b70b568a55f7da0f2abe` 和 **2,032 词**／`f77f36b8f5a9d150eb8fd2f58cc107e95d0a398e67d918620cc7db35b61ddbe3`。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-1129-omni02.5dBlnP/evidence/`。
- k1 失败回执 `27065` 核为 `status 143`、疑似 OOM 后 `Directory not empty` 的基础设施失败，不是教程门失败；新 k1 lane 已活跃，旧工作树保留。journal 的 11 个报告段已去重归并为一个协调段，文件由 **2,343,695** 降为 **2,333,543 bytes**，合并前备份保存在证据目录。
- upstream `ca3ed927` 无同 slug Omni 章；相关 U11／U16／U17／U20 的 CUDA-graph 算术、Qwen AR 调度、streaming underrun／RTF、Code2Wav 生命周期和 vocoder window／chunk-sweep 只作后续对照材料，本轮不新增 finding。新增 **0**、关闭 finding 行 **0**；只关闭 Omni-02 的两个章内子项，总账仍为 **206 项：103 开放（P0 15／P1 38／P2 50）、3 STALE、100 关闭**。未跑真实模型、GPU、音频质量、全站回归或主人最终验收。

## 定点复审：k1 `f32ff42`、d `8fc10aa`、k2 `e56c138`（2026-11-29）

- [x] 只审 queued 的 k1 `fc49a1c 0ac29db fff5348 f32ff42`、d `853f25d 5c91454 8fc10aa`、k2 `e197674 9e813e2 befd92e e56c138`，固定 head 分别为 `f32ff4281ddb8a2b57ad46bf2e67fc564ef05f7e`、`8fc10aaf5bfec9284612dff45840be7c24260486`、`e56c1386c5ff346997d1b93b4b3fc921e6d0d064`。k1 后续 `ba5374b`／`612490a`、其他后续提交与活跃工作树不继承 verdict；协调人按固定源码、双语 deep、transcript、独立矩阵和代表实图裁定，未采用作者自评。
- **k1：Omni-72 关闭，三步选择边界定点 GO；Step 2 的机制评分纠偏保留，本章完整 EVAL NO-GO。** Steps 1／3 各为 R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **24/24**、冷读洞 **0**；Step 2 为 **10/10、0/2、10/12、24/24、0 洞**。三步合计 **30/30、4/6、34/36、72/72、0 洞**。三步都明确只讲拓扑：Step 1 回指 Ch.3／6／8／13，Step 2 把 Learning SGLang Ch.18 Step 5 的 **33%** 限定为另一流水线且未隔离进程分组，Step 3 用 ML Systems Ch.4 Step 1 的 **4 ms 计算收益、5 ms 通信代价**构造例说明选择边界，均不冒充 Qwen 实测。
- k1 审计为 **18 组合／99 状态（90 相位＋9 deep），`failures=[]`**，最低可见字号 **11.2565 CSS px**，重叠、SVG 出界、页面与 deep 横溢均为 0。主线程已读 Steps 1–3 的英中桌面、中文手机、前步入口和 deep 代表图。
- **d：Ch.18 六步完整 EVAL GO；Voxt-13 只关闭 Ch.18 子项，Ch.19–20 继续开放。** 六步合计 R1–R5 **60/60**、机制 R6 **12/12**、易读 **72/72**、原十二项 **144/144**、冷读洞 **0**。单独说暗号先检查再交付，规范化先于命中，三条边界逐项形成，记号在整理前后保持身份并被替换，搜索／导入／合并作用于实际行；不再只有 `.motion-focus` 移动。
- d 独立矩阵为 **36 入口／216 相位，0 failures**，冻结负控能抓住 Steps 1–6 的旧实现，最低桌面字号 **10.851 CSS px**。主线程已读六步英中桌面、中文手机与前步入口代表图；未发现新增 finding。
- **k2：ML-22 关闭；ML 05 Step 8 GO，八步完整 EVAL GO。** Step 8 为 R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **24/24**、冷读洞 **0**；八步合计 **80/80、16/16、96/96、192/192、0 洞**。验证记录逐项区分版本、配置、证据空缺与未验证项，空白不写成 0，一条返回流不证明质量或速度，并交给 ready 的 slime 下一章。ML-32 的 P2 接缝项独立保留，不阻塞本章 GO。
- ML-22 跨书矩阵 **22 状态、`failures=[]`**，覆盖目标与回归场景；补充英文桌面和中文 390 px 两个视图通过 Shift+Tab 圈定、D 关闭与焦点返回、关闭按钮和重载持久化，`failures=[]`。ML 05 Step 6 的 **12 状态**与 Step 8 的 **21 状态**均通过，最低 **11.76 CSS px**；主线程已读 Step 6、Step 8、deep、手机和 drawer 代表图。
- 三个固定快照均通过 **73 页 build**、目标静态门、英中 mobile、readability、pinned transcript 零 diff、目标 `git diff --check` 与受保护路径检查。transcript 的 `wc -w`／SHA-256：Omni 02 **1,224／`be434a8335c748a188e763cb3795e0299e00dcfab681cc68ad714b7e6f69339f`**，Voxt 18 **1,380／`4c845d06a16511415dfe30e00c0afd2e94ae041a77605f102d015426c8b2aa6e`**，ML 05 **1,831／`9faba264a0eac24350a70dc7d609d2e7ccaf8c0f702c321b18ef54f9c9ab4601`**。
- journal 保持 **1,501,296 bytes**，无新增报告需归并；无新 quality 文件。Voxt 性能源 SHA-256 为 `062f496feeb6b4edd115195e9b805b4630382ddbff57d6b3e950c5ab02049df1`，仍有 **333** 个唯一公开 PR 链接，无新增验收证据，#4747 的精确测量 SHA 仍不可得，只更新后续覆盖材料，不改 finding verdict。
- 本轮新增 **0**，关闭 **Omni-72、ML-22**；Voxt-13 仅关闭 Ch.18 子项。逐行复算共 **206 项：103 项有效开放（P0 15／P1 38／P2 50）、3 STALE、100 关闭**，并纠正上轮 P0 少计 1。证据根：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-1129-k1.6inV7A/repo/`、`.../ls-coord-1129-d.iqLXCL/repo/`、`.../ls-coord-1129-k2.RouWHI/repo/`。upstream 没有新增可比较目标章或交互；Omni-73 的厚度缺口不变。未跑真实 Voxt、SGLang-Omni、Dynamo、模型、GPU、新性能测量、全站回归或主人最终验收。

## 定点复审：k1 `40d7e6b`、k2 `2294603`（2026-11-29）

- [x] 只审 queued 的 k1 `40d7e6b 3c5ef07 7af157a b804dba d32e843 34c88e2 64c06f2 a893017` 与 k2 `2294603 69b9c88 73e2e77 086c651 637d45e 16320d2`，固定 head 分别为 `40d7e6bd176b3effac57fcb2e62d2298b8b2ae93`、`22946038792413b6488f0b24ea11a84ac7ebad76`。后续 k1 `fc49a1c`／`0ac29db`、k2 `b60101d`／`e197674`／`9e813e2`、d `853f25d`、其他新提交与活跃工作树不继承 verdict；尤其 `e197674` 改 `StepControls.svelte`，不得继承本轮 drawer 结论，`9e813e2` 改 ML 05，不得继承本章定点结论。委派冷读者均因 API key 未授权失败，未计证据；协调人冷读固定源码、deep、transcript 与代表实图。
- **k1：Omni-05／07／24 关闭，两章机制 GO、完整 EVAL 均 NO-GO。** Omni 01 为 R1–R5 **50/50**、机制 R6 **10/10**、易读 **60/60**、原十二项 **120/120**、冷读洞 **0**；Omni 03 分别为 **50/50、10/10、60/60、119/120、0 洞**，Step 3 因 Omni-54 的 admission 外推使原 #10 保 **1/2**。Omni 01 受 Omni-73／76 与 ML-22 阻塞；Omni 03 另有 Omni-02 桌面小字，Steps 1／4／5 英文最低 **9.648／8.3125／9.158 CSS px**。
- Omni 01 的 **27 入口／207 相位**、Omni 03 Steps 1–3 的 **15 入口／30 个首末状态**、Steps 4–5 的 **12 入口／24 个首末状态**全部通过目标身份、机制和几何断言，合计 **54 入口／261 状态、0 failures**。普通矩阵最低 **11.76 CSS px**。新增 **Omni-76**：两章各五步的中文 390 px `.deep-body` 均为 clientWidth **390**、scrollWidth **447 或 475 px**；长源码路径溢出实图已读。
- **k2：ML-21／26／27／38／65／66 关闭；ML 05／09 目标范围 GO，ML 11 因新增 ML-67 仍 NO-GO。** ML 05 为 **70/70、14/14、84/84、168/168、0 洞**，ML 09 为 **80/80、16/16、96/96、192/192、0 洞**；ML 11 为 **60/60、12/12、72/72、143/144、0 内容洞**，Step 6 因 `exact → align · fast → correct` 与 `Can a helper guess several?` 跨出卡片，原 #4 保 **1/2**、该步 **23/24**。文本两两重叠为 0 不能抵消这项实图发现。
- k2 有效矩阵合计 **45 入口／174 相位、几何失败 0**，最低 **10.506 CSS px**：ML 11 **33／108**、ML 05 Step 6 **6／36**、ML 09 Step 6 **6／30**。首轮 direct 的 **81 个非 Step 1 状态**因 hydration／final-phase 采集器提前读取而作废，未记为教程失败；修正后完整重采 **24 个 direct 入口／93 状态、0 failures**，与保留的 **21 个前步入口／81 状态**合并。六组 exact style hash 差异仅发生在过渡样式，所有 direct／前步末相的可见文本和 canvas 均一致；汇总见 `mechanism-final-summary.json`。
- **共享 drawer：ML-21 关闭，ML-22 保持开放。** k2 跨书 **20 场景**开 drawer 前后 canvas 宽高逐值相同，手机 bottom sheet 保留 slide，Esc、焦点返回和持久化通过；k1 **30 场景**与 k2 **20 场景**仍全部出现 Tab 逃到 `BODY`，焦点逃逸后的换步断言不另记教程内容 finding。Ch.02 Step 2 中文手机小字在 drawer 打开前已存在，360／390／430 px 分别 **4.7077／5.1452／5.7285 CSS px**，新增 **CH-40**，不误归 ML-21。
- 两个固定快照均通过 **73 页 build**、目标静态门、双语 mobile／font 检查、pinned transcript 零 diff 与 diff check。transcript：Omni 01 **868 词**／`43849edf…28a97a43`，Omni 03 **1,297**／`9ff69f00…d9f2e60`，ML 05 **1,587**／`0c4d1292…fe869e3`，ML 09 **2,032**／`e04563b7…279384d`，ML 11 **1,547**／`1a566423…06c16ed`。ML 11 的 ratio 与构造 KL 已独立复算；严格浮点自检仅因 `0.000024999999999941735` 的表示差 exit 1，不是教程算错。
- 本轮新增 **3**、关闭 **9**，逐行复算共 **206 项：104 项有效开放（P0 14／P1 40／P2 50）、3 STALE、99 关闭**。journal 保持 **1,501,296 bytes**，无新增报告需归并。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-1129-review.QeBDt3/`。未跑真实 Voxt、SGLang-Omni、Dynamo、模型、GPU、新性能测量、全站回归或主人最终验收。

## 定点复审：d `5be99db`、k1 `09dde67`、k2 `5d2ee2e`（2026-11-29）

- [x] 只审各线最新 queued head：d 含 `4ec7fc4`，k1 含 `1f81964`／`e436205`，k2 含实质父提交 `b60101d`。复审时目标路径到 `origin/tutorials=853f25d` 无后续 diff；收尾远端为 `0ac29db`，d／k2 目标仍无后续 diff，k1 Omni 02 已有 `fc49a1c`／`0ac29db` 修改。新 d `853f25d`、k2 `e197674`、这些 k1 后续提交、各线旧队列和活跃工作树不继承 verdict。三个 `pstack-reviewer` 均因 API key 未授权失败，未计证据；协调人冷读固定源码、deep、transcript 和代表实图，所有浏览器门显式使用 **4381／4382／4383**。
- **d：Ch.17 六步机制 GO，Voxt-13 只关闭 Ch.17 子项，Voxt-14 关闭；新增 P2 Voxt-23，Ch.17 整章仍 NO-GO。** 六步机制 R6 **12/12**、冷读洞 **0**。Steps 1／2／6 的 `.motion-focus` 描边穿过邻近文字，原 #4 各为 **1/2**、原十二项各 **23/24**；Steps 3／4／5 本轮未见扣分项，各 **24/24**，六步原十二项合计 **141/144**。Voxt-13 的 Ch.18–20 与共享 ML-21／22 不关闭。
- Step 2 逐拍形成 `Dear Ann,` 的 snapshot、选区复制与 restore；Step 5 答案完整后才出现 INSERT，舞台删掉不实的 40 ms 节奏；Step 6 按原文→同文判红→Strict 重试→`明天见` 排列。**33 个入口状态／189 相位、0 failures** 通过身份、同槽序列、重叠与出界检查。独立 **48 状态**焦点探针另有 **10 状态／11 处**描边与文字 bbox 相交：英 `s1p4`、`s2p2/p4/p5/p6`、`s6p4`，中 `s1p4`、`s2p4/p8`、`s6p4`；这不是文字两两重叠，不能由主矩阵的 0 failures 抵消。主线程已读英 `s2p2` 与中 `s2p8` 实图。
- **k1：Omni-69／70／71 关闭，Omni 02 Step 3、Omni 07 Step 7、Omni 09 Step 6 均定点 GO。** 三步各为 R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **24/24**、冷读洞 **0**。Omni 02 Step 2 的机制评分纠偏和 Omni-72 不变，Omni 07 其他步与 Omni 09 其他六步不继承满分。三组六入口矩阵分别为 **30／24／24 相位，均 0 failures**；主线程已读三张代表图，Omni 09 Step 6 的原 #4/#5 不再待目视。
- **k2：ML 01 Goodput Step 8 GO，Z26 规划步完成；八步完整 EVAL GO。** Step 8 为 **10/10、2/2、12/12、24/24、0 洞**；八步合计 R1–R5 **80/80**、机制 R6 **16/16**、易读 **96/96**、原十个非视觉项 **160/160**、原 #4/#5 **32/32**、原十二项 **192/192**。100 根请求柱依次形成 250 ms 目标、51 蓝／49 灰与 `51 ÷ 20 = 2.55`，再和 Throughput `5` 同分母对照。**18 状态、0 failures**，最低 **11.76 CSS px**。Z26 不是 finding 行，无 finding 可关闭；共享 ML-21／22 不扩张核销。
- 三个固定快照均通过 **73 页 build**、目标静态门、transcript 零 diff 与 diff check。transcript：Ch.17 **1,788 词**／`d227e766…4fdb214b0`，Omni 02 **1,000**／`edb2375e…bcd6a`，Omni 07 **2,259**／`5d09af92…66a80`，Omni 09 **1,957**／`dda5bb87…2abe`，ML 01 **1,533**／`77a3c7c5…18c8fe`。
- journal 从 **1,479,746** 扫至 **1,501,296 bytes**，去重归并 **7 份**报告，增长 **21,552 bytes**，重复标题断言通过。本轮新增 **Voxt-23**，关闭 **Omni-69／70／71、Voxt-14**；逐行复算共 **203 项：110 项有效开放（P0 16／P1 42／P2 52）、3 STALE、90 关闭**。只核销上述固定提交，保留各线更早未审队列与新工作。未跑真实 Voxt、SGLang-Omni、模型、GPU、新性能测量、全站回归或主人最终验收。

## 定点复审：d `cc6527b`（2026-11-29）

- [x] 只审 queued 的 `cc6527b 847487e bbc0f47 337e187`，固定 head 为 `cc6527b61bad177e1ca5e9fb7481b5ae7e96a35f`。到只读 `origin/tutorials=e436205`，目标组件、双语 deep、transcript 和审计脚本无后续 diff，第 1 本受保护英文组件与 MDX 未改；后续 k1 `e436205`、k2 `2294603` 和各工作树不继承本 verdict。两个 reviewer 均因 API key 未授权失败，未计证据，冷读由协调人完成。
- **Voxt-03 关闭，Steps 5／6 定点 GO；共享 ML-21／22 不关闭，本章不另记完整 EVAL GO。** 两步各为 R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **24/24**、冷读洞 **0**。八步合计 **80/80、16/16、96/96、190/192**，第 1／2 步原 #1 各保留 1 分。R1 分别为「高通把低沉嗡声调小，200 Hz 声音和历史录音不变」与「检测器按顺序看 20 ms 小段，失败就归零，连续三个才开始说话」。
- Step 5 的同一 50 Hz 副本从输入振幅 **34** 经中间值降到约 **5.13（0.151 ×）**，200 Hz 副本保持 **25**，原波形不变。Step 6 先扫左面板再扫右面板；安静小段让当前连续计数归零并清除括号，末相明确写 `longest run／最长连续 1 × 20`，右侧连续到 **3 × 20 = 60 ms** 才开始说话。双语 deep 与 pinned `vad.go` 的归零规则一致。
- 目标矩阵完整重跑为 **12 组、90 状态、0 failures**，普通舞台最低 **12.936 CSS px**；三个负控分别拒绝恒定滤波副本、错误跳过 loud slice、未标 `longest run` 的旧判定。deep 矩阵为 **16 状态、目标 failures=0**，drawer-open 最低 **11.76 CSS px**，body／page 横溢均为 0。主线程已读双语桌面、390 px、direct／前步入口、deep 与目标末相代表图。
- 固定快照通过 **73 页 build**、全章 readability、deep-check、zh-check、英中 360／390／430 px mobile、transcript 重生成零 diff 和 diff check。transcript **1,083 词**，SHA-256 `0afe672526940a3e2be11ca4fc7566e7805f05c9acc6182aebfb0fcc64a42efd`。
- 首轮 deep 的 20 条失败中，4 条是英文探针寻找不存在的 `same height`，16 条是共享焦点问题；采集器修正并完整重跑后目标失败为 0。16 个状态的 Tab 均有一次落到 `BODY`，Esc 均关闭 drawer 且焦点返回按钮，故保留 **ML-22**，不新增 Voxt 内容 finding，也不宣称无障碍通过。
- journal 从 **727,069** 扫至 **1,479,746 bytes**，去重归并 **4 份**报告：d 三轮 Voxt-03 修复与 k1 Omni-05 五步返工。k1 的 **207 状态、54 PNG、0 failures** 和作者评分只登记为材料，不形成 verdict。本轮新增 **0**、关闭 **Voxt-03**；逐行复算共 **202 项：113 项有效开放（P0 16／P1 46／P2 51）、3 STALE、86 关闭**。只核销上述 d 队列行。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-1129-d-cc6527.1QwmuF/repo/.bot/out/coord-cc6527/`。未跑真实 Voxt、模型、GPU、全站回归或主人最终验收。

## 定点复审：d `f686e60`（2026-11-29）

- [x] 只审 d 的十个提交 `0c36e7a → 7305d70 → 8553966 → a8c22c1 → f330277 → c7637dd → 8ea3d8d → 110c1a8 → 807aa66 → f686e60`，固定 head 为 `f686e60`。交错的 k1／k2 提交、后续 d `337e187`／`bbc0f47`、k2 `637d45e`、k1 至活跃 `3c5ef07` 及各工作树均不继承本 verdict；独立 reviewer 因 API key 未授权未运行，不计证据。到只读远端 `origin/tutorials=bbc0f47`，本批性能检查器、常量与四组双语 deep 无后续 diff，第 1 本受保护英文组件与 MDX 未改。
- **性能常量与固定语料的反向检查定点 GO；不扩张为四章完整 GO 或 Voxt-17 关闭。** `src/voxt/numbers.ts` 现有 **112** 个常量；检查器扫 **40** 个 deep 文件、**224** 个比较 token，**23** 条 SPEC 共 **122** 次 metric 检查，0 失败；**24** 个全流程负测试全部按预期拒绝。主线程逐提交复阅检查器与目标 diff，本结论只覆盖当前常量、文本绑定和已测变体，不声称任意未来写法的通用解析完备，也不把作者自评当验收。
- 固定快照通过 **73 页 build**、四章全章 readability／deep-check／zh-check、目标步英中 360／390／430 px mobile 和逐提交 diff check。四章 transcript 各连续生成两次并与 pinned 逐字一致：04 **1,109 词**／`5508bbf1…5f64d82`、06 **1,200**／`457b8b64…527ee3f0`、11 **1,510**／`22f86959…bc26ad5b`、16 **1,690**／`d87da796…02a1aa3e`。舞台、caption、MDX、组件和 transcript 均不在本批 d 教程 diff 中，既有步分不改。
- **Voxt-17 保持开放。** 本批只关闭「已经写进 deep 的性能结果没有具名常量与反向一致性检查」这一子项；六个计划主题与约 90 个 covered PR 的 shown／named only／omitted／deferred 覆盖矩阵、公开谱系到舞台的落点仍未交付，不能凭机械检查通过销项。
- **新增 P1 Voxt-22；本批 d 不是回归源。** 主线程采集并读取 **12 张**双语桌面／手机 deep 实图，身份、展开、PR 与说明均正确，页面横溢均为 0，但中文 390 px 的 Ch.6 Step 5 长源码路径使 `.deep-body` 横溢 **8 px**，Ch.11 Step 4 表格使其横溢 **33 px**。对应路径与表格行和 `0c36e7a^` 逐字相同，属新发现的既有呈现问题；其余 10 个目标 deep 状态通过，不据此改内容分或宣告四章完整视觉 GO。
- journal 按日轮转后扫描当前 `hmz-2026-11-29.md` **727,069 bytes／1 个 wrapper**：**187** 个报告段、**180** 个标题，**185／187** 与上一日 **56,552,137-byte** journal 逐字重复；只新增 **2** 份实质报告，即 d 性能常量轮与 k2 ML 11 全章收尾。k2 的作者满分和独立复核只登记为材料，不形成协调 verdict。旧文件大小差异是轮转，不是截断。
- 本轮新增 **Voxt-22**、关闭 **0**。逐行复算共 **202 个唯一 ID：114 项有效开放（P0 17／P1 46／P2 51）、3 STALE、85 关闭**。只核销上述 d 十个提交的队列行；新到 d `337e187` 等后续工作保留。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-1129-d-f686.RdqeL1/repo/.bot/out/coord-f686/`。未跑真实 Voxt、模型、GPU、全站回归或主人最终验收。

## 定点复审：k1 `f9af60e`、k2 `fb476e9`、d `866197b`（2026-11-29）

- 只审三个固定 queued head 及其明确命名提交：k1 含 `904e5e4`，k2 含 `4cfe6bd` 的 ML 11，d 含 `a7a7604`／`4222dff`。后续 `0c36e7a`、`7305d70`、`a893017`、活跃工作树及远端 `a8c22c1` 均不继承本 verdict。三个 reviewer 均因 API key 未授权失败，未计作证据。
- **k1：Omni-23 关闭，Step 5 定点 GO；Omni 01 整章 NO-GO。** 新步把同一行配置的错名拒绝与正确值三关逐相上演，目标 deep-check、zh-check、readability、英中 360／390／430 px mobile 和 transcript 均通过，冷读洞 0。全书报告同时证实 Steps 1–5 都是 held reveal，Omni-05 保持 P0；旧四步满分只是历史记录，不再写成整章完成。transcript **857 词**，SHA-256 `a87dda44b31c5be4263dad9b789153fa4c7268d724c728f61ac41caa64c9e653`。
- **k2：ML 11 整章 NO-GO，新增 ML-65／66。** Step 1 英文首句 **18 词**，readability R4 失败；Step 5 transcript 报 clipped 与 overlapping stage text，主线程在 `checks/shots/ml11-s5-en.png` 实见舞台文字裁切和重叠。deep-check、zh-check 与英中三宽度 mobile 通过不能抵消硬门。`4cfe6bd` 同时改 `Int4QatRollout.svelte` 六行，只把 Ch.10 尾问改指 ML 11 的同权重／同 token 分数问题，接缝定点 GO。transcript **1,533 词**，SHA-256 `277d66e6ee82d355fb07cf8c053f43afab0657584ac14a355135ca5cf85d5f45`。
- **d：Voxt 01／02／05 薄章理由与 09／12 deep 标注定点 GO，不宣告三章完整 GO。** 三章双语 leaves-out 均列明少讲内容及去向，舞台和 caption 零 diff；Ch.9 Step 9 标「本章没有画」，Ch.12 Step 1 标虚线问题条只在循环开场。目标 deep-check、zh-check、readability、英中三宽度 mobile 通过，transcript 零 diff；修正语言后的 EN/ZH 实图已读。原步分保留，新报告中的核心机制未上演另记 Voxt-18～20。
- **Omni-21 关闭**：Omni 06 Step 8 已用 `More requests need more memory` 问句接到 Ch.7。**Omni-06 不失联关闭，但撤销旧「三步均 GO」表述**：Step 2 是作者明示的 held-state before/after，机制 R6 改记 **0/2**，不再给 **2/2**；这是评分纠偏，不要求把合规的同尺对照硬改成动画。
- 两份全书报告各只并入 **10 条**非重复 finding。Omni 更新 Omni-05／07／08／13／14／16，新增 Omni-69～75；Voxt 新增 Voxt-13～21。Voxt-03 保持 P0，但对抗复核撤回对 Steps 7／8 同尺 before/after 的异议，阻塞收窄到 Steps 5／6 的滤波与 VAD 未实际变化；Voxt-09／10 分别由 ready 的 logs-tests-and-evaluation 与完整 20 章 roster／Ch.20 收尾承接，关闭。重复的 50 步 reveal 总账和已跟踪项不另建行。
- 本轮另新增 ML-65／66，关闭 **Omni-21／23、Voxt-09／10**。逐行复算共 **201 个唯一 ID：113 项有效开放（P0 17／P1 45／P2 51）、3 STALE、85 关闭**。
- journal 从 **35,883,540** 扫至 **56,552,137 bytes**：**31 个 wrapper、68 个报告候选、37 个标题**，候选与既有 journal 内容逐字匹配 **68／68**，无新增唯一报告；ML 11 是从 Git 固定 head 发现，未伪称有作者报告。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-1129.GkXLiY/checks/`。未跑真实模型、训练、Voxt、GPU、全站回归或主人最终验收。

## 定点复审：Omni 02 `ff8aeeb`（Omni-06／62）

- [x] 固定 `ff8aeeb` 完成三步隔离快照复审，只销这一条 queued head；目标路径到 `origin/tutorials=ebb0c25` 无后续 diff，第 1 本受保护英文范围未改。后续 d `6cf12f0`、`3c548aa`／`ebb0c25` 与其他新提交不继承本 verdict。
- **Omni-06／62 关闭，三步均 GO。** 每步 R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **24/24**、冷读洞 **0**。Step 1 逐相形成 6→7→9 个进程及 GPU 集合，复制范围只含 talker_ar／code2wav，thinker 仍共享一份；Step 2 保留两个 stage 与 scheduler，共用进程从 2→1；Step 3 先形成两个 TP 进程，再让同一请求进入并分活。双语 deep 不复制整条请求流水线，也不承诺端到端 timing 收益。
- 有效矩阵为 **72 状态、57/57 机制转变、24 deep**，普通舞台最低 **11.2565 CSS px**。首轮 **124 条**失败来自采集器把模板正则中的 `\s` 变成字母 `s`、误纳 Step 1 的无效前步入口、TP 初始请求断言及隐藏 MathML 几何；第二轮只剩四条中文 `编号` 被英文 `ids` 断言误拒，独立修正断言逐项为 `allPass=true`。双语断言修正后第三轮完整重跑为 **`failures=[]`**。可见节点与公式盒仍作为溢出硬门，原始报告和修正依据均保留，不记教程缺陷。
- 固定快照通过 60 页 build、目标 readability、deep-check、zh-check、英中三宽度 mobile 和 diff check；双次 pinned transcript 为 **963 词**，SHA-256 `c2f9203a804ba8d289702e742265bc97af432520b4b1a96784e2364feec6be38`。主线程已读英中桌面、中文手机、前步入口与双语 deep 实图；独立 reviewer 因 API key 未授权未计证据。
- journal 累计新扫 **2,921,803 bytes／9 个 wrapper** 至 **35,883,540 bytes**，去重合并 **6 份实质报告**：k2 ML 08 Step 5、k1 Omni 07 hook、d Voxt 04、d Voxt 10 Step 1 的 P2 余项、k1 Omni-68、k2 ML 12 Steps 3–5；既有 Omni 02 和 Voxt 公式修复已在材料中，不重复计数。upstream `ca3ed92` Ch.17／18／19／20 分别为 **12 步／3,014 词、11／2,525、6／2,203、6／1,935**；Ch.17 的 stage/process 范围与本章三步拓扑一致，Ch.19 仍无 AuK/offload 对应段，不新增重复 finding。
- 本轮关闭 **Omni-06／26／62、ML-48、Voxt-11／12**，新增 **0**。按 **183 个唯一 ID** 逐行复算并纠正旧汇总一处 P0 偏差：**99 项有效开放（P0 18／P1 32／P2 49）、3 STALE、81 关闭**。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-1127-1700.ugJ41q/k1-latest/.bot/out/coord-k1-latest/omni02-audit-final/report.json`。未跑真实 SGLang-Omni、模型、GPU、全站回归或主人最终验收。

## 合并定点复审：Omni 07 `7d941f6`／ML 08 `439c88e`／Voxt 01–02 `7bbe185`

- [x] 固定 `7d941f6`、`439c88e` 与 `7bbe185`（含 `a6008da`、`edce618`）完成隔离快照复审，只销对应三条 queued head。目标路径到 `origin/tutorials=ebb0c25` 均无后续 diff，第 1 本受保护英文范围未改。d `6cf12f0` 和 origin 后续 `3c548aa`／`ebb0c25` 不继承本 verdict；17:17 的 d `rc=1` 回执已核并保留，未把进程回执或作者自评当作教程门结果。
- **Omni-26 关闭；只修章级 metadata，不改六步分数。** 英中 hook 收窄为把权重、KV 和副本装进一张卡，plan 与生成 transcript 同步删除未交付的 stream-buffer 承诺；组件、MDX 和双语 deep 无需改动。Omni-11／68 与整章既有 verdict 不变。
- **ML-48 关闭，Steps 4–5 GO。** 两步各为 R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **24/24**、冷读洞 **0**；八步合计 **80/80、16/16、96/96、192/192**。Step 4 只讲单包 actor loss，Step 5 依次上演 Pack 1、Pack 2、一次 `optimizer.step()` 与训练后的 offload／权重交接；Pack 1／2 的 `pgLoss=-0.448998…／-0.935412…` 独立复算通过。Step 3 packing 与 `de184d2` 的 Ch.6 Step 7 定点 GO 保留，共享 ML-21／22 不关闭。
- **Voxt-11／12 关闭，两章固定范围完整 EVAL GO。** Voxt 01 保持 **40/40、8/8、48/48、96/96**，Voxt 02 保持 **30/30、6/6、36/36、72/72**；Voxt-01／02 的机制关闭 verdict 不回退。中文 390 px Step 4 的取消公式与英中 360 px Step 3 的权限公式均完整可见。两章合并 deep 探针为 **60 状态、failures=[]、maxPageOverflow=0**；首轮十条公式失败是采集器正则误报，原始报告已保留，不记教程缺陷。
- 三个固定快照均通过 60 页 build、目标静态门、英中三宽度 mobile 与 diff check。双次 pinned transcript：Omni 07 **1,874 词**、SHA-256 `ff31afa85c621ce24e45ff7635829e5e43ea2c0ddf86bae11691a7761e4d0931`；ML 08 **2,711 词**、`a80db503f25bd85e97dee8328e8f2a19e9fcc32e7d78e0251cb7e9463181320a`。Voxt 01／02 pinned transcript 核对为 **619／532 词**，SHA-256 分别为 `bb73b725858414c29f832dcd778b4511faa99cdedc25b7a06e36a30827140ecc`／`b615c44a16458616d7dd4e5451d0a80788aa1aca943dd61689d8bcb518d7aab9`。
- ML 08 两个目标矩阵分别为 **64 状态、56/56 转变、8 deep** 与 **48 状态、40/40 转变、8 deep**，普通舞台最低均 **10.80625 CSS px**、`failures=[]`。主线程已读英中桌面、中文手机、前步入口、双语 deep 和 Voxt 公式实图；独立 reviewer 因 API key 未授权未计证据。证据根：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-1127-1700.ugJ41q/`。未跑真实模型、训练、Voxt、GPU、全站回归或主人最终验收。

## 定点复审：Omni 07 Step 5 `a033e92`（Omni-11）

- [x] 固定 `a033e92ebd5a9778c32967bddae93ec870cf0416` 完成隔离快照复审，只销这一条 queued head。后续 `170227d` 的归属措辞修正与 `f31bdde` 的 Step 6 留队，不继承本 verdict；固定 head 到 `origin/tutorials=f31bdde` 的 Step 5 有后续 diff，第 1 本受保护英文组件与 MDX 未改。
- **Omni-11 的 Step 5 机制动画 GO，整步 NO-GO；finding 与整章保持开放。** 本步 R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十个非视觉项 **19/20**、原 #4/#5 **4/4**、原十二项 **23/24**，冷读洞 **1**。R1 复述：「两个合格进程加入 MPS 服务，pipeline 持有一份租约；TP 和跨卡进程被排除，KV 申报不变。」
- 固定 caption 与双语 deep 摘要写「两个 client 加入一份 pipeline MPS lease」，但舞台和 deep 正文写 pipeline 取得租约、client 加入 MPS 服务。pinned `sglang-omni@db7cbf39` 的 `runtime.py:406-418` 由 `MpsPipelineRuntime` 取得并保存 lease，`runtime.py:482-500` 给进程 token 并验证 client，证明摘要把加入对象写错。原 #10 降为 **1/2**；后续 `170227d` 只登记为作者修正，未提前关闭或改分。
- 七相依次排除 TP、解析 `GPU-A`、拒绝跨卡进程、形成 `2 ≥ 2` 的 GPU 组、取得一份 pipeline 租约、显示 `t0`／`t1` 加入箭头并完成核对，底部保持 `2 GiB → 2 GiB`。pinned 的 TP 排除、物理 UUID 解析、auto 下限、lease 和 token 检查均与当前实现一致；MPS 不改变 KV 申报，也不表示整卡所有权。
- 固定快照通过 60 页 build、目标 readability、deep-check、zh-check、英中三宽度 mobile、中文 Step 5 字号门和 diff check。两次成功重生成均与 pinned transcript 逐字一致：**1,817 词**，SHA-256 `0d64720001f55bcfbe663d6332eff6e5ef31a836241b5a53377031219b22155b`。
- 修正采集器的 counter 正则和相位冻结后，英中桌面、中文 390 px × direct／前步入口共 **42 状态、36/36 个机制转变、2 deep**，普通舞台最低 **11.2565 CSS px**，重叠、SVG 出界和 `failures` 均为 0；早前超时结果作废。主线程已读英中桌面、中文手机、前步入口和双语 deep 实图；drawer-open 舞台最低 **6.857 CSS px** 仍归共享 ML-21／22。reviewer 子代理 API key 失败，独立冷读由协调人完成。
- journal 新扫 **926,832 bytes** 至 `:32016544`，按标题去重合并 **4 份实质报告**：k2 ML 08 Step 4、k1 Step 5 归属修正与 Step 6、d Voxt 03。它们均只登记作者材料，不在本轮改分或销项。upstream `ca3ed92` Ch.19 为 **6 步／2,203 词**，Step 5 实测共享／独占 p90 **2.7／1.4 s**；本章为 **1,817 词**并专讲 MPS lease。显存动机、stream buffers 和资源层地图继续由 **Omni-21／26／31** 承接，不新增重复 finding。
- 本轮关闭与新增 finding 均为 **0**。按 **182 个唯一 ID** 复算仍为 **106 项有效开放（P0 20 / P1 35 / P2 51）、3 STALE、73 关闭**。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-1127-a033.0jsVPT/repo/.bot/out/coord/step5-final-report.json`；代表图 `.../coord/frozen-shots/zh-390-previous-p6.png`。未跑真实 SGLang-Omni、模型、GPU、全站回归或主人最终验收。

## 合并定点复审：Voxt 02 `a9aba73`／ML 06 `de184d2`

- [x] 固定 `a9aba73169f63c8426b027c17c52d21b0ada59bd` 与 `de184d2f1848ade9dea2d1f86de14a4b1fe57d8f` 完成隔离快照复审，只销这两条 queued head。两者到 `origin/tutorials=a033e92` 的目标教程路径 diff 均为空，第 1 本受保护英文组件与 MDX 未改；新入队的 k1 `a033e92` 保留待审，不继承本轮 verdict。
- **Voxt-11 保持开放，`a9aba73` NO-GO；长路径与表格修复定点 GO，Voxt-02 的机制关闭 verdict 不回退。** 三步仍为 R1–R5 **30/30**、机制 R6 **6/6**、原十二项 **72/72**。自定义 **18 状态** deep 矩阵在剔除 SVG／MathML 几何误报后，只剩英中 **360 px Step 3** 失败：`.katex-display` 为 **311 client／354 scroll px**，页面与 `.deep-body` 横溢均为 0，实图却在第二行 `D =` 后裁掉 `works`。这项公式裁切并入 **Voxt-11**，不新增编号。
- **ML-48 的 Ch.6 Step 7 定点 GO；finding 与整章仍因 ML 08 Steps 4–5 及共享 ML-21／22 NO-GO。** 本步为 R1–R5 **10/10**、机制 R6 **2/2**、原十二项 **24/24**；全章保持 **80/80、16/16、192/192**。八相形成控制器展开、全局 **256**、统一 `train`、pack→actor loss→backward→`optimizer.step()`／`v1` 与返回后的 offload，ML-60 不回退。
- 对照 pinned slime `261ecee700b30429ba2cf4d4c27e3fc7ae0a12c7`，本章走 Megatron 后端，主循环等待训练返回；自带 `--colocate` 启用 offload，训练模型在返回后移出 GPU，Step 8 才把 `v1` 交给 rollout。Ch.8 的 FSDP2 两包构造例没有搬成本章更新计数。ML 08 的 Pack 2、Steps 4–5 顺序、概念负担和蓝色图例问题仍按 `882c71c` 的 verdict 返工。
- 两个固定快照均通过 60 页 build、目标静态门、英中三宽度 mobile、diff check 与两次 pinned transcript。Voxt 为 **532 词**，SHA-256 `b615c44a…d7aab9`；ML 为 **1,730 词**，SHA-256 `c1b6a880…64af040`。ML 动画矩阵为 **54 状态、42/42 转变、8 deep**，普通舞台最低 **10.390625 CSS px**，`failures=[]`。主线程已读英中桌面、手机、前步入口、deep 与 Voxt 公式实图；两个 reviewer 子代理均因 API key 失败，未作证据。
- journal 新扫 **446,839 bytes／1 个 wrapper** 至 `:31089712`，其中 **131 个报告段**多为附带旧块；按标题去重后只新增 **1 份实质报告**：k1 `a033e92` 的 Omni 07 Step 5。d／k2 本轮已审报告此前已合并，不重复计数或改分。upstream `ca3ed92` 无 Voxt 或 slime RL-loop 对应章，本轮没有新增范围差口。
- 本轮关闭与新增 finding 均为 **0**。按 **182 个唯一 ID** 复算仍为 **106 项有效开放（P0 20 / P1 35 / P2 51）、3 STALE、73 关闭**，其中 CH-14／15 并入 ML-21／22 计有效开放。证据根：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-1127-1505.Eznwlzub/`，分别见 `voxt/.bot/out/coord-voxt11/` 与 `ml/.bot/out/coord-ml48-step7/`。未跑真实 Voxt、Megatron／FSDP2 训练、rollout、GPU、全站回归或主人最终验收。

## 合并定点复审：Voxt 01 `05942e3`／Omni 07 `7c98efc`

- [x] 只复审并核销 d `05942e3` 与 k1 `7c98efc` 两条 queued head。后续 d `a9aba73`、k2 `de184d2` 不继承本 verdict，继续留队；固定目标路径到 `origin/tutorials=de184d2` 无后续 diff，第 1 本受保护英文组件与 MDX 未改。
- **Voxt-01 关闭，Steps 1–4 GO；新增 P1 Voxt-12，本章仍不记完整 GO。** Step 3 的 same-session 问答、持续接受色与当前相位高亮、`write(r,c)⇔r=c∧¬ended(r)` 均与源码一致。Step 4 先标 cancelled，再分别上演识别／整理两种互斥晚到结果的检查与不交付，最后保存 `cancelled/empty`。四步合计 R1–R5 **40/40**、机制 R6 **8/8**、易读 **48/48**、原十二项 **96/96**，冷读洞 **0**。
- **Voxt-12：中文 390 px 的 Step 4 deep 取消公式右侧被裁。** 实测 `.katex-html` **387 > 328 px**，截图在 `R_A` 后失去右部；公式在 `057e633` 已存在，属新发现的既有呈现问题，不是 `05942e3` 回归，也不重复扣机制分。中英桌面、英文手机及其余目标 deep 状态通过；中文 Step 3 的 4 px scrollWidth 取整未见可见裁切，不另列缺陷。
- **Omni-11 的 Step 4 GO，finding 与整章保持开放。** 同一对照逐相形成 leader 权重、CUDA IPC handle、follower alias、两个私有 KV 池和 `1 W + 2 KV`，保留左侧 `2 W + 2 KV`；`max_total_tokens=30000` 与 Step 3 的 `engine.kv_cache_bytes` 互斥，W 为符号且不声称节省字节。Step 4 为 R1–R5 **10/10**、机制 R6 **2/2**、原十二项 **24/24**、冷读洞 **0**。固定 `7b1c881` 的 Step 1 GO 保留；Steps 2–3、5–6 不在本轮 verdict 内。
- 固定快照通过 60 页 build、目标静态门、双语 mobile、diff check 和两次 pinned transcript。Omni 为 **1,693 词**，SHA-256 `e904b754…4033e2c730`；Voxt 为 **619 词**，SHA-256 `bb73b725…27140ecc`。Omni 修正采集器后得到 **96 状态、80/80 转变、16 deep**，普通舞台最低 **10.760 CSS px**、`failures=[]`；Voxt 为 **188 状态、2,740 断言、0 failures**，另跑 **8 deep** 定位上述中文公式裁切。主线程已读英中桌面、中文手机、前步入口与双语 deep 实图；drawer-open 缩舞台仍归共享 ML-21／22。reviewer 子代理 API key 失败，未作证据。
- upstream `ca3ed92` Ch.19 为 **6 步／2,203 词**，用 **85.7−80=5.7 GB** 超预算、共享／独占 p90 **2.7／1.4 s** 和 **800 ms** 播放期限回答为何默认双卡；本 Omni 章为 **6 步／1,693 词**，本步专讲 MOSS 权重 alias 与私有 KV，范围不同。原版的显存动机、执行测量和资源层划分分别继续由既有 **Omni-21／26／31** 承接，不新增重复 finding；Voxt 无对应原版章。
- 本轮关闭 **Voxt-01**、新增 **Voxt-12**，Omni-11 只扩 Step 4 定点 GO。总计 **182 项：106 项有效开放（P0 20 / P1 35 / P2 51）、3 STALE、73 关闭**。证据根：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-1127-1430.rKgLd2/repo/.bot/out/coord/`。未跑真实 Voxt、SGLang-Omni、模型、GPU、全站回归或主人最终验收。

## 定点复审：ML 08 Step 4 `882c71c`（ML-48）

- [x] [k2] 固定 `882c71ca21bb4ea00608650721461907ac175ea0` 完成隔离快照复审并只销这一行。**ML-48 的 Step 4 NO-GO，Step 3 packing 的定点 GO 不变，finding 与整章保持开放。** 本步 R1–R5 **7/10**、机制 R6 **1/2**、易读 **8/12**、原十二项 **20/24**，冷读洞 **4**。R1 复述：「两包数据算完后，模型只更新一次权重。」R2=0：actor loss、ratio、clip、masked mean、backward、offload 同步成为新名；R3=1：`CLIP` 只有符号和区间，没有台上白话。
- Pack 1 的 ratio、clip、A／B loss 与 `pg_loss=-0.4490` 已独立重算，固定源码也确认 pre-scale→backward→accumulation boundary→optimizer.step 的顺序。当前 Step 4 对 Pack 2 只画 `P1→P2` 和 `grad_accum=[2]`，没有 C 的 loss、梯度或累加状态；随后 Step 5 又回到 pre-scale 和 backward，未说明这是回顾。蓝色图例写「token values and loss」，蓝色 FORWARD 卡却同时展示 7 GB、完整层 U 和 release。四项都并入 **ML-48**，不另增编号：收窄 Step 4 的新概念，补真实两包机制或移除该声称，理顺 Step 5 顺序，修正蓝色图例。
- 固定快照通过 60 页 build、目标 readability、deep-check、zh-check、英中 360／390／430 px mobile、中文 Step 4 字号门、diff check 和两次 pinned transcript。transcript **2,511 词**，SHA-256 `e6e76f60acc1bcf4a28c7b217adfbb2d208bf57f73054acc06adcf56fb939056`。最终审计 **64 状态、56/56 个变化转变、8 deep**，普通舞台最低 **10.806 CSS px**，重叠、出界和 `failures` 均为 0；主线程实读英中桌面、中文手机、前步入口与 deep。首次审计在最后一个 deep 遇到 Node 26 unsettled-await `exit 13`，完整重跑通过，不记教程 finding。reviewer 子代理因 API key 失败，未作证据。
- 证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-ml08-882.PxzECJ/repo/.bot/out/coord/ml48-step4-audit-rerun/`，代表图 `zh-390-direct-p7.png`。upstream `ca3ed92` 没有同类 FSDP2 章；既有最大范围差口仍是 Ch.15 的接受规则及 EAGLE／DFlash／DSpark 对 ML 12 的覆盖。后续 d `f111ef9`／`05942e3` 不在本 verdict 内，d 队列只保留最新 `05942e3` 待下轮。关闭与新增 finding 均为 **0**，总计仍为 **181 项：106 项有效开放（P0 21 / P1 34 / P2 51）、3 STALE、72 关闭**。未跑真实训练、GPU、全站回归或主人最终验收。

## 定点复审：ML 12 Step 8 → ML 13 Step 1 `6168324`（ML-20）

- [x] [k2] 固定 `6168324f2709b0c5c4a9f89504ff939a0d1325ec` 完成隔离快照复审并只销这一行；目标教程路径到 `origin/tutorials=8aeecc1` 无后续 diff，第 1 本受保护英文路径未改，`git diff --check` 通过。后续 k1 `b875a3d`／`8aeecc1` 不继承本 verdict。
- **ML-20 关闭，两步接缝定点 GO；两章都不记完整 GO。** ML 12 Step 8 问第二次模型调用需要哪些 token，ML 13 Step 1 用同一 `P,A,O` 例回答 `P+A+O=2+4+3=9`，并说明只给 `P` 会漏掉 `A+O=7` 个响应上下文 token；多轮 draft-pair 选择明确不在本章范围。两处的 `Derived · not drawn／图外推导` 也准确：ML 12 的 **3.5%** 与 ML 13 的 **`Sample.tokens=14`** 均未画在对应舞台。两步各为 R1–R5 **10/10**、机制 R6 **2/2**、原十二项 **24/24**；ML 12 全章 **80/80、16/16、192/192** 不变，仍因 ML-36 与共享 ML-21／22 NO-GO；ML 13 全章 **80/80、16/16、190/192** 不变，仍因 ML-63／64 与共享项 NO-GO。
- 独立冷读由协调人直接完成；两个 reviewer 子代理均返回 `Invalid or unauthorized API key`，未计作证据。upstream `ca3ed92` Ch.15 仍覆盖接受规则及 EAGLE／DFlash／DSpark，ML-36 的较宽范围差口不变；它没有使这条窄接缝失效，本轮新增 finding **0**。
- 固定快照通过 60 页 build、目标 readability、两章 deep-check、zh-check、英中 360／390／430 px mobile、diff check 与可重复 pinned transcript。ML 12 为 **2,204 词**、SHA-256 `3f974b1ca7d2053ef734ae9c12e4b127cec84ea93743ea018213e35a4822a20e`；ML 13 为 **1,833 词**、SHA-256 `b39adf25ee01ac079cb5140cc685b15e46404a897ac7d1cdbdbb43fe05e6cb0e`。一次组合 `ONLY=12,13` mobile selector 报 `no ready chapters matched`，分两章重跑均通过，不记教程 finding。
- 协调审计为 **42 状态、30/30 个变化转变、8 个 deep、14 张 PNG**，普通舞台最低 **10.175 CSS px**，重叠、出界与 failures 均为 0；主线程实读英中桌面／手机目标相位与 deep。drawer-open 舞台最低 **5.747 CSS px** 仍归共享 ML-21／22，不阻塞本接缝 verdict。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/ls-coord-578.L0YhmB/repo/.bot/out/coord/ml20-seam-audit/`，代表图 `ml13-zh-390-direct-s1-p2.png`。未跑真实训练、rollout、GPU、全站回归或主人最终验收。
- 本轮关闭 **ML-20**、新增 **0**；按 **181 个 ID** 复算为 **106 项有效开放（P0 21 / P1 34 / P2 51）、3 STALE、72 关闭**。13:30 d 失败定位为未耗 quota 的 `HarnessThrottled`，三份 Voxt 01 未提交文件已保留，13:40 自动重试活跃；不是教程门失败。

## 合并定点复审：ML 06 `0e2e009`／Voxt 02 `5e777c3`／Omni 07 `7b1c881`

- [x] 只核销这三条 queued head；k2 后续 `6168324` 保留待下轮，不继承本轮 verdict。三个固定 head 到 `origin/tutorials=b875a3d` 的目标路径复查为：ML 06／Voxt 02 无后续 diff，Omni 07 有 Step 2 新 diff，故本项只覆盖 Step 1。
- **ML-60 关闭，Step 7 GO；整章仍因 ML-48 与共享 ML-21／22 NO-GO。** 图上只列 `tokens · lengths · rewards`，`raw_reward` 已归入图外字段，首份样本 metadata 条件与替换边界一致。R1–R5 **80/80**、机制 R6 **16/16**、原十个非视觉项 **160/160**、原 #4/#5 **32/32**、原十二项 **192/192**；Step 7 原 #12 恢复 **2/2**。
- **Voxt-02 关闭，三步机制 GO；新增 P1 Voxt-11，整章仍 NO-GO。** 固定 head 的 phase 6 只有 Go `idle`，phase 7 消息箭头与 `idle→START` 同相，蓝色仅表示消息及路线。R1–R5 **30/30**、机制 R6 **6/6**、原十二项 **72/72**。双语 390 px deep 的长源码路径使 `.deep-body` 横溢 **55 px**、路径右缘 **444.875 px**；deep 与 parent `38a6d10` 完全相同，属于新发现的既有呈现问题，不是 `5e777c3` 回归，也不重复扣内容分。
- **Omni-11 仅 Step 1 GO，finding 与整章保持开放。** 同一根 80 GiB 长条依次形成 60 GiB weights、20 GiB KV 和 75%／25%；Step 1 为 R1–R5 **10/10**、机制 R6 **2/2**、原十二项 **24/24**。Steps 2–6 的 KV 领取、alias、MPS lease 和 offload 不在本次 verdict 内；后续 `b875a3d` 的 Step 2 也不继承通过。
- 三个固定快照通过 60 页 build、目标 readability／deep-check／zh-check／英中三宽度 mobile、diff check 和 pinned transcript；词数／SHA-256 分别为 ML **1,551／`f203326b…bef7d13cf7`**、Voxt **532／`b615c44a…d7aab9`**、Omni **1,537／`f1f46fdb…98d721d8`**。定向矩阵为 ML **24 状态、18 转变、8 deep**，Voxt **24 状态、21 转变、4 deep**，Omni **12 状态、9 转变、4 deep**；普通舞台最低均 **11.760 CSS px**。ML／Omni `failures=[]`，Voxt 仅上述两个手机 deep 失败。三项独立冷读均 PASS，主线程已读英中桌面、中文手机、目标相位与 deep 实图；PNG 唯一哈希为 **31/32、30/30、16/16**。
- journal 新扫 **810,108 bytes／2 个 wrapper** 至 `:28072073`，相对已并材料新增 **2 份实质报告**：d 的 `5e777c3` 与 k2 的 ML-20 `6168324`；后者只登记待审。13:14 d `rc=1` 没有新完成报告，已推 head、既有报告和四文件 Voxt 01 草稿均保留，13:19 已自动重开，不据该回执改教程 verdict。
- 本轮关闭 **ML-60／Voxt-02**，新增 **Voxt-11**，Omni-11 不销项。按 **181 个 ID** 复算为 **107 项有效开放（P0 21 / P1 35 / P2 51）、3 STALE、71 关闭**。未跑真实模型、训练、Voxt、GPU、全站回归或主人最终验收。

## 合并定点复审：Omni 06 `7624280`／ML 08 `25025b4`／Voxt 02 `38a6d10`

- [x] 固定三个 head 复审，后续 d `5e777c3` 与 k1 `7b1c881` 不继承 verdict。d 队列只移除已审的 `38a6d10 d487cc2`，保留 `5e777c3`；k1 新行保留。停止的是超过 50 分钟的旧 wrapper，所有 lane 工作树和未提交修改均保留。
- **Omni-10／63 关闭，八步机制 GO；完整 EVAL 仍因 Omni-21 NO-GO。** 收集、补位、encode、成本拒绝、stream ingest、历史对照、429／503 与 downstream poll 都有机制相位，Step 2 的灰色 `A · finished` 已出现在 Round 2 且不在 running batch。R1–R5 **80/80**、机制 R6 **16/16**、原十二项 **192/192**，八步均 **10/10、2/2、24/24**。
- **ML-48 的 Step 3 packing 增量 GO，finding 与整章保持开放。** 统一 `train`、reward repetition、first-fit 包数、DP `MAX`、均衡 packing、`flat_tokens/cu_seqlens` 和 `grad_accum=[2]` 已上演；本步 R1–R5 **10/10**、机制 R6 **2/2**、原十二项 **24/24**。actor loss、backward／update／offload、unpack、其余 ML 08 工作和 Ch.6 Step 7 未闭合，不把本步分扩成整章总分。
- **Voxt-02 保持开放：Steps 2–3 GO，Step 1 与整章 NO-GO。** 固定 `38a6d10` 的 Accessibility 与麦克风两条路径通过，但 Step 1 phase 6 已有 JSON→Go 消息箭头，phase 7 才从 `idle` 切换到 `START`；固定页实测两相均 `messageArrows=2`。R1–R5 **30/30**、机制 R6 **5/6**、原十二项 **72/72**。后续 `5e777c3` 正改这一相，但未审，不提前销项。
- 三个固定快照通过 60 页 build、目标 readability／deep-check／zh-check／mobile／diff check 和两次 pinned transcript；SHA-256 分别为 `8f4f6e9b…f87cfeb94d`、`9dd10680…f9542`、`b615c44a…7aab9`。Omni 已落盘 **207 状态**、最低 **10.806 CSS px**、`failures=[]`，但 wrapper 后来超时，不声称正常退出或完整截图覆盖；ML 为 **48 状态、40/40 转变、8 deep**、最低 **10.391 CSS px**；Voxt 为 **144 状态、1,068 断言、0 failures**。主线程已读目标实图，失败的 reviewer subagent 不作证据。
- journal 新扫 **801,589 bytes／2 个 wrapper** 至 `:27261965`；已审 head 的报告去重合并，另把 k2 ML-60 `0e2e009` 登记待审，d `5e777c3` 与 k1 `7b1c881` 保持 queued。新增 finding **0**，关闭 **Omni-10／63**。总计 **180 项：108 项有效开放（P0 22 / P1 34 / P2 52）、3 STALE、69 关闭**。未跑真实模型、训练、Voxt、GPU、全站回归或主人最终验收。

## 合并定点复审：Omni 06 `da72e29`／ML 12 `f577514`／Voxt 01 `057e633`

- [x] 只复审各 lane 最新 queued head：k1 `da72e29 66016e7`、k2 `f577514 f7a492f`、d `057e633 0f71338 7e30867 1d6132b 7b758d6`。同 lane 较旧三行按 superseded 删除，不单独给 verdict；六行队列全部核销。后续未入队 origin 提交不继承本轮结论。
- **Omni-52 关闭，Step 4 定点修复 GO，整章仍因 Omni-10 NO-GO。** 两面板统一使用 27,000 帧比例尺、各自 `panel.x+16` 原点和同一相对位置的 24,000 limit。协调复算英中桌面、中文 360／390／430 px、direct／前步入口共 10 个状态，`width/value`、相对原点和 limit 全过，页面横溢为 0。独立冷读 PASS，主线程已读双语 deep 实图。Step 4 为 R1–R5 **10/10**、机制 R6 **0/2**、原十二项 **24/24**；静态动画项不由本修复关闭。后续 `ff6bf9a…5fa7ca3` 改了同章动画，源码核对保留上述比例公式，但不继承本步完整 verdict。
- **ML-18／34 关闭，Step 5 定点修复 GO，整章仍因 ML-20／36 和共享 ML-21／22 NO-GO。** 舞台、双语 deep 与 transcript 均给出 shared embedding／LM head 前向、target 与 shared 两类辅助 CE 零梯度和主 RL 更新边界；deep 不再声称图上有不存在的蓝线。Step 5 为 R1–R5 **10/10**、机制 R6 **2/2**、原十二项 **24/24**；全章既有 **80/80、16/16、192/192** 不改。
- **Voxt-01 保持开放，Steps 1–2 GO，Steps 3–4 NO-GO。** Step 3 caption 把 `A≠B` 写成未通过的检查，蓝色同时表示当前相位和 B 的接受结果，deep 的 `write(r,c)⇔r=c` 漏掉 current run 未完成条件。Step 4 先显示晚到结果再标记 cancelled，并把识别、整理两种来源同屏并列；这与先置 `r.cancelled`、任一路返回后再检查的源码顺序不符，也没有分别上演两道检查。`late results stop` 应收窄为“不交付”。这些子项并入 Voxt-01，不另增编号。四步合计 R1–R5 **40/40**、机制 R6 **6/8**、易读 **46/48**、原十二项 **92/96**。
- 三个固定快照均通过 60 页 build、目标 readability、deep-check、zh-check、双语 mobile、diff check 和两次 pinned transcript。k1／k2／d transcript SHA-256 分别为 `f55b4c05…68e2324eba`、`1f085248…a962a1e5`、`a97fd782…5ff640cca`。k2 复跑为 **40 状态、32/32 转变、8 deep、37 个唯一 PNG**，零重叠／出界；k1 初发 caption 失败是快照依赖符号链接导致的 Vite 403，改本地依赖后通过，不记教程缺陷。k2／d 各一次 transcript `exit 13` 后均连续两次成功，记为 flaky run。
- 独立冷读 `ses_de14b5311ffeIGM7HRb11SzWmR` 与 run `22892-2` 的 reviewer 只提供线索，以上 verdict 由主线程按固定源码、实图和复跑结果裁定。`22892-2` 的 `rc=1` 是 reviewer JSON 尾逗号触发 `OutputSchemaError`，不是教程硬门失败；`state/hmz-failed` 已核后清空，`quality-pending` 为空。
- 本轮 journal 去重合并 **11 份新报告**至 `:26460376`，关闭 **Omni-52、ML-18、ML-34**，新增编号 **0**。按 180 个唯一 ID 逐行复算并纠正旧汇总差 1：总计 **180 项：110 项有效开放（P0 23 / P1 34 / P2 53）、3 STALE、67 关闭**。未跑真实模型、训练、Voxt、GPU、全站回归或主人最终验收。

## 合并定点复审：Omni 05 `9c91985`／ML 07 `6b63241`

- [x] [k1/k2] 固定两个干净快照，分别核销 k1 `9c91985 54777a1 975362f b89db6c 308a9d5 ac65a00` 与 k2 `6b63241 622eac2` 队列行。两章硬门统一采用 60 页 build、目标 readability／deep-check／zh-check／英中三宽度 mobile、目标步字号门和双次 pinned transcript；Omni 05 后续 `05543c7 abc9a49` 不继承本 verdict，ML 07 固定 head 到最终 fetch 的目标路径 diff 为空。
- **Omni-09／50 关闭，五步机制动画 GO；完整 EVAL 仍因 Omni-34 NO-GO。** Steps 1–3 分清错误覆盖、DataRef 字段使用、pending／DataReady／watcher／`job.ready`；Steps 4–5 依次形成 receiver copy→close/unlink→ACK 与 sender ACK→`mark_receiver_done`→`sem.release`→pending 删除。每步易读 12/12、原十二项 24/24，机制 R6 **10/10**；错误路径引用仍归 Omni-34。
- Omni 05 双次 transcript 为 **1,249 词**，SHA-256 `4d0035fb99ad5d7f6970a5372d4b9390ae78657bf0d497f5fa7d81836609ea04`。英中桌面与中文 390 px × direct／前步入口共 **156 状态、126/126 个机制转变、156 张 PNG／134 个唯一 MD5**，最低 **11.76 CSS px**，重叠、SVG 出界、页面横溢和 failures 均为 0。主线程已冷读全部生命周期链、双语 deep 和 Steps 4–5 英中代表图。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261127-KkLhRB/omni05/.bot/out/`。
- **ML-55 关闭，ML 07 完整 EVAL GO。** Step 5 同一 bucket 逐相形成 `PP/EP broadcast→TP gather→unpad→HF layout→handles→ray.get→clear`，handles／`ray.get` 后转换副本仍保留，`clear` 才释放，随后 Bucket 2 上卡。R1–R5 **80/80**、机制 R6 **16/16**、原十个非视觉项 **160/160**、原 #4/#5 **32/32**、原十二项 **192/192**。
- ML 07 双次 transcript 为 **2,161 词**，SHA-256 `8aab5d0297fb937d7a51dc7cd40d2e3c147a6d8a40be8b9af23fccf3eb5a7059`。独立审计 **80 状态、72/72 个机制转变、64 次桶状态变化、4 个 deep**；80 次记录截图有 **70 个唯一 MD5**，保留 **42 张 PNG／39 个唯一 MD5**。最低 **10.233 CSS px**，重叠／出界／failures 为 0；主线程已冷读双语实现并实读转换链和中文手机图。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261127-KkLhRB/ml07/.bot/out/coord-ml55-step5/`。
- 同轮 journal 另合并三份作者材料，不提前改 verdict：k1 `844c554` 的 Omni-51 Step 9 修复仍留队列；d 的 Voxt 01 Steps 1–2 `fc3b939` 只登记 session 创建与同一 A 过站材料，Voxt-01 保持开放；k2 `3519b89 6fcb7d0` 的 ML-63／64 修复仍留队列。后续 d `7e30867 0f71338` 也只登记为新到材料。未跑真实 SGLang-Omni、SHM 进程间传输、权重更新、模型、GPU、全站回归或主人最终验收。

## 合并定点复审：ML 13 固定 `0ad6a13`

- [x] [k2] 固定 `0ad6a13` 快照核销 `3a106be 0547d98` 与 `0ad6a13 0282af3` 两行；目标教程到复审时 `origin/tutorials` 无后续 diff。60 页 build、八步 readability、`deep-check 13`、`zh-check`、英中全章及中文 Steps 5／8 三宽度 mobile、目标 diff check 均通过。两次 transcript 与 pinned 逐字一致：**1,831 词**，SHA-256 `bbf346860045c4573f2952d3b3f20cbe6d8c76487a2f1ec826755fac1dfe042d`。
- **ML-52 关闭。** Step 5 用相同行宽并列每轮 concat 与先 buffer 再 concat，逐相形成输入、两种输出和 `2+1+3=6` 行同时存活；保留 `torch.cat([T0,T1],dim=0)`，明确峰值是否下降未测量。独立审计 **24 状态、18/18 个机制转变、4 个 deep、22 个唯一 PNG**，普通舞台最低 **10.130859375 CSS px**，重叠／出界／failures 为 0。
- **ML-53 的原收尾问题关闭。** Step 8 以 padding 后的 batch 收尾，明确本章不测量生成、工具和训练等待，不再留下无 ready 下一章承接的 profiling 问题。独立审计 **24 状态、18/18 个机制转变、4 个 deep、24 个唯一 PNG**，普通舞台最低 **10.175376647834275 CSS px**，重叠／出界／failures 为 0。
- **新增 ML-63／64，Step 8 和整章仍 NO-GO。** 中文 caption 把 seven-/twelve-token responses 写成「7 和 12 个响应」，漏掉 token 长度，原 #11 扣 1；双语 deep 把相乘前 raw response mask 的 padding 直接写成 0，但 pinned `agent_loop.py:354-365` 使用 `tokenizer.pad`，只有 pad ID 为 0 时该中间值才成立，原 #9 扣 1，最终 mask 不受影响。R1–R5 **80/80**、机制 R6 **16/16**、原十个非视觉项 **158/160**、原 #4/#5 **32/32**、原十二项 **190/192**。
- 主线程读取 Steps 5／8 的英中末相及中文手机初相实图，场景完整，未见新增裁切或重叠。初次浏览器审计受快照符号链接依赖导致的 hydration 故障影响，全部作废；改用本地依赖 clone 后重跑，不把该环境故障记成教程缺陷。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-ml13-0ad.S36mvU/.bot/out/`。未跑真实训练、rollout、工具调用、VLM、GPU、全站回归或主人最终验收。

本轮关闭 **ML-52／53**，新增 **ML-63／64**。总计 **180 项：115 项有效开放（P0 23 / P1 37 / P2 55）、3 项 STALE、62 项关闭**。d 的 Voxt 10 Step 5 报告 `00365a2` 已合并入记录并补入待审队列；本轮未重跑或裁定该提交，k1 的 Omni 05 Steps 1–3 `9c91985` 也不继承本轮 verdict。

## 合并定点复审：Omni 11／13 固定 `83f2901`

- [x] [k1] 固定 `83f2901` 快照核销 `6f53cbc 9ae66a2 45a9c2a` 与 `83f2901 5f8d372` 两行；目标文件到复审时 `origin/tutorials` 无后续 diff。60 页 build、静态机制、算术、来源边界、章间接缝、目标 deep／zh／mobile 和两次 pinned transcript 比较均通过。
- **Omni-48／66／67 关闭，Omni 11 完整 EVAL GO。** Steps 1／4–5 统一为 Slow sample→reset＋Fast call 0→`sem_id/c0`→Fast calls 1–9；首步有 `preprocessing → tts_engine → vocoder` locator 和 22 个生成帧及调用次数的具体问题规模。R1–R5 **80/80**、机制 R6 **16/16**、原十个非视觉项 **160/160**、原 #4/#5 **32/32**、原十二项 **192/192**，Step 1 的原 #1／#10 各恢复 1 分。
- Omni 11 目标审计覆盖 Step 1 五相、Step 4 十二相、Step 5 五相的英中 direct／前步入口及中文 390 px；所有相邻转变均改变机制对象，最低 **10.806 CSS px**，重叠／出界为 0。transcript **2,313 词**，SHA-256 `c92cdd4d4679c2a6314da1845e013ff063f36f7d88c9d67d73374fc4e984eed9`，与 pinned 逐字一致。
- **Omni-49 关闭，定点修复 GO；固定 `bd4aa5d` 的完整 EVAL GO 保留，当前 `83f2901` 完整 EVAL 仍因 Omni-51／59 NO-GO。** Step 5 用同一 0–90 GB 尺并置旧 32,768-token 例和当前 65,536-token 默认：当前 KV **6.291456 GB**、总量 **88.891456 GB**，移走 talker 后 **80.891456 GB**，仍超 **0.891456 GB**；旧例 **77.7 GB fits** 不再冒充当前结论。R1–R5 **100/100**、机制 R6 **20/20**、原十二项 **240/240** 不变。
- Omni 13 Step 5 的六组 direct／前步入口审计共 **30 状态、24/24 个机制转变**，最低 **11.578 CSS px**，重叠／出界为 0；目标双语 deep 通过。transcript **3,519 词**，SHA-256 `d0349f418a0aeda2160dc6bdd61fbc33a98aa0bc35f5463e408ae1465a4beaf9`，与 pinned 逐字一致。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-k1-83f.TF0385/.bot/out/`。未跑真实 Fish／SGLang-Omni、模型、GPU 或主人最终验收。

## 合并定点复审：ML 06／07／09／10 固定 `88fc4d1`

- [x] [k2] 固定 `88fc4d1` 快照核销 ML 10 的子集行 `e7511b2` 与完整行 `83b73a0 d429831 b5cc7ba e7511b2`，以及 ML 06 的 `749347d bcccdb0`、ML 07 的 `4bae53e e8a69d1`、ML 09 的 `88fc4d1 9fd99a0`；ML 07 的另一完整行已单独核销。目标文件到复审时 `origin/tutorials` 无后续 diff，60 页 build、目标静态门和 pinned transcript 比较通过。
- **ML-61／62 关闭。** ML 06 Step 3 双语手机改为「写 8 份回答」，不再保证采样唯一；360／390／430 px 双语 deep 表格无页面或表格横溢。R1–R5 **80/80**、机制 R6 **16/16**、原十二项 **190→191/192**；完整 EVAL 仍因 ML-48／60 **NO-GO**。transcript **1,517 词**，SHA-256 `58c569eaa3a84b8619bc12e641c9f228ae2623aad0faecb4020f52bae8c686f6`。
- **ML-50 关闭。** ML 07 Step 7 上演首次通信、建组后 warm-up 和计时后的完整更新，补回 1B／8B 约 **0.5／0.6 s**，保留 debug-note 与 CI 设备边界。定点审计 **36 状态、30/30 个转变、4 个 deep、34 个唯一 PNG**，最低 **10.14125 CSS px**，failures／重叠／出界为 0。全章 **80/80、16/16、192/192** 不变，完整 EVAL 仍因 ML-55 **NO-GO**。
- **ML-51 关闭。** ML 09 Step 6 把额外转置 FP8 输出、供反向使用的高精度 activation 副本和转换工作放上舞台，没有把 CPU-bound 写成该公开行的确定归因。定点审计 **30 状态、24/24 个转变、4 个 deep、28 个唯一 PNG**，普通舞台最低 **10.506 CSS px**，failures／重叠／出界为 0。全章 **80/80、16/16、192/192**，完整 EVAL 仍因 ML-38 **NO-GO**。
- **ML-19 关闭，ML 10 Step 8 R2 恢复 2/2，完整 EVAL GO。** Step 8 先建立 W4A16 的 INT4 存储／BF16 计算，再独立解释指令内部 FP32 累加；Step 9 的章末问题、双语 Next 和实际链接都交给 ready 的第 12 章第 1 步。R1–R5 **89→90/90**、机制 R6 **18/18**、原十二项 **216/216**。
- ML 10 初次审计失败来自旧 harness 仍期望五个 Step 8 相位和旧 deep／next-chapter 文案；不改教程源码，用独立修正版对同一固定 head 重跑后通过：**76 状态、58/58 个转变、9 个机制步、12 个 deep、76 个唯一 PNG**，最低 **10.466 CSS px**，重叠／出界为 0。transcript **2,265 词**，SHA-256 `343fc025b9ea11594480c1cd471962098367b750a435dd7878447d542eb04fc1`。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-k2-88f.Xxw4mA/.bot/out/`。未跑真实训练、SGLang／CUDA、GPU、全站回归或主人最终验收。

本轮连同前述 ML-41～44 和 d 的 report-only 行共核销九条队列；新增 finding **0**，关闭 **Omni-48／49／66／67、ML-19／50／51／61／62**。总计 **178 项：115 项有效开放（P0 23 / P1 38 / P2 54）、3 项 STALE、60 项关闭**。后续 Voxt Steps 2–3、Omni 05、新 k2 行 `3a106be 0547d98` 及收尾 fetch 新见的 `b89db6c 00365a2 0282af3 0ad6a13` 不继承本轮 verdict。

## 记录复核：Voxt 10 报告收尾 `277c54c`／`04be539`

- [x] [d] 两个提交的 parent diff 均只改 `.bot/out/report.md`，只核销这一行。`277c54c` 增加一段等待记录，`04be539` 删除该段，累计净余一个 EOF 空行；Voxt 10 的组件、MDX、双语 deep 和 transcript 均无 diff。
- **report-only 核销，新增 finding 0，不改分。** `04be539` 的 `git diff --check` 只报 `.bot/out/report.md:2046: new blank line at EOF`，不记教程缺陷。后续 `c18be7e` 已改 Voxt 10 Steps 1–3，但尚未入队，不并入本次裁定，也不继承此前 Voxt 10 的任何 verdict。未重跑教程硬门、真实 Voxt、模型或全站回归。

## 定点复审：ML 07 `ffc1bca`…`4c4a536`

- [x] [k2] 固定 `4c4a536` 快照完成六个提交的累计源码冷读、目标硬门、双入口动画矩阵和实图复审，只核销完整批次行。六个 `git diff --check` 全过，第 1 本受保护英文路径未改；`4c4a536..origin/tutorials` 对目标教程无后续 diff。
- **ML-41～44 关闭，定点修复 GO；完整 EVAL 仍 NO-GO。** R1–R5 **80/80**、机制 R6 **16/16**、原十个非视觉项 **160/160**、原 #4/#5 **32/32**、原十二项 **192/192**。Step 2 只引入 checkpoint，R2 恢复满分；Step 5 的 bucket 相位和 Step 6 的手机失败措辞恢复原 #10 各 1 分。ML-50／55 独立开放，新增 finding **0**。
- ML-43 的 Step 2／4／7 图外 API、TP 2 形状和计时设置均有显式 `not drawn`／「图外」边界；Stage、caption、双语 deep 与 transcript 一致。Step 5 deep 现在分清初相、清空 Bucket 1 和末相 Bucket 2 上卡，不再把首相当整步终态。
- 固定快照通过 60 页 build、八步 readability、`deep-check 07`、`zh-check`、英中全章及中文 Steps 2／4／5／6／7 三宽度 mobile。双次 transcript 与 pinned 一致：**1,988 词**，SHA-256 `bda0a125bd055f703774d63b436d885ce6d4e5b55517ae5e5d7940f2fa93e39a`。
- 独立审计 **166 个状态、134/134 个机制转变、10 个 deep、159 个唯一 PNG 哈希**，最低 **10.910 CSS px**，重叠／出界／页面横溢／failures 均为 **0**。主线程读取五步中文手机代表图、Step 6 英文手机图和双语 deep 实图。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-ml07-4c4.zNhXiz/repo/.bot/out/coord-ml07-audit/`。未跑真实权重更新、训练、SGLang／CUDA、GPU、全站回归或主人最终验收。

## 记录复核：Omni-47 补图 `18f0b6e`／`c698401`

- [x] [k1] 固定 `c698401` 快照复核两个提交并只核销对应队列行。`18f0b6e` 补交两张 Step 7 控制截图和共享报告，`c698401` 只修正报告中的证据提交号；教程源码、transcript 和评分卡均无 diff，第 1 本受保护英文路径未改。
- **证据补交 GO，新增 finding 0，不改分。** 主线程读取 `omni14-en-step7.png` 与 `omni13-zh-step7.png`：两图分别显示 `07 / 08`、`07 / 10`，与报告中从 Step 6 按 ArrowRight 后的 `data-animation-step=6` 相符，场景完整，无新增裁切或重叠。它们补强固定 `df5fdfb` 的 Omni-47 关闭证据，不替代此前 56 个交互状态与目标硬门，也不重评 Omni 13／14 内容或其他开放项。
- 两个 `git diff --check` 均通过；`c698401..origin/tutorials` 对两章目标教程无后续 diff。无教程变化，未重复运行 build 或浏览器矩阵，未跑真实模型、GPU、全站回归或主人最终验收。

## 记录复核：Voxt 11 评分往返 `e153ede`…`866b58b` 与撤回 `3b81fdf`

- [x] [d] 逐提交核对五个 parent diff 后，固定 `3b81fdf` 的最终记录，并核销 `866b58b f00b242 6d56014 e153ede` 与 `3b81fdf` 两行。它们只改共享报告、progress 和 Voxt 08／11 评分卡，没有教程源码或 transcript diff；`3b81fdf..origin/tutorials` 对 Voxt 11 目标记录无后续变化。
- **记录同步 GO，新增 finding 0，不改教程 verdict。** 最终评分卡明确撤回 `866b58b` 的「公布 144/144、差异未决」，逐步非视觉项 **119/120** 加原 #4/#5 **24/24** 为 **143/144**；R1–R5 **54/60**、机制 R6 **12/12**、整章 NO-GO 均不变。Voxt 08 的固定 `bb70918` GO 同步也不扩大为本轮新验收。
- 五个 `git diff --check` 全过。零教程 diff，未重复运行硬门、服务或浏览器；记录往返不新增或关闭 finding，合并开放计数不变。未跑真实 Voxt、模型、全站回归或主人最终验收。

## 定点复审：Omni 13／14 `937ba01`／`b09addf`／`df5fdfb`

- [x] [k1] 固定 `df5fdfb` 快照完成源码、真实浏览器交互、目标硬门和实图复审，只核销这一行。`937ba01` 只改两个父组件的 `StepControls` 接线，两个记录提交只改共享报告；三个 `git diff --check` 全过，共享 `StepControls` 与第 1 本受保护英文路径未改。`df5fdfb..origin/tutorials` 对 Omni 13／14 目标文件无后续教程 diff。
- **Omni-47 关闭，跨步控制定点修复 GO；不重评内容或动画，完整 EVAL 仍 NO-GO。** 两个父组件都由 `bind:step` 改为显式 `{step}` 和 `onchange={(s) => (step = s)}`，与共享组件实际回调接口一致。Omni 13／14 既有内容分、Omni-48～67 的其他开放项及共享 ML-21／22 不变，新增 finding **0**。
- 主线程独立覆盖两章 × 英中 × 桌面／手机共 **8 组、56 个交互状态**：直接 Step 6、Next、ArrowRight、ArrowLeft、Previous、Reset 和进度段依次命中 `06→07→08→07→06→01→05`，每次 counter 与 `data-animation-step` 一致，页面错误、页面横溢均为 **0**。等待末相后保留 **16 张 PNG**，主线程读取两章英中桌面／手机代表图，确认换步后的实际场景与 counter 相符。
- 固定快照通过 60 页 build、Omni 13 十步／14 八步 readability、两章 deep-check／zh-check、英中全章及中文 Steps 6／7 三宽度 mobile。两次 transcript 均与 pinned 逐字一致：Omni 13 **3,419 词**，SHA-256 `0c97c88f5c600af5b0bc9aedd1ad23e97c30731da2980e83e60b616eb02438c6`；Omni 14 **2,306 词**，SHA-256 `0474b93abf85f061903eedd474b37fe0f75ec398d1386c05615c51a7e6b2e4c3`。
- 证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-omni47-df5.324TRW/repo/.bot/out/coord-omni47-controls/`。未跑真实 SGLang-Omni、SSE／raw-PCM、模型、GPU、全站回归或主人最终验收。

## 定点复审：Omni 07 Steps 5–6 `170227d`／`f31bdde`

- [x] [k1] 按 oldest-first 固定 `f31bdde`（含 `170227d`）完成 Steps 5–6 定点复审；`170227d` 单独核销，不作 GO verdict。主线程冷读、硬门、逐相实图与 pinned source 裁定：**Step 5 GO，Step 6 机制动画 GO、整步 NO-GO；Omni-64 关闭，新增 P1 Omni-68。** Step 5 R1–R5 **10/10**、R6 **2/2**、易读 **12/12**、原十二项 **24/24**、冷读洞 **0**；Step 6 R1–R5 **10/10**、R6 **2/2**、易读 **12/12**、原十二项 **22/24**、冷读洞 **0**。Steps 2–3、Omni-31 和整章不继承 verdict。
- Step 5 的 lease 现在由两个 MPS client 所在 pipeline 持有一份，舞台、caption、双语 deep 与 pinned `runtime.py` 一致。Step 6 已将 owner scope 收窄为 AuK offload route，caption 和 deep 都说明 B 必须等 A 的 terminal result 交付；ownership-scope finding 关闭。advisory cold read 的 Step 5 低分不采纳，advisory Step 6 的四条机制异议经源码确认后合并为 Omni-68。
- **Omni-68：Step 6 开场与 offload 边界和 pinned 实现不符。** 构造最后注册 DiT，开场却是三件全休眠；deep 漏掉 undelivered result 经 `cancel()` 释放；默认 `mmap` 被写成 host memory；`torch.cuda.synchronize(device)` 被写成 scheduler-stream-only sync。开场改为 DiT resident，并补全取消、权重来源和设备级同步边界。
- 固定快照 60 页 build、目标 readability／deep-check／zh-check、英中 360／390／430 px mobile、中文字号和 diff check 全过；transcript 两次 pinned 一致，**1,876 词**，SHA-256 `56d449ef89a719744e27ad0f4f2e09f22d8646889c9449ef9e465800a53f96dc`。Step 5 **112 状态／96 机制转变／8 deep**，Step 6 **66 状态／60 机制转变／8 deep**，可见重叠和出界为 0。恢复审计里的英文断言误套中文及错误文本假设分别裁定，JSON 为 `allPass=true`、`tutorialFailures=[]`；deep-open 小字和手机焦点仍归共享 ML-21／22。
- 证据目录：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-1127-f31.2hlDRW/repo/.bot/out/coord-f31/`。`f31bdde..origin/tutorials` 对 Omni 07 目标路径为空；后续 `ff8aeeb` 和 d 的 Voxt 三个提交保留 queued，不继承本轮结论。本轮关闭 **Omni-64**、新增 **Omni-68**，按 **183 个唯一 ID** 复算为 **106 项有效开放（P0 20 / P1 36 / P2 50）、3 STALE、74 关闭**。未跑真实 SGLang-Omni、GPU、全站回归或主人最终验收。

## 定点复审：ML 03／04 `c4ab9c8`／`d9b4ede`／`1617877`

- [x] [k2] 按 oldest-first 固定 `1617877` 快照（教程树含 `c4ab9c8`、`d9b4ede`）完成主线程冷读、硬门、相位矩阵和实图复审，只核销这一行。`1617877` 是记录提交，父 diff 只改共享报告；三个提交的目标 `git diff --check` 全过，第 1 本受保护英文路径未改，`1617877..origin/tutorials` 对两章目标文件无后续 diff。
- **ML-45／46 关闭；ML 03 定点修复 GO，ML 04 的 Step 6 数据日程与 Step 7 接缝 GO，两章完整 EVAL 仍 NO-GO。** ML 03 保持 R1–R5 **60/60**、机制 R6 **12/12**、原十个非视觉项 **120/120**、原 #4/#5 **24/24**、原十二项 **144/144**，ML-31／49／59 独立开放。ML 04 改为 R1–R5 **70/70**、机制 R6 **14/14**、原十个非视觉项 **138/140**、原 #4/#5 **28/28**、原十二项 **166/168**；Step 6 恢复原 #4 的 1 分，ML-31／32 的 Step 1／7 原 #7 各 1 分保留。
- ML 03 Step 4 现在先到 M=`5,514`，明确 `5,514−4,536=978`，再走 44 个位置到 E=`5,558`，末相 `978+44=1,022` 与日志约 1,020 个重算 token 分开；桌面和手机同步，没有把示意间距当线性 token 刻度。
- ML 04 Step 6 的八相完整形成输入、三轮 Reduce-Scatter、三轮 All-Gather 和终态；每轮可见 chunk、sender、receiver、部分和／不再相加及 holder。独立核对六轮日程：RS2 的 `A · GPU 1→GPU 2 · 3+3=6` 与 Step 7 的慢边一致，终态 `2×(4−1)=6`、`6×S/4=1.5S` 正确。
- 固定快照 60 页 build、两章 readability／deep-check／zh-check、英中全章及中文目标步三宽度 mobile 全过。两次 transcript 均与 pinned 逐字一致：ML 03 **1,342 词**，SHA-256 `3b7f8a1b0e5eaf8221199b0dfd5081df0771942a6d8a5530518f1088367f2159`；ML 04 **1,390 词**，SHA-256 `770ffe3df018946e9548d8b2d627b3a91f559065b67217345dd053fe63cedf4f`。
- 英中桌面与中文 390 px × direct／前步入口共 **18 组、108 个状态**，每个目标均为全相位唯一签名；另有 **6 个 deep** 展开检查。最低 **11.760 CSS px**，重叠、SVG 出界、页面横溢、deep／KaTeX 失败均为 **0**。主线程读取 ML 03 的 M／E／末相及中文手机末相、ML 04 的 Ring 输入／末相与中文手机、Step 7 初相／慢边相和中文手机；新增 finding **0**。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-ml0304-1617877/repo/.bot/out/coord-ml0304-audit/`。未跑真实 NCCL／SGLang、模型、GPU、全站回归或主人最终验收。

## 定点复审：Voxt 10 Step 1 `bd884d2` 与三个记录批次

- [x] [d] 固定 `bd884d26787d2032c1973c6701218c3556706dbc` 完成主线程冷读、目标硬门、双入口相位矩阵和实图复审；随后核销 `bd884d2`、report-only `fee7264`、`fe0d51a 2d48d6b` 与 `649bc13` 四行。后三批只改共享报告，不改 Voxt 教程或分数；`fee7264` 的 reviewer 只作线索，不代替本 verdict。
- **Step 1 三相机制 GO，但本步和整章仍 NO-GO。** 文件输入与 `Voxt transcribe`、SRT／TXT 输出依次形成，R6 **2/2**。主线程不采信作者 12/12，也不全盘照搬 reviewer：本步 R1–R5 **10/12**（R2／R5 各 1），原十个非视觉项 **19/20**（#3 为 1），原 #4/#5 **4/4**，原十二项 **23/24**。整章在当前已审口径改为 R1–R5 **109/110**、机制 R6 **2/22**、原十个非视觉项 **216/220**、原 #4/#5 **44/44**、原十二项 **260/264**；其余十步不在本轮重审。
- [x] [d] **P1 · Step 1 同屏新名过多，固定 `00365a2` 关闭。** 首步只引入文件路线与 `Voxt transcribe`，M4A 留到 Step 2、SRT／TXT 留到 Step 8；R2 恢复 2/2。
- [x] [d] **P2 · Step 1 的 115.2 MB 可感比较与指向，固定 `68fc323c` 关闭。** 本步现在由常量推导 `115.2 MB ≈ 29 phone photos`，舞台用白话解释 decoded 并指向 Step 2 的字节计算；4 MB 照片基数在双语 deep 的「图外推导」中给出。固定协调复审为 **12/12、24/24、0 内容洞、0 最终显示洞 GO**。该子项没有独立 finding ID，不改变关闭计数。证据 `state/coord-1208-0041-merge/d-68fc-review/fixed-review.md`。
- 固定快照通过 `git diff --check`、60 页 build、Step 1 readability、deep-check、zh-check、英中全章及中文 Step 1 三宽度 mobile。transcript 连续两次且与 pinned 逐字一致，**1,889 词**，SHA-256 `340415d654db9d0dd32622971a020f2b145fa475b57879d83ef31740ab12d2b7`。
- 英中桌面与中文 390 px × direct／前步入口共 **6 组、18 个状态**，每组都有 **3 个机制签名**，顺序全对；最低 **11.496 CSS px**，重叠与 SVG 出界均为 **0**。主线程读取英文三相、中文桌面末相和中文手机首／末相，修正短 viewport 采集后保留 **18 张 PNG**。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-voxt10-bd884d2/repo/.bot/out/coord-voxt10-step1/`。未跑真实 Voxt、音频识别、全站回归或主人最终验收。

## 记录纠偏：Voxt 11 原十二项 **143/144**

- 固定 `26941bb` 的 Step 5 diff 只改组件相位与生成 transcript，没有修改 caption、deep 或 Step 1 的既有 #1 扣分；逐步非视觉项仍为 `19+20+20+20+20+20=119/120`，原 #4/#5 为 **24/24**，算术合计只能是 **143/144**。上一轮正文写成 **144/144** 是协调记录错误，不对应任何内容加分。
- 当前协调基线纠正为 **R1–R5 54/60、机制 R6 12/12、原十个非视觉项 119/120、原 #4/#5 24/24、原十二项 143/144，整章 NO-GO**。Step 5 机制 GO 不变，开放 finding 数不变。d 的 `e153ede…866b58b` 记录来回仍留队列按 oldest-first 核销；后续 `3b81fdf` 已撤回 144 的未决差异并同步 143，也另入队待核。这里只纠正自己的算术，不提前把这些队列行判为已审。

## 定点复审：Omni 11 Step 1 `4820eb3`／`ef82fe9`

- [x] [k1] 最早队列行按实际拓扑 `4820eb3 → ef82fe9` 固定 `ef82fe90a90e3b349a1c35bcd5b526fa68caf3ee` 复审，只销 `ef82fe9 4820eb3` 这一行。目标累计 diff 未改第 1 本受保护英文路径，`git diff --check` 通过；`ef82fe9..origin/tutorials` 没有本章组件、MDX、双语 deep 或 transcript 的后续变化。
- **Omni-46 的原两项定点修复 GO，Step 1 与整章仍 NO-GO。** 四相依次为全部等待、Slow 只形成 `c0`、Fast 交接、Fast 形成 `c1–c9`；首步不再混入 40 帧开窗、400 codes 和 1.858 秒。Step 1 的 R2 与机制 R6 均恢复 **2/2**，R1–R5 合计 **80/80**、机制 R6 **16/16**。这关闭的是“没有选择顺序的可辨认状态＋首步概念过多”，不扩成整步 GO。
- **Step 1 原十个非视觉项为 18/20，原十二项合计 190/192。** #1 降为 1：首步只剩 `1+9=10` 的结果账，没有读者可核对的代价或问题规模，登记新 P2 **Omni-67**。#10 降为 1：phase 2 把无 code 的 Fast 交接放在 `c0` 后；pinned `sglang_model.py:482-508@3a31bd72` 实为 Slow sample→reset＋Fast call 0→`sem_id/c0`→Fast calls 1–9。该时序错误并入既有 P0 **Omni-48**，范围扩为 Steps 1／4–5，不另开重复 finding。Step 4 对 `c0=sem_id` 的定义证实这里不是 raw `output_codes[0]` 的命名歧义。
- **Omni-66 保持开放。** 本次首步删去旧的请求路线后，没有补回计划要求的 `preprocessing → tts_engine → vocoder` locator。Ch.10 Step 8→本步和本步→Step 2 的衔接、双语 deep 对当前 slide 的对象与数字对齐均通过。upstream Ch.20 首步以 800 ms chunk 和 300 ms gap 给出可感知问题，Ch.16 也有 Dual-AR 代入算例；本章总厚度仍有 **8 步／2,147 词**，不记整章变薄，但首步动机弱于原版。
- 固定快照通过 60 页 build、Step 1 readability、deep-check、zh-check、英中全章与中文 Step 1 三宽度 mobile。transcript 连续两次与 pinned 逐字一致，**2,147 词**，SHA-256 `3596af63a07cfacf15a614592df9407d54a79d257d64cdd3ec701abe285e6a6a`。直接 URL 与 Ch.10 Step 8 入口在英文 1440、中文 1440、中文 390 px 上共 **24 个状态、18/18 个机制转变、19 个唯一 PNG**，最低 **10.506 CSS px**，重叠／SVG 出界为 0；主线程读取英文四相、中文手机四相及目标双语 deep，10 个 deep 审计视图无展开、横溢、KaTeX 或 raw-math 失败。
- 本轮关闭 **P0 Omni-46**，新增 **P2 Omni-67**，Omni-48 只扩范围、Omni-66 不关闭。合并开放由 **P0 19 / P1 43 / P2 58** 变为 **P0 18 / P1 43 / P2 59**；总计 **166 项，120 有效、3 STALE、43 关闭**。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/ls-coord-omni11-ef82.JWsanI/repo/.bot/out/coord-ef82-review/`，独立冷读 `ses_de21e109effedo8kBXa2YJXzo2`。未跑真实 Fish／SGLang-Omni、模型、GPU、全站回归或主人最终验收。

## 定点复审：ML 04 `862d505` 与 ML 06 `0c80581`／`209c3fa`

- [x] [k2] 两个最早教程队列行已分别固定 `862d505` 和 `209c3fa` 复审，只删除对应两行。目标 diff 未改第 1 本受保护英文路径，两个 `git diff --check` 均通过；`209c3fa..origin/tutorials` 没有 ML 06 目标文件后续变化。ML 04 后续 `d9b4ede` 是另一项 ML-46 修复，不并入本次 verdict。
- **ML 04 的 Step 7 慢边对照与 ML-29 定点修复 GO，Step 7 和整章仍 NO-GO。** 两个同布局 Ring 只改变 `1→2` 边，慢边及受影响日程可见，ML-29 关闭。R1–R5 **70/70**、机制 R6 **12/14**、原十个非视觉项 **138/140**、原 #4/#5 **27/28**、原十二项 **165/168**；ML-46 使 Step 6 的 R6=0、原 #4=1，ML-31／32 各使 Step 1／7 的原 #7=1。60 页 build、目标 readability／deep-check／zh-check／英中三宽度 mobile 全过；两次 transcript 为 **1,242 词**、SHA-256 `5e8317a8…ffc7372c1d`，与 pinned 一致。协调矩阵 **14 个普通状态、13 个唯一 PNG、2 个 deep**，最低 **10.025 CSS px**，重叠／出界／页面横溢为 0；这些机械结果不抵消三个开放接缝。
- **ML 06 的 ML-37 定点修复 GO，Step 3 与整章仍 NO-GO。** 图和双语 deep 已把 `rollout_log_probs` 解释为模型写每个回答 token 时的分数，把 reward 留给下一步对整份回答评分，ML-37 关闭；独立冷读提出的“log probability 没有白话”不成立，因为图上紧邻这句机制解释。R1–R5 **80/80**、机制 R6 **16/16**、原十个非视觉项 **158/160**、原 #4/#5 **32/32**、原十二项 **190/192**。Step 3 的 ML-61 使原 #10=1，Step 7 的 ML-60 使原 #12=1。
- **新增 ML-61／62。** 手机既有文字 `write 8 different answers／写出 8 份不同回答` 把 8 次采样误写成保证互不相同；该句在 parent 已存在，不是 ML-37 回归。另在 360 px 英文 deep 实测 `.deep-body` `359→409 px`，表格越过面板 **25.5 px**；390 px 英文也溢出 **20 px**，360 px 中文溢出 **11 px**，430 px 双语为 0。parent 英文 360 px 已有 **49 px**，所以是本轮新发现而非新回归，也不能归入 ML-21／22 的焦点或舞台挤压项；ML-62 是呈现硬门失败，不重复扣原 #10。
- ML 06 固定快照通过 60 页 build、Step 3 readability、`deep-check 06`、`zh-check`、英中全章及中文 Step 3 三宽度 mobile；两次 transcript 为 **1,517 词**、SHA-256 `58c569ea…8c686f6`，与 pinned 一致。普通舞台作者／协调审计合计 **16 + 14 个状态**，协调 **14 个唯一 PNG**，最低 **10.195 CSS px**，正常舞台重叠／SVG 出界／页面横溢为 0；这些结果不抵消 deep 的 ML-62。主线程读取英中相位图与手机图，独立冷读给出上述两个候选，主线程逐项裁定。
- 本轮 ML 关闭 **ML-29／37**，新增 **P1 ML-62、P2 ML-61**。ML 开放保持 **34 项**，分布变为 **P0 2 / P1 16 / P2 16**，累计 **62 项，34 有效、2 STALE、26 关闭**；合并开放在质量报告入库前为 **P0 18 / P1 39 / P2 44**。证据：ML 04 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-ml04-862.ecYLPl/repo/.bot/out/coord-ml04-matrix/`；ML 06 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-ml06-209.ylPW1L/repo/.bot/out/coord-ml06-matrix/` 与 `coord-ml06-deep-probe.json`。未跑真实 NCCL／slime、GPU、全站回归或主人最终验收。

## 质量报告入库：Omni `omni-1127-0815`

- 独立只读复核对报告 **19/19 成立**，严重度 **P0 1 / P1 4 / P2 14** 合理；基线为 `c4ab9c8`，之后相关 Omni 教程只有 `937ba01` 修改既有 Omni-47 的两处 `StepControls` 接线，19 条均未 stale。现登记为 **Omni-48～66**，不关闭旧项、不重评各章分数。
- 去重边界：Omni-50／52／63 分别与 Omni-09／10 同返工，Omni-64 与 Omni-11／31 同返工，Omni-65 与 Omni-12 同返工，Omni-66 与 Omni-46 同返工，但新增的是不同内容、协议、几何或覆盖问题，不重复计算既有“缺动画”。Omni-58 是 Omni-37 修复后的传输归属歧义，旧项保持关闭；13/5 与 Learning SGLang CH-03 跨书互链但不合并；19 条均不属于 ML-21／22。
- EVAL 已采纳 **5 条原位加细、7 条新增规则**，备份为 `state/quality/EVAL.md.before-omni-1127-0815`。合并开放由 **P0 18 / P1 39 / P2 44** 变为 **P0 19 / P1 43 / P2 58**；总计 **165 项，120 有效、3 STALE、42 关闭**。独立复核只读固定源码、文本、算术和 SVG 几何，未重跑 build、浏览器、真实模型或 GPU，不替代视觉与运行验收。

## 逐相修复复审：Voxt 11 `99ed414`／`26941bb`（Step 5）

- [x] [d] 队列行按实际拓扑 `99ed4145d6b040072962e39078e4270f22cdd265 → 26941bb23032d879c155d18ec493a6b49e110e47` 固定复审并只销这一行。累计 diff 只改 Step 5 组件、生成 transcript、评分卡、progress 和作者报告；第 1 本受保护英文路径未改，`git diff --check` 通过。
- **Step 5 机制返工 GO；整章仍 NO-GO。** 四相依次形成 feed 查询、应用内 `Voxt 2.0 → 2.1` 替换、无 feed 时匹配 DMG／发布页、helper 因版本不匹配而拒绝；3/3 转变均改变机制对象。既有路由、模型文件夹不变、重启完成条件和 15 词 caption 保留，双语 deep 与舞台一致。机制 R6 从 **11/12** 升为 **12/12**；原十二项按逐步分仍为 **143/144**（当时误写 **144/144**，见顶部纠偏）；R1–R5 保持 **54/60**，不能记整章完成。
- 固定隔离快照通过 60 页 build、Step 5 readability、`deep-check 11`、目标 `zh-check`、英中 Step 5 的 360／390／430 px mobile。两次 transcript 均为 **1,510 词**、SHA-256 `22f8695915e45441d6f38bbec9ccf996a6be5dd0d05cbf922d74cc13cbea696a`，彼此及与 pinned 逐字一致。upstream 没有 Voxt 同章；字数只作厚度警戒，不据此扣分或关闭覆盖项。
- 英中桌面与 390 px 各四相最低可见字均为 **10 CSS px**，文字重叠和 SVG 出界均为 0；主线程读取英文四相、中文手机末相和双语 deep 图。deep 的字段、公式与分支条件完整，无横溢、KaTeX 或 raw-math 错误；桌面 drawer 缩舞台与手机 drawer 焦点仍归既有 ML-21／22，不另计项。
- 新增 finding **0**、关闭独立 finding **0**，合并开放保持 **P0 18 / P1 38 / P2 45**。下一最小单元是复审 Voxt 10 displayed Step 1 的 `bd884d2`，不重做已通过的 Voxt 11 六步机制。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-voxt11-26941bb.nPjXpF/.bot/out/coord-voxt11-step5/`，代表图 `en-1440-p3.png`、`zh-390-p3.png`。未跑真实 Voxt、模型下载、应用更新、全站回归或主人最终验收。

## Omni 14 Step 7 `07cb716`：Omni-37 修复与共享控制复审

- [x] [k1] 固定 `07cb716dda4416e3e3bab7c6d3a6d160bb9fc000` 完成隔离快照复审并只销这一行。 pinned `speech_streaming.py` 证实已发声后的失败输出应带 `partial_audio=True, action="discard"`；本提交把两字段按 SSE error→raw stream end 的顺序放上舞台，未改第 1 本受保护英文路径，`git diff --check` 通过。
- **Omni-37 关闭，Step 7 定点内容 GO。** 60 页 build、8 步 readability／deep-check、英中全章及中文 Step 7 三宽度 mobile、zh-check 全过；两次 transcript 均为 **2,306 词**、SHA-256 `0474b93abf85f061903eedd474b37fe0f75ec398d1386c05615c51a7e6b2e4c3`，与 pinned 逐字一致。英中 Step 7 各 4 相、3/3 转变均改变机制对象，普通舞台最低 **10.891／12.207 CSS px**，重叠／出界为 0；主线程读取英中相位图，字段与顺序一致。
- 首轮 SSR 停在 Step 1 是快照把 `node_modules` 符号链接到快照外、Vite 拒绝加载 renderer 所致；换快照内真实依赖后 counter、step 和 final phase 均正确，未记教程 finding。独立冷读子代理因 API key 未授权而未启动，未计证据。
- **新增 P0 Omni-47：Omni 13／14 的 Previous／Next 与方向键不能换步。** 两章父组件使用 `bind:step`，但 `StepControls` 只调用 `onchange`；固定树从 Omni 14 Step 6 点击 Next 或按 ArrowRight 均抛 `TypeError: $$props.onchange is not a function`，counter 保持 `06 / 08`。`07cb716..origin/tutorials` 未改 `StepControls`，不能用后续树推定已修。下一最小单元把这两个父组件改为显式 `onchange`，并做双语直接 URL、按钮和键盘跨步回归。
- 深抽屉复验补入既有 **ML-21／22**，不另计项：1440×900 打开 Step 7 deep 后舞台最小可见字为 **5.930 CSS px**；360／390／430 px 抽屉全屏且焦点仍在外部 Deep dive 按钮。双语四个宽度的 drawer 均无横溢、KaTeX 或 raw-math 错误，新字段完整。代表图：`.bot/out/coord-omni14-step7-deep/en-1440-deep.png`、`en-390-deep.png`。
- **当前固定 `07cb716` 完整 EVAL 仍 NO-GO**：R1–R5 **80/80**、机制 R6 **16/16**、原十个非视觉项 **160/160**、原 #4/#5 **32/32**、原十二项 **192/192**；Omni-37 的原 #4 扣分关闭，新 P0 Omni-47 独立阻止完成。合并开放由 **P0 17 / P1 38 / P2 46** 变为 **P0 18 / P1 38 / P2 45**；总计 **144 项，101 项有效、3 项 STALE、40 项已关闭**。证据根目录：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-omni14-07cb716.IvEd7G/`。未跑真实 SSE、模型、GPU、全站回归或主人最终验收。
- 后续 `937ba01`／`b09addf`／`df5fdfb` 与补图 `18f0b6e`／`c698401` 已分别随 wrapper 入队：两个父组件按指定改为显式 `onchange`，作者报告 28 个交互状态无页面错误。两批尚未固定复审，**只登记作者修复，Omni-47 不关闭，上述 verdict 与 P0 数不变**。

## 记录复核：Omni 11／14 `85697ec`／`d6ead76`／`3ff612a`

- [x] [k1] 最早三行已分别按固定 `85697ec620ce951ff07397fcc0f973dc3e19d6cc`、`d6ead76f26d24ece2e1d59d95a82b1a820eb0bad`、`3ff612a7197f9eb3a8c3574d28730feb88600e93` 复核并核销。三个 parent diff 均只改 `.bot/out/report.md`；Omni 11／12 的组件、MDX、双语 deep、transcript 与固定 `f68e067` 无 diff，Omni 14 对应路径与固定 `968eb98` 无 diff。三次 `git diff --check` 均通过，第 1 本受保护英文路径未改。
- 结论：**三行均为 report-only 复核 GO，新增 finding 0，不另评分。** Omni 11 继续 **79/80、机制 15/16、192/192，NO-GO**，P0 Omni-46 保持；Omni 14 继续桌面字号 GO、完整 EVAL **80/80、16/16、191/192，NO-GO**，Omni-37 保持。后续 `07cb716`、`4820eb3`／`ef82fe9` 不继承本复核。合并开放保持 **P0 17 / P1 38 / P2 46**。
- 无教程 diff，未重跑整套硬门，也未把冻结报告当成新实图证据。upstream `ca3ed92` 无新提交；既有 Omni-46、Omni-37 与 ML 12 范围差距不变。未启动服务或浏览器，未跑真实模型、GPU、全站回归或主人最终验收。

## 规划与记录复核：Voxt 性能谱系 `a35f06d`／`6491b47`／`72ade22`／`c76b855`

- [x] [d] 队列行列出的提交顺序与拓扑相反；实际顺序为 `a35f06d → 6491b47 → 72ade22 → c76b855`，中间夹着不占本行的 k2 提交。已按固定 `c76b855` 复核四个 d 提交并只销这一行。四个 parent diff 只涉及 `.bot/out/report.md`、`docs/plan-voxt.md`、`memory/progress.md` 和 Voxt 11 评分卡；四次 `git diff --check` 均通过，第 1 本受保护英文路径未改。
- 结论：**规划与记录同步 GO，不扩大为任何教程章节 GO。** 固定 `docs/plan-voxt.md` 与当前 `origin/tutorials` 相同，已排入停止到出字、分段识别、预填和复用、流式整理、启动、评测口径六个主题及对应落点。独立从 `public.md` 提取公开 PR 链接集合为 **327** 项，与覆盖图集合逐项相等，`missing=[]、extra=[]`；`#3826`／`#3891` 只在排除说明中再被提到，不是覆盖集合重复。
- 数字与边界抽查通过：`#2549` 的 Final 与 first-preview 对照、`#3285` 的 0.88× 负结果、`#4295` 的 head 争议、`#4589`／`#4593` 的样本边界、`#4612` 的 fake clock、`#4618` 的非最终 head、`#4643` 的共享资源成本、`#4722` 的 concurrent 替代口径均与 `public.md` 一致。`#3360`、`#3414`、`#4655` 的主题和 head／merge 字段也已对齐；稳定版、beta、MERGED 和真机验收没有混写。隐私禁词只出现在「不写……」的规则句中，未引入群名、聊天原文、人名或 NAACL 内容。
- 固定时点评分卡把 Voxt 11 机制分同步为当时协调 `2760565` 的 **10/12**，内容 **54/60**、原十二项 **143/144** 和整章 NO-GO 不变；当前协调基线已是固定 `3aa0d2d` 的 **11/12**，不因这次历史记录复核回退。新增 finding **0**，合并开放保持 **P0 17 / P1 38 / P2 46**。性能源 SHA-256 仍为 `f79e86576628ac5baef23e9ac85c41acea446cefdf3c963909258f8e2574ffb8`。未改教程源码，未重跑 EVAL、启动服务或浏览器，未跑真实 Voxt、模型、性能 benchmark 或主人最终验收。

## 修复复审：ML Systems 07 `c5448d8`／`3086bd0`／`f526da2`／`ef9b2bf`

- [x] [k2] 最早队列行已按固定 `ef9b2bf3dfc2ebf0ccb666dfc2786eb9495adba5` 完成累计源码、双语 deep、transcript、目标硬门、冷读和实图复审，只删除这一行。`ef9b2bf..origin/tutorials` 对目标组件、MDX、双语 deep 和 transcript 没有后续 diff；第 1 本受保护英文路径未改。
- **ML-16／23／35 关闭，完整 EVAL 仍 NO-GO。** R1–R5 **78/80**、机制 R6 **16/16**、原十个非视觉项 **158/160**、原 #4/#5 **32/32**、原十二项 **190/192**。不采用历史 80/80 或 192/192：Step 2 同屏引入多个路线概念，R2=0；Step 5 deep 与末相 bucket 状态矛盾，Step 6 手机英文失败措辞不一致，原 #10 各为 1。
- 新增 **ML-41～44（P1 2 / P2 2）**。Step 2 的 disk 顺序和三路 map 已通，但新概念同入；Step 5 deep 不能把 Bucket 1 的首相描述当成整步终态；Step 2／4／7 deep 的图外内容要显式标记；Step 6 手机英文要与桌面、中文和 deep 同义。质量报告另补 ML-50／55，不并入这四项。
- 固定快照通过 60 页 build、八步 readability、`deep-check 07`、`zh-check`、英中三宽度 mobile 和 `git diff --check`。两次 preview transcript 均为 **1,990 词**，SHA-256 `cdabb856e8dead78eef4934f0ae342c9e6a1c602278dc1f76bd42c72d484f5a0`，彼此及与 pinned 逐字一致。upstream `ca3ed92` 没有权重更新同章，没有新增厚度差距。
- 浏览器终审覆盖 **138 个状态、86/86 个 direct 转变、36 个机制上下文、12 个上一步入口状态和 2 个 deep**。普通舞台最低 **10.391 CSS px**，重叠／出界均为 **0**；**132 个唯一状态 PNG 哈希**，138 张状态图和 2 张 deep 图的 MD5 全过。原始运行汇总保留为 `report-raw.json`；其旧过滤表达式多算 12 个单相记录，按实际状态重算为 **86/86**，属于采集 harness 问题。
- 证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-ml07-ef9/repo/.bot/out/coord/`；评分卡：`memory/scores/learning-ml-systems/07-weight-updates.md`。未跑真实训练、权重传输、SGLang／CUDA、GPU、全站回归或主人最终验收。

## 质量报告核销：ML Systems `ml-sys-1127-0708`

- [x] 报告 **17 项**去重为 **16 个新开放项和 ML-19 重开**。新项分布为 **P0 2 / P1 7 / P2 7**；ML-19 另补回 P1 一项。ML-33 仍关闭：当前末相能区分 Marlin 的 scale 排列，质量报告没有推翻该修复。
- **ML-45／46 两个 P0 由固定源码和算术证实。** ML 03 Phase 3 把 `round(1022/2)=511` 画到 M=`5,514`，但 P→M 是 **978**、M→E 是 **44**；ML 04 的 Ring 相位只换轮号和轮次标签，没有逐轮形成 chunk、发送方、接收方、部分和及持有者。
- 固定 `bd884d2` 的 **22 条源码断言全部通过**，覆盖两个 P0、ML-19 回指、错误回指、虚构 token cards、虚线／斜线和条件 `raw_reward` 等直接证据。覆盖范围判断和外部 pinned-source 事实按报告登记，未伪称本轮重跑全书浏览器矩阵。独立 reviewer 因 `Invalid or unauthorized API key` 未启动，不计证据。断言日志：`quality-source-check.log`。
- 报告的 **14 条执行门**已加入 `EVAL.md`，包含 Ring-only、CP1 和独立标量验算三类防误报条件；原文件备份为 `state/quality/EVAL.md.before-ml-sys-1127-0708`。详细返工点见 ML-45～60。
- 本轮 ML 07 另有关闭和新增项。全部合并后，开放由 **P0 15 / P1 30 / P2 38** 变为 **P0 17 / P1 38 / P2 46**；总数为 **143 项，101 项有效、3 项 STALE、39 项已关闭**。

## 记录复核：Omni 11／14 `b8a6d66`／`b4839ba`

- [x] [k1] 最早两行已分别按固定 `b8a6d66b994eae45377c0b6c76e23f1950f0fd12`、`b4839ba16291b20d90d49d33fd97fe3b4356950f` 复核并核销。两个 parent diff 均只给 `.bot/out/report.md` 增加 12 行冻结报告；Omni 11／12 的组件、MDX、双语 deep、transcript 与固定 `f68e067` 无 diff，Omni 14 对应路径与固定 `968eb98` 无 diff。两次 `git diff --check` 均通过，第 1 本受保护英文路径未改。
- 结论：**两行均为 report-only 复核 GO，新增 finding 0，不另评分。** Omni 11 继续 **79/80、机制 15/16、192/192，NO-GO**，P0 Omni-46 保持；Omni 14 继续桌面字号 GO、完整 EVAL **80/80、16/16、191/192，NO-GO**，Omni-37 保持。后续 `07cb716`、`4820eb3`／`ef82fe9` 不继承本复核。合并开放保持 **P0 15 / P1 30 / P2 38**。
- 无教程 diff，未重跑整套硬门；重读固定 `f68e067` 的 `contact/omni11-step7-mobile-tall.png`，只沿用既有视觉基线。upstream `ca3ed92` 的 `transcript/20-streaming-audio.md` 为 **6 步／1935 词**，本固定树 Omni 11／14 分别为 **8 步／2229 词**和 **8 步／2302 词**，没有新增厚度差距；`src/pages/ch/15-speculative-decoding.mdx:13-19` 已讲接受规则及 EAGLE／DFlash／DSpark，ML 12 的对应范围差口不变。未启动服务或浏览器，未跑真实模型、GPU、全站回归或主人最终验收。

## 修复复审：ML Systems 09 Step 2 `a480a86`／记录 `676304d`

- [x] [k2] `a480a86 676304d` 已分开复核并核销最早队列行。`a480a86` 只给英文 Step 2 手机图例加 `letter-spacing:-0.2px`；`676304d` 只追加 ML 10 冻结报告，没有教程 diff，不改 ML 10 的 **89/90、18/18、216/216 NO-GO**。
- **ML-25 关闭，范围 GO。** 固定 `a480a866194c84f4fbeaafd8f904bf6402410880` 的 60 页 build、Step 2 readability、deep-check、zh-check、英中 360／390／430 px mobile 和 `git diff --check` 全过；transcript 连续两次一致且与 pinned 相同，**1,945 词**，SHA-256 `581558bcc38ebc08948f854ba31fa010d7f90de03edee7c229f42ce31a68c034`。
- 协调末相 DOM 确认 counter 均为 `02 / 08`；英文图例在 360／390／430 px 的左右边距分别为 **3.328／3.633／4.047 CSS px**，出界均为 **0**，最低字号 **12.912 CSS px**。主线程实读英文三宽度与中文 390 px 图，未见新增重叠或裁切。`a480a86..origin/tutorials` 对目标组件、双语 deep 和 transcript 无后续 diff。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-ml09-a480.p33urH/evidence/`。本次只关闭布局 finding，不重评整章。

更新：2026-11-27 07:50 PST。主 checkout 保持 `ef9b2bf`，保留 Omni 08 两个本地修改；固定提交用隔离快照和协调实图核验。上游 `ca3ed92`。Omni 11 最新固定 `f68e067` 的完整 EVAL 仍 **NO-GO**：R1–R5 **79/80**、机制 R6 **15/16**、原十个非视觉项 **160/160**、原 #4/#5 **32/32**、原十二项 **192/192**。Omni-22／33／45 已关闭；新增 P0 Omni-46，Step 1 没有分相上演 Slow AR→`c0`、Fast AR→`c1–c9`，且首步新概念过多。Omni 12 只通过本次交接范围，既有 Omni-16 不变。Omni 14 固定 `07cb716` 的 Omni-37 定点修复 **GO**、完整 EVAL 仍 **NO-GO**：**80/80、16/16、160/160、32/32、192/192**；新增 P0 Omni-47，Omni 13／14 的步进按钮和方向键抛 `onchange` 错误。ML 10 固定 `8e27f28` 的 Steps 4–7 返工 GO，Step 9 的 ML-19 因 `ml-sys-1127-0708` 的章末接缝证据重开；完整 EVAL 仍 **NO-GO**：**89/90、18/18、216/216**，Step 8 的 W4A16 与独立 FP32 累加仍同步引入，R2 保留 1 分；ML-33 仍关闭，不采用作者 90/90。ML 12 固定 `5c7c12b` 的 **74/80、16/16、182/192** NO-GO 不变；Voxt 11 固定 `26941bb` 的 Step 5 机制返工 **GO**，整章 **54/60、12/12、144/144** 仍 NO-GO；ML 04 `862d505` 与 ML 06 `0c80581`／`209c3fa` 均待独立复审，后者缺图像能力实读且 reviewer 未启动，不采信作者满分；ML 03–09 固定 `f358bbf` 的范围 GO 不变。ML 08 Step 2 固定 `20e87b1` 及后续 report-only 复核继续 **GO**，Step 2 **10/10、2/2、24/24**。两份原报告、CH、ML 与 Omni 新增独立项现共 **144 项**，当前 **101 项有效、3 项 STALE、40 项已关闭、0 项 UNPROVEN**，合并开放 **P0 18 / P1 38 / P2 45**；CH-14／15 是既有 ML-21／22 的别名，不另计。后续 ML 04／06／08／10／12、Omni 11／14 和 Voxt 10／11 提交不继承这些 verdict。Omni 13、Omni 15、Voxt 08、ML 01／02／13 的既有 GO 不变，主人最终产品验收另计。以下分数来自固定文件、独立冷读、完整 deep 和协调实图，不沿用作者自评或 source-derived 满分。`state/quality-pending` 已空；d 的 05:03 失败回执已核为 reviewer `OutputSchemaError`，05:29 失败回执已核为未耗 quota 的 `HarnessThrottled`，两次失败均不是教程硬门失败；教程提交、两份 Voxt 10 草稿和 reviewer 线索均已保全，对应失败行核后删除；Voxt 性能全景 `perf-full-done` 与公开材料已存在，公开增量只按公开事实排期。

## 记录复核：Omni 11／14 与 ML 10 九行 report-only

- [x] [k1] `b1dbae6`、`cbcb6d3`、`a93dc0b`、`eebdf29`、`e749987` 已逐提交复核并删除对应五个队列行。每个 parent diff 都只改 `.bot/out/report.md`；Omni 11／12 的组件、MDX、双语 deep、transcript 与固定 `f68e067`，Omni 14 的对应文件与固定 `5c5f749` 均无 diff，`git diff --check` 全部通过，第 1 本受保护英文路径未改。
- [x] [k2] `71084a7`、`97617f9`、`2b82049`、`5f9229c` 已逐提交复核并删除对应四个队列行。每个 parent diff 都只改 `.bot/out/report.md`；ML 10 组件、MDX、双语 deep、transcript 和最终审计相对固定 `8e27f28` 均无 diff，`git diff --check` 全部通过。`71084a7` 的审计 JSON SHA-256 仍为 `d0738783…11051e`，transcript 为 **2283 词**、SHA-256 `66efd730…24e`。
- 结论：**九行均为 report-only 复核 GO，新增 finding 0，不另评分。** `cbcb6d3` 的作者 **80/80、机制 16/16** 不覆盖固定 `f68e067` 的协调结论；Omni 11 继续 **79/80、机制 15/16、192/192，NO-GO**，P0 Omni-46 保持。Omni 14 继续桌面字号 GO、完整 EVAL **80/80、16/16、191/192，NO-GO**，Omni-37 保持。ML 10 继续 **89/90、机制 18/18、216/216，NO-GO**，Step 8 R2 为 1/2。合并开放保持 **P0 14 / P1 19 / P2 14**。
- 无教程 diff，未重跑整套硬门；重读固定 `f68e067` 的 `contact/omni11-step7-mobile-tall.png` 和 ML 10 固定 `ml10-audit/en-s7-p4.png`，只沿用既有视觉基线，不把报告或队列销项当成新实图证据。upstream `ca3ed92` 无新提交，也没有 ML Systems 同主题章；既有 Omni-46、Omni-37 与 ML 12 范围差距不变。未启动服务或浏览器，未跑真实模型、训练、GPU、全站回归或主人最终验收。

## 记录复核：ML 10 `56c5b4b`／`2cf81c3`

- [x] [k2] 最早队列行已按固定 `2cf81c357832772dedaaab44a9295446ffdc41bd` 复核，只删除这一行。两提交累计只改 `.bot/out/report.md`：新增 13 行冻结报告，并修正 5 处旧截图路径与本地依赖说明；`src`、`transcript`、`memory`、`docs` 相对固定 `8e27f28` 均无 diff，`git diff --check` 通过，第 1 本受保护英文路径未改。
- 结论：**report-only 复核 GO，新增 finding 0，不另评分。** 报告撤回旧 clone 的失效 PNG 路径和当前 clone 的本地 URL／启动命令，只保留可核的审计脚本与 JSON，证据边界更准；`report.json` 的 SHA-256 仍为 `d0738783d514e4403c6f848eebcf99c037dd86c7b5276af11d1c04d4da11051e`。ML 10 继续固定 `8e27f28` 的 Steps 4–7／9 返工 GO、完整 EVAL **NO-GO**：R1–R5 **89/90**、机制 R6 **18/18**、原十二项 **216/216**；Step 8 R2 保持 1/2，ML-19／33 维持关闭，合并开放保持 **P0 14 / P1 19 / P2 14**。
- 无教程 diff，未重跑整套硬门；重读固定协调图 `ml10-audit/en-s7-p4.png`，未见新增差异。upstream `ca3ed92` 无同主题章且本轮无新提交，既有范围差距不变。未启动服务或浏览器，未跑真实训练、SGLang／CUDA、GPU、全站动态回归或主人最终验收。

## d 06:02 失败轮材料保全（非评分项）

`agent-autoloop why 22539` 核实为 reviewer `OutputSchemaError`，不是教程硬门失败。`bd884d2` 已在 `origin/tutorials` 并进入 `review-pending`；组件 SHA-256 为 `0f636b30213c1bf0a891b641bdbc470d46cd69a7648b05767a3178d4a3501ead`，与保留的 Step-1-only 草稿一致，报告也已随提交保存。wrapper 已清理工作目录，下一次自动重试为 06:42；不手动重复派发，不据作者自评改 Voxt 10 分数，处理记录后只删除对应 `hmz-failed` 行。

## 修复复审：ML 10 Steps 4–9 `dbe8268`／`8e27f28`

- [x] [k2] 最早队列行已按固定 `8e27f28c664afadfb4f2485ba404b365f747ff3e` 完成主线程冷读、累计源码 diff、目标硬门、双语 deep、upstream 对照和实图复审；本证据写入后只删除 `8e27f28 dbe8268` 这一行。教程基线为 `5c7c12b`，交错的其他章不纳入本 verdict，第 1 本受保护英文原文未改。

结论：**Steps 4–7／9 返工 GO，完整 EVAL 仍 NO-GO。** R1–R5 **81→89/90**，机制 R6 **18/18**，原十二项 **213→216/216**。不采用作者 **90/90**：Step 8 仍同步引入 W4A16／BF16 计算和另一个 FP32 累加概念，R2 保持 **1/2**；分行、灰卡和 deep 解释提高了事实与边界清晰度，但没有合成一个新概念。新增 finding **0**，ML-19／33 关闭，合并开放由 **P0 14 / P1 20 / P2 15** 变为 **P0 14 / P1 19 / P2 14**。

- Step 4 的梯度大白话、Step 5 的单权重编码例、Step 6 的“32 位存储槽”、Step 7 的组合 `LOAD + REORDER` 卡与 64-scale 映射、Step 9 的 index／metadata 和自包含收尾均通过。英中导航均为 09→10→最近 ready 的 12，11 仍 SOON。ML-21／22 和其他章 finding 独立保留。
- 固定快照 60 页 build、九步 readability、deep-check、zh-check、英中三宽度 mobile 和中文逐步字号门全过。transcript 与 pinned 逐字一致，**2283 词**，SHA-256 `66efd730…24e`。审计为英中 **78 状态、60/60 转变、9/9 机制步、12 deep、78 唯一 PNG**，最低 **10.843 CSS px**，重叠和出界为 **0**；主线程已读 Steps 4–9 目标英中 phase／deep 实图。
- pinned SGLang `marlin_utils.py` 与 `s'[8i+j]=s[i+8j]` 一致。upstream `ca3ed92` 无同主题章，upstream-only 为 0，不用范围或字数抵消 Step 8 R2。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-ml10-8e.pKQqlg/repo/.bot/out/coord/final-adjudication.md`；代表图 `ml10-audit/en-s7-p4.png`。未跑真实训练、SGLang／CUDA、GPU、全站动态回归或主人最终验收。

## 记录复核：Omni 11／14 `4e02d05`

- [x] [k1] 最早队列行已按固定 `4e02d05b48ae20ca63d8799145564a7f00c71fc6` 复核，只删除这一行。parent diff 只给 `.bot/out/report.md` 增加 12 行冻结报告；Omni 11／12 的组件、双语 deep 和 transcript 与固定 `f68e067`，Omni 14 的对应对象与固定 `968eb98` 逐项同 Git object ID，冻结路径 diff 为空。`git diff --check` 通过，第 1 本受保护英文路径无 diff。
- 结论：**report-only 复核，新增 finding 0，不另评分。** Omni 11 继续固定 `f68e067` **NO-GO**：R1–R5 **79/80**、机制 R6 **15/16**、原十个非视觉项 **160/160**、原 #4/#5 **32/32**、原十二项 **192/192**，P0 Omni-46 保持开放。Omni 14 继续固定 `968eb98` 的桌面字号 GO、完整 EVAL **191/192 NO-GO**，Omni-37 保持开放。合并开放保持 **P0 14 / P1 20 / P2 15**。后续 `07cb716`、`4820eb3`／`ef82fe9` 不继承本复核，仍待各自固定复审。
- 无教程 diff，未重跑整套硬门；重读固定 `f68e067` 的 Step 7 手机长图和固定 `968eb98` 的 Step 2 Phase 3 桌面图，未见新增碰撞、裁切或出界。upstream `ca3ed92` 的 Ch.20 仍为 **6 步／1935 词**，Omni 11／14 分别为 **8 步／2229 词**和 **8 步／2302 词**；既有机制与范围差距不变。未启动服务或浏览器，未跑真实模型、GPU、全站回归或主人最终验收。

## 已复审：Voxt 公开性能证据 `17b8c38`／`b3fef8e`／`f9b3a52`／`5dce1be`

- [x] [d] 最早队列行已按固定 `5dce1be81c10006b47105ad59ee94c2638d1c67e` 完成公开来源、独立冷读、机械门和英中实图复审；本证据写入后只删除这一行。范围是五章十个双语 deep 文件和对应报告，不改舞台、组件、MDX、transcript 或评分卡。

结论：**本批公开性能事实与对应 deep 增量 GO；五章完整 EVAL 及既有 NO-GO 均不因本批证据改变。** 新增 finding **0**、关闭 finding **0**，合并开放保持 **P0 14 / P1 20 / P2 15**。Voxt 11 继续 **R1–R5 54/60、机制 R6 11/12、原十二项 143/144，NO-GO**；Voxt 03／04／06／08 的旧章评分也不因只加来源段而重评。

- 主线程逐条对照唯一性能源 `public.md`（SHA-256 `f79e86576628ac5baef23e9ac85c41acea446cefdf3c963909258f8e2574ffb8`）：#2549/#2576、#3285、#4295/#4324、#4407、#2261、#4589、#3795/#3826、#2833 的 PR 状态、setup、数字、head／merge 与证据边界一致；11 个公开 PR URL 均返回 HTTP 200。没有把 native service、CLI/server、fake LLM 或 VAD 功能回归写成完整真实 App 的统一提速。
- `f9b3a52` 的 #2549 校正成立：Final `194/279 → 111/145 ms` 与吞吐 `21.0 → 49.8 audio-s/s` 采用 A0/C/C/A0 interleaved median；first-preview p95 `1207 → 2518 ms` 是 live C round 1 对 A0 rounds 14–16 的退化。两种对照没有混成同一 A/B，也没有漏写主表测量 head 未记录和非完整 App 的边界。
- 独立 `explore` 冷读 **PASS**：十个新增段文内自洽、中英同义，#4407 的 `0.099+1.928=2.027` 与 `0.882+1.203=2.085` 方向正确，#4589 独立样本未合并，#4295/#2833 的边界未扩大；未发现必修或应修项。该 reviewer 不做 PR 原始事实审计，公开事实核对由主线程上述来源对照完成。
- 固定快照通过 `npm run build`、目标 `git diff --check`、五章 `deep-check`、五章 `zh-check`、六个目标步 `readability`，以及这六步英中 360／390／430 px `mobile`。双语六个 deep 共 **12 张**协调截图已逐张读取，`targets=12`、`failures=[]`，链接、展开状态、页面和 drawer overflow 均通过；未见新增重叠、裁切或出界。
- 五章 transcript 各连续生成两次，彼此及 pinned 均逐字一致。词数依次为 Voxt 03 **929**、04 **951**、06 **983**、08 **1429**、11 **1538**；SHA-256 依次为 `cdd0288c…0f1eb3`、`55f46896…854017ad`、`9bb90750…e21579fe`、`cfecec45…a266bb38`、`b8e0a68bf731d07bdb93bf73545ea6cf24fe72b283d94feca7046d6338463444`。新增行隐私扫描未命中群名、人名、本机路径或密钥。
- 证据根目录：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-voxt-perf.VHGjjv/repo/.bot/out/coord/`；代表图 `voxt-perf-public-deeps/speech-recognition-routes-s6-zh.png`。未跑真实 Voxt、模型、ASR／LLM benchmark、全站回归或主人最终产品验收。

### d 05:03／05:29 失败轮材料保全（非本批 verdict）

`ls-d-1127-045747` 的 `rc=1` 根因是 reviewer JSON 多了 schema 禁止的 `_schema_note`，HMZ 抛出 `OutputSchemaError`；不是教程硬门失败。作者已推的 Voxt 11 Step 5 `99ed414`／`26941bb` 和既有队列项继续冻结待审，`.bot/out/report.md` 是旧 ML 06 Step 3 报告，未拿来解释此轮。

失败工作树的 Voxt 10 Step 1 未提交草稿原样保留：`src/components/voxt/FileTranscription.svelte`，相对 HEAD **66 行新增、36 行删除**，文件 SHA-256 `0f636b30213c1bf0a891b641bdbc470d46cd69a7648b05767a3178d4a3501ead`。当前 `ls-d-1127-051322` 的另一份草稿与 `ls-d-1127-031109` 同哈希 `4526f171…a613`，不与失败草稿混为一份，也不删除任何一份。

失败 reviewer 的三条线索只登记为后续固定复审核对项，不提前变成协调 finding 或改分：Step 5 的 p3→p0 回绕是否在红框外同时重置多个面板；评分卡第 32 行是否仍停留 `2760565`／10/12 而与其他行 `3aa0d2d`／11/12 冲突；`.bot/out/voxt11-step5/` 的可重跑脚本和 `report.json` 是否未提交、缺 counter／桌面字号／回绕断言。处理完以上保全后只删除对应 `hmz-failed` 行。

`agent-autoloop why 22539` 显示同一规则在 05:29 第三次未完成，错误为 `HarnessThrottled`：服务要求减速，未耗 quota，自动重试时间为 05:49。`ls-d-1127-051322` 只有既有 Voxt 10 Step 1 未提交草稿，文件 SHA-256 仍为 `4526f171fb9d89cea07c0c385da18e0b92a36a28c6600447ffcd7502cda61c13`，HEAD `209c3fa`、behind 2；它不是 `ls-d-1127-045747` 的另一份草稿。保留目录与草稿，不把模型限流写成教程失败，也不停止后续自动重试；只删除 05:29 对应失败行。

## 全书对抗报告协调核销：`d57bf52` / `bfc6517` → `cfae02a`

口径：`有效`表示当前仍需返工；`STALE`表示后续源码已推翻原命题；`UNPROVEN`表示现有证据不足。未改文件的“有效”由 `git diff --name-status` 和报告中的当前文件证据共同支持，不代表重新采信作者评分。P0 数按 finding 计，不把一个字号 finding 展开成 50 个 P0。

独立抽查超过每书三个 P0：ML 01、08、10 的已审组件仍无 phase／timer／RAF，协调图仍是终态；ML 13 的旧一步和静态命题则由当前八步相位源码、Step 4 实图推翻。Omni 13 的旧报告命题已由 `7f0c0f6` 部分推翻：真实对象变化使 R6 升为 **10/16**，49 个桌面状态最低 **10.80625 CSS px**，但 Step 3／4 和 Step 7／8 仍未通过。Omni 11 的“大部分伪动画”和本章桌面小字命题已由固定 `e71ab01` 推翻：八步机制 R6 **16/16**，英中 80 相位最低 **10.506 CSS px**；Step 7 的灰尾标签另记 Omni-45。Omni 14 Step 2 的返工前基线为 **7.59 px**；固定 `968eb98` 已关闭本章桌面字号项，report-only `6140cb9`／`5c5f749` 均已核为同一教程树且不另改分。Omni 15 在 `e128beb` 已有 `PHASE_COUNTS=[4,5,4,6,7,10,5,5]`，Step 1 的候选排除和 Step 6 的 active／recency 更新也已逐相复验，不再能称全静态。旧报告证据目录：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-quality-796c714/.bot/out/coord-quality/`。

### Learning SGLang `ch` 39 项

基线为当前 `ef82fe9`、原版 `ca3ed92`；`ef82fe9..origin/tutorials` 没有这些第一书文件的新 diff。39 项中 **37 项新增开放，2 项并入既有 finding**：新增 **P0 1 / P1 12 / P2 24**，CH-14／15 分别作为 ML-21／22 的新证据，不重复计数。处理归 **`ch` 修旧队列**，先 CH-01，再中文专版动画和事实冲突；当前 k1／d／k2 不跨书，需要改英文教程的项等主人许可，不因报告自行修改受保护原文。

- **CH-01 由协调独立证实。** 当前 `KVCache.svelte:11` 对中文统一零时长，`:88-93,136-258` 启用中文静态专版；原版 `:134-147` 让 k/v 飞入 cache。固定快照 Step 3 的英文桌面 SVG animations 为 **11→0**，中文桌面和中文 390 px 均为 **0→0**；中文桌面／手机两个时点图逐像素相同，英文两个时点则显示 k/v 从计算区进入 cache。证据与 ML 09 同目录下的 `probe.json`、`ch03-s3-*.png`。
- **P1 抽查成立。** CH-02 的 deep 明确默认 slot 每帧只 decode 一次，舞台仍把 window fallback 的 3.5 次写成默认；CH-03 按 65,536 得到总量 **88.891456 GB**、去掉 talker 后 **80.891456 GB**，仍超 **0.891456 GB**；CH-09 的组件先 `seq=[...seq,round.pick]` 再进入 done，deep 却写 EOS 不 append；CH-21 的中文 caption 用 `stepMs(8192)` 命名最长间隔，与本步 `gap=t_step+t_mem` 不一致。CH-14／15 的共享 CSS 和 StepControls 仍对应 ML-21／22。
- 独立 reviewer 因 `Invalid or unauthorized API key` 未启动，不计证据；其余条目按报告中可重跑的固定源码、DOM 和算术证据登记为开放，未伪称本轮已逐项重跑全部浏览器矩阵。

| ID | finding | verdict | 当前返工点 |
|---|---|---|---|
| CH-01 | P0 · 03/1–10 中文全章无机制动画 | 有效·协调证实 | 撤中文零时长和静态替代，逐步恢复写入、读取和成本扩展，桌面／手机各留两个机制状态。2026-11-30 在 `ff8c0032` 重采并实读 Steps 1／10，静态专版仍在，未关闭。 |
| CH-02 | P1 · 20/5–6 默认 codec slot 与 3.5 次工作量冲突 | 有效·抽查 | 默认 slot 画 once；fallback 才画 `(25+N)÷N`，同步各层路径名。 |
| CH-03 | P1 · 19/4 65,536 新上限未回写容量账 | 有效·抽查 | 统一配置时代，重算全表；当前值下不能再说只挪 talker 就装下。 |
| CH-04 | P1 · 01 中文概率、重算、EOS 和总账动画缺失 | 有效 | 按英文顺序恢复同一对象变化；先 append EOS，再停止下一轮。 |
| CH-05 | P1 · 02 中文投影、softmax、causal 和 decode 动画缺失 | 有效 | 保留中文布局，恢复列、权重、causal 格和 K/V 的变化顺序。 |
| CH-06 | P1 · 06/1–9 中文手机 scheduler 全静态 | 有效 | 共用桌面 phase，播放 request 移动、时间块和策略比较。 |
| CH-07 | P1 · 14 中文手机五步机制被响应式终态替代 | 有效 | 播放 K/V 复用、页表查询、接口调用和 backend 排除。 |
| CH-08 | P1 · 18/3 same-GPU edge 4 错算一次跨 GPU link | 有效 | edge 4 改为 same-GPU／0 次，或换 edge 7 并保留 ZMQ 对照。 |
| CH-09 | P1 · 01/8–11 deep 与 EOS append 相反 | 有效·抽查 | 改为 `7→8（stop）`，EOS append 后不再进入下一次 forward。 |
| CH-10 | P1 · 03/10 累计复杂度漏初始 prompt | 有效 | 引入 P 或明确 `P=Θ(n)`，用 `P>0,n=1` 反例验收。 |
| CH-11 | P1 · 14/5、7、12 英中 backend 事实冲突 | 有效 | 等英文修改许可；统一 `cutedsl_mla`、page 32/64、decode-only 和两条执行路径。 |
| CH-12 | P1 · 07/6 transcript 采在竞态点且英文 deep 漏对照 | 有效 | 等 final phase 后重采，补 page table 和 vLLM／SGLang 对照。`ch-1129-2140` 另给 Ch.20 Step 4 同类证据：默认 3,400 ms 只采到 `6 received · 0 sent`，必须等到 `IN_CLEAR` 的 34/34 与 state cleared，不另建 ID。 |
| CH-13 | P1 · 09/9 构造 SSE 节奏被写成协议保证 | 有效 | 标未合并、可显示增量和跨 token 字节缓冲边界。 |
| CH-14 | P1 · 桌面 drawer 挤压 stage／缩小文字 | **并入 ML-21** | 新增 Ch.02／14／20 的 DOM 证据，不另计开放项。 |
| CH-15 | P1 · 手机 drawer 全覆盖且无焦点管理 | **并入 ML-22** | 新增 Ch.20 的 390×844 焦点证据，不另计开放项。 |
| CH-16 | P2 · 14/4 deep 换用 3 chunks／5 分数 | 有效 | 用本步 4 chunks／6 分数，或明确标为 Ch.2 图外算例。 |
| CH-17 | P2 · 15/3 缺修正分布和提交边界 | 有效 | 补正残差、分布自检、接受／拒绝例和停止／KV 表。 |
| CH-18 | P2 · 14/11–12 缺 Plan／Run 与公平比较闭环 | 有效 | 同配置列 warmup、正确性、TTFT／ITL、吞吐和 commit。 |
| CH-19 | P2 · 08/5–7 Radix 生命周期不完整 | 有效 | 核码后补命中保护、复查、后缀分配、归档和竞争回收。 |
| CH-20 | P2 · 09／10 请求链只有成功路径 | 有效 | 补交错、取消、慢客户端、迟到回复和共同清理矩阵。 |
| CH-21 | P2 · 06/4 中文最长间隔少一个 decode 步 | 有效·抽查 | 改成 prefill 暂停约 133 ms，或最长间隔约 137 ms 并补代入。 |
| CH-22 | P2 · 08/5 混合 p=1 与 p=128 配置，并把 tail pages 误称完整 admission | 有效 | 两行写完整配置，或全步只用一种 page size。`ch-1129-2140` 另证实 `2 vs 8` 只算新 prompt tail，漏回答与 running reserve；改名为 `new prompt pages written now`，另列完整 admission estimate。 |
| CH-23 | P2 · 10/9 GPU 时间条少 0.3 ms | 有效 | 统一 `gpuMs`、图例公式和 deep。 |
| CH-24 | P2 · 10/10 buffer 写入／读取未上演 | 有效 | 分 placeholder、sampler 写入、下一 kernel 读取三相。 |
| CH-25 | P2 · 13/6、10 compile job 总数混入 picked／eager | 有效 | compile、picked/benchmark、eager 分列并同步总数。 |
| CH-26 | P2 · 13/10 max-autotune 默认值互相冲突 | 有效 | 区分 PyTorch 与 SGLang 默认，统一 benchmark 列。 |
| CH-27 | P2 · 20/3 RTF 0.38 与当前 0.2743 冲突 | 有效 | 同步当前值，或标历史 commit、日期和测试配置。 |
| CH-28 | P2 · 17/9 `middle three` 与第 2、3、6 行不一致 | 有效 | 明确 rows 2、3、6 复用 SGLang。 |
| CH-29 | P2 · 17／19／21 deep 把图外推导写成图上数 | 有效 | 改标 `Derived · not drawn`，Ch.19 的 `b_kv` 留到 Step 4。 |
| CH-30 | P2 · 02／03 deep 把 raw scores 写成可见数 | 有效 | 分开可见 weights 与 Ch.2 推导，或改节名。 |
| CH-31 | P2 · 02/1 deep 漏新 attention 层和箭头 | 有效 | 更新 On the stage，并承接 Ch.1 的 `18/11`。 |
| CH-32 | P2 · 05/5 ms 轴下混放两套 token 刻度 | 有效 | 移出 ms 轴、改画真实时间，或在舞台明示刻度用途。 |
| CH-33 | P2 · 09/7 rid 没有沿 queue 路径移动 | 有效 | 同一消息 pill 逐跳移动并切换消息名／payload。 |
| CH-34 | P2 · 15/5 EAGLE 串行依赖只有 reveal | 有效 | 逐 pass 激活 guess 反馈，再由 target 一次 verify。 |
| CH-35 | P2 · 英文 01/1、03/1、09/2、10/1、20/5 静态 | 有效 | 按清单补机制；原版同样 static 不豁免硬门。 |
| CH-36 | P2 · 07/7 中文手机接纳判断静态 | 有效 | 播放估计＋预留与可用 page 的比较及 admit／wait／retract。 |
| CH-37 | P2 · 20/6→21/1 同 part 接缝断裂 | 有效 | 用 listener＋player 留下插话问题，由 Ch.21 首步回答。 |
| CH-38 | P2 · 15/3 transcript 缺终态 city／dropped | 有效 | 与 CH-12 共用确定性 final-phase 等待后重采。`ch-1129-2140` 的 Ch.20 Step 4 `6/0` 中间相作为同根因新证据，未达 34/34 与 state cleared 时采集器必须失败。 |
| CH-39 | P2 · 08／09／10 深链接不重放跨步补间 | 有效 | 直接 URL 和前步进入都播放；初始 hydration 后从明确初相开始或可重放。 |
| CH-40 | P1 · 02 中文手机专版 SVG 小字 | 有效·共享回归发现 | 固定 `2294603` 的 Ch.02 Step 2 中文手机在 drawer 打开前就仅 **4.7077／5.1452／5.7285 CSS px**（360／390／430 px），打开后逐值不变，故不是 ML-21 的桌面挤压；中文专版须保留机制同时达到 10 px 门，不改受保护英文。 |
| CH-41 | P0 · 10/3 `room ✓` 违反完整 admission 预算 | 有效·协调复验 | 13 个空格不能容纳 `2 + min(128,4096)=130` token，且两个 running request 的预留未计；改成 wait，或给三者明确的小 max_new_tokens／剩余预留并写出总不等式，同步 stage、caption、deep 与后续 decode。 |
| CH-42 | P1 · 07/1–3 中文核心对象动画被零时长化 | 有效·协调复验 | 恢复 8 个 cache 段、request 块、最大预留→结束→hole→1 GB 放不下的逐对象顺序，覆盖双语桌面、中文手机和 direct／前步入口。Step 2 caps 行仍有 500 ms delay／250 ms duration，不把整组件误写成零时长。 |
| CH-43 | P2 · 02/2 英文手机定义句仅 5.38–5.88 CSS px | 有效 | 保留 `each x is an ordered list of numbers` 定义，调整手机布局／字号，使 360／390／430 px 可见 SVG 文本 ≥10 CSS px；中文同对象归 CH-40，不重复计数。 |
| CH-44 | P2 · 14/8 整个 request 的 query 数作用域错误 | 有效 | Step 7 已定义每个 K/V head 对 4 个 query head；Step 8 改成 `32 queries total, four per K/V head` 或 `one four-query tile per K/V head`，保留 split-KV 带宽算式。 |
| CH-45 | P2 · 21/7 把 session 内串行写成服务器全局串行 | 有效 | stage、caption 与 deep 写明 `within one session`，并说明不同 session 可共享 `append_batch`；保留单 session 的 0.8／1.5 s 算例。 |
| CH-46 | P2 · 06/2 英文 deep 把 waiting 限成首次 prefill | 有效 | 同步中文定义：waiting 包括新到、续块和 retract 后重新 prefill；续块已有一部分 K/V，prompt 未完成或 retract 后可回 waiting。 |
| CH-47 | P2 · 03/9 英文 deep `Next` 跳过 Step 10 | 有效 | 先总结同章 Step 10 的首次 5 次写入与后续 1 次写入＋全 cache 读取；Chapter 4 的预告留在 Step 10，中英 `Next` 指向同一对象。 |
| CH-48 | P2 · shared/StepControls 章界手机控件占宽与换行 | 有效 | 03/10、06/9、07/7、10/11 有章链时隐藏对应 disabled 方向键；窄屏压缩 Deep dive 或章链布局。360 px 首行总宽 ≤336 px、390 px ≤366 px，并复测高度、换行和横溢。 补充（omni-1218-2136 C23）：桌面保留固定 disabled 槽，手机用等宽占位并保持焦点；验首步、第二步、倒数第二步和末步。 |

报告已撤候选不进入开放计数：Ch.09 Step 8 的 `req_pool_idx` 指 request 行而非页表；Ch.08 的 740/742 与 250/430 已有脚注和集合边界；Ch.13 Step 9 的 8.9/9.0 是融合前后两个正确值；Ch.01 的 transformer/model 只是同对象措辞；Ch.02 的 MHA/GQA 形状桥和 Ch.04 Roofline 已存在；Ch.12 Step 7 的 65 次调用不等于 65 次从 idle 醒来。Ch.14 Step 5 中文手机改判 H，Ch.19／20 从 P0 候选降为 P1，Ch.14 Step 4 降为 P2；`ready:false` 章节只进计划覆盖，不冒充 ready 章缺陷。

### ML Systems 102 项

固定 `b8b6dcc4` 新增 ML-103／104 后，按表逐行复算为 **33 项有效、2 项 STALE、69 项已关闭**；开放 **P0 0 / P1 13 / P2 20**。固定 `809df4d9` 关闭 ML-99～102 后的口径为 **31 项有效、2 项 STALE、69 项已关闭**，开放 **P0 0 / P1 11 / P2 20**。固定 `86649f6870dc` 关闭 ML-98 后的历史口径为 **35 项有效、2 项 STALE、65 项已关闭**；开放 **P0 0 / P1 14 / P2 21**。旧六步固定 **131/144 NO-GO** 不倒改，Steps 7／8 只给定点 GO；后续 ML-77 提交只算待审材料。此前 `ml-sys-1130-2327` 入库 ML-68～96 后的历史口径为 **36 项有效、2 项 STALE、58 项已关闭**，开放 **P0 0 / P1 13 / P2 23**；该节同时纠正过旧小节把表内 67 行写成 64 项及其分类分布错误。ML-68／71／77／80 由固定 `291a5f51` 主线程复核，ML-88 是当前树相对固定 `cb6f8554` 的新接缝；其余按质量报告的源码、DOM 与 pinned-source 证据入库，不把 OCR 或 DOM 写成图像目检。

此前固定 `439c88e` 的小节历史记录为 **17 项有效、2 项 STALE、45 项已关闭**，开放 **P0 0 / P1 6 / P2 11**；这些旧分类数字与当时的实际表格不一致，仅保留作历史，不参与当前复算。此前固定 `6168324` 关闭 ML-20，固定 `0e2e009` 关闭 ML-60。此前固定 `88fc4d1` 关闭 ML-61／62，固定 `0ad6a13` 的 ML 13 verdict 不变。ML 03 固定 `c4ab9c8` 关闭 ML-45，ML 04 固定 `862d505` 关闭 ML-29、`d9b4ede` 关闭 ML-46，ML 06 固定 `209c3fa` 关闭 ML-37，同时新增 ML-61／62。ML 01 的 `5f5aa56` 已由固定 `7887a2d` 独立复审，ML-02／15／24 关闭；ML 02 固定 `c7d3d86` 通过本轮协调 EVAL，ML-03／28／30／39／40 均关闭；ML 03–09 固定 `f358bbf` 关闭 ML-04～10 和 ML-14；ML 07 固定 `ef9b2bf` 关闭 ML-16／23／35，但新增 ML-41～44，整章改判 NO-GO；ML 08 Step 2 固定 `5536d1f` 关闭 ML-17，`8a082ff` 重跑目标硬门与实图仍为 GO；ML 09 Step 2 固定 `a480a86` 关闭 ML-25；ML 10／12 固定 `5c7c12b` 关闭 ML-11／12。`ml-sys-1127-0708` 的 17 条去重为 **16 条新增和 ML-19 重开**，ML-33 仍关闭。其余 ML 项不因局部修复自动核销。

| ID | finding | verdict | 当前理由或返工点 |
|---|---|---|---|
| ML-01 | P0 · 13 章只有 1 步却 ready | **STALE** | 当前已 8 步，已交 action／observation mask、VLM 双链、delta token、buffer 和章末链条；不再是旧 405 词单步章。 |
| ML-02 | P0 · 01/1–7 静态时间测量 | **关闭** | 固定 `7887a2d` 七步均有本步机制相位；SSE 时钟、排序取位和整批吞吐已逐相复审，R6 **14/14**。 |
| ML-03 | P0 · 02/1–2 静态显存生命期 | **关闭** | 固定 `3060023` 的六步已贯穿 model→KV pool→graph buffers→capture→replay→runtime activation→scoped account，R6 **12/12**。这只关闭静态机制 finding；capture 是否执行的事实错误单列为 ML-40。 |
| ML-04 | P0 · 03/1–6 静态 checkpoint／恢复 | **关闭** | 固定 `f358bbf` 六步逐相形成 checkpoint 覆盖、重放、截断和 tombstone 回退，机制 R6 **12/12**。 |
| ML-05 | P0 · 04/1–7 静态 Ring 通信 | **关闭** | 固定 `f358bbf` 七步逐步展示六轮通信、sender／receiver／chunk 和拓扑等待，机制 R6 **14/14**。 |
| ML-06 | P0 · 05/1–7 静态服务往返 | **关闭** | 固定 `f358bbf` 的启动、ready、请求进入 TP group 和逐 token 返回均按本步相位发生，机制 R6 **14/14**；ML-26／27 仍独立开放。 |
| ML-07 | P0 · 06/1–8 静态 rollout 闭环 | **关闭** | 固定 `f358bbf` 让同一 prompt group 贯穿 reward、GRPO、train 和权重版本，机制 R6 **16/16**；ML-37 仍独立开放。 |
| ML-08 | P0 · 07/1–8 静态权重更新 | **关闭** | 固定 `f358bbf` 上演 bucket 生命期、handle、版本替换和 sleep／wake，机制 R6 **16/16**；ML-16／23／35 已由 `ef9b2bf` 关闭，ML-41～44／50／55 仍独立开放。 |
| ML-09 | P0 · 08/1–6 静态 FSDP2 | **关闭** | 固定 `f358bbf` 逐步播放 shard、reduce-scatter、all-gather 和 release，机制 R6 **12/12**；ML-17 已由固定 `5536d1f` 另行关闭。 |
| ML-10 | P0 · 09/1–8 静态 FP8 | **关闭** | 固定 `f358bbf` 逐步展示 scale／round／restore 和 real／fake 分支，机制 R6 **16/16**；ML-25／38 仍独立开放。 |
| ML-11 | P0 · 10/1–9 静态 INT4 QAT | **关闭** | 固定 `5c7c12b` 九步逐相形成 INT4、scale、fake round trip、STE、真实编码、打包、Marlin、W4A16 和八卡对照，机制 R6 **18/18**；其他 ML findings 不随之关闭。 |
| ML-12 | P0 · 12/1–8 静态 RL 投机解码 | **关闭** | 固定 `5c7c12b` 八步逐相形成 hidden state、两次移位、detach、mask、吞吐与训练秒数，机制 R6 **16/16**；ML-18／34 已另案关闭；ML-20 由 `6168324` 关闭，ML-36 仍独立开放。 |
| ML-13 | P0 · 13/1 静态 trajectory | **STALE** | 当前八步均有本步机制相位，P/A/O/B 顺序形成，mask 和第二次调用上下文已演示。 |
| ML-14 | P1 · 08/4 把 AVG 写成 sum | **关闭** | `efcb858` 与 pinned slime／PyTorch 一致：FP32 默认 `ReduceOp.AVG`，额外 predivide／postdivide 均为 `None`；`R/B` 预缩放乘 AVG 的 `1/R` 得全批 `1/B`，两步算例通过。 |
| ML-15 | P1 · 01/5–7 缺同尺度 A/B | **关闭** | 两批 100 个构造请求在 P50／P99 共用 `0–2000 ms`、吞吐共用 `0–25 s`，得到 P50 `200/250`、P99 `300/400 ms` 和 `5/4 requests/s`。 |
| ML-16 | P1 · 07/2–4 三条路线展开不对称 | **关闭** | 固定 `ef9b2bf` 的 Step 2 标为 `1 of 3`，六相依次上演保存 checkpoint、读取、装入本地分片；后续 Step 3／4 为 `2 of 3`／`3 of 3`，英中桌面、手机和 deep 一致。 |
| ML-17 | P1 · 08/2 DTensor 不进舞台 | **关闭** | 固定 `5536d1f` 五相形成 logical tensor→`Shard(0)` placement→local shard→整体训练账，并接 Step 3 all-gather／Step 6 `Replicate()`；后续 `8a082ff` 独立复验仍 GO，双语 deep、固定源码与有效手机／桌面实图一致。 |
| ML-18 | P1 · 12/5 shared tables 被排除 | **关闭** | 固定 `f577514` 补齐共享 embedding／LM head 前向、target 与 shared 两类辅助 CE 零梯度；MTP 与主 RL 更新边界在图、双语 deep 和 transcript 中一致。 |
| ML-19 | P1 · 10/9→12/1 导航与 mismatch 接缝 | **关闭** | 固定 `88fc4d1` 的 Step 9 以 target 每轮更新、draft 如何跟随收束；双语 deep 的 Next、规划表和实际链接均到 ready 的 Ch.12 Step 1，英中双入口章间接缝通过。 |
| ML-20 | P1 · 12/8→13/1 mask／draft-pair 问题未闭合 | **关闭** | 固定 `6168324` 收窄 ML 12 章末问题，ML 13 以同一 `P,A,O` 例回答第二次调用上下文；两步定点 **10/10、2/2、24/24**，证据见顶部。 |
| ML-21 | P1 · 桌面 deep drawer 挤压 stage | **关闭** | 固定 `2294603`（含 `086c651`）的跨书 **20 场景**在开 drawer 前后 canvas 宽高逐值相同，桌面不再缩舞台；既有小字在开前已存在，Omni 03 归 Omni-02，Ch.02 中文手机另记 CH-40，不再误归 drawer 挤压。后续 `e197674` 已包含在固定 `e56c138` 的 ML-22 复审中，页面与 deep 横溢均为 0，本项保持关闭。 |
| ML-22 | P1 · 手机 deep drawer 全屏盖住 slide | **关闭** | 固定 `e56c138`（含 `e197674`）的跨书 **22 状态**通过 Tab 圈定、舞台与 drawer 几何、Esc、焦点返回和持久化检查；补充英文桌面与中文 390 px 两个视图通过 Shift+Tab、D、关闭按钮和重载检查，均 `failures=[]`。手机 bottom sheet 保留 slide，不再复现旧焦点逃逸。 |
| ML-23 | P1 · 07/2 手机替代路线画成管道 | **关闭** | 固定 `ef9b2bf` 在 Step 2／8 设置 `mobileArrows:false`；英中 360／390／430 px 的替代路线均无卡片间箭头，Step 3 的真实顺序仍保留两个箭头。 |
| ML-24 | P1 · 01 手机 SVG overflow | **关闭** | 固定快照英中三宽度、42 个手机末相和协调审计均无 SVG 出界、重叠或小字。 |
| ML-25 | P1 · 09/2 手机图例 overflow | **关闭** | 固定 `a480a86` 的英文 preview 在 360／390／430 px 出界均为 0，图例边距 ≥3.328 CSS px、字号 ≥12.912 CSS px；协调实读与目标硬门通过。 |
| ML-26 | P1 · 05/6 TP group 黑盒 | **关闭** | 固定 `2294603` 的 Step 6 已展示 node leader、8 个 worker、本地 ZMQ 输入／输出与跨 rank 交接，并把回传文字改成 `rank 0 sends new token IDs`；deep 与 pinned 输出循环一致。 |
| ML-27 | P2 · 05/5–7 非流式与流式例混接 | **关闭** | 固定 `2294603` 的 Steps 5–7 明确切换到同一个 `stream:true` 构造例，请求、rank 0 回传、SSE `delta.content`／`[DONE]` 和 TTFT／ITL／E2E 均走流式路径；公开非流式 JSON 只作对照。 |
| ML-28 | P2 · 02 “完整显存账”过宽 | **关闭** | 固定 `3060023` 收窄为启动与运行时显存账；`G/A/D` 都写 `?`，最终边界为 `G+A+D≤R=11.7 GB`，并明确不覆盖 KV 字节推导、paging、多模态预留和 allocator 全量分配。 |
| ML-29 | P2 · 04/7 拓扑边不可见 | **关闭** | 固定 `862d505` 在两个同布局 Ring 中只改 `1→2` 边，橙色 changed edge 与同一慢边日程可见；ML-46 的数据日程仍独立开放。 |
| ML-30 | P2 · 02→03 Next 偏离 hybrid state | **关闭** | 固定 `5386224` 的 Step 6 已保留 hybrid 共同前缀，并直接问 `num_batch` 1024／64 对等待和重算 token 的影响；这与 Ch. 03 Step 1 的 **3.95／0.91 s**、**1,019–1,029／63–69** 个重算 token 对齐。 |
| ML-31 | P2 · 03→04 承接对象消失 | **关闭** | 固定 `218be285` 的 Step 6 Next 明确接到 ML 04 Step 1 的构造张量例：4→8 GPU 时计算省 4 ms、通信多 5 ms、总时间多 1 ms；不再承诺携带 Mamba state、tombstone 或 partial tensor。目标审计 **8 个 deep 状态、`failures=[]`**。 |
| ML-32 | P2 · 04→05 请求到 Ring 的接缝 | 有效 | 未改；ML 05 开头标服务角色并展开 TP，或改章末问题。 |
| ML-33 | P2 · 10/7 deep 拆错卡名 | **关闭** | 固定 `8e27f28` 的舞台与双语 deep 均为组合 `LOAD + REORDER` 卡，不再虚构独立 Marlin 卡或不可见 flag 相位。 |
| ML-34 | P2 · 12/5 deep 声称蓝线但图没有 | **关闭** | 固定 `f577514` 的双语 deep 改为实际存在的蓝色 CE／draft 卡片、橙色虚线 target／shared 卡片和 CE 文字路线；独立冷读与 transcript 对齐。 |
| ML-35 | P2 · 07/1 单 tensor 标题泛化 | **关闭** | 固定 `ef9b2bf` 的桌面和手机标题、右侧数字区、双语 deep 与 MDX 都限定一个 `q_proj` 示例；完整 1B 的 7.047 s 与该张量的 0.001／0.033 s 分开。 |
| ML-36 | P2 · 12/7 deep 混入 long-tail 数据 | 有效 | 未改；删除扩展或在舞台补同尺度第二组柱和定义。 |
| ML-37 | P2 · 06/3 log probs／reward 不分 | **关闭** | 固定 `209c3fa` 展开一条 rollout record：逐 token 的 `rollout_log_probs` 是模型写该 token 时的分数，reward 是下一步给整份回答的分；双语图、caption 和 deep 一致。ML-61／62 另计。 |
| ML-38 | P2 · 09/6 第三组吞吐与配置边界 | **关闭** | 固定 `2294603` 的 Step 6 台上已列 Qwen2.5-1.5B、8k、TP 1、CP 1、micro-batch 2、UE8M0 与 GPU 未注明；`9d0fbd5` 已把图外 `340→376` 吞吐行从本步 deep 删除，当前双语 deep 无该行。 |
| ML-39 | P1 · 02/1、6 手机 loops 与标题交叠 | **关闭** | 固定 `c7d3d86` 的 `1334bf5 5b278f7 a4d2fa4` 已缩短匹配英中标题；Step 1／6 在 360／390／430 px 的交叠、出界和小字均为 **0**，双语实图未见回退。 |
| ML-40 | P1 · 02/3 capture 误写为执行一次 | **关闭** | 固定 `5386224` 的 Step 3 及双语 deep 已改为 capture 只记录、不执行，`G.output` 由 replay 填写；与 upstream Ch.11 Step 6 的 “nothing executes” 一致。 |
| ML-41 | P1 · 07/2 同步引入多个路线概念 | **关闭** | 固定 `4c4a536` 只新命名并解释 checkpoint；另外两路只用权重数值／位置地图标签，Steps 3／4 再展开机制，R2=2/2。 |
| ML-42 | P1 · 07/5 deep 与末相 bucket 状态矛盾 | **关闭** | 固定 `4c4a536` 的双语 deep 分清初相、Bucket 1 清空和末相 Bucket 2 上卡，与舞台逐相状态一致。 |
| ML-43 | P2 · 07/2、4、7 deep 混入未标图外内容 | **关闭** | 固定 `4c4a536` 把 API、TP 2 形状和计时设置分别移入显式 `not drawn`／「图外」段，图上段只解释可见对象。 |
| ML-44 | P2 · 07/6 手机英文失败措辞不一致 | **关闭** | 固定 `4c4a536` 的手机英文、桌面、中文、deep 与 MDX 均要求弃用部分更新的模型。 |
| ML-45 | P0 · 03/4 中间相把 511 画在应为 978 的 M 点 | **关闭** | 固定 `c4ab9c8` 先到 M，显示 P→M **978**，再走 M→E **44**，末相 `978+44=1,022`；桌面、手机、双语 deep 和日志约数一致。 |
| ML-46 | P0 · 04/6→7 Ring 只有轮号，没有数据日程 | **关闭** | 固定 `d9b4ede` 的八相逐轮形成 chunk、sender、receiver、部分和与 holder；Step 7 复用 RS2 的 `A · 1→2 · 3+3=6`，六轮及 `1.5S` 独立验算一致。 |
| ML-47 | P1 · 12/3→4 MTP 前向生产者缺席 | **关闭** | 固定 `218be285` 的 Step 3 由 MTP layer 产生 `draft_hidden_state`，Step 4 由共享 LM head 读取并产生 draft scores，Step 5 复用同一前向链及 detach 边界。作者审计 **90 舞台状态、72/72 changed、24 deep、`failures=[]`**；ML-36 独立保留。 |
| ML-48 | P1 · 06/7、08 统一训练与 packing 路径黑盒 | **关闭** | 固定 `439c88e`（含 `969842d`）的 Step 4 收窄为单包 actor loss，Step 5 按 Pack 1→Pack 2→一次更新→offload 上演两包累加；两步均 **10/10、2/2、12/12、24/24**。Step 3 packing 与 `de184d2` 的 Ch.6 Step 7 定点 GO 保留，共享 ML-21／22 不关闭。 |
| ML-49 | P1 · 03/4–6 缺固定位置与内容分叉 checkpoint 对照 | **关闭** | 固定 `a65e553e` 的 Steps 4–6 已对照按上一 prompt 末尾固定距离放置的 checkpoint 与按内容分叉的候选点，并明确候选位置不保证 state 已保存；45 状态、`failures=[]`，最低 11.76 CSS px。只记定点 GO，完整 EVAL 与 ML-31／59 独立保留。 |
| ML-50 | P1 · 07/7 调试链停在 warm-up 前 | **关闭** | 固定 `88fc4d1` 逐相形成首次通信、建组后 warm-up 与后续完整更新，补 1B／8B 约 `0.5／0.6 s`；保留 debug-note、非普遍加速和 CI 设备边界，双语 deep 一致。 |
| ML-51 | P1 · 09/6 显存副本和量化成本未进入舞台 | **关闭** | 固定 `88fc4d1` 的 Step 6 已上演额外转置 FP8 输出、反向所需高精度 activation 副本和转换工作；公开收益与成本同屏，未把小批量 CPU-bound 当作该行的确定归因。 |
| ML-52 | P1 · 13/5 一次 concat 缺重复复制与峰值对照 | **关闭** | 固定 `0ad6a13` 以相同行宽并列每轮 concat 与先 buffer 再 concat，逐相形成输入、输出和六行同时存活；峰值是否下降明确标为未测量。 |
| ML-53 | P1 · 13/8 最后 ready 章留下无承接问题 | **关闭** | 固定 `0ad6a13` 以 padding 后的 batch 收尾，明确本章不测量生成、工具和训练等待，不再留下无 ready 下一章承接的问题；中文 caption 和 raw-mask 前提另记 ML-63／64。 |
| ML-54 | P2 · 01/2 不同 ITL 画成等长箭头 | 有效 | 桌面三段都由 `x+110→x+170` 得 60 px，手机都由 `y+48→y+82` 得 34 px，却标 25／20／30 ms。按共同时间刻度推导，或明确长度不表示时长。 |
| ML-55 | P2 · 07/5 桶内转换链压成泛称 | **关闭** | 固定 `6b63241` 的 Step 5 同桶逐相形成 `PP/EP broadcast→TP gather→unpad→HF layout→handles→ray.get→clear`；80 状态、72/72 个机制转变、64 次桶状态变化，双语 deep 同序。 |
| ML-56 | P2 · 13/7 historical rationale 只有出处声明 | **关闭** | 固定 `94c0d76b` 的 Step 7 已把长工具等待为何需要独立异步 model-call 边界的历史动机上图，未混同当前 AgentLoop 与历史 HTTP transport。独立舞台 **30 状态、24/24 机制转变、18 截图、`failures=[]`**，drawer **8 状态、0 failures**，Step 7 定点 **24/24 GO**；旧全章 **191/192 NO-GO** 与 ML-64 开放状态不倒改。 |
| ML-57 | P2 · 02/3 回指到错误 CUDA Graph 步号 | 有效 | 双语 deep 把 batch-shape capture 指到 Ch.11 Steps 2–4，实际那些步讲 eager launch 成本；改指 Steps 9–12，capture／replay 另列 6–7，并同步计划。 |
| ML-58 | P2 · 02/3 deep 虚构 token cards | 有效 | 当前 slide 只有 `G.input`／`G.output` buffer 卡，双语代入段却写 token cards／token 卡片。改为输入输出缓冲卡片。 |
| ML-59 | P2 · 03/3 deep 把虚线框写成斜线 | **关闭** | 固定 `218be285` 的双语 deep 与 MDX 出处均明确旧 user 为普通填充＋`stroke-dasharray="5 3"` 虚线描边，不再称斜线填充；Step 2 released-tail 的真实斜线不变。目标审计 **8 个 deep 状态、`failures=[]`**。 |
| ML-60 | P2 · 06/7 deep 把条件 raw_reward 写成图上必有 | **关闭** | 固定 `0e2e009` 的图上段只列 `tokens · lengths · rewards`，`raw_reward` 归入图外字段；首份样本 metadata 条件与替换边界一致，Step 7 原 #12 恢复 **2/2**。 |
| ML-61 | P2 · 06/3 手机把 8 次采样写成 8 份不同回答 | **关闭** | 固定 `88fc4d1` 双语手机均为 `write 8 answers／写出 8 份回答`，与桌面一致，不再暗示八次采样必然唯一；原 #10 恢复满分。 |
| ML-62 | P1 · 06/3 手机 deep 表格横向溢出 | **关闭** | 固定 `88fc4d1` 的 360／390／430 px 英中 deep 均展开成功，client／scroll 宽度相等，表格和页面横溢为 0；代表 `en-360.png` 已实读。 |
| ML-63 | P1 · 13/8 中文 caption 把 token 长度译成响应个数 | **关闭** | 固定 `218be285` 的中文 caption 与 transcript 改为「7 和 12 个 token 的响应」，保留两种 mask 为 0。审计 **24 舞台状态、18/18 changed、4 deep、`failures=[]`**；drawer-open 最低 5.7465 CSS px 是既有共享 ML-21 边界，不新增内容缺陷。ML-64 独立保留。 |
| ML-64 | P2 · 13/8 deep 未声明 raw mask 的 pad ID 前提 | 有效 | pinned `agent_loop.py:354-365` 先用 `tokenizer.pad` 填充 response mask，再乘 attention mask；只有 pad ID 为 0 时相乘前 raw mask 的 padding 才必为 0。补构造前提或避免把中间值写成通用事实，最终 mask 不变。 |
| ML-65 | P1 · 11/1 英文首句超过 readability 句长门 | **关闭** | 固定 `2294603` 的六步 readability 全部通过，Step 1 不再触发 18 词 R4 失败；同一权重、同一 token、两个 log prob 与 `exp(x)=e^x` 均在台上。 |
| ML-66 | P1 · 11/5 舞台文字裁切与重叠 | **关闭** | 固定 `2294603` 的 Step 5 英中桌面／手机逐相 DOM 无文字重叠、SVG 出界或页面横溢，pinned transcript 不再报 clipped／overlapping；代表实图已读。Step 6 新发现的跨卡文字另记 ML-67。 |
| ML-67 | P1 · 11/6 选择指南文字跨出卡片 | **关闭** | 固定 `218be285` 的 Step 6 选择指南与 helper 问题已分行，r2 审计 **39 入口／126 相位、`failures=[]`**，负控仍能检出原两处跨卡。原 #4 恢复 **2/2**，本步 **24/24**。r2 目录只有 report.json；主线程另在固定快照采集并实读 Step 6 英文图，不伪称 r2 PNG。 |
| ML-68 | P1 · 18/5 deep 预告不存在的最后一步 | 有效·固定 `291a5f51` 复核 | 组件只有五步，deep 却写 `The final step puts the three tools…`；主线程实读英桌面与中文手机图，phantom `Next` 属实。增加真正的三工具总结步，或删除预告并在 Step 5 闭环；Step 5 原 #7 保 **1/2**。 |
| ML-69 | P1 · 06/1 第四张 TRAIN→v1 末相不可达 | 有效·质量复核 | 固定 `49bb89a5` 的末相为 3，`i=3` 却要求 `phase > i`，真实 DOM 没有 TRAIN。改为 `phase >= i` 并加末相四卡可见断言；此局部 reveal 缺陷不推翻 ML-07 的其余闭环记录。 |
| ML-70 | P1 · 15/2 memory_summary 被画成覆盖 rank 上每个进程 | 有效·质量复核 | `memory_summary` 是当前进程 caching allocator 视图，整卡进程枚举应使用 `list_gpu_processes` 或 NVML；同步修正四进程大圈与 `S_summary` 公式，保留 snapshot 的 per-process 边界。 |
| ML-71 | P1 · 18/5 重启后缺少同一请求的生成状态桥 | 有效·固定 `291a5f51` 复核 | 舞台从 stop/restart 直接到 same request continue，deep 又排除 checkpoint；来源未证明权重 ckpt 含请求状态。补 save/restore，或画客户端重交 prompt＋已生成 token 并重算；否则只能说新图能重新接收请求。Step 5 原 #10 保 **1/2**。 |
| ML-72 | P1 · 07/6 同相出现 UPDATING v0+v1 与 ROLLOUT 1 use v1 | 有效·质量复核 | phase 2 同时给出更新中和使用新版本，AFTER v1 却到 phase 3 才出现。四张操作卡按 `[0,1,2,3]` reveal，并增加完整新版本出现前不得使用 v1 的 happens-before 断言。 |
| ML-73 | P1 · 15/1 B200 曲线被续写成未见证的 process killed | 有效·质量复核 | 来源的 B200 实验只有 allocated 回落、reserved 增长；OOM 来自另一 multi-turn 业务，且无 process killed 记录。终点改为 reserved 持续增长，另开有标签案例解释碎片可导致 OOM。 |
| ML-74 | P1 · 15/6 周期回收与 rollout 结束回收被合并 | 有效·质量复核 | 同一 `when rollout ends` 卡混入 `every 10 s or 10 requests`，执行者与触发条件失真。拆成 scheduler 周期回收、rollout 结束回收、sleep/wake 错时机三个对象。 |
| ML-75 | P1 · 16/3–4 文件地图冒充同一 request 必经路径 | **关闭** | 固定 `46b0deef` 的 Step 3 分开独立 batch 工具与 PPO 入口、glue、engine wrapper，Step 4 使用另一份 weight-update 日志计时 `q_proj`。Steps 3–4 各 **24/24**，协调 **24 舞台状态、12 截图、`failures=[]`**，最低 **11.760417 CSS px**；在 `f594ea73` 上回归仍全过。 |
| ML-76 | P1 · 16/8–9 deep 仍称全书最后一章 | **关闭** | 固定 `f594ea73` 已删除双语过期终章表述，Step 9 Next 接 ML 17 Step 1 的固定 DP 长尾。Steps 8–9 各 **24/24**，协调 **24 舞台状态＋12 deep、12 截图、`failures=[]`**，最低 **11.760417 CSS px**，page／deep overflow 均为 0。 |
| ML-77 | P1 · 18/1、3 构造调度与 finish 定义只在 deep | 有效·固定 `291a5f51` 复核 | `finish=max(32,8)` 与 `32→20` 依赖每 worker 顺序执行、只按 decode units 计完成点；读者必须开 deep 才能发现。两步舞台都标明该构造假设、非墙钟时间与 prefill 另尺；Steps 1／3 原 #2 各保 **1/2**。 |
| ML-78 | P1 · 07/2–3 三条权重路线缺部署方式约束 | 有效·质量复核 | disk 可用于 co-locate／disaggregated，distributed 只能用于 disaggregated，tensor 路线有 co-locate SPMD 侵入性。路线图与 Step 3 增加 `deployment` 行，不再画成无条件 alternatives。 |
| ML-79 | P1 · 11/5 bypass 分配到 deep 却仍只有名字 | 有效·质量复核 | 补 old-policy 来自 rollout logp、省去 training re-forward 及其与 `--use-rollout-logprobs` 的关系，并在 Step 6 回指；否则 Step 5→6 的修正路径缺一层因果。 |
| ML-80 | P1 · 18/4 切换成本只在 deep 提名 | 有效·固定 `291a5f51` 复核 | 专讲 tradeoffs 的舞台只画 gradient accumulation 收益和等待，来源明确给出的 rollout↔training 切换开销未上图。加「可能增加开销，未计时」成本卡，保留 `all 1,024 before loss 1`；Step 4 原 #4 保 **1/2**。 |
| ML-81 | P2 · 08/2→3 分片状态直接跳到训练 records | 有效·质量复核 | deep Next 虽提 packed records，两个 caption 没说明训练数据为何进入。Step 3 开头补「计算临时 full layer 前，先打包输入记录」，保留 Step 4 full-layer gather。 |
| ML-82 | P2 · 16/4→5 不同验证对象被 After the fix 串成同一实验 | 有效·质量复核 | weight-update 的 0.001／0.033 s 与 sleep 修复后，直接切到 100,000-prompt backend 对拍。Step 5 明写这是另一个 SGLang backend 接入实验，与前述修复分开。 |
| ML-83 | P2 · 16/9 桌面 loops 标签低于 10 px | 有效·质量复核 | 1440×900 下 `loops · red = current` 实测 **9.6078 CSS px**。提高 LoopProgress 标签或调整本步 SVG 缩放至 ≥10 px；不把一个装饰标签扩成整章内容字号不足。 |
| ML-84 | P2 · 16/5 单变量 backend 对拍未点名实验组 | 有效·质量复核 | Hyperbolic 符合 same environment／batch 32，NV01 的 batch 与环境不同。点名 Hyperbolic 并引用同配置行；若指 NV01，展示差异并改成建议协议，不归因于 backend。 |
| ML-85 | P2 · 05/9 累计 ITL 增长但第二支箭头定长 | 有效·质量复核 | 累计值 25、45、75 ms 逐相变，桌面箭头固定 `450→490`、手机固定 `259→303`。按 `tokenTimes[arrivalIndex]` 共用时间尺，或两视口都标 `length not to scale`；与 ML-54 的 ML 01/2 对象不同。 |
| ML-86 | P2 · 09/7 rounding loss dominates 的证据只在 deep | 有效·质量复核 | 舞台只有结论，real／fake 相对差与 GEMM 数据在 deep 且被误称图上数字。补 real／fake 系列、Diff 定义与单位未知边界，或删除 dominance；GEMM 移至 Derived，不能替代 real／fake 证据。 |
| ML-87 | P2 · 11/5 算法覆盖表漏 Decoupled PPO | 有效·质量复核 | 在覆盖表和 Step 5 deep 增加 `Decoupled PPO · omitted/not expanded`，一句说明 proximal／behavior 分离的三角色及与 bypass 的差别；无需为凑范围新增整步。 |
| ML-88 | P2 · 17/6 deep 仍写没有 queued next chapter | 有效·当前树复核 | ML 18 已 ready，保留 strict on-policy 收尾，把 End 改接 ML 18 Step 1 的 prefix routing 构造例。固定 `cb6f8554` 的 **144/144 GO** 保留；当前 Step 6 原 #7 为 **1/2**、当前章 **143/144 NO-GO**。 |
| ML-89 | P2 · 01/1 计划主线来源与实际章节来源不一致 | 有效·质量复核 | 计划指定 `batch.md` 与 `cpu-first-class-citizen-zh.md`，本章却用 zero-to-sglang／IE。保留当前构造批次就更新计划并移动两篇来源；坚持原计划则补重复实验、波动与 CPU 争用证据。 |
| ML-90 | P2 · 03/4、6 whole-state 快照缺容量动机 | 有效·质量复核 | saved state 与 `mamba_value=None` 没有额外显存和容量账。Step 4 补每份都是额外完整副本、容量有限，Step 6 把 tombstone 接到有限快照预算；不得编造 MiB 数。 |
| ML-91 | P2 · 05/5、7 deep 把图外命令列为图上数字 | **关闭** | 固定 `27cbc189` 的完整命令已归入 `Run it · not drawn`／「运行方法 · 图外说明」，TP flag／rank 与请求字段仍在图上；四项归类检查、**42 舞台＋16 drawer 状态**及目标 hard gates 全过。 |
| ML-92 | P2 · 09/2 block scale 字节账被误标为图上内容 | **关闭** | 固定 `27cbc189` 的字节账已归入 `Derived · not drawn`／「图外推导」，三值缩放例保留；三项归类检查、**30 舞台＋8 drawer 状态**及目标 hard gates 全过。 |
| ML-93 | P2 · 10/6、8 deep 的 worked numbers 未画却被列为图上 | 有效·质量复核 | 编码数组、`0xFEC98710` 与 `u=12,s=0.10` 不在对应 slide。移到「图外推导」或把输入加入舞台；已标 not drawn 的 FP32 accumulation 保持原样。 |
| ML-94 | P2 · 12/6 mask 例未声明 CP1／unpacked | 有效·质量复核 | 标成 `constructed CP1, unpacked`，deep 与 MDX 明列 `Not expanded: CP>1 cross-rank roll, boundary ranks, sequence packing`；无需补整套 CP 动画。 |
| ML-95 | P2 · 14/5 cap 600 柱长硬编码且无推导 | **关闭** | 固定 `5e412bf2` 已删除无来源时间比例，橙色标签同宽只表示报告里的快慢方向；其余曲线读数归入双语图外说明。最终 **33 舞台＋16 drawer 状态、`failures=[]`**，独立冷读与代表实图通过。 |
| ML-96 | P2 · 14/5–6 主来源 turn 分布未覆盖也未声明省略 | **关闭** | 固定 `5e412bf2` 的 Step 6 双语 deep 同时写明 `turn distribution · omitted` 和主来源「绝大多数请求只有 1–2 轮」，不重画占比图；最终矩阵、独立冷读与代表实图通过。 |
| ML-97 | P2 · 19/6 台上 511 个边界缺减法来源 | 有效·定点复审；ml-sys-1216-0514 候选 34 | 固定 `74d14c62` 只写 `T/C=512 chunks` 和 `511 boundary carries`，`512−1=511` 仅在 deep；把减法及 `boundary carries` 标签放到台上同一张卡，Step 6 原 #3 保 **1/2**、固定章 **143/144 NO-GO**。后续 `3a11c3d3／dbaf77eb／492aecd0` 不继承本 verdict，也不倒改固定快照分数。 Step 1 已有 256 sequences，Step 6 的 511 carries 却未标 per-sequence 作用域（`ChunkScanGae.svelte:112-115,281-287`；`src/deep/ml-sys-19-chunk-scan-gae.en.md:220-223`）；标签改为 `per sequence: 512 chunks · 511 carries`，若展示全批则另列 `256×512=131,072 chunks` 与 `256×511=130,816 carries`，不要把 cell model 也乘 batch。报告原写 `131,584` chunks 属算术错误，本轮不采用。 |
| ML-98 | P1 · 20/6 承诺的 carry／默认 `C=128` 收尾不存在 | **关闭** | 固定 `86649f6870dc` 新增 Steps 7／8：三次 carry 把 9 个优势分接回 Step 3，直接 `C=3` 与默认 `C=128` 在同例对照填充、row-chunk 和 carry 数。两步各 **24/24**，独立 **48／43 状态、`failures=[]`**；旧六步 **131/144** 不倒改，ML-99／100／102 独立保留。 |
| ML-99 | P1 · 20/6 英文手机终态长句超出 SVG | **关闭** | 固定 `809df4d9` 的手机已拆成 `effectiveLengths = [3, 1]` 与「第二个 chunk 只写第一个值」两行；英中 360／390／430 px 首末相共 **12 状态、`failures=[]`**，目标文本与 final phase 均有断言。代表图 `state/coord-1201-1430-809/.coord/ml99-final/s6-en-390-final.png`；旧固定章分不倒改。 |
| ML-100 | P1 · 20/2 wrapper 无锚定且手机调用箭头重叠 | **关闭** | 固定 `809df4d9` 的双语 caption 就地锚定 `get_advantages_and_returns_batch`，手机 rewards／values 路径分居 `full_values` 两侧并分别进入调用框；独立手机矩阵 **36 状态、0 failures**。旧 Step 2 固定 **11/12、22/24** 与六步 **131/144** 不倒改。 |
| ML-101 | P2 · 19/6 deep 与实际 Next 的新章接缝不一致 | **关闭** | 固定 `809df4d9` 的双语 Next 使用 sidebar 实际名称 **RL batch shapes／RL 批次形状**，明确另起长度 2／3／4 的构造例；Next／deep 矩阵 **8 状态、0 failures**。当前接缝复评 **143/144 NO-GO**，ML-97 独立保留；旧 143/144 与 `d6fcdbe59840` 的 142/144 均不倒改。 |
| ML-102 | P1 · 20/1–6 中文 390 px deep drawer 全部横溢 | **关闭** | 固定 `809df4d9` 复跑六步英中 360／390／430 px，共 **36 drawer 状态、0 failures、worst=0**，`.deep-body` 与 document 均无横溢，drawer 展开成立。本项只核销原 46 px 外层横溢，不声称所有 KaTeX 内部公式都完整容纳；旧固定章分不倒改。 |
| ML-103 | P1 · 21/1–5 桌面可见 SVG 文字低于 10 CSS px | 有效·固定 `a5b6c66d` 复测 | Step 5 脚注在 1440×900、1280×800、1440×720、1024×768 分别为 **15.255882352941175／11.754705882352942／10.173529411764706／10.851176470588236 CSS px**，定点矩阵均 `failures=[]`；但全体可见文字仍有 **96 个桌面字号失败**，Steps 1–5 在 1440×900 最低 **6.992279411764706 CSS px**，其余尺寸的 Step 5 最低 **5.387573529411765／4.662867647058824／4.973455882352941**。脚注通过不能抵消其他 SVG 小字；后续 `7f054aab` 只算未审修复，Step 6 GO 不倒改。 |
| ML-104 | P1 · 21/5 台上与 deep 都指向不存在的下一步 | **关闭** | 固定 `94c0d76b` 的 Step 6 已承接 Step 5 的 Next，上演 worker 右补齐、response attention 和最终 mask；构造 `9+3=12` 个位置，含 **7 个 mask-1、5 个 mask-0**，`p × 0` 不依赖非零 pad ID。独立舞台 **24 状态、18/18 机制转变、16 截图、`failures=[]`**，drawer **8 状态、0 failures**，Step 6 定点 **24/24 GO**。ML-103 独立保留。 |
| ML-105 | P1 · 29/3、5 EP 多对多交换未点名 All-to-All | 有效·固定 `b8283754` NO-GO | zero-to-sglang `bcf0cd82` Part III 第 4 章 §4.2 第 122 行明确 dispatch／combine 形成多对多交换，典型 EP 使用 All-to-All 类通信。当前只画逐条箭头，caption、舞台和 deep 均未建立这个名称与两次通信的对应；补入 Steps 3／5，不虚构性能数字。 |
| ML-106 | P1 · 29/4、6 均衡构造例漏掉热门专家等待 | 有效·固定 `b8283754` NO-GO | 同一来源 §4.3 第 124–130 行要求讲通信成本、负载不均和先算完的卡等待热门专家。当前始终每专家两行，只在 Step 6 脚注说别批可能不均；增加热点专家反例，画出其他卡完成后的等待，并说明需看 dispatch／combine 时间与各专家实际 token 数。 |
| ML-107 | P2 · 30/7、8 英文桌面可见 SVG 小字 | 有效·固定 `b8283754` NO-GO | 1440×900 实测 Steps 7／8 最低 **8.390078125／9.588660714285714 CSS px**，同源 drawer-open 状态也失败；提高至 ≥10 CSS px 并复测双语桌面与 drawer，手机通过不能抵消。其余 `loops` 边界与 timeout 未计入本项。 |
| ML-108 | P1 · 21/1 抽象 span 与 owner 拆分先于真实请求 | 有效·源码复核；报告 P0 降 P1 | 固定 `798bbf34` 的 transcript `21-agent-loop.md:8-45` 直接给 `2 model calls + 1 tool call = 3 spans`，未定义 span，也未说 owner 拆分解决什么问题。先用同一真实请求和 A→T→B 记录建立主线，再讲 ToolAgentLoop／SGLangRollout 职责。 |
| ML-109 | P1 · 21/2 sticky assignment 只演算法、不演复用目的 | 有效·源码复核；报告 P0 降 P1；ml-sys-1216-0514 候选 16 | 同基线 `AgentLoop.svelte:220-264` 只写 `new ID → least assignment count`，脚注又否定 active load；补新 ID 建映射与既有 ID 复用同一 server 的对照，明确计数是累计分配数，复用不等于 prefix-cache hit。 Ch.21 Step 2 的 S1 卡在新映射相仍显示 `count=1`，而 deep 明确写 `increments S1 to 2`（`AgentLoop.svelte:225-231`；`src/deep/ml-sys-21-agent-loop.en.md:50-53`）；将卡标成 `BEFORE u`，或让 S1 的 count 在原位从 1 变为 2，并增加 `data-server-count` 相位断言，不能只修事件行。 |
| ML-110 | P1 · 21/2、6 mask 缺下游消费者与定长批次动机 | 有效·源码复核；报告 P0 降 P1 | 同基线 Step 2／6 只解释 mask 1／0 和 `9+3=12`，没有说明 response attention mask 与 response mask 分别给谁用。补 `attention→logits` 和 `loss←mask` 两条消费路径，并说明右补定长行为何能组成矩形训练 batch。 |
| ML-111 | P1 · 21/3 parser 与工具结果全是占位符 | 有效·源码复核；报告 P0 降 P1 | 同基线 transcript `21-agent-loop.md:87-120` 只有 `parse A`、`1 FunctionCall` 和结果卡，缺少输入字符串、参数和工具返回值。用同一 request 的构造计算器例展示文本→FunctionCall→`391`→T IDs，并标明构造例。 |
| ML-112 | P1 · 21/3 实例生命周期、gather 对象与 break 范围不连续 | 有效·源码复核；报告 P0 降 P1 | 同基线组件只依次揭示 `create→execute→release→gathered`，deep `:74-107` 虽有文字说明，舞台没有同一实例 `absent→created→executing→released` 的状态。补有序伪代码和异常分支，明确 gather 收集本轮结果、break 退出 model/tool loop 且本轮 T 不追加。 |
| ML-113 | P1 · 21/4 模板与 prefix 减法缺文本层、token 层实例 | 有效·源码复核；报告 P0 降 P1 | 同基线组件 `:389-410` 写 `chat template(tool response) − system prefix = T(2)`，未展示 full、prefix 或切片发生在哪一层。用同一输入写 `T = full[len(system_prompt):]`，明确这是 token ID 前缀切片，不是字符相减后再 encode。 |
| ML-114 | P1 · 21/4 response 预算与模型输入同屏但未分层 | 有效·源码复核；报告 P0 降 P1 | 同基线 Step 4 同时出现 `3+2=5<12` 和 `prompt_ids=P+A+T`，`response_length=12` 到 Step 5 才命名。提前定义 L，并并列 `model input=P+suffix` 与 `training response suffix=A+T+B`，明确 P 不进 response budget／mask。 |
| ML-115 | P0 · 21/4 分配映射命中被写成未限定的 cache hit | 有效·源码复核 | 同基线组件 `:416-420` 明写 `u → S1 · cache hit`，deep `:118,139` 却说不证明 prefix-cache hit。舞台改成 `assignment-map hit · existing u → same S1`，同层标 `prefix/KV cache not shown`，不能只靠 deep 免责。 |
| ML-116 | P0 · 33/1、5 两次选择前向顺序互相矛盾 | 有效·源码复核 | 同基线 `BlockDiffusion.svelte:132-137` 按位置把 p0／p1／p2／p3 标 pass 1／2／3／4，`:237-271` 的真实顺序却是 p1→p3→p0→p2。两步共用 `DIFFUSION_UNMASK_ORDER=[1,3,0,2]` 或取消位置式 pass 编号，并加跨步 DOM 顺序断言。 |
| ML-117 | P1 · 21/5 deep 所需轮次计数只在手机分支出现 | 有效·源码复核 | 同基线 `AgentLoop.svelte:452-457` 仅在 `phone` 内渲染 `user_turns=1 · assistant_turns=2`，deep `:151-155` 却写成本步图上状态。桌面与手机都显示同一计数并加 DOM 断言，不能用手机独有内容满足桌面 deep。 |
| ML-118 | P1 · 22/2 M1 与 parser 输入输出都是抽象占位 | 有效·源码复核；报告 P0 降 P1 | pinned `3af5d700` 的 transcript `22-parallel-tool-calls.md:42-55` 只有 `model span M1`、A/B 和 parser 名字，deep `:48-61` 仍无一条输入字符串。用同一构造 Hermes 文本展示两个 `<tool_call>` → `[FunctionCall A,B]`，另标三个 M1 格只是 symbolic layout cells，不把长文本冒充三 token 编码。 |
| ML-119 | P1 · 22/3 gather、实例与返回值只在 deep 定义 | 有效·源码复核；报告 P0 降 P1 | pinned 组件 `ParallelToolCalls.svelte:202-234` 直接揭示 `create iA`、`release(iA)` 与 R，舞台没有 gather 调用或 i/R 图例；deep `:83-106` 的定义不能代替舞台。补两行行内伪代码和图例，让同一 iA 经 created→executing→released，再产生 R_A。 |
| ML-120 | P1 · 22/4 响应列表到 tool IDs 的模板变换缺实例 | 有效·源码复核；报告 P0 降 P1 | pinned 组件 `:257-264` 只有 `apply_chat_template` 和 `T_A,T_B`，未展示 `[R_A,R_B]` 怎样一次编码及 prefix slicing。给出具体响应列表、symbolic `[TA0,TA1,TB0,TB1]` 与 `full[len(system_prompt):]`，标明未运行 tokenizer，不画成两次模板调用或字符相减。 |
| ML-121 | P1 · 22/4 `7<12` 的三个输入没有同层来源 | 有效·源码复核；报告 P0 降 P1 | pinned 舞台只有 `3+(2+2)=7<12`，`response_length=12` 藏在脚注，2+2 只在 deep `:127-146` 解释。同层写清 M1 三格、工具块四格、12 是配置 response budget／worker 最终补齐长度，以及严格小于才追加。 |
| ML-122 | P1 · 22/4、6 三种 mask 没有消费者与两种 0 的分工 | 有效·源码复核；报告 P0 降 P1 | pinned transcript `:100-104,159-200` 给 tool mask 0、attention 和 final mask，却没在同层说明 loss／attention 消费者。补 `attention→model logits` 与 `final response_mask→training loss`，逐格区分 tool 的 attention=1/raw mask=0 与 pad 的 attention=0。 |
| ML-123 | P1 · 22/4 `user_turns` 未定义计数对象与读取时机 | 有效·源码复核；报告 P0 降 P1 | pinned 组件 `:264,290` 只有 `user_turns:0→1`，定义仅在 deep `:129-140`。若保留在舞台，写清一份成功追加的 gathered tool-response list 只计一次、记录 role 是 tool，并说明下一轮 append model span 后才检查 gate；否则移到图外说明。 |
| ML-124 | P1 · 22/6 deep 写了舞台上不存在的 closing contrast | 有效·源码复核；报告 P0 降 P1 | pinned deep `ml-sys-22-parallel-tool-calls.en.md:201` 声称 closing line 对照成功四个 tool IDs 与失败零追加，但 transcript `:190-205` 只有 mask 计数和下一章问题。补上真实 recap，或删除这句 deep 对照；不得把图外总结列为 `On the stage`。 |
| ML-125 | P1 · 32/5 计划中的 global EPLB 分支缺失且 Next 指向不存在的 Step 6 | 有效·源码复核；报告 P0 降 P1 | pinned 组件 `ExpertLoadBalancing.svelte:12-57` 只有五步，deep `ml-sys-32-expert-load-balancing.en.md:190-194` 却写 Step 6 改三组；计划 `docs/plan-ml-sys.md:29,68` 要求分清 hierarchical/global。补真正 global 分支步并按 pinned 算法给三组／两节点例，或收窄计划与双语 Next；不得保留不存在的下一步。 |
| ML-126 | P1 · 27/7 双语 deep 仍称本书最后一个 ready 章 | 有效·质量复核 | pinned `chapters.ts:53-59` 的 Ch.28–34 均 `ready:true`，双语 deep `ml-sys-27-dp-attention.*:301-303` 却写 final/最后一章 ready。改接 Ch.28 的 DP 请求分配与补格，或从 ready roster 推导，不手写全书终章状态。 |
| ML-127 | P1 · 30/5、34/4 等未定义 `var(--canvas)` 退成默认色 | 有效·源码复核 | pinned 与当前 `src/styles/global.css` 都无 `--canvas` 定义，PipelineMicrobatches、ContextTrimming、CombinedParallelism、ExpertLoadBalancing 仍用它填 idle／removed cells。改用已有语义色或定义带 fallback 的变量，并对四个组件读取 computed fill，至少用 idle/removed cell 做非预期黑色负控；不作视觉通过声明。 |
| ML-128 | P1 · 14/9 构造计划与真实 PR 的实验身份断裂 | **已关闭·固定 `9e854fb0` GO** | 台上与双语 deep 已标明真实 PR #13587 是另一个实验，不延续 Step 8 的 request-A／cap 1,000→600 构造计划，也不共享请求或窗口。固定 Step 9 **12/12、24/24、0 内容洞、0 显示洞 GO**，独立冷读确认旧洞关闭；不扩为全章 GO。证据 `state/coord-1207-0610-review/fixed-review.md`。 |
| ML-129 | P1 · 14/9 局部 16.7% 与整体约 1% 缺机制桥 | **已关闭·固定 `9e854fb0` GO** | 末相用白话及标明为示意的剩余工作条说明 fill 只是一小段，attention、expert computation、communication 仍运行，未虚构请求分布或总步占比。固定矩阵 **60 stage＋8 deep states、failures=[]**，最低 **10 CSS px**；Step 9 定点 **12/12、24/24、0 洞 GO**。证据 `state/coord-1207-0610-review/fixed-review.md`。 |
| ML-130 | P1 · 15/3 同步目的、新词和记录上限口径不足 | **关闭**·固定 `8f8e0cf3` 复审 | synchronize 的本进程排队工作边界、`allocator state` 白话、ring 覆盖与 capped／every 适用范围、`200,000` 数量直觉及 `32` 的版本条件均已补齐；late-start 只缺早期创建栈，不缺早建显存块。定点复审核对 pinned 来源与 PyTorch v2.9.1 后关闭。证据 `state/coord-1207-1550/fixed-review.md`。 |
| ML-131 | P1 · 15/3 桌面回执、RECORDER 与 DUMP 行越框 | **关闭**·固定 `8f8e0cf3` 复审 | 原列英文回执 **25.3 px** 越框、RECORDER／DUMP 越框及箭头压字均未复现，故关闭原列问题；同固定稿新发现的面板内 late-start 注释越框另记 **ML-142**，不在本项重开或合并。证据 `state/coord-1207-1550/fixed-review.md`。 |
| ML-132 | P1 · 24/1 动机、具体 rollout 与角色图例断裂 | 有效·源码复核；两个报告 P0 行合并降 P1 | pinned `a4e26ac8` 的组件 `FixedBaseTokenization.svelte:13-20,126-151` 先给 10 个符号 ID；transcript `24-fixed-base-tokenization.md:8-55` 没有 user→assistant→tool→assistant 的具体对话，也没展开 R/A/T/B/U。先用同一构造对话说明为何需要角色 mask，再给一致图例；tool token 留在上下文但不进 loss。 |
| ML-133 | P1 · 24/2 接缝 ID 结果没有接回逐消息 encode | **已关闭·固定 `46a842a7`** | 舞台已用 `encode(prefix + suffix)` 对照 `encode(prefix) ++ encode(suffix)`，同一来源例得到 271 与 `198 | 198`；`++`、调用边界和 Qwen 来源限制均有解释，未编造 merge rank 或算术和。定点因另外两项 Step 2→3 接缝问题仍 NO-GO，不影响本子项关闭。证据 `state/coord-1207-1920/fixed-review.md`。 |
| ML-134 | P1 · 24/3 字符切片后直接出现 token ID | **已关闭·固定 `b9ea8530`** | 五相舞台先展示具体 `prev／curr`，再由 `len(prev)=29` 得到字符后缀 `curr[29:]="|tool:4"`，下一相才执行 `encode(delta)→T0 T1 T2` 和 mask；下一 assistant 同样得到 `B0 B1`。双语 deep、MDX、transcript 同序，30 stage＋8 deep states、`failures=[]`。证据 `state/coord-1207-1950/fixed-review.md`。 |
| ML-135 | P1 · 24/4 换到 QwQ 新例的边界不够明确 | 有效·源码复核；报告 P0 降 P1 | 组件 `:205-230` 从 Step 3 的 U/A/T 换到 U/A0…/U2；已有 `AFTER A NEW USER` 与 QwQ 脚注，因此只保留新例声明和字段对照缺口。明确新增 user、旧 assistant 的 R0/R1 删除与 A0…保留，模板作者动机不在来源中就不推测。 |
| ML-136 | P1 · 24/5 fixed-base 核心方案缺可手算例 | 有效·源码复核；`f043ce70` 未审修复已推；报告 P0 降 P1 | 组件 `:232-260` 只有 `system | user`、offset 标签和符号 ID；deep `:168-204` 也只有抽象公式，缺 base 字符串、数值 offset、generation prompt 和切片结果。补一组完整构造例，说明切掉的是 base scaffolding，不是把旧 assistant 从训练 delta 中一律删除。后续 `f043ce70` 只算未审修复材料，不提前关闭。 |
| ML-137 | P1 · 24/6 warning 后的训练控制流只在 deep | 有效·源码复核；`82636105／e62074a7` 未审修复已推；报告 P0 降 P1 | 组件 `:263-293` 只写 warning 与 `input_ids unchanged`；deep `:218-250` 已明确 joined 10 IDs 继续、finalize 不抛错不改写，也不判断哪份列表正确。把后续消费者和检查边界放回舞台；warning 频率未测量。后续 `82636105` 的 waiting→continues 与来源链、`e62074a7` 的英文手机分行和 `real` 措辞修正都只算未审材料，不提前关闭。 |
| ML-138 | P1 · 24/6 两类 mismatch 没在舞台分清 | 有效·源码复核 | 组件 `:267-290` 对照 `full tokenization · 10 IDs` 与 `full inference render · 8 IDs`，deep `:241-246` 已指出后者删 R0/R1。分别注明模板，并说明这不是 Step 2 的接缝局部换 ID，而是 inference render 删除 reasoning 后从 10 项变 8 项。 |
| ML-139 | P1 · 24/7 开关只有结果卡，缺消费时间线 | **已关闭·固定 `d8792b9e` GO** | 五相舞台按 `第一轮生成 5→tool 后 5+3=8→下一轮 prompt False=8／True=8−2=6→随后 B0 B1→训练 8+2=10` 展示消费顺序，两种选项都不改写最终训练记录；`can match production inference history` 限定于本构造例的 production inference 模板／历史。Step 7 定点 **12/12、24/24、0 内容洞、0 最终显示洞 GO**，独立冷读同结论；**30 Step 7 stage＋3 Step 6 seam＋8 deep states、failures=[]**，最低 **10.32625 CSS px**。不扩 ML-140／141 或全章。证据 `state/coord-1207-2330-ml24/fixed-review.md`。 |
| ML-140 | P1 · 24/7→25/1 主舞台没有交出计划中的超额采样问题 | 有效·源码复核 | 组件 `:320-323` 只总结默认配置；`docs/plan-ml-sys.md:60-61` 要求交给 Ch.25，deep `:293-295` 已有问题，Ch.25 transcript `:8-38` 则从六请求重新开场。末步回收 fixed-base→mask→warning 后，直接问只要四份结果时怎样停其余请求、取消的工作去哪了。 |
| ML-141 | P1 · 25/4 把 `task.cancel()` 请求画成取消已完成 | 有效·源码复核 | 组件 `OverSamplingRollout.svelte:209-238` 和 deep `:117-147` 在调用后立即标 `cancelled`。Pinned `sglang_rollout.py:1127-1145,1163-1174,1188-1200` 先请求取消，再在 `CancelledError` 路径生成 padding，gather 后处理剩余 Exception，engine abort 独立；CPython 3.12 `Lib/asyncio/tasks.py:210-228` 也说明调用后不会立即 `Task.cancelled()`。改成 `requested→CancelledError/收尾→gather completed`。 |
| ML-142 | P1 · 15/3 英文桌面 late-start 注释越出面板并伸入回执卡 | 有效·定点复审 | 固定 `8f8e0cf3` 的 `Started late? Earlier creation stacks stay missing.` 在 phase 1–4 超出左面板 **32.28 CSS px**，phase 3–4 又伸入右侧回执卡 **14.27 CSS px**；末相仍被遮。主线程实测文字右缘 **850.2632**、左面板右缘 **817.9791**、右面板左缘 **835.9896**。缩短或分行，并把文字对所属面板的 containment 加进逐相审计；现有文字对文字与 SVG 外溢检查覆盖不到。证据 `state/coord-1207-1550/fixed-review.md`。 |
| ML-143 | P1 · 24/2→3 竖线从调用边界变成消息分隔符 | **关闭** | 固定 `e48ea112` 的 Step 2 保留 `| = call boundary` 和 `198 | 198`；Step 3 改用台上定义的 `⏎` 表示换行，`prev／curr／delta` 与双语 deep／MDX／transcript 不再复用 `|` 作消息分隔符。`len(prev)=29`、`curr[29:]="⏎tool:4"`、符号 ID 与 loss mask 一致；**30 Step 3 stage＋3 Step 2 final＋8 deep states、failures=[]**。证据 `state/coord-1207-2031/fixed-review.md`。 |
| ML-144 | P1 · 24/3→4 回答 ID 从 B0 B1 无解释换成 A0 A1 A2 | 有效·定点复审；`0fd29935` 未审修复已推 | 固定 `e48ea112` 的 Step 3 把 `The answer is 4.` 编为 `B0 B1`，Step 4 却把 `A0 A1 A2` 称为旧回答 ID；章来源 `24-fixed-base-tokenization.mdx:16` 明确后者是第一次 assistant 的计算器调用。后续 `0fd29935` 声明另一个 QwQ 构造例并重建角色映射，只算未审材料，不提前关闭。证据 `state/coord-1207-2031/fixed-review.md`。 |
| ML-145 | P1 · 24/4 竖线再次用作未解释的消息分隔符 | 有效·定点复审；`0fd29935` 未审修复已推 | 固定 `e48ea112` 的 Step 4 写 `U | <think> R0 R1` 与 `U | A0 A1 A2 | U2`，沿用 `|` 分隔消息，却没有就地说明它不同于 Step 2 的 encode 调用边界。后续 `0fd29935` 改成 `→` 并加脚注，只算未审材料。它与已关闭的 Step 3 符号换义是不同位置，不重开 ML-143。证据 `state/coord-1207-2031/fixed-review.md`。 |
| ML-146 | P1 · 38/3 `slowdown = 1` 没有解释成原速重放 | 有效·定点复审 | 固定 `ba6cbf7c` 的 Step 3 写 `slowdown = 1` 和 `target = replay start + trace time × 1`，deep 只说 `The slowdown factor, 1 in this example`，读者不知道乘 1 为什么表示原速、间隔不变。首次出现处补「1 = 原速播放，请求间隔不变」，再用「2 = 等待时间翻倍」作对照；保留绝对目标公式与构造时间戳。证据 `state/coord-1208-1430-ml38/fixed-review.md`。 |
| ML-147 | P1 · 25/1 章首没有交代 rollout 的目的和消费者 | 有效·源码复核；报告 P0 降 P1 | 固定 `090cc0b5` 的 Step 1 直接给六个完成时刻和「4 份结果目标」，没有解释 rollout、request、over-sampling，也没有把这批 responses 接到 reward／trainer。用一条 `prompt batch → rollout responses → reward → trainer` 说明「多生成、少保留」解决什么等待问题，并回指 Ch.6 Steps 1–4；构造时刻与未测总 runtime 的边界不变。证据 `state/coord-1208-1620-quality/quality-intake.md`。 |
| ML-148 | P1 · 25/2、6 比率与计数器的事件集合定义太晚 | 有效·源码复核；合并报告候选 2、10、13，报告 P0 降 P1 | Step 2 先给 `int(6×0.8)=4`，Step 6 才让读者发现普通异常也占 `completed_count`。从首次出现起写清固定输入 N=6、0.8 是目标结束事件比例、默认 1 等全部；将 `completed_count = terminal task events (success or ordinary exception)` 与真实结果分开。Pinned 行为只计目标前成功和普通异常，晚到成功与取消不计数；文章来源意图未写，不把异常计数说成设计意图或 bug。 |
| ML-149 | P1 · 25/3→4 独立竞态的 E 与主例取消的 E 身份相撞 | 有效·源码复核；报告范围收窄，P0 降 P1 | Step 3 标为 `SEPARATE RACE` 的晚到 E 已变 padding，Step 4 主例又取消仍运行的 E；小字不足以让读者重建两个世界。只修这条接缝：主线先保持 E/F 运行，晚到成功例改用独立 L 或持续标明不同世界。Steps 6–8 已分别标独立失败例与反事实，不在本项重复立案。 |
| ML-150 | P1 · 25/5 两种 mask 没有接到各自消费者 | 有效·源码复核；报告范围收窄，P0 降 P1 | 舞台已正确保留六行、原顺序、四个构造 pad 和 loss aggregator 未决边界，但只给零值，没有说明谁读取。补 `response_attention_mask → attention_mask → model` 与 `final response_mask → training loss`，回指 Ch.21 Step 6；不要声称所有聚合器丢整行，也不要把 4 写成所有请求的固定长度。 |
| ML-151 | P1 · 25/7 reward 与 `critic/rewards/mean` 的语义层级未定义 | 有效·源码复核；报告范围收窄，P0 降 P1 | 本章已正确演示非空行过滤、`2÷4=0.5` 和零奖励反事实，但没有就地说明 1/0 是构造的回答质量分、`critic/rewards/mean` 是日志指标键而非 critic 输出或 loss。补定义并回指 Ch.6 Step 4 的 answer+label→reward；保留分子、分母和未测偏差边界。 |
| ML-152 | P1 · 21、22/4–6 「完整记录」漏算 GEN tail | 有效·源码复核；报告 P0 降 P1 | 固定 `tool_agent_loop.py` 只减 `system_prompt`，随后把完整 tool response 接入 prompt 与同长 mask；两章却省略 `add_generation_prompt=True` 产生的 GEN，仍称完整记录并闭合容量／mask。引入 `g=|GEN|`，Ch.22 验算 `real=11+g`、`pad=max(12-real,0)`，g=1 为 12 real／0 pad；Ch.21 同步为 10 real／2 pad，或两章全程明确只是工具 ID 子集。 |
| ML-153 | P1 · 18/5 16 格已满却仍承诺继续 decode | 有效·源码复核；报告 P0 降 P1 | `CONTEXT_RESIZED_CAP=CONTEXT_REQUIRED_POSITIONS=16`，舞台由 10 prompt＋6 generated 占满，却说 `before continuing`，没有第 17 个 token 的位置。把 cap 调大到留出空位并实际生成下一格，同步预览、deep 和常量；若保留 cap 16，只能结束、再次扩容或报错，删除 continuing。 |
| ML-154 | P1 · 32/4 EPLB 只按 GPU 序号揭示最终摆放 | 有效·源码复核 | `ExpertLoadBalancing.svelte` 用 `visible = phase > gpu.gpu` 依次显示最终 GPU 卡，未演任何一次 `heaviest remaining replica → lightest GPU with a free slot`。逐相放一份副本，同时给 `weight ÷ logcnt`、放置前负载、空位、当前最优 GPU 和放置后负载；最后才汇总八张双副本卡。 |
| ML-155 | P1 · 18/4 gradient accumulation 没有持续对象 G/W | 有效·源码复核 | 四张预写 `loss N · 256 records · gradient +` 后直接 `v0→v1`，没有证明梯度累积。让同一 G 依次变为 `0→g1→g1+g2→g1+g2+g3→Σg`，前四相 W 始终 v0，只有 G 完整后才变 v1，把「四批完成前权重不变」做成可见不变量。 |
| ML-156 | P1 · 15/5 `same block` 与 `rebuilt each step` 未区分存活对象和跨快照对应 | 有效·源码复核；迟到 P1 复核后收窄 | Step 5 同屏写 `same 512 MB block sits higher` 与 optimizer state 每步重建；来源只支持同用途 optimizer-state 块的跨快照地址对应，不能证明每次都是同大小的新分配。改成区分同一存活对象与跨快照对应记录；同步校准 Step 6 主舞台 `known owners` 和 deep `sitting still`，说明哪些地址变／不变及合法持有者，不断言未证明的新分配。 |
| ML-157 | P1 · 27/1 TP 与 MLA 共享压缩历史缺少可计算的对象 | 有效·源码复核；合并报告候选 1、2，报告 P0 降 P1 | 先演示一个 row-parallel TP 部分积及求和，区分 column parallelism；明确 DeepSeek-V2 MLA 每 token 一个 latent K/V 向量由 query heads 共享，再画 `token→one latent KV→four rank copies`。复制只限 pinned head-sharding 实现，不泛化成所有 MLA／TP 都必须复制或所有 TP 子层做同一归约。 |
| ML-158 | P1 · 27/2–4 DP attention 与 TP FFN 的混合路径和 rank 身份未先搭桥 | 有效·源码复核；合并报告候选 3、4，报告 P0 降 P1 | 在容量／激活算术前给一层 decoder 路径 `local attention (DP)→activation all-gather→TP MLP/MoE→local slice→next local attention`；说明同一四张 GPU 兼有 DP 与 TP rank，rank 是 GPU worker 编号，并把 KV 节省导致激活交换的后果放到新 E/F/G/H 例前。 |
| ML-159 | P1 · 27/6 toy partial 未映射到真实 FFN 的激活部分积 | 有效·源码复核；报告 P0 降 P1 | 先画 `y=p₀+p₁+p₂+p₃` 四个激活部分积再 slice，明确 all-reduce 求和的是激活而非权重；补 `X_r[6,h/4]×W_r[h/4,h]→P_r[6,h]`，区分 column-parallel `gate_up_proj` 与 row-parallel `down_proj`，保留 toy scalar 与真实矩阵的边界。 |
| ML-160 | P1 · 27/7 KV 容量账未闭合成 TP→DP 机制代价账 | 有效·源码复核；报告 P0 降 P1 | 同例列出 q_b/q_proj、kv_b、o_proj 从 TP shards 到 DP full copies，q_a、kv_a 两者均 replicated；attention o_proj reduction yes→no，count/activation all-gather no→yes，padding 0→6 rows，FFN reduction yes→yes。权重字节、流量、时间与吞吐未测；deep `:299` 的 `ReplicatedLinear` 只限 DP attention 分支，不统称两种模式。 |
| ML-161 | P1 · 33/4→5→7 EOS 候选选择与最终提交停止未分层 | 有效·源码复核；报告 P0 降 P1 | Step 4 就区分 EOS 在 `LowConfidence` 选择循环中只是候选、不会停止该循环，最终 forward 后 output processing 在 Step 7 commit 时才检查并停止；保留 candidate-produced、selection-continues、final-commit-stops 三个可见状态。 |
| ML-162 | P1 · 1/5–8 同尺度 A/B 分布只计算 A 的 Goodput | 有效·源码与算术复核 | 用同一 target 和 25 秒分母补 B：`target E2E≤250 ms · 50 on target +50 over · GOODPUT=50÷25=2 requests/s`；保留 A `2.55 requests/s`，让 caption 成为两系统比较，而不是只给 A 一个新指标。 |
| ML-163 | P1 · 34 章末上下层导航给出不同下一章 | 关闭·固定 `cbe31171` 复审通过（ready 导航范围；状态纠正） | header、StepControls 与 deep next/previous 共用 ready-aware `mlSysNeighbors`；Ch.35 `ready:false` 时全部选 Ch.36，不再由 header 数组相邻关系选 Ch.35。补一个非连续 ready roster 的 DOM 断言。`ml-sys-1214-1202` 候选 30 另补 Ch.43／共享章头同类证据，不新建重复 ID。 固定 `a6da577f` 的 Ch.34↔36 ready 导航与接缝为 12/12、24/24、0＋0 洞 scoped GO，审计 68 rows、failures=[]；本行关闭是既有状态对账，不新增关闭计数，不扩其他步、后续提交或全章。 |
| ML-164 | P1 · 3 前缀缓存回指错写成 ML Systems Ch.8 | 有效·源码复核 | `HybridStateCache.svelte:153,524`、transcript 与 deep/prose 明示 **Learning SGLang Ch.8 Steps 2–3** 并链接 `/learning-sglang/ch/08-prefix-caching/?step=2`（需要时另链 step 3）；ML Systems Ch.8 是 FSDP2，不能保留裸 `Ch. 8`。 |
| ML-165 | P1 · 8/5→7 梯度清空与「梯度仍留」相互矛盾 | **已关闭·固定 `17ba40e80a` Steps 6／7 与 Step 5→6→7→8 接缝 scoped GO** | 固定复审各 **12/12、24/24、0 内容洞、0 最终显示洞**。Step 5 已在 `zero_grad(set_to_none=True)` 后只导出 W1；Step 6 明示「保存梯度时」的 8 GB 完整逻辑账；Step 7 写清梯度已清空、优化器状态留在训练侧且两者均不导出。固定 slime 源码、offload→onload→更新顺序与权重桶传输一致；协调审计 **112 entries、80 stage＋8 deep＋4 chain＋4 short-phone states、failures=[]**。不扩其他步、后续提交或全章。证据 `state/coord-1218-1750-review/fixed-review.md`、`audit-report.json`。 |
| ML-166 | P1 · 22/1 把总省时误标成两个完成时刻之差 | 关闭·2026-12-18 协调固定复审 `330e7f2ebe` | `200−120=80 ms` 改为 `saved by overlap`；若画完成间隔另写 `120−80=40 ms`。保留现有正确的 `savedMs` 命名及 Step 3／deep 算术。 |
| ML-167 | P1 · 28/1→2 请求、单位与 DP→all-gather→TP 数据流出现在派生结果之后 | 有效·源码复核；合并报告候选 1–4，报告 P0 降 P1 | 先给 A/B/C 的 6/1/1 prompt positions，再画 `request→DP worker/rank/GPU→local [n,H]→本地右侧补格→all-gather→每卡 [4L,H] 接收 buffer→真实行 concat→shared TP work`；定义本例 prefill 1 position=1 row=1 cell、decode 1 active request=1 row。原始接收 buffer 按 rank 保留各自补格，不画成 A6+B1+C1 后统一 pad16。 |
| ML-168 | P1 · 28/1、6 补格成本、真实消费者与 DeepSeek-V2 适用范围未闭合 | 有效·源码复核；合并报告候选 6、13，报告 P0 降 P1 | 在 Steps 1／6 明示 pinned DeepSeek-V2 路径，给 `buffer elements per GPU=4×max(nᵣ)×H` 和本例 `24÷8=3×` 槽位放大；画 raw padded receive buffer→只拼接 8 行真实数据→MLP→local slice。字节、流量、时间和吞吐未测，不泛化到所有模型，也不称补格进入该 MLP。 |
| ML-169 | P1 · 28/2 counter 只给终值，发送后递增与大小无关不在机制图里 | 有效·源码复核 | 逐相展示 `c=0→send A to 0,c=1→send B to 1,c=2→send C to 2,c=3`，D 随后到 rank 3 并回绕 0；请求旁常驻「只看请求到达序号，prompt size 不参与选 rank」。 |
| ML-170 | P1 · 28/3 独立均匀批容易被读成 A/B/C 的再均衡 | 有效·源码复核；报告 P0 降 P1 | 标题改为两个不同批次，给第二批请求 E/F/G/H，直接对照 `[6,1,1,0]` 与 `[2,2,2,2]` 并标 `NOT A REBALANCING OF A/B/C`；保持同 8 行、同刻度及不迁移、不测吞吐边界。 |
| ML-171 | P1 · 28/4 匿名 CTRL 掩盖消息 class 分支与 counter 不前进的原因 | 有效·源码复核；报告 P0 降 P1 | 台上写出 `TokenizedGenerateReqInput`／`TokenizedEmbeddingReqInput→dispatching→一个 rank`，其他 class→遍历所有 worker；后者不调用 `round_robin_scheduler`，所以不推进 request counter。不虚构控制消息子类型或广播理由。 |
| ML-172 | P1 · 28/5 配置、异常与 parent/controller/worker 进程链挤在一起且执行者不明 | 有效·固定 `a12dafcd` NO-GO；actor 子项另记 ML-187 | SHORTEST_QUEUE 的 raise、四个 worker 零送达、launch_engine parent 关系和 outer runner 的 catch→log→kill 已在双语 deep 闭合；但主图把 kill 错放进请求卡，Step 5 仍 NO-GO，保留本项跟踪错误路径的完整表达，不推断退出码或终态。证据 `state/coord-1214-0821-review/fixed-review.md`。 |
| ML-187 | P1 · 28/5 请求卡与 outer runner 的 kill actor 归属错误 | 已关闭·固定 `936748a4` Step 5 scoped GO | 请求对象已保留 `raise NotImplementedError()`，只有 outer runner 显示 catch→log→kill；parent 关系、四个 worker 零送达和不推断退出码／终态的边界保留。固定审计 95 stage＋16 deep＋1 hold＋4 reduced states、failures=[]，42/42 机制与 24/24 held-reveal 通过；Step 5 易读 12/12、原十二项 24/24、0＋0 洞。ML-172 仍开放，不扩全章。证据 `state/coord-1214-1011-review/fixed-review.md`、`ml-audit/`。 |
| ML-173 | P1 · 28/6 `Choose` 与重复总结没有收束成可用判断 | **已关闭·固定 `3068f02d`** | Step 6 已明确两个 pinned 选项只有 ROUND_ROBIN 能送达且不看负载；每卡 buffer 行数 `4×max(local rows)`；SHORTEST_QUEUE 发送前抛错且零送达；E/F/G/H 是独立输入形状对照而非调度结果。同图 A/B/C 标签限定 `24H=3×8H` 的对象。定点 GO（12/12、24/24、0＋0 洞），证据 `state/coord-1214-0921-review/fixed-review.md`。 |
| ML-174 | P1 · 2/6 条件性 runtime OOM 只有拟合不等式，没有越界实例 | **已关闭·固定 `880e5820`** | G/A/D 三个分项保持未知，同尺 constructed 例明确 `required G+A+D=13 GB>R=11.7 GB→1.3 GB short`；caption 只写需求超过 R 时运行时不足，不写成必然 OOM 或实测。Step 6 与 Step 5→6 接缝定点 GO（12/12、24/24、0＋0 洞），62 stage＋8 deep＋2 reduced states、48/48 机制检查、failures=[]。证据 `state/coord-1214-1121-review/fixed-review.md`、`ml174-audit/`。 |
| ML-175 | P1 · 14/4→5 Step 67 异常与独立 cap 实验缺证据桥 | **已关闭·固定 `5d333c45` Steps 4／5 scoped GO** | 固定 transcript、中文手机实图与双语 deep 已分开 `observed step-67 anomalies` 和 `separate cap experiment`，不再把生成长度 cap 或独立实验写成慢 CPU reward 已修复的证据。Steps 4／5 与 Step 3→4→5→6 接缝各 12/12、24/24、0＋0 洞；审计 28 entries、56 states、failures=[]，独立冷读同分。证据 `state/coord-1214-1231-quality/fixed-review.md`、`ml175-audit/`。 |
| ML-176 | P1 · 38/5 把请求 END 时刻当 E2E，样本和中位数随之错误 | **已关闭·固定 `5d333c45` Step 5 回归 scoped GO** | 已改为 `E2E=END−START`：A/C/D 各 300 ms、样本 `[300,300,300]`、median 300 ms；B 失败不进入样本，wall time 1800 ms、throughput 1.67 requests/s 不变。12 entries、38 stage＋2 reduced states、24/24 机制检查、failures=[]；12/12、24/24、0＋0 洞，不扩全章。证据 `state/coord-1214-1231-quality/fixed-review.md`、`ml176-audit/`。 |
| ML-177 | P1 · 30/1、7、8 PP 网格先用术语，request group 与 slot 的含义随后改变 | **已关闭·固定 `b5fb932a` Steps 1／7 scoped GO；Step 8 内容子项通过** | request group、microbatch、slot、decode／prefill、chunk 和 KV 已在所属位置解释，Steps 1／7／8 的网格对象含义一致；「同一组先 S0 后 S1」不再被读成两卡永远串行。Steps 1／7 各 12/12、24/24、0＋0 洞；Step 8 内容洞为 0，剩余手机纵向断裂另记 ML-198，不扩全章。证据 `state/coord-1214-1341-review/fixed-review.md`。 |
| ML-178 | P1 · 30/1、7、8 idle、加速比和 baseline 的对象与分母未闭合 | **已关闭·固定 `e0ca06d1`** | Steps 2／5 分母解释范围 scoped GO：12/12、24/24、0＋0 洞。`2÷10=20%` 与 `2÷8=25%` 已分别绑定全部 stage 格和有效工作，`8t÷5t=1.6` 只比较构造整批 makespan；24 entries、118 stage＋16 drawer states、90/90 机制检查、failures=[]。此 verdict 不替代 ML-198 的 Step 8 复审。证据 `state/coord-1214-1730-review/ml178-audit-fixed2.log`。 |
| ML-179 | P1 · 30/3 单请求 decode 反例没有接到真实多请求 PP 调度 | **已关闭·固定 `e55cc3a1`** | Step 3 及相邻接缝 scoped GO：12/12、24/24、0＋0 洞。单请求反例已限定范围，多请求 decode 接到 request-containing `ScheduleBatch`、`running_mbs[mb_id]` 和 `launch current → process previous result → send current proxy`；18 entries、58 stage＋8 deep states、40/40 机制检查、failures=[]。证据 `state/coord-1214-2101-review/ml179-audit.log`。 |
| ML-180 | P1 · 30/1 在说明为什么拆层前直接展示切分后的气泡 | **已关闭·固定 `e55cc3a1`** | Step 1 及 Step 1→2 接缝 scoped GO：12/12、24/24、0＋0 洞。展示气泡前已用明标构造的权重／显存例解释拆层，KV 显存另列；18 entries、66 stage＋8 deep states、48/48 机制检查、failures=[]。证据 `state/coord-1214-2101-review/ml180-audit.log`。 |
| ML-181 | P1 · 30/7–8 较小 microbatch 只演收益，没有同工作量的代价对照 | **已关闭·固定 `e55cc3a1`** | Steps 7／8 与 Step 7→8 接缝各 scoped GO：12/12、24/24、0＋0 洞。相同 32 行／段、32 MB 构造激活账和 8t 有效工作下，较小 microbatch 的气泡收益与矩阵工作减少、交接成本增加同屏；38 entries、110 stage＋16 deep states、72/72 机制检查、failures=[]。后续 `7d8bbce6` 只算未审 follow-up。证据 `state/coord-1214-2101-review/ml181-audit.log`。 |
| ML-182 | P1 · 6 reward、归一化与权重更新使用预写数组，持续记录断链 | **已关闭·固定 `59513c44`** | Steps 4–7 与相邻接缝各 scoped GO：12/12、24/24、0＋0 洞。持续 answer record 原位完成 reward、raw−mean、normalized、gradient 与新权重；76 entries、228 stage（含 8 seam）＋12 reduced＋32 deep states、144/144 visible、80/144 mechanism changes、failures=[]。证据 `state/coord-1215-0750-review/fixed-review.md`。 |
| ML-183 | P1 · 9 FP8 数值与精度状态没有由同一权重和 tensor 贯穿 | 有效·当前组件与 transcript 复核 | 让同一权重记录依次取得原值、缩放值、整数 code、还原值和误差，并让持续 tensor 在 rollout／training 间改变 precision。 |
| ML-184 | P1 · 10 INT4 量化、打包和 Marlin permutation 没有由同一数组贯穿 | 有效·当前组件与 transcript 复核 | 让同一 `0.35` 权重量化再还原并保留误差，八个 signed code 进入一个 32-bit word，同一 `s0…s63` 数组逐位移成 Marlin 顺序。 补充（ml-sys-1219-1400 C22）：补 Step 3 同一 `0.35` 的 prewritten-card 连续性，以及 Step 4 同一 `grad_output` 的 STE backward-record 链；不新建第二个 QAT finding，不把既有 Steps 2、5–8 工作算作 Steps 3–4 关闭。 |
| ML-185 | P1 · 21→22 章末预告与下一章开头没有共享同一组 tool call | 有效·固定 `306bcf4e` 内容接缝子项闭合；手机纵向显示另记 ML-209 | Ch.21 Step 6 与 Ch.22 Step 1 已共用 r3 的 `add(2,3) · 120 ms` 和 `multiply(4,5) · 80 ms`，以串行 200 ms 与理想并行 120 ms 回答同一问题；补格、两种 mask、两个消费者与 `[2,12]` batch 边界保留。两步及相邻接缝内容 0 洞，但中文手机 controls 落在 caption 后且首屏不可见，故 finding 不关闭， scoped NO-GO 的显示缺口由 ML-209 跟踪。证据 `state/coord-1215-1140-review/fixed-review.md`。 |
| ML-186 | P1 · 40→14 声称进入既有 benchmark 记录，但目标只有通用 schema 指南 | 关闭·固定 `cbedf273` 协调复审 | Ch.40 Step 5、双语 deep 与 transcript 已改为「使用 Ch.14 Step 7 的 record schema」，不再声称 A–D 已进入既有记录；构造账与四种速率保持一致。Step 5 与跨章接缝 **12/12、24/24、0＋0 洞 scoped GO**，不扩全章；ML-209 独立保留。证据 `state/coord-1215-1310-review/fixed-review.md`。 |
| ML-188 | P1 · 33/1 cached-prefix 的当前输入与低置信度 start 错位 | **已关闭·固定 `c39c299f` Step 7 与相邻接缝 scoped GO** | 六格完整请求记录与四格当前 extend 输入已区分；完成后的 `[A,EOS,B,C]` 以 `start=0` 取回四个 ID。Step 7 为 12/12、24/24、0＋0 洞；Step 2 的手机纵向断裂另记 ML-210，不影响本机制子项关闭。证据 `state/coord-1215-1600-review/fixed-review.md`。 |
| ML-189 | P1 · 33/1、5 构造选择顺序与 selected/reveal 状态混淆 | **已关闭·固定 `1610afa9` Steps 1／5 与相邻接缝 scoped GO** | 两步共享 `p1→p3→p0→p2`，每个位置先 selected、后 revealed；revealed 退出后续 topk，Step 5 只重算存活候选。12/12、24/24、0＋0 洞，不扩全章。证据 `state/coord-1215-1452-review/fixed-review.md`。 |
| ML-190 | P1 · 33/2 block diffusion 的源码模块与职责落点错误 | **关闭** | 固定 `13c23472bfa1`：Step 2 与 Step 1→2→3 接缝 scoped GO（12/12、24/24、0＋0 洞）。真实 `DllmConfig.block_size` 已分别落点配置、调度、mask 初始化与缓存 ID 切除、位置覆盖、当前块／缓存 KV 读取和低置信度调用；审计 35 entries、155 stage＋8 deep states、120/120 visible checks、failures=[]。不扩全章。证据 `state/coord-1215-1711-review/fixed-review.md`。 |
| ML-191 | P1 · 33/3 当前块重算与缓存前缀执行关系断层 | **已关闭·固定 `e786ef98` Step 3 scoped GO** | Step 3 与 Step 2→3→4 接缝为 12/12、24/24、0＋0 洞：两次前向均重读缓存 prompt KV，只为当前块生成新 Q/K/V，旧 prompt ID 不重新注入 `forward_batch.input_ids`。固定公开实现没有候选报告所称的 noise／context schedule 或 repeat-static／temporal 分支，不补写不存在的功能；不扩 Steps 4–7 或全章。证据 `state/coord-1215-1930-review/fixed-review.md`、`k2/ml191-audit/report.json`。 |
| ML-192 | P1 · 33/4–7 同一请求的 extend→decode→commit 状态未闭合 | **已关闭·固定 `fc972789` Steps 4–7 scoped GO** | Steps 4／5／6／7 与相邻接缝各 12/12、24/24、0＋0 洞：同一 `r0` 的候选概率、逐格 decode、四个 KV 槽复用、`start = 0` 提交与单次 `stream_output([r0])` 身份连续；`prefix_len = 2`、当前输入和空输出边界均清楚。固定审计 64 entries、402 stage states、32 deep entries、failures=[]，不扩全章。证据 `state/coord-1215-2140-review/fixed-review.md`、`k2-audit/report.json`。 |
| ML-193 | P1 · 33 章首地图与 setup→schedule→decode→output 顺序缺口 | 关闭·固定 `7fcc5cbd`；`eb6192c8` follow-up scoped GO | Step 1 已给按块生成、每块多轮选择的全章地图，并按 setup→schedule→decode→output 顺序接到 Step 2；关键术语在所属步解释，Step 1→2 接缝 0＋0 洞 scoped GO。`eb6192c8` 跟进审计 **27 entries、195 stage＋16 deep states、failures=[]**，维持原关闭，不重复计数，不扩 Steps 3–8 或全章；ML-210 独立开放。证据 `state/coord-1215-2320-review/fixed-review.md`、`state/coord-1216-0031-review/fixed-review.md`。 |
| ML-194 | P1 · 11/1、34/1–2 ratio 起点、成本时间线与构造预算解释不足 | **已关闭·固定 `54fb356f`（含 `41fbd0d8`）** | Ch.11 Step 1、Ch.34 Steps 1／2 及各自相邻接缝均 scoped GO：每步 12/12、24/24、0＋0 洞。Ch.11 讲清 ratio 从 `0.999975` 而非 1 开始；Ch.34 先给 `24,000 → +3,000×120 → 384,000 → 去 96,000 → 24,000 不动＋264,000 后移`，再读 `360,000` 与 `384,000 × 75% − 24,000 = 264,000`，首轮前说明构造的 24,000-token system prompt／tool guide 并定义 window。全部标为构造例。35 entries、123 stage＋24 deep states、88 transitions、failures=[]，负控可检出。不扩其他步、后续提交或全章。证据 `state/coord-1216-0500-review/fixed-review.md`。 | 2026-12-16 |
| ML-195 | P1 · 5 并行工具调用的理想重叠容易被读成 server 实测 | **已关闭·固定 `5940e4d3` 协调复审** | Ch.22 Step 1 与相邻接缝 **12/12、24/24、0＋0 洞 scoped GO**：`200 ms serial · 120 ms overlapped` 与 `A add(2,3)=120 ms、B multiply(4,5)=80 ms` 始终标为构造时长，图只证明理想重叠模型，不推出真实 server 延迟、吞吐或成功结果。固定审计 **38 entries、110 stage（含 6 reduced）＋16 deep states、72 visible-state checks、failures=[]**，不扩其他步、后续提交或全章。证据 `state/coord-1216-0900-review/k2/report.json`。 | 2026-12-16 |
| ML-196 | P1 · 42／43 grammar cache、导航与部署边界未闭合 | 关闭·固定 `cbe31171` 复审通过 | 区分 grammar mask 构建、cache miss／hit 与实际 token 选择；补共享 ready-aware 导航和部署事实的来源边界，不能把页面顺序当服务拓扑或实测部署。 |
| ML-197 | P1 · 41／44 stale、传输完成和服务 ready 被压成同一状态 | 有效·组件与章节源码复核；候选 28、29 | stale rollout、权重同步和分布式服务沿用同一对象；分别落点 stale 的版本差距、传输完成和服务 ready，不合并成「同步完成」一个状态。 |
| ML-198 | P1 · 30/8 手机舞台、caption 与步进控制形成纵向阅读断裂 | **已关闭·固定 `e0ca06d1`** | Step 8 及 Step 7→8→9 接缝 scoped GO：12/12、24/24、0＋0 洞。18 entries、58 stage states、40/40 机制检查、failures=[]；手机 controls 最大底边 **843.4375 < 844**，此前纵向阅读断裂已消失。证据 `state/coord-1214-1627-review/ml198-audit.log`。 |
| ML-199 | P1 · 34/1–2 KV 与 prefill 在定义前承担结论 | 有效·固定 `1dfc6b4e` transcript 本地复核；`ml-sys-1214-2340` 候选 2 | 首屏先解释 KV 是每个 token 的 key／value vectors、cache 存它们、prefill 为没有有效缓存对的 token 计算 KV，再使用 re-prefill 与成本公式。 |
| ML-200 | P1 · 34/5 RoPE 只有符号断言，K 失效与 K/V 整对重写未分清 | 有效·固定 `1dfc6b4e` 组件、transcript 与 deep 本地复核；候选 3、4 合并 | 用明标构造的 2D 例演 `k_tool=(1,0)`、每 position 45°、`q·K(p2)=0`、误用 `K(p4)=−1`；区分 RoPE 前的 key projection 与旋转后的缓存 key。说明 RoPE 改 K 不改 V，但 prefill 以 K/V pair 产生并存储，position 移位后整对重写，不声称 V 被 RoPE 改坏。 |
| ML-201 | P1 · 34/6 storage address 与 token position 混为同一 position | 有效·固定 `1dfc6b4e` transcript 本地复核；候选 5 | 画出 `p2 request → cache slot labelled K_tool(p4)` 的错配；明确 storage address 是字节存放处，token position 是 RoPE 使用的 p，换内存槽不会把 `K_tool(p4)` 变成 `K_tool(p2)`。 |
| ML-202 | P1 · 47/2 指向不存在的 Step 3，计划六步实际只有两步 | **已关闭·固定 `440cd1df69` Steps 1–6 已审范围** | Step 6 与 Step 5→6 接缝 scoped GO：12/12、24/24、0＋0 洞；Steps 1–5 此前已审通过。A/B 路径与 SFA/SFB 额外复制到 TMEM 均有 pinned 来源，13 entries、68 stage＋8 deep states、failures=[]。不扩更晚 `41d3cb48c5`、其他章或全章，Ch.47 保持 ready:false。证据 `state/coord-1219-0230-review/fixed-review.md`。 |
| ML-203 | P1 · 34/1 不裁剪的 32 轮对照与窗口上限不能同时执行 | 有效·固定 `1dfc6b4e` transcript 本地复核；候选 7 | 改成 `PREVIOUS 32 ROUNDS · BEFORE THIS TRIM` 与 `NEXT 32 ROUNDS · AFTER THIS TRIM`，说明上一轮在窗口满前、下一轮从一次裁剪后开始；不保留无法执行的无限窗口 baseline。 |
| ML-204 | P1 · 34/3–4 三段布局、96,000 四种角色和卡片身份未同框 | 有效·固定 `1dfc6b4e` transcript 本地复核；候选 9、10 合并 | 同尺度画 BEFORE `[24,000 | 96,000 | 264,000]` 与 AFTER `[24,000 不动 | 264,000 后移 | 96,000 空闲]`，区分 CUT_OLD／FREE／NEXT_NEW／PREVIOUS_NEW；卡内只放 token 内容，卡下写 position，解释 SYS、A、tool、answer 与 `pN`。 |
| ML-205 | P1 · 34 标题 KV prefix 与正文 shifted suffix 指向相反 | 有效·固定 `1dfc6b4e` chapters 与 transcript 本地复核；候选 11 | 标题改为 `When a middle trim shifts the KV suffix`，中文改为「中间裁剪后，为什么后缀 KV 要重算」；若保留现标题，首屏必须定义 cache 前段与 token 前缀的区别。 |
| ML-206 | P1 · 47/1 只揭示三代路径标签，没有 A/B/C/D 值沿数据路径移动 | 有效·固定 `1dfc6b4e` 组件与 deep 本地复核；候选 15 | 固定同一 `A0,B0,C0`：Ampere registers→instruction→D0 registers；Hopper B 从 SMEM、A 从 register/SMEM、C/D 留 registers；Blackwell A/B 从 SMEM、C/D→TMEM，最后 D→registers。 |
| ML-207 | P1 · 41/2 计划要求 legacy／v2 对照，舞台只画 legacy | 有效·固定 `1dfc6b4e` plan、transcript 与 deep 本地复核；候选 16 | 同布局比较 legacy table→`weight_loader` 与 v2 `LlamaAttention.load_weights`→`STANDARD_QKV_MAPPING`→`StackedParamsDispatch.try_load`，两栏落到同一 Q/K/V 行区间；`weight_loader_v2` 内部按计划不展开。 |
| ML-208 | P1 · 48 Blackwell `tcgen05.mma` 计划主线整章缺席 | 有效·固定 `1dfc6b4e` plan 与 roster 本地复核；候选 17；`ml-sys-1216-2326` 候选 7 补入；`41d3cb48c5` Steps 1–2 scoped GO | Ch.48 Step 1 的 K 分片累计与 Step 2 的单线程发起／完成等待及 Step 1→2 接缝已通过固定复审；finding 保持开放，不扩其他步或全章，Ch.48 保持 `ready:false`。继续用同一 `D=A×B+C` 补 `cta_group::1/2`、TLane/TCol 映射和 scale-factor／block-scaled 的具体覆盖；不把 Ch.47 或已审两步算作全章完成。证据 `state/coord-1219-0340-review/fixed-review.md`。 补充（ml-sys-1218-2248 enable-input-d）：补两组独立运行：slice 1 `enable-input-d=0`、旧 999 条输入 unread；slice 2 `enable-input-d=1`、`32+192=224`。保持运行条件与计数分母可复核。 | 2026-12-17；2026-12-19 对账 |
| ML-209 | P1 · 21/6→22/1 中文手机图、caption 与 controls 纵向阅读断裂 | **已关闭·固定 `783cb930`** | Ch.21 Step 6、Ch.22 Step 1 及两章相邻接缝各 scoped GO（12/12、24/24、0 内容洞、0 最终显示洞）；caption、controls 与下一章入口恢复正确纵向顺序，中文 390 px controls 最大底边 840.640625 < 844。固定 build 137 页、目标门与 transcript 双跑同 SHA 通过；协调审计 38 entries、110 stage＋6 reduced＋16 deep states、72/72 visible-state checks、failures=[]。ML-185 的内容接缝子项保持关闭，不扩全章。证据 `state/coord-1215-1420-review/fixed-review.md`、`ml209-audit/`。 |
| ML-210 | P2 · 33/2 中文手机舞台、caption 与 controls 纵向阅读断裂 | 有效·固定 `c39c299f` 协调复审 | 中文 390×844 Step 2 的 `captionTop=1203.0625`、`controlsBottom=1401.234375`、`documentHeight=1453`，读者不能在首屏按图→caption→控制顺序阅读。压缩纵向布局，不靠缩小文字过关。Step 2 scoped NO-GO；Step 7 与 ML-188 机制子项已通过。证据 `state/coord-1215-1600-review/screenshots/ml33-s2-zh-390-phone.png`。 | 2026-12-15 |
| ML-211 | P1 · 36/1 问题地图与核心计数器首现解释不足 | **已关闭·固定 `b769f4b4` Step 1 与 Step 1→2 接缝 scoped GO** | 章首地图、`A accepted`／`R running`／`E enqueued` 与 `B／C／eta` 首现白话均已补齐；8 个已准入任务占 `C=12` 中 8 格后剩 4 格，Step 2 区分 `max_queue_size` 与 `C=10`。只承诺准入工作量上界，不推断训练损坏或最佳 `eta`。定点 **12/12、24/24、0＋0 洞**；审计 **42 stage entries、336 stage states、0 deep entries、failures=[]**。不扩 Steps 3–7、ML-212～216 或全章。证据 `state/coord-1216-2040-review/fixed-review.md`、`k2-audit/report-coord-steps12.json`。 | 2026-12-16 |
| ML-212 | P1 · 36/2→4 t12、accepted 与 pending results 集合账断裂 | **已关闭·固定 `61cc9b13 d9bab9ba fa29d1fd` Steps 2–4 scoped GO** | Steps 2–4 与相邻接缝各 12/12、24/24、0＋0 洞；t12 拒绝并返回 None、t13 补入、`11 results=10 accepted+t12 None`、pending 11→7 与 oldest-first／selected-only shuffle 职责均闭合。不扩 Steps 1／5–7、后续提交或全章。证据 `state/coord-1217-0531-review/fixed-review.md`。 | 2026-12-17 |
| ML-213 | P2 · 36/1 同屏 capacity=10 与 capacity=4 缺时间锚点 | 有效·`ml-sys-1215-2159` 候选 3 | 将左栏标为 `EMPTY MANAGER · before t1–t8`，右栏标为 `PICTURED STATE · after t1–t8`，分别代入 `min(10,12)=10` 与 `min(7,4)=4`，避免读成同一时刻的两个容量。 | 2026-12-16 |
| ML-214 | P1 · 36/5 update_weights、set_version 与 resume 时序合并 | **已关闭·固定 `f552f493` Step 5 scoped GO** | Step 5 与相邻接缝 12/12、24/24、0＋0 洞；`update_weights` 后仍 v0、`set_version(1)` 只提高累计额度、`resume` 才重新开放提交，t11／t13 完成和第一次 direct wait 的 consumption／pending 11→7 均已分清。不扩其他步、后续提交或全章。证据 `state/coord-1217-0531-review/fixed-review.md`。 | 2026-12-17 |
| ML-215 | P1 · 36/7 构造 trace 的版本年龄未闭环 | **已关闭·固定 `37f68f27` Step 7 scoped GO** | 第二次 direct wait 消费 4 份后保留 `A=16`；version 2 把累计额度从 16 提到 20、空出 4 格。构造 trace 为 `t1–t4:0:0:0|t5–t8:0:1:1|t9:0:2:2`，只解释本例，不证明一般 staleness。12/12、24/24、0＋0 洞，不扩其他步或全章。证据 `state/coord-1216-2150-review/fixed-review.md`、`state/coord-1216-2310-review/`。 | 2026-12-16 |
| ML-216 | P2 · 36/1 allowance、stale、capacity、slot 与 rank 术语未绑定 | 有效·`ml-sys-1215-2159` 候选 11 | 将 `L(v)` 定义为累计版本额度、`stale=L(v)−(A+R)` 为剩余版本额度、`capacity=min(run,stale)`，一个 slot 是一个容量单位；说明本例只有一个 data-parallel rank 和一个 manager，不把 capacity 无条件等同于 stale。 | 2026-12-16 |
| ML-217 | P1 · 37/1 旧 token 的版本时间线与问题动机缺失 | **已关闭·固定 `981bc0d4` Step 1 与 Step 1→2 接缝 scoped GO** | 五格顺序已连为 `v0 生成并记录 → 旧结果等待与复用 → v1 参照重算 → v2 当前前向与 loss → 更新、广播与版本发布`；`update_weights`、`actor.set_version(3)`、`rollout.set_version(3)` 分开呈现，v3 不给本步 x 打分。12/12、24/24、0＋0 洞；24 stage entries、88 stage states、8 deep states、failures=[]。不扩 Steps 2–6、后续提交或全章。证据 `state/coord-1217-0020-review/fixed-review.md`。 | 2026-12-17 |
| ML-218 | P1 · 37/1→3 reward 到 advantage 的数值链与回指断裂 | 有效·源码复核；ml-sys-1216-0514 候选 2 | `transcript/ml-sys/37-off-policy-loss.md:37,79-96` 直接出现 `A=±2`，且 `OffPolicyLoss.svelte:154` 错指只演 signed loss 的 Ch.8 Step 4。用同一 prompt 的 `reward=[1,0]→expectation=0.5→advantage=[+0.5,−0.5]` 建立来源，说明 response 内 token 继承优势、`±2` 只是手算教学值及优势正负对概率方向的作用；回指改到 Ch.6 Step 5 与定义所在的 Ch.19 Step 1；不继承报告读者评分、P0 或未核视觉结论。 | 2026-12-16 |
| ML-219 | P1 · 37/2→4 缺 w×r 恒等式、完整默认 loss 与只裁 r 的解释 | 有效·源码复核；ml-sys-1216-0514 候选 3 | `transcript/ml-sys/37-off-policy-loss.md:49-66,112-125` 与 `src/deep/ml-sys-37-off-policy-loss.en.md:45-60` 分开给 w、r 和乘法，未连成因果。补 `w×r=(0.50/0.25)×(0.75/0.50)=3.00` 及默认总式 `ℓ=2×max(−3.00,−2.40)=−4.80`；说明 w 校正 v0 样本与 v1 参照的分布差、r 衡量当前策略相对 v1 的距离，实现只裁 r，w 由独立 cap 处理，直接裁 `w×r` 是另一种算法；不继承报告读者评分、P0 或未核视觉结论。 | 2026-12-16 |
| ML-220 | P1 · 37/3 clip 区间、raw 候选与 max 方向未闭合 | 有效·源码复核；ml-sys-1216-0514 候选 4 | `transcript/ml-sys/37-off-policy-loss.md:71-98` 让 `allowed [0.80,1.20]` 与 raw 胜出看似矛盾。明确只有 clip 候选受 `[1−ε,1+ε]` 限制、raw 仍保留原 r；解释训练最小化 loss 时 `max(−Ar,−A clip(r))` 等价于原目标中的保守选择，并分别演 `A>0` 选 clipped、`A<0` 选 raw 的方向，说明 raw 胜出不违反区间；不继承报告读者评分、P0 或未核视觉结论。 | 2026-12-16 |
| ML-221 | P1 · 37/3→4 A 同时表示 advantage 与 token，t2 输入藏在 deep | 有效·源码复核；ml-sys-1216-0514 候选 5 | `transcript/ml-sys/37-off-policy-loss.md:87-96,109-116` 复用 A 表示两种对象，t2 的 `loss=−1、w=1` 输入只在 `src/deep/ml-sys-37-off-policy-loss.en.md:118-124`。token 改为 `t1/t2`、advantage 统一写 `a`，台上补齐 `t2: p_prox=p_behave=0.40、w2=1、r2=1、a2=+1、ℓ2=−1.00`，再由这些输入推出 default/cap 两栏；不继承报告读者评分、P0 或未核视觉结论。 | 2026-12-16 |
| ML-222 | P1 · 37/4 cap 硬过滤、valid mask 与原分母效果未讲清 | **已关闭·固定 `a49621d802`** | Step 4 与 Step 3→4→5 接缝 scoped GO：12/12、24/24、0＋0 洞。valid mask、cap 硬过滤、原分母 `−0.50` 与反事实 `−1.00` 均已讲清，幸存项不重新归一化，未补未实测的稳定性结论。48 entries、112 stage＋16 deep states、failures=[]。证据 `state/coord-1217-0640-review/fixed-review.md`。 | 2026-12-16 |
| ML-223 | P1 · 37/5 sequence 单位与两种聚合依据未定义 | **已关闭·固定 `a49621d802`** | Step 5 与 Step 4→5→6 接缝 scoped GO：12/12、24/24、0＋0 洞。sequence 明指生成 token、不含 prompt，两种聚合公式和 token `−1.70`／sequence `−1.80` 对照完整，未声称未实测的优劣。证据 `state/coord-1217-0640-review/fixed-review.md`。 | 2026-12-16 |
| ML-224 | P1 · 37/6 log-linear 换例、alpha 版本含义与近似代价未闭合 | **已关闭·固定 `020300a461` Step 6 与 Step 5→6 接缝 scoped GO** | 同一个 x 的通用 α 插值、精确／近似 loss 与 `+0.6431` 非零代价完整，v1 forward `1→0` 不编省时比例。12/12、24/24、0＋0 洞；审计 24 stage entries／56 states、8 chain entries／24 states、8 deep entries、failures=[]。不扩其他步、后续提交或全章。证据 `state/coord-1217-0900-review/fixed-review.md`。 | 2026-12-17 |
| ML-225 | P1 · 37/6 r=0.7788 未继续计算 clip 与最终 loss | **已关闭·固定 `020300a461` Step 6 与 Step 5→6 接缝 scoped GO** | 独立构造的 `r=w=0.7788` 已继续算 `clip=0.80 → max(−1.5576,−1.6000)=−1.5576 → ×0.7788=−1.2131`，不与原 x 混用。12/12、24/24、0＋0 洞；与 ML-224 共用 24 stage entries／56 states、8 chain entries／24 states、8 deep entries、failures=[]。不扩其他步、后续提交或全章。证据 `state/coord-1217-0900-review/fixed-review.md`。 | 2026-12-17 |
| ML-226 | P1 · 19/2 文案与右到左递推方向相反 | 有效·源码复核；ml-sys-1216-0514 候选 29 | `ChunkScanGae.svelte:143-172` 实际按 `A3→A2→A1→A0`，`src/deep/ml-sys-19-chunk-scan-gae.en.md:38-48` 也写 right-hand result first，台上 `no later token can start earlier` 却表达相反先后。改为 `the right-hand advantage finishes first; an earlier position cannot finalize until the advantage on its right exists`，中文写「先算完右边的优势分，才能算左边」，并加相位顺序断言防止再次反向；不继承报告读者评分、P0 或未核视觉结论。 | 2026-12-16 |
| ML-228 | P1 · 39/1／2／4 构造数据与筛选规则不能复算 | **已关闭·固定 `f9091b5780` Steps 1／2／4 scoped GO** | 三步与相邻接缝各 12/12、24/24、0＋0 洞；32 entries、108 stage states、24 deep states、failures=[]。构造 A–F、B,E→B,D、未检查行无 DatasetRow／replay 均闭合；不扩 Step 3／5、后续提交或全章。证据 `state/coord-1217-1010-review/fixed-review.md`。 | 2026-12-17 |
| ML-229 | P1 · 39/3／5 `88` 与 `410` 的指标账未闭合 | **已关闭·固定 `a9af35009a` Steps 3／5 scoped GO** | `88` 明确对应哪个 numerator、哪些 output 被计入、为何分母／wall time 不变；把输入构造、覆盖输出和最终吞吐结论连成同一算式，不把 `88→410` 当魔法数字。候选 2／4／8／11／16／18／38。 | 2026-12-17 |
| ML-230 | P1 · 39/1 原始样本字段到 canonical fields 的映射缺失 | **已关闭·固定 `99312472f3` Step 1 与 Step 1→2 接缝 scoped GO** | 公开 ShareGPT `QWJhYvA_0` 的 12 条消息与只取第一对、丢弃原始 ID 已对应；构造例保持 74／96，`raw-A`–`raw-F` 为教学身份，自然选择 B,E=15、覆盖选择 B,D=18。12/12、24/24、0＋0 洞；production preview 审计 8 entries、28 stage＋8 deep states、failures=[]。dev phase-0 异常未解释，但不据此否决固定产物；`74909128cd` 对照不形成本 verdict。不扩其他步、后续提交或全章。证据 `state/coord-1217-1320-review/fixed-review.md`。 | 2026-12-17 |
| ML-231 | P1 · 39/3 tokenizer 与 `trust_remote_code` 实际入口不清 | 有效·ml-sys-1216-1348 独立 intake | 指出代码入口、加载对象、信任边界和失败分支；说明为什么本例需要／不需要该开关，不能让 deep 与舞台讲不同路径。候选 12／19／20／37。 | 2026-12-17 |
| ML-232 | P1 · 39/6 cache key 与复用边界未上演 | **已关闭·固定 `74909128cd` Step 6 与 Step 5→6→Ch.40 接缝 scoped GO** | 已区分 GSP pickle 数据行磁盘缓存与 `get_available_tokens` 单项内存缓存；K5 由设置和 tokenizer 类型组成，model 名、行内容、GSP ratio 和多轮均不在 key，K6 改输出后才重建。同类型不同 model ID 的旧行风险与损坏文件不自动重建已说明，章末 warmup W 接缝闭合。12/12、24/24、0＋0 洞；16 entries、52 stage＋8 deep states、failures=[]。不扩其他步、后续提交或全章。证据 `state/coord-1217-1320-review/fixed-review.md`。 | 2026-12-17 |
| ML-233 | P1 · 40/1–4 汇总先于完整 fixture，B–D 原始记录与两种 24 撞名 | 有效·固定 `514b7e8c6c` Step 1 scoped GO；Step 3 仍开放 | Step 1 与相邻接缝 12/12、24/24、0＋0 洞，完整 fixture 先于合计，W 与 A–D 的两种 24 已分开；12 stage entries、42 stage states、8 deep states、failures=[]。Step 3 仍须补 B–D 流事件：input 均 16、output `[8,3,8,5]`、start `[20,500,1060,1500]`、first text `[120,700,1180,1580]`、done `[340,1120,1420,1840]`，让读者自行推出间隔。不扩其他步、后续提交或全章。证据 `state/coord-1217-2230-review/fixed-review.md`。 | 2026-12-17 |
| ML-234 | P1 · 40/2 正式 2.000 s 墙钟窗口与误停表对照不清 | 有效·`ml-sys-1216-2326` 候选 2 源码复核 | 说明 `1,840 + 60 + 100 = 2,000 ms` 是包含 gather 后收尾的客户端 benchmark 墙钟窗口，不是纯服务器生成时间；同屏标「对照，不是另一份报告」，给误在 gather 停表时 request/input/output/total throughput 从 `2／32／12／44` 变为 `2.17／34.78／13.04／47.83`，正式分母仍为 2.000 s。 | 2026-12-17 |
| ML-235 | P1 · 40/3 `[20,20,20]` 把分配样本误读成独立实测 | 有效·`ml-sys-1216-2326` 候选 3 源码复核 | 在 180 ms 事件旁画三个 token 共用同一到达时刻；说明流事件只给累计 `completion_tokens`，客户端看不到逐 token 独立时刻，均分只是分配样本。样本列改为 `ASSIGNED ITL SAMPLES`，保留一个事件带多 token 的机制。 | 2026-12-17 |
| ML-236 | P1 · 40/3–4 pooled／响应等权与是否含 `[DONE]` 尾段两个变化混在一起 | 有效·`ml-sys-1216-2326` 候选 4 源码复核 | 用 2×2 同尺度对照：pooled 不含／含尾段为 `45／57 ms`；响应等权不含尾段为 `(200/7+300/2+200/7+200/4)/4=64.29 ms`，含尾段为 `85.18 ms`。标明 57 与 64.29 是解释用反事实，不是新增 SGLang 指标。 | 2026-12-17 |
| ML-237 | P1 · 40/1、5 章首口径动机与章末完整教学报告缺席 | 有效·`ml-sys-1216-2326` 候选 5 源码复核 | 开头先讲 warmup、计时窗口和平均方式会改变同一批响应的报告数字；末步放可独立阅读的摘要报告，含 `2.000 s、4、64、24、88、45 ms、85.18 ms` 与四种速率。解释 output throughput 看生成速度、total throughput 是 input+output 的报告口径，结尾明确构造值不是模型性能。 | 2026-12-17 |
| ML-238 | P1 · 19/4、6 Chunk-Scan 缺共享矩阵对象与复杂度收尾 | 有效·`ml-sys-1216-2326` 候选 6 源码复核 | Step 4 用两个 chunk 共享的一张 4×4 上三角 W 演 `[[1,2,3,4],[5,6,7,8]] @ Wᵀ → [[3.25,4.5,5,4],[10.75,11.5,11,8]]`，注明不是 8×8 全序列矩阵、也不是每 chunk 各存一份；Step 6 同屏补时间 `O(TC)`、空间 `O(T+C²)`，并接 Ch.20 Step 6 的 `deltas_flat @ M`。 | 2026-12-17 |
| ML-239 | P1 · 26/6 四张预写卡不演 parser 状态迁移，中文手机阅读纵向断裂 | 有效·`ml-sys-1216-2326` 候选 8＋9 合并；组件、DOM 几何与实图复核 | 改成一条持续记录：`empty,u=0,next )=reject → (,u=1,accept → ((,u=2,accept → ((),u=1,accept → (()),u=0,reject`，每次只收一个字符并原位更新 u；独立 `()` 另开记录。当前 `ConstraintDecoding.svelte:60` 的 `phoneH:820` 与四卡布局使中文 390×844 的 caption top **1203.0625**、controls bottom **1401.234375**、document height **1453**；采用同一更新记录压缩纵向布局，360／390／430 px 均保留图→caption→controls 首屏顺序，不靠缩字过关。 | 2026-12-17 |
| ML-240 | P1 · 19/6→20/8 GAE advantages 没有 actor loss 消费者 | 有效·固定 `1b2ff65dee` Ch.19 Step 6→Ch.20 Step 8 scoped GO；finding 保持开放 | Ch.19 Step 6、Ch.20 Step 8 与相邻接缝各 12/12、24/24、0＋0 洞：`8/8 advantages → 同类型 actor loss 接口 → gradient → weight update` 已闭合，并注明是新增消费者示意，GAE 相同不等于完整训练结果相同。10 entries、80 stage＋16 deep states、failures=[]。本 verdict 不关闭 finding，不扩其他步、后续 `245b1a79c6` 或全章。证据 `state/coord-1217-1541-review/fixed-review.md`。 | 2026-12-17 |
| ML-241 | P1 · 32/5 router 三张映射表没有副本定位消费链 | 有效·`ml-sys-1216-2326` 候选 14 源码复核 | 加 E10 消费链：`router 选 E10 replica 1 → logcnt=2 证明 r=1 合法 → log2phy[E10,1]=10 → GPU5 physical slot 10 → phy2log[10]=E10 → dispatch`；dispatch 另画 E10 构造例，若引用 Ch.29 Step 3，注明同类型接口对照而非同一请求。 | 2026-12-17 |
| ML-242 | P1 · 44/2 cell 43 fragment 算式没有指令消费者便跳到 GPU mesh | **已关闭·固定 `5f62a0f28d` Ch.44 Step 2 与相邻接缝 scoped GO** | `21@laneid + 1@reg` 后已讲清 `m8n8 operand fragment` 只由 owner lane 在自己的 local slot 读取；没有暗示执行指令，随后交给 Step 3 的 replication copies 与 offset 移动。12/12、24/24、0＋0 洞；16 entries、100 stage＋8 deep states、failures=[]，minFont=10.08，maxPhoneControlsBottom=843.734375。不扩其他步、后续提交或全章。证据 `state/coord-1218-0050-review/fixed-review.md`。 | 2026-12-18 |

ML 13 定点返工单独验收：**本章 GO，R1–R5 80/80、非视觉原项 160/160、机制 R6 16/16、原 #4/#5 32/32、原十二项 192/192、当前未决内容洞 0。** `796c714` 已恢复两个 dictionary 对 `input_ids`、`attention_mask` 的排除和 Step 3 独立 token 记录；协调人读取 `c8fb266` 的 Step 4 实图确认。`c8fb266` 后，默认采集两次和 `WAIT=1` 均与 pinned **1808 词**逐字一致，SHA-256 都是 `fab2cb4f…e221473ba`；8 步 readability 和 `deep-check 13` 通过。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-ml13-fbb434a/.bot/out/coord/`。`45a9670` 报告新增“只在深入讲解解释”的说法与当前组件桌面 `:141`、手机 `:155` 的 `D0/D1 exclude input_ids, attention_mask` 不符，不采用该作者自评。这只关闭本章返工，ML-20 和其他章 P0 仍开放。

### 十提交复审：ML 03–09 `efcb858…f358bbf`

- [x] [k2] `efcb858 af6a574 79621bf 8230852 331e391 d56e4a4 540bd0d 6a8fc3d a1fbf43 f358bbf` 已按固定 `f358bbffb23b66c1df4caff7341db7cee1154bcc` 完成主线程冷读、目标源码与逐相审查、硬门、双语 deep、范围对照和实图复审；证据写入后只删除最早这一行队列。后续 ML 10／12 与等待记录不继承本 verdict。

结论：**本轮动画、AVG 事实与呈现范围 GO。** ML-04～ML-10 和 ML-14 关闭；ML-16／17／23／25／26／27／29／31／32／35／37／38 等独立内容、接缝或 preview 项保持开放，不把七章标成无未决项的 `complete-under-EVAL`。

| 章 | R1–R5 /10×步 | 机制 R6 /2×步 | 原十个非视觉项 | 原 #4/#5 | 原十二项 |
|---|---:|---:|---:|---:|---:|
| 03 | 60/60 | 12/12 | 120/120 | 24/24 | 144/144 |
| 04 | 70/70 | 14/14 | 140/140 | 28/28 | 168/168 |
| 05 | 70/70 | 14/14 | 140/140 | 28/28 | 168/168 |
| 06 | 80/80 | 16/16 | 160/160 | 32/32 | 192/192 |
| 07 | 80/80 | 16/16 | 160/160 | 32/32 | 192/192 |
| 08 | 60/60 | 12/12 | 120/120 | 24/24 | 144/144 |
| 09 | 80/80 | 16/16 | 160/160 | 32/32 | 192/192 |
| **合计** | **500/500** | **100/100** | **1000/1000** | **200/200** | **1200/1200** |

- 固定快照 60 页 `build`、七章 transcript／readability／deep-check／zh-check、英中三宽度 mobile、中文逐步字号门和目标 diff check 均通过。七章默认 transcript 重采与 pinned、重复采集逐字一致，词数依次 **1316、1204、1406、1475、1948、1738、1945**。ML 04 第二次默认采集首次遇到脚本 `unsettled top-level await`，未把该次 exit 13 记为通过；立即重跑及重复采集均与 pinned 一致。
- 协调审计保留 **512 张原始 PNG**：**412 个普通状态 + 100 个 deep**。counter／hydration 身份失败、小字、SVG 出界、文字重叠、页面横溢和 deep 展开／KaTeX／raw math 失败均为 **0**，最低 **10.005787037037038 CSS px**。主线程读完 **28 张**英中 phase／deep 接触表及 ML 08 Step 4 双语单图；本轮未发现新增视觉或 cold-read 洞。
- ML-14 独立核到 pinned slime `55e41ff`：`loss *= dp_size/global_batch_size`，FSDP2 `reduce_dtype=torch.float32`；PyTorch `v2.8.0` 在该默认路径返回 `predivide=None`、`postdivide=None`、`ReduceOp.AVG`。因此 `R/B × 1/R = 1/B`；`R=2、B=8、梯度 2/6` 得到预缩放 `0.5/1.5`、AVG `1`，与全批均值一致。未把 reduce-scatter 的名称当成 SUM 证据。
- 独立只读 source audit 已完成为 **PASS**：七章未发现事实矛盾、stage／deep 错位或机制相位回退，支持关闭 ML-04～10／14；该审计不重跑 build、截图或 GPU，也不关闭其他 findings。
- 相对固定基线，改动只在 ML 03–09 组件、ML 04／08 对应 deep、ML 08 页面说明、transcript 和评分记录；第 1 本受保护英文路径无 diff。`docs/z2s-map.md` 仍把 ML 04／05／09 标为特定主题的规划覆盖，不用这些章冒充通用 GPU、部署或量化课程已经完成；本轮不新增范围 finding，既有接缝和深度项也不靠字数关闭。
- 证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-ml03-09-f358.ZQ3dyf/repo/.bot/out/coord/`；代表图 `contact/ml8-phases-en.png`。未跑真实训练、SGLang／CUDA、GPU benchmark、故障注入、reduced-motion 动态切换或主人最终视觉与产品验收。

### 九提交复审：Omni 14 `584f99d…968eb98`

- [x] [k1] `968eb98 25553d6 dce37ea a086e57 68ef3b7 5187280 728802d b6b8f6f 584f99d` 已按固定 `968eb98a25313ec1a3d363c7d53d3d73e8cffc42` 完成主线程冷读、目标源码与逐相审查、硬门、双语 deep、upstream 对照和实图复审；证据写入后只删除这一行队列。目标教程 diff 只有 `SlowReaderBackpressure.svelte`，交错 ML 08 提交与后续 Omni 14 树不纳入本 verdict。

结论：**桌面字号返工 GO，完整 EVAL 仍 NO-GO。** Omni-02 只关闭第 14 章部分；返工前 Step 2 的 **7.59 CSS px** 阻塞已解除。既有 **Omni-37** 保持开放：Step 7 deep 的 `partial_audio=true`、`action=discard` 仍未进入舞台，也未明确标成图外协议；按同一口径，Step 7 原 #4 为 **1/2**。这不是本轮新增回归，新增 finding 为 **0**。

| 范围 | R1–R5 | 机制 R6 | 原十个非视觉项 | 原 #4/#5 | 原十二项 |
|---|---:|---:|---:|---:|---:|
| Steps 1–6、8 | 70/70 | 14/14 | 140/140 | 28/28 | 168/168 |
| Step 7 | 10/10 | 2/2 | 20/20 | 3/4 | 23/24 |
| **全章** | **80/80** | **16/16** | **160/160** | **31/32** | **191/192** |

- 固定快照 60 页 build、八步 readability、`deep-check 14`、`zh-check`、英中全章及中文逐步 360/390/430 px mobile 全过。transcript 连续两次与 pinned 逐字一致，**2302 词**，SHA-256 `070b24bc84a94f1c76e362db7d4f3f16e0b49b9ba1f95876f3dc98e897c458ba`。
- 英中桌面各 **34 相位、26 个相邻转变、24 个机制签名变化、8/8 个机制步**；最低英文 **10.326**、中文 **11.574 CSS px**，均在 Step 8 Phase 4，重叠和 SVG 出界均为 **0**。双语 deep 共 **16 张**，展开身份、counter、页面横溢和 KaTeX error 均通过。
- 双语三宽度八步末相共 **48 张手机图**全部通过 hydration、counter、final phase、deep 关闭和页面横溢断言，失败为 **0**；主线程读完六张语言×宽度接触表，以及英中八步末相桌面图、选定中间相和双语 deep 实图，未见新增碰撞、裁切或出界。逐步冷读均能复述本步机制，未发现新的事实、算术、接缝或中文问题；Omni-37 是唯一剩余内容／呈现洞。中文 mobile 初次脚本报错后已修正采集路径并重跑全章和八步，未记为教程 finding。
- upstream 无 backpressure 同章；同类 Ch.20 为 **1935 词**，本章 **2302 词**，held phases、RAF 与 LoopProgress 标尺相当。剩余明确差距只有 Omni-37 的 SSE 字段未进入舞台，不以字数抵消。
- 证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-omni14-968.b4lHYR/repo/.bot/out/coord/`，终审 `final-adjudication.md`。独立 explorer 因 API key 失败未计证据；未跑真实连接、模型、GPU、音频质量、故障注入、全站回归、reduced-motion 动态切换或主人最终验收。

### 单提交复核：Omni 11／14 `04665c2`

- [x] [k1] `04665c2481b8c41af7e997c7b1905675fc1a43ec` 已独立核对固定 Git 对象，只删除对应的一条队列。parent diff 只新增两份逐相 JSON 并修改 `.bot/out/report.md`；Omni 11 的组件、MDX、双语 deep、transcript、评分卡和审计脚本与固定 `e71ab01`，Omni 14 的对应对象与固定 `5c5f749` 逐项同 ID。`git diff --check` 通过，第 1 本受保护英文路径无 diff。
- 结论：**report-only 复核，新增 finding 0，不另评分。** Omni 11 固定 `e71ab01` 继续 **NO-GO**：R1–R5 **80/80**、机制 R6 **16/16**、原十个非视觉项 **158/160**、原 #4/#5 **31/32**、原十二项 **189/192**；Omni-22／33／45 保持开放。Omni 14 桌面字号返工继续 **GO**，完整 EVAL 继续 **NO-GO**：**80/80、16/16、160/160、31/32、191/192**；Omni-37 保持开放。合并开放仍为 **P0 13 / P1 22 / P2 16**。后续 `d222476`／`287f946`／`676b6d4` 等修复不在本提交内，不继承此 verdict。
- 独立解析通过：Omni 11 为 **40 个状态、32/32 个机制转变、40 个唯一机制签名**，最低 **10.506 CSS px**；Omni 14 为 **34 个状态、24/26 个机制签名变化、8/8 个机制步**，最低 **10.326 CSS px**。两章 counter、phase 身份均一致，重叠和 SVG 出界均为 **0**。与原报告相比，Omni 11 有 **35/40** 条签名相同，五条差异只在 Step 5 phase 1／2、Step 7 phase 0／1、Step 8 phase 0 的签名，其他状态身份、字号、转变和布局结论不变；Omni 14 **34/34** 条签名一致。两份 JSON 的 SHA-256 分别为 `680962fb…3bbc5e`、`bb25f24d…6ebb0e`，与作者报告相符。
- 本提交引用的 worktree 和新 PNG 已不存在，未把失效路径当视觉证据。主线程重读固定 `e71ab01` 的 Step 7 局部图和固定 `968eb98` 的 `omni14-en/s2-p3.png`，未见新增碰撞、裁切或出界；无教程 diff，因此未重跑整套硬门。upstream `ca3ed92` 的 Ch.20 为 **6 步／1935 词**，Omni 11／14 分别为 **8 步／2144 词**和 **8 步／2302 词**；厚度与逐相机制没有新增差距，既有 Omni-22／33／45 和 Omni-37 不靠字数关闭。未跑真实服务、模型、GPU、全站回归或主人最终验收。

### 单提交复核：Omni 11／14 `b707104`

- [x] [k1] `b70710443c40a0b20fdaaf8a3bffd78b0e9d41f8` 已独立核对固定 Git 对象，只删除对应的一条队列。parent diff 只新增两份逐相 JSON 并修改 `.bot/out/report.md`；Omni 11 的组件、MDX、双语 deep、transcript、评分卡与固定 `e71ab01`，Omni 14 的对应对象与固定 `5c5f749` 逐项同 ID，`git diff --check` 通过，第 1 本受保护英文路径无 diff。
- 结论：**report-only 复核，新增 finding 0，不另评分。** Omni 11 固定 `e71ab01` 继续 **NO-GO**：R1–R5 **80/80**、机制 R6 **16/16**、原十个非视觉项 **158/160**、原 #4/#5 **31/32**、原十二项 **189/192**；Omni-22／33／45 保持开放。Omni 14 桌面字号返工继续 **GO**，完整 EVAL 继续 **NO-GO**：**80/80、16/16、160/160、31/32、191/192**；Omni-37 保持开放。合并开放仍为 **P0 13 / P1 22 / P2 16**。后续 `d222476`／`287f946`／`676b6d4` 等修复不在本提交内，不继承此 verdict。
- 独立解析通过：Omni 11 为 **40 个状态、32/32 个机制转变**，最低 **10.506 CSS px**；Omni 14 为 **34 个状态、24/26 个机制签名变化、8/8 个机制步**，最低 **10.326 CSS px**。两章 counter 全部匹配，重叠和 SVG 出界均为 **0**。Omni 11 与原报告有 **34/40** 条签名相同，六条差异只涉及签名，step、phase、counter、字号、转变和布局结果一致；Omni 14 **34/34** 条签名一致。两份新 JSON 的 SHA-256 与报告记录相符。
- 本提交引用的 worktree 和新 PNG 已不存在，未把失效路径当视觉证据。主线程重读固定 `e71ab01` 的 Step 7 局部与 deep 接触表、固定 `968eb98` 的 `omni14-en/s2-p3.png`，未见新增碰撞、裁切或出界；无教程 diff，因此未重跑整套硬门。upstream `ca3ed92` 的 Ch.20 为 **6 步／1935 词**，Omni 11／14 分别为 **8 步／2144 词**和 **8 步／2302 词**；厚度与逐相机制没有新增差距，既有 Omni-22／33／45 和 Omni-37 不靠字数关闭。未跑真实服务、模型、GPU、全站回归或主人最终验收。

### 单提交复核：Omni 14 `5c5f749`

- [x] [k1] `5c5f749e707404c2fa7569c4db7e1c2fb29420ea` 已独立核对固定 Git 对象，只删除对应的一条队列。parent diff 只改 `.bot/out/report.md`、逐相审计脚本和 JSON；组件、MDX、双语 deep、transcript 与已审 `968eb98`／`6140cb9` 的 Git object ID 逐项相同，`git diff --check` 通过。固定树里交错的 ML 08／Voxt 11 改动不纳入本 verdict。
- 结论：**report-only 复核，新增 finding 0，不另评分。** 桌面字号返工继续 **GO**，完整 EVAL 继续 **NO-GO**：R1–R5 **80/80**、机制 R6 **16/16**、原十个非视觉项 **160/160**、原 #4/#5 **31/32**、原十二项 **191/192**。作者报告中的历史 **192/192** 与固定协调 verdict 冲突，不予采用；Omni-37 保持开放，合并开放仍为 **P0 13 / P1 22 / P2 16**。
- 审计脚本只把相位稳定等待从 550 ms 改为 750 ms；相对 `6140cb9`，JSON 除 base URL 和生成时间外逐字相同。独立解析确认 **34 个桌面相位、26 个相邻转变、24 个机制签名变化、8/8 个机制步**，最低 **10.326 CSS px**，文字重叠和 SVG 出界均为 **0**。
- 本提交引用的 worktree 和新 PNG 已不存在，未把失效路径当视觉证据。主线程重读固定 `968eb98` 的 `omni14-en/s2-p3.png` 与 `mobile/zh-360-sheet.png`，未见新增碰撞、裁切或出界；无教程 diff，因此未重跑整套硬门。upstream 仍为 `ca3ed92`，同类 Ch.20 对照及 Omni-37 差距不变。未跑真实服务、模型、GPU、全站回归或主人最终验收。

### 单提交复核：Omni 14 `6140cb9`

- [x] [k1] `6140cb9a4344ded195fc72a278e4aa20385d519f` 已独立核对固定 Git 对象，只删除对应的一条队列。提交只改 `.bot/out/report.md` 和 `.bot/out/omni14-phase-audit/report.json`；组件、双语 deep、transcript 与已审 `968eb98` 逐字相同，渲染相关路径无 diff，`git diff --check` 通过。
- 结论：**report-only 复核，新增 finding 0，不另评分。** 桌面字号返工继续 **GO**，完整 EVAL 继续 **NO-GO**：R1–R5 **80/80**、机制 R6 **16/16**、原十个非视觉项 **160/160**、原 #4/#5 **31/32**、原十二项 **191/192**。作者报告中的历史 **192/192** 与固定协调 verdict 冲突，不予采用；Omni-37 保持开放，合并开放仍为 **P0 13 / P1 22 / P2 16**。
- 新审计仍有 **34 个桌面相位、26 个相邻转变、24 个机制签名变化、8/8 个机制步**，最低 **10.326 CSS px**，文字重叠和 SVG 出界均为 **0**。Step 4 Phase 0 的机制签名与上一份 JSON 不同，但汇总、身份和布局结论未变；这不构成该 report-only 提交的教程源码回归。
- 提交引用的 `ls-k1-1127-003738` worktree 及代表截图已不存在，本轮不把失效路径当视觉证据，也不因无教程 diff 重跑整套硬门。既有固定 `968eb98` 协调实图仍是视觉依据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-omni14-968.b4lHYR/repo/.bot/out/coord/`，代表图 `mobile/zh-360-sheet.png`。未跑真实服务、模型、GPU、全站回归或主人最终验收。

### 单提交复核：ML Systems 08 Step 2 `934a4f3`

- [x] [k2] `934a4f36b7ea1de3860d8f72a599db228e540d23` 已独立核对固定 Git 对象，只删除对应的一条队列。parent diff 只改 `.bot/out/report.md` 与 `.bot/out/ml08-step2-audit/report.json`；相对已审 `20e87b1`，排除 `.bot/out/**` 后树完全相同，`git diff --check` 通过。
- 结论：**report-only 复核，Step 2 与 ML-17 修复范围继续 GO，新增 finding 0，不另改分。** R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、原 #4/#5 **4/4**、原十二项 **24/24**；ML-17 保持关闭，合并开放仍为 **P0 13 / P1 22 / P2 16**。
- 新审计记录 **40 个普通状态**（桌面 10、手机 30）、**32/32 个机制转变**，最低 **10.407 CSS px**，位于 `zh-1440-s2-p4` 的「循环」，重叠和 SVG 出界均为 **0**。主线程重读固定 `20e87b1` 的中文 360 px 五相接触表；对象仍按 logical tensor→`Shard(0)` placement→local shard→整体训练账逐步出现，未见新增冷读洞。
- 无教程 diff，因此未重跑整套硬门；upstream 对照沿用固定 `20e87b1` 的结论，没有 FSDP2 同章，既有范围边界不变。视觉证据仍为 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-ml08-20e.ZlLslP/repo/.bot/out/coord/ml08-step2-audit-v2/zh-360-contact.png`。未跑真实训练、SGLang／CUDA、GPU benchmark、全站回归或主人最终验收。

### 两提交复审：ML Systems 08 Step 2 `75bb176…20e87b1`

- [x] [k2] `20e87b1 75bb176` 已按固定 `20e87b1a76814fe6a64c547ca4e7cbf0cb9105bd` 完成目标硬门、两次 transcript、双语桌面与三宽度手机逐相采集、双语 deep、upstream 对照和主线程实图冷读；只删除这一行队列。相对已审 `8a082ff`，目标教程只把 caption 的 `every tensor` 收窄为 `every parameter tensor`／`每个参数张量`，并更新生成 transcript；固定树夹带的 Omni 14 评审记录不纳入 verdict。

结论：**Step 2 与 ML-17 修复范围继续 GO，ML-17 保持关闭，新增 finding 0。** Step 2 R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、原 #4/#5 **4/4**、原十二项 **24/24**；合章参考保持 **60/60、12/12、120/120、24/24、144/144**。本次不重复下降开放计数，合并开放保持 **P0 13 / P1 22 / P2 16**。

- 冷读复述：「8 张 GPU 把每张参数表按行分开，各留一片，所以每卡保存的训练状态从 64 GB 变成 8 GB；需要完整数值时再拼回去。」caption 不再误含 activation；双语 deep 仍把单参数行分片与参数、梯度、优化器的整体显存账分开，公式和后续 all-gather／`Replicate()` 接缝一致。
- 60 页 build、Step 2 readability、deep-check、zh-check、英中三宽度 mobile 全过。transcript 连续两次与 pinned 逐字一致，**1,884 词**，SHA-256 `9cbc88c326308bb17fa6fc6c7cffe0a6bffbddae8c348e15fe2e9d010e8faf36`。
- 修正采集后的独立审计为 **40 个普通状态、32/32 机制转变**，重叠／SVG 出界为 **0**，最低 **10.76 CSS px**；双语 deep 均确认展开且无 KaTeX、raw-math 或横溢失败。主线程读完 8 张接触表和 2 张 deep 图，未见新增视觉或 cold-read 洞。
- 首轮手机图被持久化的 deep drawer 覆盖，已作废；采集脚本改为 hydration 后关闭 drawer 并断言 `aria-expanded=false`，再完整重跑 v2。这是采集问题，不记教程 finding。
- upstream 无 FSDP2 同章；Ch.10 **2,407 词／11 步**、Ch.07 **1,320 词／7 步**，本章 **1,884 词／6 步**。本步不声称覆盖完整 FSDP1、allocator、混合精度或任意 mesh；全书已记录的最大 upstream 范围差口仍是 ML 12 的接受规则及 EAGLE／DFlash／DSpark。
- 证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-ml08-20e.ZlLslP/repo/.bot/out/coord/`，终审 `final-adjudication.md`，代表图 `ml08-step2-audit-v2/zh-360-contact.png`。未跑真实训练、SGLang／CUDA、GPU benchmark、全站回归、故障注入、reduced-motion 动态切换或主人最终验收。

### 单提交复审：ML Systems 08 Step 2 `8a082ff`

- [x] [k2] `8a082ff` 已按固定 `8a082ffd0c6c03c46a45503bf65890f2b84cf8f6` 完成目标硬门、两次 transcript、双语桌面与三宽度手机逐相采集、双语 deep 和主线程实图冷读；只删除这一行队列。相对已审 `5536d1f`，ML 08 组件、双语 deep、MDX 与 transcript 无内容 diff；本提交夹带的 Omni 14 改动不纳入 verdict。

结论：**Step 2 与 ML-17 修复范围继续 GO，ML-17 保持关闭，新增 finding 0。** Step 2 R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、原 #4/#5 **4/4**、原十二项 **24/24**；合章参考仍为 **60/60、12/12、120/120、24/24、144/144**。ML-17 已在上一轮关闭，本次不重复下降开放计数。

- 60 页 build、Step 2 readability、deep-check、zh-check、英中三宽度 mobile 全过。transcript 连续两次与 pinned 逐字一致，**1,883 词**，SHA-256 `53197a468c6545732b1c466b34534884cab8e5c514ebc113c0f8fdf1dee200a3`。
- 独立采集 **40 个普通状态、32/32 机制转变**，重叠／SVG 出界为 **0**，最低 **10.76 CSS px**；双语 deep 均确认展开且无 KaTeX、raw-math 或横溢失败。主线程重读 **8 张接触表和 2 张 deep 图**，未见新增视觉或 cold-read 洞。
- 隔离快照的依赖符号链接曾导致 Vite 403 和未 hydration 假失败；补临时 `server.fs.allow` 后重跑，失败采集已作废，不记为教程 finding。
- 证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-ml08-8a.8SOB3i/repo/.bot/out/coord/`，终审 `final-adjudication.md`，代表图 `contact/zh-phone-360.png`。未跑真实训练、SGLang／CUDA、GPU benchmark、全站回归、故障注入、reduced-motion 动态切换或主人最终验收。

### 两提交复审：ML Systems 08 Step 2 `cebc7bd…5536d1f`

- [x] [k2] `5536d1f cebc7bd` 已按固定 `5536d1fed25948526ba8e60613e30705b04e615a` 完成主线程冷读、目标源码与逐相审查、硬门、双语 deep、upstream 对照和实图复审；证据写入后只删除这一行队列。`5536d1f` 补作者报告与审计，固定树中夹带的 Omni 改动不纳入 verdict；后续 `934a4f3`／`4593a99`／`9ed971e` 和其他 lane 新提交均不继承本 verdict。

结论：**Step 2 与 ML-17 修复范围 GO，ML-17 关闭，新增 finding 0。** 舞台五相形成 logical tensor `W`→`Shard(0)` placement→local shard→同尺度训练状态账→后续聚合指引；单参数一行与每 rank 8 GB 整体账已分开，Step 3 all-gather 与 Step 6 `Replicate()` 的接缝进入图中。其余五步无目标 diff，沿用固定 `f358bbf` 的协调分，不把其他开放项标成完成。

| 范围 | R1–R5 | 机制 R6 | 原十个非视觉项 | 原 #4/#5 | 原十二项 | 新洞 |
|---|---:|---:|---:|---:|---:|---:|
| Step 2 | **10/10** | **2/2** | **20/20** | **4/4** | **24/24** | **0** |
| ML 08 合章参考 | **60/60** | **12/12** | **120/120** | **24/24** | **144/144** | 本增量 **0** |

- R1 复述：「八张 GPU 把每张表按行分开，各留一片，所以每卡保存的训练表从 64 GB 变成 8 GB。」R1–R5 各 2 分，原十二项各 2 分。`ALL SAVED TABLES` 与 `250 px = 512 GB` 保留 512／64 GB 同尺度比较；等行和等显存都标为教学简化。
- 独立核到 PyTorch `v2.8.0` `_fully_shard.py:110-111,135-140` 的 dim-0 DTensor／一维 `(Shard(0),)`，`placement_types.py:49-56,78-92` 的 `torch.chunk` 与不均分语义，及 slime `55e41ff` `update_weight_utils.py:56-63` 的 `redistribute(...Replicate()).to_local()`。stage、deep 和 MDX 一致。
- 60 页 build、Step 2 readability、deep-check、zh-check、英中三宽度 mobile 全过；默认 transcript 两次与 pinned 逐字一致，**1,883 词**，SHA-256 `53197a468c6545732b1c466b34534884cab8e5c514ebc113c0f8fdf1dee200a3`。
- 协调重采显式 `deep=0`，截图前后核对 counter／step／phase，身份漂移拒收。**40 个普通状态、32/32 机制转变**，重叠／SVG 出界为 **0**，最低 **10.76 CSS px**；作者另一 toggle-close 路径最低 **10.407 CSS px**。双语 deep 均确认展开、无 KaTeX／raw-math／横溢失败。
- 主线程读完英中桌面、360／390／430 px 手机接触表及 deep／终相单图。早期 deep 覆盖舞台的手机图作废，现有手机图均为关闭 deep 后的有效身份采集；未发现新增视觉或 cold-read 洞。
- upstream 无 FSDP2 同章。Ch.10 **2,407 词／11 步**以同一 Req 连续追踪，Ch.07 **1,320 词／7 步**说明字数不是通过条件；本章 **1,883 词／6 步**已补指定 DTensor 机制，但不声称覆盖完整 FSDP1、allocator、混合精度或任意 mesh。全书最大 upstream 范围差口仍是 ML 12 的接受规则及 EAGLE／DFlash／DSpark。
- 证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-ml08-cebc.JOZpTh/repo/.bot/out/coord/`，终审 `final-adjudication.md`、机制与 upstream `mechanism-upstream-review.md`，代表图 `contact/zh-desktop.png`。两个只读子代理因 API key 失败未计证据；未跑真实训练、SGLang／CUDA、GPU benchmark、全站回归、故障注入、reduced-motion 动态切换或主人最终验收。

### 三提交复审：ML Systems 10／12 `637c544…5c7c12b`

- [x] [k2] `637c544 9a08662 5c7c12b` 已按固定 `5c7c12be420ad9f483f4a6a9669fe9b96851128f` 完成主线程冷读、目标源码与逐相审查、硬门、双语 deep、upstream 对照和实图复审；证据写入后只删除这一行队列。固定树中交错的 k1 Omni 11 改动及后续 ML 08／Omni 14 提交不继承本 verdict。

结论：**机制动画范围 GO，两章完整 EVAL 均 NO-GO。** ML-11／ML-12 只按机制范围关闭；ML-18／19／20／21／22／33／34／36 等独立内容、接缝和 drawer 项保持开放，不把两章标成 `complete-under-EVAL`。两轮 transcript-only 冷读是待裁定证据，不是最终分数；完整 deep、组件和实图推翻了其中不成立的扣分，也保留了真实易读与接缝问题。

| 章 | R1–R5 | 机制 R6 | 原十二项 | 未决内容洞 | verdict |
|---|---:|---:|---:|---:|---|
| 10 | **81/90** | **18/18** | **213/216** | **3** | **NO-GO** |
| 12 | **74/80** | **16/16** | **182/192** | **3** | **NO-GO** |

- ML 10 逐步 R1–R5 为 **10、10、10、8、6、10、9、9、9**，原十二项为 **24、24、24、24、24、23、23、24、23**。Step 4／5 的梯度白话与信息密度、Step 7 的具体 Marlin 排列、Step 8 的精度概念同入、Step 9 的 metadata 白话和下一章接缝仍需返工。Step 6 的同比例 objection 由 deep 的“首末柱均以 64 B 为满宽”直接推翻。
- ML 12 逐步 R1–R5 为 **8、10、9、9、10、10、8、10**，原十二项为 **24、24、23、22、23、23、21、22**。Step 1／3／4／7 的主要阻塞是多个新概念同入；Step 3／4 的颜色、Step 4／5／6／7／8 的中文及 Step 8 的双重 Next 仍开放。Step 6 明确说明只检查 `t+1` 与 `t+2`，所以 original-mask-zero 的 #2/#4/#9 和 R1/R2 扣分全部推翻。
- **17 步通用 #12 扣分全部推翻**：完整 deep 文件直接具备一句话、图上对象、公式、符号表、代入数字和 Next。ML 10 的 Step 5／7／9 与 ML 12 的 Step 1／3／4 原 #2 事实解释扣分也按 deep 裁定关闭，但不把相邻舞台的信息密度或颜色问题一并销掉。
- 固定快照 60 页 `build`、17 步 readability、两章 deep-check／zh-check、英中三宽度 mobile、中文逐步字号门和目标 diff check 均通过。默认 transcript 两次并与 pinned 逐字一致：ML 10 **2300 词**，SHA-256 `469b5da9…12cdd62`；ML 12 **2115 词**，SHA-256 `9b1ef587…f9141`。
- 协调审计保留 **180 张 PNG（146 个普通状态 + 34 个 deep）**。相位／counter／hydration 身份失败、小字、SVG 出界、文字重叠、页面横溢和 deep 展开／KaTeX／raw math 失败均为 **0**；桌面最低 **10.8425625 CSS px**。主线程读完 **8 张**英中 phase／deep 接触表及争议步单图；机械呈现通过不抵消上述 cold-read 扣分。
- upstream 没有 INT4 QAT 同章；ML 10 的 **2300 词**高于约 2000 词警戒。upstream Ch.15 **2152 词**，ML 12 **2115 词**，厚度相近但主题不同；最大 upstream 范围差口仍是 ML 12 未覆盖 Ch.15 的接受规则及 EAGLE／DFlash／DSpark。ML 10 Step 7 虽写出 cached shapes、`resize_`、overwrite、`gptq_marlin_moe_repack` 和 scale permutation，却没有具体排列映射。
- `5c7c12b` 只改报告；固定树中交错的 k1 Omni 11 改动不纳入这两章 verdict，第 1 本受保护英文路径无 diff。后续 ML 08 `934a4f3`／`4593a99`、Omni 14 `6140cb9`／`5c5f749` 与 Voxt 11 Step 3 `439b4ce`／`4cceaea` 仅收集作者证据，均未复审。
- 证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-ml10-12-5c7.gWjEI5/repo/.bot/out/coord/`，终审 `final-adjudication.md`、机制与 upstream `mechanism-upstream-review.md`；代表图 `contact/ml10-phases-en.png`。未跑真实训练、rollout、Marlin GPU、SGLang／CUDA、GPU benchmark、故障注入、reduced-motion 动态切换或主人最终视觉与产品验收。

### 五个 report-only 等待记录：`51b35aa…4f3576a`

- [x] [k2] `51b35aa`、`a1ce3b4`、`dae7544`、`58d8307`、`4f3576a` 逐提交核为只改 `.bot/out/report.md`，内容均为继续等固定复审，关闭 finding 为 **0**，没有教程源码、transcript 或评分变化。只删除对应五条队列，不重跑教程硬门，不改变 ML 10／12 或其他章 verdict；后续 `8eea186`、`7f3ac2a` 是新的 ML 10 教程修改，仍待独立复审。

### 四提交复审：Omni 11 `d222476…f68e067`

- [x] [k1] 最早队列行 `f68e067 676b6d4 287f946 d222476` 已统一按固定 `f68e0675ddf1bd00307f174e809a3a81aefc73d1` 完成独立冷读、目标源码与逐相审查、硬门、双语 deep、upstream 对照和实图复审，只销这一行。范围为 Omni 11 Steps 1／7／8 与 Omni 12 Step 1 接缝；固定 ancestry 中交错的 ML 10、Voxt 11 提交和后续树不继承本 verdict。

结论：**三处定点修复通过，但完整 EVAL 仍 NO-GO。** Omni-22／33／45 关闭，新增 P0 Omni-46。独立冷读者未发现三项修复的事实、数字、双语、MDX 或 transcript 不一致，但发现 Step 1 的动画没有演示新写入标题和 caption 的 Slow／Fast 选择顺序。

| 步 | R1–R5 /10 | 机制 R6 /2 | R1–R6 /12 | 原十个非视觉项 /20 | 原 #4/#5 /4 | 原十二项 /24 | 当前扣分 |
|---|---:|---:|---:|---:|---:|---:|---|
| 1 | 9 | 1 | 10 | 20 | 4 | 24 | 两个 named loops 与 40 帧阈值同入；未分相演示 Slow→Fast，Omni-46 |
| 2–6 | 50 | 10 | 60 | 100 | 20 | 120 | 无 |
| 7 | 10 | 2 | 12 | 20 | 4 | 24 | 无 |
| 8 | 10 | 2 | 12 | 20 | 4 | 24 | 无 |
| **合计** | **79/80** | **15/16** | **94/96** | **160/160** | **32/32** | **192/192** | **1 个 P0；原十二项满分不抵消新硬门** |

- **Omni-22 关闭：** `FishS2Pro.svelte:47,193` 与双语 deep 立即回答 Ch.10 的 entry 选择问题：Slow AR 选 `c0`，Fast AR 补 `c1–c9`；40 帧窗口和短请求 final flush 边界保留。文字接缝通过不等于动画机制通过，后者另记 Omni-46。
- **Omni-33 关闭：** Step 8 与 Ch.12 Step 1 统一交出 old reply work、queued work、`D = delivered`、`H = heard`；Ch.12 使用 `D=2.0 s`、`H=1.2 s`、`D−H=800 ms`，与双语 deep 一致。Ch.12 既有静态舞台仍归 Omni-16，不把接缝 GO 扩成整章 GO。
- **Omni-45 关闭：** Step 7 的 `512 held`、`old 512 used`、`512 released` 及中文标签均居中包含在各自徽标内。桌面与英中 360／390／430 px 高 viewport 的 18 张逐相图通过，左右／上下徽标溢出均为 0。
- **Omni-46 新增：** Step 1 六相只依次激活阶段、一次显示全部十行、收集 10／20／30／40 帧并开窗（`FishS2Pro.svelte:94-97,195-229`），没有先由 Slow 选 `c0`、再由 Fast 填 `c1–c9` 的可辨认状态。独立冷读给 R6 **1/2**；两个 named loops 加独立的 40 帧阈值也使 R2 为 **1/2**。
- 固定快照通过 60 页 `build`、目标 `git diff --check`、八步 readability、两章 deep-check、zh-check、英中 360／390／430 px mobile 和中文改动步字号门。Omni 11／12 transcript 各连续两次与 pinned 逐字一致，分别 **2229／2298 词**，SHA-256 为 `982f3fe0…284b72a4`、`fffa4eb4…2d503a`。第 1 本受保护英文路径无 diff。
- 英中 Omni 11 桌面各 **40 相位、32/32 机制转变**，重叠、SVG 出界和灰尾溢出均为 0，最低 **10.506／11.253 CSS px**。八个双语 deep 抽屉均实际展开且无横溢、KaTeX／raw-math 失败。主线程读取 Step 1／7／8、Ch.12 Step 1、全部 deep、普通手机接触表和 18 张高 viewport Step 7 图；证据共 **144 张 PNG（142 个唯一哈希）**。机械状态变化证明不替代独立 R2／R6 裁决。
- upstream Ch.20 为 **6 步／1935 词**，本章 **8 步／2229 词**，厚度不是新 blocker；剩余差距是首步没有把新命题演出来。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-omni11-f68.mwR76F/repo/.bot/out/coord/`，终审 `final-adjudication.md`，独立冷读会话 `ses_de2f38e5cffeeZJZJGKDVkekz5`。未跑真实 Fish／SGLang-Omni、模型、GPU、音频质量、故障注入、全站回归、动态 reduced-motion 或主人最终验收。

### 记录复核：Omni 11／14 `ab084d7`

- [x] [k1] `ab084d70c4b161fc4fb294726fdaa8edbc09e63b` 只新增 `.bot/out/report.md` 的 20 行冻结报告，修复 finding 为 **0**；Omni 11／14 的组件、MDX、双语 deep 和 transcript 与固定 `f68e067` 逐项同 Git object ID，Omni 范围 diff 为空。只删除对应队列行，不重跑没有教程变化的硬门，也不把报告中的旧 `e71ab01` 基线当成新 verdict。
- Omni 11 继续固定 `f68e067` **NO-GO**：R1–R5 **79/80**、机制 R6 **15/16**、原十个非视觉项 **160/160**、原 #4/#5 **32/32**、原十二项 **192/192**，P0 Omni-46 保持开放。Omni 14 继续固定 `968eb98` 的桌面字号 GO、完整 EVAL **191/192 NO-GO**，`07cb716` 另待复审。新增 finding **0**，合并开放保持 **P0 14 / P1 20 / P2 15**。
- 本轮 fetch 后 `upstream/main=ca3ed92` 未变，没有新上游范围可移植；既有最大差距仍是 Omni 11 Step 1 未上演 Slow→Fast，以及 ML 12 的接受规则与 EAGLE／DFlash／DSpark 覆盖缺口。沿用上述固定证据和代表图，未启动服务或浏览器，未跑真实模型、GPU、全站回归或主人最终验收。

### 十二提交复审：Omni 11 `b0aae47…3e603b8`

- [x] [k1] `e71ab01 a3eea7c 6b16377 d8c7c4f 50297db e904d83 adaae0b 0884d95 86016c7 949f8c0 b0aae47` 已统一按固定 `e71ab01942fd810ce7eb4eff3fc69fd4e8dc766b` 完成主线程冷读、目标源码与逐相审查、硬门、双语 deep、upstream 对照和实图复审；独立 report-only `3e603b8` 使用同一教程树，不另评分。`b0aae47` 是 `e71ab01` 的祖先，固定树覆盖该队列行的教程范围。后续 Omni 14、ML 08／10、Voxt 11 和 `b707104` 均不继承本 verdict。

结论：**机制动画和第 11 章桌面字号通过，完整 EVAL 仍 NO-GO。** Omni-15 与 Omni-02 的第 11 章部分关闭；Omni-22／33 两处接缝保持开放，新增 Omni-45。不得沿用作者自评的 **160/160、192/192** 或旧协调机制 **1/16**。

| 步 | R1–R5 /10 | 机制 R6 /2 | R1–R6 /12 | 原十个非视觉项 /20 | 原 #4/#5 /4 | 原十二项 /24 | 当前扣分 |
|---|---:|---:|---:|---:|---:|---:|---|
| 1 | 10 | 2 | 12 | 19 | 4 | 23 | Ch.10→11 entry 选择接缝 |
| 2–6 | 50 | 10 | 60 | 100 | 20 | 120 | 无 |
| 7 | 10 | 2 | 12 | 20 | 3 | 23 | 灰尾标签超出自身徽标，Omni-45 |
| 8 | 10 | 2 | 12 | 19 | 4 | 23 | Ch.11→12 session 状态接缝 |
| **合计** | **80/80** | **16/16** | **96/96** | **158/160** | **31/32** | **189/192** | **2 个内容／接缝洞 + 1 个 P2 视觉项** |

- Step 1 的 #7 扣分对应 Omni-22：Ch.10 末尾问十个 entries 由哪些 loops 选择，Ch.11 却先讲 40 帧窗口，Slow AR→c0、Fast AR→c1–c9 到 Steps 3–4 才出现。Step 8 的 #7 扣分对应 Omni-33：泛化 session 问题没有直接交出 old reply work 与 delivered／heard 状态。
- Step 7 的 #4 扣分对应 Omni-45：英文 `old 512 used`、`512 released` 超出灰框约 **7.720／8.009 CSS px**，中文 `用掉旧 512` 超出约 **1.480 CSS px**。文字仍可读且未撞其他文字，SVG 无出界，因此是 P2。
- 固定快照通过 60 页 `build`、八步 `readability`、`deep-check 11`、`zh-check`、英中三宽度 `mobile` 和目标 `git diff --check`。默认 transcript 连续两次逐字一致并与 pinned 相同，**2144 词**，SHA-256 `fec68ad32da78557d31306fb9664b6a983991cc0a0a59da85a73059bbc28afa1`。
- 英中桌面各 **40 相位、32/32 机制转变**；counter／step／phase 身份失败、文字重叠和 SVG 出界均为 **0**。最低可见字号英文 **10.506**、中文 **11.253 CSS px**。主线程读完 **16 张相位接触表**、Step 7 原图／裁切、双语手机与 deep 接触表；保留 **80 张桌面相位、16 张手机、16 张修正后的 deep PNG**。
- 首轮 deep 连拍受持久化开关影响，不作展开证据。最终每张都在新标签页强制 `deep=1`，逐步断言 `aria-expanded=true`、counter 和标题；16 张替换图的页面／drawer 横溢、KaTeX 和 raw-math 失败均为 **0**，详见 `deep-report.json`。
- upstream Ch.20 为 **1935 词**，本章 **2144 词**，厚度不是 blocker。本章覆盖 Fish 参考编码、Dual-AR、终止、重叠流窗口与非流式批处理；没有借用 Qwen 的测量数字。剩余 upstream 质量差距是两条接缝与 Step 7 标签，不是缺机制动画或章节厚度。
- 证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-omni11-e71.YC14UD/.bot/out/coord/`，终审 `final-adjudication.md`，代表图 `contact/step7-p0-crop.png`、`contact/deep-en.png`。未跑真实 Fish／SGLang-Omni 模型或服务、GPU benchmark、音频质量、故障注入、全站回归、reduced-motion 动态切换或主人最终视觉与产品验收。

### Omni 原 40 项＋增量

固定 `86649f6870dc` 关闭 Omni-11／68 后，按表逐行重算为 **25 项有效、1 项 STALE、64 项已关闭**，开放 **P0 0 / P1 13 / P2 12**。Omni-31 继续开放，不把 Steps 1–6 定点 GO 写成整章 GO。此前 `omni-1201-0158` 入库 Omni-81～90 时均保持开放，Omni-11 只扩 Steps 2–3 定点 GO。此前固定 `c971b8f5` 关闭 Omni-02／76。此前固定 `89e502c8` 关闭 Omni-79 并新增 Omni-80。固定 `f31bdde` 关闭 Omni-64，并新增 P1 Omni-68；Step 5 纳入 Omni-11 的定点 GO，Step 6 仍因 Omni-68 未整步通过。固定 `7b1c881` 只通过 Omni-11 的 Step 1，Steps 2–6 与整项保持开放，不改变计数。固定 `9c91985` 关闭 Omni-09／50；这里同时补正上一轮 Omni-48／49／66／67 已关闭但本分节计数漏记的四项，合并总计不重复扣减。固定 `ef82fe9` 关闭 Omni-46、把 Omni-48 扩到 Step 1 并新增 Omni-67，Omni-66 保持开放。固定 `07cb716` 关闭 Omni-37、新增 Omni-47；固定 `df5fdfb` 已关闭 Omni-47。Omni-04、19、29 由最新九步树关闭，Omni-30／36／39 由固定 `df4b77d` 复审关闭；固定 `c7d3d86` 保持 Omni-01／41 关闭，并关闭 Omni-42／43／44。固定 `e71ab01` 关闭 Omni-15 和 Omni-02 的第 11 章部分；固定 `f68e067` 关闭 Omni-22／33／45；固定 `968eb98` 关闭 Omni-02 的第 14 章部分，Omni-02 的第 13／15 章部分此前已通过，但其他章未改，finding 继续开放。其余 Omni findings 按未改文件保留，不能用“基线旧”整批作废。Omni-02 的“50 步 <10 px”是报告原始计数，不直接当当前计数；其他未改文件仍支持该 finding。

| ID | finding | verdict | 当前理由或返工点 |
|---|---|---|---|
| Omni-01 | P0 · 13/1–8 动画机制不达标 | **关闭** | 固定 `18f9bc1` 的 Step 3 已对齐拓扑、标签和数值，Step 4 已 keyed；八步逐相机制 R6 **16/16**。这只关闭动画 finding，不覆盖 Omni-41 或冷读扣分。 |
| Omni-02 | P0 · 03、08–15 桌面小字 | **关闭** | 固定 `c971b8f5` 的 Chapter 3 英中桌面全相位复验为 **44 状态、0 failures**，最低可见字号 **14.805556 CSS px**，文字重叠、SVG 出界和页面横溢均为 0；最后的 Chapter 3 子项关闭，08–15 的既有 verdict 不回退。 |
| Omni-03 | P0 · 08 没有统一 request 时间线 | **关闭** | 固定 `f0fd634a` 的 Steps 2–5 用请求 R 的构造钟串起 TTFT、chunk 空档、server read 与内部 CUDA IPC wait；Step 8 明确公开 p90 不能归因 GPU 挪动，需重测两种放置并逐次记录等待。跨进程拼接仍留第 17 章。 |
| Omni-04 | P0 · 15→16、17 断链 | **关闭** | `ce5224f` 已同步缩 plan、roster 和第 15 章收尾，不再指向未实现的 16／17。 |
| Omni-05 | P0 · 01/1–5 held reveal | **关闭** | 固定 `40d7e6b` 的五步让同一预算格、进程框、设备组、请求边与配置值逐相形成；独立 **27 入口／207 相位、0 failures**，最低 **11.76 CSS px**。中文手机 deep 横溢另记 Omni-76，共享焦点仍归 ML-22。 |
| Omni-06 | P0 · 02/1–3 静态 | **关闭** | 固定 `ff8aeeb` 的三步改为 6／4／5 相机制动画：复制依次形成 6→7→9 个进程与 GPU 集合，共用进程保留两个 scheduler 并发生 2→1，TP 先形成两个进程再让同一请求进入并分活。三步均 **10/10、2/2、12/12、24/24、0 洞**；有效矩阵 **72 状态、57/57 转变、24 deep**，双语断言独立裁定 `allPass=true`。 |
| Omni-07 | P0 · 03/1–3 held reveal binding／abort | **关闭** | 固定 `40d7e6b` 的 Steps 1–3 逐相写入 request id、绑定、记录清空与双副本 abort；**15 入口／30 个首末状态**的身份、机制变化和几何断言通过。整章仍受 Omni-02、Omni-76 与 ML-22 阻塞。 |
| Omni-08 | P0 · 04/1–4 held reveal readiness | **关闭** | 固定 `f1554b1b` 的 payload 附着、`im_end` 排除和逐请求 decode 排除均已在同一对象上形成；协调矩阵 **24 舞台入口、60 舞台状态＋32 deep 状态、`failures=[]`**，最低 **11.760416666666666 CSS px**。Steps 1–4 定点 EVAL **96/96 GO**；后续 Omni-25 提交不继承本 verdict。 |
| Omni-09 | P0 · 05/1–5 静态 DataRef 生命期 | **关闭** | 固定 `9c91985` 的五步共 120 状态、96/96 个机制转变；payload、pending、DataReady、ACK 与释放均逐相形成。这只关闭本项，不覆盖 Omni-34。 |
| Omni-10 | P0 · 06/1–8 静态 batch／relay | **关闭** | 固定 `7624280` 八步均有机制相位，覆盖收集、补位、encode、成本拒绝、stream ingest、429／503 与 downstream poll；协调 R6 **16/16**，完整章仍受 Omni-21 限制。 |
| Omni-11 | P0 · 07/1–6 静态显存与租约 | **关闭** | 固定 `86649f6870dc` 的 Step 6 为 **10/10、2/2、12/12、24/24**，独立 **84 舞台＋8 deep＝92 状态、`failures=[]`**；与既有 Steps 1–5 定点 GO 合并后，六步均有定点 GO。只关闭本项，Omni-31 的四层资源地图和整章验收独立保留。 |
| Omni-12 | P0 · 08/1–8 无计时播放 | **关闭** | 固定 `f0fd634a` 的八步均有实际机制相位，TTFT、静音 gap、trace、A/B 与重复测量在同一构造时钟或同一输入对象上变化；协调 **120 状态、`failures=[]`**，机制 R6 **16/16**。Step 8 卡片溢出另记 Omni-79／80。 |
| Omni-13 | P0 · 09/1–7 优化机制未完整上演 | **关闭** | 固定 `ff8c0032` 的 Steps 1–5、7 已让 encode、cache、single-flight、async overlap、capture／replay 与 vocoder 输出随相位形成；Step 6 保留原定点 GO。七步 R1–R5 **70/70**、机制 R6 **14/14**、易读 **84/84**、原十二项 **168/168**，**152 状态、0 failures**，完整 EVAL GO。 |
| Omni-14 | P0 · 10/1–8 vocoder 机制未完整上演 | **关闭** | 固定 `8fed4725` 的八步机制 R6 为 **16/16**：窗口输入／输出、B=0→3 共享 batch、slot empty→write→saved→read、graph key 检查与 REPLAY／EAGER、三模型保留状态和 Fish 十路输入均实际变化。作者矩阵 **72 入口、195 舞台状态＋24 deep、`failures=[]`**；Omni-40／61 独立保留，完整 EVAL 仍 NO-GO。 |
| Omni-15 | P0 · 11 大部分伪动画，Step 7 只动 tail | **关闭** | 固定 `e71ab01` 的八步均有实际机制状态；英中各 **32/32** 个相邻转变改变机制签名，协调 R6 升为 **16/16**。Step 7 的灰尾标签问题另记 Omni-45，不回退机制 verdict。 |
| Omni-16 | P0 · 12/1–8 duplex 机制未完整上演 | **关闭** | 固定 `d4f5b908` 的机制 R6 为 **16/16**：D−H 区间生长、三种策略接收同一打断、QUEUED／RUNNING→DROP／ABORT、迟到 chunk 撞击 FENCE、Unit／录音时钟均在同一对象上变化，Steps 4–6 保留 KEEP／DROP。协调矩阵 **45 状态、0 failures**，最低 **11.76 CSS px**。Step 8 的遮挡另记 Omni-78；Omni-55／77／78 继续阻止整章 GO。 |
| Omni-17 | P0 · 15/1–8 全静态 | **STALE** | 当前八步均有 held phases；`ed092b5` 与 `e128beb` 已分别补齐 Step 1 候选排除和 Step 6 active／recency 更新，见下方 16/16。 |
| Omni-18 | P1 · 08/4 英文字段大小写错 | **关闭** | 固定 `f0fd634a` 的舞台、transcript 与双语 deep 统一使用小写 `comm_stream_read`、`elapsed_ms`、`end_ns` 和 `start_ns`。 |
| Omni-19 | P1 · 15/6、9 最终负载与 RESET 释放缺失 | **关闭** | Step 6 已形成 `[2,2,2]`；`26ef8df` 起、最新 Step 9 已上演 RESET 后 C active `2→1`。 |
| Omni-20 | P1 · 12/3 pacer／unread queue 不上图 | **关闭** | 固定 `cae075be` 的 Step 3 已把 `pacer`／`unread queue` 作为第四个 DROP 对象上图，双语标签与 pinned 的未发送输出边界一致。 |
| Omni-21 | P1 · 06→07 缺显存问题 | **关闭** | 当前 Omni 06 Step 8 末 caption 已问 `More requests need more memory: how much of one card do weights and KV take?`，与 Ch.7 的 weights／KV 预算共享对象。 |
| Omni-22 | P1 · 10→11 首步没接 entry 选择 | **关闭** | 固定 `f68e067` 的 Step 1 caption、标题与双语 deep 立即给出 Slow AR→`c0`、Fast AR→`c1–c9`，保留 40 帧和 final flush 边界。文字接缝关闭；动画未演示该顺序另记 Omni-46。 |
| Omni-23 | P1 · 01 配置解析与拒绝规则太薄 | **关闭** | 固定 `f9af60e`（含 `904e5e4`）新增 Step 5：错名在第一关拒绝并给 `did you mean`，正确值依次过字段、类型和 factory 三关后注入 `total_gpu_memory_fraction=0.78`；目标门全过。整章仍受 Omni-05 阻塞。 |
| Omni-24 | P1 · 03 session／multi-terminal／comm cleanup 缺失 | **关闭** | 固定 `40d7e6b`（含 `a893017`、`64c06f2`）的 Step 4 已上演 `partial_results` 聚合与 abort 清理，Step 5 已上演固定 owners 逆序 close、session opening 更新和 stale ticket 拒绝；**12 入口／24 个首末状态**机制断言通过。桌面小字与手机 deep 问题分别归 Omni-02／76。 |
| Omni-25 | P1 · 04 StreamQueue／state 序列化缺失 | **关闭** | 固定 `b5a744ed／11d6589e` 的 Steps 5–6 已上演 done／error／close、迟到 chunk 丢弃和同一 `stream_state` 的 state→payload→restored state；新鲜 r3 为 **12 舞台入口、39 舞台状态＋16 deep 状态、`failures=[]`**，最低 **11.760416666666666 CSS px**，direct／previous 末相与三字段逐相身份一致，主线程已读双语桌面、中文手机及 previous 入口代表图。Steps 5–6 定点 **48/48 GO**；Omni-32 独立保留，不扩成整章 GO。 |
| Omni-26 | P1 · 07 hook 承诺 stream buffers 但未交付 | **关闭** | 固定 `7d941f6` 的英中 hook 改为「把权重、KV 和副本装进一张卡」，plan 与生成 transcript 同步删除 stream-buffer 承诺；六步内容、组件和双语 deep 无需改动，Omni-68 保持独立开放。 |
| Omni-27 | P1 · 09 speaker cache／output processor 缺失 | **关闭** | 固定 `ff8c0032` 的 Step 2 已展示 bounded LRU、`clear_voice` 与 stats，Step 4 的 ready／resolve 链产生并投递 `RequestOutput`；双语 deep 与 transcript 同义。 |
| Omni-28 | P1 · 12 realtime 连接层缺失 | 有效 | 未改；补 open→intent→session→close，128 上限保留 deployment 条件。 |
| Omni-29 | P1 · 15 ServiceClass／固定 owner／session capacity 缺失 | **关闭** | `cc75c74` 新增 Step 8，覆盖普通 HTTP、WebSocket session 空槽与固定 owner／pinned worker。 |
| Omni-30 | P1 · 13 五轴地图出现过晚 | **关闭** | 固定 `df4b77d` 的 Step 2 开场给 map，Step 7／8 均有 `5 of 5 · EVIDENCE`，阶段标记完整。 |
| Omni-31 | P1 · 07 四层资源概念无地图 | 有效·新证据 | 未改；区分 declare／ownership／execution／residency。`omni-1206-0946` 进一步指出地图到 Step 7 才出现、没有同一工作表贯穿；原始读者输出不可复核，只作补充证据，不重复立项。 |
| Omni-32 | P1 · 04 三类等待无地图 | 有效 | 未改；Steps 2–3 标为 buffered stream 的两个子阶段。 |
| Omni-33 | P1 · 11→12 session 状态接缝 | **关闭** | 固定 `f68e067` 的 Step 8 和 Ch.12 Step 1 统一交出 old reply work、queued work、D 与 H；Ch.12 的 `D=2.0 s`、`H=1.2 s`、`D−H=800 ms` 与双语 deep 一致。既有静态舞台仍归 Omni-16。 |
| Omni-34 | P2 · deep-check `ok` 被误当语义通过 | 有效 | 未改；保留脚本职责，另验 transcript、步数、标题、字段、出处路径和相位；修 05 relay 路径。 |
| Omni-35 | P2 · 09/3 single-flight 计数不上图 | **关闭** | 固定 `ff8c0032` 的 Step 3 台上与 transcript 均有 misses／merged／hits；B、C 加入 future、A 写入后复制，计数随相位由 merged 0 到 2。 |
| Omni-36 | P2 · 13/7 deep 使用下一步 c=8 | **关闭** | Step 7 只讲 `c=1,16`、十次运行和 p99；`c=8` 五次运行与 custom-p90 已移到 Step 8 的图外决策边界。 |
| Omni-37 | P2 · 14/7 SSE 字段不上图 | **关闭** | 固定 `07cb716` 已按顺序在舞台上演出 `partial_audio=true`、`action=discard`；双语相位、deep、transcript 与 pinned 源码一致。 |
| Omni-38 | P2 · 08/7 deep 额外 1.35 s | **关闭** | 固定 `f0fd634a` 的英中 deep 把四次较快结果的 **1.35 s** 均值明确标成 `Derived · not drawn`／「图外推导」，不再冒充本步舞台内容。 |
| Omni-39 | P2 · 13/5 group size 与 75%／25% 不上图 | **关闭** | 舞台已补 `40÷60≈67%`、`30÷60=50%` 和 bit≠GB；group size 与 75%／25% 留在 boundaries／sources。 |
| Omni-40 | P2 · 10/6 额外 benchmark 数字不上图 | 关闭·2026-12-18 协调固定复审 `95ec314b88` | 未改；移到 boundary／source 段，保留限制，不推出普遍改善。 |
| Omni-41 | P0 · 13/2 英文手机标题出界 | **关闭** | 固定 `f328860` 的 Step 2 手机短标题在 360／390／430 px 的 SVG 出界均为 **0**；本章手机阻塞移到新 Step 5 的 Omni-42。 |
| Omni-42 | P0 · 13/5 英文手机溢出算式出界 | **关闭** | 固定 `c7d3d86` 的 `c1f7636` 已缩短算式；Step 5 在 360／390／430 px 的 SVG 出界、重叠和小字均为 **0**，同尺度双柱与 `85.7−8.0=77.7 GB` 保留。 |
| Omni-43 | P1 · 13/7、8 副本拓扑与容量路由不一致 | **关闭** | 固定 `c7d3d86` 的 `e5aba00` 只把默认 code2wav 画在 GPU 0；Step 8 明确每个池按两个 talker 配容量，默认配对仍把每路流交给一个 codec，不再暗示两路流都进入每个 codec。 |
| Omni-44 | P1 · 13/5 deep 错称六行都来自 Step 4 份额 | **关闭** | 固定 `c7d3d86` 的 `61e82fc` 已分开来源：权重 **61.0 GB** 来自 `30.5B × 2 B`，KV **3.1 GB** 来自 `32,768 × 96 KB`，其余份额才接 Step 4。 |
| Omni-45 | P2 · 11/7 灰尾标签超出自身徽标 | **关闭** | 固定 `f68e067` 的三相英中标签均居中包含在各自徽标内；桌面及 360／390／430 px 高 viewport 的 18 张逐相图通过，几何报告左右／上下徽标溢出均为 0。 |
| Omni-46 | P0 · 11/1 Slow／Fast 选择未上演且首步概念过多 | **关闭** | 固定 `ef82fe9` 的四相依次形成 `c0` 与 `c1–c9`，首步只讲两个循环；R2 与机制 R6 均恢复 **2/2**。Fast 交接的时序错误另归 Omni-48，locator 与动机分别归 Omni-66／67，不重开本项。 |
| Omni-47 | P0 · 13／14 步进按钮与方向键报错 | **关闭** | 固定 `df5fdfb` 的两个父组件改显式 `onchange`；两章 × 英中 × 桌面／手机共 **8 组、56 状态**，直接 URL、按钮、方向键、Reset 和进度段均命中目标 counter／animation step，页面错误为 0。 |
| Omni-48 | P0 · 11/1、4–5 Fast AR 调用顺序画反 | **关闭** | 固定 `83f2901` 的 Steps 1／4–5 均按 pinned 顺序上演 Slow sample→reset＋Fast 0→`sem_id/c0`→Fast 1–9；保留 10 次 Fast、11 行存储和 10 行送 vocoder，双语 direct／前步入口逐相通过。 |
| Omni-49 | P1 · 13/5 当前 65,536-token 默认仍误称移走 talker 就 fits | **关闭** | 固定 `83f2901` 并置 `PREVIOUS 32,768` 与 `CURRENT DEFAULT 65,536`，共用 0–90 GB 尺；当前总量 `88.891456 GB`、去 talker 后 `80.891456 GB`、仍超 `0.891456 GB`，双语 deep 一致。 |
| Omni-50 | P1 · 05/4–5 SHM 回收停在泛称 | **关闭** | 固定 `9c91985` 的 Steps 4–5 共 78 状态、66/66 个机制转变；receiver copy→close/unlink→ACK 与 sender ACK→`mark_receiver_done`→`sem.release`→pending 删除均逐相成立。错误路径引用仍归 Omni-34。 |
| Omni-51 | P1 · 13/9 replica2 readiness 只画一个 warmup | 有效·独立复核 | pinned `launcher.py:552-605,666-675,761-770@97252352` 按最大副本数顺序发送请求并逐个等待 200；replica2 应画 `warmup 1 → warmup 2`，全部成功才 ready。与 Omni-47 的步进接线无关。 |
| Omni-52 | P1 · 06/4 fit／over budget 各用一把尺 | **关闭** | 固定 `da72e29` 两面板统一用 27,000、各自 `panel.x+16` 原点和同一相对位置的 24,000 limit；10 个双语、手机与双入口状态均通过 `width/value` 和相对 limit 验算。Omni-10 仍独立开放。 |
| Omni-53 | P2 · 04/4 逐行排除与第一本书整批等待缺版本桥 | 有效·独立复核 | 当前 per-row exclusion 与 pinned `talker_scheduler.py:142-183@6d8ed2dcf` 一致，不是事实错误；第一本书仍写 whole-batch hold。并列两个规则及各自 commit，旧实现只标 tutorial snapshot，不猜测改变时间；删除 deep 不存在的 `:329-339` 引用。 |
| Omni-54 | P2 · 03/3 deep 把名字检查扩大成其他 admission 也通过 | 有效·独立复核 | 舞台只建立 `D∉aborted` 通过 stage-side name check；deep 却无外推依据地写其他 admission checks 也通过。双语删除该分句，明确不证明 queue、`max_in_flight`、registration 或执行结果。 |
| Omni-55 | P2 · 12/5 cascade `max` 公式缺少空集默认值 | 有效·独立复核 | deep 的 `E=max{e_i…}` 未定义无完整句子时的情况；pinned `dialog.py:66-78@97252352` 使用 `default=(0,0.0)`。改为 `E=max({0}∪{e_i…})`，补 `E=0` 含义及空 assistant entry 随后删除。 |
| Omni-56 | P2 · 12/7 `first output` 标签偏离真实端点 | **关闭** | 固定 `cae075be` 的标签已在真实端点 `x=570` 居中，和 `90+150×2.4+50×2.4=570` 及 150＋50=200 ms 一致。 |
| Omni-57 | P2 · 12/8 等待段与新回答共用蓝色 | **关闭** | 固定 `cae075be` 的 R→N 虚线等待段已改 neutral 并标 `no new ASR word yet`，蓝色只留首个新 ASR 词 N 之后的内容，图例与 pinned 定义一致。 |
| Omni-58 | P2 · 14/7 SSE 专属字段的传输归属模糊 | **已关闭·固定 `e78e9ddd6c` Step 7 与 Step 6→7→8 接缝 scoped GO** | 四类交付失败各归各协议，SSE 专属字段不再跨协议混用；五类队列共享文案不冒充来源。12/12、24/24、0＋0 洞；hydrated 审计 46 stage entries、166 stage states、24 deep entries、failures=[]。不扩其他步、后续提交或全章。证据 `state/coord-1217-0900-review/fixed-review.md`。 | 2026-12-17 |
| Omni-59 | P2 · 13/10 `TP1 = one thinker process` 的 GPU 所属歧义 | **已关闭·固定 `e0a4150532` Step 10 与相邻接缝 scoped GO** | 中英台上已明确 `GPU 1: talker · GPU 0 thinker TP1 = one process`；12/12、24/24、0＋0 洞，18 stage entries、130 stage＋8 deep states、failures=[]。不扩其他步、后续或全章，不重开 Omni-43。证据 `state/coord-1218-2050-review/omni59-audit/report.json`。 | 2026-12-18 |
| Omni-60 | P2 · 15/8 deep `Next` 偷换 WebSocket 与 ordinary HTTP 例子 | 有效·独立复核 | Step 8 在 WebSocket session 中选 B，deep 却称 ordinary HTTP 和 `that worker`；Step 9 是另选 C 的新例。双语先写当前 B，再写下一例的 HTTP、C 和 post-commit RESET；与 Omni-19／29 覆盖不同。 |
| Omni-61 | P2 · 10/1 MDX 把 stateless fallback 称作 default | 有效·独立复核 | pinned `config.py` 默认正数 codec state slots；`code2wav_scheduler.py` 表明 stateless 服务 slotless、short 或 unsupported streams。只改双语 MDX opening 为 `stateless fallback` 及适用条件，不重写已正确的舞台和 Step 3。 |
| Omni-62 | P2 · 02/1 `2 copies = at once` 缺少复制范围 | **关闭** | 固定 `ff8aeeb` 的英中脚注与 deep 明确两个请求只可使用 talker_ar／code2wav 的不同副本，thinker 仍共享一份；不复制整条请求流水线，也不承诺端到端 timing 收益。中文手机实图可见完整范围说明。 |
| Omni-63 | P2 · 06/2 grey=finished 图例在 Round 2 没有对象 | **关闭** | 固定 `7624280` 的 Round 2 已显示灰色 `A · finished`，A 不进入 running batch；中文手机末相与双语实现一致。 |
| Omni-64 | P2 · 07/6 `owns the GPU` 放大 AuK 所有权范围 | **关闭** | 固定 `f31bdde` 的舞台、caption 和双语 deep 均把所有权收窄到这条 AuK offload path，不再声称拥有整张 GPU；与 Omni-11／31 的其余工作分开。 |
| Omni-68 | P1 · 07/6 开场 residency 与 offload 边界偏离 pinned | **关闭** | 固定 `86649f6870dc` 从 DiT resident 开场，逐件 sleep→wake；成功交付与未交付 `release_result(delivered=false)→cancel()` 都释放路径后才让 B 进入。双语 deep 分开 `mmap`／RAM 和 device-wide `torch.cuda.synchronize(device)` 边界。独立 **92 状态、`failures=[]`、负控可检出**，Step 6 定点 **24/24 GO**。 |
| Omni-65 | P2 · 08/6 `SAME SERVER` 与两次启动 protocol 不一致 | **关闭** | 固定 `f0fd634a` 已改为 `SAME HOST + MODEL · SAME WORK · ONE FLAG CHANGED`，A→B 上演 `restart server`，caption、MDX 与双语 deep 均写明换 flag 后重启，不再暗示进程内热切换。 |
| Omni-66 | P2 · 11/1 首步缺计划要求的请求路线 locator | **关闭** | 固定 `83f2901` 首步显示 `preprocessing → tts_engine → vocoder`，并标出 Ch.10 Step 8 到本章的入口；原 c0→c1–c9 动画保留。 |
| Omni-67 | P2 · 11/1 首步删去可核对的问题规模 | **关闭** | 固定 `83f2901` 首步补 22 个构造生成帧、采样点、Slow 采样次数与 `22×10=220` 次 Fast 调用，并明确不含结束工作、不是实测延迟；原 #1 恢复 **2/2**。 |
| Omni-69 | P1 · 02/3 末步落下 TP 后没有提出下一章路由问题 | **关闭** | 固定 `09dde67`（含 `e436205`）在两个 TP 进程形成后提出副本路由问题，deep 与 Ch.3 Step 1 一致：A、C 去第 0 份，B 去第 1 份并保存绑定。Step 3 为 **10/10、2/2、12/12、24/24、0 洞**，30 相位通过。 |
| Omni-70 | P1 · 07/7 末步 recap 未接性能验证问题 | **关闭** | 固定 `09dde67`（含 `1f81964`）在同一 0–3 s 尺上形成 2.7／1.4 s 长条，以 Ch.8 Step 1 的测量回答换卡问题。Step 7 为 **10/10、2/2、12/12、24/24、0 洞**，24 相位通过。 |
| Omni-71 | P1 · 09/6 deep 把 segment 与五个 decline 条件写成图上物 | **关闭** | 固定 `09dde67` 把 segment、segment slot、buffer 与五种 decline 条件移到双语 `Implementation boundaries · not drawn`，舞台只保留实际可见对象。Step 6 为 **10/10、2/2、12/12、24/24、0 洞**，24 相位通过。 |
| Omni-72 | P1 · 02 三个部署旋钮缺选择依据与代价 | **关闭** | 固定 `f32ff42` 的三步明确只讲拓扑并回指 ready 章：副本路由、排队、容量和 A/B 分别到 Ch.3／6／13／8；进程分组借用 Learning SGLang Ch.18 Step 5 的 33% 时标明对象与未隔离边界；TP 用 ML Systems Ch.4 Step 1 的 4 ms／5 ms 构造例说明协作代价。三步选择边界 GO，Step 2 的机制 R6=0 纠偏独立保留。 |
| Omni-73 | P1 · 01–05 runtime 部分覆盖过薄 | 有效·全书复核 | 固定 `40d7e6b` 后五章为 **868／963／1,297／1,047／1,290 词**，平均 **1,093**；Omni 03 的已跟踪清理缺口由 Omni-24 关闭，但整组仍须按 plan 来源矩阵补核心机制，字数增长不自动抵消覆盖缺口。固定 `bbbe3aca` 的 Ch.1 新 Step 17 与 `13a317eb` 的 Ch.2 新 Step 7 均已定点 GO，但不抵消其余来源覆盖缺口，不原样返工这两步。 补充（omni-1219-1156 C20）：只归入仍未关闭的 runtime／配置机制覆盖；不重做已定点 GO 的 Ch.1 Step 17、Ch.2 Step 7，也不另立纯动画项。 |
| Omni-74 | P2 · 全书 held reveal 步也显示 `loops` | **已关闭·固定 `65617bdf6c` scoped GO** | 25 步中 24 步保留、唯一 Ch.23 Step 4 摘除；修正审计 104 entries、118 states、24 expected normal-badge steps、failures=[]。原内容分不重评，不扩后续提交或整章。证据 `state/coord-1217-1010-review/fixed-review.md`。 |
| Omni-75 | P2 · 12/2 deep 把 800 ms silence rule 写成台上内容，VAD／full duplex／1 s unit 先用后定义 | 有效·全书复核＋`omni-1210-2340` 补充 | 本步台上只有 VAD turn end，没有 800 ms；移到标记段并注明 `Learning SGLang Ch.21 Step 1`，或在台上补该规则及其来源。用同一段声音解释 VAD 检测语音、800 ms 静默结束一轮；full duplex 是回答时仍接收 1 s audio units，模型每秒选择听或说，不写含混的 `one model listens or speaks`。 |
| Omni-76 | P1 · 01／03 中文手机 deep 长路径横溢 | **关闭** | 固定 `c971b8f5` 给双语长路径、hash、标识符与公式补断行机会；协调复验 Omni 01／03 各 **40/40 drawer 状态**，均零失败、零横溢。Chapter 1 原十二项保持 **120/120**，Chapter 3 保持 **119/120**，Omni-54 与共享焦点圈定 ML-22 独立保留。 |
| Omni-77 | P1 · 12/4 双语手机 deep 长路径横溢 | 有效·定点复审 | 固定 `cae075be` 的英中 360／390／430 px Step 4 `.deep-body` 分别横溢 **72／42／2 px**；长 inline-code 出处路径伸出面板，代表实图可见裁切。给路径补断行机会并复跑双语三宽度 drawer；其余已测 drawer 交互通过。 |
| Omni-78 | P2 · 12/8 英文桌面旧回答区间盖住行标签 | 有效·定点复审 | 固定 `d4f5b908` 的 Step 8 末相把 `OLD REPLY` 文本放在区间矩形之前，后画矩形覆盖文本右缘 **17.241 CSS px**、覆盖面积 **241.377 CSS px²**，实图只读得到 `OLD RE`。移动标签或调整其位置，保留时间区间端点，并复跑英文桌面首末相；中文手机布局不抵消该项。 |
| Omni-79 | P2 · 08/8 桌面结论文本超出所属卡片 | **关闭** | 固定 `89e502c8` 的英文 `voice matches input` 与中文「音色对照输入」在双语桌面和中文 390 px 末相均完整落在所属卡片内，原 **17.883／11.477 CSS px** 溢出降为 **0**；协调 **120 状态、`failures=[]`**。同排 SAME INPUT 正文的独立溢出另记 Omni-80。 |
| Omni-80 | P2 · 08/8 英文桌面 SAME INPUT 正文超出所属卡片 | **关闭** | 固定 `1caced07`（含 `c3ca8091`）的 `sampling · in + out` 文字宽 **118.828125 CSS px**、卡片宽 **157.828094 CSS px**，左右净距约 **19.5 CSS px**，溢出 **0**，`failures=[]`。Step 8 原 #4 恢复 **2/2**，八步完整 EVAL **192/192 GO**。 |
| Omni-81 | P0 · 03/4 abort 前提前清空 `partial_results[A]` | **关闭** | 固定 `d29a1bff` 的 normal 在 phase 2 合并并清空，abort 在 phase 2 保留 `{audio:A0}`，到 phase 3 的 `abort(A)` 后才清空，phase 4 拒收晚到 text。Step 4 **24/24**，协调 **30 舞台状态＋6 deep、`failures=[]`**，最低 **11.760417 CSS px**；k1 的 `rc=1` 回执不影响该提交的独立 verdict。 |
| Omni-82 | P1 · 15/1、4 两类空候选集没有 422／503 对外合同 | 有效·独立复核 | 兼容过滤和健康过滤都只演有候选者；pinned `worker_pool/mod.rs:544-563@3a31bd72` 区分空集，`http_relay/mod.rs:392-397` 与 `error.rs:191-196` 映射 `NoCompatibleWorker`→422、`RouterUnavailable`→503。用同一请求分别上演两种失败，失败前 active 不 +1，已取得的 admission lease 随错误释放。 补充（omni-1218-2136 C22）：分成 Run 1／Run 2 caption 和计数：第二次 B 也 text-only，0 compatible→422，lease 释放且 active 不增加。 |
| Omni-83 | P1 · 12/8 FDB 缺失败样本、分母、同尺时间轴和图外边界 | 有效·独立复核＋`omni-1210-2340` 补充 | 舞台只有有限 `L−S=1.3`、`N−R=1.1`；pinned `unified_v10.py:219-225,423-442,473-501@97252352` 排除 `not_exercised`，其余缺值转 `math.inf` 并分别报 `n` 与 `responses`。补 `not_exercised` 排除、`speaking_at_end`／`no_response` 留作 infinity 的同类样本；先演 A，再分别画 B／C／D 的 S、R、L、W、N 同尺时间轴，解释 `R+0.3`、`R_C=W` 和 recording start/end。台上显示 selected→scored 分母与 stop／reply 两套 cells，把图外规则移到 measurement boundary。12-13 补充：B 必须有自己的 `S_B`、`R_B` 和 old-audio end，再进入 `stop_B`；若刻意复用 A 的 `S=3.0`、`R=4.5`，舞台要明说。12-14 `omni-1213-0748` 候选 20 再确认同一身份桥缺口，finding 保持开放。 |
| Omni-84 | P1 · 09/3 single-flight 缺 leader 异常和 follower timeout | 有效·独立复核 | 当前 A、B、C 全成功；pinned `reference_encoder.py:361-413@3a31bd72` 在 leader 失败时删除 inflight、增加 failed、`set_exception` 并唤醒等待者，`:227-229` 的 follower 只等待自己的 timeout。补 A 失败唤醒 B／C，以及仅 B timeout 而 A／C 继续；显示 inflight 删除后的新 leader，明确 follower timeout 不取消 leader。 |
| Omni-85 | P1 · 14/8 abort transport failure 后缺显式重试释放 | **关闭** | 固定 `86627fd6` 以同一 `req-1` 画出首次 abort 未送达、外部显式重试或 stop、清理后 reservation=false；**21 舞台＋8 drawer 状态、`failures=[]`**，目标 hard gates、transcript 零 diff 与代表实图全过。 |
| Omni-86 | P1 · 10/3 abort 后的 slot 与 CUDA-event 延迟回收被压成一句 | 有效·固定 `cbdbb163` NO-GO；14:00 新增同源证据 | 旧四项已修，协调 **78 舞台＋8 drawer、`failures=[]`**，最低 **10.552979 CSS px**，目标硬门与代表实图通过；但独立冷读 **9/12**，仍分不清 D2H slot 与 codec-state slot，也不知道 `codec_slot` 为何可先归还。把 `state_lock`／同一 stream 的安全理由接到图上，明确 `pinned_free` 是复制完成后可再次分配，区分构造相位与多次 `reap_retired` 的独立完成，并补实际 acquire／release 出处行。`omni-1208-1341` 候选 4 经固定教程独立核对，进一步确认同一 caption／舞台同时承担 35→10、abort、codec-state、chunk-read 与 D2H-copy 完成条件；先单演状态复用，再另一步演 abort 时间线，分别命名两类完成事件。该证据不升 P0、不新增 ID，机械全过不抵消易读未满 12。 |
| Omni-87 | P1 · 02/3 TP 缺 leader／follower、内部队列和外部 I/O 权限 | 有效·独立复核 | 当前请求只进入 process 1，随后两个框一起显示 A；pinned `mp_runner.py:462-530@52aab78e` 让 rank 0 持有外部 endpoint 和 work／abort／admin queues，其他 rank 使用空 `recv_endpoint` 并读内部队列。保留 TP1／TP2 同尺布局，补 `rank 0 leader→internal work queue→rank 1 follower`，标出只有 leader 接外部请求和发下游。12-13 动画补充：同一个请求 A 要逐相经过 rank 0→内部 work queue→rank 1，不能在同一相位同时占满三处。 |
| Omni-88 | P1 · 15/4 双语手机 deep 长 `health.rs` 出处横溢 | 有效·新鲜复测 | 360 px `.deep-body client/scroll=360/401`，390 px 为 `390/401`，430 px 为 `430/430`；长 code 宽 **376.609375 CSS px**。给双语长源码路径补断行机会，复测英中三宽度 drawer-open `clientWidth=scrollWidth`，保留 desktop 与普通页面回归；普通 `mobile` 通过不抵消 drawer 裁切。 |
| Omni-89 | P1 · 01/2–4 缺 `mp_runner` 启动就绪链和启动死亡反例 | 有效·独立复核 | 当前从配置直接得到进程框、设备分组和请求边；pinned `mp_runner.py:792-828@34961b7d` 按 wave spawn、wait ready、register stage、置 `started=True`，`:809-813,879-916` 检查启动期死亡。在设备分组与 request-route 之间补同一 process 的 `spawn→wait_wave_ready→register→started`，另演启动失败阻止 request route；不改已有配置三关。 |
| Omni-90 | P2 · 06/7 SVG accessible name 错报 Step 1 机制 | **关闭** | 固定 `a9033648` 的 SVG accessible name 改用当前步 `caption／captionZh`。协调 **45 状态、`failures=[]`**，Step 7 direct／previous 均描述当前 429／503，恢复旧固定摘要的负控可检出；目标硬门、transcript 零 diff 与冷读通过。 |
| Omni-91 | P1 · 06 全章缺请求地图、合批动机与结尾回收 | 有效·来源复核 | 开场直接从 `SimpleScheduler.collect_batch` 和 5 ms 反事实开始，后续 AR／encoder／vocoder／Router 像孤立例子；末步直接转显存。先用同一真实请求图标出各实现与可选路径，复用第 1 本的共享权重读取动机，末步回收共享计算、空槽等待、容量边界和慢客户端四条判断。 |
| Omni-92 | P1 · 06/5 streaming 合批只有 API 名，没有逐轮输入 | 有效·来源复核 | 当前只有 `ingest／select_step_participants／run_step` 和一次 A+B 输出。用同一 A、B 演三轮：A 未就绪不运行；A+B 就绪共享一次 `run_step`；只剩 A 就绪则单跑，并说明 chunk 先进入各请求 state，中文「合算」改为「共享一次计算」。 |
| Omni-93 | P1 · 06/8 正常 poll 未证明慢客户端 backpressure | **关闭·固定 `384c2da8`** | 固定图用同一客户端暂停／恢复演 direct **0 polls／Q0**，再用明确标为假设的 body pump 对照 **3 polls／peak Q2→1→0**；双方最终均 4 polls、3 帧、EOF。Pending、EOF、HTTP body frame 均有白话定义，pinned `response_body.rs:75-101` 与 relay 文档支持无 body pump／应用队列。旧内容缺口关闭；整步因新增 Omni-112 的易读问题仍为定点 NO-GO，不扩全章。 补充（omni-1218-2136 C28）：历史保留并显示 `drain 2→1 → drain 1→0 → EOF`；不改已通过的 direct／pump 背压机制。 |
| Omni-94 | P1 · 06/7 429／503 的保护边界和 fail-fast 收益不清 | 有效·来源复核 | 两个错误映射没有画出 `client→Router→Worker/Coordinator→pipeline` 中的触发位置，也没有 pending 增长对照。分别标 before worker dispatch／before pipeline submit、全 Router／服务类别桶和 pipeline 槽位；同例比较无 fail-fast 的 pending 2→3→4 与立即 429／503。 |
| Omni-95 | P1 · 06/3 教学 cap 4 先于 shipped cap 1 成为主结果 | 有效·来源复核 | 主面板直接给一次 `encode_batch([A,B,C])`，出厂 cap 1 与 hook 条件只在说明行。用相同 A/B/C 和同布局先画 shipped cap 1 的三次调用，再画 cap 4 且 `hook.can_encode_batch()` 为 true 的一次调用；两者都返回三份完整结果，D 仍错过本次收集。 |
| Omni-96 | P1 · 06/2 一轮产出和 row／token 双重准入未展开 | **已关闭·固定 `8b96df45`** | 固定图上演 A、B 各产一个 token、A 结束，C 通过行数／token 两项教学检查后独立 prefill，再与 B 各产一个 token；C 补 row 0、B 保 row 1，完整算式为 `12+3=15>14 → 8+3=11≤14 → 9+5=14≤14`。build、transcript、目标静态门及 **66 stage＋8 deep states** 通过。中文手机轮次归属余洞另记 Omni-113，Step 2 定点仍 NO-GO，不扩全章。证据 `state/coord-1208-0510-followup/fixed-review.md`。 |
| Omni-97 | P1 · 06/4 mel 列与 30 秒换算缺图，内部等待误称 REJECTED | 有效·来源复核 | 先画 `30 s audio→3,000 columns`，放大一列标 `10 ms of mel features／100 columns per second`；A、B、C 算例不变。把 `C REJECTED · back to pending` 改为 `C DEFERRED · back to pending`，与 Step 7 的客户端 429／503 分开。 |
| Omni-98 | P1 · 06/6 38% 缺机制解释，实验设计词未翻译 | 有效·来源复核 | 保留 `(5.652−4.1)÷4.1=37.9%`，先说明一次调用处理多请求只可能摊薄调用／启动成本，不承诺单 kernel 或普遍提速；解释 50 条 warmup 不计统计、混合参考音频重复三轮，并保留每秒多完成约 1.55 条的正面结论和当前 cap 16 边界。 |
| Omni-99 | P1 · 06/1 5 ms 起点、idle 前提和 AR 首次出现未定义 | 有效·来源复核 | 先演 shipped wait=0，再用同输入对照 5 ms；写明 A 在 0 ms 首到且 `batch_wait_when_idle=true`，截止设在 5 ms，C 于 6 ms 错过。首次把 AR 解释为每轮给每个未完成请求生成下一个 token，反事实不承担全章唯一动机。 |
| Omni-100 | P1 · 06/5 手机图、caption 与控件被拆到多屏 | 有效·实测复核 | 390×844 实测 SVG 高 **964.34375 CSS px**、caption `y=1227.046875`、页面 `scrollHeight=1477`；`no layout breaks` 不覆盖纵向阅读断裂。拆 whole-request 与 streaming 两个共享地图节点，让当前机制、caption 和主控制键尽量同屏，不整体缩小文字。 |
| Omni-101 | P1 · 07/1 抽象算术先于具体放置失败 | 有效·来源复核 | pinned 开场直接做 `60+20=80` 的除法，未先说明要阻止什么故障。先用明确标为构造／单元测试的 `90%×80+20=92 GiB` 申报演出 placement 在 spawn 前拒绝，再回到 60／20 的组成；不得写成生产事故或运行时 OOM。 |
| Omni-102 | P1 · 07/2 fraction、reserve 与多 stage 汇总缺同一算式 | 有效·来源复核 | Step 1 的“单一用途占比”到 Step 2 变成 `total_fraction×card_bytes+total_reserve_bytes`，KV 单独检查与多 stage 求和未连起来。区分两种 fraction，用构造例展开 `R=18 GiB non-KV+2 GiB KV`、`D=fC+R`，另验 `total KV≤C`；两个 stage 各 `50%+20 GiB` 时汇总为 `100%+40 GiB=120 GiB`，标为公式构造而非两次顺序 admission。 |
| Omni-103 | P1 · 07/3 stage／engine 角色与 consumer 生命周期未连起来 | 有效·来源复核 | 舞台已有 `unconsumed→error`、`second consume→error` 和 cleanup，缺的是角色定义与准确生命周期，不是失败原因完全缺席。先定义 stage 是 factory 构建的运行单元、其 SGLang engine 执行推理并分配 KV pool，再演 `read declaration→build engine→consume once→cleanup verifies→start`；零 consumer 在 scope exit 读 `consumed=false`，第二 consumer 在第二次 consume 调用处报错，不画成两份池分配后才发现。 补充（omni-1219-1156 C21）：剩余是 stage／engine 角色及准确生命周期，不是失败原因完全缺席；按既有 finding 补 `read→build→consume once→verify→start`。 |
| Omni-104 | P1 · 07/4 CUDA IPC 权重共享缺 per-tensor 机制 | 有效·来源复核 | 主图已定义 W／alias 并画出两个私有 KV，但共享机制只有一条短箭头，易被读成整个 checkpoint 只有一个 handle；per-parameter／buffer handles 只在 deep。先画两个 replica 各自接请求、leader 的 W 留在 GPU、follower 通过多个 per-tensor handles alias 同一批 parameter／buffer storage，私有 KV 分开；随后再命名，并标明箭头只是多个 CUDA IPC handles 的符号。 |
| Omni-105 | P1 · 07/4 token cap 与 GiB 预算之间缺换算桥 | 有效·来源复核 | 当前只有 `2×30000=60000` 及与 `kv_cache_bytes` 的互斥关系，读者无法把 token 放回显存总账。补 `bytes per pool=30000×b_MOSS`，其中 `b_MOSS` 必须按 MOSS 实际 KV layout 核对，不能套 Qwen 的 96 KB；60,000 只是两个独立 pool caps 的算术和。若不展开换算，明确本步只能比较 token、不能完成 GiB 总账。 |
| Omni-106 | P1 · 07/5 MPS lease plumbing 未解释执行时间共享 | **已关闭·固定 `24eadc3d`** | 固定快照先用同一对 proc0／proc1、同一组 k0／k1 对比普通时间片与 MPS 重叠，明确 `order only · no speed test`；再演 auto 两进程下限、单进程反例、TP 候选排除和跨卡拒绝，固定表分开 process／worker-local CUDA ID／physical GPU／pipeline lease，KV 申报不变。协调核对 pinned 源码，build 100 页、7 步 transcript 双跑同 SHA、readability／deep／zh／英中 mobile 全过；修正探针后 **6 个入口组合、3 个 drawer 组合**均通过，最低可见 SVG 约 **11 CSS px**。主线程实读代表图并完成定点冷读，Step 5 **12/12、24/24、0 内容洞、0 最终显示洞，定点 GO**；独立 reviewer 因 API key 未运行，不声称多人共识。证据 `state/coord-1206-1531-omni106/fixed-review.md`；不扩为全章 GO，后续提交与活跃 dirty 不继承。 |
| Omni-107 | P1 · 07/6 AuK 串行峰值与独占缺同一显存例 | 有效·来源复核 | 舞台已依次唤醒 conditioning→DiT→VAE 并让 B 等 A 释放，缺的是字节公式和定量峰值，不是串行流程完全没画。保留 `text→conditioning→DiT→VAE→audio`，再写 `parallel peak=ΣC_i+fixed`、`serial peak=max(C_i)+fixed`；可用明确标为构造的 `2+6+1=9→6+fixed GiB`，不得冒充 AuK 实测或虚构 host-copy／切换耗时，并解释独占防止两个请求争抢同一 resident slot。 |
| Omni-108 | P1 · 07/6 终态只剩取消，成功交付与 alternative 标识消失 | 有效·来源复核 | 组件相位 11 已写 `alternative`，但成功交付后先让 B 运行、再切回 A 的 alternative；reduced-motion 直接跳终相，最终 transcript 只剩 `A·cancelled`、`B·running`。改成同一 VAE resident 初态分出的两个并排 RUN：RUN 1 `delivered=true→release→B`；RUN 2 `delivered=false+no compute running→cancel()→release now→B`；计算中取消另标 `finish+device synchronization` 后释放。 |
| Omni-109 | P1 · 07/7 延迟比较前缺 thinker／talker 测量拓扑 | 有效·来源复核 | 前六步未重新建立组件，Step 7 直接比较 `TALKER BESIDE THINKER` 与独立 GPU。按 pinned Ch.13 deep 的 PR #1235 记录画 `thinker GPU 4+5／code2wav GPU 5／shared talker GPU 4／isolated talker GPU 2`；thinker 是 TP2，shared talker 只与其中一个 thinker half 同卡，不能画成与未拆分 thinker 同卡。若简化图必须标非测量示意，再接“显存合格后 placement 也改变排队时间”。 补充（omni-1218-2136 C11）：仅补 Ch.07/7 测量拓扑子范围；候选 11 同时仍归 NEW Omni-207，不扩大其他测量范围。 |
| Omni-110 | P1 · 07/1 KV 只展开缩写，未说明用途和增长原因 | 有效·来源复核 | 当前只有 `KV=saved token keys and values`。补最小两帧：生成第 101 个 token 时 attention 复用前 100 个 token 的 k、v 而不重算，每个 token 都增加一份；完整预算另写每 token 字节与所有 live contexts 的求和，不能直接套 Qwen 的 96 KB。 |
| Omni-111 | P2 · 05/7 英文 390 px 控件底边落到首屏外 | 有效·固定 `2f38a611` NO-GO | 英文 390×844 的直接入口和 Step 6→7 入口均测得 `controlsBottom=850.546875`，超出 viewport **6.546875 CSS px**；中文手机与桌面通过。缩短英文手机纵向占用，让当前图、caption 和主控制键同屏，复跑两种入口；不改已通过的 timeout 机制，不扩为全章结论。证据 `state/coord-1208-0041-merge/k1-2f38-review/independent/verdict.md`。 |
| Omni-112 | P1 · 06/8 新术语扎堆且桌面当前面板无高亮 | 有效·固定 `384c2da8` NO-GO | 固定复审易读 **9/12**：R2=0，同一步首次引入 `poll`、HTTP body `frame`、`Pending`、`EOF`、`Q`、`DirectResponseBody`、`body pump`，超过新词 ≤1；R6=1，桌面 `panel.active` 只写 data attribute，rect 的 fill／stroke／stroke-width 不随 active 改变。先把术语定义前移或复用前面步，让本步只承担 direct 与 hypothetical backpressure 这一件新事；再给当前变化面板明确视觉高亮。保留已核对的 0／3 polls、Q0／Q2、EOF／lease、来源边界和章末交棒，不重复返工机制。证据 `state/coord-1208-0240-merge/review/fixed-review.md`。 |
| Omni-113 | P1 · 06/2 中文手机终相把 C 首次 prefill 并入第 1 轮 | 有效·固定 `8b96df45` NO-GO | 中文 390 px 末相页脚写 `第 1 轮：A 5→6 结束 · B 7→8 · C prompt 3→4`，但同一步把 C 的首次计算画在第 1 轮 decode／A 结束之后、第 2 轮 B／C decode 之前。把手机汇总改为分开的两段：`第 1 轮：A…、B…；随后 C 首次 3→4`，保留下一相位 `第 2 轮：B 8→9、C 4→5`；英中、桌面／手机及 direct／previous 入口逐相核对，不改已通过的 row／token 算式。证据 `state/coord-1208-0510-followup/fixed-review.md`。 |
| Omni-114 | P1 · 10/1→8 章首 playback line 没有兑现与回收 | 有效·来源复核 | Ch.9 末问怎样让声音赶在播放前，Ch.10 开场也写 playback line，但八步没有 deadline／chunk gap，Step 8 直接转 Fish。首步建立同一播放轴，画 chunk 播放与下一段 deadline；结尾明确现有吞吐与局部耗时不能证明 chunk 准时，未报告 stall 就写 `not reported`，再交棒 Fish。证据 `state/coord-1208-1400-quality/`。 |
| Omni-115 | P1 · 10/1 `stateless／window／25 old + 10 new` 先于具体帧 | 有效·来源复核 | 先画连续 codec 帧、重叠的 25 个旧输入和只输出的 10 个新帧，再命名 stateless 与 window；旧输出丢弃和 80 ms 对象不能留在 deep。可参照上游 Ch.20 Step 5 的逐窗 `0+10…25+10`，但 caption 与图自写。 |
| Omni-116 | P1 · 10/2 `first window／window kind` 先用后定义 | 有效·来源复核 | Step 2 已用三个 first windows 和 kind 匹配分组，Step 5 才列 `window/first/next`。把最小 first／later 区别和三种 kind 的匹配条件下移前到 Step 2 比较之前，明确 first 与 later 不匹配，不让读者到后面再回头翻译。 |
| Omni-117 | P1 · 10/4 三个测量约定压成一行 | 有效·来源复核 | 将 `8 rows · 20 timings · median averages sorted values 10 and 11` 展开为每 call 8 个请求、每配置 20 次运行、`median=(sorted run 10+run 11)÷2`，并写 lower GPU time is better；保留同尺柱与真实配置，不另造数字。 |
| Omni-118 | P1 · 09/5、10/4–5 graph 因果链与回指顺序错误 | 有效·来源复核 | Step 4 先把 replay 当控制变量，Step 5 又从 key catalogue 开始，到底部才解释 graph 记录 launches。先在 key 前演同一串 `launch→record→replay`，再讲 key 是否匹配。上游 Ch.11 Step 1 只 zoom decode step，record／replay 在 Steps 6／7；修正 Ch.9／10 双语 `Ch. 11 Step 1` 回指，不把它当作已上演机制。 |
| Omni-119 | P1 · 10/6 公平性脚注只有 Talker 与 matched-audio 黑话 | 有效·来源复核 | 在台上解释 Talker 是上游产生 audio codes 的模型、每请求 cap 800 tokens；两组总音频工作量差在 0.076% 内，因此不是一边少做声音工作。依据公开 PR #1101 协议，保留配置边界，不把公平性脚注变成未测量结论。 |
| Omni-120 | P1 · 10/4、6 局部／端到端／首音与播放指标未对齐 | 有效·来源复核 | 主图突出 `−60.5%` 窗口 GPU 时间与 `+10.4%` c16 QPS，但同 PR 的 c64 端到端 `+2.8%`、首音结果和未报告 chunk stall 只在 deep。按 workload／并发／配置分栏补齐同来源边界；不得从 QPS 推断播放不卡，也不编造 60.5%→2.8% 的因果分解。 |
| Omni-121 | P1 · 10/7 Fish 保留输入被画成等价执行状态 | 有效·来源复核 | 共用 `KEEP BETWEEN WINDOWS` 与 `Retained state avoids repeats` 让 Qwen decoder state 和 Fish `codes + sound tail` 看似等价，deep 却正确区分 Fish 保存 inputs。拆成 `execution state · skips recomputation` 与 `retained inputs · reread/crossfade`；总结改为执行状态可省重算、保留输入可平滑接缝。 |
| Omni-122 | P1 · 10/7 MiniCPM-o 的 full duplex 只有名字 | 有效·来源复核 | 行内补 `full duplex = listens while speaking`，再用一句说明一个模型决定何时听或说，支撑后面的 per-session chunk 比较；回指上游 Ch.21 Step 1，不只贴模型标签。 |
| Omni-123 | P1 · 12/4–6 三种裁切没有接到下一次模型输入 | 有效·`omni-1210-2340` 源码复核；`omni-1210-2340` 源码复核；`omni-1215-2042` 候选 29 补入输入身份边界 | Steps 4–6 停在 `KEEP 18 ROWS / 1 SENTENCE / THROUGH UNIT 0`，读者不知道裁切后模型实际读到什么。用同一例子分别展示 Qwen `3 prefill + 15 sound rows`、cascade `Paris is cold.`、MiniCPM-o `unit 0 (0–1.0 s)`，三者都接 `user: No, I meant London.`；同时画出已交付但未听的 200 ms 不进入历史，以及它影响下一次回答的消费者。参照上游 Ch.23 Steps 10–11 的对象连续性，图和 caption 自写。 另查 `NEXT MODEL INPUT` 是增量还是完整 prompt：若原 user context 仍在 session，标为 `NEXT INPUT DELTA` 并点名保存 context 的记录；否则补出该记录，不把 `3 prefill rows` 当作完整上下文。 补充（omni-1218-2136 C31）：让三种裁切记录＋London 实际进入各自下一模型输入，再让同一 Unit 经 `ready→admitted→first output` 形成两类时钟。 |
| Omni-124 | P1 · 12/1 0.5 s 与 output lead 没有归到服务器队列 | 有效·`omni-1210-2340` 源码复核 | 共用 2.5 s 标尺却没有解释 `generated−D=0.5 s` 和 `D−H=0.8 s` 的位置。画 `model → server connection → player` 三行同轴：2.5 s 已生成、2.0 s 已交付、1.2 s 已听；0.5 s 仍在服务器队列，0.8 s 在客户端未播放。另解释 `max_output_lead_ms=1000` 是 pacer 相对首个声音离开后的交付提前量，不把它等同于本例 D−H。 |
| Omni-125 | P1 · 12/3 DROP／ABORT／FENCE 缺少 Session graph 拓扑 | 有效·`omni-1210-2340` 源码复核 | 先画 `client input → target inbox → append → owners → pacer → unread output → connection → player`，再让同一个 old chunk 停在不同位置：仍在队列的丢弃，已提交的工作只在 PREEMPTING 时 abort，迟到的旧 chunk 用 fence 阻挡；客户端已有 2.0 s 不召回。不能并排代码框就让读者自行恢复数据流。12-14 `omni-1213-0748` 候选 24 补充：`6708bd8c` 已有 graph routing 与 DROP／ABORT／FENCE 材料，但 DROP 前仍缺 `dialog → control hook → LLM/TTS` 控制边；该提交只算未审修复，finding 保持开放。12-14 固定 `6708bd8c` 复审为 scoped NO-GO（11/12、23/24、1 内容洞、0 最终显示洞）：graph routing 与 DROP／ABORT／FENCE 已核对，仍缺上述控制边；后续 `3364a4f8` 已补边但只算未审材料，不提前关闭。 |
| Omni-126 | P1 · 12/9→13/1 realtime clocks 与 deployment 交棒断题 | 有效·`omni-1210-2340` 源码复核 | Ch.12 Step 9 从 FDB 延迟统计跳到 WebSocket 注册表和 128 连接，Ch.13 Step 1 却开 text-only/default-speech，而非刚比较的 shared realtime profile。把 socket 生命周期移到 Ch.3 session 主线；Step 9 回收三种策略与 server/listener 两类 clocks，交棒给能同时评估这些 clocks 的 Qwen deployment，或让 Ch.13 先建立 shared realtime profile。 补充（omni-1218-2136 C31）：同候选 31：补裁切记录进入下一模型输入及同一 Unit 的两类时钟；不改既有范围。 补充（omni-1218-2136 C35）：分别补 GPU0／GPU1／CPU 标签、对齐 Step 6 deep／舞台列、改正 Step 7「未画出」声明。 |
| Omni-127 | P1 · 13/5→10 未解决显存溢出就开始 BF16／FP8 A/B | **已关闭·固定 `b72d59a5`** | Step 5 已先把 context cap 降回 32,768，演算 `80.891456−3.145728=77.745728 GB`、余量 `2.254272 GB`；Step 10 要求 BF16／FP8 各自通过显存检查和 readiness HTTP 200 后才固定其余条件做 c=8 A/B。双语舞台、deep 与 numbers 一致，明确这些是构造账目推导，不声称实测 OOM、可运行或赢家；Omni-49 保持关闭。证据 `state/coord-1214-0711-review/fixed-review.md`。 |
| Omni-128 | P1 · 13/1 阶段与进程名称先于职责和请求模型 | **已关闭·固定 `b72d59a5`**；`omni-1215-2042` 候选 15 后续材料，不改关闭 | 舞台已先跟随同一个 image+audio+question→text 请求经过 preprocessing、两个 encoders、mm_aggregate、thinker、decode，再得出六个 stages 共用一个 pipeline process；`text-only` 只限制输出，不限制输入。公开 `config.py:136-147,257-265,412-422` 与 `docs/cookbook/qwen3_omni.md:206-208` 支持该口径。证据 `state/coord-1214-0711-review/fixed-review.md`。 后续材料：Ch.13 Step 1 的 `4+2／4+1+2／5+2` 加数可再标明 GPU 0／GPU 1／CPU；这不属于原 scoped 关闭的重新验收。 补充（omni-1218-2136 C35）：只收设备标签 follow-up，不重开已关闭 finding。 |
| Omni-129 | P1 · 13/3 c=8 首音与 c=1 总耗时缺少同尺边界 | 有效·`omni-1211-1052`＋PR #1235 | 用同尺时间轴分别画请求开始、首个声音和请求结束，不能并排两个不同时钟就下结论。公开 shared／isolated p90 为 `2.697/2.663 → 1.463/1.415 s`，均值 `2.680 → 1.439 s`；单流总延迟高 14–17% 的部分原因包括 thinker→talker 跨 GPU 交接，不编造更细的耗时分解。 |
| Omni-130 | P1 · 13/3 TP2 与 H200 拓扑未解释 | **已关闭·固定 `3068f02d`** | Step 3 已画清两个 TP 进程共同运行一个 thinker：rank 0 leader 在 GPU 4 负责外部 I/O，rank 1 follower 在 GPU 5 接工作队列并运行 code2wav，talker_ar 移到 GPU 2；共享／隔离与两种负载的同尺和证据边界已闭合，未把结果外推成 TP1 更好。剩余数字标签碰撞另记 Omni-150。证据 `state/coord-1214-0921-review/fixed-review.md`。 |
| Omni-131 | P1 · 13/4 显存份额缺少统一分母和内容账 | **已关闭·固定 `e0ca06d1`**；`omni-1215-2042` 候选 19 后续材料，不改关闭 | Step 4 及 Step 3→4→5 接缝 scoped GO：12/12、24/24、0＋0 洞。本例 unset、显式 0.78／0.73 和跳过预留已在首次读图处分清，Step 3 的 H200／TP2 测量与 Step 4 新的 H100／TP1 同卡例已拆开；50 stage＋8 drawer states、failures=[]。证据 `state/coord-1214-1730-review/omni13-step4-audit.log`。 后续材料：可继续解释 `encoder work outside AR` 是 thinker 内图像／视频编码的临时峰值及其 5% 预算含义；已通过的 `78−5=73` 算术不重开。 |
| Omni-132 | P1 · 13/5 常量未定义就代入公式 | **已关闭·固定 `e0ca06d1`** | Step 5 及相邻接缝 scoped GO：12/12、24/24、0＋0 洞。常量、96 KB 构造下限和十进制 GB 换算均在台上；82 stage＋8 drawer states、failures=[]。证据 `state/coord-1214-1730-review/omni13-step5-audit.log`。 |
| Omni-133 | P1 · 13/7 codec／code2wav 与 r0／r1 身份不一 | **已关闭·固定 `e0ca06d1`** | Step 7 及相邻接缝 scoped GO：12/12、24/24、0＋0 洞。r0／r1 已解释为两对独立 `talker_ar + code2wav`，vocoder 名称统一；50 stage＋8 drawer states、failures=[]。证据 `state/coord-1214-1730-review/omni13-step7-audit.log`。 |
| Omni-134 | P1 · 13 章标题承诺调优但缺少完整执行链 | **已关闭·固定 `e0ca06d1`** | Step 9 及相邻接缝 scoped GO：12/12、24/24、0＋0 洞。章题收窄为 deployment choices，启动、两个顺序 HTTP 200、UP 和之后的单变量 A/B 已在台上连成链，不冒充本地实测赢家；130 stage＋8 drawer states、failures=[]。证据 `state/coord-1214-1730-review/omni13-step9-audit.log`。 |
| Omni-135 | P1 · 13/2 mm_aggregate 没有上演输入汇合 | **已关闭·固定 `e55cc3a1`** | Step 2 及相邻接缝 scoped GO：12/12、24/24、0＋0 洞。同一模态变化请求已上演输入分支、`mm_aggregate` 汇合与语音模式把汇合移进 thinker 的差别，只亮当前活跃输出边；18 entries、82 stage＋8 deep states、failures=[]。后续 Omni-137 材料不继承本 verdict。证据 `state/coord-1214-2101-review/omni135-audit.log`。 |
| Omni-136 | P1 · 13/5 构造算术与显存结论脱节 | **已关闭·固定 `e55cc3a1`** | Step 5 及相邻接缝 scoped GO：12/12、24/24、0＋0 洞。台上先给 `80.9 − 80 = 0.9 GB over` 与默认两卡结论，完整乘法留 deep，held-back budget 不重复扣减，回指写全 `Learning SGLang Ch. 19 Step 4`；18 entries、82 stage＋8 deep states、failures=[]。证据 `state/coord-1214-2101-review/omni136-audit.log`。 |
| Omni-137 | P1 · 13/8 pool-full stateless fallback 只有名词 | **已关闭·固定 `040e50bf`** | Step 8 及 Step 7→8→9 接缝 scoped GO：12/12、24/24、0＋0 洞。两个独立 `2×32=64` 状态池全满后仍接收 S，标为窗口间无状态；`min(25,30)+10=35` 帧输入丢弃 25 帧旧输出、只发 10 帧新声音，Step 9 保留播放推导。22 entries、96 stage＋2 reduced＋8 drawer states、84 transitions、failures=[]。不扩全章。证据 `state/coord-1214-2220-review/fixed-review.md`。 |
| Omni-138 | P1 · 11/1–4、8 开场未建立帧、codec 与双循环主线 | **已关闭·固定 `112e83af` 原内容范围** | Steps 1–4、Step 4→5 接缝与 Step 8 各 scoped GO：12/12、24/24、0＋0 洞；帧、codec、双循环、22＋22 帧、strides、call 0、反馈顺序和章末回收已闭合。Step 5 仍为 12/12、23/24、0 内容洞、1 最终显示洞，手机纵向溢出另记 Omni-160，不扩全章。证据 `state/coord-1215-0750-review/fixed-review.md`。 |
| Omni-139 | P1 · 11/3–5 十行 codec、raw／c0 与 KV 规则未闭合 | 有效·`omni-1213-0748` 源码复核（候选 6–8）；`omni-1214-1604` 候选 6–8 补入 | 用同一参考帧画文字与十份 codec embeddings 汇成 Slow 输入，把 `sqrt(11)` 合并公式和 11 份 embeddings 的同一输入位置放到台上；分开 `raw semantic_token`、`sem_id=c0=raw−151,678`（仅限该 checkpoint）和 `c1–c9` 的生产者／消费者／存储／vocoder 去向。KV 在 reset 前定义，跨帧顺序不提前；分开帧内 Fast KV、跨帧 Slow KV、跨请求 prefix、CPU reference cache 与 `extra_key`，用 c0 相同而 c1–c9 不同的 A/B 说明 `extra_key` 必须指纹全部十行， eviction 后允许重算。 补充（omni-1219-1156 C15）：只补 primary latency ranges 的构造边界与来源；不改既有范围或 verdict。 |
| Omni-140 | P1 · 11/6–8 cap、accepted 与 streaming 输出轨不完整 | **已关闭·固定 `e59e1a16` Steps 9–10 scoped GO** | 台上给 `default 1,024｜implementation max 2,048｜context 4,096−1−P` 的 min 预算和 `P=1000` 代入例，说明 EOS 后为何仍跑 Fast，并让同一请求记录经过 EOS／LENGTH／ABORT 三组互斥停止链，再经 Slow→Fast→collector 不收帧后定义 accepted。逐窗展开窗口编号、512 tail 收支和 crossfade，区分 decode input、旧 tail、实际交付的新声音和丢弃的重读声音，避免把 `delays 512 samples` 读成固定播放延迟；`[2,10,90]` 先解释删 raw 与轴含义。固定 `10afc601` 的 Steps 6–8 与相邻接缝各 12/12、24/24、0＋0 洞，27 rows、54 stage＋9 deep states、failures=[]；只余 Steps 9–10 的 streaming／D/H 范围。证据 `state/coord-1215-1010-review/fixed-review.md`。2026-12-17 `omni-1217-1516` 候选 17 补充：Step 7 仍须明确 padding cap 是读取窗口可驻留上限，不是生成量上限；同一 budget 的已生成 `G` 增加时，可读窗口相应收窄，须同步更新逐窗总账。只补已关闭 finding 的来源证据，不重开。 补充（omni-1219-1156 C15）：Step 7 padding-cap 仅补来源；Steps 6–10 已 scoped GO，不重开。 |
| Omni-141 | P1 · 11 全章首次解释后置且跨帧顺序冲突 | 有效·`omni-1213-0748` 源码复核（候选 12–13） | c0 派生、embedding 合并、KV reset、crossfade 和长度上限移到各自首次使用的 stage／caption；章级 prose 只留来源、scope 和未覆盖项。用同一时间轴演 `下一帧 Slow 输入／前向→Slow 采样 raw→Fast call 0 reset inner KV→Fast 1–9`，消除 caption 与 prose 的先后矛盾；修后做只读当前 transcript、不开 deep／章级 prose 的冷读。 补充（omni-1219-1156 C15）：只补 primary latency ranges 的构造边界与来源；Steps 6–10 已 scoped GO，不重开。 |
| Omni-142 | P1 · 10/2 deep 把图外 replay 限制当本步数字 | 有效·`omni-1213-0748` 源码复核（候选 19） | `at most eight rows` 与 published graph batch size 不在本步 slide；移到明确标注的 `Implementation boundary · not drawn` 或 graph-replay 步并保留 pinned 来源。本步 worked numbers 只保留可见的 3 个独立 calls、1 个共享 call 和 3 个输出。 |
| Omni-143 | P1 · 13/6 含义不明的 precision 柱不能支持预算或选择 | 有效·`omni-1213-0748` 源码复核（候选 26） | BF16≈60、FP8≈40、INT4≈30 GB 已标 `exact quantity unstated`，不得再用于部署预算或 precision 推荐。改列组件 parameters、bits/parameter、量化／未量化组件、KV 与 working memory；INT4 只量化 thinker transformer layers，talker／code2wav 仍 BF16。保留 `no measured winner yet`、local A/B 和独立显存／质量证据边界。 补充（omni-1218-2136 C12）：让同一 weight-tile record 从 `? / not checked` 填成 8／4 bit，持续保留排除项 BF16；不得画成现场量化或产生显存赢家。 补充（omni-1218-2136 C35）：补 GPU0／GPU1／CPU 标签、对齐 Step 6 deep／舞台列、改正 Step 7「未画出」声明；不改既有范围。 补充（omni-1219-1156 C24）：仅补 Step 6 precision 柱含义、组件量化边界及独立 KV／working-memory 预算；Step 1、Step 7 属已关闭 Omni-128／133／01／43。 |
| Omni-144 | P1 · 16/2 recovery opt-in 与 graph eligibility 未上演 | 关闭·固定 `75813951` 协调复审 | Step 2 已上演 session-open 内部选项、自动 turn detection、`reply_owner=Dialog` 与 `E=O∧A∧G` 准入；支持图创建 sources／policy 并暂存 A2／A3，不支持图走普通 `INTERRUPT`。Step 2 与 Step 1→2→3 接缝 **12/12、24/24、0＋0 洞 scoped GO**，不扩全章。证据 `state/coord-1215-1310-review/fixed-review.md`。 |
| Omni-145 | P1 · 17/5→18/1 设置生效时机没有交棒 | **已关闭·固定 `e73bd35d` 内容交棒通过；中间相显示洞另记 Omni-162／163** | Ch.17 Step 5 与 Ch.18 Step 1 明确 instructions 用于下一次 prompt，temperature 与 `max_new_tokens_per_unit` 用于下一次 reply，server profile 用于下一次服务器运行；Ch.18 使用新的 constructed session，不重写正在运行的回答 A。两步内容均通过，显示问题独立开放，不扩其他步或全章。证据 `state/coord-1215-1811-review/fixed-review.md`。 |
| Omni-146 | P1 · 20/3 queued 顺序被误作 drain 顺序 | **已关闭·固定 `2de30098` 原机制范围通过；显示洞另记 Omni-161** | 相位 4／5／6 分别发送 `response.output_text.done→response.done→session.closed`，相位 7 才 socket 1000；Step 2→3→4 接缝无新增内容洞。Step 3 因中文手机越框仍 scoped NO-GO，不扩全章。证据 `state/coord-1215-1452-review/fixed-review.md`。 |
| Omni-161 | P2 · 20/3 中文手机终态文本越出所属卡片 | **已关闭·固定 `a49621d802`** | Step 3 与 Step 2→3→4 接缝 scoped GO：12/12、24/24、0＋0 洞。完整终态文本留在所属卡片；13 stage entries、90 stage＋8 deep states、failures=[]，SVG text→own-card containment 通过，原 6.208469 CSS px 越框已归零。证据 `state/coord-1217-0640-review/fixed-review.md`。 | 2026-12-17 |
| Omni-147 | P1 · 20/2、4 失败例只有立即异常，没有 stalled cleanup | **已关闭·固定 `8510a24c` Step 4 与相邻接缝 scoped GO** | adapter 卡住、另一路独立 cleanup、output queue cleared、fatal `cleanup_timeout`、无 `session.closed` 与 WebSocket 1011 的顺序完整；source-derived 变化例未冒充公开测试。12/12、24/24、0＋0 洞，不扩全章。证据 `state/coord-1215-1600-review/fixed-review.md`。 |
| Omni-148 | P1 · 13/5–10 手机主图、caption 与 controls 纵向断裂及最终证据缺失 | **关闭** | 固定 `5e5066b0432a`：Step 10 与 Step 9→10→Ch.14 接缝 scoped GO（12/12、24/24、0＋0 洞），完整固定路线、GPU 0／1、TP1、BF16 余量、HTTP 200 与 A/B 决策记录均保留在手机末相。审计 18 entries、114 stage＋8 deep states、failures=[]，手机 controls 最大底边 840.640625。Steps 5–10 子项至此全部通过；不扩其他章。证据 `state/coord-1215-1711-review/fixed-review.md`。 |
| Omni-149 | P2 · 13 共享 `loops／循环` 出界、碰撞和小字 | **已关闭·固定 `f232d35d`（含 `819af967`）scoped GO** | 全章循环徽标留在图内，不碰标题或越出画面；Step 4 的 H100 TP1 新例与 Step 6 的 `NO GB TOTAL · NO WINNER` 边界保留。direct／previous 各 80 entries，failures=[]；12/12、24/24、0＋0 洞。只关闭本显示范围，不扩其他步、后续提交或全章。证据 `state/coord-1217-0020-review/fixed-review.md`。 | 2026-12-17 |
| Omni-150 | P2 · 13/3 c=8 首音与隔离首音数字标签碰撞 | **已关闭·固定 `f232d35d`（含 `819af967`）scoped GO** | 同一 0–11 秒尺上，首音均值 `2.680 s → 1.439 s` 与结束 `10.0475 s → 9.1875 s` 标签不再相撞；p50／p90 和 shared／isolated 身份保留。12/12、24/24、0＋0 洞，不扩其他步或全章。证据 `state/coord-1217-0020-review/fixed-review.md`。 | 2026-12-17 |
| Omni-151 | P1 · 01 全章 37 步缺少可保持的认知地图 | 关闭·固定 `be9c9b0d` 原范围闭合；中文手机首屏另记 Omni-164 | Step 37 已回收全章五段地图，并把配置、启动、请求处理、运行时和清理接回同一请求主线；Step 36→37 内容 0 洞。中文手机纵向首屏缺口由 Omni-164 跟踪，不扩英文、其他步或全章。证据 `state/coord-1215-2320-review/fixed-review.md`。 |
| Omni-164 | P2 · 01/1/9/28/34 中文手机图、caption 与 controls 未按顺序进入首屏 | 有效·固定 `be9c9b0d` 协调复审 | 中文 360／390／430 px 的 direct／previous 共十五组 case 出现真实最终几何失败；图、caption 或播放控制落在 844 px 首屏之后，破坏阅读顺序。压缩中文手机纵向布局；英文桌面与手机不在本 finding 范围，不扩其他步或全章。 |
| Omni-152 | P1 · 02/3→4 TP 动机与两个 rank 在 SUM all-reduce 后才出现 | 关闭·固定 `e8399cdb` 原机制范围闭合；英文手机裁切另记 Omni-165 | Step 4 先把同一 stage 的四个权重切成两个 rank 各两个，再让同一部分积 `17 + 53 = 70` 经 SUM all-reduce 回到两个 rank；rank 不等于 SPG stage，Step 3→4→5 内容 0 洞。英文手机 phase 2 的长句裁切由 Omni-165 跟踪，不扩其他步或全章。证据 `state/coord-1216-0031-review/fixed-review.md`。 |
| Omni-165 | P2 · 02/4 英文手机两个 TP rank 的权重句右侧裁切 | 有效·固定 `e8399cdb` 协调复审 | 英文 360／390／430 px phase 2 的 `now: two TP ranks form; each gets two weights on its own GPU` 右侧越界；direct／previous × 三种手机宽度共六条真实最终几何失败，其他相位与中文路径无同一问题。缩短句子或给该相手机布局换行，保留两个 rank 各持两个权重的事实；本项仅记录 Step 4 英文手机最终显示，不扩其他步或全章。证据 `state/coord-1216-0031-review/k1/full-matrix/report.json`、`k1/full-matrix/s4-en-390-direct-p2.png`。 | 2026-12-16 |
| Omni-166 | P2 · 05/1／2 英中手机 controls 越过首屏 | **已关闭·固定 `2b94742906` Steps 1／2 与相邻接缝 scoped GO** | 两步各 12/12、24/24、0＋0 洞；正确 Ch.5 审计 28 entries、112 states、84 transitions、minFont 10.76、failures=[]，另 8 个双语抽屉状态。手机改为 304-unit 图后恢复舞台→caption→controls 顺序，不改其他步、后续提交或全章。证据 `state/coord-1217-2230-review/fixed-review.md`。 | 2026-12-17 |
| Omni-167 | P2 · 03/9 与 04/1 英中手机 controls 越过首屏 | 有效·固定 `dcc016a1` 协调复审 | Ch.3 Step 9 的 390 px direct／previous 终相 controls 底边中文 **1638.03125**、英文 **1660.109375**；Ch.4 Step 1 三相中文 **885.21875**、英文 **978.46875**，均超过 844 px。Step 9 审计 **16 entries、36 stage＋8 deep states、18 failures**，Ch.4 Step 1 **4 entries、12 states、6 failures**，两步及跨章接缝共享同一纵向阅读断裂。压缩手机布局，让舞台→caption→controls 按顺序进入首屏；两步各 scoped NO-GO（12/12、23/24、0 内容洞、1 最终显示洞），不改已通过的请求所有权、就绪门槛与交接机制，不扩其他步或全章。证据 `state/coord-1215-1920-review/omni03-step9-final/report.json`、`omni04-step1/report.json`、`omni03-04-seam-final/report.json`。 | 2026-12-16 |
| Omni-168 | P1 · shared source notes 打开后回到正常文档流并压缩舞台 | 有效·`omni-1215-2042` 候选 36 fresh DOM 复核 | 章末 source notes 的 `::details-content` 为 `position:static`，不是独立 floating 面板。fresh probe 复现桌面打开后 document **900→2663 px**、canvas **26 px**，中文 390 px document **6892 px**；读者失去当前图与阅读上下文。让 source notes 与 Deep dive 分别通过桌面／手机打开态、滚动、Enter／Space／Escape 检查，保留各自语义。证据 `state/coord-1216-0500-review/quality-intake.md`、`quality-probe/report.json`。 补充（omni-1218-2136 C14）：notes 打开时在捕获阶段拦截左右键，并加入 `shiftKey` guard；覆盖文本选择及桌面／手机，不改 Omni-168 已审布局范围。 | 2026-12-16 |
| Omni-169 | P1 · Ch.13 Steps 3／5 未定义前景变量使 SVG 标记变黑或消失 | 有效·`omni-1215-2042` 候选 37 fresh computed-style 复核 | 受影响的 circles 计算为 `fill:rgb(0,0,0)`、lines 为 `stroke:none`，邻近文字为 `fill:rgb(28,27,25)`；根因是 SVG primitives 使用未定义的 `var(--text)` 且没有 fallback。改为继承项目已定义的前景变量，并用 idle／removed 负控检查 computed fill／stroke；不凭静态源码推断视觉通过。证据 `state/coord-1216-0500-review/quality-intake.md`、`quality-probe/report.json`。 | 2026-12-16 |
| Omni-170 | P2 · Ch.18 Step 4 与 Ch.18→19 接缝手机 controls 越过首屏 | **已关闭·固定 `f755fea11c` 已审范围 scoped GO** | Ch.18 Step 4、Ch.19 Step 1 与相邻接缝各 12/12、24/24、0＋0 洞；中文桌面 Step 2 code card 同范围通过。固定 preview 的 Ch.19 Step 1 为 10 entries、42 stage＋8 deep＋2 reduced states、failures=[]，maxPhoneControlsBottom=827.078125；open-patch／session 链与最终 `nodeRecap=true` 保留，接缝 8 entries、failures=[]。Vite dev step-0 失败只记 harness 现象，以 5058 固定 preview 为准。不扩其他步、后续提交或全章。证据 `state/coord-1218-0050-review/fixed-review.md`。 | 2026-12-18 |
| Omni-171 | P2 · Ch.19 Step 4 英文 430 px 终相两侧轻微溢出 | **已关闭·固定 `c6c7f05891` Step 4 与相邻接缝 scoped GO** | Step 4、Step 3→4→Ch.20 Step 1 接缝各 **12/12、24/24、0＋0 洞**；固定 build **139 页**，审计 **13 stageEntries、68 stage states、2 reduced states、8 deepEntries，failures=[]**。保留 `adopt(previous)` 只复制 `session_language` 与 realtime close 交棒，不改已通过的 session node replacement 机制，不扩其他步、后续提交或全章。证据 `state/coord-1218-0200-review/fixed-review.md`。 | 2026-12-18 |
| Omni-172 | P1 · 14/1、3、5 coordinator 位置与 queue.get() 交付链缺位 | 有效·源码复核；omni-1216-0323 候选 1 | 台上只有 `GENERATOR → API PROCESS → READER`，socket 仅在脚注出现；从 Step 1 起持续画出 `generator → coordinator queue（API 进程内、计入）→ Coordinator.stream(): queue.get() → HTTP runtime/socket（不计入）→ client`，把 `10−4=6 s` 明确为仍留 coordinator queue，并注明离开这本账不等于已经播放。 | 2026-12-16 |
| Omni-173 | P1 · 14/2 字节口径与 3.1 小时容量例缺当前步展开 | **已关闭·固定 `60dbb8b8` Step 2 与 Step 1→2→3 接缝 scoped GO** | 已写清只数顶层 `bytes`、键名无关、文字与嵌套值不计，构造流形成 `6 + 0 + 0 + 10 = 16 B`；`96,000 B/s = 24,000 samples/s × 4 B/sample` 量纲闭合。约 3.1 小时限定为合计未读内部声音，N 路相等流才为 `3.1/N`，不是 request deadline。定点 **12/12、24/24、0＋0 洞**；审计 **46 stage entries、166 stage states、24 deep entries、failures=[]**。审计元数据的 Omni-172 误标已存证，不扩其他步或全章。证据 `state/coord-1216-2040-review/fixed-review.md`。 | 2026-12-16 |
| Omni-174 | P1 · 14/3 idle clock 与 chunk 身份未连成规则 | 有效·源码复核；omni-1216-0323 候选 3 | 先在本步说明 `queue.get()` 会重置 idle clock，而 chunk 是一条新到的消息：其顶层 bytes 增加积压，但不证明读者取走过旧消息，因此不重置时钟；同时高亮 `queue.get()` 的位置，为下一步按最久未读取者选择失败流建立用途，不把读取、交付和播放合成一个动作。 | 2026-12-16 |
| Omni-175 | P1 · 14/8 请求记录与 ID 占用生命周期断裂 | 有效·源码复核；omni-1216-0323 候选 6 | 当前仅并置 `reserved`、`requests`、`output so far = {}` 和 `abort not delivered`；改为同一记录时间线：`create req-1 → RUNNING + stream queue → cap failure: FAILED、partial_results cleared、queued audio=0 → 构造例 transport 不可用导致 abort 未送达 → 记录保留、ID 仍占用、同名新请求被拒 → 外部 retry abort 或 stop coordinator 后释放`。首格定义 `requests`、`partial_results`、`delivered`，并注明 transport 不可用只是本构造例的首次失败原因。 | 2026-12-16 |
| Omni-176 | P1 · 14/4 淘汰选择规则未与触发者区分 | **已关闭·固定 `df7c1afd` 已审机制范围** | 已明确不淘汰触发者，在 positive-backlog streams 中选择 queue-read timestamp 最旧者，不写成最大积压或更广 fairness guarantee。Step 4 仍为 12/12、23/24、0 内容洞、1 最终显示洞 scoped NO-GO；过渡与静态标签交叠另记 Omni-182，不扩其他步或全章。证据 `state/coord-1216-2150-review/fixed-review.md`。 | 2026-12-16 |
| Omni-177 | P1 · 14/6 abort 的对象与后续作用太抽象 | 有效·源码复核；omni-1216-0323 候选 11 | 台上只有 `ABORT the generator`；补清 generator 是仍在为该请求产生音频的 stages，abort 向 unfinished stages 广播 `req-1`，使其停止该请求的未来工作；随后删除 queued audio，reader 收到 stream failure。保留 running/finished 两栏，以区分尚未完成与已经完成的工作。 | 2026-12-16 |
| Omni-178 | P1 · 14/8 abort 与 stop coordinator 作用域未区分 | 有效·源码复核；omni-1216-0323 候选 13 | 两个选项并排出现，容易读成等价操作；在选项旁直接标 `await abort("req-1") · this request only`，以及 `stop coordinator · fail every request it still owns, not only req-1 · shutdown path`。 pinned `stop()` 还会清空 `requests` 和 `partial_results`，作用域说明不能只留在 deep。 | 2026-12-16 |
| Omni-179 | P1 · 15/9→16/1 章位表述过时且缺咳嗽交棒 | 有效·源码复核；omni-1216-0323 候选 15 | Ch.16 已在 ready roster 中，Ch.15 的 MDX 与英文 deep 仍自称 final chapter，末步又只谈 RESET；改为 serving part 的收尾，并在 Step 9 增加 `If a cough produces no words, can the interrupted reply resume?`，接入 Ch.16 Step 1 的三段声音。既有 Omni-04 是旧 roster 收缩时的关闭，不覆盖当前 ready roster，也不在此重开。 | 2026-12-16 |
| Omni-180 | P1 · 15/7 deep 把图外 speech_batch 数字写成图上内容 | 有效·源码复核；omni-1216-0323 候选 16 | 英文 deep 的 `On the stage` 声称三件 `speech_batch` 产生 `+3/-3`，实际 slide 与 transcript 只有普通请求 `0→1→0`；把该句移到双语 `Source background · not drawn`，或另加独立的三件 batch 卡，依次上演 `SELECT 0→3 / UPLOAD 3 / HEADERS 3 / RELEASE 3→0`，不得混入普通请求动画。 补充（omni-1219-1156 C16）：仅保留 Step 7 deep 图外 `speech_batch +3/-3` 与普通请求 `0→1→0` 的不一致；count／recency 已实际改写。 | 2026-12-16 |
| Omni-181 | P1 · 18/2 hot settings 缺声明到 capability 的生成链 | **已关闭·固定 `409199bf` Step 2 与相邻接缝 scoped GO** | Step 2 与 Step 1→2→3 接缝 **12/12、24/24、0＋0 洞**；`ports.hot_settings={instructions,sampling}` 的构造 profile 声明已生成 capability，再进入 accepted record，并保留不支持时的拒绝边界。审计 **18 entries、130 stage states（含 reduced-motion）、16 deep states、failures=[]**。不扩其他步、后续提交或全章。证据 `state/coord-1217-0531-review/fixed-review.md`。 | 2026-12-17 |
| Omni-182 | P2 · 14/4 previous 入口 phase 0→1 过渡与中文静态标签交叠 | **已关闭·固定 `4cb7528ba9` Step 4 与相邻接缝 scoped GO** | 英中 previous 入口 phase 0→1 的真实过渡有旧／新读出卡重叠，中文静态检查另有七处标签交叠；稳定帧 `overlaps=[]` 不能推翻定时过渡证据，中文 `KEPT` 失败是「保留」文案误报。Step 4 保持 scoped NO-GO，Omni-176 的已审机制范围关闭；只修本步显示，不扩其他步或全章。证据 `state/coord-1216-2150-review/fixed-review.md`、`omni-audit/`。 | 2026-12-16 |
| Omni-183 | P1 · 16/2–3 恢复身份与因果链不够具体 | **已关闭·固定 `836a3bea4d` Steps 2／3 scoped GO** | 先固定本次 streaming ASR replacement 的 recognizer／session／reply identity，再解释 Run S 为何能等、Run U 为何走 INTERRUPT；统一 `3 → 7`、effective-component contract、policy 和 ReplyContext 的白话，保留 accepted-prefix replay 与未 accepted suffix 边界。候选 1／2／4／6／28／29／35 与另一报告 3–6／34–35 合并，不重开 Omni-144。 | 2026-12-17 |
| Omni-184 | P1 · 16/5 ASR HTTP 500 后的关闭游标与事件顺序 | **已关闭·固定 `93121db174` Step 5 与 Step 4→5→Ch.17 接缝 scoped GO** | 同一 S2 已演 `S1 final 空 → S2 HTTP 500 → task 存 error、无 final → output read 失败并取消 ASR task、client.aclose() → node close → output-routing error → graph close`；不清空 active reply turn、不调用 reply-finish、A 不恢复。12/12、24/24、0＋0 洞；12 entries、102 stage＋12 deep states、failures=[]。不扩其他步、后续提交或全章；Omni-195～197 独立开放。证据 `state/coord-1217-1320-review/fixed-review.md`。 | 2026-12-17 |
| Omni-185 | P1 · 16/1–3 首现角色与策略术语未解释 | 有效·omni-1216-1307 独立 intake | 用同一 cough／false barge-in 例子解释 VAD、ASR、Dialog、LLM/TTS、reply owner、policy、ReplyContext、fence；先具体事件再抽象名，删除未解释的并列术语。候选 6／8／11／12／14／30。 | 2026-12-17 |
| Omni-186 | P1 · 16/4 request supersession 的监听与清理未上演 | 有效·omni-1216-1307 独立 intake | 固定 request／reply ID，展示新 request 怎样替换旧 listener、取消 pending future、忽略 late event，以及 snapshot 与 live state 的边界。候选 15／16／17／31。 | 2026-12-17 |
| Omni-187 | P1 · 16/4 close 后并发事件的结果未分清 | 有效·omni-1216-1307 独立 intake | 说明 close 与 in-flight request／ASR event 并发时哪些结果被丢弃、哪些状态已提交，避免把 finally／cleanup 画成无条件成功取消。候选 18／19。 | 2026-12-17 |
| Omni-188 | P1 · 17/1／5 policy 与 reply ownership 跨步身份断裂 | 有效·omni-1216-1307 独立 intake | 让同一 reply／policy ID 从 barge-in 映射到 recovery，解释何时新建、何时继承、谁拥有后续输出。候选 21–27。 | 2026-12-17 |
| Omni-189 | P1 · 17/3 空 ASR final 被画成虚假的 `0` | 有效·omni-1216-1307 独立 intake | 区分「没有词」「空文本」「识别失败」和可计数的文本结果，图上不制造实现没有返回的数值。候选 32／33。 | 2026-12-17 |
| Omni-190 | P1 · 17/4 cancel 请求与完成状态混用 | 有效·omni-1216-1307 独立 intake | 展示 cancel request、handler observed、work stopped、resources released 的可区分状态，不把发送 cancel 当作已停止。候选 34／35。 | 2026-12-17 |
| Omni-191 | P1 · 16/1 普通 barge-in 与角色图尚未建立 | 有效·omni-1216-1921 独立 intake | 在 false barge-in 定义前，用同一回答被打断的场景说明听者声音→VAD/ASR→Dialog 决策→LLM/TTS 生成→server/pacer 交付→device 播放，再比较成功的空 final。候选 1。 | 2026-12-17 |
| Omni-192 | P1 · 16/1／3 fence 组件边界与 recognizer gate 不清 | 有效·omni-1216-1921 独立 intake | 分别画停止播放、丢弃未播声音、取消模型工作、保留 heard history；说明 gate 读取哪个 recognizer／reply ID，避免把 fence、INTERRUPT、cancel requested 当成同义词。候选 2／7。 | 2026-12-17 |
| Omni-193 | P1 · 24/1 profile discovery 与默认值语义未展开 | 有效·omni-1216-1921 独立 intake | 区分 policy、channel、server defaults、effective settings、model identity；先展示发现顺序和具体字段来源，再进入修改。候选 8／28／30。 | 2026-12-17 |
| Omni-194 | P1 · 24/2–3 PATCH 准入、hot/new-session 差异与 downstream 映射缺失 | 有效·omni-1216-1921 独立 intake | 展示完整 policy gate、accepted／rejected 分支、每字段生效代际、unknown field／generation／policy update error，以及 accepted record 到下一请求的实际映射。候选 9–16／27。 | 2026-12-17 |
| Omni-195 | P1 · 24/3 epoch、时间戳与乱序更新未讲清 | 有效·omni-1216-1921 独立 intake | 用两个具体 update 解释 epoch／micros 谁生成、怎样比较、late update 为何不覆盖新值；统一 stream playback ID 别名。候选 17–25／29。 | 2026-12-17 |
| Omni-196 | P1 · 24/4–5 unsupported control 与 server error 路径缺失 | 有效·omni-1216-1921 独立 intake | profile 不支持时走明确拒绝／只读分支，不能把默认值当成功；区分 client validation、server rejection、transport failure 与 UI 呈现。候选 26／31。 | 2026-12-17 |
| Omni-197 | P1 · 16/3 接管与取消的完成条件混在一起 | 有效·omni-1216-1921 独立 intake | `takes over` 拆成 ownership transfer、旧工作取消请求、旧资源释放；说明何时允许新输出、late event 如何被隔离。候选 32／33。 | 2026-12-17 |
| Omni-198 | P2 · 26/1–6 手机 controls 越出首屏、纵向阅读断裂 | **已关闭（`7b57044766` 已审范围）** | 固定生产 CSS 跟进复审的六步、各相邻接缝及 Ch.25→26 入口各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO；最终审计 78 entries、276 stage＋42 reduced＋48 deep states，failures=[]，上一轮 18 条 direct reduced-entry 手机纵向预算失败为 0，最大 controls bottom 839.375 < 844 CSS px。关闭不扩更晚 `c5a6bfff37`、`3776385b11`、其他章或全章，Ch.26 保持 ready:false。证据 `state/coord-1219-0430-review/fixed-review.md`、`omni26-audit/`。 | 2026-12-19 |
| Omni-199 | P2 · 26/1–6 手机标题与图例碰撞 | **已关闭（`ad17a1d7c8` 已审范围）** | 固定六提交复审的标题／loops／图例交叠为 0；六步各 12/12、23/24、0 内容洞，唯 Omni-198 的 1 组手机纵向显示洞使各步 scoped NO-GO。关闭不扩更晚 `32ed963380`、其他章或全章。证据 `state/coord-1219-0130-review/fixed-review.md`、`omni26-audit-v4/`。 | 2026-12-19 |
| Omni-153 | P1 · 03→04→05→06 章间接缝丢失恢复对象与等待关系 | **已关闭·固定 `21828acb` 协调复审** | Ch.3 Step 4、Ch.4 Step 1、Ch.5 Step 7、Ch.6 Step 1 与各自相邻接缝各 scoped GO：12/12、24/24、0＋0 洞。S#8 请求身份、one-shot readiness、SHM 超时清理与 marked KV retained pending／lease、另起就绪 Llama 共享 16 GB 权重读取已串起；不扩其他步、后续提交或全章。证据 `state/coord-1216-0143-review/fixed-review.md`。 |
| Omni-154 | P1 · 23/3 对齐帧到 base64 WAV 的输出消费者缺失 | **已关闭·固定 `52825375` 协调复审**；`omni-1215-2042` 候选 35 后续动画材料，不改关闭 | Step 4 与 Step 3→4 接缝 scoped GO：12/12、24/24、0＋0 洞。同一组 aligned frames 经 PCM16、44-byte WAV header、base64、`choices[0].message.audio.data` 到调用方写入 `accompaniment.wav` 的消费者链闭合；不扩其他步、后续 `a9968054` 或全章。证据 `state/coord-1216-0410-review/fixed-review.md`、`omni/coord-omni154/report-s4.json`。 后续动画材料：可让同一 payload 卡的 PCM bytes、WAV bytes、base64 chars 与 HTTP／caller 去向随相位变化；原 scoped GO 不扩、不重开。 | 2026-12-14 |
| Omni-155 | P1 · 13/10 fit、readiness 与 A/B 仍是计划卡 | **已关闭·固定 `ddad4c15`（含 `a9968054`）** | Step 10 与 Step 9→10 接缝 scoped GO：12/12、24/24、0＋0 洞。BF16 纸面算术、FP8 `UNKNOWN`、runtime/readiness `NOT RUN` 与每臂 5 个空 `run 1/5` 模板均如实呈现；changing-record 图例只在 phases 1–6 出现，phase 0 无 changing run，phase 7 无 winner，不把未运行写成测量结果。18 entries、130 stage＋2 reduced＋8 deep states、failures=[]。不扩其他步、后续提交或全章。证据 `state/coord-1216-0500-review/fixed-review.md`。 | 2026-12-16 |
| Omni-156 | P1 · 18/4→19/1 profile 重启与 400 ms node override 没有交棒 | **已关闭·固定 `ad57be89` 机制范围** | Ch.18 Step 4 已把同一个 session S 和 `params.nodes.tts.sentence_pause_ms=400` 交给 Ch.19 Step 1，启动 profile 仍为 200 ms；S 创建时 override 与需重启的 profile 上限已分清。Step 4 与 Ch.18→19 接缝仍为 scoped NO-GO（12/12、23/24、0 内容洞、1 最终显示洞），共享手机几何另记 Omni-170，不扩其他步、后续提交或全章。证据 `state/coord-1216-0600-review/fixed-review.md`。 | 2026-12-16 |
| Omni-157 | P1 · 05/2–3 fan-out 的 per-target Pending／ACK 只在 deep | 关闭·固定 `223df018` 复审通过（已审机制范围；Omni-166 继续开放） | 台上至少演两个 target 各自 Pending／ACK 的独立变化，再说明共享资源何时才能释放；当前单 target 插画不能支撑一次 ACK 与全部读者之间的结论。保持 pinned per-target 语义，不把广播简化成一次全局确认。 固定复审：Step 2 为 12/12、23/24、0 内容洞、1 最终显示洞 scoped NO-GO，Step 2 的手机几何另归 Omni-166；Step 3 与相邻接缝为 12/12、24/24、0＋0 洞 scoped GO。只关闭本条已审机制范围，不扩其他步、后续提交或全章。 补充（omni-1218-2136 C26）：补 `A→code2wav` 的 pending／资源终态卡，两个 target 分别收尾；不以一次全局释放替代，也不重开旧 scoped GO。 |
| Omni-158 | P1 · 09/5–6 CUDA graph 被压成“匹配就 replay” | 关闭·固定 `5b3cceea` 复审通过 | 在同一 graph 例中演 `WARMUP_ITERATIONS=3`、capture 资格检查、成功发布和失败清空全部 graphs；分别核对 segment／device／process 条件。说明通用 graph fallback 为何覆盖不了这些生命周期，不把 capture 成功当成唯一状态。 |
| Omni-159 | P1 · 15/6 least-requests 的 selector lock 没有进入并发例 | 关闭·固定 `ef999f26` 协调复审通过（已审机制范围；Omni-149 继续开放） | Step 6 与 Step 5→6→7 接缝 scoped GO：12/12、24/24、0＋0 洞。R1 持锁读取 `[2,0,0]`，选择 B 并写完 active／recency 才释放；R2 随后读取 `[2,1,0]` 并选择 C。锁只覆盖这组 worker 的选择与写回，active 不是 GPU 用量或 worker 队列。48 条共享 `loops／循环` 几何失败仍归 Omni-149；8 条过期 exact-text 与 1 条 reduced-motion 探针预期不另立 finding。不扩其他步、后续提交或全章。证据 `state/coord-1216-1450-review/fixed-review.md`。 |
| Omni-160 | P2 · 11/5 中文手机舞台、caption 与步进控制纵向阅读断裂 | **已关闭·固定 `a49621d802`** | Step 5 与 Step 4→5→6 接缝 scoped GO：12/12、24/24、0＋0 洞。保留 Slow 反馈／采样先于 Fast 重置；手机颜色、对象图例和 KV 转变通过。8 entries、22 states、failures=[]，controls 最大底边 843.390625 < 844。证据 `state/coord-1217-0640-review/fixed-review.md`。 | 2026-12-17 |
| Omni-162 | P2 · Ch.17 Step 5 中间相截断 cut note 且焦点框穿字 | 有效·固定 `e73bd35d` 协调复审 | 英文手机 phase 3 的裁切说明右侧截断；英文桌面 phase 2 的 `position known: next audio ready` 碰焦点框右边。扩大中间相 note／焦点框的文本安全区，不隐藏截断文字，也不只修最终相。内容交棒已通过并关闭 Omni-145；本项仅记录 Step 5 中间相显示，不扩 Step 1／3／4 或全章。证据 `state/coord-1215-1811-review/omni145-audit/report.json`、`omni145-audit/17-interrupted-reply-history-s5-en-390-p3-highlight.png`、`omni145-audit/17-interrupted-reply-history-s5-en-1440-p2-highlight.png`。 | 2026-12-15 |
| Omni-163 | P2 · Ch.18 Step 1 英文手机 token／temperature 文案穿过 A 卡边框 | 有效·固定 `e73bd35d` 协调复审 | 英文手机 phase 0 的 token／temperature 解释穿过 A 卡下边框，中文同相有对应候选，导致设置值、应用时机和卡片容器互相穿插。调整卡高、文字区或焦点布局，保持三种生效时机和「不改写回答 A」可见。本项仅记录 Step 1 中间相显示，不扩其他步或全章。证据 `state/coord-1215-1811-review/omni145-audit/report.json`、`omni145-audit/18-session-settings-s1-en-390-p0-highlight.png`。 | 2026-12-15 |


### Voxt 全书报告：本轮入库 10 个 P0

`state/quality/voxt-1127-0911.md` 的 **27 项**已逐项裁定：本轮按上限只入库 **10 个 P0**，其余 **P1 11／P2 6** 保留在原报告，下一轮继续按优先级去重入库，未提前关闭。独立抽查证实 01／03／04 的组件只有 URL 初始化或 `matchMedia`、没有机制相位，16 章仍为 `ready:false`，11/6 的问题没有 ready 章承接；另复算 09/7 的键数冲突，支持该报告的事实基础。`4c4a536..c18be7e` 没有这些 P0 目标组件或 deep 的后续 diff，Voxt 10 的新教程提交不并入本批，也不继承这里的裁定。

EVAL 已合入五条建议：舞台到 deep 反向完备、字段数与互斥组合验算、权限消费者映射、比较卡实际值、性能负结果与跨文件落点。备份为 `state/quality/EVAL.md.before-voxt-1127-1010`。本轮没有重跑这 11 章的完整浏览器矩阵，不据报告或 `deep-check ok` 改各章分数。

固定 `429f98f6` 关闭 Voxt-28／29／30 时，台账为 **4 项有效、26 项已关闭**；当时开放 **P0 2 / P1 1 / P2 1**。Voxt 21 恢复 **144/144 GO**。此前固定 `ff93148b` 新增 Voxt-28／29／30，固定 `3df076ef／2f02ff16` 关闭 Voxt-25／26／27，Voxt 07 恢复 **120/120 GO**，Voxt 09 恢复 **216/216 GO**，既有机制 verdict 不回退；Ch.12 的 `1f5b0f74` 小字修复只记定点呈现 GO，不改变 finding 计数。此前固定 `49bb89a5` 关闭 Voxt-08 并新增 Voxt-26／27，固定 `c971b8f5` 关闭 Voxt-07 并新增 Voxt-25。

| ID | finding | verdict | 当前理由或返工点 |
|---|---|---|---|
| Voxt-01 | P0 · 01/1–4 session 创建、晚到与取消没有过程 | **关闭** | 固定 `05942e3` 的四步机制 R6 **8/8**：Step 3 分清 same-session 问答、接受色与当前相位，`write` 公式含 `¬ended(r)`；Step 4 先标 cancelled，再分别检查识别／整理两种互斥晚到结果并不交付，保存 `cancelled/empty`。手机 deep 公式裁切另记 Voxt-12。 |
| Voxt-02 | P0 · 02/1–3 按键消息与权限结果静态 | **关闭** | 固定 `5e777c3` 的 phase 6 只有 Go `idle`，phase 7 消息箭头与 `idle→START` 同相；三步机制 R6 **6/6**。手机 deep 横溢另记 Voxt-11，不回退本项机制 verdict。 |
| Voxt-03 | P0 · 03/5–6 滤波与 VAD 只有 reveal | **关闭** | 固定 `cc6527b` 的 Steps 5／6 定点 GO：50 Hz 副本实际降到 0.151 倍、200 Hz 不变；VAD 顺序扫描、安静段归零并标清最长连续一段。90 状态与三个负控通过；共享 drawer 焦点仍归 ML-22，不 reopen 本项。 |
| Voxt-04 | P0 · 04/1–7 draft、切分、合并与 Final 机制不足 | 有效·全书复核 | 当前为 M1／R6；draft 就地删除线可保留，其余 stop→WAV→Final、切分合并和 preview→Final 仍需在同一对象上发生，不再笼统指控全章静态。12-08 补充：Steps 4–5 终相与 transcript 去掉 quietest scan／tie 和两段源文本，只剩 cut 与 joined result；需保留 `8.7 energy 9; 8.6 tie keeps first` 的依据。教程 `SpeechRecognitionRoutes.svelte:369-377,403-423`、`voxt-speech-recognition-routes.en.md:173-175,201-207`；公开 `internal/asr/split.go:26-30,62-99`。12-17 `voxt-1217-1326` 候选 10 补充：Step 9 的 `endpoint · model · key` 未解释 `endpoint`，须就地写 `endpoint = the service URL that receives the model request`，需要时再把 URL、model name 和 API key 分行。另保留后段帧 `end` 与 source cue 的纳秒／毫秒／SRT 时间戳对应到导出记录的补充，别只保留文本；两项互不替代，Voxt-206 已关闭范围不重开。 |
| Voxt-05 | P0 · 05/1–5 请求正文和 Authorization 组装不足 | **关闭** | 固定 `62bcbbc3` 让同一请求对象完成地址选择、文字／模型名进入 body 和完整 key 移入 Authorization；body 始终无 key。Steps 2／5／6 的 **18 入口全相位矩阵**无裁切、碰撞或 paint 失败，钥匙最终可见。Step 6 手机说明行越界另记 Voxt-24。 |
| Voxt-06 | P0 · 06/1–8 prompt、分片答案与失败出口机制不足 | **关闭** | 固定 `18a0d266` 的同一消息列表只换 user 槽，同一回答格完成去标签／保标签／组合正文、三片有序合回和 echo 重试失败，截断文本移入答案卡；八步完整 EVAL GO，机制 R6 **16/16**、原十二项 **191/192**，Step 1 保持 23/24。 |
| Voxt-07 | P0 · 07/1–5 焦点、可写性与剪贴板检查只有 reveal | **关闭** | 固定 `c971b8f5` 的五步让同一焦点字段、判定、文字／光标和两种剪贴板路径逐相变值；协调 **30 项机制矩阵、0 failures**，R1–R5 **50/50**、机制 R6 **10/10**。Step 3 中文手机文字重叠另记 Voxt-25，不回退本项机制 verdict。 |
| Voxt-08 | P0 · 09/1–9 保留时钟、Retry、导出与 socket 机制不足 | **关闭** | 固定 `49bb89a5` 的 cutoff 实际移动、Retry 更新同一行、JSONL 逐键与 Markdown 逐段生成、socket／audit 开关切换均在同对象上发生；九步机制 R6 **18/18**。Step 7 文字重叠与多步 deep 横溢分别归 Voxt-26／27，不回退机制 verdict。 |
| Voxt-09 | P0 · 16 章评测口径没有 ready 落点 | **关闭** | `logs-tests-and-evaluation` 已 ready，6 步承接评测口径；性能数字是否合规落舞台另由 Voxt-17 跟踪，不保留重复的「无 ready 章」旧事实。 |
| Voxt-10 | P0 · 11/6 最后 ready 章留下无承接问题 | **关闭** | 当前 20 章均 ready，Ch.12 首步承接 microphone 与 app sounds，Ch.20 干净收尾；旧 roster 事实已消失。 |
| Voxt-11 | P1 · 02/1–3 手机 deep 长路径、表格与公式呈现 | **关闭** | 固定 `7bbe185`（含 `a6008da`、`edce618`）保留已通过的长路径／表格修复，英中 360 px Step 3 公式完整可见；两章合并 **60 状态**探针 `failures=[]`、`maxPageOverflow=0`，代表实图已读。 |
| Voxt-12 | P1 · 01/4 中文手机 deep 取消公式被裁 | **关闭** | 固定 `7bbe185`（含 `a6008da`、`edce618`）将取消条件拆行，中文 390 px Step 4 的 `sameRun`、`¬ended` 和右部结果完整可见；目标静态门、pinned transcript 核对与合并 deep 探针均通过。 |
| Voxt-13 | P0 · Ch.17／18／19／20 全 24 步只有导读框运动 | 有效·Ch.17／18 机制 GO；Ch.19 Step 2 机制 GO，Ch.19 其余与 Ch.20 开放 | 固定 `5be99db` 的 Ch.17 为 33 入口／189 相位，固定 `8fc10aa` 的 Ch.18 为 36 入口／216 相位、冻结负控覆盖六步，两章机制对象均随相位变化，Ch.17／18 子项关闭。固定 `15bece38` 的 Ch.19 Step 2 已让同一张 A 卡下移进虚线等待位再浮回，Step 2 机制子项完成；Ch.19 其余出口与 Ch.20 export 仍须上演机制对象。`97f63858／5cded432／1ee12c59` 的 Step 1 后续只算未审材料。`voxt-1217-0129` 候选 12 补充 floating-pill 取消／完成、文本 delivery 与 cleanup 生命周期对齐；不重开已关闭子范围。2026-12-18 `voxt-1217-1603` 候选 11 补充：one-dictation Step 3 要把 `Done · copied · try again` 与实际 transcription／paste 输出接到同一结果记录，不能用 Try-again 流程图替代实际输出。 |
| Voxt-14 | P1 · 17/5 `streams` 与全程常量答案矛盾 | **关闭** | 固定 `5be99db` 的答案逐段形成，完整后才出现 INSERT；舞台删除不实的 40 ms 节奏，双语 deep 仅把 `draftEvery` 保留为客户端上限。 |
| Voxt-15 | P1 · 19/2 被盖卡「等待并回来」只是新增解说框 | **已关闭·固定 `15bece38`** | 同一张实线 A 卡已从原位移入唯一虚线等待位，听写结束且不留卡后浮回原位；独立探针实测桌面 Y `0→174→174→0`、手机 `0→146→146→0`，槽数量 `0→1→1→0`，身份、内容和布局一致。只关闭本步机制缺口；末相替换／Settings Try 的内容洞归 Voxt-115，整步仍 NO-GO。证据 `state/coord-1208-0610-voxt/review/fixed-review.md`。 |
| Voxt-16 | P1 · 四个 deep 把章级 PR 台账堆进步级小节 | **关闭** | 固定 `db4b59d8`（实质教程提交 `672c3df5`）把四组台账移到章级双语 leaves-out，保留 **15／20／8／8** 条 bullet、counter 与零页面横溢；步级 deep 只留指向。数字落舞台继续由 Voxt-17 独立跟踪，不因此关闭。 |
| Voxt-17 | P1 · 计划性能公开谱系未落到舞台 | **关闭** | 固定 `881a8246` 的六个主题均有双语落点，最终矩阵为 **1 shown＋97 named only＋48 omitted＋0 deferred＝146**，#4497 为唯一 shown 行；Ch.11 舞台 6 状态、0 failures，最低 11.076 CSS px。`voxt-perf-check` 为 40 deep 文件、248 tokens、25 SPECs／130 checks、127 constants、0 failures，负自检全过；不扩为四章完整 GO。 |
| Voxt-18 | P1 · 第 2 章 3 步／532 词且核心 hotkey／权限机制未上演 | **关闭** | 固定 `881a8246` 已上演 `hotkey.Route` 决策表、tap 安装回读验证和 speechRecognition／screenRecording／systemAudio 三道权限门；Steps 4–6 定点 GO。协调矩阵 36 入口、234 相位、0 failures，最低 14.064 CSS px；不重打原三步分或记六步完整 EVAL GO。 |
| Voxt-19 | P1 · 第 1 章 4 步／619 词且 session 状态机未上演 | **关闭** | 固定 `54e33ced` 扩为六步：Step 5 上演 idle→recording→recognizing→composing→delivering→done／cancelled／failed，Step 6 留在 Manager 层上演前台 `Start` 的 `ErrBusy` 与 Background 注册；SkipLLM／StopLLM／Rethink 及边界进入双语 leaves-out。目标矩阵 **12 入口／24 舞台状态、`failures=[]`**，六步完整 EVAL GO。`voxt-1217-0129` 候选 15 只补充新的源码／读者证据，不重开。 |
| Voxt-20 | P1 · 第 5 章 5 步／692 词且 readiness／SSE／relax 未上演 | **关闭** | 固定 `62bcbbc3` 为八步 **1,080 词**，已上演 `Missing()`／`Ready()`、`asr.<id>` 钥匙串账户、`CodeBadRequest` 最多三轮 relax、SSE `[DONE]`／finish reason 和已输出后的早止不重试；Ch.17 Step 5 回指一致。薄章边界保留，Voxt-24 独立跟踪呈现问题。 |
| Voxt-21 | P1 · 五处 deep 图外内容未标记 | **关闭** | 固定 `43019d02` 的 file-transcription Steps 5／6、models-and-app-updates Step 4、meeting-live-and-final Step 2、deliver-text-safely Step 1 均在英中 deep 明示图外内容。**15／15 内容状态**的相位、counter、图外标记与反向缺席检查通过；只作五处定点 GO，不扩为五章完整 EVAL GO。 |
| Voxt-22 | P1 · 06/5 与 11/4 中文手机 deep 长路径／表格横溢 | **关闭** | 固定 `43019d02` 给 Ch.6 Step 5 的长路径补 `<wbr>`，并把 Ch.11 Step 4 改为三列表格。两步 **16／16 drawer 状态**的 deep 与页面横溢均为 0，英中三宽度 mobile 全过；主线程实读中文 390 px 代表图，无裁切。 |
| Voxt-23 | P2 · Ch.17 Steps 1／2／6 焦点框描边穿过文字 | **关闭** | 固定 `f683fc50` 的焦点矩阵为 **48 组合／272 状态、`crossingCount=0`**，主矩阵 **189／189 相位、`failures=0`**；目标 `.motion-focus` 四带均避开可见文字，硬门与代表实图通过。Step 2 普通面板底边及中文未译说明另记 Voxt-41，不扩成整章 GO。 |
| Voxt-24 | P2 · 05/6 手机 Header 说明行越出底边 | **关闭** | 固定 `eabff1b4` 只把手机 Header 增高，双语三宽度首末相 **12 个手机状态**全过；说明行在 Header 内的最小余量 **5.61 CSS px**，与正文最小间距 **19.60 CSS px**，Steps 2／5／6 的 **18 入口全相位矩阵**无回归。Step 6 原 #4 恢复 **2/2**，Voxt 05 八步完整 EVAL **192/192 GO**。 |
| Voxt-25 | P2 · 07/3 中文手机末相标签与出处重叠 | **关闭** | 固定 `3df076ef` 的英中桌面与三宽度手机共 **240 状态**，文字重叠和 SVG 出界均为 **0**；Step 3 原 #4 恢复 **2/2**、该步 **24/24**，全章完整 EVAL **120/120 GO**，不回退 Voxt-07 机制 verdict。 |
| Voxt-26 | P2 · 09/7 中文手机循环标签与 JSONL 示例文字重叠 | **关闭** | 固定 `2f02ff16` 的 Step 7／8 共 **48 个目标手机状态**零相交、零出界；Step 7 原 #4 恢复 **2/2**。宽探针的 **otherOverlaps=10** 不属于本项，不能扩写成全章所有文字零重叠。 |
| Voxt-27 | P1 · 09 多步 deep 正文横向溢出 | **关闭** | 固定 `2f02ff16` 的九步 × 英中 × 桌面／360／390／430 共 **72 个 deep 状态**全部展开，`failures=[]`、正文横溢为 **0**；七步的原 #4 各恢复一分，Step 7 不与 Voxt-26 重复扣，全章完整 EVAL **216/216 GO**。 |
| Voxt-28 | P1 · 21/3 把三类记录的再次导入都写成更新 | **关闭** | 固定 `429f98f6` 的 caption、舞台和 MDX 分别写明历史替换、词典按词条合并、会议同 ID 不动，符合词典无 `legacy-` 前缀、历史 `Put` 覆盖、会议遇同 ID `continue` 的源码行为。协调冷读与 scoped 门通过，Step 3 原 #10 恢复 **2/2**。 |
| Voxt-29 | P1 · 21/4 把跨卷复制回退写成不占第二份空间 | **关闭** | 固定 `429f98f6` 把 `one data block, two names` 限定在同卷硬链接，跨卷单列 `the link fails, so it copies`，caption 与双语 deep 同步；符合 `os.Link` 失败后 `copyFile` 的回退。协调冷读与 scoped 门通过，Step 4 原 #10 恢复 **2/2**。 |
| Voxt-30 | P2 · 21/3 桌面焦点框描边穿过收尾问题 | **关闭** | 固定 `429f98f6` 复跑英中桌面及三宽度手机全相 **240/240 状态**，`missing=[]`、`targetFailures=[]`、`nullTargetCount=0`、`crossingCount=0`，最低 **10.130859375 CSS px**；Steps 3／4 英中末相实图无穿字，Step 3 原 #4 恢复 **2/2**。证据：固定快照 `.coord/voxt21-focus-final.json` 与 `.coord/shots-fixed/`。 |
| Voxt-31 | P1 · 09/7 JSONL 缺 `heard` 且 deep 键数与字段规则不符 | 有效·独立复核 | 舞台 schema 写 `heard = always`，实际 JSON 对象只有 `id`、`created_at`、`kind`、`app`、`text`；字段生成链不写 `heard`，deep 的 Transcribe unknown app 8/10、Mail 9/10 也不能由本例或配置反算。补齐实际字段并让 ARIA 与对象一致，按对象枚举或同一配置重算各 kind／selection 组合。 |
| Voxt-32 | P1 · 08/2–6 手机 deep 公式与表格横溢 | **关闭** | 固定 `4d8e1ad4` 复跑 **56 个严格 drawer 状态、36 个 KaTeX display** 全过，容器自身／`mtable` 与 page overflow 均为 0；别名命中条件与双语正文一致，hidden 表格负控可检出，目标 Steps 5／6 代表实图通过。 |
| Voxt-33 | P1 · 11/1–3、5 手机 deep 路径、commit 与公式横溢 | 有效·新鲜复测 | 目标 **24 状态中 21 个** `.deep-body` 横溢，最大 **118 px**；覆盖九文件求和、snapshot join、VAD share 和 update-done。给 `snapshots/<full commit>` 等路径加断行机会，拆分公式并收窄表格，不能用普通 mobile 通过代替 drawer 验收。 |
| Voxt-34 | P1 · 17/2 双语手机 deep `SelectionRead.swift` 路径横溢 | 有效·新鲜复测 | 英中 × 360／390／430 px **6/6 状态失败**：英 360 为 **100 px**、中为 **110 px**，430 px 仍分别溢出 **30／40 px**。在 `/`、`.` 和行号前加 `<wbr>`，保留完整路径与行号并复跑六组合。 |
| Voxt-35 | P1 · 15/2–5 手机 deep 公式与表格横溢 | 有效·新鲜复测 | 目标 **24 状态中 16 个** `.deep-body` 横溢，Step 4 英 360 px 最大 **101 px**，Steps 2／3／5 也失败。拆 context、batches、rounds 与 txt/md line 公式，符号表换行或局部滚动；逐英中三宽度复验。 |
| Voxt-36 | P1 · 20/1、2、4 手机 deep 长源码路径横溢 | **关闭** | 固定 `2312aa38`（含 `33fe77d4`）通过 **48 个严格 drawer 状态、12 张代表截图**；三处路径文本不变，360 px 折成 2–3 行，body／page 横溢均为 0，焦点进入与 Escape 返回全过。主线程实读英中手机和桌面代表图，仅作目标步呈现 GO。 |
| Voxt-37 | P1 · 14/3–6 手机 deep anchor、carry 与评分公式横溢 | **关闭** | 固定 `4d8e1ad4` 复跑全章 **272 个相位状态**，其中目标 Steps 3–6 为 **184 个状态**，均零失败；容器自身／可见公式节点、表格 wrapper 与 page overflow 均为 0，目标 Steps 5／6 代表实图通过。 |
| Voxt-38 | P1 · 14/1→15/1 声称承接上一章却替换构造会议 | 有效·独立复核 | Ch.14 是 budget 会议，含 `00:40 sure, starting with March / s2`、`01:59 sounds right / s2`；Ch.15 却用 Thursday-plan 的 `can Preeya… / Me`、`01:55 sounds right / Me`，deep 仍称 `from Ch. 14`。完整复用时间、speaker 与文本，或在舞台和 deep 同标 `new constructed Thursday-plan meeting`。 |
| Voxt-39 | P1 · 18/2 `never runs` 被本步 early clean-up 反例推翻 | 有效·独立复核 | caption、舞台和 ARIA 说语言模型 `never runs`，本步 deep 却写 early clean-up 可能已经调用它。改为 whole-trigger delivery **sends no new clean-up request**，说明 early clean-up 结果不参与这段原样交付，并同步三层文案。 |
| Voxt-40 | P1 · 02/6 把 Retry 无条件列为 Speech Recognition 权限消费者 | 有效·独立复核 | 标签写 `System dictation and Retry`，但 Retry 跟随当前 ASR；只有选择 system dictation 时才需要该权限，local Omni／ASR API 反例已在本书建立。改为条件标签，并在 deep 明写 local Retry 不需要 Speech Recognition 权限。 |
| Voxt-41 | P1 · Ch.17 Steps 1／2／6 双语文案与 ARIA 仍有客观错误 | **关闭** | 固定 `86649f6870dc` 的 Step 2 中文操作说明完整，Path 2 与 retry 不再相交，ARIA 包含停止时最后读取和 1,500 ms；Steps 1／6 手机 ARIA 使用实际上下布局与相位顺序。独立 **92 个目标状态**覆盖 Step 2 及 Steps 1／6 手机 ARIA，目标翻译、几何、ARIA 与未裁切手机页通过。共享 `loops` 的 9.6484375 CSS px 字号另记 Voxt-52，Step 2 完整 EVAL 仍 NO-GO。 |
| Voxt-42 | P1 · Ch.15 Step 3 ARIA 与手机示例不完整 | **关闭** | 固定 `86649f6870dc` 的英中 ARIA 包含 corrected／recognized 回退、4,000 字和主要语言；手机保留完整记录及 JSON，五行记录与四个换行独立复算为 **145**，说明行均落在面板内。独立 **50 状态、10 个末相、`failures=[]`**，未裁切手机全页图通过，Step 3 定点 **24/24 GO**。 |
| Voxt-43 | P0 · 22/2、4 构造字符账违反 `countChars` | **关闭** | 固定 `809df4d9` 的常量、舞台、ARIA、双语 deep 与 transcript 均按 `countChars` 使用 **14**，Step 4 两条文本为 **14+12=26**；独立复算与 pinned 规则一致，旧固定 99/144 不倒改。 |
| Voxt-44 | P0 · 22/3 存储 schema 与录音保留条件错误 | **关闭** | 固定 `809df4d9` 的 JSON 已有外层 `days`，文字必存、录音仅在 `KeepAudio` 或失败／取消的 7 天重试副本条件下保留并回指 Ch.9 Step 5；`activity:days` 也明确为 `voxtnew.db` 的 `documents` 表键。长录音说明的手机出界独立记 Voxt-53。 |
| Voxt-45 | P1 · 22/1 今天位置与边框颜色均误教 | **关闭** | 固定 `809df4d9` 以 2026-12-01 周二画在末周第 2 行，之后四个未来格为虚线，今天使用深色边并保留手机今天／未来标签；主线程实读双语代表图通过。 |
| Voxt-46 | P1 · 22/4 `seen` 范围说满且手机每日规则歧义 | **关闭** | 固定 `809df4d9` 分相给出 pending ID、最近 2 天滚动 `seen` 与首次回填，明确每条结果只回填一次、再按本地日期聚合，一天可有多条；入口矩阵的相位与 ARIA 断言通过。 |
| Voxt-47 | P1 · 22/5 30 天口径与 speed 数据范围错误 | **关闭** | 固定 `809df4d9` 使用含今天的 30 个自然日，分段加法 **3,200+2,100=5,300→…=13,100** 可推，speed 使用整份日志并为 **144**；手机保留段值、窗口终点及零说话时长 `—`。 |
| Voxt-48 | P1 · 22/1–6 动画与导读框未演示声称的状态 | **关闭** | 固定 `809df4d9` 的计数、pending／seen、真实聚合和两种清除均随相位改变，导读框跟随具名对象，Step 5 不再是 reveal-only，Step 6 从同一初态比较并有 reduced-motion；44 条路由的相位与 ARIA 证据成立，Step 3 的独立文字出界记 Voxt-53。 |
| Voxt-49 | P2 · 22/6 清除只讲成功且未声明边界 | **关闭** | 固定 `809df4d9` 的 caption、舞台、ARIA 与双语 deep 均限定成功路径；无法删除的数据会留下，只有残留的 `voxtnew.db` 才意味着其计数也留下，不再把任意残留文件与计数绑定。 |
| Voxt-50 | P1 · 22/3 中文 390 px deep drawer 横溢 | **关闭** | 固定 `809df4d9` 复跑六步英中 360／390／430 px，共 **36 drawer 状态、0 failures、worst=0**，原 54 px 外层横溢消失；Step 3 舞台上另有的 SVG 文本出界不属于本 drawer 项，记 Voxt-53。 |
| Voxt-51 | P2 · Ch.20–22 地图、指代与全书收尾不一致 | **关闭** | 固定 `b8b6dcc4` 的 Ch.20／21 地图和 ARIA 已列出 Ch.22 counts 并改为「下一章的数」；Ch.22 Step 6 图上重放 Ch.1 路线，明确每个完成结果喂给 result／character／spoken／time 四项计数，双语 deep 与 transcript 一致。目标舞台 **30 状态、24/24 机制转变、18 截图、`failures=[]`**，deep **8 状态、0 failures**；主线程冷读并实读桌面和手机图。Voxt-53 独立开放，旧章分不倒改。 |
| Voxt-52 | P2 · Ch.17 Step 2 英文桌面共享 `loops` 小字 | **关闭** | 固定 `b8b6dcc4` 的共享 LoopProgress 按 live CTM 保持 **11 CSS px**。把 `aria-hidden` 装饰标签重新纳入文字集后，Step 2 矩阵仍为 **54 状态、48/48 机制转变、26 截图、`failures=[]`**，最低 **10.130859375 CSS px**；drawer **8 状态、0 failures**。Voxt-41 不回退，Step 2 定点恢复 **24/24 GO**。 |
| Voxt-53 | P1 · 22/3 手机末相长录音说明超出 SVG | **关闭** | 固定 `e65fdd8f` 的双语手机长录音说明已拆行，保留 `KeepAudio`、7 天 retry copy 与 Ch.9 Step 5 回指，loop 徽标和脚注无相交。独立舞台 **64 状态、48/48 机制转变、38 截图、`failures=[]`**，最低 **10.85068359375 CSS px**；drawer **8 状态、0 failures**，Step 3 定点 **24/24 GO**。代表图 `state/coord-1203-0948-e65/.coord/voxt22-s3-stage/s3-en-390-direct-p3.png`；旧 **99/144** 不倒改。 |
| Voxt-54 | P1 · 08/1、3、5、6 transcript 末相采集跨轮回退 | **已关闭·固定 `d3dbd407`** | 默认 transcript 连续两次零 diff 且与 committed 一致，SHA-256 `f661131def025e97cc1b3f01f8e4f3b1ca3ed8a05f282dacb551eb26b0497f6e`；Steps 1／3／5／6 的关键终态逐项存在。 |
| Voxt-55 | P1 · 08/7、9 末相焦点框指向错误对象 | **已关闭·固定 `d3dbd407`** | 独立焦点审计 **14 assertions、failures=0**；Steps 7／8／9 双语双入口矩阵 **24 entries、48 states、failures=0**，主线程实读 Step 7／9 焦点与 Step 8 英中末相图。 |
| Voxt-56 | P1 · 08/5、7 Default 术语表顺序与实现相反 | **已关闭·固定 `f7238725`** | Steps 5／7 台上与双语 deep 均改为 `MOSS-Transcribe, Priya`，语音提示仍按 `UpdatedAt` 独立排序；独立焦点审计 **49 assertions、failures=0**，含两种排序及聚焦框几何负控。主线程实读代表图 `state/coord-1203-1535-f723/.coord/shots/s7-en-desktop-p1.png`。 |
| Voxt-57 | P1 · 09/9 Clear history 成功与失败语义同屏冲突 | 有效·固定 `3599cbd4` NO-GO | 末相同时出现成功动作清单、`Deleted 3 entries`、失败 toast、留下的录音和数据库旧文字，caption 却只说成功后的结果。按 pinned `clearHistory` 的成功／失败分支拆清状态：压缩失败只记日志，录音删除失败才交回控制器弹错；不能读成成功后仍保留这些残留。 |
| Voxt-58 | P1 · 09/9 桌面末相文字互撞、脚注压形状 | 有效·固定 `3599cbd4` NO-GO | 英文桌面 direct 末相的 `If the rewrite fails…` 与另一行文字重叠，transcript 另报 `footnote crosses a drawn shape`。代表图 `state/coord-1205-1946-b828/voxt-audit/history-retry-retention-s9-en-desktop-direct-p5.png`；调整本步高度和行位置，复测双语 direct／previous 全相。 |
| Voxt-59 | P2 · 11/6 英文桌面可见 SVG 最低 9.493 CSS px | 有效·固定 `3599cbd4` NO-GO | 1440×900 direct／previous 及 drawer-open 均实测 **9.493359375 CSS px**；提高至 ≥10 并重测双语桌面和 drawer。既有 R1–R5 **54/60** 与 Step 1 #1 扣分继续保留，整章由历史 **143/144** 复评为 **142/144 NO-GO**。 |
| Voxt-60 | P1 · 24/4 speechHoldMin 250 ms 被画成 300 ms | 有效·固定 `3599cbd4` NO-GO | caption／deep 写 250 ms 持续语音、最多 300 ms 间隙，舞台却用 100 ms 构造采样写首次越线后 `+3 × 100 ms = 300 ms`。实现首次越线即 arm，累计 250 ms 可在第三个后续采样到达；统一采样点、累计时长和 gap 上限，不改公开常量。 |
| Voxt-61 | P1 · 04/6 把 3 秒示例画成音频与 KV 全部复用、不再解码 | 有效·固定 `b86a45e1` NO-GO | PR #4589 明确不到 8 秒没有完整 encoder window，只有 preview text guess 与词典 prefill 有帮助；默认 Final 仍需权威 decode。舞台 `the preview's 3 s is kept, not decoded again`／「这里没有新声音要解码」和双语 deep 的整段保留均不成立。改成预览文字作为待验证猜测，不画整段音频／KV 全复用。 |
| Voxt-62 | P1 · 04/6 与 Ch.16 泛化 535→290 ms，并错置 #4589／#4707 | 有效·固定 `b86a45e1` NO-GO | #4589 的数字是 M4、1.7B 8-bit＋DFlash、93 段 2–38 秒、无词典、guess＋reuse 的 Final 均值，不是 3 秒通用结果；#4707 只优化 realtime Segment Finalization，默认 authoritative HTTP Final 不变。修正舞台／caption／ARIA／deep 的测量边界，Ch.16 将 #4589 落到 shown、#4707 改 named only，并同步计数。 |
| Voxt-63 | P0 · 01/3 成功 Transcribe 被画成可转入 Background | 有效·质量复核 | Step 2 的 A 已成功整理并存历史，Step 3 却保留此前提，让晚到 A 经 `Background` 回自己的窗口；Step 6 明确 `Transcribe cannot move back`。把 Step 3 明标为新的 Rewrite／Translate 构造例，或改成不需要 Background 的 Transcribe 路径，同步 caption、ARIA、双语 deep 和版本桥。 |
| Voxt-64 | P0 · 24/4 把 1.6 s 安静归一化成 5 min | 有效·质量复核 | 24 根 100 ms 柱中最后说话在索引 7，末相在 23，实际相隔 **1.6 s**；`quietMin` 却按 `(cursorIdx-lastSpeech)/(TRACE_LAST-lastSpeech)` 显示 **5/5 min**。拆开 250 ms 语音判定与 5 min 安静面板，显式画 `1.6 s shown → time jump → 5 min later`，不得从柱索引插值出分钟。 |
| Voxt-65 | P0 · 11/1、3、6 文件、进程与完成条件互相矛盾 | 有效·质量复核 | 首相同时是 `0 B / 0 files` 和 `1 ASR process`；同一 job 含主模型 9 文件和 Silero VAD 2 文件，却以 `all 9 files pass; the job is done` 和 `9/9 ✓` 宣布完成。首相改为未启动或已安装快照，完成条件改成 `model 9/9 + VAD 2/2 = job 11/11`，同步 caption、ARIA、双语 deep 和总结。 |
| Voxt-66 | P0 · 16/5 诊断 zip 的隐私保证被 `LogText=true` 反驳 | 有效·质量复核 | caption 和 zip 写 `Keys and your words stay out`／`no words you said`，但 zip 包含全部日志，deep 同节承认隐私开关可让语音内容进入日志。改为钥匙始终打码、文本仅在 `LogText` 打开时进入日志、`diagnostics.txt` 本身不含说话内容，并补开关开启时的 zip 反例。 |
| Voxt-67 | P1 · 26/2 `keepAudio` 状态迁移不在页面对象上发生 | **关闭** | 固定 `12a856c2`：内存 `keepAudio` 在 phase 2 改变并于 phase 3 写回，数据库同一 `mainLanguage` 节点完成 `"en"→"zh"`。独立 **6 entries、36 相位状态、failures=[]**，最低 **10.141852678571428 CSS px**；主线程实读双语桌面／手机与双入口代表图，Step 2 定点 **12/12、24/24、0 洞 GO**。证据 `state/coord-1206-0141-12a8/fixed-review.md`；不扩为全章 GO。 |
| Voxt-68 | P1 · 17/2 成功读取后仍执行失败专用复制 fallback | 有效·质量复核 | Path 1 已返回同一句有效选区，后续相位仍无条件展示 Path 2 的 ⌘C 流程，把互斥路线演成同一次成功流程的必经段。让 Path 1 返回空白／U+FFFC 后再复制，或拆成独立输入的 `READ SUCCEEDS` 与 `READ FAILS → COPY` 两面板。 |
| Voxt-69 | P1 · 20/2 整库快照后的改写与校验被画成新增数据 | 有效·质量复核 | 第一阶段 `.backup` 已复制整库，文件计数却按 `0→1→3→5` 增加。第一阶段就显示 5/5，之后只改变同一数据库的 `live DB → snapshot → paths rewritten → verified export` 状态，删除按类别累积的对象计数。 |
| Voxt-70 | P1 · 21/2 同签名主路径仍把 folder pick 画成必经 | 有效·质量复核 | Step 1 已建立同团队签名，deep 的实际顺序是先 `legacyReadable` 探测，失败后才弹面板；caption 与舞台仍把一次 folder pick 写成必经。主路径先演 `legacyReadable succeeds → read-only, no panel`，另开 `OTHER SIGNATURE / EPERM` 支路，caption 改成条件句。 |
| Voxt-71 | P1 · 24/3 off-mic 暂停、恢复与清零只有脚注 | 有效·质量复核 | 三条 lane 只单调填充，未上演「只累计麦克风时间」和「离开两分钟重置」。给 chat lane 增加 `30 s on → 45 s off（保持）→ resume → 120 s` 与 `off ≥120 s → 0 s` 两序列，Zoom／Teams 留作对照。 |
| Voxt-72 | P1 · 16/4 未执行的人工清单全部打成绿勾 | 有效·质量复核 | MDX 明确本章没有跑人工清单，舞台却把四项从 □ 逐相变成绿色 ✓，把文档列出画成已经通过。改用 `IN THE MANUAL`、`DOCUMENTED · not run here` 或文档图标；保留绿勾则必须附实际执行版本和记录。 |
| Voxt-73 | P0 · 28/1 手动 Stop 被误画成保留结束词 | 有效·固定 `cef83e5c` NO-GO | 手动 `Manager.Stop`（`manager.go:278-284`）和结束词计时（`run_listen.go:305-308`）都调用同一个 `stopRecording`，Final 在 `:542` 又无条件执行 `withoutEndWord(..., word)`；两条路径都会去掉末尾结束词。把 Step 1 改成两种停止的最终结果都去词，或只比较手动／自动停止；同步桌面／手机舞台、ARIA、双语 deep、transcript 和评分卡。 |
| Voxt-74 | P1 · 11/1 章首只有分类和 9×，没有混淆三类操作的具体后果 | 有效·来源复核 | 首屏没回答混淆 app update、停止 server、删除模型分别会误判什么。用同一台 Mac 并列 `update ≠ download model`、`stop ≠ delete files`、`deleting a model updates no app`，再引出 2.47 GB 模型文件、独立本地 ASR server 和 280 MB app 的跟踪对象。 |
| Voxt-75 | P1 · 11/2 两种指纹没有各自的文件对象 | 有效·来源复核 | 舞台并列 SHA-256 与 git blob ID，却把适用规则留在 deep。把 `model.safetensors` 接到 `LFS files → SHA-256`，把 `vocab.json` 接到 `other files → git blob ID`，说明 LFS、`both`、短 commit 与 `Accept` 的选择规则，并说明两者都核对 pinned snapshot 的文件字节。 |
| Voxt-76 | P1 · 11/3 终态丢掉 cancel→resume→完整校验的因果链 | 有效·来源复核 | 早相已有续传，终态只剩 `CANCEL KEEPS THE PARTIAL FILES`，单看终态无法复原过程。保留现有动画，并在终态和 transcript 固定显示 `cancel at 40% → next start continues from 40% through 70% to full → 11/11 checks pass`。 |
| Voxt-77 | P1 · 11/4 删除顺序、文件作用域和 repo lock 混成一句 | 有效·来源复核 | `request unload → request delete`、`no wait` 与 busy server 没说明谁等谁、文件何时删，server 生命期与 delete 的交界也未展开。按 pinned `Library.Delete` 与 `Manager.Delete` 画四事件时间线，写清 busy 等待对象、claim／tombstone／repo lock 的消费者，分开 ThisApp 与 AllApps 的结果，并单独画其他 app 持有 repo lock 时的 `BusyError`；信息过载时拆步。`voxt-1216-0725` 候选 19 补充：ThisApp／AllApps 成功路径推进时 `BusyError` 仍只是同屏附注，锁与 claim restoration 没有实际发生；保留本项开放。 |
| Voxt-78 | P1 · 11/5 终态丢 feed 定义，matching DMG 没有匹配规则 | **已关闭·固定 `8e03f265`** | 固定快照独立 build、diff、transcript、readability、deep／zh、英中 mobile 与 12 组合审计通过；作者 `focus-audit` 独立重跑 **48 态、0 failures**，协调稳定相位探针 **32 态、0 collisions**。主线程与独立冷读实读英中桌面／中文手机稳定图，红框不跨无关文字；Steps 5／6 各 **12/12、24/24、0 洞定点 GO**。证据 `state/coord-1206-1231-voxt78/fixed-review.md`；不扩为全章 GO。 |
| Voxt-79 | P1 · 11/5 old app、新 helper 与 manager 的版本因果跳跃 | 有效·来源复核 | `helper on disk is already the new one → manager refuses it` 没交代谁拒绝谁，相位标题与 running card 也要随 before／after restart 同步。复用 Ch.2 的 helper 定义，用同一对版本卡演 `app/helper 2.0/2.0 → 2.0/2.1（version mismatch）→ restart → 2.1/2.1`；无 feed 路线只下载 DMG、由用户安装，helper 职责与 manager 拒绝对象写清。`885cf80a` 是新增未审修复材料，不关闭本项。 |
| Voxt-80 | P1 · 14/1「只有 system track 有名字」与 mic `me` 同屏矛盾 | 有效·来源复核 | caption 的 `Only the system track` 覆盖了同一步 mic 行的 `me`。改成只有 system track 需要经过三项检查的 name-tag model；mic track 不调用模型，直接标 `me`。 |
| Voxt-81 | P1 · 26/3 reset 后 `windowTransparency` 从结果对象消失 | 有效·来源复核 | 输入六个 typed slots，手写 `defaults` 只有五项，恢复默认少一个键。把 `windowTransparency` 加入同一 defaults 数组，桌面和手机都展示六键，并用键集差集检查禁止 reset 丢键。 |
| Voxt-82 | P1 · 16/5 舞台漏掉 malformed frame 的 200 B 文本日志例外 | 有效·来源复核 | `text logging off: logs keep lengths, not words` 被 pinned `stream.go` 的非 binary frame 分支反驳：warning 可不经 `LogText` 写入最多 200 B 文本。把该反例放进舞台和终态 transcript；它与 Voxt-66 的诊断 zip／`LogText=true` 路径分开修。 |
| Voxt-83 | P1 · 09/8 桌面与手机导出同一条记录却显示不同文本 | **已关闭·固定 `cb6a5cdd` GO** | 桌面与手机现从共享常量派生同一时间、app 和 delivered text。固定导出审计 4 checks／0 failures，协调补跑两步 12 组合早相→终相矩阵 0 failures，双语桌面／手机实读与定向门全过；Steps 7／8 各 12/12、24/24、0 洞。证据 `state/coord-1206-2242-review/fixed-review.md`，不扩为全章 GO。 |
| Voxt-84 | P1 · 11/1 本地 ASR server 没有消费者定义 | 有效·质量复核 | 三条操作后果已补齐，但服务器卡仍只写启动／停止。就地补一句「本地 ASR server 把音频变成文字」，再接启动与闲置卸载，不重复展开 Voxt-74 的三种操作。 |
| Voxt-85 | P1 · 11/3 VAD 与 2 GB reserve 的单位来源不明 | 有效·质量复核 | 同屏 `model 9/9 + VAD 2/2; job 11/11` 与 `ROOM 2 GB` 没说明 VAD 是第二个小模型，也没把 2 GB 接到 hfhub 的默认 reserve。给 VAD 独立小卡，并把 reserve 标成下载预算而非模型字节。 |
| Voxt-86 | P1 · 11/6 章末回收漏掉 delete 完成条件 | **关闭** | 固定 `b8857d3e`（含 `a11e531f／d8cb6887`）内容缺口定点 GO：四种完成条件与三列显式字段可复述，删除成功与 `BusyError` 失败分开，pinned 来源一致。Step 6 为 R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **23/24**，内容洞 **0**；完整定点仍因边界碰撞 NO-GO，另立 Voxt-94，不扩为全章 GO。证据 `state/coord-1206-1621-voxt86/fixed-review.md`。 |
| Voxt-87 | P1 · 17/6 搜索结果只有终点，没有候选比较过程 | 有效·质量复核 | 圆点从搜索起点直接到 6.51 s，候选窗、RMS 和 best-so-far 都没上演。至少展开候选扫描与当前最优更新，并演 6.45–6.55 s 中点及 6.51 s 的 +10 ms 边界。 |
| Voxt-88 | P1 · 17/4–5 cue 边界被画成预先固定 | 有效·质量复核 | 播放头和 preroll 色块在动，cue 边界本身不动。让 quiet 累计关闭右边界，再从同一左边界扩 300 ms，区分「找到停顿」与「加预滚」。 |
| Voxt-89 | P1 · 17/11 local／remote 被画成同时双写 | **已关闭·固定 `8b6f6472`** | Step 11 改为一个选择器和一条当前路径，当前 provider 收到 decoded audio，另一路标未选中；pinned `transcribe_socket.go:64-80` 只读取一个 Transcribe feature model 并解析一个 provider。固定 build、双跑 transcript、readability、deep／zh、英中 mobile 与六组合机制审计全过，主线程实读双语桌面／手机图，独立冷读 0 洞；Step 11 定点 **12/12、24/24、0 洞 GO**。证据 `state/coord-1206-1942-voxt89/fixed-review.md`；不扩为全章 GO。 |
| Voxt-90 | P1 · 17/9–10 失败只改 chip，没有跟随文件和记录 | **已关闭·固定 `56d49d32` GO** | 三次独立运行跟随同一个 `talk.srt`：识别失败保留旧文件、成功写成 96 B、写盘失败留下 92 B 真前缀；每次均为 0 条历史、不留录音。合法请求到达处理器后的任何处理错误把同一日志行记为警告，格式／拨号／后续写盘错误边界与 pinned 源码一致。最终 **40 states、284 checks、0 failures**，定向门全过，直接冷读 0 must-fix；Steps 9／10 定点 GO，不扩为全章 GO。证据 `state/coord-1207-0015-review/fixed-review.md`。 |
| Voxt-91 | P1 · 18/6–7 临时目录删除早于 final pass 重读 | **已关闭·固定 `c5fb1197` GO** | Step 6 改为 final pass 先重读两个 WAV，成功后才决定保留／删除，与 pinned `finalize.go:28-100`、`:480-492` 一致。最终树 `56d49d32` 复核 **16 states、64 checks、0 failures**，双语代表图实读，直接冷读 0 must-fix；Step 6 定点 GO，不扩为全章 GO。证据 `state/coord-1207-0015-review/fixed-review.md`。 |
| Voxt-92 | P1 · 19/3 悬浮条高度公式逐相不成立 | **已关闭·固定 `524e24e0` 内容 GO** | 宽度按 `480+20+20=520` 推导；高度统一使用 `max(lines,1)`，`lines=0／1／3／10` 分别得到 `76／76／108／220`。固定 **24 舞台＋8 drawer 状态**核对公式、尺寸、双语入口和 drawer，算术／内容缺口关闭；Step 3 仍因中文手机页脚碰撞定点 **12/12、23/24、0 内容洞、1 显示洞 NO-GO**，另立 Voxt-95，不扩为全章 GO。证据 `state/coord-1207-0120-review/fixed-review.md`。 |
| Voxt-93 | P1 · 20/4 未检测到说话被误写为没有声音 | **已关闭·固定 `42e8acdc`** | 固定快照把目标措辞统一为「未检测到说话」，并保留「有声音但在线下面」的底噪反例；pinned `quiet.go:8-20,26-79` 与 `types.go:90-94` 来源一致。固定 build、双跑 transcript、readability、deep／zh、英中 mobile 与六组合稳定相位探针全过，主线程实图和独立冷读均为 0 洞；Step 4 定点 **12/12、24/24、0 洞 GO**。证据 `state/coord-1206-2024-voxt93/fixed-review.md`；不扩为全章 GO。 |
| Voxt-94 | P2 · 11/6 焦点框、失败框与文字的三类显示碰撞 | **已关闭·固定 `cbfacfea` GO** | 固定 `cbfacfea` 的四视口审计覆盖 **20 phases／20 states、0 failures**，`focusCross` 总计 0；桌面焦点框不再穿状态标签，英文 390 px 失败文字完整落在虚线框内，手机焦点框底边不再贴穿下方文字。build、双跑 transcript、readability、deep／zh、英中定向 mobile 全过，主线程实读双语桌面／手机代表图，直接冷读 0 must-fix。Step 6 定点 **12/12、24/24、0 内容洞、0 最终显示洞 GO**，不扩为全章 GO。独立 reviewer 因 API key 未运行。证据 `state/coord-1206-2301-voxt94/fixed-review.md`。 |
| Voxt-95 | P2 · floating-pill/3 中文手机页脚与循环标签重叠 | **已关闭·固定 `2427d01a` GO** | 手机 Step 3 的 LoopProgress 上移至 `y=H-70`，已核对的 520 宽和 `max(lines,1)` 高度公式不变。中文 390 px 的 direct／previous 两入口四相共 **8 states、0 failures**，循环徽标与单行公式纵向重叠为 **0**、间隔 **13.40 CSS px**，与出处脚注也不相交。build、双跑 transcript、readability、deep／zh、英中三宽度 mobile 全过，主线程实图与直接冷读 0 must-fix；Step 3 定点 **12/12、24/24、0 内容洞、0 最终显示洞 GO**，不扩为全章 GO。证据 `state/coord-1207-0304-voxt95/fixed-review.md`。 |
| Voxt-96 | P1 · 33/2 手机把两条读取路径的日志范围写反 | 有效·固定 `f0d93f4e` 源码与审计复核 | 手机「有记录的门」卡在 direct-read 相位写出 `on or off, a log line`／「开着关着，都记一行」；实际上开关关闭时命令以 3 退出，不受开关影响且不记录的是直接读数据库路径。把这句话移到正确路径并改成无日志结论，对 direct／previous 的全部相位加反向断言。 |
| Voxt-97 | P1 · 33/4 JSONL 示例缺一直有的字段 | 有效·固定 `f0d93f4e` 源码与审计复核 | 台上称示例为一条 JSON 对象，却没有 `Row` 一直导出的 `id` 与 `created_at`。补成完整可解析对象，或明确标为省略字段的片段，不能冒充完整真实输出；为台上字符串和实际可见文本各加 JSON 解析及必需键断言。 |
| Voxt-98 | P1 · 33/4 Markdown 被误写为与 JSONL 字段相同 | 有效·固定 `f0d93f4e` 源码与审计复核 | `render.go` 的 Markdown 只投影时间、app 和 text，pinned 台上却写 `same row, same fields`／「同一条记录，同样的字段」。改为「同一条记录，Markdown 只留时间、app、text」等明确投影说明，并加否定「same fields」的断言。 |
| Voxt-99 | P1 · 33/5 中文 500 条把请求与数据库分页混在一起 | 有效·固定 `f0d93f4e` 源码复核；`52949069` 未审修复已推 | `PageSize = 500` 是内部数据库分页大小，中文台上和 deep 的「每次读 500 条」会让人以为一次导出请求固定读或返回 500 条。改成「每页从数据库读 500 条」，与英文 `entries a page` 同边界；后续 `7f5714cc` 仍保留该中文措辞，且未继承本 verdict。`52949069` 的中文舞台、ARIA 与 deep 措辞修正只算未审材料，不提前关闭。 |
| Voxt-100 | P1 · 35/2 配置身份与运行副本没有讲清 | 有效·固定 `b02219ab` 冷读与组件复核 | 台上写 `dropped: no id`，但没有解释 `id` 是什么、为什么缺它就丢弃；「启动读一次」与「保存时整份换副本」并排出现，却没区分磁盘文档、运行副本和保存后 session 如何看到新副本。用同一份文档的一次启动与一次保存把三件事连起来。 `voxt-1216-0725` 候选 25 补充：disk→running copy 切换时要有字段实际 edit／save，不只替换整份卡片。 |
| Voxt-101 | P1 · 35/3 不命中的 Notion 规则混入命中候选 | 有效·固定 `b02219ab` 冷读与截图复核 | 示例地址是 Gmail，`*.notion.so` 不可能命中，却被列在 `RULES THAT MATCH THE HOST` 下；脚注只解释 wildcard，没有解释它为何在候选列表。改成明确的全部候选／实际命中两层，或删掉这条不命中规则。 |
| Voxt-102 | P1 · 35/4 四个示例 session 与两层回退条件混淆 | 有效·固定 `b02219ab` 四相截图与 deep 复核 | 四相静默更换 app 和命中结果，只有最后的 Notes/global 例标了 session，读者会误以为同一 session 连续换 app。每相标明独立示例；同时说清浏览器先查 URL／浏览器组、没有再查前台应用组，避免浏览器位于前台时两行看似重复。 |
| Voxt-103 | P1 · 35/5 功能缩写与 scene 作用范围没有讲清 | 有效·固定 `b02219ab` 冷读与组件复核 | `T`／`Tr`／`Rw` 没有台上图例，Transcribe 与 Translate 不能只靠猜；「只加 scene」又与 Cleanup、feature scope、Return 覆盖并列，需改成准确的白话关系并直接映射三个缩写。 |
| Voxt-104 | P1 · 35/1–5 共享循环徽标低于 10 CSS px | 有效·固定 `b02219ab` computed CSS 复核 | 英文桌面五步最低 **8.09587／8.52197／7.88282／8.73502／8.94807 px**，中文 390 px 末相约 **9.353 px**；drawer 打开后仍失败，中文最低 **7.53268 px**。调整共享 LoopProgress 或本章缩放，逐步在普通舞台和 drawer-open、英中桌面与中文手机复测 ≥10 px。证据 `state/coord-1207-0935-voxt35/audit/`。 |
| Voxt-105 | P1 · 36/1 桌面静音标记仍落错卡，默认输出缺白话 | 有效·固定 `7d38bd49` 双语全相实图复核；手机错卡子项已修 | 桌面 p2 的 `muted` 与划掉扬声器仍在 `SWITCH OFF` 左卡，右卡反而没有；手机 p2 已放到被静音的一侧。`默认输出` 第一次出现还需一句「Mac 现在用来出声的设备」接到图上的扬声器。修桌面坐标／层级与白话，不重复返工已正确的手机位置；后续 `06f30e3c` 不继承本 verdict。 |
| Voxt-106 | P1 · 36/2 开始音因果、停止音超时边界与手机顺序仍失真 | 有效·固定 `7d38bd49` 公开源码与全相实图复核；时间尺子项已修 | 开始音也会进麦克风、为什么不写成错字仍未回答。caption／deep 仍无条件承诺先恢复再播结束音，但 `mute_link.go:154-160` 的 300 ms `time.AfterFunc` 超时会先播。手机游标仍穿结束音内容，终相没有把恢复节点与结束音顺序画清。400／150／300 ms 已按 120／45／90 共用时间尺，不再列该旧洞。 |
| Voxt-107 | P1 · 36/3 首相反序、末相混合恢复与术语／标注碰撞 | 有效·固定 `7d38bd49` pinned helper 源码与全相截图复核；两个独立恢复相已修 | p0 已显示 `OUTPUT muted` 而无 journal，违背先写再静音；p4 同时保留 `app gone`、已恢复输出、删除的 journal 与 `NEXT HELPER`，把两条恢复路径揉在一起。`Go`／`helper`／journal 的身份需一句白话，`deleted` 仍压边框／删除线。p2 活 helper 自己撤销和 p3 死 helper 留文件且输出静音已正确，不再列旧 app-only／app-gone 洞。 |
| Voxt-108 | P1 · 36/4 UID 仍是没有白话名字的新词 | 有效·固定 `7d38bd49` 全相截图与 deep 复核；默认／接管／睡眠子项已修 | p1 已演 B 接管与 A 交回，p2 已有 `yours`，p3 已演全部交回，撤回只由缺中间图产生的缺相洞。`UID` 仍只写成三字母缩写；需说明它是「这台设备稳定的名字／唯一身份」，再接编号会重复、重连会变的原因。 |
| Voxt-109 | P1 · 36/5 提示触发范围过窄，手机末相仍留完整提示 | 有效·固定 `7d38bd49` `outmute.go` 与双语末相复核；旧 helper 子项已修 | 旧 helper 分支已正确写成只写日志、不显示浮窗。中文 caption／deep 首段仍称「只有没有能设的静音」才提示，窄于台上和代码中的 refused／journal 写失败。手机末相只去掉 `3 s`，完整提示正文仍在，未出现 deep 所说的「已消失」；需统一触发集合并真正演出清除终态。 |
| Voxt-110 | P1 · 36/1–6 手机图、caption 与控件纵向断裂 | **已关闭·固定 `7d38bd49`** | 六步中文手机紧凑图与 caption、controls 已在同一首屏预算内；逐步中文三宽 mobile、48 张全相图和代表图复核通过。只关闭纵向布局子项，不把其他状态／文字洞一起关闭。证据 `state/coord-1207-1042-voxt36/fixed-review.md`。 |
| Voxt-111 | P1 · 36/6 第四种结束路径的恢复相不可达 | 有效·固定 `7d38bd49` 组件条件、transcript 与双语末相复核 | 组件只有 p0–p3，第四行却要求 `phase >= 4` 才显示 `output back`／`back`；因此 `SWITCH OFF` 永远停在 `muted`，与 caption、副标题和 deep 的「四种都恢复／最后一相四行都恢复」直接冲突。补上可达的第四行恢复相，同步相位表、loops 与审计，并加反向断言。 |
| Voxt-112 | P2 · 10/9 英文 360 px deep 表格横向裁切 | **已关闭·固定 `3f843f66` GO** | Step 9 的英文 360 px drawer 表格已在内容预算内断行，修正后审计 `maxDeepOverflow=0`；目标双语三宽 mobile、deep／zh、transcript 双跑和代表实图均通过。Step 9 与 Step 8→9→10 接缝定点 **12/12、24/24、0 内容洞、0 最终显示洞 GO**，不扩全章。证据 `state/coord-1208-0320-voxt/review/fixed-review.md`。 |
| Voxt-113 | P1 · 10/10 把同一条警告日志误写成新增一行，并无条件说没有文字 | **已关闭·固定 `3f843f66` GO** | Step 10 现在显示同一 `core.LogEntry` 变为警告级，而非新增一行，并使用 `no transcript`／「不含识别出的文字」；与 pinned `transcribe_socket.go:64-80` 一致。Step 10 与 Step 9→10→11 接缝定点 **12/12、24/24、0 内容洞、0 最终显示洞 GO**。Voxt-90 的历史 verdict 不重开，不扩全章。证据 `state/coord-1208-0320-voxt/review/fixed-review.md`。 |
| Voxt-114 | P1 · 03/2 双语 ARIA 与可见声道平均示例不一致 | **已关闭·固定 `4cc4ee77` GO** | 英中 accessible name 已与可见舞台一致描述三个时刻及 `18／30／42`，不再出现第四时刻或 `54`。十组 direct／previous 入口均在终相 `3／3` 采集，可见数字严格为 `[12,20,28,24,40,56,18,30,42]`，**140/140 assertions、failures=[]**。Step 2 与 Step 1→2→3 接缝定点 **12/12、24/24、0 内容洞、0 最终显示洞 GO**，不扩全章。证据 `state/coord-1208-0540-voxt/review/fixed-review.md`。 |
| Voxt-116 | P1 · floating-pill Step 7 | 有效 | Step 7 只画 Escape 停止录音并关 pill；源码在 finishing／processing 的第一次 Escape 走 `cancelToRecord`，取消 finish／recognize／refine 后回到 `.record`，与 recording 的 stop 不同。教程 `transcript/voxt/floating-pill.md:156`、`src/pages/voxt/ch/floating-pill.mdx:28`；公开 `Voxt/Voxt/PillPanelController.swift:1593-1595,1620-1630`。 | 2026-12-08 |
| Voxt-117 | P1 · dictionary-import Step 3 | 有效 | Step 3 没有讲 100 个自定义词额度（排除共享／系统词）与 5 文件并发上限及余下排队。教程 `src/pages/voxt/ch/dictionary-import.mdx:14-16`、`src/components/voxt/DictionaryImport.svelte:287-313`；公开 `Voxt/Voxt/DictionaryViewModel.swift:314-327,427-453`。 | 2026-12-08 |
| Voxt-118 | P1 · app-notices Step 2 | 有效 | 三个 badge 数字门未覆盖 `.issue` event gate 与通知中心打开时暂停网络刷新；本项不扩大为「所有时间限制都消失」，snoozedUntil 已有表示。教程 `src/components/voxt/AppNotices.svelte:177-184,244,306-312`；公开 `Voxt/Voxt/AppNotices/AppNoticeCenter.swift:31-52,148-149,193-201,335-342`。 | 2026-12-08 |
| Voxt-119 | P1 · app-notices Step 3 | 有效 | Mark read／Clear history／Dismiss 只演即时结果，未演 dismissed／read／saved／pending 分表持久化与进程退出后的恢复、prune。教程 `src/components/voxt/AppNotices.svelte:81-95,282-304`、`src/deep/voxt-app-notices.en.md:51,90`；公开 `AppNoticeCenter.swift:273-291`、`AppNoticeStore.swift:157-181`、`AppNoticeModels.swift:138-155`。 | 2026-12-08 |
| Voxt-120 | P1 · update-checks Steps 4–6 | 有效·12-14 补入同章协议与对话框断点 | 图与终相未演手动／自动检查入口及自动后台网络失败静默；只有 deep 文字点名。`voxt-1214-1412` 候选 31 另确认 Steps 4–5 未充分演出 saved ETag→conditional request→304→不下载列表，以及更新对话框三个用户回答与 dismiss→saved-version 的接续；不得把检查结局冒充对话框回答。教程 `src/components/voxt/UpdateChecks.svelte`、`transcript/voxt/update-checks.md:119-147`；公开 `Voxt/updates_github.go:427-437,460-468`、`Voxt/updates_view_state.go:90-109`。 | 2026-12-08 |
| Voxt-121 | P1 · meeting-speaker-labels Step 3 | 有效 | 未演自动／手动命名各自额度、标题 120 字符、音频 4 小时上限与 token budget。教程 `transcript/voxt/meeting-speaker-labels.md:68-75`、`src/deep/voxt-meeting-speaker-labels.en.md:47,83`；公开 `Voxt/Voxt/MeetingTranscriptionController+SpeakerLabels.swift:121-139,158-173,258-267,396-405`。 | 2026-12-08 |
| Voxt-122 | P1 · answer-cards-and-sessions Step 3 | 有效 | 未演离线 queued user actions 恢复后 replay，以及 unread／read IDs 与 saved cards 分开持久化、恢复。教程 `src/components/voxt/AnswerCardsAndSessions.svelte:138-146`、`transcript/voxt/answer-cards-and-sessions.md:64-73`；公开 `Voxt/Voxt/MeetingCopilotController.swift:1277-1294`、`MeetingCopilotSessionStore.swift:247-259`。 | 2026-12-08 |
| Voxt-123 | P1 · meeting-summary-and-export Step 4 | 有效 | 未演 Markdown／JSON／SRT／VTT 四种格式与 Markdown 缺自动 speaker labels／timestamps／attachments、字幕另有时间戳的重构差异。教程 `src/components/voxt/MeetingSummaryAndExport.svelte:105-126`、`transcript/voxt/meeting-summary-and-export.md:98-119`；公开 `Voxt/Voxt/MeetingExportSupport.swift:8-13,19-81,113-138`。 | 2026-12-08 |
| Voxt-124 | P1 · file-transcription Step 9 | 有效 | Step 9 只演 cloud pause／resume，未演本地模型下载失败、retry 与 cancel 后 resume 的路径。教程 `src/pages/voxt/ch/file-transcription.mdx:30`、`transcript/voxt/file-transcription.md:191-211`；公开 `Voxt/Voxt/FileTranscriptionViewModel.swift:430-437,493-497,1532-1536,1929-1966`。 | 2026-12-08 |
| Voxt-125 | P1 · speech-recognition-routes Steps 5／8 | 有效·12-14 补入结果落盘断点 | 五相只比较 streaming／batch，未演 streaming session 配置、回调、cancel／error 与 custom WebSocket endpoint 生命周期。`voxt-1214-1412` 候选 12 另确认 Step 8 deep 声称 `Snapshot.Raw` 在图上，组件却只有识别结果和下一章箭头；先演出同一结果写入该字段，再交给 Ch.5。教程 `transcript/voxt/speech-recognition-routes.md:103-117`、`src/deep/voxt-speech-recognition-routes.en.md:69-74,408-417`、`src/components/voxt/SpeechRecognitionRoutes.svelte:484-510`；公开 `StreamingASRTypes.swift:5-9,32-39`、`CustomOpenAIStreamingBackend.swift:86-117`。 | 2026-12-08 |
| Voxt-126 | P1 · floating-pill Step 7 | 有效 | 同一步先说两种长度警告互斥，后又画两者同时接近且 length 优先；应改成优先级规则。教程 `src/components/voxt/FloatingPill.svelte:489,504`、`src/deep/voxt-floating-pill.en.md:118-128`；公开 `session_overlay_state.go:250-263`、`overlay_limit_test.go:35`。 | 2026-12-08 |
| Voxt-127 | P1 · dictionary-import Step 3 | 有效 | 输入只有 `Ascend NPU = Ascend`，合并结果却额外生成 `AscendVC`，无法由所示输入推出。教程 `DictionaryImport.svelte:278,288,300,312`、`numbers.ts:178-184`；公开 `internal/dict/dict.go:274-287` 只追加导入词条已有的 aliases。 | 2026-12-08 |
| Voxt-128 | P1 · app-notices Step 2 | 有效 | 把离开可见四张的 `#197` 误称为全局 cap 淘汰；应区分可见窗口与完整 newest-first 列表的截断。教程 `AppNotices.svelte:83-103,196,209`、`voxt-app-notices.en.md:36-44`；公开 `internal/notify/notify.go:121-126`。 | 2026-12-08 |
| Voxt-129 | P1 · app-notices Step 3 | 有效 | 依次演 restart→save/filter→error removal→restore，倒置保存先于重启的因果；应先过滤 error 并构造保存 payload，再由重载读取它。教程 `AppNotices.svelte:226-234,243-262`；公开 `internal/notify/notify.go:63-68,71-96`。 | 2026-12-08 |
| Voxt-130 | P1 · update-checks Step 6 | 有效 | caption 把成功检查统一说成擦掉 saved version，与同图和 deep 的「有更新写版本、否则清空」冲突。教程 `UpdateChecks.svelte:39-40,481-483,521-523`、`voxt-update-checks.en.md:150,165`；公开 `updates_github.go:314-323,442-447,459-466`。2026-12-13 补充：旧 caption 主问题在当前 pin 已修；offline／failed-check 脚注仍写成会清 saved value，与 `only a successful check clears it` 冲突，需改为失败／离线保留，不能提前关闭本项。 | 2026-12-08 |
| Voxt-131 | P1 · meeting-speaker-labels Step 3 | 有效 | 桌面与手机的一秒 overlap 几何都不符合各自时间尺；桌面应约 `456.67,203.33,3.33`，手机应约 `193.5,91.5,1.5`。教程 `MeetingSpeakerLabels.svelte:327-342,364-379`；公开 `internal/meeting/chunks.go:26-38` 的 `HardOverlap` 为一秒。 | 2026-12-08 |
| Voxt-132 | P1 · answer-cards-and-sessions Step 3 | 有效 | caption 与标题无条件说每次 Rewrite 都开新会话，但当前 slot 未使用时会复用；限制条件不能只靠下一行补救。教程 `AnswerCardsSessions.svelte:26-27,417-420`；公开 `session_slots.go:171-188`，尤其 `:182-184`。 | 2026-12-08 |
| Voxt-133 | P1 · meeting-summary-and-export Step 4 | 有效 | 17 个编号窗直接宣布 window 12 命中，缺少各窗内容、评分、并列规则与预算过程，读者无法复现选择。教程 `MeetingSummaryExport.svelte:379-409`；公开 `internal/meeting/followup.go:98-129,132-175`。2026-12-13 补充：台上仍无条件写 top 3，需区分短稿全窗、全会首尾窗及其余评分前三名；补 CJK 例子时 `发送文件` 整词加 `发送／送文／文件` 三个 bigram 得分是 **4**，并明确首问没有更早 Q&A。 | 2026-12-08 |
| Voxt-134 | P1 · file-transcription Step 9 | 有效 | 终相与 transcript 只保留 Run C，擦掉 Run A 识别失败不改旧文件、Run B 成功完整写入的因果链；保留三次运行的不同结果。教程 `FileTranscription.svelte:148,913-994`、`transcript/voxt/file-transcription.md:204-230`；公开 `transcribe_cli.go:73-98`。Voxt-90 不重开。 | 2026-12-08 `voxt-1216-0725` 候选 22 补充：同一个 49-byte `talk.srt` 没有经历三次运行，当前只有预写结果卡；保留本项开放。 |
| Voxt-135 | P1 · meeting-live-and-final Step 2 | 有效 | 图只讲 quiet 与 8 s cap，漏掉「长短语满 4 s 后，300 ms 停顿即可定稿」；补第三条规则及它与 750 ms quiet 的关系。教程 `MeetingLiveAndFinal.svelte:237-248`；公开 `internal/meeting/committer.go:11-15,40-63`。 | 2026-12-08 |
| Voxt-136 | P1 · meeting-live-and-final Step 3 | 有效 | 最终转写逐轨执行，失败轨记录错误后继续，只有成功轨替换旧结果；当前图把整批重读与最终态混在一起。教程 `MeetingLiveAndFinal.svelte:316-340`；公开 `internal/meeting/finalize.go:50-77,83-95`。 | 2026-12-08 |
| Voxt-137 | P1 · meeting-live-and-final Step 3 | 有效 | 第一轨 final 以 live 为输入并替换它，需明说临时直播稿与留下的终稿不是两份互不相干的原文，避免读者误以为原录音稿被直播稿替代。教程 `MeetingLiveAndFinal.svelte:48-76,316-340`。 | 2026-12-08 |
| Voxt-138 | P1 · meeting-live-and-final Step 4 | 有效 | 切片是半开样本区间，默认上限 60 s，远端 cap 更小时取更小值；只画「按停顿切」不足以复现。教程 `MeetingLiveAndFinal.svelte:357-383`；公开 `internal/meeting/chunks.go:10-13,26-56`。报告候选 4／10 合并。 | 2026-12-08 |
| Voxt-139 | P1 · meeting-live-and-final Steps 2–4；补 deep 回指 | **已关闭·固定 `fbf924da` Steps 3／4 与 `364ec45f` Step 2 均 scoped GO** | 固定 `364ec45f`（含 `721310df`）的 Step 2 与 Step 1→2→3 接缝为 12/12、24/24、0＋0 洞；PCM 帧行、焦点框、直播行、定稿行与工作行关系已演清。结合此前通过的 Steps 3／4，本 finding 的 Steps 2–4 范围全部闭合，不扩 Steps 5–7 或全章。证据 `state/coord-1215-1811-review/fixed-review.md`。 | 2026-12-08 |
| Voxt-140 | P1 · meeting-live-and-final Step 6 | 有效 | 回声判断应为 ±2 s、三词连续命中、命中run并集覆盖词数比例 ≥0.5，并纳入与麦克风区间重叠的 system segments；更新旧阈值与只取严格包含段的措辞。教程 `MeetingLiveAndFinal.svelte:415-418,453-507`；公开 `internal/meeting/echo.go:11-23,38-52,84-92`。 | 2026-12-08 |
| Voxt-141 | P1 · meeting-live-and-final Step 5 | 有效 | 当前流龄上限为 10 min、partial 陈旧阈值为 30 s；reopen 失败后下一次 Push 会重试。旧「1 h／15 s」及轮转机制需一起改正。教程 `MeetingLiveAndFinal.svelte:366-368,384-414`；公开 `internal/meeting/live.go:11-15,153-171`。 | 2026-12-08 |
| Voxt-142 | P1 · floating-pill Step 8 | 有效 | Step 8 深入讲解的 Next 错回 Step 7，应该进入 Step 9；同章快捷键图仍讲每键独立绑定，与公开实现首个匹配单项绑定不符。教程 `FloatingPill.svelte:640-646,1380-1402`；公开 `session_shortcuts.go`。 | 2026-12-08 |
| Voxt-143 | P1 · meeting-live-and-final → meeting-speaker-labels | 有效 | 两章复用 A／X 却交换时间起点：Ch.13 为 mic A 0 s、system X 1 s，Ch.14 变为 mic A 1 s、system X 0 s；保持同一例子的身份与时间尺一致。教程 `MeetingLiveAndFinal.svelte`、`MeetingSpeakerLabels.svelte` 对应 Step 2／1。 | 2026-12-08 |
| Voxt-144 | P1 · notes Step 2 手机纵向阅读上下文断裂 | 有效·固定 `b6417c84` NO-GO | 390×844 实测英文 controls bottom `1048.890625`、caption top `850.71875`，中文 controls bottom `1024.90625`、caption top `851.109375`；主图、caption 和 controls 不能在同一阅读上下文操作。压缩重复说明或拆开 History-on 与 clean-note 两组对象，保留默认听写进入 Notes、识别失败不出 clean note、识别成功但文字仍可能有误三条机制；不要靠整体缩小字号或隐藏内容达标。证据 `state/coord-1213-2055-review/voxt44-step2-zh-phone-final.png`。 | 2026-12-13 |
| Voxt-145 | P1 · meeting-summary-and-export Step 2 原始稿与纠正稿的时间关系不清 | 有效·固定 `bdd7fa42` 源码复核 | 终态 stored transcript 已是 Priya，请求仍是 Preeya，却没有 before／after 标签；`106` 也不能在台上复算。标明 `STORED · BEFORE CORRECTION` 与 `AFTER CORRECTION`，在转换旁保留 `Preeya → Priya (dictionary)`，并写 `24+28+21+12+21=106 runes · text only`。 | 2026-12-13 |
| Voxt-146 | P1 · meeting-summary-and-export Step 2 分批字数缺台上算式 | 有效·固定 `bdd7fa42` 源码复核 | rune 白话已经存在，但五个加数只在深入讲解，台上的 `106 ≤ 20,000` 无法独立复算。把 `24+28+21+12+21=106` 放到 cap 旁，明确只算正文；与 Step 3 含 speaker labels 和换行的 `145` 分开。 | 2026-12-13 |
| Voxt-147 | P1 · meeting-summary-and-export Step 7 译文位置只有格式符 | 有效·固定 `bdd7fa42` 与公开 `a6e2fc6d` 复核 | `->`／`>` 没有一组原文—译文实例，读者不知道译文插在哪里。补一组标为 constructed 的双语行：TXT 在原文下一行写 `-> …`，Markdown 在原文下一行写 `> …`；说明非空 stored translation 紧跟原 segment，未跑真实模型或导出。 | 2026-12-13 |
| Voxt-148 | P1 · setup-guide Step 1 隐私承诺漏掉远端语音例外 | **已关闭·固定 `d023bdd6`** | 台上与 caption 已写默认本机、选择远程语音才外发，分开文字地址、本机 History／录音和 Settings → Privacy；双语 deep 同时覆盖远程 ASR 与配置语言模型例外并回指 Ch.4 Step 1、Ch.5 Step 1。公开 `b287191d` 的 `Voxt/onboarding_steps.go:29-39` 与该口径一致。只关闭隐私例外子项；共享重播布局另记 Voxt-175。证据 `state/coord-1214-0351-review/fixed-review.md`。 | 2026-12-14 |
| Voxt-149 | P1 · settings-page Step 7 三种恢复路径被一句话覆盖 | 有效·固定 `bdd7fa42` 与公开 `a6e2fc6d` 复核 | 恢复备份会让备份中的 model setups 回来，不能和 Reset／Delete 一起写成 `EVERY WAY … FORGOTTEN`，caption 的 `Either way` 也漏掉第三条路。拆成 RESTORE／RESET／DELETE ROW 三行结果；恢复时 keys 仍从 Keychain 来，caption 改为 three paths。 | 2026-12-13 `voxt-1216-0725` 候选 7 补充：三种操作的前后状态不可直接比较，Restore／Reset 的中文阅读障碍也需解释。 |
| Voxt-150 | P1 · meeting-summary-and-export Step 1 自动链缺少动机和触发点 | **已关闭·固定 `b710b4cb`** | 章首已说明终稿仍可能听错名字且尚无总结；台上画出 final pass 完成且 auto-summary 开启后 correction→summary 自动运行，ask／export 等点击，失败纠正后仍总结的回退也在 Step 1→2 接缝保留。公开 `d021556d` 的手动控制入口与该口径一致。证据 `state/coord-1214-0631-review/fixed-review.md`。 | 2026-12-14 |
| Voxt-151 | P1 · meeting-summary-and-export Step 1 constructed 先用后解释 | **已关闭·固定 `b710b4cb`** | `constructed` 已在首次出现处解释为本章编造、不是真实会议录音，英中桌面与手机均保留完整语义，不再等到章末才解释。证据 `state/coord-1214-0631-review/fixed-review.md`。 | 2026-12-14 |
| Voxt-152 | P1 · meeting-summary-and-export Steps 2–6 五个 cap 的性质和用途不清 | 有效·固定 `bdd7fa42` 与公开 `a6e2fc6d` 复核 | `250 lines／20,000／12,000／4,000／6,000 runes` 都作为既成数字出现，读者会猜成模型上下文、超时或成本上限。补 `CODE CONSTANTS · NOT MEASURED MODEL LIMITS` 表：纠正两个 cap 谁先撞谁分批、总结窗 12,000、中间答案 4,000、追问单窗与合并上下文 6,000；明确代码没有给模型特定上下文、超时或成本依据。 | 2026-12-13 |
| Voxt-153 | P1 · meeting-summary-and-export Step 1 track 与 speculative overlap 未定义 | **已关闭·固定 `a12dafcd`** | 首次定义、250 行麦克风＋1 行系统构造例、整批复用条件、失败重问、回声剔除、总结读存稿和两个提案状态均已闭合；drawer 明确写出整批每一行都在纠正表中才可复用。Step 3 仍因共享手机标签碰撞 NO-GO，另记 Voxt-177，不扩其他步或全章。证据 `state/coord-1214-0821-review/fixed-review.md`。 | 2026-12-14 |
| Voxt-177 | P2 · meeting-summary-and-export Step 3 英中手机共享 loops 标签碰撞 | 有效·固定 `a12dafcd` 实图与 DOM 几何复核 | 英中手机的 `loops／循环` 标签与 Mac-local-model 说明碰撞，探针 14 rows 中 6 个失败行同属这一根因，交叠英文 **28.41×5.42 CSS px**、中文 **22×5.42 CSS px**；桌面与 drawer 行通过。给共享标签独立空间且至少 10 CSS px，不改已闭合的整批复用、重问、总结读存稿和提案状态。证据 `state/coord-1214-0821-review/voxt153-probe/zh-phone-s3-direct.png`。 | 2026-12-14 |
| Voxt-154 | P1 · meeting-summary-and-export Steps 5–8 标题与待办的存储映射不清 | **已关闭·固定 `880e5820`** | 公开 `origin/main=40f0524db92e` 确认 summary JSON 为 `{title,body,todos,generated_at}` 且时间戳为毫秒；固定 Step 6 的标题列、总结 JSON、`content → body`、`todo_list → todos`、保存时间到 `generated_at` 毫秒均闭合，10 rows、0 个 scoped 失败行，Step 6 定点 GO（12/12、24/24、0＋0 洞）。其他步的显示问题另记 Voxt-179～182，不扩全章。证据 `state/coord-1214-1121-review/fixed-review.md`。 | 2026-12-13 |
| Voxt-178 | P2 · meeting-summary-and-export Step 6 中文手机纵向阅读断裂 | **已关闭·固定 `880e5820`** | 固定 Step 6 的英中手机、前步入口与 reduced motion 共 10 rows、0 个 scoped 失败行，主图、caption 与 controls 已回到同一阅读上下文；Step 6 定点 GO（12/12、24/24、0＋0 洞）。证据 `state/coord-1214-1121-review/fixed-review.md`、`voxt154-audit-full/`。 | 2026-12-14 |
| Voxt-179 | P2 · meeting-summary-and-export Step 8 英文桌面小字 | 有效·固定 `880e5820` 实图与 DOM 几何复核 | 中文手机纵向断裂已消失，只剩英文桌面两处最低 **9.781519396551724 CSS px** 小字，Step 8 仍 scoped NO-GO（12/12、23/24、0 内容洞、1 显示洞）。只修桌面字号，保留复制、导出与剪贴板失败的机制区分。证据 `state/coord-1214-1121-review/fixed-review.md`。 | 2026-12-14 |
| Voxt-180 | P2 · meeting-summary-and-export Step 9 中文手机纵向断裂与 fallback 裁切 | 有效·固定 `936748a4` 实图与 DOM 几何复核 | 中文手机六组状态超出纵向预算，390×844 controls bottom 为 **1285.21875 CSS px**；`corrected or not` fallback 在六组手机状态被裁切。保留无纠正稿时退回原稿并明确告知的机制。证据 `state/coord-1214-1011-review/voxt154-fixed-audit/`。 | 2026-12-14 |
| Voxt-181 | P2 · meeting-summary-and-export Step 5 中文手机标签碰撞与纵向阅读断裂 | 有效·固定 `880e5820` 实图与 DOM 几何复核 | 中文 360 px 的 `答案裁到 4,000 字` 与上限说明碰撞；中文 360／390／430 px controls bottom 为 **1081.953125／1143.953125／1190.15625 CSS px**，均超过 844。Step 5 scoped NO-GO（12/12、23/24、0 内容洞、1 显示洞）；重排标签与手机布局，保留答案上限和分批机制。证据 `state/coord-1214-1121-review/fixed-review.md`。 | 2026-12-14 |
| Voxt-182 | P2 · meeting-summary-and-export Step 7 中文手机纵向阅读断裂 | 有效·固定 `880e5820` 实图与 DOM 几何复核 | 中文 360／390／430 px controls bottom 为 **1017.390625／1073.390625／1111.59375 CSS px**，均超过 844，Step 7 scoped NO-GO（12/12、23/24、0 内容洞、1 显示洞）。压缩或重排手机布局，保留 `top 3: w3/w5/w6`、第一次提问无旧问答和预切窗机制。证据 `state/coord-1214-1121-review/fixed-review.md`。 | 2026-12-14 |
| Voxt-183 | P2 · dictation-collection Step 4 红框穿过 ZIP 字段与 SHA-256 文本 | 有效·固定 `5d333c45` 实图复核 | 中文桌面末相红框穿过 `entries: app · tab · rule · models · timings` 与 SHA-256 区域文字；作者 6 组探针只查 consent、ZIP 行和新增文本存在，不能证明框与文字不重叠。调整焦点框几何，使其包住目标且避开全部文字，保留已关闭的 ZIP 隐私边界。Step 4 与 Step 3→4→5 接缝 scoped NO-GO（12/12、23/24、0 内容洞、1 显示洞）。证据 `state/coord-1214-1231-quality/fixed-review.md`、`voxt25-s4/zh-desktop-final.png`。 | 2026-12-14 |
**并发 intake 裁决（2026-12-14 15:46）**：`state/coord-1214-1440-quality/quality-intake.md` 迟到写入的 Voxt-184～193 与源报告候选编号不对应（例如把候选 1 写成标题／历史错位，原文实际是 `Manager.update` 的比较对象），故不采用其十项映射，也不保留重复 ID；原文与证据目录保留供审计。以下以本轮逐项对照源报告的 `state/coord-1214-1231-quality/quality-intake-voxt-1214-1412.md` 为准。

| Voxt-184 | P1 · one-dictation 全章对象身份、状态、启动与取消机制断裂 | 有效·Steps 2／4／5 内容子项通过；Steps 6／7 Start 规则与章末回收仍开放 | 固定 `7fdfa2072bf7`：Step 6 为 11/12、22/24、2 内容洞、1 中间相显示洞，Step 7 为 11/12、22/24、2 内容洞、0 显示洞，均 scoped NO-GO。`Try` 被错归为「要自己卡片」，中文 deep 写反 `(!cardless || req.Try)`；Step 7 混淆 Start 与结果事件并漏掉后台答案存活时的完整例外。手机中间相裁切另记 Voxt-210；后续 `a7142b46` rev3 只算未审材料。Steps 2／4／5 的已通过内容子项不变，不扩全章。证据 `state/coord-1215-1850-review/fixed-review.md`。 | 2026-12-14 `voxt-1216-0725` 候选 37 补充：Step 6 deep 的 Start gate 段落混入本步未出现的 `SkipLLM/Rethink/StopLLM`；保留本项开放。2026-12-19 `voxt-1219-1116` 候选 19 补充：一直可见的 floating pill 与 Stop 后才出现的 result window 容易被当成同一窗口；实际浏览器布局仍未复核。 |
| Voxt-185 | P1 · 覆盖矩阵与台前事实不符 | **已关闭·固定 `1ad393dc` Ch.11 Step 4 scoped GO** | 两次覆盖检查均为 **5 shown／93 named only／48 omitted、145 distinct PRs／146 memberships**，base **139/5/88/46/0**；首请求等待服务器 ready、再次使用复用、空闲停止与磁盘保留均有公开来源。固定 `e895a6f2`（含 `c071696b`）复审 Step 4 与 Step 3→4 接缝仍为 12/12、24/24、0＋0 洞，保持原关闭，不重复累计；Step 5 的独立焦点框碰撞另记 Voxt-213，不扩其他步或全章。证据 `state/coord-1215-2140-review/fixed-review.md`。 | 2026-12-14 |
| Voxt-186 | P1 · answer-cards-and-sessions Step 5 同一阶段出现两个回复标题 | **已关闭·固定 `8f625956`（实现 `8a957515`）标题身份 scoped GO** | 相位 3 只保留自动标题 `Tuesday reply`；相位 4 自定义 `Ann reply` 与 `your name`／`你起的名字` 同屏，自动标题不再覆盖自定义名字。Step 5 与相邻接缝为 12/12、23/24、0 内容洞；6 entries／30 states、failures=[]，冻结相位负控抓到 5，符合公开 `origin/main=8a4d7d78` 的标题优先级。Steps 4–6 共享手机显示洞另记 Voxt-214，不扩其他步、后续提交或全章。证据 `state/coord-1215-2230-review/fixed-review.md`。 | 2026-12-15 |
| Voxt-187 | P1 · dictionary-import Steps 2／4／5 替代格式与数据传输未真正上演 | 有效·源码复核 `5d333c45` | CSV／TXT／legacy JSON 是替代解析器，不能共用一条像先后流水线的预写结果；socket 步要让 JSON line、文件 bytes 与 reply counts 跨线；dry-run 与 real import 用同一词典做前后字段对照，并标为两次独立运行。报告候选 13／15／28。 | 2026-12-14 `voxt-1216-0725` 候选 24 补充：共享 term list 在 TXT／legacy JSON 出现前已产生，三种 parser 不能画成先后流水线。2026-12-19 `voxt-1219-1116` 候选 25+34 仅补静态解释：导出／静态 reduced-motion fallback 应讲成不播放动画的最终 poster 状态；真实 reduced-motion 浏览器行为仍未验证，不据此给视觉 GO。 |
| Voxt-188 | P1 · setup-guide Step 2 当前步骤没有随操作移动 | **已关闭·固定 `25561344` Step 2 scoped 复审** | 实测序列 `Welcome→Permissions→Models→Permissions→Models`，蓝色 current ring、Continue／Back／Skip 均随操作变化；末相 `skipped=1`、`passed=none`，当前所在不等于已通过。公开 `obGo` 只移动并夹住步号，与台上机制一致。Step 2 仍因英文 430 px controls 越出首屏 scoped NO-GO，显示问题另记 Voxt-211；Step 1 replay badge 继续归 Voxt-175，不扩全章。证据 `state/coord-1215-2020-review/fixed-review.md`。 | 2026-12-14 |
| Voxt-189 | P1 · release-pipeline Steps 2／7 版本比较与三条发布终点缺失 | 有效·源码复核 `5d333c45`／公开 release 资料 | stable tag 检查只有结论勾，未演候选过滤、排除 beta／Swift 1.x／非法后缀及最大旧版本比较；stable／beta installed version 与 nightly download record 的终点未分开，下一章指向也不一致。报告候选 16／27。 | 2026-12-14 |
| Voxt-190 | P1 · logs-tests-and-evaluation Steps 2–3 只有总账，没有样本过程 | 关闭·固定 `9056663e` 复审通过 | 保留测试与评测总账，同时让一个 fixture／clip 经过输入→检查→结果，例如 `SplitPCM` 的 expected／actual 和同一 dictated term 的 with／without dictionary 组成记录；保持未执行项 `NOT RUN`，不补造新测量。报告候选 17。`voxt-1217-0129` 候选 16 只补充新的源码／读者证据，不重开。 | 2026-12-14 |
| Voxt-191 | P1 · 共享暂停／回放／相位定位控制缺口 | 有效·源码复核 `5d333c45`；共享控件形式待主人决定；`omni-1215-2042` 候选 39 fresh DOM／源码复核 | 当前共享 StepControls 无暂停、回放或定位机制相位的接口，读者错过后只能等下一轮；保留 deep、双语和 reduced-motion 终态。改变全书共享控制形式须主人先定，不派写线直接换设计。报告候选 18。`voxt-1217-0129` 候选 20 只补 replay／cleanup 机制证据，共享 redesign 仍待主人决定。 Omni fresh probe 同样为 0 scrubbers／3 control icons；`StepControls.svelte:74-75,88` 与 `Qwen3OmniDeployment.svelte:296-315` 证实共享上一／下一步、分段 aria 与 RAF。共享 redesign 仍须主人先定，不派发。 补充（omni-1218-2136 C15）：只补共享暂停／重播／定位的跨书证据；redesign 仍等主人批准，不另派写线。 补充（ml-sys-1219-1400 C28）：只补 ml-sys 共享控制行为的跨书证据，不授权 shared redesign、新 control API 或独立 finding。 补充（voxt-1219-1520 C14）：补 `StepControls` 无 pause/scrub 与 announcements 自动循环分支的来源证据；共享控制 redesign 仍由主人决定。 | 2026-12-14 `voxt-1216-0725` 候选 28 只补充共享 StepControls 缺少暂停、拖动和机制相位定位；共享 redesign 仍须主人先定。2026-12-18 `omni-1217-0808` C27、`omni-1217-1516` C32、`voxt-1217-1603` C15 只补充两书循环与 StepControls 的同类证据，不另起 finding；共享 redesign 仍待主人决定。 |
| Voxt-192 | P1 · 多处章末问题与下一章首句没有接上 | 有效·源码复核 `5d333c45`；`voxt-1216-0151` 候选 20／21 补入；voxt-1216-0151 候选 20／21 | 权限→连续声音、失败回复→messages 组装，以及 settings→browser→end-word→menu-bar→helper 与 servers→shared-library→script-history 的 draft 交棒均断裂；逐条补计划已经写好的问题，若章确实终止 ready 路线则同步 roster 与文案。报告候选 21／22／32。`voxt-1216-0151` 另补 Ch.18 末问 Ch.17 answer 而 Ch.19 首标 `FROM CH. 18`，以及 Ch.37→38→39 连续接缝没有交棒对象。 补充两处明确交棒——Ch.18 末的问题对象是 Ch.17 Rewrite answer，Ch.19 首应标 `FROM CH. 18'S QUESTION · CH. 17'S REWRITE CARD` 并在 caption 同指两章；Ch.37→38 以 `THE RUNNING APP` 交棒，Ch.38→39 以 `NEXT DICTATION` 交棒，说明词条已准备好而 fresh Mac 仍缺权限和模型（`transcript/voxt/snippets-and-triggers.md:139,165-166`、`answer-cards-and-sessions.md:10,18-26`、`release-pipeline.md:168,194-197`、`dictionary-import.md:10,16-35,133,152-159`、`setup-guide.md:10,16-35`）。 补充（voxt-1219-1520 C23）：补 `rewrite-and-translate→snippets-and-triggers`、`what-home-counted→floating-pill`、`floating-pill→meeting-detection` 三个 ready-seam 例子，保持同对象连续性。 | 2026-12-14 `voxt-1216-0725` 候选 9／12／26 补充：settings-page→helper-supervisor 的麦克风交棒、Step 7「不留问题」与 Next 的矛盾，以及 Ch.24 deep 指向 benchmark 而 ready Ch.26 从 settings 开始的不一致，均纳入本项。`voxt-1217-0129` 候选 7／19 补充匹配优先级、counter／trigger identity 与 cleanup 冲突的同一记录身份。 |
| Voxt-193 | P2 · compose-and-cleanup Step 9 英中手机持续文字碰撞 | 有效·固定 `e55cc3a1` 几何与实图复核 | Step 9 在英中 360／390／430 px、direct／previous、normal／reduced 的 24 组几何均见 5 组文字交叠，两条 14 相序列也未到干净终相；调整标签、说明和时间轴布局，保留已闭合的 45 秒 head-start 与完整资格规则。证据 `state/coord-1214-2101-review/voxt157-audit-summary.txt`、`.bot/out/voxt157/zh-phone-p13.png`。 | 2026-12-14 |
| Voxt-194 | P2 · floating-pill Step 1 英文桌面 NOTICE 文字碰撞 | **已关闭·固定 `cebfeddb19` Step 1 与相邻接缝 scoped GO** | 12/12、24/24、0＋0 洞；16 entries、88 states、2005 checks、failures=[]，另有 8 reduced＋8 deep states 和一个被捕获的负控。英文／中文 NOTICE 间隙分别为 17.47／18.28 CSS px，水平重叠为 0，原 `!` 与 `check the shortcut` 的 8.28×16 CSS px 碰撞已消失。只关闭 Step 1 原范围，不重复 Voxt-243，不扩其他步、后续提交或全章。证据 `state/coord-1218-0050-review/fixed-review.md`。 | 2026-12-18 |
| Voxt-195 | P2 · rewrite Step 6、compose Step 7 与 meeting Step 6 中文手机显示缺陷 | 有效·固定 `994c8503`／`16e067b3` 几何与实图复核；voxt-1216-0151 候选 35 | 390×844 下 rewrite Step 6 controls bottom **1507.69**／document **1559**，compose Step 7 controls bottom **1366.42**／document **1450**；rewrite／compose 两步各 scoped NO-GO（12/12、23/24、0 内容洞、1 最终显示洞）；meeting Step 6 中文 390 px 的 `17.9%` 在 direct phases 2–4、previous phase 4 和 deep 越出 SVG，亦 scoped NO-GO（12/12、23/24、0＋1 洞）。只修手机显示，保留已通过的 Strict 与公开样本机制。证据 `state/coord-1215-0750-review/fixed-review.md`、`state/coord-1215-1010-review/fixed-review.md`。 明确追加 rewrite Steps 2／4，原范围与 P2 不变：390×844 下两步也因 300-wide 长图把 caption 与 controls 推出首屏，中文 controls bottom 分别为 **1456.78125／1292.125**、英文为 **1502.84375／1338.1875**；在不缩字的前提下重排手机纵向布局，让 stage→caption→controls 按阅读顺序进入 844 px，原 rewrite Step 6、compose Step 7 与 meeting Step 6 的范围保持不变（`.bot/out/voxt-quality-1216/layout/report.json`、`layout-rewrite-en/report.json`）。 | 2026-12-15 |
| Voxt-155 | P1 · dictation-collection Step 4 ZIP 隐私承诺过宽 | 有效·固定 `5d333c45` 隐私边界内容子项通过；Step 4 显示洞与未审后续待审 | 固定实现与台上已明确 dictionary list 字段不进 ZIP，同时保留 custom／scene prompt 仍可含同一个词的反例，不再承诺所有词条永不出现，该内容子项关闭。Step 4 因红框穿字仍 NO-GO，显示问题另记 Voxt-183；后续 `a1704aff／5e5702f0` 只算未审材料，finding 保持开放，本章 `ready:false`。证据 `state/coord-1214-1231-quality/fixed-review.md`、`voxt25-s4/zh-desktop-final.png`。 | 2026-12-13 |
| Voxt-156 | P1 · compose-and-cleanup Step 5 分片规则已上台，但动画中相标签叠字 | 有效·固定 `e0ca06d1`；`f0a304fa` 纠正过早的 GO | Step 5 及 Step 4→5→6 接缝 scoped NO-GO：12/12、23/24、0 内容洞、1 动画中相显示洞、终相 0。内容规则已经闭合；24 组终相几何通过，但中相淡出的 `piece 1` 与淡入的 `all done · joined in speech order` 同占一行。只修中相标签交接，保留分片、并发和按原话顺序合回机制；不改变此前全章 GO 范围。证据 `state/coord-1214-1847-review/voxt156/en-desktop-mid.png`、`en-desktop-final.png`。 | 2026-12-13 |
| Voxt-157 | P1 · compose-and-cleanup Step 9 提前整理资格不完整 | 有效·固定 `e55cc3a1` Step 9 scoped NO-GO；内容子项已闭合，手机碰撞另记 Voxt-193 | Step 9 及 Step 8→9 接缝为 12/12、23/24、0 内容洞、1 显示洞。45 秒 head-start、60 秒 earlyclean、cleanup 设置、service resolved、无 fallback、LiveResult off 与 glossary／hints 上限已讲清；24 组手机几何与两条 14 相序列仍失败，finding 保持开放，不扩全章。证据 `state/coord-1214-2101-review/voxt157-audit-summary.txt`。 | 2026-12-13 |
| Voxt-158 | P1 · personal-dictionary Step 5 连续前缀规则缺失 | **已关闭·固定 `e55cc3a1`** | Step 5 及相邻接缝 scoped GO：12/12、24/24、0＋0 洞。60 行、2,000 B、首个超限行即停止与 `900 → 1,801 kept → 2,702 stop` 均在台上和 deep；24 geometry＋6 animation rows、0 BAD。证据 `state/coord-1214-2101-review/voxt158-geometry-summary.txt`。 | 2026-12-13 |
| Voxt-159 | P1 · floating-pill Step 1 单窗口规则漏例外 | **已关闭·固定 `d6649af4`；NOTICE 碰撞另记 Voxt-194** | Step 1 已改为默认共用 overlay，并在 ANSWER 相演出保留答案卡占住主窗时，新 Transcribe 浮窗进入第二小窗；相位 0／4、reduced、双语抽屉和前后接缝均通过。该机制子项闭合；Step 1 仍因独立 NOTICE 文字碰撞 scoped NO-GO，不扩全章。证据 `state/coord-1214-2320-review/fixed-review.md`。 | 2026-12-13 |
| Voxt-160 | P1 · rewrite-and-translate Step 6 ↔ compose-and-cleanup Step 7 Strict 两种失败混用 | **已关闭·固定 `994c8503` Strict 机制范围** | 两章已分别演出请求失败保留首答／echo，以及请求成功但终检仍 echo＋wrong script 时 FAILED·no insert；保留首答不是成功的 alternate endpoint，两路汇到同一最终检查。Step 6／7 各 12/12、23/24、0 内容洞、1 最终显示洞，手机纵向溢出另记 Voxt-195，不扩全章。证据 `state/coord-1215-0750-review/fixed-review.md`。 | 2026-12-15 |
| Voxt-161 | P1 · meeting-speaker-labels Step 2 单模型服务器被写成绝对规则 | 有效·固定 `16e067b3`：内容已闭合，Step 2 中文手机 `循环` 碰撞仍开放 | `Only one speech-model server runs at a time` 漏 Silero 独立运行和 180 秒 deadline 后 A／B 可重叠；重叠是可能而非必然。收窄为 selected ASR／MTD 的正常 hand-off，并回指 Ch.31 Step 3。报告候选 21。固定 `16e067b3`：Step 2 内容闭合但仍 NO-GO（12/12、23/24、0＋1 洞）；Step 4 scoped GO（12/12、24/24、0＋0 洞）；Step 6 显示残余归 Voxt-195。证据 `state/coord-1215-1010-review/fixed-review.md`。 补充（voxt-1219-1520 C9）：补 lease 重叠时的归属证据：A 的旧 lease 可与 B 的启动共存，不能在 B ready 前把 A 的 leases 归零。 | 2026-12-15 |
| Voxt-196 | P1 · personal-dictionary Steps 1–2 缺一次听写的完整处理链 | 有效·`voxt-1215-0129` 候选 1＋11 独立复核 | 同屏沿 audio→speech model→recognized text→local alias replacement→language-model cleanup→final text 高亮当前步，并区分模型外本地替换与模型内 glossary／notes。  2026-12-15 |
| Voxt-197 | P1 · personal-dictionary Step 3 hints 因果与容量直觉不足 | 有效·`voxt-1215-0129` 候选 2 独立复核 | 解释 hints 为何帮助识别，并用构造容量例说明 service／slots；不要把 Preeya 不该发给识别器写成无机制的规则。  2026-12-15 |
| Voxt-198 | P1 · personal-dictionary 替换输入／输出与依赖证据不清 | **已关闭·固定 `e0ad016e` Step 4 scoped GO** | Step 4 与相邻接缝各 12/12、24/24、0＋0 洞；`call Preeya. → call Priya.` 的本地替换、清理前顺序和单段模型关掉／失败边界均闭合。证据 `state/coord-1216-1800-review/fixed-review.md`。 | 2026-12-15 |
| Voxt-199 | P1 · personal-dictionary 请求角色、30 条边界与字节账未演清 | **已关闭·固定 `e0ad016e`（含 `917bd333`）Step 5 scoped GO** | Step 5 与相邻接缝各 12/12、24/24、0＋0 洞；system／user 角色、30／31 条边界、存储顺序和 60 行／2,000 字节账均闭合。证据 `state/coord-1216-1800-review/fixed-review.md`。 | 2026-12-15 |
| Voxt-200 | P1 · personal-dictionary 行内 notes 与整本 notes 身份混用 | **已关闭·固定 `8bb7ce8e` notes 身份机制范围** | Steps 1／2／6–9 已保持 row-private notes 与 dictionary-wide notes 为两个对象，保存、编辑和发送时不互换，机制子项 scoped GO。各指定步及相邻接缝仍因中文 390 px controls 越出首屏为 **12/12、23/24、0＋1 洞 scoped NO-GO**，几何归 Voxt-230／231；本行只关闭 notes 身份机制，不扩 Steps 4／5／10／11、后续提交或全章。证据 `state/coord-1217-0531-review/fixed-review.md`。 | 2026-12-17 |
| Voxt-201 | P1 · personal-dictionary watcher 与 80% 算术、Add／Edit 记录不分 | **已关闭·固定 `6f5d2616` Step 9 scoped GO** | watcher 目标、输入框文字不保存／不发送、建议先写 `dict:suggestions`、Add／Edit 成功后才写词典行并移除各自建议均已演清；`2 ÷ 12 ≈ 16.7%` 与 `9 ÷ 5 = 180%` 构造例闭合，全词典备注不混入。定点 **12/12、24/24、0＋0 洞**，Step 9 审计入口无失败。相邻 Step 8／10 中文手机 controls 越界另记 Voxt-231，不扩其他步或全章。证据 `state/coord-1216-2040-review/fixed-review.md`、`d-audit/report.json`。 | 2026-12-16 |
| Voxt-202 | P1 · Strict 开关下 hotkey 路由未用同一录音对照 | 有效·`voxt-1215-0129` 候选 14 独立复核 | 用同一录音分别演 Strict-off 与 Strict-on 的 hotkey 路径和最终插入边界。  2026-12-15 |
| Voxt-203 | P1 · HTTP 明文与结构化错误中的秘密擦除未上台 | 有效·`voxt-1215-0129` 候选 15 独立复核 | 展示 HTTP 明文风险，并演示结构化错误路径也会擦洗秘密，不只检查正常响应。  2026-12-15 |
| Voxt-204 | P1 · Silero 可用与不可用时的语音检测分支混用 | 有效·`voxt-1215-0129` 候选 16 独立复核 | 分开 Silero-available 与 no-Silero fallback 两条检测路径，不把 fallback 画成总有 Silero。  2026-12-15 |
| Voxt-205 | P1 · personal-dictionary 展开详情会使舞台塌缩，键盘行为未验 | **已关闭·固定 `bdd8a765`（含 `efd7b44b`）Step 2 scoped GO** | 两个出处详情均为非模态面板，Tab 可进入滚动区，Escape 关闭并还焦 summary。12/12、24/24、0＋0 洞；11 entries、55 states、6 seams、failures=[]。原 13 条 geometry failures 是探针预期错误，不另立项，不扩其他步或全章。证据 `state/coord-1216-2150-review/fixed-review.md`。 | 2026-12-16 |
| Voxt-206 | P1 · speech-recognition-routes Steps 3／4／5 中文手机纵向阅读断裂 | **已关闭·固定 `fb1aa0db` Steps 3／4／5 scoped GO** | 三步与相邻接缝各 12/12、24/24、0＋0 洞；中文 360／390／430 px 恢复图→caption→controls 首屏阅读顺序。12 个手机几何 cases＋40 个同对象／转场 cases 均 0 failures，最低 11 CSS px，controls 最大底边 820.72 < 844。Voxt-04 的更大 draft／split／merge／Final 范围保持开放，后续 `ec80b1b6` 只算未审材料，不扩全章。证据 `state/coord-1215-1930-review/fixed-review.md`。 | 2026-12-15 |
| Voxt-207 | P1 · end-word Step 4 英中手机 caption 与 controls 均在首屏之后 | 关闭·固定 `2055f852`（含 `0c5c973e 870dca85 10d98e1c`）协调复审 | Step 4 英中三宽 direct／previous 的图、caption 与 controls 已按阅读顺序进入首屏；机制审计 **7 cases／30 states、failures=[]**，与 Step 3→4→5 接缝各 0＋0 洞 scoped GO。Voxt-164 保持已关闭，不扩其他步或全章。证据 `state/coord-1215-2320-review/fixed-review.md`。 | 2026-12-15 |
| Voxt-208 | P2 · meeting-live-and-final Step 2 中文手机 PCM 块覆盖定稿字幕 | **已关闭·固定 `364ec45f` 协调复审** | 中文手机 PCM 帧行已移出定稿副标题，phase 0 焦点框完整含住五块 PCM 帧和来源标签，phase 4 焦点框不碰工作行。独立 containment 审计 42 states、failures=[]，中间相复跑 2 states、0 failures；Step 2 与相邻接缝 scoped GO，Voxt-139 同步关闭。证据 `state/coord-1215-1811-review/fixed-review.md`。 | 2026-12-15 |
| Voxt-209 | P2 · one-dictation Steps 2／4／5 中文手机 controls 越出首屏 | 有效·固定 `81e588bdedd6`（含 `097b152f`）协调复审 | 中文 390×844 的 direct／previous 入口均把 caption 与 controls 挤到首屏之外：Steps 2／4 最大底边 1167.46875，Step 5 为 1214.515625，目标应不超过 844。压缩手机纵向布局，让舞台、caption 和 controls 在同一阅读屏内；不改已经通过的 run 字段、取消记录和 ID／state 内容。三步各 scoped NO-GO，Voxt-184 其余 Start／回收子项继续开放。证据 `state/coord-1215-1711-review/voxt184-audit/report.json`。 | 2026-12-15 |
| Voxt-210 | P2 · one-dictation Step 6 手机中间相长条件文本横向裁切 | 有效·固定 `7fdfa2072bf7` 协调复审 | 独立审计 20 cases／80 states 中六组失败同属本根因：中文 390 direct／previous 各 p2，英文 390 direct／previous 各 p1／p2，中文 360 direct p2，中文 430 direct p2 的长条件文本越出 SVG；补拍的英中 390 p1／p2 实图可见右缘裁切。终相、Step 7 与 controls 纵向预算通过，因此只记 Step 6 的 1 个中间相显示洞。给条件文本足够宽度或换成短白话，不改已核对的真实 Start 条件；内容问题仍归 Voxt-184。证据 `state/coord-1215-1850-review/audit/audit.json`、`s6-zh-390-direct-p2.png`、`s6-en-390-direct-p1.png`。 | 2026-12-15 |
| Voxt-211 | P2 · setup-guide Step 2 英文 430 px controls 越出首屏 | 有效·固定 `1ad393dc` 协调复审 | 英文 430×844 下 Step 2 的 controls 底边仍为 **875.765625 > 844**，越出首屏 **31.765625 CSS px**。压缩英文手机纵向布局，让舞台、caption 和 controls 按阅读顺序进入首屏；不改已通过的 Current／Back／Skip 机制。Step 2 与 Step 1→2 接缝 scoped NO-GO（12/12、23/24、0 内容洞、1 最终显示洞），Voxt-188 保持关闭，Step 1 replay 文案仍归 Voxt-175。固定 setup 审计 152 entries、failures=[] 不覆盖此首屏预算。证据 `state/coord-1215-2100-review/setup-all-steps/report.json`、`en-430-s2-p4.png`。 | 2026-12-15 |
| Voxt-212 | P2 · logs-tests-and-evaluation Steps 3／6 焦点框、文本边界与手机阅读顺序 | 有效·固定 `1ad393dc` 协调复审 | 英文桌面 Steps 3／6 的红框边穿过解释文字；英文 390 px Step 3 的 `29 + 2 = 31 fixed recordings · the same ones every run` 与 `without 4 / 10 · the dictionary lands +3 more` 越出所属盒子；中文 390 px Steps 3／6 的舞台→caption→controls 纵向阅读断裂。两步与相邻接缝各 scoped NO-GO（12/12、23/24、0 内容洞、1 显示洞）；31 段固定录音与字典 7/10→4/10 的内容已核对，不扩全章。证据 `state/coord-1215-2100-review/voxt185-landing/report.json`、`logs-tests-and-evaluation-s3-en-390-final.png`。 | 2026-12-15 |
| Voxt-213 | P2 · models-and-app-updates Step 5 删除事件的焦点框穿过文字与卡片 | 有效·固定 `e895a6f2` 协调复审 | `.motion-focus` 红框在英文桌面和中文 390 px 末相穿过删除事件文字／卡片；Step 5 与 Step 4→5→6 接缝为 scoped NO-GO（12/12、23/24、0 内容洞、1 最终显示洞）。四个删除事件、文件范围、tombstone、repo-lock `BusyError` 与不等待服务器退出的内容边界均已闭合，只修焦点框几何，不扩其他步或全章。证据 `state/coord-1215-2140-review/d-audit/delete-en-desktop-direct/p3.png`、`delete-zh-390-direct/p3.png`。 | 2026-12-15 |
| Voxt-214 | P2 · answer-cards-and-sessions Steps 4／5／6 英中手机纵向阅读断裂 | 有效·固定 `8f625956`（实现 `8a957515`）协调复审 | 英中 × 360／390／430 px × direct／previous 的 36 cases 均有真实最终几何失败：Step 4 caption 顶边 1234.56–1455.30、controls 底边 1432.73–1653.47；Step 5 caption 1126.97–1324.36、controls 1325.14–1522.53；Step 6 caption 1152.80–1355.80、controls 1398.16–1601.16，均超出 844 px 首屏。压缩纵向布局，让图、caption 与 controls 按阅读顺序进入首屏；三步各 scoped NO-GO（12/12、23/24、0 内容洞、1 最终显示洞），Voxt-186 标题身份已关闭，不改已通过的机制，不扩其他步或全章。证据 `state/coord-1215-2230-review/phone-matrix/report.json`。 | 2026-12-15 |
| Voxt-162 | P1 · deliver-text-safely Step 4 secure input 反例缺失 | **已关闭·固定 `2a2854e3`；`476bbd2e` follow-up scoped GO** | 直接 Go unchanged 分支并列同一网页区域 secure input 关着→贴入、开着→secureInput；当前 helper unknown 路径仍单独说明。`476bbd2e` 为 12/12、24/24、0＋0 洞，维持 12:00 轮关闭，不重复计数，不扩全章。证据 `state/coord-1215-1200-review/fixed-review.md`、`state/coord-1215-1452-review/fixed-review.md`。 | 2026-12-13 |
| Voxt-163 | P1 · history-for-scripts Step 5 ＋ history-retry-retention Step 10 日志无历史原文承诺过宽 | 有效·源码复核 `113a98ac`／`d42f8d03` | `no history text in the log` 忽略 `--as` 是任意单行自由文本，可把历史原话带入 `history:reads` 和通知；64 runes 只是长度上限。改为无专门 history-text 字段，并演一个含原文的 client name。报告候选 24。 | 2026-12-13 |
| Voxt-164 | P1 · end-word Step 4 batch 模型并非看不到结束词 | 关闭·固定 `f19be453` 内容子项闭合；手机显示另记 Voxt-207 | 英中 caption、aria 与 deep 已统一为：上传型模型没有实时文字可匹配，所以设置隐藏、结果保留该词；流式模型去掉结束词。Step 4 内容 0 洞，但十二组手机首屏均无 caption／controls，故本步 scoped NO-GO 的显示缺口由 Voxt-207 跟踪，不扩全章。证据 `state/coord-1215-1310-review/fixed-review.md`。 | 2026-12-13 |
| Voxt-165 | P1 · microphone-to-voice-frames Steps 1／6 问题与两条声音去向未闭合 | 关闭·固定 `39827692` 协调复审 | Steps 1／6／10 与相邻接缝各 12/12、24/24、0＋0 洞 scoped GO：章首先回答固定短帧的用途并画 history original／model copy，中段交代 limiter 后的 file／streaming 分流，末步回收两条声音去向及保留录音的 Retry。`Voxt/internal/session/retry.go` 的 `ErrNoRecording` 与 Retry 仅适用于保留录音的边界一致；不扩其他步或全章。证据 `state/coord-1216-0031-review/fixed-review.md`。 | 2026-12-16 |
| Voxt-166 | P1 · microphone-to-voice-frames Steps 1–3 教学顺序与真实处理链相反 | **已关闭·固定 `65ff0d58` 原内容范围** | Steps 1–3 已按 `device channels→downmix→resample→PCM16 framer` 重排，channel／sample、统一量纲数值、48,000→16,000、100 ms／1,600 与实时流／文件消费者均闭合。三步与相邻接缝仍各 scoped NO-GO（12/12、23/24、0 内容洞、1 最终显示洞），共享手机首屏几何另记 Voxt-215，不扩其他步、后续 Voxt-167 或全章。证据 `state/coord-1216-0143-review/fixed-review.md`。 | 2026-12-14 |
| Voxt-215 | P2 · microphone-to-voice-frames Steps 1／2／3 英中手机纵向阅读断裂 | **已关闭·固定 `45f1e550` 协调复审** | 重排后的 Steps 1／2／3 与相邻接缝各 scoped GO：12/12、24/24、0＋0 洞；图、caption 与 controls 已按顺序进入手机首屏。定点重采样 12 rows 与通用 15-row matrix 均无有效产品失败，旧 Step 2 断言不用于本次 verdict。不扩后续提交、其他步或全章。证据 `state/coord-1216-0250-review/fixed-review.md`、`voxt/resample-report.json`。 | 2026-12-16 |
| Voxt-167 | P1 · microphone-to-voice-frames Step 3 重采样被画成抽丢 | **已关闭·固定 `45f1e550` 原始范围；重排后对应 Step 2** | 每个输出点在自己的时间位置上由邻近输入重算；44,100 Hz 非整数比例、教学直线混合与真实 converter filter 的边界均讲清，不再暗示每三个抽丢两个。Steps 1／2／3 与相邻接缝各 12/12、24/24、0＋0 洞 scoped GO；不扩后续 `52825375 b7681e98 8dc43929`、其他步或全章。证据 `state/coord-1216-0250-review/fixed-review.md`。 | 2026-12-14 |
| Voxt-216 | P1 · microphone-to-voice-frames Step 2 显示权重与乘积不属于同一组数 | **已关闭·固定 `b7681e98`** | Step 2 与 Step 1→2→3 接缝 scoped GO：12/12、24/24、0＋0 洞。标签、乘积与和统一使用精确 `0.24375／0.75625`，可见 `2 + 0.24375 = 2.24375`、`0.04875 + 0.30250 = 0.35125`；44,100 Hz 非整数比例、逐输出点重算与真实 converter filter 边界均讲清。12 个 direct／previous desktop/mobile cases 全过，fails=[]。Voxt-167 原「抽丢」范围保持关闭；后续 `c42f1a8f 187afd56` 只算未审材料，不扩其他步、后续提交或全章。证据 `state/coord-1216-0500-review/fixed-review.md`。 | 2026-12-16 |
| Voxt-217 | P2 · microphone-to-voice-frames Steps 2／4／5／6 手机 controls 越过首屏 | 有效·固定 `2a43a316`；`a88ec321` 跟进仍开放 | Step 2 英文 430 px controls bottom **858.5 > 844**，Steps 4–6 多组 direct 手机 controls 越出首屏。四步原范围仍失败；Step 4 的中文 motion 交叠另记 Voxt-219，本项只跟踪最终 controls 几何。只修共享手机纵向布局，不改已通过的 PCM／flush 机制，不扩其他步、后续提交或全章。证据 `state/coord-1216-0900-review/d/audit/report.json`。 | 2026-12-16 |
| Voxt-218 | P2 · microphone-to-voice-frames Steps 7–10 controls／response 文本几何断裂 | 有效·固定 `a88ec321` 协调复审 | Steps 7／8／10 英中 360／390／430 px controls 越过首屏，Step 9 英文 430 px controls bottom **855.890625 > 844**；Step 7 另有英文 360／390／430 response 文本出界。Steps 7／8／9／10 的显示缺口分别为 **2／1／1／1**，内容洞均为 0。只修手机 controls 与 response 文本几何，不重开已通过的高通、VAD、增益与限幅机制，不扩其他步、后续提交或全章。证据 `state/coord-1216-0900-review/d/audit/report.json`。 | 2026-12-16 |
| Voxt-219 | P2 · microphone-to-voice-frames Step 4 中文 motion 的循环标签与脚注交叠 | 有效·固定 `a88ec321` 协调复审 | 中文 390 px direct motion 的 `循环` 与脚注 `本例只展开非负数；负数的存法这里不讲。` 相交。Step 4 因此有 1 个中间相显示洞，另有 Voxt-217 的最终 controls 洞；本项只跟踪 motion 交叠，不重开已通过的 PCM16 机制，不扩其他步、后续提交或全章。证据 `state/coord-1216-0900-review/d/audit/zh-390-s4-direct-motion.png`。 | 2026-12-16 |
| Voxt-220 | P1 · rewrite-and-translate 全章缺一次正常请求主线 | 有效·源码复核；voxt-1216-0151 候选 1 | 按「成功主例→Case A→card→request→answer/insert→Case B 与计时→Translate」重排，先用同一选区例子跑通 `selection→card→request→answer→checked insert`，再引入异常；章首说明另一个 app 同时拥有选区与插入点并定义 card，章末先回收可判断规则再交棒 snippets。当前只有抽象路线且异常先于主例（`transcript/voxt/rewrite-and-translate.md:23-34,189-191`）。`voxt-1217-0129` 候选 17 补充行内替换、cleanup 与后续 UI 状态的同一对象链。 | 2026-12-16 |
| Voxt-221 | P1 · rewrite Step 4 未展示模型实际收到的完整文本 | **已关闭·固定 `a49621d802`** | Step 4 与 Step 3→4→5 接缝 scoped GO：12/12、24/24、0＋0 洞。完整 model-bound 消息、三个标签、固定顺序及两种无选区 typed 规则均在台上；只口述可发，没补打也没说话则不发。transcript、ARIA 与英中实图一致，公开 `write.go:162-167`、`compose.go:420-442` 已核。证据 `state/coord-1217-0640-review/fixed-review.md`。 | 2026-12-17 |
| Voxt-222 | P1 · helper-supervisor Step 4 等待与 kill 分支不可达 | **已关闭·固定 `66c80a9d58` Step 4 与 Step 3→4→5 接缝 scoped GO** | Stop 先写 intentional/stopped，再发 shutdown、关输入；A 在 1.2 秒自行退出、不调用 kill，B 到 3 秒仍存活才 kill 并等待 exited，终态不自动重启。12/12、24/24、0＋0 洞；审计 18 stage entries、130 stage states、8 deep entries、failures=[]。不扩其他步、后续提交或全章。证据 `state/coord-1217-0900-review/fixed-review.md`。 | 2026-12-17 |
| Voxt-223 | P1 · microphone-inputs 录音状态矛盾且 watchdog 只有结果 | **已关闭·固定 `ddeaf2c70b` Steps 2／4 scoped GO** | 两步与相邻接缝各 12/12、24/24、0＋0 洞；30 entries、180 states、20,236 checks、12/12 negative controls caught、failureCount:0。录音／停止状态和两条独立 watchdog／deviceLost 记录闭合，不扩 Steps 1／3、后续提交或全章。证据 `state/coord-1217-1010-review/fixed-review.md`。 | 2026-12-16 |
| Voxt-224 | P1 · speech-recognition-routes 缺 DFlash guessed_ids 验证过程 | 有效·源码复核；voxt-1216-0151 候选 17 | 在 Step 6 后新增验证步，用同一猜测序列演 `prompt pass→target logits 顺序比较→匹配前缀提交→首个 mismatch 截尾→accepted_count 处 target prediction 成为下一 token`；当前主线和 deep 都没有 first miss／rollback（`transcript/voxt/speech-recognition-routes.md:115-136`；`src/deep/voxt-speech-recognition-routes.en.md:289-343`；公开 `42b5b8cc` 的 `qwen3_asr_transcriber.cpp:370-397`）。#3285 的 `57→189`、`244→402 tok/s` 与另一不同样本的 `30.4→34.6 s（0.88×）` 分开呈现，后者未绑定测量 SHA，不合并成普遍提速；实做后才将 #3285 改为 shown 并重算覆盖矩阵。 | 2026-12-16 |
| Voxt-225 | P1 · helper-permissions-hotkeys 特殊 hotkey 路由未上演 | **已关闭·固定 `85dfe75f28` Step 4 scoped GO** | 新增 route-comparison step，沿用同一录音和上一结果卡演 `FinishID+trigger+finish=true→Stop`、`FinishID+finish=false→no action`、`PasteLast+Idle→Paste`、`PasteLast+Recording+finish=true→Stop`；当前普通 dictation／cancel 表未覆盖这些分支（`transcript/voxt/helper-permissions-hotkeys.md:44-83`；`src/deep/voxt-helper-permissions-hotkeys.en.md:97-103`；公开 `42b5b8cc` 的 `route.go:84-89,100-112`）。Strict-shortcut 对照仍归 Voxt-202，不在本项重复。 | 2026-12-16 |
| Voxt-226 | P1 · language-model-connection Step 7 多字段 relax 未上演 | 有效·源码复核；voxt-1216-0151 候选 19 | 增加完整 request-body 前后对照，不只演 `stream_options`：`temperature rejected→sampling=false→同时删除 temperature/top_p`，`ExtraBody key rejected→extra=false→整个 map 消失`，可选图片另列一行；写清两轮可以删除两个以上字段（`transcript/voxt/language-model-connection.md:164-185`；`src/deep/voxt-language-model-connection.en.md:289-312`；公开 `42b5b8cc` 的 `Voxt/internal/llm/openai.go:191-225`）。 | 2026-12-16 |
| Voxt-227 | P1 · file-transcription Steps 3→8 cue 字段链断裂 | 有效·源码复核；voxt-1216-0151 候选 14 | Step 3 用 deep 已有的两条完整 JSON 替换 `{"segment":…}`，让同一 cue 的 `start/end/text` 进入 Step 8，并显示 `3,400,000,000 ns÷1,000,000=3,400 ms→00:00:03,400` 与 `7,850,000,000 ns→00:00:07,850`，文本保持 `Good morning.`／`See you at noon.`（`transcript/voxt/file-transcription.md:64-87,175-190`；`src/components/voxt/FileTranscription.svelte:198-211,486-496`；`src/deep/voxt-file-transcription.en.md:122-130`）。 | 2026-12-16 |
| Voxt-228 | P1 · update-checks Step 2 最高版本选择缺扫描过程 | 有效·源码复核；voxt-1216-0151 候选 15 | 按 newest-first 扫描 surviving candidates，逐项显示 `candidate tuple/current best/comparison result`：`2.0.4→best=2.0.4`，随后 `1.16.3→no replacement`，再交 Step 3 比较 running version；当前过滤后直接宣布胜者（`src/components/voxt/UpdateChecks.svelte:247-262`；`transcript/voxt/update-checks.md:46-64`；公开 `42b5b8cc` 的 `updates_github.go:173-185`）。 | 2026-12-16 |
| Voxt-229 | P1 · shared-model-library Step 5 的 500 ms 超时分支未上演 | 有效·源码复核；voxt-1216-0151 候选 12 | 新增 `TIMEOUT · independent run`：500 ms 时 sister 仍为 true，Voxt 此刻开始 paste，并与正常 `sister clears→Voxt starts→both done` 并列；现有相位只见两者先后反转、最终均 false，正常序列不能证明 `paste anyway` 的超时分支（`src/components/voxt/SharedModelLibrary.svelte:450-477`；`.bot/out/voxt-quality-1216/probe/report.json`）。 | 2026-12-16 |
| Voxt-230 | P2 · personal-dictionary Step 6 英中手机 controls 越出首屏 | 有效·固定 `e0ad016e`；`8bb7ce8e` 补充 | Step 6 与 Step 5→6 接缝 scoped NO-GO：12/12、23/24、0 内容洞、1 最终显示洞。22 entries／66 states 的 28 条失败全部是 Step 6 英中 360／390／430 px `controls below viewport`，包含一条接缝；固定 `8bb7ce8e` 复测中文 390 px 终相底边仍为 **1107.484375**。压缩手机纵向布局，不改已通过的全词典备注路由，不扩其他步或全章。证据 `state/coord-1216-1800-review/voxt-audit/report.json`、`state/coord-1217-0531-review/fixed-review.md`。 | 2026-12-17 |
| Voxt-231 | P2 · personal-dictionary Steps 7–10 相邻接缝手机 controls 越出首屏 | 有效·固定 `6f5d2616`；`8bb7ce8e` 补充 Steps 7–9 与英文 430 px | 中文 390×844 的 Step 8 与 Step 10 终相 controls 底边分别为 1225.09375／1272.125；固定 `8bb7ce8e` 补测 Steps 7／8／9 底边 **1201.5625／1225.09375／1178.046875**，Step 8 英文 430 px 最大底边 **1357.56**。只跟踪这些相邻接缝的手机纵向阅读断裂，不改 Step 9 已通过的提议／接受机制，不扩其他步或全章。证据 `state/coord-1216-2040-review/fixed-review.md`、`state/coord-1217-0531-review/fixed-review.md`。 | 2026-12-17 |
| Voxt-232 | P1 · settings-page Step 1 字段与真实 JSON 路径没有对应 | 有效·`voxt-1216-0725` 候选 1 独立复核 | 抽象纸／槽比喻要先对应界面字段与真实嵌套 JSON 路径；root 示例不得违反本章 unknown-field 规则。 | 2026-12-16 |
| Voxt-233 | P1 · settings-page Step 2 外部改库与覆盖来源丢失 | 有效·`voxt-1216-0725` 候选 2 独立复核 | 终态保留外部改库及覆盖来源，让读者能还原谁覆盖谁，不只显示最后值。 | 2026-12-16 |
| Voxt-234 | P1 · settings-page Step 3 损失先于 model setups 与凭据定义 | 有效·`voxt-1216-0725` 候选 3 独立复核 | 先解释 model setups、`setup.done` 与 Keychain，再宣布损失，修复因果顺序和首现定义断裂。 | 2026-12-16 |
| Voxt-235 | P1 · settings-page Step 4 精确读取与拼错结果互相矛盾 | 有效·`voxt-1216-0725` 候选 4 独立复核 | 不要同时声称按精确名字读取和拼错后结果不确定；用同一拼错例子演示实际读取规则。 | 2026-12-16 |
| Voxt-236 | P1 · settings-page Step 5 首现名词缺用途与例子 | 有效·`voxt-1216-0725` 候选 5 独立复核 | 为 `Opening`、`service id` 等首现名词补一句用途和具体例子，再进入操作结果。 | 2026-12-16 |
| Voxt-237 | P1 · settings-page Step 6 参与者与数据流混在一起 | 有效·`voxt-1216-0725` 候选 6 独立复核 | 分清 Keychain、ActNow、family、Hub 与两种语言字段的参与者和数据流，避免同一步同时引入却无对应关系。 | 2026-12-16 |
| Voxt-238 | P1 · settings-page 全章 JSON 对象与 key／page 含义不连续 | 有效·`voxt-1216-0725` 候选 8 独立复核 | 用一份持续的 JSON 对象贯穿全章，保持 `key`／`page` 含义稳定；这是章级连续性，与单步字段问题分开。 | 2026-12-16 |
| Voxt-239 | P1 · settings-page Step 5 校验例子不能区分时机 | 有效·`voxt-1216-0725` 候选 10 独立复核 | 采用能区分中点的 `1400→2000` 例子说明校验时机；不采用同样位于中点的 `2500→2000`。 | 2026-12-16 |
| Voxt-240 | P1 · settings-page 章末没有回收安全操作结论 | 有效·`voxt-1216-0725` 候选 11 独立复核 | 章末回收本章建立的安全操作结论，再交给下一章，不停在单步操作结果。 | 2026-12-16 |
| Voxt-241 | P1 · meeting-capture-modes Step 5 例子缺少两类先后操作 | 有效·`voxt-1216-0725` 候选 13 独立复核 | 所选例子要同时包含 new tracks start 与 old ones stop 两类操作，才能说明“new tracks start before old ones stop”。 | 2026-12-16 |
| Voxt-243 | P1 · shared-model-library 1／3–5 应用、目录、资源和操作者身份混用 | **已关闭·固定 `7faf44903b` Steps 1／2／4／5／6 已审机制范围** | 两个 actor、两个目录、一致模型 ID 与读写删操作已闭合；Steps 1／2／4／6 及相邻接缝各 12/12、24/24、0＋0 洞，Step 5 为 12/12、23/24、0 内容洞、1 最终显示洞，六处手机交叉另记 Voxt-260。替代审计 58 entries、338 states、6,830 checks、0 failures。Step 3 保持原状，不扩其他步、后续提交或全章。证据 `state/coord-1217-2230-review/fixed-review.md`。 | 2026-12-17 |
| Voxt-260 | P2 · shared-model-library Step 5 英中手机软目标文字与线交叉 | 有效·固定 `7faf44903b` 通用手机门与协调复核 | Step 5 scoped NO-GO：12/12、23/24、0 内容洞、1 最终显示洞。英中 360／390／430 px 各有 1 条 `svg-shape` 失败，`soft target 9.6`／`软目标 9.6` 与线交叉尺寸分别为 3.6×1.4、3.8×1.6、4×2.5 CSS px，共六处。调整标签或引导线，保留 60% 软目标及 unload 机制，不扩其他步或全章。证据 `state/coord-1217-2230-review/d/correct-mobile-{en,zh}.log`。 | 2026-12-17 |
| Voxt-261 | P1 · thinking-level 1–2 未解释档位改变什么及应用语境 | 有效·`voxt-1217-1603` C01+C02 独立入库 | 章首先回答 thinking level 改变哪个请求行为、属于哪个功能，再讲服务默认与单次覆盖；不能用 `think longer` 同义反复，也不能让读者自带 pill、tidies 和任务范围。证据 `state/coord-1218-0050-review/quality-intake.md`。 | 2026-12-18 |
| Voxt-262 | P1 · thinking-level 2 三类 ThinkModes 没有映射到菜单 | 有效·`voxt-1217-1603` C03 独立入库 | 把 `off/on`、named effort、token budget 分别对应到菜单行和服务能力；Low／Medium／High 只作当前服务例子，不写成所有服务的统一规则。证据 `state/coord-1218-0050-review/quality-intake.md`。 | 2026-12-18 |
| Voxt-263 | P1 · thinking-level 3 改档取消重发及长文分段状态断裂 | 有效·`voxt-1217-1603` C04+C07 独立入库 | 解释为什么不能保留半成品并按新档继续，以及 segmented long text 为什么分段、旧段落是否作废；取消、重发与段落身份须在同一请求链上发生。证据 `state/coord-1218-0050-review/quality-intake.md`。 | 2026-12-18 |
| Voxt-264 | P1 · thinking-level 5 与章末边界规则被循环末例覆盖 | 有效·`voxt-1217-1603` C05+C06+C08+C16、`voxt-1217-1326` C16 独立入库 | 末相保留 Esc、选当前档、无档位服务三行 recap，并补恰好一个档位时 `len(llmThinkLevels)>1` 的规则；说清消失的是小标签还是整个按钮、answer cards 指什么，回收章首问题。证据 `state/coord-1218-0050-review/quality-intake.md`。 | 2026-12-18 |
| Voxt-265 | P1 · local-model-servers 2 draft 失败与同次无 draft retry 未同图 | 有效·`voxt-1217-1603` C09 独立入库 | 计划要求的失败／回退不能只在出处点名；同一启动例要上演 draft 启动失败、同次无 draft retry 和最终结果，保留原启动身份。证据 `state/coord-1218-0050-review/quality-intake.md`。 | 2026-12-18 |
| Voxt-266 | P1 · meeting-live-and-final 1 live／final 只是预写结果卡 | 有效·`voxt-1217-1603` C10 独立入库 | 让同一份 WAV／会议记录经历读取、live 产出和 final 产出；不能用两张预写结果卡替代机制对象，也不能把整卡揭示计作机制动画。证据 `state/coord-1218-0050-review/quality-intake.md`。 | 2026-12-18 |
| Voxt-267 | P1 · notes 2 finish→saveNote→History 没有发生在同一条记录 | 有效·`voxt-1217-1603` C14 独立入库 | note 字段已经列出后，还要让同一条 note 经历 `finish → saveNote → History` 的记录形成；不能用整卡揭示替代保存与读取。证据 `state/coord-1218-0050-review/quality-intake.md`。 | 2026-12-18 |
| Voxt-268 | P1 · logs-tests-and-evaluation transcript 漏取后续 details 与覆盖矩阵 | 有效·`voxt-1217-1326` C14 独立入库 | 生成器只取第一个 `<details>`，导致 leaves-out 与六主题覆盖矩阵从 transcript 消失；修正 `scripts/transcript.mjs` 的真实内容提取和审计一致性，不能用 coverage 数字通过冒充内容存在。证据 `state/coord-1218-0050-review/quality-intake.md`。 | 2026-12-18 |
| Voxt-269 | P1 · what-home-counted Steps 1–3 完成结果、两种字符数与每日格汇总链断裂 | 有效·`voxt-1219-1116` 候选 1+2+3 | 先定义 completed non-empty result 和 daily cell 再展示；区分原始识别字符与 polished 结果字符，把单条结果存储到 Home 汇总画成一条所有权链，不让 SQLite 写读碰巧相接。 |
| Voxt-270 | P1 · what-home-counted Steps 3–6 数据库读取、合并重建与删除链未闭合 | 有效·`voxt-1219-1116` 候选 4+5 | 讲清唯一 SQLite 路径、reader→file 映射、typed-vs-voice 合并重建、optional-audio 统计及删除 result→history→summary 的链；孤立 `del=1` 回包不等于教会删除。 |
| Voxt-271 | P1 · one-dictation Step 7 本地／远程分支顺序与 eligibility 不明 | 有效·`voxt-1219-1116` 候选 6 | 本地模型已选且 ready 才走本地识别后接可选 LLM；远程已选才上传音频、收远程结果后接可选 LLM；本地不可用不能画成静默走远程。 |
| Voxt-272 | P1 · one-dictation Step 9 显式停止／超时停止与 Try 假文本身份不清 | 有效·`voxt-1219-1116` 候选 7+8 | 把 explicit-stop 与 timeout-stop 画成两条控制路径；Settings `Try` 的超时原因和 fake/transcribed 文本要归属于当前示例 UI，不能看成真实录音或新识别。 |
| Voxt-273 | P1 · one-dictation Step 10 新结果计数边界与 History／每日汇总所有权链缺失 | 有效·`voxt-1219-1116` 候选 9+10 | 定义 counted completion、真正新的成功结果与 retry replacement，并把成功结果到 History/daily summary 连起来；识别成功不等于持久化了一个新结果。 |
| Voxt-274 | P1 · speech-recognition-routes Step 3 session、token bucket 与 streaming generation 未先定义 | 有效·`voxt-1219-1116` 候选 11+12 | 首次使用前解释 session identifier、input token bucket、streaming generation；让同一 session 拥有增量 partial stream，另一 session 不能覆盖它。 |
| Voxt-275 | P1 · speech-recognition-routes Steps 4–5 远程整段／本地流式边界与 finalizer 结果不清 | 有效·`voxt-1219-1116` 候选 13 | 区分 remote full-audio 与 local streaming partial/result，并演出 finalizer 的 no-LLM fallback 与 failure 是不同结局；跳过 LLM 不自动等于听写失败。 |
| Voxt-276 | P1 · deliver-text-safely Steps 1–2 三种规则入口、匹配范围与替换输入混淆 | 有效·`voxt-1219-1116` 候选 14+15+16 | auto-learn／manual replace／import 各有入口和 match/replace 范围；区分 literal text 与作用于 recognized source 的规则，显示的 after-text 不是 match input。 |
| Voxt-277 | P1 · deliver-text-safely Step 3 字面匹配规则与 raw→replacement→LLM 链断裂 | 有效·`voxt-1219-1116` 候选 17+18 | 讲清 case-insensitive、whole-word literal matching 和首个命中替换例子；raw text 经 replacements 后才成为 LLM input，不混合原文、替换文与润色文。 |
| Voxt-278 | P1 · meeting-live-and-final Step 7 UI 关闭与 helper 停止被混为一事 | 有效·`voxt-1219-1116` 候选 24 | 分开 UI open/close 与 helper start/stop：关闭 Meeting Notes 只控制可见性，本身不证明 helper 已终止。 |
| Voxt-244 | P1 · shared-model-library 1–5 默认共享的初始化与配置前提不清 | **已关闭·固定 `aeba8b1dca` Step 1 已审机制范围** | 已演启动时 root 已设置且非空才进入 `models.Gather`，再进入私有声明读取，不把收集模型等同于下载全部模型；公开 `Voxt/family.go:60-72`、`Voxt/internal/models/claims.go:162-191` 对应。Step 1 与 Step 1→2 接缝为 12/12、24/24、0 内容洞、1 最终显示洞 scoped NO-GO；1,448 checks、failures=[]、负控捕获 2。手机 controls 越出首屏另记 Voxt-259，不重开本机制，不扩其他步、后续提交或全章。证据 `state/coord-1217-1320-review/fixed-review.md`。 | 2026-12-17 |
| Voxt-245 | P1 · shared-model-library 2–3 snapshot 物理写入与身份未闭合 | 有效·voxt-1216-1553 独立 intake | 区分目录创建、临时写入、rename／manifest 更新和可被另一应用发现；一个 snapshot 的名称、路径、字节与引用身份保持一致。候选 8／12／15／19。 | 2026-12-17 |
| Voxt-246 | P1 · shared-model-library 3 claim count 与删除门禁未上演 | 有效·voxt-1216-1553 独立 intake | 具体演示哪些 claim 属于哪个 app／snapshot、count 何时增减、pending delete 何时可转为实际删除；不把 UI 删除按钮直接等同于字节已删除。候选 12–14。 | 2026-12-17 |
| Voxt-247 | P1 · shared-model-library 4 RAM cache owner 与生命周期不清 | 有效·voxt-1216-1553 独立 intake | 区分 disk snapshot、某 app 已加载的 RAM instance、共享字节和各自 cache；卸载／切换时谁仍持有引用必须可见。候选 20／21。 | 2026-12-17 |
| Voxt-248 | P1 · shared-model-library 5 reclaim 状态机不完整 | 有效·voxt-1216-1553 独立 intake | 从 claim 移除到 pending delete、最后一个 claim 消失、字节回收或仍被引用，明确失败／取消／重启后的状态，不把一天后的清理画成必然立即发生。候选 22／23／26。 | 2026-12-17 |
| Voxt-249 | P1 · snippets-and-triggers 2／3 cleanup 与更早答案身份不闭合 | 有效·voxt-1217-0129 独立 intake | 同一 cleanup 结束事件需接回更早答案的行内候选和对话状态，避免替换错对象；公开 `CleanupManager.swift:18-79`、`DictationViewModel.swift:2174-2213`、`InputSourceManager.swift:214-311`。候选 1。 | 2026-12-17 |
| Voxt-250 | P1 · snippets-and-triggers 3／5 最长触发竞争与扫描边界 | 有效·voxt-1217-0129 独立 intake | 演清最长触发词竞争、停止扫描位置及监听移除后的状态；`TextReplacementController.swift:389-463`、`CleanupManager.swift:126-132`。候选 2。 | 2026-12-17 |
| Voxt-251 | P1 · snippets-and-triggers 4／6 归一化与 raw-span veto 混用 | 有效·voxt-1217-0129 独立 intake | 区分归一化命中与原文 veto span，尾部 veto 不能扩大为整段禁止；`TextReplacementController.swift:317-387`、`CleanupManager.swift:18-79`。候选 3。 | 2026-12-17 |
| Voxt-252 | P1 · snippets-and-triggers 6 结束链缺同一记录身份 | 有效·voxt-1217-0129 独立 intake | said 记录→行内 marks→cleanup 队列→精确 replacement／插入长度须依次闭合，区分自动替换与仅删触发词；`DictationViewModel.swift:2174-2213`、`InputSourceManager.swift:256-309`。候选 4。 | 2026-12-17 |
| Voxt-253 | P1 · snippets-and-triggers 7 snippet 标点与长度账 | 有效·voxt-1217-0129 独立 intake | 用同一例子闭合标点修剪、尾随空白与 replacement 长度；`TextReplacementController.swift:317-463`。候选 5。 | 2026-12-17 |
| Voxt-254 | P1 · snippets-and-triggers 8 Transcribe-only 边界 | 有效·voxt-1217-0129 独立 intake | 明确 Transcribe-only 本段不替换，但此前行内结果／cleanup 是否仍消费及其边界；`DictationViewModel.swift:2174-2213`。候选 6。 | 2026-12-17 |
| Voxt-255 | P1 · rewrite-and-format 3 中文 raw／folded 身份混用 | 有效·voxt-1217-0129 独立 intake | 中文片段、raw 与 folded 文本保持同一记录身份，不能用归一化索引直接替换原文；`CleanupManager.swift:18-79`、`TextReplacementController.swift:317-387`。候选 8。 | 2026-12-17 |
| Voxt-256 | P1 · personal-dictionary 3／4 CJK 匹配与保存拒绝混淆 | 有效·voxt-1217-0129 独立 intake | 分开演 CJK 运行时匹配、词典验证／保存拒绝和后续使用，不把一种结果当另一种；候选 9。 | 2026-12-17 |
| Voxt-257 | P1 · snippets-and-triggers 5／6 替换文本递归扫描边界 | 有效·voxt-1217-0129 独立 intake | 演清新的替换文本不在同一轮递归扫描，明确游标与再次触发条件；`TextReplacementController.swift:389-463`。候选 10。 | 2026-12-17 |
| Voxt-258 | P1 · rewrite-and-format 6／7 Restore 失败／fallback 矩阵缺失 | 有效·voxt-1217-0129 独立 intake | Restore 失败、原稿保留、fallback 成败与用户重试形成完整矩阵，不把成功路径写成必然恢复；`CleanupManager.swift:18-79`、`DictationViewModel.swift:2174-2213`。候选 11。 | 2026-12-17 |
| Voxt-259 | P2 · shared-model-library Step 1 手机 controls 越出首屏 | **已关闭·固定 `5e8768e569` Step 1 与相邻接缝 scoped GO** | 390×844 英中终相为 4、计数 01／05，但 controls bottom 为 1098.73–1149.19 px，超过首屏预算 254.73–305.19 px；舞台→caption→controls 的纵向阅读顺序断裂。压缩本步手机高度，不改已关闭的 Voxt-244 启动 Gather／models.root 机制，不扩其他步或全章。证据 `state/coord-1217-1320-review/d-audit/shot-geometry.json`、`fixed-review.md`。 | 2026-12-17 |
| Voxt-168 | P1 · microphone-to-voice-frames Step 4 PCM16 数值与字节序缺推导 | **已关闭·固定 `2a43a316` 机制范围** | 已展开 `trunc(0.5×32767)=16383`、little-endian 低字节先存与 `255+63×256=16383`，并以 `-1→FF FF` 对照 two's complement。Step 4 与相邻接缝仍 scoped NO-GO（12/12、23/24、0 内容洞、1 最终显示洞），共享手机几何另记 Voxt-217，不扩其他步、后续提交或全章。证据 `state/coord-1216-0600-review/fixed-review.md`。 | 2026-12-16 |
| Voxt-169 | P1 · microphone-to-voice-frames Step 5 flush 触发者、单位和消费者不清 | **已关闭·固定 `2a43a316` 机制范围** | 安静与停止采集已区分；用户 Stop 触发 `flush()`，短帧不 padding。`100 samples÷16,000/s=6.25 ms`、`100×2 B=200 B` 与 `flush→capture.pcm→session` 消费者链闭合。Step 5 与相邻接缝仍 scoped NO-GO（12/12、23/24、0 内容洞、1 最终显示洞），共享手机几何另记 Voxt-217，不扩其他步、后续提交或全章。证据 `state/coord-1216-0600-review/fixed-review.md`。 | 2026-12-16 |
| Voxt-170 | P1 · microphone-to-voice-frames Step 7 高通缺截止点与响应 | **已关闭·固定 `a88ec321` 机制范围** | 默认 corner 80 Hz 与 50／80／200 Hz 响应已绑定波形并闭合；Step 7 内容 0 洞，最终 controls／response 文本几何另记 Voxt-218，不重开本机制，不扩其他步、后续提交或全章。证据 `state/coord-1216-0900-review/fixed-review.md`。 | 2026-12-16 |
| Voxt-171 | P1 · microphone-to-voice-frames Steps 8／10 VAD 切分与去向未闭合 | **已关闭·固定 `a88ec321` 机制范围** | `1×100 ms=5×20 ms`、320 samples、双阈值、skipped 后 run 归零及 file／streaming 最终消费者均已闭合；Steps 8／10 内容 0 洞，手机几何另记 Voxt-218，不重开本机制，不扩其他步、后续提交或全章。证据 `state/coord-1216-0900-review/fixed-review.md`。 | 2026-12-16 |
| Voxt-172 | P1 · microphone-to-voice-frames Steps 9–10 dB 与 dBFS 参照系混用 | **已关闭·固定 `a88ec321` 机制范围** | `−30→−23 dBFS`、四个上限取最小得 `+7 dB`、`2.24／0.89` 与 limiter recovery 已闭合；Steps 9／10 内容 0 洞，手机几何另记 Voxt-218，不重开本机制，不扩其他步、后续提交或全章。证据 `state/coord-1216-0900-review/fixed-review.md`。 | 2026-12-16 |
| Voxt-173 | P1 · microphone-to-voice-frames Step 2 台上逐列过程与 deep 数字不一致 | **已关闭·固定 `a88ec321` 机制范围；重排后对应 Step 1** | 重排后的 Step 1 已逐相逐列求平均，台上与 deep 数字一致；原 finding 的 Step 2 措辞按当前步序对账，不改原问题身份。Step 1 机制范围闭合，不扩其他步、后续提交或全章。证据 `state/coord-1216-0900-review/fixed-review.md`。 | 2026-12-16 |
| Voxt-174 | P1 · 共享章导航未扫描最近 ready 章且 previous 落点错误 | 关闭·固定 `6d544869` 复审通过 | `voxtNeighbors` 只取相邻章，`StepControls` 再按 ready 过滤，导致未 ready 章让 next 消失；前后都扫描最近 ready 章。previous href 补 `?step=last` 并恢复共享解析，验证英中、直接打开和前后连续穿行均落到上一章末步。报告候选 16／17。 | 2026-12-14 |
| Voxt-175 | P2 · setup-guide Step 1 共享重播标签碰撞且未区分手动回放 | 有效·固定 `1ad393dc` 几何通过、文案仍开放 | 固定复审中 replay 标签碰撞已消失，setup 审计 152 entries、failures=[]；但标签仍为 `replays／会重播`，没有按本 finding 改为 `manual replay／手动重播` 或等效白话。`opens once／只开一次` 指自动弹出，重播指手动回放，二者可共存但当前仍未写清。只补文案，不回退已通过的几何，不改变 guide 只自动打开一次的行为。证据 `state/coord-1215-2100-review/fixed-review.md`、`setup-all-steps/report.json`。 | 2026-12-14 |
| Voxt-176 | P2 · meeting-summary-and-export Step 1 与 Step 1→2 接缝共享焦点框穿字 | 有效·固定 `b710b4cb` 实图与 DOM 几何复核 | `motion-focus` 末相矩形在英中桌面和 360／390／430 px 手机的 Step 1 穿过自动链、点击或触发说明，Step 2 英中桌面接缝的底线也穿过失败批次保留原文的说明；探针 10 个失败行同属这一根因。让焦点框包住目标面板而避开文字，保留现有自动／点击语义与至少 10 CSS px 字号；复核双语桌面与三种手机宽度的 Step 1 末相，以及 direct 与 ArrowRight 进入 Step 2 的末相。证据 `state/coord-1214-0631-review/fixed-review.md`。 | 2026-12-14 |
| Voxt-115 | P1 · 19/2 末相的新卡替换与 Settings Try 只有规则文字 | 有效·固定 `15bece38` NO-GO | 等待与浮回已演对，但 `a newer one takes its place` 没有让新卡 B 实际替换等待的 A，`a Try in Settings clears it` 也没解释试什么、在哪里试；本步同时新增等待、单一等待位替换和 Try 清除，易读 **9/12**、原十二项 **20/24**、2 内容洞。保留 A 卡等待机制；用同一组对象演出 newer takes its place，并用一句白话或前面章节的回指解释 Settings Try，或把这条额外规则移出本步。证据 `state/coord-1208-0610-voxt/review/fixed-review.md`。 |
| Omni-200 | P1 · Ch.19 opening question, persistent object map, and Ch.18 handoff | 有效·最终裁决入库 | Ch.19 opening question, persistent object map, and Ch.18 handoff. Carry the same session/utterance objects from the previous chapter instead of introducing disconnected labels. 来源：`state/coord-1219-2330-review/adjudication-work/omni-1218-2136-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| Omni-201 | P1 · Ch.19 Step 2 append/configured/accepted message chain; show producer, payload, and consumer in order | 有效·最终裁决入库 | Ch.19 Step 2 append/configured/accepted message chain; show producer, payload, and consumer in order. 来源：`state/coord-1219-2330-review/adjudication-work/omni-1218-2136-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| Omni-202 | P1 · Ch.19 Step 3 replacement/adopt lifecycle; preserve the old and replacement objects until the adoption event is explicit | **已关闭·固定 `03661f1204`** | Ch.19 Step 3 replacement/adopt lifecycle; preserve the old and replacement objects until the adoption event is explicit. 来源：`state/coord-1219-2330-review/adjudication-work/omni-1218-2136-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。协调固定 Step 3 与 Step 2→3→4 接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**；旧对象、replacement、pending 600 与 adopt 后 close/cancel-wait/start/settings 链均可复述。证据 `state/coord-1220-1310-review/fixed-review.md`，不扩其他步、后续提交或全章。 | 2026-12-20 |
| Omni-203 | P1 · Ch.19 Step 4 independent-test identity, `auto` counterexample, and recap/close handoff | **已关闭·固定 `e3ad3269ba`** | Ch.19 Step 4 independent-test identity, `auto` counterexample, and recap/close handoff. 来源：`state/coord-1219-2330-review/adjudication-work/omni-1218-2136-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。协调固定 Step 4 与 Step 3→4 接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**；同一个 S、A、B 和 600 ms 身份连续，`adopt` 只复制 `session_language`，不再把上一段尾部当成 append 输入。证据 `state/coord-1220-1340-followup/fixed-review.md`，不扩其他步、后续提交或全章。 | 2026-12-20 |
| Omni-204 | P1 · Ch.19 Step 2 hot-change/early-close counterexample for an active TTS session; do not imply an accepted update retroactively rebuilds the active request | 有效·最终裁决入库 | Ch.19 Step 2 hot-change/early-close counterexample for an active TTS session; do not imply an accepted update retroactively rebuilds the active request. 来源：`state/coord-1219-2330-review/adjudication-work/omni-1218-2136-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| Omni-205 | P1 · Ch.01 Step 35 failing versus valid fixtures; keep their input, expected failure/success, and assertion identity distinct | **已关闭·固定 `081d548922`** | Ch.01 Step 35 failing versus valid fixtures; keep their input, expected failure/success, and assertion identity distinct. 来源：`state/coord-1219-2330-review/adjudication-work/omni-1218-2136-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。协调固定 Step 35 与 Step 34→35→36 接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**；独立源码探针确认 A 的错名字段在第一关抛 `ConfigPathError`，B 的合法字段独立通过三关并注入 `0.78`，两者输入、结果和断言身份不混用。证据 `state/coord-1220-1510-review/fixed-review.md`，不扩其他步、后续提交或全章。 | 2026-12-20 |
| Omni-206 | P1 · Ch.01 Steps 6–8 input parsing, conflict check, ordering, and complete field path | **已关闭·固定 `6963f0cf01` Steps 6–8 已审机制范围** | Steps 6–8 与 Steps 5→6→7→8→9 接缝各 12/12、23/24、0 内容洞、1 最终显示洞 scoped NO-GO；独立内容／来源复核为 12/12、24/24、0 内容洞。公开 pin `34961b7df8` 的 10 个测试与三个 fixture 探针确认覆盖、同 rank 冲突和父先子后顺序。两组手机几何缺陷另记 Omni-218，不重开本机制，不扩其他步、后续提交或全章。证据 `state/coord-1220-1620-review/fixed-review.md`。 | 2026-12-20 |
| Omni-218 | P2 · Ch.01 Steps 6–8 手机 previous 与 zh430 首屏几何断裂 | 有效·协调固定复审 | Step 6 从 Step 5 previous 进入时，en390／zh360／zh390／zh430 controls 底边分别为 1362.71875／1301.09375／1362.71875／1466.71875 px，均超出 844 px 首屏；Steps 7／8 与 Step 8→9 的 zh430 controls 底边重复为 864.40625 > 844。v4 的 18 条真实几何失败归这两组；压缩 previous 终相和 zh430 手机布局，保留全部字段、比较与下一问。证据 `state/coord-1220-1620-review/omni206-audit/report.json`。 | 2026-12-20 |
| Omni-219 | P2 · Ch.23 Steps 1–4 英文手机 direct controls／counter 越出首屏 | 有效·协调固定复审 | 固定 `20e0a39408`：Steps 1／2／3 在 en-360／en-430 direct 分别产生 54／74／30 条 scoped controls 几何失败，最大 controls 底边均为 **856.546875 CSS px > 844**；Step 4 有 24 条同类失败，最大底边 **858.59375 CSS px**。0／100／500／1500 ms 与 reduced-motion 稳定复现，四步均为 scoped NO-GO；Step 4 已审机制不重开，Ch.24 Step 1 与实际章际交棒保持 scoped GO。压缩共享英文手机布局，保留全部内容和控制项。证据 `state/coord-1220-1830-review/fixed-review.md`。 | 2026-12-20 |
| Omni-220 | P2 · Ch.1 Step 30 中文 390 px 手机 controls／counter 越出首屏 | 有效·协调固定复审 | 固定 `16e35efa68`：Step 30 单独把 `_active=false` 与仍保留的 `input_features` 放在同一反例中；中文 390×844 终相 controls 底边 **1103.984375 CSS px > 844**，实图可见纵向阅读断裂。Step 29 与 Step 28→29 不受影响并已通过，Step 29→30 因此保持 scoped NO-GO；压缩 Step 30 中文手机布局，保留非活跃状态、输入仍留存和控制项。证据 `state/coord-1221-0230-review/omni214-audit-v3/s29-next-zh-390-step30-final.png`。 | 2026-12-21 |
| Omni-207 | P1 · measurement records are formed run by run; narrow attribution wording to what those records establish | **已关闭·固定 `eb871fe08d`** | measurement records are formed run by run; narrow attribution wording to what those records establish. 来源：`state/coord-1219-2330-review/adjudication-work/omni-1218-2136-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。协调固定 Ch.7 Step 7 与 Ch.8 Step 1／8 接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**；逐次 p90 均值及差值不再被用来定位内部等待。证据 `state/coord-1220-1030-review/fixed-review.md`，不扩其他步、后续提交或全章。 | 2026-12-20 |
| Omni-208 | P1 · Ch.23 WAV output to Ch.24 reset/overwrite/mask handoff; merged with the duplicate Ch.23→24 candidate in `omni-1219-1156` rather than allocated twice | **已关闭·固定 `fafbbbdac6` 已审机制范围** | 固定 Ch.23 Step 4、Ch.24 Step 1 与实际章间接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。L 的 WAV 回到 caller 后换用新构造例 A；A 的行关闭后 B 可复用该行且五个旧值格保留，reset／overwrite／mask 留到后续步。Ch.23／24 审计分别 **13 entries、90 stage＋8 deep states** 与 **10 entries、42 stage＋8 deep states**，实际章链接 **4 entries**，均 `failures=[]`，英中代表图已目检。不扩其他步、后续提交或全章，两章保持 `ready:false`。证据 `state/coord-1220-1730-review/fixed-review.md`。 | 2026-12-20 |
| Omni-209 | P1 · Ch.23 Step 4 server-internal `Client` versus external cookbook caller identity | 关闭·协调固定复审 | 固定 `58ea6adfe5`：公开 `sglang_omni/client/client.py` 将 `Client` 定义为 API adapter 使用的内部 client，双语 caption 和 deep 已把它与外部 cookbook 调用方分清；身份机制闭合。Step 4 与 Step 3→4 仍因既有 Omni-219 的英文手机 controls 首屏问题为 scoped NO-GO，Ch.24 Step 1 与章际交棒为 scoped GO，不扩其他步或全章。证据 `state/coord-1220-2000-review/fixed-review.md`。 | 2026-12-20 |
| Omni-210 | P1 · Reply A's constructed startup snapshot and update-event order | **已关闭·固定 `fe16ff6d15` GO** | Ch.18 Step 2 与 Step 1→2→3 机制接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。A 的请求先按旧说明、0.2 和 64 构造，后续更新保存 session 记录，B 的新请求再读新说明、0.8 和 128，A 不倒回重建；固定源码 `ef7d3106e0` 核对一致。Step 2 审计 **18 entries、130 stage（含 2 reduced）＋16 deep states、failures=[]**，接缝审计 **2 entries、8 boundary states、failures=[]**，英中代表图已目检。不扩其他步、后续提交或全章，Ch.18 保持 `ready:false`。证据 `state/coord-1220-2100-review/fixed-review.md`。 | 2026-12-20 |
| Omni-211 | P1 · disambiguate `max_new_tokens_per_unit`, protocol-known but profile-rejected `max_new_tokens`, internal `max_tokens`, and audio `unit_ms` by layer | **已关闭·固定 `0dae2f90a7` GO** | Ch.18 Steps 1／3／4、Step 2 回归及实际探测的 Ch.17 Step 5→Ch.18 Steps 1→2→3→4→Ch.19 Step 1 接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。公开 `max_new_tokens_per_unit`、protocol-known 但 profile 可拒绝的 `max_new_tokens`、内部 `max_tokens` 与音频 `unit_ms` 已按层区分；固定源码 `ef7d3106e0` 核对一致。受影响步审计 **22 entries、114 stage＋6 deep states、failures=[]**，接缝 **2 entries、18 boundary states、failures=[]**，英中代表图已目检。不扩后续提交或全章，Ch.18 保持 `ready:false`。证据 `state/coord-1220-2140-review/fixed-review.md`。 | 2026-12-20 |
| Omni-212 | P1 · adapter/runtime save order: actor, input, and persisted object remain explicit beyond the closed declaration→capability scope of Omni-181 | **已关闭·固定 `ec7292be6b` GO** | Step 2 与 Step 1→2→3 机制接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。固定公开 `sglang-omni@ef7d3106e0` 的 `runtime.py:250-262,295-317`：adapter 接收 candidate 与 accepted_samples 并返回后，runtime 才保存 config/granted，再发出删去参考声音的公开副本；A 不重建，B 下一次读取。Step 2 审计 **18 entries、130 stage（含 2 reduced）＋16 deep states、failures=[]**，英中代表图已目检。不扩其他步、后续提交或全章，Ch.18 保持 `ready:false`。证据 `state/coord-1220-2240-review/fixed-review.md`。 | 2026-12-20 |
| Omni-213 | P1 · historical/work-node ownership of `model`, whole-candidate rejection for `model + temperature`, and no partial candidate save | **已关闭·固定 `01e2442d91` GO** | Ch.18 Step 3、Step 2 回归与实际探测的 Step 2→3→4 机制接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。固定公开 `sglang-omni@ef7d3106e0` 的 `negotiation.py:64-94,347-355`：完整候选统一校验，`model/type` 由服务端覆写；model 是工作节点而非请求字段，任一非法字段令整个候选 patch 不保存，合法重试仍保存，历史不清空。Step 3 与 Step 2 回归审计各 **18 entries、130 stage（含 2 reduced）＋16 deep states、failures=[]**，接缝 **2 entries、18 boundary states、failures=[]**，英中代表图已目检。不扩其他步、后续提交或全章，Ch.18 保持 `ready:false`。证据 `state/coord-1220-2310-review/fixed-review.md`。 | 2026-12-20 |
| Omni-214 | P1 · make the two removable side conditions and the surviving main path visibly distinct; retain the causal object transitions | **已关闭·固定 `16e35efa68` 已审范围 GO** | Ch.1 Step 29 与 Step 28→29 接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。R-A／R-B 分别独立计算 `11−3=8`、`11−3−3=5`，两个可移除旁支与保留主线已分清，事件／结果身份及因果对象转换闭合；Step 29 审计 **13 stage entries、57 stage（含 2 reduced）＋8 deep states、3 next-seam entries、6 next-seam states、failures=[]**，英中代表图已目检。Step 29→30 的独立 Step 30 手机纵向断裂另记 **Omni-220**，不扩其他步、后续提交或全章，Ch.1 的 `ready:true` 不变。证据 `state/coord-1221-0230-review/fixed-review.md`。 | 2026-12-21 |
| Omni-215 | P1 · preserve the event/result identity through the relevant processing and return path; do not substitute a generic success card | 有效·最终裁决入库 | preserve the event/result identity through the relevant processing and return path; do not substitute a generic success card. 来源：`state/coord-1219-2330-review/adjudication-work/omni-1219-1156-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| Omni-216 | P1 · show the state/record transition that explains the resulting behavior, including the counterexample boundary established by the pinned implementation | **已关闭·固定 `a07889463b`** | show the state/record transition that explains the resulting behavior, including the counterexample boundary established by the pinned implementation. 协调固定 Ch.5 Step 6 与 Step 5→6→7 接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。普通 SHM 超时清理／归还名额／删除等待记录与标记 KV 无终态 ACK 时保留 pending／租约的反例边界，已由固定相位、公开 pin `2657adefcc` 和 **18 entries、84 stage＋64 deep states、failures=[]** 复核；英中代表图已目检。证据 `state/coord-1221-0600-review/fixed-review.md`，不扩其他步、后续提交或全章。 | 2026-12-21 |
| Omni-217 | P1 · retain the request/configuration identity and producer→consumer chain through the demonstrated path | 有效·最终裁决入库 | retain the request/configuration identity and producer→consumer chain through the demonstrated path. 来源：`state/coord-1219-2330-review/adjudication-work/omni-1219-1156-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| ML-243 | P1 · Ch.45 Step 1 — motivate input-byte savings and make the 2-byte reuse arithmetic, indices, FLOP convention, and concrete value reuse self-contained | **已关闭·固定 `3d89d123be` GO** | Step 1 与 Step 1→2 接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。输入字节动机、`i/j/k`、2-byte 元素、16 FLOPs、重读 32 bytes／只装一次 16 bytes 及 C01 复用 `A00=1`、`A01=2` 均自洽并有固定来源；Step 1 50 stage＋8 deep、Step 2 接缝 68 stage＋8 deep 均 failures=[]，英中代表图已目检。不扩 Steps 2–4、ML-244～249 或全章，Ch.45 保持 ready:false。证据 `state/coord-1220-1420-review/fixed-review.md`。 | 2026-12-20 |
| ML-244 | P1 · Ch.45 Steps 2/4 — calibrate arithmetic intensity with an explicitly separate HBM peak-model account | **已关闭·固定 `4d1e469f9a` GO** | Steps 2／4 与 Step 1→2→3→4 接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。独立复算 H100 分界点 `989÷3.35≈295.2239`、miss `128÷64=2`、hit `128÷48≈2.6667` 与 L2 节省 `16÷64=25%`；只有明确以 HBM 字节为分母时才比较强度，L2 提供的 16 bytes 不进分母。两步审计各 13 entries、68 stage＋8 deep states、failures=[]，英中代表图已目检。不扩其他 finding、后续提交或全章，Ch.45 保持 ready:false。证据 `state/coord-1220-1545-review/fixed-review.md`。 | 2026-12-20 |
| ML-245 | P1 · Ch.45 Step 2 — draw the A/B/C matrix shapes and explain why inner length K cancels | **已关闭·固定 `a7eecefa6a` 已审机制范围** | 固定 Step 2 与 Step 1→2→3 接缝各 **12/12、23/24、0 内容洞、1 最终显示洞，scoped NO-GO**。同一固定输入 `(M,N,K)=(2,3,4)` 用 `2×4·4×3=2×3` 抵消 K，Step 3 再求 `(T,T)`；审计 **13 entries、68 stage＋8 deep states、failures=[]**，负控原样回退注释得预期 **13 个 scoped failures**。英文桌面 phase 5 行注释横向裁切另记 **ML-263**，不扩其他步、后续提交或全章，Ch.45 保持 `ready:false`。证据 `state/coord-1220-1730-review/fixed-review.md`。 | 2026-12-20 |
| ML-246 | P1 · Ch.45 Step 3 — state the fixed-byte experiment, enumerate unique positive shapes, then prove the square maximizes output | **已关闭·固定 `0d3a947766` GO** | Step 3 与 Step 2→3→4 接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。固定 32-byte 输入预算时 A、B、C 形状均随 Mt／Nt 改变；唯一形状为 `1×7`、`2×6`、`3×5`、`4×4`，`MtNt=16−(Mt−4)²≤16`，方形最多 16 输出且 `64÷32=2`。两步审计各 13 entries、68 stage＋8 deep states、failures=[]，英中代表图已目检。不扩其他步、后续提交或全章，Ch.45 保持 ready:false。证据 `state/coord-1220-1830-review/fixed-review.md`。 | 2026-12-20 |
| ML-247 | P1 · Ch.45 Steps 1/4 — separate logical load-once accounting from the storage path and show the matrix partition that shares A0 | **已关闭·固定 `51245f8d7e` GO** | Step 1 与 Step 1→2 接缝已于 19:40 通过；固定 Step 4 与 Step 3→4 机制接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。`C0=A0×B0`、`C1=A0×B1` 共享 A0；miss 64 HBM bytes，hit 48 HBM＋16 L2 bytes，`128÷64=2`、`128÷48≈2.67`、`16÷64=25%`，L2 字节不进入 HBM 分母。Step 4 与接缝审计各 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**，英中代表图已目检。不扩其他步、后续提交或全章，Ch.45 保持 `ready:false`，ML-263 独立开放。证据 `state/coord-1220-2030-review/fixed-review.md`。 | 2026-12-20 |
| ML-248 | P1 · Ch.45 Step 4 — define hit/miss as alternative outcomes and distinguish `I(HBM)` from Step 2's input-byte intensity | **已关闭·固定 `090d2e04dd` GO** | Step 4 与 Step 3→4 机制接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。miss／hit 为独立结果：64 HBM bytes，或 48 HBM＋16 L2 bytes；`I(HBM)` 只用 HBM 分母，`128÷64=2`、`128÷48≈2.67`，与 Step 2 的全部输入分母分开。Step 4 与接缝审计各 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**，英中代表图已目检。不扩其他步、后续提交或全章，Ch.45 保持 `ready:false`，ML-249 保留未审，ML-263 独立开放。证据 `state/coord-1220-2240-review/fixed-review.md`。 | 2026-12-20 |
| ML-249 | P1 · Ch.45 Step 4 — add a three-rule recap before the A0→C0 chapter handoff | **已关闭·固定 `30b1fcfb78` GO** | Step 4 三条规则回顾与 Step 3→4 机制接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。同一组 C0／C1、A0、B0／B1 演清输出形状、输入复用与 `I(HBM)=FLOP÷HBM bytes`；Step 3 的 32-byte 预算与 Step 4 的 HBM 分母分别保留，hit 的 L2 字节不混入分母。Step 4 与接缝审计各 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**，英中代表图已目检。不扩其他步、后续提交或全章，Ch.45 保持 `ready:false`，ML-263 独立开放。证据 `state/coord-1220-2310-review/fixed-review.md`。 | 2026-12-20 |
| ML-250 | P1 · Ch.46 Step 5 → Ch.47 Step 4 — connect TMA's 128 B swizzle to WGMMA's descriptor and show the mismatch consequence | **已关闭·固定 `222302dcd3` GO** | Ch.46 Step 5 与 Step 4→5 接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。16 B chunk 按 `3 XOR row` 得槽序 `3,2,1,0,7,6,5,4`；匹配的 TMA／WGMMA 128 B descriptors 读到同一物理排布，构造的错读后果交给 Ch.47 Step 4。Step 5 审计 **13 stage entries、46 stage（含 2 reduced）＋8 deep states、2 seam entries、failures=[]**，双语 `handoff:true`，英中代表图已目检。不扩其他步、后续提交或全章，Ch.46 保持 `ready:false`。证据 `state/coord-1221-0230-review/fixed-review.md`。 | 2026-12-21 |
| ML-251 | P1 · Ch.47 Step 4 → Ch.48 Step 2 — carry WGMMA's 128-thread warpgroup scope into the single-thread `tcgen05.mma` issue transition | 有效·最终裁决入库 | Ch.47 Step 4 → Ch.48 Step 2 — carry WGMMA's 128-thread warpgroup scope into the single-thread `tcgen05.mma` issue transition. 来源：`state/coord-1219-2330-review/adjudication-work/ml-sys-1218-2248-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| ML-252 | P1 · Ch.36 Step 7 → Ch.37 Step 1 — identify t9 as token x and hand off its v0→v2 loss question | **已关闭·固定 `5128e46b1b`** | Ch.36 Step 7 → Ch.37 Step 1 — identify t9 as token x and hand off its v0→v2 loss question. 协调固定 Ch.36 Step 7 与 Ch.37 Step 1 的实际交棒各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。t9 在下一章明确成为 token x，同一个 v0 生成结果由 v1／v2 重算并引出 off-policy loss；公开 AReaL 来源、两章 transcript、**9 entries／57 stage＋8 deep** 与 **24 entries／88 stage＋8 deep** 审计均通过，英中代表图已目检。证据 `state/coord-1221-0600-review/fixed-review.md`，不扩其他步、后续提交或全章。 | 2026-12-21 |
| ML-253 | P1 · Ch.46: make the descriptor/TMA/swizzle mechanism traceable and preserve its general rules | 有效·最终裁决入库 | **Candidates:** 1+2+3+4+5+6+7+10+11+12+13+14. **Scope:** `tensor-memory-transfer` Steps 1–5 and the associated deep/prose chain. This group does not supplement or alter ML-208's Ch.48 scope.<br>Restore A0/C0 and the reason for moving the tile. Introduce TMA, shared memory, and the matrix-compute consumer in plain language. Show the descriptor lifecycle at the level supported by a pinned source, and bridge descriptor to tensor map. Use a constructed overlap schedule to show what the program does while TMA runs and what mbarrier completion permits. Before presenting XOR as the solution, show constructed simultaneous readers, same-bank-group contention, and queuing without claiming measured cycles.<br>Keep `slot = logical chunk XOR (row mod 8)` in the final state before substituting chunk 3, and add a boundary row so the rule cannot be generalized incorrectly. Distinguish selected from unselected columns, show a second coordinate under the same descriptor, and put “one instruction ≠ one memory access” in the main explanation. Align Step 1 deep formulas with what is actually drawn, and make the packet path identical in the component model and prose. Close with a compact chain recap and define or defer `register fragment`, `TMEM`, and `dstMem`.<br>**Acceptance:** a reader can explain why the tile moves, who creates and consumes the descriptor, what overlaps the transfer, and why swizzle helps the constructed readers. The final and reduced states retain the general rule, not only a transient special case. A reader can recompute a second coordinate and the row-127 example `3 XOR (127 mod 8) = 4`, distinguish program instructions from hardware accesses, and find no stage/deep path contradiction. No hardware timing, transfer-count, unverified host-API, or rendered-animation-quality claim is added. 来源：`state/coord-1219-2330-review/adjudication-work/ml-sys-1219-1400-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| ML-254 | P1 · Ch.12: carry token, hidden-state, label, gradient, and mask records through draft training | 有效·最终裁决入库 | **Candidate:** 16. **Scope:** `rl-speculative-decoding` Steps 2–6.<br>Show target forward producing `h(a)` from the input token; shift `[a,b,c,d,e]` and join the corresponding label; shift again for draft CE while retaining the same draft state; stop gradient records at target/shared components while allowing the MTP path; shift and multiply the two masks in place. New cards may annotate these transformations, but cannot replace the object transitions.<br>**Acceptance:** a reader can name each producer and consumer and track which records change, stop, or remain unchanged at every step, without treating a token itself as a hidden state. 来源：`state/coord-1219-2330-review/adjudication-work/ml-sys-1219-1400-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| ML-255 | P1 · Ch.05: preserve one request identity through distributed serving | 有效·最终裁决入库 | **Candidate:** 17. **Scope:** `distributed-serving` Step 8.<br>Carry constructed `rid=r0` through HTTP→rank0→workers→rank0→SSE, updating owner and state through accepted/running/token/delta/done. Keep symbolic token `t0` attached to that same request and make each return path visibly a state change of `r0`, not a new generic response card.<br>**Acceptance:** every phase identifies the same request and its current owner/state; no real request ID, production token ID, or live trace is implied. 来源：`state/coord-1219-2330-review/adjudication-work/ml-sys-1219-1400-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| ML-256 | P1 · Ch.16: retain one constructed PR's head and checks history | 有效·最终裁决入库 | **Candidate:** 19. **Scope:** `engineering-practice` Step 8's reader model only.<br>Use constructed `PR#123`: start `head=A, label=none, checks=[]`; a comment starts `checks(A)`; pushing B preserves A's history while creating `checks(B)`. Distinguish queued/running/passed and make clear that A passing does not make B pass.<br>**Acceptance:** a reader can tell which head each check belongs to and why a new head needs a new result. Actual GitHub/SGLang trigger rules remain LEAVE until a valid public source is available. 来源：`state/coord-1219-2330-review/adjudication-work/ml-sys-1219-1400-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| ML-257 | P1 · Ch.04 and Ch.07: show per-rank tensor state during collective operations | 有效·最终裁决入库 | **Candidates:** 20+21. **Scope:** `weight-updates` Step 3 and `gpu-communication` Step 2; not the later Ring schedule.<br>For broadcast, keep one four-value tensor identity while rank1/rank2 destinations change `empty→full`, then retain their own shards and become loaded. For all-reduce, update each GPU's local column to its reduced value with `1+2+3+4=10`, preserving rank and tensor identity. Label the all-reduce view conceptual rather than a communication schedule.<br>**Acceptance:** before/after buffer states and ownership are visible on every rank, and the reader can distinguish the conceptual reduction from the later Ring data movement. 来源：`state/coord-1219-2330-review/adjudication-work/ml-sys-1219-1400-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| ML-258 | P1 · Ch.26: drive overlap and apply from dependency completion | 有效·最终裁决入库 | **Candidates:** 23 (Ch.26 only)+24. **Scope:** `constraint-decoding` Steps 7–8; explicitly excludes Ch.22's already-present A/B lifecycle and ML-239's Ch.26 Step 6 parser/mobile scope.<br>Use one playhead per step. In Step 7, start G and M together, let M finish first, and change A from waiting to running only after both prerequisites complete; S follows. In Step 8, retain its separate G=8/M=12 example: G becomes done at 8 ms, M continues to 12 ms, apply waits with “mask not ready” during 8–12 ms, and only then apply→sample. Grow the exposed region with the playhead and preserve the existing serial/overlap/exposed arithmetic.<br>**Acceptance:** apply's state change is caused by prerequisite completion in both normal and reduced/final recaps, and the two steps' different time values are not conflated. No Ch.22 rewrite or ML-239 change is included. 来源：`state/coord-1219-2330-review/adjudication-work/ml-sys-1219-1400-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| ML-259 | P1 · Ch.32 Step 3: update `logcnt` on the selected expert and demonstrate only pinned tie behavior | 有效·最终裁决入库 | **Candidate:** 25. **Scope:** `expert-load-balancing` Step 3 only; excludes ML-154 Step 4, ML-125 Step 5 global EPLB, and ML-241 Step 5 router mapping.<br>Keep the current candidate values and comparisons, but update the chosen expert's persistent record `logcnt:1→2`, recompute its score, and use that changed record in round two. Add a tied input and execute/check the pinned `(weight/logcnt).max(dim=-1).indices` behavior, recording the observed returned index. Do not promise a cross-device or cross-version tie-break rule.<br>**Acceptance:** both selection rounds can be recomputed from the same changing expert records, and any tie example states exactly which pinned runtime produced its result. The older claim that Step 4 only reveals final placements is not reused. 来源：`state/coord-1219-2330-review/adjudication-work/ml-sys-1219-1400-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| ML-260 | P1 · Ch.30 Step 7: split original A in place before comparing handoffs | 有效·最终裁决入库 | **Candidate:** 26. **Scope:** `pipeline-microbatches` Step 7's split and movement, not ML-181's closed benefit/cost comparison or its scoped GO.<br>Divide original A at its existing position along the four-row boundary into A1/A2, preserving `4+4=8 rows`, total `32 rows`, and 32 MB. Move the resulting pieces through S0→S1 and update handoff count 4→8; then apply the same treatment to B/C/D before revealing the makespan/bubble comparison.<br>**Acceptance:** object identity and total work remain auditable before and after splitting, and the existing benefit/cost verdict is unchanged. 来源：`state/coord-1219-2330-review/adjudication-work/ml-sys-1219-1400-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| ML-263 | P2 · Ch.45 Step 2 English desktop phase-5 matrix-dimension note is clipped into the next panel | 有效·新增固定复审显示洞 | 固定 `a7eecefa6a` 英文桌面 1440×1000 phase 5 中，`Mt: A and C rows · Nt: B and C columns` 右端越出自身面板 **61.8996 CSS px**、伸入下一面板 **42.6095 CSS px**；对应 Step 2 与接缝各 **12/12、23/24、0 内容洞、1 最终显示洞，scoped NO-GO**。只修该注释 containment，不扩其他步、后续提交或全章。证据 `state/coord-1220-1730-review/fixed-review.md` 与 `ml-s2-en-desktop-p5.png`。 | 2026-12-20 |
| ML-262 | P2 · Ch.50 Step 4 末相重复显示同一个下一问 | 已关闭·固定 `0c7820a644` GO | 固定 `0c7820a644926826840628daa345ee6d2f65d3b6` 的 Step 4 与 Step 3→4 接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。13 个末相各只有一个下一问；三份 value 分别乘权重、逐项相加和 `[0.8410, 0.1801]` 的机制及数值均保留。原 `c6d0678e2f` 的重复显示缺陷已闭合。证据 `state/coord-1220-1440-review/fixed-review.md`、`ml50-step4-audit/`、`ml50-step3-seam-audit-r3/`；不扩其他步、后续提交或全章。 | 2026-12-20 |
| ML-261 | P1 · Ch.38 Step 5: show B's failure transition before excluding its sample | 有效·最终裁决入库 | **Candidate:** 27. **Scope:** `benchmark-traffic` Step 5's event sequence only; preserves ML-176's corrected arithmetic and scoped GO.<br>Start B at `sent at 500 ms / waiting`, transition it at 1,100 ms to `failed / terminal` (600 ms is elapsed failure time, not the timestamp), then remove it from latency samples while retaining it in `successful/total=3/4`. Form A/C/D's `[300,300,300]` only after their completions and derive median, wall time, and throughput in that event order.<br>**Acceptance:** the reader sees why B has no latency sample but still affects success count and wall time; all current numerical results remain unchanged. Real benchmark implementation claims remain LEAVE while the cited public source is unavailable. 来源：`state/coord-1219-2330-review/adjudication-work/ml-sys-1219-1400-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| Voxt-279 | P1 · Announcements: one concrete note through filtering, saved state, and card lifecycle | 有效·最终裁决入库 | **Candidates:** 1+5+6+7+17+18+21+24. **Scope:** `announcements` Steps 1, 4, 5, 6 and the Step 4 deep/prose chain.<br>Use one constructed note with `id/title/content/version/publishedAt` and carry that same identity from server list to filtered list, selected notification, saved document, and visible card. Distinguish two same-version IDs; show constructed dates and newest-first direction; make the Han/Latin-word count reproducible; show an unparseable version passing the first filter but failing exact running-version selection. Define `revision/appVersion/shownVersion/current` before using them, demonstrate the downgrade re-show, and distinguish “no new card,” an existing old card, first-check failure, and an already-closed card. Add the chapter question and final branch recap. In deep, put language-neutral pseudocode and a field table (`seen.IDs`, notification id, `action:announcement`, `next`) before source-call details.<br>**Acceptance:** a reader can trace one note and each document/card state without inferring object identity from version text alone. Dates and text are labelled constructed; no live-server claim is added. 来源：`state/coord-1219-2330-review/adjudication-work/voxt-1219-1520-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| Voxt-280 | P1 · Announcements: a complete Fetch branch trace with explicit timing and failure boundaries | 有效·最终裁决入库 | **Candidates:** 2+3+4+15+16+19+20. **Scope:** `announcements` Steps 2, 3, 6 and their final/reduced states.<br>Show `check → GET manifest → conditional GET list?revision=… → filter/select`; separate server `revision` from app `version`. Put the same-revision/same-app skip and same-revision/app-version-change reread side by side in the final and reduced states. Explain that only `current`, not the entire list, is retained. Add a 0/3/11-minute timeline measured from the last check’s start. Explain `schemaVersion` with a schema-2 stop example. For `ErrChanged`, show T1 manifest `r7`, T2 server change, T3 response `r8`, rejection of that entire response, unchanged old state, and a fresh manifest check next time. Group manifest/list network, HTTP, parse, schema, and revision-mismatch failures as “abandon this Fetch; no new card; document unchanged; log only”; keep store-write failure separate.<br>**Acceptance:** every branch remains visible without waiting for another animation lap, and no unsupported server-side revision guarantee is stated. 来源：`state/coord-1219-2330-review/adjudication-work/voxt-1219-1520-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| Voxt-281 | P1 · History Retry: preserve one failed record through recognition and cleanup | 有效·最终裁决入库 | **Candidate:** 8. **Scope:** `history-retry-retention` Step 6 and the Step 5→6 seam.<br>Start with one record containing `id/status/rawText/result/audio`; recognition writes `rawText`, the current settings phase writes `cleanup:on` and `LLM:available`, and cleanup writes `result`. Keep the same record identity through the struck raw text and polished result. Present cleanup-off, no-LLM, and snippet early return as labelled counterexamples rather than silently changing the main example.<br>**Acceptance:** the reader can name the producer of old text, new text, and each setting, and can distinguish recognition from cleanup. 来源：`state/coord-1219-2330-review/adjudication-work/voxt-1219-1520-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| Voxt-282 | P1 · Update Checks: evaluate the six-slot beta ordering instead of stating it | 有效·最终裁决入库 | **Candidate:** 11. **Scope:** `update-checks` Step 3.<br>Retain the stable example, then substitute real values into the six slots for `2.0.4-beta.2 < 2.0.4-beta.10`, beta versus same-number release, simple beta versus merge beta, and two merge betas differing by date and sequence. Highlight the first differing slot and explain the release/beta marker. Keep beta eligibility separate from ordering.<br>**Acceptance:** every comparison can be recomputed from `parseVersion`; no merge with Voxt-228’s Step 2 scan. 来源：`state/coord-1219-2330-review/adjudication-work/voxt-1219-1520-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| Voxt-283 | P1 · App Notices: retain the three interactions in final and reduced states | 有效·最终裁决入库 | **Candidate:** 12. **Scope:** `app-notices` Step 4.<br>Keep the normal animation, but end with a compact recap from the same initial three notices: open leaves the count unchanged; deleting A makes B newest and leaves two; Clear all from the same initial state yields zero, closes the popover, and removes the dot.<br>**Acceptance:** final and reduced states preserve the open/single-delete/clear-all causes, not only `0 notifications`. 来源：`state/coord-1219-2330-review/adjudication-work/voxt-1219-1520-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| Voxt-284 | P1 · Meeting capture: complete the retention matrix after the final pass | 有效·最终裁决入库 | **Candidate:** 13. **Scope:** `meeting-capture-modes` Step 6.<br>Show Full Meeting, Subtitles, and Recording across normal versus failed/interrupted outcomes and KeepAudio off/on. Full Meeting and Subtitles follow the same normal-completion rule; Recording’s mode-specific retention is explicit; failed/interrupted off uses `AudioUntil=now+7d` followed by the hourly sweep, while on retains. Keep deletion after the final pass.<br>**Acceptance:** all twelve cells are accounted for without using prose outside the step to fill missing cases. 来源：`state/coord-1219-2330-review/adjudication-work/voxt-1219-1520-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| Voxt-285 | P1 · Language model connection: make the first streamed delta the same value everywhere | 有效·最终裁决入库 | **Candidate:** 29. **Scope:** `language-model-connection` Step 10 and its English/Chinese deep.<br>Either change the deep payload to `content:"Hello"` and show that full JSON on stage, or label `Hel` as a separate derived example rather than the pictured event. Do not alter Step 7’s multi-field relax example.<br>**Acceptance:** stage, English deep, and Chinese deep use one event identity and one first-delta value. 来源：`state/coord-1219-2330-review/adjudication-work/voxt-1219-1520-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| Voxt-286 | P1 · Dictation collection: make every skip reason auditable | 有效·最终裁决入库 | **Candidate:** 30. **Scope:** `dictation-collection` Step 3.<br>Give all seven skip reasons their own row with input, actual `skip_reason`, and count, including the currently combined `no_text`, `audio_temporary`, and `audio_missing`. Add the included example so the total is reconcilable (the constructed example may show `IN 1 + OUT 7 = 8 examined`). Retain the boundary that the real summary prints only nonzero reasons.<br>**Acceptance:** the seven-way count can be recomputed without reading the deep source appendix. 来源：`state/coord-1219-2330-review/adjudication-work/voxt-1219-1520-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| Voxt-287 | P1 · Meeting live/final: preserve the timing predicate in the final recap | 有效·最终裁决入库 | **Candidate:** 31. **Scope:** `meeting-live-and-final` Step 4 only.<br>Keep `8.5−8=0.5 s=500 ms≤850 ms` beside Example A’s one-request/one-wait result in the final phase. Label Example B as a separate 60-second WAV rather than letting its identity replace Example A.<br>**Acceptance:** the final state retains input, predicate, and result together; Voxt-138/139 scopes are unchanged. 来源：`state/coord-1219-2330-review/adjudication-work/voxt-1219-1520-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |
| Voxt-288 | P1 · Notes: restore the Chinese History-versus-note boundary | 有效·最终裁决入库 | **Candidate:** 32. **Scope:** `notes` Step 3 Chinese caption.<br>State that a clean note writes no History row; when Final fails but live text survives, the text can still be saved as a note; with History enabled, a History row and recording may also remain; Retry updates that History row, not the saved note.<br>**Acceptance:** Chinese carries the same consumer boundary as English and the stage, with no broader chapter rewrite. 来源：`state/coord-1219-2330-review/adjudication-work/voxt-1219-1520-final.md` 及对应 candidate evidence；只收固定教程与公开源码可复核的读者理解缺口，不继承报告严重度、读者分数、机械门或视觉／动画结论。 | 2026-12-20 |

固定 `68fc323c` 新增 Voxt-112／113 后，当前逐行复算为 **55 项有效、58 项已关闭**，开放 **P0 7／P1 46／P2 2**。固定 `7d38bd49` 关闭 Voxt-110、新增 Voxt-111 后，历史口径为 **53 项有效、58 项已关闭**，开放 **P0 7／P1 45／P2 1**。固定 `f3c17641` 新增 Voxt-105～110 后的历史口径为 **53 项有效、57 项已关闭**，开放 **P0 7／P1 45／P2 1**。固定 `b02219ab` 新增 Voxt-100～104 后的历史口径为 **47 项有效、57 项已关闭**，开放 **P0 7／P1 39／P2 1**。固定 `f0d93f4e` 新增 Voxt-96～99 后的历史口径为 **42 项有效、57 项已关闭**，开放 **P0 7／P1 34／P2 1**。此前固定 `2427d01a` 关闭 Voxt-95 后的历史口径为 **38 项有效、57 项已关闭**，开放 **P0 7／P1 30／P2 1**。

`voxt-1206-1321` 入库 Voxt-84～93，并计入固定 `8e03f265` 关闭 Voxt-78 后的历史口径为 **45 项有效、48 项已关闭**；开放 **P0 7／P1 37／P2 1**。固定 `b8857d3e` 新增 Voxt-94、关闭 Voxt-86，随后固定关闭 Voxt-89／93／83／94／90／91；固定 `524e24e0` 关闭 Voxt-92、新增 Voxt-95 后为 **39 项有效、56 项已关闭**，开放 **P0 7／P1 30／P2 2**；固定 `2427d01a` 关闭 Voxt-95 后，当前逐行复算为 **38 项有效、57 项已关闭**，开放 **P0 7／P1 30／P2 1**。此前 `voxt-1206-0737` 入库 Voxt-74～83 后的历史口径为 **36 项有效、47 项已关闭**；开放 **P0 7／P1 28／P2 1**。逐行复核同时把固定 `cef83e5c` 后原记的 **27 项有效、46 项已关闭** 校正为 **26 项有效、47 项已关闭**；当时开放实为 **P0 7／P1 18／P2 1**。`voxt-1205-2217` 入库 Voxt-63～72 后的历史口径为 **26 项有效、46 项已关闭**；开放 **P0 6／P1 19／P2 1**。固定 `b86a45e1` 新增 Voxt-61／62 后的历史口径为 **16 项有效、46 项已关闭**；开放 **P0 2／P1 13／P2 1**。固定 `f7238725` 关闭 Voxt-56 后的历史口径为 **10 项有效、46 项已关闭**；开放 **P0 2／P1 8／P2 0**。固定 `5b30adba` 新增 Voxt-56 后的历史口径为 **11 项有效、45 项已关闭**，开放 **P0 2／P1 9／P2 0**。固定 `b8b6dcc4` 关闭 Voxt-51／52 后，按表逐行复算为 **11 项有效、42 项已关闭**，开放 **P0 2 / P1 9 / P2 0**；Voxt-53 继续开放。固定 `809df4d9` 关闭 Voxt-43～50、新增 Voxt-53 后的历史口径为 **13 项有效、40 项已关闭**，开放 **P0 2 / P1 9 / P2 2**。固定 `86649f6870dc` 关闭 Voxt-41／42、新增 Voxt-52 后的历史口径为 **20 项有效、32 项已关闭**，开放 **P0 4 / P1 13 / P2 3**；固定 `d6fcdbe59840` 入库 Voxt-43～51 后的历史口径为 **21 项有效、30 项已关闭**。新鲜目标证据归档于 `state/coord-1203-0857-b8b6/.coord/`、`state/coord-1201-1430-809/.coord/`、`state/coord-1201-1204-d6f/.coord/` 与 `state/coord-1201-1252-866/.coord/`；普通 mobile 或 drawer 全绿不抵消 SVG 出界。

### Omni 11／13／14／15 的当前分数口径

- **Omni 11：固定 `83f2901` 完整 EVAL GO。** R1–R5 **80/80**、机制 R6 **16/16**、R1–R6 **96/96**、原十个非视觉项 **160/160**、原 #4/#5 **32/32**、原十二项 **192/192**。Omni-46／48／66／67 均关闭，Step 1 的原 #1／#10 恢复满分；后续教程修改不继承本 verdict。
- **Omni 13：固定 `bd4aa5d` 的完整 EVAL GO 保留；当前 `83f2901` 的 Omni-49 定点修复 GO，完整 EVAL 仍因 Omni-51／59 NO-GO。** R1–R5 **100/100**、机制 R6 **20/20**、R1–R6 **120/120**、原十个非视觉项 **200/200**、原 #4/#5 **40/40**、原十二项 **240/240**。Step 5 新旧 token 例同尺并列，当前默认移走 talker 仍超 **0.891456 GB**。后续提交不继承本 verdict。
- **Omni 14：固定 `07cb716` 的 Omni-37 定点修复 GO，完整 EVAL 仍 NO-GO。** R1–R5 **80/80**、机制 R6 **16/16**、原十个非视觉项 **160/160**、原 #4/#5 **32/32**、原十二项 **192/192**。普通舞台双语 Step 7 最低 **10.891／12.207 CSS px**，Omni-37 关闭；新 P0 Omni-47 的跨步控制错误和既有 ML-21／22 不能被原十二项满分抵消。此前固定 `968eb98` 的桌面字号返工 GO 与 report-only 记录保留，其他后续树不继承本 verdict。
- **Omni 15：最新九步树本轮协调 EVAL GO。** R1–R5 **90/90**、原十个非视觉项 **180/180**、静态 R6 **18/18**、原 #4/#5 **36/36**、原十二项 **216/216**、机制 R6 **18/18**，九步均 2/2。Step 8 路由地图、Step 9 RESET 释放、九步桌面字号和 15→16／17 收尾均已关闭；主人最终视觉与产品验收另计。

### 七行复审：Omni 13 `e01eda4…bd4aa5d`

- [x] [k1] `ce93c39 147a500 e01eda4`、`ecda234 dd07826 c173996`、`b2a0c5b`、`73c861e`、`5523631`、`02ef5d7`、`bd4aa5d` 已按固定 `bd4aa5dda2cacb0bf35d330b9f5bb5a9b28c12f4` 完成主线程冷读、目标源码与逐相审查、硬门、双语 deep、upstream 对照和实图复审。后续 Omni 11、k2 与 d 提交不继承本 verdict。

结论：**Step 9 信息密度与 Step 10 中文冷读均关闭，完整 EVAL GO。** R1–R5 **100/100**，机制 R6 **20/20**，R1–R6 **120/120**，原十个非视觉项 **200/200**，原 #4/#5 **40/40**，原十二项 **240/240**，当前未决内容洞 **0**。

| 步 | R1–R5 /10 | 机制 R6 /2 | R1–R6 /12 | 原十个非视觉项 /20 | 原十二项 /24 | 复审结论 |
|---|---:|---:|---:|---:|---:|---|
| 1–8 | 80 | 16 | 96 | 160 | 192 | 无本轮教程 diff，保留固定 `f593036` 已审分数 |
| 9 | 10 | 2 | 12 | 20 | 24 | “先能跑，再测速”主线收窄，R2 信息密度扣分关闭 |
| 10 | 10 | 2 | 12 | 20 | 24 | `c`、`TP1`、中位数和权重精度就地解释，R3 中文冷读扣分关闭 |
| **合计** | **100/100** | **20/20** | **120/120** | **200/200** | **240/240** | 原 #4/#5 **40/40**；完整 EVAL GO |

- Step 9 的小学生复述：「先用一个小请求确认能跑完，再让 A、B 收同样请求并只改一个选择；客户端记首音和总耗时，听者另记卡顿。」`config resolve`、并发档、`2×5=10` 和 p99 移到图外过程；readiness、受控 A/B 和两类记录按相位出现。
- Step 10 的小学生复述：「两张卡、8 路请求和容量不变，只把 BF16 换成 FP8 权重，各跑 5 次，比较首音、总耗时、卡顿、失败、显存和质量后再选。」舞台直接解释 `c = 8`、`TP1 = 一个 thinker 进程`、中位数和 BF16／FP8 权重；p90 回指第 3 步，checkpoint 只留在图外边界。
- 固定快照通过 60 页 `build`、十步 `readability`、`deep-check 13`、`zh-check`、英中三宽度 `mobile`、英中 Step 9／10 字号门和目标范围 `git diff --check`。默认 transcript 连续两次逐字一致，**3419 词**，SHA-256 `0c97c88f5c600af5b0bc9aedd1ad23e97c30731da2980e83e60b616eb02438c6`。
- 协调审计 **19 个普通状态**：英文桌面 Step 9 六相、Step 10 七相，以及双语桌面和手机末相。身份失败、SVG 出界、页面横溢均为 **0**，最低 **10.329503676470589 CSS px**。主线程已读全部 **19 张普通状态 PNG** 与 **4 张双语 deep PNG**，未见新增裁切或重叠。
- upstream Ch.19 的 ready→wait→turn、**85.7 GB 对 80 GB** 和 Ch.19／20 的 **800 ms** streaming deadline 均仍覆盖。此次只收窄学习单元与术语，没有回退机制、事实或范围。
- 两个教程提交是 `e01eda4`、`147a500`；其余九个 k1 提交只改报告或评分记录，已分别核查。未跑真实模型、SGLang 服务、GPU benchmark、音频质量、故障注入、reduced-motion 动态切换或主人最终视觉与产品验收。

证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-omni13-bd4.hPuRCe/repo/.bot/out/coord/`； verdict 与冷读记录 `review.md`，相位审计 `stage-audit.json`，代表图 `shots/en-desktop/s10-p6.png` 和 `shots/zh-phone/s10-p6.png`。

### 四提交复审：Omni 13 `610caa7…f593036`

- [x] [k1] `610caa7 634500a 15acaa9 f593036` 已按固定 `f593036993a5e96bf1f20ca3f426a8426432d18b` 完成主线程冷读、目标源码、相位和双语 deep 审查、硬门、upstream 对照与实图复审；证据写入后只删除该队列行。后续 `e01eda4 147a500 ce93c39` 只留下轮，不继承本 verdict。

结论：**Step 10 决策范围修复有效，整章仍 NO-GO。** R1–R5 **98/100**，机制 R6 **20/20**，R1–R6 **118/120**，原十个非视觉项 **199/200**，原 #4/#5 **40/40**，原十二项 **239/240**。Steps 1–8 没有教程 diff，保留上一轮已审分数。

| 步 | R1–R5 /10 | 机制 R6 /2 | R1–R6 /12 | 原十个非视觉项 /20 | 原十二项 /24 | 当前扣分与边界 |
|---|---:|---:|---:|---:|---:|---|
| 1–8 | 80 | 16 | 96 | 160 | 192 | 无教程 diff，已审基线保持 |
| 9 | 9 | 2 | 11 | 20 | 24 | readiness、A/B、并发档和两类时钟仍同入一步，R2 信息密度扣一分 |
| 10 | 9 | 2 | 11 | 19 | 23 | 只比固定摆卡下的 BF16／FP8，决策范围关闭；`TP1`、`checkpoint` 仍无就地大白话，R3 中文冷读扣一分 |
| **合计** | **98/100** | **20/20** | **118/120** | **199/200** | **239/240** | 原 #4/#5 **40/40**；两步易读分未满 |

- Step 9 的小学生复述：「先用一个小请求确认能跑完，再让 A、B 处理同样请求并只改一个选择；客户端看时间，听者看卡顿。」caption 长度、数字直觉和逐相机制通过，但一个学习单元仍同时承载健康检查与受控测量两条新主线，不给 R2 满分。
- Step 10 的小学生复述：「保持两张卡和 8 路请求不变，只改权重精度，比较首音和其他记录后再选。」删掉第 1–12 章总表后决策范围已收窄；中文图和 caption 仍直接写 `TP1`、`FP8 checkpoint`，读者要猜术语，`147a500` 的后续解释不纳入本快照。
- 固定快照通过 60 页 `build`、十步 `readability`、`deep-check 13`、`zh-check`、英中三宽度 `mobile`、中文 Step 9／10 字号门和目标范围 `git diff --check`。默认 transcript 连续两次与 pinned 逐字一致，**3435 词**，SHA-256 `957fef30051570079e409c2b6f0b57f6539b5122e1a277a69a6ca2e058ccb50e`。
- 已读取 Step 9／10 双语桌面、英文 360 px 手机、中文 390 px 手机及英文初／中／末相实图；红框跟随当前变化对象，未见新增裁切或重叠。源码事实复核确认 readiness 输入与 8 token 上限、`2×5=10` 运行、两类时钟、固定七进程摆卡、`32−8=24` 余量、原生 FP8 checkpoint 和 custom-p90 边界均与 pinned 实现及 deep 一致，未发现新增事实或 deep/slide 矛盾。
- upstream Ch.19／20 的 ready→wait→turn、**85.7 GB 对 80 GB** 和 streaming deadline 均仍覆盖；本快照差距是上述两个冷读扣分，不是字数或漏章。冷读子代理因 API key 失败，未计为证据，主线程完成冷读。未跑真实模型、服务、GPU benchmark、音频质量、故障注入或 reduced-motion 动态切换。

证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-omni13-f593.eS8ROg/repo/.bot/out/coord/`；事实核对 `omni/fact-review.md`，代表图 `omni/shots/phases-en-desktop/s9-p5.png` 与 `s10-p6.png`。

### 三队列复审：Omni 13／ML 02 `c7d3d86`

- [x] [k1/k2] 三行队列中的 `ec6c88a 61e82fc e5aba00 c1f7636 f328860 192be1c b3c48ab b39b544`、`77e4b72 a4d2fa4 5b278f7 1334bf5` 和 `c7d3d86` 已统一按固定 `c7d3d862a57c1f9202f75a82e396e518579a4cdd` 完成主线程冷读、目标源码与逐相审查、硬门、双语 deep 和实图复审。后续 `610caa7` 只留下轮，不继承本 verdict。

**Omni 13：三项 finding 关闭，完整 EVAL 仍 NO-GO。** R1–R5 **97/100**，机制 R6 **20/20**，R1–R6 **117/120**，原十个非视觉项 **198/200**，原 #4/#5 **40/40**，原十二项 **238/240**。

| 步 | R1–R5 /10 | 机制 R6 /2 | R1–R6 /12 | 原十二项 /24 | 当前扣分与边界 |
|---|---:|---:|---:|---:|---|
| 1–4 | 40 | 8 | 48 | 96 | 已审基线保持 |
| 5 | 10 | 2 | 12 | 24 | 手机算式与 deep 来源关系均关闭 |
| 6 | 10 | 2 | 12 | 24 | 精度和估计范围保持 |
| 7 | 10 | 2 | 12 | 24 | 默认 code2wav 拓扑修正 |
| 8 | 10 | 2 | 12 | 24 | 独立池容量与默认逐流路由分清 |
| 9 | 9 | 2 | 11 | 24 | readiness／A/B／两类时钟仍同入一步，信息密度扣分保留 |
| 10 | 8 | 2 | 10 | 22 | 决策范围和中文冷读两项扣分保留 |
| **合计** | **97/100** | **20/20** | **117/120** | **238/240** | 原 #4/#5 **40/40**；Step 9／10 易读分未满 |

- [x] [k1] **Omni-42 关闭。** Step 5 英文手机三宽度无出界，`85.7−8.0=77.7 GB` 与同尺度双柱仍完整。
- [x] [k1] **Omni-43 关闭。** 默认 code2wav 不再同时出现在两张 GPU；两个 talker 的池容量与默认单 codec 逐流配对已分开。
- [x] [k1] **Omni-44 关闭。** 权重、KV 和份额换算各有正确来源，不再把六行都归为 Step 4。
- [x] [k1] 固定 `c7d3d86` 的 Step 9／10 冷读扣分已在后续固定快照逐步复审：`f593036` 关闭 Step 10 决策范围，`bd4aa5d` 关闭 Step 9 信息密度和 Step 10 中文冷读。协调 verdict 来自固定教程、主线程冷读和实图，不来自记录提交或 source-derived 满分。

**ML 02：本轮协调 EVAL GO。** R1–R5 **60/60**，机制 R6 **12/12**，R1–R6 **72/72**，原十个非视觉项 **120/120**，原 #4/#5 **24/24**，原十二项 **144/144**，未决内容洞 **0**。六步逐步均为 **10/10、2/2、12/12、24/24**。ML-39 关闭：Step 1／6 英中三宽度的标题交叠均为 **0**，其余已满分内容与机制未回退。主人最终视觉与真实产品验收另计。

两套固定快照均通过 60 页 `build`、目标 `readability`、`deep-check`、`zh-check`、英中三宽度 `mobile`、中文逐步字号门和 parent `git diff --check`。默认 transcript 连续两次都与 pinned 逐字一致：Omni **3484 词**，SHA-256 `09c6cd90035f1fae25600f4261e80adfa6ffdb9e600a0bb944c1e48969ad77c8`；ML **1074 词**，SHA-256 `22a954d5c607211627a613d5e326f99ff08c017f436983543a5f5397a1bef91d`。Omni 审计 **184 张 PNG、164 个普通状态和 20 个 deep**，最低 **10.329503676470589 CSS px**；ML 审计 **130 张 PNG、118 个普通状态和 12 个 deep**，最低 **10.326249999999998 CSS px**。两者小字、出界、重叠和 deep 失败均为 **0**；已读取目标桌面／手机相位、deep 和终相实图。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-c7d.R099B3/repo/.bot/out/coord/`。

upstream Ch.19／20 的 ready→wait→turn、**85.7 GB 对 80 GB** 和 streaming deadline 均已覆盖，Omni 剩余差距是上述冷读而非字数。ML 的 capture 语义继续与 Ch.11 对齐，固定地址／batch-shape 细节仍在已声明范围外，不新增阻塞项。冷读子代理因 API key 失败，未计为证据；主线程完成冷读。未跑真实模型、SGLang／CUDA、GPU benchmark、allocator trace、音频质量、故障注入或 reduced-motion 动态切换。

### 六提交复审：Omni 13 `e9ea8c6…f328860`

- [x] [k1] `e9ea8c6 297698f b39b544 b3c48ab 192be1c f328860` 已按固定 `f328860` 完成主线程冷读、源码与逐相审查、目标硬门、双语 deep 对齐、upstream 对照和实图复审。后续 `c1f7636 e5aba00 61e82fc ec6c88a` 只留下轮，不继承本 verdict。

结论：**十步拆分和 Step 2 手机修复有效，完整 EVAL 仍 NO-GO。** R1–R5 **97/100**，机制 R6 **20/20**，R1–R6 **117/120**，原十个非视觉项 **195/200**，原 #4/#5 **40/40**，原十二项 **235/240**。

| 步 | R1–R5 /10 | 机制 R6 /2 | R1–R6 /12 | 原十二项 /24 | 当前扣分与边界 |
|---|---:|---:|---:|---:|---|
| 1 | 10 | 2 | 12 | 24 | 输出限制移到 Step 2，本步只比较两种启动形态 |
| 2 | 10 | 2 | 12 | 24 | 英文手机短标题三宽度均无出界，Omni-41 关闭 |
| 3 | 10 | 2 | 12 | 24 | 拓扑、p90 均值和单请求相对总耗时保持同相 |
| 4 | 10 | 2 | 12 | 24 | 78→73 份额拆分独立成步，三个术语均在图上解释 |
| 5 | 10 | 2 | 12 | 23 | 手机算式出界另作硬门；deep 错称权重和 KV 也来自 Step 4 份额 |
| 6 | 10 | 2 | 12 | 24 | 只比较三种精度及估计，混合精度规则留在图外边界 |
| 7 | 10 | 2 | 12 | 23 | 副本与 cap 已拆清，但默认 code2wav 拓扑画错 |
| 8 | 10 | 2 | 12 | 23 | 两个独立 64 位池已上演；容量输入与默认流路由仍易混读 |
| 9 | 9 | 2 | 11 | 24 | readiness、A/B、两类时钟和 p99 同步，信息密度仍扣一分 |
| 10 | 8 | 2 | 10 | 22 | 舞台决策范围和中文冷读仍有两项扣分 |
| **合计** | **97/100** | **20/20** | **117/120** | **235/240** | 原 #4/#5 **40/40**，不抵消手机硬门与事实问题 |

- [x] [k1] **Omni-41 关闭。** Step 2 在 360／390／430 px 的英文手机 SVG 出界均为 **0**。
- [ ] [k1] **Omni-42 新增。** Step 5 phase 2 的英文算式在三宽度分别出界 **21／23／26 px**；代表图 `omni/.bot/out/coord/shots/final-en-phone-390/s5.png`。
- [ ] [k1] **Omni-43 新增。** Step 7 默认语音把 code2wav 同时画到 GPU 0／1；Step 8 的 `same input for this codec` 没有把容量计算与默认单 codec 流路由分清。
- [ ] [k1] **Omni-44 新增。** Step 5 deep 把六行都称为 Step 4 份额的 GB 换算，但权重 **61.0 GB** 和 KV **3.1 GB** 各有字节算式。后续 `e5aba00`／`61e82fc` 分别修复拓扑／路由和来源关系，均不纳入固定 verdict。

固定快照通过 60 页 `build`、十步 `readability`、`deep-check 13`、`zh-check`、英中三宽度 `mobile`、中文逐步字号门和目标范围 `git diff --check`。默认 transcript 连续两次与 pinned 逐字一致，**3476 词**，SHA-256 `23285b43cfd38d4c989bb7fda65028d2778ed5534ddd9e44203a4c83d5d3107d`。协调审计 **184 张 PNG、164 个普通状态和 20 个 deep 视图**，最低 **10.329503676470589 CSS px**；小字、重叠和 deep 失败均为 **0**，唯一溢出组为上述三处英文 Step 5 算式。已读取 **30 张接触表**及代表问题单图。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-f328.5mOXFS/omni/.bot/out/coord/`。

upstream Ch.19／20 分别 **2203／1935 词**；ready→wait→turn、**85.7 GB 对 80 GB** 和 streaming deadline 均已在固定树上演。最大 upstream 对齐问题已从厚度收窄为 Ch.19 算式来源关系 **Omni-44**。冷读子代理因 API key 失败，未计为证据；主线程已完成 transcript、deep 与实图冷读。未跑真实模型、GPU benchmark、音频质量或 reduced-motion 动态切换。

### 两提交复审：ML 02 `a406a2e…5386224`

- [x] [k2] `a406a2e 5386224` 已按固定 `5386224` 完成主线程冷读、源码与逐相审查、目标硬门、双语 deep 对齐、upstream 对照和实图复审；后续 `1334bf5 5b278f7 a4d2fa4 77e4b72` 只留下轮，不继承本 verdict。

结论：**capture 事实与章间接缝关闭，内容分达到满分；手机标题交叠使完整 EVAL 仍 NO-GO。** R1–R5 **60/60**，机制 R6 **12/12**，R1–R6 **72/72**，原十个非视觉项 **120/120**，原 #4/#5 **24/24**，原十二项 **144/144**，未决内容洞 **0**。

| 步 | R1–R5 /10 | 机制 R6 /2 | R1–R6 /12 | 原十二项 /24 | 当前边界 |
|---|---:|---:|---:|---:|---|
| 1 | 10 | 2 | 12 | 24 | `mem_fraction_static`、KV 和 spare space 均在图上解释；手机交叠另作硬门 |
| 2 | 10 | 2 | 12 | 24 | model→KV pool→graph buffers 顺序形成，`G=?` 边界清楚 |
| 3 | 10 | 2 | 12 | 24 | capture 只记录、不执行，固定输入输出缓冲留给 replay |
| 4 | 10 | 2 | 12 | 24 | 同一 `G` 贯穿 replay，输出由 replay 写入 |
| 5 | 10 | 2 | 12 | 24 | runtime activation `A` 只在计算需要时出现 |
| 6 | 10 | 2 | 12 | 24 | scoped account 与 Ch. 03 Step 1 的等待／重算问题对齐；手机交叠另作硬门 |
| **合计** | **60/60** | **12/12** | **72/72** | **144/144** | 原 #4/#5 **24/24**，手机交叠仍另作硬门 |

- [x] [k2] **ML-30 关闭。** Step 6 直接问 `num_batch` 1024／64 对等待和重算 token 的影响，与 Ch. 03 Step 1 的 **3.95／0.91 s** 和 **1,019–1,029／63–69** 个 token 对齐。
- [x] [k2] **ML-40 关闭。** Step 3 及双语 deep 均改为 capture 只记录、不执行，`G.output` 由 replay 填写，与 upstream Ch.11 的 “nothing executes” 一致。
- [ ] [k2] **ML-39 继续开放。** 审计有 **15** 处 Step 1／6 `循环`／`loops` 标题交叠；代表图 `ml/.bot/out/coord/shots/final-zh-phone-390/s1.png` 和 `final-en-phone-390/s6.png`。后续三个标题修复提交只留下轮。

固定快照通过 60 页 `build`、六步 `readability`、`deep-check 02`、`zh-check`、英中三宽度 `mobile`、中文逐步字号门和目标范围 `git diff --check`。默认 transcript 连续两次与 pinned 逐字一致，**1074 词**，SHA-256 `22a954d5c607211627a613d5e326f99ff08c017f436983543a5f5397a1bef91d`。协调审计 **130 张 PNG、118 个普通状态和 12 个 deep 视图**，最低 **10.326249999999998 CSS px**；小字、出界和 deep 失败均为 **0**，重叠 **15**。已读取 **22 张接触表**及代表问题单图。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-f328.5mOXFS/ml/.bot/out/coord/`。

upstream Ch.11 **2438 词**，最大范围差距仍是固定地址与 batch shape 的更多 CUDA Graph 细节；本章已明确只讲启动尺寸、graph 缓冲与 activation 生命期，不为凑字数新增阻塞项。capture 语义已对齐。未跑真实 SGLang／CUDA、allocator trace、GPU benchmark、故障注入或 reduced-motion 动态切换。

### 单提交复审：Omni 13 `03cb6cb`

- [x] [k1] `03cb6cb` 已按固定快照完成主线程冷读、源码与逐相审查、目标硬门、双语 deep 对齐、upstream 对照和实图复审；后续 `e9ea8c6 297698f b39b544 b3c48ab 192be1c f328860` 只留下轮，不继承本 verdict。

结论：**Step 7 的配置衔接与 streaming deadline 已补齐，完整 EVAL 仍 NO-GO。** R1–R5 **70/80**，机制 R6 **16/16**，R1–R6 **86/96**，原十个非视觉项 **157/160**，原 #4/#5 **32/32**，原十二项 **189/192**。

| 步 | R1–R5 /10 | 机制 R6 /2 | R1–R6 /12 | 原十二项 /24 | 当前扣分与边界 |
|---|---:|---:|---:|---:|---|
| 1 | 9 | 2 | 11 | 24 | 两种部署形态和输出限制仍同入一步 |
| 2 | 10 | 2 | 12 | 24 | 英文手机末相标题仍出界，硬门不通过 |
| 3 | 10 | 2 | 12 | 24 | 拓扑、测量标签和数值已同相 |
| 4 | 8 | 2 | 10 | 23 | 术语和概念仍过载 |
| 5 | 9 | 2 | 11 | 24 | 三种精度与混合边界仍同入一步 |
| 6 | 7 | 2 | 9 | 24 | cap、副本和池仍过载 |
| 7 | 9 | 2 | 11 | 24 | `c`、8 token 直觉、config resolve 与 deadline 已接通；本步信息密度仍留一分扣分 |
| 8 | 8 | 2 | 10 | 22 | 舞台决策范围和中文冷读仍有两项扣分 |
| **合计** | **70/80** | **16/16** | **86/96** | **189/192** | 原 #4/#5 **32/32**，不抵消手机硬门与冷读失败 |

- [x] [k1] Step 7 已上演 config resolve 链，就地定义 `c = concurrency`，给出 8 token 的可感受边界，并用 `10×80=800 ms` 把 pending→ready 接到 streaming deadline。upstream Ch.20 原有的 deadline 覆盖差距已关闭。
- [ ] [k1] **Omni-41 继续开放。** Step 2 phase 4 标题在 360／390／430 px 仍出界 **70／77／85 px**；390 px 实图右侧被裁成 `ITS OU`。
- [ ] [k1] Step 1／4／5／6 概念过载和 Step 8 决策范围／中文冷读继续返工；Step 7 的定点修复不自动关闭其他步。

固定快照通过 60 页 `build`、八步 `readability`、`deep-check 13`、`zh-check`、英中三宽度 `mobile`、中文逐步字号门和目标范围 `git diff --check`。默认 transcript 连续两次与 pinned 逐字一致，**3233 词**，SHA-256 `31807070d2a71c7a791122840059a48376635d006b2cbefb514808e03066d95b`。协调审计 **154 张 PNG、138 个普通状态和 16 个 deep 视图**，最低 **10.329503676470589 CSS px**；小字、重叠和 deep 失败均为 0，唯一溢出组为上述三处英文标题。已读取本章 **26 张接触表**及英文手机 Step 2 单图。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-306.8eCJHw/.bot/out/coord/`。

upstream Ch.19／20 分别 **2203／1935 词**；本章厚度已足够，剩余问题是手机呈现和冷读，不靠继续加字关闭。冷读子代理因 API key 失败，未计为证据；主线程已完成 transcript、deep 与实图冷读。未跑真实模型、GPU benchmark、音频质量或 reduced-motion 动态切换。

### 四提交复审：ML 02 `796394d…3060023`

- [x] [k2] `796394d 3d241a4 d3773a2 3060023` 已按固定 `3060023` 完成主线程冷读、源码与逐相审查、目标硬门、双语 deep 对齐、upstream 对照和实图复审；后续 `a406a2e 5386224` 只留下轮，不继承本 verdict。

结论：**replay、activation 与 scoped account 已补齐，但 capture 事实、章间接缝和手机交叠使完整 EVAL 仍 NO-GO。** R1–R5 **58/60**，机制 R6 **12/12**，R1–R6 **70/72**，原十个非视觉项 **118/120**，原 #4/#5 **24/24**，原十二项 **142/144**，未决内容洞 **2**。

| 步 | R1–R5 /10 | 机制 R6 /2 | R1–R6 /12 | 原十二项 /24 | 当前扣分与边界 |
|---|---:|---:|---:|---:|---|
| 1 | 9 | 2 | 11 | 24 | fraction、KV 与动态余量同入一步；英文手机另有 5 px 几何交叠硬门 |
| 2 | 10 | 2 | 12 | 24 | model→KV pool→graph buffers 顺序形成 |
| 3 | 9 | 2 | 11 | 23 | capture 有真实相位，但“GPU steps run once”与 pinned 事实相反 |
| 4 | 10 | 2 | 12 | 24 | 同一 `G` 贯穿 replay，输出由 replay 写入 |
| 5 | 10 | 2 | 12 | 24 | runtime activation `A` 只在计算需要时出现 |
| 6 | 10 | 2 | 12 | 23 | scoped account 边界清楚；章末问题未由 Ch. 03 Step 1 直接回答，手机另有 3 px 交叠 |
| **合计** | **58/60** | **12/12** | **70/72** | **142/144** | 原 #4/#5 **24/24**，手机交叠仍另作硬门 |

- [x] [k2] **ML-03 关闭。** 六步已贯穿 model→KV pool→graph buffers→capture→replay→runtime activation→scoped account，逐步 R6 均 **2/2**；capture 的事实错误另列 ML-40，不与静态机制 finding 混项。
- [x] [k2] **ML-28 关闭。** 章名与正文收窄为启动和运行时显存账，`G/A/D` 保持 `?`，最终只声明 `G+A+D≤R=11.7 GB`，并列出 KV 字节推导、paging、多模态预留和 allocator 全量分配等排除项。
- [ ] [k2] **ML-40 新增。** Step 3 及 deep 称 capture 时 GPU steps “run once”，upstream Ch.11 Step 6 明确为 “nothing executes”；应改为只记录 GPU 工作、由 replay 执行，并同步双语。
- [ ] [k2] **ML-30 继续开放。** 章末问 hybrid model 能否在 shared-prefix 末端恢复，实际 Ch. 03 Step 1 展示的是 `num_batch` 1024／64 的 **3.95／0.91 s**、**1,019–1,029／63–69** 个重算 token 和冷启动 **16.9→28.4 s**，没有直接回答该问题。
- [ ] [k2] **ML-39 继续开放并扩到 Step 6。** Step 1 的 `loops`／标题纵向交叠 **5 px**，Step 6 的 `loops`／`Scoped memory account` 纵向交叠 **3 px**；两步在 360／390／430 px 的横向交叠均为 **28／31／34 px**。

固定快照通过 60 页 `build`、六步 `readability`、`deep-check 02`、`zh-check`、英中三宽度 `mobile`、中文逐步字号门和目标范围 `git diff --check`。默认 transcript 连续两次与 pinned 逐字一致，**1031 词**，SHA-256 `66e8696b22d39568fb9860ecf91ddbacc058fed441642cee9ab2ba3dffe8fe96`。协调审计 **130 张 PNG、118 个普通状态和 12 个 deep 视图**，最低 **10.326249999999998 CSS px**；小字、出界和 deep 失败均为 0，重叠 **6**。已读取本章 **22 张接触表**及英文手机代表图。证据同上；代表新交叠图 `shots-ml/final-en-phone-390/s6.png`。

upstream Ch.11 **2438 词**，用 14 步展示 record→replay→固定地址／batch 边界；本章无需复制整章，但必须与 pinned capture 语义一致。未跑真实 SGLang／CUDA、allocator trace、GPU benchmark、故障注入或 reduced-motion 动态切换。

### 两提交复审：ML 01 `5f5aa56…7887a2d`

- [x] [k2] 教程提交 `5f5aa56` 与记录提交 `7887a2d` 已按固定 `7887a2d110392277bec20687cbe8cc679a63f2ee` 快照完成独立冷读、源码和相位审查、目标硬门、双语 deep 对齐、桌面／手机字号和实图复审；证据写入后删除对应队列行，后续活跃工作树不继承本 verdict。

结论：**本轮协调 EVAL GO。** R1–R5 **70/70**，机制 R6 **14/14**，R1–R6 **84/84**，原十个非视觉项 **140/140**，原 #4/#5 **28/28**，原十二项 **168/168**，未决内容洞 **0**。七步逐步均为 R1–R5 **10/10**、机制 **2/2**、R1–R6 **12/12**、原十二项 **24/24**。这是协调人读取固定源码、transcript 和接触表后的分数，不是把作者自评满分抄入台账。

- [x] [k2] **ML-02 关闭。** 七步 `[3,5,5,6,6,5,12]` 个相位都改变本步机制对象，不是只动焦点或循环条：首个 SSE delta 与 TTFT 算式出现；四个 token 时刻及 25／20／30 ms 间隔推进；TPOT 用首 token 后的三段求平均；E2E 蓝线延伸到最后 delta 后形成 `325 − 0 = 250 + 75 = 325 ms`；P50 两批从未排序到排序再到第 50 位，P99 揭示第 99 位与最慢差值；吞吐在各自整批时钟上推进完成数，并分别得到 `100÷20=5`、`100÷25=4 requests/s`。
- [x] [k2] **ML-15 关闭。** A／B 都是明确标注的 100 个构造请求；P50／P99 共用 `0–2000 ms`，吞吐共用 `0–25 s`。A 为 `51×200+48×300+1×2000`，B 为 `50×250+49×400+1×2000`，最近秩分别为 P50 `200/250 ms`、P99 `300/400 ms`。图上同时写明测试起点、请求重叠和均匀填格仅为平均速率简化。
- [x] [k2] **ML-24 关闭。** 英中全章 360／390／430 px mobile 通过；协调审计的普通状态、手机末相和 14 个 deep 视图均无 SVG 出界、文字重叠、页面横溢或小字。旧 Step 4 标题／循环条相碰与 Step 5–6 长标题问题未再出现。
- [x] [k2] 冷读和 deep 对齐通过。舞台与双语深入讲解一致限定 `stream: true`、构造 SSE、每 delta 一个 token、客户端首个 delta 的 TTFT 起点、最后 delta 仅作为本例完成边界；缩写、nearest-rank、A/B 同刻度和整批吞吐均在舞台直接解释。请求集、预热、token/s、SLA／Goodput、控制变量 profiling 和“不是本机 benchmark”均明确划到边界或后续章，没有把构造动画冒充实测。

固定快照通过 60 页 `build`、七步 `readability`、`deep-check 01`、`zh-check`、英中全章 360／390／430 px `mobile`、中文 Step 1–7 字号门和 `git diff --check`。默认 transcript 两次生成都与 pinned 逐字一致，**1317 词**，SHA-256 均为 `bf32ad2fa2867ffbac2f151cc154570be4dda61e977fc69a8d257730c2d10ff5`。协调审计覆盖 **154 张 PNG、140 个普通测量状态和 14 个已打开 deep 视图**，最低可见字体 **10.390625 CSS px**；小字、SVG 出界、重叠、页面横溢和 deep 失败均为 0。24 张接触表已全部读取：14 张逐步相位、8 张双语桌面／手机终相和 2 张 deep；七步均确认有真实相位对象变化，未见新增裁切或重叠。证据目录：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-ml01-788.m5VFMc/.bot/out/coord/`。

upstream Ch.01／05／06 与 zero-to-sglang 有吞吐、TTFT 和测量背景，但没有与本章相同的单请求 TTFT→ITL／TPOT→E2E→nearest-rank→同尺度 A/B 完整处理；本章不以增加生产 profiling 范围为通过条件。未跑真实 SGLang、模型、GPU benchmark、故障注入或 reduced-motion 动态切换，主人最终产品验收另计。

### 三提交增量复审：Omni 13 `a2260bd…18f9bc1`

- [x] [k1] `a2260bd da70ab2 18f9bc1` 已按固定 `18f9bc1eae5bd07db74e8697fe3c68e2316c8046` 完成主线程冷读、源码与逐相审查、目标硬门、双语 deep 对齐和实图复审；后续 `03cb6cb` 只留下轮，不继承本 verdict。

结论：**动画 finding 关闭，完整 EVAL 仍 NO-GO。** R1–R5 **68/80**，机制 R6 **16/16**，R1–R6 **84/96**，原十个非视觉项 **156/160**，原 #4/#5 **32/32**，原十二项 **188/192**。

| 步 | R1–R5 /10 | 机制 R6 /2 | R1–R6 /12 | 原十二项 /24 | 当前扣分与边界 |
|---|---:|---:|---:|---:|---|
| 1 | 9 | 2 | 11 | 24 | 两种部署形态和输出限制仍同入一步 |
| 2 | 10 | 2 | 12 | 24 | 英文手机末相标题仍出界，硬门不通过 |
| 3 | 10 | 2 | 12 | 24 | 拓扑、测量标签和数值已同相；相对总耗时已明确无公开绝对值对 |
| 4 | 8 | 2 | 10 | 23 | keyed each 与 85.7→80 GB 溢出链已补；术语和概念仍过载 |
| 5 | 9 | 2 | 11 | 24 | 三种精度与混合边界仍同入一步 |
| 6 | 7 | 2 | 9 | 24 | 每进程 `32×2=64` 的副本来源和独立池已讲清；cap、副本和池仍过载 |
| 7 | 7 | 2 | 9 | 23 | `c` 与 8 token 的数字感觉仍不足 |
| 8 | 8 | 2 | 10 | 22 | 舞台决策范围和中文冷读仍有两项扣分 |
| **合计** | **68/80** | **16/16** | **84/96** | **188/192** | 原 #4/#5 **32/32**，不抵消手机硬门与冷读失败 |

- [x] [k1] **Omni-01 关闭。** Step 3 不再把 `TALKER ALONE` 与共享拓扑的 2.68 s 同屏；Step 4 按 stage keyed，新增显存算式也随本步相位形成；八步均有本步机制状态。
- [ ] [k1] **Omni-41 继续开放。** Step 2 phase 4 标题在 360／390／430 px 仍出界 **70／77／85 px**；390 px 实图右侧被裁成 `ITS OU`。
- [ ] [k1] Step 1／4／5／6 概念过载、Step 7 数字感觉和 Step 8 决策范围／中文冷读没有因本轮动画修复自动关闭。Step 6 只核销副本配对洞，不把整步易读分抬满。

固定快照通过 60 页 `build`、八步 `readability`、`deep-check 13`、`zh-check`、英中三宽度 `mobile`、中文逐步字号门和 `git diff --check`。默认 transcript 连续两次与 pinned 逐字一致，**3118 词**，SHA-256 `294a601d05c79034fcddea58ededc0e7e452daff5213f24d9cd3e8d71197d9ce`。协调审计 **150 张 PNG、134 个普通状态和 16 个 deep 视图**，最低 **10.329503676470589 CSS px**；小字、重叠和 deep 失败均为 0，唯一溢出组为上述三处英文标题。已读取 **16 张逐相接触表**和英文手机 Step 2 单图。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-omni13-18f.e0KJc4/.bot/out/coord/`。

对照 upstream Ch.19／20，固定树已补 ready→wait→turn 和 **85.7 GB 对 80 GB** 的溢出链；streaming deadline 仍未进入本快照，后续 `03cb6cb` 单独验。字数已多于原版同类章，不能靠继续加字关闭冷读或手机问题。冷读子代理因 API key 失败，未计为证据；主线程已完成 transcript、deep 与实图冷读。未跑真实模型、GPU benchmark、音频质量或 reduced-motion 动态切换。

### 三提交复审：ML 02 `debcde3…e84c8b9`

- [x] [k2] `debcde3 a912e23 e84c8b9` 已按固定 `e84c8b944d1d6bad07b12cc771fe6d3199e16c48` 完成主线程冷读、源码与逐相审查、目标硬门、双语 deep 对齐和实图复审；后续 `796394d 3d241a4 d3773a2 3060023` 只留下轮，不继承本 verdict。

结论：**现有三步的局部机制有进展，完整 EVAL NO-GO。** R1–R5 **28/30**，机制 R6 **6/6**，R1–R6 **34/36**，原十个非视觉项 **58/60**，原 #4/#5 **12/12**，原十二项 **70/72**，未决内容洞 **2**。

| 步 | R1–R5 /10 | 机制 R6 /2 | R1–R6 /12 | 原十二项 /24 | 当前扣分与边界 |
|---|---:|---:|---:|---:|---|
| 1 | 9 | 2 | 11 | 24 | fraction、KV 与动态余量同入一步；英文手机末相另有 5 px 几何交叠硬门 |
| 2 | 10 | 2 | 12 | 24 | model→KV pool→graph buffers 已由同一组对象按顺序形成，`G=?` 边界清楚 |
| 3 | 9 | 2 | 11 | 22 | capture 与固定输入／输出缓冲已上演；Next 承诺不存在的下一步，章 prose 还虚称已覆盖 activation |
| **合计** | **28/30** | **6/6** | **34/36** | **70/72** | R6 只评现有三步，不给未发布的 replay／activation 预支分 |

- [x] [k2] Step 1 显存计算、Step 2 启动顺序和 Step 3 capture 的 `PHASE_COUNTS=[6,5,5]` 均改变本步对象；固定输入／输出 buffer 在 capture 后保持同一身份和位置，有 pinned SGLang 源码依据。
- [ ] [k2] **ML-03 仍开放、ML-39 新增。** 本章没有 capture→replay→runtime 的连续生命期；英文 Step 1 末相在 360／390／430 px 均有 `loops` 与 `Measure free memory twice` 交叠，纵向均 **5 px**、横向 **28／31／34 px**。
- [ ] [k2] **ML-28／30 仍开放。** 三步 transcript 仅 **597 词**，没有 replay 或 runtime activation，却在章 prose 声称覆盖 activation lifetimes；Step 3 deep Next 承诺 replay，实际 next 导航直接到 Ch. 03 hybrid state。后续提交名称不代替固定快照验收。

固定快照通过 60 页 `build`、三步 `readability`、`deep-check 02`、`zh-check`、英中三宽度 `mobile`、中文逐步字号门和 `git diff --check`。默认 transcript 连续两次与 pinned 逐字一致，SHA-256 `46cd52d98328a80adc1daee5667c2851b17f32b3dfcf52e50bcc284b09cdc087`。协调审计 **62 张 PNG、56 个普通状态和 6 个 deep 视图**，最低 **10.76015625 CSS px**；小字、出界和 deep 失败均为 0，重叠 **3**。已读取 **6 张逐相接触表**及英文手机代表图；现有 mobile 脚本全过不能覆盖自定义审计的交叠。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-ml02-e84.Ycr2Vr/.bot/out/coord/`。

upstream Ch.11 用 14 步展示 record→replay→固定地址／batch 边界；本章无需复制整章，但固定树至少要先兑现自己承诺的 replay 和 activation，并收窄不实的范围与 Next。未跑真实 SGLang、模型、GPU benchmark、故障注入或 reduced-motion 动态切换。

### 五提交增量复审：Omni 13 `76d7342…df4b77d`

- [x] [k1] 四个教程提交 `76d7342 47a3223 b07bf63 ebe36c0` 和记录提交 `df4b77d` 已按固定 `df4b77dbd4eb02cf932e1be0d6e09ecc26aa771a` 完成独立冷读、源码动画、目标硬门、桌面／手机字号和实图复审；前六个提交已在 `7f0c0f6` 审过，本轮不重复计为新成果。证据写入后只删除覆盖这些提交的队列行，后续活跃工作树不继承本 verdict。

结论：**Step 7／8 机制、五轴 `5/5`、Step 5 算式与 Step 7／8 实验边界已改善，但完整 EVAL 仍 NO-GO。** R1–R5 **68/80**，机制 R6 **14/16**，R1–R6 **82/96**，原十个非视觉项 **153/160**，原 #4/#5 **32/32**，原十二项 **185/192**。作者卡的八步 **10/10、24/24、机制 2/2** 不覆盖协调 verdict。

| 步 | R1–R5 /10 | 机制 R6 /2 | R1–R6 /12 | 原十二项 /24 | 当前扣分与边界 |
|---|---:|---:|---:|---:|---|
| 1 | 9 | 2 | 11 | 24 | 两种部署形态和输出限制仍同入一步 |
| 2 | 10 | 2 | 12 | 24 | 英文手机末相标题仍出界，硬门不通过 |
| 3 | 10 | 1 | 11 | 23 | 中间相把 talker 独占拓扑与未更新的 2.68 s 同屏；单请求总耗时仍只有相对增幅 |
| 4 | 8 | 1 | 9 | 22 | 术语和概念仍过载；预算 `<each>` 仍未 keyed，中间相复用对象 |
| 5 | 9 | 2 | 11 | 24 | 舞台已补 `40÷60`、`30÷60` 和 bit≠GB；三种精度与混合边界仍同入一步 |
| 6 | 7 | 2 | 9 | 23 | 13.7% 已明确为每个副本 GPU 的申报显存；cap、副本和独立池仍过载，`32×2` 配对冷读洞未关 |
| 7 | 7 | 2 | 9 | 23 | readiness→十次测量→两类记录已上演，`c=8`／custom-p90 已移出本步；`c` 与 8 token 的数字感觉仍不足 |
| 8 | 8 | 2 | 10 | 22 | 决策行逐步形成，`c=8` 五次运行、median 和 custom-p90 边界已补；舞台决策范围和中文冷读仍有两项扣分 |
| **合计** | **68/80** | **14/16** | **82/96** | **185/192** | 原 #4/#5 为 **32/32**，不抵消动画、冷读和手机硬门失败 |

- [x] [k1] **Omni-30 关闭。** Step 2 开场给五轴地图，Step 7／8 也都有 `5 of 5 · EVIDENCE`；后续阶段标记完整。
- [x] [k1] **Omni-36 关闭。** Step 7 只讲 `c=1,16`、十次运行和 p99；`c=8` 五次运行及 custom-p90 算法移到 Step 8 的图外决策边界。
- [x] [k1] **Omni-39 关闭。** Step 5 舞台显示实际使用的 `40÷60≈67%`、`30÷60=50%`，并解释其他数据和未量化部分也占显存；group size 与 75%／25% 留在图外边界。
- [ ] [k1] **Omni-41 继续开放。** 英文 Step 2 phase 4 的 `1 of 5 · ROUTE · THE REQUEST CHOOSES ITS OUTPUT ROUTE` 在 360／390／430 px 仍分别出界 **70／77／85 px**。`b07bf63` 没有关闭这项。
- [ ] [k1] Step 3 在 phase 1 已显示 `TALKER ALONE`，右侧却仍把 alone 写成 **2.68 s**；Step 4 的 `<each (phase === 0 ? declaredBudgetSegments : budgetSegments)>` 仍无 key。两步各保持 R6 **1/2**，不要因 Step 7／8 已补相位而把全章写成 16/16。
- [ ] [k1] R1–R5 的既有扣分没有随本轮文本消失：Step 1／4／5／6 的概念过载，Step 7 的 `c` 和 8 token 数字感觉，以及 Step 8 的决策范围与中文冷读仍须返工。本轮只给已核实的 Step 5／7／8 原项加分，不把新增一个边界说明误算成全部冷读关闭。

固定快照通过 60 页 `build`、八步 `readability`、`deep-check 13`、`zh-check`、英中全章 360／390／430 px `mobile`、中文 Step 1–8 字号门和 `git diff --check`。默认 transcript 两次生成都与 pinned 逐字一致，**2909 词**，SHA-256 均为 `5b303252102974cad2b7b0d757ca1e606e5f1bb952f64a5597588ef30c94d64f`。协调审计覆盖 **146 张 PNG、130 个普通测量状态和 16 个已打开 deep 视图**，最低可见字体 **10.760289634146341 CSS px**；小字、重叠和 deep 失败均为 0，唯一溢出组就是上述三处英文 Step 2 标题。26 张接触表已逐张读取，覆盖全部英文相位、双语桌面／手机终相、deep 和 Step 7／8 相位。证据目录：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-omni13-df4.xhwL4f/.bot/out/coord/`。

upstream Ch.19／20 仍独有 ready→wait→turn 因果时间线、**85.7 GB 对 80 GB** 的显存溢出链和 streaming deadline。当前 **2909 词**已多于原版同类章，最大差距仍是可见机制和因果覆盖，不能靠继续加字关闭。未跑真实模型、GPU benchmark、音频质量或 reduced-motion 动态切换，主人最终产品验收另计。

### 六提交增量复审：Omni 13 `e0cb46c…7f0c0f6`

- [x] [k1] 六个队列提交已按固定 `7f0c0f6e0047112bc2a0717dbbf82d507834ba0c` 完成独立冷读、源码动画审查、目标硬门和协调实图复审；只核销这六项，不把销项记为通过。评审时活跃 k1 工作树的未提交修改和后续 `76d7342 47a3223 b07bf63 ebe36c0` 均不计入本快照。

| 步 | R1–R5 /10 | 机制 R6 /2 | R1–R6 /12 | 原十二项 /24 | 主要扣分 |
|---|---:|---:|---:|---:|---|
| 1 | 9 | 2 | 11 | 24 | 一步同时引入两种部署形态和输出限制 |
| 2 | 10 | 2 | 12 | 24 | 英文手机标题出界，不能签完成 |
| 3 | 10 | 1 | 11 | 23 | 中间相位错配拓扑和首音值；总耗时只有相对增幅 |
| 4 | 8 | 1 | 9 | 22 | 新词和概念过多；未 keyed each 复用错对象 |
| 5 | 9 | 2 | 11 | 23 | 三种精度和混合精度边界同入一步，中文省掉估计范围 |
| 6 | 7 | 2 | 9 | 23 | cap、副本和 codec 池过载；图上 `32 × 2` 配对关系不清 |
| 7 | 7 | 0 | 7 | 22 | 画面不随 phase 改变；`c`、8 token 数字感觉和衔接不足 |
| 8 | 8 | 0 | 8 | 20 | 画面不随 phase 改变；决策实验范围和中文冷读仍有洞 |
| **合计** | **68/80** | **10/16** | **78/96** | **181/192** | 原 #4/#5 为 **32/32**，不抵消动画与硬门失败 |

**动画 verdict：Step 1／2／5／6 各 2 分，Step 3／4 各 1 分，Step 7／8 各 0 分。** Step 3 中间相把 `TALKER ALONE`／GPU 2 与共享拓扑的 **2.68 s** 同屏；应让拓扑、测量标签和数值属于同一状态，单请求总耗时另补同比例绝对值或明确只作文字边界。Step 4 的拆分 `<each>` 无 key，相位切换复用错对象；按 stage 标识 keyed 渲染后逐相复读。Step 7／8 在 `7f0c0f6` 只有循环进度变化，没有 readiness→测量记录或决策行形成的机制动画。

**冷读返工不能只剩 R6。** Step 4 就地解释 `percentage points`、`explicit AR fraction` 和 worker 内副本限制，并拆出独立概念；Step 6 讲清为什么每个 code2wav 进程按两个 talker 副本得到 64 个独立状态位，不把容量当吞吐；Step 7 在台上写出 `c = concurrency`，给 8 token 可感受的边界并接回配置解析；Step 8 解释 median／custom p90 和 `client ← queued audio (API process)`，统一“只测 BF16／FP8”与前文摆卡、INT4 选择的关系。Step 1／5 也需减少同步新概念，中文分别保留输出限制和“文档估计”范围。作者评分卡的八步 **12/12、24/24、0 洞**全部只留历史，不得继续当协调结果。

固定副本通过 `build`、8 步 `readability`、`deep-check 13`、`zh-check`、默认 transcript 重生成与 pinned 逐字比对及 `git diff --check`。中文全章 mobile 和中文 Step 1–8 字号门通过；英文 Step 2 末相在 360／390／430 px 各有一处 SVG 标题出界 **70／77／85 px**，其余末相中英语手机门通过。1440×900 的 33 个英文逐相与 16 个双语末相共 **49 个桌面状态**最低 **10.80625 CSS px**，无 `<10 px` 项。16 个 deep 视图均为 `aria-expanded=true`，无横向溢出或 KaTeX 错误；所有截图均核对 hydration、counter 和 phase。

协调人读取 33 个逐相视图、32 个双语桌面／手机末相和 16 个 deep 视图对应的接触表与关键单图，共 **81 个目标视图**；另延时重拍 48 个末相／deep 视图完成 DOM 审计。证据目录：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-omni13-7f0.g8zjE3/.bot/out/coord/`；代表问题图 `shots/phases-en/s3-p1.png`，接触表 `contact/phases-s3.png`。

upstream 同类 `SharingGpus.svelte` 仍有本章未覆盖的 ready→wait→turn 因果时间线、**85.7 GB 对 80 GB** 的显存溢出链和 streaming deadline。当前 transcript **2851 词**，原版同类章约 **2203 词**；字数足够，差距在可见机制和因果覆盖，不能靠增字关闭。未跑真实模型、GPU benchmark、音频质量或 reduced-motion 动态切换，主人最终产品验收另计。

### 增量复审：Omni 15 `540c9e0` / `cc1377b` / `b9e7b5c`

- [x] [k1] 三个队列提交已按固定 `b9e7b5c1822c0fa0ff76025e1a90c160004ed56a` 快照完成冷读、机制、机械门和真实截图复审；本证据写入后只删除对应队列行，不把作者报告中的待审分数当作 verdict。

结论：**Step 1 的候选计数和 Step 6 的轮换并列都通过，既有机制 R6 16/16 保持；完整 EVAL 仍 NO-GO。** 内容与已读静态视图保持 **80/80、160/160、192/192**，八步机制均 **2/2**。`b9e7b5c` 的报告仍写协调机制 **14/16**，下一轮只同步记录，不重做已通过的 Step 1／6。

- Step 1 四相依次为 `2 to check`、排除 A 后 `1 to check`、接受 B 后 `1 compatible`、dispatch 到 B。兼容数量不再早于 B 的接受状态出现，手机箭头仍绕到 B。
- Step 6 的四个构造请求依次选 B、C、B、C；active 从 `[2,0,0]` 变为 `[2,2,2]`，每次先扫描最小集合，再更新被选 worker 和 recency。新增独立例用 `[2,1,1]` 与 `[A,C,B]` 选 C，和第三行同负载但不同顺序的 B 形成可核对对照，没有冒充第五个连续请求。
- 协调人按无编程背景冷读八步截图、transcript 和双语深入讲解，未发现新增内容洞或跨层矛盾。Step 8 仍未把 RESET 后 C active **2→1** 画出来；ServiceClass／固定 owner／session capacity 和 15→16／17 断链也继续开放。upstream 没有 router-worker 同章；其 `StreamingAudio.svelte` 的 held phases 只作动画标准参照。本章 transcript 为 **2050 词**，厚度不是当前最大差距。

固定快照通过 60 页 `build`、八步 `readability`、`deep-check 15`、`zh-check`、英中全章 360／390／430 px `mobile`、中文 Step 1／6 字号门和 `cfae02a..b9e7b5c` 的 `git diff --check`。默认 `transcript` 重生成八步并与 pinned 逐字一致，SHA-256 为 `77cbb2b6eb75c7d4a9873b4c98707f77a03bef84e200892d870444f8eece6959`。Step 1 的 0–3 相和 Step 6 的 0–10 相均核对 hydration、counter、相位、机制文本和 DOM；协调人实际读取这 **15 张**相位 PNG、八张桌面终相图和两张中文 390 px 手机图，共 **25 张**，未见新增重叠、裁切或出界。代表图 `.bot/out/coord/zh-phone/s6-final.png`。

**桌面字号硬门未过。** 1440×900 终相可见 SVG 文字实测：Step 1 最低 **10.39 CSS px**；Step 2–8 最低依次为 **9.65、9.01、9.01、9.48、7.95、9.65、8.31 px**。全章最低是 Step 6 的 `loops` **7.945772 px**，该步脚注为 **8.343061 px**。这些结果归入既有 **Omni-02**，合并开放计数仍为 **P0 28 / P1 29 / P2 19**。证据目录：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-omni15-b9e.9zMWK6/.bot/out/coord/`，字号数据 `omni15-desktop.json`。未跑真实 router、模型、GPU、故障注入或 reduced-motion 动态切换。

### 八步修复复审：Omni 15 `26ef8df` / `6eb85dc`

- [x] [k1] 两个提交已按固定 `6eb85dcf03f20a7cd5456c6093f317e9c37af4d8` 快照完成直接冷读、机制、机械门和真实截图复审；本 verdict 只覆盖八步树，不延伸到后续 `cc75c74`／`ce5224f`。

结论：**RESET lease 释放与本章桌面字号两项关闭；内容与机制维持 80/80、160/160、192/192、机制 16/16，完整 EVAL 仍因当时尚未覆盖 Omni-29 和 Omni-04 而 NO-GO。** Step 8 逐相显示 C 选择后 active 2、RESET 后 active 1，不再重试到 B；九步树中的对应内容改为 Step 9 后再次独立复验。

固定快照通过 60 页 build、八步 readability、deep-check、zh-check、英中三宽度 mobile、中文 Step 8 字号门和 diff check；默认 transcript 与 pinned 逐字一致，SHA-256 为 `f39906fddc73abce828347b7972ac198479d92babc37cfa1a499f09ca7bdb390`。1440×900 可见文字均 ≥10 CSS px，逐步最低范围为 **10.330–13.508 px**。协调人读取八张终相图和 Step 8 phases 0–5，身份均为 `N / 08`，未见新增重叠、裁切或出界。证据目录：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-omni15-6eb.HW0QK5/.bot/out/coord/`。

### 九步修复与记录复审：Omni 15 `cc75c74` / `ce5224f` / `27327c0`

- [x] [k1] `cc75c7441187fd38efffb7c57556ce64ac3e8b5c`、`ce5224f386d5bddccd23eb087dc8e3448b1b1ffa` 已按固定九步树重新完成全部目标门、直接冷读和实图复审；没有沿用八步 verdict 的分母或截图。`27327c08d3518d2fcee90e6557f9616ed0e10d03` 另作记录复核。

结论：**最新九步树通过本轮协调 EVAL。** R1–R5 **90/90**，原十个非视觉项 **180/180**，静态 R6 **18/18**，R1–R5＋静态 R6 **108/108**，原 #4/#5 **36/36**，原十二项 **216/216**，机制 R6 **18/18**，九步均 **2/2**，未决内容洞 **0**。这表示 `complete-under-EVAL` 的协调判断，不代替主人最终视觉与真实产品验收。

- [x] [k1] **Omni-29 关闭。** 新 Step 8 把四种普通 HTTP、两种 WebSocket session、uploaded-voice owner 和 pinned follow-up 分成三种路由形状。构造例中 A 虽 active 0 但 session 1/1 已满而跳过，B 从 active 3→4、session 1/2→2/2，RequestLease 持有新增槽位；固定目标不冒充经过普通选择策略。
- [x] [k1] **Omni-19 关闭。** 新 Step 9 保留失败响应与 `no retry on healthy B`，并在 RESET 相显示 C 的 lease 释放、active `2→1`；后续健康资格由探测阈值决定。
- [x] [k1] **Omni-04 关闭。** `docs/plan-omni.md`、Omni roster 和章尾同步收束到第 15 章，删除未实现的 16／17 链接与下一章问题。采用缩 plan 路径，不虚称已写两章。
- [x] [k1] **Omni-02 的第 15 章部分关闭。** 九步桌面终相可见 SVG 文字均 ≥10 CSS px；全章最低为 Step 6 的 **10.3295 px**，Step 8／9 最低分别为 **11.7068／10.80625 px**。其他章仍开放。

协调人读取九张终相图、Step 8 phases 0–4、Step 9 phases 0–5 和中文手机 Step 8／9 图，均核对 `N / 09` 身份。英中 Step 8／9 深入抽屉均实际打开，`aria-expanded=true`，计数器、舞台事实和 deep-slide 文字一致；四张抽屉图也已读取，未见新增重叠或出界。固定快照通过 60 页 build、九步 readability、deep-check、zh-check、英中全章 mobile、中文 Step 8／9 字号门和 `git diff --check`；默认 transcript 与 pinned 逐字一致，SHA-256 为 `c49f9c774764cf67121d369b4c801c6fd59d55de5432e4ad07b599c588c6c24f`。证据目录：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-omni15-ce5.Y0ILT0/.bot/out/coord/`。pinned router 的 profile、admission、dispatch、ServiceClass、session capacity 与 fixed-owner 源码均已对照；未跑真实 router、模型、GPU、故障注入或 reduced-motion 动态切换。

`27327c0` 的记录边界复核通过：评分卡明确保留原八步基线，没有把新增 Step 8 或修订后的 Step 9 自行计入协调总分，也没有提前写 `complete-under-EVAL`；Omni 11／13／14 的旧整章满分同步撤回。该提交只是作者待审记录，不是教程通过证据；本节才给出九步协调总分。报告附带的旧 k2／d 段落不重复合并或计分。

`EVAL.md` 已在备份后补入两份报告兼容的执行门：两相位机制证据、deep-slide 对齐、桌面字号、手机 overflow、截图与 transcript 身份、streaming、ReduceOp，以及 map／覆盖材料。没有把与第 1 节或第 6 节重复的原则再写一遍。

## lane d：Voxt 08→11→10 未决返工

### 已复审：Voxt 08 `personal-dictionary`

- [x] [d] 队列项 `f098fe7…6a49f30` 的十个内容提交已完成独立冷读、pinned 源码、算术、机械门和协调截图复审；后续评分卡提交 `c213ac7` 也已对照独立分数复核。只删除对应队列行，不把结果记为通过。

结论：**旧八项的舞台和正文机制基本修好，但新增 3 个必修、4 组应修、12 个冷读洞和 1 个深入讲解显示问题，仍不通过。** 独立 R1–R5 **60/70**，逐步为 **10/8/8/8/6/10/10**；协调人补评静态 R6 **14/14**，合计 **74/84**。原十个非视觉项 **129/140**，逐步为 **19/18/19/18/16/20/19**；原 #4/#5 舞台静态视觉项 **28/28**，合计 **157/168**。视觉分项只说明所读舞台自身可读、颜色未见新增矛盾，不能抵销内容错误或深入讲解表格裁切。

旧项复核：

- [x] [d] 第 2、6 步已分开私有行内 `store.Term.Note` 和另一处设置的 dictionary-wide `settings.Dictionary.Notes`；glossary 只复制 `Term`、`Aliases`，行内 note 不发送。舞台、caption、ARIA、MDX、双语深入讲解和出处一致，pinned `store.go:215-230`、`run_transcribe.go:110-120`、`text.go:120-126` 支持。
- [x] [d] 第 5 步消息位置已修：`≤30` 个不同词条的 glossary 行在 system；`>30` 时 system 只有通用规则，选中的 `<glossary>` 在 user 开头。缓存只承诺 provider 可能复用未变 system，不保证省时或省 token；见 `compose.go:366-377,411-416`。
- [x] [d] 第 5 步已写 60 行和 2000 **字节** 双上限、首个超预算行即停、不截半行；候选先选定，再取最长前缀。`N−1` 个换行和构造例 `900 → 1801 → 2702` 算术正确，见 `compose.go:244-250,559-582`。
- [x] [d] 第 6 步已改为 `[system, history, user]`，本次输入只在 user；第 5 步两个 user 示例均为替换后的 `call Priya.`，见 `compose.go:253-258`、`before.go:13-17`、`session/run.go:301-312`。
- [x] [d] 第 3 步可见舞台和正文已改成从末尾截断、保留前面的新词条，符合 `dict.go:89-106`；ARIA 漏掉这层边界，单列为下方应修，不撤回正文修复。
- [x] [d] 第 1 步 voice 已是 `call Priya`，识别为 `call Preeya.`，只有名字不同。
- [x] [d] 第 7 步 recording/history 虚线框和标签已有非零尺寸；协调人英中桌面和手机实图均看到完整收尾面板，下一章链接到 `history-retry-retention`。
- [x] [d] 旧桌面显示问题已修，但新深入讲解表格问题见下方，不据此记整章视觉通过。

新返工：

- [ ] [d] 第 4 步 Latin 边界只剩部分修复。`8e57a83` 已补条件端点检查，`Priya!` 可匹配 `Priya!next` 符合 pinned `alias.go:140-147,190-197`；但舞台仍把所有 Latin alias 泛化为整词匹配，双语深入讲解又称 `Preeya` 两边不能贴「字母或数字」。`wordRune` 排除 Han、Hiragana、Katakana、Hangul，所以 `Preeya中` 仍会替换。舞台收窄为 `Preeya: whole words, any case`，深入讲解限定为「非中日韩的字母或数字」。
- [x] [d] 第 5 步漏画第二个启用词条 `MOSS-Transcribe` 已由 `8e57a83` 修复。小词典面板、双语深入讲解和大词典候选说明均与 `compose.go:544-580`、`run_transcribe.go:114-120` 一致。
- [x] [d] 第 5 步中文「先按大小写去重」已由 `8e57a83` 改为「先忽略大小写去重」，符合 `compose.go:585-596` 的 `strings.ToLower` 去重键。
- [x] [d] 第 3 步 ARIA 的末尾截断边界和第 7 步 ARIA 的总开关边界已由 `8e57a83` 补齐，独立对照 `dict.go:89-106` 及四个开关路径通过。
- [x] [d] 900 字节例已由 `8e57a83` 改标「构造例，不在舞台上」，不再冒称代入舞台数字；`900 → 1801 → 2702` 算术继续通过。
- [x] [d] 第 2–5 步的 12 个旧冷读洞已由 `8e57a83` 逐项关闭；第 5 步缓存和 token 已移入深入讲解，R2 从 0 升为 1，但信息过载尚未完全解决，见修复复审的新必修。
- [x] [d] 第 2 步英文深入讲解已改成三列表格并把出处移到表后。协调人在 `8e57a83` 的 1440 px 实图确认表格和出处完整可读，旧 `Source` 列裁切已消失。
- [ ] [d] `8e57a83` 评分卡已撤回旧的满分和零洞结论，但 `:18` 把 12 个旧冷读洞误写成 58 个，且仍记录上一轮 60/70、129/140。下一轮按最新独立复审更新为 69/70、137/140，并列出当前未决项；修复完成后再重评，不沿用该卡作为通过依据。

独立逐章核对覆盖词条、替换、术语表、消息组装、设置、清理回退和 compose 测试；下游 ASR 截断只有 `dict.Hints` 注释依据，未追各 provider，未跑真实 Voxt、模型或语音服务。上游没有 Voxt 对应章，不虚构对照。

协调人在固定 `6a49f30b4948ac5947d2e73aca32235a2a956a1b` 快照跑了 `build`（60 页）、7 步及全章 `readability`、`transcript` 且与 pinned 文件无生成差异、`deep-check 8`、`zh-check`、英中全章和逐步 360/390/430 px `mobile`，全部通过。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1020/`。协调人已读取英中 7 步桌面和 390 px 手机共 28 张舞台图、英中第 2／5／6／7 步共 8 张深入讲解打开首屏，以及 2 张 `zh-check` 图，合计 **38 张**；舞台未见新增重叠或出界，英文第 2 步深入讲解表格有上述裁切。组件只有响应式 `matchMedia` 监听，没有 phase／定时动画，R6 按静态场景评分。

### 修复复审：Voxt 08 `8e57a83`

- [x] [d] 修复队列项 `8e57a83834b1c196360077251439f92e89229be1` 已完成独立冷读、pinned 源码、算术、机械门和协调截图复审；本证据写入后只删除对应队列行，不把结果记为通过。

结论：**MOSS-Transcribe、中文去重、两条 ARIA、900 字节例出处、12 个旧冷读洞和英文 Source 列裁切已修好，但仍有 3 个必修、2 个应修，不通过。** 独立 R1–R5 **69/70**，逐步为 **10/10/10/10/9/10/10**；协调人补评静态 R6 **14/14**，合计 **83/84**。原十个非视觉项 **137/140**，逐步为 **19/20/20/19/19/20/20**；原 #4/#5 静态视觉项 **28/28**，合计 **165/168**。视觉分项不抵销事实错误和第 5 步信息过载。

- [ ] [d] 必修：第 4 步 Latin 邻接规则仍有上述事实错误。保留正确的标点端点例，收窄舞台的全部 Latin 整词结论，并把 `Preeya` 的邻接字符限定为非中日韩字母或数字。
- [ ] [d] 必修：第 5 步仍同时讲消息位置、候选选择和 60 行／2000 字节截断，R2=1。把双上限截断行移到已有深入讲解，舞台保留消息位置及必需的候选规则。
- [ ] [d] 必修：第 5 步双语深入讲解 `:180` 新增「一个汉字占 3 字节」的绝对说法。UTF-8 扩展汉字可占 4 字节，例如 `𠀀`（U+20000）；改成「常见汉字通常占 3 字节，也有汉字占 4 字节」，英文同步。
- [ ] [d] 应修：评分卡把 12 个旧冷读洞误写成 58 个；`src/voxt/numbers.ts:134-139` 注释仍写 `one term`，实际有 `Priya`、`MOSS-Transcribe` 和 `VOXT_DICT_TERM_COUNT = 2`，改成 `two terms`。

独立复核第 4 步条件端点、MOSS 候选、忽略大小写去重、第 3／7 步 ARIA 和全部 12 个旧冷读洞，均与 pinned `alias.go`、`compose.go`、`dict.go` 及四个开关路径一致。caption 逐句通过；第 1 步仍缺数字代价，第 4、5 步各有一个原 #10 事实扣分，第 5 步只另扣 R2，不重复计算同一问题。上游没有 Voxt 对应章，未虚构对照。

协调人在固定提交快照跑了 60 页 `build`、7 步 `readability`、`transcript` 且与 pinned 文件逐字一致、`deep-check 08`、`zh-check`、英中全章及中文逐步 360/390/430 px `mobile`，全部通过。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1045-voxt08/`。协调人已读取英中 7 步桌面和 390 px 手机共 28 张舞台图，以及英中第 2／3／4／5 步共 8 张深入讲解打开图，合计 **36 张**；未见新增重叠、裁切或出界，英文第 2 步表格已完整显示。代表图 `shots/deep-en/personal-dictionary-en-s2.png`。组件没有 phase／定时动画，R6 按静态场景评分；未跑真实 Voxt、模型或语音服务。

### 修复复审：Voxt 08 `eb2fb07`

独立复审结论：**NO-GO。标点端规则修对了，但旧项没有一组完整关闭。** R1–R5 保持 **69/70**，逐步为 **10/10/10/10/9/10/10**；原十个非视觉项保持 **137/140**，逐步为 **19/20/20/19/19/20/20**。这次只改第 4 步舞台两行、对应 transcript 和评分卡一条记录，不能提高仍含 CJK 邻接错误的事实分。

- [ ] [d] 第 4 步新增的 `punctuation end skips its check`／「标点端不查边界」符合 pinned `alias.go:140-147,190-197`：alias 末端是标点时，该侧不检查相邻字符。双语 MDX 和深入讲解仍写 `Preeya` 两边不能贴「字母或数字」，漏掉 `wordRune` 对 Han、Hiragana、Katakana、Hangul 的排除，所以 `Preeya中` 仍可匹配。舞台也还泛化 `Latin: whole words` 并漏掉原有的 `any case`。把 MDX 和深入讲解改为非中日韩字母或数字，出处补 `140-147`，舞台恢复忽略大小写并明确是 alias 的标点端。
- [ ] [d] 第 4 步双语深入讲解 `:115` 还说中日韩「词之间不写空格」。韩文通常使用空格，这个因果解释过宽；删除该句或只说明匹配规则，不把所有中日韩书写习惯混为一谈。
- [ ] [d] 第 5 步 R2、UTF-8 绝对说法、评分卡 58 洞和旧分、`numbers.ts` 的 `one term` 注释均未随 `eb2fb07` 改变，继续按 `8e57a83` 的未决项返工，不能据评分卡的单行更新勾掉。

- [x] [d] 修复队列项 `eb2fb07` 已完成独立文本、协调机械门和真实截图复审；本证据写入后只删除对应队列行，不把销项记为通过。

pinned 复核确认标点端舞台、caption、ARIA 和 transcript 没有相互矛盾；ARIA 的 alias 侧说明比舞台更清楚，但不能代替舞台自身冷读。协调人在固定 `4578edbd8d5a426e09ba6ce9bce2296ac4e67881` 快照完成 60 页 `build`、7 步 `readability`、`transcript` 且与 pinned 逐字一致、`deep-check 08`、`zh-check`、英中全章及第 4 步逐步 360/390/430 px `mobile`，全部通过。已读取改动第 4 步的英中桌面、390 px 手机和双语深入讲解打开图共 **6 张**，未见新增重叠、裁切或出界；中文深入讲解实图也直接显示上述 CJK／韩文措辞问题。结合 `8e57a83` 已审的未改步，静态 R6 保持 **14/14**、原 #4/#5 保持 **28/28**，原十二项合计 **165/168**，R1–R5＋R6 为 **83/84**。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1118-d.5YcmND/`；未跑真实 Voxt、模型或语音服务。

### 后续记录复核：Voxt 08／11 `b76620f…108026c`

- [x] [d] 两章各自对应的 `b76620f5bdc656bd6f915804bfab822d605ab488`、`108026c4a720b2bfffb5643272df82e47eecd2b9` 队列项已复核；本证据写入后只删除这两行，不重跑没有本教程源码变化的机械门，也不把销项记为整章通过。

固定 `108026c` 树中 `50275a7`／`469dcc6` 误加的两张 `http:/localhost:4322/...` PNG 均已由 `b76620f` 删除，误提交产物项关闭。`108026c` 只把三章评分卡里的 `zh-check` 命令改成实际使用的 `BASE=...` 形式，与脚本参数一致；Voxt 08 仍保持 **69/70、137/140、165/168**，Voxt 11 仍保持 **53/60、118/120、142/144**。两章其余 CJK／ARIA／深入讲解、更新路由和评分卡未决项不变。

### 修复复审：Voxt 08 `50275a7`

- [x] [d] 修复队列项 `50275a7e6c8f665054623ef87837f43de0896374` 已完成独立文本、协调机械门和真实截图复审；本证据写入后只删除对应队列行，不把销项记为通过。

独立结论：**NO-GO。标点歧义、Latin 泛化、韩文解释、UTF-8 和 `numbers.ts` 已修，但 CJK 范围仍过宽，第 5 步只修了 sighted-reader 舞台。** R1–R5 保持 **69/70**，原十个非视觉项升为 **137/140**；静态 R6 **14/14**、原 #4/#5 **28/28**，原十二项合计 **165/168**，R1–R5＋R6 为 **83/84**。

- [ ] [d] 第 4 步 ARIA、MDX 和双语深入讲解仍把邻接例外统称为 CJK／「中日韩」。pinned `alias.go:142-146,190-197` 的 `wordRune` 只排除 Han、Hiragana、Katakana、Hangul；例如 U+30FC 不在这四个 script 表内，仍可能阻挡匹配。把所有泛称改成这四类字符的准确范围，保留下一条已正确的四脚本列举。
- [ ] [d] 第 5 步可见舞台已删截断、缓存和 token 细节，但 ARIA 仍复述这些内容，非视觉冷读的 R2 仍为 1；双语深入讲解 `:144` 也还把这些已删细节称为「舞台底部」内容。收窄 ARIA，改正两处 On the stage／图上是什么；详细公式可留在深入讲解正文。删除组件顶部已不再使用的两个 glossary limit import。
- [ ] [d] 本提交误加 `http:/localhost:4322/learning-sglang/home-zh.png` 和 `personal-dictionary-zh.png`，前者与本章无关，后者只拍第 7 步，均不是本轮第 4／5 步证据，应删除。
- [ ] [d] 评分卡的 **69/70、137/140** 数字碰巧与本轮一致，但仍跳过 `1b19816` 的证据，并把 CJK 范围和全部内容项写成已修。补当前证据及上述 ARIA、深入讲解和误提交文件未决项。

已确认 `Preeya: whole words, any case`、`alias ends in punctuation: that end is not checked` 和中文对应文案关闭了上轮标点歧义；第 5 步可见舞台、UTF-8 三／四字节措辞及 `two terms` 注释也有实质改善。未跑真实 Voxt、模型或语音服务。

协调人在固定 `469dcc6664b261e971267b3a42eada781a806745` 快照完成 60 页 `build`、7 步 `readability`、`transcript` 且与 pinned 逐字一致、`deep-check 08`、`zh-check`、英中全章及中文第 4／5 步 360/390/430 px `mobile`，全部通过。已读取第 4／5 步英中桌面、390 px 手机、caption 下部和双语深入讲解打开图共 **20 张新 PNG**，未见新增重叠、裁切或出界；第 5 步深入讲解实图直接显示上述 stale stage 描述。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1150-d.8MAq7k/`，代表图 `shots/voxt08/deep-en/personal-dictionary-en-s5.png`。

### 修复复审：Voxt 08 `1b19816`

- [x] [d] 修复队列项 `1b1981629adb64d6e8232014e5d62a08111d2561` 已完成独立文本、协调机械门和真实截图复审；本证据写入后只删除对应队列行，不把销项记为通过。

独立结论：**NO-GO。58→12 的洞数已修正，但新的标点措辞有歧义，旧返工也没有关闭。** R1–R5 保持 **69/70**；原十个非视觉项降为 **136/140**，第 4 步原 #10 因新歧义再扣 1。静态 R6 **14/14**、原 #4/#5 **28/28**，原十二项合计 **164/168**，R1–R5＋R6 为 **83/84**。

- [ ] [d] 第 4 步 `punctuated end ignored` 可读成「忽略标点本身」，没有清楚表达 alias 以标点结尾时跳过该侧边界检查。改成 `punctuated alias end skips that side's check` 或等义短句，中文同步为「alias 标点端不查该侧边界」，保留整词和忽略大小写规则。
- [ ] [d] 第 4 步 CJK 邻接规则、舞台对全部 Latin 的泛化、韩文「词之间不写空格」及 MDX／深入讲解出处仍按 `eb2fb07` 的未决项返工。第 5 步 R2、UTF-8 绝对说法和 `numbers.ts` 的 `one term` 注释也未改变。
- [ ] [d] 评分卡只把 58 改成 12，仍记录旧初审 **60/70、129/140** 和已修待复审清单。按本轮 **69/70、136/140**、静态视觉分及当前未决项更新，不把洞数修正当成全卡复核完成。

协调人在固定 `0058b73013b964fdda94b1ed270246deb89af39d` 快照完成 60 页 `build`、7 步 `readability`、`transcript` 且与 pinned 逐字一致、`deep-check 08`、`zh-check`、英中全章及中文第 4 步 360/390/430 px `mobile`，全部通过。已读取第 4 步英中桌面、390 px 手机、caption 下部和双语深入讲解打开图共 **10 张新 PNG**；未见新增重叠、裁切或出界，所读图直接显示上述措辞歧义。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1139-d.FWD2hh/`，代表图 `shots/voxt08/en-desktop/s4.png`。未跑真实 Voxt、模型或语音服务。

### 修复复审：Voxt 08 `d57bf52`

- [x] [d] 修复队列项 `d57bf52cb0e330a41eea2442a8c5f08047493ea5` 已完成独立冷读、pinned 源码、协调机械门和真实截图复审；本证据写入后只删除对应队列行，不把销项记为通过。

独立结论：**NO-GO。第 4 步四脚本范围、两个未用 import、第 5 步 ARIA 信息过载和 stale 舞台描述已修，但候选条件和 user `<glossary>` 出现条件仍有两组跨层事实错误。** R1–R5 升为 **70/70**，逐步均为 **10/10**；静态 R6 保持 **14/14**，静态合计 **84/84**。原十个非视觉项升为 **138/140**，逐步为 **19/20/20/20/19/20/20**；原 #4/#5 静态视觉项保持 **28/28**，原十二项合计 **166/168**。第 5 步原 R2 的截断／缓存过载已消失，事实错误只计原 #10，不重复扣 R2。按 EVAL §6，机制 R6 仍为 **0/14**；上述静态 R6 不代表机制动画或整章完成。

- [ ] [d] 第 5 步候选谓词仍不一致。pinned `compose.go:520-549` 用词条本身及其任一 alias 是否出现在规范化正文里来选择**该词条**；alias 自身不成为候选。可见舞台和 transcript 仍写 `mentioned terms only`，双语深入讲解公式也只算 term；新 ARIA／MDX 的「terms or aliases become candidates」则把候选主体写错。舞台、caption、ARIA、MDX、双语深入讲解、transcript 和评分卡统一为「正文提到某词条或其任一别名时，该词条成为候选」。
- [ ] [d] 第 5 步 user `<glossary>` 仍在多处被无条件描述。pinned `compose.go:367-377,411-416` 只在渲染后的 `g` 非空时把它放到 user 开头；大词典无匹配时 user 只有普通消息，候选存在但没有选中行通过 caps 时也一样。组件通用 caption、transcript、双语深入讲解一句话和评分卡两处摘要都需补这个条件；图里的有匹配示例可以保留可见 glossary。
- [ ] [d] 评分卡仍记录旧 **69/70、137/140、165/168**，并称第 4／5 步剩余内容项已修完。按本轮 **70/70、138/140、166/168** 和上面两组未决项更新；机制 R6 保持 **0/14**，不能用静态 **84/84** 撤掉 EVAL §6 未完成说明。

第 4 步 Han、Hiragana、Katakana、Hangul 的纯脚本邻接例外已与 pinned `alias.go:140-147,190-196` 对齐；混合脚本仍按 alias 端点检查。第 5 步 ARIA 已删除截断和缓存细节，双语深入讲解不再把删去的内容称为舞台底部，两个未用 import 也已移除，这些项不要重做。第 1 步既有 #1 数字代价扣分保留。上游没有 Voxt 对应章，不虚构对照。

协调人在固定 `d57bf52cb0e330a41eea2442a8c5f08047493ea5` 快照完成 60 页 `build`、第 4／5 步 `readability`、`deep-check 08`、`zh-check`、英中全章及中文第 4／5 步 360/390/430 px `mobile`，全部通过。首次 `transcript` 命令误连主 checkout 的 4321 服务，结果作废；改用快照自己的 4377 服务重跑后，生成文件与 pinned 逐字一致。已读取第 4／5 步英中桌面、390 px 手机和双语深入讲解打开图共 **12 张新 PNG**，未见新增重叠、裁切或出界；较长的四脚本规则行完整显示，第 5 步实图也直接显示上述 `mentioned terms only` 错误。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1236-voxt08-d57.mX1YZt/`，代表图 `shots/zh-phone/s4.png`。未跑真实 Voxt、模型或语音服务。

### 修复复审：Voxt 08 `bd954293→baff867`

- [x] [d] 队列项 `bd954293a82dd60ba1322ca71ce17a7974144aeb`、`baff867c6690c7b14b97cead1e3fd2c9cda8e315` 已按 oldest-first 完成独立冷读、pinned Voxt 源码、机械门和新相位实图复审；本证据写入后只删除这两个队列项，不把销项或作者待复审记录记为 GO。

`bd954293` 单点结论：**NO-GO，分数保持 R1–R5 70/70、原十个非视觉项 138/140、静态原 #4/#5 28/28、原十二项 166/168，机制 R6 0/14。** 它修正了 caption、ARIA、MDX、transcript 和双语深入讲解的大部分候选／glossary 描述，但舞台仍只写 `term or alias found in text`，没有说清命中别名后是**该词条**成为候选；评分卡摘要仍无条件把 `<glossary>` 放进 user，与自己的修正行矛盾。评分卡还把第 1 步写成 19/20，却同时保留 #1、#12 两项扣分，算术不一致。固定快照的 60 页 build、7 步 readability、deep-check、pinned-identical transcript、英中三宽度 mobile、中文第 3／5／7 步字号门和 zh-check 全过；协调人已读第 3／5 步英中桌面与手机 **8 张新 PNG**，未见新增重叠或出界。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-voxt08-bd9.EGusrx/`。

`baff867` 最终结论：**两组跨层事实错误和评分卡算术已关闭；完整 EVAL 仍 NO-GO，因为七步只移动聚焦框，没有完整演示本步机制。** R1–R5 **70/70**；第 5 步原 #10 的事实扣分关闭，原十个非视觉项升为 **139/140**，逐步 **19、20、20、20、20、20、20**，只保留第 1 步原 #1 的可核对数字代价缺口。静态原 #4/#5 **28/28**，原十二项合计 **167/168**。机制 R6 为 **7/14**，七步各 **1/2**；作者卡里的 **138/140、166/168** 是修复前基线，下一轮须同步本次独立结果。

- [x] [d] 舞台、caption、ARIA、MDX、双语深入讲解、transcript 和评分卡已统一为「正文点名词条本身或其任一别名时，该词条成为候选」；user `<glossary>` 也明确只在渲染结果非空时出现。双语第 1 步已有 `replace` 公式、符号来源、上限和 `Preeya → Priya` 代入，评分卡各逐步行与合计一致。
- [ ] [d] 所有步都以 timer 驱动红框和循环条，但其他对象、数字与路径不随相位改变，不能把「焦点在动」当成完整机制动画。第 1 步只扫词条／别名／备注，不演示 `replace(Preeya) = Priya`；第 4 步聚焦序列漏掉 matching-rules 框；第 5 步始终显示非空 glossary，没有无匹配、空输出或 cap 阻止所有行的路径。按各步深入讲解补相同对象和数字的变化，再重拍相位图。
- [ ] [d] Voxt 11 评分卡在此提交中仍有旧 **53/60、118/120、142/144** 与逐步合计 **50/60、115/120** 的矛盾；独立基线仍为 `6467ab7` 的 **54/60、119/120、24/24、143/144**，六步机制 R6 **0/12**。按 d 的 08→11→10 顺序同步记录并补动画，不重做已经关闭的第 5 步路由。

上游没有 Voxt 对应章；候选、空 glossary 和 caps 以 pinned `compose.go` 为标尺。固定 `baff867c6690c7b14b97cead1e3fd2c9cda8e315` 快照通过 60 页 build、7 步 readability、deep-check、pinned-identical transcript、英中全章 360/390/430 px mobile、中文七步字号门和 zh-check。协调人读取了英中五种时点的 **10 张接触表**，覆盖 **70 张已生成相位 PNG**；第 1–7 步英文桌面和中文手机的红框移动均已实际查看，未见新增重叠、裁切或出界。首次拼图因环境没有 Pillow 失败，随后只用本机 ffmpeg 从原 PNG 拼图，未安装依赖或改教程。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-voxt08-baf.pmntQv/`，代表图 `.bot/out/coord/shots/contact-en-p2.jpg`。未跑真实 Voxt、模型、语音服务或 reduced-motion 动态切换。

### 动画修复复审：Voxt 08 `91a985f`

- [x] [d] `91a985f7ae6fc3127857ac1277dbc17c5fc949ad` 已完成独立 pinned 源码、Voxt 实现对照、协调机械门和英中真实相位图复审；本证据写入后只删除对应队列项，后续提交不继承本 verdict。

结论：**第 1 步数字代价已补齐，但新增两处舞台事实错误，七步只有第 4、6 步机制动画达标；完整 EVAL NO-GO。** R1–R5 **70/70**，逐步均 10；原十个非视觉项由 **139/140** 降为 **138/140**：第 1 步原 #1 补回 1 分，第 1、5 步各新增原 #10 一分扣分，逐步 **19、20、20、20、19、20、20**。静态 R6 **14/14**，R1–R5＋静态 R6 **84/84**；静态原 #4/#5 **28/28**，原十二项 **166/168**。按 EVAL §6，机制 R6 **9/14**，逐步 **1、1、1、2、1、2、1**。

- [x] [d] 第 1 步 `6 deletes + 5 keys = 11 keystrokes` 可由 `Preeya` 6 字符、`Priya` 5 字符复算，关闭原 #1；措辞宜收窄为一次完整删除重打，不宣称最小编辑成本。第 5 步候选谓词和非空 `<glossary>` 的文字说明未回退。
- [ ] [d] 第 1 步同一个 `recognized text` 框由 `call Preeya.` 变成 `call Priya.`，把替换结果误标为原始识别记录。保留原识别框，另画 `after alias replacement`；同步 ARIA、双语深入讲解和 transcript。末相位高亮移到备注而非变化对象，也一并修正。
- [ ] [d] 第 5 步把内部 `candidate: Priya` 直接画进 user 消息，最终又只写 `matched terms`。pinned `compose.go` 的候选筛选不等于 user 内容；把候选放到独立 compose 区，user 只画实际 glossary 行和普通输入，并补无匹配或首行超预算时没有 glossary 块的分支。
- [ ] [d] 第 2 步相位切换同时恢复上一目的地并改变下一目的地，应改为累积状态，`sent: Preeya → Priya` 改为明确的本地 replace；第 3 步第二个提示和 `2 hints` 出现时高亮已移到 alias 排除框；第 7 步末相位一次补齐两行且高亮领先答案。上述三步与第 1、5 步各 **1/2**。第 4、6 步顺序、对象和高亮一致，各 **2/2**；手机第 4 步还需恢复被动态文字替换掉的 `language-model cleanup` 执行者标签。
- [ ] [d] 评分卡和报告仍写旧 **138/140、166/168、机制 0/14** 或更早基线，需按本轮逐步分同步；DOM 有不同状态只证明内容变化，不能代替一次一个对象、高亮一致和机制正确的 R6。

固定快照通过 60 页 build、7 步 readability、deep-check 8、pinned-identical transcript、英中全章 360/390/430 px mobile、中文第 1／5 步字号门和 zh-check。协调人实际读取 **70 张**相位 PNG 合成的七张英文桌面和七张中文 390 px 手机 contact sheet；两处事实错误、多处高亮／同时变化问题在图中直接可见，未见新增重叠、横向裁切或出界，因此静态视觉项维持。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-voxt08-91a.vy0GdG/`，代表图 `.bot/out/coord/shots/en-phase-sheets/s5.jpg`。上游无 Voxt 对应章；未跑真实 Voxt、模型、语音服务或 reduced-motion 动态切换。

### 动画修复复审：Voxt 08 `983469c`

- [x] [d] `983469c77484f4d5f6d44350ac9f11940e2d582b` 已完成独立 pinned 源码、协调机械门和英中全部相位实图复审；本证据写入后只删除对应队列项，不以作者评分或销项记 GO。

结论：**第 4 步已补 matching-rules 相位，第 5 步已补空 glossary 路径，但两处舞台事实错误和五处机制问题仍在；完整 EVAL NO-GO。** R1–R5 **70/70**，原十个非视觉项 **138/140**，逐步 **19、20、20、20、19、20、20**；静态 R6 **14/14**，静态原 #4/#5 **28/28**，原十二项 **166/168**。机制 R6 维持 **9/14**，逐步 **1、1、1、2、1、2、1**。本轮新增相位没有消除 `91a985f` 的扣分，也没有形成新的整章通过结论。

- [ ] [d] 第 1 步仍把同一个 `recognized text` 从 `call Preeya.` 改为 `call Priya.`，原始识别记录因此被覆盖；第 5 步仍把内部 `candidate: Priya` 画进 user。两处原 #10 各扣 1，第 1 步已补的 11 次按键代价保持关闭，不再重复扣分。
- [ ] [d] 第 5 步在同一个 `call Priya.` 输入下依次显示「文字点名词条、成为候选」「没有匹配或被上限挡住、术语表为空」「有匹配并插入 glossary」。空输出分支本身有必要，但当前没有切换输入或说明容量条件如何改变，三个互斥结果看似由同一输入产生。拆成明确的不同输入／容量例，候选移到 compose 区，user 只保留实际 glossary 与普通消息；本步维持 **1/2**。
- [x] [d] 第 4 步按 recognized→replaced→cleanup→matching rules→model off 顺序展示，中文手机仍有第三张卡缺少 `language-model cleanup` 执行者标签的旧视觉问题，但新增 rules 相位和其余对象顺序一致，机制维持 **2/2**。
- [ ] [d] 第 1、2、3、5、7 步各 **1/2**：第 1 步替换时高亮在 alias，末相又移到未变化的 note；第 2 步目的地结果不累积；第 3 步第二条 hint 出现时高亮已移到 alias 排除框；第 7 步 `solved = phase > i` 让高亮领先答案，末相再一次补出 glossary 与 notes 两个符号。第 6 步维持 **2/2**。
- [ ] [d] 评分卡采用 `baff867` 的 **139/140、167/168、机制 7/14**，没有纳入 `91a985f` 已判定的两处舞台事实扣分和本轮 **9/14**。下一轮按本次逐步分同步，不能把 DOM 状态数量或新增空分支写成机制完成。

固定快照通过 60 页 `build`、7 步 `readability`、`deep-check 8`、pinned-identical `transcript`、英中全章 360/390/430 px `mobile`、`zh-check` 和 `91a985f..983469c` 的 `git diff --check`。协调人实际读取 **27 张英文桌面 + 27 张中文 390 px 手机**相位 PNG 合成的 **14 张** contact sheet；两处事实错误、同输入互斥结果和高亮领先均在图中直接可见，未见新增重叠、横向裁切或出界，因此静态视觉分维持。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-voxt08-983.RQnL6d/`，代表图 `.bot/out/coord/shots/en-phase-sheets/s5.jpg`、`.bot/out/coord/shots/zh-phone-phase-sheets/s7.jpg`。上游无 Voxt 对应章；未跑真实 Voxt、模型、语音服务或 reduced-motion 动态切换。

### 动画与舞台事实修复复审：Voxt 08 `f88585f…90ea3e9`

- [x] [d] 队列项 `90ea3e9 219b4a9 245f3d1 f88585f` 已按最终树 `90ea3e936fdca69ceeede639d520d4a11835a276` 完成独立 pinned 源码、协调机械门和真实相位图复审；本证据写入后只删除该队列行，不把销项记为整章 GO。

结论：**两处舞台事实和五处机制错位已关闭，但桌面第 5、7 步可见 SVG 小字触发硬门，完整 EVAL 仍 NO-GO。** R1–R5 **70/70**；原十个非视觉项升为 **140/140**，逐步均 **20/20**；静态 R6 **14/14**，R1–R5＋静态 R6 **84/84**；原 #4/#5 **28/28**，原十二项 **168/168**。机制 R6 升为 **14/14**，七步各 **2/2**。这些分数不抵销桌面字号硬门。

- [x] [d] 第 1 步原识别框固定为 `call Preeya.`，另设 `after alias replacement` 框显示 `call Priya.`；第 5 步把 compose 与 user 分区，候选只留在 compose，例 A／B 使用不同输入并分别得到非空 glossary／纯 user 消息。两处原 #10 扣分关闭。
- [x] [d] 第 2 步去处结果累积且文字稿标为本地 `replace`；第 3 步高亮跟随第二条 hint；第 4 步手机恢复 cleanup 执行者标签；第 7 步 `solved = phase >= i` 让答案与高亮同步。结合第 1、5 步修正，七步均逐相形成一个新状态，机制分升为各 2/2。
- [ ] [d] **P0 · 桌面字号：** 1440×900 下第 5 步最低 **8.19 CSS px**、第 7 步最低 **9.65 CSS px**，低于 10 px 硬门。77 个逐相样本中第 5、7 步各 11 个失败，其余五步最低 **10.39 px**。调整舞台高度、布局或换行，不能靠整体缩小 viewBox 塞入内容；修后重跑同一可见文字 DOM 门并重拍桌面相位图。
- [ ] [d] `90ea3e9` 评分卡仍采用 `983469c` 的 **138/140、166/168、机制 9/14**。同步为本次分数，同时保留上述字号 P0 和 NO-GO，不把内容／机制满分写成整章通过。

固定隔离快照通过 60 页 `build`、7 步 `readability`、pinned-identical `transcript`、`deep-check 8`、`zh-check`、英中全章及中文第 1／2／3／4／5／7 步 360/390/430 px `mobile`、`983469c..90ea3e9` 的 `git diff --check`。协调人读取英中第 1／2／3／5／7 步相位 contact sheet、中文第 2／4／5 步长图和新增第 5／7 步桌面图；未见新增重叠或横向出界，小字由实际 `getScreenCTM()` 审计和桌面图共同确认。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-voxt08-90ea.XLH0PD/.bot/out/coord/`，字号数据 `desktop-font-audit.json`，代表图 `shots/en-sheets/s5.jpg`、`shots/desktop/s5.png`。上游无 Voxt 对应章；未跑真实 Voxt、模型、语音服务或 reduced-motion 动态切换。

### 桌面字号修复与报告复审：Voxt 08 `bb70918` / `b233fbe`

- [x] [d] 教程与评分记录按固定 `bb709185ffe2c2c6907bc013df41b55fd09acfee` 快照完成直接冷读、桌面字号、机械门和真实相位图复审；`b233fbe33cef3db0efddcf2b94479272defc8d90` 只改报告，单独核对，不把它当第二份教程证据。

结论：**第 5／7 步桌面字号 P0 已关闭，Voxt 08 通过本轮协调 EVAL。** R1–R5 **70/70**，原十个非视觉项 **140/140**，静态 R6 **14/14**，R1–R5＋静态 R6 **84/84**，原 #4/#5 **28/28**，原十二项 **168/168**，机制 R6 **14/14**，七步均 **2/2**，未决内容洞 **0**。主人最终视觉与真实 Voxt 产品验收另计。

第 5 步桌面舞台由 660 改为 520，第 7 步由 560 改为 520，重排真实内容并同步 `motionFrames`，没有靠整体缩小 viewBox 达标。77 个桌面样本与 14 个 Step 5／7 定时捕获均通过；七步最低字号依次为 **11.496、10.391、12.565、12.007、10.391、12.565、10.391 CSS px**。协调人读取七张英文终相图及英中 Step 5 phases 0–2、Step 7 phases 0–3，未见新增重叠、裁切或出界，既有 compose／user 分区、候选规则、recognition／replacement 分区和逐相高亮未回退。

固定快照通过 60 页 build、七步 readability、deep-check、zh-check、英中全章及英中 Step 5／7 的 360／390／430 px mobile；默认 transcript 与 pinned 逐字一致，SHA-256 为 `cfecec458648966cb11e598eb9d6747c31d15b86049268dd2de454d266bb3805`。证据目录：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-voxt08-bb7.Wn4kOx/.bot/out/coord/`，字号数据 `voxt08-desktop.json`。未跑真实 Voxt、模型、语音服务或 reduced-motion 动态切换。

报告复核有一处非教程记录问题：`b233fbe` 写「教程源码、评分卡、progress 和本报告：一条 `[d]` 提交」，但实际 `bb70918` 含组件、评分卡和 progress，`b233fbe` 才单独追加报告。

- [ ] [d] 下轮只把该句改成两个实际提交号；不得因此回退上述教程 GO，也不新增全书 finding。报告中的 10.39 px、验证范围和 NO-GO 待审边界与当时记录一致。

### 已复审：Voxt 11 `models-and-app-updates`

- [x] [d] 首轮队列项 `d6460a3` 和修复队列项 `7ed99e3…7ce17a7` 均已完成独立冷读、pinned 源码、算术、上游对照、机械门和协调截图复审；只删除对应队列行，不把结果记为通过。

修复复审结论：**5 组内容必修、1 个 caption 硬门、4 组应修／冷读问题，另有评分卡重评项；仍不通过。** 独立 R1–R5 **46/60**，协调人补评静态 R6 **12/12**，合计 **58/72**；原十个非视觉项 **108/120**，原 #4/#5 静态视觉项 **24/24**，合计 **132/144**。舞台有 4 个具体冷读洞，深入讲解的事实错误不重复计数。视觉分项只说明所读静态图自身可读、颜色未见新增矛盾，不能抵销内容错误或记为整章完成。

- [x] [d] 第 3 步 VAD fraction／percent 已由 `36aade5` 修复。双语深入讲解的定义和代入都补 `×100`，独立复算 `1,238,323 ÷ 2,469,094,826 × 100 = 0.0501529…%`，写 `0.050%` 正确。
- [ ] [d] 第 4 步只修了 caption、ARIA、公式和新增解释 bullet。中文舞台仍写「空闲…→退出」，英文深入讲解仍写 `exits after ten idle minutes`，另有 `Automatic stops…` 和手机 `idle → stop now`。pinned `server.go:241-251` 只发起停止，`process.go:188-205` 随后等待或升级信号；统一为 stop request，并保留进程随后退出才完成 unload。
- [x] [d] 第 2 步双语深入讲解已改用 `join($HUB, models--<owner>--<name>, snapshots, <commit>)`，MDX 和 transcript 用字面路径，符合 pinned `hub.go:89-93`。
- [x] [d] 第 1 步已由 `36aade5` 改用中性 `APP BUNDLE`／「应用包」，保留 `0.1.0-beta.1` 边界，与 pinned `docs/release.md:29-35` 一致。
- [ ] [d] 第 5 步桌面已补 `NO FEED · RELEASE BUILD` 和开发版例外，但手机仍只写 `NO UPDATE LIST · INSTALLER`，共同副标题也未限定 release build。pinned `updates_github.go:3-18,107-110`、`internal/updates/updates.go:13-22` 和 `main.go:127-136` 区分 feed、无 feed release 和无 updater 构建；手机与副标题同步收窄。
- [x] [d] 第 5 步英文 caption 已由 17 词缩到 **15 词**，release/feed 边界保留。第 4 步另有新增 16 词硬门，见修复复审。
- [x] [d] 第 2 步已标 `first 7 of the full commit`／`first 7 chars`；第 5 步手机已补 helper manager 因版本与应用不匹配而拒绝，双语深入讲解一致。
- [x] [d] 第 6 步已把 `WITH THE APP READY`／「应用就绪后」与会议声音问题放在同一可见收尾，双语深入讲解和 transcript 一致。
- [ ] [d] 第 2 步舞台已补 vocab 来源值，但双语深入讲解算术表仍缺 `2,776,833 B` 的代入；舞台的 `2,776,833 B = 2.78 MB` 还把四舍五入写成精确等号。改成 `2,776,833 B ≈ 2.78 MB`，并补进双语算术表。
- [ ] [d] `36aade5` 评分卡已撤回 `60/60`、`120/120` 和零洞，但仍过称 stop request 与手机 scope 全部一致，缺少逐步 R1–R5／R1 复述／洞表；非视觉项误列为九个 `#1–#3、#7–#12`，`132/144` 也应标为原十二项小计而非含易读总分。按修复复审的真实分数和未决项重记。
- [x] [d] 第 4 步离散设置已修复：舞台和双语深入讲解列出 5、15、30、60 分钟或保持到退出，与 pinned `internal/settings/models.go:105-135` 一致。
- [x] [d] 第 1 步来源归属已修复：舞台脚注和 MDX provenance 把模型数字归到 `internal/models/catalog.go:205-213`，应用大小归到 `docs/release.md`，`hub.go` 只支持库路径。
- [ ] [d] 第 3 步英文手机 `each file`／`mismatch → error` 的旧视觉项重新打开。`36aade5` 固定快照的 360／390／430 px 实图都把两段文字无间隔挤在同一行；当前组件仍用同一条基线上的居中 `result` 和右对齐 `detail`。本轮英中三种宽度 mobile 通过也不能检出一个 SVG 内的文字互撞，需改位置或分行后重拍三种宽度。

已修复的冷读定义包括 omni runtime、LFS、git blob ID、取消后直接说明保留部分文件，以及深入讲解里的 release build、feed、应用内替换、helper 和版本不匹配；未把「局部已修」当成整组通过。独立算术复核继续通过：九文件总量 `2,467,856,503 B`、权重 `2.46 GB`、VAD `1.238323 MB`、全新任务 `2.469094826 GB`、模型／应用约 `9×`；新增问题只有 vocab 的展示缺代入，不是数值错误。pinned `sglang-omni@c2fc0f102c61daee13c73ced280970a7d72ed12d` 的目录、校验、下载、进程和更新代码均已核对；外部 actnowkit／hfhub 与 MyGo 内部实现未展开，只按本仓库注释和测试判断。

协调人在固定 `7ce17a737f07d800b5cb8bc0e9d29aee9db00f35` 快照跑了 `build`、6 步及全章 `readability`、`transcript`、`deep-check 11`、`zh-check`、英中全章和逐步 360/390/430 px `mobile`，脚本均通过；手动句长复审另检出上述 17 词 caption。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1001/`。协调人已读取英中 6 步桌面、390 px 手机、英文第 3 步 360／430 px 补充图和英中 6 步深入讲解打开图，共 **38 张**；代表图 `shots/zh-phone/s5.png`。未跑真实 Voxt、模型下载、模型进程或应用更新；本组件没有 phase／定时动画，R6 按静态场景评分，未虚构动画验收。

### 修复复审：Voxt 11 `36aade5`

- [x] [d] 修复队列项 `36aade5` 已完成独立冷读、pinned 源码、算术、协调机械门和真实截图复审；本证据写入后只删除对应队列行，不据作者 GO 或评分卡记通过。

独立结论：**NO-GO。VAD、路径、应用包、短 commit、手机版本原因和章末衔接已修，但仍有两组旧必修、一个新增 caption 硬门及 vocab／评分卡问题。** 更新后 R1–R5 **50/60**，逐步为 **8/9/9/7/7/10**；原十个非视觉项 **115/120**，逐步为 **19/19/20/18/19/20**。第 5 步手机仍有一个 release-build 路由冷读洞；停止请求的事实矛盾和深入讲解问题不重复计洞。

- [ ] [d] 第 4 步英文 caption 新增 **16 词**：`Using a model starts its server. Ten idle minutes ask it to stop; its files stay.` 超过 `EVAL.md` 的 15 词硬门，组件 `:34` 和 transcript `:104` 同步缩短。可改为 `Using a model starts its server. Ten idle minutes request a stop; its files stay.`，机械 `readability` 通过也不能覆盖人工计数。
- [ ] [d] 第 4 步停止请求和已退出仍混用，第 5 步手机仍把无 update list 过宽导向 installer；这两组旧必修按上方 pinned 证据继续返工。
- [ ] [d] 协调真实截图新增第 3 步英文手机视觉返工：360／390／430 px 的 `each file` 与 `mismatch → error` 都在同一基线上无间隔相碰，代表图 `shots/voxt11-en-phone/s3.png`，补拍图为 `shots/voxt11-en-360/s3.png`、`shots/voxt11-en-430/s3.png`。旧「已分开」结论重新打开，修正 SVG 文本位置后重拍三种宽度；静态原 #4 扣 1，不能用 mobile 的页面级出界检查代替这些图。
- [ ] [d] 第 2 步把 `2,776,833 B = 2.78 MB` 改为近似号，并在双语深入讲解算术表补来源值。评分卡还需修正原十项编号和 `132/144` 的标签，按本轮独立分数及未决项记录，不能过称 stop request 和手机 scope 已一致。

独立复算确认其余数字：其他八文件 `4,548,962 B`、九文件总量 `2,467,856,503 B`、VAD `1,238,323 B`、全新任务 `2,469,094,826 B`、模型／应用 `8.8137…×`，舞台约 `9×` 成立。第 5 步英文 caption 现为 15 词。未跑真实 Voxt、模型下载、应用更新或模型进程。

协调人在固定 `4578edbd8d5a426e09ba6ce9bce2296ac4e67881` 快照完成 60 页 `build`、6 步 `readability`、`transcript` 且与 pinned 逐字一致、`deep-check 11`、`zh-check`、英中全章及第 1–6 步逐步 360/390/430 px `mobile`，全部通过；人工 caption 计数仍检出上述 16 词硬门。已读取英中 6 步桌面和 390 px 手机共 24 张舞台图、英中 6 步深入讲解打开图 12 张，以及英中第 2–6 步 360／430 px 补拍图 20 张，合计 **56 张**。第 3 步英文手机在 360／390／430 px 都有上述 SVG 内文字相碰，页面级 mobile 全过不能覆盖这个缺陷；其余所读图未见新增重叠、裁切或出界。组件无 phase／定时动画，静态 R6 **12/12**；原 #4/#5 因第 3 步图自身信息相碰扣 1，为 **23/24**；原十二项合计 **138/144**，R1–R5＋R6 为 **62/72**。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1118-d.5YcmND/`，代表图 `shots/voxt11-en-phone/s3.png`。

### 修复复审：Voxt 11 `469dcc6`

- [x] [d] 修复队列项 `469dcc6664b261e971267b3a42eada781a806745` 已完成独立文本、协调机械门和真实截图复审；本证据写入后只删除对应队列行，不把销项记为通过。

独立结论：**NO-GO。第 2 步换算、第 4 步 caption／stop request 已修，第 3 步手机碰撞也由本轮实图关闭；第 5 步更新路由和评分卡仍未通过。** R1–R5 升为 **53/60**，原十个非视觉项 **118/120**，静态 R6 **12/12**。原 #4/#5 由 **23/24** 升为 **24/24**，原十二项合计 **142/144**，R1–R5＋R6 为 **65/72**。

- [ ] [d] 第 5 步 caption、桌面／手机和 MDX 仍把 `matching DMG or release page` 写成并列选择；ARIA 和双语深入讲解已正确写成无匹配 DMG 才打开发布页。按 pinned `updates_github.go:185-190,361` 统一所有层：有匹配 DMG 就下载安装，没有匹配才打开发布页，保留开发版无更新路线和第 5 步 15 词 caption 上限。
- [ ] [d] 评分卡仍以 `36aade5` 为最新评审，记录旧 **50/60、115/120、138/144** 及旧逐步分。按本轮 **53/60、118/120、24/24、142/144** 更新，把第 3 步实图关闭和第 5 步路由未决写清，不沿用作者 bounding-box 自报代替协调图证。
- [ ] [d] 本提交还改动无关的 `http:/localhost:4322/learning-sglang/home-zh.png`，应删除这个误生成产物，不把它当第 3 步手机证据。

第 4 步英文 caption 现为 **15 词**，组件与 transcript 一致；第 2 步舞台已用近似号，双语补除法，数值复算继续通过。其余逐步 R1–R5 扣分保持，不因机械 `readability` 全过而补满。未跑真实 Voxt、模型下载、模型进程或应用更新。

协调人在固定 `469dcc6664b261e971267b3a42eada781a806745` 快照完成 60 页 `build`、6 步 `readability`、`transcript` 且与 pinned 逐字一致、`deep-check 11`、`zh-check`、英中全章及中文第 3／4 步 360/390/430 px `mobile`，全部通过。已读取英中第 3 步 360／390／430 px 六张手机图、第 4 步英文手机 caption 图和第 2 步双语深入讲解图，共 **9 张新 PNG**。六张第 3 步图的 `each file`／`不对就报错` 与 mismatch 行均分开，未见重叠、裁切或出界，旧视觉扣分因此关闭。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1150-d.8MAq7k/`，代表图 `shots/voxt11/en-phone-390/s3.png`。

### 修复复审：Voxt 11 `94d17ca`

- [x] [d] 修复队列项 `94d17cab0098f74f942f23f6c74de4adbb3e48bb` 已完成独立文本、协调机械门和真实截图复审；本证据写入后只删除对应队列行，不据作者修复清单记通过。

独立结论：**NO-GO。停止请求和手机 release-build 范围有实质改善，但 caption、vocab、更新路由、评分卡和第 3 步手机碰撞仍未关闭。** 更新后 R1–R5 **52/60**，原十个非视觉项 **117/120**。静态 R6 **12/12**；第 3 步旧碰撞没有新图或源码修复证据，原 #4/#5 保持 **23/24**，原十二项合计 **140/144**，R1–R5＋R6 为 **64/72**。

- [ ] [d] 第 4 步英文 caption 仍为 **16 词**：`Using a model starts its server. Ten idle minutes ask it to stop; its files stay.` 改为 `Using a model starts its server. Ten idle minutes request a stop; its files stay.`，组件和 transcript 同步；机械 `readability` 通过不覆盖人工计数。
- [ ] [d] 第 2 步舞台仍写 `2,776,833 B = 2.78 MB`，双语算术表只补了来源值，没有展示换算。舞台改近似号，双语补 `2,776,833 ÷ 1,000,000 = 2.776833 ≈ 2.78 MB`。
- [ ] [d] 第 5 步手机已限定 `NO FEED · RELEASE BUILD`，但桌面把 `matching DMG or release page` 写成并列选择，双语深入讲解则只在无匹配 DMG 时给发布页。按 pinned `updates_github.go:3-18,361-387` 统一 caption、ARIA、桌面／手机和深入讲解：有匹配 DMG 就下载安装，没有匹配才打开发布页；开发版仍无更新路线。
- [ ] [d] 第 3 步英文手机 `each file`／`mismatch → error` 在 360／390／430 px 的碰撞没有随本提交修改，继续按 `36aade5` 的证据返工并重拍三种宽度。
- [ ] [d] 评分卡仍记录 **46/60、108/120、24/24、132/144**，并把多项修复写成待复审。按本轮 **52/60、117/120、23/24、140/144** 和上述未决项重记，不能只改修复摘要。

独立复核确认停止请求与进程退出的区分已比上稿一致，手机 scope 和 vocab 来源值也已补入；这些局部修复不抵销其余事实与硬门问题。未跑真实 Voxt、模型下载、模型进程或应用更新。

协调人在固定 `0058b73013b964fdda94b1ed270246deb89af39d` 快照完成 60 页 `build`、6 步 `readability`、`transcript` 且与 pinned 逐字一致、`deep-check 11`、`zh-check`、英中全章及中文第 1／4／5 步 360/390/430 px `mobile`，全部通过；人工 caption 计数仍检出 16 词。已读取第 1／4／5 步英中桌面、390 px 手机、caption 下部和双语深入讲解打开图，以及第 2 步双语深入讲解图，共 **32 张新 PNG**；这些改动视图未见新增重叠、裁切或出界。第 3 步没有新图，不能撤销旧碰撞。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1139-d.FWD2hh/`，代表图 `shots/voxt11/en-phone/s5.png`。

### 修复复审：Voxt 11 `6467ab7`

- [x] [d] 修复队列项 `6467ab7f04b629f6cd8def75cbf0171684ef1108` 已完成独立冷读、pinned 源码、协调机械门和真实截图复审；本证据写入后只删除对应队列行，不把销项记为通过。

独立结论：**NO-GO。第 5 步 DMG／发布页条件路由已在各层统一，旧修复未回退；评分卡逐步行仍旧，六步机制动画仍缺失。** R1–R5 升为 **54/60**，逐步为 **8/9/9/9/9/10**；原十个非视觉项升为 **119/120**，逐步为 **19/20/20/20/20/20**。静态 R6 **12/12**，原 #4/#5 **24/24**，原十二项合计 **143/144**，R1–R5＋静态 R6 为 **66/72**。按 EVAL §6，机制 R6 仍为 **0/12**，静态分不代表整章完成。

- [x] [d] 第 5 步 caption、桌面／手机、ARIA、MDX、双语深入讲解和 transcript 已统一：release build 无 feed 时先找匹配 DMG，没有匹配才打开发布页，由用户下载安装；开发版没有更新路线。英文 caption 为 **15 词**。独立对照 pinned `updates_github.go:185-190,361-387`，未再发现把 DMG 与发布页写成并列选择或宣称应用自动替换自己的问题。
- [x] [d] 第 2 步近似号和双语换算、第 3 步手机分行、第 4 步 15 词 caption／stop request 均未回退；其余逐步扣分保持，不因本轮路由修复补满。
- [ ] [d] 评分卡顶部虽采用 `469dcc6` 的 **53/60、118/120、142/144**，逐步行却合计 **50/60、115/120**，仍写第 4 步 7/10、18/20 和第 5 步 7/10、19/20。按本轮 **54/60、119/120、24/24、143/144** 及上述逐步分同步，保留机制 R6 **0/12** 和未完成结论。
- [ ] [d] 六步组件仍只有响应式 `matchMedia`，没有演示机制的 phase、tween 或 timer。按 EVAL §6 补机制动画并实际读取相位图；不能用本轮静态桌面／手机图撤掉这个硬门。

协调人在固定 `6467ab7f04b629f6cd8def75cbf0171684ef1108` 快照完成 `git diff --check`、60 页 `build`、第 5 步 `readability`、`deep-check 11`、英中全章及中文第 5 步 360/390/430 px `mobile`、`zh-check`，全部通过；`transcript` 重生成 6 步且与 pinned 逐字一致。早期误连默认端口及 Vite 拒绝 symlink 依赖导致的 SSR-only 结果均作废；快照只借用受保护的随机 CDP 端口 helper 并放行依赖目录，教程源未改。已读取第 5 步英中桌面、双语深入讲解、英中 360／390／430 px 手机及 2 张 `zh-check` 图，共 **12 张新 PNG**；所读图先显示匹配 DMG，再没有匹配才到发布页，未见新增重叠、裁切或出界。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1308-voxt11-6467.4H6F06/`，代表图 `shots/en-phone-390/s5.png`。未跑真实 Voxt、模型下载、模型进程或应用更新。

### 动画修复复审：Voxt 11 `c3a7773`

- [x] [d] `c3a7773cf40a8dc33b760df83d209830ad629b07` 已完成独立 pinned 源码、协调机械门和英中全部相位实图复审；本证据写入后只删除对应队列项，后续 Voxt 08 提交不继承本 verdict。

结论：**第 5 步路由和评分卡旧合计已同步，六步都有内容相位，但只有第 6 步完整达到机制 R6；完整 EVAL NO-GO。** 内容 R1–R5 **54/60**、原十个非视觉项 **119/120**、静态 R6 **12/12**、静态原 #4/#5 **24/24**、原十二项 **143/144** 维持，逐步内容分仍为 **8、9、9、9、9、10** 与 **19、20、20、20、20、20**。按 EVAL §6，机制 R6 从 **0/12** 升为 **7/12**，逐步 **1、1、1、1、1、2**。

- [x] [d] 第 6 步依次在下载、卸载、更新三行出现 ✓，每相只有当前行新增完成标记，红框与变化行一致，与本步三种完成条件相同，记 **2/2**。
- [ ] [d] 第 1 步在第二相同时改变模型卡、顶部数字和底部公式，第三相比值变化时红框却移到应用卡；第 2 步末相新增 vocab ✓ 和 `all checks pass` 时红框已移到磁盘路径；第 3 步在 `next start continues` 文本下直接画满进度，末相校验文字变化又在红框外；第 4 步首相红框在磁盘而服务器状态已变，末相把 `stop request sent` 与 `process exits → memory freed` 合在同一相；第 5 步主要替换底部状态文字，helper 被拒那相的变化文字不在高亮对象内。前五步各 **1/2**，需让每相只形成一个机制状态，并让高亮始终指向正在变化的对象。
- [ ] [d] 评分卡已正确恢复 `6467ab7` 的 **54/60、119/120、24/24、143/144** 和逐步合计，不再保留旧 **50/60、115/120** 矛盾；但机制栏仍只有本轮前的 **0/12** 和待复审说明，下一轮应同步本次 **7/12** 及逐步分，不能把六步有三个 DOM 文本状态写成动画完成。

固定快照通过 60 页 `build`、6 步 `readability`、`deep-check 11`、pinned-identical `transcript`、英中全章 360/390/430 px `mobile` 和 `zh-check`。协调人实际读取 **36 张**相位 PNG 合成的六张英文桌面和六张中文 390 px 手机 contact sheet；上述高亮与状态问题在图中直接可见，未见新增重叠、裁切或横向出界，因此静态视觉分维持。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-voxt11-c3a.KYy4sX/`，代表图 `.bot/out/coord/shots/en-phase-sheets/s6.jpg`。上游无 Voxt 对应章；未跑真实 Voxt、模型下载、模型进程、应用更新或 reduced-motion 动态切换。

### 逐相修复复审：Voxt 11 `fa8d912`（Step 1／2）

- [x] [d] 最早两条 d 队列记录 `971535b dac183d f97c179`、`eff89a0 9b2bf2a`，连同 Step 2 教程提交 `2b1ccb4`，已统一固定到 `fa8d9123e3e6855d9f4ab5b0e9daee8b5d208595` 完成主线程冷读、组件与双语 deep 对照、机械门和实图复审；本证据写入后只删除这两条队列记录，后续 k1／k2 提交不继承本 verdict。

结论：**Step 1／2 的本轮机制 R6 修复通过；整章仍 NO-GO。** R1–R5 保持 **54/60**，原十个非视觉项 **119/120**，静态原 #4/#5 **24/24**，原十二项 **143/144**；机制 R6 从 **7/12** 升为 **9/12**，逐步 **2、2、1、1、1、2**，R1–R6 为 **63/72**。Step 1／2 的既有内容分仍分别为 **8/10、9/10**，原十个非视觉项为 **19/20、20/20**；本轮没有发现新增内容洞，也不把 R6 局部通过写成整步或整章 GO。

- [x] [d] Step 1 依次让模型卡从 `0 B / 0 files` 变为 `2.47 GB / 9 files`、出现九文件加法式、出现模型÷应用 `≈8.8×`；红框依次留在模型卡、公式和比值，四个相位与 deep 的九文件求和及比例一致。原「同相改三处、红框移到应用卡」关闭，R6 **1→2**。
- [x] [d] Step 2 依次固定仓库提交、给权重的 SHA-256 打勾、给 vocab 的 git blob ID 打勾、显示 `all checks pass`；红框跟随对应仓库卡、权重行、vocab 行和最终校验行。磁盘全 commit 路径与 deep 公式一致，原「vocab ✓ 与全部通过同相、红框却到路径」关闭，R6 **1→2**。
- [ ] [d] Step 3／4／5 在 `c3a7773` 的同类问题继续开放，机制各 **1/2**。下一最小单元只做 Step 3：取消保留、从取消点续传、进度到满格、九文件校验通过分别形成状态，红框跟随当前变化对象；保留既有 2 GB、VAD 和字节算式，不要同批修改 Step 4／5。
- [x] [d] 固定评分卡采用协调 `6467ab7` 内容分和 `c3a7773` 机制 **7/12**，并明确 Step 1／2 待审，没有作者自行提分；下一写作轮按本 verdict 同步为 **9/12**。原 `c3a7773` 的评分卡旧合计问题保持关闭。

固定隔离快照通过 60 页 `build`、Step 1／2 `readability`、`deep-check 11`、`zh-check`、英中全章及中文 Step 1／2 的 360／390／430 px `mobile`。默认 transcript 两次生成都与 pinned 逐字一致，**1501 词**，SHA-256 均为 `9561baedbbca267377fd6367edb293a7e2804d299ecf8806d3e558ddce2ceec8`。早期未等响应式布局和 viewport 裁切图均作废；最终采集先核对 hydration、counter、`data-animation-phase`、响应式 `viewBoxWidth` 和 settling，再截取完整组件。

最终审计保留 **68 张 PNG（64 个普通相位 + 4 个 deep）**，身份、桌面小字、裁切、重叠、横溢和 deep 展开失败均为 **0**；桌面最低 **11.496010638297873 CSS px**，手机最低 **10.222233606557378 CSS px**。主线程读完 **16 张相位接触表和 4 张双语 deep 图**，未见新增视觉缺陷。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-voxt11-fa8.f6Srqk/repo/.bot/out/coord/`，代表图 `sheets/en-desktop-s1.jpg`。

upstream 没有 Voxt 对应章；`OneRequest.svelte`／`KVMemory.svelte` 仍以计时器推进真实 phase，本快照两步采用同一类机制相位，而非只移动红框。**1501 词**低于原版同类章约 2000 词的警戒值，但无直接 Voxt 对照，本轮不以词数单独扣分，也不据此关闭其他机制或覆盖范围项。未跑真实 Voxt、模型下载、模型进程、应用更新、reduced-motion 动态切换或主人最终产品与视觉验收。

### 逐相修复复审：Voxt 11 `2760565`（Step 3）

- [x] [d] 最早队列行 `2760565 4cceaea 439b4ce` 已统一固定到 `27605656e4d5d883c87ec38b3f1121019979bfdd`，完成主线程冷读、组件与双语 deep 对照、目标硬门和完整相位实图复审；本证据写入后只删除这一行，后续 Voxt 11 Step 4 及其他线提交不继承本 verdict。

结论：**Step 3 的本轮机制 R6 修复 GO；整章仍 NO-GO。** R1–R5 保持 **54/60**，原十个非视觉项 **119/120**，原 #4/#5 **24/24**，原十二项 **143/144**；机制 R6 从 **9/12** 升为 **10/12**，逐步 **2、2、2、1、1、2**，R1–R6 为 **64/72**。Step 3 内容分仍为 R1–R5 **9/10**、原十个非视觉项 **20/20**、原十二项 **24/24**；R2 因一步并列续传、空位、校验和所需模型四部分保持 1/2，本轮没有新增冷读洞，也不把机制通过写成整步或整章 GO。

- [x] [d] Step 3 四相依次形成取消后保留已下字节、从取消点续传到 70%、续传满格、九文件校验通过并出现 `2.47 GB ✓`。桌面填充宽度为 **248→434→620→620**，手机为 **96→168→240→240**；取消标记四相保留，✓ 只在末相出现。前三相红框同时包含进度填充和状态文字，末相红框包含校验状态与 ✓，变化元素越出高亮、文字重叠、SVG 横向出界和红框压字均为 **0**。原「直接画满进度、末相校验在红框外」关闭，R6 **1→2**。
- [ ] [d] Step 4／5 在 `c3a7773` 的高亮与同相多变化问题继续开放，机制各 **1/2**。下一最小单元只审已经冻结的 Step 4 `2d1e868`／`3aa0d2d`，不要同批改 Step 5；写作轮同步评分卡的协调机制合计 **10/12**。
- [x] [d] 小学生复述保持：「一个下载任务同时下模型和小模型，取消后已下的字节留着，下完要每个文件校验通过。」`SHA-256`、`git blob ID` 回指 Step 2，Silero VAD 用「找出语音」解释；2 GB 空位、1.24 MB、九文件与 VAD 字节算式及 `×100 ≈ 0.05%` 均在舞台和双语 deep 对齐。既有 R2 信息密度扣分保留，新增 finding 为 **0**，合并开放保持 **P0 13 / P1 22 / P2 16**。

固定隔离快照通过 `git diff --check`、60 页 `build`、Step 3 `readability`、`deep-check 11`、`zh-check`、英中全章及中文 Step 3 的 360／390／430 px `mobile`。默认 transcript 两次生成且都与 pinned 逐字一致，**1501 词**，SHA-256 均为 `9561baedbbca267377fd6367edb293a7e2804d299ecf8806d3e558ddce2ceec8`。目标 diff 只改 Step 3 组件和评分／审计材料，双语 deep 与 pinned transcript 无教程内容 diff。

最终重拍保留 **8 组 × 4 相 = 32 张完整 PNG**；`report.json` 为 **8 views / 32 phases / failures=[]**，最低可见字号 **10.76 CSS px**（`zh-360` 的「循环」）。主线程读取八张完整相位接触表、桌面与手机全尺寸代表相位及两张双语 deep 展开图，未见新增重叠、裁切或出界。首轮 844 px 高手机 PNG 的底部公式白边来自采集脚本用 `page.screenshot(clip)` 截取超出当前 viewport 的 `.viz`，不是教程裁切；同一固定 DOM 改用 1800 px 高 viewport 后，完整公式、取消说明和脚注都出现，844 px 旧图不作视觉通过证据，也不新增教程 finding。

证据目录：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-voxt11-276.HjDHaT/repo/.bot/out/coord/`，代表图 `contact-full/zh-390.png`。upstream 没有 Voxt 对应章；**1501 词**只作厚度警戒，不据此扣分或关闭覆盖范围项。未跑真实 Voxt、模型下载、模型进程、应用更新、reduced-motion 动态切换、全站回归或主人最终产品与视觉验收。

### 逐相修复复审：Voxt 11 `3aa0d2d`（Step 4）

- [x] [d] 最早队列行 `3aa0d2d 2d1e868` 已统一固定到 `3aa0d2d5b09c512a610082d489df71d761c23ebf`，完成主线程冷读、组件与双语 deep 对照、目标硬门和全部相位实图复审；本证据写入后只删除这一行，后续 Voxt 11 Step 5、性能规划及其他线提交不继承本 verdict。

结论：**Step 4 的本轮机制 R6 修复 GO；整章仍 NO-GO。** R1–R5 保持 **54/60**，原十个非视觉项 **119/120**，原 #4/#5 **24/24**，原十二项 **143/144**；机制 R6 从 **10/12** 升为 **11/12**，逐步 **2、2、2、2、1、2**，R1–R6 为 **65/72**。Step 4 既有内容分仍为 R1–R5 **9/10**、原十个非视觉项 **20/20**、原十二项 **24/24**，本轮不借机制通过补满内容分，也不把局部 GO 写成整章 GO。

- [x] [d] Step 4 四相依次形成服务器 `starting… → ready`、空闲上限 `ready · idle 10/10 min`、停止请求已发但进程仍运行、进程退出并释放内存。红框跟随服务器状态及对应说明，请求与退出不再挤在同一相；磁盘文件在四相都保留。原「首相高亮磁盘、末相混合停止请求与退出」关闭，R6 **1→2**。
- [x] [d] 双语舞台与 deep 保留 **2.47 GB**、快照目录仍在磁盘、2 GB 空位、5／15／30／60 分钟设置和 10 分钟本例；`stop request` 不等于文件删除或进程已退出。小学生复述为：「模型开始使用时语音服务器启动，闲十分钟会收到停止请求，进程随后退出并释放内存，但模型文件还留着。」新增 finding 为 **0**，合并开放保持 **P0 13 / P1 22 / P2 16**。
- [ ] [d] 只剩 Step 5 的同类机制项，R6 **1/2**。下一最小单元只修 Step 5：逐相形成 release／feed 查询、匹配 DMG 或发布页、helper 因版本不匹配而拒绝等状态，让变化对象完整进入当相高亮；保留既有路由、15 词 caption 和双语 deep，不动已通过的前四步。

固定隔离快照通过 `git diff --check`、60 页 `build`、Step 4 `readability`、`deep-check 11`、`zh-check`、英中全章及中文 Step 4 的 360／390／430 px `mobile`。默认 transcript 连续两次生成且都与 pinned 逐字一致，**1502 词**，SHA-256 均为 `b8e0a68bf731d07bdb93bf73545ea6cf24fe72b283d94feca7046d6338463444`。

最终审计保留 **8 组 × 4 相 = 32 张完整且哈希唯一的 PNG**；`report.json` 为 **8 views / 32 phases / failures=[]**，最低可见字号 **10.76 CSS px**（`zh-360` 的「循环」），文字重叠、SVG 出界和红框描边压字均为 **0**。主线程读完全部 **32 张**相位图，并另读英中 430 px、1800 px 高 viewport 重拍图，未见新增重叠、裁切或出界。短 viewport 长截图里的黑色圆角块属于越界采集伪影，干净重拍已排除，不记教程 finding。

证据目录：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-voxt11-3aa.HQO2t4/.bot/out/coord/voxt11-step4-audit/`，代表图 `tall-recheck/zh-430-p0.png`。upstream 没有 Voxt 对应章；**1502 词**只作厚度警戒，不据此扣分或关闭覆盖范围项。未跑真实 Voxt、模型下载、模型进程、应用更新、reduced-motion 动态切换、全站回归或主人最终产品与视觉验收。

### 修复复审：Voxt 10 `80515da`（含 Voxt 08／11 记录）

- [x] [d] `80515daa4b4e0d85e8e5b35a606177b918dc76ce` 的 Voxt 08、10、11 三个队列行均已完成记录核对；Voxt 10 另完成独立冷读、pinned 源码、算术、协调机械门和真实截图复审。本证据写入后删除三行，不按作者评分销项。

结论：**第 3／7／8／9 步拆步返工有效，第 6 步继续 GO；整章仍 NO-GO。** 现为 11 步，R1–R5 **108/110**，逐步为 **10/10/10/10/10/10/10/10/9/10/9**；原十个非视觉项 **214/220**，逐步为 **18/20/19/20/20/20/19/20/19/20/19**。未改第 1／2／4／5 步沿用既有图证，本轮读取其余七步的 42 张新图后，静态原 #4/#5 为 **44/44**，原十二项合计 **258/264**。组件仍只有响应式 `matchMedia`，没有演示机制的 phase、tween 或 timer；按 `EVAL.md` 第 6 节，R6 为 **0/22**，静态图可读不抵销这个硬门。

- [x] [d] 原第 3／7／8／9 步的 R2 已关闭：socket 交接、逐句识别、文件格式、输出安全、历史边界和模型去向分别成步，必要内容没有丢失。第 6 步的 6.51／2.49、输入安静窗和报告区间语义保持一致，ARIA 现在也明确包含 2.49；`cutter.go:62` 不再回退。
- [ ] [d] 第 9 步英文 caption 共 **18 词**，第 11 步共 **19 词**，分别超过本轮协调的整段 15 词上限，R4 各记 1。`readability` 只按单句计数，不能用它的零问题记录撤销这两个人工计数。
- [ ] [d] 第 3 步双语深入讲解仍描述已经删除的「回复可早于最后 PCM 字节」图内行；第 7 步仍描述已经删除的 `--lang` 脚注。两处原 #12 各记 1，按当前舞台同步。
- [ ] [d] 新增第 9／11 步深入讲解缺 `公式 + 符号表 + 代入图上的数` 结构，原 #12 各记 1。第 1 步既有原 #1 动机和 #12 缺口也继续保留。
- [ ] [d] MDX 的出处说明及 transcript 仍称章末问「模型文件和应用更新」，实际 caption 与舞台只问模型文件如何到达 Mac。把出处说明改成实际可见问题，不把下一章标题混入本步问题。
- [ ] [d] 双语深入讲解第 6 步 `:239` 的单点出处仍应为 return 所在的 `cutter.go:199`，不是 `:198`。这项不改 Step 6 的 GO。
- [ ] [d] Voxt 10 评分卡仍以 `fc24792` 的 **177/180、213/216** 为最新基线，且沿用拆步前的逐步分。按本轮 11 步的 **108/110、214/220、44/44、258/264** 和上述未决项重记，同时写明 R6 **0/22**；不要再写「ARIA 不含 2.49」这个已关闭项。
- [ ] [d] 同提交给 Voxt 08／11 评分卡补的「静态舞台不能建立动画完成」说明与 `EVAL.md` 一致，Voxt 08 没有新增记录矛盾。Voxt 11 评分卡却仍把 `36aade5` 的 **50/60、115/120、138/144** 称为最新评审，应更新为 `469dcc6` 的 **53/60、118/120、142/144** 和现有 Step 5 未决项；本记录复核不重审两章教程，也不改变它们的 NO-GO。

协调人在固定 `80515daa4b4e0d85e8e5b35a606177b918dc76ce` 快照完成 `git diff --check`、60 页 `build`、11 步 `readability`、`transcript` 且与 pinned 逐字一致、`deep-check 10`、`zh-check`、英中 360/390/430 px `mobile`，全部通过。已逐一读取第 3／6／7／8／9／10／11 步的英中桌面、390 px 手机和双语深入讲解打开图，共 **42 张新 PNG**；所读静态图未见新增重叠、裁切或出界，深入讲解抽屉均实际打开。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1210-voxt10.iaC813/`，代表图 `shots/voxt10/zh-phone/s11.png`。未跑真实 Voxt、ASR、音频解码、模型、写盘失败或更新流程，也未评机制动画。

### 修复复审：Voxt 10 `04ded697` 与报告 `08255bed`

- [x] [d] 队列项 `04ded697bd8117d07b5ddca5018a4e3fdf56171b`、`08255bedc8c30d5b9138f39f320c9dd5941b78a6` 已完成独立冷读、pinned Voxt 源码、机械门、新相位实图和报告一致性复审；本证据写入后只删除这两个队列项，不把销项或作者待复审记录记为 GO。

结论：**整章仍 NO-GO。第 9／11 步 caption 与多处文本返工已关闭，但新动画不可达，第 9 步新增公式有事实错误，中文第 9／11 步仍缺深入讲解结构。** R1–R5 升为 **110/110**；原十个非视觉项为 **217/220**，逐步 **20、20、20、20、20、20、20、20、18、20、19**。静态原 #4/#5 沿用并复核为 **44/44**，原十二项合计 **261/264**。按 EVAL §6，机制 R6 仍为 **0/22**；R1–R5 满分和机械门全过都不能撤销动画硬门。

- [x] [d] 第 9／11 步英文 caption 均为 **15 词**，保留输出失败和模型文件问题；第 1 步补出 `3,600 × 16,000 × 2 = 115,200,000 B`，第 3／7 步 stale 深入讲解、第 6 步 `cutter.go:199` 单点出处及 MDX 章末范围已修。第 6 步旧扣分本就不含这条出处，本轮不重复加分。
- [ ] [d] 第 3 步只启动了看不见的 RAF：clock 在零基 `step === 2` 才推进，波形却位于 `step === 3` 的第 4 步分支，播放头、`quietNow` 高亮与 `LoopProgress` 又额外要求 `step === 2`。进入第 4 步还会把 clock 清零，所以两步都看不到所声称的动画。四个英文时点及一张中文手机实图完全相同，直接否定报告中的「可见播放头／安静段高亮」。把计时和渲染放到同一步，再为其余十步补本步机制动画并读相位图。
- [ ] [d] 第 9 步英文公式把每次成功都写成 `one WriteFile(buffer)`，与同节已经说明的 stdout 分支矛盾。pinned `transcribe_cli.go:94-100` 在 `-o -` 或无 `-o` 时写 stdout 并提前返回；公式须分别列 stdout、文件成功和识别失败。第 9 步因此新增原 #10 一分扣分，原 #12 因中文缺公式／符号表／代入继续扣一分。
- [ ] [d] 中文第 9 步在机制段后直接进入 Next，第 11 步也只有 prose 和问答表；两者都缺本轮声称已补齐的公式、符号表和图中数代入。第 11 步英文结构已补，但中文未同步，所以原 #12 保持一分扣分。ARIA 仍问「模型文件和应用更新」，与收窄后的 caption、MDX 和双语深入讲解不一致，也要统一。
- [ ] [d] `08255bed` 只改 `.bot/out/report.md`，其中「第 3 步可见播放头与安静段高亮」「双语第 9／11 步公式补齐」均被 pinned 源码和实图否定；报告中的 Voxt 08／11 旧分数也不能替代最新协调基线。Voxt 10 评分卡应在下一轮同步本次 **110/110、217/220、44/44、261/264** 与机制 **0/22**，不得沿用本轮修复自述改判 GO。

上游没有 Voxt 对应章；输出行为以 pinned `sglang-omni@3a31bd72e034db37ce5115a03dd4827b449683be` 为标尺。协调人在固定 `04ded697bd8117d07b5ddca5018a4e3fdf56171b` 快照完成 60 页 `build`、11 步 `readability`、`deep-check 10`、pinned-identical `transcript`、英中全章 360/390/430 px `mobile`、中文第 3／7／9／11 步字号门和 `zh-check`，全部通过。已读取英文第 3 步四个时点、中文手机第 3 步一个时点、英中桌面第 9／11 步及中文手机第 11 步，共 **10 张新 PNG**；第 9／11 步新 caption 和布局未见新增重叠、裁切或出界，第 3 步图则直接证明无可见动画。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-voxt10-04d.UVXsJF/`，代表图 `.bot/out/coord/shots/en-s3-p3/s3.png`。未跑真实 Voxt、ASR、音频解码、写盘失败或模型流程。

### 已复审：Voxt 10 `file-transcription`

- [x] [d] 首轮队列项 `d88bd6d`、`18d81f0`、`8c7678d` 和修复队列项 `58baddb…35a3341` 均已完成独立冷读、pinned 源码、算术、机械门和协调截图复审；只删除对应队列行，不把结果记为通过。

修复复审结论：**旧两项已修好，但新增 1 个必修、2 个应修和 6 个冷读洞，仍不通过。** 独立 R1–R5 **79/90**，协调人补评静态 R6 **18/18**，合计 **97/108**；原十个非视觉项 **173/180**，原 #4/#5 静态视觉项 **36/36**，合计 **209/216**。视觉分项只说明所读静态图自身可读、颜色未见新增矛盾，不能抵销下面的源码事实错误。

- [x] [d] 第 8 步输出保证已收窄到识别失败。caption、舞台、ARIA、双语深入讲解和出处都说明：识别成功后才打开输出；之后的非原子 `os.WriteFile` 失败仍可能截断旧文件或留下部分新文件。与 pinned `transcribe_cli.go:73-100` 一致。
- [x] [d] 第 1、9 步听写历史已改为条件行为。各层均写 `Privacy.KeepHistory` 开启时才写、默认开启；文件路线直接调用 `asr.Recognize`，不写历史。与 pinned `internal/session/run.go:572-576`、`internal/settings/settings.go:373-380` 和 `transcribe_socket.go:84-87` 一致。
- [ ] [d] 第 5 步深入讲解对 300 ms pre-roll PCM 的描述不符合实现。双语 `:187` 说 ring 保留讲话前的声音，但 pinned `cutter.go:51-62,95-117` 先把当前首个 speech frame 放进 ring，`startUtterance` 复制整个 ring 后又把同一 frame 追加到 `c.buf`。满 300 ms ring 时，结果是 290 ms 旧声音加两份首个 10 ms speech frame；`3.70 − 0.30 = 3.40` 的时间戳仍正确。把 PCM 说明改成实际行为，或在源码线另修实现后更新教程；pinned `cutter_test.go:30-85` 没检查这段 PCM。
- [ ] [d] 第 4 步双语深入讲解 `:169` 的「模型通常忽略尾部静音」没有来源。cutter 只能证明 450 ms 安静留在 buffer；识别行为取决于所选 provider。删除该句或给指定模型的证据。
- [ ] [d] 第 9 步双语深入讲解 `:362` 的「不写 store.Entry 和 WAV」过宽：pinned `transcribe_cli.go:121-139` 会创建临时 `audio.wav`，返回时删除临时目录。改成「不写历史记录，也不保留历史 WAV」；舞台的 `keeps no recording` 已准确。
- [ ] [d] 补 6 个冷读洞并重评剩余扣分：第 1 步在 PCM 定义前先出现 `115.2 MB PCM`，且提前使用第 2 步才推导的约 29 张照片；第 2 步没解释 8 bit＝1 byte；第 3 步 `op/segment/done/count` 没有大白话，`4096` 也缺可感比较；第 7 步没说 language hint 是告诉模型预期语言；第 9 步舞台上的 app log 未与第 9 章 access log 区分。第 1、3、7、8、9 步 R2，第 1、2、3、7、9 步 R3和第 3 步 R5 未满分；第 1 步原 #1 的路线动机与深入讲解原 #12 也仍有缺口。

独立算术复核通过：`8 × 16,000 × 2 = 256,000`、加 44 B WAV 头为 `256,044`、一小时 PCM 为 `115.2 MB`、`115.2 ÷ 4 = 28.8 ≈ 29`；`2.90 + 0.45 = 3.35`、`7.40 + 0.45 = 7.85`、`3.70 − 0.30 = 3.40`、最安静窗口中点 6.50 s、`9 − 6.5 = 2.5 s` 均正确。450 ms 停顿、10 ms 切片、只在 pause 路径应用的 350 ms 下限、EOF `Flush`、7 秒上限、顺序识别、SRT／TXT、可选 `lang` 和只含长度与段数的完成日志均与 `sglang-omni@3a31bd72e034db37ce5115a03dd4827b449683be` 一致。上游没有 Voxt 对应章，不能另造同章对照。

协调人在固定 `35a33414f46836caf31e893057dddf562d2e7fc4` 快照跑了 `build`、9 步及全章 `readability`、`transcript` 且无生成差异、`deep-check 10`、`zh-check`、英中全章和逐步 360/390/430 px `mobile`，全部通过。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1016/`。协调人已读取英中 9 步桌面和 390 px 手机共 36 张舞台图，以及英中第 1、8、9 步共 6 张深入讲解打开图，合计 **42 张**；未见新增重叠或舞台出界。组件只有响应式 `matchMedia` 监听，没有 phase／定时动画，R6 按静态场景评分。未跑真实 Voxt、音频或语音模型，也未执行 PCM 捕获；pre-roll 问题来自 pinned 控制流与数据流复核。

### 修复复审：Voxt 10 `fc24792`

- [x] [d] 修复队列项 `fc24792` 已完成独立冷读、pinned 源码、算术、协调机械门和真实截图复审；本证据写入后只删除对应队列行，不据作者 pending re-review 或评分卡记通过。

独立结论：**NO-GO。上一轮直接修复和六个冷读洞基本关闭，但新增第 6 步报告切点事实错误，另有评分卡回退和一处行号偏移。** 更新后 R1–R5 **86/90**，逐步为 **10/10/9/10/10/10/9/9/9**；原十个非视觉项 **177/180**，逐步为 **18/20/20/20/20/19/20/20/20**。第 3、7、8、9 步 R2 仍因一步塞入第二项机制各为 1；第 1 步原 #1 和 #12 继续保持旧扣分，不虚构数字代价。

- [x] [d] 第 5 步 pre-roll 已准确写出当前帧先入 ring、复制 ring 后又追加同一首个讲话帧；满 ring 为 290 ms 更早声音加两份首个 10 ms 讲话帧。第 4 步无来源的模型忽略尾部静音、第 9 步不写 WAV 的绝对说法均已修，六个旧冷读洞关闭。
- [ ] [d] 必修：第 6 步仍写报告切点 `6.50 s`、剩余 `2.50 s`，与刚修正的重复首帧行为不一致。pinned `cutter.go:51-62,135-146,179-199` 下到输入 7 s 时 buffer 为 701 帧；搜索区从 buffer index 601 开始，实际安静输入帧 645–654 在 buffer 中移到 646–655，`bestOff=45`，所以报告切点为 `(601+45+5)×10 ms = 6.51 s`，下一段报告起点也为 6.51 s，9 s 时报告剩余为 2.49 s。协调人按该索引链独立复算一致。不能只把共享 `VOXT_TRANSCRIBE_CUT_MS` 改为 6510，因为组件还用同一常量推导实际输入安静窗；应分开表示实际输入窗与报告切点，或修源码后重新 pin，并同步组件、ARIA、双语深入讲解、`numbers.ts`、transcript 和评分卡。
- [ ] [d] 应修：评分卡 `:49` 又写「失败不留半个文件」，与同稿正确的识别失败限定矛盾。改回「识别失败不创建或覆盖输出；识别成功后的写盘失败仍可能留下部分文件」，并按本轮分数和未决项更新，不沿用 79/90、173/180。
- [ ] [d] 应修：第 5 步双语深入讲解把再次追加同一帧指向 `cutter.go:63-69`，实际语句在 `:62`；改成 `:62` 或覆盖完整顺序的 `:51-69`。正文机制已写对，不重复扣事实分。

独立复算继续通过 `256,000 B`、`256,044 B`、`115.2 MB`、约 29 张照片、cue end `3.35/7.85` 和 pre-roll start `3.40`。pinned 测试没有断言该安静窗的精确切点，不能反证上述索引链。

协调人在固定 `4578edbd8d5a426e09ba6ce9bce2296ac4e67881` 快照完成 60 页 `build`、9 步 `readability`、`transcript` 且与 pinned 逐字一致、`deep-check 10`、`zh-check`、英中全章及第 4／5／9 步逐步 360/390/430 px `mobile`，全部通过。已读取英中 9 步桌面和 390 px 手机共 36 张舞台图、英中 9 步深入讲解打开图 18 张，合计 **54 个目标视图**；其中 6 张首拍受 `localStorage.deep` 交替状态影响未打开抽屉，已清零该状态重拍并读取，未拿首拍代替深入讲解验收。所读终图未见新增重叠、裁切或出界；第 6 步图和双语深入讲解直接显示上述 `6.50/2.50` 内容错误。组件只有响应式 `matchMedia` 监听，无 phase／定时动画，静态 R6 **18/18**、原 #4/#5 **36/36**，原十二项合计 **213/216**，R1–R5＋R6 为 **104/108**。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1118-d.5YcmND/`，代表图 `shots/voxt10-deep-en/file-transcription-en-s6.png`。未跑真实 Voxt、ASR、音频捕获或模型。

### 修复复审：Voxt 10 `b76620f…108026c`

- [x] [d] 修复队列项 `b76620f5bdc656bd6f915804bfab822d605ab488` 和记录提交 `108026c4a720b2bfffb5643272df82e47eecd2b9` 已完成独立冷读、pinned 索引复算、协调机械门和真实截图复审；本证据写入后删除对应队列行。

结论：**第 6 步定点返工 GO；整章仍不记完成。** 报告切点事实错误和第 5 步 `:62` 出处已关闭，R1–R5 保持 **86/90**，原十个非视觉项升为 **178/180**。协调人沿用静态 R6 **18/18**、原 #4/#5 **36/36**，原十二项合计 **214/216**，R1–R5＋R6 为 **104/108**。

- [x] [d] 第 6 步已把实际输入安静窗 6.50 s 与报告切点 6.51 s 分开，舞台、caption／ARIA、`numbers.ts`、双语深入讲解和 transcript 一致。独立复算：7 s 时为 701 个 buffer 帧，搜索从 601 开始，输入安静帧 645–654 移到 646–655，`bestOff=45`，报告切点 `(601+45+5)×10 ms = 6.51 s`；9 s 的报告区间余量为 `9.00−6.51=2.49 s`。该 2.49 s 没有被误称为第二 cue 的物理 PCM 长度。
- [x] [d] 第 5 步双语出处已改为实际再次追加首个讲话帧的 `cutter.go:62`；识别失败与后续非原子写盘失败的输出保证仍保持正确边界。`b76620f` 同时删除了前两提交误加的两张 `http:/...png`，`108026c` 只修正评分卡命令记录。
- [ ] [d] 评分卡仍写定点复审前的 **177/180、213/216** 和第 6 步 19/20，应更新为本轮 **178/180、214/216**；其中「ARIA 更新为 6.51／2.49」应改成 ARIA 只给 6.51 和定性余量，2.49 在舞台／深入讲解。双语深入讲解 `:239` 的单点出处 `cutter.go:198` 应改为 return 所在的 `:199`，完整范围 `:179-199` 已正确。
- [ ] [d] 既有第 3／7／8／9 步 R2 各为 1，第 1 步原 #1 动机和 #12 深入讲解缺口仍留；这些不是本轮回归，但继续阻止严格 EVAL 整章完成，不重做已关闭项。

协调人在固定 `108026c4a720b2bfffb5643272df82e47eecd2b9` 快照完成 60 页 `build`、9 步 `readability`、`transcript` 且与 pinned 逐字一致、`deep-check 10`、`zh-check`、英中全章及中文第 6 步 360/390/430 px `mobile`，全部通过。已读取第 6 步英中桌面、390 px 手机、caption 下部和双语深入讲解打开图共 **10 张新 PNG**，6.51／2.49 和索引解释完整可读，未见新增重叠、裁切或出界。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1156-all.wmgnBo/`，代表图 `shots/voxt10/deep-en/file-transcription-en-s6.png`。未跑真实 Voxt、ASR、音频捕获或模型。

### 评分卡复核：Voxt 10 `0058b73`

- [x] [d] 队列项 `0058b73013b964fdda94b1ed270246deb89af39d` 只改评分卡，协调人已对照 `fc24792` 的独立文本、机械门和全章实图证据复核；本证据写入后只删除对应队列行，不把结果记为通过。

- [x] [d] 「失败不留半个文件」已改成识别失败不创建或覆盖输出，识别成功后的非原子写盘失败仍可能截断旧文件或留下部分新文件，与 pinned `transcribe_cli.go:73-100` 一致。这项关闭，不改变分数。
- [ ] [d] 第 6 步报告切点仍需从 `6.50/2.50` 改为 `6.51/2.49`，并分开实际输入安静窗与报告切点；第 5 步出处仍应指到 `cutter.go:62`，第 3／7／8／9 步 R2 也继续返工。
- [ ] [d] 评分卡仍记录旧 **79/90、173/180、209/216** 和整批「待复审」。按 `fc24792` 的最新协调结果改为 R1–R5 **86/90**、原十个非视觉项 **177/180**、静态 R6 **18/18**、原 #4/#5 **36/36**、原十二项 **213/216**，列出当前未决项。

本提交没有教程源码变化，最新分数保持 **86/90、177/180、213/216**。协调人在固定 `0058b73` 快照重跑 60 页 `build`、9 步 `readability` 和 `deep-check 10`，均通过；未重跑无源码变化的 transcript、mobile 或截图，也不沿用作者评分卡推翻上一轮实图证据。未跑真实 Voxt、ASR、音频捕获或模型。

## lane k1：依次修 Omni 13→12→11→14→15

### 已复审：Omni 15 `router-worker-selection`

- [x] [k1] 队列项 `1422caf..bc9e4e8` 已完成独立冷读、pinned 源码、算术、上游对照、机械门和协调截图复审；只删除对应队列行，不把结果记为通过。

结论：**源码事实和算术成立，但有 4 组必修、1 项应修，暂不签内容或视觉完成。** R1–R5 合计 **76/80**；原 #1–#3、#7–#12 合计 **138/144**。R6 和原 #4–#6 未给完整总分，不能记为 12/12、24/24 或零洞。

- [ ] [k1] 第 4 步把 `2xx` 和 `timeout` 直接写成符号，未解释 `2xx = status 200–299`，也没说 timeout 是超过探测期限仍无回应；舞台和双语深入讲解同步补大白话。pinned `health.rs:231-244` 与 `config.rs:299-306` 支持现有健康判断和默认门槛，不需要改机制结论。
- [ ] [k1] 第 7 步用 `reservation`、`terminal event` 循环解释 `RequestLease`，同一步又引入未展开的 `dispatch`、`EOF`、`credit`，中文也有翻译腔。改成「持有活跃数 +1 的凭证，响应结束、出错或取消时收回」，在图上解释 dispatch／EOF；speech batch 的 credit 加权留在已有完整说明的深入讲解，不再给舞台加第二个知识点。
- [ ] [k1] 第 8 步从 B=2、C=1 开始且 A 变成 profile 不匹配，和第 6 步结束时的 2、2、2 之间没有承接；中间还隔着标为 `Fresh request` 的第 7 步。明确标为 `New example · constructed loads`，或准确指回第 6 步的请求并解释候选变化；双语深入讲解同步。
- [ ] [k1] 第 8 步英文脚注首次使用未解释的 `drain`，直接改为 `Next chapter: worker failure and graceful exit.`，与中文一致。
- [ ] [k1] 第 6 步应修：在同一初始顺序 `[A,B,C]` 和负载 `[2,0,0]` 下，点出 round robin 会选 A、least requests 选 B，替换底部较弱的总结，不加新面板。

独立 pinned 核对使用 `sglang-omni@3a31bd72e034db37ce5115a03dd4827b449683be`。direct／classified 路由、单整行 profile 匹配、UNKNOWN 起步及 2／3 默认门槛、recency 轮换、least requests 并列处理、租约恰好释放一次、无跨 worker 中途重试均与源码一致。第 6 步四行独立重算为 `[2,0,0]→B→[2,1,0]→C→[2,1,1]→B→[2,2,1]→C→[2,2,2]`，与组件、双语深入讲解和 `numbers.ts` 一致；第 8 步是衔接缺失，不是数字算错。

上游 `ca3ed92` 没有同章，采用 `OneRequest.svelte` 的请求链和 `Scheduler.svelte` 的同状态策略对照作标尺。第 1→2→3 和 5→6→7 的推进成立，第 8 步缺例子标识；第 6 步补上两种策略的不同选择即可形成直接对照，不重写上一步。

协调轮在干净归档跑过 `build`（60 页）、8 步 `readability`、`deep-check 15`、`zh-check`、英中 360/390/430 px `mobile` 和 `transcript`，全部通过；重生成 transcript 与 pinned 文件逐字一致。证据在 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-0933/`。协调人已读取英中桌面和 390 px 手机共 32 张舞台图，以及英中第 1、4、7、8 步共 8 张深入讲解打开图；未见新增文字重叠或出界，实图直接确认上述术语、租约和例子衔接问题。未检查全部动画相位和其余深入讲解图，未跑真实 router、模型、GPU benchmark 或故障注入，R6 与最终视觉项不作满分结论。

### 修复复审：Omni 15 `6fb3c27…31c5e08`

- [x] [k1] 队列项 `6fb3c27dc773449149b9573d0796d1f8e3e24eb8`、`53fc3cae5430ce7111dc168555539df7f53c3f3e`、`6222556ffcdcc6cde28b846b5deeb13025d5fdef`、`6e37970d1878ff337e73a3a71177f22bcfdd8ca5`、`189e02b2442250bda3b6c34fda6ee47a6888e137`、`31c5e08c759fa1d5c7feaac27006bc1ac00777ea` 已完成独立冷读、pinned 源码、上游对照、机械门和新截图复审；本证据写入后只删除这六提交，不把销项记为完整 EVAL 通过。

结论：**五组内容返工全部关闭，内容与已读静态视图 GO；完整 EVAL 仍 NO-GO，因为八步都没有机制动画。** R1–R5 **80/80**，原十个非视觉项 **160/160**，静态场景 R6 **16/16**，静态原 #4/#5 **32/32**，原十二项合计 **192/192**；按 EVAL §6，机制 R6 为 **0/16**。静态场景分与机制动画分分开记录。

- [x] [k1] 第 4 步已在舞台和双语深入讲解解释 `2xx = HTTP status 200–299`，并把其他状态、传输错误和超过探测期限的 timeout 都归入失败；默认连续 2 次成功／3 次失败的门槛未改错。
- [x] [k1] 第 6 步在同一 `[A,B,C]`、`[2,0,0]` 下直接给出 round robin → A、least requests → B；四行独立重算仍为 B、C、B、C，未把并列规则写反。
- [x] [k1] 第 7 步把 RequestLease 写成持有活跃数 +1 的凭证，响应结束、出错或取消时收回；dispatch／EOF 有大白话，响应头不提前释放，credit 加权没有塞进舞台。
- [x] [k1] 第 8 步明确 `New example · constructed loads`，不再冒充承接第 6 步最终负载或第 7 步新请求；英文脚注已改为 `worker failure and graceful exit`，首次出现的 drain 已移除。
- [ ] [k1] 组件仍只有响应式 `matchMedia`，没有 phase、tween、timer 或 RAF。八步须分别用本步对象和数字补机制动画，并实际读取相位图；本轮静态 GO 不能撤销这个硬门。
- [ ] [k1] 评分卡仍把原 #4–#6 写成「未全评」、非视觉项记为 **144/144**。按本轮独立结果同步为 **80/80、160/160、16/16、32/32、192/192**，同时保留机制 R6 **0/16** 和完整 EVAL NO-GO。

上游 `ca3ed92:src/components/viz/OneRequest.svelte` 和 `Scheduler.svelte` 均以 phase／timer 演示请求链与同状态策略选择；本章厚度为 **1955 词**，与上游 `06-scheduler` **1711 词**、`09-one-request` **1633 词**相当，差距在机制动画而不在 transcript 字数。上游没有同章 router-worker-selection 教程，不虚构额外对照。

协调人在固定 `31c5e08c759fa1d5c7feaac27006bc1ac00777ea` 快照完成 60 页 `build`、8 步 `readability`、`deep-check 15`、pinned-identical `transcript`、英中全章 360/390/430 px `mobile`、中文第 4／6／7／8 步字号门和 `zh-check`，全部通过。已读取第 4／6／7／8 步英中桌面 8 张及第 6／8 步英中 390 px 手机 4 张，共 **12 张新 PNG**；结合上一轮已读的未改步骤与深入讲解图，未见新增重叠、裁切或出界。首次固定 9334 端口连到其他任务的 Chrome，该次 transcript 已终止并作废；只在评审副本加入独立 `CDP_PORT`、本地 Vite cache 和 `fs.allow` 后顺序重跑，不改教程源码。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-omni15-31c.ftMJ8c/`，代表图 `.bot/out/coord/shots/en/s6.png`。未跑真实 router、模型、GPU benchmark 或故障注入。

### 动画增量复审：Omni 15 `728833f…b010323`

- [x] [k1] 队列项 `728833f3068ffc8cc2230e360245c9f1dea002e1`、`03d53fd307cef184fb7b1ec166b8a7d3cd0eb4b8`、`76e7b765c9b2f561042dc15e0aafbc89f4f377c6`、`c39f3ce93a0492753d4a3851638b0f4288bb58e1`、`b92a01ce671e80a226626a9a56175fec5e4dc704`、`b01032376e79f2c949192ba14483f6c2de2d4b3b` 已按 oldest-first 完成独立源码、协调机械门和真实相位图复审；本证据写入后只删除这六项，后续 `a1e1736`、`2849014` 不继承本 verdict。

结论：**前六步动画有实质推进，但第 1、6 步仍主要是结果导读，第 7、8 步没有可见机制动画；完整 EVAL NO-GO。** 内容与已读静态视图维持 **80/80、160/160、32/32、192/192**，静态场景 R6 **16/16**；按 EVAL §6，机制 R6 **10/16**，逐步 **1、2、2、2、2、1、0、0**。静态分不抵销机制硬门。

- [x] [k1] 第 2 步 direct／classified、第 3 步整行 profile 匹配、第 4 步连续 2 次成功／3 次失败阈值、第 5 步 A→B→C 轮换均有本步对象或路径的相位推进；pinned 数值和事实未发现回退。
- [ ] [k1] 第 1 步七个时点始终保留三条请求和最终过滤结果，主要高亮过滤结果，没有展示兼容性条件怎样逐条排除候选；第 6 步虽依次给出四次选择，但仍只聚焦结果，未演示 recency、least-requests 并列处理及每次选择后的 active 数更新，故各 **1/2**。
- [ ] [k1] 第 7、8 步即使 RAF 和循环条运行，七个时点的舞台对象、数值与路径均不变：第 7 步未演示 RequestLease 的选择、发送、响应头不释放、EOF／error／cancel 释放及 active 计数；第 8 步未演示选 C、部分响应、RESET、停止且不在健康 B 上重试。两步各 **0/2**，后续增量须单独跑门和读图。
- [ ] [k1] 评分卡应同步本次 **10/16** 和逐步分，不得把 RAF、循环条或后续作者自评当成本快照的动画通过；内容／静态旧分可保留，完整 EVAL 仍为 NO-GO。

固定 `b01032376e79f2c949192ba14483f6c2de2d4b3b` 快照通过 60 页 build、8 步 readability、deep-check 15、英中全章 360/390/430 px mobile、中文逐步字号门和 zh-check；在正确的 pinned 4399 服务重跑 transcript 后与 pinned 逐字一致，早前误连 4394 旧服务的结果作废。协调人实际读取 **56 张**英文桌面相位 PNG 合成的八张 contact sheet，覆盖八步各七个时点；第 7／8 步接触表直接证明无可见机制变化，其余所读图未见新增重叠、裁切或出界。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-omni15-b010.fXZ63g/`，代表图 `.bot/out/coord/shots/en-phase-sheets/s8.jpg`。未跑真实 router、模型、GPU benchmark、故障注入或 reduced-motion 动态切换。

### 动画增量复审：Omni 15 `a1e1736…2849014`

- [x] [k1] 队列项 `a1e1736f92c9b6c27de9b58c39b31451c2402d20`、`2849014a7721fa482a25c759adf8b326269c1382` 已按 oldest-first 完成独立 pinned 源码、协调机械门和英中全部相位实图复审；本证据写入后只删除这两项，不把销项记为完整 EVAL 通过。

结论：**第 7、8 步已补上本步对象和数字的机制推进；第 1、6 步仍各缺一层机制表达，评分卡严重过期，完整 EVAL NO-GO。** 内容 R1–R5 **80/80**、原十个非视觉项 **160/160**、静态场景 R6 **16/16**、静态原 #4/#5 **32/32**、原十二项 **192/192** 维持；机制 R6 从 `b010323` 的 **10/16** 升为 **14/16**，逐步 **1、2、2、2、2、1、2、2**。静态场景分不替代机制动画硬门。

- [x] [k1] 第 7 步依次推进 SELECT、UPLOAD、HEADERS、RELEASE，直接显示 `active = 0 → 1`、响应头仍为 1、退出时 `1 → 0`；第 8 步依次显示选择 C、活跃数变 2、`200 OK` 和 `data: one`、连接 RESET、停止且不在健康 B 上重试。英文桌面和中文手机相位图均与各自深入讲解使用同一组对象和数字，两步各 **2/2**。
- [ ] [k1] 第 1 步仍只出现通往 B 的箭头和高亮，没有演示兼容性条件怎样排除 A；第 6 步仍逐行聚焦已经写好的选择结果，未把 recency、并列处理和每次选择后的 active 更新连成可见过程。两步各 **1/2**，不能用后续第 7／8 步的 lease 动画补记。
- [ ] [k1] 评分卡仍写「组件只有响应式 matchMedia、没有 phase／timer／RAF」「机制 R6 **0/16**」「本轮没有新增动画」，并保留 **144/144（待复审）** 和「原 #4–#6 未全评」。按本次独立结果同步为 **80/80、160/160、16/16、32/32、192/192**，机制 **14/16** 及逐步分，保留第 1／6 步和完整 EVAL 未决项。

固定 `2849014a7721fa482a25c759adf8b326269c1382` 快照通过 60 页 build、8 步 readability、`deep-check 15`、pinned-identical transcript、英中全章 360/390/430 px mobile、中文第 7／8 步字号门、zh-check 和 `git diff --check b010323..2849014`。本章 transcript 为 **1971 词**，仍厚于上游 scheduler **1711 词**和 one-request **1633 词**；上游没有同章 router-worker-selection，当前差距是第 1／6 步动画和 stale 记录，不是厚度。

协调人实际读取英文桌面 **40 张**和中文手机 **40 张**相位 PNG，组成并逐步读完 **18 张接触表**，覆盖八步全部真实 phase；未见新增重叠、裁切或横向出界。首次全量 capture 在英文第 6 步后遇到 unsettled await，分步恢复又在中文第 6 步最后一次截图超时；最终仅在评审 harness 增加 `STEP`／`MODE` 过滤，以每次不超过五张的新浏览器完成余下 21 张，未改教程源码。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-omni15-284.LQOanF/`，代表图 `.bot/out/coord/shots/en-phase-sheets/s8.jpg`。未跑真实 router、模型、GPU benchmark、故障注入或 reduced-motion 动态切换测试。

### 英文手机修复与记录复审：Omni 15 `24338ba`、`fa4112c`、`3d571f5`

- [x] [k1] 三个提交已按 oldest-first 完成 pinned diff、记录一致性、固定 `3d571f5` 机械门和英文手机实图复审；本证据写入后只删除这三项，不以作者 **16/16** 或销项替代协调 verdict。

结论：`24338ba` 的英文手机收尾修复 **GO**；`fa4112c` 的 Omni 15 记录 **NO-GO**；`3d571f5` 对 Omni 11／13／14 的记录同步 **GO**，但 Omni 15 仍沿用错误分数。最新内容与静态分维持 **80/80、160/160、192/192**，机制 R6 维持 **14/16**，逐步 **1、2、2、2、2、1、2、2**；完整 EVAL **NO-GO**。

- [x] [k1] `24338ba` 只把英文手机第 8 步第二行从固定中文改为 `When do later requests avoid C?`，中文文案不变。协调人实际读取该步五相位接触表及页面底部 `en-phone-s8-bottom.png`，两行英文均完整，无新增重叠、裁切或横向出界。本提交没有动画逻辑变化，不据此重评其他相位。
- [ ] [k1] `fa4112c` 把八步作者源码／DOM 结果写成机制 **16/16（待协调读图）**，逐步也全部写 2 分；这不能覆盖 `2849014` 已读实图判定的第 1、6 步各 **1/2**。第 1 步仍只显示 B 的接收路径，没有逐步排除不兼容 A；第 6 步仍逐行聚焦结果，未把 recency、并列处理和 active 更新连成机制过程。评分卡须回到协调 **14/16**，保留完整 EVAL NO-GO。
- [x] [k1] `3d571f5` 对 Omni 11 的 **80/80、160/160、16/16、32/32、192/192**、Omni 13 的内容／静态 **80/80、160/160、32/32、192/192** 和 Omni 14 的 **16/16、192/192、complete-under-EVAL** 均与现有协调证据一致；它没有重做 Omni 13 的完整动画 R6，边界保留正确。
- [ ] [k1] `3d571f5` 的仓库 progress 仍写 Omni 15 机制 **16/16（源码+DOM，待协调读图）**。协调读图现已完成，应同步为 **14/16** 和第 1／6 步未决项；不得保持作者待审满分，也不记 `complete-under-EVAL`。

固定 `3d571f590cf2ffd7d35b8742428bb27106e88a21` 评审副本通过 60 页 `build`、8 步 `readability`、`deep-check 15`、pinned-identical `transcript`、英中全章 360/390/430 px `mobile`、`zh-check` 和 `2849014..3d571f5` 的 `git diff --check`。后两项只改记录，未另跑无教程变化的门。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-latest-3d.2lLWlK/`，代表图 `.bot/out/coord/shots/en-phone-phase-sheets/s8.jpg` 与 `.bot/out/coord/shots/en-phone-s8-bottom.png`。未跑真实 router、模型、GPU benchmark、故障注入或 reduced-motion 动态切换测试。

### 记录复核：Omni 15 `78e172c`

- [x] [k1] `78e172cf7fa1f2d74d6902158ba7d95be6ad0e22` 已按 pinned parent diff 和既有协调实图证据复核；本提交只改报告、仓库 progress 和 Omni 15 评分卡，没有教程或 transcript 变更，不重复跑教程机械门。

结论：**记录 NO-GO，教程分数不变。** 内容与静态视图仍为 **80/80、160/160、192/192**，协调机制 R6 仍为 **14/16**，逐步 **1、2、2、2、2、1、2、2**；完整 EVAL NO-GO。`78e172c^..78e172c` 的 `git diff --check` 通过。

- [ ] [k1] 仓库 progress 把协调机制分改成 `6fb3c27…31c5e08` 的历史 **0/16**，跳过 `2849014` 已读完英中 80 张相位图后的 **14/16**。评分卡 `:11-27` 也仍把作者源码／DOM 的八步全 2 放在「本轮机制」栏，并称协调读图仍待，没有呈现已经完成的协调 verdict。将协调 **14/16** 与作者自评分列，逐步保留第 1／6 步各 **1/2**，不得回到历史 0 分或作者满分。
- [ ] [k1] 第 1 步仍只出现 B 的接收路径，没有逐相排除 A；第 6 步仍只聚焦已写好的选择结果，没有展示 recency、并列处理和 active 更新。本提交没有改组件，两个返工项继续开放，报告所称「只剩协调读图」不成立。

上游对照仍为 `StreamingAudio.svelte:78-113` 的输入驱动 held phases；本记录提交没有缩小第 1／6 步差距。本轮未重读作者新拍的 56 张图，因为教程源码未变；未跑真实 router、模型、GPU benchmark、故障注入或 reduced-motion 动态切换测试。

### 定点返工复审：Omni 15 `ed092b5`、`e128beb`、`8c8ccfa`

- [x] [k1] 三个教程提交已按 pinned parent diff、逐相 DOM、真实截图和默认 transcript 独立复验；最终核销 ref 为 `cfae02a847fcef1c9e60798ef39e1e42feecd121`。
- [x] [k1] `cfae02a` 的双语 deep 改动只拆分 Step 1／6 长句，未改变候选排除、active 或 recency 事实；最终快照的 `deep-check 15`、8 步 `readability` 和 `45a9670..cfae02a` 的 `git diff --check` 已通过。该提交的评分卡仍写协调 **14/16**，报告也保留 Omni 11／13／14 的旧满分记录，均不能覆盖本节的独立 **16/16** 和全书 NO-GO；下轮记录须同步，不重跑已通过的教程机制。

结论：**Step 1／6 的两个机制扣分关闭，机制 R6 从 14/16 升为 16/16，八步均 2/2；完整 EVAL 仍 NO-GO。** 内容与已读静态视图维持 **80/80、160/160、192/192**。Step 8 的 RESET 后 lease 释放、桌面小字、ServiceClass／固定 owner／session capacity 和 15→16／17 断链继续开放，Omni-19 只关闭 Step 6 最终负载这一半。

- [x] [k1] `ed092b5` 的 Step 1 起态显示 **2 candidates**，随后依次显示 A `image input ✗ → removed`、候选数变 1、B `image input ✓ → accepted` 和 dispatch 路径。协调人读取 0–3 相四张桌面图，DOM 均属于 `01 / 08`、final phase 3，可见 SVG 最小字号为 **10 CSS px**。`8c8ccfa` 把手机 dispatch 从旧 A 箭头改为绕到 B；协调人另读中文 390 px 末相实图，箭头确实进入 B，不改变开放 finding 数。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-omni15-90ea3e9/.bot/out/coord/`、`/Users/shuohuang/code/hmz-work/ls-k1-1126-152000/.bot/out/omni15-k1-step1/zh-phone-p3.png`。
- [x] [k1] `e128beb` 的 Step 6 从 `recency [A,B,C] · active [2,0,0]` 起，按选择、更新两个相位演示 B→C→B→C；并列时按 recency 选择，末行显示 C `1→2`，最终负载为 `[2,2,2]`。协调人读取 0、1、2、7、8、9 相实图并核对全部十相 DOM，可见 SVG 最小字号为 **10 CSS px**。证据：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-omni15-e128beb/.bot/out/coord/omni15-s6-p9.png`。
- [ ] [k1] Step 8 仍只显示 RESET、停止且不在健康 B 上重试，没有把 C 的 active 从 2 降为 1；不得因 Step 6 已闭合而删除整个 Omni-19。评分卡和仓库 progress 也应把协调机制分同步为 **16/16**，同时保留上述整章 NO-GO 项，不再写历史 0/16 或「协调读图待完成」。

固定 `e128beb` 快照通过 60 页 `build`、8 步 `readability`、`deep-check 15`、`zh-check`、英中全章 360/390/430 px `mobile`；默认 transcript 连续生成两次均与 pinned 逐字一致，三份 SHA-256 均为 `503d4116…4f44a6e4ae`。未跑真实 router、模型、GPU benchmark、故障注入或 reduced-motion 动态切换测试。

### 已复审：Omni 14 `slow-reader-backpressure`

- [x] [k1] 初审队列项 `6ded516` 至 `208cea2` 的 11 个提交已完成独立冷读、pinned 源码、上游对照、机械门和协调截图复审；只删除对应队列行，不把结果记为通过。

初审曾发现 2 个源码事实错误、3 个冷读缺口，R1–R5 **75/80**、非视觉原项 **156/160**。这些旧分只作历史基线，最新结果见下节。

### 修复复审：Omni 14 `5e92976…6e190ef`

- [x] [k1] 源码提交 `5e92976`、`76b0599`、`1b016aa`、`b4c7160` 和记录提交 `6e190ef` 已完成独立冷读、pinned 源码、协调机械门、真实截图及记录一致性复审；本证据写入后删除对应队列行，不把销项当作完整 EVAL 通过。

结论：**五组内容返工全部关闭，内容与已读静态视图 GO；完整 EVAL 仍 NO-GO，因为八步都没有机制动画。** R1–R5 **80/80**，原十个非视觉项 **160/160**，静态原 #4/#5 **32/32**，原十二项合计 **192/192**；按 `EVAL.md` 第 6 节，机制 R6 为 **0/16**。静态图可读不能代替动画硬门。

- [x] [k1] 第 1、2 步已区分 internal 24 kHz float32 队列 payload 与 mono 16-bit HTTP 输出，说明 socket buffering 不属于 coordinator 账本；第 1 步已补生成快于播放的慢读动机及第 8 章先修链接。
- [x] [k1] 第 7 步已把首音前 JSON 503 限定到 HTTP SSE 和 raw audio，区分 SSE 开始后的 error event 与 raw 响应提前结束；WebSocket 完成路径不越界展开，admission 也明确不是因这个 backlog cap 拒绝请求。
- [x] [k1] 第 8 步已分开 queue／future／backlog 清理与 stream ID 所有权：abort transport 失败可留下 request work record，成功 abort、已完成 ownership 或后续恢复才释放剩余 ID，不重复扣减已归零的 audio。
- [x] [k1] `d1a9278…cbdb0f5` 已给全部八步加入由 RAF 驱动的 held phases；协调逐相位实图确认第 2–5、7、8 步用本步对象和数字演示机制，第 1、6 步各有下述一处表达未决。不能再使用「组件只有响应式 `matchMedia`」的旧描述，也不能把有 phase 直接记成八步满分。
- [ ] [k1] 评分卡仍保留送审前 **75/80、156/160** 和 coordinator-pending 边界。协调复审后应更新为 **80/80、160/160、32/32、192/192**，并记录 `cbdb0f5` 的机制 R6 **14/16**、第 1／6 步未决和完整 EVAL NO-GO，不再写「完整 R6 待评」或「本轮未新增动画」。

独立复核使用 pinned `sglang-omni@9725235249df851281d4dc62a04b2d34b02ac0fe`，确认五组修复在组件、caption／ARIA、MDX、双语深入讲解和 transcript 中一致，未发现新的文本阻塞项。上游 `ca3ed92:src/components/viz/StreamingAudio.svelte` 用 held phases、`LoopProgress` 和 `requestAnimationFrame` 演示机制，`transcript/20-streaming-audio.md` 提供播放连续性背景；Omni 14 的静态舞台尚未达到这个动画标尺。上游没有同章 backpressure 教程，未虚构额外对照。

协调人在固定 `1b016aa` 快照完成 60 页 `build`、pinned-identical `transcript`、8 步 `readability`、`deep-check 14`、`zh-check`、英中 360/390/430 px `mobile`，全部通过，并逐一读取 **40 张**英中八步桌面／手机及第 1／2／7／8 步深入讲解 PNG。随后在固定 `b4c7160` 快照再次通过 60 页 `build`、pinned-identical `transcript`、第 7／8 步 `readability`、这两步英中三种宽度 `mobile`、`deep-check 14` 和 `zh-check`，并读取这两步英中桌面、手机、深入讲解共 **12 张新 PNG**；未见新增重叠、裁切或横向出界。初次 `b4c7160` 语言和小字号门失败由评审副本共享 Vite cache／`fs.allow` 导致岛屿未 hydration；仅修正测试 harness 的本地 cache 和允许目录后复跑全过，不改教程源码，也不把它记成教程回归。证据目录分别为 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1217-all.J474ip/` 和 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1223-omni14-b4.2INlRd/`，代表图 `shots/omni14/zh-phone/s8.png`。未跑真实 SSE／WebSocket／raw-PCM 连接、模型、GPU、音频质量或完整动画测试。

### 动画增量复审：Omni 14 `6b2e42a`

- [x] [k1] 队列项 `6b2e42a6f3faeb842bbf9e19230893d5505a1356` 已完成独立冷读、pinned 源码、上游对照、协调机械门和真实相位截图复审；本证据写入后只删除对应队列行，不把销项记为通过。后续 `d1a9278…cbdb0f5` 另行排队，不混入本快照 verdict。

结论：**第 1 步开始演示交付积压，但开场状态自相矛盾，其余七步只有循环进度条；完整 EVAL 仍 NO-GO。** 既有内容 R1–R5 **80/80**、非视觉原项 **160/160**、静态原 #4/#5 **32/32**、原十二项 **192/192** 不变；机制 R6 暂记 **1/16**，第 1 步 **1/2**、第 2–8 步各 **0/2**。静态场景分与 EVAL §6 继续分开。

- [ ] [k1] 第 1 步每轮开场同时显示整条 **10 s** 蓝色等待条和「4 s 已读／6 s 等待」卡片。`6b2e42a` 已复现；后续 `cbdb0f5` 的 pinned `SlowReaderBackpressure.svelte:120-122,132-150` 仍在 `phase < 1` 时令 `readW=0`、`queueW=10×unitW`，蓝色又定义为等待声音，英文和中文手机新相位图继续复现。开场先显示中性 10 s 生成结果，或让卡片随 phase 一起变化，再进入 4＋6 的拆分。
- [x] [k1] `6b2e42a` 只有第 1 步读取 `phase`，第 2–8 步没有本步机制动画，却对八步绘制 `LoopProgress`。`d1a9278…cbdb0f5` 已逐步补齐真实机制 phase；所有场景现在都有动画，`:410` 的进度条不再给静态场景冒充动画，这项关闭。第 1、6 步表达分另计。
- [ ] [k1] 重生成 `transcript/omni/14-slow-reader-backpressure.md`。`6b2e42a` 重跑后有八处 `+ loops`；`cbdb0f5` 未改 transcript，固定快照再次重跑仍有相同 **8 行**差异。`LoopProgress.svelte:8-13` 的文字会被 `scripts/transcript.mjs:96-110` 收集，`aria-hidden` 不排除它。
- [ ] [k1] 评分卡在 `cbdb0f5` 仍写送审前 **75/80、156/160**、「协调复评仍待」及「组件只有响应式 `matchMedia`」。按已审内容 **80/80、160/160、192/192**、最新机制 **14/16** 和第 1／6 步未决项更新，不能提前写八步动画完成。

协调人在固定 `6b2e42a6f3faeb842bbf9e19230893d5505a1356` 快照完成 60 页 `build`、第 1 步 `readability`、`deep-check 14`、`zh-check` 和英中 360/390/430 px `mobile`，均通过。首次 `transcript` 因固定端口启动器连到其他 Chrome 而卡住，已终止该协调进程并作废；使用同一 pinned 快照和 4378 服务顺序重跑后完成 8 步，确认上述 8 行生成差异。已读取英文第 1 步五个时点、中文手机第 1 步两个时点、英中第 2–8 步桌面／手机各七张及一张 `zh-check` 图，共 **22 张新 PNG**；进度条未造成新增重叠或出界，开场实图直接显示上述状态矛盾。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1247-omni14-6b.5nm4VT/`，代表图 `shots/phase-en/p0/s1.png`。未跑真实 SSE／WebSocket／raw-PCM 连接、模型、GPU、音频质量或 reduced-motion 动态切换测试。

### 动画增量复审：Omni 14 `d1a9278…cbdb0f5`

- [x] [k1] 队列项 `d1a927839eb26d4809cb653700cd5f5dc851be9a bf806e5619961878c53810324aee818adb489ce5 b5dbc7f7c10a728892c738dab84e1af0d11477ea 107382f7033ada1c327010336862acea10bdb29a 8d30c2425b2f2739beb6fc47b1c8d096c2958753 7078a9bc54304ebf52aa1ef81c18cdca57719e58 cbdb0f598d1efd4c7ddf2b50cc8d21f943141a76` 已完成独立冷读、pinned 源码、上游对照、协调机械门和全部相位实图复审；本证据写入后只删除这七提交的队列行，不把销项记为通过。

结论：**第 2–5、7、8 步已补真实机制动画，第 1 步旧矛盾和第 6 步失败态表达仍需返工，完整 EVAL NO-GO。** 既有内容 R1–R5 **80/80**、非视觉原项 **160/160**、静态原 #4/#5 **32/32**、原十二项 **192/192** 不变；机制 R6 为 **14/16**，逐步是 **1、2、2、2、2、1、2、2**。这个分数替代 `6b2e42a` 的 **1/16** 快照分，不回溯改写历史证据。上述七提交只改 `SlowReaderBackpressure.svelte`，共 **76 行新增、51 行删除**；transcript 和评分卡的未决项沿用上节，不重复计成新回归。

- [ ] [k1] 第 6 步在 phase 1／3 把顶部输入框改成橙色失败态后，仍写 **12 B queued audio／12 B 排队声音**，下方再出现 cap failure 和条件中止（pinned `SlowReaderBackpressure.svelte:314-328`）。桌面 phase 4 和中文手机实图都能看到两个橙色「12 B 排队声音」；第 8 步则明确上限失败后为 `0 B audio`（`:394-400`）。顶部框若表示失败前输入，就标注 `before failure` 并保持输入色，或在失败后改成 `12 B → 0 B`，避免读者把橙色当前态理解为仍有 12 B 排队。保留现有「生成仍在运行才 abort」的两路径相位。
- [x] [k1] 第 2 步依次计入 Stream A 6 B、Stream B 10 B，再突出共享总量 `6 + 10 = 16 B`；第 3 步分开读取归零与生成不归零；第 4 步先新增 4 B 越限，再淘汰最久空闲的 4 B 流；第 5 步依次淘汰 2 B、4 B，总量 `16 → 14 → 10 B`；第 7 步依次出现 SSE/WebSocket error 与 raw 提前结束；第 8 步分开两种清理及各自 ID 保留条件。桌面和中文手机全部 phase 与各自深入讲解数字一致，这六步各 **2/2**。

上游 `ca3ed92:src/components/viz/StreamingAudio.svelte:83-108,397` 用 held phases、RAF、rest，并仅在 `ANIM[cur.scene]` 的场景显示 `LoopProgress`。Omni 14 在 `cbdb0f5:89-108` 已有等效逐场景时间和 rest，八步又都有动画，因此 `:410` 无条件画进度条在此章语义一致；剩余差距是第 1／6 步状态表达，不再是静态场景冒充动画。上游没有同章 backpressure 教程，未虚构额外对照。

协调人在固定 `cbdb0f598d1efd4c7ddf2b50cc8d21f943141a76` 快照完成 60 页 `build`、8 步 `readability`、`deep-check 14`、`zh-check` 和英中 360/390/430 px `mobile`，全部通过。默认 `transcript` 重跑完成 8 步，落盘 diff 确认为八处 `+ loops`，不能沿用命令摘要曾误报的无差异。已读取英文桌面 **34 张**、中文手机 **34 张**全部相位图（逐步组成 16 张接触表）及 `zh-check` **2 张**，共 **70 张新 PNG**；未见新增重叠、裁切或横向出界。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1256-omni14-cbdb.Fx0H3l/`，代表图 `shots/phase-en/p0/s1.png`，第 6 步终态图 `shots/phase-en/p4/s6.png`。未跑真实 SSE／WebSocket／raw-PCM 连接、模型、GPU、音频质量或 reduced-motion 动态切换测试。

### 修复复审：Omni 14 `58c960c…955e518`

- [x] [k1] 队列项 `58c960cf544ae1e41284203bb13aa80b8229f775`、`03f9b8ddb5e1ec1509330aa68cfe0a17d50486ef`、`955e518d7a9b1559aa994ca3d330614185a8a36d` 已完成独立冷读、pinned 源码、上游对照、协调机械门和新相位实图复审；本证据写入后只删除这三提交及重复队列中的相同项，不把销项记为通过。后续 `6fb3c27…31c5e08` 另行评审。

结论：**第 1 步相位和 transcript 已关闭，第 6 步失败态表达与评分卡仍未通过，完整 EVAL NO-GO。** 内容 R1–R5 **80/80**、非视觉原项 **160/160**、静态原 #4/#5 **32/32**、原十二项 **192/192** 不变；机制 R6 从 `cbdb0f5` 的 **14/16** 升为 **15/16**，逐步为 **2、2、2、2、2、1、2、2**。这个分数只替代最新快照分，不回溯改写历史证据。

- [x] [k1] `58c960c` 已让第 1 步开场卡片与整条 10 s 等待条同为 `10 s still queued／0 s taken`，phase 1 再变为 `6 s／4 s`，标签和公式分别延迟到 phase 2／3。英中桌面／手机的新实图一致，不再出现开场数字自相矛盾或标签早于条形图。
- [x] [k1] `03f9b8d` 已提交八行 `loops`；协调人在可 hydration 的固定快照重生成 transcript，与 pinned 文件逐字一致。
- [ ] [k1] 第 6 步顶部输入框变橙后仍写 **12 B queued audio／12 B 排队声音**，下框同时写 cap failure；`955e518` 没改这段源码。按 `cbdb0f5` 已记录的修法标清失败前输入或改为 `12 B → 0 B`，保留条件中止两路径，因此本步机制 R6 仍为 **1/2**。
- [ ] [k1] `955e518` 的评分卡仍保留协调机制 R6 **0/16** 旧列，并把本轮 **16/16** 写成源码和 DOM 证据支持。应记录协调最新 **15/16**、第 6 步一个未决项，保留内容／静态 **192/192**；DOM 检查不能代替已读实图，也不能把作者待复审分当协调 verdict。

上游 `ca3ed92:src/components/viz/StreamingAudio.svelte` 的 held phases、RAF 和 LoopProgress 标尺不变；本章第 1 步现已形成等效状态推进，剩余差距仍是第 6 步当前态／失败前输入没有分清。上游没有同章 backpressure 教程。

协调人在固定 `955e518d7a9b1559aa994ca3d330614185a8a36d` 快照完成 60 页 `build`、8 步 `readability`、`deep-check 14`，随后在评审副本仅补 Vite `fs.allow` 和本地 cache 后，通过 pinned-identical `transcript`、英中全章 360/390/430 px `mobile`、中文第 1 步字号门和 `zh-check`。早期共享 `node_modules` 被 `fs.allow` 拒绝造成 SSR-only，相关相位图和 transcript 失败全部作废，未记成教程回归。已读取第 1 步英中四个相位、第 6 步英中两个相位共 **12 张新 PNG**；未见新增重叠、裁切或出界，第 6 步问题由终态实图直接确认。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-omni14-955.oAbv6b/`，代表图 `.bot/out/coord/shots/zh-s6-p4.png`。未重读其余六步未改相位，未跑真实 SSE／WebSocket／raw-PCM 连接、模型、GPU、音频质量或 reduced-motion 动态切换测试。

### 修复复审：Omni 14 `bfc6517…0f4cba0`

- [x] [k1] 队列项 `bfc6517bad3411d3555cf1de8cc8097d761d8fdc`、`0f4cba06c519d773773880bfaf93a018542bcc1b` 已完成独立冷读、pinned 源码、上游对照、机械门、新相位实图和记录一致性复审；本证据写入后删除这两个队列项，不把销项本身记为 GO。

结论：**第 6 步失败态修复通过，机制 R6 升为 16/16；教程内容、已读静态视图和八步机制动画均达到本轮分数要求，但完整 EVAL 仍因记录回退而 NO-GO。** 内容 R1–R5 **80/80**、原十个非视觉项 **160/160**、静态场景 R6 **16/16**、静态原 #4/#5 **32/32**、原十二项 **192/192** 不变；机制 R6 从 `955e518` 的 **15/16** 升为 **16/16**，八步均为 **2/2**。

- [x] [k1] `bfc6517` 已把第 6 步失败后的橙色输入框改为 `12 B → 0 B`，双语深入讲解同步为从 12 B 开始、随后清零，transcript 与 pinned 重生成逐字一致。实图确认左侧面板先失败并清零、再 abort，右侧随后失败并清零、显示没有生成器可中止；不再把失败当前态误读成仍有 12 B 排队。
- [ ] [k1] `0f4cba0` 的评分卡与 `memory/progress.md` 仍把「协调 R6」写成 `cbdb0f5` 的 **14/16**，跳过 `955e518` 已确认的 **15/16**。历史 14 分可以保留，但必须明确最新协调基线为 **15/16**，并在本轮复审后同步 **16/16**、八步全 2 分；不能停在「源码／DOM 16/16 待复审」。记录同步前不记 `complete-under-EVAL`。

上游 `ca3ed92:src/components/viz/StreamingAudio.svelte` 的 held phases、RAF、rest 和 LoopProgress 标尺不变；本章现在八步均用本步对象和数字推进，上一轮第 1 步与本轮第 6 步的表达缺口均已关闭。上游没有同章 backpressure 教程，未虚构额外对照。

协调人在固定 `0f4cba06c519d773773880bfaf93a018542bcc1b` 快照完成 60 页 `build`、8 步 `readability`、`deep-check 14`、pinned-identical `transcript`、英中全章 360/390/430 px `mobile`、中文第 1／6 步字号门和 `zh-check`，全部通过。已读取英文第 6 步五个相位及中文手机第 1／2／4 相位，共 **8 张新 PNG**；未见新增重叠、裁切或出界，失败态由实图直接确认。评审副本只补独立 `CDP_PORT`、本地 Vite cache 和 `fs.allow`，不改教程源码。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-omni14-0f4.WHQpnJ/`，代表图 `.bot/out/coord/shots/en-p3/s6.png`。未重读其余六步未改相位，未跑真实 SSE／WebSocket／raw-PCM 连接、模型、GPU、音频质量或 reduced-motion 动态切换测试。

### 记录同步复核：Omni 14 `e0c915f`

- [x] [k1] `e0c915f3ebde37d045ae21c591042c42165dd786` 已逐行对照 `955e518`、`0f4cba0` 的协调证据；本证据写入后只删除对应队列项。

结论：**记录同步 GO，本章达到本轮完整 EVAL 分数要求。** 评分卡保留 `cbdb0f5` 的历史 **14/16**，明确 `58c960c…955e518` 为 **15/16**、`bfc6517…0f4cba0` 为 **16/16**；八步逐步 R6 均为 **2/2**，合计与 R1–R5 **80/80**、非视觉原项 **160/160**、静态原 #4/#5 **32/32**、原十二项 **192/192** 一致。仓库 progress 同步相同分数和 `complete-under-EVAL`，主人最终验收边界保留。本提交只改评分卡和 progress，不重跑教程门，不重读既有相位图；未跑真实连接、模型或 GPU benchmark。

### 已复审：Omni 10 `vocoder-optimization`

复审提交：`6cc55ed` 至 `2d8caaa` 共 10 个。结论：**2 个源码事实洞，暂不签内容完成。** R1–R5 均为 10/10；R6、原 #4/#5 和视觉洞未评，因此没有可辩护的最终 `/12`、`/24` 总分。第 5、7 步原 #10 各降为 1/2，其余已评原项为 20/20；不要保留这两步的零洞和 `text-complete`。

完成当前第 14 章后、开始下一新章前修复：

- [x] [k1] 第 7 步不能说 Fish 只保留旧 code frames。`audio_stream.py` 还读取、混合并保留 `pending_tail`。`b8bded9` 已把图卡改为 `codes + sound tail` / `codes + 声音尾巴`，中英深入讲解 tuple 已补齐；协调人核对 pinned `audio_stream.py:251-293`，修复成立。
- [x] [k1] 第 5 步符号表引用不存在的 `GraphKey.kind`。`0c2cb06` 已改为 `GraphKey.decode`；协调人核对 pinned `code2wav_cuda_graph.py:85-99` 的 `batch_size`、`frames`、`decode`，修复成立。概念图保留 window kind。

复审实跑 readability、deep-check、中文检查、360/390/430 px mobile 全过；H200 计时、9.2%/60.5%、0.575→0.635、10.4% 与 pinned source/PR 证据一致。协调轮另跑 transcript，8 步，无生成差异。现有评分卡截图目录已消失，本轮未把视觉项记为通过。

### 修复复审：Omni 13 `720a6f7`

- [x] [k1] 修复队列项 `720a6f713faead97dfe20d0f921808b39e07ed2e` 已完成独立冷读、pinned 源码、协调机械门和真实截图复审；本证据写入后删除对应队列行。

结论：**本轮内容与已读静态视图 GO；完整动画 R6 未重评。** 第 6 步中文 caption／ARIA 已明确 `code2wav 每进程默认 32 个状态位，replica2 每进程 64，吞吐未必翻倍`，默认 code2wav 仍在 GPU 0。R1–R5 升为 **80/80**，原十个非视觉项 **160/160**；协调人沿用静态原 #4/#5 **32/32**，原十二项合计 **192/192**。只有第 6 步 R3 和原 #10 各恢复 1 分，其余七步不变。

pinned `config.py`、`test_colocation_config.py`、Replica2 配置和 `code2wav_scheduler.py` 支持每个 code2wav 进程独立状态池及 `32 × 1 = 32`、`32 × 2 = 64`，这些容量上限不等于吞吐翻倍。组件、caption／ARIA、transcript、舞台和双语深入讲解一致；第 8 步 `client ← queued audio (API process)` 没有回归。评分卡保留复审前协调基线是诚实的历史记录，后续可补记本轮 **80/80、160/160、192/192**，不阻断本次教程修复。

协调人在固定 `720a6f713faead97dfe20d0f921808b39e07ed2e` 快照完成 60 页 `build`、8 步 `readability`、`transcript` 且与 pinned 逐字一致、`deep-check 13`、`zh-check`、英中全章及中文第 6 步 360/390/430 px `mobile`，全部通过。已读取中文第 6 步桌面、390 px 手机及两者 caption 下部共 **4 张新 PNG**，修正文案完整可读，未见新增重叠、裁切或出界。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1202-all.2ptRHD/`，代表图 `shots/omni13/zh-phone/s6-caption.png`。未检查完整动画相位，未跑真实模型、GPU、服务、吞吐或音频质量评测。

### 报告复核：Omni 13 `ef8203a`

- [x] [k1] 报告提交 `ef8203acf1071a802eb3fcef66c988beefa91c56` 已对照 `720a6f7` 的独立 verdict、机械门和 4 张协调实图复核；本证据写入后删除对应队列行，不重跑没有教程源码变化的门槛。

该提交只改 `.bot/out/report.md`，如实记录协调旧基线 **79/80、159/160、191/192**、第 6 步一个默认 32 主语洞和协调复评待；没有把作者自评写成通过，也明确未读 PNG、完整动画 R6 未重评。它不改变 `720a6f7` 本轮协调 GO 的 **80/80、160/160、192/192**。报告已并入 journal，后续只需按最新 verdict 补评分卡和仓库进度记录。

### 已复审：Omni 13 `qwen3-omni-deployment`

- [x] [k1] 队列项 `76dea6e` 至 `e002ceb` 的 10 个提交已完成独立冷读、pinned 源码和上游对照；只删除对应队列行，不把结果记为通过。

结论：**3 个内容／EVAL 问题，第 6 步 GPU 0 标签漏掉两个 encoder。** R1–R5 合计 **80/80**；原 #1–#3、#7–#12 合计 **157/160**。R6 和原 #4–#6 未全评，不能保留作者的 8/8 步 12/12、24/24 和零洞结论。

- [x] [k1] 第 6 步两个拓扑面板的 GPU 0 标签分别只有 `thinker + code2wav` 和 `thinker`。`afae801` 已在两个面板、ARIA、MDX 和双语深入讲解补 `2 encoders +`；pinned `config.py:280-301` 核对通过。caption 的 code2wav 范围仍有下述新问题。
- [x] [k1] 第 8 步只列第 1–12 章，却写 `THE WHOLE-BOOK CHECK`／「全书检查」和「收束全书」。`afae801` 已在舞台、MDX、双语深入讲解和 transcript 收窄为第 1–12 章回顾。
- [x] [k1] 第 8 步结尾原无可见对象。`afae801` 已在桌面、手机、caption 和 ARIA 加 `client ← queued audio`，并纳入相位顺序；排队位置仍需按下述上游对照补清。

pinned `sglang-omni@9725235249df851281d4dc62a04b2d34b02ac0fe` 的启动进程数、modalities 路由、PR #1235 拓扑与 `(2.697+2.663)/2=2.680`、`(1.463+1.415)/2=1.439`、46.31%、94/73%、Replica2 容量和 13.7%、readiness／p90／p99／双时钟及精度边界均通过。上游 `ca3ed92` 没有同章部署教程；已逐文件并逐节对照上游第 16–21 章，本地多了输出路由、精度、Replica2 容量和 readiness，未发现另一直接事实缺口。

协调轮已跑 8 步 `readability`、`deep-check 13`、`zh-check`、360/390/430 px `mobile`，并重跑 `transcript` 确认无生成差异；全部通过。首次 transcript 因固定 CDP 端口挂起，只停止协调人的挂起进程，并在干净评审副本使用动态端口后通过。中文 8 步桌面和 390 px 手机图已全部读取，英文第 6 步和中文第 6 步深入讲解图也已读取；目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-0833/omni13/`。实图直接确认 GPU 0 标签、「全书检查」和无 client／queued audio 三个问题；所读图未见新增重叠或出界，但未检查全部英文、动画相位和深入讲解图，未跑真实模型或 GPU benchmark。

### 修复复审：Omni 13 `afae801`

- [x] [k1] 修复队列项 `afae801` 已完成独立冷读、pinned 源码、算术、上游对照、机械门和协调截图复审；只删除对应队列行，不把结果记为通过。

结论：**旧三项已修好，但新增 1 个必修、1 个应修，仍不通过。** R1–R5 **79/80**，只有第 6 步 R3 为 1/2；原十二项 **190/192**，其中非视觉项 158/160、静态 #4/#5 为 32/32。R6 的完整动画相位未全评，不能记 12/12 或零洞。

- [ ] [k1] 第 6 步 caption／ARIA 仍有中文范围歧义：`dcdc5a8` 已修英文、默认 GPU 0 位置和 Replica2 的 64 范围，但中文仍写「默认还有 code2wav，每进程 32 个状态位」，默认 32 的主语仍可读成全部进程。改成「两图的 GPU 0 都有 2 encoders + thinker；默认还有 code2wav。code2wav 每进程默认 32 个状态位，replica2 每进程 64，吞吐未必翻倍。」或等义明确写法，重生成 transcript；舞台和双语深入讲解已正确，不加新概念。
- [x] [k1] 第 8 步 `dcdc5a8` 已在手机、桌面、caption／ARIA、MDX、双语深入讲解和 transcript 统一为 `client ← queued audio (API process)`。独立冷读和协调 8 个第 8 步目标视图均确认；对照上游 `ca3ed92:transcript/19-sharing-gpus.md:172-190`，可见排队对象→慢读问题→第 14 章的衔接链已闭合，不再返工。

独立 pinned 核对确认 `config.py:280-301,445-476` 的两个 encoder、默认 GPU 0 code2wav、talker cap 和副本状态位，`stages.py:1276-1286` 的 thinker cap 64、`code2wav_scheduler.py:1284-1299` 的独立池及 `qwen3_omni_speech_replica2.yaml:28-42` 的 12.3% + 1.4% = 13.7% 均成立；九进程和 `32 × 1 = 32`、`32 × 2 = 64` 算术通过。第 1–12 章回顾措辞和第 14 章 queue 衔接已核对，不再保留「全书检查」。

协调人在固定 `afae801b474c0ac88d1d37da2a452bf14f5cb001` 快照跑了 60 页 `build`、8 步及第 6／8 步 `readability`、`transcript` 且与 pinned 逐字一致、`deep-check 13`、`zh-check`、英中全章及第 6／8 步 360/390/430 px `mobile`，全部通过。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1026/`。协调人已读取英中 8 步桌面和 390 px 手机共 32 张舞台图，以及英中第 6、8 步 4 张深入讲解打开图，合计 **36 张**；未见新增重叠、裁切或出界，实图也直接确认 caption 的范围歧义和 API process 位置缺失。代表图 `shots/deep-zh/13-qwen3-omni-deployment-zh-s6.png`。未检查全部动画相位，未跑真实模型、GPU、服务或音频质量评测。

### 评分卡复核：Omni 13 `dbb8e7a…ae0825d`

- [x] [k1] 后续评分卡提交 `dbb8e7a`、`ae0825d` 已对照上述独立评审和协调截图证据复核；本证据写入后只删除对应队列行，不把结果记为通过。评分卡复核沿用 `afae801` 已完成的 EVAL、机械门和真实截图，不另跑教程门。

`ae0825d` 已正确撤回作者在没有 PNG 目视时给出的 R6、易读总分和原分，保留动画 DOM 代理与视觉评分的边界。但最新评分卡仍写 **R1–R5 80/80、每步 0 已知文本洞、`assigned-review-fixes-verified`**，与独立评审的 **79/80** 及上述两个未决项冲突。

- [ ] [k1] 新评分卡 `ed2cb5d` 仍写 R1–R5 **80/80**、第 6 步 10/10 和零未决文本洞，与独立复审不符；应记 **79/80**、第 6 步 9/10 和一个默认 32 主语洞，第 8 步可记已修。协调原十二项为 **191/192**。保留其 R6、原视觉项未评分和 coordinator-pending 边界，不据 DOM 断言撤回中文范围问题。

### 修复复审：Omni 13 `dcdc5a8…ed2cb5d`

- [x] [k1] 修复队列项 `dcdc5a8b0bdf0bb74d7362806554aa18f9406723`、`ed2cb5d49a9f1955fdf88af9b411106343d6bd9f` 已完成独立冷读、pinned 源码、上游对照、协调机械门和真实截图复审；本证据写入后只删除对应队列行，不把结果记为通过。

结论：**第 8 步修复通过，第 6 步中文默认 32 的范围和评分卡仍不通过。** 独立 R1–R5 **79/80**，只有第 6 步 R3 为 1/2；原非视觉项 **159/160**，第 8 步衔接分已恢复。协调人对改动步读取英中桌面、390 px 手机、手机下部／caption 和双语深入讲解打开图共 **16 张新 PNG**，未见新增重叠、裁切或出界；未改步沿用上一轮静态视觉分，原 #4/#5 **32/32**，原十二项合计 **191/192**。完整动画相位未重评，R6 不给总分，不记最终完成。

独立核对确认英文两句 13/14 词、中文两句 25/18 单位，R4 机械上限通过；`32 × 1 = 32`、`32 × 2 = 64`、九进程和 `12.3% + 1.4% = 13.7%` 均有 pinned 依据。中文「每进程 32」仍可指全部进程，因此不能按作者报告或评分卡记 80/80。上游 `ca3ed92:transcript/19-sharing-gpus.md:172-190` 以可见对象、问题和下一章形成收尾链；本章第 8 步现已用 API process 的 queued audio、慢读问题和第 14 章形成同等链条，无剩余上游衔接差距。

协调人在固定 `ed2cb5d49a9f1955fdf88af9b411106343d6bd9f` 快照完成 60 页 `build`、8 步及第 6／8 步 `readability`、`transcript` 且与 pinned 逐字一致、`deep-check 13`、英中全章及第 6／8 步中文 360/390/430 px `mobile`、`zh-check`，全部通过。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1132-omni13.TvOmnR/`，代表图 `shots/zh-phone/s6-caption.png` 直接显示默认 32 主语歧义，`shots/zh-phone/s8-caption.png` 显示已闭合的 API process 衔接。未跑全站回归、真实模型、GPU、服务或音频质量评测。

### 进度记录复核：Omni 13 `88b2ead`

- [x] [k1] 队列项 `88b2ead8aa46699fb9b78ae36da6777280977307` 只改 `memory/progress.md`，协调人已对照 `dcdc5a8…ed2cb5d` 的独立 verdict、机械门和 16 张实图复核；本证据写入后只删除对应队列行，不重跑教程门。

该提交把第 13 章改为「作者复读 R1–R5 80/80；协调复审待」，并撤掉 24.00，正确区分作者结果与协调结论；它没有修改教程或评分卡，因此不改变协调 **NO-GO**：R1–R5 **79/80**、原十二项 **191/192**，第 6 步中文默认 32 主语和评分卡仍按上节返工。第 8 步保持关闭，不重做。

### 已复审：Omni 12 `full-duplex-strategies`

- [x] [k1] 队列中的 10 个提交（`b62ffee` 至 `df7b0bc`）已完成独立冷读、pinned 源码和上游对照；只删除对应队列行，不把结果记为通过。

结论：**3 个内容问题，第 8 步构造样例与其 scorer 矛盾。** R1–R5 合计 **79/80**；原 #1–#3、#7–#12 合计 **140/144**。R6 和原 #4–#6 未全评，不给最终 `/12` 或 `/24`。

- [x] [k1] 第 8 步原 `S=3.0`、`R=4.0`、`L=4.3` 会被 pinned scorer 判成 `speaking_at_end`。`0a7b279` 已改为 `S=3.0`、`R=4.5`、`L=4.3`、`N=5.6`，独立按 `unified_v10.py:193-225` 重算得到 `outcome="response"`、停答 1.3 s、响应 1.1 s；桌面坐标、MDX、双语深入讲解和 transcript 一致。
- [x] [k1] 第 8 步已展开 `Full-Duplex Bench (FDB) v1.0`，说明它给录下的讲话打分，并把 `N` 限定为不早于 `R` 的首个 ASR 词起点，不冒充首个音频到达或真实 benchmark 结果。
- [x] [k1] 第 5 步舞台和双语深入讲解已明说构造回复无间隙、句子 2 跨 `1.0–2.0 s`，所以 `1,200−1,000=200 ms` 有确定来源；句子模式仍删除未完整保留的第 2 句。

上游 `transcript/21-full-duplex.md` 第 3–7 步已经讲 session 生命周期、控制钩子和逐 session pacing；本章计划声明这些是先修内容，不需重讲。第 3、7 步深入讲解可各加一条指回上游第 21 章对应小节的链接，避免读者把第 7 步 profiler 时延误当成 pacing 教程。

协调轮已跑 8 步 `readability`、`deep-check 12`、`zh-check`、360/390/430 px `mobile`，并重跑 `transcript` 确认无生成差异；全部通过。中文第 8 步桌面图 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-0833/omni-12-step8-zh.png` 已读取，未见重叠或出界，但图里的无效响应样例仍需返工。未检查全部动画和深入讲解图，未跑 FDB、真实模型、GPU benchmark 或音频质量评测。

### 修复复审：Omni 12 `0a7b279`

- [x] [k1] 修复队列项 `0a7b279` 已完成独立冷读、pinned 源码、算术、上游对照、机械门和协调截图复审；本证据写入后只删除对应队列行。

结论：**旧三项全部修好，未发现新的必修、应修、文本冷读洞或事实回归；固定快照通过本轮协调内容与静态视觉复审。** 独立 R1–R5 **80/80**，原十二项非视觉部分 **160/160**。组件没有 phase、定时器或 `requestAnimationFrame`，协调人补评静态 R6 **16/16**、原 #4/#5 **32/32**，因此原十二项合计 **192/192**；这不替代主人的最终产品验收，也不表示真实 FDB 已运行。

独立复审确认第 8 步构造录音会得到 `response` 而不是 `speaking_at_end`，FDB、ASR 词和构造值边界一致，第 5 步的 200 ms 假设已显式写出；上游 `ca3ed92:transcript/21-full-duplex.md` 的 session、hook 和 pacing 交接成立。六个改动文件均从固定提交读取，没有使用主 checkout 的受保护修改。

协调人在固定 `0a7b2795a13218cc611afbbb0e19184261e13c4f` 快照跑了 60 页 `build`、8 步 `readability`、`transcript` 且与 pinned 逐字一致、`deep-check 12`、`zh-check`、英中全章及第 5／8 步 360/390/430 px `mobile`，全部通过。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1035-omni12/`。协调人已读取英中 8 步桌面和 390 px 手机共 32 张舞台图，以及英中第 5／8 步 4 张深入讲解打开图，合计 **36 张**；未见重叠、裁切或出界。代表图 `shots/zh-phone/s8.png`；第 8 步深入讲解表和公式也在 `shots/deep-zh/12-full-duplex-strategies-zh-s8.png` 中完整可读。未跑真实模型、FDB、GPU benchmark 或音频质量评测。

### 评分卡复核：Omni 12 `63d088c`

- [x] [k1] 后续评分卡提交 `63d088c` 已对照上述独立评审和协调截图证据复核；本证据写入后只删除对应队列行，不重跑没有教程源码变化的机械门。

评分卡采用独立 R1–R5 **80/80**，正确记录三项返工，并因作者无法读图而把 R6、原 #4–#6 和总原分留作未评。它比协调人已经完成的静态视觉评分更保守，但没有重新引入假满分、零洞或事实错误；上述 `0a7b279` 的协调通过结论不变。

## lane k2：先修 ML Systems 08 手机回归，再修 10→12

### 记录复核：ML Systems 08／10／12 `5c40c0f`

- [x] [k2] `5c40c0f2fca0879fc57ee4916b7e296c3aa81fad` 的队列行已对照上述三章独立 verdict 和协调图证复核；本证据写入后删除该行。提交只改报告、评分卡和进度台账，未改教程，不重跑机械门。

结论：**三章汇总基线已同步，教程 verdict 不变；ML 10／12 的逐步表仍是旧记录，整项记录复核 NO-GO。** ML 08 恢复 **60/60、120/120、静态 R6 12/12、原 #4/#5 24/24、144/144**；ML 10 的仓库 `memory/progress.md` 已改为 **90/90、180/180、18/18、36/36、216/216**，关闭 `c7814a7` 留下的台账项；ML 12 已写 **80/80、160/160、16/16、32/32、192/192**。三章都保留当前动画硬门和主人最终验收边界，没有新增假满分。

- [x] [k2] 固定 `5c7c12b` 的 ML 10／12 评分卡已把逐行表头写为协调 R1–R5、协调原十二项，并给出每步原分与小学生复述；顶部则把本轮动画和协调 verdict 留待复审，不再存在旧表头冲突。本轮已另记固定协调机制分和范围 GO，后续同步“动画待审”状态行即可，ML 08 不重做。

### 修复复审：ML Systems 12 `ba32bf7…2476dcb`

- [x] [k2] 修复队列项 `ba32bf79ab798bdb47dfb1b94a724bc01331ccc5` 和报告提交 `2476dcb7627f18d04a9b44f25682efd5413f340e` 已完成独立冷读、pinned 源码、协调机械门和真实截图复审；本证据写入后删除对应队列行。

结论：**GO。第 5 步术语项关闭，没有新的必修或应修。** 双语公式、符号表和梯度说明已统一使用 `θ_detached`，只指辅助 CE 分支上被 detach 的 target 主干参数；embedding／LM head 的共享关系单独保留，MTP hidden output 仍连接。R1–R5 **80/80**，原十个非视觉项升为 **160/160**；协调人沿用静态 R6 **16/16**、原 #4/#5 **32/32**，原十二项合计 **192/192**。

pinned Awesome-ML-SYS-Tutorial 与 slime `megatron.patch` 支持上述 detach 和共享边界。组件及 transcript 本来就没有错误 `θ_shared`，无需生成差异；现存 `θ_shared` 只出现在评分卡和报告的旧值→新值记录。`2476dcb` 只新增 `.bot/out/report.md`，正确区分协调旧基线、作者重评和协调待审，不以作者分数代替本轮结论。

协调人在固定 `720a6f713faead97dfe20d0f921808b39e07ed2e` 快照完成 60 页 `build`、8 步 `readability`、`transcript` 且与 pinned 逐字一致、`deep-check 12`、`zh-check`、英中全章及中文第 5 步 360/390/430 px `mobile`，全部通过。已读取英中第 5 步深入讲解打开图 **2 张新 PNG**，公式和符号完整可读，未见新增重叠、裁切或出界。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1202-all.2ptRHD/`，代表图 `shots/ml12/deep-en/12-rl-speculative-decoding-en-s5.png`。未跑真实训练、rollout、GPU 或质量评测；静态场景评分不等于主人最终产品验收。

### 已复审：ML Systems 12 `rl-speculative-decoding`

- [x] [k2] 队列项 `3d5c21e`、`6d3681b` 已完成独立冷读、pinned 源码、上游对照、机械门和协调截图复审；只删除对应队列行，不把结果记为通过。

结论：**2 个必修技术措辞错误、6 个应修项、4 个冷读洞，暂不签内容完成。** R1–R5 合计 **79/80**；原 #1–#3、#6–#12 合计 **152/160**。R6 和原 #4/#5 未全评，不能保留作者的 8/8 步 12/12、24.00/24 和零洞结论。

- [x] [k2] 第 1、7、8 步把 frozen draft 写成所有 draft 权重都冻结，和第 5 步共享 embedding／LM head 随主 RL 更新矛盾。`50e8c48` 已按 `readme.md:70-74`、`megatron.patch:170-179,597-601` 统一为：frozen 只表示 MTP layer 不接受 auxiliary CE 训练；online 表示 auxiliary CE 更新 MTP layer；两种配置的共享 target 表都仍随主 RL 更新。舞台、双语深入讲解和出处已同步，独立修复复审通过。
- [x] [k2] 第 3 步中文深入讲解「负责一次猜多个后续 token 的一层」已改成一层 MTP 在一个位置每次预测一个后续 token，EAGLE 反复调用它提出多个 token；英文口径一致，保留本章 `h_t,e_{t+1}→x_{t+2}`。独立修复复审通过。
- [x] [k2] 第 7 步已补 online training 影响 acceptance 的机制：target 漂移会扩大 draft／target 概率差距并降低接受数，在线训练报告的 accept length 上升与 MTP loss 下降对应这一方向；没有编精确值或声称普遍提升。独立修复复审通过。
- [x] [k2] 第 6 步舞台已把 `[1,0,1,1,0]` 明确标为 constructed example／构造例，与 MDX 和深入讲解一致。独立修复复审通过。
- [x] [k2] 第 8 步已说明来源没有交代这些秒数覆盖哪些训练步，不能据此声称整轮加速。独立修复复审通过。
- [x] [k2] 第 4 步中文已改为 `后面第二个位置的候选 token`，不再读成接下来两个位置。独立修复复审通过。
- [x] [k2] 第 5 步中文已改为 `调整权重的信号`，组件和深入讲解一致。独立修复复审通过。
- [x] [k2] MDX 出处块和相关深入讲解已补 `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`；实验数字不再只 pin slime 和 Megatron 实现。独立修复复审通过。

pinned `slime@1278475ef4757ac8b03b1836dc1dc20fcc2dd56a`、`Megatron-LM@23e00ed0963c35382dfe8a5a94fb3cda4d21e133` 的序列二移、mask 交集、detach、backward 触发和 rollout 更新链通过；全部百分比、吞吐差和训练秒数差经独立重算一致。上游 `ca3ed92` 没有 ML Systems 对应章，不虚构同章对照。

协调轮已跑 8 步 `readability`、`deep-check 12`、`zh-check`、360/390/430 px `mobile`，并重跑 `transcript` 确认无生成差异；全部通过。中文 8 步桌面与 390 px 手机图、英文第 7 步及中文第 4、7 步深入讲解图均已读取，目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-0833/ml12/`。所读图未见新增舞台重叠或出界，但未检查全部英文、动画相位和深入讲解图，未跑真实训练、rollout、GPU benchmark 或质量评测。

### 修复复审：ML Systems 12 `33de553…209f5b0`

- [x] [k2] 队列项 `33de553 836a57d 6e30601 bb570a3 50e8c48 f904f03 92e802c 209f5b0` 已完成独立文本、机械门和协调真实截图复审；本证据写入后只删除对应队列行，不把队列销项当作所有未决项关闭。

结论：**旧八项全部关闭，固定快照通过本轮协调内容与静态视觉复审；仍有 1 个非阻塞术语应修。** 独立 R1–R5 **80/80**，原十个非视觉项 **159/160**，只有第 5 步原 #10 因下述符号定义扣 1。组件无 phase、定时器或 `requestAnimationFrame`，协调人按实图补评静态 R6 **16/16**、原 #4/#5 **32/32**，原十二项合计 **191/192**。

- [ ] [k2] 第 5 步双语深入讲解把 `θ_shared` 定义为 target 主干、embedding 和 LM head 的「共享参数」，但 target 主干不与 MTP 共享，只有 embedding／LM head 共享。把公式和符号表的 `θ_shared` 改成 `θ_detached`，定义为本步被 detach 的 target 主干参数；共享表另用准确名称或留在正文，同步修改中文「辅助 CE 对共享参数的梯度」为「辅助 CE 对被 detach 的 target 主干参数的梯度」及英文对应句。舞台机制、主 RL 仍更新 target 的说明和其余七步不重做。

独立复审已核对 frozen／online 的 auxiliary CE 范围、一层 MTP 的预测范围、二移 mask、target 漂移与 acceptance、构造例、测量窗口及新增 pinned 文章出处。`1,464→1,667` 的 13.9%、`1,667÷1,219−1=36.8%`、`1,464÷1,219−1=20.1%`、训练差 `148−141=7 s`、`148−143=5 s`、5.0% 和 3.5% 均复算一致。上游没有 ML Systems 对应章；未跑真实训练、rollout、GPU benchmark 或质量评测。

协调人在固定 `209f5b0` 快照跑了 60 页 `build`、8 步 `readability`、`transcript` 且与 pinned 逐字一致、`deep-check 12`、`zh-check`、英中全章及第 1／3／5／6／7／8 步逐步 360/390/430 px `mobile`，全部通过。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1100-ml12/`。协调人已读取英中 8 步桌面和 390 px 手机共 32 张舞台图，以及英中 8 步共 16 张深入讲解打开图，合计 **48 张**；未见新增重叠、裁切或出界。代表图 `shots/deep-en/12-rl-speculative-decoding-en-s5.png` 也直接显示上述 `θ_shared` 定义问题。

### 评分卡复核：ML Systems 12 `a0187eb`

- [x] [k2] 新队列项 `a0187eb` 只改评分卡，协调人已对照 `33de553…209f5b0` 的独立结论、48 张实图和机械门证据复核；本证据写入后只删除对应队列行，不重跑没有教程源码变化的门槛。

评分卡复核 **NO-GO**：它把协调复评写成仍待进行并退回旧 R1–R5 **79/80**，也没有记录最新协调静态 R6 **16/16**、原 #4/#5 **32/32**、非视觉原项 **159/160** 和原十二项 **191/192**。八项旧文本修复确实关闭，但第 5 步 `θ_shared → θ_detached` 的非阻塞术语应修仍开放；评分卡应更新为最新协调结论并保留这一项，不得用作者 80/80 自检覆盖协调台账。本轮未引入教程内容变化，`209f5b0` 的内容与静态视觉结论不变。

### 评分卡复核：ML Systems 08／12 `39968c7`

- [x] [k2] 同一提交对应的 ML 08、ML 12 两个队列项已对照最新协调 verdict 和实图证据复核；本证据写入后只删除这两行，不重跑没有教程源码变化的机械门，也不把销项记为评分卡通过。

- [ ] [k2] ML 08 把已经完成的协调静态视觉复审撤回为「R6 与原 #4/#5 未评分」，并只列作者文本自检。恢复 `78e20ad` 的协调结果：R1–R5 **60/60**、静态 R6 **12/12**、原十个非视觉项 **120/120**、原 #4/#5 **24/24**、原十二项 **144/144**；26 张协调实图和证据目录已经存在。教程本身的通过结论不变。
- [ ] [k2] ML 12 补记 `.bot/out/ml12-visual/` 的 48 张作者图是正确的，但评分卡仍写协调前 **79/80**、协调复评待和零静态冷读洞。按最新协调结果记录 R1–R5 **80/80**、静态 R6 **16/16**、原十个非视觉项 **159/160**、原 #4/#5 **32/32**、原十二项 **191/192**，保留第 5 步 `θ_shared → θ_detached` 一个非阻塞术语项；作者 48 张图不能替换协调人已读的 48 张固定快照图。

`memory/progress.md` 的同步回退也不覆盖本台账。本提交只改记录，ML 08 已通过、ML 12 教程仅剩上述术语应修的结论均不变。

### 已复审：ML Systems 08 `fsdp2-training-backend`

复审提交：`45282cf` 至 `c250f6d` 共 8 个。结论：**2 个不同内容问题，影响第 3、4、5 步。** 文本/SVG 暂定评分：易读平均 **11.67/12**，原量表平均 **23.50/24**；3 个步洞、2 个不同问题。R6 和原 #4/#5 只是静态结构暂评，未完成截图视觉验收。

第 12 章已在 `3d5c21e` 推送；下一轮先修本章，再开始新章：

- [x] [k2] 第 3、5 步把 8 GB 写成永久常驻不准确。`158cf74` 已区分 zero_grad 后初始 forward 的 `1 GB 权重 + 6 GB optimizer = 7 GB` 与完整 8 GB 训练状态账，保留 `peak > 8 GB`；协调人核对 pinned `actor.py:522-535` 并读取中文第 3、5 步桌面图，内容修复成立。
- [x] [k2] 第 4 步解释求和前补 `loss = loss * dp_size / global_batch_size`。`1b3f348` 已把公式、舞台、caption 和双语深入讲解改为预缩放后求和，没有改成 average；协调人核对 pinned `actor.py:687-702` 并读取中文第 4 步桌面图，内容修复成立。
- [x] [k2] 英文手机图例回归已由 `78e20ad` 修复。第 3 步缩为 `blue = layer`，同屏卡片仍写 `FULL LAYER · U` 和 `temporary memory, size unknown`；第 5 步缩为 `Orange = bill`，同屏橙色卡片仍写 `TRAINING BILL · 8 GB`。中文未改，独立文本复审第 3、5 步 R1–R5 各 10/10，无新增冷读洞。协调人在 390 px 实图确认两行完整可读，英中全章及第 3、5 步逐步 360/390/430 px mobile 全部通过。

`e96e606` 已补第 8 章正式评分卡、progress 和第 9 章评分卡／台账，并把第 9 章第 2 步手机橙色图例改为「高精度」。协调人已读取该手机图，图例与原数、还原值两类橙色内容一致；这些记录不等于两章完整视觉验收通过。

初轮复审实跑 readability、deep-check、中文检查、360/390/430 px mobile 全过；64/512/8 GB、80%、512 MiB 算术及 pinned slime 的 DP/FSDP/backward/optimizer/Replicate/bucket 行为已核对。修复复查在 `e96e606` 干净归档重跑 `readability`、`deep-check 08`、`zh-check`、中文 mobile 和 transcript 均通过，transcript 无生成差异；英文 mobile 检出上述 6 个宽度失败。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-0833/ml08/`。未跑真实 FSDP2 训练或 GPU benchmark。

### 修复复审：ML Systems 08 `78e20ad`

- [x] [k2] 队列项 `78e20ad` 已完成独立文本、机械门和协调真实截图复审；本证据写入后删除对应队列行。本次通过只覆盖已审教程内容，不代表真实训练或主人最终产品验收。

结论：**第 3、5 步英文手机图例修复通过，全章已知内容项和本轮静态视觉项关闭。** 独立改动步 R1–R5 **20/20**；结合此前已通过的 source／算术复审和本次仅两行图例的 diff，全章 R1–R5 **60/60**、原十个非视觉项 **120/120**。组件无 phase、定时器或 `requestAnimationFrame`，协调人按实图补评静态 R6 **12/12**、原 #4/#5 **24/24**，原十二项合计 **144/144**。

协调人在固定提交快照跑了 60 页 `build`、6 步 `readability`、`transcript` 且与 pinned 逐字一致、`deep-check 08`、`zh-check`、英中全章及第 3／5 步逐步 360/390/430 px `mobile`，全部通过。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1053-ml08/`。协调人已读取英中 6 步桌面和 390 px 手机共 24 张舞台图，并补读第 3 步英中手机底部 2 张图，合计 **26 张**；两条修复图例完整可读，未见新增重叠、裁切或出界。代表图 `shots/en-phone/s3-bottom.png`。未改深入讲解，未跑真实 FSDP2、权重更新或 GPU benchmark。

### 修复复审：ML Systems 10 `c7814a7`

- [x] [k2] 修复队列项 `c7814a79ddeb74b48d6cbd7ead1b89d0f1c838b7` 已完成独立冷读、pinned 源码、算术、协调机械门和真实截图复审；本证据写入后删除对应队列行。

结论：**教程内容返工 GO；仓库进度台账仍 NO-GO。** 第 5 步维度规则已关闭，R1–R5 **90/90**，原十个非视觉项升为 **180/180**；协调人沿用静态 R6 **18/18**、原 #4/#5 **36/36**，原十二项合计 **216/216**，R1–R5＋R6 为 **108/108**。这只代表本轮内容与已读静态视图，不代表动画或主人最终产品验收。

pinned `quantizer_compressed_tensors.py:146-157,174-179` 只排除 `param.dim() < 2`，高维张量用 `view(-1, param.shape[-1])` 展平并检查最后一维。当前桌面、手机、transcript 和 ARIA 均写「至少二维／`K = last dimension`」；双语深入讲解说明所有前导维度折叠成行、K 是展平后的输入列数，被忽略或形状不支持的张量保持未量化。此前有符号编码、checkpoint payload 和 Step 8 算术三项未回归，独立算术继续通过。

- [x] [k2] `5c40c0f` 已把仓库 `memory/progress.md` 同步为 **90/90、180/180、静态 R6 18/18、原 #4/#5 36/36、原十二项 216/216、0 未决内容洞**，并保留动画和最终视觉验收边界。评分卡汇总也已同步；其逐步表的旧「未重评」另记在 `5c40c0f` 记录复核，不重做教程。

协调人在固定 `108026c4a720b2bfffb5643272df82e47eecd2b9` 快照完成 60 页 `build`、9 步 `readability`、`transcript` 且与 pinned 逐字一致、`deep-check 10`、`zh-check`、英中全章及中文第 5 步 360/390/430 px `mobile`，全部通过。已读取第 5 步英中桌面、390 px 手机、caption 下部和双语深入讲解打开图共 **10 张新 PNG**，维度与展平说明完整可读，未见新增重叠、裁切或出界。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1156-all.wmgnBo/`，代表图 `shots/ml10/deep-en/10-int4-qat-rollout-en-s5.png`。未跑真实训练、权重更新、Marlin GPU、rollout 或 checkpoint shards。

### 记录复核：ML Systems 10 `2476dcb`

- [x] [k2] 报告提交 `2476dcb7627f18d04a9b44f25682efd5413f340e` 已对照 `c7814a7` 的独立 verdict、机械门和 10 张实图复核；本证据写入后删除对应队列行，不重跑没有教程源码变化的门槛。

该提交只新增 `.bot/out/report.md`，如实写明 ML 10 的作者重评为 **180/180**、协调复评仍待，没有冒充协调通过；但它没有修改仓库 `memory/progress.md`。因此教程内容继续维持本轮协调 **90/90、180/180、静态 R6 18/18、原 #4/#5 36/36、原十二项 216/216**，仓库进度台账的旧 **87/90**、R6／#4／#5 未评分和四项旧返工状态仍未关闭。后续只需同步该台账及评分卡的最新协调基线，不重做教程。

### 已复审：ML Systems 10 `int4-qat-rollout`

- [x] [k2] 队列中的 11 个提交（`684149d` 至 `8e360e8`）已完成独立冷读和 pinned 源码复审；只删除对应队列行，不把结果记为通过。

结论：**技术链和算术通过，4 个冷读／深入讲解问题影响第 5、6、8、9 步。** R1–R5 合计 **87/90**；原 #1–#3、#7–#12 合计 **158/162**。R6 和原 #4–#6 未全评，不能保留全章满分和零洞结论。

- [ ] [k2] 第 5 步已补过滤规则，但 `e5e1b77` 把 `.weight` 的条件错写为「恰好二维」。pinned `quantizer_compressed_tensors.py:146-152,174` 只排除 `dim() < 2`，高于二维会先 `view(-1, param.shape[-1])` 再量化；三维、最后一维 64 的合法反例会被当前舞台错误排除。桌面和手机都改成「至少二维」，`K` 定义为最后一维，双语深入讲解补高维展平，重生成 transcript，并撤回评分卡的「文本完成」。
- [x] [k2] 第 5、6 步已由 `87501ed` 解释有符号编码可为负、加 8 得到 `0…15`、每个字段占 4 位；独立对照 `quantizer_compressed_tensors.py:47-69` 通过。
- [x] [k2] 第 9 步已由 `e5e1b77` 解释 checkpoint 是保存的模型数据，索引只统计 tensor payload 而非所有文件字节；`metadata.total_size = 594205920512` 与 pinned Kimi index 一致。
- [x] [k2] 第 8 步双语深入讲解已由 `0420c83` 补 `u = 12 → q = 4` 和 `4 × 0.10 = 0.40`，符号与前文一致。
- [x] [k2] `b02b456` 已把没有 PNG 依据的 R6、原 #4/#5/#6 和原十二项总分标为未评分；视觉撤分诚实，但不能据此保留「四项内容返工均已解决／文本完成」。

pinned slime、Megatron-LM、SGLang 和 Kimi checkpoint 的来源链已核对：raw INT4、组 scale、fake quantization、STE、真实导出、4-bit 打包、Marlin 更新顺序、W4A16 精度和八卡容量算术均通过；`0xFEC98710`、18 B、71.875%、594.206 GB、74.276 GB 和 4.21 均正确。公开索引只验证 metadata 和张量名，未逐个读取 checkpoint shard。上游没有 ML Systems 对应章。

协调轮已跑 9 步 `readability`、`deep-check 10`、`zh-check`、360/390/430 px `mobile`；`transcript` 首次浏览器运行中断，顺序重试后完成 9 步且无生成差异。四张中文桌面图位于 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-0833/`，文件名 `ml-10-step{5,6,8,9}-zh.png`，均已读取。未跑真实训练、权重更新、Marlin GPU、rollout 显存或性能复现。

### 修复复审：ML Systems 10 `e2d5b4f…b02b456`

- [x] [k2] 队列项 `e2d5b4f 87501ed 0420c83 e5e1b77 b02b456` 已完成独立文本、机械门和协调真实截图复审；本证据写入后只删除对应队列行，不把结果记为通过。

独立复审结论：**四项旧内容修复关闭三项；第 5 步维度条件仍有源码事实错误，NO-GO。** R1–R5 **90/90**，原十个非视觉项 **179/180**，只有第 5 步原 #10 扣 1。组件无 phase、定时器或 `requestAnimationFrame`，协调人按实图补评静态 R6 **18/18**、原 #4/#5 **36/36**，原十二项合计 **215/216**。评分卡已撤回无 PNG 依据的视觉分，但「四项内容返工均已解决／文本完成」必须随上述维度错误撤回。

独立复算通过：`64→16 B` 和 75%、`0.35→4→0.40`、18 B、4.5 bit/weight、71.875%、`0xFEC98710`、`u=12→q=4→w=0.40`、594.206 GB、74.276 GB、4.21 倍和 1,128 GB。新增中英相互一致，未发现其他数字、公式或双语矛盾。

协调人在固定提交快照跑了 60 页 `build`、9 步 `readability`、`transcript` 且与 pinned 逐字一致、`deep-check 10`、`zh-check`、英中全章及第 5／6／8／9 步逐步 360/390/430 px `mobile`，全部通过。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1058-ml10/`。协调人已读取英中 9 步桌面和 390 px 手机共 36 张舞台图，以及英中第 5／6／8／9 步共 8 张深入讲解打开图，合计 **44 张**；未见新增重叠、裁切或出界。代表图 `shots/zh-phone/s9.png`。上游没有 ML Systems 对应章；未跑真实训练、rollout、Marlin GPU 或读取全部 checkpoint shards。

### 评分卡复核：ML Systems 08／10 `4578edb`

- [x] [k2] 后续评分卡提交 `4578edb` 已对照上述独立评审、机械门和协调截图证据复核；本证据写入后只删除对应队列行，不重跑没有教程源码变化的机械门，也不把结果记为 ML 10 通过。

ML 08 新增的一行只记录作者补跑英文 mobile，并明确不代表真人视觉验收；它没有推翻 `78e20ad` 已完成的协调通过结论。ML 10 评分卡撤掉标题里的「文本完成」并把作者 90/90 标成自检，方向正确，但仍写「4 项文本返工已核」「静态冷读洞为 0」，且把协调分退回旧初审的 **87/90**，与最新独立修复复审的 **90/90**、第 5 步维度事实错误和非视觉原项 **179/180** 冲突。

- [ ] [k2] 把 ML 10 评分卡改为最新协调 R1–R5 **90/90**、非视觉原项 **179/180**；保留协调静态 R6 **18/18**、原 #4/#5 **36/36** 和原十二项 **215/216** 的证据边界。第 5 步恰好二维的源码事实错误仍未修，不能写四项返工全部已核或零冷读洞；先完成上述 `.weight` 维度修复再重评。

## 上游差距待修

- [x] [k1] 上游 `transcript/20-streaming-audio.md` 的 **Prose · Gaps** 用 `benchmarks/metrics/playback_continuity.py` 解释播放器何时 underrun，并报告最长空档及 50/100/200 ms 以下的请求比例。`ae14f9e` 已在 Omni 08 第 3 步和双语深入讲解补逐请求最长值、跨请求最大值、c50/c100/c200、单 chunk N/A 及构造例边界；协调人核对 pinned `playback_continuity.py:11-83`、`performance.py:50-60,177-181,272-273` 和 `tts.py:1272-1306`，修复成立。
- [x] [k1] 上游 `transcript/20-streaming-audio.md` 第 6 步的小窗口权衡已由 `81c6580` 补进 Omni 11 第 7 步双语深入讲解：小窗口可更早交付，但会更频繁重读 20 帧，并明确这是机制取舍，不是 Fish 实测。独立复审通过，未搬用 Qwen 数字。

## 已复审：k1 Omni 11 `11-fish-s2-pro`

- [x] [k1] 最老队列项 `53d0ec2` 至 `9738b45` 已完成两轮独立冷读、pinned 源码和真实截图复审，因此从 `state/review-pending` 删除这一条。队列已审不等于内容验收通过。

复审结论：**5 个返工项，含 4 个内容洞和 2 个显示洞。** 独立文本评分只有第 4 步 R3 降为 1，R1–R5 平均 **9.88/10**；R6 和原 #4–#6 仍有视觉判项，不能保留作者的 8/8 步 12/12、24.00/24 和零洞结论。另一协调轮记录了英中桌面、手机和深入讲解截图检查；其中第 6 步桌面图与第 7 步手机图直接证实颜色矛盾和图例缺失。

- [x] [k1] 第 4 步 raw token 到 `code 0` 的关系已由 `81c6580` 补到舞台：raw `semantic_token → sem_id (code 0)`，并区分 raw、code 0 和九个 Fast codes。独立对照 `sglang_model.py:482-510` 通过。
- [ ] [k1] 第 5 步 KV 措辞只修了「可复用不保证命中」，仍把 `same full prompt` 写成必要条件，错误排除合法的前缀复用。`request_builders.py:65-78,160-168` 的 `ref_vq_fingerprint()` 只 hash 全部十行参考 codes，不 hash 含目标文本的完整 prompt；`model_runner.py:324-344` 实际处理 `req.prefix_len`。舞台改为 `same cached prefix → can share KV`，双语正文说明 `extra_key` 防止不同参考声音仅因 code 0 相同而共享 radix KV；相同参考、相同前缀但目标后缀不同仍可复用共同前缀，匹配不保证缓存仍命中。
- [x] [k1] 第 5 步双语深入讲解已补 `(raw 的文字 embedding + 十个 DAC embeddings) ÷ sqrt(11)` 和符号来源，第 7 步也已补符号来源表。独立对照 `model_runner.py:62-76,148-191`、`audio_decoder.py:597-612` 通过。
- [x] [k1] 第 6 步 EOS、LENGTH 的结束工作和 ABORT 输出已改为 `var(--gen)` 橙色，保留声音使用 `var(--accent)` 蓝色；协调截图与独立组件复核通过。
- [x] [k1] 第 7 步灰色尾巴和徽标一起移动，LoopProgress 不再把尾巴标红；旧 `s === 6` 焦点分支已移除。英中桌面／手机相位记录只看到一枚灰尾，未见焦点框与灰尾同时抢焦点。

源码复核固定到 `sglang-omni@3a31bd72e034db37ce5115a03dd4827b449683be`。40/45/20/512 窗口、Fast 第 0 次加九次选择、KV 生命周期、EOS／长度／中止边界、非流式最多八个与最多等 2 ms，以及章内算术均有依据；未发现其他实现或算术错误。

两轮机械检查均通过：57 页 `build`、8 步 `transcript` 且无生成差异、`readability`、`deep-check 11`、`zh-check`、中英 360/390/430 px `mobile`。截图目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/coord-omni11-20261126-0830/`；协调人已读取第 4、6 步中文桌面图和第 7 步中文手机全页图。未跑真实模型、GPU benchmark 或音频质量评测，主人最终视觉验收仍待。

### 修复复审：Omni 11 `81c6580`

- [x] [k1] 修复队列项 `81c6580dad2932ea2052340d6d358cd8f684a2b2` 已完成独立冷读、pinned 源码、算术、上游对照、机械门、协调截图和动画相位复审；本证据写入后只删除对应队列行，不把结果记为通过。

结论：**六项旧未决项关闭五项；第 5 步仍把完整 prompt 相同误写成 KV 复用的必要条件，非视觉复审不通过。** 独立 R1–R5 **80/80**，原十个非视觉项 **159/160**，只有第 5 步原 #10 扣 1；同根冷读洞 **1 个**，不重复扣分。协调人按 36 张实图和 16 个相位视图补评 R6 **16/16**、原 #4/#5 **32/32**，原十二项合计 **191/192**；这些视觉分不抵销上述事实错误。

独立复算通过：第 1 步 `40 × 10 = 400`、`40 × 2,048 = 81,920`；第 2 步 `ceil(44,100 ÷ 2,048) = 22`、补位 956；第 6 步 `4096−1−1000 = 3095`、有效预算 1,024；第 7 步输入 `40+65+25=130`、重读 40、输出 90F、512 采样点约 11.61 ms；第 8 步 B 补 50 帧。中英公式、符号表和构造值一致。上游 `ca3ed92` 第 20 章的小窗口取舍已正确继承，没有搬用 Qwen 的 25／10 帧或 H200 实测。

协调人在固定提交快照跑了 60 页 `build`、8 步 `readability`、`transcript` 且与 pinned 文件逐字一致、Omni `deep-check 11`、`zh-check`、英中 360/390/430 px `mobile`，全部通过。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1041-omni11/`。协调人已读取英中 8 步桌面和 390 px 手机共 32 张舞台图，以及第 5／7 步 4 张双语深入讲解图，合计 **36 张**；未见新增重叠、裁切或出界。英文桌面和中文手机的 16 个相位视图记录为焦点位置 `0,4,3,11,0,0,0,4`，第 7 步有 3 个灰尾位置；任何视图都不超过一个焦点或灰尾。代表图 `shots/zh-phone/s7.png`。未跑真实模型、GPU、服务或音频质量评测。

### 修复复审：Omni 11 `1df0d34…d86329d`

- [x] [k1] 修复队列项 `1df0d34209f2560d7e3aa29e8fd92a1313d0f1c1` 和记录提交 `d86329dd1c26e9098433987d5e301e0131ad9656` 已完成独立冷读、pinned 源码、协调机械门和真实截图复审；本证据写入后删除对应队列行。

结论：**GO。第 5 步 cached-prefix 修复关闭了上一轮唯一内容项，未发现新的必修或应修。** 独立 R1–R5 **80/80**，原十个非视觉项升为 **160/160**。协调人沿用 `81c6580` 已读 16 个相位视图的 R6 **16/16**，并用本轮第 5 步实图复核原 #4/#5 **32/32**；原十二项合计 **192/192**。本提交只改第 5 步静态文字和深入讲解，没有动画逻辑变化，因此不重评动画相位，也不把这次通过说成主人最终产品验收。

独立核对确认：组件、MDX、双语深入讲解和 transcript 已统一为相同且仍缓存的前缀可复用 KV；`extra_key` 对全部十行参考 codes 做指纹，不同参考声音不会只因 code 0 相同就共享 radix KV；相同参考和前缀即使目标后缀不同也可复用共同前缀，匹配不保证 cache hit。pinned `request_builders.py:65-78,160-168` 和 `model_runner.py:324-344` 支持，`same full prompt` 的旧必要条件没有残留。评分记录正确区分作者文本复核、继承的协调视觉分和主人验收，未引入假满分。

协调人在固定 `d86329dd1c26e9098433987d5e301e0131ad9656` 快照完成 60 页 `build`、8 步 `readability`、`transcript` 且与 pinned 逐字一致、`deep-check 11`、`zh-check`、英中全章及中文第 5 步 360/390/430 px `mobile`，全部通过。已读取第 5 步英中桌面、390 px 手机、caption 下部和双语深入讲解打开图共 **10 张新 PNG**，未见新增重叠、裁切或出界，cached-prefix 与 fingerprint 文字完整可读。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1146-omni11.DROZQK/`，代表图 `shots/deep-en/11-fish-s2-pro-en-s5.png`。未跑真实模型、GPU、live cache-hit、服务或音频质量评测。

## 本轮共同证据与边界

- 主 checkout 只保留原有的三个非 HMZ 修改：`scripts/lib/browser.mjs` 和 Omni 08 两份深入讲解。本轮所有新评审都在干净归档或副本运行，未 pull、还原或提交这些修改。
- 主 checkout 相对上游为 **448/0**；12:08 分别 fetch 后 `origin/tutorials...upstream/main` 为 **538/0**，`origin/tutorials=ef8203a`、`upstream/main=ca3ed92`。上游是当前分支祖先，没有新上游提交可移植。Omni 08 的播放连续性差距和 Omni 11 第 7 步的小窗口权衡均已修复并复核。上游没有 Voxt 或 ML Systems 书，无法做同章对照。
- 12:08 时 `review-pending` 为空。ML 08、10、12、Omni 11、12、13、Voxt 08、10、11 和对应评分卡／报告的已审行均在证据写入后删除；销项只表示对应稿件完成协调复审，不表示未决项通过。journal 已保存 d 至 11:54、k2 至 11:57、k1 至 12:02 的活跃报告，未据作者 GO 或评分销项。
- 多章仍需要真实页面的英中桌面、手机和深入讲解视觉验收；机械通过不等于视觉通过。

### 评分卡复核：ML 10／12 `fe45042`

- [x] [k2] `fe450420c033e2bbfb7ab8cd441debedf140e790` 已对照前述独立评审逐行复核；本证据与下面两条 ML 13 证据写完后再删除对应队列行。

结论：**记录同步 GO。** 此提交只改 ML 10、ML 12 两份评分卡。ML 10 的 9 行和 ML 12 的 8 行均改为协调 R1–R5 与协调原十二项，逐步合计分别是 **90/90、216/216** 和 **80/80、192/192**；旧「作者文本自检」「未重评」表头及分数不再残留，与已审教程结论一致。没有教程源码变化，因此不重复跑机械门。

### ML 13 两步切片：`0181848`、`eb4db85`

- [x] [k2] 已在固定 `eb4db854ae7854a69c5faab54ec8e67d1f46b115` 快照检查这两步的组件、双语深入讲解、transcript、机械门和实际相位图；整章 verdict 以最终固定 `127fa69` 为准。

结论：**两步切片完整 EVAL NO-GO。** 第 1 步的红框依次指向整条调用与拆开记录，第 2 步的红框依次指向动作、工具回复和 mask；实际读图只看到焦点移动，没有演示 token 记录合并或 mask 从响应位置逐项赋值。旧切片不能据静态场景规则替代 EVAL §6 的机制动画分。

固定快照通过 60 页 build、两步 readability、两步 transcript 重生成且与 pinned 逐字一致、`deep-check 13`、`zh-check`、英中全章及中文两步 360/390/430 px mobile。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1321-ml13-eb4.FVzw0U`，目录有 33 张 PNG；协调人读取了两步英文 phase 图，代表图 `shots/en-s1-phase3.png`、`shots/en-s2-phase4.png`。未跑真实训练、rollout、工具调用或 benchmark。

### ML 13 七步稿：`c0a4c1b`、`7952d5c`、`206ead1`、`5fd9514`、`bd4145f`、`127fa69`

- [x] [k2] 上述完整提交范围已在固定 `127fa695458c307aef401118e6af73a175540ec0` 快照完成独立冷读、源码／算术、机械门、77 张实际 PNG 和动画相位复审；后续 `f95e1f2`、`e598b85` 均不在本轮 verdict 内。

结论：**完整 EVAL NO-GO，本章仍未完成。** 章内只有计划 8 步中的 **7 步**。独立 R1–R5 为 **58/70**，逐步 **9、9、8、8、8、8、8**；原十个非视觉项为 **123/140**，逐步 **19、19、16、18、18、17、16**。协调人按实际读图补评机制 R6 **10/14**，逐步 **1、1、2、1、2、1、2**；第 3、5、7 步有顺序 reveal，第 1、2、4、6 步主要移动红框，没有直接演示 token 合并、mask 赋值或停止条件本身。静态原 #4/#5 为 **24/28**，逐步 **4、3、4、3、4、3、3**；原十二项合计 **147/168**。这些静态场景分不替代机制动画硬门。

英文手机是独立硬门失败：第 7 步图例在 360／390 px 各出界 **7 px**，430 px 出界 **8 px**，`mobile` 报告 3 个 failure。实图另见第 **2、4、6、7** 步桌面卡片正文越过自己的卡片边界。代表图 `shots/en-phone-390-s7.png`。

内容返工仍需覆盖：第 1 步 `P P = 2` 与 `P = prompt (2)` 的记号冲突；第 2 步 `Mask 1 learns` 的主体错误；第 3 步缺 assistant generation prompt；第 4／5 步 `dicts`、`key k` 冷读不清；第 6 步手机过渡和范围收窄；第 7 步混用 `ToolAgentLoop`／`AgentLoop`，并无条件重复下一轮。双语深入讲解的 `D/B/R/P/E` 跨步改变含义。评分卡仍声称组件无 phase、只记录第 1 步并给静态满分，仓库 progress 也仍写「第 1 步草稿、计划 8 步」，均须按最新协调结果重写。

固定快照通过 60 页 build、7 步 readability、7 步 transcript 重生成且与 pinned 逐字一致、`deep-check 13`、`zh-check`、中文全章及中文逐步 360/390/430 px mobile；英文 mobile 按上述 3 项失败。证据目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1326-ml13-127.PuhMNv`。协调人已读取全部 **77 张**当前 PNG：17 张英文桌面 phase、10 张中文手机 phase／final、30 张英中三宽度手机和 20 张双语深入讲解；未跑真实模型、训练、rollout、工具调用、GPU 或 benchmark，主人最终验收仍待。

### ML 13 八步稿：`f95e1f2`、`e598b85`、`bae4808`

- [x] [k2] 三个提交已在固定 `bae48083cf5dcf5b6c88a39f0e9b8963c603e970` 干净快照完成独立冷读、源码／算术、机械门、静态图和修正后的相位图复审；后续 `fd898c8`、`229fd84`、`016e346` 不在本 verdict 内。

结论：**内容、静态场景与机械门 GO；完整 EVAL 仍 NO-GO。** 八步 R1–R5 **80/80**，逐步均 10；原十个非视觉项 **160/160**，逐步均 20；静态原 #4/#5 **32/32**，逐步均 4；原十二项 **192/192**。协调人按实际读取的中英相位图评机制 R6 **11/16**，逐步 **1、1、2、1、2、1、2、1**。第 3、5、7 步让对象和箭头按顺序 reveal；第 1、2、4、6、8 步的所有卡片和数值始终可见，只移动红框，属于动态导读，未演示各自深入讲解中的状态生成、mask 赋值、停止分支或 padding／mask 形成。因此作者记录中的机制 **16/16** 和八步易读满分不成立，必须按本 verdict 同步评分卡与 progress。

旧内容洞和显示回归已关闭：第 1 步统一 `P = 2`，第二次上下文 `2+4+3=9`、响应 `4+3+5=12`；第 2 步动作 9 个学习、观察 3 个跳过但保留上下文；第 3 步 dummy 6、完整 9、delta 3；第 4 步双图片路径，第 5 步按 key  concat 得 `2+1=3`，第 6 步三个备选出口和 `done=True` 不追加 O，第 7 步 AgentLoop 职责与手机图例，第 8 步 `7+5=12`、两种 mask 及标签均一致。跨步 `A → O → B`、mask 顺序与响应长度无冲突。第 2／4／6／7 步旧卡片越界和英文第 7 步手机出界未在当前实图复现。

固定快照通过 60 页 build、8 步 readability、8 步 transcript 重生成且与 pinned 逐字一致、`deep-check 13`、`zh-check`、中英全章及中文逐步 360/390/430 px mobile。协调人已读 32 张双语桌面／手机静态 PNG、四张静态 contact sheet，以及修正后 **80 张**相位 PNG 合成的 8 张英文桌面和 8 张中文手机 contact sheet。早期 64 张相位图因 reload 后统一等待而只拍到终态，已明确作废，不计入动画证据。代表图 `shots/en-phase-sheets-v2/s8.jpg`、`shots/zh-phone-phase-sheets-v2/s8.jpg`；证据根目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-ml13-bae.PGy85q`。未跑真实模型、训练、rollout、工具调用、GPU 或 benchmark，主人最终验收仍待。

### ML 13 第 1–3 步动画：`fd898c8`、`229fd84`、`016e346`

- [x] [k2] 三个提交已在固定 `016e3460ea51c0dbe63a56c4757d238d59595050` 干净快照完成独立源码、机械门和中英相位图复审；本证据写入后只删除这三条队列，后续 `efe6247`、`8a88632`、`23e9a9f`、`1b257ff` 不继承本 verdict。

结论：**内容与静态场景 GO；完整 EVAL NO-GO。** R1–R5 **80/80**、原十个非视觉项 **160/160**、静态原 #4/#5 **32/32**、原十二项 **192/192**。机制 R6 **13/16**，逐步 **2、2、2、1、2、1、2、1**。第 1 步依次拼出 `P → P+A+O → P+A+O+B`，第 2 步依次出现观察的 mask 0 和完整响应 mask，第 3 步从完整 9 格中取出 3 个 Δ，均直接演示对应机制。第 4 步仍只依次照亮两张已有结果卡，第 6 步只照亮三个始终可见的出口，第 8 步只照亮既有 padding 和 mask 文本；它们没有让图片复制、退出状态或 padding／mask 在相位中形成。

固定快照通过 60 页 build、8 步 readability、8 步 transcript 重生成且与 pinned 逐字一致、`BOOK=ml-sys node scripts/deep-check.mjs 13`、`zh-check`、英中全章及中文第 1–3 步 360/390/430 px mobile。英文 mobile 首次因并行浏览器争用卡住，相关协调进程已停止；串行重跑全部通过。协调人实际读取 **80 张**相位 PNG 合成的 **16 张** contact sheet：八步英文桌面与八步中文 390 px 手机，未把源码判断当作读图结论。所见第 1、2、3 步 token／mask／delta 随相位形成，第 4、6、8 步仍只是动态导读；未见新增重叠、裁切或出界。代表图 `.bot/out/coord/shots/en-phase-sheets/s1.jpg`、`.bot/out/coord/shots/zh-phone-phase-sheets/s8.jpg`，证据根目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-ml13-016.bBlZ2x`。未跑真实模型、训练、rollout、工具调用、GPU、benchmark 或 reduced-motion 动态切换，主人最终验收仍待。

### ML 13 第 4–7 步动画：`efe6247`、`8a88632`、`23e9a9f`、`1b257ff`

- [x] [k2] 四个提交已在固定 `1b257ff30f752b92df667cb3e76e8d1a1ca96bb1` 干净快照完成独立源码、机械门和中英全部相位实图复审；本证据写入后只删除这四个队列项，后续 `8d85c17`、`6edd684`、`3d0dba9`、`c0ab0de`、`34e6233` 不继承本 verdict。

结论：**完整 EVAL NO-GO。** R1–R5 **79/80**，逐步 **10、10、10、9、10、10、10、10**；原十个非视觉项 **159/160**，逐步 **20、20、20、19、20、20、20、20**；静态原 #4/#5 **32/32**，原十二项 **191/192**。机制 R6 从 `016e346` 的 **13/16** 升为 **15/16**，逐步 **2、2、2、2、2、2、2、1**。内容扣分、transcript 硬门和第 8 步机制分都不能由作者自评满分或队列销项代替。

- [x] [k2] 第 4 步现在依次形成观察图片、rollout 的 `initial + O` 和训练字典 `T0/T1`，第 6 步分别形成 `COMPLETED`、`TRUNCATED`、`COMPLETED`，不再只照亮已有结果卡；两步各升为 **2/2**。第 5 步保持 `T0 + T1 → concat → training input` 的直接形成过程，第 7 步保持请求、动作、工具调用、工具回复及下一轮回流的顺序，均 **2/2**。
- [ ] [k2] 第 4 步删除了「训练 dictionaries 排除 `input_ids` 和 `attention_mask`，token 已由 Step 3 单独保存」的限制。pinned slime `examples/geo3k_vlm_multi_turn/rollout.py` 对两个字典都排除这两个键，当前 `Q = 2 bundles` 和 `field name → tensor` 没有说明边界；第 4 步内容与静态原项各扣 1，后续字典改名提交不自动关闭此项。
- [ ] [k2] 第 8 步仍只依次照亮四张已有摘要卡，空 padding 格、response mask 和 attention mask 没有在相位中形成，维持 **1/2**。 reduced-motion 也仍依赖无条件 Svelte transition，本轮未把「支持 reduced-motion」的文字记录当作动态切换验证。
- [ ] [k2] pinned transcript 不可复现。默认重生成两次彼此一致（`repeat_cmp=0`），但都与 pinned 不同（`pinned_cmp=1`），默认 **1704 words**、pinned **1671**；多出相位相关的 `B`、mask、`Δ`、图片和状态标签。另以 `WAIT=6000` 重跑仍 `pinned_cmp=1`，为 **1729 words**，因此不能归因为随机失败，也不能把作者所述固定等待当作已通过。需固定可复现的采集相位并同步 pinned transcript。

固定快照通过 60 页 `build`、8 步 `readability`、`deep-check 13`、英中全章 360/390/430 px `mobile`、`zh-check`、中文第 8 步独立字体门和 `016e346..1b257ff` 的 `git diff --check`。协调人实际读取 **34 张英文桌面 + 34 张中文 390 px 手机**有效相位 PNG 合成的 **16 张** contact sheet；误拍的 10 张 Step 9 PNG 不属于本章并已排除。未见新增重叠、裁切或出界，静态视觉分维持。证据根目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-ml13-1b.nDiKHL/`，代表图 `.bot/out/coord/shots/en-phase-sheets/s4.jpg`、`.bot/out/coord/shots/zh-phone-phase-sheets/s8.jpg`。未跑真实模型、训练、rollout、工具调用、VLM、GPU、benchmark 或 reduced-motion 动态切换，主人最终验收仍待。

### ML 13 第 8 步动画与后续修正：`8d85c17`、`6edd684`、`3d0dba9`、`c0ab0de`、`34e6233`

- [x] [k2] 五个提交已按 oldest-first 完成 pinned diff、最终 `34e6233` 机械门和中英全部相位实图复审；本证据写入后只删除这五个提交及重复队列行，不把队列清空记为 GO。

结论：**完整 EVAL NO-GO。** 最新 R1–R5 **79/80**，逐步 **10、10、10、9、10、10、10、10**；原十个非视觉项 **159/160**，逐步 **20、20、20、19、20、20、20、20**；静态原 #4/#5 **32/32**，原十二项 **191/192**。机制 R6 升为 **16/16**，八步均 **2/2**。内容缺项、默认 transcript 硬门和失真评分卡仍未关闭。

- [x] [k2] `8d85c17` 的第 8 步动画增量 **GO**：实图依次显示 S2 的 5 格右侧 padding、response mask 的 12 格和 attention mask 的 12 格，不再只是照亮摘要卡；该步由 **1/2** 升为 **2/2**。章末问题也已指向可见的 `A`、`O` 和训练 batch。
- [x] [k2] `6edd684` 的继续条件修正 **GO**：第 7 步明确要求有效工具调用、`O` 有余量且轮数未满才重复，并保留同一 `request_id u`；没有再把有余量写成充分条件。
- [x] [k2] `3d0dba9` 的类型改名 **GO**：`D0/D1` 表示 processor dictionaries，`T0/T1` 只表示其中张量，第 5 步按共有 key concat 的关系一致；但改名不恢复字段排除边界。
- [x] [k2] `c0ab0de` 的样本改名 **GO**：`S1/S2` 不再与动作 `A/B` 冲突，舞台、双语深入讲解和 pinned transcript 一致。
- [ ] [k2] 第 4 步仍漏掉 pinned slime 的限制：两个训练 dictionaries 都排除 `input_ids` 和 `attention_mask`，token 已由 Step 3 单独保存。`34e6233` 的评分卡还把「字段排除」列为应删除的图上外信息，不能据此撤销已核实的内容洞；须双语恢复该边界。第 4 步 R1–R5 与非视觉原项各维持 **-1**。
- [ ] [k2] `WAIT=6000` 重生成与 pinned 逐字一致（`pinned_cmp=0`，两者 **1793 words**），但默认重生成仍不一致（`pinned_cmp=1`，默认 **1744 words**）：默认结果漏掉第 7 步末相位的 `ToolAgentLoop adds mask 0`、`P+A+O → server`、`A/O`，以及第 8 步 attention mask 数字。作者只记录固定长等待不能替代默认 transcript 可复现硬门；须让默认采集稳定落在相同末相位，或同步采用可复现的采集契约。
- [ ] [k2] `34e6233` 的记录同步 **NO-GO**：评分卡和仓库 progress 仍写 **80/80、160/160、0 洞**，逐步第 4 步也写满分。应按本 verdict 改为 **79/80、159/160、191/192**，保留第 4 步和默认 transcript 未决项；机制 **16/16** 可以记录，但不能抵销内容硬门，也不记 `complete-under-EVAL`。

固定 `34e6233321b41bd3791693d968b4a025eee0ec06` 评审副本通过 60 页 `build`、8 步 `readability`、`deep-check 13`、`WAIT=6000` pinned-identical transcript、英中全章 360/390/430 px `mobile`、`zh-check` 和 `1b257ff..34e6233` 的 `git diff --check`；默认 transcript 如上失败。协调人实际读取 **33 张英文桌面 + 33 张中文 390 px 手机**有效相位 PNG 合成的全部 **16 张** contact sheet，未见新增重叠、裁切或出界。证据根目录 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-ml13-34e.T8bSMt/`，代表图 `.bot/out/coord/shots/en-phase-sheets/s8.jpg` 与 `.bot/out/coord/shots/zh-phone-phase-sheets/s8.jpg`。未跑真实模型、训练、rollout、工具调用、VLM、GPU、benchmark 或 reduced-motion 动态切换，主人最终验收仍待。
