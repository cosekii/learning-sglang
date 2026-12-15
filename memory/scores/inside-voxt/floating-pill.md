# 第 23 章评分卡 · The pill while you speak

## 固定协调复审：`d6649af4`（2026-12-14，Voxt-159／194）

- **Step 1 与 Step 1→2 接缝 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞，不扩全章。** 第二小窗机制已通过：**Voxt-159 关闭**；英文桌面 NOTICE 相的独立文字碰撞另记 **Voxt-194（P2）**，不能用机制通过盖住显示缺口。
- 固定源码 `sglang-omni@3ca67c18c90233017d7f6aae9a1d6cd70e2319a8` 复核 `Voxt/session_overlay_window.go` 与 `Voxt/session_pill_window.go`：保留答案卡占住主窗时，新 Transcribe 浮窗进入第二小窗。台上相位 0 无第二窗、相位 4 有第二窗和 `new Transcribe pill`，答案卡保持不动；英中桌面、手机、reduced motion、抽屉与前后接缝均保留同一规则。
- 固定干净快照通过 **137 页 build**、Step 1 readability、全章 8 步 deep-check、zh-check、英中 360／390／430 px scoped mobile 和增量 diff check。transcript 连跑两次逐字节一致，SHA-256 均为 `72800e2a51b80b184c1d461f8083980efd35a64223325b5b25da5a1e3d05fec6`。
- 协调探针 **56 rows、1 failure**：唯一失败是英文桌面动画 phase 3 的 `!` 与 `check the shortcut` 交叠 **8.28 × 16 CSS px**。其余第二窗口语义、reduced、deep 来源、几何与前后接缝检查通过。代表图 `state/coord-1214-2320-review/d6649-s1-en-desktop-p3.png`；完整结果 `d6649-audit.json`。
- `417ddcf7`（Voxt-160）与 `59513c44`（ML-182）是后续独立未审材料，不继承本 verdict。独立 reviewer 因 API key 未授权未运行；真实儿童冷读、真实 Voxt／模型／GPU／部署／辅助技术与全站回归未运行。
