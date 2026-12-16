# 第 26 章评分卡

## 2026-12-16 协调固定复审 `a6da577f` · ML-196 Steps 2／5

**Steps 2／5、Step 1→2→3 与 Step 4→5→6 接缝均 scoped GO：每步易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。ML-196 关闭，不扩其他步、后续提交或全章。**

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 2 | 12 | mask 先排掉不合法 token，sampler 再从留下的 true／false 中选出 true；缓存不替 sampler 选字。 | 24 | 0 / 0 |
| 5 | 12 | 第一次只建一份 mask，后来两个 matcher 各自再查都会命中；构建完成不等于后来命中。 | 24 | 0 / 0 |

- Step 2 在概率出现后明确标出构造的 `SAMPLER PICKS true`，手机保留 prefix、六行记录和 `128,000/token × 4 tokens = 512,000 checks`。Step 5 以两次后续 `LOOKUP → HIT` 区分首次构建、共享 pending 与后续复用。
- 固定 build **137 页**，目标 readability／deep／zh／英中三宽 mobile 通过，transcript 双跑同 SHA。真实儿童冷读、实时动画 pacing、真实 XGrammar／server／模型／GPU 和辅助技术验证未运行。
