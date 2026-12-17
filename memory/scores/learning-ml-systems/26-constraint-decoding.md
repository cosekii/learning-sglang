# 第 26 章评分卡

## 2026-12-17 lane k2 · ML-239 Step 6 作者返工

**Step 6 与 Step 5→6→7 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。finding 留协调固定复审，不自行关闭。**

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 6 | 12 | 每条记录各自数括号：`(` 加一，`)` 减一；还有左括号等待配对时，才能再收 `)`。 | 24 | 0 / 0 |

- 记录 A 每相只收一个字符，沿 `empty → ( → (( → (() → (())` 把同一条 `u` 更新为 `0 → 1 → 2 → 1 → 0`。独立记录 B 再组成 `()`，两条历史不共享。reduced-motion 末相保留两条路径、更新规则和拒绝结果。
- 基线复现 4 张预写卡与中文 390 px `captionTop=1203.0625`、`controlsBottom=1401.234375`。最终定向审计 **16 entries、100 stage states、8 deep states、`failures=[]`**；中文三宽 controls 最大底边 **792.40625 < 844 px**，最低可见字 **11.2984375 CSS px**。
- 独立 reviewer 复跑同矩阵同为零失败，终审 scoped GO、must-fix 0。build **139 页**；transcript 双跑同 SHA-256 `86a15b7d24d1f947ac2ed1c6db3ff3125a74314adfa39ee0bd90c656ae965513`；readability、deep-check、zh-check、英中目标 mobile 均通过。
- 中文跟进：`parserLastText` 与 `parserPathText` 只改显示层，中文路径从 `空` 开始，初态写 `开始`，最近字符写 `收下 )`，与中文 deep 的「最近字符」列一致；英文输出不变，transcript SHA-256 仍为 `86a15b7d24d1f947ac2ed1c6db3ff3125a74314adfa39ee0bd90c656ae965513`。审计新增中英语言泄漏负控，最终同为 **16 entries、100 stage states、8 deep states、`failures=[]`**；readability 与 build 复跑通过。
- 当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 XGrammar／服务器／GPU、辅助技术和全站回归未运行。

## 2026-12-16 协调固定复审 `a6da577f` · ML-196 Steps 2／5

**Steps 2／5、Step 1→2→3 与 Step 4→5→6 接缝均 scoped GO：每步易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。ML-196 关闭，不扩其他步、后续提交或全章。**

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 2 | 12 | mask 先排掉不合法 token，sampler 再从留下的 true／false 中选出 true；缓存不替 sampler 选字。 | 24 | 0 / 0 |
| 5 | 12 | 第一次只建一份 mask，后来两个 matcher 各自再查都会命中；构建完成不等于后来命中。 | 24 | 0 / 0 |

- Step 2 在概率出现后明确标出构造的 `SAMPLER PICKS true`，手机保留 prefix、六行记录和 `128,000/token × 4 tokens = 512,000 checks`。Step 5 以两次后续 `LOOKUP → HIT` 区分首次构建、共享 pending 与后续复用。
- 固定 build **137 页**，目标 readability／deep／zh／英中三宽 mobile 通过，transcript 双跑同 SHA。真实儿童冷读、实时动画 pacing、真实 XGrammar／server／模型／GPU 和辅助技术验证未运行。
