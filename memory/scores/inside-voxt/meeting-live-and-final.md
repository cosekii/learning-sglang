# 第 13 章评分卡 · Live first, final later

## 2026-12-15 lane d · Voxt-139 rev3 · Steps 1–4 scoped

**Voxt-139 保持开放，不宣布整章完成。** 本轮修正第 1 步的回指与重复解释，并修复第 1、2、4 步的中文手机显示缺口。Step 1 仍是 held reveal；真实儿童冷读和人眼视觉复核未运行，因此不记 12/12、24/24 或分数提升。

| 步 | 易读（本轮已核证据） | R1 小学生复述 | 原十二项 | 内容洞 | 最终显示洞 | 未覆盖 |
|---|---|---|---|---|---|---|
| 1 | R1–R5 10/10；R6 为 H，视觉 unrun | 会议先边说边出草稿，结束后再读录音写终稿。 | 不合计；#4／#5 视觉 unrun | 0（qwen3 代理） | 0（DOM 几何） | H、真实视觉与儿童冷读 |
| 2 | R1–R5 10/10；R6 2/2（DOM 机制变化） | 直播行先变长，停顿后存起来，工作行重新空出来。 | 不合计；#4／#5 视觉 unrun | 0（qwen3 代理） | 0（DOM 几何） | 真实视觉与儿童冷读 |
| 3 | R1–R5 10/10；R6 2/2（DOM 机制变化） | 麦克风重读失败也继续读系统音轨，只替换认完的那份。 | 不合计；#4／#5 视觉 unrun | 0（qwen3 代理） | 0（DOM 几何） | 真实视觉与儿童冷读 |
| 4 | R1–R5 10/10；R6 2/2（DOM 机制变化） | 远端只收 40 秒时，60 秒录音切成 0–40 和 39–60 两块。 | 不合计；#4／#5 视觉 unrun | 0（qwen3 代理） | 0（DOM 几何） | 真实视觉与儿童冷读 |
| 5 | 本轮未评 | — | — | — | — | 不在 Voxt-139 rev3 范围 |
| 6 | 本轮未评 | — | — | — | — | 不在 Voxt-139 rev3 范围 |
| 7 | 本轮未评 | — | — | — | — | 不在 Voxt-139 rev3 范围 |

### 证据

- `.bot/out/voxt139-round3/matrix.json`：21 entries、42 个两态舞台状态、12 个 deep 状态，`failures=[]`；Step 1 为 H，Steps 2–4 为 M。最低可见 SVG 字号 11 CSS px，中文 390 px 最大 controls bottom 826.4，deep 横向溢出 0。
- `.bot/out/voxt139-round3/coldread.json`：`sequential: all previous ready chapters + current transcript` 的 qwen3 模拟读者逐步读 Steps 1–4，四步均复述机制且 `QUESTIONS: none`。它不是人类儿童。
- `vlm.json` 与 `vlm-figure-minicpm.json` 存在错读、漏答和颜色误判，不采纳为视觉 verdict。当前模型无图像输入，PNG 未由本模型目检。
- 硬门：build 137 页；transcript 两次 SHA-256 均为 `345c1244404efb1cf6db9276f2b02daebf739374014a81c9b134a230027cc448`；全章及中文 Steps 1／2／4 的三宽 mobile 通过；Steps 1–4 readability 均 0 mechanical problems；deep-check 7 步通过；zh-check all clear。
