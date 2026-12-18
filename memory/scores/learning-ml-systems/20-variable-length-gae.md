# 第 20 章评分卡

## 2026-12-18 协调固定复审 `1b2ff65dee` · ML-240 Step 8

**Step 8 与 Ch.19 Step 6 → Ch.20 Step 8 消费者链及相邻接缝 scoped GO：12/12、24/24、0 内容洞、0 最终显示洞。ML-240 保持开放，只关闭本步已审范围。** 不扩其他步、后续提交或全章。

- 两种 chunk 形状共同得到的 **9/9 advantages** 接入同类型 actor loss 输入，再连接 gradient → weight update；明确 GAE 相同不等于完整训练相同。
- 固定 build **139 页**；目标 readability／deep／zh／英中手机门通过，transcript 双跑同 SHA-256 `03b96c9361437140b970fc3c432a0215b3bd4dbf6b7eb2da1a733398080d8ad6`。Step 8 审计 **16 entries、72 stage states、8 deep states、failures=[]**，最低可见字 **11.2981 CSS px**。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实训练／GPU／部署／辅助技术验证未运行。证据 `state/coord-1218-0050-review/fixed-review.md`。

## 2026-12-17 ML-240 Step 8：9 个优势分进入 actor loss、梯度和权重更新（待协调固定复审）

- **范围**：只修 Step 8 的 GAE 输出消费者及 Ch.19→20 接缝，不改其他步、其他章或其他书。Ch.19 Step 6 已由 `245b1a79c6` 提供前一章的 8/8 消费者示意。
- **完整消费者链**：末相把两种调用共同得到的 `9/9 advantages` 接入 Ch. 8 Step 4 的同类型 actor loss 输入，再连接 `gradient → weight update`。台上明确标为新增消费者示意，不写入 Ch. 8 的既有记录；GAE 相同不等于完整训练相同。两种 chunk 形状的输入、填充、row-chunk 和传递账全部保留。
- **手机呈现**：手机改为两个紧凑形状面板和一张消费者卡，仍逐项显示直接与默认调用的 `T_pad`、pad、row-chunk、carries，以及 9/9、actor loss、梯度、权重更新和两条边界。普通相位依次出现两种形状、匹配结果和消费者；reduced-motion 保留完整因果链。
- **独立 reviewer**：general reviewer 对 Step 8 与 Ch.19→20 接缝给 **scoped GO：易读 12/12、原十二项 24/24、内容洞 0、最终显示洞 0**，must-fix 0。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml240-audit/step8.json` 为 **16 entries／72 stage states、8 deep states、`failures=[]`**，覆盖英中桌面、英中三宽手机、direct／previous／reduced 和双语抽屉。最低可见字 **11.2981 CSS px**；手机 controls 最大底边 **842.796875 < 844**。
- **硬门**：build **139 页**；transcript 连跑同 SHA-256 `03b96c9361437140b970fc3c432a0215b3bd4dbf6b7eb2da1a733398080d8ad6`、8 steps、0 flags；Step 8 readability **0 mechanical problems**；deep-check **ok（8 steps）**；zh-check **all clear**；本章英文及 Step 8 中文三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。真实儿童冷读、真实训练／GPU、GAE 测试、辅助技术和全站回归未运行。
- **证据边界**：代表图 `.bot/out/ml240-audit/step8-zh-390-direct-final.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。ML-240 保持开放，新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 8 | 12 | 两种 chunk 形状都给出同样的 9 个优势分，actor loss 再用它们算梯度、更新权重；这不代表整个训练结果相同。 | 24 | 0 | 0 |
