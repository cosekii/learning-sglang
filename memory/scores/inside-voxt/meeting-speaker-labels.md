# 第 14 章评分卡 · Meeting speaker labels

## 2026-12-15 协调固定复审 `a18179f4` · Voxt-161 与 Step 2 红框碰撞

**Voxt-161 的原内容缺陷关闭；Step 2 及 Step 1→2→3 接缝 scoped NO-GO，易读 12/12、原十二项 23/24、内容洞 0、最终显示洞 1。** 交接顺序已明确：选中的模型先读麦克风音轨，读完释放占用并停掉旧服务，MOSS-Transcribe-Diarize 再占用同一个槽位读系统音轨。英文桌面动画第 0 相仍有红框穿字，新增 **Voxt-195（P2）**，只记录 `mic (selected model) → release → system (MTD)` 这条交接链的焦点框／文字碰撞；Voxt-160 的手机纵向问题不并入本项。

| 步／接缝 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 2（含 Step 1→2→3 接缝） | 12 | 选中的模型先读麦克风，读完让出并关掉旧服务，MTD 再用同一个位置读系统音轨。 | 23 | 0 / 1 |

- 固定 build **137 页**；Ch.14 transcript 两次 `rc=0`，均输出 `meeting-speaker-labels: 6 steps`，SHA-256 均为 `2e2b46aedaeba7387300b8650f03a03e203e4c96d35596e5783113ca0d5f7a09`。
- Step 2 审计固定到 `a18179f4833da1dc6c8038af25bd7b1ca228d83b`，覆盖 **62 states**（含 direct／previous、phase 0–4 和 reduced），机制 `failures=[]`，布局另记 `layoutFailures`。英文桌面 direct phase 0 的红框与 `waits its turn` 交叠 **3.4722187500000246 CSS px**；previous phase 0 与 `mic.wav`、`Qwen3-ASR` 有同样纵向交叠。终相截图不能替代全相检查。
- 本 verdict 只覆盖 Voxt-161 的本步内容修复及上述接缝，不扩成全章 GO；后续 Voxt-162 提交和活跃 dirty 不继承。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-0750-review/fixed-review.md`、`voxt161-s2-audit/report.json`。
