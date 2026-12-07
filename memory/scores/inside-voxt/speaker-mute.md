# 第 36 章评分卡 · Muting the speakers while you record（录音时把扬声器静音）

日期：2026-12-07（复审返工第二轮）。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

> **状态：`ready: false`。协调固定 `f3c17641` 为整章 NO-GO：易读 9／10／7／9／11（46/60），原十二项 20／19／18／20／20（97/120），内容洞 10、显示洞 9。** 本轮按复审修 Voxt-105／106／107／108／109，**尚未经协调复审、不认领任何满分**；上一版作者自评的 12/12、24/24 已撤回。本会话模型不能读 PNG，#4／#5 与视觉 R6 只有 DOM／几何证据，需人工复审。

材料：`src/components/voxt/SpeakerMute.svelte`、双语 `src/deep/voxt-speaker-mute.{en,zh}.md`、`src/pages/voxt/ch/speaker-mute.mdx`、`transcript/voxt/speaker-mute.md`、审计 `.bot/out/speaker-mute-audit.mjs`。

## R1 作者侧复述（草稿，待复审；不给分）

| 步 | R1 小学生复述 |
|---|---|
| 1 | 不静音的话，扬声器里视频的声音也会被麦克风录进去写进文字；打开开关，录音时就把 Mac 的扬声器静音。 |
| 2 | 开始声音先播出来，播完才静音；停下时先让声音回来，结束音在声音回来时或 300 毫秒后播，谁先到就按谁。 |
| 3 | Go 做决定、helper 动手；静音前先写认领条；helper 还活着就自己撤销，死了的文件留着，等下一个 helper 恢复。 |
| 4 | 录音时换了扬声器就换着静音；你自己把声音打开，这次录音就不再关它；电脑要睡了，先把声音都放回来。 |
| 5 | helper 太旧或者调用超时，都不显示提示、录音照常；静音缺失、被拒绝或 journal 写不进去，才显示 3 秒提示，之后浮窗复原。 |
| 6 | 停止、取消、出错，或者在设置里关掉开关，都立即恢复声音；只有正常停止才再播结束音。 |

## 本轮修复（作者材料，待协调复审）

- **Voxt-105**：Step 1 的 `muted` 与叉移到 `SWITCH ON` 右卡；审计改为读取实际可见 DOM 的 marker／cross 几何，左卡旧坐标（cx≈0.289）作为负控必须被拒。
- **Voxt-106**：所有层（caption、aria、手机台文字、Step 6 deep、MDX、roster hook）统一为「结束音在输出回来时或 300 毫秒计时到点时播，谁先到就按谁」；补「开始音也会进麦克风」的证据并收窄到 48 段口述／192 段识别测试；删掉穿字手机游标。
- **Voxt-107**：Step 3 改为 7 相 `idle→写 journal（仍未静音）→静音→应用没了（自己撤销）→新会话重写并静音→helper 没了→下一个恢复`；`output=muted` 时 journal 绝不为 `absent`，并加 `muted+absent` 负控。
- **Voxt-108**：Step 4 在承载对象上显示 `default` 标记（A→B），变化箭头移到变化之后；睡眠相两台设备都标 `back`。
- **Voxt-109**：Step 5 的 `cleared` 相（提示移除、浮窗复原、写 `已消失`）保持到末相；审计断言第 3、4 相可见提示消失且复原浮窗可见。

## 机制与呈现证据（EVAL §6）

- `.bot/out/speaker-mute-audit.mjs`：英桌面／中桌面／中文 390 × 六步 × direct／previous = **36 组、162 个阶段状态**（3/4/7/4/5/4 相）。
  - 精确序列：Step 1 `waves off→on→on`、`muted off→off→on`；Step 2 `mute off→on→on→on`、`unmute n/a→…→yes`；Step 3 `output unmuted→unmuted→muted→unmuted→muted→muted→unmuted`、`file absent→written→written→deleted→written→kept→deleted`、`actor none→helper→helper→helper→helper→none→next`；Step 4 `claim A→B→yielded→none`、DOM `default` 标签 A→B→B→B；Step 5 `case none→old→pill→cleared→timeout`、DOM 第 3、4 相无提示且复原浮窗可见；Step 6 `end none→stop→cancel→fail→switch`。
  - 负控：app-gone 相改回 `muted` 必须报错；`muted+absent` 必须被拒；左卡 marker（cx≈0.289）必须被拒。三项都要求为 true。
  - Step 2 三条提示音条从同一把尺算：400／150／300 ms 的宽度比误差 < 0.02。
- **手机纵向预算**：中文 360／390／430 px × 六步共 **18 个首屏状态**，检查 SVG 顶/底、caption 顶、控件底：最差 430 px 控件底 **840.3 < 844**，360 px **786.2**，390 px **800.9**。
- **drawer 矩阵**：英中 1440×900 ＋ 中文 360／390／430 × 六步 = **30 个 drawer 状态**；`aria-expanded=true`、焦点进入面板、横溢 0；抽屉打开时可见 SVG 字号最低 **11 CSS px**。
- 门：build **108 页**；`BOOK=voxt ONLY=36 transcript` 6 步 0 flag；`BOOK=voxt deep-check 36` ok；`zh-check ONLY=36` all clear；逐步 `readability` 六步 0 机械问题；`mobile ONLY=36` 与中文 Step 1／2／4／5 的 360／390／430 px 均 no layout breaks；`git diff --check` 干净。

## 未做

- 未跑真实 Voxt、helper、Core Audio 设备或模型；未做儿童或人类冷读。视觉 R6 与 #4／#5 需人工复审。`ready:false`。
