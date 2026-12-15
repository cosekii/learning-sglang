# 第 7 章评分卡 · Checks before text lands（第五轮修复后）

## 2026-12-15 协调固定复审 `476bbd2e` · Voxt-162 follow-up Step 4

**Step 4 与 Step 3→4→5 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。Voxt-162 维持 12:00 轮已关闭状态，本轮不重复计 finding 关闭，不扩全章。**

- 同一网页区域的直接 Go unchanged 分支并列 secure input 关着→贴入、开着→`secureInput`；当前 helper 路径仍单独标成 unknown→inserted，未混淆两层行为。
- 固定 build **137 页**，目标 readability／deep／zh／英中三宽 mobile 通过；Step 4 direct／previous、英中桌面与 360／390／430 px 审计 `failures=[]`。transcript 双跑同 SHA-256 `06519e3664bc1f47324f80192842bc12d8aa128af0a4ed234c7ad2b002271fa3`。
- 主线程实读中文手机与英文桌面代表截图，未见文字碰撞、出界或纵向阅读断裂。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／模型／辅助技术验证未运行。证据 `state/coord-1215-1452-review/fixed-review.md`、`voxt-audit.log`。

## 2026-12-15 协调固定复审 `2a2854e3` · Voxt-162 rev4 Step 4

**Voxt-162 关闭。Step 4 与 Step 3→4→5 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** 不扩全章，后续提交不继承本 verdict。

- 固定公开源码 pin `3a31bd72e034db37ce5115a03dd4827b449683be` 的 `deliver.go:263-271`：普通 `AXWebArea` 只有在 `SecureInput == nil` 时才接受 unchanged 后的插入；有 secure event input 时返回 `ReasonSecureInput`，其他未确认情况返回 `ReasonUnconfirmed`。rev4 台上已并列这两条普通网页分支。
- 固定 build **137 页**；Step 4 readability **0 mechanical problems**，deep-check **ok（5 steps）**。
- 只采用 4999 端口的纠正探针：**56 states、48 animated＋8 reduced、failures=[]**，maxControlsBottom **842.796875 < 844**，最低可见字 **10.76008064516129 CSS px**。4998 的旧探针证据不采用。
- 主线程实读中文手机与英文桌面终相截图，未见文字碰撞、出界或纵向阅读断裂。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／模型／辅助技术验证未运行。证据 `state/coord-1215-1200-review/fixed-review.md`、固定树 `.bot/out/voxt162-coord/report.json`。

日期：2026-11-26。评分办法：`EVAL.md` 易读性 R1–R6 与原 12 项，每项 0 / 2。
材料：舞台截图 15 张（英文桌面、中文桌面、中文 390 px 手机，各 5 步：`/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-fcdw3krd/opencode/ls-voxt-ch07-final3-20261126/stage/`）与深入讲解 10 张、逐步 transcript、双语深入讲解文本。冷读者只读 Voxt 第 1–6 章。

> **评审限制：** 本轮模型不能读取图片。R6（动画节奏）和原 12 项里需要看图的两条（#4 图自己说话、#5 颜色一个意思）**没有目视结果**，留给主人/复审者。下表只记文本与机械检查能确定的结果；不声称满分，也不把这章标成完成。

| 步 | 易读（文本） | R1 小学生复述 | 原分（文本项） | 修复后内容洞 | 待目视 | 日期 |
|---|---|---|---|---|---|---|
| 1 | R1–R5 通过 | 文字去焦点的所属进程，不一定回到按快捷键的 start app。 | 文本项通过 | 0 | #4 #5 R6 | 2026-11-26 |
| 2 | R1–R5 通过 | 焦点是密码框，就一个字都不贴，改看卡片。 | 文本项通过 | 0 | #4 #5 R6 | 2026-11-26 |
| 3 | R1–R5 通过 | start app 里读不出也能写；别的 app 必须说能编辑。 | 文本项通过 | 0 | #4 #5 R6 | 2026-11-26 |
| 4 | R1–R5 通过 | 贴完再读一次框里的文字和光标；普通框一样就没确认，网页区域一样按贴入。 | 文本项通过 | 0 | #4 #5 R6 | 2026-11-26 |
| 5 | R1–R5 通过 | 贴之前记住旧剪贴板，贴完放回去；只有没确认的粘贴才把文字留在剪贴板。 | 文本项通过 | 0 | #4 #5 R6 | 2026-11-26 |

表中的「0」指修复后已知矛盾为 0；第五轮先由源码复审发现并修了 5 个内容洞（见下）。

**未给出总分/平均分：** 需要目视的两条和 R6 未评，任何 12/12、24/24 的说法都不成立。

## 第二轮修复（对应复审 4 条内容问题）

1. **第 4 步按普通框收窄，并把网页分支画出来。** caption、aria、比较框、总结一起改：比较框现在四行出口——不同 → 贴入；一样且普通框 → 没确认；一样且网页区域 → 贴入；读不出 → 贴入。双语深入讲解写明 `TextIO.swift` 把网页区域的 unchanged 改成 unknown、`insert()` 按贴入处理，并引用 `deliver_test.go` 的同一用例。
2. **第 5 步去掉颜色冲突。** `Priya` 和章末问句不再用 `--accent`；蓝色只表示旧剪贴板，名字靠加粗当锚点。#5 的冲突已在代码层消除，渲染仍待目视。
3. **剪贴板兜底收窄。** caption、aria、MDX 出处、双语深入讲解统一为：只有「发出粘贴但结果没确认」才把文字留在剪贴板；密码框和不可编辑在写剪贴板之前返回，不动剪贴板；`KeepClipboard` 是单独的例外。卡片提供 Insert / Copy 的说法保留。
4. **复述纠正。** 第 1 步 R1 改成「文字去此刻的焦点，不一定回到 start app」，不再与第 3 步的 start app 规则矛盾。

## 第三轮修复

1. 第 1 步舞台显式定义焦点：加「focus: the field where typing goes」/「焦点：打字会落下的框」，不再只放在 aria 里。
2. 第 5 步兜底措辞改为「Not inserted: the card offers Insert and Copy.」/「未贴入：卡片提供 Insert 和 Copy。」，覆盖 Step 4 的「发出粘贴但没确认」；旁边的标签由「landed text」改为「answer text」/「答案文字」，不再把可能没落地的文字叫「落地」。
3. 双语深入讲解第 1 步标题由「是两个 app」改为「可以不是同一个 app」/「can be different apps」，因为不切 app 时两者相同。

## 视觉评审尝试（未完成）

- 本轮模型没有图片输入。尝试让独立子代理看 `stage/` 的 15 张和 `deep/` 的 10 张截图；可用的 `general` 子代理返回 `NO_IMAGE_INPUT`，`pstack-reviewer` 的模型配置不存在（`qweneval/...` model not found）。因此 R6、#4、#5 仍无目视结果，本章不标完成，也不给 12/12、24/24。
- 需要一位有图片输入的复审者打开：`/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-fcdw3krd/opencode/ls-voxt-ch07-final3-20261126/stage/`（en/zh/zh-phone 各 5 步）和 `.../ls-voxt-ch07-final3-20261126/deep/`（zh/en 各 5 步）。发现就改，再补数字分。

## 第四轮修复

1. 第 1 步去掉「≠ / 不回 / 不是目的地」的绝对说法：标题改「start app can differ from front app」/「start app 和 front app 可以不同」；caption 改「not necessarily back」/「不一定回」；底部改「not automatically the destination」/「不一定是目的地」。aria 补「两者可以是同一个 app」。
2. 第 5 步兜底由「Not inserted」改为「Paste unconfirmed: the card offers Insert and Copy.」/「粘贴未确认：卡片提供 Insert 和 Copy。」，与第 4 步的 unconfirmed 一致，也不否定 `DefaultVerifyMS` 注释里慢页面晚读剪贴板的可能。
3. 重生成 transcript 与截图（`ls-voxt-ch07-final3-20261126`），重跑本章门槛。

## 机械门槛（第五轮修复后）

- `build`：通过
- 本章 `transcript`：5 步，无出界/重叠告警
- 全章 `readability`：0 机械问题
- `deep-check 07`：通过（5 节）
- `zh-check`：all clear
- 中英本章 `mobile`（360/390/430）：无布局断裂
- 中文逐步字号 `mobile`（1–5）：全部通过
- `git diff --check`：通过

## 2026-12-15 d · Voxt-162 Step 4：同一 AXWebArea 的两个 secure input 出口

- 只改 Step 4 出口文字，把网页区域的两条结果明确成同一对象：`same web area · secure input off → inserted` / `same web area · secure input on → secureInput`（中文 `同一网页区域 · secure input 关着 → 贴入` / `开着 → secureInput`）。helper 路径仍是 `off or on → unknown → inserted`，与 deep 的源码说明一致：`TextIO.swift` 的 unchanged→unknown 不看 secure input，Go 的 unchanged 分支才按 secure input 返回 `ReasonSecureInput`。deep 中英“图上是什么”同步写「同一网页区域」。
- 证据 `.bot/out/voxt162-s4/report.json`（16 组：en／zh × 1440 与 360／390／430 × 直开／前一步；phase 2 与终相；counter `04 / 05`、controls 手机 ≤844、字号 ≥10、无重叠无出界；终相含「同一网页区域」两出口、Go 标签与 helper 条件，且无旧通则可）。硬门 `BOOK=voxt`：build 137、`ONLY=7 transcript` 5 步 0 flag、`ONLY=7 mobile` 三宽 no breaks、`ONLY=7 STEP=4 LANG=zh` 通过、`zh-check` all clear、`deep-check 7` ok、`ONLY=7 STEP=4 readability` 0。
- 边界：R6／#4／#5 的视觉节奏与真人冷读仍未评；Voxt-162 等协调复审再定关闭。
