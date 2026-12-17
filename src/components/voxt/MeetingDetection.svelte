<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_DETECT_HOLD_SEC,
    VOXT_DETECT_HOLD_WAS_SEC,
    VOXT_DETECT_CHAT_HOLD_SEC,
    VOXT_DETECT_QUIET_SEC,
    VOXT_DETECT_ASK_REST_SEC,
    VOXT_DETECT_ASK_LATER_SEC,
    VOXT_DETECT_COMPACT_H,
    VOXT_QUIET_ASK_SEC,
    VOXT_QUIET_OVER_FLOOR_DB,
    VOXT_QUIET_FLOOR_WINDOW_SEC,
    VOXT_QUIET_FLOOR_PCT,
    VOXT_QUIET_SPEECH_HOLD_MS,
    VOXT_QUIET_SPEECH_GAP_MS,
    VOXT_QUIET_NOISE_LOW_DBFS,
    VOXT_QUIET_NOISE_HIGH_DBFS,
    VOXT_QUIET_FALSE_6DB,
    VOXT_QUIET_FALSE_8DB,
    VOXT_QUIET_SIM_RUNS,
    VOXT_QUIET_HEARD_DB,
    VOXT_DETECT_CHAT_SAMPLE_ON_SEC,
    VOXT_DETECT_CHAT_SAMPLE_OFF_SEC,
    VOXT_MEETING_SILERO_THRESHOLD,
    VOXT_MEETING_SILERO_CHUNK_SAMPLES,
    VOXT_MEETING_SILERO_CHUNK_MS,
    VOXT_MEETING_SPEECH_FRAME_MS,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: "Voxt checks which apps use the microphone and reads no audio. A browser's front tab is read with Accessibility.",
    captionZh: 'Voxt 看哪些 app 在用麦克风，不听声音。浏览器前台标签用辅助功能读。',
  }, {
    caption: 'A card asks once on the left without taking focus. After eight seconds it shrinks to one line.',
    captionZh: '左边一张卡片问一次，不抢焦点。八秒后缩成一行。',
  }, {
    caption: 'Zoom with its meeting process asks at once; other meeting apps wait one second. Chat apps count only microphone time, need two minutes, and forget after two minutes off.',
    captionZh: '带会议进程的 Zoom 马上问，其他会议 app 等 1 秒。聊天 app 只累计麦克风时间，攒够 2 分钟，离开 2 分钟就清零。',
  }, {
    caption: "With Silero, its live detector decides speech and resets the quiet clock. Without a Silero stream, the next step's level rule decides.",
    captionZh: '有 Silero 时，实时检测说了算，听到说话就清零安静计时。没有 Silero 流时，用下一步的音量规则。',
  }, {
    caption: "No Silero: speech is 8 dB over the room's 30 s floor for 250 ms. Five quiet minutes ask if the meeting ended.",
    captionZh: '没有 Silero 时，说话就是高出 30 秒房间底噪 8 dB、持续 250 毫秒。连续五分钟没检测到说话，就问是不是结束了。',
  }];
  const ariaLabels = [{
    en: 'The picture builds one row at a time. A row names a process using the microphone and a verdict chip resolves. Zoom with its meeting process aomhost running asks; Voxt treats the process name aomhost as a meeting clue, not proof the meeting itself. Zoom with only its microphone test has no aomhost, so it does not ask. Chrome asks only when its front tab is a meeting page such as meet.google.com; a document tab does not. WeChat is not a meeting app, so it does not ask. The stage reads which process uses the microphone and, for a browser, its front tab; it does not read the sound, the microphone check needs no permission, and the browser tab is read with Accessibility.',
    zh: '画面一行一行形成。每行写一个在用麦克风的进程，判定小框逐个出现。Zoom 有会议进程 aomhost 在跑时会问；Voxt 把进程名 aomhost 当会议线索，它不等于会议本身。Zoom 只在试麦克风、没有 aomhost，不问。Chrome 只有前台标签是会议网页（例如 meet.google.com）时问；文档标签不问。微信不是会议 app，不问。图上只读哪个进程在用麦克风，浏览器再读前台标签；不听声音，麦克风这一步不要权限，浏览器标签要辅助功能。',
  }, {
    en: 'The picture builds in order: a card appears on the left of the screen, without taking focus. A list shows its menu: start recording, ask again in two minutes, start automatically, never ask, detection settings. After eight seconds the card shrinks to a single line naming the app. Hovering expands it again. The small cross closes only this meeting, and the app is not asked again until it has been off the microphone for two minutes.',
    zh: '画面按顺序形成：屏幕左边出现一张卡片，不抢焦点。旁边列出它的菜单：开始记录、2 分钟后再问、自动开始、不再提醒、检测设置。八秒后卡片缩成只有一行，写着 app 名。鼠标移上去又展开。小叉只关掉这一场；等这个 app 离开麦克风满 2 分钟，下次才会再问。',
  }, {
    en: `Three lanes fill at different rates. Zoom has its meeting process running, so it skips the wait and asks at once. Other meeting apps fill a one-second bar. The chat lane counts only time on the microphone: ${VOXT_DETECT_CHAT_SAMPLE_ON_SEC} seconds on, ${VOXT_DETECT_CHAT_SAMPLE_OFF_SEC} seconds off holds at ${VOXT_DETECT_CHAT_SAMPLE_ON_SEC} seconds, on again to ${VOXT_DETECT_CHAT_HOLD_SEC} seconds, and two minutes off resets it to 0 seconds. The chat lane never starts a meeting automatically.`,
    zh: `三条道以不同速度填满。Zoom 的会议进程在跑，跳过等待，马上问。其他会议 app 填满 1 秒的条。聊天这条道只累计用麦克风的时间：用 ${VOXT_DETECT_CHAT_SAMPLE_ON_SEC} 秒，停 ${VOXT_DETECT_CHAT_SAMPLE_OFF_SEC} 秒仍停在 ${VOXT_DETECT_CHAT_SAMPLE_ON_SEC} 秒，再用到 ${VOXT_DETECT_CHAT_HOLD_SEC} 秒；离开满 2 分钟就清零回 0 秒。聊天这条道从不自动开始会议。`,
  }, {
    en: `The picture shows the Silero path on one track. A live recognizer pushes ${VOXT_MEETING_SPEECH_FRAME_MS} ms frames; Silero answers one speech probability per ${VOXT_MEETING_SILERO_CHUNK_SAMPLES}-sample chunk (${VOXT_MEETING_SILERO_CHUNK_MS} ms) and compares it with ${VOXT_MEETING_SILERO_THRESHOLD}. The constructed bars are 0.07, 0.64, 0.88, 0.09 and 0.06: a bar at or over ${VOXT_MEETING_SILERO_THRESHOLD} is speech. When speech is heard, live.spoke() changes, noteSpeech() sets heard to Elapsed, and the quiet clock resets to 0 ms; the quiet reading after each bar is 32 ms, 0 ms, 0 ms, 32 ms and 64 ms. A separate panel shows the no-Silero path: tr.silero is false, Speech falls back to the energy detector, and Quiet uses the room-floor level rule shown in Step 5; the room-floor call is skipped on a track with Silero. At the explicit time jump the quiet clock reaches 5 minutes (300 seconds) and the card asks whether the meeting ended.`,
    zh: `画面画一条音轨走 Silero 的路。实时识别每次推入 ${VOXT_MEETING_SPEECH_FRAME_MS} 毫秒小帧；Silero 每 ${VOXT_MEETING_SILERO_CHUNK_SAMPLES} 个样本（${VOXT_MEETING_SILERO_CHUNK_MS} 毫秒）给一个说话概率，和 ${VOXT_MEETING_SILERO_THRESHOLD} 比较。构造的柱子是 0.07、0.64、0.88、0.09、0.06：达到或超过 ${VOXT_MEETING_SILERO_THRESHOLD} 才算说话。听到说话时 live.spoke() 改变，noteSpeech() 把 heard 设为 Elapsed，安静计时清零回 0 毫秒；每根柱子后的安静读数是 32、0、0、32、64 毫秒。下面另一块画没有 Silero 的路：tr.silero 为 false，Speech 退回能量检测，Quiet 用第 5 步的房间底噪音量规则；有 Silero 的音轨不调用房间底噪规则。明确的时间跳变后安静计时到 5 分钟（300 秒），卡片问会议是不是结束了。`,
  }, {
    en: 'Without a Silero stream, a constructed volume trace is revealed as a cursor crosses it, under a line eight decibels above the room floor, which is the 20th-percentile level of the last thirty seconds. The trace has 24 bars of 100 ms, so it covers 2.4 s; the last speech sample is index 7 (the 8th bar), so the stage shows 1.6 s of quiet, then an explicit time jump, not to scale, to the five-minute state. Levels count as speech only when they stay over the line and add to 0.25 seconds through dips of up to 0.3 seconds; a single spike does not count. At five minutes with no speech detected, the card asks whether the meeting ended. A fixed threshold fails because the microphone itself sits at minus 32 to minus 42 dBFS; the dictation energy detector never raises its floor. The 8 dB line was chosen from replays: 352 false detections per 1000 minutes at 6 dB, 7 at 8 dB, and 1200 simulated 5-minute runs with no false positive. This step is the no-Silero fallback: with Silero, Step 4\'s live detector decides and the room-floor rule is skipped.',
    zh: '没有 Silero 流时，一条构造的音量波形随游标前进逐根出现，画在房间底噪上方 8 dB 的线下面；底噪是最近 30 秒音量的第 20 百分位。波形有 24 根、每根 100 毫秒，共 2.4 秒；最后一根说话在索引 7（第 8 根），所以图上先显示已安静 1.6 秒，再明确跳一下时间（不按比例）到五分钟后的状态。只有音量越过这条线、并且累计 0.25 秒才算说话，0.3 秒以内的停顿不打断，单独一下的尖峰不算。连续五分钟没检测到说话，卡片就问会议是不是结束了。固定音量门槛不行，因为麦克风自己就有 −32 到 −42 dBFS 的底噪；听写用的能量检测又从不抬高底噪。8 dB 这条线是回放定出来的：6 dB 时每 1000 分钟误报 352 次，8 dB 时 7 次；模拟 1200 段 5 分钟，没有一次误报。本步是没有 Silero 的兜底：有 Silero 时由第 4 步的实时检测判定，不读房间底噪规则。',
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  let phone = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 600px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });
  const cur = $derived(steps[step]);
  const W = $derived(phone ? (step >= 3 ? 340 : 300) : 720);
  const H = $derived((phone ? [820, 700, 740, 360, 368] : [560, 480, 480, 560, 560])[step]);

  const PHASE_COUNTS = [6, 4, 8, 6, 7];
  const PHASE_MS = 900;
  const REST_MS = 2200;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
    phase = 0;
    const count = PHASE_COUNTS[s];
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = count * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });

  const motionFrames = (isPhone: boolean, s: number): { x: number; y: number; w: number; h: number }[] => (isPhone ? [
    [0, 1, 2, 3, 4, 5].map((i) => i < 5 ? { x: 15, y: 92 + i * 84, w: 270, h: 72 } : { x: 15, y: 516, w: 270, h: 56 }),
    [{ x: 15, y: 160, w: 270, h: 124 }, { x: 15, y: 160, w: 270, h: 40 }, { x: 15, y: 160, w: 270, h: 124 }, { x: 15, y: 340, w: 270, h: 210 }],
    [{ x: 15, y: 96, w: 270, h: 374 }, { x: 15, y: 96, w: 270, h: 114 }, { x: 15, y: 226, w: 270, h: 114 }, { x: 15, y: 226, w: 270, h: 114 }, { x: 15, y: 356, w: 270, h: 114 }, { x: 15, y: 356, w: 270, h: 114 }, { x: 15, y: 356, w: 270, h: 114 }, { x: 15, y: 356, w: 270, h: 114 }],
    [{ x: 10, y: 52, w: 320, h: 174 }, { x: 10, y: 52, w: 320, h: 174 }, { x: 10, y: 52, w: 320, h: 174 }, { x: 10, y: 52, w: 320, h: 174 }, { x: 10, y: 52, w: 320, h: 174 }, { x: 206, y: 230, w: 124, h: 64 }],
    [{ x: 10, y: 52, w: 320, h: 164 }, { x: 10, y: 52, w: 320, h: 164 }, { x: 10, y: 52, w: 320, h: 164 }, { x: 10, y: 52, w: 320, h: 164 }, { x: 10, y: 52, w: 320, h: 164 }, { x: 10, y: 224, w: 320, h: 72 }, { x: 10, y: 224, w: 320, h: 72 }],
  ] : [
    [0, 1, 2, 3, 4, 5].map((i) => i < 5 ? { x: 20, y: 108 + i * 62, w: 680, h: 52 } : { x: 20, y: 420, w: 680, h: 60 }),
    [{ x: 20, y: 150, w: 260, h: 160 }, { x: 20, y: 152, w: 260, h: 62 }, { x: 20, y: 150, w: 260, h: 160 }, { x: 420, y: 100, w: 280, h: 300 }],
    [{ x: 20, y: 100, w: 680, h: 254 }, { x: 20, y: 100, w: 680, h: 74 }, { x: 20, y: 190, w: 680, h: 74 }, { x: 20, y: 190, w: 680, h: 74 }, { x: 20, y: 280, w: 680, h: 74 }, { x: 20, y: 280, w: 680, h: 74 }, { x: 20, y: 280, w: 680, h: 74 }, { x: 20, y: 280, w: 680, h: 74 }],
    [{ x: 20, y: 74, w: 680, h: 206 }, { x: 20, y: 74, w: 680, h: 206 }, { x: 20, y: 74, w: 680, h: 206 }, { x: 20, y: 74, w: 680, h: 206 }, { x: 20, y: 74, w: 680, h: 206 }, { x: 420, y: 294, w: 280, h: 112 }],
    [{ x: 20, y: 90, w: 440, h: 240 }, { x: 20, y: 90, w: 440, h: 240 }, { x: 20, y: 90, w: 440, h: 240 }, { x: 20, y: 90, w: 440, h: 240 }, { x: 20, y: 326, w: 220, h: 24 }, { x: 300, y: 78, w: 150, h: 24 }, { x: 480, y: 120, w: 220, h: 120 }],
  ])[s];
  const frames = $derived(motionFrames(phone, step));
  const focus = $derived(frames[Math.min(phase, frames.length - 1)]);

  const rows1 = [
    { name: 'Zoom', whyEn: 'meeting process aomhost runs', whyZh: '会议进程 aomhost 在跑', ask: true },
    { name: 'Zoom · mic test', whyEn: 'no meeting process', whyZh: '没有会议进程', ask: false },
    { name: 'Chrome', whyEn: 'front tab is meet.google.com', whyZh: '前台标签是 meet.google.com', ask: true },
    { name: 'Chrome', whyEn: 'front tab is a document', whyZh: '前台标签是一份文档', ask: false },
    { name: 'WeChat', whyEn: 'not a meeting app', whyZh: '不是会议 app', ask: false },
  ];
  // Each lane changes in its own focused phase; no phase changes two lanes at once.
  const CHAT_SAMPLE_RATIO = VOXT_DETECT_CHAT_SAMPLE_ON_SEC / VOXT_DETECT_CHAT_HOLD_SEC;
  const lanes = [
    { name: 'Zoom · meeting process', subEn: 'asks at once', subZh: '马上问', fill: [0, 1, 1, 1, 1, 1, 1, 1], count: ['0 s', '0 s', '0 s', '0 s', '0 s', '0 s', '0 s', '0 s'] },
    { name: 'Teams · Webex', subEn: 'hold 1 s', subZh: '等 1 秒', fill: [0, 0, 0.4, 1, 1, 1, 1, 1], count: ['0 s', '0 s', '0.4 s', '1 s', '1 s', '1 s', '1 s', '1 s'] },
    { name: 'Feishu · Slack · Discord', subEn: '2 min on the mic', subZh: '麦克风用满 2 分钟', fill: [0, 0, 0, 0, CHAT_SAMPLE_RATIO, CHAT_SAMPLE_RATIO, 1, 0], count: ['0 s', '0 s', '0 s', '0 s', `${VOXT_DETECT_CHAT_SAMPLE_ON_SEC} s`, `${VOXT_DETECT_CHAT_SAMPLE_ON_SEC} s`, `${VOXT_DETECT_CHAT_HOLD_SEC} s`, '0 s'] },
  ];
  // The chat lane's own sequence: on, off (held), on again to ChatHold, then off Quiet resets it.
  const CHAT_STEP = [
    null, null, null, null,
    { en: 'on the mic · counting', zh: '用麦克风 · 累计' },
    { en: `off ${VOXT_DETECT_CHAT_SAMPLE_OFF_SEC} s · held at ${VOXT_DETECT_CHAT_SAMPLE_ON_SEC} s`, zh: `停 ${VOXT_DETECT_CHAT_SAMPLE_OFF_SEC} 秒 · 保持 ${VOXT_DETECT_CHAT_SAMPLE_ON_SEC} 秒` },
    { en: `on again → ${VOXT_DETECT_CHAT_HOLD_SEC} s`, zh: `再开 → ${VOXT_DETECT_CHAT_HOLD_SEC} 秒` },
    { en: `off ≥ ${VOXT_DETECT_QUIET_SEC} s → reset 0 s`, zh: `离开 ≥${VOXT_DETECT_QUIET_SEC} 秒 → 清零` },
  ];
  const chatSub = $derived(CHAT_STEP[Math.min(phase, 7)]);
  const FOCUS_LANE = [-1, 0, 1, 1, 2, 2, 2, 2];
  // Constructed, 100 ms per sample, floor fixed at 0 dB (the reference line):
  // Port of the whole roomFloor.heard (internal/meeting/quiet.go:52-79): the
  // floor is recomputed at every sample as the 20th percentile of the last
  // 30 s. This constructed window assumes the 30 s before it were a quiet
  // room at 0 dB (declared on the stage and in the deep dive), so the floor
  // stays 0 dB and the line is 8 dB. Same 100 ms samples as the stage:
  // [2,3,12,2,11,10,9,10,2,3,2,12,...], one leading spike, a four-sample run,
  // then a second lone spike during the quiet. It runs on the prefix the
  // cursor has reached.
  const TRACE_DB = [2, 3, 12, 2, 11, 10, 9, 10, 2, 3, 2, 12, 2, 2, 3, 2, 2, 3, 2, 2, 3, 2, 2, 3];
  const TRACE_LAST = TRACE_DB.length - 1;
  const SAMPLE_MS = 100;
  const QUIET_SEED = Math.round((VOXT_QUIET_FLOOR_WINDOW_SEC * 1000) / SAMPLE_MS); // 30 s at 0 dB
  function simulate(trace: number[]) {
    const recent: { at: number; db: number }[] = [];
    for (let k = QUIET_SEED; k >= 1; k--) recent.push({ at: -k * SAMPLE_MS, db: 0 });
    let prevAt = -SAMPLE_MS, prevOver = false, over = 0, overOnce = false, last = 0, lastSpeech = -1;
    const flags: boolean[] = [];
    for (let i = 0; i < trace.length; i++) {
      const at = i * SAMPLE_MS;
      const dt = Math.max(at - prevAt, 0);
      prevAt = at;
      const db = trace[i];
      while (recent.length && at - recent[0].at > VOXT_QUIET_FLOOR_WINDOW_SEC * 1000) recent.shift();
      recent.push({ at, db });
      const levels = recent.map((r) => r.db).sort((a, b) => a - b);
      const floor = levels[Math.floor(VOXT_QUIET_FLOOR_PCT * (levels.length - 1))];
      if (db < floor + VOXT_QUIET_OVER_FLOOR_DB) { prevOver = false; flags.push(false); continue; }
      if (!prevOver) { prevOver = true; flags.push(false); continue; } // one level alone is a click
      if (!overOnce || at - dt - last > VOXT_QUIET_SPEECH_GAP_MS) over = 0;
      overOnce = true; over += dt; last = at;
      const heard = over >= VOXT_QUIET_SPEECH_HOLD_MS;
      if (heard) lastSpeech = i;
      flags.push(heard);
    }
    return { flags, lastSpeech };
  }
  const CURSOR_FRAC = [0.2, 0.45, 0.7, 0.9, 1, 1, 1];
  const cursorIdx = $derived(CURSOR_FRAC[Math.min(phase, CURSOR_FRAC.length - 1)] * TRACE_LAST);
  const visibleIdx = $derived(Math.min(TRACE_LAST, Math.floor(cursorIdx)));
  const sim = $derived(simulate(TRACE_DB.slice(0, visibleIdx + 1)));
  const quietSec = $derived(sim.lastSpeech < 0 ? 0 : Math.max(0, (visibleIdx - sim.lastSpeech) * (SAMPLE_MS / 1000)));
  const jumped = $derived(phase >= 5);
  const atFiveMin = $derived(phase >= 6);

  const SILERO_PROBS = [0.07, 0.64, 0.88, 0.09, 0.06];
  function simulateSilero(probs: number[]) {
    let heard = 0, lastSpeech = -1;
    const flags: boolean[] = [];
    const quiets: number[] = [];
    for (let i = 0; i < probs.length; i++) {
      const end = (i + 1) * VOXT_MEETING_SILERO_CHUNK_MS;
      const speech = probs[i] >= VOXT_MEETING_SILERO_THRESHOLD;
      flags.push(speech);
      if (speech) { heard = end; lastSpeech = i; }
      quiets.push(Math.max(end - heard, 0));
    }
    return { flags, quiets, lastSpeech };
  }
  const silCount = $derived(Math.min(phase + 1, SILERO_PROBS.length));
  const silSeen = $derived(SILERO_PROBS.slice(0, silCount));
  const silSim = $derived(simulateSilero(silSeen));
  const silQuiet = $derived(phase >= 5 ? VOXT_QUIET_ASK_SEC * 1000 : (silSim.quiets[silSim.quiets.length - 1] ?? 0));
  const silJumped = $derived(phase >= 5);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1} data-focus-lane={step === 2 ? FOCUS_LANE[Math.min(phase, 7)] : ''} data-bar-full={step === 2 ? (phone ? 240 : 560) : ''}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)} data-threshold-y={phone ? 204 : 202} data-floor-y={phone ? 236 : 250} data-cursor-idx={cursorIdx.toFixed(2)} data-last-speech={sim.lastSpeech}>
      {#if step === 0}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('WHO IS ON THE MICROPHONE', '谁在用麦克风')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('no audio read · browser tab needs Accessibility', '不听声音 · 浏览器标签要辅助功能')}</text>
        {#if !phone}
          {#each rows1 as r, i}
            <rect x="20" y={108 + i * 62} width="680" height="52" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="36" y={132 + i * 62} class="label">{r.name}</text>
            <text x="36" y={150 + i * 62} class="detail">{t(r.whyEn, r.whyZh)}</text>
            <rect x="556" y={121 + i * 62} width="124" height="26" rx="7" fill={phase > i && r.ask ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase > i && r.ask ? 'var(--accent)' : 'var(--line)'} />
            <text x="618" y={139 + i * 62} text-anchor="middle" class="verdict">{phase > i ? (r.ask ? t('asks', '会问') : t('no', '不问')) : '…'}</text>
          {/each}
          <text x="28" y="432" class="pt">·</text>
          <text x="38" y="432" class="detail">{t('microphone check: which process, no audio, no permission', '麦克风检查：只看哪个进程，不听声音，不要权限')}</text>
          <text x="28" y="456" class="pt">·</text>
          <text x="38" y="456" class="detail">{t('browser front tab: read with Accessibility', '浏览器前台标签：用辅助功能读')}</text>
          <text x="28" y="480" class="pt">·</text>
          <text x="38" y="480" class="detail">{t('WeChat sends voice messages; it is not a meeting app', '微信会发语音消息，不算会议 app')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: internal/meetdetect/meetdetect.go:32-118,215-306.', '出处：internal/meetdetect/meetdetect.go:32-118,215-306。')}</text>
        {:else}
          {#each rows1 as r, i}
            <rect x="15" y={92 + i * 84} width="270" height="72" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="30" y={114 + i * 84} class="label strong">{r.name}</text>
            <text x="30" y={134 + i * 84} class="detail">{t(r.whyEn, r.whyZh)}</text>
            <rect x="190" y={100 + i * 84} width="88" height="22" rx="6" fill={phase > i && r.ask ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase > i && r.ask ? 'var(--accent)' : 'var(--line)'} />
            <text x="234" y={115 + i * 84} text-anchor="middle" class="verdict">{phase > i ? (r.ask ? t('asks', '会问') : t('no', '不问')) : '…'}</text>
          {/each}
          <text x="20" y="532" class="pt">·</text>
          <text x="30" y="532" class="detail">{t('microphone check: no audio, no permission', '麦克风检查：不听声音，不要权限')}</text>
          <text x="20" y="560" class="pt">·</text>
          <text x="30" y="560" class="detail">{t('browser front tab: Accessibility', '浏览器前台标签：辅助功能')}</text>
          <text x="20" y="588" class="pt">·</text>
          <text x="30" y="588" class="detail">{t('WeChat sends voice messages, not meetings', '微信发语音，不算会议')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: meetdetect.go:32-118.', '出处：meetdetect.go:32-118。')}</text>
        {/if}
      {:else if step === 1}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('THE CARD ASKS ONCE', '卡片只问一次')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('left side · does not take focus', '屏幕左边 · 不抢焦点')}</text>
        {#if !phone}
          <rect x="20" y="84" width="380" height="300" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="108" class="label">{t('SCREEN', '屏幕')}</text>
          {#if phase === 1}
            <rect x="44" y="170" width="250" height={VOXT_DETECT_COMPACT_H} rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="60" y="195" class="verdict accent">{t('Detected a meeting · Zoom', '检测到会议 · Zoom')}</text>
          {:else}
            <rect x="44" y="170" width="250" height="120" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="60" y="198" class="label">{t('Detected a meeting', '检测到会议')}</text>
            <text x="60" y="220" class="detail">Zoom</text>
            <rect x="60" y="238" width="150" height="28" rx="7" fill="var(--accent)" />
            <text x="135" y="257" text-anchor="middle" class="cta">{t('Start recording', '开始记录')}</text>
            <text x="224" y="257" class="cta">▾</text>
            <text x="278" y="190" text-anchor="end" class="detail">×</text>
          {/if}
          <text x="420" y="110" class="label">{t('ON THE CARD', '卡片上')}</text>
          <text x="420" y="140" class="detail">{t('Start recording', '开始记录')}</text>
          <text x="420" y="166" class="detail">{t(`Ask again in ${VOXT_DETECT_ASK_LATER_SEC / 60} min`, `${VOXT_DETECT_ASK_LATER_SEC / 60} 分钟后再问`)}</text>
          <text x="420" y="192" class="detail">{t('Start automatically', '自动开始记录')}</text>
          <text x="420" y="218" class="detail">{t('Do not ask again', '不再提醒')}</text>
          <text x="420" y="244" class="detail">{t('Detection settings', '检测设置')}</text>
          <text x="420" y="270" class="detail">{t('× closes this meeting', '× 只关这一场')}</text>
          <text x="420" y="304" class="detail">{t(`${VOXT_DETECT_ASK_REST_SEC} s no pointer → one line`, `8 秒没鼠标 → 缩成一行`)}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: meeting_detect.go:28-34,327-333; meeting_ask_view.go:15-18.', '出处：meeting_detect.go:28-34,327-333；meeting_ask_view.go:15-18。')}</text>
        {:else}
          <rect x="15" y="80" width="270" height="240" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="102" class="label">{t('SCREEN', '屏幕')}</text>
          {#if phase === 1}
            <rect x="30" y="160" width="240" height={VOXT_DETECT_COMPACT_H} rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="44" y="185" class="verdict accent">{t('Detected a meeting · Zoom', '检测到会议 · Zoom')}</text>
          {:else}
            <rect x="30" y="150" width="240" height="120" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="44" y="178" class="label">{t('Detected a meeting', '检测到会议')}</text>
            <text x="44" y="200" class="detail">Zoom</text>
            <rect x="44" y="218" width="150" height="28" rx="7" fill="var(--accent)" />
            <text x="119" y="237" text-anchor="middle" class="cta">{t('Start recording', '开始记录')}</text>
            <text x="254" y="170" text-anchor="end" class="detail">×</text>
          {/if}
          <text x="20" y="350" class="label">{t('ON THE CARD', '卡片上')}</text>
          <text x="20" y="378" class="detail">{t('Start recording', '开始记录')}</text>
          <text x="20" y="402" class="detail">{t(`Ask again in ${VOXT_DETECT_ASK_LATER_SEC / 60} min`, `${VOXT_DETECT_ASK_LATER_SEC / 60} 分钟后再问`)}</text>
          <text x="20" y="426" class="detail">{t('Start automatically', '自动开始记录')}</text>
          <text x="20" y="450" class="detail">{t('Do not ask again', '不再提醒')}</text>
          <text x="20" y="474" class="detail">{t('Detection settings', '检测设置')}</text>
          <text x="20" y="498" class="detail">{t('× closes this meeting', '× 只关这一场')}</text>
          <text x="20" y="534" class="detail">{t('8 s no pointer → one line', '8 秒没鼠标 → 缩成一行')}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: meeting_detect.go:28-34.', '出处：meeting_detect.go:28-34。')}</text>
        {/if}
      {:else if step === 2}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('WAITING BY APP', '按 app 决定等多久')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t(`Zoom at once · 1 s · ${VOXT_DETECT_CHAT_HOLD_SEC / 60} min of mic`, `Zoom 马上 · 1 秒 · 麦克风 ${VOXT_DETECT_CHAT_HOLD_SEC / 60} 分钟`)}</text>
        <text x={W / 2} y={phone ? 74 : 80} text-anchor="middle" class="detail">{t('right number: seconds counted toward its rule', '右边的数字：朝各自规则累计的秒数')}</text>
        {#if !phone}
          {#each lanes as lane, i}
            <rect x="20" y={100 + i * 90} width="680" height="74" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="36" y={124 + i * 90} class="label">{lane.name}</text>
            <text x="684" y={124 + i * 90} text-anchor="end" class="detail">{i === 2 && chatSub ? t(chatSub.en, chatSub.zh) : t(lane.subEn, lane.subZh)}</text>
            <rect x="36" y={138 + i * 90} width="560" height="12" rx="6" fill="var(--accent-soft)" stroke="var(--line)" />
            <rect x="36" y={138 + i * 90} width={Math.round(560 * lane.fill[Math.min(phase, 7)])} height="12" rx="6" fill="var(--accent)" data-lane={i} />
            <text x="620" y={150 + i * 90} class="mono lane-count" data-lane={i}>{lane.count[Math.min(phase, 7)]}</text>
          {/each}
          <text x="28" y="380" class="pt">·</text>
          <text x="38" y="380" class="detail">{t(`chat lane counts only mic time: ${VOXT_DETECT_CHAT_SAMPLE_ON_SEC} s on → ${VOXT_DETECT_CHAT_SAMPLE_OFF_SEC} s off (holds at ${VOXT_DETECT_CHAT_SAMPLE_ON_SEC} s) → on again to ${VOXT_DETECT_CHAT_HOLD_SEC} s`, `聊天行只算麦克风时间：${VOXT_DETECT_CHAT_SAMPLE_ON_SEC} 秒开 → 停 ${VOXT_DETECT_CHAT_SAMPLE_OFF_SEC} 秒（保持 ${VOXT_DETECT_CHAT_SAMPLE_ON_SEC} 秒）→ 再开累计到 ${VOXT_DETECT_CHAT_HOLD_SEC} 秒`)}</text>
          <text x="28" y="404" class="pt">·</text>
          <text x="38" y="404" class="detail">{t(`${VOXT_DETECT_QUIET_SEC / 60} min off resets it to 0 s; chat apps never auto-start`, `离开 ${VOXT_DETECT_QUIET_SEC / 60} 分钟清零回 0 秒；聊天 app 从不自动开始`)}</text>
          <text x="28" y="428" class="pt">·</text>
          <text x="38" y="428" class="detail">{t(`the wait was ${VOXT_DETECT_HOLD_WAS_SEC} s until 11-25`, `这个等待在 11-25 之前是 ${VOXT_DETECT_HOLD_WAS_SEC} 秒`)}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: internal/meetdetect/meetdetect.go:99-118,222-306.', '出处：internal/meetdetect/meetdetect.go:99-118,222-306。')}</text>
        {:else}
          {#each lanes as lane, i}
            <rect x="15" y={96 + i * 130} width="270" height="114" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="30" y={120 + i * 130} class="label strong">{lane.name}</text>
            <text x="30" y={140 + i * 130} class="detail">{i === 2 && chatSub ? t(chatSub.en, chatSub.zh) : t(lane.subEn, lane.subZh)}</text>
            <rect x="30" y={154 + i * 130} width="240" height="12" rx="6" fill="var(--accent-soft)" stroke="var(--line)" />
            <rect x="30" y={154 + i * 130} width={Math.round(240 * lane.fill[Math.min(phase, 7)])} height="12" rx="6" fill="var(--accent)" data-lane={i} />
            <text x="270" y={188 + i * 130} text-anchor="end" class="mono lane-count" data-lane={i}>{lane.count[Math.min(phase, 7)]}</text>
          {/each}
          <text x="20" y="494" class="pt">·</text>
          <text x="30" y="494" class="detail">{t('chat lane counts only mic time:', '聊天行只算麦克风时间：')}</text>
          <text x="30" y="512" class="detail">{t(`${VOXT_DETECT_CHAT_SAMPLE_ON_SEC} s on → ${VOXT_DETECT_CHAT_SAMPLE_OFF_SEC} s off (holds at ${VOXT_DETECT_CHAT_SAMPLE_ON_SEC} s)`, `${VOXT_DETECT_CHAT_SAMPLE_ON_SEC} 秒开 → 停 ${VOXT_DETECT_CHAT_SAMPLE_OFF_SEC} 秒（保持 ${VOXT_DETECT_CHAT_SAMPLE_ON_SEC} 秒）`)}</text>
          <text x="30" y="530" class="detail">{t(`→ on again to ${VOXT_DETECT_CHAT_HOLD_SEC} s`, `→ 再开累计到 ${VOXT_DETECT_CHAT_HOLD_SEC} 秒`)}</text>
          <text x="20" y="554" class="pt">·</text>
          <text x="30" y="554" class="detail">{t(`${VOXT_DETECT_QUIET_SEC / 60} min off resets it to 0 s`, `离开 ${VOXT_DETECT_QUIET_SEC / 60} 分钟清零回 0 秒`)}</text>
          <text x="30" y="572" class="detail">{t('chat apps never auto-start', '聊天 app 从不自动开始')}</text>
          <text x="20" y="602" class="pt">·</text>
          <text x="30" y="602" class="detail">{t(`the wait was ${VOXT_DETECT_HOLD_WAS_SEC} s until 11-25`, `等待在 11-25 前是 ${VOXT_DETECT_HOLD_WAS_SEC} 秒`)}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: meetdetect.go:99-118.', '出处：meetdetect.go:99-118。')}</text>
        {/if}
      {:else if step === 3}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('WHICH DETECTOR DECIDES SPEECH', '谁来判定说话')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('with Silero: its live detector decides', '有 Silero 时：实时检测说了算')}</text>
        {#if !phone}
          <rect x="20" y="74" width="680" height="206" rx="10" fill="var(--bg)" stroke="var(--accent)" />
          <text x="36" y="100" class="label accent">{t('WITH SILERO STREAM · tr.silero = true', '有 SILERO 流 · tr.silero = true')}</text>
          <rect x="36" y="112" width="380" height="154" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="48" y="134" class="detail">{t(`Speech.Push: ${VOXT_MEETING_SPEECH_FRAME_MS} ms frames`, `Speech.Push：${VOXT_MEETING_SPEECH_FRAME_MS} 毫秒小帧`)}</text>
          <text x="48" y="152" class="detail">{t(`Silero chunk: ${VOXT_MEETING_SILERO_CHUNK_SAMPLES} samples = ${VOXT_MEETING_SILERO_CHUNK_MS} ms`, `Silero 小块：${VOXT_MEETING_SILERO_CHUNK_SAMPLES} 个样本 = ${VOXT_MEETING_SILERO_CHUNK_MS} 毫秒`)}</text>
          <text x="48" y="170" class="detail">{t(`speech when probability ≥ ${VOXT_MEETING_SILERO_THRESHOLD}`, `概率 ≥ ${VOXT_MEETING_SILERO_THRESHOLD} 时算说话`)}</text>
          <line x1="48" y1="217" x2="404" y2="217" stroke="var(--accent)" stroke-dasharray="5 4" />
          <text x="404" y="212" text-anchor="end" class="detail accent">{VOXT_MEETING_SILERO_THRESHOLD}</text>
          {#each silSeen as p, i}
            {@const speech = silSim.flags[i]}
            {@const h = p * 54}
            <rect x={56 + i * 66} y={244 - h} width="34" height={h} rx="3"
              fill={speech ? 'var(--accent)' : 'var(--muted)'}
              data-silero-prob={p} data-silero-speech={speech ? '1' : '0'} />
            <text x={56 + i * 66 + 17} y="262" text-anchor="middle" class="detail">{p.toFixed(2)}</text>
          {/each}
          <rect x="432" y="112" width="252" height="154" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="448" y="136" class="label">{t('QUIET CLOCK', '安静计时')}</text>
          <text x="448" y="166" class="mono quiet-value" data-quiet-ms={silQuiet}>{silJumped ? t(`quiet 5 min = ${VOXT_QUIET_ASK_SEC} s`, `已安静 5 分钟 = ${VOXT_QUIET_ASK_SEC} 秒`) : t(`quiet ${silQuiet} ms`, `已安静 ${silQuiet} 毫秒`)}</text>
          <text x="448" y="190" class="detail">Quiet = Elapsed − heard</text>
          <text x="448" y="214" class="detail">{t('speech: live.spoke() changes', '说话：live.spoke() 改变')}</text>
          <text x="448" y="234" class="detail">{t('→ noteSpeech(): heard = Elapsed', '→ noteSpeech()：heard = Elapsed')}</text>
          <text x="448" y="254" class="detail">{t('→ Quiet resets to 0', '→ 安静计时清零')}</text>
          <rect x="20" y="294" width="380" height="112" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="36" y="320" class="label">{t('NO SILERO STREAM · tr.silero = false', '没有 SILERO 流 · tr.silero = false')}</text>
          <text x="36" y="344" class="detail">{t('Speech → energy VAD fallback (Ch. 3 Step 8)', 'Speech → 能量 VAD 兜底（第 3 章第 8 步）')}</text>
          <text x="36" y="366" class="detail">{t('Quiet → room-floor rule → Step 5', 'Quiet → 房间底噪规则 → 第 5 步')}</text>
          <text x="36" y="388" class="detail">{t('track.go skips floor.heard when tr.silero is true', 'tr.silero 为 true 时 track.go 不调用 floor.heard')}</text>
          {#if !silJumped}
            <rect x="420" y="294" width="280" height="112" rx="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="5 4" />
            <text x="436" y="332" class="detail">{t('quiet reaches 5 min (300 s)', '安静到 5 分钟（300 秒）')}</text>
            <text x="436" y="356" class="detail">{t('→ the card asks whether the meeting ended', '→ 卡片问会议是不是结束了')}</text>
          {:else}
            <rect x="420" y="294" width="280" height="112" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="436" y="320" class="label">{t('The meeting ended?', '会议结束了？')}</text>
            <text x="436" y="344" class="detail">{t(`${VOXT_QUIET_ASK_SEC / 60} min without speech · time jump`, `${VOXT_QUIET_ASK_SEC / 60} 分钟没说话 · 时间跳变`)}</text>
            <rect x="436" y="360" width="132" height="28" rx="7" fill="var(--accent)" />
            <text x="502" y="379" text-anchor="middle" class="cta">{t('Stop recording', '结束记录')}</text>
          {/if}
          <text x="28" y="444" class="pt">·</text>
          <text x="38" y="444" class="detail">{t('tr.silero = true when the live transcriber opens a Silero stream', '实时识别打开 Silero 流时 tr.silero = true')}</text>
          <text x="28" y="468" class="pt">·</text>
          <text x="38" y="468" class="detail">{t('with Silero, the room-floor rule is not called (track.go: !tr.silero)', '有 Silero 时不调用房间底噪规则（track.go: !tr.silero）')}</text>
          <text x="28" y="492" class="pt">·</text>
          <text x="38" y="492" class="detail">{t('no Silero stream: Speech and Quiet use the fallback, shown in Step 5', '没有 Silero 流：Speech 和 Quiet 走兜底，画在第 5 步')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(`constructed probabilities · ${VOXT_MEETING_SILERO_CHUNK_MS} ms chunk = ${VOXT_MEETING_SILERO_CHUNK_SAMPLES} samples ÷ 16,000/s`, `构造的概率 · ${VOXT_MEETING_SILERO_CHUNK_MS} 毫秒 = ${VOXT_MEETING_SILERO_CHUNK_SAMPLES} 样本 ÷ 16,000/秒`)}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: speech.go:48-102; track_transcribe.go:65-78,127-136; track.go:109-112; manager.go:523-528.', '出处：speech.go:48-102；track_transcribe.go:65-78,127-136；track.go:109-112；manager.go:523-528。')}</text>
        {:else}
          <rect x="10" y="52" width="320" height="174" rx="10" fill="var(--bg)" stroke="var(--accent)" />
          <text x="20" y="70" class="label accent">{t('WITH SILERO STREAM · tr.silero = true', '有 SILERO 流 · tr.silero = true')}</text>
          <text x="20" y="86" class="detail">{t(`${VOXT_MEETING_SPEECH_FRAME_MS} ms frames · ${VOXT_MEETING_SILERO_CHUNK_SAMPLES}-sample chunk = ${VOXT_MEETING_SILERO_CHUNK_MS} ms`, `${VOXT_MEETING_SPEECH_FRAME_MS} 毫秒小帧 · ${VOXT_MEETING_SILERO_CHUNK_SAMPLES} 样本小块 = ${VOXT_MEETING_SILERO_CHUNK_MS} 毫秒`)}</text>
          <text x="20" y="100" class="detail">{t(`speech when probability ≥ ${VOXT_MEETING_SILERO_THRESHOLD}`, `概率 ≥ ${VOXT_MEETING_SILERO_THRESHOLD} 时算说话`)}</text>
          <line x1="20" y1="135" x2="320" y2="135" stroke="var(--accent)" stroke-dasharray="5 4" />
          <text x="320" y="131" text-anchor="end" class="detail accent">{VOXT_MEETING_SILERO_THRESHOLD}</text>
          {#each silSeen as p, i}
            {@const speech = silSim.flags[i]}
            {@const h = p * 42}
            <rect x={34 + i * 60} y={156 - h} width="34" height={h} rx="3"
              fill={speech ? 'var(--accent)' : 'var(--muted)'}
              data-silero-prob={p} data-silero-speech={speech ? '1' : '0'} />
            <text x={51 + i * 60} y="171" text-anchor="middle" class="detail">{p.toFixed(2)}</text>
          {/each}
          <text x="20" y="190" class="mono quiet-value" data-quiet-ms={silQuiet}>{silJumped ? t(`quiet 5 min = ${VOXT_QUIET_ASK_SEC} s`, `已安静 5 分钟 = ${VOXT_QUIET_ASK_SEC} 秒`) : t(`quiet ${silQuiet} ms`, `已安静 ${silQuiet} 毫秒`)}</text>
          <text x="320" y="190" text-anchor="end" class="detail">Quiet = Elapsed − heard</text>
          <text x="20" y="208" class="detail">{t('speech: noteSpeech() sets heard = Elapsed → Quiet 0', '说话：noteSpeech() 把 heard = Elapsed → 安静 0')}</text>
          <rect x="10" y="230" width="196" height="64" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="20" y="248" class="label">{t('NO SILERO · tr.silero = false', '没有 SILERO 流 · tr.silero = false')}</text>
          <text x="20" y="264" class="detail">{t('Speech → energy VAD', 'Speech → 能量 VAD')}</text>
          <text x="20" y="280" class="detail">{t('Quiet → room floor (Step 5)', 'Quiet → 房间底噪（第 5 步）')}</text>
          {#if !silJumped}
            <rect x="216" y="230" width="114" height="64" rx="8" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="5 4" />
            <text x="224" y="252" class="detail">{t('5 min quiet', '安静 5 分钟')}</text>
            <text x="224" y="268" class="detail">{t('→ card asks', '→ 卡片问')}</text>
          {:else}
            <rect x="216" y="230" width="114" height="64" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="224" y="248" class="label">{t('Meeting ended?', '会议结束了？')}</text>
            <rect x="224" y="258" width="98" height="24" rx="6" fill="var(--accent)" />
            <text x="273" y="275" text-anchor="middle" class="cta">{t('Stop recording', '结束记录')}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(`constructed probabilities · 32 ms chunk = 512 ÷ 16,000 s`, `构造的概率 · 32 毫秒小块 = 512 ÷ 16,000 秒`)}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: speech.go; track_transcribe.go; track.go.', '出处：speech.go；track_transcribe.go；track.go。')}</text>
        {/if}
      {:else if step === 4}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('NO SILERO · FIVE QUIET MINUTES', '没有 SILERO · 安静的五分钟')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('room-floor fallback · 5 min quiet asks', '房间底噪兜底 · 安静 5 分钟就问')}</text>
        {#if !phone}
          <rect x="20" y="82" width="440" height="240" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <line x1="40" y1="250" x2="440" y2="250" stroke="var(--muted)" stroke-dasharray="6 4" />
          <text x="40" y="268" class="detail">{t(`room floor · lowest ${VOXT_QUIET_FLOOR_PCT * 100}% of ${VOXT_QUIET_FLOOR_WINDOW_SEC} s`, `房间底噪 · ${VOXT_QUIET_FLOOR_WINDOW_SEC} 秒里最低的 ${VOXT_QUIET_FLOOR_PCT * 100}%`)}</text>
          <line x1="40" y1="202" x2="440" y2="202" stroke="var(--accent)" stroke-dasharray="6 4" />
          <text x="440" y="198" text-anchor="end" class="detail accent">{t(`floor + ${VOXT_QUIET_OVER_FLOOR_DB} dB`, `底噪 + ${VOXT_QUIET_OVER_FLOOR_DB} dB`)}</text>
          {#each TRACE_DB.slice(0, visibleIdx + 1) as db, i}
            {@const h = db * 6}
            <rect x={44 + i * (368 / TRACE_LAST)} y={250 - h} width="10" height={h} rx="2"
              fill={db >= VOXT_QUIET_OVER_FLOOR_DB ? 'var(--accent)' : 'var(--muted)'}
              data-db={db} data-speech={sim.flags[i] ? '1' : '0'} />
          {/each}
          <line x1={44 + cursorIdx * (368 / TRACE_LAST)} y1="90" x2={44 + cursorIdx * (368 / TRACE_LAST)} y2="254" stroke="var(--fg)" stroke-width="1.5" />
          <text x="20" y="340" class="label">{t(`quiet so far: ${quietSec.toFixed(1)} s`, `已安静 ${quietSec.toFixed(1)} 秒`)}</text>
          <text x="20" y="362" class="detail">{t(`speech = ${VOXT_QUIET_OVER_FLOOR_DB} dB over floor for ${VOXT_QUIET_SPEECH_HOLD_MS} ms; gaps ≤ ${VOXT_QUIET_SPEECH_GAP_MS} ms`, `说话 = 高出 ${VOXT_QUIET_OVER_FLOOR_DB} dB、持续 ${VOXT_QUIET_SPEECH_HOLD_MS} 毫秒；停顿 ≤ ${VOXT_QUIET_SPEECH_GAP_MS} 毫秒`)}</text>
          <text x="20" y="384" class="mono">{t(`bar ${SAMPLE_MS} ms · first over bar arms · 3 more pass the ${VOXT_QUIET_SPEECH_HOLD_MS} ms hold (4th bar)`, `每根 ${SAMPLE_MS} 毫秒 · 第一根只预备 · 再过 3 根越过 ${VOXT_QUIET_SPEECH_HOLD_MS} 毫秒（第 4 根）`)}</text>
          {#if jumped}
            <text x="440" y="94" text-anchor="end" class="detail accent">{t('time jump → 5 min later', '时间跳到 5 分钟后')}</text>
          {/if}
          {#if atFiveMin}
            <rect x="480" y="120" width="220" height="120" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="496" y="148" class="label">{t('The meeting ended?', '会议结束了？')}</text>
            <text x="496" y="170" class="detail">{t(`no speech detected for ${VOXT_QUIET_ASK_SEC / 60} min`, `已经 ${VOXT_QUIET_ASK_SEC / 60} 分钟没检测到说话`)}</text>
            <rect x="496" y="186" width="120" height="28" rx="7" fill="var(--accent)" />
            <text x="556" y="205" text-anchor="middle" class="cta">{t('Stop recording', '结束记录')}</text>
          {/if}
          <text x="28" y="408" class="pt">·</text>
          <text x="38" y="408" class="detail">{t(`mic noise alone: ${VOXT_QUIET_NOISE_LOW_DBFS} to ${VOXT_QUIET_NOISE_HIGH_DBFS} dBFS, sound below the line`, `麦克风自己的底噪：${VOXT_QUIET_NOISE_LOW_DBFS} 到 ${VOXT_QUIET_NOISE_HIGH_DBFS} dBFS，有声音但在线下面`)}</text>
          <text x="28" y="432" class="pt">·</text>
          <text x="38" y="432" class="detail">{t('one spike over the line is not speech; the run that clears it is', '单独一根越过线不算说话；能连续越过的那串才算')}</text>
          <text x="28" y="456" class="pt">·</text>
          <text x="38" y="456" class="detail">{t(`false detections / 1000 min: ${VOXT_QUIET_FALSE_6DB} at 6 dB, ${VOXT_QUIET_FALSE_8DB} at 8 dB`, `每 1000 分钟误报：6 dB 时 ${VOXT_QUIET_FALSE_6DB}，8 dB 时 ${VOXT_QUIET_FALSE_8DB}`)}</text>
          <text x="28" y="480" class="pt">·</text>
          <text x="38" y="480" class="detail">{t(`${VOXT_QUIET_SIM_RUNS} × 5 min: no false positive; ${VOXT_QUIET_HEARD_DB} dB speech heard in 5 s`, `${VOXT_QUIET_SIM_RUNS} 段 5 分钟无误报；高出 ${VOXT_QUIET_HEARD_DB} dB 的话 5 秒内听到`)}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(`prior ${VOXT_QUIET_FLOOR_WINDOW_SEC} s assumed quiet (0 dB); each bar ${SAMPLE_MS} ms`, `假设前面 ${VOXT_QUIET_FLOOR_WINDOW_SEC} 秒安静（0 dB）；每根 ${SAMPLE_MS} 毫秒`)}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: meeting_detect_end.go:16-18; internal/meeting/quiet.go:26-79; behavior.md §9.27.', '出处：meeting_detect_end.go:16-18；internal/meeting/quiet.go:26-79；behavior.md §9.27。')}</text>
        {:else}
          <rect x="10" y="52" width="320" height="164" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <line x1="20" y1="188" x2="320" y2="188" stroke="var(--muted)" stroke-dasharray="6 4" />
          <text x="20" y="204" class="detail">{t(`room floor · lowest ${VOXT_QUIET_FLOOR_PCT * 100}% of ${VOXT_QUIET_FLOOR_WINDOW_SEC} s`, `房间底噪 · ${VOXT_QUIET_FLOOR_WINDOW_SEC} 秒里最低的 ${VOXT_QUIET_FLOOR_PCT * 100}%`)}</text>
          <line x1="20" y1="156" x2="320" y2="156" stroke="var(--accent)" stroke-dasharray="6 4" />
          <text x="20" y="124" class="detail accent">{t(`floor + ${VOXT_QUIET_OVER_FLOOR_DB} dB`, `底噪 + ${VOXT_QUIET_OVER_FLOOR_DB} dB`)}</text>
          {#each TRACE_DB.slice(0, visibleIdx + 1) as db, i}
            {@const h = db * 4}
            <rect x={22 + i * (300 / TRACE_LAST)} y={188 - h} width="6" height={h} rx="1.5"
              fill={db >= VOXT_QUIET_OVER_FLOOR_DB ? 'var(--accent)' : 'var(--muted)'}
              data-db={db} data-speech={sim.flags[i] ? '1' : '0'} />
          {/each}
          <line x1={22 + cursorIdx * (300 / TRACE_LAST)} y1="132" x2={22 + cursorIdx * (300 / TRACE_LAST)} y2="192" stroke="var(--fg)" stroke-width="1.5" />
          <text x="20" y="72" class="label">{t(`quiet so far: ${quietSec.toFixed(1)} s`, `已安静 ${quietSec.toFixed(1)} 秒`)}</text>
          <text x="20" y="88" class="detail">{t(`bar ${SAMPLE_MS} ms · arm + 3 more = ${VOXT_QUIET_SPEECH_HOLD_MS} ms · gaps ≤ ${VOXT_QUIET_SPEECH_GAP_MS} ms`, `每根 ${SAMPLE_MS} 毫秒 · 第 4 根到 ${VOXT_QUIET_SPEECH_HOLD_MS} 毫秒 · 停顿 ≤ ${VOXT_QUIET_SPEECH_GAP_MS} 毫秒`)}</text>
          {#if jumped}
            <text x="320" y="68" text-anchor="end" class="detail accent">{t('time jump → 5 min later', '时间跳到 5 分钟后')}</text>
          {/if}
          {#if atFiveMin}
            <rect x="10" y="224" width="320" height="72" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="22" y="246" class="label">{t('The meeting ended?', '会议结束了？')}</text>
            <text x="22" y="266" class="detail">{t(`${VOXT_QUIET_ASK_SEC / 60} min no speech detected`, `${VOXT_QUIET_ASK_SEC / 60} 分钟没检测到说话`)}</text>
            <rect x="204" y="240" width="114" height="26" rx="7" fill="var(--accent)" />
            <text x="261" y="258" text-anchor="middle" class="cta">{t('Stop recording', '结束记录')}</text>
          {:else}
            <rect x="10" y="224" width="320" height="72" rx="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="5 4" />
            <text x="22" y="256" class="detail">{t(`quiet reaches ${VOXT_QUIET_ASK_SEC / 60} min (${VOXT_QUIET_ASK_SEC} s) → card asks`, `安静到 ${VOXT_QUIET_ASK_SEC / 60} 分钟（${VOXT_QUIET_ASK_SEC} 秒）→ 卡片问`)}</text>
          {/if}
          <text x="20" y="312" class="detail">{t(`false / 1000 min: ${VOXT_QUIET_FALSE_6DB} at 6 dB, ${VOXT_QUIET_FALSE_8DB} at 8 dB · ${VOXT_QUIET_HEARD_DB} dB in 5 s`, `每千分钟误报：6 dB ${VOXT_QUIET_FALSE_6DB}，8 dB ${VOXT_QUIET_FALSE_8DB} · ${VOXT_QUIET_HEARD_DB} dB 5 秒内听到`)}</text>
          <text x="20" y="326" class="detail">{t(`mic noise ${VOXT_QUIET_NOISE_LOW_DBFS}..${VOXT_QUIET_NOISE_HIGH_DBFS} dBFS · ${VOXT_QUIET_SIM_RUNS} × 5 min: no false`, `麦克风底噪 ${VOXT_QUIET_NOISE_LOW_DBFS}..${VOXT_QUIET_NOISE_HIGH_DBFS} dBFS · ${VOXT_QUIET_SIM_RUNS} 段 5 分钟无误报`)}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(`prior ${VOXT_QUIET_FLOOR_WINDOW_SEC} s quiet (0 dB); ${SAMPLE_MS} ms/bar`, `假设前面 ${VOXT_QUIET_FLOOR_WINDOW_SEC} 秒安静（0 dB）；每根 ${SAMPLE_MS} 毫秒`)}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: quiet.go:26-79; behavior.md §9.27.', '出处：quiet.go:26-79；behavior.md §9.27。')}</text>
        {/if}
      {/if}
      {#if focus}
        <rect class="motion-focus" x={focus.x - 4} y={focus.y - 4} width={focus.w + 8} height={focus.h + 8} rx="12" fill="none" stroke="var(--eos)" stroke-width="3" />
      {/if}
      <LoopProgress ms={lapMs} {lap} x={phone ? (step >= 3 ? 268 : 236) : 640} y={phone ? (step >= 3 ? 4 : H - 44) : 20} />
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 16px; font-weight: 650; fill: var(--fg); }
  .subtitle { font-size: 13px; font-weight: 600; fill: var(--accent); }
  .label { font-size: 12px; font-weight: 700; fill: var(--fg); }
  .label.strong { font-weight: 750; }
  .detail { font-size: 11px; fill: var(--fg); }
  .accent { fill: var(--accent); }
  .mono { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  .verdict { font-size: 11.5px; font-weight: 700; fill: var(--fg); }
  .verdict.accent { fill: var(--accent); }
  .cta { font-size: 11px; font-weight: 700; fill: var(--bg); }
  .footnote { font-size: 10.5px; }
  .pt { font-size: 11px; fill: var(--muted); }
  .motion-focus { pointer-events: none; transition: x 240ms, y 240ms, width 240ms, height 240ms; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .verdict, .cta, .mono, .footnote { font-size: 11px; }
  }
</style>
