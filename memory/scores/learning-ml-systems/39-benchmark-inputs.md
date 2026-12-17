# 第 39 章评分卡

## 2026-12-17 ML-228 Steps 1／2／4：构造记录与筛选规则可复算（待协调固定复审）

- **范围**：只返工 Steps 1、2、4 及相邻接缝，不改 Step 3、Step 5、其他章、其他书或已接受的 ML-226。类型为「修旧」。章保持 `ready:false`，`transcript/README.md` 不含本章入口。
- **记录与筛选**：Step 1 标明 `DatasetRow = prompt text + prompt_len + output_len`，Step 2 给出 A(8,4)、B(11,6)、C(14,7)、D(16,8) 及 49 + 25 = 74。Step 4 逐相演自然 A–E、未检查 F，再演覆盖 A–D、未检查 E／F；台上写明 prompt ≥ 2、检查到的 output ≥ 2、合计 ≤ 10、覆盖 output=4、保留两行即停。自然选 B、E＝15，覆盖选 B、D＝18。未检查行不生成 `DatasetRow`，也没有 replay。
- **手机与颜色**：Steps 1／2／4 使用紧凑手机布局，保留同一记录与全部机制。`N = natural`、`O4 = output 4` 及中文分支名就地定义；X／Y 与 trace 卡不占用输入／输出语义色，Step 4 的 KEEP 使用所属分支颜色。终态 controls 最大底边 **843.797 < 844**。
- **独立 reviewer**：general reviewer 初审 **NO-GO**，指出 A–F 检查范围、手机上缩写、Step 1 提前使用 ratio、两处形状越界及颜色复用。逐项修正并重新生成 transcript 后，同一 reviewer 终审 **scoped GO**：Steps 1／2／4 均易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**，must-fix 0。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml228-audit/report.json` 为 **32 entries／108 stage states、24 deep states、`failures=[]`**，覆盖英中桌面与 390 px、direct／previous／reduced、Step 4 全部 14 相和双语抽屉；逐相比对 natural／override 的每行结果及 B、E／B、D 选择，检查 swatch 相交和结果行包含。最低可见字 **10.806 CSS px**。
- **硬门**：build **139 页**；transcript 连跑同 SHA-256 `7eaf956a66c999837e8c49b0dc13355f7dadfb4633bbe65175f61cb09567f6fe`、5 steps、0 flags；全章 readability **0 mechanical problems**；deep-check **ok（5 steps）**；zh-check **all clear**；本章英文 mobile 和 Steps 1／2／4 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 只用于生成与检查，交付前已恢复。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。真实儿童冷读、真实 SGLang／tokenizer／服务器／GPU、辅助技术和全站回归未运行。
- **证据边界**：代表图 `.bot/out/ml228-audit/s4-en-390-direct-p13.png` 与 `.bot/out/ml228-audit/s4-zh-390-direct-p13.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。ML-228 保持开放，新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 1 | 12 | 同样四个请求，X 的四行加起来是 74 个 token，Y 每行都是 16＋8，所以四行是 96 个。 | 24 | 0 | 0 |
| 2 | 12 | ratio 0.5 时，输入从 8 到 16 里抽，输出从 4 到 8 里抽；改成 1 后，只能抽到 16 和 8。 | 24 | 0 | 0 |
| 4 | 12 | 把检查到的输出改成 4 后，D 也能留下，所以入选行从 B、E 变成 B、D；留够两行就停，没检查的行不会变成请求。 | 24 | 0 | 0 |
