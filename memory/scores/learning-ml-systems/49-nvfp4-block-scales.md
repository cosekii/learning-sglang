# 第 49 章评分卡

## 2026-12-19 Step 1：四个输入算出所属 scale block（待协调固定复审）

- **范围**：扩展 ML Systems 规划到 Ch.49，只交付 NVFP4 的 Step 1 与全书接线；章保持 `ready:false`。K=64 和四个输入是构造的精确算术算例，不是实测结果。
- **机制与来源**：固定 `Awesome/kernels/data_layout.md:228-246` 及 MLC `chapter_data_layout/index.md@3a24144defa6da03d4ab8a1dfcf513b18007d15f` 对应节。输入依次计算 `0 // 16 = 0 余 0`、`17 // 16 = 1 余 1`、`33 // 16 = 2 余 1`、`63 // 16 = 3 余 15`，再进入四组。`SF_K=64÷16=4` 始终表示总组数，不是揭示计数。
- **独立 reviewer**：pstack-reviewer 的配置模型不存在；general reviewer 两轮 NO-GO 后逐项修复首现术语、SFA/SFB 提前出现、静态 reveal、SF_K 双重含义、图外 deep 描述、手机加号语义、失效 current 图例和终相精确算式缺失。终审 **scoped GO：易读 12/12、原十二项 23/24、内容洞 0、最终 DOM 显示洞 0**，must-fix 0。动机项 1/2；真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml49-step1-audit/report-s1.json` 为 **10 entries、42 stage states（含 2 reduced）＋8 deep states、failures=[]**，M=1／S=0／F=0／X=0。逐相核对 `k//16`、余数、入组记录、终相四个精确算式、手机记录一致性、reduced-motion、双语抽屉、ARIA、文字几何和实际字号。最低桌面／手机字 **10.80625／10.08333 CSS px**，controls 最大底边 **837.734375 < 844**。负控把第一组期望终点改为 16，得到 **42** 个预期失败并以 1 退出。
- **硬门**：最终 build **144 页**；临时 ready 生成后恢复 `ready:false` 和 transcript roster，transcript 连跑同 SHA-256 `6026aad65fd7907675fec9d7c3db4bc818ac6b33317da42dc8af65a8834499a1`、1 step、0 flags；Step 1 readability **0 mechanical problems**；deep-check **ok（1 step）**；zh-check **all clear**；英中三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/ml49-step1/s1-zh-phone.png`。作者与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实指令／kernel／模型／GPU、辅助技术和全站回归未运行。zero-to-sglang 中英课程链接均返回 HTTP 200。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 1 | 12 | 把每个输入除以 16 并丢掉余数，商告诉它该进哪一组。 | 23 | 0 | 0 |
