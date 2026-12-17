# 第 16 章评分卡 · Recover a false barge-in

## 2026-12-15 作者 scoped 复审 · Omni-144 Step 2 与 Step 1→2→3 接缝

**作者材料，finding 保持开放，不转成协调 verdict。** 独立 reviewer 终审 **GO**：Step 2 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**，Step 1→2→3 接缝通过。初审与后续复审曾指出 unsupported 输入、来源范围、手机身份、A1 状态回退、术语负荷、输出焦点和色块缺口；均已修复后复核。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 2 | 12 | 一种语音转文字方式让回答等着，还留下两段声音；另一种让回答停下，丢掉那两段。 | 24 | 0 / 0 | GO · Omni-144 作者材料 |

- 同一构造请求 R 进入独立运行 S／U。两者都开启内部选项、使用自动 turn detection 并保留 `reply_owner = Dialog`。S 使用整段结束后返回 final 的 `openai_transcription`，创建 sources 和 policy，再由 `speech.started[S1]` 触发 `yield_output`，A1 已听完，A2／A3 暂存，模型工作继续。U 使用固定测试里的 `streaming_transcription` 替代品，ASR predicate 失败，没有 sources 或 policy，走普通 `INTERRUPT`，A2／A3 没听到并请求取消旧工作。
- Step 3 保留 Run S、request R 和 S1，phase 0 即为 A1 已听完、A2／A3 暂存，不再把 A1 回退成播放中。手机保留同一身份和结果，A2／A3 仅在状态相同处合行。
- 图、policy、Dialog、整段 ASR、turn detection 和 `yield_output` 均在首次使用处用大白话解释。输出相高亮跟随变化的运行，蓝／橙／红三色各有独立色块。剩余 resolver predicate 明确标为舞台不展开，并列出 `overflow = "block"`、改道事件、`SESSION_CONTROL_INTERNAL` 和 `SEGMENTATION_MODE` 的出处。
- `.bot/out/omni144-audit/report.json`：**31 entries、91 stage states、3 reduced、4 seam、8 drawer states，72/72 mechanism changes，M=1／S=0／F=0／X=0，failures=[]**。最低可见 SVG 字 **10.80625 CSS px**；67 个手机状态最低字 **11.83646 CSS px**，controls 最大底边 **841.890625 < 844**。抽屉焦点、展开、document／drawer／KaTeX／table 横溢检查全过。
- build **137 页**；transcript 连跑均 **5 steps、0 flags**，SHA-256 同为 `6f013b8baa3fe5573f2ec96ac5017f3084af47e632642fbcba1d95bd77646bcf`；五步 readability 均 **0 mechanical problems**；deep-check **ok（5 steps）**；zh-check **all clear**；本章英文、中文及 Step 2 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- 本评分卡只覆盖 Step 2 与相邻接缝，不给 Steps 1、3、4、5 新的独立内容分。真人儿童冷读、PNG 目检、真实模型／GPU／部署、辅助技术和全站回归未运行。

## 2026-12-15 协调固定复审 `75813951` · Omni-144 Step 2

**Omni-144 关闭。Step 2 与 Step 1→2→3 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** 不扩全章，后续提交不继承本 verdict。

- 协调主线程核对同一请求 R 的独立 S／U 运行、准入条件与 `E=O∧A∧G`：支持图创建 sources／policy 并走 `yield_output`，不支持图走普通 `INTERRUPT`；Step 3 保留 R、S1 与 A1 已听完的身份和状态。
- 固定 build **137 页**；readability、deep-check、zh-check、英中目标 mobile 通过；transcript 双跑同 SHA-256 `6f013b8baa3fe5573f2ec96ac5017f3084af47e632642fbcba1d95bd77646bcf`。
- 协调审计 **13 stage entries、101 stage states、8 deep entries、failures=[]**；最低可见 SVG 字 **10.80625 CSS px**，手机 controls 最大底边 **841.890625 < 844**。
- 主线程实读中文手机 Step 2 与英文桌面 Step 3 代表图，未见文字碰撞、出界或纵向阅读断裂。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。

## 2026-12-17 · Omni-74 徽标范围（lane k1）

- 五步都改变回答声音、policy、识别组或模型工作的状态，正常模式继续显示 `loops／循环`；五步在 reduced-motion 下都隐藏徽标。底层恢复机制未改。
- general reviewer 给第 13–18 章 **scoped GO**。本组审计 **82 entries**，本章占 **10 entries**，`failures=[]`；build 139 页、transcript、readability、deep-check、zh-check、英中目标 mobile 全过。
- 这是徽标归属修复，原评分不变。PNG 目检、真实儿童冷读和全站回归未运行。Omni-74 全书范围保持开放。
