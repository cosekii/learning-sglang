# 第 30 章评分卡 · Two stages, four microbatches

## 2026-12-14 作者复核 · ML-180 Step 1 与 Step 1→2 接缝

**ML-180 保持开放；本节是作者材料，不转成协调 verdict。** 独立 reviewer 终审 GO。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 1 | 12 | 模型需要 26 GB，一张卡只有 16 GB，所以两张卡分层装；A 先用一张再用另一张，还是留下两格空闲。 | 24 | 0 / 0 | GO |

- Step 1 在气泡网格前先给明标构造的显存例：八层各 3 GB，权重共 24 GB；KV 另计两份各 1 GB。单卡需要 26 GB，超过 16 GB；拆成两段后每段有 12 GB 权重和 1 GB KV，合计 13 GB，装得下。两条显存条共用 26 GB 尺度和 16 GB 标线，手机随后把详细条收进等价算式，不丢机制。
- `PP_MEMORY` 从每层权重、每段 KV、层数和段数推导全部数值并带漂移断言。双语 deep 和 MDX 明确这不是实测，也不表示 PP 是唯一部署办法。
- 定向矩阵 **18 entries、66 stage states（含 2 reduced）、8 drawer states、48/48 机制相变、failures=[]**，覆盖英中桌面、英中 360／390／430、直接打开、Step 2 返回和 reduced motion。最低可见 SVG 字 **11.2984375 CSS px**，手机 controls 最大底边 **839.515625 < 844**。
- 独立 reviewer 终审 **12/12、24/24、0＋0 洞 GO**，并核对 Step 2 串行基线接缝。这是作者材料，不转成协调 verdict；PNG 目检和真人儿童冷读未运行。

## 2026-12-14 作者复核 · ML-179 Step 3 与 Step 2→3→4 接缝

**ML-179 保持开放；本节是作者材料，不转成协调 verdict。** 独立 reviewer 终审 GO。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 3 | 12 | 每个 batch 装两个请求，电脑先做 A，再做 B，又回到 A，因为它保存了 A 的位置。 | 24 | 0 / 0 | GO |

- Step 3 先限定构造网格不表示默认一请求一格，再用两个构造请求列表展示真实的多请求 decode 结构。`running_mbs[mb_id]` 恢复保存的 running batch，真实顺序由共享数据派生为 A→B→A，C 只属于构造网格。
- stage 0 的 non-last 路径逐相执行 launch current → process previous result → send current proxy；末段发送 outputs。单请求反例只排除同一请求尚未生成的未来 token。
- 独立 reviewer 前两轮分别指出 batch 连续性、rank 作用域、术语负担、手机字段和终相断链；修订后终审 **12/12、24/24、0＋0 洞 GO**。真人儿童冷读未运行。

## 2026-12-14 协调固定复审 `b5fb932a470c` · Steps 1／7／8 及相邻接缝

**ML-177 关闭；Steps 1／7 scoped GO，Step 8 scoped NO-GO；不扩成其他步或全章 verdict。** 新增 **ML-198（P1）** 记录 Step 8 的手机纵向阅读断裂。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 1 | 12 | 同一组请求分成四个 microbatch，依次经过两张 GPU；slot 的含义不在后文改变。 | 24 | 0 / 0 | GO |
| 7 | 12 | 两张卡可以重叠处理不同 microbatch；同一组先 S0 后 S1 不等于两卡永远串行。 | 24 | 0 / 0 | GO |
| 8 | 12 | 把 microbatch 再拆成 chunk 后，两段流水线按顺序交接并重叠工作。 | 23 | 0 / 1 | NO-GO · ML-198 |

- ML-177 的术语与对象含义缺口已闭合：request group、microbatch、slot、decode／prefill、chunk 和 KV 在所属位置解释，Steps 1／7／8 的网格不再换义。
- 探针 **30 entries、108 stage＋6 reduced states、72/72 机制检查**，最低 **11.2984375 CSS px**。189 条失败中 **160 条**为过期 exact-string 断言，**29 条**为 Step 8 的真实手机几何失败；Steps 1／7 无 scoped 失败行。
- Step 8 的 controls 底边为 **1495.546875–1714.890625 CSS px**，超过 **844 px** 手机视口，故原十二项布局项记 23/24、最终显示洞为 1。代表图 `state/coord-1214-1341-review/ml30-s8-zh-390-final.png`。
- 固定 build **137 页**，八步 readability、deep-check、英中 360／390／430 px 通用 mobile 通过；transcript 两次 SHA-256 同为 `79d9a8938a059ec4fb971db3fba59eaeb15bffbb8fbc1d008ea79bb1c89e4680`。通用 mobile 通过不抵消定向几何失败。
- 证据 `state/coord-1214-1341-review/fixed-review.md`、`ml177-report.json`。独立冷读因 API key 未授权未运行；真实儿童冷读、真实模型／GPU／部署和辅助技术验证未运行。
