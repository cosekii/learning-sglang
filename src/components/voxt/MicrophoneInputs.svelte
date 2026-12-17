<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import StepControls from '../StepControls.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_INPUT_FIRST_AUDIO_MIN_MS,
    VOXT_INPUT_FIRST_AUDIO_MAX_MS,
    VOXT_INPUT_START_NOTICE_MS,
    VOXT_INPUT_WORST_FIRST_AUDIO_MS,
    VOXT_INPUT_NEW_ENGINE_MIN_MS,
    VOXT_INPUT_NEW_ENGINE_MAX_MS,
    VOXT_INPUT_REUSED_ENGINE_MS,
    VOXT_INPUT_WATCHDOG_MS,
    VOXT_INPUT_SILENT_LIMIT,
    VOXT_INPUT_HOLD_MIN_HZ,
    VOXT_INPUT_HOLD_DICTATION_S,
    VOXT_INPUT_AIRPODS_ZERO_MS,
    VOXT_INPUT_DEMO_HOLD_S,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);

  const steps = [{
    caption: 'The helper tries the microphones in your order, then the system default. Words are not heard until the first audio arrives.',
    captionZh: 'helper 按你排的顺序试麦克风，都不行就用系统默认。第一段声音到达前，你说的话不会被听见。',
  }, {
    caption: 'While recording, the input is open and the microphone light is on. A stop closes the input but keeps its engine ready; the next recording reuses it.',
    captionZh: '录音时输入开着，麦克风灯亮着。停下只关输入，引擎留着准备，下次录音直接复用它。',
  }, {
    caption: 'After a stop, a fast Bluetooth input can stay on with its sound off. The next recording then does not open with silence.',
    captionZh: '停下以后，快的蓝牙输入可以留着，但声音关掉。下一次录音开头就不会是一段安静。',
  }, {
    caption: 'If input goes silent, a watchdog rebuilds it; the third silence ends the recording. A lost device tries the next input, then the default, else ends.',
    captionZh: '输入没声音时看门狗重建；第三次没声音就结束录音。设备消失就试下一个输入，再试默认，都不行就结束。',
  }];

  const ariaLabels = [{
    en: 'The requested order lists a USB microphone and AirPods, then the default input. The helper tries each in turn: the USB microphone answers first, so it is the chosen input, and the fallback fields stay empty. A timeline starts at the request; capture.started and the first audio arrive 200 to 400 milliseconds later, and the overlay shows Starting the microphone past 0.4 seconds. If no input starts at all, the answer is device_unavailable.',
    zh: '请求的顺序里列出 USB 麦克风和 AirPods，最后是默认输入。helper 依次试：USB 麦克风先回应，所以选它，回退字段空着。时间线从请求开始；capture.started 和第一段声音在 200 到 400 毫秒后到达，超过 0.4 秒浮窗显示「正在启动麦克风」。一个输入都起不来时，回答是 device_unavailable。',
  }, {
    en: 'While a recording runs, the engine is recording and the input is open with the microphone light on. When it stops, the engine is left stopped and prepared and the input is closed so the microphone light is off. The next recording on the same input starts that engine in about 280 milliseconds. A new engine takes 370 to 450 milliseconds, and a configuration change drops the prepared one.',
    zh: '录音时，引擎在录音，输入开着，麦克风灯亮着。停下以后，引擎停住并保持准备状态，输入关闭，麦克风指示灯灭了。下一次在同一输入录音，启动这个引擎约 280 毫秒。新造一个引擎要 370 到 450 毫秒；配置一变，准备好的引擎就被丢掉。',
  }, {
    en: 'Two AirPods recordings. Without a hold, the first 100 milliseconds are voice and then about half a second of zeros. With a hold, one IOProc keeps the 44.1 kHz input running while every stream is switched off, so the device stays awake but no audio is read and the microphone is not in use. A dictation asks for a 20 second hold; the example draws 15 seconds. The hold ends on expiry, an input failure, sleep or helper exit.',
    zh: '两次 AirPods 录音。没有保持时，开头 100 毫秒是说话声，然后约半秒是零。有保持时，一个 IOProc 让 44.1 kHz 的输入继续跑着，但所有流都关掉，所以设备醒着却没人读声音，麦克风也不在使用中。听写要 20 秒保持；图上画 15 秒。保持会在到期、输入出错、睡眠或 helper 退出时结束。',
  }, {
    en: 'Run A is one recording whose input is the USB microphone. Its silentEngines count goes 0 to 1 to 2 to 3: after 1.2 seconds with no audio the watchdog rebuilds, silentEngines 1 rebuilds on USB, 2 uses the default input, and 3 ends the job: device_unavailable if no audio ever came, else the recording so far with reason noCallback. Run B is a separate recording whose USB microphone went away: it tries the next device in the list, then the default input, and when none starts it ends with reason deviceLost. A recording that follows the default input follows a new default.',
    zh: 'A 段是一段录音，输入是 USB 麦克风。它的 silentEngines 从 0 走到 1、2、3：1.2 秒没声音看门狗就重建，1 在 USB 上重建，2 换到默认输入，3 结束任务：始终没声音是 device_unavailable，否则交回已有录音，原因是 noCallback。B 段是另一段录音，USB 麦克风被拔掉：先试列表里下一个设备，再试默认输入，都起不来就以原因 deviceLost 结束。跟着默认输入录音的，会跟着新的默认走。',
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
  const W = $derived(phone ? (step === 1 || step === 3 ? 380 : 300) : 720);
  const H = $derived((phone ? [560, 262, 520, 292] : [380, 330, 360, 540])[step]);

  const PHASE_COUNTS = [4, 4, 5, 8];
  const PHASE_MS = 1100;
  const REST_MS = 2400;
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

  const chosen = $derived(phase >= 2 ? 'usb' : '');
  const firstAudio = $derived(phase >= 3 ? 'in' : 'wait');
  const engine = $derived(phase >= 1 ? 'ready' : 'new');
  const hold = $derived(step === 2 ? phase >= 2 && phase <= 3 : false);
  const silent = $derived(step === 3 ? Math.min(phase, 3) : 0);
  const lostStage = $derived(step === 3 && phase >= 4 ? phase - 4 : -1);

  const aVisible = $derived(step === 3 ? Math.min(phase, 3) : -1);
  const aActive = $derived(step === 3 && phase <= 3 ? phase : -1);
  const aInputKey = $derived(silent <= 1 ? 'usb' : silent === 2 ? 'default' : 'end');
  const aInput = $derived(silent <= 1 ? 'USB' : silent === 2 ? t('default', '默认') : '—');
  const aOutcomeKey = $derived(silent === 0 ? 'recording' : silent === 1 ? 'rebuild1' : silent === 2 ? 'rebuild2' : 'end');
  const aOutcome = $derived(silent === 0 ? t('recording', '录音') : silent === 1 ? t('rebuild #1', '重建 1') : silent === 2 ? t('rebuild #2', '重建 2') : t('end', '结束'));
  const aEvent = $derived(silent === 0
    ? t('waiting for first audio', '等第一段声音')
    : t(`${VOXT_INPUT_WATCHDOG_MS / 1000} s with no audio → watchdog → silentEngines ${silent}`, `${VOXT_INPUT_WATCHDOG_MS / 1000} 秒没声音 → 看门狗 → silentEngines ${silent}`));
  const aReason = $derived(silent === 3
    ? t('end: device_unavailable if no audio ever came, else noCallback', '结束：始终没声音是 device_unavailable，否则 noCallback')
    : t('audio arrives → silentEngines = 0', '收到声音 → silentEngines = 0'));
  const aBoxes = $derived.by(() => [
    { top: '0 · USB', bottom: t('recording', '录音') },
    { top: '1 · USB', bottom: t('rebuild #1', '重建 1') },
    { top: `2 · ${t('default', '默认')}`, bottom: t('rebuild #2', '重建 2') },
    { top: '3 · —', bottom: t('end', '结束') },
  ]);

  const bDeviceKey = $derived(lostStage === 0 ? 'usb-gone' : lostStage === 1 ? 'next' : lostStage === 2 ? 'default' : lostStage === 3 ? 'end' : 'none');
  const bDevice = $derived(lostStage === 0 ? t('USB gone', 'USB 没了') : lostStage === 1 ? 'AirPods' : lostStage === 2 ? t('default', '默认') : '—');
  const bTryKey = $derived(lostStage === 0 || lostStage === 1 ? 'next' : lostStage === 2 ? 'default' : 'none');
  const bTry = $derived(lostStage === 0 || lostStage === 1 ? t('next in list', '列表里下一个') : lostStage === 2 ? t('default input', '默认输入') : t('none left', '没有输入了'));
  const bResultKey = $derived(lostStage === 0 ? 'restart' : lostStage === 1 || lostStage === 2 ? 'no-start' : lostStage === 3 ? 'deviceLost' : 'none');
  const bResult = $derived(lostStage === 0 ? t('restart', '重新开始') : lostStage === 1 || lostStage === 2 ? t('did not start', '没起来') : lostStage === 3 ? t('end: deviceLost', '结束：deviceLost') : '—');
  const bEvent = $derived(lostStage === 0 ? t('USB went away → try next in list', 'USB 被拔掉 → 试列表里下一个') : lostStage === 1 ? t('next in list: AirPods did not start', '列表里下一个 AirPods 没起来') : lostStage === 2 ? t('default input did not start', '默认输入没起来') : lostStage === 3 ? t('no input started → end: deviceLost', '没有输入起得来 → 结束：deviceLost') : t('a separate recording', '另一段录音'));
  const bBoxes = $derived.by(() => [
    { top: 'USB', bottom: t('went away', '被拔掉') },
    { top: t('next', '下一个'), bottom: t('AirPods ✗', 'AirPods 失败') },
    { top: t('default', '默认'), bottom: t('✗ no start', '没起来') },
    { top: 'deviceLost', bottom: t('end', '结束') },
  ]);

  const s4 = $derived(phone ? {
    cardX: 10, cardW: 360, innerX: 20,
    yA: 38, hA: 100, headerA: 53, fieldsA: 70, boxesA: 76, boxH: 35, reasonA: 126,
    yB: 142, hB: 82, headerB: 157, fieldsB: 174, boxesB: 180, placeholderB: 192,
    rule1: 240, rule2: 256, footnote: H - 10,
    boxX: 20, boxW: 77, boxGap: 10,
    titleY: 16, subtitleY: 34,
  } : {
    cardX: 34, cardW: 652, innerX: 50, col2: 250, col3: 440,
    yA: 64, hA: 188, headerA: 84, labelsA: 108, valuesA: 130, eventA: 154, boxesA: 166, boxH: 42, reasonA: 228, reasonA2: 228,
    yB: 264, hB: 168, headerB: 286, labelsB: 310, valuesB: 332, eventB: 356, boxesB: 368, placeholderB: 340,
    rulesLabel: 452, rule1: 472, rule2: 488, footnote: H - 26,
    boxX: 50, boxW: 146, boxGap: 12,
    titleY: 28, subtitleY: 50,
  });
  const boxX = (i: number) => s4.boxX + i * (s4.boxW + s4.boxGap);
  const gapX = (i: number) => s4.boxX + (i + 1) * s4.boxW + i * s4.boxGap + s4.boxGap / 2;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg class="viz-svg" class:dense={phone && (step === 1 || step === 3)} viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)} data-chosen={chosen} data-first-audio={firstAudio} data-engine={engine} data-mic-light={engine === 'ready' ? 'off' : 'on'} data-hold={hold ? 'on' : 'off'} data-silent={silent} data-lost={lostStage >= 0 ? 'yes' : 'no'} data-lost-stage={lostStage}>
      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHICH MICROPHONE?', '用哪个麦克风？')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('your order first, then the default', '先按你的顺序，再试默认')}</text>
        <rect x={phone ? 14 : 34} y="78" width={phone ? 132 : 300} height="96" rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 26 : 48} y="102" class="label">{t('INPUTS · YOUR ORDER', '输入 · 你的顺序')}</text>
        <text data-device="usb" x={phone ? 26 : 48} y="130" class="mono" fill={chosen === 'usb' ? 'var(--accent)' : 'var(--fg)'}>USB microphone</text>
        <text x={phone ? 26 : 48} y="152" class="mono">AirPods</text>
        <text x={phone ? 26 : 48} y="174" class="mono">{t('default input', '默认输入')}</text>
        {#if chosen === 'usb'}
          <text data-chosen-mark x={phone ? 126 : 300} y="130" class="tag" fill="var(--accent)">✓</text>
        {/if}
        {#if phase >= 2}
          <rect data-chosen-card x={phone ? 158 : 366} y="78" width={phone ? 128 : 320} height="96" rx="9" fill="var(--bg)" stroke="var(--accent)" />
          <text x={phone ? 170 : 382} y="102" class="label">{t('CHOSEN INPUT', '选中的输入')}</text>
          <text x={phone ? 170 : 382} y="130" class="mono">USB microphone</text>
          <text x={phone ? 170 : 382} y="152" class="detail">{t('fellBack: no', '回退：没有')}</text>
          <text x={phone ? 170 : 382} y="174" class="detail">{t('started: first audio', '开始：第一段声音')}</text>
        {/if}
        <text x={phone ? 14 : 34} y="216" class="label">{t('REQUEST → FIRST AUDIO', '请求 → 第一段声音')}</text>
        <line x1={phone ? 28 : 60} y1="244" x2={phone ? 274 : 660} y2="244" stroke="var(--line)" stroke-width="2" />
        <circle cx={phone ? 28 : 60} cy="244" r="4" fill="var(--fg)" />
        <text x={phone ? 28 : 60} y="266" class="detail">{t('t = 0', 't = 0')}</text>
        {#if phase >= 3}
          <circle data-first-audio-dot cx={phone ? 130 : 300} cy="244" r="5" fill="var(--accent)" />
          <text x={phone ? 130 : 300} y="266" text-anchor="middle" class="detail">{VOXT_INPUT_FIRST_AUDIO_MIN_MS}–{VOXT_INPUT_FIRST_AUDIO_MAX_MS} ms</text>
          <text x={phone ? 130 : 300} y="228" text-anchor="middle" class="tag" fill="var(--accent)">{t('words heard', '听见说话')}</text>
        {/if}
        {#if phase >= 3}
          <text data-notice x={phone ? 196 : 470} y="228" class="detail">{t(`at ${VOXT_INPUT_START_NOTICE_MS} ms: “Starting the microphone…”`, `${VOXT_INPUT_START_NOTICE_MS} 毫秒时：「正在启动麦克风…」`)}</text>
        {/if}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(`Worst seen: ${VOXT_INPUT_WORST_FIRST_AUDIO_MS} ms while three models loaded.`, `见过最慢 ${VOXT_INPUT_WORST_FIRST_AUDIO_MS} 毫秒，当时正在加载三个模型。`)}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Source: helper-protocol.md §capture.start', '出处：helper-protocol.md §capture.start') : t('Source: helper-protocol.md §capture.start; settings.md audio.devices.', '出处：helper-protocol.md §capture.start；settings.md audio.devices。')}</text>
      {:else if step === 1}
        <text x={W / 2} y={phone ? 18 : 30} text-anchor="middle" class="title">{t('THE ENGINE STAYS READY', '引擎留着准备好')}</text>
        <text x={W / 2} y={phone ? 36 : 52} text-anchor="middle" class="subtitle">{t('stop closes the input, not the engine', '停的是输入，不是引擎')}</text>
        {#if phone}
          <rect data-engine-card={engine} x="10" y="44" width="176" height="94" rx="9" fill="var(--bg)" stroke={engine === 'ready' ? 'var(--accent)' : 'var(--line)'} />
          <text x="20" y="60" class="label">{engine === 'ready' ? t('AFTER A STOP', '停下以后') : t('RECORDING', '录音中')}</text>
          <text x="20" y="82" class="detail">{engine === 'ready' ? t('engine stopped and prepared', '引擎停住并保持准备') : t('engine is recording', '引擎在录音')}</text>
          <text x="20" y="100" class="detail">{engine === 'ready' ? t('input closed · mic light off', '输入关闭 · 麦克风灯灭') : t('input open · mic light on', '输入开着 · 麦克风灯亮')}</text>
          <rect x="194" y="44" width="176" height="94" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="204" y="60" class="label">{t('NEXT RECORDING', '下一次录音')}</text>
          <text x="204" y="82" class="detail">{t('same input, same binding', '同一输入、同样绑定')}</text>
          <text x="204" y="100" class="detail">{t('→ same engine', '→ 同一个引擎')}</text>
          <text x="204" y="118" class="detail">{t('a config change drops it', '配置一变就丢掉')}</text>
          <text x="10" y="156" class="label">{t('SAME ENGINE vs NEW ONE', '同一引擎 vs 新造一个')}</text>
          <text x="10" y="178" class="detail">{t('stopped engine', '停住的引擎')}</text>
          <rect x="110" y="163" width={engine === 'ready' ? 120 : 0} height="18" fill="var(--accent)" />
          {#if engine === 'ready'}<text x="236" y="177" class="mono">{VOXT_INPUT_REUSED_ENGINE_MS} ms</text>{/if}
          <text x="10" y="204" class="detail">{t('new engine', '新造引擎')}</text>
          <rect x="110" y="189" width="180" height="18" fill="var(--gen)" opacity={phase >= 3 ? 1 : 0.25} />
          {#if phase >= 3}<text x="296" y="203" class="mono">{VOXT_INPUT_NEW_ENGINE_MIN_MS}–{VOXT_INPUT_NEW_ENGINE_MAX_MS} ms</text>{/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: helper-protocol.md §capture.start', '出处：helper-protocol.md §capture.start')}</text>
        {:else}
          <rect data-engine-card={engine} x="34" y="78" width="300" height="82" rx="9" fill="var(--bg)" stroke={engine === 'ready' ? 'var(--accent)' : 'var(--line)'} />
          <text x="48" y="102" class="label">{engine === 'ready' ? t('AFTER A STOP', '停下以后') : t('RECORDING', '录音中')}</text>
          <text x="48" y="128" class="detail">{engine === 'ready' ? t('engine stopped and prepared', '引擎停住并保持准备') : t('engine is recording', '引擎在录音')}</text>
          <text x="48" y="150" class="detail">{engine === 'ready' ? t('input closed · mic light off', '输入关闭 · 麦克风灯灭') : t('input open · mic light on', '输入开着 · 麦克风灯亮')}</text>
          <rect x="366" y="78" width="320" height="82" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="382" y="102" class="label">{t('NEXT RECORDING', '下一次录音')}</text>
          <text x="382" y="128" class="detail">{t('same input, same binding → same engine', '同一输入、同样绑定 → 同一个引擎')}</text>
          <text x="382" y="150" class="detail">{t('a configuration change drops it', '配置一变就丢掉')}</text>
          <text x="34" y="200" class="label">{t('START THE SAME ENGINE vs A NEW ONE', '启动同一引擎 vs 新造一个')}</text>
          <text x="48" y="230" class="detail">{t('stopped engine', '停住的引擎')}</text>
          <rect x="150" y="216" width={engine === 'ready' ? 160 : 0} height="20" fill="var(--accent)" />
          {#if engine === 'ready'}<text x="322" y="231" class="mono">{VOXT_INPUT_REUSED_ENGINE_MS} ms</text>{/if}
          <text x="48" y="268" class="detail">{t('new engine', '新造引擎')}</text>
          <rect x="150" y="254" width="252" height="20" fill="var(--gen)" opacity={phase >= 3 ? 1 : 0.25} />
          {#if phase >= 3}<text x="408" y="269" class="mono">{VOXT_INPUT_NEW_ENGINE_MIN_MS}–{VOXT_INPUT_NEW_ENGINE_MAX_MS} ms</text>{/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: helper-protocol.md §capture.start (engine reuse is about 280 ms against 370–450 ms).', '出处：helper-protocol.md §capture.start（复用引擎约 280 毫秒，新造 370–450 毫秒）。')}</text>
        {/if}
      {:else if step === 2}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('KEEP THE BLUETOOTH INPUT AWAKE', '让蓝牙输入保持醒着')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t(`hold ${VOXT_INPUT_HOLD_DICTATION_S} s for a dictation · streams off`, `听写保持 ${VOXT_INPUT_HOLD_DICTATION_S} 秒 · 声音关掉`)}</text>
        <text x={phone ? 14 : 34} y="88" class="label">{t('WITHOUT HOLD · AIRPODS PRO', '没有保持 · AIRPODS PRO')}</text>
        <line x1={phone ? 26 : 60} y1="122" x2={phone ? 274 : 660} y2="122" stroke="var(--line)" />
        <rect data-zeros={phase >= 1 ? 'yes' : 'no'} x={phone ? 26 : 60} y="110" width={phone ? 248 : 600} height="24" fill="var(--eos)" opacity={phase >= 1 ? 0.25 : 0} />
        {#if phase >= 1}
          <rect x={phone ? 26 : 60} y="110" width={phone ? 40 : 100} height="24" fill="var(--accent)" />
          <text x={phone ? 70 : 164} y="127" class="detail">{t(`${VOXT_INPUT_AIRPODS_ZERO_MS / 1000} s of zeros`, `${VOXT_INPUT_AIRPODS_ZERO_MS / 1000} 秒零`)}</text>
        {/if}
        <text x={phone ? 14 : 34} y="172" class="label">{t('WITH HOLD · IOProc STREAMS OFF', '有保持 · IOPROC 流关掉')}</text>
        <line x1={phone ? 26 : 60} y1="206" x2={phone ? 274 : 660} y2="206" stroke="var(--line)" />
        <rect data-hold-bar={hold ? 'on' : 'off'} x={phone ? 26 : 60} y="194" width={phone ? 248 : 600} height="24" fill="var(--accent)" opacity={hold ? 0.35 : 0} />
        {#if phase >= 2}
          <text x={phone ? 26 : 60} y="186" class="detail">{t('device awake, no audio read', '设备醒着，不读声音')}</text>
        {/if}
        {#if phase >= 3}
          <text x={phone ? 26 : 60} y="238" class="detail">{t('first 100 ms voice, then real speech', '开头 100 毫秒说话，接着就是真的语音')}</text>
        {/if}
        <rect x={phone ? 14 : 34} y="256" width={phone ? 272 : 300} height="52" rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 26 : 48} y="278" class="label">{t('HOLD RULE', '保持规则')}</text>
        <text x={phone ? 26 : 48} y="298" class="detail">{t(`input ≥ ${VOXT_INPUT_HOLD_MIN_HZ / 1000} kHz · demo ${VOXT_INPUT_DEMO_HOLD_S} s`, `输入 ≥ ${VOXT_INPUT_HOLD_MIN_HZ / 1000} kHz · 图上 ${VOXT_INPUT_DEMO_HOLD_S} 秒`)}</text>
        {#if phase >= 4}
          <rect x={phone ? 14 : 366} y="256" width={phone ? 272 : 320} height="52" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 26 : 382} y="278" class="label">{t('HOLD ENDS', '保持结束')}</text>
          <text x={phone ? 26 : 382} y="298" class="detail">{t('expiry · input failure · sleep · helper exit', '到期 · 输入出错 · 睡眠 · helper 退出')}</text>
        {/if}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone ? t('Go asks 20 s on a dictation', '听写时 Go 要 20 秒') : t('Source: helper-protocol.md §capture.start (#4909); Go asks for 20 s on a dictation.', '出处：helper-protocol.md §capture.start（#4909）；听写时 Go 要 20 秒。')}</text>
        {#if phone}<text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: helper-protocol.md §capture.start', '出处：helper-protocol.md §capture.start')}</text>{/if}
      {:else}
        <text x={W / 2} y={s4.titleY} text-anchor="middle" class="title">{t('NO AUDIO, OR NO DEVICE', '没声音，或者设备没了')}</text>
        <text x={W / 2} y={s4.subtitleY} text-anchor="middle" class="subtitle">{t(`watchdog ${VOXT_INPUT_WATCHDOG_MS} ms · follow the default`, `看门狗 ${VOXT_INPUT_WATCHDOG_MS} 毫秒 · 跟着默认走`)}</text>
        {#if phone}
          <rect data-card="a" x={s4.cardX} y={s4.yA} width={s4.cardW} height={s4.hA} rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={s4.innerX} y={s4.headerA} class="label">{t('A · ONE RECORDING · NO AUDIO', 'A · 同一段录音 · 没声音')}</text>
          <text x={s4.innerX} y={s4.fieldsA} class="detail"><tspan>silentEngines </tspan><tspan data-a-silent={silent}>{silent}</tspan><tspan>{` · ${t('input', '输入')} `}</tspan><tspan data-a-input={aInputKey}>{aInput}</tspan><tspan>{` · ${t('outcome', '结果')} `}</tspan><tspan data-a-outcome={aOutcomeKey}>{aOutcome}</tspan></text>
          {#each aBoxes as b, i}
            {#if i <= aVisible}
              <rect data-box={`a-${i}`} data-active={i === aActive ? 'yes' : 'no'} x={boxX(i)} y={s4.boxesA} width={s4.boxW} height={s4.boxH} rx="6" fill="var(--bg)" stroke={i === aActive ? 'var(--accent)' : 'var(--line)'} stroke-width={i === aActive ? 1.6 : 1} />
              <text x={boxX(i) + s4.boxW / 2} y={s4.boxesA + 14} text-anchor="middle" class="chipTop">{b.top}</text>
              <text x={boxX(i) + s4.boxW / 2} y={s4.boxesA + 30} text-anchor="middle" class="detail">{b.bottom}</text>
            {/if}
          {/each}
          {#each [0, 1, 2] as i}
            {#if aVisible > i}
              <text x={gapX(i)} y={s4.boxesA + s4.boxH / 2 + 4} text-anchor="middle" class="detail">→</text>
            {/if}
          {/each}
          {#if silent === 3}
            <text data-end-reason="yes" x={s4.innerX} y={s4.reasonA} class="detail">{t('no audio ever: device_unavailable · else: noCallback', '始终没声音：device_unavailable · 否则：noCallback')}</text>
          {:else}
            <text data-end-reason="no" x={s4.innerX} y={s4.reasonA} class="detail">{aReason}</text>
          {/if}

          <rect data-card="b" x={s4.cardX} y={s4.yB} width={s4.cardW} height={s4.hB} rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={s4.innerX} y={s4.headerB} class="label">{t('B · SEPARATE RECORDING · DEVICE GONE', 'B · 另一段录音 · 设备消失')}</text>
          {#if lostStage < 0}
            <text x={W / 2} y={s4.placeholderB} text-anchor="middle" class="detail">{t('a separate recording starts next', '下一场演另一段录音')}</text>
          {:else}
            <text x={s4.innerX} y={s4.fieldsB} class="detail"><tspan>{`${t('device', '设备')} `}</tspan><tspan data-b-device={bDeviceKey}>{bDevice}</tspan><tspan>{` · ${t('try', '尝试')} `}</tspan><tspan data-b-try={bTryKey}>{bTry}</tspan><tspan>{` · ${t('result', '结果')} `}</tspan><tspan data-b-result={bResultKey}>{bResult}</tspan></text>
            {#each bBoxes as b, i}
              {#if i <= lostStage}
                <rect data-box={`b-${i}`} data-active={i === lostStage ? 'yes' : 'no'} x={boxX(i)} y={s4.boxesB} width={s4.boxW} height={s4.boxH} rx="6" fill="var(--bg)" stroke={i === lostStage ? 'var(--accent)' : 'var(--line)'} stroke-width={i === lostStage ? 1.6 : 1} />
                <text x={boxX(i) + s4.boxW / 2} y={s4.boxesB + 14} text-anchor="middle" class="chipTop">{b.top}</text>
                <text x={boxX(i) + s4.boxW / 2} y={s4.boxesB + 30} text-anchor="middle" class="detail">{b.bottom}</text>
              {/if}
            {/each}
            {#each [0, 1, 2] as i}
              {#if lostStage > i}
                <text x={gapX(i)} y={s4.boxesB + s4.boxH / 2 + 4} text-anchor="middle" class="detail">→</text>
              {/if}
            {/each}
          {/if}

          <text x={s4.innerX} y={s4.rule1} class="detail">{t('on the default input: follow a new default', '默认输入：跟着新的默认走')}</text>
          <text x={s4.innerX} y={s4.rule2} class="detail">{t('on a chosen input: stay while it is connected', '选定输入：连着就一直用它')}</text>
          <text x={W / 2} y={s4.footnote} text-anchor="middle" class="footnote">helper-protocol.md §capture.start</text>
        {:else}
          <rect data-card="a" x={s4.cardX} y={s4.yA} width={s4.cardW} height={s4.hA} rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={s4.innerX} y={s4.headerA} class="label">{t('RUN A · ONE RECORDING · INPUT GIVES NO AUDIO', 'A 段 · 同一段录音 · 输入没有声音')}</text>
          <text x={s4.innerX} y={s4.labelsA} class="detail">{t('silentEngines', 'silentEngines')}</text>
          <text x={s4.col2} y={s4.labelsA} class="detail">{t('input', '输入')}</text>
          <text x={s4.col3} y={s4.labelsA} class="detail">{t('outcome', '结果')}</text>
          <text data-a-silent={silent} x={s4.innerX} y={s4.valuesA} class="value">{silent}</text>
          <text data-a-input={aInputKey} x={s4.col2} y={s4.valuesA} class="value">{aInput}</text>
          <text data-a-outcome={aOutcomeKey} x={s4.col3} y={s4.valuesA} class="value">{aOutcome}</text>
          <text x={s4.innerX} y={s4.eventA} class="detail">{aEvent}</text>
          {#each aBoxes as b, i}
            {#if i <= aVisible}
              <rect data-box={`a-${i}`} data-active={i === aActive ? 'yes' : 'no'} x={boxX(i)} y={s4.boxesA} width={s4.boxW} height={s4.boxH} rx="6" fill="var(--bg)" stroke={i === aActive ? 'var(--accent)' : 'var(--line)'} stroke-width={i === aActive ? 1.6 : 1} />
              <text x={boxX(i) + s4.boxW / 2} y={s4.boxesA + 16} text-anchor="middle" class="chipTop">{b.top}</text>
              <text x={boxX(i) + s4.boxW / 2} y={s4.boxesA + 33} text-anchor="middle" class="detail">{b.bottom}</text>
            {/if}
          {/each}
          {#each [0, 1, 2] as i}
            {#if aVisible > i}
              <text x={gapX(i)} y={s4.boxesA + s4.boxH / 2 + 4} text-anchor="middle" class="detail">→</text>
            {/if}
          {/each}
          <text data-end-reason={silent === 3 ? 'yes' : 'no'} x={s4.innerX} y={s4.reasonA} class="detail">{aReason}</text>

          <rect data-card="b" x={s4.cardX} y={s4.yB} width={s4.cardW} height={s4.hB} rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={s4.innerX} y={s4.headerB} class="label">{t('RUN B · SEPARATE RECORDING · DEVICE GOES AWAY', 'B 段 · 另一段录音 · 设备消失')}</text>
          {#if lostStage < 0}
            <text x={W / 2} y={s4.placeholderB} text-anchor="middle" class="detail">{t('a separate recording starts next', '下一场演另一段录音')}</text>
          {:else}
            <text x={s4.innerX} y={s4.labelsB} class="detail">{t('device', '设备')}</text>
            <text x={s4.col2} y={s4.labelsB} class="detail">{t('try', '尝试')}</text>
            <text x={s4.col3} y={s4.labelsB} class="detail">{t('result', '结果')}</text>
            <text data-b-device={bDeviceKey} x={s4.innerX} y={s4.valuesB} class="value">{bDevice}</text>
            <text data-b-try={bTryKey} x={s4.col2} y={s4.valuesB} class="value">{bTry}</text>
            <text data-b-result={bResultKey} x={s4.col3} y={s4.valuesB} class="value">{bResult}</text>
            <text x={s4.innerX} y={s4.eventB} class="detail">{bEvent}</text>
            {#each bBoxes as b, i}
              {#if i <= lostStage}
                <rect data-box={`b-${i}`} data-active={i === lostStage ? 'yes' : 'no'} x={boxX(i)} y={s4.boxesB} width={s4.boxW} height={s4.boxH} rx="6" fill="var(--bg)" stroke={i === lostStage ? 'var(--accent)' : 'var(--line)'} stroke-width={i === lostStage ? 1.6 : 1} />
                <text x={boxX(i) + s4.boxW / 2} y={s4.boxesB + 16} text-anchor="middle" class="chipTop">{b.top}</text>
                <text x={boxX(i) + s4.boxW / 2} y={s4.boxesB + 33} text-anchor="middle" class="detail">{b.bottom}</text>
              {/if}
            {/each}
            {#each [0, 1, 2] as i}
              {#if lostStage > i}
                <text x={gapX(i)} y={s4.boxesB + s4.boxH / 2 + 4} text-anchor="middle" class="detail">→</text>
              {/if}
            {/each}
          {/if}

          <text x={s4.innerX} y={s4.rulesLabel} class="label">{t('TWO RULES TO KEEP', '记住两条')}</text>
          <text x={s4.innerX} y={s4.rule1} class="detail">{t('on the default input: follow a new default', '默认输入：跟着新的默认走')}</text>
          <text x={s4.innerX} y={s4.rule2} class="detail">{t('on a chosen input: stay while it is connected', '选定输入：连着就一直用它')}</text>
          <text x={W / 2} y={s4.footnote} text-anchor="middle" class="footnote">{t('Source: helper-protocol.md §capture.start; the three-silence path ends the job.', '出处：helper-protocol.md §capture.start；连续三次没声音就结束任务。')}</text>
        {/if}
      {/if}
      <LoopProgress ms={lapMs} {lap} x={phone ? (step === 1 || step === 3 ? 315 : 236) : 640} y={phone ? (step === 1 ? H - 34 : step === 3 ? H - 34 : H - 70) : 20} />
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 16px; font-weight: 650; fill: var(--fg); }
  .subtitle { font-size: 13px; font-weight: 600; fill: var(--accent); }
  .label { font-size: 12px; font-weight: 700; fill: var(--fg); }
  .detail { font-size: 11px; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  .value { font-family: var(--mono); font-size: 13px; fill: var(--fg); }
  .chipTop { font-size: 12px; font-weight: 650; fill: var(--fg); }
  .footnote { font-size: 11px; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .mono, .footnote { font-size: 11px; }
    .value { font-size: 11px; }
    .chipTop { font-size: 11px; }
  }
  .viz-svg.dense .title { font-size: 15px; }
  .viz-svg.dense .subtitle, .viz-svg.dense .label, .viz-svg.dense .detail, .viz-svg.dense .mono, .viz-svg.dense .footnote { font-size: 12px; }
  .viz-svg.dense .value, .viz-svg.dense .chipTop { font-size: 12px; }
</style>
