# 第 36 章评分卡 · Muting the speakers while you record（录音时把扬声器静音）

日期：2026-12-07（复审返工第二轮）。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

> **状态：`ready: false`。协调固定 `f3c17641` 为整章 NO-GO：易读 9／10／7／9／11（46/60），原十二项 20／19／18／20／20（97/120），内容洞 10、显示洞 9。** 本轮按复审修 Voxt-105／106／107／108／109，**尚未经协调复审、不认领任何满分**；上一版作者自评的 12/12、24/24 已撤回。本会话模型不能读 PNG，#4／#5 与视觉 R6 只有 DOM／几何证据，需人工复审。

材料：`src/components/voxt/SpeakerMute.svelte`、双语 `src/deep/voxt-speaker-mute.{en,zh}.md`、`src/pages/voxt/ch/speaker-mute.mdx`、`transcript/voxt/speaker-mute.md`、审计 `.bot/out/speaker-mute-audit.mjs`。

## R1 作者侧复述（草稿，待复审；不给分）

| 步 | R1 小学生复述 |
|---|---|
| 1 | 不静音的话，扬声器里视频的声音也会被麦克风录进去写进文字；打开开关，录音时就把 Mac 的扬声器静音。 |
| 2 | 开始声音先播出来，播完才静音；停下时输出和 300 毫秒计时抢着播结束音，谁先到谁播。 |
| 3 | Go 做决定、helper 动手；静音前先写认领条；helper 还活着就自己撤销，死了的文件留着，等下一个 helper 恢复。 |
| 4 | 录音时换了扬声器就换着静音；你自己把声音打开，这次录音就不再关它；电脑要睡了，先把声音都放回来。 |
| 5 | helper 太旧或者调用超时，都不显示提示、录音照常；静音缺失、被拒绝或 journal 写不进去，才显示 3 秒提示，之后浮窗复原。 |
| 6 | 停止、取消、出错，或者在设置里关掉开关，都立即恢复声音；只有正常停止才再播结束音。 |

## 本轮修复（作者材料，待协调复审）

- **Voxt-105**：Step 1 的 `muted` 与叉在 `SWITCH ON` 右卡；审计读实际可见 DOM 的 marker／cross 几何，左卡旧坐标（cx≈0.289）作负控必须被拒。
- **Voxt-106**：caption、aria、手机台文字、Step 6 deep、MDX、roster hook 统一为「结束音在输出回来时或 300 毫秒计时到点时播，谁先到就按谁」；桌面 Step 2 舞台画出两条并行路径：`output back` 与独立的 `300 ms timer` 一起指向 stop sound；开始音进麦克风的说法收窄到 48 段口述／192 段识别测试。
- **Voxt-107**：Step 3 改为 8 相：`idle → 写 journal（仍未静音）→ 静音 → 应用没了（自己撤销）→ 新会话先写 journal（仍未静音）→ 再静音 → helper 没了 → 下一个恢复`；`output=muted` 时 journal 绝不为 `absent`；新增 `muted+absent` 与「新会话被压成同一相」两个负控。
- **Voxt-108**：Step 4 在承载对象上显示 `default` 标记（A→B），变化箭头移到变化之后；睡眠相两台设备都标 `back`。
- **Voxt-109**：Step 5 的 `cleared` 相（提示移除、浮窗复原、写 `已消失`）保持到末相；审计断言第 3、4 相可见提示消失且复原浮窗可见。双语 deep 与手机第 2 行标题补上「被拒绝」「journal 写不了」两条 `OnUnmutable` 路径。
- **Step 6**：相数从 4 改为 5，`switch` 末相可达；审计读可见 DOM，末相 `SWITCH OFF` 芯片必须是 `output back`。

## 机制与呈现证据（EVAL §6）

- `.bot/out/speaker-mute-audit.mjs`：英桌面／中桌面／中文 390 × 六步 × direct／previous = **36 组、174 个阶段状态**（3/4/8/4/5/5 相）。
  - 精确序列：Step 3 `output unmuted→unmuted→muted→unmuted→unmuted→muted→muted→unmuted`、`file absent→written→written→deleted→written→written→kept→deleted`、`actor none→helper→helper→helper→helper→helper→none→next`；Step 6 `end none→stop→cancel→fail→switch`，末相四枚芯片都读 `output back`。
  - 负控（四项都必须为 true）：app-gone 相改回 `muted` 被拒；`muted+absent` 被拒；左卡 marker（cx≈0.289）被拒；把新会话的写与静音压成同一相（phase 4 改 `muted`）被拒。
- **直接 DOM 探针** `.bot/out/speaker-mute-probe.mjs`（未提交）：Step 3 phase 4 = `unmuted/written/helper`、phase 5 = `muted/written/helper`；Step 6 phase 4 = `switch`，四行芯片全为 `output back`，`PROBE_OK=true`。
- **手机纵向预算**：中文 360／390／430 px × 六步共 **18 个首屏状态**，最差 430 px 控件底 **840.3 < 844**，360 px **786.2**，390 px **800.9**。
- **drawer 矩阵**：英中 1440×900 ＋ 中文 360／390／430 × 六步 = **30 个 drawer 状态**；`aria-expanded=true`、焦点进入面板、横溢 0；抽屉打开时可见 SVG 字号最低 **11 CSS px**。
- **门与运行条件**：`node_modules` 原是指向协调 checkout 的符号链接，已删除链接并在本 lane 内 `npm ci` 本地安装；`npm run build`（默认命令）本地 **108 页**通过。`transcript`／`deep-check`／`zh-check`／`mobile` 走 ready-only roster，**均在临时把本章 `ready` 置 true 时运行**，随后恢复 `ready:false`；`transcript` 6 步 0 flag、`deep-check 36` ok、`zh-check` all clear、`readability` 六步 0 机械问题、`mobile` 与中文 Step 2／3／5／6 的 360／390／430 px 全过；`git diff --check` 干净。审计与探针直接请求页面 URL，不依赖 roster。

## 未做

- 未跑真实 Voxt、helper、Core Audio 设备或模型；未做儿童或人类冷读。视觉 R6 与 #4／#5 需人工复审。`ready:false`。
