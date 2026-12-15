# 第 14 章评分卡 · Meeting speaker labels

## 2026-12-15 协调固定复审 `16e067b3` · Voxt-161 Steps 2／4／6

**Step 2 与 Step 6 各 scoped NO-GO：易读 12/12、原十二项 23/24、内容洞 0、最终显示洞 1；Step 4 及相邻接缝 scoped GO：12/12、24/24、0＋0 洞。** Step 2 的模型服务交接内容已闭合，但中文 390 px 的说明与 `循环` 标签仍碰撞，Voxt-161 保持开放；Step 6 的 `17.9%` 越出 SVG，归入 Voxt-195 的显示范围。均不扩全章。

| 步／接缝 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 2（含 Step 1→2→3 接缝） | 12 | 选中的模型先读麦克风，释放并停掉旧服务后，MTD 再用同一个位置读系统音轨。 | 23 | 0 / 1 |
| 4（含 Step 3→4→5 接缝） | 12 | 每个请求都从头编号，所以后面的请求带上的前几行标签，帮助同一个声音沿用旧名字。 | 24 | 0 / 0 |
| 6（含 Step 5→6 接缝） | 12 | 公开样本 11 段全对只是干净合成嗓音的上限，不保证真实会议也全对。 | 23 | 0 / 1 |

- 固定 build **137 页**。协调审计 **27 rows、66 stage states、9 deep states、31 条原始失败**。Step 2 占 23 条：其中中文 390 px 的 `Silero VAD 在旁边单独跑。`、`180 秒上限：旧服务没停，下一个也会启动` 分别与 `循环` 交叠，其余为末相精确文本断言缺失。Step 4 的 3 条仅为 `/s2 I'll send the file/` 末相断言缺失，无几何坏状态。Step 6 的 5 条均为中文 390 px 的 `17.9%` 越出 SVG，覆盖 direct phases 2–4、previous phase 4 和 deep。
- 本 verdict 只覆盖固定提交中的上述步与接缝；后续 Voxt-162、Voxt-04 和活跃 dirty 不继承。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1010-review/fixed-review.md`、`voxt-audit/report.json`。

## 2026-12-15 协调固定复审 `a18179f4` · Voxt-161 Step 2

**Voxt-161 的原内容缺陷关闭；Step 2 及 Step 1→2→3 接缝 scoped NO-GO，易读 12/12、原十二项 23/24、内容洞 0、最终显示洞 1。** 交接顺序已明确：选中的模型先读麦克风音轨，读完释放占用并停掉旧服务，MOSS-Transcribe-Diarize 再占用同一个槽位读系统音轨。英文桌面动画第 0 相仍有红框穿字，继续由 **Voxt-161** 记录，不并入 Voxt-195。

| 步／接缝 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 2（含 Step 1→2→3 接缝） | 12 | 选中的模型先读麦克风，读完让出并关掉旧服务，MTD 再用同一个位置读系统音轨。 | 23 | 0 / 1 |

- 固定 build **137 页**；Ch.14 transcript 两次 `rc=0`，均输出 `meeting-speaker-labels: 6 steps`，SHA-256 均为 `2e2b46aedaeba7387300b8650f03a03e203e4c96d35596e5783113ca0d5f7a09`。
- Step 2 审计固定到 `a18179f4833da1dc6c8038af25bd7b1ca228d83b`，覆盖 **62 states**（含 direct／previous、phase 0–4 和 reduced），机制 `failures=[]`，布局另记 `layoutFailures`。英文桌面 direct phase 0 的红框与 `waits its turn` 交叠 **3.4722187500000246 CSS px**；previous phase 0 与 `mic.wav`、`Qwen3-ASR` 有同样纵向交叠。终相截图不能替代全相检查。
- 本 verdict 只覆盖 Voxt-161 的本步内容修复及上述接缝，不扩成全章 GO；后续 Voxt-162 提交和活跃 dirty 不继承。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-0750-review/fixed-review.md`、`voxt161-s2-audit/report.json`。

## 2026-12-15 d · Voxt-161 Step 2 手机 `循环` 重叠与末相焦点框

- 只动 Step 2 的显示几何：手机 `循环` 徽标 y 596→**560**；手机末相焦点框高 200→**180**，桌面末相焦点框高 80→**96**，让红框底边落在公式下、脚注上之间，不再穿公式或脚注。文字、字号、机制未动。
- 修复前中文 390 px 有两条文字重叠：`Silero VAD 在旁边单独跑。` 与 `循环`（ox 7.21、oy 3.42 CSS px），`300 秒上限：旧服务没停，下一个也会启动` 与 `循环`（ox 22、oy 3.06）。修复后两相（phase 0 与终相）× 直开／前一步共 4 case，文字重叠 **0**，红框 3 px 边与字形交叠 **0**。
- 证据 `.bot/out/voxt161-s2/report.json`（脚本 `.bot/out/voxt161-probe.mjs`，失败非零退出）。硬门 `BOOK=voxt`：build 137、`ONLY=14 transcript` 6 步 0 flag、`ONLY=14 mobile` 三宽 no breaks、`ONLY=14 zh-check` all clear、`deep-check 14` ok、`ONLY=14 STEP=2 readability` 0。
- 未做：Step 6 `17.9%` 越出归 Voxt-195；桌面 phase 0 的边缘交叠用当前 DOM 复测为 0，但 Voxt-161 仍等协调复审定关闭；R6 视觉节奏未重评。
