# 第 20 章评分卡 · Close a realtime session

## 2026-12-15 协调固定复审 `2de30098` · Omni-146 Step 3 与相邻接缝

**Step 3 与 Step 2→3→4 接缝 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞。原 queued→drain 机制缺口关闭，Omni-146 关闭；中文手机文本越框新增 Omni-161（P2）。本章保持 `ready:false`，不扩全章。**

- 三个终态事件分别在相位 4／5／6 发送，相位 7 才以 1000 关闭 WebSocket；同一成功例与下一步失败例的边界清楚。固定 build **137 页**，目标 readability／deep／zh／英中三宽 mobile 通过。
- 协调审计 **13 stage entries、90 stage states（含 2 reduced）＋8 deep states，M=1，failures=[]**。transcript 间歇性 `.counter` harness 失败经直接页面读取与两次完整重跑排除；最终双跑同 SHA-256 `615cfa49e10f59dffbc6b63f0e847405c8329fd7ce8036a4fe4c54c8d1775f64`。
- 中文 390×844 direct phase 5 的 `response.done · cancelled/client_closed` 右边越出所属卡片 **6.208459811056855 CSS px**，故最终显示洞为 1。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1452-review/fixed-review.md`、`omni-text-bounds.json`。

## 2026-12-15 作者 scoped 复审 · Omni-146 Step 3 与相邻接缝

**作者材料，finding 保持开放，不转成协调 verdict。** 独立 reviewer 终审 **GO**：Step 3 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0（DOM 几何）**。Step 2→3 保持同一成功例，Step 3→4 明写另起失败例，接缝没有新增洞。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 3（含 Step 2→3→4 接缝） | 12 | 清理完成后，程序先发回答的最后文字，再发取消状态，再发 session 关闭回执，最后用 1000 关闭连接。 | 24 | 0 / 0 | GO · Omni-146 作者材料 |

- 相位 0–3 依次让 `response.output_text.done`、`response.done`、`session.closed` 入队；runtime 在第 3 相变为 `CLOSED`。相位 4、5、6 分别发送这三个终态，相位 7 才关闭 WebSocket 1000。桌面和手机都显示当前发送事件，并只高亮当前卡。
- 既有双语 deep 与 MDX 已正确描述 queue→CLOSED→按序 drain→socket 1000，本次让动画与这些出处一致。公开 pinned 实现 `sglang-omni@5a31940561da1634de67d3bf60da6ce260ec2062` 的 `runtime.py:950-973`、`output_buffer.py:336-429` 和 `protocol.py:113-160` 支持该顺序；没有运行 Python 测试或真实 socket。
- `.bot/out/omni20-audit/report-s3.json`：**13 stage entries、90 stage states（含 2 reduced）＋8 drawer states，M=1／S=0／F=0／X=0，failures=[]**。覆盖英中桌面、英中 360／390／430 px、direct／previous、reduced motion 和双语抽屉。最低可见 SVG 字为桌面 **10.999962 CSS px**、手机 **10.999994 CSS px**；手机 controls 最大底边 **842.796875 < 844**。审计分别断言相位 4–6 的可见 sender 文本，旧版同相全部 sent 会在机制、sender 文本和末相计数三处失败。
- build **137 页**；transcript 连跑均 **4 steps、0 flags**，SHA-256 同为 `615cfa49e10f59dffbc6b63f0e847405c8329fd7ce8036a4fe4c54c8d1775f64`；Step 3 readability **0 mechanical problems**；deep-check **ok（4 steps）**；zh-check **all clear**；本章英文及 Step 3 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- 本评分卡只覆盖 Step 3 与相邻接缝，不给 Step 4 或全章新的独立内容分，Omni-147 不在本单元。当前模型与 reviewer 均无图像输入，PNG 目检未运行；真人儿童冷读、真实 Python 测试／socket／服务器／模型／GPU、辅助技术和全站回归未运行。
