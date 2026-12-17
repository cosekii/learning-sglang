# 第 23 章评分卡 · The pill while you speak

## 固定协调复审：`d6649af4`（2026-12-14，Voxt-159／194）

- **Step 1 与 Step 1→2 接缝 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞，不扩全章。** 第二小窗机制已通过：**Voxt-159 关闭**；英文桌面 NOTICE 相的独立文字碰撞另记 **Voxt-194（P2）**，不能用机制通过盖住显示缺口。
- 固定源码 `sglang-omni@3ca67c18c90233017d7f6aae9a1d6cd70e2319a8` 复核 `Voxt/session_overlay_window.go` 与 `Voxt/session_pill_window.go`：保留答案卡占住主窗时，新 Transcribe 浮窗进入第二小窗。台上相位 0 无第二窗、相位 4 有第二窗和 `new Transcribe pill`，答案卡保持不动；英中桌面、手机、reduced motion、抽屉与前后接缝均保留同一规则。
- 固定干净快照通过 **137 页 build**、Step 1 readability、全章 8 步 deep-check、zh-check、英中 360／390／430 px scoped mobile 和增量 diff check。transcript 连跑两次逐字节一致，SHA-256 均为 `72800e2a51b80b184c1d461f8083980efd35a64223325b5b25da5a1e3d05fec6`。
- 协调探针 **56 rows、1 failure**：唯一失败是英文桌面动画 phase 3 的 `!` 与 `check the shortcut` 交叠 **8.28 × 16 CSS px**。其余第二窗口语义、reduced、deep 来源、几何与前后接缝检查通过。代表图 `state/coord-1214-2320-review/d6649-s1-en-desktop-p3.png`；完整结果 `d6649-audit.json`。
- `417ddcf7`（Voxt-160）与 `59513c44`（ML-182）是后续独立未审材料，不继承本 verdict。独立 reviewer 因 API key 未授权未运行；真实儿童冷读、真实 Voxt／模型／GPU／部署／辅助技术与全站回归未运行。

## 作者自检：`Voxt-194` 修复（2026-12-17）

- **改动**：Step 1 桌面 NOTICE 标签由 `x="372" text-anchor="middle"` 改 `x="354"`（默认 start）；`!` 与提示圆框位置、手机 `x=160` start、caption、ARIA、双语 deep、MDX 与已通过的第二小窗机制未改。transcript 双跑 SHA-256 仍为 `72800e2a51b80b184c1d461f8083980efd35a64223325b5b25da5a1e3d05fec6`。
- **审计**：`.bot/out/voxt194-audit.mjs` **16 entries、88 states、1,793 checks、0 failures、8 reduced、4 deep、1 负控**（en／zh × 桌面 1440 与手机 360／390／430 × direct `?step=1` 与 previous `?step=2`→ArrowLeft × 5 相；deep drawer 含手机）。修复前基线 10 failures：英文桌面 direct／previous phase 3 `!` 与 `check the shortcut` 交叠 **8.28125 × 16 CSS px**，中文桌面 label 压到圆框 **0.63 CSS px**；修复后英文 label 与 `!` 间隙 **17.47 CSS px**、中文 **18.28 CSS px**，label 在提示框内；负控把 label 改回居中仍检出 8.28 × 16。两 entry phase 0 无第二窗、phase 4 有 `2nd window` + 答案卡；桌面最小可见字 11.000、手机 10.760 CSS px。
- **硬门**：build **139 页**；transcript 8 steps 0 flag 双跑同 SHA `72800e2a…3d05fec6`（无 diff）；readability 8 步 0；deep-check 23 ok；zh-check all clear；英中整章 mobile 360／390／430 与 `STEP=1 LANG=zh` 通过；voxt-coverage 通过；`git diff --check` 干净。
- **边界**：PNG 20 张未目检，R6／#4／#5 未评；真实儿童冷读与真实 Voxt 未运行；手机纵向预算为既有值（caption top 863–994、controls bottom 1062–1192 > 844，Voxt-194 范围外未改）。Voxt-194 待协调固定复审，下一单元 **Voxt-247**。
